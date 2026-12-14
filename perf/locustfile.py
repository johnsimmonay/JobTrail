"""Load test for GET /applications, logged in as the heavy seed user (20k applications).

Seed first:   uv run python -m scripts.seed
Run (headless, fixed settings so before/after runs are comparable):
    uvx locust -f perf/locustfile.py --headless -u 20 -r 5 -t 60s \
        --host http://localhost:8001 --csv perf/results/<name>

Locust prints a table at the end; the "Aggregated" row has the p50 and p95 (ms).
"""
import random

from locust import HttpUser, between, task

STATUSES = ["applied", "interview", "offer", "rejected"]


class JobSeeker(HttpUser):
    wait_time = between(0.1, 0.5)

    def on_start(self):
        res = self.client.post(
            "/auth/login",
            data={"username": "heavy@seed.test", "password": "seedpass123"},
            name="/auth/login",
        )
        res.raise_for_status()
        self.client.headers["Authorization"] = f"Bearer {res.json()['access_token']}"

    @task(3)
    def first_page(self):
        self.client.get("/applications", name="/applications")

    @task(1)
    def filter_by_status(self):
        self.client.get(
            "/applications",
            params={"status": random.choice(STATUSES)},
            name="/applications?status",
        )
