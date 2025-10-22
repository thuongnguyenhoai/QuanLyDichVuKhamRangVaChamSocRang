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
