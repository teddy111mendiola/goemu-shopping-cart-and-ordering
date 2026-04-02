/**
 * Orders Controller
 * Handles HTTP requests for order endpoints.
 */

import type { Request, Response } from 'express';
import { OrderStatus, ProductType } from '@prisma/client';
import { logger } from '../config/logger.js';
import { ordersService, type CreateOrderRequest } from '../services/order.service.js';
import { orderWorkflowService } from '../services/order-workflow.service.js';

// Valid enum value sets for input validation
const VALID_PRODUCT_TYPES = new Set<string>(Object.values(ProductType));
const VALID_ORDER_STATUSES = new Set<string>(Object.values(OrderStatus));

// ============================================================================
// GET /api/orders
// ============================================================================

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: List orders for the authenticated customer
 *     tags: [Orders]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [SUBMITTED, QUALIFYING, QUALIFIED, QUALIFICATION_FAILED, APPOINTMENT_REQUIRED, APPOINTMENT_SCHEDULED, TECH_VISIT_COMPLETE, PENDING_ACTIVATION, PROVISIONING, ACTIVATED, COMPLETE, CANCELLED, FAILED, EXCEPTION]
 *       - in: query
 *         name: productType
 *         schema:
 *           type: string
 *           enum: [NBN, MOBILE, CLOUDTALK, IT_SERVICES]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 50
 *     responses:
 *       200:
 *         description: Paginated list of orders
 *       401:
 *         description: Unauthorized
 */
export async function getOrders(req: Request, res: Response): Promise<void> {
  try {
    const goEmuCustomerId = req.customer?.goEmuCustomerId;
    if (!goEmuCustomerId) {
      res.status(400).json({ error: 'No customer record found. Please contact support.' });
      return;
    }

    const { status, productType, page, pageSize } = req.query as Record<string, string | undefined>;

    // Validate optional filter values
    if (status && !VALID_ORDER_STATUSES.has(status)) {
      res.status(400).json({ error: 'Validation Error', message: `Invalid status: ${status}` });
      return;
    }
    if (productType && !VALID_PRODUCT_TYPES.has(productType)) {
      res.status(400).json({ error: 'Validation Error', message: `Invalid productType: ${productType}` });
      return;
    }

    const result = await ordersService.getOrders(goEmuCustomerId, {
      status: status as OrderStatus | undefined,
      productType: productType as ProductType | undefined,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });

    logger.info(`[Orders Controller] Fetched ${result.orders.length} orders for customer ${goEmuCustomerId}`);

    res.status(200).json({
      success: true,
      data: result.orders,
      count: result.orders.length,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Orders Controller] Failed to fetch orders');
    res.status(500).json({ error: 'Failed to fetch orders', message });
  }
}

// ============================================================================
// GET /api/orders/:id
// ============================================================================

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get a single order by ID
 *     tags: [Orders]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order details including status history and allowed transitions
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
export async function getOrder(req: Request, res: Response): Promise<void> {
  try {
    const goEmuCustomerId = req.customer?.goEmuCustomerId;
    if (!goEmuCustomerId) {
      res.status(400).json({ error: 'No customer record found. Please contact support.' });
      return;
    }

    const { id } = req.params;
    const order = await ordersService.getOrderById(id, goEmuCustomerId);

    if (!order) {
      res.status(404).json({ success: false, error: 'Order not found' });
      return;
    }

    const allowedTransitions = orderWorkflowService.getAllowedTransitions(
      order.productType,
      order.status,
    );

    logger.info(`[Orders Controller] Fetched order ${id}`);

    res.status(200).json({
      success: true,
      order: { ...order, allowedTransitions },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Orders Controller] Failed to fetch order');
    res.status(500).json({ error: 'Failed to fetch order', message });
  }
}

// ============================================================================
// POST /api/orders
// ============================================================================

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order from cart items
 *     tags: [Orders]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productType, items]
 *             properties:
 *               productType:
 *                 type: string
 *                 enum: [NBN, MOBILE, CLOUDTALK, IT_SERVICES]
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required: [name, price, quantity]
 *                   properties:
 *                     name:
 *                       type: string
 *                     description:
 *                       type: string
 *                     price:
 *                       type: number
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *                     metadata:
 *                       type: object
 *               metadata:
 *                 type: object
 *                 description: Order-level metadata (e.g. NBN address, plan details)
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
export async function createOrder(req: Request, res: Response): Promise<void> {
  try {
    const goEmuCustomerId = req.customer?.goEmuCustomerId;
    if (!goEmuCustomerId) {
      res.status(400).json({ error: 'No customer record found. Please contact support.' });
      return;
    }

    const { productType, items, metadata, notes } = req.body as CreateOrderRequest & Record<string, unknown>;

    // Validate productType
    if (!productType || !VALID_PRODUCT_TYPES.has(productType)) {
      res.status(400).json({
        error: 'Validation Error',
        message: `productType is required and must be one of: ${[...VALID_PRODUCT_TYPES].join(', ')}`,
      });
      return;
    }

    // Validate items
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Validation Error', message: 'items must be a non-empty array' });
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.name || typeof item.name !== 'string') {
        res.status(400).json({ error: 'Validation Error', message: `items[${i}].name is required` });
        return;
      }
      if (typeof item.price !== 'number' || item.price < 0) {
        res.status(400).json({ error: 'Validation Error', message: `items[${i}].price must be a non-negative number` });
        return;
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        res.status(400).json({ error: 'Validation Error', message: `items[${i}].quantity must be a positive integer` });
        return;
      }
    }

    const order = await ordersService.createOrder(goEmuCustomerId, {
      productType,
      items,
      metadata: metadata as Record<string, unknown> | undefined,
      notes: notes as string | undefined,
    });

    logger.info(`[Orders Controller] Order ${order.orderNumber} created for customer ${goEmuCustomerId}`);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Orders Controller] Failed to create order');
    res.status(500).json({ error: 'Failed to create order', message });
  }
}

