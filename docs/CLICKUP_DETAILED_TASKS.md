# ClickUp Detailed Task Breakdown - GoEmu Project

**Date:** February 13, 2026
**Purpose:** Detailed subtask breakdown for your 9 ClickUp task lists
**How to Use:** Copy these tasks directly into your ClickUp workspace

---

## 📋 How to Update Your ClickUp

### Steps:
1. Open your ClickUp workspace: **Emutel Platform Development → Frontend Shopping Cart & Ordering**
2. For each task list below, expand it and add the subtasks
3. Check off tasks as you complete them
4. Update story points/time estimates as needed
5. Move tasks to appropriate status columns (To Do → In Progress → Done)

---

## 1️⃣ Project Setup & Environment (1 task)

**Current Status:** ✅ Mostly Complete

### ✅ 1.1 Initialize Monorepo Structure
**Status:** ✅ Complete
**Story Points:** 5
**Description:** Set up npm workspaces monorepo with React+Vite frontend and Express backend

**Subtasks:**
- [x] Create monorepo folder structure
- [x] Set up npm workspaces in package.json
- [x] Configure TypeScript (tsconfig.base.json)
- [x] Set up ESLint and Prettier
- [x] Create apps/frontend (React + Vite)
- [x] Create apps/backend (Express + TypeScript)
- [x] Create packages/shared-types
- [x] Create packages/shared-utils
- [x] Verify `npm install` works
- [x] Verify `npm run dev` starts both servers

**Verification:**
```bash
npm install
npm run dev
# Frontend: http://localhost:3000
# Backend: http://localhost:3001
```

---

## 2️⃣ Database & Order Tracking (2 tasks)

**Current Status:** ✅ COMPLETE - 100% Complete (2/2 tasks done)
**Priority:** 🔥 CRITICAL
**Progress:**
- ✅ Task 2.1: Expand Prisma Database Schema (8 points) - COMPLETE
- ✅ Task 2.2: Set Up Database Migrations & Seed Data (3 points) - COMPLETE

### ✅ 2.1 Expand Prisma Database Schema
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P0 (Critical)
**Time Estimate:** 1-2 hours
**Blocks:** All authentication and order management tasks
**Completed:** February 13, 2026

**Description:**
Expand the basic Prisma schema to include all models needed for GoEmu:
- User authentication (User, Session)
- Expanded Customer model with address
- Expanded Order model with status tracking
- Order workflow (OrderStatusHistory)
- Active Services
- Payments
- NBN-specific models (NBNQualification)

**Subtasks:**
- [x] Add User model (id, email, passwordHash, firstName, lastName, role)
- [x] Add UserRole enum (CUSTOMER, ADMIN, SUPPORT)
- [x] Add Session model (for JWT refresh tokens)
- [x] Expand Customer model (userId, companyName, abn, address fields, splynxId)
- [x] Expand Order model (orderNumber, status, productType, pricing, metadata)
- [x] Add OrderStatus enum (SUBMITTED, QUALIFYING, QUALIFIED, etc.)
- [x] Add ProductType enum (NBN, MOBILE, CLOUDTALK, IT_SERVICES)
- [x] Add OrderStatusHistory model (track status changes)
- [x] Add Service model (active customer services)
- [x] Add ServiceStatus enum (ACTIVE, SUSPENDED, CANCELLED)
- [x] Add Payment model (amount, status, gateway, gatewayRef)
- [x] Add PaymentStatus enum (PENDING, PROCESSING, SUCCESS, FAILED, REFUNDED)
- [x] Add NBNQualification model (locationId, technology, speedTiers, qualified)
- [x] Add proper indexes (@index) for performance
- [x] Add proper relationships (@relation) between models
- [x] Review schema for completeness

**Acceptance Criteria:**
- [ ] Schema includes all 12+ models
- [ ] All enums defined
- [ ] Relationships properly set up
- [ ] Indexes added for foreign keys and commonly queried fields
- [ ] Schema validates: `npx prisma validate`

**Commands to Run:**
```bash
# After updating schema.prisma
npx prisma validate
npx prisma format
npx prisma migrate dev --name add_goemu_complete_schema
npx prisma generate
npx prisma studio  # Verify tables created
```

**Reference:**
- See: `docs/NEXT_DEVELOPMENT_STEPS.md` - Priority 1
- See: `docs/MODERN_ARCHITECTURE_PLAN.md` - Database Design section

---

### ✅ 2.2 Set Up Database Migrations & Seed Data
**Status:** ✅ Complete
**Story Points:** 3
**Priority:** P0 (Critical)
**Time Estimate:** 1 hour
**Depends On:** Task 2.1 ✅
**Completed:** February 16, 2026

**Description:**
Create initial database migration and seed script for test data.

**Subtasks:**
- [x] Reset database schema (cleared old tables)
- [x] Push Prisma schema to database with `npx prisma db push`
- [x] Verify all 10 tables created successfully
- [x] Verify all 5 enums created successfully
- [x] Generate Prisma Client automatically
- [x] Add external system mappings to Product table (splynxTariffId, supplierPlanId)
- [x] Create database migration for Product mappings
- [x] Create seed script (`prisma/seed.ts`)
- [x] Add 17 products to seed script (NBN, Mobile, CloudTalk, IT Services)
- [x] Configure seed script in package.json
- [x] Run seed: `npx prisma db seed`
- [x] Verify data in Prisma Studio
- [x] Create SEED_README.md documentation

**Acceptance Criteria:**
- [x] Database schema applied successfully
- [x] All 10 tables created in database
- [x] All 5 enums created (UserRole, OrderStatus, ProductType, ServiceStatus, PaymentStatus)
- [x] Prisma Client generated
- [x] Product table includes splynxTariffId and supplierPlanId for external system mappings
- [x] Seed script runs without errors
- [x] Can see test data in Prisma Studio (17 products)
- [x] Can query data from backend - Ready to test

**Seed Script Example:**
```typescript
// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create test user
  const passwordHash = await bcrypt.hash('Test1234', 10);

  const user = await prisma.user.create({
    data: {
      email: 'test@goemu.com.au',
      passwordHash,
      firstName: 'Test',
      lastName: 'User',
      role: 'CUSTOMER',
    },
  });

  // Create test customer linked to user
  const customer = await prisma.customer.create({
    data: {
      userId: user.id,
      companyName: 'Test Company',
      street: '123 Test St',
      suburb: 'Sydney',
      state: 'NSW',
      postcode: '2000',
    },
  });

  console.log('Seed data created:', { user, customer });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## 3️⃣ Authentication & Customer Flow (6 tasks)

**Current Status:** 🟡 In Progress — 83% Complete (5/6 tasks done)
**Priority:** 🔥 CRITICAL
**Phase:** Week 1-2
**Progress:**
- ✅ Task 3.1: Backend Splynx Authentication Integration (13 points) - COMPLETE
- ✅ Task 3.2: Frontend Authentication Pages & State (13 points) - COMPLETE
- ✅ Task 3.3: Customer Profile & Account Management (5 points) - COMPLETE
- ✅ Task 3.4: Customer Self-Registration — Basic /register (8 points) - COMPLETE
- ✅ Task 3.5: Signup Wizard — Full Onboarding (Plan + Payment + Account) (21 points) - COMPLETE
- ✅ Task 3.6: Signup Verification & Approval Flow (13 points) - COMPLETE

**🏗️ Architecture Decision: Option A - Splynx as Auth Provider**
- Existing Splynx customers use same credentials for shopping cart
- Splynx is source of truth for customer data
- Shopping cart is extension of https://emutel.splynx.app/
- Session-based auth with httpOnly cookies (XSS-proof)
- Splynx tokens stored server-side only
- Automatic transparent token refresh

### ✅ 3.1 Backend: Splynx Authentication Integration
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P0 (Critical)
**Time Estimate:** 2-3 days
**Depends On:** Task 2.1, 2.2
**Completed:** February 17, 2026
**Architecture:** Option A - Splynx as Auth Provider

**Description:**
Build Splynx-based authentication backend with session management, token storage, and automatic refresh.
Customers use existing Splynx credentials. Shopping cart is extension of https://emutel.splynx.app/

**Implementation Pattern:**
- Client stores only httpOnly session cookie (XSS-proof)
- Server stores Splynx access/refresh tokens in session
- Server acts as proxy between client and Splynx API
- Automatic transparent token refresh (5min window)

**Subtasks:**

**Setup (1 hour):**
- [x] Install dependencies: `npm install express-session connect-redis axios ioredis -w @goemu/backend`
- [x] Install types: `npm install -D @types/express-session @types/ioredis -w @goemu/backend`
- [x] Add Splynx credentials to `.env` file (SPLYNX_API_URL, SPLYNX_API_KEY, SPLYNX_API_SECRET)
- [x] Add session secret to `.env` file (SESSION_SECRET, REDIS_URL)
- [x] Update env validation in `config/env.ts`
- [x] Set up Redis client for session storage (`config/redis.ts`)

**Splynx Auth Service (3-4 hours):**
- [x] Create `services/integrations/splynx-auth.service.ts`
- [x] Implement `authenticateCustomer(login, password)` method
  - [x] Call Splynx API: POST /admin/auth/tokens (application/x-www-form-urlencoded)
  - [x] Return { access_token, refresh_token, access_token_expiration }
- [x] Implement `refreshTokens(refreshToken)` method
  - [x] Call Splynx API to get new tokens
  - [x] Handle refresh failures
- [x] Implement `getCustomerProfile(accessToken)` method
  - [x] Decode JWT to extract customer ID
  - [x] Call Splynx Admin API: GET /admin/customers/customer/{id}
  - [x] Return customer data
- [x] Implement `revokeTokens(accessToken)` method (logout)
- [x] Add error handling for Splynx API errors (401, 404, 422, 500, 503, etc.)
- [x] Add retry logic (3 attempts with exponential backoff)

**Session Middleware (2 hours):**
- [x] Create `middleware/session.middleware.ts`
- [x] Configure express-session with Redis store (connect-redis v7)
- [x] Set session options:
  - [x] httpOnly: true (prevent JavaScript access)
  - [x] secure: true in production (HTTPS only)
  - [x] sameSite: 'lax' (CSRF protection)
  - [x] maxAge: 7 days
- [x] Configure Redis connection with error handling
- [x] Add helper functions: isSessionAuthenticated, isTokenExpiringSoon, storeAuthInSession, clearSessionAuth

**Auth Middleware (2-3 hours):**
- [x] Create `middleware/auth.middleware.ts`
- [x] Check if session exists (req.session.accessToken)
- [x] Check token expiry (expires in < 5 minutes?)
- [x] If near expiry, trigger automatic refresh:
  - [x] Call splynxAuthService.refreshTokens()
  - [x] Update session with new tokens
  - [x] Calculate expiresIn from timestamp
- [x] Attach accessToken to request (req.splynxAccessToken)
- [x] Attach customer data to request (req.customer)
- [x] Handle missing session → 401 Unauthorized
- [x] Handle refresh failure → clear session, return 401

**Auth Controller (2-3 hours):**
- [x] Create `controllers/auth.controller.ts`
- [x] Create `POST /api/auth/login` endpoint
  - [x] Validate request body (login, password)
  - [x] Call splynxAuthService.authenticateCustomer()
  - [x] Calculate expiresIn from access_token_expiration timestamp
  - [x] Store tokens in req.session
  - [x] Fetch customer profile from Splynx (decode JWT → Admin API)
  - [x] Find or create Customer record in GoEmu DB (link via splynxId)
  - [x] Return success with customer data
- [x] Create `GET /api/auth/me` endpoint
  - [x] Use auth middleware to protect route
  - [x] Return customer profile from session
- [x] Create `POST /api/auth/refresh` endpoint (manual refresh)
  - [x] Call splynxAuthService.refreshTokens()
  - [x] Update session
  - [x] Return success
- [x] Create `POST /api/auth/logout` endpoint
  - [x] Call splynxAuthService.revokeTokens() to revoke tokens in Splynx
  - [x] Destroy session (req.session.destroy())
  - [x] Clear cookie
  - [x] Return success
- [x] Add proper error handling and logging

**Routes (30 min):**
- [x] Create `routes/auth.routes.ts`
- [x] Define auth routes (login, me, refresh, logout)
- [x] Register routes in main server.ts
- [x] Apply auth middleware to protected routes
- [x] Add Swagger documentation for all endpoints
- [x] Test all endpoints with Swagger UI

**TypeScript Types (30 min):**
- [x] Define SplynxTokenResponse interface
- [x] Define SplynxCustomerProfile interface
- [x] Define SessionData interface (extend express-session)
- [x] Define AuthRequest interface (extends Request with customer data)

**Database Sync (1 hour):**
- [x] Create function to find or create Customer by splynxId
- [x] On login success, create/update Customer record in GoEmu DB
- [x] Store customer data locally with splynxId as link
- [x] Fetch full customer data from Splynx API on login
- [x] Make User relationship optional (Splynx customers don't need User account)

**Bonus Features:**
- [x] Create Customer management endpoints (POST /api/customers, GET /api/customers/:id, GET /api/customers/search)
- [x] Add comprehensive Swagger documentation
- [x] Implement automatic Prisma client regeneration

**Acceptance Criteria:**
- [x] Can login with existing Splynx customer credentials ✅
- [x] Login calls Splynx API for authentication ✅
- [x] Splynx tokens stored in server-side session (never exposed to client) ✅
- [x] Client receives only httpOnly session cookie ✅
- [x] Can fetch customer profile via /api/auth/me ✅
- [x] Customer data fetched from Splynx API (via Admin API) ✅
- [x] Tokens refresh automatically when < 5min from expiry ✅
- [x] Refresh is transparent to client (no interruption) ✅
- [x] Can logout and session is destroyed ✅
- [x] Invalid credentials return 401 with proper error message ✅
- [x] Session persists across requests (cookie-based) ✅
- [x] Protected routes require valid session ✅
- [x] Customer record created in GoEmu DB linked to splynxId ✅

**Testing Commands:**
```bash
# Test via Swagger UI: http://localhost:3002/api-docs

# Or use curl:
# Login with Splynx credentials
curl -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"login":"goemu.testcustomer","password":"Test123!@#"}'

# Get current user (uses session cookie)
curl http://localhost:3002/api/auth/me \
  -b cookies.txt

# Refresh tokens
curl -X POST http://localhost:3002/api/auth/refresh \
  -b cookies.txt

# Logout
curl -X POST http://localhost:3002/api/auth/logout \
  -b cookies.txt
```

**Completion Summary:**
✅ **Fully working authentication system with:**
- Three-tier architecture (Client → GoEmu Server → Splynx API)
- Session-based auth with httpOnly cookies (XSS protection)
- Server-side token storage in Redis (tokens never exposed to client)
- Automatic transparent token refresh (< 5 min before expiry)
- JWT decoding for customer ID extraction
- Admin API integration for customer profile fetching
- Database synchronization (GoEmu ↔ Splynx via splynxId)
- Comprehensive error handling and retry logic
- Full Swagger/OpenAPI documentation

**Key Implementation Details:**
- Splynx API returns `access_token_expiration` (timestamp) not `expires_in` → calculate expiresIn from timestamp
- Customer access tokens use customer-facing endpoints, but we decode JWT and use Admin API for profile
- connect-redis v7 used (v9 has ESM issues)
- PostgreSQL + Prisma for database with optional User relationship
- Docker containers: Redis (redis:alpine), PostgreSQL (postgres:15-alpine)

**Files Created:**
- `services/integrations/splynx-auth.service.ts` - Splynx API integration
- `services/integrations/splynx-customer.service.ts` - Customer management
- `controllers/auth.controller.ts` - Auth endpoints
- `controllers/customer.controller.ts` - Customer management
- `middleware/session.middleware.ts` - Session management
- `middleware/auth.middleware.ts` - Auth middleware
- `routes/auth.routes.ts` - Auth routes
- `routes/customer.routes.ts` - Customer routes
- `config/redis.ts` - Redis client configuration
- `config/database.ts` - Prisma client configuration

**Reference Implementation:**
- See: `C:\Emutel\sample program\auth-example\auth-example\LOGIC_DOCUMENTATION.md`
- Pattern: Three-tier architecture (Client → Server → Splynx)
- Security: httpOnly cookies, server-side token storage, automatic refresh

---

### ✅ 3.2 Frontend: Authentication Pages & State
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P0 (Critical)
**Time Estimate:** 2-3 days
**Depends On:** Task 3.1
**Completed:** February 20, 2026

**Description:**
Build frontend authentication with login/register pages, auth state management, and protected routes.

**Subtasks:**

**Setup (30 min):**
- [x] Install dependencies: `npm install zustand react-router-dom -w @goemu/frontend`
- [x] Install form libs: `npm install react-hook-form zod @hookform/resolvers -w @goemu/frontend`
- [x] Set up React Router in App.tsx
- [x] Add Google Fonts (Fraunces + DM Sans) to index.html
- [x] Fix vite.config.ts proxy target (3001 → 3002)
- [x] Add `vite/client` types to tsconfig.json (fixes `import.meta.env`)
- [x] Add GoEmu logo favicon (`/logo-light.png` from wireframe)

**Auth Store (2 hours):**
- [x] Create `stores/authStore.ts` (Zustand)
- [x] Define AuthState interface (customer, status, error)
- [x] Implement `login()` action
- [x] Implement `logout()` action (best-effort Splynx token revocation)
- [x] Implement `checkAuth()` action (calls /api/auth/me on load)
- [x] Auth via httpOnly session cookie (no token storage on client)
- [x] Add error handling and `clearError()` action

**Auth API Client (1 hour):**
- [x] Create `api/auth.ts`
- [x] `loginApi()` → POST /api/auth/login
- [x] `getMeApi()` → GET /api/auth/me
- [x] `logoutApi()` → POST /api/auth/logout
- [x] All requests use `credentials: 'include'` for cookie

**Login Page (3-4 hours):**
- [x] Create `pages/LoginPage.tsx`
- [x] Create login form with React Hook Form + Zod
- [x] Zod validation schema (login, password required)
- [x] Email/username input field
- [x] Password input field
- [x] Submit button with loading state ("Signing in…")
- [x] Inline field error messages (ochre)
- [x] API error banner (ochre border, light background)
- [x] Link to /register page
- [x] Wireframe design: Fraunces heading, DM Sans inputs, 2px border, 8px radius
- [x] Ochre CTA button matching wireframe
- [x] Sand page background + white card
- [x] Redirect to /dashboard on success

**Protected Routes (2 hours):**
- [x] Create `components/ProtectedRoute.tsx`
- [x] Calls `checkAuth()` when status is 'idle'
- [x] Shows loading screen while validating session
- [x] Redirects to /login with `state.from` if unauthenticated
- [x] Allows access if authenticated

**Dashboard Page (1 hour):**
- [x] Create `pages/DashboardPage.tsx`
- [x] Welcome message with customer first name
- [x] Customer profile grid (email, username, phone, city)
- [x] Sticky nav bar with GoEmu logo + Sign out button
- [x] 3 quick-link cards (Services, Orders, Billing)
- [x] Protected route

**App Router (30 min):**
- [x] Create `App.tsx` with BrowserRouter + Routes
- [x] `/login` → LoginPage (public)
- [x] `/dashboard` → ProtectedRoute > DashboardPage
- [x] `*` → redirect to /login

**Acceptance Criteria:**
- [x] User can navigate to /login ✅
- [x] Login form validates input (required fields) ✅
- [x] Can login with Splynx credentials ✅
- [x] Invalid credentials show error banner ✅
- [x] After login, redirected to /dashboard ✅
- [x] Dashboard shows customer name, email, username ✅
- [x] Session persists on page refresh ✅
- [x] Can logout and return to /login ✅
- [x] Protected routes redirect to /login when not authenticated ✅
- [x] Forms show loading state during submission ✅
- [x] Forms show error messages clearly ✅
- [x] GoEmu logo favicon in browser tab ✅

**Implementation Notes:**
- Register page deferred — Splynx customers already exist; self-registration is out of scope for now
- Auth hook (`useAuth.ts`) skipped — `useAuthStore()` used directly (same effect, less indirection)
- Token refresh is transparent (handled by backend middleware), no frontend refresh logic needed
- Splynx token revocation on logout fails non-critically (DELETE /admin/auth/tokens endpoint mismatch) — session is destroyed correctly regardless

**Files Created:**
- `apps/frontend/src/api/auth.ts` — API client
- `apps/frontend/src/stores/authStore.ts` — Zustand auth store
- `apps/frontend/src/pages/LoginPage.tsx` — Login page (wireframe-styled)
- `apps/frontend/src/components/ProtectedRoute.tsx` — Route guard
- `apps/frontend/src/pages/DashboardPage.tsx` — Post-login dashboard
- `apps/frontend/src/App.tsx` — Router root
- `apps/frontend/public/logo-light.png` — GoEmu logo (copied from wireframe)
- `apps/frontend/public/logo-main.png` — GoEmu logo dark variant

**Route Structure:**
```
/ (public) - Home page
/login (public) - Login page
/register (public) - Register page
/dashboard (protected) - Dashboard home
/orders (protected) - Orders list
/profile (protected) - User profile
```

---

### ✅ 3.3 Customer Profile & Management
**Status:** ✅ Complete
**Story Points:** 5
**Priority:** P1 (High)
**Time Estimate:** 1 day
**Depends On:** Task 3.1, 3.2
**Completed:** February 23, 2026

**Description:**
Build customer profile page where users can view and edit their information.

**Subtasks:**

**Backend (2 hours):**
- [x] Create `controllers/profile.controller.ts`
- [x] Create `GET /api/profile` endpoint (get current customer from Splynx)
- [x] Create `PATCH /api/profile` endpoint (update profile via Splynx PUT)
- [x] Add validation for customer data (undefined check, not falsy)
- [x] Add proper error handling (unknown catch pattern)

**Frontend (4-5 hours):**
- [x] Create `pages/ProfilePage.tsx`
- [x] Display customer information (read-only view, 2-col field grid)
- [x] Add "Edit Profile" button to enable edit mode
- [x] Create edit form with React Hook Form + Zod
- [x] Add fields: name, email, phone
- [x] Add address fields: street, city, postcode
- [x] Add form validation (name required, email format)
- [x] Add "Save Changes" and "Cancel" buttons
- [x] Add loading state during save (Saving… disabled button)
- [x] Add success/error banners
- [x] Dashboard "My Profile" quick card links to `/profile`

**Acceptance Criteria:**
- [x] Can view customer profile
- [x] Can edit customer profile
- [x] Changes save to Splynx (source of truth)
- [x] Form validates input
- [x] Shows success banner on save
- [x] Shows error banner on failure

**Implementation Notes:**
- Routes: `GET /api/profile` + `PATCH /api/profile` (both `requireAuth`)
- Splynx PUT returns `null` body on success → re-fetch via GET to confirm updated state
- Read-only fields stripped from PUT payload: `password`, `id`, `created_date`, `date_add`, `last_online`, `last_update`, `mrr_total`, `daily_prepaid_cost`
- Session cache updated for name/email changes via `storeAuthInSession`
- Frontend API client: `src/api/profile.ts`

**Files Created/Modified:**
- `apps/backend/src/controllers/profile.controller.ts` (NEW)
- `apps/backend/src/routes/profile.routes.ts` (NEW)
- `apps/backend/src/services/integrations/splynx-customer.service.ts` (added `updateCustomer`)
- `apps/backend/src/routes/index.ts` (registered `/profile`)
- `apps/frontend/src/api/profile.ts` (NEW)
- `apps/frontend/src/pages/ProfilePage.tsx` (NEW)
- `apps/frontend/src/App.tsx` (added `/profile` protected route)
- `apps/frontend/src/pages/DashboardPage.tsx` (added My Profile quick card link)

---

### ✅ 3.4 Customer Self-Registration — Basic (/register)
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P1 (High)
**Completed:** February 26, 2026
**Depends On:** Task 3.1 ✅, Task 3.2 ✅

**Description:**
Simple account-only registration for customers who want a GoEmu account without immediately
purchasing a plan. Creates a Splynx account, auto-generates a password, and emails the credentials.
Kept as `/register` alongside the new full signup wizard (Task 3.5).

**Architecture:**
```
RegisterPage → POST /api/auth/register
  → splynxCustomerService.searchCustomers()  (duplicate email check — exact match)
  → splynxCustomerService.createCustomer()   (Splynx Admin API)
  → emailService.sendWelcomeEmail()          (credentials to customer)
  → return { success: true, message: 'Check your email' }
  (no auto-login — customer uses emailed credentials to sign in)
