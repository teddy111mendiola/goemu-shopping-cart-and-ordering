# GoEmu — New Developer Guide

> **EmuTel's telecoms service platform** — NBN broadband orders, Splynx customer management, and product tariffs.
>
> This guide walks you through setting up a local development environment from scratch, understanding the architecture, and debugging common issues.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Architecture Overview](#2-architecture-overview)
3. [Project Structure](#3-project-structure)
4. [Local Setup — Step by Step](#4-local-setup--step-by-step)
5. [Environment Variables](#5-environment-variables)
6. [Running the Project](#6-running-the-project)
7. [Database Management](#7-database-management)
8. [API Reference & Swagger](#8-api-reference--swagger)
9. [Debugging Guide](#9-debugging-guide)
10. [Key Patterns & Conventions](#10-key-patterns--conventions)
11. [External Integrations](#11-external-integrations)
12. [Common Errors & Fixes](#12-common-errors--fixes)

---

## 1. Prerequisites

Install the following tools before starting. Each must be available on your `PATH`.

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | `>= 18.0.0` | https://nodejs.org |
| **npm** | `>= 9.0.0` | bundled with Node |
| **Docker Desktop** | Latest | https://docker.com/products/docker-desktop |
| **Git** | Latest | https://git-scm.com |
| **Redis** | via Docker | (covered in setup below) |

### Verify your environment

```bash
node --version     # Should print v18.x.x or higher
npm --version      # Should print 9.x.x or higher
docker --version   # Should print Docker version 24.x or higher
git --version      # Should print git version 2.x.x
```

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          GoEmu Monorepo                             │
│                                                                     │
│   ┌──────────────────┐          ┌──────────────────────────────┐   │
│   │   Frontend        │  HTTP    │         Backend               │   │
│   │  React 18 + Vite  │◄────────►  Express + TypeScript         │   │
│   │  localhost:3000   │          │  localhost:3002               │   │
│   └──────────────────┘          └──────────┬─────────────────┘   │
│                                             │                       │
│                            ┌────────────────┼────────────────┐     │
│                            │                │                │     │
│                    ┌───────▼──────┐  ┌──────▼─────┐  ┌──────▼──┐  │
│                    │  PostgreSQL  │  │   Redis     │  │ Splynx  │  │
│                    │  (Docker)    │  │  Sessions   │  │  CRM    │  │
│                    │  port 5432   │  │  port 6379  │  │ (cloud) │  │
│                    └──────────────┘  └─────────────┘  └─────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### Key Design Principles

- **Splynx is the source of truth** for customers and tariffs — GoEmu mirrors only what it needs locally.
- **Tokens never reach the client** — Splynx auth tokens live in a server-side Redis session. The client receives only an httpOnly cookie (`goemu.sid`).
- **DB sync is non-critical** — if a local DB write fails after a Splynx operation, log a warning and continue.

---

## 3. Project Structure

```
goemu/
├── apps/
│   ├── backend/                  ← Express API (port 3002)
│   │   └── src/
│   │       ├── config/           ← env, database, redis, swagger
│   │       ├── controllers/      ← HTTP request handlers
│   │       ├── middleware/       ← auth guards, session helpers
│   │       ├── routes/           ← Express routers + Swagger JSDoc
│   │       ├── services/         ← Business logic
│   │       │   └── integrations/ ← Splynx, Leaptel, Stripe clients
│   │       └── server.ts         ← Entry point
│   │
│   └── frontend/                 ← React 18 + Vite (port 3000)
│       └── src/
│           ├── api/              ← API client functions
│           ├── components/       ← Reusable UI components
│           ├── pages/            ← Route-level page components
│           ├── stores/           ← Zustand state (auth, cart, industry)
│           └── App.tsx           ← Router setup
│
├── packages/
│   ├── shared-types/             ← TypeScript interfaces used by both apps
│   └── shared-utils/             ← Utility functions used by both apps
│
├── prisma/
│   ├── schema.prisma             ← Database schema
│   ├── migrations/               ← Auto-generated migration files
│   └── seed.ts                   ← Dev seed data
│
├── scripts/                      ← DB management helper scripts
│   ├── db-start.bat / .sh        ← Start Postgres in Docker
│   ├── db-stop.bat / .sh         ← Stop Postgres
│   ├── db-reset.bat / .sh        ← Wipe and recreate DB
│   └── webhook-send-test.js      ← Send test Stripe webhook events
│
├── docs/                         ← Documentation
├── .env                          ← Your local secrets (never commit)
├── .env.example                  ← Template — copy this to .env
└── package.json                  ← Root workspace
```

---

## 4. Local Setup — Step by Step

### Step 1 — Clone the repository

```bash
git clone <repository-url>
cd goemu
```

### Step 2 — Install dependencies

Run this from the **project root**. npm workspaces will install packages for all apps and packages at once.

```bash
npm install
```

Expected output:
```
added 1842 packages in 45s

21 packages are looking for funding
  run `npm fund` for details
```

### Step 3 — Set up environment variables

```bash
cp .env.example .env
```

Then open `.env` and fill in the values. See [Section 5](#5-environment-variables) for what each variable does.

> **Minimum required to run locally:** `DATABASE_URL`, `SESSION_SECRET`, `REDIS_URL`, `NODE_ENV`, `PORT`

### Step 4 — Start Docker Desktop

Open Docker Desktop and wait for it to show as **running** (green icon in the system tray).

### Step 5 — Start PostgreSQL

**Windows:**
```cmd
scripts\db-start.bat
```

**Mac/Linux:**
```bash
bash scripts/db-start.sh
```

This creates a container named `goemu-postgres` running PostgreSQL 15 on port `5432`.

Verify the container is running:
```bash
docker ps
```

You should see:
```
CONTAINER ID   IMAGE              PORTS                    NAMES
abc123def456   postgres:15-alpine 0.0.0.0:5432->5432/tcp   goemu-postgres
```

### Step 6 — Start Redis

Redis is needed for session storage. Start it in Docker:

```bash
docker run --name goemu-redis -p 6379:6379 -d redis:7-alpine
```

Verify Redis is running:
```bash
docker exec goemu-redis redis-cli ping
# Should respond: PONG
```

### Step 7 — Run database migrations

Apply the Prisma schema to create all tables:

```bash
npx prisma migrate dev
```

Expected output:
```
Applying migration `20260224000000_initial_schema`
Applying migration `20260310003904_add_customer_splynx_status`

Your database is now in sync with your schema.
```

### Step 8 — Generate the Prisma Client

```bash
npx prisma generate
```

This generates the typed database client from your schema.

### Step 9 — Seed the database

```bash
npm run db:seed
```

This populates the database with development data (sample plans, test orders, etc.).

### Step 10 — Build shared packages

The backend and frontend depend on `shared-types` and `shared-utils`. Build them first:

```bash
npm run build -w packages/shared-types
npm run build -w packages/shared-utils
```

### Step 11 — Start the development servers

Start everything at once:

```bash
npm run dev:all
```

This runs three processes concurrently:
- **backend** — Express API on `http://localhost:3002`
- **frontend** — Vite dev server on `http://localhost:3000`
- **prisma** — Prisma Studio DB viewer on `http://localhost:5555`

Or start individually:
```bash
npm run dev:backend    # Backend only
npm run dev:frontend   # Frontend only
npm run dev:prisma     # Prisma Studio only
```

### Verify everything is working

| Service | URL | Expected |
|---------|-----|----------|
| Frontend | http://localhost:3000 | EmuTel homepage |
| Backend health | http://localhost:3002/api/health | `{ "status": "ok" }` |
| Swagger docs | http://localhost:3002/api-docs | Swagger UI |
| Prisma Studio | http://localhost:5555 | DB table browser |

---

## 5. Environment Variables

Copy `.env.example` to `.env`. The table below describes every variable:

### Required — Backend

| Variable | Example | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `postgresql://postgres:goemu_dev_password@localhost:5432/goemu_shopping` | PostgreSQL connection string |
| `NODE_ENV` | `development` | Controls logging and error detail |
| `PORT` | `3002` | Backend server port |
| `SESSION_SECRET` | `any-long-random-string` | Signs the session cookie — generate with `openssl rand -hex 64` |
| `REDIS_URL` | `redis://localhost:6379` | Redis for server-side session storage |

### Required — Frontend

| Variable | Example | Purpose |
|----------|---------|---------|
| `VITE_API_URL` | `http://localhost:3002` | Backend API base URL (must start with `VITE_`) |

### Optional — Third-party services

| Variable | Purpose |
|----------|---------|
| `SPLYNX_API_URL` | Splynx base URL (e.g. `https://demo.splynx.com/api/2.0`) |
| `SPLYNX_API_KEY` | Splynx Basic Auth key |
| `SPLYNX_API_SECRET` | Splynx Basic Auth secret |
| `LEAPTEL_API_BASE` | Leaptel NBN wholesale API URL |
| `LEAPTEL_USER` | Leaptel username |
| `LEAPTEL_PASS` | Leaptel password |
| `STRIPE_SECRET_KEY` | Stripe secret key (backend only, never expose) |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (safe for frontend) |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature secret (`whsec_...`) |
| `SMTP_HOST` | Email server host |
| `SMTP_PORT` | Email server port |
| `SMTP_USER` | Email username |
| `SMTP_PASS` | Email password |
| `SMTP_FROM` | Sender address |
| `CORS_ORIGIN` | Allowed frontend origin (defaults to `http://localhost:3000`) |

> **Security rule:** Never put secrets in variables that start with `VITE_` — those are bundled into the browser and are publicly visible.

---

## 6. Running the Project

### Dev commands cheat sheet

```bash
npm run dev:all        # Start everything (backend + frontend + Prisma Studio)
npm run dev:backend    # Backend only
npm run dev:frontend   # Frontend only
npm run dev:prisma     # Prisma Studio only

npm run build          # Build all packages for production
npm run lint           # Run ESLint across the monorepo
npm run format         # Format code with Prettier
npm run db:seed        # Re-seed the database
```

### Port reference

| Port | Service |
|------|---------|
| `3000` | Frontend (Vite) |
| `3002` | Backend (Express) |
| `5432` | PostgreSQL |
| `5555` | Prisma Studio |
| `6379` | Redis |

---

## 7. Database Management

### Prisma Studio (recommended for browsing data)

```bash
npm run dev:prisma
# Opens http://localhost:5555
```

Prisma Studio gives you a visual table browser to inspect and edit rows.

### Direct PostgreSQL shell

```bash
docker exec -it goemu-postgres psql -U postgres -d goemu_shopping
```

Useful commands inside `psql`:
```sql
\dt                          -- list all tables
\d "Order"                   -- describe the Order table
SELECT * FROM "Customer";    -- query data
\q                           -- quit
```

### Migrations workflow

When you change `prisma/schema.prisma`:

```bash
# 1. Create and apply a migration
npx prisma migrate dev --name describe_your_change

# 2. Regenerate the Prisma Client
npx prisma generate

# 3. Restart the backend (tsx watch handles this automatically)
```

### Reset the database (start fresh)

**Warning: this deletes all data.**

```bash
# Windows
scripts\db-reset.bat
scripts\db-start.bat

# Mac/Linux
bash scripts/db-reset.sh
bash scripts/db-start.sh

# Re-apply migrations and seed
npx prisma migrate dev
npm run db:seed
```

### Docker database scripts reference

```bash
docker ps                                              # Check running containers
docker start goemu-postgres                            # Start stopped container
docker stop goemu-postgres                             # Stop container (data preserved)
docker rm goemu-postgres                               # Remove container (data deleted)
docker logs -f goemu-postgres                          # Follow container logs
docker inspect goemu-postgres                          # Full container info
```

---

## 8. API Reference & Swagger

The backend auto-generates Swagger documentation from JSDoc comments in the route files.

### Swagger UI

```
http://localhost:3002/api-docs
```

All endpoints are documented here. You can execute test requests directly from the browser.

### Swagger JSON spec

```
http://localhost:3002/api-docs.json
```

### API base URL

```
http://localhost:3002/api
```

### Main endpoint groups

| Prefix | Controller | Purpose |
|--------|-----------|---------|
| `/api/auth` | auth.controller.ts | Login, logout, register |
| `/api/profile` | profile.controller.ts | Customer profile (GET + PATCH) |
| `/api/products` | products.controller.ts | Tariffs from Splynx |
| `/api/orders` | order.controller.ts | Create + manage orders |
| `/api/signup` | signup.controller.ts | 4-step signup wizard |
| `/api/payments` | payments.controller.ts | Stripe payment intents |
| `/api/nbn` | leaptel.controller.ts | NBN address qualification + orders |
| `/api/admin/*` | admin controllers | Admin panel endpoints |
| `/api/webhooks/stripe` | webhooks.controller.ts | Stripe webhook receiver |

---

## 9. Debugging Guide

### VS Code — Debug configuration

Create `.vscode/launch.json` if it doesn't exist:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Backend",
      "type": "node",
      "request": "launch",
      "runtimeExecutable": "npx",
      "runtimeArgs": ["tsx", "src/server.ts"],
      "cwd": "${workspaceFolder}/apps/backend",
      "envFile": "${workspaceFolder}/.env",
      "sourceMaps": true,
      "console": "integratedTerminal"
    }
  ]
}
```

Then press `F5` to start the backend with full breakpoint support.

### Reading console logs

The project uses a consistent logging format — every log message has a module prefix and emoji:

```
[Auth Controller] ✅ User logged in: customer@example.com
[Splynx Auth] ❌ Authentication failed: 401 Unauthorized
[Auth Controller] ⚠️  DB sync failed, continuing
[Products Controller] ✅ Fetched products: 12
```

Use these prefixes to filter terminal output when debugging specific areas:
```bash
# Example: filter backend output for Splynx-related logs only
npm run dev:backend 2>&1 | grep "\[Splynx"
```

### Debugging the backend

**Check if the server started correctly:**
```bash
curl http://localhost:3002/api/health
# Expected: {"status":"ok","timestamp":"..."}
```

**Inspect active sessions (Redis):**
```bash
docker exec goemu-redis redis-cli KEYS "sess:*"
docker exec goemu-redis redis-cli GET "sess:<session-id>"
```

**Check backend environment loaded correctly:**

The backend validates all env variables at startup in `apps/backend/src/config/env.ts`. If a required variable is missing, the server exits with an error message naming the missing variable.

**Add a temporary debug breakpoint:**
```typescript
// In any controller or service:
console.log('[DEBUG] Variable value:', JSON.stringify(someVar, null, 2));
```

### Debugging the frontend

**Open browser DevTools (F12):**
- **Console tab** — JS errors and console logs
- **Network tab** — See API calls, headers, responses
- **Application tab → Cookies** — Inspect the `goemu.sid` session cookie

**Check Zustand store state at runtime:**

In the browser console:
```javascript
// Access the auth store
window.__zustand_stores__  // Not available by default, but you can add:
```

Alternatively, install the [Zustand DevTools](https://github.com/beekai-oss/react-zorm) browser extension, or add this to a component temporarily:
```typescript
import { useAuthStore } from '../stores/authStore';
const state = useAuthStore.getState();
console.log('Auth state:', state);
```

**CORS errors in the browser:**

If you see `Access-Control-Allow-Origin` errors, check that `CORS_ORIGIN` in `.env` matches your frontend origin exactly (no trailing slash).

### Debugging the database

**Open Prisma Studio:**
```bash
npm run dev:prisma
# Visit http://localhost:5555
```

**Run raw SQL queries:**
```bash
docker exec -it goemu-postgres psql -U postgres -d goemu_shopping -c "SELECT * FROM \"Order\" LIMIT 10;"
```

**Check migration status:**
```bash
npx prisma migrate status
```

**Reset and reseed if data is corrupted:**
```bash
npx prisma migrate reset   # Drops + recreates all tables and reruns seed
```

### Debugging Stripe webhooks locally

Stripe cannot send webhooks to `localhost`. Use the Stripe CLI to forward them:

```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe login
stripe listen --forward-to localhost:3002/api/webhooks/stripe
```

The CLI will print a webhook signing secret — put it in `STRIPE_WEBHOOK_SECRET` in `.env`.

Alternatively, use the test script in the repo:
```bash
node scripts/webhook-send-test.js
```

### Debugging Splynx API calls

All Splynx calls go through the services in `apps/backend/src/services/integrations/`. Add temporary logging to trace a request:

```typescript
// In splynx-customer.service.ts, add before/after an API call:
console.log('[Splynx DEBUG] Request payload:', JSON.stringify(payload, null, 2));
const response = await this.client.get(`/admin/customers/customer/${id}`);
console.log('[Splynx DEBUG] Response status:', response.status);
console.log('[Splynx DEBUG] Response data:', JSON.stringify(response.data, null, 2));
```

**Known Splynx behaviour:**
- `PUT /admin/customers/customer/{id}` returns `null` on success — always re-fetch with `GET` after a PUT.
- `available_for_new` can be either `"1"` (string) or `1` (number) — use `==` not `===`.
- `password` is returned in GET responses but must NOT be sent back in PUT requests.

---

## 10. Key Patterns & Conventions

### Import paths — always use `.js` extensions

```typescript
// ✅ Correct — required for Node.js ESM resolution
import { splynxTariffsService } from '../services/integrations/splynx-tariffs.service.js';

// ❌ Wrong — will cause "Cannot find module" errors at runtime
import { splynxTariffsService } from '../services/integrations/splynx-tariffs.service';
```

### Response format — always consistent

```typescript
// Success
res.status(200).json({ success: true, data: results, count: results.length });
res.status(201).json({ success: true, message: 'Created', customer: result });

// Error
res.status(400).json({ error: 'Validation Error', message: 'login is required' });
res.status(404).json({ success: false, error: 'Not found' });
res.status(500).json({ error: 'Failed to fetch products', message: error.message });
```

### Service pattern — class + singleton export

```typescript
class SplynxTariffsService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({ baseURL: env.splynxApiUrl });
  }

  async getInternetTariffs(): Promise<InternetPlan[]> { ... }
}

// Singleton — always export as an instance, not the class
export const splynxTariffsService = new SplynxTariffsService();
```

### Environment variables — never access `process.env` directly

```typescript
// ✅ Correct — go through the validated config
import { env } from '../config/env.js';
const url = env.splynxApiUrl;

// ❌ Wrong — bypasses validation
const url = process.env.SPLYNX_API_URL;
```

### Retry interceptor — use `_retryCount`, not `_retry`

```typescript
// ✅ Correct pattern
config._retryCount = config._retryCount ?? 0;
if (config._retryCount >= MAX_RETRIES) return Promise.reject(error);
config._retryCount++;

// ❌ This is a known bug pattern — do not use
config._retry = true;
```

### Order workflow — state machine rules

```
NBN:    SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED →
        APPOINTMENT_SCHEDULED → TECH_VISIT_COMPLETE → PENDING_ACTIVATION →
        ACTIVATED → COMPLETE

SIMPLE: SUBMITTED → PROVISIONING → COMPLETE

Any active stage → EXCEPTION → CANCELLED
```

- `PROVISIONING` only exists in the SIMPLE workflow (MOBILE, CLOUDTALK, IT_SERVICES)
- `ACTIVATED` only exists in the NBN workflow
- `FAILED` = unrecoverable; `EXCEPTION` = recoverable (staff intervention)

---

## 11. External Integrations

### Splynx CRM

Splynx manages all customer accounts and tariffs. The backend communicates with Splynx using Basic Auth (API key + secret).

**Auth flow:**
1. Customer logs in via `POST /api/auth/login`
2. Backend calls Splynx `POST /admin/auth/tokens`
3. Tokens are stored **server-side** in Redis
4. Client receives only the session cookie `goemu.sid`

**Relevant files:**
- [splynx-auth.service.ts](apps/backend/src/services/integrations/splynx-auth.service.ts)
- [splynx-customer.service.ts](apps/backend/src/services/integrations/splynx-customer.service.ts)
- [splynx-tariffs.service.ts](apps/backend/src/services/integrations/splynx-tariffs.service.ts)
- [splynx-services.service.ts](apps/backend/src/services/integrations/splynx-services.service.ts)

### Leaptel (NBN wholesale)

Used for NBN address qualification and placing NBN orders.

**Relevant file:** [leaptel.controller.ts](apps/backend/src/controllers/leaptel.controller.ts)

### Stripe (Payments)

- **Signup flow:** Frontend creates a `PaymentMethod`, sends `paymentMethodId` to `POST /api/signup`. Server creates a Stripe Customer after Splynx validation succeeds.
- **Charge flow:** `POST /api/payments/create-intent` → frontend confirms with `stripe.confirmCardPayment()` → webhook `payment_intent.succeeded` updates the order.
- **Webhooks:** Registered in `server.ts` with `express.raw()` BEFORE `express.json()` — critical for Stripe signature verification.

**Relevant files:**
- [stripe.service.ts](apps/backend/src/services/stripe.service.ts)
- [payments.controller.ts](apps/backend/src/controllers/payments.controller.ts)
- [webhooks.controller.ts](apps/backend/src/controllers/webhooks.controller.ts)

---

## 12. Common Errors & Fixes

### `Cannot find module '...' — did you forget .js extension?`

**Cause:** Node.js ESM requires explicit `.js` extensions in imports.

**Fix:** Add `.js` to every relative import:
```typescript
import { foo } from './foo.js';   // ✅
import { foo } from './foo';       // ❌
```

### `connect ECONNREFUSED 127.0.0.1:5432`

**Cause:** PostgreSQL container is not running.

**Fix:**
```bash
docker start goemu-postgres
# Or run the start script:
scripts\db-start.bat
```

### `connect ECONNREFUSED 127.0.0.1:6379`

**Cause:** Redis container is not running.

**Fix:**
```bash
docker start goemu-redis
# Or create it fresh:
docker run --name goemu-redis -p 6379:6379 -d redis:7-alpine
```

### `Environment variable ... is required`

**Cause:** A required variable is missing from `.env`.

**Fix:** Check `.env.example` for the variable name and add it to `.env`.

### `PrismaClientInitializationError: Can't reach database server`

**Cause:** `DATABASE_URL` is wrong, or PostgreSQL isn't running.

**Fix:**
1. Verify PostgreSQL is running: `docker ps | grep goemu-postgres`
2. Verify the `DATABASE_URL` in `.env` matches the container settings (user: `postgres`, password: `goemu_dev_password`, db: `goemu_shopping`, port: `5432`)

### `The table ... does not exist in the current database`

**Cause:** Migrations have not been applied.

**Fix:**
```bash
npx prisma migrate dev
```

### `Splynx API returns null on customer update`

**Cause:** This is expected Splynx behavior for PUT requests.

**Fix:** Always re-fetch with GET after a PUT:
```typescript
await this.client.put(`/admin/customers/customer/${id}`, payload);
const updated = await this.client.get(`/admin/customers/customer/${id}`);
return updated.data;
```

### `No 'Access-Control-Allow-Origin' header`

**Cause:** `CORS_ORIGIN` in `.env` doesn't match the origin making the request.

**Fix:** Set `CORS_ORIGIN=http://localhost:3000` in `.env`. Ensure there's no trailing slash.

### `Stripe webhook signature verification failed`

**Cause:** The raw body was consumed by `express.json()` before reaching the webhook handler.

**Explanation:** In `server.ts`, the Stripe webhook route uses `express.raw()` and must be registered **before** `express.json()`. Do not move the webhook route or add it to `routes/index.ts`.

**Fix:** If you accidentally moved it, restore the order in `server.ts`:
```typescript
// Stripe webhooks FIRST — must receive raw body
app.use('/api/webhooks', express.raw({ type: 'application/json' }), webhookRoutes);

// JSON parser AFTER
app.use(express.json());
app.use('/api', routes);
```

### `Port 3000 / 3002 already in use`

**Fix:**
```bash
# Find what's using the port
netstat -ano | findstr :3000    # Windows
lsof -i :3000                  # Mac/Linux

# Kill the process
taskkill /PID <pid> /F          # Windows
kill -9 <pid>                  # Mac/Linux
```

### `tsx: command not found`

**Cause:** `tsx` is not installed globally, or `node_modules` hasn't been installed.

**Fix:**
```bash
npm install               # Install all workspace dependencies
# tsx is available via npx automatically after this
```

---

## Quick Reference Card

```
┌─────────────────────────────────────────────────────────┐
│  FIRST TIME SETUP                                       │
│  1. npm install                                         │
│  2. cp .env.example .env  (fill in values)             │
│  3. scripts\db-start.bat                               │
│  4. docker run --name goemu-redis -p 6379:6379 -d \    │
│         redis:7-alpine                                  │
│  5. npx prisma migrate dev                              │
│  6. npx prisma generate                                 │
│  7. npm run db:seed                                     │
│  8. npm run dev:all                                     │
├─────────────────────────────────────────────────────────┤
│  DAILY WORKFLOW                                         │
│  npm run dev:all          ← start everything            │
│  http://localhost:3000    ← frontend                    │
│  http://localhost:3002/api-docs  ← Swagger              │
│  http://localhost:5555    ← Prisma Studio               │
├─────────────────────────────────────────────────────────┤
│  DATABASE RESET                                         │
│  scripts\db-reset.bat                                   │
│  scripts\db-start.bat                                   │
│  npx prisma migrate dev                                 │
│  npm run db:seed                                        │
└─────────────────────────────────────────────────────────┘
```

---

*Last updated: March 2026*
