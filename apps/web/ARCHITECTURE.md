# Kiến trúc frontend Open Project

Frontend là ứng dụng React dùng TanStack Start, Router và Query. Backend là FastAPI;
`docs/api-contract.md` và `docs/openapi.yaml` là contract M1.

Cấu trúc dưới đây là kết quả của `REORG_PLAN.md`; khi thêm domain mới, giữ đúng các tầng và
ranh giới này.

## Cấu trúc

- `src/routes/`: route TanStack. Route thường ≤ 30 dòng: nhận params rồi mount feature page.
  `__root.tsx` là ngoại lệ vì giữ provider gốc và document (`QueryProvider`, `AuthProvider`).
- `src/features/<domain>/`: một domain nghiệp vụ: `<domain>-page.tsx` (màn hình), `components/`,
  `hooks/` (UI state: lọc, chọn dòng, collapse, draft), `utils/` (helper riêng của domain).
  Các feature hiện có: `account`, `admin`, `auth`, `dashboard`, `members`, `my-tasks`,
  `notifications`, `project-settings`, `project-views`, `projects`, `tasks`.
- `src/services/`: server state với TanStack Query — hook đọc/ghi, helper invalidate
  (`invalidation.ts`) và `query-keys.ts` là nơi duy nhất khai báo query key (`qk`).
- `src/api/`: ranh giới HTTP. `client.ts` là transport; `paths.ts` là helper đường dẫn;
  `endpoints/<domain>.ts` là hàm gọi API; `types/<domain>.ts` là DTO. Không có barrel `index.ts`.
- `src/context/`: React context dùng toàn app (`auth-provider`).
- `src/components/ui/`: component shadcn, không sửa tay. `components/common/` là phần dùng chung
  theo mục đích; `components/layout/` là khung ứng dụng (shell, sidebar, account menu, dialog).
- `src/hooks/`, `src/lib/`, `src/utils/`: hook và helper dùng chung. `lib/` bọc package ngoài
  (`theme`, `query-client`); `utils/` là helper tự viết (`dates`, `project-key`);
  `hooks/` là hook không phụ thuộc domain (`use-mobile`, `use-deferred-search`).
- `src/constants/`: hằng số dùng chung (`task-priorities`).
- `src/assets/styles/globals.css`: Tailwind và design token.

## Ranh giới

- Route không chứa nghiệp vụ; feature không import feature khác. Một ngoại lệ một chiều:
  `features/projects` (project shell) được import `tasks`, `project-views`, `project-settings`,
  `members`; không feature nào import ngược lại `projects`.
- Shared layer (`components`, `hooks`, `lib`, `utils`, `services`, `context`, `api`, `constants`)
  không import `features/*`.
- Luồng dữ liệu: component → service hook → `api/endpoints` → `api/client`. Component không gọi
  `useQuery`/`useMutation` trực tiếp và không tự viết query key. Lời gọi API không qua React Query
  (form đăng nhập/đặt lại mật khẩu) gọi thẳng endpoint.
- Chỉ đưa một phần lên shared layer khi có ít nhất hai nơi cần. Không tạo thư mục rỗng.

## Quy ước file

- Một component một file. Component ≤ 150 dòng (trần 200), page composition ≤ 250, hook ≤ 250,
  service ≤ 300.
- Tên file kebab-case; hook `use-*.ts`; service `*.service.ts`; helper thuần đặt tên theo nghiệp vụ
  (`task-dates.ts`, `timeline-scale.ts`, `view-layout.ts`). Không dùng `index.tsx` cho component.
- Import trong cùng feature dùng đường dẫn tương đối; ra ngoài feature dùng alias `@/`.
- Mỗi domain API một file endpoint, có test riêng cho logic đáng test.
- Danh sách/board/timeline giữ state riêng trong `hooks/` của feature và dùng chung service hook
  của `tasks`; không sao chép logic lọc/query key sang từng view.

## Dữ liệu và xác thực

HTTP client gửi cookie, thử refresh khi phiên hết hạn và hiển thị lỗi API. TanStack Query quản lý
dữ liệu server và cache theo dự án. Mutation phải báo lỗi; optimistic update phải rollback khi thất
bại và chỉ nằm trong service. API kiểm tra quyền, frontend chỉ điều chỉnh các điều khiển theo quyền.

Status, label và view thuộc dự án. Ghi trạng thái task bằng `status_id`; danh sách status do API
quyết định. Danh sách API là mảng, phân trang bằng `offset` và `limit`. Reorder cần đủ task đang
hoạt động cùng cấp, kể cả task bị lọc ẩn. Saved view lưu cả bộ lọc và kiểu hiển thị. Danh sách phân
trang; bảng, dòng thời gian và lịch tải đủ các trang theo bộ lọc từ API. Lịch dùng hạn chót và hiển
thị ngày theo múi giờ trình duyệt.

TanStack Start có server render: không đọc `window`, `document` hoặc storage trong render nếu không
có bảo vệ. Không chia sẻ cache người dùng giữa request.

## Test

- Logic thuần: `node --test`, file `*.test.mjs` cạnh file nguồn (search bằng `pnpm test:unit`).
- Component/hành vi: vitest, file `*.test.tsx` cạnh component (`pnpm test:ui`).
- `vitest.config.ts` ép `NODE_ENV=development`: bản React production không có `act`, Testing
  Library sẽ lỗi nếu shell đặt `NODE_ENV=production`.

## Giao diện

shadcn cung cấp component đã được theme; ui-sdk cung cấp hành vi khi phù hợp. Không lồng hai
primitive tương tác cùng chức năng. Quy tắc thị giác và accessibility nằm trong `DESIGN.md`.
