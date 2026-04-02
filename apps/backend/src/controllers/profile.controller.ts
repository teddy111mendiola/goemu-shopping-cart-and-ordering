import type { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { splynxAuthService } from '../services/integrations/splynx-auth.service.js';
import { splynxCustomerService } from '../services/integrations/splynx-customer.service.js';
import { storeAuthInSession } from '../middleware/session.middleware.js';

// ============================================================================
// Types
// ============================================================================

interface UpdateProfileRequest {
  name?: string;
  email?: string;
  phone?: string;
  street?: string;
  city?: string;
  zipCode?: string;
}

// ============================================================================
// Profile Controller
// ============================================================================

/**
 * GET /api/profile
 *
 * Returns the current authenticated customer's full profile from Splynx.
 */
export async function getProfile(req: Request, res: Response): Promise<void> {
  try {
    if (!req.splynxAccessToken || !req.customer) {
      res.status(401).json({ error: 'Unauthorized', message: 'Not authenticated' });
      return;
    }

    const customerProfile = await splynxAuthService.getCustomerProfile(req.splynxAccessToken);

    logger.info(`[Profile Controller] Profile fetched for customer ID: ${customerProfile.id}`);

    res.status(200).json({
      success: true,
      customer: {
        id: customerProfile.id,
        login: customerProfile.login,
        name: customerProfile.name,
        email: customerProfile.email,
        phone: customerProfile.phone ?? '',
        street: customerProfile.street_1 ?? '',
        city: customerProfile.city ?? '',
        zipCode: customerProfile.zip_code ?? '',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Profile Controller] Failed to fetch profile');
    res.status(500).json({ error: 'Failed to fetch profile', message });
  }
}

/**
 * PATCH /api/profile
 *
 * Updates the current authenticated customer's profile in Splynx.
 * Updatable fields: name, email, phone, street, city, zipCode
 */
export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    if (!req.customer) {
      res.status(401).json({ error: 'Unauthorized', message: 'Not authenticated' });
      return;
    }

    const { name, email, phone, street, city, zipCode } = req.body as UpdateProfileRequest;

    // At least one field must be provided (check undefined, not falsy — empty string is a valid clear)
    if (name === undefined && email === undefined && phone === undefined &&
        street === undefined && city === undefined && zipCode === undefined) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'At least one field must be provided to update',
      });
      return;
    }

    // Build Splynx-shaped payload (only include provided fields)
    const splynxData: Record<string, string> = {};
    if (name !== undefined) splynxData.name = name.trim();
    if (email !== undefined) splynxData.email = email.trim();
    if (phone !== undefined) splynxData.phone = phone.trim();
    if (street !== undefined) splynxData.street_1 = street.trim();
    if (city !== undefined) splynxData.city = city.trim();
    if (zipCode !== undefined) splynxData.zip_code = zipCode.trim();

    const customerId = req.customer.id;

    logger.info(`[Profile Controller] Updating profile for customer ID: ${customerId}`);

    const updated = await splynxCustomerService.updateCustomer(customerId, splynxData);

    // Update cached session values if name/email changed
    if (name !== undefined || email !== undefined) {
      storeAuthInSession(req.session, {
        accessToken: req.session.accessToken!,
        refreshToken: req.session.refreshToken!,
        expiresIn: Math.floor((req.session.tokenExpiry! - Date.now()) / 1000),
        customerId: req.session.customerId!,
        customerLogin: req.session.customerLogin,
        customerEmail: email !== undefined ? email.trim() : req.session.customerEmail,
        customerName: name !== undefined ? name.trim() : req.session.customerName,
        goEmuCustomerId: req.session.goEmuCustomerId,
      });
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => (err ? reject(err) : resolve()));
      });
    }

    logger.info(`[Profile Controller] Profile updated for customer ID: ${customerId}`);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      customer: {
        id: updated.id,
        login: updated.login,
        name: updated.name,
        email: updated.email,
        phone: updated.phone ?? '',
        street: updated.street_1 ?? '',
        city: updated.city ?? '',
        zipCode: updated.zip_code ?? '',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error({ err: error }, '[Profile Controller] Failed to update profile');
    res.status(500).json({ error: 'Failed to update profile', message });
  }
}
