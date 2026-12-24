"""Real AI provider metadata, encrypted storage, and live connection testing.

Never exposes plaintext API keys after saving and never simulates a successful connection.
"""

from __future__ import annotations

import logging
import time
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.ai import AIModelConfig, AIProvider
from app.schemas.ai import (
    AIModelOption,
    AIProviderConfigureRequest,
    AIProviderResponse,
    AIProviderTestRequest,
    AIProviderTestResponse,
    ProviderKey,
)
from app.security.crypto import (
    CredentialEncryptionError,
    decrypt_secret,
    encrypt_secret,
    mask_secret,
)

logger = logging.getLogger(__name__)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _validate_base_url(url: str) -> str:
    cleaned = url.strip().rstrip("/")
    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("Base URL must start with http:// or https:// and include a valid host.")
    return cleaned


def _provider_catalog() -> dict[ProviderKey, dict[str, Any]]:
    settings = get_settings()
    return {
        "openai": {
            "display_name": "OpenAI",
            "description": "GPT models with streaming, tool calling, and embeddings support.",
            "requires_api_key": True,
            "default_base_url": settings.openai_base_url.rstrip("/"),
            "default_model": "gpt-4.1",
            "models": [
                AIModelOption(
                    model_id="gpt-4.1",
                    display_name="GPT-4.1",
                    context_window=1047576,
                    supports_streaming=True,
                    supports_tools=True,
                ),
                AIModelOption(
                    model_id="gpt-4o",
                    display_name="GPT-4o",
                    context_window=128000,
                    supports_streaming=True,
                    supports_tools=True,
                ),
                AIModelOption(
                    model_id="gpt-4o-mini",
                    display_name="GPT-4o mini",
                    context_window=128000,
                    supports_streaming=True,
                    supports_tools=True,
                ),
                AIModelOption(
                    model_id="text-embedding-3-large",
                    display_name="Text Embedding 3 Large",
                    supports_streaming=False,
                    supports_embeddings=True,
                    embedding_dimensions=3072,
                ),
            ],
        },
        "gemini": {
            "display_name": "Google Gemini",
            "description": "Gemini models with large context windows for whole-repo reasoning.",
            "requires_api_key": True,
            "default_base_url": settings.gemini_base_url.rstrip("/"),
            "default_model": "gemini-2.5-pro",
            "models": [
                AIModelOption(
                    model_id="gemini-2.5-pro",
                    display_name="Gemini 2.5 Pro",
                    context_window=1048576,
                    supports_streaming=True,
                    supports_tools=True,
                ),
                AIModelOption(
                    model_id="gemini-2.5-flash",
                    display_name="Gemini 2.5 Flash",
                    context_window=1048576,
                    supports_streaming=True,
                    supports_tools=True,
                ),
                AIModelOption(
                    model_id="text-embedding-004",
                    display_name="Text Embedding 004",
                    supports_streaming=False,
                    supports_embeddings=True,
                    embedding_dimensions=768,
                ),
            ],
        },
        "anthropic": {
            "display_name": "Anthropic Claude",
            "description": "Claude models tailored for deep code comprehension and refactoring.",
            "requires_api_key": True,
            "default_base_url": settings.anthropic_base_url.rstrip("/"),
            "default_model": "claude-sonnet-4-20250514",
            "models": [
                AIModelOption(
                    model_id="claude-sonnet-4-20250514",
                    display_name="Claude Sonnet 4",
                    context_window=200000,
                    supports_streaming=True,
                    supports_tools=True,
                ),
                AIModelOption(
                    model_id="claude-3-5-haiku-20241022",
                    display_name="Claude 3.5 Haiku",
                    context_window=200000,
                    supports_streaming=True,
                    supports_tools=True,
                ),
            ],
        },
        "ollama": {
            "display_name": "Ollama (Local)",
            "description": "Run local open-weights models privately on your own hardware.",
            "requires_api_key": False,
            "default_base_url": settings.ollama_base_url.rstrip("/"),
            "default_model": "qwen2.5-coder:14b",
            "models": [
                AIModelOption(
                    model_id="qwen2.5-coder:14b",
                    display_name="Qwen 2.5 Coder 14B",
                    context_window=32768,
                    supports_streaming=True,
                    supports_tools=False,
                ),
                AIModelOption(
                    model_id="deepseek-coder-v2:16b",
                    display_name="DeepSeek Coder V2 16B",
                    context_window=32768,
                    supports_streaming=True,
                    supports_tools=False,
                ),
                AIModelOption(
                    model_id="nomic-embed-text",
                    display_name="Nomic Embed Text",
                    supports_streaming=False,
                    supports_embeddings=True,
                    embedding_dimensions=768,
                ),
            ],
        },
    }


