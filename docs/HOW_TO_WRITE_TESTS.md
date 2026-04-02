# GoEmu — How to Write Tests

**Audience:** Developers adding new features or fixing bugs
**Framework:** Vitest (backend + frontend) · Supertest (HTTP) · React Testing Library (components)
**Last Updated:** March 27, 2026

---

## 1. Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        TEST PYRAMID                                 │
│                                                                     │
│                          ▲                                          │
│                         ╱ ╲   Integration Tests                    │
│                        ╱   ╲  (HTTP routes via Supertest)          │
│                       ╱─────╲                                       │
│                      ╱       ╲  Unit Tests                         │
│                     ╱  UNIT   ╲ (Services, Stores, Pure logic)     │
│                    ╱───────────╲                                    │
│                                                                     │
│  More tests at the bottom — faster, cheaper, no external deps      │
│  Fewer tests at the top — slower, test real HTTP behavior          │
└─────────────────────────────────────────────────────────────────────┘
```

| Type | Tests What | Speed | External Deps |
|---|---|---|---|
| **Unit** | Pure logic, services, stores | ~1ms each | None — all mocked |
| **Integration** | HTTP request → response cycle | ~20ms each | None — all mocked |

---

## 2. File Naming & Location

```
apps/backend/src/
└── __tests__/
    ├── setup.ts                         ← env vars, runs before every file
    ├── helpers/
    │   ├── prisma-mock.ts               ← reusable Prisma mock
    │   └── test-app.ts                  ← Express test app factory
    ├── unit/
    │   └── *.service.test.ts            ← one file per service
    └── integration/
        └── *.routes.test.ts             ← one file per route group

apps/frontend/src/
└── __tests__/
    ├── setup.ts                         ← jest-dom + localStorage stub
    └── stores/
        └── *.test.ts                    ← one file per store
```

**Naming rules:**
- Unit test file: `src/__tests__/unit/my-service.test.ts`
- Integration test file: `src/__tests__/integration/my.routes.test.ts`
- Frontend test file: `src/__tests__/stores/myStore.test.ts`

---

## 3. Test Anatomy (Every Test Uses This Structure)

```
┌──────────────────────────────────────────────────────────────┐
│  1. IMPORTS       — vitest helpers (describe, it, expect...) │
│  2. MOCKS         — vi.mock() all external dependencies      │
│  3. IMPORTS       — subject under test (AFTER mocks)         │
│  4. FIXTURES      — reusable test data objects               │
│  5. HELPERS       — reset functions, factory functions       │
│  6. TEST SUITES   — describe() blocks                        │
│     └── TESTS     — it() blocks with arrange/act/assert      │
└──────────────────────────────────────────────────────────────┘
```

---

## 4. Backend — Unit Tests

### 4.1 When to Write a Unit Test

Write a unit test when your code:
- Has **business logic** (calculations, validation, conditionals)
- Has **no HTTP layer** (a service or a utility function)
- Can run with **all dependencies mocked**

```
┌─────────────────────────────────────────────────────────┐
│                   UNIT TEST SCOPE                       │
│                                                         │
│  ┌────────────┐   calls   ┌──────────────────────────┐ │
│  │  Your Test │ ────────► │  Service / Pure Function  │ │
│  └────────────┘           └──────────┬───────────────┘ │
│                                      │ would call       │
│                           ┌──────────▼───────────────┐ │
│                           │  ✗ Prisma / Splynx / API │ │
│                           │  (REPLACED with vi.mock) │ │
│                           └──────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### 4.2 Step-by-Step: Write a Backend Unit Test

**Scenario:** You just wrote `invoiceService.ts` with a `calculateTotal()` method. Here is how to test it.

---

**Step 1 — Create the file**

```
apps/backend/src/__tests__/unit/invoice.service.test.ts
```

---

**Step 2 — Import test helpers and declare mocks FIRST**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';

