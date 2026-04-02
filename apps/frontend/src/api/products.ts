/**
 * Products API Client
 *
 * Fetches Splynx tariff plans from the backend.
 * Products endpoints are public — no auth required, but credentials included for consistency.
 */

import type { Product, ProductsResponse } from '../types/products';

const BASE = '/api/products';

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data as T;
}

export async function getNBNPlansApi(): Promise<Product[]> {
  const res = await fetch(`${BASE}/nbn/plans`, { credentials: 'include' });
  const data = await handleResponse<ProductsResponse>(res);
  return data.data;
}

export async function getMobilePlansApi(): Promise<Product[]> {
  const res = await fetch(`${BASE}/mobile/plans`, { credentials: 'include' });
  const data = await handleResponse<ProductsResponse>(res);
  return data.data;
}

export async function getCloudTalkPlansApi(): Promise<Product[]> {
  const res = await fetch(`${BASE}/cloudtalk/plans`, { credentials: 'include' });
  const data = await handleResponse<ProductsResponse>(res);
  return data.data;
}

export async function getITServicesApi(): Promise<Product[]> {
  const res = await fetch(`${BASE}/it-services`, { credentials: 'include' });
  const data = await handleResponse<ProductsResponse>(res);
  return data.data;
}
