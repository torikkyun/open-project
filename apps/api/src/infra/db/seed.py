from sqlalchemy import select

from src.core.config import settings
from src.core.db import SessionLocal
from src.core.security import hash_password
from src.modules.email.models import EmailProvider, EmailTemplate
from src.modules.email.service import VERIFY_EMAIL_SAMPLE
from src.modules.roles.models import RoleTemplate
from src.modules.storage.models import StorageConfig
from src.modules.users.models import AppRole, User

ROLE_TEMPLATES = [
    {
        "key": "owner",
        "name": "Owner",
        "description": "Toàn quyền trong dự án",
        "permissions": [
            "project.member.invite",
            "project.member.remove",
            "project.settings.edit",
            "project.archive",
            "task.create",
            "task.edit",
            "task.delete",
            "file.upload",
            "file.delete",
            "comment.create",
        ],
    },
    {
        "key": "manager",
        "name": "Manager",
        "description": "Quản lý thành viên và công việc",
        "permissions": [
            "project.member.invite",
            "task.create",
            "task.edit",
            "file.upload",
            "comment.create",
        ],
    },
    {
        "key": "member",
        "name": "Member",
        "description": "Làm việc trong dự án",
        "permissions": ["task.create", "task.edit", "file.upload", "comment.create"],
    },
    {
        "key": "viewer",
        "name": "Viewer",
        "description": "Chỉ xem",
        "permissions": [],
    },
]


def seed() -> None:
    with SessionLocal() as session:
        admin = session.scalar(
            select(User).where(User.email == settings.admin_email.lower())
        )
        if admin is None:
            session.add(
                User(
                    email=settings.admin_email.lower(),
                    full_name="Admin",
                    password_hash=hash_password(settings.admin_password),
                    app_role=AppRole.SUPERADMIN,
                )
            )

        for spec in ROLE_TEMPLATES:
            if (
                session.scalar(
                    select(RoleTemplate).where(RoleTemplate.key == spec["key"])
                )
                is None
            ):
                session.add(RoleTemplate(is_system=True, **spec))

        if session.scalar(select(StorageConfig)) is None:
            session.add(StorageConfig())

        if session.scalar(select(EmailProvider)) is None:
            session.add(EmailProvider())

        if session.get(EmailTemplate, "verify_email") is None:
            session.add(
                EmailTemplate(
                    key="verify_email",
                    subject="Xác minh email của bạn",
                    body_html=VERIFY_EMAIL_SAMPLE,
                )
            )

        session.commit()


if __name__ == "__main__":
    seed()
    print("seed done")