// ── Step 2a: Mock ALL external dependencies ──────────────────────────────────
// Rule: vi.mock() must appear BEFORE any imports of the subject under test.
// The mock replaces the real module for every import in this file.

vi.mock('../../config/database.js', () => ({
  prisma: {
    invoice: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));
```

---

**Step 3 — Import the subject AFTER mocks**

```typescript
// ── Step 3: Import subject under test (must be AFTER vi.mock calls) ──────────
import { invoiceService } from '../../services/invoice.service.js';
import { prisma } from '../../config/database.js';
```

---

**Step 4 — Create fixture data (reusable test objects)**

```typescript
// ── Step 4: Fixtures — reusable sample data ───────────────────────────────────
const mockInvoice = (overrides = {}) => ({
  id: 'inv-uuid-1',
  customerId: 'cust-1',
  amount: 100.00,
  tax: 10.00,
  total: 110.00,
  status: 'PENDING',
  createdAt: new Date(),
  ...overrides,              // ← allows per-test customisation
});
```

---

**Step 5 — Write describe + it blocks**

```typescript
// ── Step 5: Test suites ────────────────────────────────────────────────────────

describe('calculateTotal', () => {

  // Reset mock state before every test so tests don't bleed into each other
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns subtotal + 10% GST', () => {
    //  ARRANGE — set up the inputs
    const items = [{ price: 50, quantity: 2 }];  // subtotal = 100

    //  ACT — call the thing being tested
    const result = invoiceService.calculateTotal(items);

    //  ASSERT — verify the output
    expect(result.subtotal).toBe(100);
    expect(result.tax).toBe(10);
    expect(result.total).toBe(110);
  });

  it('handles zero items', () => {
    const result = invoiceService.calculateTotal([]);
    expect(result.subtotal).toBe(0);
    expect(result.tax).toBe(0);
    expect(result.total).toBe(0);
  });

});

describe('createInvoice', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    // Tell the mock what to return for this group of tests
    vi.mocked((prisma as any).invoice.create).mockResolvedValue(mockInvoice());
  });

  it('calls prisma.invoice.create with correct data', async () => {
    await invoiceService.createInvoice('cust-1', [{ price: 50, quantity: 2 }]);

    expect(vi.mocked((prisma as any).invoice.create)).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          customerId: 'cust-1',
          total: 110,
        }),
      }),
    );
  });

  it('throws when prisma fails', async () => {
    vi.mocked((prisma as any).invoice.create).mockRejectedValue(new Error('DB down'));

    await expect(
      invoiceService.createInvoice('cust-1', [])
    ).rejects.toThrow('DB down');
  });

});
```

---

### 4.3 Mocking Cheat Sheet

```
┌────────────────────────────────────────────────────────────────────┐
│  WHAT YOU NEED                    HOW TO MOCK IT                   │
├────────────────────────────────────────────────────────────────────┤
│  Prisma database calls            vi.mock('../../config/database') │
│  Redis client                     vi.mock('../../config/redis')    │
│  Splynx API service               vi.mock('../../services/...')    │
│  Another service in same layer    vi.mock('../../services/...')    │
│  A return value (sync)            mockFn.mockReturnValue(value)    │
│  A return value (async)           mockFn.mockResolvedValue(value)  │
│  A thrown error (async)           mockFn.mockRejectedValue(err)    │
│  Inspect what was called          mockFn.mock.calls[0][0]          │
│  Assert called once               expect(fn).toHaveBeenCalledOnce()│
│  Assert called with args          expect(fn).toHaveBeenCalledWith()│
│  Assert NOT called                expect(fn).not.toHaveBeenCalled()│
│  Reset calls between tests        vi.clearAllMocks() in beforeEach │
└────────────────────────────────────────────────────────────────────┘
```

---

### 4.4 The Hoisting Rule (Important!)

`vi.mock()` is **hoisted** to the top of the file before any code runs.
This means a `const` declared before `vi.mock()` is **not yet initialized** when the factory runs.

```
❌ WRONG — causes "Cannot access before initialization" error

  const mockFn = vi.fn();           // ← declared here...
  vi.mock('../../my-service.js', () => ({
    myService: { method: mockFn }   // ← ...but vi.mock is hoisted ABOVE this line!
  }));
