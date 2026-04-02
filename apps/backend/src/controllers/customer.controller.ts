import type { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { splynxCustomerService } from '../services/integrations/splynx-customer.service.js';
import { prisma } from '../config/database.js';

/**
 * Customer Controller
 * Handles HTTP requests for customer management endpoints
 */

/**
 * POST /api/customers
 * Create a new customer in Splynx
 */
export async function createCustomer(req: Request, res: Response): Promise<void> {
  try {
    const { login, password, name, email, phone, street_1, city, zip_code, status } = req.body;

    // Validate required fields
    if (!login || !password || !name || !email) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Missing required fields: login, password, name, email',
      });
      return;
    }

    logger.info(`[Customer Controller] Creating customer: ${login}`);

    // Create customer in Splynx
    const splynxCustomer = await splynxCustomerService.createCustomer({
      login,
      password,
      name,
      email,
      phone,
      street_1,
      city,
      zip_code,
      status: status || 'active',
    });

    // Create corresponding record in GoEmu database
    try {
      const goEmuCustomer = await prisma.customer.create({
        data: {
          companyName: splynxCustomer.name,
          phone: splynxCustomer.phone || null,
          splynxId: splynxCustomer.id,
        },
      });

      logger.info(
        `[Customer Controller] Customer created in both systems — Splynx ID: ${splynxCustomer.id}, GoEmu ID: ${goEmuCustomer.id}`
      );
    } catch (dbError) {
      logger.warn(
        { err: dbError },
        `[Customer Controller] Customer created in Splynx but failed to sync to GoEmu database`
      );
      // Continue - customer exists in Splynx
    }

    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      customer: {
        id: splynxCustomer.id,
        login: splynxCustomer.login,
        email: splynxCustomer.email,
        name: splynxCustomer.name,
        status: splynxCustomer.status,
      },
      credentials: {
        login: login,
        password: password,
        note: 'Save these credentials - password cannot be retrieved later',
      },
    });
  } catch (error) {
    logger.error({ err: error }, '[Customer Controller] Error creating customer');

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('already exists')) {
      res.status(409).json({
        error: 'Customer Already Exists',
        message: 'A customer with this login or email already exists',
      });
      return;
    }

    res.status(500).json({
      error: 'Failed to create customer',
      message: errorMessage,
    });
  }
}

/**
 * GET /api/customers/:id
 * Get customer by Splynx ID
 */
export async function getCustomer(req: Request, res: Response): Promise<void> {
  try {
    const customerId = parseInt(req.params.id);

    if (isNaN(customerId)) {
      res.status(400).json({
        error: 'Invalid Parameter',
        message: 'Customer ID must be a number',
      });
      return;
    }

    logger.debug(`[Customer Controller] Fetching customer ID: ${customerId}`);

    const customer = await splynxCustomerService.getCustomerById(customerId);

    res.status(200).json({
      success: true,
      customer,
    });
  } catch (error) {
    logger.error({ err: error }, '[Customer Controller] Error fetching customer');

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    res.status(500).json({
      error: 'Failed to fetch customer',
      message: errorMessage,
    });
  }
}

/**
 * GET /api/customers/search
 * Search for customers by login or email
 */
export async function searchCustomers(req: Request, res: Response): Promise<void> {
  try {
    const query = req.query.q as string;

    if (!query || query.trim() === '') {
      res.status(400).json({
        error: 'Invalid Query',
        message: 'Search query parameter "q" is required',
      });
      return;
    }

    logger.debug(`[Customer Controller] Searching customers: ${query}`);

    const customers = await splynxCustomerService.searchCustomers(query);

    res.status(200).json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (error) {
    logger.error({ err: error }, '[Customer Controller] Error searching customers');

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    res.status(500).json({
      error: 'Failed to search customers',
      message: errorMessage,
    });
  }
}
