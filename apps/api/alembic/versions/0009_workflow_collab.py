"""Workflow trạng thái, nhãn, liên kết, checklist, activity, inbox và view."""

import uuid
from datetime import UTC, datetime
from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0009_workflow_collab"
down_revision: Union[str, None] = "0008_automation"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DEFAULT_STATUSES = (
    ("todo", "Cần làm", "unstarted", "#6b7280"),
    ("in_progress", "Đang làm", "started", "#3b82f6"),
    ("review", "Chờ review", "started", "#f59e0b"),
    ("done", "Hoàn thành", "completed", "#22c55e"),
)


def upgrade() -> None:
    op.create_table(
        "project_statuses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("key", sa.String(length=40), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("color", sa.String(length=20), nullable=False),
        sa.Column("category", sa.String(length=20), nullable=False),
        sa.Column("position", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "category IN ('backlog', 'unstarted', 'started', 'completed', 'canceled')",
            name="ck_project_statuses_category",
        ),
        sa.ForeignKeyConstraint(
            ["project_id"], ["projects.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "project_id", "key", name="uq_project_statuses_project_key"
        ),
    )
    op.create_index(
        "ix_project_statuses_project_id",
        "project_statuses",
        ["project_id"],
    )
    op.create_index(
        "ix_project_statuses_project_position",
        "project_statuses",
        ["project_id", "position"],
    )
    op.create_index(
        "uq_project_statuses_project_name",
        "project_statuses",
        ["project_id", sa.text("lower(name)")],
        unique=True,
    )

    op.create_table(
        "labels",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("color", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["project_id"], ["projects.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("project_id", "name", name="uq_labels_project_name"),
    )
    op.create_index("ix_labels_project_id", "labels", ["project_id"])
    op.create_index(
        "uq_labels_project_name_lower",
        "labels",
        ["project_id", sa.text("lower(name)")],
        unique=True,
    )

    op.create_table(
        "task_labels",
        sa.Column("task_id", sa.Uuid(), nullable=False),
        sa.Column("label_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["label_id"], ["labels.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("task_id", "label_id"),
    )

    op.create_table(
        "task_links",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("source_task_id", sa.Uuid(), nullable=False),
        sa.Column("target_task_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "kind IN ('blocks', 'relates', 'duplicates')",
            name="ck_task_links_kind",
        ),
        sa.CheckConstraint(
            "source_task_id <> target_task_id", name="ck_task_links_self"
        ),
        sa.ForeignKeyConstraint(
            ["source_task_id"], ["tasks.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["target_task_id"], ["tasks.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "uq_task_links_pair_kind",
        "task_links",
        [
            sa.text("least(source_task_id, target_task_id)"),
            sa.text("greatest(source_task_id, target_task_id)"),
            "kind",
        ],
        unique=True,
    )
    op.create_index("ix_task_links_source", "task_links", ["source_task_id"])
    op.create_index("ix_task_links_target", "task_links", ["target_task_id"])

    op.create_table(
        "task_checklists",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("task_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("position", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_task_checklists_task_id", "task_checklists", ["task_id"])

    op.create_table(
        "task_checklist_items",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("checklist_id", sa.Uuid(), nullable=False),
        sa.Column("content", sa.String(length=500), nullable=False),
        sa.Column("done", sa.Boolean(), nullable=False),
        sa.Column("position", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["checklist_id"], ["task_checklists.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_task_checklist_items_checklist_id",
        "task_checklist_items",
        ["checklist_id"],
    )

    op.create_table(
        "task_events",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("task_id", sa.Uuid(), nullable=False),
        sa.Column("actor_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.String(length=40), nullable=False),
        sa.Column(
            "payload",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_task_events_actor_id", "task_events", ["actor_id"])
    op.create_index(
        "ix_task_events_task_created", "task_events", ["task_id", "created_at"]
    )

    op.create_table(
        "task_watchers",
        sa.Column("task_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("subscribed", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("task_id", "user_id"),
    )

    op.create_table(
        "notifications",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("task_id", sa.Uuid(), nullable=False),
        sa.Column("comment_id", sa.Uuid(), nullable=True),
        sa.Column("event_id", sa.Uuid(), nullable=True),
        sa.Column("type", sa.String(length=30), nullable=False),
        sa.Column("actor_id", sa.Uuid(), nullable=False),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "type IN ('assigned', 'mentioned', 'commented', 'status_changed')",
            name="ck_notifications_type",
        ),
        sa.CheckConstraint(
            "comment_id IS NOT NULL OR event_id IS NOT NULL",
            name="ck_notifications_source",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["project_id"], ["projects.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["comment_id"], ["task_comments.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["event_id"], ["task_events.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(["actor_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"])
    op.create_index(
        "ix_notifications_user_created",
        "notifications",
        ["user_id", "created_at"],
    )
    op.create_index(
        "ix_notifications_user_unread",
        "notifications",
        ["user_id", "created_at"],
        postgresql_where=sa.text("read_at IS NULL"),
    )
    op.create_index("ix_notifications_task_id", "notifications", ["task_id"])

    op.create_table(
        "project_views",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("created_by", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("view_type", sa.String(length=20), nullable=False),
        sa.Column(
            "filters",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
        sa.Column("is_private", sa.Boolean(), nullable=False),
        sa.Column("position", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["project_id"], ["projects.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_project_views_project_id", "project_views", ["project_id"])
    op.create_index(
        "ix_project_views_project_position",
        "project_views",
        ["project_id", "position"],
    )
    op.create_index("ix_project_views_created_by", "project_views", ["created_by"])

    op.add_column("tasks", sa.Column("status_id", sa.Uuid(), nullable=True))
    op.add_column(
        "tasks", sa.Column("archived_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "task_comments", sa.Column("reply_to_id", sa.Uuid(), nullable=True)
    )
    op.add_column(
        "task_comments", sa.Column("edited_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.create_foreign_key(
        "fk_task_comments_reply_to_id",
        "task_comments",
        "task_comments",
        ["reply_to_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index(
        "ix_task_comments_reply_to_id", "task_comments", ["reply_to_id"]
    )

    connection = op.get_bind()
    projects = connection.execute(sa.text("SELECT id FROM projects")).scalars()
    now = datetime.now(UTC)
    for project_id in list(projects):
        mapping: dict[str, uuid.UUID] = {}
        for position, (key, name, category, color) in enumerate(DEFAULT_STATUSES):
            status_id = uuid.uuid4()
            mapping[key] = status_id
            connection.execute(
                sa.text(
                    "INSERT INTO project_statuses "
                    "(id, project_id, key, name, color, category, position, created_at) "
                    "VALUES (:id, :project_id, :key, :name, :color, :category, "
                    ":position, :created_at)"
                ),
                {
                    "id": status_id,
                    "project_id": project_id,
                    "key": key,
                    "name": name,
                    "color": color,
                    "category": category,
                    "position": float(position),
                    "created_at": now,
                },
            )
        for old_status in ("todo", "in_progress", "done"):
            connection.execute(
                sa.text(
                    "UPDATE tasks SET status_id = :status_id "
                    "WHERE project_id = :project_id AND status = :status"
                ),
                {
                    "status_id": mapping[old_status],
                    "project_id": project_id,
                    "status": old_status,
                },
            )

    still_null = connection.scalar(
        sa.text("SELECT count(*) FROM tasks WHERE status_id IS NULL")
    )
    if still_null:
        raise RuntimeError(f"Còn {still_null} công việc chưa map được trạng thái")

    with op.batch_alter_table("tasks") as batch_op:
        batch_op.alter_column("status_id", existing_type=sa.Uuid(), nullable=False)
        batch_op.create_foreign_key(
            "fk_tasks_status_id_project_statuses",
            "project_statuses",
            ["status_id"],
            ["id"],
            ondelete="RESTRICT",
        )
        batch_op.drop_constraint("ck_tasks_status", type_="check")
        batch_op.drop_column("status")

    op.create_index("ix_tasks_status_id", "tasks", ["status_id"])


def downgrade() -> None:
    op.add_column("tasks", sa.Column("status", sa.String(length=20), nullable=True))
    op.execute(
        sa.text(
            "UPDATE tasks SET status = CASE "
            "WHEN project_statuses.category = 'completed' THEN 'done' "
            "WHEN project_statuses.category = 'started' THEN 'in_progress' "
            "ELSE 'todo' END "
            "FROM project_statuses "
            "WHERE tasks.status_id = project_statuses.id"
        )
    )
    op.execute(sa.text("UPDATE tasks SET status = 'todo' WHERE status IS NULL"))
    op.drop_index("ix_tasks_status_id", table_name="tasks")
    with op.batch_alter_table("tasks") as batch_op:
        batch_op.alter_column(
            "status",
            existing_type=sa.String(length=20),
            nullable=False,
            server_default="todo",
        )
        batch_op.create_check_constraint(
            "ck_tasks_status", "status IN ('todo', 'in_progress', 'done')"
        )
        batch_op.drop_constraint(
            "fk_tasks_status_id_project_statuses", type_="foreignkey"
        )
        batch_op.drop_column("status_id")
        batch_op.drop_column("archived_at")

    op.drop_index("ix_task_comments_reply_to_id", table_name="task_comments")
    op.drop_constraint(
        "fk_task_comments_reply_to_id", "task_comments", type_="foreignkey"
    )
    op.drop_column("task_comments", "edited_at")
    op.drop_column("task_comments", "reply_to_id")

    op.drop_index("ix_project_views_created_by", table_name="project_views")
    op.drop_index(
        "ix_project_views_project_position", table_name="project_views"
    )
    op.drop_index("ix_project_views_project_id", table_name="project_views")
    op.drop_table("project_views")

    op.drop_index("ix_notifications_task_id", table_name="notifications")
    op.drop_index("ix_notifications_user_unread", table_name="notifications")
    op.drop_index("ix_notifications_user_created", table_name="notifications")
    op.drop_index("ix_notifications_user_id", table_name="notifications")
    op.drop_table("notifications")

    op.drop_table("task_watchers")

    op.drop_index("ix_task_events_task_created", table_name="task_events")
    op.drop_index("ix_task_events_actor_id", table_name="task_events")
    op.drop_table("task_events")

    op.drop_index(
        "ix_task_checklist_items_checklist_id",
        table_name="task_checklist_items",
    )
    op.drop_table("task_checklist_items")
    op.drop_index("ix_task_checklists_task_id", table_name="task_checklists")
    op.drop_table("task_checklists")

    op.drop_index("ix_task_links_target", table_name="task_links")
    op.drop_index("ix_task_links_source", table_name="task_links")
    op.drop_index("uq_task_links_pair_kind", table_name="task_links")
    op.drop_table("task_links")

    op.drop_table("task_labels")

    op.drop_index("uq_labels_project_name_lower", table_name="labels")
    op.drop_index("ix_labels_project_id", table_name="labels")
    op.drop_table("labels")

    op.drop_index(
        "uq_project_statuses_project_name", table_name="project_statuses"
    )
    op.drop_index(
        "ix_project_statuses_project_position", table_name="project_statuses"
    )
    op.drop_index("ix_project_statuses_project_id", table_name="project_statuses")
    op.drop_table("project_statuses")
