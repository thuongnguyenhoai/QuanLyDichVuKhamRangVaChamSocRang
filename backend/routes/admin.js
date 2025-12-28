import express from "express";
import db from "../database/db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

// Lấy __dirname trong ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// API: Lấy danh sách tất cả tài khoản
router.get("/accounts", (req, res) => {
    const sql = `
    SELECT 
      id,
      email,
      role,
      trang_thai,
      ngay_tao
    FROM taikhoan
    ORDER BY id ASC
  `;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Lỗi truy vấn", error: err });
        }
        res.json({ success: true, data: results });
    });
});

// API: Lấy danh sách tất cả lịch hẹn
router.get("/appointments", (req, res) => {
    const sql = `
    SELECT 
      lh.id,
      lh.ngay,
      lh.gio,
      lh.ghi_chu,
      lh.trang_thai,
      bn.ho_ten AS ten_benhnhan,
      bn.sdt AS sdt_benhnhan,
      bs.ho_ten AS ten_bacsi,
      dv.ten_dich_vu
    FROM lichhen lh
    JOIN benhnhan bn ON lh.id_benhnhan = bn.id
    JOIN bacsi bs ON lh.id_bacsi = bs.id
    JOIN dichvu dv ON lh.id_dichvu = dv.id
    ORDER BY lh.ngay DESC, lh.gio DESC
  `;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Lỗi truy vấn", error: err });
        }
        res.json({ success: true, data: results });
    });
});

// API: Tạo tài khoản mới
router.post("/accounts", (req, res) => {
    const { email, password, role } = req.body;

    // Validate input
    if (!email || !password || !role) {
        return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin" });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: "Email không hợp lệ" });
    }

    // Validate role
    if (!['benhnhan', 'bacsi', 'admin'].includes(role)) {
        return res.status(400).json({ message: "Role không hợp lệ" });
    }

    // Kiểm tra email đã tồn tại chưa
    const checkSql = "SELECT id FROM taikhoan WHERE email = ?";
    db.query(checkSql, [email], (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Lỗi kiểm tra email", error: err });
        }

        if (results.length > 0) {
            return res.status(409).json({ message: "Email đã được sử dụng" });
        }

        // Tạo tài khoản mới
        const insertSql = "INSERT INTO taikhoan (email, password, role, trang_thai) VALUES (?, ?, ?, 'active')";
        db.query(insertSql, [email, password, role], (err2, result) => {
            if (err2) {
                return res.status(500).json({ message: "Lỗi tạo tài khoản", error: err2 });
            }

            // Nếu là bệnh nhân, tạo hồ sơ bệnh nhân trống (chưa đầy đủ)
            if (role === 'benhnhan') {
                const taikhoan_id = result.insertId;
                const sqlBenhNhan = `
                    INSERT INTO benhnhan (id_taikhoan)
                    VALUES (?)
                `;
                db.query(sqlBenhNhan, [taikhoan_id], (err3) => {
                    if (err3) {
                        console.error("Lỗi tạo hồ sơ bệnh nhân:", err3);
                    }
                });
            }

            res.status(201).json({
                success: true,
                message: "Tạo tài khoản thành công",
                data: { id: result.insertId, email, role }
            });
        });
    });
});

// API: Cập nhật trạng thái tài khoản (khóa/mở khóa)
router.put("/accounts/:id/status", (req, res) => {
    const { id } = req.params;
    const { trang_thai } = req.body;

    // Validate trạng thái
    if (!['active', 'locked'].includes(trang_thai)) {
        return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }

    // Không cho phép khóa tài khoản admin
    const checkSql = "SELECT role FROM taikhoan WHERE id = ?";
    db.query(checkSql, [id], (err, results) => {
        if (err) {
            return res.status(500).json({ message: "Lỗi kiểm tra tài khoản", error: err });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Không tìm thấy tài khoản" });
        }

        // Cập nhật trạng thái
        const updateSql = "UPDATE taikhoan SET trang_thai = ? WHERE id = ?";
        db.query(updateSql, [trang_thai, id], (err2, result) => {
            if (err2) {
                return res.status(500).json({ message: "Lỗi cập nhật trạng thái", error: err2 });
            }

            res.json({
                success: true,
                message: `Đã ${trang_thai === 'locked' ? 'khóa' : 'mở khóa'} tài khoản thành công`
            });
        });
    });
});

