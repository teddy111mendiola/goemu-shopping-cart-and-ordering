# GoEmu — Project Status

**Last Updated:** April 1, 2026
**Branch:** `dev`

---

## ✅ Completed Tasks (284 / 324 story points — ~88%)

| # | Task | Points | Notes |
|---|------|--------|-------|
| **1.1** | Initialize Monorepo Structure | 5 | npm workspaces, Vite, Express, ESLint |
| **2.1** | Expand Prisma Database Schema | 8 | All 12 models, enums, indexes |
| **2.2** | Database Migrations & Seed Data | 3 | Seed script, Prisma Studio verified |
| **3.1** | Backend: Splynx Auth Integration | 13 | Tokens → Redis session, httpOnly cookie |
| **3.2** | Frontend: Auth Pages & State | 13 | LoginPage, authStore (Zustand), ProtectedRoute |
| **3.3** | Customer Profile & Management | 5 | GET + PATCH /api/profile, ProfilePage |
| **3.4** | Customer Self-Registration (/register) | 8 | RegisterPage, POST /api/auth/register |
| **3.5** | Signup Wizard — Full Onboarding | 21 | /signup 4-step wizard; Splynx+Stripe+Order orchestration; email blur check; password fields; portal login preview |
| **3.6** | Signup Verification & Approval Flow | 13 | Splynx status='new' on signup; Splynx helpdesk ticket (non-critical, `POST /admin/support/tickets`, payload confirmed on staging 2026-03-13: `message={message,source}`, `priority` string enum, `type_id` int); Admin Approvals panel; approve→Splynx active + SIMPLE orders→PROVISIONING; **suburb/state/postcode now required on signup + register; `state` synced to Splynx** |
| **4.1** | Layout Components & Navigation | 8 | IndustrySelector, Navigation, Footer, PageLayout; Sign in link; user dropdown; post-login/logout redirect |
| **4.2** | Shopping Cart UI & Store | 13 | Zustand cartStore, CartDrawer, CartBanner, localStorage persistence |
| **4.4** | Product Pages & Plan Selection | 13 | NBN, Mobile, CloudTalk, IT, Bundles — live Splynx data, Add to Cart. NBN address search: two-phase smart field — Phase 1: Nominatim autocomplete (full AU address with suburb/state/postcode, street number merged from typed input via `parseTypedAddress`); Phase 2: Leaptel unit expansion (all units at selected building shown in picker); `locationId` stored on unit selection for direct qualification; single-click dropdown dismiss fixed |
| **5.2** | Order Management Backend | 13 | 5 endpoints, workflow engine, 92/92 tests |
| **7.1** | Customer Orders List Page | 8 | /orders, status/type filters, pagination, cancel |
| **7.2** | Order Details Page | 8 | /orders/:id, visual status timeline (NBN + SIMPLE workflows), items, pricing, cancel; inactivity session timeout |
| **7.3** | Admin Order Management Dashboard | 13 | Admin login (Splynx session); AdminLayout sidebar; Dashboard stats; Orders page (filters, search, status update, CSV); shared auth with 3.6 |
| **8.1** | Stripe Backend Integration | 13 | PaymentIntent + confirm + webhook handler |
| **8.2** | CheckoutPage — Stripe Payment Form | 8 | Saved card chip + new card form, full checkout flow |
| **5.3** | Leaptel NBN API Integration | 13 | nbn.service.ts orchestration; SUBMITTED→QUALIFYING→QUALIFIED→PENDING_ACTIVATION\|APPOINTMENT_REQUIRED; NBNQualification saved to DB; Leaptel placeOrder best-effort; **NBN Check Availability now live on NBNPage** — real Leaptel API, spinner, ✅/❌ result card, rural fallback; **2026-03-24:** Unit/Suite + Level + Street No. fields added; full address sent to Leaptel including sub-address; result card + address chip show complete address; API errors show user-friendly message |
| **5.1** | Splynx CRM Integration Service | 8 | splynx-services.service.ts (createInternetService, updateInternetService); setupPaymentMethod on splynx-customer.service.ts; createSplynxServiceForOrder in webhooks on payment_intent.succeeded; splynxTariffId in cart metadata across all product pages |
| **8.3** | Link Stripe Payment to Splynx | 5 | Stripe Customer ID registered as payment account in Splynx billing tab on signup; Splynx internet service provisioned on payment success; splynxServiceId persisted on Order |
| **3.5/8.3 enh** | Deferred Stripe Payment on Approval | — | Stripe Customer creation deferred from signup to admin approval; `pendingPaymentMethodId` on Customer model; migration `20260316235440`; NBNPage auto-category fix for staging data |
| **4.3** | Industry Personalization System | 8 | Mobile hamburger fix; `@keyframes fadeIn`/`industryFadeIn` on all product pages; IndustrySelector compact mobile; Footer responsive grid; NBNPage responsive grids (no overflow); AdminLayout mobile sidebar overlay; AdminDashboard responsive panels + scrollable table; DashboardPage corporate redesign; admin sign-out button visible |
| **9.1** | Testing & QA | 21 | 173/173 tests passing — Vitest backend (140 tests, 4 files) + frontend (33 tests, 2 files); Supertest HTTP integration; all external deps mocked (Prisma, Redis, Splynx, Stripe); `npm test` from root; coverage thresholds 70% backend / 60% frontend; `docs/TESTING_GUIDE.md` + `docs/HOW_TO_WRITE_TESTS.md` delivered |
| **10.1** | Structured Logging with Pino | 5 | Replaced all `console.log/error/warn` + `writeLog()` across the entire backend with pino structured JSON logger; `apps/backend/src/config/logger.ts` singleton; `LOG_LEVEL` env var (default `debug` dev / `info` prod); `pino-pretty` dev transport; `{ err }` structured pattern throughout; `writeLog()` in shared-utils marked `@deprecated`; 3 intentional `console.warn` startup warnings in `env.ts` retained (pre-dotenv load); TypeScript build: 0 errors |
| **10.2** | HTTP Request Logging with pino-http | 3 | `pino-http` wired into Express in `server.ts` before all routes; shares `logger` singleton; every request logged with method, url, statusCode, responseTime, reqId; `/api/health` excluded via `autoLogging.ignore`; dev-only logger block removed; `req.log` available in all controllers via pino-http's built-in type augmentation; 4 automated tests |
| **10.3** | Global Crash Handlers | 2 | `uncaughtException` + `unhandledRejection` → `logger.fatal` + `process.exit(1)`; SIGTERM → graceful `server.close()` + `prisma.$disconnect()` + `process.exit(0)`; `beforeExit` hook removed from `database.ts`; `server.listen()` captured as `const server`; 3 automated tests |
| **12.1** | Rate Limiting — In-Memory (express-rate-limit) | 4 | `express-rate-limit@8.3.2`; `rate-limit.middleware.ts` with `globalLimiter` (200/min, all `/api/*`), `authLimiter` (10/15min, login + register + signup), `adminLimiter` (30/min, all `/api/admin/*`); `RateLimit-*` RFC 6585 headers; `429` JSON body consistent with project error format; verified: req 1–10 → 401, req 11–12 → 429 |
| **12.2** | Rate Limiting — Redis-Backed (distributed) | 3 | `rate-limit-redis@4.3.1`; ioredis adapter via `redisClient.call()`; key prefixes `rl:global:`, `rl:auth:`, `rl:admin:`; `passOnStoreError: true` (fail-open — no 500 when Redis is down); startup logs confirm store type; counters survive process restart (verified); TTL correct per window size |

