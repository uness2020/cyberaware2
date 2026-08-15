# Deployment Guide

This document covers production deployment for CyberAware (on-prem / self-hosted).

## Prerequisites

- Docker 20.10+ and Docker Compose v2
- A PostgreSQL-compatible database (or the bundled one from compose)
- Node.js 20 for local builds (optional)

## Quick start with Docker Compose

The repository ships with `docker-compose.yml` that provisions both PostgreSQL and the app.

```bash
# 1. Set secrets
cp .env.example .env

# 2. Adjust the values you need
#   - DATABASE_URL (used locally; compose builds its own internally)
#   - JWT_SECRET / JWT_REFRESH_SECRET (MUST be random, e.g. `openssl rand -hex 32`)
#   - NEXT_PUBLIC_APP_URL

# 3. Build and start
docker compose up -d --build
```

The app is exposed on `http://localhost:3000`. Database runs on `localhost:5432`.

On first start, `prisma db push` syncs the schema and then `server.js` (Next.js standalone) boots.

### Environment variables used by compose

| Variable               | Default                      | Purpose                                   |
| ---------------------- | ---------------------------- | ----------------------------------------- |
| `POSTGRES_USER`        | `cyberaware`                 | DB user                                   |
| `POSTGRES_PASSWORD`    | `cyberaware`                 | DB password (change in prod)              |
| `POSTGRES_DB`          | `cyberaware`                 | DB name                                   |
| `JWT_SECRET`           | insecure default             | Access-token signing (change in prod)     |
| `JWT_REFRESH_SECRET`   | insecure default             | Refresh-token signing (change in prod)    |
| `NEXT_PUBLIC_APP_URL`  | `http://localhost:3000`      | Canonical app URL (used for redirects)    |
| `AI_PROVIDER`          | `LOCAL`                      | `LOCAL` / `OPENAI` / `ANTHROPIC` / `GOOGLE` |
| `OPENAI_API_KEY`       | –                            | Required when `AI_PROVIDER=OPENAI`        |
| `ANTHROPIC_API_KEY`    | –                            | Required when `AI_PROVIDER=ANTHROPIC`     |
| `GEMINI_API_KEY`       | –                            | Required when `AI_PROVIDER=GOOGLE`        |
| `OIDC_ISSUER`          | –                            | Enables SSO OIDC                          |
| `OIDC_CLIENT_ID`       | –                            | SSO client id                             |
| `OIDC_CLIENT_SECRET`   | –                            | SSO client secret                         |
| `STRIPE_SECRET_KEY`    | –                            | Enables Stripe billing                    |
| `STRIPE_PRICE_ID`      | –                            | Recurring per-seat price                  |
| `STRIPE_WEBHOOK_SECRET`| –                            | Webhook signing secret                    |
| `MARKETPLACE_CATALOG_URL` | –                         | Override built-in marketplace catalog     |

## Local (non-Docker) production build

```bash
npm ci
npx prisma generate
npm run build
npm start   # expects DATABASE_URL to be set
```

Run `npx prisma db push` against the target database before first `npm start`.

## Stripe billing

1. Create a product + recurring price in the Stripe dashboard.
2. Set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`.
3. Point the webhook endpoint to `https://<your-host>/api/billing/webhook`.
4. Admins can subscribe from **Settings → Billing (Stripe)**.

## SSO / OIDC

1. Register a client (authorization code flow) at your IdP with redirect URI
   `https://<your-host>/api/auth/sso/callback`.
2. Set `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`.
3. The login page shows **Sign in with SSO**. New users are auto-provisioned
   (role `OIDC_DEFAULT_ROLE`, default `USER`; tenant `OIDC_TENANT_ID` or first tenant).

## SCIM 2.0

SCIM endpoints live under `/api/scim/v2`:

- `GET/POST /api/scim/v2/Users`
- `GET/PUT/PATCH/DELETE /api/scim/v2/Users/{id}`
- `GET/POST /api/scim/v2/Groups`
- `GET/PUT/DELETE /api/scim/v2/Groups/{id}`

Authenticate with `Authorization: Bearer cak_...` using an API key created in
**Settings → Public API keys**. Configure your IdP's SCIM provisioning to point at
`https://<your-host>/api/scim/v2`.

## Public API

Read-only endpoints under `/api/public/*` (`/courses`, `/quizzes`, `/certificates`, `/teams`)
are authenticated with API keys (`Authorization: Bearer cak_...`).

## Networking & TLS

Place the app behind a reverse proxy (Caddy / nginx / Traefik) for TLS. Keep the
Stripe/OIDC redirect URIs aligned with the public URL set in `NEXT_PUBLIC_APP_URL`.

## Backups

Back up the PostgreSQL volume (`docker compose` volume `pg-data`) or run
`pg_dump` against the database. Restore with `pg_restore`.