def _to_response(
    provider_key: ProviderKey,
    meta: dict[str, Any],
    record: AIProvider | None,
    storage_available: bool = True,
) -> AIProviderResponse:
    if record is None:
        return AIProviderResponse(
            provider_key=provider_key,
            display_name=meta["display_name"],
            description=meta["description"],
            requires_api_key=meta["requires_api_key"],
            base_url=meta["default_base_url"],
            default_base_url=meta["default_base_url"],
            has_api_key=False,
            api_key_mask=None,
            is_enabled=False,
            default_model=meta["default_model"],
            available_models=meta["models"],
            last_tested_at=None,
            last_test_status="untested",
            last_test_message=None,
            storage_available=storage_available,
        )

    status = record.last_test_status
    if status not in ("connected", "failed", "untested"):
        status = "untested"

    return AIProviderResponse(
        provider_key=provider_key,
        display_name=record.display_name,
        description=meta["description"],
        requires_api_key=meta["requires_api_key"],
        base_url=record.base_url,
        default_base_url=meta["default_base_url"],
        has_api_key=record.has_api_key,
        api_key_mask=record.api_key_mask,
        is_enabled=record.is_enabled,
        default_model=record.default_model or meta["default_model"],
        available_models=meta["models"],
        last_tested_at=record.last_tested_at,
        last_test_status=status,
        last_test_message=record.last_test_message,
        storage_available=storage_available,
    )


def list_providers(db: Session | None) -> list[AIProviderResponse]:
    catalog = _provider_catalog()
    records_by_key: dict[str, AIProvider] = {}
    storage_available = db is not None

    if db is not None:
        try:
            rows = db.scalars(select(AIProvider)).all()
            records_by_key = {row.provider_key: row for row in rows}
        except Exception as exc:
            logger.warning("Unable to query ai_providers table: %s", exc.__class__.__name__)
            storage_available = False

    return [
        _to_response(key, meta, records_by_key.get(key), storage_available=storage_available)
        for key, meta in catalog.items()
    ]


def configure_provider(db: Session, payload: AIProviderConfigureRequest) -> AIProviderResponse:
    catalog = _provider_catalog()
    meta = catalog[payload.provider_key]

    base_url = _validate_base_url(payload.base_url or meta["default_base_url"])

    record = db.scalar(
        select(AIProvider).where(AIProvider.provider_key == payload.provider_key)
    )
    if record is None:
        record = AIProvider(
            provider_key=payload.provider_key,
            display_name=meta["display_name"],
            base_url=base_url,
            is_enabled=payload.is_enabled,
            default_model=payload.default_model or meta["default_model"],
            last_test_status="untested",
        )
        db.add(record)
        db.flush()

        for idx, opt in enumerate(meta["models"]):
            db.add(
                AIModelConfig(
                    provider_id=record.id,
                    model_id=opt.model_id,
                    display_name=opt.display_name,
                    context_window=opt.context_window,
                    supports_streaming=opt.supports_streaming,
                    supports_tools=opt.supports_tools,
                    supports_embeddings=opt.supports_embeddings,
                    embedding_dimensions=opt.embedding_dimensions,
                    is_active=True,
                    is_default=(idx == 0),
                )
            )
    else:
        record.base_url = base_url
        record.is_enabled = payload.is_enabled
        if payload.default_model:
            record.default_model = payload.default_model

    if payload.clear_api_key:
        record.api_key_encrypted = None
        record.api_key_mask = None
        record.has_api_key = False
    elif payload.api_key is not None and payload.api_key.strip():
        raw_key = payload.api_key.strip()
        # Raises CredentialEncryptionError if ENCRYPTION_KEY is missing/invalid.
        # We intentionally refuse plaintext storage.
        record.api_key_encrypted = encrypt_secret(raw_key)
        record.api_key_mask = mask_secret(raw_key)
        record.has_api_key = True

    db.commit()
    db.refresh(record)
    return _to_response(payload.provider_key, meta, record, storage_available=True)


