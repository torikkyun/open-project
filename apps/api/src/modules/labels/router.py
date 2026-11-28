from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_current_user
from src.modules.labels.models import Label
from src.modules.labels.schema import LabelCreate, LabelRead, LabelUpdate
from src.modules.labels.service import (
    create_label,
    delete_label,
    get_label,
    update_label,
)
from src.modules.projects.service import require_project_member
from src.modules.users.models import User

router = APIRouter(tags=["labels"])


@router.get("/projects/{project_id}/labels", response_model=list[LabelRead])
async def list_labels(
    project_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Label]:
    await require_project_member(session, project_id, user)
    result = await session.scalars(
        select(Label).where(Label.project_id == project_id).order_by(Label.name)
    )
    return list(result)


@router.post(
    "/projects/{project_id}/labels",
    response_model=LabelRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_project_label(
    project_id: UUID,
    body: LabelCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Label:
    await require_project_member(session, project_id, user)
    return await create_label(session, project_id, body)


@router.patch("/projects/{project_id}/labels/{label_id}", response_model=LabelRead)
async def update_project_label(
    project_id: UUID,
    label_id: UUID,
    body: LabelUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Label:
    await require_project_member(session, project_id, user)
    record = await get_label(session, project_id, label_id)
    return await update_label(session, project_id, record, body)


@router.delete(
    "/projects/{project_id}/labels/{label_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_project_label(
    project_id: UUID,
    label_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_project_member(session, project_id, user)
    record = await get_label(session, project_id, label_id)
    await delete_label(session, record)
