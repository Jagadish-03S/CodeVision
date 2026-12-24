"""Pydantic schemas for repository ingestion and Code Explorer."""

from datetime import datetime

from pydantic import BaseModel


class RepositoryResponse(BaseModel):
    id: str
    project_id: str
    name: str
    source_type: str
    file_count: int
    total_size_bytes: int
    language_breakdown: dict[str, int]
    status: str
    created_at: datetime
    updated_at: datetime


class ProjectFileResponse(BaseModel):
    id: str
    repository_id: str
    relative_path: str
    extension: str | None = None
    language: str | None = None
    size_bytes: int
    line_count: int
    is_binary: bool


class ProjectFileContentResponse(BaseModel):
    id: str
    relative_path: str
    language: str | None = None
    size_bytes: int
    line_count: int
    is_binary: bool
    truncated: bool = False
    content: str
