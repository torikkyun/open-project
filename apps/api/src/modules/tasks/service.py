"""Nghiệp vụ công việc dùng chung cho REST, MCP và webhook."""

from datetime import UTC, datetime, timedelta
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.settings import settings
from src.modules.labels.models import Label
from src.modules.labels.service import resolve_labels
from src.modules.notifications.service import (
    create_notification,
    ensure_watchers,
    watcher_ids,
)
from src.modules.projects.models import Project, ProjectMember
from src.modules.projects.service import require_project_member, require_project_user
from src.modules.statuses.models import ProjectStatus
from src.modules.statuses.service import first_status, resolve_status
from src.modules.tasks.events import change_payload, record_event
from src.modules.tasks.mentions import mentioned_members
from src.modules.tasks.models import (
    Checklist,
    ChecklistItem,
    Comment,
    Task,
    TaskEvent,
    TaskLink,
)
from src.modules.tasks.schema import (
    ChecklistCreate,
    ChecklistItemCreate,
    ChecklistItemUpdate,
    ChecklistUpdate,
    CommentCreate,
    CommentRead,
    CommentUpdate,
    TaskCreate,
    TaskEventRead,
    TaskFeedItem,
    TaskLinkCreate,
    TaskLinkRead,
    TaskSummary,
    TaskUpdate,
)
from src.modules.users.models import User

SUBTASK_NUMBER_START = 1_000_000_000
MAX_TASK_NUMBER = 2_147_483_647


def ensure_due_within_parent(
    parent_due_at: datetime | None, due_at: datetime | None
) -> None:
    """Công việc con không được có hạn chót vượt quá công việc cha."""
    if parent_due_at is None or due_at is None:
        return
    if due_at > parent_due_at:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Hạn chót của công việc con không được vượt quá công việc cha",
        )


async def get_task(
    session: AsyncSession,
    project_id: UUID,
    task_id: UUID,
    *,
    with_for_update: bool = False,
) -> Task:
    query = select(Task).where(Task.id == task_id, Task.project_id == project_id)
    if with_for_update:
        query = query.with_for_update()
    task = await session.scalar(query.execution_options(populate_existing=True))
    if task is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy công việc")
    return task


async def require_task_member(
    session: AsyncSession, project_id: UUID, task_id: UUID, user: User
) -> Task:
    """Yêu cầu người dùng là thành viên dự án và trả công việc tương ứng."""
    await require_project_member(session, project_id, user)
    return await get_task(session, project_id, task_id)


async def _default_status(session: AsyncSession, project_id: UUID) -> ProjectStatus:
    try:
        return await first_status(session, project_id, "unstarted")
    except HTTPException:
        return await first_status(session, project_id)


async def _validate_parent(
    session: AsyncSession, project_id: UUID, body: TaskCreate
) -> Task | None:
    if body.parent_task_id is None:
        return None
    parent = await get_task(session, project_id, body.parent_task_id)
    if parent.parent_task_id is not None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Subtask không thể có subtask con",
        )
    ensure_due_within_parent(parent.due_at, body.due_at)
    return parent


async def _complete_active_children(
    session: AsyncSession,
    task: Task,
    new_status: ProjectStatus,
    actor_id: UUID,
) -> None:
    """Đưa công việc con đang hoạt động sang trạng thái hoàn thành của cha."""
    children = await session.scalars(
        select(Task).where(
            Task.parent_task_id == task.id,
            Task.archived_at.is_(None),
        )
    )
    for child in children:
        if child.status_id == new_status.id:
            continue
        old_status = child.status_ref
        child.status_id = new_status.id
        child.status_ref = new_status
        event = await record_event(
            session,
            child,
            actor_id,
            "status_changed",
            change_payload(old=old_status.key, new=new_status.key),
        )
        for watcher_id in await watcher_ids(session, child.id):
            await create_notification(
                session,
                user_id=watcher_id,
                task=child,
                actor_id=actor_id,
                kind="status_changed",
                event_id=event.id,
            )


