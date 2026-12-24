"""Provider-independent AI adapter interface and capability definitions."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field


class AIProviderError(RuntimeError):
    """Raised when an AI provider call fails or is misconfigured."""

    def __init__(self, provider_key: str, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.provider_key = provider_key
        self.status_code = status_code


@dataclass(frozen=True)
class ProviderCapabilities:
    provider_key: str
    supports_chat: bool = True
    supports_streaming: bool = True
    supports_tools: bool = False
    supports_embeddings: bool = False
    requires_api_key: bool = True
    max_context_hint: int | None = None


@dataclass
class ChatMessage:
    role: str  # system, user, assistant
    content: str


@dataclass
class ChatCompletionRequest:
    messages: list[ChatMessage]
    model: str
    temperature: float = 0.2
    max_tokens: int = 1024


@dataclass
class ChatCompletionResponse:
    provider_key: str
    model: str
    content: str
    usage: dict[str, int] = field(default_factory=dict)


class BaseAIProviderAdapter(ABC):
    provider_key: str
    capabilities: ProviderCapabilities

    def __init__(self, base_url: str, api_key: str | None = None, timeout: float = 30.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.timeout = timeout

    def _require_key(self) -> str:
        if self.capabilities.requires_api_key and not (self.api_key and self.api_key.strip()):
            raise AIProviderError(
                self.provider_key,
                f"API key is required for provider '{self.provider_key}'.",
                status_code=400,
            )
        return (self.api_key or "").strip()

    @abstractmethod
    async def chat_complete(self, request: ChatCompletionRequest) -> ChatCompletionResponse:
        """Send a chat completion request and return normalized output."""
