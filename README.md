[![CI](https://github.com/johnsimmonay/JobTrail/actions/workflows/ci.yml/badge.svg)](https://github.com/johnsimmonay/JobTrail/actions/workflows/ci.yml)

# JobTrail

A REST API for tracking your online job applications, with a React web app on top.

## Live demo

- **Web app:** https://jobtrail-1-4zhl.onrender.com (register an account to try it)
- **API docs:** https://jobtrail-vbed.onrender.com/docs

The free-tier API sleeps when idle, so the first request can take up to a minute.
Reminders are disabled in the demo (they return `503`).

## Features
- Register and log in with email and password (JWT bearer tokens)
- Track applications with required fields (`company_name`, `job_title`) and optional ones
  (`status`, `applied_date`, `source`, `job_url`, `notes`, `location`)
- Each user can only see and change their own applications
- Search by company or job title, filter by status, with pagination
- Schedule a follow-up reminder for an application (the worker currently logs the reminder; no email is sent)
- List results are cached in Redis with versioned invalidation. Turned off in the live demo; the app keeps working without Redis.
- A React web app (`frontend/`) for everything above: log in, list, search, add, edit and delete applications
- Continuous integration with GitHub Actions: the full pytest suite and the frontend checks run on every pull request and every push to `main`

## Tech stack
- **API:** FastAPI, with Pydantic validation and dependency injection
- **Database:** PostgreSQL (Neon in production, over SSL)
- **ORM:** SQLAlchemy
- **Migrations:** Alembic
- **Cache/queue:** Redis and RQ (local only, to keep hosting free)
- **Containers:** Docker and Docker Compose
- **Testing:** pytest, against a separate test database
- **Frontend:** React + TypeScript (Vite, TanStack Query, Tailwind), built with AI assistance; see `frontend/README.md`
- **CI:** GitHub Actions
- **Deployment:** Render (API and static web app) and Neon (PostgreSQL), all on free tiers

## API overview

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Get an access token (form fields `username`, `password`) |
| `GET` | `/applications` | List your applications (`q`, `status`, `limit`, `offset`) |
| `POST` | `/applications` | Create an application |
| `GET` | `/applications/{id}` | Get one application |
| `PATCH` | `/applications/{id}` | Update some fields of an application |
| `DELETE` | `/applications/{id}` | Delete an application |
| `POST` | `/applications/{id}/reminders` | Schedule a reminder in `days` days (1–100) |
| `GET` | `/health` | Health check |

Every `/applications` route needs an `Authorization: Bearer <token>` header.

Example:

```bash
BASE=http://localhost:8000

curl -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d '{"email": "me@example.com", "password": "a-long-password"}'

TOKEN=$(curl -s -X POST $BASE/auth/login \
  -d "username=me@example.com&password=a-long-password" | jq -r .access_token)

curl -X POST $BASE/applications -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"company_name": "Acme", "job_title": "Backend Developer", "source": "linkedin"}'

curl "$BASE/applications?q=acme&status=applied" -H "Authorization: Bearer $TOKEN"
```

## Architecture

```mermaid
flowchart LR
    web[React web app<br/>static site] -->|HTTPS + JWT, CORS| api[FastAPI API]
    docs[/docs or curl/] -->|HTTPS + JWT| api
    api -->|SQLAlchemy| db[(PostgreSQL)]
    api -->|list cache| redis[(Redis<br/>local only)]
    api -->|enqueue reminder| redis
    worker[RQ worker<br/>local only] -->|takes jobs| redis
    worker -->|loads application| db
```

In the live demo only the web app, the API and PostgreSQL run; Redis and the worker run locally with Docker Compose.

## Design decisions

- **Versioned cache keys instead of deleting keys.** Each user has a version
  counter in Redis that is part of every list cache key. Creating, updating or
  deleting an application bumps the counter, so old cached pages are never read
  again and simply expire (60s TTL). This avoids scanning Redis for keys to
  delete, and the bump happens after the database write so a failed write
  never invalidates the cache.

- **Redis is optional.** Without `REDIS_URL`, the API skips caching and the
  reminders endpoint returns `503 Service Unavailable` instead of crashing.
  This keeps the live demo free to host, and tests cover both modes.

- **Reminders run in a background worker.** Scheduling a reminder returns
  `202 Accepted` right away; an RQ worker runs the job later. Jobs live in Redis,
  so they survive API restarts and redeploys.

- **404 instead of 403 for other users' data.** Requesting an application you
  don't own returns `404 Not Found`, so the API never reveals whether a record
  exists.

- **Request logging without sensitive data.** Middleware logs method, path,
  status and duration for every request. Logs use user IDs, never emails,
  passwords or tokens.

## Configuration

Settings are read from environment variables (or a `.env` file).

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `POSTGRES_USER` | yes | | Database user |
| `POSTGRES_PASSWORD` | yes | | Database password |
| `POSTGRES_DB` | yes | | Database name |
| `SECRET_KEY` | yes | | Key used to sign JWTs |
| `POSTGRES_HOST` | no | `localhost` | Database host (Compose sets it to `db`) |
| `POSTGRES_PORT` | no | `5432` | Database port |
| `POSTGRES_SSLMODE` | no | unset | e.g. `require` for Neon |
| `POSTGRES_TEST_DB` | no | `jobtrail_test` | Database used by the tests |
| `REDIS_URL` | no | unset | Turns on caching and reminders (Compose sets it) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | no | `30` | Token lifetime |
| `LOG_LEVEL` | no | `INFO` | Log level |
| `CORS_ORIGINS` | no | `http://localhost:5173` | Comma-separated origins allowed to call the API from a browser |

## Running locally

Prerequisites: [Docker](https://docs.docker.com/get-docker/) (with Compose), and
[uv](https://docs.astral.sh/uv/) for the tests. The project needs Python 3.14; uv installs it if it is missing.

```bash
git clone https://github.com/johnsimmonay/JobTrail.git
cd JobTrail
cp .env.example .env        # then edit the values

docker compose up -d --build
docker compose exec api uv run --no-dev alembic upgrade head
```

Open http://localhost:8000/docs. Compose starts the API, PostgreSQL, Redis and the
reminder worker, so caching and reminders work locally.

To run the web app too (Node 20.19 or newer):

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173, forwards /api to the API on :8000
```

### Running tests

Tests use a separate database. Create it once (use the user and test DB name from your `.env`):

```bash
docker compose exec db createdb -U <POSTGRES_USER> <POSTGRES_TEST_DB>
uv run pytest
```

Redis is not needed for tests: the cache and queue are replaced with fakes.

## Deployment

- **API:** Render free web service, built from the `Dockerfile`, redeploys on every push to `main`.
- **Web app:** Render static site from `frontend/` (build `npm ci && npm run build`, publish `dist`),
  with `VITE_API_URL` set to the API's URL at build time and a `/*` → `/index.html` rewrite so
  page refreshes work. The API's `CORS_ORIGINS` must list the web app's URL.
- **Database:** Neon PostgreSQL (free tier), connected over SSL (`POSTGRES_SSLMODE=require`).
- **Migrations:** run manually from a local checkout. Set `POSTGRES_HOST`, `POSTGRES_USER`,
  `POSTGRES_PASSWORD`, `POSTGRES_DB` and `POSTGRES_SSLMODE=require` to the Neon values, then run
  `uv run alembic upgrade head`.
- **Secrets:** set as environment variables in the Render dashboard, never committed.
- **No Redis or worker in production** to stay on the free tier: list caching is skipped and
  reminders return `503`.
