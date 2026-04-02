/**
 * Global test setup — runs before every test file.
 * Sets required env vars so config/env.ts passes validation without a real .env file.
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '3099';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_goemu';
process.env.SESSION_SECRET = 'test-session-secret-at-least-32-chars-long';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.SPLYNX_API_URL = 'https://test.splynx.app/api/2.0';
process.env.SPLYNX_API_KEY = 'test-api-key';
process.env.SPLYNX_API_SECRET = 'test-api-secret';
process.env.CORS_ORIGIN = 'http://localhost:3000';
