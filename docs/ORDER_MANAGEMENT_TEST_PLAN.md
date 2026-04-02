# Test Plan — Task 5.2: Order Management Backend

**Date:** February 24, 2026
**Feature:** Task 5.2 — Order Management Backend
**Branch:** `feature/86d1yrthc_Frontend-Authentication-Pages-&-State`
**Status:** ✅ All Tests Passing — 92/92

---

## What Was Implemented

| File | Change |
|------|--------|
| `apps/backend/src/services/order.service.ts` | Full Prisma implementation (replaced mock) |
| `apps/backend/src/services/order-workflow.service.ts` | New — status transition engine |
| `apps/backend/src/controllers/order.controller.ts` | Replaced stubs — auth, validation, Swagger |
| `apps/backend/src/routes/order.routes.ts` | Added `requireAuth`, restructured routes |

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/orders` | Required | Create order from cart items |
| `GET` | `/api/orders` | Required | List orders (paginated, filtered) |
| `GET` | `/api/orders/:id` | Required | Get single order + allowed transitions |
| `PATCH` | `/api/orders/:id/status` | Required | Transition order status |
| `DELETE` | `/api/orders/:id` | Required | Cancel order (semantic cancel, not delete) |

---

## Automated Test Runner

Tests are run via `scripts/order-tests.js` using Node's built-in `http` module (bypasses curl/bash special-character issues on Windows).

```bash
# Start backend first
npm run dev:backend

# Run all tests
node scripts/order-tests.js
```

**Last run result: 92 passed, 0 failed**

> **Note:** Requires a valid Splynx test account with `goEmuCustomerId` in session.
> Update credentials in `scripts/login-test.js` and `scripts/order-tests.js` if needed.

---

## Manual Testing — PowerShell

All manual tests below use PowerShell's `Invoke-RestMethod` (`irm`). Run these in a PowerShell terminal.

### Setup: Login & Save Session

```powershell
# Create a session object to persist the cookie across requests
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

$loginBody = @{
    login    = "goemu.testcustomer2"
    password = "Test123!@#"
} | ConvertTo-Json

$login = Invoke-RestMethod `
    -Uri "http://localhost:3002/api/auth/login" `
    -Method Post `
    -ContentType "application/json" `
    -Body $loginBody `
    -WebSession $session

$login  # Should show customer id, login, email, name
```

> The `$session` object holds the `goemu.sid` cookie automatically.
> Pass `-WebSession $session` to every subsequent request.

### Helper Variables

```powershell
$base = "http://localhost:3002/api/orders"
```

---

## TC-01: Authentication Guard ✅

| # | Test | Expected | Result |
|---|------|----------|--------|
| 1.1 | `GET /api/orders` — no cookie | `401 Unauthorized` | ✅ |
| 1.2 | `POST /api/orders` — no cookie | `401 Unauthorized` | ✅ |
| 1.3 | `GET /api/orders/:id` — no cookie | `401 Unauthorized` | ✅ |
| 1.4 | `PATCH /api/orders/:id/status` — no cookie | `401 Unauthorized` | ✅ |
| 1.5 | `DELETE /api/orders/:id` — no cookie | `401 Unauthorized` | ✅ |

**5/5 passed**

```powershell
# TC-01: All should return 401 (no $session passed)
try { Invoke-RestMethod "$base" } catch { $_.Exception.Response.StatusCode }
try { Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -Body "{}" } catch { $_.Exception.Response.StatusCode }
try { Invoke-RestMethod "$base/fake-id" } catch { $_.Exception.Response.StatusCode }
try { Invoke-RestMethod "$base/fake-id/status" -Method Patch -ContentType "application/json" -Body '{"status":"QUALIFYING"}' } catch { $_.Exception.Response.StatusCode }
try { Invoke-RestMethod "$base/fake-id" -Method Delete } catch { $_.Exception.Response.StatusCode }
# Expected: Unauthorized (401) for all
```

---

## TC-02: Create Order — Happy Path ✅

**Single-item NBN order:**

