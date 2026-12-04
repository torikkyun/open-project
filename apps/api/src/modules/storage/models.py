from uuid import UUID, uuid4

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


class StorageConfig(SQLModel, table=True):
    """Singleton row; fetch the first row."""

    __tablename__ = "storage_config"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    driver: str = "local"
    allowed_mime: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    max_file_mb: int = 50
    default_quota_mb: int = 1024
    s3: dict = Field(default_factory=dict, sa_column=Column(JSON))
