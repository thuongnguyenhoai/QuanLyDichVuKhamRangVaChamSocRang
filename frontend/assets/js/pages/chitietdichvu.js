// ============================================
// DICHVU-CHITIET.JS - Trang chi tiết dịch vụ
// ============================================

let serviceId = null;
let serviceData = null;

document.addEventListener('DOMContentLoaded', () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
  // Lấy ID dịch vụ từ URL
  const urlParams = new URLSearchParams(window.location.search);
  serviceId = urlParams.get('id');
  
  if (!serviceId) {
    alert('Không tìm thấy thông tin dịch vụ!');
    window.location.href = 'dichvu.html';
    return;
  }
  
  // Load dữ liệu
  loadServiceDetail();
  loadServiceDoctors();
  loadRelatedServices();
  loadCustomerReviews(); // Load đánh giá khách hàng
  
  // Xử lý nút đặt lịch
  document.getElementById('btn-book-service').addEventListener('click', () => {
    if (serviceData) {
      // Chỉ lưu thông tin dịch vụ, KHÔNG lưu bác sĩ
      sessionStorage.setItem('selectedService', serviceData.ten_dich_vu);
      sessionStorage.setItem('selectedServiceId', serviceData.id);
      window.location.href = 'datlich.html';
    }
  });
});

// Load chi tiết dịch vụ
async function loadServiceDetail() {
  try {
    const response = await fetch(`http://localhost:5000/api/dichvu/${serviceId}`);
    const data = await response.json();
    
    if (data.success && data.data) {
      serviceData = data.data;
      displayServiceDetail(serviceData);
    } else {
      alert('Không tìm thấy dịch vụ!');
      window.location.href = 'dichvu.html';
    }
  } catch (err) {
    console.error('Lỗi tải chi tiết dịch vụ:', err);
    alert('Không thể tải thông tin dịch vụ!');
  }
}

// Hiển thị chi tiết dịch vụ
function displayServiceDetail(service) {
  // Title
  document.title = `${service.ten_dich_vu} - DentalCare`;
  
  // Image
  const serviceImage = document.getElementById('service-image');
  if (service.hinh_anh) {
    serviceImage.src = `../../assets/images/${service.hinh_anh}`;
    serviceImage.alt = service.ten_dich_vu;
  } else {
    serviceImage.src = '../../assets/images/default-service.jpg';
  }
  
  // Service Name
  document.getElementById('service-name').textContent = service.ten_dich_vu;
  
  // Badge
  document.getElementById('service-badge').textContent = service.ten_loai;
  
  // Description
  document.getElementById('service-description').textContent = 
    service.mo_ta || 'Dịch vụ chăm sóc răng miệng chuyên nghiệp, đảm bảo chất lượng và an toàn.';
  
  // Price - Format với dấu chấm phân cách
  const priceFormatted = new Intl.NumberFormat('vi-VN').format(service.gia);
  document.getElementById('service-price').textContent = `${priceFormatted} đ`;
  
  // Duration
  document.getElementById('service-duration').textContent = `${service.thoi_luong} phút`;
  
  // Category
  document.getElementById('service-category').textContent = service.ten_loai;
}

// Load danh sách bác sĩ thực hiện dịch vụ
async function loadServiceDoctors() {
  const doctorsGrid = document.getElementById('service-doctors-grid');
  
  try {
    const response = await fetch(`http://localhost:5000/api/dichvu/${serviceId}/bacsi`);
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      doctorsGrid.innerHTML = '';
      data.data.forEach(doctor => {
        const doctorCard = createDoctorCard(doctor);
        doctorsGrid.appendChild(doctorCard);
      });
    } else {
      doctorsGrid.innerHTML = '<p class="loading">Chưa có thông tin bác sĩ cho dịch vụ này.</p>';
    }
  } catch (err) {
    console.error('Lỗi tải danh sách bác sĩ:', err);
    doctorsGrid.innerHTML = '<p class="loading" style="color:red;">Không thể tải danh sách bác sĩ.</p>';
  }
}

