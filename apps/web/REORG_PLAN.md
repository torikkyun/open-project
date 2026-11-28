# Kế hoạch tổ chức lại codebase `apps/web`

**Ngày lập:** 28/11/2026 · **Trạng thái:** đề xuất, chưa thực thi
**Tham chiếu:** `itsaplan/apps/web` (Next.js, feature-first, ~1.400 file trong `features/`),
`apps/web/ARCHITECTURE.md`, `apps/web/AGENTS.md`, `docs/api-contract.md`.

---

## 1. Mục tiêu

1. **Không đổi hành vi, URL hay giao diện.** Đây là refactor cấu trúc, không phải feature.
2. **Ranh giới tầng rõ ràng:** `routes` mỏng → `features/*` → `services` → `api`.
3. **File nhỏ, một component một file** để review và sửa nhanh.
4. **Query key và invalidate tập trung**, hết cảnh sửa cache lệch giữa 6 file.
5. **Thêm domain M2** (MCP, import, webhook…) chỉ cần thêm thư mục, không phải mổ file 700 dòng.

## 2. Phạm vi

**Trong phạm vi**

- Toàn bộ `apps/web/src/**`, trừ `components/ui/**` (shadcn sinh, không sửa tay) và
  `routeTree.gen.ts` (TanStack sinh).
- `apps/web/package.json` (script kiểm tra), `apps/web/ARCHITECTURE.md`, `apps/web/AGENTS.md`.

**Ngoài phạm vi**

- `apps/api`, `docs/api-contract.md`, `docs/openapi.yaml`, Docker, design token, chuỗi tiếng Việt.

---

## 3. Hiện trạng

### 3.1 Số liệu

| Chỉ số | Giá trị |
| --- | --- |
| File nguồn TS/TSX (không tính `components/ui/`, `routeTree.gen.ts`) | 60 |
| Tổng dòng | 10.887 |
| File > 120 dòng | 25 |
| File > 300 dòng | 12 |
| File lớn nhất | `project-timeline/index.tsx` — 1.340 dòng |
| `features/projects` | 34 file, 7.059 dòng (65% codebase) |
| Literal `queryKey: [...]` | 60 dòng, rải trên 13 file |
| `useQuery` / `useMutation` | 36 / 27 |
| File import `@/api` (barrel) | 41 |
| `api/index.ts` | 425 dòng, 70 hàm, không chia domain |
| File route | 12, trong đó 7 file ≥ 100 dòng |

Top file quá khổ:

| File | Dòng |
| --- | --- |
| `features/projects/components/project-timeline/index.tsx` | 1.340 |
| `features/projects/components/project-task-list/index.tsx` | 770 |
| `features/projects/components/task-detail/index.tsx` | 769 |
| `routes/_app/admin/users.tsx` | 604 |
| `routes/_app/settings.tsx` | 592 |
| `features/projects/components/task-detail/collaboration.tsx` | 558 |
| `features/projects/components/project-views.tsx` | 493 |
| `routes/_app/route.tsx` | 474 |
| `api/index.ts` | 425 |
| `features/projects/components/project-settings.tsx` | 389 |

### 3.2 Vấn đề

**P1 — `features/projects` là god-feature.** 34 file gánh hơn 10 nhóm trách nhiệm: task list, board, timeline,
task detail, comments, checklist/link/watcher/attachment, saved view, project settings (status +
label), members, archive, GitHub, my-tasks, focus summary. itsaplan tách mỗi domain một feature
(`issue`, `work-items`, `settings`, `members`, `inbox`…).

**P2 — File khổng lồ, trộn nhiều trách nhiệm.** `project-task-list/index.tsx` (770) vừa giữ state
lọc, vừa dựng cột bảng, vừa render dòng tạo mới, vừa bọc drag-drop, vừa mở task detail.
`project-timeline/index.tsx` (1.340) trộn toán ngày tháng, trục thời gian, dòng sortable và
overlay.

**P3 — Nhiều component trong một file.** `task-meta.tsx` export 4 component; `task-detail/index.tsx`
export `TaskKeyButton`, `TaskDetailSheet` và chứa thêm `MemberCombobox`, `TaskDetail`, `TaskComments`;
`saved-view-layouts.tsx` export `SavedCalendar`, `SavedViewLayout` và chứa `Board`, `Timeline`,
`TaskLink`.

**P4 — Route chứa nghiệp vụ.** `routes/_app/route.tsx` (474) là app shell + auth gate + sidebar +
account menu + upload avatar + dialog tạo dự án. `routes/_app/settings.tsx` (592) là 3 card nghiệp
vụ. `routes/_app/admin/users.tsx` (604) là cả màn quản trị. `projects/$projectId.tsx` (186) là
project page + tabs + wiring 7 tab.

**P5 — Không có tầng service, query key nằm rải rác.** 60 literal `queryKey` trên 13 file. Cùng một
danh sách invalidate 5–7 key bị chép lại ở 6 nơi (`use-project-task-data` consumers,
`task-detail`, `task-page`, `project-settings`, `project-archive`, `collaboration`). Sửa một key là
phải nhớ sửa đủ 6 chỗ.

**P6 — API một cục + barrel.** `api/index.ts` (425) gộp 70 hàm của 8 domain; `api/contract.ts` (282)
gộp toàn bộ DTO; 41 file import qua barrel `@/api` nên không thấy domain thật sự dùng gì.

