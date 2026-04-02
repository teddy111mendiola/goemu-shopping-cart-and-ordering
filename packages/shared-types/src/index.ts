export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  customerId: string;
  items: CartItem[];
  total: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: Date;
  updatedAt?: Date;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

// ==========================================
// NBN/Leaptel Wholesale API Types
// ==========================================

/**
 * NBN Address Search Request
 */
export interface NBNAddressSearchRequest {
  unit?: string;
  level?: string;
  streetNumber?: string;
  streetName: string;
  suburb: string;
  state: string;
  postcode: string;
}

/**
 * NBN Address Search Result
 */
export interface NBNAddress {
  id: string;
  address: string;
  serviceClass?: string;
  techType?: string;
  latitude?: number;
  longitude?: number;
}

/**
 * NBN Address Search Response
 */
export interface NBNAddressSearchResponse {
  results: NBNAddress[];
  count: number;
}

/**
 * NBN Service Qualification Request
 */
export interface NBNQualifyRequest {
  locationId: string;
}

/**
 * NBN Service Availability Details
 */
export interface NBNServiceAvailability {
  available: boolean;
  locationId: string;
  address: string;
  serviceClass: string;
  techType: string;
  speedTiers: NBNSpeedTier[];
  reasonCode?: string;
  reasonDescription?: string;
}

/**
 * NBN Speed Tier
 */
export interface NBNSpeedTier {
  tier: string;
  downloadSpeed: number;
  uploadSpeed: number;
  available: boolean;
}

/**
 * NBN Service Qualification Response
 */
export interface NBNQualifyResponse {
  serviceAvailability: NBNServiceAvailability;
}

/**
 * NBN Order Request
 */
export interface NBNOrderRequest {
  customerId: string;
  locationId: string;
  productId: string;
  speedTier: string;
  installationDate?: string;
  modemRequired?: boolean;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
}

/**
 * NBN Order Response
 */
export interface NBNOrderResponse {
  orderId: string;
  status: 'pending' | 'processing' | 'scheduled' | 'active' | 'cancelled';
  orderDate: string;
  customerId: string;
  locationId: string;
  serviceId?: string;
  expectedActivationDate?: string;
  message?: string;
}

/**
 * NBN Service Activation Request
 */
export interface NBNActivateRequest {
  orderId: string;
  customerId: string;
  serviceId: string;
  activationDate?: string;
}

/**
 * NBN Service Activation Response
 */
export interface NBNActivateResponse {
  success: boolean;
  serviceId: string;
  orderId: string;
  status: 'active' | 'pending' | 'failed';
  activatedAt?: string;
  message?: string;
  serviceDetails?: {
    speedTier: string;
    ipAddress?: string;
    username?: string;
  };
}
