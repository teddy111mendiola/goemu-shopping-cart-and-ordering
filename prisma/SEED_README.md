# Database Seed Script

This seed script populates your database with a comprehensive product catalog including NBN, Mobile, CloudTalk (VoIP), and IT Services products.

## What Gets Seeded

### 📡 NBN Products (5 products)
- **NBN 25/5 Basic** - $59/month - Light browsing and streaming
- **NBN 50/20 Standard** - $79/month - Small families, HD streaming
- **NBN 100/40 Premium** - $99/month - 4K streaming, gaming (Popular)
- **NBN 250/100 Business** - $149/month - Power users, businesses
- **NBN 1000/50 Ultrafast** - $199/month - Gigabit speeds (Premium)

### 📱 Mobile Products (4 products)
- **Mobile 10GB Plan** - $19/month - Light users
- **Mobile 20GB Plan** - $29/month - Regular users (Popular)
- **Mobile 40GB Plan** - $45/month - Heavy users
- **Mobile Unlimited Plan** - $69/month - Maximum usage (Premium)

### ☎️ CloudTalk Products (3 products)
- **CloudTalk Basic** - $49/month - 1 user VoIP system
- **CloudTalk Business** - $199/month - 5 users, advanced features (Popular)
- **CloudTalk Enterprise** - $499/month - Unlimited users (Premium)

### 💻 IT Services Products (5 products)
- **IT Support - Basic** - $149/month - 2 hours support
- **IT Support - Professional** - $399/month - 5 hours support (Popular)
- **IT Support - Enterprise** - $999/month - 15 hours, 24/7 support (Premium)
- **Website Hosting - Basic** - $29/month - 10GB hosting
- **Website Hosting - Business** - $79/month - 50GB hosting (Popular)

**Total:** 17 products

## Prerequisites

```bash
# Install dependencies
npm install

# Ensure database is running
docker ps | grep goemu-postgres
# or start it
.\scripts\db-start.bat
```

## Running the Seed

### Option 1: Using npm script (Recommended)

```bash
npm run db:seed
```

### Option 2: Using Prisma CLI directly

```bash
npx prisma db seed
```

### Option 3: Direct execution

```bash
npx ts-node prisma/seed.ts
```

## Expected Output

```
🌱 Starting database seed...

🗑️  Clearing existing products...
✅ Products cleared

📡 Seeding NBN products...
  ✅ Created: NBN 25/5 Basic
  ✅ Created: NBN 50/20 Standard
  ✅ Created: NBN 100/40 Premium
  ✅ Created: NBN 250/100 Business
  ✅ Created: NBN 1000/50 Ultrafast
✅ 5 NBN products seeded

📱 Seeding Mobile products...
  ✅ Created: Mobile 10GB Plan
  ✅ Created: Mobile 20GB Plan
  ✅ Created: Mobile 40GB Plan
  ✅ Created: Mobile Unlimited Plan
✅ 4 Mobile products seeded

☎️  Seeding CloudTalk products...
  ✅ Created: CloudTalk Basic
  ✅ Created: CloudTalk Business
  ✅ Created: CloudTalk Enterprise
✅ 3 CloudTalk products seeded

💻 Seeding IT Services products...
  ✅ Created: IT Support - Basic
  ✅ Created: IT Support - Professional
  ✅ Created: IT Support - Enterprise
  ✅ Created: Website Hosting - Basic
  ✅ Created: Website Hosting - Business
✅ 5 IT Services products seeded

📊 Seed Summary:
  📡 NBN Products: 5
  📱 Mobile Products: 4
  ☎️  CloudTalk Products: 3
  💻 IT Services Products: 5
  ✅ Total Products: 17

🎉 Database seeded successfully!
```

## Verifying the Seed

### Using Prisma Studio

```bash
npx prisma studio
```

Open http://localhost:5555 and check the Product table.

### Using SQL Query

```bash
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "SELECT id, name, price, \"splynxTariffId\", \"supplierPlanId\" FROM \"Product\";"
```