**P7 — Auth đặt sai tầng.** `components/auth-provider.tsx` (context dùng toàn app) nằm chung thư mục
với component shadcn; `components/login-form.tsx` (màn hình) cũng nằm đó; `signup-form.tsx` không
được import ở đâu (dead code).

**P8 — Trùng lặp logic.** Bộ lọc `search` + `assignee` + `status` + collapse được viết lại gần
nguyên văn ở list, board, timeline (3 chỗ). Bảng `priorities` khai báo 2 lần
(`constants/task.ts`, `project-views.tsx`). Format ngày lặp 5 chỗ (`dateText`, `dueText`,
`formatDate`, `dateInputValue`, `dateTimeInput`). `${projectKeyPrefix(key).toUpperCase()}-${n}` lặp
khắp list/board/timeline/detail.

**P9 — Tên và vị trí không nhất quán.** `index.tsx` làm entry folder (6 file ngoài route),
`hooks.ts` (tên chung chung), `constants/task.ts` trộn query key + label + hàm key. `src/utils/`
rỗng. `src/lib/utils.ts` chỉ re-export `cn` nhưng không ai dùng.

**P10 — Dead code và test rải rác.** `signup-form.tsx` (0 import), `lib/utils.ts` (0 import),
3 component `components/ui/` chưa dùng trực tiếp lẫn gián tiếp (`drawer`, `pagination`, `toast`;
`label`, `skeleton`, `tooltip` vẫn được `field`/`sidebar` dùng). Test tồn tại 3 kiểu:
`node --test` cạnh code (`*.test.mjs`), vitest cạnh component
(`*.test.tsx`), và test API load qua Vite SSR (`api/index.test.mjs`).

---

## 4. Học từ itsaplan: áp dụng gì, bỏ gì

| itsaplan (`apps/web`) | open-project |
| --- | --- |
| `features/<domain>/` với `components`, `hooks`, `context`, `services`, `utils`; file entry ở gốc feature | **Áp dụng**, giữ kebab-case (itsaplan dùng PascalCase do Next) |
| Một component một file; tách khi > ~120 dòng hoặc trộn layout/fetch/mutation/dialog | **Áp dụng**, ngưỡng thực dụng 150–200 dòng |
| Route/trang mỏng, chỉ mount feature page | **Áp dụng** với TanStack file route |
| Feature không import feature; shared layer không import feature; một ngoại lệ một chiều có ghi chép | **Áp dụng** + một ngoại lệ: `features/projects` (project shell) được import các feature trong dự án |
| `lib/` = wrapper package ngoài; `utils/` = helper tự viết | **Áp dụng** |
| `components/common/<mục đích>/`; `components/ui/` bất khả xâm phạm | **Áp dụng** (quy mô nhỏ hơn) |
| `services/*.service.ts` + registry `qk` trong `services/queryKeys.ts` | **Áp dụng**, đặt ở `src/services/` |
| `lib/api/core/` (transport) + `lib/api/endpoints/<domain>.ts` (hàm + DTO), không barrel | **Áp dụng**: `api/client.ts` + `api/endpoints/` + `api/types/`, xoá barrel |
| `next-intl`, `messages/<locale>/<namespace>.json` | **Hoãn** — TanStack Start, M1 chưa cần i18n; gom nhãn tiếng Việt theo feature |
| permissions/team/workspace, `useLiveRefresh`, `usePaging`/`ListPager`, infinite query | **Không áp dụng** — mô hình dữ liệu M1 khác |
| `useDocumentTitle` / server-rendered title | **Không cần** — router head hiện tại đủ |

Ba điều **không** copy: Next.js App Router (dự án dùng TanStack Start), tên file PascalCase (đổi
sang kebab-case sẽ phá thống nhất với shadcn hiện có), và quy mô 1.400 file (dự án nhỏ hơn 10 lần,
không dựng `components/common` 20 thư mục).

---

## 5. Kiến trúc đích

