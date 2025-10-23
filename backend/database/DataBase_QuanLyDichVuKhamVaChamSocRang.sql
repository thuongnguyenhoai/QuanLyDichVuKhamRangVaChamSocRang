create database QL_DichVuKhamRangMieng;
use QL_DichVuKhamRangMieng;

#tạo bản tài khoản
CREATE TABLE taikhoan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE,
  password VARCHAR(100),
  role ENUM('benhnhan', 'bacsi', 'admin'),
  ngay_tao DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE benhnhan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_taikhoan INT,
  ho_ten VARCHAR(100),
  ngay_sinh DATE,
  gioi_tinh VARCHAR(10),
  email VARCHAR(100),
  sdt VARCHAR(15),
  dia_chi VARCHAR(200),
  avatar VARCHAR(255),
  FOREIGN KEY (id_taikhoan) REFERENCES taikhoan(id)
);
CREATE TABLE bacsi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_taikhoan INT,
  ho_ten VARCHAR(100),
  chuyen_khoa VARCHAR(100),
  email VARCHAR(100),
  sdt VARCHAR(15),
  FOREIGN KEY (id_taikhoan) REFERENCES taikhoan(id)
);
CREATE TABLE dichvu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ten_dich_vu VARCHAR(100),
  mo_ta TEXT,
  gia DECIMAL(10,2),
  hinh_anh VARCHAR(255)
);
CREATE TABLE lichhen (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_benhnhan INT,
  id_bacsi INT,
  id_dichvu INT,
  ngay DATE,
  gio TIME,
  ghi_chu TEXT,
  trang_thai ENUM('chờ xác nhận','đã xác nhận','đã khám','đã hủy') DEFAULT 'chờ xác nhận',
  FOREIGN KEY (id_benhnhan) REFERENCES benhnhan(id),
  FOREIGN KEY (id_bacsi) REFERENCES bacsi(id),
  FOREIGN KEY (id_dichvu) REFERENCES dichvu(id)
);
CREATE TABLE hosokham (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_lichhen INT,
  chan_doan TEXT,
  dieu_tri TEXT,
  ghi_chu TEXT,
  ngay_tao DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_lichhen) REFERENCES lichhen(id)
);
CREATE TABLE danhgia (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_benhnhan INT,
  id_bacsi INT,
  id_dichvu INT,
  so_sao INT CHECK (so_sao BETWEEN 1 AND 5),
  nhan_xet TEXT,
  ngay_danhgia DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_benhnhan) REFERENCES benhnhan(id),
  FOREIGN KEY (id_bacsi) REFERENCES bacsi(id),
  FOREIGN KEY (id_dichvu) REFERENCES dichvu(id)
);

INSERT INTO taikhoan (username, password, role)
VALUES ('thuong123', '123456', 'benhnhan');

select * from bacsi;
INSERT INTO lichhen (id_benhnhan, id_bacsi, id_dichvu, ngay, gio, ghi_chu, trang_thai) VALUES
(1, 1, 2, '2025-10-25', '09:30:00', 'Muốn kiểm tra lại răng sau khi tẩy trắng.', 'đã xác nhận'),
(2, 2, 3, '2025-11-05', '14:00:00', 'Trám răng bị sứt nhẹ.', 'chờ xác nhận'),
(3, 1, 1, '2025-10-22', '08:00:00', 'Khám tổng quát định kỳ.', 'đã khám');

select * from bacsi;
select * from lichhen;
select * from benhnhan;
select * from dichvu;
select * from taikhoan;
INSERT INTO hosokham (id, id_lichhen, chan_doan, dieu_tri, ghi_chu) VALUES
(1, 1, 'Men răng xỉn màu nhẹ', 'Tẩy trắng bằng laser 30 phút', 'Bệnh nhân hợp tác tốt, kết quả tốt.'),
(2, 2, 'Răng và nướu bình thường', 'Không cần điều trị', 'Khuyến nghị vệ sinh định kỳ.');
select * from hosokham;
INSERT INTO danhgia (id, id_benhnhan, id_bacsi, id_dichvu, so_sao, nhan_xet) VALUES
(1, 1, 1, 2, 5, 'Bác sĩ rất tận tâm, dịch vụ tẩy trắng hiệu quả.'),
(2, 1, 2, 3, 4, 'Trám răng đẹp, không đau, nhưng chờ hơi lâu.'),
(3, 2, 3, 1, 5, 'Khám nhanh, tư vấn rõ ràng.');
select * from danhgia;

INSERT INTO dichvu (id, ten_dich_vu, mo_ta, gia, hinh_anh) VALUES
(1, 'Khám tổng quát răng miệng', 'Kiểm tra sức khoẻ răng miệng toàn diện, phát hiện sớm các vấn đề răng, nướu.', 150000, 'dichvu1.jpg'),
(2, 'Tẩy trắng răng thẩm mỹ', 'Giúp răng trắng sáng tự nhiên với công nghệ an toàn, không gây ê buốt.', 500000, 'dichvu2.jpg'),
(3, 'Trám răng thẩm mỹ', 'Khắc phục lỗ sâu hoặc sứt mẻ, khôi phục hình dạng và chức năng răng.', 300000, 'dichvu3.jpg'),
(4, 'Niềng răng chỉnh nha', 'Giúp bạn có nụ cười tự tin với hàm răng đều đẹp bằng kỹ thuật niềng hiện đại.', 15000000, 'dichvu4.jpg'),
(5, 'Nhổ răng khôn', 'Thực hiện nhẹ nhàng, an toàn bởi đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm.', 400000, 'dichvu5.jpg');

INSERT INTO bacsi (id, id_taikhoan, ho_ten, chuyen_khoa, email, sdt) VALUES
(1, NULL, 'Nguyễn Văn A', 'Nha chu', 'bacsiA@gmail.com', '0909876543'),
(2, NULL, 'Trần Thị B', 'Thẩm mỹ răng', 'bacsib@gmail.com', '0901122334'),
(3, NULL, 'Trần Thị C', 'Nho Rang', 'bacsib@gmail.com', '0901122334');

#tắt toàn bộ khóa ngoại (0: tắt, 1: bật)
SET FOREIGN_KEY_CHECKS = 0; 
# lệnh xóa toàn bộ dữ liệu bảng kể cả id
TRUNCATE TABLE ten_bang;

