import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import { escape } from './render.js';

export type AppDiscipline = 'deadlock' | 'dota2' | 'valorant' | 'genshin' | 'multi';

export interface DownloadableAppSpec {
  id: 'gigalock' | 'gigalock-replay';
  name: string;
  version: string;
  discipline: AppDiscipline;
  disciplineLabel: string;
  platform: string;
  formatLabel: string;
  fileName: string;
  envUrlKey: string;
  accent: string;
  tagline: string;
  summary: string;
  webHref: string;
  webLabel: string;
  quickCmdLabel: string;
  quickCmd: string;
  metrics: readonly { value: string; label: string }[];
  features: readonly { title: string; detail: string }[];
  requirements: readonly string[];
  installSteps: readonly string[];
}

export interface ResolvedAppBinary {
  spec: DownloadableAppSpec;
  available: boolean;
  downloadUrl: string | null;
  isExternal: boolean;
  sizeBytes: number | null;
  sizeLabel: string;
  sha256: string | null;
  updatedIso: string | null;
}

export interface RoadmapAppSpec {
  id: string;
  name: string;
  discipline: AppDiscipline;
  disciplineLabel: string;
  stage: 'Скоро' | 'Концепт';
  accent: string;
  stack: string;
  safety: string;
  tagline: string;
  bullets: readonly string[];
}

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Unbounded:wght@400;600;700&display=swap" media="print" onload="this.media='all'">`;

