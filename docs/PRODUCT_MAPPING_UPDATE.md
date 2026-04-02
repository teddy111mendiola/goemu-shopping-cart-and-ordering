# Product External System Mappings - Update Documentation

**Date:** February 16, 2026
**Author:** GoEmu Development Team

---

## Overview

Updated the `Product` model to include external system mappings for seamless integration with Splynx billing system and supplier APIs (Leaptel, etc.).

## Schema Changes

### New Fields Added to Product Model

```prisma
model Product {
  // ... existing fields ...

  // External System Mappings
  splynxTariffId Int?    // Maps to Splynx tariff ID (e.g., 5 for "link lite")
  supplierPlanId String? // Maps to supplier plan ID (e.g., Leaptel plan ID for NBN 100/40)

  // ... rest of fields ...

  @@index([splynxTariffId])
  @@index([supplierPlanId])
}
```

### Field Descriptions

#### `splynxTariffId` (Int, Optional)
- **Purpose:** Links product to a specific Splynx tariff for billing
- **Example:** `5` for "Link Lite" tariff
- **Usage:** When order is placed, system creates Splynx service with this tariff ID
- **Indexed:** Yes (for fast lookups)

#### `supplierPlanId` (String, Optional)
- **Purpose:** Links product to supplier's plan identifier
- **Example:** `"leaptel_nbn_100_40"` for Leaptel NBN 100/40Mbps plan
- **Usage:** When provisioning order, system uses this ID to place order with supplier API
- **Indexed:** Yes (for fast lookups)

---

## Use Case Example

### NBN Product Mapping

**Product:** NBN Fibre 100/40 Mbps

```typescript
const nbnProduct = {
  name: "NBN 100/40 - Fibre to the Premises",
  description: "100Mbps download / 40Mbps upload - FTTP",
  productType: "NBN",
  price: 99.00,
  active: true,

  // External mappings
  splynxTariffId: 5,                    // Maps to Splynx "Link Lite" tariff
  supplierPlanId: "leaptel_nbn_100_40", // Maps to Leaptel NBN 100/40 plan

  // Additional plan details
  metadata: {
    downloadSpeed: 100,
    uploadSpeed: 40,
    technology: ["FTTP", "FTTC", "HFC"],
    dataAllowance: "Unlimited",
    staticIPAvailable: true,
    features: ["24/7 Support", "No Lock-in Contract"]
  }
};
```

### Order Flow with Mappings

```typescript
// 1. Customer selects product
const product = await prisma.product.findUnique({
  where: { id: selectedProductId }
});

// 2. Create order in GoEmu
const order = await prisma.order.create({
  data: {
    customerId: customer.id,
    productType: product.productType,
    // ... other order details
  }
});

// 3. Qualify address with supplier (if NBN)
if (product.productType === 'NBN') {
  const qualification = await leaptelApi.qualifyAddress({
    address: customer.address,
    planId: product.supplierPlanId // Use supplier plan ID
  });
}

// 4. Create Splynx service with tariff
const splynxService = await splynxApi.createService({
  customerId: customer.splynxId,
  tariffId: product.splynxTariffId, // Use Splynx tariff ID
  // ... other service details
});

// 5. Place order with supplier
const providerOrder = await leaptelApi.placeOrder({
  customerId: customer.leaptelId,
  planId: product.supplierPlanId, // Use supplier plan ID
  locationId: qualification.locationId
});

// 6. Link external IDs back to order
await prisma.order.update({
  where: { id: order.id },
  data: {
    splynxServiceId: splynxService.id,
    providerOrderId: providerOrder.orderId
  }
});
```

---

## Database Migration

### To Apply These Changes

1. **Ensure database is running:**
   ```bash
   scripts\db-start.bat
   ```

2. **Create and apply migration:**
   ```bash
   npx prisma migrate dev --name add_product_external_mappings
   ```

3. **Verify migration:**
   ```bash
   npx prisma studio
   ```

### Migration SQL (Auto-generated)

The migration will execute:

```sql
-- AlterTable
ALTER TABLE "Product"
ADD COLUMN "splynxTariffId" INTEGER,
ADD COLUMN "supplierPlanId" TEXT;

-- CreateIndex
CREATE INDEX "Product_splynxTariffId_idx" ON "Product"("splynxTariffId");

-- CreateIndex
CREATE INDEX "Product_supplierPlanId_idx" ON "Product"("supplierPlanId");
```

---

## Example Product Data

### Seed Script for Products

