from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from src.modules.projects.schema import ProjectSummary
from src.modules.tasks.schema import TaskSummary
from src.modules.users.schema import UserRead

NotificationType = Literal["assigned", "mentioned", "commented", "status_changed"]


class NotificationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    type: NotificationType
    project_id: UUID
    task_id: UUID
    comment_id: UUID | None
    event_id: UUID | None
    actor: UserRead
    read_at: datetime | None
    created_at: datetime
    task: TaskSummary
    project: ProjectSummary


class UnreadCount(BaseModel):
    count: int
