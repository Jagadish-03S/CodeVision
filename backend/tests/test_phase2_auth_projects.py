"""Phase 2 tests: Argon2id auth, session management, CSRF, settings, and isolated project CRUD."""

from pathlib import Path

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.base import Base
from app.database.session import get_engine, reset_engine
from app.main import create_app
from app.security.rate_limit import auth_rate_limiter


@pytest.fixture()
def app_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase2.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode("utf-8"))
    monkeypatch.setenv("APP_ENV", "testing")

    get_settings.cache_clear()
    reset_engine()
    auth_rate_limiter.reset()
    Base.metadata.create_all(bind=get_engine())

    app = create_app()
    with TestClient(app) as client:
        yield client

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def _register(client: TestClient, email: str, name: str = "Dev User", password: str = "StrongPass123!"):
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "display_name": name, "password": password},
    )
    assert res.status_code == 201, res.text
    csrf = res.json()["csrf_token"]
    assert csrf
    return res, csrf


def test_register_me_logout_and_relogin(app_client: TestClient):
    res, csrf = _register(app_client, "alice@example.com", "Alice")
    assert res.json()["user"]["email"] == "alice@example.com"
    assert "password" not in res.text.lower()

    # Duplicate email returns 409
    dup = app_client.post(
        "/api/v1/auth/register",
        json={"email": "alice@example.com", "display_name": "Alice2", "password": "StrongPass123!"},
    )
    assert dup.status_code == 409

    # /me works with session cookie
    me = app_client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["user"]["display_name"] == "Alice"

    # Logout without CSRF fails with 403
    bad_logout = app_client.post("/api/v1/auth/logout")
    assert bad_logout.status_code == 403

    # Logout with CSRF succeeds and revokes session
    ok_logout = app_client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    assert ok_logout.status_code == 200

    assert app_client.get("/api/v1/auth/me").status_code == 401

    # Wrong password rejected
    bad_login = app_client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Correct password creates new session
    ok_login = app_client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "StrongPass123!"},
    )
    assert ok_login.status_code == 200
    assert app_client.get("/api/v1/auth/me").status_code == 200


def test_projects_require_auth_and_csrf(app_client: TestClient):
    assert app_client.get("/api/v1/projects").status_code == 401
    assert app_client.post("/api/v1/projects", json={"name": "Nope"}).status_code == 401

    _, csrf = _register(app_client, "bob@example.com", "Bob")

    # Missing CSRF rejected
    no_csrf = app_client.post("/api/v1/projects", json={"name": "Core API"})
    assert no_csrf.status_code == 403

    # Valid create
    created = app_client.post(
        "/api/v1/projects",
        json={
            "name": "Core API",
            "description": "Main backend service",
            "primary_language": "Python",
            "source_type": "empty",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert created.status_code == 201
    project = created.json()
    assert project["slug"] == "core-api"
    pid = project["id"]

    # Duplicate name gets unique slug
    created2 = app_client.post(
        "/api/v1/projects",
        json={"name": "Core API"},
        headers={"X-CSRF-Token": csrf},
    )
    assert created2.status_code == 201
    assert created2.json()["slug"] == "core-api-2"

    # Search
    listed = app_client.get("/api/v1/projects?q=core")
    assert listed.status_code == 200
    assert len(listed.json()) == 2

    # Update
    updated = app_client.patch(
        f"/api/v1/projects/{pid}",
        json={"name": "Core Engine", "primary_language": "Rust"},
        headers={"X-CSRF-Token": csrf},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Core Engine"
    assert updated.json()["slug"] == "core-engine"
    assert updated.json()["primary_language"] == "Rust"

    # Overview reflects authenticated user's real projects
    ov = app_client.get("/api/v1/overview")
    assert ov.status_code == 200
    assert ov.json()["total_projects"] == 2
    assert ov.json()["notice"] is None

    # Delete
    deleted = app_client.delete(
        f"/api/v1/projects/{pid}",
        headers={"X-CSRF-Token": csrf},
    )
    assert deleted.status_code == 204
    assert app_client.get(f"/api/v1/projects/{pid}").status_code == 404


def test_cross_user_project_isolation(app_client: TestClient):
    _, csrf_a = _register(app_client, "usera@example.com", "User A")
    res = app_client.post(
        "/api/v1/projects",
        json={"name": "Private Repo A"},
        headers={"X-CSRF-Token": csrf_a},
    )
    pid_a = res.json()["id"]

    # Logout User A, register User B
    app_client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf_a})
    _, csrf_b = _register(app_client, "userb@example.com", "User B")

    assert app_client.get("/api/v1/projects").json() == []
    assert app_client.get(f"/api/v1/projects/{pid_a}").status_code == 404
    assert (
        app_client.patch(
            f"/api/v1/projects/{pid_a}",
            json={"name": "Hacked"},
            headers={"X-CSRF-Token": csrf_b},
        ).status_code
        == 404
    )
    assert (
        app_client.delete(
            f"/api/v1/projects/{pid_a}",
            headers={"X-CSRF-Token": csrf_b},
        ).status_code
        == 404
    )


def test_user_settings_persistence(app_client: TestClient):
    assert app_client.get("/api/v1/settings").status_code == 401
    _, csrf = _register(app_client, "prefs@example.com", "Prefs User")

    initial = app_client.get("/api/v1/settings")
    assert initial.status_code == 200
    assert initial.json()["theme"] == "dark"
    assert initial.json()["reduced_motion"] is False

    updated = app_client.patch(
        "/api/v1/settings",
        json={"reduced_motion": True, "preferences": {"sidebar_compact": True}},
        headers={"X-CSRF-Token": csrf},
    )
    assert updated.status_code == 200
    assert updated.json()["reduced_motion"] is True
    assert updated.json()["preferences"]["sidebar_compact"] is True