```

```
✅ CORRECT — use vi.hoisted() to initialize before hoisting

  const { mockFn } = vi.hoisted(() => ({
    mockFn: vi.fn(),                // ← this runs at the same time as vi.mock
  }));
  vi.mock('../../my-service.js', () => ({
    myService: { method: mockFn }   // ← safe to reference now
  }));
```

**Rule:** If a `vi.fn()` variable is referenced inside a `vi.mock()` factory → wrap it in `vi.hoisted()`.

---

### 4.5 Real Example from Codebase

From [order-workflow.service.test.ts](../apps/backend/src/__tests__/unit/order-workflow.service.test.ts):

```typescript
// 1. Mock prisma BEFORE importing the service
vi.mock('../../config/database.js', () => ({
  prisma: {
    orderStatusHistory: {
      create: vi.fn().mockResolvedValue({}),
    },
  },
}));

// 2. Import AFTER mock
import { orderWorkflowService } from '../../services/order-workflow.service.js';
import { prisma } from '../../config/database.js';

// 3. Test pure logic — no mocks needed for this
describe('validateTransition', () => {
  it('SUBMITTED → QUALIFYING is valid for NBN', () => {
    const { valid } = orderWorkflowService.validateTransition(
      ProductType.NBN,
      OrderStatus.SUBMITTED,
      OrderStatus.QUALIFYING,
    );
    expect(valid).toBe(true);
  });
});

// 4. Test DB-writing code — check mock was called correctly
describe('logStatusChange', () => {
  beforeEach(() => {
    vi.mocked((prisma as any).orderStatusHistory.create).mockReset();
    vi.mocked((prisma as any).orderStatusHistory.create).mockResolvedValue({});
  });

  it('writes history record to database', async () => {
    await orderWorkflowService.logStatusChange('order-1', null, OrderStatus.SUBMITTED);

    expect(
      vi.mocked((prisma as any).orderStatusHistory.create)
    ).toHaveBeenCalledWith({
      data: expect.objectContaining({ orderId: 'order-1', toStatus: 'SUBMITTED' }),
    });
  });
});
```

---

## 5. Backend — Integration Tests

### 5.1 When to Write an Integration Test

Write an integration test when your code:
- Has an **Express route** (`router.get`, `router.post`, etc.)
- Needs to verify **HTTP status codes** and **response body shape**
- Has **input validation** at the controller level
- Has **auth middleware** protecting a route

```
┌─────────────────────────────────────────────────────────────────────┐
│                   INTEGRATION TEST SCOPE                            │
│                                                                     │
│  ┌────────────┐  HTTP req  ┌──────────────────────────────────┐    │
│  │  supertest │ ─────────► │  Express Router                  │    │
│  │  (client)  │            │   └── Middleware (mocked)        │    │
│  └────────────┘            │   └── Controller                 │    │
│         ▲                  │        └── Service (mocked) ──►✗│    │
│         │                  └──────────────┬───────────────────┘    │
│         └── HTTP response ◄───────────────┘                        │
│                                                                     │
│  Tests the full request → response cycle.                          │
│  Services are mocked — no real DB or API calls.                    │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.2 Step-by-Step: Write a Backend Integration Test

**Scenario:** You just added `POST /api/invoices` and `GET /api/invoices/:id`. Here is how to test them.

---

**Step 1 — Create the file**

```
apps/backend/src/__tests__/integration/invoices.routes.test.ts
```

---

**Step 2 — Hoist mock functions and declare all mocks**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import session from 'express-session';

// ── Step 2a: Hoist mock functions ─────────────────────────────────────────────
// Required when the vi.fn() variable is referenced inside a vi.mock() factory.

const { mockCreateInvoice, mockGetInvoice } = vi.hoisted(() => ({
  mockCreateInvoice: vi.fn(),
  mockGetInvoice: vi.fn(),
}));