```typescript
// prisma/seed.ts

const products = [
  // NBN Products - Leaptel
  {
    name: "NBN 25/5 Basic",
    description: "25Mbps download / 5Mbps upload",
    productType: "NBN",
    price: 59.00,
    splynxTariffId: 3,
    supplierPlanId: "leaptel_nbn_25_5",
    active: true,
    metadata: {
      downloadSpeed: 25,
      uploadSpeed: 5,
      technology: ["FTTP", "FTTC", "FTTN", "HFC"],
      dataAllowance: "Unlimited"
    }
  },
  {
    name: "NBN 50/20 Standard",
    description: "50Mbps download / 20Mbps upload",
    productType: "NBN",
    price: 79.00,
    splynxTariffId: 4,
    supplierPlanId: "leaptel_nbn_50_20",
    active: true,
    metadata: {
      downloadSpeed: 50,
      uploadSpeed: 20,
      technology: ["FTTP", "FTTC", "HFC"],
      dataAllowance: "Unlimited"
    }
  },
  {
    name: "NBN 100/40 Premium",
    description: "100Mbps download / 40Mbps upload",
    productType: "NBN",
    price: 99.00,
    splynxTariffId: 5, // Link Lite tariff
    supplierPlanId: "leaptel_nbn_100_40",
    active: true,
    metadata: {
      downloadSpeed: 100,
      uploadSpeed: 40,
      technology: ["FTTP", "FTTC", "HFC"],
      dataAllowance: "Unlimited",
      staticIPAvailable: true
    }
  },
  {
    name: "NBN 250/100 Business",
    description: "250Mbps download / 100Mbps upload",
    productType: "NBN",
    price: 149.00,
    splynxTariffId: 6,
    supplierPlanId: "leaptel_nbn_250_100",
    active: true,
    metadata: {
      downloadSpeed: 250,
      uploadSpeed: 100,
      technology: ["FTTP"],
      dataAllowance: "Unlimited",
      staticIPAvailable: true,
      businessGrade: true
    }
  },

  // Mobile Products
  {
    name: "Mobile 20GB Plan",
    description: "20GB data, unlimited calls & SMS",
    productType: "MOBILE",
    price: 29.00,
    splynxTariffId: 10,
    supplierPlanId: "optus_20gb_plan",
    active: true,
    metadata: {
      dataAllowance: "20GB",
      callsUnlimited: true,
      smsUnlimited: true,
      network: "Optus"
    }
  },

  // CloudTalk Products
  {
    name: "CloudTalk Basic",
    description: "Basic VoIP service - 1 user",
    productType: "CLOUDTALK",
    price: 49.00,
    splynxTariffId: 15,
    supplierPlanId: "thirdlane_basic_1user",
    active: true,
    metadata: {
      users: 1,
      callRecording: true,
      ivr: false,
      callQueues: false
    }
  },
  {
    name: "CloudTalk Business",
    description: "Business VoIP service - 5 users",
    productType: "CLOUDTALK",
    price: 199.00,
    splynxTariffId: 16,
    supplierPlanId: "thirdlane_business_5users",
    active: true,
    metadata: {
      users: 5,
      callRecording: true,
      ivr: true,
      callQueues: true,
      analytics: true
    }
  }
];

// Seed database
async function main() {
  console.log('Seeding products...');

  for (const product of products) {
    await prisma.product.upsert({
      where: {
        name: product.name // Assuming name is unique
      },
      update: product,
      create: product
    });
  }

  console.log('Products seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## API Integration Examples

### Leaptel NBN Order

```typescript
// services/leaptel.service.ts

interface LeaptelOrderRequest {
  planId: string;
  locationId: string;
  customerId: string;
  contactDetails: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
}

async function placeLeaptelOrder(order: Order, product: Product) {
  const qualification = await prisma.nbnQualification.findFirst({
    where: { customerId: order.customerId },
    orderBy: { createdAt: 'desc' }
  });

  const customer = await prisma.customer.findUnique({
    where: { id: order.customerId },
    include: { user: true }
  });

  const leaptelOrder = await leaptelApi.placeOrder({
    planId: product.supplierPlanId, // Uses supplier plan ID mapping
    locationId: qualification.locationId,
    customerId: customer.leaptelCustomerId || await createLeaptelCustomer(customer),
    contactDetails: {
      firstName: customer.user.firstName,
      lastName: customer.user.lastName,
      email: customer.user.email,
      phone: customer.phone
    }
  });

  return leaptelOrder;
}
```

### Splynx Service Creation

```typescript
// services/splynx.service.ts

interface SplynxServiceRequest {
  customerId: number;
  tariffId: number;
  description: string;
  startDate?: string;
}

async function createSplynxService(order: Order, product: Product) {
  const customer = await prisma.customer.findUnique({
    where: { id: order.customerId }
  });

  const splynxService = await splynxApi.createService({
    customerId: customer.splynxId, // Splynx customer ID
    tariffId: product.splynxTariffId, // Uses Splynx tariff ID mapping
    description: `${product.name} - Order ${order.orderNumber}`,
    startDate: new Date().toISOString()
  });

  // Update order with Splynx service ID
  await prisma.order.update({
    where: { id: order.id },
    data: { splynxServiceId: splynxService.id }
  });

  return splynxService;
}
```

---

## Testing

### Unit Tests

```typescript
// tests/product-mapping.test.ts

