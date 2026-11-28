from datetime import UTC, datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from src.infra.settings import settings
from tests.helpers import (
    add_member,
    create_project,
    create_task,
    status_by_key,
)


async def test_task_filters_archive_and_my_tasks(auth_client):
    owner, client = await auth_client("owner-tasks@example.com")
    member, member_client = await auth_client("member-tasks@example.com")
    project = await create_project(client, key="TASK")
    project_id = UUID(project["id"])
    await add_member(client, project_id, member.id)

    todo = await status_by_key(client, project_id, "todo")
    done = await status_by_key(client, project_id, "done")
    label = (
        await client.post(
            f"/api/v1/projects/{project['id']}/labels",
            json={"name": "bug"},
        )
    ).json()

    now = datetime.now(UTC)
    overdue = await create_task(
        client,
        project_id,
        title="Lỗi đăng nhập",
        status_id=UUID(todo["id"]),
        priority="high",
        assignee_id=member.id,
        due_at=(now - timedelta(days=2)).isoformat(),
        label_ids=[label["id"]],
    )
    future = await create_task(
        client,
        project_id,
        title="Việc tương lai",
        status_id=UUID(todo["id"]),
        priority="low",
        due_at=(now + timedelta(days=2)).isoformat(),
    )
    no_due = await create_task(
        client, project_id, title="Không hạn", status_id=UUID(done["id"])
    )

    async def ids(params=None):
        response = await client.get(
            f"/api/v1/projects/{project['id']}/tasks", params=params or {}
        )
        assert response.status_code == 200, response.text
        return {item["id"] for item in response.json()}

    assert await ids({"q": "đăng nhập"}) == {overdue["id"]}
    assert await ids({"q": "%"}) == set()
    assert await ids({"status_id": todo["id"]}) == {
        overdue["id"],
        future["id"],
    }
    assert await ids({"priority": "low"}) == {future["id"]}
    assert await ids({"assignee_id": member.id}) == {overdue["id"]}
    assert await ids({"unassigned": True}) == {future["id"], no_due["id"]}
    assert await ids({"due": "overdue"}) == {overdue["id"]}
    assert await ids({"due": "none"}) == {no_due["id"]}
    assert await ids({"label_id": label["id"]}) == {overdue["id"]}

    invalid_due = await client.get(
        f"/api/v1/projects/{project['id']}/tasks", params={"due": "khong_hop_le"}
    )
    assert invalid_due.status_code == 422

    member_mine = await member_client.get("/api/v1/tasks/mine")
    assert member_mine.status_code == 200, member_mine.text
    assert [item["id"] for item in member_mine.json()] == [overdue["id"]]
    assert member_mine.json()[0]["project"]["project_key"] == "TASK"

    archived = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{overdue['id']}/archive"
    )
    assert archived.status_code == 200, archived.text
    assert archived.json()["archived_at"] is not None
    assert archived.json()["id"] not in await ids()
    assert archived.json()["id"] in await ids({"include_archived": True})

    restored = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{overdue['id']}/unarchive"
    )
    assert restored.status_code == 200, restored.text
    assert restored.json()["archived_at"] is None
    assert overdue["id"] in await ids()


async def test_task_create_defaults_and_invalid_status(auth_client):
    _, client = await auth_client("owner-default@example.com")
    project = await create_project(client, key="DEF")
    project_id = UUID(project["id"])

    task = await create_task(client, project_id, title="Mặc định")
    assert task["status"] == "todo"
    assert task["priority"] == "none"

    missing = await client.post(
        f"/api/v1/projects/{project['id']}/tasks",
        json={
            "title": "Sai trạng thái",
            "status_id": "00000000-0000-0000-0000-000000000000",
        },
    )
    assert missing.status_code == 422


async def test_due_windows_pagination_and_parent_filter(auth_client):
    _, client = await auth_client("owner-filter-edges@example.com")
    project = await create_project(client, key="EDGE")
    project_id = UUID(project["id"])
    todo = await status_by_key(client, project_id, "todo")

    timezone = ZoneInfo(settings.app_timezone)
    now = datetime.now(timezone)
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    today_task = await create_task(
        client,
        project_id,
        title="Hôm nay",
        status_id=UUID(todo["id"]),
        due_at=(day_start + timedelta(hours=12)).isoformat(),
    )
    week_task = await create_task(
        client,
        project_id,
        title="Trong tuần",
        status_id=UUID(todo["id"]),
        due_at=(day_start + timedelta(days=3, hours=12)).isoformat(),
    )
    later = await create_task(
        client,
        project_id,
        title="Tuần sau",
        status_id=UUID(todo["id"]),
        due_at=(day_start + timedelta(days=10)).isoformat(),
    )
    parent = await create_task(client, project_id, title="Cha")
    child = await create_task(
        client, project_id, title="Con", parent_task_id=parent["id"]
    )

    async def ids(params: dict) -> set[str]:
        response = await client.get(
            f"/api/v1/projects/{project['id']}/tasks", params=params
        )
        assert response.status_code == 200, response.text
        return {item["id"] for item in response.json()}

    assert await ids({"due": "today"}) == {today_task["id"]}
    assert await ids({"due": "week"}) == {today_task["id"], week_task["id"]}
    assert await ids({"due_from": (day_start + timedelta(days=2)).isoformat()}) == {
        week_task["id"],
        later["id"],
    }
    assert await ids({"due_to": (day_start + timedelta(days=4)).isoformat()}) == {
        today_task["id"],
        week_task["id"],
    }
    assert await ids({"parent_task_id": parent["id"]}) == {child["id"]}

    full = await client.get(
        f"/api/v1/projects/{project['id']}/tasks", params={"limit": 100}
    )
    full_ids = [item["id"] for item in full.json()]
    paged = await client.get(
        f"/api/v1/projects/{project['id']}/tasks",
        params={"limit": 2, "offset": 1},
    )
    assert paged.status_code == 200
    assert [item["id"] for item in paged.json()] == full_ids[1:3]

    for params in ({"limit": 0}, {"limit": 101}, {"offset": -1}):
        invalid = await client.get(
            f"/api/v1/projects/{project['id']}/tasks", params=params
        )
        assert invalid.status_code == 422, params