```

**Acceptance Criteria:**
- [x] Can navigate to `/register` from login page ✅
- [x] Form validates all required fields with inline errors ✅
- [x] Duplicate email returns "Email already registered" (exact match, not broad text search) ✅
- [x] Successful registration creates customer in Splynx ✅
- [x] Password auto-generated (not set by user) ✅
- [x] Welcome email sent with login + password ✅
- [x] Success screen shown instead of redirect to `/dashboard` ✅
- [x] Password show/hide toggles on confirm field ✅
- [x] TypeScript: 0 errors ✅

**Files Created:**
- `apps/frontend/src/pages/RegisterPage.tsx`

**Files Modified:**
- `apps/backend/src/controllers/auth.controller.ts` — `register` handler
- `apps/backend/src/routes/auth.routes.ts` — `POST /api/auth/register`
- `apps/backend/src/services/email.service.ts` — `sendWelcomeEmail()`
- `apps/frontend/src/api/auth.ts` — `registerApi()`
- `apps/frontend/src/App.tsx` — `/register` public route

---

### ✅ 3.5 Signup Wizard — Full Onboarding (Plan + Payment + Account)
**Status:** ✅ Complete
**Completed:** February 27, 2026
**Story Points:** 21
**Priority:** P0 (Critical)
**Time Estimate:** 3-4 days
**Depends On:** Task 3.1 ✅, Task 3.2 ✅, Task 4.2 (Cart) ✅, Task 5.2 (Orders) ✅

**Description:**
Full onboarding wizard for new customers purchasing a plan. Triggered when an unauthenticated
customer clicks "Proceed to Checkout" in the cart. Combines account creation (Splynx),
payment setup (Stripe CardElement — card saved for recurring billing), and order creation in a
single `/signup` route.

**Architecture (as implemented — createPaymentMethod flow):**
```
CartDrawer "Proceed to Checkout" → /signup (unauthenticated)
                                  → /checkout (authenticated — future)

Wizard steps:
  Step 1: Review Order  — show cart items (read-only)
  Step 2: Your Details  — name, email, phone, address (Zod validation)
  Step 3: Payment       — Stripe CardElement; stripe.createPaymentMethod() client-side
                          (no server round-trip, no Stripe Customer created here)
  Step 4: Complete      — call POST /api/signup; success screen; "Check your email"

Backend (single endpoint — no /prepare):
  POST /api/signup → full 9-step orchestration:
    1. Validate fields + check email uniqueness (Splynx)
    2. Auto-generate password (16-char, node:crypto randomInt — CSPRNG)
    3. Derive Splynx login from email (numeric suffix retry on conflict)
    4. splynxCustomerService.createCustomer()
    5. stripeService.createCustomer() — ONLY after Splynx validation passes
    6. stripeService.attachPaymentMethod() — set as default invoice method
    7. GoEmu Customer DB record (splynxId + stripeCustomerId, no userId)
    8. ordersService.createOrder() — from cartItems
    9. emailService.sendWelcomeEmail() — credentials + orderNumber (best-effort)
    → return { success: true, orderNumber }

Key design: Stripe Customer created server-side only after Splynx succeeds — prevents
orphaned Stripe Customer records if validation or Splynx creation fails.
```

**Subtasks:**

**Packages (15 min):**
- [x] `npm install stripe nodemailer -w @goemu/backend`
- [x] `npm install -D @types/nodemailer -w @goemu/backend`
- [x] `npm install @stripe/stripe-js @stripe/react-stripe-js -w @goemu/frontend`

**Environment Variables:**
- [x] Add `STRIPE_SECRET_KEY` to `.env`
- [x] Add `VITE_STRIPE_PUBLISHABLE_KEY` to `.env` (Vite requires `VITE_` prefix for browser vars)
- [x] Add SMTP vars: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- [x] Register all as optional in `apps/backend/src/config/env.ts` (warn on missing, don't crash)

**Backend — Stripe Service (2 hours):**
- [x] Create `apps/backend/src/services/integrations/stripe.service.ts`
- [x] Singleton class + export (matches existing service pattern)
- [x] `createCustomer(email, name)` → Stripe customer (called server-side after Splynx succeeds)
- [x] `attachPaymentMethod(stripeCustomerId, paymentMethodId)` → set as default invoice method
- [x] Error handling (Stripe SDK errors → meaningful messages)
- [x] Note: `createSetupIntent` NOT included — uses `stripe.createPaymentMethod()` client-side instead

**Backend — Email Service (1 hour):**
- [x] Create `apps/backend/src/services/email.service.ts`
- [x] Nodemailer singleton (SMTP transport)
- [x] `sendWelcomeEmail(to, name, login, password, orderNumber)` — HTML template
- [x] Best-effort (warn + continue if SMTP not configured or send fails)

**Backend — Signup Controller (3-4 hours):**
- [x] Create `apps/backend/src/controllers/signup.controller.ts`
- [x] `signup(req, res)` — `POST /api/signup` (single endpoint, no /prepare):
  - Input: `{ firstName, lastName, email, phone, address, paymentMethodId, cartItems }`
  - Full 9-step orchestration (see architecture above)
  - Return `{ success: true, message, orderNumber }`
- [x] `generatePassword()` uses `node:crypto randomInt()` (CSPRNG — not Math.random)
- [x] All validation at controller boundary
- [x] Swagger JSDoc on endpoint

**Backend — Signup Routes (30 min):**
- [x] Create `apps/backend/src/routes/signup.routes.ts`
- [x] Register in `apps/backend/src/routes/index.ts`: `router.use('/signup', signupRoutes)`

**Frontend — Signup API Client (30 min):**
- [x] Create `apps/frontend/src/api/signup.ts`
- [x] `signupApi(data)` → `POST /api/signup`
- [x] Note: no `prepareSignupApi` — card tokenized client-side via `stripe.createPaymentMethod()`

**Frontend — SignupPage Wizard (5-6 hours):**
- [x] Create `apps/frontend/src/pages/SignupPage.tsx`
- [x] Local state machine: `type Step = 'review' | 'details' | 'payment' | 'complete'`
- [x] Step 1 — Review: cart items list, subtotal + GST, "Next" or redirect to products if empty
- [x] Step 2 — Details: React Hook Form + Zod (firstName, lastName, email, phone, address fields)
- [x] Step 3 — Payment:
  - [x] `<Elements stripe={stripePromise}>` — no `options.clientSecret` (would disable CardElement)
  - [x] `<CardElement>` for card input
  - [x] "Set Up Payment" button → `stripe.createPaymentMethod({ type: 'card', card, billing_details })`
  - [x] On success: `paymentMethodId` extracted → `signupApi()` called → proceed to Step 4
- [x] Step 4 — Complete:
  - [x] Success screen: "Account created!" + orderNumber + "Check your email"
  - [x] Clear cart (`cartStore.clearCart()`)
  - [x] "Sign in" button → `/login`
- [x] Inline styles matching existing design system (sand bg, white card, Fraunces heading, ochre CTA)
- [x] Step progress indicator (1/2/3/4 breadcrumb)
- [x] Error handling on each step

**Frontend — Wiring (30 min):**
- [x] Add `VITE_STRIPE_PUBLISHABLE_KEY` to `.env` (Vite requires `VITE_` prefix)
- [x] Add `/signup` public route in `App.tsx`
- [x] Update `CartDrawer.tsx` "Proceed to Checkout" button:
  - [x] Authenticated → navigate to `/checkout` (placeholder)
  - [x] Unauthenticated → navigate to `/signup`

**Acceptance Criteria:**
- [x] Unauthenticated user with cart items → CartDrawer "Proceed" → lands on `/signup` ✅
- [x] Step 1 shows all cart items with totals ✅
- [x] Step 2 validates all fields inline (Zod) ✅
- [x] Step 3 accepts Stripe test card `4242 4242 4242 4242` ✅
- [x] `stripe.createPaymentMethod()` tokenizes card client-side; `paymentMethodId` extracted ✅
- [x] No Stripe Customer created until Splynx validation passes (no orphaned records) ✅
- [x] Splynx customer created with auto-generated CSPRNG password ✅
- [x] Stripe Customer created server-side; PaymentMethod saved as default ✅
- [x] GoEmu `Customer` record linked (`splynxId` + `stripeCustomerId`, no `userId`) ✅
- [x] Order created in GoEmu DB with cart items ✅
- [x] Welcome email sent with login + password + order number ✅
- [x] Step 4 shows order number + "check your email" ✅
- [x] Cart cleared after successful signup ✅
- [x] New customer can log in with emailed credentials → Dashboard accessible ✅
- [x] TypeScript: 0 errors ✅

**Implementation Notes:**
- Reuses `splynxCustomerService.createCustomer()` (already exists)
- Reuses `orderService.createOrder()` (already exists)
- Reuses login-conflict retry pattern from `auth.controller.ts`
- `stripeCustomerId` field already exists on Prisma `Customer` model (nullable)
- SMTP + Stripe env vars optional — server starts without them, logs warning
- `cartItems` sent to backend as JSON array (matches `Order` item schema exactly)
- Do NOT create a `User` record — Splynx is auth provider

**Files to Create:**
- `apps/backend/src/services/integrations/stripe.service.ts`
- `apps/backend/src/services/email.service.ts`
- `apps/backend/src/controllers/signup.controller.ts`
- `apps/backend/src/routes/signup.routes.ts`
- `apps/frontend/src/pages/SignupPage.tsx`
- `apps/frontend/src/api/signup.ts`

**Files to Modify:**
- `apps/backend/src/config/env.ts` — add Stripe + SMTP optional vars
- `apps/backend/src/routes/index.ts` — `router.use('/signup', signupRoutes)`
- `apps/frontend/src/App.tsx` — `/signup` public route
- `apps/frontend/src/components/cart/CartDrawer.tsx` — authenticated routing logic
- `apps/frontend/src/stores/authStore.ts` — remove `register()` action
- `apps/frontend/src/api/auth.ts` — simplify `RegisterResponse` (no customer)

---

### ✅ 3.6 Signup Verification & Approval Flow
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P1 (High)
**Completed:** 2026-03-10
**Depends On:** Task 3.5 ✅

**Description:**
New customers are held in `status='new'` until staff verify identity and click Approve. A Splynx helpdesk ticket is auto-created on signup. Staff review pending customers in the Admin Approvals panel, approve them (Splynx→active, GoEmu DB→active), and SIMPLE orders auto-advance SUBMITTED→PROVISIONING. NBN orders remain SUBMITTED awaiting qualification.

**Implementation Notes (deviations from plan):**
- Auth method changed: session-based admin login (Splynx admin credentials) instead of static `ADMIN_API_KEY` Bearer token — more secure, no rotating static keys
- Admin panel is a full multi-page app (`/admin/login`, `/admin`, `/admin/approvals`, `/admin/orders`) backed by a shared `AdminLayout` sidebar
- Approvals UI: rich card layout (avatar initials, wait-time indicator, clickable phone/email, CSV export) rather than a plain table
- `RegisterPage` (`/register`) also updated: Splynx status now `'new'` + GoEmu DB record + verification ticket (consistent with signup wizard)

**Subtasks Completed:**

**Database:**
- [x] Added `splynxStatus String @default("new")` to `Customer` model
- [x] Migration `20260310003904_add_customer_splynx_status` applied

**Splynx Ticket Service:**
- [x] `apps/backend/src/services/integrations/splynx-ticket.service.ts`
- [x] `createVerificationTicket(splynxCustomerId, name, phone)` → `POST /admin/support/tickets`
- [x] Confirmed working against staging (2026-03-13): payload `{ customer_id, subject, message: { message, source: 'api' }, type_id: 1, priority: 'medium' }`
- [x] `priority` is a string enum (`'low'|'medium'|'high'|'urgent'`); `message` is a nested object (not flat string); `type_id: 1` = Question
- [x] Fire-and-forget in signup + register controllers — never fails parent operation

**Signup & Register Controller Changes:**
- [x] `signup.controller.ts`: `status: 'new'` + `splynxStatus: 'new'` + ticket creation
- [x] `auth.controller.ts` (`register`): `status: 'new'` + GoEmu DB Customer record + ticket
- [x] Success messages updated to reflect pending verification

**Admin Auth (Session-based — upgraded from plan's Bearer token):**
- [x] `apps/backend/src/middleware/admin-auth.middleware.ts` — checks `req.session.isAdmin`
- [x] `apps/backend/src/controllers/admin-auth.controller.ts` — POST /login (Splynx admin auth), POST /logout, GET /me
- [x] `apps/backend/src/routes/admin-auth.routes.ts` — registered at `/api/admin/auth`
- [x] `apps/backend/src/services/integrations/splynx-auth.service.ts` — `authenticateAdmin(login, password)` added

**Approvals Service:**
- [x] `apps/backend/src/services/approvals.service.ts`
- [x] `getPendingCustomers()` — DB query + parallel Splynx enrichment (name, email, login, phone)
- [x] `approveCustomer(customerId)` — Splynx→active, DB→active, SIMPLE orders SUBMITTED→PROVISIONING, NBN stays SUBMITTED

**Admin Approvals Controller + Routes:**
- [x] `apps/backend/src/controllers/admin-approvals.controller.ts`
- [x] `apps/backend/src/routes/admin-approvals.routes.ts` (GET + POST, both `requireAdminAuth`)
- [x] Registered at `/api/admin/approvals` in `routes/index.ts`

**Frontend — Admin Approvals Page:**
- [x] `apps/frontend/src/pages/admin/ApprovalsPage.tsx` — card UI with avatar, wait-time badge, clickable contact, orders section, CSV export
- [x] `/admin/approvals` registered in `App.tsx`

**Acceptance Criteria — all met:**
- [x] New signup/register creates Splynx customer with `status='new'`
- [x] Splynx helpdesk ticket created (non-critical, fire-and-forget)
- [x] GoEmu DB `customer.splynxStatus='new'` after signup
- [x] Order status is `SUBMITTED` after signup
- [x] Ticket failure does NOT fail signup
- [x] `/api/admin/approvals` requires active admin session — 401 without it
- [x] Admin panel shows customers with `splynxStatus='new'` enriched with Splynx profile data
- [x] Approve: Splynx→`active`, GoEmu→`active`
- [x] SIMPLE orders advance SUBMITTED→PROVISIONING on approval
- [x] NBN orders remain SUBMITTED (UI note shown)
- [x] Approved customer removed from pending list

**QA Test Commands:**
```bash
# 1. Sign up → check Splynx for status='new' + helpdesk ticket
# 2. POST /api/admin/auth/login { username, password } → set session
# 3. GET /api/admin/approvals → customer with splynxStatus='new' appears
# 4. POST /api/admin/approvals/:id/approve → Splynx active, SIMPLE order → PROVISIONING
# 5. GET /api/admin/approvals → customer removed
# 6. GET /api/admin/approvals (no session) → 401
```

**Files Created/Modified:**
- `apps/backend/src/services/integrations/splynx-ticket.service.ts` ✨ new
- `apps/backend/src/middleware/admin-auth.middleware.ts` ✨ new
- `apps/backend/src/controllers/admin-auth.controller.ts` ✨ new
- `apps/backend/src/routes/admin-auth.routes.ts` ✨ new
- `apps/backend/src/services/approvals.service.ts` ✨ new
- `apps/backend/src/controllers/admin-approvals.controller.ts` ✨ new
- `apps/backend/src/routes/admin-approvals.routes.ts` ✨ new
- `apps/frontend/src/pages/admin/ApprovalsPage.tsx` ✨ new
- `apps/backend/src/controllers/signup.controller.ts` modified
- `apps/backend/src/controllers/auth.controller.ts` modified
- `apps/backend/src/services/integrations/splynx-auth.service.ts` modified
- `apps/backend/src/services/integrations/splynx-customer.service.ts` modified
- `prisma/schema.prisma` + migration modified

**Modified Files:**
- `prisma/schema.prisma` — add `splynxStatus` to Customer
- `apps/backend/src/config/env.ts` — add `ADMIN_API_KEY`
- `apps/backend/src/controllers/signup.controller.ts` — status='new', ticket call, splynxStatus
- `apps/backend/src/routes/index.ts` — register admin-approvals routes
- `apps/frontend/src/App.tsx` — add `/admin/approvals` route

---

## 4️⃣ Website & Frontend Development (4 tasks)

**Current Status:** ✅ Complete (4/4 tasks done — March 18, 2026)
**Priority:** P1 (High)
**Phase:** Week 3-4
**Progress:**
- ✅ Task 4.1: Layout Components & Navigation (8 points) - COMPLETE
- ✅ Task 4.2: Shopping Cart UI & Store (13 points) - COMPLETE
- ✅ Task 4.3: Industry Personalization System (8 points) - COMPLETE (March 18, 2026)
- ✅ Task 4.4: Product Pages & Plan Selection (13 points) - COMPLETE

### ✅ 4.1 Layout Components & Navigation
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P1 (High)
**Time Estimate:** 1-2 days
**Depends On:** Task 3.2
**Completed:** February 20, 2026

**Description:**
Built the full site layout system with IndustrySelector, Navigation, Footer, PageLayout, and
industry-personalised HomePage. Implemented using inline styles (no Tailwind) matching the
wireframe design system (Fraunces + DM Sans, ochre/eucalyptus/sand/charcoal tokens).

**Design System:**
- Colors: ochre `#C4652E`, eucalyptus `#4A7C59`, sand `#F5F1EB`, sandDark `#E8E2D9`, charcoal `#2C2C2C`, slate `#5A5A5A`
- Fonts: Fraunces (headings/display), DM Sans (UI/body)
- Layout: IndustrySelector fixed at top:0 (z-index 200), Navigation fixed at top:56px (z-index 150), page content padded 160px from top

**Subtasks:**

**Design Tokens (30 min):**
- [x] Create `src/constants/colors.ts` — ochre, eucalyptus, sand, sandDark, charcoal, slate, white
- [x] Create `src/types/industry.ts` — Industry, IndustryKey, IndustryHero, IndustryBenefit interfaces

**Industry Data (1 hour):**
- [x] Create `src/data/industries.ts` — all 8 industries ported from wireframe
- [x] Industries: default (Small Business), trades, medical, realestate, accounting, legal, retail, transport
- [x] Each industry has: hero headline/subheadline, itPitch, nbnPitch, mobilePitch, cloudTalkPitch, painPoints, benefits, cloudTalkBenefits

**Industry Store (30 min):**
- [x] Create `src/stores/industryStore.ts` (Zustand + persist middleware)
- [x] localStorage key: `goemu-industry`
- [x] Default: 'default' (Small Business)

**Logo Component (30 min):**
- [x] Create `src/components/layout/Logo.tsx`
- [x] Props: variant ('light' | 'dark'), size ('small' | 'medium' | 'large')
- [x] Light variant → `/logo-light.png`, dark variant → `/logo-main.png`
- [x] Wrapped in `<Link to="/">` for navigation

**IndustrySelector Component (2 hours):**
- [x] Create `src/components/layout/IndustrySelector.tsx`
- [x] Fixed top bar at z-index 200, charcoal gradient background
- [x] Ochre pill button showing current industry icon + name + "Change"
- [x] Dropdown with all 8 industries (icon + name + active checkmark)
- [x] Click backdrop to close dropdown
- [x] Selection persists via industryStore (localStorage)

**Navigation Component (2 hours):**
- [x] Create `src/components/layout/Navigation.tsx`
- [x] Fixed at top: 56px (below IndustrySelector), z-index 150
- [x] White frosted glass background (rgba + blur)
- [x] GoEmu Logo (medium, light) on the left
- [x] IT Services hover dropdown (200ms delay via useRef timeout) with "IT Overview" and "Support Packs"
- [x] Nav links: NBN, Mobile, CloudTalk, Build Your Plan
- [x] Auth-aware right side: "Get Started" (unauthenticated) OR "My Account" + "Sign out" (authenticated)
- [x] Mobile hamburger toggle (CSS class `.nav-hamburger`, hidden on desktop via `<style>` tag)
- [x] Collapsible mobile link list

**Footer Component (1 hour):**
- [x] Create `src/components/layout/Footer.tsx`
- [x] Charcoal background, 6-column grid (2fr + 5×1fr)
- [x] Dark logo variant in first column
- [x] 5 link columns: IT Services, Internet, Mobile, Phone Systems, Company
- [x] Copyright notice + 🇦🇺 Proudly Australian

**PageLayout Component (15 min):**
- [x] Create `src/components/layout/PageLayout.tsx`
- [x] Composes: IndustrySelector + Navigation + `<main style={{paddingTop:'160px'}}>` + Footer
- [x] Full-height flex column

**HomePage (2 hours):**
- [x] Create `src/pages/HomePage.tsx`
- [x] Industry-personalised hero (headline + subheadline from industryStore)
- [x] "Build Your Bundle" and "Talk to Us" CTAs
- [x] Pain points vs Benefits comparison grid (industry-specific)
- [x] 4 service cards: IT Services, Internet (NBN), Mobile, CloudTalk — each with industry pitch
- [x] Dark CTA banner at bottom

**App Router (30 min):**
- [x] Updated `src/App.tsx` with all public routes wrapped in PageLayout
- [x] Public routes: `/`, `/nbn`, `/mobile`, `/cloudtalk`, `/it`, `/support`, `/bundles`, `/contact`
- [x] Placeholder pages for routes not yet built (future tasks)
- [x] Fallback: `*` → redirect to `/`

**Acceptance Criteria:**
- [x] IndustrySelector bar visible at top of all public pages ✅
- [x] Navigation bar visible below IndustrySelector ✅
- [x] IT Services hover dropdown works (200ms delay) ✅
- [x] Navigation links all route correctly ✅
- [x] Active link highlighted in ochre ✅
- [x] "Get Started" shown when unauthenticated ✅
- [x] "My Account" + "Sign out" shown when authenticated ✅
- [x] Logo links to home page ✅
- [x] Footer displays on all public pages ✅
- [x] Industry selection persists across page reloads ✅
- [x] HomePage hero changes dynamically based on selected industry ✅
- [x] TypeScript clean — 0 errors ✅
- [x] Vite production build succeeds (138 modules, 1.85s) ✅

**Files Created:**
- `apps/frontend/src/constants/colors.ts`
- `apps/frontend/src/types/industry.ts`
- `apps/frontend/src/data/industries.ts`
- `apps/frontend/src/stores/industryStore.ts`
- `apps/frontend/src/components/layout/Logo.tsx`
- `apps/frontend/src/components/layout/IndustrySelector.tsx`
- `apps/frontend/src/components/layout/Navigation.tsx`
- `apps/frontend/src/components/layout/Footer.tsx`
- `apps/frontend/src/components/layout/PageLayout.tsx`
- `apps/frontend/src/pages/HomePage.tsx`

