let allServices = []; // Lưu toàn bộ dịch vụ
let currentCategory = 'all';
let currentPage = 1;
const itemsPerPage = 8;

document.addEventListener('DOMContentLoaded', () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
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

// Hiển thị dịch vụ với phân trang
function displayServices(services) {
  const servicesGrid = document.getElementById('services-grid');
  
  if (services.length === 0) {
    servicesGrid.innerHTML = '<p class="loading">Không có dịch vụ nào trong danh mục này.</p>';
    document.getElementById('pagination').innerHTML = '';
    return;
  }
  
  // Tính toán phân trang
  const totalPages = Math.ceil(services.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentServices = services.slice(startIndex, endIndex);
  
  // Hiển thị dịch vụ
  servicesGrid.innerHTML = '';
  currentServices.forEach(service => {
    const card = createServiceCard(service);
    servicesGrid.appendChild(card);
  });
  
  // Hiển thị phân trang
  renderPagination(totalPages, services);
}

// Render phân trang
function renderPagination(totalPages, services) {
  const paginationContainer = document.getElementById('pagination');
  
  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }
  
  let paginationHTML = '<div class="pagination-controls">';
  
  // Nút Previous
  if (currentPage > 1) {
    paginationHTML += `<button class="pagination-btn" onclick="changePage(${currentPage - 1}, ${JSON.stringify(services).replace(/"/g, '&quot;')})">‹ Trước</button>`;
  }
  
  // Các số trang
  for (let i = 1; i <= totalPages; i++) {
    if (i === currentPage) {
      paginationHTML += `<button class="pagination-btn active">${i}</button>`;
    } else if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      paginationHTML += `<button class="pagination-btn" onclick="changePage(${i}, ${JSON.stringify(services).replace(/"/g, '&quot;')})">${i}</button>`;
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      paginationHTML += `<span class="pagination-dots">...</span>`;
    }
  }
  
  // Nút Next
  if (currentPage < totalPages) {
    paginationHTML += `<button class="pagination-btn" onclick="changePage(${currentPage + 1}, ${JSON.stringify(services).replace(/"/g, '&quot;')})">Sau ›</button>`;
  }
  
  paginationHTML += '</div>';
  paginationContainer.innerHTML = paginationHTML;
}

// Chuyển trang
window.changePage = function(page, services) {
  currentPage = page;
  displayServices(services || allServices);
  
  // Scroll lên đầu danh sách
  document.getElementById('services-grid').scrollIntoView({ behavior: 'smooth' });
}

// Tạo card dịch vụ
function createServiceCard(service) {
  const card = document.createElement('div');
  card.className = 'service-item-card';
  
  // Hiển thị ảnh hoặc icon mặc định
  const serviceImage = service.hinh_anh 
    ? `<img src="../../assets/images/${service.hinh_anh}" alt="${service.ten_dich_vu}" class="service-image">`
    : `<div class="service-icon-large">🦷</div>`;
  
  // Format giá với dấu phân cách
  const formattedPrice = new Intl.NumberFormat('vi-VN').format(service.gia);
  const price = `${formattedPrice} đ`;
  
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
    sessionStorage.setItem('selectedService', service.ten_dich_vu);
    sessionStorage.setItem('selectedServiceId', service.id);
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
      currentPage = 1; // Reset về trang 1 khi đổi category
      
      if (category === 'all') {
        displayServices(allServices);
      } else {
        const filtered = allServices.filter(s => s.id_loai == category);
        displayServices(filtered);
      }
    });
  });
}