// ── Step 2b: Mock the service layer ───────────────────────────────────────────
vi.mock('../../services/invoice.service.js', () => ({
  invoiceService: {
    createInvoice: mockCreateInvoice,
    getInvoice: mockGetInvoice,
  },
}));

// ── Step 2c: Mock auth middleware ─────────────────────────────────────────────
// Injects a fake logged-in customer so protected routes pass auth checks.
vi.mock('../../middleware/auth.middleware.js', () => ({
  requireAuth: (_req: any, _res: any, next: any) => {
    _req.customer = { id: 1, login: 'testuser', goEmuCustomerId: 'cust-uuid-1' };
    _req.splynxAccessToken = 'fake-token';
    next();
  },
  optionalAuth: (_req: any, _res: any, next: any) => next(),
}));
```

---

**Step 3 — Import the router AFTER mocks**

```typescript
// ── Step 3: Import routes AFTER all vi.mock() calls ───────────────────────────
import invoiceRoutes from '../../routes/invoices.routes.js';
```

---

**Step 4 — Build a test Express app**

```typescript
// ── Step 4: Test app factory ──────────────────────────────────────────────────
// Creates a minimal Express app — no Redis, no Swagger, no listen().

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false },
  }));
  app.use('/api/invoices', invoiceRoutes);
  return app;
}
```

---

**Step 5 — Write describe + it blocks using supertest**

```typescript
// ── Step 5: Test suites ────────────────────────────────────────────────────────

describe('POST /api/invoices', () => {

  const validPayload = {
    items: [{ name: 'NBN Plan', price: 89.95, quantity: 1 }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateInvoice.mockResolvedValue({
      id: 'inv-1',
      total: 98.945,
      status: 'PENDING',
    });
  });

  it('201: creates invoice and returns it', async () => {
    const app = buildApp();

    const res = await request(app)        // ← supertest makes the HTTP call
      .post('/api/invoices')
      .send(validPayload);                // ← request body

    // Assert HTTP status
    expect(res.status).toBe(201);

    // Assert response body shape
    expect(res.body.success).toBe(true);
    expect(res.body.invoice.id).toBe('inv-1');

    // Assert the service was called with the right args
    expect(mockCreateInvoice).toHaveBeenCalledWith(
      'cust-uuid-1',
      validPayload.items,
    );
  });

  it('400: missing items array', async () => {
    const app = buildApp();

    const res = await request(app)
      .post('/api/invoices')
      .send({});                          // ← empty body

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('500: service throws unexpected error', async () => {
    mockCreateInvoice.mockRejectedValue(new Error('DB failure'));
    const app = buildApp();

    const res = await request(app)
      .post('/api/invoices')
      .send(validPayload);

    expect(res.status).toBe(500);
  });

});

describe('GET /api/invoices/:id', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetInvoice.mockResolvedValue({ id: 'inv-1', total: 98.945 });
  });

  it('200: returns invoice by id', async () => {
    const app = buildApp();
    const res = await request(app).get('/api/invoices/inv-1');

    expect(res.status).toBe(200);
    expect(res.body.invoice.id).toBe('inv-1');
  });

  it('404: invoice not found', async () => {
    mockGetInvoice.mockResolvedValue(null);
    const app = buildApp();

    const res = await request(app).get('/api/invoices/bad-id');
    expect(res.status).toBe(404);
  });

});
```

---

### 5.3 HTTP Status Code Guide

```
┌──────────┬──────────────────────────────────────────────────────┐
│  Status  │  When to expect it                                   │
├──────────┼──────────────────────────────────────────────────────┤
│  200 OK  │  Successful GET or action                            │
│  201     │  Successful POST (resource created)                  │
│  400     │  Validation error (missing field, wrong type)        │
│  401     │  Not authenticated (no session / bad token)          │
│  403     │  Authenticated but not authorised (wrong role)       │
│  404     │  Resource not found                                   │
│  409     │  Conflict (duplicate email, login clash)             │
│  500     │  Unexpected server error (DB down, service throws)   │
└──────────┴──────────────────────────────────────────────────────┘
```

**Always test at least these three cases for every endpoint:**
1. The happy path (200/201)
2. A validation failure (400)
3. Not found or service error (404/500)

---

### 5.4 Real Example from Codebase

From [auth.routes.test.ts](../apps/backend/src/__tests__/integration/auth.routes.test.ts):

```typescript
// Hoist so vi.mock factory can reference them
const { mockAuthenticateCustomer } = vi.hoisted(() => ({
  mockAuthenticateCustomer: vi.fn(),
}));

