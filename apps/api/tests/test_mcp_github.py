import hashlib
import hmac
import json

from httpx import ASGITransport, AsyncClient

from src.main import app
from tests.helpers import create_project


async def api_token(client) -> str:
    response = await client.post("/api/v1/users/me/api-tokens", json={"name": "test"})
    assert response.status_code == 201, response.text
    return response.json()["token"]


def tool_payload(name: str, arguments: dict) -> dict:
    return {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": name, "arguments": arguments},
    }


async def test_mcp_lists_statuses_and_creates_task_with_key(auth_client):
    _, client = await auth_client("owner-mcp@example.com")
    await create_project(client, key="MCP")
    token = await api_token(client)

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"Authorization": f"Bearer {token}"},
    ) as mcp:
        initialized = await mcp.post(
            "/api/v1/mcp",
            json={
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {},
            },
        )
        assert initialized.status_code == 200, initialized.text
        assert initialized.json()["result"]["serverInfo"]["name"] == "open-project"

        tools = await mcp.post(
            "/api/v1/mcp",
            json={
                "jsonrpc": "2.0",
                "id": 2,
                "method": "tools/list",
                "params": {},
            },
        )
        names = {item["name"] for item in tools.json()["result"]["tools"]}
        assert "list_statuses" in names
        assert "create_task" in names

        statuses = await mcp.post(
            "/api/v1/mcp",
            json=tool_payload("list_statuses", {"project": "MCP"}),
        )
        payload = json.loads(statuses.json()["result"]["content"][0]["text"])
        assert {item["key"] for item in payload} == {
            "todo",
            "in_progress",
            "review",
            "done",
        }

        created = await mcp.post(
            "/api/v1/mcp",
            json=tool_payload(
                "create_task",
                {
                    "project": "MCP",
                    "title": "Task từ MCP",
                    "status": "review",
                },
            ),
        )
        task = json.loads(created.json()["result"]["content"][0]["text"])
        assert task["status"] == "review"
        assert task["status_id"] is not None

        updated = await mcp.post(
            "/api/v1/mcp",
            json=tool_payload(
                "update_task",
                {"project": "MCP", "task": task["key"], "status": "done"},
            ),
        )
        updated_task = json.loads(updated.json()["result"]["content"][0]["text"])
        assert updated_task["status"] == "done"

    tokens = await client.get("/api/v1/users/me/api-tokens")
    assert tokens.json()[0]["last_used_at"] is not None


async def github_webhook(
    client,
    *,
    repo: str,
    secret: str,
    action: str,
    number: int,
    signature: str | None = None,
):
    payload = {
        "action": action,
        "repository": {"full_name": repo},
        "issue": {
            "number": number,
            "title": f"GitHub issue {number}",
            "body": "Nội dung",
            "html_url": f"https://github.com/{repo}/issues/{number}",
        },
    }
    body = json.dumps(payload).encode()
    if signature is None:
        signature = (
            "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        )
    return await client.post(
        "/api/v1/integrations/github/webhook",
        content=body,
        headers={
            "X-GitHub-Event": "issues",
            "X-Hub-Signature-256": signature,
            "Content-Type": "application/json",
        },
    )


async def test_github_webhook_maps_status_category(auth_client):
    _, client = await auth_client("owner-github@example.com")
    project = await create_project(client, key="GH")
    secret = "s" * 32
    configured = await client.patch(
        f"/api/v1/projects/{project['id']}",
        json={"github_repo": "owner/repo", "github_webhook_secret": secret},
    )
    assert configured.status_code == 200, configured.text

    opened = await github_webhook(
        client, repo="owner/repo", secret=secret, action="opened", number=1
    )
    assert opened.status_code == 204, opened.text
    tasks = await client.get(f"/api/v1/projects/{project['id']}/tasks")
    task = tasks.json()[0]
    assert task["status"] == "todo"

    closed = await github_webhook(
        client, repo="owner/repo", secret=secret, action="closed", number=1
    )
    assert closed.status_code == 204, closed.text
    task = (
        await client.get(f"/api/v1/projects/{project['id']}/tasks/{task['id']}")
    ).json()
    assert task["status"] == "done"

    reopened = await github_webhook(
        client, repo="owner/repo", secret=secret, action="reopened", number=1
    )
    assert reopened.status_code == 204, reopened.text
    task = (
        await client.get(f"/api/v1/projects/{project['id']}/tasks/{task['id']}")
    ).json()
    assert task["status"] == "todo"

    bad_signature = await github_webhook(
        client,
        repo="owner/repo",
        secret=secret,
        action="opened",
        number=2,
        signature="sha256=bad",
    )
    assert bad_signature.status_code == 401

    unknown_repo = await github_webhook(
        client, repo="other/repo", secret=secret, action="opened", number=2
    )
    assert unknown_repo.status_code == 204
    assert (
        len((await client.get(f"/api/v1/projects/{project['id']}/tasks")).json()) == 1
    )
