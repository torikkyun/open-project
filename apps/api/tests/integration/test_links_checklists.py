from uuid import UUID

from tests.helpers import create_project, create_task, status_by_key


async def test_links_inverse_duplicate_self_and_delete(auth_client):
    _, client = await auth_client("owner-link@example.com")
    project = await create_project(client, key="LINK")
    project_id = UUID(project["id"])
    todo = await status_by_key(client, project_id, "todo")
    first = await create_task(
        client, project_id, title="Task A", status_id=UUID(todo["id"])
    )
    second = await create_task(
        client, project_id, title="Task B", status_id=UUID(todo["id"])
    )

    created = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{first['id']}/links",
        json={"target_task_id": second["id"], "kind": "blocks"},
    )
    assert created.status_code == 201, created.text
    link = created.json()
    assert link["direction"] == "outgoing"
    assert link["task"]["id"] == second["id"]
    assert link["task"]["status"] == "todo"

    incoming = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{second['id']}/links"
    )
    assert incoming.status_code == 200, incoming.text
    assert incoming.json()[0]["direction"] == "incoming"
    assert incoming.json()[0]["task"]["id"] == first["id"]

    duplicate = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{second['id']}/links",
        json={"target_task_id": first["id"], "kind": "blocks"},
    )
    assert duplicate.status_code == 409

    self_link = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{first['id']}/links",
        json={"target_task_id": first["id"], "kind": "relates"},
    )
    assert self_link.status_code == 422

    deleted = await client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{second['id']}/links/{link['id']}"
    )
    assert deleted.status_code == 204, deleted.text
    assert (
        await client.get(f"/api/v1/projects/{project['id']}/tasks/{first['id']}/links")
    ).json() == []


async def test_checklists_and_feed(auth_client):
    _, client = await auth_client("owner-checklist@example.com")
    project = await create_project(client, key="CHK")
    project_id = UUID(project["id"])
    todo = await status_by_key(client, project_id, "todo")
    task = await create_task(
        client, project_id, title="Task checklist", status_id=UUID(todo["id"])
    )

    created = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists",
        json={"title": "Kiểm tra phát hành"},
    )
    assert created.status_code == 201, created.text
    checklist = created.json()
    assert checklist["items"] == []

    item = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists/"
        f"{checklist['id']}/items",
        json={"content": "Chạy test"},
    )
    assert item.status_code == 201, item.text
    item_data = item.json()
    assert item_data["done"] is False

    checked = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists/"
        f"{checklist['id']}/items/{item_data['id']}",
        json={"done": True},
    )
    assert checked.status_code == 200, checked.text
    assert checked.json()["done"] is True

    listed = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists"
    )
    assert listed.status_code == 200, listed.text
    assert listed.json()[0]["items"][0]["done"] is True

    feed = await client.get(f"/api/v1/projects/{project['id']}/tasks/{task['id']}/feed")
    assert feed.status_code == 200, feed.text
    kinds = [
        record["event"]["kind"] for record in feed.json() if record["event"] is not None
    ]
    assert "checklist_added" in kinds
    assert "checklist_item_done" in kinds

    deleted = await client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists/"
        f"{checklist['id']}"
    )
    assert deleted.status_code == 204, deleted.text
    assert (
        await client.get(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/checklists"
        )
    ).json() == []
