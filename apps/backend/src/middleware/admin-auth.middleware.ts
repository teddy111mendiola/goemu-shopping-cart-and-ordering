import type { Request, Response, NextFunction } from 'express';

/**
 * Admin Auth Middleware
 *
 * Protects admin endpoints by checking for an active admin session.
 * The session isAdmin flag is set by POST /api/admin/auth/login.
 *
 * Usage: router.get('/...', requireAdminAuth, handler)
 */
export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session?.isAdmin) {
    res.status(401).json({ error: 'Unauthorized', message: 'Admin login required' });
    return;
  }
  next();
}