**Files Modified:**
- `apps/frontend/src/App.tsx` — all public routes added with PageLayout wrapper

**Known Quirk:**
- React inline `style={}` does not support `@media` keys — fixed by injecting a `<style>` tag inside Navigation for `.nav-hamburger` / `.nav-desktop-links` responsive classes

---

### ✅ 4.2 Shopping Cart UI & Store
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P0 (Critical)
**Time Estimate:** 2-3 days
**Depends On:** Task 4.1 ✅
**Completed:** February 23, 2026

**Description:**
Built shopping cart state management and UI components using Zustand + inline styles (matching existing design system). Cart persists to localStorage. GST (10%) calculated in drawer and banner. Cart icon with badge lives in Navigation. CartDrawer and CartBanner mounted globally in App.tsx so they persist across all page navigations.

**Subtasks:**

**Cart Types (15 min):**
- [x] Create `types/cart.ts` — `CartItem` interface (id, type, name, price, quantity, metadata) + `ProductType` union

**Cart Store (1 hour):**
- [x] Create `stores/cartStore.ts` (Zustand + persist middleware)
- [x] `CartItem` interface (id, type, name, price, quantity, metadata)
- [x] Implement `addItem()` action (increments quantity if id already in cart)
- [x] Implement `removeItem()` action
- [x] Implement `updateQuantity()` action (removes item if quantity ≤ 0)
- [x] Implement `clearCart()` action
- [x] Implement `getTotal()` computed (sum of price × quantity)
- [x] Implement `getItemCount()` computed (sum of all quantities)
- [x] Add localStorage persistence via `partialize` (items only — `isOpen` not persisted)
- [x] Support all product types (NBN, MOBILE, CLOUDTALK, IT_SERVICES)
- [x] `openCart()` / `closeCart()` actions for drawer state

**Cart Hook:**
- [x] ~~Create `hooks/useCart.ts`~~ — skipped, `useCartStore()` used directly (same effect, less indirection)

**Cart Drawer Component (2 hours):**
- [x] Create `components/cart/CartDrawer.tsx`
- [x] Slide-out panel from right (CSS transform + transition, 0.3s cubic-bezier)
- [x] Backdrop overlay (click to close, pointer-events: none when hidden)
- [x] Cart header: cart icon + "Your Cart" title + item count badge + close button
- [x] Empty cart state: ghost cart icon, message, "Browse Plans" button
- [x] Cart items list (renders `CartItem` components)
- [x] "Clear cart" text link
- [x] GST breakdown footer: Subtotal → GST (10%) → Total (incl. GST)
- [x] Total price in Fraunces font matching design system
- [x] "Proceed to Checkout →" button (links to `/checkout`)
- [x] "Continue Shopping" button (closes drawer)
- [x] Body scroll lock when drawer is open (`document.body.style.overflow`)
- [x] Escape key closes drawer
- [x] Inline styles matching design system (no Tailwind)
- [x] Responsive (maxWidth: 100vw on mobile)

**Cart Item Component (1 hour):**
- [x] Create `components/cart/CartItem.tsx`
- [x] Product type badge (colour-coded: eucalyptus/NBN, blue/Mobile, purple/CloudTalk, ochre/IT)
- [x] Item name
- [x] Metadata chips (speed, data, etc.)
- [x] Unit price (`$XX.XX/mo`)
- [x] Quantity controls: − / count / + (connected pill)
- [x] Remove button (× icon)
- [x] Line total (`price × quantity`)

**Cart Banner Component (1 hour):**
- [x] Create `components/cart/CartBanner.tsx`
- [x] Fixed position at bottom of screen (z-index 350)
- [x] Slides up when cart has items (CSS transform + transition)
- [x] Hides when cart is empty
- [x] Shows item count with cart icon
- [x] Shows GST-inclusive total
- [x] "View Cart →" ochre button (opens drawer)
- [x] Pulse animation on item add (bounces banner briefly)

**Navigation Integration (30 min):**
- [x] Cart icon (SVG) added to desktop nav between links and auth section
- [x] Ochre badge showing item count (hidden when 0, shows 99+ cap)
- [x] Cart link added to mobile menu with item count label
- [x] Cart icon click opens `CartDrawer`

**HomePage Demo Products (30 min):**
- [x] Each service card now has an "Add to Cart" button showing price (`+ $XX/mo`)
- [x] Button turns green `✓ Added` for 1.5s after click
- [x] Clicking `✓ Added` opens the cart drawer
- [x] Demo products: NBN 100/40 ($99), Mobile Unlimited ($59), CloudTalk Business ($49), IT Support Basic ($149)

**App.tsx Integration (10 min):**
- [x] `CartDrawer` mounted globally (outside `<Routes>`) — persists across page navigations
- [x] `CartBanner` mounted globally (outside `<Routes>`)

**Acceptance Criteria:**
- [x] Can add items to cart from service pages (HomePage service cards) ✅
- [x] Cart stores items in Zustand store ✅
- [x] Cart persists to localStorage (`goemu-cart`) ✅
- [x] Can open cart drawer (nav icon, banner button) ✅
- [x] Can view all cart items ✅
- [x] Can update item quantities ✅
- [x] Can remove items from cart ✅
- [x] Cart total calculates correctly (incl. GST breakdown) ✅
- [x] Cart banner shows at bottom when items in cart ✅
- [x] Cart banner hides when cart is empty ✅
- [x] Cart drawer closes on overlay click ✅
- [x] Cart drawer closes on close button click ✅
- [x] Cart drawer closes on Escape key ✅
- [x] All animations work smoothly (slide, pulse, badge) ✅
- [x] Responsive (drawer maxWidth 100vw on mobile) ✅
- [x] TypeScript clean — 0 errors ✅
- [x] Vite production build succeeds (142 modules) ✅

**Implementation Notes:**
- `useCart.ts` hook skipped — `useCartStore()` used directly (same effect, matches existing authStore/industryStore pattern)
- Styling: inline styles throughout (no Tailwind) matching existing design system
- GST (10%) calculated at display time in CartDrawer and CartBanner — prices stored ex-GST
- `isOpen` drawer state is NOT persisted to localStorage (partialize excludes it)
- `updateQuantity(id, 0)` removes item inline via `set(filter)` — no action-from-action pattern
- CartDrawer and CartBanner rendered in App.tsx outside `<Routes>` so they overlay all pages

**Files Created:**
- `apps/frontend/src/types/cart.ts` — CartItem + ProductType interfaces
- `apps/frontend/src/stores/cartStore.ts` — Zustand cart store with persist
- `apps/frontend/src/components/cart/CartItem.tsx` — Cart item row component
- `apps/frontend/src/components/cart/CartDrawer.tsx` — Slide-out cart drawer
- `apps/frontend/src/components/cart/CartBanner.tsx` — Fixed bottom cart banner

**Files Modified:**
- `apps/frontend/src/components/layout/Navigation.tsx` — cart icon + badge
- `apps/frontend/src/pages/HomePage.tsx` — "Add to Cart" buttons on service cards
- `apps/frontend/src/App.tsx` — global CartDrawer + CartBanner mounts

---

### ✅ 4.3 Industry Personalization System
**Status:** ✅ Complete
**Story Points:** 8
**Completed:** March 18, 2026
**Priority:** P1 (High)
**Time Estimate:** 1-2 days
**Depends On:** Task 4.1 ✅

**Description:**
Implement industry personalization with selector and dynamic content.

**Subtasks:**

**Industry Data (2 hours):**
- [x] ~~Create `packages/shared-types/src/industries.ts`~~ → Created at `apps/frontend/src/data/industries.ts` (Task 4.1)
- [x] **IMPORTANT:** Port industry data from wireframe `App.js` industries object ✅
- [x] Define Industry interface (`src/types/industry.ts`) ✅
- [x] Add industry data for: Default, Trades, Medical, Real Estate, Accounting, Legal, Retail, Transport ✅
- [x] Include: name, icon, hero text, service pitches, pain points, benefits ✅
- [x] Export all industry data ✅

**Industry Store (1 hour):**
- [x] Create `stores/industryStore.ts` (Zustand) ✅
- [x] Store selected industry ✅
- [x] Implement `setIndustry()` action ✅
- [x] Add localStorage persistence ✅
- [x] Default to 'default' industry ✅

**Industry Hook (30 min):**
- [ ] Create `hooks/useIndustry.ts` (skipped — `useIndustryStore()` used directly, same effect)

**Industry Selector Component (3-4 hours):**
- [x] Create `components/layout/IndustrySelector.tsx` ✅ (Task 4.1)
- [x] Fixed bar at top of page ✅
- [x] Show current industry with icon and name ✅
- [x] "Change" button opens dropdown ✅
- [x] Dropdown shows all industries with icons ✅
- [x] Click industry to select ✅
- [x] Persist selection ✅
- [x] Animate selection change — `@keyframes fadeIn` declared in IndustrySelector.tsx ✅
- [x] Style with brand colors (ochre, eucalyptus) ✅
- [x] Make responsive ✅
- [x] **IMPORTANT:** Preserve design from wireframe ✅

**Homepage with Personalization (3-4 hours):**
- [x] Create `pages/HomePage.tsx` ✅ (Task 4.1)
- [x] Hero section with industry-specific headline ✅
- [x] Service cards grid (IT, NBN, Mobile, CloudTalk) ✅
- [x] Each card shows industry-specific pitch ✅
- [x] Add industry-specific pain points section ✅
- [x] Add industry-specific benefits section ✅
- [x] Add CTA buttons ✅
- [x] ~~Style with Tailwind CSS~~ → inline styles (wireframe-matching) ✅
- [x] Make responsive — full mobile pass complete: industryFadeIn on all pages, responsive grids on NBNPage, Footer overflow fixed ✅

**Acceptance Criteria:**
- [x] Industry selector displays at top of page ✅
- [x] Shows current selected industry ✅
- [x] Can open dropdown to see all industries ✅
- [x] Can select different industry ✅
- [x] Selection persists across page reloads ✅
- [x] Homepage hero changes based on selected industry ✅
- [x] Service descriptions change based on selected industry ✅
- [x] Smooth transitions when changing industry — `key={selectedIndustry}` + `industryFadeIn` on all product/home pages ✅
- [x] Works on mobile, tablet, desktop (basic) ✅

---

### ✅ 4.4 Product Pages & Plan Selection
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P1 (High)
**Time Estimate:** 2-3 days
**Depends On:** Task 4.1 ✅, Task 4.2 ✅
**Completed:** February 25, 2026

**Description:**
Built all five product pages with live Splynx tariff data. NBNPage received the most investment — full
address availability check flow, equipment selector, plan categories, and dynamic pricing. All pages
use inline styles matching the existing design system.

**Data source:** `GET /api/products?productType=NBN` etc. → Splynx live tariffs via `splynx-tariffs.service.ts`

**Subtasks:**

**Shared Product Types & API Client (1 hour):**
- [x] Create `src/types/products.ts` — `Product`, `ProductsResponse` interfaces (matching backend response)
- [x] Create `src/api/products.ts` — `getNBNPlansApi()`, `getMobilePlansApi()`, `getCloudTalkPlansApi()`, `getITServicesPlansApi()` — `credentials: 'include'`

**NBN Plans Page (6-8 hours):**
- [x] Replace placeholder at `/nbn` with `pages/NBNPage.tsx`
- [x] Fetch NBN tariffs from `GET /api/products?productType=NBN`
- [x] 3-section layout: (1) Hero + address check card, (2) Equipment chooser, (3) Plan category tabs + cards
- [x] **Address availability check (pre-Task 5.3):**
  - [x] Single-field address autocomplete (Nominatim OpenStreetMap API, debounced 400ms, AU-only `countrycodes=au`)
  - [x] Street number extracted from `display_name` fallback when `addr.house_number` absent
  - [x] "Use My Location" button — Geolocation API + Nominatim reverse geocoding; AU country check
  - [x] Enter key: selects top suggestion and shows map (does not auto-trigger check)
  - [x] OpenStreetMap iframe embed with red pin marker shown on address select (pre- and post-check)
  - [x] Address confirmation chip: green (complete) / amber warning (missing suburb/state/postcode)
  - [x] "Check Availability" button — disabled if no address selected or address missing suburb/state/postcode
  - [x] Validation error messages surfaced inline
  - [x] **Real Leaptel qualification now live (March 12, 2026):**
    - [x] Two-step async flow: `searchAddressesApi` → locationId → `qualifyServiceApi`
    - [x] Spinner loading card with step-by-step status text (replaces simulated 1.5s delay)
    - [x] ✅ Available result: shows tech type (FTTP/FTTN/FTTB/HFC) + available speed tier chips
    - [x] ❌ Not available result: shows `reasonDescription` from Leaptel
    - [x] "Not found in database" (remote/rural address with 0 results) now shows same ❌ card with a helpful message
    - [x] `streetNumber` made optional in `NBNAddressSearchRequest` (street-level availability check works without a house number)
    - [x] No scroll-down after result — page stays in view
    - [x] `apps/frontend/src/api/nbn.ts` (new) — typed Leaptel client for frontend
- [x] **Equipment selector (Section 2):**
  - [x] Three options: Link (DrayTek Vigor 2135, $0 included), Link+ (TP-Link DR3650V-4G, recommended), BYO (-$10/mo)
  - [x] Link+ premium computed dynamically from live Splynx plan pairs (flatMap — avoids index-misalignment bug)
  - [x] Selected equipment filters visible plan cards
  - [x] "See plans with [equipment] ↓" scroll anchor
- [x] **Plan category tabs (Section 3):** Business, Power, Light, Wireless, Fibre
  - [x] Plans filtered by equipment type and category (speed-based thresholds)
  - [x] Category description updates dynamically
  - [x] Link+ plans show firewall feature callout chip
- [x] Plan cards: speed display (Fraunces font, dl/ul Mbps), price/mo, description, "Select Plan" / "✓ Added" CTA
- [x] Effective price calculation (BYO = plan price − $10)
- [x] Add to Cart: correct `type: 'NBN'`, speed + equipment metadata; "✓ Added" flash (1.5s then resets)
- [x] Smooth scroll to equipment section after successful address check
- [x] Industry-personalised hero headline (from `useIndustryStore`)
- [x] Loading, empty, error states (with Retry button)
- [x] Bottom CTA section (Talk to Us + View Bundles links)

**Mobile Plans Page (2-3 hours):**
- [x] Replace placeholder at `/mobile` with `pages/MobilePage.tsx`
- [x] Fetch Mobile tariffs from `GET /api/products?productType=MOBILE`
- [x] Display plan cards: data allowance, calls/SMS, price/mo, included features
- [x] "Add to Cart" per plan — `type: 'MOBILE'`
- [x] Industry-personalised hero
- [x] Loading, empty, error states

**CloudTalk Plans Page (2-3 hours):**
- [x] Replace placeholder at `/cloudtalk` with `pages/CloudTalkPage.tsx`
- [x] Fetch CloudTalk tariffs from `GET /api/products?productType=CLOUDTALK`
- [x] Display plan cards: extensions, features, price/mo
- [x] "Add to Cart" per plan — `type: 'CLOUDTALK'`
- [x] Industry-personalised hero
- [x] Loading, empty, error states

**IT Services Page (2-3 hours):**
- [x] Replace placeholder at `/it` with `pages/ITServicesPage.tsx`
- [x] Fetch IT Services tariffs from `GET /api/products?productType=IT_SERVICES`
- [x] Display service cards: service name, description, price/mo or setup fee
- [x] "Add to Cart" per service — `type: 'IT_SERVICES'`
- [x] Industry-personalised hero
- [x] Loading, empty, error states

**Build Your Bundle Page (2-3 hours):**
- [x] Replace placeholder at `/bundles` with `pages/BundlesPage.tsx`
- [x] Pre-configured bundles (NBN + Mobile, NBN + CloudTalk, full bundle, etc.)
- [x] Each bundle shows included plans, individual prices, bundle price, savings
- [x] "Add Bundle to Cart" — adds all bundle items to cartStore
- [x] Bundle pricing populated dynamically from live Splynx product data (no hardcoded prices)
- [x] Industry-personalised hero

**HomePage Demo → Real Products (30 min):**
- [x] Service card "Add to Cart" buttons on `HomePage.tsx` updated to link to product pages
  - NBN card → `/nbn`, Mobile → `/mobile`, CloudTalk → `/cloudtalk`, IT → `/it`

**App.tsx Route Update (15 min):**
- [x] Placeholder page components on `/nbn`, `/mobile`, `/cloudtalk`, `/it`, `/bundles` replaced with real pages

**Acceptance Criteria:**
- [x] Can browse NBN plans at `/nbn` with live Splynx data ✅
- [x] Can browse Mobile plans at `/mobile` with live Splynx data ✅
- [x] Can browse CloudTalk plans at `/cloudtalk` with live Splynx data ✅
- [x] Can browse IT Services at `/it` with live Splynx data ✅
- [x] Can view bundles at `/bundles` ✅
- [x] "Add to Cart" on each plan adds correct item to cart ✅
- [x] Cart drawer opens with correct plan details ✅
- [x] Can proceed from cart to checkout (existing "Proceed to Checkout" button) ✅
- [x] Industry hero text personalises per selected industry ✅
- [x] Loading / empty / error states handled ✅
- [x] TypeScript: 0 errors ✅

**Implementation Notes:**
- Products API backend (`GET /api/products`, `GET /api/products/:id`) was already built — no backend work needed
- Inline styles throughout (no Tailwind) matching existing design system
- NBN address qualification uses Nominatim (free, no API key) — Leaptel real qualification deferred to Task 5.3
- Bundle pricing calculated dynamically from live product data (no hardcoded prices)
- No Zustand store for products — fetch-on-mount, page-scoped local state
- `AddressMap` extracted as shared component inside NBNPage to avoid iframe duplication
- `linkPlusPremiumLabel` uses `flatMap` to keep `lp` reference in scope (avoids index-misalignment after `filter`)
- AU state abbreviations: full state name → ACT/NSW/NT/QLD/SA/TAS/VIC/WA lookup map

**Files Created:**
- `apps/frontend/src/types/products.ts`
- `apps/frontend/src/api/products.ts`
- `apps/frontend/src/pages/NBNPage.tsx`
- `apps/frontend/src/pages/MobilePage.tsx`
- `apps/frontend/src/pages/CloudTalkPage.tsx`
- `apps/frontend/src/pages/ITServicesPage.tsx`
- `apps/frontend/src/pages/BundlesPage.tsx`

**Files Modified:**
- `apps/frontend/src/App.tsx` — swap placeholder pages for real ones
- `apps/frontend/src/pages/HomePage.tsx` — service card CTAs → link to product pages

---

## 5️⃣ Backend & Splynx Integration (4 tasks)

**Current Status:** 🟢 In Progress — 75% Complete (3/4 tasks done)
**Priority:** P1 (High)
**Phase:** Week 4-7
**Progress:**
- ✅ Task 5.1: Splynx CRM Integration Service (8 points) - COMPLETE
- ✅ Task 5.2: Order Management Backend (13 points) - COMPLETE
- ✅ Task 5.3: Leaptel NBN API Integration (13 points) - COMPLETE
- 🔴 Task 5.4: CloudTalk Thirdlane PBX Integration (13 points) - To Do (blocked on 5.1 ✅)

### ✅ 5.1 Splynx CRM Integration Service
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P1 (High)
**Time Estimate:** 1-2 days
**Completed:** March 9, 2026

**Description:**
Splynx API integration for customer management, service provisioning, and payment account registration.

**Subtasks:**

**Setup:**
- [x] Splynx credentials in `.env` (SPLYNX_API_URL, SPLYNX_API_KEY, SPLYNX_API_SECRET)
- [x] Env validation in `config/env.ts`

**Splynx Services Service (`splynx-services.service.ts`):**
- [x] Base HTTP client with Basic Auth + 15 s timeout
- [x] `createInternetService()` — POST `/admin/services/internet`
- [x] `getInternetService()` — GET `/admin/services/internet/{id}`
- [x] `updateInternetService()` — PUT + re-fetch (Splynx PUT returns null)
- [x] Retry interceptor with `_retryCount` (3 retries, 5xx + 429)
- [x] Structured error handling (401/403/422/network)

**Splynx Customer Service (`splynx-customer.service.ts`):**
- [x] `setupPaymentMethod()` — POST `/admin/customers/customer/{id}/payment-accounts`
  - Stores Stripe Customer ID as `credit_card` token in Splynx billing tab
  - Non-critical: logs warning and continues on failure

**Webhook Integration (`webhooks.controller.ts`):**
- [x] `createSplynxServiceForOrder()` — called on `payment_intent.succeeded`
  - Reads `splynxTariffId` from order item metadata
  - Creates internet service via `splynxServicesService.createInternetService()`
  - Persists `splynxServiceId` on the Order record
  - Non-critical: idempotent (skips if already set), logs on failure

**Frontend — tariff metadata (`NBNPage`, `MobilePage`, `CloudTalkPage`, `ITServicesPage`):**
- [x] `splynxTariffId: String(plan.id)` added to cart item metadata on "Add to Cart"

**Signup Flow Integration (`signup.controller.ts`):**
- [x] `splynxCustomerService.setupPaymentMethod()` called after Stripe Customer creation

**Acceptance Criteria:**
- [x] Splynx internet service created on payment success
- [x] Splynx service ID saved to Order record in database
- [x] Stripe Customer ID registered as payment account in Splynx billing tab
- [x] `splynxTariffId` propagated from all product pages through cart → order item metadata
- [x] All Splynx calls non-critical (warn + continue, never block payment flow)
- [x] Retry logic on transient failures (3 attempts)

---

### ✅ 5.2 Order Management Backend
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P0 (Critical)
**Time Estimate:** 2-3 days
**Depends On:** Task 2.1, 2.2
**Completed:** February 24, 2026

**Description:**
Build complete order management system with workflow engine.

**Subtasks:**

**Order Service (4-5 hours):**
- [x] Create `services/order.service.ts`
- [x] Implement `createOrder()` method
- [x] Implement `getOrders()` method (list with filters)
- [x] Implement `getOrderById()` method
- [x] Implement `updateOrderStatus()` method
- [x] Implement `cancelOrder()` method
- [x] Generate unique order numbers (`ORD-YYYYMMDD-XXXX`)
- [x] Calculate pricing (subtotal, tax 10%, total) — GST-inclusive
- [x] Create order items from cart
- [x] Link order to customer

**Order Workflow Service (5-6 hours):**
- [x] Create `services/order-workflow.service.ts`
- [x] Define status transitions for each product type
- [x] NBN workflow: SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED → APPOINTMENT_SCHEDULED → TECH_VISIT_COMPLETE → PENDING_ACTIVATION → ACTIVATED → COMPLETE
- [x] Simple workflow (MOBILE/CLOUDTALK/IT_SERVICES): SUBMITTED → PROVISIONING → COMPLETE
- [x] EXCEPTION state reachable from all active stages (catch-all); resolves to CANCELLED
- [x] QUALIFICATION_FAILED → EXCEPTION (not dead-end)
- [x] Implement `transitionStatus()` method with validation
- [x] Reject invalid status transitions
- [x] Log all status changes to OrderStatusHistory
- [x] Handle exceptions (throws on invalid transition)

