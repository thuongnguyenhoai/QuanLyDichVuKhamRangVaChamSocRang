# 🧪 HƯỚNG DẪN TEST CHỨC NĂNG ĐÁNH GIÁ

## ✅ Những gì đã được cập nhật:

### 1. **Frontend - DanhGia.html**
- ✅ Load động danh sách dịch vụ từ lịch hẹn đã khám của bệnh nhân
- ✅ Gửi request POST đến API `/api/danhgia` để lưu vào database
- ✅ Hiển thị thông báo thành công/thất bại
- ✅ Reset form sau khi gửi thành công
- ✅ Vô hiệu hóa nút sau khi đã gửi đánh giá
- ✅ Thêm xử lý đăng xuất
- ✅ Kiểm tra đăng nhập trước khi sử dụng

### 2. **Backend - routes/danhgia.js**
- ✅ API POST `/api/danhgia` đã sẵn sàng
- ✅ Validate dữ liệu đầu vào
- ✅ Lưu vào bảng `danhgia` với các trường:
  - `id_benhnhan`
  - `id_bacsi`
  - `id_dichvu`
  - `so_sao` (1-5)
  - `nhan_xet` (text)
  - `ngay_danhgia` (tự động)

---

## 📋 CHUẨN BỊ DỮ LIỆU TEST

### Bước 1: Đảm bảo có dữ liệu trong database

```sql
-- 1. Kiểm tra tài khoản bệnh nhân
SELECT * FROM taikhoan WHERE role = 'benhnhan';

-- 2. Kiểm tra bệnh nhân
SELECT * FROM benhnhan;

-- 3. Kiểm tra bác sĩ
SELECT * FROM bacsi;

-- 4. Kiểm tra dịch vụ
SELECT * FROM dichvu;

-- 5. Tạo lịch hẹn ĐÃ KHÁM (quan trọng!)
INSERT INTO lichhen (id_benhnhan, id_bacsi, id_dichvu, ngay, gio, ghi_chu, trang_thai)
VALUES 
  (1, 1, 1, '2025-10-20', '09:00:00', 'Khám tổng quát', 'đã khám'),
  (1, 2, 2, '2025-10-21', '14:00:00', 'Tẩy trắng răng', 'đã khám');

-- 6. Kiểm tra lịch hẹn đã khám
SELECT * FROM lichhen WHERE trang_thai = 'đã khám';
```

---

## 🧪 CÁC BƯỚC TEST

### **Test 1: Kiểm tra hiển thị danh sách dịch vụ đã khám**

1. **Khởi động server:**
   ```bash
   cd backend
   node server.js
   ```

2. **Mở trình duyệt:**
   - Truy cập: `http://localhost:5000/DangNhap.html`
   - Đăng nhập với tài khoản có lịch hẹn đã khám

3. **Chuyển đến trang Đánh giá:**
   - Click menu "Đánh giá"
   - Kiểm tra xem có hiển thị danh sách dịch vụ đã khám không

4. **Kết quả mong đợi:**
   - ✅ Hiển thị danh sách các lịch hẹn có trạng thái "đã khám"
   - ✅ Mỗi card có: tên dịch vụ, tên bác sĩ, ngày khám
   - ✅ Có phần chọn sao (1-5 sao)
   - ✅ Có textarea để nhập nhận xét
   - ✅ Có nút "Gửi đánh giá"

---

### **Test 2: Chọn số sao**

1. **Di chuột qua các ngôi sao:**
   - Kết quả: Các sao sẽ chuyển màu vàng khi hover

2. **Click vào sao thứ 4:**
   - Kết quả: 4 sao đầu tiên sẽ được tô màu vàng và giữ nguyên

3. **Click vào sao thứ 2:**
   - Kết quả: Chỉ 2 sao đầu tiên được tô vàng (thay đổi từ 4 xuống 2)

---

### **Test 3: Gửi đánh giá thành công**

1. **Chọn 5 sao**
2. **Nhập nhận xét:**
   ```
   Dịch vụ rất tốt, bác sĩ tận tâm và chu đáo!
   ```
3. **Click "Gửi đánh giá"**

4. **Kết quả mong đợi:**
   - ✅ Hiển thị thông báo: "✅ Đánh giá đã được ghi nhận!"
   - ✅ Form được reset (textarea trống, sao bỏ chọn)
   - ✅ Nút đổi thành "Đã gửi đánh giá" và bị vô hiệu hóa

5. **Kiểm tra database:**
   ```sql
   SELECT 
     dg.id,
     dg.so_sao,
     dg.nhan_xet,
     dg.ngay_danhgia,
     d.ten_dich_vu,
     b.ho_ten AS bacsi_hoten
   FROM danhgia dg
     LEFT JOIN dichvu d ON dg.id_dichvu = d.id
     LEFT JOIN bacsi b ON dg.id_bacsi = b.id
   ORDER BY dg.ngay_danhgia DESC;
   ```
   - ✅ Có bản ghi mới trong bảng `danhgia`
   - ✅ Các trường `id_benhnhan`, `id_bacsi`, `id_dichvu`, `so_sao`, `nhan_xet` đúng
   - ✅ `ngay_danhgia` tự động là thời gian hiện tại

