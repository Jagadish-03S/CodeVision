"""Phase 3 schema: repositories and project_files.

Revision ID: 0002_phase3_repositories_and_files
Revises: 0001_phase1_initial_schema
Create Date: 2026-12-24
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0002_phase3_repositories_and_files"
down_revision: Union[str, None] = "0001_phase1_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "repositories",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("project_id", sa.Uuid(as_uuid=True), sa.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False),
        sa.Column("owner_id", sa.Uuid(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("source_type", sa.String(length=32), nullable=False, server_default="zip"),
        sa.Column("storage_key", sa.String(length=255), nullable=False),
        sa.Column("file_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_size_bytes", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("language_breakdown", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="ready"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_repositories_project_id", "repositories", ["project_id"])
    op.create_index("ix_repositories_owner_id", "repositories", ["owner_id"])

    op.create_table(
        "project_files",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("repository_id", sa.Uuid(as_uuid=True), sa.ForeignKey("repositories.id", ondelete="CASCADE"), nullable=False),
        sa.Column("relative_path", sa.String(length=1024), nullable=False),
        sa.Column("extension", sa.String(length=32), nullable=True),
        sa.Column("language", sa.String(length=64), nullable=True),
        sa.Column("size_bytes", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("line_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("sha256_hash", sa.String(length=64), nullable=False),
        sa.Column("is_binary", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("excerpt", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("repository_id", "relative_path", name="uq_project_files_repo_path"),
    )
    op.create_index("ix_project_files_repository_id", "project_files", ["repository_id"])
    op.create_index("ix_project_files_relative_path", "project_files", ["relative_path"])
    op.create_index("ix_project_files_language", "project_files", ["language"])


def downgrade() -> None:
    op.drop_index("ix_project_files_language", table_name="project_files")
    op.drop_index("ix_project_files_relative_path", table_name="project_files")
    op.drop_index("ix_project_files_repository_id", table_name="project_files")
    op.drop_table("project_files")

    op.drop_index("ix_repositories_owner_id", table_name="repositories")
    op.drop_index("ix_repositories_project_id", table_name="repositories")
    op.drop_table("repositories")
