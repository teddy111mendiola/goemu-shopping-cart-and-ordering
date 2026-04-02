import { Router } from 'express';
import { adminAuthController } from '../controllers/admin-auth.controller.js';

const router = Router();

/**
 * @swagger
 * /api/admin/auth/login:
 *   post:
 *     summary: Admin login — creates an admin session
 *     tags: [Admin]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', (req, res) => adminAuthController.login(req, res));

/**
 * @swagger
 * /api/admin/auth/logout:
 *   post:
 *     summary: Admin logout — destroys the admin session
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Logged out
 */
router.post('/logout', (req, res) => adminAuthController.logout(req, res));

/**
 * @swagger
 * /api/admin/auth/me:
 *   get:
 *     summary: Check current admin session
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Currently authenticated admin
 *       401:
 *         description: Not authenticated
 */
router.get('/me', (req, res) => adminAuthController.me(req, res));

export default router;
