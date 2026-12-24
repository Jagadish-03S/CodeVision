"""Phase 9 tests: security scanning (with secret redaction), documentation generation, and report export."""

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
def sec_ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase9.db"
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
                "email": "sec@example.com",
                "display_name": "Sec Dev",
                "password": "StrongPassword123!",
            },
        )
        csrf = reg.json()["csrf_token"]
        proj = client.post(
            "/api/v1/projects",
            json={"name": "Secure App", "description": "Phase 9 test repo"},
            headers={"X-CSRF-Token": csrf},
        )
        pid = proj.json()["id"]
        fake_secret_value = "super_secret_token_value_12345"
        archive = _make_zip(
            {
                "config.py": (
                    f'api_key = "{fake_secret_value}"\n'
                    "DEBUG = True\n"
                    "import subprocess\n"
                    "def run(cmd):\n"
                    "    return subprocess.run(cmd, shell=True)\n"
                ),
            }
        )
        up = client.post(
            "/api/v1/repositories/upload",
            data={"project_id": pid},
            files={"file": ("secure.zip", archive, "application/zip")},
            headers={"X-CSRF-Token": csrf},
        )
        rid = up.json()["id"]
        client.post(f"/api/v1/intelligence/index/{rid}", headers={"X-CSRF-Token": csrf})
        yield client, pid, fake_secret_value

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_security_scan_detects_issues_and_masks_secret(sec_ctx):
    client, pid, raw_secret = sec_ctx
    resp = client.get(f"/api/v1/security/{pid}")
    assert resp.status_code == 200
    assert raw_secret not in resp.text  # secret MUST be redacted
    data = resp.json()
    rules = {f["rule_id"] for f in data["findings"]}
    assert "SEC-HARDCODED-SECRET" in rules
    assert "SEC-SHELL-TRUE" in rules
    assert "SEC-DEBUG-TRUE" in rules
    assert data["counts"]["high"] >= 2


def test_documentation_and_reports_generation(sec_ctx):
    client, pid, _ = sec_ctx

    doc = client.get(f"/api/v1/documentation/{pid}/generate")
    assert doc.status_code == 200
    md = doc.json()["markdown"]
    assert "# Secure App" in md
    assert "config.py" in md
    assert "run" in md

    rep_md = client.get(f"/api/v1/reports/{pid}/export?format=markdown")
    assert rep_md.status_code == 200
    assert "CodeVision Report — Secure App" in rep_md.json()["content"]

    rep_json = client.get(f"/api/v1/reports/{pid}/export?format=json")
    assert rep_json.status_code == 200
    assert rep_json.json()["summary"]["security_findings"] >= 3
