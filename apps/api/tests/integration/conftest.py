import pytest
from httpx import ASGITransport, AsyncClient

from src.infra.db.session import get_session_factory
from src.main import app
from src.modules.auth import router as auth_router
from src.modules.users import router as users_router
from tests.helpers import create_user, login
from tests.support.db import run_migrations, truncate_all


@pytest.fixture(scope="session", autouse=True)
def apply_migrations():
    run_migrations()
    yield


@pytest.fixture(autouse=True)
async def clean_database():
    await truncate_all()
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


@pytest.fixture
async def admin_client(auth_client):
    return await auth_client("admin@example.com", role="admin")


@pytest.fixture
async def db_session():
    async with get_session_factory()() as session:
        yield session


@pytest.fixture
def outbox(monkeypatch):
    sent: list[dict] = []

    async def fake_send(email: str, full_name: str, token: str) -> None:
        sent.append({"email": email, "full_name": full_name, "token": token})

    monkeypatch.setattr(auth_router, "send_password_reset", fake_send)
    monkeypatch.setattr(users_router, "send_password_reset", fake_send)
    return sent
