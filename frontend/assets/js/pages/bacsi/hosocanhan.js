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
        const avatarUrl = `../../assets/images/${data.avatar}`;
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
  
  // Lấy avatar: nếu có file mới thì gửi base64
  const avatarImg = document.getElementById('profileAvatar');
  const avatarData = avatarImg.src;
  const avatarFilename = avatarImg.dataset.filename || null;
  
  const data = {
    ho_ten: document.getElementById('hoTen').value,
    chuyen_khoa: document.getElementById('chuyenKhoa').value,
    kinh_nghiem: document.getElementById('kinhNghiem').value,
    sdt: document.getElementById('sdt').value,
    avatar: avatarData,
    avatar_filename: avatarFilename
  };
  
  try {
    const response = await fetch(`http://localhost:5000/api/bacsi/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    const result = await response.json();
    
    if (result.success) {
      alert('Cập nhật thông tin thành công!');
      loadProfile();
    } else {
      alert('Lỗi: ' + (result.message || 'Không thể cập nhật'));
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
  
  // Kiểm tra loại file
  if (!file.type.startsWith('image/')) {
    alert('Vui lòng chọn file ảnh!');
    return;
  }
  
  // Kiểm tra kích thước file (max 5MB)
  if (file.size > 5 * 1024 * 1024) {
    alert('File quá lớn! Vui lòng chọn ảnh dưới 5MB');
    return;
  }
  
  // Lưu tên file gốc vào dataset
  const avatarImg = document.getElementById('profileAvatar');
  avatarImg.dataset.filename = file.name;
  
  // Hiển thị preview ảnh
  const reader = new FileReader();
  reader.onload = (event) => {
    avatarImg.src = event.target.result;
    document.getElementById('userAvatar').src = event.target.result;
  };
  reader.readAsDataURL(file);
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
