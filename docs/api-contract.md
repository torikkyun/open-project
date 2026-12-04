# API contract

Hợp đồng giữa backend và frontend. Đổi route, schema, mã lỗi → cập nhật file này
trong cùng commit. OpenAPI máy đọc: `GET /openapi.json`, UI: `/docs`.

## Quy ước

- Base URL dev: `http://localhost:8000`. JSON UTF-8.
- Auth: `Authorization: Bearer <jwt>` trừ `POST /auth/login`. Thiếu/sai token → `401`.
- Endpoint `/admin/*` yêu cầu `superadmin`, còn lại → `403`.
- Khoá (`id`, `*_id`) là chuỗi UUID v4.
- Thời gian ISO 8601 UTC (`2026-12-04T02:00:00Z`).
- Lỗi: `{"detail": "..."}`; sai kiểu dữ liệu → `422` (body FastAPI mặc định).

## Auth

### POST /auth/login

```json
{"email": "admin@gmail.com", "password": "admin"}
```

`200` → `{"access_token": "<jwt>", "token_type": "bearer"}`. Sai mật khẩu/tài khoản
→ `401`; tài khoản bị khoá → `403`.

### GET /auth/me

`200` →

```json
{"id": "<uuid>", "email": "admin@gmail.com", "full_name": "Admin", "app_role": "superadmin"}
```

## Users (superadmin)

### GET /admin/users?q=&app_role=&active=

`app_role`: `user|admin|superadmin`. `200` → mảng:

```json
[{"id": "<uuid>", "email": "a@b.c", "full_name": "A", "app_role": "user",
  "is_active": true, "created_at": "...", "project_count": 0}]
```

### PATCH /admin/users/{user_id}

Body `{"is_active": false, "app_role": "admin"}` (cả hai tuỳ chọn) → `200` như trên.
Tự sửa chính mình → `400`.

### GET /admin/users/{user_id}/projects

`200` → mảng membership:

```json
[{"project_id": "<uuid>", "project_name": "Alpha", "role_template_id": "<uuid>",
  "role_key": "owner", "role_name": "Owner", "joined_at": "..."}]
```

### PUT /admin/users/{user_id}/projects/{project_id}

Body `{"role_template_id": "<uuid>"}` → `200` membership như trên.
User/project không tồn tại → `404`; role không tồn tại → `400`.

### DELETE /admin/users/{user_id}/projects/{project_id}

`204`. Không có membership → `404`.

## Roles (superadmin)

### GET /admin/roles

`200` →

```json
[{"id": "<uuid>", "key": "owner", "name": "Owner", "description": "",
  "permissions": ["task.create"], "is_system": true}]
```

### POST /admin/roles

Body `{"key": "reviewer", "name": "Reviewer", "description": "", "permissions": []}`
→ `201` Role. Trùng `key` → `409`.

### PATCH /admin/roles/{role_id}

Body `{"name": "Reviewer 2"}` (các field tuỳ chọn) → `200` Role. Không tồn tại → `404`.

### DELETE /admin/roles/{role_id}

`204`. Role hệ thống hoặc đang được dùng → `400`.

## Projects (superadmin)

### GET /admin/projects?q=

`200` →

```json
[{"id": "<uuid>", "name": "Alpha", "slug": "alpha", "owner_id": "<uuid>",
  "owner_email": "a@b.c", "storage_quota_mb": null, "member_count": 1,
  "created_at": "...", "archived_at": null}]
```

### GET /admin/projects/stats

`200` →

```json
{"total": 1, "active": 1, "archived": 0, "memberships": 1,
 "avg_members_per_project": 1.0}
```

## Storage (superadmin)

`GET /admin/storage` → `200`:

```json
{"driver": "local", "allowed_mime": [], "max_file_mb": 50,
 "default_quota_mb": 1024, "s3": {}}
```

`PUT /admin/storage` cùng shape (mọi field có default) → `200`. Cấu hình là singleton.

## Email (superadmin)

### GET /admin/email/templates

`200` → `[{"key": "verify_email", "subject": "...", "body_html": "...", "updated_at": "..."}]`

### GET|PUT /admin/email/templates/{key}

`PUT` body `{"subject": "...", "body_html": "..."}` → `200` template. Không tồn tại
khi GET → `404`; PUT tạo mới nếu chưa có.

### GET /admin/email/provider

`200` →

```json
{"driver": "smtp", "host": "", "port": 587, "username": "", "from_email": "",
 "use_tls": true, "enabled": false, "has_secret": false}
```

### PUT /admin/email/provider

Body như trên, thêm `secret: string|null`; `null` giữ secret cũ. Response `EmailProviderRead`,
không bao giờ trả secret.

### POST /admin/email/test

Body `{"to": "a@b.c"}` → `204`. Provider chưa bật, thiếu host, hoặc thiếu mật khẩu đã
lưu → `400`; SMTP lỗi → `502`. `port` 465 dùng TLS ngầm (công tắc TLS bị bỏ qua),
port khác dùng STARTTLS khi bật TLS.

## Audit (superadmin)

### GET /admin/audit?actor_id=&action=&entity_type=&limit=50&offset=0

`limit` trong khoảng 1..200, `offset` >= 0; ngoài khoảng → `422` (validate của FastAPI).
`200` →

```json
[{"id": "<uuid>", "actor_id": "<uuid>|null", "actor_email": "a@b.c|null",
  "action": "user.update", "entity_type": "user", "entity_id": "<string>",
  "meta": {}, "ip": "127.0.0.1", "created_at": "..."}]
```

`entity_id` là chuỗi: UUID, key, hoặc `"<project_id>:<user_id>"`.
