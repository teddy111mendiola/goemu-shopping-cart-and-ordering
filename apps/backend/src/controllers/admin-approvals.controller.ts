import type { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { approvalsService } from '../services/approvals.service.js';

export class AdminApprovalsController {

  /**
   * GET /api/admin/approvals
   * Returns all customers with splynxStatus='new' (pending verification).
   */
  async getPendingCustomers(req: Request, res: Response): Promise<void> {
    try {
      const customers = await approvalsService.getPendingCustomers();
      logger.info(`[Admin Approvals] Fetched ${customers.length} pending customers`);
      res.status(200).json({ success: true, data: customers, count: customers.length });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin Approvals] Failed to fetch pending customers');
      res.status(500).json({
        error: 'Failed to fetch pending customers',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  /**
   * POST /api/admin/approvals/:customerId/approve
   * Activates a customer: Splynx status → 'active', advances SIMPLE orders.
   */
  async approveCustomer(req: Request, res: Response): Promise<void> {
    try {
      const { customerId } = req.params;

      if (!customerId) {
        res.status(400).json({ error: 'Validation Error', message: 'customerId is required' });
        return;
      }

      const result = await approvalsService.approveCustomer(customerId);

      logger.info(
        `[Admin Approvals] Customer ${customerId} approved — ` +
        `${result.advancedOrders.length} order(s) advanced, ` +
        `${result.pendingNBNOrders.length} NBN order(s) pending qualification`,
      );

      res.status(200).json({
        success: true,
        message: 'Customer approved and account activated.',
        splynxId: result.splynxId,
        advancedOrders: result.advancedOrders,
        pendingNBNOrders: result.pendingNBNOrders,
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin Approvals] Failed to approve customer');
      const message = error instanceof Error ? error.message : 'Unexpected error';
      const status = message.includes('not found') ? 404 : 500;
      res.status(status).json({ error: 'Approval failed', message });
    }
  }
}

export const adminApprovalsController = new AdminApprovalsController();
