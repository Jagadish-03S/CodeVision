"""Pydantic schemas for health check endpoint."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class DatabaseHealth(BaseModel):
    connected: bool
    dialect: str
    latency_ms: float | None = None
    error: str | None = None


class SecurityHealth(BaseModel):
    encryption_configured: bool


class HealthResponse(BaseModel):
    status: Literal["healthy", "degraded"]
    service: str
    version: str
    environment: str
    timestamp: datetime
    database: DatabaseHealth
    security: SecurityHealth
