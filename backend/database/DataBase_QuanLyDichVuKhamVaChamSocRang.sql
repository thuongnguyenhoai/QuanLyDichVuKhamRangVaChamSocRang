CREATE DATABASE QL_DichVuKhamRangMieng;
USE QL_DichVuKhamRangMieng;

CREATE TABLE taikhoan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL,
  role ENUM('benhnhan', 'bacsi', 'admin') default 'benhnhan',
  trang_thai ENUM('active','locked') DEFAULT 'active',
  ngay_tao DATETIME DEFAULT CURRENT_TIMESTAMP
);
set foreign_key_checks = 1;
truncate table lichhen;
select * from lichhen;
select * from taikhoan;

CREATE TABLE benhnhan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_taikhoan INT NOT NULL,
  ho_ten VARCHAR(100) NULL,
  ngay_sinh DATE NULL,
  gioi_tinh ENUM('nam','nu','khac') NULL,
  sdt VARCHAR(15) NULL,
  dia_chi VARCHAR(200) NULL,
  avatar VARCHAR(255),
  FOREIGN KEY (id_taikhoan) REFERENCES taikhoan(id) ON DELETE CASCADE
);
CREATE TABLE bacsi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_taikhoan INT NOT NULL,
  ho_ten VARCHAR(100) NOT NULL,
  chuyen_khoa VARCHAR(100) NOT NULL,
  kinh_nghiem INT NOT NULL,
  sdt VARCHAR(15) NOT NULL,
  avatar VARCHAR(255),
  FOREIGN KEY (id_taikhoan) REFERENCES taikhoan(id) ON DELETE CASCADE
);

CREATE TABLE loai_dichvu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten_loai VARCHAR(100) NOT NULL,
  mo_ta TEXT
);

CREATE TABLE dichvu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten_dich_vu VARCHAR(100) NOT NULL,
  mo_ta TEXT,
  gia DECIMAL(10,2) NOT NULL,
  thoi_luong INT NOT NULL,
  hinh_anh VARCHAR(255),
  id_loai INT NOT NULL,
  FOREIGN KEY (id_loai) REFERENCES loai_dichvu(id)
);

CREATE TABLE bacsi_dichvu (
    id_bacsi INT NOT NULL,
    id_dichvu INT NOT NULL,
    PRIMARY KEY (id_bacsi, id_dichvu),
    FOREIGN KEY (id_bacsi) REFERENCES bacsi(id),
    FOREIGN KEY (id_dichvu) REFERENCES dichvu(id)
);

CREATE TABLE lich_lam_viec (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_bacsi INT NOT NULL,
  ngay DATE NOT NULL,
  gio_bat_dau TIME NOT NULL,
  gio_ket_thuc TIME NOT NULL,
  ghi_chu TEXT,
  FOREIGN KEY (id_bacsi) REFERENCES bacsi(id) ON DELETE CASCADE
);

CREATE TABLE lichhen (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_benhnhan INT NOT NULL,
  id_bacsi INT NOT NULL,
  id_dichvu INT NOT NULL,
  id_lichlamviec INT NOT NULL,
  ngay DATE NOT NULL,
  gio TIME NOT NULL,
  ghi_chu TEXT,
  trang_thai ENUM('Chờ xác nhận','Đã xác nhận','Đã khám','Đã hủy') NOT NULL DEFAULT 'Chờ xác nhận',
  FOREIGN KEY (id_benhnhan) REFERENCES benhnhan(id) ON DELETE CASCADE,
  FOREIGN KEY (id_bacsi) REFERENCES bacsi(id),
  FOREIGN KEY (id_dichvu) REFERENCES dichvu(id),
  FOREIGN KEY (id_lichlamviec) REFERENCES lich_lam_viec(id)
);

select * from benhnhan;

