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
  windows: `<svg class="rz-ico" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5.55L10.35 4.5V11.6H3V5.55ZM11.4 4.35L21 3V11.6H11.4V4.35ZM3 12.6H10.35V19.7L3 18.65V12.6ZM11.4 12.6H21V21L11.4 19.65V12.6Z"/></svg>`,
  android: svgIcon('<path d="M5 10v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7H5Z"/><path d="M6 10a6 6 0 0 1 12 0"/><line x1="8.5" y1="5.2" x2="7" y2="3"/><line x1="15.5" y1="5.2" x2="17" y2="3"/><circle cx="9.5" cy="7.8" r="0.6" fill="currentColor"/><circle cx="14.5" cy="7.8" r="0.6" fill="currentColor"/>', 20),
  download: svgIcon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 16),
  copy: svgIcon('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 13),
  chevron: svgIcon('<polyline points="6 9 12 15 18 9"/>', 14),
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
  --ok: #22C55E;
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

/* ── Minimal 52px Topbar ── */
.rz-top {
  height: 52px;
  padding: 0 clamp(16px, 3vw, 32px);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.rz-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--display);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.rz-ver {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.rz-back {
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
  transition: border-color 0.14s, color 0.14s;
}
.rz-back:hover {
  border-color: var(--border-hi);
  color: var(--ink);
}

/* ── Centered Single-Screen Layout ── */
.rz-wrap {
  max-width: 820px;
  margin: 0 auto;
  padding: clamp(32px, 6vh, 64px) 20px 36px;
  display: flex;
  flex-direction: column;
  gap: 28px;
}
.rz-hero {
  text-align: center;
  max-width: 560px;
  margin: 0 auto;
}
.rz-title {
  margin: 0;
  font-family: var(--display);
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.12;
  color: var(--ink);
}
.rz-sub {
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-2);
}

/* ── 2 Clean Download Cards ── */
.rz-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
@media (max-width: 720px) {
  .rz-grid { grid-template-columns: 1fr; }
}
.rz-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.rz-card-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.rz-plat-ico {
  width: 42px;
  height: 42px;
  border-radius: 9px;
  background: var(--bg);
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
.rz-plat-meta {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.rz-btn {
  width: 100%;
  height: 44px;
  padding: 0 16px;
  border-radius: 8px;
  border: 1px solid var(--accent);
  background: var(--accent);
  color: #FFFFFF;
  font-family: var(--display);
  font-size: 14px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background 0.14s, border-color 0.14s;
}
.rz-btn:hover {
  background: var(--accent-hi);
  border-color: var(--accent-hi);
}
.rz-btn.disabled {
  opacity: 0.45;
  pointer-events: none;
}

.rz-steps {
  margin: 0;
  padding: 14px 0 0;
  border-top: 1px solid var(--border);
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 9px;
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
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
  margin-top: 1px;
}
.rz-steps strong { color: var(--ink); font-weight: 600; }

/* ── Collapsible Technical Details (Hidden by Default) ── */
.rz-details {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
}
.rz-details summary {
  list-style: none;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: var(--muted);
  user-select: none;
}
.rz-details summary::-webkit-details-marker { display: none; }
.rz-details summary:hover { color: var(--ink-2); }
.rz-details[open] summary {
  border-bottom: 1px solid var(--border);
  color: var(--ink-2);
}
.rz-details[open] .rz-chev { transform: rotate(180deg); }
.rz-chev { transition: transform 0.16s ease; }
.rz-details-body {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.rz-hash-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
}
.rz-hash-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ink-2);
}
.rz-hash-code {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
  word-break: break-all;
  user-select: all;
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
}
.rz-copy-btn:hover { border-color: var(--accent); color: var(--ink); }
.rz-copy-btn.is-ok { border-color: var(--ok); color: #86EFAC; }
.rz-meta-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
}
.rz-meta-foot a { color: #93C5FD; }
.rz-meta-foot a:hover { text-decoration: underline; }
`;

export const RAZRYV_CLIENT_SCRIPT = `
(function () {
  function copyText(text, btn) {
    if (!text) return;
    var done = function () {
      var orig = btn.getAttribute('data-orig-label') || 'Копировать';
      btn.setAttribute('data-orig-label', orig);
      btn.classList.add('is-ok');
      var span = btn.querySelector('span');
      if (span) span.textContent = 'Скопировано';
      setTimeout(function () {
        btn.classList.remove('is-ok');
        if (span) span.textContent = orig;
      }, 1600);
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
    var btn = target.closest('[data-copy-text]');
    if (btn) copyText(btn.getAttribute('data-copy-text') || '', btn);
  });
})();
`;

function formatBytesRu(bytes: number): string {
  return bytes.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function renderRazryvPage(options: RazryvPageOptions): string {
  const { version, windows, android } = options;
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Razryv v${escape(version)} — Скачать для Windows и Android</title>
<meta name="description" content="Razryv v${escape(version)} — лёгкая локальная утилита на Rust для сетевой диагностики (DNS/DoH/TLS/QUIC) и оптимизации TCP/TLS-соединений. Windows и Android.">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/razryv`)}">` : ''}
<meta name="theme-color" content="#111317">
<link rel="icon" type="image/svg+xml" href="${RAZRYV_FAVICON}">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<style>${RAZRYV_STYLE}</style>
</head>
<body>
<header class="rz-top">
  <a class="rz-brand" href="/razryv">
    ${ICONS.brand}
    <span>Razryv</span>
    <span class="rz-ver">v${escape(version)}</span>
  </a>
  <a class="rz-back" href="/apps">${ICONS.arrowLeft}<span>Все программы</span></a>
