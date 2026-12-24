"""Architecture and dependency graph endpoints computed from real indexed repositories."""

from __future__ import annotations

import uuid
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.intelligence import CodeDependency, CodeSymbol
from app.models.project import Project
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.security.session import get_current_user

router = APIRouter(tags=["Architecture"])


class GraphNode(BaseModel):
    id: str
    label: str
    path: str
    group: str
    language: str
    line_count: int
    symbol_count: int
    is_external: bool = False


class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    dependency_type: str
    is_internal: bool
    line_number: int | None = None


class ArchitectureGraphResponse(BaseModel):
    project_id: str
    repository_id: str | None = None
    repository_name: str | None = None
    nodes: list[GraphNode] = []
    edges: list[GraphEdge] = []
    stats: dict[str, int] = {}


def _get_latest_owned_repo(
    db: Session,
    user: User,
    project_id: str,
) -> tuple[Project, Repository | None]:
    try:
        pid = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.") from exc

    project = db.scalar(
        select(Project).where(Project.id == pid, Project.owner_id == user.id)
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    repo = db.scalar(
        select(Repository)
        .where(Repository.project_id == project.id, Repository.owner_id == user.id)
        .order_by(Repository.created_at.desc())
    )
    return project, repo


def _group_for_path(relative_path: str) -> str:
    return relative_path.split("/", 1)[0] if "/" in relative_path else "root"


@router.get(
    "/architecture/{project_id}",
    response_model=ArchitectureGraphResponse,
    summary="Build architecture node/edge graph for a project's latest repository",
)
def get_architecture_graph(
    project_id: str,
    include_external: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ArchitectureGraphResponse:
    project, repo = _get_latest_owned_repo(db, user, project_id)
    if repo is None:
        return ArchitectureGraphResponse(
            project_id=str(project.id),
            repository_id=None,
            repository_name=None,
            nodes=[],
            edges=[],
            stats={"internal_nodes": 0, "external_nodes": 0, "edges": 0, "symbols": 0},
        )

    files = db.scalars(
        select(ProjectFile).where(
            ProjectFile.repository_id == repo.id,
            ProjectFile.is_binary.is_(False),
        )
    ).all()
    sym_rows = db.scalars(
        select(CodeSymbol.file_id).where(CodeSymbol.repository_id == repo.id)
    ).all()
    sym_counts = Counter(sym_rows)

    deps = db.scalars(
        select(CodeDependency).where(CodeDependency.repository_id == repo.id)
    ).all()

    nodes: list[GraphNode] = []
    node_ids: set[str] = set()
    file_ids = {f.id for f in files}

    for f in files:
        nid = str(f.id)
        node_ids.add(nid)
        nodes.append(
            GraphNode(
                id=nid,
                label=f.relative_path.rsplit("/", 1)[-1],
                path=f.relative_path,
                group=_group_for_path(f.relative_path),
                language=f.language or "Other",
                line_count=f.line_count,
                symbol_count=sym_counts.get(f.id, 0),
                is_external=False,
            )
        )

    edges: list[GraphEdge] = []
    external_count = 0
    for d in deps:
        if d.source_file_id not in file_ids:
            continue
        is_internal = d.target_file_id is not None and d.target_file_id in file_ids
        if is_internal:
            target_id = str(d.target_file_id)
        elif include_external:
            target_id = f"ext:{d.target_module}"
            if target_id not in node_ids:
                node_ids.add(target_id)
                external_count += 1
                nodes.append(
                    GraphNode(
                        id=target_id,
                        label=d.target_module,
                        path=d.target_module,
                        group="external",
                        language="External",
                        line_count=0,
                        symbol_count=0,
                        is_external=True,
                    )
                )
        else:
            continue

        edges.append(
            GraphEdge(
                id=str(d.id),
                source=str(d.source_file_id),
                target=target_id,
                dependency_type=d.dependency_type,
                is_internal=is_internal,
                line_number=d.line_number,
            )
        )

    return ArchitectureGraphResponse(
        project_id=str(project.id),
        repository_id=str(repo.id),
        repository_name=repo.name,
        nodes=nodes,
        edges=edges,
        stats={
            "internal_nodes": len(files),
            "external_nodes": external_count,
            "edges": len(edges),
            "symbols": sum(sym_counts.values()),
        },
    )


@router.get(
    "/dependencies/{project_id}",
    summary="List module-level dependencies for a project's latest repository",
)
def get_project_dependencies(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    _, repo = _get_latest_owned_repo(db, user, project_id)
    if repo is None:
        return []

    files = {
        f.id: f.relative_path
        for f in db.scalars(select(ProjectFile).where(ProjectFile.repository_id == repo.id)).all()
    }
    deps = db.scalars(
        select(CodeDependency).where(CodeDependency.repository_id == repo.id)
    ).all()
    return [
        {
            "id": str(d.id),
            "source_path": files.get(d.source_file_id, ""),
            "target_module": d.target_module,
            "target_path": files.get(d.target_file_id) if d.target_file_id else None,
            "dependency_type": d.dependency_type,
            "line_number": d.line_number,
        }
        for d in deps
    ]
