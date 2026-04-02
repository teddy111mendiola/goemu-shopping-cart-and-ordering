# Test Plan — Task 8.1: Stripe Backend (Webhooks + Checkout)

**Date:** March 2, 2026
**Feature:** Task 8.1 — Stripe Backend Integration
**Branch:** `feature/86d1x87v8_Customer-Sign-up-Flow-FE-BE-Splynx`

---

## What Was Implemented

| File | Change |
|------|--------|
| `apps/backend/src/services/integrations/stripe.service.ts` | Added `createPaymentIntent()`, `retrievePaymentIntent()`, `getPaymentMethod()`, `constructWebhookEvent()` |
| `apps/backend/src/controllers/payments.controller.ts` | New — PaymentIntent CRUD + ownership guards |
| `apps/backend/src/controllers/webhooks.controller.ts` | New — Stripe webhook signature verification + event dispatch |
| `apps/backend/src/routes/payments.routes.ts` | New — `/api/payments/*` (authenticated) |
| `apps/backend/src/routes/webhooks.routes.ts` | New — `/api/webhooks/stripe` (public + signature-verified) |
| `apps/backend/src/routes/index.ts` | Registered `/api/payments` |
| `apps/backend/src/server.ts` | Webhook route registered with `express.raw()` BEFORE `express.json()` |
| `apps/backend/src/config/env.ts` | Added `stripeWebhookSecret` |

### New Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/payments/create-intent` | Required | Create Stripe PaymentIntent + PENDING Payment record |
| `POST` | `/api/payments/confirm` | Required | Sync Payment status from Stripe after client confirms |
| `GET` | `/api/payments/:id` | Required | Retrieve a Payment record |
| `POST` | `/api/webhooks/stripe` | None (signature) | Receive Stripe webhook events |

---

## Prerequisites

### Environment variables (`.env` at repo root)

```dotenv
STRIPE_SECRET_KEY=sk_test_...         # Required for Stripe-dependent tests
STRIPE_WEBHOOK_SECRET=whsec_...       # Required for webhook signature tests (get from Stripe CLI)
```

### Test account requirements

For full coverage, the logged-in test customer must have a `stripeCustomerId` stored in the GoEmu DB.
This is set automatically when a customer signs up via `POST /api/signup` (Task 3.5 wizard).

To check/set manually:
```sql
-- Check if test customer has stripeCustomerId
SELECT id, "stripeCustomerId" FROM "Customer" LIMIT 10;

-- Set manually for testing (use a real Stripe test customer ID)
UPDATE "Customer" SET "stripeCustomerId" = 'cus_test_xxx' WHERE id = 'your-customer-id';
```

### Stripe CLI (for webhook tests)

```bash
# Install: https://stripe.com/docs/stripe-cli
stripe login

# Forward events to local backend
stripe listen --forward-to http://localhost:3002/api/webhooks/stripe
# Copy the webhook signing secret shown (whsec_...) → STRIPE_WEBHOOK_SECRET in .env
```

---

## Automated Test Runner

```bash
# Terminal 1 — Start backend
npm run dev:backend

# Terminal 2 — Run all tests
node scripts/payment-tests.js
```

The script gracefully skips Stripe-dependent tests if:
- `STRIPE_SECRET_KEY` is not set (server returns "Stripe not configured")
- Test customer has no `stripeCustomerId` linked

---

## Test Cases

### TC-01: Auth Guards

**Objective:** All payment endpoints return 401 when called without an active session.

| Step | Request | Expected |
|------|---------|----------|
| 1 | `POST /api/payments/create-intent` (no cookie) | `401` |
| 2 | `POST /api/payments/confirm` (no cookie) | `401` |
| 3 | `GET /api/payments/any-id` (no cookie) | `401` |

---

### TC-02: Validation — Create Intent

**Objective:** Invalid inputs return descriptive 400/404 responses.

| Step | Request Body | Expected |
|------|-------------|----------|
| 1 | `{}` (no orderId) | `400` — "orderId is required" |
| 2 | `{ orderId: "nonexistent" }` | `404` — order not found |
| 3 | Valid orderId from **another** customer | `403` — forbidden |

---

### TC-03: Validation — Confirm

