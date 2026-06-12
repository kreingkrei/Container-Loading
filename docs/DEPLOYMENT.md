# Deployment Guide

## Prerequisites

- Docker ≥ 24 and Docker Compose ≥ 2.20
- Node.js 20 (for local development)
- PostgreSQL 16 (for local development without Docker)

---

## Quick Start (Docker Compose)

```bash
# 1. Clone the repo
git clone <repo-url>
cd cargo-loading-optimizer

# 2. Create .env from example
cp .env.example .env
# Edit .env — change passwords and secrets before deploying

# 3. Build and start all services
docker compose build
docker compose up -d

# 4. Verify services are healthy
docker compose ps
curl http://localhost:3001/api/v1/health

# 5. Open frontend
open http://localhost:80
```

---

## Environment Setup

### Required environment variables

Copy `.env.example` → `.env` and fill in all values:

| Variable | Description | Example |
|----------|-------------|---------|
| `POSTGRES_USER` | DB user | `cargo_user` |
| `POSTGRES_PASSWORD` | DB password | *(use a strong password)* |
| `POSTGRES_DB` | DB name | `cargo_loading_db` |
| `DATABASE_URL` | Full Postgres connection string | `postgresql://user:pass@postgres:5432/db` |
| `JWT_ACCESS_SECRET` | JWT signing key (≥64 chars) | *(generate with `openssl rand -hex 32`)* |
| `JWT_REFRESH_SECRET` | JWT refresh signing key (≥64 chars) | *(generate with `openssl rand -hex 32`)* |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:80` |
| `REPORT_COMPANY_NAME` | Appears on PDF report headers | `My Company` |
| `VITE_API_BASE_URL` | Frontend API URL (empty = nginx proxy) | *(leave empty for docker-compose)* |

### Generate secrets

```bash
# Generate JWT secrets (run twice, use different values for each)
openssl rand -hex 32
```

### Backend .env (local dev without Docker)

```bash
cp backend/.env.example backend/.env
# Edit backend/.env — set DATABASE_URL to your local Postgres instance
```

### Frontend .env (local dev without Docker)

```bash
cp frontend/.env.example frontend/.env
# VITE_API_BASE_URL=http://localhost:3001/api/v1
```

---

## Running in Development (without Docker)

```bash
# Start both backend and frontend with hot-reload
npm run dev

# Or individually:
npm run dev:backend   # NestJS on :3001
npm run dev:frontend  # Vite on :5173
```

---

## Database Operations

```bash
# Generate Prisma client after schema changes
npm run db:generate --workspace=backend

# Run all pending migrations (development)
npm run db:migrate --workspace=backend

# Apply migrations in production (safe, no data loss)
npm run db:migrate:deploy --workspace=backend

# Seed demo data (creates admin, manager, user accounts)
npm run db:seed --workspace=backend

# Open Prisma Studio (DB GUI)
npm run db:studio --workspace=backend

# Reset database (DANGER — drops all data, re-runs migrations + seed)
npm run db:reset --workspace=backend
```

### Demo credentials (after seeding)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@cargo.com | Admin1234! |
| Manager | manager@cargo.com | Manager1234! |
| User | demo@cargo.com | User1234! |

---

## Running Tests

```bash
# All unit tests (backend + frontend)
npm test

# Backend unit tests only
npm run test:backend

# Frontend unit tests only
npm run test:frontend

# Backend + frontend + E2E (Playwright)
npm run test:all

# Playwright E2E (requires running dev server)
npm run test:e2e

# With coverage
npm run test:backend:cov
npm run test:frontend:cov
```

See [docs/TESTING.md](TESTING.md) for full testing documentation.

---

## Building for Production

```bash
# Build both backend and frontend
npm run build

# Backend only (outputs to backend/dist/)
npm run build --workspace=backend

# Frontend only (outputs to frontend/dist/)
npm run build --workspace=frontend
```

---

## Docker Commands

```bash
# Build all images
docker compose build

# Build with no cache
docker compose build --no-cache

# Start all services in background
docker compose up -d

# View logs
docker compose logs -f
docker compose logs -f backend

# Stop all services (keeps volumes/data)
docker compose down

