import { Router } from 'express';
import { productsController } from '../controllers/products.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Internet services and tariff plans (sourced from Splynx)
 */

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products with optional filters
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [internet, voice, custom]
 *         description: Filter by Splynx tariff type
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Minimum monthly price
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Maximum monthly price
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name or description
 *     responses:
 *       200:
 *         description: List of products
 */
router.get('/', (req, res) => productsController.getProducts(req, res));

/**
 * @swagger
 * /api/products/featured:
 *   get:
 *     summary: Get featured products (sorted by price)
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 6
 *     responses:
 *       200:
 *         description: List of featured products
 */
router.get('/featured', (req, res) => productsController.getFeaturedProducts(req, res));

/**
 * @swagger
 * /api/products/search:
 *   get:
 *     summary: Search products by name or description
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Search results
 *       400:
 *         description: Missing search query
 */
router.get('/search', (req, res) => productsController.searchProducts(req, res));

/**
 * @swagger
 * /api/products/nbn/plans:
 *   get:
 *     summary: Get NBN internet plans from Splynx
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of NBN plans
 */
router.get('/nbn/plans', (req, res) => productsController.getNBNPlans(req, res));

/**
 * @swagger
 * /api/products/mobile/plans:
 *   get:
 *     summary: Get mobile plans from Splynx custom tariffs
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of mobile plans
 */
router.get('/mobile/plans', (req, res) => productsController.getMobilePlans(req, res));

/**
 * @swagger
 * /api/products/cloudtalk/plans:
 *   get:
 *     summary: Get CloudTalk VoIP plans from Splynx
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of CloudTalk plans
 */
router.get('/cloudtalk/plans', (req, res) => productsController.getCloudTalkPlans(req, res));

/**
 * @swagger
 * /api/products/it-services:
 *   get:
 *     summary: Get IT services from Splynx custom tariffs
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of IT services
 */
router.get('/it-services', (req, res) => productsController.getITServices(req, res));

/**
 * @swagger
 * /api/products/customer/{customerId}/services/{serviceId}:
 *   get:
 *     summary: Get a specific internet service by ID for a customer
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Splynx customer ID
 *       - in: path
 *         name: serviceId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Splynx internet service ID
 *     responses:
 *       200:
 *         description: Service details
 *       404:
 *         description: Service not found
 *       400:
 *         description: Invalid customer ID or service ID
 */
router.get('/customer/:customerId/services/:serviceId', (req, res) => productsController.getCustomerServiceById(req, res));

/**
 * @swagger
 * /api/products/customer/{customerId}/services:
 *   get:
 *     summary: Get all active services for a customer
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Splynx customer ID
 *     responses:
 *       200:
 *         description: Customer's active internet and voice services
 *       400:
 *         description: Invalid customer ID
 */
router.get('/customer/:customerId/services', (req, res) => productsController.getCustomerServices(req, res));

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Get a single tariff by ID from Splynx
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [internet, voice, custom]
 *           default: internet
 *     responses:
 *       200:
 *         description: Product details
 *       404:
 *         description: Product not found
 */
router.get('/:id', (req, res) => productsController.getProductById(req, res));

export default router;
