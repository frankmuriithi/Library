# Library of Thoughts

Candlelit digital library. **Reading is public.** **Writing** and **keeper** tools require an account.

- **Frontend:** React + TanStack + Vite → deploy on **Vercel**
- **Backend:** Django REST + JWT + **PostgreSQL** → deploy on **Render**

See **[DEPLOY.md](./DEPLOY.md)** for full hosting steps.

## Local quick start

### Backend

```bash
cd backend
# Windows:  .\run.bat
# macOS/Linux: bash run.sh
```

API: http://127.0.0.1:8000/api/  
Keeper: `keeper@library.local` / `keeper123`

Without `DATABASE_URL`, the API uses **SQLite**. With `DATABASE_URL`, it uses **Postgres**.

### Frontend

```bash
npm install
npm run dev
```

Optional: `VITE_API_URL=http://127.0.0.1:8000/api`

## Accounts

| Role | Access |
|------|--------|
| Reader | No account — open doors, read scrolls |
| Writer | Register at `/auth` → desk → submit scrolls |
| Keeper | `keeper@library.local` / `keeper123` → review & publish |

## Production env (summary)

**Render:** `DATABASE_URL`, `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=0`, `CORS_ALLOWED_ORIGINS`, `DJANGO_ALLOWED_HOSTS`  

**Vercel:** `VITE_API_URL=https://your-api.onrender.com/api`
