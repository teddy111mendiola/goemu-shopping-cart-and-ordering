# UI Test Plan: Deferred Stripe Payment on Signup/Approval

## Overview

Tests the behaviour change where Stripe Customer creation is **deferred from signup to admin approval**.
On signup, the `paymentMethodId` is stored in the DB as `pendingPaymentMethodId`. When staff approves
the customer in the Admin panel (status `new` → `active`), the Stripe Customer is created, the
PaymentMethod is attached, and the record is registered in Splynx billing.

**Files changed:**
- `apps/backend/src/controllers/signup.controller.ts`
- `apps/backend/src/services/approvals.service.ts`
- `prisma/schema.prisma` — added `pendingPaymentMethodId String?` on `Customer`

---

## Pre-conditions

- Backend + frontend running (`npm run dev:all`)
- Admin panel accessible at `/admin`
- Stripe test card: `4242 4242 4242 4242`, any future expiry, any CVC
- Access to Stripe Dashboard (test mode) and Splynx admin

---

## Test Cases

### 1. Signup — Payment Method is NOT sent to Stripe

**Steps:**
1. Go to `/signup` (or add a plan to cart → checkout)
2. Complete all 4 wizard steps, including entering the Stripe test card
3. Submit the form — confirm you see the success screen ("Account created. Our team will contact you…")

**Verify in Stripe Dashboard (test mode):**
- No new Customer record was created
- No PaymentMethod was attached

**Verify in GoEmu DB:**
```sql
SELECT id, "splynxId", "stripeCustomerId", "pendingPaymentMethodId", "splynxStatus"
FROM "Customer" ORDER BY "createdAt" DESC LIMIT 1;
```
- `splynxStatus` = `new`
- `stripeCustomerId` = `NULL`
- `pendingPaymentMethodId` = `pm_...` (populated)

**Verify in Splynx admin:**
- Customer exists with status = **New**
- No payment account registered in the billing tab

---

### 2. Admin Approvals Panel — Customer Appears

**Steps:**
1. Log into `/admin` as staff
2. Navigate to `/admin/approvals`
3. Confirm the newly signed-up customer appears in the pending list with status badge "new"

---

### 3. Approve Customer — Stripe is processed

**Steps:**
1. Click **Approve** on the pending customer card
2. Wait for the success response

**Verify in Stripe Dashboard:**
- A new **Customer** record exists with the correct name + email
- The test card PaymentMethod (`pm_...`) is attached and set as default

**Verify in GoEmu DB:**
```sql
SELECT id, "splynxId", "stripeCustomerId", "pendingPaymentMethodId", "splynxStatus"
FROM "Customer" WHERE "splynxId" = <id>;
```
- `splynxStatus` = `active`
- `stripeCustomerId` = `cus_...` (populated)
- `pendingPaymentMethodId` = `NULL` (cleared)

**Verify in Splynx admin:**
- Customer status = **Active**
- Billing tab shows a **credit card** payment account (the Stripe Customer ID)

---

### 4. Edge Case — Stripe fails during approval

**Setup:** Temporarily set an invalid `STRIPE_SECRET_KEY` in `.env`, restart backend

**Steps:**
1. Sign up a new customer (they'll get a `pendingPaymentMethodId`)
2. Approve the customer in the admin panel

**Expected:**
- Approval succeeds (HTTP 200, customer activated in Splynx + DB)
- Backend logs show `[Approvals] ❌ Stripe setup failed for customer ...`
- `splynxStatus` = `active` in DB
- `stripeCustomerId` = `NULL` (not set — Stripe failed)
- `pendingPaymentMethodId` still = `pm_...` (not cleared, so staff can retry)

> Restore the real `STRIPE_SECRET_KEY` after this test.

---

### 5. Edge Case — Approving a customer with no payment method

**Scenario:** A customer registered via the old `/api/auth/register` path (no `pendingPaymentMethodId`)

**Steps:**
1. Find or create such a customer in the approvals list
2. Approve them

**Expected:**
- Approval succeeds normally
- No Stripe calls made (no `pendingPaymentMethodId` to process)
- `stripeCustomerId` remains `NULL`
- Backend logs do **not** show any Stripe activity

---

### 6. Regression — Existing features still work

| Feature | Expected |
|---|---|
| Approved MOBILE/CLOUDTALK/IT_SERVICES order | Advances SUBMITTED → PROVISIONING |
| Approved NBN order | Stays SUBMITTED (unchanged) |
| Customer can log in after approval | Auth works via Splynx |
| Profile page loads for approved customer | No errors |
