from uuid import UUID

from tests.helpers import (
    add_member,
    create_project,
    create_task,
    status_by_key,
)


async def test_label_crud_assign_filter_and_delete(auth_client):
    owner, client = await auth_client("owner-label@example.com")
    member, member_client = await auth_client("member-label@example.com")
    project = await create_project(client, key="LBL")
    await add_member(client, UUID(project["id"]), member.id)

    created = await member_client.post(
        f"/api/v1/projects/{project['id']}/labels",
        json={"name": "bug", "color": "#ef4444"},
    )
    assert created.status_code == 201, created.text
    label = created.json()

    duplicate = await client.post(
        f"/api/v1/projects/{project['id']}/labels",
        json={"name": "BUG"},
    )
    assert duplicate.status_code == 409

    todo = await status_by_key(client, UUID(project["id"]), "todo")
    task = await create_task(
        client,
        UUID(project["id"]),
        title="Task có nhãn",
        status_id=UUID(todo["id"]),
        label_ids=[label["id"]],
    )
    assert [item["name"] for item in task["labels"]] == ["bug"]

    filtered = await client.get(
        f"/api/v1/projects/{project['id']}/tasks",
        params={"label_id": label["id"]},
    )
    assert filtered.status_code == 200, filtered.text
    assert [item["id"] for item in filtered.json()] == [task["id"]]

    updated = await client.patch(
        f"/api/v1/projects/{project['id']}/labels/{label['id']}",
        json={"name": "defect", "color": "#123456"},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["name"] == "defect"

    other = await client.post(
        f"/api/v1/projects/{project['id']}/labels", json={"name": "feature"}
    )
    assert other.status_code == 201
    other_id = other.json()["id"]

    replaced = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
        json={"label_ids": [other_id]},
    )
    assert replaced.status_code == 200, replaced.text
    assert [item["name"] for item in replaced.json()["labels"]] == ["feature"]

    deleted = await client.delete(f"/api/v1/projects/{project['id']}/labels/{other_id}")
    assert deleted.status_code == 204, deleted.text
    task_response = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}"
    )
    assert task_response.json()["labels"] == []
