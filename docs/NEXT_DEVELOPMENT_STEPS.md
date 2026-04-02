# Next Development Steps - GoEmu Project

**Date:** February 13, 2026
**Current Project:** C:\Emutel\workspace\goemu
**Status:** Foundation 70% Complete - Ready for Authentication Phase

---

## 📊 Current State Analysis

### ✅ What You Have Completed

**Infrastructure:**
- ✅ Monorepo structure with npm workspaces
- ✅ TypeScript configuration across all packages
- ✅ ESLint & Prettier setup
- ✅ Git repository initialized

**Frontend:**
- ✅ React + Vite in `apps/frontend`
- ✅ Basic folder structure (config, main.tsx)
- ✅ Development server working

**Backend:**
- ✅ Express + TypeScript in `apps/backend`
- ✅ Structured folders (controllers, routes, services, webhooks)
- ✅ server.ts entry point

**Database:**
- ✅ Prisma ORM configured with PostgreSQL
- ✅ Basic schema (Customer, Order, OrderItem, Product)
- ✅ Migrations set up

**Shared Packages:**
- ✅ `@shared/shared-types` - Type definitions
- ✅ `@shared/shared-utils` - Utility functions

### 📝 What's Different from Original Plan

The migration plan recommended Next.js + NestJS, but you've chosen:
- **React + Vite** instead of Next.js (✅ Valid choice - faster dev experience)
- **Express** instead of NestJS (✅ Valid choice - simpler, less boilerplate)
- **npm workspaces** instead of Turborepo (✅ Valid choice - works great)

**This is perfectly fine!** Your stack is simpler and easier to work with initially.

---

## 🎯 Development Roadmap Overview

### Phase Status

| Phase | Status | Completion | Priority |
|-------|--------|------------|----------|
| **Phase 1: Foundation** | 🟡 In Progress | 70% | Continue |
| **Phase 2: Authentication** | 🔴 Not Started | 0% | **NEXT** |
| **Phase 3: Cart & Orders** | 🔴 Not Started | 0% | After Auth |
| **Phase 4: NBN Integration** | 🔴 Not Started | 0% | After Cart |
| **Phase 5: Other Services** | 🔴 Not Started | 0% | After NBN |
| **Phase 6: Payments & Admin** | 🔴 Not Started | 0% | Final |

---

## 🚀 IMMEDIATE NEXT STEPS (Week 1-2)

### Priority 1: Complete Database Schema (2-3 hours)

**Why:** Your current schema is too basic. You need User, Session, and expanded Order models for authentication and the full GoEmu feature set.

#### Task 1.1: Update Prisma Schema

**File:** `prisma/schema.prisma`

**Add these models:**

