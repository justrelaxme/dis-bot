import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { APPS_SHOWCASE_SCRIPT, APPS_VISUAL_STYLE } from './apps-showcase.js';
import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import {
  CURIO_FILENAME,
  CURIO_VERSION,
  resolveCurioArtifact,
  streamCurioBinary,
} from './curio/routes.js';
import {
  RAZRYV_ARTIFACTS,
  RAZRYV_BY_FILENAME,
  RAZRYV_VERSION,
  resolveRazryvArtifact,
  streamRazryvBinary,
} from './razryv/routes.js';
import {
  RUSKINGDOMS_ARTIFACTS,
  RUSKINGDOMS_BY_FILENAME,
  RUSKINGDOMS_VERSION,
  resolveRusKingdomsArtifact,
  streamRusKingdomsBinary,
} from './ruskingdoms/routes.js';
import { escape } from './render.js';

export type AppDiscipline = 'deadlock' | 'dota2' | 'valorant' | 'genshin' | 'multi' | 'cs2' | 'network' | 'tools';

export type DownloadableAppId =
  | 'gigahub-launcher'
  | 'gigalock-studio'
  | 'gigalock'
  | 'gigalock-replay'
  | 'gigadota-draft'
  | 'gigadota-replay'
  | 'gigacs2-replay'
  | 'gigaval-clip'
  | 'gigaaim-warmup'
  | 'gigawish-sync'
  | 'gigascrim-agent'
  | 'gigaping-radar'
  | 'gigacfg-vault'
  | 'gigasound-deck'
  | 'gigavoice-copilot'
  | 'gigascan';

