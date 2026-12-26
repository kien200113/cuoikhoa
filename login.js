const form = document.getElementById("loginForm");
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

  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value.trim();

  // Đọc danh sách tài khoản mẫu từ localStorage (demo front-end, không mã hóa mật khẩu)
  let accounts = [];
  try {
    accounts = JSON.parse(localStorage.getItem("mike_accounts") || "[]");
  } catch {
    accounts = [];
  }

  if (!accounts.length) {
    showError("Không có tài khoản nào, vui lòng đăng ký.");
    setTimeout(() => { location.href = "./regis.html"; }, 900);
    return;
  }

  const user = accounts.find(
    (acc) => String(acc.email || "").toLowerCase() === email && acc.password === password
  );

  if (user) {
    localStorage.setItem("mike_user", JSON.stringify({ name: user.name, email: user.email }));
    if (errorMsg) errorMsg.style.display = "none";
    if (successMsg) successMsg.style.display = "block";
    setTimeout(() => { location.href = "./index.html"; }, 600);
  } else {
    showError("Email hoặc mật khẩu không đúng.");
  }
});