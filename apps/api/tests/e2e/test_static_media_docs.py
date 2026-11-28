from uuid import UUID

import httpx
import pytest

from tests.helpers import (
    create_project,
    create_task,
    create_user,
    upload_attachment,
)
from tests.support.paths import TEST_MEDIA_ROOT

pytestmark = pytest.mark.e2e


async def test_docs_cors_and_static_media_over_http(e2e_client, api_server):
    openapi = await e2e_client.get("/openapi.json")
    assert openapi.status_code == 200
    assert "/api/v1/mcp" in openapi.json()["paths"]

    docs = await e2e_client.get("/docs")
    assert docs.status_code == 200

    preflight = await e2e_client.options(
        "/api/v1/projects",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers["access-control-allow-origin"] == "http://localhost:3000"

    user = await create_user("e2e-media@example.com")
    origin = str(e2e_client.base_url).rstrip("/")
    same_origin = await e2e_client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "Test@12345678"},
        headers={"Origin": origin},
    )
    assert same_origin.status_code == 204, same_origin.text

    async with httpx.AsyncClient(base_url=api_server, timeout=10) as anonymous:
        evil = await anonymous.post(
            "/api/v1/auth/login",
            json={"email": user.email, "password": "Test@12345678"},
            headers={"Origin": "http://evil.example"},
        )
    assert evil.status_code == 403

    avatar = await e2e_client.patch(
        "/api/v1/users/me",
        files={"avatar": ("e2e.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert avatar.status_code == 200, avatar.text
    served_avatar = await e2e_client.get(avatar.json()["avatar_url"])
    assert served_avatar.status_code == 200

    project = await create_project(e2e_client, key="MED")
    task = await create_task(e2e_client, UUID(project["id"]), title="Tệp E2E")
    attachment_directory = TEST_MEDIA_ROOT / "attachments"
    before = set(attachment_directory.glob("*"))
    attachment = await upload_attachment(
        e2e_client,
        UUID(project["id"]),
        UUID(task["id"]),
        filename="e2e-private.pdf",
    )
    new_files = set(attachment_directory.glob("*")) - before
    assert len(new_files) == 1

    static_file = await e2e_client.get(f"/media/attachments/{new_files.pop().name}")
    assert static_file.status_code == 404

    downloaded = await e2e_client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{attachment['id']}/download"
    )
    assert downloaded.status_code == 200