// ============================================================================
// PATCH /api/orders/:id/status
// ============================================================================

/**
 * @swagger
 * /api/orders/{id}/status:
 *   patch:
 *     summary: Update order status (transitions must be valid for the product type)
 *     tags: [Orders]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [SUBMITTED, QUALIFYING, QUALIFIED, QUALIFICATION_FAILED, APPOINTMENT_REQUIRED, APPOINTMENT_SCHEDULED, TECH_VISIT_COMPLETE, PENDING_ACTIVATION, PROVISIONING, ACTIVATED, COMPLETE, CANCELLED, FAILED, EXCEPTION]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Order status updated
 *       400:
 *         description: Invalid status or transition not permitted
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { status, notes } = req.body as { status: string; notes?: string };

    if (!status || !VALID_ORDER_STATUSES.has(status)) {
      res.status(400).json({
        error: 'Validation Error',
        message: `status is required and must be one of: ${[...VALID_ORDER_STATUSES].join(', ')}`,
      });
      return;
    }

    const changedBy = req.customer?.login ?? req.customer?.goEmuCustomerId ?? 'unknown';

    const order = await ordersService.updateOrderStatus(
      id,
      status as OrderStatus,
      notes,
      changedBy,
    );

    const allowedTransitions = orderWorkflowService.getAllowedTransitions(
      order.productType,
      order.status,
    );

    logger.info(`[Orders Controller] Order ${id} status → ${status}`);

    res.status(200).json({
      success: true,
      message: 'Order status updated',
      order: { ...order, allowedTransitions },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Orders Controller] Failed to update order status');

    // Distinguish not-found (404), invalid transition (400), and unexpected errors (500)
    const isNotFound = message.includes('not found');
    const isValidationError = message.includes('Cannot transition');
    const statusCode = isNotFound ? 404 : isValidationError ? 400 : 500;
    res.status(statusCode).json({ error: 'Failed to update order status', message });
  }
}

// ============================================================================
// DELETE /api/orders/:id  (cancel — never hard-deletes)
// ============================================================================

/**
 * @swagger
 * /api/orders/{id}:
 *   delete:
 *     summary: Cancel an order (sets status to CANCELLED — does not delete)
 *     tags: [Orders]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order cancelled
 *       400:
 *         description: Order cannot be cancelled (already terminal)
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
export async function cancelOrder(req: Request, res: Response): Promise<void> {
  try {
    const goEmuCustomerId = req.customer?.goEmuCustomerId;
    if (!goEmuCustomerId) {
      res.status(400).json({ error: 'No customer record found. Please contact support.' });
      return;
    }

    const { id } = req.params;

    const order = await ordersService.cancelOrder(id, goEmuCustomerId);

    logger.info(`[Orders Controller] Order ${id} cancelled`);

    res.status(200).json({
      success: true,
      message: 'Order cancelled',
      order,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Orders Controller] Failed to cancel order');

    const isNotFound = message.includes('not found');
    const isBadRequest = message.includes('cannot be cancelled') || message.includes('already');
    const statusCode = isNotFound ? 404 : isBadRequest ? 400 : 500;
    res.status(statusCode).json({ error: 'Failed to cancel order', message });
  }
}
