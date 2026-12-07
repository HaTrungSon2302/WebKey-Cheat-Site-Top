import { DailyStat, StatsData } from "./stats";

export interface HiddenAdminPageOptions {
  siteName: string;
  stats: StatsData;
  last7Days: DailyStat[];
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderHiddenAdminPage(options: HiddenAdminPageOptions): string {
  const siteName = escapeHtml(options.siteName);
  const initialDataJson = JSON.stringify({
    stats: options.stats,
    last7Days: options.last7Days,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quản Trị Ẩn — ${siteName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #070b14;
      --card: rgba(15, 23, 42, 0.88);
      --border: rgba(148, 163, 184, 0.16);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --cyan: #06b6d4;
      --indigo: #6366f1;
      --emerald: #10b981;
      --rose: #f43f5e;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle at 12% 10%, rgba(6, 182, 212, 0.14), transparent 40%),
        radial-gradient(circle at 88% 85%, rgba(99, 102, 241, 0.16), transparent 42%);
      color: var(--text);
      padding: 28px 18px 56px;
    }

    .wrap {
      max-width: 980px;
      margin: 0 auto;
    }

    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 22px;
    }

    .topbar h1 {
      font-size: 1.35rem;
      font-weight: 800;
    }

    .topbar p {
      font-size: 0.84rem;
      color: var(--muted);
      margin-top: 3px;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: rgba(30, 41, 59, 0.78);
      color: var(--text);
      font-family: inherit;
      font-size: 0.84rem;
      font-weight: 600;
      padding: 9px 14px;
      cursor: pointer;
      text-decoration: none;
      transition: transform 0.12s ease, background 0.14s ease;
    }

    .btn:hover:not(:disabled) { background: rgba(51, 65, 85, 0.9); }
    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    .btn-primary {
      background: linear-gradient(135deg, var(--cyan), var(--indigo));
      border-color: transparent;
      color: #ffffff;
    }

    .btn-primary:hover:not(:disabled) {
      filter: brightness(1.08);
      background: linear-gradient(135deg, var(--cyan), var(--indigo));
    }

    .btn-danger {
      color: #fda4af;
      border-color: rgba(244, 63, 94, 0.32);
      background: rgba(244, 63, 94, 0.1);
    }

    .btn-danger:hover:not(:disabled) { background: rgba(244, 63, 94, 0.22); }

    .btn-sm {
      padding: 5px 10px;
      font-size: 0.76rem;
    }

    .panel {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 22px;
      margin-bottom: 18px;
    }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }

    .panel-title {
      font-size: 1rem;
      font-weight: 700;
    }

    .panel-sub {
      font-size: 0.78rem;
      color: var(--muted);
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 14px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .field label {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--muted);
    }

    input[type="number"], input[type="text"], select {
      width: 100%;
      background: rgba(2, 6, 23, 0.75);
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 10px;
      color: var(--text);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.92rem;
      padding: 10px 12px;
      outline: none;
    }

    input[type="text"], select {
      font-family: 'Inter', system-ui, sans-serif;
    }

    input:focus, select:focus {
      border-color: var(--cyan);
      box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.16);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
    }

