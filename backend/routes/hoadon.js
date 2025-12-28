import express from "express";
import db from "../database/db.js";

const router = express.Router();

// 🟢 API: Lấy hóa đơn theo hồ sơ khám
router.get("/hosokham/:hosoId", (req, res) => {
    const { hosoId } = req.params;
    
    const sql = `
        SELECT 
            hd.id,
            hd.tong_tien,
            hd.phuong_thuc_thanh_toan,
            hd.trang_thai,
            hd.ngay_tao,
            bn.ho_ten as ten_benhnhan,
            bn.sdt as sdt_benhnhan,
            tk.email as email_benhnhan
        FROM hosokham hk
        JOIN lichhen lh ON hk.id_lichhen = lh.id
        JOIN benhnhan bn ON lh.id_benhnhan = bn.id
        JOIN taikhoan tk ON bn.id_taikhoan = tk.id
        JOIN hoadon hd ON hd.id_lichhen = hk.id_lichhen
        WHERE hk.id = ?
    `;
    
    db.query(sql, [hosoId], (err, results) => {
        if (err) {
            console.error('Lỗi lấy hóa đơn:', err);
            return res.status(500).json({ message: "Lỗi truy vấn", error: err.message });
        }
        
        if (results.length === 0) {
            return res.status(404).json({ message: "Không tìm thấy hóa đơn" });
        }
        
        const invoice = results[0];
        
        // Lấy chi tiết hóa đơn
        const detailSql = `
            SELECT 
                ct.so_luong,
                ct.don_gia,
                ct.thanh_tien,
                dv.ten_dich_vu
            FROM chitiet_hoadon ct
            JOIN dichvu dv ON ct.id_dichvu = dv.id
            WHERE ct.id_hoadon = ?
        `;
        
        db.query(detailSql, [invoice.id], (err2, details) => {
            if (err2) {
                console.error('Lỗi lấy chi tiết hóa đơn:', err2);
                return res.status(500).json({ message: "Lỗi truy vấn chi tiết", error: err2.message });
            }
            
            invoice.chi_tiet = details;
            res.json({ success: true, data: invoice });
        });
    });
});

export default router;


// 🟢 API: Tạo hóa đơn cho các hồ sơ khám chưa có hóa đơn (Migration)
router.post("/create-missing", (req, res) => {
    // Tìm các hồ sơ khám chưa có hóa đơn
    const findSql = `
        SELECT 
            hk.id as id_hosokham,
            hk.id_lichhen,
            lh.id_benhnhan,
            lh.id_dichvu,
            dv.gia
        FROM hosokham hk
        JOIN lichhen lh ON hk.id_lichhen = lh.id
        JOIN dichvu dv ON lh.id_dichvu = dv.id
        WHERE NOT EXISTS (
            SELECT 1 FROM hoadon WHERE id_lichhen = hk.id_lichhen
        )
    `;
    
    db.query(findSql, (err, hosoList) => {
        if (err) {
            return res.status(500).json({ message: "Lỗi truy vấn", error: err.message });
        }
        
        if (hosoList.length === 0) {
            return res.json({ success: true, message: "Tất cả hồ sơ khám đã có hóa đơn", count: 0 });
        }
        
        let completed = 0;
        let errors = [];
        
        hosoList.forEach(hoso => {
            // Tạo hóa đơn
            db.query(
                `INSERT INTO hoadon (id_benhnhan, id_lichhen, tong_tien, trang_thai) 
                 VALUES (?, ?, ?, 'Chưa thanh toán')`,
                [hoso.id_benhnhan, hoso.id_lichhen, hoso.gia],
                (err1, result1) => {
                    if (err1) {
                        errors.push(`Hồ sơ #${hoso.id_hosokham}: ${err1.message}`);
                        completed++;
                        checkComplete();
                        return;
                    }
                    
                    const id_hoadon = result1.insertId;
                    
                    // Tạo chi tiết hóa đơn
                    db.query(
                        `INSERT INTO chitiet_hoadon (id_hoadon, id_dichvu, so_luong, don_gia, thanh_tien) 
                         VALUES (?, ?, 1, ?, ?)`,
                        [id_hoadon, hoso.id_dichvu, hoso.gia, hoso.gia],
                        (err2) => {
                            if (err2) {
                                errors.push(`Chi tiết hóa đơn #${id_hoadon}: ${err2.message}`);
                            }
                            completed++;
                            checkComplete();
                        }
                    );
                }
            );
        });
        
        function checkComplete() {
            if (completed === hosoList.length) {
                if (errors.length > 0) {
                    res.json({ 
                        success: true, 
                        message: `Đã tạo ${hosoList.length - errors.length}/${hosoList.length} hóa đơn`,
                        errors: errors
                    });
                } else {
                    res.json({ 
                        success: true, 
                        message: `Đã tạo ${hosoList.length} hóa đơn thành công`,
                        count: hosoList.length
                    });
                }
            }
        }
    });
});