vi.mock('../../services/integrations/splynx-auth.service.js', () => ({
  splynxAuthService: {
    authenticateCustomer: mockAuthenticateCustomer,
    // ...other methods
  },
}));

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthenticateCustomer.mockResolvedValue({
      access_token: 'token-123',
      refresh_token: 'refresh-456',
      access_token_expiration: Math.floor(Date.now() / 1000) + 3600,
    });
  });

  it('200: returns customer on valid credentials', async () => {
    const res = await request(buildApp())
      .post('/api/auth/login')
      .send({ login: 'user', password: 'pass' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Tokens must NOT leak to the client
    expect(res.body).not.toHaveProperty('access_token');
  });

  it('401: wrong password', async () => {
    mockAuthenticateCustomer.mockRejectedValue(new Error('Invalid credentials'));

    const res = await request(buildApp())
      .post('/api/auth/login')
      .send({ login: 'user', password: 'wrong' });

    expect(res.status).toBe(401);
  });
});
```

---

## 6. Frontend — Unit Tests (Stores)

### 6.1 When to Write a Frontend Unit Test

Write a frontend unit test when your code:
- Is a **Zustand store** with actions and computed values
- Has **state machine logic** (loading → success → error)
- Has **computed values** (totals, counts, derived state)

```
┌──────────────────────────────────────────────────────────────┐
│                 FRONTEND UNIT TEST SCOPE                     │
│                                                              │
│  ┌────────────┐  action()  ┌──────────────────────────────┐ │
│  │  Your Test │ ─────────► │  Zustand Store               │ │
│  └────────────┘            │   └── state updated          │ │
│         ▲                  └──────────────┬───────────────┘ │
│         │                                 │ would call       │
│         └── assert new state             ┌▼──────────────┐  │
│                                          │  API function  │  │
│                                          │  (MOCKED ✗)    │  │
│                                          └───────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### 6.2 Step-by-Step: Write a Frontend Store Test

**Scenario:** You just wrote `notificationsStore.ts`. Here is how to test it.

---

**Step 1 — Create the file**

```
apps/frontend/src/__tests__/stores/notificationsStore.test.ts
```

---

**Step 2 — Hoist and mock API calls**

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act } from 'react';

// ── Step 2: Hoist + mock API calls ────────────────────────────────────────────
const { mockFetchNotifications, mockMarkAsRead } = vi.hoisted(() => ({
  mockFetchNotifications: vi.fn(),
  mockMarkAsRead: vi.fn(),
}));

vi.mock('../../api/notifications', () => ({
  fetchNotificationsApi: mockFetchNotifications,
  markAsReadApi: mockMarkAsRead,
}));

// ── Step 3: Import store AFTER mocks ──────────────────────────────────────────
import { useNotificationsStore } from '../../stores/notificationsStore';
```

---

**Step 3 — Define fixtures and a reset helper**

```typescript
// ── Fixtures ──────────────────────────────────────────────────────────────────
const SAMPLE_NOTIFICATION = {
  id: 'notif-1',
  message: 'Your order has been approved',
  read: false,
  createdAt: new Date().toISOString(),
};

