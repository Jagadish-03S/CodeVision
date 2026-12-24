"""Phase 3 tests: safe ZIP ingestion, language detection, traversal defense, and file explorer."""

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


def _make_zip(entries: dict[str, bytes | str]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path, content in entries.items():
            data = content.encode("utf-8") if isinstance(content, str) else content
            zf.writestr(path, data)
    return buf.getvalue()


@pytest.fixture()
def ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase3.db"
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
                "email": "scanner@example.com",
                "display_name": "Scanner User",
                "password": "StrongPassword123!",
            },
        )
        assert reg.status_code == 201
        csrf = reg.json()["csrf_token"]

        proj = client.post(
            "/api/v1/projects",
            json={"name": "Sample Repo"},
            headers={"X-CSRF-Token": csrf},
        )
        assert proj.status_code == 201
        yield client, csrf, proj.json()["id"]

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_upload_valid_zip_detects_languages_and_reads_file(ctx):
    client, csrf, project_id = ctx
    archive = _make_zip(
        {
            "my-repo/src/app.py": "def hello():\n    return 'world'\n",
            "my-repo/web/index.ts": "export const x: number = 42;\n",
            "my-repo/README.md": "# My Repo\n",
            "my-repo/node_modules/pkg/ignored.js": "module.exports = {};",
        }
    )

    resp = client.post(
        "/api/v1/repositories/upload",
        data={"project_id": project_id},
        files={"file": ("my-repo.zip", archive, "application/zip")},
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 201, resp.text
    repo = resp.json()
    assert repo["file_count"] == 3  # node_modules ignored
    assert repo["language_breakdown"]["Python"] == 1
    assert repo["language_breakdown"]["TypeScript"] == 1
    assert repo["language_breakdown"]["Markdown"] == 1

    files_resp = client.get(f"/api/v1/repositories/{repo['id']}/files")
    assert files_resp.status_code == 200
    paths = [f["relative_path"] for f in files_resp.json()]
    assert "src/app.py" in paths  # single root folder stripped

    py_file = next(f for f in files_resp.json() if f["relative_path"] == "src/app.py")
    content_resp = client.get(
        f"/api/v1/repositories/{repo['id']}/files/{py_file['id']}/content"
    )
    assert content_resp.status_code == 200
    assert "def hello():" in content_resp.json()["content"]


def test_upload_rejects_path_traversal_zip(ctx):
    client, csrf, project_id = ctx
    bad_archive = _make_zip({"../../evil.py": "print('pwned')"})

    resp = client.post(
        "/api/v1/repositories/upload",
        data={"project_id": project_id},
        files={"file": ("bad.zip", bad_archive, "application/zip")},
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 400
    assert "traversal" in resp.json()["detail"].lower()


def test_upload_rejects_non_zip_file(ctx):
    client, csrf, project_id = ctx
    resp = client.post(
        "/api/v1/repositories/upload",
        data={"project_id": project_id},
        files={"file": ("script.py", b"print('hi')", "text/plain")},
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 400


def test_upload_rejects_invalid_zip_bytes(ctx):
    client, csrf, project_id = ctx
    resp = client.post(
        "/api/v1/repositories/upload",
        data={"project_id": project_id},
        files={"file": ("fake.zip", b"not a real zip archive", "application/zip")},
        headers={"X-CSRF-Token": csrf},
    )
    assert resp.status_code == 400
    assert "not a valid zip" in resp.json()["detail"].lower()


def test_cross_user_repository_isolation(ctx):
    client, csrf, project_id = ctx
    archive = _make_zip({"app.py": "x = 1\n"})
    upload = client.post(
        "/api/v1/repositories/upload",
        data={"project_id": project_id},
        files={"file": ("repo.zip", archive, "application/zip")},
        headers={"X-CSRF-Token": csrf},
    )
    repo_id = upload.json()["id"]

    # Switch to another user
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "other@example.com",
            "display_name": "Other User",
            "password": "StrongPassword123!",
        },
    )
    assert client.get(f"/api/v1/repositories/{repo_id}").status_code == 404
    assert client.get(f"/api/v1/repositories/{repo_id}/files").status_code == 404
