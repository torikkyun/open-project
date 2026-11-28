from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_current_user
from src.modules.tasks.models import Checklist, ChecklistItem
from src.modules.tasks.schema import (
    ChecklistCreate,
    ChecklistItemCreate,
    ChecklistItemRead,
    ChecklistItemUpdate,
    ChecklistRead,
    ChecklistUpdate,
)
from src.modules.tasks.service import (
    create_checklist,
    create_checklist_item,
    delete_checklist,
    delete_checklist_item,
    get_checklist,
    list_checklists,
    require_task_member,
    update_checklist,
    update_checklist_item,
)
from src.modules.users.models import User

router = APIRouter(tags=["task-checklists"])


@router.get(
    "/projects/{project_id}/tasks/{task_id}/checklists",
    response_model=list[ChecklistRead],
)
async def list_task_checklists(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Checklist]:
    await require_task_member(session, project_id, task_id, user)
    return await list_checklists(session, task_id)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/checklists",
    response_model=ChecklistRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_task_checklist(
    project_id: UUID,
    task_id: UUID,
    body: ChecklistCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Checklist:
    task = await require_task_member(session, project_id, task_id, user)
    return await create_checklist(session, task, body, user.id)


@router.patch(
    "/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}",
    response_model=ChecklistRead,
)
async def update_task_checklist(
    project_id: UUID,
    task_id: UUID,
    checklist_id: UUID,
    body: ChecklistUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Checklist:
    await require_task_member(session, project_id, task_id, user)
    record = await get_checklist(session, task_id, checklist_id)
    return await update_checklist(session, record, body)


@router.delete(
    "/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_task_checklist(
    project_id: UUID,
    task_id: UUID,
    checklist_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_task_member(session, project_id, task_id, user)
    record = await get_checklist(session, task_id, checklist_id)
    await delete_checklist(session, record)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}/items",
    response_model=ChecklistItemRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_task_checklist_item(
    project_id: UUID,
    task_id: UUID,
    checklist_id: UUID,
    body: ChecklistItemCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ChecklistItem:
    await require_task_member(session, project_id, task_id, user)
    checklist = await get_checklist(session, task_id, checklist_id)
    return await create_checklist_item(session, checklist, body)


@router.patch(
    "/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}/items/{item_id}",
    response_model=ChecklistItemRead,
)
async def update_task_checklist_item(
    project_id: UUID,
    task_id: UUID,
    checklist_id: UUID,
    item_id: UUID,
    body: ChecklistItemUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> ChecklistItem:
    task = await require_task_member(session, project_id, task_id, user)
    checklist = await get_checklist(session, task_id, checklist_id)
    item = await session.scalar(
        select(ChecklistItem).where(
            ChecklistItem.id == item_id,
            ChecklistItem.checklist_id == checklist.id,
        )
    )
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy mục checklist")
    return await update_checklist_item(session, task, checklist, item, body, user.id)


@router.delete(
    "/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_task_checklist_item(
    project_id: UUID,
    task_id: UUID,
    checklist_id: UUID,
    item_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_task_member(session, project_id, task_id, user)
    checklist = await get_checklist(session, task_id, checklist_id)
    item = await session.scalar(
        select(ChecklistItem).where(
            ChecklistItem.id == item_id,
            ChecklistItem.checklist_id == checklist.id,
        )
    )
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy mục checklist")
    await delete_checklist_item(session, item)
