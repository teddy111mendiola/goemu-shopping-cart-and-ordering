# Shopping Cart & Ordering System Monorepo

A comprehensive TypeScript monorepo for a shopping cart and ordering system using npm workspaces.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Development Commands](#development-commands)
- [Workspaces Overview](#workspaces-overview)
- [Database Schema](#database-schema)
- [Environment Variables](#environment-variables)
- [Path Aliases](#path-aliases)
- [Frequently Asked Questions](#frequently-asked-questions-faq)
- [Troubleshooting](#troubleshooting)
- [Development Tips](#development-tips)
- [Quick Reference](#quick-reference)
- [What to Build Next](#what-to-build-next)

## Prerequisites

Before you begin, ensure you have the following installed on your machine:

### Required Software

1. **Node.js** (>= 18.0.0)
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

2. **npm** (>= 9.0.0)
   - Comes with Node.js
   - Verify installation: `npm --version`

3. **PostgreSQL** (>= 14.0)
   - **Windows:** Download from [postgresql.org](https://www.postgresql.org/download/windows/)
   - **macOS:** Install via Homebrew: `brew install postgresql@14`
   - **Linux:** `sudo apt-get install postgresql postgresql-contrib`
   - Verify installation: `psql --version`

4. **Git**
   - Download from [git-scm.com](https://git-scm.com/)
   - Verify installation: `git --version`

### Optional but Recommended

- **VS Code** with extensions:
  - ESLint
  - Prettier
  - Prisma
  - TypeScript and JavaScript Language Features

## Getting Started

Follow these steps to set up the project from scratch:

### Step 1: Clone the Repository

```bash
# Clone the repository
git clone <repository-url>

# Navigate to the project directory
cd goemu
```

### Step 2: Install Dependencies

```bash
# Install all dependencies for the monorepo
npm install
```

This command will:
- Install root dependencies (TypeScript, ESLint, Prettier)
- Install dependencies for all workspaces (frontend, backend, shared packages)
- Build shared packages (shared-types and shared-utils)

### Step 3: Set Up PostgreSQL Database

#### 3.1 Start PostgreSQL Service

**Windows:**
```bash
# PostgreSQL should start automatically after installation
# Check if it's running in Services (Win + R, type "services.msc")
```

**macOS:**
```bash
brew services start postgresql@14
```

**Linux:**
```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql  # Enable auto-start on boot
```

#### 3.2 Create Database

```bash
# Connect to PostgreSQL (default user is 'postgres')
psql -U postgres

# Inside PostgreSQL shell, create the database:
CREATE DATABASE goemu_shopping;

# Create a user (optional but recommended):
CREATE USER goemu_user WITH PASSWORD 'your_secure_password';

# Grant privileges:
GRANT ALL PRIVILEGES ON DATABASE goemu_shopping TO goemu_user;

# Exit PostgreSQL shell:
\q
```

### Step 4: Configure Environment Variables

#### 4.1 Create .env File

```bash
# Copy the example environment file
cp .env.example .env
```

#### 4.2 Edit .env File

Open `.env` in your editor and update the `DATABASE_URL`:

```env
# If using the postgres superuser:
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/goemu_shopping"

# If you created a custom user:
DATABASE_URL="postgresql://goemu_user:your_secure_password@localhost:5432/goemu_shopping"
```

**Format breakdown:**
```
postgresql://[username]:[password]@[host]:[port]/[database_name]
```

### Step 5: Initialize Database with Prisma

```bash
# Generate Prisma Client (creates TypeScript types from schema)
npx prisma generate

# Run database migrations (creates tables)
npx prisma migrate dev --name init

# Optional: Open Prisma Studio to view your database
npx prisma studio
```

**What this does:**
- `prisma generate`: Creates TypeScript client for database access
- `prisma migrate dev`: Applies schema changes to your database
- `prisma studio`: Opens a GUI at http://localhost:5555 to browse data

### Step 6: Verify Installation

```bash
# Check if all packages are built
npm run build

# Expected output: Build successful for all workspaces
```

### Step 7: Start Development Servers

```bash
# Start both frontend and backend in development mode
npm run dev
```

This will start:
- **Frontend:** http://localhost:3000 (Vite dev server with hot reload)
- **Backend:** http://localhost:3001 (Express API with auto-restart)

### Step 8: Verify Everything Works

1. **Test Backend:**
   ```bash
   # In a new terminal, test the health endpoint:
   curl http://localhost:3001/api/health

   # Expected response:
   # {"status":"ok","timestamp":"2024-XX-XXTXX:XX:XX.XXXZ"}
   ```

2. **Test Frontend:**
   - Open http://localhost:3000 in your browser
   - You should see "Shopping Cart" heading with welcome text

## Project Structure

```
goemu/
├── apps/
│   ├── frontend/                 # React UI (Vite)
│   │   ├── src/
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── backend/                  # Node.js Express API
│       ├── src/
│       ├── tsconfig.json
│       └── package.json
├── packages/
│   ├── shared-types/             # TypeScript interfaces & types
│   │   ├── src/
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── shared-utils/             # Shared utilities & helpers
│       ├── src/
│       ├── tsconfig.json
│       └── package.json
├── prisma/                       # Database schema & migrations
│   └── schema.prisma
├── tsconfig.base.json            # Base TypeScript configuration
├── package.json                  # Root workspaces configuration
└── README.md
```

## Quick Start

### Installation

```bash
npm install
```

### Running Development Mode

```bash
# Runs both frontend and backend with hot reload
npm run dev
```

This command executes `npm run dev` in all workspaces that have a `dev` script defined:

- **Frontend:** Vite dev server (http://localhost:3000)
- **Backend:** tsx watch server (http://localhost:3001)
- **Shared Packages:** Built as dependencies

## Development Commands

### Common Daily Commands

```bash
# 🚀 Start ALL development services (Backend + Frontend + Prisma Studio)
npm run dev:all

# Start development servers (frontend + backend only)
npm run dev

# Start individual services
npm run dev:backend   # Backend only
npm run dev:frontend  # Frontend only
npm run dev:prisma    # Prisma Studio only

# Build all packages for production
npm run build

# Run linter on all TypeScript files
npm run lint

# Auto-fix linting issues
npm run lint --fix

# Format all files with Prettier
npm run format

# Check formatting without making changes
npm run format:check
```

**Recommended:** Use `npm run dev:all` to start all services at once with color-coded output:
- 🔵 **Blue** = Backend server (http://localhost:3002)
- 🟣 **Magenta** = Frontend dev server (http://localhost:5173)
- 🟢 **Green** = Prisma Studio (http://localhost:5555)

### Working with Individual Workspaces

**Frontend Commands:**
```bash
# Start only frontend (requires backend to be running separately)
npm run dev -w @goemu/frontend

# Build only frontend
npm run build -w @goemu/frontend

# Install a package in frontend
npm install <package-name> -w @goemu/frontend

# Example: Install axios in frontend
npm install axios -w @goemu/frontend
```

**Backend Commands:**
```bash
# Start only backend
npm run dev -w @goemu/backend

# Build only backend
npm run build -w @goemu/backend

# Start production server (must build first)
npm run build -w @goemu/backend
npm start -w @goemu/backend

# Install a package in backend
npm install <package-name> -w @goemu/backend

# Example: Install cors in backend
npm install cors -w @goemu/backend
npm install -D @types/cors -w @goemu/backend
```

**Shared Packages:**
```bash
# Build shared types
npm run build -w @shared/shared-types

# Build shared utils
npm run build -w @shared/shared-utils

# Build both shared packages
npm run build -w packages/shared-types -w packages/shared-utils
```

### Database Commands (Prisma)

```bash
# Generate Prisma Client (run after schema changes)
npx prisma generate

# Create a new migration
npx prisma migrate dev --name <migration_name>

# Apply migrations to production
npx prisma migrate deploy

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Open Prisma Studio (database GUI)
npx prisma studio

# Validate schema without applying changes
npx prisma validate

# Format schema file
npx prisma format
```

### Useful Git Commands

```bash
# Check status
git status

# Create a new branch
git checkout -b feature/your-feature-name

# Commit changes
git add .
git commit -m "Your commit message"

# Push changes
git push origin <branch-name>

# Pull latest changes
git pull origin main
```

## Workspaces Overview

### `apps/frontend` (@goemu/frontend)

**Technology Stack:**
- **React 18** with **Vite** bundler
- Hot module reloading for fast development
- TypeScript for type safety
- Pre-configured Vite React plugin

**Key Files:**
- `src/main.tsx` - Application entry point
- `index.html` - HTML template
- `vite.config.ts` - Vite configuration
- `tsconfig.json` - TypeScript configuration

**Development:**
```bash
# Start dev server
npm run dev -w @goemu/frontend

# Build for production
npm run build -w @goemu/frontend

# Preview production build
npm run preview -w @goemu/frontend
```

### `apps/backend` (@goemu/backend)

**Technology Stack:**
- **Express.js** API server
- RESTful endpoints for orders and products
- **Prisma ORM** for database access (PostgreSQL)
- ES modules (ESM) configuration
- tsx for TypeScript watch mode during development

**Key Files:**
- `src/index.ts` - Server entry point and API routes

**Current Endpoints:**
- `GET /api/health` - Health check endpoint
- `GET /api/orders` - Fetch all orders
- `POST /api/orders` - Create new order

**Development:**
```bash
# Start dev server with auto-restart
npm run dev -w @goemu/backend

# Build TypeScript
npm run build -w @goemu/backend

# Start production server
npm start -w @goemu/backend
```

### `packages/shared-types` (@shared/shared-types)

**Purpose:** TypeScript interfaces and type definitions shared across frontend and backend.

**Exported Types:**
- `CartItem` - Shopping cart item interface
- `Order` - Order with items and customer info
- `Customer` - Customer profile information

**Usage Example:**
```typescript
import type { Order, CartItem } from '@shared/shared-types';

const order: Order = {
  id: '123',
  customerId: 'cust-1',
  items: [],
  total: 0,
  status: 'pending',
  createdAt: new Date()
};
```

### `packages/shared-utils` (@shared/shared-utils)

**Purpose:** Shared utility functions and business logic used by both frontend and backend.

**Exported Functions:**
- `writeLog(message)` - Timestamp-based logging
- `calculateCartTotal(items)` - Calculate total from cart items
- `formatCurrency(amount, currency?)` - Format numbers as currency
- `generateOrderId()` - Generate unique order IDs
- `validateEmail(email)` - Email validation

**Usage Example:**
```typescript
import { calculateCartTotal, formatCurrency } from '@shared/shared-utils';
import type { CartItem } from '@shared/shared-types';

const items: CartItem[] = [
  { id: '1', name: 'Product', price: 10.99, quantity: 2 }
];

const total = calculateCartTotal(items);  // 21.98
const formatted = formatCurrency(total);   // "$21.98"
```

## Database Schema

The project uses **Prisma ORM** with **PostgreSQL**. Here's the current schema:

### Models

**Customer**
- `id` (String, CUID)
- `email` (String, unique)
- `name` (String)
- `orders` (Relation to Orders)
- `createdAt`, `updatedAt` (DateTime)

**Order**
- `id` (String, CUID)
- `customerId` (String, foreign key)
- `items` (Relation to OrderItems)
- `total` (Float)
- `status` (String: pending/confirmed/shipped/delivered/cancelled)
- `createdAt`, `updatedAt` (DateTime)

**OrderItem**
- `id` (String, CUID)
- `orderId` (String, foreign key)
- `productId` (String)
- `quantity` (Int)
- `price` (Float)

**Product**
- `id` (String, CUID)
- `name` (String)
- `price` (Float)
- `stock` (Int)
- `createdAt`, `updatedAt` (DateTime)

### Managing Migrations

```bash
# Create a migration after schema changes
npx prisma migrate dev --name <description>

# Examples:
npx prisma migrate dev --name add_user_table
npx prisma migrate dev --name add_product_images

# Apply migrations in production
npx prisma migrate deploy

# View migration status
npx prisma migrate status

# Seed database (if seed file exists)
npx prisma db seed
```

## Environment Variables

This project uses environment variables for configuration with **automatic validation** at startup.

### Quick Setup

```bash
# 1. Copy the example file
cp .env.example .env

# 2. Edit .env and fill in your values
# 3. Start the app - it will validate all required variables
npm run dev
```

### Naming Conventions

The project follows strict naming conventions to separate backend (private) and frontend (public) variables:

#### Backend Variables (Private/Secure)
- **Format:** `UPPERCASE_SNAKE_CASE`
- **Examples:** `DATABASE_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV`
- **Loaded via:** `dotenv` package
- **Accessed in:** `apps/backend/src/config/env.ts`
- **Security:** ✅ Server-side only, never exposed to client
- **Validation:** Checked at backend startup

#### Frontend Variables (Public/Client-side)
- **Format:** `VITE_UPPERCASE_SNAKE_CASE` (MUST start with `VITE_`)
- **Examples:** `VITE_API_URL`, `VITE_APP_TITLE`
- **Loaded via:** Vite's built-in env support
- **Accessed in:** `apps/frontend/src/config/env.ts`
- **Security:** ⚠️ PUBLIC - embedded in browser bundle
- **Validation:** Checked at frontend startup
- **WARNING:** Never put secrets or API keys in `VITE_` variables!

### Required Variables

All required variables are validated at startup. Missing or invalid variables will cause the app to fail with a clear error message.

#### Backend Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/goemu_shopping` |
| `NODE_ENV` | Environment mode | `development`, `production`, or `test` |
| `PORT` | Backend server port | `3001` |

#### Frontend Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:3001` |

### Environment Validation

Both backend and frontend automatically validate environment variables on startup:

**Backend Validation** ([apps/backend/src/config/env.ts](apps/backend/src/config/env.ts)):
- ✅ Checks all required variables exist
- ✅ Validates `NODE_ENV` is a valid value
- ✅ Validates `PORT` is a number between 1-65535
- ✅ Validates `DATABASE_URL` format
- ❌ Throws clear error if validation fails

**Frontend Validation** ([apps/frontend/src/config/env.ts](apps/frontend/src/config/env.ts)):
- ✅ Checks all required `VITE_` variables exist
- ✅ Validates `VITE_API_URL` is a valid URL
- ❌ Throws clear error if validation fails

### Environment File Examples

**Development (.env):**
```env
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/goemu_shopping"

# Server
NODE_ENV="development"
PORT="3001"

# Frontend
VITE_API_URL="http://localhost:3001"
```

**Production (.env.production):**
```env
# Database (use secure credentials!)
DATABASE_URL="postgresql://prod_user:secure_password@db.example.com:5432/goemu_production"

# Server
NODE_ENV="production"
PORT="3001"

# Frontend (use deployed backend URL)
VITE_API_URL="https://api.yourdomain.com"
```

### Usage in Code

**Backend Example:**
```typescript
// apps/backend/src/index.ts
import { env, isDevelopment } from './config/env.js';

const app = express();

app.listen(env.port, () => {
  console.log(`Server running on port ${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
  console.log(`Database: ${env.databaseUrl}`);
});
```

**Frontend Example:**
```typescript
// apps/frontend/src/components/SomeComponent.tsx
import { env, isDevelopment } from '../config/env';

function SomeComponent() {
  // Use env.apiUrl for API calls
  const response = await fetch(`${env.apiUrl}/api/orders`);

  return <div>API URL: {isDevelopment ? env.apiUrl : 'hidden'}</div>;
}
```

### Adding New Environment Variables

When adding new environment variables:

1. **Choose the right type:**
   - Backend secret? → Use `VARIABLE_NAME` (no prefix)
   - Frontend config? → Use `VITE_VARIABLE_NAME` prefix

2. **Update `.env.example`:**
   ```env
   # Add with description and example value
   NEW_VARIABLE="example_value"
   ```

3. **Update validation:**
   - Backend: Add to `apps/backend/src/config/env.ts`
   - Frontend: Add to `apps/frontend/src/config/env.ts`

4. **Update this README** with the new variable

5. **Update TypeScript types:**
   ```typescript
   // In env.ts
   interface EnvConfig {
     existingVar: string;
     newVariable: string; // Add this
   }
   ```

### Security Best Practices

#### ✅ DO:
- Keep `.env` file in project root (it's in `.gitignore`)
- Use different values for development/production
- Rotate secrets regularly in production
- Use environment-specific files (`.env.production`, `.env.test`)
- Store production secrets in secure vaults (AWS Secrets Manager, Vercel, Railway, etc.)
- Validate all environment variables at startup

#### ❌ DON'T:
- Commit `.env` files to git
- Share `.env` files via email/chat
- Put secrets in `VITE_` variables (they're public in the bundle!)
- Use default/example passwords in production
- Hardcode sensitive values in source code

### Troubleshooting

**Error: "Missing required environment variables"**
- Solution: Create `.env` file in project root and set all required variables
- Check `.env.example` for reference

**Error: "Invalid NODE_ENV value"**
- Solution: Set `NODE_ENV` to exactly `development`, `production`, or `test`

**Error: "Invalid PORT value"**
- Solution: Set `PORT` to a number between 1 and 65535

**Frontend can't access environment variable**
- Solution: Make sure it starts with `VITE_` prefix
- Restart dev server after adding new variables

**Environment variable not updating**
- Solution: Restart dev servers (`npm run dev`)
- For Vite, env vars are loaded at build time

## Path Aliases

The monorepo uses path aliases for clean imports across packages. This is configured in `tsconfig.base.json` and `package.json`.

### Available Aliases

| Alias                    | Maps To                          | Used For                 |
| ------------------------ | -------------------------------- | ------------------------ |
| `@shared/shared-types`   | `packages/shared-types/src`      | Type definitions         |
| `@shared/shared-utils`   | `packages/shared-utils/src`      | Utility functions        |
| `@goemu/frontend`        | `apps/frontend/src`              | Frontend code references |
| `@goemu/backend`         | `apps/backend/src`               | Backend code references  |

### Usage Examples

**Before (messy relative imports):**
```typescript
import { Order } from '../../../../../packages/shared-types/src';
import { calculateCartTotal } from '../../../../../packages/shared-utils/src';
```

**After (clean path aliases):**
```typescript
import type { Order, CartItem, Customer } from '@shared/shared-types';
import { calculateCartTotal, formatCurrency, writeLog } from '@shared/shared-utils';
```

**In Frontend:**
```typescript
// apps/frontend/src/components/Cart.tsx
import type { CartItem } from '@shared/shared-types';
import { calculateCartTotal, formatCurrency } from '@shared/shared-utils';

function Cart({ items }: { items: CartItem[] }) {
  const total = calculateCartTotal(items);
  return <div>Total: {formatCurrency(total)}</div>;
}
```

**In Backend:**
```typescript
// apps/backend/src/index.ts
import type { Order, Customer } from '@shared/shared-types';
import { writeLog, generateOrderId } from '@shared/shared-utils';

app.post('/api/orders', (req, res) => {
  const orderId = generateOrderId();
  writeLog(`Creating order: ${orderId}`);
  // ... rest of handler
});
```

### How It Works

Path aliases are configured through npm workspaces. When you reference `@shared/shared-types`, npm resolves it to the actual package location. This works because:

1. **Workspaces are defined** in root `package.json`
2. **Package names** in each workspace's `package.json` match the alias
3. **TypeScript paths** in `tsconfig.base.json` provide IDE support

No additional configuration needed - it just works!

## Frequently Asked Questions (FAQ)

### General Questions

**Q: What is a monorepo?**
A: A monorepo is a single repository that contains multiple related projects (apps and packages). This project uses npm workspaces to manage dependencies and share code between frontend, backend, and shared packages.

**Q: Why use TypeScript instead of JavaScript?**
A: TypeScript provides type safety, better IDE support, catches errors at compile time, and makes code more maintainable and self-documenting.

**Q: What's the difference between `@shared` and `@goemu`?**
A: These are package namespaces:
- `@shared/*` - Reusable packages that could be used in any project
- `@goemu/*` - Application-specific packages for this project

### Development Questions

**Q: Do I need to restart the dev server after making changes?**
A: Usually no:
- **Frontend:** Vite hot-reloads automatically
- **Backend:** tsx watches and restarts automatically
- **Shared packages:** Rebuild needed (`npm run build -w @shared/<package>`)

**Q: How do I add a new npm package?**
A: Always specify the workspace:
```bash
npm install <package-name> -w <workspace-name>

# Examples:
npm install axios -w @goemu/frontend
npm install cors -w @goemu/backend
```

**Q: Can I use yarn or pnpm instead of npm?**
A: The project is configured for npm workspaces. While you could migrate to yarn/pnpm workspaces, it would require reconfiguration. Stick with npm for consistency.

**Q: How do I run just the frontend or just the backend?**
A:
```bash
npm run dev -w @goemu/frontend  # Frontend only
npm run dev -w @goemu/backend   # Backend only
```

**Q: Where should I put API endpoints?**
A: Add them in `apps/backend/src/index.ts` or create separate route files:
```typescript
// apps/backend/src/routes/products.ts
import express from 'express';
export const productRouter = express.Router();

productRouter.get('/', (req, res) => { /* ... */ });
```

### Database Questions

**Q: Can I use a different database instead of PostgreSQL?**
A: Yes, Prisma supports MySQL, SQLite, MongoDB, and others. Update the `datasource` in `prisma/schema.prisma` and change your `DATABASE_URL`.

**Q: How do I view/edit data in the database?**
A: Use Prisma Studio:
```bash
npx prisma studio
# Opens at http://localhost:5555
```

**Q: What happens if I change the Prisma schema?**
A:
1. Edit `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name describe_change`
3. Prisma will create a migration and update your database
4. Run `npx prisma generate` to update TypeScript types

**Q: How do I reset the database during development?**
A:
```bash
npx prisma migrate reset
# WARNING: This deletes all data!
```

### Deployment Questions

**Q: How do I prepare for production deployment?**
A:
```bash
# 1. Build all packages
npm run build

# 2. Set production environment variables
export NODE_ENV=production
export DATABASE_URL="your-production-db-url"

# 3. Run migrations on production DB
npx prisma migrate deploy

# 4. Start backend
npm start -w @goemu/backend

# 5. Serve frontend (use nginx, vercel, netlify, etc.)
```

**Q: Where should I deploy this project?**
A:
- **Frontend:** Vercel, Netlify, AWS S3 + CloudFront
- **Backend:** Railway, Render, Heroku, AWS EC2, DigitalOcean
- **Database:** Railway, Neon, Supabase, AWS RDS

**Q: Do I need to deploy frontend and backend separately?**
A: Yes, they're separate apps:
- Frontend is static files (HTML/JS/CSS)
- Backend is a Node.js server

## Troubleshooting

### Common Issues and Solutions

#### 1. Port Already in Use

**Problem:** `Error: listen EADDRINUSE: address already in use :::3000` or `:::3001`

**Solution:**
```bash
# Windows - Find and kill process using the port
netstat -ano | findstr :3000
taskkill /PID <process_id> /F

# macOS/Linux - Find and kill process
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
```

#### 2. Database Connection Failed

**Problem:** `Error: Can't reach database server`

**Solutions:**
- Check if PostgreSQL is running:
  ```bash
  # Windows (check Services)
  # macOS
  brew services list
  # Linux
  sudo systemctl status postgresql
  ```
- Verify `.env` file exists and `DATABASE_URL` is correct
- Test connection manually:
  ```bash
  psql -U postgres -d goemu_shopping
  ```

#### 3. Module Not Found Errors

**Problem:** `Cannot find module '@shared/shared-types'` or `Cannot find module '@shared/shared-utils'`

**Solution:**
```bash
# Rebuild shared packages
npm run build -w @shared/shared-types
npm run build -w @shared/shared-utils

# Or rebuild everything
npm run build
```

#### 4. Prisma Client Not Generated

**Problem:** `Error: @prisma/client did not initialize yet`

**Solution:**
```bash
# Generate Prisma Client
npx prisma generate

# If that doesn't work, try:
npm install @prisma/client
npx prisma generate
```

#### 5. TypeScript Errors After Pulling Changes

**Problem:** TypeScript errors after `git pull`

**Solution:**
```bash
# Clean install
rm -rf node_modules package-lock.json
rm -rf apps/*/node_modules
rm -rf packages/*/node_modules
npm install

# Rebuild all packages
npm run build
```

#### 6. Prisma Migration Conflicts

**Problem:** Migration conflicts or schema drift

**Solution:**
```bash
# Development: Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Production: Create a new migration to resolve conflicts
npx prisma migrate dev --name fix_migration_conflict
```

#### 7. Frontend Build Errors

**Problem:** Vite build fails with dependency errors

**Solution:**
```bash
# Clear Vite cache
rm -rf apps/frontend/node_modules/.vite

# Clear dist folder
rm -rf apps/frontend/dist

# Rebuild
npm run build -w @goemu/frontend
```

#### 8. Permission Denied (EACCES)

**Problem:** npm install fails with permission errors

**Solution:**
```bash
# Don't use sudo! Instead, fix npm permissions:
# https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally

# Quick fix for Unix systems:
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
# Add to ~/.bashrc or ~/.zshrc:
# export PATH=~/.npm-global/bin:$PATH
```

#### 9. Hot Reload Not Working

**Problem:** Changes not reflected in browser

**Solutions:**
- Hard refresh browser (Ctrl+Shift+R / Cmd+Shift+R)
- Check console for errors
- Restart dev server:
  ```bash
  # Stop with Ctrl+C, then:
  npm run dev
  ```
- Clear browser cache

#### 10. ESLint/Prettier Conflicts

**Problem:** Linting and formatting fighting each other

**Solution:**
```bash
# Format first, then lint
npm run format
npm run lint --fix
```

### Getting Help

If you encounter issues not listed here:

1. Check the [GitHub Issues](https://github.com/your-repo/goemu/issues)
2. Review recent commits for breaking changes
3. Ask in team chat/Slack with:
   - Error message
   - Steps to reproduce
   - Your environment (OS, Node version, npm version)

## Development Tips

### Best Practices

1. **Code Changes Auto-reload:** Both frontend (Vite) and backend (tsx) watch for file changes
2. **Type Safety:** All packages share the same TypeScript base configuration
3. **Linting:** Run `npm run lint` from root to lint entire monorepo before committing
4. **Formatting:** Use `npm run format` to format all files consistently

### Workflow Tips

1. **Before Starting Work:**
   ```bash
   git pull origin main
   npm install  # Install any new dependencies
   npm run build  # Rebuild shared packages
   ```

2. **When Adding Dependencies:**
   ```bash
   # Always specify the workspace
   npm install <package> -w <workspace-name>

   # Examples:
   npm install axios -w @goemu/frontend
   npm install express-validator -w @goemu/backend
   ```

3. **When Changing Shared Packages:**
   ```bash
   # After modifying shared-types or shared-utils:
   npm run build -w @shared/shared-types
   npm run build -w @shared/shared-utils

   # The dev servers should auto-reload
   ```

4. **Before Committing:**
   ```bash
   npm run lint --fix
   npm run format
   npm run build  # Ensure everything builds
   git add .
   git commit -m "Your descriptive message"
   ```

5. **Database Schema Changes:**
   ```bash
   # 1. Edit prisma/schema.prisma
   # 2. Create migration
   npx prisma migrate dev --name descriptive_name
   # 3. Commit both schema and migration files
   ```

### Performance Tips

- **Faster npm installs:** Use `npm ci` in CI/CD (uses package-lock.json exactly)
- **Selective builds:** Only build what you need: `npm run build -w <workspace>`
- **Prisma Studio:** Use for quick database inspection instead of writing queries

### IDE Setup (VS Code)

**Recommended Extensions:**
- ESLint (`dbaeumer.vscode-eslint`)
- Prettier (`esbenp.prettier-vscode`)
- Prisma (`Prisma.prisma`)
- TypeScript and JavaScript Language Features (built-in)

**Settings (`.vscode/settings.json`):**
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "[prisma]": {
    "editor.defaultFormatter": "Prisma.prisma"
  }
}
```

## Quick Reference

### Essential Scripts

| Script                          | Description                                      | When to Use                        |
| ------------------------------- | ------------------------------------------------ | ---------------------------------- |
| `npm install`                   | Install all dependencies                         | First setup, after pulling changes |
| `npm run dev`                   | Start dev servers (frontend + backend)           | Daily development                  |
| `npm run build`                 | Build all packages for production                | Before deploying, testing build    |
| `npm run lint`                  | Lint all TypeScript files                        | Before committing                  |
| `npm run lint --fix`            | Auto-fix linting issues                          | Before committing                  |
| `npm run format`                | Format all files with Prettier                   | Before committing                  |
| `npm run format:check`          | Check formatting without making changes          | In CI/CD                           |
| `npx prisma generate`           | Generate Prisma Client                           | After schema changes               |
| `npx prisma migrate dev`        | Create and apply database migration              | After schema changes               |
| `npx prisma studio`             | Open database GUI                                | Viewing/editing database data      |
| `npm run dev -w <workspace>`    | Start specific workspace                         | Working on single app              |
| `npm install <pkg> -w <ws>`     | Install package in workspace                     | Adding dependencies                |

### Port Reference

| Service         | Port | URL                           |
| --------------- | ---- | ----------------------------- |
| Frontend (Vite) | 3000 | http://localhost:3000         |
| Backend (API)   | 3001 | http://localhost:3001         |
| Prisma Studio   | 5555 | http://localhost:5555         |
| PostgreSQL      | 5432 | postgresql://localhost:5432   |

## What to Build Next

Now that you have the project set up, here are suggested next steps:

### Immediate Next Steps

1. **Connect Backend to Database:**
   - Import `PrismaClient` in `apps/backend/src/index.ts`
   - Replace mock data with actual database queries
   - Test CRUD operations

2. **Build Frontend UI:**
   - Create product listing page
   - Implement shopping cart component
   - Add checkout flow
   - Connect to backend API using fetch/axios

3. **Add Authentication:**
   - Implement user registration/login
   - Add JWT or session-based auth
   - Protect API routes

4. **Enhance API:**
   - Add product endpoints (GET, POST, PUT, DELETE)
   - Implement search and filtering
   - Add pagination
   - Implement proper error handling

### Learning Resources

- **TypeScript:** [typescriptlang.org/docs](https://www.typescriptlang.org/docs/)
- **React:** [react.dev](https://react.dev/)
- **Vite:** [vitejs.dev/guide](https://vitejs.dev/guide/)
- **Express:** [expressjs.com](https://expressjs.com/)
- **Prisma:** [prisma.io/docs](https://www.prisma.io/docs/)
- **PostgreSQL:** [postgresql.org/docs](https://www.postgresql.org/docs/)

## Project Information

**Project:** Shopping Cart & Ordering System
**Architecture:** TypeScript Monorepo with npm workspaces
**Node Version:** >= 18.0.0
**Package Manager:** npm >= 9.0.0
**Database:** PostgreSQL >= 14.0

**Tech Stack:**
- Frontend: React 18 + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL + Prisma ORM
- Code Quality: ESLint + Prettier

---

**Happy coding!** If you run into issues, check the [Troubleshooting](#troubleshooting) section or reach out to the team.
