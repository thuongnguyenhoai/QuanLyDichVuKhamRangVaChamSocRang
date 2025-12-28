import express from "express";
import db from "../database/db.js";

const router = express.Router();

// Lấy hồ sơ khám theo id lịch hẹn
router.get("/lichhen/:id_lichhen", (req, res) => {
  const { id_lichhen } = req.params;
  db.query("SELECT * FROM hosokham WHERE id_lichhen = ?", [id_lichhen], (err, results) => {
    if (err) return res.status(500).json({ message: "Lỗi truy vấn", error: err });
    res.json({ success: true, data: results });
  });
});

// Thêm hồ sơ khám mới
router.post("/", (req, res) => {
  const { id_lichhen, chan_doan, dieu_tri, ghi_chu } = req.body;
  if (!id_lichhen || !chan_doan || !dieu_tri) {
    return res.status(400).json({ message: "Thiếu thông tin bắt buộc" });
  }
  
  // Bắt đầu transaction để đảm bảo tất cả thao tác đều thành công
  db.beginTransaction((err) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi bắt đầu transaction", error: err });
    }
    
    // 1. Lấy thông tin lịch hẹn và dịch vụ
    db.query(
      `SELECT lh.id_benhnhan, lh.id_dichvu, dv.gia, dv.ten_dich_vu 
       FROM lichhen lh 
       JOIN dichvu dv ON lh.id_dichvu = dv.id 
       WHERE lh.id = ?`,
      [id_lichhen],
      (err0, lichhenData) => {
        if (err0 || lichhenData.length === 0) {
          return db.rollback(() => {
            res.status(500).json({ message: "Lỗi lấy thông tin lịch hẹn", error: err0 });
          });
        }
        
        const { id_benhnhan, id_dichvu, gia } = lichhenData[0];
        
        // 2. Thêm hồ sơ khám
        db.query(
          "INSERT INTO hosokham (id_lichhen, chan_doan, dieu_tri, ghi_chu) VALUES (?, ?, ?, ?)",
          [id_lichhen, chan_doan, dieu_tri, ghi_chu || null],
          (err1, result1) => {
            if (err1) {
              return db.rollback(() => {
                res.status(500).json({ message: "Lỗi thêm hồ sơ khám", error: err1 });
              });
            }
            
            // 3. Cập nhật trạng thái lịch hẹn thành "Đã khám"
            db.query(
              "UPDATE lichhen SET trang_thai = 'Đã khám' WHERE id = ?",
              [id_lichhen],
              (err2) => {
                if (err2) {
                  return db.rollback(() => {
                    res.status(500).json({ message: "Lỗi cập nhật trạng thái lịch hẹn", error: err2 });
                  });
                }
                
                // 4. Tạo hóa đơn tự động (đã thanh toán)
                db.query(
                  `INSERT INTO hoadon (id_benhnhan, id_lichhen, tong_tien, trang_thai) 
                   VALUES (?, ?, ?, 'Đã thanh toán')`,
                  [id_benhnhan, id_lichhen, gia],
                  (err3, result3) => {
                    if (err3) {
                      return db.rollback(() => {
                        res.status(500).json({ message: "Lỗi tạo hóa đơn", error: err3 });
                      });
                    }
                    
                    const id_hoadon = result3.insertId;
                    
                    // 5. Thêm chi tiết hóa đơn
                    db.query(
                      `INSERT INTO chitiet_hoadon (id_hoadon, id_dichvu, so_luong, don_gia, thanh_tien) 
                       VALUES (?, ?, 1, ?, ?)`,
                      [id_hoadon, id_dichvu, gia, gia],
                      (err4) => {
                        if (err4) {
                          return db.rollback(() => {
                            res.status(500).json({ message: "Lỗi tạo chi tiết hóa đơn", error: err4 });
                          });
                        }
                        
                        // Commit transaction nếu tất cả thao tác đều thành công
                        db.commit((err5) => {
                          if (err5) {
                            return db.rollback(() => {
                              res.status(500).json({ message: "Lỗi commit transaction", error: err5 });
                            });
                          }
                          
                          res.json({ 
                            success: true, 
                            id: result1.insertId,
                            id_hoadon: id_hoadon,
                            message: "Đã hoàn thành khám bệnh, cập nhật trạng thái và tạo hóa đơn"
                          });
                        });
                      }
                    );
                  }
                );
              }
            );
          }
        );
      }
    );
  });
});

// Xóa hồ sơ khám
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM hosokham WHERE id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi xóa", error: err });
    res.json({ success: true });
  });
});

