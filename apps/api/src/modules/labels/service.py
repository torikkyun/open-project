from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.labels.models import Label
from src.modules.labels.schema import LabelCreate, LabelUpdate


async def get_label(session: AsyncSession, project_id: UUID, label_id: UUID) -> Label:
    record = await session.scalar(
        select(Label).where(Label.id == label_id, Label.project_id == project_id)
    )
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy nhãn")
    return record


async def ensure_name_available(
    session: AsyncSession,
    project_id: UUID,
    name: str,
    *,
    exclude_id: UUID | None = None,
) -> None:
    query = select(Label.id).where(
        Label.project_id == project_id,
        func.lower(Label.name) == name.lower(),
    )
    if exclude_id is not None:
        query = query.where(Label.id != exclude_id)
    if await session.scalar(query):
        raise HTTPException(status.HTTP_409_CONFLICT, "Tên nhãn đã tồn tại trong dự án")


async def create_label(
    session: AsyncSession, project_id: UUID, body: LabelCreate
) -> Label:
    await ensure_name_available(session, project_id, body.name)
    record = Label(project_id=project_id, name=body.name, color=body.color)
    session.add(record)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Tên nhãn đã tồn tại trong dự án"
        ) from error
    await session.refresh(record)
    return record


async def update_label(
    session: AsyncSession, project_id: UUID, record: Label, body: LabelUpdate
) -> Label:
    changes = body.model_dump(exclude_unset=True)
    if changes.get("name") is not None:
        await ensure_name_available(
            session, project_id, changes["name"], exclude_id=record.id
        )
    for field, value in changes.items():
        setattr(record, field, value)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Tên nhãn đã tồn tại trong dự án"
        ) from error
    await session.refresh(record)
    return record


async def delete_label(session: AsyncSession, record: Label) -> None:
    await session.delete(record)
    await session.commit()


async def resolve_labels(
    session: AsyncSession, project_id: UUID, label_ids: list[UUID]
) -> list[Label]:
    unique_ids = list(dict.fromkeys(label_ids))
    if not unique_ids:
        return []
    labels = list(
        await session.scalars(
            select(Label).where(
                Label.project_id == project_id, Label.id.in_(unique_ids)
            )
        )
    )
    if len(labels) != len(unique_ids):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Nhãn phải thuộc cùng dự án với công việc",
        )
    return labels
