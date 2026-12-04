from sqlmodel import SQLModel


class StorageRead(SQLModel):
    driver: str
    allowed_mime: list[str]
    max_file_mb: int
    default_quota_mb: int
    s3: dict


class StorageUpdate(SQLModel):
    driver: str = "local"
    allowed_mime: list[str] = []
    max_file_mb: int = 50
    default_quota_mb: int = 1024
    s3: dict = {}