| Check | Expected | Result |
|-------|----------|--------|
| Status code | `201` | ✅ |
| `success` | `true` | ✅ |
| `orderNumber` format | `ORD-YYYYMMDD-XXXX` | ✅ |
| `status` | `SUBMITTED` | ✅ |
| `productType` | `NBN` | ✅ |
| `subtotal` | `89` | ✅ |
| `tax` | `8.9` (10% GST) | ✅ |
| `total` | `97.9` | ✅ |
| `items` array | present | ✅ |
| `statusHistory` | 1 entry (`null → SUBMITTED`) | ✅ |

**Multi-item MOBILE order** (59 × 1 + 15 × 2 = 89):

| Check | Expected | Result |
|-------|----------|--------|
| Status code | `201` | ✅ |
| `subtotal` | `89` | ✅ |
| `tax` | `8.9` | ✅ |
| `total` | `97.9` | ✅ |

**14/14 passed**

```powershell
# TC-02: Single-item NBN order
$nbnOrder = Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session -Body (@{
    productType = "NBN"
    items = @(@{
        name     = "NBN 100/40 Unlimited"
        price    = 89.00
        quantity = 1
        metadata = @{ speed = "100/40"; technology = "FTTC" }
    })
    metadata = @{ address = "123 Test St, Sydney NSW 2000" }
    notes    = "TC-02 test order"
} | ConvertTo-Json -Depth 5)

$nbnOrder.order | Select-Object orderNumber, status, productType, subtotal, tax, total
$nbnOrder.order.statusHistory  # Should show 1 entry: null → SUBMITTED
$nbnOrderId = $nbnOrder.order.id

# TC-02: Multi-item MOBILE order  (59 + 15×2 = 89)
$mobileOrder = Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session -Body (@{
    productType = "MOBILE"
    items = @(
        @{ name = "Mobile Unlimited";  price = 59.00; quantity = 1 }
        @{ name = "International Pack"; price = 15.00; quantity = 2 }
    )
} | ConvertTo-Json -Depth 5)

$mobileOrder.order | Select-Object subtotal, tax, total  # 89 / 8.9 / 97.9
$mobileOrderId = $mobileOrder.order.id
```

> **Bug found & fixed:** Initial create response had empty `statusHistory` because the
> status history row was created *after* the order object was fetched inside the Prisma
> transaction. Fixed by re-fetching with `tx.order.findUniqueOrThrow()` at the end of
> the transaction to include the just-created history entry.

---

## TC-03: Create Order — Validation Errors ✅

| # | Payload | Expected | Result |
|---|---------|----------|--------|
| 3.1 | Missing `productType` | `400` | ✅ |
| 3.2 | `productType: "BROADBAND"` | `400` | ✅ |
| 3.3 | Missing `items` | `400` | ✅ |
| 3.4 | `items: []` (empty) | `400` | ✅ |
| 3.5 | Item with no `name` | `400` | ✅ |
| 3.6 | Item with `price: -5` | `400` | ✅ |
| 3.7 | Item with `quantity: 0` | `400` | ✅ |
| 3.8 | Item with `quantity: 1.5` | `400` | ✅ |

**8/8 passed**

```powershell
# TC-03: Validation errors (all should throw / return 400)
# Missing productType
try { Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ items = @(@{ name="X"; price=10; quantity=1 }) } | ConvertTo-Json -Depth 3) } catch { $_.Exception.Response.StatusCode }

# Invalid productType
try { Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ productType="BROADBAND"; items=@(@{ name="X"; price=10; quantity=1 }) } | ConvertTo-Json -Depth 3) } catch { $_.Exception.Response.StatusCode }

# Empty items array
try { Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ productType="NBN"; items=@() } | ConvertTo-Json -Depth 3) } catch { $_.Exception.Response.StatusCode }

# Negative price
try { Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ productType="NBN"; items=@(@{ name="X"; price=-5; quantity=1 }) } | ConvertTo-Json -Depth 3) } catch { $_.Exception.Response.StatusCode }

# All above: Expected BadRequest (400)
```

---

## TC-04: Get Orders — List ✅

| Check | Expected | Result |
|-------|----------|--------|
| Status code | `200` | ✅ |
| `success` | `true` | ✅ |
| `data` | array | ✅ |
| `count` | number | ✅ |
| `total` | number | ✅ |
| `page` | `1` | ✅ |
| `pageSize` | `10` | ✅ |
| At least 2 orders | ≥ 2 | ✅ |
| Filter `productType=NBN` | all NBN | ✅ |
| Filter `status=SUBMITTED` | `200` | ✅ |
| Pagination `pageSize=1` | count ≤ 1 | ✅ |
| Invalid `status=INVALID` | `400` | ✅ |
| Invalid `productType=INVALID` | `400` | ✅ |

