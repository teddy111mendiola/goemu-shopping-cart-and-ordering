/**
 * Splynx Tariffs Service
 * Fetches internet services and tariff plans from Splynx API
 *
 * API Reference: https://splynx.docs.apiary.io/
 */

import axios, { AxiosInstance } from 'axios';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

const MAX_RETRIES = 3;

// Splynx raw tariff shape from API
export interface SplynxTariff {
  id: number;
  title: string;
  type: string;
  price: string | number;
  speed_download?: number;
  speed_upload?: number;
  aggregation?: number;
  burst_download?: number;
  burst_upload?: number;
  description?: string;
  available_for_services?: string | number; // "1" or 1 = available
  available_for_new?: string | number;      // legacy field name — may not be present
  partners_id?: number;
  vat_percent?: number;
  tax_included?: number;
  service_name?: string;
}

// Splynx raw customer service shape from API
export interface SplynxCustomerService {
  id: number;
  customer_id: number;
  tariff_id: number;
  type: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: string;
  status: string; // 'active' | 'disabled' | 'stopped'
  start_date: string;
  end_date: string;
  period: string;
  login?: string;
  password?: string;
  mac?: string;
  port_id?: string;
  router_id?: number;
  sector_id?: number;
  taking_ipv4?: string;
  ipv4?: string;
  ipv4_pool_id?: number;
  taking_ipv6?: string;
  ipv6?: string;
  ipv6_pool_id?: number;
  ipv4_route?: string;
  bundle_service_id?: number;
  parent_id?: number;
  discount?: string;
  discount_value?: string;
  discount_type?: string;
  discount_start_date?: string;
  discount_end_date?: string;
  discount_text?: string;
  top_up_tariff_id?: number | null;
  additional_attributes?: {
    address?: string;
    leaptel_lvc_id?: string;
    leaptel_order_id?: string;
    leaptel_order_status?: string;
    leaptel_product_id?: string;
    nbn_avc_id?: string;
    nbn_loc_id?: string;
    nbn_ntd_cpi?: string;
    nbn_ntd_port?: string;
    nbn_technology_type?: string;
    nbn_uni_vlan_id?: string;
    nbn_ethernet_ctag?: string;
    nbn_supplier_stag?: string;
    supplier?: string;
    supplier_plan_name?: string;
    supplier_service_id?: string;
    radius_shaping?: string;
    [key: string]: unknown;
  };
  geo?: {
    address?: string;
    marker?: string;
    src?: string;
  };
}

// Normalised plan shape used throughout the app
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

// Re-export raw shape as the public type — no transformation needed
export type CustomerInternetService = SplynxCustomerService;

type TariffType = 'internet' | 'voice' | 'custom';

