import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger.js';
import { splynxAuthService } from '../services/integrations/splynx-auth.service.js';
import {
  isSessionAuthenticated,
  isTokenExpiringSoon,
  clearSessionAuth,
  storeAuthInSession,
} from './session.middleware.js';

/**
 * Authentication Middleware
 *
 * Protects routes by requiring valid Splynx authentication.
 *
 * Flow:
 * 1. Check if session exists and has authentication
 * 2. Check if token is expiring soon (< 5 minutes)
 * 3. If expiring, automatically refresh tokens (transparent to client)
 * 4. Attach customer data to request object
 * 5. Continue to route handler
 *
 * Error cases:
 * - No session → 401 Unauthorized
 * - Token refresh fails → Clear session, 401 Unauthorized
 * - Invalid token → Clear session, 401 Unauthorized
 *
 * Reference: C:\Emutel\sample program\auth-example\auth-example\LOGIC_DOCUMENTATION.md
 */

// Extend Express Request type to include customer data
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      // Splynx access token (for making API calls)
      splynxAccessToken?: string;

      // Customer data (from session)
      customer?: {
        id: number; // Splynx customer ID
        login?: string;
        email?: string;
        name?: string;
        goEmuCustomerId?: string; // Our database ID
      };
    }
  }
}

/**
 * Require authentication middleware
 *
 * Use this middleware on protected routes that require authentication.
 *
 * @example
 * router.get('/profile', requireAuth, getProfile);
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Step 1: Check if session exists
    if (!req.session) {
      logger.warn('[Auth Middleware] No session found');
      res.status(401).json({
        error: 'Unauthorized',
        message: 'No active session. Please login.',
      });
      return;
    }

    // Step 2: Check if session has authentication data
    if (!isSessionAuthenticated(req.session)) {
      logger.warn('[Auth Middleware] Session not authenticated');
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Not authenticated. Please login.',
      });
      return;
    }

    // Step 3: Check if token needs refresh
    if (isTokenExpiringSoon(req.session)) {
      logger.debug('[Auth Middleware] Token expiring soon, refreshing...');

      try {
        await refreshSessionTokens(req);
        logger.debug('[Auth Middleware] Token refreshed successfully');
      } catch (refreshError) {
        logger.error({ err: refreshError }, '[Auth Middleware] Token refresh failed');

        // Clear session and require re-login
        clearSessionAuth(req.session);
        await new Promise<void>((resolve, reject) => {
          req.session.save((err) => {
            if (err) reject(err);
            else resolve();
          });
        });

        res.status(401).json({
          error: 'Session expired',
          message: 'Your session has expired. Please login again.',
        });
        return;
      }
    }

    // Step 4: Attach authentication data to request
    req.splynxAccessToken = req.session.accessToken!;
    req.customer = {
      id: req.session.customerId!,
      login: req.session.customerLogin,
      email: req.session.customerEmail,
      name: req.session.customerName,
      goEmuCustomerId: req.session.goEmuCustomerId,
    };

    // Step 5: Continue to route handler
    next();
  } catch (error) {
    logger.error({ err: error }, '[Auth Middleware] Unexpected error');

    res.status(500).json({
      error: 'Internal server error',
      message: 'Authentication check failed. Please try again.',
    });
  }
}

/**
 * Optional authentication middleware
 *
 * Attaches customer data if authenticated, but doesn't require authentication.
 * Useful for routes that work for both authenticated and non-authenticated users.
 *
 * @example
 * router.get('/products', optionalAuth, getProducts);
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Check if session exists and is authenticated
    if (req.session && isSessionAuthenticated(req.session)) {
      // Check if token needs refresh
      if (isTokenExpiringSoon(req.session)) {
        try {
          await refreshSessionTokens(req);
        } catch (refreshError) {
          // Don't fail on optional auth - just clear session
          logger.warn('[Auth Middleware] Optional auth refresh failed');
          clearSessionAuth(req.session);
          await new Promise<void>((resolve) => {
            req.session.save(() => resolve());
          });
        }
      }

      // Attach customer data if still authenticated
      if (isSessionAuthenticated(req.session)) {
        req.splynxAccessToken = req.session.accessToken!;
        req.customer = {
          id: req.session.customerId!,
          login: req.session.customerLogin,
          email: req.session.customerEmail,
          name: req.session.customerName,
          goEmuCustomerId: req.session.goEmuCustomerId,
        };
      }
    }

    // Continue regardless of auth status
    next();
  } catch (error) {
    logger.error({ err: error }, '[Auth Middleware] Optional auth error');
    // Don't fail request - continue without auth
    next();
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Refresh session tokens using refresh token
 *
 * Updates session with new tokens and expiry time.
 * Throws error if refresh fails.
 */
async function refreshSessionTokens(req: Request): Promise<void> {
  if (!req.session || !req.session.refreshToken) {
    throw new Error('No refresh token available');
  }

  const refreshToken = req.session.refreshToken;

  // Call Splynx API to refresh tokens
  const newTokens = await splynxAuthService.refreshTokens(refreshToken);

  // Calculate expires_in from timestamp
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = newTokens.access_token_expiration - now;

  // Update session with new tokens
  storeAuthInSession(req.session, {
    accessToken: newTokens.access_token,
    refreshToken: newTokens.refresh_token,
    expiresIn,
    customerId: req.session.customerId!, // Keep existing customer data
    customerLogin: req.session.customerLogin,
    customerEmail: req.session.customerEmail,
    customerName: req.session.customerName,
    goEmuCustomerId: req.session.goEmuCustomerId,
  });

  // Save session
  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => {
      if (err) {
        logger.error({ err }, '[Auth Middleware] Failed to save refreshed session');
        reject(err);
      } else {
        resolve();
      }
    });
  });
}
