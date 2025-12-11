// ================= TRANG CHỦ BÁC SĨ =================
document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  const userId = sessionStorage.getItem('userId');
  const role = sessionStorage.getItem('role');
  
  if (!userId || role !== 'bacsi') {
    window.location.href = '../auth/dangnhap.html';
    return;
  }

  // Hiển thị ngày hiện tại
  const today = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('currentDate').textContent = today.toLocaleDateString('vi-VN', options);

  // Load thông tin bác sĩ
  loadDoctorInfo();
  
  // Load thống kê
  loadStats();
  
  // Load lịch hẹn hôm nay
  loadTodayAppointments();
  
  // Dropdown menu
  setupDropdown();
  
  // Đăng xuất
  document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load thông tin bác sĩ
async function loadDoctorInfo() {
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch(`http://localhost:5000/api/bacsi/taikhoan/${userId}`);
    if (response.ok) {
      const data = await response.json();
      document.getElementById('doctorName').textContent = data.ho_ten || 'Bác sĩ';
      document.getElementById('userName').textContent = data.ho_ten || 'Bác sĩ';
      if (data.avatar) {
        document.getElementById('userAvatar').src = `../../assets/images/avatars/${data.avatar}`;
      }
    }
  } catch (err) {
    console.error('Lỗi load thông tin bác sĩ:', err);
  }
}

// Load thống kê
async function loadStats() {
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch(`http://localhost:5000/api/bacsi/${userId}/thongke`);
    if (response.ok) {
      const data = await response.json();
      document.getElementById('todayAppointments').textContent = data.lichHenHomNay || 0;
      document.getElementById('pendingAppointments').textContent = data.choXacNhan || 0;
      document.getElementById('completedToday').textContent = data.daKhamHomNay || 0;
      document.getElementById('avgRating').textContent = data.danhGiaTB || 0;
    }
  } catch (err) {
    console.error('Lỗi load thống kê:', err);
  }
}

// Load lịch hẹn hôm nay
async function loadTodayAppointments() {
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch(`http://localhost:5000/api/bacsi/${userId}/lichhen/homnay`);
    const tbody = document.getElementById('todaySchedule');
    
    if (response.ok) {
      const data = await response.json();
      if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-message">Không có lịch hẹn nào hôm nay</td></tr>';
        return;
      }
      
      tbody.innerHTML = data.map(item => `
        <tr>
          <td>${item.gio}</td>
          <td>${item.ten_benhnhan}</td>
          <td>${item.ten_dich_vu}</td>
          <td><span class="status-badge ${getStatusClass(item.trang_thai)}">${item.trang_thai}</span></td>
          <td>
            ${item.trang_thai === 'Chờ xác nhận' ? `
              <button class="btn-icon confirm" onclick="confirmAppointment(${item.id})" title="Xác nhận">✓</button>
              <button class="btn-icon reject" onclick="rejectAppointment(${item.id})" title="Từ chối">✕</button>
            ` : ''}
            ${item.trang_thai === 'Đã xác nhận' ? `
              <button class="btn-icon exam" onclick="goToExam(${item.id})" title="Khám bệnh">🩺</button>
            ` : ''}
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error('Lỗi load lịch hẹn:', err);
  }
}

// Helper: Lấy class CSS theo trạng thái
function getStatusClass(status) {
  const map = {
    'Chờ xác nhận': 'status-pending',
    'Đã xác nhận': 'status-confirmed',
    'Đã khám': 'status-completed',
    'Đã hủy': 'status-cancelled'
  };
  return map[status] || '';
}

// Xác nhận lịch hẹn
async function confirmAppointment(id) {
  if (!confirm('Xác nhận lịch hẹn này?')) return;
  try {
    const response = await fetch(`http://localhost:5000/api/lichhen/${id}/xacnhan`, {
      method: 'PUT'
    });
    if (response.ok) {
      alert('Đã xác nhận lịch hẹn!');
      loadTodayAppointments();
      loadStats();
    }
  } catch (err) {
    console.error(err);
  }
}

// Từ chối lịch hẹn
async function rejectAppointment(id) {
  if (!confirm('Từ chối lịch hẹn này?')) return;
  try {
    const response = await fetch(`http://localhost:5000/api/lichhen/${id}/tuchoi`, {
      method: 'PUT'
    });
    if (response.ok) {
      alert('Đã từ chối lịch hẹn!');
      loadTodayAppointments();
      loadStats();
    }
  } catch (err) {
    console.error(err);
  }
}

// Chuyển đến trang khám bệnh
function goToExam(id) {
  window.location.href = `khambenh.html?id=${id}`;
}

// Setup dropdown menu
function setupDropdown() {
  const btn = document.getElementById('userDropdownBtn');
  const dropdown = document.getElementById('dropdownContent');
  
  btn.addEventListener('click', () => {
    dropdown.classList.toggle('show');
  });
  
  document.addEventListener('click', (e) => {
    if (!btn.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });
}

// Đăng xuất
function logout(e) {
  e.preventDefault();
  sessionStorage.clear();
  window.location.href = '../auth/dangnhap.html';
}