async def create_task(
    session: AsyncSession,
    project_id: UUID,
    user: User,
    body: TaskCreate,
    *,
    github_issue_number: int | None = None,
    github_issue_url: str | None = None,
) -> Task:
    parent = await _validate_parent(session, project_id, body)
    if parent is not None and parent.status_ref.category == "completed":
        status_record = parent.status_ref
    elif body.status_id is not None:
        status_record = await resolve_status(session, project_id, body.status_id)
    else:
        status_record = await _default_status(session, project_id)
    labels = await resolve_labels(session, project_id, body.label_ids)
    if body.assignee_id is not None:
        await require_project_user(session, project_id, body.assignee_id)
    reporter_id = body.reporter_id or user.id
    await require_project_user(session, project_id, reporter_id)

    project = await session.scalar(
        select(Project)
        .where(Project.id == project_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if project is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Dự án không tồn tại")
    if parent is None:
        if project.next_task_number >= SUBTASK_NUMBER_START - 1:
            raise HTTPException(status.HTTP_409_CONFLICT, "Đã hết số công việc gốc")
        project.next_task_number += 1
        task_number = project.next_task_number
    else:
        last_child_number = await session.scalar(
            select(func.max(Task.task_number)).where(
                Task.project_id == project_id, Task.parent_task_id.is_not(None)
            )
        )
        task_number = (
            last_child_number + 1
            if last_child_number is not None
            else SUBTASK_NUMBER_START
        )
        if task_number > MAX_TASK_NUMBER:
            raise HTTPException(status.HTTP_409_CONFLICT, "Đã hết số công việc con")
    last_position = await session.scalar(
        select(func.max(Task.position)).where(Task.project_id == project_id)
    )
    task = Task(
        project_id=project_id,
        parent_task_id=parent.id if parent else None,
        task_number=task_number,
        position=(last_position if last_position is not None else 0) + 1,
        created_by=user.id,
        reporter_id=reporter_id,
        title=body.title,
        description=body.description,
        status_id=status_record.id,
        priority=body.priority,
        start_at=body.start_at,
        due_at=body.due_at,
        assignee_id=body.assignee_id,
        github_issue_number=github_issue_number,
        github_issue_url=github_issue_url,
    )
    session.add(task)
    task.labels = labels
    await session.flush()
    await ensure_watchers(
        session,
        task.id,
        [user.id, reporter_id]
        + ([body.assignee_id] if body.assignee_id is not None else []),
    )
    event = await record_event(session, task, user.id, "created", {"to": task.title})
    if task.assignee_id is not None:
        await create_notification(
            session,
            user_id=task.assignee_id,
            task=task,
            actor_id=user.id,
            kind="assigned",
            event_id=event.id,
        )
    await session.commit()
    return await get_task(session, project_id, task.id)


async def update_task_fields(
    session: AsyncSession,
    project_id: UUID,
    task: Task,
    body: TaskUpdate,
    actor_id: UUID | None = None,
) -> Task:
    changes = body.model_dump(exclude_unset=True)
    actor = actor_id or task.created_by
    if not changes:
        return task
    non_nullable = {
        "title": "Tiêu đề không được là null",
        "status_id": "Trạng thái không được là null",
        "priority": "Mức độ ưu tiên không được là null",
        "reporter_id": "Người báo cáo không được là null",
        "label_ids": "Danh sách nhãn không được là null",
    }
    for field, message in non_nullable.items():
        if field in changes and changes[field] is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, message)
    if "due_at" in changes:
        if task.parent_task_id is not None:
            parent_task = await session.scalar(
                select(Task).where(Task.id == task.parent_task_id)
            )
            ensure_due_within_parent(
                parent_task.due_at if parent_task else None, changes["due_at"]
            )
        children = await session.scalars(
            select(Task).where(Task.parent_task_id == task.id)
        )
        for child in children:
            if (
                changes["due_at"] is not None
                and child.due_at is not None
                and child.due_at > changes["due_at"]
            ):
                raise HTTPException(
                    status.HTTP_422_UNPROCESSABLE_CONTENT,
                    "Hạn chót công việc cha không được nhỏ hơn hạn chót công việc con",
                )
    if changes.get("assignee_id") is not None:
        await require_project_user(session, project_id, changes["assignee_id"])
    if changes.get("reporter_id") is not None:
        await require_project_user(session, project_id, changes["reporter_id"])

    old_status = task.status_ref if "status_id" in changes else None
    new_status = (
        await resolve_status(session, project_id, changes["status_id"])
        if "status_id" in changes
        else None
    )
    old_labels = {label.id: label for label in task.labels}
    new_labels = (
        await resolve_labels(session, project_id, changes["label_ids"])
        if "label_ids" in changes
        else []
    )

    events: list[TaskEvent] = []
    if "title" in changes and changes["title"] != task.title:
        events.append(
            await record_event(
                session,
                task,
                actor,
                "title_changed",
                change_payload(old=task.title, new=changes["title"]),
            )
        )
    if "description" in changes and changes["description"] != task.description:
        events.append(
            await record_event(
                session, task, actor, "description_changed", {"subject": "description"}
            )
        )
    if "status_id" in changes and changes["status_id"] != task.status_id:
        events.append(
            await record_event(
                session,
                task,
                actor,
                "status_changed",
                change_payload(
                    old=old_status.key if old_status else None,
                    new=new_status.key if new_status else None,
                ),
            )
        )
    if "assignee_id" in changes and changes["assignee_id"] != task.assignee_id:
        events.append(
            await record_event(
                session,
                task,
                actor,
                "assignee_changed",
                change_payload(old=task.assignee_id, new=changes["assignee_id"]),
            )
        )
    if "reporter_id" in changes and changes["reporter_id"] != task.reporter_id:
        events.append(
            await record_event(
                session,
                task,
                actor,
                "reporter_changed",
                change_payload(old=task.reporter_id, new=changes["reporter_id"]),
            )
        )
    if "priority" in changes and changes["priority"] != task.priority:
        events.append(
            await record_event(
                session,
                task,
                actor,
                "priority_changed",
                change_payload(old=task.priority, new=changes["priority"]),
            )
        )
    for field in ("start_at", "due_at"):
        if field in changes and changes[field] != getattr(task, field):
            old = getattr(task, field)
            events.append(
                await record_event(
                    session,
                    task,
                    actor,
                    "schedule_changed",
                    change_payload(
                        old=old.isoformat() if old else None,
                        new=(changes[field].isoformat() if changes[field] else None),
                        subject=field,
                    ),
                )
            )

    if "label_ids" in changes:
        new_by_id = {label.id: label for label in new_labels}
        for label_id, label in new_by_id.items():
            if label_id not in old_labels:
                events.append(
                    await record_event(
                        session,
                        task,
                        actor,
                        "labels_changed",
                        change_payload(new="added", subject=label.name),
                    )
                )
        for label_id, label in old_labels.items():
            if label_id not in new_by_id:
                events.append(
                    await record_event(
                        session,
                        task,
                        actor,
                        "labels_changed",
                        change_payload(new="removed", subject=label.name),
                    )
                )

    for field, value in changes.items():
        if field == "label_ids":
            continue
        setattr(task, field, value)
    if new_status is not None:
        task.status_ref = new_status
    if "label_ids" in changes:
        task.labels = new_labels
        await session.flush()

    # Cha chuyển sang hoàn thành thì các việc con đang hoạt động cũng hoàn thành.
    if (
        new_status is not None
        and old_status is not None
        and old_status.id != new_status.id
        and new_status.category == "completed"
    ):
        await _complete_active_children(session, task, new_status, actor)

    await ensure_watchers(
        session,
        task.id,
        [task.created_by, task.reporter_id]
        + ([task.assignee_id] if task.assignee_id is not None else []),
    )

    if "assignee_id" in changes and changes["assignee_id"] is not None:
        assigned_event = next(
            (event for event in events if event.kind == "assignee_changed"), None
        )
        if assigned_event is not None:
            await create_notification(
                session,
                user_id=changes["assignee_id"],
                task=task,
                actor_id=actor,
                kind="assigned",
                event_id=assigned_event.id,
            )
    status_event = next(
        (event for event in events if event.kind == "status_changed"), None
    )
    if status_event is not None:
        for watcher_id in await watcher_ids(session, task.id):
            await create_notification(
                session,
                user_id=watcher_id,
                task=task,
                actor_id=actor,
                kind="status_changed",
                event_id=status_event.id,
            )

    await session.commit()
    return await get_task(session, project_id, task.id)


async def list_tasks(
    session: AsyncSession,
    project_id: UUID,
    *,
    q: str | None = None,
    status_ids: list[UUID] | None = None,
    label_ids: list[UUID] | None = None,
    priorities: list[str] | None = None,
    assignee_ids: list[UUID] | None = None,
    unassigned: bool = False,
    due: str | None = None,
    due_from: datetime | None = None,
    due_to: datetime | None = None,
    include_archived: bool = False,
    parent_task_id: UUID | None = None,
    offset: int = 0,
    limit: int = 50,
) -> list[Task]:
    query = select(Task).where(Task.project_id == project_id)
    if not include_archived:
        query = query.where(Task.archived_at.is_(None))
    if q:
        escaped = (
            q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        )
        pattern = f"%{escaped}%"
        query = query.where(
            or_(
                Task.title.ilike(pattern, escape="\\"),
                Task.description.ilike(pattern, escape="\\"),
            )
        )
    if status_ids:
        query = query.where(Task.status_id.in_(status_ids))
    if label_ids:
        query = query.where(Task.labels.any(Label.id.in_(label_ids)))
    if priorities:
        query = query.where(Task.priority.in_(priorities))
    if assignee_ids or unassigned:
        conditions = []
        if assignee_ids:
            conditions.append(Task.assignee_id.in_(assignee_ids))
        if unassigned:
            conditions.append(Task.assignee_id.is_(None))
        query = query.where(or_(*conditions))
    if due is not None:
        timezone = ZoneInfo(settings.app_timezone)
        now = datetime.now(timezone)
        day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        if due == "overdue":
            query = query.where(Task.due_at < now)
        elif due == "today":
            query = query.where(
                Task.due_at >= day_start, Task.due_at < day_start + timedelta(days=1)
            )
        elif due == "week":
            query = query.where(
                Task.due_at >= day_start, Task.due_at < day_start + timedelta(days=7)
            )
        elif due == "none":
            query = query.where(Task.due_at.is_(None))
    if due_from is not None:
        query = query.where(Task.due_at >= due_from)
    if due_to is not None:
        query = query.where(Task.due_at <= due_to)
    if parent_task_id is not None:
        query = query.where(Task.parent_task_id == parent_task_id)
    result = await session.scalars(
        query.order_by(Task.parent_task_id, Task.position, Task.created_at)
        .offset(offset)
        .limit(limit)
    )
    return list(result)


async def list_my_tasks(
    session: AsyncSession,
    user_id: UUID,
    *,
    status_id: UUID | None = None,
    include_archived: bool = False,
    limit: int = 50,
) -> list[Task]:
    query = (
        select(Task)
        .join(ProjectMember, ProjectMember.project_id == Task.project_id)
        .where(ProjectMember.user_id == user_id, Task.assignee_id == user_id)
    )
    if not include_archived:
        query = query.where(Task.archived_at.is_(None))
    if status_id is not None:
        query = query.where(Task.status_id == status_id)
    result = await session.scalars(
        query.order_by(
            Task.due_at.asc().nulls_last(), Task.position, Task.created_at
        ).limit(limit)
    )
    return list(result)


async def archive_task(
    session: AsyncSession, project_id: UUID, task: Task, actor_id: UUID, archived: bool
) -> Task:
    task.archived_at = datetime.now(UTC) if archived else None
    await record_event(
        session,
        task,
        actor_id,
        "archived" if archived else "unarchived",
        {},
    )
    await session.commit()
    return await get_task(session, project_id, task.id)


async def create_comment(
    session: AsyncSession,
    project_id: UUID,
    task: Task,
    user: User,
    body: CommentCreate,
) -> Comment:
    if body.reply_to_id is not None:
        parent = await session.scalar(
            select(Comment).where(
                Comment.id == body.reply_to_id, Comment.task_id == task.id
            )
        )
        if parent is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND, "Không tìm thấy bình luận được trả lời"
            )
        if parent.reply_to_id is not None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "Chỉ được trả lời bình luận gốc",
            )
    comment = Comment(
        task_id=task.id,
        author_id=user.id,
        body=body.body,
        reply_to_id=body.reply_to_id,
    )
    session.add(comment)
    await session.flush()
    await ensure_watchers(session, task.id, [user.id])
    mentioned = await mentioned_members(session, project_id, body.body)
    for user_id in mentioned:
        await create_notification(
            session,
            user_id=user_id,
            task=task,
            actor_id=user.id,
            kind="mentioned",
            comment_id=comment.id,
        )
    for user_id in await watcher_ids(session, task.id):
        if user_id in mentioned:
            continue
        await create_notification(
            session,
            user_id=user_id,
            task=task,
            actor_id=user.id,
            kind="commented",
            comment_id=comment.id,
        )
    await session.commit()
    await session.refresh(comment)
    return comment


