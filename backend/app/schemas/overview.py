"""Pydantic schemas for dashboard overview summary."""

from pydantic import BaseModel


class LanguageStat(BaseModel):
    language: str
    count: int
    percentage: float


class RecentProjectItem(BaseModel):
    id: str
    name: str
    primary_language: str | None = None
    status: str
    updated_at: str


class OverviewSummaryResponse(BaseModel):
    database_connected: bool
    total_projects: int | None = None
    configured_ai_providers: int | None = None
    connected_ai_providers: int | None = None
    recent_projects: list[RecentProjectItem] = []
    language_distribution: list[LanguageStat] = []
    notice: str | None = None
