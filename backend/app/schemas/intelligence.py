"""Pydantic schemas for code intelligence indexing, symbols, and dependencies."""

from pydantic import BaseModel


class IndexSummaryResponse(BaseModel):
    repository_id: str
    files_scanned: int
    symbols_indexed: int
    dependencies_indexed: int
    languages_parsed: list[str]


class CodeSymbolResponse(BaseModel):
    id: str
    repository_id: str
    file_id: str
    relative_path: str
    name: str
    kind: str
    language: str
    line_start: int
    line_end: int | None = None
    signature: str | None = None
    parser_engine: str


class CodeDependencyResponse(BaseModel):
    id: str
    repository_id: str
    source_file_id: str
    source_path: str
    target_module: str
    target_file_id: str | None = None
    target_path: str | None = None
    dependency_type: str
    line_number: int | None = None
