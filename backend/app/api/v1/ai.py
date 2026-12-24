"""AI provider configuration and connection-testing endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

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