export class SplynxTariffsService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.splynxApiUrl,
      headers: { 'Content-Type': 'application/json' },
      auth: {
        username: env.splynxApiKey,
        password: env.splynxApiSecret,
      },
      timeout: 10_000,
    });

    // Retry on timeout (ECONNABORTED), up to MAX_RETRIES times
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const config = error.config;
        config._retryCount = config._retryCount ?? 0;

        if (error.code === 'ECONNABORTED' && config._retryCount < MAX_RETRIES) {
          config._retryCount += 1;
          logger.debug(`[Splynx Tariffs] Retrying request (attempt ${config._retryCount}/${MAX_RETRIES})...`);
          await new Promise((resolve) => setTimeout(resolve, 1000 * config._retryCount));
          return this.client(config);
        }

        return Promise.reject(error);
      }
    );
  }

  // ─────────────────────────────────────────
  // AVAILABLE TARIFFS  (shopping-cart catalog)
  // ─────────────────────────────────────────

  /** GET /admin/tariffs/internet */
  async getInternetTariffs(): Promise<InternetPlan[]> {
    return this.fetchTariffs('internet');
  }

  /** GET /admin/tariffs/voice */
  async getVoiceTariffs(): Promise<InternetPlan[]> {
    return this.fetchTariffs('voice');
  }

  /** GET /admin/tariffs/custom */
  async getCustomTariffs(): Promise<InternetPlan[]> {
    return this.fetchTariffs('custom');
  }

  /** All tariff types in one parallel call */
  async getAllTariffs(): Promise<Record<TariffType, InternetPlan[]>> {
    const [internet, voice, custom] = await Promise.all([
      this.getInternetTariffs(),
      this.getVoiceTariffs(),
      this.getCustomTariffs(),
    ]);
    return { internet, voice, custom };
  }

  /** GET /admin/tariffs/{type}/{id} */
  async getTariffById(id: number, type: TariffType = 'internet'): Promise<InternetPlan | null> {
    try {
      const response = await this.client.get(`/admin/tariffs/${type}/${id}`);
      return response.data ? this.toInternetPlan(response.data, type) : null;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) return null;
      logger.error({ err: error }, `[Splynx Tariffs] Error fetching ${type} tariff ${id}`);
      return null;
    }
  }

  // ─────────────────────────────────────────
  // CUSTOMER SERVICES  (active services)
  // ─────────────────────────────────────────

  /** GET /admin/customers/customer/{customerId}/internet-services */
  async getCustomerInternetServices(customerId: number): Promise<CustomerInternetService[]> {
    return this.fetchCustomerServices(customerId, 'internet-services');
  }

  /** GET /admin/customers/customer/{customerId}/voice-services */
  async getCustomerVoiceServices(customerId: number): Promise<CustomerInternetService[]> {
    return this.fetchCustomerServices(customerId, 'voice-services');
  }

  /**
   * Get a single internet service by ID for a customer.
   * Splynx does not expose a single-item endpoint, so we fetch the full list
   * and filter — result is cached by the list call.
   */
  async getCustomerInternetServiceById(
    customerId: number,
    serviceId: number
  ): Promise<CustomerInternetService | null> {
    const services = await this.getCustomerInternetServices(customerId);
    return services.find((s) => s.id === serviceId) ?? null;
  }

  /** Both internet + voice services in one parallel call */
  async getAllCustomerServices(customerId: number): Promise<{
    internet: CustomerInternetService[];
    voice: CustomerInternetService[];
  }> {
    const [internet, voice] = await Promise.all([
      this.getCustomerInternetServices(customerId),
      this.getCustomerVoiceServices(customerId),
    ]);
    return { internet, voice };
  }

  // ─────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────

  private async fetchTariffs(type: TariffType): Promise<InternetPlan[]> {
    try {
      const response = await this.client.get(`/admin/tariffs/${type}`);

      if (!response.data) return [];

      const raw: SplynxTariff[] = Array.isArray(response.data)
        ? response.data
        : response.data.data ?? [];

      // Use loose equality — Splynx may return availability as string "1" or number 1.
      // This Splynx instance uses available_for_services; fall back to available_for_new.
      return raw
        .filter((t) => {
          // eslint-disable-next-line eqeqeq
          const available = t.available_for_services ?? t.available_for_new;
          // If neither field is present, include the tariff (don't silently drop everything)
          if (available === undefined) return true;
          // eslint-disable-next-line eqeqeq
          return available == 1;
        })
        .map((t) => this.toInternetPlan(t, type));
    } catch (error: unknown) {
      logger.error({ err: error }, `[Splynx Tariffs] Error fetching ${type} tariffs`);
      if (axios.isAxiosError(error) && error.response) {
        logger.error({ status: error.response.status, data: error.response.data }, '[Splynx Tariffs] Response details');
      }
      return [];
    }
  }

  private async fetchCustomerServices(
    customerId: number,
    endpoint: 'internet-services' | 'voice-services'
  ): Promise<CustomerInternetService[]> {
    try {
      const response = await this.client.get(
        `/admin/customers/customer/${customerId}/${endpoint}`
      );

      if (!response.data) return [];

      const raw: SplynxCustomerService[] = Array.isArray(response.data)
        ? response.data
        : response.data.data ?? [];

      return raw;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) return [];
      logger.error({ err: error }, `[Splynx Tariffs] Error fetching ${endpoint} for customer ${customerId}`);
      if (axios.isAxiosError(error) && error.response) {
        logger.error({ status: error.response.status, data: error.response.data }, '[Splynx Tariffs] Response details');
      }
      return [];
    }
  }

  private toInternetPlan(tariff: SplynxTariff, type: TariffType): InternetPlan {
    return {
      id: tariff.id,
      name: tariff.title,
      description: tariff.description ?? null,
      price: parseFloat(String(tariff.price)) || 0,
      // Splynx stores speeds in kbps — normalise to Mbps for display
      downloadSpeed: tariff.speed_download != null ? Math.round(tariff.speed_download / 1000) : null,
      uploadSpeed: tariff.speed_upload != null ? Math.round(tariff.speed_upload / 1000) : null,
      type,
      // eslint-disable-next-line eqeqeq
      available: (tariff.available_for_services ?? tariff.available_for_new) == 1,
    };
  }

}

export const splynxTariffsService = new SplynxTariffsService();
