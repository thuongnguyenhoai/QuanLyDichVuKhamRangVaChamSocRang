import express from "express";
import db from "../database/db.js";

const router = express.Router();

// ✅ Lấy tất cả đánh giá của một bệnh nhân
router.get("/:id_benhnhan", (req, res) => {
  const id_benhnhan = req.params.id_benhnhan;
  const sql = `
    SELECT 
      dg.id,
      dg.id_benhnhan,
      dg.id_bacsi,
      dg.id_dichvu,
      dg.so_sao,
      dg.nhan_xet,
      dg.ngay_danhgia,
      d.ten_dich_vu,
      b.ho_ten AS bacsi_hoten
    FROM danhgia dg
      LEFT JOIN dichvu d ON dg.id_dichvu = d.id
      LEFT JOIN bacsi b ON dg.id_bacsi = b.id
    WHERE dg.id_benhnhan = ?
    ORDER BY dg.ngay_danhgia DESC;
  `;
  db.query(sql, [id_benhnhan], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    res.json({ data: results });
  });
});

// ✅ Gửi đánh giá mới
router.post("/", (req, res) => {
  const { id_benhnhan, id_bacsi, id_dichvu, so_sao, nhan_xet } = req.body;
  if (!id_benhnhan || !id_dichvu || !so_sao) {
    return res.status(400).json({ message: "Thiếu dữ liệu cần thiết" });
  }

  const sql = `
    INSERT INTO danhgia (id_benhnhan, id_bacsi, id_dichvu, so_sao, nhan_xet)
    VALUES (?, ?, ?, ?, ?)
  `;
  db.query(sql, [id_benhnhan, id_bacsi || null, id_dichvu, so_sao, nhan_xet || ""], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Lỗi thêm đánh giá", error: err });
    }
    res.json({ message: "Đánh giá đã được ghi nhận!" });
  });
});

export default router;
