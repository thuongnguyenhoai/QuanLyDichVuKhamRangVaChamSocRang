// ============================================
// CONFIG.JS - Cấu hình API và hằng số
// ============================================

const API_URL = 'http://localhost:5000/api';

const API_ENDPOINTS = {
  // Auth
  LOGIN: `${API_URL}/auth/login`,
  REGISTER: `${API_URL}/auth/register`,
  
  // Bệnh nhân
  BENHNHAN: (id) => `${API_URL}/benhnhan/${id}`,
  
  // Lịch hẹn
  LICHHEN: `${API_URL}/lichhen`,
  LICHHEN_BY_PATIENT: (id) => `${API_URL}/lichhen/benhnhan/${id}`,
  LICHHEN_UPDATE: (id) => `${API_URL}/lichhen/${id}`,
  LICHHEN_CANCEL: (id) => `${API_URL}/lichhen/huy/${id}`,
  
  // Hồ sơ khám
  HOSOKHAM: `${API_URL}/hosokham`,
  HOSOKHAM_DETAIL: (id) => `${API_URL}/hosokham/${id}`,
  
  // Đánh giá
  DANHGIA: `${API_URL}/danhgia`,
  DANHGIA_BY_PATIENT: (id) => `${API_URL}/danhgia/${id}`,
};

// Map dịch vụ
const SERVICE_MAP = {
  'Khám tổng quát răng miệng': 1,
  'Tẩy trắng răng': 2,
  'Tẩy trắng răng thẩm mỹ': 2,
  'Trám răng thẩm mỹ': 3,
  'Niềng răng - Chỉnh nha': 4,
  'Nhổ răng khôn': 5
};

// Map bác sĩ
const DOCTOR_MAP = {
  'Bác sĩ Nguyễn Văn A': 1,
  'Bác sĩ Trần Thị B': 2,
  'Bác sĩ Lê Văn C': 3,
  'Nguyễn Văn A': 1,
  'Trần Thị B': 2,
  'Lê Văn C': 3
};

// Map ngược từ ID sang tên
const SERVICE_MAP_REVERSE = Object.fromEntries(
  Object.entries(SERVICE_MAP).map(([k, v]) => [v, k])
);

const DOCTOR_MAP_REVERSE = Object.fromEntries(
  Object.entries(DOCTOR_MAP).map(([k, v]) => [v, k])
);

// Export để sử dụng trong các file khác
export { API_URL, API_ENDPOINTS, SERVICE_MAP, DOCTOR_MAP, SERVICE_MAP_REVERSE, DOCTOR_MAP_REVERSE };
