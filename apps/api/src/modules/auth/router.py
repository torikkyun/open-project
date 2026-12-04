from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from src.core.security import create_token, verify_password
from src.modules.auth.deps import CurrentUser, SessionDep
from src.modules.auth.schemas import LoginIn, MeOut, TokenOut
from src.modules.users.models import User

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, session: SessionDep) -> TokenOut:
    user = session.scalar(select(User).where(User.email == body.email.lower()))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password")
    if not user.is_active:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account locked")
    return TokenOut(access_token=create_token(user.id))


@router.get("/me", response_model=MeOut)
def me(user: CurrentUser) -> MeOut:
    return MeOut(
        id=user.id, email=user.email, full_name=user.full_name, app_role=user.app_role
    )
