# Products API - Splynx Integration

## Overview

The Products API now fetches internet services and tariff plans directly from **Splynx** instead of the local database. This ensures real-time availability and pricing from your billing system.

## Architecture

```
Client → GoEmu API → Splynx API → Tariffs Data
```

### What This Provides:

1. **Available Tariffs Catalog** - All internet/voice/custom plans available for purchase
2. **Customer Active Services** - Customer's existing services from Splynx
3. **Real-time Data** - Always up-to-date with Splynx pricing and availability

---

## Endpoints

### 1. Get All Products from Splynx

**GET** `/api/products`

Fetches all available tariffs from Splynx (internet + voice + custom).

**Query Parameters:**
- `type` (optional): Filter by type (`internet`, `voice`, `custom`)
- `minPrice` (optional): Minimum monthly price
- `maxPrice` (optional): Maximum monthly price
- `search` (optional): Search by name or description

**Example:**
```bash
# Get all products
curl http://localhost:3002/api/products

# Get only internet plans
curl http://localhost:3002/api/products?type=internet

# Search for "NBN"
curl http://localhost:3002/api/products?search=NBN

# Filter by price range
curl "http://localhost:3002/api/products?minPrice=50&maxPrice=100"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "NBN 100/40",
      "description": "Fast NBN internet with 100Mbps download",
      "price": 79.99,
      "downloadSpeed": 100,
      "uploadSpeed": 40,
      "dataLimit": "Unlimited",
      "available": true,
      "splynxTariffId": 1,
      "type": "internet"
    }
    // ... more products
  ],
  "count": 15
}
```

---

### 2. Get NBN Internet Plans

**GET** `/api/products/nbn/plans`

Fetches all NBN internet tariffs from Splynx.

**Splynx Endpoint:** `GET /admin/tariffs/internet`

**Example:**
```bash
curl http://localhost:3002/api/products/nbn/plans
```

---

### 3. Get Mobile Plans

**GET** `/api/products/mobile/plans`

Fetches mobile plans from Splynx custom tariffs (filters for "mobile" or "sim").

**Splynx Endpoint:** `GET /admin/tariffs/custom`

---

### 4. Get CloudTalk VoIP Plans

**GET** `/api/products/cloudtalk/plans`

Fetches voice/VoIP tariffs from Splynx.

**Splynx Endpoint:** `GET /admin/tariffs/voice`

---

### 5. Get IT Services

**GET** `/api/products/it-services`

Fetches IT services from Splynx custom tariffs (filters for "IT", "support", "hosting", etc.).

---

### 6. Get Product by ID

**GET** `/api/products/:id`

Fetch a specific tariff by ID from Splynx.

**Query Parameters:**
- `type` (optional): Tariff type (`internet`, `voice`, `custom`) - defaults to `internet`

**Example:**
```bash
curl http://localhost:3002/api/products/1
```

---

### 7. Get Customer's Active Services

**GET** `/api/products/customer/:customerId/services`

Fetches a customer's active internet and voice services from Splynx.

**Splynx Endpoints:**
- `GET /admin/customers/customer/{customerId}/internet-services`
- `GET /admin/customers/customer/{customerId}/voice-services`

**Example:**
```bash
curl http://localhost:3002/api/products/customer/123/services
```

**Response:**
```json
{
  "success": true,
  "data": {
    "internet": [
      {
        "id": 456,
        "customer_id": 123,
        "tariff_id": 1,
        "description": "NBN 100/40 - Business",
        "unit_price": "79.99",
        "status": "active",
        "login": "customer123",
        "ipv4": "203.45.67.89",
        "mac": "00:11:22:33:44:55",
        "additional_attributes": {
          "nbn_loc_id": "LOC000123456789",
          "nbn_technology_type": "FTTP",
          "leaptel_order_id": "ORD-12345"
        }
      }
    ],
    "voice": []
  }
}
```

---

### 8. Get a Single Customer Service

**GET** `/api/products/customer/:customerId/services/:serviceId`

Fetches a specific active service for a customer by service ID.

> **Note:** Splynx has no single-item endpoint — the full list is fetched and filtered in memory.

**Example:**
```bash
curl http://localhost:3002/api/products/customer/123/services/456
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 456,
    "customer_id": 123,
    "tariff_id": 1,
    "description": "NBN 100/40 - Business",
    "unit_price": "79.99",
    "status": "active"
  }
}
```

**Error Responses:**
- `400` — Invalid customer ID or service ID
- `404` — Service not found

---

### 9. Search Products

**GET** `/api/products/search?q=query`

Search products by name or description.

**Example:**
```bash
curl http://localhost:3002/api/products/search?q=unlimited
```

---

### 10. Get Featured Products

