"""Code intelligence indexing, symbol search, and dependency endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.indexing.indexer import index_repository
from app.models.intelligence import CodeDependency, CodeSymbol
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.schemas.intelligence import (
    CodeDependencyResponse,
    CodeSymbolResponse,
    IndexSummaryResponse,
)
from app.security.session import get_current_user, require_authenticated_csrf

router = APIRouter(prefix="/intelligence", tags=["Code Intelligence"])


def _get_owned_repo(db: Session, user: User, repository_id: str) -> Repository:
    try:
        rid = uuid.UUID(repository_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Repository not found.") from exc

    repo = db.scalar(
        select(Repository).where(Repository.id == rid, Repository.owner_id == user.id)
    )
    if repo is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Repository not found.")
    return repo


@router.post(
    "/index/{repository_id}",
    response_model=IndexSummaryResponse,
    summary="Run static AST/symbol indexing on a repository",
)
def run_repository_indexing(
    repository_id: str,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> IndexSummaryResponse:
    repo = _get_owned_repo(db, user, repository_id)
    summary = index_repository(db, repo)
    return IndexSummaryResponse(
        repository_id=summary.repository_id,
        files_scanned=summary.files_scanned,
        symbols_indexed=summary.symbols_indexed,
        dependencies_indexed=summary.dependencies_indexed,
        languages_parsed=summary.languages_parsed,
    )


@router.get(
    "/{repository_id}/symbols",
    response_model=list[CodeSymbolResponse],
    summary="Search indexed symbols in a repository",
)
def list_symbols(
    repository_id: str,
    q: str | None = Query(default=None, max_length=120),
    kind: str | None = Query(default=None, max_length=64),
    file_id: str | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CodeSymbolResponse]:
    repo = _get_owned_repo(db, user, repository_id)
    stmt = (
        select(CodeSymbol, ProjectFile.relative_path)
        .join(ProjectFile, CodeSymbol.file_id == ProjectFile.id)
        .where(CodeSymbol.repository_id == repo.id)
        .order_by(ProjectFile.relative_path.asc(), CodeSymbol.line_start.asc())
    )
    if q and q.strip():
        stmt = stmt.where(CodeSymbol.name.ilike(f"%{q.strip()}%"))
    if kind and kind.strip():
        stmt = stmt.where(CodeSymbol.kind == kind.strip())
    if file_id:
        try:
            fid = uuid.UUID(file_id)
            stmt = stmt.where(CodeSymbol.file_id == fid)
        except ValueError:
            return []

    rows = db.execute(stmt.limit(500)).all()
    return [
        CodeSymbolResponse(
            id=str(sym.id),
            repository_id=str(sym.repository_id),
            file_id=str(sym.file_id),
            relative_path=rel_path,
            name=sym.name,
            kind=sym.kind,
            language=sym.language,
            line_start=sym.line_start,
            line_end=sym.line_end,
            signature=sym.signature,
            parser_engine=sym.parser_engine,
        )
        for sym, rel_path in rows
    ]


@router.get(
    "/{repository_id}/dependencies",
    response_model=list[CodeDependencyResponse],
    summary="List extracted imports and file dependencies",
)
def list_dependencies(
    repository_id: str,
    file_id: str | None = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CodeDependencyResponse]:
    repo = _get_owned_repo(db, user, repository_id)
    files = {
        f.id: f.relative_path
        for f in db.scalars(select(ProjectFile).where(ProjectFile.repository_id == repo.id)).all()
    }
    stmt = (
        select(CodeDependency)
        .where(CodeDependency.repository_id == repo.id)
        .order_by(CodeDependency.line_number.asc())
    )
    if file_id:
        try:
            fid = uuid.UUID(file_id)
            stmt = stmt.where(CodeDependency.source_file_id == fid)
        except ValueError:
            return []

    rows = db.scalars(stmt.limit(500)).all()
    return [
        CodeDependencyResponse(
            id=str(d.id),
            repository_id=str(d.repository_id),
            source_file_id=str(d.source_file_id),
            source_path=files.get(d.source_file_id, ""),
            target_module=d.target_module,
            target_file_id=str(d.target_file_id) if d.target_file_id else None,
            target_path=files.get(d.target_file_id) if d.target_file_id else None,
            dependency_type=d.dependency_type,
            line_number=d.line_number,
        )
        for d in rows
    ]