// ── Reset helper ──────────────────────────────────────────────────────────────
// Always reset store to a known state before each test.
// Without this, state from one test leaks into the next.
function resetStore() {
  useNotificationsStore.setState({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    error: null,
  });
}
```

---

**Step 4 — Write the tests**

```typescript
// ── Tests ─────────────────────────────────────────────────────────────────────

describe('notificationsStore — initial state', () => {
  it('starts empty', () => {
    resetStore();
    const state = useNotificationsStore.getState();
    expect(state.notifications).toEqual([]);
    expect(state.unreadCount).toBe(0);
    expect(state.isLoading).toBe(false);
  });
});

describe('notificationsStore — fetchNotifications', () => {

  beforeEach(() => {
    resetStore();
    vi.clearAllMocks();
  });

  it('sets notifications on success', async () => {
    mockFetchNotifications.mockResolvedValue([SAMPLE_NOTIFICATION]);

    // Wrap async state changes in act()
    await act(async () => {
      await useNotificationsStore.getState().fetchNotifications();
    });

    const { notifications, unreadCount } = useNotificationsStore.getState();
    expect(notifications).toHaveLength(1);
    expect(unreadCount).toBe(1); // 1 unread notification
  });

  it('sets error on API failure', async () => {
    mockFetchNotifications.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await useNotificationsStore.getState().fetchNotifications();
    });

    expect(useNotificationsStore.getState().error).toBe('Network error');
    expect(useNotificationsStore.getState().notifications).toEqual([]);
  });

  it('goes through loading state', async () => {
    mockFetchNotifications.mockResolvedValue([]);

    const loadingStates: boolean[] = [];
    const unsub = useNotificationsStore.subscribe(
      (s) => loadingStates.push(s.isLoading)
    );

    await act(async () => {
      await useNotificationsStore.getState().fetchNotifications();
    });

    unsub();
    expect(loadingStates).toContain(true);   // was loading
    expect(loadingStates.at(-1)).toBe(false); // ended not loading
  });

});

describe('notificationsStore — markAsRead', () => {

  beforeEach(() => {
    resetStore();
    vi.clearAllMocks();
    useNotificationsStore.setState({ notifications: [SAMPLE_NOTIFICATION], unreadCount: 1 });
  });

  it('marks notification as read and decrements count', async () => {
    mockMarkAsRead.mockResolvedValue(undefined);

    await act(async () => {
      await useNotificationsStore.getState().markAsRead('notif-1');
    });

    const { notifications, unreadCount } = useNotificationsStore.getState();
    expect(notifications[0].read).toBe(true);
    expect(unreadCount).toBe(0);
  });

});
```

---

### 6.3 Key Rules for Store Tests

```
┌──────────────────────────────────────────────────────────────────┐
│  RULE 1 — Always reset store state in beforeEach                 │
│           useMyStore.setState({ ...initialState })               │
│           Without this: test B sees state left by test A         │
│                                                                  │
│  RULE 2 — Wrap async store actions in act()                      │
│           await act(async () => { await store.myAction(); })     │
│           Without this: React batching can cause false passes    │
│                                                                  │
│  RULE 3 — Subscribe before the action to track state changes     │
│           const states = []                                      │
│           const unsub = store.subscribe(s => states.push(s.x))  │
│           await act(async () => { ... })                         │
│           unsub()                                                │
│           expect(states).toContain('loading')                    │
│                                                                  │
│  RULE 4 — Use vi.hoisted() for mocks referenced in vi.mock()     │
│           See Section 4.4 above                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

### 6.4 Real Example from Codebase

From [cartStore.test.ts](../apps/frontend/src/__tests__/stores/cartStore.test.ts):

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { act } from 'react';
import { useCartStore } from '../../stores/cartStore';

// Fixture data
const item1 = { id: 'plan-nbn-1', name: 'NBN 100/20', price: 89.95, type: 'NBN' as const };

// Reset helper
function resetCart() {
  useCartStore.setState({ items: [], isOpen: false });
}

