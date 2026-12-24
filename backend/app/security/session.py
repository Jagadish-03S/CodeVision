"""Session token generation, hashing, CSRF cookies, and FastAPI auth dependencies."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import get_db
from app.models.user import User, UserSession

SESSION_COOKIE_NAME = "cv_session"
CSRF_COOKIE_NAME = "cv_csrf"
CSRF_HEADER_NAME = "x-csrf-token"
SESSION_TTL_DAYS = 7


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def generate_session_token() -> str:
    return secrets.token_urlsafe(32)


def generate_csrf_token() -> str:
    return secrets.token_urlsafe(24)


def hash_session_token(raw_token: str) -> str:
    """SHA-256 hash stored in DB so database leaks cannot hijack active sessions."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_user_session(
    db: Session,
    user: User,
    request: Request,
    response: Response,
) -> tuple[UserSession, str]:
    raw_token = generate_session_token()
    csrf_token = generate_csrf_token()
    expires_at = _utc_now() + timedelta(days=SESSION_TTL_DAYS)

    session_row = UserSession(
        user_id=user.id,
        session_token_hash=hash_session_token(raw_token),
        expires_at=expires_at,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    db.add(session_row)
    db.commit()
    db.refresh(session_row)

    is_prod = get_settings().app_env.lower() == "production"
    max_age = SESSION_TTL_DAYS * 24 * 60 * 60

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=raw_token,
        httponly=True,
        secure=is_prod,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=is_prod,
        samesite="lax",
        max_age=max_age,
        path="/",
    )
    return session_row, csrf_token


def clear_session_cookies(response: Response) -> None:
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    response.delete_cookie(key=CSRF_COOKIE_NAME, path="/")


def get_session_from_request(request: Request, db: Session) -> tuple[UserSession, User] | None:
    raw_token = request.cookies.get(SESSION_COOKIE_NAME)
    if not raw_token:
        return None

    token_hash = hash_session_token(raw_token)
    session_row = db.scalar(
        select(UserSession).where(UserSession.session_token_hash == token_hash)
    )
    if session_row is None or session_row.revoked_at is not None:
        return None

    if _as_utc(session_row.expires_at) <= _utc_now():
        return None

    user = db.get(User, session_row.user_id)
    if user is None or not user.is_active:
        return None

    return session_row, user


def verify_csrf(request: Request) -> None:
    """Double-submit cookie CSRF check for state-changing authenticated requests."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return

    cookie_token = request.cookies.get(CSRF_COOKIE_NAME)
    header_token = request.headers.get(CSRF_HEADER_NAME)

    if not cookie_token or not header_token or not hmac.compare_digest(cookie_token, header_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Missing or invalid CSRF token.",
        )


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    result = get_session_from_request(request, db)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    _, user = result
    return user


def require_authenticated_csrf(
    request: Request,
    user: User = Depends(get_current_user),
) -> User:
    verify_csrf(request)
    return user