export const DOWNLOADABLE_APPS: readonly DownloadableAppSpec[] = [
  {
    id: 'gigalock',
    name: 'GigaLock',
    version: '0.1.0',
    discipline: 'deadlock',
    disciplineLabel: 'Deadlock',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable .exe',
    fileName: 'gigalock.exe',
    envUrlKey: 'GIGALOCK_DOWNLOAD_URL',
    accent: '#c8ff2e',
    tagline: 'Лайв-трекер, 6v6 контрпик и прозрачный HUD-оверлей без Overwolf',
    summary:
      'Автономное desktop-приложение на Rust + Tauri v2. Подхватывает локальный аккаунт Steam, следит за стартом матча по console.log, держит поверх игры лёгкие таймеры объектов и открывает разбор сразу после финала.',
    webHref: '/deadlock/live',
    webLabel: 'Лайв-скаут в браузере →',
    quickCmdLabel: 'Параметр запуска Steam',
    quickCmd: '-condebug',
    metrics: [
      { value: '~25 МБ', label: 'RAM в фоне' },
      { value: 'Alt+O', label: 'Показ HUD' },
      { value: '0%', label: 'Рекламы и трекинга' },
    ],
    features: [
      { title: 'Авто-вход через Steam VDF', detail: 'Определяет профиль локально без паролей и OAuth-окон.' },
      { title: 'Click-through HUD-оверлей', detail: 'Прозрачная панель поверх игры: таймеры Мид-Босса, урны и бафов, аудио-cue за 30с.' },
      { title: 'Авто-старт и пост-матч', detail: 'Инкрементально читает console.log (-condebug) и подтягивает сводку + копирование в Discord.' },
      { title: 'Лайв-скаут и 6v6 контрпик', detail: 'Оценка шансов команд, опасные связки и пики против вражеского драфта.' },
      { title: 'Мета, билды и карта смертей', detail: 'Глобальный тир-лист, готовые ID билдов, 1v1 сравнение и инспектор матчей.' },
      { title: 'Трей и автозапуск', detail: 'Сворачивается в системный трей и запускается вместе с Windows по тумблеру.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Microsoft Edge WebView2 (встроен в Windows 11)', 'Флаг -condebug в параметрах запуска Deadlock для авто-таймеров'],
    installSteps: [
      'Скачай gigalock.exe в любую удобную папку — установщик не нужен.',
      'В Steam: ПКМ по Deadlock → Свойства → Параметры запуска → добавь -condebug.',
      'Запусти gigalock.exe. Хоткеи HUD: Alt+O (показать/скрыть), Alt+L (клики), Alt+1/2/3 (таймеры).',
    ],
  },
  {
    id: 'gigalock-replay',
    name: 'GigaLock Replay',
    version: '0.1.0',
    discipline: 'deadlock',
    disciplineLabel: 'Deadlock · Source 2',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable CLI .exe',
    fileName: 'gigalock-replay.exe',
    envUrlKey: 'GIGALOCK_REPLAY_DOWNLOAD_URL',
    accent: '#5eb2ff',
    tagline: 'Парсер Source 2 реплеев (.dem / zstd / bzip2) для 2D режиссёрского театра',
    summary:
      'Нативный консольный движок на Rust (source2-demo 0.6.1). За доли секунды распаковывает матч прямо с серверов Valve или с диска, извлекает траектории всех героев и находит ошибки, которые не видны в обычной таблице.',
    webHref: '/deadlock/match/151765909/replay',
    webLabel: 'Открыть 2D-плеер →',
    quickCmdLabel: 'Быстрый запуск в PowerShell',
    quickCmd: '.\\gigalock-replay.exe --match 151765909 -o match_151765909.json',
    metrics: [
      { value: '~0.4 сек', label: 'Разбор реплея' },
      { value: 'zstd / bz2', label: 'Авто-детект файла' },
      { value: 'demo_gototick', label: 'Прыжок в клип' },
    ],
    features: [
      { title: 'Загрузка по ID матча', detail: 'Берёт demo_url через deadlock-api salts и распаковывает поток напрямую в памяти.' },
      { title: 'Точные координаты мира', detail: 'Сэмплирует позиции всех героев (шаг от 0.25с до 5с), HP/maxHP, уровень и души.' },
      { title: 'Готовый ульт при смерти', detail: 'Фиксирует смерти, когда ультимейт уже откатился и не был нажат.' },
      { title: 'Кэш на руках и изоляция', detail: 'Отмечает соло-смерти далеко от команды (> 22м) и нерастраченные 2 200+ душ.' },
      { title: 'Клипы с demo_gototick', detail: 'Собирает плейлист ошибок и стычек с готовой консольной командой для клиента игры.' },
      { title: 'Приватный drag-and-drop', detail: 'Итоговый JSON (~250 КБ) читается локально в браузере — без загрузки на сервер.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Никаких внешних DLL, Python или .NET', 'Для --match реплей должен быть доступен на CDN Valve (обычно последние ~14 дней)'],
    installSteps: [
      'Скачай gigalock-replay.exe и открой PowerShell в папке с файлом.',
      'Выполни: .\\gigalock-replay.exe --match <ID_МАТЧА> -o match.json (или укажи путь к локальному .dem).',
      'Перетащи match.json на страницу 2D-разбора матча /deadlock/match/<ID>/replay.',
    ],
  },
];

export const ROADMAP_APPS: readonly RoadmapAppSpec[] = [
  {
    id: 'gigalock-studio',
    name: 'GigaLock Studio',
    discipline: 'deadlock',
    disciplineLabel: 'Deadlock',
    stage: 'Скоро',
    accent: '#c8ff2e',
    stack: 'Rust · Tauri v2 · NVENC / AMF',
    safety: '100% локально · Windows Capture + .dem',
    tagline: 'Единый комбайн: трекер + встроенный 2D-плеер + авто-нарезка MP4-хайлайтов.',
    bullets: [
      'Кольцевая запись экрана через GPU (минимальная просадка FPS).',
      'Авто-вырезка клипов ошибок и мульти-киллов по тикам из .dem сразу после матча.',
      'Склейка в вертикальный Shorts / Reels или один клик «Отправить в Discord».',
    ],
  },
  {
    id: 'gigadota-hud',
    name: 'GigaDota Draft',
    discipline: 'dota2',
    disciplineLabel: 'Dota 2',
    stage: 'Концепт',
    accent: '#ff7a59',
    stack: 'Rust · Valve GSI · OpenDota API',
    safety: 'Официальный Game State Integration',
    tagline: 'Живой оверлей на официальном протоколе Valve GSI и умный помощник пиков.',
    bullets: [
      'Точные окна Рошана, Торментора, рун мудрости и стаков с тихими подсказками.',
      'Контрпик-сетка и синергия лайнов по патчу прямо во время драфта.',
      'Трекер байбеков, темпа нетворса и авто-отправка сводки после трона.',
    ],
  },
  {
    id: 'gigadota-replay',
    name: 'GigaDota Replay AI',
    discipline: 'dota2',
    disciplineLabel: 'Dota 2',
    stage: 'Концепт',
    accent: '#f5a623',
    stack: 'Rust · source2-demo (dota)',
    safety: 'Офлайн-парсинг .dem файлов',
    tagline: 'Авто-разбор реплеев Dota 2 за секунду: где реально проиграли темп.',
    bullets: [
      'Детектор смертей с ненажатым BKB, ультой, Wand или Cheese.',
      'Карта вардов, смок-выходов и пустых минут без фарма или давления.',
      'Режиссёрский 2D-автопоказ ключевых драк с прыжком по тикам в клиенте.',
    ],
  },
  {
    id: 'gigaval-clip',
    name: 'GigaVal Clip',
    discipline: 'valorant',
    disciplineLabel: 'Valorant',
    stage: 'Концепт',
    accent: '#ff4655',
    stack: 'Rust · WGC GPU · CV килл-детектор',
    safety: 'Vanguard-safe · ноль чтения памяти',
    tagline: 'Безопасный локальный клиппер клатчей и дневник ошибок по раундам.',
    bullets: [
      'Ловит киллы, эйсы и смерти по видеокадру — без хуков в процесс игры.',
      'Автоматически сохраняет последние 20–45с раунда на диск без ручных хоткеев.',
      'Каталог кодов прицелов, трекер сенсы и заметки по картам/агентам.',
    ],
  },
  {
    id: 'gigawish-sync',
    name: 'GigaWish Sync',
    discipline: 'genshin',
    disciplineLabel: 'Genshin Impact',
    stage: 'Концепт',
    accent: '#7cd7ff',
    stack: 'Rust · Tauri v2 · Enka API',
    safety: 'Только кэш истории молитв и UID',
    tagline: 'Счётчик круток, пити 50/50 и мини-виджет смолы в системном трее.',
    bullets: [
      'Импорт истории всех баннеров в один клик с расчётом удачи и Capturing Radiance.',
      'Напоминания о смоле, параметрическом преобразователе и сбросе Бездны/Театра.',
      'Синхронизация карточек билдов и CV/RV-грейдов с клубным топом портала.',
    ],
  },
  {
    id: 'gigascrim-agent',
    name: 'GigaScrim Agent',
    discipline: 'multi',
    disciplineLabel: 'Турниры сервера',
    stage: 'Концепт',
    accent: '#b794ff',
    stack: 'Rust · OBS WebSocket · Discord',
    safety: 'Интеграция с нашим GigaBot API',
    tagline: 'Агент для кастомок, клановых праков и красивых комьюнити-трансляций.',
    bullets: [
      'Ставит метки хайлайтов по всплеску громкости микрофона или одной клавише.',
      'Подключает живую драфт-сцену и счёт серии прямо в OBS комментатора.',
      'Отправляет скрин/реплей итога матча напрямую в турнирную сетку бота.',
    ],
  },
];

const BY_FILENAME = new Map<string, DownloadableAppSpec>(DOWNLOADABLE_APPS.map((a) => [a.fileName, a]));
const hashCache = new Map<string, { mtimeMs: number; size: number; sha256: string }>();

export function defaultDownloadsDir(): string {
  const fromEnv = process.env['PUBLIC_DOWNLOADS_DIR']?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return path.resolve(process.cwd(), 'public', 'downloads');
}

function fmtSize(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(2)} МБ`;
  return `${Math.round(bytes / 1024)} КБ`;
}

function fileSha256Cached(filePath: string, mtimeMs: number, size: number): string {
  const cached = hashCache.get(filePath);
  if (cached && cached.mtimeMs === mtimeMs && cached.size === size) return cached.sha256;
  const sha256 = createHash('sha256').update(readFileSync(filePath)).digest('hex');
  hashCache.set(filePath, { mtimeMs, size, sha256 });
  return sha256;
}

export function scanDownloadableApps(options: {
  downloadsDir?: string;
  env?: NodeJS.ProcessEnv;
} = {}): ResolvedAppBinary[] {
  const dir = options.downloadsDir ?? defaultDownloadsDir();
  const env = options.env ?? process.env;
  return DOWNLOADABLE_APPS.map((spec) => {
    const extUrl = env[spec.envUrlKey]?.trim() || '';
    const fullPath = path.join(dir, spec.fileName);
    if (existsSync(fullPath)) {
      const st = statSync(fullPath);
      if (st.isFile() && st.size > 0) {
        return {
          spec,
          available: true,
          downloadUrl: extUrl || `/downloads/${spec.fileName}`,
          isExternal: Boolean(extUrl),
          sizeBytes: st.size,
          sizeLabel: fmtSize(st.size),
          sha256: fileSha256Cached(fullPath, st.mtimeMs, st.size),
          updatedIso: st.mtime.toISOString(),
        };
      }
    }
    if (extUrl) {
      return {
        spec,
        available: true,
        downloadUrl: extUrl,
        isExternal: true,
        sizeBytes: null,
        sizeLabel: 'Внешний релиз',
        sha256: null,
        updatedIso: null,
      };
    }
    return {
      spec,
      available: false,
      downloadUrl: null,
      isExternal: false,
      sizeBytes: null,
      sizeLabel: 'Сборка не приложена',
      sha256: null,
      updatedIso: null,
    };
  });
}

function renderGigaLockArtwork(): string {
  return `<svg class="app-art" viewBox="0 0 480 300" role="img" aria-label="Превью интерфейса GigaLock и прозрачного HUD-оверлея">
  <defs>
    <linearGradient id="glBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d1726"/>
      <stop offset="100%" stop-color="#050912"/>
    </linearGradient>
    <radialGradient id="glGlow" cx="76%" cy="22%" r="58%">
      <stop offset="0%" stop-color="rgba(200,255,46,0.28)"/>
      <stop offset="100%" stop-color="rgba(200,255,46,0)"/>
    </radialGradient>
  </defs>
  <rect width="480" height="300" rx="18" fill="url(#glBg)"/>
  <rect width="480" height="300" rx="18" fill="url(#glGlow)"/>
  <!-- Main window shell -->
  <rect x="20" y="20" width="440" height="222" rx="14" fill="#080e1a" stroke="rgba(255,255,255,0.12)"/>
  <rect x="20" y="20" width="112" height="222" rx="14" fill="#0b1222"/>
  <rect x="118" y="20" width="14" height="222" fill="#0b1222"/>
  <line x1="132" y1="20" x2="132" y2="242" stroke="rgba(255,255,255,0.08)"/>
  <!-- Logo & sidebar items -->
  <rect x="34" y="34" width="20" height="20" rx="6" fill="rgba(200,255,46,0.2)" stroke="#c8ff2e"/>
  <circle cx="44" cy="44" r="4" fill="#c8ff2e"/>
  <text x="61" y="47" fill="#f3f7ff" font-family="Unbounded, sans-serif" font-size="9" font-weight="700">GIGALOCK</text>
  <rect x="31" y="68" width="90" height="22" rx="7" fill="rgba(200,255,46,0.16)" stroke="rgba(200,255,46,0.5)"/>
  <text x="41" y="82" fill="#d8ff66" font-family="JetBrains Mono, monospace" font-size="8">● Лайв 6v6</text>
  <text x="41" y="106" fill="#7c8da8" font-family="JetBrains Mono, monospace" font-size="7.5">Контрпик</text>
  <text x="41" y="124" fill="#7c8da8" font-family="JetBrains Mono, monospace" font-size="7.5">Мета и билды</text>
  <text x="41" y="142" fill="#7c8da8" font-family="JetBrains Mono, monospace" font-size="7.5">Разбор матча</text>
  <text x="41" y="160" fill="#7c8da8" font-family="JetBrains Mono, monospace" font-size="7.5">Сравнение 1v1</text>
  <rect x="31" y="198" width="90" height="32" rx="8" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)"/>
  <text x="40" y="212" fill="#c8ff2e" font-family="JetBrains Mono, monospace" font-size="7">RAM 25.1 MB</text>
  <text x="40" y="223" fill="#6f809c" font-family="JetBrains Mono, monospace" font-size="6.5">NO OVERWOLF</text>
  <!-- Content KPI row -->
  <text x="148" y="45" fill="#7d8fa9" font-family="JetBrains Mono, monospace" font-size="7">LIVE SCOUT · PREDICTED WIN</text>
  <text x="148" y="68" fill="#c8ff2e" font-family="Unbounded, sans-serif" font-size="20" font-weight="700">58.4%</text>
  <rect x="256" y="40" width="90" height="32" rx="8" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.08)"/>
  <text x="266" y="53" fill="#7d8fa9" font-family="JetBrains Mono, monospace" font-size="6.5">AMBER AVG</text>
  <text x="266" y="65" fill="#f5a623" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600">Phantom IV</text>
  <rect x="354" y="40" width="90" height="32" rx="8" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.08)"/>
  <text x="364" y="53" fill="#7d8fa9" font-family="JetBrains Mono, monospace" font-size="6.5">THREAT #1</text>
  <text x="364" y="65" fill="#ff7d78" font-family="JetBrains Mono, monospace" font-size="9" font-weight="600">Haze · 64%</text>
  <!-- Power bar -->
  <rect x="148" y="84" width="296" height="8" rx="4" fill="rgba(94,178,255,0.35)"/>
  <rect x="148" y="84" width="174" height="8" rx="4" fill="#c8ff2e"/>
  <!-- 6v6 mini rows -->
  <g font-family="JetBrains Mono, monospace" font-size="7.2">
    <rect x="148" y="104" width="142" height="22" rx="6" fill="rgba(245,166,35,0.09)" stroke="rgba(245,166,35,0.28)"/>
    <text x="156" y="118" fill="#f4f7ff">Haze</text><text x="281" y="118" text-anchor="end" fill="#c8ff2e">61% · 3.8</text>
    <rect x="148" y="132" width="142" height="22" rx="6" fill="rgba(245,166,35,0.06)" stroke="rgba(255,255,255,0.07)"/>
    <text x="156" y="146" fill="#f4f7ff">Abrams</text><text x="281" y="146" text-anchor="end" fill="#6ee0c4">55% · 3.1</text>
    <rect x="148" y="160" width="142" height="22" rx="6" fill="rgba(245,166,35,0.06)" stroke="rgba(255,255,255,0.07)"/>
    <text x="156" y="174" fill="#f4f7ff">Paradox</text><text x="281" y="174" text-anchor="end" fill="#6ee0c4">54% · 4.0</text>
    <rect x="148" y="188" width="142" height="22" rx="6" fill="rgba(245,166,35,0.06)" stroke="rgba(255,255,255,0.07)"/>
    <text x="156" y="202" fill="#f4f7ff">Dynamo</text><text x="281" y="202" text-anchor="end" fill="#9fb0c9">52% · 3.5</text>

    <rect x="302" y="104" width="142" height="22" rx="6" fill="rgba(94,178,255,0.09)" stroke="rgba(94,178,255,0.28)"/>
    <text x="310" y="118" fill="#f4f7ff">Infernus</text><text x="435" y="118" text-anchor="end" fill="#ff8e89">64% · 4.2</text>
    <rect x="302" y="132" width="142" height="22" rx="6" fill="rgba(94,178,255,0.06)" stroke="rgba(255,255,255,0.07)"/>
    <text x="310" y="146" fill="#f4f7ff">Lash</text><text x="435" y="146" text-anchor="end" fill="#9fb0c9">51% · 2.9</text>
    <rect x="302" y="160" width="142" height="22" rx="6" fill="rgba(94,178,255,0.06)" stroke="rgba(255,255,255,0.07)"/>
    <text x="310" y="174" fill="#f4f7ff">Seven</text><text x="435" y="174" text-anchor="end" fill="#9fb0c9">49% · 2.4</text>
    <rect x="302" y="188" width="142" height="22" rx="6" fill="rgba(94,178,255,0.06)" stroke="rgba(255,255,255,0.07)"/>
    <text x="310" y="202" fill="#f4f7ff">Kelvin</text><text x="435" y="202" text-anchor="end" fill="#9fb0c9">48% · 3.0</text>
  </g>
  <!-- Floating overlay pill -->
  <rect x="64" y="246" width="352" height="38" rx="12" fill="rgba(5,10,20,0.95)" stroke="rgba(200,255,46,0.68)" stroke-width="1.3"/>
  <g font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="600">
    <circle cx="84" cy="265" r="3.5" fill="#c8ff2e"/>
    <text x="95" y="268" fill="#d8ff66">HUD</text>
    <text x="132" y="268" fill="#f5a623">МОСТ 00:42</text>
    <text x="214" y="268" fill="#6ee0c4">УРНА 02:18</text>
    <text x="296" y="268" fill="#ff8e89">БОСС 06:05</text>
    <text x="374" y="268" fill="#7d8fa9">Alt+O</text>
  </g>
