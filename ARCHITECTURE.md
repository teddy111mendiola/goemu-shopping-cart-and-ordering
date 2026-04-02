# Architecture

## High-Level Overview

```
┌──────────────┐     ┌──────────────────┐     ┌─────────────┐
│   React App  │────▶│  Express API     │────▶│   Splynx    │
│   (Vite)     │     │  (Node.js)       │     │   REST API  │
│              │     │                  │     │             │
│  - Cart/Shop │     │  - Auth          │     │  - Customers│
│  - Portal    │     │  - Splynx proxy  │     │  - Tariffs  │
│              │     │  - Stripe hooks  │     │  - Services │
└──────────────┘     └────────┬─────────┘     │  - Invoices │
                              │               └─────────────┘
                              │
                     ┌────────▼─────────┐
                     │     Stripe       │
                     │                  │
                     │  - SetupIntents  │
                     │  - Webhooks      │
                     │  - Customers     │
                     └──────────────────┘
```

## Why a Backend Layer?

The Express API sits between React and Splynx for several reasons:

1. **Security** — Splynx API keys never touch the browser
2. **Stripe webhooks** — Need a server endpoint to receive payment confirmations
3. **Business logic** — Orchestrate multi-step flows (create Splynx customer → create Stripe customer → attach payment method → provision service)
4. **Abstraction** — If we swap Splynx for another backend later (which is planned), only the API layer changes, not the frontend
5. **Auth** — Handle customer login sessions server-side

## Data Flow: New Customer Signup

```
1. Customer browses plans          → GET /api/plans (Express → Splynx tariffs API)
2. Customer fills in details       → Frontend form
3. Customer enters payment         → Stripe Elements (frontend ↔ Stripe direct)
4. Frontend sends signup request   → POST /api/signup
5. Express creates Splynx customer → Splynx API: POST /customers
6. Express creates Stripe customer → Stripe API: create customer + attach PaymentMethod
7. Express links Stripe to Splynx  → Splynx API: update customer billing
8. Express provisions service      → Splynx API: POST /customers/{id}/services
9. Return success to frontend      → Customer sees confirmation
```

## Data Flow: Customer Portal Login

```
1. Customer enters credentials     → POST /api/auth/login
2. Express validates against Splynx → Splynx API: customer auth endpoint
3. Express issues session/JWT      → Returned to frontend
4. Frontend loads dashboard        → GET /api/portal/services (authenticated)
5. Express fetches from Splynx     → Splynx API: customer services, invoices etc.
```

## Deployment

```
┌─────────────────────────────────────────┐
│           Proxmox VM                    │
│                                         │
│  ┌─────────────────────────────────┐    │
│  │      Docker Compose             │    │
│  │                                 │    │
│  │  ┌───────────┐  ┌───────────┐  │    │
│  │  │ frontend  │  │  backend  │  │    │
│  │  │ (nginx)   │  │ (node)    │  │    │
│  │  │ :80/:443  │  │ :3001     │  │    │
│  │  └───────────┘  └───────────┘  │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

- Frontend built as static files, served by nginx
- Backend runs as a Node.js process
- Nginx reverse-proxies `/api/*` to the backend container
- All behind your existing reverse proxy / firewall as appropriate

## Key Design Principles

- **Splynx is the source of truth** — Don't duplicate data. Always read from Splynx.
- **Backend handles all secrets** — No API keys in the frontend. No direct Splynx calls from the browser.
- **Stripe handles all card data** — We never see or store card numbers. Use Stripe Elements and SetupIntents.
- **Build for replacement** — The customer portal will eventually talk to a different backend system, so keep the API interface clean and well-documented.
