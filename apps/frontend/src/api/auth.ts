/**
 * Auth API Client
 *
 * All auth endpoints use httpOnly session cookies — no tokens handled client-side.
 * Uses /api proxy in dev (Vite proxies to localhost:3002).
 */

const BASE = '/api/auth';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface AuthCustomer {
  id: string | number;
  login: string;
  email: string;
  name: string;
  phone?: string;
  street?: string;
  city?: string;
  zipCode?: string;
}

export interface LoginResponse {
  success: true;
  message: string;
  customer: AuthCustomer;
}

export interface MeResponse {
  success: true;
  customer: AuthCustomer;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string;
  suburb: string;
  state: string;
  postcode: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterResponse {
  success: true;
  message: string;
}

export interface LogoutResponse {
  success: true;
  message: string;
}

export interface ApiError {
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

// ─── Auth API ────────────────────────────────────────────────────────────────

export async function loginApi(login: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
    credentials: 'include',
  });
  return handleResponse<LoginResponse>(res);
}

export async function getMeApi(): Promise<MeResponse> {
  const res = await fetch(`${BASE}/me`, {
    method: 'GET',
    credentials: 'include',
  });
  return handleResponse<MeResponse>(res);
}

export async function registerApi(data: RegisterRequest): Promise<RegisterResponse> {
  const res = await fetch(`${BASE}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  });
  return handleResponse<RegisterResponse>(res);
}

export async function logoutApi(): Promise<LogoutResponse> {
  const res = await fetch(`${BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  return handleResponse<LogoutResponse>(res);
}