// Tạo card bác sĩ
function createDoctorCard(doctor) {
  const card = document.createElement('div');
  card.className = 'doctor-card';
  
  const avatarImg = doctor.avatar 
    ? `<img src="../../assets/images/${doctor.avatar}" alt="${doctor.ho_ten}">`
    : '👨‍⚕️';
  
  card.innerHTML = `
    <div class="doctor-avatar">
      ${avatarImg}
    </div>
    <div class="doctor-info">
      <h3>${doctor.ho_ten}</h3>
      <span class="doctor-specialty">${doctor.chuyen_khoa}</span>
      <p class="doctor-experience">${doctor.kinh_nghiem} năm kinh nghiệm</p>
      <p class="doctor-phone">📞 ${doctor.sdt}</p>
      <button class="btn-book-doctor" onclick="bookWithDoctor(${doctor.id}, '${doctor.ho_ten}')">
        📅 Đặt lịch khám
      </button>
    </div>
  `;
  
  return card;
}

// Đặt lịch với bác sĩ cụ thể
function bookWithDoctor(doctorId, doctorName) {
  if (serviceData) {
    sessionStorage.setItem('selectedService', serviceData.ten_dich_vu);
    sessionStorage.setItem('selectedServiceId', serviceData.id);
    sessionStorage.setItem('selectedDoctorId', doctorId);
    sessionStorage.setItem('selectedDoctorName', doctorName);
    window.location.href = 'datlich.html';
  }
}

// Load dịch vụ liên quan (cùng loại)
async function loadRelatedServices() {
  if (!serviceData) {
    setTimeout(loadRelatedServices, 500);
    return;
  }
  
  const relatedGrid = document.getElementById('related-services-grid');
  
  try {
    const response = await fetch(`http://localhost:5000/api/dichvu/loai/${serviceData.id_loai}`);
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      // Lọc bỏ dịch vụ hiện tại và chỉ lấy 4 dịch vụ
      const related = data.data
        .filter(s => s.id != serviceId)
        .slice(0, 4);
      
      if (related.length > 0) {
        relatedGrid.innerHTML = '';
        related.forEach(service => {
          const card = createServiceCard(service);
          relatedGrid.appendChild(card);
        });
      } else {
        relatedGrid.innerHTML = '<p class="loading">Không có dịch vụ liên quan.</p>';
      }
    } else {
      relatedGrid.innerHTML = '<p class="loading">Không có dịch vụ liên quan.</p>';
    }
  } catch (err) {
    console.error('Lỗi tải dịch vụ liên quan:', err);
    relatedGrid.innerHTML = '<p class="loading" style="color:red;">Không thể tải dịch vụ liên quan.</p>';
  }
}

// Tạo card dịch vụ (dùng cho related services)
function createServiceCard(service) {
  const card = document.createElement('div');
  card.className = 'service-item-card';
  
  const serviceImage = service.hinh_anh 
    ? `<img src="../../assets/images/${service.hinh_anh}" alt="${service.ten_dich_vu}" class="service-image">`
    : `<div class="service-icon-large">🦷</div>`;
  
  const price = service.gia >= 1000000 
    ? `${(service.gia / 1000000).toFixed(1)}M đ`
    : `${service.gia.toLocaleString('vi-VN')} đ`;
  
  card.innerHTML = `
    <div class="service-image-container clickable" onclick="viewServiceDetail(${service.id})">
      ${serviceImage}
    </div>
    <div class="service-content">
      <h3 class="clickable" onclick="viewServiceDetail(${service.id})">${service.ten_dich_vu}</h3>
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
      <button class="btn primary btn-book" onclick="bookService(${service.id}, '${service.ten_dich_vu}')">
        Đặt lịch ngay
      </button>
    </div>
  `;
  
  return card;
}

// Xem chi tiết dịch vụ khác
function viewServiceDetail(id) {
  window.location.href = `chitietdichvu.html?id=${id}`;
}

// Đặt lịch dịch vụ
function bookService(id, name) {
  sessionStorage.setItem('selectedService', name);
  sessionStorage.setItem('selectedServiceId', id);
  window.location.href = 'datlich.html';
}


// Load đánh giá khách hàng
let allReviews = []; // Lưu tất cả đánh giá

