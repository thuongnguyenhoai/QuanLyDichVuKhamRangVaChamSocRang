// ================= KHÁM BỆNH =================
document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  const userId = sessionStorage.getItem('userId');
  const role = sessionStorage.getItem('role');
  
  if (!userId || role !== 'bacsi') {
    window.location.href = '../auth/dangnhap.html';
    return;
  }

  // Load thông tin bác sĩ
  loadDoctorInfo();
  
  // Load danh sách bệnh nhân cần khám
  loadPatients();
  
  // Modal
  const closeBtn = document.getElementById('closeModal');
  const cancelBtn = document.getElementById('cancelBtn');
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  
  // Form submit
  document.getElementById('examForm').addEventListener('submit', handleExamSubmit);
  
  // Dropdown & logout
  setupDropdown();
  document.getElementById('logoutBtn').addEventListener('click', logout);
  
  // Kiểm tra nếu có id từ URL (redirect từ trang lịch hẹn)
  const urlParams = new URLSearchParams(window.location.search);
  const lichhenId = urlParams.get('id');
  if (lichhenId) {
    openExamModal(lichhenId);
  }
});

// Load thông tin bác sĩ
async function loadDoctorInfo() {
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch(`http://localhost:5000/api/bacsi/taikhoan/${userId}`);
    if (response.ok) {
      const data = await response.json();
      document.getElementById('userName').textContent = data.ho_ten || 'Bác sĩ';
      if (data.avatar) {
        document.getElementById('userAvatar').src = `../../assets/images/avatars/${data.avatar}`;
      }
    }
  } catch (err) {
    console.error('Lỗi:', err);
  }
}

// Hiển thị danh sách bệnh nhân cần khám (chỉ lịch hẹn đã xác nhận)
async function loadPatients() {
  try {
    const userId = sessionStorage.getItem('userId');
    // Chỉ lấy lịch hẹn đã xác nhận
    const response = await fetch(`http://localhost:5000/api/bacsi/${userId}/lichhen?trangthai=Đã xác nhận`);
    const tbody = document.getElementById('patientList');
    if (response.ok) {
      const data = await response.json();
      if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-message">Không có lịch hẹn cần khám</td></tr>';
        return;
      }
      tbody.innerHTML = data.map(item => `
        <tr>
          <td>${formatDate(item.ngay)}</td>
          <td>${item.gio}</td>
          <td>${item.ten_benhnhan}</td>
          <td>${item.ten_dich_vu}</td>
          <td>${item.ghi_chu || '-'}</td>
          <td><span class="status-badge status-confirmed">${item.trang_thai}</span></td>
          <td>
            <button class="btn btn-sm btn-primary" onclick="openExamModal(${item.id})">Khám bệnh</button>
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error('Lỗi:', err);
  }
}

// Format ngày
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('vi-VN');
}

// Mở modal khám bệnh
async function openExamModal(lichhenId) {
  try {
    const response = await fetch(`http://localhost:5000/api/lichhen/${lichhenId}/chitiet`);
    if (response.ok) {
      const data = await response.json();
      
      // Hiển thị thông tin bệnh nhân
      document.getElementById('patientInfo').innerHTML = `
        <p><strong>Bệnh nhân:</strong> ${data.ten_benhnhan}</p>
        <p><strong>Dịch vụ:</strong> ${data.ten_dich_vu}</p>
        <p><strong>Ngày khám:</strong> ${formatDate(data.ngay)} - ${data.gio}</p>
        <p><strong>Ghi chú:</strong> ${data.ghi_chu || 'Không có'}</p>
      `;
      
      document.getElementById('lichhenId').value = lichhenId;
      document.getElementById('examModal').classList.add('show');
    }
  } catch (err) {
    console.error('Lỗi:', err);
    alert('Không thể tải thông tin lịch hẹn!');
  }
}



// Đóng modal
function closeModal() {
  document.getElementById('examModal').classList.remove('show');
  document.getElementById('examForm').reset();
}

// Xử lý submit form khám bệnh
async function handleExamSubmit(e) {
  e.preventDefault();
  
  const lichhenId = document.getElementById('lichhenId').value;
  const data = {
    id_lichhen: lichhenId,
    chan_doan: document.getElementById('chanDoan').value,
    dieu_tri: document.getElementById('dieuTri').value,
    ghi_chu: document.getElementById('ghiChu').value
  };
  
  try {
    const response = await fetch('http://localhost:5000/api/hosokham', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (response.ok) {
      alert('Đã hoàn thành khám bệnh!');
      closeModal();
      loadPatients();
      
      // Xóa param id khỏi URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      const err = await response.json();
      alert('Lỗi: ' + err.message);
    }
  } catch (err) {
    console.error(err);
    alert('Có lỗi xảy ra!');
  }
}

// Setup dropdown
function setupDropdown() {
  const btn = document.getElementById('userDropdownBtn');
  const dropdown = document.getElementById('dropdownContent');
  
  btn.addEventListener('click', () => dropdown.classList.toggle('show'));
  document.addEventListener('click', (e) => {
    if (!btn.contains(e.target)) dropdown.classList.remove('show');
  });
}

// Đăng xuất
function logout(e) {
  e.preventDefault();
  sessionStorage.clear();
  window.location.href = '../auth/dangnhap.html';
}
