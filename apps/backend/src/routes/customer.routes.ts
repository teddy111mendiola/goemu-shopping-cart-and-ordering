import { Router } from 'express';
import {
  createCustomer,
  getCustomer,
  searchCustomers,
} from '../controllers/customer.controller.js';

/**
 * Customer Routes
 *
 * Endpoints:
 * - POST /api/customers - Create new customer in Splynx
 * - GET /api/customers/:id - Get customer by Splynx ID
 * - GET /api/customers/search - Search customers
 */

const router = Router();

/**
 * @swagger
 * /api/customers/search:
 *   get:
 *     summary: Search for customers
 *     description: Search for customers by login or email in Splynx
 *     tags: [Customers]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query (login or email)
 *         example: "john@example.com"
 *     responses:
 *       200:
 *         description: Search results
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 customers:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/SplynxCustomer'
 *       400:
 *         description: Missing or invalid search query
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/search', searchCustomers);

/**
 * @swagger
 * /api/customers:
 *   post:
 *     summary: Create a new customer in Splynx
 *     description: Create a new customer account in Splynx and sync to GoEmu database. Returns the credentials for testing.
 *     tags: [Customers]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateCustomerRequest'
 *           example:
 *             login: "testcustomer"
 *             password: "Test123!@#"
 *             name: "Test Customer"
 *             email: "testcustomer@example.com"
 *             phone: "0400000000"
 *             street_1: "123 Test Street"
 *             city: "Melbourne"
 *             zip_code: "3000"
 *             status: "active"
 *     responses:
 *       201:
 *         description: Customer created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateCustomerResponse'
 *       400:
 *         description: Missing required fields
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       409:
 *         description: Customer already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', createCustomer);

/**
 * @swagger
 * /api/customers/{id}:
 *   get:
 *     summary: Get customer by Splynx ID
 *     description: Retrieve customer details from Splynx by customer ID
 *     tags: [Customers]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Splynx customer ID
 *         example: 12345
 *     responses:
 *       200:
 *         description: Customer details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 customer:
 *                   $ref: '#/components/schemas/SplynxCustomer'
 *       400:
 *         description: Invalid customer ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:id', getCustomer);

export default router;
