import { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { splynxAuthService } from '../services/integrations/splynx-auth.service.js';
import type { SplynxCustomerProfile } from '../services/integrations/splynx-auth.service.js';
import { splynxCustomerService } from '../services/integrations/splynx-customer.service.js';
import { splynxTicketService } from '../services/integrations/splynx-ticket.service.js';
import { storeAuthInSession, clearSessionAuth } from '../middleware/session.middleware.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Authentication Controller
 *
 * Handles customer authentication using Splynx as the auth provider.
 *
 * Endpoints:
 * - POST /api/auth/login - Authenticate customer with Splynx credentials
 * - GET /api/auth/me - Get current authenticated customer
 * - POST /api/auth/refresh - Manually refresh tokens (auto-refresh handled by middleware)
 * - POST /api/auth/logout - Destroy session and optionally revoke tokens
 * - POST /api/auth/register - Create a new customer account (no auto-login)
 *
 * Architecture: Option A - Splynx as Auth Provider
 * - Splynx is source of truth for customer data
 * - Tokens stored server-side in session
 * - Client receives only httpOnly session cookie
 */

// ============================================================================
// Types
// ============================================================================

interface LoginRequest {
  login: string;
  password: string;
}

interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  suburb: string;
  state: string;
  postcode: string;
  password: string;
  confirmPassword: string;
}

// ============================================================================
// Auth Controller
// ============================================================================

/**
 * POST /api/auth/login
 *
 * Authenticate customer with Splynx credentials.
 *
 * Flow:
 * 1. Validate request body
 * 2. Call Splynx API to authenticate
 * 3. Fetch customer profile from Splynx
 * 4. Find or create Customer record in GoEmu DB
 * 5. Store tokens in session
 * 6. Return success with customer data
 */
export async function login(req: Request, res: Response): Promise<void> {
  try {
    // Step 1: Validate request body
    const { login, password } = req.body as LoginRequest;

    if (!login || !password) {
      res.status(400).json({
        error: 'Validation error',
        message: 'Login and password are required',
      });
      return;
    }

    logger.info(`[Auth Controller] Login attempt for: ${login}`);

    // Step 2: Authenticate with Splynx
    let tokens;
    try {
      tokens = await splynxAuthService.authenticateCustomer(login, password);
    } catch (authError: unknown) {
      const msg = authError instanceof Error ? authError.message : 'Invalid credentials';
      logger.error({ err: authError }, '[Auth Controller] Authentication failed');

      res.status(401).json({
        error: 'Authentication failed',
        message: msg,
      });
      return;
    }

    // Step 3: Fetch customer profile from Splynx
    let customerProfile;
    try {
      customerProfile = await splynxAuthService.getCustomerProfile(
        tokens.access_token
      );
    } catch (profileError: unknown) {
      logger.error({ err: profileError }, '[Auth Controller] Failed to fetch customer profile');

      res.status(500).json({
        error: 'Profile fetch failed',
        message: 'Authentication succeeded but failed to fetch customer data',
      });
      return;
    }

    // Step 4: Find or create Customer record in GoEmu database
    let goEmuCustomer;
    try {
      goEmuCustomer = await findOrCreateCustomer(customerProfile);
    } catch (dbError: unknown) {
      logger.error({ err: dbError }, '[Auth Controller] Database error');
      // Non-critical - continue with login even if DB sync fails
      logger.warn('[Auth Controller] Continuing without DB sync');
    }

    // Step 5: Store authentication data in session
    // Calculate expires_in from timestamp (Splynx returns Unix timestamp, we need seconds until expiry)
    const now = Math.floor(Date.now() / 1000); // Current time in seconds
    const expiresIn = tokens.access_token_expiration - now;

    storeAuthInSession(req.session, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresIn,
      customerId: customerProfile.id,
      customerLogin: customerProfile.login,
      customerEmail: customerProfile.email,
      customerName: customerProfile.name,
      goEmuCustomerId: goEmuCustomer?.id,
    });

    // Save session
    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    logger.info(`[Auth Controller] Login successful for customer ID: ${customerProfile.id}`);

    // Step 6: Return success response
    res.status(200).json({
      success: true,
      message: 'Login successful',
      customer: {
        id: customerProfile.id,
        login: customerProfile.login,
        email: customerProfile.email,
        name: customerProfile.name,
      },
    });
  } catch (error: unknown) {
    logger.error({ err: error }, '[Auth Controller] Unexpected error during login');

    res.status(500).json({
      error: 'Internal server error',
      message: 'An unexpected error occurred during login',
    });
  }
}

/**
 * GET /api/auth/me
 *
 * Get current authenticated customer profile.
 * Requires authentication (use requireAuth middleware).
 *
 * Returns fresh data from Splynx (not cached session data).
 */
