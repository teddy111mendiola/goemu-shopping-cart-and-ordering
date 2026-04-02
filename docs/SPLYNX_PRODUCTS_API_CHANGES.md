# Splynx Products & Tariffs API — Implementation Summary

**Branch:** `feature/86d1yrfjb_Backend-Splynx-Authentication-Integration`
**Date:** February 19, 2026
**Status:** ✅ Complete — Ready to commit & push

---

## What Was Built

A full Products API layer that proxies **Splynx** as the single source of truth for tariff plans and customer active services. No local database is involved — all data is fetched live from the Splynx API.

### Two Functional Areas

| Area                  | Description                                 | Splynx Endpoints Used                                                                                      |
| --------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Tariff Catalog**    | Available plans for the shopping cart       | `GET /admin/tariffs/{internet\|voice\|custom}`                                                             |
| **Customer Services** | A customer's active internet/voice services | `GET /admin/customers/customer/{id}/internet-services` `GET /admin/customers/customer/{id}/voice-services` |

---

## Files Changed

### New Files

| File                                                               | Purpose                                                                                                |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `apps/backend/src/services/integrations/splynx-tariffs.service.ts` | Core Splynx integration — fetches tariffs and customer services, retry logic, raw response passthrough |
| `apps/backend/src/services/products.service.ts`                    | Business logic layer — filtering, keyword matching for mobile/IT plans                                 |
| `apps/backend/src/controllers/products.controller.ts`              | Express HTTP handlers for all `/api/products/*` endpoints                                              |
| `apps/backend/src/routes/products.routes.ts`                       | Express Router with Swagger JSDoc annotations                                                          |
| `apps/backend/PRODUCTS_API_SPLYNX.md`                              | API documentation — all endpoints, request/response shapes                                             |

### Modified Files

| File                               | Change                                                               |
| ---------------------------------- | -------------------------------------------------------------------- |
| `apps/backend/src/routes/index.ts` | Registered `productsRoutes` under `/products`; updated stale comment |
| `apps/backend/src/server.ts`       | Added all `/api/products/*` routes to development startup log        |

### Deleted Files

| File                           | Reason                                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `apps/backend/PRODUCTS_API.md` | Superseded — referenced old local-DB model with wrong field names, removed endpoints, and incorrect type enums |

---

## API Endpoints Delivered

```
GET  /api/products                                    — All tariffs (filterable by type, price, search)
GET  /api/products/nbn/plans                          — Internet tariffs from Splynx
GET  /api/products/mobile/plans                       — Custom tariffs filtered by "mobile"/"sim"
GET  /api/products/cloudtalk/plans                    — Voice tariffs from Splynx
GET  /api/products/it-services                        — Custom tariffs filtered by "IT"/"support"/"hosting"
GET  /api/products/featured                           — All tariffs sorted by price (lowest first)
GET  /api/products/search?q=query                     — Name/description search
GET  /api/products/:id?type=internet                  — Single tariff by ID
GET  /api/products/customer/:customerId/services      — Customer's internet + voice services
GET  /api/products/customer/:customerId/services/:serviceId — Single service by ID
```

---

## Key Technical Decisions

- **Raw Splynx response passthrough** — `CustomerInternetService` returns exact Splynx snake_case fields (no camelCase transformation), preserving `additional_attributes` with NBN-specific metadata.
- **`available_for_new == 1` loose equality** — Splynx may return this as string `"1"` or number `1`; loose equality handles both safely.
- **No single-item customer service endpoint in Splynx** — `getCustomerServiceById()` fetches the full list and filters in memory.
- **Parallel fetching** — `getAllTariffs()` and `getAllCustomerServices()` use `Promise.all()`.
- **Retry logic** — Auto-retries up to 3 times on `ECONNABORTED` with exponential backoff (1s, 2s, 3s). Uses `_retryCount` pattern (not `_retry` boolean) to avoid blocking all retries after the first.

---

## Bug Fixes Applied During Code Review

