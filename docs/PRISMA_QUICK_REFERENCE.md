# Prisma Quick Reference - GoEmu

**Quick commands and snippets for daily development**

---

## Quick Start Commands

```bash
# Start database
scripts\db-start.bat              # Windows
./scripts/db-start.sh             # Unix/Mac

# Stop database
scripts\db-stop.bat               # Windows
./scripts/db-stop.sh              # Unix/Mac

# Reset database (DESTRUCTIVE!)
scripts\db-reset.bat              # Windows
./scripts/db-reset.sh             # Unix/Mac

# Generate Prisma Client (after schema changes)
npx prisma generate

# Create migration
npx prisma migrate dev --name your_migration_name

# Apply migrations to production
npx prisma migrate deploy

# Open Prisma Studio (GUI)
npx prisma studio

# Validate schema
npx prisma validate

# Format schema
npx prisma format

# View migration status
npx prisma migrate status

# Pull schema from database (sync)
npx prisma db pull

# Push schema to database (dev only)
npx prisma db push
```

---

## Common Queries Cheat Sheet

### Create Operations

```typescript
// Create user with nested customer
const user = await prisma.user.create({
  data: {
    email: 'user@example.com',
    passwordHash: hashedPassword,
    firstName: 'John',
    lastName: 'Doe',
    role: 'CUSTOMER',
    customer: {
      create: {
        companyName: 'Example Corp',
        phone: '+61400000000'
      }
    }
  },
  include: { customer: true }
});

// Create order with items
const order = await prisma.order.create({
  data: {
    orderNumber: 'ORD-001',
    customerId: customer.id,
    productType: 'NBN',
    status: 'SUBMITTED',
    subtotal: 99.00,
    total: 99.00,
    items: {
      create: [
        { name: 'NBN 100/20', quantity: 1, price: 99.00 }
      ]
    }
  },
  include: { items: true }
});
```

### Find Operations

```typescript
// Find unique by ID
const user = await prisma.user.findUnique({
  where: { id: userId }
});

// Find unique by email
const user = await prisma.user.findUnique({
  where: { email: 'user@example.com' }
});

// Find many with conditions
const orders = await prisma.order.findMany({
  where: {
    status: 'SUBMITTED',
    productType: 'NBN'
  },
  include: { customer: true, items: true },
  orderBy: { createdAt: 'desc' },
  take: 10
});

// Find first matching
const order = await prisma.order.findFirst({
  where: { orderNumber: 'ORD-001' }
});

// Find with OR conditions
const users = await prisma.user.findMany({
  where: {
    OR: [
      { role: 'ADMIN' },
      { role: 'SUPPORT' }
    ]
  }
});

// Find with nested conditions
const customers = await prisma.customer.findMany({
  where: {
    orders: {
      some: {
        status: 'COMPLETE'
      }
    }
  }
});
```

### Update Operations

```typescript
// Update single record
const updated = await prisma.order.update({
  where: { id: orderId },
  data: { status: 'QUALIFIED' }
});

// Update with nested create
const order = await prisma.order.update({
  where: { id: orderId },
  data: {
    status: 'QUALIFIED',
    statusHistory: {
      create: {
        fromStatus: 'SUBMITTED',
        toStatus: 'QUALIFIED',
        notes: 'Qualified successfully'
      }
    }
  }
});

// Update many
const result = await prisma.service.updateMany({
  where: { status: 'PENDING' },
  data: { status: 'CANCELLED' }
});

// Upsert (update or create)
const service = await prisma.service.upsert({
  where: { id: serviceId },
  update: { status: 'ACTIVE' },
  create: {
    customerId: customerId,
    productType: 'NBN',
    name: 'NBN Service',
    status: 'ACTIVE',
    monthlyPrice: 99.00
  }
});
```

### Delete Operations

```typescript
// Delete single
await prisma.customer.delete({
  where: { id: customerId }
});

// Delete many
await prisma.session.deleteMany({
  where: {
    expiresAt: {
      lt: new Date()
    }
  }
});

// Soft delete (preferred)
await prisma.service.update({
  where: { id: serviceId },
  data: {
    status: 'CANCELLED',
    cancelledAt: new Date()
  }
});
```

### Advanced Queries

