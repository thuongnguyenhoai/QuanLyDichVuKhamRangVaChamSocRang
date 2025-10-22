// backend/routes/auth.js
import express from "express";
import db from "../db.js";

const router = express.Router();

/* ----------------------- ĐĂNG NHẬP ----------------------- */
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
    });
  });
});

/* ----------------------- ĐĂNG KÝ ----------------------- */
router.post("/register", (req, res) => {
  const { username, password, role } = req.body;

  // Kiểm tra dữ liệu đầu vào
  if (!username || !password) {
    return res.status(400).json({ message: "Vui lòng nhập đủ thông tin" });
  }

  // Kiểm tra tài khoản có tồn tại chưa
  const checkSql = "SELECT * FROM taikhoan WHERE username = ?";
  db.query(checkSql, [username], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi kiểm tra tài khoản", error: err });
    }
    if (result.length > 0) {
      return res.status(409).json({ message: "Tên đăng nhập đã tồn tại" });
    }

    // Thêm tài khoản mới
    const insertSql = "INSERT INTO taikhoan (username, password, role) VALUES (?, ?, ?)";
    const roleValue = role || "benhnhan"; // mặc định là bệnh nhân
    db.query(insertSql, [username, password, roleValue], (err2, result2) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi thêm tài khoản", error: err2 });
      }
      res.status(201).json({ message: "Đăng ký thành công!" });
    });
  });
});

export default router;
