from uuid import UUID

import httpx
import pytest

from tests.helpers import (
    add_member,
    create_comment,
    create_project,
    create_task,
    create_user,
    login,
    status_by_key,
    upload_attachment,
)

pytestmark = pytest.mark.e2e


async def test_project_task_collaboration_over_http(e2e_client, api_server):
    owner = await create_user("e2e-owner@example.com")
    member = await create_user("e2e-member@example.com")
    await login(e2e_client, owner.email)

    project = await create_project(e2e_client, key="E2E")
    project_id = UUID(project["id"])
    todo = await status_by_key(e2e_client, project_id, "todo")
    done = await status_by_key(e2e_client, project_id, "done")
    await add_member(e2e_client, project_id, member.id)

    task = await create_task(
        e2e_client,
        project_id,
        title="Việc E2E",
        status_id=UUID(todo["id"]),
        assignee_id=member.id,
    )
    task_id = UUID(task["id"])
    second = await create_task(e2e_client, project_id, title="Việc liên kết")

    async with httpx.AsyncClient(base_url=api_server, timeout=10) as member_client:
        await login(member_client, member.email)
        comment = await create_comment(
            member_client,
            project_id,
            task_id,
            f"@[Owner]({owner.id}) xem giúp",
        )
        assert comment["body"].startswith("@[Owner]")

        checklist = await member_client.post(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists",
            json={"title": "Kiểm tra"},
        )
        assert checklist.status_code == 201, checklist.text
        item = await member_client.post(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists/"
            f"{checklist.json()['id']}/items",
            json={"content": "Mục 1"},
        )
        assert item.status_code == 201, item.text

        link = await member_client.post(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/links",
            json={"target_task_id": second["id"], "kind": "relates"},
        )
        assert link.status_code == 201, link.text

        attachment = await upload_attachment(
            member_client,
            project_id,
            task_id,
            filename="e2e.pdf",
            content=b"%PDF-1.4 e2e",
        )

        changed = await e2e_client.patch(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
            json={"status_id": done["id"]},
        )
        assert changed.status_code == 200, changed.text

        notifications = await member_client.get("/api/v1/notifications")
        assert notifications.status_code == 200
        assert "status_changed" in {item["type"] for item in notifications.json()}

    downloaded = await e2e_client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{attachment['id']}/download"
    )
    assert downloaded.status_code == 200
    assert downloaded.content == b"%PDF-1.4 e2e"

    owner_notifications = await e2e_client.get("/api/v1/notifications")
    assert "mentioned" in {item["type"] for item in owner_notifications.json()}

    filtered = await e2e_client.get(
        f"/api/v1/projects/{project['id']}/tasks",
        params={"status_id": done["id"]},
    )
    assert filtered.status_code == 200
    assert [item["id"] for item in filtered.json()] == [task["id"]]

    archived = await e2e_client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/archive"
    )
    assert archived.status_code == 200
    visible = await e2e_client.get(f"/api/v1/projects/{project['id']}/tasks")
    assert task["id"] not in {item["id"] for item in visible.json()}

    deleted = await e2e_client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}"
    )
    assert deleted.status_code == 204
