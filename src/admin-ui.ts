import { DailyStat, StatsData } from "./stats";

export interface AdminPageOptions {
  siteName: string;
  stats: StatsData;
  last7Days: DailyStat[];
  sitetopTokenMasked: string;
  sitetopTokenSource: "admin" | "env" | "none";
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderAdminPage(options: AdminPageOptions): string {
  const siteName = escapeHtml(options.siteName);
  const sitetopTokenMasked = escapeHtml(options.sitetopTokenMasked || "Chưa cấu hình");
  const sitetopSourceLabel =
    options.sitetopTokenSource === "admin"
      ? "Đã lưu trong Admin"
      : options.sitetopTokenSource === "env"
        ? "Từ biến môi trường"
        : "Chưa cấu hình";
  const hasSiteTopToken = options.sitetopTokenSource !== "none";
  const initialDataJson = JSON.stringify({
    stats: options.stats,
    last7Days: options.last7Days,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Thống Kê — ${siteName}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #070b14;
      --card: rgba(15, 23, 42, 0.85);
      --card-2: rgba(30, 41, 59, 0.55);
      --border: rgba(148, 163, 184, 0.16);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --cyan: #06b6d4;
      --indigo: #6366f1;
      --emerald: #10b981;
      --amber: #f59e0b;
      --rose: #f43f5e;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle at 12% 10%, rgba(6, 182, 212, 0.16), transparent 40%),
        radial-gradient(circle at 88% 85%, rgba(99, 102, 241, 0.16), transparent 42%),
        linear-gradient(rgba(148, 163, 184, 0.035) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148, 163, 184, 0.035) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 36px 36px, 36px 36px;
      color: var(--text);
      padding: 28px 18px 48px;
    }

    .wrap {
      max-width: 1060px;
      margin: 0 auto;
    }

    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 24px;
    }

    .title-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .badge-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--cyan), var(--indigo));
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 24px rgba(6, 182, 212, 0.3);
      flex-shrink: 0;
    }

    .title-group h1 {
      font-size: 1.35rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .demo-tag {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(245, 158, 11, 0.15);
      color: #fcd34d;
      border: 1px solid rgba(245, 158, 11, 0.35);
    }

    .title-group p {
      font-size: 0.85rem;
      color: var(--muted);
      margin-top: 2px;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: rgba(30, 41, 59, 0.72);
      color: var(--text);
      font-family: inherit;
      font-size: 0.84rem;
      font-weight: 600;
      padding: 9px 14px;
      cursor: pointer;
      text-decoration: none;
      transition: transform 0.12s ease, background 0.14s ease, border-color 0.14s ease;
    }

    .btn:hover:not(:disabled) {
      background: rgba(51, 65, 85, 0.85);
      border-color: rgba(148, 163, 184, 0.32);
    }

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
      border-color: rgba(244, 63, 94, 0.3);
      background: rgba(244, 63, 94, 0.1);
    }

    .btn-danger:hover:not(:disabled) {
      background: rgba(244, 63, 94, 0.2);
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      margin-bottom: 20px;
    }

    .kpi-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 20px;
      backdrop-filter: blur(14px);
      position: relative;
      overflow: hidden;
    }

    .kpi-card::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 3px;
      background: var(--kpi-color, var(--cyan));
    }

    .kpi-label {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .kpi-value {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 1.9rem;
      font-weight: 700;
      line-height: 1.1;
      margin-bottom: 6px;
    }

    .kpi-sub {
      font-size: 0.78rem;
      color: var(--muted);
    }

    .main-grid {
      display: grid;
      grid-template-columns: 1.35fr 1fr;
      gap: 16px;
    }

    .panel {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 22px;
      backdrop-filter: blur(14px);
    }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .panel-title {
      font-size: 1rem;
      font-weight: 700;
    }

    .legend {
      display: flex;
      gap: 14px;
      font-size: 0.76rem;
      color: var(--muted);
      flex-wrap: wrap;
    }

    .legend-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .swatch {
      width: 10px;
      height: 10px;
      border-radius: 3px;
    }

    .chart-area {
      height: 250px;
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 10px;
      align-items: end;
      padding: 14px 6px 4px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    }

    .day-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      height: 100%;
      justify-content: flex-end;
      gap: 8px;
    }

    .bars {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 4px;
      width: 100%;
      height: 190px;
    }

    .bar {
      width: 12px;
      min-height: 3px;
      border-radius: 4px 4px 1px 1px;
      transition: height 0.35s ease, opacity 0.15s ease;
      position: relative;
      cursor: pointer;
    }

    .bar:hover { opacity: 0.85; }
    .bar-visits { background: var(--cyan); }
    .bar-links { background: var(--indigo); }
    .bar-keys { background: var(--emerald); }

    .day-label {
      font-size: 0.73rem;
      color: var(--muted);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
    }

    .day-summary {
      margin-top: 12px;
      font-size: 0.8rem;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }

    .table-wrap {
      overflow-x: auto;
      max-height: 300px;
      overflow-y: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.82rem;
    }

    th, td {
      text-align: left;
      padding: 10px 8px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.1);
    }

    th {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      position: sticky;
      top: 0;
      background: #0f172a;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 600;
      white-space: nowrap;
    }

    .pill-visit { background: rgba(6, 182, 212, 0.14); color: #67e8f9; }
    .pill-link { background: rgba(99, 102, 241, 0.16); color: #a5b4fc; }
    .pill-key { background: rgba(16, 185, 129, 0.15); color: #6ee7b7; }
    .pill-migul { background: rgba(6, 182, 212, 0.16); color: #67e8f9; }
    .pill-sophia { background: rgba(168, 85, 247, 0.18); color: #d8b4fe; }
    .pill-lq { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; }

    .log-ip {
      display: inline-block;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.74rem;
      color: var(--muted);
      margin-bottom: 2px;
    }

    .log-key {
      display: block;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.8rem;
      font-weight: 600;
      color: #f8fafc;
      word-break: break-all;
    }

    .mono {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
    }

    .empty-state {
      text-align: center;
      padding: 36px 12px;
      color: var(--muted);
      font-size: 0.86rem;
      line-height: 1.5;
    }

    .stock-panel {
      margin-top: 16px;
    }

    .api-form {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
    }

    .api-input-wrap {
      position: relative;
      flex: 1;
      min-width: 240px;
    }

    .api-input {
      width: 100%;
      background: rgba(2, 6, 23, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.24);
      border-radius: 10px;
      color: var(--text);
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.88rem;
      padding: 10px 40px 10px 12px;
      outline: none;
    }

    .api-input:focus {
      border-color: var(--cyan);
      box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.16);
    }

    .api-eye {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: var(--muted);
      cursor: pointer;
      padding: 4px;
      display: flex;
    }

    .api-eye:hover { color: var(--text); }

    .api-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
      font-size: 0.82rem;
      color: var(--muted);
    }

    .st-ok { background: rgba(16, 185, 129, 0.15); color: #6ee7b7; }
    .st-low { background: rgba(245, 158, 11, 0.16); color: #fcd34d; }
    .st-out { background: rgba(244, 63, 94, 0.15); color: #fda4af; }

    .toast {
      position: fixed;
      right: 20px;
      bottom: 20px;
      background: #0f172a;
      border: 1px solid rgba(6, 182, 212, 0.4);
      color: var(--text);
      padding: 11px 16px;
      border-radius: 12px;
      font-size: 0.84rem;
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5);
      opacity: 0;
      transform: translateY(10px);
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }

    .toast.show {
      opacity: 1;
      transform: translateY(0);
    }

    @media (max-width: 900px) {
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .main-grid { grid-template-columns: 1fr; }
    }

    @media (max-width: 520px) {
      .kpi-grid { grid-template-columns: 1fr; }
      .bar { width: 9px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <div class="title-group">
        <div class="badge-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>
          </svg>
        </div>
        <div>
          <h1>Thống Kê Admin</h1>
          <p>${siteName} &bull; Theo dõi truy cập, lượt vượt link và số key đã phát</p>
        </div>
      </div>

      <div class="actions">
        <a href="/" class="btn">&larr; Trang Lấy Key</a>
        <button type="button" class="btn" id="refreshBtn">Làm mới</button>
        <button type="button" class="btn btn-danger" id="logoutBtn">Đăng xuất</button>
      </div>
    </header>

    <section class="kpi-grid">
      <article class="kpi-card" style="--kpi-color: var(--cyan);">
        <div class="kpi-label"><span>Số người truy cập</span></div>
        <div class="kpi-value" id="kpiVisits">0</div>
        <div class="kpi-sub" id="kpiVisitsToday">Hôm nay: 0</div>
      </article>

      <article class="kpi-card" style="--kpi-color: var(--indigo);">
        <div class="kpi-label"><span>Lượt vượt link</span></div>
        <div class="kpi-value" id="kpiLinks">0</div>
        <div class="kpi-sub" id="kpiLinksToday">Hôm nay: 0</div>
      </article>

      <article class="kpi-card" style="--kpi-color: var(--emerald);">
        <div class="kpi-label"><span>Số key đã phát</span></div>
        <div class="kpi-value" id="kpiKeys">0</div>
        <div class="kpi-sub" id="kpiKeysToday">Hôm nay: 0</div>
      </article>

      <article class="kpi-card" style="--kpi-color: var(--amber);">
        <div class="kpi-label"><span>Tỷ lệ hoàn thành</span></div>
        <div class="kpi-value" id="kpiRate">0%</div>
        <div class="kpi-sub">Key phát / Lượt vượt link</div>
      </article>
    </section>

    <section class="main-grid">
      <div class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Biểu đồ 7 ngày gần nhất</h2>
          <div class="legend">
            <span class="legend-item"><span class="swatch" style="background: var(--cyan);"></span>Truy cập</span>
            <span class="legend-item"><span class="swatch" style="background: var(--indigo);"></span>Vượt link</span>
            <span class="legend-item"><span class="swatch" style="background: var(--emerald);"></span>Key đã phát</span>
          </div>
        </div>

        <div class="chart-area" id="chartArea"></div>
        <div class="day-summary">
          <span id="hoverHint">Di chuột vào cột để xem chi tiết từng ngày.</span>
          <span id="updatedAtText">Cập nhật: --</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2 class="panel-title">Hoạt động gần đây</h2>
          <span style="font-size: 0.76rem; color: var(--muted);">Tối đa 25 lượt mới nhất</span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Loại</th>
                <th>Chi tiết</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody id="activityBody"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="panel stock-panel">
      <div class="panel-head">
        <h2 class="panel-title">Cấu Hình API Key SiteTop</h2>
        <span class="pill ${hasSiteTopToken ? "st-ok" : "st-out"}" id="apiStatusPill">${hasSiteTopToken ? "Đang hoạt động" : "Chưa cấu hình"}</span>
      </div>

      <div class="api-meta">
        <span>Token hiện tại: <strong class="mono" id="currentTokenText" style="color: #67e8f9;">${sitetopTokenMasked}</strong></span>
        <span>&bull;</span>
        <span id="currentTokenSource">Nguồn: ${escapeHtml(sitetopSourceLabel)}</span>
      </div>

      <form class="api-form" id="apiTokenForm">
        <div class="api-input-wrap">
          <input type="password" class="api-input" id="sitetopTokenInput" placeholder="Dán API Token SiteTop mới vào đây..." autocomplete="off" />
          <button type="button" class="api-eye" id="toggleApiEye" aria-label="Hiện/ẩn token">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
            </svg>
          </button>
        </div>
        <button type="submit" class="btn btn-primary" id="saveTokenBtn">Lưu API Key</button>
        <button type="button" class="btn" id="testTokenBtn">Kiểm tra kết nối</button>
      </form>

      <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(148, 163, 184, 0.12);">
        <div style="font-size: 0.8rem; font-weight: 600; color: var(--muted); margin-bottom: 8px;">
          URL API Tạo Link Chung (dùng để đấu tool ngoài — hỗ trợ GET &amp; POST):
        </div>
        <div class="api-form">
          <input type="text" class="api-input" id="toolApiEndpoint" readonly style="flex: 1; min-width: 220px; padding-right: 12px; color: #67e8f9;" />
          <button type="button" class="btn" id="copyToolApiBtn">Sao chép URL API</button>
        </div>
      </div>
    </section>

    <section class="panel stock-panel">
      <div class="panel-head">
        <h2 class="panel-title">Thống Kê Kho Key Hiện Còn</h2>
        <span class="mono" style="font-size: 0.82rem; color: #67e8f9;" id="stockTotalLabel">Tổng: 0 key</span>
      </div>
      <div style="overflow-x: auto;">
        <table>
          <thead>
            <tr>
              <th>Loại Hack</th>
              <th>Định dạng Key</th>
              <th>Còn trong kho</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody id="stockBody"></tbody>
        </table>
      </div>
    </section>
  </div>

  <div class="toast" id="toast"></div>

  <script>
    (function () {
      let state = ${initialDataJson};

      const kpiVisits = document.getElementById("kpiVisits");
      const kpiLinks = document.getElementById("kpiLinks");
      const kpiKeys = document.getElementById("kpiKeys");
      const kpiRate = document.getElementById("kpiRate");
      const kpiVisitsToday = document.getElementById("kpiVisitsToday");
      const kpiLinksToday = document.getElementById("kpiLinksToday");
      const kpiKeysToday = document.getElementById("kpiKeysToday");
      const chartArea = document.getElementById("chartArea");
      const hoverHint = document.getElementById("hoverHint");
      const updatedAtText = document.getElementById("updatedAtText");
      const activityBody = document.getElementById("activityBody");
      const stockBody = document.getElementById("stockBody");
      const stockTotalLabel = document.getElementById("stockTotalLabel");
      const toastEl = document.getElementById("toast");

      const refreshBtn = document.getElementById("refreshBtn");
      const logoutBtn = document.getElementById("logoutBtn");
      const apiTokenForm = document.getElementById("apiTokenForm");
      const sitetopTokenInput = document.getElementById("sitetopTokenInput");
      const toggleApiEye = document.getElementById("toggleApiEye");
      const saveTokenBtn = document.getElementById("saveTokenBtn");
      const testTokenBtn = document.getElementById("testTokenBtn");
      const currentTokenText = document.getElementById("currentTokenText");
      const currentTokenSource = document.getElementById("currentTokenSource");
      const apiStatusPill = document.getElementById("apiStatusPill");
      const toolApiEndpoint = document.getElementById("toolApiEndpoint");
      const copyToolApiBtn = document.getElementById("copyToolApiBtn");

      if (toolApiEndpoint) {
        toolApiEndpoint.value = window.location.origin + "/api/create";
      }
      if (copyToolApiBtn && toolApiEndpoint) {
        copyToolApiBtn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(toolApiEndpoint.value);
            showToast("Đã sao chép URL API: " + toolApiEndpoint.value);
          } catch {
            toolApiEndpoint.select();
            document.execCommand("copy");
            showToast("Đã sao chép URL API!");
          }
        });
      }

      let toastTimer = null;
      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
      }

      function fmtNum(n) {
        return Number(n || 0).toLocaleString("vi-VN");
      }

      function fmtTime(ts) {
        if (!ts) return "--";
        return new Date(ts).toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });
      }

      function shortDate(isoDate) {
        const parts = isoDate.split("-");
        return parts.length === 3 ? parts[2] + "/" + parts[1] : isoDate;
      }

      function escapeText(str) {
        const div = document.createElement("div");
        div.textContent = String(str ?? "");
        return div.innerHTML;
      }

      function render() {
        const { stats, last7Days } = state;
        const today = last7Days[last7Days.length - 1] || { visits: 0, linkStarts: 0, keysIssued: 0 };

        kpiVisits.textContent = fmtNum(stats.totals.visits);
        kpiLinks.textContent = fmtNum(stats.totals.linkStarts);
        kpiKeys.textContent = fmtNum(stats.totals.keysIssued);

        kpiVisitsToday.textContent = "Hôm nay: " + fmtNum(today.visits);
        kpiLinksToday.textContent = "Hôm nay: " + fmtNum(today.linkStarts);
        kpiKeysToday.textContent = "Hôm nay: " + fmtNum(today.keysIssued);

        const rate = stats.totals.linkStarts > 0
          ? Math.min(100, Math.round((stats.totals.keysIssued / stats.totals.linkStarts) * 100))
          : 0;
        kpiRate.textContent = rate + "%";

        updatedAtText.textContent = "Cập nhật: " + fmtTime(stats.updatedAt);

        // Render 7-day bar chart
        const maxVal = Math.max(
          1,
          ...last7Days.flatMap((d) => [d.visits, d.linkStarts, d.keysIssued])
        );

        chartArea.innerHTML = "";
        for (const day of last7Days) {
          const col = document.createElement("div");
          col.className = "day-col";

          const vH = Math.round((day.visits / maxVal) * 100);
          const lH = Math.round((day.linkStarts / maxVal) * 100);
          const kH = Math.round((day.keysIssued / maxVal) * 100);

          const tip = shortDate(day.date) + ": " + fmtNum(day.visits) + " truy cập • " + fmtNum(day.linkStarts) + " vượt link • " + fmtNum(day.keysIssued) + " key";

          col.innerHTML =
            '<div class="bars">' +
              '<div class="bar bar-visits" style="height:' + vH + '%" title="' + escapeText(tip) + '"></div>' +
              '<div class="bar bar-links" style="height:' + lH + '%" title="' + escapeText(tip) + '"></div>' +
              '<div class="bar bar-keys" style="height:' + kH + '%" title="' + escapeText(tip) + '"></div>' +
            '</div>' +
            '<div class="day-label">' + escapeText(shortDate(day.date)) + '</div>';

          col.addEventListener("mouseenter", () => {
            hoverHint.textContent = tip;
          });
          chartArea.appendChild(col);
        }

        // Render stock table
        if (stockBody && stockTotalLabel) {
          const st = stats.stock || { sophia: 42, migul: 58, lq: 36 };
          const rows = [
            { name: "SophiaCheat", pill: "pill-sophia", fmt: "Sophia-Key-XXXXXXXXXXX", count: Number(st.sophia) || 0 },
            { name: "Key MiGul 1Day", pill: "pill-migul", fmt: "XXXXXXXXXX", count: Number(st.migul) || 0 },
            { name: "Key Liên Quân Chấp Tố", pill: "pill-lq", fmt: "ChapTo-xxxxxxxxxxxx", count: Number(st.lq) || 0 }
          ];
          const total = rows.reduce((a, r) => a + r.count, 0);
          stockTotalLabel.textContent = "Tổng: " + fmtNum(total) + " key";
          stockBody.innerHTML = rows
            .map((r) => {
              const cls = r.count === 0 ? "st-out" : r.count <= 15 ? "st-low" : "st-ok";
              const lbl = r.count === 0 ? "Hết key" : r.count <= 15 ? "Sắp hết" : "Còn hàng";
              return (
                "<tr>" +
                  '<td><span class="pill ' + r.pill + '">' + escapeText(r.name) + "</span></td>" +
                  '<td class="mono" style="color: var(--muted);">' + escapeText(r.fmt) + "</td>" +
                  '<td class="mono" style="font-weight: 700;">' + fmtNum(r.count) + "</td>" +
                  '<td><span class="pill ' + cls + '">' + lbl + "</span></td>" +
                "</tr>"
              );
            })
            .join("");
        }

        // Render activity log
        if (!stats.recent || stats.recent.length === 0) {
          activityBody.innerHTML =
            '<tr><td colspan="3" class="empty-state">Chưa có dữ liệu hoạt động.</td></tr>';
          return;
        }

        const badgeMap = {
          visit: '<span class="pill pill-visit">Truy cập</span>',
          link_start: '<span class="pill pill-link">Vượt link</span>',
          key_issued: '<span class="pill pill-key">Phát key</span>'
        };

        function getGameBadge(ev) {
          if (ev.game) {
            const g = ev.game.toLowerCase();
            if (g.includes("migul") || g.includes("ff")) {
              return '<span class="pill pill-migul">' + escapeText(ev.game) + "</span>";
            }
            if (g.includes("sophia")) {
              return '<span class="pill pill-sophia">' + escapeText(ev.game) + "</span>";
            }
            if (g.includes("lq") || g.includes("chấp tố") || g.includes("chapto")) {
              return '<span class="pill pill-lq">' + escapeText(ev.game) + "</span>";
            }
            return '<span class="pill pill-key">' + escapeText(ev.game) + "</span>";
          }
          return badgeMap[ev.type] || '<span class="pill">Khác</span>';
        }

        activityBody.innerHTML = stats.recent
          .map((ev) => {
            const badge = getGameBadge(ev);
            const detailHtml = ev.ip && ev.keyCode
              ? '<span class="log-ip">IP: ' + escapeText(ev.ip) + '</span><span class="log-key">' + escapeText(ev.keyCode) + "</span>"
              : escapeText(ev.detail);
            return (
              "<tr>" +
                "<td>" + badge + "</td>" +
                "<td>" + detailHtml + "</td>" +
                '<td class="mono" style="color: var(--muted); white-space: nowrap;">' + escapeText(fmtTime(ev.timestamp)) + "</td>" +
              "</tr>"
            );
          })
          .join("");
      }

      async function callApi(url, method, successMsg) {
        refreshBtn.disabled = true;
        try {
          const res = await fetch(url, { method, headers: { Accept: "application/json" } });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            throw new Error(data.message || "Thao tác thất bại");
          }
          state = { stats: data.stats, last7Days: data.last7Days };
          if (toggleApiEye && sitetopTokenInput) {
        toggleApiEye.addEventListener("click", () => {
          sitetopTokenInput.type = sitetopTokenInput.type === "password" ? "text" : "password";
        });
      }

      if (apiTokenForm && sitetopTokenInput && saveTokenBtn) {
        apiTokenForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const token = sitetopTokenInput.value.trim();
          if (!token) {
            showToast("Vui lòng dán API Token SiteTop mới.");
            return;
          }
          saveTokenBtn.disabled = true;
          try {
            const res = await fetch("/api/admin/sitetop-token", {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ token })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error(data.message || "Không thể lưu API Key.");
            }
            currentTokenText.textContent = data.maskedToken;
            currentTokenSource.textContent = "Nguồn: Đã lưu trong Admin";
            apiStatusPill.textContent = "Đang hoạt động";
            apiStatusPill.className = "pill st-ok";
            sitetopTokenInput.value = "";
            showToast("Đã cập nhật API Key SiteTop thành công!");
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Lỗi khi lưu API Key");
          } finally {
            saveTokenBtn.disabled = false;
          }
        });
      }

      if (testTokenBtn) {
        testTokenBtn.addEventListener("click", async () => {
          testTokenBtn.disabled = true;
          testTokenBtn.textContent = "Đang kiểm tra...";
          try {
            const res = await fetch("/api/admin/sitetop-test", {
              method: "POST",
              headers: { Accept: "application/json" }
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error(data.message || "Kết nối SiteTop thất bại.");
            }
            showToast("Kết nối SiteTop OK! Link thử: " + data.shortUrl);
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Lỗi kiểm tra kết nối");
          } finally {
            testTokenBtn.disabled = false;
            testTokenBtn.textContent = "Kiểm tra kết nối";
          }
        });
      }

      render();
          if (successMsg) showToast(successMsg);
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Đã xảy ra lỗi");
        } finally {
          refreshBtn.disabled = false;
        }
      }

      refreshBtn.addEventListener("click", () => callApi("/api/admin/stats", "GET", "Đã làm mới số liệu"));
      if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
          logoutBtn.disabled = true;
          try {
            await fetch("/api/admin/logout", { method: "POST" });
          } finally {
            window.location.href = "/admin";
          }
        });
      }

      if (toggleApiEye && sitetopTokenInput) {
        toggleApiEye.addEventListener("click", () => {
          sitetopTokenInput.type = sitetopTokenInput.type === "password" ? "text" : "password";
        });
      }

      if (apiTokenForm && sitetopTokenInput && saveTokenBtn) {
        apiTokenForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const token = sitetopTokenInput.value.trim();
          if (!token) {
            showToast("Vui lòng dán API Token SiteTop mới.");
            return;
          }
          saveTokenBtn.disabled = true;
          try {
            const res = await fetch("/api/admin/sitetop-token", {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ token })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error(data.message || "Không thể lưu API Key.");
            }
            currentTokenText.textContent = data.maskedToken;
            currentTokenSource.textContent = "Nguồn: Đã lưu trong Admin";
            apiStatusPill.textContent = "Đang hoạt động";
            apiStatusPill.className = "pill st-ok";
            sitetopTokenInput.value = "";
            showToast("Đã cập nhật API Key SiteTop thành công!");
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Lỗi khi lưu API Key");
          } finally {
            saveTokenBtn.disabled = false;
          }
        });
      }

      if (testTokenBtn) {
        testTokenBtn.addEventListener("click", async () => {
          testTokenBtn.disabled = true;
          testTokenBtn.textContent = "Đang kiểm tra...";
          try {
            const res = await fetch("/api/admin/sitetop-test", {
              method: "POST",
              headers: { Accept: "application/json" }
            });
            const data = await res.json();
            if (!res.ok || !data.ok) {
              throw new Error(data.message || "Kết nối SiteTop thất bại.");
            }
            showToast("Kết nối SiteTop OK! Link thử: " + data.shortUrl);
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Lỗi kiểm tra kết nối");
          } finally {
            testTokenBtn.disabled = false;
            testTokenBtn.textContent = "Kiểm tra kết nối";
          }
        });
      }

      render();
    })();
  </script>
</body>
</html>`;
}
