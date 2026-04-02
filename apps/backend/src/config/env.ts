import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

// Load environment variables from root .env file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = resolve(__dirname, '../../../..', '.env');
dotenv.config({ path: envPath, override: true });

/**
 * Environment variable naming conventions:
 * - Backend secrets: UPPERCASE_SNAKE_CASE (e.g., DATABASE_URL, JWT_SECRET)
 * - Node environment: NODE_ENV
 * - Port configuration: PORT
 * - Database: DATABASE_* prefix
 * - Authentication: JWT_*, AUTH_* prefix
 * - External APIs: LEAPTEL_*, SPLYNX_*, etc.
 */

interface EnvConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  databaseUrl: string;
  // CORS Configuration
  corsOrigin?: string;
  // Session Configuration
  sessionSecret: string;
  // Redis Configuration
  redisUrl: string;
  redisPassword?: string;
  // Splynx CRM API (Authentication & Customer Management)
  splynxApiUrl: string;
  splynxApiKey: string;
  splynxApiSecret: string;
  // Leaptel Wholesale API (NBN Services)
  leaptelApiBase?: string;
  leaptelUser?: string;
  leaptelPass?: string;
  // Stripe Payment (optional — warn on missing, server still starts)
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  // SMTP Email (optional — best-effort, server still starts)
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
  // Logging
  logLevel: string;
}

/**
 * Validates that required environment variables are present
 * @throws {Error} if required variables are missing
 */
function validateEnv(): EnvConfig {
  const required = {
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    REDIS_URL: process.env.REDIS_URL,
    SPLYNX_API_URL: process.env.SPLYNX_API_URL,
    SPLYNX_API_KEY: process.env.SPLYNX_API_KEY,
    SPLYNX_API_SECRET: process.env.SPLYNX_API_SECRET,
  };

  const missing: string[] = [];

  for (const [key, value] of Object.entries(required)) {
    if (!value) {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please create a .env file in the project root. See .env.example for reference.'
    );
  }

  // Validate NODE_ENV value
  const validEnvs = ['development', 'production', 'test'];
  if (!validEnvs.includes(required.NODE_ENV as string)) {
    throw new Error(
      `Invalid NODE_ENV value: "${required.NODE_ENV}". Must be one of: ${validEnvs.join(', ')}`
    );
  }

  // Validate PORT is a number
  const port = parseInt(required.PORT as string, 10);
  if (isNaN(port) || port <= 0 || port > 65535) {
    throw new Error(
      `Invalid PORT value: "${required.PORT}". Must be a number between 1 and 65535`
    );
  }

  return {
    nodeEnv: required.NODE_ENV as 'development' | 'production' | 'test',
    port,
    databaseUrl: required.DATABASE_URL as string,
    // Session Configuration
    sessionSecret: required.SESSION_SECRET as string,
    // Redis Configuration
    redisUrl: required.REDIS_URL as string,
    redisPassword: process.env.REDIS_PASSWORD,
    // Splynx API Configuration
    splynxApiUrl: required.SPLYNX_API_URL as string,
    splynxApiKey: required.SPLYNX_API_KEY as string,
    splynxApiSecret: required.SPLYNX_API_SECRET as string,
    // CORS Configuration (defaults to localhost in development)
    corsOrigin: process.env.CORS_ORIGIN,
    // Optional external API credentials
    leaptelApiBase: process.env.LEAPTEL_API_BASE,
    leaptelUser: process.env.LEAPTEL_USER,
    leaptelPass: process.env.LEAPTEL_PASS,
    // Stripe (optional)
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    // SMTP (optional)
    smtpHost: process.env.SMTP_HOST,
    smtpPort: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined,
    smtpUser: process.env.SMTP_USER,
    smtpPass: process.env.SMTP_PASS,
    smtpFrom: process.env.SMTP_FROM,
    logLevel: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  };
}

// Warn at startup if optional payment/email vars are missing
if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('[Env] ⚠️  STRIPE_SECRET_KEY not set — Stripe payments will be unavailable');
}
if (!process.env.STRIPE_WEBHOOK_SECRET) {
  console.warn('[Env] ⚠️  STRIPE_WEBHOOK_SECRET not set — webhook signature verification will fail');
}
if (!process.env.SMTP_HOST) {
  console.warn('[Env] ⚠️  SMTP_HOST not set — welcome emails will not be sent');
}

// Validate and export configuration
export const env = validateEnv();

// Export helper for checking environment
export const isDevelopment = env.nodeEnv === 'development';
export const isProduction = env.nodeEnv === 'production';
export const isTest = env.nodeEnv === 'test';
