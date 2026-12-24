"""Safe GitHub repository import endpoint (SSRF-protected, uses hardened ZIP extraction)."""

from __future__ import annotations

import re
import shutil
import uuid
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.parser.safe_zip import (
    MAX_UPLOAD_BYTES,
    UnsafeArchiveError,
    get_storage_root,
    safely_extract_zip,
)
from app.models.project import Project
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.schemas.repository import RepositoryResponse
from app.security.session import require_authenticated_csrf

router = APIRouter(prefix="/repositories/github", tags=["GitHub Integration"])

_SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9._-]{1,100}$")


class GitHubImportRequest(BaseModel):
    project_id: str
    repo_url: str = Field(min_length=12, max_length=300)
    branch: str = Field(default="main", min_length=1, max_length=120)
    github_token: str | None = Field(default=None, max_length=256)


def parse_github_repo_url(repo_url: str) -> tuple[str, str]:
    """Strictly validate HTTPS github.com/<owner>/<repo> URLs to prevent SSRF."""
    parsed = urlparse(repo_url.strip())
    if parsed.scheme != "https" or parsed.hostname not in ("github.com", "www.github.com"):
        raise ValueError("Only https://github.com/<owner>/<repo> URLs are permitted.")
    if parsed.username or parsed.password:
        raise ValueError("Embedded credentials in URLs are not permitted.")

    parts = [p for p in parsed.path.strip("/").split("/") if p]
    if len(parts) < 2:
        raise ValueError("URL must include both owner and repository name.")

    owner = parts[0]
    repo = parts[1].removesuffix(".git")
    if (
        owner in (".", "..")
        or repo in (".", "..")
        or ".." in owner
        or ".." in repo
        or not _SAFE_SEGMENT_RE.match(owner)
        or not _SAFE_SEGMENT_RE.match(repo)
    ):
        raise ValueError("Invalid GitHub owner or repository name.")
    return owner, repo


@router.post(
    "/import",
    response_model=RepositoryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Safely import a public (or token-authorized) GitHub repository",
)
async def import_github_repository(
    payload: GitHubImportRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> RepositoryResponse:
    try:
        pid = uuid.UUID(payload.project_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid project_id.") from exc

    project = db.scalar(select(Project).where(Project.id == pid, Project.owner_id == user.id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    try:
        owner, repo_name = parse_github_repo_url(payload.repo_url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    branch = payload.branch.strip()
    if not re.match(r"^[A-Za-z0-9._/\-]{1,120}$", branch) or ".." in branch:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid branch name.")

    zipball_url = f"https://api.github.com/repos/{owner}/{repo_name}/zipball/{branch}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "CodeVision/0.1",
    }
    if payload.github_token and payload.github_token.strip():
        headers["Authorization"] = f"Bearer {payload.github_token.strip()}"

    try:
        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            resp = await client.get(zipball_url, headers=headers)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to contact GitHub ({exc.__class__.__name__}).",
        ) from exc

    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"GitHub returned HTTP {resp.status_code}. Check repository visibility, branch '{branch}', or token.",
        )

    archive_bytes = resp.content
    if len(archive_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"GitHub archive exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.",
        )

    try:
        result = safely_extract_zip(archive_bytes)
    except UnsafeArchiveError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    try:
        repo = Repository(
            project_id=project.id,
            owner_id=user.id,
            name=f"{owner}/{repo_name}"[:200],
            source_type="github",
            storage_key=result.storage_key,
            file_count=len(result.files),
            total_size_bytes=result.total_size_bytes,
            language_breakdown=result.language_breakdown,
            status="ready",
        )
        db.add(repo)
        db.flush()

        for f in result.files:
            db.add(
                ProjectFile(
                    repository_id=repo.id,
                    relative_path=f.relative_path,
                    extension=f.extension,
                    language=f.language,
                    size_bytes=f.size_bytes,
                    line_count=f.line_count,
                    sha256_hash=f.sha256_hash,
                    is_binary=f.is_binary,
                    excerpt=f.excerpt,
                )
            )

        project.source_type = "github"
        project.status = "scanned"
        db.commit()
        db.refresh(repo)

        return RepositoryResponse(
            id=str(repo.id),
            project_id=str(repo.project_id),
            name=repo.name,
            source_type=repo.source_type,
            file_count=repo.file_count,
            total_size_bytes=repo.total_size_bytes,
            language_breakdown=repo.language_breakdown or {},
            status=repo.status,
            created_at=repo.created_at,
            updated_at=repo.updated_at,
        )
    except Exception:
        db.rollback()
        shutil.rmtree(get_storage_root() / result.storage_key, ignore_errors=True)
        raise
