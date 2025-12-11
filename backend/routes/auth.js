import express from "express";
import db from "../database/db.js";

const router = express.Router();

// xử lý đăng nhập
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const sql = "SELECT * FROM taikhoan WHERE email = ? AND password = ?";
  db.query(sql, [email, password], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    if (result.length === 0) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }
    const user = result[0];
    
    // Kiểm tra trạng thái tài khoản
    if (user.trang_thai === 'locked') {
      return res.status(403).json({ message: "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ admin!" });
    }
    
    res.json({
      message: "Đăng nhập thành công",
      role: user.role,
      userId: user.id,
      email: user.email
    });
  });
});

/* ============================================================
   🟢 API ĐĂNG KÝ (CÓ TẠO HỒ SƠ BỆNH NHÂN TỰ ĐỘNG)
   ============================================================ */
router.post("/register", (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Vui lòng nhập đủ thông tin" });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ message: "Email không hợp lệ" });
  }

  // 1️⃣ Kiểm tra tài khoản đã tồn tại chưa
  const checkSql = "SELECT * FROM taikhoan WHERE email = ?";
  db.query(checkSql, [email], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi kiểm tra tài khoản", error: err });
    if (result.length > 0) {
      return res.status(409).json({ message: "Email đã được đăng ký" });
    }

    // 2️⃣ Thêm tài khoản mới
    const insertSql = "INSERT INTO taikhoan (email, password, role) VALUES (?, ?, ?)";
    const roleValue = role || "benhnhan";
    db.query(insertSql, [email, password, roleValue], (err2, result2) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi thêm tài khoản", error: err2 });
      }

      // ✅ Nếu là bệnh nhân → tạo hồ sơ bệnh nhân trống
      if (roleValue === "benhnhan") {
        const taikhoan_id = result2.insertId;
        const sqlBenhNhan = `
          INSERT INTO benhnhan (id_taikhoan, ho_ten, ngay_sinh, gioi_tinh, sdt, dia_chi, avatar)
          VALUES (?, ?, NULL, NULL, NULL, NULL, NULL)
        `;
        db.query(sqlBenhNhan, [taikhoan_id, email], (err3) => {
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

/* ============================================================
   🔑 API ĐỔI MẬT KHẨU
   ============================================================ */
router.post("/change-password", (req, res) => {
  const { userId, currentPassword, newPassword } = req.body;

  // Validate input
  if (!userId || !currentPassword || !newPassword) {
    return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin" });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
  }

  // 1️⃣ Kiểm tra mật khẩu hiện tại
  const checkSql = "SELECT * FROM taikhoan WHERE id = ? AND password = ?";
  db.query(checkSql, [userId, currentPassword], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }

    if (result.length === 0) {
      return res.status(401).json({ message: "Mật khẩu hiện tại không đúng" });
    }

    // 2️⃣ Cập nhật mật khẩu mới
    const updateSql = "UPDATE taikhoan SET password = ? WHERE id = ?";
    db.query(updateSql, [newPassword, userId], (err2, result2) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi cập nhật mật khẩu", error: err2 });
      }

      res.json({ message: "Đổi mật khẩu thành công" });
    });
  });
});

/* ============================================================
   🔍 API KIỂM TRA TRẠNG THÁI TÀI KHOẢN
   ============================================================ */
router.get("/check-status/:userId", (req, res) => {
  const { userId } = req.params;

  const sql = "SELECT trang_thai FROM taikhoan WHERE id = ?";
  db.query(sql, [userId], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }

    if (result.length === 0) {
      return res.status(404).json({ message: "Tài khoản không tồn tại" });
    }

    res.json({ status: result[0].trang_thai });
  });
});

export default router;
