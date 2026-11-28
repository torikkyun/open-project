from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_current_user
from src.modules.notifications.service import (
    list_watchers,
    set_watch,
)
from src.modules.tasks.models import TaskWatcher
from src.modules.tasks.schema import (
    TaskFeedItem,
    WatcherRead,
    WatcherUpdate,
)
from src.modules.tasks.service import require_task_member, task_feed
from src.modules.users.models import User

router = APIRouter(tags=["task-feed"])


@router.get(
    "/projects/{project_id}/tasks/{task_id}/feed",
    response_model=list[TaskFeedItem],
)
async def get_task_feed(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[TaskFeedItem]:
    await require_task_member(session, project_id, task_id, user)
    return await task_feed(session, task_id)


@router.get(
    "/projects/{project_id}/tasks/{task_id}/watchers",
    response_model=list[WatcherRead],
)
async def get_task_watchers(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[TaskWatcher]:
    await require_task_member(session, project_id, task_id, user)
    return await list_watchers(session, task_id)


@router.put(
    "/projects/{project_id}/tasks/{task_id}/watchers/me",
    response_model=WatcherRead,
)
async def update_my_watch(
    project_id: UUID,
    task_id: UUID,
    body: WatcherUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> TaskWatcher:
    await require_task_member(session, project_id, task_id, user)
    return await set_watch(session, task_id, user.id, body.subscribed)
