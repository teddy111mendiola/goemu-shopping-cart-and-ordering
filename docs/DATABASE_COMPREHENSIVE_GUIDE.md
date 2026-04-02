# GoEmu Database - Comprehensive Documentation & QA Guide

**Last Updated:** February 16, 2026
**Version:** 1.1.0
**Author:** GoEmu Development Team

---

## Table of Contents

1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Database Architecture](#database-architecture)
4. [Setup Instructions](#setup-instructions)
5. [Database Management Scripts](#database-management-scripts)
6. [PowerShell Usage Guide](#powershell-usage-guide)
7. [Prisma Usage Guide](#prisma-usage-guide)
8. [Schema Reference](#schema-reference)
9. [Data Flow & Relationships](#data-flow--relationships)
10. [QA & Testing Guide](#qa--testing-guide)
11. [Troubleshooting](#troubleshooting)
12. [Best Practices](#best-practices)

---

## Overview

GoEmu uses **Prisma ORM** with **PostgreSQL** as its primary database solution. This document provides comprehensive guidance on database setup, management, schema design, and quality assurance procedures.

### Key Features

- **Type-safe database access** via Prisma Client
- **Comprehensive schema** covering users, orders, services, payments, and NBN qualifications
- **Multi-product support** (NBN, Mobile, CloudTalk, IT Services)
- **Role-based access control** (Customer, Admin, Support)
- **Order lifecycle management** with status tracking
- **Cross-platform database management scripts**

---

## Technology Stack

| Component | Version | Purpose |
|-----------|---------|---------|
| Prisma ORM | 5.22.0 | Database toolkit and ORM |
| @prisma/client | 5.22.0 | Type-safe database client |
| PostgreSQL | 13+ | Primary database |
| Docker | Latest | Database containerization |

---

## Database Architecture

### Entity Relationship Overview

```
User (1) ──┬──> (1) Customer
           │
           └──> (*) Session

Customer (1) ──┬──> (*) Order
               ├──> (*) Service
               └──> (*) NBNQualification

Order (1) ──┬──> (*) OrderItem
            ├──> (*) OrderStatusHistory
            └──> (*) Payment

Service (1) ──> External Providers (Leaptel, Splynx, Thirdlane)
```

### Core Domain Models

1. **User Management**: User, Session
2. **Customer Data**: Customer
3. **Order Management**: Order, OrderItem, OrderStatusHistory
4. **Service Management**: Service
5. **Payment Processing**: Payment
6. **NBN Operations**: NBNQualification
7. **Product Catalog**: Product

---

## Setup Instructions

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker Desktop (for local PostgreSQL)
- Git

### Initial Setup

#### Step 1: Install Dependencies

```bash
npm install
```

This installs:
- `@prisma/client` - Runtime database client
- `prisma` - CLI tools for migrations and schema management

#### Step 2: Configure Environment

Create `.env` file in project root:

```env
# Database
DATABASE_URL="postgresql://goemu_user:goemu_password@localhost:5432/goemu_db?schema=public"

# Application
NODE_ENV=development
PORT=3000

# JWT
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here

# Stripe (if using)
STRIPE_SECRET_KEY=your-stripe-secret
STRIPE_PUBLISHABLE_KEY=your-stripe-publishable

# Splynx Integration
SPLYNX_API_URL=https://your-splynx-instance.com
SPLYNX_API_KEY=your-api-key

# Leaptel API
LEAPTEL_API_URL=https://api.leaptel.com.au
LEAPTEL_API_KEY=your-api-key
```

#### Step 3: Start Database

**Windows (Command Prompt):**
```cmd
scripts\db-start.bat
```

**Windows (PowerShell):**
```powershell
.\scripts\db-start.bat
```

Or use direct Docker commands in PowerShell:
```powershell
# Start existing container
docker start goemu-postgres

# Or create new container if doesn't exist
docker run --name goemu-postgres `
    -e POSTGRES_PASSWORD=goemu_dev_password `
    -e POSTGRES_USER=postgres `
    -e POSTGRES_DB=goemu_shopping `
    -p 5432:5432 `
    -d postgres:15-alpine
```

**Unix/Mac:**
```bash
chmod +x scripts/*.sh
./scripts/db-start.sh
```

#### Step 4: Run Migrations

```bash
npx prisma migrate dev --name init
```

#### Step 5: Generate Prisma Client

```bash
npx prisma generate
```

#### Step 6: Verify Setup

```bash
npx prisma studio
```

This opens Prisma Studio (GUI) at `http://localhost:5555` for database inspection.

---

## Database Management Scripts

Located in `scripts/` directory, these utilities help manage your database lifecycle.

### Available Scripts

#### 1. `db-start` - Start Database Container

**Purpose:** Starts a PostgreSQL container with proper configuration

**Windows (Command Prompt):**
```cmd
scripts\db-start.bat
```

**Windows (PowerShell):**
```powershell
.\scripts\db-start.bat
```

**Unix/Mac:**
```bash
./scripts/db-start.sh
```

**What it does:**
- Creates a Docker volume for data persistence
- Starts PostgreSQL 13 container
- Configures database credentials
- Maps port 5432
- Waits for database to be ready
- Verifies connection

**Expected Output:**
```
Starting PostgreSQL container...
Container started successfully!
Waiting for database to be ready...
Database is ready!
Database URL: postgresql://goemu_user:goemu_password@localhost:5432/goemu_db
```

#### 2. `db-stop` - Stop Database Container

**Purpose:** Gracefully stops the database container (preserves data)

**Windows (Command Prompt):**
```cmd
scripts\db-stop.bat
```

**Windows (PowerShell):**
```powershell
.\scripts\db-stop.bat
# Or use Docker directly:
docker stop goemu-postgres
```

**Unix/Mac:**
```bash
./scripts/db-stop.sh
```

**What it does:**
- Stops the PostgreSQL container
- Preserves all data in volume
- Container can be restarted without data loss

#### 3. `db-reset` - Reset Database

**Purpose:** Complete database reset for development

**Windows (Command Prompt):**
```cmd
scripts\db-reset.bat
```

**Windows (PowerShell):**
```powershell
.\scripts\db-reset.bat
# Or use Docker directly:
docker stop goemu-postgres
docker rm goemu-postgres
docker volume rm goemu-orders_postgres_dev_data
```

**Unix/Mac:**
```bash
./scripts/db-reset.sh
```

**WARNING:** This is DESTRUCTIVE and will delete all data!

**What it does:**
- Stops and removes database container
- Deletes the data volume
- Removes all data permanently
- Useful for clean slate during development

**Use cases:**
- Starting fresh with new schema
- Clearing test data
- Resolving migration conflicts

---

## PowerShell Usage Guide

For Windows users who prefer PowerShell over Command Prompt, here's a comprehensive guide to managing the database using PowerShell.

### Quick Commands

#### Check Docker Status
```powershell
# Check Docker version
docker --version

# List all containers
docker ps -a

# List running containers only
docker ps
```

#### Database Operations
```powershell
# Start database
.\scripts\db-start.bat

# Stop database
docker stop goemu-postgres

# Restart database
docker restart goemu-postgres

# View logs
docker logs goemu-postgres

# Follow logs in real-time
docker logs -f goemu-postgres
```

#### Database Information
```powershell
# Get container details
docker inspect goemu-postgres

# Check container stats (CPU, Memory)
docker stats goemu-postgres --no-stream

# List volumes
docker volume ls | Select-String "goemu"
```

### Advanced PowerShell Script

Create a file `scripts/db-manage.ps1` for advanced operations:

```powershell
# Database Management Script for PowerShell
param(
    [Parameter(Mandatory=$false)]
    [ValidateSet("start", "stop", "restart", "status", "logs", "reset")]
    [string]$Action = "status"
)

$CONTAINER_NAME = "goemu-postgres"
$POSTGRES_PASSWORD = "goemu_dev_password"
$POSTGRES_USER = "postgres"
$POSTGRES_DB = "goemu_shopping"
$POSTGRES_PORT = 5432
$POSTGRES_VERSION = "15-alpine"

function Start-Database {
    Write-Host "`n=== Starting PostgreSQL Database ===" -ForegroundColor Cyan

    $existing = docker ps -a --filter "name=$CONTAINER_NAME" --format "{{.Names}}"

    if ($existing -eq $CONTAINER_NAME) {
        $running = docker ps --filter "name=$CONTAINER_NAME" --format "{{.Names}}"

        if ($running -eq $CONTAINER_NAME) {
            Write-Host "[SUCCESS] Database already running!" -ForegroundColor Green
        } else {
            Write-Host "[INFO] Starting existing container..." -ForegroundColor Yellow
            docker start $CONTAINER_NAME
            Write-Host "[SUCCESS] Database started!" -ForegroundColor Green
        }
    } else {
        Write-Host "[INFO] Creating new container..." -ForegroundColor Yellow
        docker run --name $CONTAINER_NAME `
            -e POSTGRES_PASSWORD=$POSTGRES_PASSWORD `
            -e POSTGRES_USER=$POSTGRES_USER `
            -e POSTGRES_DB=$POSTGRES_DB `
            -p ${POSTGRES_PORT}:5432 `
            -d postgres:$POSTGRES_VERSION

        Write-Host "[SUCCESS] Database created and started!" -ForegroundColor Green
        Write-Host "[INFO] Waiting for database to be ready..." -ForegroundColor Yellow
        Start-Sleep -Seconds 3
    }

    Write-Host "`nConnection String:" -ForegroundColor Cyan
    Write-Host "postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:$POSTGRES_PORT/$POSTGRES_DB" -ForegroundColor White
}

function Stop-Database {
    Write-Host "`n=== Stopping PostgreSQL Database ===" -ForegroundColor Cyan
    docker stop $CONTAINER_NAME
    Write-Host "[SUCCESS] Database stopped!" -ForegroundColor Green
}

function Restart-Database {
    Write-Host "`n=== Restarting PostgreSQL Database ===" -ForegroundColor Cyan
    docker restart $CONTAINER_NAME
    Write-Host "[SUCCESS] Database restarted!" -ForegroundColor Green
}

function Get-DatabaseStatus {
    Write-Host "`n=== Database Status ===" -ForegroundColor Cyan
    $status = docker ps --filter "name=$CONTAINER_NAME" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

    if ($status) {
        Write-Host $status
        Write-Host "`n[SUCCESS] Database is running!" -ForegroundColor Green
    } else {
        Write-Host "[WARNING] Database is not running" -ForegroundColor Yellow
        Write-Host "Run: .\scripts\db-manage.ps1 -Action start" -ForegroundColor White
    }
}

function Show-DatabaseLogs {
    Write-Host "`n=== Database Logs (last 20 lines) ===" -ForegroundColor Cyan
    docker logs --tail 20 $CONTAINER_NAME
}

function Reset-Database {
    Write-Host "`n=== RESETTING DATABASE ===" -ForegroundColor Red
    Write-Host "WARNING: This will delete ALL data!" -ForegroundColor Red
    $confirm = Read-Host "Type 'yes' to confirm"

    if ($confirm -eq "yes") {
        Write-Host "[INFO] Stopping container..." -ForegroundColor Yellow
        docker stop $CONTAINER_NAME 2>$null

        Write-Host "[INFO] Removing container..." -ForegroundColor Yellow
        docker rm $CONTAINER_NAME 2>$null

        Write-Host "[INFO] Removing volume..." -ForegroundColor Yellow
        docker volume rm goemu-orders_postgres_dev_data 2>$null

        Write-Host "[SUCCESS] Database reset complete!" -ForegroundColor Green
        Write-Host "Run 'start' action to create fresh database" -ForegroundColor White
    } else {
        Write-Host "[CANCELLED] Reset cancelled" -ForegroundColor Yellow
    }
}

# Execute action
switch ($Action) {
    "start" { Start-Database }
    "stop" { Stop-Database }
    "restart" { Restart-Database }
    "status" { Get-DatabaseStatus }
    "logs" { Show-DatabaseLogs }
    "reset" { Reset-Database }
}

Write-Host ""
```

### Using the PowerShell Script

```powershell
# Start database
.\scripts\db-manage.ps1 -Action start

# Stop database
.\scripts\db-manage.ps1 -Action stop

# Restart database
.\scripts\db-manage.ps1 -Action restart

# Check status
.\scripts\db-manage.ps1 -Action status

# View logs
.\scripts\db-manage.ps1 -Action logs

# Reset database (with confirmation)
.\scripts\db-manage.ps1 -Action reset
```

### PowerShell Aliases (Optional)

Add these to your PowerShell profile (`$PROFILE`):

```powershell
# Database management aliases
function dbstart { .\scripts\db-manage.ps1 -Action start }
function dbstop { .\scripts\db-manage.ps1 -Action stop }
function dbrestart { .\scripts\db-manage.ps1 -Action restart }
function dbstatus { .\scripts\db-manage.ps1 -Action status }
function dblogs { .\scripts\db-manage.ps1 -Action logs }

# Then you can simply type:
# dbstart, dbstop, dbrestart, dbstatus, dblogs
```

### Troubleshooting in PowerShell

#### Check if Docker is running
```powershell
docker info
```

#### Check if port 5432 is in use
```powershell
Get-NetTCPConnection -LocalPort 5432 -ErrorAction SilentlyContinue
```

#### Kill process using port 5432
```powershell
$process = Get-NetTCPConnection -LocalPort 5432 -ErrorAction SilentlyContinue
if ($process) {
    Stop-Process -Id $process.OwningProcess -Force
}
```

#### Remove all stopped containers
```powershell
docker container prune -f
```

#### Remove unused volumes
```powershell
docker volume prune -f
```

---

## Prisma Usage Guide

### Basic Operations

#### Initialize Prisma Client

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// In production, use singleton pattern
const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

#### Create Records

```typescript
// Create user with customer
const user = await prisma.user.create({
  data: {
    email: 'john@example.com',
    passwordHash: await hashPassword('password123'),
    firstName: 'John',
    lastName: 'Doe',
    role: 'CUSTOMER',
    customer: {
      create: {
        companyName: 'Example Corp',
        abn: '12345678901',
        phone: '+61412345678',
        street: '123 Example St',
        suburb: 'Sydney',
        state: 'NSW',
        postcode: '2000'
      }
    }
  },
  include: {
    customer: true
  }
});
```

#### Query Records

```typescript
// Find user by email
const user = await prisma.user.findUnique({
  where: { email: 'john@example.com' },
  include: {
    customer: {
      include: {
        orders: true,
        services: true
      }
    }
  }
});

// Find all active orders
const activeOrders = await prisma.order.findMany({
  where: {
    status: {
      in: ['SUBMITTED', 'QUALIFYING', 'QUALIFIED']
    }
  },
  include: {
    customer: true,
    items: true,
    statusHistory: true
  },
  orderBy: {
    createdAt: 'desc'
  }
});
```

#### Update Records

```typescript
// Update order status
const order = await prisma.order.update({
  where: { id: orderId },
  data: {
    status: 'QUALIFIED',
    statusHistory: {
      create: {
        fromStatus: 'QUALIFYING',
        toStatus: 'QUALIFIED',
        notes: 'Address qualified for NBN FTTP',
        changedBy: userId
      }
    }
  }
});
```

#### Delete Records

```typescript
// Soft delete (recommended)
const service = await prisma.service.update({
  where: { id: serviceId },
  data: {
    status: 'CANCELLED',
    cancelledAt: new Date()
  }
});

// Hard delete (use with caution)
await prisma.customer.delete({
  where: { id: customerId }
});
```

#### Transactions

```typescript
// Create order with items and payment
const result = await prisma.$transaction(async (tx) => {
  // Create order
  const order = await tx.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      customerId,
      productType: 'NBN',
      status: 'SUBMITTED',
      subtotal: 99.00,
      tax: 9.90,
      total: 108.90
    }
  });

  // Create order items
  await tx.orderItem.create({
    data: {
      orderId: order.id,
      name: 'NBN 100/20 Plan',
      quantity: 1,
      price: 99.00
    }
  });

  // Create payment
  await tx.payment.create({
    data: {
      orderId: order.id,
      amount: 108.90,
      status: 'PENDING',
      gateway: 'stripe'
    }
  });

  return order;
});
```

### Advanced Queries

#### Aggregations

```typescript
// Get total revenue
const revenue = await prisma.payment.aggregate({
  where: {
    status: 'SUCCESS'
  },
  _sum: {
    amount: true
  }
});

// Count orders by status
const orderStats = await prisma.order.groupBy({
  by: ['status'],
  _count: {
    id: true
  }
});
```

#### Raw SQL (when needed)

```typescript
// Execute raw SQL
const result = await prisma.$queryRaw`
  SELECT
    product_type,
    COUNT(*) as order_count,
    SUM(total) as total_revenue
  FROM "Order"
  WHERE status = 'COMPLETE'
  GROUP BY product_type
`;
```

---

## Schema Reference

### Enums

#### UserRole
- `CUSTOMER` - End customer
- `ADMIN` - System administrator
- `SUPPORT` - Support staff

#### OrderStatus
- `SUBMITTED` - Initial order submission
- `QUALIFYING` - Address qualification in progress
- `QUALIFIED` - Address qualified successfully
- `QUALIFICATION_FAILED` - Address qualification failed
- `APPOINTMENT_REQUIRED` - Technician visit required
- `SCHEDULED` - Installation scheduled
- `PENDING_ACTIVATION` - Awaiting provider activation
- `ACTIVATING` - Activation in progress
- `ACTIVATED` - Service activated
- `COMPLETE` - Order completed
- `CANCELLED` - Order cancelled
- `FAILED` - Order failed

#### ProductType
- `NBN` - NBN Internet service
- `MOBILE` - Mobile phone service
- `CLOUDTALK` - CloudTalk VoIP service
- `IT_SERVICES` - IT support services

#### ServiceStatus
- `ACTIVE` - Service is active
- `SUSPENDED` - Service temporarily suspended
- `CANCELLED` - Service cancelled
- `PENDING` - Service pending activation

#### PaymentStatus
- `PENDING` - Payment initiated
- `PROCESSING` - Payment processing
- `SUCCESS` - Payment successful
- `FAILED` - Payment failed
- `REFUNDED` - Payment refunded

### Core Models

#### User
Represents system users (customers, admins, support)

**Key Fields:**
- `id` (String, CUID) - Primary key
- `email` (String, Unique) - User email
- `passwordHash` (String) - Hashed password
- `firstName` (String) - First name
- `lastName` (String) - Last name
- `role` (UserRole) - User role

**Relationships:**
- One-to-one with Customer
- One-to-many with Session

**Indexes:**
- `email` - Fast email lookup

#### Customer
Business/customer information

**Key Fields:**
- `id` (String, CUID) - Primary key
- `userId` (String, Unique) - Links to User
- `companyName` (String?) - Company name
- `abn` (String?) - Australian Business Number
- `splynxId` (Int?, Unique) - Splynx customer ID
- `stripeCustomerId` (String?, Unique) - Stripe customer ID

**Relationships:**
- Belongs to User
- Has many Orders
- Has many Services
- Has many NBNQualifications

**Indexes:**
- `userId`, `splynxId`, `stripeCustomerId`

#### Order
Customer orders for products/services

**Key Fields:**
- `id` (String, CUID) - Primary key
- `orderNumber` (String, Unique) - Human-readable order number
- `customerId` (String) - Customer reference
- `productType` (ProductType) - Product category
- `status` (OrderStatus) - Current status
- `total` (Float) - Total amount
- `metadata` (JSON?) - Product-specific data
- `providerOrderId` (String?) - External provider order ID

**Relationships:**
- Belongs to Customer
- Has many OrderItems
- Has many OrderStatusHistory
- Has many Payments

**Indexes:**
- `customerId`, `orderNumber`, `status`, `productType`

#### Service
Active customer services

**Key Fields:**
- `id` (String, CUID) - Primary key
- `customerId` (String) - Customer reference
- `productType` (ProductType) - Service type
- `status` (ServiceStatus) - Current status
- `monthlyPrice` (Float) - Recurring price
- `metadata` (JSON?) - Service-specific config
- `splynxServiceId` (Int?) - Splynx service ID
- `providerServiceId` (String?) - External provider service ID

**Relationships:**
- Belongs to Customer

**Indexes:**
- `customerId`, `productType`, `status`

#### Payment
Payment transactions

**Key Fields:**
- `id` (String, CUID) - Primary key
- `orderId` (String) - Order reference
- `amount` (Float) - Payment amount
- `status` (PaymentStatus) - Payment status
- `gateway` (String) - Payment gateway (stripe, splynx)
- `gatewayRef` (String?) - Gateway transaction ID

**Relationships:**
- Belongs to Order

**Indexes:**
- `orderId`, `status`, `gatewayRef`

#### NBNQualification
NBN address qualification results

**Key Fields:**
- `id` (String, CUID) - Primary key
- `customerId` (String) - Customer reference
- `address` (String) - Full address
- `qualified` (Boolean) - Qualification result
- `locationId` (String?) - NBN Location ID
- `technology` (String?) - NBN technology type
- `speedTiers` (JSON?) - Available speeds
- `providerData` (JSON?) - Raw API response

**Relationships:**
- Belongs to Customer

**Indexes:**
- `customerId`, `locationId`

---

## Data Flow & Relationships

### Order Lifecycle

```
1. Customer submits order → Order (SUBMITTED)
2. System qualifies address → NBNQualification created
3. If qualified → Order (QUALIFIED)
4. If not qualified → Order (QUALIFICATION_FAILED)
5. Schedule installation → Order (SCHEDULED)
6. Activate service → Order (ACTIVATED), Service (ACTIVE)
7. Complete → Order (COMPLETE)
```

### Status Tracking

Every order status change creates an `OrderStatusHistory` entry:

```typescript
{
  fromStatus: 'QUALIFYING',
  toStatus: 'QUALIFIED',
  notes: 'Address qualified for FTTP',
  changedBy: 'user-id-or-system',
  createdAt: timestamp
}
```

### External System Integration

#### Splynx Integration
- `Customer.splynxId` - Links to Splynx customer
- `Service.splynxServiceId` - Links to Splynx service
- Used for billing and service management

#### Leaptel Integration
- `Order.providerOrderId` - Leaptel order ID
- `Service.providerServiceId` - Leaptel service ID
- `NBNQualification.providerData` - Raw Leaptel response

#### Stripe Integration
- `Customer.stripeCustomerId` - Stripe customer ID
- `Payment.gatewayRef` - Stripe payment_intent_id
- Used for payment processing

---

## QA & Testing Guide

### Pre-Deployment Checklist

#### 1. Schema Validation

```bash
# Validate schema syntax
npx prisma validate

# Check for schema issues
npx prisma format

# Generate migration (don't apply yet)
npx prisma migrate dev --create-only --name test_migration
```

**Expected Results:**
- ✅ No validation errors
- ✅ Schema is properly formatted
- ✅ Migration generated successfully

#### 2. Database Connection

```bash
# Test database connection
npx prisma db pull --force

# Verify connection string
node -e "const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient(); p.$connect().then(() => console.log('Connected!')).catch(e => console.error(e))"
```

**Expected Results:**
- ✅ Connection successful
- ✅ Schema pulled correctly

#### 3. Migration Testing

```bash
# Apply migrations to test database
DATABASE_URL="postgresql://test_user:test_pass@localhost:5433/test_db" npx prisma migrate deploy

# Reset and reapply (dev only)
npx prisma migrate reset --force
```

**Expected Results:**
- ✅ All migrations applied successfully
- ✅ No errors or warnings

### Functional Testing

#### Test Case 1: User & Customer Creation

```typescript
describe('User & Customer Creation', () => {
  it('should create user with customer profile', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash: 'hashed_password',
        firstName: 'Test',
        lastName: 'User',
        role: 'CUSTOMER',
        customer: {
          create: {
            companyName: 'Test Corp',
            abn: '12345678901',
            phone: '+61400000000'
          }
        }
      },
      include: { customer: true }
    });

    expect(user).toBeDefined();
    expect(user.customer).toBeDefined();
    expect(user.customer.companyName).toBe('Test Corp');
  });
});
```

**Pass Criteria:**
- ✅ User created successfully
- ✅ Customer profile created
- ✅ Relationship established
- ✅ Data matches input

#### Test Case 2: Order Creation with Items

```typescript
describe('Order Management', () => {
  it('should create order with items and calculate total', async () => {
    const order = await prisma.order.create({
      data: {
        orderNumber: 'ORD-2026-001',
        customerId: testCustomer.id,
        productType: 'NBN',
        status: 'SUBMITTED',
        subtotal: 99.00,
        tax: 9.90,
        total: 108.90,
        items: {
          create: [
            {
              name: 'NBN 100/20',
              quantity: 1,
              price: 99.00
            }
          ]
        }
      },
      include: { items: true }
    });

    expect(order.total).toBe(108.90);
    expect(order.items).toHaveLength(1);
    expect(order.status).toBe('SUBMITTED');
  });
});
```

**Pass Criteria:**
- ✅ Order created
- ✅ Items associated
- ✅ Totals calculated correctly
- ✅ Status set appropriately

#### Test Case 3: Order Status Transition

```typescript
describe('Order Status Management', () => {
  it('should track status changes', async () => {
    const order = await prisma.order.update({
      where: { id: testOrder.id },
      data: {
        status: 'QUALIFIED',
        statusHistory: {
          create: {
            fromStatus: 'SUBMITTED',
            toStatus: 'QUALIFIED',
            notes: 'Auto-qualified',
            changedBy: 'system'
          }
        }
      },
      include: { statusHistory: true }
    });

    expect(order.status).toBe('QUALIFIED');
    expect(order.statusHistory).toHaveLength(1);
    expect(order.statusHistory[0].toStatus).toBe('QUALIFIED');
  });
});
```

**Pass Criteria:**
- ✅ Status updated
- ✅ History entry created
- ✅ Timestamps recorded
- ✅ Change tracking complete

#### Test Case 4: Payment Processing

```typescript
describe('Payment Processing', () => {
  it('should create and process payment', async () => {
    const payment = await prisma.payment.create({
      data: {
        orderId: testOrder.id,
        amount: 108.90,
        status: 'PENDING',
        gateway: 'stripe',
        gatewayRef: 'pi_test_123'
      }
    });

    expect(payment.status).toBe('PENDING');
    expect(payment.amount).toBe(108.90);

    // Simulate success
    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'SUCCESS',
        paidAt: new Date()
      }
    });

    expect(updated.status).toBe('SUCCESS');
    expect(updated.paidAt).toBeDefined();
  });
});
```

**Pass Criteria:**
- ✅ Payment created
- ✅ Status transitions work
- ✅ Gateway reference stored
- ✅ Timestamps recorded

#### Test Case 5: Service Activation

```typescript
describe('Service Management', () => {
  it('should activate service after order completion', async () => {
    const service = await prisma.service.create({
      data: {
        customerId: testCustomer.id,
        productType: 'NBN',
        name: 'NBN 100/20 Service',
        status: 'ACTIVE',
        monthlyPrice: 99.00,
        activatedAt: new Date(),
        metadata: {
          locationId: 'LOC123456',
          technology: 'FTTP',
          speed: '100/20'
        }
      }
    });

    expect(service.status).toBe('ACTIVE');
    expect(service.activatedAt).toBeDefined();
    expect(service.metadata).toBeDefined();
  });
});
```

**Pass Criteria:**
- ✅ Service created
- ✅ Status set correctly
- ✅ Metadata stored
- ✅ Activation timestamp recorded

### Performance Testing

#### Query Performance Benchmarks

```typescript
describe('Performance Tests', () => {
  it('should fetch customer with relations efficiently', async () => {
    const start = Date.now();

    const customer = await prisma.customer.findUnique({
      where: { id: testCustomer.id },
      include: {
        user: true,
        orders: {
          include: {
            items: true,
            statusHistory: true
          }
        },
        services: true
      }
    });

    const duration = Date.now() - start;
    expect(duration).toBeLessThan(100); // Should complete in <100ms
  });
});
```

**Pass Criteria:**
- ✅ Query completes in <100ms
- ✅ All relationships loaded
- ✅ No N+1 queries

### Data Integrity Testing

#### Test Case: Cascade Deletes

```typescript
describe('Data Integrity', () => {
  it('should cascade delete user and related data', async () => {
    // Create test data
    const user = await createTestUser();

    // Delete user
    await prisma.user.delete({
      where: { id: user.id }
    });

    // Verify cascades
    const customer = await prisma.customer.findUnique({
      where: { userId: user.id }
    });

    const sessions = await prisma.session.findMany({
      where: { userId: user.id }
    });

    expect(customer).toBeNull();
    expect(sessions).toHaveLength(0);
  });
});
```

**Pass Criteria:**
- ✅ User deleted
- ✅ Customer deleted (cascade)
- ✅ Sessions deleted (cascade)
- ✅ No orphaned records

#### Test Case: Unique Constraints

```typescript
describe('Unique Constraints', () => {
  it('should prevent duplicate emails', async () => {
    await createTestUser({ email: 'duplicate@test.com' });

    await expect(
      createTestUser({ email: 'duplicate@test.com' })
    ).rejects.toThrow('Unique constraint failed');
  });

  it('should prevent duplicate order numbers', async () => {
    await createTestOrder({ orderNumber: 'ORD-001' });

    await expect(
      createTestOrder({ orderNumber: 'ORD-001' })
    ).rejects.toThrow('Unique constraint failed');
  });
});
```

**Pass Criteria:**
- ✅ Duplicate emails rejected
- ✅ Duplicate order numbers rejected
- ✅ Appropriate error messages

### Security Testing

#### Test Case: Password Hashing

```typescript
describe('Security', () => {
  it('should never store plain text passwords', async () => {
    const user = await prisma.user.findFirst();
    expect(user.passwordHash).not.toContain('password');
    expect(user.passwordHash.length).toBeGreaterThan(50);
  });
});
```

**Pass Criteria:**
- ✅ Passwords are hashed
- ✅ No plain text stored
- ✅ Hash length appropriate

### QA Sign-Off Checklist

Before marking database implementation as complete:

- [ ] All schema validations pass
- [ ] Database migrations applied successfully
- [ ] All functional tests pass
- [ ] Performance benchmarks met
- [ ] Data integrity verified
- [ ] Security tests pass
- [ ] Documentation complete
- [ ] Prisma Studio accessible
- [ ] Database scripts tested (start, stop, reset)
- [ ] Environment variables configured
- [ ] Indexes created for performance
- [ ] Foreign keys and cascades working
- [ ] JSON fields storing data correctly
- [ ] Enums functioning as expected
- [ ] Transactions working properly

---

## Troubleshooting

### Common Issues

#### Issue 1: Cannot connect to database

**Symptoms:**
```
Error: Can't reach database server at `localhost:5432`
```

**Solutions:**
1. Check if Docker is running: `docker ps`
2. Check if container is running: `docker ps | grep goemu-postgres`
3. Restart container: `scripts/db-start.bat` or `./scripts/db-start.sh`
4. Check DATABASE_URL in `.env`
5. Verify port 5432 is not in use: `netstat -ano | findstr :5432` (Windows)

#### Issue 2: Migration fails

**Symptoms:**
```
Error: Migration failed to apply
```

**Solutions:**
1. Check schema syntax: `npx prisma validate`
2. Reset database (dev only): `npx prisma migrate reset`
3. Check for conflicting migrations: `npx prisma migrate status`
4. Manual fix: Drop database and recreate

```bash
# Stop database
scripts/db-stop.bat

# Remove data
scripts/db-reset.bat

# Start fresh
scripts/db-start.bat
npx prisma migrate dev
```

#### Issue 3: Prisma Client out of sync

**Symptoms:**
```
Error: Unknown field `fieldName` on model `ModelName`
```

**Solutions:**
1. Regenerate client: `npx prisma generate`
2. Clear node_modules: `rm -rf node_modules && npm install`
3. Check schema matches database: `npx prisma db pull`

#### Issue 4: Type errors in TypeScript

**Symptoms:**
```typescript
// Type 'OrderStatus' is not assignable to type 'string'
```

**Solutions:**
1. Regenerate Prisma Client: `npx prisma generate`
2. Restart TypeScript server in IDE
3. Import types: `import { OrderStatus } from '@prisma/client'`

#### Issue 5: Performance issues

**Symptoms:**
- Slow queries
- High memory usage
- Timeouts

**Solutions:**
1. Add indexes to frequently queried fields
2. Use `select` to limit returned fields
3. Use pagination for large result sets
4. Optimize includes (avoid deep nesting)
5. Use `findFirst()` instead of `findMany()[0]`
6. Enable query logging:

```typescript
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});
```

#### Issue 6: JSON field errors

**Symptoms:**
```
Error: Invalid JSON value
```

**Solutions:**
1. Ensure JSON is valid before saving
2. Use type guards for JSON fields
3. Validate JSON structure:

```typescript
import { z } from 'zod';

const metadataSchema = z.object({
  locationId: z.string(),
  technology: z.string(),
  speed: z.string()
});

// Validate before save
const validated = metadataSchema.parse(metadata);
```

---

## Best Practices

### Schema Design

1. **Use enums for fixed sets of values**
   - Prevents invalid data
   - Provides type safety
   - Self-documenting

2. **Index frequently queried fields**
   - `@@index([field])` for single field
   - `@@index([field1, field2])` for composite

3. **Use JSON sparingly**
   - Great for flexible data (product configs, API responses)
   - Don't use for queryable fields
   - Consider separate tables for complex relationships

4. **Implement soft deletes for critical data**
   - Add `deletedAt DateTime?` field
   - Update instead of delete
   - Maintain audit trail

### Code Organization

1. **Use Prisma Client singleton**
```typescript
// lib/prisma.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
```

2. **Create repository pattern**
```typescript
// repositories/customer.repository.ts
export class CustomerRepository {
  async findById(id: string) {
    return prisma.customer.findUnique({
      where: { id },
      include: { user: true }
    });
  }

  async create(data: CreateCustomerDTO) {
    return prisma.customer.create({
      data: {
        ...data,
        user: {
          create: data.user
        }
      }
    });
  }
}
```

3. **Use transactions for multi-step operations**
```typescript
async function createOrderWithPayment(orderData, paymentData) {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({ data: orderData });
    const payment = await tx.payment.create({
      data: { ...paymentData, orderId: order.id }
    });
    return { order, payment };
  });
}
```

### Migration Management

1. **Name migrations descriptively**
   ```bash
   npx prisma migrate dev --name add_customer_billing_address
   ```

2. **Never modify applied migrations**
   - Create new migration instead
   - Use `prisma migrate resolve` for conflicts

3. **Test migrations before production**
   ```bash
   # Apply to staging first
   DATABASE_URL="staging_url" npx prisma migrate deploy
   ```

4. **Keep migration size manageable**
   - Small, focused changes
   - Easier to review and rollback

### Performance Optimization

1. **Use select to limit fields**
```typescript
const users = await prisma.user.findMany({
  select: {
    id: true,
    email: true,
    firstName: true
  }
});
```

2. **Paginate large result sets**
```typescript
const orders = await prisma.order.findMany({
  take: 20,
  skip: page * 20,
  orderBy: { createdAt: 'desc' }
});
```

3. **Use connection pooling**
```env
DATABASE_URL="postgresql://user:pass@localhost:5432/db?connection_limit=10&pool_timeout=10"
```

4. **Avoid N+1 queries with includes**
```typescript
// Bad - N+1 queries
const customers = await prisma.customer.findMany();
for (const customer of customers) {
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id }
  });
}

// Good - Single query with join
const customers = await prisma.customer.findMany({
  include: { orders: true }
});
```

### Security Best Practices

1. **Validate input before database operations**
2. **Use parameterized queries (Prisma does this automatically)**
3. **Implement proper access control**
4. **Never log sensitive data**
5. **Use environment variables for credentials**
6. **Regular security audits**

### Backup & Recovery

1. **Automated backups**
```bash
# Daily backup script
pg_dump -h localhost -U goemu_user goemu_db > backup_$(date +%Y%m%d).sql
```

2. **Test restore procedures regularly**
```bash
psql -h localhost -U goemu_user goemu_db < backup_20260213.sql
```

3. **Keep backups in multiple locations**
4. **Document recovery procedures**

---

## Conclusion

This comprehensive guide provides everything needed to work with the GoEmu database. For additional support:

- **Prisma Documentation**: https://www.prisma.io/docs
- **PostgreSQL Documentation**: https://www.postgresql.org/docs
- **GoEmu Team**: Contact development team for specific issues

**Remember:** Always test database changes in development before production!

---

**Document Version History:**

| Version | Date | Changes |
|---------|------|---------|
| 1.1.0 | 2026-02-16 | Added comprehensive PowerShell usage guide and commands |
| 1.0.0 | 2026-02-13 | Initial comprehensive documentation |

