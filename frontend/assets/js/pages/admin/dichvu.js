// ================= QUẢN LÝ DỊCH VỤ ADMIN =================
let allServices = [];
let filteredServices = [];
let categories = [];
let allCategories = [];
let editingServiceId = null;

document.addEventListener('DOMContentLoaded', () => {
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    if (!userId || role !== 'admin') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    loadCategories();
    loadServices();
    setupFilters();
    setupModals();
    setupMenuToggle();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

async function loadServices() {
    try {
        const response = await fetch('http://localhost:5000/api/dichvu');

        if (!response.ok) {
            throw new Error('Không thể tải danh sách dịch vụ');
        }

        const result = await response.json();
        allServices = result.data || [];

        // Sắp xếp theo ID tăng dần (cũ nhất ở đầu)
        allServices.sort((a, b) => a.id - b.id);

        filteredServices = [...allServices];

        // Lấy danh sách loại dịch vụ
        categories = [...new Set(allServices.map(s => s.ten_loai))];
        populateCategoryFilter();

        renderServicesTable();
        updateStats();
    } catch (error) {
        console.error('Lỗi tải dịch vụ:', error);
        document.getElementById('servicesTableBody').innerHTML =
            '<tr><td colspan="7" class="empty-cell">Không thể tải dữ liệu</td></tr>';
    }
}

function populateCategoryFilter() {
    const categoryFilter = document.getElementById('categoryFilter');
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categoryFilter.appendChild(option);
    });
}

