from typing import Any
from uuid import UUID

from sqlalchemy.orm import Session

from src.modules.audit.models import AuditLog
from src.modules.users.models import User


def record(
    session: Session,
    actor: User,
    action: str,
    *,
    entity_type: str = "",
    entity_id: UUID | str = "",
    meta: dict[str, Any] | None = None,
    ip: str = "",
) -> None:
    session.add(
        AuditLog(
            actor_id=actor.id,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id),
            meta=meta or {},
            ip=ip,
        )
    )
    session.commit()
