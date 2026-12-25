import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';

export interface RazryvArtifactInfo {
  readonly id: 'windows' | 'android';
  readonly platformTitle: string;
  readonly platformBadge: string;
  readonly fileName: string;
  readonly downloadUrl: string;
  readonly contentType: string;
  readonly version: string;
  readonly available: boolean;
  readonly sizeBytes: number;
  readonly sizeLabel: string;
  readonly sha256: string;
  readonly requirements: string;
  readonly extraMeta?: string;
}

export interface RazryvPageOptions {
  readonly version: string;
  readonly windows: RazryvArtifactInfo;
  readonly android: RazryvArtifactInfo;
  readonly publicBaseUrl?: string | null | undefined;
}

function svgIcon(paths: string, size = 16): string {
  return `<svg class="rz-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  brand: `<svg class="rz-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" stroke="#3B82F6" stroke-width="1.75"/><path d="M13.5 6.5L8.5 13h4l-2 4.5 5-6.5h-4l2-4.5Z" fill="#3B82F6"/></svg>`,
  windows: `<svg class="rz-ico" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5.55L10.35 4.5V11.6H3V5.55ZM11.4 4.35L21 3V11.6H11.4V4.35ZM3 12.6H10.35V19.7L3 18.65V12.6ZM11.4 12.6H21V21L11.4 19.65V12.6Z"/></svg>`,
  android: svgIcon('<path d="M5 10v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7H5Z"/><path d="M6 10a6 6 0 0 1 12 0"/><line x1="8.5" y1="5.2" x2="7" y2="3"/><line x1="15.5" y1="5.2" x2="17" y2="3"/><circle cx="9.5" cy="7.8" r="0.6" fill="currentColor"/><circle cx="14.5" cy="7.8" r="0.6" fill="currentColor"/>', 18),
  download: svgIcon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 16),
  copy: svgIcon('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 14),
  check: svgIcon('<polyline points="20 6 9 17 4 12"/>', 14),
  shield: svgIcon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>', 15),
  terminal: svgIcon('<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>', 15),
  sliders: svgIcon('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>', 15),
  activity: svgIcon('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>', 15),
  link: svgIcon('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', 14),
  arrowLeft: svgIcon('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 14),
};

const RAZRYV_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#111317"/><rect x="3" y="3" width="26" height="26" rx="5" fill="#1A1E26" stroke="#29303D" stroke-width="1.5"/><path d="M18.2 7.5L10.8 17h5.4l-2.4 7.5 7.4-9.5h-5.4l2.4-7.5Z" fill="#3B82F6"/></svg>`,
)}`;

const RAZRYV_STYLE = `
:root {
  --bg: #111317;
  --surface: #1A1E26;
  --surface-2: #212733;
  --border: #29303D;
  --border-hi: #374151;
  --ink: #F3F4F6;
  --ink-2: #B8C0CC;
  --muted: #828D9E;
  --accent: #3B82F6;
  --accent-hi: #2563EB;
  --accent-soft: rgba(59, 130, 246, 0.12);
  --accent-border: rgba(59, 130, 246, 0.36);
  --ok: #22C55E;
  --ok-soft: rgba(34, 197, 94, 0.12);
  --warn: #F59E0B;
  --display: 'Manrope', 'Inter', system-ui, -apple-system, sans-serif;
  --body: 'Inter', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--body);
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; }
.rz-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }
#gigaAiWidgetRoot { display: none !important; }

/* ── Topbar (52px, slate flat, zero noise) ── */
.rz-top {
  position: sticky;
  top: 0;
  z-index: 30;
  height: 52px;
  padding: 0 clamp(16px, 3vw, 32px);
  background: rgba(17, 19, 23, 0.94);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.rz-top-l, .rz-top-r {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.rz-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-family: var(--display);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.rz-ver-pill {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding: 2px 7px;
  border-radius: 6px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-border);
  color: #93C5FD;
}
.rz-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.rz-nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--surface);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-2);
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.rz-nav-link:hover {
  border-color: var(--border-hi);
  background: var(--surface-2);
  color: var(--ink);
}

/* ── Main Container ── */
.rz-wrap {
  max-width: 1120px;
  margin: 0 auto;
  padding: 24px clamp(16px, 3vw, 32px) 48px;
}

