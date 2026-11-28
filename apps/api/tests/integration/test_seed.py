from sqlalchemy import select

from src.infra.db import seed
from src.modules.users.models import User


async def test_create_admin_is_idempotent(db_session):
    await seed.create_admin("seed-admin@example.com", "Seed Admin", "Seed@12345678")

    admins = (await db_session.scalars(select(User).where(User.role == "admin"))).all()
    assert len(admins) == 1
    assert admins[0].email == "seed-admin@example.com"

    await seed.create_admin("other-admin@example.com", "Other", "Seed@12345678")
    admins = (await db_session.scalars(select(User).where(User.role == "admin"))).all()
    assert len(admins) == 1
