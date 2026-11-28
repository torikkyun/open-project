from uuid import UUID

from httpx import AsyncClient
from sqlalchemy import select

from src.infra.db.session import get_session_factory
from src.infra.security import hash_password
from src.modules.users.models import User
from src.modules.users.schema import UserCreate
from src.modules.users.service import default_avatar_url

DEFAULT_PASSWORD = "Test@12345678"


async def create_user(
    email: str,
    *,
    password: str = DEFAULT_PASSWORD,
    role: str = "employee",
    full_name: str | None = None,
) -> User:
    async with get_session_factory()() as session:
        existing = await session.scalar(select(User).where(User.email == email))
        if existing is not None:
            return existing
        payload = UserCreate(email=email, full_name=full_name or email.split("@")[0])
        user = User(
            email=str(payload.email),
            full_name=payload.full_name,
            password_hash=hash_password(password),
            avatar_url=default_avatar_url(str(payload.email)),
            role=role,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return user


async def login(
    client: AsyncClient, email: str, password: str = DEFAULT_PASSWORD
) -> None:
    response = await client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert response.status_code == 204, response.text


async def create_project(
    client: AsyncClient,
    *,
    key: str = "OP",
    name: str = "Open Project",
) -> dict:
    response = await client.post(
        "/api/v1/projects",
        json={"name": name, "project_key": key, "description": None},
    )
    assert response.status_code == 201, response.text
    return response.json()


async def list_statuses(client: AsyncClient, project_id: UUID) -> list[dict]:
    response = await client.get(f"/api/v1/projects/{project_id}/statuses")
    assert response.status_code == 200, response.text
    return response.json()


async def status_by_key(client: AsyncClient, project_id: UUID, key: str) -> dict:
    statuses = await list_statuses(client, project_id)
    for record in statuses:
        if record["key"] == key:
            return record
    raise AssertionError(f"Không có trạng thái {key}")


async def create_task(
    client: AsyncClient,
    project_id: UUID,
    *,
    title: str = "Công việc",
    status_id: UUID | None = None,
    **fields,
) -> dict:
    payload: dict = {"title": title, **fields}
    payload = {
        key: str(value) if isinstance(value, UUID) else value
        for key, value in payload.items()
    }
    if status_id is not None:
        payload["status_id"] = str(status_id)
    response = await client.post(f"/api/v1/projects/{project_id}/tasks", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


async def add_member(client: AsyncClient, project_id: UUID, user_id: UUID) -> None:
    response = await client.post(
        f"/api/v1/projects/{project_id}/members",
        json={"user_id": str(user_id)},
    )
    assert response.status_code == 204, response.text