### Using Prisma Client

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const products = await prisma.product.findMany({
  select: {
    name: true,
    price: true,
    productType: true,
    splynxTariffId: true,
    supplierPlanId: true
  },
  orderBy: { price: 'asc' }
});

console.log(products);
```

## Important Notes

### ⚠️ Data Clearing
The seed script **clears existing products** before seeding. If you want to keep existing products, comment out this line in `seed.ts`:

```typescript
// await prisma.product.deleteMany({});
```

### Customizing Products

Edit `prisma/seed.ts` to:
- Add more products
- Modify prices
- Update Splynx tariff IDs
- Change supplier plan IDs
- Update metadata

### External System Mappings

Each product includes:
- `splynxTariffId` - Maps to Splynx billing tariff
- `supplierPlanId` - Maps to supplier's plan identifier (Leaptel, Optus, etc.)

Update these IDs to match your actual Splynx tariffs and supplier plans.

## Splynx Tariff ID Reference

| Tariff ID | Tariff Name | Product | Price |
|-----------|-------------|---------|-------|
| 3 | NBN Basic | NBN 25/5 | $59 |
| 4 | NBN Standard | NBN 50/20 | $79 |
| 5 | Link Lite | NBN 100/40 | $99 |
| 6 | NBN Business | NBN 250/100 | $149 |
| 7 | NBN Ultrafast | NBN 1000/50 | $199 |
| 10 | Mobile 10GB | Mobile 10GB | $19 |
| 11 | Mobile 20GB | Mobile 20GB | $29 |
| 12 | Mobile 40GB | Mobile 40GB | $45 |
| 13 | Mobile Unlimited | Mobile Unlimited | $69 |
| 15 | CloudTalk Basic | CloudTalk Basic | $49 |
| 16 | CloudTalk Business | CloudTalk Business | $199 |
| 17 | CloudTalk Enterprise | CloudTalk Enterprise | $499 |
| 20 | IT Support Basic | IT Support Basic | $149 |
| 21 | IT Support Pro | IT Support Pro | $399 |
| 22 | IT Support Enterprise | IT Support Enterprise | $999 |
| 25 | Hosting Basic | Hosting Basic | $29 |
| 26 | Hosting Business | Hosting Business | $79 |

## Supplier Plan ID Reference

### Leaptel NBN Plans
- `leaptel_nbn_25_5`
- `leaptel_nbn_50_20`
- `leaptel_nbn_100_40`
- `leaptel_nbn_250_100`
- `leaptel_nbn_1000_50`

### Optus Mobile Plans
- `optus_10gb_plan`
- `optus_20gb_plan`
- `optus_40gb_plan`
- `optus_unlimited_plan`

### Thirdlane CloudTalk Plans
- `thirdlane_basic_1user`
- `thirdlane_business_5users`
- `thirdlane_enterprise_unlimited`

### IT Services Plans
- `it_support_basic`
- `it_support_professional`
- `it_support_enterprise`
- `hosting_basic`
- `hosting_business`

## Troubleshooting

### Error: "ts-node: command not found"

```bash
npm install
```

### Error: "Can't reach database server"

```bash
# Start database
.\scripts\db-start.bat

# Verify it's running
docker ps | grep goemu-postgres
```

### Error: "Unique constraint failed"

The seed script clears products first, but if you get this error:

```bash
# Reset database
npx prisma migrate reset --force

# Run seed again
npm run db:seed
```

### Seed runs but products don't show up

```bash
# Check if products were created
docker exec goemu-postgres psql -U postgres -d goemu_shopping -c "SELECT COUNT(*) FROM \"Product\";"

# If count is 0, check for errors in seed output
```

## Re-seeding

To re-run the seed (will clear and re-add all products):

```bash
npm run db:seed
```

## Next Steps

After seeding:
1. ✅ Verify products in Prisma Studio
2. Build product catalog API endpoints
3. Create product browsing UI
4. Implement shopping cart functionality
5. Connect to Splynx and supplier APIs

---

**Happy seeding! 🌱**
