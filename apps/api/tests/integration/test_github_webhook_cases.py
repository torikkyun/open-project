import hashlib
import hmac
import json
from uuid import UUID

from httpx import AsyncClient

from tests.helpers import create_project, create_task, set_project_github

SECRET = "s" * 32


def signature(body: bytes, secret: str = SECRET) -> str:
    return "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def headers(body: bytes, *, event: str = "issues", secret: str = SECRET) -> dict:
    return {
        "X-GitHub-Event": event,
        "X-Hub-Signature-256": signature(body, secret),
        "Content-Type": "application/json",
    }


def payload(
    action: str = "opened",
    *,
    repo: str = "owner/repo",
    number: int | None = 1,
    title: str = "Issue",
    body: str = "Nội dung",
) -> dict:
    issue = {
        "title": title,
        "body": body,
        "html_url": f"https://github.com/{repo}/issues/{number}",
    }
    if number is not None:
        issue["number"] = number
    return {
        "action": action,
        "repository": {"full_name": repo},
        "issue": issue,
    }


async def send(client: AsyncClient, data: dict, *, event: str = "issues"):
    body = json.dumps(data).encode()
    return await client.post(
        "/api/v1/integrations/github/webhook",
        content=body,
        headers=headers(body, event=event),
    )


async def test_webhook_ignores_ping_unsupported_and_unknown_repo(auth_client):
    _, client = await auth_client("owner-webhook-ignore@example.com")
    project = await create_project(client, key="WHI")
    await set_project_github(client, UUID(project["id"]))

    ping = await send(client, {"repository": {"full_name": "owner/repo"}}, event="ping")
    assert ping.status_code == 204

    unsupported = await send(
        client, {"repository": {"full_name": "owner/repo"}}, event="push"
    )
    assert unsupported.status_code == 204

    unknown = await send(client, payload(repo="unknown/repo"))
    assert unknown.status_code == 204

    no_secret = await create_project(client, key="NSC")
    await client.patch(
        f"/api/v1/projects/{no_secret['id']}", json={"github_repo": "owner/nosecret"}
    )
    body = json.dumps(payload(repo="owner/nosecret")).encode()
    no_secret_response = await client.post(
        "/api/v1/integrations/github/webhook",
        content=body,
        headers={"X-GitHub-Event": "issues", "Content-Type": "application/json"},
    )
    assert no_secret_response.status_code == 204
    tasks = await client.get(f"/api/v1/projects/{no_secret['id']}/tasks")
    assert tasks.json() == []


async def test_webhook_rejects_bad_payload_and_signature(auth_client):
    _, client = await auth_client("owner-webhook-reject@example.com")
    project = await create_project(client, key="WHR")
    await set_project_github(client, UUID(project["id"]))

    bad_json = await client.post(
        "/api/v1/integrations/github/webhook",
        content=b"{bad-json",
        headers={"X-GitHub-Event": "issues", "Content-Type": "application/json"},
    )
    assert bad_json.status_code == 400

    array = await client.post(
        "/api/v1/integrations/github/webhook",
        json=[],
        headers={"X-GitHub-Event": "issues"},
    )
    assert array.status_code == 400

    missing_issue = await send(
        client, {"action": "opened", "repository": {"full_name": "owner/repo"}}
    )
    assert missing_issue.status_code == 400

    missing_number = await send(client, payload(number=None))
    assert missing_number.status_code == 400

    body = json.dumps(payload()).encode()
    bad_signature = await client.post(
        "/api/v1/integrations/github/webhook",
        content=body,
        headers={
            "X-GitHub-Event": "issues",
            "X-Hub-Signature-256": "sha256=bad",
            "Content-Type": "application/json",
        },
    )
    assert bad_signature.status_code == 401

    wrong_secret = await client.post(
        "/api/v1/integrations/github/webhook",
        content=body,
        headers=headers(body, secret="x" * 32),
    )
    assert wrong_secret.status_code == 401


async def test_webhook_opens_edits_and_dedupes_issue(auth_client):
    _, client = await auth_client("owner-webhook-edit@example.com")
    project = await create_project(client, key="WHE")
    await set_project_github(client, UUID(project["id"]))

    opened = await send(client, payload(title="Issue mở", body="Mô tả"))
    assert opened.status_code == 204

    tasks = await client.get(f"/api/v1/projects/{project['id']}/tasks")
    assert len(tasks.json()) == 1
    task = tasks.json()[0]
    assert task["title"] == "Issue mở"
    assert "Mô tả" in task["description"]
    assert "https://github.com/owner/repo/issues/1" in task["description"]
    assert task["status"] == "todo"

    duplicate = await send(client, payload(title="Issue mở", body="Mô tả"))
    assert duplicate.status_code == 204
    tasks = await client.get(f"/api/v1/projects/{project['id']}/tasks")
    assert len(tasks.json()) == 1

    edited = await send(
        client, payload(action="edited", title="Issue đã sửa", body="Mô tả mới")
    )
    assert edited.status_code == 204
    refreshed = await client.get(f"/api/v1/projects/{project['id']}/tasks/{task['id']}")
    assert refreshed.json()["title"] == "Issue đã sửa"
    assert "Mô tả mới" in refreshed.json()["description"]


async def test_webhook_root_number_ignores_subtask(auth_client):
    _, client = await auth_client("owner-webhook-numbering@example.com")
    project = await create_project(client, key="WHN")
    project_id = UUID(project["id"])
    await set_project_github(client, project_id)
    root = await create_task(client, project_id, title="Root")
    await create_task(client, project_id, title="Child", parent_task_id=root["id"])

    assert (await send(client, payload(title="Issue"))).status_code == 204
    response = await client.get(f"/api/v1/projects/{project_id}/tasks")
    issue = next(task for task in response.json() if task["title"] == "Issue")
    assert issue["task_number"] == 2
