# Hợp đồng API M1

Phiên bản: `M1`  
Trạng thái: đóng băng cho frontend song song  
Base URL: `/api/v1`  
OpenAPI máy đọc: [`openapi.yaml`](./openapi.yaml)

Tài liệu này là nguồn chốt cho frontend M1. Backend phải khớp. Khi cần đổi
hình dạng dữ liệu sau khi frontend bắt đầu, sửa tài liệu này và
`openapi.yaml` trước, chỉ thêm trường mới; không đổi tên hay bỏ trường đã có.

## 1. Chung

- Nội dung JSON, trừ tải tệp.
- ID là UUID dạng chuỗi.
- Thời gian là ISO 8601 có múi giờ, backend trả UTC.
- Ngày làm việc cho bộ lọc tính theo `APP_TIMEZONE`, mặc định
  `Asia/Ho_Chi_Minh`.
- Xác thực: cookie `open-project-access` (trình duyệt) hoặc
  `Authorization: Bearer op_...` (API token).
- Request thay đổi dữ liệu có header `Origin` phải cùng origin hoặc nằm trong
  `CORS_ORIGINS`; nếu không trả 403.
- Danh sách trả mảng JSON, không bọc `items`. Phân trang bằng `offset` và
  `limit`.

### Lỗi

| Mã | Dạng | Khi nào |
|---|---|---|
| 400 | `{"detail": "..."}` | Payload không đọc được |
| 401 | `{"detail": "..."}` | Thiếu/sai phiên hoặc token |
| 403 | `{"detail": "..."}` | Không đủ quyền, sai origin |
| 404 | `{"detail": "..."}` | Không tồn tại hoặc không phải thành viên |
| 409 | `{"detail": "..."}` | Trùng tên, trùng liên kết, xung đột |
| 415 | `{"detail": "..."}` | Sai loại tệp |
| 422 | `{"detail": ...}` | Dữ liệu sai; lỗi validate của FastAPI là mảng |
| 413 | `{"detail": "..."}` | Tệp quá lớn |
| 204 | không body | Xóa, đánh dấu đã đọc, đăng nhập |

Lỗi nghiệp vụ dùng `detail` là chuỗi tiếng Việt. Frontend hiển thị nguyên văn.

## 2. Tài khoản và dự án hiện có

Giữ nguyên, không đổi hình dạng:

- `POST /auth/login` 204, `POST /auth/refresh` 204, `POST /auth/logout` 204.
- `POST /auth/password-reset` 204, `POST /auth/password-reset/confirm` 204.
- `GET /users/me`, `PATCH /users/me`, `POST /users/me/avatar`.
- `GET/POST/PATCH/DELETE /users...` cho quản trị viên.
- `GET/POST /projects`, `GET/PATCH/DELETE /projects/{project_id}`.
- `GET /projects/{project_id}/members`,
  `GET /projects/{project_id}/members/candidates`,
  `POST /projects/{project_id}/members`,
  `DELETE /projects/{project_id}/members/{user_id}`.
- `GET /projects/{project_id}/tasks/{task_id}/attachments`,
  `POST` cùng path, `GET .../attachments/{attachment_id}/download`,
  `DELETE .../attachments/{attachment_id}`.

`UserRead`:

```json
{
  "id": "uuid",
  "email": "a@example.com",
  "full_name": "Nguyễn Văn A",
  "avatar_url": "https://...",
  "role": "admin",
  "is_active": true,
  "created_at": "2026-01-01T00:00:00Z"
}
```

`ProjectRead`:

```json
{
  "id": "uuid",
  "name": "Open Project",
  "project_key": "OP",
  "description": "Mô tả",
  "owner_id": "uuid",
  "github_repo": null,
  "github_webhook_enabled": false,
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

`ProjectSummary`:

```json
{ "id": "uuid", "name": "Open Project", "project_key": "OP" }
```

## 3. Trạng thái công việc

### 3.1 Đối tượng

```json
{
  "id": "uuid",
  "project_id": "uuid",
  "key": "review",
  "name": "Chờ review",
  "color": "#f59e0b",
  "category": "started",
  "position": 2,
  "created_at": "2026-01-01T00:00:00Z"
}
```

`category`:

- `backlog`: chưa lên kế hoạch.
- `unstarted`: sẽ làm.
- `started`: đang làm.
- `completed`: xong.
- `canceled`: bỏ.

Dự án mới có 4 trạng thái mặc định, theo thứ tự:

| key | name | category | color |
|---|---|---|---|
| `todo` | Cần làm | `unstarted` | `#6b7280` |
| `in_progress` | Đang làm | `started` | `#3b82f6` |
| `review` | Chờ review | `started` | `#f59e0b` |
| `done` | Hoàn thành | `completed` | `#22c55e` |

