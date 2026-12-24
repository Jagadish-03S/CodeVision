"""API v1 router aggregator."""

from fastapi import APIRouter

from app.api.v1.ai import router as ai_router
from app.api.v1.health import router as health_router
from app.api.v1.overview import router as overview_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(overview_router)
api_v1_router.include_router(ai_router)
