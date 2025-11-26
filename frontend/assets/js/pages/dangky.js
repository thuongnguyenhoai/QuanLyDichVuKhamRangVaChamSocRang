// ============================================
// DANGKY.JS - Xử lý đăng ký
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('registerForm');
  
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const confirmPassword = document.getElementById('confirmPassword').value.trim();
    const msg = document.getElementById('registerMessage');

    // Kiểm tra mật khẩu trùng nhau
    if (password !== confirmPassword) {
      msg.textContent = '❌ Mật khẩu xác nhận không khớp!';
      msg.style.color = 'red';
      return;
    }

    // Kiểm tra độ dài mật khẩu
    if (password.length < 6) {
      msg.textContent = '❌ Mật khẩu phải có ít nhất 6 ký tự!';
      msg.style.color = 'red';
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role: 'benhnhan' })
      });

      const data = await response.json();

      if (response.ok) {
        msg.textContent = '✅ ' + data.message;
        msg.style.color = 'green';
        setTimeout(() => {
          window.location.href = 'dangnhap.html';
        }, 1500);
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
