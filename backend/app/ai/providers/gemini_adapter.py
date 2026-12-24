"""Google Gemini chat completion adapter."""

from __future__ import annotations

import httpx

from app.ai.providers.base import (
    AIProviderError,
    BaseAIProviderAdapter,
    ChatCompletionRequest,
    ChatCompletionResponse,
    ProviderCapabilities,
)


class GeminiAdapter(BaseAIProviderAdapter):
    provider_key = "gemini"
    capabilities = ProviderCapabilities(
        provider_key="gemini",
        supports_chat=True,
        supports_streaming=True,
        supports_tools=True,
        supports_embeddings=True,
        requires_api_key=True,
        max_context_hint=1048576,
    )

    async def chat_complete(self, request: ChatCompletionRequest) -> ChatCompletionResponse:
        key = self._require_key()
        system_parts = [m.content for m in request.messages if m.role == "system"]
        contents = [
            {
                "role": "model" if m.role == "assistant" else "user",
                "parts": [{"text": m.content}],
            }
            for m in request.messages
            if m.role != "system"
        ]
        body: dict = {
            "contents": contents,
            "generationConfig": {
                "temperature": request.temperature,
                "maxOutputTokens": request.max_tokens,
            },
        }
        if system_parts:
            body["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_parts)}]}

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(
                    f"{self.base_url}/v1beta/models/{request.model}:generateContent",
                    params={"key": key},
                    json=body,
                )
        except httpx.HTTPError as exc:
            raise AIProviderError(self.provider_key, f"Gemini request failed: {exc.__class__.__name__}") from exc

        if resp.status_code != 200:
            raise AIProviderError(
                self.provider_key,
                f"Gemini returned HTTP {resp.status_code}.",
                status_code=resp.status_code,
            )

        data = resp.json()
        candidates = data.get("candidates") or []
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        content = "".join(p.get("text", "") for p in parts)
        meta = data.get("usageMetadata") or {}
        return ChatCompletionResponse(
            provider_key=self.provider_key,
            model=request.model,
            content=content,
            usage={
                "prompt_tokens": int(meta.get("promptTokenCount", 0)),
                "completion_tokens": int(meta.get("candidatesTokenCount", 0)),
                "total_tokens": int(meta.get("totalTokenCount", 0)),
            },
        )
