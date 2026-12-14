# Performance measurements

How the numbers in `docs/metrics.md` were measured. Everything runs against the
**local** Docker Postgres, never Neon.

## What is being measured

`GET /applications` for a user with 20,000 applications (98,400 rows in the table).
The route runs two queries: a page query (`ORDER BY applied_date DESC, id DESC LIMIT 20`)
and a count query for `total`.

Before the index, Postgres reads **all 20,000** of the user's rows through
`ix_applications_user_id`, then sorts them to find the newest 20.
After `ix_applications_user_id_applied_date_id (user_id, applied_date DESC, id DESC)`,
it reads the first 20 entries of the index, already in order, and stops.

The count query still has to touch all 20,000 index entries; the index does not help it.

## Runbook

Do the steps in order. Do **not** run `alembic upgrade head` until step 4.

1. Seed (takes about 15s; safe to re-run):

       uv run python -m scripts.seed

2. Start the API **without Redis** on port 8001, so every request hits the DB
   (leave it running in its own terminal):

       REDIS_URL= uv run uvicorn app.main:app --port 8001 --no-access-log

3. Baseline. Run both and keep the output:

       docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB < perf/explain_list.sql
       uvx locust -f perf/locustfile.py --headless -u 20 -r 5 -t 60s \
           --host http://localhost:8001 --csv perf/results/before --only-summary

   (If `$POSTGRES_USER` is empty in your shell, type the values from `.env`.)

4. Add the index, then refresh the planner's statistics:

       uv run alembic upgrade head
       docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB -c "ANALYZE applications;"

5. After. Same commands as step 3, with `--csv perf/results/after`.

6. Optional, cache on vs off: run the same Locust command against the Docker API
   (`--host http://localhost:8000`, which has Redis) and compare with step 5.

Read the `GET /applications` row of Locust's percentile table (50% and 95% columns),
not the `Aggregated` row, which includes the slow argon2 logins.
For EXPLAIN, compare `Execution Time` and the `rows=` on the scan line.
