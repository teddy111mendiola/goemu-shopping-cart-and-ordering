/**
 * Health Routes
 * Defines health check endpoints
 */

import { Router } from 'express';
import * as healthController from '../controllers/health.controller.js';

const router = Router();

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/', healthController.getHealth);

export default router;
