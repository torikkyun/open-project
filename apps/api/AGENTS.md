# Commands

- Install: `uv sync` (chạy trong `apps/api`, cần Python 3.14)
- Dev: từ root chạy `make docker-dev`; API ở `http://localhost:8000/api/v1`
- Chạy API trực tiếp: `uv run fastapi dev src/main.py --port 8000`
- Test DB: `docker compose -f docker/compose.test.yml up -d` (Postgres cổng `4225`, DB `open_project_test`)
- Test all: `uv run pytest`
- Test một file: `uv run pytest tests/test_tasks_filters.py`
- Test một case: `uv run pytest tests/test_tasks_filters.py -k "archive"`
- Test contract: `uv run pytest tests/test_contract_openapi.py`
- Lint: `uv run ruff check src tests alembic`
- Migration mới: `make migration-new message="..."` (chạy từ root)
- Apply migration: `make migration-up` (chạy từ root)
- Migration hiện tại: `make migration-current`
- Seed: `make seed` (chạy từ root)
- Format: `uv run ruff format src tests`

# Tooling

- Dùng `uv`, không dùng `pip`, `poetry` hay `pipenv`.
- Python 3.14; FastAPI, SQLAlchemy async, Alembic, PostgreSQL.
- Test: `pytest`, `pytest-asyncio`, `httpx`; DB test riêng, tự chạy Alembic.
- Lint: `ruff`. Không dùng formatter khác.
- Docker Compose nằm ở root: `docker/compose.dev.yml`, `docker/compose.test.yml`.
- Múi giờ lọc hạn dùng `APP_TIMEZONE`, mặc định `Asia/Ho_Chi_Minh`.

# Không được đụng

- `alembic/versions/*` đã commit: không sửa, không xóa, không rewrite. Tạo revision mới.
- `.venv/`, `.pytest_cache/`, `.ruff_cache/`, `__pycache__/`: file sinh tự động.
- `media/` và các thư mục `open-project-test-media-*`: dữ liệu upload, không commit.
- `.env` thật và secret: không commit, không đổi giá trị của người khác.
- `apps/web/**`: frontend do luồng khác phụ trách.
- `docs/api-contract.md`, `docs/openapi.yaml`: hợp đồng frontend; sửa contract trước khi đổi API.
- Không chạy `git push`, không tạo PR, không force-push.
- Không tự thêm dependency mới khi chưa hỏi.

# Quy ước

- Mỗi module trong `src/modules/<tên>/` gồm `router.py`, `schema.py`, `models.py`, `service.py`.
- Router mỏng: xác thực quyền, gọi service, trả `response_model`. Nghiệp vụ dùng chung nằm trong `service.py`.
- Mọi endpoint dưới `/api/v1`; ID là UUID; thời gian là ISO 8601 UTC.
- Lỗi dùng `HTTPException` với `detail` tiếng Việt; 401/403/404/409/422 đúng ngữ cảnh.
- Kiểm tra quyền ở API: `require_project_member`, `require_project_owner`, `require_admin`.
- Nghiệp vụ task dùng chung (tạo/sửa, comment, link, checklist, archive) đi qua `src/modules/tasks/service.py` để ghi `task_events` và thông báo; MCP/GitHub dùng lại service. Xóa task và reorder nằm ở router.
- Trạng thái task dùng `status_id`; không hard-code `todo`/`done`. GitHub map theo `category`, không theo key.
- Đổi schema phải có migration mới, cập nhật `docs/schema.dbml`; đổi API phải cập nhật contract và test.
- Mỗi endpoint mới cần test happy path, quyền, lỗi chính; dùng fixture trong `tests/conftest.py`.
- Không query DB trực tiếp trong router nếu nghiệp vụ đã có service.

# Definition of done

1. `uv run ruff check src tests alembic` pass.
2. `uv run pytest` pass.
3. Migration đã chạy `upgrade head`; đổi cột/bảng phải thử `downgrade` trên DB test.
4. API/schema đổi thì contract, `docs/schema.dbml`, `ARCHITECTURE.md` đã cập nhật.
5. Không phá luồng cũ: auth, project/member, task, tệp đính kèm, GitHub webhook, MCP.
6. Không thêm dependency mới nếu chưa hỏi.
7. Không chạy `git push`/tạo PR.
