import { FONT_FACE } from '../font.js';
import { escape } from '../render.js';
import { BUILTIN_COMIC_CAST, type ComicScriptResult } from './comics-engine.js';

export interface ComicsPageOptions {
  publicBaseUrl?: string | null | undefined;
}

const FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const COMICS_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#09090c"/><rect x="2" y="2" width="28" height="28" rx="6.5" fill="none" stroke="#ffdb4d" stroke-opacity="0.38" stroke-width="1.5"/><rect x="6.5" y="6.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="#ffdb4d" stroke-width="1.8"/><rect x="17" y="6.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="#38bdf8" stroke-width="1.8"/><rect x="6.5" y="17" width="8.5" height="8.5" rx="1.5" fill="none" stroke="#f4f5f8" stroke-width="1.8"/><rect x="17" y="17" width="8.5" height="8.5" rx="1.5" fill="#ffdb4d"/></svg>',
)}`;

function svgIcon(paths: string, size = 15, cls = 'gc-ico'): string {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  brand: svgIcon(
    '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" fill="currentColor"/>',
    16,
  ),
  games: svgIcon(
    '<line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
    13,
  ),
  mic: svgIcon(
    '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    13,
  ),
  search: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 13),
  trophy: svgIcon(
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    13,
  ),
  comics: svgIcon(
    '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/>',
    13,
  ),
  spark: svgIcon(
    '<path d="M12 3l1.7 4.6L18.3 9.3l-4.6 1.7L12 15.6l-1.7-4.6L5.7 9.3l4.6-1.7L12 3Z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>',
    14,
  ),
  plus: svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 13),
  upload: svgIcon(
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    13,
  ),
  download: svgIcon(
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    14,
  ),
  copy: svgIcon(
    '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    14,
  ),
  send: svgIcon(
    '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    14,
  ),
  chevron: svgIcon('<polyline points="6 9 12 15 18 9"/>', 14),
  edit: svgIcon(
    '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    13,
  ),
  grid2x2: svgIcon(
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    13,
  ),
  strip4x1: svgIcon(
    '<rect x="2" y="6" width="20" height="12" rx="1.5"/><line x1="7" y1="6" x2="7" y2="18"/><line x1="12" y1="6" x2="12" y2="18"/><line x1="17" y1="6" x2="17" y2="18"/>',
    13,
  ),
  shuffle: svgIcon(
    '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    13,
  ),
  close: svgIcon('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 12),
  check: svgIcon('<polyline points="20 6 9 17 4 12"/>', 12),
};

const STARTER_CHIPS: readonly { label: string; story: string }[] = [
  {
    label: 'Последняя до победы в 00:00',
    story: 'Пообещали пойти спать в 00:00, но пошли в «последнюю до победы»',
  },
  {
    label: 'Снайперский хук Пуджа',
    story: 'Пудж клялся что не промажет хуком — и притянул вражеского керри в команду',
  },
  {
    label: 'Админ снёс роли на сервере',
    story: 'Админ случайно снёс роль всем на сервере и сделал вид что так и надо',
  },
  {
    label: 'Караоке и робоголос на 100%',
    story: 'Друг зашёл в караоке и врубил режим робоголоса на полную',
  },
];

const DEMO_SCRIPTS: readonly ComicScriptResult[] = [
  {
    title: 'ХУК НА ТЫСЯЧУ ОЧКОВ',
    subtitle: 'Мастер-класс по доставке проблем прямо в команду',
    style: 'manga',
    tone: 'meme',
    provider: 'demo',
    model: 'studio-showcase',
    artEngineLabel: 'Manga Plates HD',
    elapsedMs: 0,
    panels: [
      {
        index: 0,
        setting: 'gaming_room',
        scenePlate: 'gaming_room',
        artUrl: '/assets/comics/gaming_room.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'full',
        caption: '42-я минута · Решающий файт у базы',
        characters: [
          {
            name: 'Капитан',
            slot: 'left',
            mood: 'smug',
            speech: 'Смотри и учись, сейчас выбью мидера!',
            bubbleType: 'speech',
          },
        ],
      },
      {
        index: 1,
        setting: 'boss_fight',
        scenePlate: 'boss_fight',
        artUrl: '/assets/comics/boss_fight.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'closeup',
        caption: 'Снайперский бросок сквозь туман войны',
        sfx: 'ХУК!',
        characters: [
          {
            name: 'Капитан',
            slot: 'left',
            mood: 'cool',
            speech: 'Полетел ровно в точку!',
            bubbleType: 'shout',
          },
        ],
      },
      {
        index: 2,
        setting: 'gaming_room',
        scenePlate: 'gamer_shock',
        artUrl: '/assets/comics/gamer_shock.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'tilt',
        caption: 'В центр команды прилетает шестислотовый монстр',
        sfx: 'ТИЛЬТ!',
        characters: [
          {
            name: 'Мидер',
            slot: 'right',
            mood: 'shock',
            speech: 'Ты зачем вражеского керри прямо в нас притянул?!',
            bubbleType: 'shout',
          },
        ],
      },
      {
        index: 3,
        setting: 'gaming_room',
        scenePlate: 'mastermind',
        artUrl: '/assets/comics/mastermind.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'zoom_right',
        caption: 'Таверна · 90 секунд абсолютной тишины',
        sfx: 'ГГ!',
        characters: [
          {
            name: 'Капитан',
            slot: 'left',
            mood: 'smug',
            speech: 'Всё по плану. Тактическая инициация.',
            bubbleType: 'speech',
          },
        ],
      },
    ],
  },
  {
    title: 'ПОСЛЕДНЯЯ ДО ПОБЕДЫ',
    subtitle: 'Хроника одного ночного обещания в Discord',
    style: 'manga',
    tone: 'meme',
    provider: 'demo',
    model: 'studio-showcase',
    artEngineLabel: 'Manga Plates HD',
    elapsedMs: 0,
    panels: [
      {
        index: 0,
        setting: 'gaming_room',
        scenePlate: 'gaming_room',
        artUrl: '/assets/comics/gaming_room.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'full',
        caption: '23:55 · Клятва в голосовом канале',
        characters: [
          { name: 'Капитан', slot: 'left', mood: 'smug', speech: 'Ровно в 00:00 спать! Одна быстрая и всё.', bubbleType: 'speech' },
          { name: 'Мидер', slot: 'right', mood: 'cool', speech: 'База. Закроем за 20 минут, отвечаю.', bubbleType: 'speech' },
        ],
      },
      {
        index: 1,
        setting: 'gaming_room',
        scenePlate: 'lan_chaos',
        artUrl: '/assets/comics/lan_chaos.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'closeup',
        caption: '01:40 · Четвёртый луз подряд',
        sfx: 'ТИЛЬТ!',
        characters: [
          { name: 'Капитан', slot: 'left', mood: 'rage', speech: 'Нельзя ложиться на лузе! Регаем ещё!', bubbleType: 'shout' },
          { name: 'Мидер', slot: 'right', mood: 'shock', speech: 'У меня уже глаза в три слоя смыкаются!', bubbleType: 'speech' },
        ],
      },
      {
        index: 2,
        setting: 'voice_call',
        scenePlate: 'gamer_shock',
        artUrl: '/assets/comics/gamer_shock.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'tilt',
        caption: '04:18 · За окном начинают петь птицы',
        sfx: 'КРАШ!',
        characters: [
          { name: 'Мидер', slot: 'left', mood: 'dead', speech: 'Почему вражеский саппорт сильнее нас всех...', bubbleType: 'thought' },
          { name: 'Капитан', slot: 'right', mood: 'rage', speech: 'Не сдаёмся! Сейчас перевернём катку!', bubbleType: 'shout' },
        ],
      },
      {
        index: 3,
        setting: 'rooftop',
        scenePlate: 'rooftop',
        artUrl: '/assets/comics/rooftop.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'zoom_right',
        caption: '05:32 · Выстраданная победа',
        sfx: 'ГГ ВП!',
        characters: [
          { name: 'Капитан', slot: 'left', mood: 'laugh', speech: 'ДАА! Пошли ещё одну на кураже?', bubbleType: 'speech' },
          { name: 'Мидер', slot: 'right', mood: 'dead', speech: 'Будильник на работу через 18 минут...', bubbleType: 'thought' },
        ],
      },
    ],
  },
  {
    title: 'ДЕНЬ БОЛЬШОЙ КНОПКИ',
    subtitle: 'Админ просто хотел навести порядок на сервере',
    style: 'noir',
    tone: 'noir_drama',
    provider: 'demo',
    model: 'studio-showcase',
    artEngineLabel: 'Manga Plates HD',
    elapsedMs: 0,
    panels: [
      {
        index: 0,
        setting: 'office',
        scenePlate: 'office',
        artUrl: '/assets/comics/office.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'full',
        caption: '22:10 · Уборка старых ролей в админке',
        characters: [
          { name: 'Капитан', slot: 'left', mood: 'cool', speech: 'Сейчас аккуратно наведу порядок в правах.', bubbleType: 'speech' },
        ],
      },
      {
        index: 1,
        setting: 'voice_call',
        scenePlate: 'voice_call',
        artUrl: '/assets/comics/voice_call.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'closeup',
        caption: 'Спустя 4 секунды после случайного клика',
        sfx: 'ХАОС!',
        characters: [
          { name: 'Мидер', slot: 'right', mood: 'rage', speech: 'ПОЧЕМУ МЫ ВСЕ ТЕПЕРЬ ГОСТИ БЕЗ ПРАВ?!', bubbleType: 'shout' },
        ],
      },
      {
        index: 2,
        setting: 'bar',
        scenePlate: 'bar',
        artUrl: '/assets/comics/bar.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'zoom_left',
        caption: 'Ночное совещание модераторов в баре',
        sfx: 'ОЙ!',
        characters: [
          { name: 'Мидер', slot: 'left', mood: 'sad', speech: 'Признайся, ты ведь удалил все 47 ролей?', bubbleType: 'speech' },
        ],
      },
      {
        index: 3,
        setting: 'street_night',
        scenePlate: 'mastermind',
        artUrl: '/assets/comics/mastermind.jpg',
        artSource: 'manga-plate',
        cameraCrop: 'full',
        caption: 'Официальный анонс в главном канале',
        sfx: 'ФИЧА!',
        characters: [
          { name: 'Капитан', slot: 'left', mood: 'smug', speech: 'Поздравляю! Стартовал сезонный вайп ролей!', bubbleType: 'speech' },
        ],
      },
    ],
  },
];

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

const COMICS_STYLE = `
${FONT_FACE}
:root {
  --bg: #09090c;
  --surface: #111116;
  --surface-2: #17171f;
  --surface-3: #1f1f2a;
  --line: rgba(255, 255, 255, 0.08);
  --line-hi: rgba(255, 255, 255, 0.15);
  --ink: #f4f5f8;
  --ink-2: #b4b6c4;
  --muted: #7b7d8e;
  --gold: #ffdb4d;
  --gold-hi: #ffe67a;
  --gold-soft: rgba(255, 219, 77, 0.11);
  --gold-line: rgba(255, 219, 77, 0.36);
  --cyan: #38bdf8;
  --cyan-soft: rgba(56, 189, 248, 0.12);
  --cyan-line: rgba(56, 189, 248, 0.34);
  --emerald: #34d399;
  --danger: #fb7185;
  --display: 'Manrope', 'Inter', system-ui, -apple-system, sans-serif;
  --body: 'Inter', 'Manrope', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--body);
  font-size: 13.5px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
body {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background:
    radial-gradient(50% 35% at 62% -6%, rgba(255, 219, 77, 0.045), transparent 68%),
    radial-gradient(40% 28% at 92% 10%, rgba(56, 189, 248, 0.032), transparent 66%),
    var(--bg);
}
a { color: inherit; text-decoration: none; }
button, input, textarea, select { font: inherit; color: inherit; }
.gc-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }
#gigaAiWidgetRoot { display: none !important; }

/* ── Topbar (52px) ── */
.gc-top {
  flex: 0 0 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 20px;
  background: rgba(9, 9, 12, 0.92);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
  z-index: 30;
}
.gc-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-family: var(--display);
  font-size: 14.5px;
  font-weight: 800;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.gc-brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
}
.gc-brand-tag {
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--surface-2);
  border: 1px solid var(--line-hi);
  color: var(--ink-2);
}
.gc-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}
.gc-nav::-webkit-scrollbar { display: none; }
.gc-nav-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid transparent;
  font-family: var(--display);
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-2);
  white-space: nowrap;
  transition: color 0.14s, background 0.14s, border-color 0.14s;
}
.gc-nav-link:hover {
  color: var(--ink);
  background: var(--surface-2);
  border-color: var(--line);
}
.gc-nav-link.is-active {
  color: var(--gold);
  background: var(--gold-soft);
  border-color: var(--gold-line);
}

/* ── 2-Column Studio Workspace ── */
.gc-studio {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 400px minmax(0, 1fr);
}

/* ── Left Rail (400px) ── */
.gc-rail {
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-right: 1px solid var(--line);
}
.gc-rail-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 13px 15px 16px;
  display: flex;
  flex-direction: column;
  gap: 13px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,0.16) transparent;
}
.gc-rail-scroll::-webkit-scrollbar { width: 6px; }
.gc-rail-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.14);
  border-radius: 99px;
}

.gc-sec {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.gc-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.gc-sec-title {
  font-family: var(--display);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-2);
}
.gc-meta-pill {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  color: var(--muted);
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.gc-meta-pill.ok {
  color: var(--emerald);
  border-color: rgba(52, 211, 153, 0.3);
  background: rgba(52, 211, 153, 0.08);
}

.gc-textarea {
  width: 100%;
  min-height: 68px;
  max-height: 118px;
  resize: vertical;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-size: 13px;
  line-height: 1.42;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.gc-textarea:focus {
  border-color: var(--gold-line);
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.11);
}
.gc-textarea::placeholder { color: var(--muted); }

.gc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.gc-chip {
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 7px;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gc-chip:hover {
  border-color: var(--gold-line);
  color: var(--gold);
  background: var(--gold-soft);
}

/* ── Cast Picker ── */
.gc-cast-head-r {
  display: flex;
  align-items: center;
  gap: 6px;
}
.gc-btn-mini {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gc-btn-mini:hover {
  border-color: var(--gold-line);
  color: var(--gold);
  background: var(--gold-soft);
}
.gc-cast-search {
  width: 100%;
  height: 29px;
  padding: 0 9px;
  border-radius: 7px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink);
  font-size: 12px;
  outline: none;
}
.gc-cast-search:focus { border-color: var(--gold-line); }
.gc-cast-search[hidden] { display: none; }

.gc-cast-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  max-height: 128px;
  overflow-y: auto;
  padding-right: 2px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,0.14) transparent;
}
.gc-actor {
  position: relative;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 8px 5px 6px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  cursor: pointer;
  min-width: 0;
  text-align: left;
  transition: border-color 0.14s, background 0.14s;
}
.gc-actor:hover {
  border-color: var(--line-hi);
  background: var(--surface-3);
}
.gc-actor.is-selected {
  border-color: var(--gold-line);
  background: rgba(255, 219, 77, 0.08);
}
.gc-actor-av {
  width: 26px;
  height: 26px;
  border-radius: 999px;
  flex: 0 0 26px;
  overflow: hidden;
  display: grid;
  place-items: center;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 800;
  color: #09090c;
  border: 1.5px solid rgba(255, 255, 255, 0.18);
}
.gc-actor-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.gc-actor-name {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--ink);
}
.gc-actor-ord {
  width: 17px;
  height: 17px;
  border-radius: 999px;
  flex: 0 0 17px;
  display: grid;
  place-items: center;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 800;
  background: var(--gold);
  color: #09090c;
}

.gc-custom-box {
  padding: 9px;
  border-radius: 9px;
  border: 1px solid var(--gold-line);
  background: rgba(23, 23, 31, 0.9);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.gc-custom-box[hidden] { display: none; }
.gc-custom-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.gc-input {
  width: 100%;
  height: 30px;
  padding: 0 9px;
  border-radius: 7px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-size: 12px;
  outline: none;
}
.gc-input:focus { border-color: var(--gold-line); }
.gc-file-lbl {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 9px;
  border-radius: 7px;
  border: 1px dashed var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.gc-file-lbl:hover { border-color: var(--cyan-line); color: var(--cyan); }
.gc-file-lbl input { display: none; }

/* ── Style 2x2 Visual Swatches ── */
.gc-styles-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}
.gc-style-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 9px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  cursor: pointer;
  text-align: left;
  transition: border-color 0.14s, background 0.14s, transform 0.12s;
}
.gc-style-card:hover {
  border-color: var(--line-hi);
  background: var(--surface-3);
}
.gc-style-card.is-active {
  border-color: var(--gold);
  background: rgba(255, 219, 77, 0.09);
  box-shadow: inset 0 0 0 1px rgba(255, 219, 77, 0.22);
}
.gc-swatch {
  width: 34px;
  height: 30px;
  border-radius: 6px;
  flex: 0 0 34px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.18);
}
.gc-swatch svg { width: 100%; height: 100%; display: block; }
.gc-style-txt {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.gc-style-name {
  font-family: var(--display);
  font-size: 12px;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.2;
}
.gc-style-sub {
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Tone Pills & Layout Toggle ── */
.gc-tone-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}
.gc-pill {
  height: 28px;
  padding: 0 6px;
  border-radius: 7px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: border-color 0.14s, background 0.14s, color 0.14s;
}
.gc-pill:hover { border-color: var(--line-hi); color: var(--ink); }
.gc-pill.is-active {
  border-color: var(--gold-line);
  background: var(--gold-soft);
  color: var(--gold);
}

.gc-layout-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.gc-layout-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  border-radius: 7px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s, color 0.14s;
}
.gc-layout-btn:hover { border-color: var(--line-hi); color: var(--ink); }
.gc-layout-btn.is-active {
  border-color: var(--cyan-line);
  background: var(--cyan-soft);
  color: var(--cyan);
}

