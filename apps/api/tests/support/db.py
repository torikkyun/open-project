import pytest
from alembic.config import Config
from sqlalchemy import text

from alembic import command
from src.api.v1.router import router as _v1_router  # noqa: F401
from src.infra.db.base import Base
from src.infra.db.session import get_session_factory
from tests.support.paths import API_ROOT


def run_migrations() -> None:
    config = Config(str(API_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(API_ROOT / "alembic"))
    try:
        command.upgrade(config, "head")
    except Exception as error:
        message = str(error).lower()
        if "connect" in message or "refused" in message:
            raise pytest.UsageError(
                "Không kết nối được PostgreSQL test. Chạy "
                "`docker compose -f docker/compose.test.yml up -d` từ root trước."
            ) from error
        raise


async def truncate_all() -> None:
    table_names = [
        f'"{table.name}"'
        for table in Base.metadata.sorted_tables
        if table.name != "alembic_version"
    ]
    if not table_names:
        return
    async with get_session_factory()() as session:
        await session.execute(text(f"TRUNCATE TABLE {', '.join(table_names)} CASCADE"))
        await session.commit()
