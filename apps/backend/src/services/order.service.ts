/**
 * Orders Service
 *
 * Business logic and Prisma database operations for orders.
 * Delegates status transition validation to orderWorkflowService.
 */

import { OrderStatus, ProductType, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import { orderWorkflowService } from './order-workflow.service.js';

// ============================================================================
// Types
// ============================================================================

export interface CreateOrderItem {
  name: string;
  description?: string;
  quantity: number;
  price: number;
  metadata?: Record<string, unknown>;
}

export interface CreateOrderRequest {
  productType: ProductType;
  items: CreateOrderItem[];
  metadata?: Record<string, unknown>; // e.g. NBN address, plan details
  notes?: string;
}

export interface OrderFilters {
  status?: OrderStatus;
  productType?: ProductType;
  page?: number;
  pageSize?: number;
}

// ============================================================================
// Orders Service
// ============================================================================

class OrdersService {

  // --------------------------------------------------------------------------
  // Create Order
  // --------------------------------------------------------------------------

  /**
   * Creates a new order from cart items.
   *
   * Generates a unique order number, calculates GST-inclusive pricing,
   * persists Order + OrderItems in a single transaction, and seeds the
   * initial OrderStatusHistory entry (null → SUBMITTED).
   */
  async createOrder(customerId: string, data: CreateOrderRequest) {
    const orderNumber = this.generateOrderNumber();

    // Prices are stored ex-GST in the cart; apply 10% GST at order creation
    const subtotal = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = parseFloat((subtotal * 0.1).toFixed(2));
    const total = parseFloat((subtotal + tax).toFixed(2));

    logger.info(`[Orders Service] Creating order ${orderNumber} for customer ${customerId}`);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          productType: data.productType,
          status: OrderStatus.SUBMITTED,
          subtotal,
          tax,
          total,
          metadata: data.metadata as Prisma.InputJsonValue ?? undefined,
          notes: data.notes,
          items: {
            create: data.items.map((item) => ({
              name: item.name,
              description: item.description,
              quantity: item.quantity,
              price: item.price,
              metadata: item.metadata as Prisma.InputJsonValue ?? undefined,
            })),
          },
        },
        include: { items: true },
      });

      // Seed initial status history entry
      await tx.orderStatusHistory.create({
        data: {
          orderId: created.id,
          toStatus: OrderStatus.SUBMITTED,
          notes: 'Order submitted',
          changedBy: 'system',
        },
      });

      // Re-fetch to include the just-created status history
      return tx.order.findUniqueOrThrow({
        where: { id: created.id },
        include: { items: true, statusHistory: true },
      });
    });

    logger.info(`[Orders Service] Order ${orderNumber} created (ID: ${order.id})`);
    return order;
  }

  // --------------------------------------------------------------------------
  // Get Orders (list)
  // --------------------------------------------------------------------------

  /**
   * Returns a paginated list of orders for a customer.
   * Optionally filtered by status and/or product type.
   */
  async getOrders(customerId: string, filters: OrderFilters = {}) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 10));
    const skip = (page - 1) * pageSize;

    const where = {
      customerId,
      ...(filters.status && { status: filters.status }),
      ...(filters.productType && { productType: filters.productType }),
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { items: true, statusHistory: { orderBy: { createdAt: 'desc' } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);

    return { orders, total, page, pageSize };
  }

  // --------------------------------------------------------------------------
  // Get Order by ID
  // --------------------------------------------------------------------------

  /**
   * Returns a single order scoped to the customer (security boundary).
   * Returns null if not found or belongs to a different customer.
   */
  async getOrderById(orderId: string, customerId: string) {
    return prisma.order.findFirst({
      where: { id: orderId, customerId },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
  }

  // --------------------------------------------------------------------------
  // Update Order Status
  // --------------------------------------------------------------------------

  /**
   * Transitions an order to a new status.
   *
   * Validates the transition is legal for the order's product type,
   * logs the change to OrderStatusHistory, then updates the Order record.
   *
   * Throws if the order is not found or the transition is not permitted.
   */
  async updateOrderStatus(
    orderId: string,
    toStatus: OrderStatus,
    notes?: string,
    changedBy?: string,
  ) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, productType: true },
    });

    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    // Validate + log the transition (throws on invalid)
    await orderWorkflowService.transitionStatus(
      orderId,
      order.productType,
      order.status,
      toStatus,
      notes,
      changedBy,
    );

    // Persist the new status
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: toStatus },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    logger.info(`[Orders Service] Order ${orderId}: ${order.status} → ${toStatus}`);
    return updated;
  }

  // --------------------------------------------------------------------------
  // Cancel Order
  // --------------------------------------------------------------------------

  /**
   * Cancels an order (sets status to CANCELLED).
   *
   * Scoped to the customer — cannot cancel another customer's order.
   * Throws if the order is already in a terminal state.
   */
  async cancelOrder(orderId: string, customerId: string) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId },
      select: { id: true, status: true, productType: true },
    });

    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    const terminalStatuses: OrderStatus[] = [
      OrderStatus.COMPLETE,
      OrderStatus.CANCELLED,
      OrderStatus.FAILED,
    ];

    if (terminalStatuses.includes(order.status)) {
      throw new Error(`Order is already ${order.status} and cannot be cancelled`);
    }

    return this.updateOrderStatus(orderId, OrderStatus.CANCELLED, 'Cancelled by customer', customerId);
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  /**
   * Generates a unique, human-readable order number.
   * Format: ORD-YYYYMMDD-XXXX  (e.g. ORD-20260224-A3F9)
   */
  private generateOrderNumber(): string {
    const d = new Date();
    const date =
      d.getFullYear().toString() +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${date}-${rand}`;
  }
}

export const ordersService = new OrdersService();
