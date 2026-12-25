import { escape } from '../render.js';

export interface GigaSearchPageOptions {
  publicBaseUrl?: string | null | undefined;
  initialQuery?: string | undefined;
  initialGame?: string | undefined;
  initialMode?: string | undefined;
}

type SearchModeId = 'build' | 'patch' | 'guide' | 'deals' | 'fps' | 'web';
type SearchGameId =
  | 'auto'
  | 'dota2'
  | 'deadlock'
  | 'cs2'
  | 'valorant'
  | 'genshin'
  | 'tarkov'
  | 'minecraft'
  | 'poe2';

const FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const SEARCH_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#09090c"/><rect x="2" y="2" width="28" height="28" rx="6.5" fill="none" stroke="#ffdb4d" stroke-opacity="0.36" stroke-width="1.5"/><circle cx="16" cy="16" r="6.5" fill="none" stroke="#ffdb4d" stroke-width="1.8"/><line x1="16" y1="6.5" x2="16" y2="10.2" stroke="#ffdb4d" stroke-width="1.8" stroke-linecap="round"/><line x1="16" y1="21.8" x2="16" y2="25.5" stroke="#ffdb4d" stroke-width="1.8" stroke-linecap="round"/><line x1="6.5" y1="16" x2="10.2" y2="16" stroke="#ffdb4d" stroke-width="1.8" stroke-linecap="round"/><line x1="21.8" y1="16" x2="25.5" y2="16" stroke="#ffdb4d" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="16" r="1.8" fill="#38bdf8"/></svg>',
)}`;

function svgIcon(paths: string, size = 15, cls = 'gs-ico'): string {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  reticle: svgIcon(
    '<circle cx="12" cy="12" r="7"/><line x1="12" y1="2.5" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="21.5" y2="12"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    17,
  ),
  search: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 14),
  arrowRight: svgIcon('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', 14),
  plus: svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 14),
  image: svgIcon(
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><polyline points="21 15 16 10 5 20"/>',
    15,
  ),
  close: svgIcon('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 13),
  clock: svgIcon('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', 13),
  gamepad: svgIcon(
    '<line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
    13,
  ),
  mic: svgIcon(
    '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    13,
  ),
  sliders: svgIcon(
    '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    13,
  ),
  spark: svgIcon(
    '<path d="M12 3l1.7 4.6L18.3 9.3l-4.6 1.7L12 15.6l-1.7-4.6L5.7 9.3l4.6-1.7L12 3Z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>',
    13,
  ),
  modeBuild: svgIcon('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>', 13),
  modePatch: svgIcon('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>', 13),
  modeGuide: svgIcon('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', 13),
  modeDeals: svgIcon('<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>', 13),
  modeFps: svgIcon('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>', 13),
  modeWeb: svgIcon('<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/>', 13),
};

interface ModeDef {
  id: SearchModeId;
  label: string;
  icon: string;
}

const MODES: readonly ModeDef[] = [
  { id: 'build', label: 'Билд / Мета', icon: ICONS.modeBuild },
  { id: 'patch', label: 'Патчи', icon: ICONS.modePatch },
  { id: 'guide', label: 'Гайд / Вики', icon: ICONS.modeGuide },
  { id: 'deals', label: 'Скидки', icon: ICONS.modeDeals },
  { id: 'fps', label: 'FPS / Фиксы', icon: ICONS.modeFps },
  { id: 'web', label: 'Веб', icon: ICONS.modeWeb },
];

function gameMarkSvg(inner: string): string {
  return `<svg class="gs-game-ico" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

const GAME_MARKS: Record<SearchGameId, string> = {
  auto: gameMarkSvg(
    '<circle cx="8" cy="8" r="5.5"/><line x1="8" y1="1.5" x2="8" y2="3.8"/><line x1="8" y1="12.2" x2="8" y2="14.5"/><line x1="1.5" y1="8" x2="3.8" y2="8"/><line x1="12.2" y1="8" x2="14.5" y2="8"/><circle cx="8" cy="8" r="1.3" fill="currentColor" stroke="none"/>',
  ),
  dota2: gameMarkSvg(
    '<rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2.4"/><line x1="4.4" y1="4.4" x2="11.6" y2="11.6" stroke-width="2"/><circle cx="11.1" cy="4.9" r="1.25" fill="currentColor" stroke="none"/><path d="M4.2 10.6L6.6 12.2H4.2Z" fill="currentColor" stroke="none"/>',
  ),
  deadlock: gameMarkSvg(
    '<path d="M1.8 8C3.6 4.7 6 3.5 8 3.5C10 3.5 12.4 4.7 14.2 8C12.4 11.3 10 12.5 8 12.5C6 12.5 3.6 11.3 1.8 8Z"/><path d="M8 5.4L9.4 8L8 10.6L6.6 8Z" fill="currentColor" stroke="none"/><line x1="8" y1="1.3" x2="8" y2="2.5"/><line x1="8" y1="13.5" x2="8" y2="14.7"/>',
  ),
  cs2: gameMarkSvg(
    '<circle cx="8" cy="8" r="4.4"/><line x1="8" y1="1.4" x2="8" y2="4.4"/><line x1="8" y1="11.6" x2="8" y2="14.6"/><line x1="1.4" y1="8" x2="4.4" y2="8"/><line x1="11.6" y1="8" x2="14.6" y2="8"/><rect x="7.2" y="7.2" width="1.6" height="1.6" fill="currentColor" stroke="none"/>',
  ),
  valorant: gameMarkSvg(
    '<path d="M2.2 3.5L7.6 12.6H9.9L4.5 3.5H2.2Z" fill="currentColor" stroke="none"/><path d="M13.8 3.5L10.3 9.4H12.5L13.8 7.2V3.5Z" fill="currentColor" stroke="none"/>',
  ),
  genshin: gameMarkSvg(
    '<path d="M8 1.4L9.7 6.3L14.6 8L9.7 9.7L8 14.6L6.3 9.7L1.4 8L6.3 6.3Z" fill="currentColor" stroke="none"/>',
  ),
  tarkov: gameMarkSvg(
    '<path d="M4.2 2.2H11.8L13.5 4V13.8H2.5V4L4.2 2.2Z"/><circle cx="8" cy="4.9" r="0.95" fill="currentColor" stroke="none"/><line x1="5.2" y1="9.2" x2="10.8" y2="9.2"/><line x1="8" y1="6.8" x2="8" y2="11.6"/>',
  ),
  minecraft: gameMarkSvg(
    '<polygon points="8 1.8 13.6 4.9 13.6 11.1 8 14.2 2.4 11.1 2.4 4.9"/><polyline points="2.4 4.9 8 8 13.6 4.9"/><line x1="8" y1="8" x2="8" y2="14.2"/>',
  ),
  poe2: gameMarkSvg(
    '<circle cx="8" cy="8" r="5.8"/><polygon points="8 3.7 11.2 8 8 12.3 4.8 8" fill="currentColor" stroke="none"/><circle cx="3.2" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="12.8" cy="8" r="1.1" fill="currentColor" stroke="none"/>',
  ),
};

interface GameDef {
  id: SearchGameId;
  label: string;
  mark: string;
}

const GAMES: readonly GameDef[] = [
  { id: 'auto', label: 'Любая', mark: GAME_MARKS.auto },
  { id: 'dota2', label: 'Dota 2', mark: GAME_MARKS.dota2 },
  { id: 'deadlock', label: 'Deadlock', mark: GAME_MARKS.deadlock },
  { id: 'cs2', label: 'CS2', mark: GAME_MARKS.cs2 },
  { id: 'valorant', label: 'Valorant', mark: GAME_MARKS.valorant },
  { id: 'genshin', label: 'Genshin', mark: GAME_MARKS.genshin },
  { id: 'tarkov', label: 'Tarkov', mark: GAME_MARKS.tarkov },
  { id: 'minecraft', label: 'Minecraft', mark: GAME_MARKS.minecraft },
  { id: 'poe2', label: 'PoE 2', mark: GAME_MARKS.poe2 },
];

interface StarterDef {
  tag: string;
  title: string;
  query: string;
  game: SearchGameId;
  mode: SearchModeId;
  icon: string;
}

const STARTERS: readonly StarterDef[] = [
  {
    tag: 'DOTA 2 · BUILD',
    title: 'Dota 2 · Pudge билд и контрпики',
    query: 'Dota 2 Pudge билд и контрпики',
    game: 'dota2',
    mode: 'build',
    icon: GAME_MARKS.dota2,
  },
  {
    tag: 'DEADLOCK · BUILD',
    title: 'Deadlock · Haze билд и матчапы',
    query: 'Deadlock Haze билд и матчапы',
    game: 'deadlock',
    mode: 'build',
    icon: GAME_MARKS.deadlock,
  },
  {
    tag: 'VALORANT · BUILD',
    title: 'Valorant · Jett абилки и оружие',
    query: 'Valorant Jett абилки и оружие',
    game: 'valorant',
    mode: 'build',
    icon: GAME_MARKS.valorant,
  },
  {
    tag: 'CS2 · FPS',
    title: 'CS2 · фикс FPS и лагов',
    query: 'CS2 фикс FPS и лагов',
    game: 'cs2',
    mode: 'fps',
    icon: GAME_MARKS.cs2,
  },
  {
    tag: 'GENSHIN · BUILD',
    title: 'Genshin Impact · билд Арлекино',
    query: 'Genshin Impact билд Арлекино',
    game: 'genshin',
    mode: 'build',
    icon: GAME_MARKS.genshin,
  },
  {
    tag: 'STEAM · DEALS',
    title: 'Скидки на Elden Ring и Cyberpunk',
    query: 'Скидки на Elden Ring и Cyberpunk',
    game: 'auto',
    mode: 'deals',
    icon: ICONS.modeDeals,
  },
];

function normalizeMode(raw: string | undefined): SearchModeId {
  const val = (raw ?? '').trim().toLowerCase();
  for (const m of MODES) {
    if (m.id === val) return m.id;
  }
  return 'build';
}

