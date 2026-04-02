/**
 * Profile API Client
 *
 * Endpoints for reading and updating the authenticated customer's profile.
 * Uses /api proxy in dev (Vite proxies to localhost:3002).
 */

const BASE = '/api/profile';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ProfileCustomer {
  id: string | number;
  login: string;
  name: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  zipCode: string;
}

export interface ProfileResponse {
  success: true;
  customer: ProfileCustomer;
}

export interface ProfileUpdateRequest {
  name?: string;
  email?: string;
  phone?: string;
  street?: string;
  city?: string;
  zipCode?: string;
}

interface ApiError {
  error: string;
  message: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const err = data as ApiError;
    throw new Error(err.message || err.error || 'Request failed');
  }
  return data as T;
}

// ─── Profile API ─────────────────────────────────────────────────────────────

export async function getProfileApi(): Promise<ProfileResponse> {
  const res = await fetch(BASE, {
    method: 'GET',
    credentials: 'include',
  });
  return handleResponse<ProfileResponse>(res);
}

export async function updateProfileApi(data: ProfileUpdateRequest): Promise<ProfileResponse> {
  const res = await fetch(BASE, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  });
  return handleResponse<ProfileResponse>(res);
}
