/**
 * Payments Controller
 *
 * Handles payment intent creation, status confirmation, and retrieval.
 * All endpoints require authentication — the authenticated customer may only
 * interact with their own orders and payments.
 *
 * Endpoints:
 * - POST /api/payments/create-intent — create a Stripe PaymentIntent + Payment DB record
 * - POST /api/payments/confirm       — sync Payment status from Stripe after client confirms
 * - GET  /api/payments/:id           — retrieve a single Payment record
 */

import type { Request, Response } from 'express';
import { PaymentStatus } from '@prisma/client';
import { logger } from '../config/logger.js';
import { stripeService } from '../services/integrations/stripe.service.js';
import { prisma } from '../config/database.js';

// ============================================================================
// Helpers
// ============================================================================

/** Map a Stripe PaymentIntent status to our PaymentStatus enum. */
function toPaymentStatus(stripeStatus: string): PaymentStatus {
  switch (stripeStatus) {
    case 'succeeded':
      return PaymentStatus.SUCCESS;
    case 'canceled':
      return PaymentStatus.FAILED;
    default:
      return PaymentStatus.PROCESSING;
  }
}

/** Convert a decimal dollar amount to integer cents (e.g. 99.99 → 9999). */
function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

// ============================================================================
// Controller
// ============================================================================

export class PaymentsController {

  // --------------------------------------------------------------------------
  // POST /api/payments/create-intent
  // --------------------------------------------------------------------------

  async createIntent(req: Request, res: Response): Promise<void> {
    try {
      const { orderId } = req.body as { orderId?: string };
      const goEmuCustomerId = req.customer?.goEmuCustomerId;

      if (!orderId) {
        res.status(400).json({ error: 'Validation error', message: 'orderId is required' });
        return;
      }
      if (!goEmuCustomerId) {
        res.status(401).json({ error: 'Unauthorized', message: 'No customer record found' });
        return;
      }

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { customer: true },
      });

      if (!order) {
        res.status(404).json({ success: false, error: 'Order not found' });
        return;
      }

      if (order.customerId !== goEmuCustomerId) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      const stripeCustomerId = order.customer.stripeCustomerId;

      if (!stripeCustomerId) {
        res.status(400).json({
          error: 'Payment not available',
          message: 'No payment method on file. Please add a card in your dashboard first.',
        });
        return;
      }

      // Check whether a PENDING PaymentIntent already exists for this order
      const existing = await prisma.payment.findFirst({
        where: { orderId, status: PaymentStatus.PENDING },
      });
      if (existing?.gatewayRef) {
        const pi = await stripeService.retrievePaymentIntent(existing.gatewayRef);
        res.status(200).json({
          success: true,
          clientSecret: pi.client_secret,
          paymentId: existing.id,
        });
        return;
      }

      const amountCents = toCents(order.total);
      const currency = 'aud';

      logger.info(`[Payments Controller] Creating PaymentIntent for order ${order.orderNumber} — $${order.total} AUD`);

      const paymentIntent = await stripeService.createPaymentIntent(
        amountCents,
        currency,
        stripeCustomerId,
        { orderId, orderNumber: order.orderNumber, productType: order.productType }
      );

      const payment = await prisma.payment.create({
        data: {
          orderId,
          amount: order.total,
          currency,
          status: PaymentStatus.PENDING,
          gateway: 'stripe',
          gatewayRef: paymentIntent.id,
          paymentMethod: 'card',
        },
      });

      logger.info(`[Payments Controller] PaymentIntent ${paymentIntent.id} created for order ${order.orderNumber}`);

