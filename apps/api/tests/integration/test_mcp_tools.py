import json
from uuid import UUID

from httpx import ASGITransport, AsyncClient

from src.main import app
from tests.helpers import (
    add_member,
    create_api_token,
    create_project,
    create_task,
    status_by_key,
)


def mcp_client(token: str) -> AsyncClient:
    return AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
        headers={"Authorization": f"Bearer {token}"},
    )


async def call_tool(
    client: AsyncClient, name: str, arguments: dict
) -> tuple[bool, str]:
    response = await client.post(
        "/api/v1/mcp",
        json={
            "jsonrpc": "2.0",
            "id": 1,
            "method": "tools/call",
            "params": {"name": name, "arguments": arguments},
        },
    )
    assert response.status_code == 200, response.text
    payload = response.json()
    assert "result" in payload, payload
    return payload["result"]["isError"], payload["result"]["content"][0]["text"]


async def test_mcp_jsonrpc_protocol_errors(auth_client):
    _, client = await auth_client("owner-mcp-proto@example.com")
    token = await create_api_token(client)

    async with mcp_client(token) as mcp:
        bad_json = await mcp.post("/api/v1/mcp", content=b"not-json")
        assert bad_json.status_code == 400
        assert bad_json.json()["error"]["code"] == -32700

        array = await mcp.post("/api/v1/mcp", json=[])
        assert array.status_code == 400
        assert array.json()["error"]["code"] == -32600

        unknown = await mcp.post(
            "/api/v1/mcp",
            json={"jsonrpc": "2.0", "id": 1, "method": "khong-biet"},
        )
        assert unknown.status_code == 200
        assert unknown.json()["error"]["code"] == -32601

        missing_tool = await mcp.post(
            "/api/v1/mcp",
            json={"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {}},
        )
        assert missing_tool.status_code == 200
        assert missing_tool.json()["error"]["code"] == -32602

        initialized = await mcp.post(
            "/api/v1/mcp",
            json={"jsonrpc": "2.0", "method": "notifications/initialized"},
        )
        assert initialized.status_code == 204

        notification_ping = await mcp.post(
            "/api/v1/mcp", json={"jsonrpc": "2.0", "method": "ping"}
        )
        assert notification_ping.status_code == 204

        ping = await mcp.post(
            "/api/v1/mcp", json={"jsonrpc": "2.0", "id": 3, "method": "ping"}
        )
        assert ping.status_code == 200
        assert ping.json()["result"] == {}


async def test_mcp_subtask_key_can_be_resolved(auth_client):
    _, client = await auth_client("mcp-subtask-number@example.com")
    project = await create_project(client, key="MCPS")
    project_id = UUID(project["id"])
    root = await create_task(client, project_id, title="Root")
    child = await create_task(
        client, project_id, title="Child", parent_task_id=root["id"]
    )
    token = await create_api_token(client)

    async with mcp_client(token) as mcp:
        is_error, text = await call_tool(
            mcp, "get_task", {"project": "MCPS", "task": f"MCPS-{child['task_number']}"}
        )
        assert not is_error, text
        assert json.loads(text)["id"] == child["id"]


async def test_mcp_tools_cover_project_task_comment_members(auth_client):
    owner, client = await auth_client("owner-mcp-tools@example.com")
    member, _ = await auth_client("member-mcp-tools@example.com")
    project = await create_project(client, key="MCPT")
    project_id = project["id"]
    await add_member(client, UUID(project_id), member.id)
    await status_by_key(client, __import__("uuid").UUID(project_id), "todo")
    token = await create_api_token(client)

    async with mcp_client(token) as mcp:
        is_error, text = await call_tool(mcp, "list_projects", {})
        assert is_error is False
        projects = json.loads(text)
        assert projects[0]["project_key"] == "MCPT"

        is_error, text = await call_tool(mcp, "list_statuses", {"project": "MCPT"})
        assert is_error is False
        assert {item["key"] for item in json.loads(text)} == {
            "todo",
            "in_progress",
            "review",
            "done",
        }

        is_error, text = await call_tool(
            mcp,
            "create_task",
            {
                "project": "MCPT",
                "title": "Task từ MCP",
                "status": "todo",
                "priority": "high",
                "due_at": "2026-12-01T00:00:00Z",
                "assignee_email": member.email,
            },
        )
        assert is_error is False, text
        task = json.loads(text)
        assert task["key"] == "MCPT-1"
        assert task["status"] == "todo"
        assert task["priority"] == "high"
        assert task["assignee_id"] == str(member.id)
        assert task["due_at"].startswith("2026-12-01T00:00:00")

        is_error, text = await call_tool(
            mcp, "get_task", {"project": project_id, "task": task["key"]}
        )
        assert is_error is False
        assert json.loads(text)["id"] == task["id"]

        is_error, text = await call_tool(
            mcp, "get_task", {"project": "MCPT", "task": task["id"]}
        )
        assert is_error is False
        assert json.loads(text)["key"] == task["key"]

        is_error, text = await call_tool(
            mcp,
            "update_task",
            {
                "project": "MCPT",
                "task": task["key"],
                "title": "Đã cập nhật",
                "status": "done",
                "priority": "low",
                "assignee_email": "",
            },
        )
        assert is_error is False, text
        updated = json.loads(text)
        assert updated["title"] == "Đã cập nhật"
        assert updated["status"] == "done"
        assert updated["assignee_id"] is None

        is_error, text = await call_tool(
            mcp,
            "add_comment",
            {"project": "MCPT", "task": task["key"], "body": "Bình luận MCP"},
        )
        assert is_error is False, text
        comment = json.loads(text)
        assert comment["body"] == "Bình luận MCP"
        assert comment["author_id"] == str(owner.id)

        is_error, text = await call_tool(mcp, "list_members", {"project": "MCPT"})
        assert is_error is False
        assert member.email in {item["email"] for item in json.loads(text)}

        is_error, text = await call_tool(
            mcp, "list_tasks", {"project": "MCPT", "status": "done"}
        )
        assert is_error is False
        assert [item["key"] for item in json.loads(text)] == [task["key"]]

        archived = await client.post(
            f"/api/v1/projects/{project_id}/tasks/{task['id']}/archive"
        )
        assert archived.status_code == 200, archived.text
        is_error, text = await call_tool(mcp, "list_tasks", {"project": "MCPT"})
        assert is_error is False
        assert json.loads(text) == []


async def test_mcp_tool_validation_errors(auth_client):
    _, client = await auth_client("owner-mcp-errors@example.com")
    await create_project(client, key="MCPE")
    token = await create_api_token(client)

    async with mcp_client(token) as mcp:
        for name, arguments in [
            ("list_statuses", {"project": "KHONGCO"}),
            ("list_tasks", {"project": "MCPE", "status": "khong-co"}),
            ("create_task", {"project": "MCPE"}),
            ("create_task", {"project": "MCPE", "title": "T", "priority": "urgent"}),
            ("create_task", {"project": "MCPE", "title": "T", "due_at": "sai"}),
            ("get_task", {"project": "MCPE", "task": "khong-co"}),
            (
                "list_tasks",
                {"project": "MCPE", "limit": 0},
            ),
        ]:
            is_error, text = await call_tool(mcp, name, arguments)
            assert is_error is True, (name, arguments, text)


async def test_mcp_cross_project_is_denied(auth_client):
    _, owner_client = await auth_client("owner-mcp-cross@example.com")
    _, outsider_client = await auth_client("outsider-mcp-cross@example.com")
    project = await create_project(owner_client, key="CROSS")
    await create_project(outsider_client, key="OUT")
    outsider_token = await create_api_token(outsider_client)

    async with mcp_client(outsider_token) as mcp:
        is_error, text = await call_tool(
            mcp, "list_statuses", {"project": project["project_key"]}
        )
        assert is_error is True
        assert "Dự án không tồn tại" in text
