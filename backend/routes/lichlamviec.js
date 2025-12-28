import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 MIDDLEWARE: Tự động xóa lịch làm việc cũ (tuần trước) khi có request
function cleanOldSchedules() {
  // Tính ngày đầu tuần hiện tại (Thứ 2)
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Số ngày từ hôm nay về T2
  
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - daysToMonday);
  startOfWeek.setHours(0, 0, 0, 0);
  
  const startOfWeekStr = startOfWeek.toISOString().split('T')[0];
  
  // Xóa chỉ những lịch làm việc cũ KHÔNG có lịch hẹn nào tham chiếu
  const deleteSql = `
    DELETE FROM lich_lam_viec 
    WHERE ngay < ? 
    AND id NOT IN (SELECT DISTINCT id_lichlamviec FROM lichhen WHERE id_lichlamviec IS NOT NULL)
  `;
  
  db.query(deleteSql, [startOfWeekStr], (err, result) => {
    if (err) {
      console.error("❌ Lỗi xóa lịch làm việc cũ:", err);
    } else if (result.affectedRows > 0) {
      console.log(`🧹 Đã xóa ${result.affectedRows} lịch làm việc cũ không có lịch hẹn (trước ${startOfWeekStr})`);
    }
  });
}

// Gọi hàm dọn dẹp khi server khởi động
cleanOldSchedules();

// 🟢 API: Lấy tất cả lịch làm việc của bác sĩ (chỉ từ tuần này trở đi)
router.get("/bacsi/:id_bacsi", (req, res) => {
  const { id_bacsi } = req.params;
  
  // Tính ngày đầu tuần hiện tại (Thứ 2)
  const today = new Date();
  const dayOfWeek = today.getDay();
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - daysToMonday);
  const startOfWeekStr = startOfWeek.toISOString().split('T')[0];
  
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
    WHERE llv.id_bacsi = ? AND llv.ngay >= ?
    ORDER BY llv.ngay ASC, llv.gio_bat_dau ASC
  `;

  db.query(sql, [id_bacsi, startOfWeekStr], (err, results) => {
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

// 🟢 API: Lấy các ngày làm việc của bác sĩ (từ hôm nay trở đi trong tuần này và tương lai)
router.get("/bacsi/:id_bacsi/ngay-lam-viec", (req, res) => {
  const { id_bacsi } = req.params;
  
  // Chỉ lấy ngày từ hôm nay trở đi (không lấy ngày trong quá khứ)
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

// 🟢 API: Lấy chi tiết 1 lịch làm việc
router.get("/:id", (req, res) => {
  const { id } = req.params;
  
  db.query("SELECT * FROM lich_lam_viec WHERE id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ message: "Lỗi truy vấn", error: err });
    if (results.length === 0) return res.status(404).json({ message: "Không tìm thấy" });
    
    const data = results[0];
    if (data.ngay instanceof Date) {
      // Format date theo local timezone để tránh lệch ngày
      const year = data.ngay.getFullYear();
      const month = String(data.ngay.getMonth() + 1).padStart(2, '0');
      const day = String(data.ngay.getDate()).padStart(2, '0');
      data.ngay = `${year}-${month}-${day}`;
    }
    res.json(data);
  });
});

// 🟢 API: Thêm lịch làm việc mới
router.post("/", (req, res) => {
  const { id_bacsi, ngay, gio_bat_dau, gio_ket_thuc, ghi_chu } = req.body;
  
  if (!id_bacsi || !ngay || !gio_bat_dau || !gio_ket_thuc) {
    return res.status(400).json({ message: "Thiếu thông tin bắt buộc" });
  }
  
  // Kiểm tra ngày không được là ngày trong quá khứ
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(ngay);
  selectedDate.setHours(0, 0, 0, 0);
  
  if (selectedDate < today) {
    return res.status(400).json({ message: "Không được thêm lịch cho các ngày đã qua!" });
  }
  
  // Lấy id bác sĩ từ id_taikhoan
  const getBacsiId = "SELECT id FROM bacsi WHERE id_taikhoan = ?";
  db.query(getBacsiId, [id_bacsi], (err, bacsiResult) => {
    if (err || bacsiResult.length === 0) {
      return res.status(400).json({ message: "Không tìm thấy bác sĩ" });
    }
    
    const bacsiId = bacsiResult[0].id;
    
    const sql = `INSERT INTO lich_lam_viec (id_bacsi, ngay, gio_bat_dau, gio_ket_thuc, ghi_chu) VALUES (?, ?, ?, ?, ?)`;
    db.query(sql, [bacsiId, ngay, gio_bat_dau, gio_ket_thuc, ghi_chu || null], (err2, result) => {
      if (err2) return res.status(500).json({ message: "Lỗi thêm lịch", error: err2 });
      res.json({ message: "Thêm lịch thành công!", id: result.insertId });
    });
  });
});

// 🟢 API: Cập nhật lịch làm việc
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { ngay, gio_bat_dau, gio_ket_thuc, ghi_chu } = req.body;
  
  const sql = `UPDATE lich_lam_viec SET ngay = ?, gio_bat_dau = ?, gio_ket_thuc = ?, ghi_chu = ? WHERE id = ?`;
  db.query(sql, [ngay, gio_bat_dau, gio_ket_thuc, ghi_chu || null, id], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi cập nhật", error: err });
    res.json({ message: "Cập nhật thành công!" });
  });
});

// 🟢 API: Xóa lịch làm việc
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  
  db.query("DELETE FROM lich_lam_viec WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi xóa", error: err });
    res.json({ message: "Xóa thành công!" });
  });
});

export default router;
