"""Security Analyzer, Documentation Generator, and Exportable Reports APIs."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.intelligence.analyzers.doc_generator import generate_project_documentation
from app.intelligence.analyzers.quality_and_bugs import run_bug_and_quality_analysis
from app.intelligence.analyzers.security_scanner import run_security_scan
from app.models.intelligence import CodeDependency, CodeSymbol
from app.models.project import Project
from app.models.repository import ProjectFile, Repository
from app.models.user import User
from app.security.session import get_current_user

router = APIRouter(tags=["Security, Docs & Reports"])


def _load_project_repo(
    db: Session,
    user: User,
    project_id: str,
) -> tuple[Project, Repository | None, list[ProjectFile]]:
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
        return project, None, []

    files = list(db.scalars(select(ProjectFile).where(ProjectFile.repository_id == repo.id)).all())
    return project, repo, files


@router.get("/security/{project_id}", summary="Run static security scan on latest repository")
def get_security_findings(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    _, repo, files = _load_project_repo(db, user, project_id)
    if repo is None:
        return {
            "repository_id": None,
            "repository_name": None,
            "total": 0,
            "counts": {"critical": 0, "high": 0, "medium": 0, "low": 0},
            "findings": [],
        }

    findings = run_security_scan(repo, files)
    counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}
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
                "title": f.title,
                "remediation": f.remediation,
                "snippet_masked": f.snippet_masked,
            }
            for f in findings
        ],
    }


@router.get("/documentation/{project_id}/generate", summary="Generate grounded Markdown docs")
def generate_docs(
    project_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    project, repo, files = _load_project_repo(db, user, project_id)
    if repo is None:
        return {
            "project_id": str(project.id),
            "repository_id": None,
            "markdown": f"# {project.name}\n\nNo repository has been uploaded yet.",
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    symbols = list(
        db.scalars(select(CodeSymbol).where(CodeSymbol.repository_id == repo.id)).all()
    )
    deps = list(
        db.scalars(select(CodeDependency).where(CodeDependency.repository_id == repo.id)).all()
    )
    markdown = generate_project_documentation(project, repo, files, symbols, deps)
    return {
        "project_id": str(project.id),
        "repository_id": str(repo.id),
        "markdown": markdown,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/reports/{project_id}/export", summary="Export combined technical report")
def export_report(
    project_id: str,
    format: str = Query(default="json", pattern="^(json|markdown)$"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    project, repo, files = _load_project_repo(db, user, project_id)
    generated_at = datetime.now(timezone.utc).isoformat()
    if repo is None:
        return {
            "project_name": project.name,
            "format": format,
            "generated_at": generated_at,
            "summary": {"files": 0, "bug_findings": 0, "security_findings": 0, "avg_maintainability": None},
            "content": f"# {project.name} — Report\n\nNo repository uploaded yet.",
        }

    bugs, metrics = run_bug_and_quality_analysis(repo, files)
    sec = run_security_scan(repo, files)
    avg_maint = (
        round(sum(m.maintainability_index for m in metrics) / len(metrics), 1)
        if metrics
        else None
    )
    summary = {
        "files": len(metrics),
        "total_lines": sum(m.line_count for m in metrics),
        "bug_findings": len(bugs),
        "security_findings": len(sec),
        "avg_maintainability": avg_maint,
        "languages": repo.language_breakdown or {},
    }

    if format == "markdown":
        md_lines = [
            f"# CodeVision Report — {project.name}",
            f"*Generated: {generated_at}*",
            "",
            "## Summary",
            f"- **Repository:** `{repo.name}`",
            f"- **Files Analyzed:** {summary['files']}",
            f"- **Total Lines:** {summary['total_lines']}",
            f"- **Avg Maintainability:** {summary['avg_maintainability']}",
            f"- **Bug Findings:** {summary['bug_findings']}",
            f"- **Security Findings:** {summary['security_findings']}",
            "",
        ]
        if sec:
            md_lines.append("## Security Findings")
            for s in sec:
                md_lines.append(f"- **[{s.severity.upper()}]** `{s.relative_path}:L{s.line_number}` — {s.title} (`{s.rule_id}`)")
            md_lines.append("")
        if bugs:
            md_lines.append("## Bug Findings")
            for b in bugs:
                md_lines.append(f"- **[{b.severity.upper()}]** `{b.relative_path}:L{b.line_number}` — {b.title} (`{b.rule_id}`)")
            md_lines.append("")
        return {
            "project_name": project.name,
            "format": "markdown",
            "generated_at": generated_at,
            "summary": summary,
            "content": "\n".join(md_lines),
        }

    return {
        "project_name": project.name,
        "format": "json",
        "generated_at": generated_at,
        "summary": summary,
        "bug_findings": [b.__dict__ for b in bugs],
        "security_findings": [s.__dict__ for s in sec],
        "quality_metrics": [m.__dict__ for m in metrics],
    }