**Order Controller (2-3 hours):**
- [x] Create `controllers/order.controller.ts`
- [x] Create `POST /api/orders` endpoint (create order)
- [x] Create `GET /api/orders` endpoint (list orders with pagination)
- [x] Create `GET /api/orders/:id` endpoint (get order details + allowedTransitions)
- [x] Create `PATCH /api/orders/:id/status` endpoint
- [x] Create `DELETE /api/orders/:id` endpoint (cancel — never hard-deletes)
- [x] Add authentication middleware (`requireAuth` on all routes)
- [x] Add validation (productType, items array, per-item name/price/quantity)

**Order Routes (30 min):**
- [x] Updated `routes/order.routes.ts` — `requireAuth` on all 5 routes
- [x] Routes already registered in `routes/index.ts`

**Acceptance Criteria:**
- [x] Can create order from cart
- [x] Order number generated automatically
- [x] Order linked to customer
- [x] Order items created correctly
- [x] Pricing calculated correctly
- [x] Can list orders with filters (status, product type)
- [x] Can get order details
- [x] Can update order status
- [x] Status transitions validated
- [x] Invalid transitions rejected
- [x] Status history logged
- [x] Can cancel order
- [x] All endpoints protected (require auth)
- [x] 91/91 automated tests passing (`node scripts/order-tests.js`)

---

### ✅ 5.3 Leaptel NBN API Integration
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P0 (Critical)
**Time Estimate:** 2-3 days
**Completed:** March 6, 2026

**Description:**
Integrate with Leaptel wholesale NBN API for address search, qualification, and ordering.

**Subtasks:**

**Setup (30 min):**
- [x] Add Leaptel credentials to `.env`
- [x] Update env validation
- [x] SSL uses native `fetch` (no `rejectUnauthorized: false` bypass needed)

**Leaptel Service (5-6 hours):**
- [x] `services/leaptel.service.ts` — functional-style, native fetch, Basic Auth
- [x] Implement base HTTP client with Basic Auth
- [x] Implement `searchAddresses()` method
- [x] Implement `qualifyService()` method
- [x] Implement `placeOrder()` method (best-effort — endpoint path pending Leaptel API docs)
- [x] Parse Leaptel multi-provider responses to GoEmu format
- [x] Error handling (400 with partial data, non-OK responses)
- [x] Logging via `writeLog()`
- [x] Logic preserved from wireframe `server.js`

**NBN Controller (2-3 hours):**
- [x] `controllers/leaptel.controller.ts` — all 4 handlers
- [x] `POST /api/nbn/address-search` — no auth (pre-signup UX)
- [x] `POST /api/nbn/qualify` — no auth (pre-signup UX)
- [x] `POST /api/nbn/orders` — requires auth, uses nbnService orchestration
- [x] Field validation on all endpoints
- [x] `requireAuth` middleware on orders endpoint

**NBN Service (2-3 hours):**
- [x] `services/nbn.service.ts` — class-based business logic layer
- [x] `saveQualification()` — persists NBNQualification to DB (tech type, speed tiers, provider data JSON)
- [x] `createNBNOrder()` — full workflow: SUBMITTED → QUALIFYING → QUALIFIED → PENDING_ACTIVATION | APPOINTMENT_REQUIRED
- [x] Re-validates address with Leaptel on order placement
- [x] DB save is non-critical (logs warn, continues on failure)
- [x] Leaptel placeOrder is best-effort (logs warn, GoEmu order succeeds regardless)

**NBN Routes (30 min):**
- [x] `routes/leaptel.routes.ts` — Swagger JSDoc on all 3 active routes
- [x] Routes registered at `/api/nbn` in `routes/index.ts`

**Testing (manual — March 6, 2026):**
- [x] `POST /api/nbn/orders` without auth → 401 ✅
- [x] `POST /api/nbn/orders` authenticated + missing fields → 400 + field list ✅
- [x] `POST /api/nbn/qualify` with `LOC000174956314` → 200 + 4 speed tiers (FTTB) ✅
- [x] `POST /api/nbn/orders` `existingInfra: true` → 201, status `PENDING_ACTIVATION` ✅
  - statusHistory: SUBMITTED → QUALIFYING → QUALIFIED → PENDING_ACTIVATION ✅
  - NBNQualification saved to DB (technology, speedTiers, providerData) ✅
- [x] `POST /api/nbn/orders` `existingInfra: false` → 201, status `APPOINTMENT_REQUIRED` ✅
- [x] TypeScript: 0 errors ✅
- [x] Frontend address check connected to real Leaptel API (March 12, 2026) ✅

**Acceptance Criteria:**
- [x] SSL connection works without bypass
- [x] Can qualify address — returns technology type and speed tiers ✅
- [x] Qualification results saved to database ✅
- [x] Can place NBN order — order created in GoEmu DB ✅
- [x] Full NBN workflow transitions logged to OrderStatusHistory ✅
- [x] Errors handled gracefully ✅
- [x] Address search wired end-to-end from NBNPage frontend ✅
- [ ] Provider order ID stored: pending Leaptel placeOrder endpoint confirmation

---

### 🔴 5.4 CloudTalk Thirdlane PBX Integration
**Status:** 🔴 To Do
**Story Points:** 13
**Priority:** P1 (High)
**Time Estimate:** 2-3 days

**Description:**
Integrate with Thirdlane PBX API for VoIP/CloudTalk service provisioning.

**Subtasks:**

**Setup (30 min):**
- [ ] Add Thirdlane credentials to `.env`
- [ ] Update env validation

**Thirdlane Service (5-6 hours):**
- [ ] Create `services/integrations/thirdlane.service.ts`
- [ ] Implement base HTTP client with Basic Auth
- [ ] Implement `createTenant()` method
- [ ] Implement `getTenant()` method
- [ ] Implement `createExtension()` method
- [ ] Implement `updateExtension()` method
- [ ] Implement `deleteExtension()` method
- [ ] Implement `getExtensions()` method
- [ ] Implement `getCallHistory()` method
- [ ] Add error handling and retries
- [ ] **IMPORTANT:** Preserve logic from wireframe `server.js` (lines 860-1133)

**CloudTalk Controller (2-3 hours):**
- [ ] Create `controllers/cloudtalk.controller.ts`
- [ ] Create `GET /api/cloudtalk/plans` endpoint
- [ ] Create `POST /api/cloudtalk/activate` endpoint
- [ ] Create `GET /api/cloudtalk/tenants/:id/extensions` endpoint
- [ ] Create `POST /api/cloudtalk/tenants/:id/extensions` endpoint
- [ ] Create `PUT /api/cloudtalk/tenants/:id/extensions/:extId` endpoint
- [ ] Create `DELETE /api/cloudtalk/tenants/:id/extensions/:extId` endpoint

**CloudTalk Routes (30 min):**
- [ ] Create `routes/cloudtalk.routes.ts`
- [ ] Register routes in server.ts

**Acceptance Criteria:**
- [ ] Can create PBX tenant
- [ ] Can create extensions
- [ ] Can update extensions
- [ ] Can delete extensions
- [ ] Can list extensions
- [ ] Can retrieve call history
- [ ] Errors handled properly
- [ ] Retries work

---

## 6️⃣ Supplier API Integration (Backend) (3 tasks)

**Current Status:** 🔴 Not Started
**Priority:** P2 (Medium)
**Phase:** Week 5-7

### 🔴 6.1 Mobile Services Backend
**Status:** 🔴 To Do
**Story Points:** 8
**Priority:** P2 (Medium)
**Time Estimate:** 1-2 days

**Description:**
Build mobile services backend endpoints and plan management.

**Subtasks:**
- [ ] Create `controllers/mobile.controller.ts`
- [ ] Create `services/mobile.service.ts`
- [ ] Create `GET /api/mobile/plans` endpoint
- [ ] Create `POST /api/mobile/activate` endpoint
- [ ] Define mobile plans data (if not from external API)
- [ ] Store mobile service data
- [ ] Add authentication
- [ ] Add validation

**Acceptance Criteria:**
- [ ] Can retrieve mobile plans
- [ ] Can activate mobile service
- [ ] Service data stored in database

---

### 🔴 6.2 IT Services Backend (Microsoft 365)
**Status:** 🔴 To Do
**Story Points:** 8
**Priority:** P2 (Medium)
**Time Estimate:** 1-2 days

**Description:**
Build IT services backend with optional CIPP integration for Microsoft 365.

**Subtasks:**
- [ ] Create `controllers/it-services.controller.ts`
- [ ] Create `services/it-services.service.ts`
- [ ] Create `GET /api/it-services` endpoint
- [ ] Create `POST /api/it-services/activate` endpoint
- [ ] Define IT service offerings (M365, E-Protect, E-Backup, E-Pass)
- [ ] Store IT service data
- [ ] (Optional) Create `services/integrations/cipp.service.ts`
- [ ] (Optional) Integrate CIPP for M365 provisioning
- [ ] **REFERENCE:** Wireframe `server.js` (lines 1434-1472)

**Acceptance Criteria:**
- [ ] Can list IT services
- [ ] Can activate IT services
- [ ] Services stored in database
- [ ] (Optional) CIPP integration works

---

### 🔴 6.3 Service Bundles Backend
**Status:** 🔴 To Do
**Story Points:** 5
**Priority:** P2 (Medium)
**Time Estimate:** 1 day

**Description:**
Create pre-configured service bundles with discounted pricing.

**Subtasks:**
- [ ] Create `controllers/bundles.controller.ts`
- [ ] Create `services/bundles.service.ts`
- [ ] Create `GET /api/bundles` endpoint
- [ ] Define bundle configurations
- [ ] Calculate bundle pricing with discounts
- [ ] Add to cart as bundle

**Acceptance Criteria:**
- [ ] Can list bundles
- [ ] Bundles show savings
- [ ] Can add bundle to cart

---

## 7️⃣ Order Status & Customer Dashboard (3 tasks)

**Current Status:** ✅ Complete (3/3)
**Priority:** P1 (High)
**Phase:** Week 7-8
**Progress:**
- ✅ Task 7.1: Customer Orders List Page (8 points) - COMPLETE
- ✅ Task 7.2: Order Details Page (8 points) - COMPLETE
- ✅ Task 7.3: Admin Order Management Dashboard (13 points) - COMPLETE

### ✅ 7.1 Customer Orders List Page
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P1 (High)
**Time Estimate:** 1-2 days
**Depends On:** Task 5.2 ✅
**Completed:** February 24, 2026

**Description:**
Customer-facing orders list page with status/product-type filters, pagination, and inline cancel for SUBMITTED orders.

**Subtasks:**
- [x] Create `apps/frontend/src/types/orders.ts` — Order, OrderItem, OrdersListResponse, OrderFilters interfaces
- [x] Create `apps/frontend/src/api/orders.ts` — `getOrdersApi()` (with filter URLSearchParams) + `cancelOrderApi()` — `credentials: 'include'` on all fetch calls
- [x] Create `pages/OrdersPage.tsx`
- [x] Fetch orders from `GET /api/orders` with filters
- [x] Display orders as cards (orderNumber, status badge, product type badge, item count, total, date)
- [x] Status badges with colour-coded styles (7 states mapped)
- [x] Product type badges with colour-coded styles (NBN, MOBILE, CLOUDTALK, IT_SERVICES)
- [x] Filter bar: Status dropdown + Product Type dropdown
- [x] Filter change resets page to 1
- [x] Pagination: Previous / Next buttons + "Page X of Y" label
- [x] Cancel Order button — visible only on SUBMITTED orders
- [x] Inline cancel: success banner (3s auto-dismiss), error shown below card
- [x] Empty state when no orders match filters
- [x] Loading skeleton / error state
- [x] Back to Dashboard link
- [x] Register `/orders` protected route in `App.tsx`
- [x] Dashboard Orders quick card linked to `/orders`

**Acceptance Criteria:**
- [x] Can view all orders ✅
- [x] Can filter by status ✅
- [x] Can filter by product type ✅
- [x] Pagination works (Next/Prev, page reset on filter change) ✅
- [x] Cancel SUBMITTED order → success banner, order shows CANCELLED ✅
- [x] Cancel button hidden on CANCELLED / COMPLETE orders ✅
- [x] Empty state shown when no orders match filter ✅
- [x] Back to Dashboard link works ✅
- [x] TypeScript: 0 errors ✅

**Implementation Notes:**
- Local state only (no Zustand store) — filter/pagination state is page-scoped
- Card rows (not `<table>`) — consistent with existing UI, better mobile compatibility
- `pageSize` fixed at 10 — matches backend default
- Inline styles throughout matching existing design system (no Tailwind)
- Cancel available from list (SUBMITTED only) — avoids needing a detail page for common quick action

**Files Created:**
- `apps/frontend/src/types/orders.ts`
- `apps/frontend/src/api/orders.ts`
- `apps/frontend/src/pages/OrdersPage.tsx`

**Files Modified:**
- `apps/frontend/src/App.tsx` — `/orders` protected route added
- `apps/frontend/src/pages/DashboardPage.tsx` — Orders quick card links to `/orders`

---

### ✅ 7.2 Order Details Page
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P1 (High)
**Completed:** March 4, 2026
**Depends On:** Task 7.1

**Description:**
Detailed order view with visual status timeline, items breakdown, pricing, and cancel action. Also delivered 10-minute inactivity session timeout with warning modal as a UX enhancement.

**Subtasks:**
- [x] Create `pages/OrderDetailsPage.tsx`
- [x] Fetch order details via `GET /api/orders/:id` (`getOrderApi()`)
- [x] Display order header (number, date, status + product type badges)
- [x] Display order reference grid (order number, service type, placed date, last updated)
- [x] Display order items list with quantity × unit price
- [x] Display pricing breakdown (subtotal, GST 10%, total)
- [x] Display visual status timeline (NBN workflow vs SIMPLE workflow, step states: completed/active/pending/failed/warning)
- [x] Add "Cancel Order" button with `window.confirm` guard (SUBMITTED status only)
- [x] Add "Contact Support" link
- [x] Styled with GoEmu design tokens (Fraunces + DM Sans, ochre/sand/charcoal)
- [x] "View details →" link added to each OrdersPage card

**UX Enhancements (delivered alongside):**
- [x] Inactivity session timeout — 10 min configurable, 2 min warning modal with countdown
- [x] `useInactivityTimer` hook — tracks mousemove/mousedown/keydown/scroll/touchstart
- [x] `InactivityWarningModal` — "Stay Logged In" / "Sign Out Now" buttons, m:ss countdown
- [x] `InactivityGuard` — mounted globally in App.tsx; covers public + protected pages; redirects to `/login` (protected) or `/` (public) on timeout
- [x] Red sign-out buttons with hover across all authenticated pages (Dashboard, Profile, Orders, OrderDetails)
- [x] Hover effects on all interactive elements (buttons, cards, links)
- [x] `window.confirm` on all logout actions
- [x] Back-to-dashboard link moved to page top (was hidden by CartBanner)
- [x] OrdersPage pagination bottom padding fix (CartBanner overlap)

**Sections:**
- Order Header (number, badges, total, date)
- Order Reference Grid
- Status Timeline (visual, workflow-aware)
- Items Ordered
- Pricing Breakdown
- Notes (if present)
- Actions (Cancel, Support)

**Acceptance Criteria:**
- [x] Shows all order information
- [x] Status timeline is visual and clear (NBN: 9 steps / SIMPLE: 3 steps)
- [x] Can cancel order if status allows (SUBMITTED or CANCELLED in allowedTransitions)
- [x] Confirmation before cancel
- [x] Terminal states (CANCELLED, FAILED, EXCEPTION, QUALIFICATION_FAILED) shown correctly
- [x] Session inactivity timeout warns user with countdown then auto-logs out

---

### ✅ 7.3 Admin Order Management Dashboard
**Status:** ✅ Complete
**Story Points:** 13
**Priority:** P2 (Medium)
**Completed:** 2026-03-10
**Depends On:** Task 5.2 ✅ — delivered together with Task 3.6 (shared admin auth layer)

**Description:**
Full admin panel for managing orders, customers, and reviewing dashboard metrics. Built on top of the session-based admin auth introduced in Task 3.6.

**Implementation Notes:**
- Delivered as a multi-page admin app: `/admin/login` → `/admin` (dashboard) → `/admin/approvals` → `/admin/orders`
- Admin auth: session-based (Splynx admin credentials) — shared with Task 3.6
- CORS updated: added `PATCH` method to allow status overrides

**Subtasks Completed:**

**Admin Backend:**
- [x] `apps/backend/src/controllers/admin.controller.ts` — 4 endpoints, all `requireAdminAuth`
- [x] `GET /api/admin/orders` — paginated, filterable by status/productType/customerId/search
- [x] `PATCH /api/admin/orders/:id/status` — admin status override with workflow history logging
- [x] `GET /api/admin/customers` — paginated, filterable by splynxStatus
- [x] `GET /api/admin/stats` — dashboard metrics (totals, revenue, breakdowns, recent 10 orders)
- [x] `apps/backend/src/routes/admin.routes.ts` — full Swagger JSDoc on all endpoints

**Admin Layout:**
- [x] `apps/frontend/src/pages/admin/AdminLayout.tsx` — sidebar with Dashboard/Approvals/Orders nav, Splynx session check, sign-out

**Admin Login Page:**
- [x] `apps/frontend/src/pages/admin/AdminLoginPage.tsx` — Splynx admin credential form, redirects to `/admin` on success

**Admin Dashboard Home:**
- [x] `apps/frontend/src/pages/admin/AdminDashboardPage.tsx`
- [x] Stat cards: Total Orders, Customers, Revenue, Approvals alert
- [x] "Orders by Status" and "Orders by Type" breakdown panels with mini bar charts
- [x] Recent 10 orders table with status/type chips + Splynx ID link

**Admin Orders Page:**
- [x] `apps/frontend/src/pages/admin/AdminOrdersPage.tsx`
- [x] Paginated orders list (25/page) across all customers
- [x] Filters: status dropdown, product type dropdown, order number search
- [x] Status update modal: select new status + optional notes → `PATCH /api/admin/orders/:id/status`
- [x] CSV export of current filtered view
- [x] Status and type colour chips, Splynx customer link

**Acceptance Criteria — all met:**
- [x] Only authenticated admin session can access admin pages (redirect to `/admin/login`)
- [x] Can view all orders from all customers with pagination + filters
- [x] Can update order status (any valid transition, logged to order history)
- [x] Can search orders by order number
- [x] Dashboard shows live statistics (orders, revenue, customer count, breakdowns)
- [x] Approvals count shown on dashboard with alert card and link

**QA Test Commands:**
```bash
# 1. POST /api/admin/auth/login { username, password } → 200 + session cookie
# 2. GET /api/admin/stats → dashboard metrics
# 3. GET /api/admin/orders?status=SUBMITTED&page=1&pageSize=10
# 4. PATCH /api/admin/orders/:id/status { status: 'QUALIFYING', notes: 'QA test' }
# 5. GET /api/admin/customers?splynxStatus=new
# 6. GET /api/admin/orders (no session) → 401
```

**Files Created/Modified:**
- `apps/backend/src/controllers/admin.controller.ts` ✨ new
- `apps/backend/src/routes/admin.routes.ts` ✨ new
- `apps/frontend/src/pages/admin/AdminLayout.tsx` ✨ new
- `apps/frontend/src/pages/admin/AdminLoginPage.tsx` ✨ new
- `apps/frontend/src/pages/admin/AdminDashboardPage.tsx` ✨ new
- `apps/frontend/src/pages/admin/AdminOrdersPage.tsx` ✨ new
- `apps/backend/src/server.ts` modified (PATCH added to CORS)
- `apps/frontend/src/App.tsx` modified (admin routes added)

---

## 8️⃣ Stripe Payment Integration (3 tasks)

**Current Status:** 🟢 In Progress (2/3 Complete)
**Priority:** P0 (Critical)
**Phase:** Week 9-10
**Progress:**
- ✅ Task 8.1: Stripe Backend Integration (13 points) - COMPLETE
- ✅ Task 8.2: Stripe Payment Form — CheckoutPage (8 points) - COMPLETE
- ✅ Task 8.3: Link Stripe Payment to Splynx (5 points) - COMPLETE

**Note:** The Stripe payment setup flow (client-side `stripe.createPaymentMethod()` tokenization,
server-side Stripe Customer creation, and PaymentMethod attachment as default) is implemented as
part of **Task 3.5 Signup Wizard**. Tasks 8.1–8.3 below cover the remaining payment scenarios:
one-off charges, webhooks, and linking existing Stripe customers back to Splynx.

### ✅ 8.1 Stripe Backend Integration
**Status:** ✅ Done
**Story Points:** 13
**Priority:** P0 (Critical)
**Completed:** 2026-03-03

**Description:**
Integrate Stripe for payment processing with payment intents and webhooks.

**Subtasks:**

**Setup:**
- [x] Stripe account configured (test/sandbox mode)
- [x] API keys in `.env`: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- [x] `stripe` npm package already installed (from Task 3.5)
- [x] `STRIPE_WEBHOOK_SECRET` added to env validation with startup warning
- [x] `dotenv.config({ override: true })` — ensures `.env` always wins over shell env vars

**Stripe Service (`stripe.service.ts`):**
- [x] `createCustomer()` — already existed from Task 3.5
- [x] `attachPaymentMethod()` — already existed from Task 3.5
- [x] `createPaymentIntent(amountCents, currency, stripeCustomerId, metadata?)` — one-off charge
- [x] `retrievePaymentIntent(paymentIntentId)` — fetch current PI status from Stripe
- [x] `getPaymentMethod(paymentMethodId)` — retrieve PaymentMethod details
- [x] `constructWebhookEvent(payload, signature, secret)` — synchronous signature verification

**Payments Controller (`payments.controller.ts`):**
- [x] `POST /api/payments/create-intent` — validates orderId, checks customer ownership, verifies stripeCustomerId, idempotent (returns existing PENDING intent if exists), creates PaymentIntent + PENDING Payment record, returns `{ clientSecret, paymentId }`
- [x] `POST /api/payments/confirm` — re-fetches PI from Stripe, maps status (succeeded→SUCCESS, canceled→FAILED, else PROCESSING), updates Payment record, sets `paidAt` on SUCCESS
- [x] `GET /api/payments/:id` — retrieves Payment record scoped to authenticated customer
- [x] All endpoints require authentication via `requireAuth` middleware

**Webhook Handler (`webhooks.controller.ts`):**
- [x] `POST /api/webhooks/stripe` — public endpoint, no session auth
- [x] Stripe signature verification via `constructWebhookEvent()` — returns 400 on invalid sig
- [x] `payment_intent.succeeded` → Payment → SUCCESS, `paidAt` set; SIMPLE orders (MOBILE/CLOUDTALK/IT_SERVICES) auto-advance SUBMITTED → PROVISIONING
- [x] `payment_intent.payment_failed` → Payment → FAILED; order status unchanged (staff resolves)
- [x] Always responds 200 to Stripe (prevents infinite retries on unhandled events)
- [x] NBN orders NOT auto-advanced (manual workflow path)

**Routes:**
- [x] `routes/payments.routes.ts` — Swagger JSDoc on all 3 endpoints, `requireAuth` via `router.use()`
- [x] `routes/webhooks.routes.ts` — Swagger JSDoc, no auth
- [x] `server.ts` — webhook route registered with `express.raw()` BEFORE `express.json()` (critical for raw body signature verification); webhook routes mounted directly on `app`, not via routes index
- [x] `routes/index.ts` — payments routes mounted at `/api/payments`