`key` do server sinh, không đổi sau khi tạo. Tên trùng (không phân biệt hoa
thường) trong cùng dự án trả 409.

### 3.2 Endpoint

| Method | Path | Quyền | Mã thành công |
|---|---|---|---|
| GET | `/projects/{project_id}/statuses` | thành viên | 200 |
| POST | `/projects/{project_id}/statuses` | chủ dự án | 201 |
| PATCH | `/projects/{project_id}/statuses/{status_id}` | chủ dự án | 200 |
| DELETE | `/projects/{project_id}/statuses/{status_id}?move_to_status_id=uuid` | chủ dự án | 204 |
| POST | `/projects/{project_id}/statuses/reorder` | chủ dự án | 204 |

Tạo:

```json
{ "name": "Chờ review", "category": "started", "color": "#f59e0b" }
```

`color` mặc định `#6b7280`. `position` tự cuối danh sách.

Sửa: `name`, `color`, `category`, `position` (đều optional).

Xóa: nếu còn task phải gửi `move_to_status_id`; task được chuyển trước khi
xóa. Không xóa trạng thái cuối cùng; không xóa trạng thái `unstarted` hoặc
`completed` cuối cùng. Vi phạm trả 422.

Đổi thứ tự:

```json
{ "ordered_ids": ["uuid", "uuid"] }
```

Phải gửi đủ toàn bộ trạng thái của dự án, không trùng.

## 4. Nhãn

```json
{
  "id": "uuid",
  "project_id": "uuid",
  "name": "bug",
  "color": "#ef4444",
  "created_at": "2026-01-01T00:00:00Z"
}
```

| Method | Path | Quyền | Mã |
|---|---|---|---|
| GET | `/projects/{project_id}/labels` | thành viên | 200 |
| POST | `/projects/{project_id}/labels` | thành viên | 201 |
| PATCH | `/projects/{project_id}/labels/{label_id}` | thành viên | 200 |
| DELETE | `/projects/{project_id}/labels/{label_id}` | thành viên | 204 |

Tạo/sửa: `{ "name": "bug", "color": "#ef4444" }`. Tên trùng trong dự án trả
409. Xóa nhãn tự gỡ khỏi mọi task, không xóa task.

## 5. Công việc

### 5.1 Đối tượng

