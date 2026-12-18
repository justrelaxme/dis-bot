import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import { STUDIO_AI_CLIENT_SCRIPT } from './ai-client.js';
import { CRAFT_PRO_APPS } from './craft-host.js';

export type StudioToolId = 'hub' | 'video' | 'photo' | 'audio' | 'docs' | 'drop';

export interface StudioShellOptions {
  activeTool: StudioToolId;
  title: string;
  subtitle: string;
  bodyHtml: string;
  extraCss?: string | undefined;
  extraHead?: string | undefined;
  clientScript: string;
  publicBaseUrl?: string | null | undefined;
}

interface StudioToolMeta {
  id: Exclude<StudioToolId, 'hub'>;
  href: string;
  icon: string;
  navLabel: string;
  title: string;
  badge: string;
  accent: string;
  accentInk: string;
  hotkey: string;
  summary: string;
  features: readonly [string, string, string];
  cta: string;
  shortcuts: readonly [string, string][];
}

const STUDIO_TOOL_ACCENTS: Record<StudioToolId, { accent: string; ink: string }> = {
  hub: { accent: '#3b82f6', ink: '#ffffff' },
  video: { accent: '#f43f5e', ink: '#ffffff' },
  photo: { accent: '#38bdf8', ink: '#06131c' },
  audio: { accent: '#a855f7', ink: '#ffffff' },
  docs: { accent: '#10b981', ink: '#041710' },
  drop: { accent: '#f59e0b', ink: '#140c02' },
};

const STUDIO_TOOLS: readonly StudioToolMeta[] = [
  {
    id: 'video',
    href: '/studio/video',
    icon: '🎬',
    navLabel: 'Монтаж',
    title: 'Видеомонтаж',
    badge: 'NLE · WEBCODECS',
    accent: '#f43f5e',
    accentInk: '#ffffff',
    hotkey: '1',
    summary: 'Многодорожечный таймлайн, точная подрезка по кадрам, цветокоррекция и рендер прямо в браузере.',
    features: [
      'Обрезка, склейка, скорость, кадрирование 16:9 / 9:16 / 1:1',
      'Цветокоррекция, LUT-пресеты, титры и оверлеи в реальном времени',
      'Экспорт в WebM / MP4 / GIF без водяных знаков и ограничений',
    ],
    cta: 'Открыть Монтаж',
    shortcuts: [
      ['Space', 'Пуск / Пауза воспроизведения'],
      ['I / O', 'Отметить точку входа (In) и выхода (Out)'],
      ['J / K / L', 'Перемотка назад / Стоп / Ускорение'],
      ['S', 'Разрезать клип на позиции плейхеда'],
    ],
  },
  {
    id: 'photo',
    href: '/studio/photo',
    icon: '🎨',
    navLabel: 'Фото',
    title: 'Фото и Графика',
    badge: 'DARKROOM · LAYERS',
    accent: '#38bdf8',
    accentInk: '#06131c',
    hotkey: '2',
    summary: 'Тёмная комната проявки: гистограмма, сравнение До/После, слои, ретушь и пакетный экспорт.',
    features: [
      'Экспозиция, контраст, баланс белого, кривые, резкость и виньетка',
      'Сравнение До/После, кроп, поворот, водяные знаки и Pro PSD-режим',
      'Оптимизация и конвертация в PNG / JPEG / WebP / AVIF на GPU',
    ],
    cta: 'Открыть Фото',
    shortcuts: [
      ['\\', 'Переключить сравнение До / После'],
      ['+ / - / 0', 'Масштаб холста и сброс 100%'],
      ['Space + Drag', 'Панорамирование изображения'],
      ['Ctrl + Z', 'Отменить последнее изменение'],
    ],
  },
  {
    id: 'audio',
    href: '/studio/audio',
    icon: '🎧',
    navLabel: 'Аудио',
    title: 'Аудио и Битмейкер',
    badge: 'DAW · WEBAUDIO',
    accent: '#a855f7',
    accentInk: '#ffffff',
    hotkey: '3',
    summary: 'Студийный редактор волны с WebAudio DSP-цепочкой, записью с микрофона и шаговым секвенсором.',
    features: [
      'Точная обрезка волны, фейды, нормализация, реверс и лупы',
      'Параметрический EQ, компрессор, реверб и изменение питча/темпа',
      '16-шаговый драм-секвенсор, диктофон и экспорт в WAV / WebM',
    ],
    cta: 'Открыть Аудио',
    shortcuts: [
      ['Space', 'Воспроизведение / Стоп'],
      ['L', 'Включить или выключить цикл (Loop)'],
      ['M', 'Приглушить мастер-канал (Mute)'],
      ['R', 'Начать / остановить запись микрофона'],
    ],
  },
  {
    id: 'docs',
    href: '/studio/docs',
    icon: '📄',
    navLabel: 'PDF & Доки',
    title: 'PDF и Документы',
    badge: 'PDF · VECTOR BOARD',
    accent: '#10b981',
    accentInk: '#041710',
    hotkey: '4',
    summary: 'Конструктор PDF-страниц, конвертация документов и векторная доска схем без облачных сервисов.',
    features: [
      'Склейка, разделение, поворот, удаление и перестановка страниц PDF',
      'Картинки ↔ PDF, нумерация, штампы, водяные знаки и сжатие',
      'Векторная доска диаграмм и Markdown-редактор с экспортом',
    ],
    cta: 'Открыть Доки',
    shortcuts: [
      ['Ctrl + S', 'Экспортировать готовый PDF / документ'],
      ['Del / Backspace', 'Удалить выбранную страницу или элемент'],
      ['R', 'Повернуть выделенную страницу на 90°'],
      ['Ctrl + Z', 'Отменить действие на доске'],
    ],
  },
  {
    id: 'drop',
    href: '/studio/drop',
    icon: '⚡',
    navLabel: 'P2P Drop',
    title: 'P2P Drop',
    badge: 'WEBRTC · DIRECT',
    accent: '#f59e0b',
    accentInk: '#140c02',
    hotkey: '5',
    summary: 'Прямая зашифрованная передача файлов любого размера браузер → браузер без серверов хранения.',
    features: [
      'Без лимитов на размер: потоковая передача по WebRTC DataChannel',
      'Сквозное DTLS-шифрование и нулевое хранение данных на сервере',
      'Мгновенное подключение по короткому коду комнаты или QR/ссылке',
    ],
    cta: 'Открыть P2P Drop',
    shortcuts: [
      ['Ctrl + V', 'Вставить файл или скриншот из буфера'],
      ['C', 'Скопировать ссылку-приглашение комнаты'],
      ['Esc', 'Отменить выделение или закрыть диалог'],
    ],
  },
];

const STUDIO_TOOL_BY_ID: Record<Exclude<StudioToolId, 'hub'>, StudioToolMeta> = {
  video: STUDIO_TOOLS[0]!,
  photo: STUDIO_TOOLS[1]!,
  audio: STUDIO_TOOLS[2]!,
  docs: STUDIO_TOOLS[3]!,
  drop: STUDIO_TOOLS[4]!,
};

const STUDIO_FONT_LINKS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">';

const STUDIO_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b0c0f"/><rect x="1.5" y="1.5" width="29" height="29" rx="5.5" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/><path d="M16 6L25 16L16 26L7 16Z" fill="#3b82f6"/><path d="M16 10.5L21 16L16 21.5L11 16Z" fill="#0b0c0f"/></svg>',
)}`;

export const STUDIO_BASE_CSS = `
:root {
  --st-bg: #0b0c0f;
  --st-panel: #13151a;
  --st-panel-2: #1a1d24;
  --st-panel-3: #222630;
  --st-line: rgba(255, 255, 255, 0.09);
  --st-line-hi: rgba(255, 255, 255, 0.18);
  --st-ink: #f1f3f7;
  --st-muted: #8b93a6;
  --st-accent: #3b82f6;
  --st-accent-ink: #ffffff;
  --st-accent-soft: color-mix(in srgb, var(--st-accent) 16%, transparent);
  --st-accent-border: color-mix(in srgb, var(--st-accent) 44%, transparent);
  --st-ok: #22c55e;
  --st-warn: #f59e0b;
  --st-danger: #ef4444;
  --st-font: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --st-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  --st-brand: 'Space Grotesk', 'Inter', sans-serif;
  --st-topbar-h: 46px;
  --st-sidebar-w: 296px;
  --st-radius-xs: 4px;
  --st-radius-sm: 6px;
  --st-radius: 8px;
  --st-radius-lg: 10px;
}

