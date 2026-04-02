/**
 * Stripe Service
 *
 * Handles Stripe payment operations: customer creation, PaymentMethod
 * attachment, PaymentIntent creation/retrieval, and webhook event verification.
 *
 * All methods throw if STRIPE_SECRET_KEY is not configured.
 */

import Stripe from 'stripe';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

// ============================================================================
// Stripe Service
// ============================================================================

class StripeService {
  private client: Stripe | null = null;

  private getClient(): Stripe {
    if (!this.client) {
      if (!env.stripeSecretKey) {
        throw new Error('Stripe is not configured — STRIPE_SECRET_KEY is missing');
      }
      this.client = new Stripe(env.stripeSecretKey, {
        apiVersion: '2026-02-25.clover',
      });
    }
    return this.client;
  }

  /**
   * Create a Stripe Customer record.
   * Called inside POST /api/signup after Splynx validation passes.
   */
  async createCustomer(email: string, name: string): Promise<Stripe.Customer> {
    const stripe = this.getClient();
    logger.info(`[Stripe Service] Creating customer for: ${email}`);
    const customer = await stripe.customers.create({ email, name });
    logger.info(`[Stripe Service] Customer created: ${customer.id}`);
    return customer;
  }

  /**
   * Attach a PaymentMethod to a Stripe Customer and set it as the default.
   * Called after the customer confirms the card on the frontend.
   */
  async attachPaymentMethod(
    stripeCustomerId: string,
    paymentMethodId: string
  ): Promise<Stripe.PaymentMethod> {
    const stripe = this.getClient();
    logger.info(
      `[Stripe Service] Attaching payment method ${paymentMethodId} to customer ${stripeCustomerId}`
    );

    // Attach the PaymentMethod to the customer
    const paymentMethod = await stripe.paymentMethods.attach(paymentMethodId, {
      customer: stripeCustomerId,
    });

    // Set as the default invoice payment method
    await stripe.customers.update(stripeCustomerId, {
      invoice_settings: { default_payment_method: paymentMethodId },
    });

    logger.info('[Stripe Service] PaymentMethod attached and set as default');
    return paymentMethod;
  }

  /**
   * Create a PaymentIntent for a one-off charge.
   *
   * @param amountCents - Amount in the smallest currency unit (e.g. cents for AUD)
   * @param currency    - ISO currency code (e.g. 'aud')
   * @param stripeCustomerId - Stripe Customer ID to charge
   * @param metadata    - Optional key/value metadata to attach to the PaymentIntent
   */
  async createPaymentIntent(
    amountCents: number,
    currency: string,
    stripeCustomerId: string,
    metadata?: Record<string, string>
  ): Promise<Stripe.PaymentIntent> {
    const stripe = this.getClient();
    logger.info(
      `[Stripe Service] Creating PaymentIntent: ${amountCents} ${currency.toUpperCase()} for customer ${stripeCustomerId}`
    );
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency,
      customer: stripeCustomerId,
      // Use the customer's default payment method automatically
      payment_method_types: ['card'],
      metadata,
    });
    logger.info(`[Stripe Service] PaymentIntent created: ${paymentIntent.id}`);
    return paymentIntent;
  }

  /**
   * Retrieve a PaymentIntent by ID (used by the confirm endpoint to sync status).
   */
  async retrievePaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    const stripe = this.getClient();
    logger.debug(`[Stripe Service] Retrieving PaymentIntent: ${paymentIntentId}`);
    return stripe.paymentIntents.retrieve(paymentIntentId);
  }

  /**
   * Retrieve the default PaymentMethod attached to a Stripe Customer.
   * Returns null if the customer has no default payment method.
   */
  async getDefaultPaymentMethod(stripeCustomerId: string): Promise<Stripe.PaymentMethod | null> {
    const stripe = this.getClient();
    const customer = await stripe.customers.retrieve(stripeCustomerId, {
      expand: ['invoice_settings.default_payment_method'],
    });
    if (!customer || customer.deleted) return null;

    const pm = (customer as Stripe.Customer).invoice_settings?.default_payment_method;
    if (!pm || typeof pm === 'string') return null;
    return pm as Stripe.PaymentMethod;
  }

  /**
   * Retrieve a PaymentMethod by ID.
   */
  async getPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    const stripe = this.getClient();
    logger.debug(`[Stripe Service] Retrieving PaymentMethod: ${paymentMethodId}`);
    return stripe.paymentMethods.retrieve(paymentMethodId);
  }

  /**
   * Verify and construct a Stripe webhook event from the raw request body.
   *
   * Throws `Stripe.errors.StripeSignatureVerificationError` if the signature is invalid.
   * This method is synchronous — do NOT await it.
   */
  constructWebhookEvent(
    payload: Buffer,
    signature: string,
    webhookSecret: string
  ): Stripe.Event {
    const stripe = this.getClient();
    return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  }
}

export const stripeService = new StripeService();
