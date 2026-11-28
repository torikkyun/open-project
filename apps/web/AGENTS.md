# Commands

- Chạy trong `apps/web`: `pnpm dev`, `pnpm build`, `pnpm lint`.
- Kiểm tra TypeScript: `pnpm exec tsc --noEmit`.
- Test API và tổng quan dự án: `node --test src/api/index.test.mjs src/features/projects/utils/focus-summary.test.mjs`.
- Test hoạt động và thứ tự checklist: `node --test src/features/projects/components/task-detail/task-detail.test.mjs`.
- Test giao diện và ui-sdk: `pnpm test:ui`.
- Backend dev: từ root chạy `make docker-dev`.

# Tooling

- Dùng pnpm, TanStack Start/Router/Query/Table, React, Tailwind v4 và shadcn.
- Trước khi dùng ui-sdk, theo skill ui-sdk nếu có và đọc `node_modules/@ui-sdk/react/docs/llms.txt`. Khi tạo primitive, tìm theo heading trong `docs/core.md` và đọc `docs/rendering.md`.
- Thêm component shadcn bằng CLI của pnpm; kiểm tra component hiện có trước.

# Không được đụng

- Không sửa `src/routeTree.gen.ts` bằng tay; TanStack Router sinh file này.
- Không commit `.env` thật, secret hoặc file sinh trong `node_modules`, `.tanstack`, `.nitro`, `dist`.
- Không sửa `apps/api` hay contract trong `docs` ngoài phạm vi yêu cầu. Contract là nguồn chốt cho API M1.
- Không push hoặc tạo PR nếu chưa được yêu cầu.

# Quy ước

- Đọc `ARCHITECTURE.md` và `DESIGN.md` trước khi thay đổi kiến trúc hoặc giao diện.
- Giữ route mỏng; đặt mã theo feature, phần dùng chung trong `components`, `hooks`, `lib` hoặc `api`.
- Dùng TanStack Query cho dữ liệu server; xử lý lỗi và cập nhật cache khi mutation thành công hoặc thất bại.
- Trạng thái công việc lấy từ API dự án; ghi bằng `status_id`, không hard-code key trạng thái.
- Giữ nội dung giao diện tiếng Việt, điều khiển có nhãn, hỗ trợ bàn phím và responsive.

# Definition of done

1. `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build` pass.
2. Test hành vi thay đổi và kiểm tra bàn phím, focus, giao diện mobile khi phù hợp.
3. API và quyền khớp `docs/api-contract.md`; không phá luồng hiện có.
4. Cập nhật tài liệu khi kiến trúc hoặc design token thay đổi.