# Kiến trúc backend Open Project

Tài liệu này mô tả riêng `apps/api`. Giao diện và route frontend nằm ở
`apps/web`, không thuộc phạm vi tài liệu này.

## 1. Tổng quan

Backend là REST API FastAPI, chạy bất đồng bộ với SQLAlchemy async và
PostgreSQL. Schema do Alembic quản lý. API phục vụ dưới tiền tố `/api/v1`, trả
JSON và dùng cookie phiên hoặc Bearer API token để xác thực.

- Điểm vào: `src/main.py`.
- Router gốc: `src/api/v1/router.py`.
- ORM: SQLAlchemy 2.x async; session cấp qua `src/infra/db/session.py`.
- Migration: `apps/api/alembic/versions/`; revision hiện tại `0009_workflow_collab`.
- Tệp upload: lưu local dưới `media/`; API phục vụ tại `/media`.
- Không có worker, queue hay websocket. Thông báo là in-app; email chỉ dùng cho
  đặt lại mật khẩu/mời tài khoản qua SMTP.

## 2. Luồng request

```text
HTTP request
  -> main.py (CORS, kiểm tra Origin cho request ghi, mount /media)
  -> /api/v1 router
  -> module router (response_model, quyền, gọi service)
  -> service (nghiệp vụ, transaction, event/notification)
  -> model SQLAlchemy
  -> PostgreSQL
```

- `get_session` mở `AsyncSession` cho mỗi request.
- `get_current_user` nhận cookie `open-project-access` hoặc Bearer API token.
- `get_api_user` chỉ nhận Bearer API token, dùng cho MCP.
- Request `POST/PUT/PATCH/DELETE` có header `Origin` phải cùng origin hoặc nằm
  trong `CORS_ORIGINS`; nếu không trả 403.

## 3. Cấu trúc thư mục

```text
apps/api/
  src/
    main.py                 # FastAPI app, middleware, mount media
    api/v1/router.py        # gom router các module
    infra/
      db/                   # Base, session, seed
      security.py           # JWT, băm mật khẩu/token
      settings.py           # cấu hình từ env/.env
      uploads.py            # lưu/xóa tệp dùng chung
      mail.py               # SMTP, template đặt lại mật khẩu
    modules/
      auth/                 # login, refresh, logout, reset mật khẩu
      users/                # hồ sơ, avatar, quản trị user, API token
      projects/             # dự án, thành viên, cấu hình GitHub
      statuses/             # trạng thái riêng từng dự án
      labels/               # nhãn theo dự án
      views/                # saved view
      tasks/                # task, comment, link, checklist, feed, watcher
      notifications/        # hộp thư in-app
      integrations/         # MCP và webhook GitHub
  alembic/                  # migration + env
  tests/                    # pytest, DB test riêng
```

Mỗi module thường có `router.py`, `schema.py`, `models.py`, `service.py`.
Router chỉ xác thực quyền, gọi service và trả DTO. Nghiệp vụ dùng chung cho
REST, MCP và webhook nằm trong service. Riêng `tasks/` có thêm `links.py`,
`checklists.py`, `feed.py`, `events.py`, `mentions.py` cho các nhóm endpoint
và helper.

## 4. Module

| Module | Trách nhiệm |
|---|---|
| `auth` | Đăng nhập, refresh, logout, token reset mật khẩu, phiên refresh |
| `users` | Tài khoản, hồ sơ, avatar, quản trị user, API token |
| `projects` | Dự án, thành viên, cấu hình repo/secret GitHub, seed trạng thái mặc định |
| `statuses` | CRUD/reorder trạng thái, xử lý task khi xóa trạng thái |
| `labels` | CRUD nhãn, gán nhãn cho task |
| `views` | Saved view chung/riêng tư, filter JSONB |
| `tasks` | CRUD task, filter, archive, comment, link, checklist, feed, watcher |
| `notifications` | Danh sách, đếm chưa đọc, đánh dấu đã đọc |
| `integrations` | MCP JSON-RPC và webhook GitHub |

## 5. Trạng thái và công việc

- `project_statuses` thuộc từng dự án; `key` cố định, `category` là
  `backlog/unstarted/started/completed/canceled`.
- Dự án mới có 4 trạng thái: Cần làm (`todo`, unstarted), Đang làm
  (`in_progress`, started), Chờ review (`review`, started), Hoàn thành
  (`done`, completed).
- `tasks.status_id` là khóa ngoại tới trạng thái; API trả thêm `status` là key
  để client hiển thị. Tạo task không có `status_id` sẽ dùng trạng thái
  `unstarted` đầu tiên.
- Xóa trạng thái còn task phải kèm trạng thái đích; không xóa trạng thái cuối
  và không xóa nhóm `unstarted`/`completed` cuối cùng.
- Số thứ tự task được cấp dưới khóa dòng `projects` để tránh trùng.
- Subtask tối đa một cấp; hạn chót con không vượt hạn chót cha.
- Archive dùng `tasks.archived_at`; mặc định danh sách ẩn task archive.
- Nghiệp vụ task dùng chung (tạo/sửa, comment, link, checklist, archive) đi qua
  `tasks/service.py`, ghi `task_events` và sinh `notifications` cho
  assigned/mentioned/commented/status_changed. Xóa task và reorder nằm ở
  router.

