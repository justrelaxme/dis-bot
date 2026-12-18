import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import { STUDIO_AI_CLIENT_SCRIPT } from './ai-client.js';
import { CRAFT_PRO_APPS } from './craft-host.js';
import { studioIcon, type StudioIconName } from './studio-icons.js';

export type StudioToolId =
  | 'hub'
  | 'video'
  | 'photo'
  | 'audio'
  | 'docs'
  | 'drop'
  | 'record'
  | 'thumb'
  | 'toolkit';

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
  cover: string;
  icon: StudioIconName;
  navLabel: string;
  title: string;
  badge: string;
  accent: string;
  accentInk: string;
  hotkey: string;
  featured?: boolean;
  summary: string;
  features: readonly [string, string, string];
  shortcuts: readonly [string, string][];
}

const STUDIO_TOOL_ACCENTS: Record<StudioToolId, { accent: string; ink: string }> = {
  hub: { accent: '#3b82f6', ink: '#ffffff' },
  video: { accent: '#f43f5e', ink: '#ffffff' },
  photo: { accent: '#38bdf8', ink: '#06131c' },
  audio: { accent: '#a855f7', ink: '#ffffff' },
  docs: { accent: '#10b981', ink: '#041710' },
  drop: { accent: '#f59e0b', ink: '#140c02' },
  record: { accent: '#ef4444', ink: '#ffffff' },
  thumb: { accent: '#06b6d4', ink: '#05161a' },
  toolkit: { accent: '#14b8a6', ink: '#041715' },
};

const STUDIO_TOOLS: readonly StudioToolMeta[] = [
  {
    id: 'video',
    href: '/studio/video',
    cover: '/assets/studio/cover-video.jpg',
    icon: 'film',
    navLabel: 'Монтаж',
    title: 'Видеомонтаж',
    badge: 'NLE · TIMELINE',
    accent: '#f43f5e',
    accentInk: '#ffffff',
    hotkey: '1',
    featured: true,
    summary:
      'Нелинейный видеоредактор с многодорожечным таймлайном, цветокоррекцией LUT, титрами и экспортом в браузере.',
    features: [
      'Обрезка, склейка, скорость и кадрирование 16:9 / 9:16 / 1:1',
      '8 кино-LUT пресетов, субтитры, текст и оверлеи в реальном времени',
      'Экспорт через MediaRecorder (WebM / MP4) и пресет под Discord < 10 МБ',
    ],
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
    cover: '/assets/studio/cover-photo.jpg',
    icon: 'camera',
    navLabel: 'Фото',
    title: 'Фото и Графика',
    badge: 'DARKROOM · LAYERS',
    accent: '#38bdf8',
    accentInk: '#06131c',
    hotkey: '2',
    featured: true,
    summary:
      'Тёмная комната проявки: RGB-гистограмма, сравнение До/После, слои, ретушь, пакетный конвертер и Pro PSD-режим.',
    features: [
      'Экспозиция, контраст, баланс белого, чёткость, виньетка и фильтры',
      'Сравнение До/После, кроп, поворот, кисть и встроенный Pro PSD-режим',
      'Пакетная конвертация и сжатие в WebP, JPEG, PNG и иконки ICO',
    ],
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
    cover: '/assets/studio/cover-audio.jpg',
    icon: 'headphones',
    navLabel: 'Аудио',
    title: 'Аудио и Битмейкер',
    badge: 'DAW · WEBAUDIO',
    accent: '#a855f7',
    accentInk: '#ffffff',
    hotkey: '3',
    summary:
      'Волновой аудиоредактор и 8-канальный синт-битмейкер на Web Audio API с записью с микрофона.',
    features: [
      'Точная обрезка волны, фейды, нормализация, реверс и лупы',
      'Эквалайзер, компрессор, реверберация и изменение питча/темпа',
      '16-шаговый драм-секвенсор и оффлайн-рендер в WAV',
    ],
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
    cover: '/assets/studio/cover-docs.jpg',
    icon: 'fileText',
    navLabel: 'Доки',
    title: 'PDF, Документы и Доска',
    badge: 'PDF · DOCS · BOARD',
    accent: '#10b981',
    accentInk: '#041710',
    hotkey: '4',
    summary:
      'Конструктор PDF-страниц, текстовый редактор с AI-помощником и доска схем Excalidraw в одном окне.',
    features: [
      'Склейка, разделение, поворот, удаление и перестановка страниц PDF',
      'Картинки ↔ PDF, рендер страниц в HD PNG 2x, водяные знаки и подпись',
      'Редактор документов (PDF / Word / HTML / MD) и векторная доска схем',
    ],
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
    cover: '/assets/studio/cover-drop.jpg',
    icon: 'send',
    navLabel: 'Drop',
    title: 'P2P AirDrop',
    badge: 'WEBRTC · DIRECT',
    accent: '#f59e0b',
    accentInk: '#140c02',
    hotkey: '5',
    summary:
      'Прямая шифрованная передача файлов браузер → браузер через WebRTC DataChannel без загрузки на сервер.',
    features: [
      'Потоковая передача крупных файлов без облачных лимитов',
      'Сквозное DTLS-шифрование и нулевое хранение файлов на сервере',
      'Мгновенное подключение по короткому коду комнаты, ссылке или QR',
    ],
    shortcuts: [
      ['Ctrl + V', 'Вставить файл или скриншот из буфера'],
      ['C', 'Скопировать ссылку-приглашение комнаты'],
      ['Esc', 'Отменить выделение или закрыть диалог'],
    ],
  },
  {
    id: 'record',
    href: '/studio/record',
    cover: '/assets/studio/cover-record.jpg',
    icon: 'circleDot',
    navLabel: 'Запись',
    title: 'Запись экрана и Вебка',
    badge: 'CAPTURE · PIP',
    accent: '#ef4444',
    accentInk: '#ffffff',
    hotkey: '6',
    summary:
      'Захват экрана, окна и звука с кружочком веб-камеры, живым маркером поверх видео и быстрой подрезкой.',
    features: [
      'Экран, системный звук, микрофон и настраиваемый PiP-кружочек',
      'Рисование маркером на лету и отправка записи в Видеомонтаж',
      'Экспорт в WebM и пресет сжатия под Discord < 9.5 МБ',
    ],
    shortcuts: [
      ['Space', 'Старт / пауза предпросмотра'],
      ['R', 'Начать или остановить запись'],
      ['M', 'Включить / выключить микрофон'],
    ],
  },
  {
    id: 'thumb',
    href: '/studio/thumb',
    cover: '/assets/studio/cover-thumb.jpg',
    icon: 'image',
    navLabel: 'Превью',
    title: 'Превью и 3D Студия',
    badge: 'CANVAS · THREE.JS',
    accent: '#06b6d4',
    accentInk: '#05161a',
    hotkey: '7',
    summary:
      'Конструктор обложек YouTube и баннеров Discord с AI-фонами, вырезкой и встроенным 3D-просмотрщиком.',
    features: [
      'Холсты 16:9, Shorts и Discord с 3D-текстом и неоновой обводкой',
      'Генерация и подбор AI-фонов прямо на холст без API-ключей',
      'Просмотр и рендер 3D-моделей .glb / .gltf / .obj на Three.js',
    ],
    shortcuts: [
      ['Ctrl + Z', 'Отменить действие на холсте'],
      ['Del', 'Удалить выбранный слой'],
      ['Ctrl + S', 'Экспортировать превью в PNG / JPEG'],
    ],
  },
  {
    id: 'toolkit',
    href: '/studio/tools',
    cover: '/assets/studio/cover-tools.jpg',
    icon: 'sliders',
    navLabel: 'Утилиты',
    title: 'Файл-комбайн и OCR',
    badge: '6 УТИЛИТ · OCR',
    accent: '#14b8a6',
    accentInk: '#041715',
    hotkey: '8',
    summary:
      'Шесть повседневных утилит в браузере: AI-OCR (RU + EN), ZIP-архиватор, QR с логотипом, EXIF и Dev-инструменты.',
    features: [
      'Распознавание текста OCR со вставкой скриншотов через Ctrl+V',
      'ZIP / .siq архиватор, генератор QR с лого и массовая очистка EXIF/GPS',
      'Экстрактор цветовой палитры, JSON-форматтер, Diff, Hash и Base64',
    ],
    shortcuts: [
      ['Ctrl + V', 'Вставить скриншот в OCR или логотип QR'],
      ['1 – 6', 'Быстрое переключение вкладок комбайна'],
      ['Esc', 'Закрыть модальное окно'],
    ],
  },
];

