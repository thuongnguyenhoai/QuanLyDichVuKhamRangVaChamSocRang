import express from "express";
import db from "../database/db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 🟢 API: Lấy danh sách tất cả bác sĩ
router.get("/", (req, res) => {
  const sql = `
    SELECT 
      bs.id,
      bs.id_taikhoan,
      bs.ho_ten,
      bs.chuyen_khoa,
      bs.kinh_nghiem,
      bs.sdt,
      bs.avatar
    FROM bacsi bs
    ORDER BY bs.ho_ten ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn danh sách bác sĩ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }

    res.json({ success: true, data: results });
  });
});

// 🟢 API: Thêm bác sĩ mới (Admin)
router.post("/", (req, res) => {
  const { ho_ten, chuyen_khoa, kinh_nghiem, sdt, avatar, dichvu_ids } = req.body;

  // Validate
  if (!ho_ten || !chuyen_khoa || !kinh_nghiem || !sdt) {
    return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin bắt buộc" });
  }

  if (!dichvu_ids || dichvu_ids.length === 0) {
    return res.status(400).json({ message: "Vui lòng chọn ít nhất một dịch vụ" });
  }

  // Thêm bác sĩ vào bảng bacsi (không cần id_taikhoan)
  const sqlInsertBacsi = `
    INSERT INTO bacsi (ho_ten, chuyen_khoa, kinh_nghiem, sdt, avatar)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sqlInsertBacsi, [ho_ten, chuyen_khoa, kinh_nghiem, sdt, avatar || null], (err, result) => {
    if (err) {
      console.error("❌ Lỗi thêm bác sĩ:", err);
      return res.status(500).json({ message: "Lỗi thêm bác sĩ", error: err });
    }

    const bacsiId = result.insertId;

    // Thêm liên kết bác sĩ - dịch vụ
    const sqlInsertBacsiDichvu = `INSERT INTO bacsi_dichvu (id_bacsi, id_dichvu) VALUES ?`;
    const values = dichvu_ids.map(dichvuId => [bacsiId, dichvuId]);

    db.query(sqlInsertBacsiDichvu, [values], (err2) => {
      if (err2) {
        console.error("❌ Lỗi thêm liên kết bác sĩ-dịch vụ:", err2);
        // Rollback: xóa bác sĩ vừa thêm
        db.query("DELETE FROM bacsi WHERE id = ?", [bacsiId]);
        return res.status(500).json({ message: "Lỗi thêm liên kết dịch vụ", error: err2 });
      }

      res.json({ 
        success: true, 
        message: "Thêm bác sĩ thành công",
        data: { id: bacsiId }
      });
    });
  });
});

// 🟢 API: Lấy thông tin chi tiết bác sĩ theo ID
router.get("/:id", (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      bs.id,
      bs.id_taikhoan,
      bs.ho_ten,
      bs.chuyen_khoa,
      bs.kinh_nghiem,
      bs.sdt,
      bs.avatar
    FROM bacsi bs
    WHERE bs.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn thông tin bác sĩ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy bác sĩ" });
    }

    res.json({ success: true, data: results[0] });
  });
});

// 🟢 API: Lấy lịch làm việc của bác sĩ
router.get("/:id/lichlamviec", (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      llv.id,
      llv.id_bacsi,
      llv.ngay,
      llv.gio_bat_dau,
      llv.gio_ket_thuc,
      llv.ghi_chu,
      bs.ho_ten AS bacsi_hoten
    FROM lich_lam_viec llv
    LEFT JOIN bacsi bs ON llv.id_bacsi = bs.id
    WHERE llv.id_bacsi = ?
    ORDER BY llv.ngay ASC, llv.gio_bat_dau ASC
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn lịch làm việc:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }

    res.json({ success: true, data: results });
  });
});

// 🟢 API: Lấy thông tin bác sĩ theo tài khoản ID
router.get("/taikhoan/:userId", (req, res) => {
  const { userId } = req.params;

  const sql = `SELECT * FROM bacsi WHERE id_taikhoan = ?`;
  db.query(sql, [userId], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    if (results.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy bác sĩ" });
    }
    res.json(results[0]);
  });
});

// 🟢 API: Cập nhật thông tin bác sĩ
router.put("/:userId", (req, res) => {
  const { userId } = req.params;
  const { ho_ten, chuyen_khoa, kinh_nghiem, sdt, avatar, avatar_filename } = req.body;

  let sql, params;

  // Nếu có avatar mới (base64)
  if (avatar && avatar.startsWith('data:image')) {
    // Xử lý lưu file ảnh từ base64
    const base64Data = avatar.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    const ext = avatar.split(';')[0].split('/')[1]; // lấy extension (png, jpg...)
    const filename = `bacsi-${Date.now()}.${ext}`;

    // Lưu file vào thư mục images
    const uploadPath = path.join(__dirname, '../../frontend/assets/images', filename);

    try {
      fs.writeFileSync(uploadPath, buffer);

      // Cập nhật cả avatar
      sql = `UPDATE bacsi SET ho_ten = ?, chuyen_khoa = ?, kinh_nghiem = ?, sdt = ?, avatar = ? WHERE id_taikhoan = ?`;
      params = [ho_ten, chuyen_khoa, kinh_nghiem, sdt, filename, userId];
    } catch (err) {
      return res.status(500).json({ message: "Lỗi lưu ảnh", error: err.message });
    }
  } else {
    // Không có avatar mới, chỉ cập nhật thông tin
    sql = `UPDATE bacsi SET ho_ten = ?, chuyen_khoa = ?, kinh_nghiem = ?, sdt = ? WHERE id_taikhoan = ?`;
    params = [ho_ten, chuyen_khoa, kinh_nghiem, sdt, userId];
  }

  db.query(sql, params, (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi cập nhật", error: err });
    }
    res.json({ success: true, message: "Cập nhật thành công" });
  });
});