```json
{
  "id": "uuid",
  "project_id": "uuid",
  "parent_task_id": null,
  "task_number": 12,
  "title": "Làm trang đăng nhập",
  "description": "Mô tả",
  "status_id": "uuid",
  "status": "in_progress",
  "priority": "high",
  "start_at": "2026-01-01T00:00:00Z",
  "due_at": "2026-01-03T00:00:00Z",
  "assignee_id": "uuid",
  "reporter_id": "uuid",
  "position": 12.0,
  "created_by": "uuid",
  "archived_at": null,
  "labels": [
    {
      "id": "uuid",
      "project_id": "uuid",
      "name": "bug",
      "color": "#ef4444",
      "created_at": "2026-01-01T00:00:00Z"
    }
  ],
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

- `status` là key để hiển thị/lọc; `status_id` là khóa để ghi.
- `task_number` duy nhất trong dự án: công việc gốc dùng dãy 1, 2, 3…
  (kể cả công việc đã archive; số đã xóa không được dùng lại); công việc con
  dùng dải riêng từ 1000000000, không tiêu số của công việc gốc. Số con tăng
  theo thứ tự tạo trong dự án.
- Frontend ghép mã công việc gốc từ tiền tố rút gọn của `project_key` và
  `task_number` (ví dụ `OP-12`); mã con ghép mã cha với thứ tự con theo
  `task_number` (ví dụ `OP-12-1`). API không trả trường `identifier`; thứ tự
  này có thể thay đổi khi xóa hoặc không tải đủ các công việc con.
- `priority`: `none`, `low`, `medium`, `high`, `highest`.
- `archived_at` khác null nghĩa là đã archive.

`TaskCreate`:

```json
{
  "title": "Bắt buộc",
  "description": null,
  "status_id": null,
  "priority": "none",
  "start_at": null,
  "due_at": null,
  "assignee_id": null,
  "reporter_id": null,
  "parent_task_id": null,
  "label_ids": []
}
```

Bỏ `status_id` thì dùng trạng thái `unstarted` đầu tiên; không có thì trạng
thái đầu tiên. `label_ids` phải là nhãn cùng dự án.

`TaskUpdate`: mọi trường của `TaskCreate` trừ `parent_task_id`, đều optional.
`label_ids` thay toàn bộ tập nhãn.

### 5.2 Endpoint

| Method | Path | Quyền | Mã |
|---|---|---|---|
| GET | `/projects/{project_id}/tasks` | thành viên | 200 |
| POST | `/projects/{project_id}/tasks` | thành viên | 201 |
| GET | `/projects/{project_id}/tasks/{task_id}` | thành viên | 200 |
| PATCH | `/projects/{project_id}/tasks/{task_id}` | thành viên | 200 |
| DELETE | `/projects/{project_id}/tasks/{task_id}` | thành viên | 204 |
| POST | `/projects/{project_id}/tasks/reorder` | thành viên | 204 || POST | `/projects/{project_id}/tasks/{task_id}/archive` | thành viên | 200 |
| POST | `/projects/{project_id}/tasks/{task_id}/unarchive` | thành viên | 200 |
| GET | `/tasks/mine` | chính mình | 200 |

`GET /tasks/mine` trả `MyTaskRead`: toàn bộ trường của `TaskRead` cộng:

```json
{
  "project": { "id": "uuid", "name": "Open Project", "project_key": "OP" }
}
```

Thứ tự: `due_at` tăng dần, null cuối; sau đó `position`, `created_at`.

`POST .../tasks/reorder` phải gửi đủ toàn bộ task cùng cấp đang hoạt động
(không tính task đã archive); danh sách thiếu hoặc thừa trả 422.

Hoàn thành cha: khi `PATCH` công việc cha sang trạng thái có
`category = "completed"`, API đặt mọi công việc con đang hoạt động sang cùng
`status_id`, ghi event `status_changed` và thông báo cho watcher của từng công
việc con. Task con đã archive không bị đổi. Tạo công việc con dưới cha đã hoàn
thành thì công việc con nhận trạng thái của cha. Mở lại cha không mở lại con.

### 5.3 Bộ lọc danh sách

Query của `GET /projects/{project_id}/tasks`:

| Tên | Kiểu | Nghĩa |
|---|---|---|
| `q` | string | Tìm trong tiêu đề + mô tả, không phân biệt hoa thường |
| `status_id` | UUID lặp | Một hoặc nhiều trạng thái |
| `label_id` | UUID lặp | Có một trong các nhãn |
| `priority` | enum lặp | Một trong các ưu tiên |
| `assignee_id` | UUID lặp | Một trong các người thực hiện |
| `unassigned` | bool | Gồm task chưa có người |
| `due` | enum | `overdue`, `today`, `week`, `none` |
| `due_from` | datetime | Hạn từ mốc này |
| `due_to` | datetime | Hạn đến mốc này |
| `include_archived` | bool | Mặc định false |
| `parent_task_id` | UUID | Chỉ task con của task này |
| `offset` | int >= 0 | Mặc định 0 |
| `limit` | int 1..100 | Mặc định 50 |

Quy tắc:

- AND giữa các nhóm khác nhau; OR trong cùng nhóm (`status_id`,
  `label_id`, `priority`, `assignee_id`).
- `unassigned=true` được OR với `assignee_id`.
- `due` tính theo `APP_TIMEZONE`:
  - `overdue`: `due_at` trước thời điểm hiện tại.
  - `today`: cùng ngày địa phương hôm nay.
  - `week`: từ hôm nay đến hết 7 ngày tới.
  - `none`: `due_at` null.
- `q` escape `%` và `_`; giới hạn 200 ký tự.
- Sắp xếp cố định: `parent_task_id`, `position`, `created_at`.

## 6. Liên kết công việc

`kind`: `blocks`, `relates`, `duplicates`. Một cặp task chỉ có một liên kết
cùng loại, kể cả đảo chiều. Không tự nối.

```json
{
  "id": "uuid",
  "source_task_id": "uuid",
  "target_task_id": "uuid",
  "kind": "blocks",
  "direction": "outgoing",
  "task": {
    "id": "uuid",
    "task_number": 13,
    "title": "Task bị chặn",
    "status_id": "uuid",
    "status": "todo",
    "priority": "none",
    "assignee_id": null,
    "due_at": null
  },
  "created_at": "2026-01-01T00:00:00Z"
}
```

`task` là phía còn lại so với task trong path. `direction` là hướng nhìn từ
task trong path: `outgoing` (task này là source) hoặc `incoming` (task này là
target).

| Method | Path | Mã |
|---|---|---|
| GET | `/projects/{project_id}/tasks/{task_id}/links` | 200 |
| POST | `/projects/{project_id}/tasks/{task_id}/links` | 201 |
| DELETE | `/projects/{project_id}/tasks/{task_id}/links/{link_id}` | 204 |

Tạo: `{ "target_task_id": "uuid", "kind": "blocks" }`. Target phải cùng dự
án. Trùng cặp cùng loại trả 409. Tự nối trả 422.

## 7. Checklist

```json
{
  "id": "uuid",
  "task_id": "uuid",
  "title": "Kiểm tra phát hành",
  "position": 0.0,
  "items": [
    {
      "id": "uuid",
      "checklist_id": "uuid",
      "content": "Chạy test",
      "done": false,
      "position": 0.0
    }
  ],
  "created_at": "2026-01-01T00:00:00Z"
}
```

| Method | Path | Mã |
|---|---|---|
| GET | `/projects/{project_id}/tasks/{task_id}/checklists` | 200 |
| POST | `/projects/{project_id}/tasks/{task_id}/checklists` | 201 |
| PATCH | `/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}` | 200 |
| DELETE | `/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}` | 204 |
| POST | `/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}/items` | 201 |
| PATCH | `/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}/items/{item_id}` | 200 |
| DELETE | `/projects/{project_id}/tasks/{task_id}/checklists/{checklist_id}/items/{item_id}` | 204 |

Tạo checklist: `{ "title": "..." }`.  
Tạo item: `{ "content": "..." }`.  
Sửa item: `{ "content"?, "done"?, "position"? }`.  
Xóa checklist xóa item theo.

## 8. Bình luận, feed, watcher

### 8.1 Bình luận

```json
{
  "id": "uuid",
  "task_id": "uuid",
  "author_id": "uuid",
  "body": "Đã xong, nhờ @[Nguyễn Văn A](uuid) review",
  "reply_to_id": null,
  "edited_at": null,
  "created_at": "2026-01-01T00:00:00Z"
}
```

| Method | Path | Quyền | Mã |
|---|---|---|---|
| GET | `/projects/{project_id}/tasks/{task_id}/comments` | thành viên | 200 |
| POST | `/projects/{project_id}/tasks/{task_id}/comments` | thành viên | 201 |
| PATCH | `/projects/{project_id}/tasks/{task_id}/comments/{comment_id}` | tác giả | 200 |
| DELETE | `/projects/{project_id}/tasks/{task_id}/comments/{comment_id}` | tác giả hoặc admin | 204 |

Tạo: `{ "body": "...", "reply_to_id": null }`. `reply_to_id` chỉ trỏ tới
bình luận gốc cùng task; reply lồng trả 422.

### 8.2 Mention

Định dạng lưu trong `body`: `@[Tên hiển thị](uuid)`.

- Chỉ thành viên dự án mới được thông báo.
- Tên hiển thị do client gửi, backend chỉ dùng UUID.
- Frontend render token thành mention component, không render HTML thô.
- Mention chính mình không tạo thông báo.

### 8.3 Feed

| Method | Path | Mã |
|---|---|---|
| GET | `/projects/{project_id}/tasks/{task_id}/feed` | 200 |

Trả mảng `TaskFeedItem`, cũ nhất trước, tối đa 200 phần tử:

```json
{
  "id": "uuid",
  "type": "comment",
  "task_id": "uuid",
  "actor": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "Nguyễn Văn A",
    "avatar_url": null,
    "role": "employee",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z"
  },
  "created_at": "2026-01-01T00:00:00Z",
  "comment": {
    "id": "uuid",
    "task_id": "uuid",
    "author_id": "uuid",
    "body": "Đã xong",
    "reply_to_id": null,
    "edited_at": null,
    "created_at": "2026-01-01T00:00:00Z"
  },
  "event": null
}
```

`type=event` thì `comment` null và `event` là:

```json
{
  "id": "uuid",
  "task_id": "uuid",
  "actor": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "Nguyễn Văn A",
    "avatar_url": null,
    "role": "employee",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z"
  },
  "kind": "status_changed",
  "payload": { "from": "todo", "to": "in_progress", "subject": null },
  "created_at": "2026-01-01T00:00:00Z"
}
```

`kind`:

- `created`, `title_changed`, `description_changed`
- `status_changed`, `assignee_changed`, `reporter_changed`,
  `priority_changed`, `schedule_changed`
- `labels_changed`
- `link_added`, `link_removed`
- `checklist_added`, `checklist_item_done`
- `archived`, `unarchived`

`payload.from`, `payload.to`, `payload.subject` là chuỗi hoặc null. Frontend
hiển thị theo `kind`; không phụ thuộc nội dung ngoài ba khóa này.

### 8.4 Watcher

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "Nguyễn Văn A",
    "avatar_url": null,
    "role": "employee",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z"
  },
  "subscribed": true,
  "created_at": "2026-01-01T00:00:00Z"
}
```

