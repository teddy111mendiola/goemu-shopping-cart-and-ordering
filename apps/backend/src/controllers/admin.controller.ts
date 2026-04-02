/**
 * Admin Controller
 *
 * Endpoints for the admin dashboard (Task 7.3).
 * All routes protected by requireAdminAuth (Bearer ADMIN_API_KEY).
 *
 * Endpoints:
 * - GET  /api/admin/orders        — paginated orders, filterable by status/productType/customerId
 * - PATCH /api/admin/orders/:id/status — update order status (admin override)
 * - GET  /api/admin/customers     — paginated customers, filterable by splynxStatus
 * - GET  /api/admin/stats         — dashboard metrics
 */

import type { Request, Response } from 'express';
import { OrderStatus, ProductType } from '@prisma/client';
import { logger } from '../config/logger.js';
import { prisma } from '../config/database.js';
import { orderWorkflowService } from '../services/order-workflow.service.js';

const VALID_STATUSES = new Set<string>(Object.values(OrderStatus));
const VALID_TYPES = new Set<string>(Object.values(ProductType));

// ============================================================================
// GET /api/admin/orders
// ============================================================================

export class AdminController {
  /**
   * GET /api/admin/orders
   * Paginated, filterable list of all orders (across all customers).
   */
  async getOrders(req: Request, res: Response): Promise<void> {
    try {
      const { status, productType, customerId, search, page = '1', pageSize = '25' } = req.query as Record<string, string>;

      // Validate filters
      if (status && !VALID_STATUSES.has(status)) {
        res.status(400).json({ error: 'Validation Error', message: `Invalid status: ${status}` });
        return;
      }
      if (productType && !VALID_TYPES.has(productType)) {
        res.status(400).json({ error: 'Validation Error', message: `Invalid productType: ${productType}` });
        return;
      }

      const pageNum = Math.max(1, parseInt(page) || 1);
      const pageSizeNum = Math.min(10000, Math.max(1, parseInt(pageSize) || 25));
      const skip = (pageNum - 1) * pageSizeNum;

      const where = {
        ...(status ? { status: status as OrderStatus } : {}),
        ...(productType ? { productType: productType as ProductType } : {}),
        ...(customerId ? { customerId } : {}),
        ...(search ? { orderNumber: { contains: search, mode: 'insensitive' as const } } : {}),
      };

      const [orders, total] = await Promise.all([
        prisma.order.findMany({
          where,
          include: {
            items: true,
            customer: {
              select: {
                id: true,
                splynxId: true,
                splynxStatus: true,
                phone: true,
              },
            },
            payments: {
              select: { id: true, amount: true, status: true, gatewayRef: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSizeNum,
        }),
        prisma.order.count({ where }),
      ]);

      logger.info(`[Admin] Fetched ${orders.length} orders (page ${pageNum}, total ${total})`);

      res.status(200).json({
        success: true,
        data: orders,
        count: orders.length,
        total,
        page: pageNum,
        pageSize: pageSizeNum,
        totalPages: Math.ceil(total / pageSizeNum),
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin] Failed to fetch orders');
      res.status(500).json({
        error: 'Failed to fetch orders',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // ============================================================================
  // PATCH /api/admin/orders/:id/status
  // ============================================================================

  /**
   * PATCH /api/admin/orders/:id/status
   * Admin override to transition an order's status.
   */
  async updateOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status, notes } = req.body as { status: string; notes?: string };

      if (!status) {
        res.status(400).json({ error: 'Validation Error', message: 'status is required' });
        return;
      }
      if (!VALID_STATUSES.has(status)) {
        res.status(400).json({ error: 'Validation Error', message: `Invalid status: ${status}` });
        return;
      }

      const order = await prisma.order.findUnique({ where: { id } });
      if (!order) {
        res.status(404).json({ error: 'Not found', message: `Order ${id} not found` });
        return;
      }

      if (order.status === status) {
        res.status(400).json({ error: 'Validation Error', message: `Order is already in status ${status}` });
        return;
      }

      // Log the transition in history
      await orderWorkflowService.transitionStatus(
        order.id,
        order.productType,
        order.status,
        status as OrderStatus,
        notes || 'Admin status override',
        'admin',
      );

      // Update the order
      const updated = await prisma.order.update({
        where: { id },
        data: { status: status as OrderStatus },
        include: { items: true },
      });

      logger.info(`[Admin] Order ${id} status: ${order.status} → ${status}`);

      res.status(200).json({
        success: true,
        message: `Order status updated to ${status}`,
        data: updated,
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin] Failed to update order status');
      res.status(500).json({
        error: 'Failed to update order status',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // ============================================================================
  // GET /api/admin/customers
  // ============================================================================

  /**
   * GET /api/admin/customers
   * Paginated list of all customers, optionally filtered by splynxStatus.
   */
  async getCustomers(req: Request, res: Response): Promise<void> {
    try {
      const { splynxStatus, page = '1', pageSize = '25' } = req.query as Record<string, string>;

      const pageNum = Math.max(1, parseInt(page) || 1);
      const pageSizeNum = Math.min(100, Math.max(1, parseInt(pageSize) || 25));
      const skip = (pageNum - 1) * pageSizeNum;

      const where = splynxStatus ? { splynxStatus } : {};

      const [customers, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          include: {
            orders: {
              select: {
                id: true,
                orderNumber: true,
                productType: true,
                status: true,
                total: true,
                createdAt: true,
              },
              orderBy: { createdAt: 'desc' },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSizeNum,
        }),
        prisma.customer.count({ where }),
      ]);

      logger.info(`[Admin] Fetched ${customers.length} customers (page ${pageNum}, total ${total})`);

      res.status(200).json({
        success: true,
        data: customers,
        count: customers.length,
        total,
        page: pageNum,
        pageSize: pageSizeNum,
        totalPages: Math.ceil(total / pageSizeNum),
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin] Failed to fetch customers');
      res.status(500).json({
        error: 'Failed to fetch customers',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // ============================================================================
  // GET /api/admin/stats
  // ============================================================================

  /**
   * GET /api/admin/stats
   * Dashboard metrics: order counts, customer counts, revenue, breakdowns.
   */
  async getStats(_req: Request, res: Response): Promise<void> {
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        totalOrders,
        ordersThisMonth,
        totalCustomers,
        pendingApprovals,
        ordersByStatus,
        ordersByType,
        revenueResult,
        revenueThisMonthResult,
        recentOrders,
      ] = await Promise.all([
        prisma.order.count(),
        prisma.order.count({ where: { createdAt: { gte: startOfMonth } } }),
        prisma.customer.count(),
        prisma.customer.count({ where: { splynxStatus: 'new' } }),
        prisma.order.groupBy({ by: ['status'], _count: { id: true } }),
        prisma.order.groupBy({ by: ['productType'], _count: { id: true } }),
        prisma.order.aggregate({ _sum: { total: true } }),
        prisma.order.aggregate({
          _sum: { total: true },
          where: { createdAt: { gte: startOfMonth } },
        }),
        prisma.order.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            items: { select: { name: true, quantity: true, price: true } },
            customer: { select: { id: true, splynxId: true, phone: true } },
          },
        }),
      ]);

      const statusBreakdown = Object.fromEntries(
        ordersByStatus.map((r) => [r.status, r._count.id])
      );

      const typeBreakdown = Object.fromEntries(
        ordersByType.map((r) => [r.productType, r._count.id])
      );

      logger.info('[Admin] Stats fetched');

      res.status(200).json({
        success: true,
        data: {
          orders: {
            total: totalOrders,
            thisMonth: ordersThisMonth,
            byStatus: statusBreakdown,
            byType: typeBreakdown,
          },
          customers: {
            total: totalCustomers,
            pendingApprovals,
          },
          revenue: {
            total: revenueResult._sum.total ?? 0,
            thisMonth: revenueThisMonthResult._sum.total ?? 0,
          },
          recentOrders,
        },
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin] Failed to fetch stats');
      res.status(500).json({
        error: 'Failed to fetch stats',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }
}

export const adminController = new AdminController();