const STUDIO_TOOL_BY_ID: Record<Exclude<StudioToolId, 'hub'>, StudioToolMeta> = {
  video: STUDIO_TOOLS[0]!,
  photo: STUDIO_TOOLS[1]!,
  audio: STUDIO_TOOLS[2]!,
  docs: STUDIO_TOOLS[3]!,
  drop: STUDIO_TOOLS[4]!,
  record: STUDIO_TOOLS[5]!,
  thumb: STUDIO_TOOLS[6]!,
  toolkit: STUDIO_TOOLS[7]!,
};

const STUDIO_FONT_LINKS =
  '<link rel="manifest" href="/manifest.webmanifest">' +
  '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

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
  --st-font: 'Manrope', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --st-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
  --st-brand: 'Unbounded', 'Manrope', sans-serif;
  --st-topbar-h: 44px;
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
body[data-tool="record"] { --st-accent: #ef4444; --st-accent-ink: #ffffff; }
body[data-tool="thumb"] { --st-accent: #06b6d4; --st-accent-ink: #05161a; }
body[data-tool="toolkit"] { --st-accent: #14b8a6; --st-accent-ink: #041715; }

*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  min-height: 100%;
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

body.st-body[data-tool="hub"] {
  height: auto;
  min-height: 100vh;
  min-height: 100dvh;
  overflow-x: clip;
  overflow-y: visible;
}

a { color: inherit; text-decoration: none; }
button, input, select, textarea { font: inherit; color: inherit; }
img, svg, canvas, video { display: block; }
.st-ico { display: inline-block; vertical-align: -2px; flex-shrink: 0; }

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

/* ── Slim 44px Precision Darkroom Top Bar (5-Slot Architecture) ── */
.st-topbar {
  position: relative;
  height: var(--st-topbar-h);
  flex: 0 0 var(--st-topbar-h);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 10px;
  background: var(--st-panel);
  border-bottom: 1px solid var(--st-line);
  box-shadow: inset 0 -1px 0 rgba(0, 0, 0, 0.35);
  z-index: 80;
  overflow: visible;
  user-select: none;
}

body.st-body[data-tool="hub"] .st-topbar {
  position: sticky;
  top: 0;
}

.st-top-l, .st-top-r {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-shrink: 0;
  overflow: visible;
}

.st-top-c {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  overflow: visible;
}

.st-back-link {
  height: 28px;
  padding: 0 8px;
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
  height: 16px;
  background: var(--st-line);
  flex-shrink: 0;
}

.st-brand {
  height: 28px;
  padding: 0 8px;
  border-radius: var(--st-radius-sm);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--st-brand);
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.09em;
  color: var(--st-ink);
  white-space: nowrap;
  transition: background 0.12s;
}
.st-brand:hover { background: rgba(255, 255, 255, 0.05); }
.st-brand-mark {
  display: inline-flex;
  align-items: center;
  color: var(--st-accent);
  line-height: 1;
}
.st-brand.active {
  background: var(--st-accent-soft);
  box-shadow: inset 0 0 0 1px var(--st-accent-border);
}

/* ── Topbar Interactive Dropdown Switchers ── */
.st-dd {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.st-dd-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: var(--st-radius-sm);
  border: 1px solid var(--st-line);
  background: var(--st-panel-2);
  color: var(--st-ink);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.st-dd-btn:hover,
.st-dd-btn[aria-expanded="true"] {
  background: var(--st-panel-3);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
}

.st-tool-trigger {
  border-color: var(--st-accent-border);
  background: color-mix(in srgb, var(--st-accent) 12%, var(--st-panel-2));
  max-width: min(280px, 44vw);
}
.st-tool-trigger:hover,
.st-tool-trigger[aria-expanded="true"] {
  background: color-mix(in srgb, var(--st-accent) 18%, var(--st-panel-2));
  border-color: color-mix(in srgb, var(--st-accent) 68%, #ffffff);
}
.st-tool-trigger-ic {
  display: inline-flex;
  align-items: center;
  color: var(--st-accent);
  flex-shrink: 0;
}
.st-tool-trigger-lbl {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.st-site-trigger {
  background: transparent;
  color: var(--st-muted);
  font-weight: 500;
  font-size: 11.5px;
}
.st-site-trigger:hover,
.st-site-trigger[aria-expanded="true"] {
  background: var(--st-panel-2);
  border-color: var(--st-line-hi);
  color: var(--st-ink);
}

.st-dd-caret {
  display: inline-flex;
  align-items: center;
  color: var(--st-muted);
  transform: rotate(90deg);
  transition: transform 0.14s ease, color 0.12s ease;
  flex-shrink: 0;
}
.st-dd-btn[aria-expanded="true"] .st-dd-caret {
  transform: rotate(270deg);
  color: var(--st-ink);
}

.st-pop {
  position: absolute;
  top: calc(100% + 7px);
  z-index: 120;
  border-radius: 10px;
  border: 1px solid var(--st-line-hi);
  background: rgba(16, 19, 26, 0.98);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.86), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  padding: 10px;
}
.st-pop[hidden] { display: none; }

.st-tool-pop {
  left: 50%;
  transform: translateX(-50%);
  width: min(620px, calc(100vw - 20px));
  max-height: calc(100dvh - 64px);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.st-site-pop {
  right: 0;
  width: 210px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.st-pop[hidden] { display: none !important; }

.st-pop-sec {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.st-pop-sec + .st-pop-sec {
  padding-top: 8px;
  border-top: 1px solid var(--st-line);
}

.st-pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 4px;
  font-family: var(--st-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--st-muted);
}
.st-pop-head strong {
  color: var(--st-ink);
  font-weight: 700;
}

.st-pop-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.st-pop-craft-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}

.st-pop-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.02);
  color: var(--st-ink);
  min-width: 0;
  transition: background 0.12s, border-color 0.12s;
}
.st-pop-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: var(--st-line);
}
.st-pop-item.is-active {
  background: color-mix(in srgb, var(--item-ac, var(--st-accent)) 14%, rgba(255, 255, 255, 0.03));
  border-color: color-mix(in srgb, var(--item-ac, var(--st-accent)) 52%, transparent);
}

.st-pop-ic {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--item-ac, var(--st-accent));
  background: color-mix(in srgb, var(--item-ac, var(--st-accent)) 14%, #0d1016);
  border: 1px solid color-mix(in srgb, var(--item-ac, var(--st-accent)) 32%, transparent);
}
.st-pop-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1 1 auto;
}
.st-pop-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--st-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.st-pop-sub {
  font-size: 10.5px;
  color: var(--st-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.st-pop-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--st-line);
}
.st-pop-foot-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--st-muted);
  padding: 4px 6px;
  border-radius: 6px;
  transition: color 0.12s, background 0.12s;
}
.st-pop-foot-link:hover {
  color: var(--st-ink);
  background: rgba(255, 255, 255, 0.05);
}

