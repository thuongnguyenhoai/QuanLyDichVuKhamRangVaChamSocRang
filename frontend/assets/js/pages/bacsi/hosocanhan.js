// ================= HỒ SƠ CÁ NHÂN BÁC SĨ =================
document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  const userId = sessionStorage.getItem('userId');
  const role = sessionStorage.getItem('role');
  
  if (!userId || role !== 'bacsi') {
    window.location.href = '../auth/dangnhap.html';
    return;
  }

  // Load thông tin bác sĩ
  loadProfile();
  
  // Form submit
  document.getElementById('profileForm').addEventListener('submit', handleSubmit);
  
  // Đổi avatar
  document.getElementById('changeAvatarBtn').addEventListener('click', () => {
    document.getElementById('avatarInput').click();
  });
  
  document.getElementById('avatarInput').addEventListener('change', handleAvatarChange);
  
  // Dropdown & logout
  setupDropdown();
  document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load thông tin bác sĩ
async function loadProfile() {
  try {
    const userId = sessionStorage.getItem('userId');
    const email = sessionStorage.getItem('email');
    
    const response = await fetch(`http://localhost:5000/api/bacsi/taikhoan/${userId}`);
    if (response.ok) {
      const data = await response.json();
      
      document.getElementById('hoTen').value = data.ho_ten || '';
      document.getElementById('chuyenKhoa').value = data.chuyen_khoa || '';
      document.getElementById('kinhNghiem').value = data.kinh_nghiem || '';
      document.getElementById('sdt').value = data.sdt || '';
      document.getElementById('email').value = email || '';
      
      document.getElementById('userName').textContent = data.ho_ten || 'Bác sĩ';
      
      if (data.avatar) {
        const avatarUrl = `../../assets/images/avatars/${data.avatar}`;
        document.getElementById('profileAvatar').src = avatarUrl;
        document.getElementById('userAvatar').src = avatarUrl;
      }
    }
  } catch (err) {
    console.error('Lỗi load profile:', err);
  }
}

// Xử lý submit form
async function handleSubmit(e) {
  e.preventDefault();
  
  const userId = sessionStorage.getItem('userId');
  const data = {
    ho_ten: document.getElementById('hoTen').value,
    chuyen_khoa: document.getElementById('chuyenKhoa').value,
    kinh_nghiem: document.getElementById('kinhNghiem').value,
    sdt: document.getElementById('sdt').value
  };
  
  try {
    const response = await fetch(`http://localhost:5000/api/bacsi/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (response.ok) {
      alert('Cập nhật thông tin thành công!');
      loadProfile();
    } else {
      const err = await response.json();
      alert('Lỗi: ' + err.message);
    }
  } catch (err) {
    console.error(err);
    alert('Có lỗi xảy ra!');
  }
}

// Xử lý đổi avatar
async function handleAvatarChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const formData = new FormData();
  formData.append('avatar', file);
  
  try {
    const userId = sessionStorage.getItem('userId');
    const response = await fetch(`http://localhost:5000/api/bacsi/${userId}/avatar`, {
      method: 'POST',
      body: formData
    });
    
    if (response.ok) {
      alert('Đổi ảnh thành công!');
      loadProfile();
    } else {
      alert('Lỗi khi upload ảnh!');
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
