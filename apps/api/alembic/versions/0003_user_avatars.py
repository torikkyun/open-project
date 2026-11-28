"""Add user avatars."""

from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0003_user_avatars"
down_revision: Union[str, None] = "0002_refresh_sessions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("avatar_url", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "avatar_url")
