// ============================================
// DANGNHAP.JS - Xử lý đăng nhập
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const msg = document.getElementById('loginMessage');

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (response.ok) {
        msg.textContent = '✅ ' + data.message;
        msg.style.color = 'green';
        
        // Lưu thông tin vào localStorage
        localStorage.setItem('userId', data.userId);
        localStorage.setItem('role', data.role);
        localStorage.setItem('username', username);
        
        // Chuyển hướng sang trang chủ
        setTimeout(() => {
          window.location.href = '../benhnhan/trangchu.html';
        }, 500);
      } else {
        msg.textContent = '❌ ' + data.message;
        msg.style.color = 'red';
      }
    } catch (err) {
      msg.textContent = '❌ Lỗi kết nối server!';
      msg.style.color = 'red';
      console.error(err);
    }
  });
});
