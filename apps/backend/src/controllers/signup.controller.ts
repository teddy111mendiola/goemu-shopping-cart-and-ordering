/**
 * Signup Controller
 *
 * Handles the full new-customer onboarding wizard.
 *
 * Endpoints:
 * - GET  /api/signup/check-email  — check if an email is already registered in Splynx
 * - POST /api/signup              — full orchestration: validate → Splynx → Stripe → GoEmu DB → Order
 *
 * Design principle: nothing is saved until ALL validation passes.
 *   1. Validate fields
 *   2. Email dupe check (Splynx)         ← abort here? nothing created
 *   3. Create Splynx customer             ← abort here? nothing created
 *   4. Create GoEmu Customer DB record   ← stores paymentMethodId for later
 *   5. Create order
 *
 * Stripe Customer creation is intentionally deferred to the admin approval
 * step (status 'new' → 'active'). The paymentMethodId is stored as
 * pendingPaymentMethodId on the Customer record and processed on approval.
 *
 * Architecture: Splynx is auth provider — no User record is created here.
 * Customers choose their own password in step 2 of the wizard.
 */

import { randomInt } from 'node:crypto';
import { Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { splynxCustomerService } from '../services/integrations/splynx-customer.service.js';
import { splynxTicketService } from '../services/integrations/splynx-ticket.service.js';
import { ordersService } from '../services/order.service.js';
import { prisma } from '../config/database.js';
import type { ProductType } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

interface CartItemInput {
  id: string;
  type: string;
  name: string;
  price: number;
  quantity: number;
  metadata?: Record<string, string>;
}

interface SignupRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  suburb?: string;
  state?: string;
  postcode?: string;
  password: string;
  paymentMethodId: string;
  cartItems: CartItemInput[];
}

// ============================================================================
// Helpers
// ============================================================================

/**
 * Map a frontend cart item type string to a Prisma ProductType.
 * Falls back to NBN if unrecognised.
 */
function toProductType(type: string): ProductType {
  const valid: ProductType[] = ['NBN', 'MOBILE', 'CLOUDTALK', 'IT_SERVICES'];
  return valid.includes(type as ProductType) ? (type as ProductType) : 'NBN';
}

// ============================================================================
// Controller
// ============================================================================

export class SignupController {

  // --------------------------------------------------------------------------
  // GET /api/signup/check-email
  // --------------------------------------------------------------------------