**13/13 passed**

```powershell
# TC-04: List orders
$list = Invoke-RestMethod "$base" -WebSession $session
$list | Select-Object count, total, page, pageSize
$list.data.Count  # ≥ 2

# Filter by productType
$nbnOnly = Invoke-RestMethod "$base`?productType=NBN" -WebSession $session
$nbnOnly.data | Select-Object orderNumber, productType, status

# Filter by status
Invoke-RestMethod "$base`?status=SUBMITTED" -WebSession $session | Select-Object count, total

# Pagination
Invoke-RestMethod "$base`?page=1&pageSize=1" -WebSession $session | Select-Object count, page, pageSize

# Invalid filter — should throw 400
try { Invoke-RestMethod "$base`?status=INVALID" -WebSession $session } catch { $_.Exception.Response.StatusCode }
```

---

## TC-05: Get Single Order ✅

| Check | Expected | Result |
|-------|----------|--------|
| Status code | `200` | ✅ |
| `success` | `true` | ✅ |
| `order.id` | matches requested ID | ✅ |
| `allowedTransitions` | array present | ✅ |
| NBN `SUBMITTED` → transitions | includes `QUALIFYING`, `CANCELLED` | ✅ |
| MOBILE `SUBMITTED` → transitions | includes `ACTIVATING`, not `QUALIFYING` | ✅ |
| Non-existent order | `404` | ✅ |

**9/9 passed** (customer-scoped — another customer's order returns 404, not 403)

```powershell
# TC-05: Get single order
$order = Invoke-RestMethod "$base/$nbnOrderId" -WebSession $session
$order.order | Select-Object id, status, productType
$order.order.allowedTransitions  # ["QUALIFYING", "CANCELLED", "FAILED"]

# Get MOBILE order — different allowed transitions
$mobOrder = Invoke-RestMethod "$base/$mobileOrderId" -WebSession $session
$mobOrder.order.allowedTransitions  # ["ACTIVATING", "CANCELLED", "FAILED"]

# Non-existent order — should throw 404
try { Invoke-RestMethod "$base/non-existent-id" -WebSession $session } catch { $_.Exception.Response.StatusCode }
```

---

## TC-06: NBN Full Workflow ✅

All 8 transitions completed in sequence:

| Step | Transition | Result |
|------|-----------|--------|
| 1 | `SUBMITTED → QUALIFYING` | ✅ 200 |
| 2 | `QUALIFYING → QUALIFIED` | ✅ 200 |
| 3 | `QUALIFIED → APPOINTMENT_REQUIRED` | ✅ 200 |
| 4 | `APPOINTMENT_REQUIRED → SCHEDULED` | ✅ 200 |
| 5 | `SCHEDULED → PENDING_ACTIVATION` | ✅ 200 |
| 6 | `PENDING_ACTIVATION → ACTIVATING` | ✅ 200 |
| 7 | `ACTIVATING → ACTIVATED` | ✅ 200 |
| 8 | `ACTIVATED → COMPLETE` | ✅ 200 |

Post-workflow verification:

| Check | Expected | Result |
|-------|----------|--------|
| `statusHistory` entries | 9 (1 create + 8 transitions) | ✅ |
| Final `status` | `COMPLETE` | ✅ |
| `allowedTransitions` | `[]` | ✅ |

**19/19 passed**

```powershell
# TC-06: NBN full workflow — run in order
$statuses = @("QUALIFYING","QUALIFIED","APPOINTMENT_REQUIRED","SCHEDULED","PENDING_ACTIVATION","ACTIVATING","ACTIVATED","COMPLETE")

foreach ($s in $statuses) {
    $result = Invoke-RestMethod "$base/$nbnOrderId/status" -Method Patch `
        -ContentType "application/json" -WebSession $session `
        -Body (@{ status = $s; notes = "TC-06 step" } | ConvertTo-Json)
    Write-Host "$($result.order.status) — transitions: $($result.order.allowedTransitions -join ', ')"
}

