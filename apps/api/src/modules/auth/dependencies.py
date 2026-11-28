from datetime import UTC, datetime
from typing import Annotated

import jwt
from fastapi import Depends, Header, HTTPException, status
from fastapi.security import APIKeyCookie
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infra.db.session import get_session
from src.infra.security import decode_access_token, hash_api_token
from src.modules.auth.models import ApiToken
from src.modules.auth.router import ACCESS_COOKIE
from src.modules.users.models import User

access_cookie_scheme = APIKeyCookie(name=ACCESS_COOKIE, auto_error=False)

UNAUTHORIZED = HTTPException(
    status.HTTP_401_UNAUTHORIZED,
    "Token không hợp lệ hoặc bị thiếu",
    headers={"WWW-Authenticate": "Bearer"},
)


def bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        return None
    return token.strip()


async def user_from_api_token(session: AsyncSession, token: str) -> User | None:
    row = (
        await session.execute(
            select(User, ApiToken)
            .join(ApiToken, ApiToken.user_id == User.id)
            .where(
                ApiToken.token_hash == hash_api_token(token),
                User.is_active.is_(True),
            )
        )
    ).one_or_none()
    if row is None:
        return None
    user, token_record = row
    token_record.last_used_at = datetime.now(UTC)
    await session.commit()
    return user


async def get_current_user(
    access_cookie: Annotated[str | None, Depends(access_cookie_scheme)],
    session: Annotated[AsyncSession, Depends(get_session)],
    authorization: Annotated[str | None, Header()] = None,
) -> User:
    """Chấp nhận cookie phiên (trình duyệt) hoặc Bearer API token (MCP)."""
    user: User | None = None
    if access_cookie is not None:
        try:
            user_id = decode_access_token(access_cookie)
        except (jwt.InvalidTokenError, TypeError, ValueError):
            raise UNAUTHORIZED from None
        user = await session.scalar(select(User).where(User.id == user_id))
    else:
        token = bearer_token(authorization)
        if token is None:
            raise UNAUTHORIZED
        user = await user_from_api_token(session, token)

    if user is None or not user.is_active:
        raise UNAUTHORIZED
    return user


async def get_api_user(
    session: Annotated[AsyncSession, Depends(get_session)],
    authorization: Annotated[str | None, Header()] = None,
) -> User:
    """Chỉ nhận Bearer API token, dùng cho endpoint MCP."""
    token = bearer_token(authorization)
    if token is None:
        raise UNAUTHORIZED
    user = await user_from_api_token(session, token)
    if user is None:
        raise UNAUTHORIZED
    return user
