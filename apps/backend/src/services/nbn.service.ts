/**
 * NBN Service
 *
 * Business logic orchestration layer for NBN orders.
 * Coordinates between Leaptel (external qualification/ordering API) and the
 * GoEmu order workflow engine (DB transitions via ordersService).
 *
 * Workflow triggered by createNBNOrder():
 *   SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED | PENDING_ACTIVATION
 *
 * Leaptel placeOrder() is best-effort — the endpoint path is pending Leaptel
 * API documentation confirmation. GoEmu order creation succeeds regardless.
 */

import { OrderStatus, ProductType, Prisma } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';
import { ordersService } from './order.service.js';
import {
  qualifyService as leaptelQualify,
  placeOrder as leaptelPlaceOrder,
} from './leaptel.service.js';
import type { NBNQualifyResponse } from '@shared/shared-types';

// ============================================================================
// Types
// ============================================================================

export interface NBNOrderInput {
  locationId: string;
  address: string;
  suburb: string;
  state: string;
  postcode: string;
  planName: string;
  planPrice: number;
  speedTier: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  /** When true: QUALIFIED → PENDING_ACTIVATION (no tech visit).
   *  When false/absent: QUALIFIED → APPOINTMENT_REQUIRED (tech visit required). */
  existingInfra?: boolean;
}

// ============================================================================
// NBN Service
// ============================================================================

class NBNService {

  // --------------------------------------------------------------------------
  // Save Qualification
  // --------------------------------------------------------------------------

  /**
   * Persists an NBN qualification result to the NBNQualification table.
   * Non-critical — callers should catch and log on failure.
   */
  async saveQualification(
    customerId: string,
    locationId: string,
    qualifyResponse: NBNQualifyResponse,
    addressParts: { address: string; suburb: string; state: string; postcode: string },
  ) {
    const { serviceAvailability } = qualifyResponse;

    const qualification = await prisma.nBNQualification.create({
      data: {
        customerId,
        locationId,
        address: addressParts.address,
        suburb: addressParts.suburb,
        state: addressParts.state,
        postcode: addressParts.postcode,
        qualified: serviceAvailability.available,
        technology: serviceAvailability.techType || null,
        speedTiers: serviceAvailability.speedTiers as unknown as Prisma.InputJsonValue,
        providerData: qualifyResponse as unknown as Prisma.InputJsonValue,
        qualifiedAt: serviceAvailability.available ? new Date() : null,
      },
    });

    logger.info(`[NBN Service] Qualification saved (id: ${qualification.id}, qualified: ${qualification.qualified})`);
    return qualification;
  }

  // --------------------------------------------------------------------------
  // Create NBN Order (full orchestration)
  // --------------------------------------------------------------------------

