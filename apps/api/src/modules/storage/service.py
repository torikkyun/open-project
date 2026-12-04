from sqlalchemy import select
from sqlalchemy.orm import Session

from src.modules.storage.models import StorageConfig
from src.modules.storage.schemas import StorageRead, StorageUpdate


def get_config(session: Session) -> StorageConfig:
    config = session.scalar(select(StorageConfig))
    if config is None:
        config = StorageConfig()
        session.add(config)
        session.commit()
        session.refresh(config)
    return config


def update_config(session: Session, body: StorageUpdate) -> StorageConfig:
    config = get_config(session)
    for field, value in body.model_dump().items():
        setattr(config, field, value)
    session.add(config)
    session.commit()
    session.refresh(config)
    return config


def to_read(config: StorageConfig) -> StorageRead:
    return StorageRead(
        driver=config.driver,
        allowed_mime=config.allowed_mime,
        max_file_mb=config.max_file_mb,
        default_quota_mb=config.default_quota_mb,
        s3=config.s3,
    )
