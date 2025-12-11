//Xử lý đăng nhập
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value.trim();
    const msg = document.getElementById('loginMessage');

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        msg.textContent = '✅ ' + data.message;
        msg.style.color = 'green';
        
        // Lưu thông tin vào sessionStorage (tự động xóa khi đóng trình duyệt)
        sessionStorage.setItem('userId', data.userId);
        sessionStorage.setItem('role', data.role);
        sessionStorage.setItem('email', email);
        
        // Chuyển hướng theo role
        setTimeout(() => {
          if (data.role === 'bacsi') {
            window.location.href = '../bacsi/trangchu.html';
          } else if (data.role === 'admin') {
            window.location.href = '../admin/trangchu.html';
          } else {
            window.location.href = '../benhnhan/trangchu.html';
          }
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
