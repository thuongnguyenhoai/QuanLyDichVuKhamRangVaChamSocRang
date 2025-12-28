import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 API: Lấy danh sách slots trống trong ca làm việc
router.get("/slots-trong", (req, res) => {
  const { id_bacsi, ngay, id_lichlamviec } = req.query;

  if (!id_bacsi || !ngay || !id_lichlamviec) {
    return res.status(400).json({ message: "Thiếu thông tin: id_bacsi, ngay, id_lichlamviec" });
  }

  // Lấy thông tin ca làm việc
  const sqlCa = `SELECT gio_bat_dau, gio_ket_thuc FROM lich_lam_viec WHERE id = ?`;

  db.query(sqlCa, [id_lichlamviec], (err, caLamViec) => {
    if (err || caLamViec.length === 0) {
      return res.status(500).json({ message: "Không tìm thấy ca làm việc" });
    }

    const { gio_bat_dau, gio_ket_thuc } = caLamViec[0];

    // Lấy các giờ đã đặt
    const sqlDaDat = `
      SELECT gio 
      FROM lichhen 
      WHERE id_bacsi = ? AND ngay = ? AND trang_thai != 'da_huy'
    `;

    db.query(sqlDaDat, [id_bacsi, ngay], (err, lichDaDat) => {
      if (err) {
        return res.status(500).json({ message: "Lỗi truy vấn" });
      }

      // Tạo danh sách slots (mỗi slot 30 phút)
      const slots = [];
      const gioDaDat = lichDaDat.map(row => row.gio);

      let [gio, phut] = gio_bat_dau.split(':').map(Number);
      const [gioKetThuc, phutKetThuc] = gio_ket_thuc.split(':').map(Number);

      while (gio < gioKetThuc || (gio === gioKetThuc && phut < phutKetThuc)) {
        const timeStr = `${String(gio).padStart(2, '0')}:${String(phut).padStart(2, '0')}:00`;
        const available = !gioDaDat.includes(timeStr);

        slots.push({
          gio: timeStr,
          hien_thi: `${String(gio).padStart(2, '0')}:${String(phut).padStart(2, '0')}`,
          available: available
        });

        // Tăng 30 phút
        phut += 30;
        if (phut >= 60) {
          gio += 1;
          phut = 0;
        }
      }

      res.json({ success: true, data: slots });
    });
  });
});

// API đặt lịch mới
router.post("/", (req, res) => {
  const { id_benhnhan, id_bacsi, id_dichvu, id_lichlamviec, ngay, gio, ghi_chu } = req.body;

  if (!id_benhnhan || !id_bacsi || !id_dichvu || !id_lichlamviec || !ngay || !gio) {
    return res.status(400).json({ message: "Thiếu thông tin bắt buộc!" });
  }

  // 1️⃣ Tìm id bệnh nhân từ id_taikhoan và kiểm tra hồ sơ đầy đủ
  const findBenhNhanSql = `
    SELECT id, ho_ten, ngay_sinh, gioi_tinh, sdt, dia_chi 
    FROM benhnhan 
    WHERE id_taikhoan = ?
  `;

  db.query(findBenhNhanSql, [id_benhnhan], (err, benhNhanResult) => {
    if (err) {
      console.error("❌ Lỗi tìm bệnh nhân:", err);
      return res.status(500).json({ message: "Lỗi máy chủ!" });
    }

    if (benhNhanResult.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy hồ sơ bệnh nhân!",
        requireUpdate: true
      });
    }

    const benhnhan = benhNhanResult[0];

    // 2️⃣ Kiểm tra hồ sơ đã đầy đủ chưa
    if (!benhnhan.ho_ten || !benhnhan.ngay_sinh || !benhnhan.gioi_tinh || !benhnhan.sdt || !benhnhan.dia_chi) {
      return res.status(400).json({
        message: "Vui lòng cập nhật đầy đủ thông tin cá nhân trước khi đặt lịch!",
        requireUpdate: true
      });
    }

    const realBenhNhanId = benhnhan.id;

    // Format ngày thành YYYY-MM-DD (loại bỏ timezone)
    let formattedDate = ngay;
    if (ngay.includes('T')) {
      formattedDate = ngay.split('T')[0];
    }

    // 3️⃣ Thêm lịch hẹn
    const sql = `
      INSERT INTO lichhen (id_benhnhan, id_bacsi, id_dichvu, id_lichlamviec, ngay, gio, ghi_chu, trang_thai)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'Chờ xác nhận')
    `;

    db.query(sql, [realBenhNhanId, id_bacsi, id_dichvu, id_lichlamviec, formattedDate, gio, ghi_chu], (err2, result) => {
      if (err2) {
        console.error("❌ Lỗi khi thêm lịch hẹn:", err2);
        return res.status(500).json({ message: "Lỗi máy chủ!" });
      }
      res.status(200).json({ message: "Đặt lịch thành công!", id_lichhen: result.insertId });
    });
  });
});

