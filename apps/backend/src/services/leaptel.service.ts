/**
 * Leaptel Wholesale API Service
 * Handles NBN service qualification, ordering, and activation through Leaptel API
 */

import { env } from '../config/env.js';
import { writeLog } from '@shared/shared-utils';
import type {
  NBNAddressSearchRequest,
  NBNAddressSearchResponse,
  NBNQualifyRequest,
  NBNQualifyResponse,
  NBNOrderRequest,
  NBNOrderResponse,
  NBNActivateRequest,
  NBNActivateResponse,
  NBNAddress,
  NBNServiceAvailability,
  NBNSpeedTier,
} from '@shared/shared-types';

/**
 * Get Leaptel API base URL from environment
 * Falls back to default if not configured
 */
function getLeaptelApiBase(): string {
  return env.leaptelApiBase || 'https://api.wholesaler.leaptel.com.au/api/v1/wholesaler';
}

/**
 * Create Basic Auth header for Leaptel API
 */
function getLeaptelAuthHeader(): string {
  if (!env.leaptelUser || !env.leaptelPass) {
    throw new Error('Leaptel API credentials not configured. Please set LEAPTEL_USER and LEAPTEL_PASS in .env');
  }

  const credentials = Buffer.from(`${env.leaptelUser}:${env.leaptelPass}`).toString('base64');
  return `Basic ${credentials}`;
}

/**
 * Make authenticated request to Leaptel API
 */
async function leaptelApiRequest<T>(
  endpoint: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  body?: unknown
): Promise<T> {
  const url = `${getLeaptelApiBase()}${endpoint}`;

  writeLog(`Leaptel API Request: ${method} ${url}`);

  const headers: Record<string, string> = {
    'Authorization': getLeaptelAuthHeader(),
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  const options: RequestInit = {
    method,
    headers,
  };

  if (body && (method === 'POST' || method === 'PUT')) {
    options.body = JSON.stringify(body);
  }

  try {
    writeLog(`Request URL: ${url}`);
    writeLog(`Request Headers: ${JSON.stringify(headers)}`);
    if (body) {
      writeLog(`Request Body: ${JSON.stringify(body)}`);
    }

    const response = await fetch(url, options);

    // Log response status
    writeLog(`Leaptel API Response: ${response.status} ${response.statusText}`);

    // Parse response body (even on errors, as Leaptel may return data with 400 status)
    const responseText = await response.text();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any; // JSON.parse returns any; external API shape is unknown at compile time

    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      // If JSON parsing fails and response is not OK, throw error
      if (!response.ok) {
        writeLog(`Leaptel API Error: ${responseText}`);
        throw new Error(`Leaptel API request failed: ${response.status} ${response.statusText} - ${responseText}`);
      }
      throw parseError;
    }

    // For service-qualifications endpoint, check if any provider succeeded
    // Leaptel returns 400 when some providers fail, but may still have valid data
    if (!response.ok && response.status === 400) {
      // Check if we have any successful provider results
      const hasValidData = data.addresses && (
        (data.nbn_result?.response_code === 200 && data.addresses.nbn?.length > 0) ||
        (data.opt_result?.response_code === 200 && data.addresses.opt?.length > 0) ||
        (data.ltn_result?.response_code === 200 && data.addresses.ltn?.length > 0) ||
        (data.asn_result?.response_code === 200 && data.addresses.asn?.length > 0) ||
        (data.red_result?.response_code === 200 && data.addresses.red?.length > 0) ||
        (data.ftr_result?.response_code === 200 && data.addresses.ftr?.length > 0) ||
        (data.nbnee_result?.response_code === 200 && data.addresses.nbnee?.length > 0)
      );

      if (hasValidData) {
        writeLog(`Leaptel API returned 400 but has valid data from successful providers`);
        return data as T;
      }
    }

    // Handle other non-OK responses
    if (!response.ok) {
      writeLog(`Leaptel API Error: ${responseText}`);
      throw new Error(`Leaptel API request failed: ${response.status} ${response.statusText} - ${responseText}`);
    }

    return data as T;
  } catch (error) {
    writeLog(`Leaptel API Request Error: ${error}`);
    throw error;
  }
}

// ==========================================
// NBN Address Search
// ==========================================

