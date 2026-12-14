-- EXPLAIN ANALYZE the two queries GET /applications runs for the heavy seed user.
-- Mirrors app/services/application_service.py list_applications (no filters, limit 20).
-- Run: docker compose exec -T db psql -U <user> -d <db> < perf/explain_list.sql

SELECT id AS uid FROM users WHERE email = 'heavy@seed.test' \gset

\echo '=== Page query: newest 20 applications ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM applications
WHERE user_id = :uid
ORDER BY applied_date DESC, id DESC
LIMIT 20 OFFSET 0;

\echo '=== Page query with status filter ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM applications
WHERE user_id = :uid AND status = 'interview'
ORDER BY applied_date DESC, id DESC
LIMIT 20 OFFSET 0;

\echo '=== Count query (for "total") ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT count(*) FROM (SELECT * FROM applications WHERE user_id = :uid) AS sub;