| Bug                                                                                                                                | File                            | Fix                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------- |
| `available_for_new === 1` strict equality in `toInternetPlan()` — would return `available: false` if Splynx returns `"1"` (string) | `splynx-tariffs.service.ts:294` | Changed to `== 1` with eslint-disable comment         |
| Missing `/customer/:customerId/services/:serviceId` in startup log                                                                 | `server.ts`                     | Added missing `writeLog` entry                        |
| Stale comment on `/products` route registration                                                                                    | `routes/index.ts`               | Updated to reflect Splynx tariffs & customer services |
| `PRODUCTS_API_SPLYNX.md` `InternetPlan` had phantom fields (`dataLimit`, `splynxTariffId`)                                         | `PRODUCTS_API_SPLYNX.md`        | Corrected to match actual TypeScript interface        |
| `CustomerInternetService` docs showed old camelCase-transformed fields                                                             | `PRODUCTS_API_SPLYNX.md`        | Replaced with actual raw Splynx snake_case shape      |
| Missing single-service endpoint in docs                                                                                            | `PRODUCTS_API_SPLYNX.md`        | Added as its own section (endpoint 8)                 |

---

## Suggested Commit Messages

### Option A — Single commit (all changes together)

```
feat: add Splynx Products & Tariffs API

- Add SplynxTariffsService with retry logic for tariff catalog and customer services
- Add ProductsService business logic layer (filtering, mobile/IT keyword matching)
- Add ProductsController with 10 HTTP handlers
- Add products.routes.ts with full Swagger JSDoc annotations
- Register /api/products routes in router index and server startup log
- Add PRODUCTS_API_SPLYNX.md documentation
- Fix available_for_new loose equality bug in toInternetPlan()
```

### Option B — Granular commits (recommended for PR review)

```bash
# 1. Core Splynx integration service
git commit -m "feat: add SplynxTariffsService for tariff catalog and customer services"

# Files: apps/backend/src/services/integrations/splynx-tariffs.service.ts

# 2. Business logic and HTTP layer
git commit -m "feat: add Products service, controller, and routes backed by Splynx"

# Files: apps/backend/src/services/products.service.ts
#        apps/backend/src/controllers/products.controller.ts
#        apps/backend/src/routes/products.routes.ts

# 3. Wire up routes
git commit -m "chore: register products routes and update server startup log"

# Files: apps/backend/src/routes/index.ts
#        apps/backend/src/server.ts

# 4. Docs
git commit -m "docs: add Splynx Products API documentation, remove outdated PRODUCTS_API.md"

# Files: apps/backend/PRODUCTS_API_SPLYNX.md (add)
#        apps/backend/PRODUCTS_API.md (delete)

# 5. Code quality
git commit -m "fix: correct available_for_new loose equality and stale docs data structures"

# Files: apps/backend/src/services/integrations/splynx-tariffs.service.ts
#        apps/backend/PRODUCTS_API_SPLYNX.md
```

---

## Pull Request Description

**Title:** `feat: Backend Splynx Products & Tariffs API`

**Body:**

```
## Summary

- Adds a full `/api/products` REST API that proxies Splynx as the single source of truth
- Two categories: available tariff catalog (shopping cart) and customer active services
- Raw Splynx response passthrough — no field transformation on customer services
- 10 endpoints covering NBN, mobile, CloudTalk, IT services, and customer-specific services

## Endpoints Added

- GET /api/products (filterable)
- GET /api/products/nbn/plans
- GET /api/products/mobile/plans
- GET /api/products/cloudtalk/plans
- GET /api/products/it-services
- GET /api/products/featured
- GET /api/products/search
- GET /api/products/:id
- GET /api/products/customer/:customerId/services
- GET /api/products/customer/:customerId/services/:serviceId

## Test Plan

- [ ] GET /api/products returns all Splynx tariffs
- [ ] GET /api/products?type=internet filters correctly
- [ ] GET /api/products/customer/3217/services returns live Splynx data
- [ ] GET /api/products/customer/3217/services/:serviceId returns single service or 404
- [ ] Server starts without errors and logs all product routes
```

---

## Related Documentation

- [PRODUCTS_API_SPLYNX.md](../apps/backend/PRODUCTS_API_SPLYNX.md) — Full endpoint reference
- [Splynx API Docs](https://splynx.docs.apiary.io/)
