"""Phase 1 unit and integration tests for CodeVision backend."""

import os
from pathlib import Path

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.base import Base
from app.database.session import get_engine, reset_engine
from app.main import create_app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_codevision.db"
    fernet_key = Fernet.generate_key().decode("utf-8")

    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("ENCRYPTION_KEY", fernet_key)
    monkeypatch.setenv("APP_ENV", "testing")

    get_settings.cache_clear()
    reset_engine()

    Base.metadata.create_all(bind=get_engine())

    app = create_app()
    with TestClient(app) as test_client:
        yield test_client

    reset_engine()
    get_settings.cache_clear()


def test_health_endpoint_reports_connected_database(client: TestClient):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["service"] == "CodeVision"
    assert data["database"]["connected"] is True
    assert data["database"]["dialect"] == "sqlite"
    assert data["security"]["encryption_configured"] is True


def test_overview_returns_honest_empty_state(client: TestClient):
    resp = client.get("/api/v1/overview")
    assert resp.status_code == 200
    data = resp.json()
    assert data["database_connected"] is True
    assert data["total_projects"] == 0
    assert data["configured_ai_providers"] == 0
    assert data["connected_ai_providers"] == 0
    assert data["recent_projects"] == []
    assert data["language_distribution"] == []


def test_list_ai_providers_returns_all_four_providers(client: TestClient):
    resp = client.get("/api/v1/ai/providers")
    assert resp.status_code == 200
    providers = resp.json()
    keys = {p["provider_key"] for p in providers}
    assert keys == {"openai", "gemini", "anthropic", "ollama"}
    for p in providers:
        assert p["has_api_key"] is False
        assert p["last_test_status"] == "untested"


def test_configure_provider_encrypts_and_masks_api_key(client: TestClient):
    fake_secret = "sk-test-secret-key-9876543210"
    resp = client.post(
        "/api/v1/ai/providers/configure",
        json={
            "provider_key": "openai",
            "api_key": fake_secret,
            "default_model": "gpt-4o",
            "is_enabled": True,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["has_api_key"] is True
    assert body["is_enabled"] is True
    assert body["default_model"] == "gpt-4o"
    assert fake_secret not in resp.text
    assert body["api_key_mask"].startswith("sk-")
    assert body["api_key_mask"].endswith("3210")

    # Confirm listing also never leaks the plaintext key
    list_resp = client.get("/api/v1/ai/providers")
    assert fake_secret not in list_resp.text


def test_test_provider_requires_key_for_cloud_provider(client: TestClient):
    resp = client.post(
        "/api/v1/ai/providers/test",
        json={"provider_key": "anthropic"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["connected"] is False
    assert data["status"] == "failed"
    assert "API key is required" in data["message"]


def test_configure_provider_refuses_plaintext_without_encryption_key(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
):
    db_file = tmp_path / "test_no_key.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("ENCRYPTION_KEY", "")
    get_settings.cache_clear()
    reset_engine()
    Base.metadata.create_all(bind=get_engine())

    try:
        app = create_app()
        with TestClient(app) as c:
            resp = c.post(
                "/api/v1/ai/providers/configure",
                json={
                    "provider_key": "openai",
                    "api_key": "sk-should-not-be-stored-plaintext",
                    "is_enabled": True,
                },
            )
            assert resp.status_code == 500
            assert "ENCRYPTION_KEY" in resp.json()["detail"]
    finally:
        reset_engine()
        get_settings.cache_clear()


def test_health_reports_degraded_when_database_unreachable(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
):
    # Invalid postgres port to simulate unreachable DB
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://invalid:invalid@127.0.0.1:1/nope")
    get_settings.cache_clear()
    reset_engine()

    try:
        app = create_app()
        with TestClient(app) as c:
            resp = c.get("/api/v1/health")
            assert resp.status_code == 200
            data = resp.json()
            assert data["status"] == "degraded"
            assert data["database"]["connected"] is False
            assert data["database"]["error"] is not None
    finally:
        reset_engine()
        get_settings.cache_clear()
