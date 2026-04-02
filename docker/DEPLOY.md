# GoEmu Staging — Deployment Guide

**Staging URL:** https://goemu-staging.emutel.net

---

## Prerequisites

### Docker host
```bash
docker --version        # 24+
docker compose version  # 2.x (Compose plugin, not standalone)
```

Open firewall ports:
```bash
ufw allow 80/tcp
ufw allow 443/tcp
```

### Cloudflare DNS
Add an **A record** in the `emutel.net` zone:

| Name | Type | Value | Proxy |
|------|------|-------|-------|
| `goemu-staging` | A | `<host public IP>` | DNS only (grey cloud) |

> Traefik handles TLS directly — keep Cloudflare proxy off for this record.

### Cloudflare API Token
Create at **dash.cloudflare.com → Profile → API Tokens → Create Token**

- Use the "Edit zone DNS" template
- Scope to Zone → `emutel.net` only
- Copy the token — you only see it once

---

## First-time Setup

### 1. Clone the repo
```bash
git clone <repo-url> /opt/goemu
cd /opt/goemu
git checkout dev
```

### 2. Create `docker/.env`
```bash
cp docker/.env.example docker/.env
nano docker/.env
```

Fill in:
```env
DOMAIN=goemu-staging.emutel.net
ACME_EMAIL=ops@emutel.com.au
CF_DNS_API_TOKEN=<your token>

POSTGRES_USER=goemu
POSTGRES_PASSWORD=<strong password>
POSTGRES_DB=goemu

REDIS_PASSWORD=<strong password>
```

### 3. Configure `.env.production`
This file holds all app secrets. Fill in real values — do **not** commit secrets.

```bash
nano .env.production
```

Required variables:
```env
SESSION_SECRET=<generate below>
SPLYNX_API_URL=https://your-splynx-instance.com/api/2.0
SPLYNX_API_KEY=<key>
SPLYNX_API_SECRET=<secret>
```

Optional but recommended:
```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
LEAPTEL_API_BASE=https://api.wholesaler.leaptel.com.au/api/v1/wholesaler
LEAPTEL_USER=<user>
LEAPTEL_PASS=<pass>
SMTP_HOST=<host>
SMTP_PORT=587
SMTP_USER=<user>
SMTP_PASS=<pass>
SMTP_FROM=noreply@emutel.com.au
```

Generate `SESSION_SECRET`:
```bash
openssl rand -base64 32
```

---

## Deploy

```bash
cd /opt/goemu/docker
docker compose up -d --build
```

This will:
1. Build the backend image (compiles TypeScript, generates Prisma client)
2. Build the frontend image (Vite bundle baked with `VITE_API_URL`)
3. Start postgres + redis, wait for health checks
4. Start backend — runs `prisma migrate deploy` then the server
5. Start frontend nginx
6. Start Traefik — provisions TLS cert via Cloudflare DNS challenge (~30s)

---

## Verify

```bash
# All 5 containers should be Up
docker compose ps

# Watch backend startup (migrations + server ready log)
docker compose logs -f backend

# Watch Traefik obtain the certificate
docker compose logs -f traefik
```

Then open https://goemu-staging.emutel.net — you should get a valid cert and the app.

---

## Redeploying after a code change

```bash
cd /opt/goemu
git pull

cd docker
docker compose up -d --build
```

Compose will rebuild only changed images and restart affected containers. Postgres and Redis data are preserved in named volumes.

---

## Useful commands

```bash
# Tail all logs
docker compose logs -f

# Restart a single service without rebuild
docker compose restart backend

# Open a shell in the backend container
docker compose exec backend sh

# Run a manual Prisma migration check
docker compose exec backend node_modules/.bin/prisma migrate status

# Stop everything (data volumes preserved)
docker compose down

# Nuclear — stop and delete all volumes (destroys database)
docker compose down -v
```

---

## Troubleshooting

**Certificate not issuing**
- Check `docker compose logs traefik` for ACME errors
- Confirm the A record is live: `dig goemu-staging.emutel.net`
- Confirm the API token has DNS edit permission on `emutel.net`
- Let's Encrypt rate limit: 5 duplicate certs per week — don't recreate the `traefik-certs` volume unnecessarily

**Backend failing to start**
- Usually a missing required env var — check `docker compose logs backend`
- Confirm `.env.production` has `SESSION_SECRET`, `SPLYNX_API_URL`, `SPLYNX_API_KEY`, `SPLYNX_API_SECRET`

**Database connection refused**
- Postgres healthcheck may still be running — wait 30s and check `docker compose ps`
- Confirm `POSTGRES_USER`/`POSTGRES_PASSWORD`/`POSTGRES_DB` match between `docker/.env` and what the backend receives

**CORS errors in browser**
- `CORS_ORIGIN` is set automatically to `https://${DOMAIN}` by docker-compose — no manual action needed
