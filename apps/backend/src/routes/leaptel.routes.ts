/**
 * Leaptel/NBN Routes
 * Defines NBN service endpoints via Leaptel Wholesale API
 */

import { Router } from 'express';
import * as leaptelController from '../controllers/leaptel.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/nbn/address-search:
 *   post:
 *     summary: Search for NBN-serviceable addresses
 *     description: Search for addresses that are serviceable by NBN using structured address parameters
 *     tags: [NBN]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/NBNAddressSearchRequest'
 *           example:
 *             streetNumber: "123"
 *             streetName: "Main Street"
 *             suburb: "Sydney"
 *             state: "NSW"
 *             postcode: "2000"
 *             unit: "5A"
 *             level: "2"
 *     responses:
 *       200:
 *         description: Successful address search
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NBNAddressSearchResponse'
 *       400:
 *         description: Invalid request (missing required fields - streetNumber, streetName, suburb, state, postcode)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/address-search', leaptelController.searchAddresses);

/**
 * @swagger
 * /api/nbn/qualify:
 *   post:
 *     summary: Check NBN service availability
 *     description: Qualify an address for NBN service and get available speed tiers
 *     tags: [NBN]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/NBNQualifyRequest'
 *     responses:
 *       200:
 *         description: Service qualification successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NBNQualifyResponse'
 *       400:
 *         description: Invalid request (missing locationId)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/qualify', leaptelController.qualifyService);

/**
 * @swagger
 * /api/nbn/orders:
 *   post:
 *     summary: Place an NBN service order
 *     description: |
 *       Creates a GoEmu order and runs the full NBN workflow:
 *       SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED | PENDING_ACTIVATION.
 *       Re-qualifies the address with Leaptel, saves the result to the DB, and
 *       submits to Leaptel (best-effort — endpoint path pending API docs confirmation).
 *       Requires authentication.
 *     tags: [NBN]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [locationId, address, suburb, state, postcode, planName, speedTier, contactName, contactPhone, contactEmail]
 *             properties:
 *               locationId:
 *                 type: string
 *                 example: "LOC-ABC123"
 *               address:
 *                 type: string
 *                 example: "123 Main Street"
 *               suburb:
 *                 type: string
 *                 example: "Sydney"
 *               state:
 *                 type: string
 *                 example: "NSW"
 *               postcode:
 *                 type: string
 *                 example: "2000"
 *               planName:
 *                 type: string
 *                 example: "NBN 100/20"
 *               planPrice:
 *                 type: number
 *                 example: 79.95
 *               speedTier:
 *                 type: string
 *                 example: "Home Fast"
 *               contactName:
 *                 type: string
 *               contactPhone:
 *                 type: string
 *               contactEmail:
 *                 type: string
 *               existingInfra:
 *                 type: boolean
 *                 description: "true = skip tech visit (PENDING_ACTIVATION); false = tech visit required (APPOINTMENT_REQUIRED)"
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Missing required fields or no GoEmu customer record
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Internal server error
 */
router.post('/orders', requireAuth, leaptelController.placeOrder);

// /**
//  * @swagger
//  * /api/nbn/activate:
//  *   post:
//  *     summary: Activate an NBN service
//  *     description: Activate a previously ordered NBN service for a customer
//  *     tags: [NBN]
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/NBNActivateRequest'
//  *     responses:
//  *       200:
//  *         description: Service activation successful
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/NBNActivateResponse'
//  *       400:
//  *         description: Invalid request (missing required fields)
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       500:
//  *         description: Internal server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.post('/activate', leaptelController.activateService);

export default router;
