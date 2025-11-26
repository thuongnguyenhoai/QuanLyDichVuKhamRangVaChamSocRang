// ============================================
// HOSOKHAM.JS - Danh sách hồ sơ khám
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  initPageAuth();
  await loadHoSoKham();
});

// Tải danh sách hồ sơ khám
async function loadHoSoKham() {
  const tbody = document.getElementById('hoso-table-body');
  
  try {
    const res = await fetch('/api/hosokham');
    const data = await res.json();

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
            <button class="btn-detail" onclick="window.location.href='hosokham-chitiet.html?id=${item.id_hoso}'">
              Xem chi tiết
            </button>
          </td>
        </tr>
      `;
    });
  } catch (err) {
    console.error('Lỗi tải hồ sơ:', err);
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:red;">Lỗi tải dữ liệu!</td></tr>';
  }
}