```prisma
// ============================================
// USERS & AUTHENTICATION
// ============================================

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String
  firstName     String
  lastName      String
  phone         String?
  role          UserRole  @default(CUSTOMER)
  emailVerified Boolean   @default(false)

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  customer      Customer?
  sessions      Session[]

  @@map("users")
}

enum UserRole {
  CUSTOMER
  ADMIN
  SUPPORT
}

model Session {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("sessions")
}

// ============================================
// EXPANDED CUSTOMER MODEL
// ============================================

// Update your existing Customer model to:
model Customer {
  id          String   @id @default(cuid())
  userId      String   @unique
  companyName String?
  abn         String?
  industry    String?

  // Address
  street      String
  suburb      String
  state       String
  postcode    String

  // External IDs
  splynxId    Int?     @unique

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  orders      Order[]
  services    Service[]

  @@map("customers")
}

// ============================================
// EXPANDED ORDER MODEL
// ============================================

// Update your existing Order model to:
model Order {
  id              String      @id @default(cuid())
  orderNumber     String      @unique
  customerId      String

  status          OrderStatus @default(SUBMITTED)
  productType     ProductType

  // Pricing
  subtotal        Decimal     @db.Decimal(10, 2)
  tax             Decimal     @db.Decimal(10, 2)
  total           Decimal     @db.Decimal(10, 2)

  // External references
  splynxServiceId Int?
  providerOrderId String?

  // Metadata
  metadata        Json?

  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  customer        Customer    @relation(fields: [customerId], references: [id])
  items           OrderItem[]
  statusHistory   OrderStatusHistory[]

  @@index([customerId])
  @@index([status])
  @@index([productType])
  @@map("orders")
}

enum OrderStatus {
  SUBMITTED
  QUALIFYING
  QUALIFIED
  APPOINTMENT_REQUIRED
  APPOINTMENT_SCHEDULED
  PENDING_ACTIVATION
  PROVISIONING
  ACTIVATED
  COMPLETE
  EXCEPTION
  CANCELLED
}

enum ProductType {
  NBN
  MOBILE
  CLOUDTALK
  IT_SERVICES
}

// Keep your existing OrderItem model

model OrderStatusHistory {
  id        String      @id @default(cuid())
  orderId   String

  status    OrderStatus
  source    String      // 'customer', 'system', 'admin', 'provider'
  note      String?

  createdAt DateTime    @default(now())

  order     Order       @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@index([orderId])
  @@map("order_status_history")
}

// ============================================
// SERVICES (Active Services)
// ============================================

model Service {
  id              String        @id @default(cuid())
  customerId      String
  orderId         String?

  type            ProductType
  status          ServiceStatus @default(ACTIVE)

  name            String
  description     String?
  monthlyPrice    Decimal       @db.Decimal(10, 2)

  // External references
  splynxServiceId Int?          @unique
  providerRef     String?

  // Dates
  activatedAt     DateTime?
  suspendedAt     DateTime?
  cancelledAt     DateTime?

  // Metadata (service-specific config)
  metadata        Json?

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  customer        Customer      @relation(fields: [customerId], references: [id])

  @@index([customerId])
  @@index([type])
  @@index([status])
  @@map("services")
}

enum ServiceStatus {
  ACTIVE
  SUSPENDED
  CANCELLED
}

// ============================================
// PAYMENTS
// ============================================

model Payment {
  id              String        @id @default(cuid())
  customerId      String
  orderId         String?

  amount          Decimal       @db.Decimal(10, 2)
  status          PaymentStatus @default(PENDING)

  gateway         String        // 'stripe', 'square', etc.
  gatewayRef      String?       // Payment intent ID

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([customerId])
  @@index([orderId])
  @@map("payments")
}

enum PaymentStatus {
  PENDING
  PROCESSING
  SUCCESS
  FAILED
  REFUNDED
}

// ============================================
// NBN SPECIFIC
// ============================================

model NBNQualification {
  id              String   @id @default(cuid())
  customerId      String

  // Address
  locationId      String
  formattedAddress String

  // Technical details
  technology      String
  serviceClass    String?
  csaId           String?

  // Speed tiers
  speedTiers      String[] // Array of supported tiers

  // Results
  qualified       Boolean
  hasExistingService Boolean @default(false)

  // Metadata (full qualification response)
  metadata        Json?

  createdAt       DateTime @default(now())

  @@index([customerId])
  @@index([locationId])
  @@map("nbn_qualifications")
}
```

#### Task 1.2: Run Migration

```bash
# Navigate to project root
cd C:\Emutel\workspace\goemu

# Create migration
npx prisma migrate dev --name add_goemu_complete_schema

# Generate Prisma Client
npx prisma generate

# Optional: Open Prisma Studio to verify
npx prisma studio
```

**Expected Result:**
- ✅ New tables created in database
- ✅ Prisma Client regenerated with new types
- ✅ No errors in migration

---

### Priority 2: Build Authentication System (1-2 days)

**Why:** Authentication is the foundation. You need users to log in before they can order services.

#### Task 2.1: Install Dependencies