describe('cartStore — addItem', () => {
  beforeEach(resetCart);

  it('adds a new item with quantity 1', () => {
    act(() => { useCartStore.getState().addItem(item1); });

    const { items } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(1);
  });

  it('increments quantity when same item added twice', () => {
    act(() => {
      useCartStore.getState().addItem(item1);
      useCartStore.getState().addItem(item1);  // same id
    });

    expect(useCartStore.getState().items[0].quantity).toBe(2);
  });
});

describe('cartStore — getTotal', () => {
  beforeEach(resetCart);

  it('sums price × quantity across all items', () => {
    act(() => {
      useCartStore.getState().addItem(item1);  // 89.95
      useCartStore.getState().addItem(item1);  // qty → 2
    });

    expect(useCartStore.getState().getTotal()).toBeCloseTo(179.90, 2);
  });
});
```

---

## 7. Complete Workflow — From New Feature to Tests

```
┌─────────────────────────────────────────────────────────────────────┐
│          DECISION FLOW: What Test Should I Write?                   │
│                                                                     │
│  Did you add or change...                                           │
│                                                                     │
│  A service method / pure function?                                  │
│    └──► Write a UNIT test                                           │
│         File: src/__tests__/unit/my-service.test.ts                 │
│         Mock: all dependencies (Prisma, external APIs)              │
│                                                                     │
│  An Express route / controller?                                     │
│    └──► Write an INTEGRATION test                                   │
│         File: src/__tests__/integration/my.routes.test.ts           │
│         Mock: service layer + auth middleware                       │
│                                                                     │
│  A Zustand store action / computed value?                           │
│    └──► Write a FRONTEND UNIT test                                  │
│         File: src/__tests__/stores/myStore.test.ts                  │
│         Mock: API functions the store calls                         │
│                                                                     │
│  A UI component?                                                    │
│    └──► Write a component test (React Testing Library)             │
│         File: src/__tests__/components/MyComponent.test.tsx         │
│         Mock: stores, API, React Router                             │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 8. Common Assertions Reference

```typescript
// ── Equality ─────────────────────────────────────────────────────────────────
expect(value).toBe(42)                     // strict equality (===)
expect(value).toEqual({ a: 1 })            // deep equality (objects/arrays)
expect(value).toBeNull()
expect(value).toBeUndefined()
expect(value).toBeTruthy()
expect(value).toBeFalsy()

// ── Numbers ───────────────────────────────────────────────────────────────────
expect(total).toBeCloseTo(98.945, 2)       // float with 2 decimal precision
expect(count).toBeGreaterThan(0)
expect(count).toBeLessThanOrEqual(50)

// ── Strings ───────────────────────────────────────────────────────────────────
expect(orderNumber).toMatch(/^ORD-\d{8}-/)  // regex match
expect(message).toContain('invalid')

// ── Arrays ────────────────────────────────────────────────────────────────────
expect(items).toHaveLength(3)
expect(items).toContain('NBN')
expect(items).toEqual(expect.arrayContaining(['NBN', 'MOBILE']))

// ── Objects ───────────────────────────────────────────────────────────────────
expect(order).toHaveProperty('id')
expect(order).toMatchObject({ status: 'SUBMITTED', productType: 'NBN' })
expect(body).not.toHaveProperty('accessToken')  // security: token not exposed

// ── Async / Errors ────────────────────────────────────────────────────────────
await expect(promise).resolves.toBe('ok')
await expect(promise).rejects.toThrow('not found')
await expect(promise).rejects.toThrow(/Cannot transition/)  // regex

// ── Mock assertions ───────────────────────────────────────────────────────────
expect(mockFn).toHaveBeenCalled()
expect(mockFn).toHaveBeenCalledOnce()
expect(mockFn).not.toHaveBeenCalled()
expect(mockFn).toHaveBeenCalledWith('arg1', expect.objectContaining({ id: '1' }))
expect(mockFn).toHaveBeenCalledTimes(2)

// Check call arguments manually
const firstCallArgs = mockFn.mock.calls[0];     // arguments of 1st call
const lastCallArgs  = mockFn.mock.calls.at(-1); // arguments of last call
```

