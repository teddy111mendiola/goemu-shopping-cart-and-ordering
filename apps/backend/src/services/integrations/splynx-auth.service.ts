import axios, { AxiosInstance } from 'axios';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

/**
 * Splynx Authentication Service
 *
 * Integrates with Splynx API for customer authentication.
 * Implements Option A architecture: Splynx as Auth Provider
 *
 * Flow:
 * 1. Customer submits credentials to GoEmu backend
 * 2. Backend calls Splynx API to get access/refresh tokens
 * 3. Tokens are stored in server-side session (never exposed to client)
 * 4. Backend uses tokens to make API calls on behalf of customer
 *
 * Reference: C:\Emutel\sample program\auth-example\auth-example\LOGIC_DOCUMENTATION.md
 */

// ============================================================================
// Types
// ============================================================================

export interface SplynxTokenResponse {
  access_token: string;
  refresh_token: string;
  access_token_expiration: number; // Unix timestamp (seconds)
  refresh_token_expiration: number; // Unix timestamp (seconds)
  permissions?: Record<string, unknown>; // Customer permissions
}

export interface SplynxCustomerProfile {
  id: number;
  login: string;
  email: string;
  name: string;
  phone?: string;
  street_1?: string;
  city?: string;
  zip_code?: string;
  // Add more fields as needed from Splynx customer object
}

export interface SplynxAuthError {
  message: string;
  code?: string;
  statusCode?: number;
}

// ============================================================================
// Splynx Auth Service
// ============================================================================

class SplynxAuthService {
  private client: AxiosInstance;
  private readonly maxRetries = 3;
  private readonly retryDelay = 1000; // 1 second

