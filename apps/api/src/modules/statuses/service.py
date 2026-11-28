"""Trạng thái công việc theo từng dự án."""

import re
import unicodedata
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.notifications.service import create_notification, watcher_ids
from src.modules.statuses.models import ProjectStatus
from src.modules.statuses.schema import (
    ProjectStatusCreate,
    ProjectStatusUpdate,
)
from src.modules.tasks.events import change_payload, record_event
from src.modules.tasks.models import Task

DEFAULT_STATUSES = (
    ("todo", "Cần làm", "unstarted", "#6b7280"),
    ("in_progress", "Đang làm", "started", "#3b82f6"),
    ("review", "Chờ review", "started", "#f59e0b"),
    ("done", "Hoàn thành", "completed", "#22c55e"),
)


def slugify(value: str) -> str:
    """Đổi tên tiếng Việt thành key ASCII, ổn định và dễ dùng cho MCP."""
    normalized = unicodedata.normalize("NFD", value)
    ascii_value = "".join(
        char for char in normalized if unicodedata.category(char) != "Mn"
    )
    slug = re.sub(r"[^a-z0-9]+", "_", ascii_value.lower()).strip("_")
    return (slug or "status")[:40]


async def seed_default_statuses(session: AsyncSession, project_id: UUID) -> None:
    for position, (key, name, category, color) in enumerate(DEFAULT_STATUSES):
        session.add(
            ProjectStatus(
                project_id=project_id,
                key=key,
                name=name,
                category=category,
                color=color,
                position=float(position),
            )
        )
    await session.flush()


async def get_status(
    session: AsyncSession, project_id: UUID, status_id: UUID
) -> ProjectStatus:
    record = await session.scalar(
        select(ProjectStatus).where(
            ProjectStatus.id == status_id,
            ProjectStatus.project_id == project_id,
        )
    )
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy trạng thái")
    return record


async def resolve_status(
    session: AsyncSession, project_id: UUID, status_id: UUID
) -> ProjectStatus:
    record = await session.scalar(
        select(ProjectStatus).where(
            ProjectStatus.id == status_id,
            ProjectStatus.project_id == project_id,
        )
    )
    if record is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Trạng thái không thuộc dự án",
        )
    return record


async def first_status(
    session: AsyncSession, project_id: UUID, category: str | None = None
) -> ProjectStatus:
    query = select(ProjectStatus).where(ProjectStatus.project_id == project_id)
    if category is not None:
        query = query.where(ProjectStatus.category == category)
    record = await session.scalar(
        query.order_by(ProjectStatus.position, ProjectStatus.created_at).limit(1)
    )
    if record is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Dự án chưa có trạng thái phù hợp",
        )
    return record


async def ensure_name_available(
    session: AsyncSession,
    project_id: UUID,
    name: str,
    *,
    exclude_id: UUID | None = None,
) -> None:
    query = select(ProjectStatus.id).where(
        ProjectStatus.project_id == project_id,
        func.lower(ProjectStatus.name) == name.lower(),
    )
    if exclude_id is not None:
        query = query.where(ProjectStatus.id != exclude_id)
    if await session.scalar(query):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Tên trạng thái đã tồn tại trong dự án"
        )


async def next_position(session: AsyncSession, project_id: UUID) -> float:
    current = await session.scalar(
        select(func.max(ProjectStatus.position)).where(
            ProjectStatus.project_id == project_id
        )
    )
    return float(current or 0) + 1.0


async def create_status(
    session: AsyncSession, project_id: UUID, body: ProjectStatusCreate
) -> ProjectStatus:
    await ensure_name_available(session, project_id, body.name)
    key = await unique_key(session, project_id, slugify(body.name))
    record = ProjectStatus(
        project_id=project_id,
        key=key,
        name=body.name,
        category=body.category,
        color=body.color,
        position=await next_position(session, project_id),
    )
    session.add(record)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Tên trạng thái đã tồn tại trong dự án"
        ) from error
    await session.refresh(record)
    return record


async def unique_key(session: AsyncSession, project_id: UUID, base: str) -> str:
    key = base
    suffix = 2
    while await session.scalar(
        select(ProjectStatus.id).where(
            ProjectStatus.project_id == project_id,
            ProjectStatus.key == key,
        )
    ):
        ending = str(suffix)
        key = f"{base[: 40 - len(ending) - 1]}_{ending}"
        suffix += 1
    return key


async def other_status_count(
    session: AsyncSession,
    project_id: UUID,
    category: str,
    exclude_id: UUID,
) -> int:
    return int(
        await session.scalar(
            select(func.count(ProjectStatus.id)).where(
                ProjectStatus.project_id == project_id,
                ProjectStatus.category == category,
                ProjectStatus.id != exclude_id,
            )
        )
        or 0
    )


async def update_status(
    session: AsyncSession,
    project_id: UUID,
    record: ProjectStatus,
    body: ProjectStatusUpdate,
) -> ProjectStatus:
    changes = body.model_dump(exclude_unset=True)
    if changes.get("name") is not None:
        await ensure_name_available(
            session, project_id, changes["name"], exclude_id=record.id
        )
    if changes.get("category") is not None and changes["category"] != record.category:
        if (
            await other_status_count(session, project_id, record.category, record.id)
            == 0
        ):
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "Không thể bỏ nhóm trạng thái cuối cùng",
            )
    for field, value in changes.items():
        setattr(record, field, value)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Tên trạng thái đã tồn tại trong dự án"
        ) from error
    await session.refresh(record)
    return record


async def delete_status(
    session: AsyncSession,
    project_id: UUID,
    record: ProjectStatus,
    move_to_status_id: UUID | None,
    actor_id: UUID,
) -> None:
    statuses = list(
        await session.scalars(
            select(ProjectStatus)
            .where(ProjectStatus.project_id == project_id)
            .with_for_update()
        )
    )
    if len(statuses) <= 1:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Không thể xóa trạng thái duy nhất của dự án",
        )
    tasks = list(
        await session.scalars(
            select(Task).where(Task.status_id == record.id).with_for_update()
        )
    )
    if tasks and move_to_status_id is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Cần chọn trạng thái đích trước khi xóa trạng thái đang có công việc",
        )
    if move_to_status_id is not None:
        if move_to_status_id == record.id:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "Trạng thái đích phải khác trạng thái bị xóa",
            )
        target = await get_status(session, project_id, move_to_status_id)
        for task in tasks:
            task.status_ref = target
            event = await record_event(
                session,
                task,
                actor_id,
                "status_changed",
                change_payload(old=record.key, new=target.key),
            )
            for watcher_id in await watcher_ids(session, task.id):
                await create_notification(
                    session,
                    user_id=watcher_id,
                    task=task,
                    actor_id=actor_id,
                    kind="status_changed",
                    event_id=event.id,
                )
    if await other_status_count(session, project_id, record.category, record.id) == 0:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Không thể xóa nhóm trạng thái cuối cùng",
        )
    await session.delete(record)
    await session.commit()


async def reorder_statuses(
    session: AsyncSession, project_id: UUID, ordered_ids: list[UUID]
) -> None:
    statuses = list(
        await session.scalars(
            select(ProjectStatus)
            .where(ProjectStatus.project_id == project_id)
            .with_for_update()
        )
    )
    if {record.id for record in statuses} != set(ordered_ids):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Danh sách phải chứa toàn bộ trạng thái của dự án",
        )
    by_id = {record.id: record for record in statuses}
    for position, status_id in enumerate(ordered_ids):
        by_id[status_id].position = float(position)
    await session.commit()