CREATE TABLE hosokham (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_lichhen INT NOT NULL,
  chan_doan TEXT NOT NULL,
  dieu_tri TEXT NOT NULL,
  ghi_chu TEXT,
  ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_lichhen) REFERENCES lichhen(id) ON DELETE CASCADE
);

set foreign_key_checks = 1;
truncate table danhgia;
select * from bacsi_dichvu;
select * from bacsi;

CREATE TABLE danhgia (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_benhnhan INT NOT NULL,
  id_bacsi INT NOT NULL,
  id_dichvu INT NOT NULL,
  id_lichhen INT,
  so_sao INT NOT NULL CHECK (so_sao BETWEEN 1 AND 5),
  nhan_xet TEXT,
  ngay_danhgia DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_benhnhan) REFERENCES benhnhan(id) ON DELETE CASCADE,
  FOREIGN KEY (id_lichhen) REFERENCES lichhen(id) ON DELETE CASCADE,
  FOREIGN KEY (id_bacsi) REFERENCES bacsi(id),
  FOREIGN KEY (id_dichvu) REFERENCES dichvu(id)
);
CREATE TABLE hoadon (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_benhnhan INT NOT NULL,
  id_lichhen INT NOT NULL,
  tong_tien DECIMAL(10,2) NOT NULL,
  phuong_thuc_thanh_toan ENUM('Tiền mặt', 'Chuyển khoản', 'Ví điện tử'),
  trang_thai ENUM('Chưa thanh toán','Đã thanh toán') NOT NULL DEFAULT 'Chưa thanh toán',
  ngay_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_benhnhan) REFERENCES benhnhan(id),
  FOREIGN KEY (id_lichhen) REFERENCES lichhen(id)
);


CREATE TABLE chitiet_hoadon (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_hoadon INT NOT NULL,
  id_dichvu INT NOT NULL,
  so_luong INT NOT NULL,
  don_gia DECIMAL(10,2) NOT NULL,
  thanh_tien DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (id_hoadon) REFERENCES hoadon(id) ON DELETE CASCADE,
  FOREIGN KEY (id_dichvu) REFERENCES dichvu(id)
);

INSERT INTO taikhoan (email, password, role) VALUES
('thuong300150@gmail.com', '123456', 'benhnhan'),
('quyentran@gmail.com', '123456', 'benhnhan'),
('bacsi1@gmail.com', '123456', 'bacsi'),
('bacsi2@gmail.com', '123456', 'bacsi'),
('admin@gmail.com', '123456', 'admin'),
('bacsi3@gmail.com', '123456', 'bacsi'),
('bacsi4@gmail.com', '123456', 'bacsi'),
('bacsi5@gmail.com', '123456', 'bacsi'),
('bn1@gmail.com', '123456', 'benhnhan');


INSERT INTO benhnhan (id_taikhoan, ho_ten, ngay_sinh, gioi_tinh, sdt, dia_chi, avatar) VALUES
(1, 'Nguyễn Hoài Thương', '2003-10-14', 'nam', '0909123456', 'Vĩnh Long', 'thuong.jpg'),
(2, 'Đỗ Thị Quyền Trân', '2005-10-05', 'nu', '0909765432', 'Vĩnh Long', 'tran.jpg');

INSERT INTO bacsi (id_taikhoan, ho_ten, chuyen_khoa, kinh_nghiem, sdt, avatar) VALUES
(3, 'BS Nguyễn Minh Trí', 'Răng hàm mặt', 10, '0911222333', 'ảnh bác sĩ Nguyễn Minh trí.jpg'),
(4, 'BS Võ Thanh Sơn', 'Chỉnh nha', 7, '0999888777', 'ảnh bác sĩ Võ Thanh Sơn.jpg'),
(6, 'BS Trần Thị Hồng', 'Điều trị tổng quát', 8, '0988777666', 'ảnh bác sĩ Trần Thị Hồng.jpg'),
(7, 'BS Lê Quốc Bảo', 'Thẩm mỹ răng', 6, '0977666555', 'ảnh bác sĩ Lê Quốc Bảo.jpg'),
(8, 'BS Phạm Đức Long', 'Nha chu', 9, '0966555444', 'ảnh bác sĩ Phạm Đức Long.jpg');
select * from bacsi;
select * from dichvu;