.st-site-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 8px;
  border-radius: 7px;
  border: 1px solid transparent;
  color: var(--st-ink);
  transition: background 0.12s, border-color 0.12s;
}
.st-site-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: var(--st-line);
}
.st-site-item-ic {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--st-panel-2);
  border: 1px solid var(--st-line);
  color: var(--st-muted);
}
.st-site-item:hover .st-site-item-ic {
  color: var(--st-ink);
  border-color: var(--st-line-hi);
}

.st-engine-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--st-ok);
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.7);
  flex-shrink: 0;
}

.st-nav-chip {
  height: 28px;
  padding: 0 8px;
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

.st-help-caps {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 8px;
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
  overflow: visible;
  flex: 1 0 auto;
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
@media (max-width: 960px) {
  html, body {
    height: auto;
    min-height: 100%;
    overflow-x: clip;
  }
  body.st-body {
    height: auto;
    min-height: 100vh;
    overflow-x: clip;
    overflow-y: visible;
  }
  .st-topbar {
    position: sticky;
    top: 0;
    height: var(--st-topbar-h);
    flex: 0 0 var(--st-topbar-h);
    padding: 0 8px;
  }
  .st-app-body {
    overflow: visible;
    min-height: calc(100vh - 44px);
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

@media (max-width: 720px) {
  .st-back-lbl { display: none; }
  .st-tool-pop {
    position: fixed;
    left: 10px;
    right: 10px;
    top: 50px;
    transform: none;
    width: auto;
  }
  .st-pop-grid,
  .st-pop-craft-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .st-brand { font-size: 11.5px; letter-spacing: 0.05em; padding: 0 5px; }
  .st-vdiv { display: none; }
  .st-pop-grid,
  .st-pop-craft-grid {
    grid-template-columns: 1fr;
  }
}
`;

const STUDIO_HUB_CSS = `
.st-hub {
  flex: 0 0 auto;
  width: min(1280px, 100%);
  margin: 0 auto;
  padding: clamp(24px, 3.2vw, 40px) clamp(14px, 2.8vw, 32px) 44px;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

/* ── Editorial Pro Hero Header ── */
.st-hub-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--st-line);
}

.st-hub-hero-l {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 660px;
}

.st-hub-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--st-mono);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--st-muted);
}
.st-hub-eyebrow-dot {
  width: 6px;
  height: 6px;
  border-radius: 1.5px;
  background: var(--st-accent);
}

