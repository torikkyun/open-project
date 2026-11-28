import logging
import secrets
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import exists, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.infra.mail import MailNotConfigured, reset_password_link, send_password_reset
from src.infra.security import (
    generate_api_token,
    hash_api_token,
    hash_password,
)
from src.infra.uploads import delete_upload, save_upload
from src.modules.auth.dependencies import get_current_user
from src.modules.auth.models import ApiToken
from src.modules.auth.service import create_reset_token, revoke_user_sessions
from src.modules.projects.models import Project, ProjectMember
from src.modules.tasks.models import Comment, Task
from src.modules.users.models import User
from src.modules.users.schema import (
    ApiTokenCreate,
    ApiTokenCreated,
    ApiTokenRead,
    UserCreate,
    UserInvite,
    UserRead,
    UserUpdate,
)
from src.modules.users.service import (
    active_admin_count,
    default_avatar_url,
    require_admin,
)

router = APIRouter(prefix="/users", tags=["users"])

logger = logging.getLogger(__name__)

AVATAR_SUBDIR = "avatars"
MAX_AVATAR_SIZE = 5 * 1024 * 1024
AVATAR_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}


@router.get("/me", response_model=UserRead)
async def read_current_user(
    current_user: User = Depends(get_current_user),
) -> User:
    return current_user


@router.get("/me/api-tokens", response_model=list[ApiTokenRead])
async def list_api_tokens(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> list[ApiToken]:
    result = await session.scalars(
        select(ApiToken)
        .where(ApiToken.user_id == current_user.id)
        .order_by(ApiToken.created_at.desc())
    )
    return list(result)


@router.post(
    "/me/api-tokens",
    response_model=ApiTokenCreated,
    status_code=status.HTTP_201_CREATED,
)
async def create_api_token(
    body: ApiTokenCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> ApiTokenCreated:
    token = generate_api_token()
    record = ApiToken(
        user_id=current_user.id,
        name=body.name,
        token_hash=hash_api_token(token),
    )
    session.add(record)
    await session.commit()
    await session.refresh(record)
    return ApiTokenCreated(
        token=token,
        item=ApiTokenRead.model_validate(record),
    )


@router.delete(
    "/me/api-tokens/{token_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_api_token(
    token_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> None:
    record = await session.scalar(
        select(ApiToken).where(
            ApiToken.id == token_id,
            ApiToken.user_id == current_user.id,
        )
    )
    if record is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy token")
    await session.delete(record)
    await session.commit()


@router.get("", response_model=list[UserRead])
async def list_users(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> list[User]:
    require_admin(current_user)
    result = await session.scalars(select(User).order_by(User.email))
    return list(result)


@router.post("", response_model=UserInvite, status_code=status.HTTP_201_CREATED)
async def create_user(
    body: UserCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> UserInvite:
    require_admin(current_user)

    email = str(body.email).lower()
    existing_id = await session.scalar(
        select(User.id).where(func.lower(User.email) == email)
    )
    if existing_id:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email đã tồn tại")

    # Mật khẩu ngẫu nhiên không ai biết: người dùng phải vào link đặt lại mật
    # khẩu gửi qua email mới đăng nhập được.
    user = User(
        email=email,
        full_name=body.full_name,
        password_hash=hash_password(secrets.token_urlsafe(32)),
        avatar_url=default_avatar_url(email),
    )
    session.add(user)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Email đã tồn tại") from error
    await session.refresh(user)

    token = await create_reset_token(session, user)
    await session.commit()
    try:
        await send_password_reset(user.email, user.full_name, token)
    except (MailNotConfigured, OSError) as error:
        logger.warning("Không gửi được email mời cho %s: %s", user.email, error)
    # ponytail: trả liên kết cho quản trị viên để gửi tay khi SMTP chưa cấu hình;
    # bỏ trường này khi mọi môi trường đều gửi được email.
    return UserInvite(
        user=UserRead.model_validate(user),
        reset_url=reset_password_link(token),
    )


@router.patch("/admin/{user_id}", response_model=UserRead)
async def update_user(
    user_id: UUID,
    body: UserUpdate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> User:
    require_admin(current_user)
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy tài khoản")

    changes = body.model_dump(exclude_unset=True)
    if user.id == current_user.id and changes.get("is_active") is False:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Bạn không thể vô hiệu hóa tài khoản của chính mình",
        )

    if changes.get("is_active") is False and await session.scalar(
        select(Project.id).where(Project.owner_id == user.id).limit(1)
    ):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Tài khoản đang sở hữu dự án nên không thể vô hiệu hóa",
        )

    loses_admin_access = (
        user.role == "admin"
        and user.is_active
        and (
            changes.get("role", user.role) != "admin"
            or changes.get("is_active", user.is_active) is False
        )
    )
    if loses_admin_access and await active_admin_count(session) <= 1:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Phải còn ít nhất một tài khoản quản trị viên đang hoạt động",
        )

    for field, value in changes.items():
        setattr(user, field, value)
    if changes.get("is_active") is False:
        await revoke_user_sessions(session, user.id)
    await session.commit()
    await session.refresh(user)
    return user


@router.delete("/admin/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: UUID,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> None:
    require_admin(current_user)
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy tài khoản")
    if user.id == current_user.id:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Bạn không thể xóa tài khoản của chính mình"
        )
    if (
        user.role == "admin"
        and user.is_active
        and await active_admin_count(session) <= 1
    ):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Phải còn ít nhất một tài khoản quản trị viên đang hoạt động",
        )

    has_references = await session.scalar(
        select(
            exists(select(Project.id).where(Project.owner_id == user.id))
            | exists(select(ProjectMember.id).where(ProjectMember.user_id == user.id))
            | exists(
                select(Task.id).where(
                    or_(
                        Task.created_by == user.id,
                        Task.reporter_id == user.id,
                        Task.assignee_id == user.id,
                    )
                )
            )
            | exists(select(Comment.id).where(Comment.author_id == user.id))
        )
    )
    if has_references:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Tài khoản đã có lịch sử dự án hoặc công việc nên không thể xóa",
        )

    await session.delete(user)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Tài khoản đã có lịch sử dự án hoặc công việc nên không thể xóa",
        ) from error


@router.patch("/me", response_model=UserRead)
async def update_current_user_avatar(
    full_name: str | None = Form(None, max_length=160),
    avatar: UploadFile | None = File(None),
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> User:
    if full_name is not None:
        full_name = full_name.strip()
        if not full_name:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "Họ và tên không được để trống"
            )
        current_user.full_name = full_name

    old_avatar_url = current_user.avatar_url
    if avatar is not None:
        avatar_url, _, _ = await save_upload(
            avatar,
            AVATAR_SUBDIR,
            AVATAR_TYPES,
            MAX_AVATAR_SIZE,
            type_error="Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc GIF",
            size_error="Ảnh không được vượt quá 5 MB",
        )
        current_user.avatar_url = avatar_url

    await session.commit()
    await session.refresh(current_user)
    if avatar is not None:
        delete_upload(old_avatar_url, AVATAR_SUBDIR)
    return current_user
