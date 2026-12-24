"""Ollama local model chat completion adapter."""

from __future__ import annotations

import httpx

from app.ai.providers.base import (
    AIProviderError,
    BaseAIProviderAdapter,
    ChatCompletionRequest,
    ChatCompletionResponse,
    ProviderCapabilities,
)


class OllamaAdapter(BaseAIProviderAdapter):
    provider_key = "ollama"
    capabilities = ProviderCapabilities(
        provider_key="ollama",
        supports_chat=True,
        supports_streaming=True,
        supports_tools=False,
        supports_embeddings=True,
        requires_api_key=False,
        max_context_hint=32768,
    )

    async def chat_complete(self, request: ChatCompletionRequest) -> ChatCompletionResponse:
        body = {
            "model": request.model,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "stream": False,
            "options": {"temperature": request.temperature},
        }
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(
                    f"{self.base_url}/api/chat",
                    json=body,
                )
        except httpx.HTTPError as exc:
            raise AIProviderError(self.provider_key, f"Ollama request failed: {exc.__class__.__name__}") from exc

        if resp.status_code != 200:
            raise AIProviderError(
                self.provider_key,
                f"Ollama returned HTTP {resp.status_code}.",
                status_code=resp.status_code,
            )

        data = resp.json()
        content = (data.get("message") or {}).get("content", "")
        in_tok = int(data.get("prompt_eval_count", 0))
        out_tok = int(data.get("eval_count", 0))
        return ChatCompletionResponse(
            provider_key=self.provider_key,
            model=data.get("model", request.model),
            content=content,
            usage={
                "prompt_tokens": in_tok,
                "completion_tokens": out_tok,
                "total_tokens": in_tok + out_tok,
            },
        )