body[data-tool="hub"] { --st-accent: #3b82f6; --st-accent-ink: #ffffff; }
body[data-tool="video"] { --st-accent: #f43f5e; --st-accent-ink: #ffffff; }
body[data-tool="photo"] { --st-accent: #38bdf8; --st-accent-ink: #06131c; }
body[data-tool="audio"] { --st-accent: #a855f7; --st-accent-ink: #ffffff; }
body[data-tool="docs"] { --st-accent: #10b981; --st-accent-ink: #041710; }
body[data-tool="drop"] { --st-accent: #f59e0b; --st-accent-ink: #140c02; }

*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--st-bg);
  color: var(--st-ink);
  font-family: var(--st-font);
  font-size: 13px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body.st-body {
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--st-bg);
}

a { color: inherit; text-decoration: none; }
button, input, select, textarea { font: inherit; color: inherit; }
img, svg, canvas, video { display: block; }

:focus-visible {
  outline: 1.5px solid var(--st-accent);
  outline-offset: 1px;
}

/* Precision darkroom scrollbars */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.14);
  border-radius: 999px;
}
::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.24); }
* { scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.16) transparent; }

/* ── Slim 46px Hardware Top Bar ── */
.st-topbar {
  height: var(--st-topbar-h);
  flex: 0 0 var(--st-topbar-h);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 12px;
  background: var(--st-panel);
  border-bottom: 1px solid var(--st-line);
  box-shadow: inset 0 -1px 0 rgba(0, 0, 0, 0.35);
  z-index: 50;
  user-select: none;
}

.st-top-l, .st-top-r {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-shrink: 0;
}

.st-top-c {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: stretch;
  justify-content: center;
  height: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
.st-top-c::-webkit-scrollbar { display: none; }

.st-back-link {
  height: 28px;
  padding: 0 9px;
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: var(--st-panel-2);
  color: var(--st-muted);
  font-size: 11.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.st-back-link:hover {
  background: var(--st-panel-3);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
}

.st-vdiv {
  width: 1px;
  height: 18px;
  background: var(--st-line);
  flex-shrink: 0;
}

.st-brand {
  height: 30px;
  padding: 0 8px;
  border-radius: var(--st-radius-sm);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--st-brand);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.09em;
  color: var(--st-ink);
  white-space: nowrap;
  transition: background 0.12s;
}
.st-brand:hover { background: rgba(255, 255, 255, 0.05); }
.st-brand-mark {
  color: var(--st-accent);
  font-size: 13px;
  line-height: 1;
  text-shadow: 0 0 12px color-mix(in srgb, var(--st-accent) 60%, transparent);
}
.st-brand.active {
  background: var(--st-accent-soft);
  box-shadow: inset 0 0 0 1px var(--st-accent-border);
}

.st-tool-nav {
  display: inline-flex;
  align-items: stretch;
  gap: 2px;
  height: 100%;
}

.st-tool-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  height: 100%;
  color: var(--st-muted);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  border-radius: 0;
  transition: color 0.12s, background 0.12s;
}
.st-tool-tab:hover {
  color: var(--st-ink);
  background: rgba(255, 255, 255, 0.035);
}
.st-tool-tab-ic {
  font-size: 13px;
  line-height: 1;
  opacity: 0.85;
}
.st-tool-tab.active {
  color: var(--st-ink);
  font-weight: 600;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.03), color-mix(in srgb, var(--tab-ac, var(--st-accent)) 9%, transparent));
}
.st-tool-tab.active .st-tool-tab-ic { opacity: 1; }
.st-tool-tab.active::after {
  content: '';
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--tab-ac, var(--st-accent));
  box-shadow: 0 0 10px var(--tab-ac, var(--st-accent)), 0 -1px 6px color-mix(in srgb, var(--tab-ac, var(--st-accent)) 55%, transparent);
}

.st-privacy-pill {
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid rgba(34, 197, 94, 0.24);
  background: rgba(34, 197, 94, 0.08);
  color: #a7f3d0;
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.st-privacy-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--st-ok);
  box-shadow: 0 0 7px rgba(34, 197, 94, 0.75);
  flex-shrink: 0;
}

.st-nav-chip {
  height: 28px;
  padding: 0 9px;
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: transparent;
  color: var(--st-muted);
  font-size: 11.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.st-nav-chip:hover {
  background: var(--st-panel-2);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
}

.st-help-btn {
  width: 28px;
  height: 28px;
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: var(--st-panel-2);
  color: var(--st-muted);
  font-family: var(--st-mono);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.st-help-btn:hover {
  background: var(--st-panel-3);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
}

/* ── App Body Container ── */
.st-app-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

body[data-tool="hub"] .st-app-body {
  overflow-y: auto;
  overflow-x: hidden;
}

/* ── Shared Precision Pro Layout Primitives ── */
.st-workspace {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: stretch;
  overflow: hidden;
  background: var(--st-bg);
}

.st-workspace-col {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.st-toolbar {
  min-height: 38px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 12px;
  background: var(--st-panel);
  border-bottom: 1px solid var(--st-line);
  flex-wrap: wrap;
}

.st-toolbar-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.st-sidebar {
  flex: 0 0 var(--st-sidebar-w);
  width: var(--st-sidebar-w);
  min-height: 0;
  background: var(--st-panel);
  border-left: 1px solid var(--st-line);
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
}
.st-sidebar.st-sidebar-left {
  border-left: 0;
  border-right: 1px solid var(--st-line);
}
.st-sidebar.st-sidebar-narrow { --st-sidebar-w: 264px; }
.st-sidebar.st-sidebar-wide { --st-sidebar-w: 316px; }

.st-sidebar-head {
  padding: 10px 12px;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--st-muted);
  background: rgba(255, 255, 255, 0.015);
  flex-shrink: 0;
}

.st-sec {
  border-bottom: 1px solid var(--st-line);
  display: block;
}
.st-sec-head {
  padding: 9px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--st-muted);
  cursor: pointer;
  list-style: none;
  user-select: none;
  transition: background 0.12s, color 0.12s;
}
.st-sec-head::-webkit-details-marker { display: none; }
.st-sec-head:hover {
  background: rgba(255, 255, 255, 0.025);
  color: var(--st-ink);
}
details.st-sec > summary.st-sec-head::after {
  content: '▸';
  font-size: 10px;
  color: var(--st-muted);
  transition: transform 0.14s ease;
}
details.st-sec[open] > summary.st-sec-head::after {
  transform: rotate(90deg);
}
.st-sec-body {
  padding: 8px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.st-stage {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: var(--st-bg);
}

.st-stage-checker {
  background-color: #0e1015;
  background-image:
    linear-gradient(45deg, #151821 25%, transparent 25%),
    linear-gradient(-45deg, #151821 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #151821 75%),
    linear-gradient(-45deg, transparent 75%, #151821 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
}

.st-stage-grid {
  background-color: var(--st-bg);
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
  background-size: 24px 24px;
}

.st-stage-hud {
  position: absolute;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  z-index: 15;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border-radius: var(--st-radius);
  background: rgba(19, 21, 26, 0.9);
  border: 1px solid var(--st-line-hi);
  backdrop-filter: blur(8px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
}

.st-dock {
  flex: 0 0 auto;
  min-height: 150px;
  background: var(--st-panel);
  border-top: 1px solid var(--st-line);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.st-dock-head {
  height: 36px;
  flex: 0 0 36px;
  padding: 0 12px;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: rgba(255, 255, 255, 0.015);
}

.st-dock-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  position: relative;
}

.st-statusbar {
  height: 24px;
  flex: 0 0 24px;
  padding: 0 12px;
  background: #0f1116;
  border-top: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
  user-select: none;
}

/* ── Tactile Pro Controls ── */
.st-btn {
  height: 34px;
  padding: 0 12px;
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: var(--st-panel-2);
  color: var(--st-ink);
  font-size: 12.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
  transition: background 0.12s, border-color 0.12s, color 0.12s, transform 0.08s;
}
.st-btn:hover {
  background: var(--st-panel-3);
  border-color: var(--st-line-hi);
}
.st-btn:active { transform: translateY(0.5px); }
.st-btn:disabled, .st-btn[aria-disabled="true"] {
  opacity: 0.42;
  pointer-events: none;
}
.st-btn.active, .st-btn[aria-pressed="true"] {
  background: var(--st-accent-soft);
  border-color: var(--st-accent-border);
  color: var(--st-ink);
}

.st-btn-accent {
  background: var(--st-accent);
  border-color: color-mix(in srgb, var(--st-accent) 75%, #ffffff);
  color: var(--st-accent-ink);
  font-weight: 600;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 1px 8px color-mix(in srgb, var(--st-accent) 26%, transparent);
}
.st-btn-accent:hover {
  background: color-mix(in srgb, var(--st-accent) 90%, #ffffff);
  border-color: color-mix(in srgb, var(--st-accent) 65%, #ffffff);
  color: var(--st-accent-ink);
}

.st-btn-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--st-muted);
  box-shadow: none;
}
.st-btn-ghost:hover {
  background: var(--st-panel-2);
  border-color: var(--st-line);
  color: var(--st-ink);
}

.st-btn-danger {
  background: rgba(239, 68, 68, 0.14);
  border-color: rgba(239, 68, 68, 0.34);
  color: #fca5a5;
}
.st-btn-danger:hover {
  background: var(--st-danger);
  border-color: #f87171;
  color: #ffffff;
}

.st-btn-sm {
  height: 28px;
  padding: 0 9px;
  font-size: 11.5px;
  gap: 5px;
  border-radius: 5px;
}

.st-btn-block { width: 100%; }

.st-icon-btn {
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: var(--st-radius-sm);
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  user-select: none;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.st-icon-btn:hover {
  background: var(--st-panel-2);
  border-color: var(--st-line);
  color: var(--st-ink);
}
.st-icon-btn.active, .st-icon-btn[aria-pressed="true"] {
  background: var(--st-accent-soft);
  border-color: var(--st-accent-border);
  color: var(--st-ink);
}
.st-icon-btn:disabled {
  opacity: 0.38;
  pointer-events: none;
}

/* ── Precision Darkroom Sliders ── */
.st-slider-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.st-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
}
.st-slider-label {
  color: var(--st-muted);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.st-slider-val {
  font-family: var(--st-mono);
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--st-ink);
  padding: 1px 5px;
  border-radius: var(--st-radius-xs);
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  user-select: none;
}
.st-slider-val:hover {
  border-color: var(--st-line-hi);
  background: var(--st-panel-2);
}

.st-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 16px;
  background: transparent;
  margin: 0;
  cursor: pointer;
}
.st-range::-webkit-slider-runnable-track {
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
}
.st-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 12px;
  height: 12px;
  margin-top: -4.5px;
  border-radius: 50%;
  background: #f8fafc;
  border: 1.5px solid #0b0c0f;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.2);
  transition: transform 0.1s, box-shadow 0.12s;
}
.st-range:hover::-webkit-slider-thumb {
  transform: scale(1.12);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.7), 0 0 0 3px var(--st-accent-soft);
}
.st-range:active::-webkit-slider-thumb {
  transform: scale(1.18);
  background: var(--st-accent);
}
.st-range::-moz-range-track {
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.15);
}
.st-range::-moz-range-progress {
  height: 3px;
  border-radius: 999px;
  background: var(--st-accent);
}
.st-range::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #f8fafc;
  border: 1.5px solid #0b0c0f;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
}

/* ── Inputs, Selects & Utility Helpers ── */
.st-input, .st-select, .st-textarea {
  width: 100%;
  min-height: 32px;
  padding: 5px 9px;
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: #0d0f14;
  color: var(--st-ink);
  font-size: 12.5px;
  transition: border-color 0.12s, background 0.12s;
}
.st-input:hover, .st-select:hover, .st-textarea:hover { border-color: var(--st-line-hi); }
.st-input:focus, .st-select:focus, .st-textarea:focus {
  outline: none;
  border-color: var(--st-accent);
  background: #0a0c10;
}
.st-textarea { min-height: 76px; resize: vertical; line-height: 1.5; }
.st-select option { background: #13151a; color: var(--st-ink); }

.st-label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--st-muted);
  margin-bottom: 4px;
}
.st-mono {
  font-family: var(--st-mono);
  font-variant-numeric: tabular-nums;
}
.st-muted { color: var(--st-muted); }
.st-row { display: flex; align-items: center; gap: 6px; }
.st-col { display: flex; flex-direction: column; gap: 8px; }
.st-between { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.st-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.st-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.st-divider { height: 1px; background: var(--st-line); width: 100%; }

.st-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: var(--st-radius-xs);
  border: 1px solid var(--st-line);
  background: var(--st-panel-2);
  color: var(--st-muted);
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}
.st-badge-accent {
  border-color: var(--st-accent-border);
  background: var(--st-accent-soft);
  color: var(--st-ink);
}
.st-badge-ok {
  border-color: rgba(34, 197, 94, 0.32);
  background: rgba(34, 197, 94, 0.12);
  color: #86efac;
}
.st-badge-warn {
  border-color: rgba(245, 158, 11, 0.35);
  background: rgba(245, 158, 11, 0.12);
  color: #fcd34d;
}

.st-card {
  background: var(--st-panel);
  border: 1px solid var(--st-line);
  border-radius: var(--st-radius);
  padding: 12px;
}

.st-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  padding: 28px 20px;
  color: var(--st-muted);
}

