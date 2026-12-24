"""Phase 10 tests: AI refactoring diff preview and explicit user approval enforcement."""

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
def ref_ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase10.db"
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
                "email": "ref@example.com",
                "display_name": "Refactor Dev",
                "password": "StrongPassword123!",
            },
        )
        csrf = reg.json()["csrf_token"]
        proj = client.post(
            "/api/v1/projects",
            json={"name": "Refactor Repo"},
            headers={"X-CSRF-Token": csrf},
        )
        up = client.post(
            "/api/v1/repositories/upload",
            data={"project_id": proj.json()["id"]},
            files={"file": ("ref.zip", _make_zip({"calc.py": "def f(x):\n    return x+1\n"}), "application/zip")},
            headers={"X-CSRF-Token": csrf},
        )
        rid = up.json()["id"]
        fid = client.get(f"/api/v1/repositories/{rid}/files").json()[0]["id"]
        yield client, csrf, rid, fid

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_refactor_suggest_diff_and_require_approval(ref_ctx, monkeypatch: pytest.MonkeyPatch):
    client, csrf, rid, fid = ref_ctx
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

    class StubAdapter:
        def __init__(self, *args, **kwargs):
            pass

        async def chat_complete(self, request):
            return ChatCompletionResponse(
                provider_key="ollama",
                model=request.model,
                content="def increment(value: int) -> int:\n    return value + 1\n",
            )

    monkeypatch.setitem(provider_router.ADAPTER_CLASSES, "ollama", StubAdapter)

    sug = client.post(
        "/api/v1/refactor/suggest",
        json={"repository_id": rid, "file_id": fid, "goal": "Add type hints and clearer naming"},
        headers={"X-CSRF-Token": csrf},
    )
    assert sug.status_code == 200
    body = sug.json()
    assert "--- a/calc.py" in body["unified_diff"]
    assert "+++ b/calc.py" in body["unified_diff"]

    # Refuses apply without explicit approval
    denied = client.post(
        "/api/v1/refactor/apply",
        json={"repository_id": rid, "file_id": fid, "proposed_code": body["proposed_code"], "approved": False},
        headers={"X-CSRF-Token": csrf},
    )
    assert denied.status_code == 400

    # Applies cleanly once approved
    applied = client.post(
        "/api/v1/refactor/apply",
        json={"repository_id": rid, "file_id": fid, "proposed_code": body["proposed_code"], "approved": True},
        headers={"X-CSRF-Token": csrf},
    )
    assert applied.status_code == 200
    assert applied.json()["status"] == "applied"

    updated_content = client.get(f"/api/v1/repositories/{rid}/files/{fid}/content").json()["content"]
    assert "def increment(value: int) -> int:" in updated_content
