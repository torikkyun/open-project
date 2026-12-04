# AGENTS.md — Backend

Quy ước cho mọi thay đổi trong `apps/api`. Chạy mọi lệnh từ thư mục gốc repo.

## Lệnh

```bash
make docker-dev            # build + chạy Postgres + API: http://localhost:8000/docs
make docker-down           # tắt stack, giữ volume DB
make psql                  # psql vào service postgres
make test                  # pytest trên Postgres (service postgres-test)
make lint                  # ruff check + format --check
make fmt                   # ruff format
make migration-new message="..."   # sinh revision
make migration-up                  # upgrade head
make migration-current             # revision hiện tại
make migration-history             # lịch sử
make migration-down revision=<id>
make seed                  # admin + role template + cấu hình mặc định
```

Chạy trên host (không bắt buộc): `uv sync` → `uv run fastapi dev src/main.py`,
`uv run pytest`, `uv run ruff check src tests`.

Lần đầu dựng máy: `make docker-dev` → `make migration-up` → `make seed`.

## Stack và quy ước

- Python 3.14, FastAPI, SQLModel/SQLAlchemy (sync), Alembic, PostgreSQL 18, uv;
  pytest, httpx, ruff. Dev runtime bằng Docker.
- Layout: `src/core` (config, db, security), `src/infra/db` (metadata, seed),
  `src/modules/<tên>/{models,schemas,router,service}.py`.
- ID: UUID v4 (`uuid4`) cho mọi khóa chính/ngoại; API nhận và trả UUID dạng chuỗi.
- Đổi API (route, schema, mã lỗi) → cập nhật `docs/api-contract.md` trong cùng commit.
  Đây là hợp đồng để frontend code song song; OpenAPI: `GET /openapi.json`.
- Router mỏng: validate input → gọi service → trả `response_model`.
  Query và nghiệp vụ nằm trong `service.py`, không query trong router.
- Model mới phải import ở `src/infra/db/base.py`; router mới đăng ký ở `src/main.py`.
- Đổi schema: sửa model → `make migration-new` → review file sinh ra → `make migration-up`.
  Không dựa vào `create_all` ngoài test.
- Cấu hình qua `src/core/config.py` + env; không hardcode secret hay host DB.
- Lỗi: `HTTPException` với đúng mã 400/401/403/404/409.
- Test đặt trong `tests/`, chạy trên Postgres `postgres-test`; `tests/conftest.py` từ chối
  DB không có hậu tố `_test`.
- Thêm dependency: `uv add <pkg>` (dev: `uv add --group dev <pkg>`), rồi `make docker-dev`
  để rebuild image.

## Không đụng

- `alembic/versions/*` đã commit: tạo revision mới, không sửa/xoá.
- `uv.lock` (do uv sinh), `.env` thật, `__pycache__`, `.venv`, cache, build output.
- Code ngoài phạm vi yêu cầu và app khác trong repo.
- Không tự commit, push, force-push hay tạo PR khi chưa được yêu cầu.

## Definition of Done

1. `make lint` pass.
2. `make test` pass; logic mới có test happy path + lỗi chính.
3. Đổi model → có migration mới, `make migration-up` sạch, `make seed` vẫn chạy.
4. `make docker-dev` boot; `/docs` trả 200; login admin OK.
5. Đổi API → `docs/api-contract.md` đã cập nhật.
6. Cập nhật `AGENTS.md`/`ARCHITECTURE.md` khi quy ước hoặc kiến trúc đổi.
7. Không commit secret hay file sinh ra ngoài ý muốn.
