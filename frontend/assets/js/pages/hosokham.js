// ============================================
// HOSOKHAM.JS - Danh sách hồ sơ khám
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
  // Chỉ load dữ liệu nếu đã đăng nhập
  if (isLoggedIn()) {
    await loadHoSoKham();
  } else {
    showLoginRequired();
  }
});

// Hiển thị thông báo yêu cầu đăng nhập
function showLoginRequired() {
  const tbody = document.getElementById('hoso-table-body');
  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding: 40px;">
          <div style="color: #666;">
            <p style="font-size: 1.1rem; margin-bottom: 15px;">Vui lòng đăng nhập để xem hồ sơ khám của bạn</p>
            <a href="../auth/dangnhap.html" class="btn primary" style="text-decoration: none;">Đăng nhập</a>
          </div>
        </td>
      </tr>
    `;
  }
}

// Tải danh sách hồ sơ khám
async function loadHoSoKham() {
  const tbody = document.getElementById('hoso-table-body');
  
  // Lấy ID bệnh nhân từ sessionStorage
  const idBenhNhan = sessionStorage.getItem('userId');
  
  if (!idBenhNhan) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:red;">Không tìm thấy thông tin bệnh nhân!</td></tr>';
    return;
  }
  
  console.log('🔍 Đang tải hồ sơ khám cho bệnh nhân ID:', idBenhNhan);
  
  try {
    const res = await fetch(`/api/hosokham/benhnhan/${idBenhNhan}`);
    
    if (!res.ok) {
      console.error('Lỗi API:', res.status);
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:red;">Lỗi tải dữ liệu từ server!</td></tr>';
      return;
    }
    
    const data = await res.json();
    console.log('Dữ liệu hồ sơ khám:', data);

    if (!data || !Array.isArray(data.data) || data.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Chưa có hồ sơ khám nào.</td></tr>';
      return;
    }

    // Render dữ liệu
    tbody.innerHTML = '';
    data.data.forEach((item, index) => {
      const ngayKham = item.hoso_ngaytao ? new Date(item.hoso_ngaytao).toLocaleDateString('vi-VN') : 'N/A';
      const trangThai = item.trang_thai || 'Đã khám';
      const statusClass = trangThai === 'Đã khám' ? 'completed' : 'normal';

      tbody.innerHTML += `
        <tr>
          <td>${index + 1}</td>
          <td>${ngayKham}</td>
          <td>${item.ten_dich_vu || 'N/A'}</td>
          <td>${item.bacsi_hoten || 'N/A'}</td>
          <td>${item.chan_doan || 'N/A'}</td>
          <td><span class="status ${statusClass}">${trangThai}</span></td>
          <td>
            <button class="btn-detail" data-id="${item.id_hoso}">
              Xem chi tiết
            </button>
          </td>
        </tr>
      `;
    });

    // Gắn sự kiện cho các nút "Xem chi tiết"
    attachDetailButtonEvents();
  } catch (err) {
    console.error('Lỗi tải hồ sơ:', err);
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:red;">Lỗi tải dữ liệu!</td></tr>';
  }
}

// Gắn sự kiện cho nút xem chi tiết
function attachDetailButtonEvents() {
  document.querySelectorAll('.btn-detail').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      await showDetailModal(id);
    };
  });
}

// Hiển thị modal chi tiết hồ sơ khám
async function showDetailModal(hosoId) {
  try {
    const res = await fetch(`/api/hosokham/${hosoId}`);
    if (!res.ok) {
      alert('❌ Không thể tải thông tin hồ sơ khám!');
      return;
    }
    
    const response = await res.json();
    const hoso = response.data;
    
    console.log('📋 Dữ liệu hồ sơ chi tiết:', hoso);
    console.log('📅 lichhen_ngay từ API:', hoso.lichhen_ngay, typeof hoso.lichhen_ngay);
    
    // Format ngày tạo hồ sơ
    let ngayTao = 'N/A';
    if (hoso.hoso_ngaytao) {
      const ngayTaoDate = new Date(hoso.hoso_ngaytao);
      ngayTao = ngayTaoDate.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    }
    
    // Format ngày khám - Backend đã format thành YYYY-MM-DD
    let ngayKham = 'N/A';
    if (hoso.lichhen_ngay) {
      // Backend đã trả về string YYYY-MM-DD
      const parts = hoso.lichhen_ngay.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);
      const day = parseInt(parts[2]);
      
      console.log('📅 Parsed date:', { year, month, day });
      
      // Format ngày bằng tiếng Việt
      const monthNames = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6', 
                          'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12'];
      
      ngayKham = `${day} ${monthNames[month - 1]}, ${year}`;
      console.log('✅ Ngày khám hiển thị:', ngayKham);
    }
    
    // Format giờ khám
    const gioKham = hoso.lichhen_gio ? hoso.lichhen_gio.substring(0, 5) : 'N/A';
    
    const modalHTML = `
      <div class="modal-overlay" id="hosoDetailModal">
        <div class="modal-content modal-hoso-detail">
          <div class="modal-header">
            <h3>Chi Tiết Hồ Sơ Khám</h3>
            <button class="modal-close" onclick="closeHosoDetailModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="hoso-section">
              <h4>Thông tin bệnh nhân</h4>
              <div class="detail-row">
                <span class="detail-label">Họ và tên:</span>
                <span class="detail-value">${hoso.benhnhan_hoten || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Số điện thoại:</span>
                <span class="detail-value">${hoso.benhnhan_sdt || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Email:</span>
                <span class="detail-value">${hoso.benhnhan_email || 'N/A'}</span>
              </div>
            </div>
            
            <div class="hoso-section">
              <h4>Thông tin lịch khám</h4>
              <div class="detail-row">
                <span class="detail-label">Dịch vụ:</span>
                <span class="detail-value">${hoso.ten_dich_vu || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Ngày khám:</span>
                <span class="detail-value">${ngayKham}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Giờ khám:</span>
                <span class="detail-value">${gioKham}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Bác sĩ điều trị:</span>
                <span class="detail-value">${hoso.bacsi_hoten || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Chuyên khoa:</span>
                <span class="detail-value">${hoso.bacsi_chuyenkhoa || 'N/A'}</span>
              </div>
            </div>
            
            <div class="hoso-section">
              <h4>Kết quả khám bệnh</h4>
              <div class="detail-row">
                <span class="detail-label">Ngày tạo hồ sơ:</span>
                <span class="detail-value">${ngayTao}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Chẩn đoán:</span>
                <span class="detail-value">${hoso.chan_doan || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Phương pháp điều trị:</span>
                <span class="detail-value">${hoso.dieu_tri || 'N/A'}</span>
              </div>
              ${hoso.hoso_ghi_chu ? `
              <div class="detail-row">
                <span class="detail-label">Ghi chú:</span>
                <span class="detail-value">${hoso.hoso_ghi_chu}</span>
              </div>
              ` : ''}
            </div>
            
            <div class="detail-info">
              <p><strong>Lưu ý:</strong> Hãy tuân thủ hướng dẫn điều trị của bác sĩ để đạt hiệu quả tốt nhất.</p>
              <p>Nếu có bất kỳ thắc mắc nào, vui lòng liên hệ phòng khám để được tư vấn thêm.</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" onclick="closeHosoDetailModal()">Đóng</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
  } catch (error) {
    console.error('Lỗi tải chi tiết hồ sơ:', error);
    alert('❌ Lỗi kết nối server!');
  }
}

// Đóng modal chi tiết hồ sơ
window.closeHosoDetailModal = function() {
  const modal = document.getElementById('hosoDetailModal');
  if (modal) modal.remove();
}
