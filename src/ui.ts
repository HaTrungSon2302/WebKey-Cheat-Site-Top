import { FREEFIRE_SUB_GAMES, GAME_BY_ID, ROOT_GAMES, type GameKeyId } from "./games";
import type { StockAnchor } from "./stats";

export interface ActiveKeyView {
  key: string;
  gameId?: GameKeyId;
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
  stock?: StockCounts;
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

export function renderHomePage(options: PageRenderOptions): string {
  const siteName = escapeHtml(options.siteName);
  const errorMessage = getErrorMessage(options.errorCode);
  const hasKey = options.activeKey !== null;

  const activeGameAvatar =
    options.activeKey?.gameId && options.activeKey.gameId in GAME_BY_ID
      ? GAME_BY_ID[options.activeKey.gameId].avatar
      : null;

  const freeFireGame = GAME_BY_ID.freefire;

  const rootGameOptionsHtml = ROOT_GAMES.map((game) => {
    const isFreeFire = game.id === "freefire";
    const isDefault = game.id === "lienquan";
    return `
          <label class="game-option${isDefault ? " selected" : ""}${isFreeFire ? " has-submenu" : ""}" data-game="${game.id}" data-label="${escapeHtml(game.label.toLowerCase())}">
            <input type="radio" name="gameId" value="${game.id}"${isDefault ? " checked" : ""} />
            <img class="game-avatar" src="${game.avatar}" alt="${escapeHtml(game.label)}" width="32" height="32" />
            <span class="game-info">
              <span class="game-name">${escapeHtml(game.label)}</span>
              ${isFreeFire ? `<span class="game-subhint">${FREEFIRE_SUB_GAMES.length} loại key &rsaquo;</span>` : ""}
            </span>
            ${isFreeFire ? `<span class="game-arrow" aria-hidden="true">&rsaquo;</span>` : `<span class="game-check" aria-hidden="true"></span>`}
          </label>`;
  }).join("\n");

  const ffSubOptionsHtml = FREEFIRE_SUB_GAMES.map(
    (game) => `
          <label class="game-option ff-sub-option" data-game="${game.id}" data-label="${escapeHtml(game.label.toLowerCase())}">
            <input type="radio" name="gameId" value="${game.id}" />
            <img class="game-avatar" src="${game.avatar}" alt="${escapeHtml(game.label)}" width="32" height="32" />
            <span class="game-info">
              <span class="game-name">${escapeHtml(game.label)}</span>
            </span>
            <span class="game-check" aria-hidden="true"></span>
          </label>`,
  ).join("\n");

  const keySectionHtml = options.activeKey
    ? `
      <div class="status-pill status-success">
        <span class="dot"></span>
        ${options.justClaimed ? "Vượt link thành công! Đây là Key của bạn" : "Key của bạn đang hoạt động"}
      </div>

      <div class="key-box">
        <div class="key-header">
          ${activeGameAvatar ? `<img class="key-avatar" src="${activeGameAvatar}" alt="${escapeHtml(options.activeKey.gameName || "Game")}" width="28" height="28" />` : ""}
          <div class="key-label">${escapeHtml(options.activeKey.gameName ? `KEY ${options.activeKey.gameName.toUpperCase()} CỦA BẠN` : "KEY GAME CỦA BẠN")}</div>
        </div>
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

      <div class="selector-group" id="rootGameSelector" role="radiogroup" aria-label="Chọn loại key game">
        <div class="selector-head">
          <div class="selector-label">CHỌN LOẠI KEY (${ROOT_GAMES.length} GAME)</div>
          <input type="search" id="gameSearchInput" class="game-search" placeholder="Tìm game..." autocomplete="off" />
        </div>
        <div class="game-options" id="gameOptions">
${rootGameOptionsHtml}
        </div>
      </div>

      <div class="selector-group hidden" id="ffSubSelector" role="radiogroup" aria-label="Chọn loại key Free Fire">
        <div class="selector-head ff-head">
          <div class="ff-head-left">
            <button type="button" class="back-btn" id="ffBackBtn">&larr; Quay lại</button>
            <img class="ff-head-avatar" src="${freeFireGame.avatar}" alt="Free Fire" width="22" height="22" />
            <div class="selector-label">FREE FIRE (${FREEFIRE_SUB_GAMES.length} LOẠI)</div>
          </div>
          <input type="search" id="ffSearchInput" class="game-search" placeholder="Tìm loại FF..." autocomplete="off" />
        </div>
        <div class="game-options" id="ffOptions">
${ffSubOptionsHtml}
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
      max-width: 580px;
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
      gap: 10px;
      margin-bottom: 10px;
    }

    .selector-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      color: var(--muted);
      white-space: nowrap;
    }

    .game-search {
      width: 170px;
      max-width: 52%;
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 9px;
      color: var(--text);
      font-family: inherit;
      font-size: 0.78rem;
      padding: 6px 10px;
      outline: none;
      transition: border-color 0.15s ease;
    }

    .game-search:focus {
      border-color: rgba(6, 182, 212, 0.7);
    }

    .game-options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      max-height: 332px;
      overflow-y: auto;
      padding-right: 4px;
    }

    .game-options::-webkit-scrollbar {
      width: 5px;
    }

    .game-options::-webkit-scrollbar-track {
      background: rgba(15, 23, 42, 0.4);
      border-radius: 999px;
    }

    .game-options::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.28);
      border-radius: 999px;
    }

    .game-option {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 13px;
      background: rgba(30, 41, 59, 0.52);
      border: 1px solid rgba(148, 163, 184, 0.14);
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
      min-width: 0;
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
      background: rgba(6, 182, 212, 0.12);
      box-shadow: 0 0 0 1px rgba(6, 182, 212, 0.25), 0 6px 16px rgba(6, 182, 212, 0.12);
    }

    .game-avatar {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid rgba(148, 163, 184, 0.22);
      background: rgba(15, 23, 42, 0.9);
    }

    .key-header {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 10px;
    }

    .key-header .key-label {
      margin-bottom: 0;
    }

    .key-avatar {
      width: 28px;
      height: 28px;
      border-radius: 7px;
      object-fit: cover;
      border: 1px solid rgba(6, 182, 212, 0.35);
    }

    .game-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }

    .game-name {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .game-subhint {
      font-size: 0.7rem;
      font-weight: 600;
      color: #67e8f9;
      opacity: 0.9;
    }

    .game-arrow {
      font-size: 1.25rem;
      line-height: 1;
      color: #67e8f9;
      font-weight: 700;
      flex-shrink: 0;
      padding: 0 2px;
    }

    .ff-head {
      flex-wrap: wrap;
    }

    .ff-head-left {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .ff-head-avatar {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      object-fit: cover;
      border: 1px solid rgba(6, 182, 212, 0.35);
    }

    .back-btn {
      background: rgba(148, 163, 184, 0.14);
      border: 1px solid rgba(148, 163, 184, 0.24);
      color: var(--text);
      font-family: inherit;
      font-size: 0.74rem;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease;
    }

    .back-btn:hover {
      background: rgba(6, 182, 212, 0.18);
      border-color: rgba(6, 182, 212, 0.5);
    }

    @media (max-width: 480px) {
      .game-options {
        grid-template-columns: 1fr;
      }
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
        const startBtn = document.getElementById("startBtn");
        const startSpinner = document.getElementById("startSpinner");
        const startBtnText = document.getElementById("startBtnText");
        const clientError = document.getElementById("clientError");
        const manualLinkWrap = document.getElementById("manualLinkWrap");
        const manualLink = document.getElementById("manualLink");
        const rootGameSelector = document.getElementById("rootGameSelector");
        const ffSubSelector = document.getElementById("ffSubSelector");
        const ffBackBtn = document.getElementById("ffBackBtn");
        const rootOptionLabels = document.querySelectorAll("#gameOptions .game-option");
        const ffOptionLabels = document.querySelectorAll("#ffOptions .game-option");
        const allOptionLabels = document.querySelectorAll(".game-option");
        const gameSearchInput = document.getElementById("gameSearchInput");
        const ffSearchInput = document.getElementById("ffSearchInput");
        let lastNonFfGameId = "lienquan";

        function selectOptionLabel(label) {
          allOptionLabels.forEach((el) => el.classList.remove("selected"));
          label.classList.add("selected");
          const radio = label.querySelector('input[type="radio"]');
          if (radio) radio.checked = true;
        }

        rootOptionLabels.forEach((label) => {
          label.addEventListener("click", (e) => {
            const gid = label.dataset.game || "";
            if (gid === "freefire") {
              e.preventDefault();
              if (rootGameSelector) rootGameSelector.classList.add("hidden");
              if (ffSubSelector) ffSubSelector.classList.remove("hidden");
              const currentFf = document.querySelector("#ffOptions .game-option.selected") || ffOptionLabels[0];
              if (currentFf) selectOptionLabel(currentFf);
              return;
            }
            lastNonFfGameId = gid || "lienquan";
            selectOptionLabel(label);
          });
        });

        ffOptionLabels.forEach((label) => {
          label.addEventListener("click", () => {
            selectOptionLabel(label);
          });
        });

        if (ffBackBtn) {
          ffBackBtn.addEventListener("click", () => {
            if (ffSubSelector) ffSubSelector.classList.add("hidden");
            if (rootGameSelector) rootGameSelector.classList.remove("hidden");
            const restore =
              document.querySelector('#gameOptions .game-option[data-game="' + lastNonFfGameId + '"]') ||
              rootOptionLabels[0];
            if (restore) selectOptionLabel(restore);
          });
        }

        if (gameSearchInput) {
          gameSearchInput.addEventListener("input", () => {
            const q = gameSearchInput.value.trim().toLowerCase();
            rootOptionLabels.forEach((label) => {
              const name = (label.dataset.label || "").toLowerCase();
              label.classList.toggle("hidden", q !== "" && !name.includes(q));
            });
          });
        }

        if (ffSearchInput) {
          ffSearchInput.addEventListener("input", () => {
            const q = ffSearchInput.value.trim().toLowerCase();
            ffOptionLabels.forEach((label) => {
              const name = (label.dataset.label || "").toLowerCase();
              label.classList.toggle("hidden", q !== "" && !name.includes(q));
            });
          });
        }

        if (startBtn) {
          startBtn.addEventListener("click", async () => {
            clientError.classList.add("hidden");
            manualLinkWrap.classList.add("hidden");
            startBtn.disabled = true;
            startSpinner.classList.remove("hidden");
            startBtnText.textContent = "Đang tạo link SiteTop...";

            const checkedRadio = document.querySelector('input[name="gameId"]:checked');
            const gameId = checkedRadio ? checkedRadio.value : "lienquan";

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
