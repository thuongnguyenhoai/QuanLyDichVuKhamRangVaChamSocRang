// ============================================
// LICHHEN.JS - Quản lý lịch hẹn
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
  // Chỉ load dữ liệu nếu đã đăng nhập
  if (isLoggedIn()) {
    fetchLichHen();
  } else {
    showLoginRequired();
  }
});

// Hiển thị thông báo yêu cầu đăng nhập
function showLoginRequired() {
  const tbody = document.querySelector('.appointments-table tbody');
  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding: 40px;">
          <div style="color: #666;">
            <p style="font-size: 1.1rem; margin-bottom: 15px;">Vui lòng đăng nhập để xem lịch hẹn của bạn</p>
            <a href="../auth/dangnhap.html" class="btn primary" style="text-decoration: none;">Đăng nhập</a>
          </div>
        </td>
      </tr>
    `;
  }
}

// Format ngày
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('vi-VN');
}

// Format giờ
function formatTime(timeStr) {
  return timeStr ? timeStr.slice(0, 5) : '';
}

// Lấy danh sách lịch hẹn
async function fetchLichHen() {
  const userId = sessionStorage.getItem('userId');
  if (!userId) return;
  
  try {
    const res = await fetch(`http://localhost:5000/api/lichhen/benhnhan/${userId}`);
    const data = await res.json();
    renderLichHen(data);
  } catch (err) {
    console.error('Lỗi tải lịch hẹn:', err);
    alert('❌ Không thể tải danh sách lịch hẹn!');
  }
}

// Render danh sách lịch hẹn
function renderLichHen(list) {
  const tbody = document.querySelector('.appointments-table tbody');
  tbody.innerHTML = '';
  
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="7">Không có lịch hẹn nào.</td></tr>';
    return;
  }
  
  list.forEach((item, idx) => {
    let statusClass = '';
    let actionBtns = '';
    
    // Xác định class CSS cho trạng thái
    const statusKey = item.trang_thai.toLowerCase().replace(/\s+/g, '-');
    statusClass = `status-badge status-${statusKey}`;
    
    // Xác định nút thao tác theo trạng thái (database dùng chữ hoa đầu)
    const status = item.trang_thai.trim();
    
    if (status === 'Chờ xác nhận') {
      actionBtns = `
        <button class="btn-edit" data-id="${item.id}" title="Sửa lịch hẹn"> Sửa</button>
        <button class="btn-delete" data-id="${item.id}" title="Hủy lịch hẹn"> Hủy</button>
      `;
    } else if (status === 'Đã xác nhận') {
      actionBtns = `
        <button class="btn-detail" data-id="${item.id}" title="Xem chi tiết">Chi tiết</button>
      `;
    } else if (status === 'Đã khám') {
      actionBtns = `
        <button class="btn-view-record" data-id="${item.id}" title="Xem hồ sơ khám">Xem hồ sơ</button>
      `;
    } else if (status === 'Đã hủy') {
      actionBtns = `
        <button class="btn-remove" data-id="${item.id}" title="Xóa khỏi danh sách">Xóa</button>
      `;
    } else {
      // Debug: hiển thị trạng thái thực tế nếu không khớp
      actionBtns = `<span class="text-muted">${item.trang_thai}</span>`;
    }
    
    // Capitalize first letter
    const displayStatus = item.trang_thai.charAt(0).toUpperCase() + item.trang_thai.slice(1);
    
    tbody.innerHTML += `
      <tr>
        <td>${idx + 1}</td>
        <td>${item.ten_dich_vu}</td>
        <td>${item.ten_bacsi}</td>
        <td>${formatDate(item.ngay)}</td>
        <td>${formatTime(item.gio)}</td>
        <td><span class="${statusClass}">${displayStatus}</span></td>
        <td>${actionBtns}</td>
      </tr>
    `;
  });
  
  addActionListeners();
}

