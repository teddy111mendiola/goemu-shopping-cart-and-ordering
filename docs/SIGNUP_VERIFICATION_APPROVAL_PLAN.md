# Plan: Signup Verification & Approval Flow

## Context
Currently, signup creates a Splynx customer with `status: 'active'` immediately and creates a SUBMITTED order with no staff gate. The new requirement adds a human verification step: after signup, a Splynx helpdesk ticket is generated for staff to call the customer and verify the account. An approver then activates the customer via a GoEmu Admin Approvals panel, at which point SIMPLE orders are automatically advanced to PROVISIONING. NBN orders remain at SUBMITTED pending the separate qualification step.

---

## Flow

```
Customer signs up
  → Splynx customer created (status = 'new')
  → Splynx helpdesk ticket auto-created (non-critical)
  → GoEmu Customer + Order created (SUBMITTED)
  → Signup response: "Account pending verification"

Staff approver (GoEmu Admin Panel → /admin/approvals)
  → Sees table of customers with status='new' + SUBMITTED orders
  → Clicks Approve
    → Splynx customer updated to 'active'
    → GoEmu DB customer.splynxStatus updated to 'active'
    → SIMPLE orders (MOBILE/CLOUDTALK/IT_SERVICES): SUBMITTED → PROVISIONING
    → NBN orders: remain SUBMITTED (qualification triggered separately)
```

---

## Implementation Steps

### 1. Prisma Schema — Add splynxStatus to Customer
**File:** `prisma/schema.prisma`
- Add `splynxStatus  String  @default("new")` to the `Customer` model
- Run `npx prisma migrate dev --name add_customer_splynx_status`

---

### 2. Env Config — Add ADMIN_API_KEY
**File:** `apps/backend/src/config/env.ts`
- Add `ADMIN_API_KEY: z.string().min(16)` to the env schema
- Add `ADMIN_API_KEY=<generate-a-key>` to `.env`

---

### 3. Splynx Ticket Service — New Integration
**File:** `apps/backend/src/services/integrations/splynx-ticket.service.ts` *(new)*

```typescript
class SplynxTicketService {
  async createVerificationTicket(splynxCustomerId: number, name: string, phone: string): Promise<void>
}
export const splynxTicketService = new SplynxTicketService();
```

- Uses Splynx Admin Basic Auth (same credentials as splynx-customer.service.ts)
- Endpoint: `POST /admin/helpdesk/tickets`
- Payload: `{ customer_id, subject: 'Account Verification — Please call customer', message: '...name, phone...', type: 'question', priority: 'medium' }`
- ⚠️ Splynx helpdesk endpoint TBC — verify against Splynx API docs before implementation. Try `/admin/support/tickets` as fallback.
- Entire call is **non-critical** — wrap in try/catch, log warning, never fails signup

---

### 4. Signup Controller — Change to 'new' + Ticket
**File:** `apps/backend/src/controllers/signup.controller.ts`

Changes:
- Line ~201: Change `status: 'active'` → `status: 'new'` in `createCustomer()` call
- After GoEmu customer + order are created (step 6-7 currently), add:
  ```typescript
  // Non-critical: generate verification ticket
  splynxTicketService.createVerificationTicket(splynxCustomer.id, fullName, phone)
    .catch(err => console.warn('[Signup] ⚠️  Ticket creation failed:', err.message));
  ```
- Store `splynxStatus: 'new'` on the Prisma Customer create
- Update signup response message: `'Account created. Our team will contact you to verify your account before your order is processed.'`

---

### 5. Admin Auth Middleware
**File:** `apps/backend/src/middleware/admin-auth.middleware.ts` *(new)*

```typescript
export function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token || token !== env.ADMIN_API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
```

---

### 6. Approvals Service
**File:** `apps/backend/src/services/approvals.service.ts` *(new)*

