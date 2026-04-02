/**
 * Webhooks Routes
 *
 * Public endpoint — no session authentication.
 * Security is provided by Stripe signature verification.
 *
 * IMPORTANT: This router is mounted in server.ts with express.raw()
 * BEFORE express.json() so the raw body Buffer is available for
 * Stripe signature verification.
 */

import { Router } from 'express';
import { handleStripeWebhook } from '../controllers/webhooks.controller.js';

const router = Router();

/**
 * @swagger
 * /api/webhooks/stripe:
 *   post:
 *     summary: Stripe webhook receiver
 *     tags: [Webhooks]
 *     description: >
 *       Receives and processes Stripe webhook events. No session authentication
 *       is required — requests are validated using the Stripe-Signature header
 *       and STRIPE_WEBHOOK_SECRET. Raw body (application/json) must not be
 *       pre-parsed by express.json().
 *
 *       Handled events:
 *       - `payment_intent.succeeded` — marks Payment SUCCESS; auto-advances SIMPLE orders to PROVISIONING
 *       - `payment_intent.payment_failed` — marks Payment FAILED
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Raw Stripe event payload
 *     parameters:
 *       - in: header
 *         name: Stripe-Signature
 *         required: true
 *         schema:
 *           type: string
 *         description: Stripe webhook signature for verification
 *     responses:
 *       200:
 *         description: Event received and processed (or gracefully ignored)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 received:
 *                   type: boolean
 *       400:
 *         description: Missing or invalid Stripe-Signature header
 *       500:
 *         description: STRIPE_WEBHOOK_SECRET not configured
 */
router.post('/stripe', handleStripeWebhook);

export default router;