async def update_comment(
    session: AsyncSession, comment: Comment, user: User, body: CommentUpdate
) -> Comment:
    if comment.author_id != user.id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Chỉ tác giả mới được sửa bình luận"
        )
    comment.body = body.body
    comment.edited_at = datetime.now(UTC)
    await session.commit()
    await session.refresh(comment)
    return comment


async def task_feed(session: AsyncSession, task_id: UUID) -> list[TaskFeedItem]:
    comments = list(
        await session.scalars(
            select(Comment)
            .where(Comment.task_id == task_id)
            .order_by(Comment.created_at.desc())
            .limit(200)
        )
    )
    events = list(
        await session.scalars(
            select(TaskEvent)
            .where(TaskEvent.task_id == task_id)
            .order_by(TaskEvent.created_at.desc())
            .limit(200)
        )
    )
    items: list[TaskFeedItem] = []
    for comment in comments:
        items.append(
            TaskFeedItem(
                id=comment.id,
                type="comment",
                task_id=task_id,
                actor=comment.author,
                created_at=comment.created_at,
                comment=CommentRead.model_validate(comment),
            )
        )
    for event in events:
        items.append(
            TaskFeedItem(
                id=event.id,
                type="event",
                task_id=task_id,
                actor=event.actor,
                created_at=event.created_at,
                event=TaskEventRead.model_validate(event),
            )
        )
    items.sort(key=lambda item: (item.created_at, str(item.id)))
    return items[-200:]


