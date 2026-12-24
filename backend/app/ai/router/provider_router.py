"""Multi-provider AI router with capability discovery and fallback ordering."""

from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.providers.anthropic_adapter import AnthropicAdapter
from app.ai.providers.base import (
    AIProviderError,
    BaseAIProviderAdapter,
    ChatCompletionRequest,
    ChatCompletionResponse,
    ChatMessage,
    ProviderCapabilities,
)
from app.ai.providers.gemini_adapter import GeminiAdapter
from app.ai.providers.ollama_adapter import OllamaAdapter
from app.ai.providers.openai_adapter import OpenAIAdapter
from app.models.ai import AIProvider
from app.security.crypto import CredentialEncryptionError, decrypt_secret

logger = logging.getLogger(__name__)

ADAPTER_CLASSES: dict[str, type[BaseAIProviderAdapter]] = {
    "openai": OpenAIAdapter,
    "gemini": GeminiAdapter,
    "anthropic": AnthropicAdapter,
    "ollama": OllamaAdapter,
}


def get_all_capabilities() -> list[ProviderCapabilities]:
    return [cls.capabilities for cls in ADAPTER_CLASSES.values()]


def build_adapter(record: AIProvider) -> BaseAIProviderAdapter:
    adapter_cls = ADAPTER_CLASSES.get(record.provider_key)
    if adapter_cls is None:
        raise AIProviderError(
            record.provider_key,
            f"Unsupported AI provider '{record.provider_key}'.",
            status_code=400,
        )

    api_key: str | None = None
    if record.api_key_encrypted:
        try:
            api_key = decrypt_secret(record.api_key_encrypted)
        except CredentialEncryptionError as exc:
            raise AIProviderError(record.provider_key, str(exc), status_code=500) from exc

    return adapter_cls(base_url=record.base_url, api_key=api_key)


async def route_chat_completion(
    db: Session,
    messages: list[ChatMessage],
    preferred_provider: str | None = None,
    preferred_model: str | None = None,
    temperature: float = 0.2,
    max_tokens: int = 1024,
) -> ChatCompletionResponse:
    """Route a chat request to the preferred enabled provider, falling back cleanly."""
    rows = db.scalars(select(AIProvider).where(AIProvider.is_enabled.is_(True))).all()
    if not rows:
        raise AIProviderError(
            "router",
            "No AI provider is enabled. Configure and enable OpenAI, Gemini, Anthropic, or Ollama in AI Settings.",
            status_code=400,
        )

    ordered = sorted(
        rows,
        key=lambda r: (
            0 if preferred_provider and r.provider_key == preferred_provider else 1,
            0 if r.last_test_status == "connected" else 1,
            r.provider_key,
        ),
    )

    errors: list[str] = []
    for record in ordered:
        model = (
            preferred_model
            if preferred_provider and record.provider_key == preferred_provider and preferred_model
            else record.default_model
        )
        if not model:
            errors.append(f"{record.provider_key}: no default model configured")
            continue

        try:
            adapter = build_adapter(record)
            return await adapter.chat_complete(
                ChatCompletionRequest(
                    messages=messages,
                    model=model,
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
            )
        except AIProviderError as exc:
            logger.warning("AI provider '%s' failed during routing: %s", record.provider_key, exc)
            errors.append(f"{record.provider_key}: {exc}")

    raise AIProviderError(
        "router",
        "All enabled AI providers failed: " + " | ".join(errors),
        status_code=502,
    )
