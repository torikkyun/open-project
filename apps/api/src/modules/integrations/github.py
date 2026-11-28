"""Webhook GitHub một chiều: issue thành công việc."""

import hashlib
import hmac
import json
import logging
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.projects.models import Project
from src.modules.statuses.service import first_status
from src.modules.tasks.models import Task
from src.modules.tasks.schema import TaskCreate, TaskUpdate
from src.modules.tasks.service import create_task, update_task_fields
from src.modules.users.models import User

router = APIRouter(prefix="/integrations/github", tags=["integrations"])

logger = logging.getLogger(__name__)

MAX_TITLE_LENGTH = 200


def verify_github_signature(secret: str, body: bytes, signature: str | None) -> bool:
    """So sánh chữ ký HMAC-SHA256 của GitHub theo thời gian hằng."""
    if not signature:
        return False
    expected = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def issue_description(issue: dict[str, Any]) -> str | None:
    body = (issue.get("body") or "").strip()
    url = issue.get("html_url") or ""
    parts = [part for part in (body, f"GitHub: {url}" if url else "") if part]
    return "\n\n".join(parts) or None


def issue_status(action: str) -> str | None:
    """Trả category trạng thái đích, không phụ thuộc key của từng dự án."""
    if action == "closed":
        return "completed"
    if action == "reopened":
        return "unstarted"
    return None


async def find_task(
    session: AsyncSession, project_id: UUID, issue_number: int
) -> Task | None:
    return await session.scalar(
        select(Task).where(
            Task.project_id == project_id,
            Task.github_issue_number == issue_number,
        )
    )


@router.post("/webhook", status_code=status.HTTP_204_NO_CONTENT)
async def github_webhook(
    request: Request,
    x_github_event: str | None = Header(default=None, alias="X-GitHub-Event"),
    x_hub_signature_256: str | None = Header(default=None, alias="X-Hub-Signature-256"),
    session: AsyncSession = Depends(get_session),
) -> None:
    body = await request.body()
    try:
        payload = json.loads(body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "Payload không hợp lệ"
        ) from None
    if not isinstance(payload, dict):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Payload không hợp lệ")

    repository = payload.get("repository")
    full_name = repository.get("full_name") if isinstance(repository, dict) else None
    if not isinstance(full_name, str) or not full_name.strip():
        return

    project = await session.scalar(
        select(Project).where(Project.github_repo == full_name.lower())
    )
    if project is None or not project.github_webhook_secret:
        return
    if not verify_github_signature(
        project.github_webhook_secret, body, x_hub_signature_256
    ):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Chữ ký webhook không hợp lệ")

    if x_github_event == "ping":
        return
    if x_github_event != "issues":
        return

    issue = payload.get("issue")
    if not isinstance(issue, dict):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Thiếu issue")
    issue_number = issue.get("number")
    if not isinstance(issue_number, int):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Thiếu số issue")

    action = payload.get("action")
    task = await find_task(session, project.id, issue_number)

    if action in {"opened", "edited"}:
        title = str(issue.get("title") or "").strip()[:MAX_TITLE_LENGTH]
        if not title:
            return
        description = issue_description(issue)
        if task is None and action == "opened":
            owner = await session.get(User, project.owner_id)
            if owner is None:
                logger.warning("Dự án %s không có chủ sở hữu hợp lệ", project.id)
                return
            try:
                await create_task(
                    session,
                    project.id,
                    owner,
                    TaskCreate(title=title, description=description),
                    github_issue_number=issue_number,
                    github_issue_url=issue.get("html_url"),
                )
            except IntegrityError:
                # Delivery trùng: hàng đã được tạo bởi request khác.
                await session.rollback()
            return
        if task is not None:
            await update_task_fields(
                session,
                project.id,
                task,
                TaskUpdate(title=title, description=description),
                project.owner_id,
            )
        return

    next_category = issue_status(action or "")
    if next_category is not None and task is not None:
        target = await first_status(session, project.id, next_category)
        await update_task_fields(
            session,
            project.id,
            task,
            TaskUpdate(status_id=target.id),
            project.owner_id,
        )