```bash
# Backend auth dependencies
npm install bcryptjs jsonwebtoken -w @goemu/backend
npm install -D @types/bcryptjs @types/jsonwebtoken -w @goemu/backend

# Frontend state management
npm install zustand -w @goemu/frontend
npm install react-hook-form zod @hookform/resolvers -w @goemu/frontend
```

#### Task 2.2: Create Backend Auth Structure

**Create these files:**

```
apps/backend/src/
├── controllers/
│   └── auth.controller.ts    # Registration, login, refresh endpoints
├── services/
│   └── auth.service.ts       # Business logic (hash passwords, generate tokens)
├── middleware/
│   └── auth.middleware.ts    # JWT verification middleware
├── routes/
│   └── auth.routes.ts        # Auth route definitions
└── types/
    └── auth.types.ts         # TypeScript interfaces
```

#### Task 2.3: Implement Auth Endpoints

**Endpoints to create:**

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Create new user account | ❌ No |
| POST | `/api/auth/login` | Login with email/password | ❌ No |
| POST | `/api/auth/refresh` | Get new access token | ✅ Refresh token |
| GET | `/api/auth/me` | Get current user profile | ✅ Access token |
| POST | `/api/auth/logout` | Invalidate refresh token | ✅ Access token |

#### Task 2.4: Implement JWT Strategy

**Token Configuration:**
- **Access Token:** Short-lived (15 minutes), used for API requests
- **Refresh Token:** Long-lived (7 days), used to get new access tokens
- Store refresh tokens in database (Session model)
- Sign with secret from environment variables

**Environment Variables to Add:**

```env
# Add to .env
JWT_SECRET="your-secret-key-here-min-32-chars"
JWT_REFRESH_SECRET="your-refresh-secret-key-here"
```

#### Task 2.5: Create Frontend Auth Pages

**Create these files:**

```
apps/frontend/src/
├── pages/
│   ├── LoginPage.tsx         # Login form
│   ├── RegisterPage.tsx      # Registration form
│   └── DashboardPage.tsx     # Protected dashboard home
├── stores/
│   └── authStore.ts          # Zustand auth state
├── hooks/
│   └── useAuth.ts            # Auth hook
└── components/
    ├── ProtectedRoute.tsx    # Route guard component
    └── AuthLayout.tsx        # Layout for auth pages
```

#### Task 2.6: Add Routing

```bash
npm install react-router-dom -w @goemu/frontend
```

**Routes to add:**
- `/` - Home page (public)
- `/login` - Login page (public)
- `/register` - Register page (public)
- `/dashboard` - Dashboard (protected)
- `/orders` - Orders list (protected)

---

### Priority 3: Set Up Environment Variables (30 minutes)

#### Task 3.1: Update .env File

```env
# Existing
DATABASE_URL="postgresql://postgres:password@localhost:5432/goemu_shopping"
NODE_ENV="development"
PORT="3001"
VITE_API_URL="http://localhost:3001"

# Add these new variables
JWT_SECRET="your-super-secret-jwt-key-minimum-32-characters-long"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-minimum-32-characters-long"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Future use (add now for structure)
LEAPTEL_USER="your_leaptel_username"
LEAPTEL_PASS="your_leaptel_password"
SPLYNX_KEY="your_splynx_api_key"
SPLYNX_SECRET="your_splynx_api_secret"
```

#### Task 3.2: Update .env.example

Copy the same structure to `.env.example` with placeholder values.

#### Task 3.3: Add Validation

Update `apps/backend/src/config/env.ts` to validate new JWT variables.

---

## 📅 Detailed Week-by-Week Plan

### **Week 1: Authentication Foundation**

**Days 1-2:**
- ✅ Update Prisma schema
- ✅ Run migrations
- ✅ Install auth dependencies
- ✅ Create backend auth structure (files/folders)

**Days 3-4:**
- ✅ Implement auth.service.ts (password hashing, token generation)
- ✅ Implement auth.controller.ts (register, login endpoints)
- ✅ Create auth.middleware.ts (JWT verification)
- ✅ Add auth routes to server.ts

