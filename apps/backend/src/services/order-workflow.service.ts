/**
 * Order Workflow Service
 *
 * Enforces valid order status transitions per product type.
 * Logs all transitions to OrderStatusHistory.
 *
 * NBN workflow (new infra / tech visit path):
 *   SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED
 *   → APPOINTMENT_SCHEDULED → TECH_VISIT_COMPLETE → PENDING_ACTIVATION
 *   → ACTIVATED → COMPLETE
 *
 *   (existing infra shortcut: QUALIFIED → PENDING_ACTIVATION directly)
 *
 * Simple workflow (MOBILE / CLOUDTALK / IT_SERVICES):
 *   SUBMITTED → PROVISIONING → COMPLETE
 *
 * Any active status can transition to EXCEPTION (catch-all error state).
 * EXCEPTION can be resolved to CANCELLED (terminal) or back to an active status by staff.
 * Any status (except COMPLETE / CANCELLED / FAILED / EXCEPTION) can transition to CANCELLED.
 */

import { OrderStatus, ProductType } from '@prisma/client';
import { prisma } from '../config/database.js';
import { logger } from '../config/logger.js';

// ============================================================================
// Transition Maps
// ============================================================================

type TransitionMap = Record<OrderStatus, OrderStatus[]>;

const NBN_TRANSITIONS: TransitionMap = {
  SUBMITTED:              ['QUALIFYING', 'CANCELLED', 'EXCEPTION'],
  QUALIFYING:             ['QUALIFIED', 'QUALIFICATION_FAILED', 'CANCELLED', 'EXCEPTION'],
  QUALIFIED:              ['APPOINTMENT_REQUIRED', 'PENDING_ACTIVATION', 'CANCELLED', 'EXCEPTION'],
  QUALIFICATION_FAILED:   ['EXCEPTION', 'CANCELLED'],
  APPOINTMENT_REQUIRED:   ['APPOINTMENT_SCHEDULED', 'CANCELLED', 'EXCEPTION'],
  APPOINTMENT_SCHEDULED:  ['TECH_VISIT_COMPLETE', 'CANCELLED', 'EXCEPTION'],
  TECH_VISIT_COMPLETE:    ['PENDING_ACTIVATION', 'CANCELLED', 'EXCEPTION'],
  PENDING_ACTIVATION:     ['ACTIVATED', 'EXCEPTION', 'CANCELLED'],
  PROVISIONING:           [],  // not used in NBN workflow
  ACTIVATED:              ['COMPLETE', 'EXCEPTION'],
  COMPLETE:               [],
  CANCELLED:              [],
  FAILED:                 [],
  EXCEPTION:              ['CANCELLED'],
};

const SIMPLE_TRANSITIONS: TransitionMap = {
  // MOBILE / CLOUDTALK / IT_SERVICES
  SUBMITTED:              ['PROVISIONING', 'CANCELLED', 'EXCEPTION'],
  PROVISIONING:           ['COMPLETE', 'EXCEPTION', 'FAILED'],
  ACTIVATED:              [],  // not used in simple workflow
  COMPLETE:               [],
  CANCELLED:              [],
  FAILED:                 [],
  EXCEPTION:              ['CANCELLED'],
  // NBN-specific statuses — not reachable from simple workflow
  QUALIFYING:             [],
  QUALIFIED:              [],
  QUALIFICATION_FAILED:   [],
  APPOINTMENT_REQUIRED:   [],
  APPOINTMENT_SCHEDULED:  [],
  TECH_VISIT_COMPLETE:    [],
  PENDING_ACTIVATION:     [],
};

// ============================================================================
// Order Workflow Service
// ============================================================================

class OrderWorkflowService {

  /**
   * Returns the transition map for the given product type.
   */
  private getTransitionMap(productType: ProductType): TransitionMap {
    return productType === ProductType.NBN ? NBN_TRANSITIONS : SIMPLE_TRANSITIONS;
  }

  /**
   * Returns allowed next statuses for the current order state.
   * Used to populate `allowedTransitions` on order responses.
   */
  getAllowedTransitions(productType: ProductType, currentStatus: OrderStatus): OrderStatus[] {
    const map = this.getTransitionMap(productType);
    return map[currentStatus] ?? [];
  }

  /**
   * Validates whether a status transition is legal.
   */
  validateTransition(
    productType: ProductType,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
  ): { valid: boolean; reason?: string } {
    const allowed = this.getAllowedTransitions(productType, fromStatus);

    if (!allowed.includes(toStatus)) {
      return {
        valid: false,
        reason: `Cannot transition ${fromStatus} → ${toStatus} for ${productType} order. Allowed: [${allowed.join(', ') || 'none'}]`,
      };
    }

    return { valid: true };
  }

  /**
   * Validates and logs a status transition.
   * Throws if the transition is not permitted.
   *
   * Does NOT update the Order record itself — that is done by ordersService
   * inside a Prisma transaction.
   */
  async transitionStatus(
    orderId: string,
    productType: ProductType,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
    notes?: string,
    changedBy?: string,
  ): Promise<void> {
    const { valid, reason } = this.validateTransition(productType, fromStatus, toStatus);

    if (!valid) {
      throw new Error(reason);
    }

    await this.logStatusChange(orderId, fromStatus, toStatus, notes, changedBy);

    logger.info(
      `[Order Workflow] Transitioned order ${orderId}: ${fromStatus} → ${toStatus}` +
      (changedBy ? ` (by ${changedBy})` : ''),
    );
  }

  /**
   * Writes an OrderStatusHistory record.
   */
  async logStatusChange(
    orderId: string,
    fromStatus: OrderStatus | null,
    toStatus: OrderStatus,
    notes?: string,
    changedBy?: string,
  ): Promise<void> {
    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: fromStatus ?? undefined,
        toStatus,
        notes,
        changedBy,
      },
    });
  }
}

export const orderWorkflowService = new OrderWorkflowService();
