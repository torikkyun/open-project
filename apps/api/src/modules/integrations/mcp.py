"""MCP server tối giản qua Streamable HTTP (JSON-RPC 2.0, không SSE)."""

import json
import logging
import re
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.modules.auth.dependencies import get_api_user
from src.modules.projects.models import Project, ProjectMember
from src.modules.projects.service import require_project_member
from src.modules.statuses.models import ProjectStatus
from src.modules.tasks.models import Task
from src.modules.tasks.schema import CommentCreate, TaskCreate, TaskUpdate
from src.modules.tasks.service import (
    create_comment,
    create_task,
    update_task_fields,
)
from src.modules.users.models import User

router = APIRouter(prefix="/mcp", tags=["mcp"])

logger = logging.getLogger(__name__)

PROTOCOL_VERSION = "2025-06-18"
SERVER_INFO = {"name": "open-project", "version": "1.0.0"}
PRIORITIES = {"none", "low", "medium", "high", "highest"}
TASK_REF = re.compile(r"^([A-Za-z][A-Za-z0-9]{1,9})-(\d+)$")


def text_result(data: Any, *, is_error: bool = False) -> dict[str, Any]:
    text = data if isinstance(data, str) else json.dumps(data, ensure_ascii=False)
    return {
        "content": [{"type": "text", "text": text}],
        "isError": is_error,
    }


def tool(
    name: str,
    description: str,
    properties: dict[str, Any],
    required: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "name": name,
        "description": description,
        "inputSchema": {
            "type": "object",
            "properties": properties,
            "required": required or [],
            "additionalProperties": False,
        },
    }


PROJECT_REF = {
    "type": "string",
    "description": "UUID dự án hoặc mã dự án, ví dụ OP",
}
TASK_REF_SCHEMA = {
    "type": "string",
    "description": "UUID công việc hoặc mã dạng OP-12",
}

TOOLS = [
    tool("list_projects", "Liệt kê dự án mà token có quyền truy cập.", {}),
    tool(
        "list_statuses",
        "Liệt kê trạng thái của một dự án để dùng làm status khi tạo/sửa.",
        {"project": PROJECT_REF},
        ["project"],
    ),
    tool(
        "list_tasks",
        "Liệt kê công việc của một dự án.",
        {
            "project": PROJECT_REF,
            "status": {
                "type": "string",
                "description": "Key trạng thái của dự án, ví dụ todo",
            },
            "assignee_email": {"type": "string"},
            "limit": {"type": "integer", "minimum": 1, "maximum": 100},
        },
        ["project"],
    ),
    tool(
        "get_task",
        "Đọc chi tiết một công việc.",
        {"project": PROJECT_REF, "task": TASK_REF_SCHEMA},
        ["project", "task"],
    ),
    tool(
        "create_task",
        "Tạo công việc mới.",
        {
            "project": PROJECT_REF,
            "title": {"type": "string", "maxLength": 200},
            "description": {"type": "string"},
            "status": {
                "type": "string",
                "description": "Key trạng thái của dự án; xem list_statuses",
            },
            "priority": {"type": "string", "enum": sorted(PRIORITIES)},
            "due_at": {"type": "string", "description": "ISO 8601"},
            "assignee_email": {"type": "string"},
            "parent_task": TASK_REF_SCHEMA,
        },
        ["project", "title"],
    ),
    tool(
        "update_task",
        "Cập nhật công việc.",
        {
            "project": PROJECT_REF,
            "task": TASK_REF_SCHEMA,
            "title": {"type": "string", "maxLength": 200},
            "description": {"type": "string"},
            "status": {
                "type": "string",
                "description": "Key trạng thái của dự án; xem list_statuses",
            },
            "priority": {"type": "string", "enum": sorted(PRIORITIES)},
            "due_at": {"type": "string", "description": "ISO 8601"},
            "assignee_email": {"type": "string"},
        },
        ["project", "task"],
    ),
    tool(
        "add_comment",
        "Thêm bình luận vào công việc.",
        {
            "project": PROJECT_REF,
            "task": TASK_REF_SCHEMA,
            "body": {"type": "string", "maxLength": 10000},
        },
        ["project", "task", "body"],
    ),
    tool(
        "list_members",
        "Liệt kê thành viên dự án để chọn người thực hiện.",
        {"project": PROJECT_REF},
        ["project"],
    ),
]


def parse_datetime(value: Any) -> datetime | None:
    if value is None:
        return None
    if not isinstance(value, str) or not value.strip():
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Thời gian phải là chuỗi ISO 8601"
        )
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Thời gian phải là chuỗi ISO 8601"
        ) from None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)


def require_str(args: dict[str, Any], key: str) -> str:
    value = args.get(key)
    if not isinstance(value, str) or not value.strip():
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"Thiếu trường {key}"
        )
    return value.strip()


def optional_str(args: dict[str, Any], key: str) -> str | None:
    value = args.get(key)
    if value is None:
        return None
    if not isinstance(value, str):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"{key} phải là chuỗi"
        )
    return value