**Day 5:**
- ✅ Test auth endpoints with Postman/Thunder Client
- ✅ Fix any bugs
- ✅ Write basic tests (optional but recommended)

### **Week 2: Frontend Authentication**

**Days 1-2:**
- ✅ Install frontend dependencies (react-router-dom, zustand, react-hook-form)
- ✅ Create authStore.ts (Zustand state management)
- ✅ Create useAuth hook
- ✅ Set up React Router

**Days 3-4:**
- ✅ Build LoginPage.tsx with form validation
- ✅ Build RegisterPage.tsx with form validation
- ✅ Create ProtectedRoute component
- ✅ Build basic DashboardPage.tsx

**Day 5:**
- ✅ Test complete auth flow (register → login → dashboard)
- ✅ Add error handling and loading states
- ✅ Polish UI

---

## 🎯 After Authentication (Week 3+)

### Week 3: Shopping Cart & Industry Personalization

1. **Port Industry Data from Wireframe**
   - Copy industry data from `goemu-wireframe/src/App.js`
   - Create `packages/shared-types/src/industries.ts`
   - Define TypeScript interfaces

2. **Create Cart Store**
   - Port BundleContext logic from wireframe
   - Create Zustand cart store
   - Add persistence to localStorage

3. **Build UI Components**
   - Industry selector component
   - Cart drawer/modal
   - Cart banner (sticky bottom)

### Week 4-5: NBN Service Integration

1. **Backend Integration**
   - Port Leaptel integration from wireframe `server.js`
   - Fix SSL certificate issue (no more `rejectUnauthorized: false`)
   - Create NBN controller, service, routes

2. **Frontend UI**
   - Address search page
   - Qualification results
   - Plan selection
   - Add to cart

3. **Activation Portal**
   - Multi-step form
   - Installation preferences
   - Confirmation

### Week 6-7: Mobile Services

1. **Backend**
   - Mobile plans endpoint
   - Activation endpoint

2. **Frontend**
   - Plans page
   - SIM type selection (physical/eSIM)
   - Number porting flow
   - Activation portal

### Week 8-9: CloudTalk (VoIP)

1. **Backend**
   - Port Thirdlane integration from wireframe
   - Tenant management
   - Extension provisioning

2. **Frontend**
   - CloudTalk features page
   - Extension management UI
   - Activation wizard

### Week 10-11: IT Services

1. **Backend**
   - IT services endpoints
   - CIPP integration (Microsoft 365)

2. **Frontend**
   - IT services page (M365, E-Protect, E-Backup, E-Pass)
   - Service selection
   - Activation portal

### Week 12-13: Payments & Orders

1. **Stripe Integration**
   - Payment intent creation
   - Payment form (Stripe Elements)
   - Webhook handling

2. **Order Management**
   - Order workflow engine
   - Status transitions
   - Order history page
   - Order details page

### Week 14: Admin Dashboard

1. **Admin Backend**
   - Admin-only endpoints
   - Role-based access control

2. **Admin Frontend**
   - Admin layout
   - Order management
   - Customer management
   - Statistics dashboard

---

## 🆕 Task 3.6 — Signup Verification & Approval Flow (Added March 2026)

> **Reference:** `docs/SIGNUP_VERIFICATION_APPROVAL_PLAN.md`

New requirement: all new signups must be staff-verified before orders are processed.

**What changes:**
- Signup creates Splynx customer as `status='new'` (not `'active'`)
- Splynx helpdesk ticket auto-generated after signup (non-critical)
- New GoEmu Admin Approvals page (`/admin/approvals`) for staff
- Approver clicks Approve → Splynx updated to `'active'` + SIMPLE orders auto-advanced to `PROVISIONING`
- NBN orders remain `SUBMITTED` pending separate qualification step

