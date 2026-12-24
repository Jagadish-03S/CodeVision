"""Pydantic schemas for project management CRUD."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ProjectSourceType = Literal["empty", "zip", "github", "local"]


class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    primary_language: str | None = Field(default=None, max_length=64)
    source_type: ProjectSourceType = "empty"


class ProjectUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    primary_language: str | None = Field(default=None, max_length=64)
    status: str | None = Field(default=None, max_length=32)


class ProjectResponse(BaseModel):
    id: str
    owner_id: str
    name: str
    slug: str
    description: str | None = None
    primary_language: str | None = None
    source_type: str
    status: str
    created_at: datetime
    updated_at: datetime
