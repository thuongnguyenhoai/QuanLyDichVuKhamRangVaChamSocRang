import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 API: Lấy tất cả loại dịch vụ
router.get("/loai", (req, res) => {
  const sql = `SELECT id, ten_loai, mo_ta FROM loai_dichvu ORDER BY ten_loai ASC`;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn loại dịch vụ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    res.json({ success: true, data: results });
  });
});

// 🟢 API: Lấy tất cả dịch vụ
router.get("/", (req, res) => {
  const sql = `
    SELECT 
      dv.id,
      dv.ten_dich_vu,
      dv.mo_ta,
      dv.gia,
      dv.thoi_luong,
      dv.hinh_anh,
      dv.id_loai,
      ldv.ten_loai,
      ldv.mo_ta AS loai_mo_ta
    FROM dichvu dv
    LEFT JOIN loai_dichvu ldv ON dv.id_loai = ldv.id
    ORDER BY dv.id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn dịch vụ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    res.json({ success: true, data: results });
  });
});

// 🟢 API: Lấy dịch vụ theo loại
router.get("/loai/:id_loai", (req, res) => {
  const { id_loai } = req.params;
  
  const sql = `
    SELECT 
      dv.id,
      dv.ten_dich_vu,
      dv.mo_ta,
      dv.gia,
      dv.thoi_luong,
      dv.hinh_anh,
      dv.id_loai,
      ldv.ten_loai,
      ldv.mo_ta AS loai_mo_ta
    FROM dichvu dv
    LEFT JOIN loai_dichvu ldv ON dv.id_loai = ldv.id
    WHERE dv.id_loai = ?
    ORDER BY dv.gia ASC
  `;

  db.query(sql, [id_loai], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn dịch vụ theo loại:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    res.json({ success: true, data: results });
  });
});

// 🟢 API: Lấy chi tiết dịch vụ
router.get("/:id", (req, res) => {
  const { id } = req.params;
  
  const sql = `
    SELECT 
      dv.id,
      dv.ten_dich_vu,
      dv.mo_ta,
      dv.gia,
      dv.thoi_luong,
      dv.hinh_anh,
      dv.id_loai,
      ldv.ten_loai,
      ldv.mo_ta AS loai_mo_ta
    FROM dichvu dv
    LEFT JOIN loai_dichvu ldv ON dv.id_loai = ldv.id
    WHERE dv.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn chi tiết dịch vụ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy dịch vụ" });
    }

    res.json({ success: true, data: results[0] });
  });
});

// 🟢 API: Lấy danh sách bác sĩ thực hiện dịch vụ
router.get("/:id/bacsi", (req, res) => {
  const { id } = req.params;
  
  const sql = `
    SELECT 
      bs.id,
      bs.ho_ten,
      bs.chuyen_khoa,
      bs.kinh_nghiem,
      bs.sdt,
      bs.avatar
    FROM bacsi bs
    INNER JOIN bacsi_dichvu bd ON bs.id = bd.id_bacsi
    WHERE bd.id_dichvu = ?
    ORDER BY bs.kinh_nghiem DESC
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      console.error("Lỗi truy vấn bác sĩ theo dịch vụ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    res.json({ success: true, data: results });
  });
});

// 🟢 API: Lấy danh sách loại dịch vụ
router.get("/loai-dichvu/all", (req, res) => {
  const sql = `
    SELECT 
      id,
      ten_loai,
      mo_ta
    FROM loai_dichvu
    ORDER BY id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn loại dịch vụ:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    res.json({ success: true, data: results });
  });
});

export default router;
