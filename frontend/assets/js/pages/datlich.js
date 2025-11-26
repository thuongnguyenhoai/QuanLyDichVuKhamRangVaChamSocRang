// ============================================
// DATLICH.JS - Xử lý toàn bộ logic đặt lịch
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  initPageAuth();
  await loadFormData();
  setupFormHandlers();
});

// Load dữ liệu nếu đang sửa lịch
async function loadFormData() {
  const selectedService = localStorage.getItem('selectedService');
  const editLichHenId = localStorage.getItem('editLichHenId');
  const serviceSelect = document.getElementById('service');
  const doctorSelect = document.getElementById('doctor');
  const dateInput = document.getElementById('date');
  const timeSelect = document.getElementById('time');
  const noteInput = document.getElementById('note');

  // Nếu có dịch vụ được chọn từ trang dịch vụ
  if (selectedService) {
    for (let opt of serviceSelect.options) {
      if (opt.textContent.trim() === selectedService) {
        opt.selected = true;
        break;
      }
    }
    localStorage.removeItem('selectedService');
  }

  // Nếu là sửa lịch hẹn thì load dữ liệu cũ
  if (editLichHenId) {
    try {
      const userId = localStorage.getItem('userId');
      const res = await fetch(`http://localhost:5000/api/lichhen/benhnhan/${userId}`);
      const data = await res.json();
      const lich = data.find(l => l.id == editLichHenId);
      
      if (lich) {
        // Gán lại giá trị cho form
        for (let opt of serviceSelect.options) {
          if (opt.textContent.trim() === lich.ten_dich_vu) {
            opt.selected = true;
            break;
          }
        }
        for (let opt of doctorSelect.options) {
          if (opt.textContent.trim() === 'Bác sĩ ' + lich.ten_bacsi) {
            opt.selected = true;
            break;
          }
        }
        dateInput.value = lich.ngay;
        timeSelect.value = lich.gio ? lich.gio.slice(0, 5) : '';
        noteInput.value = lich.ghi_chu || '';
      }
    } catch (err) {
      alert('❌ Không thể tải dữ liệu lịch hẹn để sửa!');
      console.error(err);
    }
  }
}

// Xử lý submit form
function setupFormHandlers() {
  const form = document.querySelector('.booking-form');
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Validate
    if (!validateForm()) return;
    
    // Lấy dữ liệu form
    const formData = getFormData();
    
    // Gửi API
    const editId = localStorage.getItem('editLichHenId');
    const success = editId 
      ? await updateAppointment(editId, formData)
      : await createAppointment(formData);
    
    if (success) {
      alert('✅ Thành công!');
      localStorage.removeItem('editLichHenId');
      window.location.href = 'lichhen.html';
    }
  });
}

// Validate form
function validateForm() {
  const service = document.getElementById('service').value;
  const doctor = document.getElementById('doctor').value;
  const date = document.getElementById('date').value;
  const time = document.getElementById('time').value;
  
  if (!service || !doctor || !date || !time) {
    alert('⚠️ Vui lòng điền đầy đủ thông tin!');
    return false;
  }
  
  // Kiểm tra ngày không được trong quá khứ
  const selectedDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (selectedDate < today) {
    alert('⚠️ Ngày khám phải từ hôm nay trở đi!');
    return false;
  }
  
  return true;
}

// Lấy dữ liệu từ form
function getFormData() {
  const serviceMap = {
    'Khám tổng quát răng miệng': 1,
    'Tẩy trắng răng': 2,
    'Tẩy trắng răng thẩm mỹ': 2,
    'Trám răng thẩm mỹ': 3,
    'Niềng răng - Chỉnh nha': 4,
    'Nhổ răng khôn': 5
  };
  
  const doctorMap = {
    'Bác sĩ Nguyễn Văn A': 1,
    'Bác sĩ Trần Thị B': 2,
    'Bác sĩ Lê Văn C': 3
  };
  
  return {
    id_benhnhan: localStorage.getItem('userId'),
    id_dichvu: serviceMap[document.getElementById('service').value],
    id_bacsi: doctorMap[document.getElementById('doctor').value],
    ngay: document.getElementById('date').value,
    gio: document.getElementById('time').value,
    ghi_chu: document.getElementById('note').value.trim()
  };
}

// Tạo lịch hẹn mới
async function createAppointment(data) {
  try {
    const res = await fetch('http://localhost:5000/api/lichhen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (!res.ok) {
      const err = await res.json();
      alert('❌ ' + err.message);
      return false;
    }
    
    return true;
  } catch (err) {
    alert('❌ Lỗi kết nối server!');
    console.error(err);
    return false;
  }
}

// Cập nhật lịch hẹn
async function updateAppointment(id, data) {
  try {
    const res = await fetch(`http://localhost:5000/api/lichhen/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (!res.ok) {
      const err = await res.json();
      alert('❌ ' + err.message);
      return false;
    }
    
    return true;
  } catch (err) {
    alert('❌ Lỗi kết nối server!');
    console.error(err);
    return false;
  }
}