  async checkEmail(req: Request, res: Response): Promise<void> {
    try {
      const email = req.query.email as string | undefined;

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Validation error', message: 'A valid email query parameter is required' });
        return;
      }

      const trimmed = email.trim().toLowerCase();
      const results = await splynxCustomerService.searchCustomers(trimmed);
      const taken = results.some((c) => c.email?.toLowerCase() === trimmed);

      res.status(200).json({ available: !taken });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Signup Controller] checkEmail failed');
      res.status(500).json({
        error: 'Check failed',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }

  // --------------------------------------------------------------------------
  // POST /api/signup
  // --------------------------------------------------------------------------

  async signup(req: Request, res: Response): Promise<void> {
    try {
      const {
        firstName,
        lastName,
        email,
        phone,
        address,
        suburb,
        state,
        postcode,
        password,
        paymentMethodId,
        cartItems,
      } = req.body as SignupRequest;

      // ── Step 1: Validate required fields ────────────────────────────────────
      if (!firstName || !lastName || !email || !password || !paymentMethodId) {
        res.status(400).json({
          error: 'Validation error',
          message: 'firstName, lastName, email, password, and paymentMethodId are required',
        });
        return;
      }

      if (password.length < 8) {
        res.status(400).json({
          error: 'Validation error',
          message: 'Password must be at least 8 characters',
        });
        return;
      }

      if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
        res.status(400).json({
          error: 'Validation error',
          message: 'cartItems must be a non-empty array',
        });
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({ error: 'Validation error', message: 'Invalid email format' });
        return;
      }

      logger.info(`[Signup Controller] Signup for: ${email}`);

      // ── Step 2: Check email uniqueness in Splynx ─────────────────────────────
      const searchResults = await splynxCustomerService.searchCustomers(email);
      const emailTaken = searchResults.some(
        (c) => c.email?.toLowerCase() === email.toLowerCase()
      );
      if (emailTaken) {
        res.status(409).json({
          error: 'Conflict',
          message: 'An account with this email already exists. Please sign in instead.',
        });
        return;
      }

      // ── Step 3: Derive portal login from email ───────────────────────────────
      const baseLogin = email.split('@')[0].replace(/\./g, '_').toLowerCase();

      // ── Step 4: Create Splynx customer (retry on login conflict) ─────────────
      let splynxCustomer;
      let derivedLogin = baseLogin;
      try {
        splynxCustomer = await splynxCustomerService.createCustomer({
          login: derivedLogin,
          password,
          name: `${firstName} ${lastName}`,
          email,
          phone: phone || undefined,
          street_1: address || undefined,
          city: suburb || undefined,
          zip_code: postcode || undefined,
          state: state || undefined,
          status: 'new',
        });
      } catch (createError: unknown) {
        const msg = createError instanceof Error ? createError.message : '';
        if (msg.includes('422') || msg.includes('Validation error')) {
          const suffix = 1000 + randomInt(9000);
          derivedLogin = `${baseLogin}_${suffix}`;
          splynxCustomer = await splynxCustomerService.createCustomer({
            login: derivedLogin,
            password,
            name: `${firstName} ${lastName}`,
            email,
            phone: phone || undefined,
            street_1: address || undefined,
            city: suburb || undefined,
            zip_code: postcode || undefined,
            state: state || undefined,
            status: 'new',
          });
        } else {
          throw createError;
        }
      }

      logger.info(`[Signup Controller] Splynx customer created: ${splynxCustomer.id}`);

      // ── Step 5: Create GoEmu Customer DB record ───────────────────────────────
      const goEmuCustomer = await prisma.customer.create({
        data: {
          splynxId: splynxCustomer.id,
          pendingPaymentMethodId: paymentMethodId,
          street: address || undefined,
          suburb: suburb || undefined,
          state: state || undefined,
          postcode: postcode || undefined,
          phone: phone || undefined,
          splynxStatus: 'new',
        },
      });

      logger.info(`[Signup Controller] GoEmu customer created: ${goEmuCustomer.id}`);

      // ── Step 7: Create order from cart items ─────────────────────────────────
      const primaryProductType = toProductType(cartItems[0].type);

      const order = await ordersService.createOrder(goEmuCustomer.id, {
        productType: primaryProductType,
        items: cartItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          metadata: item.metadata as Record<string, unknown> | undefined,
        })),
        notes: `Signup wizard order — ${cartItems.length} item(s)`,
      });

      logger.info(`[Signup Controller] Order created: ${order.orderNumber}`);

      // Fire-and-forget: create Splynx helpdesk ticket for staff verification (non-critical)
      splynxTicketService
        .createVerificationTicket(splynxCustomer.id, `${firstName} ${lastName}`, phone)
        .catch((err: unknown) =>
          logger.warn(
            { err },
            '[Signup Controller] Verification ticket creation failed (non-critical)',
          ),
        );

      logger.info(`[Signup Controller] Signup complete for: ${email} (login: ${derivedLogin})`);

      res.status(201).json({
        success: true,
        message:
          'Account created. Our team will contact you to verify your account before your order is processed.',
        orderNumber: order.orderNumber,
        login: derivedLogin,
      });
    } catch (error: unknown) {
      logger.error({ err: error }, '[Signup Controller] Signup failed');
      res.status(500).json({
        error: 'Signup failed',
        message: error instanceof Error ? error.message : 'Unexpected error',
      });
    }
  }
}

export const signupController = new SignupController();
