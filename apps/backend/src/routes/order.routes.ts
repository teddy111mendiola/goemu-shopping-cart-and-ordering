/**
 * Order Routes
 * All routes require authentication (requireAuth middleware).
 */

import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  getOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  cancelOrder,
} from '../controllers/order.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

router.get('/', requireAuth, getOrders);
router.get('/:id', requireAuth, getOrder);
router.post('/', requireAuth, createOrder);
router.patch('/:id/status', requireAuth, updateOrderStatus);
router.delete('/:id', requireAuth, cancelOrder);

export default router;