</header>

<main class="rz-wrap">
  <section class="rz-hero">
    <h1 class="rz-title">Razryv</h1>
    <p class="rz-sub">Лёгкая локальная утилита для сетевой диагностики и оптимизации TCP/TLS-соединений. Работает полностью на устройстве — без внешних серверов и телеметрии.</p>
  </section>

  <section class="rz-grid" aria-label="Скачать Razryv">
    <article class="rz-card" id="rzWinCard">
      <div class="rz-card-head">
        <div class="rz-plat-ico">${ICONS.windows}</div>
        <div>
          <h2 class="rz-plat-title">Windows</h2>
          <p class="rz-plat-meta">Windows 10 / 11 (64-bit) · ${escape(windows.sizeLabel)}</p>
        </div>
      </div>

      <a class="rz-btn${windows.available ? '' : ' disabled'}" href="${escape(windows.downloadUrl)}" download="${escape(windows.fileName)}">
        ${ICONS.download}<span>Скачать для Windows</span>
      </a>

      <ol class="rz-steps">
        <li><span class="rz-step-num">1</span><span>Скачай и открой <strong>razryv.exe</strong> — установка и права администратора не нужны.</span></li>
        <li><span class="rz-step-num">2</span><span>Нажми <strong>«Подключить»</strong>. Можно свернуть в трей или включить автозапуск.</span></li>
      </ol>
    </article>

    <article class="rz-card" id="rzAndroidCard">
      <div class="rz-card-head">
        <div class="rz-plat-ico">${ICONS.android}</div>
        <div>
          <h2 class="rz-plat-title">Android</h2>
          <p class="rz-plat-meta">Android 7 – 15 · без Root · ${escape(android.sizeLabel)}</p>
        </div>
      </div>

      <a class="rz-btn${android.available ? '' : ' disabled'}" href="${escape(android.downloadUrl)}" download="${escape(android.fileName)}">
        ${ICONS.download}<span>Скачать для Android</span>
      </a>

      <ol class="rz-steps">
        <li><span class="rz-step-num">1</span><span>Скачай и установи <strong>razryv-android.apk</strong> на телефон.</span></li>
        <li><span class="rz-step-num">2</span><span>Нажми <strong>«Подключить»</strong> и разреши системный запрос локального VPN.</span></li>
      </ol>
    </article>
  </section>

  <details class="rz-details" id="rzDetails">
    <summary>
      <span>Проверить файлы и SHA-256 (v${escape(version)})</span>
      <span class="rz-chev">${ICONS.chevron}</span>
    </summary>
    <div class="rz-details-body">
      <div class="rz-hash-row">
        <div class="rz-hash-head">
          <span><strong>${escape(windows.fileName)}</strong> · ${escape(windows.sizeLabel)} (${escape(formatBytesRu(windows.sizeBytes))} Б)</span>
          <button type="button" class="rz-copy-btn" data-copy-text="${escape(windows.sha256)}">${ICONS.copy}<span>Копировать</span></button>
        </div>
        <div class="rz-hash-code">SHA-256: ${escape(windows.sha256)}</div>
      </div>

      <div class="rz-hash-row">
        <div class="rz-hash-head">
          <span><strong>${escape(android.fileName)}</strong> · ${escape(android.sizeLabel)} (${escape(formatBytesRu(android.sizeBytes))} Б)</span>
          <button type="button" class="rz-copy-btn" data-copy-text="${escape(android.sha256)}">${ICONS.copy}<span>Копировать</span></button>
        </div>
        <div class="rz-hash-code">SHA-256: ${escape(android.sha256)}</div>
      </div>

      <div class="rz-meta-foot">
        <span>MIT · «как есть» (AS-IS) · без телеметрии и корневых сертификатов · SmartScreen: «Подробнее → Выполнить» · Android: dev.razryv.app (v2+v3)</span>
        <a href="/api/razryv/release" target="_blank" rel="noopener noreferrer">release.json</a>
      </div>
      <p class="rz-meta-foot" style="margin:0;font-family:var(--body);line-height:1.45">Программа предназначена для диагностики связности и локальной оптимизации TCP/TLS. Пользователь самостоятельно отвечает за соблюдение законодательства своей юрисдикции.</p>
    </div>
  </details>
</main>
<script>${RAZRYV_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
