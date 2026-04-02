/**
 * Approvals Service
 *
 * Manages the staff approval flow for new customer accounts.
 *
 * Flow:
 *   - New signups create Splynx customers with status='new' (not 'active')
 *   - Staff review pending customers in the admin approvals panel
 *   - On approval:
 *       1. Splynx customer status updated to 'active'
 *       2. GoEmu DB customer.splynxStatus updated to 'active'
 *       3. SIMPLE orders (MOBILE/CLOUDTALK/IT_SERVICES) advance SUBMITTED → PROVISIONING
 *       4. NBN orders remain SUBMITTED (qualification triggered separately)
 */

import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import { splynxCustomerService } from './integrations/splynx-customer.service.js';
import { stripeService } from './integrations/stripe.service.js';
import { orderWorkflowService } from './order-workflow.service.js';
import type { Order, OrderItem } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface PendingCustomer {
  id: string;
  splynxId: number | null;
  splynxStatus: string;
  phone: string | null;
  street: string | null;
  suburb: string | null;
  state: string | null;
  postcode: string | null;
  createdAt: Date;
  orders: (Order & { items: OrderItem[] })[];
  // Enriched from Splynx (null if fetch fails)
  splynxName: string | null;
  splynxEmail: string | null;
  splynxLogin: string | null;
  splynxPhone: string | null;
}

export interface ApproveResult {
  splynxId: number;
  advancedOrders: string[];      // order IDs that moved to PROVISIONING
  pendingNBNOrders: string[];    // order IDs that stayed SUBMITTED (NBN)
}

// ============================================================================
// Service
// ============================================================================

class ApprovalsService {

  /**
   * Returns all customers pending verification (splynxStatus = 'new').
   * Includes their orders and order items for the approvals panel.
   */
  async getPendingCustomers(): Promise<PendingCustomer[]> {
    const customers = await prisma.customer.findMany({
      where: { splynxStatus: 'new' },
      include: {
        orders: {
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Enrich each customer with live Splynx data (name, email, login) in parallel.
    // Failures are non-critical — fields fall back to null so the panel still renders.
    const enriched = await Promise.all(
      customers.map(async (c) => {
        let splynxName: string | null = null;
        let splynxEmail: string | null = null;
        let splynxLogin: string | null = null;
        let splynxPhone: string | null = null;

        if (c.splynxId) {
          try {
            const profile = await splynxCustomerService.getCustomerById(c.splynxId);
            splynxName = profile.name ?? null;
            splynxEmail = profile.email ?? null;
            splynxLogin = profile.login ?? null;
            splynxPhone = profile.phone ?? null;
          } catch {
            logger.warn(`[Approvals] Could not fetch Splynx profile for ID ${c.splynxId}`);
          }
        }

        return { ...c, splynxName, splynxEmail, splynxLogin, splynxPhone };
      })
    );

    return enriched as unknown as PendingCustomer[];
  }

  /**
   * Approves a customer:
   *   1. Fetches the GoEmu customer (validates existence)
   *   2. Updates Splynx customer status to 'active'
   *   3. Updates GoEmu DB splynxStatus to 'active'
   *   4. Advances SUBMITTED SIMPLE orders to PROVISIONING
   *   5. Returns IDs of advanced orders + NBN orders left pending
   */
  async approveCustomer(customerId: string): Promise<ApproveResult> {
    // Step 1: Fetch GoEmu customer
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        orders: {
          where: { status: 'SUBMITTED' },
          include: { items: true },
        },
      },
    });

    if (!customer) {
      throw new Error(`Customer ${customerId} not found`);
    }

    if (!customer.splynxId) {
      throw new Error(`Customer ${customerId} has no linked Splynx account`);
    }

    // Step 2: Update Splynx customer to 'active'
    const splynxProfile = await splynxCustomerService.updateCustomer(customer.splynxId, { status: 'active' });
    logger.info(`[Approvals] Splynx customer ${customer.splynxId} set to active`);

    // Step 3: Process deferred Stripe payment method (if present)
    let stripeCustomerId: string | undefined;
    if (customer.pendingPaymentMethodId) {
      try {
        const stripeCustomer = await stripeService.createCustomer(
          splynxProfile.email,
          splynxProfile.name,
        );
        await stripeService.attachPaymentMethod(stripeCustomer.id, customer.pendingPaymentMethodId);
        stripeCustomerId = stripeCustomer.id;
        logger.info(`[Approvals] Stripe customer created and payment method attached: ${stripeCustomer.id}`);

        // Register Stripe Customer in Splynx billing tab (non-critical)
        splynxCustomerService
          .setupPaymentMethod(customer.splynxId, stripeCustomer.id)
          .catch((err: unknown) =>
            logger.warn({ err }, '[Approvals] Splynx payment account registration failed (non-critical)'),
          );
      } catch (stripeError: unknown) {
        // Non-critical path: log and continue — customer is still approved
        logger.error({ err: stripeError }, `[Approvals] Stripe setup failed for customer ${customerId}`);
      }
    }

    // Step 4: Update GoEmu DB — activate + persist Stripe ID + clear pending payment method
    await prisma.customer.update({
      where: { id: customerId },
      data: {
        splynxStatus: 'active',
        ...(stripeCustomerId && { stripeCustomerId }),
        pendingPaymentMethodId: null,
      },
    });

    // Step 5: Advance SIMPLE orders SUBMITTED → PROVISIONING
    const simpleProductTypes = ['MOBILE', 'CLOUDTALK', 'IT_SERVICES'];
    const advancedOrders: string[] = [];
    const pendingNBNOrders: string[] = [];

    for (const order of customer.orders) {
      if (simpleProductTypes.includes(order.productType)) {
        // Log the transition in history
        await orderWorkflowService.transitionStatus(
          order.id,
          order.productType,
          'SUBMITTED',
          'PROVISIONING',
          'Customer approved by staff',
          'admin',
        );
        // Update the order record
        await prisma.order.update({
          where: { id: order.id },
          data: { status: 'PROVISIONING' },
        });
        advancedOrders.push(order.id);
        logger.info(`[Approvals] Order ${order.id} advanced: SUBMITTED → PROVISIONING`);
      } else {
        // NBN order — stays SUBMITTED, staff triggers qualification separately
        pendingNBNOrders.push(order.id);
        logger.info(`[Approvals] Order ${order.id} (NBN) stays SUBMITTED — qualification required`);
      }
    }

    return {
      splynxId: customer.splynxId,
      advancedOrders,
      pendingNBNOrders,
    };
  }
}

export const approvalsService = new ApprovalsService();
