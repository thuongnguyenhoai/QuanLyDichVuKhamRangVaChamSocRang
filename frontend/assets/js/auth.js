// ============================================
// AUTH.JS - Kiểm tra đăng nhập và logout chung
// ============================================

// Kiểm tra đăng nhập
function checkAuth() {
  const userId = localStorage.getItem('userId');
  if (!userId) {
    alert('⚠️ Vui lòng đăng nhập để tiếp tục!');
    window.location.href = '../../pages/auth/dangnhap.html';
    return false;
  }
  return true;
}

// Hiển thị email trên header
function displayUsername() {
  const usernameDisplay = document.querySelector('.username-display');
  const email = localStorage.getItem('email');
  if (usernameDisplay && email) {
    usernameDisplay.textContent = email;
  }
}

// Xử lý logout
function setupLogout() {
  const logoutBtn = document.querySelector('.logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (confirm('Bạn có chắc chắn muốn đăng xuất không?')) {
        localStorage.removeItem('userId');
        localStorage.removeItem('role');
        localStorage.removeItem('email');
        window.location.href = '../../pages/auth/dangnhap.html';
      }
    });
  }
}

// Hàm khởi tạo chung cho các trang
function initPageAuth() {
  if (checkAuth()) {
    displayUsername();
    setupLogout();
  }
}
