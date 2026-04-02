/**
 * Frontend Environment Configuration
 *
 * Environment variable naming conventions for Vite:
 * - All frontend env vars MUST have VITE_ prefix to be exposed to client
 * - Format: VITE_FEATURE_NAME (e.g., VITE_API_URL, VITE_APP_TITLE)
 * - Use UPPERCASE_SNAKE_CASE
 *
 * SECURITY WARNING:
 * - Frontend env vars are PUBLIC and embedded in the bundle
 * - NEVER put secrets, API keys, or passwords in VITE_ variables
 * - Only use for publicly-safe configuration (API endpoints, feature flags, etc.)
 */

interface EnvConfig {
  apiUrl: string;
  // Add more frontend env variables as needed
  // appTitle?: string;
  // enableFeatureX?: boolean;
}

/**
 * Validates that required frontend environment variables are present
 * @throws {Error} if required variables are missing or invalid
 */
function validateEnv(): EnvConfig {
  const apiUrl = import.meta.env.VITE_API_URL;

  if (!apiUrl) {
    throw new Error(
      'Missing required environment variable: VITE_API_URL\n' +
      'Please create a .env file in the project root with VITE_API_URL defined.\n' +
      'See .env.example for reference.'
    );
  }

  // Validate API URL format
  try {
    new URL(apiUrl);
  } catch {
    throw new Error(
      `Invalid VITE_API_URL value: "${apiUrl}". Must be a valid URL (e.g., http://localhost:3001)`
    );
  }

  return {
    apiUrl,
  };
}

// Validate and export configuration
export const env = validateEnv();

// Export helper to check if in development mode
export const isDevelopment = import.meta.env.DEV;
export const isProduction = import.meta.env.PROD;
