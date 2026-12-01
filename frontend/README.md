# JobTrail frontend

React + TypeScript single-page app for the JobTrail API.

| Concern | Tool |
| --- | --- |
| Build / dev server | Vite |
| UI | React 19 + TypeScript |
| Routing | React Router |
| Server data (fetching, caching, loading/error states) | TanStack Query |
| Forms + validation | React Hook Form + Zod |
| Styling | Tailwind CSS v4 |
| Tests | Vitest + React Testing Library + MSW |

## Run it (WSL)

You need Node 20.19+ (22 LTS recommended). With [nvm](https://github.com/nvm-sh/nvm): `nvm install 22`.

```bash
# 1. Start the backend as usual (from the repo root)
docker compose up        # API on http://localhost:8000

# 2. Start the frontend (in a second terminal)
cd frontend
cp .env.example .env     # optional, the default is already /api
npm install
npm run dev              # open http://localhost:5173
```

In development, the browser only talks to Vite on port 5173. Vite forwards every
`/api/...` request to FastAPI on port 8000 (see `server.proxy` in `vite.config.ts`),
so the backend does **not** need CORS for local work.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check, then build to `dist/` |
| `npm test` | Tests in watch mode |
| `npm run test:run` | Tests once (for CI) |
| `npm run lint` | Lint with oxlint |
| `npm run typecheck` | TypeScript only |

## Folder map

```
src/
  api/          types.ts (mirrors app/schemas.py), client.ts (fetch wrapper), one file per resource
  auth/         token storage, AuthProvider/useAuth, RequireAuth/GuestOnly route guards
  hooks/        TanStack Query hooks (useApplications.ts), useDebouncedValue
  lib/          Zod form schema, formatters, shared Tailwind class strings, QueryClient setup
  components/   Layout, form, badges, empty/error/loading states, small UI primitives
  pages/        one component per route (+ its tests)
  test/         MSW fake API, test setup, renderApp helper
```

## Deploying later: CORS

When the frontend and API live on different domains (for example Vercel + Render),
the proxy no longer exists and the browser will block requests unless FastAPI allows
the frontend's origin. Backend change needed then: add FastAPI's `CORSMiddleware` in
`app/main.py`, with `allow_origins` set to the frontend URL (read it from an env var,
never `"*"` together with credentials), and allow the `Authorization` and
`Content-Type` headers. Then build the frontend with `VITE_API_URL=https://<your-api>`.

## Known limits (good interview talking points)

- The token is stored in `localStorage`. Simple, but readable by any script on the page
  (XSS risk). An httpOnly cookie set by the backend is the stronger option.
- The backend issues no refresh token, so after 30 minutes the next request gets a 401
  and the app signs the user out.
- Status counts call the list endpoint once per status (`limit=1`). A small
  `GET /applications/stats` endpoint would do it in one query.
