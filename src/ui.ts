import {
  computeLiveKeyMetrics,
  DEFAULT_STOCK_ANCHOR_MS,
  MAX_KEY_STOCK,
  normalizeStockAnchor,
  STOCK_CYCLE_MS,
  StockAnchor,
} from "./stats";

export interface ActiveKeyView {
  key: string;
  gameName?: string;
  createdAt: number;
  expiresAt: number;
}

export interface StockCounts {
  sophia: number;
  migul: number;
  lq: number;
}

export interface PageRenderOptions {
  siteName: string;
  durationHours: number;
  activeKey: ActiveKeyView | null;
  stock: StockCounts;
  stockAnchor?: StockAnchor;
  errorCode: string | null;
  justClaimed: boolean;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getErrorMessage(code: string | null): string | null {
  switch (code) {
    case "missing":
      return "Thiếu mã xác thực. Vui lòng bấm nút Lấy Key để bắt đầu lại.";
    case "invalid":
      return "Liên kết nhận key không hợp lệ hoặc đã bị chỉnh sửa.";
    case "expired":
      return "Phiên vượt link đã hết hạn (quá 15 phút). Vui lòng lấy link mới.";
    case "session":
      return "Phiên nhận key không khớp hoặc liên kết này đã được sử dụng. Hãy mở bằng đúng trình duyệt bạn vừa bấm Lấy Key.";
    case "too_fast":
      return "Phát hiện truy cập quá nhanh. Vui lòng hoàn thành bước vượt link SiteTop bình thường.";
    case "config":
      return "Hệ thống chưa được cấu hình đủ biến bảo mật (SITETOP_API_TOKEN / SIGNING_SECRET).";
    default:
      return null;
  }
}

function formatHms(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function renderHomePage(options: PageRenderOptions): string {
  const siteName = escapeHtml(options.siteName);
  const errorMessage = getErrorMessage(options.errorCode);
  const hasKey = options.activeKey !== null;
  const serverNow = Date.now();
  const normalizedAnchor = normalizeStockAnchor(options.stockAnchor);
  const live = computeLiveKeyMetrics(serverNow, normalizedAnchor);
  const gameCounts = live.claimed;
  const liveStock = live.stock;
  const initialRestockHms = formatHms(live.nextRestockAt - serverNow);
  const liveConfigJson = JSON.stringify({
    anchor: normalizedAnchor,
    serverNow,
    cycleMs: STOCK_CYCLE_MS,
    maxStock: MAX_KEY_STOCK,
    defaultAnchorMs: DEFAULT_STOCK_ANCHOR_MS,
  }).replace(/</g, "\\u003c");

  const keySectionHtml = options.activeKey
    ? `
      <div class="status-pill status-success">
        <span class="dot"></span>
        ${options.justClaimed ? "Vượt link thành công! Đây là Key của bạn" : "Key của bạn đang hoạt động"}
      </div>

      <div class="key-box">
        <div class="key-label">${escapeHtml(options.activeKey.gameName ? `KEY ${options.activeKey.gameName.toUpperCase()} CỦA BẠN` : "KEY GAME CỦA BẠN")}</div>
        <div class="key-value" id="gameKeyText">${escapeHtml(options.activeKey.key)}</div>
        <div class="key-actions">
          <button type="button" class="btn btn-primary" id="copyBtn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            <span id="copyBtnText">Sao chép Key</span>
          </button>
          <button type="button" class="btn btn-ghost" id="newKeyBtn">
            Lấy key khác
          </button>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <span class="meta-label">Thời gian còn lại</span>
          <span class="meta-value mono" id="countdownText" data-expires="${options.activeKey.expiresAt}">--:--:--</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Hết hạn lúc</span>
          <span class="meta-value" id="expiresAtText" data-expires="${options.activeKey.expiresAt}">--</span>
        </div>
      </div>
    `
    : `
      <div class="status-pill status-idle">
        <span class="dot"></span>
        Miễn phí &bull; Hạn sử dụng ${options.durationHours} giờ
      </div>

      <div class="selector-group" role="radiogroup" aria-label="Chọn loại key game">
        <div class="selector-head">
          <div class="selector-label">CHỌN LOẠI KEY</div>
          <div class="restock-note" title="Hệ thống tự động cộng thêm key mới sau mỗi 12 giờ">
            Bổ sung key sau <span class="mono" id="restockCountdown">${initialRestockHms}</span>
          </div>
        </div>
        <div class="game-options" id="gameOptions">
          <label class="game-option selected" data-game="sophia">
            <input type="radio" name="gameId" value="sophia" checked />
            <span class="game-dot" style="background: #a855f7;"></span>
            <span class="game-info">
              <span class="game-name">SophiaCheat</span>
              <span class="game-badges">
                <span class="game-count" data-claimed="sophia">${gameCounts.sophia} đã lấy</span>
                <span class="stock-pill ${liveStock.sophia === 0 ? "st-out" : liveStock.sophia <= 15 ? "st-low" : "st-ok"}" data-stock="sophia">${liveStock.sophia === 0 ? "Hết key" : `Kho: ${liveStock.sophia} key`}</span>
              </span>
            </span>
            <span class="game-check" aria-hidden="true"></span>
          </label>

          <label class="game-option" data-game="migul">
            <input type="radio" name="gameId" value="migul" />
            <span class="game-dot" style="background: #06b6d4;"></span>
            <span class="game-info">
              <span class="game-name">Key MiGul 1Day</span>
              <span class="game-badges">
                <span class="game-count" data-claimed="migul">${gameCounts.migul} đã lấy</span>
                <span class="stock-pill ${liveStock.migul === 0 ? "st-out" : liveStock.migul <= 15 ? "st-low" : "st-ok"}" data-stock="migul">${liveStock.migul === 0 ? "Hết key" : `Kho: ${liveStock.migul} key`}</span>
              </span>
            </span>
            <span class="game-check" aria-hidden="true"></span>
          </label>

          <label class="game-option" data-game="lq">
            <input type="radio" name="gameId" value="lq" />
            <span class="game-dot" style="background: #10b981;"></span>
            <span class="game-info">
              <span class="game-name">Key Liên Quân Chấp Tố</span>
              <span class="game-badges">
                <span class="game-count" data-claimed="lq">${gameCounts.lq} đã lấy</span>
                <span class="stock-pill ${liveStock.lq === 0 ? "st-out" : liveStock.lq <= 15 ? "st-low" : "st-ok"}" data-stock="lq">${liveStock.lq === 0 ? "Hết key" : `Kho: ${liveStock.lq} key`}</span>
              </span>
            </span>
            <span class="game-check" aria-hidden="true"></span>
          </label>
        </div>
      </div>

      <div class="steps">
        <div class="step">
          <div class="step-num">1</div>
          <div class="step-body">
            <div class="step-title">Bấm nút Lấy Key</div>
            <div class="step-desc">Hệ thống tạo liên kết rút gọn qua SiteTop cho phiên của bạn.</div>
          </div>
        </div>
        <div class="step">
          <div class="step-num">2</div>
          <div class="step-body">
            <div class="step-title">Hoàn thành vượt link</div>
            <div class="step-desc">Làm theo hướng dẫn trên SiteTop để quay lại trang nhận key tự động.</div>
          </div>
        </div>
      </div>

      <div id="clientError" class="alert alert-error hidden" role="alert"></div>

      <button type="button" class="btn btn-primary btn-lg" id="startBtn">
        <span class="btn-spinner hidden" id="startSpinner"></span>
        <span id="startBtnText">Lấy Key Ngay (Vượt Link)</span>
      </button>

      <div id="manualLinkWrap" class="manual-link hidden">
        Nếu không tự chuyển hướng, bấm vào đây:
        <a id="manualLink" href="#" rel="noopener noreferrer">Mở link SiteTop &rarr;</a>
      </div>
    `;

  const errorBannerHtml = errorMessage
    ? `<div class="alert alert-error" role="alert">${escapeHtml(errorMessage)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${siteName} — Vượt Link Nhận Key</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #070b14;
      --card: rgba(15, 23, 42, 0.82);
      --border: rgba(148, 163, 184, 0.16);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #06b6d4;
      --accent-2: #6366f1;
      --success: #10b981;
      --danger: #f43f5e;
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

    .container {
      width: 100%;
      max-width: 480px;
    }

    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 32px 28px;
      backdrop-filter: blur(18px);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 22px;
    }

    .brand-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 24px rgba(6, 182, 212, 0.35);
      flex-shrink: 0;
    }

    .brand h1 {
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: 0.02em;
      line-height: 1.2;
    }

    .brand p {
      font-size: 0.84rem;
      color: var(--muted);
      margin-top: 2px;
    }

    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 0.82rem;
      font-weight: 600;
      padding: 7px 13px;
      border-radius: 999px;
      margin-bottom: 20px;
    }

    .status-idle {
      background: rgba(6, 182, 212, 0.12);
      color: #67e8f9;
      border: 1px solid rgba(6, 182, 212, 0.25);
    }

    .status-success {
      background: rgba(16, 185, 129, 0.12);
      color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.28);
    }

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
      box-shadow: 0 0 10px currentColor;
    }

    .selector-group {
      margin-bottom: 18px;
    }

    .selector-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }

    .selector-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: var(--muted);
    }

    .restock-note {
      font-size: 0.73rem;
      color: var(--muted);
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .restock-note .mono {
      color: #67e8f9;
      font-weight: 700;
    }

    @keyframes badgePulse {
      0% { transform: scale(1); }
      40% { transform: scale(1.07); filter: brightness(1.25); }
      100% { transform: scale(1); }
    }

    .badge-pulse {
      animation: badgePulse 0.45s ease;
    }

    .game-options {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .game-option {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 14px;
      background: rgba(30, 41, 59, 0.52);
      border: 1px solid rgba(148, 163, 184, 0.14);
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
    }

    .game-option input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }

    .game-option:hover {
      border-color: rgba(6, 182, 212, 0.4);
      background: rgba(30, 41, 59, 0.76);
    }

    .game-option.selected {
      border-color: rgba(6, 182, 212, 0.75);
      background: rgba(6, 182, 212, 0.11);
      box-shadow: 0 0 0 1px rgba(6, 182, 212, 0.25), 0 8px 20px rgba(6, 182, 212, 0.12);
    }

    .game-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 10px currentColor;
    }

    .game-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
    }

    .game-name {
      font-size: 0.94rem;
      font-weight: 700;
      color: var(--text);
    }

    .game-badges {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-top: 4px;
    }

    .game-count, .stock-pill {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      font-size: 0.72rem;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 999px;
      white-space: nowrap;
    }

    .game-count {
      color: #67e8f9;
      background: rgba(6, 182, 212, 0.12);
      border: 1px solid rgba(6, 182, 212, 0.25);
    }

    .st-ok {
      color: #6ee7b7;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.28);
    }

    .st-low {
      color: #fcd34d;
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.3);
    }

    .st-out {
      color: #fda4af;
      background: rgba(244, 63, 94, 0.14);
      border: 1px solid rgba(244, 63, 94, 0.3);
    }

    .game-check {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      border: 2px solid rgba(148, 163, 184, 0.4);
      position: relative;
      flex-shrink: 0;
    }

    .game-option.selected .game-check {
      border-color: var(--accent);
      background: var(--accent);
    }

    .game-option.selected .game-check::after {
      content: "";
      position: absolute;
      inset: 4px;
      border-radius: 50%;
      background: #ffffff;
    }

    .steps {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 24px;
    }

    .step {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 13px 14px;
      border-radius: 14px;
      background: rgba(30, 41, 59, 0.55);
      border: 1px solid rgba(148, 163, 184, 0.1);
    }

    .step-num {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: rgba(6, 182, 212, 0.16);
      color: #67e8f9;
      font-weight: 700;
      font-size: 0.85rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .step-title {
      font-size: 0.92rem;
      font-weight: 600;
      margin-bottom: 2px;
    }

    .step-desc {
      font-size: 0.82rem;
      color: var(--muted);
      line-height: 1.45;
    }

    .key-box {
      background: rgba(2, 6, 23, 0.72);
      border: 1px solid rgba(6, 182, 212, 0.35);
      border-radius: 16px;
      padding: 20px 18px;
      text-align: center;
      margin-bottom: 16px;
      box-shadow: 0 0 28px rgba(6, 182, 212, 0.12);
    }

    .key-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: var(--muted);
      margin-bottom: 10px;
    }

    .key-value {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
      font-size: 1.32rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #67e8f9;
      word-break: break-all;
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(6, 182, 212, 0.08);
      border: 1px dashed rgba(6, 182, 212, 0.35);
      margin-bottom: 16px;
      user-select: all;
    }

    .key-actions {
      display: flex;
      gap: 10px;
    }

    .key-actions .btn-primary {
      flex: 1;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .meta-item {
      background: rgba(30, 41, 59, 0.5);
      border: 1px solid rgba(148, 163, 184, 0.1);
      border-radius: 12px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .meta-label {
      font-size: 0.75rem;
      color: var(--muted);
    }

    .meta-value {
      font-size: 0.9rem;
      font-weight: 600;
    }

    .mono {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      color: #6ee7b7;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      border: none;
      border-radius: 12px;
      font-family: inherit;
      font-size: 0.94rem;
      font-weight: 600;
      padding: 12px 18px;
      cursor: pointer;
      transition: transform 0.14s ease, box-shadow 0.14s ease, opacity 0.14s ease, background 0.14s ease;
    }

    .btn:active { transform: scale(0.98); }
    .btn:disabled { opacity: 0.65; cursor: not-allowed; }

    .btn-lg {
      width: 100%;
      padding: 14px 20px;
      font-size: 1rem;
    }

    .btn-primary {
      color: #ffffff;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      box-shadow: 0 10px 26px rgba(6, 182, 212, 0.28);
    }

    .btn-primary:hover:not(:disabled) {
      box-shadow: 0 12px 32px rgba(6, 182, 212, 0.42);
      filter: brightness(1.06);
    }

    .btn-ghost {
      color: var(--text);
      background: rgba(148, 163, 184, 0.12);
      border: 1px solid rgba(148, 163, 184, 0.2);
    }

    .btn-ghost:hover:not(:disabled) {
      background: rgba(148, 163, 184, 0.2);
    }

    .btn-spinner {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #ffffff;
      animation: spin 0.75s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .alert {
      padding: 12px 14px;
      border-radius: 12px;
      font-size: 0.85rem;
      line-height: 1.45;
      margin-bottom: 16px;
    }

    .alert-error {
      background: rgba(244, 63, 94, 0.12);
      border: 1px solid rgba(244, 63, 94, 0.32);
      color: #fda4af;
    }

    .manual-link {
      margin-top: 14px;
      text-align: center;
      font-size: 0.84rem;
      color: var(--muted);
    }

    .manual-link a {
      color: #67e8f9;
      font-weight: 600;
      text-decoration: none;
    }

    .manual-link a:hover { text-decoration: underline; }

    .footer {
      text-align: center;
      margin-top: 16px;
      font-size: 0.78rem;
      color: var(--muted);
    }

    .hidden { display: none !important; }

    @media (max-width: 440px) {
      .card { padding: 24px 18px; }
      .key-value { font-size: 1.1rem; }
      .key-actions { flex-direction: column; }
      .meta-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <main class="container">
    <section class="card">
      <header class="brand">
        <div class="brand-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
          </svg>
        </div>
        <div>
          <h1>${siteName}</h1>
          <p>Hệ thống vượt link nhận key tự động</p>
        </div>
      </header>

      ${errorBannerHtml}
      ${keySectionHtml}
    </section>

    <footer class="footer">
      ${siteName} &bull; SiteTop Link &bull; <a href="/admin" style="color: #67e8f9; text-decoration: none;">Admin</a>
    </footer>
  </main>

  <script>
    (function () {
      const hasKey = ${hasKey ? "true" : "false"};

      if (!hasKey) {
        const liveCfg = ${liveConfigJson};
        const clockOffsetMs = liveCfg.serverNow - Date.now();
        const restockCountdownEl = document.getElementById("restockCountdown");
        const prevRenderedStock = { sophia: -1, migul: -1, lq: -1 };

        function hashUnit32(a, b, c) {
          let h = 2166136261 >>> 0;
          h = Math.imul(h ^ (a >>> 0), 16777619);
          h = Math.imul(h ^ (b >>> 0), 16777619);
          h = Math.imul(h ^ (c >>> 0), 16777619);
          h ^= h >>> 16;
          h = Math.imul(h, 2246822507);
          h ^= h >>> 13;
          return (h >>> 0) / 4294967296;
        }

        function computeCycleTotalDrain(startStock, restockAdd, h) {
          if (startStock <= 5) return Math.max(0, startStock - 2);
          const maxEnd = Math.max(4, Math.min(42, liveCfg.maxStock - restockAdd));
          const minEnd = Math.max(2, Math.min(12, maxEnd - 4));
          const minDrain = Math.max(1, startStock - maxEnd);
          const maxDrain = Math.max(minDrain, startStock - minEnd);
          const desired = Math.round(restockAdd * (0.92 + 0.16 * h));
          return Math.min(maxDrain, Math.max(minDrain, desired));
        }

        function simulateGameStockAt(gameSeed, initialStock, restockAdd, anchorMs, nowMs) {
          const elapsedMs = Math.max(0, nowMs - anchorMs);
          const currentCycle = Math.floor(elapsedMs / liveCfg.cycleMs);
          const offsetMs = elapsedMs % liveCfg.cycleMs;
          const simStart = Math.max(0, currentCycle - 2048);

          let cycleStartStock = initialStock;
          for (let c = simStart; c < currentCycle; c++) {
            const drain = computeCycleTotalDrain(cycleStartStock, restockAdd, hashUnit32(gameSeed, c, 1));
            const endStock = Math.max(0, cycleStartStock - drain);
            cycleStartStock = Math.min(liveCfg.maxStock, endStock + restockAdd);
          }

          const currentTotalDrain = computeCycleTotalDrain(
            cycleStartStock,
            restockAdd,
            hashUnit32(gameSeed, currentCycle, 1)
          );

          let drainedSoFar = 0;
          if (currentTotalDrain > 0 && offsetMs > 0) {
            const slotMs = liveCfg.cycleMs / currentTotalDrain;
            const slot = Math.min(currentTotalDrain - 1, Math.floor(offsetMs / slotMs));
            const dropAtMs = (slot + 0.12 + 0.76 * hashUnit32(gameSeed, currentCycle, 100 + slot)) * slotMs;
            drainedSoFar = offsetMs >= dropAtMs ? slot + 1 : slot;
          }

          const stock = Math.max(0, cycleStartStock - drainedSoFar);
          const baseClaimed = 14 + Math.floor(hashUnit32(gameSeed, currentCycle, 2) * 18);
          const claimed = baseClaimed + (cycleStartStock - stock);
          return { stock, claimed };
        }

        function formatHmsClient(ms) {
          const totalSec = Math.max(0, Math.floor(ms / 1000));
          const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
          const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
          const s = String(totalSec % 60).padStart(2, "0");
          return h + ":" + m + ":" + s;
        }

        function updateGameBadge(id, stock, claimed) {
          const stockEl = document.querySelector('[data-stock="' + id + '"]');
          const claimedEl = document.querySelector('[data-claimed="' + id + '"]');
          if (claimedEl) {
            claimedEl.textContent = claimed + " đã lấy";
          }
          if (stockEl) {
            stockEl.textContent = stock === 0 ? "Hết key" : "Kho: " + stock + " key";
            stockEl.classList.remove("st-ok", "st-low", "st-out");
            stockEl.classList.add(stock === 0 ? "st-out" : stock <= 15 ? "st-low" : "st-ok");
            if (prevRenderedStock[id] !== -1 && prevRenderedStock[id] !== stock) {
              stockEl.classList.remove("badge-pulse");
              void stockEl.offsetWidth;
              stockEl.classList.add("badge-pulse");
              if (claimedEl) {
                claimedEl.classList.remove("badge-pulse");
                void claimedEl.offsetWidth;
                claimedEl.classList.add("badge-pulse");
              }
            }
          }
          prevRenderedStock[id] = stock;
        }

        function tickLiveKeyMetrics() {
          const nowMs = Date.now() + clockOffsetMs;
          const anchor = liveCfg.anchor;
          const anchorMs = anchor.updatedAt <= nowMs ? anchor.updatedAt : liveCfg.defaultAnchorMs;
          const elapsedMs = Math.max(0, nowMs - anchorMs);
          const currentCycle = Math.floor(elapsedMs / liveCfg.cycleMs);
          const nextRestockAt = anchorMs + (currentCycle + 1) * liveCfg.cycleMs;

          if (restockCountdownEl) {
            restockCountdownEl.textContent = formatHmsClient(nextRestockAt - nowMs);
          }

          const s = simulateGameStockAt(101, anchor.stock.sophia, anchor.restockAdd.sophia, anchorMs, nowMs);
          const m = simulateGameStockAt(202, anchor.stock.migul, anchor.restockAdd.migul, anchorMs, nowMs);
          const l = simulateGameStockAt(303, anchor.stock.lq, anchor.restockAdd.lq, anchorMs, nowMs);

          updateGameBadge("sophia", s.stock, s.claimed);
          updateGameBadge("migul", m.stock, m.claimed);
          updateGameBadge("lq", l.stock, l.claimed);
        }

        tickLiveKeyMetrics();
        setInterval(tickLiveKeyMetrics, 1000);

        const startBtn = document.getElementById("startBtn");
        const startSpinner = document.getElementById("startSpinner");
        const startBtnText = document.getElementById("startBtnText");
        const clientError = document.getElementById("clientError");
        const manualLinkWrap = document.getElementById("manualLinkWrap");
        const manualLink = document.getElementById("manualLink");
        const gameOptionLabels = document.querySelectorAll(".game-option");

        gameOptionLabels.forEach((label) => {
          label.addEventListener("click", () => {
            gameOptionLabels.forEach((el) => el.classList.remove("selected"));
            label.classList.add("selected");
            const radio = label.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;
          });
        });

        if (startBtn) {
          startBtn.addEventListener("click", async () => {
            clientError.classList.add("hidden");
            manualLinkWrap.classList.add("hidden");
            startBtn.disabled = true;
            startSpinner.classList.remove("hidden");
            startBtnText.textContent = "Đang tạo link SiteTop...";

            const checkedRadio = document.querySelector('input[name="gameId"]:checked');
            const gameId = checkedRadio ? checkedRadio.value : "sophia";

            try {
              const res = await fetch("/api/start", {
                method: "POST",
                headers: {
                  "Accept": "application/json",
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({ gameId })
              });
              const data = await res.json();

              if (!res.ok || !data.ok || !data.shortUrl) {
                throw new Error(data.message || "Không thể tạo link rút gọn. Vui lòng thử lại.");
              }

              manualLink.href = data.shortUrl;
              manualLinkWrap.classList.remove("hidden");
              startBtnText.textContent = "Đang chuyển hướng...";
              window.location.href = data.shortUrl;
            } catch (err) {
              clientError.textContent = err instanceof Error ? err.message : "Đã xảy ra lỗi.";
              clientError.classList.remove("hidden");
              startBtn.disabled = false;
              startSpinner.classList.add("hidden");
              startBtnText.textContent = "Lấy Key Ngay (Vượt Link)";
            }
          });
        }
        return;
      }

      // Copy key button
      const copyBtn = document.getElementById("copyBtn");
      const copyBtnText = document.getElementById("copyBtnText");
      const gameKeyText = document.getElementById("gameKeyText");
      const newKeyBtn = document.getElementById("newKeyBtn");

      if (copyBtn && gameKeyText) {
        copyBtn.addEventListener("click", async () => {
          const text = gameKeyText.textContent.trim();
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(text);
            } else {
              const ta = document.createElement("textarea");
              ta.value = text;
              ta.style.position = "fixed";
              ta.style.opacity = "0";
              document.body.appendChild(ta);
              ta.select();
              document.execCommand("copy");
              document.body.removeChild(ta);
            }
            copyBtnText.textContent = "Đã sao chép!";
            setTimeout(() => {
              copyBtnText.textContent = "Sao chép Key";
            }, 2000);
          } catch {
            copyBtnText.textContent = "Hãy bôi đen để copy";
          }
        });
      }

      if (newKeyBtn) {
        newKeyBtn.addEventListener("click", async () => {
          newKeyBtn.disabled = true;
          try {
            await fetch("/api/reset", { method: "POST" });
          } finally {
            window.location.href = "/";
          }
        });
      }

      // Countdown & formatted expiry
      const countdownEl = document.getElementById("countdownText");
      const expiresAtEl = document.getElementById("expiresAtText");
      if (countdownEl && expiresAtEl) {
        const expiresAt = Number(countdownEl.dataset.expires || "0");
        if (expiresAt > 0) {
          expiresAtEl.textContent = new Date(expiresAt).toLocaleString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
          });

          const tick = () => {
            const diff = Math.max(0, expiresAt - Date.now());
            if (diff <= 0) {
              countdownEl.textContent = "Đã hết hạn";
              setTimeout(() => window.location.reload(), 1200);
              return;
            }
            const totalSec = Math.floor(diff / 1000);
            const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
            const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
            const s = String(totalSec % 60).padStart(2, "0");
            countdownEl.textContent = h + ":" + m + ":" + s;
          };

          tick();
          setInterval(tick, 1000);
        }
      }
    })();
  </script>
</body>
</html>`;
}