/* ── Hero Header ── */
.rz-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border);
  margin-bottom: 20px;
}
.rz-hero-main { max-width: 720px; }
.rz-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #93C5FD;
  margin-bottom: 8px;
}
.rz-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ok);
}
.rz-title {
  margin: 0;
  font-family: var(--display);
  font-size: clamp(26px, 3.2vw, 34px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.12;
  color: var(--ink);
}
.rz-sub {
  margin: 8px 0 0;
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--ink-2);
}
.rz-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 14px;
}
.rz-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--ink-2);
}
.rz-hero-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* ── Primary 2-Column Download Grid ── */
.rz-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}
@media (max-width: 860px) {
  .rz-grid { grid-template-columns: 1fr; }
}
.rz-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.rz-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.rz-plat-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.rz-plat-ico {
  width: 40px;
  height: 40px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--accent);
  display: grid;
  place-items: center;
  flex: 0 0 auto;
}
.rz-plat-title {
  margin: 0;
  font-family: var(--display);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.rz-plat-sub {
  margin: 2px 0 0;
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--muted);
}
.rz-badge {
  flex: 0 0 auto;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--ink-2);
}
.rz-badge.ok {
  background: var(--ok-soft);
  border-color: rgba(34, 197, 94, 0.34);
  color: #86EFAC;
}

/* Stats Grid */
.rz-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.rz-stat {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px 10px;
}
.rz-stat-k {
  font-family: var(--mono);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.rz-stat-v {
  margin-top: 3px;
  font-family: var(--mono);
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Primary Action Row */
.rz-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.rz-btn-pri {
  flex: 1 1 210px;
  height: 42px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid #3B82F6;
  background: var(--accent);
  color: #FFFFFF;
  font-family: var(--display);
  font-size: 13.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background 0.14s, border-color 0.14s;
}
.rz-btn-pri:hover {
  background: var(--accent-hi);
  border-color: var(--accent-hi);
}
.rz-btn-pri.disabled {
  opacity: 0.45;
  pointer-events: none;
}
.rz-btn-sec {
  height: 42px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--ink-2);
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.rz-btn-sec:hover {
  border-color: var(--border-hi);
  background: var(--surface-2);
  color: var(--ink);
}

/* SHA-256 Checksum Box */
.rz-hash-box {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.rz-hash-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.rz-hash-lbl {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.rz-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 11px;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s;
}
.rz-copy-btn:hover {
  border-color: var(--accent);
  color: var(--ink);
}
.rz-copy-btn.is-ok {
  border-color: rgba(34, 197, 94, 0.45);
  color: #86EFAC;
}
.rz-hash-val {
  font-family: var(--mono);
  font-size: 11.5px;
  line-height: 1.45;
  color: #CBD5E1;
  word-break: break-all;
  user-select: all;
}
.rz-hash-meta {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
}

/* Launch Steps */
.rz-steps-title {
  margin: 0;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.rz-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.rz-steps li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--ink-2);
}
.rz-step-num {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border-radius: 5px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: #93C5FD;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
  margin-top: 1px;
}
.rz-steps strong { color: var(--ink); font-weight: 600; }
.rz-steps code {
  font-family: var(--mono);
  font-size: 11.5px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--ink);
}

/* ── Lower Info Section (Architecture + 5 Presets) ── */
.rz-sec-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}
@media (max-width: 860px) {
  .rz-sec-grid { grid-template-columns: 1fr; }
}
.rz-sec-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 12px;
  font-family: var(--display);
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
}
.rz-sec-head .rz-ico { color: var(--accent); }
.rz-feat-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rz-feat {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
}
.rz-feat b {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}
.rz-feat span {
  display: block;
  margin-top: 3px;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--muted);
}

/* Presets Table */
.rz-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
.rz-table th, .rz-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}
.rz-table th {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
}
.rz-table tr:last-child td { border-bottom: 0; }
.rz-table td:first-child {
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
}
.rz-table code {
  font-family: var(--mono);
  font-size: 11px;
  color: #93C5FD;
}

