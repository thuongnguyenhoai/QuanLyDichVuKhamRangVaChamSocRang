import express from "express";
import db from "../database/db.js";

const router = express.Router();

// Lấy tất cả đánh giá của một bệnh nhân
router.get("/:id_benhnhan", (req, res) => {
  const id_benhnhan = req.params.id_benhnhan;
  
  // Chuyển đổi id_taikhoan sang id_benhnhan nếu cần
  const getBenhNhanIdSql = "SELECT id FROM benhnhan WHERE id_taikhoan = ? OR id = ?";
  db.query(getBenhNhanIdSql, [id_benhnhan, id_benhnhan], (err0, benhNhanResult) => {
    if (err0) {
      console.error(err0);
      return res.status(500).json({ message: "Lỗi tìm bệnh nhân", error: err0 });
    }
    
    if (benhNhanResult.length === 0) {
      return res.json({ data: [] }); // Trả về mảng rỗng nếu không tìm thấy
    }
    
    const realBenhNhanId = benhNhanResult[0].id;
    
    const sql = `
      SELECT 
        dg.id,
        dg.id_benhnhan,
        dg.id_lichhen,
        dg.id_bacsi,
        dg.id_dichvu,
        dg.so_sao,
        dg.nhan_xet,
        dg.ngay_danhgia,
        d.ten_dich_vu,
        b.ho_ten AS bacsi_hoten
      FROM danhgia dg
        LEFT JOIN dichvu d ON dg.id_dichvu = d.id
        LEFT JOIN bacsi b ON dg.id_bacsi = b.id
      WHERE dg.id_benhnhan = ?
      ORDER BY dg.ngay_danhgia DESC;
    `;
    db.query(sql, [realBenhNhanId], (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi server", error: err });
      }
      res.json({ data: results });
    });
  });
});

// ✅ Lấy đánh giá theo dịch vụ (cho trang chi tiết dịch vụ)
router.get("/dichvu/:id_dichvu", (req, res) => {
  const { id_dichvu } = req.params;
  
  const sql = `
    SELECT 
      dg.id,
      dg.so_sao,
      dg.nhan_xet,
      dg.ngay_danhgia,
      bn.ho_ten AS benhnhan_hoten,
      b.ho_ten AS bacsi_hoten,
      d.ten_dich_vu
    FROM danhgia dg
      JOIN benhnhan bn ON dg.id_benhnhan = bn.id
      LEFT JOIN bacsi b ON dg.id_bacsi = b.id
      LEFT JOIN dichvu d ON dg.id_dichvu = d.id
    WHERE dg.id_dichvu = ?
    ORDER BY dg.ngay_danhgia DESC
    LIMIT 20;
  `;
  
  db.query(sql, [id_dichvu], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    res.json({ success: true, data: results });
  });
});

// ✅ Gửi đánh giá mới
router.post("/", (req, res) => {
  const { id_benhnhan, id_lichhen, id_bacsi, id_dichvu, so_sao, nhan_xet } = req.body;
  if (!id_benhnhan || !id_lichhen || !id_dichvu || !so_sao) {
    return res.status(400).json({ message: "Thiếu dữ liệu cần thiết (id_benhnhan, id_lichhen, id_dichvu, so_sao)" });
  }

  // Chuyển đổi id_taikhoan sang id_benhnhan nếu cần
  const getBenhNhanIdSql = "SELECT id FROM benhnhan WHERE id_taikhoan = ? OR id = ?";
  db.query(getBenhNhanIdSql, [id_benhnhan, id_benhnhan], (err0, benhNhanResult) => {
    if (err0) {
      console.error(err0);
      return res.status(500).json({ message: "Lỗi tìm bệnh nhân", error: err0 });
    }
    
    if (benhNhanResult.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy bệnh nhân" });
    }
    
    const realBenhNhanId = benhNhanResult[0].id;

    // Kiểm tra xem lịch hẹn này đã được đánh giá chưa
    const checkSql = "SELECT id FROM danhgia WHERE id_lichhen = ?";
    db.query(checkSql, [id_lichhen], (err, existing) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Lỗi kiểm tra đánh giá", error: err });
      }
      
      if (existing.length > 0) {
        return res.status(400).json({ message: "Bạn đã đánh giá lịch hẹn này rồi!" });
      }
      
      // Thêm đánh giá mới với id_benhnhan thực tế
      const sql = `
        INSERT INTO danhgia (id_benhnhan, id_lichhen, id_bacsi, id_dichvu, so_sao, nhan_xet)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      db.query(sql, [realBenhNhanId, id_lichhen, id_bacsi || null, id_dichvu, so_sao, nhan_xet || ""], (err, result) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Lỗi thêm đánh giá", error: err });
        }
        res.json({ message: "Đánh giá đã được ghi nhận!" });
      });
    });
  });
});

export default router;
