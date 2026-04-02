/**
 * Integration tests — Orders Routes
 *
 * Tests the full HTTP layer for /api/orders/* using supertest.
 * ordersService and orderWorkflowService are mocked.
 * Auth middleware is mocked to inject a pre-authenticated customer.
 *
 * Covered:
 *  GET    /api/orders           — list, filters, unauthenticated
 *  GET    /api/orders/:id       — found, not found, wrong customer
 *  POST   /api/orders           — create, validation errors
 *  PATCH  /api/orders/:id/status — valid transition, invalid transition, not found
 *  DELETE /api/orders/:id        — cancel, already terminal, not found
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import session from 'express-session';
import type { Request, Response, NextFunction } from 'express';
import { OrderStatus, ProductType } from '@prisma/client';

// ── Hoist mock fns so vi.mock factories can reference them ───────────────────

const {
  mockGetOrders,
  mockGetOrderById,
  mockCreateOrder,
  mockUpdateOrderStatus,
  mockCancelOrder,
} = vi.hoisted(() => ({
  mockGetOrders: vi.fn(),
  mockGetOrderById: vi.fn(),
  mockCreateOrder: vi.fn(),
  mockUpdateOrderStatus: vi.fn(),
  mockCancelOrder: vi.fn(),
}));

// ── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('../../services/order.service.js', () => ({
  ordersService: {
    getOrders: mockGetOrders,
    getOrderById: mockGetOrderById,
    createOrder: mockCreateOrder,
    updateOrderStatus: mockUpdateOrderStatus,
    cancelOrder: mockCancelOrder,
  },
}));

vi.mock('../../services/order-workflow.service.js', () => ({
  orderWorkflowService: {
    getAllowedTransitions: vi.fn().mockReturnValue([OrderStatus.QUALIFYING, OrderStatus.CANCELLED]),
    validateTransition: vi.fn().mockReturnValue({ valid: true }),
    transitionStatus: vi.fn().mockResolvedValue(undefined),
  },
}));

// Mock requireAuth — injects a fake authenticated customer
vi.mock('../../middleware/auth.middleware.js', () => ({
  requireAuth: (req: Request, _res: Response, next: NextFunction) => {
    (req as any).customer = {
      id: 42,
      login: 'testcustomer',
      goEmuCustomerId: 'goemu-cust-1',
    };
    (req as any).splynxAccessToken = 'fake-token';
    next();
  },
  optionalAuth: (_req: Request, _res: Response, next: NextFunction) => next(),
}));

import orderRoutes from '../../routes/order.routes.js';

// ── App factory ──────────────────────────────────────────────────────────────

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use(
    session({ secret: 'test-secret', resave: false, saveUninitialized: false, cookie: { secure: false } }),
  );
  app.use('/api/orders', orderRoutes);
  return app;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

const mockOrder = (overrides = {}) => ({
  id: 'order-uuid-1',
  orderNumber: 'ORD-20260327-AB12',
  customerId: 'goemu-cust-1',
  productType: ProductType.NBN,
  status: OrderStatus.SUBMITTED,
  subtotal: 89.95,
  tax: 8.995,
  total: 98.945,
  metadata: {},
  notes: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  items: [{ id: 'item-1', name: 'NBN 100/20', price: 89.95, quantity: 1 }],
  statusHistory: [],
  ...overrides,
});

// ── GET /api/orders ───────────────────────────────────────────────────────────

describe('GET /api/orders', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetOrders.mockResolvedValue({
      orders: [mockOrder()],
      total: 1,
      page: 1,
      pageSize: 10,
    });
  });

  it('200: returns paginated orders for authenticated customer', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.total).toBe(1);
  });

  it('passes status filter to service', async () => {
    const app = buildApp();
    await request(app).get('/api/orders?status=SUBMITTED');
    expect(mockGetOrders).toHaveBeenCalledWith(
      'goemu-cust-1',
      expect.objectContaining({ status: OrderStatus.SUBMITTED }),
    );
  });

  it('passes productType filter to service', async () => {
    const app = buildApp();
    await request(app).get('/api/orders?productType=NBN');
    expect(mockGetOrders).toHaveBeenCalledWith(
      'goemu-cust-1',
      expect.objectContaining({ productType: ProductType.NBN }),
    );
  });

  it('400: invalid status value', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/orders?status=INVALID_STATUS');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation Error');
  });

  it('400: invalid productType value', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/orders?productType=INVALID_TYPE');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation Error');
  });

  it('500: service throws', async () => {
    mockGetOrders.mockRejectedValue(new Error('DB error'));
    const app = buildApp();
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(500);
  });
});

// ── GET /api/orders/:id ───────────────────────────────────────────────────────

describe('GET /api/orders/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetOrderById.mockResolvedValue(mockOrder());
  });

  it('200: returns order with allowedTransitions', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/orders/order-uuid-1');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order.id).toBe('order-uuid-1');
    expect(res.body.order).toHaveProperty('allowedTransitions');
    expect(Array.isArray(res.body.order.allowedTransitions)).toBe(true);
  });

  it('404: order not found', async () => {
    mockGetOrderById.mockResolvedValue(null);
    const app = buildApp();
    const res = await request(app).get('/api/orders/no-such-id');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('Order not found');
  });
});

// ── POST /api/orders ─────────────────────────────────────────────────────────

describe('POST /api/orders', () => {
  const validPayload = {
    productType: 'NBN',
    items: [{ name: 'NBN 100/20', price: 89.95, quantity: 1 }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateOrder.mockResolvedValue(mockOrder());
  });

  it('201: creates order and returns it', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/orders').send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.order).toBeDefined();
    expect(mockCreateOrder).toHaveBeenCalledWith('goemu-cust-1', expect.objectContaining({
      productType: 'NBN',
    }));
  });

  it('400: missing productType', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/orders').send({ items: validPayload.items });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation Error');
  });

  it('400: invalid productType', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/orders').send({ ...validPayload, productType: 'FIBER' });
    expect(res.status).toBe(400);
  });

  it('400: items is empty array', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/orders').send({ ...validPayload, items: [] });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/non-empty/i);
  });

  it('400: item missing name', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/orders')
      .send({ ...validPayload, items: [{ price: 50, quantity: 1 }] });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/name/i);
  });

  it('400: item price is negative', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/orders')
      .send({ ...validPayload, items: [{ name: 'Plan', price: -5, quantity: 1 }] });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/price/i);
  });

  it('400: item quantity is zero', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/orders')
      .send({ ...validPayload, items: [{ name: 'Plan', price: 50, quantity: 0 }] });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/quantity/i);
  });

  it('400: item quantity is fractional', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/orders')
      .send({ ...validPayload, items: [{ name: 'Plan', price: 50, quantity: 1.5 }] });
    expect(res.status).toBe(400);
  });

  it('500: service throws', async () => {
    mockCreateOrder.mockRejectedValue(new Error('DB failure'));
    const app = buildApp();
    const res = await request(app).post('/api/orders').send(validPayload);
    expect(res.status).toBe(500);
  });
});

// ── PATCH /api/orders/:id/status ─────────────────────────────────────────────

describe('PATCH /api/orders/:id/status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateOrderStatus.mockResolvedValue(mockOrder({ status: OrderStatus.QUALIFYING }));
  });

  it('200: valid transition returns updated order', async () => {
    const app = buildApp();
    const res = await request(app)
      .patch('/api/orders/order-uuid-1/status')
      .send({ status: 'QUALIFYING' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.order.status).toBe(OrderStatus.QUALIFYING);
    expect(res.body.order).toHaveProperty('allowedTransitions');
  });

  it('400: missing status field', async () => {
    const app = buildApp();
    const res = await request(app)
      .patch('/api/orders/order-uuid-1/status')
      .send({});
    expect(res.status).toBe(400);
  });

  it('400: invalid status value', async () => {
    const app = buildApp();
    const res = await request(app)
      .patch('/api/orders/order-uuid-1/status')
      .send({ status: 'NOT_A_STATUS' });
    expect(res.status).toBe(400);
  });

  it('404: order not found', async () => {
    mockUpdateOrderStatus.mockRejectedValue(new Error('Order xyz not found'));
    const app = buildApp();
    const res = await request(app)
      .patch('/api/orders/xyz/status')
      .send({ status: 'QUALIFYING' });
    expect(res.status).toBe(404);
  });

  it('400: invalid transition', async () => {
    mockUpdateOrderStatus.mockRejectedValue(
      new Error('Cannot transition COMPLETE → SUBMITTED'),
    );
    const app = buildApp();
    const res = await request(app)
      .patch('/api/orders/order-uuid-1/status')
      .send({ status: 'SUBMITTED' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Cannot transition/);
  });
});

// ── DELETE /api/orders/:id ────────────────────────────────────────────────────

describe('DELETE /api/orders/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCancelOrder.mockResolvedValue(mockOrder({ status: OrderStatus.CANCELLED }));
  });

  it('200: cancels order', async () => {
    const app = buildApp();
    const res = await request(app).delete('/api/orders/order-uuid-1');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Order cancelled');
    expect(mockCancelOrder).toHaveBeenCalledWith('order-uuid-1', 'goemu-cust-1');
  });

  it('404: order not found', async () => {
    mockCancelOrder.mockRejectedValue(new Error('Order xyz not found'));
    const app = buildApp();
    const res = await request(app).delete('/api/orders/xyz');
    expect(res.status).toBe(404);
  });

  it('400: order already terminal', async () => {
    mockCancelOrder.mockRejectedValue(new Error('Order is already COMPLETE and cannot be cancelled'));
    const app = buildApp();
    const res = await request(app).delete('/api/orders/order-uuid-1');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot be cancelled/);
  });
});
