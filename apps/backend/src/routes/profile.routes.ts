import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profile.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

/**
 * Profile Routes
 *
 * All endpoints require authentication.
 *
 * Endpoints:
 * - GET  /api/profile       - Get current customer's full profile
 * - PATCH /api/profile      - Update current customer's profile fields
 */

const router = Router();

/**
 * @swagger
 * /api/profile:
 *   get:
 *     summary: Get current customer profile
 *     description: Returns the authenticated customer's full profile from Splynx.
 *     tags: [Profile]
 *     responses:
 *       200:
 *         description: Profile fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 customer:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: number
 *                     login:
 *                       type: string
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     street:
 *                       type: string
 *                     city:
 *                       type: string
 *                     zipCode:
 *                       type: string
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Failed to fetch profile
 */
router.get('/', requireAuth, getProfile);

/**
 * @swagger
 * /api/profile:
 *   patch:
 *     summary: Update current customer profile
 *     description: Updates one or more profile fields for the authenticated customer in Splynx.
 *     tags: [Profile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               street:
 *                 type: string
 *               city:
 *                 type: string
 *               zipCode:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: No fields provided
 *       401:
 *         description: Not authenticated
 *       500:
 *         description: Failed to update profile
 */
router.patch('/', requireAuth, updateProfile);

export default router;
