# Kiến trúc frontend Open Project

Frontend là ứng dụng React dùng TanStack Start, Router và Query. Backend là
FastAPI; `docs/api-contract.md` và `docs/openapi.yaml` là contract M1.

## Cấu trúc

- `src/routes/`: route TanStack và provider gốc. Route kết nối trang với URL.
- `src/features/projects/`: chức năng dự án và công việc.
- `src/features/inbox/`: chức năng hộp thư.
- `src/api/`: HTTP client, endpoint và kiểu dữ liệu API.
- `src/components/ui/`: component shadcn; `src/components/` chứa phần dùng chung.
- `src/assets/styles/globals.css`: Tailwind và design token.
- `src/hooks/`, `src/lib/`, `src/utils/`: mã dùng chung ngoài feature.

Mỗi feature giữ component, hook, service và tiện ích riêng. Import nội bộ dùng
đường dẫn tương đối; shared layer không import feature. Chỉ đưa phần dùng chung
lên shared layer khi có ít nhất hai nơi cần. Không tạo thư mục rỗng.

## Dữ liệu và xác thực

HTTP client gửi cookie, thử refresh khi phiên hết hạn và hiển thị lỗi API.
TanStack Query quản lý dữ liệu server và cache theo dự án. Mutation phải báo lỗi;
optimistic update phải rollback khi thất bại. API kiểm tra quyền, frontend chỉ
điều chỉnh các điều khiển theo quyền.

Status, label và view thuộc dự án. Ghi trạng thái task bằng `status_id`; danh
sách status do API quyết định. Danh sách API là mảng, phân trang bằng `offset`
và `limit`. Reorder cần đủ task đang hoạt động cùng cấp, kể cả task bị lọc ẩn.
Saved view lưu cả bộ lọc và kiểu hiển thị. Danh sách phân trang; bảng, dòng thời
gian và lịch tải đủ các trang theo bộ lọc từ API. Lịch dùng hạn chót và hiển thị
ngày theo múi giờ trình duyệt.

TanStack Start có server render: không đọc `window`, `document` hoặc storage
trong render nếu không có bảo vệ. Không chia sẻ cache người dùng giữa request.

## Giao diện

shadcn cung cấp component đã được theme; ui-sdk cung cấp hành vi khi phù hợp.
Không lồng hai primitive tương tác cùng chức năng. Quy tắc thị giác và
accessibility nằm trong `DESIGN.md`.