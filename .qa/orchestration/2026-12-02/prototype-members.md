# Prototype — làm lại trang Thành viên (Open Project)

## Brief một dòng

Trang Thành viên của một dự án: thấy ai đang ở trong dự án, mời thêm người, đổi vai trò, xoá, tìm/lọc và biết ai đang quá tải — dùng được ở 390px.

## Ba biến thể

| # | Biến thể | Trục phân kỳ | Khi nào đúng | Giá phải trả |
|---|---|---|---|---|
| 1 | **Bảng điều hành** (nhãn picker "Điều hành") | Mật độ cao + thao tác hàng loạt, desktop-first | Dự án 10–50 người, quản trị cần sửa vai trò/xoá nhanh nhiều dòng, quét trạng thái và tải việc cùng lúc | Nặng thị giác; mobile phải bỏ chọn hàng loạt (không có checkbox trên 390px); thêm cột là phải tính lại bề ngang |
| 2 | **Thẻ hồ sơ** (nhãn picker "Hồ sơ") | Danh tính + tải công việc của từng người | Đội nhỏ (≤12 người), cần thấy ai quá tải, mời người mới như một hành động tự nhiên trong lưới | Tốn chiều cao, so sánh 8–10 người khó hơn bảng; ≥30 người thì lưới thành mệt mỏi |
| 3 | **Danh bạ gọn** (nhãn picker "Danh bạ") | Master/detail: danh sách giữ ngữ cảnh, panel bên phải thao tác sâu | Cần vừa nhìn danh sách vừa đọc hồ sơ, sửa vai trò tại chỗ, thao tác sâu trên một người | Thêm một bước chọn; panel hẹp trên laptop 13"; mobile phải mở overlay toàn màn hình |

Nội dung chung: 8 thành viên giả (1 chờ chấp nhận, 1 tạm vắng, 2 quá tải ở ngưỡng 10 việc), vai trò Chủ dự án/Quản trị/Thành viên, email, ngày tham gia, số việc đang mở. Chủ dự án bị khoá đổi vai trò/xoá; mời người mới tạo trạng thái "Chờ chấp nhận" với tên suy ra từ email.

## Picker và cách lật

- **URL picker:** `http://localhost:3003/prototypes/members`
- **Dev server:** cổng **3003** (3000–3002 đang bận), terminal tiêu đề `dev` giữ mở bằng `--keep-open`.
- **Phím:** `1` / `2` / `3` chọn biến thể, `←` / `→` chuyển vòng, `R` chạy lại hiệu ứng vào. Chọn biến thể ghi vào `?v=1..3` nên reload vẫn giữ; mở URL trần thì mặc định biến thể 1.
- Mỗi lần chỉ render một biến thể full-size trong khung app + panel (sidebar/command bar/tab strip là bối cảnh tĩnh — trơ, không nhận chuột/bàn phím), không thumbnail cạnh nhau.

## File đã thêm

```
apps/web/src/routes/prototypes.members.tsx                  # route công khai /prototypes/members
apps/web/src/features/prototypes/picker.tsx                 # picker theo PICKER.md
apps/web/src/features/prototypes/picker.css                 # CSS picker (kèm 1 bổ sung hẹp, xem Rủi ro)
apps/web/src/features/prototypes/members/data.ts            # kiểu + dữ liệu giả + API bề mặt
apps/web/src/features/prototypes/members/member-atoms.tsx   # avatar, chip vai trò, trạng thái, thước tải, menu vai trò
apps/web/src/features/prototypes/members/member-dialogs.tsx # dialog mời + dialog xoá (đơn và hàng loạt)
apps/web/src/features/prototypes/members/members-prototype.tsx # state thành viên, toast, picker
apps/web/src/features/prototypes/members/members-screen.tsx # tiêu đề dự án, dải tổng quan, tab strip
apps/web/src/features/prototypes/members/prototype-frame.tsx # khung app (sidebar + command bar) dựng bằng token
apps/web/src/features/prototypes/members/variant-console.tsx # biến thể 1
apps/web/src/features/prototypes/members/console-rows.tsx    # hàng bảng + hàng mobile + menu hành động
apps/web/src/features/prototypes/members/variant-cards.tsx   # biến thể 2
apps/web/src/features/prototypes/members/variant-directory.tsx # biến thể 3
```

Không sửa file production nào. `apps/web/src/routeTree.gen.ts` thay đổi do dev server tự sinh (không sửa tay). `.env` copy từ `.env.example` (local, gitignored). Không import ngược từ prototype vào production.

## Ảnh chụp

