from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.tasks.models import Task, TaskEvent


async def record_event(
    session: AsyncSession,
    task: Task,
    actor_id: UUID,
    kind: str,
    payload: dict | None = None,
) -> TaskEvent:
    event = TaskEvent(
        task_id=task.id,
        actor_id=actor_id,
        kind=kind,
        payload=payload or {},
    )
    session.add(event)
    await session.flush()
    return event


def change_payload(
    *, old: object = None, new: object = None, subject: str | None = None
) -> dict:
    return {
        "from": None if old is None else str(old),
        "to": None if new is None else str(new),
        "subject": subject,
    }
