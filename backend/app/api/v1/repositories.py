"""Repository ZIP upload, language detection, and file explorer API endpoints."""

from __future__ import annotations

import shutil
import uuid

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.parser.safe_zip import (
    MAX_UPLOAD_BYTES,
    UnsafeArchiveError,
    get_storage_root,
    read_repository_file,
    safely_extract_zip,
)
from app.models.project import Project
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.schemas.repository import (
    ProjectFileContentResponse,
    ProjectFileResponse,
    RepositoryResponse,
)
from app.security.session import get_current_user, require_authenticated_csrf

router = APIRouter(prefix="/repositories", tags=["Repositories"])


def _to_repo_response(repo: Repository) -> RepositoryResponse:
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


def _get_owned_repo(db: Session, user: User, repository_id: str) -> Repository:
    try:
        rid = uuid.UUID(repository_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found.",
        ) from exc

    repo = db.scalar(
        select(Repository).where(
            Repository.id == rid,
            Repository.owner_id == user.id,
        )
    )
    if repo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found.",
        )
    return repo


@router.post(
    "/upload",
    response_model=RepositoryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Safely upload and scan a ZIP repository",
)
async def upload_repository_zip(
    project_id: str = Form(...),
    file: UploadFile = File(...),
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> RepositoryResponse:
    try:
        pid = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid project_id format.",
        ) from exc

    project = db.scalar(
        select(Project).where(Project.id == pid, Project.owner_id == user.id)
    )
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )

    filename = file.filename or "repository.zip"
    if not filename.lower().endswith(".zip"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .zip archives are supported.",
        )

    archive_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(archive_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"ZIP archive exceeds maximum allowed size ({MAX_UPLOAD_BYTES // (1024 * 1024)} MB).",
        )

    try:
        result = safely_extract_zip(archive_bytes)
    except UnsafeArchiveError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    try:
        repo = Repository(
            project_id=project.id,
            owner_id=user.id,
            name=filename.rsplit(".", 1)[0][:200],
            source_type="zip",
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

        # Update project's primary language to the top detected language
        top_lang = next(
            (lang for lang in result.language_breakdown.keys() if lang not in ("Other", "Text", "Config", "Markdown", "JSON", "YAML", "TOML")),
            None,
        )
        if top_lang:
            project.primary_language = top_lang
        project.source_type = "zip"
        project.status = "scanned"

        db.commit()
        db.refresh(repo)
        return _to_repo_response(repo)
    except Exception:
        db.rollback()
        shutil.rmtree(get_storage_root() / result.storage_key, ignore_errors=True)
        raise


@router.get(
    "/project/{project_id}",
    response_model=list[RepositoryResponse],
    summary="List repositories uploaded for a project",
)
def list_project_repositories(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RepositoryResponse]:
    try:
        pid = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        ) from exc

    rows = db.scalars(
        select(Repository)
        .where(Repository.project_id == pid, Repository.owner_id == user.id)
        .order_by(Repository.created_at.desc())
    ).all()
    return [_to_repo_response(r) for r in rows]


@router.get(
    "/{repository_id}",
    response_model=RepositoryResponse,
    summary="Get repository metadata and language breakdown",
)
def get_repository(
    repository_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RepositoryResponse:
    return _to_repo_response(_get_owned_repo(db, user, repository_id))


@router.get(
    "/{repository_id}/files",
    response_model=list[ProjectFileResponse],
    summary="List files in an uploaded repository",
)
def list_repository_files(
    repository_id: str,
    q: str | None = Query(default=None, max_length=120),
    language: str | None = Query(default=None, max_length=64),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProjectFileResponse]:
    repo = _get_owned_repo(db, user, repository_id)
    stmt = (
        select(ProjectFile)
        .where(ProjectFile.repository_id == repo.id)
        .order_by(ProjectFile.relative_path.asc())
    )
    if q and q.strip():
        stmt = stmt.where(ProjectFile.relative_path.ilike(f"%{q.strip()}%"))
    if language and language.strip():
        stmt = stmt.where(ProjectFile.language == language.strip())

    rows = db.scalars(stmt).all()
    return [
        ProjectFileResponse(
            id=str(f.id),
            repository_id=str(f.repository_id),
            relative_path=f.relative_path,
            extension=f.extension,
            language=f.language,
            size_bytes=f.size_bytes,
            line_count=f.line_count,
            is_binary=f.is_binary,
        )
        for f in rows
    ]


@router.get(
    "/{repository_id}/files/{file_id}/content",
    response_model=ProjectFileContentResponse,
    summary="Read safe text preview of a repository file",
)
def get_repository_file_content(
    repository_id: str,
    file_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectFileContentResponse:
    repo = _get_owned_repo(db, user, repository_id)
    try:
        fid = uuid.UUID(file_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found.",
        ) from exc

    file_row = db.scalar(
        select(ProjectFile).where(
            ProjectFile.id == fid,
            ProjectFile.repository_id == repo.id,
        )
    )
    if file_row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found.",
        )

    if file_row.is_binary:
        return ProjectFileContentResponse(
            id=str(file_row.id),
            relative_path=file_row.relative_path,
            language=file_row.language,
            size_bytes=file_row.size_bytes,
            line_count=file_row.line_count,
            is_binary=True,
            truncated=False,
            content="[Binary file preview is not supported.]",
        )

    try:
        text, truncated = read_repository_file(repo.storage_key, file_row.relative_path)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored file content could not be found.",
        ) from exc

    return ProjectFileContentResponse(
        id=str(file_row.id),
        relative_path=file_row.relative_path,
        language=file_row.language,
        size_bytes=file_row.size_bytes,
        line_count=file_row.line_count,
        is_binary=False,
        truncated=truncated,
        content=text,
    )
