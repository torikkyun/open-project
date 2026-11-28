from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.notifications.models import Notification
from src.modules.tasks.models import Task, TaskWatcher


async def ensure_watchers(
    session: AsyncSession, task_id: UUID, user_ids: list[UUID]
) -> None:
    if not user_ids:
        return
    existing = set(
        await session.scalars(
            select(TaskWatcher.user_id).where(
                TaskWatcher.task_id == task_id,
                TaskWatcher.user_id.in_(list(dict.fromkeys(user_ids))),
            )
        )
    )
    for user_id in dict.fromkeys(user_ids):
        if user_id not in existing:
            session.add(TaskWatcher(task_id=task_id, user_id=user_id))
    await session.flush()


async def watcher_ids(session: AsyncSession, task_id: UUID) -> set[UUID]:
    return set(
        await session.scalars(
            select(TaskWatcher.user_id).where(
                TaskWatcher.task_id == task_id,
                TaskWatcher.subscribed.is_(True),
            )
        )
    )


async def list_watchers(session: AsyncSession, task_id: UUID) -> list[TaskWatcher]:
    result = await session.scalars(
        select(TaskWatcher)
        .where(TaskWatcher.task_id == task_id)
        .order_by(TaskWatcher.created_at)
    )
    return list(result)


async def set_watch(
    session: AsyncSession, task_id: UUID, user_id: UUID, subscribed: bool
) -> TaskWatcher:
    record = await session.scalar(
        select(TaskWatcher).where(
            TaskWatcher.task_id == task_id, TaskWatcher.user_id == user_id
        )
    )
    if record is None:
        record = TaskWatcher(task_id=task_id, user_id=user_id, subscribed=subscribed)
        session.add(record)
    else:
        record.subscribed = subscribed
    await session.commit()
    await session.refresh(record)
    return record


async def notification_exists(
    session: AsyncSession,
    user_id: UUID,
    *,
    event_id: UUID | None,
    comment_id: UUID | None,
    kind: str,
) -> bool:
    query = select(Notification.id).where(
        Notification.user_id == user_id, Notification.type == kind
    )
    if event_id is not None:
        query = query.where(Notification.event_id == event_id)
    elif comment_id is not None:
        query = query.where(Notification.comment_id == comment_id)
    else:
        return False
    return bool(await session.scalar(query))


async def create_notification(
    session: AsyncSession,
    *,
    user_id: UUID,
    task: Task,
    actor_id: UUID,
    kind: str,
    event_id: UUID | None = None,
    comment_id: UUID | None = None,
) -> Notification | None:
    if user_id == actor_id:
        return None
    if event_id is None and comment_id is None:
        raise ValueError("Notification cần event_id hoặc comment_id")
    if await notification_exists(
        session,
        user_id,
        event_id=event_id,
        comment_id=comment_id,
        kind=kind,
    ):
        return None
    record = Notification(
        user_id=user_id,
        project_id=task.project_id,
        task_id=task.id,
        comment_id=comment_id,
        event_id=event_id,
        type=kind,
        actor_id=actor_id,
    )
    session.add(record)
    await session.flush()
    return record


async def mark_read(
    session: AsyncSession, user_id: UUID, notification_id: UUID
) -> None:
    record = await session.scalar(
        select(Notification).where(
            Notification.id == notification_id, Notification.user_id == user_id
        )
    )
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy thông báo")
    if record.read_at is None:
        record.read_at = datetime.now(UTC)
        await session.commit()


async def mark_all_read(session: AsyncSession, user_id: UUID) -> None:
    records = await session.scalars(
        select(Notification).where(
            Notification.user_id == user_id, Notification.read_at.is_(None)
        )
    )
    now = datetime.now(UTC)
    for record in records:
        record.read_at = now
    await session.commit()


async def unread_count(session: AsyncSession, user_id: UUID) -> int:
    return int(
        await session.scalar(
            select(func.count(Notification.id)).where(
                Notification.user_id == user_id, Notification.read_at.is_(None)
            )
        )
        or 0
    )