export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  try {
    // Customer data attached by auth middleware
    if (!req.splynxAccessToken || !req.customer) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Not authenticated',
      });
      return;
    }

    // Fetch fresh customer profile from Splynx
    try {
      const customerProfile = await splynxAuthService.getCustomerProfile(
        req.splynxAccessToken
      );

      res.status(200).json({
        success: true,
        customer: {
          id: customerProfile.id,
          login: customerProfile.login,
          email: customerProfile.email,
          name: customerProfile.name,
          phone: customerProfile.phone,
          street: customerProfile.street_1,
          city: customerProfile.city,
          zipCode: customerProfile.zip_code,
        },
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Auth Controller] Failed to fetch customer profile');

      const errMsg = error instanceof Error ? error.message : '';
      // Token might be invalid - clear session
      if (errMsg.includes('401') || errMsg.includes('Invalid')) {
        clearSessionAuth(req.session);
        await new Promise<void>((resolve) => {
          req.session.save(() => resolve());
        });

        res.status(401).json({
          error: 'Authentication expired',
          message: 'Your session has expired. Please login again.',
        });
        return;
      }

      res.status(500).json({
        error: 'Failed to fetch profile',
        message: 'Unable to retrieve customer data from Splynx',
      });
    }
  } catch (error: unknown) {
    logger.error({ err: error }, '[Auth Controller] Unexpected error in getCurrentUser');

    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to retrieve user data',
    });
  }
}

/**
 * POST /api/auth/refresh
 *
 * Manually refresh tokens.
 * Note: Auto-refresh happens in auth middleware, this is for manual refresh if needed.
 */
