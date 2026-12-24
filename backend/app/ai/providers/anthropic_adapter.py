"""Anthropic Claude chat completion adapter."""

from __future__ import annotations

import httpx

from app.ai.providers.base import (
    AIProviderError,
    BaseAIProviderAdapter,
    ChatCompletionRequest,
    ChatCompletionResponse,
    ProviderCapabilities,
)


class AnthropicAdapter(BaseAIProviderAdapter):
    provider_key = "anthropic"
    capabilities = ProviderCapabilities(
        provider_key="anthropic",
        supports_chat=True,
        supports_streaming=True,
        supports_tools=True,
        supports_embeddings=False,
        requires_api_key=True,
        max_context_hint=200000,
    )

    async def chat_complete(self, request: ChatCompletionRequest) -> ChatCompletionResponse:
        key = self._require_key()
        system_prompt = "\n\n".join(m.content for m in request.messages if m.role == "system")
        messages = [
            {"role": m.role, "content": m.content}
            for m in request.messages
            if m.role in ("user", "assistant")
        ]
        body: dict = {
            "model": request.model,
            "max_tokens": request.max_tokens,
            "temperature": request.temperature,
            "messages": messages,
        }
        if system_prompt:
            body["system"] = system_prompt

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(
                    f"{self.base_url}/v1/messages",
                    headers={
                        "x-api-key": key,
                        "anthropic-version": "2023-06-01",
                    },
                    json=body,
                )
        except httpx.HTTPError as exc:
            raise AIProviderError(self.provider_key, f"Anthropic request failed: {exc.__class__.__name__}") from exc

        if resp.status_code != 200:
            raise AIProviderError(
                self.provider_key,
                f"Anthropic returned HTTP {resp.status_code}.",
                status_code=resp.status_code,
            )

        data = resp.json()
        blocks = data.get("content") or []
        content = "".join(b.get("text", "") for b in blocks if b.get("type") == "text")
        usage = data.get("usage") or {}
        in_tok = int(usage.get("input_tokens", 0))
        out_tok = int(usage.get("output_tokens", 0))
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
