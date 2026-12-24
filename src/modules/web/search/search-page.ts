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

interface GameDef {
  id: SearchGameId;
  label: string;
}

const GAMES: readonly GameDef[] = [
  { id: 'auto', label: 'Любая' },
  { id: 'dota2', label: 'Dota 2' },
  { id: 'deadlock', label: 'Deadlock' },
  { id: 'cs2', label: 'CS2' },
  { id: 'valorant', label: 'Valorant' },
  { id: 'genshin', label: 'Genshin' },
  { id: 'tarkov', label: 'Tarkov' },
  { id: 'minecraft', label: 'Minecraft' },
  { id: 'poe2', label: 'PoE 2' },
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
    title: 'Dota 2 · Pudge билд и винрейт',
    query: 'Dota 2 Pudge билд и винрейт',
    game: 'dota2',
    mode: 'build',
    icon: ICONS.modeBuild,
  },
  {
    tag: 'DEADLOCK · PATCH',
    title: 'Deadlock · последний патч и мета',
    query: 'Deadlock последний патч и мета',
    game: 'deadlock',
    mode: 'patch',
    icon: ICONS.modePatch,
  },
  {
    tag: 'CS2 · FPS',
    title: 'CS2 · фикс FPS и лагов 2026',
    query: 'CS2 фикс FPS и лагов 2026',
    game: 'cs2',
    mode: 'fps',
    icon: ICONS.modeFps,
  },
  {
    tag: 'GENSHIN · BUILD',
    title: 'Genshin Impact · билд Арлекино',
    query: 'Genshin Impact билд Арлекино',
    game: 'genshin',
    mode: 'build',
    icon: ICONS.modeBuild,
  },
  {
    tag: 'STEAM · DEALS',
    title: 'Скидки на Elden Ring и Cyberpunk',
    query: 'Скидки на Elden Ring и Cyberpunk',
    game: 'auto',
    mode: 'deals',
    icon: ICONS.modeDeals,
  },
  {
    tag: 'TARKOV · GUIDE',
    title: 'Tarkov · карта Таможни и ключи',
    query: 'Tarkov карта Таможни и ключи',
    game: 'tarkov',
    mode: 'guide',
    icon: ICONS.modeGuide,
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
.gs-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }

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
  max-width: 780px;
  margin: 0 auto;
  padding: clamp(22px, 4.4vh, 46px) 18px 40px;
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
  width: 34px;
  height: 34px;
  border-radius: 7px;
  object-fit: cover;
  background: #09090c;
  border: 1px solid var(--line);
  flex: 0 0 auto;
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
  gap: 6px;
  margin-top: 12px;
  overflow-x: auto;
  padding: 2px 0;
  scrollbar-width: none;
}
.gs-games::-webkit-scrollbar { display: none; }
.gs-game-pill {
  flex: 0 0 auto;
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.gs-game-pill:hover {
  border-color: var(--line-hi);
  color: var(--ink);
  background: var(--surface-2);
}
.gs-game-pill.active {
  background: var(--ink);
  color: #09090c;
  border-color: transparent;
  font-weight: 800;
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
  padding: 22px clamp(14px, 2.6vw, 28px) 152px;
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
  flex: 0 0 212px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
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
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink-2);
  white-space: nowrap;
}
.gs-kind-pill.steam { color: var(--cyan); border-color: var(--cyan-line); background: var(--cyan-soft); }
.gs-kind-pill.dota { color: var(--gold); border-color: var(--gold-line); background: var(--gold-soft); }
.gs-kind-pill.deals { color: var(--emerald); border-color: var(--emerald-line); background: var(--emerald-soft); }
.gs-src-title {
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
.gs-src-domain {
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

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
  background: linear-gradient(180deg, rgba(9, 9, 12, 0) 0%, rgba(9, 9, 12, 0.92) 34%, #09090c 100%);
  padding-top: 22px;
}
body.is-thread .gs-dock { display: block; }
.gs-dock-grid {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 clamp(14px, 2.6vw, 28px) 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 28px;
}
.gs-dock-col {
  pointer-events: auto;
  position: relative;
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
}
@media (max-width: 520px) {
  .gs-starters { grid-template-columns: minmax(0, 1fr); }
  .gs-engine-pill { display: none; }
  .gs-new-btn span { display: none; }
  .gs-new-btn { padding: 0 8px; }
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
    globe: '<svg class="gs-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/></svg>'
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

  function formatInt(n) {
    var num = Math.round(Number(n) || 0);
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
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
        if (t.thumb) t.thumb.src = img.dataUrl;
        if (t.sub) t.sub.textContent = 'Gemini Vision · ' + formatBytes(img.sizeBytes);
        if (t.btn) t.btn.classList.add('has-img');
      } else {
        t.chip.classList.remove('on');
        if (t.thumb) t.thumb.removeAttribute('src');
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

  /* ── Markdown & Citations Renderer ── */
  function kindBadgeClass(kind) {
    var k = String(kind || '').toLowerCase();
    if (k.indexOf('steam') >= 0) return 'steam';
    if (k.indexOf('dota') >= 0 || k.indexOf('opendota') >= 0) return 'dota';
    if (k.indexOf('deal') >= 0 || k.indexOf('cheap') >= 0) return 'deals';
    return '';
  }

  function kindLabel(kind) {
    var k = String(kind || '').toLowerCase();
    if (k === 'steam_news' || k === 'steam-news') return 'Steam News';
    if (k === 'steam' || k === 'steam_store') return 'Steam';
    if (k === 'opendota') return 'OpenDota';
    if (k === 'wiki') return 'Wiki';
    if (k === 'deals' || k === 'cheapshark') return 'Deals';
    if (k === 'reddit') return 'Reddit';
    if (k === 'web') return 'Web';
    return kind ? String(kind) : 'Source';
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
        var tip = src
          ? ('[' + n + '] ' + src.title + (src.domain ? ' (' + src.domain + ')' : ''))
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

  function renderTurnHtml(turn, idx) {
    var qTag = idx === 0 ? 'h1' : 'h2';
    var res = turn.result;
    var gameLabel = res && res.detectedGameLabel
      ? res.detectedGameLabel
      : (turn.game && turn.game !== 'auto' ? (GAME_LABELS[turn.game] || turn.game) : '');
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
          (gameLabel ? '<span class="gs-pill game">' + escHtml(gameLabel) + '</span>' : '') +
          (modeLabel ? '<span class="gs-pill">' + escHtml(modeLabel) + '</span>' : '') +
          ((res && res.usedVision) || turn.imagePreviewUrl ? '<span class="gs-pill vision">Gemini Vision</span>' : '') +
          (telLabel ? '<span class="gs-pill tel">' + escHtml(telLabel) + '</span>' : '') +
        '</div>' +
        (turn.imagePreviewUrl
          ? '<div class="gs-turn-shot"><img src="' + escHtml(safeImgSrc(turn.imagePreviewUrl)) + '" alt="Скриншот запроса"><span>Прикреплённый скриншот</span></div>'
          : '') +
      '</div>';

    if (turn.status === 'loading') {
      var modelName = state.status.activeModelLabel || 'Gemini Helium';
      var steps = turn.imagePreviewUrl
        ? [
            'Анализирую скриншот (' + modelName + ' Vision)...',
            'Собираю Steam, OpenDota и Wiki...',
            'Формирую разбор и рекомендации...'
          ]
        : [
            'Собираю Steam, OpenDota и Wiki...',
            'Проверяю патчи, цены и источники...',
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
        cards.push(
          '<a class="gs-src-card" data-src-card="' + escHtml(turn.id) + '-' + Number(s.index) + '" href="' + escHtml(safeHref(s.url)) + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="gs-src-top">' +
              '<span class="gs-src-idx">' + Number(s.index) + '</span>' +
              '<span class="gs-kind-pill' + (kCls ? ' ' + kCls : '') + '">' + escHtml(kindLabel(s.kind)) + '</span>' +
            '</div>' +
            '<div class="gs-src-title">' + escHtml(s.title || s.domain || 'Источник') + '</div>' +
            '<div class="gs-src-domain">' + escHtml(s.domain || '') + '</div>' +
          '</a>'
        );
      }
      sourcesHtml =
        '<div class="gs-sec-lbl">' + SVG.globe + '<span>Источники (' + sources.length + ')</span></div>' +
        '<div class="gs-sources-strip">' + cards.join('') + '</div>';
    }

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
    var imgSrc = safeImgSrc(card.headerImage);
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
        (imgSrc ? '<div class="gs-steam-img-wrap"><img class="gs-steam-img" src="' + escHtml(imgSrc) + '" alt="' + escHtml(card.title || '') + '" loading="lazy" onerror="this.parentElement.style.display=\'none\'"></div>' : '') +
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
    var iconSrc = safeImgSrc(meta.heroIconUrl);
    var roles = Array.isArray(meta.roles) ? meta.roles : [];
    var rolesHtml = '';
    if (roles.length) {
      var rChips = [];
      for (var i = 0; i < roles.length; i++) {
        rChips.push('<span class="gs-role-chip">' + escHtml(roles[i]) + '</span>');
      }
      rolesHtml = '<div class="gs-roles">' + rChips.join('') + '</div>';
    }

    function normWr(v) {
      if (typeof v !== 'number' || !isFinite(v)) return null;
      return (v > 0 && v <= 1) ? (v * 100) : v;
    }
    var proWr = normWr(meta.proWinRate);
    var pubWr = normWr(meta.pubWinRate);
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
            (iconSrc ? '<img class="gs-dota-ico" src="' + escHtml(iconSrc) + '" alt="' + escHtml(meta.heroName || '') + '" loading="lazy" onerror="this.style.display=\'none\'">' : '') +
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
      var thumb = safeImgSrc(d.thumb);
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
            (thumb ? '<img class="gs-deal-thumb" src="' + escHtml(thumb) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">' : '') +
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
      items.push(
        '<a class="gs-rail-src-item" data-rail-src="' + escHtml(turn.id) + '-' + Number(s.index) + '" href="' + escHtml(safeHref(s.url)) + '" target="_blank" rel="noopener noreferrer">' +
          '<div class="gs-rail-src-top">' +
            '<span class="gs-src-idx">' + Number(s.index) + '</span>' +
            '<span class="gs-kind-pill' + (kCls ? ' ' + kCls : '') + '">' + escHtml(kindLabel(s.kind)) + '</span>' +
            '<span class="gs-rail-src-dom">' + escHtml(s.domain || '') + '</span>' +
          '</div>' +
          '<div class="gs-rail-src-title">' + escHtml(s.title || s.url || 'Источник') + '</div>' +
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
    if (res.dotaMeta) parts.push(renderDotaHud(res.dotaMeta));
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
            'Собираю Steam, OpenDota и Wiki...',
            'Формирую разбор и рекомендации...'
          ]
        : [
            'Собираю Steam, OpenDota и Wiki...',
            'Проверяю патчи, цены и источники...',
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
      `<button type="button" class="gs-game-pill${g.id === initialGame ? ' active' : ''}" data-gs-game="${g.id}">${escape(g.label)}</button>`,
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
      <a class="gs-nav-link" href="/games/karaoke" title="Караоке">${ICONS.mic}<span>Караоке</span></a>
      <a class="gs-nav-link" href="/studio" title="Студия">${ICONS.sliders}<span>Студия</span></a>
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
    <p>Билды, патчи, live-онлайн Steam, OpenDota, скидки и разбор скринов (<kbd>Ctrl+V</kbd>)</p>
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
        <img class="gs-img-thumb" id="gsLandingImgThumb" alt="Превью скриншота">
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
          <img class="gs-img-thumb" id="gsDockImgThumb" alt="Превью скриншота">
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
