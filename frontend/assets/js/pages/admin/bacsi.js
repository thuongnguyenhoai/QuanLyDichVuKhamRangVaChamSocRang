// ================= QUẢN LÝ BÁC SĨ ADMIN =================
let allDoctors = [];
let filteredDoctors = [];

document.addEventListener('DOMContentLoaded', () => {
    // Kiểm tra đăng nhập admin
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    if (!userId || role !== 'admin') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    // Load danh sách bác sĩ
    loadDoctors();

    // Setup filters
    setupFilters();

    // Setup modal
    setupModal();
    setupAddDoctorModal();

    // Menu toggle và logout
    setupMenuToggle();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load danh sách bác sĩ
async function loadDoctors() {
    try {
        const response = await fetch('http://localhost:5000/api/bacsi');

        if (!response.ok) {
            throw new Error('Không thể tải danh sách bác sĩ');
        }

        const data = await response.json();
        allDoctors = data.data || [];
        filteredDoctors = [...allDoctors];

        // Lấy danh sách chuyên khoa unique
        const specialties = [...new Set(allDoctors.map(d => d.chuyen_khoa))];
        populateSpecialtyFilter(specialties);

        renderDoctorsTable();
        updateStats();
    } catch (error) {
        console.error('Lỗi tải bác sĩ:', error);
        const tbody = document.getElementById('doctorsTableBody');
        tbody.innerHTML = '<tr><td colspan="6" class="empty-cell" style="color: red;">❌ Lỗi tải dữ liệu!</td></tr>';
    }
}

// Populate specialty filter
function populateSpecialtyFilter(specialties) {
    const filter = document.getElementById('specialtyFilter');
    specialties.forEach(specialty => {
        const option = document.createElement('option');
        option.value = specialty;
        option.textContent = specialty;
        filter.appendChild(option);
    });
}

// Render bảng bác sĩ
function renderDoctorsTable() {
    const tbody = document.getElementById('doctorsTableBody');

    if (filteredDoctors.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Không có bác sĩ nào</td></tr>';
        return;
    }

    tbody.innerHTML = filteredDoctors.map((doctor, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${doctor.ho_ten}</td>
        <td>${doctor.chuyen_khoa}</td>
        <td>${doctor.kinh_nghiem} năm</td>
        <td>${doctor.sdt || 'N/A'}</td>
        <td>
          <button class="btn btn-primary btn-sm" onclick="viewDoctorDetail(${doctor.id})">
            Xem chi tiết
          </button>
        </td>
      </tr>
    `).join('');
}

// Cập nhật thống kê
function updateStats() {
    document.getElementById('totalDoctors').textContent = filteredDoctors.length;
}

// Setup filters
function setupFilters() {
    const specialtyFilter = document.getElementById('specialtyFilter');
    const searchInput = document.getElementById('searchInput');

    specialtyFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);
}

// Áp dụng bộ lọc
function applyFilters() {
    const specialtyFilter = document.getElementById('specialtyFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();

    filteredDoctors = allDoctors.filter(doctor => {
        const matchSpecialty = !specialtyFilter || doctor.chuyen_khoa === specialtyFilter;
        const matchSearch = !searchTerm || 
            doctor.ho_ten.toLowerCase().includes(searchTerm) ||
            (doctor.sdt && doctor.sdt.includes(searchTerm));

        return matchSpecialty && matchSearch;
    });

    renderDoctorsTable();
    updateStats();
}

// Xem chi tiết bác sĩ
window.viewDoctorDetail = async function(doctorId) {
    try {
        const response = await fetch(`http://localhost:5000/api/bacsi/${doctorId}`);
        
        if (!response.ok) {
            alert('❌ Không thể tải thông tin bác sĩ!');
            return;
        }

        const data = await response.json();
        const doctor = data.data;

        // Render modal content
        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = `
            <div class="detail-section">
                <h4>Thông tin cá nhân</h4>
                <div class="detail-row">
                    <span class="detail-label">ID:</span>
                    <span class="detail-value">${doctor.id}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Họ và tên:</span>
                    <span class="detail-value">${doctor.ho_ten}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Chuyên khoa:</span>
                    <span class="detail-value">${doctor.chuyen_khoa}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Kinh nghiệm:</span>
                    <span class="detail-value">${doctor.kinh_nghiem} năm</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Số điện thoại:</span>
                    <span class="detail-value">${doctor.sdt || 'Chưa cập nhật'}</span>
                </div>
                ${doctor.avatar ? `
                <div class="detail-row">
                    <span class="detail-label">Avatar:</span>
                    <span class="detail-value">
                        <img src="../../assets/images/${doctor.avatar}" 
                             alt="${doctor.ho_ten}" 
                             style="width: 100px; height: 100px; border-radius: 50%; object-fit: cover;">
                    </span>
                </div>
                ` : ''}
            </div>
        `;

        // Hiển thị modal
        document.getElementById('detailModal').style.display = 'flex';
    } catch (error) {
        console.error('Lỗi tải chi tiết bác sĩ:', error);
        alert('❌ Lỗi kết nối server!');
    }
}

// Setup modal
function setupModal() {
    const modal = document.getElementById('detailModal');
    const closeBtn = document.getElementById('closeModal');
    const closeModalBtn = document.getElementById('closeModalBtn');

    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    closeModalBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Setup modal thêm bác sĩ
let selectedServices = new Set(); // Lưu các dịch vụ đã chọn

function setupAddDoctorModal() {
    const addBtn = document.getElementById('addDoctorBtn');
    const modal = document.getElementById('addDoctorModal');
    const closeBtn = document.getElementById('closeAddModal');
    const cancelBtn = document.getElementById('cancelAddBtn');
    const form = document.getElementById('addDoctorForm');
    const specialtySelect = document.getElementById('doctorSpecialty');

    // Mở modal
    addBtn.addEventListener('click', async () => {
        selectedServices.clear(); // Reset khi mở modal mới
        await loadSpecialtiesForSelect();
        modal.style.display = 'flex';
    });

    // Khi chọn chuyên khoa, load dịch vụ theo loại
    specialtySelect.addEventListener('change', async (e) => {
        const selectedSpecialty = e.target.value;
        if (selectedSpecialty) {
            await loadServicesForCheckbox(selectedSpecialty);
        } else {
            document.getElementById('servicesCheckboxGrid').innerHTML = '<p class="loading">Vui lòng chọn chuyên khoa trước</p>';
        }
    });

    // Đóng modal
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
        form.reset();
        selectedServices.clear();
    });

    cancelBtn.addEventListener('click', () => {
        modal.style.display = 'none';
        form.reset();
        selectedServices.clear();
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
            form.reset();
            selectedServices.clear();
        }
    });

    // Submit form
    form.addEventListener('submit', handleAddDoctor);
}

// Load danh sách chuyên khoa (loại dịch vụ) cho select
async function loadSpecialtiesForSelect() {
    const select = document.getElementById('doctorSpecialty');
    
    try {
        const response = await fetch('http://localhost:5000/api/dichvu/loai');
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            // Giữ option đầu tiên
            select.innerHTML = '<option value="">-- Chọn chuyên khoa --</option>';
            
            data.data.forEach(loai => {
                const option = document.createElement('option');
                option.value = loai.ten_loai;
                option.textContent = loai.ten_loai;
                select.appendChild(option);
            });
        } else {
            select.innerHTML = '<option value="">Không có loại dịch vụ nào</option>';
        }
    } catch (error) {
        console.error('Lỗi tải loại dịch vụ:', error);
        select.innerHTML = '<option value="">Lỗi tải dữ liệu</option>';
    }
}