**Objective:** Missing or unknown paymentIntentId handled gracefully.

| Step | Request Body | Expected |
|------|-------------|----------|
| 1 | `{}` (no paymentIntentId) | `400` — "paymentIntentId is required" |
| 2 | `{ paymentIntentId: "pi_nonexistent" }` | `404` (DB) or `500` (Stripe API error) |

---

### TC-04: Validation — Get Payment

**Objective:** Unknown payment IDs return 404, cross-customer IDs return 403.

| Step | Request | Expected |
|------|---------|----------|
| 1 | `GET /api/payments/nonexistent-id` | `404` |
| 2 | `GET /api/payments/<other customer's payment>` | `403` |

---

### TC-05: No Stripe Customer Linked

**Objective:** If the authenticated customer has no `stripeCustomerId`, the intent creation fails gracefully.

| Step | Request | Expected |
|------|---------|----------|
| 1 | `POST /api/payments/create-intent` with valid orderId | `400` — "No Stripe customer linked to this account" |

---

### TC-06: Create PaymentIntent — Happy Path

**Requires:** Stripe configured + customer has `stripeCustomerId`

| Step | Action | Expected |
|------|--------|----------|
| 1 | `POST /api/payments/create-intent` with valid orderId | `201` |
| | Response body | `{ success: true, clientSecret: "pi_..._secret_...", paymentId: "clxxx..." }` |
| 2 | `GET /api/payments/:paymentId` | `200` — `{ data: { status: "PENDING", gateway: "stripe", currency: "aud", gatewayRef: "pi_..." } }` |

**PowerShell:**
```powershell
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
irm -Method POST -Uri http://localhost:3002/api/auth/login `
    -Body '{"login":"your_login","password":"your_password"}' `
    -ContentType 'application/json' -WebSession $session

$r = irm -Method POST -Uri http://localhost:3002/api/payments/create-intent `
    -Body '{"orderId":"your-order-id"}' `
    -ContentType 'application/json' -WebSession $session
$r | ConvertTo-Json
# → { clientSecret: "pi_..._secret_...", paymentId: "...", success: true }
```

---

### TC-07: Idempotency — Duplicate Intent

**Requires:** TC-06 completed (PENDING payment record exists for the order)

| Step | Action | Expected |
|------|--------|----------|
| 1 | Call `POST /api/payments/create-intent` for the **same orderId** again | `200` (not 201) |
| | Response | Same `clientSecret` and `paymentId` as TC-06 |

---

### TC-08: Confirm Endpoint

**Requires:** TC-06 completed; frontend has called `stripe.confirmCardPayment(clientSecret)` with a test card.

| Step | Action | Expected |
|------|--------|----------|
| 1 | Frontend confirms with Stripe test card `4242 4242 4242 4242` | Stripe marks PaymentIntent as `succeeded` |
| 2 | `POST /api/payments/confirm` with `{ paymentIntentId: "pi_..." }` | `200` — `{ status: "SUCCESS", payment: { paidAt: "..." } }` |
| 3 | `GET /api/payments/:id` | `status: "SUCCESS"`, `paidAt` set |

**Stripe test cards:**

| Card | Result |
|------|--------|
| `4242 4242 4242 4242` | Payment succeeds |
| `4000 0000 0000 0002` | Card declined |
| `4000 0025 0000 3155` | Requires 3DS authentication |

Use any future expiry, any 3-digit CVC, any ZIP.

---

### TC-09: Webhook — Signature Verification (no Stripe required)

**Objective:** Invalid or missing signatures are rejected before event processing.

| Step | Request | Expected |
|------|---------|----------|
| 1 | `POST /api/webhooks/stripe` — no `stripe-signature` header | `400` — "Missing stripe-signature header" |
| 2 | `POST /api/webhooks/stripe` — `stripe-signature: t=12345,v1=badhash` | `400` — "Invalid signature" |