</svg>`;
}

function renderReplayArtwork(): string {
  return `<svg class="app-art" viewBox="0 0 480 300" role="img" aria-label="Превью 2D траекторий и детектора ошибок GigaLock Replay">
  <defs>
    <linearGradient id="rpBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1628"/>
      <stop offset="100%" stop-color="#040811"/>
    </linearGradient>
    <radialGradient id="rpSpot" cx="62%" cy="44%" r="36%">
      <stop offset="0%" stop-color="rgba(239,108,102,0.28)"/>
      <stop offset="100%" stop-color="rgba(239,108,102,0)"/>
    </radialGradient>
  </defs>
  <rect width="480" height="300" rx="18" fill="url(#rpBg)"/>
  <!-- Tactical grid -->
  <g stroke="rgba(94,178,255,0.09)" stroke-width="1">
    <line x1="80" y1="0" x2="80" y2="300"/><line x1="160" y1="0" x2="160" y2="300"/>
    <line x1="240" y1="0" x2="240" y2="300"/><line x1="320" y1="0" x2="320" y2="300"/>
    <line x1="400" y1="0" x2="400" y2="300"/>
    <line x1="0" y1="60" x2="480" y2="60"/><line x1="0" y1="120" x2="480" y2="120"/>
    <line x1="0" y1="180" x2="480" y2="180"/><line x1="0" y1="240" x2="480" y2="240"/>
  </g>
  <!-- Lane arcs -->
  <path d="M55 268 Q125 140 240 132 T425 28" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="14" stroke-linecap="round"/>
  <path d="M55 268 Q260 245 425 28" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="10" stroke-linecap="round"/>
  <path d="M55 268 Q105 55 425 28" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="10" stroke-linecap="round"/>
  <rect width="480" height="300" rx="18" fill="url(#rpSpot)"/>
  <!-- Hero trails -->
  <path d="M124 214 C168 188 210 176 252 150 C274 137 288 134 298 132" fill="none" stroke="#f5a623" stroke-width="3" stroke-linecap="round" opacity="0.88"/>
  <path d="M88 228 C122 212 146 202 172 194" fill="none" stroke="#f5a623" stroke-width="2.2" stroke-dasharray="4 4" opacity="0.55"/>
  <path d="M366 72 C344 96 326 108 308 124" fill="none" stroke="#5eb2ff" stroke-width="3" stroke-linecap="round" opacity="0.92"/>
  <path d="M398 122 C368 126 346 128 326 136" fill="none" stroke="#5eb2ff" stroke-width="2.5" stroke-linecap="round" opacity="0.72"/>
  <!-- Distance callout (isolation) -->
  <line x1="172" y1="194" x2="298" y2="132" stroke="rgba(239,108,102,0.58)" stroke-width="1.4" stroke-dasharray="3 3"/>
  <rect x="196" y="152" width="62" height="16" rx="5" fill="rgba(5,9,18,0.9)" stroke="rgba(239,108,102,0.45)"/>
  <text x="227" y="163" text-anchor="middle" fill="#ff9d99" font-family="JetBrains Mono, monospace" font-size="7">28м до тимы</text>
  <!-- Spotlight rings -->
  <circle cx="298" cy="132" r="34" fill="none" stroke="rgba(239,108,102,0.38)" stroke-width="1.5"/>
  <circle cx="298" cy="132" r="22" fill="none" stroke="#ef6c66" stroke-width="2.2"/>
  <!-- Hero nodes -->
  <g font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" text-anchor="middle">
    <circle cx="298" cy="132" r="11" fill="#080e1a" stroke="#f5a623" stroke-width="2.5"/>
    <text x="298" y="135" fill="#fff">HAZ</text>
    <circle cx="172" cy="194" r="9.5" fill="#080e1a" stroke="#f5a623" stroke-width="2"/>
    <text x="172" y="197" fill="#fff">ABR</text>
    <circle cx="318" cy="112" r="9.5" fill="#080e1a" stroke="#5eb2ff" stroke-width="2.2"/>
    <text x="318" y="115" fill="#fff">LSH</text>
    <circle cx="332" cy="140" r="9.5" fill="#080e1a" stroke="#5eb2ff" stroke-width="2.2"/>
    <text x="332" y="143" fill="#fff">VEN</text>
  </g>
  <!-- Top HUD badge -->
  <rect x="18" y="16" width="168" height="24" rx="999" fill="rgba(4,8,16,0.88)" stroke="rgba(94,178,255,0.45)"/>
  <text x="32" y="31" fill="#8ec9ff" font-family="JetBrains Mono, monospace" font-size="7.5">● SOURCE 2 · 64 TICK · 0.4s</text>
  <rect x="342" y="16" width="120" height="24" rx="999" fill="rgba(239,108,102,0.18)" stroke="rgba(239,108,102,0.58)"/>
  <text x="402" y="31" text-anchor="middle" fill="#ff9d99" font-family="JetBrains Mono, monospace" font-size="7.2">СТОП-КАДР · 1/12</text>
  <!-- Freeze callout card -->
  <rect x="18" y="216" width="444" height="66" rx="13" fill="rgba(6,11,22,0.94)" stroke="rgba(239,108,102,0.68)"/>
  <text x="34" y="238" fill="#f4f7ff" font-family="Unbounded, sans-serif" font-size="9.5" font-weight="600">07:51 · Ошибка · Haze</text>
  <rect x="326" y="224" width="122" height="20" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)"/>
  <text x="387" y="237" text-anchor="middle" fill="#d5e2f5" font-family="JetBrains Mono, monospace" font-size="7">demo_gototick 29760</text>
  <text x="34" y="255" fill="#c9d6ea" font-family="Inter, sans-serif" font-size="8.5">Умер с готовым ультимейтом и 3 400 душ на руках в 28м от команды.</text>
  <rect x="34" y="267" width="414" height="3" rx="2" fill="rgba(255,255,255,0.1)"/>
  <rect x="34" y="267" width="268" height="3" rx="2" fill="#5eb2ff"/>