---

### **Test 4: Gửi đánh giá không chọn sao**

1. **Không chọn sao**
2. **Nhập nhận xét**
3. **Click "Gửi đánh giá"**

4. **Kết quả mong đợi:**
   - ✅ Hiển thị cảnh báo: "⚠️ Vui lòng chọn số sao trước khi gửi!"
   - ✅ Không gửi request đến server
   - ✅ Form không bị reset

---

### **Test 5: Gửi đánh giá chỉ có sao (không có nhận xét)**

1. **Chọn 3 sao**
2. **Để trống nhận xét**
3. **Click "Gửi đánh giá"**

4. **Kết quả mong đợi:**
   - ✅ Vẫn gửi thành công (nhận xét là optional)
   - ✅ Trong database, trường `nhan_xet` sẽ rỗng hoặc ""

---

### **Test 6: Không có lịch hẹn đã khám**

1. **Đăng nhập với tài khoản không có lịch hẹn "đã khám"**
2. **Vào trang Đánh giá**

3. **Kết quả mong đợi:**
   - ✅ Hiển thị thông báo: "Bạn chưa có lịch hẹn nào đã hoàn thành để đánh giá."
   - ✅ Không hiển thị form đánh giá

---

### **Test 7: Kiểm tra lỗi kết nối server**

1. **Tắt server backend**
2. **Vào trang Đánh giá**

3. **Kết quả mong đợi:**
   - ✅ Hiển thị thông báo lỗi: "❌ Lỗi tải dữ liệu. Vui lòng kiểm tra kết nối server."

---

## 📊 KIỂM TRA CONSOLE

### Frontend Console (F12 > Console)
```javascript
// Kiểm tra payload trước khi gửi
{
  id_benhnhan: 1,
  id_bacsi: 1,
  id_dichvu: 1,
  so_sao: 5,
  nhan_xet: "Dịch vụ tốt!"
}
```

### Backend Console (Terminal)
```
✅ Kết nối MySQL thành công!
🚀 Server đang chạy tại http://localhost:5000
```

---

## 🎯 ĐIỂM KIỂM TRA QUAN TRỌNG

| Chức năng | Trạng thái | Ghi chú |
|-----------|-----------|---------|
| Load danh sách lịch hẹn đã khám | ✅ | Từ API `/api/lichhen/benhnhan/:id` |
| Hiển thị thông tin dịch vụ & bác sĩ | ✅ | ten_dich_vu, ten_bacsi, ngay |
| Chọn sao (1-5) | ✅ | Có hover effect & active state |
| Nhập nhận xét | ✅ | Optional field |
| Validate trước khi gửi | ✅ | Phải chọn sao |
| Gửi request POST | ✅ | Đến `/api/danhgia` |
| Lưu vào database | ✅ | Bảng `danhgia` |
| Thông báo thành công | ✅ | Alert với icon ✅ |
| Reset form sau khi gửi | ✅ | Clear textarea & stars |
| Vô hiệu hóa nút sau khi gửi | ✅ | Ngăn gửi trùng lặp |
| Xử lý lỗi | ✅ | Hiển thị message phù hợp |

---

## 🔧 TROUBLESHOOTING

### Vấn đề 1: Không hiển thị dịch vụ nào
**Nguyên nhân:** Không có lịch hẹn với trạng thái "đã khám"
**Giải pháp:** 
```sql
UPDATE lichhen SET trang_thai = 'đã khám' WHERE id = 1;
```

### Vấn đề 2: Lỗi 404 khi gửi đánh giá
**Nguyên nhân:** Server chưa chạy hoặc route không đúng
**Giải pháp:** 
- Kiểm tra server đang chạy: `http://localhost:5000`
- Kiểm tra route trong `server.js`: `app.use("/api/danhgia", danhgiaRoutes);`

### Vấn đề 3: Lỗi foreign key
**Nguyên nhân:** `id_benhnhan`, `id_bacsi`, hoặc `id_dichvu` không tồn tại
**Giải pháp:**
```sql
-- Kiểm tra tồn tại
SELECT * FROM benhnhan WHERE id = 1;
SELECT * FROM bacsi WHERE id = 1;
SELECT * FROM dichvu WHERE id = 1;
```

---

## 📝 GHI CHÚ BỔ SUNG

1. **Chỉ hiển thị lịch hẹn đã khám:** Đảm bảo logic lọc `trang_thai === 'đã khám'`
2. **Tránh đánh giá trùng lặp:** Có thể thêm logic kiểm tra xem đã đánh giá chưa
3. **Xếp hạng trung bình:** Có thể tính điểm trung bình của mỗi bác sĩ/dịch vụ từ bảng `danhgia`

---

**🎉 CHÚC BẠN TEST THÀNH CÔNG!**
