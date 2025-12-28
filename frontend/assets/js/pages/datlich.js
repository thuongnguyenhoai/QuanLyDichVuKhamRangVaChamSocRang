// ============================================
// DATLICH.JS - Xử lý form đặt lịch với API mới
// ============================================

import { API_URL } from "../config.js";

// Lưu trữ dữ liệu cho việc đặt lịch
let selectedShiftId = null;
let workSchedulesByDate = {}; // Map ngày -> id_lichlamviec
let editMode = false; // Chế độ sửa
let editLichHenId = null; // ID lịch hẹn đang sửa

document.addEventListener('DOMContentLoaded', async () => {
  // Khởi tạo giao diện (cho phép khách xem)
  initPublicPage();
  
  // Kiểm tra xem có đang sửa không
  editLichHenId = sessionStorage.getItem('editLichHenId');
  if (editLichHenId) {
    editMode = true;
    sessionStorage.removeItem('editLichHenId'); // Xóa sau khi lấy
  }
  
  await loadServices();
  
  // Nếu đang sửa, load dữ liệu cũ
  if (editMode) {
    await loadEditData(editLichHenId);
  } else {
    // Nếu không phải chế độ sửa, kiểm tra có dữ liệu từ trang chi tiết dịch vụ không
    await autoFillFromServiceDetail();
  }
  
  setupFormHandlers();
});

// Tự động điền thông tin từ trang chi tiết dịch vụ
async function autoFillFromServiceDetail() {
  const selectedServiceId = sessionStorage.getItem('selectedServiceId');
  const selectedDoctorId = sessionStorage.getItem('selectedDoctorId');
  
  if (selectedServiceId) {
    // Tự động chọn dịch vụ
    document.getElementById("service").value = selectedServiceId;
    
    // Load danh sách bác sĩ cho dịch vụ này
    await loadDoctorsByService(selectedServiceId);
    
    // CHỈ tự động chọn bác sĩ nếu có selectedDoctorId (từ nút đặt lịch của bác sĩ)
    if (selectedDoctorId) {
      document.getElementById("doctor").value = selectedDoctorId;
      
      // Load ngày làm việc của bác sĩ
      await loadWorkingDates(selectedDoctorId);
    }
    
    // Xóa dữ liệu đã dùng
    sessionStorage.removeItem('selectedService');
    sessionStorage.removeItem('selectedServiceId');
    sessionStorage.removeItem('selectedDoctorId');
    sessionStorage.removeItem('selectedDoctorName');
  }
}

// Load dữ liệu lịch hẹn cũ khi sửa
async function loadEditData(lichHenId) {
  try {
    const response = await fetch(`${API_URL}/lichhen/${lichHenId}`);
    if (!response.ok) {
      alert("❌ Không tìm thấy lịch hẹn!");
      window.location.href = "lichhen.html";
      return;
    }
    
    const lichHen = await response.json();
    
    // Hiển thị tiêu đề chế độ sửa
    const formTitle = document.querySelector('h2');
    if (formTitle) {
      formTitle.textContent = '📝 Sửa Lịch Hẹn';
    }
    
    // Đổi text nút submit
    const submitBtn = document.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.textContent = '💾 Cập Nhật';
    }
    
    // Set giá trị các field
    document.getElementById("service").value = lichHen.id_dichvu;
    
    // Load danh sách bác sĩ theo dịch vụ
    await loadDoctorsByService(lichHen.id_dichvu);
    document.getElementById("doctor").value = lichHen.id_bacsi;
    
    // Load danh sách ngày theo bác sĩ
    await loadWorkingDates(lichHen.id_bacsi);
    
    // Format ngày đúng (tránh lệch timezone)
    let formattedDate = lichHen.ngay;
    if (formattedDate.includes('T')) {
      formattedDate = formattedDate.split('T')[0];
    }
    
    // Thêm ngày cũ vào dropdown nếu không có trong danh sách
    const dateSelect = document.getElementById("date");
    const dateExists = Array.from(dateSelect.options).some(opt => opt.value === formattedDate);
    if (!dateExists) {
      const option = document.createElement("option");
      // Parse ngày theo local time (không dùng UTC)
      const [year, month, day] = formattedDate.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      option.value = formattedDate;
      option.textContent = date.toLocaleDateString("vi-VN", {
        weekday: "long",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }) + " (Ngày đã đặt)";
      dateSelect.appendChild(option);
      dateSelect.disabled = false;
    }
    
    document.getElementById("date").value = formattedDate;
    
    // Load giờ khám với giờ cũ
    await loadTimeSlots(lichHen.id_bacsi, formattedDate, lichHen.gio, lichHen.id_lichlamviec);
    document.getElementById("time").value = lichHen.gio;
    
    // Set ghi chú
    if (lichHen.ghi_chu) {
      document.getElementById("note").value = lichHen.ghi_chu;
    }
    
    // Lưu id_lichlamviec
    selectedShiftId = lichHen.id_lichlamviec;
    
  } catch (error) {
    console.error("Lỗi khi load dữ liệu sửa:", error);
    alert("❌ Không thể tải dữ liệu lịch hẹn!");
    window.location.href = "lichhen.html";
  }
}

