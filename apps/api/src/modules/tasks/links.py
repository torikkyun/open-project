from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_current_user
from src.modules.tasks.schema import TaskLinkCreate, TaskLinkRead
from src.modules.tasks.service import (
    create_link,
    delete_link,
    list_links,
    require_task_member,
)
from src.modules.users.models import User

router = APIRouter(tags=["task-links"])


@router.get(
    "/projects/{project_id}/tasks/{task_id}/links",
    response_model=list[TaskLinkRead],
)
async def list_task_links(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[TaskLinkRead]:
    await require_task_member(session, project_id, task_id, user)
    return await list_links(session, task_id)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/links",
    response_model=TaskLinkRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_task_link(
    project_id: UUID,
    task_id: UUID,
    body: TaskLinkCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> TaskLinkRead:
    task = await require_task_member(session, project_id, task_id, user)
    return await create_link(session, project_id, task, body, user.id)


@router.delete(
    "/projects/{project_id}/tasks/{task_id}/links/{link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_task_link(
    project_id: UUID,
    task_id: UUID,
    link_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    task = await require_task_member(session, project_id, task_id, user)
    await delete_link(session, task, link_id, user.id)