# Verify final state
$final = Invoke-RestMethod "$base/$nbnOrderId" -WebSession $session
$final.order.statusHistory.Count  # 9
$final.order.status                # COMPLETE
$final.order.allowedTransitions    # empty
```

---

## TC-07: MOBILE Simple Workflow ✅

| Step | Transition | Result |
|------|-----------|--------|
| 1 | `SUBMITTED → ACTIVATING` | ✅ 200 |
| 2 | `ACTIVATING → ACTIVATED` | ✅ 200 |
| 3 | `ACTIVATED → COMPLETE` | ✅ 200 |

**4/4 passed**

```powershell
# TC-07: MOBILE simple workflow
$mob = Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ productType="MOBILE"; items=@(@{ name="Mobile Unlimited"; price=59; quantity=1 }) } | ConvertTo-Json -Depth 3)
$mobId = $mob.order.id

foreach ($s in @("ACTIVATING","ACTIVATED","COMPLETE")) {
    $r = Invoke-RestMethod "$base/$mobId/status" -Method Patch `
        -ContentType "application/json" -WebSession $session `
        -Body (@{ status = $s } | ConvertTo-Json)
    Write-Host "$($r.order.status)"
}
```

---

## TC-08: Invalid Transitions — Rejected ✅

| # | Attempt | Expected | Result |
|---|---------|----------|--------|
| 8.1 | NBN `SUBMITTED → COMPLETE` (skip) | `400` + "Cannot transition" | ✅ |
| 8.2 | NBN `SUBMITTED → ACTIVATING` (Mobile-only) | `400` | ✅ |
| 8.3 | Missing `status` field | `400` | ✅ |
| 8.4 | `status: "PENDING"` (invalid enum) | `400` | ✅ |

**6/6 passed**

```powershell
# TC-08: Invalid transitions — create a fresh NBN order first
$fresh = Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ productType="NBN"; items=@(@{ name="NBN 100/40"; price=89; quantity=1 }) } | ConvertTo-Json -Depth 3)
$rejectId = $fresh.order.id

# Skip straight to COMPLETE (invalid) — should throw 400
try { Invoke-RestMethod "$base/$rejectId/status" -Method Patch -ContentType "application/json" -WebSession $session `
    -Body (@{ status="COMPLETE" } | ConvertTo-Json) } catch { "$($_.Exception.Response.StatusCode) — $($_.ErrorDetails.Message)" }

# ACTIVATING invalid for NBN from SUBMITTED — should throw 400
try { Invoke-RestMethod "$base/$rejectId/status" -Method Patch -ContentType "application/json" -WebSession $session `
    -Body (@{ status="ACTIVATING" } | ConvertTo-Json) } catch { "$($_.Exception.Response.StatusCode) — $($_.ErrorDetails.Message)" }

# Missing status field — should throw 400
try { Invoke-RestMethod "$base/$rejectId/status" -Method Patch -ContentType "application/json" -WebSession $session `
    -Body (@{ notes="no status" } | ConvertTo-Json) } catch { $_.Exception.Response.StatusCode }

# Invalid status string — should throw 400
try { Invoke-RestMethod "$base/$rejectId/status" -Method Patch -ContentType "application/json" -WebSession $session `
    -Body (@{ status="PENDING" } | ConvertTo-Json) } catch { $_.Exception.Response.StatusCode }
