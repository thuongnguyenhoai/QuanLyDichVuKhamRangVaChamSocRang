// ============================================
// TRANGCHU.JS - Trang chủ bệnh nhân
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
  // Load danh sách bác sĩ
  loadDoctors();
});

// Load danh sách bác sĩ
async function loadDoctors() {
  const doctorsGrid = document.getElementById('doctors-grid');
  
  try {
    const response = await fetch('http://localhost:5000/api/bacsi');
    const data = await response.json();
    
    if (data.success && data.data.length > 0) {
      doctorsGrid.innerHTML = '';
      data.data.forEach(doctor => {
        const doctorCard = createDoctorCard(doctor);
        doctorsGrid.appendChild(doctorCard);
      });
    } else {
      doctorsGrid.innerHTML = '<p class="loading">Chưa có thông tin bác sĩ.</p>';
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
      <button class="btn-book-doctor" onclick="alert('Chức năng đang phát triển')">
        📅 Đặt lịch khám
      </button>
    </div>
  `;
  
  return card;
}