// 🟢 API: Lấy danh sách lịch hẹn của bệnh nhân (nhận id_taikhoan)
router.get("/benhnhan/:id_taikhoan", (req, res) => {
  const { id_taikhoan } = req.params;

  // 1️⃣ Tìm id_benhnhan từ id_taikhoan
  const findBenhNhanSql = "SELECT id FROM benhnhan WHERE id_taikhoan = ?";

  db.query(findBenhNhanSql, [id_taikhoan], (err, benhNhanResult) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi server", error: err });
    }

    if (benhNhanResult.length === 0) {
      return res.json([]); // Trả về mảng rỗng nếu chưa có hồ sơ
    }

    const id_benhnhan = benhNhanResult[0].id;

    // 2️⃣ Lấy danh sách lịch hẹn
    const sql = `
      SELECT lh.*, bs.ho_ten AS ten_bacsi, dv.ten_dich_vu, dv.hinh_anh AS hinh_anh_dichvu
      FROM lichhen lh
      JOIN bacsi bs ON lh.id_bacsi = bs.id
      JOIN dichvu dv ON lh.id_dichvu = dv.id
      WHERE lh.id_benhnhan = ?
      ORDER BY lh.ngay ASC, lh.gio ASC
    `;

    db.query(sql, [id_benhnhan], (err2, result) => {
      if (err2) {
        return res.status(500).json({ message: "Lỗi server", error: err2 });
      }

      // Format ngày về dạng YYYY-MM-DD cho tất cả records
      const formattedResult = result.map(item => {
        if (item.ngay instanceof Date) {
          const year = item.ngay.getFullYear();
          const month = String(item.ngay.getMonth() + 1).padStart(2, '0');
          const day = String(item.ngay.getDate()).padStart(2, '0');
          item.ngay = `${year}-${month}-${day}`;
        }
        return item;
      });

      res.json(formattedResult);
    });
  });
});

// 🟢 API: Lấy chi tiết 1 lịch hẹn để sửa
router.get("/:id", (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      lh.id, lh.id_benhnhan, lh.id_bacsi, lh.id_dichvu, 
      lh.id_lichlamviec, lh.ngay, lh.gio, lh.ghi_chu, lh.trang_thai,
      bs.ho_ten AS ten_bacsi, dv.ten_dich_vu AS ten_dichvu
    FROM lichhen lh
    LEFT JOIN bacsi bs ON lh.id_bacsi = bs.id
    LEFT JOIN dichvu dv ON lh.id_dichvu = dv.id
    WHERE lh.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Lỗi truy vấn", error: err });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });
    }

    // Format ngày về dạng YYYY-MM-DD để tránh lỗi timezone
    const lichHen = results[0];
    if (lichHen.ngay instanceof Date) {
      const year = lichHen.ngay.getFullYear();
      const month = String(lichHen.ngay.getMonth() + 1).padStart(2, '0');
      const day = String(lichHen.ngay.getDate()).padStart(2, '0');
      lichHen.ngay = `${year}-${month}-${day}`;
    }

    res.json(lichHen);
  });
});

// 🟢 API: Cập nhật lịch hẹn
router.put("/:id", (req, res) => {
  const { id } = req.params;
  const { id_dichvu, id_bacsi, id_lichlamviec, ngay, gio, ghi_chu } = req.body;

  if (!id_dichvu || !id_bacsi || !id_lichlamviec || !ngay || !gio) {
    return res.status(400).json({ message: "Thiếu thông tin bắt buộc" });
  }

  // Format ngày nếu có timezone
  let ngayFormatted = ngay;
  if (ngay.includes('T')) {
    ngayFormatted = ngay.split('T')[0];
  }

  // Kiểm tra chỉ cho phép sửa nếu đang chờ xác nhận
  const checkSql = "SELECT * FROM lichhen WHERE id = ? AND trang_thai = 'Chờ xác nhận'";
  db.query(checkSql, [id], (err, rows) => {
    if (err) return res.status(500).json({ message: "Lỗi kiểm tra lịch hẹn", error: err });
    if (rows.length === 0) return res.status(400).json({ message: "Chỉ được sửa lịch hẹn khi đang chờ xác nhận!" });

    const sql = `
      UPDATE lichhen 
      SET id_dichvu = ?, id_bacsi = ?, id_lichlamviec = ?, ngay = ?, gio = ?, ghi_chu = ?
      WHERE id = ?
    `;

    db.query(sql, [id_dichvu, id_bacsi, id_lichlamviec, ngayFormatted, gio, ghi_chu || null, id], (err, result) => {
      if (err) {
        return res.status(500).json({ message: "Lỗi cập nhật lịch hẹn", error: err });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });
      }

      res.json({ message: "Cập nhật lịch hẹn thành công!" });
    });
  });
});