| Method | Path | Quyền | Mã |
|---|---|---|---|
| GET | `/projects/{project_id}/tasks/{task_id}/watchers` | thành viên | 200 |
| PUT | `/projects/{project_id}/tasks/{task_id}/watchers/me` | chính mình | 200 |

Body: `{ "subscribed": false }`. Lưu `false` để không tự bật lại sau này.
Người tạo, assignee, reporter, người bình luận được tự thêm khi chưa có dòng.

## 9. Thông báo

```json
{
  "id": "uuid",
  "type": "assigned",
  "project_id": "uuid",
  "task_id": "uuid",
  "comment_id": null,
  "event_id": "uuid",
  "actor": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "Nguyễn Văn A",
    "avatar_url": null,
    "role": "employee",
    "is_active": true,
    "created_at": "2026-01-01T00:00:00Z"
  },
  "read_at": null,
  "created_at": "2026-01-01T00:00:00Z",
  "task": {
    "id": "uuid",
    "task_number": 12,
    "title": "Làm trang đăng nhập",
    "status_id": "uuid",
    "status": "in_progress",
    "priority": "high",
    "assignee_id": "uuid",
    "due_at": "2026-01-03T00:00:00Z"
  },
  "project": { "id": "uuid", "name": "Open Project", "project_key": "OP" }
}
```

