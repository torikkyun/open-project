from uuid import UUID, uuid4

from sqlalchemy import select

from src.modules.projects.models import Project
from src.modules.tasks.models import Task, TaskWatcher
from src.modules.users.models import User
from tests.helpers import (
    add_member,
    create_comment,
    create_project,
    create_task,
    create_user,
    status_by_key,
)


async def test_project_create_update_and_delete(auth_client):
    owner, client = await auth_client("owner-project@example.com")
    member, member_client = await auth_client("member-project@example.com")
    _, other_client = await auth_client("other-project@example.com")

    project = await create_project(client, key="abc", name="Dự án")
    project_id = UUID(project["id"])
    assert project["project_key"] == "ABC"

    duplicate = await client.post(
        "/api/v1/projects",
        json={"name": "Trùng", "project_key": "Abc", "description": None},
    )
    assert duplicate.status_code == 409

    invalid_key = await client.post(
        "/api/v1/projects",
        json={"name": "Sai", "project_key": "1A", "description": None},
    )
    assert invalid_key.status_code == 422

    blank_name = await client.post(
        "/api/v1/projects",
        json={"name": "   ", "project_key": "BLANK", "description": None},
    )
    assert blank_name.status_code == 422

    assert project["id"] in {
        item["id"] for item in (await client.get("/api/v1/projects")).json()
    }
    assert project["id"] not in {
        item["id"] for item in (await other_client.get("/api/v1/projects")).json()
    }

    await add_member(client, project_id, member.id)
    assert (
        await member_client.get(f"/api/v1/projects/{project_id}")
    ).status_code == 200
    assert (await other_client.get(f"/api/v1/projects/{project_id}")).status_code == 404

    member_edit = await member_client.patch(
        f"/api/v1/projects/{project_id}", json={"name": "Tên mới"}
    )
    assert member_edit.status_code == 200, member_edit.text
    assert member_edit.json()["name"] == "Tên mới"

    member_github = await member_client.patch(
        f"/api/v1/projects/{project_id}",
        json={"github_repo": "owner/repo", "github_webhook_secret": "s" * 32},
    )
    assert member_github.status_code == 403

    owner_github = await client.patch(
        f"/api/v1/projects/{project_id}",
        json={"github_repo": "owner/repo", "github_webhook_secret": "s" * 32},
    )
    assert owner_github.status_code == 200, owner_github.text
    assert owner_github.json()["github_webhook_enabled"] is True

    second = await create_project(client, key="SEC")
    duplicate_repo = await client.patch(
        f"/api/v1/projects/{second['id']}",
        json={"github_repo": "owner/repo"},
    )
    assert duplicate_repo.status_code == 409

    member_delete = await member_client.delete(f"/api/v1/projects/{project_id}")
    assert member_delete.status_code == 403
    owner_delete = await client.delete(f"/api/v1/projects/{project_id}")
    assert owner_delete.status_code == 204
    assert (await client.get(f"/api/v1/projects/{project_id}")).status_code == 404


async def test_members_candidates_and_removal_cleanup(auth_client, db_session):
    owner, client = await auth_client("owner-members@example.com")
    member, member_client = await auth_client("member-members@example.com")
    outsider, _ = await auth_client("outsider-members@example.com")
    inactive = await create_user("inactive-members@example.com")
    project = await create_project(client, key="MEM")
    project_id = UUID(project["id"])

    assert (
        await member_client.get(f"/api/v1/projects/{project_id}/members/candidates")
    ).status_code == 404
    candidates = await client.get(f"/api/v1/projects/{project_id}/members/candidates")
    assert candidates.status_code == 200
    candidate_ids = {item["id"] for item in candidates.json()}
    assert str(member.id) in candidate_ids
    assert str(outsider.id) in candidate_ids
    assert str(owner.id) not in candidate_ids

    await add_member(client, project_id, member.id)
    assert (
        await member_client.get(f"/api/v1/projects/{project_id}/members/candidates")
    ).status_code == 403
    duplicate = await client.post(
        f"/api/v1/projects/{project_id}/members",
        json={"user_id": str(member.id)},
    )
    assert duplicate.status_code == 409

    missing = await client.post(
        f"/api/v1/projects/{project_id}/members",
        json={"user_id": str(uuid4())},
    )
    assert missing.status_code == 404

    stored_inactive = await db_session.get(User, inactive.id)
    stored_inactive.is_active = False
    await db_session.commit()
    inactive_add = await client.post(
        f"/api/v1/projects/{project_id}/members",
        json={"user_id": str(inactive.id)},
    )
    assert inactive_add.status_code == 404

    listed = await member_client.get(f"/api/v1/projects/{project_id}/members")
    assert listed.status_code == 200
    assert {item["id"] for item in listed.json()} == {str(owner.id), str(member.id)}

    remove_owner = await client.delete(
        f"/api/v1/projects/{project_id}/members/{owner.id}"
    )
    assert remove_owner.status_code == 422

    todo = await status_by_key(client, project_id, "todo")
    task = await create_task(
        client,
        project_id,
        title="Việc giao cho member",
        status_id=UUID(todo["id"]),
        assignee_id=member.id,
    )
    await create_comment(member_client, project_id, UUID(task["id"]), "Theo dõi")

    removed = await client.delete(f"/api/v1/projects/{project_id}/members/{member.id}")
    assert removed.status_code == 204

    refreshed = await client.get(f"/api/v1/projects/{project_id}/tasks/{task['id']}")
    assert refreshed.status_code == 200
    assert refreshed.json()["assignee_id"] is None

    watchers = await client.get(
        f"/api/v1/projects/{project_id}/tasks/{task['id']}/watchers"
    )
    assert str(member.id) not in {item["user"]["id"] for item in watchers.json()}
    remaining = (
        await db_session.scalars(
            select(TaskWatcher).where(TaskWatcher.user_id == member.id)
        )
    ).all()
    assert remaining == []

    assert (
        await member_client.get(f"/api/v1/projects/{project_id}")
    ).status_code == 404


async def test_delete_project_cascades_tasks(auth_client, db_session):
    _, client = await auth_client("owner-project-delete@example.com")
    project = await create_project(client, key="DEL")
    project_id = UUID(project["id"])
    task = await create_task(client, project_id, title="Sẽ bị xóa")

    deleted = await client.delete(f"/api/v1/projects/{project_id}")
    assert deleted.status_code == 204

    assert (await client.get(f"/api/v1/projects/{project_id}")).status_code == 404
    assert (
        await client.get(f"/api/v1/projects/{project_id}/tasks/{task['id']}")
    ).status_code == 404
    assert (
        await db_session.scalar(select(Task.id).where(Task.id == UUID(task["id"])))
    ) is None
    assert (
        await db_session.scalar(select(Project.id).where(Project.id == project_id))
    ) is None
