from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select

from src.modules.tasks.models import (
    Checklist,
    ChecklistItem,
    Comment,
    Task,
    TaskAttachment,
    TaskEvent,
    TaskLink,
)
from tests.helpers import (
    add_member,
    create_comment,
    create_label,
    create_project,
    create_task,
    status_by_key,
    upload_attachment,
)
from tests.support.paths import TEST_MEDIA_ROOT


async def test_create_task_rules_and_membership(auth_client):
    _, client = await auth_client("owner-task-rules@example.com")
    member, _ = await auth_client("member-task-rules@example.com")
    outsider, outsider_client = await auth_client("outsider-task-rules@example.com")
    project = await create_project(client, key="RULE")
    project_id = UUID(project["id"])
    await add_member(client, project_id, member.id)

    first = await create_task(client, project_id, title="Việc 1")
    second = await create_task(client, project_id, title="Việc 2")
    assert first["task_number"] == 1
    assert second["task_number"] == 2
    assert first["status"] == "todo"
    assert first["priority"] == "none"

    now = datetime.now(UTC)
    parent = await create_task(
        client,
        project_id,
        title="Cha",
        due_at=(now + timedelta(days=10)).isoformat(),
    )
    await create_task(
        client,
        project_id,
        title="Con",
        parent_task_id=parent["id"],
        due_at=(now + timedelta(days=5)).isoformat(),
    )
    child = await create_task(
        client,
        project_id,
        title="Con 2",
        parent_task_id=parent["id"],
    )

    grandchild = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Cháu", "parent_task_id": child["id"]},
    )
    assert grandchild.status_code == 422

    due_too_late = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={
            "title": "Con trễ",
            "parent_task_id": parent["id"],
            "due_at": (now + timedelta(days=20)).isoformat(),
        },
    )
    assert due_too_late.status_code == 422

    invalid_assignee = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Sai người", "assignee_id": str(outsider.id)},
    )
    assert invalid_assignee.status_code == 422
    invalid_reporter = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Sai người báo", "reporter_id": str(outsider.id)},
    )
    assert invalid_reporter.status_code == 422

    other_project = await create_project(outsider_client, key="OTHER")
    other_label = await create_label(
        outsider_client, UUID(other_project["id"]), name="ngoài"
    )
    other_status = await status_by_key(
        outsider_client, UUID(other_project["id"]), "todo"
    )

    cross_label = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Sai nhãn", "label_ids": [other_label["id"]]},
    )
    assert cross_label.status_code == 422
    cross_status = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={"title": "Sai trạng thái", "status_id": other_status["id"]},
    )
    assert cross_status.status_code == 422

    blank = await client.post(
        f"/api/v1/projects/{project['id']}/tasks", json={"title": "   "}
    )
    assert blank.status_code == 422


async def test_update_task_records_events_and_notifications(auth_client, db_session):
    _, client = await auth_client("owner-task-events@example.com")
    member, member_client = await auth_client("member-task-events@example.com")
    project = await create_project(client, key="EVT")
    project_id = UUID(project["id"])
    await add_member(client, project_id, member.id)
    todo = await status_by_key(client, project_id, "todo")
    done = await status_by_key(client, project_id, "done")
    label_a = await create_label(client, project_id, name="a")
    label_b = await create_label(client, project_id, name="b")

    task = await create_task(
        client,
        project_id,
        title="Ban đầu",
        status_id=UUID(todo["id"]),
        assignee_id=member.id,
    )

    start_at = datetime.now(UTC) + timedelta(days=1)
    due_at = datetime.now(UTC) + timedelta(days=2)
    updated = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
        json={
            "title": "  Đã đổi  ",
            "description": "Mô tả mới",
            "priority": "high",
            "status_id": done["id"],
            "reporter_id": str(member.id),
            "label_ids": [label_a["id"]],
            "start_at": start_at.isoformat(),
            "due_at": due_at.isoformat(),
        },
    )
    assert updated.status_code == 200, updated.text
    body = updated.json()
    assert body["title"] == "Đã đổi"
    assert body["priority"] == "high"
    assert body["status"] == "done"
    assert body["reporter_id"] == str(member.id)
    assert [item["name"] for item in body["labels"]] == ["a"]

    kinds = {
        event.kind
        for event in (
            await db_session.scalars(
                select(TaskEvent).where(TaskEvent.task_id == UUID(task["id"]))
            )
        ).all()
    }
    assert {
        "created",
        "title_changed",
        "description_changed",
        "priority_changed",
        "status_changed",
        "reporter_changed",
        "schedule_changed",
        "labels_changed",
    } <= kinds

    notifications = await member_client.get("/api/v1/notifications")
    assert notifications.status_code == 200
    assert "status_changed" in {item["type"] for item in notifications.json()}

    replaced = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
        json={"label_ids": [label_b["id"]]},
    )
    assert replaced.status_code == 200, replaced.text
    assert [item["name"] for item in replaced.json()["labels"]] == ["b"]

    for field, value in (
        ("title", None),
        ("status_id", None),
        ("priority", None),
        ("reporter_id", None),
        ("label_ids", None),
    ):
        response = await client.patch(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
            json={field: value},
        )
        assert response.status_code == 422, (field, response.text)


