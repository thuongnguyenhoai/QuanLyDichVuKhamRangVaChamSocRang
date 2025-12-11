// ============================================
// LICHHEN.JS - Quản lý lịch hẹn (Bác sĩ)
// ============================================

let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', () => {
    // Kiểm tra đăng nhập
    const userId = sessionStorage.getItem('userId');
    const userRole = sessionStorage.getItem('role');

    console.log('🔐 Kiểm tra đăng nhập:', { userId, userRole });

    if (!userId || userRole !== 'bacsi') {
        console.error('❌ Không có quyền truy cập:', { userId, userRole });
        alert('⚠️ Vui lòng đăng nhập với tài khoản bác sĩ!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    console.log('✅ Đăng nhập thành công với tài khoản bác sĩ');

    // Load thông tin bác sĩ
    loadDoctorInfo();

    // Load danh sách lịch hẹn
    loadAppointments();

    // Xử lý filter tabs
    setupFilterTabs();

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

// Setup filter tabs
function setupFilterTabs() {
    const tabs = document.querySelectorAll('.tab-btn');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));

            // Add active class to clicked tab
            tab.classList.add('active');

            // Get filter status
            currentFilter = tab.getAttribute('data-status');

            // Reload appointments with filter
            loadAppointments();
        });
    });
}

// Load danh sách lịch hẹn
async function loadAppointments() {
    const userId = sessionStorage.getItem('userId');
    const tbody = document.getElementById('appointmentList');

    tbody.innerHTML = '<tr><td colspan="7" class="empty-message">Đang tải dữ liệu...</td></tr>';

    try {
        let url = `http://localhost:5000/api/bacsi/${userId}/lichhen`;

        // Thêm filter nếu không phải "all"
        if (currentFilter !== 'all') {
            url += `?trangthai=${encodeURIComponent(currentFilter)}`;
        }

        console.log('🔍 Đang tải lịch hẹn từ:', url);

        const res = await fetch(url);

        if (!res.ok) {
            throw new Error('Lỗi tải dữ liệu');
        }

        const appointments = await res.json();

        console.log('📋 Dữ liệu lịch hẹn:', appointments);

        if (!appointments || appointments.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-message">Không có lịch hẹn nào</td></tr>';
            return;
        }

        renderAppointments(appointments);
    } catch (error) {
        console.error('Lỗi tải lịch hẹn:', error);
        tbody.innerHTML = '<tr><td colspan="7" class="empty-message" style="color: red;">❌ Lỗi tải dữ liệu!</td></tr>';
    }
}

// Render danh sách lịch hẹn
function renderAppointments(appointments) {
    const tbody = document.getElementById('appointmentList');
    tbody.innerHTML = '';

    appointments.forEach((item) => {
        const tr = document.createElement('tr');

        // Format ngày
        const ngay = formatDate(item.ngay);

        // Format giờ
        const gio = item.gio ? item.gio.substring(0, 5) : 'N/A';

        // Xác định class cho trạng thái
        let statusClass = 'status-pending';
        const status = item.trang_thai;

        if (status === 'Đã xác nhận') {
            statusClass = 'status-confirmed';
        } else if (status === 'Đã khám') {
            statusClass = 'status-completed';
        } else if (status === 'Đã hủy') {
            statusClass = 'status-cancelled';
        }

        // Tạo nút thao tác
        let actionButtons = '';

        if (status === 'Chờ xác nhận') {
            actionButtons = `
        <button class="btn-confirm" onclick="confirmAppointment(${item.id})" title="Xác nhận lịch hẹn">
          Xác nhận
        </button>
        <button class="btn-reject" onclick="rejectAppointment(${item.id})" title="Từ chối lịch hẹn">
          Từ chối
        </button>
      `;
        } else if (status === 'Đã xác nhận') {
            actionButtons = `
        <button class="btn-exam" onclick="goToExam(${item.id})" title="Khám bệnh">
          Khám bệnh
        </button>
      `;
        } else if (status === 'Đã khám') {
            actionButtons = `
        <button class="btn-detail" onclick="viewMedicalRecord(${item.id})" title="Xem hồ sơ khám">
          Xem hồ sơ
        </button>
      `;
        } else {
            actionButtons = `<span class="text-muted">-</span>`;
        }

        tr.innerHTML = `
      <td>${ngay}</td>
      <td>${gio}</td>
      <td>${item.ten_benhnhan || 'N/A'}</td>
      <td>${item.sdt_benhnhan || 'N/A'}</td>
      <td>${item.ten_dich_vu || 'N/A'}</td>
      <td><span class="status-badge ${statusClass}">${status}</span></td>
      <td class="action-buttons">${actionButtons}</td>
    `;

        tbody.appendChild(tr);
    });
}

