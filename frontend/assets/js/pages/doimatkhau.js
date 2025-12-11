document.addEventListener("DOMContentLoaded", () => {
  // Kiểm tra đăng nhập
  initPageAuth();

  // Setup toggle password visibility
  setupTogglePassword();

  // Xử lý form đổi mật khẩu
  const form = document.getElementById("changePasswordForm");
  form.addEventListener("submit", handleChangePassword);

  // Nút hủy bỏ
  const cancelBtn = document.getElementById("cancelBtn");
  cancelBtn.addEventListener("click", () => {
    window.history.back();
  });
});

// Toggle hiển thị/ẩn mật khẩu
function setupTogglePassword() {
  const toggleBtns = document.querySelectorAll(".toggle-password");
  
  toggleBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      
      if (input.type === "password") {
        input.type = "text";
        btn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" height="20" width="20" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>
          </svg>
        `;
      } else {
        input.type = "password";
        btn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" height="20" width="20" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
          </svg>
        `;
      }
    });
  });
}

// Xử lý đổi mật khẩu
async function handleChangePassword(e) {
  e.preventDefault();

  const currentPassword = document.getElementById("currentPassword").value.trim();
  const newPassword = document.getElementById("newPassword").value.trim();
  const confirmPassword = document.getElementById("confirmPassword").value.trim();

  // Validate
  if (!currentPassword || !newPassword || !confirmPassword) {
    alert("Vui lòng điền đầy đủ thông tin!");
    return;
  }

  if (newPassword.length < 6) {
    alert("Mật khẩu mới phải có ít nhất 6 ký tự!");
    return;
  }

  if (newPassword !== confirmPassword) {
    alert("Mật khẩu xác nhận không khớp!");
    return;
  }

  if (currentPassword === newPassword) {
    alert("Mật khẩu mới phải khác mật khẩu hiện tại!");
    return;
  }

  // Lấy userId từ sessionStorage
  const userId = sessionStorage.getItem("userId");
  if (!userId) {
    alert("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại!");
    window.location.href = "../auth/dangnhap.html";
    return;
  }

  try {
    const response = await fetch("http://localhost:5000/api/auth/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId: userId,
        currentPassword: currentPassword,
        newPassword: newPassword
      })
    });

    const data = await response.json();

    if (response.ok) {
      alert("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
      // Xóa thông tin đăng nhập
      sessionStorage.removeItem("userId");
      sessionStorage.removeItem("userRole");
      sessionStorage.removeItem("userEmail");
      // Chuyển đến trang đăng nhập
      window.location.href = "../auth/dangnhap.html";
    } else {
      alert(data.message || "Đổi mật khẩu thất bại!");
    }
  } catch (error) {
    console.error("Lỗi đổi mật khẩu:", error);
    alert("Có lỗi xảy ra. Vui lòng thử lại!");
  }
}
