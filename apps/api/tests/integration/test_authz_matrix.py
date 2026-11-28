from uuid import UUID

from httpx import ASGITransport, AsyncClient

from src.main import app
from tests.helpers import (
    add_member,
    create_project,
    create_task,
    status_by_key,
)


async def test_project_authorization_matrix(auth_client):
    owner, client = await auth_client("owner-authz@example.com")
    member, member_client = await auth_client("member-authz@example.com")
    _, outsider_client = await auth_client("outsider-authz@example.com")
    project = await create_project(client, key="AUTH")
    project_id = project["id"]
    project_uuid = UUID(project_id)
    await add_member(client, project_uuid, member.id)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as anonymous:
        assert (await anonymous.get("/api/v1/projects")).status_code == 401
        assert (
            await anonymous.get(f"/api/v1/projects/{project_id}")
        ).status_code == 401
        assert (
            await anonymous.get(f"/api/v1/projects/{project_id}/tasks")
        ).status_code == 401

    assert (
        await outsider_client.get(f"/api/v1/projects/{project_id}")
    ).status_code == 404
    assert (
        await outsider_client.get(f"/api/v1/projects/{project_id}/tasks")
    ).status_code == 404
    assert (
        await outsider_client.post(
            f"/api/v1/projects/{project_id}/tasks", json={"title": "Ngoài"}
        )
    ).status_code == 404

    todo = await status_by_key(client, project_id, "todo")
    owned_status = await client.post(
        f"/api/v1/projects/{project_id}/statuses",
        json={"name": "Riêng chủ", "category": "started"},
    )
    assert owned_status.status_code == 201
    owned_status_id = owned_status.json()["id"]

    owner_only = [
        (
            "post",
            f"/api/v1/projects/{project_id}/statuses",
            {"name": "Khác", "category": "started"},
        ),
        (
            "post",
            f"/api/v1/projects/{project_id}/statuses/reorder",
            {"ordered_ids": [owned_status_id]},
        ),
        (
            "patch",
            f"/api/v1/projects/{project_id}/statuses/{owned_status_id}",
            {"name": "Đổi tên"},
        ),
        (
            "delete",
            f"/api/v1/projects/{project_id}/statuses/{owned_status_id}",
            None,
        ),
        (
            "post",
            f"/api/v1/projects/{project_id}/members",
            {"user_id": str(owner.id)},
        ),
        (
            "delete",
            f"/api/v1/projects/{project_id}/members/{owner.id}",
            None,
        ),
        ("delete", f"/api/v1/projects/{project_id}", None),
    ]
    for method, path, payload in owner_only:
        kwargs = {"json": payload} if payload is not None else {}
        response = await getattr(member_client, method)(path, **kwargs)
        assert response.status_code == 403, (method, path, response.text)

    github = await member_client.patch(
        f"/api/v1/projects/{project_id}",
        json={"github_repo": "owner/repo", "github_webhook_secret": "s" * 32},
    )
    assert github.status_code == 403

    allowed_task = await create_task(
        client,
        project_uuid,
        title="Việc thành viên được làm",
        status_id=UUID(todo["id"]),
    )
    assert (
        await member_client.patch(
            f"/api/v1/projects/{project_id}/tasks/{allowed_task['id']}",
            json={"title": "Đã sửa"},
        )
    ).status_code == 200
    assert (
        await member_client.post(
            f"/api/v1/projects/{project_id}/labels", json={"name": "nhãn"}
        )
    ).status_code == 201
    assert (
        await member_client.post(
            f"/api/v1/projects/{project_id}/views", json={"name": "view"}
        )
    ).status_code == 201

    assert (await member_client.get("/api/v1/users")).status_code == 403
    assert (
        await member_client.post(
            "/api/v1/users",
            json={"email": "blocked-authz@example.com", "full_name": "Blocked"},
        )
    ).status_code == 403
    assert (
        await member_client.patch(
            f"/api/v1/users/admin/{owner.id}", json={"role": "employee"}
        )
    ).status_code == 403

    admin, admin_client = await auth_client("admin-authz@example.com", role="admin")
    assert (await admin_client.get("/api/v1/users")).status_code == 200
    assert (
        await admin_client.patch(
            f"/api/v1/users/admin/{admin.id}", json={"role": "employee"}
        )
    ).status_code == 409