</svg>`;
}

const APPS_STYLE = `
:root {
  --bg: #03060f;
  --ink: #eef3fb;
  --muted: #98a7bf;
  --faint: #677792;
  --line: rgba(255, 255, 255, 0.09);
  --line-hi: rgba(255, 255, 255, 0.19);
  --card: rgba(9, 14, 27, 0.78);
  --accent: #c8ff2e;
  --blue: #5eb2ff;
  --display: 'Unbounded', system-ui, sans-serif;
  --body: 'Inter', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--body);
  line-height: 1.5;
  min-height: 100vh;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
.ambient-gl { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; opacity: 0.72; }
.aura {
  position: fixed; inset: 0; z-index: 0; pointer-events: none;
  background:
    radial-gradient(ellipse 64% 46% at 16% -6%, rgba(200,255,46,0.11), transparent 62%),
    radial-gradient(ellipse 56% 44% at 86% 6%, rgba(94,178,255,0.12), transparent 60%),
    radial-gradient(ellipse 50% 40% at 50% 100%, rgba(183,148,255,0.08), transparent 64%);
}
.topbar {
  position: sticky; top: 0; z-index: 20;
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  padding: 0.78rem clamp(1rem, 3.2vw, 2.4rem);
  background: rgba(3, 6, 15, 0.78);
  backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--line);
}
.nav-row { display: flex; align-items: center; gap: 0.42rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.34rem;
  padding: 0.34rem 0.76rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.03);
  color: var(--muted); text-decoration: none;
  font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.03em;
  transition: color 0.16s, border-color 0.16s, background 0.16s;
}
.chip:hover { color: var(--ink); border-color: var(--line-hi); background: rgba(255,255,255,0.07); }
.chip.active { color: #050912; background: var(--accent); border-color: var(--accent); font-weight: 600; }
.wrap { position: relative; z-index: 2; max-width: 1220px; margin: 0 auto; padding: clamp(2rem, 4.8vw, 3.8rem) clamp(1rem, 3vw, 2rem) 4rem; }

/* Hero */
.hero {
  position: relative;
  padding: clamp(1.8rem, 4vw, 3.1rem);
  border-radius: 28px;
  border: 1px solid var(--line-hi);
  background: linear-gradient(155deg, rgba(13, 21, 39, 0.88), rgba(6, 10, 20, 0.92));
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255,255,255,0.1);
  overflow: hidden;
}
.hero::after {
  content: '';
  position: absolute; top: -120px; right: -100px; width: 380px; height: 380px; border-radius: 50%;
  background: radial-gradient(circle, rgba(200,255,46,0.18), transparent 68%);
  pointer-events: none;
}
.eyebrow {
  display: inline-flex; align-items: center; gap: 0.45rem;
  padding: 0.28rem 0.78rem; border-radius: 999px;
  border: 1px solid rgba(200,255,46,0.38); background: rgba(200,255,46,0.09);
  color: #dcff75; font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.12em; text-transform: uppercase;
}
.hero h1 {
  margin: 1rem 0 0;
  font-family: var(--display);
  font-size: clamp(1.75rem, 4vw, 3.1rem);
  line-height: 1.12;
  letter-spacing: -0.025em;
  max-width: 18ch;
}
.hero h1 em { font-style: normal; color: var(--accent); }
.hero-sub {
  margin: 1rem 0 0;
  font-size: clamp(0.95rem, 1.35vw, 1.08rem);
  color: #b7c5db;
  max-width: 62ch;
}
.hero-cta { display: flex; align-items: center; gap: 0.7rem; flex-wrap: wrap; margin-top: 1.55rem; }
.btn-primary, .btn-secondary {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  padding: 0.78rem 1.35rem; border-radius: 13px;
  font-family: var(--display); font-size: 0.74rem; font-weight: 600;
  text-decoration: none; cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.18s ease, background 0.15s ease, border-color 0.15s ease;
}
.btn-primary {
  background: var(--btn-ac, var(--accent)); color: #050912; border: 1px solid transparent;
  box-shadow: 0 10px 30px color-mix(in srgb, var(--btn-ac, var(--accent)) 30%, transparent);
}
.btn-primary:hover { transform: translateY(-2px); box-shadow: 0 16px 36px color-mix(in srgb, var(--btn-ac, var(--accent)) 44%, transparent); }
.btn-primary.disabled { opacity: 0.45; pointer-events: none; box-shadow: none; }
.btn-secondary {
  background: rgba(255,255,255,0.05); color: var(--ink); border: 1px solid var(--line-hi);
}
.btn-secondary:hover { background: rgba(255,255,255,0.11); transform: translateY(-1px); }

