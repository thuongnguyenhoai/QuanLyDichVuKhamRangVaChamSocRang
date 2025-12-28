// ============================================
// HOSOCANHAN.JS - Hồ sơ cá nhân bệnh nhân
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  initPageAuth();
  await loadBenhNhanInfo();
  setupFormHandler();
  setupAvatarUpload();
  setupCancelButton();
});

// Tải thông tin bệnh nhân
async function loadBenhNhanInfo() {
  const userId = sessionStorage.getItem('userId');
  
  try {
    const response = await fetch(`http://localhost:5000/api/benhnhan/${userId}`);
    const data = await response.json();

    if (data.success && data.data) {
      const benhnhan = data.data;
      
      // Điền dữ liệu vào form
      document.getElementById('fullname').value = benhnhan.ho_ten || '';
      
      // Format ngày sinh từ ISO sang YYYY-MM-DD (chỉ khi có dữ liệu)
      if (benhnhan.ngay_sinh) {
        const date = new Date(benhnhan.ngay_sinh);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        document.getElementById('dob').value = `${year}-${month}-${day}`;
      } else {
        document.getElementById('dob').value = '';
      }
      
      // Set giới tính (chỉ khi có dữ liệu)
      if (benhnhan.gioi_tinh) {
        document.getElementById('gender').value = benhnhan.gioi_tinh.toLowerCase();
      } else {
        document.getElementById('gender').value = '';
      }
      
      document.getElementById('email').value = benhnhan.email || '';
      document.getElementById('phone').value = benhnhan.sdt || '';
      document.getElementById('address').value = benhnhan.dia_chi || '';
      
      // Hiển thị avatar nếu có, nếu không giữ icon mặc định
      const avatarImg = document.querySelector('.profile-avatar img');
      if (benhnhan.avatar && benhnhan.avatar.trim() !== '') {
        avatarImg.src = `../../assets/images/avatars/${benhnhan.avatar}`;
      } else {
        // Giữ icon mặc định
        avatarImg.src = 'https://cdn-icons-png.flaticon.com/512/1946/1946429.png';
      }
    }
  } catch (err) {
    console.error('Lỗi tải thông tin:', err);
    alert('❌ Không thể tải thông tin. Vui lòng thử lại!');
  }
}

// Xử lý submit form
function setupFormHandler() {
  const profileForm = document.querySelector('.profile-form');
  
  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const userId = sessionStorage.getItem('userId');
    const ho_ten = document.getElementById('fullname').value.trim();
    const ngay_sinh = document.getElementById('dob').value;
    const gioi_tinh = document.getElementById('gender').value;
    const email = document.getElementById('email').value.trim();
    const sdt = document.getElementById('phone').value.trim();
    const dia_chi = document.getElementById('address').value.trim();
    
    // Lấy avatar: nếu có file mới thì gửi base64 + tên file
    const avatarImg = document.querySelector('.profile-avatar img');
    const avatarData = avatarImg.src;
    const avatarFilename = avatarImg.dataset.filename || null;

    if (!ho_ten) {
      alert('Vui lòng nhập họ và tên!');
      return;
    }

    const payload = { 
      ho_ten, 
      ngay_sinh, 
      gioi_tinh, 
      email, 
      sdt, 
      dia_chi, 
      avatar: avatarData,
      avatar_filename: avatarFilename
    };

    try {
      const response = await fetch(`http://localhost:5000/api/benhnhan/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

if (result.success) {
        alert(result.message);
        window.location.reload();
      } else {
        alert(result.message || 'Cập nhật thất bại!');
      }
    } catch (err) {
      console.error('Lỗi cập nhật:', err);
      alert('Lỗi kết nối server!');
    }
  });
}

// Xử lý upload avatar
function setupAvatarUpload() {
  const avatarUpload = document.getElementById('avatar-upload');
  
  avatarUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Kiểm tra loại file
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh!');
      return;
    }

    // Kiểm tra kích thước (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Kích thước ảnh không được vượt quá 5MB!');
      return;
    }

    // Lưu tên file gốc vào dataset để gửi lên server
    const avatarImg = document.querySelector('.profile-avatar img');
    avatarImg.dataset.filename = file.name;

    // Hiển thị preview ảnh
    const reader = new FileReader();
    reader.onload = (event) => {
      avatarImg.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Xử lý nút Hủy bỏ
function setupCancelButton() {
  const cancelBtn = document.getElementById('cancelBtn');
  
  cancelBtn.addEventListener('click', () => {
    window.history.back();
  });
}