// Format ngày
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';

    // Backend trả về format YYYY-MM-DD, parse trực tiếp
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const [year, month, day] = parts;
        return `${day}/${month}/${year}`;
    }

    // Fallback nếu format khác
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
}

// Xác nhận lịch hẹn
window.confirmAppointment = async function (id) {
    if (!confirm('Bạn có chắc chắn muốn XÁC NHẬN lịch hẹn này?')) {
        return;
    }

    try {
        const res = await fetch(`http://localhost:5000/api/lichhen/${id}/xacnhan`, {
            method: 'PUT'
        });

        const data = await res.json();

        if (res.ok) {
            alert('✅ ' + data.message);
            loadAppointments();
        } else {
            alert('❌ ' + data.message);
        }
    } catch (error) {
        console.error('Lỗi xác nhận:', error);
        alert('❌ Lỗi kết nối server!');
    }
}

// Từ chối lịch hẹn
window.rejectAppointment = async function (id) {
    if (!confirm('Bạn có chắc chắn muốn TỪ CHỐI lịch hẹn này?\n\nLịch hẹn sẽ bị hủy!')) {
        return;
    }

    try {
        const res = await fetch(`http://localhost:5000/api/lichhen/${id}/tuchoi`, {
            method: 'PUT'
        });

        const data = await res.json();

        if (res.ok) {
            alert('✅ ' + data.message);
            loadAppointments();
        } else {
            alert('❌ ' + data.message);
        }
    } catch (error) {
        console.error('Lỗi từ chối:', error);
        alert('❌ Lỗi kết nối server!');
    }
}

// Xem chi tiết lịch hẹn
window.viewAppointmentDetail = async function (id) {
    try {
        const res = await fetch(`http://localhost:5000/api/lichhen/${id}/chitiet`);

        if (!res.ok) {
            alert('❌ Không thể tải thông tin lịch hẹn!');
            return;
        }

        const data = await res.json();

        // Format ngày
        const ngayFormatted = formatDateLong(data.ngay);
        const gioFormatted = data.gio ? data.gio.substring(0, 5) : 'N/A';

        // Tạo modal
        const modalHTML = `
      <div class="modal-overlay" id="detailModal" onclick="closeDetailModal(event)">
        <div class="modal-content" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3>📋 Chi Tiết Lịch Hẹn</h3>
            <button class="modal-close" onclick="closeDetailModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="detail-section">
              <h4>Thông tin bệnh nhân</h4>
              <div class="detail-row">
                <span class="detail-label">Họ tên:</span>
                <span class="detail-value">${data.ten_benhnhan}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Số điện thoại:</span>
                <span class="detail-value">${data.sdt_benhnhan || 'N/A'}</span>
              </div>
            </div>
            
            <div class="detail-section">
              <h4>Thông tin lịch khám</h4>
              <div class="detail-row">
                <span class="detail-label">Dịch vụ:</span>
                <span class="detail-value">${data.ten_dich_vu}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Ngày khám:</span>
                <span class="detail-value">${ngayFormatted}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Giờ khám:</span>
                <span class="detail-value">${gioFormatted}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Trạng thái:</span>
                <span class="detail-value"><span class="status-badge">${data.trang_thai}</span></span>
              </div>
              ${data.ghi_chu ? `
              <div class="detail-row">
                <span class="detail-label">Ghi chú:</span>
                <span class="detail-value">${data.ghi_chu}</span>
              </div>
              ` : ''}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" onclick="closeDetailModal()">Đóng</button>
          </div>
        </div>
      </div>
    `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
    } catch (error) {
        console.error('Lỗi tải chi tiết:', error);
        alert('❌ Lỗi kết nối server!');
    }
}

// Đóng modal
window.closeDetailModal = function (event) {
    if (event && event.target.classList.contains('modal-content')) {
        return;
    }
    const modal = document.getElementById('detailModal');
    if (modal) modal.remove();
}

// Format ngày dài
function formatDateLong(dateStr) {
    if (!dateStr) return 'N/A';

    // Parse YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const [year, month, day] = parts.map(Number);
        const date = new Date(year, month - 1, day);
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return date.toLocaleDateString('vi-VN', options);
    }

    // Fallback
    const date = new Date(dateStr);
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('vi-VN', options);
}

// Chuyển đến trang khám bệnh
window.goToExam = function (id) {
    sessionStorage.setItem('examAppointmentId', id);
    window.location.href = 'khambenh.html';
}