// API: Xóa tài khoản
router.delete("/accounts/:id", (req, res) => {
    const { id } = req.params;

    // Kiểm tra tài khoản tồn tại và không phải admin
    const checkSql = "SELECT role FROM taikhoan WHERE id = ?";
    db.query(checkSql, [id], (err, results) => {
        if (err) {
            console.error("❌ Lỗi kiểm tra tài khoản:", err);
            return res.status(500).json({ message: "Lỗi kiểm tra tài khoản", error: err.message });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Không tìm thấy tài khoản" });
        }

        // Không cho phép xóa tài khoản admin
        if (results[0].role === 'admin') {
            return res.status(403).json({ message: "Không thể xóa tài khoản admin" });
        }

        // Xóa tài khoản (CASCADE sẽ tự động xóa dữ liệu liên quan)
        const deleteSql = "DELETE FROM taikhoan WHERE id = ?";
        db.query(deleteSql, [id], (err2, result) => {
            if (err2) {
                console.error("❌ Lỗi xóa tài khoản:", err2);

                // Kiểm tra lỗi foreign key constraint
                if (err2.code === 'ER_ROW_IS_REFERENCED_2') {
                    return res.status(400).json({
                        message: "Không thể xóa tài khoản này vì còn dữ liệu liên quan (lịch hẹn, hồ sơ khám...)",
                        error: err2.message
                    });
                }

                return res.status(500).json({
                    message: "Lỗi xóa tài khoản",
                    error: err2.message
                });
            }

            res.json({
                success: true,
                message: "Đã xóa tài khoản thành công"
            });
        });
    });
});

export default router;


// API: Thêm dịch vụ mới
router.post("/services", (req, res) => {
    const { ten_dich_vu, id_loai, gia, thoi_luong, mo_ta, hinh_anh, hinh_anh_filename } = req.body;

    if (!ten_dich_vu || !id_loai || !gia || !thoi_luong) {
        return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin" });
    }

    let imageName = null;

    // Xử lý lưu ảnh nếu có
    if (hinh_anh && hinh_anh_filename) {
        try {
            // Tạo thư mục nếu chưa có
            const uploadDir = path.join(__dirname, '../../frontend/assets/images');
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }

            // Lưu file
            const base64Data = hinh_anh.replace(/^data:image\/\w+;base64,/, '');
            const filePath = path.join(uploadDir, hinh_anh_filename);
            fs.writeFileSync(filePath, base64Data, 'base64');

            imageName = hinh_anh_filename;
            console.log('✅ Đã lưu ảnh:', imageName);
        } catch (err) {
            console.error('❌ Lỗi lưu ảnh:', err);
        }
    }

    const sql = `
        INSERT INTO dichvu (ten_dich_vu, id_loai, gia, thoi_luong, mo_ta, hinh_anh)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(sql, [ten_dich_vu, id_loai, gia, thoi_luong, mo_ta || null, imageName], (err, result) => {
        if (err) {
            console.error("Lỗi thêm dịch vụ:", err);
            return res.status(500).json({ message: "Lỗi thêm dịch vụ", error: err });
        }

        res.status(201).json({
            success: true,
            message: "Thêm dịch vụ thành công",
            data: { id: result.insertId }
        });
    });
});

// API: Cập nhật dịch vụ
router.put("/services/:id", (req, res) => {
    const { id } = req.params;
    const { ten_dich_vu, id_loai, gia, thoi_luong, mo_ta } = req.body;

    if (!ten_dich_vu || !id_loai || !gia || !thoi_luong) {
        return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin" });
    }

    const sql = `
        UPDATE dichvu 
        SET ten_dich_vu = ?, id_loai = ?, gia = ?, thoi_luong = ?, mo_ta = ?
        WHERE id = ?
    `;

    db.query(sql, [ten_dich_vu, id_loai, gia, thoi_luong, mo_ta || null, id], (err, result) => {
        if (err) {
            console.error("Lỗi cập nhật dịch vụ:", err);
            return res.status(500).json({ message: "Lỗi cập nhật dịch vụ", error: err });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Không tìm thấy dịch vụ" });
        }

        res.json({
            success: true,
            message: "Cập nhật dịch vụ thành công"
        });
    });
});

// API: Xóa dịch vụ
router.delete("/services/:id", (req, res) => {
    const { id } = req.params;

    const sql = "DELETE FROM dichvu WHERE id = ?";
    db.query(sql, [id], (err, result) => {
        if (err) {
            console.error("Lỗi xóa dịch vụ:", err);
            return res.status(500).json({ message: "Lỗi xóa dịch vụ", error: err });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Không tìm thấy dịch vụ" });
        }

        res.json({
            success: true,
            message: "Xóa dịch vụ thành công"
        });
    });
});




// ==================== THỐNG KÊ ====================

// API: Thống kê lịch khám (Hoàn thành/Hủy)
router.get("/statistics/appointments", (req, res) => {
    const sql = `
        SELECT 
            CASE 
                WHEN trang_thai = 'Đã khám' THEN 'Hoàn thành'
                WHEN trang_thai = 'Đã hủy' THEN 'Đã hủy'
            END as status,
            COUNT(*) as count
        FROM lichhen
        WHERE trang_thai IN ('Đã khám', 'Đã hủy')
        GROUP BY status
        ORDER BY status DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi thống kê lịch khám:', err);
            return res.status(500).json({ message: "Lỗi truy vấn", error: err.message });
        }
        res.json({ success: true, data: results });
    });
});

