"""Dựng lại dữ liệu nền cho e2e trình duyệt (apps/web/e2e) trên PostgreSQL test.

Chạy từ apps/api: uv run python -m tests.support.e2e_web

Xoá sạch bảng nghiệp vụ rồi tạo ba tài khoản cố định. Lặp lại an toàn sau mỗi lần
`pnpm test:e2e`, nên test trình duyệt luôn thấy đúng dữ liệu như backend test.
"""

import asyncio
import os

import tests.conftest  # noqa: F401  # đặt DATABASE_URL = TEST_DATABASE_URL, kiểm tra hậu tố _test
from tests.helpers import create_user
from tests.support.db import run_migrations, truncate_all

ADMIN_EMAIL = os.getenv("E2E_ADMIN_EMAIL", "e2e@example.com")
ADMIN_PASSWORD = os.getenv("E2E_ADMIN_PASSWORD", "E2e@12345678")
MEMBER_EMAIL = os.getenv("E2E_MEMBER_EMAIL", "e2e-member@example.com")
MEMBER_PASSWORD = os.getenv("E2E_MEMBER_PASSWORD", "E2e@12345678")
OUTSIDER_EMAIL = os.getenv("E2E_OUTSIDER_EMAIL", "e2e-outsider@example.com")
OUTSIDER_PASSWORD = os.getenv("E2E_OUTSIDER_PASSWORD", "E2e@12345678")


async def seed() -> None:
    await truncate_all()
    await create_user(
        ADMIN_EMAIL, password=ADMIN_PASSWORD, role="admin", full_name="E2E Admin"
    )
    await create_user(
        MEMBER_EMAIL, password=MEMBER_PASSWORD, role="employee", full_name="E2E Member"
    )
    # Nhân viên không thuộc dự án nào: dùng cho kiểm tra phân quyền.
    await create_user(
        OUTSIDER_EMAIL,
        password=OUTSIDER_PASSWORD,
        role="employee",
        full_name="E2E Outsider",
    )


if __name__ == "__main__":
    # Alembic gọi asyncio.run bên trong, nên phải chạy migration ngoài event loop.
    run_migrations()
    asyncio.run(seed())
    print(f"e2e web seed ok: {ADMIN_EMAIL}, {MEMBER_EMAIL}, {OUTSIDER_EMAIL}")