**Testing (automated — `scripts/payment-tests.js`):**
- [x] TC-01: Auth guards — unauthenticated → 401 on all 3 endpoints
- [x] TC-02: Validation — missing/invalid orderId → 400/404
- [x] TC-03: Validation — missing/unknown paymentIntentId → 400/4xx
- [x] TC-04: Validation — non-existent payment ID → 404
- [x] TC-05: No stripeCustomerId on customer → 400 "No Stripe customer linked"
- [x] TC-08: Webhook — missing stripe-signature → 400; invalid signature → 400
- [ ] TC-06: Happy path — create PaymentIntent, get clientSecret (requires signup-wizard account with stripeCustomerId)
- [ ] TC-07: Idempotency — same order returns existing clientSecret (requires stripeCustomerId)
- [ ] TC-09: Full webhook event flow (requires Stripe CLI: `stripe listen --forward-to localhost:3002/api/webhooks/stripe`)

**Test results: 20 passed, 0 failed, 5 skipped** (skipped require Stripe-linked test account)

**Acceptance Criteria:**
- [x] Can create payment intent
- [x] Can confirm payment (sync status from Stripe)
- [x] Payment records stored in database (PENDING → SUCCESS/FAILED)
- [x] Webhooks work correctly — accepted with `{"received":true}`
- [x] Webhook signatures verified — invalid signatures rejected with 400
- [x] Payment success updates order status (SIMPLE: SUBMITTED → PROVISIONING)
- [x] Payment failure handled gracefully (Payment→FAILED, no order change)
- [ ] Customers notified of payment status (deferred — no email on payment events yet)

**Implementation Notes:**
- Raw body for webhook sig verification: `express.raw({ type: 'application/json' })` must precede `express.json()` in `server.ts`
- `dotenv.config({ override: true })` prevents stale shell env vars from silently overriding `.env` values on tsx watch restarts
- `.env` inline comments (`KEY=value  # comment`) are stripped by dotenv but NOT by naive `=`-split parsers — fixed in test scripts
- Stripe API version in use: `2026-02-25.clover`
- Local webhook test: `node scripts/webhook-send-test.js` (no Stripe CLI required)

---

### ✅ 8.2 Stripe Payment Form — CheckoutPage (Frontend)
**Status:** ✅ Complete
**Story Points:** 8
**Priority:** P0 (Critical)
**Completed:** 2026-03-03
**Depends On:** Task 8.1 ✅

**Description:**
Authenticated returning-customer checkout at `/checkout`. Detects saved card on file and allows
one-click payment, or fall-through to a new CardElement form.

**Subtasks:**

**Setup:**
- [x] `@stripe/stripe-js`, `@stripe/react-stripe-js` already installed (Task 3.5)
- [x] `VITE_STRIPE_PUBLISHABLE_KEY` in `.env` (Task 3.5)
- [x] `<Elements stripe={stripePromise}>` wraps `PaymentFormInner` inside `CheckoutPage`

**Backend additions (payments.controller.ts):**
- [x] `GET /api/payments/method` (`getMethod`) — returns `{ hasMethod, paymentMethodId?, card? }`; returns `paymentMethodId: pm.id` so frontend can pass directly to `stripe.confirmCardPayment()`
- [x] `POST /api/payments/method` (`setMethod`) — attaches a new Stripe PaymentMethod as default for the customer; used by Dashboard PaymentSetup section
- [x] `POST /api/payments/create-intent` — existing endpoint; no auto-create Stripe Customer (removed); hard 400 if no `stripeCustomerId` on account

**Frontend API (api/payments.ts):**
- [x] `getPaymentMethodApi()` — `GET /api/payments/method`
- [x] `setPaymentMethodApi({ paymentMethodId })` — `POST /api/payments/method`
- [x] `createPaymentIntentApi({ orderId })` — `POST /api/payments/create-intent`
- [x] `PaymentMethodResponse` interface with `paymentMethodId?: string`

**CheckoutPage (`pages/CheckoutPage.tsx`):**
- [x] Two-column layout: `CartSummary` (left) + `PaymentFormInner` (right)
- [x] Cart-empty guard: redirects to `/` if cart empty (skipped after success)
- [x] `PaymentFormInner` loads saved card via `getPaymentMethodApi()` on mount
- [x] Saved card chip: brand label + `•••• last4` + expiry + "Use a different card →" link
- [x] New card form: Name on card input + `<CardElement>` + "← Use my saved card" link (if card on file)
- [x] Submit branches: saved card path skips `createPaymentMethod`, uses `paymentMethodId` directly; new card path tokenises with `stripe.createPaymentMethod()`
- [x] Both paths: `createOrderApi` → `createPaymentIntentApi` → `stripe.confirmCardPayment`
- [x] Success screen: green tick, order number badge, "View My Orders →" button
- [x] Error handling: `setError` (banner above form) for order/intent failures; `setCardError` (below card) for Stripe decline errors
- [x] Protected route (requires authenticated session with `stripeCustomerId`)

**Acceptance Criteria:**
- [x] Authenticated user with saved card sees card chip on load (no card entry needed)
- [x] "Pay A$X.XX →" submits and reaches success screen
- [x] "Use a different card" shows `CardElement`; "← Use my saved card" returns to chip
- [x] User with no saved card sees `CardElement` directly
- [x] Test card `4242 4242 4242 4242` — payment succeeds
- [x] Declined card `4000000000000002` — inline error, form stays open
- [x] Empty cart redirects to `/`
- [x] Loading state shown while fetching saved card and during payment processing

---

### ✅ 8.3 Link Stripe Payment to Splynx
**Status:** ✅ Complete
**Story Points:** 5
**Priority:** P1 (High)
**Time Estimate:** 1 day
**Depends On:** Task 8.1 ✅, Task 5.1 ✅
**Completed:** March 9, 2026

**Description:**
Link Stripe customers and payment events to Splynx CRM so billing is unified.

**Subtasks:**
- [x] `splynxCustomerService.setupPaymentMethod()` — registers Stripe Customer ID as `credit_card` token in Splynx payment-accounts API
- [x] Called in `signup.controller.ts` after Stripe Customer creation (non-critical, continues on failure)
- [x] `createSplynxServiceForOrder()` in `webhooks.controller.ts` — provisions Splynx internet service on `payment_intent.succeeded`
- [x] `splynxServiceId` persisted on Order record after service creation
- [x] Payment status synced via existing `payment_intent.succeeded` → `PaymentStatus.SUCCESS` flow (Task 8.1)

**Acceptance Criteria:**
- [x] Stripe customer linked to Splynx customer (payment account created)
- [x] Splynx internet service provisioned when payment succeeds
- [x] Service ID stored on Order for future management (suspend/cancel)
- [x] All Splynx calls non-critical — payment flow never blocked by CRM failures

---

## 9️⃣ Testing, CI & Deployment (2 tasks)

**Current Status:** 🟡 In Progress (9.1 complete, 9.2 remaining)
**Priority:** P0 (Critical)
**Phase:** Week 11-14

### ✅ 9.1 Testing & Quality Assurance
**Status:** ✅ Complete
**Story Points:** 21
**Priority:** P0 (Critical)
**Completed:** March 27, 2026

**Description:**
Full automated test suite built from scratch using Vitest (backend + frontend) and Supertest (HTTP integration). All external services mocked — no database, Redis, or running server required. Tests run fully offline in ~3.5 seconds.

**What was delivered:**

**Infrastructure (backend):**
- [x] `vitest` + `@vitest/coverage-v8` + `supertest` installed in `apps/backend`
- [x] `apps/backend/vitest.config.ts` — node environment, setupFiles, coverage thresholds (70% lines + functions)
- [x] `apps/backend/src/__tests__/setup.ts` — sets all env vars; no `.env` file needed to run tests
- [x] `apps/backend/src/__tests__/helpers/prisma-mock.ts` — reusable typed Prisma mock factory
- [x] `apps/backend/src/__tests__/helpers/test-app.ts` — `createTestApp()` with MemoryStore session (no Redis)

**Unit Tests — Backend (81 tests across 2 files):**
- [x] `order-workflow.service.test.ts` — 54 tests: all NBN + SIMPLE workflow transitions, valid/invalid path validation, DB write/no-write on transition, `logStatusChange` null fromStatus
- [x] `order.service.test.ts` — 27 tests: GST pricing (subtotal/tax/total), pagination clamping, customer scope enforcement, `updateOrderStatus` delegation, `cancelOrder` terminal guard

**Integration Tests — Backend (59 tests across 2 files):**
- [x] `auth.routes.test.ts` — 20 tests: login (200/400/401/500), GET /me (401/200), logout (200 even if revocation fails), register (201/400 validations/409 conflict/201 non-critical DB failure)
- [x] `orders.routes.test.ts` — 39 tests: list (filters, invalid params, 500), get by id (200 with allowedTransitions/404), create (201/all validation errors/500), PATCH status (200/400/404/invalid transition), DELETE cancel (200/404/400 terminal)

**Infrastructure (frontend):**
- [x] `vitest` + `@vitest/coverage-v8` + `@testing-library/react` + `@testing-library/jest-dom` + `jsdom` installed
- [x] `apps/frontend/vite.config.ts` updated — import from `vitest/config`, test block added (jsdom, 60% thresholds)
- [x] `apps/frontend/src/__tests__/setup.ts` — jest-dom matchers + localStorage stub for Zustand persist

**Unit Tests — Frontend (33 tests across 2 files):**
- [x] `authStore.test.ts` — 13 tests: initial state, login (loading→authenticated, sets customer, calls API, re-throws on failure, clears previous error), logout (best-effort), checkAuth (loading→authenticated/unauthenticated), clearError
- [x] `cartStore.test.ts` — 20 tests: addItem (new/duplicate increment), removeItem, updateQuantity (removes at ≤0), clearCart, getTotal, getItemCount, openCart/closeCart

**Root scripts:**
- [x] `npm test` from monorepo root runs backend (140) then frontend (33) — 173/173 passing
- [x] `npm run test:backend` / `npm run test:frontend` / `npm run test:coverage` scripts added

**Documentation:**
- [x] `docs/TESTING_GUIDE.md` — operator/tester guide: commands, test structure, mocking strategy, troubleshooting
- [x] `docs/HOW_TO_WRITE_TESTS.md` — developer guide: ASCII diagrams, step-by-step walkthroughs, full code examples, common assertions reference

**Final result:** 173/173 tests passing · 0 ESLint errors · TypeScript: 0 errors · `npm test` duration ~3.5s

---

### 🔴 9.2 CI/CD Pipeline & Production Deployment
**Status:** 🔴 To Do
**Story Points:** 21
**Priority:** P0 (Critical)
**Time Estimate:** 1 week

**Description:**
Set up CI/CD pipeline and deploy to production.

**Subtasks:**

**CI Pipeline (1 day):**
- [ ] Create `.github/workflows/ci.yml`
- [ ] Add lint job
- [ ] Add typecheck job
- [ ] Add unit test job
- [ ] Add integration test job
- [ ] Add build job
- [ ] Configure to run on push and PR
- [ ] Add status badge to README

**Production Database (1 day):**
- [ ] Choose hosting (Railway, Neon, Supabase)
- [ ] Provision PostgreSQL instance
- [ ] Configure security (firewall, SSL)
- [ ] Set up automated backups
- [ ] Run migrations on production DB
- [ ] Configure monitoring

**Production Redis (1 hour):**
- [ ] Choose hosting (Railway, Upstash)
- [ ] Provision Redis instance
- [ ] Configure security
- [ ] Enable persistence

**Backend Deployment (1 day):**
- [ ] Choose hosting (Railway, Render, Fly.io)
- [ ] Configure environment variables
- [ ] Set up Docker image (optional)
- [ ] Deploy backend
- [ ] Configure health checks
- [ ] Set up SSL certificate
- [ ] Test API endpoints

**Frontend Deployment (1 day):**
- [ ] Choose hosting (Vercel recommended)
- [ ] Connect Git repository
- [ ] Configure environment variables
- [ ] Configure build settings
- [ ] Deploy frontend
- [ ] Configure custom domain
- [ ] Test all pages

**CD Pipeline (1 day):**
- [ ] Create `.github/workflows/cd.yml`
- [ ] Configure deployment triggers
- [ ] Add staging deployment
- [ ] Add production deployment (manual approval)
- [ ] Add deployment notifications
- [ ] Test auto-deployment

**Domain & SSL (1 hour):**
- [ ] Configure custom domain
- [ ] Point DNS to hosting
- [ ] Configure SSL certificate
- [ ] Enable HTTPS redirect
- [ ] Test domain access

**Production Smoke Tests (1 day):**
- [ ] Test user registration in production
- [ ] Test user login in production
- [ ] Test NBN order flow in production
- [ ] Test payment processing in production (test mode)
- [ ] Test email notifications
- [ ] Verify monitoring and logging
- [ ] All critical flows working

**Monitoring & Logging (1 day):**
- [ ] Set up Sentry for error tracking
- [ ] Configure logging (Pino)
- [ ] Set up health checks
- [ ] Configure alerts
- [ ] Set up Prometheus metrics (optional)
- [ ] Test monitoring

**Acceptance Criteria:**
- [ ] CI pipeline runs on every push
- [ ] All CI jobs passing
- [ ] Backend deployed to production
- [ ] Frontend deployed to production
- [ ] Custom domain working with SSL
- [ ] CD pipeline deploys automatically
- [ ] Production smoke tests passing
- [ ] Monitoring and error tracking working
- [ ] Health checks working

---

## 📊 Summary

**Total Task Lists:** 9
**Total Tasks:** 24 (before breakdown)
**Total Subtasks (after breakdown):** ~150+

**Completion Status (March 18, 2026):**
| Section | Status | Points Done | Points Total |
|---------|--------|-------------|--------------|
| 1️⃣ Project Setup | ✅ Complete | 5 | 5 |
| 2️⃣ Database & Order Tracking | ✅ Complete | 11 | 11 |
| 3️⃣ Auth & Customer Flow | ✅ Complete | 73 | 73 |
| 4️⃣ Website & Frontend | ✅ 4/4 Complete | 42 | 42 |
| 5️⃣ Backend & Splynx | 🟡 3/4 (5.1, 5.2, 5.3 done) | 34 | 47 |
| 6️⃣ Supplier API Integration | 🔴 Not Started | 0 | 21 |
| 7️⃣ Order Status & Dashboard | ✅ 3/3 Complete | 29 | 29 |
| 8️⃣ Stripe Payment | ✅ 3/3 Complete | 26 | 26 |
| 9️⃣ Testing, CI & Deployment | 🔴 Not Started | 0 | 42 |
| **Total** | | **~225 / 296** | **296** |

**Story Points Breakdown:**
- 1️⃣ Project Setup: 5 pts — ✅ 5/5 complete
- 2️⃣ Database & Order Tracking: 11 pts — ✅ 11/11 complete
- 3️⃣ Authentication & Customer Flow: 73 pts — ✅ 73/73 complete (Tasks 3.1–3.6 all done)
- 4️⃣ Website & Frontend Development: 42 pts — ✅ 42/42 complete (Task 4.3 animations + mobile polish complete March 18)
- 5️⃣ Backend & Splynx Integration: 47 pts — 🟡 34/47 (Tasks 5.1, 5.2, 5.3 done; 5.4 remaining)
- 6️⃣ Supplier API Integration: 21 pts — 🔴 0/21 remaining
- 7️⃣ Order Status & Customer Dashboard: 29 pts — ✅ 29/29 complete (Tasks 7.1, 7.2, 7.3 all done)
- 8️⃣ Stripe Payment Integration: 26 pts — ✅ 26/26 complete (Tasks 8.1, 8.2, 8.3 done)
- 9️⃣ Testing, CI & Deployment: 42 pts — 🔴 0/42 remaining

**Total Story Points:** ~296 points
**Completed:** ~225 points (~76%)
**Remaining:** ~71 points

**Estimated Timeline:** 12-14 weeks (2-4 developers)

---

## 🎯 Next Actions

### Current Status (March 26, 2026):
Sections 1, 2, 3, 4, 7, 8 fully complete. Section 5 at 3/4 (Tasks 5.1, 5.2, 5.3 done; 5.4 CloudTalk PBX remaining).
**March 12 improvements:** NBN Check Availability now live (real Leaptel API, spinner loading, ✅/❌ result card);
suburb/state/postcode required on /signup and /register; `state` field added to Splynx customer API;
Splynx ticket service endpoint confirmed (`/admin/support/tickets`) + AxiosError response logging;
`streetNumber` optional in NBNAddressSearchRequest; rural/remote addresses now show ❌ result card (not an error banner).
**March 13 staging validation:** Connected staging Splynx instance; confirmed full registration flow end-to-end (check-email → create customer → create verification ticket); fixed Splynx ticket payload — `message` must be nested object `{ message, source }`, `priority` is string enum, `type_id` is integer; ticket creation confirmed ✅ on staging.
**March 18 — Deferred Stripe Payment Flow (Task 3.5/8.3 enhancement):**
- Stripe Customer creation moved from signup to admin approval step
- `pendingPaymentMethodId` field added to Prisma `Customer` model (migration `20260316235440`)
- `POST /api/signup` now stores `paymentMethodId` in DB only — no Stripe calls
- `POST /api/admin/approvals/:id/approve` creates Stripe Customer + attaches PaymentMethod + registers in Splynx billing
- NBNPage: auto-jumps to first category with plans when staging data differs from production
**March 18 — Task 4.3 Industry Personalization + Frontend Mobile Polish (COMPLETED):**
- Mobile hamburger bug fixed: button moved outside hidden `<nav>` parent so it's always accessible
- `@keyframes fadeIn` declared in IndustrySelector.tsx (dropdown animation now works)
- IndustrySelector compact styles at ≤480px (label hidden, reduced padding)
- `industryFadeIn` transition on industry pitch `<p>` across all product pages (NBN, Mobile, CloudTalk, IT, Home)
- Footer responsive grid: 6-col → 3-col (≤768px) → 2-col (≤480px); bottom bar stacks vertically
- NBNPage responsive grids: hero (2→1 col), equipment (3→1 col), plans (4→2→1 col) — no more horizontal overflow
- AdminLayout: full mobile-first rewrite — fixed top bar (56px), collapsible sidebar overlay with backdrop, icon nav items
- AdminDashboardPage: breakdown panels stack to 1 col at ≤640px; orders table horizontal scroll wrapper
- DashboardPage: corporate redesign — "Active" status badge, name without emoji, responsive 3→2→1 card grid
- Admin sign-out button: upgraded from faint underlined text to visible red-bordered button matching /dashboard style
- All lint checks pass ✅ — build succeeds (176 modules)
**March 24 — NBN Address Sub-fields (NBNPage enhancement):**
- Added optional Unit/Suite, Level, Street No. fields above autocomplete (3-column grid)
- Autocomplete field relabelled to "Street Name, Suburb, State, Postcode" — Nominatim searches street-level only
- Manual street number overrides Nominatim-parsed house number when both present
- Full address (unit + level + street number + street name) sent to Leaptel service-qualifications
- Result card and address chip now both display complete address including sub-address
- API errors (403/401/500+) show user-friendly message instead of raw error string
- Confirmed on staging: Unit 7, 14 Smith St, Richmond VIC 3121 → LOC000069859684 ✅ (FTTC, Serviceable)
**March 25 — Smart Leaptel-Direct Address Search (NBNPage overhaul):**
- Replaced 3-field sub-form + Nominatim dropdown with single smart address field
- `parseSubAddress`: extracts unit prefix from `7/14` or `Unit X` patterns before searching
- `parseAddressInput`: parses free-text into Leaptel API components (streetNumber, streetName, suburb, state, postcode) with `hasEnoughData` gating (requires street + suburb/postcode minimum)
- Dropdown now queries Leaptel `/service-qualifications` directly (700ms debounce) — shows ALL real NBN addresses including every unit at a building (e.g. UNIT 1, UNIT 10, UNIT 11 all at 3 Smith St)
- Selected address carries `locationId` (e.g. LOC000069859684) — Check Availability skips search step and qualifies directly via location ID
- `addressIncomplete` check bypassed when `locationId` is present
- `SelectedAddress` interface extended with optional `locationId` field
- Geolocation path unchanged — still uses Nominatim reverse geocode + falls back to search-then-qualify
- "I can't find my address" footer added to dropdown
- Suggestions list scrollable (maxHeight 320px) for addresses with many units
- Placeholder updated: "e.g. 3 Smith Street, Richmond VIC 3121"
**March 26 — Two-Phase Address Search + Qualification Plan Selection (NBNPage):**
- **Phase 1 — Nominatim autocomplete:** dropdown queries OpenStreetMap Nominatim (400ms debounce, AU-only); `parseTypedAddress` extracts unit + street number from typed input and merges back into suggestion labels when Nominatim omits `house_number` (fixes "12A, President Road" → suggestion shows full address)
- **Phase 2 — Leaptel unit expansion:** after Nominatim selection, Leaptel `/service-qualifications` searched by structured address; 1 result → `locationId` set silently; multiple results → unified dropdown transforms in-place to show unit picker (🏢 per unit + "No unit" footer); 0 results → fallback path
- **Unified dropdown:** single `position:absolute` dropdown transitions through Nominatim list → loading spinner → unit picker, all attached to the input field
- **"Check Availability" gating:** button disabled + relabelled during `leaptelLoading` ("⏳ Finding units…") and while `showUnitDropdown` is open ("Select your unit above →")
- **Single-click dismiss fix:** Nominatim `useEffect` exits immediately when `selectedAddress` is set, preventing the 400ms delayed re-fetch from re-opening the dropdown
- **Backend:** `leaptel.controller.ts` `searchAddresses` required fields relaxed to `['streetName']` only — state/postcode no longer required (Leaptel can search by street + suburb alone)
- **Qualification result — plan selection:** after ✅ result, "Plans available at your address" section shows Splynx plans filtered by Leaptel available speed tiers (matched on `downloadSpeed`); each plan shows name, speed, price/mo, and "Add to Cart" button (turns "✓ Added" on click)

### Pending / Blocked:

#### ⚠️ Splynx Payment Account Registration (Staging 403)
**Status:** 🟡 Pending — blocked by Splynx staging API permissions
**Context:** `POST /admin/customers/customer/{id}/payment-accounts` returns 403 on staging even with Finance → Payments/Payment Methods enabled. API key has been updated to Super Administrator role — needs re-test.
**What works:** Stripe Customer created ✅, PaymentMethod attached ✅, GoEmu DB updated ✅
**What's pending:** Confirm Splynx billing tab shows the Stripe Customer ID after approval
**Action:** Re-run a new signup → approval on staging and verify no 403 in logs, and that the payment account appears in Splynx CRM → Customer → Billing tab
**File:** `apps/backend/src/services/approvals.service.ts` (Step 3c), `apps/backend/src/services/integrations/splynx-customer.service.ts` (`setupPaymentMethod`)
**Non-critical:** Yes — failure is caught and logged; approval succeeds regardless

---

### Ready to Start (choose next):
1. **Task 5.4** — CloudTalk Thirdlane PBX Integration (P1 High) — 13 story points — unblocked by 5.1 ✅
2. **Task 6.1** — Mobile Services Backend (P2 Medium) — 8 story points
3. **Task 6.2** — IT Services Backend (P2 Medium) — 8 story points
4. **Task 9.1** — Testing & QA (P0 Critical) — 21 story points — can start incrementally now

### Remaining High-Priority:
- Task 5.4: CloudTalk Thirdlane PBX Integration (P1 High) — **unblocked, start next**
- Task 9.1: Testing & QA (P0 Critical) — gates go-live
- Task 9.2: CI/CD Pipeline (P0 Critical) — gates go-live