export async function refreshTokens(req: Request, res: Response): Promise<void> {
  try {
    if (!req.session || !req.session.refreshToken) {
      res.status(401).json({
        error: 'No refresh token',
        message: 'No active session to refresh',
      });
      return;
    }

    logger.debug('[Auth Controller] Manual token refresh requested');

    // Refresh tokens via Splynx
    const newTokens = await splynxAuthService.refreshTokens(req.session.refreshToken);

    // Calculate expires_in from timestamp
    const now = Math.floor(Date.now() / 1000);
    const expiresIn = newTokens.access_token_expiration - now;

    // Update session
    storeAuthInSession(req.session, {
      accessToken: newTokens.access_token,
      refreshToken: newTokens.refresh_token,
      expiresIn,
      customerId: req.session.customerId!,
      customerLogin: req.session.customerLogin,
      customerEmail: req.session.customerEmail,
      customerName: req.session.customerName,
      goEmuCustomerId: req.session.goEmuCustomerId,
    });

    await new Promise<void>((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    logger.info('[Auth Controller] Tokens refreshed successfully');

    res.status(200).json({
      success: true,
      message: 'Tokens refreshed successfully',
    });
  } catch (error: unknown) {
    logger.error({ err: error }, '[Auth Controller] Token refresh failed');

    // Clear session on refresh failure
    clearSessionAuth(req.session);
    await new Promise<void>((resolve) => {
      req.session.save(() => resolve());
    });

    res.status(401).json({
      error: 'Refresh failed',
      message: 'Token refresh failed. Please login again.',
    });
  }
}

/**
 * POST /api/auth/logout
 *
 * Destroy session and optionally revoke tokens on Splynx.
 */
export async function logout(req: Request, res: Response): Promise<void> {
  try {
    const accessToken = req.session?.accessToken;

    // Optionally revoke tokens on Splynx (best effort)
    if (accessToken) {
      try {
        await splynxAuthService.revokeTokens(accessToken);
        logger.info('[Auth Controller] Tokens revoked on Splynx');
      } catch {
        // Non-critical - session will be destroyed anyway
        logger.warn('[Auth Controller] Token revocation failed (non-critical)');
      }
    }

    // Destroy session
    req.session.destroy((err) => {
      if (err) {
        logger.error({ err }, '[Auth Controller] Failed to destroy session');

        res.status(500).json({
          error: 'Logout failed',
          message: 'Failed to destroy session',
        });
        return;
      }

      // Clear cookie
      res.clearCookie('goemu.sid');

      logger.info('[Auth Controller] Logout successful');

      res.status(200).json({
        success: true,
        message: 'Logout successful',
      });
    });
  } catch (error: unknown) {
    logger.error({ err: error }, '[Auth Controller] Unexpected error during logout');

    res.status(500).json({
      error: 'Internal server error',
      message: 'Logout failed',
    });
  }
}

/**
 * POST /api/auth/register
 *
 * Register a new customer. Creates the customer in Splynx (source of truth).
 * Does NOT auto-login — the customer must sign in after registering.
 *
 * Flow:
 * 1. Validate request body + password strength
 * 2. Check for existing email in Splynx (exact match)
 * 3. Create customer in Splynx (retry with suffix on login conflict)
 * 4. Return success message
 */
export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { firstName, lastName, email, phone, address, suburb, state, postcode, password, confirmPassword } =
      req.body as RegisterRequest;

    // Step 1: Validate required fields
    if (!firstName || !lastName || !email || !phone || !suburb || !state || !postcode || !password || !confirmPassword) {
      res.status(400).json({
        error: 'Validation error',
        message: 'firstName, lastName, email, phone, suburb, state, postcode, password, and confirmPassword are required',
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Validation error', message: 'Invalid email format' });
      return;
    }

    // Validate password strength
    if (password.length < 8) {
      res.status(400).json({
        error: 'Validation error',
        message: 'Password must be at least 8 characters',
      });
      return;
    }
    if (!/[A-Z]/.test(password)) {
      res.status(400).json({
        error: 'Validation error',
        message: 'Password must contain at least one uppercase letter',
      });
      return;
    }
    if (!/[0-9]/.test(password)) {
      res.status(400).json({
        error: 'Validation error',
        message: 'Password must contain at least one number',
      });
      return;
    }

    // Validate passwords match
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Validation error', message: 'Passwords do not match' });
      return;
    }

    logger.info(`[Auth Controller] Registration attempt for: ${email}`);

    // Step 2: Check for existing email in Splynx (exact match only — searchCustomers does
    //         a broad text search across login/email/name so we must filter client-side)
    const searchResults = await splynxCustomerService.searchCustomers(email);
    const emailTaken = searchResults.some(
      (c) => c.email?.toLowerCase() === email.toLowerCase()
    );
    if (emailTaken) {
      res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email already exists',
      });
      return;
    }

    // Step 3: Derive Splynx login from email (strip domain, replace dots with underscores)
    const baseLogin = email.split('@')[0].replace(/\./g, '_').toLowerCase();

    // Create customer in Splynx — retry with random suffix on login conflict
    let splynxCustomer;
    let derivedLogin = baseLogin;
    try {
      splynxCustomer = await splynxCustomerService.createCustomer({
        login: derivedLogin,
        password,
        name: `${firstName} ${lastName}`,
        email,
        phone,
        street_1: address || undefined,
        city: suburb,
        zip_code: postcode,
        state,
        status: 'new',
      });
    } catch (createError: unknown) {
      const msg = createError instanceof Error ? createError.message : '';
      // 422 Validation error from Splynx usually means login conflict
      if (msg.includes('422') || msg.includes('Validation error')) {
        const suffix = Math.floor(1000 + Math.random() * 9000);
        derivedLogin = `${baseLogin}_${suffix}`;
        splynxCustomer = await splynxCustomerService.createCustomer({
          login: derivedLogin,
          password,
          name: `${firstName} ${lastName}`,
          email,
          phone,
          street_1: address || undefined,
          city: suburb,
          zip_code: postcode,
          state,
          status: 'new',
        });
      } else {
        throw createError;
      }
    }

    logger.info(`[Auth Controller] Registration successful for customer ID: ${splynxCustomer.id}`);

    // Step 4: Create GoEmu DB customer record with splynxStatus='new'
    try {
      await prisma.customer.create({
        data: {
          splynxId: splynxCustomer.id,
          phone: phone || undefined,
          splynxStatus: 'new',
        },
      });
    } catch (dbError: unknown) {
      // Non-critical — log and continue
      logger.warn({ err: dbError }, '[Auth Controller] DB sync failed after register (non-critical)');
    }

    // Fire-and-forget: create Splynx helpdesk ticket for staff verification (non-critical)
    splynxTicketService
      .createVerificationTicket(splynxCustomer.id, `${firstName} ${lastName}`, phone)
      .catch((err: unknown) =>
        logger.warn(
          { err },
          '[Auth Controller] Verification ticket creation failed (non-critical)',
        ),
      );

    // Step 5: Return success — customer must sign in separately
    res.status(201).json({
      success: true,
      message: 'Account created. Our team will contact you to verify your account before you can sign in.',
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Registration failed';
    logger.error({ err: error }, '[Auth Controller] Unexpected error during registration');
    res.status(500).json({ error: 'Internal server error', message: msg });
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Find or create Customer record in GoEmu database
 *
 * Links customer to Splynx via splynxId.
 * Creates minimal record - full data fetched from Splynx on-demand.
 */
async function findOrCreateCustomer(splynxProfile: SplynxCustomerProfile) {
  try {
    // Try to find existing customer by splynxId
    let customer = await prisma.customer.findUnique({
      where: { splynxId: splynxProfile.id },
    });

    if (customer) {
      logger.debug(`[Auth Controller] Found existing customer record: ${customer.id}`);
      return customer;
    }

    // Customer doesn't exist - create new record
    logger.debug(`[Auth Controller] Creating new customer record for Splynx ID: ${splynxProfile.id}`);

    customer = await prisma.customer.create({
      data: {
        splynxId: splynxProfile.id,
        // Store minimal data - Splynx is source of truth
        street: splynxProfile.street_1 || '',
        suburb: splynxProfile.city || '',
        state: '', // Not in Splynx profile
        postcode: splynxProfile.zip_code || '',
      },
    });

    logger.info(`[Auth Controller] Created customer record: ${customer.id}`);

    return customer;
  } catch (error) {
    logger.error({ err: error }, '[Auth Controller] Database error in findOrCreateCustomer');
    throw error;
  }
}
