/**
 * Order-related TypeScript interfaces for the frontend.
 * Mirrors the Prisma schema OrderStatus enum and order model shapes
 * returned by GET /api/orders and GET /api/orders/:id.
 */

export type OrderStatus =
  | 'SUBMITTED'
  | 'QUALIFYING'
  | 'QUALIFIED'
  | 'QUALIFICATION_FAILED'
  | 'APPOINTMENT_REQUIRED'
  | 'APPOINTMENT_SCHEDULED'
  | 'TECH_VISIT_COMPLETE'
  | 'PENDING_ACTIVATION'
  | 'PROVISIONING'
  | 'ACTIVATED'
  | 'COMPLETE'
  | 'CANCELLED'
  | 'FAILED'
  | 'EXCEPTION';

export type ProductType = 'NBN' | 'MOBILE' | 'CLOUDTALK' | 'IT_SERVICES';

export interface OrderItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  productType: ProductType;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  total: number;
  items: OrderItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrdersListResponse {
  success: boolean;
  data: Order[];
  count: number;
  total: number;
  page: number;
  pageSize: number;
}

export interface CancelOrderResponse {
  success: boolean;
  message: string;
  order: Order;
}

export interface OrderFilters {
  status?: OrderStatus;
  productType?: ProductType;
  page?: number;
  pageSize?: number;
}

export interface OrderDetailResponse {
  success: boolean;
  order: Order;
  allowedTransitions: OrderStatus[];
}
