/**
 * Leaptel Controller
 * Handles HTTP requests for NBN service endpoints via Leaptel Wholesale API
 */

import type { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import * as leaptelService from '../services/leaptel.service.js';
import { nbnService } from '../services/nbn.service.js';
import type {
  NBNAddressSearchRequest,
  NBNQualifyRequest,
  NBNActivateRequest,
} from '@shared/shared-types';

/**
 * POST /api/nbn/address-search
 * Search for NBN-serviceable addresses
 */
export const searchAddresses = async (req: Request, res: Response): Promise<void> => {
  try {
    const request: NBNAddressSearchRequest = req.body;

    // Validate required fields — state/postcode are optional (Leaptel can search by streetName + suburb alone)
    const requiredFields = ['streetName'];
    const missingFields = requiredFields.filter(field => !request[field as keyof NBNAddressSearchRequest]);

    if (missingFields.length > 0) {
      res.status(400).json({
        error: 'Invalid request',
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
      return;
    }

    const addressString = [
      request.unit,
      request.level,
      request.streetNumber,
      request.streetName,
      request.suburb,
      request.state,
      request.postcode,
    ].filter(Boolean).join(' ');

    logger.info(`[Leaptel] NBN Address Search: ${addressString}`);

    const results = await leaptelService.searchAddresses(request);

    res.json(results);
  } catch (error) {
    logger.error({ err: error }, '[Leaptel] Error searching NBN addresses');
    res.status(500).json({
      error: 'Failed to search addresses',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/nbn/qualify
 * Check NBN service availability at an address
 */
export const qualifyService = async (req: Request, res: Response): Promise<void> => {
  try {
    const request: NBNQualifyRequest = req.body;

    // Validate request
    if (!request.locationId || request.locationId.trim().length === 0) {
      res.status(400).json({
        error: 'Invalid request',
        message: 'Location ID is required',
      });
      return;
    }

    logger.info(`[Leaptel] NBN Service Qualification: ${request.locationId}`);

    const qualification = await leaptelService.qualifyService(request);

    res.json(qualification);
  } catch (error) {
    logger.error({ err: error }, '[Leaptel] Error qualifying NBN service');
    res.status(500).json({
      error: 'Failed to qualify service',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/nbn/orders
 * Place an NBN service order — requires authentication.
 * Orchestrates the full NBN workflow via nbnService:
 * SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED | PENDING_ACTIVATION
 */
export const placeOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const goEmuCustomerId = req.customer?.goEmuCustomerId;
    if (!goEmuCustomerId) {
      res.status(400).json({
        error: 'Customer record not found',
        message: 'No GoEmu customer record linked to this session',
      });
      return;
    }

    const {
      locationId, address, suburb, state, postcode,
      planName, planPrice, speedTier,
      contactName, contactPhone, contactEmail,
      existingInfra,
    } = req.body as Record<string, unknown>;

    // Validate required fields
    const required: Record<string, unknown> = {
      locationId, address, suburb, state, postcode,
      planName, speedTier, contactName, contactPhone, contactEmail,
    };
    const missing = Object.entries(required).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length > 0) {
      res.status(400).json({
        error: 'Invalid request',
        message: `Missing required fields: ${missing.join(', ')}`,
      });
      return;
    }

    const price = typeof planPrice === 'number' ? planPrice : parseFloat(String(planPrice)) || 0;

    logger.info(`[Leaptel] NBN Order: Customer ${goEmuCustomerId}, Location ${locationId}`);

    const result = await nbnService.createNBNOrder(goEmuCustomerId, {
      locationId: String(locationId),
      address: String(address),
      suburb: String(suburb),
      state: String(state),
      postcode: String(postcode),
      planName: String(planName),
      planPrice: price,
      speedTier: String(speedTier),
      contactName: String(contactName),
      contactPhone: String(contactPhone),
      contactEmail: String(contactEmail),
      existingInfra: existingInfra === true || existingInfra === 'true',
    });

    res.status(201).json({ success: true, ...result });
  } catch (error) {
    logger.error({ err: error }, '[Leaptel] Error creating NBN order');
    res.status(500).json({
      error: 'Failed to create NBN order',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/nbn/activate
 * Activate an NBN service for a customer
 */
export const activateService = async (req: Request, res: Response): Promise<void> => {
  try {
    const request: NBNActivateRequest = req.body;

    // Validate required fields
    const requiredFields = ['orderId', 'customerId', 'serviceId'];
    const missingFields = requiredFields.filter(field => !request[field as keyof NBNActivateRequest]);

    if (missingFields.length > 0) {
      res.status(400).json({
        error: 'Invalid request',
        message: `Missing required fields: ${missingFields.join(', ')}`,
      });
      return;
    }

    logger.info(`[Leaptel] NBN Service Activation: Order ${request.orderId}, Service ${request.serviceId}`);

    const activation = await leaptelService.activateService(request);

    res.json(activation);
  } catch (error) {
    logger.error({ err: error }, '[Leaptel] Error activating NBN service');
    res.status(500).json({
      error: 'Failed to activate service',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
