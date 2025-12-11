// ============================================
// HOSOKHAM-CHITIET.JS - Chi tiết hồ sơ khám (Bác sĩ)
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Kiểm tra đăng nhập
    const userId = sessionStorage.getItem('userId');
    const userRole = sessionStorage.getItem('role');

    if (!userId || userRole !== 'bacsi') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản bác sĩ!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    // Load thông tin bác sĩ
    loadDoctorInfo();

    // Load chi tiết hồ sơ khám
    loadRecordDetail();

    // Xử lý logout
    document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            sessionStorage.clear();
            window.location.href = '../auth/dangnhap.html';
        }
    });

    // Xử lý dropdown
    const userDropdownBtn = document.getElementById('userDropdownBtn');
    const dropdownContent = document.getElementById('dropdownContent');

    userDropdownBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownContent.classList.toggle('show');
    });

    document.addEventListener('click', () => {
        dropdownContent?.classList.remove('show');
    });
});

// Load thông tin bác sĩ
async function loadDoctorInfo() {
    const userId = sessionStorage.getItem('userId');

    try {
        const res = await fetch(`http://localhost:5000/api/bacsi/taikhoan/${userId}`);
        if (res.ok) {
            const bacsi = await res.json();
            document.getElementById('userName').textContent = bacsi.ho_ten || 'Bác sĩ';

            // Cập nhật avatar nếu có
            if (bacsi.avatar) {
                const avatarImg = document.getElementById('userAvatar');
                avatarImg.src = `../../assets/images/avatars/${bacsi.avatar}`;
            }
        }
    } catch (error) {
        console.error('Lỗi tải thông tin bác sĩ:', error);
    }
}

// Lấy id từ query string
function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

// Load chi tiết hồ sơ khám
async function loadRecordDetail() {
    const id = getQueryParam('id');
    const content = document.getElementById('content');

    if (!id) {
        content.innerHTML = `
      <div class="error-message">
        <p style="color:red; text-align: center;">❌ Thiếu ID hồ sơ khám!</p>
        <p style="text-align: center;"><a href="lichhen.html" class="btn-primary">Quay lại Lịch hẹn</a></p>
      </div>
    `;
        return;
    }

    try {
        const res = await fetch(`http://localhost:5000/api/hosokham/${id}`);

        if (!res.ok) {
            throw new Error('Không thể tải hồ sơ khám');
        }

        const response = await res.json();

        if (!response || !response.data) {
            content.innerHTML = `
        <div class="error-message">
          <p style="text-align: center;">Không tìm thấy hồ sơ khám.</p>
          <p style="text-align: center;"><a href="lichhen.html" class="btn-primary">Quay lại Lịch hẹn</a></p>
        </div>
      `;
            return;
        }

        const d = response.data;

        // Format ngày
        const ngayTao = d.hoso_ngaytao ? new Date(d.hoso_ngaytao).toLocaleDateString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }) : '-';

        const ngayKham = d.lichhen_ngay ? formatDate(d.lichhen_ngay) : '-';
        const gioKham = d.lichhen_gio ? d.lichhen_gio.substring(0, 5) : '-';

        // Render nội dung giống bệnh nhân
        content.innerHTML = `
      <div class="section-title">Thông tin cơ bản</div>
      <div class="detail-row"><div class="label">Mã hồ sơ</div><div class="value">${d.id_hoso}</div></div>
      <div class="detail-row"><div class="label">Ngày tạo hồ sơ</div><div class="value">${new Date(d.hoso_ngaytao).toLocaleDateString("vi-VN")}</div></div>

      <div class="section-title">Lịch hẹn</div>
      <div class="detail-row"><div class="label">Mã lịch hẹn</div><div class="value">${d.id_lichhen ?? "-"}</div></div>
      <div class="detail-row"><div class="label">Ngày - Giờ</div><div class="value">${ngayKham} ${gioKham}</div></div>
      <div class="detail-row"><div class="label">Trạng thái</div><div class="value">${d.trang_thai ?? "Đã khám"}</div></div>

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
    } catch (error) {
        console.error('Lỗi tải chi tiết hồ sơ:', error);
        content.innerHTML = `
      <div class="error-message">
        <p style="color:red; text-align: center;">❌ Lỗi kết nối server!</p>
        <p style="text-align: center;"><a href="lichhen.html" class="btn-primary">Quay lại Lịch hẹn</a></p>
      </div>
    `;
    }
}

// Format ngày
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';

    // Parse YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const [year, month, day] = parts.map(Number);
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // Fallback
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}