.st-hub-title {
  margin: 0;
  font-family: var(--st-brand);
  font-size: clamp(28px, 3.4vw, 40px);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.06;
  color: var(--st-ink);
}

.st-hub-sub {
  margin: 0;
  font-size: 14px;
  color: var(--st-muted);
  line-height: 1.55;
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
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--st-muted);
}
.st-cap-pill.ok {
  border-color: rgba(34, 197, 94, 0.24);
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

/* ── 8-Card Architectural Studio Gallery (2 Featured + 3×2 Grid) ── */
.st-hub-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px;
}

.st-tool-card,
.st-hub-card {
  grid-column: span 2;
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--st-panel);
  border: 1px solid var(--st-line);
  border-radius: 12px;
  overflow: hidden;
  isolation: isolate;
  contain: layout paint;
  transition: border-color 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, background 0.2s ease;
}
.st-tool-card.is-featured,
.st-hub-card.is-featured {
  grid-column: span 3;
}
.st-tool-card:hover,
.st-tool-card.is-focused,
.st-hub-card:hover,
.st-hub-card.is-focused {
  border-color: color-mix(in srgb, var(--card-ac) 52%, rgba(255, 255, 255, 0.16));
  background: #151820;
  transform: translateY(-2px);
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.56);
}

/* ── Full-Bleed 16:9 Studio Cover Art (Strictly Contained) ── */
.st-card-media,
.st-hub-media {
  position: relative;
  flex: 0 0 auto;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  isolation: isolate;
  contain: layout paint;
  background: #08090d;
  border-bottom: 1px solid var(--st-line);
}
.st-card-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease;
}
.st-tool-card:hover .st-card-img,
.st-tool-card.is-focused .st-card-img {
  transform: scale(1.04);
}
.st-card-vignette {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(11, 12, 15, 0.18) 0%, rgba(11, 12, 15, 0.05) 36%, rgba(15, 17, 23, 0.88) 100%);
}
.st-card-media-top {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}
.st-card-ic {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: rgba(11, 13, 18, 0.88);
  border: 1px solid color-mix(in srgb, var(--card-ac) 42%, rgba(255, 255, 255, 0.14));
  color: var(--card-ac);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.18s ease, border-color 0.18s ease;
}
.st-tool-card:hover .st-card-ic,
.st-tool-card.is-focused .st-card-ic {
  background: color-mix(in srgb, var(--card-ac) 20%, rgba(11, 13, 18, 0.94));
  border-color: color-mix(in srgb, var(--card-ac) 72%, rgba(255, 255, 255, 0.2));
}
.st-card-badge {
  font-family: var(--st-mono);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  padding: 3px 7px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(11, 13, 18, 0.88);
  color: #dbe2ef;
  white-space: nowrap;
}

.st-card-body {
  flex: 1 1 auto;
  padding: 15px 17px 17px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.st-tool-card.is-featured .st-card-body {
  padding: 18px 20px 19px;
}

.st-card-title {
  margin: 0;
  font-family: var(--st-brand);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--st-ink);
  line-height: 1.2;
}
.st-tool-card.is-featured .st-card-title {
  font-size: 18px;
}

