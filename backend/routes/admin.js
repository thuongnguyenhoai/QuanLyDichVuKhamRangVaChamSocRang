import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 API: Lấy danh sách tất cả tài khoản
router.get("/accounts", (req, res) => {
  const sql = `
    SELECT 
      id,
      email,
      role,
      trang_thai,
      ngay_tao
    FROM taikhoan
    ORDER BY ngay_tao DESC
  `;
  
  db.query(sql, (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi truy vấn", error: err });
    }
    res.json({ success: true, data: results });
  });
});

// 🟢 API: Cập nhật trạng thái tài khoản (khóa/mở khóa)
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

export default router;