// 🟢 API: Thống kê cho bác sĩ
router.get("/:userId/thongke", (req, res) => {
  const { userId } = req.params;

  // Lấy id bác sĩ từ userId (id_taikhoan)
  const getBacsiId = `SELECT id FROM bacsi WHERE id_taikhoan = ?`;

  db.query(getBacsiId, [userId], (err, bacsiResult) => {
    if (err || bacsiResult.length === 0) {
      return res.json({ lichHenHomNay: 0, choXacNhan: 0, daKhamHomNay: 0, danhGiaTB: 0 });
    }

    const bacsiId = bacsiResult[0].id;
    const today = new Date().toISOString().split('T')[0];

    const sqlStats = `
      SELECT 
        (SELECT COUNT(*) FROM lichhen WHERE id_bacsi = ? AND ngay = ?) AS lichHenHomNay,
        (SELECT COUNT(*) FROM lichhen WHERE id_bacsi = ? AND trang_thai = 'Chờ xác nhận') AS choXacNhan,
        (SELECT COUNT(*) FROM lichhen WHERE id_bacsi = ? AND ngay = ? AND trang_thai = 'Đã khám') AS daKhamHomNay,
        (SELECT ROUND(AVG(so_sao), 1) FROM danhgia WHERE id_bacsi = ?) AS danhGiaTB
    `;

    db.query(sqlStats, [bacsiId, today, bacsiId, bacsiId, today, bacsiId], (err2, stats) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi thống kê", error: err2 });
      }
      res.json(stats[0] || { lichHenHomNay: 0, choXacNhan: 0, daKhamHomNay: 0, danhGiaTB: 0 });
    });
  });
});

// 🟢 API: Lấy lịch hẹn của bác sĩ
router.get("/:userId/lichhen", (req, res) => {
  const { userId } = req.params;
  const { trangthai } = req.query;

  const getBacsiId = `SELECT id FROM bacsi WHERE id_taikhoan = ?`;

  db.query(getBacsiId, [userId], (err, bacsiResult) => {
    if (err || bacsiResult.length === 0) {
      return res.json([]);
    }

    const bacsiId = bacsiResult[0].id;

    let sql = `
      SELECT 
        lh.id, lh.ngay, lh.gio, lh.ghi_chu, lh.trang_thai,
        bn.ho_ten AS ten_benhnhan, bn.sdt AS sdt_benhnhan,
        dv.ten_dich_vu
      FROM lichhen lh
      JOIN benhnhan bn ON lh.id_benhnhan = bn.id
      JOIN dichvu dv ON lh.id_dichvu = dv.id
      WHERE lh.id_bacsi = ?
    `;

    const params = [bacsiId];

    if (trangthai) {
      sql += ` AND lh.trang_thai = ?`;
      params.push(trangthai);
    }

    sql += ` ORDER BY lh.ngay DESC, lh.gio ASC`;

    db.query(sql, params, (err2, results) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi truy vấn", error: err2 });
      }

      // Format ngày về dạng YYYY-MM-DD cho tất cả records
      const formattedResults = results.map(item => {
        if (item.ngay instanceof Date) {
          const year = item.ngay.getFullYear();
          const month = String(item.ngay.getMonth() + 1).padStart(2, '0');
          const day = String(item.ngay.getDate()).padStart(2, '0');
          item.ngay = `${year}-${month}-${day}`;
        }
        return item;
      });

      res.json(formattedResults);
    });
  });
});

// 🟢 API: Lấy lịch hẹn hôm nay của bác sĩ
router.get("/:userId/lichhen/homnay", (req, res) => {
  const { userId } = req.params;
  const today = new Date().toISOString().split('T')[0];

  const getBacsiId = `SELECT id FROM bacsi WHERE id_taikhoan = ?`;

  db.query(getBacsiId, [userId], (err, bacsiResult) => {
    if (err || bacsiResult.length === 0) {
      return res.json([]);
    }

    const bacsiId = bacsiResult[0].id;

    const sql = `
      SELECT 
        lh.id, lh.gio, lh.trang_thai,
        bn.ho_ten AS ten_benhnhan,
        dv.ten_dich_vu
      FROM lichhen lh
      JOIN benhnhan bn ON lh.id_benhnhan = bn.id
      JOIN dichvu dv ON lh.id_dichvu = dv.id
      WHERE lh.id_bacsi = ? AND lh.ngay = ?
      ORDER BY lh.gio ASC
    `;

    db.query(sql, [bacsiId, today], (err2, results) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi truy vấn", error: err2 });
      }
      res.json(results);
    });
  });
});

export default router;
