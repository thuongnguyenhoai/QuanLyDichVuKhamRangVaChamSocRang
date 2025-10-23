import express from "express";
import db from "../database/db.js"; // ⚠️ đường dẫn này đúng theo cấu trúc bạn đã gửi cho mình

const router = express.Router();

// 🟢 API: Lấy danh sách hồ sơ khám
router.get("/", (req, res) => {
  const sql = `
    SELECT 
      h.id AS id_hoso,
      h.chan_doan,
      h.ngay_tao AS hoso_ngaytao,
      d.ten_dich_vu,
      b.ho_ten AS bacsi_hoten,
      l.trang_thai
    FROM hosokham h
      LEFT JOIN lichhen l ON h.id_lichhen = l.id
      LEFT JOIN dichvu d ON l.id_dichvu = d.id
      LEFT JOIN bacsi b ON l.id_bacsi = b.id
    ORDER BY h.ngay_tao DESC;
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn hosokham:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    res.json({ data: results });
  });
});

// 🟢 API: Lấy chi tiết hồ sơ khám theo ID
router.get("/:id", (req, res) => {
  const id = req.params.id;
  const sql = `
    SELECT 
      h.id AS id_hoso,
      h.chan_doan,
      h.dieu_tri,
      h.ghi_chu AS hoso_ghi_chu,
      h.ngay_tao AS hoso_ngaytao,
      l.ngay AS lichhen_ngay,
      l.gio AS lichhen_gio,
      d.ten_dich_vu,
      b.ho_ten AS bacsi_hoten,
      b.chuyen_khoa AS bacsi_chuyenkhoa,
      bn.ho_ten AS benhnhan_hoten,
      bn.sdt AS benhnhan_sdt,
      bn.email AS benhnhan_email
    FROM hosokham h
      LEFT JOIN lichhen l ON h.id_lichhen = l.id
      LEFT JOIN dichvu d ON l.id_dichvu = d.id
      LEFT JOIN bacsi b ON l.id_bacsi = b.id
      LEFT JOIN benhnhan bn ON l.id_benhnhan = bn.id
    WHERE h.id = ?;
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn chi tiết hồ sơ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    if (results.length === 0)
      return res.status(404).json({ message: "Không tìm thấy hồ sơ" });

    res.json({ data: results[0] });
  });
});

export default router;
