import { escape } from '../render.js';

export interface CurioArtifactInfo {
  readonly fileName: string;
  readonly downloadUrl: string;
  readonly version: string;
  readonly available: boolean;
  readonly sizeBytes: number;
  readonly sizeLabel: string;
  readonly sha256: string;
}

export interface CurioPageOptions {
  readonly version: string;
  readonly windows: CurioArtifactInfo;
  readonly publicBaseUrl?: string | null | undefined;
}

function svgIcon(paths: string, size = 16): string {
  return `<svg class="cl-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  brand: `<svg class="cl-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" stroke="#3B82F6" stroke-width="1.75"/><circle cx="12" cy="12" r="4.5" stroke="#3B82F6" stroke-width="1.75"/><circle cx="12" cy="12" r="1.5" fill="#22C55E"/></svg>`,
  windows: `<svg class="cl-ico" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5.55L10.35 4.5V11.6H3V5.55ZM11.4 4.35L21 3V11.6H11.4V4.35ZM3 12.6H10.35V19.7L3 18.65V12.6ZM11.4 12.6H21V21L11.4 19.65V12.6Z"/></svg>`,
  download: svgIcon('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 16),
  copy: svgIcon('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 13),
  chevron: svgIcon('<polyline points="6 9 12 15 18 9"/>', 14),
  arrowLeft: svgIcon('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 14),
};

const CURIO_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#111317"/><rect x="3" y="3" width="26" height="26" rx="5" fill="#1A1E26" stroke="#29303D" stroke-width="1.5"/><circle cx="16" cy="16" r="6" fill="none" stroke="#3B82F6" stroke-width="2"/><circle cx="16" cy="16" r="2" fill="#22C55E"/></svg>`,
)}`;

const CURIO_STYLE = `
:root {
  --bg: #111317;
  --surface: #1A1E26;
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
.cl-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }
#gigaAiWidgetRoot { display: none !important; }

.cl-top {
  height: 52px;
  padding: 0 clamp(16px, 3vw, 32px);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.cl-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--display);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.cl-ver {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background: var(--surface);
}
.cl-back {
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
.cl-back:hover { border-color: var(--border-hi); color: var(--ink); }

.cl-wrap {
  max-width: 780px;
  margin: 0 auto;
  padding: clamp(28px, 5vh, 52px) 20px 36px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.cl-hero {
  text-align: center;
  max-width: 600px;
  margin: 0 auto;
}
.cl-title {
  margin: 0;
  font-family: var(--display);
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.12;
}
.cl-sub {
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-2);
}

.cl-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.cl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.cl-plat {
  display: flex;
  align-items: center;
  gap: 12px;
}
.cl-plat-ico {
  width: 42px;
  height: 42px;
  border-radius: 9px;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--accent);
  display: grid;
  place-items: center;
}
.cl-plat-title {
  margin: 0;
  font-family: var(--display);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.cl-plat-meta {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.cl-btn {
  height: 44px;
  padding: 0 22px;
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
.cl-btn:hover { background: var(--accent-hi); border-color: var(--accent-hi); }
.cl-btn.disabled { opacity: 0.45; pointer-events: none; }

.cl-pillars {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
@media (max-width: 680px) {
  .cl-pillars { grid-template-columns: 1fr; }
}
.cl-pillar {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 11px 12px;
}
.cl-pillar b {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}
.cl-pillar span {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
}

.cl-steps {
  margin: 0;
  padding: 14px 0 0;
  border-top: 1px solid var(--border);
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cl-steps li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--ink-2);
}
.cl-step-num {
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
.cl-steps strong { color: var(--ink); font-weight: 600; }

.cl-details {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
}
.cl-details summary {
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
.cl-details summary::-webkit-details-marker { display: none; }
.cl-details summary:hover { color: var(--ink-2); }
.cl-details[open] summary { border-bottom: 1px solid var(--border); color: var(--ink-2); }
.cl-details[open] .cl-chev { transform: rotate(180deg); }
.cl-chev { transition: transform 0.16s ease; }
.cl-details-body {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cl-hash-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--bg);
  border: 1px solid var(--border);
}
.cl-hash-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ink-2);
}
.cl-hash-code {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
  word-break: break-all;
  user-select: all;
}
.cl-copy-btn {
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
.cl-copy-btn:hover { border-color: var(--accent); color: var(--ink); }
.cl-copy-btn.is-ok { border-color: var(--ok); color: #86EFAC; }
.cl-meta-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
}
.cl-meta-foot a { color: #93C5FD; }
.cl-meta-foot a:hover { text-decoration: underline; }
`;

export const CURIO_CLIENT_SCRIPT = `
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
      navigator.clipboard.writeText(text).then(done).catch(function () {});
    }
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

export function renderCurioPage(options: CurioPageOptions): string {
  const { version, windows } = options;
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Curio Lens v${escape(version)} — Big Data советник закупа, скаут лобби и мета Deadlock</title>
<meta name="description" content="Curio Lens v${escape(version)} — нативный Rust-советник контр-закупа Deadlock: скаут лобби 6v6 с контр-слотами, 3-шаговый план, быстрый Ctrl+K, аудит билда, личная мета, калибратор CV и оверлей.">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/curio`)}">` : ''}
<meta name="theme-color" content="#111317">
<link rel="icon" type="image/svg+xml" href="${CURIO_FAVICON}">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<style>${CURIO_STYLE}</style>
</head>
<body>
<header class="cl-top">
  <a class="cl-brand" href="/curio">
    ${ICONS.brand}
    <span>Curio Lens</span>
    <span class="cl-ver">v${escape(version)}</span>
  </a>
  <a class="cl-back" href="/apps">${ICONS.arrowLeft}<span>Все программы</span></a>
</header>

<main class="cl-wrap">
  <section class="cl-hero">
    <h1 class="cl-title">Curio Lens</h1>
    <p class="cl-sub">Big Data советник закупа для Deadlock: скаут лобби 6v6 с контр-слотами, 3-шаговый маршрут, быстрый Ctrl+K, разбор билдов, личная мета и click-through оверлей.</p>
  </section>

  <section class="cl-card">
    <div class="cl-head">
      <div class="cl-plat">
        <div class="cl-plat-ico">${ICONS.windows}</div>
        <div>
          <h2 class="cl-plat-title">Windows 10 / 11 (64-bit)</h2>
          <p class="cl-plat-meta">Portable · 1 файл · ${escape(windows.sizeLabel)} · 100% VAC-safe</p>
        </div>
      </div>
      <a class="cl-btn${windows.available ? '' : ' disabled'}" href="${escape(windows.downloadUrl)}" download="${escape(windows.fileName)}">
        ${ICONS.download}<span>Скачать curio-lens.exe</span>
      </a>
    </div>

    <div class="cl-pillars">
      <div class="cl-pillar">
        <b>Скаут лобби 6v6 и контр-план</b>
        <span>Оценивает угрозы врагов (7 тиров), показывает 4-осевой профиль урона, топ-3 контр-слота и 3-шаговый маршрут 1 → 2 → 3.</span>
      </div>
      <div class="cl-pillar">
        <b>Лаборатория: Ctrl+K и WR(t)</b>
        <span>Мгновенный поиск героев и слотов по Ctrl+K, фильтры по бюджету, вкладки 1–4, пресеты фаз и интерактивный график WR(t).</span>
      </div>
      <div class="cl-pillar">
        <b>Профиль: аудит и личная мета</b>
        <span>Поминутный разбор покупок с фильтрами побед/поражений, сравнение с хай-эло метой и переход к билду героя в 1 клик.</span>
      </div>
      <div class="cl-pillar">
        <b>Калибратор CV, оверлей и апдейтер</b>
        <span>3-шаговая авто-подгонка ROI, оверлей с полосой готовности слота #1 (F8 / F9), автозапуск в трей и 1-клик SHA-256 апдейтер.</span>
      </div>
    </div>

    <ol class="cl-steps">
      <li><span class="cl-step-num">1</span><span>Скачай и запусти <strong>curio-lens.exe</strong> — portable-файл без прав администратора; автозапуск в трей и апдейтер встроены.</span></li>
      <li><span class="cl-step-num">2</span><span>В запущенном Deadlock матч и <strong>«Скаут лобби»</strong> подтянутся сами; нажми <strong>F9</strong> для оверлея поверх Borderless Windowed.</span></li>
      <li><span class="cl-step-num">3</span><span>Жми <strong>Tab</strong> / <strong>F10</strong> для скана слотов, <strong>F8</strong> — для пина и 1-клик покупок, <strong>1–4</strong> и <strong>Ctrl+K</strong> — для быстрой навигации в окне.</span></li>
    </ol>
  </section>

  <details class="cl-details">
    <summary>
      <span>Проверить файл и SHA-256 (v${escape(version)})</span>
      <span class="cl-chev">${ICONS.chevron}</span>
    </summary>
    <div class="cl-details-body">
      <div class="cl-hash-row">
        <div class="cl-hash-head">
          <span><strong>${escape(windows.fileName)}</strong> · ${escape(windows.sizeLabel)} (${escape(formatBytesRu(windows.sizeBytes))} Б)</span>
          <button type="button" class="cl-copy-btn" data-copy-text="${escape(windows.sha256)}">${ICONS.copy}<span>Копировать</span></button>
        </div>
        <div class="cl-hash-code">SHA-256: ${escape(windows.sha256)}</div>
      </div>
      <div class="cl-meta-foot">
        <span>Без чтения памяти и инъекций · только DXGI-экран и API · SmartScreen: «Подробнее → Выполнить»</span>
        <a href="/api/curio/release" target="_blank" rel="noopener noreferrer">release.json</a>
      </div>
    </div>
  </details>
</main>
<script>${CURIO_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
