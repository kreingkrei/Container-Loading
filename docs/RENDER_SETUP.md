# Render Backend Setup Guide

## Step-by-Step (Free Tier)

### 1. Create a New Web Service

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repository
3. Configure:

| Field | Value |
|-------|-------|
| **Name** | `cargo-loading-backend` |
| **Region** | Singapore (or nearest to your users) |
| **Branch** | `main` |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install && npm run db:generate && npm run build` |
| **Start Command** | `npm run db:migrate:deploy && npm run start:prod` |

### 2. Set Environment Variables

In **Settings → Environment**, add:

```
NODE_ENV          = production
PORT              = 3001
DATABASE_URL      = postgresql://user:pass@host:5432/dbname
JWT_ACCESS_SECRET = <generate: openssl rand -hex 32>
JWT_REFRESH_SECRET= <generate: openssl rand -hex 32>
CORS_ORIGIN       = https://<your-vercel-app>.vercel.app
REPORT_COMPANY_NAME = Cargo Loading Optimizer
```

> **DATABASE_URL** — use your existing PostgreSQL URL (e.g. from Supabase, Railway, Neon, or any Postgres provider).

### 3. Health Check

In **Settings → Health & Alerts**:
- **Health Check Path**: `/api/v1/health`

### 4. Seed Demo Data (first deploy only)

After first deploy, open the **Shell** tab in Render dashboard:

```bash
npm run db:seed
```

This creates the three demo users. Only run once — subsequent runs are idempotent (seed checks for existing users before inserting).

---

## Vercel Frontend Setup

### 1. Import Project

1. Go to [vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repository
3. Configure:

| Field | Value |
|-------|-------|
| **Framework Preset** | Vite |
| **Root Directory** | `frontend` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |

### 2. Environment Variables

In **Settings → Environment Variables**:

```
VITE_API_BASE_URL = https://cargo-loading-backend.onrender.com/api/v1
```

> Replace `cargo-loading-backend` with your actual Render service name.

### 3. SPA Routing

The `frontend/vercel.json` file handles SPA routing automatically:
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```
No additional configuration needed.

---

## Update CORS After Getting Vercel URL

Once Vercel gives you a URL (e.g. `https://cargo-loading-abc123.vercel.app`):

1. Go back to Render → **Environment**
2. Update `CORS_ORIGIN` to your exact Vercel URL
3. Redeploy backend (or it picks up automatically)

---

## Free Tier Limitations

| Platform | Limitation |
|----------|------------|
| Render | Spins down after 15 min inactivity; cold start ~30–60s |
| Render | 750 free hours/month (one service running all month ≈ 720h) |
| Vercel | 100GB bandwidth/month, unlimited deploys |
| Postgres | Use external provider (Supabase free: 500MB, Neon free: 10 projects) |

---

## Recommended External Postgres (Free)

| Provider | Free Tier | Connection Limit |
|----------|-----------|-----------------|
| [Supabase](https://supabase.com) | 500MB, 2 projects | 60 concurrent |
| [Neon](https://neon.tech) | 10 projects, 3GB | 100 concurrent |
| [Railway](https://railway.app) | $5 credit/month | varies |

For a demo with 1–10 users, any of these works fine.