### How to Use This Document:
1. **Copy subtasks:** Copy each subtask into ClickUp under the appropriate task list
2. **Add details:** Add descriptions, acceptance criteria, and time estimates
3. **Link dependencies:** Mark dependencies between tasks
4. **Track progress:** Check off subtasks as you complete them
5. **Update status:** Move tasks between To Do → In Progress → Done

---

**Last Updated:** March 18, 2026
**Next Review:** After Splynx payment account staging verification or Task 5.4 (CloudTalk PBX)

## 📝 Recent Updates

### February 16, 2026

**🏗️ Architecture Decision: Splynx-Based Authentication (Option A)**
- ✅ Decided to use Splynx as authentication provider
- ✅ Shopping cart extends existing https://emutel.splynx.app/ portal
- ✅ Customers use same Splynx credentials (unified experience)
- ✅ Session-based architecture with httpOnly cookies (XSS-proof)
- ✅ Server stores Splynx tokens, client only has session cookie
- ✅ Automatic transparent token refresh (5min window)
- ✅ Updated Task 3.1 to reflect Splynx integration approach

**Task 2.2 - Database Migrations & Seed Data - COMPLETED**
- ✅ Added external system mappings to Product table (`splynxTariffId`, `supplierPlanId`)
- ✅ Created database migration: `20260216022250_add_product_external_mappings`
- ✅ Created comprehensive seed script with 17 products:
  - 5 NBN products (25/5 to 1000/50 Mbps)
  - 4 Mobile products (10GB to Unlimited)
  - 3 CloudTalk products (Basic to Enterprise)
  - 5 IT Services products (Support & Hosting)
- ✅ All products include Splynx tariff IDs and supplier plan IDs for seamless integration
- ✅ Created SEED_README.md with complete documentation
- ✅ Verified all data in database via Prisma Studio

**Next Step:**
- 🚀 Ready to start Task 3.3: Customer Profile & Management

---

### February 19, 2026

**Splynx Products & Tariffs API — Added (related to Task 3.1)**
- ✅ Created `splynx-tariffs.service.ts` — fetches live tariff catalog from Splynx API
- ✅ Endpoints: GET /api/products, /api/products/:id, /api/products/customer/:id/services, /api/products/customer/:id/services/:serviceId, /api/products/search, /api/products/featured
- ✅ Code quality fixes: `available_for_new == 1` (loose equality — Splynx returns string or number), stale route comment, missing startup log, corrected PRODUCTS_API_SPLYNX.md field shapes
- ✅ Created `docs/SPLYNX_PRODUCTS_API_CHANGES.md` — change documentation for Git

**AI Instruction System — Created**
- ✅ Created `CLAUDE.md` (workspace root) — auto-loaded by Claude Code each session
- ✅ Created `.github/copilot-instructions.md` — Copilot inline completions reference

---

### February 20, 2026

**Task 3.2 — Frontend: Authentication Pages & State — COMPLETED**
- ✅ Installed: `react-router-dom`, `zustand`, `react-hook-form`, `zod`, `@hookform/resolvers`
- ✅ Google Fonts (Fraunces + DM Sans) added to index.html
- ✅ Fixed vite proxy target 3001 → 3002
- ✅ Fixed tsconfig.json `vite/client` types
- ✅ Auth API client, Zustand store, LoginPage, ProtectedRoute, DashboardPage all built
- ✅ Wireframe design tokens applied (ochre CTA, sand background, 2px border inputs)
- ✅ GoEmu logo PNG set as browser favicon
- ✅ Full auth flow tested end-to-end: login → dashboard → sign out ✅

**Next Step:**
- 🚀 Ready to start Task 3.3: Customer Profile & Management
  OR
- 🚀 Ready to start Task 4.2: Shopping Cart UI & Store

---

### February 20, 2026 (continued)

**Task 4.1 — Layout Components & Navigation — COMPLETED**
- ✅ Created full design system: `src/constants/colors.ts`, `src/types/industry.ts`
- ✅ Ported all 8 industry configs from wireframe into `src/data/industries.ts`
- ✅ Created Zustand industry store with localStorage persistence (`goemu-industry`)
- ✅ Logo component (light/dark variant, small/medium/large size)
- ✅ IndustrySelector: fixed top bar (z-index 200), ochre pill dropdown, all 8 industries
- ✅ Navigation: fixed at top:56px (z-index 150), IT Services hover dropdown, auth-aware CTA, mobile hamburger
- ✅ Footer: charcoal 6-col grid, dark logo, 5 link columns, copyright
- ✅ PageLayout: composes all layout components + 160px content padding
- ✅ HomePage: industry-personalised hero, pain/benefit grid, 4 service cards, CTA banner
- ✅ App.tsx updated with all public routes (/, /nbn, /mobile, /cloudtalk, /it, /support, /bundles, /contact)
- ✅ TypeScript: 0 errors; Vite build: 138 modules, succeeds in 1.85s
- ✅ Bug fixed: React `@media` in inline `style={}` → replaced with `<style>` tag + CSS classes

**Task 4.3 — Industry Personalization — Partially Complete**
- ✅ IndustrySelector, industryStore, industries data, HomePage personalisation all built in Task 4.1
- 🔴 Remaining: selection transition animations, full mobile polish pass

**Next Step:**
- 🚀 Ready to start Task 4.2: Shopping Cart UI & Store
  OR
- 🚀 Ready to start Task 3.3: Customer Profile & Management

---

### February 23, 2026

**Task 4.2 — Shopping Cart UI & Store — COMPLETED**
- ✅ Created `src/types/cart.ts` — `ProductType` union + `CartItem` interface (id, type, name, price, quantity, metadata)
- ✅ Created `src/stores/cartStore.ts` — Zustand v5 with `persist` middleware; `partialize` excludes `isOpen` from localStorage (`goemu-cart` key)
- ✅ Created `src/components/cart/CartItem.tsx` — item row: colour-coded type badge, name, metadata chips, unit price, qty controls (−/qty/+), remove button, line total
- ✅ Created `src/components/cart/CartDrawer.tsx` — slide-out panel from right, overlay backdrop, body scroll lock, Escape key close, GST breakdown footer (Subtotal → GST 10% → Total), Proceed to Checkout CTA
- ✅ Created `src/components/cart/CartBanner.tsx` — fixed bottom bar, slide-up animation, pulse on item add, GST-inclusive total display
- ✅ Modified `Navigation.tsx` — cart icon with ochre badge (99+ cap), mobile menu cart link
- ✅ Modified `HomePage.tsx` — "Add to Cart" buttons on all 4 service cards with 1.5s `✓ Added` feedback state; clicking `✓ Added` opens drawer
- ✅ Modified `App.tsx` — `CartDrawer` + `CartBanner` mounted globally outside `<Routes>`
- ✅ Code quality pass: removed bare `React` imports (new JSX transform), fixed `React.useRef` → named import, inlined `updateQuantity` filter (anti-pattern: action-from-action)
- ✅ TypeScript: 0 errors; Vite build: 142 modules (up from 138), succeeds

**Next Step:**
- 🚀 Ready to start Task 3.3: Customer Profile & Management (P1 High)
  OR
- 🚀 Ready to start Task 5.2: Order Management Backend (P0 Critical)

---

### February 23, 2026 (continued)

**Task 3.3 — Customer Profile & Management — COMPLETED**
- ✅ Created `apps/backend/src/controllers/profile.controller.ts` — `getProfile` (fresh from Splynx) + `updateProfile` (validates, patches Splynx, refreshes session cache)
- ✅ Created `apps/backend/src/routes/profile.routes.ts` — `GET /api/profile` + `PATCH /api/profile`, both `requireAuth`, Swagger JSDoc
- ✅ Modified `splynx-customer.service.ts` — added `updateCustomer()` with read-modify-write pattern (GET → strip read-only fields → PUT → re-fetch on null response)
- ✅ Modified `apps/backend/src/routes/index.ts` — registered `router.use('/profile', profileRoutes)`
- ✅ Created `apps/frontend/src/api/profile.ts` — `getProfileApi()` + `updateProfileApi(data)`
- ✅ Created `apps/frontend/src/pages/ProfilePage.tsx` — read/edit modes, React Hook Form + Zod, 2-col field grid, success/error banners, Back to Dashboard link
- ✅ Modified `App.tsx` — `/profile` protected route added
- ✅ Modified `DashboardPage.tsx` — "My Profile" quick card links to `/profile`
- ✅ Code quality pass: `catch (error: any)` → `unknown`, bare `React` imports → named type imports, validation check `!field` → `=== undefined`
- ✅ TypeScript: 0 errors; Vite build: 144 modules, succeeds

**Splynx API Discovery (documented in project memory):**
- `PUT /admin/customers/customer/{id}` returns `null` body on success — must re-fetch via GET
- `password` field returned by GET must NEVER be re-sent in PUT (double-hash / silent failure)
- Fields to strip before PUT: `password`, `id`, `created_date`, `date_add`, `last_online`, `last_update`, `mrr_total`, `daily_prepaid_cost`

**Section 3 — Authentication & Customer Flow: ALL 3 TASKS COMPLETE ✅**

**Next Step:**
- 🚀 Ready to start Task 5.2: Order Management Backend (P0 Critical)
  OR
- 🚀 Ready to start Task 4.3: Industry Personalization — remaining animations (P1 High)

---

### February 24, 2026 (continued)

**Task 7.1 — Customer Orders List Page — COMPLETED**
- ✅ Created `apps/frontend/src/types/orders.ts` — `Order`, `OrderItem`, `OrdersListResponse`, `OrderFilters` TypeScript interfaces
- ✅ Created `apps/frontend/src/api/orders.ts` — `getOrdersApi()` (URLSearchParams for filters) + `cancelOrderApi()`, all `credentials: 'include'`
- ✅ Created `apps/frontend/src/pages/OrdersPage.tsx` — full orders list page:
  - Status + product type filter dropdowns (filter change resets to page 1)
  - Paginated order cards: orderNumber, status badge, product type badge, item count, date, total
  - Cancel Order button (SUBMITTED only) — inline success/error feedback, 3s auto-dismiss banner
  - Empty state, loading state, error state; Back to Dashboard link
- ✅ Modified `App.tsx` — `/orders` protected route added
- ✅ Modified `DashboardPage.tsx` — Orders quick card links to `/orders`
- ✅ TypeScript: 0 errors; ESLint: 0 errors, 37 warnings (all intentional `any` in integration code)

**Order Workflow — Final Canonical Alignment**
- ✅ `OrderStatus` enum updated to 14 canonical values (aligned with `ORDER_WORKFLOWS.md` source docs):
  `SUBMITTED, QUALIFYING, QUALIFIED, QUALIFICATION_FAILED, APPOINTMENT_REQUIRED, APPOINTMENT_SCHEDULED, TECH_VISIT_COMPLETE, PENDING_ACTIVATION, PROVISIONING, ACTIVATED, COMPLETE, CANCELLED, FAILED, EXCEPTION`
- ✅ NBN path: `PENDING_ACTIVATION → ACTIVATED` directly (no PROVISIONING step)
- ✅ Simple path (MOBILE/CLOUDTALK/IT_SERVICES): `PROVISIONING → COMPLETE` directly (no ACTIVATED step)
- ✅ `EXCEPTION` state added — reachable from all active stages; resolves to `CANCELLED`
- ✅ `QUALIFICATION_FAILED → EXCEPTION` allowed (was dead-end before)
- ✅ Test suite updated: **91/91 passing** (removed 3 assertions that tested removed steps)

**Migration Consolidation**
- ✅ Replaced 4 separate migration files with a single canonical migration:
  `prisma/migrations/20260224000000_initial_schema/migration.sql`
  Full correct schema — all enums (14 OrderStatus values), all tables, indexes, foreign keys in one file
- ✅ `_prisma_migrations` table updated: old 4 entries deleted, new one marked applied
- ✅ `prisma migrate status` → "Database schema is up to date!" ✅

**Code Quality (ESLint + TypeScript)**
- ✅ 0 ESLint errors (fixed 13 errors from previous session)
- ✅ 0 TypeScript errors across all 4 packages (backend, frontend, shared-types, shared-utils)
- ✅ `db:seed` script fixed: `ts-node` → `tsx` (ts-node not installed globally)

**Section 7 — Order Status & Customer Dashboard: 2/3 Complete**
- ✅ Task 7.1: Customer Orders List Page — DONE
- ✅ Task 7.2: Order Details Page — DONE
- 🔴 Task 7.3: Admin Order Management Dashboard — Upcoming

**Next Step:**
- 🚀 Ready to start Task 5.3: Leaptel NBN API Integration (P0 Critical)
  OR
- 🚀 Ready to start Task 5.1: Splynx CRM Integration Service (P1 High)

---

### February 24, 2026

**Task 5.2 — Order Management Backend — COMPLETED**
- ✅ Created `apps/backend/src/services/order-workflow.service.ts` — status transition engine
  - `NBN_TRANSITIONS` map: 12-step workflow (SUBMITTED → QUALIFYING → QUALIFIED → APPOINTMENT_REQUIRED → SCHEDULED → PENDING_ACTIVATION → ACTIVATING → ACTIVATED → COMPLETE)
  - `SIMPLE_TRANSITIONS` map: MOBILE / CLOUDTALK / IT_SERVICES (SUBMITTED → ACTIVATING → ACTIVATED → COMPLETE)
  - `getAllowedTransitions()`, `validateTransition()`, `transitionStatus()` (throws on invalid), `logStatusChange()` (writes OrderStatusHistory row)
- ✅ Replaced `apps/backend/src/services/order.service.ts` — full Prisma implementation
  - `createOrder()`: Prisma transaction — Order + OrderItems + initial StatusHistory entry; re-fetches at end of transaction to include history in response
  - `getOrders()`: paginated, customer-scoped, optional status/productType filters
  - `getOrderById()`: customer-scoped (`where: { id, customerId }`) — returns null for another customer's order (no enumeration)
  - `cancelOrder()`: guards terminal states (COMPLETE/CANCELLED/FAILED); delegates to `updateOrderStatus`
  - Order number format: `ORD-YYYYMMDD-XXXX`; GST: 10% at creation time
- ✅ Replaced `apps/backend/src/controllers/order.controller.ts` — 5 handlers, named function exports
  - `VALID_PRODUCT_TYPES` / `VALID_ORDER_STATUSES` Sets for O(1) enum validation
  - `goEmuCustomerId` guard on all customer-scoped endpoints
  - `catch (error: unknown)` throughout; "not found" → 404, invalid transition → 400, unexpected → 500
  - `GET /api/orders/:id` includes `allowedTransitions` array in response
  - Swagger JSDoc on every handler
- ✅ Replaced `apps/backend/src/routes/order.routes.ts` — `requireAuth` on all 5 routes
- ✅ Created `docs/ORDER_MANAGEMENT_TEST_PLAN.md` — TC-01 through TC-11 with curl + PowerShell commands
- ✅ Created `scripts/order-tests.js` — automated Node HTTP test runner, 92 assertions
- ✅ **92/92 tests passing** (including 404 fix for cancel/update of non-existent orders)
- ✅ TypeScript: 0 errors; full monorepo build succeeds

**Next Step:**
- 🚀 Ready to start Task 5.3: Leaptel NBN API Integration (P0 Critical)
  OR
- 🚀 Ready to start frontend Order Management UI

---

### February 26, 2026

**Task 3.4 — Customer Self-Registration (Basic /register) — COMPLETED**
- ✅ Created `apps/frontend/src/pages/RegisterPage.tsx` — name/email/phone form, password show/hide toggles, Zod validation, ochre design system
- ✅ Created `apps/backend/src/controllers/auth.controller.ts` — `register` handler: validates fields + password strength, exact-match email dupe check (broad `searchCustomers` filtered client-side), creates Splynx customer, auto-generates password, sends welcome email, returns success
- ✅ Created `apps/backend/src/routes/auth.routes.ts` — `POST /api/auth/register` (public), Swagger JSDoc
- ✅ Created `apps/frontend/src/api/auth.ts` — `registerApi()`
- ✅ Modified `apps/frontend/src/App.tsx` — `/register` public route
- ✅ Bug fix: `searchCustomers(email)` returns broad text matches (login + name + email); added `.some(c => c.email === email)` exact-match filter to prevent false 409 conflicts
- ✅ TypeScript: 0 errors

**🏗️ Architecture Decision: New Signup Wizard (Task 3.5)**
- ✅ Aligned on full onboarding wizard at `/signup` — separate from `/register`
- `/register` = account-only signup (no plan, no payment) — kept as-is
- `/signup` = new wizard triggered by CartDrawer "Proceed to Checkout" (unauthenticated)
- **Wizard steps:** Review Order → Your Details → Payment (Stripe CardElement) → Complete
- **Backend orchestration** (`POST /api/signup`): Splynx customer + Stripe Customer + PaymentMethod save + GoEmu Order + welcome email in single endpoint
- **Password**: auto-generated (16-char CSPRNG), emailed — customer does NOT choose password
- **Stripe flow**: `stripe.createPaymentMethod()` client-side → `paymentMethodId` to backend → Stripe Customer created server-side only after Splynx succeeds
- Task 3.5 added to docs (21 story points, P0 Critical)
- Task 3.5 covers scope previously in Tasks 8.1–8.2 (Stripe backend + frontend)
- Total story points updated: 236 → 278

---

### February 27, 2026

**Task 3.5 — Signup Wizard — Full Onboarding — COMPLETED (initial implementation)**
- ✅ Installed: `stripe`, `nodemailer`, `@types/nodemailer` (backend); `@stripe/stripe-js`, `@stripe/react-stripe-js` (frontend)
- ✅ Updated `apps/backend/src/config/env.ts` — added optional `STRIPE_SECRET_KEY`, `SMTP_HOST/PORT/USER/PASS/FROM` (warn on missing, server still starts)
- ✅ Created `apps/backend/src/services/integrations/stripe.service.ts` — `createCustomer`, `attachPaymentMethod`; lazy singleton; throws if Stripe not configured
- ✅ Created `apps/backend/src/services/email.service.ts` — Nodemailer SMTP singleton; `sendWelcomeEmail` HTML template; best-effort (warn + skip if SMTP missing or send fails)
- ✅ Created `apps/backend/src/controllers/signup.controller.ts` — single `POST /api/signup` endpoint; 9-step orchestration: email dupe check → CSPRNG password → Splynx customer → Stripe Customer (server-side, after Splynx) → PaymentMethod attach → GoEmu Customer DB record → order creation → welcome email
- ✅ Created `apps/backend/src/routes/signup.routes.ts` — `POST /api/signup` with Swagger JSDoc; registered in `routes/index.ts`
- ✅ Created `apps/frontend/src/api/signup.ts` — `signupApi(data)` → `POST /api/signup`
- ✅ Created `apps/frontend/src/pages/SignupPage.tsx` — 4-step wizard (Review → Details → Payment → Complete); step progress bar; Stripe `<CardElement>`; `stripe.createPaymentMethod()` (no server round-trip); Zod validation; inline styles matching design system
- ✅ Modified `apps/frontend/src/App.tsx` — `/signup` public route
- ✅ Modified `apps/frontend/src/components/cart/CartDrawer.tsx` — "Proceed to Checkout" → `/signup` (unauthenticated) or `/checkout` (authenticated)
- ✅ Fix: do NOT pass `options={{ clientSecret }}` to `<Elements>` — that switches Stripe to Payment Element mode and disables `<CardElement>`
- ✅ Fix: env var must be `VITE_STRIPE_PUBLISHABLE_KEY` (Vite requires `VITE_` prefix for browser exposure)
- ✅ Test card `4242 4242 4242 4242` accepted; Splynx customer created; Stripe Customer + PaymentMethod saved; GoEmu Order created; welcome email received; cart cleared
- ✅ TypeScript: 0 errors · Build: clean

**Task 3.5 — Stripe Customer Deferred Fix**
- ✅ Fixed: original flow called `/prepare` which created a Stripe Customer before email validation — caused orphaned Stripe Customer records when signup failed
- ✅ Solution: removed `/prepare` endpoint entirely; frontend now uses `stripe.createPaymentMethod()` (client-side card tokenization — no server round-trip, no Customer created)
- ✅ Stripe Customer now created server-side ONLY after Splynx email dupe check + Splynx customer creation both succeed
- ✅ Confirmed working end-to-end: no duplicate Stripe customers, welcome email received
- ✅ TypeScript: 0 errors · ESLint: 0 errors · Build: clean

**Code Quality Cleanup**
- ✅ `stripe.service.ts`: removed dead `createSetupIntent()` method (13 lines); updated stale JSDoc comment
- ✅ `signup.controller.ts`: replaced all `Math.random()` calls with `node:crypto randomInt()` (CSPRNG) — password generation and login suffix
- ✅ `products.controller.ts`: added `[Products Controller] ❌` prefix to all 9 `console.error()` calls (matches project logging convention from CLAUDE.md)
- ✅ `.gitignore`: added `nul` (Windows OS artifact file)
- ✅ ESLint: 0 errors · TypeScript: 0 errors · Build: clean

**Next Step:**
- 🚀 Task 7.2 Order Details Page, or Task 5.3 Leaptel NBN API Integration

---

### March 3, 2026

**Task 8.2 — CheckoutPage with Stripe Payment Form — COMPLETED**

**Backend (payments.controller.ts):**
- ✅ `GET /api/payments/method` — now returns `paymentMethodId: pm.id` in response so frontend can pass it directly to `stripe.confirmCardPayment()` without a second lookup
- ✅ `POST /api/payments/method` — new `setMethod` handler; attaches a Stripe PaymentMethod as default for the authenticated customer's Stripe account (used by Dashboard PaymentSetup)
- ✅ Removed auto-create Stripe Customer block from `createIntent` — replaced with hard 400 "No payment method on file. Please add a card in your dashboard first." (prevents orphaned Stripe Customers)

**Frontend API (api/payments.ts):**
- ✅ Added `paymentMethodId?: string` to `PaymentMethodResponse` interface
- ✅ Added `getPaymentMethodApi()`, `setPaymentMethodApi()`, `createPaymentIntentApi()` functions

**CheckoutPage (pages/CheckoutPage.tsx):**
- ✅ Two-column layout: CartSummary (left) + PaymentFormInner wrapped in `<Elements>` (right)
- ✅ `PaymentFormInner` fetches saved card via `getPaymentMethodApi()` on mount; falls back to new card form on error
- ✅ Saved card chip: card brand + `•••• last4` + expiry; "Use a different card →" toggle
- ✅ New card form: Name on card input + `<CardElement>`; "← Use my saved card" toggle (if card on file)
- ✅ Submit: saved card path uses `savedMethod.paymentMethodId` directly; new card path calls `stripe.createPaymentMethod()` first
- ✅ Both paths: `createOrderApi` → `createPaymentIntentApi` → `stripe.confirmCardPayment`
- ✅ Success screen inline (same page): green tick, order number badge, "View My Orders →" button; cart cleared on success
- ✅ Added `brandLabel()` helper (`visa` → `Visa`, `mastercard` → `Mastercard`, etc.)
- ✅ TypeScript: 0 errors · ESLint: 0 errors · Build: clean

---

**Task 3.5 — Signup Wizard Enhancements (post-completion polish)**

