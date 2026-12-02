# Thiết kế Open Project

## Hướng thiết kế

Không gian làm việc rõ ràng, yên tĩnh và thoáng. Tham khảo nguyên tắc ít viền,
phân cấp bằng typography và bề mặt của itsaplan; không sao chép giao diện.
Giữ sắc tím của Open Project làm điểm nhấn, không dùng màu để thay thế nhãn.

- **Giữ nguyên bảng màu và token hiện có; "sắc nét" đạt bằng typography, mật độ
  và bề mặt — không đổi palette, không thêm màu mới.**
  Why: (bạn nói) muốn giữ DESIGN.md, nên hướng đi là tinh chỉnh chứ không tái
  thương hiệu.
  <!-- 2026-11-28: "tôi muốn giữ DESIGN.md nhưng lắm sắc nét hơn" -->

## Nền tảng

- Token màu semantic và typography đặt trong `src/assets/styles/globals.css`.
  Light và dark đều cần kiểm tra.
- Lưới khoảng cách 8px, dùng 4px cho bước nhỏ. Nội dung tối thiểu 14px;
  phần đọc dài 16px. Hàng công việc mục tiêu 48–56px, vùng bấm tối thiểu 44px.
- Ưu tiên khoảng trắng, chênh lệch màu nền, rồi mới dùng đường viền. Tránh
  card lồng card. Một hành động chính trong mỗi vùng.
- Dùng shadcn đã có cho layout và control; ui-sdk cho hành vi phù hợp. Mỗi
  control có tên, trạng thái focus rõ và thao tác được bằng bàn phím.
- Chữ đạt tương phản tối thiểu 4.5:1; đường viền control và focus tối thiểu
  3:1. Tôn trọng `prefers-reduced-motion`.

## Token bổ sung (2026-11-29)

Dùng các token này thay giá trị lẻ; lint shadcn chặn arbitrary value và style inline.

- Chữ nhỏ: `text-meta` (11px) cho nhãn phụ và số đếm; `text-compact` (13px)
  cho control dày đặc. Nội dung đọc vẫn dùng `text-sm` (14px) trở lên.
- Tracking: `tracking-tightest` (-0.015em) cho tiêu đề lớn; `tracking-caps`
  (0.08em) cho nhãn in hoa.
- Bề mặt: `shadow-card` (nổi nhẹ), `shadow-surface` (panel), `shadow-lift`
  (hover). Không dùng shadow arbitrary.
- Kích thước cố định: `h-task-row` (49px), `h-task-row-head` (41px) cho timeline.
- Safe area: `pt-safe`, `pb-safe` cho shell toàn màn hình.

## Nền tảng mobile

Những dòng này là mức sàn, không phải tuỳ chọn — chúng quyết định app trông
"đã cài" hay "nhúng trong trình duyệt".

- Viewport: `width=device-width, initial-scale=1, viewport-fit=cover,
  interactive-widget=resizes-content`. Không bao giờ `user-scalable=no` hay
  `maximum-scale=1`.
- `theme-color` riêng cho light/dark và `color-scheme: light dark`.
- Chiều cao app dùng `h-dvh` (không `h-svh`, không `100vh`) để thanh địa chỉ
  co giãn không cắt mất nút ở đáy; shell cộng
  `env(safe-area-inset-top/bottom)` khi chạy toàn màn hình.
- `-webkit-tap-highlight-color: transparent` toàn cục, bù bằng `:active` trên
  mọi control; `touch-action: manipulation` cho a/button/[role].
- `user-select: none` chỉ trên control, không trên nội dung đọc được.
- Input/select/textarea **16px ở `(pointer: coarse)`** — sửa nguyên nhân iOS
  phóng to thay vì cấm zoom.
- `overscroll-behavior: none` ở html; vùng cuộn trong dùng `contain`.
- `hover:` của Tailwind v4 đã tự bọc trong `@media (hover: hover)`; không viết
  hover thủ công ngoài media query.
- Mọi kiểm tra ở trên chỉ chắc chắn trên máy thật: safe area, bàn phím ảo,
  tap delay, rubber-band không tái hiện được trong device emulation.

## Màn hình

- **Luôn** dùng shell bề mặt tầng: nền tint `bg-muted/50` + panel nội dung bo
  góc, viền mảnh, đổ bóng nhẹ — chiều sâu đến từ bề mặt, không từ viền lồng
  viền. Sidebar nằm trên nền tint; mục đang chọn là chip nền `background` có
  viền mảnh. Không thay bằng layout phẳng toàn trang.
  <!-- 2026-11-28: "keep Nổi" (chọn trong 3 hướng prototype) -->
- Command bar phía trên panel: nút tìm kiếm mở palette ⌘K (cmdk), chuông thông
  báo có chấm đếm chưa đọc, một hành động chính duy nhất ("Dự án mới").
- Tab trong màn dự án là segmented control (nền `muted`, mục đang chọn nền
  `background` + bóng nhẹ), không dùng gạch chân. Ở 390px, dải tab cuộn ngang
  một hàng (không xuống dòng) để mọi tab vẫn bấm được.
