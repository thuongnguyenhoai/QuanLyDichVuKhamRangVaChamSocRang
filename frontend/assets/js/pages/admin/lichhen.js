// ================= QUẢN LÝ LỊCH HẸN ADMIN =================
let allAppointments = [];
let filteredAppointments = [];

document.addEventListener('DOMContentLoaded', () => {
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    if (!userId || role !== 'admin') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    loadAppointments();
    setupFilters();
    setupMenuToggle();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

async function loadAppointments() {
    try {
        const response = await fetch('http://localhost:5000/api/admin/appointments');

        if (!response.ok) {
            throw new Error('Không thể tải danh sách lịch hẹn');
        }

        const data = await response.json();
        allAppointments = data.data || [];
        filteredAppointments = [...allAppointments];

        renderAppointmentsTable();
        updateStats();
    } catch (error) {
        console.error('Lỗi tải lịch hẹn:', error);
        document.getElementById('appointmentsTableBody').innerHTML =
            '<tr><td colspan="8" class="empty-cell">Không thể tải dữ liệu</td></tr>';
    }
}

function renderAppointmentsTable() {
    const tbody = document.getElementById('appointmentsTableBody');

    if (filteredAppointments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">Không có lịch hẹn nào</td></tr>';
        return;
    }

    tbody.innerHTML = filteredAppointments.map(apt => {
        const statusBadge = getStatusBadge(apt.trang_thai);
        const ngayKham = formatDate(apt.ngay);
        const gio = apt.gio ? apt.gio.substring(0, 5) : '';

        // Hiển thị nút thao tác tùy theo trạng thái
        let actionButtons = '';
        if (apt.trang_thai === 'Chờ xác nhận') {
            actionButtons = `
                <button class="btn btn-success btn-sm" onclick="confirmAppointment(${apt.id})" title="Xác nhận lịch hẹn">
                    Xác nhận
                </button>
                <button class="btn btn-danger btn-sm" onclick="cancelAppointment(${apt.id})" title="Hủy lịch hẹn">
                    Hủy
                </button>
            `;
        } else if (apt.trang_thai === 'Đã khám') {
            actionButtons = `
                <button class="btn btn-info btn-sm" onclick="viewDetail(${apt.id})">
                    Chi tiết
                </button>
            `;
        } else {
            actionButtons = `
                <button class="btn btn-info btn-sm" onclick="viewDetail(${apt.id})">
                    Chi tiết
                </button>
            `;
        }

        return `
            <tr>
                <td>${apt.id}</td>
                <td>${apt.ten_benhnhan || 'N/A'}</td>
                <td>${apt.ten_bacsi || 'N/A'}</td>
                <td>${apt.ten_dich_vu || 'N/A'}</td>
                <td>${ngayKham}</td>
                <td>${gio}</td>
                <td>${statusBadge}</td>
                <td style="white-space: nowrap;">
                    ${actionButtons}
                </td>
            </tr>
        `;
    }).join('');
}

function getStatusBadge(status) {
    const badges = {
        'Chờ xác nhận': '<span class="badge badge-warning">Chờ xác nhận</span>',
        'Đã xác nhận': '<span class="badge badge-info">Đã xác nhận</span>',
        'Đã khám': '<span class="badge badge-success">Đã khám</span>',
        'Đã hủy': '<span class="badge badge-danger">Đã hủy</span>'
    };
    return badges[status] || `<span class="badge">${status}</span>`;
}

window.viewDetail = function (appointmentId) {
    const apt = allAppointments.find(a => a.id === appointmentId);
    if (!apt) return;

    const modalBody = document.getElementById('modalBody');
    const ngayKham = formatDate(apt.ngay);
    const gio = apt.gio ? apt.gio.substring(0, 5) : '';

    modalBody.innerHTML = `
        <div class="detail-grid">
            <div class="detail-item">
                <strong>ID Lịch hẹn:</strong>
                <span>${apt.id}</span>
            </div>
            <div class="detail-item">
                <strong>Bệnh nhân:</strong>
                <span>${apt.ten_benhnhan || 'N/A'}</span>
            </div>
            <div class="detail-item">
                <strong>SĐT bệnh nhân:</strong>
                <span>${apt.sdt_benhnhan || 'N/A'}</span>
            </div>
            <div class="detail-item">
                <strong>Bác sĩ:</strong>
                <span>${apt.ten_bacsi || 'N/A'}</span>
            </div>
            <div class="detail-item">
                <strong>Dịch vụ:</strong>
                <span>${apt.ten_dich_vu || 'N/A'}</span>
            </div>
            <div class="detail-item">
                <strong>Ngày khám:</strong>
                <span>${ngayKham}</span>
            </div>
            <div class="detail-item">
                <strong>Giờ khám:</strong>
                <span>${gio}</span>
            </div>
            <div class="detail-item">
                <strong>Trạng thái:</strong>
                <span>${getStatusBadge(apt.trang_thai)}</span>
            </div>
            <div class="detail-item full-width">
                <strong>Ghi chú:</strong>
                <span>${apt.ghi_chu || 'Không có ghi chú'}</span>
            </div>
        </div>
    `;

    document.getElementById('detailModal').style.display = 'flex';
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const dateFilter = document.getElementById('dateFilter');
    const searchInput = document.getElementById('searchInput');

    statusFilter.addEventListener('change', applyFilters);
    dateFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);
}

function applyFilters() {
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    filteredAppointments = allAppointments.filter(apt => {
        const matchStatus = !statusFilter || apt.trang_thai === statusFilter;
        const matchDate = !dateFilter || apt.ngay === dateFilter;
        const matchSearch = !searchTerm ||
            (apt.ten_benhnhan && apt.ten_benhnhan.toLowerCase().includes(searchTerm)) ||
            (apt.ten_bacsi && apt.ten_bacsi.toLowerCase().includes(searchTerm));

        return matchStatus && matchDate && matchSearch;
    });

    renderAppointmentsTable();
    updateStats();
}

function updateStats() {
    document.getElementById('totalAppointments').textContent = filteredAppointments.length;
}

function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN');
}

