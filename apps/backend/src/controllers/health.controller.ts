/**
 * Health Controller
 * Handles HTTP requests for health check endpoints
 */

import type { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import * as healthService from '../services/health.service.js';

/**
 * GET /api/health
 * Health check endpoint
 */
export const getHealth = (_req: Request, res: Response): void => {
  logger.debug('[Health] Health check requested');

  const healthStatus = healthService.getHealthStatus();

  res.json(healthStatus);
};
