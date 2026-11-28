from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import UUID

from tests.helpers import add_member, create_project, create_task, status_by_key

TEST_MEDIA_ROOT = Path(__file__).resolve().parents[1] / ".test-media"


async def test_unauthenticated_and_non_member(auth_client, client):
    unauthorized = await client.get("/api/v1/projects")
    assert unauthorized.status_code == 401

    _, owner_client = await auth_client("owner-access@example.com")
    _, other_client = await auth_client("other-access@example.com")
    project = await create_project(owner_client, key="ACCESS")

    hidden = await other_client.get(f"/api/v1/projects/{project['id']}")
    assert hidden.status_code == 404


async def test_attachments_round_trip(auth_client):
    _, client = await auth_client("owner-file@example.com")
    project = await create_project(client, key="FILE")
    task = await create_task(client, UUID(project["id"]), title="Có tệp")

    upload = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
        files={"file": ("bao-cao.pdf", b"%PDF-1.4 test", "application/pdf")},
    )
    assert upload.status_code == 201, upload.text
    attachment = upload.json()
    assert attachment["original_name"] == "bao-cao.pdf"

    listed = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments"
    )
    assert [item["id"] for item in listed.json()] == [attachment["id"]]

    download = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{attachment['id']}/download"
    )
    assert download.status_code == 200
    assert download.content == b"%PDF-1.4 test"

    rejected = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
        files={"file": ("a.exe", b"x", "application/x-msdownload")},
    )
    assert rejected.status_code == 415

    deleted = await client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{attachment['id']}"
    )
    assert deleted.status_code == 204


async def test_attachments_are_not_served_statically(auth_client):
    _, client = await auth_client("owner-static@example.com")
    project = await create_project(client, key="STATIC")
    task = await create_task(client, UUID(project["id"]), title="Tệp riêng")
    attachment_directory = TEST_MEDIA_ROOT / "attachments"
    before = set(attachment_directory.glob("*"))

    upload = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
        files={"file": ("rieng-tu.pdf", b"%PDF-1.4 private", "application/pdf")},
    )
    assert upload.status_code == 201, upload.text

    new_files = set(attachment_directory.glob("*")) - before
    assert len(new_files) == 1
    static_file = await client.get(f"/media/attachments/{new_files.pop().name}")
    assert static_file.status_code == 404

    avatar = await client.patch(
        "/api/v1/users/me",
        files={"avatar": ("me.png", b"\x89PNG\r\n\x1a\n", "image/png")},
    )
    assert avatar.status_code == 200, avatar.text
    served_avatar = await client.get(avatar.json()["avatar_url"])
    assert served_avatar.status_code == 200


async def test_removed_member_stops_receiving_task_notifications(auth_client):
    _, client = await auth_client("owner-watch@example.com")
    member, member_client = await auth_client("member-watch@example.com")
    project = await create_project(client, key="WATCH")
    project_id = UUID(project["id"])
    await add_member(client, project_id, member.id)
    todo = await status_by_key(client, project_id, "todo")
    done = await status_by_key(client, project_id, "done")
    task = await create_task(
        client, project_id, title="Theo dõi", status_id=UUID(todo["id"])
    )

    comment = await member_client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments",
        json={"body": "Tôi theo dõi việc này"},
    )
    assert comment.status_code == 201, comment.text

    removed = await client.delete(
        f"/api/v1/projects/{project['id']}/members/{member.id}"
    )
    assert removed.status_code == 204, removed.text

    updated = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
        json={"status_id": done["id"]},
    )
    assert updated.status_code == 200, updated.text

    notifications = await member_client.get("/api/v1/notifications")
    assert notifications.status_code == 200, notifications.text
    assert [
        item for item in notifications.json() if item["task_id"] == task["id"]
    ] == []


async def test_subtask_due_and_parent_shortening(auth_client):
    _, client = await auth_client("owner-due@example.com")
    project = await create_project(client, key="DUE")
    project_id = UUID(project["id"])
    todo = await status_by_key(client, project_id, "todo")
    base = datetime(2026, 1, 1, tzinfo=UTC)
    parent = await create_task(
        client,
        project_id,
        title="Cha",
        status_id=UUID(todo["id"]),
        due_at=(base + timedelta(days=10)).isoformat(),
    )

    invalid = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={
            "title": "Con sai hạn",
            "status_id": todo["id"],
            "parent_task_id": parent["id"],
            "due_at": (base + timedelta(days=20)).isoformat(),
        },
    )
    assert invalid.status_code == 422

    child = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={
            "title": "Con",
            "status_id": todo["id"],
            "parent_task_id": parent["id"],
            "due_at": (base + timedelta(days=5)).isoformat(),
        },
    )
    assert child.status_code == 201, child.text

    shortened = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{parent['id']}",
        json={"due_at": (base + timedelta(days=2)).isoformat()},
    )
    assert shortened.status_code == 422


async def test_task_reorder(auth_client):
    _, client = await auth_client("owner-reorder@example.com")
    project = await create_project(client, key="ORD")
    project_id = UUID(project["id"])
    tasks = [
        await create_task(client, project_id, title=f"Task {index}")
        for index in range(3)
    ]
    reordered_ids = [tasks[2]["id"], tasks[0]["id"], tasks[1]["id"]]
    response = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/reorder",
        json={"parent_task_id": None, "task_ids": reordered_ids},
    )
    assert response.status_code == 204, response.text

    listed = await client.get(f"/api/v1/projects/{project['id']}/tasks")
    assert [item["id"] for item in listed.json()] == reordered_ids

    archived = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{reordered_ids[0]}/archive"
    )
    assert archived.status_code == 200, archived.text
    visible = [
        item["id"]
        for item in (await client.get(f"/api/v1/projects/{project['id']}/tasks")).json()
    ]
    assert archived.json()["id"] not in visible
    response = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/reorder",
        json={"parent_task_id": None, "task_ids": visible},
    )
    assert response.status_code == 204, response.text