```
apps/web/src/
├── api/                          # ranh giới HTTP: transport + endpoint + DTO
│   ├── client.ts                 # request(), ApiError, apiUrl, assetUrl, AUTH_EXPIRED_EVENT
│   ├── endpoints/
│   │   ├── auth.ts
│   │   ├── users.ts
│   │   ├── api-tokens.ts
│   │   ├── notifications.ts
│   │   ├── projects.ts
│   │   ├── members.ts
│   │   ├── statuses.ts
│   │   ├── labels.ts
│   │   ├── views.ts
│   │   ├── tasks.ts
│   │   ├── comments.ts
│   │   ├── feed.ts
│   │   ├── checklists.ts
│   │   ├── task-links.ts
│   │   ├── watchers.ts
│   │   ├── attachments.ts
│   │   └── integrations.ts
│   └── types/
│       ├── common.ts             # UUID, TaskPriority, LinkKind
│       ├── users.ts
│       ├── projects.ts           # Project, ProjectStatus, Label, ProjectView, ViewFilters
│       ├── tasks.ts              # Task, TaskCreate/Update, Checklist, Comment, Attachment…
│       ├── notifications.ts
│       └── integrations.ts
├── services/                     # server state: query key + hook + invalidate
│   ├── query-keys.ts
│   ├── auth.service.ts           # currentUser, login, logout, reset mật khẩu
│   ├── tasks.service.ts
│   ├── collaboration.service.ts  # comment, feed, checklist, link, watcher, attachment
│   ├── projects.service.ts
│   ├── members.service.ts
│   ├── statuses.service.ts
│   ├── labels.service.ts
│   ├── views.service.ts
│   ├── notifications.service.ts
│   ├── users.service.ts          # admin + danh bạ
│   └── account.service.ts        # profile, avatar, API token
├── context/
│   └── auth-provider.tsx         # context toàn app + useAuth
├── features/
│   ├── auth/                     # màn đăng nhập / đặt lại mật khẩu
│   │   ├── login-page.tsx
│   │   ├── reset-password-page.tsx
│   │   └── components/
│   │       ├── login-form.tsx
│   │       ├── auth-hero.tsx
│   │       ├── request-reset-form.tsx
│   │       ├── confirm-reset-form.tsx
│   │       └── require-auth.tsx
│   ├── dashboard/                # "/" tổng quan dự án
│   │   ├── dashboard-page.tsx
│   │   └── components/{project-list,project-card}.tsx
│   ├── projects/                 # project shell: header, tabs, focus
│   │   ├── project-page.tsx
│   │   ├── components/{project-header,project-tabs,project-focus}.tsx
│   │   └── utils/focus-summary.ts
│   ├── tasks/                    # list, board, timeline, detail, archive
│   │   ├── task-page.tsx
│   │   ├── components/
│   │   │   ├── list/{task-list,task-list-filters,task-list-columns,sortable-task-row,new-task-row,quick-create-form,task-drag-overlay,task-title-input}.tsx + task-list-context.ts
│   │   │   ├── board/{task-board,task-board-column,task-card}.tsx
│   │   │   ├── timeline/{task-timeline,timeline-header,timeline-row,timeline-bar,sortable-timeline-row}.tsx
│   │   │   ├── detail/{task-detail-sheet,task-detail,task-key-button,member-combobox}.tsx
│   │   │   ├── comments/{task-comments,comment-item,comment-composer}.tsx
│   │   │   ├── collaboration/{task-collaboration,task-labels,checklist-section,checklist-row,task-links,task-watchers}.tsx
│   │   │   ├── attachments/{task-attachments,attachment-item,attachment-upload}.tsx
│   │   │   ├── meta/{task-status-menu,task-priority-menu,task-assignee-cell,task-due-date-cell}.tsx
│   │   │   ├── archive/{project-archive,archived-task-row}.tsx
│   │   │   └── task-table.tsx
│   │   ├── hooks/{use-project-tasks,use-project-task-data,use-task-filters,use-task-collapse,use-task-draft}.ts
│   │   ├── constants/priorities.ts
│   │   └── utils/{task-group,task-filter,task-dates,reorder,activity,checklist-order,timeline-scale}.ts
│   ├── project-views/
│   │   ├── project-views-page.tsx
│   │   ├── components/{view-filters,view-picker,view-save-dialog,view-type-control,saved-view-layout,saved-board,saved-timeline,saved-calendar,saved-task-link}.tsx
│   │   └── utils/view-layout.ts
│   ├── project-settings/
│   │   ├── project-settings-page.tsx
│   │   └── components/{statuses-section,status-row,labels-section,label-row,github-integration-dialog}.tsx
│   ├── members/
│   │   ├── project-members-page.tsx
│   │   └── components/{member-list,member-row,member-add-combobox}.tsx
│   ├── notifications/
│   │   ├── inbox-page.tsx
│   │   └── components/{notification-list,notification-item,notification-filters}.tsx
│   ├── my-tasks/
│   │   ├── my-tasks-page.tsx
│   │   └── components/my-task-row.tsx
│   ├── admin/
│   │   ├── users-page.tsx
│   │   └── components/{user-table,user-filters,user-form-dialog,delete-user-dialog}.tsx
│   └── account/
│       ├── account-settings-page.tsx
│       └── components/{profile-card,avatar-field,api-tokens-card,api-token-dialog,appearance-card}.tsx
├── components/
│   ├── ui/                       # shadcn — không sửa tay
│   ├── common/{user-avatar,query-message}.tsx
│   └── layout/{app-shell,app-sidebar,account-menu,create-project-dialog}.tsx
├── hooks/{use-mobile,use-deferred-search}.ts
├── lib/{cn.ts,theme.ts,query-client.tsx}
├── utils/{dates,project-key}.ts
├── assets/styles/globals.css
├── test/setup.ts
├── router.tsx
└── routeTree.gen.ts              # sinh tự động, không sửa
```

**Routes giữ nguyên tên file** (đổi tên = đổi URL), chỉ còn phần nối:

```
routes/
├── __root.tsx                    # provider: Query + Auth + document (~40 dòng)
├── _auth/route.tsx               # Outlet
├── _auth/login/index.tsx         # <LoginPage />
├── _auth/reset/index.tsx         # validateSearch + <ResetPasswordPage />
├── _app/route.tsx                # <RequireAuth><AppShell><Outlet /></AppShell></RequireAuth>
├── _app/index.tsx                # <DashboardPage />
├── _app/inbox.tsx                # <InboxPage />
├── _app/my-tasks.tsx             # <MyTasksPage />
├── _app/settings.tsx             # <AccountSettingsPage />
├── _app/admin/users.tsx          # <UsersPage />
├── _app/projects/$projectId.tsx  # <ProjectPage projectId={…} />
└── _app/projects.$projectId_.tasks.$taskId.tsx   # <TaskPage … />
```

---

## 6. Quy tắc sau refactor

### 6.1 Import và ranh giới