    th, td {
      text-align: left;
      padding: 9px 8px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.1);
    }

    th {
      font-size: 0.73rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
    }

    .add-log-row {
      display: grid;
      grid-template-columns: 145px 155px 1fr auto;
      gap: 10px;
      margin-bottom: 14px;
    }

    .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }

    .toast {
      position: fixed;
      right: 20px;
      bottom: 20px;
      background: #0f172a;
      border: 1px solid rgba(16, 185, 129, 0.45);
      color: var(--text);
      padding: 12px 18px;
      border-radius: 12px;
      font-size: 0.85rem;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
      opacity: 0;
      transform: translateY(10px);
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }

    .toast.show {
      opacity: 1;
      transform: translateY(0);
    }

    @media (max-width: 720px) {
      .grid-3 { grid-template-columns: 1fr; }
      .add-log-row { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div>
        <h1>Quản Trị Ẩn — Chỉnh Thông Số Cố Định</h1>
        <p>${siteName} &bull; Mọi thông số hiển thị tại <code>/admin</code> sẽ cố định theo giá trị bạn lưu ở đây</p>
      </div>
      <div class="actions">
        <a href="/admin" class="btn">Xem trang /admin</a>
        <button type="button" class="btn" id="seedBtn">Điền số mẫu</button>
        <button type="button" class="btn btn-danger" id="resetBtn">Đặt về 0</button>
        <button type="button" class="btn btn-primary" id="saveBtn">Lưu thay đổi</button>
        <button type="button" class="btn btn-danger" id="logoutBtn">Đăng xuất</button>
      </div>
    </header>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">1. Thông số tổng cố định</h2>
        <span class="panel-sub" id="ratePreview">Tỷ lệ hoàn thành: 0%</span>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="totalVisits">Tổng số người truy cập</label>
          <input type="number" id="totalVisits" min="0" step="1" />
        </div>
        <div class="field">
          <label for="totalLinks">Tổng lượt vượt link</label>
          <input type="number" id="totalLinks" min="0" step="1" />
        </div>
        <div class="field">
          <label for="totalKeys">Tổng số key đã phát</label>
          <input type="number" id="totalKeys" min="0" step="1" />
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">2. Số key còn trong kho &amp; Tự động cộng sau 12h</h2>
        <span class="panel-sub">Tự giảm dần theo thời gian không cần người lấy &bull; Sau 12h tự cộng thêm (tối đa dưới 300)</span>
      </div>

      <div class="grid-3" style="margin-bottom: 14px;">
        <div class="field">
          <label for="stockSophia">Kho hiện tại — SophiaCheat (&lt; 300)</label>
          <input type="number" id="stockSophia" min="0" max="299" step="1" />
        </div>
        <div class="field">
          <label for="stockMigul">Kho hiện tại — Key MiGul 1Day (&lt; 300)</label>
          <input type="number" id="stockMigul" min="0" max="299" step="1" />
        </div>
        <div class="field">
          <label for="stockLq">Kho hiện tại — Key LQ Chấp Tố (&lt; 300)</label>
          <input type="number" id="stockLq" min="0" max="299" step="1" />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="restockSophia">Cộng sau 12h — SophiaCheat (1–299)</label>
          <input type="number" id="restockSophia" min="1" max="299" step="1" />
        </div>
        <div class="field">
          <label for="restockMigul">Cộng sau 12h — Key MiGul 1Day (1–299)</label>
          <input type="number" id="restockMigul" min="1" max="299" step="1" />
        </div>
        <div class="field">
          <label for="restockLq">Cộng sau 12h — Key LQ Chấp Tố (1–299)</label>
          <input type="number" id="restockLq" min="1" max="299" step="1" />
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">3. Số liệu biểu đồ 7 ngày gần nhất</h2>
        <button type="button" class="btn btn-sm" id="sumTotalsBtn">Tính tổng tự động từ 7 ngày</button>
      </div>

      <div style="overflow-x: auto;">
        <table>
          <thead>
            <tr>
              <th>Ngày</th>
              <th>Truy cập</th>
              <th>Vượt link</th>
              <th>Key đã phát</th>
            </tr>
          </thead>
          <tbody id="daysBody"></tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2 class="panel-title">4. Danh sách hoạt động gần đây</h2>
        <span class="panel-sub">Hiển thị cố định ở bảng bên phải trên /admin</span>
      </div>

      <div class="add-log-row">
        <select id="newLogGame">
          <option value="MiGul FF">MiGul FF</option>
          <option value="Sophia Cheat">Sophia Cheat</option>
          <option value="LQ Chấp Tố">LQ Chấp Tố</option>
        </select>
        <input type="text" id="newLogIp" placeholder="IP (VD: 113.161.74.128)" />
        <input type="text" id="newLogKey" placeholder="Key (để trống sẽ tự sinh đúng dạng)" />
        <button type="button" class="btn" id="addLogBtn">+ Thêm dòng</button>
      </div>

      <div style="overflow-x: auto;">
        <table>
          <thead>
            <tr>
              <th>Loại</th>
              <th>Chi tiết</th>
              <th style="width: 80px;">Xóa</th>
            </tr>
          </thead>
          <tbody id="logsBody"></tbody>
        </table>
      </div>
    </section>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    (function () {
      let state = ${initialDataJson};

      const totalVisitsEl = document.getElementById("totalVisits");
      const totalLinksEl = document.getElementById("totalLinks");
      const totalKeysEl = document.getElementById("totalKeys");
      const stockSophiaEl = document.getElementById("stockSophia");
      const stockMigulEl = document.getElementById("stockMigul");
      const stockLqEl = document.getElementById("stockLq");
      const restockSophiaEl = document.getElementById("restockSophia");
      const restockMigulEl = document.getElementById("restockMigul");
      const restockLqEl = document.getElementById("restockLq");
      let stockDirty = false;

      [stockSophiaEl, stockMigulEl, stockLqEl, restockSophiaEl, restockMigulEl, restockLqEl].forEach((el) => {
        if (el) el.addEventListener("input", () => { stockDirty = true; });
      });
      const ratePreviewEl = document.getElementById("ratePreview");
      const daysBody = document.getElementById("daysBody");
      const logsBody = document.getElementById("logsBody");
      const newLogGame = document.getElementById("newLogGame");
      const newLogIp = document.getElementById("newLogIp");
      const newLogKey = document.getElementById("newLogKey");
      const addLogBtn = document.getElementById("addLogBtn");
      const sumTotalsBtn = document.getElementById("sumTotalsBtn");
      const saveBtn = document.getElementById("saveBtn");
      const seedBtn = document.getElementById("seedBtn");
      const resetBtn = document.getElementById("resetBtn");
      const logoutBtn = document.getElementById("logoutBtn");
      const toastEl = document.getElementById("toast");

      let toastTimer = null;
      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
      }

      function escapeText(str) {
        const div = document.createElement("div");
        div.textContent = String(str ?? "");
        return div.innerHTML;
      }

      function updateRatePreview() {
        const links = Math.max(0, Number(totalLinksEl.value) || 0);
        const keys = Math.max(0, Number(totalKeysEl.value) || 0);
        const rate = links > 0 ? Math.min(100, Math.round((keys / links) * 100)) : 0;
        ratePreviewEl.textContent = "Tỷ lệ hoàn thành: " + rate + "%";
      }

      function renderForm() {
        totalVisitsEl.value = state.stats.totals.visits;
        totalLinksEl.value = state.stats.totals.linkStarts;
        totalKeysEl.value = state.stats.totals.keysIssued;
        const st = state.stats.stock || { sophia: 245, migul: 275, lq: 215 };
        const rs = (state.stats.stockAnchor && state.stats.stockAnchor.restockAdd) || { sophia: 210, migul: 240, lq: 185 };
        stockSophiaEl.value = st.sophia;
        stockMigulEl.value = st.migul;
        stockLqEl.value = st.lq;
        restockSophiaEl.value = rs.sophia;
        restockMigulEl.value = rs.migul;
        restockLqEl.value = rs.lq;
        stockDirty = false;
        updateRatePreview();

        daysBody.innerHTML = "";
        state.last7Days.forEach((day, idx) => {
          const isToday = idx === state.last7Days.length - 1;
          const tr = document.createElement("tr");
          tr.innerHTML =
            '<td class="mono">' + escapeText(day.date) + (isToday ? ' <span style="color:#67e8f9">(Hôm nay)</span>' : "") + "</td>" +
            '<td><input type="number" min="0" step="1" data-idx="' + idx + '" data-field="visits" value="' + day.visits + '" /></td>' +
            '<td><input type="number" min="0" step="1" data-idx="' + idx + '" data-field="linkStarts" value="' + day.linkStarts + '" /></td>' +
            '<td><input type="number" min="0" step="1" data-idx="' + idx + '" data-field="keysIssued" value="' + day.keysIssued + '" /></td>';
          daysBody.appendChild(tr);
        });

        daysBody.querySelectorAll("input").forEach((inp) => {
          inp.addEventListener("input", (e) => {
            const target = e.target;
            const i = Number(target.dataset.idx);
            const f = target.dataset.field;
            state.last7Days[i][f] = Math.max(0, Math.floor(Number(target.value) || 0));
          });
        });

        renderLogs();
      }

      function renderLogs() {
        const typeLabel = {
          visit: "Truy cập",
          link_start: "Vượt link",
          key_issued: "Phát key"
        };

        if (!state.stats.recent || state.stats.recent.length === 0) {
          logsBody.innerHTML = '<tr><td colspan="3" style="color: var(--muted); text-align:center; padding: 18px;">Chưa có dòng hoạt động nào.</td></tr>';
          return;
        }

        logsBody.innerHTML = "";
        state.stats.recent.forEach((ev, idx) => {
          const tr = document.createElement("tr");
          const label = ev.game || typeLabel[ev.type] || ev.type;
          const info = ev.ip && ev.keyCode ? ev.ip + " — " + ev.keyCode : ev.detail;
          tr.innerHTML =
            "<td>" + escapeText(label) + "</td>" +
            '<td class="mono">' + escapeText(info) + "</td>" +
            '<td><button type="button" class="btn btn-danger btn-sm" data-del="' + idx + '">Xóa</button></td>';
          logsBody.appendChild(tr);
        });

        logsBody.querySelectorAll("[data-del]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            const i = Number(e.currentTarget.dataset.del);
            state.stats.recent.splice(i, 1);
            renderLogs();
          });
        });
      }

      totalLinksEl.addEventListener("input", updateRatePreview);
      totalKeysEl.addEventListener("input", updateRatePreview);

      sumTotalsBtn.addEventListener("click", () => {
        const sumV = state.last7Days.reduce((a, d) => a + (Number(d.visits) || 0), 0);
        const sumL = state.last7Days.reduce((a, d) => a + (Number(d.linkStarts) || 0), 0);
        const sumK = state.last7Days.reduce((a, d) => a + (Number(d.keysIssued) || 0), 0);
        totalVisitsEl.value = sumV;
        totalLinksEl.value = sumL;
        totalKeysEl.value = sumK;
        updateRatePreview();
        showToast("Đã cộng tổng 7 ngày vào ô Tổng (bấm Lưu để áp dụng)");
      });

      function randomFrom(chars, len) {
        let out = "";
        for (let i = 0; i < len; i++) {
          out += chars[Math.floor(Math.random() * chars.length)];
        }
        return out;
      }

      function generateKeyForGame(game) {
        const UP = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const LOW_NUM = "abcdefghijklmnopqrstuvwxyz0123456789";
        if (game === "Sophia Cheat") return "Sophia-Key-" + randomFrom(UP, 11);
        if (game === "LQ Chấp Tố") return "ChapTo-" + randomFrom(LOW_NUM, 12);
        return randomFrom(UP, 10);
      }

      function randomVnIp() {
        const prefixes = ["113.161", "14.232", "171.244", "27.72", "42.114", "115.79", "118.70", "125.235"];
        const p = prefixes[Math.floor(Math.random() * prefixes.length)];
        return p + "." + (Math.floor(Math.random() * 220) + 10) + "." + (Math.floor(Math.random() * 240) + 10);
      }

      addLogBtn.addEventListener("click", () => {
        const game = newLogGame.value;
        const ip = newLogIp.value.trim() || randomVnIp();
        const keyCode = newLogKey.value.trim() || generateKeyForGame(game);
        state.stats.recent.unshift({
          id: String(Date.now()),
          type: "key_issued",
          timestamp: Date.now(),
          ip,
          game,
          keyCode,
          detail: ip + " lấy Key " + game + ": " + keyCode
        });
        newLogIp.value = "";
        newLogKey.value = "";
        renderLogs();
      });

      async function saveAll() {
        saveBtn.disabled = true;
        try {
          const payload = {
            totals: {
              visits: Math.max(0, Math.floor(Number(totalVisitsEl.value) || 0)),
              linkStarts: Math.max(0, Math.floor(Number(totalLinksEl.value) || 0)),
              keysIssued: Math.max(0, Math.floor(Number(totalKeysEl.value) || 0))
            },
            stock: {
              sophia: Math.min(299, Math.max(0, Math.floor(Number(stockSophiaEl.value) || 0))),
              migul: Math.min(299, Math.max(0, Math.floor(Number(stockMigulEl.value) || 0))),
              lq: Math.min(299, Math.max(0, Math.floor(Number(stockLqEl.value) || 0)))
            },
            restockAdd: {
              sophia: Math.min(299, Math.max(1, Math.floor(Number(restockSophiaEl.value) || 210))),
              migul: Math.min(299, Math.max(1, Math.floor(Number(restockMigulEl.value) || 240))),
              lq: Math.min(299, Math.max(1, Math.floor(Number(restockLqEl.value) || 185)))
            },
            updateStockAnchor: stockDirty,
            last7Days: state.last7Days,
            recent: state.stats.recent
          };
          const res = await fetch("/api/admin-hidden/save", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.message || "Lưu thất bại");
          state = { stats: data.stats, last7Days: data.last7Days };
          if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
          logoutBtn.disabled = true;
          try {
            await fetch("/api/admin/logout", { method: "POST" });
          } finally {
            window.location.reload();
          }
        });
      }

      renderForm();
          showToast("Đã lưu! Thông số trên /admin đã được cập nhật cố định.");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Lỗi khi lưu");
        } finally {
          saveBtn.disabled = false;
        }
      }

      saveBtn.addEventListener("click", saveAll);

      seedBtn.addEventListener("click", async () => {
        seedBtn.disabled = true;
        try {
          const res = await fetch("/api/admin-hidden/seed", { method: "POST" });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.message || "Lỗi tạo mẫu");
          state = { stats: data.stats, last7Days: data.last7Days };
          if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
          logoutBtn.disabled = true;
          try {
            await fetch("/api/admin/logout", { method: "POST" });
          } finally {
            window.location.reload();
          }
        });
      }

      renderForm();
          showToast("Đã điền số liệu mẫu cố định!");
        } finally {
          seedBtn.disabled = false;
        }
      });

      resetBtn.addEventListener("click", async () => {
        if (!confirm("Đặt toàn bộ thông số về 0?")) return;
        resetBtn.disabled = true;
        try {
          const res = await fetch("/api/admin-hidden/reset", { method: "POST" });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.message || "Lỗi đặt lại");
          state = { stats: data.stats, last7Days: data.last7Days };
          if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
          logoutBtn.disabled = true;
          try {
            await fetch("/api/admin/logout", { method: "POST" });
          } finally {
            window.location.reload();
          }
        });
      }

      renderForm();
          showToast("Đã đặt toàn bộ thông số về 0!");
        } finally {
          resetBtn.disabled = false;
        }
      });

      if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
          logoutBtn.disabled = true;
          try {
            await fetch("/api/admin/logout", { method: "POST" });
          } finally {
            window.location.reload();
          }
        });
      }

      renderForm();
    })();
  </script>
</body>
</html>`;
}
