// ============================================
// DICHVU.JS - Trang danh sách dịch vụ
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  initPageAuth();
  
  // Gắn sự kiện click cho các nút "Đặt lịch ngay"
  setupServiceButtons();
});

// Xử lý click nút đặt lịch từ dịch vụ
function setupServiceButtons() {
  const buttons = document.querySelectorAll('.service-card .btn.primary');
  
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const serviceName = btn.parentElement.querySelector('h3').textContent.trim();
      
      // Lưu tên dịch vụ vào localStorage
      localStorage.setItem('selectedService', serviceName);
      
      // Chuyển sang trang đặt lịch
      window.location.href = 'datlich.html';
    });
  });
}
