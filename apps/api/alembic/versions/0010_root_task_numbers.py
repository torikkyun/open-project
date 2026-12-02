"""Đánh số công việc gốc riêng với công việc con."""

from typing import Sequence, Union

from alembic import op

revision: str = "0010_root_task_numbers"
down_revision: Union[str, None] = "0009_workflow_collab"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("LOCK TABLE projects, tasks IN ACCESS EXCLUSIVE MODE")
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM tasks WHERE task_number <= 0) OR EXISTS (
                SELECT 1 FROM tasks GROUP BY project_id
                HAVING count(*) FILTER (WHERE parent_task_id IS NULL) >= 1000000000
                    OR count(*) FILTER (WHERE parent_task_id IS NOT NULL) > 1147483648
            ) THEN
                RAISE EXCEPTION 'Task numbers cannot be migrated safely';
            END IF;
        END $$
    """)
    # Move existing numbers out of the way without dropping the unique constraint.
    op.execute("UPDATE tasks SET task_number = -task_number")
    op.execute("""
        WITH numbered AS (
            SELECT id, parent_task_id,
                   row_number() OVER (
                       PARTITION BY project_id, (parent_task_id IS NULL)
                       ORDER BY task_number DESC
                   ) AS number
            FROM tasks
        )
        UPDATE tasks SET task_number = CASE
            WHEN numbered.parent_task_id IS NULL THEN numbered.number
            ELSE 999999999 + numbered.number
        END
        FROM numbered WHERE tasks.id = numbered.id
    """)
    op.execute("""
        UPDATE projects SET next_task_number = (
            SELECT count(*) FROM tasks
            WHERE tasks.project_id = projects.id AND tasks.parent_task_id IS NULL
        )
    """)


def downgrade() -> None:
    pass
