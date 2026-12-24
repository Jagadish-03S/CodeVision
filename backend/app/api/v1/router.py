"""API v1 router aggregator."""

from fastapi import APIRouter

from app.api.v1.ai import router as ai_router
from app.api.v1.analysis import router as analysis_router
from app.api.v1.architecture import router as architecture_router
from app.api.v1.auth import router as auth_router
from app.api.v1.chat import router as chat_router
from app.api.v1.github import router as github_router
from app.api.v1.health import router as health_router
from app.api.v1.intelligence import router as intelligence_router
from app.api.v1.overview import router as overview_router
from app.api.v1.projects import router as projects_router
from app.api.v1.refactor import router as refactor_router
from app.api.v1.reports import router as reports_router
from app.api.v1.repositories import router as repositories_router
from app.api.v1.settings import router as settings_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(settings_router)
api_v1_router.include_router(projects_router)
api_v1_router.include_router(repositories_router)
api_v1_router.include_router(github_router)
api_v1_router.include_router(intelligence_router)
api_v1_router.include_router(architecture_router)
api_v1_router.include_router(analysis_router)
api_v1_router.include_router(reports_router)
api_v1_router.include_router(refactor_router)
api_v1_router.include_router(chat_router)
api_v1_router.include_router(overview_router)
api_v1_router.include_router(ai_router)
