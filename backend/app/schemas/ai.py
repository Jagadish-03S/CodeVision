"""Pydantic schemas for AI provider configuration and testing."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ProviderKey = Literal["openai", "gemini", "anthropic", "ollama"]


class AIModelOption(BaseModel):
    model_id: str
    display_name: str
    context_window: int | None = None
    supports_streaming: bool = True
    supports_tools: bool = False
    supports_embeddings: bool = False
    embedding_dimensions: int | None = None


class AIProviderResponse(BaseModel):
    provider_key: ProviderKey
    display_name: str
    description: str
    requires_api_key: bool
    base_url: str
    default_base_url: str
    has_api_key: bool
    api_key_mask: str | None = None
    is_enabled: bool
    default_model: str | None = None
    available_models: list[AIModelOption] = Field(default_factory=list)
    last_tested_at: datetime | None = None
    last_test_status: Literal["connected", "failed", "untested"] = "untested"
    last_test_message: str | None = None
    storage_available: bool = True


class AIProviderConfigureRequest(BaseModel):
    provider_key: ProviderKey
    base_url: str | None = Field(default=None, max_length=512)
    api_key: str | None = Field(default=None, max_length=512)
    default_model: str | None = Field(default=None, max_length=160)
    is_enabled: bool = True
    clear_api_key: bool = False


class AIProviderTestRequest(BaseModel):
    provider_key: ProviderKey
    base_url: str | None = Field(default=None, max_length=512)
    api_key: str | None = Field(default=None, max_length=512)
    default_model: str | None = Field(default=None, max_length=160)


class AIProviderTestResponse(BaseModel):
    provider_key: ProviderKey
    connected: bool
    status: Literal["connected", "failed"]
    latency_ms: float | None = None
    message: str
    discovered_models: list[str] = Field(default_factory=list)
    tested_at: datetime