| Tầng | Được import | Không được import |
| --- | --- | --- |
| `routes/` | feature page, `context`, `components` | — (route là composition root) |
| `features/x/` | `@/api`, `@/services`, `@/context`, `@/components/*`, `@/hooks`, `@/lib`, `@/utils`, nội bộ `features/x` (relative) | `features/y` (y ≠ x) |
| `components/`, `hooks/`, `lib/`, `utils/`, `services/`, `context/`, `api/` | cùng tầng dùng chung | `@/features/*` |
| `api/` | `api/client`, `api/types` | bất cứ thứ gì khác |

Ngoại lệ một chiều duy nhất: `features/projects` (project shell) được import
`features/tasks`, `features/project-views`, `features/project-settings`, `features/members`.
Không feature nào được import ngược lại `features/projects`.

Quy tắc lặp lại từ `ARCHITECTURE.md`: chỉ đẩy một phần lên shared layer khi **có ít nhất hai nơi**
cần; không tạo thư mục rỗng.

### 6.2 Kích thước và tách file

- Component ≤ 150 dòng (trần cứng 200). Page composition (nối tab/layout) ≤ 250 và không chứa
  nghiệp vụ, chỉ nối component.
- Một component export / một file. File tên = tên component (kebab-case).
- Tách khi một file vừa fetch, vừa giữ mutation, vừa dựng layout, vừa chứa dialog.
- Hook ≤ 150 dòng; service ≤ 200 dòng.
- Route ≤ 30 dòng.
- Không còn `index.ts(x)` cho component. Ngoại lệ bắt buộc: route file `index.tsx` theo quy ước
  TanStack.

### 6.3 Đặt tên

- `features/<domain>/<domain>-page.tsx` cho trang; `components/<mục>-<phần>.tsx` cho phần nhỏ.
- Hook: `use-*.ts`; service: `*.service.ts`; helper thuần: `*.ts` theo nghiệp vụ
  (`task-filter.ts`, `task-dates.ts`, `view-layout.ts`).
- Query key: chỉ định nghĩa trong `services/query-keys.ts` (`qk`), không literal ngoài file đó.
- Type đặt cạnh nơi sinh ra; shape dùng chung đặt trong `api/types/`.
- Giữ nguyên tên route file, tham số route và URL.

### 6.4 Luồng dữ liệu

```
route → feature page → feature component → service hook → api/endpoints/<domain> → api/client
```

- Component **không** gọi `useQuery`/`useMutation` trực tiếp, không tự viết `queryKey`.
- Mutation của domain nào thì invalidate trong `services/<domain>.service.ts` bằng helper
  (`invalidateTaskViews(client, projectId, taskId?)`), không lặp danh sách key ở component.
- Optimistic update chỉ nằm trong service (`updateTask`, `reorderTasks`), giữ nguyên rollback hiện
  có; không thêm optimistic mới trong lúc refactor.
- UI state (search, filter, collapse, row selection, draft tạo task) nằm ở `features/*/hooks/`,
  không đưa vào service.
- Lỗi hiển thị tại chỗ như hiện tại (`Alert`, dòng lỗi). Không đổi UX trong refactor.

### 6.5 SSR

Giữ nguyên các bảo vệ hiện có: `typeof window !== "undefined"` trước khi đọc storage/`window`;
query auth `enabled` theo client; không đọc `localStorage` trong render.

### 6.6 Test

- Logic thuần: `node --test` với `*.test.mjs` đặt cạnh file nguồn.
- Component/hành vi: vitest `*.test.tsx` đặt cạnh component.
- Test API: `api/endpoints/*.test.mjs`, import trực tiếp module endpoint (không qua barrel).
- Cập nhật lệnh trong `AGENTS.md` khi đường dẫn test đổi; `package.json` thêm `typecheck`.

### 6.7 UI

`components/ui/` không sửa tay (shadcn CLI ghi đè). Thêm component bằng CLI, kiểm tra component có
sẵn trước. Class/token giữ nguyên trong toàn bộ refactor.

---

## 7. Bản đồ di chuyển file

### 7.1 Tầng API

| Hiện tại | Đích |
| --- | --- |
| `api/client.ts` | giữ nguyên |
| `api/contract.ts` (282) | `api/types/{common,users,projects,tasks,notifications,integrations}.ts` |
| `api/index.ts` (425) | `api/endpoints/{auth,users,api-tokens,notifications,projects,members,statuses,labels,views,tasks,comments,feed,checklists,task-links,watchers,attachments,integrations}.ts` — **xoá barrel** |
| `api/index.test.mjs` | `api/endpoints/api-http.test.mjs` (import hàm trực tiếp, `ssrLoadModule` đường dẫn mới) |

### 7.2 Shared layer và file ngoài feature

| Hiện tại | Đích |
| --- | --- |
| `components/auth-provider.tsx` | `context/auth-provider.tsx` |
| `components/login-form.tsx` | `features/auth/components/login-form.tsx` |
| `components/signup-form.tsx` | **xoá** (0 import — không có route đăng ký) |
| `components/user-avatar.tsx` | `components/common/user-avatar.tsx` |
| `hooks/use-mobile.ts` | giữ (được `components/ui/sidebar.tsx` import — không đổi path) |
| `lib/theme.ts` | giữ |
| `lib/utils.ts` | **xoá** (0 import; `cn` lấy trực tiếp từ package) |
| `features/inbox/inbox-page.tsx` | `features/notifications/inbox-page.tsx` + `components/{notification-list,notification-item}.tsx` |
| `router.tsx`, `test/setup.ts`, `types/vite-env.d.ts`, `assets/styles/globals.css` | giữ |
| — | `services/query-keys.ts` + 11 service (kể cả `auth.service.ts`); `components/layout/*`; `components/common/query-message.tsx`; `utils/{dates,project-key}.ts`; `hooks/use-deferred-search.ts` |