/* ── Collapsible Bubble/Caption Editor ── */
.gc-acc {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(15, 15, 22, 0.72);
  overflow: hidden;
}
.gc-acc-head {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 11px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--ink);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
}
.gc-acc-head:hover { background: rgba(255, 255, 255, 0.03); }
.gc-acc-head-l {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.gc-acc-chev { transition: transform 0.18s; color: var(--muted); }
.gc-acc.is-open .gc-acc-chev { transform: rotate(180deg); color: var(--gold); }
.gc-acc-body {
  display: none;
  padding: 0 11px 11px;
  border-top: 1px solid var(--line);
  flex-direction: column;
  gap: 9px;
}
.gc-acc.is-open .gc-acc-body { display: flex; }

.gc-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.gc-field-lbl {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.gc-field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.gc-select {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-size: 12px;
  outline: none;
}
.gc-select:focus { border-color: var(--gold-line); }

.gc-panel-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  margin-top: 8px;
}
.gc-ptab {
  height: 26px;
  border-radius: 6px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.gc-ptab.is-active {
  border-color: var(--gold-line);
  background: var(--gold-soft);
  color: var(--gold);
}
.gc-char-card {
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: rgba(23, 23, 31, 0.8);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gc-char-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
  color: var(--ink-2);
}

/* ── Sticky Generate CTA Footer ── */
.gc-rail-foot {
  flex: 0 0 auto;
  padding: 11px 15px 12px;
  border-top: 1px solid var(--line);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gc-btn-primary {
  width: 100%;
  height: 40px;
  border-radius: 10px;
  border: 0;
  background: var(--gold);
  color: #09090c;
  font-family: var(--display);
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: -0.01em;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(255, 219, 77, 0.2);
  transition: background 0.14s, transform 0.1s, opacity 0.14s;
}
.gc-btn-primary:hover:not(:disabled) { background: var(--gold-hi); }
.gc-btn-primary:active:not(:disabled) { transform: translateY(1px); }
.gc-btn-primary:disabled { opacity: 0.6; cursor: progress; }

.gc-gen-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--muted);
}

/* ── Right Preview Stage ── */
.gc-stage {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(rgba(255, 255, 255, 0.065) 1px, transparent 1px),
    #0b0b10;
  background-size: 18px 18px;
}
.gc-stage-head {
  flex: 0 0 38px;
  height: 38px;
  padding: 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid var(--line);
  background: rgba(11, 11, 16, 0.85);
}
.gc-stage-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.gc-stage-title {
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 800;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gc-stage-tag {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-2);
  white-space: nowrap;
}
.gc-stage-tag.is-art {
  color: var(--gold);
  background: var(--gold-soft);
  border-color: var(--gold-line);
}
.gc-stage-tag.is-art-live {
  color: var(--cyan);
  background: var(--cyan-soft);
  border-color: var(--cyan-line);
}
.gc-canvas-mat {
  flex: 1;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px 20px;
  overflow: hidden;
}
#comicCanvas {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  display: block;
  border-radius: 6px;
  box-shadow: 0 24px 58px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.12);
  background: #111116;
}
.gc-loading-veil {
  position: absolute;
  inset: 0;
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(9, 9, 12, 0.76);
  backdrop-filter: blur(6px);
  z-index: 12;
}
.gc-loading-veil.is-visible { display: flex; }
.gc-spinner {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 2.5px solid rgba(255, 219, 77, 0.22);
  border-top-color: var(--gold);
  animation: gcSpin 0.8s linear infinite;
}
@keyframes gcSpin { to { transform: rotate(360deg); } }
.gc-loading-lbl {
  font-family: var(--display);
  font-size: 13px;
  font-weight: 700;
  color: var(--gold);
}

/* ── Bottom Action Bar ── */
.gc-action-bar {
  flex: 0 0 56px;
  min-height: 56px;
  padding: 8px 18px;
  border-top: 1px solid var(--line);
  background: rgba(17, 17, 22, 0.94);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.gc-action-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.gc-btn-sec {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 13px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s, background 0.14s, color 0.14s;
}
.gc-btn-sec:hover:not(:disabled) {
  border-color: var(--gold-line);
  background: var(--surface-3);
  color: var(--gold);
}
.gc-btn-sec:disabled { opacity: 0.5; cursor: not-allowed; }

.gc-channel-select {
  height: 36px;
  max-width: 210px;
  min-width: 148px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-size: 12px;
  font-weight: 600;
  outline: none;
}
.gc-channel-select:focus { border-color: var(--gold-line); }
.gc-btn-discord {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 15px;
  border-radius: 9px;
  border: 0;
  background: var(--gold);
  color: #09090c;
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, opacity 0.14s;
}
.gc-btn-discord:hover:not(:disabled) { background: var(--gold-hi); }
.gc-btn-discord:disabled { opacity: 0.55; cursor: not-allowed; }

/* ── Toast Notification ── */
.gc-toast {
  position: fixed;
  right: 18px;
  bottom: 68px;
  z-index: 60;
  padding: 9px 14px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: rgba(17, 17, 24, 0.96);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 600;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.6);
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
  transition: opacity 0.18s, transform 0.18s;
}
.gc-toast.is-show {
  opacity: 1;
  transform: translateY(0);
}
.gc-toast.is-ok { border-color: rgba(52, 211, 153, 0.48); color: var(--emerald); }
.gc-toast.is-err { border-color: rgba(251, 113, 133, 0.48); color: var(--danger); }