// Load danh sách dịch vụ
async function loadServices() {
  try {
    const response = await fetch(`${API_URL}/dichvu`);
    const result = await response.json();

    if (result.success) {
      const serviceSelect = document.getElementById("service");
      serviceSelect.innerHTML = '<option value="">-- Chọn dịch vụ --</option>';

      result.data.forEach((service) => {
        const option = document.createElement("option");
        option.value = service.id;
        option.textContent = `${service.ten_dich_vu} - ${parseInt(service.gia).toLocaleString()}đ`;
        serviceSelect.appendChild(option);
      });
    }
  } catch (error) {
    console.error("Lỗi khi tải dịch vụ:", error);
    alert("Không thể tải danh sách dịch vụ!");
  }
}

// Load bác sĩ theo dịch vụ đã chọn
async function loadDoctorsByService(serviceId) {
  const doctorSelect = document.getElementById("doctor");
  doctorSelect.innerHTML = '<option value="">-- Chọn bác sĩ --</option>';
  doctorSelect.disabled = true;
  
  // Reset các trường phụ thuộc
  document.getElementById("date").innerHTML = '<option value="">-- Chọn ngày --</option>';
  document.getElementById("date").disabled = true;
  document.getElementById("time").innerHTML = '<option value="">-- Chọn giờ --</option>';
  document.getElementById("time").disabled = true;
  
  try {
    const response = await fetch(`${API_URL}/dichvu/${serviceId}/bacsi`);
    const result = await response.json();

    if (result.success && result.data.length > 0) {
      result.data.forEach((doctor) => {
        const option = document.createElement("option");
        option.value = doctor.id;
        option.textContent = `${doctor.ho_ten} - ${doctor.chuyen_khoa}`;
        doctorSelect.appendChild(option);
      });
      
      doctorSelect.disabled = false;
    } else {
      alert("Không có bác sĩ nào phụ trách dịch vụ này!");
    }
  } catch (error) {
    console.error("Lỗi khi tải bác sĩ:", error);
    alert("Không thể tải danh sách bác sĩ!");
  }
}

// Load ngày làm việc của bác sĩ (chỉ từ hôm nay trở đi)
async function loadWorkingDates(doctorId) {
  const dateSelect = document.getElementById("date");
  dateSelect.innerHTML = '<option value="">-- Chọn ngày --</option>';
  dateSelect.disabled = true;
  
  // Reset trường giờ
  document.getElementById("time").innerHTML = '<option value="">-- Chọn giờ --</option>';
  document.getElementById("time").disabled = true;
  
  // Reset workSchedulesByDate
  workSchedulesByDate = {};
  
  try {
    const response = await fetch(`${API_URL}/lich-lam-viec/bacsi/${doctorId}`);
    const result = await response.json();

    if (result.success && result.data.length > 0) {
      // Lấy ngày hôm nay (chỉ lấy phần ngày, không có giờ)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStr = today.toISOString().split('T')[0];
      
      // Tính ngày kết thúc (7 ngày sau hôm nay)
      const endDate = new Date(today);
      endDate.setDate(today.getDate() + 7);
      const endDateStr = endDate.toISOString().split('T')[0];
      
      // Nhóm lịch làm việc theo ngày và lọc chỉ trong 7 ngày tới
      const dateMap = {};
      result.data.forEach((schedule) => {
        const dateKey = schedule.ngay;
        // Chỉ lấy ngày từ hôm nay đến 7 ngày sau
        if (dateKey >= todayStr && dateKey <= endDateStr) {
          if (!dateMap[dateKey]) {
            dateMap[dateKey] = [];
          }
          dateMap[dateKey].push(schedule);
        }
      });

      // Kiểm tra nếu không có ngày nào khả dụng
      if (Object.keys(dateMap).length === 0) {
        dateSelect.innerHTML = '<option value="">-- Bác sĩ chưa có lịch --</option>';
        return;
      }

      // Thêm các ngày vào select và lưu id_lichlamviec
      Object.keys(dateMap).sort().forEach((dateKey) => {
        const option = document.createElement("option");
        
        // Parse ngày theo local time để tránh lệch timezone
        const [year, month, day] = dateKey.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        
        option.value = dateKey;
        option.textContent = date.toLocaleDateString("vi-VN", {
          weekday: "long",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });
        dateSelect.appendChild(option);
        
        // Lưu id_lichlamviec cho ngày này (lấy ca đầu tiên)
        workSchedulesByDate[dateKey] = dateMap[dateKey];
      });
      
      dateSelect.disabled = false;
    } else {
      dateSelect.innerHTML = '<option value="">-- Bác sĩ chưa có lịch làm việc --</option>';
    }
  } catch (error) {
    console.error("Lỗi khi tải ngày làm việc:", error);
    alert("Không thể tải danh sách ngày!");
  }
}