.st-card-desc {
  margin: 0;
  font-size: 12.5px;
  color: var(--st-muted);
  line-height: 1.5;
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
  padding-left: 12px;
  font-size: 11.8px;
  color: #c7cfde;
  line-height: 1.42;
}
.st-card-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 7px;
  width: 5px;
  height: 1.5px;
  background: var(--card-ac);
  opacity: 0.85;
}

.st-card-foot {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.st-card-launch {
  height: 30px;
  padding: 0 12px;
  border-radius: var(--st-radius-sm);
  border: 1px solid color-mix(in srgb, var(--card-ac) 38%, rgba(255, 255, 255, 0.1));
  background: color-mix(in srgb, var(--card-ac) 12%, var(--st-panel-2));
  color: var(--st-ink);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.st-tool-card:hover .st-card-launch,
.st-tool-card.is-focused .st-card-launch {
  background: var(--card-ac);
  border-color: var(--card-ac);
  color: var(--card-ac-ink, #ffffff);
}

/* ── Pro Rust/WASM 11-Engine Section ── */
.st-craft-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 8px;
  border-top: 1px solid var(--st-line);
}
.st-craft-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.st-craft-heading {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--st-brand);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--st-ink);
}
.st-craft-heading .st-ico {
  color: var(--st-accent);
}
.st-craft-meta {
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
}

.st-craft-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
}

