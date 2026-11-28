from uuid import UUID

from tests.helpers import (
    add_member,
    create_project,
    create_task,
    status_by_key,
)


async def notification_types(client, **params) -> list[dict]:
    response = await client.get("/api/v1/notifications", params=params)
    assert response.status_code == 200, response.text
    return response.json()


async def test_comments_mentions_watchers_and_notifications(auth_client):
    owner, client = await auth_client("owner-comment@example.com", full_name="Owner")
    member, member_client = await auth_client(
        "member-comment@example.com", full_name="Member"
    )
    project = await create_project(client, key="NOTI")
    project_id = UUID(project["id"])
    await add_member(client, project_id, member.id)
    todo = await status_by_key(client, project_id, "todo")
    done = await status_by_key(client, project_id, "done")

    task = await create_task(
        client,
        project_id,
        title="Task thông báo",
        status_id=UUID(todo["id"]),
        assignee_id=member.id,
    )

    assigned = await notification_types(member_client)
    assert [item["type"] for item in assigned] == ["assigned"]
    assert assigned[0]["actor"]["id"] == str(owner.id)
    assert assigned[0]["task"]["id"] == task["id"]

    mentioned = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments",
        json={
            "body": f"Nhờ @[Member]({member.id}) kiểm tra",
        },
    )
    assert mentioned.status_code == 201, mentioned.text
    comment = mentioned.json()
    assert comment["reply_to_id"] is None

    types = [item["type"] for item in await notification_types(member_client)]
    assert types.count("mentioned") == 1
    # Người được mention không nhận thêm thông báo commented.
    assert "commented" not in types

    member_comment = await member_client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments",
        json={"body": "Đã kiểm tra"},
    )
    assert member_comment.status_code == 201, member_comment.text

    owner_notifications = await notification_types(client)
    assert [item["type"] for item in owner_notifications] == ["commented"]

    reply = await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments",
        json={"body": "Cảm ơn", "reply_to_id": comment["id"]},
    )
    assert reply.status_code == 201, reply.text

    nested = await member_client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments",
        json={"body": "Reply lồng", "reply_to_id": reply.json()["id"]},
    )
    assert nested.status_code == 422

    status_change = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}",
        json={"status_id": done["id"]},
    )
    assert status_change.status_code == 200, status_change.text

    member_types = [item["type"] for item in await notification_types(member_client)]
    assert "status_changed" in member_types

    unread = await member_client.get("/api/v1/notifications/unread-count")
    assert unread.status_code == 200
    assert unread.json()["count"] >= 3

    first_notification = (await notification_types(member_client))[0]
    marked = await member_client.post(
        f"/api/v1/notifications/{first_notification['id']}/read"
    )
    assert marked.status_code == 204, marked.text
    after = await member_client.get("/api/v1/notifications/unread-count")
    assert after.json()["count"] == unread.json()["count"] - 1

    read_all = await member_client.post("/api/v1/notifications/read-all")
    assert read_all.status_code == 204
    assert (await member_client.get("/api/v1/notifications/unread-count")).json()[
        "count"
    ] == 0

    watchers = await client.get(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/watchers"
    )
    assert watchers.status_code == 200, watchers.text
    assert {record["user"]["id"] for record in watchers.json()} == {
        str(owner.id),
        str(member.id),
    }

    unsubscribed = await member_client.put(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/watchers/me",
        json={"subscribed": False},
    )
    assert unsubscribed.status_code == 200, unsubscribed.text
    assert unsubscribed.json()["subscribed"] is False

    before = len(await notification_types(member_client))
    await client.post(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments",
        json={"body": "Bình luận sau khi tắt theo dõi"},
    )
    assert len(await notification_types(member_client)) == before

    feed = await client.get(f"/api/v1/projects/{project['id']}/tasks/{task['id']}/feed")
    assert feed.status_code == 200, feed.text
    assert len(feed.json()) >= 4
    assert feed.json()[0]["created_at"] <= feed.json()[-1]["created_at"]

    forbidden = await member_client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments/{comment['id']}",
        json={"body": "Sửa trộm"},
    )
    assert forbidden.status_code == 403

    edited = await client.patch(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments/{comment['id']}",
        json={"body": "Nội dung đã sửa"},
    )
    assert edited.status_code == 200, edited.text
    assert edited.json()["edited_at"] is not None

    forbidden_delete = await client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments/"
        f"{member_comment.json()['id']}"
    )
    assert forbidden_delete.status_code == 403

    deleted = await member_client.delete(
        f"/api/v1/projects/{project['id']}/tasks/{task['id']}/comments/"
        f"{member_comment.json()['id']}"
    )
    assert deleted.status_code == 204, deleted.text
