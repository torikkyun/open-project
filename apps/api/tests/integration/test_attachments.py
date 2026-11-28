from uuid import UUID, uuid4

from src.modules.tasks import router as tasks_router
from tests.helpers import (
    add_member,
    create_comment,
    create_project,
    create_task,
    upload_attachment,
)


async def test_attachment_round_trip(auth_client):
    _, client = await auth_client("owner-attach@example.com")
    project = await create_project(client, key="ATT")
    project_id = UUID(project["id"])
    task = await create_task(client, project_id, title="Có tệp")

    uploaded = await upload_attachment(
        client,
        project_id,
        UUID(task["id"]),
        filename="bao-cao.pdf",
        content=b"%PDF-1.4 attachment",
    )
    assert uploaded["original_name"] == "bao-cao.pdf"
    assert uploaded["content_type"] == "application/pdf"
    assert uploaded["size_bytes"] == len(b"%PDF-1.4 attachment")

    listed = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments"
    )
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [uploaded["id"]]

    downloaded = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{uploaded['id']}/download"
    )
    assert downloaded.status_code == 200
    assert downloaded.content == b"%PDF-1.4 attachment"

    deleted = await client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{uploaded['id']}"
    )
    assert deleted.status_code == 204
    assert (
        await client.get(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
            f"{uploaded['id']}/download"
        )
    ).status_code == 404


async def test_attachment_validation(auth_client, monkeypatch):
    _, client = await auth_client("owner-attach-validation@example.com")
    project = await create_project(client, key="ATV")
    project_id = UUID(project["id"])
    task = await create_task(client, project_id, title="Kiểm tra tệp")
    task_id = UUID(task["id"])

    unsupported = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
        files={"file": ("a.exe", b"x", "application/x-msdownload")},
    )
    assert unsupported.status_code == 415

    monkeypatch.setattr(tasks_router, "MAX_ATTACHMENT_SIZE", 4)
    oversized = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
        files={"file": ("a.pdf", b"12345", "application/pdf")},
    )
    assert oversized.status_code == 413

    missing_comment = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
        files={"file": ("a.pdf", b"123", "application/pdf")},
        data={"comment_id": str(uuid4())},
    )
    assert missing_comment.status_code == 404

    comment = await create_comment(client, project_id, task_id, "Có tệp")
    with_comment = await upload_attachment(
        client,
        project_id,
        task_id,
        filename="theo-binh-luan.pdf",
        content=b"123",
        comment_id=UUID(comment["id"]),
    )
    assert with_comment["comment_id"] == comment["id"]


async def test_attachment_permissions(auth_client):
    _, client = await auth_client("owner-attach-perm@example.com")
    member, member_client = await auth_client("member-attach-perm@example.com")
    other_member, other_member_client = await auth_client(
        "other-member-attach-perm@example.com"
    )
    _, outsider_client = await auth_client("outsider-attach-perm@example.com")
    admin, admin_client = await auth_client(
        "admin-attach-perm@example.com", role="admin"
    )

    project = await create_project(client, key="ATP")
    project_id = UUID(project["id"])
    for user_id in (member.id, other_member.id, admin.id):
        await add_member(client, project_id, user_id)
    task = await create_task(client, project_id, title="Phân quyền tệp")
    task_id = UUID(task["id"])

    uploaded = await upload_attachment(
        member_client, project_id, task_id, filename="member.pdf"
    )
    attachment_id = uploaded["id"]

    assert (
        await client.get(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
            f"{attachment_id}/download"
        )
    ).status_code == 200
    assert (
        await other_member_client.get(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
            f"{attachment_id}/download"
        )
    ).status_code == 200
    assert (
        await outsider_client.get(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
            f"{attachment_id}/download"
        )
    ).status_code == 404
    assert (
        await outsider_client.post(
            f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments",
            files={"file": ("a.pdf", b"%PDF", "application/pdf")},
        )
    ).status_code == 404

    forbidden_delete = await other_member_client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{attachment_id}"
    )
    assert forbidden_delete.status_code == 403

    admin_delete = await admin_client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{attachment_id}"
    )
    assert admin_delete.status_code == 204

    second = await upload_attachment(
        member_client, project_id, task_id, filename="second.pdf"
    )
    uploader_delete = await member_client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/attachments/"
        f"{second['id']}"
    )
    assert uploader_delete.status_code == 204
