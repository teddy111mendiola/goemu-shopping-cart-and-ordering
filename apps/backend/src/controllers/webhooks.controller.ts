/**
 * Webhooks Controller
 *
 * Handles incoming Stripe webhook events.
 *
 * Security: no session auth — the endpoint is public but protected by
 * Stripe signature verification (STRIPE_WEBHOOK_SECRET). The raw request
 * body (Buffer) must be available; express.raw() must be applied to this
 * route BEFORE express.json() in server.ts.
 *
 * Endpoint:
 * - POST /api/webhooks/stripe
 *
 * Handled events:
 * - payment_intent.succeeded      → Payment → SUCCESS; SIMPLE orders advance SUBMITTED → PROVISIONING
 * - payment_intent.payment_failed → Payment → FAILED
 */

import type { Request, Response } from 'express';
import { PaymentStatus, ProductType, OrderStatus } from '@prisma/client';
import { logger } from '../config/logger.js';
import { stripeService } from '../services/integrations/stripe.service.js';
import { splynxServicesService } from '../services/integrations/splynx-services.service.js';
import { ordersService } from '../services/order.service.js';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';

// Product types that follow the simple workflow (SUBMITTED → PROVISIONING → COMPLETE)
const SIMPLE_PRODUCT_TYPES = new Set<ProductType>([
  ProductType.MOBILE,
  ProductType.CLOUDTALK,
  ProductType.IT_SERVICES,
]);

// ============================================================================
// Webhook Handler
// ============================================================================

/**
 * POST /api/webhooks/stripe
 *
 * Verifies the Stripe signature and dispatches the event to the appropriate
 * handler. Always responds 200 to Stripe for known and unknown events
 * (prevents Stripe from retrying events we intentionally ignore).
 */
export async function handleStripeWebhook(req: Request, res: Response): Promise<void> {
  const webhookSecret = env.stripeWebhookSecret;
  if (!webhookSecret) {
    logger.error('[Webhooks] STRIPE_WEBHOOK_SECRET is not configured');
    res.status(500).json({ error: 'Webhook not configured' });
    return;
  }

  const signature = req.headers['stripe-signature'];
  if (!signature || typeof signature !== 'string') {
    logger.warn('[Webhooks] Missing stripe-signature header');
    res.status(400).json({ error: 'Missing stripe-signature header' });
    return;
  }

  // req.body is a Buffer when express.raw() is applied to this route
  let event;
  try {
    event = stripeService.constructWebhookEvent(req.body as Buffer, signature, webhookSecret);
  } catch (err: unknown) {
    logger.warn({ err }, '[Webhooks] Webhook signature verification failed');
    res.status(400).json({
      error: 'Invalid signature',
      message: err instanceof Error ? err.message : 'Signature verification failed',
    });
    return;
  }

  logger.info(`[Webhooks] Received event: ${event.type} (${event.id})`);

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await onPaymentIntentSucceeded(event.data.object as { id: string });
        break;

      case 'payment_intent.payment_failed':
        await onPaymentIntentFailed(event.data.object as { id: string });
        break;

      default:
        logger.debug(`[Webhooks] Unhandled event type: ${event.type}`);
    }
  } catch (handlerErr: unknown) {
    // Log but still return 200 so Stripe doesn't retry endlessly.
    // Staff can re-process if needed from the Stripe dashboard.
    logger.error({ err: handlerErr }, `[Webhooks] Handler error for ${event.type}`);
  }

  // Always acknowledge receipt to Stripe
  res.status(200).json({ received: true });
}

// ============================================================================
// Event Handlers
// ============================================================================

