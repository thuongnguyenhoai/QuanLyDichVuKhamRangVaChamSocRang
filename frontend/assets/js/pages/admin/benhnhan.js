// ================= QUẢN LÝ BỆNH NHÂN ADMIN =================
let allPatients = [];
let filteredPatients = [];

document.addEventListener('DOMContentLoaded', () => {
    // Kiểm tra đăng nhập admin
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    if (!userId || role !== 'admin') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    loadPatients();
    setupFilters();
    setupMenuToggle();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load danh sách bệnh nhân
async function loadPatients() {
    try {
        const response = await fetch('http://localhost:5000/api/admin/patients');

        if (!response.ok) {
            throw new Error('Không thể tải danh sách bệnh nhân');
        }

        const data = await response.json();
        allPatients = data.data || [];
        filteredPatients = [...allPatients];

        renderPatientsTable();
        updateStats();
    } catch (error) {
        console.error('Lỗi tải bệnh nhân:', error);
        document.getElementById('patientsTableBody').innerHTML =
            '<tr><td colspan="7" class="empty-cell">Không thể tải dữ liệu</td></tr>';
    }
}

// Render bảng bệnh nhân
function renderPatientsTable() {
    const tbody = document.getElementById('patientsTableBody');

    if (filteredPatients.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Không có bệnh nhân nào</td></tr>';
        return;
    }

    tbody.innerHTML = filteredPatients.map(patient => {
        const ngaySinh = patient.ngay_sinh ? formatDate(patient.ngay_sinh) : 'Chưa cập nhật';
        const gioiTinh = patient.gioi_tinh ? capitalizeFirst(patient.gioi_tinh) : 'Chưa cập nhật';
        const hoTen = patient.ho_ten || 'Chưa cập nhật';
        const sdt = patient.sdt || 'Chưa cập nhật';

        return `
            <tr>
                <td>${patient.id}</td>
                <td>${hoTen}</td>
                <td>${ngaySinh}</td>
                <td>${gioiTinh}</td>
                <td>${sdt}</td>
                <td>${patient.email}</td>
                <td>
                    <button class="btn btn-info btn-sm" onclick="viewDetail(${patient.id})">
                        Xem chi tiết
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Xem chi tiết bệnh nhân
window.viewDetail = async function (patientId) {
    try {
        const patient = allPatients.find(p => p.id === patientId);
        if (!patient) return;

        const modalBody = document.getElementById('modalBody');
        const ngaySinh = patient.ngay_sinh ? formatDate(patient.ngay_sinh) : 'Chưa cập nhật';
        const gioiTinh = patient.gioi_tinh ? capitalizeFirst(patient.gioi_tinh) : 'Chưa cập nhật';

        modalBody.innerHTML = `
            <div class="detail-grid">
                <div class="detail-item">
                    <strong>ID:</strong>
                    <span>${patient.id}</span>
                </div>
                <div class="detail-item">
                    <strong>Họ tên:</strong>
                    <span>${patient.ho_ten || 'Chưa cập nhật'}</span>
                </div>
                <div class="detail-item">
                    <strong>Ngày sinh:</strong>
                    <span>${ngaySinh}</span>
                </div>
                <div class="detail-item">
                    <strong>Giới tính:</strong>
                    <span>${gioiTinh}</span>
                </div>
                <div class="detail-item">
                    <strong>Số điện thoại:</strong>
                    <span>${patient.sdt || 'Chưa cập nhật'}</span>
                </div>
                <div class="detail-item">
                    <strong>Email:</strong>
                    <span>${patient.email}</span>
                </div>
                <div class="detail-item">
                    <strong>Địa chỉ:</strong>
                    <span>${patient.dia_chi || 'Chưa cập nhật'}</span>
                </div>
                <div class="detail-item">
                    <strong>ID Tài khoản:</strong>
                    <span>${patient.id_taikhoan}</span>
                </div>
            </div>
        `;

        document.getElementById('detailModal').style.display = 'flex';
    } catch (error) {
        console.error('Lỗi xem chi tiết:', error);
        alert('❌ Không thể xem chi tiết bệnh nhân!');
    }
}

// Setup filters
function setupFilters() {
    const genderFilter = document.getElementById('genderFilter');
    const searchInput = document.getElementById('searchInput');

    genderFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);
}

// Áp dụng bộ lọc
function applyFilters() {
    const genderFilter = document.getElementById('genderFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    filteredPatients = allPatients.filter(patient => {
        const matchGender = !genderFilter || patient.gioi_tinh === genderFilter;
        const matchSearch = !searchTerm ||
            (patient.ho_ten && patient.ho_ten.toLowerCase().includes(searchTerm)) ||
            (patient.sdt && patient.sdt.includes(searchTerm)) ||
            (patient.email && patient.email.toLowerCase().includes(searchTerm));

        return matchGender && matchSearch;
    });

    renderPatientsTable();
    updateStats();
}

// Cập nhật thống kê
function updateStats() {
    document.getElementById('totalPatients').textContent = filteredPatients.length;
}

// Format ngày
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN');
}

// Viết hoa chữ cái đầu
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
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

// Setup menu toggle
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

// Đăng xuất
function logout(e) {
    e.preventDefault();
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        sessionStorage.clear();
        window.location.href = '../auth/dangnhap.html';
    }
}
