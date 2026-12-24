"""Phase 4 schema: code_symbols and code_dependencies.

Revision ID: 0003_phase4_symbols_and_dependencies
Revises: 0002_phase3_repositories_and_files
Create Date: 2026-12-24
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003_phase4_symbols_and_dependencies"
down_revision: Union[str, None] = "0002_phase3_repositories_and_files"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "code_symbols",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("repository_id", sa.Uuid(as_uuid=True), sa.ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False),
        sa.Column("file_id", sa.Uuid(as_uuid=True), sa.ForeignKey("project_files.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("kind", sa.String(length=64), nullable=False),
        sa.Column("language", sa.String(length=64), nullable=False),
        sa.Column("line_start", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("line_end", sa.Integer(), nullable=True),
        sa.Column("signature", sa.Text(), nullable=True),
        sa.Column("parser_engine", sa.String(length=64), nullable=False, server_default="ast"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_code_symbols_repository_id", "code_symbols", ["repository_id"])
    op.create_index("ix_code_symbols_file_id", "code_symbols", ["file_id"])
    op.create_index("ix_code_symbols_name", "code_symbols", ["name"])
    op.create_index("ix_code_symbols_kind", "code_symbols", ["kind"])

    op.create_table(
        "code_dependencies",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("repository_id", sa.Uuid(as_uuid=True), sa.ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False),
        sa.Column("source_file_id", sa.Uuid(as_uuid=True), sa.ForeignKey("project_files.id", ondelete="CASCADE"), nullable=False),
        sa.Column("target_module", sa.String(length=512), nullable=False),
        sa.Column("target_file_id", sa.Uuid(as_uuid=True), sa.ForeignKey("project_files.id", ondelete="SET NULL"), nullable=True),
        sa.Column("dependency_type", sa.String(length=32), nullable=False, server_default="import"),
        sa.Column("line_number", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_code_dependencies_repository_id", "code_dependencies", ["repository_id"])
    op.create_index("ix_code_dependencies_source_file_id", "code_dependencies", ["source_file_id"])
    op.create_index("ix_code_dependencies_target_module", "code_dependencies", ["target_module"])


def downgrade() -> None:
    op.drop_index("ix_code_dependencies_target_module", table_name="code_dependencies")
    op.drop_index("ix_code_dependencies_source_file_id", table_name="code_dependencies")
    op.drop_index("ix_code_dependencies_repository_id", table_name="code_dependencies")
    op.drop_table("code_dependencies")

    op.drop_index("ix_code_symbols_kind", table_name="code_symbols")
    op.drop_index("ix_code_symbols_name", table_name="code_symbols")
    op.drop_index("ix_code_symbols_file_id", table_name="code_symbols")
    op.drop_index("ix_code_symbols_repository_id", table_name="code_symbols")
    op.drop_table("code_symbols")
