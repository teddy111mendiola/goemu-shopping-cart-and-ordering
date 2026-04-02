# GoEmu — Testing Guide

**Date:** March 27, 2026
**Test Suite:** 173 automated tests — 140 backend, 33 frontend
**Framework:** Vitest (backend + frontend), Supertest (HTTP integration)

---

## Quick Start

### Prerequisites

- Node.js ≥ 18 installed
- Run `npm install` from the monorepo root (if not already done)
- No database, Redis, or running server required — all external services are mocked

### Run Everything

```bash
# From monorepo root — runs backend then frontend
npm test
```

### Run Individually

```bash
# Backend only
npm run test:backend

# Frontend only
npm run test:frontend

# Watch mode (re-runs on file save) — from each workspace
cd apps/backend && npm run test:watch
cd apps/frontend && npm run test:watch

# With coverage report
npm run test:coverage
```

### Expected Output (passing)

```
> @goemu/backend@0.1.0 test
 Test Files  4 passed (4)
      Tests  140 passed (140)

> @goemu/frontend@0.1.0 test
 Test Files  2 passed (2)
      Tests  33 passed (33)
```

---

## Test Structure

```
apps/backend/src/__tests__/
│
├── setup.ts                          ← Sets env vars (no .env file needed)
│
├── helpers/
│   ├── prisma-mock.ts                ← Reusable Prisma mock factory
│   └── test-app.ts                   ← Express test app with MemoryStore session
│
├── unit/
│   ├── order-workflow.service.test.ts   ← 54 tests — pure business logic
│   └── order.service.test.ts            ← 27 tests — order CRUD + pricing
│
└── integration/
    ├── auth.routes.test.ts              ← 20 tests — HTTP auth endpoints
    └── orders.routes.test.ts            ← 39 tests — HTTP order endpoints

apps/frontend/src/__tests__/
│
├── setup.ts                             ← @testing-library/jest-dom + localStorage stub
│
└── stores/
    ├── authStore.test.ts                ← 13 tests — auth state machine
    └── cartStore.test.ts                ← 20 tests — cart logic
```

---

## What Each Test File Covers

### Backend Unit Tests

#### `order-workflow.service.test.ts` — 54 tests

Tests the pure business logic that enforces valid order status transitions.
No database. No external services. Runs in < 5ms.

| Group | What is tested |
|---|---|
| `getAllowedTransitions — NBN workflow` | Every status in the NBN path returns the correct allowed next statuses |
| `getAllowedTransitions — SIMPLE workflow` | MOBILE/CLOUDTALK/IT_SERVICES paths tested for all 3 product types |
| `validateTransition — NBN valid` | 13 valid NBN transitions return `{ valid: true }` |
| `validateTransition — NBN invalid` | 8 illegal NBN transitions return `{ valid: false }` with a clear reason message |
| `validateTransition — MOBILE` | Valid and invalid MOBILE transitions |
| `transitionStatus` | Success writes to DB; invalid throws before DB write; NBN/SIMPLE cross-contamination |
| `logStatusChange` | Correct Prisma call shape; handles null `fromStatus` (initial creation) |

**Key business rules verified:**
- Terminal states (COMPLETE, CANCELLED, FAILED) have no allowed transitions
- PROVISIONING is not in the NBN workflow
- ACTIVATED is not in the SIMPLE workflow
- EXCEPTION can only go to CANCELLED
- QUALIFIED → PENDING_ACTIVATION shortcut works (existing-infra path)

---

#### `order.service.test.ts` — 27 tests

Tests the Orders service with a mocked Prisma client.

| Group | What is tested |
|---|---|
| `createOrder — GST pricing` | 10% GST applied correctly; multi-item sums; quantity multiplier; order number format |
| `getOrders — pagination` | Page/pageSize defaults; min/max clamping (page≥1, pageSize 1–50); filter passthrough |
| `getOrderById` | Customer scope enforced (can't see another customer's order) |
| `updateOrderStatus` | Not-found throws; delegates to workflow service; DB updated after valid transition; DB NOT updated if workflow throws |
| `cancelOrder` | Terminal status guard (COMPLETE/CANCELLED/FAILED); customer scope; delegates to updateOrderStatus |

---

### Backend Integration Tests

These tests spin up a real Express app with all external services mocked. They test the full HTTP request → response cycle.

#### `auth.routes.test.ts` — 20 tests

