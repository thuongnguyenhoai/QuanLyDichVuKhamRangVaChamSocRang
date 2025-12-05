// ============================================
// LICHHEN.JS - Quản lý lịch hẹn
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  initPageAuth();
  fetchLichHen();
});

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
  const userId = localStorage.getItem('userId');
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
      actionBtns = '<span class="text-muted">Không thể thao tác</span>';
    } else if (status === 'Đã khám') {
      actionBtns = '<span class="text-muted">Đã hoàn thành</span>';
    } else if (status === 'Đã hủy') {
      actionBtns = '<span class="text-muted">Đã hủy</span>';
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
      localStorage.setItem('editLichHenId', id);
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
            method: 'DELETE' 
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
}