// Load slots giờ trống theo ngày và bác sĩ
async function loadTimeSlots(doctorId, selectedDate, currentTime = null, currentShiftId = null) {
  const timeSelect = document.getElementById("time");
  timeSelect.innerHTML = '<option value="">-- Chọn giờ --</option>';
  timeSelect.disabled = true;
  
  // Lấy tất cả ca làm việc trong ngày đã chọn
  const schedules = workSchedulesByDate[selectedDate];
  if (!schedules || schedules.length === 0) {
    // Nếu đang edit và có thông tin cũ, vẫn cho phép giữ nguyên
    if (currentTime && currentShiftId) {
      const option = document.createElement("option");
      option.value = currentTime;
      option.textContent = currentTime.substring(0, 5) + " (Giờ đã đặt)";
      option.dataset.shiftId = currentShiftId;
      timeSelect.appendChild(option);
      timeSelect.disabled = false;
      selectedShiftId = currentShiftId;
      return;
    }
    alert("Không có lịch làm việc cho ngày này!");
    return;
  }
  
  try {
    // Lấy slots cho tất cả các ca trong ngày
    const allSlots = [];
    
    for (const schedule of schedules) {
      const response = await fetch(
        `${API_URL}/lichhen/slots-trong?id_bacsi=${doctorId}&ngay=${selectedDate}&id_lichlamviec=${schedule.id}`
      );
      const result = await response.json();
      
      if (result.success && result.data.length > 0) {
        result.data.forEach(slot => {
          allSlots.push({
            ...slot,
            id_lichlamviec: schedule.id
          });
        });
      }
    }
    
    // Sắp xếp theo thời gian
    allSlots.sort((a, b) => a.gio.localeCompare(b.gio));
    
    // Nếu đang edit, thêm giờ hiện tại vào đầu danh sách
    if (currentTime && currentShiftId) {
      const option = document.createElement("option");
      option.value = currentTime;
      option.textContent = currentTime.substring(0, 5) + " (Giờ hiện tại)";
      option.dataset.shiftId = currentShiftId;
      timeSelect.appendChild(option);
    }
    
    // Thêm các slot còn trống vào select
    allSlots.forEach((slot) => {
      if (slot.available) {
        const option = document.createElement("option");
        option.value = slot.gio;
        option.textContent = slot.hien_thi;
        option.dataset.shiftId = slot.id_lichlamviec;
        timeSelect.appendChild(option);
      }
    });
    
    if (timeSelect.options.length > 1) {
      timeSelect.disabled = false;
    } else {
      alert("Không có slot trống cho ngày này!");
    }
  } catch (error) {
    console.error("Lỗi khi tải slots:", error);
    alert("Không thể tải danh sách giờ!");
  }
}