// API: Thống kê doanh thu
router.get("/statistics/revenue", (req, res) => {
    const period = req.query.period || 'month';
    let sql = '';

    if (period === 'day') {
        // 30 ngày gần nhất
        sql = `
            SELECT 
                DATE(ngay_tao) as date_full,
                DATE_FORMAT(ngay_tao, '%d/%m') as date,
                COALESCE(SUM(tong_tien), 0) as revenue
            FROM hoadon
            WHERE trang_thai = 'Đã thanh toán' 
                AND ngay_tao >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY DATE(ngay_tao), DATE_FORMAT(ngay_tao, '%d/%m')
            ORDER BY DATE(ngay_tao) ASC
        `;
    } else if (period === 'month') {
        // Theo tháng trong năm hiện tại
        sql = `
            SELECT 
                MONTH(ngay_tao) as month,
                COALESCE(SUM(tong_tien), 0) as revenue
            FROM hoadon
            WHERE trang_thai = 'Đã thanh toán' 
                AND YEAR(ngay_tao) = YEAR(CURDATE())
            GROUP BY MONTH(ngay_tao)
            ORDER BY month ASC
        `;
    } else if (period === 'year') {
        // 5 năm gần nhất
        sql = `
            SELECT 
                YEAR(ngay_tao) as year,
                COALESCE(SUM(tong_tien), 0) as revenue
            FROM hoadon
            WHERE trang_thai = 'Đã thanh toán'
                AND YEAR(ngay_tao) >= YEAR(CURDATE()) - 4
            GROUP BY YEAR(ngay_tao)
            ORDER BY year ASC
        `;
    }

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi thống kê doanh thu:', err);
            return res.status(500).json({ message: "Lỗi truy vấn", error: err.message });
        }
        res.json({ success: true, data: results });
    });
});

// API: Thống kê mức độ hài lòng
router.get("/statistics/satisfaction", (req, res) => {
    const sql = `
        SELECT 
            so_sao as rating,
            COUNT(*) as count
        FROM danhgia
        GROUP BY so_sao
        ORDER BY so_sao ASC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Lỗi thống kê mức độ hài lòng:', err);
            return res.status(500).json({ message: "Lỗi truy vấn", error: err.message });
        }
        res.json({ success: true, data: results });
    });
});
