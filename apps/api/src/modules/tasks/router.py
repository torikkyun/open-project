from datetime import datetime
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.infra.uploads import delete_upload, save_upload, upload_path
from src.modules.auth.dependencies import get_current_user
from src.modules.projects.service import require_project_member
from src.modules.tasks.models import Comment, Task, TaskAttachment
from src.modules.tasks.schema import (
    AttachmentRead,
    CommentCreate,
    CommentRead,
    CommentUpdate,
    DueFilter,
    MyTaskRead,
    TaskCreate,
    TaskPriority,
    TaskRead,
    TaskReorder,
    TaskUpdate,
)
from src.modules.tasks.service import (
    archive_task,
    get_task,
    list_my_tasks,
    list_tasks,
    require_task_member,
    update_comment,
    update_task_fields,
)
from src.modules.tasks.service import (
    create_comment as create_comment_record,
)
from src.modules.tasks.service import (
    create_task as create_task_record,
)
from src.modules.users.models import User

router = APIRouter(tags=["tasks"])

ATTACHMENT_SUBDIR = "attachments"
MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024
ATTACHMENT_TYPES = {
    "application/pdf": ".pdf",
    "application/zip": ".zip",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/vnd.ms-excel": ".xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
}


@router.get("/projects/{project_id}/tasks", response_model=list[TaskRead])
async def list_project_tasks(
    project_id: UUID,
    q: str | None = Query(default=None, max_length=200),
    status_id: list[UUID] | None = Query(default=None),
    label_id: list[UUID] | None = Query(default=None),
    priority: list[TaskPriority] | None = Query(default=None),
    assignee_id: list[UUID] | None = Query(default=None),
    unassigned: bool = False,
    due: DueFilter | None = None,
    due_from: datetime | None = None,
    due_to: datetime | None = None,
    include_archived: bool = False,
    parent_task_id: UUID | None = None,
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Task]:
    await require_project_member(session, project_id, user)
    return await list_tasks(
        session,
        project_id,
        q=q,
        status_ids=status_id,
        label_ids=label_id,
        priorities=priority,
        assignee_ids=assignee_id,
        unassigned=unassigned,
        due=due,
        due_from=due_from,
        due_to=due_to,
        include_archived=include_archived,
        parent_task_id=parent_task_id,
        offset=offset,
        limit=limit,
    )


@router.get("/tasks/mine", response_model=list[MyTaskRead])
async def list_my_project_tasks(
    status_id: UUID | None = None,
    include_archived: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Task]:
    return await list_my_tasks(
        session,
        user.id,
        status_id=status_id,
        include_archived=include_archived,
        limit=limit,
    )


