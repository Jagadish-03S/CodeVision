"""AI-powered refactoring with unified diff preview and explicit user approval."""

from __future__ import annotations

import difflib
import hashlib
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.providers.base import AIProviderError, ChatMessage
from app.ai.router.provider_router import route_chat_completion
from app.database.session import get_db
from app.intelligence.parser.safe_zip import (
    _normalize_safe_relpath,
    get_storage_root,
    read_repository_file,
)
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.security.session import require_authenticated_csrf

router = APIRouter(prefix="/refactor", tags=["AI Refactoring"])


class RefactorSuggestRequest(BaseModel):
    repository_id: str
    file_id: str
    goal: str = Field(min_length=4, max_length=1000)
    provider_key: str | None = None
    model_id: str | None = None


class RefactorSuggestResponse(BaseModel):
    repository_id: str
    file_id: str
    relative_path: str
    original_code: str
    proposed_code: str
    unified_diff: str
    provider_key: str
    model_id: str


class RefactorApplyRequest(BaseModel):
    repository_id: str
    file_id: str
    proposed_code: str = Field(max_length=512 * 1024)
    approved: bool = False


class RefactorApplyResponse(BaseModel):
    file_id: str
    relative_path: str
    line_count: int
    size_bytes: int
    sha256_hash: str
    status: str


def _load_owned_file(db: Session, user: User, repository_id: str, file_id: str) -> tuple[Repository, ProjectFile]:
    try:
        rid = uuid.UUID(repository_id)
        fid = uuid.UUID(file_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid identifier.") from exc

    repo = db.scalar(select(Repository).where(Repository.id == rid, Repository.owner_id == user.id))
    if repo is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Repository not found.")

    pf = db.scalar(select(ProjectFile).where(ProjectFile.id == fid, ProjectFile.repository_id == repo.id))
    if pf is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found.")
    return repo, pf


def _strip_code_fence(text: str) -> str:
    stripped = text.strip()
    if stripped.startswith("```"):
        lines = stripped.splitlines()
        if len(lines) >= 2 and lines[-1].strip() == "```":
            return "\n".join(lines[1:-1])
    return stripped


@router.post("/suggest", response_model=RefactorSuggestResponse, summary="Generate AI refactor diff preview")
async def suggest_refactor(
    payload: RefactorSuggestRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> RefactorSuggestResponse:
    repo, pf = _load_owned_file(db, user, payload.repository_id, payload.file_id)
    if pf.is_binary:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot refactor binary files.")

    try:
        original, _ = read_repository_file(repo.storage_key, pf.relative_path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file not found.") from exc

    try:
        completion = await route_chat_completion(
            db,
            messages=[
                ChatMessage(
                    role="system",
                    content=(
                        "You are CodeVision's refactoring engine. Return ONLY the complete refactored "
                        "source file contents without commentary or markdown fences."
                    ),
                ),
                ChatMessage(
                    role="user",
                    content=(
                        f"File: {pf.relative_path} ({pf.language})\n"
                        f"Goal: {payload.goal.strip()}\n\n"
                        f"Original code:\n{original}"
                    ),
                ),
            ],
            preferred_provider=payload.provider_key,
            preferred_model=payload.model_id,
            max_tokens=2048,
        )
    except AIProviderError as exc:
        raise HTTPException(status_code=exc.status_code or 502, detail=str(exc)) from exc

    proposed = _strip_code_fence(completion.content)
    diff = "".join(
        difflib.unified_diff(
            original.splitlines(keepends=True),
            proposed.splitlines(keepends=True),
            fromfile=f"a/{pf.relative_path}",
            tofile=f"b/{pf.relative_path}",
        )
    )

    return RefactorSuggestResponse(
        repository_id=str(repo.id),
        file_id=str(pf.id),
        relative_path=pf.relative_path,
        original_code=original,
        proposed_code=proposed,
        unified_diff=diff,
        provider_key=completion.provider_key,
        model_id=completion.model,
    )


@router.post("/apply", response_model=RefactorApplyResponse, summary="Apply user-approved refactored code")
def apply_refactor(
    payload: RefactorApplyRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> RefactorApplyResponse:
    if not payload.approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit user approval (approved=true) is required before modifying any file.",
        )

    repo, pf = _load_owned_file(db, user, payload.repository_id, payload.file_id)
    if pf.is_binary:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot modify binary files.")

    safe_rel = _normalize_safe_relpath(pf.relative_path)
    repo_dir = (get_storage_root() / repo.storage_key).resolve()
    target = (repo_dir / safe_rel).resolve()
    if not str(target).startswith(str(repo_dir) + os.sep) or not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file not found.")

    encoded = payload.proposed_code.encode("utf-8")
    target.write_bytes(encoded)

    pf.size_bytes = len(encoded)
    pf.line_count = payload.proposed_code.count("\n") + (1 if payload.proposed_code else 0)
    pf.sha256_hash = hashlib.sha256(encoded).hexdigest()
    pf.excerpt = payload.proposed_code[:400] if payload.proposed_code else None
    db.commit()
    db.refresh(pf)

    return RefactorApplyResponse(
        file_id=str(pf.id),
        relative_path=pf.relative_path,
        line_count=pf.line_count,
        size_bytes=pf.size_bytes,
        sha256_hash=pf.sha256_hash,
        status="applied",
    )