/* ── Dropzone ── */
.st-dropzone {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  padding: 28px 20px;
  border-radius: var(--st-radius-lg);
  border: 1.5px dashed var(--st-line-hi);
  background: #0e1016;
  color: var(--st-muted);
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s, color 0.14s, box-shadow 0.14s;
}
.st-dropzone:hover {
  border-color: color-mix(in srgb, var(--st-accent) 60%, rgba(255, 255, 255, 0.25));
  background: #12151d;
  color: var(--st-ink);
}
.st-dropzone.dragover, .st-dropzone.is-drag {
  border-style: solid;
  border-color: var(--st-accent);
  background: color-mix(in srgb, var(--st-accent) 9%, #0e1016);
  color: var(--st-ink);
  box-shadow: inset 0 0 0 1px var(--st-accent-border);
}
.st-dropzone-ic {
  width: 40px;
  height: 40px;
  border-radius: var(--st-radius);
  background: var(--st-panel-2);
  border: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--st-ink);
}
.st-dropzone-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--st-ink);
}
.st-dropzone-sub {
  font-size: 11.5px;
  color: var(--st-muted);
}

/* ── Segmented Sub-Mode Tabs ── */
.st-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 7px;
  background: #0d0f14;
  border: 1px solid var(--st-line);
  max-width: 100%;
}
.st-tab {
  height: 26px;
  padding: 0 11px;
  border-radius: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted);
  font-size: 11.5px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s, color 0.12s, border-color 0.12s;
}
.st-tab:hover { color: var(--st-ink); }
.st-tab.active, .st-tab[aria-selected="true"] {
  background: var(--st-panel-2);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
  font-weight: 600;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

/* ── Progress Bar & Export Dialog ── */
.st-progress {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  position: relative;
}
.st-progress-fill {
  height: 100%;
  width: 0%;
  border-radius: 999px;
  background: var(--st-accent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--st-accent) 55%, transparent);
  transition: width 0.14s linear;
}
.st-progress.indeterminate .st-progress-fill {
  width: 36% !important;
  position: absolute;
  animation: stProgressSlide 1.2s ease-in-out infinite;
}
@keyframes stProgressSlide {
  0% { left: -36%; }
  100% { left: 100%; }
}

/* ── Crisp Hardware Modal ── */
.st-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 160;
  background: rgba(5, 6, 9, 0.76);
  backdrop-filter: blur(6px);
  display: none;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.st-modal-backdrop.open { display: flex; }

.st-modal {
  width: min(560px, 100%);
  max-height: min(86vh, 720px);
  background: var(--st-panel);
  border: 1px solid var(--st-line-hi);
  border-radius: var(--st-radius-lg);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.st-modal-sm { width: min(420px, 100%); }
.st-modal-head {
  padding: 12px 16px;
  border-bottom: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.st-modal-title {
  margin: 0;
  font-family: var(--st-brand);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.01em;
}
.st-modal-body {
  padding: 16px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.st-modal-foot {
  padding: 10px 16px;
  border-top: 1px solid var(--st-line);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  background: rgba(0, 0, 0, 0.18);
}

.st-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border-radius: 4px;
  background: #0d0f14;
  border: 1px solid var(--st-line-hi);
  box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.08);
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--st-ink);
  white-space: nowrap;
}

.st-hk-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.st-hk-group {
  background: #0f1116;
  border: 1px solid var(--st-line);
  border-radius: var(--st-radius);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.st-hk-title {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--st-muted);
  margin-bottom: 2px;
}
.st-hk-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: var(--st-ink);
}
.st-hk-row span:last-child {
  color: var(--st-muted);
  text-align: right;
  font-size: 11.5px;
}

/* ── Bottom-Right Crisp Toast ── */
.st-toast {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 220;
  max-width: min(380px, calc(100vw - 32px));
  padding: 9px 13px;
  border-radius: var(--st-radius);
  background: #171a22;
  border: 1px solid var(--st-line-hi);
  border-left: 3px solid var(--st-accent);
  color: var(--st-ink);
  font-size: 12.5px;
  font-weight: 500;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.62);
  opacity: 0;
  transform: translateY(10px);
  pointer-events: none;
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.st-toast.show {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}
.st-toast.is-ok { border-left-color: var(--st-ok); }
.st-toast.is-warn { border-left-color: var(--st-warn); }
.st-toast.is-err { border-left-color: var(--st-danger); }

/* ── Responsive Graceful Scroll (< 960px) ── */
@media (max-width: 1200px) {
  .st-privacy-pill { display: none; }
}

