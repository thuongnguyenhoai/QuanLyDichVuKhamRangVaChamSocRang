// backend/routes/auth.js
import express from "express";
import db from "../database/db.js";

const router = express.Router();

/* ============================================================
   🟢 API ĐĂNG NHẬP
   ============================================================ */
router.post("/login", (req, res) => {
  const { username, password } = req.body;
  const sql = "SELECT * FROM taikhoan WHERE username = ? AND password = ?";
  db.query(sql, [username, password], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    if (result.length === 0) {
      return res.status(401).json({ message: "Sai tài khoản hoặc mật khẩu" });
    }
    const user = result[0];
    res.json({
      message: "Đăng nhập thành công",
      role: user.role,
      userId: user.id,
      username: user.username,
    });
  });
});

/* ============================================================
   🟢 API ĐĂNG KÝ (CÓ TẠO HỒ SƠ BỆNH NHÂN TỰ ĐỘNG)
   ============================================================ */
router.post("/register", (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Vui lòng nhập đủ thông tin" });
  }

  // 1️⃣ Kiểm tra tài khoản đã tồn tại chưa
  const checkSql = "SELECT * FROM taikhoan WHERE username = ?";
  db.query(checkSql, [username], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi kiểm tra tài khoản", error: err });
    }
    if (result.length > 0) {
      return res.status(409).json({ message: "Tên đăng nhập đã tồn tại" });
    }

    // 2️⃣ Thêm tài khoản mới
    const insertSql = "INSERT INTO taikhoan (username, password, role) VALUES (?, ?, ?)";
    const roleValue = role || "benhnhan";
    db.query(insertSql, [username, password, roleValue], (err2, result2) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi thêm tài khoản", error: err2 });
      }

      // ✅ Nếu là bệnh nhân → tạo hồ sơ bệnh nhân trống
      if (roleValue === "benhnhan") {
        const taikhoan_id = result2.insertId;
        const sqlBenhNhan = `
          INSERT INTO benhnhan (id_taikhoan, ho_ten, ngay_sinh, gioi_tinh, email, sdt, dia_chi, avatar)
          VALUES (?, ?, NULL, NULL, NULL, NULL, NULL, NULL)
        `;
        db.query(sqlBenhNhan, [taikhoan_id, username], (err3) => {
          if (err3) {
            console.error("Lỗi thêm hồ sơ bệnh nhân:", err3);
            // Không cần trả lỗi ra ngoài để tránh làm hỏng quá trình đăng ký
          }
        });
      }

      // 3️⃣ Phản hồi về frontend
      res.status(201).json({ message: "Đăng ký thành công!" });
    });
  });
});

export default router;