---

## 9. Troubleshooting

### Problem: `Cannot access 'mockX' before initialization`

```
CAUSE:  const mockX = vi.fn() is used inside a vi.mock() factory.
        vi.mock() is hoisted above all imports, so mockX doesn't exist yet.

FIX:    Use vi.hoisted() to create the mock function before the hoist.

  const { mockX } = vi.hoisted(() => ({ mockX: vi.fn() }));
  vi.mock('../../my-module.js', () => ({ myFn: mockX }));
```

---

### Problem: Test A passes, but Test B fails with unexpected data

```
CAUSE:  Mock state (call history or return values) leaks from Test A to Test B.

FIX:    Add vi.clearAllMocks() in beforeEach.

  beforeEach(() => {
    vi.clearAllMocks();
    mockFn.mockResolvedValue(defaultValue);  // re-set the return value
  });
```

---

### Problem: Zustand store has data from a previous test

```
CAUSE:  Zustand stores persist state between tests in the same file.

FIX:    Call setState with the initial values in beforeEach.

  beforeEach(() => {
    useMyStore.setState({ items: [], loading: false, error: null });
  });
```

---

### Problem: `Missing required environment variables`

```
CAUSE:  The test setup file hasn't run, or config/env.ts is imported
        before environment variables are set.

FIX:    Check apps/backend/src/__tests__/setup.ts exists and
        vitest.config.ts has:
          setupFiles: ['./src/__tests__/setup.ts']
```

---

### Problem: Supertest returns 401 on a protected route

```
CAUSE:  requireAuth middleware is blocking the request.
        The test app doesn't have a real session.

FIX:    Mock requireAuth to inject the customer directly.

  vi.mock('../../middleware/auth.middleware.js', () => ({
    requireAuth: (_req: any, _res: any, next: any) => {
      _req.customer = { goEmuCustomerId: 'cust-1', login: 'testuser' };
      _req.splynxAccessToken = 'fake-token';
      next();
    },
  }));
```

---

## 10. Quick Reference Card

```
┌──────────────────────────────────────────────────────────────────────┐
│                    TEST FILE SKELETON                                │
│                                                                      │
│  // 1. Vitest imports                                                │
│  import { describe, it, expect, beforeEach, vi } from 'vitest';     │
│                                                                      │
│  // 2. Hoist mock fns (only when referenced in vi.mock factory)      │
│  const { mockX } = vi.hoisted(() => ({ mockX: vi.fn() }));          │
│                                                                      │
│  // 3. Declare all mocks                                             │
│  vi.mock('../../path/to/dependency.js', () => ({ ... }));           │
│                                                                      │
│  // 4. Import subject AFTER mocks                                    │
│  import { myService } from '../../services/my.service.js';          │
│                                                                      │
│  // 5. Fixtures                                                      │
│  const mockData = (overrides = {}) => ({ id: '1', ...overrides });  │
│                                                                      │
│  // 6. Tests                                                         │
│  describe('myService — myMethod', () => {                           │
│    beforeEach(() => { vi.clearAllMocks(); });                        │
│                                                                      │
│    it('does the expected thing', async () => {                       │
│      // Arrange                                                      │
│      mockX.mockResolvedValue(mockData());                            │
│      // Act                                                          │
│      const result = await myService.myMethod('input');              │
│      // Assert                                                       │
│      expect(result.id).toBe('1');                                    │
│      expect(mockX).toHaveBeenCalledWith('input');                   │
│    });                                                               │
│  });                                                                 │
└──────────────────────────────────────────────────────────────────────┘
```

### Run Commands

```bash
# Run all tests
npm test

# Run one file
cd apps/backend
npx vitest run src/__tests__/unit/my-service.test.ts

# Run tests matching a name pattern
npx vitest run -t "calculateTotal"

# Watch mode (re-runs on save)
npm run test:watch

# With coverage
npm run test:coverage
```
