import axios, { AxiosInstance } from 'axios';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

/**
 * Splynx Customer Service
 *
 * Handles customer management operations via Splynx Admin API
 */

// ============================================================================
// Types
// ============================================================================

export interface UpdateCustomerRequest {
  name?: string;
  email?: string;
  phone?: string;
  street_1?: string;
  city?: string;
  zip_code?: string;
  state?: string;         // "State/Province" in Splynx UI
  status?: 'new' | 'active' | 'inactive' | 'blocked';
}

export interface CreateCustomerRequest {
  login: string;
  password: string;
  name: string;
  email: string;
  phone?: string;
  street_1?: string;
  city?: string;
  zip_code?: string;
  state?: string;         // "State/Province" in Splynx UI
  status?: 'new' | 'active' | 'inactive' | 'blocked';
  partner_id?: number;
}

export interface SplynxCustomer {
  id: number;
  login: string;
  email: string;
  name: string;
  phone?: string;
  status: string;
  street_1?: string;
  city?: string;
  zip_code?: string;
  state?: string;
  created_date?: string;
}

// ============================================================================
// Splynx Customer Service
// ============================================================================

class SplynxCustomerService {
  private client: AxiosInstance;

  constructor() {
    // Create axios instance with admin credentials
    this.client = axios.create({
      baseURL: env.splynxApiUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
      // Admin API credentials for customer management
      auth: {
        username: env.splynxApiKey,
        password: env.splynxApiSecret,
      },
    });

    // Response interceptor for logging
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        this.logError('Splynx Customer API Error', error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Create a new customer in Splynx
   *
   * @param customerData - Customer information
   * @returns Created customer data
   */
  async createCustomer(customerData: CreateCustomerRequest): Promise<SplynxCustomer> {
    try {
      logger.info(`[Splynx Customer] Creating customer: ${customerData.login}`);

      // Build payload - only include partner_id if explicitly provided
      const payload: Record<string, unknown> = {
        ...customerData,
        status: customerData.status || 'active',
      };

      // Only include partner_id if it was provided (don't default to 0)
      if (customerData.partner_id !== undefined) {
        payload.partner_id = customerData.partner_id;
      }

      const response = await this.client.post<SplynxCustomer>(
        '/admin/customers/customer',
        payload
      );

      logger.info(
        `[Splynx Customer] Customer created successfully: ID ${response.data.id}`
      );

      return response.data;
    } catch (error) {
      logger.error({ err: error }, `[Splynx Customer] Failed to create customer: ${customerData.login}`);
      throw this.handleError(error, 'Failed to create customer');
    }
  }

  /**
   * Get customer by ID
   *
   * @param customerId - Splynx customer ID
   * @returns Customer data
   */
  async getCustomerById(customerId: number): Promise<SplynxCustomer> {
    try {
      logger.debug(`[Splynx Customer] Fetching customer ID: ${customerId}`);

      const response = await this.client.get<SplynxCustomer>(
        `/admin/customers/customer/${customerId}`
      );

      logger.debug(`[Splynx Customer] Customer fetched: ${response.data.login}`);

      return response.data;
    } catch (error) {
      logger.error({ err: error }, `[Splynx Customer] Failed to fetch customer ID: ${customerId}`);
      throw this.handleError(error, 'Failed to fetch customer');
    }
  }

  /**
   * Update customer profile in Splynx
   *
   * @param customerId - Splynx customer ID
   * @param data - Fields to update
   * @returns Updated customer data
   */
  async updateCustomer(customerId: number, data: UpdateCustomerRequest): Promise<SplynxCustomer> {
    logger.info(`[Splynx Customer] Updating customer ID: ${customerId}`);

    // Step 1: Fetch current state — let this throw its own error if it fails
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const current: any = await this.getCustomerById(customerId);

    // Step 2: Strip read-only / computed fields that Splynx rejects on PUT,
    //         then apply only the requested overrides.
    const {
      id: _id,
      password: _pw,           // already hashed — never re-send
      created_date: _cd,
      date_add: _da,
      last_online: _lo,
      last_update: _lu,
      mrr_total: _mrr,
      daily_prepaid_cost: _dpc,
      ...rest
    } = current;

    const payload = {
      ...rest,
      ...(data.name     !== undefined && { name:     data.name }),
      ...(data.email    !== undefined && { email:    data.email }),
      ...(data.phone    !== undefined && { phone:    data.phone }),
      ...(data.street_1 !== undefined && { street_1: data.street_1 }),
      ...(data.city     !== undefined && { city:     data.city }),
      ...(data.zip_code !== undefined && { zip_code: data.zip_code }),
      ...(data.state    !== undefined && { state:    data.state }),
      ...(data.status   !== undefined && { status:   data.status }),
    };

    logger.debug({ customerId, payload }, '[Splynx Customer] PUT payload');

    // Step 3: Send full PUT
    try {
      const response = await this.client.put<SplynxCustomer>(
        `/admin/customers/customer/${customerId}`,
        payload
      );

      // Splynx returns null on a successful PUT — re-fetch to get the updated state
      if (!response.data || !('login' in response.data)) {
        logger.debug('[Splynx Customer] PUT returned null — re-fetching updated customer');
        const updated = await this.getCustomerById(customerId);
        logger.info(`[Splynx Customer] Customer updated: ${updated.login}`);
        return updated;
      }

      logger.info(`[Splynx Customer] Customer updated: ${response.data.login}`);

      return response.data;
    } catch (error: unknown) {
      logger.error({ err: error }, `[Splynx Customer] Failed to update customer ID: ${customerId}`);
      throw this.handleError(error, 'Failed to update customer profile');
    }
  }

  /**
   * Search for customers by login or email
   *
   * @param query - Search query (login or email)
   * @returns Array of matching customers
   */
  async searchCustomers(query: string): Promise<SplynxCustomer[]> {
    try {
      logger.debug(`[Splynx Customer] Searching customers: ${query}`);

      const response = await this.client.get<SplynxCustomer[]>(
        '/admin/customers/customer',
        {
          params: {
            main_attributes: `login,email,name`,
            search: query,
          },
        }
      );

      logger.debug(`[Splynx Customer] Found ${response.data.length} customer(s)`);

      return response.data;
    } catch (error) {
      logger.error({ err: error }, '[Splynx Customer] Failed to search customers');
      throw this.handleError(error, 'Failed to search customers');
    }
  }

  /**
   * Register a Stripe payment method as a payment account on the Splynx customer.
   *
   * Stores the Stripe Customer ID in Splynx so it appears in the customer's
   * billing tab. Called after the Stripe Customer is created during signup.
   *
   * @param customerId - Splynx customer ID
   * @param stripeCustomerId - Stripe Customer ID (cus_xxx)
   * @param description - Human-readable label (e.g. "VISA ****4242")
   */
  async setupPaymentMethod(
    customerId: number,
    stripeCustomerId: string,
    description = 'Card (Stripe)'
  ): Promise<void> {
    try {
      logger.info(
        `[Splynx Customer] Setting up payment method for customer ${customerId}`
      );

      await this.client.post(
        `/admin/customers/customer/${customerId}/payment-accounts`,
        {
          payment_type: 'credit_card',
          token: stripeCustomerId,
          description,
        }
      );

      logger.info(
        `[Splynx Customer] Payment method registered for customer ${customerId}`
      );
    } catch (error) {
      // Non-critical — log and continue; customer can still be billed via Stripe directly
      logger.warn(
        { err: error },
        `[Splynx Customer] Could not register payment method for customer ${customerId} (non-critical)`
      );
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Handle and format errors
   */
  private handleError(error: unknown, defaultMessage: string): Error {
    if (axios.isAxiosError(error)) {
      if (error.response) {
        const statusCode = error.response.status;
        const responseData = error.response.data as { message?: string; error?: string } | undefined;
        const message = responseData?.message || responseData?.error || defaultMessage;

        if (statusCode === 401) {
          return new Error('Unauthorized - Invalid API credentials');
        }

        if (statusCode === 403) {
          return new Error('Forbidden - Insufficient permissions');
        }

        if (statusCode === 409) {
          return new Error('Customer already exists');
        }

        if (statusCode === 422) {
          return new Error('Validation error - Invalid customer data');
        }

        return new Error(`${message} (Status: ${statusCode})`);
      }

      if (error.request) {
        return new Error(
          'Unable to connect to Splynx API. Please check your network connection.'
        );
      }
    }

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
}

// Export singleton instance
export const splynxCustomerService = new SplynxCustomerService();
