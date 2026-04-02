import rateLimit, { type Options } from 'express-rate-limit';
import { RedisStore, type SendCommandFn } from 'rate-limit-redis';
import { redisClient } from '../config/redis.js';
import { logger } from '../config/logger.js';

const rateLimitMessage = (message: string) => ({
  error: 'Too Many Requests',
  message,
});

/**
 * Build a RedisStore that routes commands through the existing ioredis client.
 * Returns undefined if construction fails (extremely rare — e.g. missing dep).
 * Runtime Redis failures (connection down) are handled by passOnStoreError: true
 * in makeLimiter, which fail-opens (allows the request) rather than returning 500.
 */
function buildRedisStore(prefix: string): RedisStore | undefined {
  try {
    return new RedisStore({
      prefix,
      // ioredis adapter: RedisStore sends raw command arrays; call() dispatches them
      sendCommand: ((...args: string[]) =>
        (redisClient as unknown as { call: (...a: string[]) => Promise<unknown> }).call(...args)) as SendCommandFn,
    });
  } catch (err) {
    logger.warn({ err }, `[RateLimit] ⚠️  Could not create Redis store for "${prefix}" — using in-memory`);
    return undefined;
  }
}

function makeLimiter(opts: Partial<Options> & { windowMs: number; max: number }, prefix: string) {
  const store = buildRedisStore(prefix);
  if (store) {
    logger.info(`[RateLimit] ✅ Redis store active for "${prefix}"`);
  } else {
    logger.warn(`[RateLimit] ⚠️  In-memory store for "${prefix}"`);
  }

  return rateLimit({
    ...opts,
    store,
    passOnStoreError: true, // fail-open: allow request through if Redis errors
    standardHeaders: true,  // RateLimit-* headers (RFC 6585)
    legacyHeaders: false,   // Disable X-RateLimit-* headers
  });
}

/**
 * Global limiter — applied to all /api/* routes.
 * Coarse backstop against bulk scraping or DDoS.
 */
export const globalLimiter = makeLimiter(
  {
    windowMs: 60 * 1000, // 1 minute
    max: 200,
    message: rateLimitMessage('Please slow down and try again shortly.'),
  },
  'rl:global:',
);

/**
 * Auth limiter — applied to login, register, and signup.
 * Mitigates credential-stuffing and brute-force attacks.
 */
export const authLimiter = makeLimiter(
  {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: rateLimitMessage('Too many login attempts. Please wait 15 minutes.'),
  },
  'rl:auth:',
);

/**
 * Admin limiter — applied to all /api/admin/* routes.
 */
export const adminLimiter = makeLimiter(
  {
    windowMs: 60 * 1000, // 1 minute
    max: 30,
    message: rateLimitMessage('Admin rate limit exceeded.'),
  },
  'rl:admin:',
);

