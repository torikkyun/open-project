import hashlib
import hmac
import json
from uuid import UUID

import httpx
import pytest

from tests.helpers import (
    create_api_token,
    create_project,
    create_user,
    login,
    set_project_github,
)

pytestmark = pytest.mark.e2e

SECRET = "s" * 32


def sign(body: bytes) -> str:
    return "sha256=" + hmac.new(SECRET.encode(), body, hashlib.sha256).hexdigest()


async def test_mcp_and_github_over_http(e2e_client, api_server):
    await create_user("e2e-integration@example.com")
    await login(e2e_client, "e2e-integration@example.com")

    project = await create_project(e2e_client, key="INTH")
    token = await create_api_token(e2e_client)

    async with httpx.AsyncClient(
        base_url=api_server,
        timeout=10,
        headers={"Authorization": f"Bearer {token}"},
    ) as mcp:
        initialized = await mcp.post(
            "/api/v1/mcp",
            json={"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}},
        )
        assert initialized.status_code == 200, initialized.text
        assert initialized.json()["result"]["serverInfo"]["name"] == "open-project"

        tools = await mcp.post(
            "/api/v1/mcp",
            json={"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
        )
        assert "create_task" in {
            item["name"] for item in tools.json()["result"]["tools"]
        }

        created = await mcp.post(
            "/api/v1/mcp",
            json={
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {
                    "name": "create_task",
                    "arguments": {"project": "INTH", "title": "Task từ MCP E2E"},
                },
            },
        )
        task = json.loads(created.json()["result"]["content"][0]["text"])
        assert task["key"] == "INTH-1"

        commented = await mcp.post(
            "/api/v1/mcp",
            json={
                "jsonrpc": "2.0",
                "id": 4,
                "method": "tools/call",
                "params": {
                    "name": "add_comment",
                    "arguments": {
                        "project": "INTH",
                        "task": task["key"],
                        "body": "Bình luận E2E",
                    },
                },
            },
        )
        assert commented.status_code == 200
        assert "Bình luận E2E" in commented.json()["result"]["content"][0]["text"]

    await set_project_github(
        e2e_client, UUID(project["id"]), repo="owner/e2e", secret=SECRET
    )
    payload = {
        "action": "opened",
        "repository": {"full_name": "owner/e2e"},
        "issue": {
            "number": 1,
            "title": "Issue E2E",
            "body": "Mô tả issue",
            "html_url": "https://github.com/owner/e2e/issues/1",
        },
    }
    body = json.dumps(payload).encode()
    async with httpx.AsyncClient(base_url=api_server, timeout=10) as webhook_client:
        webhook = await webhook_client.post(
            "/api/v1/integrations/github/webhook",
            content=body,
            headers={
                "X-GitHub-Event": "issues",
                "X-Hub-Signature-256": sign(body),
                "Content-Type": "application/json",
            },
        )
    assert webhook.status_code == 204, webhook.text

    tasks = await e2e_client.get(f"/api/v1/projects/{project['id']}/tasks")
    assert tasks.status_code == 200
    assert "Issue E2E" in {item["title"] for item in tasks.json()}