**GET** `/api/products/featured?limit=6`

Get featured products (sorted by price, lowest first).

---

## Splynx API Integration

### Authentication

All requests to Splynx use **Basic Auth** with API key and secret:

```typescript
auth: {
  username: env.splynxApiKey,    // From .env
  password: env.splynxApiSecret, // From .env
}
```

### Endpoints Used

| GoEmu Endpoint | Splynx API Endpoint | Purpose |
|----------------|---------------------|---------|
| `GET /api/products/nbn/plans` | `GET /admin/tariffs/internet` | Available internet tariffs |
| `GET /api/products/cloudtalk/plans` | `GET /admin/tariffs/voice` | Available voice tariffs |
| `GET /api/products/mobile/plans` | `GET /admin/tariffs/custom` | Custom tariffs (mobile, IT) |
| `GET /api/products/customer/:id/services` | `GET /admin/customers/customer/:id/internet-services` | Customer's internet services |
| `GET /api/products/customer/:id/services` | `GET /admin/customers/customer/:id/voice-services` | Customer's voice services |

### Tariff Filtering

Only tariffs with `available_for_new = 1` are returned to the shopping cart.

---

## Data Structure

### InternetPlan (Available Tariff)

Returned by tariff catalog endpoints (`/nbn/plans`, `/mobile/plans`, `/cloudtalk/plans`, `/it-services`, `/:id`).

```typescript
{
  id: number;                           // Splynx tariff ID
  name: string;                         // Tariff title
  description: string | null;           // Tariff description
  price: number;                        // Monthly price (parsed float)
  downloadSpeed: number | null;         // Download speed in Mbps
  uploadSpeed: number | null;           // Upload speed in Mbps
  type: 'internet' | 'voice' | 'custom';
  available: boolean;                   // true when available_for_new = 1
}
```

### CustomerInternetService (Active Service)

Raw Splynx response — no field transformation. Returned by `/customer/:id/services` and `/customer/:id/services/:serviceId`.

```typescript
{
  id: number;
  customer_id: number;
  tariff_id: number;
  type: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: string;
  status: string;                       // "active" | "disabled" | "stopped"
  start_date: string;
  end_date: string;
  period: string;
  login?: string;
  mac?: string;
  ipv4?: string;
  ipv6?: string;
  additional_attributes?: {
    nbn_loc_id?: string;
    nbn_technology_type?: string;
    leaptel_order_id?: string;
    leaptel_lvc_id?: string;
    supplier?: string;
    supplier_plan_name?: string;
    [key: string]: any;
  };
}
```

---

## Error Handling

### Graceful Degradation

If Splynx API is unavailable, the API returns empty arrays instead of throwing errors:

```json
{
  "success": true,
  "data": [],
  "count": 0
}
```

### Retry Logic

- Automatic retry up to **3 times** on network errors
- Exponential backoff between retries
- 10-second timeout per request

---

## Testing

### 1. Start Backend Server

```bash
npm run dev:backend
```

### 2. Test via Swagger UI

Open: http://localhost:3002/api-docs

Navigate to **Products** section and test endpoints.

### 3. Test via curl

```bash
# Get all internet plans from Splynx
curl http://localhost:3002/api/products/nbn/plans

# Get customer's active services (replace 123 with real customer ID)
curl http://localhost:3002/api/products/customer/123/services

# Search for NBN plans
curl http://localhost:3002/api/products/search?q=NBN
```

---

## Environment Variables Required

Add to your `.env` file:

```env
# Splynx API Configuration
SPLYNX_API_URL=https://yourdomain.splynx.app/api/2.0
SPLYNX_API_KEY=your_api_key
SPLYNX_API_SECRET=your_api_secret
```

---

## Benefits of Splynx Integration

✅ **Real-time pricing** - Always up-to-date with Splynx
✅ **Single source of truth** - Splynx manages all tariffs
✅ **No data duplication** - No need to sync to local DB
✅ **Customer services** - Can view existing services
✅ **Automatic updates** - Changes in Splynx reflect immediately

---

## Next Steps

1. ✅ **Available Tariffs API** - Complete
2. ✅ **Customer Services API** - Complete
3. 🔜 **Frontend Integration** - Build React shopping cart with these endpoints
4. 🔜 **Caching Layer** - Add Redis caching for performance (optional)
5. 🔜 **Service Activation** - When customer orders, create service in Splynx

---

## Related Documentation

- [Splynx API Documentation](https://splynx.docs.apiary.io/)
- [Authentication API](./AUTH_API.md)
- [ClickUp Tasks](../../docs/CLICKUP_DETAILED_TASKS.md)

---

**Last Updated:** February 19, 2026
**Status:** ✅ Complete - Ready for Frontend Integration