/* Verify Command Box */
.rz-cli-box {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 11px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.rz-cli-code {
  font-family: var(--mono);
  font-size: 12px;
  color: #CBD5E1;
  overflow-x: auto;
  white-space: nowrap;
}

/* Footer */
.rz-foot {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--muted);
}
.rz-foot a { color: var(--ink-2); }
.rz-foot a:hover { color: var(--ink); }
`;

export const RAZRYV_CLIENT_SCRIPT = `
(function () {
  function copyText(text, btn) {
    if (!text) return;
    var done = function () {
      var orig = btn.getAttribute('data-orig-label') || btn.textContent;
      btn.setAttribute('data-orig-label', orig);
      btn.classList.add('is-ok');
      var span = btn.querySelector('span');
      if (span) span.textContent = 'Скопировано';
      else btn.textContent = 'Скопировано';
      setTimeout(function () {
        btn.classList.remove('is-ok');
        if (span) span.textContent = orig;
        else btn.textContent = orig;
      }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      cb();
    } catch (e) {}
  }

  document.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!target || !target.closest) return;
    var copyBtn = target.closest('[data-copy-text]');
    if (copyBtn) {
      copyText(copyBtn.getAttribute('data-copy-text') || '', copyBtn);
      return;
    }
    var urlBtn = target.closest('[data-copy-rel-url]');
    if (urlBtn) {
      var rel = urlBtn.getAttribute('data-copy-rel-url') || '';
      var full = window.location.origin + rel;
      copyText(full, urlBtn);
    }
  });
})();
`;

function formatBytesRu(bytes: number): string {
  return bytes.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function renderRazryvPage(options: RazryvPageOptions): string {
  const { version, windows, android } = options;
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');
  const verifyWinCmd = `Get-FileHash .\\${windows.fileName} -Algorithm SHA256`;

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Razryv v${escape(version)} — Windows &amp; Android</title>
<meta name="description" content="Razryv v${escape(version)} — нативный DPI-bypass на Rust для Windows 10/11 (x64, portable без прав админа) и Android 7.0–15 (arm64-v8a, no-root VpnService).">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/razryv`)}">` : ''}
<meta name="theme-color" content="#111317">
<link rel="icon" type="image/svg+xml" href="${RAZRYV_FAVICON}">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<style>${RAZRYV_STYLE}</style>
</head>
<body>
<header class="rz-top">
  <div class="rz-top-l">
    <a class="rz-brand" href="/razryv">
      ${ICONS.brand}
      <span>Razryv</span>
      <span class="rz-ver-pill">v${escape(version)}</span>
    </a>
  </div>
  <div class="rz-top-r">
    <nav class="rz-nav" aria-label="Навигация">
      <a class="rz-nav-link" href="/apps">${ICONS.arrowLeft}<span>Все утилиты</span></a>
      <a class="rz-nav-link" href="/games"><span>Игры</span></a>
      <a class="rz-nav-link" href="/search"><span>Поиск</span></a>
      <a class="rz-nav-link" href="/ai"><span>Giga AI</span></a>
    </nav>
  </div>
</header>