async def test_provider_connection(
    db: Session | None,
    payload: AIProviderTestRequest,
) -> AIProviderTestResponse:
    """Perform a real HTTP connectivity check against the selected provider."""
    catalog = _provider_catalog()
    meta = catalog[payload.provider_key]
    tested_at = _utc_now()

    record: AIProvider | None = None
    if db is not None:
        try:
            record = db.scalar(
                select(AIProvider).where(AIProvider.provider_key == payload.provider_key)
            )
        except Exception as exc:
            logger.warning("Could not load saved provider record: %s", exc.__class__.__name__)

    try:
        base_url = _validate_base_url(
            payload.base_url or (record.base_url if record else meta["default_base_url"])
        )
    except ValueError as exc:
        return AIProviderTestResponse(
            provider_key=payload.provider_key,
            connected=False,
            status="failed",
            latency_ms=None,
            message=str(exc),
            tested_at=tested_at,
        )

    api_key = (payload.api_key or "").strip()
    if not api_key and record and record.api_key_encrypted:
        try:
            api_key = decrypt_secret(record.api_key_encrypted)
        except CredentialEncryptionError as exc:
            return AIProviderTestResponse(
                provider_key=payload.provider_key,
                connected=False,
                status="failed",
                latency_ms=None,
                message=str(exc),
                tested_at=tested_at,
            )

    if meta["requires_api_key"] and not api_key:
        return AIProviderTestResponse(
            provider_key=payload.provider_key,
            connected=False,
            status="failed",
            latency_ms=None,
            message=f"An API key is required to test {meta['display_name']}.",
            tested_at=tested_at,
        )

    started = time.perf_counter()
    connected = False
    message = "Connection test did not complete."
    discovered_models: list[str] = []

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            if payload.provider_key == "openai":
                resp = await client.get(
                    f"{base_url}/models",
                    headers={"Authorization": f"Bearer {api_key}"},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    discovered_models = [
                        item.get("id", "")
                        for item in data.get("data", [])[:12]
                        if item.get("id")
                    ]
                    connected = True
                    message = f"Connected to OpenAI API ({len(discovered_models)} models returned in sample)."
                else:
                    message = f"OpenAI returned HTTP {resp.status_code}. Verify API key and base URL."

            elif payload.provider_key == "gemini":
                resp = await client.get(
                    f"{base_url}/v1beta/models",
                    params={"key": api_key},
                )
                if resp.status_code == 200:
                    data = resp.json()
                    discovered_models = [
                        item.get("name", "").replace("models/", "")
                        for item in data.get("models", [])[:12]
                        if item.get("name")
                    ]
                    connected = True
                    message = f"Connected to Google Gemini API ({len(discovered_models)} models returned in sample)."
                else:
                    message = f"Gemini API returned HTTP {resp.status_code}. Verify API key and base URL."

            elif payload.provider_key == "anthropic":
                resp = await client.get(
                    f"{base_url}/v1/models",
                    headers={
                        "x-api-key": api_key,
                        "anthropic-version": "2023-06-01",
                    },
                )
                if resp.status_code == 200:
                    data = resp.json()
                    discovered_models = [
                        item.get("id", "")
                        for item in data.get("data", [])[:12]
                        if item.get("id")
                    ]
                    connected = True
                    message = f"Connected to Anthropic API ({len(discovered_models)} models returned in sample)."
                else:
                    message = f"Anthropic API returned HTTP {resp.status_code}. Verify API key and base URL."

            elif payload.provider_key == "ollama":
                resp = await client.get(f"{base_url}/api/tags")
                if resp.status_code == 200:
                    data = resp.json()
                    discovered_models = [
                        item.get("name", "")
                        for item in data.get("models", [])
                        if item.get("name")
                    ]
                    connected = True
                    message = f"Connected to local Ollama ({len(discovered_models)} installed models found)."
                else:
                    message = f"Ollama returned HTTP {resp.status_code}. Ensure Ollama is running at {base_url}."
    except httpx.TimeoutException:
        message = f"Timed out connecting to {meta['display_name']} at {base_url}."
    except httpx.ConnectError:
        message = f"Could not reach {meta['display_name']} at {base_url}. Check the host, port, or network."
    except Exception as exc:
        logger.warning("Unexpected error testing %s: %s", payload.provider_key, exc.__class__.__name__)
        message = f"Connection check failed ({exc.__class__.__name__})."

    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    status_value = "connected" if connected else "failed"

    if db is not None and record is not None:
        try:
            record.last_tested_at = tested_at
            record.last_test_status = status_value
            record.last_test_message = message
            db.commit()
        except Exception as exc:
            db.rollback()
            logger.warning("Failed to persist test status: %s", exc.__class__.__name__)

    return AIProviderTestResponse(
        provider_key=payload.provider_key,
        connected=connected,
        status=status_value,
        latency_ms=latency_ms,
        message=message,
        discovered_models=discovered_models,
        tested_at=tested_at,
    )
