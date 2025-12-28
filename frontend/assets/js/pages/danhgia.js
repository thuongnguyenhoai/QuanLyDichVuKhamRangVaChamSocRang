let pendingReviews = [];
let completedReviews = [];

document.addEventListener('DOMContentLoaded', async () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
  setupTabs();
  setupModal();
  
  // Chỉ load dữ liệu nếu đã đăng nhập
  if (isLoggedIn()) {
    await loadReviewData();
  } else {
    showLoginRequired();
  }
});

// Hiển thị thông báo yêu cầu đăng nhập
function showLoginRequired() {
  const pendingPanel = document.getElementById('pendingPanel');
  const completedPanel = document.getElementById('completedPanel');
  
  const loginMessage = `
    <div style="text-align:center; padding: 40px; color: #666;">
      <p style="font-size: 1.1rem; margin-bottom: 15px;">Vui lòng đăng nhập để xem đánh giá của bạn</p>
      <a href="../auth/dangnhap.html" class="btn primary" style="text-decoration: none;">Đăng nhập</a>
    </div>
  `;
  
  if (pendingPanel) pendingPanel.innerHTML = loginMessage;
  if (completedPanel) completedPanel.innerHTML = loginMessage;
}

// ==================== TABS ====================
function setupTabs() {
  const tabs = document.querySelectorAll('.review-tab');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Xóa active từ tất cả tabs
      tabs.forEach(t => t.classList.remove('active'));
      // Thêm active cho tab hiện tại
      tab.classList.add('active');
      
      // Ẩn tất cả panels
      document.querySelectorAll('.review-tab-panel').forEach(panel => {
        panel.classList.remove('active');
      });
      
      // Hiện panel tương ứng
      const tabName = tab.dataset.tab;
      const panel = document.getElementById(tabName + 'Panel');
      if (panel) panel.classList.add('active');
    });
  });
}

// ==================== MODAL ====================
function setupModal() {
  const modal = document.getElementById('reviewDetailModal');
  const closeBtn = document.getElementById('closeReviewModal');
  
  if (!modal || !closeBtn) return;
  
  closeBtn.addEventListener('click', () => {
    modal.style.display = 'none';
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.style.display = 'none';
    }
  });
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display !== 'none') {
      modal.style.display = 'none';
    }
  });
}

// tải dữ liệu
async function loadReviewData() {
  const userId = sessionStorage.getItem('userId');
  
  try {
    // Tải danh sách lịch hẹn đã khám
    const lichHenResponse = await fetch(`http://localhost:5000/api/lichhen/benhnhan/${userId}`);
    const lichHenList = await lichHenResponse.json();
    
    console.log('📋 Tất cả lịch hẹn:', lichHenList);
    console.log('📋 Trạng thái các lịch hẹn:', lichHenList.map(lh => ({
      id: lh.id,
      dich_vu: lh.ten_dich_vu,
      trang_thai: lh.trang_thai,
      trang_thai_trim: lh.trang_thai.trim()
    })));
    
    // Tải danh sách đánh giá đã gửi
    let danhGiaList = [];
    try {
      const danhGiaResponse = await fetch(`http://localhost:5000/api/danhgia/${userId}`);
      if (danhGiaResponse.ok) {
        const danhGiaData = await danhGiaResponse.json();
        danhGiaList = danhGiaData.data || [];
      }
    } catch (err) {
      console.error('Lỗi tải đánh giá:', err);
    }
    
    // Lọc lịch hẹn đã khám
    const completedAppointments = lichHenList.filter(lh => {
      const status = lh.trang_thai.trim();
      return status === 'Đã khám';
    });
    
    console.log('✅ Lịch hẹn đã khám:', completedAppointments);
    
    // Phân loại: chờ đánh giá / đã đánh giá
    pendingReviews = [];
    completedReviews = [];
    
    completedAppointments.forEach(lh => {
      // Tìm đánh giá dựa trên id_lichhen (chính xác hơn)
      const existingReview = danhGiaList.find(dg => 
        dg.id_lichhen && parseInt(dg.id_lichhen) === parseInt(lh.id)
      );
      
      if (existingReview) {
        completedReviews.push({ ...lh, review: existingReview });
      } else {
        pendingReviews.push(lh);
      }
    });
    
    console.log('⏳ Chờ đánh giá:', pendingReviews);
    console.log('✅ Đã đánh giá:', completedReviews);
    
    // Cập nhật số lượng
    document.getElementById('pendingCount').textContent = pendingReviews.length;
    document.getElementById('completedCount').textContent = completedReviews.length;
    
    // Render
    renderPendingReviews();
    renderCompletedReviews();
    
    // Hiển thị empty state nếu không có dữ liệu
    if (completedAppointments.length === 0) {
      document.getElementById('emptyState').style.display = 'block';
      document.querySelector('.review-tabs').style.display = 'none';
      document.querySelector('.review-tab-content').style.display = 'none';
    }
    
  } catch (err) {
    console.error('Lỗi tải dữ liệu:', err);
    document.getElementById('pendingReviews').innerHTML = `
      <div class="loading-spinner">
        <p style="color: #dc3545;"> Lỗi tải dữ liệu. Vui lòng thử lại!</p>
      </div>
    `;
  }
}