.stats-strip {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem;
  margin-top: 1.9rem; padding-top: 1.45rem; border-top: 1px solid var(--line);
}
@media (max-width: 780px) { .stats-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.stat-tile b { display: block; font-family: var(--display); font-size: clamp(1.05rem, 1.8vw, 1.42rem); color: var(--ink); }
.stat-tile span { display: block; margin-top: 0.15rem; font-family: var(--mono); font-size: 0.62rem; color: var(--muted); }

/* Filter toolbar */
.section-bar {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  margin: 2.5rem 0 1.15rem;
}
.section-bar h2 { margin: 0; font-family: var(--display); font-size: clamp(1.1rem, 2vw, 1.5rem); letter-spacing: -0.015em; }
.section-bar p { margin: 0.25rem 0 0; font-size: 0.86rem; color: var(--muted); }
.filters { display: flex; gap: 0.38rem; flex-wrap: wrap; }
.flt-btn {
  padding: 0.38rem 0.82rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.025);
  color: var(--muted); font-family: var(--mono); font-size: 0.62rem; cursor: pointer;
  transition: all 0.15s ease;
}
.flt-btn:hover { color: var(--ink); border-color: var(--line-hi); }
.flt-btn.on { color: #050912; background: var(--accent); border-color: var(--accent); font-weight: 600; }

/* Flagship release cards */
.release-stack { display: grid; gap: 1.35rem; }
.rel-card {
  position: relative;
  display: grid; grid-template-columns: minmax(0, 1.12fr) minmax(300px, 0.88fr); gap: 1.5rem;
  padding: clamp(1.25rem, 2.8vw, 2rem);
  border-radius: 24px;
  border: 1px solid var(--line-hi);
  border-top: 2px solid var(--ac, var(--accent));
  background: var(--card);
  backdrop-filter: blur(14px);
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.42);
  transition: border-color 0.2s ease, transform 0.2s ease;
}
.rel-card:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--ac, var(--accent)) 55%, rgba(255,255,255,0.2)); }
@media (max-width: 940px) { .rel-card { grid-template-columns: 1fr; } }
.rel-meta { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.pill {
  display: inline-flex; align-items: center; gap: 0.3rem;
  padding: 0.2rem 0.62rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.06em; text-transform: uppercase;
  border: 1px solid var(--line); background: rgba(255,255,255,0.04); color: var(--muted);
}
.pill.live { border-color: color-mix(in srgb, var(--ac, var(--accent)) 55%, transparent); color: var(--ac, var(--accent)); background: color-mix(in srgb, var(--ac, var(--accent)) 13%, transparent); font-weight: 600; }
.rel-title { margin: 0.72rem 0 0; font-family: var(--display); font-size: clamp(1.35rem, 2.3vw, 1.9rem); display: flex; align-items: baseline; gap: 0.55rem; flex-wrap: wrap; }
.rel-title small { font-family: var(--mono); font-size: 0.68rem; color: var(--faint); font-weight: 500; }
.rel-tag { margin: 0.35rem 0 0; font-size: 0.98rem; color: #e2ebf8; font-weight: 500; }
.rel-desc { margin: 0.48rem 0 0; font-size: 0.86rem; color: var(--muted); }
.feat-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.58rem; margin-top: 1.1rem; }
@media (max-width: 600px) { .feat-grid { grid-template-columns: 1fr; } }
.feat-item {
  padding: 0.62rem 0.76rem; border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.065); background: rgba(255,255,255,0.024);
}
.feat-item b { display: block; font-size: 0.78rem; color: var(--ink); font-weight: 600; }
.feat-item span { display: block; margin-top: 0.14rem; font-size: 0.73rem; color: var(--muted); line-height: 1.38; }
.rel-actions { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; margin-top: 1.2rem; }
.rel-visual { display: grid; align-content: start; gap: 0.72rem; }
.app-art { width: 100%; height: auto; display: block; border-radius: 16px; border: 1px solid var(--line-hi); box-shadow: 0 18px 42px rgba(0,0,0,0.48); }
.mini-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
.mk-box { padding: 0.55rem 0.66rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(4,7,15,0.72); text-align: center; }
.mk-box b { display: block; font-family: var(--mono); font-size: 0.76rem; color: var(--ac, var(--accent)); }
.mk-box span { display: block; margin-top: 0.1rem; font-family: var(--mono); font-size: 0.55rem; color: var(--faint); }
.cmd-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  padding: 0.5rem 0.7rem; border-radius: 11px;
  border: 1px solid var(--line); background: rgba(3,6,14,0.9);
  font-family: var(--mono); font-size: 0.61rem;
}
.cmd-bar > div { min-width: 0; overflow-x: auto; }
.cmd-bar small { display: block; font-size: 0.52rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--faint); margin-bottom: 2px; }
.cmd-bar code { color: #d5e3f7; white-space: nowrap; }
.copy-btn {
  flex-shrink: 0; padding: 0.3rem 0.62rem; border-radius: 8px;
  border: 1px solid var(--line-hi); background: rgba(255,255,255,0.06);
  color: var(--ink); font-family: var(--mono); font-size: 0.58rem; cursor: pointer;
}
.copy-btn:hover { background: rgba(255,255,255,0.13); }
.rel-details {
  margin-top: 0.9rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(4,7,15,0.58);
  padding: 0.56rem 0.82rem; font-size: 0.77rem; color: var(--muted);
}
.rel-details summary {
  cursor: pointer; font-family: var(--mono); font-size: 0.62rem; color: #c7d5ea; list-style: none;
  display: flex; align-items: center; justify-content: space-between;
}
.rel-details summary::after { content: '＋'; color: var(--ac, var(--accent)); }
.rel-details[open] summary::after { content: '−'; }
.rel-details ol, .rel-details ul { margin: 0.55rem 0 0.25rem; padding-left: 1.2rem; display: grid; gap: 0.26rem; }
.sha-line { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.55rem; padding-top: 0.5rem; border-top: 1px solid rgba(255,255,255,0.06); font-family: var(--mono); font-size: 0.56rem; color: var(--faint); word-break: break-all; }

/* Web companions */
.web-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; }
@media (max-width: 760px) { .web-grid { grid-template-columns: 1fr; } }
.web-card {
  display: flex; align-items: center; justify-content: space-between; gap: 1rem;
  padding: 1.05rem 1.25rem; border-radius: 18px;
  border: 1px solid var(--line); background: var(--card); text-decoration: none; color: var(--ink);
  transition: border-color 0.16s, transform 0.16s;
}
.web-card:hover { border-color: var(--line-hi); transform: translateY(-2px); }
.web-card b { display: block; font-family: var(--display); font-size: 0.88rem; }
.web-card span { display: block; margin-top: 0.2rem; font-size: 0.8rem; color: var(--muted); }
.web-arrow { font-family: var(--mono); font-size: 0.9rem; color: var(--accent); flex-shrink: 0; }

