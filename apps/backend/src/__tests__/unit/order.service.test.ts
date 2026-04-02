/**
 * Unit tests — OrdersService
 *
 * Covers:
 *  - createOrder: GST calculation, subtotal/tax/total correctness, Prisma transaction called
 *  - generateOrderNumber: format validation (ORD-YYYYMMDD-XXXX)
 *  - getOrders: pagination clamping, filter passthrough
 *  - getOrderById: customer scope enforced
 *  - updateOrderStatus: delegates to workflow service, updates DB
 *  - cancelOrder: terminal status guard, customer scope enforced
 *
 * Prisma and orderWorkflowService are fully mocked.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OrderStatus, ProductType } from '@prisma/client';

// ── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../../config/database.js', () => ({
  prisma: {
    order: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('../../services/order-workflow.service.js', () => ({
  orderWorkflowService: {
    transitionStatus: vi.fn().mockResolvedValue(undefined),
    getAllowedTransitions: vi.fn().mockReturnValue([]),
    validateTransition: vi.fn().mockReturnValue({ valid: true }),
    logStatusChange: vi.fn().mockResolvedValue(undefined),
  },
}));

import { ordersService } from '../../services/order.service.js';
import { prisma } from '../../config/database.js';
import { orderWorkflowService } from '../../services/order-workflow.service.js';

const { NBN, MOBILE } = ProductType;
const { SUBMITTED, CANCELLED, COMPLETE, FAILED, QUALIFYING } = OrderStatus;

// ── Helpers ──────────────────────────────────────────────────────────────────

const mockOrder = (overrides = {}) => ({
  id: 'order-uuid-1',
  orderNumber: 'ORD-20260327-AB12',
  customerId: 'cust-uuid-1',
  productType: NBN,
  status: SUBMITTED,
  subtotal: 100,
  tax: 10,
  total: 110,
  metadata: {},
  notes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  items: [],
  statusHistory: [],
  ...overrides,
});

// ── Tests ─────────────────────────────────────────────────────────────────────

/**
 * Builds a $transaction mock that captures the args passed to tx.order.create
 * so we can assert on computed pricing values.
 */
function makeTransactionMock() {
  let capturedCreateData: Record<string, unknown> = {};
  vi.mocked((prisma as any).$transaction).mockImplementation(
    async (fn: (tx: typeof prisma) => Promise<unknown>) => {
      const tx = {
        order: {
          create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => {
            capturedCreateData = data;
            return Promise.resolve({ id: 'order-uuid-1', ...data, items: [] });
          }),
          findUniqueOrThrow: vi.fn().mockImplementation(() =>
            Promise.resolve({ id: 'order-uuid-1', ...capturedCreateData, items: [], statusHistory: [] }),
          ),
        },
        orderStatusHistory: { create: vi.fn().mockResolvedValue({}) },
      };
      return fn(tx as unknown as typeof prisma);
    },
  );
  return () => capturedCreateData;
}

describe('createOrder — GST pricing', () => {
  it('calculates 10% GST correctly for a single item', async () => {
    const getCreate = makeTransactionMock();
    await ordersService.createOrder('cust-1', {
      productType: NBN,
      items: [{ name: 'NBN 100/20', price: 89.95, quantity: 1 }],
    });
    const data = getCreate();
    expect(data.subtotal).toBe(89.95);
    expect(data.tax).toBe(parseFloat((89.95 * 0.1).toFixed(2)));
    expect(data.total).toBe(parseFloat((89.95 * 1.1).toFixed(2)));
  });

  it('sums multiple items before applying GST', async () => {
    const getCreate = makeTransactionMock();
    await ordersService.createOrder('cust-1', {
      productType: MOBILE,
      items: [
        { name: 'SIM Plan', price: 30, quantity: 1 },
        { name: 'Data Add-on', price: 10, quantity: 2 },
      ],
    });
    const data = getCreate();
    // subtotal = 30 + (10×2) = 50, tax = 5, total = 55
    expect(data.subtotal).toBe(50);
    expect(data.tax).toBe(5);
    expect(data.total).toBe(55);
  });

  it('handles quantity > 1 in subtotal calculation', async () => {
    const getCreate = makeTransactionMock();
    await ordersService.createOrder('cust-1', {
      productType: MOBILE,
      items: [{ name: 'SIM', price: 20, quantity: 3 }],
    });
    const data = getCreate();
    expect(data.subtotal).toBe(60);
    expect(data.tax).toBe(6);
    expect(data.total).toBe(66);
  });

  it('returns order number matching ORD-YYYYMMDD-XXXX format', async () => {
    const getCreate = makeTransactionMock();
    await ordersService.createOrder('cust-1', {
      productType: NBN,
      items: [{ name: 'Plan', price: 50, quantity: 1 }],
    });
    const data = getCreate();
    expect(data.orderNumber).toMatch(/^ORD-\d{8}-[A-Z0-9]{4}$/);
  });
});

