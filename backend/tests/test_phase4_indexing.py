"""Phase 4 tests: static AST/symbol extraction, dependency resolution, and search APIs."""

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
def repo_ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase4.db"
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
                "email": "indexer@example.com",
                "display_name": "Indexer Dev",
                "password": "StrongPassword123!",
            },
        )
        csrf = reg.json()["csrf_token"]
        proj = client.post(
            "/api/v1/projects",
            json={"name": "Indexed App"},
            headers={"X-CSRF-Token": csrf},
        )
        archive = _make_zip(
            {
                "app/helpers.py": "def format_name(name: str) -> str:\n    return name.strip()\n",
                "app/main.py": (
                    "import os\n"
                    "from helpers import format_name\n\n"
                    "class Service:\n"
                    "    pass\n\n"
                    "async def run_app():\n"
                    "    return format_name('cv')\n"
                ),
                "web/client.ts": (
                    "import { helper } from './util';\n"
                    "export interface UserProfile { id: string }\n"
                    "export function greet(u: UserProfile) { return helper(u.id); }\n"
                ),
            }
        )
        upload = client.post(
            "/api/v1/repositories/upload",
            data={"project_id": proj.json()["id"]},
            files={"file": ("indexed.zip", archive, "application/zip")},
            headers={"X-CSRF-Token": csrf},
        )
        assert upload.status_code == 201
        yield client, csrf, upload.json()["id"]

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_index_extracts_python_ast_and_ts_symbols(repo_ctx):
    client, csrf, repo_id = repo_ctx

    idx_resp = client.post(
        f"/api/v1/intelligence/index/{repo_id}",
        headers={"X-CSRF-Token": csrf},
    )
    assert idx_resp.status_code == 200, idx_resp.text
    summary = idx_resp.json()
    assert summary["files_scanned"] == 3
    assert summary["symbols_indexed"] >= 5
    assert summary["dependencies_indexed"] >= 3
    assert set(summary["languages_parsed"]) == {"Python", "TypeScript"}

    syms = client.get(f"/api/v1/intelligence/{repo_id}/symbols").json()
    names = {s["name"] for s in syms}
    assert {"format_name", "Service", "run_app", "UserProfile", "greet"}.issubset(names)

    # Search filter works
    filtered = client.get(f"/api/v1/intelligence/{repo_id}/symbols?q=Service").json()
    assert len(filtered) == 1
    assert filtered[0]["kind"] == "class"
    assert filtered[0]["parser_engine"] == "python-ast"

    # Dependency resolution links internal Python import to helpers.py
    deps = client.get(f"/api/v1/intelligence/{repo_id}/dependencies").json()
    helpers_dep = next(d for d in deps if d["target_module"] == "helpers")
    assert helpers_dep["target_path"] == "app/helpers.py"


def test_indexing_is_idempotent_and_isolated(repo_ctx):
    client, csrf, repo_id = repo_ctx

    first = client.post(f"/api/v1/intelligence/index/{repo_id}", headers={"X-CSRF-Token": csrf}).json()
    second = client.post(f"/api/v1/intelligence/index/{repo_id}", headers={"X-CSRF-Token": csrf}).json()
    assert first["symbols_indexed"] == second["symbols_indexed"]
    assert first["dependencies_indexed"] == second["dependencies_indexed"]

    # Another user cannot read or re-index
    client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    reg2 = client.post(
        "/api/v1/auth/register",
        json={
            "email": "stranger@example.com",
            "display_name": "Stranger",
            "password": "StrongPassword123!",
        },
    )
    csrf2 = reg2.json()["csrf_token"]
    assert client.post(f"/api/v1/intelligence/index/{repo_id}", headers={"X-CSRF-Token": csrf2}).status_code == 404
    assert client.get(f"/api/v1/intelligence/{repo_id}/symbols").status_code == 404
