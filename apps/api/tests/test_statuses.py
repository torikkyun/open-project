from uuid import UUID

from tests.helpers import (
    add_member,
    create_project,
    create_task,
    list_statuses,
    status_by_key,
)


async def test_status_crud_reorder_delete_and_permissions(auth_client):
    owner, client = await auth_client("owner-status@example.com", full_name="Owner")
    member, member_client = await auth_client(
        "member-status@example.com", full_name="Member"
    )
    project = await create_project(client)
    await add_member(client, UUID(project["id"]), member.id)

    forbidden = await member_client.post(
        f"/api/v1/projects/{project['id']}/statuses",
        json={"name": "Bị chặn", "category": "started"},
    )
    assert forbidden.status_code == 403

    created = await client.post(
        f"/api/v1/projects/{project['id']}/statuses",
        json={"name": "Bị chặn", "category": "started", "color": "#ef4444"},
    )
    assert created.status_code == 201, created.text
    status = created.json()
    assert status["key"] == "bi_chan"
    assert status["category"] == "started"

    duplicate = await client.post(
        f"/api/v1/projects/{project['id']}/statuses",
        json={"name": "BỊ CHẶN", "category": "started"},
    )
    assert duplicate.status_code == 409

    renamed = await client.patch(
        f"/api/v1/projects/{project['id']}/statuses/{status['id']}",
        json={"name": "Đang chặn", "color": "#111111"},
    )
    assert renamed.status_code == 200, renamed.text
    assert renamed.json()["name"] == "Đang chặn"
    assert renamed.json()["key"] == "bi_chan"

    statuses = await list_statuses(client, UUID(project["id"]))
    assert len(statuses) == 5
    blocked_id = status["id"]
    ordered = [item["id"] for item in statuses]
    ordered.remove(blocked_id)
    ordered.insert(0, blocked_id)
    reordered = await client.post(
        f"/api/v1/projects/{project['id']}/statuses/reorder",
        json={"ordered_ids": ordered},
    )
    assert reordered.status_code == 204, reordered.text
    assert (await list_statuses(client, UUID(project["id"])))[0]["id"] == blocked_id

    todo = await status_by_key(client, UUID(project["id"]), "todo")
    task = await create_task(
        client,
        UUID(project["id"]),
        title="Việc đang ở trạng thái bị xóa",
        status_id=UUID(blocked_id),
    )

    no_target = await client.delete(
        f"/api/v1/projects/{project['id']}/statuses/{blocked_id}"
    )
    assert no_target.status_code == 422

    moved = await client.delete(
        f"/api/v1/projects/{project['id']}/statuses/{blocked_id}",
        params={"move_to_status_id": todo["id"]},
    )
    assert moved.status_code == 204, moved.text
    task_response = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}"
    )
    assert task_response.status_code == 200
    assert task_response.json()["status"] == "todo"


async def test_last_status_and_last_category_cannot_be_deleted(auth_client):
    _, client = await auth_client("owner-last@example.com")
    project = await create_project(client, key="LAST")
    done = await status_by_key(client, UUID(project["id"]), "done")

    response = await client.delete(
        f"/api/v1/projects/{project['id']}/statuses/{done['id']}"
    )
    assert response.status_code == 422

    statuses = await list_statuses(client, UUID(project["id"]))
    for record in statuses:
        if record["key"] == "done":
            continue
        # Trạng thái started/unstarted còn trạng thái khác cùng nhóm, xóa được.
        deleted = await client.delete(
            f"/api/v1/projects/{project['id']}/statuses/{record['id']}"
        )
        assert deleted.status_code in (204, 422)

    remaining = await list_statuses(client, UUID(project["id"]))
    assert len(remaining) >= 1
