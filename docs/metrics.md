# JobTrail metrics

Every number here was measured on my laptop (WSL2, local Docker Postgres 18) unless noted.
Load tests use seeded data, not real users.

## Baseline (2026-12-11)

| What | Command | Result |
|---|---|---|
| Tests | `uv run pytest` | 69 passed in 28.16s |
| Coverage | `uv run pytest --cov=app --cov-report=term-missing` | 95% (353/372 statements) |
| API image size | `docker compose build api` + `docker image ls` | 362MB (python:3.14-slim + uv) |
| CI test job | GitHub Actions, latest green run on main | 37s |

Not covered yet: `tasks.py` send_reminder body, `main.py` crash branch of the logging middleware, real `get_db`.

## Seed data (2026-12-14)

Command: `uv run python -m scripts.seed`

- 50 users, 98,400 applications (table total 98,421 including 21 real rows)
- One heavy user (`heavy@seed.test`) with 20,000 applications
- Fixed random seed (42), so every run creates the same data

## Load test: GET /applications, before index (2026-12-14)

Setup: API run locally without Redis, so every request hits Postgres.
`REDIS_URL= uv run uvicorn app.main:app --port 8001 --no-access-log`

Command: `uvx locust -f perf/locustfile.py --headless -u 20 -r 5 -t 60s --host http://localhost:8001 --only-summary`
(20 users, ramp 5/s, 60s, logged in as the heavy user; 3/4 plain list, 1/4 status filter)

| GET /applications | Run 1 | Run 2 | Run 3 | Before (median) |
|---|---|---|---|---|
| p50 | 31 ms | 32 ms | 32 ms | **32 ms** |
| p95 | 140 ms | 220 ms | 210 ms | **210 ms** |
| req/s | 36.1 | 39.0 | 39.9 | **39** |
| failures | 0 | 0 | 0 | 0 |

Note: p50 is stable; p95 varies (140 to 220 ms) because of laptop background noise.

## Query plan: page 1 for the heavy user, before index (2026-12-14)

Query (same as `list_applications`, page 1):

```sql
EXPLAIN ANALYZE
SELECT * FROM applications
WHERE user_id = :uid
ORDER BY applied_date DESC, id DESC
LIMIT 20;
```

Plan: `Index Scan using ix_applications_user_id` reads **20,000 rows**, then `Sort (top-N heapsort)`, then `Limit` keeps 20.

| Run | 1 (cold) | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Execution time (ms) | 34.1 | 17.1 | 13.5 | 12.5 | 11.8 | 19.3 | 17.4 | 11.2 |

Before: **median 15.3 ms** (warm runs 11 to 19 ms). Reads 20,000 rows to return 20.

## Index added (2026-12-14)

Composite index matching the list query's filter and sort order:
`ix_applications_user_id_applied_date_id ON applications (user_id, applied_date DESC, id DESC)`
Declared in `app/models.py` (`Application.__table_args__`), created with an Alembic autogenerate migration,
applied with `uv run alembic upgrade head`, followed by `ANALYZE applications;`.

## Query plan: page 1 for the heavy user, after index (2026-12-14)

Same query as before. Plan: `Index Scan using ix_applications_user_id_applied_date_id` reads **20 rows**, already in order. No sort step.

| Run | 1 (cold) | 2 | 3 | 4 |
|---|---|---|---|---|
| Execution time (ms) | 0.960 | 0.078 | 0.076 | 0.507 |

After: **median 0.29 ms** (warm runs 0.08 to 0.5 ms). Reads 20 rows to return 20.

| Page query | Before | After |
|---|---|---|
| Rows read | 20,000 + sort | 20, no sort |
| Buffers (8KB pages) touched | 278 | 21 |
| Execution time (median) | 15.3 ms | 0.29 ms (~50x faster) |

## Load test: GET /applications, after index (2026-12-14)

Same setup and command as the "before" load test.

| GET /applications | Run 1 | Run 2 | Run 3 | After (median) |
|---|---|---|---|---|
| p50 | 22 ms | 36 ms | 27 ms | **27 ms** |
| p95 | 210 ms | 350 ms | 310 ms | **310 ms** |
| req/s | 40.2 | 36.8 | 38.4 | **38** |
| failures | 0 | 0 | 0 | 0 |

| GET /applications (median of 3) | Before | After |
|---|---|---|
| p50 | 32 ms | 27 ms |
| p95 | 210 ms | 310 ms |
| req/s | 39 | 38 |

Reading: at the HTTP level the change is within run-to-run noise. p50 dropped slightly, but the after runs alone range from 22 to 36 ms, and p95 is noisy in both directions.
The page query saved about 15 ms inside Postgres, but each request also runs the count query (still reads 20,000 index entries),
the JWT user lookup and JSON serialization, all on a laptop under load. So the query-level result (20,000 rows to 20, 15.3 ms to 0.29 ms) is the honest headline,
not the HTTP latency.

## Load test: Redis cache on vs off (2026-12-14)

Same local uvicorn, same index, same Locust command. Only change: Redis on.
Temporary Redis: `docker run -d --name perf-redis -p 6379:6379 redis:8`
API: `REDIS_URL=redis://localhost:6379 uv run uvicorn app.main:app --port 8001 --no-access-log`
Cache: cache-aside on GET /applications, 60s TTL, versioned keys (bumped on create/update/delete).

| GET /applications, cache on | Run 1 | Run 2 | Run 3 | Median |
|---|---|---|---|---|
| p50 | 13 ms | 12 ms | 13 ms | **13 ms** |
| p95 | 100 ms | 48 ms | 88 ms | **88 ms** |
| req/s | 43.0 | 42.7 | 43.6 | **43** |
| failures | 0 | 0 | 0 | 0 |

| GET /applications (median of 3 runs each) | Cache off | Cache on | Change |
|---|---|---|---|
| p50 | 27 ms | 13 ms | about 52% lower |
| p95 | 310 ms | 88 ms | about 72% lower |
| req/s | 38 | 43 | +13% (capped by Locust wait time, not the server) |

Reading: unlike the index, this is clearly above the noise. Every cache-on run (p50 12 to 13 ms, p95 48 to 100 ms)
beats every cache-off run (p50 22 to 36 ms, p95 210 to 350 ms). A cache hit skips both Postgres queries (page + count);
the remaining DB work is the user lookup in `get_current_user`.

## Summary for the resume

- Page query (EXPLAIN ANALYZE): 20,000 rows read + sort -> 20 rows, 15.3 ms -> 0.29 ms (~50x) after a composite index.
- Endpoint (Locust, 20 users, 98,400 seeded rows): Redis cache cut p50 27 -> 13 ms and p95 310 -> 88 ms.
- 69 pytest tests, 95% coverage, CI test job 37s on every PR.