/* Comparison table */
.cmp-wrap {
  border-radius: 20px; border: 1px solid var(--line); background: var(--card); overflow-x: auto;
}
.cmp-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; min-width: 580px; }
.cmp-table th, .cmp-table td { padding: 0.8rem 1rem; border-bottom: 1px solid rgba(255,255,255,0.06); text-align: left; }
.cmp-table tr:last-child td { border-bottom: 0; }
.cmp-table th { font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--faint); background: rgba(255,255,255,0.02); }
.cmp-good { color: #d6ff66; font-weight: 600; font-family: var(--mono); font-size: 0.74rem; }
.cmp-bad { color: #91a0b8; font-family: var(--mono); font-size: 0.74rem; }

/* Roadmap cards */
.road-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.95rem; }
@media (max-width: 980px) { .road-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .road-grid { grid-template-columns: 1fr; } }
.road-card {
  display: flex; flex-direction: column;
  padding: 1.15rem 1.2rem; border-radius: 18px;
  border: 1px solid var(--line); border-top: 2px solid var(--ac, var(--blue));
  background: var(--card);
  transition: transform 0.18s ease, border-color 0.18s ease;
}
.road-card:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--ac, var(--blue)) 50%, rgba(255,255,255,0.16)); }
.road-card h3 { margin: 0.65rem 0 0; font-family: var(--display); font-size: 0.98rem; }
.road-tag { margin: 0.34rem 0 0; font-size: 0.81rem; color: #d6e2f3; }
.road-card ul { margin: 0.68rem 0 0.95rem; padding-left: 1.05rem; display: grid; gap: 0.3rem; font-size: 0.75rem; color: var(--muted); flex: 1; }
.road-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 0.45rem; flex-wrap: wrap;
  padding-top: 0.68rem; border-top: 1px solid rgba(255,255,255,0.06);
  font-family: var(--mono); font-size: 0.55rem; color: var(--faint);
}
.road-safe { color: #8be6cb; }

/* FAQ */
.faq-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
@media (max-width: 760px) { .faq-grid { grid-template-columns: 1fr; } }
.faq-item { padding: 0.85rem 1rem; border-radius: 15px; border: 1px solid var(--line); background: var(--card); }
.faq-item summary { cursor: pointer; font-weight: 600; font-size: 0.86rem; color: var(--ink); list-style: none; display: flex; justify-content: space-between; gap: 0.6rem; }
.faq-item summary::after { content: '▾'; color: var(--accent); transition: transform 0.16s; }
.faq-item[open] summary::after { transform: rotate(180deg); }
.faq-item p { margin: 0.55rem 0 0; font-size: 0.8rem; color: var(--muted); line-height: 1.5; }
.faq-item code { font-family: var(--mono); font-size: 0.72rem; color: #d6e4f8; background: rgba(255,255,255,0.06); padding: 0.08rem 0.34rem; border-radius: 5px; }

.foot {
  margin-top: 3rem; padding-top: 1.2rem; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  font-family: var(--mono); font-size: 0.6rem; color: var(--faint);
}
.empty-flt { padding: 1.4rem; text-align: center; border-radius: 16px; border: 1px dashed var(--line-hi); font-family: var(--mono); font-size: 0.7rem; color: var(--muted); }
`;

export const APPS_CLIENT_SCRIPT = String.raw`(function () {
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('[data-app-flt]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-app-card]'));
  var emptyRel = document.getElementById('appsEmptyRel');
  var emptyRoad = document.getElementById('appsEmptyRoad');

  function applyFilter(key) {
    filterBtns.forEach(function (btn) {
      btn.className = 'flt-btn' + (btn.getAttribute('data-app-flt') === key ? ' on' : '');
    });
    var visRel = 0;
    var visRoad = 0;
    cards.forEach(function (card) {
      var disc = card.getAttribute('data-disc') || '';
      var group = card.getAttribute('data-group') || '';
      var show = key === 'all' || key === disc || key === group;
      card.hidden = !show;
      if (show) {
        if (group === 'ready') visRel += 1;
        else visRoad += 1;
      }
    });
    if (emptyRel) emptyRel.hidden = visRel > 0;
    if (emptyRoad) emptyRoad.hidden = visRoad > 0;
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.getAttribute('data-app-flt') || 'all');
    });
  });

  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy-text') || '';
      if (!text || !navigator.clipboard || !navigator.clipboard.writeText) return;
      navigator.clipboard.writeText(text).then(function () {
        var prev = btn.textContent;
        btn.textContent = 'Скопировано ✓';
        setTimeout(function () { btn.textContent = prev; }, 1300);
      }).catch(function () {});
    });
  });
})();`;

export function renderAppsDownloadPage(options: {
  apps: readonly ResolvedAppBinary[];
  draftUrl?: string | null;
  publicBaseUrl?: string | null;
}): string {
  const inv = scanModelInventory();
  const primary = options.apps.find((a) => a.spec.id === 'gigalock') ?? options.apps[0]!;
  const secondary = options.apps.find((a) => a.spec.id === 'gigalock-replay') ?? options.apps[1];
  const readyCount = options.apps.filter((a) => a.available).length;
  const totalBytes = options.apps.reduce((sum, a) => sum + (a.sizeBytes ?? 0), 0);
  const totalWeight = totalBytes > 0 ? fmtSize(totalBytes) : '—';
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');
  const ogDesc = 'GigaSuite — нативные desktop-утилиты на Rust без Overwolf и рекламы: GigaLock HUD для Deadlock и парсер Source 2 реплеев GigaLock Replay.';

  const releaseCardsHtml = options.apps
    .map((entry) => {
      const s = entry.spec;
      const art = s.id === 'gigalock' ? renderGigaLockArtwork() : renderReplayArtwork();
      const dlText = entry.available
        ? `⬇ Скачать ${s.fileName}${entry.sizeBytes ? ` · ${entry.sizeLabel}` : ''}`
        : 'Сборка готовится';
      const dlAttrs = entry.available && entry.downloadUrl
        ? `href="${escape(entry.downloadUrl)}"${entry.isExternal ? ' target="_blank" rel="noopener noreferrer"' : ' download'}`
        : 'href="#releases" aria-disabled="true"';
      const feats = s.features
        .map((f) => `<div class="feat-item"><b>${escape(f.title)}</b><span>${escape(f.detail)}</span></div>`)
        .join('');
      const kpis = s.metrics
        .map((m) => `<div class="mk-box"><b>${escape(m.value)}</b><span>${escape(m.label)}</span></div>`)
        .join('');
      const steps = s.installSteps.map((st) => `<li>${escape(st)}</li>`).join('');
      const reqs = s.requirements.map((rq) => `<li>${escape(rq)}</li>`).join('');
      const shaHtml = entry.sha256
        ? `<div class="sha-line"><span>SHA-256: ${escape(entry.sha256)}</span><button type="button" class="copy-btn" data-copy-text="${escape(entry.sha256)}">SHA</button></div>`
        : '';

      return `<article class="rel-card" id="app-${s.id}" style="--ac:${s.accent}" data-app-card data-disc="${s.discipline}" data-group="ready">
  <div>
    <div class="rel-meta">
      <span class="pill live">● ${entry.available ? 'Готово к загрузке' : 'В сборке'}</span>
      <span class="pill">${escape(s.disciplineLabel)}</span>
      <span class="pill">${escape(s.platform)}</span>
      <span class="pill">${escape(s.formatLabel)}</span>
    </div>
    <h3 class="rel-title">${escape(s.name)} <small>v${escape(s.version)}</small></h3>
    <p class="rel-tag">${escape(s.tagline)}</p>
    <p class="rel-desc">${escape(s.summary)}</p>
    <div class="feat-grid">${feats}</div>
    <div class="rel-actions">
      <a class="btn-primary${entry.available ? '' : ' disabled'}" style="--btn-ac:${s.accent}" ${dlAttrs}>${escape(dlText)}</a>
      <a class="btn-secondary" href="${escape(s.webHref)}">${escape(s.webLabel)}</a>
    </div>
    <details class="rel-details">
      <summary>Установка, требования и проверка SHA-256</summary>
      <ol>${steps}</ol>
      <ul>${reqs}</ul>
      ${shaHtml}
    </details>
  </div>
  <div class="rel-visual">
    ${art}
    <div class="mini-kpis">${kpis}</div>
    <div class="cmd-bar">
      <div><small>${escape(s.quickCmdLabel)}</small><code>${escape(s.quickCmd)}</code></div>
      <button type="button" class="copy-btn" data-copy-text="${escape(s.quickCmd)}">Копировать</button>
    </div>
  </div>