### 7.3 `features/projects` (34 file)

| Hiện tại | Đích |
| --- | --- |
| `components/github-integration-dialog.tsx` | `features/project-settings/components/github-integration-dialog.tsx` (+ `github-webhook-fields.tsx`) |
| `components/project-archive.tsx` | `features/tasks/components/archive/project-archive.tsx` |
| `components/project-focus.tsx` | `features/projects/components/project-focus.tsx` |
| `components/project-members/index.tsx` | `features/members/project-members-page.tsx` + `components/{member-list,member-row,member-add-combobox}.tsx` |
| `components/project-settings.tsx` | `features/project-settings/project-settings-page.tsx` + `components/{statuses-section,status-row,labels-section,label-row}.tsx` |
| `components/project-task-board/index.tsx` | `features/tasks/components/board/{task-board,task-board-column,task-card}.tsx` |
| `components/project-task-list/hooks.ts` | `features/tasks/hooks/use-project-tasks.ts` (state) + mutation sang `services/tasks.service.ts` |
| `components/project-task-list/index.tsx` | `features/tasks/components/list/{task-list,task-list-columns,sortable-task-row,new-task-row,quick-create-form,task-drag-overlay}.tsx` + `list/task-list-context.ts` |
| `components/project-task-list/task-list-filters.tsx` | `features/tasks/components/list/task-list-filters.tsx` |
| `components/project-task-list/task-title-input.tsx` | `features/tasks/components/list/task-title-input.tsx` |
| `components/project-task-list/types.ts` | `features/tasks/components/list/task-list-types.ts` |
| `components/project-task-list/utils.ts` | `features/tasks/utils/{task-dates,reorder}.ts` |
| `components/project-task-table.tsx` | `features/tasks/components/task-table.tsx` |
| `components/project-timeline/index.tsx` (1.340) | `features/tasks/components/timeline/{task-timeline,timeline-header,timeline-row,timeline-bar,sortable-timeline-row}.tsx` + `hooks/use-timeline.ts` + `utils/timeline-scale.ts` |
| `components/project-views.tsx` | `features/project-views/project-views-page.tsx` + `components/{view-filters,view-picker,view-save-dialog}.tsx` |
| `components/project-views.test.tsx` | `features/project-views/project-views.test.tsx` |
| `components/query-message.tsx` | `components/common/query-message.tsx` |
| `components/saved-view-layouts.tsx` | `features/project-views/components/{saved-view-layout,saved-board,saved-timeline,saved-calendar,saved-task-link}.tsx` |
| `components/saved-view-layouts.test.tsx` | `features/project-views/components/saved-view-layout.test.tsx` |
| `components/task-detail/activity.ts` | `features/tasks/utils/activity.ts` |
| `components/task-detail/attachments.tsx` | `features/tasks/components/attachments/{task-attachments,attachment-item,attachment-upload}.tsx` |
| `components/task-detail/checklist-order.ts` | `features/tasks/utils/checklist-order.ts` |
| `components/task-detail/collaboration.tsx` (558) | `features/tasks/components/collaboration/{task-collaboration,task-labels,checklist-section,checklist-row,task-links,task-watchers}.tsx` |
| `components/task-detail/index.tsx` (769) | `features/tasks/components/detail/{task-detail-sheet,task-detail,task-key-button,member-combobox}.tsx` + `components/comments/{task-comments,comment-item,comment-composer}.tsx` |
| `components/task-detail/task-detail.test.mjs` | `features/tasks/components/detail/task-detail.test.mjs` |
| `components/task-meta.tsx` | `features/tasks/components/meta/{task-status-menu,task-priority-menu,task-assignee-cell,task-due-date-cell}.tsx` |
| `components/view-layout-utils.ts` (+ test) | `features/project-views/utils/view-layout.ts` (+ `view-layout.test.ts`) |
| `components/view-type-control.tsx` | `features/project-views/components/view-type-control.tsx` |
| `constants/task.ts` | label/priority → `features/tasks/constants/priorities.ts`; query key → `services/query-keys.ts` |
| `hooks/use-project-task-data.ts` | `features/tasks/hooks/use-project-task-data.ts` (dùng service) |
| `my-tasks-page.tsx` | `features/my-tasks/my-tasks-page.tsx` + `components/my-task-row.tsx` |
| `task-page.tsx` | `features/tasks/task-page.tsx` |
| `utils/focus-summary.ts` (+ test) | `features/projects/utils/focus-summary.ts` (+ test) |
| `utils/task.ts` | `features/tasks/utils/task-group.ts` + `utils/project-key.ts` (dùng chung) |

### 7.4 Routes

