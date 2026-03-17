// =============================================================================
// Login page logic
// =============================================================================

document.addEventListener("DOMContentLoaded", () => {
  // If already logged in, go to dashboard
  if (localStorage.getItem("admin_token")) {
    window.location.href = "dashboard.html";
    return;
  }

  const form = document.getElementById("login-form");
  const errorEl = document.getElementById("login-error");
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorEl.textContent = "";

    const username = form.username.value.trim();
    const password = form.password.value;

    if (!username || !password) {
      errorEl.textContent = "Бүх талбарыг бөглөнө үү.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Нэвтэрч байна…";

    try {
      const res = await apiFetch(API.login, {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Нэвтрэх нэр эсвэл нууц үг буруу байна");
      }

      const data = await res.json();

      // Handle various response structures from the backend
      const token = data.token || data.accessToken || data.access_token
        || (data.data && (data.data.token || data.data.accessToken || data.data.access_token));

      if (!token) {
        throw new Error("Серверээс токен ирсэнгүй");
      }

      localStorage.setItem("admin_token", token);
      window.location.href = "dashboard.html";
    } catch (err) {
      errorEl.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Нэвтрэх";
    }
  });
});
