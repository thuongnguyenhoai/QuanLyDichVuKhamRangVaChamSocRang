// ================= THỐNG KÊ ADMIN =================
let currentChart = null;

document.addEventListener('DOMContentLoaded', () => {
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    if (!userId || role !== 'admin') {
        alert('⚠️ Vui lòng đăng nhập với tài khoản admin!');
        window.location.href = '../auth/dangnhap.html';
        return;
    }

    loadStatistic('appointments'); // Load thống kê mặc định
    
    // Setup event listeners
    document.getElementById('statisticType').addEventListener('change', (e) => {
        const type = e.target.value;
        // Hiển thị/ẩn tùy chọn thời gian cho doanh thu
        document.getElementById('revenuePeriodGroup').style.display = 
            type === 'revenue' ? 'block' : 'none';
        loadStatistic(type);
    });

    document.getElementById('revenuePeriod').addEventListener('change', () => {
        loadStatistic('revenue');
    });

    setupMenuToggle();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

// Load thống kê theo loại
async function loadStatistic(type) {
    try {
        let url = `http://localhost:5000/api/admin/statistics/${type}`;
        
        // Nếu là doanh thu, thêm tham số period
        if (type === 'revenue') {
            const period = document.getElementById('revenuePeriod').value;
            url += `?period=${period}`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Không thể tải thống kê');
        }

        const data = await response.json();
        renderChart(type, data.data);

    } catch (error) {
        console.error('Lỗi tải thống kê:', error);
        alert('❌ Không thể tải dữ liệu thống kê!');
    }
}

// Render biểu đồ
function renderChart(type, data) {
    const chartContainer = document.getElementById('statisticChart')?.parentElement;
    
    if (!chartContainer) return;
    
    // Hủy biểu đồ cũ
    if (currentChart) {
        currentChart.destroy();
        currentChart = null;
    }
    
    // Kiểm tra dữ liệu
    if (!data || data.length === 0) {
        chartContainer.innerHTML = '<p style="text-align: center; padding: 40px; color: #999;">Chưa có dữ liệu</p>';
        return;
    }
    
    // Đảm bảo canvas tồn tại (tạo lại nếu bị xóa)
    let canvas = document.getElementById('statisticChart');
    if (!canvas) {
        chartContainer.innerHTML = '<canvas id="statisticChart" style="max-height: 400px;"></canvas>';
        canvas = document.getElementById('statisticChart');
    }
    
    const ctx = canvas.getContext('2d');
    let chartConfig = {};

    switch(type) {
        case 'appointments':
            document.getElementById('chartTitle').textContent = 'Thống kê lịch khám (Hoàn thành/Hủy)';
            chartConfig = {
                type: 'pie',
                data: {
                    labels: data.map(d => d.status),
                    datasets: [{
                        data: data.map(d => d.count),
                        backgroundColor: ['#4CAF50', '#F44336']
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: true, position: 'bottom' },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((context.parsed / total) * 100).toFixed(1);
                                    return `${context.label}: ${context.parsed} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            };
            break;

        case 'revenue':
            const period = document.getElementById('revenuePeriod').value;
            let titleText = 'Thống kê doanh thu ';
            let labelFormat = '';
            
            if (period === 'day') {
                titleText += 'theo ngày (30 ngày gần nhất)';
                labelFormat = d => d.date;
            } else if (period === 'month') {
                titleText += 'theo tháng (năm nay)';
                labelFormat = d => `Tháng ${d.month}`;
            } else {
                titleText += 'theo năm (5 năm gần nhất)';
                labelFormat = d => `Năm ${d.year}`;
            }
            
            document.getElementById('chartTitle').textContent = titleText;
            chartConfig = {
                type: 'bar',
                data: {
                    labels: data.map(labelFormat),
                    datasets: [{
                        label: 'Doanh thu (VNĐ)',
                        data: data.map(d => d.revenue),
                        backgroundColor: '#2196F3'
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return new Intl.NumberFormat('vi-VN').format(value) + 'đ';
                                }
                            }
                        }
                    }
                }
            };
            break;

        case 'satisfaction':
            document.getElementById('chartTitle').textContent = 'Thống kê mức độ hài lòng';
            chartConfig = {
                type: 'bar',
                data: {
                    labels: data.map(d => `${d.rating} sao`),
                    datasets: [{
                        label: 'Số lượt đánh giá',
                        data: data.map(d => d.count),
                        backgroundColor: [
                            '#F44336',
                            '#FF9800',
                            '#FFC107',
                            '#8BC34A',
                            '#4CAF50'
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1
                            }
                        }
                    }
                }
            };
            break;
    }

    currentChart = new Chart(ctx, chartConfig);
}

function setupMenuToggle() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.sidebar');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 1024) {
                if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                    sidebar.classList.remove('show');
                }
            }
        });
    }
}

function logout(e) {
    e.preventDefault();
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        sessionStorage.clear();
        window.location.href = '../auth/dangnhap.html';
    }
}
