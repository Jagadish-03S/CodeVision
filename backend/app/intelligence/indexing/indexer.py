"""Repository indexing service (Phase 4)."""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.intelligence.analyzers.symbol_extractor import extract_code_intelligence
from app.intelligence.parser.safe_zip import read_repository_file
from app.models.intelligence import CodeDependency, CodeSymbol
from app.models.repository import ProjectFile, Repository


@dataclass
class IndexSummary:
    repository_id: str
    files_scanned: int
    symbols_indexed: int
    dependencies_indexed: int
    languages_parsed: list[str]


def _resolve_target_file_id(
    target_module: str,
    files_by_path: dict[str, ProjectFile],
) -> ProjectFile | None:
    """Best-effort resolution of relative or module-style imports to repo files."""
    cleaned = target_module.replace(".", "/").lstrip("/")
    if not cleaned:
        return None
    candidates = [
        cleaned,
        f"{cleaned}.py",
        f"{cleaned}/__init__.py",
        f"{cleaned}.ts",
        f"{cleaned}.tsx",
        f"{cleaned}.js",
        f"{cleaned}.jsx",
        f"{cleaned}/index.ts",
        f"{cleaned}/index.js",
    ]
    for path in files_by_path:
        for cand in candidates:
            if path == cand or path.endswith(f"/{cand}"):
                return files_by_path[path]
    return None


def index_repository(db: Session, repo: Repository) -> IndexSummary:
    """Re-index all non-binary files in a repository into code_symbols and code_dependencies."""
    files = db.scalars(
        select(ProjectFile).where(ProjectFile.repository_id == repo.id)
    ).all()
    files_by_path = {f.relative_path: f for f in files}

    # Clear previous index for idempotent re-indexing
    db.execute(delete(CodeSymbol).where(CodeSymbol.repository_id == repo.id))
    db.execute(delete(CodeDependency).where(CodeDependency.repository_id == repo.id))
    db.flush()

    symbols_count = 0
    deps_count = 0
    files_scanned = 0
    languages_parsed: set[str] = set()

    for pf in files:
        if pf.is_binary or not pf.language:
            continue
        if pf.language not in ("Python", "TypeScript", "JavaScript", "Go", "Rust", "Java"):
            continue

        try:
            source, _ = read_repository_file(repo.storage_key, pf.relative_path)
        except FileNotFoundError:
            continue

        files_scanned += 1
        languages_parsed.add(pf.language)
        symbols, deps = extract_code_intelligence(pf.language, source)

        for sym in symbols:
            db.add(
                CodeSymbol(
                    repository_id=repo.id,
                    file_id=pf.id,
                    name=sym.name[:255],
                    kind=sym.kind,
                    language=pf.language,
                    line_start=sym.line_start,
                    line_end=sym.line_end,
                    signature=sym.signature,
                    parser_engine=sym.parser_engine,
                )
            )
            symbols_count += 1

        for dep in deps:
            target = _resolve_target_file_id(dep.target_module, files_by_path)
            db.add(
                CodeDependency(
                    repository_id=repo.id,
                    source_file_id=pf.id,
                    target_module=dep.target_module[:512],
                    target_file_id=target.id if target else None,
                    dependency_type=dep.dependency_type,
                    line_number=dep.line_number,
                )
            )
            deps_count += 1

    repo.status = "indexed"
    db.commit()

    return IndexSummary(
        repository_id=str(repo.id),
        files_scanned=files_scanned,
        symbols_indexed=symbols_count,
        dependencies_indexed=deps_count,
        languages_parsed=sorted(languages_parsed),
    )
