"""Phase 8 tests: static Bug Detective findings and Code Quality metrics."""

import io
import zipfile
from pathlib import Path

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.base import Base
from app.database.session import get_engine, reset_engine
from app.main import create_app
from app.security.rate_limit import auth_rate_limiter


def _make_zip(entries: dict[str, str]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path, content in entries.items():
            zf.writestr(path, content.encode("utf-8"))
    return buf.getvalue()


@pytest.fixture()
def analysis_ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase8.db"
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
                "email": "qa@example.com",
                "display_name": "QA Dev",
                "password": "StrongPassword123!",
            },
        )
        csrf = reg.json()["csrf_token"]
        proj = client.post(
            "/api/v1/projects",
            json={"name": "Risky App"},
            headers={"X-CSRF-Token": csrf},
        )
        pid = proj.json()["id"]
        archive = _make_zip(
            {
                "risky.py": (
                    "def bad(items=[]):\n"
                    "    try:\n"
                    "        return eval('1+1')\n"
                    "    except:\n"
                    "        pass\n"
                ),
                "clean.ts": "export function ok(a: number) { return a * 2; }\n",
            }
        )
        up = client.post(
            "/api/v1/repositories/upload",
            data={"project_id": pid},
            files={"file": ("risky.zip", archive, "application/zip")},
            headers={"X-CSRF-Token": csrf},
        )
        assert up.status_code == 201
        yield client, pid

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_bug_detective_detects_python_issues(analysis_ctx):
    client, pid = analysis_ctx
    resp = client.get(f"/api/v1/analysis/{pid}/bugs")
    assert resp.status_code == 200
    data = resp.json()
    rule_ids = {f["rule_id"] for f in data["findings"]}
    assert "PY-MUTABLE-DEFAULT" in rule_ids
    assert "PY-DYNAMIC-EXEC" in rule_ids
    assert "PY-BARE-EXCEPT" in rule_ids
    assert "PY-SWALLOWED-EXCEPTION" in rule_ids
    assert data["counts"]["high"] >= 1


def test_quality_metrics_computes_scores(analysis_ctx):
    client, pid = analysis_ctx
    resp = client.get(f"/api/v1/analysis/{pid}/quality")
    assert resp.status_code == 200
    data = resp.json()
    assert data["files_analyzed"] == 2
    assert data["total_lines"] > 0
    assert 0 <= data["avg_maintainability"] <= 100
