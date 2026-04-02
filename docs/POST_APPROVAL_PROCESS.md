# Post-Approval Process — GoEmu

This document describes everything that happens after an EmuTel staff member clicks
**Approve** on a pending customer registration in the Admin Approvals panel.

---

## Context: Why Approvals Exist

When a customer completes the signup wizard (`POST /api/signup`), their account is
created in Splynx with `status = "new"`. No Stripe Customer is created yet — only the
raw `paymentMethodId` (tokenised by Stripe Elements on the frontend) is stored in the
GoEmu database as `pendingPaymentMethodId`. The customer cannot log in or use any
services until a staff member approves them.

---

## Trigger

**Button:** Approve (Admin Approvals panel — `/admin/approvals`)

**API call made by the frontend:**

```
POST /api/admin/approvals/:customerId/approve
Auth: session cookie (requireAdminAuth — req.session.isAdmin = true)
Body: (none)
```

**Response:**
```json
{
  "success": true,
  "message": "Customer approved and account activated.",
  "splynxId": 6,
  "advancedOrders": ["<orderId>"],      // SIMPLE orders moved to PROVISIONING
  "pendingNBNOrders": ["<orderId>"]     // NBN orders staying at SUBMITTED
}
```

---

## Step-by-Step Execution (`approvalsService.approveCustomer`)

### Step 1 — Fetch GoEmu Customer

Loads the customer record including all orders currently at `SUBMITTED` status.
Throws `404` if not found or if `splynxId` is missing.

```
GoEmu DB → prisma.customer.findUnique({ where: { id }, include: { orders: SUBMITTED } })
```

---

### Step 2 — Activate Customer in Splynx

```
Splynx API: PUT /admin/customers/customer/:splynxId
Payload includes: { status: "active", ...all other existing fields }
```

- Splynx PUT returns `null` on success — the service re-fetches with a GET to confirm.
- Fields stripped before PUT: `id`, `password`, `created_date`, `date_add`,
  `last_online`, `last_update`, `mrr_total`, `daily_prepaid_cost`

```
Splynx API: GET /admin/customers/customer/:splynxId  ← re-fetch to confirm
```

Log: `[Approvals] ✅ Splynx customer {id} set to active`

---

### Step 3 — Create Stripe Customer + Attach Payment Method

This step only runs if `customer.pendingPaymentMethodId` is present in the GoEmu DB.

#### 3a. Create Stripe Customer
```
Stripe API: POST /v1/customers
Body: { email, name }
Returns: { id: "cus_..." }
```

#### 3b. Attach PaymentMethod and set as default
```
Stripe API: POST /v1/payment_methods/:paymentMethodId/attach
Body: { customer: "cus_..." }

Stripe API: POST /v1/customers/:customerId
Body: { invoice_settings: { default_payment_method: paymentMethodId } }
```

Log: `[Approvals] ✅ Stripe customer created and payment method attached: cus_...`

#### 3c. Register Stripe Customer in Splynx billing tab (fire-and-forget, non-critical)
```
Splynx API: POST /admin/customers/customer/:splynxId/payment-accounts
Body: { payment_type: "credit_card", token: "cus_..." }
```

This registers the Stripe Customer ID as a payment account in the Splynx billing tab.
Failure here is non-critical — logged as a warning, approval continues.

Requires Splynx API permission: **Customers → Customer payment accounts → Create**

---

### Step 4 — Update GoEmu DB

```
GoEmu DB → prisma.customer.update({
  splynxStatus: "active",
  stripeCustomerId: "cus_...",   // only if Stripe succeeded
  pendingPaymentMethodId: null,  // cleared regardless
})
```

---

### Step 5 — Advance Orders

Order advancement depends on product type:

#### SIMPLE orders (MOBILE / CLOUDTALK / IT_SERVICES)
```
Order status: SUBMITTED → PROVISIONING
```
- A workflow history entry is written via `orderWorkflowService.transitionStatus()`
- `prisma.order.update({ status: "PROVISIONING" })`
- Logged in `result.advancedOrders[]`

#### NBN orders
```
Order status: SUBMITTED (unchanged)
```
- Stays at `SUBMITTED` — qualification must be triggered separately by staff
- Logged in `result.pendingNBNOrders[]`

---

## NBN Order — What Comes Next