@media (max-width: 959px) {
  body { overflow-y: auto; height: auto; min-height: 100%; }
  .gc-studio {
    grid-template-columns: 1fr;
    flex: none;
  }
  .gc-rail { border-right: 0; border-bottom: 1px solid var(--line); }
  .gc-rail-scroll { overflow: visible; }
  .gc-canvas-mat { min-height: 420px; }
  .gc-action-bar { flex-wrap: wrap; height: auto; }
}
`;

const SWATCH_MANGA = `<svg viewBox="0 0 36 30" xmlns="http://www.w3.org/2000/svg"><rect width="36" height="30" fill="#f3f2ec"/><path d="M0 0L18 30H0Z" fill="#121216"/><circle cx="24" cy="8" r="1.4" fill="#121216"/><circle cx="29" cy="8" r="1.4" fill="#121216"/><circle cx="26.5" cy="13" r="1.4" fill="#121216"/><circle cx="31.5" cy="13" r="1.4" fill="#121216"/><line x1="16" y1="3" x2="35" y2="27" stroke="#121216" stroke-width="2.2"/></svg>`;

const SWATCH_NOIR = `<svg viewBox="0 0 36 30" xmlns="http://www.w3.org/2000/svg"><rect width="36" height="30" fill="#111117"/><polygon points="8,0 24,0 32,30 14,30" fill="#f59e0b" fill-opacity="0.34"/><line x1="0" y1="6" x2="36" y2="11" stroke="#09090c" stroke-width="2.2"/><line x1="0" y1="14" x2="36" y2="19" stroke="#09090c" stroke-width="2.2"/><line x1="0" y1="22" x2="36" y2="27" stroke="#09090c" stroke-width="2.2"/></svg>`;

const SWATCH_CYBER = `<svg viewBox="0 0 36 30" xmlns="http://www.w3.org/2000/svg"><rect width="36" height="30" fill="#090b1c"/><path d="M0 19H36M0 24H36M6 19L0 30M18 19V30M30 19L36 30" stroke="#38bdf8" stroke-width="1.2" opacity="0.7"/><rect x="4" y="5" width="7" height="14" fill="#16213e" stroke="#38bdf8" stroke-width="1"/><rect x="14" y="2" width="9" height="17" fill="#1b264f" stroke="#ffdb4d" stroke-width="1.1"/><rect x="26" y="7" width="6" height="12" fill="#16213e" stroke="#38bdf8" stroke-width="1"/></svg>`;

const SWATCH_CLASSIC = `<svg viewBox="0 0 36 30" xmlns="http://www.w3.org/2000/svg"><rect width="36" height="30" fill="#f5e6c4"/><polygon points="18,15 0,0 11,0" fill="#ef4444" opacity="0.85"/><polygon points="18,15 24,0 36,0" fill="#2563eb" opacity="0.85"/><polygon points="18,15 36,19 36,30 22,30" fill="#ffdb4d"/><polygon points="18,15 0,21 0,30 13,30" fill="#0ea5e9" opacity="0.8"/><circle cx="18" cy="15" r="5" fill="#fffdf5" stroke="#111114" stroke-width="2"/></svg>`;

const COMICS_CLIENT_SCRIPT = `
(function () {
  'use strict';

  var BOOT = window.__GIGA_COMICS_BOOT__ || {};
  var BUILTIN_CAST = Array.isArray(BOOT.builtinCast) ? BOOT.builtinCast : [];
  var DEMO_SCRIPTS = Array.isArray(BOOT.demoScripts) ? BOOT.demoScripts : [];

  var SCENE_PLATES_META = [
    { id: 'gaming_room', label: 'Геймер за ПК' },
    { id: 'gamer_shock', label: 'Шок / Тильт' },
    { id: 'boss_fight', label: 'Эпичный хук / Босс' },
    { id: 'office', label: 'Паника админа' },
    { id: 'street_night', label: 'Ночная улица' },
    { id: 'rooftop', label: 'Крыша' },
    { id: 'bar', label: 'Ночной бар' },
    { id: 'voice_call', label: 'Караоке / Войс' },
    { id: 'mastermind', label: 'Хитрая ухмылка' },
    { id: 'lan_chaos', label: 'LAN-хаос' }
  ];

  var CAMERA_CROPS_META = [
    { id: 'full', label: 'Полный кадр' },
    { id: 'closeup', label: 'Крупный план' },
    { id: 'zoom_left', label: 'Фокус слева' },
    { id: 'zoom_right', label: 'Фокус справа' },
    { id: 'tilt', label: 'Наклон камеры' }
  ];

  var MOODS_META = [
    { id: 'smug', label: 'Ухмылка' },
    { id: 'shock', label: 'Шок' },
    { id: 'rage', label: 'Ярость' },
    { id: 'sad', label: 'Грусть' },
    { id: 'laugh', label: 'Смех' },
    { id: 'cool', label: 'Крутой' },
    { id: 'dead', label: 'Нокаут' }
  ];

  var BUBBLES_META = [
    { id: 'speech', label: 'Речь' },
    { id: 'shout', label: 'Крик' },
    { id: 'thought', label: 'Мысль' }
  ];

  var STYLE_LABELS = {
    manga: 'Манга B&W',
    noir: 'Нуар',
    cyberpunk: 'Киберпанк',
    classic: 'Классик'
  };

  var STYLE_STAMPS = {
    manga: 'MANGA INK',
    noir: 'NOIR PRESS',
    cyberpunk: 'CYBER 2099',
    classic: 'CLASSIC PRINT'
  };

  var CUSTOM_COLORS = ['#ffdb4d', '#38bdf8', '#34d399', '#fb7185', '#a78bfa', '#fb923c'];

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function initialsOf(name) {
    var clean = String(name || '').trim();
    if (!clean) return '?';
    var parts = clean.split(/\\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  var state = {
    members: BUILTIN_CAST.slice(),
    discordMembersLive: false,
    selectedIds: BUILTIN_CAST.slice(0, 2).map(function (m) { return m.id; }),
    castFilter: '',
    customColor: CUSTOM_COLORS[0],
    customPhotoDataUrl: '',
    style: 'manga',
    tone: 'meme',
    layout: '2x2',
    activeEditorPanel: 0,
    demoIndex: 0,
    issueNumber: 1,
    userModified: false,
    generating: false,
    sharing: false,
    script: DEMO_SCRIPTS[0] ? cloneJson(DEMO_SCRIPTS[0]) : {
      title: 'ХУК НА ТЫСЯЧУ ОЧКОВ',
      subtitle: 'Спецвыпуск Giga Comics Forge',
      style: 'manga',
      tone: 'meme',
      provider: 'demo',
      model: 'studio-showcase',
      artEngineLabel: 'Manga Plates HD',
      elapsedMs: 0,
      panels: [
        { index: 0, setting: 'gaming_room', scenePlate: 'gaming_room', artUrl: '/assets/comics/gaming_room.jpg', artSource: 'manga-plate', cameraCrop: 'full', caption: 'Кадр 1', characters: [{ name: 'Капитан', slot: 'left', mood: 'smug', speech: 'Смотри и учись, сейчас выбью мидера!', bubbleType: 'speech' }] },
        { index: 1, setting: 'boss_fight', scenePlate: 'boss_fight', artUrl: '/assets/comics/boss_fight.jpg', artSource: 'manga-plate', cameraCrop: 'closeup', caption: 'Кадр 2', sfx: 'ХУК!', characters: [{ name: 'Капитан', slot: 'left', mood: 'cool', speech: 'Полетел ровно в точку!', bubbleType: 'shout' }] },
        { index: 2, setting: 'gaming_room', scenePlate: 'gamer_shock', artUrl: '/assets/comics/gamer_shock.jpg', artSource: 'manga-plate', cameraCrop: 'tilt', caption: 'Кадр 3', sfx: 'ТИЛЬТ!', characters: [{ name: 'Мидер', slot: 'right', mood: 'shock', speech: 'Ты зачем вражеского керри прямо в нас притянул?!', bubbleType: 'shout' }] },
        { index: 3, setting: 'gaming_room', scenePlate: 'mastermind', artUrl: '/assets/comics/mastermind.jpg', artSource: 'manga-plate', cameraCrop: 'zoom_right', caption: 'Кадр 4', sfx: 'ГГ!', characters: [{ name: 'Капитан', slot: 'left', mood: 'smug', speech: 'Всё по плану. Тактическая инициация.', bubbleType: 'speech' }] }
      ]
    }
  };

  /* ── DOM References ── */
  var storyInput = document.getElementById('storyInput');
  var storyCounter = document.getElementById('storyCounter');
  var castCounter = document.getElementById('castCounter');
  var castLiveBadge = document.getElementById('castLiveBadge');
  var castSearchInput = document.getElementById('castSearchInput');
  var castGrid = document.getElementById('castGrid');
  var toggleCustomBtn = document.getElementById('toggleCustomBtn');
  var customDrawer = document.getElementById('customDrawer');
  var customNameInput = document.getElementById('customNameInput');
  var customFileInput = document.getElementById('customFileInput');
  var customFileName = document.getElementById('customFileName');
  var addCustomBtn = document.getElementById('addCustomBtn');
  var generateBtn = document.getElementById('generateBtn');
  var genStatusLeft = document.getElementById('genStatusLeft');
  var genStatusRight = document.getElementById('genStatusRight');
  var editorAccordion = document.getElementById('editorAccordion');
  var editorToggleBtn = document.getElementById('editorToggleBtn');
  var editorTitleInput = document.getElementById('editorTitleInput');
  var editorSubtitleInput = document.getElementById('editorSubtitleInput');
  var editorPanelMount = document.getElementById('editorPanelMount');
  var stageTitle = document.getElementById('stageTitle');
  var stageDims = document.getElementById('stageDims');
  var stageArtEngine = document.getElementById('stageArtEngine');
  var stageProvider = document.getElementById('stageProvider');
  var cycleDemoBtn = document.getElementById('cycleDemoBtn');
  var loadingVeil = document.getElementById('loadingVeil');
  var loadingText = document.getElementById('loadingText');
  var canvas = document.getElementById('comicCanvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var downloadBtn = document.getElementById('downloadBtn');
  var copyBtn = document.getElementById('copyBtn');
  var channelSelect = document.getElementById('channelSelect');
  var shareDiscordBtn = document.getElementById('shareDiscordBtn');
  var toastEl = document.getElementById('gcToast');

  var toastTimer = null;
  function showToast(message, kind) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.className = 'gc-toast is-show' + (kind === 'ok' ? ' is-ok' : kind === 'err' ? ' is-err' : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-show');
    }, 3200);
  }

  /* ── Image Loader, Panel Art Cache & Stylized Portrait Cache ── */
  var rawImageCache = Object.create(null);
  var panelArtCache = Object.create(null);
  var stylizedAvatarCache = Object.create(null);
  var patternCache = Object.create(null);

  function isSafeCanvasImageUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return url.indexOf('/api/comics/avatar?') === 0 || url.indexOf('data:image/') === 0;
  }

  function isSafePanelArtUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return url.indexOf('/assets/comics/') === 0 || url.indexOf('/api/comics/art/') === 0;
  }

  function resolvePanelArtUrl(panel) {
    if (!panel) return '/assets/comics/gaming_room.jpg';
    if (panel.artUrl && isSafePanelArtUrl(panel.artUrl)) return panel.artUrl;
    var plate = panel.scenePlate || 'gaming_room';
    return '/assets/comics/' + plate + '.jpg';
  }

  function ensurePanelArtImage(url) {
    if (!isSafePanelArtUrl(url)) return null;
    var entry = panelArtCache[url];
    if (entry) {
      return entry.status === 'loaded' ? entry.img : null;
    }
    var img = new Image();
    panelArtCache[url] = { status: 'loading', img: img };
    img.onload = function () {
      panelArtCache[url].status = 'loaded';
      scheduleRender();
    };
    img.onerror = function () {
      panelArtCache[url].status = 'error';
      scheduleRender();
    };
    img.src = url;
    return null;
  }

  function preloadScriptArtwork(scriptObj) {
    if (!scriptObj || !Array.isArray(scriptObj.panels)) return;
    for (var i = 0; i < scriptObj.panels.length; i++) {
      var artUrl = resolvePanelArtUrl(scriptObj.panels[i]);
      if (artUrl) ensurePanelArtImage(artUrl);
    }
  }

  function ensureAvatarImage(url) {
    if (!isSafeCanvasImageUrl(url)) return null;
    var entry = rawImageCache[url];
    if (entry) {
      return entry.status === 'loaded' ? entry.img : null;
    }
    var img = new Image();
    rawImageCache[url] = { status: 'loading', img: img };
    img.onload = function () {
      rawImageCache[url].status = 'loaded';
      scheduleRender();
    };
    img.onerror = function () {
      rawImageCache[url].status = 'error';
    };
    img.src = url;
    return null;
  }

  function getStylizedAvatarCanvas(url, style) {
    var img = ensureAvatarImage(url);
    if (!img || !img.naturalWidth) return null;
    var key = style + '::' + url;
    if (stylizedAvatarCache[key]) return stylizedAvatarCache[key];

    var size = 220;
    var off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    var octx = off.getContext('2d');
    if (!octx) return null;

    var iw = img.naturalWidth;
    var ih = img.naturalHeight;
    var side = Math.min(iw, ih);
    var sx = (iw - side) / 2;
    var sy = (ih - side) / 2;
    octx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

    try {
      var imgData = octx.getImageData(0, 0, size, size);
      var d = imgData.data;
      var i, r, g, b, lum, c;
      if (style === 'manga') {
        for (i = 0; i < d.length; i += 4) {
          lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          c = (lum - 128) * 1.48 + 132;
          if (c < 22) c = 14;
          else if (c > 236) c = 248;
          else c = Math.round(c / 32) * 32;
          d[i] = c;
          d[i + 1] = c;
          d[i + 2] = Math.max(0, c - 4);
        }
      } else if (style === 'noir') {
        for (i = 0; i < d.length; i += 4) {
          lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          c = Math.max(0, Math.min(255, (lum - 115) * 1.42 + 108));
          d[i] = Math.min(255, c * 1.08);
          d[i + 1] = Math.min(255, c * 0.99);
          d[i + 2] = Math.min(255, c * 0.84);
        }
      } else if (style === 'cyberpunk') {
        for (i = 0; i < d.length; i += 4) {
          r = d[i];
          g = d[i + 1];
          b = d[i + 2];
          d[i] = Math.max(0, Math.min(255, (r - 128) * 1.18 + 124));
          d[i + 1] = Math.max(0, Math.min(255, (g - 128) * 1.18 + 134));
          d[i + 2] = Math.max(0, Math.min(255, (b - 128) * 1.2 + 148));
        }
      } else {
        for (i = 0; i < d.length; i += 4) {
          r = d[i];
          g = d[i + 1];
          b = d[i + 2];
          d[i] = Math.max(0, Math.min(255, (r - 128) * 1.16 + 131));
          d[i + 1] = Math.max(0, Math.min(255, (g - 128) * 1.14 + 129));
          d[i + 2] = Math.max(0, Math.min(255, (b - 128) * 1.1 + 124));
        }
      }
      octx.putImageData(imgData, 0, 0);
    } catch (_err) {
      // Ignore pixel processing if browser restricts getImageData
    }

    if (style === 'cyberpunk') {
      octx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      for (var y = 0; y < size; y += 6) {
        octx.fillRect(0, y, size, 2);
      }
    }

    stylizedAvatarCache[key] = off;
    return off;
  }

  function getHalftonePattern(targetCtx, key, dotColor, spacing, radius) {
    if (patternCache[key]) return patternCache[key];
    var tile = document.createElement('canvas');
    tile.width = spacing;
    tile.height = spacing;
    var tctx = tile.getContext('2d');
    if (!tctx) return null;
    tctx.fillStyle = dotColor;
    tctx.beginPath();
    tctx.arc(spacing * 0.25, spacing * 0.25, radius, 0, Math.PI * 2);
    tctx.arc(spacing * 0.75, spacing * 0.75, radius, 0, Math.PI * 2);
    tctx.fill();
    var pat = targetCtx.createPattern(tile, 'repeat');
    patternCache[key] = pat;
    return pat;
  }

  function getSelectedCastMembers() {
    var out = [];
    for (var i = 0; i < state.selectedIds.length; i++) {
      var id = state.selectedIds[i];
      for (var j = 0; j < state.members.length; j++) {
        if (state.members[j].id === id) {
          out.push(state.members[j]);
          break;
        }
      }
    }
    if (out.length === 0 && state.members.length > 0) {
      out.push(state.members[0]);
    }
    return out;
  }

  function findMemberByName(name) {
    var target = String(name || '').trim().toLowerCase();
    for (var i = 0; i < state.members.length; i++) {
      if (state.members[i].name.toLowerCase() === target) return state.members[i];
    }
    for (var j = 0; j < state.members.length; j++) {
      var low = state.members[j].name.toLowerCase();
      if (low.indexOf(target) !== -1 || target.indexOf(low) !== -1) return state.members[j];
    }
    return {
      id: 'virtual-' + target,
      name: name || 'Игрок',
      accentColor: CUSTOM_COLORS[hashStr(target || 'x') % CUSTOM_COLORS.length]
    };
  }

  /* ── Canvas Drawing Primitives ── */
  function roundRectPath(c, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function hexPath(c, cx, cy, r) {
    c.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI / 3) * i - Math.PI / 6;
      var px = cx + Math.cos(ang) * r;
      var py = cy + Math.sin(ang) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function wrapLines(c, text, maxW, maxLines) {
    var clean = String(text || '').trim();
    if (!clean) return [];
    var words = clean.split(/\\s+/);
    var lines = [];
    var current = '';

    function pushBrokenWord(word) {
      var chunk = '';
      for (var k = 0; k < word.length; k++) {
        var next = chunk + word.charAt(k);
        if (c.measureText(next).width > maxW && chunk.length > 0) {
          lines.push(chunk);
          chunk = word.charAt(k);
        } else {
          chunk = next;
        }
      }
      return chunk;
    }

    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var candidate = current ? current + ' ' + w : w;
      if (c.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = '';
        }
        if (c.measureText(w).width > maxW) {
          current = pushBrokenWord(w);
        } else {
          current = w;
        }
      }
    }
    if (current) lines.push(current);

    if (maxLines && lines.length > maxLines) {
      var trimmed = lines.slice(0, maxLines);
      var last = trimmed[maxLines - 1];
      while (last.length > 3 && c.measureText(last + '...').width > maxW) {
        last = last.slice(0, -1);
      }
      trimmed[maxLines - 1] = last.replace(/[.,!?;:\\s]+$/, '') + '...';
      return trimmed;
    }
    return lines;
  }

  /* ── Style Palettes ── */
  function getStylePalette(style, panelIdx) {
    if (style === 'manga') {
      return {
        pageBg: '#f4f3ee',
        headerBg: '#0d0d10',
        headerInk: '#f7f7f2',
        headerSub: '#c4c4cc',
        headerAccent: '#ffffff',
        panelBgTop: panelIdx % 2 === 0 ? '#faf9f5' : '#ecebe4',
        panelBgBot: '#dcdad0',
        border: '#0d0d10',
        borderWidth: 4.5,
        silhouette: '#17171c',
        silhouetteMid: '#3a3a44',
        accent: '#0d0d10',
        accentAlt: '#52525b',
        captionBg: '#0d0d10',
        captionInk: '#f7f7f2',
        captionBorder: '#0d0d10',
        bubbleBg: '#ffffff',
        bubbleInk: '#0d0d10',
        bubbleBorder: '#0d0d10',
        sfxFill: '#ffffff',
        sfxStroke: '#0d0d10',
        sfxShadow: '#0d0d10'
      };
    }
    if (style === 'noir') {
      return {
        pageBg: '#0a0a0e',
        headerBg: '#121218',
        headerInk: '#f6ecd4',
        headerSub: '#b8a88a',
        headerAccent: '#f59e0b',
        panelBgTop: '#101017',
        panelBgBot: '#1d1a18',
        border: '#050507',
        borderWidth: 4.5,
        silhouette: '#09090d',
        silhouetteMid: '#242126',
        accent: '#f59e0b',
        accentAlt: '#fbbf24',
        captionBg: '#e8a92d',
        captionInk: '#111114',
        captionBorder: '#08080a',
        bubbleBg: '#f4ead2',
        bubbleInk: '#121216',
        bubbleBorder: '#09090d',
        sfxFill: '#f59e0b',
        sfxStroke: '#09090c',
        sfxShadow: '#000000'
      };
    }
    if (style === 'cyberpunk') {
      return {
        pageBg: '#060711',
        headerBg: '#0b0f22',
        headerInk: '#f0f9ff',
        headerSub: '#7dd3fc',
        headerAccent: '#ffdb4d',
        panelBgTop: '#080c1f',
        panelBgBot: '#141133',
        border: '#38bdf8',
        borderWidth: 3,
        silhouette: '#0c132b',
        silhouetteMid: '#1e2952',
        accent: '#38bdf8',
        accentAlt: '#ffdb4d',
        captionBg: '#091124',
        captionInk: '#ffdb4d',
        captionBorder: '#38bdf8',
        bubbleBg: '#f0f9ff',
        bubbleInk: '#090d1c',
        bubbleBorder: '#38bdf8',
        sfxFill: '#ffdb4d',
        sfxStroke: '#070a18',
        sfxShadow: '#38bdf8'
      };
    }
    var classicTops = ['#1d4ed8', '#be123c', '#0f766e', '#b45309'];
    var classicBots = ['#60a5fa', '#fb7185', '#5eead4', '#fcd34d'];
    return {
      pageBg: '#efe5cc',
      headerBg: '#111116',
      headerInk: '#ffdb4d',
      headerSub: '#e7dec5',
      headerAccent: '#ffdb4d',
      panelBgTop: classicTops[panelIdx % 4],
      panelBgBot: classicBots[panelIdx % 4],
      border: '#111114',
      borderWidth: 4.5,
      silhouette: '#171822',
      silhouetteMid: '#2d3145',
      accent: '#ffdb4d',
      accentAlt: '#ef4444',
      captionBg: '#ffdb4d',
      captionInk: '#111114',
      captionBorder: '#111114',
      bubbleBg: '#fffdf5',
      bubbleInk: '#111114',
      bubbleBorder: '#111114',
      sfxFill: '#ffdb4d',
      sfxStroke: '#111114',
      sfxShadow: '#dc2626'
    };
  }

  /* ── Procedural Panel Backdrop Engine (4 Styles x 8 Settings) ── */
  function drawPanelBackdrop(c, x, y, w, h, style, setting, panelIdx, hasIntenseMood, pal) {
    var grad = c.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, pal.panelBgTop);
    grad.addColorStop(1, pal.panelBgBot);
    c.fillStyle = grad;
    c.fillRect(x, y, w, h);

    if (style === 'classic') {
      // Vintage comic action sunburst rays
      c.save();
      var rcx = x + w * 0.5;
      var rcy = y + h * 0.56;
      var maxR = Math.hypot(w, h);
      c.fillStyle = 'rgba(255, 253, 240, 0.14)';
      for (var r = 0; r < 16; r++) {
        var a0 = (Math.PI * 2 * r) / 16;
        var a1 = a0 + Math.PI / 22;
        c.beginPath();
        c.moveTo(rcx, rcy);
        c.lineTo(rcx + Math.cos(a0) * maxR, rcy + Math.sin(a0) * maxR);
        c.lineTo(rcx + Math.cos(a1) * maxR, rcy + Math.sin(a1) * maxR);
        c.closePath();
        c.fill();
      }
      var benDay = getHalftonePattern(c, 'classic-dots', 'rgba(17, 17, 20, 0.11)', 12, 1.8);
      if (benDay) {
        c.fillStyle = benDay;
        c.fillRect(x, y, w, h);
      }
      c.restore();
    } else if (style === 'manga') {
      // Screentone gradient band + optional shonen speedlines
      c.save();
      var tonePat = getHalftonePattern(c, 'manga-tone', 'rgba(13, 13, 16, 0.14)', 9, 1.35);
      if (tonePat) {
        c.fillStyle = tonePat;
        c.fillRect(x, y, w, h * 0.58);
      }
      if (hasIntenseMood || panelIdx === 2) {
        var mcx = x + w * 0.5;
        var mcy = y + h * 0.58;
        var outerR = Math.hypot(w, h) * 0.85;
        var innerR = Math.min(w, h) * 0.28;
        c.fillStyle = 'rgba(13, 13, 16, 0.78)';
        for (var k = 0; k < 44; k++) {
          var ang = (Math.PI * 2 * k) / 44 + (panelIdx * 0.13);
          var jitter = ((k * 17) % 5) * 0.04;
          var rIn = innerR * (0.95 + jitter);
          var spread = 0.018 + ((k % 3) * 0.008);
          c.beginPath();
          c.moveTo(mcx + Math.cos(ang) * rIn, mcy + Math.sin(ang) * rIn);
          c.lineTo(mcx + Math.cos(ang - spread) * outerR, mcy + Math.sin(ang - spread) * outerR);
          c.lineTo(mcx + Math.cos(ang + spread) * outerR, mcy + Math.sin(ang + spread) * outerR);
          c.closePath();
          c.fill();
        }
      }
      c.restore();
    } else if (style === 'noir') {
      // Overhead amber spotlight cone + Venetian blinds + slanted rain
      c.save();
      var spot = c.createRadialGradient(x + w * 0.52, y + h * 0.12, 12, x + w * 0.52, y + h * 0.55, w * 0.76);
      spot.addColorStop(0, 'rgba(245, 158, 11, 0.34)');
      spot.addColorStop(0.55, 'rgba(245, 158, 11, 0.09)');
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = spot;
      c.fillRect(x, y, w, h);

      c.fillStyle = 'rgba(245, 200, 110, 0.075)';
      for (var b = 0; b < 8; b++) {
        var by = y + b * (h / 7.5) - 10;
        c.beginPath();
        c.moveTo(x - 20, by);
        c.lineTo(x + w + 20, by + 48);
        c.lineTo(x + w + 20, by + 64);
        c.lineTo(x - 20, by + 16);
        c.closePath();
        c.fill();
      }

      c.strokeStyle = 'rgba(244, 234, 210, 0.15)';
      c.lineWidth = 1.1;
      for (var rn = 0; rn < 34; rn++) {
        var rx = x + ((rn * 73 + panelIdx * 41) % Math.max(10, Math.floor(w)));
        var ry = y + ((rn * 53 + panelIdx * 29) % Math.max(10, Math.floor(h)));
        c.beginPath();
        c.moveTo(rx, ry);
        c.lineTo(rx - 10, ry + 28);
        c.stroke();
      }
      c.restore();
    } else if (style === 'cyberpunk') {
      // Atmospheric neon horizon glow + synthwave perspective floor grid
      c.save();
      var horizonY = y + h * 0.62;
      var glow = c.createRadialGradient(x + w * 0.5, horizonY, 10, x + w * 0.5, horizonY, w * 0.65);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.30)');
      glow.addColorStop(0.5, 'rgba(168, 85, 247, 0.12)');
      glow.addColorStop(1, 'rgba(8, 12, 31, 0)');
      c.fillStyle = glow;
      c.fillRect(x, y, w, h);

      c.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      c.lineWidth = 1;
      for (var gy = 0; gy <= 6; gy++) {
        var t = gy / 6;
        var py = horizonY + t * t * (h * 0.38);
        c.beginPath();
        c.moveTo(x, py);
        c.lineTo(x + w, py);
        c.stroke();
      }
      for (var gx = -5; gx <= 5; gx++) {
        c.beginPath();
        c.moveTo(x + w * 0.5 + gx * (w * 0.045), horizonY);
        c.lineTo(x + w * 0.5 + gx * (w * 0.22), y + h);
        c.stroke();
      }
      c.restore();
    }

    drawSettingArchitecture(c, x, y, w, h, style, setting, pal);

    if (style === 'cyberpunk') {
      // Subtle scanlines + HUD corner brackets
      c.save();
      c.fillStyle = 'rgba(56, 189, 248, 0.045)';
      for (var sy = y; sy < y + h; sy += 5) {
        c.fillRect(x, sy, w, 1.5);
      }
      c.strokeStyle = 'rgba(255, 219, 77, 0.72)';
      c.lineWidth = 2;
      var br = 14;
      c.beginPath();
      c.moveTo(x + 8, y + 8 + br); c.lineTo(x + 8, y + 8); c.lineTo(x + 8 + br, y + 8);
      c.moveTo(x + w - 8 - br, y + 8); c.lineTo(x + w - 8, y + 8); c.lineTo(x + w - 8, y + 8 + br);
      c.moveTo(x + 8, y + h - 8 - br); c.lineTo(x + 8, y + h - 8); c.lineTo(x + 8 + br, y + h - 8);
      c.moveTo(x + w - 8 - br, y + h - 8); c.lineTo(x + w - 8, y + h - 8); c.lineTo(x + w - 8, y + h - 8 - br);
      c.stroke();
      c.restore();
    }
  }

  function drawSettingArchitecture(c, x, y, w, h, style, setting, pal) {
    c.save();
    var ink = style === 'manga' ? 'rgba(18, 18, 22, 0.22)' : 'rgba(6, 7, 14, 0.52)';
    var line = style === 'cyberpunk'
      ? 'rgba(56, 189, 248, 0.52)'
      : style === 'noir'
        ? 'rgba(245, 158, 11, 0.36)'
        : style === 'manga'
          ? 'rgba(13, 13, 16, 0.45)'
          : 'rgba(17, 17, 20, 0.36)';
    var glowCol = style === 'cyberpunk'
      ? 'rgba(255, 219, 77, 0.28)'
      : style === 'noir'
        ? 'rgba(245, 158, 11, 0.26)'
        : style === 'manga'
          ? 'rgba(255, 255, 255, 0.55)'
          : 'rgba(255, 248, 214, 0.34)';

    if (setting === 'gaming_room') {
      // LED wall hexes + dual ultrawide gaming monitors + desk line
      c.strokeStyle = line;
      c.lineWidth = 1.6;
      for (var hx = 0; hx < 4; hx++) {
        hexPath(c, x + w * (0.18 + hx * 0.21), y + h * 0.28 + (hx % 2) * 18, 20);
        c.stroke();
      }
      var monY = y + h * 0.56;
      var monW = w * 0.36;
      var monH = h * 0.22;
      c.fillStyle = ink;
      roundRectPath(c, x + w * 0.1, monY, monW, monH, 6);
      c.fill();
      c.stroke();
      roundRectPath(c, x + w * 0.54, monY, monW, monH, 6);
      c.fill();
      c.stroke();
      c.fillStyle = glowCol;
      c.fillRect(x + w * 0.12, monY + 6, monW - 14, monH - 16);
      c.fillRect(x + w * 0.56, monY + 6, monW - 14, monH - 16);
      c.fillStyle = ink;
      c.fillRect(x, y + h * 0.81, w, h * 0.19);
    } else if (setting === 'voice_call') {
      // Equalizer waveform bars & concentric voice rings
      var midY = y + h * 0.52;
      var bars = 26;
      var step = (w - 40) / bars;
      c.fillStyle = glowCol;
      for (var i = 0; i < bars; i++) {
        var amp = (Math.sin(i * 0.75) * 0.5 + 0.55) * h * 0.24;
        c.fillRect(x + 20 + i * step, midY - amp / 2, Math.max(4, step * 0.52), amp);
      }
      c.strokeStyle = line;
      c.lineWidth = 1.6;
      for (var ring = 1; ring <= 3; ring++) {
        c.beginPath();
        c.arc(x + w * 0.5, midY, ring * Math.min(w, h) * 0.14, 0, Math.PI * 2);
        c.stroke();
      }
    } else if (setting === 'boss_fight') {
      // Looming horned boss silhouette + cracked arena pillars + top boss HP bar
      var bcx = x + w * 0.5;
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(bcx - w * 0.26, y + h);
      c.lineTo(bcx - w * 0.2, y + h * 0.38);
      c.lineTo(bcx - w * 0.3, y + h * 0.2);
      c.lineTo(bcx - w * 0.1, y + h * 0.32);
      c.lineTo(bcx, y + h * 0.24);
      c.lineTo(bcx + w * 0.1, y + h * 0.32);
      c.lineTo(bcx + w * 0.3, y + h * 0.2);
      c.lineTo(bcx + w * 0.2, y + h * 0.38);
      c.lineTo(bcx + w * 0.26, y + h);
      c.closePath();
      c.fill();
      // Glowing boss eyes
      c.fillStyle = style === 'manga' ? '#ffffff' : pal.accentAlt;
      c.beginPath();
      c.ellipse(bcx - w * 0.055, y + h * 0.42, 11, 5, 0.2, 0, Math.PI * 2);
      c.ellipse(bcx + w * 0.055, y + h * 0.42, 11, 5, -0.2, 0, Math.PI * 2);
      c.fill();
      // Arena side pillars
      c.fillStyle = ink;
      c.fillRect(x + 12, y + h * 0.34, w * 0.08, h * 0.66);
      c.fillRect(x + w - 12 - w * 0.08, y + h * 0.34, w * 0.08, h * 0.66);
    } else if (setting === 'rooftop' || setting === 'street_night') {
      // City skyline towers + moon/streetlamps
      c.fillStyle = glowCol;
      c.beginPath();
      c.arc(x + w * 0.78, y + h * 0.24, Math.min(w, h) * 0.085, 0, Math.PI * 2);
      c.fill();
      var towers = [0.34, 0.52, 0.28, 0.6, 0.42, 0.56, 0.36, 0.48];
      var tw = w / towers.length;
      for (var t = 0; t < towers.length; t++) {
        var th = h * towers[t];
        var tx = x + t * tw;
        var ty = y + h - th;
        c.fillStyle = ink;
        c.fillRect(tx + 2, ty, tw - 4, th);
        c.strokeStyle = line;
        c.lineWidth = 1.2;
        c.strokeRect(tx + 2, ty, tw - 4, th);
        c.fillStyle = glowCol;
        for (var wy = ty + 14; wy < y + h - 40; wy += 20) {
          for (var wx = tx + 9; wx < tx + tw - 12; wx += 14) {
            if ((wx + wy + t) % 3 !== 0) {
              c.fillRect(wx, wy, 7, 9);
            }
          }
        }
      }
      if (setting === 'rooftop') {
        c.strokeStyle = line;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(x, y + h * 0.79);
        c.lineTo(x + w, y + h * 0.79);
        c.stroke();
      }
    } else if (setting === 'bar') {
      // Hanging pendant lights + arched back bar shelf with bottles
      c.strokeStyle = line;
      c.lineWidth = 2;
      for (var l = 0; l < 3; l++) {
        var lx = x + w * (0.22 + l * 0.28);
        c.beginPath();
        c.moveTo(lx, y);
        c.lineTo(lx, y + h * 0.26);
        c.stroke();
        c.fillStyle = ink;
        c.beginPath();
        c.arc(lx, y + h * 0.28, 16, Math.PI, 0);
        c.fill();
        c.fillStyle = glowCol;
        c.beginPath();
        c.moveTo(lx - 14, y + h * 0.28);
        c.lineTo(lx + 14, y + h * 0.28);
        c.lineTo(lx + 42, y + h * 0.72);
        c.lineTo(lx - 42, y + h * 0.72);
        c.closePath();
        c.fill();
      }
      c.fillStyle = ink;
      c.fillRect(x, y + h * 0.72, w, h * 0.28);
    } else if (setting === 'office') {
      // Tall blinds windows + wall clock + server rack stripes
      c.strokeStyle = line;
      c.lineWidth = 1.6;
      c.strokeRect(x + w * 0.08, y + h * 0.14, w * 0.36, h * 0.52);
      c.strokeRect(x + w * 0.56, y + h * 0.14, w * 0.36, h * 0.52);
      for (var sl = 1; sl < 7; sl++) {
        var sly = y + h * 0.14 + sl * (h * 0.52 / 7);
        c.beginPath();
        c.moveTo(x + w * 0.08, sly);
        c.lineTo(x + w * 0.44, sly);
        c.moveTo(x + w * 0.56, sly);
        c.lineTo(x + w * 0.92, sly);
        c.stroke();
      }
      c.fillStyle = ink;
      c.fillRect(x, y + h * 0.78, w, h * 0.22);
    } else if (setting === 'dungeon') {
      // Stone archway + iron bars + twin wall torch glows
      c.fillStyle = ink;
      c.fillRect(x, y, w * 0.12, h);
      c.fillRect(x + w * 0.88, y, w * 0.12, h);
      c.beginPath();
      c.arc(x + w * 0.5, y + h * 0.48, w * 0.38, Math.PI, 0);
      c.lineTo(x + w * 0.88, y);
      c.lineTo(x + w * 0.12, y);
      c.closePath();
      c.fill();
      c.strokeStyle = line;
      c.lineWidth = 2;
      for (var bar = 1; bar <= 5; bar++) {
        var bx = x + w * (0.14 + bar * 0.12);
        c.beginPath();
        c.moveTo(bx, y + h * 0.15);
        c.lineTo(bx, y + h * 0.85);
        c.stroke();
      }
      c.fillStyle = glowCol;
      c.beginPath();
      c.arc(x + w * 0.14, y + h * 0.44, 24, 0, Math.PI * 2);
      c.arc(x + w * 0.86, y + h * 0.44, 24, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  /* ── Full-Bleed Manga / AI Raster Artwork Renderer + Real-Time Style Color Grading ── */
  function drawPanelArtwork(c, x, y, w, h, img, style, cameraCrop, panelIdx, hasIntenseMood) {
    var iw = img.naturalWidth || 760;
    var ih = img.naturalHeight || 570;
    var crop = cameraCrop || 'full';
    var baseScale = Math.max(w / iw, h / ih);
    var zoom = 1.02;
    var rot = 0;

    if (crop === 'closeup') zoom = 1.13;
    else if (crop === 'zoom_left' || crop === 'zoom_right') zoom = 1.14;
    else if (crop === 'tilt') {
      zoom = 1.15;
      rot = panelIdx % 2 === 0 ? -0.038 : 0.038;
    }

    var drawW = iw * baseScale * zoom;
    var drawH = ih * baseScale * zoom;
    var extraW = Math.max(0, drawW - w);
    var extraH = Math.max(0, drawH - h);
    var offX = 0;
    var offY = 0;

    if (crop === 'zoom_left') offX = extraW * 0.42;
    else if (crop === 'zoom_right') offX = -extraW * 0.42;
    else if (crop === 'closeup') offY = extraH * 0.14;

    if (offX > extraW / 2) offX = extraW / 2;
    if (offX < -extraW / 2) offX = -extraW / 2;
    if (offY > extraH / 2) offY = extraH / 2;
    if (offY < -extraH / 2) offY = -extraH / 2;

    c.save();
    c.translate(x + w / 2, y + h / 2);
    if (rot !== 0) c.rotate(rot);

    var filterStr = 'none';
    if (style === 'manga') filterStr = 'contrast(1.12) brightness(1.02)';
    else if (style === 'noir') filterStr = 'grayscale(1) contrast(1.22) brightness(0.92)';
    else if (style === 'cyberpunk') filterStr = 'contrast(1.16) brightness(0.95)';
    else if (style === 'classic') filterStr = 'contrast(1.08) brightness(1.03) sepia(0.16)';

    if ('filter' in c) c.filter = filterStr;
    c.drawImage(img, -drawW / 2 + offX, -drawH / 2 + offY, drawW, drawH);
    if ('filter' in c) c.filter = 'none';
    c.restore();

    // Per-Style Real-Time Graphic Novel Color Grading & Atmospheric Effects
    c.save();
    if (style === 'manga') {
      if (hasIntenseMood) {
        // Subtle radial ink speedlines strictly around outer panel corners
        var mcx = x + w * 0.5;
        var mcy = y + h * 0.48;
        var outerR = Math.hypot(w, h) * 0.78;
        var innerR = Math.min(w, h) * 0.46;
        c.fillStyle = 'rgba(13, 13, 16, 0.46)';
        for (var k = 0; k < 36; k++) {
          var ang = (Math.PI * 2 * k) / 36 + (panelIdx * 0.17);
          var rIn = innerR * (0.94 + ((k * 11) % 5) * 0.045);
          var spread = 0.014 + ((k % 3) * 0.005);
          c.beginPath();
          c.moveTo(mcx + Math.cos(ang) * rIn, mcy + Math.sin(ang) * rIn);
          c.lineTo(mcx + Math.cos(ang - spread) * outerR, mcy + Math.sin(ang - spread) * outerR);
          c.lineTo(mcx + Math.cos(ang + spread) * outerR, mcy + Math.sin(ang + spread) * outerR);
          c.closePath();
          c.fill();
        }
      }
    } else if (style === 'noir') {
      // Warm sepia/amber duotone multiply wash
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = 'rgba(217, 119, 6, 0.24)';
      c.fillRect(x, y, w, h);

      // Subtle warm amber key glow
      c.globalCompositeOperation = 'screen';
      var nGlow = c.createRadialGradient(x + w * 0.52, y + h * 0.22, 12, x + w * 0.52, y + h * 0.5, w * 0.72);
      nGlow.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
      nGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = nGlow;
      c.fillRect(x, y, w, h);

      // Dark moody vignette
      c.globalCompositeOperation = 'source-over';
      var nVig = c.createRadialGradient(x + w * 0.5, y + h * 0.48, Math.min(w, h) * 0.25, x + w * 0.5, y + h * 0.5, Math.hypot(w, h) * 0.58);
      nVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      nVig.addColorStop(1, 'rgba(5, 5, 9, 0.64)');
      c.fillStyle = nVig;
      c.fillRect(x, y, w, h);

      // Subtle diagonal rain streaks
      c.strokeStyle = 'rgba(254, 243, 199, 0.17)';
      c.lineWidth = 1.1;
      for (var rn = 0; rn < 30; rn++) {
        var rx = x + ((rn * 79 + panelIdx * 43) % Math.max(12, Math.floor(w)));
        var ry = y + ((rn * 59 + panelIdx * 31) % Math.max(12, Math.floor(h)));
        c.beginPath();
        c.moveTo(rx, ry);
        c.lineTo(rx - 9, ry + 26);
        c.stroke();
      }
    } else if (style === 'cyberpunk') {
      // Deep indigo shadow lift + cyan & solar gold duotone wash
      c.globalCompositeOperation = 'multiply';
      var cDeep = c.createLinearGradient(x, y, x + w, y + h);
      c.fillStyle = cDeep;
      cDeep.addColorStop(0, 'rgba(30, 27, 75, 0.40)');
      cDeep.addColorStop(1, 'rgba(12, 74, 110, 0.34)');
      c.fillRect(x, y, w, h);

      c.globalCompositeOperation = 'screen';
      var cDuo = c.createLinearGradient(x, y, x + w, y + h);
      cDuo.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      cDuo.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
      cDuo.addColorStop(1, 'rgba(255, 219, 77, 0.24)');
      c.fillStyle = cDuo;
      c.fillRect(x, y, w, h);

      c.globalCompositeOperation = 'overlay';
      var cOv = c.createLinearGradient(x, y + h, x + w, y);
      cOv.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      cOv.addColorStop(1, 'rgba(255, 219, 77, 0.16)');
      c.fillStyle = cOv;
      c.fillRect(x, y, w, h);

      // Subtle CRT scanlines + HUD chamfered corner brackets
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = 'rgba(56, 189, 248, 0.065)';
      for (var sy = y; sy < y + h; sy += 5) {
        c.fillRect(x, sy, w, 1.4);
      }
      c.strokeStyle = 'rgba(255, 219, 77, 0.85)';
      c.lineWidth = 2.2;
      var br = 15;
      c.beginPath();
      c.moveTo(x + 8, y + 8 + br); c.lineTo(x + 8, y + 8); c.lineTo(x + 8 + br, y + 8);
      c.moveTo(x + w - 8 - br, y + 8); c.lineTo(x + w - 8, y + 8); c.lineTo(x + w - 8, y + 8 + br);
      c.moveTo(x + 8, y + h - 8 - br); c.lineTo(x + 8, y + h - 8); c.lineTo(x + 8 + br, y + h - 8);
      c.moveTo(x + w - 8 - br, y + h - 8); c.lineTo(x + w - 8, y + h - 8); c.lineTo(x + w - 8, y + h - 8 - br);
      c.stroke();
    } else if (style === 'classic') {
      // Warm vintage paper wash + cobalt/amber graphic print overlay
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = 'rgba(254, 240, 199, 0.22)';
      c.fillRect(x, y, w, h);

      c.globalCompositeOperation = 'overlay';
      var clGrad = c.createLinearGradient(x, y, x + w, y + h);
      clGrad.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
      clGrad.addColorStop(0.5, 'rgba(254, 240, 199, 0.06)');
      clGrad.addColorStop(1, 'rgba(245, 158, 11, 0.24)');
      c.fillStyle = clGrad;
      c.fillRect(x, y, w, h);

      c.globalCompositeOperation = 'source-over';
      var clDots = getHalftonePattern(c, 'classic-art-dots', 'rgba(17, 17, 20, 0.06)', 12, 1.4);
      if (clDots) {
        c.fillStyle = clDots;
        c.fillRect(x, y, w, h);
      }
    }

    // Gentle bottom readability lift behind corner medallions & lower bubble
    c.globalCompositeOperation = 'source-over';
    var botGrad = c.createLinearGradient(x, y + h * 0.80, x, y + h);
    botGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    botGrad.addColorStop(1, style === 'manga' ? 'rgba(9, 9, 12, 0.26)' : 'rgba(6, 7, 12, 0.38)');
    c.fillStyle = botGrad;
    c.fillRect(x, y + h * 0.80, w, h * 0.20);
    c.restore();
  }

  /* ── Sleek Persona-5 / Manga Reaction Cut-In Speaker Medallion (Bottom Corner, 85%+ Clear Art!) ── */
  function drawSpeakerCutInBadge(c, charSpec, member, cx, cy, r, style, pal, compact, corner) {
    var seed = hashStr(member.name || 'actor');
    var ink = style === 'cyberpunk' ? '#070a18' : '#0d0d10';
    var rim = style === 'manga'
      ? '#0d0d10'
      : style === 'noir'
        ? '#f59e0b'
        : style === 'cyberpunk'
          ? (seed % 2 === 0 ? '#38bdf8' : '#ffdb4d')
          : (member.accentColor || '#ffdb4d');

    c.save();

    // 1) Hard offset comic drop shadow
    c.fillStyle = style === 'cyberpunk' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(0, 0, 0, 0.65)';
    if (style === 'cyberpunk') {
      hexPath(c, cx + 3, cy + 3, r + 3);
      c.fill();
    } else {
      c.beginPath();
      c.arc(cx + 3, cy + 3, r + 3.5, 0, Math.PI * 2);
      c.fill();
    }

    // 2) Outer white/ink contrast halo so medallion pops off both bright & dark manga plates
    if (style === 'cyberpunk') {
      hexPath(c, cx, cy, r + 3);
      c.fillStyle = ink;
      c.fill();
    } else {
      c.beginPath();
      c.arc(cx, cy, r + 4.5, 0, Math.PI * 2);
      c.fillStyle = style === 'manga' ? '#ffffff' : ink;
      c.fill();
    }

    // 3) Clipped Avatar / Stylized Monogram Medallion
    c.save();
    if (style === 'cyberpunk') {
      hexPath(c, cx, cy, r);
    } else {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
    }
    c.clip();

    var styledImg = member.avatarUrl ? getStylizedAvatarCanvas(member.avatarUrl, style) : null;
    if (styledImg) {
      c.drawImage(styledImg, cx - r, cy - r, r * 2, r * 2);
    } else {
      var pg = c.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r * 1.15);
      if (style === 'manga') {
        pg.addColorStop(0, '#f4f4f5');
        pg.addColorStop(1, '#27272a');
      } else if (style === 'noir') {
        pg.addColorStop(0, '#d97706');
        pg.addColorStop(1, '#18181b');
      } else {
        pg.addColorStop(0, member.accentColor || '#ffdb4d');
        pg.addColorStop(1, '#121526');
      }
      c.fillStyle = pg;
      c.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Diagonal comic sheen band
      c.fillStyle = 'rgba(255, 255, 255, 0.16)';
      c.beginPath();
      c.moveTo(cx - r, cy - r * 0.2);
      c.lineTo(cx + r, cy - r * 0.85);
      c.lineTo(cx + r, cy - r * 0.42);
      c.lineTo(cx - r, cy + r * 0.22);
      c.closePath();
      c.fill();

      c.fillStyle = style === 'manga' ? '#09090b' : '#ffffff';
      c.font = '800 ' + Math.round(r * 0.74) + 'px Unbounded, Manrope, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(initialsOf(member.name), cx, cy + 1);
    }
    c.restore();

    // 4) Crisp 3px Ink / Accent Frame around Medallion
    if (style === 'cyberpunk') {
      hexPath(c, cx, cy, r);
      c.strokeStyle = rim;
      c.lineWidth = 3;
      c.stroke();
    } else {
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.strokeStyle = style === 'manga' ? '#0d0d10' : rim;
      c.lineWidth = 3;
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, r + 2.6, 0, Math.PI * 2);
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
    }

    // 5) Crisp Miniature Vector Mood Reaction FX on Upper-Inward Medallion Edge
    drawMoodVectorFx(c, charSpec.mood, cx, cy, r * 0.96, style, pal, corner === 'right' ? -1 : 1);

    // 6) Sleek Persona-5 / Manga Skewed Name Ribbon tucked neatly beneath medallion
    var badgeLabel = String(member.name || charSpec.name || 'ИГРОК').toUpperCase().slice(0, 14);
    var fontSize = compact ? 9.5 : 10.5;
    c.font = '800 ' + fontSize + 'px Manrope, Inter, sans-serif';
    var tw = c.measureText(badgeLabel).width;
    var bw = Math.max(r * 1.9, Math.min(r * 3.1, tw + 16));
    var bh = compact ? 17 : 19;
    var bx = cx - bw / 2;
    var by = cy + r - (compact ? 4 : 5);
    var skew = 5;

    // Ribbon shadow
    c.fillStyle = 'rgba(0, 0, 0, 0.65)';
    c.beginPath();
    c.moveTo(bx + skew + 2, by + 2);
    c.lineTo(bx + bw + 2, by + 2);
    c.lineTo(bx + bw - skew + 2, by + bh + 2);
    c.lineTo(bx + 2, by + bh + 2);
    c.closePath();
    c.fill();

    // Ribbon fill + stroke
    c.beginPath();
    c.moveTo(bx + skew, by);
    c.lineTo(bx + bw, by);
    c.lineTo(bx + bw - skew, by + bh);
    c.lineTo(bx, by + bh);
    c.closePath();
    c.fillStyle = style === 'manga' ? '#0d0d10' : style === 'noir' ? '#121218' : '#09090d';
    c.fill();
    c.strokeStyle = style === 'manga' ? '#ffffff' : rim;
    c.lineWidth = 1.8;
    c.stroke();

    c.fillStyle = style === 'noir' ? '#f6ecd4' : '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(badgeLabel, cx, by + bh / 2 + 0.5, bw - 12);

    c.restore();
  }

  function drawMoodVectorFx(c, mood, cx, hy, r, style, pal, sideDir) {
    c.save();
    var dir = sideDir === -1 ? -1 : 1;
    var rx = cx + dir * r * 0.86;
    var ry = hy - r * 0.72;
    var ink = '#0d0d10';

    if (mood === 'rage') {
      // Classic manga cross-vein anger mark
      var vSize = r * 0.28;
      c.strokeStyle = ink;
      c.lineWidth = 5.2;
      c.lineCap = 'round';
      for (var pass = 0; pass < 2; pass++) {
        if (pass === 1) {
          c.strokeStyle = style === 'manga' ? '#ffffff' : '#ef4444';
          c.lineWidth = 2.6;
        }
        c.beginPath();
        c.moveTo(rx - vSize, ry - vSize * 0.35);
        c.quadraticCurveTo(rx - vSize * 0.2, ry - vSize * 0.2, rx - vSize * 0.35, ry - vSize);
        c.moveTo(rx + vSize, ry - vSize * 0.35);
        c.quadraticCurveTo(rx + vSize * 0.2, ry - vSize * 0.2, rx + vSize * 0.35, ry - vSize);
        c.moveTo(rx - vSize, ry + vSize * 0.35);
        c.quadraticCurveTo(rx - vSize * 0.2, ry + vSize * 0.2, rx - vSize * 0.35, ry + vSize);
        c.moveTo(rx + vSize, ry + vSize * 0.35);
        c.quadraticCurveTo(rx + vSize * 0.2, ry + vSize * 0.2, rx + vSize * 0.35, ry + vSize);
        c.stroke();
      }
    } else if (mood === 'shock') {
      // Sharp radial exclamation bolts around upper-inward edge
      c.strokeStyle = style === 'manga' ? '#0d0d10' : pal.accent;
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      var angles = dir === 1 ? [-1.1, -0.65, -0.2] : [-Math.PI + 0.2, -Math.PI + 0.65, -Math.PI + 1.1];
      for (var a = 0; a < angles.length; a++) {
        var ang = angles[a];
        c.beginPath();
        c.moveTo(cx + Math.cos(ang) * (r * 1.14), hy + Math.sin(ang) * (r * 1.14));
        c.lineTo(cx + Math.cos(ang) * (r * 1.48), hy + Math.sin(ang) * (r * 1.48));
        c.stroke();
      }
    } else if (mood === 'sad') {
      // Classic manga oversized sweat drop
      var dx = rx + dir * 2;
      var dy = ry + r * 0.22;
      var dh = r * 0.44;
      c.beginPath();
      c.moveTo(dx, dy - dh * 0.55);
      c.bezierCurveTo(dx + dh * 0.42, dy + dh * 0.1, dx + dh * 0.38, dy + dh * 0.55, dx, dy + dh * 0.55);
      c.bezierCurveTo(dx - dh * 0.38, dy + dh * 0.55, dx - dh * 0.42, dy + dh * 0.1, dx, dy - dh * 0.55);
      c.closePath();
      c.fillStyle = style === 'manga' ? '#ffffff' : '#38bdf8';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.4;
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.beginPath();
      c.ellipse(dx - dh * 0.1, dy + dh * 0.16, dh * 0.08, dh * 0.16, -0.2, 0, Math.PI * 2);
      c.fill();
    } else if (mood === 'smug' || mood === 'cool') {
      // 4-point sharp anime glint star
      var gx = rx;
      var gy = ry;
      var gs = r * 0.34;
      c.beginPath();
      c.moveTo(gx, gy - gs);
      c.quadraticCurveTo(gx + gs * 0.16, gy - gs * 0.16, gx + gs, gy);
      c.quadraticCurveTo(gx + gs * 0.16, gy + gs * 0.16, gx, gy + gs);
      c.quadraticCurveTo(gx - gs * 0.16, gy + gs * 0.16, gx - gs, gy);
      c.quadraticCurveTo(gx - gs * 0.16, gy - gs * 0.16, gx, gy - gs);
      c.closePath();
      c.fillStyle = style === 'manga' ? '#ffffff' : '#ffdb4d';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.2;
      c.stroke();

      if (mood === 'cool') {
        // Sleek vector shades silhouette badge near top of medallion
        var sw = r * 0.68;
        var sh = r * 0.22;
        var sy = hy - r * 0.18;
        c.fillStyle = '#09090d';
        c.strokeStyle = style === 'cyberpunk' ? '#38bdf8' : '#ffdb4d';
        c.lineWidth = 1.6;
        roundRectPath(c, cx - sw, sy, sw * 0.88, sh, 3);
        c.fill();
        c.stroke();
        roundRectPath(c, cx + sw * 0.12, sy, sw * 0.88, sh, 3);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(cx - sw * 0.12, sy + sh * 0.35);
        c.lineTo(cx + sw * 0.12, sy + sh * 0.35);
        c.stroke();
      }
    } else if (mood === 'laugh') {
      // Dynamic joy sparkle arcs on both sides
      c.strokeStyle = style === 'manga' ? '#0d0d10' : '#ffdb4d';
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      for (var side = -1; side <= 1; side += 2) {
        c.beginPath();
        c.arc(cx + side * r * 1.18, hy - r * 0.25, r * 0.24, side < 0 ? 2.1 : -0.9, side < 0 ? 4.1 : 1.0);
        c.stroke();
      }
    } else if (mood === 'dead') {
      // Dizzy comic halo + twin X knockout badge
      var haloY = hy - r * 1.16;
      c.strokeStyle = style === 'manga' ? '#0d0d10' : '#ffdb4d';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(cx, haloY, r * 0.48, r * 0.13, -0.08, 0, Math.PI * 2);
      c.stroke();

      var bx = rx;
      var by = ry + r * 0.1;
      var br = r * 0.26;
      c.beginPath();
      c.arc(bx, by, br, 0, Math.PI * 2);
      c.fillStyle = style === 'manga' ? '#ffffff' : '#181822';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.2;
      c.stroke();
      c.strokeStyle = style === 'manga' ? '#0d0d10' : '#fb7185';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(bx - br * 0.45, by - br * 0.45); c.lineTo(bx + br * 0.45, by + br * 0.45);
      c.moveTo(bx + br * 0.45, by - br * 0.45); c.lineTo(bx - br * 0.45, by + br * 0.45);
      c.stroke();
    }
    c.restore();
  }

  /* ── Comic Caption Box (Top-Left Narrator Box, clear of top-left 01..04 index tab) ── */
  function drawCaptionBox(c, x, y, panelW, text, style, pal, compact) {
    var clean = String(text || '').trim();
    if (!clean) return y + (compact ? 14 : 18);

    var fontSize = compact ? 11 : 12.5;
    c.save();
    c.font = '800 ' + fontSize + 'px Manrope, Inter, sans-serif';
    var padX = compact ? 8 : 11;
    var padY = compact ? 5 : 6;
    var leftOffset = compact ? 28 : 34;
    var maxTextW = panelW * (compact ? 0.64 : 0.60) - padX * 2;
    var lines = wrapLines(c, clean, maxTextW, 2);
    if (lines.length === 0) {
      c.restore();
      return y + 14;
    }

    var widest = 0;
    for (var i = 0; i < lines.length; i++) {
      var mw = c.measureText(lines[i]).width;
      if (mw > widest) widest = mw;
    }
    var lineH = fontSize * 1.24;
    var boxW = Math.min(panelW - leftOffset - 16, widest + padX * 2);
    var boxH = lines.length * lineH + padY * 2;
    var bx = x + leftOffset;
    var by = y + (compact ? 9 : 11);

    // Hard comic offset drop shadow
    c.fillStyle = style === 'cyberpunk' ? 'rgba(56, 189, 248, 0.32)' : 'rgba(0, 0, 0, 0.72)';
    c.fillRect(bx + 3, by + 3, boxW, boxH);

    if (style === 'cyberpunk') {
      var ch = 7;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx + boxW - ch, by);
      c.lineTo(bx + boxW, by + ch);
      c.lineTo(bx + boxW, by + boxH);
      c.lineTo(bx + ch, by + boxH);
      c.lineTo(bx, by + boxH - ch);
      c.closePath();
      c.fillStyle = pal.captionBg;
      c.fill();
      c.strokeStyle = pal.captionBorder;
      c.lineWidth = 2;
      c.stroke();
    } else {
      c.fillStyle = pal.captionBg;
      c.fillRect(bx, by, boxW, boxH);
      c.strokeStyle = pal.captionBorder;
      c.lineWidth = 2.4;
      c.strokeRect(bx, by, boxW, boxH);
      if (style === 'manga') {
        c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        c.lineWidth = 1;
        c.strokeRect(bx + 3, by + 3, boxW - 6, boxH - 6);
      }
    }

    c.fillStyle = pal.captionInk;
    c.textAlign = 'left';
    c.textBaseline = 'top';
    for (var l = 0; l < lines.length; l++) {
      c.fillText(lines[l], bx + padX, by + padY + l * lineH);
    }
    c.restore();
    return by + boxH;
  }

  /* ── Smart Speech / Shout / Thought Bubble Renderer (Supports Left / Right / Bottom Tails) ── */
  function drawComicBubble(c, opts) {
    var text = String(opts.text || '').trim();
    if (!text) return;

    var bubbleType = opts.bubbleType || 'speech';
    var tailSide = opts.tailSide || 'bottom';
    var style = opts.style;
    var pal = opts.pal;
    var compact = opts.compact;
    var maxW = Math.max(96, opts.maxW);
    var maxH = Math.max(46, opts.maxH);

    c.save();
    var fontSize = compact ? 12 : 14.5;
    if (bubbleType === 'shout') fontSize += 0.5;
    var weight = bubbleType === 'shout' ? '800' : '700';
    var padX = compact ? 11 : 14;
    var padY = compact ? 7 : 10;
    var lines = [];
    var lineH = fontSize * 1.24;

    while (fontSize >= (compact ? 9.5 : 11.5)) {
      c.font = weight + ' ' + fontSize + 'px Manrope, Inter, sans-serif';
      lineH = fontSize * 1.24;
      lines = wrapLines(c, text, maxW - padX * 2, 4);
      var neededH = lines.length * lineH + padY * 2;
      if (neededH <= maxH) break;
      fontSize -= 1;
    }

    var widest = 0;
    for (var i = 0; i < lines.length; i++) {
      var mw = c.measureText(lines[i]).width;
      if (mw > widest) widest = mw;
    }

    var bw = Math.max(compact ? 84 : 112, Math.min(maxW, widest + padX * 2));
    var bh = Math.min(maxH, lines.length * lineH + padY * 2);

    var bx;
    if (opts.align === 'left') bx = opts.minX;
    else if (opts.align === 'right') bx = opts.maxX - bw;
    else bx = opts.anchorX - bw / 2;
    if (bx < opts.minX) bx = opts.minX;
    if (bx + bw > opts.maxX) bx = opts.maxX - bw;

    var by = opts.alignBottom ? opts.maxBottomY - bh : opts.topY;
    if (by + bh > opts.maxBottomY) by = opts.maxBottomY - bh;
    if (by < opts.minTopY) by = opts.minTopY;

    var tailTargetX = opts.speakerX;
    var tailTargetY = opts.speakerY;
    var tailBaseX = Math.max(bx + 20, Math.min(bx + bw - 20, tailTargetX));
    var tailBaseY = by + bh;
    if (tailSide === 'left') {
      tailBaseX = bx;
      tailBaseY = Math.max(by + 16, Math.min(by + bh - 16, tailTargetY));
    } else if (tailSide === 'right') {
      tailBaseX = bx + bw;
      tailBaseY = Math.max(by + 16, Math.min(by + bh - 16, tailTargetY));
    }

    var fillCol = bubbleType === 'shout' && style === 'classic' ? '#fff7d6' : pal.bubbleBg;

    if (bubbleType === 'shout') {
      var scx = bx + bw / 2;
      var scy = by + bh / 2;
      var rxOut = bw * 0.56;
      var ryOut = bh * 0.60;
      var rxIn = bw * 0.47;
      var ryIn = bh * 0.47;
      var pts = 18;

      // Drop shadow
      c.beginPath();
      for (var s = 0; s < pts * 2; s++) {
        var sa = (Math.PI * s) / pts;
        var sx = scx + 4 + Math.cos(sa) * (s % 2 === 0 ? rxOut : rxIn);
        var sy = scy + 4 + Math.sin(sa) * (s % 2 === 0 ? ryOut : ryIn);
        if (s === 0) c.moveTo(sx, sy);
        else c.lineTo(sx, sy);
      }
      c.closePath();
      c.fillStyle = style === 'cyberpunk' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(0, 0, 0, 0.55)';
      c.fill();

      // Tail spike
      c.beginPath();
      if (tailSide === 'left') {
        c.moveTo(tailBaseX + 4, tailBaseY - 9);
        c.lineTo(Math.max(tailTargetX, tailBaseX - 24), tailTargetY);
        c.lineTo(tailBaseX + 4, tailBaseY + 9);
      } else if (tailSide === 'right') {
        c.moveTo(tailBaseX - 4, tailBaseY - 9);
        c.lineTo(Math.min(tailTargetX, tailBaseX + 24), tailTargetY);
        c.lineTo(tailBaseX - 4, tailBaseY + 9);
      } else {
        c.moveTo(tailBaseX - 9, tailBaseY - 4);
        c.lineTo(tailTargetX, Math.min(tailTargetY - 2, tailBaseY + 24));
        c.lineTo(tailBaseX + 9, tailBaseY - 4);
      }
      c.closePath();
      c.fillStyle = fillCol;
      c.fill();
      c.strokeStyle = pal.bubbleBorder;
      c.lineWidth = 2.6;
      c.stroke();

      // Starburst body
      c.beginPath();
      for (var p = 0; p < pts * 2; p++) {
        var pa = (Math.PI * p) / pts;
        var px = scx + Math.cos(pa) * (p % 2 === 0 ? rxOut : rxIn);
        var py = scy + Math.sin(pa) * (p % 2 === 0 ? ryOut : ryIn);
        if (p === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fillStyle = fillCol;
      c.fill();
      c.strokeStyle = pal.bubbleBorder;
      c.lineWidth = 2.8;
      c.stroke();
    } else if (bubbleType === 'thought') {
      var tcx = bx + bw / 2;
      var tcy = by + bh / 2;
      var bumps = 10;

      var dxT = tailTargetX - tailBaseX;
      var dyT = tailTargetY - tailBaseY;
      var dots = [
        { x: tailBaseX + dxT * 0.36, y: tailBaseY + dyT * 0.36, r: compact ? 4.8 : 6 },
        { x: tailBaseX + dxT * 0.72, y: tailBaseY + dyT * 0.72, r: compact ? 3.2 : 4.2 }
      ];
      for (var d = 0; d < dots.length; d++) {
        c.beginPath();
        c.arc(dots[d].x, dots[d].y, dots[d].r, 0, Math.PI * 2);
        c.fillStyle = pal.bubbleBg;
        c.fill();
        c.strokeStyle = pal.bubbleBorder;
        c.lineWidth = 2.2;
        c.stroke();
      }

      c.fillStyle = 'rgba(0, 0, 0, 0.35)';
      roundRectPath(c, bx + 3, by + 3, bw, bh, bh * 0.45);
      c.fill();

      c.fillStyle = pal.bubbleBg;
      c.strokeStyle = pal.bubbleBorder;
      c.lineWidth = 2.6;
      for (var pass = 0; pass < 2; pass++) {
        for (var b = 0; b < bumps; b++) {
          var ba = (Math.PI * 2 * b) / bumps;
          var ex = tcx + Math.cos(ba) * (bw * 0.42);
          var ey = tcy + Math.sin(ba) * (bh * 0.36);
          var er = Math.min(bw, bh) * 0.28;
          c.beginPath();
          c.arc(ex, ey, er, 0, Math.PI * 2);
          if (pass === 0) c.stroke();
          else c.fill();
        }
        if (pass === 1) {
          roundRectPath(c, bx + 4, by + 4, bw - 8, bh - 8, bh * 0.38);
          c.fill();
        }
      }
    } else {
      var radius = Math.min(18, bh * 0.42);

      // Offset shadow
      c.fillStyle = style === 'cyberpunk' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(0, 0, 0, 0.48)';
      roundRectPath(c, bx + 3.5, by + 3.5, bw, bh, radius);
      c.fill();

      // Tail outline + fill
      c.beginPath();
      if (tailSide === 'left') {
        var tipLX = Math.max(tailTargetX, tailBaseX - 22);
        c.moveTo(tailBaseX + 2, tailBaseY - 8);
        c.quadraticCurveTo((tailBaseX + tipLX) * 0.5, tailBaseY - 2, tipLX, tailTargetY);
        c.quadraticCurveTo((tailBaseX + tipLX) * 0.5, tailBaseY + 6, tailBaseX + 2, tailBaseY + 8);
      } else if (tailSide === 'right') {
        var tipRX = Math.min(tailTargetX, tailBaseX + 22);
        c.moveTo(tailBaseX - 2, tailBaseY - 8);
        c.quadraticCurveTo((tailBaseX + tipRX) * 0.5, tailBaseY - 2, tipRX, tailTargetY);
        c.quadraticCurveTo((tailBaseX + tipRX) * 0.5, tailBaseY + 6, tailBaseX - 2, tailBaseY + 8);
      } else {
        var tipBY = Math.min(tailTargetY - 2, tailBaseY + (compact ? 18 : 22));
        c.moveTo(tailBaseX - 8, tailBaseY - 2);
        c.quadraticCurveTo(tailBaseX - 2, (tailBaseY + tipBY) * 0.55, tailTargetX, tipBY);
        c.quadraticCurveTo(tailBaseX + 5, (tailBaseY + tipBY) * 0.55, tailBaseX + 9, tailBaseY - 2);
      }
      c.closePath();
      c.fillStyle = pal.bubbleBg;
      c.fill();
      c.strokeStyle = pal.bubbleBorder;
      c.lineWidth = 2.6;
      c.stroke();

      // Bubble rounded rect
      roundRectPath(c, bx, by, bw, bh, radius);
      c.fillStyle = pal.bubbleBg;
      c.fill();
      c.strokeStyle = pal.bubbleBorder;
      c.lineWidth = 2.6;
      c.stroke();

      // Clean seam patch over tail join
      c.fillStyle = pal.bubbleBg;
      if (tailSide === 'left') {
        c.fillRect(tailBaseX - 1, tailBaseY - 7, 6, 15);
      } else if (tailSide === 'right') {
        c.fillRect(tailBaseX - 5, tailBaseY - 7, 6, 15);
      } else {
        c.fillRect(tailBaseX - 7, tailBaseY - 5, 15, 6);
      }
    }

    // Crisp centered bubble text
    c.fillStyle = pal.bubbleInk;
    c.font = weight + ' ' + fontSize + 'px Manrope, Inter, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    var textBlockH = lines.length * lineH;
    var startY = by + (bh - textBlockH) / 2 + lineH / 2;
    for (var l = 0; l < lines.length; l++) {
      c.fillText(lines[l], bx + bw / 2, startY + l * lineH);
    }
    c.restore();
  }

  /* ── Tilted Comic SFX Lettering ── */
  function drawComicSfx(c, x, y, w, h, sfx, panelIdx, style, pal, compact) {
    var clean = String(sfx || '').trim().toUpperCase();
    if (!clean) return;
    c.save();
    var sx = x + w - (compact ? 64 : 84);
    var sy = y + (compact ? 26 : 34);
    var angle = panelIdx % 2 === 0 ? -0.14 : 0.11;
    var fontSize = compact ? 20 : 28;

    c.translate(sx, sy);
    c.rotate(angle);
    c.font = '800 italic ' + fontSize + 'px Unbounded, Impact, Arial Black, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    // Hard comic 3D drop shadow
    c.fillStyle = pal.sfxShadow;
    c.fillText(clean, 4, 4, w * 0.4);

    // Heavy ink outline
    c.lineJoin = 'round';
    c.strokeStyle = pal.sfxStroke;
    c.lineWidth = compact ? 5 : 6.5;
    c.strokeText(clean, 0, 0, w * 0.4);

    // Bright fill
    c.fillStyle = pal.sfxFill;
    c.fillText(clean, 0, 0, w * 0.4);
    c.restore();
  }

  /* ── Master HD Comic Page Renderer ── */
  var renderQueued = false;
  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(function () {
      renderQueued = false;
      renderComicCanvas();
    });
  }

  function renderComicCanvas() {
    if (!canvas || !ctx) return;

    var script = state.script;
    var style = state.style;
    var isStrip = state.layout === '4x1';
    var W = isStrip ? 1600 : 1200;
    var H = isStrip ? 520 : 1200;

    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    var pagePal = getStylePalette(style, 0);

    // 1) Page stock background
    ctx.fillStyle = pagePal.pageBg;
    ctx.fillRect(0, 0, W, H);

    // Subtle vintage paper/print dot texture on outer margin
    if (style === 'classic' || style === 'manga') {
      var marginPat = getHalftonePattern(ctx, 'page-grain-' + style, 'rgba(0,0,0,0.035)', 10, 1);
      if (marginPat) {
        ctx.fillStyle = marginPat;
        ctx.fillRect(0, 0, W, H);
      }
    }

    var margin = isStrip ? 20 : 28;
    var headerH = isStrip ? 56 : 78;
    var headerY = margin;
    var headerW = W - margin * 2;

    // 2) Comic Issue Masthead Header Strip
    ctx.save();
    ctx.fillStyle = pagePal.headerBg;
    ctx.fillRect(margin, headerY, headerW, headerH);
    ctx.strokeStyle = style === 'cyberpunk' ? '#38bdf8' : pagePal.border;
    ctx.lineWidth = style === 'cyberpunk' ? 2.4 : 3.5;
    ctx.strokeRect(margin, headerY, headerW, headerH);

    // Accent bar on left of header
    ctx.fillStyle = pagePal.headerAccent;
    ctx.fillRect(margin + 4, headerY + 4, 7, headerH - 8);

    // Masthead Title + Subtitle
    var titleText = String(script.title || 'ХРОНИКИ СЕРВЕРА').toUpperCase();
    var subText = String(script.subtitle || 'Giga Comics Forge');
    ctx.fillStyle = pagePal.headerInk;
    ctx.font = '800 ' + (isStrip ? 22 : 30) + 'px Unbounded, Manrope, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText, margin + 24, headerY + headerH * (isStrip ? 0.42 : 0.4), headerW - 290);

    ctx.fillStyle = pagePal.headerSub;
    ctx.font = '600 ' + (isStrip ? 11.5 : 13.5) + 'px Manrope, Inter, sans-serif';
    ctx.fillText(subText, margin + 24, headerY + headerH * (isStrip ? 0.78 : 0.77), headerW - 290);

    // Right Issue Stamp Box
    var stampW = isStrip ? 220 : 244;
    var stampH = headerH - 14;
    var stampX = margin + headerW - stampW - 8;
    var stampY = headerY + 7;
    ctx.fillStyle = style === 'manga' ? '#ffffff' : style === 'cyberpunk' ? 'rgba(56,189,248,0.14)' : 'rgba(255,219,77,0.12)';
    ctx.fillRect(stampX, stampY, stampW, stampH);
    ctx.strokeStyle = style === 'manga' ? '#ffffff' : pagePal.headerAccent;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(stampX, stampY, stampW, stampH);

    var issueStr = 'GIGA COMICS · ISSUE #' + (state.issueNumber < 10 ? '0' + state.issueNumber : state.issueNumber);
    ctx.fillStyle = style === 'manga' ? '#0d0d10' : pagePal.headerAccent;
    ctx.font = '800 ' + (isStrip ? 10.5 : 11.5) + 'px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(issueStr, stampX + stampW / 2, stampY + stampH * 0.36);

    ctx.fillStyle = style === 'manga' ? '#3f3f46' : pagePal.headerInk;
    ctx.font = '700 ' + (isStrip ? 9.5 : 10.5) + 'px JetBrains Mono, monospace';
    ctx.fillText(STYLE_STAMPS[style] || 'COMIC', stampX + stampW / 2, stampY + stampH * 0.72);
    ctx.restore();

    // 3) Compute 4 Panel Rectangles
    var gridTop = headerY + headerH + (isStrip ? 14 : 18);
    var gridH = H - gridTop - margin;
    var gutter = isStrip ? 14 : 18;
    var panels = Array.isArray(script.panels) ? script.panels : [];

    for (var i = 0; i < 4; i++) {
      var panel = panels[i] || { index: i, setting: 'gaming_room', caption: '', characters: [] };
      var px, py, pw, ph;
      if (isStrip) {
        pw = (headerW - gutter * 3) / 4;
        ph = gridH;
        px = margin + i * (pw + gutter);
        py = gridTop;
      } else {
        pw = (headerW - gutter) / 2;
        ph = (gridH - gutter) / 2;
        var col = i % 2;
        var row = Math.floor(i / 2);
        px = margin + col * (pw + gutter);
        py = gridTop + row * (ph + gutter);
      }

      var pal = getStylePalette(style, i);
      var chars = Array.isArray(panel.characters) ? panel.characters.slice(0, 2) : [];
      var hasIntenseMood = chars.some(function (ch) {
        return ch.mood === 'rage' || ch.mood === 'shock' || ch.mood === 'laugh';
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();

      // 1) Full-Bleed Manga Plate / Tier-1 AI Raster Art with Style Grading (procedural fallback ONLY while loading/error)
      var artUrl = resolvePanelArtUrl(panel);
      var artImg = ensurePanelArtImage(artUrl);
      if (artImg && artImg.naturalWidth > 0) {
        drawPanelArtwork(ctx, px, py, pw, ph, artImg, style, panel.cameraCrop, i, hasIntenseMood);
      } else {
        drawPanelBackdrop(ctx, px, py, pw, ph, style, panel.setting || 'gaming_room', i, hasIntenseMood, pal);
      }

      // 2) Sleek Bottom-Corner Speaker Reaction Cut-In Medallions (62px HD / 50px Strip -> 85%+ clear Manga art!)
      var badgeR = isStrip ? 25 : 31;
      var padX = isStrip ? 12 : 16;
      var padBottom = isStrip ? 24 : 28;
      var badgeY = py + ph - padBottom - badgeR;
      var twoChars = chars.length >= 2;
      var charPositions = [];

      for (var ci = 0; ci < chars.length; ci++) {
        var ch = chars[ci];
        var corner;
        if (twoChars) {
          corner = ci === 0 ? 'left' : 'right';
        } else if (ch.slot === 'right') {
          corner = 'right';
        } else if (ch.slot === 'left') {
          corner = 'left';
        } else {
          corner = i % 2 === 0 ? 'left' : 'right';
        }
        var cx = corner === 'left' ? px + padX + badgeR : px + pw - padX - badgeR;
        var member = findMemberByName(ch.name);
        drawSpeakerCutInBadge(ctx, ch, member, cx, badgeY, badgeR, style, pal, isStrip, corner);
        charPositions.push({
          spec: ch,
          corner: corner,
          cx: cx,
          cy: badgeY,
          r: badgeR
        });
      }

      // 3) Top-Left Panel Index Stamp (01..04) flush at frame corner (never collides with medallions or bubbles!)
      ctx.fillStyle = style === 'manga' ? '#0d0d10' : style === 'cyberpunk' ? '#081226' : '#0b0b10';
      ctx.fillRect(px, py, isStrip ? 23 : 27, isStrip ? 18 : 21);
      ctx.fillStyle = style === 'cyberpunk' ? '#38bdf8' : style === 'manga' ? '#ffffff' : '#ffdb4d';
      ctx.font = '800 ' + (isStrip ? 10 : 11) + 'px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('0' + (i + 1), px + (isStrip ? 11.5 : 13.5), py + (isStrip ? 9.5 : 11));

      // 4) Top-Left Narrator Caption Box (offset cleanly right of index stamp)
      var captionBottomY = drawCaptionBox(ctx, px, py, pw, panel.caption, style, pal, isStrip);

      // 5) Tilted SFX Burst (top-right corner, completely clear of bubbles)
      if (panel.sfx) {
        drawComicSfx(ctx, px, py, pw, ph, panel.sfx, i, style, pal, isStrip);
      }

      // 6) Smart Non-Overlapping Speech / Shout / Thought Bubbles pointing cleanly to Corner Medallions
      var speakers = charPositions.filter(function (cp) {
        return cp.spec.speech && String(cp.spec.speech).trim().length > 0;
      });
      var topClearY = Math.max(captionBottomY + (isStrip ? 8 : 10), panel.sfx ? py + (isStrip ? 52 : 64) : py + 12);

      if (speakers.length === 1) {
        var sp = speakers[0];
        var isLeft = sp.corner === 'left';
        var bMinX = isLeft ? sp.cx + sp.r + (isStrip ? 14 : 18) : px + (isStrip ? 10 : 14);
        var bMaxX = isLeft ? px + pw - (isStrip ? 10 : 14) : sp.cx - sp.r - (isStrip ? 14 : 18);
        var availSideW = Math.max(100, bMaxX - bMinX);
        var lowerBottomY = py + ph - (isStrip ? 12 : 16);

        drawComicBubble(ctx, {
          text: sp.spec.speech,
          bubbleType: sp.spec.bubbleType || 'speech',
          tailSide: isLeft ? 'left' : 'right',
          align: isLeft ? 'left' : 'right',
          alignBottom: true,
          style: style,
          pal: pal,
          compact: isStrip,
          anchorX: (bMinX + bMaxX) / 2,
          minX: bMinX,
          maxX: bMaxX,
          topY: topClearY,
          minTopY: topClearY,
          maxBottomY: lowerBottomY,
          maxW: availSideW,
          maxH: Math.min(isStrip ? 92 : 112, Math.max(54, lowerBottomY - topClearY)),
          speakerX: isLeft ? sp.cx + sp.r + 3 : sp.cx - sp.r - 3,
          speakerY: sp.cy - 2
        });
      } else if (speakers.length >= 2) {
        var leftSp = speakers[0];
        var rightSp = speakers[1];
        var halfW = pw * 0.465;
        var aboveMedallionsY = badgeY - badgeR - (isStrip ? 14 : 18);
        var availH = Math.min(isStrip ? 92 : 116, Math.max(52, aboveMedallionsY - topClearY));

        drawComicBubble(ctx, {
          text: leftSp.spec.speech,
          bubbleType: leftSp.spec.bubbleType || 'speech',
          tailSide: 'bottom',
          align: 'left',
          alignBottom: true,
          style: style,
          pal: pal,
          compact: isStrip,
          anchorX: px + pw * 0.25,
          minX: px + 8,
          maxX: px + pw * 0.49,
          topY: topClearY,
          minTopY: topClearY,
          maxBottomY: aboveMedallionsY,
          maxW: halfW,
          maxH: availH,
          speakerX: leftSp.cx,
          speakerY: leftSp.cy - leftSp.r - 3
        });

        drawComicBubble(ctx, {
          text: rightSp.spec.speech,
          bubbleType: rightSp.spec.bubbleType || 'speech',
          tailSide: 'bottom',
          align: 'right',
          alignBottom: true,
          style: style,
          pal: pal,
          compact: isStrip,
          anchorX: px + pw * 0.75,
          minX: px + pw * 0.51,
          maxX: px + pw - 8,
          topY: topClearY,
          minTopY: topClearY,
          maxBottomY: aboveMedallionsY,
          maxW: halfW,
          maxH: availH,
          speakerX: rightSp.cx,
          speakerY: rightSp.cy - rightSp.r - 3
        });
      }

      ctx.restore();

      // Crisp Outer Panel Ink Frame + Manga White Inner Gutter
      if (style === 'manga') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(px + 2.8, py + 2.8, pw - 5.6, ph - 5.6);
        ctx.strokeStyle = '#0d0d10';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(px, py, pw, ph);
      } else {
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = pal.borderWidth;
        ctx.strokeRect(px, py, pw, ph);
      }

      if (style === 'noir') {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
      }
    }

    // Update Stage Header Labels
    if (stageTitle) stageTitle.textContent = script.title || 'Новый комикс';
    if (stageDims) stageDims.textContent = isStrip ? '1600x520 STRIP' : '1200x1200 HD';
    if (stageArtEngine) {
      var engineLbl = script.artEngineLabel || 'Manga Plates HD';
      stageArtEngine.textContent = engineLbl;
      var isLiveAi = engineLbl.indexOf('Live') !== -1;
      stageArtEngine.className = 'gc-stage-tag ' + (isLiveAi ? 'is-art-live' : 'is-art');
    }
    if (stageProvider) {
      var provLabel = script.provider === 'gemini'
        ? 'Gemini Helium'
        : script.provider === 'groq'
          ? 'Groq Llama'
          : script.provider === 'pollinations'
            ? 'Free AI'
            : script.provider === 'local'
              ? 'Studio Director'
              : 'Demo';
      stageProvider.textContent = provLabel;
    }
  }

  /* ── Cast Picker UI ── */
  function renderCastPicker() {
    if (!castGrid) return;
    var filter = state.castFilter.trim().toLowerCase();
    var filtered = state.members.filter(function (m) {
      return !filter || m.name.toLowerCase().indexOf(filter) !== -1;
    });

    if (castSearchInput) {
      castSearchInput.hidden = state.members.length <= 8;
    }
    if (castCounter) {
      castCounter.textContent = state.selectedIds.length + ' / 4';
    }
    if (castLiveBadge) {
      castLiveBadge.textContent = state.discordMembersLive ? 'Discord live' : 'Базовый каст';
      castLiveBadge.className = 'gc-meta-pill' + (state.discordMembersLive ? ' ok' : '');
    }

    castGrid.innerHTML = '';
    for (var i = 0; i < filtered.length; i++) {
      var m = filtered[i];
      var ordIdx = state.selectedIds.indexOf(m.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gc-actor' + (ordIdx !== -1 ? ' is-selected' : '');
      btn.setAttribute('data-actor-id', m.id);

      var av = document.createElement('span');
      av.className = 'gc-actor-av';
      av.style.background = m.accentColor || '#ffdb4d';
      if (m.avatarUrl && isSafeCanvasImageUrl(m.avatarUrl)) {
        var img = document.createElement('img');
        img.src = m.avatarUrl;
        img.alt = '';
        img.loading = 'lazy';
        img.onerror = function () {
          if (this.parentNode) {
            this.parentNode.textContent = initialsOf(m.name);
          }
        };
        av.appendChild(img);
      } else {
        av.textContent = initialsOf(m.name);
      }
      btn.appendChild(av);

      var nm = document.createElement('span');
      nm.className = 'gc-actor-name';
      nm.textContent = m.name;
      btn.appendChild(nm);

      if (ordIdx !== -1) {
        var ord = document.createElement('span');
        ord.className = 'gc-actor-ord';
        ord.textContent = String(ordIdx + 1);
        btn.appendChild(ord);
      }

      btn.addEventListener('click', (function (actorId) {
        return function () { toggleCastActor(actorId); };
      })(m.id));
      castGrid.appendChild(btn);
    }
  }

  function toggleCastActor(actorId) {
    var idx = state.selectedIds.indexOf(actorId);
    if (idx !== -1) {
      if (state.selectedIds.length <= 1) {
        showToast('Нужен хотя бы 1 герой в комиксе', 'err');
        return;
      }
      state.selectedIds.splice(idx, 1);
    } else {
      if (state.selectedIds.length >= 4) {
        showToast('Максимум 4 героя в одном выпуске', 'err');
        return;
      }
      state.selectedIds.push(actorId);
    }
    var chosen = findMemberById(actorId);
    if (chosen && chosen.avatarUrl) ensureAvatarImage(chosen.avatarUrl);
    renderCastPicker();
    if (!state.userModified) {
      remapDemoCastToSelection();
    }
    renderPanelEditor();
    scheduleRender();
  }

  function findMemberById(id) {
    for (var i = 0; i < state.members.length; i++) {
      if (state.members[i].id === id) return state.members[i];
    }
    return null;
  }

  function remapDemoCastToSelection() {
    var selected = getSelectedCastMembers();
    if (selected.length === 0 || !state.script || !Array.isArray(state.script.panels)) return;
    var a1 = selected[0].name;
    var a2 = (selected[1] || selected[0]).name;
    var seenNames = [];
    for (var p = 0; p < state.script.panels.length; p++) {
      var chars = state.script.panels[p].characters || [];
      for (var c = 0; c < chars.length; c++) {
        var nm = chars[c].name;
        if (seenNames.indexOf(nm) === -1) seenNames.push(nm);
      }
    }
    var map = Object.create(null);
    if (seenNames[0]) map[seenNames[0]] = a1;
    if (seenNames[1]) map[seenNames[1]] = a2;
    for (var p2 = 0; p2 < state.script.panels.length; p2++) {
      var chs = state.script.panels[p2].characters || [];
      for (var c2 = 0; c2 < chs.length; c2++) {
        if (map[chs[c2].name]) chs[c2].name = map[chs[c2].name];
      }
    }
    for (var s = 0; s < selected.length; s++) {
      if (selected[s].avatarUrl) ensureAvatarImage(selected[s].avatarUrl);
    }
  }

  /* ── Collapsible Live Bubble & Caption Editor ── */
  function renderPanelEditor() {
    if (!editorPanelMount || !state.script) return;
    if (editorTitleInput) editorTitleInput.value = state.script.title || '';
    if (editorSubtitleInput) editorSubtitleInput.value = state.script.subtitle || '';

    var pTabs = document.querySelectorAll('[data-editor-panel]');
    for (var t = 0; t < pTabs.length; t++) {
      var pIdx = Number(pTabs[t].getAttribute('data-editor-panel'));
      pTabs[t].classList.toggle('is-active', pIdx === state.activeEditorPanel);
    }

    var panel = state.script.panels[state.activeEditorPanel];
    if (!panel) return;

    editorPanelMount.innerHTML = '';

    // Row 1: Manga Scene Plate Selector + Camera Crop
    var row1 = document.createElement('div');
    row1.className = 'gc-field-grid';

    var fPlate = document.createElement('div');
    fPlate.className = 'gc-field';
    var lPlate = document.createElement('label');
    lPlate.className = 'gc-field-lbl';
    lPlate.textContent = 'Арт-сцена (Манга)';
    var sPlate = document.createElement('select');
    sPlate.className = 'gc-select';
    var activePlate = panel.scenePlate || 'gaming_room';
    for (var si = 0; si < SCENE_PLATES_META.length; si++) {
      var opt = document.createElement('option');
      opt.value = SCENE_PLATES_META[si].id;
      opt.textContent = SCENE_PLATES_META[si].label;
      if (activePlate === SCENE_PLATES_META[si].id) opt.selected = true;
      sPlate.appendChild(opt);
    }
    sPlate.addEventListener('change', function () {
      state.userModified = true;
      var nextPlate = this.value;
      panel.scenePlate = nextPlate;
      panel.artUrl = '/assets/comics/' + nextPlate + '.jpg';
      panel.artSource = 'manga-plate';
      ensurePanelArtImage(panel.artUrl);
      scheduleRender();
    });
    fPlate.appendChild(lPlate);
    fPlate.appendChild(sPlate);

    var fCrop = document.createElement('div');
    fCrop.className = 'gc-field';
    var lCrop = document.createElement('label');
    lCrop.className = 'gc-field-lbl';
    lCrop.textContent = 'Ракурс камеры';
    var sCrop = document.createElement('select');
    sCrop.className = 'gc-select';
    var activeCrop = panel.cameraCrop || 'full';
    for (var ciCrop = 0; ciCrop < CAMERA_CROPS_META.length; ciCrop++) {
      var oCrop = document.createElement('option');
      oCrop.value = CAMERA_CROPS_META[ciCrop].id;
      oCrop.textContent = CAMERA_CROPS_META[ciCrop].label;
      if (activeCrop === CAMERA_CROPS_META[ciCrop].id) oCrop.selected = true;
      sCrop.appendChild(oCrop);
    }
    sCrop.addEventListener('change', function () {
      state.userModified = true;
      panel.cameraCrop = this.value;
      scheduleRender();
    });
    fCrop.appendChild(lCrop);
    fCrop.appendChild(sCrop);

    row1.appendChild(fPlate);
    row1.appendChild(fCrop);
    editorPanelMount.appendChild(row1);

    // Row 2: Caption + SFX
    var row2 = document.createElement('div');
    row2.className = 'gc-field-grid';

    var fCap = document.createElement('div');
    fCap.className = 'gc-field';
    var lCap = document.createElement('label');
    lCap.className = 'gc-field-lbl';
    lCap.textContent = 'Подпись рассказчика';
    var iCap = document.createElement('input');
    iCap.className = 'gc-input';
    iCap.maxLength = 65;
    iCap.value = panel.caption || '';
    iCap.addEventListener('input', function () {
      state.userModified = true;
      panel.caption = this.value;
      scheduleRender();
    });
    fCap.appendChild(lCap);
    fCap.appendChild(iCap);

    var fSfx = document.createElement('div');
    fSfx.className = 'gc-field';
    var lSfx = document.createElement('label');
    lSfx.className = 'gc-field-lbl';
    lSfx.textContent = 'SFX-эффект';
    var iSfx = document.createElement('input');
    iSfx.className = 'gc-input';
    iSfx.maxLength = 14;
    iSfx.placeholder = 'ХУК! / ТИЛЬТ!';
    iSfx.value = panel.sfx || '';
    iSfx.addEventListener('input', function () {
      state.userModified = true;
      var v = this.value.trim();
      if (v) panel.sfx = v;
      else delete panel.sfx;
      scheduleRender();
    });
    fSfx.appendChild(lSfx);
    fSfx.appendChild(iSfx);

    row2.appendChild(fCap);
    row2.appendChild(fSfx);
    editorPanelMount.appendChild(row2);

    // Characters in Panel
    var castPool = state.members.slice();
    var chars = Array.isArray(panel.characters) ? panel.characters : [];
    for (var ci = 0; ci < chars.length; ci++) {
      var ch = chars[ci];
      var card = document.createElement('div');
      card.className = 'gc-char-card';

      var head = document.createElement('div');
      head.className = 'gc-char-card-head';
      var titleSpan = document.createElement('span');
      titleSpan.textContent = 'Персонаж ' + (ci + 1);
      head.appendChild(titleSpan);

      if (chars.length > 1) {
        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'gc-btn-mini';
        delBtn.textContent = 'Убрать';
        delBtn.addEventListener('click', (function (removeIdx) {
          return function () {
            state.userModified = true;
            panel.characters.splice(removeIdx, 1);
            if (panel.characters.length === 1) panel.characters[0].slot = 'center';
            renderPanelEditor();
            scheduleRender();
          };
        })(ci));
        head.appendChild(delBtn);
      }
      card.appendChild(head);

      var g1 = document.createElement('div');
      g1.className = 'gc-field-grid';

      // Actor name select
      var fActor = document.createElement('div');
      fActor.className = 'gc-field';
      var lActor = document.createElement('label');
      lActor.className = 'gc-field-lbl';
      lActor.textContent = 'Герой';
      var sActor = document.createElement('select');
      sActor.className = 'gc-select';
      var foundName = false;
      for (var mi = 0; mi < castPool.length; mi++) {
        var oA = document.createElement('option');
        oA.value = castPool[mi].name;
        oA.textContent = castPool[mi].name;
        if (castPool[mi].name === ch.name) {
          oA.selected = true;
          foundName = true;
        }
        sActor.appendChild(oA);
      }
      if (!foundName && ch.name) {
        var oCur = document.createElement('option');
        oCur.value = ch.name;
        oCur.textContent = ch.name;
        oCur.selected = true;
        sActor.insertBefore(oCur, sActor.firstChild);
      }
      sActor.addEventListener('change', (function (targetCh) {
        return function () {
          state.userModified = true;
          targetCh.name = this.value;
          var mm = findMemberByName(this.value);
          if (mm && mm.avatarUrl) ensureAvatarImage(mm.avatarUrl);
          scheduleRender();
        };
      })(ch));
      fActor.appendChild(lActor);
      fActor.appendChild(sActor);

      // Mood select
      var fMood = document.createElement('div');
      fMood.className = 'gc-field';
      var lMood = document.createElement('label');
      lMood.className = 'gc-field-lbl';
      lMood.textContent = 'Эмоция';
      var sMood = document.createElement('select');
      sMood.className = 'gc-select';
      for (var mIdx = 0; mIdx < MOODS_META.length; mIdx++) {
        var oM = document.createElement('option');
        oM.value = MOODS_META[mIdx].id;
        oM.textContent = MOODS_META[mIdx].label;
        if (ch.mood === MOODS_META[mIdx].id) oM.selected = true;
        sMood.appendChild(oM);
      }
      sMood.addEventListener('change', (function (targetCh) {
        return function () {
          state.userModified = true;
          targetCh.mood = this.value;
          scheduleRender();
        };
      })(ch));
      fMood.appendChild(lMood);
      fMood.appendChild(sMood);

      g1.appendChild(fActor);
      g1.appendChild(fMood);
      card.appendChild(g1);

      // Speech + Bubble Type
      var g2 = document.createElement('div');
      g2.className = 'gc-field-grid';

      var fBub = document.createElement('div');
      fBub.className = 'gc-field';
      var lBub = document.createElement('label');
      lBub.className = 'gc-field-lbl';
      lBub.textContent = 'Пузырь';
      var sBub = document.createElement('select');
      sBub.className = 'gc-select';
      for (var bIdx = 0; bIdx < BUBBLES_META.length; bIdx++) {
        var oB = document.createElement('option');
        oB.value = BUBBLES_META[bIdx].id;
        oB.textContent = BUBBLES_META[bIdx].label;
        if ((ch.bubbleType || 'speech') === BUBBLES_META[bIdx].id) oB.selected = true;
        sBub.appendChild(oB);
      }
      sBub.addEventListener('change', (function (targetCh) {
        return function () {
          state.userModified = true;
          targetCh.bubbleType = this.value;
          scheduleRender();
        };
      })(ch));
      fBub.appendChild(lBub);
      fBub.appendChild(sBub);

      var fSlot = document.createElement('div');
      fSlot.className = 'gc-field';
      var lSlot = document.createElement('label');
      lSlot.className = 'gc-field-lbl';
      lSlot.textContent = 'Позиция';
      var sSlot = document.createElement('select');
      sSlot.className = 'gc-select';
      var slotOpts = [
        { id: 'left', label: 'Слева' },
        { id: 'center', label: 'Центр' },
        { id: 'right', label: 'Справа' }
      ];
      for (var slIdx = 0; slIdx < slotOpts.length; slIdx++) {
        var oS = document.createElement('option');
        oS.value = slotOpts[slIdx].id;
        oS.textContent = slotOpts[slIdx].label;
        if (ch.slot === slotOpts[slIdx].id) oS.selected = true;
        sSlot.appendChild(oS);
      }
      sSlot.addEventListener('change', (function (targetCh) {
        return function () {
          state.userModified = true;
          targetCh.slot = this.value;
          scheduleRender();
        };
      })(ch));
      fSlot.appendChild(lSlot);
      fSlot.appendChild(sSlot);

      g2.appendChild(fBub);
      g2.appendChild(fSlot);
      card.appendChild(g2);

      var fSp = document.createElement('div');
      fSp.className = 'gc-field';
      var lSp = document.createElement('label');
      lSp.className = 'gc-field-lbl';
      lSp.textContent = 'Реплика';
      var iSp = document.createElement('input');
      iSp.className = 'gc-input';
      iSp.maxLength = 75;
      iSp.placeholder = 'Текст в пузыре...';
      iSp.value = ch.speech || '';
      iSp.addEventListener('input', (function (targetCh) {
        return function () {
          state.userModified = true;
          var val = this.value;
          if (val.trim()) targetCh.speech = val;
          else delete targetCh.speech;
          scheduleRender();
        };
      })(ch));
      fSp.appendChild(lSp);
      fSp.appendChild(iSp);
      card.appendChild(fSp);

      editorPanelMount.appendChild(card);
    }

    if (chars.length < 2) {
      var addCharBtn = document.createElement('button');
      addCharBtn.type = 'button';
      addCharBtn.className = 'gc-btn-mini';
      addCharBtn.textContent = '+ Добавить 2-го героя в кадр';
      addCharBtn.addEventListener('click', function () {
        state.userModified = true;
        var sel = getSelectedCastMembers();
        var nextActor = sel.find(function (m) {
          return !panel.characters.some(function (c) { return c.name === m.name; });
        }) || sel[0] || BUILTIN_CAST[1];
        if (panel.characters[0]) panel.characters[0].slot = 'left';
        panel.characters.push({
          name: nextActor ? nextActor.name : 'Мидер',
          slot: 'right',
          mood: 'shock',
          speech: 'Серьёзно?!',
          bubbleType: 'speech'
        });
        renderPanelEditor();
        scheduleRender();
      });
      editorPanelMount.appendChild(addCharBtn);
    }
  }

  /* ── Style / Tone / Layout Controls ── */
  function syncStyleControls() {
    var styleBtns = document.querySelectorAll('[data-style-id]');
    for (var i = 0; i < styleBtns.length; i++) {
      styleBtns[i].classList.toggle('is-active', styleBtns[i].getAttribute('data-style-id') === state.style);
    }
    var toneBtns = document.querySelectorAll('[data-tone-id]');
    for (var j = 0; j < toneBtns.length; j++) {
      toneBtns[j].classList.toggle('is-active', toneBtns[j].getAttribute('data-tone-id') === state.tone);
    }
    var layoutBtns = document.querySelectorAll('[data-layout-id]');
    for (var k = 0; k < layoutBtns.length; k++) {
      layoutBtns[k].classList.toggle('is-active', layoutBtns[k].getAttribute('data-layout-id') === state.layout);
    }
    if (genStatusLeft) {
      genStatusLeft.textContent = 'Стиль: ' + (STYLE_LABELS[state.style] || state.style);
    }
  }

  /* ── API Actions ── */
  function loadDiscordMembers() {
    fetch('/api/comics/members', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !Array.isArray(data.members) || data.members.length === 0) return;
        state.members = data.members.slice();
        state.discordMembersLive = Boolean(data.connected);
        state.selectedIds = state.members.slice(0, Math.min(2, state.members.length)).map(function (m) { return m.id; });
        for (var i = 0; i < state.selectedIds.length; i++) {
          var mm = findMemberById(state.selectedIds[i]);
          if (mm && mm.avatarUrl) ensureAvatarImage(mm.avatarUrl);
        }
        renderCastPicker();
        if (!state.userModified) {
          remapDemoCastToSelection();
          renderPanelEditor();
          scheduleRender();
        }
      })
      .catch(function () {
        // Built-in cast remains active
      });
  }

  function loadDiscordChannels() {
    if (!channelSelect) return;
    fetch('/api/comics/discord-channels', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var list = data && Array.isArray(data.channels) ? data.channels : [];
        channelSelect.innerHTML = '';
        if (list.length === 0) {
          var offOpt = document.createElement('option');
          offOpt.value = '';
          offOpt.textContent = data && data.connected ? 'Нет доступных каналов' : 'Discord офлайн';
          channelSelect.appendChild(offOpt);
          channelSelect.disabled = true;
          if (shareDiscordBtn) shareDiscordBtn.disabled = true;
          return;
        }
        channelSelect.disabled = false;
        if (shareDiscordBtn) shareDiscordBtn.disabled = false;
        var defId = data.defaultChannelId || '';
        for (var i = 0; i < list.length; i++) {
          var ch = list[i];
          var opt = document.createElement('option');
          opt.value = ch.id;
          opt.textContent = '#' + ch.name + (ch.category ? ' · ' + ch.category : '');
          if (defId && ch.id === defId) opt.selected = true;
          channelSelect.appendChild(opt);
        }
      })
      .catch(function () {
        channelSelect.innerHTML = '<option value="">Discord недоступен</option>';
        channelSelect.disabled = true;
        if (shareDiscordBtn) shareDiscordBtn.disabled = true;
      });
  }

  function runGenerateComic() {
    if (state.generating) return;
    var story = storyInput ? storyInput.value.trim() : '';
    if (story.length < 3) {
      showToast('Напиши сюжет комикса или выбери один из чипов выше', 'err');
      if (storyInput) storyInput.focus();
      return;
    }

    var cast = getSelectedCastMembers().map(function (m) {
      return {
        id: m.id,
        name: m.name,
        accentColor: m.accentColor
      };
    });

    state.generating = true;
    if (generateBtn) generateBtn.disabled = true;
    if (loadingVeil) loadingVeil.classList.add('is-visible');
    if (loadingText) loadingText.textContent = 'Helium пишет сценарий и подбирает арт...';

    fetch('/api/comics/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        story: story,
        style: state.style,
        tone: state.tone,
        cast: cast
      })
    })
      .then(function (res) {
        return res.json().then(function (body) { return { ok: res.ok, body: body }; });
      })
      .then(function (pack) {
        if (!pack.ok || !pack.body || !Array.isArray(pack.body.panels)) {
          showToast((pack.body && pack.body.error) || 'Не удалось сгенерировать комикс', 'err');
          return;
        }
        state.script = pack.body;
        state.issueNumber += 1;
        state.userModified = true;
        preloadScriptArtwork(state.script);
        if (genStatusRight) {
          var sec = ((pack.body.elapsedMs || 0) / 1000).toFixed(1);
          genStatusRight.textContent = (pack.body.artEngineLabel || 'Manga Plates HD') + ' · ' + sec + 'с';
        }
        renderPanelEditor();
        scheduleRender();
        showToast('Комикс готов! Можно править кадры и реплики или постить в Discord', 'ok');
      })
      .catch(function () {
        showToast('Ошибка сети при генерации комикса', 'err');
      })
      .finally(function () {
        state.generating = false;
        if (generateBtn) generateBtn.disabled = false;
        if (loadingVeil) loadingVeil.classList.remove('is-visible');
      });
  }

  function downloadPng() {
    if (!canvas) return;
    try {
      var dataUrl = canvas.toDataURL('image/png');
      var link = document.createElement('a');
      var slug = String(state.script.title || 'giga-comic')
        .toLowerCase()
        .replace(/[^a-zа-я0-9]+/gi, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'giga-comic';
      link.download = 'giga-comic-' + slug + '.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('PNG-файл сохранён', 'ok');
    } catch (_err) {
      showToast('Не удалось экспортировать PNG', 'err');
    }
  }

  function copyPngToClipboard() {
    if (!canvas) return;
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('Копирование PNG не поддерживается браузером — используй «Скачать PNG»', 'err');
      return;
    }
    canvas.toBlob(function (blob) {
      if (!blob) {
        showToast('Не удалось подготовить PNG', 'err');
        return;
      }
      navigator.clipboard
        .write([new ClipboardItem({ 'image/png': blob })])
        .then(function () { showToast('PNG скопирован в буфер обмена', 'ok'); })
        .catch(function () { showToast('Браузер заблокировал буфер — нажми «Скачать PNG»', 'err'); });
    }, 'image/png');
  }

  function shareToDiscord() {
    if (state.sharing || !canvas) return;
    var pngBase64 = '';
    try {
      pngBase64 = canvas.toDataURL('image/png');
    } catch (_err) {
      showToast('Ошибка экспорта Canvas в PNG', 'err');
      return;
    }

    var channelId = channelSelect ? channelSelect.value : '';
    state.sharing = true;
    if (shareDiscordBtn) shareDiscordBtn.disabled = true;

    fetch('/api/comics/share-discord', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        channelId: channelId || null,
        title: state.script.title || 'Giga Comics',
        subtitle: state.script.subtitle || '',
        style: state.style,
        pngBase64: pngBase64
      })
    })
      .then(function (res) {
        return res.json().then(function (body) { return { ok: res.ok, body: body }; });
      })
      .then(function (pack) {
        if (!pack.ok || !pack.body || !pack.body.ok) {
          showToast((pack.body && pack.body.error) || 'Не удалось отправить комикс в Discord', 'err');
          return;
        }
        showToast('Комикс опубликован в #' + (pack.body.channelName || 'discord'), 'ok');
      })
      .catch(function () {
        showToast('Сетевая ошибка при отправке в Discord', 'err');
      })
      .finally(function () {
        state.sharing = false;
        if (shareDiscordBtn && (!channelSelect || !channelSelect.disabled)) {
          shareDiscordBtn.disabled = false;
        }
      });
  }

  /* ── Wire Up Events ── */
  if (storyInput) {
    storyInput.addEventListener('input', function () {
      if (storyCounter) storyCounter.textContent = storyInput.value.length + ' / 600';
    });
    storyInput.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') {
        ev.preventDefault();
        runGenerateComic();
      }
    });
  }

  var starterChips = document.querySelectorAll('[data-starter-story]');
  for (var sc = 0; sc < starterChips.length; sc++) {
    starterChips[sc].addEventListener('click', function () {
      var val = this.getAttribute('data-starter-story') || '';
      if (storyInput) {
        storyInput.value = val;
        if (storyCounter) storyCounter.textContent = val.length + ' / 600';
        storyInput.focus();
      }
    });
  }

  if (castSearchInput) {
    castSearchInput.addEventListener('input', function () {
      state.castFilter = this.value;
      renderCastPicker();
    });
  }

  if (toggleCustomBtn && customDrawer) {
    toggleCustomBtn.addEventListener('click', function () {
      customDrawer.hidden = !customDrawer.hidden;
      if (!customDrawer.hidden && customNameInput) customNameInput.focus();
    });
  }

  if (customFileInput) {
    customFileInput.addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      if (file.size > 3 * 1024 * 1024) {
        showToast('Фото должно быть меньше 3 МБ', 'err');
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        if (typeof reader.result === 'string' && reader.result.indexOf('data:image/') === 0) {
          state.customPhotoDataUrl = reader.result;
          if (customFileName) customFileName.textContent = file.name.slice(0, 18);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  if (addCustomBtn) {
    addCustomBtn.addEventListener('click', function () {
      var nm = customNameInput ? customNameInput.value.trim().slice(0, 22) : '';
      if (!nm) {
        showToast('Введи имя героя', 'err');
        return;
      }
      var newId = 'custom-' + Date.now();
      var color = CUSTOM_COLORS[state.members.length % CUSTOM_COLORS.length];
      var member = { id: newId, name: nm, accentColor: color };
      if (state.customPhotoDataUrl) {
        member.avatarUrl = state.customPhotoDataUrl;
        ensureAvatarImage(state.customPhotoDataUrl);
      }
      state.members.unshift(member);
      if (state.selectedIds.length >= 4) state.selectedIds.pop();
      state.selectedIds.unshift(newId);

      state.customPhotoDataUrl = '';
      if (customNameInput) customNameInput.value = '';
      if (customFileInput) customFileInput.value = '';
      if (customFileName) customFileName.textContent = 'Фото (опц.)';
      if (customDrawer) customDrawer.hidden = true;

      renderCastPicker();
      if (!state.userModified) remapDemoCastToSelection();
      renderPanelEditor();
      scheduleRender();
      showToast('Герой «' + nm + '» добавлен в каст', 'ok');
    });
  }

  var styleButtons = document.querySelectorAll('[data-style-id]');
  for (var sb = 0; sb < styleButtons.length; sb++) {
    styleButtons[sb].addEventListener('click', function () {
      var nextStyle = this.getAttribute('data-style-id') || 'classic';
      state.style = nextStyle;
      if (state.script) state.script.style = nextStyle;
      syncStyleControls();
      scheduleRender();
    });
  }

  var toneButtons = document.querySelectorAll('[data-tone-id]');
  for (var tb = 0; tb < toneButtons.length; tb++) {
    toneButtons[tb].addEventListener('click', function () {
      state.tone = this.getAttribute('data-tone-id') || 'meme';
      syncStyleControls();
    });
  }

  var layoutButtons = document.querySelectorAll('[data-layout-id]');
  for (var lb = 0; lb < layoutButtons.length; lb++) {
    layoutButtons[lb].addEventListener('click', function () {
      state.layout = this.getAttribute('data-layout-id') || '2x2';
      syncStyleControls();
      scheduleRender();
    });
  }

  if (editorToggleBtn && editorAccordion) {
    editorToggleBtn.addEventListener('click', function () {
      editorAccordion.classList.toggle('is-open');
    });
  }

  if (editorTitleInput) {
    editorTitleInput.addEventListener('input', function () {
      state.userModified = true;
      state.script.title = this.value;
      scheduleRender();
    });
  }
  if (editorSubtitleInput) {
    editorSubtitleInput.addEventListener('input', function () {
      state.userModified = true;
      state.script.subtitle = this.value;
      scheduleRender();
    });
  }

  var panelTabs = document.querySelectorAll('[data-editor-panel]');
  for (var pt = 0; pt < panelTabs.length; pt++) {
    panelTabs[pt].addEventListener('click', function () {
      state.activeEditorPanel = Number(this.getAttribute('data-editor-panel')) || 0;
      renderPanelEditor();
    });
  }

  if (cycleDemoBtn) {
    cycleDemoBtn.addEventListener('click', function () {
      if (DEMO_SCRIPTS.length === 0) return;
      state.demoIndex = (state.demoIndex + 1) % DEMO_SCRIPTS.length;
      state.script = cloneJson(DEMO_SCRIPTS[state.demoIndex]);
      state.style = state.script.style || state.style;
      state.userModified = false;
      preloadScriptArtwork(state.script);
      remapDemoCastToSelection();
      syncStyleControls();
      renderPanelEditor();
      scheduleRender();
    });
  }

  if (generateBtn) generateBtn.addEventListener('click', runGenerateComic);
  if (downloadBtn) downloadBtn.addEventListener('click', downloadPng);
  if (copyBtn) copyBtn.addEventListener('click', copyPngToClipboard);
  if (shareDiscordBtn) shareDiscordBtn.addEventListener('click', shareToDiscord);

  /* ── Initial Boot ── */
  preloadScriptArtwork(state.script);
  syncStyleControls();
  renderCastPicker();
  renderPanelEditor();
  renderComicCanvas();
  loadDiscordMembers();
  loadDiscordChannels();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      scheduleRender();
    });
  }
})();
`;

export function renderComicsPage(options: ComicsPageOptions = {}): string {
  const bootPayload = safeJsonForScript({
    publicBaseUrl: options.publicBaseUrl ?? null,
    builtinCast: BUILTIN_COMIC_CAST,
    demoScripts: DEMO_SCRIPTS,
  });

  const starterChipsHtml = STARTER_CHIPS.map(
    (chip) =>
      `<button type="button" class="gc-chip" data-starter-story="${escape(chip.story)}">${escape(chip.label)}</button>`,
  ).join('');

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Giga Comics Forge — 4-кадровые комиксы про друзей</title>
  <link rel="icon" type="image/svg+xml" href="${COMICS_FAVICON}">
  ${FONT_LINKS}
  <style>${COMICS_STYLE}</style>
</head>
<body>
  <header class="gc-top">
    <a class="gc-brand" href="/comics">
      <span class="gc-brand-mark">${ICONS.brand}</span>
      <span>Giga Comics</span>
      <span class="gc-brand-tag">FORGE</span>
    </a>
    <nav class="gc-nav" aria-label="Разделы портала">
      <a class="gc-nav-link" href="/games">${ICONS.games}<span>Игры</span></a>
      <a class="gc-nav-link" href="/games/karaoke">${ICONS.mic}<span>Караоке</span></a>
      <a class="gc-nav-link" href="/search">${ICONS.search}<span>Поиск</span></a>
      <a class="gc-nav-link" href="/bracket">${ICONS.trophy}<span>Битвы</span></a>
      <a class="gc-nav-link is-active" href="/comics" aria-current="page">${ICONS.comics}<span>Комиксы</span></a>
      <a class="gc-nav-link" href="/ai">${ICONS.spark}<span>Giga AI</span></a>
    </nav>
  </header>

  <main class="gc-studio">
    <aside class="gc-rail" aria-label="Настройки комикса">
      <div class="gc-rail-scroll">
        <section class="gc-sec">
          <div class="gc-sec-head">
            <span class="gc-sec-title">Сюжет выпуска</span>
            <span class="gc-meta-pill" id="storyCounter">0 / 600</span>
          </div>
          <textarea
            id="storyInput"
            class="gc-textarea"
            rows="3"
            maxlength="600"
            placeholder="Опиши историю из дискорда или катки — Gemini Helium соберёт 4-кадровый комикс..."
          ></textarea>
          <div class="gc-chips" aria-label="Быстрые идеи сюжетов">${starterChipsHtml}</div>
        </section>

        <section class="gc-sec">
          <div class="gc-sec-head">
            <span class="gc-sec-title">Актёры · Каст</span>
            <div class="gc-cast-head-r">
              <span class="gc-meta-pill" id="castLiveBadge">Базовый каст</span>
              <span class="gc-meta-pill" id="castCounter">2 / 4</span>
              <button type="button" class="gc-btn-mini" id="toggleCustomBtn">${ICONS.plus}<span>Свой герой</span></button>
            </div>
          </div>
          <input type="search" id="castSearchInput" class="gc-cast-search" placeholder="Найти участника сервера..." hidden>
          <div class="gc-custom-box" id="customDrawer" hidden>
            <div class="gc-custom-row">
              <input type="text" id="customNameInput" class="gc-input" maxlength="22" placeholder="Имя героя (до 22 симв.)">
            </div>
            <div class="gc-custom-row">
              <label class="gc-file-lbl">
                ${ICONS.upload}<span id="customFileName">Фото (опц.)</span>
                <input type="file" id="customFileInput" accept="image/png,image/jpeg,image/webp">
              </label>
              <button type="button" class="gc-btn-mini" id="addCustomBtn" style="height:30px;padding:0 12px;margin-left:auto;border-color:var(--gold-line);color:var(--gold);background:var(--gold-soft)">Добавить</button>
            </div>
          </div>
          <div class="gc-cast-grid" id="castGrid"></div>
        </section>

        <section class="gc-sec">
          <div class="gc-sec-head">
            <span class="gc-sec-title">Стиль рисовки</span>
            <span class="gc-meta-pill">Мгновенно</span>
          </div>
          <div class="gc-styles-grid">
            <button type="button" class="gc-style-card is-active" data-style-id="manga">
              <span class="gc-swatch">${SWATCH_MANGA}</span>
              <span class="gc-style-txt">
                <span class="gc-style-name">Манга B&amp;W</span>
                <span class="gc-style-sub">Скринтон и тушь</span>
              </span>
            </button>
            <button type="button" class="gc-style-card" data-style-id="noir">
              <span class="gc-swatch">${SWATCH_NOIR}</span>
              <span class="gc-style-txt">
                <span class="gc-style-name">Нуар</span>
                <span class="gc-style-sub">Дождь и янтарь</span>
              </span>
            </button>
            <button type="button" class="gc-style-card" data-style-id="cyberpunk">
              <span class="gc-swatch">${SWATCH_CYBER}</span>
              <span class="gc-style-txt">
                <span class="gc-style-name">Киберпанк</span>
                <span class="gc-style-sub">Неон и HUD-сетка</span>
              </span>
            </button>
            <button type="button" class="gc-style-card" data-style-id="classic">
              <span class="gc-swatch">${SWATCH_CLASSIC}</span>
              <span class="gc-style-txt">
                <span class="gc-style-name">Классик</span>
                <span class="gc-style-sub">Ретро-принт Ben-Day</span>
              </span>
            </button>
          </div>
        </section>

        <section class="gc-sec">
          <div class="gc-sec-head">
            <span class="gc-sec-title">Тон и раскладка</span>
          </div>
          <div class="gc-tone-row" role="group" aria-label="Тон сценария">
            <button type="button" class="gc-pill is-active" data-tone-id="meme">Мемный</button>
            <button type="button" class="gc-pill" data-tone-id="epic">Эпик</button>
            <button type="button" class="gc-pill" data-tone-id="noir_drama">Нуар-драма</button>
            <button type="button" class="gc-pill" data-tone-id="absurd">Абсурд</button>
          </div>
          <div class="gc-layout-row" role="group" aria-label="Формат холста">
            <button type="button" class="gc-layout-btn is-active" data-layout-id="2x2">${ICONS.grid2x2}<span>2x2 Квадрат</span></button>
            <button type="button" class="gc-layout-btn" data-layout-id="4x1">${ICONS.strip4x1}<span>4x1 Стрип</span></button>
          </div>
        </section>

        <section class="gc-acc" id="editorAccordion">
          <button type="button" class="gc-acc-head" id="editorToggleBtn">
            <span class="gc-acc-head-l">${ICONS.edit}<span>Редактор реплик и кадров</span></span>
            <span class="gc-acc-chev">${ICONS.chevron}</span>
          </button>
          <div class="gc-acc-body">
            <div class="gc-field-grid" style="margin-top:9px">
              <div class="gc-field">
                <label class="gc-field-lbl" for="editorTitleInput">Заголовок</label>
                <input id="editorTitleInput" class="gc-input" maxlength="44">
              </div>
              <div class="gc-field">
                <label class="gc-field-lbl" for="editorSubtitleInput">Подзаголовок</label>
                <input id="editorSubtitleInput" class="gc-input" maxlength="58">
              </div>
            </div>
            <div class="gc-panel-tabs" role="tablist">
              <button type="button" class="gc-ptab is-active" data-editor-panel="0">Кадр 1</button>
              <button type="button" class="gc-ptab" data-editor-panel="1">Кадр 2</button>
              <button type="button" class="gc-ptab" data-editor-panel="2">Кадр 3</button>
              <button type="button" class="gc-ptab" data-editor-panel="3">Кадр 4</button>
            </div>
            <div id="editorPanelMount" style="display:flex;flex-direction:column;gap:8px"></div>
          </div>
        </section>
      </div>

      <div class="gc-rail-foot">
        <button type="button" class="gc-btn-primary" id="generateBtn">
          ${ICONS.spark}<span>Сгенерировать комикс</span>
        </button>
        <div class="gc-gen-status">
          <span id="genStatusLeft">Стиль: Манга B&amp;W</span>
          <span id="genStatusRight">Ctrl+Enter для старта</span>
        </div>
      </div>
    </aside>

    <section class="gc-stage" aria-label="Предпросмотр комикса">
      <div class="gc-stage-head">
        <div class="gc-stage-meta">
          <span class="gc-stage-title" id="stageTitle">ХУК НА ТЫСЯЧУ ОЧКОВ</span>
          <span class="gc-stage-tag" id="stageDims">1200x1200 HD</span>
          <span class="gc-stage-tag is-art" id="stageArtEngine">Manga Plates HD</span>
          <span class="gc-stage-tag" id="stageProvider">Demo</span>
        </div>
        <button type="button" class="gc-btn-mini" id="cycleDemoBtn">${ICONS.shuffle}<span>Другой демо-выпуск</span></button>
      </div>

      <div class="gc-canvas-mat">
        <canvas id="comicCanvas" width="1200" height="1200" aria-label="Холст 4-кадрового комикса"></canvas>
        <div class="gc-loading-veil" id="loadingVeil" aria-live="polite">
          <div class="gc-spinner"></div>
          <div class="gc-loading-lbl" id="loadingText">Helium пишет сценарий и подбирает арт...</div>
        </div>
      </div>

      <footer class="gc-action-bar">
        <div class="gc-action-group">
          <button type="button" class="gc-btn-sec" id="downloadBtn">${ICONS.download}<span>Скачать PNG</span></button>
          <button type="button" class="gc-btn-sec" id="copyBtn">${ICONS.copy}<span>Копировать PNG</span></button>
        </div>
        <div class="gc-action-group">
          <select id="channelSelect" class="gc-channel-select" aria-label="Канал Discord">
            <option value="">Загрузка каналов...</option>
          </select>
          <button type="button" class="gc-btn-discord" id="shareDiscordBtn">${ICONS.send}<span>Запостить в Discord</span></button>
        </div>
      </footer>
    </section>
  </main>

  <div class="gc-toast" id="gcToast" role="status" aria-live="polite"></div>

  <script>window.__GIGA_COMICS_BOOT__=${bootPayload};</script>
  <script>${COMICS_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