## 6. Dữ liệu

Các thực thể chính:

- `users`, `projects`, `project_members`.
- `project_statuses`, `labels`, `task_labels`.
- `tasks`, `task_comments`, `task_attachments`.
- `task_links`, `task_checklists`, `task_checklist_items`.
- `task_events`, `task_watchers`, `notifications`.
- `project_views`.
- `refresh_sessions`, `password_reset_tokens`, `api_tokens`.

Khóa chính dùng UUID. Quan hệ xóa dây chuyền/xóa mềm theo khóa ngoại trong
model và migration. `docs/schema.dbml` là sơ đồ tương ứng revision `0009`.

## 7. Xác thực và phân quyền

- Access/refresh token JWT nằm trong cookie `HttpOnly`; refresh token chỉ lưu
  SHA-256 trong `refresh_sessions`.
- Bearer API token dài hạn nằm trong `api_tokens`, chỉ lưu SHA-256; dùng cho
  automation/MCP.
- Endpoint dự án kiểm tra thành viên hoặc chủ sở hữu:
  - `require_project_member`: thành viên dự án.
  - `require_project_owner`: chủ sở hữu dự án.
  - `require_admin`: quản trị viên toàn hệ thống.
- Chủ dự án quản lý trạng thái, thành viên và cấu hình GitHub.
- Thành viên được tạo/sửa task, nhãn, checklist, bình luận, view của mình.
- View riêng tư chỉ người tạo thấy, kể cả chủ dự án.
- Kiểm tra quyền nằm ở API; frontend chỉ ẩn nút.

## 8. Hợp đồng API

- `docs/api-contract.md`: quy tắc, quyền, lỗi, bộ lọc, mention, thông báo.
- `docs/openapi.yaml`: OpenAPI 3.1; test `tests/test_contract_openapi.py` giữ
  contract khớp với OpenAPI FastAPI sinh ra.
- Lỗi nghiệp vụ trả `{"detail": "..."}`; lỗi validate của FastAPI giữ dạng
  mảng `detail`.
- Danh sách task lọc theo `q`, `status_id`, `label_id`, `priority`,
  `assignee_id`, `unassigned`, `due`, `due_from`, `due_to`,
  `include_archived`; mốc ngày tính theo `APP_TIMEZONE`.

## 9. MCP và GitHub

- MCP: `POST /api/v1/mcp`, JSON-RPC 2.0, trả JSON (không SSE), không lưu
  session. Tool hiện có: `list_projects`, `list_statuses`, `list_tasks`,
  `get_task`, `create_task`, `update_task`, `add_comment`, `list_members`.
  `status` nhận key trạng thái của dự án.
- GitHub webhook: xác thực HMAC-SHA256 bằng secret của dự án; `opened` tạo
  task, `edited` cập nhật, `closed` sang trạng thái nhóm `completed`,
  `reopened` sang trạng thái nhóm `unstarted`. Chống trùng theo
  `(project_id, github_issue_number)`.

## 10. Tệp và email

- Avatar: JPEG/PNG/WebP/GIF, tối đa 5 MB, lưu `media/avatars/`.
- Tệp đính kèm: PDF/ZIP/ảnh/Word/Excel, tối đa 10 MB, lưu
  `media/attachments/`; tải qua endpoint kiểm tra quyền thành viên.
- Hàm dùng chung: `src/infra/uploads.py`.
- Email dùng `smtplib` và template trong `src/templates/`; khi chưa cấu hình
  SMTP, API tạo tài khoản vẫn trả `reset_url` để gửi tay.

## 11. Test

- Bộ test nằm trong `apps/api/tests/`, dùng PostgreSQL test riêng ở cổng
  `4225` (`open_project_test`).
- `tests/conftest.py` đặt `DATABASE_URL` từ `TEST_DATABASE_URL`, chạy Alembic
  `upgrade head`, truncate bảng trước mỗi test, tạo client httpx ASGI.
- Test dùng chung một event loop (cấu hình pytest-asyncio session) và fixture
  tạo user/project/task.
- Có test contract OpenAPI, test từng module và test hồi quy cho auth, tệp
  đính kèm, subtask, GitHub, MCP.

## 12. Cấu hình và chạy

- Cấu hình đọc từ env hoặc `apps/api/.env`; mẫu ở `apps/api/.env.example`.
- Biến chính: `DATABASE_URL`, `AUTH_SECRET_KEY` (>= 32 ký tự), `CORS_ORIGINS`,
  `COOKIE_*`, `SITE_URL`, `SMTP_*`, `APP_TIMEZONE`.
- Dev bằng `make docker-dev` từ root; migration bằng `make migration-up`.
- API chạy cổng `8000`; web gọi `http://localhost:8000/api/v1`.

## 13. Giới hạn hiện tại

- Không realtime/websocket; frontend poll thông báo.
- Không có worker/queue; email thông báo và nhắc hạn chưa làm.
- Chưa có cycle/sprint, docs, dashboard, custom field (thuộc giai đoạn sau).
- Frontend được triển khai song song theo contract, không nằm trong backend.