After approval, NBN orders remain at `SUBMITTED`. Staff must trigger the full NBN
qualification + ordering workflow. The canonical NBN workflow is:

```
SUBMITTED
  → QUALIFYING          (Leaptel address check in progress)
  → QUALIFIED           (address is serviceable)
  → APPOINTMENT_REQUIRED  (tech visit needed — new infra path)
    → APPOINTMENT_SCHEDULED
    → TECH_VISIT_COMPLETE
    → PENDING_ACTIVATION
  → PENDING_ACTIVATION  (existing infra shortcut — skip tech visit)
  → ACTIVATED           (Splynx internet service created + active)
  → COMPLETE
```

Exception path (any active stage):
```
→ EXCEPTION   (staff resolves)
  → CANCELLED (terminal)
```

### NBN APIs used after approval

#### Address Qualification (no auth required)
```
POST /api/nbn/qualify
Body: { locationId: "LOC-ABC123" }
Returns: { qualified: true, speedTiers: [...], technology: "FTTP" }
```

#### Place NBN Order (requires customer session cookie)
```
POST /api/nbn/orders
Auth: session cookie (requireAuth)
Body: {
  locationId, address, suburb, state, postcode,
  planName, speedTier, contactName, contactPhone, contactEmail,
  existingInfra: boolean   // true = skip tech visit
}
```

This endpoint:
1. Advances order `SUBMITTED → QUALIFYING → QUALIFIED`
2. If `existingInfra = true`: `QUALIFIED → PENDING_ACTIVATION`
3. If `existingInfra = false`: `QUALIFIED → APPOINTMENT_REQUIRED`
4. Submits the service order to Leaptel Wholesale API
5. Splynx internet service is created (`splynxServiceId` persisted on Order)

#### Admin Order Status Override
```
PATCH /api/admin/orders/:id/status
Auth: admin session cookie
Body: { status: "ACTIVATED", notes: "..." }
```

Used by staff to manually advance or correct order status at any stage.

---

## Simple Order — What Comes Next

After approval, SIMPLE orders move to `PROVISIONING`. Staff or the system then
marks them `COMPLETE` once the service is provisioned.

```
PROVISIONING → COMPLETE
```

Manual override via:
```
PATCH /api/admin/orders/:id/status
Body: { status: "COMPLETE", notes: "Service provisioned" }
```

---

## Admin APIs Reference

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/approvals` | Admin session | List all pending (`new`) customers |
| `POST` | `/api/admin/approvals/:customerId/approve` | Admin session | Approve customer — runs full flow |
| `GET` | `/api/admin/orders` | Admin session | List all orders with filters |
| `PATCH` | `/api/admin/orders/:id/status` | Admin session | Manual order status override |
| `GET` | `/api/admin/customers` | Admin session | List all customers |
| `GET` | `/api/admin/stats` | Admin session | Dashboard metrics |
| `POST` | `/api/admin/auth/login` | — | Admin login `{ username, password }` |

---

## Error Handling Summary

| Step | Failure behaviour |
|------|------------------|
| Customer not found in GoEmu DB | `404` returned, nothing executed |
| Splynx `PUT` fails | `500` returned, nothing persisted |
| Stripe customer/attach fails | Logged as error, **approval continues** (non-critical) |
| Splynx payment account `POST` 403 | Logged as warning, **approval continues** (non-critical) |
| GoEmu DB update fails | `500` returned |
| Order transition fails | `500` returned |

---

## Key Files

| File | Purpose |
|------|---------|
| [approvals.service.ts](../apps/backend/src/services/approvals.service.ts) | Full approval orchestration |
| [admin-approvals.controller.ts](../apps/backend/src/controllers/admin-approvals.controller.ts) | HTTP layer for approve endpoint |
| [admin-approvals.routes.ts](../apps/backend/src/routes/admin-approvals.routes.ts) | Route + Swagger definitions |
| [splynx-customer.service.ts](../apps/backend/src/services/integrations/splynx-customer.service.ts) | Splynx customer update + payment account |
| [stripe.service.ts](../apps/backend/src/services/integrations/stripe.service.ts) | Stripe customer + payment method |
| [order-workflow.service.ts](../apps/backend/src/services/order-workflow.service.ts) | Status transition + history logging |
| [leaptel.controller.ts](../apps/backend/src/controllers/leaptel.controller.ts) | NBN qualification + order placement |
