# Hướng dẫn test tính năng khóa tài khoản

## Tính năng đã triển khai

1. **Admin khóa tài khoản**: Khi admin bấm nút "Khóa" ở trang quản lý tài khoản, chỉ cần confirm xác nhận, không có alert thông báo thêm.

2. **Kiểm tra trạng thái tự động**: Hệ thống tự động kiểm tra trạng thái tài khoản mỗi 30 giây cho tất cả người dùng đã đăng nhập (trừ admin).

3. **Thông báo và đăng xuất**: Khi tài khoản bị khóa, người dùng sẽ nhận được alert thông báo và tự động đăng xuất.

## Cách test

### Bước 1: Chuẩn bị
1. Mở 2 trình duyệt hoặc 2 cửa sổ ẩn danh
2. Trình duyệt 1: Đăng nhập với tài khoản admin
3. Trình duyệt 2: Đăng nhập với tài khoản bệnh nhân hoặc bác sĩ

### Bước 2: Test khóa tài khoản
1. Ở trình duyệt admin:
   - Vào trang "Quản lý tài khoản"
   - Tìm tài khoản đang đăng nhập ở trình duyệt 2
   - Bấm nút "Khóa"
   - Xác nhận trong popup confirm
   - Không có alert thông báo thêm

2. Ở trình duyệt người dùng:
   - Đợi tối đa 30 giây (hoặc reload trang để kiểm tra ngay)
   - Sẽ hiện alert: "⚠️ Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ với admin để mở khóa tài khoản."
   - Sau khi bấm OK, tự động đăng xuất và chuyển về trang đăng nhập

### Bước 3: Test mở khóa tài khoản
1. Ở trình duyệt admin:
   - Bấm nút "Mở khóa" cho tài khoản vừa khóa
   - Xác nhận trong popup confirm

2. Người dùng có thể đăng nhập lại bình thường

## API đã thêm

### Backend: `/api/auth/check-status/:userId`
- Method: GET
- Trả về: `{ status: 'active' | 'locked' }`
- Dùng để kiểm tra trạng thái tài khoản

## Files đã cập nhật

### Backend
- `backend/routes/auth.js`: Thêm API endpoint kiểm tra trạng thái

### Frontend
- `frontend/assets/js/account-status-checker.js`: File mới - Kiểm tra trạng thái định kỳ
- `frontend/assets/js/pages/admin/taikhoan.js`: Xóa alert thông báo sau khi khóa/mở khóa
- Tất cả các trang HTML của bệnh nhân và bác sĩ: Thêm script `account-status-checker.js`

## Lưu ý

- Tài khoản admin không bị kiểm tra trạng thái (để tránh admin tự khóa mình)
- Thời gian kiểm tra: 30 giây/lần (có thể điều chỉnh trong file `account-status-checker.js`)
- Khi reload trang, kiểm tra ngay lập tức
