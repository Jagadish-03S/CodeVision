"""User-isolated project management CRUD endpoints."""

import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.project import (
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
)
from app.security.session import get_current_user, require_authenticated_csrf

router = APIRouter(prefix="/projects", tags=["Projects"])


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")
    return slug or "project"


def _unique_slug(db: Session, owner_id: uuid.UUID, base_name: str) -> str:
    base = _slugify(base_name)
    candidate = base
    counter = 2
    while (
        db.scalar(
            select(Project.id).where(
                Project.owner_id == owner_id,
                Project.slug == candidate,
            )
        )
        is not None
    ):
        candidate = f"{base}-{counter}"
        counter += 1
    return candidate


def _to_response(project: Project) -> ProjectResponse:
    return ProjectResponse(
        id=str(project.id),
        owner_id=str(project.owner_id),
        name=project.name,
        slug=project.slug,
        description=project.description,
        primary_language=project.primary_language,
        source_type=project.source_type,
        status=project.status,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def _get_owned_project(db: Session, user: User, project_id: str) -> Project:
    try:
        pid = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        ) from exc

    project = db.scalar(
        select(Project).where(Project.id == pid, Project.owner_id == user.id)
    )
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return project


@router.get("", response_model=list[ProjectResponse], summary="List current user's projects")
def list_projects(
    q: str | None = Query(default=None, max_length=120),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    stmt = (
        select(Project)
        .where(Project.owner_id == user.id)
        .order_by(Project.updated_at.desc())
    )
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(Project.name.ilike(pattern))
    rows = db.scalars(stmt).all()
    return [_to_response(p) for p in rows]


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new project",
)
def create_project(
    payload: ProjectCreateRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = Project(
        owner_id=user.id,
        name=payload.name.strip(),
        slug=_unique_slug(db, user.id, payload.name),
        description=payload.description.strip() if payload.description else None,
        primary_language=(
            payload.primary_language.strip() if payload.primary_language else None
        ),
        source_type=payload.source_type,
        status="created",
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _to_response(project)


@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Get a single owned project",
)
def get_project(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return _to_response(_get_owned_project(db, user, project_id))


@router.patch(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Update an owned project",
)
def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = _get_owned_project(db, user, project_id)
    if payload.name is not None:
        new_name = payload.name.strip()
        if new_name != project.name:
            project.name = new_name
            project.slug = _unique_slug(db, user.id, new_name)
    if payload.description is not None:
        project.description = payload.description.strip() or None
    if payload.primary_language is not None:
        project.primary_language = payload.primary_language.strip() or None
    if payload.status is not None:
        project.status = payload.status.strip()

    db.commit()
    db.refresh(project)
    return _to_response(project)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an owned project",
)
def delete_project(
    project_id: str,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> Response:
    project = _get_owned_project(db, user, project_id)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
