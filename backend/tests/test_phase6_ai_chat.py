"""Phase 6 tests: repository-aware AI chat, exact citations, history, and isolation."""

import io
import zipfile
from pathlib import Path

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from app.ai.providers.base import ChatCompletionResponse
from app.ai.router import provider_router
from app.core.config import get_settings
from app.database.base import Base
from app.database.session import get_engine, get_session_factory, reset_engine
from app.main import create_app
from app.models.ai import AIProvider
from app.security.rate_limit import auth_rate_limiter


def _make_zip(entries: dict[str, str]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path, content in entries.items():
            zf.writestr(path, content.encode("utf-8"))
    return buf.getvalue()


@pytest.fixture()
def chat_ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase6.db"
    storage_dir = tmp_path / "storage"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode("utf-8"))
    monkeypatch.setenv("CODEVISION_STORAGE_DIR", str(storage_dir))
    monkeypatch.setenv("APP_ENV", "testing")

    get_settings.cache_clear()
    reset_engine()
    auth_rate_limiter.reset()
    Base.metadata.create_all(bind=get_engine())

    app = create_app()
    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": "chatdev@example.com",
                "display_name": "Chat Dev",
                "password": "StrongPassword123!",
            },
        )
        csrf = reg.json()["csrf_token"]
        proj = client.post(
            "/api/v1/projects",
            json={"name": "Billing Service"},
            headers={"X-CSRF-Token": csrf},
        )
        pid = proj.json()["id"]
        archive = _make_zip(
            {
                "billing/invoice.py": (
                    "def calculate_invoice_total(items):\n"
                    "    return sum(i['price'] for i in items)\n"
                ),
            }
        )
        up = client.post(
            "/api/v1/repositories/upload",
            data={"project_id": pid},
            files={"file": ("billing.zip", archive, "application/zip")},
            headers={"X-CSRF-Token": csrf},
        )
        rid = up.json()["id"]
        client.post(f"/api/v1/intelligence/index/{rid}", headers={"X-CSRF-Token": csrf})
        yield client, csrf, pid, rid

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_chat_returns_honest_error_without_enabled_provider(chat_ctx):
    client, csrf, pid, rid = chat_ctx
    resp = client.post(
        "/api/v1/ai/chat",
        json={
            "project_id": pid,
            "repository_id": rid,
            "message": "Explain calculate_invoice_total",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 400
    assert "no ai provider is enabled" in resp.json()["detail"].lower()


def test_chat_persists_conversation_and_cites_matched_symbol(
    chat_ctx,
    monkeypatch: pytest.MonkeyPatch,
):
    client, csrf, pid, rid = chat_ctx
    db = get_session_factory()()
    try:
        db.add(
            AIProvider(
                provider_key="ollama",
                display_name="Ollama",
                base_url="http://127.0.0.1:11434",
                has_api_key=False,
                is_enabled=True,
                default_model="qwen2.5-coder:14b",
            )
        )
        db.commit()
    finally:
        db.close()

    captured_prompt = {}

    class StubAdapter:
        def __init__(self, *args, **kwargs):
            pass

        async def chat_complete(self, request):
            captured_prompt["system"] = request.messages[0].content
            return ChatCompletionResponse(
                provider_key="ollama",
                model=request.model,
                content="calculate_invoice_total sums item prices in invoice.py:L1.",
            )

    monkeypatch.setitem(provider_router.ADAPTER_CLASSES, "ollama", StubAdapter)

    resp = client.post(
        "/api/v1/ai/chat",
        json={
            "project_id": pid,
            "repository_id": rid,
            "message": "Explain calculate_invoice_total",
        },
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "calculate_invoice_total" in captured_prompt["system"]
    assert any(
        c["relative_path"] == "invoice.py" and c["line_start"] == 1
        for c in body["assistant_message"]["citations"]
    )

    conv_id = body["conversation"]["id"]
    convs = client.get(f"/api/v1/ai/conversations?project_id={pid}").json()
    assert len(convs) == 1
    msgs = client.get(f"/api/v1/ai/conversations/{conv_id}/messages").json()
    assert len(msgs) == 2

    # Another user cannot read conversation
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "outsider@example.com",
            "display_name": "Outsider",
            "password": "StrongPassword123!",
        },
    )
    assert client.get(f"/api/v1/ai/conversations/{conv_id}/messages").status_code == 404
