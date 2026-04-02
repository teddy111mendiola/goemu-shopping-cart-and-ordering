/**
 * Payments Routes
 *
 * All routes require authentication (requireAuth middleware).
 * Customers may only interact with their own orders and payments.
 */

import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { paymentsController } from '../controllers/payments.controller.js';

const router = Router();

// All payment endpoints require an authenticated session
router.use(requireAuth);

/**
 * @swagger
 * /api/payments/create-intent:
 *   post:
 *     summary: Create a Stripe PaymentIntent for an order
 *     tags: [Payments]
 *     security:
 *       - cookieAuth: []
 *     description: >
 *       Creates a Stripe PaymentIntent for the specified order and stores a
 *       PENDING Payment record in the database. Returns `clientSecret` for
 *       the frontend to confirm the payment via Stripe Elements.
 *       If a PENDING intent already exists for the order, the existing
 *       clientSecret is returned instead of creating a duplicate.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [orderId]
 *             properties:
 *               orderId:
 *                 type: string
 *                 description: GoEmu Order ID (cuid)
 *     responses:
 *       201:
 *         description: PaymentIntent created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 clientSecret:
 *                   type: string
 *                   description: Stripe PaymentIntent client_secret for frontend confirmation
 *                 paymentId:
 *                   type: string
 *                   description: GoEmu Payment record ID
 *       200:
 *         description: Existing PENDING PaymentIntent returned
 *       400:
 *         description: Validation error or no Stripe customer linked
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Order does not belong to the authenticated customer
 *       404:
 *         description: Order not found
 *       500:
 *         description: Stripe or database error
 */
router.post('/create-intent', (req, res) => paymentsController.createIntent(req, res));

/**
 * @swagger
 * /api/payments/confirm:
 *   post:
 *     summary: Sync a Payment record status from Stripe
 *     tags: [Payments]
 *     security:
 *       - cookieAuth: []
 *     description: >
 *       Re-fetches the PaymentIntent status from Stripe and updates the local
 *       Payment record. Call this after stripe.confirmCardPayment() resolves
 *       on the frontend for immediate feedback. Webhooks remain the authoritative
 *       source for payment state.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentIntentId]
 *             properties:
 *               paymentIntentId:
 *                 type: string
 *                 description: Stripe PaymentIntent ID (pi_...)
 *     responses:
 *       200:
 *         description: Payment status synced
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 status:
 *                   type: string
 *                   enum: [PENDING, PROCESSING, SUCCESS, FAILED, REFUNDED]
 *                 payment:
 *                   type: object
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Payment does not belong to the authenticated customer
 *       404:
 *         description: Payment record not found
 *       500:
 *         description: Stripe or database error
 */
router.post('/confirm', (req, res) => paymentsController.confirm(req, res));

/**
 * @swagger
 * /api/payments/method:
 *   get:
 *     summary: Get the customer's default payment method
 *     tags: [Payments]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Payment method details or { hasMethod: false }
 *   post:
 *     summary: Set / replace the customer's default payment method
 *     tags: [Payments]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentMethodId]
 *             properties:
 *               paymentMethodId:
 *                 type: string
 *                 description: Stripe PaymentMethod ID (pm_...)
 *     responses:
 *       200:
 *         description: Payment method updated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.get('/method', (req, res) => paymentsController.getMethod(req, res));
router.post('/method', (req, res) => paymentsController.setMethod(req, res));

/**
 * @swagger
 * /api/payments/{id}:
 *   get:
 *     summary: Retrieve a single Payment record
 *     tags: [Payments]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: GoEmu Payment record ID (cuid)
 *     responses:
 *       200:
 *         description: Payment record
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *       400:
 *         description: Missing ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Payment does not belong to the authenticated customer
 *       404:
 *         description: Payment not found
 *       500:
 *         description: Database error
 */
router.get('/:id', (req, res) => paymentsController.getPayment(req, res));

export default router;
