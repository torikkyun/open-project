# ARCHITECTURE.md — Frontend

Ứng dụng React dùng TanStack Start/Router, gọi REST JSON tới FastAPI. Dev chạy bằng
Docker; dữ liệu tải phía client, không cache server state.

## Luồng request

```
route → feature page → feature hook → api/endpoints → api/client → FastAPI
```

- Route chỉ mount page.
- Page render UI và giữ state thuần UI (dialog, tab, draft form).
- Hook giữ state server: filter, debounce, loading, lỗi, mutation, reload.
- Endpoint dựng path và gọi `api()`; không chứa JSX.
- `api()` gắn token, parse JSON, ném `ApiError`.

## Layout

```
apps/web/src/
  api/
    client.ts          fetch, token, ApiError
    types.ts           DTO/input; ID là UUID string
    endpoints/         auth, users, roles, projects, storage, email, audit
  hooks/
    use-api.ts         hook GET dùng chung
    use-me.ts          phiên đăng nhập
    use-debounced.ts
  components/
    layout/            app shell (SidebarProvider + SidebarInset), sidebar
                       (variant floating, collapsible icon), user menu (sidebar footer)
    page-header.tsx
    ui/                shadcn, không sửa tay
  features/<domain>/
    <domain>-page.tsx
    components/
    hooks/
  routes/              khai báo route
  assets/styles/       Tailwind + token
```

## Ranh giới

Phụ thuộc một chiều:

```
routes → features → api/hooks/components
components/layout → hooks/api/components/ui
api → không import features
shared → không import features
```

- Feature không import feature khác. Nếu cần dùng chung, đưa lên shared layer.
- Route không chứa state, effect hay JSX nghiệp vụ.
- Danh sách dùng `useApi(path)` với path builder trong endpoint. Mutation dùng hàm
  endpoint rồi gọi `reload()`.

## Dữ liệu và xác thực

- `api/client.ts` đọc `VITE_API_URL`, mặc định `http://localhost:8000`.
- Token lưu localStorage; `useMe` tải `/auth/me` và xoá token khi lỗi.
- Guard: `_app` yêu cầu đăng nhập; `_app/god` yêu cầu `superadmin`.
- DTO/route/mã lỗi bám `docs/api-contract.md`. Backend trả UUID dạng chuỗi.
- Chưa có cache/query library. `useApi` tải lại khi path đổi hoặc `reload()`.

## Môi trường dev

- `docker/compose.dev.yml`: `postgres`, `dbx`, `api-dev`, `web-dev` (DB test nằm ở
  `docker/compose.test.yml`).
- `web-dev`: Node 24, pnpm cài bằng npm, Vite :3101, bind mount `src`, polling HMR.
- `VITE_API_URL` trỏ API trên host; browser gọi `http://localhost:8000`.
- Lệnh: `make docker-dev`, `make docker-down`, `make web-*`.

## Giới hạn hiện tại

- Fetch phía client; chưa SSR data loading, chưa cache chia sẻ.
- Chưa có test runner; kiểm tra bằng lint, typecheck, build và smoke thủ công.
- `useMe` gọi riêng ở layout và god layout; chưa gom context.
