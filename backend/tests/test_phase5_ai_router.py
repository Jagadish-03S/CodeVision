"""Phase 5 tests: multi-provider AI adapters, capabilities, router fallback, and /ai/models."""

from pathlib import Path

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from app.ai.providers.base import (
    AIProviderError,
    ChatCompletionResponse,
    ChatMessage,
)
from app.ai.router import provider_router
from app.core.config import get_settings
from app.database.base import Base
from app.database.session import get_engine, get_session_factory, reset_engine
from app.main import create_app
from app.models.ai import AIProvider
from app.security.crypto import encrypt_secret


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase5.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode("utf-8"))
    monkeypatch.setenv("APP_ENV", "testing")

    get_settings.cache_clear()
    reset_engine()
    Base.metadata.create_all(bind=get_engine())

    app = create_app()
    with TestClient(app) as c:
        yield c

    reset_engine()
    get_settings.cache_clear()


def test_capabilities_endpoint_lists_all_four_providers(client: TestClient):
    resp = client.get("/api/v1/ai/capabilities")
    assert resp.status_code == 200
    data = resp.json()
    keys = {c["provider_key"] for c in data}
    assert keys == {"openai", "gemini", "anthropic", "ollama"}

    anthropic = next(c for c in data if c["provider_key"] == "anthropic")
    assert anthropic["supports_embeddings"] is False
    assert anthropic["requires_api_key"] is True

    ollama = next(c for c in data if c["provider_key"] == "ollama")
    assert ollama["requires_api_key"] is False


def test_models_endpoint_returns_catalog_with_dimensions(client: TestClient):
    resp = client.get("/api/v1/ai/models")
    assert resp.status_code == 200
    models = resp.json()
    assert len(models) >= 8
    embed = next(m for m in models if m["model_id"] == "text-embedding-3-large")
    assert embed["supports_embeddings"] is True
    assert embed["embedding_dimensions"] == 3072


@pytest.mark.asyncio
async def test_router_errors_when_no_provider_enabled(client: TestClient):
    db = get_session_factory()()
    try:
        with pytest.raises(AIProviderError) as exc:
            await provider_router.route_chat_completion(
                db, [ChatMessage(role="user", content="hello")]
            )
        assert "No AI provider is enabled" in str(exc.value)
    finally:
        db.close()


@pytest.mark.asyncio
async def test_router_falls_back_to_second_enabled_provider(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    db = get_session_factory()()
    try:
        db.add(
            AIProvider(
                provider_key="openai",
                display_name="OpenAI",
                base_url="https://api.openai.com/v1",
                api_key_encrypted=encrypt_secret("sk-fake"),
                api_key_mask="sk-••••fake",
                has_api_key=True,
                is_enabled=True,
                default_model="gpt-4o",
            )
        )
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

        class FailingAdapter:
            def __init__(self, *args, **kwargs):
                pass

            async def chat_complete(self, request):
                raise AIProviderError("openai", "Simulated outage", status_code=503)

        class WorkingAdapter:
            def __init__(self, *args, **kwargs):
                pass

            async def chat_complete(self, request):
                return ChatCompletionResponse(
                    provider_key="ollama",
                    model=request.model,
                    content="fallback response ok",
                )

        monkeypatch.setitem(provider_router.ADAPTER_CLASSES, "openai", FailingAdapter)
        monkeypatch.setitem(provider_router.ADAPTER_CLASSES, "ollama", WorkingAdapter)

        result = await provider_router.route_chat_completion(
            db,
            [ChatMessage(role="user", content="explain")],
            preferred_provider="openai",
        )
        assert result.provider_key == "ollama"
        assert result.content == "fallback response ok"
    finally:
        db.close()