| Hiện tại | Đích |
| --- | --- |
| `_app/route.tsx` (474) | route còn ~15 dòng; thân → `components/layout/{app-shell,app-sidebar,account-menu,create-project-dialog}.tsx` + `features/auth/components/require-auth.tsx` |
| `_app/index.tsx` (108) | route 5 dòng; thân → `features/dashboard/{dashboard-page.tsx,components/{project-list,project-card}.tsx}` |
| `_app/settings.tsx` (592) | route 5 dòng; thân → `features/account/{account-settings-page.tsx,components/{profile-card,avatar-field,api-tokens-card,api-token-dialog,appearance-card}.tsx}` |
| `_app/admin/users.tsx` (604) | route 5 dòng; thân → `features/admin/{users-page.tsx,components/{user-table,user-filters,user-form-dialog,delete-user-dialog}.tsx}` |
| `_app/projects/$projectId.tsx` (186) | route 6 dòng; thân → `features/projects/{project-page.tsx,components/{project-header,project-tabs}.tsx}` |
| `_app/inbox.tsx`, `_app/my-tasks.tsx`, `_app/projects.$projectId_.tasks.$taskId.tsx` | giữ (đã mỏng), chỉ đổi import |
| `_auth/login/index.tsx` (112) | route ~10 dòng; thân → `features/auth/{login-page.tsx,components/auth-hero.tsx}` |
| `_auth/reset/index.tsx` (234) | route ~12 dòng (giữ `validateSearch`); thân → `features/auth/{reset-password-page.tsx,components/{request-reset-form,confirm-reset-form}.tsx}` |
| `_auth/route.tsx` | giữ |
| `__root.tsx` (75) | `QueryProvider` → `lib/query-client.tsx`; route còn ~40 dòng |

---

## 8. Lộ trình

Mỗi phase là một nhánh/PR độc lập, tự xanh và tự merge được; hết mỗi phase chạy đủ 4 lệnh kiểm
tra + smoke ngắn. Không trộn refactor với thay đổi hành vi trong cùng commit.

### Phase 0 — Chuẩn bị (0,5 ngày)

- Chạy baseline và ghi lại kết quả: `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`,
  `pnpm test:ui`, 3 lệnh `node --test` trong `AGENTS.md`.
- Thêm script `"typecheck": "tsc --noEmit"`; gộp lệnh test unit nếu tiện.
- Cập nhật `ARCHITECTURE.md` (cây đích, quy tắc §6) và `AGENTS.md` (quy ước mới; ghi chú lệnh test
  sẽ đổi ở Phase 1–2).
- Tạo nhánh `refactor/web-structure`, quy ước commit `refactor(web): …`.

**Nghiệm thu:** 4 lệnh xanh như baseline; diff chỉ có tài liệu + script.

### Phase 1 — Di chuyển file, không đổi hành vi (1–1,5 ngày)

- Tạo cây thư mục đích (§5).
- `git mv` từng file theo bảng §7; cập nhật import; **không sửa thân hàm/JSX**.
- Xoá `signup-form.tsx`, `lib/utils.ts` (dead code, 0 import).
- Giữ nguyên `api/index.ts` và các file lớn chưa tách.

**Nghiệm thu:** `rg "features/projects/components" src` rỗng; `git status` thấy rename; 4 lệnh xanh;
smoke nhanh (login → project → 3 tab → detail).

### Phase 2 — Tầng API (1 ngày)

- Tách `contract.ts` → `api/types/*`; tách `api/index.ts` → `api/endpoints/*` theo module backend
  (`apps/api/src/modules`): auth, users, projects, tasks, statuses, labels, views, notifications,
  integrations. Giữ nguyên method, path, query param, thứ tự tham số.
- Cập nhật 41 import `@/api` sang module cụ thể; xoá `api/index.ts` ở commit cuối.
- Viết lại `api/endpoints/api-http.test.mjs` import trực tiếp hàm endpoint.

**Nghiệm thu:** không còn `from "@/api"`; test HTTP pass; `assetUrl`/`apiUrl`/`ApiError` vẫn dùng
từ `api/client.ts`; tsc/lint/build xanh.

### Phase 3 — Query key + service (2–3 ngày)

- `services/query-keys.ts` với `qk` (projects, members, candidates, statuses, labels, views, tasks,
  filteredTasks, archivedTasks, task, comments, feed, collaboration, myTasks, notifications,
  notificationCount, users, apiTokens, currentUser).
- Service theo domain; helper invalidate (`invalidateTaskViews`, `invalidateNotifications`).
- Chuyển `useQuery`/`useMutation` khỏi component/context sang service; component chỉ gọi hook.
- Match optimistic update hiện có (updateTask theo từng field, reorderTasks, rollback).
- Thứ tự migrate: tasks + collaboration → projects → statuses/labels → views → members →
  notifications → users/admin → account/auth.

**Nghiệm thu:** 0 literal `queryKey: [` ngoài `services/query-keys.ts`; 0 `useQuery`/`useMutation`
ngoài `services/` (trừ test); các luồng drag/status/comment/attachment/notification hoạt động như
cũ.

### Phase 4 — Tách component lớn (3–4 ngày)

Thứ tự (mỗi bước một commit):

1. `task-detail`: tách detail / comments / collaboration / attachments / meta.
2. `project-task-list`: tách cột, dòng sortable, dòng tạo mới, quick create, overlay, bảng.
3. `project-timeline`: tách toán thời gian (`timeline-scale.ts`), header, row, bar, overlay.
4. `project-task-board`: cột + card.
5. `project-views` + `saved-view-layouts`: filter, picker, dialog lưu, 4 layout.
6. `project-settings` + GitHub dialog.
7. `admin/users`, `account/settings`.
8. App shell + sidebar + account menu + dialog tạo dự án; `require-auth`.
9. Project page + tabs; dashboard; inbox; my-tasks; login/reset.

**Nghiệm thu:** không file nào > 300 dòng (mục tiêu component ≤ 200, page ≤ 250); một component/file;
test component pass; không đổi class/props công khai.

### Phase 5 — Dọn dẹp và chốt (1 ngày)

