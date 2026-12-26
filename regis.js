const form = document.getElementById("registerForm");
const errorMsg = document.getElementById("errorMsg");
const successMsg = document.getElementById("successMsg");

function showError(text) {
  if (successMsg) successMsg.style.display = "none";
  if (errorMsg) {
    errorMsg.textContent = text;
    errorMsg.style.display = "block";
  }
}

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value.trim();
  const confirmPassword = document.getElementById("confirmPassword").value.trim();

  // Kiểm tra dữ liệu cơ bản trước khi lưu tài khoản mẫu
  if (!name || !email || password.length < 4) {
    showError("Vui lòng nhập đầy đủ thông tin và mật khẩu ít nhất 4 ký tự.");
    return;
  }

  if (password !== confirmPassword) {
    showError("Mật khẩu xác nhận không khớp.");
    return;
  }

  let accounts = [];
  try {
    accounts = JSON.parse(localStorage.getItem("mike_accounts") || "[]");
  } catch {
    accounts = [];
  }

  // Chặn trùng email (so sánh không phân biệt hoa thường)
  if (accounts.some((acc) => String(acc.email || "").toLowerCase() === email)) {
    showError("Email này đã được đăng ký.");
    return;
  }

  accounts.push({ name, email, password });
  localStorage.setItem("mike_accounts", JSON.stringify(accounts));

  if (errorMsg) errorMsg.style.display = "none";
  if (successMsg) successMsg.style.display = "block";
  setTimeout(() => { location.href = "./login.html"; }, 700);
});