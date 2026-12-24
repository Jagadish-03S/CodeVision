"""Bug Detective and Code Quality analysis endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.analyzers.quality_and_bugs import run_bug_and_quality_analysis
from app.models.project import Project
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.security.session import get_current_user

router = APIRouter(prefix="/analysis", tags=["Analysis"])


def _load_latest_repo_and_files(
    db: Session,
    user: User,
    project_id: str,
) -> tuple[Repository | None, list[ProjectFile]]:
    try:
        pid = uuid.UUID(project_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.") from exc

    project = db.scalar(select(Project).where(Project.id == pid, Project.owner_id == user.id))
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    repo = db.scalar(
        select(Repository)
        .where(Repository.project_id == project.id, Repository.owner_id == user.id)
        .order_by(Repository.created_at.desc())
    )
    if repo is None:
        return None, []

    files = db.scalars(
        select(ProjectFile).where(ProjectFile.repository_id == repo.id)
    ).all()
    return repo, list(files)


@router.get("/{project_id}/bugs", summary="Run static Bug Detective scan on latest repository")
def get_bug_findings(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    repo, files = _load_latest_repo_and_files(db, user, project_id)
    if repo is None:
        return {
            "repository_id": None,
            "repository_name": None,
            "total": 0,
            "counts": {"high": 0, "medium": 0, "low": 0},
            "findings": [],
        }

    findings, _ = run_bug_and_quality_analysis(repo, files)
    counts = {"high": 0, "medium": 0, "low": 0}
    for f in findings:
        counts[f.severity] = counts.get(f.severity, 0) + 1

    return {
        "repository_id": str(repo.id),
        "repository_name": repo.name,
        "total": len(findings),
        "counts": counts,
        "findings": [
            {
                "file_id": f.file_id,
                "relative_path": f.relative_path,
                "line_number": f.line_number,
                "rule_id": f.rule_id,
                "severity": f.severity,
                "confidence": f.confidence,
                "title": f.title,
                "explanation": f.explanation,
            }
            for f in findings
        ],
    }


@router.get("/{project_id}/quality", summary="Run static Code Quality metrics on latest repository")
def get_quality_metrics(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    repo, files = _load_latest_repo_and_files(db, user, project_id)
    if repo is None:
        return {
            "repository_id": None,
            "repository_name": None,
            "files_analyzed": 0,
            "total_lines": 0,
            "avg_maintainability": None,
            "avg_complexity": None,
            "files": [],
        }

    _, metrics = run_bug_and_quality_analysis(repo, files)
    total_lines = sum(m.line_count for m in metrics)
    avg_maint = (
        round(sum(m.maintainability_index for m in metrics) / len(metrics), 1)
        if metrics
        else None
    )
    avg_comp = (
        round(sum(m.complexity_score for m in metrics) / len(metrics), 1)
        if metrics
        else None
    )
    return {
        "repository_id": str(repo.id),
        "repository_name": repo.name,
        "files_analyzed": len(metrics),
        "total_lines": total_lines,
        "avg_maintainability": avg_maint,
        "avg_complexity": avg_comp,
        "files": [
            {
                "file_id": m.file_id,
                "relative_path": m.relative_path,
                "language": m.language,
                "line_count": m.line_count,
                "function_count": m.function_count,
                "max_function_lines": m.max_function_lines,
                "complexity_score": m.complexity_score,
                "maintainability_index": m.maintainability_index,
            }
            for m in metrics
        ],
    }
