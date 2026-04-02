// Matches the InternetPlan shape returned by the backend's Splynx tariffs service
export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  downloadSpeed: number | null;
  uploadSpeed: number | null;
  type: 'internet' | 'voice' | 'custom';
  available: boolean;
}

export interface ProductsResponse {
  success: boolean;
  data: Product[];
  count: number;
}
