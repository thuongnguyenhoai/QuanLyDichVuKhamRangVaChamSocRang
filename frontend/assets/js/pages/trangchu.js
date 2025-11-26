// ============================================
// TRANGCHU.JS - Trang chủ bệnh nhân
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  initPageAuth();
  
  // Gắn sự kiện click cho các features
  setupFeatureClickHandlers();
});

// Xử lý click vào các khối features
function setupFeatureClickHandlers() {
  const features = document.querySelectorAll('.feature');
  
  features.forEach((feature) => {
    const title = feature.querySelector('h3')?.textContent?.trim();
    feature.style.cursor = 'pointer';
    
    feature.addEventListener('click', () => {
      if (title === 'Đặt lịch linh hoạt') {
        window.location.href = 'datlich.html';
      } else if (title === 'Quản lý hồ sơ dễ dàng') {
        window.location.href = 'hosokham.html';
      } else if (title === 'Đánh giá bác sĩ') {
        window.location.href = 'danhgia.html';
      }
    });
  });
}