# Stop and remove volumes (DANGER — deletes all DB data)
docker compose down -v

# Rebuild and restart a single service
docker compose up -d --build backend

# Run one-off DB seed against the running container
docker compose exec backend node_modules/.bin/ts-node prisma/seed.ts
```

---

## Health Checks

| Service | Endpoint | Expected |
|---------|----------|---------|
| Backend | `GET /api/v1/health` | `{"status":"ok","database":"connected"}` |
| Frontend | `GET http://localhost:80` | nginx 200 |
| Database | `pg_isready -U user -d db` | accepting connections |

```bash
# Check backend health
curl http://localhost:3001/api/v1/health

# Check all service statuses
docker compose ps
```

---

## Architecture (Docker Compose)

```
┌─────────────┐    port 80     ┌─────────────────────────────┐
│   Browser   │ ─────────────► │  Frontend (nginx)           │
└─────────────┘                │  - Serves /dist/            │
                               │  - Proxies /api/ → backend  │
                               └────────────┬────────────────┘
                                            │ proxy /api/
                               ┌────────────▼────────────────┐
                               │  Backend (NestJS)  :3001    │
                               │  - REST API                 │
                               │  - JWT auth                 │
                               │  - Reports / PDF / Excel    │
                               └────────────┬────────────────┘
                                            │ TCP 5432
                               ┌────────────▼────────────────┐
                               │  PostgreSQL 16    :5432     │
                               │  volume: postgres_data      │
                               └─────────────────────────────┘
```

---

## Troubleshooting

### Backend fails to start
```bash
# Check logs
docker compose logs backend

# Common causes:
# 1. DATABASE_URL wrong → check postgres container is healthy
docker compose ps postgres

# 2. Migration failed → run manually
docker compose exec backend node_modules/.bin/prisma migrate deploy

# 3. Port 3001 in use → change PORT in .env
```

### Frontend shows blank page
```bash
# Check nginx config
docker compose exec frontend nginx -t

# Check backend is reachable from frontend container
docker compose exec frontend wget -qO- http://backend:3001/api/v1/health
```

### Database connection refused
```bash
# Check postgres is accepting connections
docker compose exec postgres pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}

# Check DATABASE_URL matches POSTGRES_* vars
docker compose exec backend printenv DATABASE_URL
```

### Prisma migration issues
```bash
# Check migration status
docker compose exec backend node_modules/.bin/prisma migrate status

# If database is ahead of migrations (shouldn't happen with deploy):
docker compose exec backend node_modules/.bin/prisma migrate resolve --applied "migration_name"
```

### CORS errors in browser
```bash
# Make sure FRONTEND_URL in .env matches the browser's origin exactly
# (protocol + host + port, no trailing slash)
# e.g. FRONTEND_URL=http://myserver.com:80
```

---

## Security Checklist Before Production

- [ ] Change `POSTGRES_PASSWORD` to a strong, unique password
- [ ] Generate `JWT_ACCESS_SECRET` with `openssl rand -hex 32` (≥64 chars)
- [ ] Generate `JWT_REFRESH_SECRET` with a different `openssl rand -hex 32`
- [ ] Set `NODE_ENV=production` in backend environment
- [ ] Set `FRONTEND_URL` to your actual domain (no wildcards)
- [ ] Run behind a reverse proxy (Nginx/Caddy) with TLS/HTTPS
- [ ] Restrict Postgres port 5432 — do NOT expose it to the public internet
- [ ] Restrict backend port 3001 — only nginx should access it internally
- [ ] Enable firewall — only expose port 80 (and 443 for HTTPS)
- [ ] Rotate demo user passwords or delete demo accounts after seeding
- [ ] Back up `postgres_data` volume regularly
- [ ] Set up log rotation / monitoring for production containers

---

## CI/CD

GitHub Actions workflows are in `.github/workflows/`:

| Workflow | Trigger | Does |
|----------|---------|------|
| `ci.yml` | Push to main/develop, PRs | Install → Build → Unit Tests → E2E (main only) |
| `docker.yml` | Push to main, PRs | Build Docker images (verify they compile) |

See `.github/workflows/` for configuration details.