Methods:
- `getPendingCustomers()` — query DB: `Customer WHERE splynxStatus = 'new'` with their `orders` (include SUBMITTED items)
- `approveCustomer(customerId: string)`:
  1. Fetch GoEmu customer (get splynxId)
  2. `splynxCustomerService.updateCustomer(splynxId, { status: 'active' })`
  3. `prisma.customer.update({ where: { id: customerId }, data: { splynxStatus: 'active' } })`
  4. Find all `SUBMITTED` orders for this customer
  5. For each SIMPLE order (MOBILE/CLOUDTALK/IT_SERVICES): `orderWorkflowService.transitionStatus(orderId, type, SUBMITTED, PROVISIONING, 'Approved by staff', 'admin')`
  6. NBN orders: no transition (remain SUBMITTED, returned in response so staff knows to trigger NBN qualification)
  7. Return `{ customer, advancedOrders, pendingNBNOrders }`

Reuses:
- `splynxCustomerService` (`apps/backend/src/services/integrations/splynx-customer.service.ts`)
- `orderWorkflowService` (`apps/backend/src/services/order-workflow.service.ts`)
- Prisma client from `apps/backend/src/config/database.ts`

---

### 7. Admin Approvals Controller + Routes
**File:** `apps/backend/src/controllers/admin-approvals.controller.ts` *(new)*
**File:** `apps/backend/src/routes/admin-approvals.routes.ts` *(new)*

Endpoints:
```
GET  /api/admin/approvals                    — list pending customers
POST /api/admin/approvals/:customerId/approve — approve customer
```

Both routes protected by `requireAdminAuth` middleware.
Register in `apps/backend/src/routes/index.ts`.
Include Swagger JSDoc on both routes.

---

### 8. Frontend — Admin Approvals Page
**File:** `apps/frontend/src/pages/admin/ApprovalsPage.tsx` *(new)*

- Simple admin key gate: if `sessionStorage.getItem('adminKey')` not set → render inline key entry form
- On valid key submit: store in sessionStorage, reload view
- Main view: table with columns — Name, Email, Phone, Order #, Order Type, Signed Up, Actions
- "Approve" button → `POST /api/admin/approvals/:customerId/approve` with `Authorization: Bearer <key>` header
- On success: remove row + show toast "Customer approved, order advanced"
- If NBN orders returned as pending: show note "NBN order requires qualification — trigger separately"
- Fetch: `GET /api/admin/approvals` with same Bearer header

**File:** `apps/frontend/src/App.tsx` (or router file)
- Add route `/admin/approvals` → `<ApprovalsPage />`
- No auth guard needed (the API key gate is in-page)

---

## Critical Files Modified
| File | Change |
|------|--------|
| `prisma/schema.prisma` | Add `splynxStatus` field to Customer |
| `apps/backend/src/config/env.ts` | Add `ADMIN_API_KEY` |
| `apps/backend/src/controllers/signup.controller.ts` | status='new', ticket call, splynxStatus on DB write |
| `apps/backend/src/routes/index.ts` | Register admin-approvals routes |
| `apps/frontend/src/App.tsx` | Add /admin/approvals route |

## New Files
| File | Purpose |
|------|---------|
| `apps/backend/src/services/integrations/splynx-ticket.service.ts` | Splynx helpdesk ticket creation |
| `apps/backend/src/middleware/admin-auth.middleware.ts` | Bearer token auth for admin routes |
| `apps/backend/src/services/approvals.service.ts` | Pending customer list + approval logic |
| `apps/backend/src/controllers/admin-approvals.controller.ts` | HTTP layer for approvals |
| `apps/backend/src/routes/admin-approvals.routes.ts` | Express routes + Swagger |
| `apps/frontend/src/pages/admin/ApprovalsPage.tsx` | Staff approvals UI |

---

## Verification
1. **Signup test**: sign up a new account → check Splynx customer has `status='new'` → check Splynx helpdesk for new ticket → check GoEmu DB `customer.splynxStatus='new'` → check order status is `SUBMITTED`
2. **Approval test**: navigate to `/admin/approvals` → enter ADMIN_API_KEY → verify pending customer appears → click Approve → verify Splynx customer is now `status='active'` → verify SIMPLE order advanced to `PROVISIONING` → customer row removed from list
3. **NBN approval test**: approve a customer with NBN order → verify order stays `SUBMITTED` → verify pending NBN note shown in UI
4. **Auth test**: call `GET /api/admin/approvals` without Bearer token → expect 401
