from datetime import timedelta

import pytest
from app.main import app
from app.queue import get_queue
from app.tasks import send_reminder

class FakeJob:
    def __init__(self, job_id: str):
        self.id = job_id

class FakeQueue:
    def __init__(self):
        self.calls = []

    def enqueue_in(self, delay, func, *args):
        self.calls.append((delay, func, args))
        return FakeJob("fake-job-1")

@pytest.fixture
def fake_queue():
    queue = FakeQueue()

    app.dependency_overrides[get_queue] = lambda: queue

    try:
        yield queue
    finally:
        app.dependency_overrides.pop(get_queue, None)

@pytest.fixture
def queue_is_none():
    q = FakeQueue()
    app.dependency_overrides[get_queue] = lambda: None

    try:
        yield q
    finally:
        app.dependency_overrides.pop(get_queue, None)

def test_create_reminder_queue_is_none(client, auth_headers, queue_is_none, sample_application):
    application_id = sample_application["id"]
    reminder = client.post(
        f"/applications/{application_id}/reminders",
        headers=auth_headers,
        json={"days": 7},
    )

    assert reminder.status_code == 503
    assert reminder.json()["detail"] == "Reminders are not available right now"


def test_create_reminder(client, auth_headers, fake_queue, sample_application):
    application_id = sample_application["id"]
    reminder = client.post(
        f"/applications/{application_id}/reminders",
        headers=auth_headers,
        json={"days": 7},
    )

    assert reminder.status_code == 202
    assert "job_id" in reminder.json()
    assert len(fake_queue.calls) == 1
    delay, func, args = fake_queue.calls[0]
    assert delay == timedelta(days=7)
    assert func is send_reminder
    assert args == (application_id,)


def test_another_users_application(client, auth_headers_b,fake_queue, sample_application):

    application_id = sample_application["id"]
    reminder = client.post(
        f"/applications/{application_id}/reminders",
        headers=auth_headers_b,
        json={"days": 7},
    )

    assert reminder.status_code == 404
    assert fake_queue.calls == []


def test_app_id_not_exist(client, auth_headers, fake_queue):
    app_id = 99999
    reminder = client.post(
        f"/applications/{app_id}/reminders",
        headers=auth_headers,
        json={"days": 5},
    )

    assert reminder.status_code == 404
    assert fake_queue.calls == []

@pytest.mark.parametrize("days", [0, 101])
def test_bad_days(client, auth_headers, fake_queue, sample_application, days):
    app_id = sample_application["id"]
    reminder = client.post(
        f"/applications/{app_id}/reminders",
        headers=auth_headers,
        json={"days": days},
    )

    assert reminder.status_code == 422
    assert fake_queue.calls == []

def test_no_token(client, fake_queue, sample_application):

    assert client.post(
        f"/applications/{sample_application["id"]}/reminders",
        json={"days": 7},
    ).status_code == 401