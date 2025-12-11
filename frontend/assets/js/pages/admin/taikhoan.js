// ================= QUẢN LÝ TÀI KHOẢN ADMIN =================
let allAccounts = [];
let filteredAccounts = [];

document.addEventListener('DOMContentLoaded', () => {
    // Kiểm tra đăng nhập admin
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    if (!userId || role !== 'admin') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    // Load danh sách tài khoản
    loadAccounts();

    // Setup filters
    setupFilters();

    // Menu toggle và logout
    setupMenuToggle();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load danh sách tài khoản
async function loadAccounts() {
    try {
        const response = await fetch('http://localhost:5000/api/admin/accounts');

        if (!response.ok) {
            throw new Error('Không thể tải danh sách tài khoản');
        }

        const data = await response.json();
        allAccounts = data.data || [];
        filteredAccounts = [...allAccounts];

        renderAccountsTable();
        updateStats();
    } catch (error) {
        console.error('Lỗi tải tài khoản:', error);

        // Tạm thời dùng dữ liệu mẫu nếu API chưa có
        allAccounts = [
            {
                id: 1,
                email: 'thuong300150@gmail.com',
                role: 'benhnhan',
                trang_thai: 'active',
                ngay_tao: '2025-01-01'
            },
            {
                id: 2,
                email: 'quyentran@gmail.com',
                role: 'benhnhan',
                trang_thai: 'active',
                ngay_tao: '2025-01-02'
            },
            {
                id: 3,
                email: 'bacsi1@gmail.com',
                role: 'bacsi',
                trang_thai: 'active',
                ngay_tao: '2025-01-03'
            },
            {
                id: 4,
                email: 'bacsi2@gmail.com',
                role: 'bacsi',
                trang_thai: 'locked',
                ngay_tao: '2025-01-04'
            },
            {
                id: 8,
                email: 'admin@gmail.com',
                role: 'admin',
                trang_thai: 'active',
                ngay_tao: '2025-01-05'
            }
        ];

        filteredAccounts = [...allAccounts];
        renderAccountsTable();
        updateStats();
    }
}

// Render bảng tài khoản
function renderAccountsTable() {
    const tbody = document.getElementById('accountsTableBody');

    if (filteredAccounts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Không có tài khoản nào</td></tr>';
        return;
    }

    tbody.innerHTML = filteredAccounts.map(account => {
        const roleText = getRoleText(account.role);
        const statusBadge = getStatusBadge(account.trang_thai);
        const actionButton = getActionButton(account);
        const formattedDate = formatDate(account.ngay_tao);

        return `
      <tr>
        <td>${account.id}</td>
        <td>${account.email}</td>
        <td><span class="role-badge role-${account.role}">${roleText}</span></td>
        <td>${statusBadge}</td>
        <td>${formattedDate}</td>
        <td>${actionButton}</td>
      </tr>
    `;
    }).join('');
}

// Lấy text hiển thị cho role
function getRoleText(role) {
    const roleMap = {
        'benhnhan': 'Bệnh nhân',
        'bacsi': 'Bác sĩ',
        'admin': 'Admin'
    };
    return roleMap[role] || role;
}

// Tạo status badge
function getStatusBadge(status) {
    if (status === 'active') {
        return '<span class="status-badge status-active">Hoạt động</span>';
    } else {
        return '<span class="status-badge status-locked">Đã khóa</span>';
    }
}

// Tạo nút thao tác
function getActionButton(account) {
    // Không cho phép khóa tài khoản admin hiện tại
    const currentUserId = parseInt(sessionStorage.getItem('userId'));
    if (account.id === currentUserId) {
        return '<span class="text-muted">Tài khoản hiện tại</span>';
    }

    if (account.trang_thai === 'active') {
        return `<button class="btn btn-warning btn-sm" onclick="toggleAccountStatus(${account.id}, 'locked')">Khóa</button>`;
    } else {
        return `<button class="btn btn-success btn-sm" onclick="toggleAccountStatus(${account.id}, 'active')">Mở khóa</button>`;
    }
}

// Format ngày
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN');
}

// Cập nhật thống kê
function updateStats() {
    document.getElementById('totalAccounts').textContent = filteredAccounts.length;
}

// Setup filters
function setupFilters() {
    const roleFilter = document.getElementById('roleFilter');
    const statusFilter = document.getElementById('statusFilter');
    const searchInput = document.getElementById('searchInput');

    roleFilter.addEventListener('change', applyFilters);
    statusFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);
}

// Áp dụng bộ lọc
function applyFilters() {
    const roleFilter = document.getElementById('roleFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    filteredAccounts = allAccounts.filter(account => {
        const matchRole = !roleFilter || account.role === roleFilter;
        const matchStatus = !statusFilter || account.trang_thai === statusFilter;
        const matchSearch = !searchTerm || account.email.toLowerCase().includes(searchTerm);

        return matchRole && matchStatus && matchSearch;
    });

    renderAccountsTable();
    updateStats();
}

// Khóa/mở khóa tài khoản
window.toggleAccountStatus = async function (accountId, newStatus) {
    const actionText = newStatus === 'locked' ? 'khóa' : 'mở khóa';

    if (!confirm(`Bạn có chắc chắn muốn ${actionText} tài khoản này?`)) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5000/api/admin/accounts/${accountId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ trang_thai: newStatus })
        });

        if (!response.ok) {
            throw new Error('Không thể cập nhật trạng thái tài khoản');
        }

        // Cập nhật dữ liệu local
        const accountIndex = allAccounts.findIndex(acc => acc.id === accountId);
        if (accountIndex !== -1) {
            allAccounts[accountIndex].trang_thai = newStatus;
        }

        // Áp dụng lại bộ lọc và render
        applyFilters();
    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);

        // Tạm thời cập nhật local nếu API chưa có
        const accountIndex = allAccounts.findIndex(acc => acc.id === accountId);
        if (accountIndex !== -1) {
            allAccounts[accountIndex].trang_thai = newStatus;
            applyFilters();
        } else {
            alert('❌ Có lỗi xảy ra khi cập nhật trạng thái tài khoản!');
        }
    }
}

// Setup menu toggle cho mobile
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