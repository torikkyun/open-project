import asyncio
from logging.config import fileConfig

from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config

from alembic import context
from src.infra.db.base import Base
from src.infra.settings import settings
from src.modules.auth.models import (  # noqa: F401
    ApiToken,
    PasswordResetToken,
    RefreshSession,
)
from src.modules.labels.models import Label  # noqa: F401
from src.modules.notifications.models import Notification  # noqa: F401
from src.modules.projects.models import Project, ProjectMember  # noqa: F401
from src.modules.statuses.models import ProjectStatus  # noqa: F401
from src.modules.tasks.models import (  # noqa: F401
    Checklist,
    ChecklistItem,
    Comment,
    Task,
    TaskAttachment,
    TaskEvent,
    TaskLabel,
    TaskLink,
    TaskWatcher,
)
from src.modules.users.models import User  # noqa: F401
from src.modules.views.models import ProjectView  # noqa: F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)
if not settings.database_url:
    raise RuntimeError("DATABASE_URL must be configured")
config.set_main_option("sqlalchemy.url", settings.database_url.replace("%", "%%"))
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    context.configure(
        url=settings.database_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