@media (max-width: 960px) {
  html, body {
    height: auto;
    min-height: 100%;
    overflow: auto;
  }
  body.st-body {
    height: auto;
    min-height: 100vh;
    overflow: visible;
  }
  .st-topbar {
    position: sticky;
    top: 0;
    height: auto;
    flex: 0 0 auto;
    flex-wrap: wrap;
    padding: 6px 10px;
    row-gap: 4px;
  }
  .st-top-c {
    order: 3;
    flex: 1 0 100%;
    height: 36px;
    justify-content: flex-start;
    border-top: 1px solid var(--st-line);
    margin: 2px -10px -6px;
    padding: 0 8px;
  }
  .st-app-body {
    overflow: visible;
    min-height: calc(100vh - 88px);
  }
  .st-workspace {
    flex-direction: column;
    overflow: visible;
  }
  .st-sidebar {
    width: 100%;
    flex: 0 0 auto;
    border-left: 0;
    border-right: 0;
    border-top: 1px solid var(--st-line);
    overflow: visible;
  }
  .st-stage { min-height: 340px; }
  .st-hk-grid { grid-template-columns: 1fr; }
}

@media (max-width: 560px) {
  .st-nav-chip-lbl, .st-back-lbl { display: none; }
  .st-brand { font-size: 12px; letter-spacing: 0.06em; padding: 0 5px; }
  .st-tool-tab { padding: 0 9px; font-size: 11.5px; }
}
`;

const STUDIO_HUB_CSS = `
.st-hub {
  width: min(1240px, 100%);
  margin: 0 auto;
  padding: clamp(20px, 3vw, 36px) clamp(14px, 2.6vw, 28px) 32px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.st-hub-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--st-line);
}

.st-hub-hero-l {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 680px;
}

.st-hub-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--st-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--st-muted);
}
.st-hub-eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 2px;
  background: var(--st-accent);
  box-shadow: 0 0 10px rgba(59, 130, 246, 0.7);
}

.st-hub-title {
  margin: 0;
  font-family: var(--st-brand);
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.12;
  color: var(--st-ink);
}

.st-hub-sub {
  margin: 0;
  font-size: 13.5px;
  color: var(--st-muted);
  line-height: 1.5;
}

.st-hub-caps {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  max-width: 480px;
}

.st-cap-pill {
  height: 24px;
  padding: 0 8px;
  border-radius: var(--st-radius-xs);
  border: 1px solid var(--st-line);
  background: var(--st-panel);
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.st-cap-pill i {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--st-muted);
}
.st-cap-pill.ok {
  border-color: rgba(34, 197, 94, 0.25);
  color: #cbd5e1;
}
.st-cap-pill.ok i {
  background: var(--st-ok);
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.65);
}
.st-cap-pill.warn {
  border-color: rgba(245, 158, 11, 0.28);
  color: #fcd34d;
}
.st-cap-pill.warn i { background: var(--st-warn); }

/* ── Precision 2+3 Architectural Bento Grid ── */
.st-hub-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
}

.st-tool-card {
  grid-column: span 2;
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--st-panel);
  border: 1px solid var(--st-line);
  border-radius: var(--st-radius-lg);
  overflow: hidden;
  transition: border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
}
.st-tool-card[data-card-id="video"],
.st-tool-card[data-card-id="photo"] {
  grid-column: span 3;
}
.st-tool-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 2px;
  background: var(--card-ac);
  opacity: 0.55;
  transition: opacity 0.16s ease;
}
.st-tool-card:hover,
.st-tool-card.is-focused {
  border-color: color-mix(in srgb, var(--card-ac) 52%, rgba(255, 255, 255, 0.16));
  background: #151820;
  transform: translateY(-2px);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48), 0 0 0 1px color-mix(in srgb, var(--card-ac) 24%, transparent);
}
.st-tool-card:hover::before,
.st-tool-card.is-focused::before {
  opacity: 1;
}

/* ── Miniature Bespoke UI Stage inside each Card ── */
.st-card-prev {
  position: relative;
  height: 158px;
  background: #0c0e13;
  border-bottom: 1px solid var(--st-line);
  padding: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.st-tool-card[data-card-id="video"] .st-card-prev,
.st-tool-card[data-card-id="photo"] .st-card-prev {
  height: 174px;
}

.st-card-body {
  flex: 1 1 auto;
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.st-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.st-card-title-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.st-card-ic {
  width: 28px;
  height: 28px;
  border-radius: var(--st-radius-sm);
  background: color-mix(in srgb, var(--card-ac) 14%, #0f1117);
  border: 1px solid color-mix(in srgb, var(--card-ac) 34%, transparent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}
.st-card-title {
  margin: 0;
  font-family: var(--st-brand);
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--st-ink);
}
.st-card-badge {
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--st-line);
  background: #0e1015;
  color: var(--st-muted);
  white-space: nowrap;
}

.st-card-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--st-muted);
  line-height: 1.48;
}

.st-card-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.st-card-list li {
  position: relative;
  padding-left: 13px;
  font-size: 12px;
  color: #cbd2e0;
  line-height: 1.4;
}
.st-card-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 7px;
  width: 5px;
  height: 1.5px;
  background: var(--card-ac);
}