  /**
   * Orchestrates the full NBN order creation flow:
   *
   * 1. Create GoEmu order → SUBMITTED
   * 2. Transition → QUALIFYING
   * 3. Re-validate address with Leaptel qualify API
   * 4. Save NBNQualification to DB (non-critical)
   * 5a. If qualified  → QUALIFIED → PENDING_ACTIVATION or APPOINTMENT_REQUIRED
   *     Then attempt Leaptel placeOrder (best-effort — endpoint TBC)
   * 5b. If not qualified → QUALIFICATION_FAILED
   *
   * Returns the final order state and qualification record (null if save failed).
   */
  async createNBNOrder(customerId: string, data: NBNOrderInput) {
    logger.info(`[NBN Service] Creating NBN order for customer ${customerId} at location ${data.locationId}`);

    // ── Step 1: Create GoEmu order (SUBMITTED) ────────────────────────────────
    const order = await ordersService.createOrder(customerId, {
      productType: ProductType.NBN,
      items: [{
        name: data.planName,
        description: `NBN ${data.speedTier} — ${data.address}, ${data.suburb} ${data.state}`,
        quantity: 1,
        price: data.planPrice,
      }],
      metadata: {
        locationId: data.locationId,
        address: data.address,
        suburb: data.suburb,
        state: data.state,
        postcode: data.postcode,
        speedTier: data.speedTier,
        contactName: data.contactName,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
      },
    });

    // ── Step 2: SUBMITTED → QUALIFYING ───────────────────────────────────────
    await ordersService.updateOrderStatus(
      order.id, OrderStatus.QUALIFYING,
      'Qualifying NBN address with Leaptel', 'system',
    );

    // ── Step 3: Re-validate with Leaptel ─────────────────────────────────────
    let qualifyResponse: NBNQualifyResponse;
    try {
      qualifyResponse = await leaptelQualify({ locationId: data.locationId });
    } catch (err) {
      logger.error({ err }, '[NBN Service] Leaptel qualification API error');
      await ordersService.updateOrderStatus(
        order.id, OrderStatus.QUALIFICATION_FAILED,
        'Leaptel qualification API error', 'system',
      );
      return { order: await ordersService.getOrderById(order.id, customerId), qualification: null };
    }

    // ── Step 4: Save qualification to DB (non-critical) ──────────────────────
    let qualification = null;
    try {
      qualification = await this.saveQualification(customerId, data.locationId, qualifyResponse, {
        address: data.address,
        suburb: data.suburb,
        state: data.state,
        postcode: data.postcode,
      });
    } catch (err) {
      logger.warn({ err }, '[NBN Service] Failed to save NBNQualification — continuing');
    }

    const { serviceAvailability } = qualifyResponse;

    // ── Step 5b: Not serviceable ──────────────────────────────────────────────
    if (!serviceAvailability.available) {
      await ordersService.updateOrderStatus(
        order.id, OrderStatus.QUALIFICATION_FAILED,
        serviceAvailability.reasonDescription || 'Address is not serviceable at this location',
        'system',
      );
      logger.warn(`[NBN Service] Address not serviceable for order ${order.orderNumber}`);
      return { order: await ordersService.getOrderById(order.id, customerId), qualification };
    }

    // ── Step 5a: Qualified ────────────────────────────────────────────────────

    // QUALIFYING → QUALIFIED
    await ordersService.updateOrderStatus(
      order.id, OrderStatus.QUALIFIED,
      `${serviceAvailability.techType || 'NBN'} — address is serviceable`,
      'system',
    );

    // QUALIFIED → PENDING_ACTIVATION (existing infra) or APPOINTMENT_REQUIRED (new infra)
    const nextStatus = data.existingInfra ? OrderStatus.PENDING_ACTIVATION : OrderStatus.APPOINTMENT_REQUIRED;
    await ordersService.updateOrderStatus(
      order.id, nextStatus,
      data.existingInfra
        ? 'Existing infrastructure — no technician visit required'
        : 'New infrastructure — technician appointment required',
      'system',
    );

    // ── Step 5a (cont): Attempt Leaptel placeOrder (best-effort) ─────────────
    try {
      const leaptelOrder = await leaptelPlaceOrder({
        customerId,
        locationId: data.locationId,
        productId: data.planName,
        speedTier: data.speedTier,
        contactName: data.contactName,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
      });

      // Patch providerOrderId into order.metadata
      await prisma.order.update({
        where: { id: order.id },
        data: {
          metadata: {
            ...(order.metadata as Record<string, unknown>),
            providerOrderId: leaptelOrder.orderId,
            providerStatus: leaptelOrder.status,
            expectedActivationDate: leaptelOrder.expectedActivationDate,
          } as Prisma.InputJsonValue,
        },
      });

      logger.info(`[NBN Service] Leaptel order submitted: ${leaptelOrder.orderId}`);
    } catch (err) {
      // Endpoint path is TBC — log warning, don't fail the GoEmu order
      logger.warn({ err }, '[NBN Service] Leaptel placeOrder failed (endpoint TBC) — GoEmu order saved');
    }

    const finalOrder = await ordersService.getOrderById(order.id, customerId);
    logger.info(`[NBN Service] NBN order ${order.orderNumber} created, status: ${nextStatus}`);
    return { order: finalOrder, qualification };
  }
}

export const nbnService = new NBNService();