Thư mục `.qa/orchestration/2026-12-02/prototype-members/`:

- `desktop-dark-1-dieu-hanh.png`, `desktop-dark-2-ho-so.png`, `desktop-dark-3-danh-ba.png` (1256×763, dark)
- `desktop-light-1-dieu-hanh.png`, `desktop-light-2-ho-so.png`, `desktop-light-3-danh-ba.png` (light)
- `mobile-1-dieu-hanh.png`, `mobile-2-ho-so.png`, `mobile-3-danh-ba.png` (iPhone 12, 390×843, dark)
- `mobile-4-danh-ba-chi-tiet.png` (overlay hồ sơ trên mobile)

## Đã kiểm tra

- Lật cả 3 biến thể trong browser Orca; console **0 lỗi JavaScript, 0 `console.error`** (xem mục CORS bên dưới cho lỗi mạng còn lại).
- Mời thành viên (dialog, validate email trùng/định dạng, thêm dòng "Chờ chấp nhận" + toast), đổi vai trò từng người (menu trong bảng/thẻ, segmented trong panel), xoá đơn và xoá hàng loạt (dialog xác nhận, chặn chủ dự án), chọn tất cả + thanh thao tác hàng loạt, sắp xếp (việc nhiều nhất / tên / mới tham gia), lọc nhanh (Tất cả / Quá tải / Chờ mời), tìm theo tên/email, sao chép email (có fallback khi trình duyệt chặn clipboard), gửi lại lời mời (mô phỏng).
- Bàn phím: `1/2/3`, `←/→`, `R`; `↑/↓/Home/End` trong danh bạ; `Escape` đóng dialog; phím biến thể bị bỏ qua khi focus ở input; mọi control là button/fieldset thật, có `focus-visible` ring. `prefers-reduced-motion` được xử lý (motion-safe cho mọi animation, media query trong picker).
- Light + dark, desktop + 390px; không tràn ngang, tab strip mobile cuộn một hàng, bảng desktop có sticky header.
- `pnpm typecheck` pass, `pnpm build` pass, `pnpm lint` 0 error (32 warning style, gồm rule shadcn `no-restyle` trên `DropdownMenuTrigger` của prototype và class picker riêng; không có warning unused).

## Chưa làm / rủi ro

1. **Không promote (Phase 6)** theo yêu cầu — chờ người dùng chọn.
2. **Lỗi CORS còn lại trong console:** `AuthProvider` ở `__root` gọi `/users/me`; API dev chỉ cho origin `http://localhost:3000`, còn dev server ở 3003 nên browser báo lỗi CORS mạng khi mở trang. Đây là lỗi môi trường của production auth, không phải lỗi prototype (0 lỗi JS). Muốn console sạch tuyệt đối: chạy dev server ở cổng 3000 hoặc thêm `http://localhost:3003` vào `CORS_ORIGINS` của API (không sửa `apps/api` trong phạm vi này).
3. **Một bổ sung ngoài PICKER.md:** ở 390px, `position: fixed; left: 50%` làm pill co còn nửa viewport và nhãn tiếng Việt xuống dòng. Đã thêm `width: max-content; max-width: calc(100vw - 16px)` và `white-space: nowrap` — desktop không đổi hình thức. Mọi giá trị khác chép nguyên văn.
4. Picker nổi ở đáy nên che ~60px cuối nội dung trên mobile (vd. hàng nút "Sao chép email" của panel chi tiết phải cuộn thêm). Muốn tránh hoàn toàn thì phải đổi `data-position="top"` hoặc bỏ picker khi promote.
5. Biến thể 1 không có chọn hàng loạt trên mobile (chỉ desktop) — nếu người dùng chọn hướng này cần quyết định có thêm long-press hay không.
6. Dữ liệu nằm trong state, reload reset (trừ biến thể lưu qua `?v`); mời/gửi lại chỉ mô phỏng, không gọi API thật.
7. Tab khác trong tab strip hiện placeholder "Prototype này chỉ dựng tab Thành viên" thay vì nội dung production.
8. Chưa test screen reader thật hay iPhone thật; mới kiểm tra DOM/ARIA, bàn phím và device emulation 390px.

## Cần người dùng quyết

Chọn 1 trong 3 biến thể để promote. Nếu chọn **Bảng điều hành**: cần chốt có làm chọn hàng loạt trên mobile không và có thêm cột nào nữa không. Nếu chọn **Danh bạ gọn**: cần chốt trên mobile dùng overlay toàn màn hình (hiện tại) hay panel trượt dưới danh sách.