async function loadCustomerReviews() {
  const reviewsContainer = document.getElementById('reviews-container');
  
  try {
    const response = await fetch(`http://localhost:5000/api/danhgia/dichvu/${serviceId}`);
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      allReviews = data.data;
      reviewsContainer.innerHTML = '';
      
      // Chỉ hiển thị 3 đánh giá đầu tiên
      const displayReviews = allReviews.slice(0, 3);
      
      displayReviews.forEach(review => {
        const reviewCard = createReviewCard(review);
        reviewsContainer.appendChild(reviewCard);
      });
      
      // Nếu có nhiều hơn 3 đánh giá, hiển thị nút "Xem thêm"
      if (allReviews.length > 3) {
        const viewMoreBtn = document.createElement('button');
        viewMoreBtn.className = 'btn-view-more-reviews';
        viewMoreBtn.textContent = `Xem tất cả ${allReviews.length} đánh giá`;
        viewMoreBtn.onclick = showAllReviewsModal;
        reviewsContainer.appendChild(viewMoreBtn);
      }
    } else {
      reviewsContainer.innerHTML = '<p class="no-reviews">Chưa có đánh giá nào cho dịch vụ này.</p>';
    }
  } catch (err) {
    console.error('Lỗi tải đánh giá:', err);
    reviewsContainer.innerHTML = '<p class="loading" style="color:red;">Không thể tải đánh giá.</p>';
  }
}

// Hiển thị modal với tất cả đánh giá
function showAllReviewsModal() {
  // Tạo modal
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'allReviewsModal';
  
  let reviewsHTML = '';
  allReviews.forEach(review => {
    const stars = '⭐'.repeat(review.so_sao) + '☆'.repeat(5 - review.so_sao);
    const reviewDate = review.ngay_danhgia 
      ? new Date(review.ngay_danhgia).toLocaleDateString('vi-VN')
      : '';
    
    reviewsHTML += `
      <div class="review-card">
        <div class="review-header">
          <div class="review-user">
            <div class="user-avatar">${review.benhnhan_hoten.charAt(0).toUpperCase()}</div>
            <div class="user-info">
              <h4>${review.benhnhan_hoten}</h4>
              <span class="review-date">${reviewDate}</span>
            </div>
          </div>
          <div class="review-rating">${stars}</div>
        </div>
        ${review.nhan_xet ? `
          <div class="review-content">
            <p>${review.nhan_xet}</p>
          </div>
        ` : ''}
      </div>
    `;
  });
  
  modal.innerHTML = `
    <div class="modal-content all-reviews-modal">
      <div class="modal-header">
        <h3>Tất cả đánh giá (${allReviews.length})</h3>
        <button class="modal-close" onclick="closeAllReviewsModal()">×</button>
      </div>
      <div class="modal-body">
        <div class="reviews-container-modal">
          ${reviewsHTML}
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Đóng modal khi click bên ngoài
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeAllReviewsModal();
    }
  });
}

// Đóng modal
function closeAllReviewsModal() {
  const modal = document.getElementById('allReviewsModal');
  if (modal) {
    modal.remove();
  }
}

// Tạo card đánh giá
function createReviewCard(review) {
  const card = document.createElement('div');
  card.className = 'review-card';
  
  // Tạo stars
  const stars = '⭐'.repeat(review.so_sao) + '☆'.repeat(5 - review.so_sao);
  
  // Format ngày
  const reviewDate = review.ngay_danhgia 
    ? new Date(review.ngay_danhgia).toLocaleDateString('vi-VN')
    : '';
  
  card.innerHTML = `
    <div class="review-header">
      <div class="review-user">
        <div class="user-avatar">${review.benhnhan_hoten.charAt(0).toUpperCase()}</div>
        <div class="user-info">
          <h4>${review.benhnhan_hoten}</h4>
          <span class="review-date">${reviewDate}</span>
        </div>
      </div>
      <div class="review-rating">${stars}</div>
    </div>
    ${review.nhan_xet ? `
      <div class="review-content">
        <p>${review.nhan_xet}</p>
      </div>
    ` : ''}
  `;
  
  return card;
}