// 🟢 API: Hủy lịch hẹn (chuyển sang trạng thái Đã hủy)
router.put("/huy/:id", (req, res) => {
  const { id } = req.params;
  const checkSql = "SELECT * FROM lichhen WHERE id = ? AND trang_thai = 'Chờ xác nhận'";
  db.query(checkSql, [id], (err, rows) => {
    if (err) return res.status(500).json({ message: "Lỗi kiểm tra lịch hẹn", error: err });
    if (rows.length === 0) return res.status(400).json({ message: "Chỉ được hủy lịch hẹn khi đang chờ xác nhận!" });

    // Cập nhật trạng thái sang Đã hủy
    const updateSql = "UPDATE lichhen SET trang_thai = 'Đã hủy' WHERE id = ?";
    db.query(updateSql, [id], (err2) => {
      if (err2) return res.status(500).json({ message: "Lỗi hủy lịch hẹn", error: err2 });
      res.json({ message: "Đã hủy lịch hẹn thành công!" });
    });
  });
});

// 🟢 API: Xóa lịch hẹn đã hủy khỏi danh sách
router.delete("/xoa/:id", (req, res) => {
  const { id } = req.params;

  // Kiểm tra lịch hẹn phải có trạng thái Đã hủy
  const checkSql = "SELECT * FROM lichhen WHERE id = ? AND trang_thai = 'Đã hủy'";
  db.query(checkSql, [id], (err, rows) => {
    if (err) return res.status(500).json({ message: "Lỗi kiểm tra lịch hẹn", error: err });
    if (rows.length === 0) return res.status(400).json({ message: "Chỉ được xóa lịch hẹn đã hủy!" });

    // Xóa lịch hẹn
    const deleteSql = "DELETE FROM lichhen WHERE id = ?";
    db.query(deleteSql, [id], (err2) => {
      if (err2) return res.status(500).json({ message: "Lỗi xóa lịch hẹn", error: err2 });
      res.json({ message: "Đã xóa lịch hẹn thành công!" });
    });
  });
});

// 🟢 API: Xác nhận lịch hẹn (cho bác sĩ)
router.put("/:id/xacnhan", (req, res) => {
  const { id } = req.params;

  const sql = "UPDATE lichhen SET trang_thai = 'Đã xác nhận' WHERE id = ? AND trang_thai = 'Chờ xác nhận'";
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi xác nhận", error: err });
    if (result.affectedRows === 0) return res.status(400).json({ message: "Không thể xác nhận lịch hẹn này!" });
    res.json({ message: "Đã xác nhận lịch hẹn!" });
  });
});

// 🟢 API: Từ chối lịch hẹn (cho bác sĩ)
router.put("/:id/tuchoi", (req, res) => {
  const { id } = req.params;

  const sql = "UPDATE lichhen SET trang_thai = 'Đã hủy' WHERE id = ? AND trang_thai = 'Chờ xác nhận'";
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Lỗi từ chối", error: err });
    if (result.affectedRows === 0) return res.status(400).json({ message: "Không thể từ chối lịch hẹn này!" });
    res.json({ message: "Đã từ chối lịch hẹn!" });
  });
});

// 🟢 API: Lấy chi tiết lịch hẹn (cho trang khám bệnh)
router.get("/:id/chitiet", (req, res) => {
  const { id } = req.params;

  const sql = `
    SELECT 
      lh.id, lh.ngay, lh.gio, lh.ghi_chu, lh.trang_thai,
      bn.ho_ten AS ten_benhnhan, bn.sdt AS sdt_benhnhan,
      dv.ten_dich_vu
    FROM lichhen lh
    JOIN benhnhan bn ON lh.id_benhnhan = bn.id
    JOIN dichvu dv ON lh.id_dichvu = dv.id
    WHERE lh.id = ?
  `;

  db.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json({ message: "Lỗi truy vấn", error: err });
    if (results.length === 0) return res.status(404).json({ message: "Không tìm thấy lịch hẹn" });

    const data = results[0];
    if (data.ngay instanceof Date) {
      data.ngay = data.ngay.toISOString().split('T')[0];
    }
    res.json(data);
  });
});

export default router;