// Load danh sách dịch vụ cho checkbox (theo loại)
async function loadServicesForCheckbox(tenLoai) {
    const container = document.getElementById('servicesCheckboxGrid');
    
    // Lưu các checkbox đang được chọn trước khi reload
    const currentChecked = document.querySelectorAll('input[name="dichvu"]:checked');
    currentChecked.forEach(cb => selectedServices.add(parseInt(cb.value)));
    
    try {
        // Lấy tất cả dịch vụ
        const response = await fetch('http://localhost:5000/api/dichvu');
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            // Lọc dịch vụ theo loại được chọn
            const filteredServices = data.data.filter(service => service.ten_loai === tenLoai);
            
            if (filteredServices.length > 0) {
                container.innerHTML = filteredServices.map(service => {
                    const isChecked = selectedServices.has(service.id) ? 'checked' : '';
                    return `
                        <div class="service-checkbox-item">
                            <input type="checkbox" 
                                   id="service-${service.id}" 
                                   name="dichvu" 
                                   value="${service.id}"
                                   ${isChecked}
                                   onchange="updateSelectedServices(${service.id}, this.checked)">
                            <label for="service-${service.id}">${service.ten_dich_vu}</label>
                        </div>
                    `;
                }).join('');
            } else {
                container.innerHTML = '<p>Không có dịch vụ nào thuộc loại này</p>';
            }
        } else {
            container.innerHTML = '<p>Không có dịch vụ nào</p>';
        }
    } catch (error) {
        console.error('Lỗi tải dịch vụ:', error);
        container.innerHTML = '<p style="color: red;">Lỗi tải dịch vụ</p>';
    }
}

// Cập nhật danh sách dịch vụ đã chọn
window.updateSelectedServices = function(serviceId, isChecked) {
    if (isChecked) {
        selectedServices.add(serviceId);
    } else {
        selectedServices.delete(serviceId);
    }
}

// Xử lý thêm bác sĩ
async function handleAddDoctor(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const avatarFile = formData.get('avatar');
    
    let avatarFilename = null;
    
    // Xử lý upload ảnh nếu có
    if (avatarFile && avatarFile.size > 0) {
        const reader = new FileReader();
        
        // Đọc file thành base64
        const base64 = await new Promise((resolve) => {
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(avatarFile);
        });
        
        // Tạo tên file unique
        const ext = avatarFile.name.split('.').pop();
        avatarFilename = `bacsi-${Date.now()}.${ext}`;
        
        // Gửi ảnh lên server
        try {
            const uploadResponse = await fetch('http://localhost:5000/api/upload/avatar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    image: base64,
                    filename: avatarFilename
                })
            });
            
            if (!uploadResponse.ok) {
                // Nếu API upload không có, lưu tên file thôi
                console.warn('Upload API không khả dụng, chỉ lưu tên file');
            }
        } catch (err) {
            console.warn('Lỗi upload ảnh:', err);
        }
    }
    
    const data = {
        ho_ten: formData.get('ho_ten'),
        chuyen_khoa: formData.get('chuyen_khoa'),
        kinh_nghiem: parseInt(formData.get('kinh_nghiem')),
        sdt: formData.get('sdt'),
        avatar: avatarFilename,
        dichvu_ids: Array.from(selectedServices)
    };

    if (data.dichvu_ids.length === 0) {
        alert('⚠️ Vui lòng chọn ít nhất một dịch vụ!');
        return;
    }

    try {
        const response = await fetch('http://localhost:5000/api/bacsi', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
            alert('✅ Thêm bác sĩ thành công!');
            document.getElementById('addDoctorModal').style.display = 'none';
            e.target.reset();
            selectedServices.clear();
            loadDoctors(); // Reload danh sách
        } else {
            alert('❌ ' + result.message);
        }
    } catch (error) {
        console.error('Lỗi thêm bác sĩ:', error);
        alert('❌ Lỗi kết nối server!');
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