| Method | Path | Mã |
|---|---|---|
| GET | `/notifications?unread_only=false&offset=0&limit=50` | 200 |
| GET | `/notifications/unread-count` | 200 |
| POST | `/notifications/{notification_id}/read` | 204 |
| POST | `/notifications/read-all` | 204 |

Đếm chưa đọc: `{ "count": 3 }`.

Quy tắc sinh:

| Loại | Khi nào | Người nhận |
|---|---|---|
| `assigned` | Tạo task có assignee hoặc đổi assignee | Assignee mới |
| `mentioned` | Bình luận có token mention | Từng người được mention |
| `commented` | Bình luận mới trên task | Watcher đang bật, trừ actor và người đã được mention |
| `status_changed` | Đổi trạng thái | Watcher đang bật, trừ actor |

Không tự thông báo cho actor. Mỗi event một người tối đa một thông báo. M1
chỉ in-app, không email.

`TaskSummary`:

```json
{
  "id": "uuid",
  "task_number": 12,
  "title": "Làm trang đăng nhập",
  "status_id": "uuid",
  "status": "in_progress",
  "priority": "high",
  "assignee_id": "uuid",
  "due_at": "2026-01-03T00:00:00Z"
}
```

## 10. Saved view

```json
{
  "id": "uuid",
  "project_id": "uuid",
  "created_by": "uuid",
  "name": "Việc của tôi",
  "view_type": "board",
  "filters": {
    "q": null,
    "status_ids": ["uuid"],
    "label_ids": [],
    "assignee_ids": ["uuid"],
    "unassigned": false,
    "priorities": [],
    "due": null,
    "due_from": null,
    "due_to": null,
    "include_archived": false
  },
  "is_private": true,
  "position": 0,
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z"
}
```

