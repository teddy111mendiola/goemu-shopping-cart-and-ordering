/**
 * Payments API Client
 *
 * Endpoints for creating and managing Stripe payment intents.
 * Requires authentication (session cookie).
 * Uses /api proxy in dev (Vite proxies to localhost:3002).
 */

const BASE = '/api/payments';

// ─── Helpers ────────────────────────────────────────────────────────────────

interface ApiError {
  error: string;
  message: string;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const err = data as ApiError;
    throw new Error(err.message || err.error || 'Request failed');
  }
  return data as T;
}

// ─── Payments API ─────────────────────────────────────────────────────────────

export interface PaymentMethodResponse {
  success: boolean;
  hasMethod: boolean;
  paymentMethodId?: string;
  card?: {
    brand: string;
    last4: string;
    expMonth: number;
    expYear: number;
  };
}

/** GET /api/payments/method — current default card on file (or { hasMethod: false }) */
export async function getPaymentMethodApi(): Promise<PaymentMethodResponse> {
  const res = await fetch(`${BASE}/method`, { credentials: 'include' });
  return handleResponse<PaymentMethodResponse>(res);
}

/** POST /api/payments/method — attach a new card as the default payment method */
export async function setPaymentMethodApi(data: {
  paymentMethodId: string;
}): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${BASE}/method`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<{ success: boolean; message: string }>(res);
}

export interface CreateIntentResponse {
  success: boolean;
  clientSecret: string;
  paymentId: string;
}

/**
 * Create a Stripe PaymentIntent for an existing order.
 * Returns the clientSecret used to confirm the payment on the frontend.
 */
export async function createPaymentIntentApi(data: {
  orderId: string;
}): Promise<CreateIntentResponse> {
  const res = await fetch(`${BASE}/create-intent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<CreateIntentResponse>(res);
}
