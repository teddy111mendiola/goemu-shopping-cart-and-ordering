import axios, { AxiosInstance } from 'axios';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

/**
 * Splynx Services Service
 *
 * Manages internet and custom services for customers in Splynx CRM.
 * Used when an order is activated to provision the service in Splynx billing.
 */

// ============================================================================
// Types
// ============================================================================

export interface CreateInternetServiceRequest {
  customer_id: number;
  tariff_id: number;
  description: string;
  status?: 'active' | 'disabled' | 'stopped';
  start_date?: string; // YYYY-MM-DD
}

export interface UpdateInternetServiceRequest {
  status?: 'active' | 'disabled' | 'stopped';
  description?: string;
  tariff_id?: number;
  end_date?: string; // YYYY-MM-DD
}

export interface SplynxInternetService {
  id: number;
  customer_id: number;
  tariff_id: number;
  description: string;
  status: string;
  start_date: string;
  end_date: string;
  login?: string;
}

// ============================================================================
// Splynx Services Service
// ============================================================================

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

class SplynxServicesService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.splynxApiUrl,
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
      auth: {
        username: env.splynxApiKey,
        password: env.splynxApiSecret,
      },
    });

    // Retry interceptor — uses _retryCount (not _retry boolean)
    this.client.interceptors.response.use(undefined, async (error) => {
      const config = error.config;
      config._retryCount = config._retryCount ?? 0;

      const isRetryable =
        !error.response || error.response.status >= 500 || error.response.status === 429;

      if (config._retryCount >= MAX_RETRIES || !isRetryable) {
        return Promise.reject(error);
      }

      config._retryCount++;
      const delay = RETRY_DELAY_MS * config._retryCount;
      logger.debug(
        `[Splynx Services] Retry ${config._retryCount}/${MAX_RETRIES} after ${delay}ms`
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
      return this.client(config);
    });
  }

  // --------------------------------------------------------------------------
  // Internet Services
  // --------------------------------------------------------------------------

  /**
   * Create an internet service for a Splynx customer.
   *
   * Called when an order is activated so Splynx can bill the customer.
   *
   * @param data - Service data including customer_id and tariff_id
   * @returns Created service record
   */
  async createInternetService(data: CreateInternetServiceRequest): Promise<SplynxInternetService> {
    try {
      logger.info(
        `[Splynx Services] Creating internet service for customer ${data.customer_id} (tariff ${data.tariff_id})`
      );

      const payload = {
        ...data,
        status: data.status ?? 'active',
        start_date: data.start_date ?? new Date().toISOString().split('T')[0],
      };

      const response = await this.client.post<SplynxInternetService>(
        '/admin/services/internet',
        payload
      );

      logger.info(
        `[Splynx Services] Internet service created: ID ${response.data.id}`
      );

      return response.data;
    } catch (error) {
      logger.error(
        { err: error },
        `[Splynx Services] Failed to create internet service for customer ${data.customer_id}`
      );
      throw this.handleError(error, 'Failed to create Splynx internet service');
    }
  }

  /**
   * Get an internet service by ID.
   */
  async getInternetService(serviceId: number): Promise<SplynxInternetService> {
    try {
      const response = await this.client.get<SplynxInternetService>(
        `/admin/services/internet/${serviceId}`
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error, `Failed to fetch Splynx internet service ${serviceId}`);
    }
  }

  /**
   * Update an existing internet service (e.g. disable on cancellation).
   *
   * @param serviceId - Splynx service ID
   * @param data - Fields to update
   */
  async updateInternetService(
    serviceId: number,
    data: UpdateInternetServiceRequest
  ): Promise<SplynxInternetService> {
    try {
      logger.info(`[Splynx Services] Updating internet service ${serviceId}`);

      await this.client.put(`/admin/services/internet/${serviceId}`, data);

      // Re-fetch — Splynx PUT may return null
      const updated = await this.getInternetService(serviceId);
      logger.info(`[Splynx Services] Internet service ${serviceId} updated`);
      return updated;
    } catch (error) {
      logger.error({ err: error }, `[Splynx Services] Failed to update internet service ${serviceId}`);
      throw this.handleError(error, `Failed to update Splynx internet service ${serviceId}`);
    }
  }

  // --------------------------------------------------------------------------
  // Private helpers
  // --------------------------------------------------------------------------

  private handleError(error: unknown, defaultMessage: string): Error {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data as { message?: string; error?: string } | undefined;
        const msg = data?.message || data?.error || defaultMessage;

        if (status === 401) return new Error('Unauthorized — invalid Splynx API credentials');
        if (status === 403) return new Error('Forbidden — insufficient Splynx permissions');
        if (status === 422) return new Error(`Validation error — ${msg}`);

        return new Error(`${msg} (HTTP ${status})`);
      }
      if (error.request) {
        return new Error('Unable to reach Splynx API — check network connectivity');
      }
    }
    return new Error(defaultMessage);
  }
}

export const splynxServicesService = new SplynxServicesService();
