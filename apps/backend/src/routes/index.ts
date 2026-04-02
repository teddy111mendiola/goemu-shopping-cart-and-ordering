/**
 * Routes Index
 * Central routing configuration - registers all API routes
 */

import { Router } from 'express';
import { adminLimiter } from '../middleware/rate-limit.middleware.js';
import healthRoutes from './health.routes.js';
import orderRoutes from './order.routes.js';
import leaptelRoutes from './leaptel.routes.js';
import authRoutes from './auth.routes.js';
import customerRoutes from './customer.routes.js';
import productsRoutes from './products.routes.js';
import profileRoutes from './profile.routes.js';
import signupRoutes from './signup.routes.js';
import paymentsRoutes from './payments.routes.js';
import adminApprovalsRoutes from './admin-approvals.routes.js';
import adminAuthRoutes from './admin-auth.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

/**
 * Register all routes
 * All routes are prefixed with /api in server.ts
 */
router.use('/health', healthRoutes);
router.use('/auth', authRoutes); // Authentication routes (Splynx-based)
router.use('/signup', signupRoutes); // New-customer onboarding wizard (public)
router.use('/customers', customerRoutes); // Customer management (Splynx integration)
router.use('/products', productsRoutes); // Splynx tariffs catalog & customer active services
router.use('/orders', orderRoutes);
router.use('/nbn', leaptelRoutes);
router.use('/profile', profileRoutes);
router.use('/payments', paymentsRoutes); // Stripe payment intents and records (authenticated)
router.use('/admin/auth', adminLimiter, adminAuthRoutes);           // Admin login/logout/me (public — no auth required)
router.use('/admin/approvals', adminLimiter, adminApprovalsRoutes); // Pending customer approvals (requireAdminAuth)
router.use('/admin', adminLimiter, adminRoutes);                    // Admin dashboard endpoints (orders, customers, stats)

export default router;