- Gom helper dùng chung: `utils/dates.ts` (`formatDate`, `formatDateTime`, `dateInputValue`,
  `dateValue`), `utils/project-key.ts` (`projectKeyPrefix`, `taskKey`),
  `hooks/use-deferred-search.ts`.
- Gom lọc/group dùng chung cho list/board/timeline (`features/tasks/utils/{task-filter,task-group}.ts`).
- Xoá `components/ui/` chưa dùng (`drawer`, `pagination`, `toast` — **commit riêng**, có thể bỏ qua vì
  shadcn CLI thêm lại được).
- Cập nhật `ARCHITECTURE.md`/`AGENTS.md` theo cây thật; thêm (tuỳ chọn) script
  `scripts/check-boundaries.mjs` chạy cùng `pnpm lint` để chặn import chéo feature.
- Chạy `oxfmt` cho file đã sửa.

**Nghiệm thu:** bảng §9 đạt; tài liệu khớp cây thư mục; smoke đầy đủ §12.

**Tổng thời lượng ước tính:** 9–11 ngày cho một người.
**Đường nhanh nếu cần gọn:** Phase 0 → 1 → 3 → 4 (bỏ tách API và dọn dẹp).

---

## 9. Tiêu chí hoàn thành (đo được)

| Chỉ số | Trước | Sau |
| --- | --- | --- |
| File code mình > 300 dòng | 12 | 0 |
| File code mình > 200 dòng | 17 | 0 component; page composition ≤ 250 |
| Literal `queryKey` ngoài `services/` | 60 | 0 |
| `useQuery`/`useMutation` ngoài `services/` | 63 | 0 |
| Import barrel `@/api` | 41 | 0 |
| File route > 30 dòng | 7 | 0 |
| Component export/file | nhiều file 2–4 | 1 |
| `index.tsx` ngoài route | 6 | 0 |
| Import feature → feature | 0 | 0 (giữ nguyên) |
| Dead file | `signup-form`, `lib/utils` | 0 |

Lệnh nghiệm thu mỗi phase:

```
cd apps/web
pnpm exec tsc --noEmit
pnpm lint
pnpm build
pnpm test:ui
node --test <danh sách test.mjs còn lại>
```

---

## 10. Rủi ro và cách giảm

| Rủi ro | Giảm thiểu |
| --- | --- |
| `routeTree.gen.ts` bị sửa tay hoặc lệch | Không đổi tên/đường dẫn route file; chỉ đổi import. Chạy `pnpm dev`/`build` để sinh lại; không commit file sinh sai |
| Query key đổi ngữ nghĩa → cache không refresh | Giữ đúng prefix hiện có (`task-collaboration/<project>/<task>` bọc `feed`); đối chiếu từng mutation khi migrate; smoke từng luồng |
| Optimistic update mất rollback | Chuyển nguyên văn `updateMutation`/`reorderMutation`; test tay: kéo thả thất bại, đổi trạng thái lỗi mạng |
| Import vòng (service ↔ context ↔ feature) | Service chỉ import `api`, `query-keys`; context chỉ import service/api; component chỉ import service |
| `node --test` gãy do đổi đường dẫn | Cập nhật lệnh trong `AGENTS.md` cùng lúc với move; test API dùng đường dẫn tuyệt đối từ `apps/web` |
| Test API phụ thuộc barrel `api/index.ts` | Viết lại test ở Phase 2, trước khi xoá barrel |
| Một file bị hai người sửa (merge conflict) | Phase 1 move tuần tự một người; Phase 4 tách theo feature có thể chạy song song sau Phase 3 |
| Mất lịch sử git khi move | Dùng `git mv`, không copy-rồi-xoá; review bằng `git diff --find-renames` |
| `components/ui/` bị sửa khi tách | Không chạm; tách chỉ ở file feature/shared |
| Windows: glob trong script test/format | Dùng đường dẫn tường minh trong script, không dựa vào glob của shell |

---

## 11. Hoãn / ngoài phạm vi (ghi nhận để không quên)

- **i18n**: chưa đưa next-intl (Next-only). Trước mắt gom nhãn theo feature
  (`features/tasks/constants/…`, mô tả thông báo ở `features/notifications`) để sau này thay một chỗ.
- **Toast lỗi toàn cục**: hiện mỗi nơi tự hiển thị lỗi. Cân nhắc `MutationCache.onError` + `toast`
  ở việc riêng; không trộn vào refactor.
- **Tab dự án theo URL** (`?tab=list`): hiện là state cục bộ, không share link được — cải tiến UX,
  làm sau.
- **Phân trang**: `pagination.tsx` chưa dùng; danh sách đang tải hết trang. Thiết kế lại khi danh
  sách lớn — ngoài phạm vi.
- **Realtime/live refresh**, phân quyền chi tiết (permission), team/workspace: theo mô hình M1 hiện
  tại, không copy từ itsaplan.
- **Đổi thư viện state/query**, thêm Storybook/MSW, đổi design token: không.

---

## 12. Smoke checklist (chạy cuối mỗi phase, đầy đủ ở Phase 5)

1. Đăng nhập/đăng xuất; hết phiên (401) tự refresh; đăng nhập sai hiện lỗi.
2. Tổng quan: danh sách dự án, dialog tạo dự án → điều hướng sang dự án mới.
3. Project page: header, focus (đang thực hiện / đến hạn 7 ngày), 7 tab render.
4. List: tìm kiếm, lọc người thực hiện/trạng thái, thu gọn/mở rộng, kéo thả đổi thứ tự, tạo task
   inline + quick create, mở detail, tải lại.
