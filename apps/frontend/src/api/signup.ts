/**
 * Signup API Client
 *
 * Endpoints for the new-customer onboarding wizard.
 * No credentials needed — these are public endpoints.
 *
 * The paymentMethodId comes from stripe.createPaymentMethod() on the frontend.
 * Stripe Customer creation happens server-side only after all validation passes.
 */

import type { CartItem } from '../types/cart';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface SignupPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  suburb?: string;
  state?: string;
  postcode?: string;
  password: string;
  paymentMethodId: string;
  cartItems: CartItem[];
}

export interface SignupResponse {
  success: boolean;
  message: string;
  orderNumber: string;
  login: string;
}

interface ApiError {
  error: string;
  message: string;
}

// ─── Helper ──────────────────────────────────────────────────────────────────

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const err = data as ApiError;
    throw new Error(err.message || err.error || 'Request failed');
  }
  return data as T;
}

// ─── API ─────────────────────────────────────────────────────────────────────

/**
 * Check whether an email address is available (not already registered in Splynx).
 * Called on blur of the email field in the signup wizard.
 */
export async function checkEmailApi(email: string): Promise<{ available: boolean }> {
  const res = await fetch(`/api/signup/check-email?email=${encodeURIComponent(email)}`);
  return handleResponse<{ available: boolean }>(res);
}

/** POST /api/signup — full new-customer onboarding */
export async function signupApi(data: SignupPayload): Promise<SignupResponse> {
  const res = await fetch('/api/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<SignupResponse>(res);
}
