"""AI provider configuration and connection-testing endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.ai.router.provider_router import get_all_capabilities
from app.database.session import check_database_health, get_db
from app.schemas.ai import (
    AIProviderConfigureRequest,
    AIProviderResponse,
    AIProviderTestRequest,
    AIProviderTestResponse,
)
from app.security.crypto import CredentialEncryptionError
from app.services.ai_provider_service import (
    configure_provider,
    list_providers,
    test_provider_connection,
)

router = APIRouter(prefix="/ai", tags=["AI Providers"])


@router.get("/capabilities", summary="List provider capability matrix")
def get_capabilities() -> list[dict]:
    return [
        {
            "provider_key": c.provider_key,
            "supports_chat": c.supports_chat,
            "supports_streaming": c.supports_streaming,
            "supports_tools": c.supports_tools,
            "supports_embeddings": c.supports_embeddings,
            "requires_api_key": c.requires_api_key,
            "max_context_hint": c.max_context_hint,
        }
        for c in get_all_capabilities()
    ]


@router.get("/models", summary="List all available models across providers")
def get_models() -> list[dict]:
    providers = get_providers()
    models: list[dict] = []
    for p in providers:
        for m in p.available_models:
            models.append(
                {
                    "provider_key": p.provider_key,
                    "provider_name": p.display_name,
                    "provider_enabled": p.is_enabled,
                    "model_id": m.model_id,
                    "display_name": m.display_name,
                    "context_window": m.context_window,
                    "supports_streaming": m.supports_streaming,
                    "supports_tools": m.supports_tools,
                    "supports_embeddings": m.supports_embeddings,
                    "embedding_dimensions": m.embedding_dimensions,
                }
            )
    return models


@router.get("/providers", response_model=list[AIProviderResponse], summary="List AI providers")
def get_providers() -> list[AIProviderResponse]:
    if not check_database_health()["connected"]:
        return list_providers(None)

    gen = get_db()
    db = next(gen)
    try:
        return list_providers(db)
    finally:
        gen.close()


@router.post(
    "/providers/configure",
    response_model=AIProviderResponse,
    summary="Save encrypted AI provider configuration",
)
def save_provider_configuration(
    payload: AIProviderConfigureRequest,
    db: Session = Depends(get_db),
) -> AIProviderResponse:
    if not check_database_health()["connected"]:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not connected. Start PostgreSQL and run Alembic migrations before saving provider configurations.",
        )
    try:
        return configure_provider(db, payload)
    except CredentialEncryptionError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc


@router.post(
    "/providers/test",
    response_model=AIProviderTestResponse,
    summary="Test live connectivity to an AI provider",
)
async def test_provider(payload: AIProviderTestRequest) -> AIProviderTestResponse:
    if not check_database_health()["connected"]:
        return await test_provider_connection(None, payload)

    gen = get_db()
    db = next(gen)
    try:
        return await test_provider_connection(db, payload)
    finally:
        gen.close()