**Signup flow (`SignupPage.tsx` + `signup.controller.ts`):**
- ✅ Email blur check: `GET /api/signup/check-email` called on blur; shows "Email already registered" with ochre border if taken, green border + portal login preview if available
- ✅ Portal login preview: after email verified available, read-only "Portal login" field displayed (`email.split('@')[0]` → underscores); `userSelect: all` for easy copy
- ✅ Password + Confirm Password fields added to Step 2 "Your Details"; Zod `refine` enforces match and 8-char minimum; customer chooses their own password
- ✅ Removed auto-generated password and `sendWelcomeEmail()` call from `signup.controller.ts`
- ✅ `POST /api/signup` response now includes `login: derivedLogin` (portal username)
- ✅ `GET /api/signup/check-email` endpoint added to `signup.routes.ts`
- ✅ Step 4 "Complete" screen updated: shows portal login badge; removed credential-email message

**Bug fix — post-login redirect loop:**
- ✅ "Already have an account? Sign in" link on `/signup` was passing `state={{ from: '/signup' }}` — after login, `LoginPage` redirected back to `/signup` causing a loop
- ✅ Fixed: changed to `state={{ from: '/checkout' }}` so after login the user lands at `/checkout`

---

**Navigation UX Improvements (`Navigation.tsx`)**

- ✅ **Sign in link**: Unauthenticated users now see "Sign in" text link + "Get Started" CTA button (desktop) and in the mobile menu; both pass `state={{ from: location.pathname }}` so after login the user returns to the page they came from
- ✅ **Post-logout redirect**: `handleLogout` now navigates to `location.pathname` on public pages (stays on current page) and to `/` when on a protected route (`/dashboard`, `/checkout`, `/orders`, `/profile`)
- ✅ **User account dropdown (desktop)**: "Hi, {firstName}" becomes a click-to-toggle button with a dropdown panel containing "My Account" (→ `/dashboard`) and "Sign out"; click-outside closes via `mousedown` listener on `document`
- ✅ **User account dropdown (mobile)**: "Hi, {firstName}" toggles an inline sub-section with "My Account" and "Sign out" indented beneath it; chevron rotates to indicate open/closed state
- ✅ **Code quality**: `protectedPrefixes` moved to module-level constant `PROTECTED_PREFIXES`; `itDropdownItems[0].subtitle` changed from `undefined` to `''` (consistent type, same falsy behaviour)
- ✅ TypeScript: 0 errors · ESLint: 0 errors · Build: clean

**Next Step:**
- 🚀 Task 7.2 Order Details Page, or Task 5.3 Leaptel NBN API Integration

---

### March 4, 2026

**Task 7.2 — Order Details Page — COMPLETED** (8 story points)

**New page (`pages/OrderDetailsPage.tsx`):**
- ✅ Route `/orders/:id` protected, added to `App.tsx`
- ✅ Fetches `GET /api/orders/:id` via new `getOrderApi(id)` in `api/orders.ts`
- ✅ Order header card: order number (Fraunces serif), product type + status badges, total, placed date
- ✅ Order reference grid: order number, service type, placed date, last updated (4-column responsive)
- ✅ Visual status timeline: NBN workflow (9 steps) vs SIMPLE workflow (3 steps); step states: completed (green ✓), active (ochre ●), pending (grey ○), failed (red ✕), warning (amber !)
- ✅ Terminal states (CANCELLED, FAILED, EXCEPTION, QUALIFICATION_FAILED) appended after workflow steps
- ✅ Items Ordered: name, description, quantity × unit price
- ✅ Pricing Breakdown: subtotal, GST 10%, total
- ✅ Notes section (conditional)
- ✅ Actions: "Cancel Order" (SUBMITTED status + `window.confirm`) + "Contact Support" link
- ✅ `allowedTransitions ?? []` guard — field can be undefined from backend

**API / Types:**
- ✅ `OrderDetailResponse` interface added to `types/orders.ts`
- ✅ `getOrderApi(id)` added to `api/orders.ts`
- ✅ "View details →" hover link on every `OrderCard` in `OrdersPage.tsx`

**UX Enhancements (delivered alongside):**
- ✅ **Inactivity session timeout** — 10-minute timeout, 2-minute warning modal with m:ss countdown
  - `hooks/useInactivityTimer.ts` — tracks mousemove/mousedown/keydown/scroll/touchstart; `onTimeoutRef` keeps callback current without restarting timers on navigation
  - `components/InactivityWarningModal.tsx` — overlay (z-index 600), "Stay Logged In" / "Sign Out Now", `aria-live` countdown
  - `components/InactivityGuard.tsx` — global in `App.tsx`; redirects to `/login` (protected pages) or `/` (public pages) on timeout
- ✅ Red sign-out buttons with hover on all authenticated pages; `window.confirm` on all logout actions
- ✅ Hover lift effects on QuickCards (Dashboard); hover colour transitions on all buttons
- ✅ Back-to-dashboard link at page top in Orders (was hidden by CartBanner); pagination padding fix
- ✅ Dashboard: removed local `colors` object; `PageHeader` extracted as subcomponent
- ✅ ProfilePage: sign-out button added to header; `HoverButton` / `BackLink` helpers; `cursor: pointer` on saveBtn

**Code quality (`/simplify` pass):**
- ✅ `InactivityGuard` — `pathnameRef` replaces `location.pathname` dep on `handleTimeout`
- ✅ `OrderDetailsPage` — badge maps extracted to module-level constants; `buildTimeline` wrapped in `useMemo`
- ✅ `useInactivityTimer` — `extend` wrapper removed; `resetTimers` exported directly as `extend`
- ✅ `constants/colors.ts` — `successBg`, `successGreen`, `errorBg` tokens added

**Verification:**
- ✅ TypeScript: 0 errors · ESLint: 0 errors · Build: clean

**Next Step:**
- 🚀 Task 5.3 Leaptel NBN API Integration (P0 Critical), or Task 5.1 Splynx CRM Service (P1 High)

---

---

## 🪵 Observability & Error Logging (New Task Group)

**Added:** March 27, 2026
**Priority:** P0 for staging, P1 for production monitoring
**Motivation:** Current logging is flat `console.log` with emoji prefixes only — no structured output, no log levels, no request tracing, no global crash handlers, no error alerting service.

---

### Task 10.1 — Structured Logging with Pino

**Status:** ✅ Done
**Completed:** March 30, 2026
**Story Points:** 5
**Priority:** P0 — Required before staging goes live
**Depends On:** None (self-contained, no other task blocked)

**Description:**
Replace all ad-hoc `console.log/error/warn` calls with a structured JSON logger using `pino`. Pino is the fastest Node.js logger, has zero runtime overhead in production, and outputs machine-readable JSON that log aggregators (Datadog, CloudWatch, Loki) can ingest natively.

**Why it matters:**
- Current logs have no severity levels — a startup info message looks identical to a crash
- No JSON output means logs cannot be filtered, searched, or alerted on in any log aggregation tool
- `console.log` in Node.js is synchronous and blocks the event loop under high load — pino is async

**Acceptance Criteria:**
- ✅ `pino` installed as a production dependency
- ✅ `pino-pretty` installed as a devDependency (dev-only pretty printing)
- ✅ A singleton logger exported from `apps/backend/src/config/logger.ts`
- ✅ Logger supports levels: `trace`, `debug`, `info`, `warn`, `error`, `fatal`
- ✅ Log level controlled by `LOG_LEVEL` env var (default: `info` in prod, `debug` in dev)
- ✅ All existing `console.log/error/warn` in backend replaced with the logger
- ✅ `pino-pretty` used in dev mode only via `NODE_ENV` check

**Subtasks:**

**Install (15 min):**
- [x] `npm install pino` in `apps/backend`
- [x] `npm install --save-dev pino-pretty` in `apps/backend`
- [x] Add `LOG_LEVEL` to `apps/backend/src/config/env.ts` validation (optional, default `info`)
- [x] Add `LOG_LEVEL=debug` to `.env.example`

**Create logger module (30 min):**
- [x] Create `apps/backend/src/config/logger.ts`
- [x] Export singleton `logger` with child logger support
- [x] Configure `pino-pretty` transport for `NODE_ENV !== 'production'`
- [x] In production mode: output plain JSON to stdout (no color, no pretty)
- [x] Set `serializers` for `req` and `err` objects

```typescript
// apps/backend/src/config/logger.ts
import pino from 'pino';

const isDev = process.env.NODE_ENV !== 'production';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isDev ? 'debug' : 'info'),
  serializers: {
    err: pino.stdSerializers.err,
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
  },
  ...(isDev && {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
    },
  }),
});
```

**Note:** `logger.ts` reads `process.env` directly (not the `env` object) to avoid circular
dependency — `env.ts` calls `dotenv.config()` at module evaluation time, which must run before
any import that reads env vars. The 3 `console.warn` startup warnings in `env.ts` are
intentionally left as-is for the same reason (they fire before any logger is ready).

**Replace console calls:**
- [x] `apps/backend/src/config/redis.ts` — 8 calls replaced
- [x] `apps/backend/src/middleware/auth.middleware.ts` — 9 calls replaced
- [x] `apps/backend/src/middleware/session.middleware.ts` — 4 calls replaced
- [x] `apps/backend/src/server.ts` — removed `writeLog()` import; replaced all logging
- [x] `apps/backend/src/controllers/` — all 13 controllers migrated (admin-approvals, admin-auth, admin, auth, customer, health, leaptel, order, payments, products, profile, signup, webhooks)
- [x] `apps/backend/src/services/integrations/` — all 6 integration services migrated (splynx-auth, splynx-customer, splynx-services, splynx-tariffs, splynx-ticket, stripe)
- [x] `apps/backend/src/services/` — all business logic services migrated (approvals, email, nbn, order, order-workflow)
- [x] `packages/shared-utils/src/index.ts` — `writeLog()` marked `@deprecated`

**Verification:**
- [x] `grep -r "console\." apps/backend/src --include="*.ts"` → only 3 intentional startup warnings in `env.ts`
- [x] TypeScript build: 0 errors (`npm run build --workspace=apps/backend`)

---

### Task 10.2 — HTTP Request Logging with pino-http

**Status:** ✅ Complete (2026-03-31)
**Story Points:** 3
**Priority:** P0 — Required for staging
**Depends On:** Task 10.1 (logger singleton must exist first)

**Description:**
Add `pino-http` as Express middleware to log every inbound HTTP request and outbound response — including method, path, status code, response time, and request ID. This replaces the dev-only `writeLog()` request logger in `server.ts` and provides a full HTTP audit trail in production.

**Why it matters:**
- Current production request logging: none
- Without request logging, diagnosing production incidents requires guesswork
- `pino-http` auto-generates a unique `req.id` for each request — enables tracing a single request across all log lines

**Acceptance Criteria:**
- `pino-http` installed and wired into Express before all routes
- Every request logged at `info` level with: method, url, status, responseTime (ms), req.id
- Request IDs available on `req.log` child logger inside controllers
- Health check / ping routes excluded from request logging (reduce noise)
- Works in both dev (pretty) and production (JSON) via the pino transport config

**Subtasks:**

**Install (5 min):**
- [x] `npm install pino-http` in `apps/backend`

**Wire middleware (30 min):**
- [x] Import `pinoHttp` in `apps/backend/src/server.ts`
- [x] Create `pino-http` instance using the shared `logger` from Task 10.1
- [x] Register before all routes (after `express.raw()` webhook route)
- [x] Exclude `/api/health` from logging via `autoLogging.ignore`
- [x] Remove the existing dev-only request logger block

**Request-scoped child logging:**
- [x] `req.log` available on all requests via pino-http's built-in `http.IncomingMessage` augmentation — no extra type declarations needed

**Verification:**
- [x] `curl http://localhost:3002/api/auth/me` — request + response logged with timing
- [x] Response log includes `responseTime` field (milliseconds)
- [x] Each request log has a unique `reqId` field
- [x] `/api/health` endpoint does NOT produce a log line
- [x] TypeScript build: 0 errors
- [x] 4 automated tests in `observability.test.ts` — all passing

---

### Task 10.3 — Global Crash Handlers (uncaughtException + unhandledRejection)

**Status:** ✅ Complete (2026-03-31)
**Story Points:** 2
**Priority:** P0 — Critical safety net, zero downtime risk
**Depends On:** Task 10.1 (logger must exist to log crashes)

**Description:**
Add `process.on('uncaughtException')` and `process.on('unhandledRejection')` handlers to `server.ts`. Without these, a single unhandled throw or rejected promise silently crashes the Node.js process — often with no log output at all (process exits before `console.error` flushes).

**Why it matters:**
- Node.js exits with code 1 on uncaught exceptions — no log, no alert, no trace
- In production with a process manager (PM2, Docker), the process restarts silently — the crash is invisible
- These handlers ensure the final error is always logged before exit

**Acceptance Criteria:**
- `process.on('uncaughtException', handler)` registered in `server.ts` before server starts
- `process.on('unhandledRejection', handler)` registered in `server.ts` before server starts
- Both handlers log at `fatal` level (highest severity) using the pino logger
- Both handlers call `process.exit(1)` after logging (clean shutdown signal to process manager)
- Graceful SIGTERM handler added (for Docker/Kubernetes pod shutdown)

**Subtasks:**

- [x] Add `uncaughtException` handler in `apps/backend/src/server.ts`
- [x] Add `unhandledRejection` handler in `apps/backend/src/server.ts`
- [x] Add graceful SIGTERM handler — `server.close()` → `prisma.$disconnect()` → `process.exit(0)`
- [x] Remove `process.on('beforeExit', ...)` Prisma disconnect from `database.ts` (consolidated into SIGTERM)
- [x] `server.listen()` return value captured as `const server` (required for `server.close()`)

**Verification:**
- [x] `uncaughtException` — logs `fatal` + exits with code 1 (automated test)
- [x] `unhandledRejection` — logs `fatal` + exits with code 1 (automated test)
- [x] SIGTERM — closes server, disconnects Prisma, exits with code 0 (automated test)
- [x] TypeScript build: 0 errors
- [x] 3 automated tests in `observability.test.ts` — all passing

---

### Task 10.4 — Error Tracking with Sentry

**Status:** 🔴 To Do
**Story Points:** 5
**Priority:** P1 — Required before production traffic
**Depends On:** Task 10.1, Task 10.3

**Description:**
Integrate Sentry for automated error capture, alerting, and stack trace aggregation. Sentry captures every unhandled exception and promise rejection, groups them by root cause, and sends alerts (email/Slack) when new errors appear. This is the difference between "we found out production was broken when a customer complained" vs "we got alerted within 30 seconds of the first error."

**Why it matters:**
- Pino logs to stdout — someone has to be watching. Sentry alerts proactively
- Sentry deduplicates errors — one broken endpoint generating 1,000 errors shows as 1 issue
- Sentry captures full stack traces, request context, and user context automatically
- Free tier (5k errors/month) is sufficient for this project size

**Prerequisites:**
- Create a Sentry account at sentry.io (free)
- Create a new project: Platform = Node.js, Name = GoEmu Backend
- Copy the DSN URL from Project Settings → Client Keys

**Acceptance Criteria:**
- `@sentry/node` installed in `apps/backend`
- Sentry initialized at the very top of `server.ts` (before any other imports)
- Sentry Express error handler registered after all routes (catches unhandled errors)
- `SENTRY_DSN` env var added to `env.ts` (optional — Sentry disabled if not set)
- Performance tracing enabled (captures slow requests)
- Errors grouped by `environment` tag: `staging` vs `production`
- Source maps uploaded on deploy (so Sentry shows TypeScript line numbers, not compiled JS)
- Frontend: optional `@sentry/react` for client-side error boundary

**Subtasks:**

**Install (5 min):**
- [ ] `npm install @sentry/node` in `apps/backend`
- [ ] `npm install @sentry/profiling-node` in `apps/backend` (performance profiling)

**Initialize Sentry (45 min):**
- [ ] Add `SENTRY_DSN` to `apps/backend/src/config/env.ts` as optional string
- [ ] Add `SENTRY_DSN=` to `.env.example`
- [ ] Add `SENTRY_ENVIRONMENT=staging` or `production` to `.env.example`
- [ ] Create `apps/backend/src/config/sentry.ts`:

```typescript
// apps/backend/src/config/sentry.ts
import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

export function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    console.warn('[Sentry] SENTRY_DSN not set — error tracking disabled');
    return;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    integrations: [nodeProfilingIntegration()],
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    profilesSampleRate: 1.0,
  });
}
```

- [ ] Call `initSentry()` as the **first line** of `server.ts` (before Express setup)
- [ ] Add `Sentry.setupExpressErrorHandler(app)` after all routes, before the global error handler
- [ ] In global error handler: call `Sentry.captureException(err)` for 5xx errors

**User context (30 min):**
- [ ] In `auth.middleware.ts`: set Sentry user context after successful auth:
```typescript
Sentry.setUser({ id: String(req.customer.id), username: req.customer.login });
```
- [ ] In logout handler: call `Sentry.setUser(null)` to clear user context

**Source maps (30 min — do at CI/CD time):**
- [ ] Add `@sentry/vite-plugin` to backend build (uploads source maps to Sentry on build)
- [ ] Set `SENTRY_AUTH_TOKEN` in CI/CD secrets
- [ ] Verify TypeScript line numbers appear in Sentry stack traces (not compiled JS)

**Verification:**
- [ ] Trigger a test error: `throw new Error('Sentry test — delete me')` in any route
- [ ] Confirm error appears in Sentry dashboard within 30 seconds
- [ ] Confirm error shows correct environment tag (`staging` or `production`)
- [ ] Confirm authenticated user ID appears in Sentry error context
- [ ] Remove test throw

---

### Task 10.5 — Log Aggregation & Retention (Staging + Production)

**Status:** 🔴 To Do
**Story Points:** 3
**Priority:** P1 — Required before production traffic
**Depends On:** Task 10.1, Task 10.2, Task 9.2 (CI/CD + deployment)

**Description:**
Route pino's JSON stdout output to a log aggregation service so logs are searchable, filterable, and retained beyond container restarts. Without this, all logs vanish when a Docker container restarts.

**Recommended options (choose one):**

| Option | Cost | Retention | Best for |
|---|---|---|---|
| **Datadog Logs** | ~$15/month (1GB/day) | 15 days | Full observability stack (logs + APM + dashboards) |
| **Papertrail** | Free (50MB/day) | 7 days | Simple, zero config, good for small teams |
| **AWS CloudWatch** | Pay-per-use (~$0.50/GB) | Configurable | If already on AWS |
| **Grafana Loki (self-hosted)** | Free | Unlimited | If running own infra |
| **Logtail / BetterStack** | Free (1GB/month) | 3 days free | Simple setup, modern UI |

**Recommended for GoEmu:** Papertrail (free tier) for staging, Datadog for production.

**Acceptance Criteria:**
- Staging: pino logs forwarded to Papertrail (or chosen service)
- Production: pino logs forwarded to chosen aggregation service
- Logs searchable by: `level`, `reqId`, `customerId`, `environment`
- Log retention: minimum 7 days staging, 30 days production
- Alert set up: any `fatal` or `error` level log triggers a Slack/email notification

**Subtasks:**

**Papertrail setup — Staging (45 min):**
- [ ] Create free Papertrail account at papertrailapp.com
- [ ] Create a new system: copy the `logs.papertrailapp.com:XXXXX` destination
- [ ] Install `pino-papertrail` or use `pino-syslog` + Docker log driver
- [ ] Recommended: use Docker `--log-driver syslog` pointing at Papertrail endpoint (no code change needed)
- [ ] Verify logs appear in Papertrail live tail
- [ ] Set up Papertrail alert: any line containing `"level":50` (error) or `"level":60` (fatal) → email

**Datadog setup — Production (1 hour):**
- [ ] Create Datadog account (14-day free trial)
- [ ] Install Datadog Agent on production host OR use `dd-agent` Docker sidecar
- [ ] Configure Datadog to tail Docker container stdout
- [ ] Add `DD_ENV=production`, `DD_SERVICE=goemu-backend`, `DD_VERSION=<git-sha>` env vars
- [ ] Create Datadog monitor: alert on error rate > 5 errors/minute
- [ ] Create Datadog dashboard: req/min, error rate, p99 response time, active sessions

**Verification:**
- [ ] Generate a test log: `logger.error('Log aggregation test')` in any route
- [ ] Confirm log appears in Papertrail/Datadog within 60 seconds
- [ ] Confirm log is searchable by `reqId`
- [ ] Confirm alert fires when `level=error` log is generated

---

### Task 10.6 — Frontend Error Boundary + Client-Side Error Reporting

**Status:** 🔴 To Do
**Story Points:** 3
**Priority:** P1 — Before production traffic
**Depends On:** Task 10.4 (Sentry DSN exists)

**Description:**
Add a React Error Boundary to catch unhandled render errors in the frontend, display a user-friendly fallback UI, and report crashes to Sentry. Without this, a JavaScript error in any component tree silently renders a blank white screen.

**Why it matters:**
- Unhandled React render errors currently show a blank white screen with no indication of failure
- Users report these as "the website is broken" — without Sentry, there's no way to know which component or why
- Error boundaries catch render-time errors; Sentry captures them and links to the user's session

**Acceptance Criteria:**
- `@sentry/react` installed in `apps/frontend`
- `Sentry.init()` called in `apps/frontend/src/main.tsx` before `ReactDOM.createRoot()`
- `VITE_SENTRY_DSN` env var used (Vite requires `VITE_` prefix for client-side vars)
- `ErrorBoundary` component wraps the entire app in `App.tsx`
- Fallback UI shown on crash: friendly message + "Reload page" button
- Sentry captures the component stack trace alongside the error

**Subtasks:**

**Install (5 min):**
- [ ] `npm install @sentry/react` in `apps/frontend`

**Initialize (30 min):**
- [ ] Add `VITE_SENTRY_DSN=` to `apps/frontend/.env.example`
- [ ] Add Sentry init to `apps/frontend/src/main.tsx`:
```typescript
import * as Sentry from '@sentry/react';
Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  integrations: [Sentry.browserTracingIntegration(), Sentry.replayIntegration()],
  tracesSampleRate: 0.1,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0, // always capture replay on error
});
```

**Error Boundary (30 min):**
- [ ] Create `apps/frontend/src/components/ErrorBoundary.tsx`:
```typescript
import * as Sentry from '@sentry/react';

const FallbackComponent = () => (
  <div style={{ padding: '2rem', textAlign: 'center' }}>
    <h2>Something went wrong</h2>
    <p>Our team has been notified. Please reload the page.</p>
    <button onClick={() => window.location.reload()}>Reload page</button>
  </div>
);

export const AppErrorBoundary = Sentry.withErrorBoundary(
  ({ children }) => <>{children}</>,
  { fallback: FallbackComponent, showDialog: false }
);
```
- [ ] Wrap `<App />` in `<AppErrorBoundary>` inside `main.tsx`
- [ ] Test: throw inside a component, confirm fallback renders and Sentry captures it

**Verification:**
- [ ] Introduce a deliberate `throw new Error('UI test')` in any component
- [ ] Confirm fallback UI renders (not blank screen)
- [ ] Confirm error appears in Sentry with component stack trace
- [ ] Remove test throw

---

### Summary — Observability Task Group

| Task | Description | Points | Priority | Status |
|---|---|---|---|---|
| **10.1** | Structured logging with Pino | 5 | P0 | ✅ Done (2026-03-30) |
| **10.2** | HTTP request logging with pino-http | 3 | P0 | ✅ Done (2026-03-31) |
| **10.3** | Global crash handlers (uncaughtException + unhandledRejection) | 2 | P0 | ✅ Done (2026-03-31) |
| **10.4** | Error tracking with Sentry | 5 | P1 | 🔴 To Do |
| **10.5** | Log aggregation & retention (Papertrail / Datadog) | 3 | P1 | 🔴 To Do |
| **10.6** | Frontend error boundary + Sentry React | 3 | P1 | 🔴 To Do |
| | **Total** | **21** | | **5 done / 16 remaining** |