def link_read(link: TaskLink, task_id: UUID) -> TaskLinkRead:
    outgoing = link.source_task_id == task_id
    other = link.target_task if outgoing else link.source_task
    return TaskLinkRead(
        id=link.id,
        source_task_id=link.source_task_id,
        target_task_id=link.target_task_id,
        kind=link.kind,
        direction="outgoing" if outgoing else "incoming",
        task=TaskSummary.model_validate(other),
        created_at=link.created_at,
    )


async def list_links(session: AsyncSession, task_id: UUID) -> list[TaskLinkRead]:
    links = list(
        await session.scalars(
            select(TaskLink)
            .where(
                or_(
                    TaskLink.source_task_id == task_id,
                    TaskLink.target_task_id == task_id,
                )
            )
            .order_by(TaskLink.created_at)
        )
    )
    return [link_read(link, task_id) for link in links]


async def create_link(
    session: AsyncSession,
    project_id: UUID,
    task: Task,
    body: TaskLinkCreate,
    actor_id: UUID,
) -> TaskLinkRead:
    target = await get_task(session, project_id, body.target_task_id)
    if target.id == task.id:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Không thể liên kết công việc với chính nó",
        )
    duplicate = await session.scalar(
        select(TaskLink.id).where(
            TaskLink.kind == body.kind,
            or_(
                (TaskLink.source_task_id == task.id)
                & (TaskLink.target_task_id == target.id),
                (TaskLink.source_task_id == target.id)
                & (TaskLink.target_task_id == task.id),
            ),
        )
    )
    if duplicate is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Hai công việc đã có liên kết cùng loại"
        )
    link = TaskLink(
        source_task_id=task.id,
        target_task_id=target.id,
        kind=body.kind,
    )
    session.add(link)
    try:
        await session.flush()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Hai công việc đã có liên kết cùng loại"
        ) from None
    await record_event(
        session,
        task,
        actor_id,
        "link_added",
        {"subject": target.title, "to": body.kind},
    )
    await session.commit()
    link = await session.scalar(select(TaskLink).where(TaskLink.id == link.id))
    if link is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy liên kết")
    return link_read(link, task.id)


