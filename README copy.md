# Splynx Customer Portal & Cart System — Developer Onboarding

Welcome! This repo contains everything you need to get started building our Splynx-integrated customer portal and online ordering system.

## What We're Building

Two products that share a codebase:

1. **Cart / Online Order System** — A public-facing storefront where new customers can browse available plans, select a service, enter their details, pay via Stripe, and get provisioned in Splynx automatically.

2. **Customer Portal** — An authenticated area where existing customers can view their subscriptions/services, run basic diagnostics, view order history and status, and manage their billing details.

Both are backed by **Splynx** as the source of truth for customers, services, and billing — with a **Node/Express API layer** sitting between the frontend and Splynx.

## Tech Stack

| Layer        | Technology                        |
| ------------ | --------------------------------- |
| Frontend     | React (Vite) + TypeScript         |
| Backend      | Node.js + Express + TypeScript    |
| Payments     | Stripe (Elements / SetupIntents)  |
| ISP Backend  | Splynx (via REST API)             |
| Deployment   | Docker Compose on Proxmox VM      |
| Source Control | GitHub                          |

## Repo Structure

```
├── README.md                  ← You are here
├── docs/
│   ├── ARCHITECTURE.md        ← System architecture & data flow
│   ├── ORDER_WORKFLOWS.md     ← Order lifecycle, status machines, exception handling
│   ├── SPLYNX_API.md          ← Splynx API reference & gotchas
│   ├── STRIPE_INTEGRATION.md  ← Stripe integration guide
│   ├── ENVIRONMENT.md         ← Environment variables & credentials
│   └── MILESTONES.md          ← MVP scope & milestones
├── examples/
│   └── splynx-api-examples.ts ← Quick Splynx API call examples
├── frontend/                  ← React (Vite) app (you'll scaffold this)
├── backend/                   ← Express API (you'll scaffold this)
├── docker-compose.yml         ← Dev environment
└── .env.example               ← Template for env vars
```

## Day One Checklist

- [ ] Read this README fully
- [ ] Read `docs/ARCHITECTURE.md` to understand the system
- [ ] Read `docs/ORDER_WORKFLOWS.md` to understand the order lifecycle
- [ ] Read `docs/MILESTONES.md` to understand priorities
- [ ] Copy `.env.example` to `.env` and fill in your credentials
- [ ] Scaffold the frontend: `npm create vite@latest frontend -- --template react-ts`
- [ ] Scaffold the backend: set up Express + TypeScript in `backend/`
- [ ] Get a basic "list available plans" page working (frontend calls backend, backend calls Splynx API)
- [ ] Push your first commit

## Key Contacts

| Who          | Role                | Contact       |
| ------------ | ------------------- | ------------- |
| Mark         | Project Lead / Architect | [TODO: add] |

## Communication

- Daily standup: [TODO: time/channel]
- Questions: [TODO: Slack/Teams channel]
- Code reviews: GitHub PRs — don't merge to `main` without review
