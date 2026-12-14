import random

from locust import HttpUser, between, task

STATUSES = ["applied", "interview", "offer", "rejected"]


class JobSeeker(HttpUser):
    wait_time = between(0.1, 0.5)

    def on_start(self):
        res = self.client.post(
            "/auth/login",
            data={"username": "heavy@seed.test", "password": "seedpass123"},
        )
        res.raise_for_status()
        token = res.json()["access_token"]
        self.client.headers["Authorization"] = f"Bearer {token}"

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