// Xem hồ sơ khám của lịch hẹn đã khám (hiển thị modal)
window.viewMedicalRecord = async function (lichHenId) {
    try {
        // Lấy hồ sơ khám theo id lịch hẹn
        const res = await fetch(`http://localhost:5000/api/hosokham/lichhen/${lichHenId}`);

        if (!res.ok) {
            alert('❌ Không thể tải hồ sơ khám!');
            return;
        }

        const response = await res.json();

        if (!response.success || !response.data || response.data.length === 0) {
            alert('⚠️ Chưa có hồ sơ khám cho lịch hẹn này!');
            return;
        }

        // Lấy hồ sơ khám đầu tiên (thường chỉ có 1)
        const hoSoKham = response.data[0];

        // Hiển thị modal chi tiết
        await showMedicalRecordModal(hoSoKham.id);
    } catch (error) {
        console.error('Lỗi tải hồ sơ khám:', error);
        alert('❌ Lỗi kết nối server!');
    }
}

// Hiển thị modal chi tiết hồ sơ khám
async function showMedicalRecordModal(hosoId) {
    try {
        const res = await fetch(`http://localhost:5000/api/hosokham/${hosoId}`);
        if (!res.ok) {
            alert('❌ Không thể tải thông tin hồ sơ khám!');
            return;
        }

        const response = await res.json();
        const hoso = response.data;

        // Format ngày tạo hồ sơ
        let ngayTao = 'N/A';
        if (hoso.hoso_ngaytao) {
            const ngayTaoDate = new Date(hoso.hoso_ngaytao);
            ngayTao = ngayTaoDate.toLocaleDateString('vi-VN', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }

        // Format ngày khám
        let ngayKham = 'N/A';
        if (hoso.lichhen_ngay) {
            const parts = hoso.lichhen_ngay.split('-');
            const year = parseInt(parts[0]);
            const month = parseInt(parts[1]);
            const day = parseInt(parts[2]);

            const monthNames = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6',
                'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12'];

            ngayKham = `${day} ${monthNames[month - 1]}, ${year}`;
        }

        // Format giờ khám
        const gioKham = hoso.lichhen_gio ? hoso.lichhen_gio.substring(0, 5) : 'N/A';

        const modalHTML = `
      <div class="modal-overlay" id="hosoDetailModal">
        <div class="modal-content modal-hoso-detail">
          <div class="modal-header">
            <h3>Chi Tiết Hồ Sơ Khám</h3>
            <button class="modal-close" onclick="closeHosoDetailModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="hoso-section">
              <h4>Thông tin bệnh nhân</h4>
              <div class="detail-row">
                <span class="detail-label">Họ và tên:</span>
                <span class="detail-value">${hoso.benhnhan_hoten || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Số điện thoại:</span>
                <span class="detail-value">${hoso.benhnhan_sdt || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Email:</span>
                <span class="detail-value">${hoso.benhnhan_email || 'N/A'}</span>
              </div>
            </div>
            
            <div class="hoso-section">
              <h4>Thông tin lịch khám</h4>
              <div class="detail-row">
                <span class="detail-label">Dịch vụ:</span>
                <span class="detail-value">${hoso.ten_dich_vu || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Ngày khám:</span>
                <span class="detail-value">${ngayKham}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Giờ khám:</span>
                <span class="detail-value">${gioKham}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Bác sĩ điều trị:</span>
                <span class="detail-value">${hoso.bacsi_hoten || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Chuyên khoa:</span>
                <span class="detail-value">${hoso.bacsi_chuyenkhoa || 'N/A'}</span>
              </div>
            </div>
            
            <div class="hoso-section">
              <h4>Kết quả khám bệnh</h4>
              <div class="detail-row">
                <span class="detail-label">Ngày tạo hồ sơ:</span>
                <span class="detail-value">${ngayTao}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Chẩn đoán:</span>
                <span class="detail-value">${hoso.chan_doan || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Phương pháp điều trị:</span>
                <span class="detail-value">${hoso.dieu_tri || 'N/A'}</span>
              </div>
              ${hoso.hoso_ghi_chu ? `
              <div class="detail-row">
                <span class="detail-label">Ghi chú:</span>
                <span class="detail-value">${hoso.hoso_ghi_chu}</span>
              </div>
              ` : ''}
            </div>
            
            <div class="detail-info">
              <p><strong>Lưu ý:</strong> Hãy tuân thủ hướng dẫn điều trị của bác sĩ để đạt hiệu quả tốt nhất.</p>
              <p>Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ phòng khám để được tư vấn thêm.</p>
            </div>
          </div>
        </div>
      </div>
    `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
    } catch (error) {
        console.error('Lỗi tải chi tiết hồ sơ:', error);
        alert('❌ Lỗi kết nối server!');
    }
}

// Đóng modal chi tiết hồ sơ
window.closeHosoDetailModal = function () {
    const modal = document.getElementById('hosoDetailModal');
    if (modal) modal.remove();
}
