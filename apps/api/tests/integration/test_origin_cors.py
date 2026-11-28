from httpx import ASGITransport, AsyncClient

from src.main import app
from tests.helpers import create_project, create_user, login


async def test_origin_guard_rejects_cross_origin_writes(auth_client):
    user, client = await auth_client("owner-origin@example.com")
    project = await create_project(client, key="ORG")
    project_id = project["id"]

    evil = await client.delete(
        f"/api/v1/projects/{project_id}",
        headers={"Origin": "http://evil.example"},
    )
    assert evil.status_code == 403
    assert evil.json()["detail"] == "Origin không hợp lệ"
    assert (await client.get(f"/api/v1/projects/{project_id}")).status_code == 200

    same_origin = await client.patch(
        f"/api/v1/projects/{project_id}",
        json={"name": "Cùng origin"},
        headers={"Origin": "http://test"},
    )
    assert same_origin.status_code == 200, same_origin.text

    without_origin = await client.patch(
        f"/api/v1/projects/{project_id}", json={"name": "Không origin"}
    )
    assert without_origin.status_code == 200, without_origin.text

    read_with_evil_origin = await client.get(
        "/api/v1/projects", headers={"Origin": "http://evil.example"}
    )
    assert read_with_evil_origin.status_code == 200

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as anonymous:
        rejected_login = await anonymous.post(
            "/api/v1/auth/login",
            json={"email": user.email, "password": "Test@12345678"},
            headers={"Origin": "http://evil.example"},
        )
    assert rejected_login.status_code == 403


async def test_cors_preflight_allows_configured_origin(client):
    allowed = await client.options(
        "/api/v1/projects",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:3000"

    denied = await client.options(
        "/api/v1/projects",
        headers={
            "Origin": "http://evil.example",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert denied.status_code == 400
    assert "access-control-allow-origin" not in denied.headers


async def test_login_with_configured_origin(client):
    user = await create_user("owner-origin-login@example.com")
    response = await login(client, user.email)
    assert response.status_code == 204
