/**
 * Orders API Client
 *
 * Endpoints for listing, filtering, and cancelling orders.
 * Uses /api proxy in dev (Vite proxies to localhost:3002).
 */

import type {
  OrderFilters,
  OrdersListResponse,
  CancelOrderResponse,
  OrderDetailResponse,
} from '../types/orders';

const BASE = '/api/orders';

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

// ─── Orders API ──────────────────────────────────────────────────────────────

export async function getOrdersApi(filters?: OrderFilters): Promise<OrdersListResponse> {
  const params = new URLSearchParams();
  if (filters?.status)      params.set('status', filters.status);
  if (filters?.productType) params.set('productType', filters.productType);
  if (filters?.page)        params.set('page', String(filters.page));
  if (filters?.pageSize)    params.set('pageSize', String(filters.pageSize));

  const qs = params.toString();
  const res = await fetch(`${BASE}${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    credentials: 'include',
  });
  return handleResponse<OrdersListResponse>(res);
}

export async function getOrderApi(id: string): Promise<OrderDetailResponse> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'GET',
    credentials: 'include',
  });
  return handleResponse<OrderDetailResponse>(res);
}

export async function cancelOrderApi(id: string): Promise<CancelOrderResponse> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  return handleResponse<CancelOrderResponse>(res);
}

// ─── Create Order ─────────────────────────────────────────────────────────────

export interface CreateOrderItem {
  name: string;
  description?: string;
  price: number;
  quantity: number;
  metadata?: Record<string, string>;
}

export interface CreateOrderRequest {
  productType: string;
  items: CreateOrderItem[];
  metadata?: Record<string, unknown>;
  notes?: string;
}

export interface CreateOrderResponse {
  success: boolean;
  message: string;
  order: {
    id: string;
    orderNumber: string;
    total: number;
  };
}

export async function createOrderApi(data: CreateOrderRequest): Promise<CreateOrderResponse> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(data),
  });
  return handleResponse<CreateOrderResponse>(res);
}
