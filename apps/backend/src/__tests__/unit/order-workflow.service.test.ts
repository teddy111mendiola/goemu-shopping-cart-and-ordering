/**
 * Unit tests — OrderWorkflowService
 *
 * Covers:
 *  - getAllowedTransitions: every status in both NBN and SIMPLE workflows
 *  - validateTransition: valid + invalid transitions for both workflows
 *  - transitionStatus: success path, invalid transition throws, DB write called
 *  - logStatusChange: delegates to prisma.orderStatusHistory.create
 *
 * No real DB connection — prisma is fully mocked.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OrderStatus, ProductType } from '@prisma/client';

// Mock prisma before importing the service
vi.mock('../../config/database.js', () => ({
  prisma: {
    orderStatusHistory: {
      create: vi.fn().mockResolvedValue({}),
    },
  },
}));

// Import AFTER mock is in place
import { orderWorkflowService } from '../../services/order-workflow.service.js';
import { prisma } from '../../config/database.js';

const { NBN, MOBILE, CLOUDTALK, IT_SERVICES } = ProductType;
const {
  SUBMITTED, QUALIFYING, QUALIFIED, QUALIFICATION_FAILED,
  APPOINTMENT_REQUIRED, APPOINTMENT_SCHEDULED, TECH_VISIT_COMPLETE,
  PENDING_ACTIVATION, PROVISIONING, ACTIVATED, COMPLETE,
  CANCELLED, FAILED, EXCEPTION,
} = OrderStatus;

// ============================================================================
// getAllowedTransitions
// ============================================================================

describe('getAllowedTransitions — NBN workflow', () => {
  it('SUBMITTED → QUALIFYING, CANCELLED, EXCEPTION', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, SUBMITTED);
    expect(result).toEqual(expect.arrayContaining([QUALIFYING, CANCELLED, EXCEPTION]));
    expect(result).toHaveLength(3);
  });

  it('QUALIFYING → QUALIFIED, QUALIFICATION_FAILED, CANCELLED, EXCEPTION', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, QUALIFYING);
    expect(result).toEqual(expect.arrayContaining([QUALIFIED, QUALIFICATION_FAILED, CANCELLED, EXCEPTION]));
    expect(result).toHaveLength(4);
  });

  it('QUALIFIED → APPOINTMENT_REQUIRED, PENDING_ACTIVATION, CANCELLED, EXCEPTION (existing-infra shortcut)', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, QUALIFIED);
    expect(result).toContain(APPOINTMENT_REQUIRED);
    expect(result).toContain(PENDING_ACTIVATION); // shortcut for existing infra
    expect(result).toContain(CANCELLED);
    expect(result).toContain(EXCEPTION);
  });

  it('QUALIFICATION_FAILED → EXCEPTION, CANCELLED', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, QUALIFICATION_FAILED);
    expect(result).toEqual(expect.arrayContaining([EXCEPTION, CANCELLED]));
    expect(result).toHaveLength(2);
  });

  it('APPOINTMENT_REQUIRED → APPOINTMENT_SCHEDULED, CANCELLED, EXCEPTION', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, APPOINTMENT_REQUIRED);
    expect(result).toEqual(expect.arrayContaining([APPOINTMENT_SCHEDULED, CANCELLED, EXCEPTION]));
  });

  it('APPOINTMENT_SCHEDULED → TECH_VISIT_COMPLETE, CANCELLED, EXCEPTION', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, APPOINTMENT_SCHEDULED);
    expect(result).toEqual(expect.arrayContaining([TECH_VISIT_COMPLETE, CANCELLED, EXCEPTION]));
  });

  it('TECH_VISIT_COMPLETE → PENDING_ACTIVATION, CANCELLED, EXCEPTION', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, TECH_VISIT_COMPLETE);
    expect(result).toEqual(expect.arrayContaining([PENDING_ACTIVATION, CANCELLED, EXCEPTION]));
  });

  it('PENDING_ACTIVATION → ACTIVATED, EXCEPTION, CANCELLED', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, PENDING_ACTIVATION);
    expect(result).toEqual(expect.arrayContaining([ACTIVATED, EXCEPTION, CANCELLED]));
  });

  it('ACTIVATED → COMPLETE, EXCEPTION', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, ACTIVATED);
    expect(result).toEqual(expect.arrayContaining([COMPLETE, EXCEPTION]));
    expect(result).toHaveLength(2);
  });

  it('COMPLETE is terminal — no allowed transitions', () => {
    expect(orderWorkflowService.getAllowedTransitions(NBN, COMPLETE)).toHaveLength(0);
  });

  it('CANCELLED is terminal — no allowed transitions', () => {
    expect(orderWorkflowService.getAllowedTransitions(NBN, CANCELLED)).toHaveLength(0);
  });

  it('FAILED is terminal — no allowed transitions', () => {
    expect(orderWorkflowService.getAllowedTransitions(NBN, FAILED)).toHaveLength(0);
  });

  it('EXCEPTION → CANCELLED only', () => {
    const result = orderWorkflowService.getAllowedTransitions(NBN, EXCEPTION);
    expect(result).toEqual([CANCELLED]);
  });

  it('PROVISIONING is not used in NBN — returns empty', () => {
    expect(orderWorkflowService.getAllowedTransitions(NBN, PROVISIONING)).toHaveLength(0);
  });
});

describe('getAllowedTransitions — SIMPLE workflow (MOBILE / CLOUDTALK / IT_SERVICES)', () => {
  const simpleTypes = [MOBILE, CLOUDTALK, IT_SERVICES] as const;

  it.each(simpleTypes)('%s: SUBMITTED → PROVISIONING, CANCELLED, EXCEPTION', (type) => {
    const result = orderWorkflowService.getAllowedTransitions(type, SUBMITTED);
    expect(result).toEqual(expect.arrayContaining([PROVISIONING, CANCELLED, EXCEPTION]));
    expect(result).toHaveLength(3);
  });

  it.each(simpleTypes)('%s: PROVISIONING → COMPLETE, EXCEPTION, FAILED', (type) => {
    const result = orderWorkflowService.getAllowedTransitions(type, PROVISIONING);
    expect(result).toEqual(expect.arrayContaining([COMPLETE, EXCEPTION, FAILED]));
    expect(result).toHaveLength(3);
  });

  it.each(simpleTypes)('%s: COMPLETE is terminal', (type) => {
    expect(orderWorkflowService.getAllowedTransitions(type, COMPLETE)).toHaveLength(0);
  });

  it.each(simpleTypes)('%s: CANCELLED is terminal', (type) => {
    expect(orderWorkflowService.getAllowedTransitions(type, CANCELLED)).toHaveLength(0);
  });

  it.each(simpleTypes)('%s: FAILED is terminal', (type) => {
    expect(orderWorkflowService.getAllowedTransitions(type, FAILED)).toHaveLength(0);
  });

  it.each(simpleTypes)('%s: EXCEPTION → CANCELLED only', (type) => {
    expect(orderWorkflowService.getAllowedTransitions(type, EXCEPTION)).toEqual([CANCELLED]);
  });

  it.each(simpleTypes)('%s: NBN-specific statuses return empty', (type) => {
    const nbnOnly = [QUALIFYING, QUALIFIED, QUALIFICATION_FAILED, APPOINTMENT_REQUIRED, APPOINTMENT_SCHEDULED, TECH_VISIT_COMPLETE, PENDING_ACTIVATION];
    for (const status of nbnOnly) {
      expect(orderWorkflowService.getAllowedTransitions(type, status)).toHaveLength(0);
    }
  });

  it.each(simpleTypes)('%s: ACTIVATED is not used in simple workflow', (type) => {
    expect(orderWorkflowService.getAllowedTransitions(type, ACTIVATED)).toHaveLength(0);
  });
});

// ============================================================================
// validateTransition
// ============================================================================

describe('validateTransition', () => {
  describe('NBN — valid transitions', () => {
    const valid: [OrderStatus, OrderStatus][] = [
      [SUBMITTED, QUALIFYING],
      [SUBMITTED, CANCELLED],
      [SUBMITTED, EXCEPTION],
      [QUALIFYING, QUALIFIED],
      [QUALIFYING, QUALIFICATION_FAILED],
      [QUALIFIED, APPOINTMENT_REQUIRED],
      [QUALIFIED, PENDING_ACTIVATION], // existing-infra shortcut
      [APPOINTMENT_REQUIRED, APPOINTMENT_SCHEDULED],
      [APPOINTMENT_SCHEDULED, TECH_VISIT_COMPLETE],
      [TECH_VISIT_COMPLETE, PENDING_ACTIVATION],
      [PENDING_ACTIVATION, ACTIVATED],
      [ACTIVATED, COMPLETE],
      [EXCEPTION, CANCELLED],
    ];

    it.each(valid)('NBN: %s → %s is valid', (from, to) => {
      const { valid, reason } = orderWorkflowService.validateTransition(NBN, from, to);
      expect(valid).toBe(true);
      expect(reason).toBeUndefined();
    });
  });

  describe('NBN — invalid transitions', () => {
    const invalid: [OrderStatus, OrderStatus][] = [
      [SUBMITTED, QUALIFIED],          // skips QUALIFYING
      [SUBMITTED, ACTIVATED],          // completely wrong
      [QUALIFIED, PROVISIONING],       // NBN does not use PROVISIONING
      [COMPLETE, CANCELLED],           // terminal
      [CANCELLED, SUBMITTED],          // terminal
      [FAILED, EXCEPTION],             // terminal
      [EXCEPTION, SUBMITTED],          // EXCEPTION only allows CANCELLED
      [ACTIVATED, CANCELLED],          // ACTIVATED → EXCEPTION → CANCELLED only
    ];

    it.each(invalid)('NBN: %s → %s is invalid', (from, to) => {
      const { valid, reason } = orderWorkflowService.validateTransition(NBN, from, to);
      expect(valid).toBe(false);
      expect(reason).toMatch(/Cannot transition/);
      expect(reason).toContain(from);
      expect(reason).toContain(to);
    });
  });

  describe('MOBILE — valid transitions', () => {
    it('SUBMITTED → PROVISIONING', () => {
      expect(orderWorkflowService.validateTransition(MOBILE, SUBMITTED, PROVISIONING).valid).toBe(true);
    });
    it('PROVISIONING → COMPLETE', () => {
      expect(orderWorkflowService.validateTransition(MOBILE, PROVISIONING, COMPLETE).valid).toBe(true);
    });
    it('PROVISIONING → FAILED', () => {
      expect(orderWorkflowService.validateTransition(MOBILE, PROVISIONING, FAILED).valid).toBe(true);
    });
  });

  describe('MOBILE — invalid transitions', () => {
    it('SUBMITTED → QUALIFYING (NBN-only status)', () => {
      expect(orderWorkflowService.validateTransition(MOBILE, SUBMITTED, QUALIFYING).valid).toBe(false);
    });
    it('SUBMITTED → ACTIVATED (not in SIMPLE workflow)', () => {
      expect(orderWorkflowService.validateTransition(MOBILE, SUBMITTED, ACTIVATED).valid).toBe(false);
    });
    it('COMPLETE → PROVISIONING (terminal)', () => {
      expect(orderWorkflowService.validateTransition(MOBILE, COMPLETE, PROVISIONING).valid).toBe(false);
    });
  });
});

// ============================================================================
// transitionStatus
// ============================================================================

describe('transitionStatus', () => {
  const mockCreate = vi.mocked((prisma as any).orderStatusHistory.create);

  beforeEach(() => {
    mockCreate.mockReset();
    mockCreate.mockResolvedValue({});
  });

  it('valid transition: writes history record and resolves', async () => {
    await expect(
      orderWorkflowService.transitionStatus('order-1', NBN, SUBMITTED, QUALIFYING, 'Starting qualification', 'system'),
    ).resolves.toBeUndefined();

    expect(mockCreate).toHaveBeenCalledOnce();
    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        orderId: 'order-1',
        fromStatus: SUBMITTED,
        toStatus: QUALIFYING,
        notes: 'Starting qualification',
        changedBy: 'system',
      },
    });
  });

  it('valid transition without optional params', async () => {
    await expect(
      orderWorkflowService.transitionStatus('order-2', MOBILE, SUBMITTED, PROVISIONING),
    ).resolves.toBeUndefined();

    expect(mockCreate).toHaveBeenCalledOnce();
  });

  it('invalid transition throws with descriptive message', async () => {
    await expect(
      orderWorkflowService.transitionStatus('order-3', NBN, COMPLETE, SUBMITTED),
    ).rejects.toThrow(/Cannot transition COMPLETE → SUBMITTED/);

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('throws for NBN order attempting PROVISIONING', async () => {
    await expect(
      orderWorkflowService.transitionStatus('order-4', NBN, SUBMITTED, PROVISIONING),
    ).rejects.toThrow(/Cannot transition/);
  });

  it('throws for SIMPLE order attempting QUALIFYING', async () => {
    await expect(
      orderWorkflowService.transitionStatus('order-5', MOBILE, SUBMITTED, QUALIFYING),
    ).rejects.toThrow(/Cannot transition/);
  });
});

// ============================================================================
// logStatusChange
// ============================================================================

describe('logStatusChange', () => {
  const mockCreate = vi.mocked((prisma as any).orderStatusHistory.create);

  beforeEach(() => {
    mockCreate.mockReset();
    mockCreate.mockResolvedValue({});
  });

  it('creates history record with all fields', async () => {
    await orderWorkflowService.logStatusChange('order-1', SUBMITTED, QUALIFYING, 'test note', 'admin');

    expect(mockCreate).toHaveBeenCalledWith({
      data: {
        orderId: 'order-1',
        fromStatus: SUBMITTED,
        toStatus: QUALIFYING,
        notes: 'test note',
        changedBy: 'admin',
      },
    });
  });

  it('handles null fromStatus (initial creation)', async () => {
    await orderWorkflowService.logStatusChange('order-2', null, SUBMITTED);

    expect(mockCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        orderId: 'order-2',
        fromStatus: undefined,
        toStatus: SUBMITTED,
      }),
    });
  });
});
