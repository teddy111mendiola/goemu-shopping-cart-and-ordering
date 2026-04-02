export type ProductType = 'NBN' | 'MOBILE' | 'CLOUDTALK' | 'IT_SERVICES';

export interface CartItem {
  id: string;
  type: ProductType;
  name: string;
  /** Monthly price in AUD */
  price: number;
  quantity: number;
  metadata?: Record<string, string>;
}