```

---

## TC-09: Cancel Order ✅

| # | Test | Expected | Result |
|---|------|----------|--------|
| 9.1 | `DELETE /orders/:id` (SUBMITTED) | `200` with cancelled order body | ✅ |
| 9.2 | Response body not empty | order in body (not 204) | ✅ |
| 9.3 | Cancelled `status` | `CANCELLED` | ✅ |
| 9.4 | `success` | `true` | ✅ |
| 9.5 | `message` | `"Order cancelled"` | ✅ |
| 9.6 | Double-cancel | `400` "already CANCELLED" | ✅ |
| 9.7 | Cancel COMPLETE order | `400` | ✅ |
| 9.8 | Cancel non-existent | `400` "not found" | ✅ |

**10/10 passed** (cancel is `200` with body, not `204` — client gets updated order state)

```powershell
# TC-09: Cancel order
$itOrder = Invoke-RestMethod "$base" -Method Post -ContentType "application/json" -WebSession $session `
    -Body (@{ productType="IT_SERVICES"; items=@(@{ name="IT Support Basic"; price=149; quantity=1 }) } | ConvertTo-Json -Depth 3)
$cancelId = $itOrder.order.id

# Cancel — should return 200 with body
$cancelled = Invoke-RestMethod "$base/$cancelId" -Method Delete -WebSession $session
$cancelled.order.status  # CANCELLED
$cancelled.message       # "Order cancelled"

# Double-cancel — should throw 400
try { Invoke-RestMethod "$base/$cancelId" -Method Delete -WebSession $session } catch { $_.ErrorDetails.Message }

# Cancel COMPLETE order (use $nbnOrderId from TC-06) — should throw 400
try { Invoke-RestMethod "$base/$nbnOrderId" -Method Delete -WebSession $session } catch { $_.ErrorDetails.Message }

# Cancel non-existent — should throw 400
try { Invoke-RestMethod "$base/non-existent-id-xyz" -Method Delete -WebSession $session } catch { $_.ErrorDetails.Message }
```

---

## TC-10: Database Verification (Prisma Studio)

Run manually:

```bash
npm run db:studio
# Open http://localhost:5555
```

| Table | Check |
|-------|-------|
| `Order` | Orders have correct `customerId`, `orderNumber`, `subtotal`, `tax`, `total` |
| `OrderItem` | Items linked to correct `orderId` |
| `OrderStatusHistory` | Full audit trail — one row per transition including initial `SUBMITTED` |
| `Order.status` | Reflects latest transition |

---

## TC-11: Swagger UI

```
http://localhost:3002/api-docs
```

- [ ] `Orders` tag appears
- [ ] All 5 endpoints listed
- [ ] Request body schemas visible for `POST` and `PATCH`

---

## Backend Log Reference

```
[Orders Service] Creating order ORD-20260224-XXXX for customer <id>
[Orders Service] ✅ Order ORD-20260224-XXXX created (ID: <cuid>)
[Orders Controller] ✅ Order <id> created for customer <id>

[Order Workflow] ✅ Transitioned order <id>: SUBMITTED → QUALIFYING (by goemu.testcustomer2)
[Orders Service] ✅ Order <id>: SUBMITTED → QUALIFYING
[Orders Controller] ✅ Order <id> status → QUALIFYING

[Orders Controller] ✅ Order <id> cancelled
```

On invalid transition:
```
[Orders Controller] ❌ Failed to update order status: Cannot transition SUBMITTED → COMPLETE for NBN order. Allowed: [QUALIFYING, CANCELLED, FAILED]
```

---

## Results Summary

| Category | Tests | Passed | Failed |
|----------|-------|--------|--------|
| TC-01 Auth Guards | 5 | 5 | 0 |
| TC-02 Create Order | 14 | 14 | 0 |
| TC-03 Validation Errors | 8 | 8 | 0 |
| TC-04 List Orders | 13 | 13 | 0 |
| TC-05 Get Single Order | 9 | 9 | 0 |
| TC-06 NBN Full Workflow | 19 | 19 | 0 |
| TC-07 MOBILE Simple Workflow | 4 | 4 | 0 |
| TC-08 Invalid Transitions | 6 | 6 | 0 |
| TC-09 Cancel Order | 10 | 10 | 0 |
| **Total** | **92** | **92** | **0** |

## Pass Criteria

- [x] All TC-01 auth guards return 401
- [x] TC-02 creates orders with correct pricing and order number format
- [x] TC-03 all validation errors return 400 with clear message
- [x] TC-04 list filters and pagination work correctly
- [x] TC-05 single order includes `allowedTransitions`
- [x] TC-06 full NBN workflow completes — 9 history entries
- [x] TC-07 simple workflow (MOBILE) completes correctly
- [x] TC-08 all invalid transitions return 400
- [x] TC-09 cancel returns 200 with cancelled order, double-cancel returns 400
- [ ] TC-10 Prisma Studio — run manually to verify DB state
- [ ] TC-11 Swagger UI — run manually to verify endpoint visibility
- [x] No unhandled 500 errors during any automated tests
