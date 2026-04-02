# GoEmu — GitHub Copilot Instructions

GoEmu is a telecoms service platform for an Australian ISP. The backend is a Node.js + Express + TypeScript monorepo using ES modules.

---

## Stack at a Glance

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express 4 + TypeScript (ES modules) |
| Frontend | React 18 + Vite |
| Database | PostgreSQL via Prisma ORM |
| Session | Redis + connect-redis + express-session |
| External APIs | Splynx (CRM/auth/tariffs), Leaptel (NBN wholesale) |
| HTTP client | Axios with retry interceptors |
| Docs | Swagger/OpenAPI 3.0 via swagger-jsdoc |
| Shared | `@shared/shared-types`, `@shared/shared-utils` (workspace packages) |

---

## Import Rules

**Always use `.js` extensions on relative imports** — this is an ES module project.

```typescript
// ✅ Correct
import { splynxTariffsService } from '../services/integrations/splynx-tariffs.service.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import type { Request, Response, NextFunction } from 'express';

// ❌ Wrong
import { splynxTariffsService } from '../services/integrations/splynx-tariffs.service';
```

---

## Response Format — Always Consistent

```typescript
// ✅ Success responses
res.status(200).json({ success: true, data: results, count: results.length });
res.status(201).json({ success: true, message: 'Customer created', customer });

// ✅ Error responses
res.status(400).json({ error: 'Validation Error', message: 'login is required' });
res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
res.status(404).json({ success: false, error: 'Not found' });
res.status(500).json({ error: 'Failed to fetch products', message: error.message });
```

---

## Controller Pattern

```typescript
// Class + singleton export. Methods are arrow-style or standard async.
export class ProductsController {
  async getProducts(req: Request, res: Response): Promise<void> {
    try {
      const filter: ProductFilter = {};
      if (req.query.type) filter.type = req.query.type as ProductFilter['type'];
      if (req.query.minPrice) filter.minPrice = parseFloat(req.query.minPrice as string);

      const results = await productsService.getProducts(filter);
      res.status(200).json({ success: true, data: results, count: results.length });
    } catch (error: any) {
      console.error('[Products Controller] ❌ getProducts failed:', error.message);
      res.status(500).json({ error: 'Failed to fetch products', message: error.message });
    }
  }

  async getProductById(req: Request, res: Response): Promise<void> {
    const id = parseInt(req.params.id);
    if (isNaN(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid ID' });
      return;
    }
    const product = await productsService.getProductById(id);
    if (!product) {
      res.status(404).json({ success: false, error: 'Product not found' });
      return;
    }
    res.status(200).json({ success: true, data: product });
  }
}

export const productsController = new ProductsController();
```

---

## Service Pattern

```typescript
// Class + singleton export. Interfaces defined in the same file.
export interface InternetPlan {
  id: number;
  name: string;
  description: string | null;
  price: number;
  downloadSpeed: number | null;
  uploadSpeed: number | null;
  type: 'internet' | 'voice' | 'custom';
  available: boolean;
}

class SplynxTariffsService {
  private client: AxiosInstance;
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000;

  constructor() {
    this.client = axios.create({
      baseURL: env.splynxApiUrl,
      timeout: 10000,
      auth: { username: env.splynxApiKey, password: env.splynxApiSecret },
    });

    // Retry interceptor — use _retryCount (NOT _retry boolean)
    this.client.interceptors.response.use(undefined, async (error) => {
      const config = error.config;
      config._retryCount = config._retryCount ?? 0;
      if (config._retryCount >= this.maxRetries || !this.isRetryable(error)) {
        return Promise.reject(error);
      }
      config._retryCount++;
      await new Promise((r) => setTimeout(r, this.retryDelay * config._retryCount));
      return this.client(config);
    });
  }

  async getInternetTariffs(): Promise<InternetPlan[]> {
    return this.fetchTariffs('internet');
  }

  private async fetchTariffs(type: TariffType): Promise<InternetPlan[]> {
    const response = await this.client.get(`/admin/tariffs/${type}`);
    const raw = Array.isArray(response.data) ? response.data : response.data.data ?? [];
    // eslint-disable-next-line eqeqeq
    return raw.filter((t) => t.available_for_new == 1).map((t) => this.toInternetPlan(t, type));
  }

  private isRetryable(error: unknown): boolean {
    if (!axios.isAxiosError(error)) return false;
    if (!error.response) return true; // network error
    return error.response.status >= 500 || error.response.status === 429;
  }
}

export const splynxTariffsService = new SplynxTariffsService();
```

---

