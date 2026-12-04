"""Single import point for Alembic autogenerate. Every model must be imported here."""

from sqlmodel import SQLModel

from src.modules.audit.models import AuditLog
from src.modules.email.models import EmailProvider, EmailTemplate
from src.modules.projects.models import Project, ProjectMember
from src.modules.roles.models import RoleTemplate
from src.modules.storage.models import StorageConfig
from src.modules.users.models import AppRole, User, utcnow

__all__ = [
    "AppRole",
    "AuditLog",
    "EmailProvider",
    "EmailTemplate",
    "Project",
    "ProjectMember",
    "RoleTemplate",
    "SQLModel",
    "StorageConfig",
    "User",
    "utcnow",
]