@router.post(
    "/projects/{project_id}/tasks",
    response_model=TaskRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_task(
    project_id: UUID,
    body: TaskCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Task:
    await require_project_member(session, project_id, user)
    return await create_task_record(session, project_id, user, body)


@router.post(
    "/projects/{project_id}/tasks/reorder",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def reorder_tasks(
    project_id: UUID,
    body: TaskReorder,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_project_member(session, project_id, user)
    if body.parent_task_id is not None:
        await get_task(session, project_id, body.parent_task_id)
    siblings = list(
        await session.scalars(
            select(Task).where(
                Task.project_id == project_id,
                Task.parent_task_id == body.parent_task_id,
                Task.archived_at.is_(None),
            )
        )
    )
    if {task.id for task in siblings} != set(body.task_ids):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Danh sách phải chứa toàn bộ công việc cùng cấp đang hoạt động của dự án",
        )
    siblings_by_id = {task.id: task for task in siblings}
    for position, task_id in enumerate(body.task_ids):
        siblings_by_id[task_id].position = float(position)
    await session.commit()


@router.get("/projects/{project_id}/tasks/{task_id}", response_model=TaskRead)
async def read_task(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Task:
    await require_project_member(session, project_id, user)
    return await get_task(session, project_id, task_id)


@router.patch("/projects/{project_id}/tasks/{task_id}", response_model=TaskRead)
async def update_task(
    project_id: UUID,
    task_id: UUID,
    body: TaskUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Task:
    await require_project_member(session, project_id, user)
    task = await get_task(session, project_id, task_id)
    return await update_task_fields(session, project_id, task, body, user.id)


@router.delete(
    "/projects/{project_id}/tasks/{task_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_task(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_project_member(session, project_id, user)
    task = await get_task(session, project_id, task_id)
    await delete_task_attachments(session, task_id)
    await session.delete(task)
    await session.commit()


async def delete_task_attachments(session: AsyncSession, task_id: UUID) -> None:
    """Xóa tệp trên đĩa trước khi hàng bị xóa theo khóa ngoại."""
    paths = await session.scalars(
        select(TaskAttachment.storage_path).where(TaskAttachment.task_id == task_id)
    )
    for path in paths:
        delete_upload(path, ATTACHMENT_SUBDIR)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/archive",
    response_model=TaskRead,
)
async def archive_project_task(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Task:
    await require_project_member(session, project_id, user)
    task = await get_task(session, project_id, task_id)
    return await archive_task(session, project_id, task, user.id, True)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/unarchive",
    response_model=TaskRead,
)
async def unarchive_project_task(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Task:
    await require_project_member(session, project_id, user)
    task = await get_task(session, project_id, task_id)
    return await archive_task(session, project_id, task, user.id, False)


@router.get(
    "/projects/{project_id}/tasks/{task_id}/comments",
    response_model=list[CommentRead],
)
async def list_comments(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Comment]:
    await require_task_member(session, project_id, task_id, user)
    result = await session.scalars(
        select(Comment).where(Comment.task_id == task_id).order_by(Comment.created_at)
    )
    return list(result)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/comments",
    response_model=CommentRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_comment(
    project_id: UUID,
    task_id: UUID,
    body: CommentCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Comment:
    task = await require_task_member(session, project_id, task_id, user)
    return await create_comment_record(session, project_id, task, user, body)


@router.patch(
    "/projects/{project_id}/tasks/{task_id}/comments/{comment_id}",
    response_model=CommentRead,
)
async def update_task_comment(
    project_id: UUID,
    task_id: UUID,
    comment_id: UUID,
    body: CommentUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Comment:
    await require_task_member(session, project_id, task_id, user)
    comment = await session.scalar(
        select(Comment).where(Comment.id == comment_id, Comment.task_id == task_id)
    )
    if comment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy bình luận")
    return await update_comment(session, comment, user, body)


@router.delete(
    "/projects/{project_id}/tasks/{task_id}/comments/{comment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_comment(
    project_id: UUID,
    task_id: UUID,
    comment_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_task_member(session, project_id, task_id, user)
    comment = await session.scalar(
        select(Comment).where(Comment.id == comment_id, Comment.task_id == task_id)
    )
    if comment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy bình luận")
    if comment.author_id != user.id and user.role != "admin":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Chỉ tác giả hoặc quản trị viên mới được xóa bình luận",
        )
    await delete_comment_attachments(session, comment_id)
    await session.delete(comment)
    await session.commit()


async def delete_comment_attachments(session: AsyncSession, comment_id: UUID) -> None:
    paths = await session.scalars(
        select(TaskAttachment.storage_path).where(
            TaskAttachment.comment_id == comment_id
        )
    )
    for path in paths:
        delete_upload(path, ATTACHMENT_SUBDIR)


async def get_attachment(
    session: AsyncSession, task_id: UUID, attachment_id: UUID
) -> TaskAttachment:
    attachment = await session.scalar(
        select(TaskAttachment).where(
            TaskAttachment.id == attachment_id,
            TaskAttachment.task_id == task_id,
        )
    )
    if attachment is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy tệp đính kèm")
    return attachment


@router.get(
    "/projects/{project_id}/tasks/{task_id}/attachments",
    response_model=list[AttachmentRead],
)
async def list_attachments(
    project_id: UUID,
    task_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[TaskAttachment]:
    await require_task_member(session, project_id, task_id, user)
    result = await session.scalars(
        select(TaskAttachment)
        .where(TaskAttachment.task_id == task_id)
        .order_by(TaskAttachment.created_at)
    )
    return list(result)


@router.post(
    "/projects/{project_id}/tasks/{task_id}/attachments",
    response_model=AttachmentRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_attachment(
    project_id: UUID,
    task_id: UUID,
    file: UploadFile = File(...),
    comment_id: UUID | None = Form(None),
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> TaskAttachment:
    await require_task_member(session, project_id, task_id, user)
    if comment_id is not None:
        comment = await session.scalar(
            select(Comment).where(Comment.id == comment_id, Comment.task_id == task_id)
        )
        if comment is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy bình luận")
    storage_path, size_bytes, original_name = await save_upload(
        file,
        ATTACHMENT_SUBDIR,
        ATTACHMENT_TYPES,
        MAX_ATTACHMENT_SIZE,
        type_error="Chỉ chấp nhận tệp PDF, ZIP, ảnh, Word hoặc Excel",
        size_error="Tệp đính kèm không được vượt quá 10 MB",
    )
    attachment = TaskAttachment(
        task_id=task_id,
        comment_id=comment_id,
        uploader_id=user.id,
        original_name=original_name,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=size_bytes,
        storage_path=storage_path,
    )
    session.add(attachment)
    await session.commit()
    await session.refresh(attachment)
    return attachment


@router.get(
    "/projects/{project_id}/tasks/{task_id}/attachments/{attachment_id}/download"
)
async def download_attachment(
    project_id: UUID,
    task_id: UUID,
    attachment_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> FileResponse:
    await require_task_member(session, project_id, task_id, user)
    attachment = await get_attachment(session, task_id, attachment_id)
    path = upload_path(attachment.storage_path, ATTACHMENT_SUBDIR)
    if path is None or not path.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tệp không còn tồn tại")
    return FileResponse(
        path, filename=attachment.original_name, media_type=attachment.content_type
    )


@router.delete(
    "/projects/{project_id}/tasks/{task_id}/attachments/{attachment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_attachment(
    project_id: UUID,
    task_id: UUID,
    attachment_id: UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> None:
    await require_task_member(session, project_id, task_id, user)
    attachment = await get_attachment(session, task_id, attachment_id)
    if attachment.uploader_id != user.id and user.role != "admin":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Chỉ người tải lên hoặc quản trị viên mới được xóa tệp đính kèm",
        )
    storage_path = attachment.storage_path
    await session.delete(attachment)
    await session.commit()
    delete_upload(storage_path, ATTACHMENT_SUBDIR)
