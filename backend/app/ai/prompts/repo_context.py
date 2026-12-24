"""Repository context retriever grounded in actual indexed files and symbols."""

from __future__ import annotations

import re
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.intelligence.parser.safe_zip import read_repository_file
from app.models.intelligence import CodeSymbol
from app.models.repository import ProjectFile, Repository


@dataclass
class Citation:
    file_id: str
    relative_path: str
    line_start: int | None
    symbol_name: str | None
    reason: str

    def to_dict(self) -> dict:
        return {
            "file_id": self.file_id,
            "relative_path": self.relative_path,
            "line_start": self.line_start,
            "symbol_name": self.symbol_name,
            "reason": self.reason,
        }


_STOPWORDS = {
    "the", "and", "for", "with", "this", "that", "what", "where", "when", "how",
    "does", "work", "explain", "show", "find", "file", "files", "code", "about",
    "from", "into", "your", "have", "are", "can", "you", "please", "project",
}


def _extract_keywords(question: str) -> list[str]:
    tokens = re.findall(r"[A-Za-z_][A-Za-z0-9_]{2,}", question.lower())
    seen: set[str] = set()
    out: list[str] = []
    for tok in tokens:
        if tok in _STOPWORDS or tok in seen:
            continue
        seen.add(tok)
        out.append(tok)
    return out[:10]


def retrieve_repository_context(
    db: Session,
    repo: Repository,
    question: str,
    max_files: int = 5,
    max_snippet_chars: int = 1800,
) -> tuple[str, list[Citation]]:
    """Retrieve relevant repository files and symbols with exact file/line citations."""
    keywords = _extract_keywords(question)
    files = db.scalars(
        select(ProjectFile).where(ProjectFile.repository_id == repo.id)
    ).all()
    files_by_id = {f.id: f for f in files}

    symbols = db.scalars(
        select(CodeSymbol).where(CodeSymbol.repository_id == repo.id)
    ).all()

    scored_files: dict = {}
    citations: list[Citation] = []
    cited_keys: set[tuple] = set()

    # Score files by keyword match in path or excerpt
    for pf in files:
        if pf.is_binary:
            continue
        score = 0
        lower_path = pf.relative_path.lower()
        lower_excerpt = (pf.excerpt or "").lower()
        for kw in keywords:
            if kw in lower_path:
                score += 5
            if kw in lower_excerpt:
                score += 2
        if score > 0:
            scored_files[pf.id] = max(scored_files.get(pf.id, 0), score)

    # Score symbols matching keywords
    for sym in symbols:
        lower_name = sym.name.lower()
        for kw in keywords:
            if kw in lower_name:
                scored_files[sym.file_id] = scored_files.get(sym.file_id, 0) + 6
                key = (str(sym.file_id), sym.name, sym.line_start)
                if key not in cited_keys and sym.file_id in files_by_id:
                    cited_keys.add(key)
                    citations.append(
                        Citation(
                            file_id=str(sym.file_id),
                            relative_path=files_by_id[sym.file_id].relative_path,
                            line_start=sym.line_start,
                            symbol_name=sym.name,
                            reason=f"Matched {sym.kind} '{sym.name}'",
                        )
                    )
                break

    # Fall back to top non-binary files if question is broad (e.g. "explain this project")
    if not scored_files:
        for pf in sorted(files, key=lambda f: f.line_count, reverse=True):
            if pf.is_binary:
                continue
            scored_files[pf.id] = 1
            if len(scored_files) >= max_files:
                break

    top_file_ids = [
        fid
        for fid, _ in sorted(scored_files.items(), key=lambda kv: kv[1], reverse=True)[:max_files]
    ]

    blocks: list[str] = [
        f"Repository: {repo.name} ({repo.file_count} files)",
        f"Languages: {repo.language_breakdown}",
    ]

    for fid in top_file_ids:
        pf = files_by_id.get(fid)
        if pf is None:
            continue
        if not any(c.file_id == str(pf.id) for c in citations):
            citations.append(
                Citation(
                    file_id=str(pf.id),
                    relative_path=pf.relative_path,
                    line_start=1,
                    symbol_name=None,
                    reason="Included repository source context",
                )
            )
        try:
            content, _ = read_repository_file(repo.storage_key, pf.relative_path, max_bytes=max_snippet_chars)
        except FileNotFoundError:
            content = pf.excerpt or ""
        blocks.append(f"\n--- FILE: {pf.relative_path} ({pf.language}) ---\n{content[:max_snippet_chars]}")

    return "\n".join(blocks), citations[:10]
