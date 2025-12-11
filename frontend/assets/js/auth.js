// ============================================
// AUTH.JS - Kiểm tra đăng nhập và logout chung
// ============================================

// Kiểm tra đăng nhập (trả về true/false, không redirect)
function isLoggedIn() {
  const userId = sessionStorage.getItem('userId');
  return !!userId;
}

// Kiểm tra đăng nhập (redirect nếu chưa đăng nhập)
function checkAuth() {
  const userId = sessionStorage.getItem('userId');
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
  const email = sessionStorage.getItem('email');
  if (usernameDisplay && email) {
    usernameDisplay.textContent = email;
  }
}

// Xử lý logout
function setupLogout() {
  // Hỗ trợ cả nút logout cũ và mới (trong dropdown)
  const logoutBtn = document.querySelector('.logout-btn');
  const logoutLink = document.getElementById('logoutBtn');
  
  const handleLogout = (e) => {
    e.preventDefault();
    if (confirm('Bạn có chắc chắn muốn đăng xuất không?')) {
      sessionStorage.removeItem('userId');
      sessionStorage.removeItem('role');
      sessionStorage.removeItem('email');
      window.location.href = '../../pages/auth/dangnhap.html';
    }
  };
  
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }
  
  if (logoutLink) {
    logoutLink.addEventListener('click', handleLogout);
  }
}

// Xử lý dropdown menu user
function setupUserDropdown() {
  const userBtn = document.getElementById('userDropdownBtn');
  const dropdown = document.getElementById('userDropdown');
  
  if (!userBtn || !dropdown) return;
  
  // Toggle dropdown khi click vào button
  userBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('show');
  });
  
  // Đóng dropdown khi click ra ngoài
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target) && !userBtn.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });
  
  // Đóng dropdown khi nhấn Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dropdown.classList.remove('show');
    }
  });
}

// Hiển thị giao diện phù hợp với trạng thái đăng nhập
function setupAuthUI() {
  const userSection = document.querySelector('.user');
  if (!userSection) return;

  if (isLoggedIn()) {
    // Đã đăng nhập: hiển thị dropdown tài khoản với avatar và tên
    userSection.innerHTML = `
      <div class="user-dropdown">
        <button class="user-btn" id="userDropdownBtn">
          <div class="user-avatar-initial" id="userAvatarInitial">U</div>
          <span class="user-name" id="userName">Người dùng</span>
          <span class="dropdown-arrow">▼</span>
        </button>
        <div class="dropdown-menu-user" id="userDropdown">
          <a href="hosocanhan.html">
            <svg xmlns="http://www.w3.org/2000/svg" height="18" width="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
            </svg>
            Thông tin cá nhân
          </a>
          <a href="doimatkhau.html">
            <svg xmlns="http://www.w3.org/2000/svg" height="18" width="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
            </svg>
            Đổi mật khẩu
          </a>
          <div class="dropdown-divider"></div>
          <a href="#" class="logout-link" id="logoutBtn">
            <svg xmlns="http://www.w3.org/2000/svg" height="18" width="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
            </svg>
            Đăng xuất
          </a>
        </div>
      </div>
    `;
    setupLogout();
    setupUserDropdown();
    loadUserInfo(); // Load thông tin avatar và tên
  } else {
    // Chưa đăng nhập: hiển thị nút Đăng nhập / Đăng ký
    userSection.innerHTML = `
      <div class="auth-buttons">
        <a href="../auth/dangnhap.html" class="btn-auth btn-login">Đăng nhập</a>
        <a href="../auth/dangky.html" class="btn-auth btn-register">Đăng ký</a>
      </div>
    `;
  }
}

// Load thông tin người dùng (avatar và tên)
async function loadUserInfo() {
  const userId = sessionStorage.getItem('userId');
  const userAvatarInitial = document.getElementById('userAvatarInitial');
  const userName = document.getElementById('userName');
  const userBtn = document.getElementById('userDropdownBtn');
  
  if (!userId || !userName) return;
  
  try {
    const response = await fetch(`http://localhost:5000/api/benhnhan/${userId}`);
    const data = await response.json();
    
    if (data.success && data.data) {
      const hoTen = data.data.ho_ten || 'Người dùng';
      
      // Hiển thị tên
      userName.textContent = hoTen;
      
      // Hiển thị avatar
      if (data.data.avatar) {
        // Nếu có avatar, thay thế initial bằng ảnh
        const avatarImg = document.createElement('img');
        avatarImg.src = `../../assets/images/avatars/${data.data.avatar}`;
        avatarImg.alt = 'Avatar';
        avatarImg.className = 'user-avatar';
        userAvatarInitial.replaceWith(avatarImg);
      } else if (userAvatarInitial) {
        // Nếu không có avatar, hiển thị chữ cái đầu
        const initial = hoTen.charAt(0).toUpperCase();
        userAvatarInitial.textContent = initial;
      }
    }
  } catch (error) {
    console.error('Lỗi tải thông tin người dùng:', error);
  }
}

// Hàm khởi tạo cho các trang công khai (cho phép khách xem)
function initPublicPage() {
  setupAuthUI();
}

// Hàm khởi tạo cho các trang yêu cầu đăng nhập
function initPageAuth() {
  if (checkAuth()) {
    setupAuthUI();
  }
}

// Hàm yêu cầu đăng nhập (dùng cho các hành động cần đăng nhập)
function requireLogin() {
  if (!isLoggedIn()) {
    const confirmLogin = confirm('Bạn cần đăng nhập để thực hiện chức năng này. Bạn có muốn đăng nhập không?');
    if (confirmLogin) {
      window.location.href = '../auth/dangnhap.html';
    }
    return false;
  }
  return true;
}
