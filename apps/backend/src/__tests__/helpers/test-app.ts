/**
 * Test App Factory
 *
 * Creates a minimal Express app for supertest integration tests.
 * Uses MemoryStore for sessions (no Redis needed) and accepts
 * an optional session seed to simulate authenticated requests.
 */

import express, { type RequestHandler } from 'express';
import session from 'express-session';
import type { SessionData } from 'express-session';

export interface TestSessionSeed extends Partial<SessionData> {
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: number;
  customerId?: number;
  customerLogin?: string;
  customerEmail?: string;
  customerName?: string;
  goEmuCustomerId?: string;
  isAdmin?: boolean;
  adminUsername?: string;
}

/**
 * Builds a bare-bones Express app with:
 * - express.json() body parser
 * - in-memory session middleware
 * - optional session seed injected via middleware (simulates logged-in user)
 * - the provided route handlers mounted at the given prefix
 */
export function createTestApp(
  routePrefix: string,
  router: express.Router,
  sessionSeed?: TestSessionSeed,
) {
  const app = express();

  app.use(express.json());

  // In-memory session — no Redis required
  app.use(
    session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
      cookie: { secure: false },
    }),
  );

  // Inject session data if provided (simulates an authenticated user)
  if (sessionSeed) {
    const inject: RequestHandler = (req, _res, next) => {
      Object.assign(req.session, sessionSeed);
      next();
    };
    app.use(inject);
  }

  app.use(routePrefix, router);

  return app;
}