## Middleware Pattern

```typescript
// Named exports — not class-based
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isSessionAuthenticated(req.session)) {
    res.status(401).json({ error: 'Unauthorized', message: 'Authentication required' });
    return;
  }
  // Attach to request for downstream use
  req.splynxAccessToken = req.session.accessToken;
  req.customer = { id: req.session.customerId! };
  next();
}
```

---

## Route Pattern (with Swagger)

```typescript
import { Router } from 'express';
import { productsController } from '../controllers/products.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [internet, voice, custom]
 *     responses:
 *       200:
 *         description: List of products
 */
router.get('/', (req, res) => productsController.getProducts(req, res));

// Specific routes BEFORE parameterized routes
router.get('/customer/:customerId/services/:serviceId', requireAuth, (req, res) =>
  productsController.getCustomerServiceById(req, res)
);
router.get('/customer/:customerId/services', requireAuth, (req, res) =>
  productsController.getCustomerServices(req, res)
);
router.get('/:id', (req, res) => productsController.getProductById(req, res));

export default router;
```

---

## Logging Convention

```typescript
// Format: [Module Name] emoji message
console.log('[Products Controller] ✅ Fetched products:', count);
console.error('[Splynx Auth] ❌ Token refresh failed:', error.message);
console.warn('[Auth Controller] ⚠️  DB sync failed, continuing without update');
console.log('[Splynx Tariffs] 🔄 Retrying request (attempt 2/3)...');
```

---

## Splynx API Rules

- **Auth:** Basic Auth using `env.splynxApiKey` / `env.splynxApiSecret` on all admin endpoints
- **Loose equality on `available_for_new`** — Splynx returns `"1"` (string) or `1` (number):
  ```typescript
  // eslint-disable-next-line eqeqeq
  .filter((t) => t.available_for_new == 1)
  ```
- **Raw passthrough for customer services** — do NOT transform snake_case fields to camelCase
- **No single-item customer service endpoint** — fetch the list, filter by ID in memory
- **Parallel calls** for independent Splynx endpoints:
  ```typescript
  const [internet, voice] = await Promise.all([
    this.getCustomerInternetServices(id),
    this.getCustomerVoiceServices(id),
  ]);
  ```

---

## Session / Auth Rules

- Splynx tokens live **only** in the server-side Redis session — never in the response body
- Client receives `goemu.sid` httpOnly cookie only
- Use `requireAuth` middleware on protected routes, `optionalAuth` for mixed routes
- Do **not** pass tokens via `Authorization` header — use `req.splynxAccessToken` set by middleware
- Token refresh is automatic in `requireAuth` when < 5 minutes remain

---

## Environment Config

Never access `process.env` directly. Always import from `config/env.ts`:

```typescript
import { env, isDevelopment } from '../config/env.js';
// env.splynxApiUrl, env.port, env.databaseUrl, etc.
```

---

## Database (Prisma)

```typescript
import { prisma } from '../config/database.js';

// Splynx customer ID links are via splynxId field
const customer = await prisma.customer.findUnique({ where: { splynxId: splynxProfile.id } });

// DB writes on auth are non-critical — never let them break the auth flow
try {
  await prisma.customer.create({ data: { splynxId: id, ... } });
} catch (dbError) {
  console.warn('[Auth] ⚠️  DB sync failed, continuing:', dbError);
}
```

---

## Key Anti-Patterns to Avoid

```typescript
// ❌ Missing .js extension
import { env } from '../config/env';

// ❌ Accessing process.env directly
const url = process.env.SPLYNX_API_URL;

// ❌ _retry boolean (confirmed bug — blocks all retries after first)
if (!config._retry) { config._retry = true; retry(); }

// ❌ Strict equality on Splynx available_for_new
.filter((t) => t.available_for_new === 1)  // Misses string "1"

// ❌ Transforming Splynx customer service fields
return { customerId: s.customer_id, name: s.description }; // Return raw

// ❌ Business logic in route files
router.get('/products', async (req, res) => { /* lots of logic */ });

// ❌ Separate types/ folder
// Interfaces belong in the service file that owns the data shape

// ❌ Blocking auth flow on DB errors
await prisma.customer.create(...); // Must be in try/catch
```

---

## File Naming Conventions

```
auth.controller.ts          controllers/
auth.service.ts             services/
splynx-auth.service.ts      services/integrations/
auth.routes.ts              routes/
auth.middleware.ts          middleware/
env.ts                      config/
```

All kebab-case. Suffix reflects layer: `.controller`, `.service`, `.routes`, `.middleware`.
