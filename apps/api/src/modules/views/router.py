from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_current_user
from src.modules.projects.service import require_project_member
from src.modules.users.models import User
from src.modules.views.models import ProjectView
from src.modules.views.schema import (
    ProjectViewCreate,
    ProjectViewRead,
    ProjectViewUpdate,
)
from src.modules.views.service import (
    create_view,
    delete_view,
    get_view,
    list_views,
    update_view,
)

router = APIRouter(tags=["views"])


@router.get("/projects/{project_id}/views", response_model=list[ProjectViewRead])
async def list_project_views(
    project_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[ProjectView]:
    await require_project_member(session, project_id, user)
    return await list_views(session, project_id, user.id)


@router.post(
    "/projects/{project_id}/views",
    response_model=ProjectViewRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_project_view(
    project_id: UUID,
    body: ProjectViewCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProjectView:
    await require_project_member(session, project_id, user)
    return await create_view(session, project_id, user.id, body)


@router.patch("/projects/{project_id}/views/{view_id}", response_model=ProjectViewRead)
async def update_project_view(
    project_id: UUID,
    view_id: UUID,
    body: ProjectViewUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ProjectView:
    project = await require_project_member(session, project_id, user)
    record = await get_view(session, project_id, view_id)
    return await update_view(
        session, record, body, user.id, project.owner_id == user.id
    )


@router.delete(
    "/projects/{project_id}/views/{view_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_project_view(
    project_id: UUID,
    view_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    project = await require_project_member(session, project_id, user)
    record = await get_view(session, project_id, view_id)
    await delete_view(session, record, user.id, project.owner_id == user.id)
