"""Add API tokens, GitHub integration fields and issue mapping."""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0008_automation"
down_revision: Union[str, None] = "0007_password_reset_tokens"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "api_tokens",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_api_tokens_user_id", "api_tokens", ["user_id"])
    op.create_index(
        "ix_api_tokens_token_hash", "api_tokens", ["token_hash"], unique=True
    )

    op.add_column("projects", sa.Column("github_repo", sa.String(140), nullable=True))
    op.add_column(
        "projects",
        sa.Column("github_webhook_secret", sa.String(80), nullable=True),
    )
    op.create_index(
        "ix_projects_github_repo", "projects", ["github_repo"], unique=True
    )

    op.add_column("tasks", sa.Column("github_issue_number", sa.Integer(), nullable=True))
    op.add_column(
        "tasks", sa.Column("github_issue_url", sa.String(500), nullable=True)
    )
    op.create_index(
        "uq_tasks_project_github_issue",
        "tasks",
        ["project_id", "github_issue_number"],
        unique=True,
        postgresql_where=sa.text("github_issue_number IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_tasks_project_github_issue", table_name="tasks")
    op.drop_column("tasks", "github_issue_url")
    op.drop_column("tasks", "github_issue_number")

    op.drop_index("ix_projects_github_repo", table_name="projects")
    op.drop_column("projects", "github_webhook_secret")
    op.drop_column("projects", "github_repo")

    op.drop_index("ix_api_tokens_token_hash", table_name="api_tokens")
    op.drop_index("ix_api_tokens_user_id", table_name="api_tokens")
    op.drop_table("api_tokens")