// Gắn sự kiện cho các nút
function addActionListeners() {
  // Nút sửa
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-id');
      sessionStorage.setItem('editLichHenId', id);
      window.location.href = 'datlich.html';
    };
  });
  
  // Nút hủy
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      if (confirm('⚠️ Bạn chắc chắn muốn HỦY lịch hẹn này?\n\nLịch hẹn sẽ chuyển sang trạng thái Đã hủy!')) {
        try {
          const res = await fetch(`http://localhost:5000/api/lichhen/huy/${id}`, { 
            method: 'PUT' 
          });
          const data = await res.json();
          
          if (res.ok) {
            alert('✅ Đã hủy lịch hẹn thành công!');
            fetchLichHen();
          } else {
            alert('❌ ' + data.message);
          }
        } catch (error) {
          alert('❌ Lỗi kết nối server!');
          console.error(error);
        }
      }
    };
  });
  
  // Nút xem chi tiết (Đã xác nhận)
  document.querySelectorAll('.btn-detail').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      await showDetailModal(id);
    };
  });
  
  // Nút xem hồ sơ khám (Đã khám)
  document.querySelectorAll('.btn-view-record').forEach(btn => {
    btn.onclick = () => {
      window.location.href = 'hosokham.html';
    };
  });
  
  // Nút xóa lịch hẹn đã hủy
  document.querySelectorAll('.btn-remove').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      if (confirm('Bạn có chắc chắn muốn xóa lịch hẹn này khỏi danh sách?\n\nHành động này không thể hoàn tác!')) {
        try {
          const res = await fetch(`http://localhost:5000/api/lichhen/xoa/${id}`, { 
            method: 'DELETE' 
          });
          const data = await res.json();
          
          if (res.ok) {
            alert('✅ Đã xóa lịch hẹn thành công!');
            fetchLichHen();
          } else {
            alert('❌ ' + data.message);
          }
        } catch (error) {
          alert('❌ Lỗi kết nối server!');
          console.error(error);
        }
      }
    };
  });
}

// Hiển thị modal chi tiết lịch hẹn
async function showDetailModal(lichHenId) {
  try {
    const res = await fetch(`http://localhost:5000/api/lichhen/${lichHenId}`);
    if (!res.ok) {
      alert('❌ Không thể tải thông tin lịch hẹn!');
      return;
    }
    
    const lichHen = await res.json();
    
    // Format ngày
    const [year, month, day] = lichHen.ngay.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const ngayFormatted = date.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    // Format giờ
    const gioFormatted = lichHen.gio.substring(0, 5);
    
    const modalHTML = `
      <div class="modal-overlay" id="detailModal">
        <div class="modal-content modal-detail">
          <div class="modal-header">
            <h3>Chi Tiết Lịch Hẹn</h3>
            <button class="modal-close" onclick="closeDetailModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="detail-row">
              <span class="detail-label">Dịch vụ:</span>
              <span class="detail-value">${lichHen.ten_dichvu}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Bác sĩ:</span>
              <span class="detail-value">${lichHen.ten_bacsi}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Ngày khám:</span>
              <span class="detail-value">${ngayFormatted}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Giờ khám:</span>
              <span class="detail-value">${gioFormatted}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Trạng thái:</span>
              <span class="status-badge status-đã-xác-nhận">Đã xác nhận</span>
            </div>
            ${lichHen.ghi_chu ? `
            <div class="detail-row">
              <span class="detail-label">Ghi chú:</span>
              <span class="detail-value">${lichHen.ghi_chu}</span>
            </div>
            ` : ''}
            <div class="detail-info">
              <p><strong>Lưu ý:</strong> Vui lòng đến trước giờ hẹn 10-15 phút để làm thủ tục.</p>
              <p>Nếu cần thay đổi lịch hẹn, vui lòng liên hệ phòng khám.</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" onclick="closeDetailModal()">Đóng</button>
          </div>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
  } catch (error) {
    console.error('Lỗi tải chi tiết:', error);
    alert('❌ Lỗi kết nối server!');
  }
}

// Đóng modal chi tiết
window.closeDetailModal = function() {
  const modal = document.getElementById('detailModal');
  if (modal) modal.remove();
}
