# JobTrail metrics

Every number here was measured on my machine (WSL2, local Docker) unless noted.
Format: date, what, command, result.

## Baseline (2026-12-11)

| What | Command | Result |
|---|---|---|
| Tests | `uv run pytest` | 69 passed in 28.16s |
| Coverage | `uv run pytest --cov=app --cov-report=term-missing` | 95% (353/372 statements) |
| API image size | `docker compose build api` + `docker image ls` | 362MB (python:3.14-slim + uv) |
| CI test job | GitHub Actions, latest green run on main | 37s |

Not covered yet: `tasks.py` send_reminder body, `main.py` crash branch of the logging middleware, real `get_db`.