.st-card-foot {
  margin-top: auto;
  padding-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.st-card-launch {
  height: 32px;
  padding: 0 13px;
  border-radius: var(--st-radius-sm);
  border: 1px solid color-mix(in srgb, var(--card-ac) 42%, transparent);
  background: color-mix(in srgb, var(--card-ac) 14%, var(--st-panel-2));
  color: var(--st-ink);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  transition: background 0.14s, border-color 0.14s, color 0.14s;
}
.st-tool-card:hover .st-card-launch,
.st-tool-card.is-focused .st-card-launch {
  background: var(--card-ac);
  border-color: var(--card-ac);
  color: var(--card-ac-ink, #ffffff);
}

/* ── Miniature Illustration: Video NLE ── */
.st-mock-nle {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
}
.st-mock-mon {
  flex: 1 1 auto;
  min-height: 0;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: linear-gradient(180deg, #12151e 0%, #090b10 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.st-mock-safe {
  width: 72%;
  height: 68%;
  border: 1px dashed rgba(255, 255, 255, 0.12);
  border-radius: 2px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.st-mock-tc {
  position: absolute;
  top: 6px;
  left: 8px;
  font-family: var(--st-mono);
  font-size: 10px;
  font-weight: 600;
  color: #f8fafc;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.st-mock-rec {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f43f5e;
  box-shadow: 0 0 8px #f43f5e;
}
.st-mock-res {
  position: absolute;
  top: 6px;
  right: 8px;
  font-family: var(--st-mono);
  font-size: 9px;
  color: var(--st-muted);
}
.st-mock-tl {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 5px;
  background: #101219;
  border: 1px solid rgba(255, 255, 255, 0.07);
}
.st-mock-track {
  display: grid;
  grid-template-columns: 20px 1fr;
  align-items: center;
  gap: 6px;
  height: 14px;
}
.st-mock-tlbl {
  font-family: var(--st-mono);
  font-size: 8.5px;
  color: var(--st-muted);
}
.st-mock-lane {
  position: relative;
  height: 100%;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.03);
}
.st-mock-clip {
  position: absolute;
  top: 1px;
  bottom: 1px;
  border-radius: 3px;
}
.st-mock-playhead {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 56%;
  width: 1.5px;
  background: #f43f5e;
  box-shadow: 0 0 8px rgba(244, 63, 94, 0.75);
}
.st-mock-playhead::before {
  content: '';
  position: absolute;
  top: -3px;
  left: -3.5px;
  width: 8px;
  height: 6px;
  background: #f43f5e;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

/* ── Miniature Illustration: Photo Darkroom ── */
.st-mock-photo {
  position: relative;
  height: 100%;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  overflow: hidden;
  display: grid;
  grid-template-columns: 1fr 1fr;
}
.st-mock-before {
  background: linear-gradient(135deg, #1b1e26 0%, #12141a 55%, #0d0f14 100%);
  position: relative;
  padding: 8px;
}
.st-mock-after {
  background: linear-gradient(135deg, #102a3b 0%, #122130 52%, #0a141d 100%);
  position: relative;
  padding: 8px;
}
.st-mock-split-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1.5px;
  background: #38bdf8;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.7);
}
.st-mock-split-knob {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #0f131b;
  border: 1.5px solid #38bdf8;
  color: #e0f2fe;
  font-family: var(--st-mono);
  font-size: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.st-mock-tag {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(11, 12, 15, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-family: var(--st-mono);
  font-size: 8.5px;
  color: #cbd5e1;
}
.st-mock-histo {
  position: absolute;
  right: 8px;
  bottom: 8px;
  width: 112px;
  height: 46px;
  border-radius: 5px;
  background: rgba(11, 12, 15, 0.86);
  border: 1px solid rgba(255, 255, 255, 0.12);
  padding: 4px;
}
.st-mock-sliders {
  position: absolute;
  left: 8px;
  bottom: 8px;
  display: flex;
  gap: 5px;
}

/* ── Miniature Illustration: Audio DAW ── */
.st-mock-audio {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
}
.st-mock-wave {
  flex: 1 1 auto;
  min-height: 0;
  border-radius: 5px;
  background: #101219;
  border: 1px solid rgba(168, 85, 247, 0.24);
  position: relative;
  overflow: hidden;
  padding: 6px;
}
.st-mock-pads {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 4px;
  height: 26px;
}
.st-mock-pad {
  border-radius: 4px;
  background: #171a23;
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.st-mock-pad.on {
  background: rgba(168, 85, 247, 0.34);
  border-color: rgba(168, 85, 247, 0.85);
  box-shadow: inset 0 0 8px rgba(168, 85, 247, 0.4);
}

/* ── Miniature Illustration: PDF & Vector Board ── */
.st-mock-docs {
  display: grid;
  grid-template-columns: 74px 1fr;
  gap: 8px;
  height: 100%;
}
.st-mock-pages {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.st-mock-pg {
  flex: 1 1 0;
  border-radius: 4px;
  background: #141720;
  border: 1px solid rgba(255, 255, 255, 0.09);
  padding: 4px 6px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.st-mock-pg.active {
  border-color: rgba(16, 185, 129, 0.72);
  background: rgba(16, 185, 129, 0.09);
}
.st-mock-ln {
  height: 2px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.16);
}
.st-mock-board {
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background-color: #0e1117;
  background-image: radial-gradient(rgba(255, 255, 255, 0.11) 1px, transparent 1px);
  background-size: 12px 12px;
  position: relative;
  overflow: hidden;
}

/* ── Miniature Illustration: P2P Drop Radar ── */
.st-mock-drop {
  position: relative;
  height: 100%;
  border-radius: 5px;
  border: 1px solid rgba(245, 158, 11, 0.22);
  background: radial-gradient(circle at 50% 52%, rgba(245, 158, 11, 0.11), #0b0d12 72%);
  overflow: hidden;
}
.st-mock-drop-pill {
  position: absolute;
  left: 8px;
  bottom: 8px;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(11, 12, 15, 0.85);
  border: 1px solid rgba(245, 158, 11, 0.35);
  font-family: var(--st-mono);
  font-size: 9.5px;
  color: #fcd34d;
}

/* ── Hub Footer Strip ── */
.st-hub-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 14px;
  border-top: 1px solid var(--st-line);
  font-size: 11.5px;
  color: var(--st-muted);
}
.st-hub-foot-keys {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

@media (max-width: 1080px) {
  .st-hub-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .st-tool-card,
  .st-tool-card[data-card-id="video"],
  .st-tool-card[data-card-id="photo"] {
    grid-column: span 1;
  }
  .st-tool-card[data-card-id="drop"] {
    grid-column: 1 / -1;
  }
}

@media (max-width: 680px) {
  .st-hub-grid {
    grid-template-columns: 1fr;
  }
  .st-tool-card,
  .st-tool-card[data-card-id="drop"] {
    grid-column: span 1;
  }
  .st-hub-caps {
    justify-content: flex-start;
  }
}
`;

const STUDIO_SHELL_SCRIPT = `(function () {
  var toastEl = document.getElementById('stToast');
  var toastTimer = null;

  function toast(msg, kind) {
    if (!toastEl) return;
    toastEl.textContent = String(msg == null ? '' : msg);
    toastEl.classList.remove('is-ok', 'is-warn', 'is-err', 'show');
    if (kind === 'ok' || kind === 'success') toastEl.classList.add('is-ok');
    else if (kind === 'warn' || kind === 'warning') toastEl.classList.add('is-warn');
    else if (kind === 'err' || kind === 'error') toastEl.classList.add('is-err');
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 3200);
  }

  function fmtTime(sec, showMs) {
    var n = Number(sec);
    if (!isFinite(n) || n < 0) n = 0;
    var totalMs = Math.round(n * 1000);
    var hours = Math.floor(totalMs / 3600000);
    var mins = Math.floor((totalMs % 3600000) / 60000);
    var secs = Math.floor((totalMs % 60000) / 1000);
    var cs = Math.floor((totalMs % 1000) / 10);
    var pad = function (v) { return v < 10 ? '0' + v : String(v); };
    var base = hours > 0
      ? pad(hours) + ':' + pad(mins) + ':' + pad(secs)
      : pad(mins) + ':' + pad(secs);
    return showMs ? base + '.' + pad(cs) : base;
  }

  function fmtBytes(bytes) {
    var n = Number(bytes);
    if (!isFinite(n) || n <= 0) return '0 B';
    var units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0;
    while (n >= 1024 && i < units.length - 1) {
      n /= 1024;
      i += 1;
    }
    var prec = i === 0 ? 0 : n >= 100 ? 0 : n >= 10 ? 1 : 2;
    return n.toFixed(prec) + ' ' + units[i];
  }

  function downloadBlob(blob, filename) {
    if (!blob) return;
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'gigastudio-export';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var helpModal = document.getElementById('stHelpModal');
  var helpBtn = document.getElementById('stHelpBtn');
  var helpClose = document.getElementById('stHelpClose');

  function openHelp() {
    if (helpModal) helpModal.classList.add('open');
  }
  function closeHelp() {
    if (helpModal) helpModal.classList.remove('open');
  }

  if (helpBtn) helpBtn.addEventListener('click', openHelp);
  if (helpClose) helpClose.addEventListener('click', closeHelp);
  if (helpModal) {
    helpModal.addEventListener('click', function (ev) {
      if (ev.target === helpModal) closeHelp();
    });
  }

  var progModal = document.getElementById('stProgressModal');
  var progTitle = document.getElementById('stProgressTitle');
  var progSub = document.getElementById('stProgressSub');
  var progBar = document.getElementById('stProgressBar');
  var progFill = document.getElementById('stProgressFill');
  var progPct = document.getElementById('stProgressPct');

  var progress = {
    show: function (title, sub, pct) {
      if (!progModal) return;
      if (progTitle) progTitle.textContent = title || 'Обработка...';
      if (progSub) progSub.textContent = sub || 'Выполняется локально в браузере';
      progress.update(pct, sub);
      progModal.classList.add('open');
    },
    update: function (pct, sub) {
      if (sub != null && progSub) progSub.textContent = sub;
      if (!progBar || !progFill) return;
      if (pct == null || !isFinite(Number(pct))) {
        progBar.classList.add('indeterminate');
        if (progPct) progPct.textContent = '...';
      } else {
        var clamped = Math.max(0, Math.min(100, Number(pct)));
        progBar.classList.remove('indeterminate');
        progFill.style.width = clamped.toFixed(1) + '%';
        if (progPct) progPct.textContent = Math.round(clamped) + '%';
      }
    },
    hide: function () {
      if (progModal) progModal.classList.remove('open');
    }
  };

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  document.addEventListener('dblclick', function (ev) {
    var target = ev.target;
    if (!target || !(target instanceof Element)) return;
    var range = null;
    if (target.matches('input.st-range')) {
      range = target;
    } else if (target.matches('.st-slider-val')) {
      var row = target.closest('.st-slider-row');
      if (row) range = row.querySelector('input.st-range');
    }
    if (!range) return;
    var defVal = range.getAttribute('data-default');
    if (defVal == null) defVal = range.defaultValue;
    if (defVal == null || defVal === '') return;
    range.value = defVal;
    range.dispatchEvent(new Event('input', { bubbles: true }));
    range.dispatchEvent(new Event('change', { bubbles: true }));
  });

  var TOOL_ROUTES = {
    '0': '/studio',
    '1': '/studio/video',
    '2': '/studio/photo',
    '3': '/studio/audio',
    '4': '/studio/docs',
    '5': '/studio/drop'
  };

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      var openModals = document.querySelectorAll('.st-modal-backdrop.open');
      if (openModals.length > 0) {
        openModals.forEach(function (m) {
          if (m.id !== 'stProgressModal') m.classList.remove('open');
        });
      }
      return;
    }
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey && TOOL_ROUTES[ev.key]) {
      ev.preventDefault();
      window.location.href = TOOL_ROUTES[ev.key];
      return;
    }
    if (isTypingTarget(document.activeElement)) return;
    if (ev.key === '?' || (ev.shiftKey && ev.key === '/')) {
      ev.preventDefault();
      if (helpModal && helpModal.classList.contains('open')) closeHelp();
      else openHelp();
    }
  });

  window.STUDIO_API = {
    activeTool: document.body.getAttribute('data-tool') || 'hub',
    toast: toast,
    fmtTime: fmtTime,
    fmtBytes: fmtBytes,
    downloadBlob: downloadBlob,
    esc: esc,
    openHelp: openHelp,
    closeHelp: closeHelp,
    progress: progress
  };
})();`;

export const STUDIO_HUB_CLIENT_SCRIPT = `(function () {
  var capBar = document.getElementById('stCapBar');
  if (capBar) {
    var hasWebCodecs = typeof window.VideoEncoder === 'function' && typeof window.VideoDecoder === 'function';
    var hasWebAudio = typeof window.AudioContext === 'function' || typeof window.webkitAudioContext === 'function';
    var hasWebRTC = typeof window.RTCPeerConnection === 'function';
    var hasWebGL = false;
    try {
      var c = document.createElement('canvas');
      hasWebGL = !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) {
      hasWebGL = false;
    }
    var cores = navigator.hardwareConcurrency || 0;
    var items = [
      { label: 'WebCodecs', ok: hasWebCodecs, tip: hasWebCodecs ? 'Аппаратное кодирование видео доступно' : 'Fallback на MediaRecorder' },
      { label: 'WebAudio', ok: hasWebAudio, tip: 'Локальный аудиодвижок DSP' },
      { label: 'WebRTC', ok: hasWebRTC, tip: 'Прямые P2P каналы данных' },
      { label: 'GPU WebGL', ok: hasWebGL, tip: 'Ускорение графики и фильтров' },
      { label: cores ? ('CPU · ' + cores + ' потоков') : 'CPU Local', ok: true, tip: 'Локальные вычислительные потоки браузера' }
    ];
    capBar.innerHTML = items.map(function (it) {
      var cls = it.ok ? 'st-cap-pill ok' : 'st-cap-pill warn';
      return '<span class="' + cls + '" title="' + window.STUDIO_API.esc(it.tip) + '"><i></i>' + window.STUDIO_API.esc(it.label) + '</span>';
    }).join('');
  }

  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-hub-card]'));
  if (!cards.length) return;
  var idx = -1;

  function setFocus(nextIdx) {
    if (nextIdx < 0) nextIdx = cards.length - 1;
    if (nextIdx >= cards.length) nextIdx = 0;
    idx = nextIdx;
    cards.forEach(function (el, i) {
      el.classList.toggle('is-focused', i === idx);
    });
    if (cards[idx]) cards[idx].focus({ preventScroll: false });
  }

  cards.forEach(function (el, i) {
    el.addEventListener('mouseenter', function () {
      idx = i;
      cards.forEach(function (c, j) { c.classList.toggle('is-focused', j === i); });
    });
  });

  document.addEventListener('keydown', function (ev) {
    var modalOpen = document.querySelector('.st-modal-backdrop.open');
    if (modalOpen) return;
    var active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) return;
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;

    if (ev.key >= '1' && ev.key <= '5') {
      var n = Number(ev.key) - 1;
      if (cards[n] && cards[n].getAttribute('href')) {
        window.location.href = cards[n].getAttribute('href');
      }
      return;
    }
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
      ev.preventDefault();
      setFocus(idx + 1);
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      setFocus(idx <= 0 ? cards.length - 1 : idx - 1);
    } else if (ev.key === 'Enter' && idx >= 0 && cards[idx]) {
      var href = cards[idx].getAttribute('href');
      if (href) window.location.href = href;
    }
  });
})();`;

function renderHelpModal(activeTool: StudioToolId): string {
  const toolMeta = activeTool === 'hub' ? null : STUDIO_TOOL_BY_ID[activeTool];
  const toolTitle = toolMeta ? `${toolMeta.icon} ${toolMeta.title}` : '◆ Навигация по студии';
  const toolRows: readonly [string, string][] = toolMeta
    ? toolMeta.shortcuts
    : [
        ['1 – 5', 'Мгновенный запуск инструмента'],
        ['← / →', 'Переключение между карточками'],
        ['Enter', 'Открыть выбранный инструмент'],
      ];

  const globalRows: readonly [string, string][] = [
    ['?', 'Показать / скрыть эту справку'],
    ['Esc', 'Закрыть модальное окно'],
    ['Alt + 1..5', 'Перейти в другой инструмент'],
    ['Alt + 0', 'Вернуться на главный экран студии'],
    ['DblClick', 'Сбросить любой слайдер к дефолту'],
  ];

  const renderRows = (rows: readonly [string, string][]): string =>
    rows
      .map(
        ([key, desc]) =>
          `<div class="st-hk-row"><kbd class="st-kbd">${escape(key)}</kbd><span>${escape(desc)}</span></div>`,
      )
      .join('');

  return `<div class="st-modal-backdrop" id="stHelpModal" role="dialog" aria-modal="true" aria-labelledby="stHelpTitle">
  <div class="st-modal">
    <div class="st-modal-head">
      <h2 class="st-modal-title" id="stHelpTitle">Горячие клавиши и справка GigaStudio</h2>
      <button type="button" class="st-icon-btn" id="stHelpClose" aria-label="Закрыть">✕</button>
    </div>
    <div class="st-modal-body">
      <div class="st-hk-grid">
        <div class="st-hk-group">
          <div class="st-hk-title">Общие команды</div>
          ${renderRows(globalRows)}
        </div>
        <div class="st-hk-group">
          <div class="st-hk-title">${escape(toolTitle)}</div>
          ${renderRows(toolRows)}
        </div>
      </div>
      <div class="st-card st-between" style="background:#0f1116;gap:12px">
        <div style="font-size:12px;color:var(--st-muted)">
          <strong style="color:var(--st-ink)">🔒 Приватность по умолчанию:</strong> видео, фото, аудио и документы обрабатываются локально в вашем браузере через WebCodecs, Canvas, WebAudio и WebRTC.
        </div>
        <span class="st-badge st-badge-ok">LOCAL</span>
      </div>
    </div>
  </div>
</div>`;
}

function renderProgressModal(): string {
  return `<div class="st-modal-backdrop" id="stProgressModal" role="dialog" aria-modal="true" aria-labelledby="stProgressTitle">
  <div class="st-modal st-modal-sm">
    <div class="st-modal-head">
      <h2 class="st-modal-title" id="stProgressTitle">Экспорт...</h2>
      <span class="st-mono st-muted" id="stProgressPct">0%</span>
    </div>
    <div class="st-modal-body">
      <div class="st-progress" id="stProgressBar"><div class="st-progress-fill" id="stProgressFill"></div></div>
      <div class="st-muted" id="stProgressSub" style="font-size:12px">Выполняется локально в браузере...</div>
    </div>
  </div>
</div>`;
}

function renderToolPreview(toolId: Exclude<StudioToolId, 'hub'>): string {
  switch (toolId) {
    case 'video':
      return `<div class="st-mock-nle" aria-hidden="true">
        <div class="st-mock-mon">
          <span class="st-mock-tc"><i class="st-mock-rec"></i>00:01:14:08</span>
          <span class="st-mock-res">4K · 60 FPS</span>
          <div class="st-mock-safe">
            <svg width="110" height="36" viewBox="0 0 110 36" fill="none">
              <path d="M4 28L22 14L38 22L58 8L78 20L94 12L106 24" stroke="#f43f5e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
              <path d="M4 32L28 24L48 28L72 16L106 29" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
          </div>
        </div>
        <div class="st-mock-tl">
          <div class="st-mock-track"><span class="st-mock-tlbl">V1</span><div class="st-mock-lane"><span class="st-mock-clip" style="left:2%;width:38%;background:rgba(244,63,94,0.36);border:1px solid rgba(244,63,94,0.75)"></span><span class="st-mock-clip" style="left:42%;width:52%;background:rgba(244,63,94,0.26);border:1px solid rgba(244,63,94,0.65)"></span></div></div>
          <div class="st-mock-track"><span class="st-mock-tlbl">FX</span><div class="st-mock-lane"><span class="st-mock-clip" style="left:16%;width:48%;background:rgba(245,158,11,0.28);border:1px solid rgba(245,158,11,0.7)"></span></div></div>
          <div class="st-mock-track"><span class="st-mock-tlbl">A1</span><div class="st-mock-lane"><span class="st-mock-clip" style="left:2%;width:84%;background:rgba(56,189,248,0.22);border:1px solid rgba(56,189,248,0.58)"></span></div></div>
          <div class="st-mock-playhead"></div>
        </div>
      </div>`;

    case 'photo':
      return `<div class="st-mock-photo" aria-hidden="true">
        <div class="st-mock-before">
          <span class="st-mock-tag">ДО</span>
          <svg width="100%" height="84%" viewBox="0 0 140 90" fill="none" style="margin-top:6px;opacity:0.45">
            <circle cx="96" cy="24" r="14" fill="#94a3b8" opacity="0.25"/>
            <path d="M0 84L44 40L82 64L118 32L140 52V90H0Z" fill="#334155"/>
          </svg>
        </div>
        <div class="st-mock-after">
          <span class="st-mock-tag" style="border-color:rgba(56,189,248,0.45);color:#bae6fd">ПОСЛЕ</span>
          <svg width="100%" height="84%" viewBox="0 0 140 90" fill="none" style="margin-top:6px">
            <circle cx="48" cy="22" r="15" fill="#38bdf8" opacity="0.28"/>
            <path d="M0 54L36 28L76 58L114 22L140 46V90H0Z" fill="#0ea5e9" opacity="0.26"/>
            <path d="M0 54L36 28L76 58L114 22L140 46" stroke="#38bdf8" stroke-width="1.5" opacity="0.8"/>
          </svg>
        </div>
        <div class="st-mock-split-line"></div>
        <div class="st-mock-split-knob">↔</div>
        <div class="st-mock-sliders">
          <span class="st-mock-tag">EXP +0.4</span>
          <span class="st-mock-tag">CLR +18</span>
        </div>
        <div class="st-mock-histo">
          <svg width="100%" height="100%" viewBox="0 0 104 38" preserveAspectRatio="none">
            <path d="M0 38 L8 32 L20 18 L34 26 L50 10 L68 22 L84 14 L96 28 L104 38 Z" fill="rgba(244,63,94,0.28)" stroke="#f43f5e" stroke-width="1"/>
            <path d="M0 38 L12 30 L28 14 L46 20 L62 8 L78 24 L92 18 L104 38 Z" fill="rgba(34,197,94,0.24)" stroke="#22c55e" stroke-width="1"/>
            <path d="M0 38 L16 26 L36 12 L56 18 L74 6 L88 20 L104 38 Z" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="1"/>
          </svg>
        </div>
      </div>`;

    case 'audio':
      return `<div class="st-mock-audio" aria-hidden="true">
        <div class="st-mock-wave">
          <div class="st-between" style="margin-bottom:4px">
            <span class="st-mock-tag" style="color:#d8b4fe;border-color:rgba(168,85,247,0.4)">124 BPM</span>
            <span class="st-mock-tag">-1.2 dB</span>
          </div>
          <svg width="100%" height="62" viewBox="0 0 240 62" preserveAspectRatio="none">
            <line x1="0" y1="31" x2="240" y2="31" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
            <path d="M0 31 L10 24 L18 39 L28 14 L38 48 L48 18 L58 44 L68 9 L78 52 L88 21 L98 41 L108 12 L118 50 L128 19 L138 43 L148 11 L158 51 L168 23 L178 39 L188 16 L198 46 L208 25 L218 37 L230 28 L240 31" fill="none" stroke="#a855f7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
            <line x1="132" y1="2" x2="132" y2="60" stroke="#e9d5ff" stroke-width="1.2" opacity="0.85"/>
          </svg>
        </div>
        <div class="st-mock-pads">
          <span class="st-mock-pad on"></span>
          <span class="st-mock-pad"></span>
          <span class="st-mock-pad on"></span>
          <span class="st-mock-pad"></span>
          <span class="st-mock-pad on"></span>
          <span class="st-mock-pad on"></span>
          <span class="st-mock-pad"></span>
          <span class="st-mock-pad on"></span>
        </div>
      </div>`;

    case 'docs':
      return `<div class="st-mock-docs" aria-hidden="true">
        <div class="st-mock-pages">
          <div class="st-mock-pg active">
            <span class="st-mono" style="font-size:8.5px;color:#6ee7b7">01 · PDF</span>
            <span class="st-mock-ln" style="width:82%"></span>
            <span class="st-mock-ln" style="width:58%"></span>
          </div>
          <div class="st-mock-pg">
            <span class="st-mono" style="font-size:8.5px;color:var(--st-muted)">02</span>
            <span class="st-mock-ln" style="width:74%"></span>
          </div>
          <div class="st-mock-pg">
            <span class="st-mono" style="font-size:8.5px;color:var(--st-muted)">03</span>
            <span class="st-mock-ln" style="width:65%"></span>
          </div>
        </div>
        <div class="st-mock-board">
          <svg width="100%" height="100%" viewBox="0 0 180 120" fill="none">
            <rect x="16" y="18" width="58" height="28" rx="5" fill="#131922" stroke="#10b981" stroke-width="1.4"/>
            <line x1="26" y1="32" x2="62" y2="32" stroke="#6ee7b7" stroke-width="2" stroke-linecap="round"/>
            <path d="M74 32 C98 32, 92 74, 110 74" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3 2"/>
            <polygon points="108,70 116,74 108,78" fill="#10b981"/>
            <rect x="116" y="58" width="48" height="32" rx="5" fill="#141821" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/>
            <line x1="125" y1="70" x2="154" y2="70" stroke="rgba(255,255,255,0.45)" stroke-width="1.8" stroke-linecap="round"/>
            <line x1="125" y1="78" x2="146" y2="78" stroke="rgba(255,255,255,0.22)" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="16" cy="18" r="2.5" fill="#10b981"/>
            <circle cx="74" cy="46" r="2.5" fill="#10b981"/>
          </svg>
        </div>
      </div>`;

    case 'drop':
      return `<div class="st-mock-drop" aria-hidden="true">
        <svg width="100%" height="100%" viewBox="0 0 260 132" fill="none">
          <circle cx="130" cy="66" r="52" stroke="rgba(245,158,11,0.18)" stroke-width="1" stroke-dasharray="3 3"/>
          <circle cx="130" cy="66" r="32" stroke="rgba(245,158,11,0.28)" stroke-width="1"/>
          <line x1="130" y1="66" x2="54" y2="42" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="130" y1="66" x2="206" y2="46" stroke="rgba(245,158,11,0.7)" stroke-width="1.4"/>
          <circle cx="130" cy="66" r="10" fill="#18130a" stroke="#f59e0b" stroke-width="1.8"/>
          <circle cx="130" cy="66" r="3.5" fill="#f59e0b"/>
          <circle cx="54" cy="42" r="7" fill="#141720" stroke="#fcd34d" stroke-width="1.4"/>
          <circle cx="206" cy="46" r="7" fill="#141720" stroke="#f59e0b" stroke-width="1.4"/>
          <text x="54" y="29" text-anchor="middle" fill="#cbd5e1" font-family="JetBrains Mono,monospace" font-size="8">PEER-A</text>
          <text x="206" y="33" text-anchor="middle" fill="#cbd5e1" font-family="JetBrains Mono,monospace" font-size="8">PEER-B</text>
          <text x="130" y="90" text-anchor="middle" fill="#fcd34d" font-family="JetBrains Mono,monospace" font-size="8">DIRECT P2P</text>
        </svg>
        <span class="st-mock-drop-pill">DTLS · 84.2 MB/s</span>
      </div>`;
  }
}

export function renderStudioPage(options: StudioShellOptions): string {
  const theme = STUDIO_TOOL_ACCENTS[options.activeTool];
  const fullTitle = options.title.includes('GigaStudio')
    ? options.title
    : `${options.title} · GigaStudio`;
  const toolPath = options.activeTool === 'hub' ? '/studio' : `/studio/${options.activeTool}`;
  const ogUrl = options.publicBaseUrl
    ? `${options.publicBaseUrl.replace(/\/$/, '')}${toolPath}`
    : '';

  const toolTabsHtml = STUDIO_TOOLS.map((tool) => {
    const isActive = options.activeTool === tool.id;
    return `<a class="st-tool-tab${isActive ? ' active' : ''}" href="${tool.href}" data-tool-tab="${tool.id}" style="--tab-ac:${tool.accent}"${isActive ? ' aria-current="page"' : ''} title="${escape(tool.title)} (Alt+${tool.hotkey})"><span class="st-tool-tab-ic" aria-hidden="true">${tool.icon}</span><span>${escape(tool.navLabel)}</span></a>`;
  }).join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0b0c0f">
<title>${escape(fullTitle)}</title>
<meta name="description" content="${escape(options.subtitle)}">
<meta property="og:title" content="${escape(fullTitle)}">
<meta property="og:description" content="${escape(options.subtitle)}">
${ogUrl ? `<meta property="og:url" content="${escape(ogUrl)}">` : ''}
<link rel="icon" type="image/svg+xml" href="${STUDIO_FAVICON}">
${STUDIO_FONT_LINKS}
<style id="stBaseCss">${STUDIO_BASE_CSS}</style>
${options.extraCss ? `<style id="stToolCss">${options.extraCss}</style>` : ''}
${options.extraHead ?? ''}
</head>
<body class="st-body" data-tool="${options.activeTool}" style="--st-accent:${theme.accent};--st-accent-ink:${theme.ink}">
<header class="st-topbar">
  <div class="st-top-l">
    <a class="st-back-link" href="/worlds" title="Вернуться на сайт">← <span class="st-back-lbl">На сайт</span></a>
    <span class="st-vdiv" aria-hidden="true"></span>
    <a class="st-brand${options.activeTool === 'hub' ? ' active' : ''}" href="/studio"${options.activeTool === 'hub' ? ' aria-current="page"' : ''} title="GigaStudio — все инструменты (Alt+0)"><span class="st-brand-mark" aria-hidden="true">◆</span><span>GIGASTUDIO</span></a>
  </div>
  <nav class="st-top-c" aria-label="Инструменты GigaStudio">
    <div class="st-tool-nav">${toolTabsHtml}</div>
  </nav>
  <div class="st-top-r">
    <span class="st-privacy-pill" title="Файлы не загружаются на сервер — обработка идёт локально на вашем CPU/GPU"><span class="st-privacy-dot" aria-hidden="true"></span>🔒 100% в браузере · 0 лимитов</span>
    <a class="st-nav-chip" href="/games" title="Игры и пати-комнаты">🎮 <span class="st-nav-chip-lbl">Игры</span></a>
    <a class="st-nav-chip" href="/arcade" title="Аркада">🕹️ <span class="st-nav-chip-lbl">Аркада</span></a>
    <button type="button" class="st-help-btn" id="stHelpBtn" title="Горячие клавиши и справка (?)" aria-label="Горячие клавиши">?</button>
  </div>
</header>

<div class="st-app-body">${options.bodyHtml}</div>

${renderHelpModal(options.activeTool)}
${renderProgressModal()}
<div class="st-toast" id="stToast" role="status" aria-live="polite"></div>

<script>${STUDIO_SHELL_SCRIPT}</script>
<script>${STUDIO_AI_CLIENT_SCRIPT}</script>
${options.clientScript ? `<script>${options.clientScript}</script>` : ''}
</body>
</html>`;
}

export function renderStudioHubPage(options?: {
  publicBaseUrl?: string | null | undefined;
}): string {
  const cardsHtml = STUDIO_TOOLS.map((tool) => {
    const items = tool.features.map((f) => `<li>${escape(f)}</li>`).join('');
    return `<a class="st-tool-card" href="${tool.href}" data-hub-card data-card-id="${tool.id}" style="--card-ac:${tool.accent};--card-ac-ink:${tool.accentInk}">
      <div class="st-card-prev">${renderToolPreview(tool.id)}</div>
      <div class="st-card-body">
        <div class="st-card-head">
          <span class="st-card-title-wrap">
            <span class="st-card-ic" aria-hidden="true">${tool.icon}</span>
            <h2 class="st-card-title">${escape(tool.title)}</h2>
          </span>
          <span class="st-card-badge">${escape(tool.badge)}</span>
        </div>
        <p class="st-card-desc">${escape(tool.summary)}</p>
        <ul class="st-card-list">${items}</ul>
        <div class="st-card-foot">
          <span class="st-card-launch">${escape(tool.cta)} <span aria-hidden="true">→</span></span>
          <kbd class="st-kbd" title="Быстрый запуск клавишей ${tool.hotkey}">${tool.hotkey}</kbd>
        </div>
      </div>
    </a>`;
  }).join('');

  const extraToolsHtml = [
    { href: '/studio/record', icon: '⏺️', title: 'Запись экрана + Вебка', badge: 'LOOM WEB', desc: 'Экран, звук, кружочек веб-камеры, живой маркер и режим Discord <9.5 МБ.', ac: '#f43f5e' },
    { href: '/studio/thumb', icon: '🖼️', title: 'Конструктор Превью + 3D', badge: 'AI + THREE.JS', desc: 'Обложки YouTube/Discord с неоновой обводкой, AI-фонами Pollinations и просмотрщик .glb/.obj.', ac: '#38bdf8' },
    { href: '/studio/tools', icon: '🧰', title: 'Файл-комбайн & AI-OCR', badge: '6 УТИЛИТ', desc: 'AI-распознавание текста (RU+EN), ZIP-архиватор, QR с лого, очистка EXIF, палитра, JSON/Diff.', ac: '#10b981' },
  ].map(
    (t) => `<a class="st-card" href="${t.href}" style="display:flex;flex-direction:column;gap:8px;padding:14px 16px;text-decoration:none;border-color:rgba(255,255,255,0.1);transition:border-color 0.15s,transform 0.15s" onmouseover="this.style.borderColor='${t.ac}';this.style.transform='translateY(-2px)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.1)';this.style.transform=''">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <strong style="font-size:14px;color:var(--st-ink)">${t.icon} ${escape(t.title)}</strong>
        <span class="st-badge" style="color:${t.ac};border-color:${t.ac}55;background:${t.ac}18">${escape(t.badge)}</span>
      </div>
      <p style="margin:0;font-size:12px;color:var(--st-muted);line-height:1.45">${escape(t.desc)}</p>
    </a>`,
  ).join('');

  const craftProCardsHtml = CRAFT_PRO_APPS.map(
    (app) => `<a class="st-card" href="/studio/craft/${escape(app.id)}" style="display:flex;flex-direction:column;gap:6px;padding:12px 14px;text-decoration:none;border-color:rgba(255,255,255,0.09);transition:border-color 0.15s,transform 0.15s" onmouseover="this.style.borderColor='${app.accent}';this.style.transform='translateY(-2px)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.09)';this.style.transform=''">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
        <strong style="font-size:13px;color:var(--st-ink)">${app.icon} ${escape(app.name)}</strong>
        <span class="st-mono" style="font-size:10px;color:${app.accent}">${escape(app.tag)}</span>
      </div>
      <div style="font-size:11px;font-weight:600;color:#cbd5e1">${escape(app.ruRole)}</div>
      <p style="margin:0;font-size:11.5px;color:var(--st-muted);line-height:1.4">${escape(app.desc)}</p>
    </a>`,
  ).join('');

  const bodyHtml = `<main class="st-hub">
  <section class="st-hub-hero">
    <div class="st-hub-hero-l">
      <div class="st-hub-eyebrow"><span class="st-hub-eyebrow-dot" aria-hidden="true"></span>LOCAL CREATIVE SUITE · ZERO CLOUD · KEYLESS AI</div>
      <h1 class="st-hub-title">GigaStudio</h1>
      <p class="st-hub-sub">Профессиональная медиа-студия прямо в браузере · Без водяных знаков, рекламы и лимитов · Всё на твоём CPU/GPU</p>
    </div>
    <div class="st-hub-caps" id="stCapBar" aria-label="Возможности вашего браузера">
      <span class="st-cap-pill"><i></i>Определение движка...</span>
    </div>
  </section>

  <section class="st-hub-grid" aria-label="Основные инструменты GigaStudio">${cardsHtml}</section>

  <section style="display:flex;flex-direction:column;gap:10px;margin-top:8px" aria-label="Дополнительные инструменты">
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <h2 style="margin:0;font-family:var(--st-display);font-size:15px;letter-spacing:-0.01em">⚡ Спец-инструменты и Бесплатный ИИ (без ключей и VPN)</h2>
      <span class="st-mono" style="font-size:10.5px;color:var(--st-muted)">Whisper WebGPU · Tesseract OCR · Pollinations AI · Three.js</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px">${extraToolsHtml}</div>
  </section>

  <section style="display:flex;flex-direction:column;gap:10px;margin-top:10px" aria-label="Pro Rust/WASM приложения storytold">
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <h2 style="margin:0;font-family:var(--st-display);font-size:15px;letter-spacing:-0.01em">🚀 Pro Rust/WASM Движки (11 программ storytold нативно на сайте)</h2>
      <span class="st-mono" style="font-size:10.5px;color:var(--st-muted)">Apache-2.0 / MIT · Кэшируются на сервере по первому запуску</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px">${craftProCardsHtml}</div>
  </section>

  <footer class="st-hub-foot">
    <div class="st-hub-foot-keys">
      <span>Навигация:</span>
      <kbd class="st-kbd">1</kbd>–<kbd class="st-kbd">5</kbd>
      <span>запуск инструмента ·</span>
      <kbd class="st-kbd">←</kbd><kbd class="st-kbd">→</kbd>
      <span>выбор ·</span>
      <kbd class="st-kbd">?</kbd>
      <span>справка</span>
    </div>
    <span class="st-mono" style="font-size:10.5px" title="${escape(SERVER_CREDIT)}">🔒 Local-First Engine · GigaStudio</span>
  </footer>
</main>`;

  return renderStudioPage({
    activeTool: 'hub',
    title: 'GigaStudio — Профессиональная медиа-студия в браузере',
    subtitle:
      'Профессиональная медиа-студия прямо в браузере · Видеомонтаж, Фото, Аудио, PDF и P2P Drop без водяных знаков и лимитов.',
    bodyHtml,
    extraCss: STUDIO_HUB_CSS,
    clientScript: STUDIO_HUB_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl,
  });
}
