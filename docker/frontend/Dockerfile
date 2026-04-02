# ─── Stage 1: Builder ─────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# VITE_* vars are baked into the JS bundle at build time — must be passed as ARG
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

ARG VITE_STRIPE_PUBLISHABLE_KEY
ENV VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY

# Copy workspace manifests for layer-cache efficiency
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-utils/package.json ./packages/shared-utils/
COPY apps/frontend/package.json ./apps/frontend/

RUN npm ci

# Copy source
COPY tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/frontend/ ./apps/frontend/

# Build shared packages first (frontend imports from them)
RUN npm run build -w @shared/shared-types
RUN npm run build -w @shared/shared-utils

# Vite build — outputs to apps/frontend/dist/
RUN npm run build -w @goemu/frontend


# ─── Stage 2: Nginx ───────────────────────────────────────────────────────────
FROM nginx:1.27-alpine

COPY --from=builder /app/apps/frontend/dist /usr/share/nginx/html
COPY docker/frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
