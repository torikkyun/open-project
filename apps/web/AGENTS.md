# Commands

- Chạy trong `apps/web`: `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`.
- Test logic thuần (node): `pnpm test:unit`.
- Test giao diện và ui-sdk (vitest): `pnpm test:ui`.
- Test e2e (Playwright + API/DB thật): `pnpm test:e2e`; lần đầu chạy
  `pnpm exec playwright install chromium`. Cần PostgreSQL test đang chạy
  (`docker compose -f docker/compose.test.yml up -d`, root). Test tự dựng uvicorn cổng 8210
  trên database test và vite dev cổng 3210, seed qua `apps/api/tests/support/e2e_web.py`
  (admin, member, outsider). Không bật retries vì DB test chỉ reset một lần mỗi lượt.
- Backend dev: từ root chạy `make docker-dev`.

# Tooling

- Dùng pnpm, TanStack Start/Router/Query/Table, React, Tailwind v4 và shadcn.
- Trước khi dùng ui-sdk, theo skill ui-sdk nếu có và đọc `node_modules/@ui-sdk/react/docs/llms.txt`.
  Khi tạo primitive, tìm theo heading trong `docs/core.md` và đọc `docs/rendering.md`.
- Thêm component shadcn bằng CLI của pnpm; kiểm tra component hiện có trước.

# Không được đụng

- Không sửa `src/routeTree.gen.ts` bằng tay; TanStack Router sinh file này.
- Không sửa `src/components/ui/` bằng tay; thêm lại bằng shadcn CLI (CLI ghi đè file).
- Không commit `.env` thật, secret hoặc file sinh trong `node_modules`, `.tanstack`, `.nitro`,
  `dist`, `.output`.
- Không sửa `apps/api` hay contract trong `docs` ngoài phạm vi yêu cầu. Contract là nguồn chốt cho
  API M1.
- Không push hoặc tạo PR nếu chưa được yêu cầu.

# Quy ước

- Đọc `ARCHITECTURE.md` và `DESIGN.md` trước khi thay đổi kiến trúc hoặc giao diện.
- Giữ route mỏng (≤ 30 dòng): nhận params rồi mount feature page. `__root.tsx` giữ provider gốc
  và document nên dài hơn. Nghiệp vụ nằm trong `src/features/<domain>/`.
- Feature không import feature khác. Ngoại lệ một chiều: `features/projects` được import
  `tasks`, `project-views`, `project-settings`, `members`. Shared layer không import `features/*`.
- Server state đi qua `src/services/*.service.ts` với React Query. Component không gọi
  `useQuery`/`useMutation` trực tiếp, không tự viết query key; khai báo key trong
  `src/services/query-keys.ts`.
- Một component một file; component ≤ 150 dòng (trần 200), page composition ≤ 250, hook ≤ 250,
  service ≤ 300. Tên file kebab-case.
- Import trong cùng feature dùng đường dẫn tương đối; ra ngoài feature dùng alias `@/`.
- Không thêm barrel `index.ts` dưới `src/api`; import theo domain
  (`@/api/endpoints/tasks`).
- Trạng thái công việc lấy từ API dự án; ghi bằng `status_id`, không hard-code key trạng thái.
- Giữ nội dung giao diện tiếng Việt, điều khiển có nhãn, hỗ trợ bàn phím và responsive.

# Definition of done

1. `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test:unit`, `pnpm test:ui`, `pnpm test:e2e` pass.
2. Test hành vi thay đổi và kiểm tra bàn phím, focus, giao diện mobile khi phù hợp.
3. API và quyền khớp `docs/api-contract.md`; không phá luồng hiện có.
4. Cập nhật tài liệu khi kiến trúc hoặc design token thay đổi.
