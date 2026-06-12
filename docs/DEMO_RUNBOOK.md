# Demo Runbook — v1.0

## Live URLs

| Service | URL |
|---------|-----|
| Frontend | `https://<your-app>.vercel.app` |
| Backend health | `https://<your-backend>.onrender.com/api/v1/health` |
| Backend API | `https://<your-backend>.onrender.com/api/v1` |

> Replace placeholders after Vercel and Render deployment.

---

## Demo Credentials

| Role | Email | Password | Can See |
|------|-------|----------|---------|
| Admin | admin@cargo.com | Admin1234! | Everything + Audit Logs |
| Manager | manager@cargo.com | Manager1234! | Shipments, Plans, Reports (no Audit Logs) |
| User | demo@cargo.com | User1234! | Own shipments only, no delete |

---

## Before the Demo — Wake Up Render (CRITICAL)

Render's free tier sleeps after **15 minutes of inactivity**. Cold start is **30–60 seconds**.

**Do this 30 minutes before the meeting starts:**

```bash
# Option 1: curl from terminal
curl https://<your-backend>.onrender.com/api/v1/health

# Option 2: open this URL in a browser
https://<your-backend>.onrender.com/api/v1/health
```

Expected response when warm:
```json
{ "status": "ok", "database": "connected", "timestamp": "..." }
```

If the first request times out, wait 60 seconds and try again. Once you see `"status":"ok"` the service is warm and will stay warm for the demo.

---

## 5-Minute Demo Script

### Minute 1 — Login + Dashboard

1. Open `https://<your-app>.vercel.app`
2. Log in as **Admin**: `admin@cargo.com` / `Admin1234!`
3. **Dashboard** loads — point out:
   - Total shipments, containers, risk summary
   - Sidebar navigation (all features visible for Admin)

### Minute 2 — Shipment + Optimization

4. Click **Shipments** → open an existing shipment (e.g. "Electronics Export")
5. Show the container selected, item list, total weight
6. Click **Optimize Loading** → loading spinner runs
7. Result: volume utilization %, loaded/not-loaded count, risk badge (SAFE / WARNING / DANGEROUS)

### Minute 3 — 3D Viewer + Visualization

8. Click **View Loading Plan** (opens the 3D view)
9. **Rotate** the container with mouse drag — show items inside
10. Click **Center of Gravity** toggle → show CoG dot floating inside the container
11. Click **Heatmap** toggle → show weight distribution heat colors
12. Click **Play** in Loading Sequence panel → items appear one-by-one in LIFO order
13. Show the **Risk Score** panel: Weight Balance, CoG, Stack Safety, Constraint Safety sub-scores

### Minute 4 — Report + Export

14. Click **Reports** in the sidebar → Reports dashboard
15. Open the report for the same shipment
16. **Executive Summary** card: risk badge, volume util, recommendations
17. Click **Export** → **PDF Report** → file downloads (4-page dark-themed PDF)
18. Click **Export** → **Excel Workbook** → 4-sheet file (Summary, Items, Plan, Sequence)

### Minute 5 — Share Link + RBAC + Logout

19. Click **Share** → **Create New Share Link**
20. Copy the link → open in **incognito tab**
   - Full report visible, NO login required, NO admin menu
21. Back in main window: click **Revoke** → confirm link dead in incognito
22. Click **Save Snapshot** → name it "v1" → show it in snapshot list
23. Log out → confirm redirect to `/login`
24. Log in as `demo@cargo.com` / `User1234!` → show limited permissions (no delete buttons, no Audit Logs)

---

## Cookie & Auth QA Checklist

Perform in **Chrome DevTools → Application → Cookies** after each step:

### After Login
- [ ] `refresh_token` cookie exists
- [ ] `HttpOnly` = ✓ (not readable from JavaScript)
- [ ] `Secure` = ✓ (HTTPS only)
- [ ] `SameSite` = `None` (cross-domain: Vercel → Render)
- [ ] No token visible in `localStorage` or `sessionStorage`

