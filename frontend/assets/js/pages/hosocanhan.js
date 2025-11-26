// ============================================
// HOSOCANHAN.JS - Hồ sơ cá nhân bệnh nhân
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  initPageAuth();
  await loadBenhNhanInfo();
  setupFormHandler();
  setupAvatarUpload();
});

// Tải thông tin bệnh nhân
async function loadBenhNhanInfo() {
  const userId = localStorage.getItem('userId');
  
  try {
    const response = await fetch(`http://localhost:5000/api/benhnhan/${userId}`);
    const data = await response.json();

    if (data.success && data.data) {
      const benhnhan = data.data;
      
      // Điền dữ liệu vào form
      document.getElementById('fullname').value = benhnhan.ho_ten || '';
      document.getElementById('dob').value = benhnhan.ngay_sinh || '';
      document.getElementById('gender').value = benhnhan.gioi_tinh || 'Nam';
      document.getElementById('email').value = benhnhan.email || '';
      document.getElementById('phone').value = benhnhan.sdt || '';
      document.getElementById('address').value = benhnhan.dia_chi || '';
      
      // Hiển thị avatar nếu có
      if (benhnhan.avatar) {
        document.querySelector('.profile-avatar img').src = benhnhan.avatar;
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

    const userId = localStorage.getItem('userId');
    const ho_ten = document.getElementById('fullname').value.trim();
    const ngay_sinh = document.getElementById('dob').value;
    const gioi_tinh = document.getElementById('gender').value;
    const email = document.getElementById('email').value.trim();
    const sdt = document.getElementById('phone').value.trim();
    const dia_chi = document.getElementById('address').value.trim();
    const avatar = document.querySelector('.profile-avatar img').src;

    if (!ho_ten) {
      alert('⚠️ Vui lòng nhập họ và tên!');
      return;
    }

    const payload = { ho_ten, ngay_sinh, gioi_tinh, email, sdt, dia_chi, avatar };

    try {
      const response = await fetch(`http://localhost:5000/api/benhnhan/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        alert('✅ ' + result.message);
        window.location.reload();
      } else {
        alert('❌ ' + (result.message || 'Cập nhật thất bại!'));
      }
    } catch (err) {
      console.error('Lỗi cập nhật:', err);
      alert('❌ Lỗi kết nối server!');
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
      alert('⚠️ Vui lòng chọn file ảnh!');
      return;
    }

    // Kiểm tra kích thước (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('⚠️ Kích thước ảnh không được vượt quá 5MB!');
      return;
    }

    // Đọc và nén ảnh
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Giới hạn kích thước tối đa (400x400 pixels)
        const maxWidth = 400;
        const maxHeight = 400;
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        
        // Chuyển thành base64 với chất lượng 0.7
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        document.querySelector('.profile-avatar img').src = compressedBase64;
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}