**Key files affected:** `signup.controller.ts`, `prisma/schema.prisma`, + 6 new files
**Story Points:** 13 | **Priority:** P1 — do before production launch

---

## 🔑 Key Files Reference

### Backend Key Files

```
apps/backend/src/
├── server.ts                 # Main entry point
├── config/
│   └── env.ts               # Environment validation
├── controllers/
│   ├── auth.controller.ts   # Auth endpoints
│   ├── orders.controller.ts # Orders endpoints
│   └── customers.controller.ts
├── services/
│   ├── auth.service.ts      # Auth business logic
│   ├── prisma.service.ts    # Prisma client wrapper
│   └── integrations/
│       ├── leaptel.service.ts
│       ├── splynx.service.ts
│       └── thirdlane.service.ts
├── middleware/
│   ├── auth.middleware.ts   # JWT verification
│   ├── error.middleware.ts  # Global error handler
│   └── logger.middleware.ts # Request logging
└── routes/
    ├── auth.routes.ts
    ├── orders.routes.ts
    └── index.ts             # Combine all routes
```

### Frontend Key Files

```
apps/frontend/src/
├── main.tsx                 # Entry point
├── App.tsx                  # Root component with router
├── pages/
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── DashboardPage.tsx
│   ├── OrdersPage.tsx
│   ├── services/
│   │   ├── NBNPage.tsx
│   │   ├── MobilePage.tsx
│   │   ├── CloudTalkPage.tsx
│   │   └── ITServicesPage.tsx
│   └── activate/
│       ├── NBNActivation.tsx
│       ├── MobileActivation.tsx
│       └── CloudTalkActivation.tsx
├── components/
│   ├── layouts/
│   │   ├── Header.tsx
│   │   ├── Footer.tsx
│   │   └── ProtectedRoute.tsx
│   ├── cart/
│   │   ├── CartDrawer.tsx
│   │   ├── CartBanner.tsx
│   │   └── CartItem.tsx
│   └── industry/
│       └── IndustrySelector.tsx
├── stores/
│   ├── authStore.ts         # Authentication state
│   ├── cartStore.ts         # Shopping cart state
│   └── industryStore.ts     # Industry selection
├── hooks/
│   ├── useAuth.ts
│   ├── useCart.ts
│   └── useOrders.ts
└── config/
    └── env.ts               # Frontend env validation
```

---

## 🛠️ Development Commands Quick Reference

### Daily Commands

```bash
# Start both frontend and backend
npm run dev

# Start only frontend
npm run dev -w @goemu/frontend

# Start only backend
npm run dev -w @goemu/backend

# Build everything
npm run build

# Lint and format
npm run lint
npm run format
```

### Database Commands

```bash
# Create migration after schema changes
npx prisma migrate dev --name <description>

# Generate Prisma Client
npx prisma generate

# Open database GUI
npx prisma studio

# Reset database (WARNING: deletes data)
npx prisma migrate reset
```

### Testing Commands

```bash
# Test backend endpoints (use Thunder Client, Postman, or curl)
curl http://localhost:3001/api/health
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test1234","firstName":"Test","lastName":"User"}'
```

---

## 📚 Resources & References

### Documentation Links

- **Your Project Docs:**
  - [Current State Analysis](./CURRENT_STATE_ANALYSIS.md)
  - [Modern Architecture Plan](./MODERN_ARCHITECTURE_PLAN.md)
  - [Migration ClickUp Tickets](./MIGRATION_CLICKUP_TICKETS.md)
  - [Quick Start Guide](./QUICK_START_GUIDE.md)

