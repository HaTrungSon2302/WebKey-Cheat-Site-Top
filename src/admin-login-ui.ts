export interface AdminLoginOptions {
  siteName: string;
  redirectTo: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderAdminLoginPage(options: AdminLoginOptions): string {
  const siteName = escapeHtml(options.siteName);
  const redirectTo = JSON.stringify(options.redirectTo || "/admin").replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Đăng Nhập Admin — ${siteName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #070b14;
      --card: rgba(15, 23, 42, 0.86);
      --border: rgba(148, 163, 184, 0.16);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --cyan: #06b6d4;
      --indigo: #6366f1;
      --rose: #f43f5e;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle at 18% 15%, rgba(6, 182, 212, 0.18), transparent 42%),
        radial-gradient(circle at 82% 85%, rgba(99, 102, 241, 0.18), transparent 45%),
        linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 36px 36px, 36px 36px;
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
    }

    .card {
      width: 100%;
      max-width: 400px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 32px 26px;
      backdrop-filter: blur(18px);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
    }

    .head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }

    .icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--cyan), var(--indigo));
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 24px rgba(6, 182, 212, 0.32);
      flex-shrink: 0;
    }

    .head h1 {
      font-size: 1.2rem;
      font-weight: 800;
    }

    .head p {
      font-size: 0.82rem;
      color: var(--muted);
      margin-top: 2px;
    }

    .field {
      margin-bottom: 16px;
    }

    .field label {
      display: block;
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 8px;
    }

    .input-wrap {
      position: relative;
    }

    input[type="password"], input[type="text"] {
      width: 100%;
      background: rgba(2, 6, 23, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.24);
      border-radius: 12px;
      color: var(--text);
      font-family: inherit;
      font-size: 0.95rem;
      padding: 12px 44px 12px 14px;
      outline: none;
    }

    input:focus {
      border-color: var(--cyan);
      box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.16);
    }

    .toggle-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: var(--muted);
      cursor: pointer;
      padding: 4px;
      display: flex;
      align-items: center;
    }

    .toggle-btn:hover { color: var(--text); }

    .error {
      background: rgba(244, 63, 94, 0.12);
      border: 1px solid rgba(244, 63, 94, 0.32);
      color: #fda4af;
      font-size: 0.84rem;
      padding: 10px 12px;
      border-radius: 10px;
      margin-bottom: 14px;
      display: none;
    }

    .error.show { display: block; }

    .btn {
      width: 100%;
      border: none;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--cyan), var(--indigo));
      color: #ffffff;
      font-family: inherit;
      font-size: 0.95rem;
      font-weight: 600;
      padding: 13px 18px;
      cursor: pointer;
      box-shadow: 0 10px 26px rgba(6, 182, 212, 0.26);
      transition: filter 0.15s ease, transform 0.12s ease;
    }

    .btn:hover:not(:disabled) { filter: brightness(1.07); }
    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.65; cursor: not-allowed; }

    .back-link {
      display: block;
      text-align: center;
      margin-top: 16px;
      font-size: 0.82rem;
      color: var(--muted);
      text-decoration: none;
    }

    .back-link:hover { color: #67e8f9; }
  </style>
</head>
<body>
  <main class="card">
    <div class="head">
      <div class="icon" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      </div>
      <div>
        <h1>Đăng Nhập Admin</h1>
        <p>${siteName}</p>
      </div>
    </div>

    <div class="error" id="errorBox" role="alert"></div>

    <form id="loginForm">
      <div class="field">
        <label for="passwordInput">Mật khẩu quản trị</label>
        <div class="input-wrap">
          <input type="password" id="passwordInput" autocomplete="current-password" placeholder="Nhập mật khẩu..." required autofocus />
          <button type="button" class="toggle-btn" id="toggleBtn" aria-label="Hiện/ẩn mật khẩu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
            </svg>
          </button>
        </div>
      </div>

      <button type="submit" class="btn" id="submitBtn">Đăng nhập</button>
    </form>

    <a href="/" class="back-link">&larr; Quay lại trang Lấy Key</a>
  </main>

  <script>
    (function () {
      const redirectTo = ${redirectTo};
      const form = document.getElementById("loginForm");
      const passwordInput = document.getElementById("passwordInput");
      const toggleBtn = document.getElementById("toggleBtn");
      const submitBtn = document.getElementById("submitBtn");
      const errorBox = document.getElementById("errorBox");

      toggleBtn.addEventListener("click", () => {
        passwordInput.type = passwordInput.type === "password" ? "text" : "password";
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errorBox.classList.remove("show");
        submitBtn.disabled = true;
        submitBtn.textContent = "Đang kiểm tra...";

        try {
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json"
            },
            body: JSON.stringify({ password: passwordInput.value })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            throw new Error(data.message || "Mật khẩu không chính xác.");
          }
          window.location.href = redirectTo;
        } catch (err) {
          errorBox.textContent = err instanceof Error ? err.message : "Đăng nhập thất bại.";
          errorBox.classList.add("show");
          submitBtn.disabled = false;
          submitBtn.textContent = "Đăng nhập";
          passwordInput.select();
        }
      });
    })();
  </script>
</body>
</html>`;
}
