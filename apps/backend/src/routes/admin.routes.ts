import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { requireAdminAuth } from '../middleware/admin-auth.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/admin/orders:
 *   get:
 *     summary: List all orders (admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: productType
 *         schema:
 *           type: string
 *       - in: query
 *         name: customerId
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 25
 *     responses:
 *       200:
 *         description: Paginated list of orders
 *       401:
 *         description: Unauthorized
 */
router.get('/orders', requireAdminAuth, (req, res) => adminController.getOrders(req, res));

/**
 * @swagger
 * /api/admin/orders/{id}/status:
 *   patch:
 *     summary: Update order status (admin override)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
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
 *             properties:
 *               status:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 *       400:
 *         description: Validation error
 *       404:
 *         description: Order not found
 *       401:
 *         description: Unauthorized
 */
router.patch('/orders/:id/status', requireAdminAuth, (req, res) =>
  adminController.updateOrderStatus(req, res),
);

/**
 * @swagger
 * /api/admin/customers:
 *   get:
 *     summary: List all customers (admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: splynxStatus
 *         schema:
 *           type: string
 *           enum: [new, active, inactive, blocked]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 25
 *     responses:
 *       200:
 *         description: Paginated list of customers
 *       401:
 *         description: Unauthorized
 */
router.get('/customers', requireAdminAuth, (req, res) => adminController.getCustomers(req, res));

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Dashboard metrics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats
 *       401:
 *         description: Unauthorized
 */
router.get('/stats', requireAdminAuth, (req, res) => adminController.getStats(req, res));

export default router;
