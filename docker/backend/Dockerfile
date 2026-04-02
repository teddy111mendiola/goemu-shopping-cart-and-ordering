# ─── Stage 1: Builder ─────────────────────────────────────────────────────────
# Install all deps, compile shared packages + backend, generate Prisma client
FROM node:20-alpine AS builder

RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy workspace manifests first for layer-cache efficiency
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-utils/package.json ./packages/shared-utils/
COPY apps/backend/package.json ./apps/backend/

RUN npm ci

# Copy remaining source
COPY tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/backend/ ./apps/backend/
COPY prisma/ ./prisma/

# Build shared packages (backend dist depends on their dist/)
RUN npm run build -w @shared/shared-types
RUN npm run build -w @shared/shared-utils

# Generate Prisma client before compiling backend
RUN npx prisma generate

# Compile backend TypeScript → dist/
RUN npm run build -w @goemu/backend


# ─── Stage 2: Production ──────────────────────────────────────────────────────
FROM node:20-alpine

RUN apk add --no-cache dumb-init openssl

WORKDIR /app
ENV NODE_ENV=production

# Production deps only (express, axios, ioredis, etc.)
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-utils/package.json ./packages/shared-utils/
COPY apps/backend/package.json ./apps/backend/
RUN npm ci --omit=dev

# Shared package built output (workspace symlinks resolve to these)
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/shared-utils/dist ./packages/shared-utils/dist

# Backend compiled output
COPY --from=builder /app/apps/backend/dist ./apps/backend/dist

# Prisma schema + migrations (needed for `prisma migrate deploy` at startup)
COPY --from=builder /app/prisma ./prisma

# Prisma generated client (engine binary baked at build time, skips generate at runtime)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Prisma CLI — needed only to run `migrate deploy` at startup
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/node_modules/.bin/prisma ./node_modules/.bin/prisma

COPY docker/backend/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 3002

ENTRYPOINT ["dumb-init", "--", "/bin/sh", "./entrypoint.sh"]