### After Silent Refresh (leave page idle 15 min then navigate)
- [ ] New access token fetched automatically
- [ ] User not redirected to login
- [ ] New `refresh_token` cookie set (rotation)

### After Logout
- [ ] `refresh_token` cookie is cleared
- [ ] Subsequent API calls return 401

---

## Public Share Link QA Checklist

1. Create a share link for any plan
2. Open the link in **incognito** (no auth cookies)
3. Verify:
   - [ ] Report page loads without login
   - [ ] No sidebar navigation (admin menus absent)
   - [ ] PDF download button works
   - [ ] Revoke the link in main window → refresh incognito → shows 403 error
   - [ ] Create a link, wait for expiry date shown, manually set expiry in DB to past → shows 403

---

## RBAC QA Checklist

| Action | Admin | Manager | User |
|--------|-------|---------|------|
| View Audit Logs | ✅ | ❌ 403 | ❌ 403 |
| Delete Container | ✅ | ✅ | ❌ button hidden |
| Delete Item | ✅ | ✅ | ❌ button hidden |
| Delete Snapshot | ✅ (any) | own only | own only |
| Revoke Share Link | ✅ (any) | own only | own only |
| View all Shipments | ✅ | ✅ | own only |

---

## Performance QA Checklist

- [ ] Initial page load (empty cache): < 3 seconds on Vercel CDN
- [ ] **LoadPlan** page: Three.js chunk downloads on first visit (~884KB / 244KB gzip), cached thereafter
- [ ] Subsequent navigation: instant (no re-download of Three.js)
- [ ] PDF generation: < 10 seconds (Render free tier; warm server)
- [ ] Excel generation: < 5 seconds

---

## Troubleshooting

### Backend doesn't respond (timeout)
```
Cause: Render cold start
Fix:   Wait 60 seconds, retry. Ping health endpoint to verify.
```

### Login succeeds but API calls return 401
```
Cause: CORS_ORIGIN on Render doesn't match Vercel URL exactly
Fix:   Render → Environment → CORS_ORIGIN = https://your-exact-vercel-url.vercel.app
       (no trailing slash, exact protocol+host)
       Trigger redeploy.
```

### refresh_token cookie not sent (401 on refresh)
```
Cause: sameSite or secure mismatch, or cookie blocked by browser
Fix 1: Verify backend NODE_ENV=production (enables sameSite:none + secure:true)
Fix 2: Check browser isn't blocking third-party cookies (use Chrome, disable extensions)
Fix 3: Verify Render and Vercel both use HTTPS (they do by default)
```

### Shared report shows 403 (not expired/revoked)
```
Cause: Clock skew between server and DB
Fix:   Check database server time vs. Render server time
```

### 3D viewer shows black screen
```
Cause: WebGL not supported or disabled
Fix:   Use Chrome/Edge. Check chrome://gpu for WebGL status.
       Safari on some devices blocks SharedArrayBuffer.
```

### PDF export fails with 500
```
Cause: pdfkit font/binary issue on cold start, or memory pressure
Fix:   Retry once. If persistent, check Render logs for pdfkit error.
```

### "Route not found" on page refresh (Vercel)
```
Cause: vercel.json rewrite rule missing
Fix:   Verify frontend/vercel.json exists with SPA rewrite rule.
       Trigger Vercel redeploy.
```

---

## Emergency Backup During Demo

If Render is unresponsive during the actual presentation:

1. Show the **pre-downloaded PDF report** (have one saved locally)
2. Show **docs/RELEASE_NOTES_v1.0.md** for feature overview
3. Use **localhost dev** as fallback (start with `npm run dev` from project root)

---

## Post-Demo Steps

1. Rotate JWT secrets if the demo DB was exposed
2. Change or disable `demo@cargo.com` password
3. Review Audit Logs for any unexpected access
4. Optionally wipe demo data: `npm run db:reset --workspace=backend` (DANGER — drops all data)