// Setup modal
document.getElementById('closeModal').addEventListener('click', () => {
    document.getElementById('detailModal').style.display = 'none';
});

document.getElementById('closeModalBtn').addEventListener('click', () => {
    document.getElementById('detailModal').style.display = 'none';
});

document.getElementById('detailModal').addEventListener('click', (e) => {
    if (e.target.id === 'detailModal') {
        document.getElementById('detailModal').style.display = 'none';
    }
});

function setupMenuToggle() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.sidebar');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024) {
                if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                    sidebar.classList.remove('show');
                }
            }
        });
    }
}

function logout(e) {
    e.preventDefault();
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        sessionStorage.clear();
        window.location.href = '../auth/dangnhap.html';
    }
}

// Xác nhận lịch hẹn
window.confirmAppointment = async function (appointmentId) {
    if (!confirm('Xác nhận lịch hẹn này?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5000/api/admin/appointments/${appointmentId}/confirm`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' }
        });

        const result = await response.json();

        if (response.ok) {
            alert('✅ Đã xác nhận lịch hẹn thành công!');
            loadAppointments(); // Reload danh sách
        } else {
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Lỗi xác nhận lịch hẹn:', error);
        alert('❌ Có lỗi xảy ra khi xác nhận lịch hẹn!');
    }
}

// Hủy lịch hẹn
window.cancelAppointment = async function (appointmentId) {
    const reason = prompt('Lý do hủy lịch hẹn:');
    if (!reason) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5000/api/admin/appointments/${appointmentId}/cancel`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ly_do: reason })
        });

        const result = await response.json();

        if (response.ok) {
            alert('✅ Đã hủy lịch hẹn thành công!');
            loadAppointments(); // Reload danh sách
        } else {
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Lỗi hủy lịch hẹn:', error);
        alert('❌ Có lỗi xảy ra khi hủy lịch hẹn!');
    }
}