---

---

## 🔴 To Do — Prioritised with Dependencies

### P0 Critical

| # | Task | Points | Depends On | Recommendation |
|---|------|--------|------------|----------------|
| **9.2** | CI/CD Pipeline & Deployment | 21 | 9.1 ✅ | Required before any production traffic |

### P1 High

| # | Task | Points | Depends On | Recommendation |
|---|------|--------|------------|----------------|
| **5.4** | CloudTalk Thirdlane PBX Integration | 13 | 5.1 ✅ | NOW UNBLOCKED; Splynx CRM service complete |
| **10.4** | Error tracking with Sentry | 5 | 10.1 ✅, 10.3 ✅ | Proactive alerting; needs Sentry DSN |
| **10.5** | Log aggregation & retention | 3 | 10.1 ✅, 9.2 | Papertrail (staging) / Datadog (production) |
| **10.6** | Frontend error boundary + Sentry React | 3 | 10.4 | Stops blank white screen on JS crashes |

### P2 Medium

| # | Task | Points | Depends On | Recommendation |
|---|------|--------|------------|----------------|
| **6.1** | Mobile Services Backend | 8 | 5.2 ✅ | Independent of NBN; can start in parallel with 5.4 |
| **6.2** | IT Services Backend (Microsoft 365) | 8 | 5.2 ✅ | Independent; lower urgency |
| **6.3** | Service Bundles Backend | 5 | 6.1, 6.2 | Depends on 6.1 + 6.2 |

---

## 🗺 Recommended Next Sprint Order

```
1.  ✅ Task 10.3  — Global crash handlers             (2 pts  — DONE 2026-03-31)
2.  ✅ Task 10.2  — pino-http request logging         (3 pts  — DONE 2026-03-31)
3.  Task 5.4   — CloudTalk PBX                        (13 pts, P1, UNBLOCKED ✅)
4.  Task 6.1   — Mobile Services Backend              (8 pts,  P2, parallel to above)
5.  Task 6.2   — IT Services Backend (M365)           (8 pts,  P2)
6.  Task 6.3   — Service Bundles Backend              (5 pts,  P2, after 6.1 + 6.2)
7.  Task 10.4  — Sentry backend                       (5 pts,  P1, needs DSN from sentry.io)
8.  Task 10.6  — Sentry frontend                      (3 pts,  P1, needs 10.4)
9.  Task 10.5  — Log aggregation                      (3 pts,  P1, needs 9.2 CI/CD)
10. Task 9.2   — CI/CD & Deployment                   (21 pts, P0, last milestone)
```

**Remaining:** ~54 story points across 8 tasks.

---

## 📊 Points Summary

| Section | Done | Total | Status |
|---------|------|-------|--------|
| 1️⃣ Project Setup | 5 | 5 | ✅ Complete |
| 2️⃣ Database & Order Tracking | 11 | 11 | ✅ Complete |
| 3️⃣ Auth & Customer Flow | 73 | 73 | ✅ Complete |
| 4️⃣ Website & Frontend | 42 | 42 | ✅ Complete |
| 5️⃣ Backend & Splynx | 34 | 47 | 🟡 5.4 CloudTalk remaining |
| 6️⃣ Supplier API Integration | 0 | 21 | 🔴 Not started |
| 7️⃣ Order Status & Dashboard | 29 | 29 | ✅ Complete |
| 8️⃣ Stripe Payment | 26 | 26 | ✅ Complete |
| 9️⃣ Testing, CI & Deployment | 42 | 42 | 🟡 9.1 ✅ complete, 9.2 remaining |
| 🪵 Observability & Error Logging | 10 | 21 | 🟡 10.1 ✅ 10.2 ✅ 10.3 ✅ done; 10.4/10.5/10.6 remaining |
| 🔒 Rate Limiting | 7 | 7 | ✅ Complete — 12.1 ✅ 12.2 ✅ |
| **Total** | **~284** | **324** | **~88% complete** |