/**
 * Search for NBN-serviceable addresses
 * @param request - Structured address search parameters
 * @returns List of matching addresses
 */
export const searchAddresses = async (
  request: NBNAddressSearchRequest
): Promise<NBNAddressSearchResponse> => {
  const addressString = [
    request.unit,
    request.level,
    request.streetNumber,
    request.streetName,
    request.suburb,
    request.state,
    request.postcode,
  ].filter(Boolean).join(' ');

  writeLog(`Searching NBN addresses for: ${addressString}`);

  try {
    // Build request body with snake_case parameters (API convention)
    // street_number must always be present — Leaptel returns 400 if the field is absent
    const requestBody: Record<string, string> = {
      street_number: request.streetNumber || '',
      street_name: request.streetName,
      suburb: request.suburb,
      state: request.state,
      postcode: request.postcode,
    };

    // Add optional fields if provided
    if (request.unit) requestBody.unit = request.unit;
    if (request.level) requestBody.level = request.level;

    writeLog(`Request Body (snake_case): ${JSON.stringify(requestBody)}`);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await leaptelApiRequest<any>(
      '/service-qualifications',
      'POST',
      requestBody
    );

    writeLog(`API Response: ${JSON.stringify(response)}`);

    // Transform Leaptel API response to our standard format
    // The response has structure: { addresses: { nbn: [], opt: [], ltn: [], ... } }
    const allAddresses: NBNAddress[] = [];

    if (response.addresses) {
      // Combine addresses from all providers
      const providers = ['nbn', 'opt', 'ltn', 'asn', 'red', 'ftr', 'nbnee'];

      for (const provider of providers) {
        const providerAddresses = response.addresses[provider] || [];

        for (const addr of providerAddresses) {
          allAddresses.push({
            id: addr.location_id || addr.locationId || addr.id || `${provider}-${Date.now()}`,
            address: addr.formatted_address || addr.formattedAddress || addr.address ||
                    `${addr.street_number || ''} ${addr.street_name || ''} ${addr.suburb || ''} ${addr.state || ''} ${addr.postcode || ''}`.trim(),
            serviceClass: addr.service_class || addr.serviceClass,
            techType: addr.tech_type || addr.techType || addr.technology || provider.toUpperCase(),
            latitude: addr.latitude || addr.lat,
            longitude: addr.longitude || addr.lng || addr.lon,
          });
        }
      }
    }

    writeLog(`Found ${allAddresses.length} addresses`);

    return {
      results: allAddresses,
      count: allAddresses.length,
    };
  } catch (error) {
    writeLog(`Error searching addresses: ${error}`);
    throw new Error(`Failed to search NBN addresses: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// ==========================================
// NBN Service Qualification
// ==========================================

/**
 * Check NBN service availability at an address
 * @param request - Qualification request with location ID
 * @returns Service availability details
 */
export const qualifyService = async (
  request: NBNQualifyRequest
): Promise<NBNQualifyResponse> => {
  writeLog(`Qualifying NBN service for location: ${request.locationId}`);

  try {
    // Build request body with snake_case parameter (API convention)
    const requestBody = {
      location_id: request.locationId,
    };

    writeLog(`Request Body (snake_case): ${JSON.stringify(requestBody)}`);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await leaptelApiRequest<any>(
      '/service-qualifications',
      'POST',
      requestBody
    );

    writeLog(`API Response: ${JSON.stringify(response)}`);

    // Extract NBN address data (same structure as searchAddresses)
    const nbnAddresses = response.addresses?.nbn || [];

    if (nbnAddresses.length === 0) {
      throw new Error('No NBN qualification data found for this location');
    }

    const nbnData = nbnAddresses[0];

    // Parse speed tiers from speed_tiers_array
    const speedTiers: NBNSpeedTier[] = [];
    const speedTiersArray = nbnData.speed_tiers_array || {};

    // Extract standard speed tier names
    const standardTiers = ['Home Fast', 'Home Superfast', 'Home Ultrafast', 'Home Hyperfast'];

    for (const tierName of standardTiers) {
      if (speedTiersArray[tierName]) {
        const tierData = speedTiersArray[tierName];
        // Use default or NFAS/NHAS speeds
        const speeds = tierData.default || tierData.NFAS || tierData.NHAS || {};

        if (speeds.max_download_speed && speeds.max_upload_speed) {
          speedTiers.push({
            tier: tierName,
            downloadSpeed: speeds.max_download_speed,
            uploadSpeed: speeds.max_upload_speed,
            available: !tierData.exclude_ntd, // Available unless explicitly excluded
          });
        }
      }
    }

    // Transform to our standard format
    const serviceAvailability: NBNServiceAvailability = {
      available: nbnData.servicable === true || nbnData.serviceability_status === 'Serviceable',
      locationId: request.locationId,
      address: nbnData.formattedAddress || nbnData.formatted_address || nbnData.display_address || '',
      serviceClass: String(nbnData.service_class || ''),
      techType: nbnData.access_technology || nbnData.service_type || '',
      speedTiers,
      reasonCode: nbnData.serviceability_status === 'Serviceable' ? undefined : nbnData.code?.toString(),
      reasonDescription: nbnData.service_class_description || nbnData.serviceability_status || '',
    };

    return {
      serviceAvailability,
    };
  } catch (error) {
    writeLog(`Error qualifying service: ${error}`);
    throw new Error(`Failed to qualify NBN service: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// ==========================================
// NBN Service Order
// ==========================================

/**
 * Place an NBN service order
 * @param request - Order details
 * @returns Order confirmation
 */
export const placeOrder = async (
  request: NBNOrderRequest
): Promise<NBNOrderResponse> => {
  writeLog(`Placing NBN order for customer: ${request.customerId} at location: ${request.locationId}`);

  try {
    // TODO: Update endpoint path and body structure based on actual Leaptel API documentation
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await leaptelApiRequest<any>(
      '/nbn/orders',
      'POST',
      {
        customer_id: request.customerId,
        location_id: request.locationId,
        product_id: request.productId,
        speed_tier: request.speedTier,
        installation_date: request.installationDate,
        modem_required: request.modemRequired,
        contact: {
          name: request.contactName,
          phone: request.contactPhone,
          email: request.contactEmail,
        },
      }
    );

    // Transform Leaptel API response to our standard format
    const orderResponse: NBNOrderResponse = {
      orderId: response.orderId || response.order_id || response.id,
      status: response.status || 'pending',
      orderDate: response.orderDate || response.order_date || response.created_at || new Date().toISOString(),
      customerId: request.customerId,
      locationId: request.locationId,
      serviceId: response.serviceId || response.service_id,
      expectedActivationDate: response.expectedActivationDate || response.expected_activation_date || response.activation_date,
      message: response.message || response.description,
    };

    return orderResponse;
  } catch (error) {
    writeLog(`Error placing order: ${error}`);
    throw new Error(`Failed to place NBN order: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

// ==========================================
// NBN Service Activation
// ==========================================

/**
 * Activate an NBN service for a customer
 * @param request - Activation details
 * @returns Activation result
 */
export const activateService = async (
  request: NBNActivateRequest
): Promise<NBNActivateResponse> => {
  writeLog(`Activating NBN service for order: ${request.orderId}, service: ${request.serviceId}`);

  try {
    // TODO: Update endpoint path and body structure based on actual Leaptel API documentation
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = await leaptelApiRequest<any>(
      `/nbn/services/${request.serviceId}/activate`,
      'POST',
      {
        order_id: request.orderId,
        customer_id: request.customerId,
        activation_date: request.activationDate,
      }
    );

    // Transform Leaptel API response to our standard format
    const activationResponse: NBNActivateResponse = {
      success: response.success !== false && response.activated !== false,
      serviceId: request.serviceId,
      orderId: request.orderId,
      status: response.status || (response.activated ? 'active' : 'pending'),
      activatedAt: response.activatedAt || response.activated_at || response.activation_date,
      message: response.message || response.description,
      serviceDetails: response.serviceDetails || response.service_details ? {
        speedTier: response.serviceDetails?.speedTier || response.service_details?.speed_tier,
        ipAddress: response.serviceDetails?.ipAddress || response.service_details?.ip_address,
        username: response.serviceDetails?.username || response.service_details?.username,
      } : undefined,
    };

    return activationResponse;
  } catch (error) {
    writeLog(`Error activating service: ${error}`);
    throw new Error(`Failed to activate NBN service: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};