<main class="rz-wrap">
  <section class="rz-hero">
    <div class="rz-hero-main">
      <div class="rz-eyebrow"><span class="rz-dot"></span><span>Релиз v${escape(version)} · Rust Native</span></div>
      <h1 class="rz-title">Razryv — нативный DPI-bypass без консоли</h1>
      <p class="rz-sub">Современный аналог zapret / winws на Rust с простым интерфейсом на 2 экрана («Подключение» в 1 клик + «Диагностика» с автоподбором режима). Сложные параметры скрыты в «Расширенном режиме».</p>
      <div class="rz-chips">
        <span class="rz-chip">Windows: без драйвера и админа</span>
        <span class="rz-chip">Android: VpnService без Root</span>
        <span class="rz-chip">Portable · 1 файл</span>
        <span class="rz-chip">SHA-256 верификация</span>
      </div>
    </div>
    <div class="rz-hero-meta">
      <a class="rz-nav-link" href="/api/razryv/release" target="_blank" rel="noopener noreferrer">${ICONS.terminal}<span>JSON-манифест</span></a>
    </div>
  </section>

  <section class="rz-grid" aria-label="Загрузки Razryv v${escape(version)}">
    <!-- Windows x64 Card -->
    <article class="rz-card" id="rzWinCard">
      <div class="rz-card-head">
        <div class="rz-plat-wrap">
          <div class="rz-plat-ico">${ICONS.windows}</div>
          <div>
            <h2 class="rz-plat-title">${escape(windows.platformTitle)}</h2>
            <p class="rz-plat-sub">${escape(windows.fileName)} · ${escape(windows.platformBadge)}</p>
          </div>
        </div>
        <span class="rz-badge${windows.available ? ' ok' : ''}">${windows.available ? 'Доступно' : 'Нет файла'}</span>
      </div>

      <div class="rz-stats">
        <div class="rz-stat">
          <div class="rz-stat-k">Версия</div>
          <div class="rz-stat-v">v${escape(windows.version)}</div>
        </div>
        <div class="rz-stat">
          <div class="rz-stat-k">Размер</div>
          <div class="rz-stat-v" title="${escape(formatBytesRu(windows.sizeBytes))} байт">${escape(windows.sizeLabel)}</div>
        </div>
        <div class="rz-stat">
          <div class="rz-stat-k">Права админа</div>
          <div class="rz-stat-v">Не нужны</div>
        </div>
      </div>

      <div class="rz-actions">
        <a class="rz-btn-pri${windows.available ? '' : ' disabled'}" href="${escape(windows.downloadUrl)}" download="${escape(windows.fileName)}">
          ${ICONS.download}<span>Скачать ${escape(windows.fileName)}</span>
        </a>
        <button type="button" class="rz-btn-sec" data-copy-rel-url="${escape(windows.downloadUrl)}" title="Скопировать прямую ссылку">
          ${ICONS.link}<span>Ссылка</span>
        </button>
      </div>

      <div class="rz-hash-box">
        <div class="rz-hash-top">
          <span class="rz-hash-lbl">SHA-256 · ${escape(formatBytesRu(windows.sizeBytes))} Б</span>
          <button type="button" class="rz-copy-btn" data-copy-text="${escape(windows.sha256)}">${ICONS.copy}<span>Копировать</span></button>
        </div>
        <div class="rz-hash-val">${escape(windows.sha256)}</div>
        <div class="rz-hash-meta">${escape(windows.requirements)}</div>
      </div>

      <p class="rz-steps-title">Быстрый запуск на Windows</p>
      <ol class="rz-steps">
        <li><span class="rz-step-num">1</span><span>Скачай <code>${escape(windows.fileName)}</code> в любую папку (портативный 1 файл, установка не нужна).</span></li>
        <li><span class="rz-step-num">2</span><span>Запусти и нажми <strong>«Подключить»</strong> — работает в user-mode через локальный HTTP/SOCKS5 прокси с безопасным авто-откатом системного прокси Windows.</span></li>
        <li><span class="rz-step-num">3</span><span>По желанию включи фоновый автозапуск в системном трее, а для UDP/QUIC/Discord Voice в <strong>Расширенном режиме</strong> доступен драйвер <code>WinDivert 2.2.2</code>.</span></li>
      </ol>
    </article>

    <!-- Android APK Card -->
    <article class="rz-card" id="rzAndroidCard">
      <div class="rz-card-head">
        <div class="rz-plat-wrap">
          <div class="rz-plat-ico">${ICONS.android}</div>
          <div>
            <h2 class="rz-plat-title">${escape(android.platformTitle)}</h2>
            <p class="rz-plat-sub">${escape(android.fileName)} · ${escape(android.platformBadge)}</p>
          </div>
        </div>
        <span class="rz-badge${android.available ? ' ok' : ''}">${android.available ? 'Доступно' : 'Нет файла'}</span>
      </div>

      <div class="rz-stats">
        <div class="rz-stat">
          <div class="rz-stat-k">Версия</div>
          <div class="rz-stat-v">v${escape(android.version)}</div>
        </div>
        <div class="rz-stat">
          <div class="rz-stat-k">Размер</div>
          <div class="rz-stat-v" title="${escape(formatBytesRu(android.sizeBytes))} байт">${escape(android.sizeLabel)}</div>
        </div>
        <div class="rz-stat">
          <div class="rz-stat-k">Root-права</div>
          <div class="rz-stat-v">Не нужны</div>
        </div>
      </div>

      <div class="rz-actions">
        <a class="rz-btn-pri${android.available ? '' : ' disabled'}" href="${escape(android.downloadUrl)}" download="${escape(android.fileName)}">
          ${ICONS.download}<span>Скачать ${escape(android.fileName)}</span>
        </a>
        <button type="button" class="rz-btn-sec" data-copy-rel-url="${escape(android.downloadUrl)}" title="Скопировать прямую ссылку на APK">
          ${ICONS.link}<span>Ссылка</span>
        </button>
      </div>

      <div class="rz-hash-box">
        <div class="rz-hash-top">
          <span class="rz-hash-lbl">SHA-256 · ${escape(formatBytesRu(android.sizeBytes))} Б</span>
          <button type="button" class="rz-copy-btn" data-copy-text="${escape(android.sha256)}">${ICONS.copy}<span>Копировать</span></button>
        </div>
        <div class="rz-hash-val">${escape(android.sha256)}</div>
        <div class="rz-hash-meta">${escape(android.extraMeta ?? android.requirements)}</div>
      </div>

      <p class="rz-steps-title">Быстрый запуск на Android</p>
      <ol class="rz-steps">
        <li><span class="rz-step-num">1</span><span>Скачай и открой <code>${escape(android.fileName)}</code> на смартфоне (разреши установку из этого источника).</span></li>
        <li><span class="rz-step-num">2</span><span>Открой Razryv и нажми <strong>«Подключить»</strong>.</span></li>
        <li><span class="rz-step-num">3</span><span>Подтверди системный запрос локального <code>VpnService</code> — весь трафик обрабатывается локально на Rust-ядре (<code>smoltcp</code> + TLS Record Split + встроенный DoH).</span></li>
      </ol>
    </article>
  </section>

  <section class="rz-sec-grid">
    <div class="rz-card">
      <h3 class="rz-sec-head">${ICONS.sliders}<span>Просто по умолчанию, мощно при необходимости</span></h3>
      <div class="rz-feat-list">
        <div class="rz-feat">
          <b>2 главных экрана без перегруза</b>
          <span>«Подключение» в 1 клик с выбором одного из 5 понятных режимов + «Диагностика» с проверкой доступности и автоматическим подбором лучшего режима.</span>
        </div>
        <div class="rz-feat">
          <b>Безопасная работа на Windows</b>
          <span>Режим по умолчанию без WinDivert и прав администратора, тихий фоновый трей, Single-Instance и crash-safe откат системного прокси (WM_ENDSESSION + backup).</span>
        </div>
        <div class="rz-feat">
          <b>Расширенный режим по переключателю</b>
          <span>Редактор стратегий, импорт флагов winws / general.bat, Hostlist / AutoHostlist / IP-CIDR, Dry-Run лаборатория пакетов и опциональный WinDivert 2.2.2 с SHA-256 проверкой.</span>
        </div>
      </div>
    </div>

    <div class="rz-card">
      <h3 class="rz-sec-head">${ICONS.activity}<span>5 встроенных режимов (Windows &amp; Android)</span></h3>
      <table class="rz-table">
        <thead>
          <tr><th>Режим</th><th>Пресет</th><th>Как работает</th></tr>
        </thead>
        <tbody>
          <tr><td>Оптимальный</td><td><code>general-balanced</code></td><td>TLS record split (midsld) + TCP split, HTTP hostcase, Smart DoH</td></tr>
          <tr><td>Стандартный</td><td><code>tls-record-split</code></td><td>Чистое разбиение TLS ClientHello и HTTP Split</td></tr>
          <tr><td>Усиленный</td><td><code>aggressive-tspu</code></td><td>3-частный TLS split + pacing 2 мс (в драйвере FakeDisorder)</td></tr>
          <tr><td>Универсальный</td><td><code>fake-tls-auto</code></td><td>TLS split по границе SNI (sniext+1) + TCP split</td></tr>
          <tr><td>Игровой</td><td><code>game-safe</code></td><td>Строго HostlistOnly без лишней нагрузки на игровой трафик</td></tr>
        </tbody>
      </table>
      <div class="rz-cli-box">
        <span class="rz-cli-code">${escape(verifyWinCmd)}</span>
        <button type="button" class="rz-copy-btn" data-copy-text="${escape(verifyWinCmd)}">${ICONS.copy}<span>Проверка хэша</span></button>
      </div>
    </div>
  </section>

  <footer class="rz-foot">
    <span>Razryv v${escape(version)} · Windows x64 Portable + Android arm64-v8a APK · API 24–34 (dev.razryv.app)</span>
    <span><a href="/apps">Каталог GigaSuite</a> · ${escape(SERVER_CREDIT)}</span>
  </footer>
</main>
<script>${RAZRYV_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