.st-craft-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 13px 14px 12px;
  border-radius: 10px;
  background: var(--st-panel);
  border: 1px solid var(--st-line);
  transition: border-color 0.16s ease, background 0.16s ease, transform 0.16s ease;
}
.st-craft-tile:hover,
.st-craft-tile:focus-visible {
  border-color: color-mix(in srgb, var(--craft-ac) 56%, rgba(255, 255, 255, 0.14));
  background: #161922;
  transform: translateY(-1px);
}
.st-craft-tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.st-craft-tile-id {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.st-craft-ic {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--craft-ac);
  background: color-mix(in srgb, var(--craft-ac) 14%, #0d1016);
  border: 1px solid color-mix(in srgb, var(--craft-ac) 34%, transparent);
}
.st-craft-name {
  font-family: var(--st-brand);
  font-size: 13.5px;
  font-weight: 700;
  color: var(--st-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.st-craft-ver {
  font-family: var(--st-mono);
  font-size: 10px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid color-mix(in srgb, var(--craft-ac) 34%, transparent);
  background: color-mix(in srgb, var(--craft-ac) 10%, #0d1016);
  color: color-mix(in srgb, var(--craft-ac) 78%, #ffffff);
  white-space: nowrap;
  flex-shrink: 0;
}
.st-craft-role {
  font-size: 11.5px;
  font-weight: 600;
  color: #cdd5e3;
}
.st-craft-desc {
  margin: 0;
  font-size: 11.5px;
  color: var(--st-muted);
  line-height: 1.45;
}
.st-craft-foot {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--st-mono);
  font-size: 10px;
  color: var(--st-muted);
}
.st-craft-tile:hover .st-craft-open {
  color: var(--craft-ac);
}
.st-craft-open {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 0.15s ease;
}

/* ── Hub Footer Strip ── */
.st-hub-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 16px;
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
.st-hub-foot-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--st-mono);
  font-size: 10.5px;
  color: var(--st-muted);
}

@media (max-width: 1040px) {
  .st-hub-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .st-tool-card,
  .st-tool-card.is-featured,
  .st-hub-card,
  .st-hub-card.is-featured {
    grid-column: span 1;
  }
}

@media (max-width: 640px) {
  .st-hub-grid {
    grid-template-columns: 1fr;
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
  var helpCaps = document.getElementById('stHelpCaps');

  var toolMenuWrap = document.getElementById('stToolMenuWrap');
  var toolMenuBtn = document.getElementById('stToolMenuBtn');
  var toolMenuPop = document.getElementById('stToolMenuPop');
  var siteMenuWrap = document.getElementById('stSiteMenuWrap');
  var siteMenuBtn = document.getElementById('stSiteMenuBtn');
  var siteMenuPop = document.getElementById('stSiteMenuPop');

  function setPopOpen(btn, pop, open) {
    if (!btn || !pop) return;
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function closeMenus() {
    setPopOpen(toolMenuBtn, toolMenuPop, false);
    setPopOpen(siteMenuBtn, siteMenuPop, false);
  }

  if (toolMenuBtn && toolMenuPop) {
    toolMenuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var nextOpen = toolMenuPop.hidden;
      setPopOpen(siteMenuBtn, siteMenuPop, false);
      setPopOpen(toolMenuBtn, toolMenuPop, nextOpen);
    });
  }

  if (siteMenuBtn && siteMenuPop) {
    siteMenuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var nextOpen = siteMenuPop.hidden;
      setPopOpen(toolMenuBtn, toolMenuPop, false);
      setPopOpen(siteMenuBtn, siteMenuPop, nextOpen);
    });
  }

  document.addEventListener('click', function (ev) {
    var target = ev.target;
    if (toolMenuWrap && target instanceof Node && !toolMenuWrap.contains(target)) {
      setPopOpen(toolMenuBtn, toolMenuPop, false);
    }
    if (siteMenuWrap && target instanceof Node && !siteMenuWrap.contains(target)) {
      setPopOpen(siteMenuBtn, siteMenuPop, false);
    }
  });

  if (helpCaps) {
    var hasRec = typeof window.MediaRecorder === 'function';
    var hasAudio = typeof window.AudioContext === 'function' || typeof window.webkitAudioContext === 'function';
    var hasRtc = typeof window.RTCPeerConnection === 'function';
    var hasGl = false;
    try {
      var glc = document.createElement('canvas');
      hasGl = !!(glc.getContext('webgl2') || glc.getContext('webgl'));
    } catch (e) {
      hasGl = false;
    }
    var cores = navigator.hardwareConcurrency || 0;
    var caps = [
      { label: 'MediaRecorder', ok: hasRec },
      { label: 'WebAudio', ok: hasAudio },
      { label: 'WebRTC', ok: hasRtc },
      { label: 'WebGL', ok: hasGl },
      { label: cores ? ('CPU ' + cores + 'T') : 'CPU Local', ok: true }
    ];
    helpCaps.innerHTML = caps.map(function (c) {
      return '<span class="st-badge ' + (c.ok ? 'st-badge-ok' : 'st-badge-warn') + '">' + esc(c.label) + '</span>';
    }).join('');
  }

  function openHelp() {
    closeMenus();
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
    '5': '/studio/drop',
    '6': '/studio/record',
    '7': '/studio/thumb',
    '8': '/studio/tools'
  };

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      closeMenus();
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

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();`;

export const STUDIO_HUB_CLIENT_SCRIPT = `(function () {
  var capBar = document.getElementById('stCapBar');
  if (capBar) {
    var hasRecorder = typeof window.MediaRecorder === 'function';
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
      { label: 'MediaRecorder', ok: hasRecorder, tip: hasRecorder ? 'Локальный рендер и запись видео/экрана доступны' : 'Ограниченная запись видео в текущем браузере' },
      { label: 'WebAudio', ok: hasWebAudio, tip: 'Локальный аудиодвижок DSP и секвенсор' },
      { label: 'WebRTC', ok: hasWebRTC, tip: 'Прямые P2P каналы данных' },
      { label: 'GPU WebGL', ok: hasWebGL, tip: 'Ускорение 3D и графики' },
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

    if (ev.key >= '1' && ev.key <= '8') {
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
  const toolTitleHtml = toolMeta
    ? `${studioIcon(toolMeta.icon, 13)} ${escape(toolMeta.title)}`
    : `${studioIcon('grid', 13)} Навигация по студии`;
  const toolRows: readonly [string, string][] = toolMeta
    ? toolMeta.shortcuts
    : [
        ['1 – 8', 'Мгновенный запуск инструмента'],
        ['← / →', 'Переключение между карточками'],
        ['Enter', 'Открыть выбранный инструмент'],
      ];

  const globalRows: readonly [string, string][] = [
    ['?', 'Показать / скрыть эту справку'],
    ['Esc', 'Закрыть модальное окно'],
    ['Alt + 1..8', 'Перейти в другой инструмент'],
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
      <button type="button" class="st-icon-btn" id="stHelpClose" aria-label="Закрыть">${studioIcon('close', 14)}</button>
    </div>
    <div class="st-modal-body">
      <div class="st-hk-grid">
        <div class="st-hk-group">
          <div class="st-hk-title">Общие команды</div>
          ${renderRows(globalRows)}
        </div>
        <div class="st-hk-group">
          <div class="st-hk-title">${toolTitleHtml}</div>
          ${renderRows(toolRows)}
        </div>
      </div>
      <div class="st-card" style="background:#0f1116;display:flex;flex-direction:column;gap:8px">
        <div class="st-between" style="gap:12px">
          <strong style="font-size:12px;color:var(--st-ink)">Локальный движок обработки</strong>
          <span class="st-badge st-badge-ok"><span class="st-engine-dot" aria-hidden="true"></span>LOCAL ENGINE</span>
        </div>
        <div style="font-size:12px;color:var(--st-muted)">
          Монтаж, фото, аудио, PDF, запись экрана и утилиты выполняются локально в браузере через Canvas, WebAudio, MediaRecorder и WebRTC. Сетевые запросы используются только для опциональных AI-функций.
        </div>
        <div class="st-help-caps" id="stHelpCaps" aria-label="Возможности локального движка"></div>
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

export function renderStudioPage(options: StudioShellOptions): string {
  const theme = STUDIO_TOOL_ACCENTS[options.activeTool];
  const activeMeta = options.activeTool === 'hub' ? null : STUDIO_TOOL_BY_ID[options.activeTool];
  const fullTitle = options.title.includes('GigaStudio')
    ? options.title
    : `${options.title} · GigaStudio`;
  const toolPath =
    options.activeTool === 'hub' ? '/studio' : STUDIO_TOOL_BY_ID[options.activeTool].href;
  const ogUrl = options.publicBaseUrl
    ? `${options.publicBaseUrl.replace(/\/$/, '')}${toolPath}`
    : '';

  const activeTriggerIcon: StudioIconName = activeMeta ? activeMeta.icon : 'grid';
  const activeTriggerLabel = activeMeta ? activeMeta.title : 'Все инструменты';

  const quickToolsMenuHtml = STUDIO_TOOLS.map((tool) => {
    const isActive = options.activeTool === tool.id;
    return `<a class="st-pop-item${isActive ? ' is-active' : ''}" href="${tool.href}" data-tool-tab="${tool.id}" role="menuitem" style="--item-ac:${tool.accent}"${isActive ? ' aria-current="page"' : ''} title="${escape(tool.title)} (Alt+${tool.hotkey})">
      <span class="st-pop-ic" aria-hidden="true">${studioIcon(tool.icon, 14)}</span>
      <span class="st-pop-meta">
        <span class="st-pop-title">${escape(tool.title)}</span>
        <span class="st-pop-sub">${escape(tool.badge)}</span>
      </span>
      <kbd class="st-kbd">${tool.hotkey}</kbd>
    </a>`;
  }).join('');

  const craftToolsMenuHtml = CRAFT_PRO_APPS.map((app) => {
    return `<a class="st-pop-item" href="/studio/craft/${escape(app.id)}" role="menuitem" style="--item-ac:${escape(app.accent)}" title="${escape(app.name)} — ${escape(app.ruRole)}">
      <span class="st-pop-ic" aria-hidden="true">${studioIcon(app.icon, 13)}</span>
      <span class="st-pop-meta">
        <span class="st-pop-title">${escape(app.name)}</span>
        <span class="st-pop-sub">${escape(app.ruRole)}</span>
      </span>
    </a>`;
  }).join('');

  const siteMenuItems: readonly {
    href: string;
    label: string;
    sub: string;
    icon: StudioIconName;
  }[] = [
    { href: '/games', label: 'Игры', sub: 'Пати-комнаты и витрина', icon: 'gamepad' },
    { href: '/arcade', label: 'Аркада', sub: 'Быстрые мини-игры', icon: 'joystick' },
    { href: '/krillion', label: 'Krillion', sub: 'Кооперативный экшен', icon: 'sparkles' },
    { href: '/apps', label: 'Софт', sub: 'Приложения и сборки', icon: 'download' },
  ];

  const siteMenuHtml = siteMenuItems
    .map(
      (item) => `<a class="st-site-item" href="${item.href}" role="menuitem">
        <span class="st-site-item-ic" aria-hidden="true">${studioIcon(item.icon, 14)}</span>
        <span class="st-pop-meta">
          <span class="st-pop-title">${escape(item.label)}</span>
          <span class="st-pop-sub">${escape(item.sub)}</span>
        </span>
      </a>`,
    )
    .join('');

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
    <a class="st-back-link" href="/" title="Вернуться на главную">${studioIcon('arrowLeft', 13)}<span class="st-back-lbl">На сайт</span></a>
    <span class="st-vdiv" aria-hidden="true"></span>
    <a class="st-brand${options.activeTool === 'hub' ? ' active' : ''}" href="/studio"${options.activeTool === 'hub' ? ' aria-current="page"' : ''} title="GigaStudio — все инструменты (Alt+0)"><span class="st-brand-mark" aria-hidden="true">${studioIcon('layers', 14)}</span><span>GIGASTUDIO</span></a>
  </div>
  <nav class="st-top-c" aria-label="Инструменты GigaStudio">
    <div class="st-dd" id="stToolMenuWrap">
      <button type="button" class="st-dd-btn st-tool-trigger" id="stToolMenuBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="stToolMenuPop" title="Переключить инструмент GigaStudio или Craft Pro">
        <span class="st-tool-trigger-ic" aria-hidden="true">${studioIcon(activeTriggerIcon, 14)}</span>
        <span class="st-tool-trigger-lbl">${escape(activeTriggerLabel)}</span>
        <span class="st-dd-caret" aria-hidden="true">${studioIcon('chevronRight', 12)}</span>
      </button>
      <div class="st-pop st-tool-pop" id="stToolMenuPop" role="menu" hidden>
        <div class="st-pop-sec">
          <div class="st-pop-head">
            <strong>Быстрые инструменты · 8</strong>
            <span>Alt + 1..8</span>
          </div>
          <div class="st-pop-grid">${quickToolsMenuHtml}</div>
        </div>
        <div class="st-pop-sec">
          <div class="st-pop-head">
            <strong>Craft Pro WASM · 11</strong>
            <span>Rust / WebAssembly</span>
          </div>
          <div class="st-pop-craft-grid">${craftToolsMenuHtml}</div>
        </div>
        ${
          options.activeTool === 'hub'
            ? ''
            : `<div class="st-pop-foot">
          <a class="st-pop-foot-link" href="/studio" role="menuitem">${studioIcon('grid', 13)}<span>Все инструменты GigaStudio</span></a>
          <kbd class="st-kbd">Alt+0</kbd>
        </div>`
        }
      </div>
    </div>
  </nav>
  <div class="st-top-r">
    <div class="st-dd" id="stSiteMenuWrap">
      <button type="button" class="st-dd-btn st-site-trigger" id="stSiteMenuBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="stSiteMenuPop" title="Перейти в другие разделы сайта">
        <span>Перейти</span>
        <span class="st-dd-caret" aria-hidden="true">${studioIcon('chevronRight', 12)}</span>
      </button>
      <div class="st-pop st-site-pop" id="stSiteMenuPop" role="menu" hidden>${siteMenuHtml}</div>
    </div>
    <button type="button" class="st-help-btn" id="stHelpBtn" title="Горячие клавиши и статус движка (?)" aria-label="Справка и горячие клавиши">?</button>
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
  const cardsHtml = STUDIO_TOOLS.map((tool, index) => {
    const items = tool.features.map((f) => `<li>${escape(f)}</li>`).join('');
    const loadingAttr = index < 2 ? 'eager' : 'lazy';
    return `<a class="st-tool-card st-hub-card${tool.featured ? ' is-featured' : ''}" href="${tool.href}" data-hub-card data-card-id="${tool.id}" style="--card-ac:${tool.accent};--card-ac-ink:${tool.accentInk}">
      <div class="st-card-media st-hub-media">
        <img class="st-card-img" src="${tool.cover}" alt="${escape(tool.title)}" loading="${loadingAttr}" decoding="async">
        <div class="st-card-vignette" aria-hidden="true"></div>
        <div class="st-card-media-top">
          <span class="st-card-ic" aria-hidden="true">${studioIcon(tool.icon, 15)}</span>
          <span class="st-card-badge">${escape(tool.badge)}</span>
        </div>
      </div>
      <div class="st-card-body">
        <h2 class="st-card-title">${escape(tool.title)}</h2>
        <p class="st-card-desc">${escape(tool.summary)}</p>
        <ul class="st-card-list">${items}</ul>
        <div class="st-card-foot">
          <span class="st-card-launch"><span>Открыть</span>${studioIcon('arrowRight', 13)}</span>
          <kbd class="st-kbd" title="Быстрый запуск клавишей ${tool.hotkey}">${tool.hotkey}</kbd>
        </div>
      </div>
    </a>`;
  }).join('');

  const craftProCardsHtml = CRAFT_PRO_APPS.map((app) => {
    const sizeStr = `${app.sizeMb.toFixed(1).replace('.', ',')} МБ`;
    return `<a class="st-craft-tile" href="/studio/craft/${escape(app.id)}" style="--craft-ac:${app.accent}">
      <div class="st-craft-tile-top">
        <span class="st-craft-tile-id">
          <span class="st-craft-ic" aria-hidden="true">${studioIcon(app.icon, 14)}</span>
          <span class="st-craft-name">${escape(app.name)}</span>
        </span>
        <span class="st-craft-ver">${escape(app.tag)}</span>
      </div>
      <div class="st-craft-role">${escape(app.ruRole)}</div>
      <p class="st-craft-desc">${escape(app.desc)}</p>
      <div class="st-craft-foot">
        <span>~${escape(sizeStr)} · WASM</span>
        <span class="st-craft-open"><span>Открыть</span>${studioIcon('arrowRight', 12)}</span>
      </div>
    </a>`;
  }).join('');

  const bodyHtml = `<main class="st-hub">
  <section class="st-hub-hero">
    <div class="st-hub-hero-l">
      <div class="st-hub-eyebrow"><span class="st-hub-eyebrow-dot" aria-hidden="true"></span>GIGASTUDIO · CREATIVE WORKSPACE</div>
      <h1 class="st-hub-title">GigaStudio</h1>
      <p class="st-hub-sub">Восемь студийных инструментов и одиннадцать Rust/WASM-движков в браузере — локальная обработка, без водяных знаков и регистрации.</p>
    </div>
    <div class="st-hub-caps" id="stCapBar" aria-label="Возможности вашего браузера">
      <span class="st-cap-pill"><i></i>Определение движка...</span>
    </div>
  </section>

  <section class="st-hub-grid" aria-label="Студийные инструменты GigaStudio">${cardsHtml}</section>

  <section class="st-craft-section" aria-label="Pro Rust/WASM приложения storytold">
    <div class="st-craft-head">
      <h2 class="st-craft-heading">${studioIcon('cpu', 16)}<span>Pro Rust/WASM Движки · 11 программ storytold</span></h2>
      <span class="st-craft-meta">Apache-2.0 / MIT · Кэшируются на сервере при первом запуске</span>
    </div>
    <div class="st-craft-grid">${craftProCardsHtml}</div>
  </section>

  <footer class="st-hub-foot">
    <div class="st-hub-foot-keys">
      <span>Навигация:</span>
      <kbd class="st-kbd">1</kbd>–<kbd class="st-kbd">8</kbd>
      <span>запуск инструмента ·</span>
      <kbd class="st-kbd">←</kbd><kbd class="st-kbd">→</kbd>
      <span>выбор ·</span>
      <kbd class="st-kbd">?</kbd>
      <span>справка</span>
    </div>
    <span class="st-hub-foot-brand" title="${escape(SERVER_CREDIT)}">${studioIcon('shieldCheck', 13)}<span>Local-First Engine · GigaStudio</span></span>
  </footer>
</main>`;

  return renderStudioPage({
    activeTool: 'hub',
    title: 'GigaStudio — Профессиональная медиа-студия в браузере',
    subtitle:
      'Профессиональная медиа-студия в браузере: видеомонтаж, фото, аудио, PDF, запись экрана, превью 3D, OCR-утилиты и 11 Rust/WASM-движков.',
    bodyHtml,
    extraCss: STUDIO_HUB_CSS,
    clientScript: STUDIO_HUB_CLIENT_SCRIPT,
    publicBaseUrl: options?.publicBaseUrl,
  });
}