- **Tab Thành viên là danh bạ master/detail**: danh sách 288px bên trái, hồ sơ
  bên phải; ở mobile danh sách chiếm toàn bộ và hồ sơ mở thành overlay có nút
  quay lại. Tải công việc đếm từ việc đang mở (trạng thái chưa `completed`/
  `canceled`); "quá tải" khi quá 10 việc. Vai trò dự án chỉ có chủ dự án hoặc
  thành viên — contract chưa có API đổi vai trò thành viên.
  <!-- 2026-12-02: "biến thể 3 Danh bạ" (người dùng chọn trong 3 hướng prototype) -->
- Dự án có dải tổng quan dạng chip số (đang thực hiện, đến hạn trong 7 ngày)
  lấy từ dữ liệu thực.
- Board có cột và card thoáng; card là bề mặt nổi (viền mảnh + bóng) và nhấc
  nhẹ khi hover; đổi trạng thái không phụ thuộc kéo thả.
- Ba tab công việc dùng chung bộ lọc ở đầu và tạo nhanh ở cuối: Enter tạo,
  Esc huỷ; nút cộng trên cột Board mở cùng biểu mẫu với trạng thái của cột.
  Số đếm ở cuối cho biết số đang hiển thị trên tổng số và khi đang lọc.
- **Luôn** giữ Dòng thời gian là trục thời gian chính xác: lưới ngày theo tỉ lệ
  Tuần 32px/ngày, thanh công việc chạy từ `start_at` đến `due_at`, đầu tuần
  tháng, cuối tuần tô nền, hôm nay là một đường mảnh màu primary. Không thay
  bằng bảng theo ngày hay danh sách agenda.
  <!-- 2026-11-28: "Tôi chọn trục" (chọn trong 3 hướng prototype) -->
- **Dòng thời gian cuộn trong một vùng chung**: cột trái bám trái bằng
  `position: sticky`, header bám trên, không đồng bộ `scrollTop` bằng JS và
  không dựng phần tử cho từng ngày ở mỗi hàng (nền cuối tuần vẽ bằng gradient)
  — giữ thao tác lăn chuột ở một scroller native. Hai bảng phải dùng chung một
  chiều cao: hàng 49px, header 41px; lệch 1px mỗi hàng sẽ dồn thành lệch cột.
- **Cột trái của Dòng thời gian là 320px (224px trên màn hình nhỏ) và chỉ chứa: tay kéo, checkbox, mã
  công việc, tiêu đề, nút thêm việc con. Người thực hiện / ưu tiên / trạng thái
  chỉnh trong rail chi tiết và ở tab Danh sách — không thêm cột chỉnh nhanh vào
  Dòng thời gian.**
  Why: (bạn duyệt) để lưới ngày đủ rộng; ba cột chỉnh nhanh từng chiếm 58% bề
  ngang.
  <!-- 2026-11-28: "Làm theo bạn đề xuất nhé" (duyệt kế hoạch thu gọn cột) -->
- Thanh công việc bo góc, viền mảnh theo trạng thái, nhãn nằm trong thanh khi đủ
  rộng và tràn ra ngoài khi ngắn.
- Công việc chỉ có một mốc ngày (chỉ `start_at` hoặc chỉ `due_at`) vẫn hiện trên
  Dòng thời gian: thanh một ngày kèm marker kim cương tại đúng ngày đó. Khung
  thời gian lấy mọi mốc ngày có được, nên hạn chót ở xa vẫn đưa được vào khung.
  <!-- 2026-12-02: sửa A1 — trước đây công việc thiếu ngày bắt đầu bị ẩn -->
- Công việc con của một công việc đã lưu trữ (cha không còn trong danh sách)
  hiện như hàng đầu cấp ở cả Danh sách và Dòng thời gian, thay vì biến mất; ba
  tab luôn hiển thị cùng một tập công việc đang hoạt động.
  <!-- 2026-12-02: sửa A4 — trước đây tab Bảng vẫn hiện còn 2 tab kia thì ẩn -->
- Báo cáo là lưới panel nền `muted/50` (không viền): phân bố trạng thái (donut
  lấy màu từ trạng thái dự án), việc đang mở theo người, việc tạo mới 8 tuần và
  danh sách quá hạn. Mọi số liệu tính từ dữ liệu thật của dự án.
- Chi tiết công việc ưu tiên nội dung và hoạt động; **mọi tab (Dòng thời gian,
  Danh sách, Bảng) đều mở bằng sheet trượt bên phải** — cùng một cách hiển thị,
  không dùng rail chen vào panel làm hẹp nội dung.
  <!-- 2026-11-29: "hiển thị sheet giống như bên tab danh sách sẽ đẹp hơn" -->
- **Sheet chi tiết dùng bố cục ngăn kéo**: cột nội dung chính (mô tả, checklist,
  tệp, liên kết) + rail 320px bên phải với tab **Chi tiết / Trao đổi / Hoạt động**;
  tiêu đề sửa tại chỗ (Enter lưu, Esc huỷ, không lưu khi Esc). Ở 390px, rail đặt
  trước nội dung để xem/sửa trường nhanh; tab dính trên khi cuộn.
  <!-- 2026-12-02: "chốt biến thể Ngăn kéo" (chọn trong 3 hướng prototype) -->
- Loading, rỗng, lỗi, thiếu quyền và thao tác đang xử lý đều có trạng thái rõ.