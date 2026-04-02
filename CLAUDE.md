# GoEmu — Claude Code Project Instructions

## Project Overview

**GoEmu** is a telecoms service platform for EmuTel (Australian ISP). It manages NBN broadband orders, Splynx customer accounts, and product tariffs.

**Monorepo structure (npm workspaces):**
```
apps/backend/    — Express + TypeScript API (port 3002)
apps/frontend/   — React 18 + Vite (port 3000)
packages/shared-types/   — Shared TypeScript interfaces
packages/shared-utils/   — Shared utility functions
prisma/          — PostgreSQL schema + migrations
```

---

## Dev Commands

```bash
npm run dev:all        # Start backend + frontend + Prisma Studio concurrently
npm run dev:backend    # Backend only
npm run dev:frontend   # Frontend only
npm run db:seed        # Seed the database
npm run build          # Full monorepo build
npm run lint           # ESLint across all packages
```

---

## External Systems

| System | Purpose | Auth |
|--------|---------|------|
| **Splynx** | Single source of truth — customer auth, CRM, tariffs | Basic Auth (API key + secret) |
| **Leaptel** | NBN wholesale API — address qualification, orders | Basic Auth (user + pass) |
| **PostgreSQL** | Local persistence — orders, services, payments | Prisma ORM |
| **Redis** | Session storage — Splynx tokens never reach the client | connect-redis |

**Key principle:** Splynx owns customers and tariffs. The GoEmu DB mirrors what it needs for local business logic. DB sync failures are non-critical — log a warning and continue.

---

## Architecture

### Auth Flow
Splynx issues access + refresh tokens on login. Tokens are stored **server-side** in a Redis-backed session. The client receives only an httpOnly session cookie (`goemu.sid`). The `requireAuth` middleware auto-refreshes tokens when < 5 minutes remain.

### Service Layer
```
controllers/          Request validation, HTTP responses
services/             Business logic, aggregation, filtering
services/integrations/ Splynx and Leaptel API clients (Axios)
middleware/           Auth guard, session helpers
routes/               Express Router + Swagger JSDoc
config/               env, swagger, database, redis
```

---

## Mandatory Code Patterns

### Imports — always use `.js` extensions (ES module requirement)
```typescript
import { splynxTariffsService } from '../services/integrations/splynx-tariffs.service.js';
import type { Request, Response } from 'express';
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

### Services — class + singleton export
```typescript
class SplynxTariffsService {
  private client: AxiosInstance;
  private readonly maxRetries = 3;

  constructor() { this.client = axios.create({ ... }); }

  async getInternetTariffs(): Promise<InternetPlan[]> { ... }
  private async fetchTariffs(type: TariffType): Promise<InternetPlan[]> { ... }
}

export const splynxTariffsService = new SplynxTariffsService();
```

### Controllers — class + singleton export
```typescript
export class ProductsController {
  async getProducts(req: Request, res: Response): Promise<void> {
    try {
      const results = await productsService.getProducts(filter);
      res.status(200).json({ success: true, data: results, count: results.length });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to fetch', message: error.message });
    }
  }
}
export const productsController = new ProductsController();
```

### Middleware — named function exports
```typescript
export async function requireAuth(req: Request, res: Response, next: NextFunction) { ... }
export async function optionalAuth(req: Request, res: Response, next: NextFunction) { ... }
```

### Routes — Swagger JSDoc inline
```typescript
/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/', (req, res) => productsController.getProducts(req, res));
```

### Retry logic — `_retryCount` pattern (not `_retry` boolean)
```typescript
this.client.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  config._retryCount = config._retryCount ?? 0;
  if (config._retryCount >= MAX_RETRIES || !isRetryable(error)) return Promise.reject(error);
  config._retryCount++;
  await sleep(RETRY_DELAY * config._retryCount);
  return this.client(config);
});
```

### Splynx loose equality — Splynx may return `"1"` or `1`
```typescript
// eslint-disable-next-line eqeqeq
return raw.filter((t) => t.available_for_new == 1);
```

### Parallel Splynx calls
```typescript
const [internet, voice, custom] = await Promise.all([
  this.getInternetTariffs(),
  this.getVoiceTariffs(),
  this.getCustomTariffs(),
]);
```

### Logging — always include module prefix + emoji
```typescript
console.log('[Products Controller] ✅ Fetched products:', results.length);
console.error('[Splynx Auth] ❌ Authentication failed:', error.message);
console.warn('[Auth Controller] ⚠️  DB sync failed, continuing');
```

### Input validation at controller boundary
```typescript
const id = parseInt(req.params.id);
if (isNaN(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID' });

const { login, password } = req.body as LoginRequest;
if (!login || !password) return res.status(400).json({ error: 'Validation Error', message: 'login and password are required' });
```

---

## TypeScript Conventions

- **Interfaces defined in service files** — not in a separate `types/` folder
- Keep raw Splynx shapes (`SplynxTariff`) separate from normalized shapes (`InternetPlan`)
- Use `import type` for type-only imports
- Never use `any` without explicit reason — use `unknown` + type narrowing
- Session type augmentation goes in `middleware/session.middleware.ts`
- Request augmentation goes in `middleware/auth.middleware.ts`

---

## Environment Variables

All validated and typed at startup in `apps/backend/src/config/env.ts`. Never access `process.env` directly outside that file.

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection |
| `SESSION_SECRET` | express-session secret |
| `REDIS_URL` | Redis connection |
| `SPLYNX_API_URL` | Splynx base URL (e.g. `https://demo.splynx.com/api/2.0`) |
| `SPLYNX_API_KEY` | Splynx Basic Auth username |
| `SPLYNX_API_SECRET` | Splynx Basic Auth password |
| `LEAPTEL_API_BASE` | Leaptel wholesale API URL |
| `LEAPTEL_USER` | Leaptel Basic Auth user |
| `LEAPTEL_PASS` | Leaptel Basic Auth password |
| `CORS_ORIGIN` | Allowed frontend origin |

---

## Prisma / Database

- Import from `../config/database.js` (singleton Prisma client)
- Use `splynxId` (number) to link GoEmu `Customer` records to Splynx
- DB writes on auth are non-critical — wrap in try/catch, log warning on failure
- Never do Prisma work in service/integration files — only in controllers or a dedicated `db-sync` service

---

## What NOT to Do

- Do not use `_retry: boolean` interceptor pattern — use `_retryCount` (was a confirmed bug)
- Do not transform Splynx customer service responses — return raw snake_case fields
- Do not access `process.env` directly — use `env` from `config/env.ts`
- Do not add routes without Swagger JSDoc comments
- Do not put business logic in route files
- Do not create a separate `types/` folder — interfaces live with their service
- Do not use strict equality on Splynx `available_for_new` — it can be `"1"` or `1`
- Do not store Splynx tokens in the client — they live in the server-side session only
- Do not import without `.js` extension — it breaks Node ESM resolution