```typescript
// Aggregations
const stats = await prisma.order.aggregate({
  where: { status: 'COMPLETE' },
  _sum: { total: true },
  _avg: { total: true },
  _count: { id: true }
});

// Group by
const ordersByStatus = await prisma.order.groupBy({
  by: ['status'],
  _count: { id: true },
  _sum: { total: true }
});

// Count
const count = await prisma.customer.count({
  where: { state: 'NSW' }
});

// Pagination
const page = 1;
const pageSize = 20;
const orders = await prisma.order.findMany({
  skip: (page - 1) * pageSize,
  take: pageSize,
  orderBy: { createdAt: 'desc' }
});
```

### Transactions

```typescript
// Sequential transaction
const result = await prisma.$transaction(async (tx) => {
  const order = await tx.order.create({ data: orderData });
  const payment = await tx.payment.create({
    data: { ...paymentData, orderId: order.id }
  });
  await tx.orderStatusHistory.create({
    data: {
      orderId: order.id,
      toStatus: 'SUBMITTED',
      changedBy: userId
    }
  });
  return { order, payment };
});

// Batch transaction
await prisma.$transaction([
  prisma.order.update({ where: { id: '1' }, data: { status: 'COMPLETE' } }),
  prisma.service.create({ data: serviceData }),
  prisma.payment.update({ where: { id: '1' }, data: { status: 'SUCCESS' } })
]);
```

---

## Filter Operators

```typescript
// Equals
{ status: 'ACTIVE' }

// Not equals
{ status: { not: 'CANCELLED' } }

// In array
{ status: { in: ['ACTIVE', 'SUSPENDED'] } }

// Not in array
{ status: { notIn: ['CANCELLED', 'FAILED'] } }

// Less than / Greater than
{ createdAt: { lt: new Date() } }
{ createdAt: { lte: new Date() } }
{ createdAt: { gt: yesterday } }
{ createdAt: { gte: yesterday } }

// Contains (case-sensitive)
{ email: { contains: '@example.com' } }

// Starts with / Ends with
{ email: { startsWith: 'admin' } }
{ email: { endsWith: '@example.com' } }

// Case-insensitive search
{ email: { contains: 'ADMIN', mode: 'insensitive' } }

// AND conditions (default)
{
  status: 'ACTIVE',
  productType: 'NBN'
}

// OR conditions
{
  OR: [
    { status: 'ACTIVE' },
    { status: 'SUSPENDED' }
  ]
}

// NOT conditions
{
  NOT: {
    status: 'CANCELLED'
  }
}

// Nested relation filters
{
  orders: {
    some: { status: 'COMPLETE' }  // At least one
  }
}

{
  orders: {
    every: { status: 'COMPLETE' }  // All must match
  }
}

{
  orders: {
    none: { status: 'FAILED' }  // None match
  }
}
```

---

## Select & Include

```typescript
// Select specific fields only
const users = await prisma.user.findMany({
  select: {
    id: true,
    email: true,
    firstName: true,
    lastName: true
  }
});

// Include relations
const customer = await prisma.customer.findUnique({
  where: { id: customerId },
  include: {
    user: true,
    orders: true,
    services: true
  }
});

// Include with nested select
const customer = await prisma.customer.findUnique({
  where: { id: customerId },
  include: {
    user: {
      select: {
        email: true,
        firstName: true
      }
    },
    orders: {
      where: { status: 'ACTIVE' },
      include: { items: true }
    }
  }
});
```

---

## Order By

```typescript
// Single field ascending
orderBy: { createdAt: 'asc' }

// Single field descending
orderBy: { createdAt: 'desc' }

// Multiple fields
orderBy: [
  { status: 'asc' },
  { createdAt: 'desc' }
]

// Relation field
orderBy: {
  customer: {
    companyName: 'asc'
  }
}
```

---

## JSON Fields

