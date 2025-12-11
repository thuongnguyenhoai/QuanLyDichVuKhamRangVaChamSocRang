// ================= ĐỔI MẬT KHẨU BÁC SĨ =================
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
  
  // Form submit
  document.getElementById('passwordForm').addEventListener('submit', handleSubmit);
  
  // Dropdown & logout
  setupDropdown();
  document.getElementById('logoutBtn').addEventListener('click', logout);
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

// Xử lý đổi mật khẩu
async function handleSubmit(e) {
  e.preventDefault();
  
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  const msg = document.getElementById('passwordMessage');
  
  // Kiểm tra mật khẩu mới
  if (newPassword.length < 6) {
    msg.textContent = 'Mật khẩu mới phải có ít nhất 6 ký tự!';
    msg.className = 'form-message error';
    return;
  }
  
  if (newPassword !== confirmPassword) {
    msg.textContent = 'Mật khẩu xác nhận không khớp!';
    msg.className = 'form-message error';
    return;
  }
  
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch('http://localhost:5000/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        currentPassword,
        newPassword
      })
    });
    
    const data = await response.json();
    
    if (response.ok) {
      msg.textContent = '✅ ' + data.message;
      msg.className = 'form-message success';
      document.getElementById('passwordForm').reset();
    } else {
      msg.textContent = '❌ ' + data.message;
      msg.className = 'form-message error';
    }
  } catch (err) {
    console.error(err);
    msg.textContent = '❌ Lỗi kết nối server!';
    msg.className = 'form-message error';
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
