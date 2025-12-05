import express from "express";
import db from "../database/db.js";

const router = express.Router();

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

export default router;
