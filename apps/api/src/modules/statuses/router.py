from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_current_user
from src.modules.projects.service import require_project_member, require_project_owner
from src.modules.statuses.models import ProjectStatus
from src.modules.statuses.schema import (
    ProjectStatusCreate,
    ProjectStatusRead,
    ProjectStatusReorder,
    ProjectStatusUpdate,
)
from src.modules.statuses.service import (
    create_status,
    delete_status,
    get_status,
    reorder_statuses,
    update_status,
)
from src.modules.users.models import User

router = APIRouter(tags=["statuses"])


@router.get("/projects/{project_id}/statuses", response_model=list[ProjectStatusRead])
async def list_statuses(
    project_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[ProjectStatus]:
    await require_project_member(session, project_id, user)
    result = await session.scalars(
        select(ProjectStatus)
        .where(ProjectStatus.project_id == project_id)
        .order_by(ProjectStatus.position, ProjectStatus.created_at)
    )
    return list(result)


@router.post(
    "/projects/{project_id}/statuses",
    response_model=ProjectStatusRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_project_status(
    project_id: UUID,
    body: ProjectStatusCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProjectStatus:
    await require_project_owner(session, project_id, user)
    return await create_status(session, project_id, body)


@router.post(
    "/projects/{project_id}/statuses/reorder",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def reorder_project_statuses(
    project_id: UUID,
    body: ProjectStatusReorder,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_project_owner(session, project_id, user)
    await reorder_statuses(session, project_id, body.ordered_ids)


@router.patch(
    "/projects/{project_id}/statuses/{status_id}",
    response_model=ProjectStatusRead,
)
async def update_project_status(
    project_id: UUID,
    status_id: UUID,
    body: ProjectStatusUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProjectStatus:
    await require_project_owner(session, project_id, user)
    record = await get_status(session, project_id, status_id)
    return await update_status(session, project_id, record, body)


@router.delete(
    "/projects/{project_id}/statuses/{status_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_project_status(
    project_id: UUID,
    status_id: UUID,
    move_to_status_id: UUID | None = Query(default=None),
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_project_owner(session, project_id, user)
    record = await get_status(session, project_id, status_id)
    await delete_status(session, project_id, record, move_to_status_id, user.id)