</article>`;
    })
    .join('');

  const roadmapHtml = ROADMAP_APPS.map(
    (r) => `<article class="road-card" style="--ac:${r.accent}" data-app-card data-disc="${r.discipline}" data-group="roadmap">
  <div class="rel-meta">
    <span class="pill live">${escape(r.stage)}</span>
    <span class="pill">${escape(r.disciplineLabel)}</span>
  </div>
  <h3>${escape(r.name)}</h3>
  <p class="road-tag">${escape(r.tagline)}</p>
  <ul>${r.bullets.map((b) => `<li>${escape(b)}</li>`).join('')}</ul>
  <div class="road-foot">
    <span>${escape(r.stack)}</span>
    <span class="road-safe">✓ ${escape(r.safety)}</span>
  </div>
</article>`,
  ).join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>GigaSuite — Скачать софт для игр</title>
<meta name="description" content="${escape(ogDesc)}">
<meta property="og:title" content="GigaSuite — Нативный софт на Rust без Overwolf">
<meta property="og:description" content="${escape(ogDesc)}">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/apps`)}">` : ''}
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${APPS_STYLE}</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<div class="aura" aria-hidden="true"></div>
<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/worlds">← Система миров</a>
    <a class="chip active" href="/apps">⬇ Софт</a>
    <a class="chip" href="/deadlock/player">Стата DL</a>
    <a class="chip" href="/deadlock/meta">Мета DL</a>
    <a class="chip" href="/deadlock/live">Лайв DL</a>
    <a class="chip" href="/genshin/player">Стата GI</a>
  </div>
  <div class="nav-row">
    <a class="chip" href="/leaderboard/deadlock">Лидерборд</a>
    ${options.draftUrl ? `<a class="chip" href="${escape(options.draftUrl)}">Драфт ↗</a>` : ''}
  </div>
</header>

