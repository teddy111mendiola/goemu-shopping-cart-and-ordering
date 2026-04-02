import session from 'express-session';
import type { Request, Response, NextFunction } from 'express';
import RedisStore from 'connect-redis';
import { redisClient } from '../config/redis.js';
import { env, isProduction } from '../config/env.js';
import { logger } from '../config/logger.js';

/**
 * Session Middleware Configuration
 *
 * Implements secure session management with:
 * - Redis-backed session storage (scalable, distributed)
 * - httpOnly cookies (XSS protection - JavaScript cannot access)
 * - sameSite: 'lax' (CSRF protection)
 * - secure: true in production (HTTPS only)
 * - 7-day session expiry
 *
 * Session stores:
 * - Splynx access token
 * - Splynx refresh token
 * - Token expiry timestamp
 * - Customer profile data (cached)
 *
 * Reference: C:\Emutel\sample program\auth-example\auth-example\LOGIC_DOCUMENTATION.md
 */

// Extend express-session types to include our custom session data
declare module 'express-session' {
  interface SessionData {
    // Splynx authentication tokens
    accessToken?: string;
    refreshToken?: string;
    tokenExpiry?: number; // Unix timestamp (milliseconds)

    // Customer data (cached from Splynx)
    customerId?: number; // Splynx customer ID
    customerLogin?: string;
    customerEmail?: string;
    customerName?: string;

    // GoEmu database reference
    goEmuCustomerId?: string; // UUID from our Customer table

    // Admin panel session
    isAdmin?: boolean;
    adminUsername?: string;
  }
}

/**
 * Create and configure session middleware
 */
export function createSessionMiddleware() {
  // Create Redis store instance (connect-redis v7)
  const store = new RedisStore({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    client: redisClient as any, // connect-redis v7 type compatibility shim
    prefix: 'sess:',  // Prefix for session keys in Redis
    ttl: 60 * 60 * 24 * 7, // 7 days in seconds
  });

  // Session configuration
  const sessionConfig: session.SessionOptions = {
    store,
    name: 'goemu.sid', // Custom cookie name (obfuscate from default)
    secret: env.sessionSecret,
    resave: false, // Don't save session if unmodified
    saveUninitialized: false, // Don't create session until something stored
    rolling: true, // Reset cookie expiry on every request

    cookie: {
      httpOnly: true, // ✅ Prevent JavaScript access (XSS protection)
      secure: isProduction, // ✅ HTTPS only in production
      sameSite: 'lax', // ✅ CSRF protection (allow same-site navigation)
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days in milliseconds
      path: '/', // Cookie available for all routes
    },
  };

  // Development-specific settings
  if (!isProduction) {
    logger.warn('[Session] Development mode — cookies NOT secure (HTTP only)');
  }

  const sessionMiddleware = session(sessionConfig);

  // Add logging for session events
  return (req: Request, res: Response, next: NextFunction) => {
    sessionMiddleware(req, res, (err) => {
      if (err) {
        logger.error({ err }, '[Session] Middleware error');
        return next(err);
      }

      // Log session activity (only in development)
      if (!isProduction && req.session && req.path.includes('/auth/')) {
        logger.debug({
          sessionId: req.sessionID.substring(0, 8) + '...',
          hasAuth: !!req.session.accessToken,
          customerId: req.session.customerId,
        }, `[Session] ${req.method} ${req.path}`);
      }

      next();
    });
  };
}

/**
 * Helper: Check if session has valid authentication
 */
export function isSessionAuthenticated(session: session.SessionData): boolean {
  return !!(
    session.accessToken &&
    session.refreshToken &&
    session.tokenExpiry &&
    session.customerId
  );
}

/**
 * Helper: Check if token is expiring soon (within 5 minutes)
 */
export function isTokenExpiringSoon(session: session.SessionData): boolean {
  if (!session.tokenExpiry) {
    return false;
  }

  const now = Date.now();
  const expiryTime = session.tokenExpiry;
  const timeUntilExpiry = expiryTime - now;
  const fiveMinutes = 5 * 60 * 1000; // 5 minutes in milliseconds

  return timeUntilExpiry < fiveMinutes && timeUntilExpiry > 0;
}

/**
 * Helper: Clear session authentication data
 */
export function clearSessionAuth(session: session.SessionData): void {
  delete session.accessToken;
  delete session.refreshToken;
  delete session.tokenExpiry;
  delete session.customerId;
  delete session.customerLogin;
  delete session.customerEmail;
  delete session.customerName;
  delete session.goEmuCustomerId;
}

/**
 * Helper: Store authentication data in session
 */
export function storeAuthInSession(
  session: session.SessionData,
  data: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number; // seconds
    customerId: number;
    customerLogin?: string;
    customerEmail?: string;
    customerName?: string;
    goEmuCustomerId?: string;
  }
): void {
  // Store tokens
  session.accessToken = data.accessToken;
  session.refreshToken = data.refreshToken;

  // Calculate expiry time (current time + expires_in seconds)
  const now = Date.now();
  session.tokenExpiry = now + (data.expiresIn * 1000);

  // Store customer data
  session.customerId = data.customerId;
  session.customerLogin = data.customerLogin;
  session.customerEmail = data.customerEmail;
  session.customerName = data.customerName;
  session.goEmuCustomerId = data.goEmuCustomerId;

  logger.info(`[Session] Auth stored for customer ID: ${data.customerId}`);
}