```typescript
// Create with JSON
const service = await prisma.service.create({
  data: {
    customerId: id,
    productType: 'NBN',
    name: 'NBN Service',
    status: 'ACTIVE',
    monthlyPrice: 99.00,
    metadata: {
      locationId: 'LOC123',
      technology: 'FTTP',
      speed: '100/20',
      staticIP: true
    }
  }
});

// Query JSON field (PostgreSQL)
const services = await prisma.service.findMany({
  where: {
    metadata: {
      path: ['technology'],
      equals: 'FTTP'
    }
  }
});

// Type-safe JSON access
interface ServiceMetadata {
  locationId: string;
  technology: string;
  speed: string;
  staticIP?: boolean;
}

const service = await prisma.service.findUnique({
  where: { id: serviceId }
});

const metadata = service.metadata as ServiceMetadata;
console.log(metadata.technology);
```

---

## Error Handling

```typescript
import { Prisma } from '@prisma/client';

try {
  await prisma.user.create({ data: userData });
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation
    if (error.code === 'P2002') {
      console.log('Email already exists');
    }
    // Foreign key constraint
    if (error.code === 'P2003') {
      console.log('Related record not found');
    }
    // Record not found
    if (error.code === 'P2025') {
      console.log('Record to update not found');
    }
  }
  throw error;
}
```

### Common Error Codes

- `P2000` - Value too long for column
- `P2001` - Record not found
- `P2002` - Unique constraint failed
- `P2003` - Foreign key constraint failed
- `P2025` - Record to delete not found

---

## Middleware & Logging

```typescript
// Enable query logging
const prisma = new PrismaClient({
  log: [
    { emit: 'event', level: 'query' },
    { emit: 'stdout', level: 'error' },
    { emit: 'stdout', level: 'warn' }
  ],
});

prisma.$on('query', (e) => {
  console.log('Query: ' + e.query);
  console.log('Duration: ' + e.duration + 'ms');
});

// Middleware example (auto-update timestamps)
prisma.$use(async (params, next) => {
  if (params.action === 'update') {
    params.args.data.updatedAt = new Date();
  }
  return next(params);
});
```

---

## Environment Variables

```env
# Required
DATABASE_URL="postgresql://user:password@localhost:5432/database?schema=public"

# Optional connection pool settings
DATABASE_URL="postgresql://user:password@localhost:5432/database?schema=public&connection_limit=10&pool_timeout=10"

# Shadow database for migrations (dev)
SHADOW_DATABASE_URL="postgresql://user:password@localhost:5432/shadow_db"
```

---

## Testing Utilities

```typescript
// Test helper for cleanup
export async function cleanupDatabase() {
  const tables = ['Payment', 'OrderItem', 'OrderStatusHistory', 'Order',
                  'Service', 'NBNQualification', 'Session', 'Customer', 'User'];

  for (const table of tables) {
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${table}" CASCADE;`);
  }
}

// Test factory
export async function createTestUser(overrides = {}) {
  return prisma.user.create({
    data: {
      email: `test-${Date.now()}@example.com`,
      passwordHash: 'hashed_password',
      firstName: 'Test',
      lastName: 'User',
      role: 'CUSTOMER',
      ...overrides
    }
  });
}
```

---

## Performance Tips

1. **Use `select` to limit fields returned**
2. **Paginate with `take` and `skip`**
3. **Add indexes in schema for frequently queried fields**
4. **Use `findFirst()` instead of `findMany()[0]`**
5. **Avoid deep nesting in `include`**
6. **Use transactions for multi-step operations**
7. **Enable connection pooling**
8. **Use `count` instead of `findMany().length`**

---

## Schema Modification Workflow

```bash
# 1. Modify prisma/schema.prisma
# 2. Format schema
npx prisma format

# 3. Create migration
npx prisma migrate dev --name descriptive_name

# 4. Generate client
npx prisma generate

# 5. Update TypeScript types
# Restart TS server in IDE

# 6. Test changes locally

# 7. Apply to staging
DATABASE_URL="staging_url" npx prisma migrate deploy

# 8. Apply to production
DATABASE_URL="production_url" npx prisma migrate deploy
```

---

## Useful Links

- **Prisma Docs**: https://www.prisma.io/docs
- **Prisma Schema Reference**: https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference
- **Prisma Client API**: https://www.prisma.io/docs/reference/api-reference/prisma-client-reference
- **Migration Reference**: https://www.prisma.io/docs/reference/api-reference/command-reference#migrate

---

**Pro Tip:** Keep this file bookmarked for quick access during development!