**Recommended sprint order:**
```
1. ✅ Task 10.3 — Global crash handlers   (2 pts — DONE 2026-03-31)
2. ✅ Task 10.2 — pino-http request logs  (3 pts — DONE 2026-03-31)
3. Task 10.4 — Sentry backend             (5 pts, 2 hours, needs Sentry DSN)
4. Task 10.6 — Sentry frontend            (3 pts, 1 hour, needs 10.4 DSN)
5. Task 10.5 — Log aggregation            (3 pts, staging at any time, prod with 9.2 CI/CD)
```

---

## 1️⃣1️⃣ Health Checks & Metrics (2 tasks)

**Current Status:** 🟡 Partial — basic `/api/health` exists but lacks DB/Redis probes and no metrics endpoint
**Priority:** 🔥 HIGH — required for production ops and Docker/k8s liveness probes
**Progress:**
- 🟡 Task 11.1: Deep health check with DB + Redis liveness probes
- 🔴 Task 11.2: Metrics endpoint (request counts, latency, uptime stats)

---

### 🟡 11.1 Deep Health Check — DB + Redis Liveness Probes
**Status:** 🔴 To Do
**Story Points:** 3
**Priority:** P0 (Critical)
**Time Estimate:** 1–2 hours
**Depends on:** Nothing — self-contained
**Blocks:** Production deployment (Docker/k8s liveness probes need real health signal)

**Description:**
The current `GET /api/health` only reports process uptime. A production health check must verify that all critical dependencies (PostgreSQL via Prisma, Redis) are reachable. Docker and Kubernetes use this endpoint to decide whether to restart the container.

**What needs to change:**
- [`apps/backend/src/services/health.service.ts`](apps/backend/src/services/health.service.ts) — add async DB and Redis probes
- [`apps/backend/src/controllers/health.controller.ts`](apps/backend/src/controllers/health.controller.ts) — return 200/503 based on probe results

**Target response shape:**
```json
{
  "status": "ok",
  "timestamp": "2026-03-31T10:00:00.000Z",
  "uptime": 3600,
  "environment": "production",
  "checks": {
    "database": { "status": "ok", "latencyMs": 4 },
    "redis":    { "status": "ok", "latencyMs": 2 }
  }
}
```
Return HTTP `503` (not `200`) when any check fails — so load balancers pull the instance.

**Implementation plan:**

**health.service.ts (45 min):**
- [ ] Import `prisma` from `config/database.js` and `redisClient` from `config/redis.js`
- [ ] Add `checkDatabase()` — runs `prisma.$queryRaw\`SELECT 1\`` and measures latency
- [ ] Add `checkRedis()` — runs `redisClient.ping()` and measures latency
- [ ] Update `getHealthStatus()` to `async`, call both probes in `Promise.allSettled()`
- [ ] Return `status: 'ok'` only when all checks pass; `status: 'degraded'` otherwise

**health.controller.ts (15 min):**
- [ ] Make `getHealth` async
- [ ] Call `await healthService.getHealthStatus()`
- [ ] Set `res.status(503)` when `healthStatus.status !== 'ok'`
- [ ] Keep `res.json(healthStatus)` for the body regardless of status code

**Verification:**
- [ ] `curl http://localhost:3002/api/health` returns `200` with `checks.database.status: "ok"` and `checks.redis.status: "ok"`
- [ ] Stop Redis locally → endpoint returns `503` with `checks.redis.status: "error"`
- [ ] Stop Postgres locally → endpoint returns `503` with `checks.database.status: "error"`
- [ ] pino-http logging still suppresses `/api/health` from request logs (already configured in `server.ts`)

**Acceptance Criteria:**
- [ ] `GET /api/health` returns `200` only when DB and Redis are both reachable
- [ ] Returns `503` with informative body when any dependency is down
- [ ] DB and Redis latency reported in milliseconds
- [ ] No credentials or internal paths leaked in the response

---

### 🔴 11.2 Metrics Endpoint — Request Counts, Latency & Uptime Stats
**Status:** 🔴 To Do
**Story Points:** 5
**Priority:** P1 (High)
**Time Estimate:** 2–3 hours
**Depends on:** 11.1 (health service refactor is a natural pre-req)

**Description:**
A `/api/metrics` endpoint gives ops a lightweight dashboard without standing up a full Prometheus stack. It exposes request counts per route, p50/p99 latency, error rates, and process stats — all in JSON (easy to scrape or display in a simple dashboard).

**Implementation plan:**

**New file — `apps/backend/src/middleware/metrics.middleware.ts` (60 min):**
- [ ] Create in-memory store: `requestCount`, `errorCount`, `latencySamples[]` per route pattern
- [ ] Export `metricsMiddleware` — records `Date.now()` on `req`, writes to store on `res.on('finish')`
- [ ] Export `getMetrics()` — computes p50/p99 from latency samples, returns serialisable object
- [ ] Cap `latencySamples` at last 1000 entries per route to bound memory

**`server.ts` (5 min):**
- [ ] Register `metricsMiddleware` globally, after `pinoHttp` but before routes

**New file — `apps/backend/src/routes/metrics.routes.ts` (15 min):**
- [ ] `GET /api/metrics` — calls `getMetrics()`, returns JSON
- [ ] Protected by `requireAdminAuth` (metrics are internal — not public)
- [ ] Add Swagger JSDoc comment

**`apps/backend/src/routes/index.ts` (5 min):**
- [ ] Register `metricsRoutes` at `/metrics`

**Target response shape:**
```json
{
  "uptime": 3600,
  "timestamp": "2026-03-31T10:00:00.000Z",
  "requests": {
    "total": 1540,
    "errors": 23,
    "errorRate": "1.49%"
  },
  "routes": {
    "GET /api/health":   { "count": 120, "p50Ms": 3,  "p99Ms": 12 },
    "POST /api/auth/login": { "count": 87, "p50Ms": 210, "p99Ms": 890, "errors": 5 }
  },
  "process": {
    "memoryMb": 142,
    "cpuUserMs": 3200
  }
}
```

**Acceptance Criteria:**
- [ ] `GET /api/metrics` returns request counts and latency percentiles
- [ ] Endpoint requires admin auth — returns `401` without a valid admin session
- [ ] Metrics reset to zero on process restart (in-memory is acceptable for MVP)
- [ ] Swagger JSDoc comment present on the route

---

### Summary — Health Checks & Metrics Task Group

| Task | Description | Points | Priority | Status |
|---|---|---|---|---|
| **11.1** | Deep health check (DB + Redis probes) | 3 | P0 | 🔴 To Do |
| **11.2** | Metrics endpoint (counts, latency, uptime) | 5 | P1 | 🔴 To Do |
| | **Total** | **8** | | **0 done / 8 remaining** |

**Recommended sprint order:**
```
1. Task 11.1 — Deep health check   (3 pts, ~2 hrs — do first, unblocks Docker probes)
2. Task 11.2 — Metrics endpoint    (5 pts, ~3 hrs — can run in parallel after 11.1)
```

---

## 1️⃣2️⃣ Rate Limiting (2 tasks)

**Current Status:** ✅ Complete — all auth/signup endpoints rate-limited; Redis-backed counters survive restarts
**Priority:** 🔥 CRITICAL — public auth endpoints are brute-force and credential-stuffing targets
**Progress:**
- ✅ Task 12.1: Install `express-rate-limit` + apply global + per-route limits
- ✅ Task 12.2: Redis-backed rate limiting (distributed — survives restarts, multi-instance)

---

### ✅ 12.1 Rate Limiting — Global + Per-Route Limits
**Status:** ✅ Complete
**Story Points:** 4
**Priority:** P0 (Critical)
**Time Estimate:** 1–2 hours
**Depends on:** Nothing — standalone
**Blocks:** Go-live (auth endpoints must be rate-limited before production)

**Description:**
`POST /api/auth/login`, `POST /api/auth/register`, and `POST /api/signup` are public and have no rate limit. Without rate limiting, an attacker can run unlimited credential-stuffing or brute-force attempts. `express-rate-limit` is the standard Express solution and integrates cleanly with the existing middleware stack.

**Rate limit tiers (confirmed for this project):**

| Tier | Limit | Window | Applied to |
|---|---|---|---|
| Global | 200 req | 1 min | All `/api/*` routes |
| Auth-strict | 10 req | 15 min | `POST /api/auth/login`, `/api/auth/register`, `/api/signup` |
| Admin | 30 req | 1 min | `/api/admin/*` |

**Implementation plan:**

**Install (2 min):**
- [x] `npm install express-rate-limit` in `apps/backend` → `express-rate-limit@8.3.2`
- [x] Types bundled — no separate `@types` package needed

**New file — `apps/backend/src/middleware/rate-limit.middleware.ts`:**
- [x] `globalLimiter`, `authLimiter`, `adminLimiter` — upgraded to Redis-backed in Task 12.2
- [x] `makeLimiter()` factory with `passOnStoreError: true` (fail-open on Redis errors)

**`server.ts`:**
- [x] `globalLimiter` applied to all `/api` routes before `router.use('/api', routes)`

**Route files:**
- [x] `apps/backend/src/routes/auth.routes.ts` — `authLimiter` on `POST /login` and `POST /register`
- [x] `apps/backend/src/routes/signup.routes.ts` — `authLimiter` on `POST /`
- [x] `apps/backend/src/routes/index.ts` — `adminLimiter` on all 3 admin route groups

**Verification (all passed 2026-04-01):**
- [x] Requests 1–10 to `POST /api/auth/login` return `401` (wrong creds, pass limiter)
- [x] Requests 11–12 return `429 Too Many Requests`
- [x] `RateLimit-Limit: 10`, `RateLimit-Remaining: 0`, `RateLimit-Reset`, `RateLimit-Policy` present
- [x] Admin limiter: requests 1–30 return `401`, requests 31+ return `429`

**Acceptance Criteria:**
- [x] `express-rate-limit` installed and importable
- [x] Global limiter applied to all `/api` routes
- [x] Auth limiter applied to login, register, signup
- [x] Admin limiter applied to `/api/admin/*`
- [x] Returns `429` with JSON `{ error, message }` — consistent with project error format
- [x] `RateLimit-*` headers present in responses (for client awareness)

---

### ✅ 12.2 Redis-Backed Rate Limiting (Distributed)
**Status:** ✅ Complete
**Story Points:** 3
**Priority:** P1 (High)
**Time Estimate:** 1–2 hours
**Depends on:** 12.1 ✅

**Description:**
Task 12.1 uses in-memory rate limit counters — these reset on restart and don't share state across multiple backend instances. For a multi-container or auto-scaling production deployment, rate limit state must be stored in Redis so all instances share the same window counts.

**Implementation plan:**

**Install (2 min):**
- [x] `npm install rate-limit-redis` in `apps/backend` → `rate-limit-redis@4.3.1`

**Update `rate-limit.middleware.ts`:**
- [x] `RedisStore` imported from `rate-limit-redis`; existing `redisClient` (ioredis) from `config/redis.js`
- [x] ioredis adapter: `sendCommand: (...args) => redisClient.call(...args) as SendCommandFn`
- [x] `passOnStoreError: true` — fail-open on Redis errors (no 500, request passes through)
- [x] `buildRedisStore()` factory with try/catch guards constructor errors; logs store type at startup
- [x] `makeLimiter()` factory eliminates repetition across all 3 limiters
- [x] Key prefixes: `rl:global:`, `rl:auth:`, `rl:admin:`

**Verification (all passed 2026-04-01):**
- [x] Startup logs: `[RateLimit] ✅ Redis store active for "rl:global:"` / `rl:auth:` / `rl:admin:`
- [x] Redis key `rl:auth:127.0.0.1` present with TTL 838s (correct 15-min window)
- [x] Counter persisted across restart: `RateLimit-Remaining: 4` before → `3` after restart (counter survived)
- [x] Redis-down store error throws `MaxRetriesPerRequestError` → `passOnStoreError: true` absorbs it → `401` not `500`

**Acceptance Criteria:**
- [x] Rate limit counters survive a process restart
- [x] Redis stores keys with `rl:` prefix with correct TTL
- [x] Falls back gracefully when Redis is unavailable (no crash, no 500 — `passOnStoreError: true`)

---

### Summary — Rate Limiting Task Group

| Task | Description | Points | Priority | Status |
|---|---|---|---|---|
| **12.1** | Global + per-route rate limits (`express-rate-limit`) | 4 | P0 | ✅ Done |
| **12.2** | Redis-backed distributed rate limiting | 3 | P1 | ✅ Done |
| | **Total** | **7** | | **7 done / 0 remaining** |

---

## 1️⃣3️⃣ API Versioning (1 task)

**Current Status:** 🔴 Not implemented — all routes are under `/api/` with no version segment
**Priority:** 🟡 MEDIUM — not a blocker for MVP but must be planned before the first breaking API change

---

### 🔴 13.1 API Versioning — `/api/v1/` Route Prefix
**Status:** 🔴 To Do
**Story Points:** 4
**Priority:** P1 (High)
**Time Estimate:** 1–2 hours
**Depends on:** Nothing — purely additive

**Description:**
All routes are currently mounted at `/api/`. When the first breaking change arrives (e.g., changing a response field that the mobile app or a partner integration depends on), there is no safe path forward without versioning. Adding `/api/v1/` now, while the API is still controlled in-house, costs ~1 hour and prevents a costly migration later. The frontend is updated at the same time so there is no downtime.

**Implementation plan:**

**`apps/backend/src/routes/index.ts` (10 min):**
- [ ] Wrap all existing route registrations in a `v1Router`
- [ ] Export both `v1Router` (versioned) and a backward-compat alias

**`apps/backend/src/server.ts` (10 min):**
- [ ] Mount versioned router: `app.use('/api/v1', routes)`
- [ ] Keep legacy mount: `app.use('/api', routes)` — returns `301` redirect to `/api/v1/…` for 6-month deprecation window, then remove

**`apps/backend/src/config/swagger.ts` (15 min):**
- [ ] Update `servers[].url` to include `/api/v1` base path
- [ ] Update `info.version` to `'1.0.0'` (already set — confirm it matches)
- [ ] Regenerate Swagger at `GET /api-docs.json` and verify routes show `/api/v1/…` prefixes

**`apps/frontend/src/` (20 min):**
- [ ] Search all `fetch`/`axios` calls for `/api/` and update to `/api/v1/`
- [ ] Or: centralise base URL in a `src/api/client.ts` constant — update one line instead of many
- [ ] Run frontend dev server, confirm all API calls succeed

**Verification:**
- [ ] `curl http://localhost:3002/api/v1/health` → `200 { status: "ok" }`
- [ ] `curl http://localhost:3002/api/health` → `301` or still `200` (backward-compat)
- [ ] Swagger UI at `/api-docs` shows all routes with `/api/v1/` prefix
- [ ] Frontend login/profile/orders flows work end-to-end

**Acceptance Criteria:**
- [ ] All routes accessible at `/api/v1/…`
- [ ] `/api/…` routes continue to work (redirect or parallel mount) during transition period
- [ ] Swagger spec reflects versioned paths
- [ ] Frontend updated — no calls to the unversioned prefix remain
- [ ] No existing tests broken (update base URL in test helpers if needed)

---

### Summary — API Versioning Task Group

| Task | Description | Points | Priority | Status |
|---|---|---|---|---|
| **13.1** | `/api/v1/` route prefix + backward-compat alias | 4 | P1 | 🔴 To Do |
| | **Total** | **4** | | **0 done / 4 remaining** |

---

## 1️⃣4️⃣ Caching (2 tasks)

**Current Status:** 🔴 Not implemented — Redis is present for sessions only; no application-level caching
**Priority:** 🟡 HIGH — Splynx tariff API is slow (~800ms), called on every product page load, and changes at most once per day

---

### 🔴 14.1 Cache Splynx Tariffs in Redis (TTL 5 minutes)
**Status:** 🔴 To Do
**Story Points:** 5
**Priority:** P0 (High)
**Time Estimate:** 2–3 hours
**Depends on:** Nothing — Redis already available
**Blocks:** Nothing, but significantly improves product page performance

**Description:**
`GET /api/products` and `/api/products/internet` call Splynx tariff endpoints on every request. Splynx tariffs change rarely (daily or weekly), but the Splynx API is slow (~500–1000ms per call). Caching in Redis with a 5-minute TTL reduces Splynx API load by ~99% during normal traffic and makes product pages feel instant.

**Key file:** [`apps/backend/src/services/integrations/splynx-tariffs.service.ts`](apps/backend/src/services/integrations/splynx-tariffs.service.ts)

**Implementation plan:**

**New file — `apps/backend/src/services/cache.service.ts` (45 min):**
```typescript
import { redisClient } from '../config/redis.js';
import { logger } from '../config/logger.js';

export class CacheService {
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await redisClient.get(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch (err) {
      logger.warn({ err }, '[Cache] ⚠️  Redis GET failed — cache miss');
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
    } catch (err) {
      logger.warn({ err }, '[Cache] ⚠️  Redis SET failed — continuing without cache');
    }
  }

  async del(key: string): Promise<void> {
    try {
      await redisClient.del(key);
    } catch (err) {
      logger.warn({ err }, '[Cache] ⚠️  Redis DEL failed');
    }
  }
}

export const cacheService = new CacheService();
```

**Cache key constants (add to `cache.service.ts`):**
```typescript
export const CACHE_KEYS = {
  TARIFFS_ALL:      'tariffs:all',
  TARIFFS_INTERNET: 'tariffs:internet',
  TARIFFS_VOICE:    'tariffs:voice',
  TARIFFS_CUSTOM:   'tariffs:custom',
} as const;

export const CACHE_TTL = {
  TARIFFS: 5 * 60, // 5 minutes
} as const;
```

**`splynx-tariffs.service.ts` (30 min):**
- [ ] Import `cacheService` and `CACHE_KEYS`, `CACHE_TTL`
- [ ] In `getAllTariffs()`: check cache first → return if hit → fetch from Splynx if miss → store result → return
- [ ] In `getInternetTariffs()`, `getVoiceTariffs()`, `getCustomTariffs()`: same pattern with per-type keys
- [ ] Errors from cache (Redis down) must NOT bubble up — log warn and fall through to Splynx

**Cache invalidation — manual flush (15 min):**
- [ ] Add `DELETE /api/admin/cache/tariffs` endpoint (admin auth required)
- [ ] Calls `cacheService.del(CACHE_KEYS.TARIFFS_ALL)` + individual keys
- [ ] Used by ops when a tariff is manually updated in Splynx and immediate refresh is needed

**Verification:**
- [ ] First request hits Splynx (~500ms), second request returns in <10ms
- [ ] `redis-cli keys "tariffs:*"` shows the cached entries with correct TTL
- [ ] Kill Redis → product endpoints still work (fallback to live Splynx call)
- [ ] `DELETE /api/admin/cache/tariffs` clears keys; next request re-fetches from Splynx

**Acceptance Criteria:**
- [ ] `CacheService` singleton with `get`, `set`, `del` methods
- [ ] All Splynx tariff fetches use cache-aside pattern
- [ ] Cache miss falls through to Splynx — no error returned to client
- [ ] Redis down does NOT cause a 500 — logs warning and proceeds
- [ ] Manual flush endpoint available under admin auth
- [ ] Second request latency < 20ms (vs ~500ms cold)

---

### 🔴 14.2 Cache NBN Address Qualification Results
**Status:** 🔴 To Do
**Story Points:** 3
**Priority:** P1 (Medium)
**Time Estimate:** 1–2 hours
**Depends on:** 14.1 (CacheService must be built first)

**Description:**
`POST /api/nbn/qualify` calls the Leaptel API with a `locationId` and returns service availability. The same `locationId` is frequently re-qualified (e.g., a customer checks availability, adds to cart, comes back the next day). Leaptel results don't change often — a 30-minute TTL is safe. Caching these cuts Leaptel API costs and reduces latency on repeat qualifications.

**Implementation plan:**

**`apps/backend/src/services/nbn.service.ts` (30 min):**
- [ ] Add `CACHE_KEYS.NBN_QUALIFY` constant: `(locationId: string) => \`nbn:qualify:${locationId}\``
- [ ] Add `CACHE_TTL.NBN_QUALIFY: 30 * 60` (30 minutes)
- [ ] In `qualifyAddress(locationId)`: check cache → return if hit → call Leaptel → cache result → return
- [ ] Only cache successful qualifications (don't cache `AREA_NOT_SERVICEABLE` errors — they may change)

**Verification:**
- [ ] First qualify call hits Leaptel API; second call for same `locationId` returns from cache
- [ ] `redis-cli keys "nbn:qualify:*"` shows cached qualification results
- [ ] Leaptel API down → cached result still returned for known addresses
- [ ] TTL set to 1800s (`redis-cli ttl "nbn:qualify:LOC000069859684"` → ~1800)

**Acceptance Criteria:**
- [ ] Qualification results cached per `locationId` with 30-minute TTL
- [ ] Cache is key-scoped (`nbn:qualify:{locationId}`) — no cross-contamination
- [ ] Only successful responses cached — errors always re-fetched
- [ ] Uses shared `CacheService` from Task 14.1

---

### Summary — Caching Task Group

| Task | Description | Points | Priority | Status |
|---|---|---|---|---|
| **14.1** | Cache Splynx tariffs in Redis (5 min TTL) | 5 | P0 | 🔴 To Do |
| **14.2** | Cache NBN address qualification results (30 min TTL) | 3 | P1 | 🔴 To Do |
| | **Total** | **8** | | **0 done / 8 remaining** |

**Recommended sprint order:**
```
1. Task 14.1 — Tariff cache   (5 pts, ~3 hrs — highest ROI, biggest latency win)
2. Task 14.2 — NBN qual cache (3 pts, ~1 hr — depends on CacheService from 14.1)
```

---

## 📊 Production Readiness Summary (March 31, 2026)

| # | Feature Group | Tasks | Points | Status |
|---|---|---|---|---|
| 11 | Health Checks & Metrics | 11.1, 11.2 | 8 pts | 🔴 To Do |
| 12 | Rate Limiting | 12.1, 12.2 | 7 pts | ✅ Complete |
| 13 | API Versioning | 13.1 | 4 pts | 🔴 To Do |
| 14 | Caching | 14.1, 14.2 | 8 pts | 🔴 To Do |
| | **Total** | **7 tasks** | **27 pts** | **0 done / 27 remaining** |

**Recommended implementation order (by risk + value):**
```
Sprint A — Security (do before any public traffic):
  1. Task 12.1 — Rate limiting, in-memory      (4 pts, ~2 hrs)
  2. Task 12.2 — Rate limiting, Redis-backed   (3 pts, ~1 hr)

Sprint B — Performance (do before product launch):
  3. Task 14.1 — Tariff caching                (5 pts, ~3 hrs)
  4. Task 14.2 — NBN qualification caching     (3 pts, ~1 hr)

Sprint C — Ops (do before handing to ops team):
  5. Task 11.1 — Deep health check             (3 pts, ~2 hrs)
  6. Task 11.2 — Metrics endpoint              (5 pts, ~3 hrs)
  7. Task 13.1 — API versioning                (4 pts, ~2 hrs)
```
