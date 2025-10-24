import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 API: Lấy thông tin bệnh nhân theo id_taikhoan
router.get("/:id_taikhoan", (req, res) => {
  const { id_taikhoan } = req.params;
  
  const sql = `
    SELECT 
      bn.id,
      bn.id_taikhoan,
      bn.ho_ten,
      bn.ngay_sinh,
      bn.gioi_tinh,
      bn.email,
      bn.sdt,
      bn.dia_chi,
      bn.avatar
    FROM benhnhan bn
    WHERE bn.id_taikhoan = ?
  `;

  db.query(sql, [id_taikhoan], (err, results) => {
    if (err) {
      console.error("❌ Lỗi truy vấn thông tin bệnh nhân:", err);
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy thông tin bệnh nhân" });
    }

    res.json({ success: true, data: results[0] });
  });
});

// 🟢 API: Cập nhật thông tin bệnh nhân
router.put("/:id_taikhoan", (req, res) => {
  const { id_taikhoan } = req.params;
  const { ho_ten, ngay_sinh, gioi_tinh, email, sdt, dia_chi, avatar } = req.body;

  // Kiểm tra xem bệnh nhân có tồn tại không
  const checkSql = "SELECT * FROM benhnhan WHERE id_taikhoan = ?";
  
  db.query(checkSql, [id_taikhoan], (err, results) => {
    if (err) {
      console.error("❌ Lỗi kiểm tra bệnh nhân:", err);
      return res.status(500).json({ message: "Lỗi kiểm tra database", error: err });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy bệnh nhân" });
    }

    // Xử lý ngày sinh: nếu rỗng thì set NULL
    const ngaySinhValue = ngay_sinh && ngay_sinh.trim() !== '' ? ngay_sinh : null;

    // Cập nhật thông tin
    const updateSql = `
      UPDATE benhnhan 
      SET 
        ho_ten = ?,
        ngay_sinh = ?,
        gioi_tinh = ?,
        email = ?,
        sdt = ?,
        dia_chi = ?,
        avatar = ?
      WHERE id_taikhoan = ?
    `;

    db.query(
      updateSql,
      [ho_ten, ngaySinhValue, gioi_tinh, email, sdt, dia_chi, avatar, id_taikhoan],
      (err2, result) => {
        if (err2) {
          console.error("❌ Lỗi cập nhật thông tin bệnh nhân:", err2);
          return res.status(500).json({ message: "Lỗi cập nhật database", error: err2 });
        }

        res.json({ 
          success: true, 
          message: "Cập nhật thông tin thành công!",
          affectedRows: result.affectedRows 
        });
      }
    );
  });
});

export default router;
