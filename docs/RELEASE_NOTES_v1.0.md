# Release Notes — v1.0-demo

**Release date:** 2026-06-11  
**Status:** Demo-ready (1–10 concurrent users)

---

## What's Included

### Core Platform
- Multi-user cargo loading optimizer with full RBAC (Admin / Manager / User)
- Container and item catalog management
- Shipment management with lifecycle status (DRAFT → OPTIMIZED → CONFIRMED → SHIPPED)

### Optimization Engine
- 3D bin-packing algorithm with physical constraint enforcement
- Rotation support (up to 6 orientations per item)
- Constraint handling: `keepUpright`, `canStack`, `stackLimit`, `fragile`, `heavy`, `deliveryOrder` LIFO
- Volume utilization scoring
- Weight distribution calculation (Left/Right, Front/Rear)
- Multi-container shipments (splits overflow across additional containers)

### Risk Analysis
- 4-axis risk scoring: Weight Balance · Center of Gravity · Stack Safety · Constraint Safety
- Composite risk score (0–100) with SAFE / WARNING / DANGEROUS classification
- Per-plan risk notes and recommendations generated server-side

### 3D Visualization
- Interactive WebGL viewer (Three.js + React Three Fiber)
- Orbit controls: rotate, zoom, pan
- Item color modes: type-based, weight-based, default
- Center of Gravity marker overlay
- Weight heatmap mode
- Loading sequence playback with step controls and progress bar
- Fragile item highlighting

### Reporting & Export
- Executive Summary card with risk badge, 4 KPIs, recommendations
- PDF export: 4-page dark-themed report (cover, analysis, item list, loading sequence)
- Excel export: 4-sheet workbook (Summary, Items, Loading Plan, Loading Sequence)
- Report snapshots: save named snapshots and compare metrics across versions (delta display)
- Share links: public read-only access via token, 7-day TTL, revocable

### Security
- JWT authentication with 15-minute access tokens
- httpOnly refresh tokens in cookies (`sameSite: none` for cross-domain deployment)
- Brute-force protection: 5 failures → 15-minute account lockout (in-memory)
- RBAC with role hierarchy: ADMIN ≥ MANAGER ≥ USER
- Audit log: all auth events, CRUD operations, IP + user-agent recorded
- Rate limiting: 100 req/min global, 5 req/min on auth endpoints
- CORS: explicit origin allowlist, credentials mode, no wildcard

### Automated Testing
- **144 tests total: 144 passing**
  - Backend unit: 70 tests (Auth, Risk Calculator, Packing Algorithm, Reports service)
  - Frontend unit: 74 tests (8 component test suites, Vitest + React Testing Library)
  - Backend E2E: Supertest against mocked NestJS app
  - Playwright E2E: 4 spec files (auth, rbac, loadplan, reports) — CI-ready

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, React Router 6, Zustand, Tailwind CSS |
| 3D | Three.js 0.160, @react-three/fiber 8, @react-three/drei 9 |
| Backend | NestJS 10, Passport JWT, class-validator |
| ORM | Prisma 5 (PostgreSQL) |
| Auth | JWT (15m access) + httpOnly cookie refresh (7d) |
| PDF | pdfkit (multi-page, dark-themed) |
| Excel | exceljs (4-sheet workbook) |
| Testing | Jest 29, ts-jest, Supertest, Vitest 4, RTL, Playwright |
| Hosting | Vercel (frontend) + Render (backend) |

---

## Performance

| Metric | Value |
|--------|-------|
| Initial JS bundle (gzip) | ~88 KB (down from 352 KB before lazy-loading) |
| Three.js chunk | 884 KB — lazy-loaded only on Load Plan page |
| Lighthouse target | LCP < 2s on Vercel CDN (code-split) |
| Backend cold start (Render free) | 30–60 seconds |
| API response (warm) | < 200ms typical |

---

## Deployment

| Component | Platform | Notes |
|-----------|----------|-------|
| Frontend | Vercel | CDN-distributed, SPA routing via vercel.json |
| Backend | Render (free) | Node 20, spins down after 15 min idle |
| Database | External PostgreSQL | Supabase / Neon / any provider |

See [docs/RENDER_SETUP.md](RENDER_SETUP.md) for step-by-step instructions.

---

## Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@cargo.com | Admin1234! |
| Manager | manager@cargo.com | Manager1234! |
| User | demo@cargo.com | User1234! |

> Seeded via `npm run db:seed --workspace=backend`. Uses `upsert` — safe to re-run.

---

## Database

**12 tables across 5 migrations:**

```
users                 refresh_tokens        audit_logs
containers            items
shipments             shipment_items        shipment_containers
loading_plans         loading_plan_items
report_snapshots      shared_reports
```

---

## Known Limitations

| # | Limitation | Impact | Mitigation |
|---|-----------|--------|-----------|
| 1 | Render free tier cold start (30–60s) | First request after idle is slow | Ping `/health` 30 min before demo |
| 2 | Brute-force protection is in-memory | Resets on server restart; doesn't share across instances | Acceptable for demo; use Redis for production |
| 3 | No Redis / distributed cache | Brute-force and rate-limit state not shared | Single-instance only at this scale |
| 4 | No real-time collaboration | Two users editing same shipment may conflict | Out of scope for v1 |
| 5 | vendor-three chunk is 884 KB | Large download on first Load Plan visit | Lazy-loaded; only downloaded once per session |
| 6 | No email notifications | No password reset via email | Manual reset via admin or DB |
| 7 | No multi-tenancy | All users share one DB namespace | Design for single-org demo |
| 8 | PDF generation is synchronous | Large plans may take 3–8s | Acceptable for demo |
| 9 | Seed resets demo account passwords | Re-seeding changes passwords back to defaults | Document this behaviour |

---

## Security Posture for Demo

- ✅ No secrets in repository
- ✅ httpOnly cookies (no localStorage token storage)
- ✅ Cross-domain cookie: `sameSite: none` + `secure: true`
- ✅ CORS: explicit allowlist, no wildcard
- ✅ Helmet security headers (CSP, HSTS, etc. in production)
- ✅ Rate limiting on all endpoints
- ✅ Audit log for all auth events
- ✅ Shared reports: token-based, revocable, 7-day TTL
- ⚠️ Brute-force: in-memory only (fine for demo, not HA-ready)
- ⚠️ No HTTPS enforcement at app level (handled by Render/Vercel TLS)

---

## Changelog Since Phase 1

| Phase | What Was Built |
|-------|---------------|
| 1–3 | Project scaffold, DB schema, containers/items CRUD, basic auth |
| 4 | Optimization engine: 3D bin-packing, rotations, physical constraints |
| 5 | Auth hardening: JWT, refresh tokens, RBAC, brute-force, audit logs |
| 6 | Risk engine: weight balance, CoG, stack safety, constraint safety |
| 6.5 | 3D Visualization: WebGL viewer, CoG marker, heatmap, sequence playback |
| 7 | Reports: PDF, Excel, snapshots, compare, share links |
| 8 | Automated testing: 144 tests across backend + frontend |
| 9 | Dockerization: multi-stage builds, Docker Compose, GitHub Actions CI/CD |
| 9.5 | Vercel/Render prep: cross-domain cookies, bundle optimization, lazy loading |
| 10 | Final release: release notes, production verification, demo runbook |