// Lấy tất cả hồ sơ khám của một bệnh nhân (nhận id_taikhoan)
router.get("/benhnhan/:id_taikhoan", (req, res) => {
  const { id_taikhoan } = req.params;
  
  // 1️⃣ Tìm id_benhnhan từ id_taikhoan
  const findBenhNhanSql = "SELECT id FROM benhnhan WHERE id_taikhoan = ?";
  
  db.query(findBenhNhanSql, [id_taikhoan], (err, benhNhanResult) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }
    
    if (benhNhanResult.length === 0) {
      return res.json({ success: true, data: [] }); // Trả về mảng rỗng nếu chưa có hồ sơ
    }
    
    const id_benhnhan = benhNhanResult[0].id;
    
    // 2️⃣ Lấy danh sách hồ sơ khám
    const sql = `
      SELECT 
        hk.id AS id_hoso,
        hk.id_lichhen,
        hk.chan_doan,
        hk.dieu_tri,
        hk.ghi_chu AS hoso_ghi_chu,
        hk.ngay_tao AS hoso_ngaytao,
        lh.id_benhnhan,
        lh.id_bacsi,
        lh.id_dichvu,
        lh.ngay AS lichhen_ngay,
        lh.gio AS lichhen_gio,
        lh.trang_thai,
        lh.ghi_chu AS lichhen_ghi_chu,
        bn.ho_ten AS benhnhan_hoten,
        bn.sdt AS benhnhan_sdt,
        tk.email AS benhnhan_email,
        bs.ho_ten AS bacsi_hoten,
        bs.chuyen_khoa AS bacsi_chuyenkhoa,
        dv.ten_dich_vu,
        dv.gia AS dich_vu_gia
      FROM hosokham hk
      JOIN lichhen lh ON hk.id_lichhen = lh.id
      JOIN benhnhan bn ON lh.id_benhnhan = bn.id
      JOIN taikhoan tk ON bn.id_taikhoan = tk.id
      JOIN bacsi bs ON lh.id_bacsi = bs.id
      JOIN dichvu dv ON lh.id_dichvu = dv.id
      WHERE lh.id_benhnhan = ?
      ORDER BY hk.ngay_tao DESC
    `;
    
    db.query(sql, [id_benhnhan], (err2, results) => {
      if (err2) return res.status(500).json({ message: "Lỗi truy vấn", error: err2 });

      // Format ngày về dạng YYYY-MM-DD cho tất cả records
      const formattedResults = results.map(item => {
        if (item.lichhen_ngay instanceof Date) {
          const year = item.lichhen_ngay.getFullYear();
          const month = String(item.lichhen_ngay.getMonth() + 1).padStart(2, '0');
          const day = String(item.lichhen_ngay.getDate()).padStart(2, '0');
          item.lichhen_ngay = `${year}-${month}-${day}`;
        }
        return item;
      });

      res.json({ success: true, data: formattedResults });
    });
  });
});

// Lấy chi tiết hồ sơ khám theo id
router.get("/:id", (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT 
      hk.id AS id_hoso,
      hk.id_lichhen,
      hk.chan_doan,
      hk.dieu_tri,
      hk.ghi_chu AS hoso_ghi_chu,
      hk.ngay_tao AS hoso_ngaytao,
      lh.id_benhnhan,
      lh.id_bacsi,
      lh.id_dichvu,
      lh.ngay AS lichhen_ngay,
      lh.gio AS lichhen_gio,
      lh.trang_thai,
      lh.ghi_chu AS lichhen_ghi_chu,
      bn.ho_ten AS benhnhan_hoten,
      bn.sdt AS benhnhan_sdt,
      tk.email AS benhnhan_email,
      bs.ho_ten AS bacsi_hoten,
      bs.chuyen_khoa AS bacsi_chuyenkhoa,
      dv.ten_dich_vu,
      dv.gia AS dich_vu_gia
    FROM hosokham hk
    JOIN lichhen lh ON hk.id_lichhen = lh.id
    JOIN benhnhan bn ON lh.id_benhnhan = bn.id
    JOIN taikhoan tk ON bn.id_taikhoan = tk.id
    JOIN bacsi bs ON lh.id_bacsi = bs.id
    JOIN dichvu dv ON lh.id_dichvu = dv.id
    WHERE hk.id = ?
    LIMIT 1
  `;
  db.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json({ message: "Lỗi truy vấn", error: err });
    if (results.length === 0) return res.status(404).json({ message: "Không tìm thấy hồ sơ khám" });

    // Format ngày về dạng YYYY-MM-DD
    const data = results[0];
    if (data.lichhen_ngay instanceof Date) {
      const year = data.lichhen_ngay.getFullYear();
      const month = String(data.lichhen_ngay.getMonth() + 1).padStart(2, '0');
      const day = String(data.lichhen_ngay.getDate()).padStart(2, '0');
      data.lichhen_ngay = `${year}-${month}-${day}`;
    }

    res.json({ success: true, data: data });
  });
});

export default router;