async def resolve_project(session: AsyncSession, user: User, reference: str) -> Project:
    project: Project | None = None
    try:
        project_id = UUID(str(reference).strip())
    except ValueError:
        project = await session.scalar(
            select(Project).where(
                func.upper(Project.project_key) == str(reference).strip().upper()
            )
        )
    else:
        project = await session.get(Project, project_id)
    if project is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Dự án không tồn tại")
    return await require_project_member(session, project.id, user)


async def resolve_task(session: AsyncSession, project: Project, reference: str) -> Task:
    text = str(reference).strip()
    task: Task | None = None
    try:
        task_id = UUID(text)
    except ValueError:
        match = TASK_REF.fullmatch(text)
        if match is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "Mã công việc phải dạng OP-12",
            ) from None
        task = await session.scalar(
            select(Task).where(
                Task.project_id == project.id,
                Task.task_number == int(match.group(2)),
            )
        )
    else:
        task = await session.get(Task, task_id)
    if task is None or task.project_id != project.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy công việc")
    return task


async def resolve_member(session: AsyncSession, project_id: UUID, email: str) -> UUID:
    user = await session.scalar(
        select(User)
        .join(ProjectMember, ProjectMember.user_id == User.id)
        .where(
            ProjectMember.project_id == project_id,
            func.lower(User.email) == email.strip().lower(),
            User.is_active.is_(True),
        )
    )
    if user is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Người được chỉ định phải là thành viên của dự án",
        )
    return user.id


async def resolve_status_by_key(
    session: AsyncSession, project_id: UUID, key: str | None
) -> ProjectStatus | None:
    if key is None:
        return None
    record = await session.scalar(
        select(ProjectStatus).where(
            ProjectStatus.project_id == project_id,
            ProjectStatus.key == key.strip(),
        )
    )
    if record is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Trạng thái không hợp lệ; gọi list_statuses để xem key",
        )
    return record


def task_summary(task: Task, project_key: str) -> dict[str, Any]:
    return {
        "key": f"{project_key}-{task.task_number}",
        "id": str(task.id),
        "title": task.title,
        "status": task.status,
        "status_id": str(task.status_id),
        "priority": task.priority,
        "assignee_id": str(task.assignee_id) if task.assignee_id else None,
        "parent_task_id": str(task.parent_task_id) if task.parent_task_id else None,
        "due_at": task.due_at.isoformat() if task.due_at else None,
    }


def task_detail(task: Task, project_key: str) -> dict[str, Any]:
    data = task_summary(task, project_key)
    data.update(
        {
            "description": task.description,
            "start_at": task.start_at.isoformat() if task.start_at else None,
            "reporter_id": str(task.reporter_id),
            "created_by": str(task.created_by),
            "github_issue_number": task.github_issue_number,
            "github_issue_url": task.github_issue_url,
            "created_at": task.created_at.isoformat(),
            "updated_at": task.updated_at.isoformat(),
        }
    )
    return data