async def delete_link(
    session: AsyncSession, task: Task, link_id: UUID, actor_id: UUID
) -> None:
    link = await session.scalar(select(TaskLink).where(TaskLink.id == link_id))
    if link is None or task.id not in (link.source_task_id, link.target_task_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy liên kết")
    other_id = (
        link.target_task_id if link.source_task_id == task.id else link.source_task_id
    )
    other = await session.get(Task, other_id)
    await record_event(
        session,
        task,
        actor_id,
        "link_removed",
        {"subject": other.title if other else None, "from": link.kind},
    )
    await session.delete(link)
    await session.commit()


async def get_checklist(
    session: AsyncSession, task_id: UUID, checklist_id: UUID
) -> Checklist:
    record = await session.scalar(
        select(Checklist).where(
            Checklist.id == checklist_id, Checklist.task_id == task_id
        )
    )
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy checklist")
    return record


async def list_checklists(session: AsyncSession, task_id: UUID) -> list[Checklist]:
    result = await session.scalars(
        select(Checklist)
        .where(Checklist.task_id == task_id)
        .order_by(Checklist.position, Checklist.created_at)
    )
    return list(result)


async def create_checklist(
    session: AsyncSession,
    task: Task,
    body: ChecklistCreate,
    actor_id: UUID,
) -> Checklist:
    current = await session.scalar(
        select(func.max(Checklist.position)).where(Checklist.task_id == task.id)
    )
    record = Checklist(
        task_id=task.id,
        title=body.title,
        position=float(current or 0) + 1.0,
    )
    session.add(record)
    await session.flush()
    await record_event(
        session,
        task,
        actor_id,
        "checklist_added",
        {"subject": body.title},
    )
    await session.commit()
    return await get_checklist(session, task.id, record.id)


async def update_checklist(
    session: AsyncSession, record: Checklist, body: ChecklistUpdate
) -> Checklist:
    record.title = body.title
    await session.commit()
    await session.refresh(record)
    return record


async def delete_checklist(session: AsyncSession, record: Checklist) -> None:
    await session.delete(record)
    await session.commit()


async def create_checklist_item(
    session: AsyncSession,
    checklist: Checklist,
    body: ChecklistItemCreate,
) -> ChecklistItem:
    current = await session.scalar(
        select(func.max(ChecklistItem.position)).where(
            ChecklistItem.checklist_id == checklist.id
        )
    )
    item = ChecklistItem(
        checklist_id=checklist.id,
        content=body.content,
        position=float(current or 0) + 1.0,
    )
    session.add(item)
    await session.commit()
    await session.refresh(item)
    return item


async def update_checklist_item(
    session: AsyncSession,
    task: Task,
    checklist: Checklist,
    item: ChecklistItem,
    body: ChecklistItemUpdate,
    actor_id: UUID,
) -> ChecklistItem:
    changes = body.model_dump(exclude_unset=True)
    if "content" in changes and changes["content"] is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Nội dung không được là null"
        )
    if "done" in changes and changes["done"] != item.done:
        await record_event(
            session,
            task,
            actor_id,
            "checklist_item_done",
            {
                "subject": item.content,
                "to": "done" if changes["done"] else "undone",
            },
        )
    for field, value in changes.items():
        setattr(item, field, value)
    await session.commit()
    await session.refresh(item)
    return item


async def delete_checklist_item(session: AsyncSession, item: ChecklistItem) -> None:
    await session.delete(item)
    await session.commit()
