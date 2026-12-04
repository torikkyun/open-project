from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query
from sqlalchemy import select

from src.modules.audit.models import AuditLog
from src.modules.audit.schemas import AuditRead
from src.modules.auth.deps import SessionDep, SuperadminUser
from src.modules.users.models import User

router = APIRouter(prefix="/admin/audit", tags=["admin:audit"])


@router.get("", response_model=list[AuditRead])
def list_audit(
    session: SessionDep,
    _: SuperadminUser,
    actor_id: UUID | None = None,
    action: str | None = None,
    entity_type: str | None = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[AuditRead]:
    stmt = select(AuditLog, User.email).outerjoin(User, User.id == AuditLog.actor_id)
    if actor_id is not None:
        stmt = stmt.where(AuditLog.actor_id == actor_id)
    if action:
        stmt = stmt.where(AuditLog.action == action)
    if entity_type:
        stmt = stmt.where(AuditLog.entity_type == entity_type)
    rows = session.execute(
        stmt.order_by(AuditLog.created_at.desc()).limit(limit).offset(offset)
    ).all()
    return [
        AuditRead(
            id=log.id,
            actor_id=log.actor_id,
            actor_email=email,
            action=log.action,
            entity_type=log.entity_type,
            entity_id=log.entity_id,
            meta=log.meta,
            ip=log.ip,
            created_at=log.created_at,
        )
        for log, email in rows
    ]
