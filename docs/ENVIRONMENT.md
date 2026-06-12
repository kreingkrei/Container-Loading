# Environment Variables

## Backend (Render / local)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `DATABASE_URL` | ✓ | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `JWT_ACCESS_SECRET` | ✓ | Access token signing key (≥ 64 chars) | `openssl rand -hex 32` |
| `JWT_REFRESH_SECRET` | ✓ | Refresh token signing key (≥ 64 chars) | `openssl rand -hex 32` |
| `NODE_ENV` | ✓ | Runtime environment | `production` |
| `PORT` | — | HTTP port (default: 3001) | `3001` |
| `CORS_ORIGIN` | ✓ | Allowed frontend origin(s), comma-separated | `https://myapp.vercel.app` |
| `FRONTEND_URL` | — | Alias for `CORS_ORIGIN` (either works) | `https://myapp.vercel.app` |
| `REPORT_COMPANY_NAME` | — | Company name on PDF reports | `Acme Corp` |

> `CORS_ORIGIN` and `FRONTEND_URL` are equivalent — the backend reads both.  
> For multiple origins: `CORS_ORIGIN=https://app.vercel.app,https://custom.com`

### Render Dashboard (Environment → Environment Variables)

```
NODE_ENV          = production
PORT              = 3001
DATABASE_URL      = <your postgres connection string>
JWT_ACCESS_SECRET = <openssl rand -hex 32>
JWT_REFRESH_SECRET= <openssl rand -hex 32>
CORS_ORIGIN       = https://<your-vercel-app>.vercel.app
REPORT_COMPANY_NAME = Cargo Loading Optimizer
```

---

## Frontend (Vercel / local)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `VITE_API_BASE_URL` | ✓ | Full URL of the backend API | `https://cargo-backend.onrender.com/api/v1` |

> In Docker Compose, leave `VITE_API_BASE_URL` **empty** — nginx proxies `/api/` to the backend container.  
> For Vercel, set it to the full Render backend URL.

### Vercel Dashboard (Settings → Environment Variables)

```
VITE_API_BASE_URL = https://cargo-loading-backend.onrender.com/api/v1
```

---

## Cookie Behaviour by Environment

| Setting | Development | Production (Vercel + Render) |
|---------|-------------|------------------------------|
| `httpOnly` | true | true |
| `secure` | false | true |
| `sameSite` | `lax` | `none` |

`sameSite: 'none'` is required when frontend and backend are on different domains.  
It only works with `secure: true` (HTTPS), which both Vercel and Render provide.

---

## Local Development

Copy examples and edit:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Minimum `backend/.env`:
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/cargo_loading_db
JWT_ACCESS_SECRET=dev-access-secret-not-for-production
JWT_REFRESH_SECRET=dev-refresh-secret-not-for-production
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

Minimum `frontend/.env`:
```
VITE_API_BASE_URL=http://localhost:3001/api/v1
```

---

## Security Notes

- Never commit `.env` files — they are in `.gitignore`
- Generate secrets with: `openssl rand -hex 32` (run once per secret)
- Use different values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
- `CORS_ORIGIN` must match the browser's exact origin (protocol + host + port)
- Restrict Postgres access: only backend should connect, not exposed to the internet