// ==================== RENDER PENDING ====================
function renderPendingReviews() {
  const container = document.getElementById('pendingReviews');
  
  if (pendingReviews.length === 0) {
    container.innerHTML = `
      <div class="loading-spinner">
        <h3 style="color: #333; margin-bottom: 8px;">Không có đánh giá chờ xử lý</h3>
        <p>Bạn đã đánh giá tất cả các dịch vụ đã sử dụng!</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = '';
  
  pendingReviews.forEach((lh, index) => {
    const card = document.createElement('div');
    card.className = 'review-card';
    
    // Tạo phần hình ảnh dịch vụ
    const serviceImage = lh.hinh_anh_dichvu 
      ? `<img src="../../assets/images/${lh.hinh_anh_dichvu}" alt="${lh.ten_dich_vu}" class="review-card-img">`
      : `<div class="review-card-icon-placeholder"></div>`;
    
    card.innerHTML = `
      <div class="review-card-header">
        ${serviceImage}
        <div class="review-card-info">
          <h3>${lh.ten_dich_vu}</h3>
          <div class="review-card-meta">
            <span>${lh.ten_bacsi}</span>
            <span>${formatDate(lh.ngay)}</span>
          </div>
        </div>
      </div>
      
      <div class="review-rating">
        <div class="review-rating-label">Đánh giá của bạn:</div>
        <div class="stars-container" id="stars-${index}">
          ${createStars(0, false, index)}
        </div>
      </div>
      
      <textarea class="review-textarea" id="comment-${index}" placeholder="Chia sẻ trải nghiệm của bạn về dịch vụ và bác sĩ..."></textarea>
      
      <div class="review-card-actions">
        <button class="btn-submit-review" onclick="submitReview(${index}, ${lh.id_dichvu}, ${lh.id_bacsi})">
          Gửi đánh giá
        </button>
      </div>
    `;
    container.appendChild(card);
  });
  
  // Setup star rating
  setupStarRating();
}

// ==================== RENDER COMPLETED ====================
function renderCompletedReviews() {
  const container = document.getElementById('completedReviews');
  
  if (completedReviews.length === 0) {
    container.innerHTML = `
      <div class="loading-spinner">
        <h3 style="color: #333; margin-bottom: 8px;">Chưa có đánh giá</h3>
        <p>Hãy đánh giá các dịch vụ bạn đã sử dụng!</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = '';
  
  completedReviews.forEach((item, index) => {
    const lh = item;
    const review = item.review;
    
    // Escape dữ liệu cho JSON
    const reviewData = {
      service: lh.ten_dich_vu,
      doctor: lh.ten_bacsi,
      date: formatDate(lh.ngay),
      rating: review.so_sao,
      comment: review.nhan_xet || '',
      reviewDate: formatDate(review.ngay_danhgia),
      image: lh.hinh_anh_dichvu || ''
    };
    
    // Tạo phần hình ảnh dịch vụ
    const serviceImage = lh.hinh_anh_dichvu 
      ? `<img src="../../assets/images/${lh.hinh_anh_dichvu}" alt="${lh.ten_dich_vu}" class="review-card-img">`
      : `<div class="review-card-icon-placeholder"></div>`;
    
    const card = document.createElement('div');
    card.className = 'review-card';
    card.innerHTML = `
      <div class="review-card-header">
        ${serviceImage}
        <div class="review-card-info">
          <h3>${lh.ten_dich_vu}</h3>
          <div class="review-card-meta">
            <span>${lh.ten_bacsi}</span>
            <span>${formatDate(lh.ngay)}</span>
          </div>
        </div>
      </div>
      
      <div class="review-rating">
        <div class="review-rating-label">Đánh giá của bạn:</div>
        <div class="stars-container stars-disabled">
          ${createStars(review.so_sao, true, 'completed-' + index)}
        </div>
      </div>
      
      ${review.nhan_xet ? `
        <div class="review-comment-display">
          <p>"${review.nhan_xet}"</p>
        </div>
      ` : ''}
      
      <div class="review-card-actions">
        <span class="review-badge">Đã đánh giá</span>
        <button class="btn-view-review" data-index="${index}">
          Xem chi tiết
        </button>
      </div>
    `;
    container.appendChild(card);
    
    // Gắn sự kiện click
    card.querySelector('.btn-view-review').addEventListener('click', () => {
      showReviewDetail(reviewData);
    });
  });
}

// ==================== HELPERS ====================
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const date = new Date(dateStr);
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit', 
    year: 'numeric'
  });
}

