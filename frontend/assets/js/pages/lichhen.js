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
    
    if (item.trang_thai === 'chờ xác nhận') {
      statusClass = 'pending';
      actionBtns = `<button class="btn-edit" data-id="${item.id}">Sửa</button> <button class="btn-cancel" data-id="${item.id}">Hủy</button>`;
    } else if (item.trang_thai === 'đã xác nhận') {
      statusClass = 'confirmed';
      actionBtns = '<button class="btn-disabled" disabled>Đã xác nhận</button>';
    } else if (item.trang_thai === 'đã khám') {
      statusClass = 'done';
      actionBtns = '<button class="btn-disabled" disabled>Đã khám</button>';
    } else if (item.trang_thai === 'đã hủy') {
      statusClass = 'canceled';
      actionBtns = '<button class="btn-disabled" disabled>Đã hủy</button>';
    }
    
    tbody.innerHTML += `
      <tr>
        <td>${idx + 1}</td>
        <td>${item.ten_dich_vu}</td>
        <td>${item.ten_bacsi}</td>
        <td>${formatDate(item.ngay)}</td>
        <td>${formatTime(item.gio)}</td>
        <td><span class="status ${statusClass}">${item.trang_thai.charAt(0).toUpperCase() + item.trang_thai.slice(1)}</span></td>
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
  document.querySelectorAll('.btn-cancel').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-id');
      if (confirm('Bạn chắc chắn muốn hủy lịch hẹn này? Lịch hẹn sẽ bị xóa hoàn toàn!')) {
        try {
          const res = await fetch(`http://localhost:5000/api/lichhen/huy/${id}`, { 
            method: 'DELETE' 
          });
          const data = await res.json();
          
          if (res.ok) {
            alert('✅ ' + data.message);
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