- **Technology Docs:**
  - [Prisma](https://www.prisma.io/docs/)
  - [React](https://react.dev/)
  - [Vite](https://vitejs.dev/)
  - [Express](https://expressjs.com/)
  - [Zustand](https://github.com/pmndrs/zustand)
  - [React Hook Form](https://react-hook-form.com/)

### Code to Preserve from Wireframe

When you get to service integrations, reference these sections from `goemu-wireframe`:

- **Leaptel Integration:** `server.js` lines 309-558
- **Splynx Integration:** `server.js` lines 796-853
- **Thirdlane Integration:** `server.js` lines 860-1133
- **Industry Data:** `App.js` industries object
- **Cart Logic:** `App.js` BundleContext
- **Order Workflows:** `docs/ORDER_WORKFLOWS_VISUAL_SUMMARY.md`

---

## ✅ Success Criteria

### Phase 1 Complete (Authentication) - Week 2
- [ ] User can register with email/password
- [ ] User can login and receive JWT tokens
- [ ] Protected routes redirect to login
- [ ] User can access dashboard after login
- [ ] Token refresh works automatically
- [ ] Logout clears tokens and redirects to login

### Phase 2 Complete (Cart & Orders) - Week 4
- [ ] User can select industry
- [ ] Content personalizes based on industry
- [ ] User can add items to cart
- [ ] Cart persists in localStorage
- [ ] User can view cart
- [ ] User can checkout and create order

### Phase 3 Complete (Services) - Week 11
- [ ] NBN address search works
- [ ] NBN qualification returns results
- [ ] Mobile plans display
- [ ] CloudTalk features work
- [ ] IT services can be selected
- [ ] All services can be added to cart

### Phase 4 Complete (Production) - Week 14
- [ ] Payment processing works (Stripe)
- [ ] Orders are created in database
- [ ] Order status updates work
- [ ] Admin can manage orders
- [ ] Notifications are sent
- [ ] All integrations functional

---

## 🚨 Common Pitfalls to Avoid

1. **Don't skip authentication** - It's tempting to build features first, but you'll regret it later
2. **Don't bypass SSL certificates** - Fix the Leaptel SSL issue properly
3. **Don't hardcode secrets** - Always use environment variables
4. **Don't skip migrations** - Always create Prisma migrations for schema changes
5. **Don't commit .env files** - They're in .gitignore for a reason
6. **Don't skip TypeScript types** - They catch bugs before runtime
7. **Don't skip testing** - At least test critical auth and payment flows

---

## 🎯 Your Immediate Action Plan

### RIGHT NOW (Next 2 hours):

1. **Update Prisma Schema** (30 min)
   - Open `prisma/schema.prisma`
   - Add User, Session, and expanded models (copy from above)
   - Save file

2. **Run Migration** (5 min)
   ```bash
   npx prisma migrate dev --name add_goemu_complete_schema
   npx prisma generate
   ```

3. **Install Dependencies** (5 min)
   ```bash
   npm install bcryptjs jsonwebtoken -w @goemu/backend
   npm install -D @types/bcryptjs @types/jsonwebtoken -w @goemu/backend
   npm install zustand react-hook-form zod @hookform/resolvers -w @goemu/frontend
   npm install react-router-dom -w @goemu/frontend
   ```

4. **Create Auth File Structure** (10 min)
   ```bash
   mkdir -p apps/backend/src/controllers
   mkdir -p apps/backend/src/services
   mkdir -p apps/backend/src/middleware
   mkdir -p apps/backend/src/types
   touch apps/backend/src/controllers/auth.controller.ts
   touch apps/backend/src/services/auth.service.ts
   touch apps/backend/src/middleware/auth.middleware.ts
   ```

5. **Update Environment Variables** (5 min)
   - Open `.env`
   - Add JWT_SECRET and JWT_REFRESH_SECRET
   - Generate secrets: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

### NEXT (Tomorrow):

Start implementing the authentication backend:
- Create auth.service.ts with password hashing and token generation
- Create auth.controller.ts with register and login endpoints
- Create auth.middleware.ts for JWT verification
- Test with Postman/Thunder Client

---

**Last Updated:** February 13, 2026
**Next Review:** After completing authentication (estimated Week 2)

---

**Ready to start?** Begin with the Prisma schema update! 🚀
