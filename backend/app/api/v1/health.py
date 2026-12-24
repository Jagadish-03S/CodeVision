"""Health check endpoint."""

from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import get_settings
from app.database.session import check_database_health
from app.schemas.health import DatabaseHealth, HealthResponse, SecurityHealth
from app.security.crypto import is_encryption_configured

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthResponse, summary="Application & database health")
def get_health() -> HealthResponse:
    settings = get_settings()
    db_status = check_database_health()
    overall = "healthy" if db_status["connected"] else "degraded"

    return HealthResponse(
        status=overall,
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        timestamp=datetime.now(timezone.utc),
        database=DatabaseHealth(**db_status),
        security=SecurityHealth(encryption_configured=is_encryption_configured()),
    )
