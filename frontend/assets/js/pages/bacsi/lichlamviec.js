// ================= LỊCH LÀM VIỆC BÁC SĨ =================
let bacsiId = null; // ID bác sĩ thực (từ bảng bacsi)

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
  
  // Modal
  const modal = document.getElementById('scheduleModal');
  const addBtn = document.getElementById('addScheduleBtn');
  const closeBtn = document.getElementById('closeModal');
  const cancelBtn = document.getElementById('cancelBtn');
  
  addBtn.addEventListener('click', () => openModal());
  closeBtn.addEventListener('click', () => closeModal());
  cancelBtn.addEventListener('click', () => closeModal());
  
  // Form submit
  document.getElementById('scheduleForm').addEventListener('submit', handleSubmit);
  
  // Dropdown & logout
  setupDropdown();
  document.getElementById('logoutBtn').addEventListener('click', logout);
});

let editingId = null;

// Load thông tin bác sĩ
async function loadDoctorInfo() {
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch(`http://localhost:5000/api/bacsi/taikhoan/${userId}`);
    if (response.ok) {
      const data = await response.json();
      bacsiId = data.id; // Lưu ID bác sĩ thực
      document.getElementById('userName').textContent = data.ho_ten || 'Bác sĩ';
      if (data.avatar) {
        document.getElementById('userAvatar').src = `../../assets/images/avatars/${data.avatar}`;
      }
      // Load lịch làm việc sau khi có bacsiId
      loadSchedule();
    }
  } catch (err) {
    console.error('Lỗi:', err);
  }
}

// Load danh sách lịch làm việc
async function loadSchedule() {
  if (!bacsiId) return;
  try {
    const response = await fetch(`http://localhost:5000/api/lichlamviec/bacsi/${bacsiId}`);
    const tbody = document.getElementById('scheduleList');
    if (response.ok) {
      const result = await response.json();
      let data = result.data || [];
      // Lọc chỉ lấy lịch trong tuần hiện tại
      const today = new Date();
      const dayOfWeek = today.getDay(); // 0=CN, 1=T2, ..., 6=T7
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const monday = new Date(today);
      monday.setDate(today.getDate() - daysToMonday);
      monday.setHours(0,0,0,0);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23,59,59,999);
      data = data.filter(item => {
        const d = new Date(item.ngay);
        d.setHours(0,0,0,0);
        return d >= monday && d <= sunday;
      });
      if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-message">Chưa có lịch làm việc tuần này</td></tr>';
        return;
      }
      tbody.innerHTML = data.map(item => `
        <tr>
          <td>${formatDate(item.ngay)}</td>
          <td>${item.gio_bat_dau}</td>
          <td>${item.gio_ket_thuc}</td>
          <td>${item.ghi_chu || '-'}</td>
          <td>
            <button class="btn-edit" onclick="editSchedule(${item.id})">Sửa</button>
            <button class="btn-delete" onclick="deleteSchedule(${item.id})">Xóa</button>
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
  const date = new Date(dateStr);
  return date.toLocaleDateString('vi-VN');
}

// Mở modal
function openModal(data = null) {
  const modal = document.getElementById('scheduleModal');
  const title = document.getElementById('modalTitle');
  const form = document.getElementById('scheduleForm');
  const ngayInput = document.getElementById('ngay');
  
  // Set min date = ngày hôm nay để không cho chọn ngày trong quá khứ
  const today = new Date().toISOString().split('T')[0];
  ngayInput.min = today;
  
  if (data) {
    editingId = data.id;
    title.textContent = 'Sửa lịch làm việc';
    // Xử lý ngày - nếu có chứa 'T' thì split, nếu không thì dùng trực tiếp
    const ngayValue = data.ngay.includes('T') ? data.ngay.split('T')[0] : data.ngay;
    document.getElementById('ngay').value = ngayValue;
    document.getElementById('gioBatDau').value = data.gio_bat_dau;
    document.getElementById('gioKetThuc').value = data.gio_ket_thuc;
    document.getElementById('ghiChu').value = data.ghi_chu || '';
  } else {
    editingId = null;
    title.textContent = 'Thêm lịch làm việc';
    form.reset();
  }
  
  modal.classList.add('show');
}

// Đóng modal
function closeModal() {
  document.getElementById('scheduleModal').classList.remove('show');
  editingId = null;
}

// Xử lý submit form
async function handleSubmit(e) {
  e.preventDefault();
  
  const ngayValue = document.getElementById('ngay').value;
  
  // Kiểm tra ngày không được là ngày trong quá khứ
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(ngayValue);
  selectedDate.setHours(0, 0, 0, 0);
  
  if (selectedDate < today) {
    alert('❌ Không được thêm lịch cho các ngày đã qua!');
    return;
  }
  
  const userId = sessionStorage.getItem('userId');
  const data = {
    id_bacsi: userId,
    ngay: ngayValue,
    gio_bat_dau: document.getElementById('gioBatDau').value,
    gio_ket_thuc: document.getElementById('gioKetThuc').value,
    ghi_chu: document.getElementById('ghiChu').value
  };
  
  try {
    let url = 'http://localhost:5000/api/lichlamviec';
    let method = 'POST';
    
    if (editingId) {
      url = `http://localhost:5000/api/lichlamviec/${editingId}`;
      method = 'PUT';
    }
    
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (response.ok) {
      alert(editingId ? 'Cập nhật thành công!' : 'Thêm lịch thành công!');
      closeModal();
      loadSchedule();
    } else {
      const err = await response.json();
      alert('Lỗi: ' + err.message);
    }
  } catch (err) {
    console.error(err);
    alert('Có lỗi xảy ra!');
  }
}

// Sửa lịch
async function editSchedule(id) {
  try {
    const response = await fetch(`http://localhost:5000/api/lichlamviec/${id}`);
    if (response.ok) {
      const data = await response.json();
      openModal(data);
    }
  } catch (err) {
    console.error(err);
  }
}

// Xóa lịch
async function deleteSchedule(id) {
  if (!confirm('Bạn có chắc muốn xóa lịch này?')) return;
  
  try {
    const response = await fetch(`http://localhost:5000/api/lichlamviec/${id}`, {
      method: 'DELETE'
    });
    if (response.ok) {
      loadSchedule();
    }
  } catch (err) {
    console.error(err);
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