**PowerShell:**
```powershell
# No signature header
try {
    irm -Method POST -Uri http://localhost:3002/api/webhooks/stripe `
        -Body '{"type":"payment_intent.succeeded"}' `
        -ContentType 'application/json'
} catch { $_.Exception.Response.StatusCode }
# → 400

# Bad signature
try {
    irm -Method POST -Uri http://localhost:3002/api/webhooks/stripe `
        -Body '{"type":"payment_intent.succeeded"}' `
        -ContentType 'application/json' `
        -Headers @{"stripe-signature" = "t=12345,v1=badhash"}
} catch { $_.Exception.Response.StatusCode }
# → 400
```

---

### TC-10: Webhook — `payment_intent.succeeded`

**Requires:** Stripe CLI forwarding + STRIPE_WEBHOOK_SECRET set

```bash
# Terminal 3 — Forward events (copy whsec_ into .env, restart backend)
stripe listen --forward-to http://localhost:3002/api/webhooks/stripe

# Terminal 4 — Trigger event
stripe trigger payment_intent.succeeded
```

**Expected behaviour:**
1. Server logs `[Webhooks] payment_intent.succeeded: pi_...`
2. Payment record updated: `status = SUCCESS`, `paidAt` set
3. If order `productType` is MOBILE/CLOUDTALK/IT_SERVICES and `status = SUBMITTED`:
   - Order automatically transitioned to `PROVISIONING`
   - Server logs `[Webhooks] ✅ Order ORD-... advanced SUBMITTED → PROVISIONING`
4. NBN orders remain in their current status (manual workflow)
5. Server responds `200 { received: true }` to Stripe

**Verification via Prisma Studio:**
```bash
npm run dev:all   # Prisma Studio at http://localhost:5555
# Check Payment table → status = SUCCESS
# Check Order table → status = PROVISIONING (for SIMPLE orders)
```

---

### TC-11: Webhook — `payment_intent.payment_failed`

**Requires:** Stripe CLI forwarding

```bash
stripe trigger payment_intent.payment_failed
```

**Expected behaviour:**
1. Server logs `[Webhooks] payment_intent.payment_failed: pi_...`
2. Payment record updated: `status = FAILED`
3. Order status is **not changed** (staff handles via EXCEPTION flow)
4. Server responds `200 { received: true }` to Stripe

---

### TC-12: Webhook — Unknown event type

**Objective:** Unhandled event types are acknowledged without error.

```bash
stripe trigger customer.created
```

**Expected:**
- Server logs `[Webhooks] Unhandled event type: customer.created`
- Response: `200 { received: true }` (no error, no retry from Stripe)

---

## Acceptance Criteria Checklist

| Criterion | How to verify | Status |
|-----------|--------------|--------|
| Can create payment intent | TC-06 | ⬜ |
| `clientSecret` returned for frontend confirmation | TC-06 | ⬜ |
| Payment DB record created with PENDING status | TC-06 + TC-04 | ⬜ |
| Idempotent — duplicate intent not created | TC-07 | ⬜ |
| Payment success updates Payment record | TC-08 / TC-10 | ⬜ |
| SIMPLE orders advance to PROVISIONING on payment | TC-10 | ⬜ |
| NBN orders not auto-advanced | TC-10 | ⬜ |
| Payment failure handled gracefully | TC-11 | ⬜ |
| Webhook signatures verified | TC-09 | ⬜ |
| Invalid signatures rejected (400) | TC-09 | ⬜ |
| Unknown webhook events return 200 | TC-12 | ⬜ |
| Auth guards on payment endpoints | TC-01 | ⬜ |
| Customer ownership enforced | TC-02 / TC-04 | ⬜ |
| Customers notified — future work (email on payment) | — | ⬜ |

---

## Notes

- **Webhook raw body**: The `/api/webhooks/stripe` route uses `express.raw({ type: 'application/json' })` registered in `server.ts` BEFORE `express.json()`. Never move this route registration after the JSON middleware.
- **No duplicate Stripe Customers**: The payment intent endpoint does NOT create Stripe Customers — that happens only in the signup wizard. Customers without `stripeCustomerId` cannot make payments.
- **Confirm vs Webhook**: `POST /api/payments/confirm` provides immediate feedback to the frontend. Webhooks are the authoritative source and will overwrite the confirm result if they arrive later.
- **Test card for 3DS**: Use `4000 0025 0000 3155` to test the 3D Secure authentication flow — the frontend must handle the `requires_action` status from `stripe.confirmCardPayment()`.
