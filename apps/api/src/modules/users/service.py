"""Nghiệp vụ dùng chung cho tài khoản người dùng."""

from urllib.parse import quote

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.modules.users.models import User


def default_avatar_url(email: str) -> str:
    return (
        "https://api.dicebear.com/9.x/initials/svg"
        f"?seed={quote(email)}&backgroundType=gradientLinear"
    )


def require_admin(user: User) -> None:
    if user.role != "admin":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Chỉ quản trị viên mới được phép truy cập"
        )


async def active_admin_count(session: AsyncSession) -> int:
    admins = await session.scalars(
        select(User)
        .where(
            User.role == "admin",
            User.is_active.is_(True),
        )
        .with_for_update()
    )
    return len(admins.all())
