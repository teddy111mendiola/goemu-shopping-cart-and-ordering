/**
 * NBN API Client
 *
 * Address search and service qualification via the Leaptel wholesale API (proxied through backend).
 * These endpoints are public — no auth required to check availability.
 */

import type {
  NBNAddressSearchRequest,
  NBNAddressSearchResponse,
  NBNQualifyResponse,
} from '@shared/shared-types';

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Request failed');
  }
  return data as T;
}

export async function searchAddressesApi(
  request: NBNAddressSearchRequest,
): Promise<NBNAddressSearchResponse> {
  const res = await fetch('/api/nbn/address-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(request),
  });
  return handleResponse<NBNAddressSearchResponse>(res);
}

export async function qualifyServiceApi(locationId: string): Promise<NBNQualifyResponse> {
  const res = await fetch('/api/nbn/qualify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ locationId }),
  });
  return handleResponse<NBNQualifyResponse>(res);
}