async def test_completing_parent_completes_active_children(auth_client, db_session):
    _, client = await auth_client("owner-task-cascade@example.com")
    project = await create_project(client, key="CASC")
    project_id = UUID(project["id"])
    todo = await status_by_key(client, project_id, "todo")
    done = await status_by_key(client, project_id, "done")

    parent = await create_task(client, project_id, title="Cha")
    first = await create_task(
        client, project_id, title="Con 1", parent_task_id=parent["id"]
    )
    second = await create_task(
        client,
        project_id,
        title="Con 2",
        parent_task_id=parent["id"],
        status_id=UUID(done["id"]),
    )
    archived = await create_task(
        client, project_id, title="Con lưu trữ", parent_task_id=parent["id"]
    )
    assert (
        await client.post(
            f"/api/v1/projects/{project['id']}/tasks/{archived['id']}/archive"
        )
    ).status_code == 200

    completed = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{parent['id']}",
        json={"status_id": done["id"]},
    )
    assert completed.status_code == 200, completed.text

    async def read(task_id: str) -> dict:
        response = await client.get(
            f"/api/v1/projects/{project['id']}/tasks/{task_id}"
        )
        assert response.status_code == 200, response.text
        return response.json()

    assert (await read(first["id"]))["status_id"] == done["id"]
    assert (await read(second["id"]))["status_id"] == done["id"]
    assert (await read(archived["id"]))["status_id"] == todo["id"]
    assert (await read(first["id"]))["status"] == "done"

    child_events = (
        await db_session.scalars(
            select(TaskEvent).where(TaskEvent.task_id == UUID(first["id"]))
        )
    ).all()
    assert "status_changed" in {event.kind for event in child_events}

    reopened = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{parent['id']}",
        json={"status_id": todo["id"]},
    )
    assert reopened.status_code == 200, reopened.text
    assert (await read(first["id"]))["status_id"] == done["id"]

    third = await create_task(
        client, project_id, title="Con 3", parent_task_id=parent["id"]
    )
    assert third["status_id"] == todo["id"]

    await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{parent['id']}",
        json={"status_id": done["id"]},
    )
    inherited = await create_task(
        client, project_id, title="Con 4", parent_task_id=parent["id"]
    )
    assert inherited["status_id"] == done["id"]


async def test_delete_task_cascades_rows_and_files(auth_client, db_session):
    _, client = await auth_client("owner-task-delete@example.com")
    project = await create_project(client, key="DELT")
    project_id = UUID(project["id"])
    task = await create_task(client, project_id, title="Sẽ xóa")
    other = await create_task(client, project_id, title="Liên kết")

    attachment = await upload_attachment(
        client, project_id, UUID(task["id"]), filename="xoa.pdf"
    )
    await create_comment(client, project_id, UUID(task["id"]), "Bình luận")
    checklist = (
        await client.post(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists",
            json={"title": "Checklist"},
        )
    ).json()
    await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists/"
        f"{checklist['id']}/items",
        json={"content": "Mục"},
    )
    await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/links",
        json={"target_task_id": other["id"], "kind": "relates"},
    )

    stored = await db_session.scalar(
        select(TaskAttachment.storage_path).where(
            TaskAttachment.id == UUID(attachment["id"])
        )
    )
    assert stored is not None
    stored_path = TEST_MEDIA_ROOT / stored.removeprefix("/media/")
    assert stored_path.exists()

    deleted = await client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}"
    )
    assert deleted.status_code == 204
    assert not stored_path.exists()

    assert (
        await client.get(f"/api/v1/projects/{project['id']}/tasks/{task['id']}")
    ).status_code == 404
    task_id = UUID(task["id"])
    assert (
        await db_session.scalar(
            select(func.count())
            .select_from(TaskAttachment)
            .where(TaskAttachment.task_id == task_id)
        )
    ) == 0
    assert (
        await db_session.scalar(
            select(func.count()).select_from(Comment).where(Comment.task_id == task_id)
        )
    ) == 0
    assert (
        await db_session.scalar(
            select(func.count())
            .select_from(Checklist)
            .where(Checklist.task_id == task_id)
        )
    ) == 0
    assert (
        await db_session.scalar(
            select(func.count())
            .select_from(ChecklistItem)
            .where(ChecklistItem.checklist_id == UUID(checklist["id"]))
        )
    ) == 0
    assert (
        await db_session.scalar(
            select(func.count())
            .select_from(TaskLink)
            .where(TaskLink.source_task_id == task_id)
        )
    ) == 0
    assert (await db_session.scalar(select(Task.id).where(Task.id == task_id))) is None


async def test_reorder_tasks_validates_full_sibling_set(auth_client):
    _, client = await auth_client("owner-task-reorder@example.com")
    project = await create_project(client, key="ORD2")
    project_id = UUID(project["id"])
    tasks = [
        await create_task(client, project_id, title=f"Task {index}")
        for index in range(3)
    ]
    ordered = [tasks[2]["id"], tasks[0]["id"], tasks[1]["id"]]

    reordered = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/reorder",
        json={"parent_task_id": None, "task_ids": ordered},
    )
    assert reordered.status_code == 204
    listed = await client.get(f"/api/v1/projects/{project['id']}/tasks")
    assert [item["id"] for item in listed.json()] == ordered

    missing = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/reorder",
        json={"parent_task_id": None, "task_ids": ordered[:2]},
    )
    assert missing.status_code == 422

    duplicate = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/reorder",
        json={"parent_task_id": None, "task_ids": [ordered[0], ordered[0]]},
    )
    assert duplicate.status_code == 422

    _, outsider_client = await auth_client("owner-task-reorder-other@example.com")
    other_project = await create_project(outsider_client, key="ORD3")
    foreign = await create_task(
        outsider_client, UUID(other_project["id"]), title="Ngoài dự án"
    )
    mixed = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/reorder",
        json={
            "parent_task_id": None,
            "task_ids": [ordered[1], ordered[2], foreign["id"]],
        },
    )
    assert mixed.status_code == 422
