import os
import shutil
from pathlib import Path
from urllib.parse import urlparse

import pytest

API_ROOT = Path(__file__).resolve().parents[1]
TEST_MEDIA_ROOT = API_ROOT / ".test-media"

DEFAULT_TEST_DATABASE_URL = (
    "postgresql+asyncpg://postgres:thisisapassword@localhost:4225/open_project_test"
)
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL", DEFAULT_TEST_DATABASE_URL)
database_name = urlparse(TEST_DATABASE_URL).path.lstrip("/")
if not database_name.endswith("_test"):
    raise RuntimeError(
        "TEST_DATABASE_URL phải trỏ database kết thúc bằng _test để không xóa DB dev"
    )

os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault("AUTH_SECRET_KEY", "test-secret-key-that-has-32-characters")
os.environ.setdefault("COOKIE_SECURE", "false")
os.environ.setdefault("COOKIE_SAMESITE", "lax")
os.environ.setdefault("SITE_URL", "http://localhost:3000")
os.environ["SMTP_HOST"] = ""
os.environ.setdefault("APP_TIMEZONE", "Asia/Ho_Chi_Minh")
os.environ.setdefault("CORS_ORIGINS", '["http://localhost:3000"]')
shutil.rmtree(TEST_MEDIA_ROOT, ignore_errors=True)
TEST_MEDIA_ROOT.mkdir(parents=True, exist_ok=True)
os.environ["UPLOAD_DIR"] = str(TEST_MEDIA_ROOT)

from alembic.config import Config  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from alembic import command  # noqa: E402
from src.infra.db.base import Base  # noqa: E402
from src.infra.db.session import get_session_factory  # noqa: E402
from src.main import app  # noqa: E402
from tests.helpers import create_user, login  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def apply_migrations():
    config = Config(str(API_ROOT / "alembic.ini"))
    config.set_main_option("script_location", str(API_ROOT / "alembic"))
    command.upgrade(config, "head")
    yield


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_media():
    yield
    shutil.rmtree(TEST_MEDIA_ROOT, ignore_errors=True)


@pytest.fixture(autouse=True)
async def clean_database():
    table_names = [
        f'"{table.name}"'
        for table in Base.metadata.sorted_tables
        if table.name != "alembic_version"
    ]
    if table_names:
        async with get_session_factory()() as session:
            await session.execute(
                text(f"TRUNCATE TABLE {', '.join(table_names)} CASCADE")
            )
            await session.commit()
    yield


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as http:
        yield http


@pytest.fixture
async def auth_client():
    clients: list[AsyncClient] = []

    async def factory(
        email: str = "user@example.com",
        *,
        password: str = "Test@12345678",
        role: str = "employee",
        full_name: str = "Người Dùng",
    ) -> tuple[object, AsyncClient]:
        user = await create_user(
            email=email, password=password, role=role, full_name=full_name
        )
        http = AsyncClient(transport=ASGITransport(app=app), base_url="http://test")
        clients.append(http)
        await login(http, email, password)
        return user, http

    yield factory

    for http in clients:
        await http.aclose()
