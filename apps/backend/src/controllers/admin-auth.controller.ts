/**
 * Admin Auth Controller
 *
 * Session-based authentication for the admin panel using Splynx admin accounts.
 * Validates credentials against Splynx with auth_type=admin — any Splynx admin
 * user can log in. No separate env-based credentials needed.
 *
 * Endpoints:
 * - POST /api/admin/auth/login  — authenticate via Splynx, set isAdmin session flag
 * - POST /api/admin/auth/logout — destroy admin session
 * - GET  /api/admin/auth/me     — return current admin identity (frontend auth check)
 */

import type { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { splynxAuthService } from '../services/integrations/splynx-auth.service.js';

export class AdminAuthController {
  /**
   * POST /api/admin/auth/login
   * Validates credentials against Splynx (auth_type=admin).
   * On success, stores isAdmin=true in the session.
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password } = req.body as { username?: string; password?: string };

      if (!username || !password) {
        res.status(400).json({ error: 'Validation Error', message: 'username and password are required' });
        return;
      }

      // Authenticate against Splynx as an admin user
      try {
        await splynxAuthService.authenticateAdmin(username, password);
      } catch {
        logger.warn(`[Admin Auth] Failed login attempt for: ${username}`);
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid username or password' });
        return;
      }

      // Store admin flag in session
      req.session.isAdmin = true;
      req.session.adminUsername = username;

      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => (err ? reject(err) : resolve()));
      });

      logger.info(`[Admin Auth] Admin login successful for: ${username}`);

      res.status(200).json({
        success: true,
        message: 'Login successful',
        admin: { username },
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Admin Auth] Unexpected error during login');
      res.status(500).json({ error: 'Internal server error', message: 'Login failed' });
    }
  }

  /**
   * POST /api/admin/auth/logout
   * Destroys the admin session.
   */
  async logout(req: Request, res: Response): Promise<void> {
    req.session.destroy((err) => {
      if (err) {
        logger.error({ err }, '[Admin Auth] Failed to destroy admin session');
        res.status(500).json({ error: 'Logout failed', message: 'Failed to destroy session' });
        return;
      }
      res.clearCookie('goemu.sid');
      logger.info('[Admin Auth] Admin logout successful');
      res.status(200).json({ success: true, message: 'Logged out' });
    });
  }

  /**
   * GET /api/admin/auth/me
   * Returns current admin identity. Used by AdminLayout to verify session.
   */
  async me(req: Request, res: Response): Promise<void> {
    if (!req.session?.isAdmin) {
      res.status(401).json({ error: 'Unauthorized', message: 'Not authenticated as admin' });
      return;
    }
    res.status(200).json({
      success: true,
      admin: { username: req.session.adminUsername },
    });
  }
}

export const adminAuthController = new AdminAuthController();