function createStars(rating, readonly, id) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    const filled = i <= rating ? 'filled' : '';
    const readonlyClass = readonly ? 'readonly' : '';
    html += `
      <svg class="star ${filled} ${readonlyClass}" data-star="${i}" data-id="${id}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
      </svg>
    `;
  }
  return html;
}

function setupStarRating() {
  document.querySelectorAll('.stars-container:not(.stars-disabled)').forEach(container => {
    const stars = container.querySelectorAll('.star');
    let currentRating = 0;
    
    stars.forEach((star, index) => {
      star.addEventListener('mouseenter', () => {
        stars.forEach((s, i) => {
          if (i <= index) {
            s.classList.add('filled');
          } else {
            s.classList.remove('filled');
          }
        });
      });
      
      star.addEventListener('click', () => {
        currentRating = index + 1;
        container.dataset.rating = currentRating;
        
        // Visual feedback
        stars.forEach((s, i) => {
          if (i < currentRating) {
            s.classList.add('filled');
          } else {
            s.classList.remove('filled');
          }
        });
      });
    });
    
    container.addEventListener('mouseleave', () => {
      stars.forEach((s, i) => {
        if (i < currentRating) {
          s.classList.add('filled');
        } else {
          s.classList.remove('filled');
        }
      });
    });
  });
}

// ==================== SUBMIT REVIEW ====================
async function submitReview(index, idDichvu, idBacsi) {
  const starsContainer = document.getElementById(`stars-${index}`);
  const comment = document.getElementById(`comment-${index}`).value.trim();
  const rating = parseInt(starsContainer?.dataset.rating || 0);
  const userId = sessionStorage.getItem('userId');
  
  // Lấy id_lichhen từ pendingReviews
  const lichHen = pendingReviews[index];
  const idLichHen = lichHen.id;
  
  if (rating === 0) {
    alert('⭐ Vui lòng chọn số sao đánh giá!');
    return;
  }
  
  try {
    const res = await fetch('http://localhost:5000/api/danhgia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_benhnhan: userId,
        id_lichhen: idLichHen,
        id_bacsi: idBacsi,
        id_dichvu: idDichvu,
        so_sao: rating,
        nhan_xet: comment
      })
    });
    
    const data = await res.json();
    
    if (res.ok) {
      alert('✅ Cảm ơn bạn đã đánh giá!');
      // Reload lại dữ liệu thay vì reload trang
      await loadReviewData();
    } else {
      alert('❌ ' + data.message);
    }
  } catch (err) {
    console.error('Lỗi gửi đánh giá:', err);
    alert('❌ Lỗi kết nối server!');
  }
}

// ==================== SHOW DETAIL MODAL ====================
function showReviewDetail(data) {
  const modal = document.getElementById('reviewDetailModal');
  const body = document.getElementById('reviewDetailBody');
  
  // Tạo phần hình ảnh dịch vụ cho modal
  const serviceImageModal = data.image 
    ? `<img src="../../assets/images/${data.image}" alt="${data.service}" class="review-modal-img">`
    : '';
  
  body.innerHTML = `
    ${serviceImageModal ? `<div class="review-detail-image">${serviceImageModal}</div>` : ''}
    <div class="review-detail-section">
      <div class="review-detail-label">Dịch vụ</div>
      <div class="review-detail-value">${data.service}</div>
    </div>
    
    <div class="review-detail-section">
      <div class="review-detail-label">Bác sĩ điều trị</div>
      <div class="review-detail-value">BS. ${data.doctor}</div>
    </div>
    
    <div class="review-detail-section">
      <div class="review-detail-label">Ngày khám</div>
      <div class="review-detail-value">${data.date}</div>
    </div>
    
    <div class="review-detail-section">
      <div class="review-detail-label">Đánh giá</div>
      <div class="review-detail-stars">
        ${createStars(data.rating, true, 'modal')}
        <span class="star-count">(${data.rating}/5 sao)</span>
      </div>
    </div>
    
    <div class="review-detail-section">
      <div class="review-detail-label">Nhận xét</div>
      <div class="review-detail-comment">
        ${data.comment || '<em style="color:#888;">Không có nhận xét</em>'}
      </div>
    </div>
    
    ${data.reviewDate ? `
      <div class="review-detail-section">
        <div class="review-detail-label">Ngày đánh giá</div>
        <div class="review-detail-value">${data.reviewDate}</div>
      </div>
    ` : ''}
  `;
  
  modal.style.display = 'flex';
}