INSERT INTO loai_dichvu (ten_loai, mo_ta) VALUES
('Khám tổng quát', 'Khám răng miệng tổng thể'),
('Điều trị', 'Điều trị các bệnh về răng'),
('Thẩm mỹ', 'Dịch vụ thẩm mỹ răng');
select * from dichvu;
INSERT INTO dichvu (id_loai, ten_dich_vu, mo_ta, gia, thoi_luong, hinh_anh) VALUES
(1, 'Khám răng tổng quát', 'Kiểm tra tổng quát răng miệng', 100000, 30, 'ảnh dịch vụ Khám Răng Tổng Quát.jpg'),
(1, 'Chụp X-quang răng', 'Chụp phim kiểm tra răng', 120000, 15, 'ảnh dịch vụ Chụp X-quang Răng.jpg'),
(1, 'Khám định kỳ', 'Theo dõi tình trạng răng định kỳ', 80000, 20, 'ảnh dịch vụ Khám Răng Định Kỳ.jpg'),
(1, 'Khám răng trẻ em', 'Khám răng cho trẻ em', 90000, 25, 'ảnh dịch vụ Khám Răng Trẻ Em.jpg'),
(2, 'Nhổ răng', 'Nhổ răng an toàn', 300000, 45, 'ảnh dịch vụ Nhổ Răng.jpg'),
(2, 'Nhổ răng khôn', 'Tiểu phẫu nhổ răng khôn', 800000, 60, 'ảnh dịch vụ Nhổ Răng Khôn.jpg'),
(2, 'Trám răng sâu', 'Trám răng bị sâu', 250000, 40, 'ảnh dịch vụ Trám Răng Sâu.jpg'),
(2, 'Lấy cao răng', 'Vệ sinh và làm sạch cao răng', 200000, 30, 'ảnh dịch vụ Lấy Cao Răng.jpg'),
(3, 'Tẩy trắng răng', 'Làm trắng răng thẩm mỹ', 1500000, 60, 'ảnh dịch vụ Tẩy Trắng Răng.jpg'),
(3, 'Bọc răng sứ', 'Bọc răng sứ thẩm mỹ', 3000000, 120, 'ảnh dịch vụ Bọc Răng Sứ.jpg'),
(3, 'Niềng răng mắc cài', 'Niềng răng thẩm mỹ bằng mắc cài', 18000000, 180, 'ảnh dịch vụ Niền Răng Mắc Cài.jpg'),
(3, 'Niềng răng trong suốt', 'Niềng răng Invisalign', 30000000, 180, 'ảnh dịch vụ Niền Răng Trong Suốt.jpg');
select * from dichvu;
INSERT INTO bacsi_dichvu (id_bacsi, id_dichvu) VALUES
(1, 1),
(1, 4),
(1, 5),
(1, 8),
(1, 10),
(2, 11),
(2, 12),
(2, 1),
(3, 1),
(3, 2),
(3, 3),
(3, 7),
(3, 8),
(4, 9),
(4, 10),
(4, 5),
(5, 6),
(5, 5),
(5, 8),
(5, 3);

INSERT INTO lich_lam_viec (id_bacsi, ngay, gio_bat_dau, gio_ket_thuc, ghi_chu) VALUES
-- BS Nguyễn Minh Trí (ID: 1 - Răng hàm mặt): Làm việc cả tuần (từ T2 đến T7)
(1, '2026-01-01', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 5)'),
(1, '2026-01-02', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 6)'),
(1, '2026-01-03', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 7)'),
(1, '2026-01-05', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 2)'),
(1, '2026-01-06', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 3)'),
(1, '2026-01-07', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 4)'),
(1, '2026-01-08', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 5)'),
(1, '2026-01-09', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 6)'),
(1, '2026-01-12', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 2)'),
(1, '2026-01-13', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 3)'),

