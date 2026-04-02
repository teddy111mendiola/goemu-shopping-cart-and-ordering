/**
 * Signup Routes
 *
 * Public endpoint for the full new-customer onboarding wizard.
 * No authentication required — this creates accounts.
 *
 * Design: single POST /api/signup endpoint. Nothing is persisted until all
 * validation passes (email dupe check, Splynx creation). Stripe Customer is
 * created inside the handler only after Splynx succeeds.
 */

import { Router } from 'express';
import { signupController } from '../controllers/signup.controller.js';
import { authLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/signup:
 *   post:
 *     summary: Complete new-customer signup
 *     tags: [Signup]
 *     description: >
 *       Full onboarding orchestration. Nothing is saved until all validation
 *       passes — Stripe Customer is created only after Splynx succeeds.
 *       Steps: validate → email dupe check → Splynx customer → Stripe Customer
 *       + PaymentMethod → GoEmu Customer DB record → order → welcome email.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, paymentMethodId, cartItems]
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               suburb:
 *                 type: string
 *               state:
 *                 type: string
 *               postcode:
 *                 type: string
 *               paymentMethodId:
 *                 type: string
 *                 description: Stripe PaymentMethod ID from stripe.createPaymentMethod()
 *               cartItems:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Signup successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 orderNumber:
 *                   type: string
 *       400:
 *         description: Validation error
 *       409:
 *         description: Email already in use
 *       500:
 *         description: Unexpected error
 */
/**
 * @swagger
 * /api/signup/check-email:
 *   get:
 *     summary: Check whether an email is available for signup
 *     tags: [Signup]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *     responses:
 *       200:
 *         description: Availability result
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 available:
 *                   type: boolean
 *       400:
 *         description: Missing or invalid email
 */
router.get('/check-email', (req, res) => signupController.checkEmail(req, res));

router.post('/', authLimiter, (req, res) => signupController.signup(req, res));

export default router;