// Setup event handlers
function setupFormHandlers() {
  const form = document.querySelector('.booking-form');
  
  // Khi chọn dịch vụ
  document.getElementById("service").addEventListener("change", (e) => {
    const serviceId = e.target.value;
    if (serviceId) {
      loadDoctorsByService(serviceId);
    }
  });
  
  // Khi chọn bác sĩ
  document.getElementById("doctor").addEventListener("change", (e) => {
    const doctorId = e.target.value;
    if (doctorId) {
      loadWorkingDates(doctorId);
    }
  });
  
  // Khi chọn ngày
  document.getElementById("date").addEventListener("change", (e) => {
    const date = e.target.value;
    const doctorId = document.getElementById("doctor").value;
    if (date && doctorId) {
      loadTimeSlots(doctorId, date);
    }
  });
  
  // Khi chọn giờ, lưu id_lichlamviec
  document.getElementById("time").addEventListener("change", (e) => {
    const selectedOption = e.target.options[e.target.selectedIndex];
    if (selectedOption && selectedOption.dataset.shiftId) {
      selectedShiftId = selectedOption.dataset.shiftId;
    }
  });
  
  // Submit form
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await submitBooking();
  });
  
  // Nút hủy bỏ
  const cancelBtn = document.getElementById('cancelBtn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      if (editMode) {
        // Nếu đang sửa, hỏi xác nhận trước khi quay lại
        if (confirm('⚠️ Bạn có chắc muốn hủy bỏ việc sửa lịch hẹn?\n\nCác thay đổi sẽ không được lưu!')) {
          window.location.href = 'lichhen.html';
        }
      } else {
        // Nếu đang đặt lịch mới, reset form
        form.reset();
        // Reset các select về trạng thái ban đầu
        document.getElementById("doctor").disabled = true;
        document.getElementById("date").disabled = true;
        document.getElementById("time").disabled = true;
        selectedShiftId = null;
      }
    });
  }
}

// Submit booking
async function submitBooking() {
  // Kiểm tra đăng nhập trước khi đặt lịch
  if (!requireLogin()) {
    return;
  }
  
  const userId = sessionStorage.getItem("userId");
  const serviceId = document.getElementById("service").value;
  const doctorId = document.getElementById("doctor").value;
  const date = document.getElementById("date").value;
  const time = document.getElementById("time").value;
  const note = document.getElementById("note").value.trim();
  
  // Validation
  if (!serviceId || !doctorId || !date || !time) {
    alert("⚠️ Vui lòng điền đầy đủ thông tin!");
    return;
  }
  
  if (!selectedShiftId) {
    alert("⚠️ Không tìm thấy ca làm việc. Vui lòng chọn lại giờ khám!");
    return;
  }
  
  // Đảm bảo ngày ở định dạng YYYY-MM-DD (không bị lệch timezone)
  const formattedDate = date.includes('T') ? date.split('T')[0] : date;
  
  const bookingData = {
    id_benhnhan: parseInt(userId),
    id_bacsi: parseInt(doctorId),
    id_dichvu: parseInt(serviceId),
    id_lichlamviec: parseInt(selectedShiftId),
    ngay: formattedDate,
    gio: time,
    ghi_chu: note,
  };
  
  try {
    let response, result;
    
    if (editMode && editLichHenId) {
      // Chế độ sửa - gọi API PUT
      response = await fetch(`${API_URL}/lichhen/${editLichHenId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      });
      result = await response.json();
      
      if (response.ok) {
        alert("✅ Cập nhật lịch hẹn thành công!");
        window.location.href = "lichhen.html";
      } else {
        alert("❌ " + result.message);
      }
    } else {
      // Chế độ tạo mới - gọi API POST
      response = await fetch(`${API_URL}/lichhen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bookingData),
      });
      result = await response.json();
      
      if (response.ok) {
        alert("✅ Đặt lịch thành công! Vui lòng chờ xác nhận từ phòng khám.");
        window.location.href = "lichhen.html";
      } else {
        // Kiểm tra nếu cần cập nhật hồ sơ
        if (result.requireUpdate) {
          const confirm = window.confirm(
            '⚠️ ' + result.message + '\n\n' +
            'Bấm OK để chuyển đến trang Hồ sơ cá nhân.'
          );
          
          if (confirm) {
            window.location.href = 'hosocanhan.html';
          }
        } else {
          alert("❌ " + result.message);
        }
      }
    }
  } catch (error) {
    console.error("Lỗi khi xử lý lịch hẹn:", error);
    alert("Lỗi kết nối! Vui lòng thử lại.");
  }
}