function normalizeGame(raw: string | undefined): SearchGameId {
  const val = (raw ?? '').trim().toLowerCase();
  for (const g of GAMES) {
    if (g.id === val) return g.id;
  }
  return 'auto';
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

const SEARCH_STYLE = `
:root {
  --bg: #09090c;
  --surface: #111116;
  --surface-2: #17171f;
  --surface-3: #1f1f2a;
  --line: rgba(255, 255, 255, 0.08);
  --line-hi: rgba(255, 255, 255, 0.14);
  --ink: #f4f5f8;
  --ink-2: #b4b6c4;
  --muted: #7b7d8e;
  --gold: #ffdb4d;
  --gold-hi: #ffe67a;
  --gold-soft: rgba(255, 219, 77, 0.10);
  --gold-line: rgba(255, 219, 77, 0.34);
  --cyan: #38bdf8;
  --cyan-soft: rgba(56, 189, 248, 0.11);
  --cyan-line: rgba(56, 189, 248, 0.30);
  --emerald: #34d399;
  --emerald-soft: rgba(52, 211, 153, 0.12);
  --emerald-line: rgba(52, 211, 153, 0.32);
  --danger: #fb7185;
  --danger-soft: rgba(251, 113, 133, 0.12);
  --danger-line: rgba(251, 113, 133, 0.32);
  --display: 'Manrope', 'Inter', system-ui, -apple-system, sans-serif;
  --body: 'Inter', 'Manrope', system-ui, -apple-system, sans-serif;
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
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}
body {
  background:
    radial-gradient(56% 32% at 50% -4%, rgba(255, 219, 77, 0.042), transparent 68%),
    radial-gradient(40% 24% at 86% 6%, rgba(56, 189, 248, 0.028), transparent 64%),
    var(--bg);
}
a { color: inherit; text-decoration: none; }
button, input, textarea, select { font: inherit; color: inherit; }
.gs-ico, .gs-game-ico, .gs-prov-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }
#gigaAiWidgetRoot { display: none !important; }

/* ── Fixed-Slot Resilient Image Pattern (Zero Broken Images / Zero CLS) ── */
.gs-img-slot {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  overflow: hidden;
  background: linear-gradient(150deg, #161722 0%, #0d0d14 100%);
  border: 1px solid var(--line-hi);
  vertical-align: middle;
}
.gs-img-slot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.gs-img-slot img[hidden],
.gs-img-slot.is-fb img {
  display: none !important;
}
.gs-img-slot.is-fb {
  background:
    radial-gradient(circle at 28% 24%, rgba(255, 219, 77, 0.11), transparent 68%),
    linear-gradient(155deg, #181926 0%, #0d0d13 100%);
  border-color: var(--line-hi);
}
.gs-img-slot.is-fb::after {
  content: attr(data-fb);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--ink-2);
  line-height: 1;
  text-transform: uppercase;
  user-select: none;
}
.gs-slot-portrait-169 {
  width: 116px;
  height: 65px;
  border-radius: 9px;
}
.gs-slot-portrait-169 img { object-position: center 22%; }
.gs-slot-portrait-169.is-fb::after { font-size: 14px; color: var(--gold); }
.gs-slot-portrait-11 {
  width: 64px;
  height: 64px;
  border-radius: 9px;
}
.gs-slot-portrait-11 img { object-position: center 18%; }
.gs-slot-portrait-11.is-fb::after { font-size: 13px; color: var(--gold); }
.gs-slot-badge {
  width: 14px;
  height: 14px;
  border-radius: 3px;
  border: 0;
  background: transparent;
}
.gs-slot-badge img { object-fit: contain; }
.gs-slot-badge.is-fb { background: rgba(255, 255, 255, 0.08); }
.gs-slot-badge.is-fb::after { font-size: 7.5px; }
.gs-slot-abil {
  width: 32px;
  height: 32px;
  border-radius: 7px;
  background: #12131c;
}
.gs-slot-abil img { object-fit: contain; padding: 1px; }
.gs-slot-abil.is-fb::after { font-size: 9.5px; }
.gs-slot-item-43 {
  width: 44px;
  height: 32px;
  border-radius: 5px;
  background: #0f1018;
}
.gs-slot-item-43 img { object-fit: cover; }
.gs-slot-item-43.is-fb::after { font-size: 9.5px; color: var(--gold); }
.gs-slot-item-11 {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  background: #0f1018;
}
.gs-slot-item-11 img { object-fit: contain; padding: 2px; }
.gs-slot-item-11.is-fb::after { font-size: 9.5px; color: var(--gold); }
.gs-slot-mu-169 {
  width: 36px;
  height: 20px;
  border-radius: 4px;
}
.gs-slot-mu-169.is-fb::after { font-size: 8px; }
.gs-slot-mu-11 {
  width: 28px;
  height: 28px;
  border-radius: 6px;
}
.gs-slot-mu-11 img { object-position: center 20%; }
.gs-slot-mu-11.is-fb::after { font-size: 8.5px; }
.gs-slot-src-thumb {
  width: 44px;
  height: 28px;
  border-radius: 5px;
  border-color: var(--line);
}
.gs-slot-src-thumb.is-fb::after { font-size: 8px; }
.gs-slot-steam {
  display: flex;
  width: 100%;
  aspect-ratio: 460 / 215;
  border: 0;
  border-bottom: 1px solid var(--line);
  border-radius: 0;
}
.gs-slot-steam.is-fb::after { font-size: 16px; letter-spacing: 0.12em; color: var(--muted); }
.gs-slot-deal {
  width: 40px;
  height: 24px;
  border-radius: 4px;
  border-color: var(--line);
}
.gs-slot-deal.is-fb::after { font-size: 8px; }
.gs-slot-dota {
  width: 44px;
  height: 44px;
  border-radius: 9px;
}
.gs-slot-dota.is-fb::after { font-size: 11px; color: var(--gold); }
.gs-slot-shot {
  width: 64px;
  height: 40px;
  border-radius: 6px;
}
.gs-slot-chip {
  width: 34px;
  height: 34px;
  border-radius: 7px;
  border-color: var(--line);
}
.gs-slot-rail-ent {
  width: 46px;
  height: 46px;
  border-radius: 9px;
}
.gs-slot-rail-ent-169 {
  width: 64px;
  height: 36px;
  border-radius: 7px;
}
.gs-slot-rail-ent.is-fb::after,
.gs-slot-rail-ent-169.is-fb::after { font-size: 11px; color: var(--gold); }

/* ── Topbar (52px) ── */
.gs-top {
  position: sticky;
  top: 0;
  z-index: 40;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 clamp(14px, 2.6vw, 28px);
  background: rgba(9, 9, 12, 0.88);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}
.gs-top-l {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.gs-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 4px 6px 4px 2px;
  border-radius: 9px;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--ink);
  font-family: var(--display);
  font-size: 14.5px;
  font-weight: 800;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.gs-brand:hover .gs-brand-mark {
  border-color: var(--gold);
  background: rgba(255, 219, 77, 0.16);
}
.gs-brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
  transition: border-color 0.16s, background 0.16s;
}
.gs-brand-tag {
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
.gs-new-btn {
  display: none;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
  color: var(--ink);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}
.gs-new-btn:hover {
  border-color: var(--gold-line);
  background: var(--gold-soft);
  color: var(--gold);
}
body.is-thread .gs-new-btn { display: inline-flex; }

.gs-top-r {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.gs-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}
.gs-nav-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid transparent;
  font-family: var(--display);
  font-size: 12px;
  font-weight: 600;
  color: var(--ink-2);
  white-space: nowrap;
  transition: color 0.14s, background 0.14s, border-color 0.14s;
}
.gs-nav-link:hover {
  color: var(--ink);
  background: var(--surface-2);
  border-color: var(--line);
}
.gs-engine-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  margin-left: 4px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  font-family: var(--mono);
  font-size: 11px;
  color: var(--ink-2);
  white-space: nowrap;
  max-width: 196px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--gold);
  flex: 0 0 auto;
}
.gs-dot.ok {
  background: var(--emerald);
  box-shadow: 0 0 8px rgba(52, 211, 153, 0.55);
}
.gs-dot.off {
  background: var(--muted);
}

/* ── State 1: Landing Hero ── */
.gs-landing {
  max-width: 840px;
  margin: 0 auto;
  padding: clamp(20px, 3.8vh, 42px) 18px 36px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}
body.is-thread .gs-landing { display: none; }

.gs-hero-head {
  text-align: center;
  margin-bottom: 18px;
}
.gs-hero-head h1 {
  margin: 0 0 7px;
  font-family: var(--display);
  font-size: clamp(26px, 3.1vw, 36px);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.03em;
  color: #ffffff;
}
.gs-hero-head p {
  margin: 0;
  font-size: 13.5px;
  color: var(--ink-2);
  line-height: 1.45;
}
.gs-hero-head kbd {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 5px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  font-family: var(--mono);
  font-size: 11px;
  color: var(--ink);
  vertical-align: 1px;
}

/* ── Omnibox Search Composer ── */
.gs-composer-wrap {
  position: relative;
}
.gs-composer {
  position: relative;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
  transition: border-color 0.16s, box-shadow 0.16s, background 0.16s;
}
.gs-composer:focus-within {
  border-color: var(--gold);
  box-shadow: 0 0 0 3px rgba(255, 219, 77, 0.13);
}
.gs-composer.drag-over {
  border-color: var(--cyan);
  border-style: dashed;
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.16);
}
.gs-input-row {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 13px 15px 9px;
}
.gs-textarea {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  min-height: 26px;
  max-height: 128px;
  resize: none;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--ink);
  font-family: var(--body);
  font-size: 15px;
  line-height: 1.48;
  padding: 0;
}
.gs-textarea::placeholder {
  color: var(--muted);
}
.gs-slash-hint {
  flex: 0 0 auto;
  margin-top: 2px;
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
  pointer-events: none;
  transition: opacity 0.15s;
}
.gs-composer:focus-within .gs-slash-hint,
.gs-composer.has-text .gs-slash-hint {
  opacity: 0;
}

/* Inline Vision Thumbnail Preview */
.gs-img-chip {
  display: none;
  align-items: center;
  gap: 9px;
  margin: 0 14px 10px;
  padding: 6px 8px 6px 6px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--cyan-line);
  max-width: 100%;
}
.gs-img-chip.on { display: inline-flex; }
.gs-img-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.gs-img-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.gs-img-title {
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-img-sub {
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--cyan);
}
.gs-img-rm {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-2);
  display: grid;
  place-items: center;
  cursor: pointer;
  margin-left: 2px;
  transition: background 0.14s, color 0.14s;
}
.gs-img-rm:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--ink);
}

/* Composer Footer */
.gs-composer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-top: 1px solid var(--line);
}
.gs-modes {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  min-width: 0;
}
.gs-mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 29px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, color 0.14s, border-color 0.14s;
}
.gs-mode-btn:hover {
  background: var(--surface-2);
  color: var(--ink);
}
.gs-mode-btn.active {
  background: var(--gold-soft);
  border-color: var(--gold-line);
  color: var(--gold);
}
.gs-composer-acts {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
.gs-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gs-icon-btn:hover {
  border-color: var(--line-hi);
  color: var(--ink);
  background: var(--surface-3);
}
.gs-icon-btn.has-img {
  border-color: var(--cyan-line);
  color: var(--cyan);
  background: var(--cyan-soft);
}
.gs-submit-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border-radius: 9px;
  border: 0;
  background: var(--gold);
  color: #09090c;
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, transform 0.12s, opacity 0.14s;
}
.gs-submit-btn:hover:not(:disabled) {
  background: var(--gold-hi);
}
.gs-submit-btn:active:not(:disabled) {
  transform: translateY(1px);
}
.gs-submit-btn:disabled {
  opacity: 0.48;
  cursor: wait;
}

/* Autocomplete Dropdown */
.gs-suggest {
  display: none;
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 6px);
  z-index: 50;
  padding: 5px;
  border-radius: 12px;
  background: #13131a;
  border: 1px solid var(--line-hi);
  box-shadow: 0 20px 44px rgba(0, 0, 0, 0.62);
}
.gs-suggest.open { display: block; }
.gs-suggest.upward {
  top: auto;
  bottom: calc(100% + 6px);
}
.gs-suggest-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--ink-2);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background 0.1s, color 0.1s;
}
.gs-suggest-item:hover,
.gs-suggest-item.active {
  background: var(--surface-3);
  color: var(--ink);
}
.gs-suggest-item.active .gs-ico {
  color: var(--gold);
}
.gs-suggest-txt {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Game Filter Strip */
.gs-games {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin-top: 12px;
  overflow-x: auto;
  padding: 2px 0;
  scrollbar-width: none;
}
.gs-games::-webkit-scrollbar { display: none; }
.gs-game-pill {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 29px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gs-game-pill .gs-game-ico {
  color: var(--muted);
  transition: color 0.14s;
}
.gs-game-pill:hover {
  border-color: var(--line-hi);
  color: var(--ink);
  background: var(--surface-2);
}
.gs-game-pill:hover .gs-game-ico {
  color: var(--gold);
}
.gs-game-pill.active {
  background: var(--ink);
  color: #09090c;
  border-color: transparent;
  font-weight: 800;
}
.gs-game-pill.active .gs-game-ico {
  color: #09090c;
}

/* 6 Starter Cards (2x3 desktop grid) */
.gs-starters {
  margin-top: 20px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.gs-starter {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 7px;
  padding: 12px 13px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, transform 0.12s;
}
.gs-starter:hover {
  border-color: var(--line-hi);
  background: var(--surface-2);
  transform: translateY(-1px);
}
.gs-starter-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--muted);
}
.gs-starter-tag {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--muted);
}
.gs-starter:hover .gs-starter-top {
  color: var(--gold);
}
.gs-starter-title {
  font-family: var(--display);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.32;
  color: var(--ink);
}

/* Recent Searches */
.gs-recent {
  display: none;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
.gs-recent.on { display: block; }
.gs-recent-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.gs-recent-lbl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.gs-recent-clear {
  border: 0;
  background: transparent;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 11px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}
.gs-recent-clear:hover {
  color: var(--ink);
  background: var(--surface-2);
}
.gs-recent-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.gs-recent-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-2);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gs-recent-chip:hover {
  border-color: var(--line-hi);
  color: var(--ink);
  background: var(--surface-2);
}
.gs-recent-q {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 240px;
}
.gs-recent-meta {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
}

/* ── State 2: Thread / Results Workspace ── */
.gs-workspace {
  display: none;
  max-width: 1200px;
  margin: 0 auto;
  padding: 22px clamp(14px, 2.6vw, 28px) 168px;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 28px;
  align-items: start;
}
body.is-thread .gs-workspace { display: grid; }

.gs-thread {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 28px;
}
.gs-turn {
  min-width: 0;
  padding-bottom: 26px;
  border-bottom: 1px solid var(--line);
}
.gs-turn:last-child {
  border-bottom: 0;
  padding-bottom: 4px;
}

.gs-turn-head {
  margin-bottom: 14px;
}
.gs-turn-q {
  margin: 0 0 8px;
  font-family: var(--display);
  font-size: clamp(20px, 2.2vw, 26px);
  font-weight: 800;
  line-height: 1.22;
  letter-spacing: -0.025em;
  color: #ffffff;
  word-break: break-word;
}
.gs-turn:not(:first-child) .gs-turn-q {
  font-size: clamp(18px, 1.9vw, 22px);
}
.gs-turn-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.gs-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--line);
  background: var(--surface);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--ink-2);
}
.gs-pill.game {
  border-color: var(--gold-line);
  background: var(--gold-soft);
  color: var(--gold);
}
.gs-pill.vision {
  border-color: var(--cyan-line);
  background: var(--cyan-soft);
  color: var(--cyan);
}
.gs-pill.tel {
  color: var(--muted);
}

.gs-turn-shot {
  margin-top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px 6px 6px;
  border-radius: 10px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
}
.gs-turn-shot img {
  width: 64px;
  height: 40px;
  object-fit: cover;
  border-radius: 6px;
  background: #09090c;
  display: block;
}
.gs-turn-shot span {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--ink-2);
}

/* Sources Strip */
.gs-sec-lbl {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--muted);
}
.gs-sources-strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 6px;
  margin-bottom: 16px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.14) transparent;
}
.gs-sources-strip::-webkit-scrollbar { height: 5px; }
.gs-sources-strip::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.14);
  border-radius: 999px;
}
.gs-src-card {
  flex: 0 0 226px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 7px;
  padding: 9px 11px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--surface);
  transition: border-color 0.15s, background 0.15s, box-shadow 0.2s;
}
.gs-src-card:hover {
  border-color: var(--cyan-line);
  background: var(--surface-2);
}
.gs-src-card.highlight,
.gs-rail-src-item.highlight {
  border-color: var(--gold) !important;
  background: var(--gold-soft) !important;
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.22);
}
.gs-src-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.gs-src-idx {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 5px;
  background: var(--cyan-soft);
  border: 1px solid var(--cyan-line);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  color: var(--cyan);
}
.gs-kind-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  white-space: nowrap;
  max-width: 162px;
  overflow: hidden;
}
.gs-kind-pill span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-kind-pill.steam { color: var(--cyan); border-color: var(--cyan-line); background: var(--cyan-soft); }
.gs-kind-pill.dota { color: var(--gold); border-color: var(--gold-line); background: var(--gold-soft); }
.gs-kind-pill.deadlock { color: #f5b971; border-color: rgba(245, 185, 113, 0.34); background: rgba(245, 185, 113, 0.11); }
.gs-kind-pill.valorant { color: var(--danger); border-color: var(--danger-line); background: var(--danger-soft); }
.gs-kind-pill.deals { color: var(--emerald); border-color: var(--emerald-line); background: var(--emerald-soft); }
.gs-kind-pill.wiki { color: #cbd5e1; border-color: rgba(203, 213, 225, 0.24); background: rgba(203, 213, 225, 0.08); }
.gs-src-body {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.gs-src-title {
  flex: 1 1 auto;
  min-width: 0;
  font-family: var(--display);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.32;
  color: var(--ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.gs-src-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.gs-src-domain {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.gs-src-date {
  flex: 0 0 auto;
  font-family: var(--mono);
  font-size: 9.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

/* ── Main Column Pro Build & Matchup Telemetry Board ── */
.gs-tboard {
  position: relative;
  margin: 0 0 18px;
  border-radius: 14px;
  border: 1px solid var(--line-hi);
  background: linear-gradient(180deg, #14141c 0%, #101016 100%);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 219, 77, 0.14);
  font-variant-numeric: tabular-nums;
  overflow: visible;
}
.gs-tb-hero {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid var(--line);
  border-radius: 13px 13px 0 0;
  background:
    radial-gradient(65% 120% at 0% 0%, rgba(255, 219, 77, 0.055), transparent 65%),
    rgba(255, 255, 255, 0.015);
}
.gs-tb-ident {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.gs-tb-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.gs-tb-name {
  margin: 0;
  font-family: var(--display);
  font-size: 19px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: #ffffff;
}
.gs-tb-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 21px;
  padding: 0 7px;
  border-radius: 6px;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
}
.gs-tb-badge.tone-str { color: #f87171; background: rgba(248, 113, 113, 0.12); border-color: rgba(248, 113, 113, 0.34); }
.gs-tb-badge.tone-agi { color: var(--emerald); background: var(--emerald-soft); border-color: var(--emerald-line); }
.gs-tb-badge.tone-int,
.gs-tb-badge.tone-cyan { color: var(--cyan); background: var(--cyan-soft); border-color: var(--cyan-line); }
.gs-tb-badge.tone-uni,
.gs-tb-badge.tone-gold { color: var(--gold); background: var(--gold-soft); border-color: var(--gold-line); }
.gs-tb-sub {
  font-size: 12px;
  color: var(--ink-2);
  line-height: 1.3;
}
.gs-tb-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.gs-tb-tag {
  font-family: var(--mono);
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--muted);
}

/* Abilities Row + Crisp Hover Popover */
.gs-tb-abilities {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 3px;
}
.gs-abil-tile {
  position: relative;
  display: inline-flex;
  border-radius: 7px;
  outline: none;
  cursor: default;
}
.gs-abil-tile:hover .gs-slot-abil,
.gs-abil-tile:focus-visible .gs-slot-abil {
  border-color: var(--gold-line);
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.16);
}
.gs-abil-key {
  position: absolute;
  right: -3px;
  bottom: -3px;
  min-width: 15px;
  height: 14px;
  padding: 0 3px;
  border-radius: 4px;
  background: rgba(9, 9, 12, 0.94);
  border: 1px solid var(--line-hi);
  font-family: var(--mono);
  font-size: 8.5px;
  font-weight: 800;
  line-height: 12px;
  text-align: center;
  color: var(--gold);
  pointer-events: none;
}
.gs-tip {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 9px);
  transform: translate(-50%, 4px);
  width: max-content;
  min-width: 150px;
  max-width: 248px;
  padding: 8px 10px;
  border-radius: 9px;
  background: #0c0c12;
  border: 1px solid var(--line-hi);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.78);
  text-align: left;
  z-index: 48;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 0.13s ease, transform 0.13s ease, visibility 0.13s;
}
.gs-abil-tile:hover .gs-tip,
.gs-abil-tile:focus-visible .gs-tip,
.gs-item-tile:hover .gs-tip,
.gs-item-tile:focus-visible .gs-tip {
  opacity: 1;
  visibility: visible;
  transform: translate(-50%, 0);
}
.gs-abil-tile:first-child .gs-tip {
  left: 0;
  transform: translate(0, 4px);
}
.gs-abil-tile:first-child:hover .gs-tip,
.gs-abil-tile:first-child:focus-visible .gs-tip {
  transform: translate(0, 0);
}
.gs-tip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 3px;
}
.gs-tip-title {
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
  line-height: 1.25;
}
.gs-tip-badge {
  flex: 0 0 auto;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  color: var(--gold);
}
.gs-tip-stat {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--cyan);
  margin-bottom: 3px;
}
.gs-tip-desc {
  font-size: 11px;
  line-height: 1.42;
  color: var(--ink-2);
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* KPI Strip */
.gs-tb-kpis {
  display: flex;
  align-items: stretch;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 6px;
}
.gs-tb-kpis.grid-2x2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(88px, 1fr));
}
.gs-kpi {
  min-width: 82px;
  padding: 7px 10px;
  border-radius: 9px;
  background: rgba(9, 9, 12, 0.56);
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.gs-kpi-lbl {
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
  white-space: nowrap;
}
.gs-kpi-val {
  margin-top: 2px;
  font-family: var(--mono);
  font-size: 15px;
  font-weight: 800;
  line-height: 1.15;
  color: #ffffff;
  white-space: nowrap;
}
.gs-kpi-val.tone-good { color: var(--emerald); }
.gs-kpi-val.tone-bad { color: var(--danger); }
.gs-kpi-val.tone-gold { color: var(--gold); }
.gs-kpi-sub {
  margin-top: 2px;
  font-family: var(--mono);
  font-size: 9.5px;
  color: var(--muted);
  white-space: nowrap;
}

/* Section Headers Inside Telemetry Board */
.gs-tb-sec {
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
}
.gs-tb-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}
.gs-tb-sec-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-2);
}
.gs-tb-sec-hint {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
}

/* Dota 2 5-Bracket WR Sparkbar */
.gs-rank-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}
.gs-rank-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.gs-rank-val {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 800;
  color: var(--ink-2);
  line-height: 1;
}
.gs-rank-val.good { color: var(--emerald); }
.gs-rank-val.bad { color: var(--danger); }
.gs-rank-plot {
  position: relative;
  width: 100%;
  height: 44px;
  padding: 0 18%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  border-radius: 6px;
  background: rgba(9, 9, 12, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.045);
}
.gs-rank-ref {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 50%;
  border-top: 1px dashed rgba(255, 255, 255, 0.14);
  pointer-events: none;
}
.gs-rank-bar {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 34px;
  min-height: 4px;
  border-radius: 4px 4px 1px 1px;
  background: var(--ink-2);
  transition: opacity 0.15s;
}
.gs-rank-bar.good { background: var(--emerald); }
.gs-rank-bar.bad { background: var(--danger); }
.gs-rank-lbl {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.gs-rank-picks {
  font-family: var(--mono);
  font-size: 9px;
  color: rgba(123, 125, 142, 0.78);
  line-height: 1;
}

/* 4-Phase Illustrated Build Progression Grid */
.gs-phases-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 9px;
}
.gs-phases-grid.cols-4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.gs-phases-grid.cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
@media (max-width: 720px) {
  .gs-phases-grid.cols-3,
  .gs-phases-grid.cols-4 {
    grid-template-columns: 1fr;
  }
}
.gs-phase-col {
  padding: 9px;
  border-radius: 10px;
  background: rgba(9, 9, 12, 0.46);
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.gs-phase-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--display);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ink);
  min-width: 0;
}
.gs-phase-step {
  flex: 0 0 auto;
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
}
.gs-phase-lbl {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gs-phase-items {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  gap: 6px;
}
.gs-item-tile {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 4px 5px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  text-align: center;
  outline: none;
  transition: border-color 0.14s, background 0.14s;
}
.gs-item-tile:hover,
.gs-item-tile:focus-visible {
  border-color: var(--gold-line);
  background: var(--surface-3);
}
.gs-item-ico-wrap {
  position: relative;
  display: inline-flex;
}
.gs-item-cost {
  position: absolute;
  right: -4px;
  bottom: -3px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(9, 9, 12, 0.90);
  border: 1px solid rgba(255, 219, 77, 0.28);
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  line-height: 1.1;
  color: var(--gold);
  pointer-events: none;
}
.gs-item-name {
  width: 100%;
  font-family: var(--display);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.22;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-item-stat {
  width: 100%;
  font-family: var(--mono);
  font-size: 9.5px;
  line-height: 1.1;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-phase-col:first-child .gs-item-tile:nth-child(odd) .gs-tip {
  left: 0;
  transform: translate(0, 4px);
}
.gs-phase-col:first-child .gs-item-tile:nth-child(odd):hover .gs-tip,
.gs-phase-col:first-child .gs-item-tile:nth-child(odd):focus-visible .gs-tip {
  transform: translate(0, 0);
}
.gs-phase-col:last-child .gs-item-tile:nth-child(even) .gs-tip {
  left: auto;
  right: 0;
  transform: translate(0, 4px);
}
.gs-phase-col:last-child .gs-item-tile:nth-child(even):hover .gs-tip,
.gs-phase-col:last-child .gs-item-tile:nth-child(even):focus-visible .gs-tip {
  transform: translate(0, 0);
}

/* Interactive Matchup Proof Matrix */
.gs-mu-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.gs-mu-grid.single {
  grid-template-columns: minmax(0, 1fr);
}
.gs-mu-panel {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.gs-mu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 3px;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--ink-2);
}
.gs-mu-head-l {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.gs-mu-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex: 0 0 auto;
}
.gs-mu-dot.good { background: var(--emerald); box-shadow: 0 0 8px rgba(52, 211, 153, 0.55); }
.gs-mu-dot.bad { background: var(--danger); box-shadow: 0 0 8px rgba(251, 113, 133, 0.55); }
.gs-mu-dot.syn { background: var(--cyan); box-shadow: 0 0 8px rgba(56, 189, 248, 0.55); }
.gs-mu-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.045);
  background: rgba(9, 9, 12, 0.42);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s, transform 0.1s;
}
.gs-mu-row:hover {
  background: var(--surface-2);
  border-color: var(--line-hi);
  transform: translateY(-1px);
}
.gs-mu-panel.good .gs-mu-row:hover { border-color: var(--emerald-line); }
.gs-mu-panel.bad .gs-mu-row:hover { border-color: var(--danger-line); }
.gs-mu-synergy .gs-mu-row:hover { border-color: var(--cyan-line); }
.gs-mu-mid {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gs-mu-name-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.gs-mu-name {
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-mu-games {
  flex: 0 0 auto;
  font-family: var(--mono);
  font-size: 9.5px;
  color: var(--muted);
  white-space: nowrap;
}
.gs-mu-track {
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}
.gs-mu-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--ink-2);
}
.gs-mu-fill.good { background: var(--emerald); }
.gs-mu-fill.bad { background: var(--danger); }
.gs-mu-fill.syn { background: var(--cyan); }
.gs-mu-nums {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
}
.gs-mu-wr {
  font-family: var(--mono);
  font-size: 11.5px;
  font-weight: 800;
  color: #ffffff;
  min-width: 40px;
  text-align: right;
}
.gs-mu-delta {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  min-width: 44px;
  text-align: center;
}
.gs-mu-delta.pos {
  color: var(--emerald);
  background: var(--emerald-soft);
  border: 1px solid var(--emerald-line);
}
.gs-mu-delta.neg {
  color: var(--danger);
  background: var(--danger-soft);
  border: 1px solid var(--danger-line);
}
.gs-mu-delta.neu {
  color: var(--ink-2);
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.gs-mu-synergy {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}
.gs-mu-syn-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

/* Telemetry Board Footer */
.gs-tb-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 0 0 13px 13px;
  background: rgba(9, 9, 12, 0.44);
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--muted);
}
.gs-tb-foot-l {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.gs-tb-src-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--cyan);
  font-weight: 700;
  transition: color 0.14s;
}
.gs-tb-src-link:hover { color: var(--gold); }

/* Loading Skeleton */
.gs-loading-box {
  padding: 14px 0 4px;
}
.gs-step-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  margin-bottom: 14px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--ink-2);
}
.gs-pulse-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--gold);
  animation: gsPulse 1.2s ease-in-out infinite;
}
@keyframes gsPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(0.8); }
}
.gs-skel-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 16px;
}
.gs-skel-card {
  height: 68px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: linear-gradient(90deg, var(--surface) 25%, var(--surface-2) 50%, var(--surface) 75%);
  background-size: 200% 100%;
  animation: gsShimmer 1.35s linear infinite;
}
.gs-skel-lines {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.gs-skel-line {
  height: 13px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--surface) 25%, var(--surface-2) 50%, var(--surface) 75%);
  background-size: 200% 100%;
  animation: gsShimmer 1.35s linear infinite;
}
@keyframes gsShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* Markdown Answer Prose */
.gs-md {
  font-family: var(--body);
  font-size: 14.5px;
  line-height: 1.68;
  color: #e4e6ef;
  word-break: break-word;
}
.gs-md > *:first-child { margin-top: 0; }
.gs-md > *:last-child { margin-bottom: 0; }
.gs-md h1, .gs-md h2, .gs-md h3 {
  font-family: var(--display);
  color: #ffffff;
  letter-spacing: -0.02em;
  margin: 18px 0 8px;
  line-height: 1.28;
}
.gs-md h1 { font-size: 18px; font-weight: 800; }
.gs-md h2 { font-size: 16.5px; font-weight: 800; }
.gs-md h3 { font-size: 15px; font-weight: 700; color: var(--gold); }
.gs-md p { margin: 0 0 11px; }
.gs-md ul, .gs-md ol {
  margin: 0 0 12px;
  padding-left: 20px;
}
.gs-md li { margin: 4px 0; }
.gs-md li::marker { color: var(--muted); }
.gs-md strong { color: #ffffff; font-weight: 700; }
.gs-md em { color: #d6d9e6; }
.gs-md a {
  color: var(--cyan);
  text-decoration: underline;
  text-decoration-color: rgba(56, 189, 248, 0.35);
  text-underline-offset: 3px;
}
.gs-md a:hover { text-decoration-color: var(--cyan); }
.gs-md code {
  font-family: var(--mono);
  font-size: 12.5px;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: #f8fafc;
}
.gs-md blockquote {
  margin: 12px 0;
  padding: 8px 13px;
  border-left: 2px solid var(--gold);
  background: var(--surface);
  border-radius: 0 8px 8px 0;
  color: var(--ink-2);
}
.gs-code-wrap {
  margin: 12px 0;
  border-radius: 10px;
  border: 1px solid var(--line-hi);
  background: #0d0d12;
  overflow: hidden;
}
.gs-code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 11px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
}
.gs-code-copy {
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  border-radius: 6px;
  padding: 2px 8px;
  font-family: var(--mono);
  font-size: 10.5px;
  cursor: pointer;
}
.gs-code-copy:hover {
  color: var(--ink);
  border-color: var(--line-hi);
}
.gs-code-wrap pre {
  margin: 0;
  padding: 11px 13px;
  overflow-x: auto;
  font-family: var(--mono);
  font-size: 12.5px;
  line-height: 1.55;
  color: #e6e9f4;
}
.gs-code-wrap pre code {
  border: 0;
  background: transparent;
  padding: 0;
}
.gs-table-wrap {
  margin: 12px 0;
  overflow-x: auto;
  border-radius: 10px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
}
.gs-md table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.gs-md th, .gs-md td {
  padding: 8px 11px;
  text-align: left;
  border-bottom: 1px solid var(--line);
}
.gs-md th {
  font-family: var(--display);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ink-2);
  background: var(--surface-2);
  white-space: nowrap;
}
.gs-md tr:last-child td { border-bottom: 0; }

/* Inline Citation Chips */
.gs-cite {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 18px;
  padding: 0 5px;
  margin: 0 2px;
  border-radius: 5px;
  border: 1px solid var(--cyan-line);
  background: var(--cyan-soft);
  color: var(--cyan);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
  vertical-align: 1px;
  cursor: pointer;
  transition: background 0.14s, color 0.14s, border-color 0.14s;
}
.gs-cite:hover {
  background: var(--cyan);
  border-color: var(--cyan);
  color: #09090c;
}

/* Error Card */
.gs-error-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 15px;
  border-radius: 12px;
  border: 1px solid var(--danger-line);
  background: var(--danger-soft);
  color: #ffe4e8;
  font-size: 13px;
}
.gs-retry-btn {
  flex: 0 0 auto;
  height: 30px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--danger-line);
  background: rgba(9, 9, 12, 0.55);
  color: #ffffff;
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.gs-retry-btn:hover { background: rgba(9, 9, 12, 0.85); }

/* Action Bar & Discord Share */
.gs-actions {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.gs-act-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 31px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gs-act-btn:hover:not(:disabled) {
  border-color: var(--gold-line);
  color: var(--ink);
  background: var(--surface-2);
}
.gs-act-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.gs-act-btn.ok {
  border-color: var(--emerald-line);
  background: var(--emerald-soft);
  color: var(--emerald);
}
.gs-discord-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.gs-discord-select {
  height: 31px;
  max-width: 196px;
  padding: 0 26px 0 9px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 11px;
  outline: none;
  cursor: pointer;
}
.gs-discord-select:focus {
  border-color: var(--gold-line);
  color: var(--ink);
}
.gs-discord-select option {
  background: #111116;
  color: #f4f5f8;
}
.gs-discord-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 31px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid var(--gold-line);
  background: var(--gold-soft);
  color: var(--gold);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, color 0.14s;
}
.gs-discord-btn:hover:not(:disabled) {
  background: var(--gold);
  color: #09090c;
  border-color: var(--gold);
}
.gs-discord-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
  border-color: var(--line);
  background: var(--surface);
  color: var(--muted);
}
.gs-discord-btn.sent {
  border-color: var(--emerald-line);
  background: var(--emerald-soft);
  color: var(--emerald);
}

/* Follow-ups */
.gs-followups {
  margin-top: 16px;
}
.gs-followup-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--surface);
  overflow: hidden;
}
.gs-followup-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 10px 13px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s, color 0.14s;
}
.gs-followup-btn:last-child { border-bottom: 0; }
.gs-followup-btn:hover {
  background: var(--surface-2);
  color: var(--ink);
}
.gs-followup-btn:hover .gs-ico {
  color: var(--gold);
  transform: translateX(2px);
}
.gs-followup-btn .gs-ico { transition: transform 0.14s, color 0.14s; color: var(--muted); }

/* ── Right Rail: Live Gaming Telemetry HUD (320px sticky) ── */
.gs-rail {
  position: sticky;
  top: 70px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding-bottom: 92px;
}
.gs-rail-ent-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.gs-rail-ent-info {
  min-width: 0;
  flex: 1 1 auto;
}
.gs-rail-ent-name {
  font-family: var(--display);
  font-size: 15px;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-rail-ent-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-hud-card {
  border-radius: 13px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
  overflow: hidden;
}
.gs-hud-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 13px;
  border-bottom: 1px solid var(--line);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.gs-hud-head > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.gs-hud-body {
  padding: 12px 13px;
}

/* Steam Card */
.gs-steam-img-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 460 / 215;
  background: #0d0d13;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
}
.gs-steam-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.gs-steam-title {
  margin: 0 0 8px;
  font-family: var(--display);
  font-size: 15.5px;
  font-weight: 800;
  line-height: 1.25;
  color: #ffffff;
}
.gs-steam-stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}
.gs-online-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--emerald);
}
.gs-online-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--emerald);
  box-shadow: 0 0 8px rgba(52, 211, 153, 0.7);
  animation: gsPulse 1.8s ease-in-out infinite;
}
.gs-price-wrap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--ink);
}
.gs-disc-badge {
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--emerald-soft);
  border: 1px solid var(--emerald-line);
  color: var(--emerald);
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
}
.gs-patch-box {
  padding: 9px 10px;
  margin-bottom: 10px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.gs-patch-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 4px;
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
}
.gs-patch-link {
  display: block;
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.32;
  color: var(--ink);
}
.gs-patch-link:hover { color: var(--cyan); }
.gs-hud-cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 32px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  transition: border-color 0.14s, background 0.14s, color 0.14s;
}
.gs-hud-cta:hover {
  border-color: var(--cyan-line);
  background: var(--cyan-soft);
  color: var(--cyan);
}

/* OpenDota Hero Card */
.gs-dota-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 9px;
}
.gs-dota-ico {
  width: 44px;
  height: 44px;
  border-radius: 9px;
  object-fit: cover;
  border: 1px solid var(--line-hi);
  background: #0d0d13;
  flex: 0 0 auto;
}
.gs-dota-name-row {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.gs-dota-name {
  font-family: var(--display);
  font-size: 15.5px;
  font-weight: 800;
  color: #ffffff;
}
.gs-attr-badge {
  padding: 1px 6px;
  border-radius: 5px;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border: 1px solid var(--line-hi);
}
.gs-attr-str { color: #f87171; background: rgba(248, 113, 113, 0.12); border-color: rgba(248, 113, 113, 0.34); }
.gs-attr-agi { color: var(--emerald); background: var(--emerald-soft); border-color: var(--emerald-line); }
.gs-attr-int { color: var(--cyan); background: var(--cyan-soft); border-color: var(--cyan-line); }
.gs-attr-uni { color: var(--gold); background: var(--gold-soft); border-color: var(--gold-line); }

.gs-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}
.gs-role-chip {
  font-family: var(--mono);
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  color: var(--ink-2);
}
.gs-wr-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 10px 0 12px;
}
.gs-wr-tile {
  padding: 8px 10px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.gs-wr-lbl {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.gs-wr-val {
  margin-top: 2px;
  font-family: var(--mono);
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}
.gs-wr-val.good { color: var(--emerald); }
.gs-wr-val.low { color: var(--danger); }
.gs-wr-sub {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
}

.gs-items-stages {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 11px;
}
.gs-stage-lbl {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--muted);
  margin-bottom: 4px;
}
.gs-item-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.gs-item-tag {
  font-family: var(--mono);
  font-size: 10.5px;
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--surface-2);
  border: 1px solid var(--line-hi);
  color: var(--ink);
}

/* CheapShark Deals Card */
.gs-deals-list {
  display: flex;
  flex-direction: column;
}
.gs-deal-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 9px;
  padding: 9px 13px;
  border-bottom: 1px solid var(--line);
  transition: background 0.14s;
}
.gs-deal-row:last-child { border-bottom: 0; }
.gs-deal-row:hover { background: var(--surface-2); }
.gs-deal-l {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 auto;
}
.gs-deal-thumb {
  width: 38px;
  height: 22px;
  border-radius: 4px;
  object-fit: cover;
  background: #0d0d13;
  flex: 0 0 auto;
}
.gs-deal-info {
  min-width: 0;
}
.gs-deal-title {
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gs-deal-store {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
}
.gs-deal-r {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
.gs-deal-price {
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  color: #ffffff;
}
.gs-deal-retail {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--muted);
  text-decoration: line-through;
}

/* Right Rail Sources Directory */
.gs-rail-src-list {
  display: flex;
  flex-direction: column;
}
.gs-rail-src-item {
  display: block;
  padding: 10px 13px;
  border-bottom: 1px solid var(--line);
  transition: background 0.14s, border-color 0.14s;
}
.gs-rail-src-item:last-child { border-bottom: 0; }
.gs-rail-src-item:hover { background: var(--surface-2); }
.gs-rail-src-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}
.gs-rail-src-dom {
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gs-rail-src-title {
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--ink);
  margin-bottom: 3px;
}
.gs-rail-src-snip {
  font-size: 11.5px;
  line-height: 1.42;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ── Sticky Bottom Follow-Up Dock ── */
.gs-dock {
  display: none;
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 35;
  pointer-events: none;
  background: transparent;
}
body.is-thread .gs-dock { display: block; }
.gs-dock-grid {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 clamp(14px, 2.6vw, 28px);
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 28px;
}
.gs-dock-col {
  pointer-events: auto;
  position: relative;
  padding: 20px 0 14px;
}
.gs-dock-col::before {
  content: '';
  position: absolute;
  inset: 0 -10px 0 -10px;
  background: linear-gradient(180deg, rgba(9, 9, 12, 0) 0%, rgba(9, 9, 12, 0.92) 36%, #09090c 100%);
  pointer-events: none;
  z-index: -1;
}
.gs-dock .gs-composer {
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
}
.gs-dock .gs-input-row {
  padding: 10px 13px 7px;
}
.gs-dock .gs-textarea {
  font-size: 14px;
  max-height: 92px;
}
.gs-dock-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.gs-mini-select {
  height: 29px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 11.5px;
  font-weight: 600;
  outline: none;
  cursor: pointer;
}
.gs-mini-select:focus {
  border-color: var(--gold-line);
  color: var(--ink);
}
.gs-mini-select option {
  background: #111116;
  color: #f4f5f8;
}

/* Toast */
.gs-toast {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 60;
  padding: 9px 13px;
  border-radius: 10px;
  border: 1px solid var(--line-hi);
  background: #17171f;
  color: var(--ink);
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 600;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.55);
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
  transition: opacity 0.18s, transform 0.18s;
}
.gs-toast.show {
  opacity: 1;
  transform: translateY(0);
}
.gs-toast.err {
  border-color: var(--danger-line);
  color: #ffe4e8;
}

/* ── Responsive ── */
@media (max-width: 980px) {
  .gs-workspace {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
  .gs-rail {
    position: static;
  }
  .gs-dock-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 760px) {
  .gs-brand-tag { display: none; }
  .gs-nav-link span { display: none; }
  .gs-nav-link { padding: 0 7px; }
  .gs-engine-pill { max-width: 126px; padding: 0 8px; }
  .gs-starters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gs-games { justify-content: flex-start; }
  .gs-composer-foot { flex-wrap: wrap; }
  .gs-skel-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gs-tb-hero { grid-template-columns: auto minmax(0, 1fr); }
  .gs-tb-kpis { grid-column: 1 / -1; justify-content: flex-start; }
  .gs-phases-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 700px) {
  .gs-mu-grid,
  .gs-mu-syn-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 520px) {
  .gs-starters { grid-template-columns: minmax(0, 1fr); }
  .gs-engine-pill { display: none; }
  .gs-new-btn span { display: none; }
  .gs-new-btn { padding: 0 8px; }
  .gs-phases-grid { grid-template-columns: minmax(0, 1fr); }
}
`;

const SEARCH_CLIENT_SCRIPT = String.raw`(function () {
  'use strict';

  var HISTORY_KEY = 'giga_search_history_v1';
  var CHANNEL_KEY = 'giga_search_discord_channel_v1';
  var MAX_IMAGE_BYTES = 4 * 1024 * 1024;
  var ALLOWED_MIMES = {
    'image/png': true,
    'image/jpeg': true,
    'image/webp': true,
    'image/gif': true
  };

  var MODE_LABELS = {
    build: 'Билд / Мета',
    patch: 'Патчи',
    guide: 'Гайд / Вики',
    deals: 'Скидки',
    fps: 'FPS / Фиксы',
    web: 'Веб'
  };

  var GAME_LABELS = {
    auto: 'Любая',
    dota2: 'Dota 2',
    deadlock: 'Deadlock',
    cs2: 'CS2',
    valorant: 'Valorant',
    genshin: 'Genshin',
    tarkov: 'Tarkov',
    minecraft: 'Minecraft',
    poe2: 'PoE 2'
  };

  var SVG = {
    search: '<svg class="gs-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    copy: '<svg class="gs-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg class="gs-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    send: '<svg class="gs-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    arrowRight: '<svg class="gs-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    external: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
    layers: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    tag: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    globe: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/></svg>',
    chart: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="20" x2="20" y2="20"/><rect x="5" y="12" width="3" height="8" rx="0.8"/><rect x="10.5" y="7" width="3" height="13" rx="0.8"/><rect x="16" y="4" width="3" height="16" rx="0.8"/></svg>',
    matchup: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M14.5 6.5L18 3h3v3l-3.5 3.5"/><path d="M5 14l4 4"/><path d="M7 17l-3 3"/></svg>'
  };

  var GAME_MARKS = {
    dota2: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2.4"/><line x1="4.4" y1="4.4" x2="11.6" y2="11.6" stroke-width="2"/><circle cx="11.1" cy="4.9" r="1.25" fill="currentColor" stroke="none"/><path d="M4.2 10.6L6.6 12.2H4.2Z" fill="currentColor" stroke="none"/></svg>',
    deadlock: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.8 8C3.6 4.7 6 3.5 8 3.5C10 3.5 12.4 4.7 14.2 8C12.4 11.3 10 12.5 8 12.5C6 12.5 3.6 11.3 1.8 8Z"/><path d="M8 5.4L9.4 8L8 10.6L6.6 8Z" fill="currentColor" stroke="none"/></svg>',
    cs2: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="4.4"/><line x1="8" y1="1.4" x2="8" y2="4.4"/><line x1="8" y1="11.6" x2="8" y2="14.6"/><line x1="1.4" y1="8" x2="4.4" y2="8"/><line x1="11.6" y1="8" x2="14.6" y2="8"/></svg>',
    valorant: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.2 3.5L7.6 12.6H9.9L4.5 3.5H2.2Z" fill="currentColor"/><path d="M13.8 3.5L10.3 9.4H12.5L13.8 7.2V3.5Z" fill="currentColor"/></svg>',
    genshin: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 1.4L9.7 6.3L14.6 8L9.7 9.7L8 14.6L6.3 9.7L1.4 8L6.3 6.3Z" fill="currentColor"/></svg>',
    tarkov: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 2.2H11.8L13.5 4V13.8H2.5V4L4.2 2.2Z"/><line x1="5.2" y1="9.2" x2="10.8" y2="9.2"/><line x1="8" y1="6.8" x2="8" y2="11.6"/></svg>',
    minecraft: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="8 1.8 13.6 4.9 13.6 11.1 8 14.2 2.4 11.1 2.4 4.9"/><polyline points="2.4 4.9 8 8 13.6 4.9"/><line x1="8" y1="8" x2="8" y2="14.2"/></svg>',
    poe2: '<svg class="gs-game-ico" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><polygon points="8 3.7 11.2 8 8 12.3 4.8 8" fill="currentColor" stroke="none"/></svg>'
  };

  var PROVIDER_MARKS = {
    steam: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.6" cy="5.4" r="2.7"/><circle cx="4.8" cy="11.2" r="2"/><line x1="8.7" y1="7.3" x2="6.2" y2="9.8"/><line x1="1.8" y1="8.8" x2="3.2" y2="10.2"/></svg>',
    opendota: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.2" y="2.2" width="11.6" height="11.6" rx="2.2"/><line x1="4.5" y1="4.5" x2="11.5" y2="11.5" stroke-width="2"/><circle cx="11" cy="5" r="1.2" fill="currentColor" stroke="none"/></svg>',
    deadlock: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.8 8C3.6 4.8 6 3.6 8 3.6C10 3.6 12.4 4.8 14.2 8C12.4 11.2 10 12.4 8 12.4C6 12.4 3.6 11.2 1.8 8Z"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/></svg>',
    valorant: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.2 3.5L7.6 12.6H9.9L4.5 3.5H2.2Z" fill="currentColor"/><path d="M13.8 3.5L10.3 9.4H12.5L13.8 7.2V3.5Z" fill="currentColor"/></svg>',
    wiki: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3.2H7C7.6 3.2 8 3.6 8 4.2V13.2C8 12.5 7.4 12 6.7 12H2.5V3.2Z"/><path d="M13.5 3.2H9C8.4 3.2 8 3.6 8 4.2V13.2C8 12.5 8.6 12 9.3 12H13.5V3.2Z"/></svg>',
    deals: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.8 8.9L8.9 13.8a1.4 1.4 0 0 1-2 0L2.2 9.1V2.2h6.9l4.7 4.7a1.4 1.4 0 0 1 0 2z"/><circle cx="5.4" cy="5.4" r="0.9" fill="currentColor" stroke="none"/></svg>',
    reddit: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="9.2" r="4.5"/><path d="M8 4.7L9.5 2.4L12.2 3"/><circle cx="6.4" cy="9" r="0.8" fill="currentColor" stroke="none"/><circle cx="9.6" cy="9" r="0.8" fill="currentColor" stroke="none"/></svg>',
    web: '<svg class="gs-prov-ico" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><line x1="2.2" y1="8" x2="13.8" y2="8"/><path d="M8 2.2a8.2 8.2 0 0 1 0 11.6a8.2 8.2 0 0 1 0-11.6"/></svg>'
  };

  function el(id) { return document.getElementById(id); }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    var s = String(url || '').trim();
    if (/^https?:\/\//i.test(s) || (s.charAt(0) === '/' && s.charAt(1) !== '/')) {
      return s;
    }
    return '#';
  }

  function safeImgSrc(url) {
    var s = String(url || '').trim();
    if (/^https?:\/\//i.test(s) || (s.charAt(0) === '/' && s.charAt(1) !== '/')) {
      return s;
    }
    if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) {
      return s;
    }
    return '';
  }

  function makeMonogram(text) {
    var clean = String(text || '')
      .replace(/['"\x60.,:;!?()[\]{}\\/_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return 'IMG';
    var words = clean.split(' ');
    if (words.length >= 2) {
      var acc = '';
      for (var i = 0; i < words.length && acc.length < 3; i++) {
        if (words[i]) acc += words[i].charAt(0);
      }
      if (acc.length >= 2) return acc.toUpperCase();
    }
    return clean.replace(/\s+/g, '').slice(0, 3).toUpperCase();
  }

  function renderImgSlot(url, alt, slotClass, fallbackLabel) {
    var safe = safeImgSrc(url);
    var fb = String(fallbackLabel || makeMonogram(alt || '')).trim().slice(0, 4).toUpperCase() || 'IMG';
    var cls = 'gs-img-slot' + (slotClass ? ' ' + slotClass : '');
    if (!safe) {
      return '<span class="' + escHtml(cls) + ' is-fb" data-fb="' + escHtml(fb) + '" role="img" aria-label="' + escHtml(alt || fb) + '"></span>';
    }
    return (
      '<span class="' + escHtml(cls) + '" data-fb="' + escHtml(fb) + '">' +
        '<img src="' + escHtml(safe) + '" alt="' + escHtml(alt || '') + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.onerror=null;this.hidden=true;if(this.parentElement)this.parentElement.classList.add(\'is-fb\');">' +
      '</span>'
    );
  }

  function formatInt(n) {
    var num = Math.round(Number(n) || 0);
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function formatCompact(n) {
    var num = Number(n) || 0;
    if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(num));
  }

  function formatGamesRu(n) {
    var num = Math.abs(Math.round(Number(n) || 0));
    var mod100 = num % 100;
    var mod10 = num % 10;
    var word = 'игр';
    if (mod100 < 11 || mod100 > 14) {
      if (mod10 === 1) word = 'игра';
      else if (mod10 >= 2 && mod10 <= 4) word = 'игры';
    }
    return formatInt(num) + ' ' + word;
  }

  function normalizePct(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n)) return null;
    return (n > 0 && n <= 1) ? (n * 100) : n;
  }

  function formatBytes(b) {
    if (b >= 1024 * 1024) return (b / (1024 * 1024)).toFixed(1) + ' MB';
    return Math.max(1, Math.round(b / 1024)) + ' KB';
  }

  function formatElapsed(ms) {
    var n = Number(ms) || 0;
    if (n <= 0) return '';
    if (n < 1000) return Math.round(n) + 'ms';
    return (n / 1000).toFixed(1) + 's';
  }

  function formatDateShort(raw) {
    if (!raw) return '';
    var d = new Date(raw);
    if (isNaN(d.getTime())) return String(raw).slice(0, 16);
    var dd = d.getDate();
    var mm = d.getMonth() + 1;
    var yyyy = d.getFullYear();
    return (dd < 10 ? '0' : '') + dd + '.' + (mm < 10 ? '0' : '') + mm + '.' + yyyy;
  }

  var toastTimer = null;
  function showToast(msg, isErr) {
    var t = el('gsToast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'gs-toast show' + (isErr ? ' err' : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.className = 'gs-toast';
    }, 2800);
  }

  function copyText(text, onDone) {
    var value = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () {
        if (onDone) onDone(true);
      }, function () {
        fallbackCopy(value, onDone);
      });
      return;
    }
    fallbackCopy(value, onDone);
  }

  function fallbackCopy(value, onDone) {
    try {
      var ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (onDone) onDone(!!ok);
    } catch (e) {
      if (onDone) onDone(false);
    }
  }

  var initCfg = window.GS_INIT || { q: '', game: 'auto', mode: 'build' };

  var state = {
    mode: MODE_LABELS[initCfg.mode] ? initCfg.mode : 'build',
    game: GAME_LABELS[initCfg.game] ? initCfg.game : 'auto',
    turns: [],
    activeHudTurnId: null,
    busy: false,
    attachedImage: null,
    status: {
      hasGeminiKey: false,
      geminiModel: '',
      activeEngine: '',
      activeModelLabel: 'Поиск',
      discordConnected: false,
      defaultChannelId: null
    },
    channels: [],
    selectedChannelId: '',
    recent: [],
    suggest: {
      target: 'landing',
      items: [],
      activeIdx: -1,
      timer: null,
      reqId: 0
    },
    lastCiteClick: { key: '', ts: 0 }
  };

  try {
    state.selectedChannelId = localStorage.getItem(CHANNEL_KEY) || '';
  } catch (e) {}

  function loadRecent() {
    try {
      var raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (x) { return x && typeof x.query === 'string' && x.query.trim(); }).slice(0, 8);
    } catch (e) {
      return [];
    }
  }

  function saveRecent(query, game, mode) {
    var clean = String(query || '').trim();
    if (!clean) return;
    var next = [{ query: clean, game: game || 'auto', mode: mode || 'build', ts: Date.now() }];
    var lower = clean.toLowerCase();
    for (var i = 0; i < state.recent.length; i++) {
      if (state.recent[i].query.toLowerCase() !== lower) {
        next.push(state.recent[i]);
      }
      if (next.length >= 8) break;
    }
    state.recent = next;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch (e) {}
    renderRecent();
  }

  function clearRecent() {
    state.recent = [];
    try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
    renderRecent();
  }

  function renderRecent() {
    var box = el('gsRecentBox');
    var list = el('gsRecentList');
    if (!box || !list) return;
    if (!state.recent.length) {
      box.classList.remove('on');
      list.innerHTML = '';
      return;
    }
    box.classList.add('on');
    var parts = [];
    for (var i = 0; i < state.recent.length; i++) {
      var item = state.recent[i];
      var meta = item.game && item.game !== 'auto'
        ? (GAME_LABELS[item.game] || item.game)
        : (MODE_LABELS[item.mode] || '');
      parts.push(
        '<button type="button" class="gs-recent-chip" data-recent-idx="' + i + '">' +
          '<span class="gs-recent-q">' + escHtml(item.query) + '</span>' +
          (meta ? '<span class="gs-recent-meta">' + escHtml(meta) + '</span>' : '') +
        '</button>'
      );
    }
    list.innerHTML = parts.join('');
  }

  function syncModeAndGameUI() {
    var modeBtns = document.querySelectorAll('[data-gs-mode]');
    for (var i = 0; i < modeBtns.length; i++) {
      var b = modeBtns[i];
      b.classList.toggle('active', b.getAttribute('data-gs-mode') === state.mode);
    }
    var gameBtns = document.querySelectorAll('[data-gs-game]');
    for (var j = 0; j < gameBtns.length; j++) {
      var g = gameBtns[j];
      g.classList.toggle('active', g.getAttribute('data-gs-game') === state.game);
    }
    var dockMode = el('gsDockMode');
    if (dockMode) dockMode.value = state.mode;
    var dockGame = el('gsDockGame');
    if (dockGame) dockGame.value = state.game;
  }

  function autoResize(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    var maxH = ta.id === 'gsDockInput' ? 92 : 128;
    ta.style.height = Math.min(maxH, Math.max(26, ta.scrollHeight)) + 'px';
    var comp = ta.closest('.gs-composer');
    if (comp) comp.classList.toggle('has-text', ta.value.trim().length > 0);
  }

  function syncImageChips() {
    var img = state.attachedImage;
    var targets = [
      { chip: el('gsLandingImgChip'), thumb: el('gsLandingImgThumb'), sub: el('gsLandingImgSub'), btn: el('gsLandingAttachBtn') },
      { chip: el('gsDockImgChip'), thumb: el('gsDockImgThumb'), sub: el('gsDockImgSub'), btn: el('gsDockAttachBtn') }
    ];
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (!t.chip) continue;
      if (img) {
        t.chip.classList.add('on');
        if (t.thumb) {
          t.thumb.hidden = false;
          if (t.thumb.parentElement) t.thumb.parentElement.classList.remove('is-fb');
          t.thumb.src = img.dataUrl;
        }
        if (t.sub) t.sub.textContent = 'Gemini Vision · ' + formatBytes(img.sizeBytes);
        if (t.btn) t.btn.classList.add('has-img');
      } else {
        t.chip.classList.remove('on');
        if (t.thumb) {
          t.thumb.removeAttribute('src');
          t.thumb.hidden = false;
        }
        if (t.btn) t.btn.classList.remove('has-img');
      }
    }
  }

  function clearAttachedImage() {
    state.attachedImage = null;
    var fileInput = el('gsFileInput');
    if (fileInput) fileInput.value = '';
    syncImageChips();
  }

  function attachImageFile(file) {
    if (!file) return;
    var mime = String(file.type || '').toLowerCase();
    if (!ALLOWED_MIMES[mime]) {
      showToast('Поддерживаются только PNG, JPG, WebP или GIF', true);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      showToast('Файл больше 4 МБ — выбери скрин поменьше', true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var dataUrl = String(reader.result || '');
      var comma = dataUrl.indexOf(',');
      if (comma < 0) {
        showToast('Не удалось прочитать изображение', true);
        return;
      }
      state.attachedImage = {
        base64: dataUrl.slice(comma + 1),
        mime: mime,
        dataUrl: dataUrl,
        name: file.name || 'screenshot',
        sizeBytes: file.size || 0
      };
      syncImageChips();
      showToast('Скриншот прикреплён для Gemini Vision', false);
    };
    reader.onerror = function () {
      showToast('Ошибка чтения изображения', true);
    };
    reader.readAsDataURL(file);
  }

  function isThreadView() {
    return document.body.classList.contains('is-thread');
  }

  function updateBrowserUrl(query, game, mode) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var q = String(query || '').trim();
      if (!q) {
        window.history.replaceState(null, '', '/search');
        return;
      }
      var params = new URLSearchParams();
      params.set('q', q);
      if (game && game !== 'auto') params.set('game', game);
      if (mode && mode !== 'build') params.set('mode', mode);
      window.history.replaceState(null, '', '/search?' + params.toString());
    } catch (e) {}
  }

  function resetToLanding() {
    for (var i = 0; i < state.turns.length; i++) {
      if (state.turns[i].stepTimer) clearInterval(state.turns[i].stepTimer);
    }
    state.turns = [];
    state.activeHudTurnId = null;
    state.busy = false;
    closeSuggest();
    document.body.classList.remove('is-thread');
    updateBrowserUrl('', '', '');
    var th = el('gsThread');
    if (th) th.innerHTML = '';
    var rail = el('gsRail');
    if (rail) rail.innerHTML = '';
    var landingInput = el('gsLandingInput');
    if (landingInput) {
      landingInput.value = '';
      autoResize(landingInput);
      landingInput.focus();
    }
    var dockInput = el('gsDockInput');
    if (dockInput) {
      dockInput.value = '';
      autoResize(dockInput);
    }
    updateSubmitButtons();
  }

  function updateSubmitButtons() {
    var b1 = el('gsLandingSubmit');
    var b2 = el('gsDockSubmit');
    if (b1) b1.disabled = state.busy;
    if (b2) b2.disabled = state.busy;
  }

  /* ── Autocomplete ── */
  function getSuggestEl(target) {
    return el(target === 'dock' ? 'gsDockSuggest' : 'gsLandingSuggest');
  }

  function closeSuggest() {
    state.suggest.items = [];
    state.suggest.activeIdx = -1;
    var s1 = el('gsLandingSuggest');
    var s2 = el('gsDockSuggest');
    if (s1) { s1.classList.remove('open'); s1.innerHTML = ''; }
    if (s2) { s2.classList.remove('open'); s2.innerHTML = ''; }
  }

  function renderSuggest(target) {
    var box = getSuggestEl(target);
    if (!box) return;
    var items = state.suggest.items;
    if (!items.length) {
      box.classList.remove('open');
      box.innerHTML = '';
      return;
    }
    var html = [];
    for (var i = 0; i < items.length; i++) {
      var cls = 'gs-suggest-item' + (i === state.suggest.activeIdx ? ' active' : '');
      html.push(
        '<button type="button" class="' + cls + '" data-suggest-idx="' + i + '" data-suggest-target="' + target + '">' +
          SVG.search +
          '<span class="gs-suggest-txt">' + escHtml(items[i]) + '</span>' +
        '</button>'
      );
    }
    box.innerHTML = html.join('');
    box.classList.add('open');
  }

  function scheduleSuggest(target, value) {
    if (state.suggest.timer) clearTimeout(state.suggest.timer);
    var q = String(value || '').trim();
    if (q.length < 2) {
      closeSuggest();
      return;
    }
    state.suggest.target = target;
    state.suggest.timer = setTimeout(function () {
      var myId = ++state.suggest.reqId;
      fetch('/api/search/suggest?q=' + encodeURIComponent(q))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (myId !== state.suggest.reqId) return;
          var list = data && Array.isArray(data.suggestions) ? data.suggestions.slice(0, 6) : [];
          state.suggest.items = list;
          state.suggest.activeIdx = -1;
          renderSuggest(target);
        })
        .catch(function () {});
    }, 220);
  }

  /* ── Markdown, Provider Marks & Citations Renderer ── */
  function kindBadgeClass(kind) {
    var k = String(kind || '').toLowerCase();
    if (k.indexOf('steam') >= 0) return 'steam';
    if (k.indexOf('dota') >= 0 || k.indexOf('opendota') >= 0) return 'dota';
    if (k.indexOf('deadlock') >= 0) return 'deadlock';
    if (k.indexOf('valorant') >= 0) return 'valorant';
    if (k.indexOf('deal') >= 0 || k.indexOf('cheap') >= 0) return 'deals';
    if (k.indexOf('wiki') >= 0) return 'wiki';
    return '';
  }

  function providerMarkFor(kind, domain) {
    var k = String(kind || '').toLowerCase();
    var d = String(domain || '').toLowerCase();
    if (k.indexOf('steam') >= 0 || d.indexOf('steampowered') >= 0 || d.indexOf('steamcommunity') >= 0 || d.indexOf('steamstatic') >= 0 || d.indexOf('akamaihd.net') >= 0) {
      return PROVIDER_MARKS.steam;
    }
    if (k.indexOf('dota') >= 0 || d.indexOf('opendota') >= 0 || d.indexOf('dotabuff') >= 0 || d.indexOf('dota2protracker') >= 0) {
      return PROVIDER_MARKS.opendota;
    }
    if (k.indexOf('deadlock') >= 0 || d.indexOf('deadlock') >= 0) {
      return PROVIDER_MARKS.deadlock;
    }
    if (k.indexOf('valorant') >= 0 || d.indexOf('valorant') >= 0 || d.indexOf('vlr.gg') >= 0) {
      return PROVIDER_MARKS.valorant;
    }
    if (k.indexOf('deal') >= 0 || k.indexOf('cheap') >= 0 || d.indexOf('cheapshark') >= 0) {
      return PROVIDER_MARKS.deals;
    }
    if (k.indexOf('wiki') >= 0 || d.indexOf('wiki') >= 0 || d.indexOf('liquipedia') >= 0 || d.indexOf('fandom.com') >= 0) {
      return PROVIDER_MARKS.wiki;
    }
    if (k === 'reddit' || d.indexOf('reddit.com') >= 0) {
      return PROVIDER_MARKS.reddit;
    }
    return PROVIDER_MARKS.web;
  }

  function cleanProvider(domain, kind) {
    var k = String(kind || '').toLowerCase();
    var rawDom = String(domain || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^(www|m)\./, '');
    if (k === 'steam_news' || k === 'steam-news') return 'Steam News';
    if (k === 'steam_store' || k === 'steam') return 'Steam Store';
    if (k === 'opendota') return 'OpenDota';
    if (k === 'deadlock_api') return 'Deadlock API';
    if (k === 'valorant_api') return 'Valorant API';
    if (k === 'cheapshark' || k === 'deals') return 'CheapShark';
    if (k === 'wikipedia') return 'Wikipedia';
    if (rawDom.indexOf('akamaihd.net') >= 0 || rawDom.indexOf('steamstatic.com') >= 0 || rawDom.indexOf('steamusercontent.com') >= 0) return 'Steam';
    if (rawDom.indexOf('store.steampowered.com') >= 0) return 'Steam Store';
    if (rawDom.indexOf('steamcommunity.com') >= 0) return 'Steam Community';
    if (rawDom.indexOf('opendota.com') >= 0) return 'OpenDota';
    if (rawDom.indexOf('deadlock-api.com') >= 0) return 'Deadlock API';
    if (rawDom.indexOf('valorant-api.com') >= 0) return 'Valorant API';
    if (rawDom.indexOf('cheapshark.com') >= 0) return 'CheapShark';
    if (rawDom.indexOf('liquipedia.net') >= 0) return 'Liquipedia';
    if (rawDom.indexOf('wikipedia.org') >= 0) return 'Wikipedia';
    if (rawDom.indexOf('dota2protracker.com') >= 0) return 'Dota2ProTracker';
    if (rawDom.indexOf('dotabuff.com') >= 0) return 'Dotabuff';
    if (rawDom.indexOf('reddit.com') >= 0) return 'Reddit';
    if (rawDom.indexOf('hltv.org') >= 0) return 'HLTV';
    if (rawDom.indexOf('vlr.gg') >= 0) return 'VLR.gg';
    if (rawDom.indexOf('deadlock.wiki') >= 0) return 'Deadlock Wiki';
    if (rawDom.indexOf('minecraft.wiki') >= 0) return 'Minecraft Wiki';
    if (rawDom.indexOf('poe2wiki.net') >= 0 || rawDom.indexOf('poewiki.net') >= 0) return 'PoE 2 Wiki';
    if (rawDom.indexOf('escapefromtarkov.fandom.com') >= 0) return 'Tarkov Wiki';
    if (rawDom.indexOf('genshin-impact.fandom.com') >= 0) return 'Genshin Wiki';
    if (rawDom.indexOf('dota2.fandom.com') >= 0) return 'Dota 2 Wiki';
    if (rawDom.indexOf('valorant.fandom.com') >= 0) return 'Valorant Wiki';
    if (k === 'wiki') return rawDom || 'Wiki';
    return rawDom || (kind ? String(kind) : 'Web');
  }

  function cleanHostForDisplay(domain, kind, provLabel) {
    var raw = String(domain || '').toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
    if (!raw || raw.indexOf('akamaihd.net') >= 0 || raw.indexOf('steamstatic.com') >= 0 || raw.indexOf('steamusercontent.com') >= 0 || raw.indexOf('cloudfront.net') >= 0 || raw.indexOf('fastly.net') >= 0) {
      return provLabel || cleanProvider(domain, kind);
    }
    if (raw === 'api.opendota.com') return 'opendota.com';
    if (raw === 'media.valorant-api.com') return 'valorant-api.com';
    if (raw === 'assets.deadlock-api.com' || raw === 'api.deadlock-api.com') return 'deadlock-api.com';
    return raw;
  }

  function buildSourcesMap(sources) {
    var map = {};
    if (!Array.isArray(sources)) return map;
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      if (s && s.index != null) map[Number(s.index)] = s;
    }
    return map;
  }

  function renderInlineMd(text, turnId, sourceMap) {
    var linkTokens = [];
    var raw = String(text || '');
    var withLinkPlaceholders = raw.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, function (_m, lbl, href) {
      var idx = linkTokens.length;
      linkTokens.push({ lbl: lbl, href: href });
      return '@@MDLINK_' + idx + '@@';
    });

    var out = escHtml(withLinkPlaceholders);
    out = out.replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');

    out = out.replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, function (full, nums) {
      var parts = nums.split(',');
      var chips = [];
      for (var i = 0; i < parts.length; i++) {
        var n = parseInt(parts[i].trim(), 10);
        if (!n || n < 1 || n > 30) return full;
        var src = sourceMap[n];
        var srcProv = src ? (src.providerLabel || cleanProvider(src.domain, src.kind)) : '';
        var tip = src
          ? ('[' + n + '] ' + src.title + (srcProv ? ' (' + srcProv + ')' : ''))
          : ('Источник [' + n + ']');
        chips.push(
          '<button type="button" class="gs-cite" data-cite-turn="' + escHtml(turnId) + '" data-cite-idx="' + n + '" title="' + escHtml(tip) + '">' + n + '</button>'
        );
      }
      return chips.join('');
    });

    out = out.replace(/@@MDLINK_(\d+)@@/g, function (_m, idxStr) {
      var tok = linkTokens[Number(idxStr)];
      if (!tok) return '';
      var href = safeHref(tok.href);
      var target = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a href="' + escHtml(href) + '"' + target + '>' + escHtml(tok.lbl) + '</a>';
    });

    return out;
  }

  function isTableRow(line) {
    var t = line.trim();
    return t.indexOf('|') >= 0 && /^\|?.+\|.+\|?$/.test(t);
  }

  function isTableSep(line) {
    var t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    if (!t || t.indexOf('-') < 0) return false;
    var cells = t.split('|');
    for (var i = 0; i < cells.length; i++) {
      if (!/^\s*:?-{2,}:?\s*$/.test(cells[i])) return false;
    }
    return cells.length >= 1;
  }

  function splitTableCells(line) {
    var t = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    return t.split('|').map(function (c) { return c.trim(); });
  }

  function renderMarkdown(raw, turnId, sources) {
    var sourceMap = buildSourcesMap(sources);
    var src = String(raw || '').replace(/\r\n/g, '\n');
    var codeBlocks = [];
    var fenced = src.replace(/\x60\x60\x60([a-zA-Z0-9_+-]*)\n([\s\S]*?)\x60\x60\x60/g, function (_m, lang, code) {
      var idx = codeBlocks.length;
      codeBlocks.push({ lang: lang || 'code', code: code.replace(/\n$/, '') });
      return '\n@@CODEBLOCK_' + idx + '@@\n';
    });

    var lines = fenced.split('\n');
    var html = [];
    var inUl = false;
    var inOl = false;

    function closeLists() {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (inOl) { html.push('</ol>'); inOl = false; }
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var trimmed = line.trim();
      if (!trimmed) {
        closeLists();
        continue;
      }

      var cbMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
      if (cbMatch) {
        closeLists();
        var blk = codeBlocks[Number(cbMatch[1])];
        if (blk) {
          html.push(
            '<div class="gs-code-wrap">' +
              '<div class="gs-code-head">' +
                '<span>' + escHtml(blk.lang) + '</span>' +
                '<button type="button" class="gs-code-copy" data-copy-code="' + escHtml(blk.code) + '">Копировать</button>' +
              '</div>' +
              '<pre><code>' + escHtml(blk.code) + '</code></pre>' +
            '</div>'
          );
        }
        continue;
      }

      if (i + 1 < lines.length && isTableRow(line) && isTableSep(lines[i + 1])) {
        closeLists();
        var headers = splitTableCells(line);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].trim() && isTableRow(lines[i])) {
          rows.push(splitTableCells(lines[i]));
          i++;
        }
        i--;
        var tHtml = ['<div class="gs-table-wrap"><table><thead><tr>'];
        for (var h = 0; h < headers.length; h++) {
          tHtml.push('<th>' + renderInlineMd(headers[h], turnId, sourceMap) + '</th>');
        }
        tHtml.push('</tr></thead><tbody>');
        for (var r = 0; r < rows.length; r++) {
          tHtml.push('<tr>');
          for (var c = 0; c < headers.length; c++) {
            tHtml.push('<td>' + renderInlineMd(rows[r][c] || '', turnId, sourceMap) + '</td>');
          }
          tHtml.push('</tr>');
        }
        tHtml.push('</tbody></table></div>');
        html.push(tHtml.join(''));
        continue;
      }

      var hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        var lvl = hMatch[1].length;
        html.push('<h' + lvl + '>' + renderInlineMd(hMatch[2], turnId, sourceMap) + '</h' + lvl + '>');
        continue;
      }

      var bqMatch = trimmed.match(/^>\s?(.*)$/);
      if (bqMatch) {
        closeLists();
        html.push('<blockquote>' + renderInlineMd(bqMatch[1], turnId, sourceMap) + '</blockquote>');
        continue;
      }

      var ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul>'); inUl = true; }
        html.push('<li>' + renderInlineMd(ulMatch[1], turnId, sourceMap) + '</li>');
        continue;
      }

      var olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (!inOl) { html.push('<ol>'); inOl = true; }
        html.push('<li>' + renderInlineMd(olMatch[1], turnId, sourceMap) + '</li>');
        continue;
      }

      closeLists();
      html.push('<p>' + renderInlineMd(trimmed, turnId, sourceMap) + '</p>');
    }

    closeLists();
    return '<div class="gs-md">' + html.join('') + '</div>';
  }

  /* ── Turn & Right Rail Rendering ── */
  function buildChannelOptionsHtml() {
    if (!state.channels.length) {
      return '<option value="">' + (state.status.discordConnected ? 'Канал по умолчанию' : 'Бот оффлайн') + '</option>';
    }
    var opts = [];
    for (var i = 0; i < state.channels.length; i++) {
      var ch = state.channels[i];
      var lbl = '#' + ch.name + (ch.category ? ' (' + ch.category + ')' : '');
      var sel = ch.id === state.selectedChannelId ? ' selected' : '';
      opts.push('<option value="' + escHtml(ch.id) + '"' + sel + '>' + escHtml(lbl) + '</option>');
    }
    return opts.join('');
  }

  function badgeToneClass(tone) {
    var t = String(tone || '').toLowerCase();
    if (t === 'str' || t === 'agi' || t === 'int' || t === 'uni' || t === 'cyan' || t === 'gold') {
      return ' tone-' + t;
    }
    return '';
  }

  function kpiToneClass(tone) {
    var t = String(tone || '').toLowerCase();
    if (t === 'good' || t === 'bad' || t === 'gold') return ' tone-' + t;
    return '';
  }

  function renderMatchupRow(m, toneCls, entityName) {
    if (!m || !m.name) return '';
    var wr = normalizePct(m.winRate);
    var trackPct = wr != null ? Math.max(6, Math.min(100, ((wr - 40) / 22) * 100)).toFixed(1) : '50';
    var slotCls = m.portraitRatio === '1:1' ? 'gs-slot-mu-11' : 'gs-slot-mu-169';
    var pivot = m.pivotQuery || ((entityName ? entityName + ' vs ' : '') + m.name);
    var deltaHtml = '';
    if (typeof m.deltaPct === 'number' && isFinite(m.deltaPct)) {
      var dCls = m.deltaPct > 0.05 ? 'pos' : (m.deltaPct < -0.05 ? 'neg' : 'neu');
      var dTxt = (m.deltaPct > 0 ? '+' : '') + m.deltaPct.toFixed(1) + '%';
      deltaHtml = '<span class="gs-mu-delta ' + dCls + '">' + escHtml(dTxt) + '</span>';
    }
    var gamesHtml = (typeof m.matches === 'number' && isFinite(m.matches) && m.matches > 0)
      ? '<span class="gs-mu-games">' + escHtml(formatGamesRu(m.matches)) + '</span>'
      : '';
    return (
      '<button type="button" class="gs-mu-row" data-pivot-query="' + escHtml(pivot) + '" title="' + escHtml('Разобрать матчап: ' + pivot) + '">' +
        renderImgSlot(m.portraitUrl, m.name, slotCls, makeMonogram(m.name)) +
        '<div class="gs-mu-mid">' +
          '<div class="gs-mu-name-row">' +
            '<span class="gs-mu-name">' + escHtml(m.name) + '</span>' +
            gamesHtml +
          '</div>' +
          '<div class="gs-mu-track"><div class="gs-mu-fill ' + toneCls + '" style="width:' + trackPct + '%"></div></div>' +
        '</div>' +
        '<div class="gs-mu-nums">' +
          '<span class="gs-mu-wr">' + (wr != null ? wr.toFixed(1) + '%' : '—') + '</span>' +
          deltaHtml +
        '</div>' +
      '</button>'
    );
  }

  function renderTelemetryBoard(tel, turnId) {
    if (!tel || !tel.name) return '';

    var portraitCls = tel.portraitRatio === '16:9' ? 'gs-slot-portrait-169' : 'gs-slot-portrait-11';
    var portraitHtml = renderImgSlot(tel.portraitUrl, tel.name, portraitCls, makeMonogram(tel.name));

    var badgeHtml = '';
    if (tel.badge && tel.badge.label) {
      var bIcon = tel.badge.iconUrl
        ? renderImgSlot(tel.badge.iconUrl, tel.badge.label, 'gs-slot-badge', makeMonogram(tel.badge.label))
        : '';
      badgeHtml =
        '<span class="gs-tb-badge' + badgeToneClass(tel.badge.tone) + '">' +
          bIcon +
          '<span>' + escHtml(tel.badge.label) + '</span>' +
        '</span>';
    }

    var tagsHtml = '';
    if (Array.isArray(tel.tags) && tel.tags.length > 0) {
      var tChips = [];
      var tLim = Math.min(tel.tags.length, 6);
      for (var ti = 0; ti < tLim; ti++) {
        if (tel.tags[ti]) tChips.push('<span class="gs-tb-tag">' + escHtml(tel.tags[ti]) + '</span>');
      }
      if (tChips.length) tagsHtml = '<div class="gs-tb-tags">' + tChips.join('') + '</div>';
    }

    var abilHtml = '';
    if (Array.isArray(tel.abilities) && tel.abilities.length > 0) {
      var aTiles = [];
      var aLim = Math.min(tel.abilities.length, 8);
      for (var ai = 0; ai < aLim; ai++) {
        var ab = tel.abilities[ai];
        if (!ab || !ab.name) continue;
        var aTitleAttr = (ab.key ? '[' + ab.key + '] ' : '') + ab.name + (ab.desc ? ' — ' + ab.desc : '');
        aTiles.push(
          '<div class="gs-abil-tile" tabindex="0" title="' + escHtml(aTitleAttr) + '">' +
            renderImgSlot(ab.iconUrl, ab.name, 'gs-slot-abil', ab.key || makeMonogram(ab.name)) +
            (ab.key ? '<span class="gs-abil-key">' + escHtml(ab.key) + '</span>' : '') +
            '<div class="gs-tip" role="tooltip">' +
              '<div class="gs-tip-head">' +
                '<span class="gs-tip-title">' + escHtml(ab.name) + '</span>' +
                (ab.key ? '<span class="gs-tip-badge">' + escHtml(ab.key) + '</span>' : '') +
              '</div>' +
              (ab.desc ? '<div class="gs-tip-desc">' + escHtml(ab.desc) + '</div>' : '') +
            '</div>' +
          '</div>'
        );
      }
      if (aTiles.length) abilHtml = '<div class="gs-tb-abilities">' + aTiles.join('') + '</div>';
    }

    var kpisHtml = '';
    if (Array.isArray(tel.kpis) && tel.kpis.length > 0) {
      var kTiles = [];
      var kLim = Math.min(tel.kpis.length, 4);
      for (var ki = 0; ki < kLim; ki++) {
        var k = tel.kpis[ki];
        if (!k || !k.label) continue;
        kTiles.push(
          '<div class="gs-kpi">' +
            '<span class="gs-kpi-lbl">' + escHtml(k.label) + '</span>' +
            '<span class="gs-kpi-val' + kpiToneClass(k.tone) + '">' + escHtml(k.value || '—') + '</span>' +
            (k.sub ? '<span class="gs-kpi-sub">' + escHtml(k.sub) + '</span>' : '') +
          '</div>'
        );
      }
      if (kTiles.length) {
        var kCls = 'gs-tb-kpis' + (kTiles.length >= 4 ? ' grid-2x2' : '');
        kpisHtml = '<div class="' + kCls + '">' + kTiles.join('') + '</div>';
      }
    }

    var heroHtml =
      '<div class="gs-tb-hero">' +
        portraitHtml +
        '<div class="gs-tb-ident">' +
          '<div class="gs-tb-title-row">' +
            '<h3 class="gs-tb-name">' + escHtml(tel.name) + '</h3>' +
            badgeHtml +
          '</div>' +
          (tel.subtitle ? '<div class="gs-tb-sub">' + escHtml(tel.subtitle) + '</div>' : '') +
          tagsHtml +
          abilHtml +
        '</div>' +
        kpisHtml +
      '</div>';

    var ranksHtml = '';
    if (Array.isArray(tel.rankBrackets) && tel.rankBrackets.length > 0) {
      var rCols = [];
      for (var ri = 0; ri < tel.rankBrackets.length; ri++) {
        var br = tel.rankBrackets[ri];
        if (!br || !br.label) continue;
        var wrVal = normalizePct(br.winRate);
        if (wrVal == null) continue;
        var rTone = wrVal >= 50 ? ' good' : (wrVal < 48 ? ' bad' : '');
        var hPct = Math.max(8, Math.min(100, ((wrVal - 42) / 16) * 100)).toFixed(1);
        var picksTip = (typeof br.picks === 'number' && br.picks > 0)
          ? (' (' + formatInt(br.picks) + ' пиков)')
          : '';
        rCols.push(
          '<div class="gs-rank-col" title="' + escHtml(br.label + ': ' + wrVal.toFixed(1) + '%' + picksTip) + '">' +
            '<span class="gs-rank-val' + rTone + '">' + wrVal.toFixed(1) + '%</span>' +
            '<div class="gs-rank-plot">' +
              '<span class="gs-rank-ref" aria-hidden="true"></span>' +
              '<div class="gs-rank-bar' + rTone + '" style="height:' + hPct + '%"></div>' +
            '</div>' +
            '<span class="gs-rank-lbl">' + escHtml(br.label) + '</span>' +
            ((typeof br.picks === 'number' && br.picks > 0) ? '<span class="gs-rank-picks">' + escHtml(formatCompact(br.picks)) + '</span>' : '') +
          '</div>'
        );
      }
      if (rCols.length) {
        ranksHtml =
          '<div class="gs-tb-sec gs-tb-ranks">' +
            '<div class="gs-tb-sec-head">' +
              '<span class="gs-tb-sec-title">' + SVG.chart + '<span>Винрейт по рангам</span></span>' +
              '<span class="gs-tb-sec-hint">Пунктир = 50%</span>' +
            '</div>' +
            '<div class="gs-rank-grid" style="grid-template-columns:repeat(' + rCols.length + ',minmax(0,1fr))">' +
              rCols.join('') +
            '</div>' +
          '</div>';
      }
    }

    var phasesHtml = '';
    if (Array.isArray(tel.phases) && tel.phases.length > 0) {
      var pCols = [];
      for (var pi = 0; pi < tel.phases.length; pi++) {
        var ph = tel.phases[pi];
        if (!ph || !Array.isArray(ph.items) || ph.items.length === 0) continue;
        var stepStr = (pi + 1 < 10 ? '0' : '') + (pi + 1);
        var phLabel = String(ph.label || ('Стадия ' + (pi + 1)));
        var hasPrefix = /^\d{1,2}[\s.:-]/.test(phLabel);
        var itemTiles = [];
        for (var ii = 0; ii < ph.items.length; ii++) {
          var it = ph.items[ii];
          if (!it || !it.name) continue;
          var iSlot = it.ratio === '4:3' ? 'gs-slot-item-43' : 'gs-slot-item-11';
          var hasCost = typeof it.cost === 'number' && isFinite(it.cost) && it.cost > 0;
          var costTxt = hasCost ? String(Math.round(it.cost)) : '';
          var iTipAttr = it.name +
            (hasCost ? ' (' + costTxt + ')' : '') +
            (it.statText ? ' · ' + it.statText : '') +
            (it.desc ? ' — ' + it.desc : '');
          itemTiles.push(
            '<div class="gs-item-tile" tabindex="0" title="' + escHtml(iTipAttr) + '">' +
              '<div class="gs-item-ico-wrap">' +
                renderImgSlot(it.iconUrl, it.name, iSlot, makeMonogram(it.name)) +
                (hasCost ? '<span class="gs-item-cost">' + escHtml(costTxt) + '</span>' : '') +
              '</div>' +
              '<div class="gs-item-name">' + escHtml(it.name) + '</div>' +
              (it.statText ? '<div class="gs-item-stat">' + escHtml(it.statText) + '</div>' : '') +
              '<div class="gs-tip" role="tooltip">' +
                '<div class="gs-tip-head">' +
                  '<span class="gs-tip-title">' + escHtml(it.name) + '</span>' +
                  (hasCost ? '<span class="gs-tip-badge">' + escHtml(costTxt) + '</span>' : '') +
                '</div>' +
                (it.statText ? '<div class="gs-tip-stat">' + escHtml(it.statText) + '</div>' : '') +
                (it.desc ? '<div class="gs-tip-desc">' + escHtml(it.desc) + '</div>' : '') +
              '</div>' +
            '</div>'
          );
        }
        if (itemTiles.length) {
          pCols.push(
            '<div class="gs-phase-col">' +
              '<div class="gs-phase-head">' +
                (!hasPrefix ? '<span class="gs-phase-step">' + stepStr + '</span>' : '') +
                '<span class="gs-phase-lbl">' + escHtml(phLabel) + '</span>' +
              '</div>' +
              '<div class="gs-phase-items">' + itemTiles.join('') + '</div>' +
            '</div>'
          );
        }
      }
      if (pCols.length) {
        var phasesCls = 'gs-phases-grid' + (pCols.length === 4 ? ' cols-4' : pCols.length === 3 ? ' cols-3' : '');
        phasesHtml =
          '<div class="gs-tb-sec gs-tb-phases">' +
            '<div class="gs-tb-sec-head">' +
              '<span class="gs-tb-sec-title">' + SVG.layers + '<span>Сборка по стадиям (живая статистика)</span></span>' +
              '<span class="gs-tb-sec-hint">Наведи на слот для деталей</span>' +
            '</div>' +
            '<div class="' + phasesCls + '">' + pCols.join('') + '</div>' +
          '</div>';
      }
    }

    var strong = Array.isArray(tel.strongAgainst) ? tel.strongAgainst.filter(function (x) { return x && x.name; }) : [];
    var counters = Array.isArray(tel.counters) ? tel.counters.filter(function (x) { return x && x.name; }) : [];
    var synergies = Array.isArray(tel.synergies) ? tel.synergies.filter(function (x) { return x && x.name; }) : [];
    var hasMatchups = strong.length > 0 || counters.length > 0 || synergies.length > 0;
    var matchupsHtml = '';
    if (hasMatchups) {
      var panelsHtml = '';
      if (strong.length > 0 || counters.length > 0) {
        var gridCls = 'gs-mu-grid' + ((strong.length === 0 || counters.length === 0) ? ' single' : '');
        var leftPanel = '';
        if (strong.length > 0) {
          var sRows = [];
          for (var si = 0; si < strong.length; si++) {
            sRows.push(renderMatchupRow(strong[si], 'good', tel.name));
          }
          leftPanel =
            '<div class="gs-mu-panel good">' +
              '<div class="gs-mu-head">' +
                '<span class="gs-mu-head-l"><span class="gs-mu-dot good"></span><span>Силён против</span></span>' +
                '<span>' + strong.length + '</span>' +
              '</div>' +
              sRows.join('') +
            '</div>';
        }
        var rightPanel = '';
        if (counters.length > 0) {
          var cRows = [];
          for (var ci = 0; ci < counters.length; ci++) {
            cRows.push(renderMatchupRow(counters[ci], 'bad', tel.name));
          }
          rightPanel =
            '<div class="gs-mu-panel bad">' +
              '<div class="gs-mu-head">' +
                '<span class="gs-mu-head-l"><span class="gs-mu-dot bad"></span><span>Контрпики / Опасны</span></span>' +
                '<span>' + counters.length + '</span>' +
              '</div>' +
              cRows.join('') +
            '</div>';
        }
        panelsHtml = '<div class="' + gridCls + '">' + leftPanel + rightPanel + '</div>';
      }

      var synHtml = '';
      if (synergies.length > 0) {
        var synRows = [];
        for (var syi = 0; syi < synergies.length; syi++) {
          synRows.push(renderMatchupRow(synergies[syi], 'syn', tel.name));
        }
        synHtml =
          '<div class="gs-mu-synergy">' +
            '<div class="gs-mu-head">' +
              '<span class="gs-mu-head-l"><span class="gs-mu-dot syn"></span><span>Лучшие синергии в паре</span></span>' +
              '<span>' + synergies.length + '</span>' +
            '</div>' +
            '<div class="gs-mu-syn-grid">' + synRows.join('') + '</div>' +
          '</div>';
      }

      matchupsHtml =
        '<div class="gs-tb-sec gs-tb-matchups">' +
          '<div class="gs-tb-sec-head">' +
            '<span class="gs-tb-sec-title">' + SVG.matchup + '<span>Матрица матчапов и контрпиков</span></span>' +
            '<span class="gs-tb-sec-hint">Клик по герою — разбор пары</span>' +
          '</div>' +
          panelsHtml +
          synHtml +
        '</div>';
    }

    var srcLabel = tel.sourceLabel || cleanProvider('', tel.gameId === 'dota2' ? 'opendota' : (tel.gameId === 'deadlock' ? 'deadlock_api' : (tel.gameId === 'valorant' ? 'valorant_api' : 'web')));
    var srcHref = safeHref(tel.sourceUrl);
    var gameMark = GAME_MARKS[tel.gameId] || '';
    var footRight = srcHref !== '#'
      ? '<a class="gs-tb-src-link" href="' + escHtml(srcHref) + '" target="_blank" rel="noopener noreferrer"><span>Данные: ' + escHtml(srcLabel) + '</span>' + SVG.external + '</a>'
      : '<span>Данные: ' + escHtml(srcLabel) + '</span>';

    return (
      '<section class="gs-tboard" id="tboard-' + escHtml(turnId) + '" aria-label="' + escHtml('Телеметрия: ' + tel.name) + '">' +
        heroHtml +
        ranksHtml +
        phasesHtml +
        matchupsHtml +
        '<div class="gs-tb-foot">' +
          '<span class="gs-tb-foot-l">' + gameMark + '<span>' + (hasMatchups ? 'Клик по сопернику откроет разбор матчапа в треде' : 'Живая игровая телеметрия') + '</span></span>' +
          footRight +
        '</div>' +
      '</section>'
    );
  }

  function renderTurnHtml(turn, idx) {
    var qTag = idx === 0 ? 'h1' : 'h2';
    var res = turn.result;
    var detectedGameId = (res && res.detectedGame) ? res.detectedGame : (turn.game || 'auto');
    var gameLabel = res && res.detectedGameLabel
      ? res.detectedGameLabel
      : (turn.game && turn.game !== 'auto' ? (GAME_LABELS[turn.game] || turn.game) : '');
    var gameMark = GAME_MARKS[detectedGameId] || '';
    var modeLabel = MODE_LABELS[(res && res.mode) || turn.mode] || '';
    var telLabel = '';
    if (res) {
      var modelLbl = res.model || res.provider || state.status.activeModelLabel || '';
      var elStr = formatElapsed(res.elapsedMs);
      telLabel = modelLbl + (modelLbl && elStr ? ' · ' : '') + elStr;
    }

    var headHtml =
      '<div class="gs-turn-head" data-activate-hud="' + escHtml(turn.id) + '">' +
        '<' + qTag + ' class="gs-turn-q">' + escHtml(turn.query) + '</' + qTag + '>' +
        '<div class="gs-turn-meta">' +
          (gameLabel ? '<span class="gs-pill game">' + gameMark + '<span>' + escHtml(gameLabel) + '</span></span>' : '') +
          (modeLabel ? '<span class="gs-pill">' + escHtml(modeLabel) + '</span>' : '') +
          ((res && res.usedVision) || turn.imagePreviewUrl ? '<span class="gs-pill vision">Gemini Vision</span>' : '') +
          (telLabel ? '<span class="gs-pill tel">' + escHtml(telLabel) + '</span>' : '') +
        '</div>' +
        (turn.imagePreviewUrl
          ? '<div class="gs-turn-shot">' + renderImgSlot(turn.imagePreviewUrl, 'Скриншот запроса', 'gs-slot-shot', 'IMG') + '<span>Прикреплённый скриншот</span></div>'
          : '') +
      '</div>';

    if (turn.status === 'loading') {
      var modelName = state.status.activeModelLabel || 'Gemini Helium';
      var steps = turn.imagePreviewUrl
        ? [
            'Анализирую скриншот (' + modelName + ' Vision)...',
            'Собираю Steam, OpenDota, API игр и Wiki...',
            'Формирую разбор и рекомендации...'
          ]
        : [
            'Собираю Steam, OpenDota, API игр и Wiki...',
            'Загружаю билды, контрпики, патчи и цены...',
            'Синтез ответа ' + modelName + '...'
          ];
      var stepText = steps[turn.stepIndex % steps.length];
      return (
        '<article class="gs-turn" id="turn-' + escHtml(turn.id) + '">' +
          headHtml +
          '<div class="gs-loading-box">' +
            '<div class="gs-step-line"><span class="gs-pulse-dot"></span><span data-step-text="' + escHtml(turn.id) + '">' + escHtml(stepText) + '</span></div>' +
            '<div class="gs-skel-cards"><div class="gs-skel-card"></div><div class="gs-skel-card"></div><div class="gs-skel-card"></div></div>' +
            '<div class="gs-skel-lines">' +
              '<div class="gs-skel-line" style="width:94%"></div>' +
              '<div class="gs-skel-line" style="width:86%"></div>' +
              '<div class="gs-skel-line" style="width:78%"></div>' +
              '<div class="gs-skel-line" style="width:62%"></div>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }

    if (turn.status === 'error') {
      return (
        '<article class="gs-turn" id="turn-' + escHtml(turn.id) + '">' +
          headHtml +
          '<div class="gs-error-card">' +
            '<span>' + escHtml(turn.errorMsg || 'Не удалось выполнить поиск.') + '</span>' +
            '<button type="button" class="gs-retry-btn" data-retry-turn="' + escHtml(turn.id) + '">Повторить</button>' +
          '</div>' +
        '</article>'
      );
    }

    var sources = (res && Array.isArray(res.sources)) ? res.sources : [];
    var sourcesHtml = '';
    if (sources.length > 0) {
      var cards = [];
      for (var sIdx = 0; sIdx < sources.length; sIdx++) {
        var s = sources[sIdx];
        var kCls = kindBadgeClass(s.kind);
        var provLbl = s.providerLabel || cleanProvider(s.domain, s.kind);
        var provMark = providerMarkFor(s.kind, s.domain);
        var hostTxt = cleanHostForDisplay(s.domain, s.kind, provLbl);
        var thumbHtml = s.thumbnailUrl
          ? renderImgSlot(s.thumbnailUrl, s.title || provLbl, 'gs-slot-src-thumb', makeMonogram(provLbl))
          : '';
        var pubDate = s.publishedAt ? formatDateShort(s.publishedAt) : '';
        cards.push(
          '<a class="gs-src-card" data-src-card="' + escHtml(turn.id) + '-' + Number(s.index) + '" href="' + escHtml(safeHref(s.url)) + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="gs-src-top">' +
              '<span class="gs-src-idx">' + Number(s.index) + '</span>' +
              '<span class="gs-kind-pill' + (kCls ? ' ' + kCls : '') + '">' + provMark + '<span>' + escHtml(provLbl) + '</span></span>' +
            '</div>' +
            '<div class="gs-src-body">' +
              '<div class="gs-src-title">' + escHtml(s.title || provLbl || 'Источник') + '</div>' +
              thumbHtml +
            '</div>' +
            '<div class="gs-src-foot">' +
              '<span class="gs-src-domain">' + escHtml(hostTxt) + '</span>' +
              (pubDate ? '<span class="gs-src-date">' + escHtml(pubDate) + '</span>' : '') +
            '</div>' +
          '</a>'
        );
      }
      sourcesHtml =
        '<div class="gs-sec-lbl">' + SVG.globe + '<span>Источники (' + sources.length + ')</span></div>' +
        '<div class="gs-sources-strip">' + cards.join('') + '</div>';
    }

    var telemetryHtml = (res && res.telemetry) ? renderTelemetryBoard(res.telemetry, turn.id) : '';
    var answerHtml = renderMarkdown(res ? res.answer : '', turn.id, sources);

    var discordConnected = !!state.status.discordConnected;
    var shareBtnCls = 'gs-discord-btn';
    var shareBtnLabel = 'Скинуть в Discord';
    var shareDisabled = !discordConnected;
    if (turn.shareState === 'sending') {
      shareBtnLabel = 'Отправка...';
      shareDisabled = true;
    } else if (turn.shareState && turn.shareState.ok) {
      shareBtnCls += ' sent';
      shareBtnLabel = 'Отправлено' + (turn.shareState.channelName ? ' в #' + turn.shareState.channelName : '');
      shareDisabled = false;
    } else if (!discordConnected) {
      shareBtnLabel = 'Discord бот оффлайн';
    }

    var actionsHtml =
      '<div class="gs-actions">' +
        '<button type="button" class="gs-act-btn" data-copy-turn="' + escHtml(turn.id) + '">' + SVG.copy + '<span>Копировать</span></button>' +
        '<div class="gs-discord-bar">' +
          '<select class="gs-discord-select" data-discord-select="' + escHtml(turn.id) + '" aria-label="Канал Discord"' + (!discordConnected ? ' disabled' : '') + '>' +
            buildChannelOptionsHtml() +
          '</select>' +
          '<button type="button" class="' + shareBtnCls + '" data-share-turn="' + escHtml(turn.id) + '"' + (shareDisabled ? ' disabled' : '') + ' title="' + escHtml(discordConnected ? 'Отправить ответ в Discord' : 'Discord бот сейчас не подключён') + '">' +
            (turn.shareState && turn.shareState.ok ? SVG.check : SVG.send) +
            '<span>' + escHtml(shareBtnLabel) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    var followUps = (res && Array.isArray(res.followUps)) ? res.followUps.slice(0, 4) : [];
    var followHtml = '';
    if (followUps.length > 0) {
      var fItems = [];
      for (var f = 0; f < followUps.length; f++) {
        fItems.push(
          '<button type="button" class="gs-followup-btn" data-followup-q="' + escHtml(followUps[f]) + '" data-followup-turn="' + escHtml(turn.id) + '">' +
            '<span>' + escHtml(followUps[f]) + '</span>' +
            SVG.arrowRight +
          '</button>'
        );
      }
      followHtml =
        '<div class="gs-followups">' +
          '<div class="gs-sec-lbl"><span>Продолжить поиск</span></div>' +
          '<div class="gs-followup-list">' + fItems.join('') + '</div>' +
        '</div>';
    }

    return (
      '<article class="gs-turn" id="turn-' + escHtml(turn.id) + '">' +
        headHtml +
        sourcesHtml +
        telemetryHtml +
        answerHtml +
        actionsHtml +
        followHtml +
      '</article>'
    );
  }

  function findTurnById(id) {
    for (var i = 0; i < state.turns.length; i++) {
      if (state.turns[i].id === id) return state.turns[i];
    }
    return null;
  }

  function resolveHudTurn() {
    if (state.activeHudTurnId) {
      var active = findTurnById(state.activeHudTurnId);
      if (active && active.status === 'done' && active.result) return active;
    }
    for (var i = state.turns.length - 1; i >= 0; i--) {
      if (state.turns[i].status === 'done' && state.turns[i].result) {
        return state.turns[i];
      }
    }
    return null;
  }

  function renderSteamHud(card) {
    if (!card) return '';
    var hasPlayers = typeof card.currentPlayers === 'number' && card.currentPlayers >= 0;
    var disc = typeof card.discountPercent === 'number' && card.discountPercent > 0 ? Math.round(card.discountPercent) : 0;
    var patchHtml = '';
    if (card.latestPatchTitle) {
      var pHref = safeHref(card.latestPatchUrl);
      patchHtml =
        '<div class="gs-patch-box">' +
          '<div class="gs-patch-meta">' +
            '<span>ПОСЛЕДНИЙ ПАТЧ</span>' +
            (card.latestPatchDate ? '<span>' + escHtml(formatDateShort(card.latestPatchDate)) + '</span>' : '') +
          '</div>' +
          (pHref !== '#'
            ? '<a class="gs-patch-link" href="' + escHtml(pHref) + '" target="_blank" rel="noopener noreferrer">' + escHtml(card.latestPatchTitle) + '</a>'
            : '<div class="gs-patch-link">' + escHtml(card.latestPatchTitle) + '</div>') +
        '</div>';
    }
    var steamHref = safeHref(card.steamUrl);
    return (
      '<section class="gs-hud-card">' +
        renderImgSlot(card.headerImage, card.title || 'Steam', 'gs-slot-steam', makeMonogram(card.title || 'STEAM')) +
        '<div class="gs-hud-body">' +
          '<h3 class="gs-steam-title">' + escHtml(card.title || 'Steam') + '</h3>' +
          '<div class="gs-steam-stats">' +
            (hasPlayers ? '<span class="gs-online-pill"><span class="gs-online-dot"></span>' + escHtml(formatInt(card.currentPlayers)) + ' онлайн</span>' : '<span></span>') +
            (card.priceText || disc > 0
              ? '<span class="gs-price-wrap">' + (disc > 0 ? '<span class="gs-disc-badge">-' + disc + '%</span>' : '') + (card.priceText ? '<span>' + escHtml(card.priceText) + '</span>' : '') + '</span>'
              : '') +
          '</div>' +
          patchHtml +
          (steamHref !== '#'
            ? '<a class="gs-hud-cta" href="' + escHtml(steamHref) + '" target="_blank" rel="noopener noreferrer"><span>Открыть в Steam</span>' + SVG.external + '</a>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function renderCompactEntityHud(tel) {
    if (!tel || !tel.name) return '';
    var slotCls = tel.portraitRatio === '16:9' ? 'gs-slot-rail-ent-169' : 'gs-slot-rail-ent';
    var srcHref = safeHref(tel.sourceUrl);
    var srcLbl = tel.sourceLabel || 'Телеметрия';
    var gameLbl = GAME_LABELS[tel.gameId] || tel.gameId || 'Игра';
    var gameMark = GAME_MARKS[tel.gameId] || '';
    return (
      '<section class="gs-hud-card">' +
        '<div class="gs-hud-head"><span>' + gameMark + ' ' + escHtml(gameLbl) + '</span><span>' + escHtml(srcLbl) + '</span></div>' +
        '<div class="gs-hud-body">' +
          '<div class="gs-rail-ent-top">' +
            renderImgSlot(tel.portraitUrl, tel.name, slotCls, makeMonogram(tel.name)) +
            '<div class="gs-rail-ent-info">' +
              '<div class="gs-rail-ent-name">' + escHtml(tel.name) + '</div>' +
              (tel.subtitle ? '<div class="gs-rail-ent-sub">' + escHtml(tel.subtitle) + '</div>' : '') +
            '</div>' +
          '</div>' +
          (srcHref !== '#'
            ? '<a class="gs-hud-cta" href="' + escHtml(srcHref) + '" target="_blank" rel="noopener noreferrer"><span>Открыть ' + escHtml(srcLbl) + '</span>' + SVG.external + '</a>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function attrMeta(primaryAttr) {
    var a = String(primaryAttr || '').toLowerCase();
    if (a === 'str' || a === 'strength') return { cls: 'gs-attr-str', label: 'STR' };
    if (a === 'agi' || a === 'agility') return { cls: 'gs-attr-agi', label: 'AGI' };
    if (a === 'int' || a === 'intelligence') return { cls: 'gs-attr-int', label: 'INT' };
    return { cls: 'gs-attr-uni', label: 'UNI' };
  }

  function renderDotaHud(meta) {
    if (!meta) return '';
    var attr = attrMeta(meta.primaryAttr);
    var roles = Array.isArray(meta.roles) ? meta.roles : [];
    var rolesHtml = '';
    if (roles.length) {
      var rChips = [];
      for (var i = 0; i < roles.length; i++) {
        rChips.push('<span class="gs-role-chip">' + escHtml(roles[i]) + '</span>');
      }
      rolesHtml = '<div class="gs-roles">' + rChips.join('') + '</div>';
    }

    var proWr = normalizePct(meta.proWinRate);
    var pubWr = normalizePct(meta.pubWinRate);
    function wrCls(v) {
      if (v == null) return '';
      if (v >= 50) return ' good';
      if (v < 48) return ' low';
      return '';
    }

    var stages = [
      { key: 'start', label: 'Старт' },
      { key: 'early', label: 'Ранняя' },
      { key: 'mid', label: 'Мид' },
      { key: 'late', label: 'Лейт' }
    ];
    var stagesHtml = [];
    if (meta.topItems) {
      for (var s = 0; s < stages.length; s++) {
        var arr = meta.topItems[stages[s].key];
        if (Array.isArray(arr) && arr.length > 0) {
          var tags = [];
          for (var j = 0; j < arr.length; j++) {
            tags.push('<span class="gs-item-tag">' + escHtml(arr[j]) + '</span>');
          }
          stagesHtml.push(
            '<div>' +
              '<div class="gs-stage-lbl">' + stages[s].label + '</div>' +
              '<div class="gs-item-tags">' + tags.join('') + '</div>' +
            '</div>'
          );
        }
      }
    }

    var srcHref = safeHref(meta.sourceUrl);
    return (
      '<section class="gs-hud-card">' +
        '<div class="gs-hud-head"><span>' + SVG.layers + ' OpenDota Meta</span><span>HERO #' + Number(meta.heroId || 0) + '</span></div>' +
        '<div class="gs-hud-body">' +
          '<div class="gs-dota-top">' +
            renderImgSlot(meta.heroIconUrl, meta.heroName || 'Hero', 'gs-slot-dota', makeMonogram(meta.heroName || 'HR')) +
            '<div style="min-width:0">' +
              '<div class="gs-dota-name-row">' +
                '<span class="gs-dota-name">' + escHtml(meta.heroName || 'Hero') + '</span>' +
                '<span class="gs-attr-badge ' + attr.cls + '">' + attr.label + '</span>' +
              '</div>' +
              rolesHtml +
            '</div>' +
          '</div>' +
          '<div class="gs-wr-grid">' +
            '<div class="gs-wr-tile">' +
              '<div class="gs-wr-lbl">Pro WR</div>' +
              '<div class="gs-wr-val' + wrCls(proWr) + '">' + (proWr != null ? proWr.toFixed(1) + '%' : '—') + '</div>' +
            '</div>' +
            '<div class="gs-wr-tile">' +
              '<div class="gs-wr-lbl">Pub WR</div>' +
              '<div class="gs-wr-val' + wrCls(pubWr) + '">' + (pubWr != null ? pubWr.toFixed(1) + '%' : '—') + '</div>' +
              (meta.pubPickCount ? '<div class="gs-wr-sub">' + escHtml(formatInt(meta.pubPickCount)) + ' пиков</div>' : '') +
            '</div>' +
          '</div>' +
          (stagesHtml.length ? '<div class="gs-items-stages">' + stagesHtml.join('') + '</div>' : '') +
          (srcHref !== '#'
            ? '<a class="gs-hud-cta" href="' + escHtml(srcHref) + '" target="_blank" rel="noopener noreferrer"><span>Статистика OpenDota</span>' + SVG.external + '</a>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function renderDealsHud(deals) {
    if (!Array.isArray(deals) || !deals.length) return '';
    var rows = [];
    var lim = Math.min(deals.length, 6);
    for (var i = 0; i < lim; i++) {
      var d = deals[i];
      var pctNum = Number(d.savingsPct);
      var pct = isFinite(pctNum) && pctNum > 0 ? Math.round(pctNum) : 0;
      var cheapNum = Number(d.cheapestPriceUsd);
      var retailNum = Number(d.retailPriceUsd);
      var priceStr = d.cheapestPriceUsd != null && isFinite(cheapNum) ? ('$' + cheapNum.toFixed(2)) : '';
      var retailStr = d.retailPriceUsd != null && isFinite(retailNum) && isFinite(cheapNum) && retailNum > cheapNum
        ? ('$' + retailNum.toFixed(2))
        : '';
      rows.push(
        '<a class="gs-deal-row" href="' + escHtml(safeHref(d.dealUrl)) + '" target="_blank" rel="noopener noreferrer">' +
          '<div class="gs-deal-l">' +
            renderImgSlot(d.thumb, d.title || 'Deal', 'gs-slot-deal', makeMonogram(d.title || 'DEAL')) +
            '<div class="gs-deal-info">' +
              '<div class="gs-deal-title">' + escHtml(d.title || 'Deal') + '</div>' +
              (d.storeName || retailStr
                ? '<div class="gs-deal-store">' + escHtml(d.storeName || '') + (d.storeName && retailStr ? ' · ' : '') + (retailStr ? '<span class="gs-deal-retail">' + escHtml(retailStr) + '</span>' : '') + '</div>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="gs-deal-r">' +
            (pct > 0 ? '<span class="gs-disc-badge">-' + pct + '%</span>' : '') +
            (priceStr ? '<span class="gs-deal-price">' + escHtml(priceStr) + '</span>' : '') +
          '</div>' +
        '</a>'
      );
    }
    return (
      '<section class="gs-hud-card">' +
        '<div class="gs-hud-head"><span>' + SVG.tag + ' Лучшие скидки</span><span>CheapShark</span></div>' +
        '<div class="gs-deals-list">' + rows.join('') + '</div>' +
      '</section>'
    );
  }

  function renderSourcesDirectoryHud(turn) {
    var sources = turn && turn.result && Array.isArray(turn.result.sources) ? turn.result.sources : [];
    if (!sources.length) return '';
    var items = [];
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      var kCls = kindBadgeClass(s.kind);
      var provLbl = s.providerLabel || cleanProvider(s.domain, s.kind);
      var provMark = providerMarkFor(s.kind, s.domain);
      var hostTxt = cleanHostForDisplay(s.domain, s.kind, provLbl);
      items.push(
        '<a class="gs-rail-src-item" data-rail-src="' + escHtml(turn.id) + '-' + Number(s.index) + '" href="' + escHtml(safeHref(s.url)) + '" target="_blank" rel="noopener noreferrer">' +
          '<div class="gs-rail-src-top">' +
            '<span class="gs-src-idx">' + Number(s.index) + '</span>' +
            '<span class="gs-kind-pill' + (kCls ? ' ' + kCls : '') + '">' + provMark + '<span>' + escHtml(provLbl) + '</span></span>' +
            '<span class="gs-rail-src-dom">' + escHtml(hostTxt) + '</span>' +
          '</div>' +
          '<div class="gs-rail-src-title">' + escHtml(s.title || provLbl || 'Источник') + '</div>' +
          (s.snippet ? '<div class="gs-rail-src-snip">' + escHtml(s.snippet) + '</div>' : '') +
        '</a>'
      );
    }
    return (
      '<section class="gs-hud-card">' +
        '<div class="gs-hud-head"><span>' + SVG.globe + ' Каталог источников</span><span>' + sources.length + '</span></div>' +
        '<div class="gs-rail-src-list">' + items.join('') + '</div>' +
      '</section>'
    );
  }

  function renderRail() {
    var rail = el('gsRail');
    if (!rail) return;
    var hudTurn = resolveHudTurn();
    if (!hudTurn || !hudTurn.result) {
      if (state.turns.length > 0 && state.turns[state.turns.length - 1].status === 'loading') {
        rail.innerHTML =
          '<section class="gs-hud-card"><div class="gs-hud-head"><span>Live Telemetry</span><span>Steam / API</span></div>' +
          '<div class="gs-hud-body"><div class="gs-skel-card" style="height:126px;margin-bottom:10px"></div>' +
          '<div class="gs-skel-lines"><div class="gs-skel-line" style="width:76%"></div><div class="gs-skel-line" style="width:58%"></div></div></div></section>';
      } else {
        rail.innerHTML = '';
      }
      return;
    }
    var res = hudTurn.result;
    var parts = [];
    if (res.gameCard) parts.push(renderSteamHud(res.gameCard));
    if (res.telemetry && !res.gameCard) {
      parts.push(renderCompactEntityHud(res.telemetry));
    } else if (!res.telemetry && res.dotaMeta) {
      parts.push(renderDotaHud(res.dotaMeta));
    }
    if (Array.isArray(res.deals) && res.deals.length > 0) parts.push(renderDealsHud(res.deals));
    parts.push(renderSourcesDirectoryHud(hudTurn));
    rail.innerHTML = parts.join('');
  }

  function renderThread() {
    var container = el('gsThread');
    if (!container) return;
    var html = [];
    for (var i = 0; i < state.turns.length; i++) {
      html.push(renderTurnHtml(state.turns[i], i));
    }
    container.innerHTML = html.join('');
    renderRail();
  }

  function buildAnswerSummary(markdown) {
    var clean = String(markdown || '')
      .replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g, ' ')
      .replace(/\[(\d+)\]/g, '')
      .replace(/[#*_>\x60|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return clean.length > 420 ? clean.slice(0, 420) : clean;
  }

  function collectHistoryBefore(turnId) {
    var hist = [];
    for (var i = 0; i < state.turns.length; i++) {
      var t = state.turns[i];
      if (t.id === turnId) break;
      if (t.status === 'done' && t.result) {
        hist.push({
          query: t.query,
          answerSummary: buildAnswerSummary(t.result.answer)
        });
      }
    }
    return hist.slice(-6);
  }

  function runSearch(queryText, opts) {
    if (state.busy) return;
    var o = opts || {};
    var attached = o.image !== undefined ? o.image : state.attachedImage;
    var q = String(queryText || '').trim();
    if (!q && attached) {
      q = 'Разбери этот игровой скриншот: что на нём, какие ошибки или что улучшить?';
    }
    if (!q) return;

    closeSuggest();

    var useMode = o.mode && MODE_LABELS[o.mode] ? o.mode : state.mode;
    var useGame = o.game && GAME_LABELS[o.game] ? o.game : state.game;
    state.mode = useMode;
    state.game = useGame;
    syncModeAndGameUI();

    if (o.fresh) {
      for (var k = 0; k < state.turns.length; k++) {
        if (state.turns[k].stepTimer) clearInterval(state.turns[k].stepTimer);
      }
      state.turns = [];
      state.activeHudTurnId = null;
    }

    document.body.classList.add('is-thread');
    saveRecent(q, useGame, useMode);
    if (state.turns.length === 0) {
      updateBrowserUrl(q, useGame, useMode);
    }

    var imgPayload = attached ? { base64: attached.base64, mime: attached.mime, dataUrl: attached.dataUrl } : null;
    if (!o.keepImage) clearAttachedImage();

    var landingInput = el('gsLandingInput');
    if (landingInput && !o.fromDock) {
      landingInput.value = '';
      autoResize(landingInput);
    }
    var dockInput = el('gsDockInput');
    if (dockInput) {
      dockInput.value = '';
      autoResize(dockInput);
    }

    var turnId = 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    var turn = {
      id: turnId,
      query: q,
      mode: useMode,
      game: useGame,
      imagePreviewUrl: imgPayload ? imgPayload.dataUrl : '',
      imagePayload: imgPayload,
      status: 'loading',
      result: null,
      errorMsg: '',
      stepIndex: 0,
      stepTimer: null,
      shareState: null
    };

    state.turns.push(turn);
    state.busy = true;
    updateSubmitButtons();
    renderThread();

    var turnEl = el('turn-' + turnId);
    if (turnEl) {
      turnEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    turn.stepTimer = setInterval(function () {
      turn.stepIndex++;
      var stepSpan = document.querySelector('[data-step-text="' + turnId + '"]');
      if (!stepSpan) return;
      var modelName = state.status.activeModelLabel || 'Gemini Helium';
      var steps = turn.imagePreviewUrl
        ? [
            'Анализирую скриншот (' + modelName + ' Vision)...',
            'Собираю Steam, OpenDota, API игр и Wiki...',
            'Формирую разбор и рекомендации...'
          ]
        : [
            'Собираю Steam, OpenDota, API игр и Wiki...',
            'Загружаю билды, контрпики, патчи и цены...',
            'Синтез ответа ' + modelName + '...'
          ];
      stepSpan.textContent = steps[turn.stepIndex % steps.length];
    }, 1600);

    var payload = {
      query: q,
      mode: useMode,
      game: useGame
    };
    var hist = collectHistoryBefore(turnId);
    if (hist.length > 0) payload.history = hist;
    if (imgPayload) {
      payload.imageBase64 = imgPayload.base64;
      payload.imageMime = imgPayload.mime;
    }

    fetch('/api/search/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (resp) {
        return resp.json().catch(function () { return null; }).then(function (data) {
          if (!resp.ok || !data || data.error) {
            throw new Error((data && data.error) || ('Ошибка сервера (' + resp.status + ')'));
          }
          return data;
        });
      })
      .then(function (data) {
        if (turn.stepTimer) { clearInterval(turn.stepTimer); turn.stepTimer = null; }
        turn.status = 'done';
        turn.result = data;
        if (data.detectedGame && GAME_LABELS[data.detectedGame] && state.game === 'auto') {
          state.game = data.detectedGame;
          syncModeAndGameUI();
        }
        state.activeHudTurnId = turn.id;
        state.busy = false;
        updateSubmitButtons();
        renderThread();
      })
      .catch(function (err) {
        if (turn.stepTimer) { clearInterval(turn.stepTimer); turn.stepTimer = null; }
        turn.status = 'error';
        turn.errorMsg = (err && err.message) ? err.message : 'Сбой сети при запросе к поисковику';
        state.busy = false;
        updateSubmitButtons();
        renderThread();
      });
  }

  /* ── Discord Share ── */
  function shareTurnToDiscord(turnId) {
    var turn = findTurnById(turnId);
    if (!turn || !turn.result) return;
    if (!state.status.discordConnected) {
      showToast('Discord бот сейчас оффлайн', true);
      return;
    }
    var sel = document.querySelector('[data-discord-select="' + turnId + '"]');
    var chId = sel ? sel.value : state.selectedChannelId;
    if (chId) {
      state.selectedChannelId = chId;
      try { localStorage.setItem(CHANNEL_KEY, chId); } catch (e) {}
    }

    turn.shareState = 'sending';
    renderThread();

    var res = turn.result;
    var body = {
      channelId: chId || state.status.defaultChannelId || null,
      query: turn.query,
      answer: res.answer || '',
      detectedGameLabel: res.detectedGameLabel || '',
      mode: res.mode || turn.mode
    };
    if (res.gameCard && typeof res.gameCard.currentPlayers === 'number') {
      body.steamOnline = res.gameCard.currentPlayers;
    }
    if (res.gameCard && res.gameCard.priceText) {
      body.priceText = res.gameCard.priceText;
    }
    if (Array.isArray(res.sources) && res.sources.length > 0) {
      body.sources = res.sources.slice(0, 6).map(function (s) {
        return { title: s.title, url: s.url };
      });
    }

    fetch('/api/search/share-discord', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (d) {
          if (!r.ok || !d || !d.ok) {
            throw new Error((d && d.error) || 'Не удалось отправить в Discord');
          }
          return d;
        });
      })
      .then(function (d) {
        turn.shareState = { ok: true, channelName: d.channelName || '' };
        renderThread();
        showToast('Отправлено в Discord' + (d.channelName ? ' (#' + d.channelName + ')' : ''), false);
      })
      .catch(function (err) {
        turn.shareState = null;
        renderThread();
        showToast((err && err.message) || 'Ошибка отправки в Discord', true);
      });
  }

  /* ── Status & Channels Bootstrap ── */
  function loadStatusAndChannels() {
    fetch('/api/search/status')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        state.status.hasGeminiKey = !!d.hasGeminiKey;
        state.status.geminiModel = d.geminiModel || '';
        state.status.activeEngine = d.activeEngine || '';
        state.status.activeModelLabel = d.activeModelLabel || d.geminiModel || d.activeEngine || 'Giga Search';
        state.status.discordConnected = !!d.discordConnected;
        state.status.defaultChannelId = d.defaultChannelId || null;
        if (!state.selectedChannelId && state.status.defaultChannelId) {
          state.selectedChannelId = state.status.defaultChannelId;
        }
        var dot = el('gsEngineDot');
        var lbl = el('gsEngineLabel');
        var pill = el('gsEnginePill');
        if (dot) dot.className = 'gs-dot ' + (d.hasGeminiKey || d.activeEngine ? 'ok' : 'off');
        if (lbl) lbl.textContent = state.status.activeModelLabel;
        if (pill) {
          pill.title = 'Движок: ' + state.status.activeModelLabel + (d.discordConnected ? ' · Discord онлайн' : ' · Discord оффлайн');
        }
        if (state.turns.length > 0) renderThread();
      })
      .catch(function () {
        var dot = el('gsEngineDot');
        var lbl = el('gsEngineLabel');
        if (dot) dot.className = 'gs-dot off';
        if (lbl) lbl.textContent = 'Локальный режим';
      });

    fetch('/api/search/discord-channels')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        state.channels = Array.isArray(d.channels) ? d.channels : [];
        if (typeof d.connected === 'boolean') state.status.discordConnected = d.connected;
        if (d.defaultChannelId) state.status.defaultChannelId = d.defaultChannelId;
        var hasSaved = false;
        for (var i = 0; i < state.channels.length; i++) {
          if (state.channels[i].id === state.selectedChannelId) { hasSaved = true; break; }
        }
        if (!hasSaved) {
          state.selectedChannelId = d.defaultChannelId || (state.channels[0] ? state.channels[0].id : '');
        }
        if (state.turns.length > 0) renderThread();
      })
      .catch(function () {});
  }

  /* ── Citation Highlight & Open ── */
  function handleCitationClick(turnId, citeIdx, openDirectly) {
    var turn = findTurnById(turnId);
    if (!turn || !turn.result) return;
    state.activeHudTurnId = turnId;
    renderRail();

    var key = turnId + '-' + citeIdx;
    var now = Date.now();
    var src = null;
    if (Array.isArray(turn.result.sources)) {
      for (var i = 0; i < turn.result.sources.length; i++) {
        if (Number(turn.result.sources[i].index) === citeIdx) {
          src = turn.result.sources[i];
          break;
        }
      }
    }

    if (openDirectly || (state.lastCiteClick.key === key && (now - state.lastCiteClick.ts) < 3000)) {
      if (src && src.url) {
        var href = safeHref(src.url);
        if (href !== '#') window.open(href, '_blank', 'noopener,noreferrer');
      }
      state.lastCiteClick = { key: '', ts: 0 };
      return;
    }
    state.lastCiteClick = { key: key, ts: now };

    var card = document.querySelector('[data-src-card="' + key + '"]');
    var railItem = document.querySelector('[data-rail-src="' + key + '"]');
    var nodes = [card, railItem];
    for (var n = 0; n < nodes.length; n++) {
      if (!nodes[n]) continue;
      nodes[n].classList.remove('highlight');
      void nodes[n].offsetWidth;
      nodes[n].classList.add('highlight');
    }
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    } else if (railItem) {
      railItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* ── Composer Input & Suggest Keyboard Wiring ── */
  function wireTextarea(ta, target) {
    if (!ta) return;
    ta.addEventListener('input', function () {
      autoResize(ta);
      scheduleSuggest(target, ta.value);
    });
    ta.addEventListener('keydown', function (e) {
      var box = getSuggestEl(target);
      var open = box && box.classList.contains('open') && state.suggest.items.length > 0;
      if (open) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          state.suggest.activeIdx = (state.suggest.activeIdx + 1) % state.suggest.items.length;
          renderSuggest(target);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          state.suggest.activeIdx = state.suggest.activeIdx <= 0
            ? state.suggest.items.length - 1
            : state.suggest.activeIdx - 1;
          renderSuggest(target);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSuggest();
          return;
        }
        if (e.key === 'Enter' && !e.shiftKey && state.suggest.activeIdx >= 0) {
          e.preventDefault();
          var picked = state.suggest.items[state.suggest.activeIdx];
          ta.value = picked;
          autoResize(ta);
          closeSuggest();
          runSearch(picked, { fresh: target === 'landing', fromDock: target === 'dock' });
          return;
        }
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        runSearch(ta.value, { fresh: target === 'landing', fromDock: target === 'dock' });
      }
    });
  }

  function wireDragDrop(comp) {
    if (!comp) return;
    comp.addEventListener('dragover', function (e) {
      e.preventDefault();
      comp.classList.add('drag-over');
    });
    comp.addEventListener('dragleave', function () {
      comp.classList.remove('drag-over');
    });
    comp.addEventListener('drop', function (e) {
      e.preventDefault();
      comp.classList.remove('drag-over');
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length > 0) {
        attachImageFile(files[0]);
      }
    });
  }

  /* ── Event Bindings ── */
  var landingInput = el('gsLandingInput');
  var dockInput = el('gsDockInput');
  wireTextarea(landingInput, 'landing');
  wireTextarea(dockInput, 'dock');
  wireDragDrop(el('gsLandingComposer'));
  wireDragDrop(el('gsDockComposer'));

  if (el('gsLandingSubmit')) {
    el('gsLandingSubmit').addEventListener('click', function () {
      runSearch(landingInput ? landingInput.value : '', { fresh: true });
    });
  }
  if (el('gsDockSubmit')) {
    el('gsDockSubmit').addEventListener('click', function () {
      runSearch(dockInput ? dockInput.value : '', { fresh: false, fromDock: true });
    });
  }
  if (el('gsBrandBtn')) {
    el('gsBrandBtn').addEventListener('click', function () {
      if (isThreadView()) resetToLanding();
    });
  }
  if (el('gsNewSearchBtn')) {
    el('gsNewSearchBtn').addEventListener('click', resetToLanding);
  }
  if (el('gsRecentClearBtn')) {
    el('gsRecentClearBtn').addEventListener('click', clearRecent);
  }

  var fileInput = el('gsFileInput');
  function openFilePicker() {
    if (fileInput) fileInput.click();
  }
  if (el('gsLandingAttachBtn')) el('gsLandingAttachBtn').addEventListener('click', openFilePicker);
  if (el('gsDockAttachBtn')) el('gsDockAttachBtn').addEventListener('click', openFilePicker);
  if (el('gsLandingImgRm')) el('gsLandingImgRm').addEventListener('click', clearAttachedImage);
  if (el('gsDockImgRm')) el('gsDockImgRm').addEventListener('click', clearAttachedImage);
  if (fileInput) {
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) {
        attachImageFile(fileInput.files[0]);
      }
    });
  }

  if (el('gsDockMode')) {
    el('gsDockMode').addEventListener('change', function (e) {
      state.mode = e.target.value;
      syncModeAndGameUI();
    });
  }
  if (el('gsDockGame')) {
    el('gsDockGame').addEventListener('change', function (e) {
      state.game = e.target.value;
      syncModeAndGameUI();
    });
  }

  document.addEventListener('paste', function (e) {
    var cd = e.clipboardData || window.clipboardData;
    if (!cd || !cd.items) return;
    for (var i = 0; i < cd.items.length; i++) {
      var item = cd.items[i];
      if (item && item.kind === 'file' && item.type && item.type.indexOf('image/') === 0) {
        var file = item.getAsFile();
        if (file) {
          e.preventDefault();
          attachImageFile(file);
          return;
        }
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      var targetInput = isThreadView() ? dockInput : landingInput;
      if (targetInput) {
        targetInput.focus();
        targetInput.select();
      }
    }
  });

  document.addEventListener('mousedown', function (e) {
    var sugBtn = e.target.closest ? e.target.closest('[data-suggest-idx]') : null;
    if (sugBtn) {
      e.preventDefault();
      var idx = parseInt(sugBtn.getAttribute('data-suggest-idx'), 10);
      var target = sugBtn.getAttribute('data-suggest-target') || 'landing';
      var val = state.suggest.items[idx];
      if (val) {
        closeSuggest();
        runSearch(val, { fresh: target === 'landing', fromDock: target === 'dock' });
      }
      return;
    }
    if (!e.target.closest || !e.target.closest('.gs-composer-wrap')) {
      closeSuggest();
    }
  });

  document.addEventListener('click', function (e) {
    var modeBtn = e.target.closest ? e.target.closest('[data-gs-mode]') : null;
    if (modeBtn) {
      state.mode = modeBtn.getAttribute('data-gs-mode') || 'build';
      syncModeAndGameUI();
      return;
    }

    var gameBtn = e.target.closest ? e.target.closest('[data-gs-game]') : null;
    if (gameBtn) {
      state.game = gameBtn.getAttribute('data-gs-game') || 'auto';
      syncModeAndGameUI();
      return;
    }

    var starter = e.target.closest ? e.target.closest('[data-starter-q]') : null;
    if (starter) {
      var sq = starter.getAttribute('data-starter-q') || '';
      var sg = starter.getAttribute('data-starter-game') || 'auto';
      var sm = starter.getAttribute('data-starter-mode') || 'build';
      runSearch(sq, { fresh: true, game: sg, mode: sm });
      return;
    }

    var recBtn = e.target.closest ? e.target.closest('[data-recent-idx]') : null;
    if (recBtn) {
      var rIdx = parseInt(recBtn.getAttribute('data-recent-idx'), 10);
      var rec = state.recent[rIdx];
      if (rec) runSearch(rec.query, { fresh: true, game: rec.game, mode: rec.mode });
      return;
    }

    var citeBtn = e.target.closest ? e.target.closest('[data-cite-turn]') : null;
    if (citeBtn) {
      var ctId = citeBtn.getAttribute('data-cite-turn');
      var cNum = parseInt(citeBtn.getAttribute('data-cite-idx'), 10);
      handleCitationClick(ctId, cNum, !!(e.ctrlKey || e.metaKey));
      return;
    }

    var copyTurnBtn = e.target.closest ? e.target.closest('[data-copy-turn]') : null;
    if (copyTurnBtn) {
      var tId = copyTurnBtn.getAttribute('data-copy-turn');
      var turn = findTurnById(tId);
      if (turn && turn.result) {
        copyText(turn.result.answer || '', function (ok) {
          if (ok) {
            copyTurnBtn.classList.add('ok');
            copyTurnBtn.innerHTML = SVG.check + '<span>Скопировано</span>';
            setTimeout(function () {
              copyTurnBtn.classList.remove('ok');
              copyTurnBtn.innerHTML = SVG.copy + '<span>Копировать</span>';
            }, 1800);
          } else {
            showToast('Не удалось скопировать', true);
          }
        });
      }
      return;
    }

    var copyCodeBtn = e.target.closest ? e.target.closest('[data-copy-code]') : null;
    if (copyCodeBtn) {
      var codeStr = copyCodeBtn.getAttribute('data-copy-code') || '';
      copyText(codeStr, function (ok) {
        if (ok) {
          copyCodeBtn.textContent = 'Скопировано';
          setTimeout(function () { copyCodeBtn.textContent = 'Копировать'; }, 1600);
        }
      });
      return;
    }

    var shareBtn = e.target.closest ? e.target.closest('[data-share-turn]') : null;
    if (shareBtn) {
      shareTurnToDiscord(shareBtn.getAttribute('data-share-turn'));
      return;
    }

    var pivotBtn = e.target.closest ? e.target.closest('[data-pivot-query]') : null;
    if (pivotBtn) {
      var pq = pivotBtn.getAttribute('data-pivot-query') || '';
      if (pq) runSearch(pq, { fresh: false, fromDock: true });
      return;
    }

    var followBtn = e.target.closest ? e.target.closest('[data-followup-q]') : null;
    if (followBtn) {
      var fq = followBtn.getAttribute('data-followup-q') || '';
      runSearch(fq, { fresh: false, fromDock: true });
      return;
    }

    var retryBtn = e.target.closest ? e.target.closest('[data-retry-turn]') : null;
    if (retryBtn) {
      var rtId = retryBtn.getAttribute('data-retry-turn');
      var rt = findTurnById(rtId);
      if (rt) {
        var rtIdx = state.turns.indexOf(rt);
        if (rtIdx >= 0) state.turns.splice(rtIdx, 1);
        runSearch(rt.query, {
          fresh: state.turns.length === 0,
          game: rt.game,
          mode: rt.mode,
          image: rt.imagePayload || null,
          keepImage: true
        });
      }
      return;
    }

    var hudHead = e.target.closest ? e.target.closest('[data-activate-hud]') : null;
    if (hudHead) {
      var hId = hudHead.getAttribute('data-activate-hud');
      if (hId && hId !== state.activeHudTurnId) {
        state.activeHudTurnId = hId;
        renderRail();
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-discord-select')) {
      state.selectedChannelId = e.target.value || '';
      try { localStorage.setItem(CHANNEL_KEY, state.selectedChannelId); } catch (err) {}
      var allSelects = document.querySelectorAll('[data-discord-select]');
      for (var i = 0; i < allSelects.length; i++) {
        allSelects[i].value = state.selectedChannelId;
      }
    }
  });

  /* ── Init ── */
  state.recent = loadRecent();
  renderRecent();
  syncModeAndGameUI();
  loadStatusAndChannels();

  var bootQuery = String(initCfg.q || '').trim();
  try {
    var qs = new URLSearchParams(window.location.search);
    if (!bootQuery && qs.get('q')) bootQuery = qs.get('q').trim();
    if (qs.get('game') && GAME_LABELS[qs.get('game')]) {
      state.game = qs.get('game');
    }
    if (qs.get('mode') && MODE_LABELS[qs.get('mode')]) {
      state.mode = qs.get('mode');
    }
    syncModeAndGameUI();
  } catch (e) {}

  if (bootQuery) {
    runSearch(bootQuery, { fresh: true, game: state.game, mode: state.mode });
  } else if (landingInput) {
    landingInput.focus();
  }
})();
`;

export function renderGigaSearchPage(options: GigaSearchPageOptions = {}): string {
  const baseUrl = (options.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const initialQuery = (options.initialQuery ?? '').trim();
  const initialGame = normalizeGame(options.initialGame);
  const initialMode = normalizeMode(options.initialMode);

  const pageTitle = initialQuery
    ? `${escape(initialQuery)} — Giga Search`
    : 'Giga Search · Игровой поиск без воды';

  const modeButtonsHtml = MODES.map(
    (m) =>
      `<button type="button" class="gs-mode-btn${m.id === initialMode ? ' active' : ''}" data-gs-mode="${m.id}">${m.icon}<span>${escape(m.label)}</span></button>`,
  ).join('');

  const gamePillsHtml = GAMES.map(
    (g) =>
      `<button type="button" class="gs-game-pill${g.id === initialGame ? ' active' : ''}" data-gs-game="${g.id}">${g.mark}<span>${escape(g.label)}</span></button>`,
  ).join('');

  const dockModeOptionsHtml = MODES.map(
    (m) => `<option value="${m.id}"${m.id === initialMode ? ' selected' : ''}>${escape(m.label)}</option>`,
  ).join('');

  const dockGameOptionsHtml = GAMES.map(
    (g) => `<option value="${g.id}"${g.id === initialGame ? ' selected' : ''}>${escape(g.label)}</option>`,
  ).join('');

  const startersHtml = STARTERS.map(
    (s) =>
      `<button type="button" class="gs-starter" data-starter-q="${escape(s.query)}" data-starter-game="${s.game}" data-starter-mode="${s.mode}">` +
      `<div class="gs-starter-top"><span class="gs-starter-tag">${escape(s.tag)}</span>${s.icon}</div>` +
      `<div class="gs-starter-title">${escape(s.title)}</div>` +
      `</button>`,
  ).join('');

  const initJson = safeJsonForScript({
    q: initialQuery,
    game: initialGame,
    mode: initialMode,
  });

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${pageTitle}</title>
<meta name="description" content="Игровой поиск без воды: билды, патчи, live-онлайн Steam, OpenDota, скидки CheapShark и разбор скриншотов через Gemini Vision.">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/search`)}">` : ''}
<meta name="theme-color" content="#09090c">
<link rel="icon" href="${SEARCH_FAVICON}">
${FONT_LINKS}
<style>${SEARCH_STYLE}</style>
</head>
<body>
<header class="gs-top">
  <div class="gs-top-l">
    <button type="button" class="gs-brand" id="gsBrandBtn" title="На стартовую Giga Search">
      <span class="gs-brand-mark">${ICONS.reticle}</span>
      <span>Giga Search</span>
      <span class="gs-brand-tag">GAMING</span>
    </button>
    <button type="button" class="gs-new-btn" id="gsNewSearchBtn" title="Новый поиск">
      ${ICONS.plus}<span>Новый поиск</span>
    </button>
  </div>
  <div class="gs-top-r">
    <nav class="gs-nav" aria-label="Разделы портала">
      <a class="gs-nav-link" href="/games" title="Игры">${ICONS.gamepad}<span>Игры</span></a>
      <a class="gs-nav-link" href="/games/geo" title="GeoDuel">${ICONS.modeWeb}<span>GeoDuel</span></a>
      <a class="gs-nav-link" href="/bracket" title="Битвы">${ICONS.modeBuild}<span>Битвы</span></a>
      <a class="gs-nav-link" href="/comics" title="Комиксы">${ICONS.image}<span>Комиксы</span></a>
      <a class="gs-nav-link" href="/games/karaoke" title="Караоке">${ICONS.mic}<span>Караоке</span></a>
      <a class="gs-nav-link" href="/ai" title="Giga AI">${ICONS.spark}<span>Giga AI</span></a>
    </nav>
    <div class="gs-engine-pill" id="gsEnginePill" title="Статус поискового движка">
      <span class="gs-dot" id="gsEngineDot"></span>
      <span id="gsEngineLabel">Подключение...</span>
    </div>
  </div>
</header>

<input type="file" id="gsFileInput" accept="image/png,image/jpeg,image/webp,image/gif" hidden>

<main class="gs-landing" id="gsLanding">
  <section class="gs-hero-head">
    <h1>Игровой поиск без воды</h1>
    <p>Билды, контрпики, live-телеметрия Steam · OpenDota · Deadlock · Valorant, скидки и скрины (<kbd>Ctrl+V</kbd>)</p>
  </section>

  <section class="gs-composer-wrap">
    <div class="gs-composer" id="gsLandingComposer">
      <div class="gs-input-row">
        <textarea
          id="gsLandingInput"
          class="gs-textarea"
          rows="1"
          placeholder="Спроси про билд, патч, FPS, скидки или вставь скрин (Ctrl+V)..."
          autocomplete="off"
          aria-label="Игровой поисковый запрос"
        >${escape(initialQuery)}</textarea>
        <span class="gs-slash-hint" aria-hidden="true">/</span>
      </div>
      <div class="gs-img-chip" id="gsLandingImgChip">
        <span class="gs-img-slot gs-slot-chip" data-fb="IMG"><img class="gs-img-thumb" id="gsLandingImgThumb" alt="Превью скриншота" onerror="this.onerror=null;this.hidden=true;if(this.parentElement)this.parentElement.classList.add('is-fb');"></span>
        <div class="gs-img-meta">
          <span class="gs-img-title">Скриншот прикреплён</span>
          <span class="gs-img-sub" id="gsLandingImgSub">Gemini Vision</span>
        </div>
        <button type="button" class="gs-img-rm" id="gsLandingImgRm" title="Убрать скриншот" aria-label="Убрать скриншот">${ICONS.close}</button>
      </div>
      <div class="gs-composer-foot">
        <div class="gs-modes" role="group" aria-label="Режим поиска">
          ${modeButtonsHtml}
        </div>
        <div class="gs-composer-acts">
          <button type="button" class="gs-icon-btn" id="gsLandingAttachBtn" title="Прикрепить скриншот (или Ctrl+V)" aria-label="Прикрепить скриншот">${ICONS.image}</button>
          <button type="button" class="gs-submit-btn" id="gsLandingSubmit"><span>Найти</span>${ICONS.arrowRight}</button>
        </div>
      </div>
    </div>
    <div class="gs-suggest" id="gsLandingSuggest" role="listbox" aria-label="Подсказки поиска"></div>
  </section>

  <section class="gs-games" role="group" aria-label="Фильтр по игре">
    ${gamePillsHtml}
  </section>

  <section class="gs-starters" aria-label="Популярные игровые запросы">
    ${startersHtml}
  </section>

  <section class="gs-recent" id="gsRecentBox" aria-label="Недавние запросы">
    <div class="gs-recent-head">
      <span class="gs-recent-lbl">${ICONS.clock}<span>Недавние запросы</span></span>
      <button type="button" class="gs-recent-clear" id="gsRecentClearBtn">Очистить</button>
    </div>
    <div class="gs-recent-list" id="gsRecentList"></div>
  </section>
</main>

<div class="gs-workspace" id="gsWorkspace">
  <main class="gs-thread" id="gsThread" aria-live="polite"></main>
  <aside class="gs-rail" id="gsRail" aria-label="Игровая телеметрия и источники"></aside>
</div>

<div class="gs-dock" id="gsDock">
  <div class="gs-dock-grid">
    <div class="gs-dock-col gs-composer-wrap">
      <div class="gs-suggest upward" id="gsDockSuggest" role="listbox" aria-label="Подсказки поиска"></div>
      <div class="gs-composer" id="gsDockComposer">
        <div class="gs-input-row">
          <textarea
            id="gsDockInput"
            class="gs-textarea"
            rows="1"
            placeholder="Уточнить вопрос в этом треде или вставить скрин (Ctrl+V)..."
            autocomplete="off"
            aria-label="Уточняющий запрос"
          ></textarea>
          <span class="gs-slash-hint" aria-hidden="true">/</span>
        </div>
        <div class="gs-img-chip" id="gsDockImgChip">
          <span class="gs-img-slot gs-slot-chip" data-fb="IMG"><img class="gs-img-thumb" id="gsDockImgThumb" alt="Превью скриншота" onerror="this.onerror=null;this.hidden=true;if(this.parentElement)this.parentElement.classList.add('is-fb');"></span>
          <div class="gs-img-meta">
            <span class="gs-img-title">Скриншот прикреплён</span>
            <span class="gs-img-sub" id="gsDockImgSub">Gemini Vision</span>
          </div>
          <button type="button" class="gs-img-rm" id="gsDockImgRm" title="Убрать скриншот" aria-label="Убрать скриншот">${ICONS.close}</button>
        </div>
        <div class="gs-composer-foot">
          <div class="gs-dock-controls">
            <select class="gs-mini-select" id="gsDockMode" aria-label="Режим поиска">${dockModeOptionsHtml}</select>
            <select class="gs-mini-select" id="gsDockGame" aria-label="Игра">${dockGameOptionsHtml}</select>
          </div>
          <div class="gs-composer-acts">
            <button type="button" class="gs-icon-btn" id="gsDockAttachBtn" title="Прикрепить скриншот (или Ctrl+V)" aria-label="Прикрепить скриншот">${ICONS.image}</button>
            <button type="button" class="gs-submit-btn" id="gsDockSubmit"><span>Спросить</span>${ICONS.arrowRight}</button>
          </div>
        </div>
      </div>
    </div>
    <div aria-hidden="true"></div>
  </div>
</div>

<div class="gs-toast" id="gsToast" role="status"></div>

<script>window.GS_INIT = ${initJson};</script>
<script>${SEARCH_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