      res.status(201).json({
        success: true,
        clientSecret: paymentIntent.client_secret,
        paymentId: payment.id,
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Payments Controller] createIntent failed');
      res.status(500).json({
        error: 'Failed to create payment intent',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // --------------------------------------------------------------------------
  // POST /api/payments/confirm
  // --------------------------------------------------------------------------

  async confirm(req: Request, res: Response): Promise<void> {
    try {
      const { paymentIntentId } = req.body as { paymentIntentId?: string };
      const goEmuCustomerId = req.customer?.goEmuCustomerId;

      if (!paymentIntentId) {
        res.status(400).json({ error: 'Validation error', message: 'paymentIntentId is required' });
        return;
      }
      if (!goEmuCustomerId) {
        res.status(401).json({ error: 'Unauthorized', message: 'No customer record found' });
        return;
      }

      const paymentIntent = await stripeService.retrievePaymentIntent(paymentIntentId);

      const payment = await prisma.payment.findFirst({
        where: { gatewayRef: paymentIntentId },
        include: { order: { select: { customerId: true } } },
      });

      if (!payment) {
        res.status(404).json({ success: false, error: 'Payment record not found' });
        return;
      }

      if (payment.order.customerId !== goEmuCustomerId) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      const newStatus = toPaymentStatus(paymentIntent.status);

      const updated = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: newStatus,
          ...(newStatus === PaymentStatus.SUCCESS && { paidAt: new Date() }),
        },
      });

      logger.info(`[Payments Controller] Payment ${payment.id} confirmed — status: ${newStatus}`);

      res.status(200).json({ success: true, status: newStatus, payment: updated });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Payments Controller] confirm failed');
      res.status(500).json({
        error: 'Failed to confirm payment',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // --------------------------------------------------------------------------
  // GET /api/payments/:id
  // --------------------------------------------------------------------------

  async getPayment(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const goEmuCustomerId = req.customer?.goEmuCustomerId;

      if (!id) {
        res.status(400).json({ error: 'Validation error', message: 'Payment ID is required' });
        return;
      }
      if (!goEmuCustomerId) {
        res.status(401).json({ error: 'Unauthorized', message: 'No customer record found' });
        return;
      }

      const payment = await prisma.payment.findUnique({
        where: { id },
        include: { order: { select: { customerId: true, orderNumber: true, productType: true } } },
      });

      if (!payment) {
        res.status(404).json({ success: false, error: 'Payment not found' });
        return;
      }

      if (payment.order.customerId !== goEmuCustomerId) {
        res.status(403).json({ success: false, error: 'Forbidden' });
        return;
      }

      res.status(200).json({ success: true, data: payment });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Payments Controller] getPayment failed');
      res.status(500).json({
        error: 'Failed to retrieve payment',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // --------------------------------------------------------------------------
  // GET /api/payments/method
  // --------------------------------------------------------------------------

  async getMethod(req: Request, res: Response): Promise<void> {
    try {
      const goEmuCustomerId = req.customer?.goEmuCustomerId;
      if (!goEmuCustomerId) {
        res.status(401).json({ error: 'Unauthorized', message: 'No customer record found' });
        return;
      }

      const customer = await prisma.customer.findUnique({ where: { id: goEmuCustomerId } });
      if (!customer?.stripeCustomerId) {
        res.status(200).json({ success: true, hasMethod: false });
        return;
      }

      const pm = await stripeService.getDefaultPaymentMethod(customer.stripeCustomerId);
      if (!pm?.card) {
        res.status(200).json({ success: true, hasMethod: false });
        return;
      }

      res.status(200).json({
        success: true,
        hasMethod: true,
        paymentMethodId: pm.id,
        card: {
          brand: pm.card.brand,
          last4: pm.card.last4,
          expMonth: pm.card.exp_month,
          expYear: pm.card.exp_year,
        },
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Payments Controller] getMethod failed');
      res.status(500).json({
        error: 'Failed to retrieve payment method',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // --------------------------------------------------------------------------
  // POST /api/payments/method
  // --------------------------------------------------------------------------

  async setMethod(req: Request, res: Response): Promise<void> {
    try {
      const { paymentMethodId } = req.body as { paymentMethodId?: string };
      const goEmuCustomerId = req.customer?.goEmuCustomerId;

      if (!paymentMethodId) {
        res.status(400).json({ error: 'Validation error', message: 'paymentMethodId is required' });
        return;
      }
      if (!goEmuCustomerId) {
        res.status(401).json({ error: 'Unauthorized', message: 'No customer record found' });
        return;
      }

      const customer = await prisma.customer.findUnique({ where: { id: goEmuCustomerId } });
      if (!customer) {
        res.status(404).json({ success: false, error: 'Customer not found' });
        return;
      }

      let stripeCustomerId = customer.stripeCustomerId;
      if (!stripeCustomerId) {
        const email = req.customer?.email ?? '';
        if (!email) {
          res.status(400).json({
            error: 'Payment not available',
            message: 'Account email is missing — cannot set up payment.',
          });
          return;
        }
        const stripeCustomer = await stripeService.createCustomer(email, req.customer?.name ?? '');
        stripeCustomerId = stripeCustomer.id;
        await prisma.customer.update({
          where: { id: goEmuCustomerId },
          data: { stripeCustomerId },
        });
        logger.info(`[Payments Controller] Stripe customer ${stripeCustomerId} auto-created`);
      }

      await stripeService.attachPaymentMethod(stripeCustomerId, paymentMethodId);
      logger.info(`[Payments Controller] Payment method ${paymentMethodId} set for ${goEmuCustomerId}`);

      res.status(200).json({ success: true, message: 'Payment method updated successfully' });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Payments Controller] setMethod failed');
      res.status(500).json({
        error: 'Failed to update payment method',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }
}

export const paymentsController = new PaymentsController();