async def call_tool(
    session: AsyncSession, user: User, name: str, args: dict[str, Any]
) -> Any:
    if name == "list_projects":
        projects = await session.scalars(
            select(Project)
            .join(ProjectMember, ProjectMember.project_id == Project.id)
            .where(ProjectMember.user_id == user.id)
            .order_by(Project.name)
        )
        return [
            {
                "id": str(project.id),
                "project_key": project.project_key,
                "name": project.name,
                "description": project.description,
                "github_repo": project.github_repo,
            }
            for project in projects
        ]

    project = await resolve_project(session, user, require_str(args, "project"))

    if name == "list_statuses":
        statuses = await session.scalars(
            select(ProjectStatus)
            .where(ProjectStatus.project_id == project.id)
            .order_by(ProjectStatus.position, ProjectStatus.created_at)
        )
        return [
            {
                "id": str(record.id),
                "key": record.key,
                "name": record.name,
                "category": record.category,
                "color": record.color,
                "position": record.position,
            }
            for record in statuses
        ]

    if name == "list_tasks":
        status_filter = await resolve_status_by_key(
            session, project.id, optional_str(args, "status")
        )
        limit = args.get("limit", 50)
        if not isinstance(limit, int) or not 1 <= limit <= 100:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "limit phải trong khoảng 1 đến 100",
            )
        query = select(Task).where(
            Task.project_id == project.id, Task.archived_at.is_(None)
        )
        if status_filter is not None:
            query = query.where(Task.status_id == status_filter.id)
        assignee_email = optional_str(args, "assignee_email")
        if assignee_email:
            query = query.where(
                Task.assignee_id
                == await resolve_member(session, project.id, assignee_email)
            )
        tasks = await session.scalars(
            query.order_by(Task.parent_task_id, Task.position, Task.created_at).limit(
                limit
            )
        )
        return [task_summary(task, project.project_key) for task in tasks]

    if name == "list_members":
        members = await session.scalars(
            select(User)
            .join(ProjectMember, ProjectMember.user_id == User.id)
            .where(ProjectMember.project_id == project.id)
            .order_by(User.full_name)
        )
        return [
            {
                "id": str(member.id),
                "email": member.email,
                "full_name": member.full_name,
                "avatar_url": member.avatar_url,
            }
            for member in members
        ]

    if name == "get_task":
        task = await resolve_task(session, project, require_str(args, "task"))
        return task_detail(task, project.project_key)

    if name == "create_task":
        assignee_email = optional_str(args, "assignee_email")
        parent_ref = optional_str(args, "parent_task")
        status_record = await resolve_status_by_key(
            session, project.id, optional_str(args, "status")
        )
        body = TaskCreate(
            title=require_str(args, "title"),
            description=optional_str(args, "description"),
            status_id=status_record.id if status_record is not None else None,
            priority=optional_str(args, "priority") or "none",
            due_at=parse_datetime(args.get("due_at")),
            assignee_id=(
                await resolve_member(session, project.id, assignee_email)
                if assignee_email
                else None
            ),
            parent_task_id=(
                (await resolve_task(session, project, parent_ref)).id
                if parent_ref
                else None
            ),
        )
        task = await create_task(session, project.id, user, body)
        return task_detail(task, project.project_key)

    if name == "update_task":
        task = await resolve_task(session, project, require_str(args, "task"))
        changes: dict[str, Any] = {}
        for field in ("title", "description", "priority"):
            if field in args:
                changes[field] = args[field]
        if "status" in args:
            status_record = await resolve_status_by_key(
                session, project.id, optional_str(args, "status")
            )
            changes["status_id"] = (
                status_record.id if status_record is not None else None
            )
        if "due_at" in args:
            changes["due_at"] = parse_datetime(args.get("due_at"))
        if "assignee_email" in args:
            assignee_email = optional_str(args, "assignee_email")
            changes["assignee_id"] = (
                await resolve_member(session, project.id, assignee_email)
                if assignee_email
                else None
            )
        updated = await update_task_fields(
            session, project.id, task, TaskUpdate(**changes), user.id
        )
        return task_detail(updated, project.project_key)

    if name == "add_comment":
        task = await resolve_task(session, project, require_str(args, "task"))
        comment = await create_comment(
            session,
            project.id,
            task,
            user,
            CommentCreate(body=require_str(args, "body")),
        )
        return {
            "id": str(comment.id),
            "task_id": str(comment.task_id),
            "author_id": str(comment.author_id),
            "body": comment.body,
            "reply_to_id": (str(comment.reply_to_id) if comment.reply_to_id else None),
            "edited_at": None,
            "created_at": comment.created_at.isoformat(),
        }

    raise HTTPException(status.HTTP_404_NOT_FOUND, f"Công cụ không tồn tại: {name}")


def rpc_error(request_id: Any, code: int, message: str) -> dict[str, Any]:
    return {
        "jsonrpc": "2.0",
        "id": request_id,
        "error": {"code": code, "message": message},
    }


def rpc_result(request_id: Any, result: Any) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": request_id, "result": result}


@router.post("")
async def mcp_endpoint(
    request: Request,
    user: User = Depends(get_api_user),
    session: AsyncSession = Depends(get_session),
) -> Response:
    try:
        message = json.loads(await request.body())
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JSONResponse(
            rpc_error(None, -32700, "Không phân tích được JSON"),
            status_code=400,
        )
    if not isinstance(message, dict):
        return JSONResponse(
            rpc_error(None, -32600, "Yêu cầu không hợp lệ"),
            status_code=400,
        )

    method = message.get("method")
    request_id = message.get("id")
    params = message.get("params") if isinstance(message.get("params"), dict) else {}

    if method == "notifications/initialized":
        return Response(status_code=204)
    if message.get("id") is None and isinstance(method, str):
        return Response(status_code=204)

    if method == "initialize":
        return JSONResponse(
            rpc_result(
                request_id,
                {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": {"tools": {}},
                    "serverInfo": SERVER_INFO,
                },
            )
        )
    if method == "ping":
        return JSONResponse(rpc_result(request_id, {}))
    if method == "tools/list":
        return JSONResponse(rpc_result(request_id, {"tools": TOOLS}))
    if method == "tools/call":
        name = params.get("name")
        arguments = params.get("arguments")
        if not isinstance(name, str) or not name:
            return JSONResponse(
                rpc_error(request_id, -32602, "Thiếu tên công cụ"),
                status_code=200,
            )
        if not isinstance(arguments, dict):
            arguments = {}
        try:
            result = await call_tool(session, user, name, arguments)
        except HTTPException as error:
            return JSONResponse(
                rpc_result(request_id, text_result(str(error.detail), is_error=True))
            )
        except ValidationError as error:
            return JSONResponse(
                rpc_result(
                    request_id,
                    text_result(
                        "; ".join(str(item["msg"]) for item in error.errors()),
                        is_error=True,
                    ),
                )
            )
        except Exception:
            logger.exception("Lỗi khi chạy MCP tool %s", name)
            await session.rollback()
            return JSONResponse(
                rpc_result(
                    request_id,
                    text_result("Lỗi xử lý công cụ, thử lại sau.", is_error=True),
                )
            )
        return JSONResponse(rpc_result(request_id, text_result(result)))

    return JSONResponse(
        rpc_error(request_id, -32601, f"Không hỗ trợ phương thức {method}"),
        status_code=200,
    )
