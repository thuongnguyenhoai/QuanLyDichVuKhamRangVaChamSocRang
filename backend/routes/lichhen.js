import express from "express";
import db from "../database/db.js";

const router = express.Router();

// API đặt lịch mới
router.post("/", (req, res) => {
  const { id_benhnhan, id_bacsi, id_dichvu, ngay, gio, ghi_chu } = req.body;

  if (!id_benhnhan || !id_bacsi || !id_dichvu || !ngay || !gio) {
    return res.status(400).json({ message: "Thiếu thông tin bắt buộc!" });
  }

  const sql = `
    INSERT INTO lichhen (id_benhnhan, id_bacsi, id_dichvu, ngay, gio, ghi_chu, trang_thai)
    VALUES (?, ?, ?, ?, ?, ?, 'chờ xác nhận')
  `;

  db.query(sql, [id_benhnhan, id_bacsi, id_dichvu, ngay, gio, ghi_chu], (err, result) => {
    if (err) {
      console.error("❌ Lỗi khi thêm lịch hẹn:", err);
      return res.status(500).json({ message: "Lỗi máy chủ!" });
    }
    res.status(200).json({ message: "Đặt lịch thành công!", id_lichhen: result.insertId });
  });
});

export default router;

// Lấy tất cả lịch hẹn của một bệnh nhân
router.get("/benhnhan/:id_benhnhan", (req, res) => {
  const { id_benhnhan } = req.params;
  const sql = `
    SELECT lh.*, bs.ho_ten AS ten_bacsi, dv.ten_dich_vu
    FROM lichhen lh
    JOIN bacsi bs ON lh.id_bacsi = bs.id
    JOIN dichvu dv ON lh.id_dichvu = dv.id
    WHERE lh.id_benhnhan = ?
    ORDER BY lh.ngay ASC, lh.gio ASC
  `;
  db.query(sql, [id_benhnhan], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    res.json(result);
  });
});

// Sửa lịch hẹn (chỉ cho phép sửa nếu trạng thái là 'chờ xác nhận')
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { id_bacsi, id_dichvu, ngay, gio, ghi_chu } = req.body;
  // Chỉ cho phép sửa nếu trạng thái là 'chờ xác nhận'
  const checkSql = "SELECT * FROM lichhen WHERE id = ? AND trang_thai = 'chờ xác nhận'";
  db.query(checkSql, [id], (err, rows) => {
    if (err) return res.status(500).json({ message: "Lỗi kiểm tra lịch hẹn", error: err });
    if (rows.length === 0) return res.status(400).json({ message: "Chỉ được sửa lịch hẹn khi đang chờ xác nhận!" });
    const updateSql = `
      UPDATE lichhen SET id_bacsi=?, id_dichvu=?, ngay=?, gio=?, ghi_chu=? WHERE id=?
    `;
    db.query(updateSql, [id_bacsi, id_dichvu, ngay, gio, ghi_chu, id], (err2) => {
      if (err2) return res.status(500).json({ message: "Lỗi cập nhật lịch hẹn", error: err2 });
      res.json({ message: "Cập nhật lịch hẹn thành công!" });
    });
  });
});

// Hủy lịch hẹn (chỉ cho phép hủy nếu trạng thái là 'chờ xác nhận') và xóa khỏi CSDL
router.delete("/huy/:id", (req, res) => {
  const { id } = req.params;
  const checkSql = "SELECT * FROM lichhen WHERE id = ? AND trang_thai = 'chờ xác nhận'";
  db.query(checkSql, [id], (err, rows) => {
    if (err) return res.status(500).json({ message: "Lỗi kiểm tra lịch hẹn", error: err });
    if (rows.length === 0) return res.status(400).json({ message: "Chỉ được hủy lịch hẹn khi đang chờ xác nhận!" });
    
    // Bước 1: Xóa hồ sơ khám liên quan (nếu có) trước
    const deleteHoSoSql = "DELETE FROM hosokham WHERE id_lichhen = ?";
    db.query(deleteHoSoSql, [id], (err1) => {
      if (err1) return res.status(500).json({ message: "Lỗi xóa hồ sơ khám liên quan", error: err1 });
      
      // Bước 2: Sau đó xóa lịch hẹn
      const deleteLichHenSql = "DELETE FROM lichhen WHERE id = ?";
      db.query(deleteLichHenSql, [id], (err2) => {
        if (err2) return res.status(500).json({ message: "Lỗi xóa lịch hẹn", error: err2 });
        res.json({ message: "Đã hủy và xóa lịch hẹn thành công!" });
      });
    });
  });
});
