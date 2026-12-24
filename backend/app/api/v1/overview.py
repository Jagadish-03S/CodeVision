"""Dashboard overview summary endpoint backed by real database queries."""

from collections import Counter

from fastapi import APIRouter, Request
from sqlalchemy import func, select

from app.database.session import check_database_health, get_db
from app.models.ai import AIProvider
from app.models.project import Project
from app.schemas.overview import (
    LanguageStat,
    OverviewSummaryResponse,
    RecentProjectItem,
)
from app.security.session import get_session_from_request

router = APIRouter(prefix="/overview", tags=["Overview"])


@router.get("", response_model=OverviewSummaryResponse, summary="Get real dashboard overview")
def get_overview(request: Request) -> OverviewSummaryResponse:
    db_health = check_database_health()
    if not db_health["connected"]:
        return OverviewSummaryResponse(
            database_connected=False,
            total_projects=None,
            configured_ai_providers=None,
            connected_ai_providers=None,
            recent_projects=[],
            language_distribution=[],
            notice=db_health["error"] or "Database is unreachable.",
        )

    gen = get_db()
    db = next(gen)
    try:
        session_info = get_session_from_request(request, db)
        user_id = session_info[1].id if session_info is not None else None

        configured_ai = db.scalar(
            select(func.count(AIProvider.id)).where(AIProvider.is_enabled.is_(True))
        ) or 0
        connected_ai = db.scalar(
            select(func.count(AIProvider.id)).where(AIProvider.last_test_status == "connected")
        ) or 0

        if user_id is None:
            return OverviewSummaryResponse(
                database_connected=True,
                total_projects=0,
                configured_ai_providers=configured_ai,
                connected_ai_providers=connected_ai,
                recent_projects=[],
                language_distribution=[],
                notice="Sign in to view and manage your private projects.",
            )

        total_projects = db.scalar(
            select(func.count(Project.id)).where(Project.owner_id == user_id)
        ) or 0

        recent_rows = db.scalars(
            select(Project)
            .where(Project.owner_id == user_id)
            .order_by(Project.updated_at.desc())
            .limit(5)
        ).all()
        recent_projects = [
            RecentProjectItem(
                id=str(p.id),
                name=p.name,
                primary_language=p.primary_language,
                status=p.status,
                updated_at=p.updated_at.isoformat(),
            )
            for p in recent_rows
        ]

        lang_rows = db.scalars(
            select(Project.primary_language).where(
                Project.owner_id == user_id,
                Project.primary_language.is_not(None),
            )
        ).all()
        counter = Counter(lang for lang in lang_rows if lang)
        total_langs = sum(counter.values())
        language_distribution = [
            LanguageStat(
                language=lang,
                count=count,
                percentage=round((count / total_langs) * 100, 1) if total_langs else 0.0,
            )
            for lang, count in counter.most_common(6)
        ]

        return OverviewSummaryResponse(
            database_connected=True,
            total_projects=total_projects,
            configured_ai_providers=configured_ai,
            connected_ai_providers=connected_ai,
            recent_projects=recent_projects,
            language_distribution=language_distribution,
            notice=None,
        )
    except Exception as exc:
        return OverviewSummaryResponse(
            database_connected=True,
            total_projects=None,
            configured_ai_providers=None,
            connected_ai_providers=None,
            recent_projects=[],
            language_distribution=[],
            notice=f"Database connected, but schema migrations have not been applied ({exc.__class__.__name__}). Run `alembic upgrade head`.",
        )
    finally:
        gen.close()
