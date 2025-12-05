// ============================================
// DICHVU.JS - Trang danh sách dịch vụ
// ============================================

let allServices = []; // Lưu toàn bộ dịch vụ
let currentCategory = 'all';

document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  initPageAuth();
  
  // Load dịch vụ
  loadServices();
  
  // Setup tabs filter
  setupTabs();
});

// Load danh sách dịch vụ
async function loadServices() {
  const servicesGrid = document.getElementById('services-grid');
  
  try {
    const response = await fetch('http://localhost:5000/api/dichvu');
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      allServices = data.data;
      displayServices(allServices);
    } else {
      servicesGrid.innerHTML = '<p class="loading">Chưa có dịch vụ nào.</p>';
    }
  } catch (err) {
    console.error('Lỗi tải dịch vụ:', err);
    servicesGrid.innerHTML = '<p class="loading" style="color:red;">Không thể tải danh sách dịch vụ.</p>';
  }
}

// Hiển thị dịch vụ
function displayServices(services) {
  const servicesGrid = document.getElementById('services-grid');
  
  if (services.length === 0) {
    servicesGrid.innerHTML = '<p class="loading">Không có dịch vụ nào trong danh mục này.</p>';
    return;
  }
  
  servicesGrid.innerHTML = '';
  services.forEach(service => {
    const card = createServiceCard(service);
    servicesGrid.appendChild(card);
  });
}

// Tạo card dịch vụ
function createServiceCard(service) {
  const card = document.createElement('div');
  card.className = 'service-item-card';
  
  // Hiển thị ảnh hoặc icon mặc định
  const serviceImage = service.hinh_anh 
    ? `<img src="../../assets/images/${service.hinh_anh}" alt="${service.ten_dich_vu}" class="service-image">`
    : `<div class="service-icon-large">🦷</div>`;
  
  // Format giá
  const price = service.gia >= 1000000 
    ? `${(service.gia / 1000000).toFixed(1)}M đ`
    : `${service.gia.toLocaleString('vi-VN')} đ`;
  
  card.innerHTML = `
    <div class="service-image-container clickable">
      ${serviceImage}
    </div>
    <div class="service-content">
      <h3 class="clickable">${service.ten_dich_vu}</h3>
      <p class="service-description">${service.mo_ta || 'Dịch vụ chăm sóc răng miệng chuyên nghiệp'}</p>
      <div class="service-details">
        <div class="service-info-item">
          <span class="info-label">Giá:</span>
          <span class="info-value">${price}</span>
        </div>
        <div class="service-info-item">
          <span class="info-label">Thời gian:</span>
          <span class="info-value">${service.thoi_luong} phút</span>
        </div>
      </div>
      <button class="btn primary btn-book" data-service-id="${service.id}" data-service-name="${service.ten_dich_vu}">
        Đặt lịch ngay
      </button>
    </div>
  `;
  
  // Sự kiện click vào ảnh hoặc tiêu đề → xem chi tiết
  const imageContainer = card.querySelector('.service-image-container');
  const titleElement = card.querySelector('h3');
  
  imageContainer.addEventListener('click', () => {
    window.location.href = `chitietdichvu.html?id=${service.id}`;
  });
  
  titleElement.addEventListener('click', () => {
    window.location.href = `chitietdichvu.html?id=${service.id}`;
  });
  
  // Gắn sự kiện đặt lịch
  const bookBtn = card.querySelector('.btn-book');
  bookBtn.addEventListener('click', () => {
    localStorage.setItem('selectedService', service.ten_dich_vu);
    localStorage.setItem('selectedServiceId', service.id);
    window.location.href = 'datlich.html';
  });
  
  return card;
}

// Setup dropdown menu
function setupTabs() {
  const dropdownLinks = document.querySelectorAll('.dropdown-content a');
  const selectedCategory = document.getElementById('selected-category');
  
  dropdownLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      
      // Update active state
      dropdownLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      
      // Update selected text
      selectedCategory.textContent = link.textContent.trim();
      
      // Filter services
      const category = link.getAttribute('data-category');
      currentCategory = category;
      
      if (category === 'all') {
        displayServices(allServices);
      } else {
        const filtered = allServices.filter(s => s.id_loai == category);
        displayServices(filtered);
      }
    });
  });
}
