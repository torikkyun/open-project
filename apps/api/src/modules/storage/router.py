from fastapi import APIRouter, Request

from src.modules.audit import service as audit
from src.modules.auth.deps import SessionDep, SuperadminUser
from src.modules.storage import service
from src.modules.storage.schemas import StorageRead, StorageUpdate

router = APIRouter(prefix="/admin/storage", tags=["admin:storage"])


@router.get("", response_model=StorageRead)
def get_storage(session: SessionDep, _: SuperadminUser) -> StorageRead:
    return service.to_read(service.get_config(session))


@router.put("", response_model=StorageRead)
def update_storage(
    body: StorageUpdate, session: SessionDep, actor: SuperadminUser, request: Request
) -> StorageRead:
    config = service.update_config(session, body)
    audit.record(
        session,
        actor,
        "storage.update",
        entity_type="storage_config",
        entity_id=config.id,
        meta=body.model_dump(exclude={"s3"}),
        ip=request.client.host if request.client else "",
    )
    return service.to_read(config)
