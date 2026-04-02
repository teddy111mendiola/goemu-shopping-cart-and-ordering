import { Router } from 'express';
import { adminApprovalsController } from '../controllers/admin-approvals.controller.js';
import { requireAdminAuth } from '../middleware/admin-auth.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/admin/approvals:
 *   get:
 *     summary: List customers pending account verification
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of pending customers with their orders
 *       401:
 *         description: Unauthorized — invalid or missing Bearer token
 */
router.get('/', requireAdminAuth, (req, res) =>
  adminApprovalsController.getPendingCustomers(req, res),
);

/**
 * @swagger
 * /api/admin/approvals/{customerId}/approve:
 *   post:
 *     summary: Approve a customer account — activates in Splynx and advances SIMPLE orders
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Customer approved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Customer not found
 *       500:
 *         description: Approval failed
 */
router.post('/:customerId/approve', requireAdminAuth, (req, res) =>
  adminApprovalsController.approveCustomer(req, res),
);

export default router;
