# Backend Guide

## Lệnh

- Cài: `uv sync`
- Dev: `make docker-dev` (root) hoặc `uv run fastapi dev src/main.py`
- DB test: `docker compose -f docker/compose.test.yml up -d`
- Test: `uv run pytest` (unit + integration + e2e)
  - unit (không cần DB): `uv run pytest tests/unit`
  - integration (ASGI + DB): `uv run pytest tests/integration`
  - e2e (server thật + DB): `uv run pytest tests/e2e`
- Coverage: `uv run pytest tests/unit tests/integration --cov=src --cov-report=term-missing`
- Lint/format: `uv run ruff check src tests alembic` / `uv run ruff format src tests`
- Migration: `make migration-new message="..."`, `make migration-up`, `make migration-current`
- Seed: `make seed`

## Stack và quy ước

- Chỉ dùng `uv`; Python 3.14; FastAPI, SQLAlchemy async, Alembic, PostgreSQL;
  pytest, httpx, ruff.
- Module: `src/modules/<tên>/{router,schema,models,service}.py`.
- Router mỏng: auth → service → `response_model`. Nghiệp vụ nằm trong `service.py`.
- Nghiệp vụ dùng chung cho REST/webhook/MCP đi qua service; ghi event/notification tại đó.
- Không query DB trong router nếu đã có service.
- Endpoint dưới `/api/v1`; ID là UUID; thời gian ISO 8601 UTC.
- Lỗi: `HTTPException` với `detail` cho người dùng; dùng đúng 401/403/404/409/422.
- Phân quyền ở API, không ở UI; tái dùng helper member/owner/admin.
- Đổi schema: tạo Alembic revision mới + docs. Đổi API: cập nhật contract + test trước.
- Endpoint mới cần test happy path, quyền và lỗi chính; dùng fixture trong
  `tests/integration/conftest.py`.
- Không tự thêm dependency, push, tạo PR hay force-push khi chưa được yêu cầu.

## Không đụng

- `alembic/versions/*` đã commit: tạo revision mới, không rewrite.
- `.venv/`, cache, `__pycache__/`, `media/`, build output.
- `.env`/secret thật, app khác và contract ngoài phạm vi yêu cầu.

## Definition of done

1. `uv run ruff check src tests alembic` pass.
2. `uv run pytest` pass (unit + integration + e2e).
3. Coverage unit + integration ≥ 85%.
4. Migration `upgrade head`; đổi cột/bảng phải test `downgrade` trên DB test.
5. Contract, schema docs và `ARCHITECTURE.md` cập nhật khi API/schema đổi.
6. Không regression auth, phân quyền, file, webhook và integration.
