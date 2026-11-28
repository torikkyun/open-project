# Thiết kế Open Project

## Hướng thiết kế

Không gian làm việc rõ ràng, yên tĩnh và thoáng. Tham khảo nguyên tắc ít viền,
phân cấp bằng typography và bề mặt của itsaplan; không sao chép giao diện.
Giữ sắc tím của Open Project làm điểm nhấn, không dùng màu để thay thế nhãn.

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

## Màn hình

- App shell có sidebar gọn, vùng nội dung rộng và điều hướng mobile.
- Dự án có dải tổng quan ngắn về việc đang làm và đến hạn từ dữ liệu thực.
- Board có cột và card thoáng; đổi trạng thái không phụ thuộc kéo thả.
- Chi tiết công việc ưu tiên nội dung và hoạt động; metadata ở rail trên màn
  hình rộng và xếp theo chiều dọc trên mobile.
- Loading, rỗng, lỗi, thiếu quyền và thao tác đang xử lý đều có trạng thái rõ.