describe('Product External Mappings', () => {
  it('should create product with external mappings', async () => {
    const product = await prisma.product.create({
      data: {
        name: 'Test NBN Plan',
        productType: 'NBN',
        price: 99.00,
        splynxTariffId: 5,
        supplierPlanId: 'test_plan_id',
        active: true
      }
    });

    expect(product.splynxTariffId).toBe(5);
    expect(product.supplierPlanId).toBe('test_plan_id');
  });

  it('should find product by Splynx tariff ID', async () => {
    const products = await prisma.product.findMany({
      where: { splynxTariffId: 5 }
    });

    expect(products.length).toBeGreaterThan(0);
  });

  it('should find product by supplier plan ID', async () => {
    const product = await prisma.product.findFirst({
      where: { supplierPlanId: 'leaptel_nbn_100_40' }
    });

    expect(product).toBeDefined();
    expect(product.productType).toBe('NBN');
  });
});
```

---

## Benefits

### 1. Decoupled System Integration
- Products maintain clear mappings to external systems
- No hardcoded IDs in business logic
- Easy to update mappings without code changes

### 2. Multi-Supplier Support
- Can map different products to different suppliers
- Switch suppliers without affecting product catalog
- Support multiple suppliers for same product type

### 3. Simplified Order Processing
- Automatic lookup of external system IDs
- Reduced API integration complexity
- Consistent order flow across products

### 4. Audit Trail
- Track which Splynx tariffs are used
- Monitor supplier plan usage
- Analyze product performance by external mappings

### 5. Data Integrity
- Indexed fields for fast lookups
- Optional fields (can add mappings incrementally)
- Type-safe access via Prisma Client

---

## Migration Checklist

- [ ] Review schema changes
- [ ] Ensure database is running
- [ ] Create migration: `npx prisma migrate dev --name add_product_external_mappings`
- [ ] Verify migration in Prisma Studio
- [ ] Update product seed data with mappings
- [ ] Test product creation with new fields
- [ ] Update API integration code to use mappings
- [ ] Document Splynx tariff ID → Product mappings
- [ ] Document supplier plan ID → Product mappings
- [ ] Test order flow with mapped products
- [ ] Update API documentation (Swagger)

---

## Splynx Tariff Reference

**Note:** Update this table with your actual Splynx tariff IDs

| Tariff ID | Tariff Name | Product Type | Monthly Price | Description |
|-----------|-------------|--------------|---------------|-------------|
| 3 | Link Basic | NBN | $59.00 | NBN 25/5 plan |
| 4 | Link Standard | NBN | $79.00 | NBN 50/20 plan |
| 5 | Link Lite | NBN | $99.00 | NBN 100/40 plan |
| 6 | Link Premium | NBN | $149.00 | NBN 250/100 plan |
| 10 | Mobile 20GB | Mobile | $29.00 | 20GB mobile plan |
| 15 | CloudTalk Basic | CloudTalk | $49.00 | 1 user VoIP |
| 16 | CloudTalk Business | CloudTalk | $199.00 | 5 user VoIP |

---

## Supplier Plan Reference

**Note:** Update this table with your actual supplier plan IDs

### Leaptel NBN Plans

| Plan ID | Plan Name | Speed | Monthly Price |
|---------|-----------|-------|---------------|
| leaptel_nbn_25_5 | NBN Basic | 25/5 | $59.00 |
| leaptel_nbn_50_20 | NBN Standard | 50/20 | $79.00 |
| leaptel_nbn_100_40 | NBN Premium | 100/40 | $99.00 |
| leaptel_nbn_250_100 | NBN Business | 250/100 | $149.00 |

### Optus Mobile Plans

| Plan ID | Plan Name | Data | Monthly Price |
|---------|-----------|------|---------------|
| optus_20gb_plan | Optus 20GB | 20GB | $29.00 |
| optus_40gb_plan | Optus 40GB | 40GB | $49.00 |

### Thirdlane CloudTalk Plans

| Plan ID | Plan Name | Users | Monthly Price |
|---------|-----------|-------|---------------|
| thirdlane_basic_1user | Basic VoIP | 1 | $49.00 |
| thirdlane_business_5users | Business VoIP | 5 | $199.00 |

---

## Support

For questions about this update, contact the development team or refer to:
- [DATABASE_COMPREHENSIVE_GUIDE.md](./DATABASE_COMPREHENSIVE_GUIDE.md)
- [PRISMA_QUICK_REFERENCE.md](./PRISMA_QUICK_REFERENCE.md)

---

**Next Steps:**
1. Run migration to update database schema
2. Populate products with Splynx tariff IDs and supplier plan IDs
3. Update order processing logic to use new mappings
4. Test complete order flow from product selection to service activation
