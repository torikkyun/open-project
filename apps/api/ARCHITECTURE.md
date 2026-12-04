# ARCHITECTURE.md — Backend

Một process FastAPI, REST JSON, PostgreSQL. Không cache, không queue.

## Luồng request

`client → router (deps xác thực) → service → SQLModel/session → Postgres`

Router chỉ lo HTTP: validate, gọi service, trả `response_model`. Service giữ nghiệp vụ
và là nơi duy nhất query DB.

## Layout

```
apps/api/
  src/main.py        tạo app, CORS, đăng ký router
  src/core/          config (pydantic-settings), db (engine/session), security (JWT, hash)
  src/infra/db/      base.py gom model cho Alembic, seed.py tạo dữ liệu nền
  src/modules/<tên>/ models.py, schemas.py, router.py, service.py
  alembic/           env.py + versions/
  tests/             conftest.py + test_*.py
```

Phụ thuộc một chiều: `modules → core/infra`. `core` không import `modules`.

## DB và migration

- Postgres là DB duy nhất khi chạy thật; driver `psycopg` (sync).
- Khóa chính/ngoại là UUID v4 (`uuid.UUID`, `default_factory=uuid4`); API trao đổi dạng chuỗi.
  Bảng `email_provider` và `storage_config` là singleton, service lấy dòng đầu tiên.
- Một metadata SQLModel. Mọi model phải import trong `src/infra/db/base.py`, nếu không
  Alembic không thấy bảng.
- Alembic lấy URL từ `src/core/config.py` (`settings.database_url`). Sửa schema =
  sửa model → migration mới → `upgrade head`. Migration đã commit là lịch sử, không sửa.
- `src/infra/db/seed.py` tạo admin, role template và các cấu hình singleton; idempotent.

## Config và auth

- `Settings` đọc env/.env: `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
- Auth JWT HS256 qua header `Authorization: Bearer`; mật khẩu hash scrypt.
- `AppRole` (user/admin/superadmin) cho quyền hệ thống; `RoleTemplate` cho quyền
  trong từng dự án.

## Môi trường dev

- `docker/compose.dev.yml`: `postgres` (Postgres 18, volume, healthcheck), `dbx`
  (giao diện DB, host `4224`) và `api-dev` (build `dockerfile.dev`, `env_file` `.env`,
  bind mount `src`/`alembic`/`tests`, `fastapi dev` reload, host `8000`).
- `docker/compose.test.yml`: `postgres-test` (DB test, không volume, host `5434`), cùng
  project `open-project` nên chung network mặc định với `api-dev`.
- `api-dev` lấy `DATABASE_URL` từ `apps/api/.env`, trỏ `postgres:5432` bên trong compose.

## Test

- pytest + FastAPI TestClient chạy trên Postgres `postgres-test` qua `TEST_DATABASE_URL`.
  `tests/conftest.py` từ chối DB không có hậu tố `_test`, rồi drop/create schema mỗi session.
- `make test` tự bật `postgres-test` từ `docker/compose.test.yml`; cần `api-dev` đang
  chạy (`make docker-dev`).
- Schema test tạo bằng metadata, không qua Alembic; migration vẫn phải smoke riêng.
- Hợp đồng frontend: `docs/api-contract.md`; OpenAPI: `GET /openapi.json`.

## Giới hạn hiện tại

- Sync, một process; không queue/cache/service ngoài. File/media lưu local.
- Chưa có test rollback migration tự động.
