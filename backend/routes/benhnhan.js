import express from "express";
import db from "../database/db.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const router = express.Router();

// Lấy __dirname trong ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
      tk.email,
      bn.sdt,
      bn.dia_chi,
      bn.avatar
    FROM benhnhan bn
    JOIN taikhoan tk ON bn.id_taikhoan = tk.id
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

// 🟢 API: Kiểm tra hồ sơ đã đầy đủ chưa
router.get("/:id_taikhoan/check-complete", (req, res) => {
  const { id_taikhoan } = req.params;
  
  const sql = `
    SELECT ho_ten, ngay_sinh, gioi_tinh, sdt, dia_chi
    FROM benhnhan
    WHERE id_taikhoan = ?
  `;

  db.query(sql, [id_taikhoan], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi truy vấn database", error: err });
    }
    
    if (results.length === 0) {
      return res.json({ 
        success: true, 
        isComplete: false,
        message: "Chưa có hồ sơ bệnh nhân"
      });
    }

    const benhnhan = results[0];
    const isComplete = !!(
      benhnhan.ho_ten && 
      benhnhan.ngay_sinh && 
      benhnhan.gioi_tinh && 
      benhnhan.sdt && 
      benhnhan.dia_chi
    );

    res.json({ 
      success: true, 
      isComplete: isComplete,
      message: isComplete 
        ? "Hồ sơ đã đầy đủ" 
        : "Vui lòng cập nhật đầy đủ thông tin cá nhân"
    });
  });
});

// 🟢 API: Cập nhật thông tin bệnh nhân
router.put("/:id_taikhoan", (req, res) => {
  const { id_taikhoan } = req.params;
  const { ho_ten, ngay_sinh, gioi_tinh, email, sdt, dia_chi, avatar, avatar_filename } = req.body;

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

    // Xử lý avatar: nếu là base64 thì lưu thành file với tên gốc
    let avatarFileName = results[0].avatar; // Giữ avatar cũ nếu không có avatar mới
    
    if (avatar && avatar.startsWith('data:image') && avatar_filename) {
      // Tạo thư mục avatars nếu chưa có
      const avatarsDir = path.join(__dirname, '../../frontend/assets/images/avatars');
      if (!fs.existsSync(avatarsDir)) {
        fs.mkdirSync(avatarsDir, { recursive: true });
      }
      
      // Sử dụng tên file gốc
      const base64Data = avatar.replace(/^data:image\/\w+;base64,/, '');
      avatarFileName = avatar_filename;
      
      // Lưu file
      const filePath = path.join(avatarsDir, avatarFileName);
      fs.writeFileSync(filePath, base64Data, 'base64');
    }

    // Cập nhật thông tin bệnh nhân
    const updateBenhNhanSql = `
      UPDATE benhnhan 
      SET 
        ho_ten = ?,
        ngay_sinh = ?,
        gioi_tinh = ?,
        sdt = ?,
        dia_chi = ?,
        avatar = ?
      WHERE id_taikhoan = ?
    `;

    // Cập nhật email trong bảng taikhoan
    const updateEmailSql = `
      UPDATE taikhoan 
      SET email = ?
      WHERE id = ?
    `;

    db.query(
      updateBenhNhanSql,
      [ho_ten, ngaySinhValue, gioi_tinh, sdt, dia_chi, avatarFileName, id_taikhoan],
      (err2, result) => {
        if (err2) {
          console.error("❌ Lỗi cập nhật thông tin bệnh nhân:", err2);
          return res.status(500).json({ message: "Lỗi cập nhật database", error: err2 });
        }

        // Cập nhật email nếu có
        if (email) {
          db.query(updateEmailSql, [email, id_taikhoan], (err3) => {
            if (err3) {
              console.error("❌ Lỗi cập nhật email:", err3);
              // Vẫn trả về thành công vì thông tin bệnh nhân đã được cập nhật
            }
          });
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
