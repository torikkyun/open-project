import os

# Tests run against the Postgres `postgres-test` service, never the dev database.
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://postgres:thisisapassword@localhost:5434/open_project_test",
)
# Settings refuse to load without credentials; tests supply their own so a host
# `uv run pytest` needs no real .env file.
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-not-for-production")
os.environ.setdefault("ADMIN_PASSWORD", "test-admin-password")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.engine import make_url
from sqlmodel import SQLModel

import src.infra.db.base  # noqa: F401  registers tables
from src.core.config import settings
from src.core.db import SessionLocal, engine
from src.core.security import hash_password
from src.main import app
from src.modules.users.models import AppRole, User

_db_name = make_url(os.environ["DATABASE_URL"]).database or ""
if not _db_name.endswith("_test"):
    raise RuntimeError(f"Refusing to run tests against non-test database: {_db_name}")


@pytest.fixture(scope="session", autouse=True)
def _db():
    SQLModel.metadata.drop_all(engine)
    SQLModel.metadata.create_all(engine)
    with SessionLocal() as session:
        session.add(
            User(
                email=settings.admin_email,
                full_name="Admin",
                password_hash=hash_password(settings.admin_password),
                app_role=AppRole.SUPERADMIN,
            )
        )
        session.commit()
    yield
    SQLModel.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def auth(client):
    response = client.post(
        "/auth/login",
        json={"email": settings.admin_email, "password": settings.admin_password},
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}
