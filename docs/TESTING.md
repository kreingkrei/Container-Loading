# Testing Guide

## Overview

The project has three levels of automated testing:

| Layer | Runner | Location | Command |
|-------|--------|----------|---------|
| Backend Unit | Jest 29 + ts-jest | `backend/src/**/*.spec.ts` | `npm run test:backend` |
| Frontend Unit | Vitest 4 + React Testing Library | `frontend/src/**/*.test.jsx` | `npm run test:frontend` |
| E2E (Full Flow) | Playwright | `e2e/**/*.spec.ts` | `npm run test:e2e` |

---

## Quick Start

```bash
# Run all unit tests (backend + frontend)
npm test

# Run everything including E2E
npm run test:all
```

---

## Backend Unit Tests

### Setup

Tests use Jest with `ts-jest` for TypeScript compilation. No real database is needed — all Prisma interactions are mocked via `jest.fn()`.

```bash
cd backend
npm test              # run all unit tests once
npm run test:watch    # watch mode
npm run test:cov      # with coverage report
npm run test:e2e      # backend HTTP layer (supertest)
```

### Test Suites

#### `auth.service.spec.ts` — 20 tests
- Brute-force protection: `checkBruteForce`, `recordFailedAttempt`, `clearFailedAttempts`, `isAccountLocked`
- Registration: success, duplicate email conflict
- Login: correct credentials, wrong password, non-existent user, inactive account, lockout after 5 failures
- Refresh token: valid token, revoked/invalid token
- Logout / Logout All: token revocation

#### `risk.calculator.spec.ts` — 12 tests
- Weight balance scoring: perfect balance → 100, severe L/R imbalance → ≤50, both axes imbalanced → WARNING/DANGEROUS
- Center of gravity scoring: at center → 100, far above → <80
- Stack safety: no fragile → 100, fragile item with weight on top → <100 + riskNote
- Constraint safety: all loaded → 100, half unloaded → 50, all unloaded → 40 (minimum floor)
- Overall score aggregation and riskLevel boundary checks (SAFE ≥80, WARNING ≥50, DANGEROUS <50)

#### `packing.algorithm.spec.ts` — 29 tests
- Core packing: empty input, fits/doesn't fit, no negative positions, container bounds, maxWeight enforcement
- Item properties: keepUpright, fragile stacking, stackLimit, deliveryOrder LIFO
- Quantity expansion: quantity=3 → 3 placed entries
- Volume utilization: always 0–100
- Rotations: canRotate=false → 1 orientation, keepUpright → same height, canRotate=true → up to 6

#### `reports.service.spec.ts` — 9+ tests
- getDashboard: returns recent plans + counts
- getReport: includes recommendations array
- generatePdf: returns stream + .pdf filename
- generateExcel: returns Buffer + .xlsx filename
- Snapshot CRUD: create, list, delete (own, ADMIN, ForbiddenException)
- compareSnapshots: diff with delta values
- Share links: create, revoke (ForbiddenException for non-owner)
- getByShareToken: valid, 404/revoked/expired cases

#### `test/app.e2e-spec.ts` — NestJS HTTP layer
- Auth: register 201/409/400, login 401/400
- Protected routes: 401 without token
- Health endpoint: 200
- Public shared-report: 404 (not 401) for unknown token

### Mock Strategy

```typescript
// Prisma mock — per-test mockResolvedValue
const mockPrisma = { user: { findUnique: jest.fn(), create: jest.fn() }, ... };

// JWT mock — synchronous sign (not signAsync)
const mockJwt = { sign: jest.fn().mockReturnValue('mock.jwt.token') };
```

---

## Frontend Unit Tests

### Setup

Tests use Vitest with jsdom environment and React Testing Library.

```bash
cd frontend
npm test              # run all component tests once
npm run test:watch    # watch mode
npm run test:ui       # Vitest UI (browser-based reporter)
npm run test:cov      # with coverage report
```

Config file: `frontend/vitest.config.js`  
Setup file: `frontend/src/test-setup.js` (imports `@testing-library/jest-dom`)

### Test Files

| File | Component | Tests |
|------|-----------|-------|
| `components/plan/RiskScoreCard.test.jsx` | RiskScoreCard | 10 |
| `components/plan/WeightBalancePanel.test.jsx` | WeightBalancePanel | 10 |
| `components/plan/LoadingSequenceControls.test.jsx` | LoadingSequenceControls | 11 |
| `components/report/ExecutiveSummaryCard.test.jsx` | ExecutiveSummaryCard | 11 |
| `components/report/ExportDialog.test.jsx` | ExportDialog | 7 |
| `components/report/ShareDialog.test.jsx` | ShareDialog | 9 |
| `pages/Login.test.jsx` | Login page | 8 |
| `components/auth/ProtectedRoute.test.jsx` | ProtectedRoute | 6 |

### Mock Strategy

```javascript
// External API calls
vi.mock('../../api/reports', () => ({
  reportsApi: { downloadPdf: vi.fn().mockResolvedValue(undefined), ... },
}));

// Zustand store
vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: null, loading: false, initialized: true, initialize: vi.fn() }),
}));

// React Router (useNavigate, useLocation)
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});
```

---

## E2E Tests (Playwright)

### Setup

```bash
# Install browsers (first time only)
npx playwright install chromium

# Run E2E tests (requires running dev servers OR auto-start via webServer config)
npm run test:e2e

# With UI mode
npx playwright test --ui

# Headed (see browser)
npx playwright test --headed
```

Config: `playwright.config.ts` — auto-starts `npm run dev:frontend` on `http://localhost:5173`.  
The backend must be running separately on `http://localhost:3001`.

### Test Suites

#### `e2e/auth.spec.ts`
- Login page renders correctly
- Wrong credentials stays on /login
- Successful login navigates to dashboard
- Register page renders
- Unauthenticated / redirect to login
- Logout clears session

#### `e2e/rbac.spec.ts`
- Admin/Manager/User can access dashboard after login
- Unauthenticated users blocked from /reports, /shipments, /containers
- Shared report page accessible without login

#### `e2e/loadplan.spec.ts`
- Sidebar navigation links visible
- Containers/Items/Shipments/Reports pages load
- Create shipment button or empty state present

#### `e2e/reports.spec.ts`
- Reports dashboard loads without errors
- Reports compare page accessible
- Invalid shared-report token shows error, NOT redirect to login

---

## CI Integration

All scripts are CI-ready. In a CI pipeline:

```yaml
# GitHub Actions example
- name: Install dependencies
  run: npm install

- name: Run backend unit tests
  run: npm run test:backend

- name: Run frontend unit tests
  run: npm run test:frontend

- name: Install Playwright browsers
  run: npx playwright install --with-deps chromium

- name: Run E2E tests
  run: npm run test:e2e
  env:
    DATABASE_URL: ${{ secrets.DATABASE_URL_TEST }}
```

For backend E2E (`test/app.e2e-spec.ts`), the Prisma service is mocked, so no real database is needed.  
For Playwright E2E, the backend must be running and connected to a test database.

---

## Coverage

```bash
# Backend coverage (outputs to backend/coverage/)
npm run test:backend:cov

# Frontend coverage (outputs to frontend/coverage/)
npm run test:frontend:cov
```

---

## Constraints

- Auth flow: do not mock away the real `JwtService.sign()` behaviour in integration tests
- Optimization algorithm: test behaviour, not implementation details
- No full mocking: mocks are scoped to Prisma/external APIs; business logic runs for real
- UI layout: component tests check rendered content, not class names or inline styles