5. Detail: sửa tiêu đề/mô tả/trạng thái/ưu tiên/ngày/người; lưu trữ + khôi phục.
6. Comments: gửi, trả lời, sửa, xoá, mention, phân trang feed > 200.
7. Attachments: upload, tải, xoá (cả trong comment).
8. Collaboration: checklist thêm/check/sửa/xoá/đổi thứ tự; link; watcher; label.
9. Board: kéo card đổi trạng thái, mở detail, lọc.
10. Timeline: đổi scale, cuộn tới hôm nay, kéo thả, mở detail.
11. Views: đặt bộ lọc, lưu view (công khai/riêng), chọn view, 4 layout (list/board/timeline/calendar).
12. Project settings: trạng thái CRUD + reorder; nhãn CRUD; GitHub dialog (copy URL/secret, lưu).
13. Members: thêm/xoá (owner); người không phải owner thấy thông báo.
14. Archive: khôi phục task.
15. My tasks → mở task; Inbox: đánh dấu đã đọc/tất cả, badge giảm.
16. Account settings: đổi tên, upload avatar, tạo/copy/xoá API token, đổi theme.
17. Admin users: tìm/lọc, tạo (link đặt mật khẩu), sửa role/active, xoá, tự đổi role.
18. Reset password: gửi yêu cầu; xác nhận bằng token.
19. Bàn phím/focus, mobile 375px, sidebar thu gọn.

---

## 13. Quyết định cần chốt trước khi làm

| # | Vấn đề | Đề xuất |
| --- | --- | --- |
| 1 | Bỏ hẳn barrel `api/index.ts` hay giữ re-export | **Bỏ**, import theo domain (`api/endpoints/tasks`) |
| 2 | Server state đặt ở `src/services` hay `features/*/services` | **`src/services`** vì invalidate vắt qua nhiều feature (task → my-tasks, notification) |
| 3 | `features/projects` được import các feature trong dự án? | **Có**, một ngoại lệ một chiều có ghi chép; không feature nào import ngược |
| 4 | Làm tách API ngay (Phase 2) hay để sau | **Làm ngay** — service ở Phase 3 sẽ import endpoint trực tiếp, tránh sửa hai lần |

---

## 14. Baseline đo trước khi refactor (28/11/2026)

| Lệnh | Kết quả |
| --- | --- |
| `pnpm exec tsc --noEmit` | pass |
| `pnpm lint` | pass, 39 warning (shadcn lint), 0 error |
| `pnpm build` | pass |
| `node --test` (3 file) | pass, 9 test |
| `pnpm test:ui` | **fail 10/11** với `React.act is not a function` |

Nguyên nhân `test:ui`: shell đặt `NODE_ENV=production`, React production không còn `act` nên
Testing Library lỗi. Đã xử lý ở Phase 0 bằng `test.env = { NODE_ENV: "development" }` trong
`vitest.config.ts`; sau đó 11/11 test pass với cả `NODE_ENV=production` bên ngoài.

---

## 15. Kết quả thực thi (28/11/2026)

Đã hoàn thành Phase 0–5. Không push, chỉ commit trong `apps/web`.

| Chỉ số | Trước | Sau |
| --- | --- | --- |
| File nguồn TS/TSX (không tính `components/ui`, `routeTree.gen.ts`) | 60 | 153 |
| Tổng dòng | 10.887 | 12.783 |
| File > 300 dòng | 12 | **0** |
| File > 200 dòng | 17 | 19 (page/hook lớn nhất 298) |
| Literal `queryKey` ngoài `services/` | 60 | **0** |
| `useQuery`/`useMutation` ngoài `services/` | 63 | **0** |
| Import barrel `@/api` | 41 | **0** |
| Route > 30 dòng | 7 | 1 (`__root.tsx`, giữ provider/document) |
| `index.tsx` ngoài route | 6 | **0** |
| `node --test` | 9 test | 12 test |
| `pnpm test:ui` | fail 10/11 (môi trường) | 11/11 |

Cấu trúc cuối:

- `api/`: `client.ts`, `paths.ts`, 17 file `endpoints/*`, 5 file `types/*`; không barrel.
- `services/`: 11 service + `query-keys.ts` + `invalidation.ts`.
- `features/`: 11 domain; `tasks` có `components/{list,board,timeline,detail,comments,collaboration,attachments,meta,archive}`, hook state riêng cho list/timeline và helper `utils/*`.
- `components/`: `ui/` (shadcn), `common/`, `layout/`.
- `context/`, `constants/`, `hooks/`, `lib/`, `utils/`: phần dùng chung.
- Route: chỉ còn nối params → feature page; riêng `__root.tsx` giữ provider/document.

Sai lệch so với kế hoạch (có chủ đích):

- Không tạo `api/endpoints/integrations.ts` vì contract M1 không có hàm riêng; GitHub dùng
  `updateProject`.
- Tên file giữ kebab-case (repo đang dùng), không đổi sang PascalCase như itsaplan.
- `__root.tsx` dài hơn 30 dòng: provider + document; đã tách `QueryProvider` sang
  `lib/query-client.tsx`.
- Chưa xoá 3 component shadcn chưa dùng (`drawer`, `pagination`, `toast`) — việc tuỳ chọn, CLI
  thêm lại được.
- i18n, toast lỗi toàn cục, tab dự án theo URL, phân trang: hoãn như mục 11.


