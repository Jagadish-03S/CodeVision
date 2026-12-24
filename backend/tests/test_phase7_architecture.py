"""Phase 7 tests: architecture graph generation and dependency listing."""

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
def arch_ctx(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase7.db"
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
                "email": "arch@example.com",
                "display_name": "Architect",
                "password": "StrongPassword123!",
            },
        )
        csrf = reg.json()["csrf_token"]
        proj = client.post(
            "/api/v1/projects",
            json={"name": "Graph App"},
            headers={"X-CSRF-Token": csrf},
        )
        pid = proj.json()["id"]
        archive = _make_zip(
            {
                "core/utils.py": "def add(a, b):\n    return a + b\n",
                "api/main.py": "import os\nfrom utils import add\n\ndef handler():\n    return add(1, 2)\n",
            }
        )
        up = client.post(
            "/api/v1/repositories/upload",
            data={"project_id": pid},
            files={"file": ("graph.zip", archive, "application/zip")},
            headers={"X-CSRF-Token": csrf},
        )
        rid = up.json()["id"]
        client.post(f"/api/v1/intelligence/index/{rid}", headers={"X-CSRF-Token": csrf})
        yield client, csrf, pid

    auth_rate_limiter.reset()
    reset_engine()
    get_settings.cache_clear()


def test_architecture_graph_internal_and_external(arch_ctx):
    client, _, pid = arch_ctx

    internal = client.get(f"/api/v1/architecture/{pid}").json()
    assert internal["stats"]["internal_nodes"] == 2
    assert internal["stats"]["external_nodes"] == 0
    assert internal["stats"]["edges"] == 1
    assert internal["stats"]["symbols"] == 2

    with_ext = client.get(f"/api/v1/architecture/{pid}?include_external=true").json()
    assert with_ext["stats"]["external_nodes"] == 1
    assert with_ext["stats"]["edges"] == 2

    deps = client.get(f"/api/v1/dependencies/{pid}").json()
    assert len(deps) == 2