describe('getOrders — pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked((prisma as any).order.findMany).mockResolvedValue([]);
    vi.mocked((prisma as any).order.count).mockResolvedValue(0);
  });

  it('defaults to page 1, pageSize 10', async () => {
    const result = await ordersService.getOrders('cust-1');
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(10);
  });

  it('clamps page to minimum 1', async () => {
    const result = await ordersService.getOrders('cust-1', { page: 0 });
    expect(result.page).toBe(1);
  });

  it('clamps pageSize to maximum 50', async () => {
    const result = await ordersService.getOrders('cust-1', { pageSize: 200 });
    expect(result.pageSize).toBe(50);
  });

  it('clamps pageSize to minimum 1', async () => {
    const result = await ordersService.getOrders('cust-1', { pageSize: 0 });
    expect(result.pageSize).toBe(1);
  });

  it('returns orders, total, page, pageSize from DB', async () => {
    vi.mocked((prisma as any).order.findMany).mockResolvedValue([mockOrder()]);
    vi.mocked((prisma as any).order.count).mockResolvedValue(1);

    const result = await ordersService.getOrders('cust-1', { page: 2, pageSize: 5 });
    expect(result.orders).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(5);
  });

  it('passes status filter to Prisma where clause', async () => {
    await ordersService.getOrders('cust-1', { status: SUBMITTED });

    const calls = vi.mocked((prisma as any).order.findMany).mock.calls;
    const findManyCall = calls[calls.length - 1][0];
    expect(findManyCall.where.status).toBe(SUBMITTED);
  });

  it('passes productType filter to Prisma where clause', async () => {
    await ordersService.getOrders('cust-1', { productType: NBN });

    const calls = vi.mocked((prisma as any).order.findMany).mock.calls;
    const findManyCall = calls[calls.length - 1][0];
    expect(findManyCall.where.productType).toBe(NBN);
  });

  it('always scopes by customerId', async () => {
    await ordersService.getOrders('cust-xyz');

    const calls = vi.mocked((prisma as any).order.findMany).mock.calls;
    const findManyCall = calls[calls.length - 1][0];
    expect(findManyCall.where.customerId).toBe('cust-xyz');
  });
});

describe('getOrderById', () => {
  it('calls findFirst with orderId + customerId (customer scope)', async () => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(mockOrder());
    await ordersService.getOrderById('order-1', 'cust-1');

    const call = vi.mocked((prisma as any).order.findFirst).mock.calls[0][0];
    expect(call.where).toEqual({ id: 'order-1', customerId: 'cust-1' });
  });

  it('returns null when order belongs to a different customer', async () => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(null);
    const result = await ordersService.getOrderById('order-1', 'wrong-cust');
    expect(result).toBeNull();
  });
});

describe('updateOrderStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked((prisma as any).order.findUnique).mockResolvedValue(
      mockOrder({ status: SUBMITTED, productType: NBN }),
    );
    vi.mocked((prisma as any).order.update).mockResolvedValue(
      mockOrder({ status: QUALIFYING }),
    );
    vi.mocked(orderWorkflowService.transitionStatus).mockResolvedValue(undefined);
  });

  it('throws when order is not found', async () => {
    vi.mocked((prisma as any).order.findUnique).mockResolvedValue(null);
    await expect(ordersService.updateOrderStatus('bad-id', QUALIFYING)).rejects.toThrow('not found');
  });

  it('delegates transition validation to orderWorkflowService', async () => {
    // Service passes the orderId parameter (not order.id from DB) to transitionStatus
    await ordersService.updateOrderStatus('order-1', QUALIFYING, 'Starting', 'admin');

    expect(orderWorkflowService.transitionStatus).toHaveBeenCalledWith(
      'order-1', NBN, SUBMITTED, QUALIFYING, 'Starting', 'admin',
    );
  });

  it('updates the order status in DB after successful transition', async () => {
    await ordersService.updateOrderStatus('order-1', QUALIFYING);

    expect(vi.mocked((prisma as any).order.update)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-1' },
        data: { status: QUALIFYING },
      }),
    );
  });

  it('does not update DB if workflow service throws', async () => {
    vi.mocked(orderWorkflowService.transitionStatus).mockRejectedValue(
      new Error('Cannot transition SUBMITTED → COMPLETE'),
    );

    await expect(ordersService.updateOrderStatus('order-1', COMPLETE)).rejects.toThrow('Cannot transition');
    expect(vi.mocked((prisma as any).order.update)).not.toHaveBeenCalled();
  });
});

describe('cancelOrder', () => {
  beforeEach(() => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(
      mockOrder({ status: SUBMITTED, customerId: 'cust-1' }),
    );
    vi.mocked((prisma as any).order.findUnique).mockResolvedValue(
      mockOrder({ status: SUBMITTED }),
    );
    vi.mocked((prisma as any).order.update).mockResolvedValue(
      mockOrder({ status: CANCELLED }),
    );
    vi.mocked(orderWorkflowService.transitionStatus).mockResolvedValue(undefined);
  });

  it('throws when order not found for this customer', async () => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(null);
    await expect(ordersService.cancelOrder('order-1', 'cust-1')).rejects.toThrow('not found');
  });

  it('throws when order is already COMPLETE', async () => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(
      mockOrder({ status: COMPLETE }),
    );
    await expect(ordersService.cancelOrder('order-1', 'cust-1')).rejects.toThrow(/COMPLETE.*cannot be cancelled/i);
  });

  it('throws when order is already CANCELLED', async () => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(
      mockOrder({ status: CANCELLED }),
    );
    await expect(ordersService.cancelOrder('order-1', 'cust-1')).rejects.toThrow(/CANCELLED.*cannot be cancelled/i);
  });

  it('throws when order is already FAILED', async () => {
    vi.mocked((prisma as any).order.findFirst).mockResolvedValue(
      mockOrder({ status: FAILED }),
    );
    await expect(ordersService.cancelOrder('order-1', 'cust-1')).rejects.toThrow(/FAILED.*cannot be cancelled/i);
  });

  it('calls updateOrderStatus with CANCELLED for a cancellable order', async () => {
    await ordersService.cancelOrder('order-1', 'cust-1');

    expect(orderWorkflowService.transitionStatus).toHaveBeenCalledWith(
      expect.any(String), NBN, SUBMITTED, CANCELLED,
      'Cancelled by customer', 'cust-1',
    );
  });
});
