# Deploy: Render (API) + Vercel (Frontend) + Postgres

## Overview

| Piece | Host | URL example |
|-------|------|-------------|
| Django API + Postgres | Render | `https://library-api.onrender.com` |
| React frontend | Vercel | `https://library.vercel.app` |

---

## A. Backend on Render

### 1. Push code to GitHub

```bash
git init
git add .
git commit -m "Production ready"
git remote add origin https://github.com/YOU/my-library.git
git push -u origin main
```

### 2. Create Postgres + Web Service

**Option A — Blueprint (easiest)**  
1. [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint**  
2. Connect the repo (uses `render.yaml`)  
3. After create, open the **Web Service** → **Environment** and set:

| Key | Value |
|-----|--------|
| `CORS_ALLOWED_ORIGINS` | `https://YOUR-APP.vercel.app` |
| `CSRF_TRUSTED_ORIGINS` | `https://YOUR-APP.vercel.app` |
| `DJANGO_ALLOWED_HOSTS` | `YOUR-SERVICE.onrender.com` |

(You can fill these after the Vercel URL exists; redeploy after.)

**Option B — Manual**  
1. **New → PostgreSQL** (free) → copy **Internal Database URL**  
2. **New → Web Service** → connect repo  
   - **Root Directory:** `backend`  
   - **Build Command:** `bash build.sh`  
   - **Start Command:** `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`  
3. Environment variables:

| Key | Value |
|-----|--------|
| `DJANGO_DEBUG` | `0` |
| `DJANGO_SECRET_KEY` | (Generate) |
| `DATABASE_URL` | paste Internal Database URL |
| `DATABASE_SSL_REQUIRE` | `1` |
| `DJANGO_ALLOWED_HOSTS` | `your-service.onrender.com` |
| `CORS_ALLOWED_ORIGINS` | `https://your-app.vercel.app` |
| `CSRF_TRUSTED_ORIGINS` | `https://your-app.vercel.app` |

### 3. Verify API

Open: `https://YOUR-SERVICE.onrender.com/api/health/`  
Should return: `{"ok":true,"service":"library-of-thoughts"}`

**Keeper account** (seeded on build):  
`keeper@library.local` / `keeper123`  
Change this password after first login in production.

---

## B. Frontend on Vercel

1. [vercel.com](https://vercel.com) → **Add New Project** → import the same GitHub repo  
2. Settings:
   - **Root Directory:** leave default (repo root / `my-library` if monorepo path)
   - **Framework Preset:** Vite  
   - **Build Command:** `npm run build`  
   - **Output Directory:** `dist`  
3. **Environment Variables** (Production):

| Key | Value |
|-----|--------|
| `VITE_API_URL` | `https://YOUR-SERVICE.onrender.com/api` |

4. Deploy. Copy the Vercel URL (e.g. `https://my-library.vercel.app`).

5. Go back to **Render** → update `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` to that Vercel URL → **Manual Deploy**.

---

## C. Local development (unchanged)

**Backend (Windows):**
```powershell
cd backend
.\run.bat
```
Uses **SQLite** when `DATABASE_URL` is not set.

**Frontend:**
```powershell
npm install
npm run dev
```

Optional local Postgres:
```env
DATABASE_URL=postgres://user:pass@localhost:5432/library
DATABASE_SSL_REQUIRE=0
```

---

## D. Checklist

- [ ] `/api/health/` works on Render  
- [ ] Vercel site loads Grand Hall  
- [ ] Register a writer and submit a scroll  
- [ ] Login as keeper and approve  
- [ ] CORS: no browser errors on register/login  

### Cold starts

Render **free** web services sleep after ~15 minutes idle. The first request may take 30–60s. That is expected.

### Custom domains

Add the domain on Vercel and Render, then put both HTTPS origins in `CORS_ALLOWED_ORIGINS` (comma-separated).