| Group | Endpoint | What is tested |
|---|---|---|
| Login success | `POST /api/auth/login` | 200 + customer data returned; tokens NOT in response body |
| Login validation | `POST /api/auth/login` | 400 missing login; 400 missing password; 400 empty body |
| Login failures | `POST /api/auth/login` | 401 wrong credentials; 500 profile fetch fails; login succeeds if DB sync fails (non-critical) |
| Get current user | `GET /api/auth/me` | 401 unauthenticated; 200 returns customer profile when authenticated |
| Logout | `POST /api/auth/logout` | 200 success; 200 even if token revocation fails (best effort) |
| Register validation | `POST /api/auth/register` | 400 missing phone; 400 invalid email; 400 password < 8 chars; 400 no uppercase; 400 no number; 400 passwords mismatch |
| Register conflicts | `POST /api/auth/register` | 409 email already registered in Splynx |
| Register resilience | `POST /api/auth/register` | 201 even if DB sync fails (non-critical) |

---

#### `orders.routes.test.ts` — 39 tests

| Group | Endpoint | What is tested |
|---|---|---|
| List orders | `GET /api/orders` | 200 returns paginated data; status filter; productType filter; 400 invalid status; 400 invalid productType; 500 on service error |
| Get order | `GET /api/orders/:id` | 200 includes allowedTransitions array; 404 not found |
| Create order | `POST /api/orders` | 201 success; 400 missing productType; 400 invalid productType; 400 empty items; 400 missing item name; 400 negative price; 400 zero quantity; 400 fractional quantity; 500 on service error |
| Update status | `PATCH /api/orders/:id/status` | 200 updated order + allowedTransitions; 400 missing status; 400 invalid status value; 404 not found; 400 invalid transition |
| Cancel order | `DELETE /api/orders/:id` | 200 cancelled; 404 not found; 400 already terminal |

---

### Frontend Store Tests

#### `authStore.test.ts` — 13 tests

Tests the Zustand auth store in isolation (all API calls mocked).

| Group | What is tested |
|---|---|
| Initial state | customer=null, status='idle', error=null |
| Login success | status: idle → loading → authenticated; customer set; error cleared |
| Login failure | status: loading → unauthenticated; error message set; error re-thrown |
| Logout | customer cleared; status=unauthenticated; works even if API fails |
| checkAuth | Sets authenticated on success; unauthenticated on failure (e.g. no session) |
| clearError | Resets error to null |

---

#### `cartStore.test.ts` — 20 tests

Tests the Zustand cart store (with persist middleware) in isolation.

| Group | What is tested |
|---|---|
| Initial state | Empty items array, drawer closed |
| addItem | New item starts at qty 1; duplicate increments qty; different items are separate entries |
| removeItem | Removes by id; does nothing for missing id |
| updateQuantity | Sets quantity; removes item at qty≤0; ignores missing id |
| clearCart | Empties all items |
| getTotal | 0 for empty; price×qty; sums across items |
| getItemCount | Sum of all quantities across all items |
| openCart / closeCart | Toggles isOpen |

---

## Running a Single Test File

```bash
# Run just one file
cd apps/backend
npx vitest run src/__tests__/unit/order-workflow.service.test.ts

# Run just one test by name pattern
npx vitest run -t "SUBMITTED → QUALIFYING"

# Run all integration tests
npx vitest run src/__tests__/integration/
```

---

## Coverage Report

```bash
# Generate HTML coverage report
cd apps/backend && npm run test:coverage
cd apps/frontend && npm run test:coverage
```

Coverage thresholds:
- **Backend:** 70% lines, 70% functions
- **Frontend:** 60% lines, 60% functions

The report opens at `coverage/index.html` in each workspace.

---

## Understanding Test Output

### A passing run looks like:

```
 RUN  v4.1.2

 ✓ src/__tests__/unit/order-workflow.service.test.ts  (54 tests)
 ✓ src/__tests__/unit/order.service.test.ts           (27 tests)
 ✓ src/__tests__/integration/auth.routes.test.ts      (20 tests)
 ✓ src/__tests__/integration/orders.routes.test.ts    (39 tests)

 Test Files  4 passed (4)
      Tests  140 passed (140)
   Duration  ~1.5s
```

### A failing test looks like:

```
 FAIL  src/__tests__/unit/order.service.test.ts
   × createOrder — GST pricing > calculates 10% GST correctly

AssertionError: expected 100 to be 89.95
  Expected: 89.95
  Received: 100
```

