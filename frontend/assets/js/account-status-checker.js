// ============================================
// ACCOUNT STATUS CHECKER - Kiểm tra trạng thái tài khoản
// ============================================

// Kiểm tra trạng thái tài khoản định kỳ
let statusCheckInterval = null;

function startAccountStatusCheck() {
    const userId = sessionStorage.getItem('userId');
    const role = sessionStorage.getItem('role');

    // Không kiểm tra nếu chưa đăng nhập hoặc là admin
    if (!userId || role === 'admin') {
        return;
    }

    // Kiểm tra ngay lập tức
    checkAccountStatus();

    // Kiểm tra mỗi 30 giây
    statusCheckInterval = setInterval(checkAccountStatus, 5000);
}

async function checkAccountStatus() {
    const userId = sessionStorage.getItem('userId');

    if (!userId) {
        stopAccountStatusCheck();
        return;
    }

    try {
        const response = await fetch(`http://localhost:5000/api/auth/check-status/${userId}`);

        if (!response.ok) {
            return;
        }

        const data = await response.json();

        // Nếu tài khoản bị khóa
        if (data.status === 'locked') {
            stopAccountStatusCheck();
            alert('⚠️ Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ với admin để mở khóa tài khoản.');

            // Đăng xuất
            sessionStorage.clear();
            window.location.href = '../auth/dangnhap.html';
        }
    } catch (error) {
        console.error('Lỗi kiểm tra trạng thái tài khoản:', error);
    }
}

function stopAccountStatusCheck() {
    if (statusCheckInterval) {
        clearInterval(statusCheckInterval);
        statusCheckInterval = null;
    }
}

// Tự động bắt đầu kiểm tra khi load trang
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAccountStatusCheck);
} else {
    startAccountStatusCheck();
}

// Dừng kiểm tra khi rời khỏi trang
window.addEventListener('beforeunload', stopAccountStatusCheck);
