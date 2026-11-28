from uuid import UUID

from tests.helpers import (
    create_project,
    create_task,
    list_statuses,
    status_by_key,
)


async def test_smoke_project_task_status(auth_client):
    user, client = await auth_client("owner@example.com", full_name="Owner")
    project = await create_project(client)
    statuses = await list_statuses(client, project["id"])
    assert [record["key"] for record in statuses] == [
        "todo",
        "in_progress",
        "review",
        "done",
    ]
    todo = await status_by_key(client, project["id"], "todo")
    done = await status_by_key(client, project["id"], "done")

    task = await create_task(
        client, UUID(project["id"]), title="Việc đầu tiên", status_id=UUID(todo["id"])
    )
    assert task["status"] == "todo"
    assert task["labels"] == []
    assert task["archived_at"] is None

    response = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
        json={"status_id": done["id"]},
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "done"

    mine = await client.get("/api/v1/tasks/mine")
    assert mine.status_code == 200, mine.text
    assert mine.json() == []
