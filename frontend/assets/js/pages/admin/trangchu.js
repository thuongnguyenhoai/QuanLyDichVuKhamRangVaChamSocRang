// ================= TRANG CHỦ ADMIN =================
document.addEventListener('DOMContentLoaded', () => {
  // Kiểm tra đăng nhập
  const userId = sessionStorage.getItem('userId');
  const role = sessionStorage.getItem('role');
  
  if (!userId || role !== 'admin') {
    alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
    window.location.href = '../auth/dangnhap.html';
    return;
  }

  // Load thống kê
  loadStatistics();
  
  // Menu toggle cho mobile
  setupMenuToggle();
  
  // Logout
  document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load thống kê
async function loadStatistics() {
  try {
    // Đếm bệnh nhân
    const patientsRes = await fetch('http://localhost:5000/api/benhnhan');
    if (patientsRes.ok) {
      const patients = await patientsRes.json();
      document.getElementById('totalPatients').textContent = patients.data?.length || 0;
    }
    
    // Đếm bác sĩ
    const doctorsRes = await fetch('http://localhost:5000/api/bacsi');
    if (doctorsRes.ok) {
      const doctors = await doctorsRes.json();
      document.getElementById('totalDoctors').textContent = doctors.data?.length || 0;
    }
    
    // Đếm lịch hẹn (tạm thời để 0, cần API riêng)
    document.getElementById('totalAppointments').textContent = '0';
    
    // Đếm dịch vụ
    const servicesRes = await fetch('http://localhost:5000/api/dichvu');
    if (servicesRes.ok) {
      const services = await servicesRes.json();
      document.getElementById('totalServices').textContent = services.data?.length || 0;
    }
  } catch (err) {
    console.error('Lỗi tải thống kê:', err);
  }
}

// Setup menu toggle cho mobile
function setupMenuToggle() {
  const menuToggle = document.getElementById('menuToggle');
  const sidebar = document.querySelector('.sidebar');
  
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('show');
    });
    
    // Đóng sidebar khi click ra ngoài trên mobile
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 1024) {
        if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
          sidebar.classList.remove('show');
        }
      }
    });
  }
}

// Đăng xuất
function logout(e) {
  e.preventDefault();
  if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
    sessionStorage.clear();
    window.location.href = '../auth/dangnhap.html';
  }
}
