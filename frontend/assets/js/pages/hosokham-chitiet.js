// hosokham-chitiet.js - Hiển thị chi tiết hồ sơ khám

// Lấy id từ query string
function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

const id = getQueryParam("id");
const content = document.getElementById("content");

if (!id) {
  content.innerHTML = '<p style="color:red">Thiếu id hồ sơ (vd: HoSoChiTiet.html?id=123)</p>';
} else {
  fetch('/api/hosokham/' + encodeURIComponent(id))
    .then(res => res.json())
    .then(res => {
      if (!res || !res.data) {
        content.innerHTML = '<p>Không tìm thấy hồ sơ.</p>';
        return;
      }
      const d = res.data;
      content.innerHTML = `
        <div class="section-title">Thông tin cơ bản</div>
        <div class="detail-row"><div class="label">Mã hồ sơ</div><div class="value">${d.id_hoso}</div></div>
        <div class="detail-row"><div class="label">Ngày tạo hồ sơ</div><div class="value">${new Date(d.hoso_ngaytao).toLocaleDateString("vi-VN")}</div></div>

        <div class="section-title">Lịch hẹn</div>
        <div class="detail-row"><div class="label">Mã lịch hẹn</div><div class="value">${d.id_lichhen ?? "-"}</div></div>
        <div class="detail-row"><div class="label">Ngày - Giờ</div><div class="value">${d.lichhen_ngay ?? "-"} ${d.lichhen_gio ?? ""}</div></div>
        <div class="detail-row"><div class="label">Trạng thái</div><div class="value">${d.lichhen_trangthai ?? "Hoàn thành"}</div></div>

        <div class="section-title">Dịch vụ & Bác sĩ</div>
        <div class="detail-row"><div class="label">Dịch vụ</div><div class="value">${d.ten_dich_vu ?? "-"}</div></div>
        <div class="detail-row"><div class="label">Bác sĩ</div><div class="value">${d.bacsi_hoten ?? "-"} ${d.bacsi_chuyenkhoa ? " – " + d.bacsi_chuyenkhoa : ""}</div></div>

        <div class="section-title">Bệnh nhân</div>
        <div class="detail-row"><div class="label">Họ tên</div><div class="value">${d.benhnhan_hoten ?? "-"}</div></div>
        <div class="detail-row"><div class="label">Liên hệ</div><div class="value">${d.benhnhan_sdt ?? "-"} / ${d.benhnhan_email ?? "-"}</div></div>

        <div class="section-title">Chẩn đoán & Điều trị</div>
        <div class="detail-row"><div class="label">Chẩn đoán</div><div class="value"><pre class="hoso-text">${d.chan_doan ?? "-"}</pre></div></div>
        <div class="detail-row"><div class="label">Điều trị</div><div class="value"><pre class="hoso-text">${d.dieu_tri ?? "-"}</pre></div></div>
        <div class="detail-row"><div class="label">Ghi chú</div><div class="value"><pre class="hoso-text">${d.hoso_ghi_chu ?? "-"}</pre></div></div>
      `;
    })
    .catch(err => {
      console.error(err);
      content.innerHTML = '<p style="color:red">Lỗi khi tải dữ liệu. Kiểm tra server hoặc network.</p>';
    });
}
