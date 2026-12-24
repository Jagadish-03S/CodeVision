"""Code symbols and dependency graph models (Phase 4)."""

import uuid

from sqlalchemy import ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class CodeSymbol(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "code_symbols"

    repository_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("repositories.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    file_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("project_files.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    kind: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    language: Mapped[str] = mapped_column(String(64), nullable=False)
    line_start: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    line_end: Mapped[int | None] = mapped_column(Integer, nullable=True)
    signature: Mapped[str | None] = mapped_column(Text, nullable=True)
    parser_engine: Mapped[str] = mapped_column(String(64), nullable=False, default="ast")


class CodeDependency(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "code_dependencies"

    repository_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("repositories.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    source_file_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("project_files.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    target_module: Mapped[str] = mapped_column(String(512), index=True, nullable=False)
    target_file_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("project_files.id", ondelete="SET NULL"),
        nullable=True,
    )
    dependency_type: Mapped[str] = mapped_column(String(32), nullable=False, default="import")
    line_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
