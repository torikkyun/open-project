from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.views.models import ProjectView
from src.modules.views.schema import ProjectViewCreate, ProjectViewUpdate


async def get_view(
    session: AsyncSession, project_id: UUID, view_id: UUID
) -> ProjectView:
    record = await session.scalar(
        select(ProjectView).where(
            ProjectView.id == view_id, ProjectView.project_id == project_id
        )
    )
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy view")
    return record


def can_manage(record: ProjectView, user_id: UUID, is_owner: bool) -> bool:
    if record.is_private:
        return record.created_by == user_id
    return record.created_by == user_id or is_owner


async def list_views(
    session: AsyncSession, project_id: UUID, user_id: UUID
) -> list[ProjectView]:
    result = await session.scalars(
        select(ProjectView)
        .where(
            ProjectView.project_id == project_id,
            or_(
                ProjectView.is_private.is_(False),
                ProjectView.created_by == user_id,
            ),
        )
        .order_by(ProjectView.position, ProjectView.created_at)
    )
    return list(result)


async def create_view(
    session: AsyncSession, project_id: UUID, user_id: UUID, body: ProjectViewCreate
) -> ProjectView:
    position = body.position
    if position is None:
        current = await session.scalar(
            select(func.max(ProjectView.position)).where(
                ProjectView.project_id == project_id
            )
        )
        position = float(current or 0) + 1.0
    record = ProjectView(
        project_id=project_id,
        created_by=user_id,
        name=body.name,
        view_type=body.view_type,
        filters=body.filters.model_dump(mode="json"),
        is_private=body.is_private,
        position=position,
    )
    session.add(record)
    await session.commit()
    await session.refresh(record)
    return record


async def update_view(
    session: AsyncSession,
    record: ProjectView,
    body: ProjectViewUpdate,
    user_id: UUID,
    is_owner: bool,
) -> ProjectView:
    if not can_manage(record, user_id, is_owner):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Chỉ người tạo hoặc chủ sở hữu dự án mới được sửa view",
        )
    changes = body.model_dump(exclude_unset=True)
    if body.filters is not None:
        changes["filters"] = body.filters.model_dump(mode="json")
    for field, value in changes.items():
        setattr(record, field, value)
    await session.commit()
    await session.refresh(record)
    return record


async def delete_view(
    session: AsyncSession, record: ProjectView, user_id: UUID, is_owner: bool
) -> None:
    if not can_manage(record, user_id, is_owner):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Chỉ người tạo hoặc chủ sở hữu dự án mới được xóa view",
        )
    await session.delete(record)
    await session.commit()
