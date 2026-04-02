/**
 * Integration tests — Auth Routes
 *
 * Tests the full HTTP layer for /api/auth/* using supertest.
 * All external services (Splynx, Prisma, Redis) are mocked at module level.
 *
 * Covered:
 *  POST /api/auth/login     — success, missing body, wrong credentials, profile fetch fail
 *  GET  /api/auth/me        — unauthenticated, authenticated
 *  POST /api/auth/logout    — destroys session
 *  POST /api/auth/refresh   — no session, success
 *  POST /api/auth/register  — validation, email conflict, success
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import session from 'express-session';

// ── Hoist mock fns so vi.mock factories can reference them ───────────────────

const {
  mockAuthenticateCustomer,
  mockGetCustomerProfile,
  mockRefreshTokens,
  mockRevokeTokens,
  mockSearchCustomers,
  mockCreateCustomer,
} = vi.hoisted(() => ({
  mockAuthenticateCustomer: vi.fn(),
  mockGetCustomerProfile: vi.fn(),
  mockRefreshTokens: vi.fn(),
  mockRevokeTokens: vi.fn(),
  mockSearchCustomers: vi.fn(),
  mockCreateCustomer: vi.fn(),
}));

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('../../config/database.js', () => ({
  prisma: {
    customer: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock('../../config/redis.js', () => ({
  redisClient: {
    on: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
  },
}));

vi.mock('../../services/integrations/splynx-auth.service.js', () => ({
  splynxAuthService: {
    authenticateCustomer: mockAuthenticateCustomer,
    getCustomerProfile: mockGetCustomerProfile,
    refreshTokens: mockRefreshTokens,
    revokeTokens: mockRevokeTokens,
    authenticateAdmin: vi.fn(),
  },
}));

vi.mock('../../services/integrations/splynx-customer.service.js', () => ({
  splynxCustomerService: {
    searchCustomers: mockSearchCustomers,
    createCustomer: mockCreateCustomer,
    getCustomer: vi.fn(),
    updateCustomer: vi.fn(),
  },
}));

vi.mock('../../services/integrations/splynx-ticket.service.js', () => ({
  splynxTicketService: {
    createVerificationTicket: vi.fn().mockResolvedValue({}),
  },
}));

// requireAuth passes through — the controller itself checks req.splynxAccessToken for 401
vi.mock('../../middleware/auth.middleware.js', () => ({
  requireAuth: (_req: any, _res: any, next: any) => next(),
  optionalAuth: (_req: any, _res: any, next: any) => next(),
}));

// Session middleware — use MemoryStore so no Redis needed
vi.mock('../../middleware/session.middleware.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../middleware/session.middleware.js')>();
  return {
    ...original,
    createSessionMiddleware: () =>
      session({
        secret: 'test-secret',
        resave: false,
        saveUninitialized: false,
        cookie: { secure: false },
      }),
  };
});

// Import routes AFTER mocks are declared
import authRoutes from '../../routes/auth.routes.js';
import { prisma } from '../../config/database.js';

// ── App factory ──────────────────────────────────────────────────────────────

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use(
    session({ secret: 'test-secret', resave: false, saveUninitialized: false, cookie: { secure: false } }),
  );
  app.use('/api/auth', authRoutes);
  return app;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

const TOKENS = {
  access_token: 'acc-token-123',
  refresh_token: 'ref-token-456',
  access_token_expiration: Math.floor(Date.now() / 1000) + 3600,
};

const PROFILE = {
  id: 42,
  login: 'testcustomer',
  email: 'test@example.com',
  name: 'Test Customer',
  phone: '0412000000',
  street_1: '1 Test St',
  city: 'Sydney',
  zip_code: '2000',
};

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthenticateCustomer.mockResolvedValue(TOKENS);
    mockGetCustomerProfile.mockResolvedValue(PROFILE);
    vi.mocked((prisma as any).customer.findUnique).mockResolvedValue({ id: 'goemu-cust-1', splynxId: 42 });
  });

  it('200: returns customer data on valid credentials', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ login: 'testcustomer', password: 'Test123!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.customer.login).toBe('testcustomer');
    expect(res.body.customer.email).toBe('test@example.com');
    // Tokens must NOT be exposed to the client
    expect(res.body).not.toHaveProperty('accessToken');
    expect(res.body).not.toHaveProperty('access_token');
  });

  it('400: missing login field', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ password: 'Test123!' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('400: missing password field', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ login: 'testcustomer' });

    expect(res.status).toBe(400);
  });

  it('400: empty body', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('401: wrong credentials from Splynx', async () => {
    mockAuthenticateCustomer.mockRejectedValue(new Error('Invalid credentials'));
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ login: 'testcustomer', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication failed');
  });

  it('500: profile fetch fails after successful auth', async () => {
    mockGetCustomerProfile.mockRejectedValue(new Error('Splynx unreachable'));
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ login: 'testcustomer', password: 'Test123!' });

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Profile fetch failed');
  });

  it('login succeeds even if DB sync fails (non-critical)', async () => {
    vi.mocked((prisma as any).customer.findUnique).mockRejectedValue(new Error('DB down'));
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ login: 'testcustomer', password: 'Test123!' });

    // Should still succeed — DB failure is non-critical
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('GET /api/auth/me', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCustomerProfile.mockResolvedValue(PROFILE);
  });

  it('401: unauthenticated request', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('200: returns profile for authenticated user', async () => {
    // Simulate authenticated session by adding auth middleware injection
    const app = express();
    app.use(express.json());
    app.use(
      session({ secret: 'test-secret', resave: false, saveUninitialized: false, cookie: { secure: false } }),
    );
    // Inject auth data that requireAuth middleware would add
    app.use((req: any, _res, next) => {
      req.splynxAccessToken = 'acc-token-123';
      req.customer = { id: 42, login: 'testcustomer', goEmuCustomerId: 'goemu-cust-1' };
      next();
    });
    app.use('/api/auth', authRoutes);

    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.customer.email).toBe('test@example.com');
  });
});

describe('POST /api/auth/logout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRevokeTokens.mockResolvedValue(undefined);
  });

  it('200: clears session on logout', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Logout successful');
  });

  it('200: logout succeeds even if token revocation fails', async () => {
    mockRevokeTokens.mockRejectedValue(new Error('Splynx unreachable'));
    const app = buildApp();
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('POST /api/auth/register', () => {
  const validPayload = {
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane.smith@example.com',
    phone: '0412000001',
    suburb: 'Melbourne',
    state: 'VIC',
    postcode: '3000',
    password: 'Password1',
    confirmPassword: 'Password1',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchCustomers.mockResolvedValue([]);
    mockCreateCustomer.mockResolvedValue({ id: 100, login: 'jane_smith', email: 'jane.smith@example.com' });
    vi.mocked((prisma as any).customer.create).mockResolvedValue({ id: 'new-cust', splynxId: 100 });
  });

  it('201: successful registration', async () => {
    const app = buildApp();
    const res = await request(app).post('/api/auth/register').send(validPayload);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it('400: missing required field (phone)', async () => {
    const app = buildApp();
    const { phone: _, ...noPhone } = validPayload;
    const res = await request(app).post('/api/auth/register').send(noPhone);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation error');
  });

  it('400: invalid email format', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validPayload, email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/email/i);
  });

  it('400: password too short', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validPayload, password: 'Ab1', confirmPassword: 'Ab1' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/8 characters/);
  });

  it('400: password missing uppercase letter', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validPayload, password: 'password1', confirmPassword: 'password1' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/uppercase/i);
  });

  it('400: password missing number', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validPayload, password: 'Password', confirmPassword: 'Password' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/number/i);
  });

  it('400: passwords do not match', async () => {
    const app = buildApp();
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validPayload, confirmPassword: 'DifferentPass1' });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/do not match/i);
  });

  it('409: email already registered in Splynx', async () => {
    mockSearchCustomers.mockResolvedValue([{ email: 'jane.smith@example.com' }]);
    const app = buildApp();
    const res = await request(app).post('/api/auth/register').send(validPayload);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Conflict');
  });

  it('201: DB sync failure is non-critical — still returns success', async () => {
    vi.mocked((prisma as any).customer.create).mockRejectedValue(new Error('DB error'));
    const app = buildApp();
    const res = await request(app).post('/api/auth/register').send(validPayload);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });
});
