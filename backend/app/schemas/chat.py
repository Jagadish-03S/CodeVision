"""Pydantic schemas for repository-aware AI chat and conversations."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class AIChatRequest(BaseModel):
    project_id: str
    repository_id: str | None = None
    conversation_id: str | None = None
    message: str = Field(min_length=1, max_length=8000)
    provider_key: str | None = None
    model_id: str | None = None


class AIMessageResponse(BaseModel):
    id: str
    conversation_id: str
    role: str
    content: str
    citations: list[dict[str, Any]] = Field(default_factory=list)
    provider_key: str | None = None
    model_id: str | None = None
    created_at: datetime


class AIConversationResponse(BaseModel):
    id: str
    project_id: str
    repository_id: str | None = None
    title: str
    provider_key: str | None = None
    model_id: str | None = None
    created_at: datetime
    updated_at: datetime


class AIChatResponse(BaseModel):
    conversation: AIConversationResponse
    user_message: AIMessageResponse
    assistant_message: AIMessageResponse