<main class="wrap">
  <section class="hero">
    <span class="eyebrow">✦ GigaSuite · Rust + Tauri v2 · Без Overwolf</span>
    <h1>Нативный софт для ранкеда. <em>Лёгкий как перо.</em></h1>
    <p class="hero-sub">Делаем утилиты, которых не хватает в играх нашего сообщества: без тяжёлых браузерных оболочек на полгигабайта, баннеров и вмешательства в память. Скачал один portable .exe — и сразу в матч.</p>
    <div class="hero-cta">
      <a class="btn-primary${primary.available ? '' : ' disabled'}" href="${escape(primary.downloadUrl ?? '#app-gigalock')}"${primary.available && !primary.isExternal ? ' download' : ''}>⬇ Скачать ${escape(primary.spec.name)}${primary.sizeBytes ? ` (${escape(primary.sizeLabel)})` : ''}</a>
      ${secondary ? `<a class="btn-secondary" href="${escape(secondary.downloadUrl ?? '#app-gigalock-replay')}"${secondary.available && !secondary.isExternal ? ' download' : ''}>⬇ ${escape(secondary.spec.name)}${secondary.sizeBytes ? ` (${escape(secondary.sizeLabel)})` : ''}</a>` : ''}
      <a class="btn-secondary" href="#roadmap">Линейка в разработке ↓</a>
    </div>
    <div class="stats-strip">
      <div class="stat-tile"><b>~25 МБ</b><span>RAM в работе (в ~15× легче Overwolf)</span></div>
      <div class="stat-tile"><b>~0.4 сек</b><span>распаковка и парсинг .dem.bz2</span></div>
      <div class="stat-tile"><b>${readyCount} / ${options.apps.length}</b><span>утилит готовы · общий вес ${escape(totalWeight)}</span></div>
      <div class="stat-tile"><b>0 инъекций</b><span>только API, console.log и реплеи</span></div>
    </div>
  </section>

  <div class="section-bar" id="releases">
    <div>
      <h2>Доступно прямо сейчас</h2>
      <p>Автономные Windows-сборки. Каждый файл проверяется хешем SHA-256 прямо с диска.</p>
    </div>
    <div class="filters" role="tablist" aria-label="Фильтр приложений">
      <button type="button" class="flt-btn on" data-app-flt="all">Все</button>
      <button type="button" class="flt-btn" data-app-flt="ready">Готовые</button>
      <button type="button" class="flt-btn" data-app-flt="roadmap">В разработке</button>
      <button type="button" class="flt-btn" data-app-flt="deadlock">Deadlock</button>
      <button type="button" class="flt-btn" data-app-flt="dota2">Dota 2</button>
      <button type="button" class="flt-btn" data-app-flt="valorant">Valorant</button>
      <button type="button" class="flt-btn" data-app-flt="genshin">Genshin</button>
    </div>
  </div>

  <section class="release-stack">
    ${releaseCardsHtml}
    <div id="appsEmptyRel" class="empty-flt" hidden>По выбранному фильтру пока нет готовых релизов — смотри линейку в разработке ниже.</div>
  </section>

  <div class="section-bar">
    <div>
      <h2>Веб-инструменты без установки</h2>
      <p>Работают с любого устройства и в связке с desktop-утилитами.</p>
    </div>
  </div>
  <section class="web-grid">
    <a class="web-card" href="/deadlock/match/151765909/replay">
      <div>
        <b>▶ 2D Режиссёрский театр реплеев</b>
        <span>Авто-показ ошибок, стоп-кадры, demo_gototick и drag-and-drop JSON от GigaLock Replay.</span>
      </div>
      <span class="web-arrow">↗</span>
    </a>
    <a class="web-card" href="/deadlock/player">
      <div>
        <b>◈ Профили, Coach-анализ и PNG-визитки</b>
        <span>Статистика Deadlock и Genshin Impact (CV/RV), сравнение 1v1, клубы и команды /dlstats, /gistats.</span>
      </div>
      <span class="web-arrow">↗</span>
    </a>
  </section>

  <div class="section-bar">
    <div>
      <h2>Почему не Overwolf</h2>
      <p>Честное сравнение архитектуры на одном экране.</p>
    </div>
  </div>
  <div class="cmp-wrap">
    <table class="cmp-table">
      <thead>
        <tr><th>Критерий</th><th>GigaSuite (Rust)</th><th>Типичные Overwolf / Electron трекеры</th></tr>
      </thead>
      <tbody>
        <tr><td>Память в фоне</td><td class="cmp-good">~25 МБ RAM</td><td class="cmp-bad">350–650 МБ RAM + фоновые службы</td></tr>
        <tr><td>Вес дистрибутива</td><td class="cmp-good">3–8 МБ portable .exe</td><td class="cmp-bad">250–500 МБ установщик + лаунчер</td></tr>
        <tr><td>Реклама и подписки</td><td class="cmp-good">Нет баннеров, бесплатно для сервера</td><td class="cmp-bad">Видеореклама, пейволлы и промо-окна</td></tr>
        <tr><td>Античит-модель</td><td class="cmp-good">Ноль DLL-инъекций и чтения памяти</td><td class="cmp-bad">Хуки оверлея и сторонние драйвер-агенты</td></tr>
        <tr><td>Реплеи и приватность</td><td class="cmp-good">Локальный разбор на вашем ПК</td><td class="cmp-bad">Облачная очередь и телеметрия аккаунта</td></tr>
      </tbody>
    </table>
  </div>

  <div class="section-bar" id="roadmap">
    <div>
      <h2>Что можем сделать следующим</h2>
      <p>Линейка инструментов, которые реально работают легально и без риска для аккаунта.</p>
    </div>
  </div>
  <section class="road-grid">
    ${roadmapHtml}
  </section>
  <div id="appsEmptyRoad" class="empty-flt" style="margin-top:0.8rem" hidden>В планах по этому фильтру карточек нет.</div>

  <div class="section-bar">
    <div>
      <h2>Частые вопросы и безопасность</h2>
    </div>
  </div>
  <section class="faq-grid">
    <details class="faq-item">
      <summary>Безопасно ли это для VAC, Vanguard и HoYoverse?</summary>
      <p>Да. Ни один инструмент GigaSuite не внедряет DLL в процесс игры и не читает её оперативную память. Используются только публичные REST API, текстовый <code>console.log</code> (<code>-condebug</code>), официальный Valve GSI и локальные файлы реплеев <code>.dem</code>.</p>
    </details>
    <details class="faq-item">
      <summary>Почему Windows SmartScreen показывает предупреждение?</summary>
      <p>Сборки свежие и без дорогого EV-сертификата Microsoft. Нажми «Подробнее → Выполнить в любом случае», а подлинность файла можешь проверить командой <code>certutil -hashfile gigalock.exe SHA256</code> и сверить хеш в карточке выше.</p>
    </details>
    <details class="faq-item">
      <summary>Зачем добавлять -condebug в Deadlock?</summary>
      <p>Стандартный флаг Source 2 заставляет игру писать системный лог в <code>console.log</code>. По нему GigaLock без вмешательства в клиент понимает, когда матч стартовал и закончился, чтобы автоматически включать таймеры и HUD.</p>
    </details>
    <details class="faq-item">
      <summary>Как загрузить .json от GigaLock Replay в 2D-плеер?</summary>
      <p>Открой страницу нужного матча <code>/deadlock/match/&lt;ID&gt;/replay</code> и перетащи готовый <code>.json</code> в правый блок «Полные траектории из .dem». Файл разбирается локально внутри браузера и не уходит на сервер.</p>
    </details>
  </section>

  <footer class="foot">
    <span>GigaSuite · API manifest: /api/apps</span>
    <span>${escape(SERVER_CREDIT)}</span>
  </footer>
</main>
<script>${APPS_CLIENT_SCRIPT}</script>
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

export function registerAppsRoutes(
  server: FastifyInstance,
  options: {
    downloadsDir?: string;
    publicBaseUrl?: string;
    resolveDraftUrl?: () => Promise<string | null>;
  } = {},
): void {
  const dir = options.downloadsDir ?? defaultDownloadsDir();

  server.get('/apps', async (_request, reply) => {
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    const apps = scanDownloadableApps({ downloadsDir: dir });
    return reply
      .header('cache-control', 'public, max-age=60')
      .type('text/html; charset=utf-8')
      .send(renderAppsDownloadPage({ apps, draftUrl, publicBaseUrl: options.publicBaseUrl ?? null }));
  });

  server.get('/downloads', async (_request, reply) => reply.redirect('/apps', 302));

  server.get('/api/apps', async (_request, reply) => {
    const apps = scanDownloadableApps({ downloadsDir: dir }).map((a) => ({
      id: a.spec.id,
      name: a.spec.name,
      version: a.spec.version,
      discipline: a.spec.discipline,
      platform: a.spec.platform,
      fileName: a.spec.fileName,
      available: a.available,
      downloadUrl: a.downloadUrl,
      sizeBytes: a.sizeBytes,
      sha256: a.sha256,
      updatedIso: a.updatedIso,
    }));
    return reply.header('cache-control', 'public, max-age=60').send({ apps, roadmap: ROADMAP_APPS });
  });

  server.get<{ Params: { file: string } }>('/downloads/:file', async (request, reply) => {
    const spec = BY_FILENAME.get(request.params.file);
    if (!spec) return reply.code(404).send({ error: 'Unknown download artifact.' });
    const fullPath = path.join(dir, spec.fileName);
    if (!existsSync(fullPath)) {
      const extUrl = process.env[spec.envUrlKey]?.trim();
      if (extUrl) return reply.redirect(extUrl, 302);
      return reply.code(404).send({ error: 'Artifact binary is not bundled on this host.' });
    }
    const st = statSync(fullPath);
    return reply
      .header('content-type', 'application/octet-stream')
      .header('content-disposition', `attachment; filename="${spec.fileName}"`)
      .header('content-length', String(st.size))
      .header('cache-control', 'public, max-age=300')
      .header('x-content-type-options', 'nosniff')
      .send(createReadStream(fullPath));
  });
}
