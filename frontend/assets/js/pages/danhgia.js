// ============================================
// DANHGIA.JS - Đánh giá dịch vụ và bác sĩ
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  initPageAuth();
  await loadReviewData();
});

// Tải dữ liệu đánh giá
async function loadReviewData() {
  const userId = localStorage.getItem('userId');
  const container = document.getElementById('review-container');
  
  try {
    // Tải danh sách lịch hẹn đã khám
    const lichHenResponse = await fetch(`http://localhost:5000/api/lichhen/benhnhan/${userId}`);
    const lichHenList = await lichHenResponse.json();
    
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
    const completedAppointments = lichHenList.filter(lh => lh.trang_thai === 'đã khám');
    
    if (completedAppointments.length === 0) {
      container.innerHTML = '<p style="text-align:center; color:#666; margin-top:40px;">Bạn chưa có lịch hẹn nào đã hoàn thành để đánh giá.</p>';
      return;
    }

    // Render từng lịch hẹn
    completedAppointments.forEach((lh, index) => {
      const existingReview = danhGiaList.find(dg => 
        parseInt(dg.id_dichvu) === parseInt(lh.id_dichvu) && 
        parseInt(dg.id_bacsi) === parseInt(lh.id_bacsi)
      );
      
      const card = createReviewCard(lh, existingReview, index);
      container.appendChild(card);
    });
    
    // Gắn sự kiện cho các sao và nút
    setupStarRating();
    setupSubmitButtons();
    setupDetailButtons();
    
  } catch (err) {
    console.error('Lỗi tải dữ liệu:', err);
    container.innerHTML = '<p style="text-align:center; color:red;">Lỗi tải dữ liệu!</p>';
  }
}

// Tạo card đánh giá
function createReviewCard(lh, existingReview, index) {
  const card = document.createElement('div');
  card.className = 'review-card';
  
  if (existingReview) {
    // Đã đánh giá - hiển thị readonly
    card.innerHTML = `
      <div class="review-info">
        <h3>${lh.ten_dich_vu} - Bác sĩ ${lh.ten_bacsi}</h3>
        <p style="font-size:0.9rem; color:#888;">Ngày khám: ${new Date(lh.ngay).toLocaleDateString('vi-VN')}</p>
      </div>
      <div class="review-rating">
        <label>Đánh giá:</label>
        <div class="stars-display stars-disabled">
          ${createStarsHTML(existingReview.so_sao, true)}
        </div>
      </div>
      <div class="review-actions">
        <button class="btn-disabled" disabled>✅ Đã đánh giá</button>
        <button class="btn-detail" data-review='${JSON.stringify(existingReview)}' data-service="${lh.ten_dich_vu}" data-doctor="${lh.ten_bacsi}" data-date="${new Date(lh.ngay).toLocaleDateString('vi-VN')}">📋 Xem chi tiết</button>
      </div>
    `;
  } else {
    // Chưa đánh giá - hiển thị form
    card.innerHTML = `
      <div class="review-info">
        <h3>${lh.ten_dich_vu} - Bác sĩ ${lh.ten_bacsi}</h3>
        <p style="font-size:0.9rem; color:#888;">Ngày khám: ${new Date(lh.ngay).toLocaleDateString('vi-VN')}</p>
      </div>
      <div class="review-rating">
        <label>Đánh giá:</label>
        <div class="stars" data-index="${index}">
          ${createStarsHTML(0, false)}
        </div>
      </div>
      <textarea placeholder="Nhập nhận xét của bạn..."></textarea>
      <button class="btn primary" data-id-dichvu="${lh.id_dichvu}" data-id-bacsi="${lh.id_bacsi}">Gửi đánh giá</button>
    `;
  }
  
  return card;
}

// Tạo HTML cho sao
function createStarsHTML(rating, isReadonly) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    const filled = i <= rating ? '#f9d71c' : isReadonly ? '#e0e0e0' : 'white';
    html += `
      <svg data-star="${i}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="width:30px; height:30px; fill:${filled}; stroke:#f9d71c; stroke-width:1.5px;">
        <path d="M12 17.3l6.18 3.7-1.64-7.03L21 9.24l-7.19-.61L12 2 10.19 8.63 3 9.24l4.46 4.73L5.82 21z"/>
      </svg>
    `;
  }
  return html;
}

// Xử lý click sao
function setupStarRating() {
  document.querySelectorAll('.stars:not(.stars-disabled)').forEach(starsContainer => {
    const stars = starsContainer.querySelectorAll('svg');
    let currentRating = 0;

    stars.forEach((star, index) => {
      star.addEventListener('mouseenter', () => {
        stars.forEach((s, i) => {
          s.style.fill = i <= index ? '#f9d71c' : 'white';
        });
      });

      star.addEventListener('click', () => {
        currentRating = index + 1;
        starsContainer.dataset.rating = currentRating;
      });
    });

    starsContainer.addEventListener('mouseleave', () => {
      stars.forEach((s, i) => {
        s.style.fill = i < currentRating ? '#f9d71c' : 'white';
      });
    });
  });
}

// Xử lý gửi đánh giá
function setupSubmitButtons() {
  document.querySelectorAll('.review-card .btn.primary').forEach(btn => {
    btn.addEventListener('click', async () => {
      const card = btn.closest('.review-card');
      const starsContainer = card.querySelector('.stars');
      const rating = parseInt(starsContainer?.dataset.rating || 0);
      const comment = card.querySelector('textarea').value.trim();
      const id_dichvu = btn.dataset.idDichvu;
      const id_bacsi = btn.dataset.idBacsi;
      const userId = localStorage.getItem('userId');

      if (rating === 0) {
        alert('⚠️ Vui lòng chọn số sao đánh giá!');
        return;
      }

      try {
        const res = await fetch('http://localhost:5000/api/danhgia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id_benhnhan: userId,
            id_bacsi,
            id_dichvu,
            so_sao: rating,
            nhan_xet: comment
          })
        });

        const data = await res.json();
        if (res.ok) {
          alert('✅ ' + data.message);
          window.location.reload();
        } else {
          alert('❌ ' + data.message);
        }
      } catch (err) {
        console.error('Lỗi gửi đánh giá:', err);
        alert('❌ Lỗi kết nối server!');
      }
    });
  });
}

// Xử lý xem chi tiết đánh giá
function setupDetailButtons() {
  document.querySelectorAll('.btn-detail').forEach(btn => {
    btn.addEventListener('click', () => {
      const review = JSON.parse(btn.dataset.review);
      const service = btn.dataset.service;
      const doctor = btn.dataset.doctor;
      const date = btn.dataset.date;

      alert(`
        📋 Chi tiết đánh giá
        
        Dịch vụ: ${service}
        Bác sĩ: ${doctor}
        Ngày khám: ${date}
        Đánh giá: ${review.so_sao} ⭐
        Nhận xét: ${review.nhan_xet || 'Không có'}
      `);
    });
  });
}
