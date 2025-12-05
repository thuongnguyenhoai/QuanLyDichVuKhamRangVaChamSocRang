import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 API: Lấy tất cả lịch làm việc của bác sĩ
router.get("/bacsi/:id_bacsi", (req, res) => {
  const { id_bacsi } = req.params;
  
  const sql = `
    SELECT 
      llv.id,
      llv.id_bacsi,
      llv.ngay,
      llv.gio_bat_dau,
      llv.gio_ket_thuc,
      llv.ghi_chu,
      bs.ho_ten,
      bs.chuyen_khoa
    FROM lich_lam_viec llv
    LEFT JOIN bacsi bs ON llv.id_bacsi = bs.id
    WHERE llv.id_bacsi = ?
    ORDER BY llv.ngay ASC, llv.gio_bat_dau ASC
  `;

  db.query(sql, [id_bacsi], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn lịch làm việc:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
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
    
    res.json({ success: true, data: formattedResults });
  });
});

// 🟢 API: Lấy lịch làm việc của bác sĩ trong ngày cụ thể
router.get("/bacsi/:id_bacsi/ngay/:ngay", (req, res) => {
  const { id_bacsi, ngay } = req.params;
  
  const sql = `
    SELECT 
      id,
      id_bacsi,
      ngay,
      gio_bat_dau,
      gio_ket_thuc,
      ghi_chu
    FROM lich_lam_viec
    WHERE id_bacsi = ? AND ngay = ?
  `;

  db.query(sql, [id_bacsi, ngay], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn lịch làm việc theo ngày:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    res.json({ success: true, data: results });
  });
});

// 🟢 API: Lấy các ngày làm việc của bác sĩ (từ hôm nay trở đi)
router.get("/bacsi/:id_bacsi/ngay-lam-viec", (req, res) => {
  const { id_bacsi } = req.params;
  
  const sql = `
    SELECT DISTINCT ngay
    FROM lich_lam_viec
    WHERE id_bacsi = ? AND ngay >= CURDATE()
    ORDER BY ngay ASC
  `;

  db.query(sql, [id_bacsi], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn ngày làm việc:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    const dates = results.map(row => row.ngay);
    res.json({ success: true, data: dates });
  });
});

export default router;