export interface DownloadableAppSpec {
  id: DownloadableAppId;
  name: string;
  version: string;
  badge?: string;
  discipline: AppDiscipline;
  disciplineLabel: string;
  platform: string;
  formatLabel: string;
  fileName: string;
  iconFile: string;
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
  iconUrl: string | null;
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
  stage: 'Следующая волна' | 'Концепт';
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
    id: 'gigahub-launcher',
    name: 'GigaHub Launcher',
    version: '0.2.0',
    badge: 'НАЧНИ ОТСЮДА',
    discipline: 'multi',
    disciplineLabel: 'Экосистема',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigahub-launcher.exe',
    iconFile: 'gigahub-launcher.png',
    envUrlKey: 'GIGAHUB_LAUNCHER_DOWNLOAD_URL',
    accent: '#c8ff2e',
    tagline: 'Единый лаунчер и SHA-256 апдейтер для всех 14 утилит GigaSuite',
    summary:
      'Загружает живой каталог с /api/apps, сравнивает SHA-256 локальных .exe, докачивает обновления с прогресс-баром и безопасным откатом, запускает GUI и CLI-утилиты, закрепляет любимые и держит под рукой ссылки на профили Steam / Genshin.',
    webHref: '/api/apps',
    webLabel: 'JSON-манифест →',
    quickCmdLabel: 'Каталог обновлений',
    quickCmd: 'https://vichesuki.bothost.tech/api/apps  (SHA-256)',
    metrics: [
      { value: '14 apps', label: 'В одном окне' },
      { value: 'SHA-256', label: 'Проверка файла' },
      { value: '1 клик', label: 'Обновить всё' },
    ],
    features: [
      { title: 'Синхронизация по /api/apps', detail: 'Автоматически определяет статусы: установлено, есть обновление, не скачано.' },
      { title: 'Потоковая загрузка + откат', detail: 'Стримит в .download, сверяет SHA-256 и безопасно меняет бинарник.' },
      { title: 'Умный запуск GUI и CLI', detail: 'Desktop-программы открывает напрямую, а *-replay.exe — в окне PowerShell.' },
      { title: 'Закрепление и фильтры', detail: 'Лента избранного, мгновенный поиск и переключение Prod / Local :3100.' },
      { title: 'Health-check портала', detail: 'Замеряет отклик (мс) /api/apps и /worlds прямо в шапке лаунчера.' },
      { title: 'Steam VDF + Genshin UID', detail: 'Быстрые переходы на карточки игрока, 2D-плееры и драфт.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Доступ к https://vichesuki.bothost.tech или локальному :3100'],
    installSteps: [
      'Скачай только gigahub-launcher.exe в любую папку.',
      'Выбери нужные утилиты и нажми «Установить» — лаунчер сам проверит SHA-256.',
      'Периодически жми «Обновить все» после новых релизов.',
    ],
  },
  {
    id: 'gigalock-studio',
    name: 'GigaLock Studio',
    version: '0.2.0',
    badge: 'ФЛАГМАН',
    discipline: 'deadlock',
    disciplineLabel: 'Deadlock',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigalock-studio.exe',
    iconFile: 'gigalock-studio.png',
    envUrlKey: 'GIGALOCK_STUDIO_DOWNLOAD_URL',
    accent: '#c8ff2e',
    tagline: 'Всё-в-одном: HUD-трекер, встроенный 2D-театр реплеев и GPU-клиппер MP4',
    summary:
      'Объединяет трекер, нативный парсер source2-demo 0.6.1, интерактивный 2D режиссёрский проигрыватель и кольцевую видеозапись через NVENC / AMF / QSV. Скачивай матч по ID и сразу нарезай MP4 или вертикальные Shorts 9:16.',
    webHref: '/deadlock/match/151765909/replay',
    webLabel: 'Веб 2D-театр →',
    quickCmdLabel: 'Горячие клавиши и Steam',
    quickCmd: '-condebug  |  Alt+O (HUD) · Alt+F9 (Клип)',
    metrics: [
      { value: '2D + REC', label: 'В одном окне' },
      { value: '~0.4 сек', label: 'Разбор .dem' },
      { value: '9:16', label: 'Экспорт Shorts' },
    ],
    features: [
      { title: 'Встроенный Source 2 парсер', detail: 'Тянет .dem.bz2 (zstd/bzip2) по ID матча или с диска без внешних CLI.' },
      { title: '2D Режиссёрский плеер', detail: 'Траектории всех героев, HP-дуги, стоп-кадры ошибок и demo_gototick.' },
      { title: 'GPU кольцевой буфер', detail: 'Сегментная запись экрана (ffmpeg: NVENC / AMF / QSV / x264) по Alt+F9.' },
      { title: 'Авто-нарезка по эпизодам', detail: 'Режет запись матча на клипы по таймингам ошибок и стычек + 9:16 Shorts.' },
      { title: 'Click-through HUD оверлей', detail: 'Таймеры мостов, урны и Мид-Босса поверх игры с аудио-напоминанием.' },
      { title: 'Профиль Steam и мета', detail: 'Авто-вход через VDF, запуск 2D-разбора из списка матчей в один клик.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Для записи видео: ffmpeg (winget install Gyan.FFmpeg)'],
    installSteps: [
      'Запусти gigalock-studio.exe из любой папки — установка не требуется.',
      'Для авто-таймеров добавь -condebug в параметры запуска Deadlock в Steam.',
      'Для записи клипов установи ffmpeg и нажми «Старт буфера» во вкладке «GPU Запись».',
    ],
  },
  {
    id: 'gigadota-draft',
    name: 'GigaDota Draft',
    version: '0.2.0',
    badge: 'VALVE GSI',
    discipline: 'dota2',
    disciplineLabel: 'Dota 2',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigadota-draft.exe',
    iconFile: 'gigadota-draft.png',
    envUrlKey: 'GIGADOTA_DRAFT_DOWNLOAD_URL',
    accent: '#ff7a59',
    tagline: 'Лайв-оверлей на официальном Valve GSI, дельта байбека и контрпик 5v5',
    summary:
      'Поднимает локальный HTTP-слушатель Valve Game State Integration на 127.0.0.1:41930 и сам устанавливает .cfg в Dota 2. Ведёт окна Рошана, Торментора, рун мудрости, лотосов, стаков и подсказывает лучшие контрпики по OpenDota.',
    webHref: '/dota/replay',
    webLabel: '2D плеер Dota →',
    quickCmdLabel: 'Локальный эндпоинт Valve GSI',
    quickCmd: 'http://127.0.0.1:41930/gsi  |  Alt+O / Alt+R / Alt+T',
    metrics: [
      { value: '1 клик', label: 'Установка .cfg' },
      { value: '5v5 AI', label: 'OpenDota матчапы' },
      { value: ':45', label: 'Аудио-сигнал стака' },
    ],
    features: [
      { title: 'Авто-установка GSI .cfg', detail: 'Находит все библиотеки Steam через libraryfolders.vdf и кладёт конфиг сама.' },
      { title: 'Индикатор байбека', detail: 'В реальном времени считает избыток/нехватку золота на выкуп и кулдаун.' },
      { title: 'Все таймеры патча', detail: 'Рошан (Aegis + 8–11 мин), Торментор, Wisdom (7:00), Lotus (3:00), Power, Bounty.' },
      { title: 'Контрпик 5v5 по OpenDota', detail: 'Топ-20 рекомендаций со сглаживанием Уилсона и кэшем на диске.' },
      { title: 'Прозрачный HUD и демо', detail: 'Полоска таймеров поверх игры + кнопка «Демо-матч» для проверки без Dota.' },
      { title: 'Встроенный 2D-просмотр', detail: 'Перетащи JSON от gigadota-replay.exe прямо во вкладку реплея.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Dota 2 (официальный Valve GSI, перезапуск игры после установки .cfg)', 'WebView2 (встроен в Windows 11)'],
    installSteps: [
      'Открой gigadota-draft.exe и нажми «Установить GSI .cfg» на главном экране.',
      'Перезапусти Dota 2 (если была открыта) — данные появятся автоматически.',
      'Хоткеи: Alt+O (HUD), Alt+L (клики), Alt+R (Рошан убит), Alt+T (Торментор).',
    ],
  },
  {
    id: 'gigadota-replay',
    name: 'GigaDota Replay AI',
    version: '0.2.0',
    discipline: 'dota2',
    disciplineLabel: 'Dota 2 · Source 2',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable CLI .exe',
    fileName: 'gigadota-replay.exe',
    iconFile: 'gigadota-replay.png',
    envUrlKey: 'GIGADOTA_REPLAY_DOWNLOAD_URL',
    accent: '#f5a623',
    tagline: 'Парсер .dem Dota 2 на Rust: ненажатый BKB/Wand/ульт и 2D HTML-отчёт',
    summary:
      'Быстрый офлайн-движок на source2-demo 0.6.1 (фича dota). Выгружает координаты 10 героев, нетворс, ненажатые сейв-предметы перед смертью, экспортирует JSON для сайта и умеет сам собрать автономный offline HTML-плеер.',
    webHref: '/dota/replay',
    webLabel: 'Открыть 2D-плеер →',
    quickCmdLabel: 'Запуск с автономным HTML-отчётом',
    quickCmd: '.\\gigadota-replay.exe match.dem.bz2 -o dota.json --html report.html',
    metrics: [
      { value: 'BKB/Ult', label: 'Детектор кнопок' },
      { value: '30 tick', label: 'Точный gototick' },
      { value: '--html', label: 'Офлайн-отчёт' },
    ],
    features: [
      { title: 'Загрузка по --match <ID>', detail: 'Получает replay_url из OpenDota и сам распознаёт zstd / bzip2 / raw .dem.' },
      { title: 'Ненажатые предметы', detail: 'Проверяет BKB, Magic Wand (8+ зарядов), Satanic, Greaves, Cheese и ультимейт.' },
      { title: 'Ненадёжное золото', detail: 'Выявляет дорогие смерти с большим пулом ненадёжного золота и соло-фид.' },
      { title: 'Автономный --html плеер', detail: 'Генерирует самодостаточный 2D Canvas-отчёт — открывается двойным кликом.' },
      { title: 'Кластеры тимфайтов', detail: 'Собирает хайлайты массовых драк и график перевеса Radiant / Dire.' },
      { title: 'Режим --inspect', detail: 'Выводит сырые поля сущностей для диагностики после крупных патчей Dota 2.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Локальный файл .dem / .dem.bz2 из папки replays или ID матча OpenDota', 'Без Python, Node.js и .NET'],
    installSteps: [
      'Скачай gigadota-replay.exe в папку с реплеем или любую рабочую директорию.',
      'Выполни команду с --html report.html или -o dota.json.',
      'Открой report.html в браузере либо перетащи dota.json на /dota/replay.',
    ],
  },
  {
    id: 'gigaval-clip',
    name: 'GigaVal Clip',
    version: '0.2.0',
    badge: 'VANGUARD-SAFE',
    discipline: 'valorant',
    disciplineLabel: 'Valorant',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigaval-clip.exe',
    iconFile: 'gigaval-clip.png',
    envUrlKey: 'GIGAVAL_CLIP_DOWNLOAD_URL',
    accent: '#ff4655',
    tagline: 'Безопасный GPU-клиппер клатчей, студия прицелов 0;P;... и дневник ошибок',
    summary:
      'Ноль чтения памяти и ноль хуков в Valorant. Круговой GPU-буфер через ffmpeg с мгновенным сохранением по Alt+F9, опциональный детектор вспышек килл-баннера по кадру, trim-редактор, конструктор кодов прицелов и конвертер cm/360°.',
    webHref: '/world/valorant',
    webLabel: 'Планета Valorant →',
    quickCmdLabel: 'Горячие клавиши записи',
    quickCmd: 'Alt+F9 (Сохранить клип)  ·  Alt+F10 (Метка ошибки)',
    metrics: [
      { value: '0 хуков', label: 'Vanguard-safe' },
      { value: '0;P;...', label: 'Импорт прицелов' },
      { value: 'cm/360°', label: '5 шутеров' },
    ],
    features: [
      { title: 'Круговой GPU-буфер', detail: 'Запись 20–120с с лимитом диска в ГБ — старые сегменты чистятся сами.' },
      { title: 'Визуальный ROI-детект', detail: 'Анализирует нижнюю область баннера убийства по RGB-кадру без доступа к игре.' },
      { title: 'Встроенный плеер и Trim', detail: 'Локальный HTTP Range-сервер для плавной перемотки, обрезка и 9:16 Shorts.' },
      { title: 'Студия прицелов Valorant', detail: 'Двусторонний парсер/экспорт официальных кодов 0;P;... + 8 пресетов.' },
      { title: 'Конвертер eDPI и cm/360°', detail: 'Точная математика yaw: Valorant ↔ CS2 ↔ Deadlock ↔ Apex ↔ Overwatch 2.' },
      { title: 'Дневник матчей и ошибок', detail: 'Теги (overpeek, dry peek, bad util), винрейт по картам и главный лик.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Для записи клипов: ffmpeg (студия прицелов, сенса и дневник работают сразу)', 'WebView2 (встроен в Windows 11)'],
    installSteps: [
      'Запусти gigaval-clip.exe — прицелы, конвертер сенсы и дневник доступны сразу.',
      'Для записи видео проверь статус ffmpeg и выбери кодек NVENC / AMF / QSV.',
      'Нажми «Старт» перед матчем и жми Alt+F9 после клатча или эйса.',
    ],
  },
  {
    id: 'gigawish-sync',
    name: 'GigaWish Sync',
    version: '0.2.0',
    badge: '5.0+ RADIANCE',
    discipline: 'genshin',
    disciplineLabel: 'Genshin Impact',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigawish-sync.exe',
    iconFile: 'gigawish-sync.png',
    envUrlKey: 'GIGAWISH_SYNC_DOWNLOAD_URL',
    accent: '#7cd7ff',
    tagline: 'Трекер круток из веб-кэша, пити 50/50 + Capturing Radiance и таймер смолы',
    summary:
      'Копирует локальный data_2 во временный файл (работает прямо при запущенной игре), бережно импортирует историю всех баннеров, считает гарант и Пленительное сияние, поддерживает UIGF v2/v3/v4 и тикает смолу/сбросы по региону.',
    webHref: '/genshin/player',
    webLabel: 'Витрина Genshin →',
    quickCmdLabel: 'Форматы обмена историей',
    quickCmd: 'data_2 auto-scan · URL · UIGF v2.2 / v3.0 / v4.0 JSON',
    metrics: [
      { value: '0..3', label: 'Capturing Radiance' },
      { value: '200', label: 'Трекер смолы' },
      { value: 'UIGF', label: 'Импорт / экспорт' },
    ],
    features: [
      { title: 'Авто-поиск ссылки в кэше', detail: 'Находит путь через output_log.txt и проверяет строгий домен HoYoverse.' },
      { title: 'Точный расчёт пити', detail: 'Объединяет баннеры 301+400, выделяет soft pity (74 / 63) и траты примогемов.' },
      { title: '50/50 и Capturing Radiance', detail: 'Знает 8 стандартных 5★ (EN + RU) и считает серию поражений 50/50.' },
      { title: 'UIGF импорт и экспорт', detail: 'Инкрементальная дедупликация по ID крутки + перенос базы в JSON.' },
      { title: 'Смола, чайник и сбросы', detail: 'Живой таймер смолы (1/8 мин), преобразователя (7д), Бездны и Театра (EU/NA/Asia).' },
      { title: 'Мост с Enka и порталом', detail: 'Быстрая карточка UID + переход на полноростовую витрину и PNG-карту.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Перед авто-поиском один раз открой вкладку «История» в молитвах внутри игры', 'WebView2 (встроен в Windows 11)'],
    installSteps: [
      'Открой историю молитв в Genshin Impact (чтобы обновился authkey в кэше).',
      'В gigawish-sync.exe нажми «Авто-поиск из кэша игры» → «Синхронизировать».',
      'Выстави текущую смолу и регион (EU/NA/Asia) для точных таймеров сброса.',
    ],
  },
  {
    id: 'gigascrim-agent',
    name: 'GigaScrim Agent',
    version: '0.2.0',
    badge: 'OBS WS V5',
    discipline: 'multi',
    disciplineLabel: 'Турниры и стримы',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigascrim-agent.exe',
    iconFile: 'gigascrim-agent.png',
    envUrlKey: 'GIGASCRIM_AGENT_DOWNLOAD_URL',
    accent: '#b794ff',
    tagline: 'Пульт OBS WebSocket v5, SSE-табло 1080p, пики микрофона и отчёт в Discord',
    summary:
      'Создан для турниров, праков и стримов нашего сервера. Подключается к OBS Studio по SHA-256 протоколу v5, отдаёт прозрачное esports-табло с живыми SSE-обновлениями, ловит громкие моменты микрофона и экспортирует таймкоды.',
    webHref: '/worlds',
    webLabel: 'Открыть турниры →',
    quickCmdLabel: 'URL для OBS Browser Source (1920×1080)',
    quickCmd: 'http://127.0.0.1:42900/overlay',
    metrics: [
      { value: '1080p', label: 'SSE-табло OBS' },
      { value: 'dB пик', label: 'Авто-метки голоса' },
      { value: '4 спец.', label: 'YT / CSV / MD / JSON' },
    ],
    features: [
      { title: 'Нативный OBS WebSocket v5', detail: 'Стрим, запись, Replay Buffer и мгновенное переключение сцен.' },
      { title: 'Прозрачное табло для OBS', detail: 'Локальный сервер 127.0.0.1:42900/overlay: счёт BO1/BO3/BO5, цвета, карта, бегущая строка.' },
      { title: 'Авто-метки по микрофону', detail: 'RMS dB-индикатор с порогом и кулдауном — может сам дергать SaveReplayBuffer.' },
      { title: 'Глобальные хоткеи сессии', detail: 'Alt+H (хайлайт), Alt+C (клатч), Alt+M (ошибка) с редактируемой лентой.' },
      { title: 'Экспорт для монтажа', detail: 'Главы YouTube, маркеры CSV (DaVinci / Premiere), Markdown и JSON.' },
      { title: 'Отчёт в Discord Webhook', detail: 'Итог серии, MVP и таймкоды в один клик (строгая проверка домена Discord).' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'OBS Studio 28+ (Инструменты → Настройки сервера WebSocket)', 'Микрофон (опционально, для авто-меток по громкости)'],
    installSteps: [
      'Запусти gigascrim-agent.exe и добавь http://127.0.0.1:42900/overlay как Browser Source (1920×1080) в OBS.',
      'Во вкладке «OBS WebSocket v5» введи ws://127.0.0.1:4455 и пароль из OBS.',
      'Нажми «Старт» таймера матча и ставь метки через Alt+H / C / M или голос.',
    ],
  },
  {
    id: 'gigalock',
    name: 'GigaLock Lite',
    version: '0.1.0',
    discipline: 'deadlock',
    disciplineLabel: 'Deadlock',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigalock.exe',
    iconFile: 'gigalock.png',
    envUrlKey: 'GIGALOCK_DOWNLOAD_URL',
    accent: '#6ee0c4',
    tagline: 'Ультра-лёгкий HUD-трекер и 6v6 контрпик без модуля реплеев и записи',
    summary:
      'Минимальная версия GigaLock для тех, кому нужны только таймеры объектов поверх игры, авто-вход Steam, лайв-скаут, контрпик 6v6, мета-билды и пост-матч сводка при минимальном потреблении памяти (~25 МБ RAM).',
    webHref: '/deadlock/live',
    webLabel: 'Лайв-скаут →',
    quickCmdLabel: 'Параметр запуска Steam',
    quickCmd: '-condebug',
    metrics: [
      { value: '~25 МБ', label: 'RAM в фоне' },
      { value: 'Alt+O', label: 'Показ HUD' },
      { value: '0%', label: 'Рекламы' },
    ],
    features: [
      { title: 'Авто-вход через Steam VDF', detail: 'Определяет профиль без паролей и OAuth.' },
      { title: 'Click-through HUD', detail: 'Таймеры Мид-Босса, урны и бафов поверх окна игры.' },
      { title: 'Контрпик 6v6 и лайв-скаут', detail: 'Оценка шансов команд и сильные пики против врага.' },
      { title: 'Мета, билды и 1v1', detail: 'Тир-лист героев, ID билдов и карта смертей.' },
      { title: 'Авто-трекер console.log', detail: 'Сам запускает таймеры и открывает сводку после матча.' },
      { title: 'Трей и автозапуск', detail: 'Живёт тихо в трее Windows.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Флаг -condebug в параметрах запуска Deadlock'],
    installSteps: [
      'Скачай gigalock.exe и запусти — установка не требуется.',
      'Добавь -condebug в параметры запуска Deadlock в Steam.',
      'Управляй HUD через Alt+O, Alt+L и Alt+1/2/3.',
    ],
  },
  {
    id: 'gigalock-replay',
    name: 'GigaLock Replay CLI',
    version: '0.1.0',
    discipline: 'deadlock',
    disciplineLabel: 'Deadlock · Source 2',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable CLI .exe',
    fileName: 'gigalock-replay.exe',
    iconFile: 'gigalock-replay.png',
    envUrlKey: 'GIGALOCK_REPLAY_DOWNLOAD_URL',
    accent: '#5eb2ff',
    tagline: 'Компактный консольный парсер .dem / zstd / bzip2 для скриптов и веб-плеера',
    summary:
      'Отдельный легковесный CLI без графической оболочки (~3.3 МБ). Распаковывает реплей Deadlock за ~0.36 с и выдаёт JSON для браузерного 2D-театра или пакетной аналитики турнирных серий.',
    webHref: '/deadlock/match/151765909/replay',
    webLabel: 'Веб 2D-плеер →',
    quickCmdLabel: 'Быстрый запуск в PowerShell',
    quickCmd: '.\\gigalock-replay.exe --match 151765909 -o match_151765909.json',
    metrics: [
      { value: '0.36 сек', label: 'Замер #151765909' },
      { value: 'zstd / bz2', label: 'Авто-детект' },
      { value: '~253 КБ', label: 'Размер JSON' },
    ],
    features: [
      { title: 'Стриминг по --match', detail: 'Тянет demo_url с CDN Valve через deadlock-api salts.' },
      { title: 'Точный масштаб мира', detail: 'Калиброванный шаг Source 2 (512 ед., центр cell 64).' },
      { title: 'Готовый ульт при смерти', detail: 'Читает m_flUltimateCooldownEnd прямо в тике смерти.' },
      { title: 'Изоляция и кэш душ', detail: 'Фиксирует соло-смерти > 22м и 2 200+ душ на руках.' },
      { title: 'Команды demo_gototick', detail: 'Прыжок на 6 секунд до ключевого события в клиенте игры.' },
      { title: 'Для веб 2D-театра', detail: 'Drag-and-drop JSON в браузер без загрузки на сервер.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Никаких зависимостей и DLL', 'Матч для --match доступен обычно ~14 дней'],
    installSteps: [
      'Открой PowerShell в папке с gigalock-replay.exe.',
      'Выполни .\\gigalock-replay.exe --match <ID> -o match.json.',
      'Перетащи match.json на /deadlock/match/<ID>/replay.',
    ],
  },
  {
    id: 'gigacs2-replay',
    name: 'GigaCS2 Replay',
    version: '0.2.0',
    badge: 'SOURCE 2 CS2',
    discipline: 'cs2',
    disciplineLabel: 'CS2 · Source 2',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable CLI .exe',
    fileName: 'gigacs2-replay.exe',
    iconFile: 'gigacs2-replay.png',
    envUrlKey: 'GIGACS2_REPLAY_DOWNLOAD_URL',
    accent: '#f7b93e',
    tagline: 'Парсер .dem CS2: KAST%, клатчи, радары 9 карт, гранаты и 2D HTML-отчёт',
    summary:
      'Разбирает демки Counter-Strike 2 (.dem / .bz2 / .zst) на source2-demo 0.6.1. Считает opening-дуэли, трейды 4с, KAST%, клатчи, TTK, GigaRating, взрывы смоков/флешек/HE/моликов с калибровкой 9 официальных карт.',
    webHref: '/cs2/replay',
    webLabel: 'Открыть 2D-плеер →',
    quickCmdLabel: 'Разбор демки с 2D HTML-отчётом',
    quickCmd: '.\\gigacs2-replay.exe match.dem -o cs2.json --html report.html',
    metrics: [
      { value: '4.0 сек', label: 'Trade-kill окно' },
      { value: '64 tick', label: 'demo_gototick' },
      { value: '--html', label: 'Карта + Heatmap' },
    ],
    features: [
      { title: 'Полный scoreboard матча', detail: 'K/D, HS%, ADR, 2K/3K/4K/ACE, opening FK/FD и оценка влияния.' },
      { title: 'Аналитика гранат и флешек', detail: 'HE/Molotov урон, враги в слепе (≥1.5с), секунды блайнда и тим-флеши.' },
      { title: 'Трейды и соло-смерти', detail: 'Отделяет размененные смерти (<4с) от подаренных опен-фрагов.' },
      { title: 'События бомбы и раундов', detail: 'Метки plant / defuse / explode, счёт CT/T и неразменянные пики.' },
      { title: 'Авто-масштаб любой карты', detail: 'Сам вычисляет границы координат (+10%) — Mirage, Dust2, Ancient, Nuke.' },
      { title: 'Автономный 2D HTML', detail: 'Офлайн-просмотрщик с тепловой картой смертей и копированием тиков.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'Файл .dem / .dem.bz2 / .dem.zst из CS2 или FACEIT', 'Без внешних зависимостей'],
    installSteps: [
      'Положи gigacs2-replay.exe рядом с демкой CS2.',
      'Запусти .\\gigacs2-replay.exe match.dem --html report.html.',
      'Открой report.html в любом браузере двойным кликом.',
    ],
  },
  {
    id: 'gigaaim-warmup',
    name: 'GigaAim Warmup',
    version: '0.2.0',
    badge: '3D YAW/PITCH',
    discipline: 'valorant',
    disciplineLabel: 'Шутеры · Разминка',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigaaim-warmup.exe',
    iconFile: 'gigaaim-warmup.png',
    envUrlKey: 'GIGAAIM_WARMUP_DOWNLOAD_URL',
    accent: '#ff4655',
    tagline: '3D-камера (yaw/pitch 1:1), 7 сценариев аима и клубный лидерборд сервера',
    summary:
      'Запускается мгновенно вместо 10-ГБ тренажёров. Поддерживает Pointer Lock с raw-движением и честной привязкой cm/360° (Valorant, CS2, Deadlock, Apex, OW2), 4 сценария, 5-минутный плейлист, Web Audio хитсаунды и график прогресса.',
    webHref: '/apps/gigaval-clip',
    webLabel: 'Связка с GigaVal Clip ↑',
    quickCmdLabel: 'Плейлист перед ранкедом',
    quickCmd: 'Gridshot → Microflick → Tracking → Counter-Strafe (5 мин)',
    metrics: [
      { value: '4 режима', label: 'Сценарии аима' },
      { value: 'cm/360°', label: 'Raw PointerLock' },
      { value: 'CSV', label: 'История серий' },
    ],
    features: [
      { title: 'Gridshot и Microflick', detail: '3 цели на темп/ритм и микро-флики вокруг центра с замером TTK (мс).' },
      { title: 'Smooth Tracking', detail: 'Плавная цель со сменой ускорений и точным % удержания прицела.' },
      { title: 'Counter-Strafe (A/D)', detail: 'Отработка остановки шага и выстрела строго в окно точности.' },
      { title: 'Плейлист «5 мин разминка»', detail: 'Автоматически ведёт через 5 этапов перед первым матчем дня.' },
      { title: 'Импорт из GigaVal Clip', detail: 'Подхватывает сохранённую сенсу и код прицела 0;P;... в один клик.' },
      { title: 'Стрик, рекорды и CSV', detail: 'Личные PB, Δ% к рекорду, график тренда и выгрузка логов в CSV.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Любая мышь (поддерживается unadjustedMovement)'],
    installSteps: [
      'Запусти gigaaim-warmup.exe и задай игру, DPI и чувствительность (или импортируй из GigaVal Clip).',
      'Вставь при желании свой код прицела Valorant 0;P;....',
      'Нажми «Быстрая разминка 5 мин» — для выхода из Pointer Lock жми Esc.',
    ],
  },
  {
    id: 'gigaping-radar',
    name: 'GigaPing Radar',
    version: '0.2.0',
    discipline: 'network',
    disciplineLabel: 'Сеть и сервера',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigaping-radar.exe',
    iconFile: 'gigaping-radar.png',
    envUrlKey: 'GIGAPING_RADAR_DOWNLOAD_URL',
    accent: '#5eb2ff',
    tagline: 'Valve Steam SDR PoP релеи, лог пинга матча CSV, RTT/jitter/DNS',
    summary:
      'Разделяет время DNS-резолва и TCP handshake по 22 узлам (Frankfurt, Stockholm, Vienna, Warsaw, Amsterdam, London, US-East, Tokyo и др.), рисует HiDPI-спарклайны с отметками потерь и формирует отчёт для Discord или провайдера.',
    webHref: '/worlds',
    webLabel: 'Портал сервера →',
    quickCmdLabel: 'Методика и нагрузка',
    quickCmd: 'TCP:443 RTT + DNS ms · max 10 потоков · авто 2с / 5с / 10с',
    metrics: [
      { value: '22 узла', label: 'EU / US / Asia' },
      { value: 'p95 + jit', label: 'Статистика RTT' },
      { value: 'DNS тест', label: '5 API-доменов' },
    ],
    features: [
      { title: 'Вердикт до поиска игры', detail: 'Сразу показывает лучший регион и статус: «Можно в поиск» или «Скачки».' },
      { title: 'Min / Avg / P95 / Jitter', detail: 'Отслеживает реальную нестабильность и процент таймаутов по серии проб.' },
      { title: 'Живые Canvas-спарклайны', detail: 'История 60 замеров с пунктирной средней, hover-подсказками и маркерами потерь.' },
      { title: 'Авто-мониторинг в фоне', detail: 'Непрерывный опрос каждые 2 / 5 / 10 с без перегрузки роутера.' },
      { title: 'Бенчмарк DNS и свои хосты', detail: 'Сравнение резолва игровых API + добавление любых host:port.' },
      { title: 'Отчёт в Discord', detail: 'Копирует аккуратную Markdown-таблицу задержек в один клик.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Права администратора не нужны (чистый TCP/DNS)'],
    installSteps: [
      'Открой gigaping-radar.exe и нажми «Замер сейчас (5×)».',
      'Кликни по любой строке таблицы, чтобы увидеть детальный график RTT.',
      'Добавь при желании свои серверы во вкладке «Свои хосты и DNS».',
    ],
  },
  {
    id: 'gigacfg-vault',
    name: 'GigaCfg Vault',
    version: '0.2.0',
    discipline: 'tools',
    disciplineLabel: 'Конфиги и бэкап',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigacfg-vault.exe',
    iconFile: 'gigacfg-vault.png',
    envUrlKey: 'GIGACFG_VAULT_DOWNLOAD_URL',
    accent: '#6ee0c4',
    tagline: 'Снимки конфигов, запись флагов в Steam localconfig.vdf и редактор биндов',
    summary:
      'Сам находит папки cfg и Steam userdata для Deadlock, Dota 2 и CS2. Создаёт профильные снимки с SHA-256, показывает построчный diff с текущей папкой, делает страховочный бэкап перед каждым откатом и экспортирует в ZIP.',
    webHref: '/apps/gigahub-launcher',
    webLabel: 'Управлять из GigaHub ↑',
    quickCmdLabel: 'Безопасный охват файлов',
    quickCmd: '.cfg · .vcfg · .txt · .ini  (до 2 МБ + auto-backup)',
    metrics: [
      { value: 'Auto-bak', label: 'Перед откатом' },
      { value: '+ / −', label: 'Построчный diff' },
      { value: 'ZIP', label: 'Перенос на ПК' },
    ],
    features: [
      { title: 'Авто-поиск Steam cfg', detail: 'Deadlock, Dota 2, CS2 + персональный userdata/<ID> и свои папки.' },
      { title: 'Профили и снимки', detail: 'Теги «Ранкед / FPS / Стрим / Кастомка / Бэкап» с хешем SHA-256.' },
      { title: 'Умный diff с игрой', detail: 'Показывает добавленные, удалённые и изменённые строки до восстановления.' },
      { title: 'Страховочный откат', detail: 'Перед restore автоматически сохраняет auto_before_restore снимок.' },
      { title: 'Редактор autoexec.cfg', detail: 'Встроенный редактор кода со счётчиком строк и быстрыми сниппетами.' },
      { title: 'Конструктор запуска Steam', detail: 'Чекбоксы (-condebug, -novid, -high, +exec autoexec.cfg) + копирование.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Только текстовые конфиги (бинарники игр не трогает)'],
    installSteps: [
      'Запусти gigacfg-vault.exe — установленные игры Steam появятся автоматически.',
      'Сделай базовый снимок «До правок» перед сменой настроек или патчем.',
      'Сравнивай изменения во вкладке «Diff» или выгружай профиль в ZIP.',
    ],
  },
  {
    id: 'gigasound-deck',
    name: 'GigaSound Deck',
    version: '0.2.0',
    discipline: 'tools',
    disciplineLabel: 'Звук и Discord',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigasound-deck.exe',
    iconFile: 'gigasound-deck.png',
    envUrlKey: 'GIGASOUND_DECK_DOWNLOAD_URL',
    accent: '#b794ff',
    tagline: 'Саундпад, двойной вывод (VB-Cable + наушники), VU-метр и OBS ws/wss',
    summary:
      'Работает сразу после запуска за счёт 6 встроенных синтезированных эффектов + принимает свои MP3 / WAV / OGG / FLAC до 15 МБ. Позволяет выбрать устройство вывода (включая VB-Cable для Discord), следит за клиппингом микрофона и мьютит OBS.',
    webHref: '/apps/gigascrim-agent',
    webLabel: 'Связка с Scrim Agent ↑',
    quickCmdLabel: 'Горячие клавиши эфира',
    quickCmd: 'Alt+Shift+1..9 (Пады) · 0 (Стоп) · M (OBS Mute)',
    metrics: [
      { value: '6 SFX', label: 'Встроено сразу' },
      { value: '0..150%', label: 'Gain + limiter' },
      { value: 'dBTP', label: 'Счётчик клипов' },
    ],
    features: [
      { title: 'Готов без доп. файлов', detail: '6 встроенных Web Audio SFX: хайп-клаксон, фанфара, ба-дум, бип, успех, стоп.' },
      { title: 'Импорт MP3/WAV/OGG/FLAC', detail: 'Локальная библиотека с нулевой задержкой через HTTP loopback-сервер.' },
      { title: 'Выбор выхода / VB-Cable', detail: 'Переключатель audiooutput (setSinkId) для вывода прямо в Discord.' },
      { title: 'Громкость до 150% + limiter', detail: 'Per-pad громкость, мастер-фейдер и защита от перегрузки выхода.' },
      { title: 'Монитор микрофона VU', detail: 'Canvas-шкала −60..0 dB, игла peak-hold, осциллограф и счётчик клиппинга.' },
      { title: 'Синхронный OBS Mute', detail: 'Подключение к OBS WebSocket v5 и mute выбранного микрофона по Alt+Shift+M.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Для трансляции звуков в Discord: опционально VB-Cable'],
    installSteps: [
      'Открой gigasound-deck.exe — 6 встроенных эффектов работают сразу по клику или Alt+Shift+1..6.',
      'Нажми «+ Добавить звук», чтобы загрузить свой MP3/WAV/OGG/FLAC и назначить клавишу.',
      'При желании выбери VB-Cable в списке выходов или подключи OBS во вкладке «OBS Mute».',
    ],
  },
  {
    id: 'gigavoice-copilot',
    name: 'GigaVoice Co-Pilot',
    version: '0.2.0',
    badge: 'NEW',
    discipline: 'multi',
    disciplineLabel: 'Dota 2 · Deadlock',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigavoice-copilot.exe',
    iconFile: 'gigavoice-copilot.png',
    envUrlKey: 'GIGAVOICE_COPILOT_DOWNLOAD_URL',
    accent: '#6ee0c4',
    tagline: 'Тихий голосовой аудио-штурман таймингов и анти-тильт сторож в наушники',
    summary:
      'Без загромождения экрана оверлеем: мягко озвучивает или отбивает тихим сигналом только в твои наушники ключевые тайминги Dota 2 (через Valve GSI :41935) и Deadlock (console.log / ручной таймер) плюс включает 5-минутную паузу после серии поражений.',
    webHref: '/apps/gigadota-draft',
    webLabel: 'Связка с Dota Draft →',
    quickCmdLabel: 'Горячие клавиши штурмана',
    quickCmd: 'Alt+Shift+M (Мьют) · Alt+Shift+R (Рошан / Босс) · Alt+Shift+D (Таймер Deadlock)',
    metrics: [
      { value: 'GSI :41935', label: 'Dota 2 авто-тайминги' },
      { value: '5–30 с', label: 'Предупреждение заранее' },
      { value: 'Анти-тильт', label: 'Пауза после серии L' },
    ],
    features: [
      { title: 'Тайминги Dota 2 по GSI', detail: 'Стак :54, Lotus, Bounty, Power/Wisdom руны, Tormentor, окно Рошана 8–11 мин и предупреждение о байбеке.' },
      { title: 'Тайминги Deadlock', detail: 'Отслеживает console.log (-condebug) или ручной таймер: руны моста (5:00), урна душ и мид-босс.' },
      { title: 'Голос, сигнал или оба', detail: 'Русский TTS через SpeechSynthesis и мягкие Web Audio бипы с гибкой громкостью.' },
      { title: '1-клик установка .cfg', detail: 'Сам находит библиотеку Steam и кладёт gamestate_integration_gigavoice.cfg.' },
      { title: 'Анти-тильт сторож', detail: 'Считает серию W/L, при достижении порога поражений советует паузу 5 мин и шлёт Windows Toast.' },
      { title: 'Глобальные хоткеи', detail: 'Переназначаемые сочетания клавиш прямо в окне и журнал последних 12 подсказок.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Только Valve GSI и чтение console.log (0 инъекций)'],
    installSteps: [
      'Запусти gigavoice-copilot.exe и выбери режим Dota 2 или Deadlock.',
      'Для Dota 2 нажми «Установить GSI .cfg» (1 раз), для Deadlock добавь -condebug или жми Alt+Shift+D.',
      'Настрой громкость, режим (голос / сигнал) и проверь звук кнопкой «Тест голоса».',
    ],
  },
  {
    id: 'gigascan',
    name: 'GigaScan',
    version: '0.2.0',
    badge: 'NEW',
    discipline: 'genshin',
    disciplineLabel: 'Genshin Impact',
    platform: 'Windows 10/11 x64',
    formatLabel: 'Portable GUI .exe',
    fileName: 'gigascan.exe',
    iconFile: 'gigascan.png',
    envUrlKey: 'GIGASCAN_DOWNLOAD_URL',
    accent: '#ffdc5e',
    tagline: 'Экспорт всех героев и сумки артефактов Genshin в GOOD v3 JSON (RU + EN)',
    summary:
      'Два полностью безопасных режима в одном окне (0 чтения памяти и инъекций): мгновенный синк всех персонажей, конст, талантов, оружия и надетых билдов через HoYoLAB Battle Chronicle за 2 секунды плюс экранный OCR-сканер сумки на встроенном Windows OCR с поддержкой русского и английского языка (ручной «Ловец кадров» или автоскан сетки со стопом по ESC).',
    webHref: '/genshin/builder',
    webLabel: 'Конструктор пачек →',
    quickCmdLabel: 'Формат экспорта',
    quickCmd: '%USERPROFILE%\\Documents\\GigaScan\\gigascan-<UID>.json  (GOOD v3)',
    metrics: [
      { value: '2 сек', label: 'Синк HoYoLAB' },
      { value: 'RU + EN', label: 'Windows WinRT OCR' },
      { value: 'GOOD v3', label: 'Для /genshin/builder' },
    ],
    features: [
      { title: 'HoYoLAB за 2 секунды', detail: 'Выгружает весь ростер аккаунта, консты, таланты, оружие и надетые артефакты без прокликивания.' },
      { title: 'Русский и английский OCR', detail: 'Использует системный Windows.Media.Ocr — не нужно переключать язык игры и качать тяжёлые веса.' },
      { title: 'Режим «Ловец кадров»', detail: 'Без единого автоклика: сам листаешь сумку в игре, GigaScan ловит смену карточки и убирает дубли.' },
      { title: 'Автоскан сетки + ESC-стоп', detail: 'Последовательно обходит слоты сумки до выбранного уровня (+12/+16/+20), останавливается по ESC или рывку мыши.' },
      { title: 'Живая калибровка рамки', detail: 'Кнопка «Тест кадра» показывает обрезанный скрин, сырой текст и распарсенный артефакт прямо в окне.' },
      { title: 'Умная склейка в GOOD v3', detail: 'Объединяет точный ростер из HoYoLAB со снятыми артефактами из сумки для оптимизатора на сайте.' },
    ],
    requirements: ['Windows 10 / 11 (64-bit)', 'WebView2 (встроен в Windows 11)', 'Языковой пакет Windows OCR (ru-RU и/или en-US) для режима сумки'],
    installSteps: [
      'Запусти gigascan.exe — для всех героев и надетых билдов введи UID и Cookie на вкладке «HoYoLAB».',
      'Для снятых артефактов из сумки открой сумку в окне Genshin (16:9), проверь рамку кнопкой «Тест кадра» и запусти «Ловец кадров» или «Автоскан».',
      'Нажми «Сохранить GOOD JSON» и перетащи файл в /genshin/builder.',
    ],
  },
];

export const ROADMAP_APPS: readonly RoadmapAppSpec[] = [
  {
    id: 'gigahonkaisync',
    name: 'GigaHonkai Sync',
    discipline: 'genshin',
    disciplineLabel: 'HSR · ZZZ',
    stage: 'Следующая волна',
    accent: '#7cd7ff',
    stack: 'Rust · Tauri v2 · SRGF / UIGF',
    safety: 'Только копия локального веб-кэша',
    tagline: 'Трекер прыжков Honkai: Star Rail и сигналов Zenless Zone Zero с таймером энергии.',
    bullets: [
      'Авто-импорт истории из data_2 кэша по проверенным доменам HoYoverse.',
      'Расчёт пити 50/50 / 75/25, статистика удачи и импорт/экспорт SRGF/UIGF v4.',
      'Живые таймеры энергии освоения, батареи, Виртуальной вселенной и сбросов.',
    ],
  },
  {
    id: 'gigastats-rpc',
    name: 'GigaStats RPC',
    discipline: 'multi',
    disciplineLabel: 'Discord статус',
    stage: 'Концепт',
    accent: '#b794ff',
    stack: 'Rust · Discord Local IPC',
    safety: 'Официальный локальный IPC Discord',
    tagline: 'Сверхлёгкий фоновый агент (~8 МБ RAM) для красивого Rich Presence в Discord.',
    bullets: [
      'Показывает твой ранг Deadlock/Dota/Genshin, винрейт за 7д и серию побед.',
      'Кнопка в профиле Discord напрямую ведёт на твою витрину и PNG-карту на сайте.',
      'Автопереключение статуса при смене активной игры без лишнего UI.',
    ],
  },
  {
    id: 'gigaperf-guard',
    name: 'GigaPerf Guard',
    discipline: 'tools',
    disciplineLabel: 'Система и FPS',
    stage: 'Концепт',
    accent: '#6ee0c4',
    stack: 'Rust · Windows PowerCfg API',
    safety: 'Только штатные профили Windows',
    tagline: '1-клик игровой режим: схема питания, мониторинг RAM и авто-сворачивание лишнего.',
    bullets: [
      'Переключает схему питания Windows на «Высокую производительность» при старте игры.',
      'Отслеживает загрузку CPU/RAM и прожорливые фоновые вкладки браузера.',
      'Автоматически возвращает тихий режим после закрытия матча.',
    ],
  },
  {
    id: 'gigakey-overlay',
    name: 'GigaKey Overlay',
    discipline: 'valorant',
    disciplineLabel: 'Стримы и гайды',
    stage: 'Концепт',
    accent: '#ff4655',
    stack: 'Rust · Tauri Overlay / SSE',
    safety: 'Визуализация ввода без макросов',
    tagline: 'Прозрачный виджет WASD, мыши и способностей для стримеров и YouTube-гайдов.',
    bullets: [
      'Режимы отображения: поверх игры (click-through) или Browser Source в OBS.',
      'Визуализация тайминга counter-strafe и наглядных комбо способностей.',
      'Темы оформления в цветах Deadlock, Dota 2, Valorant и CS2.',
    ],
  },
];

const BY_ID = new Map<string, DownloadableAppSpec>(DOWNLOADABLE_APPS.map((a) => [a.id, a]));
const BY_FILENAME = new Map<string, DownloadableAppSpec>(DOWNLOADABLE_APPS.map((a) => [a.fileName, a]));
const BY_ICON = new Map<string, string>(DOWNLOADABLE_APPS.map((a) => [a.iconFile, a.iconFile]));
const hashCache = new Map<string, { mtimeMs: number; size: number; sha256: string }>();

export function defaultDownloadsDir(): string {
  const fromEnv = process.env['PUBLIC_DOWNLOADS_DIR']?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return path.resolve(process.cwd(), 'public', 'downloads');
}

export function defaultIconsDir(): string {
  const fromEnv = process.env['PUBLIC_ICONS_DIR']?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return path.resolve(process.cwd(), 'public', 'icons');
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
  iconsDir?: string;
  env?: NodeJS.ProcessEnv;
} = {}): ResolvedAppBinary[] {
  const dir = options.downloadsDir ?? defaultDownloadsDir();
  const iconsDir = options.iconsDir ?? defaultIconsDir();
  const env = options.env ?? process.env;
  return DOWNLOADABLE_APPS.map((spec) => {
    const extUrl = env[spec.envUrlKey]?.trim() || '';
    const fullPath = path.join(dir, spec.fileName);
    const iconUrl = existsSync(path.join(iconsDir, spec.iconFile)) ? `/icons/${spec.iconFile}` : null;
    if (existsSync(fullPath)) {
      const st = statSync(fullPath);
      if (st.isFile() && st.size > 0) {
        return {
          spec,
          available: true,
          downloadUrl: extUrl || `/downloads/${spec.fileName}`,
          iconUrl,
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
        iconUrl,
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
      iconUrl,
      isExternal: false,
      sizeBytes: null,
      sizeLabel: 'Сборка не приложена',
      sha256: null,
      updatedIso: null,
    };
  });
}

function renderAppArtwork(id: DownloadableAppId): string {
  switch (id) {
    case 'gigahub-launcher':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaHub Launcher">
  <rect width="460" height="250" rx="16" fill="#070d16"/>
  <rect x="14" y="14" width="432" height="36" rx="10" fill="#0d1726" stroke="rgba(200,255,46,0.4)"/>
  <text x="28" y="36" fill="#c8ff2e" font-family="Unbounded, sans-serif" font-size="9" font-weight="700">GIGAHUB · 14/14</text>
  <text x="432" y="36" text-anchor="end" fill="#6ee0c4" font-family="JetBrains Mono, monospace" font-size="7.5">● PORTAL 18 ms · SHA-256 OK</text>
  <g font-family="JetBrains Mono, monospace" font-size="7.5">
    <rect x="14" y="64" width="136" height="72" rx="11" fill="#0b1522" stroke="rgba(200,255,46,0.45)"/>
    <text x="26" y="86" fill="#eef3fb">GigaLock Studio</text><text x="26" y="103" fill="#6ee0c4">● Установлено</text>
    <rect x="26" y="114" width="66" height="14" rx="5" fill="#c8ff2e"/><text x="59" y="124" text-anchor="middle" fill="#050912" font-size="6.4" font-weight="700">ЗАПУСК</text>
    <rect x="162" y="64" width="136" height="72" rx="11" fill="#0b1522" stroke="rgba(94,178,255,0.45)"/>
    <text x="174" y="86" fill="#eef3fb">GigaDota Draft</text><text x="174" y="103" fill="#ffd27d">↑ Обновление</text>
    <rect x="174" y="115" width="112" height="8" rx="4" fill="rgba(255,255,255,0.1)"/><rect x="174" y="115" width="78" height="8" rx="4" fill="#5eb2ff"/>
    <rect x="310" y="64" width="136" height="72" rx="11" fill="#0b1522" stroke="rgba(255,70,85,0.4)"/>
    <text x="322" y="86" fill="#eef3fb">GigaVal Clip</text><text x="322" y="103" fill="#6ee0c4">● Установлено</text>
    <rect x="322" y="114" width="66" height="14" rx="5" fill="rgba(255,255,255,0.1)"/><text x="355" y="124" text-anchor="middle" fill="#eef3fb" font-size="6.4">ЗАПУСК</text>
  </g>
  <rect x="14" y="152" width="432" height="36" rx="10" fill="#0b1422" stroke="rgba(255,255,255,0.08)"/>
  <text x="28" y="174" fill="#b7c6dc" font-family="JetBrains Mono, monospace" font-size="7.4">Закреплено:  ★ Studio   ★ Dota GSI   ★ Ping Radar   ★ Aim Warmup</text>
  <text x="20" y="222" fill="#8ea3c2" font-family="JetBrains Mono, monospace" font-size="7.1">PROD: vichesuki.bothost.tech  ⇄  LOCAL: localhost:3100  ·  Атомарный откат</text>
</svg>`;
    case 'gigacs2-replay':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaCS2 Replay">
  <rect width="460" height="250" rx="16" fill="#130e06"/>
  <rect x="14" y="14" width="184" height="222" rx="12" fill="#1b1409" stroke="rgba(247,185,62,0.45)"/>
  <circle cx="88" cy="112" r="24" fill="rgba(247,185,62,0.28)"/><circle cx="132" cy="84" r="18" fill="rgba(94,178,255,0.28)"/>
  <circle cx="106" cy="148" r="20" fill="rgba(255,70,85,0.28)"/>
  <text x="26" y="34" fill="#ffd27d" font-family="JetBrains Mono, monospace" font-size="7.2">AUTO-BOUNDS HEATMAP</text>
  <rect x="210" y="14" width="236" height="148" rx="12" fill="#181208" stroke="rgba(255,255,255,0.1)"/>
  <g font-family="JetBrains Mono, monospace" font-size="7.6">
    <text x="224" y="36" fill="#9c8a6c">PLAYER      K/D    ADR   HS%</text>
    <text x="224" y="60" fill="#ffd27d">s1mple_fan  24/13  98.4  62%</text>
    <text x="224" y="82" fill="#eef3fb">mirage_kid  19/15  81.2  47%</text>
    <text x="224" y="104" fill="#9cd0ff">anchor_ct   16/14  74.0  50%</text>
    <text x="224" y="134" fill="#6ee0a8">Flashed: 14 (26.4s) · Trades: 6</text>
    <text x="224" y="150" fill="#ff9a8b">Team-flash: 1 · Util dmg: 412</text>
  </g>
  <rect x="210" y="174" width="236" height="62" rx="12" fill="#181208" stroke="rgba(247,185,62,0.42)"/>
  <text x="224" y="198" fill="#eef3fb" font-family="Unbounded, sans-serif" font-size="8.4">R14 · 4K на A-пленте</text>
  <text x="224" y="218" fill="#ffd27d" font-family="JetBrains Mono, monospace" font-size="7.4">demo_gototick 84210 (64 tick)</text>
</svg>`;
    case 'gigaaim-warmup':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaAim Warmup">
  <rect width="460" height="250" rx="16" fill="#12070d"/>
  <rect x="14" y="14" width="432" height="174" rx="13" fill="#1a0b13" stroke="rgba(255,70,85,0.42)"/>
  <circle cx="152" cy="96" r="19" fill="#ff4655"/><circle cx="242" cy="78" r="19" fill="#ff4655" opacity="0.88"/>
  <circle cx="294" cy="128" r="19" fill="#ffb84d"/>
  <circle cx="242" cy="78" r="28" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.6"/>
  <text x="28" y="34" fill="#ff9aa2" font-family="JetBrains Mono, monospace" font-size="7.3">GRIDSHOT · 00:42 · 240 FPS</text>
  <text x="432" y="34" text-anchor="end" fill="#ffd27d" font-family="JetBrains Mono, monospace" font-size="7.3">STREAK 18× · TTK 238ms</text>
  <rect x="14" y="200" width="432" height="36" rx="10" fill="#0d060a" stroke="rgba(255,255,255,0.1)"/>
  <text x="230" y="222" text-anchor="middle" fill="#eef3fb" font-family="JetBrains Mono, monospace" font-size="7.8">SCORE 86 400 (+4.2% PB)  ·  ACC 94.6%  ·  51.0 cm/360°</text>
</svg>`;
    case 'gigaping-radar':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaPing Radar">
  <rect width="460" height="250" rx="16" fill="#060e1a"/>
  <rect x="14" y="14" width="432" height="40" rx="10" fill="#0b182a" stroke="rgba(94,178,255,0.42)"/>
  <text x="28" y="38" fill="#6ee0c4" font-family="JetBrains Mono, monospace" font-size="8.2">✓ МОЖНО В ПОИСК · Лучший: Stockholm (24 ms)</text>
  <rect x="14" y="66" width="432" height="106" rx="12" fill="#091424" stroke="rgba(255,255,255,0.08)"/>
  <line x1="28" y1="118" x2="432" y2="118" stroke="rgba(200,255,46,0.45)" stroke-dasharray="4 4"/>
  <g fill="#5eb2ff">
    <rect x="34" y="112" width="10" height="46" rx="3"/><rect x="52" y="108" width="10" height="50" rx="3"/>
    <rect x="70" y="116" width="10" height="42" rx="3"/><rect x="88" y="106" width="10" height="52" rx="3"/>
    <rect x="106" y="114" width="10" height="44" rx="3"/><rect x="124" y="96" width="10" height="62" rx="3" fill="#ffd27d"/>
    <rect x="142" y="115" width="10" height="43" rx="3"/><rect x="160" y="112" width="10" height="46" rx="3"/>
    <rect x="178" y="118" width="10" height="40" rx="3"/><rect x="196" y="110" width="10" height="48" rx="3"/>
    <rect x="214" y="114" width="10" height="44" rx="3"/><rect x="232" y="80" width="10" height="78" rx="3" fill="#ff5a5f"/>
    <rect x="250" y="113" width="10" height="45" rx="3"/><rect x="268" y="115" width="10" height="43" rx="3"/>
    <rect x="286" y="109" width="10" height="49" rx="3"/><rect x="304" y="114" width="10" height="44" rx="3"/>
    <rect x="322" y="112" width="10" height="46" rx="3"/><rect x="340" y="116" width="10" height="42" rx="3"/>
    <rect x="358" y="110" width="10" height="48" rx="3"/><rect x="376" y="114" width="10" height="44" rx="3"/>
    <rect x="394" y="111" width="10" height="47" rx="3"/><rect x="412" y="115" width="10" height="43" rx="3"/>
  </g>
  <text x="20" y="204" fill="#9cd0ff" font-family="JetBrains Mono, monospace" font-size="7.6">Frankfurt 31ms (jit 1.8) · Warsaw 28ms · Vienna 36ms · Loss 0.0%</text>
  <text x="20" y="224" fill="#6f87a8" font-family="JetBrains Mono, monospace" font-size="7">22 TCP:443 узла · DNS benchmark · Свои host:port</text>
</svg>`;
    case 'gigacfg-vault':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaCfg Vault">
  <rect width="460" height="250" rx="16" fill="#061210"/>
  <rect x="14" y="14" width="432" height="222" rx="12" fill="#091b18" stroke="rgba(110,224,196,0.4)"/>
  <text x="28" y="38" fill="#6ee0c4" font-family="JetBrains Mono, monospace" font-size="7.6">DIFF · autoexec.cfg (Ranked v3 vs Live)</text>
  <g font-family="JetBrains Mono, monospace" font-size="8">
    <rect x="24" y="54" width="412" height="22" rx="5" fill="rgba(255,90,95,0.14)"/>
    <text x="34" y="69" fill="#ff9e9a">− fps_max 240</text>
    <rect x="24" y="80" width="412" height="22" rx="5" fill="rgba(110,224,168,0.14)"/>
    <text x="34" y="95" fill="#8ff0c2">+ fps_max 0</text>
    <rect x="24" y="106" width="412" height="22" rx="5" fill="rgba(110,224,168,0.14)"/>
    <text x="34" y="121" fill="#8ff0c2">+ engine_low_latency_sleep_after_client_tick 1</text>
    <text x="34" y="149" fill="#8ea8a3">  con_enable 1</text>
  </g>
  <rect x="24" y="180" width="412" height="40" rx="9" fill="rgba(4,10,9,0.8)" stroke="rgba(255,255,255,0.08)"/>
  <text x="38" y="204" fill="#d6ff66" font-family="JetBrains Mono, monospace" font-size="7.5">✓ Deadlock · ✓ Dota 2 · ✓ CS2  |  Auto-backup + ZIP export</text>
</svg>`;
    case 'gigasound-deck':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaSound Deck">
  <rect width="460" height="250" rx="16" fill="#0c0818"/>
  <g font-family="JetBrains Mono, monospace" font-size="7.4">
    <rect x="16" y="16" width="134" height="58" rx="11" fill="rgba(200,255,46,0.16)" stroke="#c8ff2e"/>
    <text x="28" y="40" fill="#d8ff66">Клаксон / Хайп</text><text x="28" y="59" fill="#8da170">Alt+Shift+1</text>
    <rect x="163" y="16" width="134" height="58" rx="11" fill="rgba(183,148,255,0.16)" stroke="#b794ff"/>
    <text x="175" y="40" fill="#e0ccff">Гол / Фанфара</text><text x="175" y="59" fill="#9a88bd">Alt+Shift+2</text>
    <rect x="310" y="16" width="134" height="58" rx="11" fill="rgba(94,178,255,0.14)" stroke="#5eb2ff"/>
    <text x="322" y="40" fill="#a8d5ff">Ба-дум-тсс</text><text x="322" y="59" fill="#7c96b3">Alt+Shift+3</text>
    <rect x="16" y="86" width="134" height="58" rx="11" fill="rgba(245,166,35,0.14)" stroke="#f5a623"/>
    <text x="28" y="110" fill="#ffd27d">Таймер-бип</text><text x="28" y="129" fill="#a89166">Alt+Shift+4</text>
    <rect x="163" y="86" width="134" height="58" rx="11" fill="rgba(110,224,168,0.14)" stroke="#6ee0a8"/>
    <text x="175" y="110" fill="#9ff2ca">Успех / Готово</text><text x="175" y="129" fill="#74a68e">Alt+Shift+5</text>
    <rect x="310" y="86" width="134" height="58" rx="11" fill="rgba(255,70,85,0.14)" stroke="#ff4655"/>
    <text x="322" y="110" fill="#ff9ea6">Стоп / Ошибка</text><text x="322" y="129" fill="#a67278">Alt+Shift+6</text>
  </g>
  <rect x="16" y="164" width="428" height="32" rx="9" fill="#140e24" stroke="rgba(255,255,255,0.1)"/>
  <text x="28" y="184" fill="#9a8ebe" font-family="JetBrains Mono, monospace" font-size="7">MIC VU</text>
  <rect x="78" y="174" width="286" height="12" rx="4" fill="rgba(255,255,255,0.08)"/>
  <rect x="78" y="174" width="224" height="12" rx="4" fill="#6ee0a8"/>
  <text x="432" y="184" text-anchor="end" fill="#6ee0a8" font-family="JetBrains Mono, monospace" font-size="7">CLIP: 0</text>
  <text x="20" y="224" fill="#c9b4ff" font-family="JetBrains Mono, monospace" font-size="7.2">OUT: VB-Cable Input  ·  OBS Mute: Alt+Shift+M  ·  MP3/WAV/OGG/FLAC</text>
</svg>`;
    case 'gigalock-studio':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaLock Studio">
  <rect width="460" height="250" rx="16" fill="#070e18"/>
  <rect x="14" y="14" width="212" height="176" rx="12" fill="#0b1524" stroke="rgba(200,255,46,0.38)"/>
  <path d="M36 168 Q112 96 204 38" fill="none" stroke="#f5a623" stroke-width="2.6" opacity="0.85"/>
  <path d="M188 158 Q144 114 128 96" fill="none" stroke="#5eb2ff" stroke-width="2.6" opacity="0.9"/>
  <circle cx="128" cy="96" r="18" fill="none" stroke="#ef6c66" stroke-width="2"/>
  <circle cx="128" cy="96" r="8" fill="#070e18" stroke="#c8ff2e" stroke-width="2.4"/>
  <rect x="24" y="24" width="112" height="18" rx="999" fill="rgba(200,255,46,0.16)"/>
  <text x="80" y="36" text-anchor="middle" fill="#d8ff66" font-family="JetBrains Mono, monospace" font-size="7.2">▶ DIRECTOR · 2D</text>
  <rect x="238" y="14" width="208" height="114" rx="12" fill="#0b1524" stroke="rgba(255,255,255,0.1)"/>
  <circle cx="256" cy="34" r="4.5" fill="#ff4d57"/>
  <text x="268" y="37" fill="#eef3fb" font-family="JetBrains Mono, monospace" font-size="8">NVENC BUFFER · 60с</text>
  <rect x="252" y="54" width="180" height="24" rx="6" fill="rgba(200,255,46,0.12)" stroke="rgba(200,255,46,0.4)"/>
  <text x="262" y="69" fill="#d8ff66" font-family="JetBrains Mono, monospace" font-size="7.3">clip_07m51s_mistake.mp4</text>
  <rect x="252" y="86" width="180" height="24" rx="6" fill="rgba(94,178,255,0.1)" stroke="rgba(94,178,255,0.32)"/>
  <text x="262" y="101" fill="#9cd0ff" font-family="JetBrains Mono, monospace" font-size="7.3">clip_14m20s_short_9x16.mp4</text>
  <rect x="238" y="138" width="208" height="52" rx="12" fill="#0b1524" stroke="rgba(255,255,255,0.1)"/>
  <text x="252" y="158" fill="#8fa2be" font-family="JetBrains Mono, monospace" font-size="6.8">DEMO COMMAND</text>
  <text x="252" y="176" fill="#eef3fb" font-family="JetBrains Mono, monospace" font-size="8.6">demo_gototick 29760</text>
  <rect x="14" y="202" width="432" height="34" rx="10" fill="rgba(4,8,16,0.95)" stroke="rgba(200,255,46,0.6)"/>
  <text x="32" y="223" fill="#c8ff2e" font-family="JetBrains Mono, monospace" font-size="8.2">● HUD   МОСТ 00:42   УРНА 02:18   БОСС 06:05   Alt+F9 КЛИП</text>
</svg>`;
    case 'gigadota-draft':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaDota Draft">
  <rect width="460" height="250" rx="16" fill="#130a0a"/>
  <rect x="16" y="16" width="428" height="44" rx="11" fill="#1c1010" stroke="rgba(255,122,89,0.45)"/>
  <text x="30" y="42" fill="#6ee0a8" font-family="JetBrains Mono, monospace" font-size="8.2">BUYBACK +640g ✓</text>
  <text x="168" y="42" fill="#f5a623" font-family="JetBrains Mono, monospace" font-size="8.2">ROSH 08:12–11:12</text>
  <text x="316" y="42" fill="#ff9a80" font-family="JetBrains Mono, monospace" font-size="8.2">WISDOM 00:48</text>
  <text x="20" y="84" fill="#9a8580" font-family="JetBrains Mono, monospace" font-size="7.2">5v5 COUNTER-PICK · OPENDOTA ADVANTAGE</text>
  <g font-family="JetBrains Mono, monospace" font-size="8">
    <rect x="16" y="96" width="428" height="30" rx="8" fill="rgba(110,224,168,0.09)" stroke="rgba(110,224,168,0.34)"/>
    <text x="30" y="115" fill="#eef3fb">#1  Axe · Offlane</text>
    <text x="430" y="115" text-anchor="end" fill="#6ee0a8">+4.8% vs PA / Dazzle</text>
    <rect x="16" y="134" width="428" height="30" rx="8" fill="rgba(255,122,89,0.08)" stroke="rgba(255,122,89,0.3)"/>
    <text x="30" y="153" fill="#eef3fb">#2  Shadow Demon · Sup</text>
    <text x="430" y="153" text-anchor="end" fill="#f5a623">+3.9% vs Legion / Omni</text>
    <rect x="16" y="172" width="428" height="30" rx="8" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.08)"/>
    <text x="30" y="191" fill="#eef3fb">#3  Earthshaker · Pos 4</text>
    <text x="430" y="191" text-anchor="end" fill="#9cd0ff">+3.4% vs PL / Naga</text>
  </g>
  <text x="20" y="230" fill="#ff9a80" font-family="JetBrains Mono, monospace" font-size="7.5">● VALVE GSI 127.0.0.1:41930 · STACK CUE :45 · TORMENTOR 15:00</text>
</svg>`;
    case 'gigadota-replay':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaDota Replay AI">
  <rect width="460" height="250" rx="16" fill="#120e07"/>
  <path d="M40 220 Q210 140 420 26" fill="none" stroke="rgba(94,178,255,0.22)" stroke-width="18" stroke-linecap="round"/>
  <circle cx="242" cy="118" r="30" fill="none" stroke="#f5a623" stroke-width="2.2"/>
  <circle cx="242" cy="118" r="10" fill="#120e07" stroke="#6ee0a8" stroke-width="2.5"/>
  <path d="M138 176 L236 122" stroke="#6ee0a8" stroke-width="2.5"/>
  <path d="M326 68 L250 112" stroke="#ff6b4a" stroke-width="2.5"/>
  <rect x="18" y="18" width="166" height="22" rx="999" fill="rgba(245,166,35,0.16)" stroke="rgba(245,166,35,0.5)"/>
  <text x="101" y="32" text-anchor="middle" fill="#ffd27d" font-family="JetBrains Mono, monospace" font-size="7.4">SOURCE 2 DOTA · 30 TICK</text>
  <rect x="18" y="178" width="424" height="54" rx="11" fill="rgba(10,8,5,0.94)" stroke="rgba(239,108,102,0.65)"/>
  <text x="32" y="199" fill="#eef3fb" font-family="Unbounded, sans-serif" font-size="8.8" font-weight="600">28:14 · Умер с готовым BKB + Wand (14)</text>
  <text x="32" y="218" fill="#ffd27d" font-family="JetBrains Mono, monospace" font-size="7.4">Ненадёжное золото: 1 240g  ·  demo_gototick 50640</text>
</svg>`;
    case 'gigaval-clip':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaVal Clip">
  <rect width="460" height="250" rx="16" fill="#14070b"/>
  <rect x="16" y="16" width="248" height="156" rx="12" fill="#1d0b11" stroke="rgba(255,70,85,0.45)"/>
  <circle cx="140" cy="94" r="32" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
  <line x1="140" y1="78" x2="140" y2="88" stroke="#00ffbb" stroke-width="2.6"/>
  <line x1="140" y1="100" x2="140" y2="110" stroke="#00ffbb" stroke-width="2.6"/>
  <line x1="124" y1="94" x2="134" y2="94" stroke="#00ffbb" stroke-width="2.6"/>
  <line x1="146" y1="94" x2="156" y2="94" stroke="#00ffbb" stroke-width="2.6"/>
  <rect x="108" y="140" width="64" height="22" rx="6" fill="rgba(255,70,85,0.22)" stroke="#ff4655" stroke-dasharray="3 2"/>
  <text x="140" y="154" text-anchor="middle" fill="#ff9aa2" font-family="JetBrains Mono, monospace" font-size="6.8">ROI 3K!</text>
  <rect x="278" y="16" width="166" height="156" rx="12" fill="#1a0a0f" stroke="rgba(255,255,255,0.1)"/>
  <text x="292" y="38" fill="#ff8e96" font-family="JetBrains Mono, monospace" font-size="7.2">CROSSHAIR &amp; SENS</text>
  <text x="292" y="60" fill="#eef3fb" font-family="JetBrains Mono, monospace" font-size="7.4">0;P;c;5;h;0;0l;4;0o;2</text>
  <text x="292" y="92" fill="#9aa8bf" font-family="JetBrains Mono, monospace" font-size="7">eDPI: 256 (0.32 × 800)</text>
  <text x="292" y="110" fill="#6ee0c4" font-family="JetBrains Mono, monospace" font-size="8.6">51.0 cm / 360°</text>
  <text x="292" y="142" fill="#ff9aa2" font-family="JetBrains Mono, monospace" font-size="7">Топ лик: dry peek (6×)</text>
  <rect x="16" y="188" width="428" height="44" rx="10" fill="#10060a" stroke="rgba(255,255,255,0.1)"/>
  <rect x="92" y="201" width="210" height="18" rx="5" fill="rgba(255,70,85,0.28)" stroke="#ff4655"/>
  <text x="197" y="213" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="7.2">TRIM 00:12 → 00:34 · EXPORT MP4 / 9:16</text>
</svg>`;
    case 'gigawish-sync':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaWish Sync">
  <rect width="460" height="250" rx="16" fill="#07111e"/>
  <rect x="16" y="16" width="210" height="122" rx="12" fill="#0c1a2c" stroke="rgba(124,215,255,0.4)"/>
  <text x="30" y="38" fill="#7cd7ff" font-family="JetBrains Mono, monospace" font-size="7.2">ИВЕНТ ПЕРСОНАЖЕЙ (301/400)</text>
  <text x="30" y="74" fill="#eef3fb" font-family="Unbounded, sans-serif" font-size="26" font-weight="700">68</text>
  <text x="84" y="74" fill="#7f95b0" font-family="JetBrains Mono, monospace" font-size="10">/ 90</text>
  <rect x="30" y="88" width="180" height="8" rx="4" fill="rgba(255,255,255,0.09)"/>
  <rect x="30" y="88" width="136" height="8" rx="4" fill="#ffd578"/>
  <text x="30" y="118" fill="#ffd578" font-family="JetBrains Mono, monospace" font-size="7.2">RADIANCE: ● ● ○ (2/3)</text>
  <rect x="238" y="16" width="206" height="122" rx="12" fill="#0c1a2c" stroke="rgba(245,207,120,0.34)"/>
  <text x="252" y="38" fill="#ffd578" font-family="JetBrains Mono, monospace" font-size="7.2">СМОЛА И СБРОС (EU)</text>
  <text x="252" y="74" fill="#7cd7ff" font-family="Unbounded, sans-serif" font-size="22" font-weight="700">164 / 200</text>
  <text x="252" y="98" fill="#b7c9df" font-family="JetBrains Mono, monospace" font-size="7.4">Полная через 04:48</text>
  <text x="252" y="118" fill="#88a0bd" font-family="JetBrains Mono, monospace" font-size="7.1">Бездна: 5д 14ч · Театр: 21д</text>
  <g font-family="JetBrains Mono, monospace" font-size="7.5">
    <rect x="16" y="154" width="102" height="34" rx="9" fill="rgba(110,224,168,0.14)" stroke="rgba(110,224,168,0.45)"/>
    <text x="67" y="175" text-anchor="middle" fill="#8ff0c2">Furina · 29</text>
    <rect x="126" y="154" width="102" height="34" rx="9" fill="rgba(245,207,120,0.14)" stroke="rgba(245,207,120,0.45)"/>
    <text x="177" y="175" text-anchor="middle" fill="#ffe08f">Arlecchino · 76</text>
    <rect x="236" y="154" width="102" height="34" rx="9" fill="rgba(239,108,102,0.14)" stroke="rgba(239,108,102,0.45)"/>
    <text x="287" y="175" text-anchor="middle" fill="#ff9e9a">Mona · 81</text>
    <rect x="346" y="154" width="98" height="34" rx="9" fill="rgba(110,224,168,0.14)" stroke="rgba(110,224,168,0.45)"/>
    <text x="395" y="175" text-anchor="middle" fill="#8ff0c2">Xilonen · 41</text>
  </g>
  <text x="20" y="224" fill="#7cd7ff" font-family="JetBrains Mono, monospace" font-size="7.4">✓ DATA_2 READ-ONLY COPY · UIGF v2/v3/v4 · ENKA BRIDGE</text>
</svg>`;
    case 'gigascrim-agent':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaScrim Agent">
  <rect width="460" height="250" rx="16" fill="#0d0918"/>
  <rect x="16" y="20" width="428" height="54" rx="13" fill="#17112a" stroke="rgba(183,148,255,0.55)"/>
  <text x="34" y="51" fill="#f5a623" font-family="Unbounded, sans-serif" font-size="11" font-weight="700">AMBER</text>
  <text x="230" y="53" text-anchor="middle" fill="#eef3fb" font-family="Unbounded, sans-serif" font-size="18" font-weight="700">2 : 1</text>
  <text x="426" y="51" text-anchor="end" fill="#5eb2ff" font-family="Unbounded, sans-serif" font-size="11" font-weight="700">SAPPHIRE</text>
  <rect x="16" y="90" width="208" height="84" rx="11" fill="#140e24" stroke="rgba(255,255,255,0.1)"/>
  <text x="30" y="110" fill="#b794ff" font-family="JetBrains Mono, monospace" font-size="7.2">MIC PEAK AUTO-MARKER</text>
  <rect x="30" y="126" width="180" height="14" rx="5" fill="rgba(255,255,255,0.08)"/>
  <rect x="30" y="126" width="144" height="14" rx="5" fill="#c8ff2e"/>
  <line x1="154" y1="120" x2="154" y2="146" stroke="#ff4d57" stroke-width="2"/>
  <text x="30" y="162" fill="#b8a8d8" font-family="JetBrains Mono, monospace" font-size="6.9">−14 dB порог → OBS SaveReplay</text>
  <rect x="236" y="90" width="208" height="84" rx="11" fill="#140e24" stroke="rgba(255,255,255,0.1)"/>
  <text x="250" y="110" fill="#c8ff2e" font-family="JetBrains Mono, monospace" font-size="7.2">OBS WEBSOCKET V5 ●</text>
  <rect x="250" y="122" width="84" height="20" rx="6" fill="rgba(183,148,255,0.24)" stroke="#b794ff"/>
  <text x="292" y="135" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="6.8">Game Scene</text>
  <rect x="342" y="122" width="88" height="20" rx="6" fill="rgba(255,255,255,0.05)"/>
  <text x="386" y="135" text-anchor="middle" fill="#a8b4cc" font-family="JetBrains Mono, monospace" font-size="6.8">Draft Studio</text>
  <text x="250" y="162" fill="#8ff0c2" font-family="JetBrains Mono, monospace" font-size="6.9">BUFFER ACTIVE · REC ON</text>
  <text x="20" y="214" fill="#d3beff" font-family="JetBrains Mono, monospace" font-size="7.4">04:12 [CLUTCH] 1v3 у босса · 11:48 [VOICE] Пик −9 dB</text>
  <text x="20" y="232" fill="#82789e" font-family="JetBrains Mono, monospace" font-size="6.8">EXPORT: YOUTUBE · DAVINCI CSV · DISCORD WEBHOOK</text>
</svg>`;
    case 'gigalock':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaLock Lite">
  <rect width="460" height="250" rx="16" fill="#071018"/>
  <rect x="16" y="16" width="428" height="162" rx="12" fill="#0b1722" stroke="rgba(110,224,196,0.35)"/>
  <text x="32" y="42" fill="#7d95ab" font-family="JetBrains Mono, monospace" font-size="7.2">LIVE SCOUT 6v6 · PREDICTED WIN</text>
  <text x="32" y="72" fill="#6ee0c4" font-family="Unbounded, sans-serif" font-size="24" font-weight="700">58.4%</text>
  <text x="428" y="64" text-anchor="end" fill="#c8ff2e" font-family="JetBrains Mono, monospace" font-size="9">RAM 25.1 MB</text>
  <rect x="32" y="90" width="396" height="10" rx="5" fill="rgba(94,178,255,0.32)"/>
  <rect x="32" y="90" width="232" height="10" rx="5" fill="#6ee0c4"/>
  <text x="32" y="128" fill="#eef3fb" font-family="JetBrains Mono, monospace" font-size="8">Haze 61% · Abrams 55% · Paradox 54%</text>
  <text x="32" y="148" fill="#93a7be" font-family="JetBrains Mono, monospace" font-size="8">vs Infernus 64% · Lash 51% · Seven 49%</text>
  <rect x="40" y="196" width="380" height="36" rx="11" fill="rgba(4,9,16,0.95)" stroke="rgba(110,224,196,0.6)"/>
  <text x="230" y="218" text-anchor="middle" fill="#8ff0da" font-family="JetBrains Mono, monospace" font-size="8.2">● HUD   МОСТ 00:42   УРНА 02:18   БОСС 06:05</text>
</svg>`;
    case 'gigalock-replay':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaLock Replay CLI">
  <rect width="460" height="250" rx="16" fill="#060c18"/>
  <rect x="16" y="16" width="428" height="218" rx="12" fill="#091224" stroke="rgba(94,178,255,0.38)"/>
  <g font-family="JetBrains Mono, monospace" font-size="8">
    <text x="30" y="42" fill="#5eb2ff">PS&gt; .\\gigalock-replay.exe --match 151765909</text>
    <text x="30" y="66" fill="#8ea4c2">[zstd] 17.64 MB decompressed in memory</text>
    <text x="30" y="88" fill="#6ee0c4">OK: duration=351s players=8 frames=352</text>
    <text x="30" y="110" fill="#6ee0c4">deaths=19 episodes=12 size=253.2KB (0.36s)</text>
    <line x1="30" y1="128" x2="430" y2="128" stroke="rgba(255,255,255,0.08)"/>
    <text x="30" y="150" fill="#ff9d99">00:46 [mistake] Haze → Venator (563, -1558)</text>
    <text x="30" y="172" fill="#d8ff66">00:57 [highlight] Стычка · 4 фрага за 16с</text>
    <text x="30" y="194" fill="#ffd27d">→ demo_gototick 2545</text>
    <text x="30" y="216" fill="#7c92b0">Drop JSON into /deadlock/match/151765909/replay</text>
  </g>
</svg>`;
    case 'gigavoice-copilot':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaVoice Co-Pilot">
  <rect width="460" height="250" rx="16" fill="#061119"/>
  <rect x="16" y="16" width="428" height="78" rx="13" fill="#0a1a26" stroke="rgba(110,224,196,0.48)"/>
  <text x="34" y="42" fill="#6ee0c4" font-family="JetBrains Mono, monospace" font-size="7.4">● VALVE GSI :41935 · ГОЛОС + СИГНАЛ · −15с</text>
  <text x="34" y="76" fill="#f1f6fc" font-family="Unbounded, sans-serif" font-size="24" font-weight="700">13:46</text>
  <g stroke="#c8ff2e" stroke-width="4" stroke-linecap="round">
    <line x1="340" y1="48" x2="340" y2="66"/><line x1="354" y1="36" x2="354" y2="78"/>
    <line x1="368" y1="42" x2="368" y2="72"/><line x1="382" y1="32" x2="382" y2="82"/>
    <line x1="396" y1="46" x2="396" y2="68"/><line x1="410" y1="52" x2="410" y2="62"/>
  </g>
  <g font-family="JetBrains Mono, monospace" font-size="7.5">
    <rect x="16" y="108" width="136" height="58" rx="11" fill="rgba(200,255,46,0.1)" stroke="rgba(200,255,46,0.4)"/>
    <text x="28" y="130" fill="#9fb0c8">WISDOM RUNE</text><text x="28" y="151" fill="#c8ff2e" font-size="11" font-weight="700">через 00:14</text>
    <rect x="162" y="108" width="136" height="58" rx="11" fill="rgba(255,210,87,0.1)" stroke="rgba(255,210,87,0.38)"/>
    <text x="174" y="130" fill="#9fb0c8">СТАК :54</text><text x="174" y="151" fill="#ffd257" font-size="11" font-weight="700">через 00:08</text>
    <rect x="308" y="108" width="136" height="58" rx="11" fill="rgba(110,224,196,0.1)" stroke="rgba(110,224,196,0.38)"/>
    <text x="320" y="130" fill="#9fb0c8">АНТИ-ТИЛЬТ</text><text x="320" y="151" fill="#6ee0c4" font-size="11" font-weight="700">Серия 2W ✓</text>
  </g>
  <rect x="16" y="182" width="428" height="48" rx="11" fill="#08141e" stroke="rgba(255,255,255,0.09)"/>
  <text x="32" y="210" fill="#dbe7fa" font-family="JetBrains Mono, monospace" font-size="7.8">♪ «Через 15 секунд руна мудрости и стак на :54»</text>
</svg>`;
    case 'gigascan':
      return `<svg class="app-art" viewBox="0 0 460 250" role="img" aria-label="Превью GigaScan">
  <rect width="460" height="250" rx="16" fill="#080a16"/>
  <rect x="16" y="16" width="204" height="218" rx="13" fill="#0f1224" stroke="rgba(255,220,94,0.45)"/>
  <text x="30" y="42" fill="#ffdc5e" font-family="JetBrains Mono, monospace" font-size="7.4">✦ WINDOWS OCR · RU + EN</text>
  <rect x="30" y="56" width="176" height="104" rx="10" fill="#151933" stroke="rgba(94,234,212,0.5)" stroke-dasharray="4 3"/>
  <line x1="30" y1="108" x2="206" y2="108" stroke="#5eead4" stroke-width="2.5"/>
  <text x="42" y="82" fill="#f7f4ec" font-family="Unbounded, sans-serif" font-size="10.5" font-weight="600">Цветок +20</text>
  <text x="42" y="100" fill="#ffdc5e" font-family="JetBrains Mono, monospace" font-size="8.2">КШ +10.9% · КУ +22.5%</text>
  <text x="42" y="130" fill="#9fb0c8" font-family="JetBrains Mono, monospace" font-size="7.4">МС +21 · Ночь открытия неба</text>
  <text x="42" y="148" fill="#5eead4" font-family="JetBrains Mono, monospace" font-size="7.2">44.3 CV · добавлен ✓</text>
  <text x="30" y="190" fill="#f7f4ec" font-family="JetBrains Mono, monospace" font-size="8">ESC — мгновенный стоп</text>
  <text x="30" y="210" fill="#7c92b0" font-family="JetBrains Mono, monospace" font-size="7">0 чтения памяти игры</text>
  <rect x="236" y="16" width="208" height="102" rx="13" fill="#0f1426" stroke="rgba(196,139,255,0.42)"/>
  <text x="252" y="42" fill="#c48bff" font-family="JetBrains Mono, monospace" font-size="7.4">⚡ HOYOLAB СИНК · 2 СЕК</text>
  <text x="252" y="74" fill="#f7f4ec" font-family="Unbounded, sans-serif" font-size="18" font-weight="700">68 героев</text>
  <text x="252" y="96" fill="#9fb0c8" font-family="JetBrains Mono, monospace" font-size="7.4">консты · таланты · оружие</text>
  <rect x="236" y="132" width="208" height="102" rx="13" fill="#0e161d" stroke="rgba(94,234,212,0.42)"/>
  <text x="252" y="158" fill="#5eead4" font-family="JetBrains Mono, monospace" font-size="7.4">📦 ЭКСПОРТ GOOD v3 JSON</text>
  <text x="252" y="190" fill="#ffdc5e" font-family="Unbounded, sans-serif" font-size="16" font-weight="700">gigascan.json</text>
  <text x="252" y="212" fill="#9fb0c8" font-family="JetBrains Mono, monospace" font-size="7.4">→ /genshin/builder</text>
</svg>`;
  }
}

const APPS_STYLE = APPS_VISUAL_STYLE;

export const APPS_CLIENT_SCRIPT = APPS_SHOWCASE_SCRIPT;

export const DOTA_REPLAY_CLIENT_SCRIPT = String.raw`(function () {
  var canvas = document.getElementById('drCanvas');
  var drop = document.getElementById('drDrop');
  var fileInput = document.getElementById('drFile');
  var list = document.getElementById('drList');
  var clock = document.getElementById('drClock');
  var scrub = document.getElementById('drScrub');
  var status = document.getElementById('drStatus');
  var callout = document.getElementById('drCallout');
  var coTitle = document.getElementById('drCoTitle');
  var coDetail = document.getElementById('drCoDetail');
  var coAdvice = document.getElementById('drCoAdvice');
  var coCopy = document.getElementById('drCoCopy');
  var btnDir = document.getElementById('drBtnDir');
  var btnPlay = document.getElementById('drBtnPlay');
  var btnPrev = document.getElementById('drBtnPrev');
  var btnNext = document.getElementById('drBtnNext');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var film = null;
  var st = { t: 0, playing: false, director: false, speed: 1, ep: -1, hold: 0, heldId: null, lastTs: 0, pmap: {} };
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function fmt(sec) {
    var s = Math.max(0, Math.round(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function xy(x, y, sz) {
    var r = (film && film.mapRadius > 100) ? film.mapRadius : 8288;
    return [((x + r) / (2 * r)) * sz, ((r - y) / (2 * r)) * sz];
  }
  function showCo(ep) {
    if (!callout) return;
    if (!ep) { callout.hidden = true; return; }
    callout.hidden = false;
    if (coTitle) coTitle.textContent = (ep.timeLabel || '') + ' · ' + (ep.title || '');
    if (coDetail) coDetail.textContent = ep.detail || '';
    if (coAdvice) coAdvice.textContent = ep.advice ? ('Совет: ' + ep.advice) : '';
    if (coCopy) {
      coCopy.textContent = ep.demoCommand || '';
      coCopy.setAttribute('data-cmd', ep.demoCommand || '');
    }
  }
  function jump(idx, dir) {
    if (!film || !film.episodes || !film.episodes.length) return;
    var n = film.episodes.length;
    st.ep = ((idx % n) + n) % n;
    var ep = film.episodes[st.ep];
    st.t = ep.startSec || 0;
    st.hold = 0;
    st.heldId = null;
    st.playing = true;
    st.director = Boolean(dir);
    renderList();
    showCo(ep);
  }
  function renderList() {
    clear(list);
    if (!film || !film.episodes || !film.episodes.length) return;
    film.episodes.forEach(function (ep, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dr-ep' + (i === st.ep ? ' on' : '');
      var top = document.createElement('b');
      top.textContent = (ep.timeLabel || fmt(ep.pauseSec || 0)) + ' · ' + (ep.title || 'Момент');
      var sub = document.createElement('span');
      sub.textContent = ep.detail || '';
      b.appendChild(top);
      b.appendChild(sub);
      b.addEventListener('click', function () { jump(i, true); });
      list.appendChild(b);
    });
  }
  function sample(t) {
    var fr = film && film.frames;
    if (!Array.isArray(fr) || !fr.length) return null;
    if (t <= fr[0].t) return fr[0].p;
    if (t >= fr[fr.length - 1].t) return fr[fr.length - 1].p;
    var lo = 0, hi = fr.length - 1;
    while (lo + 1 < hi) {
      var m = (lo + hi) >> 1;
      if (fr[m].t <= t) lo = m; else hi = m;
    }
    var a = fr[lo], b = fr[hi], span = Math.max(0.001, b.t - a.t), k = (t - a.t) / span;
    var mb = {};
    b.p.forEach(function (z) { mb[z.s] = z; });
    return a.p.map(function (p0) {
      var p1 = mb[p0.s];
      if (!p1 || Math.abs(p1.x - p0.x) > 2500 || Math.abs(p1.y - p0.y) > 2500) return p1 || p0;
      return { s: p0.s, x: p0.x + (p1.x - p0.x) * k, y: p0.y + (p1.y - p0.y) * k, hp: p1.hp, mhp: p1.mhp || 1, a: p1.a };
    });
  }
  function draw() {
    var dpr = window.devicePixelRatio || 1;
    var sz = Math.max(260, Math.min(canvas.clientWidth || 560, canvas.clientHeight || 560));
    if (canvas.width !== Math.round(sz * dpr) || canvas.height !== Math.round(sz * dpr)) {
      canvas.width = Math.round(sz * dpr);
      canvas.height = Math.round(sz * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (var g = 1; g < 8; g++) {
      var p = (sz * g) / 8;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, sz); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(sz, p); ctx.stroke();
    }
    // Stylized Dota 2 diagonal river & lane silhouettes
    ctx.strokeStyle = 'rgba(94,178,255,0.16)';
    ctx.lineWidth = sz * 0.055;
    ctx.beginPath(); ctx.moveTo(sz * 0.14, sz * 0.14); ctx.lineTo(sz * 0.86, sz * 0.86); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = sz * 0.025;
    ctx.strokeRect(sz * 0.09, sz * 0.09, sz * 0.82, sz * 0.82);
    ctx.beginPath(); ctx.moveTo(sz * 0.09, sz * 0.91); ctx.lineTo(sz * 0.91, sz * 0.09); ctx.stroke();
    ctx.fillStyle = 'rgba(110,224,168,0.18)';
    ctx.fillRect(sz * 0.05, sz * 0.83, sz * 0.12, sz * 0.12);
    ctx.fillStyle = 'rgba(255,107,74,0.18)';
    ctx.fillRect(sz * 0.83, sz * 0.05, sz * 0.12, sz * 0.12);

    if (!film) {
      ctx.fillStyle = '#9aa8bf';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Перетащи JSON от gigadota-replay.exe', sz / 2, sz / 2);
      return;
    }
    var toks = sample(st.t);
    if (toks) {
      toks.forEach(function (tk) {
        var pl = st.pmap[tk.s] || { heroName: 'H' + tk.s, side: 'amber' };
        var pt = xy(tk.x, tk.y, sz);
        var col = pl.side === 'amber' ? '#6ee0a8' : '#ff6b4a';
        ctx.save();
        ctx.globalAlpha = tk.a ? 1 : 0.3;
        ctx.fillStyle = '#070b12';
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        var pct = Math.max(0, Math.min(1, tk.hp / Math.max(1, tk.mhp)));
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
        ctx.fillStyle = '#eef3fb';
        ctx.font = '700 7.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((pl.heroName || 'H').slice(0, 3).toUpperCase(), pt[0], pt[1]);
        ctx.restore();
      });
    }
    var ep = st.ep >= 0 && film.episodes ? film.episodes[st.ep] : null;
    if (ep && ep.pos && Math.abs(st.t - ep.pauseSec) <= 2.5) {
      var sp = xy(ep.pos.x, ep.pos.y, sz);
      ctx.strokeStyle = ep.kind === 'mistake' ? '#ef6c66' : '#f5a623';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(sp[0], sp[1], 24, 0, Math.PI * 2); ctx.stroke();
    }
    if (clock) clock.textContent = fmt(st.t) + ' / ' + fmt(film.durationSec || 0) + ' · ' + st.speed + '×';
    if (scrub) scrub.value = String(st.t);
  }
  function tick(ts) {
    var dt = st.lastTs ? Math.min(0.1, (ts - st.lastTs) / 1000) : 0;
    st.lastTs = ts;
    if (film && st.playing) {
      if (st.director && st.ep >= 0 && film.episodes[st.ep]) {
        var ep = film.episodes[st.ep];
        if (st.hold > 0) st.hold = Math.max(0, st.hold - dt);
        else {
          st.t += dt * st.speed;
          if (st.heldId !== ep.id && st.t >= ep.pauseSec) { st.t = ep.pauseSec; st.hold = 2.6; st.heldId = ep.id; }
          else if (st.t >= ep.endSec) {
            if (st.ep + 1 < film.episodes.length) jump(st.ep + 1, true);
            else { st.director = false; st.playing = false; }
          }
        }
      } else {
        st.t = Math.min(film.durationSec || 60, st.t + dt * st.speed);
        if (st.t >= (film.durationSec || 60)) st.playing = false;
      }
    }
    draw();
    requestAnimationFrame(tick);
  }
  function loadFile(f) {
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var parsed = JSON.parse(String(r.result || ''));
        if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.players)) throw new Error('bad');
        film = parsed;
        st.pmap = {};
        film.players.forEach(function (p) { st.pmap[p.slot] = p; });
        if (scrub) scrub.max = String(Math.max(1, film.durationSec || 60));
        if (status) status.textContent = 'Загружено: ' + f.name + ' · кадров: ' + (film.frames ? film.frames.length : 0) + ' · клипов: ' + (film.episodes ? film.episodes.length : 0);
        renderList();
        if (film.episodes && film.episodes.length) jump(0, true);
        else { st.t = 0; st.playing = true; st.director = false; }
      } catch (_) {
        if (status) status.textContent = 'Ошибка: нужен JSON от gigadota-replay.exe (schemaVersion: 1).';
      }
    };
    r.readAsText(f);
  }
  if (drop && fileInput) {
    drop.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () { if (fileInput.files && fileInput.files[0]) loadFile(fileInput.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); });
  }
  if (btnDir) btnDir.addEventListener('click', function () { jump(st.ep >= 0 ? st.ep : 0, true); });
  if (btnPlay) btnPlay.addEventListener('click', function () { st.director = false; st.playing = !st.playing; });
  if (btnPrev) btnPrev.addEventListener('click', function () { jump(st.ep - 1, true); });
  if (btnNext) btnNext.addEventListener('click', function () { jump(st.ep + 1, true); });
  if (scrub) scrub.addEventListener('input', function () { st.director = false; st.t = parseFloat(scrub.value || '0'); });
  document.querySelectorAll('[data-dspeed]').forEach(function (b) {
    b.addEventListener('click', function () { st.speed = parseFloat(b.getAttribute('data-dspeed') || '1'); });
  });
  if (coCopy) {
    coCopy.addEventListener('click', function () {
      var cmd = coCopy.getAttribute('data-cmd') || '';
      if (cmd && navigator.clipboard) navigator.clipboard.writeText(cmd).catch(function () {});
    });
  }
  requestAnimationFrame(tick);
})();`;

export function renderDotaReplayPage(): string {
  const inv = scanModelInventory();
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Dota 2 · 2D Режиссёрский плеер — GigaSuite</title>
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>
${APPS_STYLE}
.dr-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(290px, 0.8fr); gap: 1rem; margin-top: 1.2rem; align-items: start; }
@media (max-width: 920px) { .dr-grid { grid-template-columns: 1fr; } }
.dr-box { border-radius: 18px; border: 1px solid var(--line-hi); background: var(--card); overflow: hidden; }
.dr-stage { position: relative; aspect-ratio: 1/1; max-height: 600px; width: 100%; }
.dr-stage canvas { width: 100%; height: 100%; display: block; }
.dr-clock { position: absolute; left: 12px; top: 12px; padding: 0.25rem 0.62rem; border-radius: 999px; background: rgba(4,7,14,0.86); border: 1px solid var(--line-hi); font-family: var(--mono); font-size: 0.68rem; }
.dr-co { position: absolute; left: 12px; right: 12px; bottom: 12px; padding: 0.72rem 0.88rem; border-radius: 12px; background: rgba(6,10,20,0.94); border: 1px solid rgba(245,166,35,0.7); }
.dr-co-top { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.dr-ctrl { padding: 0.8rem 0.95rem; border-top: 1px solid var(--line); display: grid; gap: 0.55rem; }
.dr-ctrl input[type=range] { width: 100%; accent-color: #f5a623; }
.dr-bar { display: flex; gap: 0.35rem; flex-wrap: wrap; justify-content: space-between; }
.dr-drop { padding: 1rem; margin: 0.85rem; border: 1.5px dashed rgba(245,166,35,0.5); border-radius: 13px; text-align: center; cursor: pointer; background: rgba(245,166,35,0.05); }
.dr-list { display: grid; gap: 0.35rem; padding: 0 0.85rem 0.85rem; max-height: 410px; overflow-y: auto; }
.dr-ep { text-align: left; padding: 0.54rem 0.68rem; border-radius: 10px; border: 1px solid var(--line); background: rgba(255,255,255,0.03); color: var(--ink); cursor: pointer; }
.dr-ep.on { border-color: #f5a623; background: rgba(245,166,35,0.12); }
.dr-ep b { display: block; font-size: 0.74rem; }
.dr-ep span { display: block; font-size: 0.67rem; color: var(--muted); margin-top: 2px; }
</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<div class="aura" aria-hidden="true"></div>
<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/apps">← Все программы</a>
    <a class="chip active" href="/dota/replay">▶ 2D Плеер Dota 2</a>
    <a class="chip" href="/world/dota2">Планета Dota 2</a>
    <a class="chip" href="/worlds">Система</a>
  </div>
  <div class="nav-row">
    <a class="chip" href="/downloads/gigadota-replay.exe" download>⬇ gigadota-replay.exe</a>
  </div>
</header>
<main class="wrap">
  <span class="eyebrow">✦ Source 2 · Dota 2 · Локально в браузере</span>
  <h1 style="font-family:var(--display);margin:0.7rem 0 0;font-size:clamp(1.3rem,2.6vw,2rem)">2D Режиссёрский разбор Dota 2</h1>
  <p style="color:var(--muted);font-size:0.86rem;margin:0.35rem 0 0">Перетащи JSON-файл от <code>gigadota-replay.exe</code> — плеер покажет траектории Radiant / Dire, ненажатый BKB/Wand/ультимейт и <code>demo_gototick</code>.</p>
  <div class="dr-grid">
    <section class="dr-box">
      <div class="dr-stage">
        <canvas id="drCanvas"></canvas>
        <span id="drClock" class="dr-clock">00:00 / 00:00</span>
        <div id="drCallout" class="dr-co" hidden>
          <div class="dr-co-top"><b id="drCoTitle" style="font-family:var(--display);font-size:0.8rem"></b><button id="drCoCopy" type="button" class="copy-btn">demo_gototick</button></div>
          <div id="drCoDetail" style="font-size:0.76rem;color:#d6e2f3;margin-top:4px"></div>
          <div id="drCoAdvice" style="font-family:var(--mono);font-size:0.6rem;color:#ffd27d;margin-top:4px"></div>
        </div>
      </div>
      <div class="dr-ctrl">
        <input id="drScrub" type="range" min="0" max="60" step="0.2" value="0">
        <div class="dr-bar">
          <div style="display:flex;gap:0.3rem">
            <button id="drBtnDir" type="button" class="copy-btn">▶ Авто-разбор</button>
            <button id="drBtnPlay" type="button" class="copy-btn">Пауза</button>
            <button id="drBtnPrev" type="button" class="copy-btn">⏮</button>
            <button id="drBtnNext" type="button" class="copy-btn">⏭</button>
          </div>
          <div style="display:flex;gap:0.3rem">
            <button type="button" class="copy-btn" data-dspeed="0.5">0.5×</button>
            <button type="button" class="copy-btn" data-dspeed="1">1×</button>
            <button type="button" class="copy-btn" data-dspeed="2">2×</button>
            <button type="button" class="copy-btn" data-dspeed="4">4×</button>
          </div>
        </div>
      </div>
    </section>
    <aside class="dr-box">
      <div id="drDrop" class="dr-drop" role="button" tabindex="0">
        <strong style="display:block;font-size:0.82rem">Перетащи dota.json сюда</strong>
        <small id="drStatus" style="font-family:var(--mono);font-size:0.57rem;color:var(--muted)">или кликни, чтобы выбрать файл · Radiant (зелёные) / Dire (красные)</small>
      </div>
      <input id="drFile" type="file" accept="application/json,.json" hidden>
      <div id="drList" class="dr-list"></div>
    </aside>
  </div>
  <footer class="foot"><span>gigadota-replay.exe --match &lt;ID&gt; -o dota.json --html report.html</span><span>${escape(SERVER_CREDIT)}</span></footer>
</main>
<script>${DOTA_REPLAY_CLIENT_SCRIPT}</script>
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

const LIVE_DEMO_HINTS: Partial<Record<DownloadableAppId, string>> = {
  'gigalock-studio': 'Нажимай Плей, Стоп-кадр и скорость 1×–4×',
  'gigaaim-warmup': 'Кликай по мишеням прямо в окне',
  'gigasound-deck': 'Нажимай на пады — звук синтезируется в браузере',
  'gigaval-clip': 'Переключай пресеты прицела и фон',
  'gigadota-draft': 'Запусти таймер Рошана и выбери врага',
  'gigawish-sync': 'Подвигай счётчик пити или нажми ×10',
  'gigaping-radar': 'Переключай дата-центры',
  'gigascrim-agent': 'Меняй счёт и включай техпаузу',
};

function renderTopbar(readyCount: number, draftUrl?: string | null): string {
  return `<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/worlds">← Миры</a>
    <a class="chip active" href="/apps">Софт (${readyCount})</a>
    <a class="chip" href="/deadlock/player">Deadlock</a>
    <a class="chip" href="/wrapped">Wrapped</a>
    <a class="chip" href="/strat">Тактики</a>
    <a class="chip" href="/vod">VOD</a>
    <a class="chip" href="/genshin/player">Genshin</a>
  </div>
  <div class="nav-row">
    ${draftUrl ? `<a class="chip" href="${escape(draftUrl)}">Драфт ↗</a>` : ''}
  </div>
</header>`;
}

function renderRazryvAppsBanner(): string {
  const win = resolveRazryvArtifact(RAZRYV_ARTIFACTS[0]!);
  const android = resolveRazryvArtifact(RAZRYV_ARTIFACTS[1]!);
  const curio = resolveCurioArtifact();
  const rkLauncher = resolveRusKingdomsArtifact(RUSKINGDOMS_ARTIFACTS[0]!);
  const rkJar = resolveRusKingdomsArtifact(RUSKINGDOMS_ARTIFACTS[1]!);
  return `<section aria-label="Королевства Руси v${escape(RUSKINGDOMS_VERSION)}" style="margin:0 0 1rem;padding:18px 20px;border-radius:12px;background:linear-gradient(135deg,rgba(200,16,46,.16),#1A1E26 52%,rgba(14,165,233,.14));border:1px solid rgba(245,158,11,.38);display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
  <div style="min-width:220px;flex:1 1 320px">
    <h2 style="margin:0 0 4px;font-size:18px;font-weight:700;color:#F3F4F6;letter-spacing:-0.02em">Королевства Руси v${escape(RUSKINGDOMS_VERSION)} AAA + NFS · Автономный лаунчер</h2>
    <p style="margin:0;font-size:13.5px;line-height:1.45;color:#CBD5E1">Не нужен Minecraft и сторонние лаунчеры: скачай 1 файл и играй! 5 столиц и 25 городов с 7-полосными трассами, 34 тачки NFS Underground/Most Wanted + тюнинг-гараж, HOI4, Mount &amp; Blade и космос.</p>
  </div>
  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
    <a href="/downloads/RusKingdoms-Launcher.exe" download="RusKingdoms-Launcher.exe" style="display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:8px;background:#F59E0B;color:#090D16;font-size:13px;font-weight:700;text-decoration:none">▶ Лаунчер игры (${escape(rkLauncher.sizeLabel)})</a>
    <a href="/downloads/ruskingdoms-1.0.0.jar" download="ruskingdoms-1.0.0.jar" style="display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:8px;background:#111317;color:#F3F4F6;font-size:13px;font-weight:600;text-decoration:none;border:1px solid #29303D">Мод .jar (${escape(rkJar.sizeLabel)})</a>
    <a href="/ruskingdoms" style="display:inline-flex;align-items:center;height:38px;padding:0 13px;border-radius:8px;background:#111317;color:#FCD34D;font-size:13px;font-weight:600;text-decoration:none;border:1px solid #29303D">Открыть портал</a>
  </div>
</section>
<section aria-label="Razryv v${escape(RAZRYV_VERSION)}" style="margin:0 0 1rem;padding:18px 20px;border-radius:12px;background:#1A1E26;border:1px solid #29303D;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
  <div style="min-width:220px;flex:1 1 320px">
    <h2 style="margin:0 0 4px;font-size:18px;font-weight:700;color:#F3F4F6;letter-spacing:-0.02em">Razryv v${escape(RAZRYV_VERSION)}</h2>
    <p style="margin:0;font-size:13.5px;line-height:1.45;color:#9CA3AF">Локальная сетевая диагностика и оптимизация TCP/TLS-соединений — для Windows и Android.</p>
  </div>
  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
    <a href="/downloads/razryv.exe" download="razryv.exe" style="display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:8px;background:#3B82F6;color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none">Windows (${escape(win.sizeLabel)})</a>
    <a href="/downloads/razryv-android.apk" download="razryv-android.apk" style="display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:8px;background:#111317;color:#F3F4F6;font-size:13px;font-weight:600;text-decoration:none;border:1px solid #29303D">Android (${escape(android.sizeLabel)})</a>
    <a href="/razryv" style="display:inline-flex;align-items:center;height:38px;padding:0 13px;border-radius:8px;background:#111317;color:#93C5FD;font-size:13px;font-weight:600;text-decoration:none;border:1px solid #29303D">Подробнее</a>
  </div>
</section>
<section aria-label="Curio Lens v${escape(CURIO_VERSION)}" style="margin:0 0 1.4rem;padding:18px 20px;border-radius:12px;background:#1A1E26;border:1px solid #29303D;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
  <div style="min-width:220px;flex:1 1 320px">
    <h2 style="margin:0 0 4px;font-size:18px;font-weight:700;color:#F3F4F6;letter-spacing:-0.02em">Curio Lens v${escape(CURIO_VERSION)} · Deadlock</h2>
    <p style="margin:0;font-size:13.5px;line-height:1.45;color:#9CA3AF">Big Data советник закупа: скаут лобби 6v6 с контр-слотами, 3-шаговый план, быстрый Ctrl+K, аудит, личная мета, калибратор CV и оверлей.</p>
  </div>
  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
    <a href="/downloads/curio-lens.exe" download="curio-lens.exe" style="display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:8px;background:#3B82F6;color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none">Windows (${escape(curio.sizeLabel)})</a>
    <a href="/curio" style="display:inline-flex;align-items:center;height:38px;padding:0 13px;border-radius:8px;background:#111317;color:#93C5FD;font-size:13px;font-weight:600;text-decoration:none;border:1px solid #29303D">Подробнее</a>
  </div>
</section>`;
}

export function renderAppsDownloadPage(options: {
  apps: readonly ResolvedAppBinary[];
  draftUrl?: string | null;
  publicBaseUrl?: string | null;
}): string {
  const inv = scanModelInventory();
  const primary =
    options.apps.find((a) => a.spec.id === 'gigahub-launcher' && a.available) ??
    options.apps.find((a) => a.available) ??
    options.apps[0]!;
  const readyCount = options.apps.filter((a) => a.available).length;
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');
  const ogDesc = 'GigaSuite — 14 нативных программ на Rust для Deadlock, Dota 2, CS2, Valorant, Genshin и OBS.';

  const cardsHtml = options.apps
    .map((entry) => {
      const s = entry.spec;
      const ptsHtml = s.features
        .slice(0, 3)
        .map((f) => `<li>${escape(f.title)}</li>`)
        .join('');
      const icoHtml = entry.iconUrl
        ? `<img class="mcard-ico" src="${escape(entry.iconUrl)}" alt="${escape(s.name)}" width="54" height="54" loading="lazy">`
        : '';
      return `<a class="mcard" href="/apps/${s.id}" style="--ac:${s.accent}" data-app-card data-disc="${s.discipline}">
  <div class="mcard-top">
    ${icoHtml}
    <span class="mcard-tag">${escape(s.disciplineLabel)}</span>
  </div>
  <h2>${escape(s.name)}</h2>
  <ul class="mcard-pts">${ptsHtml}</ul>
  <div class="mcard-foot">
    <span>${escape(entry.sizeLabel)}</span>
    <span class="mcard-go">Открыть →</span>
  </div>
</a>`;
    })
    .join('');

  const soonHtml = ROADMAP_APPS.map((r) => `<span class="soon-pill">${escape(r.name)}</span>`).join('');
  const primaryAttrs =
    primary.available && primary.downloadUrl
      ? `href="${escape(primary.downloadUrl)}"${primary.isExternal ? ' target="_blank" rel="noopener noreferrer"' : ' download'}`
      : 'href="/apps" aria-disabled="true"';

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>GigaSuite — Софт</title>
<meta name="description" content="${escape(ogDesc)}">
<meta property="og:title" content="GigaSuite — Нативный софт на Rust">
<meta property="og:description" content="${escape(ogDesc)}">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/apps`)}">` : ''}
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${APPS_VISUAL_STYLE}</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<div class="aura" aria-hidden="true"></div>
${renderTopbar(readyCount, options.draftUrl)}
<main class="wrap">
  <section class="min-hero">
    <div>
      <h1>GigaSuite</h1>
      <p>${options.apps.length} нативных утилит на Rust · Windows x64 · без Overwolf</p>
    </div>
    <a class="btn-pri${primary.available ? '' : ' disabled'}" ${primaryAttrs}>⬇ Скачать ${escape(primary.spec.name)}</a>
  </section>

  ${renderRazryvAppsBanner()}

  <div class="filters" role="tablist" aria-label="Фильтр по игре">
    <button type="button" class="flt-btn on" data-app-flt="all">Все</button>
    <button type="button" class="flt-btn" data-app-flt="deadlock">Deadlock</button>
    <button type="button" class="flt-btn" data-app-flt="dota2">Dota 2</button>
    <button type="button" class="flt-btn" data-app-flt="cs2">CS2</button>
    <button type="button" class="flt-btn" data-app-flt="valorant">Valorant</button>
    <button type="button" class="flt-btn" data-app-flt="genshin">Genshin</button>
    <button type="button" class="flt-btn" data-app-flt="network">Сеть</button>
    <button type="button" class="flt-btn" data-app-flt="tools">Утилиты</button>
    <button type="button" class="flt-btn" data-app-flt="multi">Hub / OBS</button>
  </div>

  <section class="mgrid">${cardsHtml}</section>

  <div class="soon-bar">
    <span class="soon-lbl">Скоро</span>
    ${soonHtml}
  </div>

  <footer class="foot">
    <span style="display:flex;gap:1rem;flex-wrap:wrap">
      <a href="/dota/replay" style="color:inherit;text-decoration:none">2D Dota</a>
      <a href="/cs2/replay" style="color:inherit;text-decoration:none">2D CS2</a>
      <a href="/strat" style="color:inherit;text-decoration:none">GigaStrat</a>
      <a href="/vod" style="color:inherit;text-decoration:none">GigaVOD</a>
      <a href="/wrapped" style="color:inherit;text-decoration:none">Wrapped</a>
      <a href="/api/apps" style="color:inherit;text-decoration:none">API</a>
    </span>
    <span>${escape(SERVER_CREDIT)}</span>
  </footer>
</main>
<script>${APPS_SHOWCASE_SCRIPT}</script>
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

export function renderAppDetailPage(options: {
  app: ResolvedAppBinary;
  prev: ResolvedAppBinary;
  next: ResolvedAppBinary;
  readyCount: number;
  draftUrl?: string | null;
  publicBaseUrl?: string | null;
}): string {
  const inv = scanModelInventory();
  const entry = options.app;
  const s = entry.spec;
  const demoHint = LIVE_DEMO_HINTS[s.id];
  const hasDemo = Boolean(demoHint);
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');
  const dlAttrs =
    entry.available && entry.downloadUrl
      ? `href="${escape(entry.downloadUrl)}"${entry.isExternal ? ' target="_blank" rel="noopener noreferrer"' : ' download'}`
      : 'href="/apps" aria-disabled="true"';
  const icoHtml = entry.iconUrl
    ? `<img class="p-ico" src="${escape(entry.iconUrl)}" alt="${escape(s.name)}" width="76" height="76">`
    : '';
  const metricsHtml = s.metrics
    .map((m) => `<div class="pm-box"><b>${escape(m.value)}</b><span>${escape(m.label)}</span></div>`)
    .join('');
  const featsHtml = s.features
    .map((f) => `<div class="pf-box"><b>${escape(f.title)}</b><span>${escape(f.detail)}</span></div>`)
    .join('');
  const stepsHtml = s.installSteps.map((step) => `<li>${escape(step)}</li>`).join('');
  const reqsHtml = s.requirements.map((req) => `<li>${escape(req)}</li>`).join('');
  const shaHtml = entry.sha256
    ? `<div class="sha-row"><span>SHA-256: ${escape(entry.sha256)}</span><button type="button" class="copy-btn" data-copy-text="${escape(entry.sha256)}">Копировать</button></div>`
    : '';
  const showWebLink = Boolean(s.webHref) && s.webHref !== '/worlds' && s.webHref !== `/apps/${s.id}`;
  const prevIco = options.prev.iconUrl ? `<img src="${escape(options.prev.iconUrl)}" alt="">` : '';
  const nextIco = options.next.iconUrl ? `<img src="${escape(options.next.iconUrl)}" alt="">` : '';

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(s.name)} — GigaSuite</title>
<meta name="description" content="${escape(s.tagline)}">
<meta property="og:title" content="${escape(s.name)} v${escape(s.version)} — GigaSuite">
<meta property="og:description" content="${escape(s.tagline)}">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/apps/${s.id}`)}">` : ''}
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${APPS_VISUAL_STYLE}</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<div class="aura" aria-hidden="true"></div>
${renderTopbar(options.readyCount, options.draftUrl)}
<main class="wrap" style="--st-ac:${s.accent}">
  <a class="back-link" href="/apps">← Все программы</a>

  <section class="p-hero">
    <div class="p-ident">
      ${icoHtml}
      <div>
        <h1>${escape(s.name)}</h1>
        <p>${escape(s.tagline)}</p>
        <div class="p-meta">${escape(s.disciplineLabel)} · v${escape(s.version)} · ${escape(s.formatLabel)} · ${escape(entry.sizeLabel)}</div>
      </div>
    </div>
    <div class="p-cta">
      <a class="btn-pri${entry.available ? '' : ' disabled'}" style="--btn-ac:${s.accent}" ${dlAttrs}>${entry.available ? `⬇ Скачать ${escape(s.fileName)}` : 'Скоро'}</a>
      ${showWebLink ? `<a class="btn-sec" href="${escape(s.webHref)}">${escape(s.webLabel)}</a>` : ''}
    </div>
  </section>

  <section class="stage-shell">
    <div class="stage-win" id="stageWin">
      <div class="stage-chrome">
        <span class="win-dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></span>
        <span class="stage-hint">${escape(demoHint ?? `${s.name} · ${s.platform}`)}</span>
        <span class="stage-live-badge">${hasDemo ? '● Интерактив' : 'Превью'}</span>
      </div>
      <div class="stage-view">
        ${hasDemo ? `<div id="singleDemoHost" data-demo-id="${s.id}"></div>` : renderAppArtwork(s.id)}
      </div>
    </div>
  </section>

  <section class="p-metrics">${metricsHtml}</section>

  <section class="p-feats">${featsHtml}</section>

  <div class="p-cmd">
    <span style="color:var(--faint);flex-shrink:0">${escape(s.quickCmdLabel)}:</span>
    <code>${escape(s.quickCmd)}</code>
    <button type="button" class="copy-btn" data-copy-text="${escape(s.quickCmd)}">Копировать</button>
  </div>

  <details class="p-details">
    <summary>Установка, требования и SHA-256</summary>
    <p style="margin:0.65rem 0 0">${escape(s.summary)}</p>
    <ol>${stepsHtml}</ol>
    <ul>${reqsHtml}</ul>
    ${shaHtml}
  </details>

  <nav class="p-pager" aria-label="Соседние программы">
    <a class="pager-link" href="/apps/${options.prev.spec.id}">← ${prevIco}<span>${escape(options.prev.spec.name)}</span></a>
    <a class="pager-link" href="/apps/${options.next.spec.id}"><span>${escape(options.next.spec.name)}</span>${nextIco} →</a>
  </nav>

  <footer class="foot">
    <span>GigaSuite · ${escape(s.platform)} · 0 DLL-инъекций</span>
    <span>${escape(SERVER_CREDIT)}</span>
  </footer>
</main>
<script>${APPS_SHOWCASE_SCRIPT}</script>
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

const AIM_SCENARIOS = new Set(['gridshot', 'microflick', 'tracking', 'counterstrafe', 'pasu', 'switching', 'reaction']);

export interface AimLeaderboardEntry {
  playerName: string;
  scenario: string;
  score: number;
  accuracyPct: number;
  avgTtkMs: number;
  cm360: number;
  submittedAt: string;
}

export const CS2_REPLAY_CLIENT_SCRIPT = String.raw`(function () {
  var canvas = document.getElementById('csCanvas');
  var drop = document.getElementById('csDrop');
  var fileInput = document.getElementById('csFile');
  var list = document.getElementById('csList');
  var tbody = document.getElementById('csScoreBody');
  var clock = document.getElementById('csClock');
  var mapTag = document.getElementById('csMapTag');
  var scrub = document.getElementById('csScrub');
  var status = document.getElementById('csStatus');
  var chkHeat = document.getElementById('csHeat');
  var chkUtil = document.getElementById('csUtil');
  var co = document.getElementById('csCo');
  var coT = document.getElementById('csCoT');
  var coD = document.getElementById('csCoD');
  var coC = document.getElementById('csCoC');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var film = null;
  var st = { t: 0, playing: false, director: false, speed: 1, ep: -1, hold: 0, heldId: null, lastTs: 0, pmap: {} };
  function clr(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function fmt(sec) {
    var s = Math.max(0, Math.round(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function toPx(x, y, sz) {
    if (film && film.radarConfig && film.radarConfig.scale > 0) {
      var rc = film.radarConfig;
      var u = (x - rc.posX) / (rc.scale * 1024);
      var v = (rc.posY - y) / (rc.scale * 1024);
      return [u * sz, v * sz];
    }
    var b = (film && film.mapBounds) || { minX: -2400, maxX: 2400, minY: -2400, maxY: 2400 };
    var w = Math.max(200, b.maxX - b.minX);
    var h = Math.max(200, b.maxY - b.minY);
    var span = Math.max(w, h);
    return [((x - b.minX) / span) * sz * 0.9 + sz * 0.05, ((b.maxY - y) / span) * sz * 0.9 + sz * 0.05];
  }
  function showCo(ep) {
    if (!co) return;
    if (!ep) { co.hidden = true; return; }
    co.hidden = false;
    if (coT) coT.textContent = (ep.timeLabel || '') + ' · ' + (ep.title || '');
    if (coD) coD.textContent = (ep.detail || '') + (ep.advice ? ' — ' + ep.advice : '');
    if (coC) { coC.textContent = ep.demoCommand || ''; coC.setAttribute('data-cmd', ep.demoCommand || ''); }
  }
  function jump(idx, dir) {
    if (!film || !film.episodes || !film.episodes.length) return;
    var n = film.episodes.length;
    st.ep = ((idx % n) + n) % n;
    var ep = film.episodes[st.ep];
    st.t = ep.startSec || 0;
    st.hold = 0; st.heldId = null; st.playing = true; st.director = Boolean(dir);
    renderList(); showCo(ep);
  }
  function renderList() {
    clr(list);
    if (!film || !film.episodes) return;
    film.episodes.forEach(function (ep, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dr-ep' + (i === st.ep ? ' on' : '');
      var t = document.createElement('b');
      t.textContent = (ep.timeLabel || fmt(ep.pauseSec || 0)) + ' · ' + (ep.title || '');
      var d = document.createElement('span');
      d.textContent = ep.detail || '';
      b.appendChild(t); b.appendChild(d);
      b.addEventListener('click', function () { jump(i, true); });
      list.appendChild(b);
    });
  }
  function renderBoard() {
    clr(tbody);
    if (!film || !film.players) return;
    var rows = film.players.slice().sort(function (a, b) { return (b.gigaRating || b.kills || 0) - (a.gigaRating || a.kills || 0); });
    rows.forEach(function (p) {
      var tr = document.createElement('tr');
      var cells = [
        p.name || 'Player',
        (p.kills || 0) + ' / ' + (p.deaths || 0),
        (p.adr != null ? Number(p.adr).toFixed(1) : '—'),
        (p.hsPct != null ? Math.round(p.hsPct) + '%' : '—'),
        (p.kastPct != null ? Math.round(p.kastPct) + '%' : '—'),
        (p.openingKills || 0) + ':' + (p.openingDeaths || 0),
        String(p.tradeKills || 0),
        String(p.utilDamage || 0),
        (p.enemiesFlashed || 0) + ' / ' + (p.teamFlashes || 0),
        (p.clutchesWon || 0) + '/' + (p.clutchAttempts || 0),
        (p.avgTtdMs != null ? p.avgTtdMs + ' мс' : '—'),
        (p.gigaRating != null ? Number(p.gigaRating).toFixed(2) : '—')
      ];
      cells.forEach(function (txt) {
        var td = document.createElement('td');
        td.textContent = txt;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }
  function draw() {
    var dpr = window.devicePixelRatio || 1;
    var sz = Math.max(260, Math.min(canvas.clientWidth || 560, canvas.clientHeight || 560));
    if (canvas.width !== Math.round(sz * dpr) || canvas.height !== Math.round(sz * dpr)) {
      canvas.width = Math.round(sz * dpr); canvas.height = Math.round(sz * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0d0b07';
    ctx.fillRect(0, 0, sz, sz);
    ctx.strokeStyle = 'rgba(247,185,62,0.08)';
    for (var g = 1; g < 8; g++) {
      var p = (sz * g) / 8;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, sz); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(sz, p); ctx.stroke();
    }
    if (!film) {
      ctx.fillStyle = '#a89a82';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Перетащи cs2.json от gigacs2-replay.exe', sz / 2, sz / 2);
      return;
    }
    if (chkHeat && chkHeat.checked && Array.isArray(film.deaths)) {
      film.deaths.forEach(function (d) {
        if (d.dx == null || d.dy == null) return;
        var pt = toPx(d.dx, d.dy, sz);
        var gr = ctx.createRadialGradient(pt[0], pt[1], 2, pt[0], pt[1], 20);
        gr.addColorStop(0, d.victimTeam === 'CT' ? 'rgba(94,178,255,0.34)' : 'rgba(247,185,62,0.34)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 20, 0, Math.PI * 2); ctx.fill();
      });
    }
    if (chkUtil && chkUtil.checked && Array.isArray(film.utilities)) {
      film.utilities.forEach(function (u) {
        if (Math.abs((u.sec || 0) - st.t) > 18) return;
        var pt = toPx(u.x, u.y, sz);
        ctx.save();
        ctx.fillStyle = u.kind === 'smoke' ? 'rgba(200,214,230,0.28)' : u.kind === 'molotov' ? 'rgba(255,107,53,0.34)' : u.kind === 'he' ? 'rgba(239,108,102,0.32)' : 'rgba(255,250,180,0.4)';
        var rad = u.kind === 'smoke' ? 16 : u.kind === 'molotov' ? 13 : 8;
        ctx.beginPath(); ctx.arc(pt[0], pt[1], rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
    }
    var fr = film.frames || [];
    if (fr.length) {
      var lo = 0;
      for (var i = 0; i < fr.length; i++) { if (fr[i].t <= st.t) lo = i; else break; }
      (fr[lo].p || []).forEach(function (tk) {
        var pl = st.pmap[tk.s] || {};
        var pt = toPx(tk.x, tk.y, sz);
        ctx.save();
        ctx.globalAlpha = tk.a ? 1 : 0.28;
        ctx.fillStyle = '#090806';
        ctx.beginPath(); ctx.arc(pt[0], pt[1], 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = pl.team === 'CT' ? '#5eb2ff' : '#f7b93e';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#eef3fb';
        ctx.font = '700 7px "JetBrains Mono", monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((pl.name || 'P').slice(0, 2).toUpperCase(), pt[0], pt[1]);
        ctx.restore();
      });
    }
    if (clock) clock.textContent = fmt(st.t) + ' / ' + fmt(film.durationSec || 0) + ' · ' + st.speed + '×';
    if (scrub) scrub.value = String(st.t);
  }
  function tick(ts) {
    var dt = st.lastTs ? Math.min(0.1, (ts - st.lastTs) / 1000) : 0;
    st.lastTs = ts;
    if (film && st.playing) {
      if (st.director && st.ep >= 0 && film.episodes[st.ep]) {
        var ep = film.episodes[st.ep];
        if (st.hold > 0) st.hold = Math.max(0, st.hold - dt);
        else {
          st.t += dt * st.speed;
          if (st.heldId !== ep.id && st.t >= ep.pauseSec) { st.t = ep.pauseSec; st.hold = 2.6; st.heldId = ep.id; }
          else if (st.t >= ep.endSec) {
            if (st.ep + 1 < film.episodes.length) jump(st.ep + 1, true);
            else { st.director = false; st.playing = false; }
          }
        }
      } else {
        st.t = Math.min(film.durationSec || 60, st.t + dt * st.speed);
        if (st.t >= (film.durationSec || 60)) st.playing = false;
      }
    }
    draw();
    requestAnimationFrame(tick);
  }
  function loadFile(f) {
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var parsed = JSON.parse(String(r.result || ''));
        if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.players)) throw new Error('bad');
        film = parsed;
        st.pmap = {};
        film.players.forEach(function (p, i) { st.pmap[p.slot != null ? p.slot : i] = p; });
        if (scrub) scrub.max = String(Math.max(1, film.durationSec || 60));
        if (mapTag) mapTag.textContent = (film.radarConfig && film.radarConfig.mapName) || film.mapName || 'auto-bounds';
        if (status) status.textContent = f.name + ' · раундов: ' + (film.rounds ? film.rounds.length : 0) + ' · гранат: ' + (film.utilities ? film.utilities.length : 0);
        renderList(); renderBoard();
        if (film.episodes && film.episodes.length) jump(0, true);
        else { st.t = 0; st.playing = true; }
      } catch (_) {
        if (status) status.textContent = 'Ошибка: нужен JSON от gigacs2-replay.exe (schemaVersion: 1).';
      }
    };
    r.readAsText(f);
  }
  if (drop && fileInput) {
    drop.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () { if (fileInput.files && fileInput.files[0]) loadFile(fileInput.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]); });
  }
  var bDir = document.getElementById('csBtnDir');
  var bPlay = document.getElementById('csBtnPlay');
  var bPrev = document.getElementById('csBtnPrev');
  var bNext = document.getElementById('csBtnNext');
  if (bDir) bDir.addEventListener('click', function () { jump(st.ep >= 0 ? st.ep : 0, true); });
  if (bPlay) bPlay.addEventListener('click', function () { st.director = false; st.playing = !st.playing; });
  if (bPrev) bPrev.addEventListener('click', function () { jump(st.ep - 1, true); });
  if (bNext) bNext.addEventListener('click', function () { jump(st.ep + 1, true); });
  if (scrub) scrub.addEventListener('input', function () { st.director = false; st.t = parseFloat(scrub.value || '0'); });
  document.querySelectorAll('[data-csspeed]').forEach(function (b) {
    b.addEventListener('click', function () { st.speed = parseFloat(b.getAttribute('data-csspeed') || '1'); });
  });
  if (coC) coC.addEventListener('click', function () {
    var cmd = coC.getAttribute('data-cmd') || '';
    if (cmd && navigator.clipboard) navigator.clipboard.writeText(cmd).catch(function () {});
  });
  requestAnimationFrame(tick);
})();`;

export function renderCs2ReplayPage(): string {
  const inv = scanModelInventory();
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>CS2 · 2D Плеер и аналитика — GigaSuite</title>
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>
${APPS_STYLE}
.dr-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(290px, 0.8fr); gap: 1rem; margin-top: 1.2rem; align-items: start; }
@media (max-width: 920px) { .dr-grid { grid-template-columns: 1fr; } }
.dr-box { border-radius: 18px; border: 1px solid var(--line-hi); background: var(--card); overflow: hidden; }
.dr-stage { position: relative; aspect-ratio: 1/1; max-height: 600px; width: 100%; }
.dr-stage canvas { width: 100%; height: 100%; display: block; }
.dr-clock { position: absolute; left: 12px; top: 12px; padding: 0.25rem 0.62rem; border-radius: 999px; background: rgba(4,7,14,0.88); border: 1px solid var(--line-hi); font-family: var(--mono); font-size: 0.68rem; }
.dr-map { position: absolute; right: 12px; top: 12px; padding: 0.25rem 0.62rem; border-radius: 999px; background: rgba(247,185,62,0.16); border: 1px solid rgba(247,185,62,0.5); color: #ffd27d; font-family: var(--mono); font-size: 0.62rem; }
.dr-co { position: absolute; left: 12px; right: 12px; bottom: 12px; padding: 0.72rem 0.88rem; border-radius: 12px; background: rgba(6,10,20,0.94); border: 1px solid rgba(247,185,62,0.72); }
.dr-ctrl { padding: 0.8rem 0.95rem; border-top: 1px solid var(--line); display: grid; gap: 0.55rem; }
.dr-ctrl input[type=range] { width: 100%; accent-color: #f7b93e; }
.dr-bar { display: flex; gap: 0.35rem; flex-wrap: wrap; justify-content: space-between; align-items: center; }
.dr-drop { padding: 1rem; margin: 0.85rem; border: 1.5px dashed rgba(247,185,62,0.52); border-radius: 13px; text-align: center; cursor: pointer; background: rgba(247,185,62,0.05); }
.dr-list { display: grid; gap: 0.35rem; padding: 0 0.85rem 0.85rem; max-height: 410px; overflow-y: auto; }
.dr-ep { text-align: left; padding: 0.54rem 0.68rem; border-radius: 10px; border: 1px solid var(--line); background: rgba(255,255,255,0.03); color: var(--ink); cursor: pointer; }
.dr-ep.on { border-color: #f7b93e; background: rgba(247,185,62,0.12); }
.dr-ep b { display: block; font-size: 0.74rem; }
.dr-ep span { display: block; font-size: 0.67rem; color: var(--muted); margin-top: 2px; }
</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<div class="aura" aria-hidden="true"></div>
<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/apps">← Все программы</a>
    <a class="chip active" href="/cs2/replay">▶ 2D Плеер CS2</a>
    <a class="chip" href="/dota/replay">2D Плеер Dota 2</a>
    <a class="chip" href="/worlds">Система</a>
  </div>
  <div class="nav-row">
    <a class="chip" href="/downloads/gigacs2-replay.exe" download>⬇ gigacs2-replay.exe</a>
  </div>
</header>
<main class="wrap">
  <span class="eyebrow">✦ Source 2 · CS2 · 64 tick · Локально в браузере</span>
  <h1 style="font-family:var(--display);margin:0.7rem 0 0;font-size:clamp(1.3rem,2.6vw,2rem)">2D Плеер, Heatmap и аналитика CS2</h1>
  <p style="color:var(--muted);font-size:0.85rem;margin:0.35rem 0 0">Перетащи JSON от <code>gigacs2-replay.exe v0.2.0</code> — тепловая карта смертей, слой гранат, KAST%, клатчи, TTK и GigaRating.</p>
  <div class="dr-grid">
    <section class="dr-box">
      <div class="dr-stage">
        <canvas id="csCanvas"></canvas>
        <span id="csClock" class="dr-clock">00:00 / 00:00</span>
        <span id="csMapTag" class="dr-map">CS2</span>
        <div id="csCo" class="dr-co" hidden>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap"><b id="csCoT" style="font-family:var(--display);font-size:0.8rem"></b><button id="csCoC" type="button" class="copy-btn">demo_gototick</button></div>
          <div id="csCoD" style="font-size:0.75rem;color:#d6e2f3;margin-top:4px"></div>
        </div>
      </div>
      <div class="dr-ctrl">
        <input id="csScrub" type="range" min="0" max="60" step="0.2" value="0">
        <div class="dr-bar">
          <div style="display:flex;gap:0.3rem;flex-wrap:wrap">
            <button id="csBtnDir" type="button" class="copy-btn">▶ Авто-разбор</button>
            <button id="csBtnPlay" type="button" class="copy-btn">Пауза</button>
            <button id="csBtnPrev" type="button" class="copy-btn">⏮</button>
            <button id="csBtnNext" type="button" class="copy-btn">⏭</button>
            <label style="font-family:var(--mono);font-size:0.58rem;color:var(--muted);display:inline-flex;align-items:center;gap:4px;margin-left:6px"><input id="csHeat" type="checkbox" checked> Heatmap</label>
            <label style="font-family:var(--mono);font-size:0.58rem;color:var(--muted);display:inline-flex;align-items:center;gap:4px"><input id="csUtil" type="checkbox" checked> Гранаты</label>
          </div>
          <div style="display:flex;gap:0.3rem">
            <button type="button" class="copy-btn" data-csspeed="1">1×</button>
            <button type="button" class="copy-btn" data-csspeed="2">2×</button>
            <button type="button" class="copy-btn" data-csspeed="4">4×</button>
            <button type="button" class="copy-btn" data-csspeed="8">8×</button>
          </div>
        </div>
      </div>
    </section>
    <aside class="dr-box">
      <div id="csDrop" class="dr-drop" role="button" tabindex="0">
        <strong style="display:block;font-size:0.82rem">Перетащи cs2.json сюда</strong>
        <small id="csStatus" style="font-family:var(--mono);font-size:0.57rem;color:var(--muted)">или кликни, чтобы выбрать файл · 9 калиброванных карт</small>
      </div>
      <input id="csFile" type="file" accept="application/json,.json" hidden>
      <div id="csList" class="dr-list"></div>
    </aside>
  </div>
  <div class="cmp-wrap" style="margin-top:1rem">
    <table class="cmp-table">
      <thead><tr><th>Игрок</th><th>K/D</th><th>ADR</th><th>HS%</th><th>KAST%</th><th>FK:FD</th><th>Trades</th><th>Util</th><th>Flash/TF</th><th>Clutch</th><th>TTK</th><th>Rating</th></tr></thead>
      <tbody id="csScoreBody"></tbody>
    </table>
  </div>
  <footer class="foot"><span>gigacs2-replay.exe match.dem -o cs2.json --html report.html</span><span>${escape(SERVER_CREDIT)}</span></footer>
</main>
<script>${CS2_REPLAY_CLIENT_SCRIPT}</script>
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

export function registerAppsRoutes(
  server: FastifyInstance,
  options: {
    downloadsDir?: string;
    iconsDir?: string;
    publicBaseUrl?: string;
    resolveDraftUrl?: () => Promise<string | null>;
  } = {},
): void {
  const dir = options.downloadsDir ?? defaultDownloadsDir();
  const iconsDir = options.iconsDir ?? defaultIconsDir();
  const aimScores = new Map<string, AimLeaderboardEntry[]>();

  server.get('/apps', async (_request, reply) => {
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    const apps = scanDownloadableApps({ downloadsDir: dir, iconsDir });
    return reply
      .header('cache-control', 'public, max-age=60')
      .type('text/html; charset=utf-8')
      .send(renderAppsDownloadPage({ apps, draftUrl, publicBaseUrl: options.publicBaseUrl ?? null }));
  });

  server.get<{ Params: { id: string } }>('/apps/:id', async (request, reply) => {
    if (!BY_ID.has(request.params.id)) return reply.code(404).send({ error: 'Unknown app.' });
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    const apps = scanDownloadableApps({ downloadsDir: dir, iconsDir });
    const idx = apps.findIndex((a) => a.spec.id === request.params.id);
    if (idx === -1) return reply.code(404).send({ error: 'Unknown app.' });
    const readyCount = apps.filter((a) => a.available).length;
    const prev = apps[(idx - 1 + apps.length) % apps.length]!;
    const next = apps[(idx + 1) % apps.length]!;
    return reply
      .header('cache-control', 'public, max-age=60')
      .type('text/html; charset=utf-8')
      .send(renderAppDetailPage({ app: apps[idx]!, prev, next, readyCount, draftUrl, publicBaseUrl: options.publicBaseUrl ?? null }));
  });

  server.get('/downloads', async (_request, reply) => reply.redirect('/apps', 302));

  server.get('/dota/replay', async (_request, reply) =>
    reply.header('cache-control', 'public, max-age=120').type('text/html; charset=utf-8').send(renderDotaReplayPage()),
  );

  server.get('/cs2/replay', async (_request, reply) =>
    reply.header('cache-control', 'public, max-age=120').type('text/html; charset=utf-8').send(renderCs2ReplayPage()),
  );

  server.get<{ Querystring: { scenario?: string } }>('/api/aim/scores', async (request, reply) => {
    const sc = (request.query.scenario ?? 'gridshot').toLowerCase();
    if (!AIM_SCENARIOS.has(sc)) return reply.code(400).send({ error: 'Unknown scenario.' });
    return reply.header('cache-control', 'no-store').send({ scenario: sc, entries: aimScores.get(sc) ?? [] });
  });

  server.post<{
    Body?: {
      playerName?: unknown;
      scenario?: unknown;
      score?: unknown;
      accuracyPct?: unknown;
      avgTtkMs?: unknown;
      cm360?: unknown;
    };
  }>('/api/aim/scores', async (request, reply) => {
    const b = request.body ?? {};
    const playerName = typeof b.playerName === 'string' ? b.playerName.trim().slice(0, 32) : '';
    const scenario = typeof b.scenario === 'string' ? b.scenario.trim().toLowerCase() : '';
    const score = typeof b.score === 'number' && Number.isFinite(b.score) ? Math.round(b.score) : -1;
    const accuracyPct = typeof b.accuracyPct === 'number' && Number.isFinite(b.accuracyPct) ? Math.min(100, Math.max(0, Math.round(b.accuracyPct * 10) / 10)) : 0;
    const avgTtkMs = typeof b.avgTtkMs === 'number' && Number.isFinite(b.avgTtkMs) ? Math.min(10_000, Math.max(0, Math.round(b.avgTtkMs))) : 0;
    const cm360 = typeof b.cm360 === 'number' && Number.isFinite(b.cm360) ? Math.min(300, Math.max(1, Math.round(b.cm360 * 10) / 10)) : 0;
    if (!playerName || !AIM_SCENARIOS.has(scenario) || score < 0 || score > 5_000_000) {
      return reply.code(400).send({ error: 'Invalid aim score payload.' });
    }
    const list = [...(aimScores.get(scenario) ?? [])];
    list.push({ playerName, scenario, score, accuracyPct, avgTtkMs, cm360, submittedAt: new Date().toISOString() });
    list.sort((a, x) => x.score - a.score);
    const trimmed = list.slice(0, 50);
    aimScores.set(scenario, trimmed);
    const rank = trimmed.findIndex((e) => e.playerName === playerName && e.score === score) + 1;
    return reply.code(201).send({ ok: true, rank, entries: trimmed });
  });

  server.get('/api/apps', async (_request, reply) => {
    const apps = scanDownloadableApps({ downloadsDir: dir, iconsDir }).map((a) => ({
      id: a.spec.id,
      name: a.spec.name,
      version: a.spec.version,
      discipline: a.spec.discipline,
      platform: a.spec.platform,
      fileName: a.spec.fileName,
      iconUrl: a.iconUrl,
      available: a.available,
      downloadUrl: a.downloadUrl,
      sizeBytes: a.sizeBytes,
      sha256: a.sha256,
      updatedIso: a.updatedIso,
    }));
    return reply.header('cache-control', 'public, max-age=60').send({ apps, roadmap: ROADMAP_APPS });
  });

  server.get<{ Params: { file: string } }>('/icons/:file', async (request, reply) => {
    const safe = BY_ICON.get(request.params.file);
    if (!safe) return reply.code(404).send({ error: 'Unknown icon.' });
    const fullPath = path.join(iconsDir, safe);
    if (!existsSync(fullPath)) return reply.code(404).send({ error: 'Icon missing.' });
    return reply
      .header('content-type', 'image/png')
      .header('cache-control', 'public, max-age=86400')
      .header('x-content-type-options', 'nosniff')
      .send(createReadStream(fullPath));
  });

  server.get<{ Params: { file: string } }>('/downloads/:file', async (request, reply) => {
    if (request.params.file === CURIO_FILENAME) {
      return streamCurioBinary(reply, dir);
    }
    const razryvSpec = RAZRYV_BY_FILENAME.get(request.params.file);
    if (razryvSpec) {
      return streamRazryvBinary(reply, razryvSpec, dir);
    }
    const rkSpec = RUSKINGDOMS_BY_FILENAME.get(request.params.file);
    if (rkSpec) {
      return streamRusKingdomsBinary(reply, rkSpec, dir);
    }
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
