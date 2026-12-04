# Copy any other required fields from the payload in test_applications.py
import pytest

from app.main import app
from app.cache import get_cache


NEW_APP = {"company_name": "Cache Corp", "job_title": "Backend Engineer"}


def list_apps(client, headers, **params):
    r = client.get("/applications", headers=headers, params=params)
    assert r.status_code == 200
    return r.json()


def list_keys(fake_cache):
    return [k for k in fake_cache.storage if not k.endswith(":version")]


def test_second_identical_list_is_served_from_cache(client, auth_headers, fake_cache, sample_application):
    list_apps(client, auth_headers)
    keys = list_keys(fake_cache)
    assert len(keys) == 1

    # Plant a fake page in the cache. If the next request returns it, it came from the cache.
    fake_cache.storage[keys[0]] = '{"items": [], "total": 999, "limit": 20, "offset": 0}'
    assert list_apps(client, auth_headers)["total"] == 999


def test_create_shows_up_in_next_list(client, auth_headers):
    before = list_apps(client, auth_headers)
    r = client.post("/applications", headers=auth_headers, json=NEW_APP)
    assert r.status_code == 201

    after = list_apps(client, auth_headers)
    assert after["total"] == before["total"] + 1
    assert r.json()["id"] in [a["id"] for a in after["items"]]


def test_update_shows_up_in_next_list(client, auth_headers, sample_application):
    app_id = sample_application["id"]
    list_apps(client, auth_headers)  # fill the cache
    r = client.patch(f"/applications/{app_id}", headers=auth_headers, json={"job_title": "Updated Title"})
    assert r.status_code == 200

    after = list_apps(client, auth_headers)
    titles = {a["id"]: a["job_title"] for a in after["items"]}
    assert titles[app_id] == "Updated Title"


def test_delete_shows_up_in_next_list(client, auth_headers, sample_application):
    app_id = sample_application["id"]
    before = list_apps(client, auth_headers)
    r = client.delete(f"/applications/{app_id}", headers=auth_headers)
    assert r.status_code == 204

    after = list_apps(client, auth_headers)
    assert after["total"] == before["total"] - 1
    assert app_id not in [a["id"] for a in after["items"]]


def test_other_users_write_does_not_bump_my_version(client, auth_headers, auth_headers_b, fake_cache):
    list_apps(client, auth_headers)
    before = {k: v for k, v in fake_cache.storage.items() if k.endswith(":version")}

    r = client.post("/applications", headers=auth_headers_b, json=NEW_APP)
    assert r.status_code == 201

    after = {k: v for k, v in fake_cache.storage.items() if k.endswith(":version")}
    changed = [k for k in after if after[k] != before.get(k)]
    assert len(changed) == 1  # only user B's counter moved


@pytest.fixture
def no_cache():
    app.dependency_overrides[get_cache] = lambda: None
    yield


def test_app_works_without_cache(client, auth_headers, no_cache):
    r = client.post("/applications", headers=auth_headers, json=NEW_APP)
    assert r.status_code == 201
    app_id = r.json()["id"]

    r = client.patch(f"/applications/{app_id}", headers=auth_headers, json={"job_title": "New"})
    assert r.status_code == 200

    assert list_apps(client, auth_headers)["total"] == 1

    r = client.delete(f"/applications/{app_id}", headers=auth_headers)
    assert r.status_code == 204