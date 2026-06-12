# Cargo Loading Optimizer

A full-stack web application for 3D container loading optimization. Plan, visualize, and optimize how cargo items are arranged inside shipping containers or trucks.

## Features

- **Dashboard** — KPI summary, recent load plans, utilization stats
- **Shipment Management** — Create, edit, and manage shipments
- **Container Templates** — Define container/truck dimensions and weight limits
- **Item Catalog** — Manage cargo items with dimensions, weight, and stacking rules
- **3D Optimization** — Guillotine-cut bin-packing algorithm for efficient loading
- **3D Viewer** — Interactive Three.js visualization with orbit, zoom, and pan
- **Load Plan Summary** — Loaded vs. not-loaded items, volume and weight utilization

## Tech Stack

| Layer    | Technology                                      |
| -------- | ----------------------------------------------- |
| Frontend | React 18, Vite, TailwindCSS, Zustand, React Three Fiber |
| Backend  | NestJS, TypeScript, Prisma ORM                  |
| Database | PostgreSQL                                      |

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm 9+

## Quick Start

### 1. Clone & Install

```bash
git clone <repo-url>
cd Container-Loading
npm install          # install root + workspace deps
```

### 2. Configure Environment

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env and set your DATABASE_URL

# Frontend
cp frontend/.env.example frontend/.env
```

### 3. Setup Database

```bash
cd backend

# Generate Prisma client
npm run db:generate

# Run migrations (creates tables)
npm run db:migrate

# Seed with sample data
npm run db:seed
```

### 4. Run Development Servers

```bash
# From root — runs both frontend and backend
npm run dev

# Or individually:
npm run dev:backend    # http://localhost:3001/api/v1
npm run dev:frontend   # http://localhost:5173
```

## Environment Variables

### Backend (`backend/.env`)

| Variable      | Description                          | Default                   |
| ------------- | ------------------------------------ | ------------------------- |
| DATABASE_URL  | PostgreSQL connection string         | (required)                |
| PORT          | Backend server port                  | 3001                      |
| NODE_ENV      | Environment                          | development               |
| CORS_ORIGIN   | Frontend URL allowed for CORS        | http://localhost:5173     |

### Frontend (`frontend/.env`)

| Variable           | Description        | Default                     |
| ------------------ | ------------------ | --------------------------- |
| VITE_API_BASE_URL  | Backend API URL    | http://localhost:3001/api/v1 |

## API Endpoints

```
GET    /api/v1/containers          — List all containers
POST   /api/v1/containers          — Create container
PUT    /api/v1/containers/:id      — Update container
DELETE /api/v1/containers/:id      — Delete container

GET    /api/v1/items               — List all items
POST   /api/v1/items               — Create item
PUT    /api/v1/items/:id           — Update item
DELETE /api/v1/items/:id           — Delete item

GET    /api/v1/shipments           — List shipments
POST   /api/v1/shipments           — Create shipment
GET    /api/v1/shipments/:id       — Get shipment detail
PUT    /api/v1/shipments/:id       — Update shipment
DELETE /api/v1/shipments/:id       — Delete shipment
POST   /api/v1/shipments/:id/items — Add item to shipment
DELETE /api/v1/shipments/:id/items/:siId — Remove item
POST   /api/v1/shipments/:id/optimize   — Run optimization

GET    /api/v1/loading-plans/:id   — Get loading plan detail
GET    /api/v1/shipments/dashboard — Dashboard stats
```

## Project Structure

```
Container-Loading/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       — Database schema
│   │   └── seed.ts             — Sample data
│   └── src/
│       ├── main.ts
│       ├── app.module.ts
│       ├── common/             — Filters, interceptors
│       ├── modules/
│       │   ├── containers/
│       │   ├── items/
│       │   ├── shipments/
│       │   └── loading-plans/
│       │       └── optimizer/  — Packing algorithm
│       └── prisma/             — PrismaService
└── frontend/
    └── src/
        ├── api/                — Axios API functions
        ├── components/
        │   ├── layout/         — AppLayout, Sidebar, Header
        │   ├── ui/             — Modal, KpiCard, EmptyState...
        │   └── viewer/         — Three.js 3D components
        ├── pages/              — Dashboard, Shipments, Items...
        └── store/              — Zustand stores
```

## Database Commands

```bash
cd backend
npm run db:migrate      # Apply pending migrations
npm run db:seed         # Load sample data
npm run db:studio       # Open Prisma Studio (GUI)
npm run db:reset        # Drop & recreate DB, run seed
```

## Build for Production

```bash
# Build both
npm run build

# Backend only
cd backend && npm run build

# Frontend only
cd frontend && npm run build
```