-- BS Võ Thanh Sơn (ID: 2 - Chỉnh nha): Chỉ làm việc vào buổi chiều (T3, T5, T7)
(2, '2026-01-03', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 7)'),
(2, '2026-01-06', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 3)'),
(2, '2026-01-08', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 5)'),
(2, '2026-01-10', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 7)'),
(2, '2026-01-13', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 3)'),

-- BS Trần Thị Hồng (ID: 3 - Điều trị tổng quát): Làm việc buổi sáng (T2, T4, T6)
(3, '2026-01-02', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 6)'),
(3, '2026-01-05', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 2)'),
(3, '2026-01-07', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 4)'),
(3, '2026-01-09', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 6)'),
(3, '2026-01-12', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 2)'),
(3, '2026-01-14', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 4)'),

-- BS Lê Quốc Bảo (ID: 4 - Thẩm mỹ răng): Làm việc linh hoạt (T2, T4, T6)
(4, '2026-01-02', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 6)'),
(4, '2026-01-05', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 2)'),
(4, '2026-01-07', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 4)'),
(4, '2026-01-09', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 6)'),
(4, '2026-01-14', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 4)'),

-- BS Phạm Đức Long (ID: 5 - Nha chu): Làm việc cả tuần (T3, T4, T5, T6)
(5, '2026-01-06', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 3)'),
(5, '2026-01-07', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 4)'),
(5, '2026-01-08', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 5)'),
(5, '2026-01-09', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 6)'),
(5, '2026-01-13', '08:00:00', '12:00:00', 'Ca Sáng (Thứ 3)'),
(5, '2026-01-14', '14:00:00', '18:00:00', 'Ca Chiều (Thứ 4)');

INSERT INTO lichhen (id_benhnhan, id_bacsi, id_dichvu, id_lichlamviec, ngay, gio, ghi_chu, trang_thai) VALUES
(1, 1, 1, 1, '2025-12-05', '08:30:00', 'Đau răng hàm', 'Đã Khám'),
(1, 3, 3, 17, '2026-01-05', '08:00:00', 'Muốn tẩy trắng răng', 'Chờ xác nhận');
select * from bacsi_dichvu;
select * from lich_lam_viec;
select * from dichvu;
select * from lichhen;
select * from hosokham;
select * from bacsi;
select * from benhnhan;
select * from danhgia;
INSERT INTO hosokham (id_lichhen, chan_doan, dieu_tri, ghi_chu) VALUES
(1, 'Sâu răng hàm dưới', 'Trám răng', 'Tái khám sau 1 tuần');

INSERT INTO danhgia (id_benhnhan, id_bacsi, id_dichvu, so_sao, nhan_xet) VALUES
(1, 1, 1, 5, 'Bác sĩ rất tận tình'),
(2, 2, 3, 4, 'Dịch vụ tốt');

INSERT INTO hoadon (id_benhnhan, id_lichhen, tong_tien, phuong_thuc_thanh_toan, trang_thai) VALUES
(1, 1, 2500000, 'Tiền mặt', 'Đã thanh toán'),
(2, 2, 1900000, 'Chuyển khoản', 'Chưa thanh toán');

INSERT INTO chitiet_hoadon (id_hoadon, id_dichvu, so_luong, don_gia, thanh_tien) VALUES
(1, 1, 1, 100000, 100000),
(2, 3, 1, 1500000, 1500000);

#tắt toàn bộ khóa ngoại (0: tắt, 1: bật)
SET FOREIGN_KEY_CHECKS = 1; 
# lệnh xóa toàn bộ dữ liệu bảng kể cả id
TRUNCATE TABLE hoadon;
select * from hoadon;