The failure shows:
1. Which file and test group failed
2. Which assertion failed and on which line
3. Expected vs actual values

---

## Mocking Strategy

All external dependencies are mocked — tests run fully offline:

| Dependency | How it is mocked |
|---|---|
| Prisma (database) | `vi.mock('../../config/database.js')` — returns stub functions |
| Redis | `vi.mock('../../config/redis.js')` — returns stub client |
| Splynx Auth API | `vi.mock('splynx-auth.service.js')` — returns fake tokens/profiles |
| Splynx Customer API | `vi.mock('splynx-customer.service.js')` — returns fake customer data |
| Splynx Ticket API | `vi.mock('splynx-ticket.service.js')` — fire-and-forget stub |
| Session middleware | Replaced with in-memory MemoryStore (no Redis needed) |
| `requireAuth` middleware | Mocked to pass through; controller's own auth checks still tested |
| Frontend API calls | `vi.mock('../../api/auth')` — resolves/rejects per test |

---

## Adding New Tests

### For a new backend service

1. Create `src/__tests__/unit/my-service.test.ts`
2. Mock dependencies at the top:
   ```ts
   vi.mock('../../config/database.js', () => ({ prisma: { ... } }));
   ```
3. Import the service after mocks
4. Follow the `describe → beforeEach → it` pattern

### For a new API endpoint

1. Create `src/__tests__/integration/my.routes.test.ts`
2. Use `vi.hoisted()` for mock functions referenced in `vi.mock()` factories:
   ```ts
   const { mockFn } = vi.hoisted(() => ({ mockFn: vi.fn() }));
   vi.mock('../../services/my.service.js', () => ({ myService: { method: mockFn } }));
   ```
3. Build the test app:
   ```ts
   function buildApp() {
     const app = express();
     app.use(express.json());
     app.use(session({ secret: 'test', resave: false, saveUninitialized: false, cookie: { secure: false } }));
     app.use('/api/my-route', myRoutes);
     return app;
   }
   ```
4. Use `request(buildApp()).get('/api/my-route')` for each test

### For a new frontend store

1. Create `src/__tests__/stores/myStore.test.ts`
2. Mock API calls with `vi.hoisted()` + `vi.mock()`
3. Reset store state in `beforeEach`:
   ```ts
   useMyStore.setState({ /* initial state */ });
   ```
4. Wrap state mutations in `act()`:
   ```ts
   await act(async () => { await useMyStore.getState().myAction(); });
   ```

---

## Troubleshooting

### `Cannot access 'mockX' before initialization`

**Cause:** A `const mockX = vi.fn()` is referenced inside a `vi.mock()` factory. Since `vi.mock()` is hoisted to the top of the file, the `const` hasn't been initialized yet.

**Fix:** Use `vi.hoisted()`:
```ts
const { mockX } = vi.hoisted(() => ({ mockX: vi.fn() }));
vi.mock('../../my-module.js', () => ({ myFn: mockX }));
```

---

### Tests pass in isolation but fail together

**Cause:** Mock state leaking between tests.

**Fix:** Add `vi.clearAllMocks()` in `beforeEach`:
```ts
beforeEach(() => {
  vi.clearAllMocks();
  myMock.mockResolvedValue(defaultValue);
});
```

---

### `Missing required environment variables`

**Cause:** The test setup file hasn't run, or `NODE_ENV` isn't set to `test`.

**Fix:** Ensure `vitest.config.ts` lists `setupFiles: ['./src/__tests__/setup.ts']` and that the setup file is present.

---

### Module not found with `.js` extension

**Cause:** The backend uses Node ESM which requires `.js` extensions. Vitest handles this, but only if the module exists.

**Fix:** Check the import path is correct. Vitest resolves `.js` → `.ts` automatically for source files.

---

## Test Commands Reference

| Command | Description |
|---|---|
| `npm test` | Run all tests (backend + frontend) from root |
| `npm run test:backend` | Backend tests only |
| `npm run test:frontend` | Frontend tests only |
| `npm run test:coverage` | Full suite with coverage report |
| `cd apps/backend && npm run test:watch` | Watch mode — re-runs on save |
| `npx vitest run -t "pattern"` | Run tests matching a name pattern |
| `npx vitest run path/to/file.test.ts` | Run a single test file |
