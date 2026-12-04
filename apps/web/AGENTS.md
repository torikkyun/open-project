# AGENTS.md — Frontend

Quy ước cho mọi thay đổi trong `apps/web`. Chạy lệnh từ thư mục gốc repo.

## Lệnh

```bash
make docker-dev       # dựng Postgres + API :8000 + web :3101
make docker-down      # tắt stack, giữ volume
make web-lint         # oxlint trong container
make web-typecheck    # tsc --noEmit trong container
make web-build        # vite build trong container
```

Chạy trên host (không bắt buộc):

```bash
cd apps/web
pnpm dev
pnpm lint
pnpm typecheck
pnpm build
```

Thêm component shadcn trong `apps/web`: `pnpm exec shadcn add <tên>`.
Trước khi dùng ui-sdk, đọc `node_modules/@ui-sdk/react/docs/llms.txt`.

## Stack và quy ước

- React 19, TypeScript, TanStack Start + Router, Vite 8, Tailwind 4, pnpm.
- UI: mặc định chỉ shadcn/ui (`base-nova`, Base UI) và biến thể có sẵn; ui-sdk chỉ
  để dựng component shadcn chưa có. Chi tiết trong `DESIGN.md`.
- Route file chỉ khai báo `Route` và mount page, mục tiêu ≤ 12 dòng. Ngoại lệ:
  `__root.tsx` giữ document/provider; `_app/god/index.tsx` chỉ redirect.
- `src/features/<domain>/`: page (UI), `hooks/` (logic, gọi API, filter, mutation),
  `components/` (UI riêng của domain).
- `src/api/client.ts`: transport duy nhất. `src/api/endpoints/`: một file mỗi domain.
  `src/api/types.ts`: DTO và input type. Không fetch ngoài `api/client.ts`.
- DTO bám `docs/api-contract.md`. ID và `*_id` là UUID dạng chuỗi; không `Number(id)`.
- Feature không import feature khác. Shared layer (`components`, `hooks`, `api`, `lib`)
  không import `features/*`.
- Import alias `@/`; file kebab-case; export có tên. UI tiếng Việt, control có nhãn.
- Không thêm dependency, abstraction hay state toàn cục khi chưa cần.

## Không đụng

- `src/routeTree.gen.ts` (TanStack Router sinh).
- `src/components/ui/*` (shadcn CLI ghi đè; thêm lại bằng CLI, không sửa tay).
- `pnpm-lock.yaml`, `node_modules`, `.env`, `dist`, `.output`, `.nitro`, `.tanstack`.
- `apps/api` và `docs/api-contract.md` ngoài phạm vi; đổi API phải phối hợp backend.
- Không tự commit, push, force-push hay tạo PR khi chưa được yêu cầu.

## Definition of Done

1. `make web-lint` pass, không có error.
2. `make web-typecheck` pass.
3. `make web-build` pass.
4. `make docker-dev` boot; `http://localhost:3101` tải được, login và các trang chính
   không lỗi console, HMR hoạt động.
5. Cập nhật `ARCHITECTURE.md`/`DESIGN.md` khi ranh giới hoặc quy tắc giao diện đổi.
6. Không commit secret, file sinh hay thay đổi ngoài phạm vi.
