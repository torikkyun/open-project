from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from src.infra.db.base import Base


class ProjectStatus(Base):
    __tablename__ = "project_statuses"
    __table_args__ = (
        UniqueConstraint("project_id", "key", name="uq_project_statuses_project_key"),
        CheckConstraint(
            "category IN ('backlog', 'unstarted', 'started', 'completed', 'canceled')",
            name="ck_project_statuses_category",
        ),
        Index("ix_project_statuses_project_position", "project_id", "position"),
        Index(
            "uq_project_statuses_project_name",
            "project_id",
            text("lower(name)"),
            unique=True,
        ),
    )

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("projects.id", ondelete="CASCADE"), index=True
    )
    key: Mapped[str] = mapped_column(String(40))
    name: Mapped[str] = mapped_column(String(80))
    color: Mapped[str] = mapped_column(String(20), default="#6b7280")
    category: Mapped[str] = mapped_column(String(20), default="unstarted")
    position: Mapped[float] = mapped_column(Float, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