  constructor() {
    // Create axios instance with base configuration
    this.client = axios.create({
      baseURL: env.splynxApiUrl,
      timeout: 10000, // 10 seconds
      headers: {
        'Content-Type': 'application/json',
      },
      // Basic Auth for API access (not customer auth)
      auth: {
        username: env.splynxApiKey,
        password: env.splynxApiSecret,
      },
    });

    // Response interceptor for logging
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        this.logError('Splynx API Error', error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Authenticate customer and get tokens from Splynx
   *
   * @param login - Customer login (email or username)
   * @param password - Customer password
   * @returns Access token, refresh token, and expiry time
   * @throws Error if authentication fails
   */
  async authenticateCustomer(
    login: string,
    password: string
  ): Promise<SplynxTokenResponse> {
    try {
      logger.info(`[Splynx Auth] Authenticating customer: ${login}`);

      // Splynx API requires x-www-form-urlencoded for token requests
      // Customer authentication doesn't use admin API credentials
      const params = new URLSearchParams();
      params.append('login', login);
      params.append('password', password);
      params.append('auth_type', 'customer');

      // Create a request without Basic Auth for customer authentication
      const authClient = axios.create({
        baseURL: env.splynxApiUrl,
        timeout: 10000,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      const response = await this.retryRequest(async () => {
        return await authClient.post<SplynxTokenResponse>(
          '/admin/auth/tokens',
          params.toString()
        );
      });

      logger.info(`[Splynx Auth] Authentication successful for: ${login}`);

      return response.data;
    } catch (error) {
      logger.error({ err: error }, `[Splynx Auth] Authentication failed for: ${login}`);
      throw this.handleError(error, 'Authentication failed');
    }
  }

  /**
   * Authenticate a Splynx admin user and get tokens.
   * Uses auth_type=admin — validates against Splynx admin accounts.
   */
  async authenticateAdmin(login: string, password: string): Promise<SplynxTokenResponse> {
    try {
      logger.info(`[Splynx Auth] Authenticating admin: ${login}`);

      const params = new URLSearchParams();
      params.append('login', login);
      params.append('password', password);
      params.append('auth_type', 'admin');

      const authClient = axios.create({
        baseURL: env.splynxApiUrl,
        timeout: 10000,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      const response = await this.retryRequest(async () =>
        authClient.post<SplynxTokenResponse>('/admin/auth/tokens', params.toString())
      );

      logger.info(`[Splynx Auth] Admin authentication successful for: ${login}`);
      return response.data;
    } catch (error) {
      logger.error({ err: error }, `[Splynx Auth] Admin authentication failed for: ${login}`);
      throw this.handleError(error, 'Invalid admin credentials');
    }
  }

  /**
   * Refresh access token using refresh token
   *
   * @param refreshToken - Refresh token from previous authentication
   * @returns New access token, refresh token, and expiry time
   * @throws Error if refresh fails
   */
  async refreshTokens(refreshToken: string): Promise<SplynxTokenResponse> {
    try {
      logger.debug('[Splynx Auth] Refreshing tokens...');

      const response = await this.retryRequest(async () => {
        return await this.client.get<SplynxTokenResponse>(
          `/admin/auth/tokens/${refreshToken}`
        );
      });

      logger.debug('[Splynx Auth] Tokens refreshed successfully');

      return response.data;
    } catch (error) {
      logger.error({ err: error }, '[Splynx Auth] Token refresh failed');
      throw this.handleError(error, 'Token refresh failed');
    }
  }

  /**
   * Get customer profile data from Splynx
   *
   * @param accessToken - Valid Splynx access token
   * @returns Customer profile data
   * @throws Error if request fails
   */
  async getCustomerProfile(
    accessToken: string
  ): Promise<SplynxCustomerProfile> {
    try {
      logger.debug('[Splynx Auth] Fetching customer profile...');

      // Decode JWT to extract customer ID
      // JWT format: header.payload.signature
      const payloadBase64 = accessToken.split('.')[1];
      const payloadJson = Buffer.from(payloadBase64, 'base64').toString('utf-8');
      const payload = JSON.parse(payloadJson);
      const customerId = payload.id;

      logger.debug(`[Splynx Auth] Extracted customer ID from JWT: ${customerId}`);

      // Fetch customer profile using admin API (we have admin credentials configured)
      const response = await this.retryRequest(async () => {
        return await this.client.get<SplynxCustomerProfile>(
          `/admin/customers/customer/${customerId}`
        );
      });

      logger.debug(`[Splynx Auth] Profile fetched for customer ID: ${response.data.id}`);

      return response.data;
    } catch (error) {
      logger.error({ err: error }, '[Splynx Auth] Failed to fetch customer profile');
      throw this.handleError(error, 'Failed to fetch customer profile');
    }
  }

  /**
   * Revoke access token (logout)
   *
   * @param accessToken - Access token to revoke
   * @returns true if successful
   * @throws Error if revocation fails
   */
  async revokeTokens(accessToken: string): Promise<boolean> {
    try {
      logger.debug('[Splynx Auth] Revoking tokens...');

      await this.retryRequest(async () => {
        return await this.client.delete(
          `/admin/auth/tokens/${accessToken}`
        );
      });

      logger.debug('[Splynx Auth] Tokens revoked successfully');

      return true;
    } catch (error) {
      // Don't throw on revoke failure - session will be cleared anyway
      logger.warn({ err: error }, '[Splynx Auth] Token revocation failed (non-critical)');
      return false;
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Retry request with exponential backoff
   *
   * @param fn - Async function to retry
   * @param attempt - Current attempt number
   * @returns Response from successful request
   */
  private async retryRequest<T>(
    fn: () => Promise<T>,
    attempt = 1
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= this.maxRetries) {
        throw error;
      }

      const isRetryable = this.isRetryableError(error);

      if (!isRetryable) {
        throw error;
      }

      const delay = this.retryDelay * Math.pow(2, attempt - 1);
      logger.debug(
        `[Splynx Auth] Retry attempt ${attempt}/${this.maxRetries} after ${delay}ms`
      );

      await this.sleep(delay);

      return this.retryRequest(fn, attempt + 1);
    }
  }

  /**
   * Check if error is retryable (network errors, 5xx errors)
   */
  private isRetryableError(error: unknown): boolean {
    if (!axios.isAxiosError(error)) {
      return false;
    }

    // Network errors (no response)
    if (!error.response) {
      return true;
    }

    // Server errors (5xx)
    if (error.response.status >= 500) {
      return true;
    }

    // Rate limit (429)
    if (error.response.status === 429) {
      return true;
    }

    return false;
  }

  /**
   * Handle and format errors
   */
  private handleError(error: unknown, defaultMessage: string): Error {
    if (axios.isAxiosError(error)) {
      // API returned error response
      if (error.response) {
        const statusCode = error.response.status;
        const responseData = error.response.data as { message?: string; error?: string } | undefined;
        const message = responseData?.message || responseData?.error || defaultMessage;

        if (statusCode === 401) {
          return new Error('Invalid credentials');
        }

        if (statusCode === 403) {
          return new Error('Access forbidden');
        }

        if (statusCode === 503) {
          return new Error('Splynx API temporarily unavailable');
        }

        return new Error(`${message} (Status: ${statusCode})`);
      }

      // Network error (no response)
      if (error.request) {
        return new Error(
          'Unable to connect to Splynx API. Please check your network connection.'
        );
      }
    }

    // Unknown error
    return new Error(defaultMessage);
  }

  /**
   * Log errors with details
   */
  private logError(context: string, error: unknown): void {
    if (axios.isAxiosError(error)) {
      logger.error({
        err: error,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method,
      }, `[${context}]`);
    } else {
      logger.error({ err: error }, `[${context}]`);
    }
  }

  /**
   * Sleep helper for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const splynxAuthService = new SplynxAuthService();
