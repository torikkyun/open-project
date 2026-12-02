# Kiến trúc Backend

## Stack

REST API async: FastAPI + SQLAlchemy 2 async + PostgreSQL, schema do Alembic quản lý.
Auth dùng cookie phiên HttpOnly và Bearer API token băm trong DB. Media lưu local;
email qua SMTP; thông báo in-app. Không worker/queue/websocket trừ khi dự án thêm.

## Luồng request

```text
HTTP -> main.py (CORS, chặn Origin lạ, mount /media)
     -> /api/v1 router
     -> module router (auth, response_model)
     -> service (nghiệp vụ, transaction, event)
     -> SQLAlchemy model -> PostgreSQL
```

## Cấu trúc

```text
src/main.py                 app, middleware, static media
src/api/v1/router.py        gom router các module
src/infra/                  db, security, settings, uploads, mail
src/modules/<tên>/          router, schema, models, service
alembic/                    migration + env
tests/                      unit, integration, e2e, support
```

## Tầng

- **router**: xác thực, phân quyền, validate, gọi service, trả DTO.
- **service**: nghiệp vụ dùng chung, transaction, event/notification; REST,
  webhook và MCP đều gọi lại đây, không lặp logic trong router.
- **models**: mapping SQLAlchemy, constraint, quan hệ, cascade.
- **infra**: config, DB session, security, lưu file, email.

## Auth và phân quyền

- Access/refresh JWT nằm trong cookie HttpOnly; DB chỉ lưu hash token.
- Bearer API token lưu dạng hash, dùng cho automation/MCP.
- Phân quyền ở API: helper member/owner/admin; tài nguyên riêng tư chỉ
  người tạo/chủ sở hữu thấy.
- Request ghi kiểm tra `Origin`; CORS dùng allowlist rõ ràng.
- Token phải kiểm tra type, độ mạnh secret và có `jti` để không trùng khi tạo
  trong cùng một giây.

## Dữ liệu và API

- Khóa chính UUID; thời gian UTC; response ISO 8601.
- Dùng khóa ngoại/ID (ví dụ `status_id`) thay vì hard-code key.
- Hoàn thành task cha đưa các task con đang hoạt động sang cùng trạng thái;
  task con tạo dưới cha đã hoàn thành nhận trạng thái của cha.
- Số task gốc theo bộ đếm dự án; task con dùng dải số riêng để giữ unique và
  thứ tự tạo, còn mã hiển thị của con do frontend ghép từ mã cha và thứ tự con.
- Cascade/restrict của FK phải có chủ đích và có test xóa.
- Lỗi nghiệp vụ trả `{"detail": "..."}`; lỗi validate giữ mảng của FastAPI.
- Contract API nằm trong `docs/` và được test với OpenAPI sinh ra.
- Integration tùy chọn dùng lại service và xác thực chữ ký đầu vào.

## Tệp và email

- Upload lưu dưới `media/`; whitelist MIME và giới hạn dung lượng.
- Avatar công khai; tệp riêng tải qua endpoint có auth. Tên file ngẫu nhiên,
  chặn path traversal.
- SMTP không được block event loop; email tài khoản gửi bằng background task.
  Không log token, mật khẩu hay secret.

## Test

- `tests/unit`: hàm thuần/schema, không DB, không app.
- `tests/integration`: ASGI + PostgreSQL thật; truncate trước mỗi test.
- `tests/e2e`: `uvicorn` thật qua TCP, cổng động, dùng chung DB test, chạy tuần tự.
- Fixture: `client`, `auth_client`, `admin_client`, `db_session`, email outbox;
  `tests/support/db.py` chạy Alembic và truncate bảng.
- Coverage unit + integration ≥ 85%; e2e chỉ kiểm tra hành vi, không tính coverage.

## Cấu hình và giới hạn

- Env chính: `DATABASE_URL`, `AUTH_SECRET_KEY` (≥ 32 ký tự), `CORS_ORIGINS`,
  `COOKIE_*`, `SITE_URL`, `SMTP_*`, `APP_TIMEZONE`.
- Mặc định không realtime/worker: thông báo poll, email best-effort.
- Muốn scale ngang cần rate limit/cache dùng chung nếu bổ sung sau này.