async function onPaymentIntentSucceeded(paymentIntentObject: { id: string }): Promise<void> {
  const paymentIntentId = paymentIntentObject.id;
  logger.info(`[Webhooks] payment_intent.succeeded: ${paymentIntentId}`);

  const payment = await prisma.payment.findFirst({
    where: { gatewayRef: paymentIntentId },
    include: {
      order: {
        select: { id: true, orderNumber: true, status: true, productType: true },
      },
    },
  });

  if (!payment) {
    logger.warn(`[Webhooks] No Payment record found for PaymentIntent ${paymentIntentId}`);
    return;
  }

  // Update Payment to SUCCESS
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: PaymentStatus.SUCCESS, paidAt: new Date() },
  });

  logger.info(`[Webhooks] Payment ${payment.id} updated to SUCCESS`);

  // Auto-advance SIMPLE orders from SUBMITTED → PROVISIONING
  const order = payment.order;
  if (
    SIMPLE_PRODUCT_TYPES.has(order.productType) &&
    order.status === OrderStatus.SUBMITTED
  ) {
    try {
      await ordersService.updateOrderStatus(
        order.id,
        OrderStatus.PROVISIONING,
        'Payment received — auto-advanced to provisioning',
        'stripe-webhook'
      );
      logger.info(`[Webhooks] Order ${order.orderNumber} advanced SUBMITTED → PROVISIONING`);
    } catch (transitionErr: unknown) {
      logger.warn(
        { err: transitionErr },
        `[Webhooks] Could not auto-advance order ${order.orderNumber}`,
      );
    }
  }

  // Create Splynx service so billing kicks off immediately on payment
  await createSplynxServiceForOrder(order.id);
}

// ============================================================================
// Splynx Service Activation
// ============================================================================

/**
 * Creates a Splynx internet service for the order's customer.
 *
 * Looks up the customer's splynxId and the tariff ID from the first order item's
 * metadata (splynxTariffId). Stores the resulting Splynx service ID on the Order.
 * Fully non-critical — logs warnings and returns gracefully on any failure.
 */
async function createSplynxServiceForOrder(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        customer: { select: { id: true, splynxId: true } },
      },
    });

    if (!order) {
      logger.warn(`[Webhooks] createSplynxService: order ${orderId} not found`);
      return;
    }

    const { splynxId } = order.customer;
    if (!splynxId) {
      logger.warn('[Webhooks] createSplynxService: customer has no splynxId, skipping');
      return;
    }

    if (order.splynxServiceId) {
      logger.info(
        `[Webhooks] Splynx service already exists for order ${order.orderNumber} (ID ${order.splynxServiceId}), skipping`
      );
      return;
    }

    // Read tariff ID from the first order item's metadata
    const firstItem = order.items[0];
    const metadata = firstItem?.metadata as Record<string, unknown> | null;
    const rawTariffId = metadata?.splynxTariffId;
    const tariffId = rawTariffId ? parseInt(String(rawTariffId), 10) : NaN;

    if (!firstItem || isNaN(tariffId)) {
      logger.warn(
        `[Webhooks] createSplynxService: no splynxTariffId in order item metadata for order ${order.orderNumber}`
      );
      return;
    }

    const splynxService = await splynxServicesService.createInternetService({
      customer_id: splynxId,
      tariff_id: tariffId,
      description: firstItem.name,
    });

    // Persist the Splynx service ID on the order
    await prisma.order.update({
      where: { id: orderId },
      data: { splynxServiceId: splynxService.id },
    });

    logger.info(`[Webhooks] Splynx service ${splynxService.id} linked to order ${order.orderNumber}`);
  } catch (err: unknown) {
    // Non-critical — billing team can create the service manually in Splynx
    logger.warn(
      { err },
      `[Webhooks] createSplynxService failed for order ${orderId} (non-critical)`,
    );
  }
}

async function onPaymentIntentFailed(paymentIntentObject: { id: string }): Promise<void> {
  const paymentIntentId = paymentIntentObject.id;
  logger.info(`[Webhooks] payment_intent.payment_failed: ${paymentIntentId}`);

  const payment = await prisma.payment.findFirst({
    where: { gatewayRef: paymentIntentId },
  });

  if (!payment) {
    logger.warn(`[Webhooks] No Payment record found for PaymentIntent ${paymentIntentId}`);
    return;
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: PaymentStatus.FAILED },
  });

  logger.info(`[Webhooks] Payment ${payment.id} updated to FAILED`);
  // Order status is left unchanged — staff handles via EXCEPTION flow if needed
}