function renderServicesTable() {
    const tbody = document.getElementById('servicesTableBody');

    if (filteredServices.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Không có dịch vụ nào</td></tr>';
        return;
    }

    tbody.innerHTML = filteredServices.map(service => {
        // Hiển thị ảnh hoặc icon mặc định
        const imageCell = service.hinh_anh 
            ? `<img src="../../assets/images/${service.hinh_anh}" alt="${service.ten_dich_vu}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px;">`
            : `<span style="font-size: 40px;">🦷</span>`;
        
        return `
            <tr>
                <td>${service.id}</td>
                <td style="text-align: center;">${imageCell}</td>
                <td>${service.ten_dich_vu}</td>
                <td><span class="badge badge-info">${service.ten_loai}</span></td>
                <td>${formatCurrency(service.gia)}</td>
                <td>${service.thoi_luong}</td>
                <td>
                    <button class="btn btn-warning btn-sm" onclick="editService(${service.id})">
                        Sửa
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteService(${service.id})">
                        Xóa
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function setupFilters() {
    const categoryFilter = document.getElementById('categoryFilter');
    const searchInput = document.getElementById('searchInput');

    categoryFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);
}

function applyFilters() {
    const categoryFilter = document.getElementById('categoryFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    filteredServices = allServices.filter(service => {
        const matchCategory = !categoryFilter || service.ten_loai === categoryFilter;
        const matchSearch = !searchTerm ||
            service.ten_dich_vu.toLowerCase().includes(searchTerm);

        return matchCategory && matchSearch;
    });

    renderServicesTable();
    updateStats();
}

function updateStats() {
    document.getElementById('totalServices').textContent = filteredServices.length;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('vi-VN').format(amount);
}

// Load danh sách loại dịch vụ
async function loadCategories() {
    try {
        const response = await fetch('http://localhost:5000/api/dichvu/loai-dichvu/all');
        const result = await response.json();
        allCategories = result.data || result || [];
        populateServiceCategorySelect();
    } catch (error) {
        console.error('Lỗi tải loại dịch vụ:', error);
    }
}

function populateServiceCategorySelect() {
    const select = document.getElementById('serviceCategory');
    allCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.ten_loai;
        select.appendChild(option);
    });
}

// Setup modals
function setupModals() {
    // Modal thêm dịch vụ
    document.getElementById('addServiceBtn').addEventListener('click', () => {
        editingServiceId = null;
        document.getElementById('editModalTitle').textContent = '➕ Thêm dịch vụ mới';
        document.getElementById('serviceForm').reset();
        document.getElementById('imagePreview').style.display = 'none';
        document.getElementById('editModal').style.display = 'flex';
    });

    // Preview ảnh khi chọn file
    document.getElementById('serviceImage').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            // Kiểm tra loại file
            if (!file.type.startsWith('image/')) {
                alert('Vui lòng chọn file ảnh!');
                e.target.value = '';
                return;
            }

            // Kiểm tra kích thước (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert('Kích thước ảnh không được vượt quá 5MB!');
                e.target.value = '';
                return;
            }

            // Hiển thị preview
            const reader = new FileReader();
            reader.onload = (event) => {
                document.getElementById('previewImg').src = event.target.result;
                document.getElementById('imagePreview').style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('closeEditModal').addEventListener('click', closeEditModal);
    document.getElementById('cancelEditBtn').addEventListener('click', closeEditModal);
    document.getElementById('submitEditBtn').addEventListener('click', saveService);

    document.getElementById('editModal').addEventListener('click', (e) => {
        if (e.target.id === 'editModal') {
            closeEditModal();
        }
    });
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    editingServiceId = null;
}

// Sửa dịch vụ
window.editService = function (serviceId) {
    const service = allServices.find(s => s.id === serviceId);
    if (!service) return;

    editingServiceId = serviceId;
    document.getElementById('editModalTitle').textContent = '✏️ Sửa dịch vụ';
    document.getElementById('serviceName').value = service.ten_dich_vu;
    document.getElementById('serviceCategory').value = service.id_loai;
    document.getElementById('servicePrice').value = service.gia;
    document.getElementById('serviceDuration').value = service.thoi_luong;
    document.getElementById('serviceDescription').value = service.mo_ta || '';

    // Hiển thị ảnh hiện tại nếu có
    if (service.hinh_anh) {
        document.getElementById('previewImg').src = `../../assets/images/${service.hinh_anh}`;
        document.getElementById('imagePreview').style.display = 'block';
    } else {
        document.getElementById('imagePreview').style.display = 'none';
    }

    document.getElementById('editModal').style.display = 'flex';
}

// Lưu dịch vụ (thêm hoặc sửa)
async function saveService() {
    const form = document.getElementById('serviceForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const serviceData = {
        ten_dich_vu: document.getElementById('serviceName').value.trim(),
        id_loai: parseInt(document.getElementById('serviceCategory').value),
        gia: parseFloat(document.getElementById('servicePrice').value),
        thoi_luong: parseInt(document.getElementById('serviceDuration').value),
        mo_ta: document.getElementById('serviceDescription').value.trim()
    };

    // Xử lý ảnh nếu có
    const imageFile = document.getElementById('serviceImage').files[0];
    if (imageFile) {
        // Sử dụng tên file gốc
        const fileName = imageFile.name;

        // Đọc file thành base64
        const reader = new FileReader();
        reader.onload = async (e) => {
            serviceData.hinh_anh = e.target.result;
            serviceData.hinh_anh_filename = fileName;
            await submitServiceData(serviceData);
        };
        reader.readAsDataURL(imageFile);
    } else {
        await submitServiceData(serviceData);
    }
}

async function submitServiceData(serviceData) {
    try {
        let response;
        if (editingServiceId) {
            // Sửa
            response = await fetch(`http://localhost:5000/api/admin/services/${editingServiceId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(serviceData)
            });
        } else {
            // Thêm mới
            response = await fetch('http://localhost:5000/api/admin/services', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(serviceData)
            });
        }

        const result = await response.json();

        if (response.ok) {
            alert(result.message || 'Lưu dịch vụ thành công!');
            closeEditModal();
            loadServices();
        } else {
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Lỗi lưu dịch vụ:', error);
        alert('❌ Có lỗi xảy ra khi lưu dịch vụ!');
    }
}

// Xóa dịch vụ
window.deleteService = async function (serviceId) {
    if (!confirm('Bạn có chắc chắn muốn xóa dịch vụ này?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5000/api/admin/services/${serviceId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadServices();
        } else {
            const result = await response.json();
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Lỗi xóa dịch vụ:', error);
        alert('❌ Có lỗi xảy ra khi xóa dịch vụ!');
    }
}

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
