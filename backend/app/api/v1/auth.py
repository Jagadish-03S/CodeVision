"""Session-based authentication endpoints with Argon2id, CSRF, and rate limiting."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import check_database_health, get_db
from app.models.user import User, UserSetting
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)
from app.security.password import hash_password, password_needs_rehash, verify_password
from app.security.rate_limit import rate_limit_auth
from app.security.session import (
    CSRF_COOKIE_NAME,
    clear_session_cookies,
    create_user_session,
    get_current_user,
    get_session_from_request,
    verify_csrf,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _ensure_db_connected() -> None:
    if not check_database_health()["connected"]:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not connected. Start PostgreSQL and run Alembic migrations.",
        )


def _to_user_response(user: User) -> UserResponse:
    return UserResponse(
        id=str(user.id),
        email=user.email,
        display_name=user.display_name,
        is_active=user.is_active,
        is_verified=user.is_verified,
        created_at=user.created_at,
    )


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
    dependencies=[Depends(rate_limit_auth)],
)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    _ensure_db_connected()
    normalized_email = payload.email.strip().lower()

    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        display_name=payload.display_name.strip(),
        password_hash=hash_password(payload.password),
        is_active=True,
        is_verified=False,
    )
    db.add(user)
    db.flush()

    db.add(
        UserSetting(
            user_id=user.id,
            theme="dark",
            reduced_motion=False,
            preferences={},
        )
    )
    db.commit()
    db.refresh(user)

    _, csrf_token = create_user_session(db, user, request, response)
    return AuthResponse(user=_to_user_response(user), csrf_token=csrf_token)


@router.post(
    "/login",
    response_model=AuthResponse,
    summary="Sign in and create a secure session",
    dependencies=[Depends(rate_limit_auth)],
)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    _ensure_db_connected()
    normalized_email = payload.email.strip().lower()

    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is inactive.",
        )

    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)
        db.commit()

    _, csrf_token = create_user_session(db, user, request, response)
    return AuthResponse(user=_to_user_response(user), csrf_token=csrf_token)


@router.post("/logout", summary="Revoke current session and clear cookies")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    result = get_session_from_request(request, db)
    if result is not None:
        verify_csrf(request)
        session_row, _ = result
        session_row.revoked_at = datetime.now(timezone.utc)
        db.commit()

    clear_session_cookies(response)
    return {"message": "Signed out."}


@router.get("/me", response_model=AuthResponse, summary="Get current authenticated user")
def get_me(
    request: Request,
    user: User = Depends(get_current_user),
) -> AuthResponse:
    csrf_token = request.cookies.get(CSRF_COOKIE_NAME) or ""
    return AuthResponse(user=_to_user_response(user), csrf_token=csrf_token)
