[![CI](https://github.com/johnsimmonay/JobTrail/actions/workflows/ci.yml/badge.svg)](https://github.com/johnsimmonay/JobTrail/actions/workflows/ci.yml)

# JOBTRAIL

## How to run (WSL Ubuntu)

activate virtual environtment
- source .venv/bin/activate

run uvicorn server
- uvicorn app.main:app --reload

## Running tests

python -m pytest -v (in project root)
