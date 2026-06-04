# DraftRex

Multi-client voice matching for freelance content writers. Create a voice profile per client from writing samples, then rewrite drafts to match each client's style—without mixing voices across accounts.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15 (Vercel) |
| Backend | FastAPI (Render free tier) |
| Auth & DB | Supabase Auth + PostgreSQL |
| LLM | Groq (`llama-3.3-70b-versatile`) |

## Project structure

```
DraftRex/
├── apps/web/          # Next.js frontend
├── apps/api/          # FastAPI backend
├── supabase/migrations/
└── .env.example
```

## Local development

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in **SQL Editor**.
3. **Authentication → Providers**: enable Email.
4. **Authentication → URL Configuration**: set Site URL to `http://localhost:3000`, add redirect URLs for `/login` and `/signup`.
5. Copy from **Project Settings → API**:
   - Project URL
   - `anon` key (frontend)
   - `service_role` key (backend only)
   - JWT Secret (backend)

### 2. Groq

1. Sign up at [console.groq.com](https://console.groq.com).
2. Create an API key (free tier, no card required).

### 3. Backend

```bash
cd apps/api
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your keys
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend

**Create `apps/web/.env.local` before running the dev server** (Next.js does not load `.env.local.example` automatically).

```bash
cd apps/web
npm install
cp .env.local.example .env.local
# Edit .env.local — set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
# from Supabase Dashboard → Settings → API (use the anon public key, not service_role)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

### Frontend (`apps/web/.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_API_URL` | FastAPI URL (`http://localhost:8000` locally) |

### Backend (`apps/api/.env`)

| Variable | Description |
|----------|-------------|
| `GROQ_API_KEY` | Groq API key |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server only) |
| `SUPABASE_JWT_SECRET` | JWT secret for token validation |
| `FRONTEND_URL` | CORS origin(s), comma-separated |
| `GROQ_MODEL` | Default: `llama-3.3-70b-versatile` |

## API endpoints

| Method | Path | Auth |
|--------|------|------|
| GET | `/health` | No |
| GET | `/me` | Yes |
| PATCH | `/me` | Yes |
| POST | `/clients` | Yes |
| GET | `/clients` | Yes |
| GET | `/clients/{id}` | Yes |
| POST | `/clients/{id}/samples` | Yes |
| DELETE | `/clients/{id}/samples/{sample_id}` | Yes |
| POST | `/clients/{id}/analyze` | Yes |
| POST | `/rewrite` | Yes |

Auth: `Authorization: Bearer <supabase_access_token>` from the Next.js session.

## Deployment

### Supabase

- Run migration SQL on production project.
- Set Site URL to your Vercel domain (e.g. `https://draftrex.vercel.app`).
- Add production redirect URLs.

### Render (backend)

1. New **Web Service** from this repo.
2. **Root directory**: `apps/api`
3. **Build**: `pip install -r requirements.txt`
4. **Start**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. **Health check path**: `/health`
6. Add all backend env vars. Set `FRONTEND_URL` to your Vercel URL.

Free tier sleeps after inactivity. First request may take 30–60s; the frontend shows a wake-up message and retries.

### Vercel (frontend)

1. Import repo; set **Root Directory** to `apps/web`.
2. Add frontend env vars; set `NEXT_PUBLIC_API_URL` to your Render URL.
3. Deploy.

Update Render `FRONTEND_URL` and Supabase auth URLs to match production domains.

## MVP checklist

- [x] Email auth (Supabase)
- [x] Multi-client profiles + samples (paste, 3–5 per client)
- [x] Voice analysis cached in `voice_profiles`
- [x] Rewrite with explicit client selection
- [x] Rewrite history stored
- [x] Landing, auth, dashboard, clients, rewrite, settings
- [x] Voice cards + one-click switch
- [x] Copy to clipboard
- [x] RLS policies
- [x] CORS + cold-start handling

## Payments (post-MVP)

- Stripe Checkout + Customer Portal
- `subscriptions` table gating client count or rewrites/month
- Webhook route on FastAPI (`/webhooks/stripe`)

## License

Private — MVP for DraftRex.
