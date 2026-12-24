"""OpenAI chat completion adapter."""

from __future__ import annotations

import httpx

from app.ai.providers.base import (
    AIProviderError,
    BaseAIProviderAdapter,
    ChatCompletionRequest,
    ChatCompletionResponse,
    ProviderCapabilities,
)


class OpenAIAdapter(BaseAIProviderAdapter):
    provider_key = "openai"
    capabilities = ProviderCapabilities(
        provider_key="openai",
        supports_chat=True,
        supports_streaming=True,
        supports_tools=True,
        supports_embeddings=True,
        requires_api_key=True,
        max_context_hint=1047576,
    )

    async def chat_complete(self, request: ChatCompletionRequest) -> ChatCompletionResponse:
        key = self._require_key()
        payload = {
            "model": request.model,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
        }
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {key}"},
                    json=payload,
                )
        except httpx.HTTPError as exc:
            raise AIProviderError(self.provider_key, f"OpenAI request failed: {exc.__class__.__name__}") from exc

        if resp.status_code != 200:
            raise AIProviderError(
                self.provider_key,
                f"OpenAI returned HTTP {resp.status_code}.",
                status_code=resp.status_code,
            )

        data = resp.json()
        choices = data.get("choices") or []
        content = choices[0]["message"]["content"] if choices else ""
        usage = data.get("usage") or {}
        return ChatCompletionResponse(
            provider_key=self.provider_key,
            model=data.get("model", request.model),
            content=content,
            usage={
                "prompt_tokens": int(usage.get("prompt_tokens", 0)),
                "completion_tokens": int(usage.get("completion_tokens", 0)),
                "total_tokens": int(usage.get("total_tokens", 0)),
            },
        )
