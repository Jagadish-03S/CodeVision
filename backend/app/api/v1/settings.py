"""User settings endpoints (authenticated & user-isolated)."""

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User, UserSetting
from app.schemas.auth import UserSettingsResponse, UserSettingsUpdateRequest
from app.security.session import get_current_user, require_authenticated_csrf

router = APIRouter(prefix="/settings", tags=["User Settings"])


def _get_or_create_settings(db: Session, user: User) -> UserSetting:
    settings_row = db.scalar(
        select(UserSetting).where(UserSetting.user_id == user.id)
    )
    if settings_row is None:
        settings_row = UserSetting(
            user_id=user.id,
            theme="dark",
            reduced_motion=False,
            preferences={},
        )
        db.add(settings_row)
        db.commit()
        db.refresh(settings_row)
    return settings_row


def _to_response(row: UserSetting) -> UserSettingsResponse:
    return UserSettingsResponse(
        theme=row.theme,
        reduced_motion=row.reduced_motion,
        default_ai_provider_id=(
            str(row.default_ai_provider_id) if row.default_ai_provider_id else None
        ),
        preferences=row.preferences or {},
        updated_at=row.updated_at,
    )


@router.get("", response_model=UserSettingsResponse, summary="Get current user settings")
def get_settings(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserSettingsResponse:
    row = _get_or_create_settings(db, user)
    return _to_response(row)


@router.patch("", response_model=UserSettingsResponse, summary="Update current user settings")
def update_settings(
    payload: UserSettingsUpdateRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> UserSettingsResponse:
    row = _get_or_create_settings(db, user)
    if payload.theme is not None:
        row.theme = payload.theme
    if payload.reduced_motion is not None:
        row.reduced_motion = payload.reduced_motion
    if payload.preferences is not None:
        merged = dict(row.preferences or {})
        merged.update(payload.preferences)
        row.preferences = merged

    db.commit()
    db.refresh(row)
    return _to_response(row)