| Method | Path | Quyền | Mã |
|---|---|---|---|
| GET | `/projects/{project_id}/views` | thành viên | 200 |
| POST | `/projects/{project_id}/views` | thành viên | 201 |
| PATCH | `/projects/{project_id}/views/{view_id}` | người tạo hoặc chủ dự án | 200 |
| DELETE | `/projects/{project_id}/views/{view_id}` | người tạo hoặc chủ dự án | 204 |

- View chung: mọi thành viên thấy.
- View riêng tư: chỉ người tạo thấy, kể cả chủ dự án.
- Tạo: `name`, `view_type`, `filters`, `is_private` (mặc định false),
  `position` (mặc định cuối).
- Backend chỉ lưu filter; frontend gọi danh sách task với filter tương ứng.
- `filters` không nhận khóa lạ; trả 422.

## 11. MCP

Endpoint `/api/v1/mcp` giữ JSON-RPC 2.0 như hiện tại. Thay đổi M1:

- Thêm tool `list_statuses` (tham số `project`) trả mảng trạng thái.
- `create_task`, `update_task`, `list_tasks` nhận `status` là key trạng thái
  của dự án, không còn enum cố định.
- Response task vẫn trả `status` key và thêm `status_id`.

Tool cũ giữ nguyên tên và tham số.

## 12. GitHub webhook

Giữ chữ ký HMAC và chống trùng như hiện tại.

- `opened`: tạo task ở trạng thái `unstarted` đầu tiên.
- `closed`: chuyển sang trạng thái `completed` đầu tiên.
- `reopened`: chuyển sang trạng thái `unstarted` đầu tiên.
- `edited`: cập nhật tiêu đề/mô tả.

Không hard-code key `todo`/`done`; dùng category để tìm trạng thái.

## 13. Luồng frontend

1. Đăng nhập, lấy `/users/me`, `/projects`.
2. Vào dự án: `/statuses`, `/labels`, `/views` song song.
3. Tải task theo filter; render board theo `status_id`.
4. Mở chi tiết: gọi `/tasks/{id}`, `/feed`, `/checklists`, `/links`,
   `/comments`, `/watchers`.
5. Gửi bình luận/mention; sau đó refetch `/feed` và `/notifications`.
6. Poll `/notifications/unread-count` mỗi 30 giây; mở `/inbox` gọi
   `/notifications`.
7. Khi đổi trạng thái: `PATCH task {status_id}`; optimistic UI rồi refetch.
8. Khi lưu view: `POST /views` với filter hiện tại.

## 14. Ghi chú cutover

- `Task.status` đổi từ enum `todo|in_progress|done` sang key trạng thái.
  Seed giữ ba key cũ, thêm `review`, nên dữ liệu cũ đọc được.
- Mọi nơi ghi trạng thái phải dùng `status_id`; không gửi tên hiển thị.
- `TaskRead` mới có `status_id`, `archived_at`, `labels`.
- Danh sách task mặc định ẩn archive.
- Frontend phải chịu được dự án chưa có trạng thái `review` hoặc `done` nếu
  chủ dự án đã xóa/đổi; luôn đọc danh sách trạng thái từ API, không hard-code.
- Contract không đổi trong M1 ngoài việc thêm trường optional.

## 15. Thay đổi so với bản trước

- `M1`: thêm toàn bộ endpoint trạng thái, nhãn, view, link, checklist, feed,
  watcher, notification, task mine, archive.
- `M1`: `Task.status` thành key; thêm `status_id`, `archived_at`, `labels`.
- `M1`: MCP thêm `list_statuses`; GitHub map theo category.
