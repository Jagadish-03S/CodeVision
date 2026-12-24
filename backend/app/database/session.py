"""Database engine, session factory, and accurate connectivity checks."""

import logging
import time
from typing import Any, Generator

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_engine: Engine | None = None
_SessionLocal: sessionmaker[Session] | None = None


def _build_engine() -> Engine:
    settings = get_settings()
    url = settings.database_url
    connect_args: dict[str, Any] = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
    elif "psycopg" in url or url.startswith("postgresql"):
        connect_args["connect_timeout"] = 3

    return create_engine(
        url,
        pool_pre_ping=True,
        future=True,
        connect_args=connect_args,
    )


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        _engine = _build_engine()
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    global _SessionLocal
    if _SessionLocal is None:
        _SessionLocal = sessionmaker(
            bind=get_engine(),
            autoflush=False,
            autocommit=False,
            expire_on_commit=False,
            class_=Session,
        )
    return _SessionLocal


def reset_engine() -> None:
    """Dispose and reset cached engine (useful in tests)."""
    global _engine, _SessionLocal
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _SessionLocal = None


def get_db() -> Generator[Session, None, None]:
    session = get_session_factory()()
    try:
        yield session
    finally:
        session.close()


def check_database_health() -> dict[str, Any]:
    """Ping the database and report accurate connectivity without leaking credentials."""
    engine = get_engine()
    dialect = engine.dialect.name
    started = time.perf_counter()
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        latency_ms = round((time.perf_counter() - started) * 1000, 2)
        return {
            "connected": True,
            "dialect": dialect,
            "latency_ms": latency_ms,
            "error": None,
        }
    except Exception as exc:
        logger.warning("Database health check failed (%s): %s", dialect, exc.__class__.__name__)
        return {
            "connected": False,
            "dialect": dialect,
            "latency_ms": None,
            "error": f"Database unreachable ({exc.__class__.__name__}). Start PostgreSQL or check DATABASE_URL.",
        }
