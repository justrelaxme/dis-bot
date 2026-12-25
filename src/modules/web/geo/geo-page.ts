import { escape } from '../render.js';

export interface GeoDuelPageOptions {
  publicBaseUrl?: string | null | undefined;
  initialRoom?: string | null | undefined;
}

const FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const GEO_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#09090c"/><rect x="2" y="2" width="28" height="28" rx="6.5" fill="none" stroke="#ffdb4d" stroke-opacity="0.38" stroke-width="1.5"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#ffdb4d" stroke-width="1.7"/><ellipse cx="16" cy="16" rx="4.2" ry="8.5" fill="none" stroke="#ffdb4d" stroke-opacity="0.7" stroke-width="1.3"/><line x1="7.5" y1="16" x2="24.5" y2="16" stroke="#ffdb4d" stroke-opacity="0.7" stroke-width="1.3"/><circle cx="16" cy="16" r="2" fill="#38bdf8"/></svg>',
)}`;

function svgIcon(paths: string, size = 15, cls = 'gd-ico'): string {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  globe: svgIcon(
    '<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a13.5 13.5 0 0 1 0 18 13.5 13.5 0 0 1 0-18"/>',
    16,
  ),
  compass: svgIcon(
    '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    16,
  ),
  pin: svgIcon(
    '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    15,
  ),
  play: svgIcon('<polygon points="6 4 20 12 6 20 6 4"/>', 14),
  users: svgIcon(
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    14,
  ),
  user: svgIcon(
    '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    14,
  ),
  clock: svgIcon('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', 14),
  plus: svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 14),
  minus: svgIcon('<line x1="5" y1="12" x2="19" y2="12"/>', 14),
  reset: svgIcon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/>', 14),
  lock: svgIcon(
    '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    13,
  ),
  expand: svgIcon(
    '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    13,
  ),
  layers: svgIcon(
    '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    13,
  ),
  copy: svgIcon(
    '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    14,
  ),
  check: svgIcon('<polyline points="20 6 9 17 4 12"/>', 14),
  send: svgIcon('<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>', 14),
  trophy: svgIcon(
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    16,
  ),
  shield: svgIcon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>', 14),
  arrowRight: svgIcon('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', 14),
  image: svgIcon(
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><polyline points="21 15 16 10 5 20"/>',
    14,
  ),
  close: svgIcon('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 14),
  gamepad: svgIcon(
    '<line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
    13,
  ),
  mic: svgIcon(
    '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    13,
  ),
  search: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 13),
  bracket: svgIcon(
    '<path d="M4 6h5v5H4"/><path d="M4 13h5v5H4"/><path d="M9 8.5h4v7H9"/><path d="M13 12h7"/>',
    13,
  ),
  book: svgIcon(
    '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    13,
  ),
  spark: svgIcon(
    '<path d="M12 3l1.7 4.6L18.3 9.3l-4.6 1.7L12 15.6l-1.7-4.6L5.7 9.3l4.6-1.7L12 3Z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>',
    13,
  ),
};

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

const GEO_STYLE = `
:root {
  --bg: #09090c;
  --surface: #111116;
  --surface-2: #17171f;
  --surface-3: #20202b;
  --line: rgba(255, 255, 255, 0.09);
  --line-hi: rgba(255, 255, 255, 0.16);
  --ink: #f4f5f8;
  --ink-2: #b4b6c4;
  --muted: #7c7e90;
  --gold: #ffdb4d;
  --gold-hi: #ffe67a;
  --gold-soft: rgba(255, 219, 77, 0.12);
  --gold-line: rgba(255, 219, 77, 0.36);
  --cyan: #38bdf8;
  --cyan-soft: rgba(56, 189, 248, 0.12);
  --cyan-line: rgba(56, 189, 248, 0.34);
  --emerald: #34d399;
  --emerald-soft: rgba(52, 211, 153, 0.13);
  --emerald-line: rgba(52, 211, 153, 0.34);
  --danger: #fb7185;
  --danger-soft: rgba(251, 113, 133, 0.13);
  --danger-line: rgba(251, 113, 133, 0.36);
  --display: 'Manrope', 'Inter', system-ui, -apple-system, sans-serif;
  --body: 'Inter', 'Manrope', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--body);
  font-size: 14px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
  user-select: none;
}
a { color: inherit; text-decoration: none; }
button, input, select { font: inherit; color: inherit; }
input { user-select: text; }
.gd-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }
#gigaAiWidgetRoot { display: none !important; }
[hidden] { display: none !important; }

/* ── Unified 52px Topbar ── */
.gd-top {
  position: relative;
  z-index: 60;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 clamp(12px, 2.2vw, 24px);
  background: rgba(9, 9, 12, 0.92);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}
.gd-top-l {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.gd-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 4px 8px 4px 2px;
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
.gd-brand-mark {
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
.gd-brand:hover .gd-brand-mark {
  border-color: var(--gold);
  background: rgba(255, 219, 77, 0.19);
}
.gd-brand-tag {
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
.gd-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}
.gd-nav::-webkit-scrollbar { display: none; }
.gd-nav-link {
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
.gd-nav-link:hover {
  color: var(--ink);
  background: var(--surface-2);
  border-color: var(--line);
}

/* ── Main Viewport Stage ── */
.gd-stage {
  position: relative;
  width: 100%;
  height: calc(100vh - 52px);
  overflow: hidden;
  background: #07070a;
}

/* ── Atmospheric Dark World Map Backdrop (Pre-Game / Lobby / Finish) ── */
.gd-ambient-bg {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}
.gd-ambient-canvas {
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0.56;
  filter: saturate(0.7) contrast(1.06);
}
.gd-ambient-vignette {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(64% 62% at 50% 48%, rgba(9, 9, 12, 0.25) 0%, rgba(9, 9, 12, 0.86) 82%, rgba(7, 7, 10, 0.96) 100%),
    linear-gradient(180deg, rgba(9, 9, 12, 0.52) 0%, rgba(9, 9, 12, 0.18) 40%, rgba(9, 9, 12, 0.68) 100%);
}
.gd-ambient-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.025) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
  background-size: 72px 72px;
}

/* ── Overlay Container ── */
.gd-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

/* ── Compact Pre-Game Obsidian Card ── */
.gd-card {
  width: 100%;
  max-width: 556px;
  background: rgba(17, 17, 22, 0.92);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--line-hi);
  border-radius: 16px;
  padding: 20px 22px 18px;
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 219, 77, 0.05) inset;
}
.gd-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.gd-card-title-wrap {
  display: flex;
  align-items: center;
  gap: 11px;
}
.gd-card-emblem {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
}
.gd-card-title {
  margin: 0;
  font-family: var(--display);
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
.gd-card-sub {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--ink-2);
}
.gd-live-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--emerald-soft);
  border: 1px solid var(--emerald-line);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--emerald);
  white-space: nowrap;
}
.gd-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--emerald);
  box-shadow: 0 0 8px var(--emerald);
}

.gd-invite-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: var(--cyan-soft);
  border: 1px solid var(--cyan-line);
  font-size: 12.5px;
  color: var(--ink);
}
.gd-invite-banner strong {
  font-family: var(--mono);
  color: var(--cyan);
}

.gd-field {
  margin-bottom: 12px;
}
.gd-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}
.gd-input {
  width: 100%;
  height: 38px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: rgba(9, 9, 12, 0.72);
  color: var(--ink);
  font-size: 13.5px;
  font-weight: 600;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.gd-input:focus {
  border-color: var(--gold);
  box-shadow: 0 0 0 3px rgba(255, 219, 77, 0.12);
}
.gd-input::placeholder { color: var(--muted); font-weight: 500; }

.gd-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.gd-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 32px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.14s;
}
.gd-pill:hover {
  color: var(--ink);
  border-color: rgba(255, 255, 255, 0.28);
  background: var(--surface-3);
}
.gd-pill.is-active {
  background: var(--gold-soft);
  border-color: var(--gold);
  color: var(--gold);
}

.gd-row-split {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: end;
  margin-bottom: 14px;
}
.gd-mode-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.gd-mode-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 11px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  text-align: left;
  transition: all 0.14s;
}
.gd-mode-btn:hover {
  color: var(--ink);
  border-color: rgba(255, 255, 255, 0.28);
}
.gd-mode-btn.is-active {
  background: var(--gold-soft);
  border-color: var(--gold);
  color: var(--gold);
}
.gd-mode-sub {
  display: block;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 600;
  color: var(--muted);
  margin-top: 1px;
}
.gd-mode-btn.is-active .gd-mode-sub {
  color: rgba(255, 219, 77, 0.8);
}

.gd-timer-pills {
  display: flex;
  gap: 4px;
}
.gd-timer-btn {
  height: 40px;
  min-width: 46px;
  padding: 0 8px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.14s;
}
.gd-timer-btn:hover { color: var(--ink); border-color: rgba(255, 255, 255, 0.28); }
.gd-timer-btn.is-active {
  background: var(--cyan-soft);
  border-color: var(--cyan);
  color: var(--cyan);
}

.gd-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 42px;
  padding: 0 18px;
  border-radius: 10px;
  border: 0;
  background: var(--gold);
  color: #09090c;
  font-family: var(--display);
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: -0.01em;
  cursor: pointer;
  transition: transform 0.12s, background 0.14s, opacity 0.14s;
  white-space: nowrap;
}
.gd-btn-primary:hover:not(:disabled) {
  background: var(--gold-hi);
}
.gd-btn-primary:active:not(:disabled) { transform: scale(0.985); }
.gd-btn-primary:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.gd-btn-sec {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 38px;
  padding: 0 13px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.14s;
  white-space: nowrap;
}
.gd-btn-sec:hover:not(:disabled) {
  background: var(--surface-3);
  border-color: rgba(255, 255, 255, 0.28);
}
.gd-btn-sec:disabled { opacity: 0.45; cursor: not-allowed; }

.gd-cta-bar {
  display: flex;
  gap: 8px;
  align-items: center;
}
.gd-cta-bar .gd-btn-primary { width: 100%; }

.gd-divider {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 13px 0 11px;
  font-family: var(--mono);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}
.gd-divider::before, .gd-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--line);
}

.gd-join-row {
  display: flex;
  gap: 8px;
}
.gd-join-row .gd-input {
  font-family: var(--mono);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.gd-err-inline {
  margin-top: 9px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--danger-soft);
  border: 1px solid var(--danger-line);
  color: var(--danger);
  font-size: 12px;
  font-weight: 600;
}

/* ── Duel Lobby Card ── */
.gd-lobby-card {
  width: 100%;
  max-width: 580px;
  background: rgba(17, 17, 22, 0.94);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--line-hi);
  border-radius: 16px;
  padding: 20px 22px;
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72);
}
.gd-room-code-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 11px;
  background: rgba(9, 9, 12, 0.78);
  border: 1px solid var(--gold-line);
  margin-bottom: 14px;
}
.gd-code-mono {
  font-family: var(--mono);
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: var(--gold);
  line-height: 1;
}
.gd-code-meta {
  font-size: 11.5px;
  color: var(--ink-2);
  margin-top: 3px;
}
.gd-roster {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  max-height: 170px;
  overflow-y: auto;
  margin-bottom: 14px;
}
.gd-player-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.gd-player-chip-l {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.gd-p-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex: 0 0 auto;
}
.gd-p-name {
  font-weight: 700;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gd-tag-host {
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 5px;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
}
.gd-discord-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 9px 10px;
  border-radius: 10px;
  background: rgba(9, 9, 12, 0.56);
  border: 1px solid var(--line);
  margin-bottom: 14px;
}
.gd-select {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-size: 12.5px;
  outline: none;
}
.gd-select:focus { border-color: var(--cyan); }

/* ── Active Round Photo Stage (Edge-to-Edge) ── */
.gd-photo-stage {
  position: absolute;
  inset: 0;
  z-index: 5;
  background: #07070a;
  overflow: hidden;
  cursor: grab;
  touch-action: none;
}
.gd-photo-stage.is-panning { cursor: grabbing; }
.gd-photo-img {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
  height: 100%;
  object-fit: contain;
  transform-origin: center center;
  will-change: transform;
  opacity: 0;
  transition: opacity 0.25s ease;
  pointer-events: none;
  -webkit-user-drag: none;
}
.gd-photo-img.is-ready { opacity: 1; }
.gd-photo-loader {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: radial-gradient(circle at 50% 50%, #14141d 0%, #09090c 70%);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 12px;
  z-index: 6;
}
.gd-spin {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid var(--line-hi);
  border-top-color: var(--gold);
  animation: gdSpin 0.8s linear infinite;
}
@keyframes gdSpin { to { transform: rotate(360deg); } }

/* ── Floating Top Telemetry HUD ── */
.gd-hud-wrap {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 25;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  pointer-events: none;
  max-width: calc(100vw - 24px);
}
.gd-hud-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(17, 17, 22, 0.88);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--line-hi);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.55);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.gd-hud-seg {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink);
}
.gd-hud-sep {
  width: 1px;
  height: 14px;
  background: var(--line-hi);
}
.gd-hud-timer {
  color: var(--ink);
  min-width: 44px;
  text-align: center;
}
.gd-hud-timer.is-urgent {
  color: var(--danger);
  animation: gdPulseUrgent 0.8s ease-in-out infinite;
}
@keyframes gdPulseUrgent {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
}
.gd-hud-score { color: var(--gold); }
.gd-hud-mult {
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--danger-soft);
  border: 1px solid var(--danger-line);
  color: var(--danger);
  font-size: 10.5px;
}
.gd-hud-mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink-2);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.14s;
}
.gd-hud-mini-btn:hover { color: var(--ink); border-color: var(--gold-line); }

/* ── Duel HP Strip Beneath Telemetry Pill ── */
.gd-hp-strip {
  pointer-events: auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  max-width: min(760px, calc(100vw - 32px));
}
.gd-hp-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 9px;
  background: rgba(17, 17, 22, 0.86);
  backdrop-filter: blur(10px);
  border: 1px solid var(--line);
  min-width: 144px;
  font-variant-numeric: tabular-nums;
}
.gd-hp-card.is-me { border-color: var(--gold-line); }
.gd-hp-card.is-ko { opacity: 0.45; }
.gd-hp-col { flex: 1; min-width: 0; }
.gd-hp-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.1;
  margin-bottom: 4px;
}
.gd-hp-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 82px;
}
.gd-hp-val { font-family: var(--mono); font-size: 10.5px; color: var(--ink-2); }
.gd-hp-track {
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}
.gd-hp-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.35s ease;
}
.gd-hp-lock {
  color: var(--emerald);
  display: inline-flex;
  align-items: center;
}

/* ── Photo Zoom Controls (Bottom-Left) ── */
.gd-zoom-dock {
  position: absolute;
  left: 16px;
  bottom: 16px;
  z-index: 22;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px;
  border-radius: 11px;
  background: rgba(17, 17, 22, 0.86);
  backdrop-filter: blur(12px);
  border: 1px solid var(--line-hi);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5);
}
.gd-z-btn {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.14s, border-color 0.14s;
}
.gd-z-btn:hover { background: var(--surface-3); border-color: var(--line-hi); }
.gd-z-readout {
  padding: 0 7px;
  font-family: var(--mono);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
  min-width: 40px;
  text-align: center;
}

/* ── Floating Expandable Slippy Tile Mini-Map (Bottom-Right) ── */
.gd-minimap-shell {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 30;
  width: 340px;
  height: 274px;
  display: flex;
  flex-direction: column;
  border-radius: 13px;
  overflow: hidden;
  background: rgba(17, 17, 22, 0.94);
  border: 1px solid var(--line-hi);
  box-shadow: 0 18px 54px rgba(0, 0, 0, 0.68);
  transition: width 220ms cubic-bezier(0.22, 1, 0.36, 1), height 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms;
}
.gd-minimap-shell:hover,
.gd-minimap-shell.is-locked {
  width: min(560px, calc(100vw - 32px));
  height: min(434px, calc(100vh - 130px));
  border-color: rgba(255, 219, 77, 0.42);
}
.gd-map-viewport {
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
  background: #0e1118;
  cursor: crosshair;
  touch-action: none;
}
.gd-map-viewport.is-dragging { cursor: grabbing; }
.gd-map-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.gd-map-tools {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 4;
  display: flex;
  gap: 5px;
}
.gd-map-tools-l {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gd-map-icon-btn {
  height: 28px;
  min-width: 28px;
  padding: 0 7px;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(17, 17, 22, 0.88);
  backdrop-filter: blur(8px);
  color: var(--ink);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.14s;
}
.gd-map-icon-btn:hover { background: var(--surface-3); border-color: var(--gold-line); }
.gd-map-icon-btn.is-active {
  background: var(--gold-soft);
  border-color: var(--gold);
  color: var(--gold);
}
.gd-map-action-bar {
  height: 44px;
  flex: 0 0 44px;
  display: flex;
  align-items: center;
  padding: 5px 7px;
  background: rgba(14, 14, 19, 0.98);
  border-top: 1px solid var(--line);
}
.gd-guess-btn {
  width: 100%;
  height: 34px;
  border-radius: 8px;
  font-size: 13px;
}
.gd-kbd {
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(9, 9, 12, 0.22);
  border: 1px solid rgba(9, 9, 12, 0.28);
}

/* ── Round Reveal Overlay ── */
.gd-reveal-layer {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  background: #09090c;
}
.gd-reveal-map-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
  background: #0d1017;
  cursor: grab;
  touch-action: none;
}
.gd-reveal-map-wrap.is-dragging { cursor: grabbing; }
.gd-reveal-peek {
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 6;
  width: 168px;
  aspect-ratio: 16 / 10;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--line-hi);
  background: #111116;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  cursor: pointer;
  transition: width 0.2s ease, border-color 0.16s;
}
.gd-reveal-peek:hover { border-color: var(--gold); }
.gd-reveal-peek.is-big { width: min(460px, calc(100vw - 28px)); }
.gd-reveal-peek img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.gd-reveal-peek-tag {
  position: absolute;
  bottom: 6px;
  left: 6px;
  padding: 2px 6px;
  border-radius: 5px;
  background: rgba(9, 9, 12, 0.8);
  font-family: var(--mono);
  font-size: 9.5px;
  color: var(--ink-2);
}

.gd-reveal-bar {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: minmax(210px, 1fr) minmax(280px, 1.4fr) auto;
  align-items: center;
  gap: 16px;
  padding: 13px clamp(14px, 2.4vw, 26px);
  background: rgba(17, 17, 22, 0.97);
  border-top: 1px solid var(--line-hi);
}
.gd-rev-loc-city {
  font-family: var(--display);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1.15;
}
.gd-rev-loc-attr {
  margin-top: 3px;
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 340px;
}
.gd-rev-metrics {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.gd-rev-nums {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-variant-numeric: tabular-nums;
}
.gd-rev-pts {
  font-family: var(--mono);
  font-size: 19px;
  font-weight: 800;
  color: var(--gold);
}
.gd-rev-pts span {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}
.gd-rev-dist {
  font-family: var(--mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--cyan);
}
.gd-rev-bar-track {
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}
.gd-rev-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--cyan) 0%, var(--gold) 100%);
  transition: width 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.gd-rev-duel-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}
.gd-rev-p-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  font-family: var(--mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.gd-dmg-neg { color: var(--danger); font-weight: 700; }
.gd-dmg-zero { color: var(--emerald); font-weight: 700; }

/* ── Final Results Screen ── */
.gd-finish-card {
  width: 100%;
  max-width: 760px;
  max-height: calc(100vh - 84px);
  display: flex;
  flex-direction: column;
  background: rgba(17, 17, 22, 0.95);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--line-hi);
  border-radius: 16px;
  padding: 20px 22px;
  box-shadow: 0 28px 72px rgba(0, 0, 0, 0.76);
  overflow: hidden;
}
.gd-finish-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 14px;
}
.gd-finish-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.gd-finish-trophy {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
}
.gd-finish-h2 {
  margin: 0;
  font-family: var(--display);
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.gd-finish-sub {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--ink-2);
}
.gd-finish-kpis {
  display: flex;
  gap: 10px;
  font-variant-numeric: tabular-nums;
}
.gd-kpi {
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  text-align: right;
}
.gd-kpi-lbl {
  font-family: var(--mono);
  font-size: 9.5px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}
.gd-kpi-val {
  font-family: var(--mono);
  font-size: 17px;
  font-weight: 800;
  color: var(--gold);
  margin-top: 2px;
}
.gd-kpi-val.is-cyan { color: var(--cyan); }

.gd-standings {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 12px;
}
.gd-stand-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--line);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}
.gd-stand-item.is-first {
  background: var(--gold-soft);
  border-color: var(--gold-line);
}

.gd-table-wrap {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: rgba(9, 9, 12, 0.55);
  margin-bottom: 14px;
}
.gd-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
}
.gd-table th {
  position: sticky;
  top: 0;
  background: var(--surface-2);
  padding: 8px 11px;
  text-align: left;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  border-bottom: 1px solid var(--line);
}
.gd-table td {
  padding: 8px 11px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.045);
}
.gd-table tr:last-child td { border-bottom: 0; }
.gd-td-mono { font-family: var(--mono); font-weight: 700; }
.gd-td-gold { color: var(--gold); }
.gd-td-cyan { color: var(--cyan); }

.gd-finish-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.gd-finish-actions {
  display: flex;
  gap: 8px;
}
.gd-finish-discord {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 260px;
  max-width: 390px;
}

/* ── Toast & Discord Popover ── */
.gd-toast {
  position: fixed;
  top: 64px;
  right: 16px;
  z-index: 90;
  padding: 9px 13px;
  border-radius: 10px;
  background: rgba(17, 17, 22, 0.96);
  border: 1px solid var(--line-hi);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 600;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  transition: opacity 0.2s;
}
.gd-toast.is-ok { border-color: var(--emerald-line); color: var(--emerald); }
.gd-toast.is-err { border-color: var(--danger-line); color: var(--danger); }

.gd-popover {
  position: absolute;
  top: 54px;
  right: 16px;
  z-index: 45;
  width: 310px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(17, 17, 22, 0.96);
  backdrop-filter: blur(14px);
  border: 1px solid var(--line-hi);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.72);
}
.gd-popover-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 9px;
  font-family: var(--display);
  font-size: 13px;
  font-weight: 800;
}

@media (max-width: 900px) {
  .gd-reveal-bar {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .gd-minimap-shell {
    width: 260px;
    height: 210px;
  }
  .gd-row-split {
    grid-template-columns: 1fr;
  }
}
`;

const GEO_CLIENT_SCRIPT = `
(function () {
  var BOOT = window.__GIGA_GEO_BOOT__ || { publicBaseUrl: '', initialRoom: '' };
  var TILE_SIZE = 256;
  var TILE_CACHE = {};
  var TILE_CACHE_KEYS = [];
  var TILE_CACHE_MAX = 220;
  var SUBDOMAINS = ['a', 'b', 'c', 'd'];

  var state = {
    roomCode: '',
    playerId: '',
    playerName: '',
    mode: 'solo',
    region: 'world',
    roundSec: 60,
    room: null,
    sse: null,
    selectedPin: null,
    mapStyle: 'voyager',
    minimapLocked: false,
    photoZoom: 1,
    photoPanX: 0,
    photoPanY: 0,
    photoDragging: false,
    photoDragStartX: 0,
    photoDragStartY: 0,
    photoDragBaseX: 0,
    photoDragBaseY: 0,
    loadedPhotoUrl: '',
    channels: [],
    defaultChannelId: '',
    discordConnected: false,
    timerRaf: null,
    toastTimer: null,
    busy: false
  };

  function el(id) {
    return document.getElementById(id);
  }

  function showToast(msg, tone) {
    var box = el('gdToast');
    if (!box) return;
    box.textContent = msg;
    box.className = 'gd-toast' + (tone === 'ok' ? ' is-ok' : tone === 'err' ? ' is-err' : '');
    box.hidden = false;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      box.hidden = true;
    }, 3200);
  }

  function setSetupError(msg) {
    var box = el('gdSetupErr');
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = '';
    } else {
      box.textContent = msg;
      box.hidden = false;
    }
  }

  function formatNumber(n) {
    var s = String(Math.round(n || 0));
    return s.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ' ');
  }

  function formatDist(km) {
    if (km === null || km === undefined || km < 0 || !isFinite(km)) return 'нет метки';
    if (km < 1) return String(Math.round(km * 1000)) + ' м';
    if (km < 20) return km.toFixed(1).replace('.', ',') + ' км';
    return formatNumber(Math.round(km)) + ' км';
  }

  function formatClock(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + String(m) + ':' + (r < 10 ? '0' : '') + String(r);
  }

  function getInitials(name) {
    var t = String(name || '?').trim();
    if (!t) return '?';
    var parts = t.split(/\\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return t.slice(0, 2).toUpperCase();
  }

  function buildRoomShareUrl(code) {
    var base = BOOT.publicBaseUrl ? BOOT.publicBaseUrl.replace(/\\/+$/, '') : (window.location.origin || '');
    return base + '/games/geo?room=' + encodeURIComponent(code);
  }

  function apiJson(method, url, body) {
    var opts = {
      method: method,
      headers: { 'accept': 'application/json' }
    };
    if (body !== undefined) {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          throw new Error(data.error || ('Ошибка сервера (' + res.status + ')'));
        }
        return data;
      });
    });
  }

  // ── Web Mercator & Custom 60 FPS Slippy Tile Map Engine ──

  function clampLat(lat) {
    return Math.max(-85.0511, Math.min(85.0511, lat));
  }

  function wrapLng(lng) {
    var x = ((lng + 180) % 360 + 360) % 360 - 180;
    return x;
  }

  function lngToMercX(lng) {
    return (lng + 180) / 360;
  }

  function latToMercY(lat) {
    var clamped = clampLat(lat);
    var sin = Math.sin(clamped * Math.PI / 180);
    var y = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
    return Math.max(0, Math.min(1, y));
  }

  function mercXToLng(x) {
    return wrapLng(x * 360 - 180);
  }

  function mercYToLat(y) {
    var clamped = Math.max(0, Math.min(1, y));
    var n = Math.PI - 2 * Math.PI * clamped;
    return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  }

  function getTileUrl(_style, z, x, y) {
    return 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';
  }

  function requestTile(_style, z, x, y, onLoadCb) {
    var key = 'osm/' + z + '/' + x + '/' + y;
    var entry = TILE_CACHE[key];
    if (entry) {
      entry.usedAt = Date.now();
      return entry;
    }
    if (TILE_CACHE_KEYS.length >= TILE_CACHE_MAX) {
      var oldestKey = TILE_CACHE_KEYS.shift();
      if (oldestKey) delete TILE_CACHE[oldestKey];
    }
    var img = new Image();
    img.crossOrigin = 'anonymous';
    entry = { img: img, loaded: false, failed: false, usedAt: Date.now() };
    TILE_CACHE[key] = entry;
    TILE_CACHE_KEYS.push(key);
    img.onload = function () {
      entry.loaded = true;
      if (onLoadCb) onLoadCb();
    };
    img.onerror = function () {
      entry.failed = true;
    };
    img.src = getTileUrl(_style, z, x, y);
    return entry;
  }

  function SlippyMap(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.interactive = opts.interactive !== false;
    this.allowPinClick = Boolean(opts.allowPinClick);
    this.onPinClick = opts.onPinClick || null;
    this.style = opts.style || 'voyager';
    this.lat = opts.lat !== undefined ? opts.lat : 30;
    this.lng = opts.lng !== undefined ? opts.lng : 22;
    this.zoom = opts.zoom !== undefined ? opts.zoom : 2.1;
    this.minZoom = opts.minZoom || 1.3;
    this.maxZoom = opts.maxZoom || 15.5;
    this.pin = null;
    this.markers = [];
    this.curves = [];
    this.animateCurves = Boolean(opts.animateCurves);
    this.dashOffset = 0;
    this.pulsePhase = 0;
    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.dirty = true;
    this.rafId = 0;
    this.destroyed = false;

    this.dragging = false;
    this.downX = 0;
    this.downY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.movedPx = 0;
    this.activePointerId = null;

    this._bindEvents();
    this.syncSize();
    this.invalidate();
  }

  SlippyMap.prototype.syncSize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w !== this.w || h !== this.h || dpr !== this.dpr) {
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.dirty = true;
    }
  };

  SlippyMap.prototype.invalidate = function () {
    this.dirty = true;
    if (!this.rafId && !this.destroyed) {
      var self = this;
      this.rafId = requestAnimationFrame(function () {
        self.rafId = 0;
        self._frame();
      });
    }
  };

  SlippyMap.prototype.pumpResize = function (durationMs) {
    var self = this;
    var endAt = Date.now() + (durationMs || 280);
    function step() {
      if (self.destroyed) return;
      self.syncSize();
      self.draw();
      if (Date.now() < endAt) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  };

  SlippyMap.prototype.setStyle = function (style) {
    this.style = style === 'dark' ? 'dark' : 'voyager';
    this.invalidate();
  };

  SlippyMap.prototype.setView = function (lat, lng, zoom) {
    this.lat = clampLat(lat);
    this.lng = wrapLng(lng);
    if (zoom !== undefined) {
      this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, zoom));
    }
    this.invalidate();
  };

  SlippyMap.prototype.zoomBy = function (delta, anchorX, anchorY) {
    var oldZoom = this.zoom;
    var nextZoom = Math.max(this.minZoom, Math.min(this.maxZoom, oldZoom + delta));
    if (Math.abs(nextZoom - oldZoom) < 0.0001) return;

    if (anchorX !== undefined && anchorY !== undefined) {
      var anchorGeo = this.screenToLatLng(anchorX, anchorY);
      this.zoom = nextZoom;
      var ws = TILE_SIZE * Math.pow(2, this.zoom);
      var ax = lngToMercX(anchorGeo.lng) * ws;
      var ay = latToMercY(anchorGeo.lat) * ws;
      var newCenterWorldX = ax - (anchorX - this.w / 2);
      var newCenterWorldY = ay - (anchorY - this.h / 2);
      this.lng = mercXToLng(newCenterWorldX / ws);
      this.lat = mercYToLat(newCenterWorldY / ws);
    } else {
      this.zoom = nextZoom;
    }
    this.invalidate();
  };

  SlippyMap.prototype.latLngToScreen = function (lat, lng) {
    var ws = TILE_SIZE * Math.pow(2, this.zoom);
    var cx = lngToMercX(this.lng) * ws;
    var cy = latToMercY(this.lat) * ws;
    var px = lngToMercX(lng) * ws;
    var py = latToMercY(lat) * ws;
    var dx = px - cx;
    if (dx > ws / 2) dx -= ws;
    if (dx < -ws / 2) dx += ws;
    return {
      x: this.w / 2 + dx,
      y: this.h / 2 + (py - cy)
    };
  };

  SlippyMap.prototype.screenToLatLng = function (sx, sy) {
    var ws = TILE_SIZE * Math.pow(2, this.zoom);
    var cx = lngToMercX(this.lng) * ws;
    var cy = latToMercY(this.lat) * ws;
    var wx = cx + (sx - this.w / 2);
    var wy = cy + (sy - this.h / 2);
    return {
      lat: mercYToLat(wy / ws),
      lng: mercXToLng(wx / ws)
    };
  };

  SlippyMap.prototype.fitBounds = function (points) {
    this.syncSize();
    if (!points || points.length === 0) {
      this.setView(25, 18, 2.0);
      return;
    }
    if (points.length === 1) {
      this.setView(points[0].lat, points[0].lng, 11);
      return;
    }
    var minLat = 90;
    var maxLat = -90;
    var minLng1 = 180;
    var maxLng1 = -180;
    var minLng2 = 360;
    var maxLng2 = 0;

    for (var i = 0; i < points.length; i++) {
      var p = points[i];
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      var l1 = wrapLng(p.lng);
      var l2 = l1 < 0 ? l1 + 360 : l1;
      if (l1 < minLng1) minLng1 = l1;
      if (l1 > maxLng1) maxLng1 = l1;
      if (l2 < minLng2) minLng2 = l2;
      if (l2 > maxLng2) maxLng2 = l2;
    }

    var span1 = maxLng1 - minLng1;
    var span2 = maxLng2 - minLng2;
    var centerLng = span2 < span1 ? wrapLng((minLng2 + maxLng2) / 2) : wrapLng((minLng1 + maxLng1) / 2);
    var lngSpan = Math.min(span1, span2);

    var y1 = latToMercY(maxLat);
    var y2 = latToMercY(minLat);
    var centerLat = mercYToLat((y1 + y2) / 2);
    var latFrac = Math.max(0.0004, Math.abs(y2 - y1));
    var lngFrac = Math.max(0.0004, lngSpan / 360);

    var padW = Math.max(120, this.w * 0.72);
    var padH = Math.max(100, this.h * 0.68);
    var zoomX = Math.log(padW / (TILE_SIZE * lngFrac)) / Math.LN2;
    var zoomY = Math.log(padH / (TILE_SIZE * latFrac)) / Math.LN2;
    var bestZoom = Math.min(zoomX, zoomY);
    bestZoom = Math.max(1.7, Math.min(13.2, bestZoom));
    this.setView(centerLat, centerLng, bestZoom);
  };

  SlippyMap.prototype._bindEvents = function () {
    if (!this.interactive) return;
    var self = this;
    var host = this.canvas.parentElement || this.canvas;

    this.canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      self.dragging = true;
      self.activePointerId = e.pointerId;
      self.downX = e.clientX;
      self.downY = e.clientY;
      self.lastX = e.clientX;
      self.lastY = e.clientY;
      self.movedPx = 0;
      if (self.canvas.setPointerCapture) {
        try { self.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      host.classList.add('is-dragging');
    });

    this.canvas.addEventListener('pointermove', function (e) {
      if (!self.dragging || e.pointerId !== self.activePointerId) return;
      var dx = e.clientX - self.lastX;
      var dy = e.clientY - self.lastY;
      self.lastX = e.clientX;
      self.lastY = e.clientY;
      self.movedPx += Math.abs(dx) + Math.abs(dy);

      var ws = TILE_SIZE * Math.pow(2, self.zoom);
      var cx = lngToMercX(self.lng) * ws - dx;
      var cy = latToMercY(self.lat) * ws - dy;
      self.lng = mercXToLng(cx / ws);
      self.lat = mercYToLat(cy / ws);
      self.invalidate();
    });

    function endDrag(e) {
      if (!self.dragging || e.pointerId !== self.activePointerId) return;
      self.dragging = false;
      self.activePointerId = null;
      host.classList.remove('is-dragging');
      if (self.allowPinClick && self.movedPx < 6) {
        var rect = self.canvas.getBoundingClientRect();
        var sx = e.clientX - rect.left;
        var sy = e.clientY - rect.top;
        var geo = self.screenToLatLng(sx, sy);
        if (self.onPinClick) self.onPinClick(geo.lat, geo.lng);
      }
    }

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = self.canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var delta = e.deltaY < 0 ? 0.65 : -0.65;
      self.zoomBy(delta, mx, my);
    }, { passive: false });
  };

  SlippyMap.prototype._frame = function () {
    if (this.destroyed) return;
    this.syncSize();
    this.draw();
    if (this.animateCurves && (this.curves.length > 0 || this.markers.length > 0)) {
      this.dashOffset = (this.dashOffset + 0.55) % 260;
      this.pulsePhase = (this.pulsePhase + 0.04) % (Math.PI * 2);
      var self = this;
      this.rafId = requestAnimationFrame(function () {
        self.rafId = 0;
        self._frame();
      });
    }
  };

  SlippyMap.prototype._drawFallbackAncestor = function (ctx, z, x, y, drawX, drawY, drawSize) {
    for (var dz = 1; dz <= 3; dz++) {
      var pz = z - dz;
      if (pz < 0) break;
      var factor = Math.pow(2, dz);
      var px = Math.floor(x / factor);
      var py = Math.floor(y / factor);
      var key = 'osm/' + pz + '/' + px + '/' + py;
      var entry = TILE_CACHE[key];
      if (entry && entry.loaded) {
        var subW = TILE_SIZE / factor;
        var sx = (x - px * factor) * subW;
        var sy = (y - py * factor) * subW;
        ctx.drawImage(entry.img, sx, sy, subW, subW, drawX, drawY, drawSize + 0.6, drawSize + 0.6);
        return true;
      }
    }
    return false;
  };

  SlippyMap.prototype._drawGeodesic = function (ctx, c) {
    var toRad = Math.PI / 180;
    var lat1 = c.fromLat * toRad;
    var lon1 = c.fromLng * toRad;
    var lat2 = c.toLat * toRad;
    var lon2 = c.toLng * toRad;

    var x1 = Math.cos(lat1) * Math.cos(lon1);
    var y1 = Math.cos(lat1) * Math.sin(lon1);
    var z1 = Math.sin(lat1);
    var x2 = Math.cos(lat2) * Math.cos(lon2);
    var y2 = Math.cos(lat2) * Math.sin(lon2);
    var z2 = Math.sin(lat2);

    var dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
    var omega = Math.acos(dot);
    var steps = 40;
    var ws = TILE_SIZE * Math.pow(2, this.zoom);
    var pts = [];

    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var pxLat;
      var pxLng;
      if (omega < 0.0005) {
        pxLat = c.fromLat + (c.toLat - c.fromLat) * t;
        pxLng = c.fromLng + (c.toLng - c.fromLng) * t;
      } else {
        var sinO = Math.sin(omega);
        var a = Math.sin((1 - t) * omega) / sinO;
        var b = Math.sin(t * omega) / sinO;
        var ix = a * x1 + b * x2;
        var iy = a * y1 + b * y2;
        var iz = a * z1 + b * z2;
        pxLat = Math.atan2(iz, Math.sqrt(ix * ix + iy * iy)) / toRad;
        pxLng = Math.atan2(iy, ix) / toRad;
      }
      var scr = this.latLngToScreen(pxLat, pxLng);
      if (i > 0) {
        var prev = pts[i - 1];
        if (scr.x - prev.x > ws / 2) scr.x -= ws;
        if (scr.x - prev.x < -ws / 2) scr.x += ws;
      }
      pts.push(scr);
    }

    ctx.save();
    ctx.beginPath();
    for (var j = 0; j < pts.length; j++) {
      if (j === 0) ctx.moveTo(pts[j].x, pts[j].y);
      else ctx.lineTo(pts[j].x, pts[j].y);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = 'rgba(9, 9, 12, 0.72)';
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -this.dashOffset;
    ctx.stroke();

    ctx.lineWidth = 2.2;
    ctx.strokeStyle = c.color || '#38bdf8';
    ctx.stroke();
    ctx.restore();
  };

  SlippyMap.prototype._drawActivePin = function (ctx, lat, lng) {
    var pt = this.latLngToScreen(lat, lng);
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 219, 77, 0.16)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255, 219, 77, 0.55)';
    ctx.stroke();

    // Teardrop pin anchored cleanly at tip (pt.x, pt.y)
    ctx.translate(pt.x, pt.y);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-10, -10, -11, -24, 0, -24);
    ctx.bezierCurveTo(11, -24, 10, -10, 0, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffdb4d';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#09090c';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -14.5, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#09090c';
    ctx.fill();
    ctx.restore();
  };

  SlippyMap.prototype._drawStarBeacon = function (ctx, lat, lng, label) {
    var pt = this.latLngToScreen(lat, lng);
    var pulse = 1 + Math.sin(this.pulsePhase) * 0.22;
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 18 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 219, 77, 0.16)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 219, 77, 0.52)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#ffdb4d';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#09090c';
    ctx.stroke();

    // Crisp 5-point geometric star vector
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? 7 : 3.1;
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var sx = pt.x + Math.cos(ang) * r;
      var sy = pt.y + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = '#09090c';
    ctx.fill();

    if (label) {
      ctx.font = '700 11.5px Inter, system-ui, sans-serif';
      var tw = ctx.measureText(label).width;
      var bx = pt.x - (tw + 16) / 2;
      var by = pt.y - 40;
      ctx.fillStyle = 'rgba(17, 17, 22, 0.92)';
      ctx.strokeStyle = 'rgba(255, 219, 77, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, by, tw + 16, 22, 6) : ctx.rect(bx, by, tw + 16, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffdb4d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pt.x, by + 11.5);
    }
    ctx.restore();
  };

  SlippyMap.prototype._drawPlayerMarker = function (ctx, m) {
    var pt = this.latLngToScreen(m.lat, m.lng);
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = m.color || '#38bdf8';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#09090c';
    ctx.stroke();

    ctx.fillStyle = '#09090c';
    ctx.font = '800 9.5px Manrope, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(m.name), pt.x, pt.y + 0.5);

    if (m.tag) {
      ctx.font = '700 10.5px JetBrains Mono, monospace';
      var tw = ctx.measureText(m.tag).width;
      var bx = pt.x - (tw + 12) / 2;
      var by = pt.y + 15;
      ctx.fillStyle = 'rgba(17, 17, 22, 0.9)';
      ctx.strokeStyle = m.color || '#38bdf8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx, by, tw + 12, 19, 5) : ctx.rect(bx, by, tw + 12, 19);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f4f5f8';
      ctx.fillText(m.tag, pt.x, by + 9.5);
    }
    ctx.restore();
  };

  SlippyMap.prototype.draw = function () {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    var self = this;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = this.style === 'dark' ? '#0d1017' : '#cad2d3';
    ctx.fillRect(0, 0, w, h);

    var tileZ = Math.max(1, Math.min(15, Math.round(this.zoom)));
    var numTiles = Math.pow(2, tileZ);
    var scale = Math.pow(2, this.zoom - tileZ);
    var drawSize = TILE_SIZE * scale;

    var ws = TILE_SIZE * Math.pow(2, this.zoom);
    var centerX = lngToMercX(this.lng) * ws;
    var centerY = latToMercY(this.lat) * ws;

    var minTileX = Math.floor((centerX - w / 2) / drawSize);
    var maxTileX = Math.floor((centerX + w / 2) / drawSize);
    var minTileY = Math.floor((centerY - h / 2) / drawSize);
    var maxTileY = Math.floor((centerY + h / 2) / drawSize);

    ctx.save();
    if (this.style === 'dark') {
      ctx.filter = 'invert(95%) hue-rotate(180deg) brightness(92%) contrast(94%) saturate(80%)';
    }
    for (var ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty >= numTiles) continue;
      for (var tx = minTileX; tx <= maxTileX; tx++) {
        var wrappedX = ((tx % numTiles) + numTiles) % numTiles;
        var dx = Math.floor(tx * drawSize - centerX + w / 2);
        var dy = Math.floor(ty * drawSize - centerY + h / 2);
        var entry = requestTile(this.style, tileZ, wrappedX, ty, function () {
          self.invalidate();
        });
        if (entry.loaded) {
          ctx.drawImage(entry.img, dx, dy, Math.ceil(drawSize) + 0.5, Math.ceil(drawSize) + 0.5);
        } else {
          this._drawFallbackAncestor(ctx, tileZ, wrappedX, ty, dx, dy, Math.ceil(drawSize));
        }
      }
    }
    ctx.restore();

    // Geodesic lines
    for (var cIdx = 0; cIdx < this.curves.length; cIdx++) {
      this._drawGeodesic(ctx, this.curves[cIdx]);
    }

    // Reveal markers (players first, target star on top)
    var targetMarker = null;
    for (var mIdx = 0; mIdx < this.markers.length; mIdx++) {
      var mk = this.markers[mIdx];
      if (mk.isTarget) {
        targetMarker = mk;
      } else {
        this._drawPlayerMarker(ctx, mk);
      }
    }
    if (targetMarker) {
      this._drawStarBeacon(ctx, targetMarker.lat, targetMarker.lng, targetMarker.label);
    }

    // Active guessing pin
    if (this.pin) {
      this._drawActivePin(ctx, this.pin.lat, this.pin.lng);
    }

    // Subtle attribution watermark inside map corner
    ctx.font = '500 9.5px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = this.style === 'dark' ? 'rgba(244,245,248,0.42)' : 'rgba(9,9,12,0.52)';
    ctx.fillText('CARTO · OpenStreetMap', w - 7, h - 5);

    ctx.restore();
    this.dirty = false;
  };

  // ── Map Instances ──

  var ambientMap = new SlippyMap(el('gdAmbientCanvas'), {
    interactive: false,
    style: 'dark',
    lat: 36,
    lng: 24,
    zoom: 2.35
  });

  var guessMap = new SlippyMap(el('gdGuessMapCanvas'), {
    interactive: true,
    allowPinClick: true,
    style: state.mapStyle,
    lat: 28,
    lng: 20,
    zoom: 1.85,
    onPinClick: function (lat, lng) {
      if (!state.room || state.room.phase !== 'guessing') return;
      var me = findMe();
      if (me && (me.hasGuessed || me.eliminated)) return;
      state.selectedPin = { lat: lat, lng: lng };
      guessMap.pin = state.selectedPin;
      guessMap.invalidate();
      updateGuessButtonState();
    }
  });

  var revealMap = new SlippyMap(el('gdRevealMapCanvas'), {
    interactive: true,
    allowPinClick: false,
    style: state.mapStyle,
    lat: 28,
    lng: 20,
    zoom: 2.2,
    animateCurves: true
  });

  // Gentle slow drift for atmospheric pre-game map backdrop
  setInterval(function () {
    var bgEl = el('gdAmbientBg');
    if (bgEl && !bgEl.hidden) {
      ambientMap.lng = wrapLng(ambientMap.lng + 0.08);
      ambientMap.invalidate();
    }
  }, 120);

  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      ambientMap.syncSize();
      ambientMap.invalidate();
      guessMap.syncSize();
      guessMap.invalidate();
      revealMap.syncSize();
      revealMap.invalidate();
    });
    ro.observe(el('gdStage'));
    ro.observe(el('gdMinimapShell'));
  } else {
    window.addEventListener('resize', function () {
      ambientMap.syncSize(); ambientMap.invalidate();
      guessMap.syncSize(); guessMap.invalidate();
      revealMap.syncSize(); revealMap.invalidate();
    });
  }

  // Smooth canvas frame sync during 220ms hover expansion/collapse
  var miniShell = el('gdMinimapShell');
  miniShell.addEventListener('mouseenter', function () { guessMap.pumpResize(280); });
  miniShell.addEventListener('mouseleave', function () { guessMap.pumpResize(280); });

  // ── Photo Pan & Zoom Stage ──

  function applyPhotoTransform() {
    var img = el('gdPhotoImg');
    if (!img) return;
    var stage = el('gdPhotoStage');
    var sw = stage ? stage.clientWidth : 1280;
    var sh = stage ? stage.clientHeight : 660;
    var maxPanX = ((state.photoZoom - 1) * sw) / 2;
    var maxPanY = ((state.photoZoom - 1) * sh) / 2;
    state.photoPanX = Math.max(-maxPanX, Math.min(maxPanX, state.photoPanX));
    state.photoPanY = Math.max(-maxPanY, Math.min(maxPanY, state.photoPanY));
    img.style.transform =
      'translate(-50%, -50%) translate3d(' +
      state.photoPanX.toFixed(1) + 'px, ' +
      state.photoPanY.toFixed(1) + 'px, 0) scale(' +
      state.photoZoom.toFixed(3) + ')';
    var readout = el('gdZoomReadout');
    if (readout) readout.textContent = state.photoZoom.toFixed(1) + '×';
  }

  function resetPhotoView() {
    state.photoZoom = 1;
    state.photoPanX = 0;
    state.photoPanY = 0;
    applyPhotoTransform();
  }

  function setPhotoZoom(nextZoom, clientX, clientY) {
    var clamped = Math.max(1, Math.min(3, nextZoom));
    if (clamped === state.photoZoom) return;
    var stage = el('gdPhotoStage');
    if (stage && clientX !== undefined && clientY !== undefined) {
      var rect = stage.getBoundingClientRect();
      var ox = clientX - (rect.left + rect.width / 2);
      var oy = clientY - (rect.top + rect.height / 2);
      var ratio = clamped / state.photoZoom;
      state.photoPanX = ox - (ox - state.photoPanX) * ratio;
      state.photoPanY = oy - (oy - state.photoPanY) * ratio;
    }
    state.photoZoom = clamped;
    applyPhotoTransform();
  }

  var photoStage = el('gdPhotoStage');
  photoStage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (state.photoZoom <= 1.01) return;
    state.photoDragging = true;
    state.photoDragStartX = e.clientX;
    state.photoDragStartY = e.clientY;
    state.photoDragBaseX = state.photoPanX;
    state.photoDragBaseY = state.photoPanY;
    photoStage.classList.add('is-panning');
    if (photoStage.setPointerCapture) {
      try { photoStage.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });
  photoStage.addEventListener('pointermove', function (e) {
    if (!state.photoDragging) return;
    state.photoPanX = state.photoDragBaseX + (e.clientX - state.photoDragStartX);
    state.photoPanY = state.photoDragBaseY + (e.clientY - state.photoDragStartY);
    applyPhotoTransform();
  });
  function stopPhotoPan() {
    state.photoDragging = false;
    photoStage.classList.remove('is-panning');
  }
  photoStage.addEventListener('pointerup', stopPhotoPan);
  photoStage.addEventListener('pointercancel', stopPhotoPan);
  photoStage.addEventListener('wheel', function (e) {
    e.preventDefault();
    var step = e.deltaY < 0 ? 0.25 : -0.25;
    setPhotoZoom(state.photoZoom + step, e.clientX, e.clientY);
  }, { passive: false });

  el('gdZoomIn').addEventListener('click', function () { setPhotoZoom(state.photoZoom + 0.4); });
  el('gdZoomOut').addEventListener('click', function () { setPhotoZoom(state.photoZoom - 0.4); });
  el('gdZoomReset').addEventListener('click', resetPhotoView);

  // ── Map Toolbar Controls ──

  function toggleMapStyle() {
    state.mapStyle = state.mapStyle === 'voyager' ? 'dark' : 'voyager';
    guessMap.setStyle(state.mapStyle);
    revealMap.setStyle(state.mapStyle);
    var lbl = state.mapStyle === 'dark' ? 'Светлая' : 'Тёмная';
    el('gdMapStyleLbl').textContent = lbl;
    el('gdRevMapStyleLbl').textContent = lbl;
  }

  el('gdMapStyleBtn').addEventListener('click', toggleMapStyle);
  el('gdRevMapStyleBtn').addEventListener('click', toggleMapStyle);

  el('gdMapLockBtn').addEventListener('click', function () {
    state.minimapLocked = !state.minimapLocked;
    miniShell.classList.toggle('is-locked', state.minimapLocked);
    el('gdMapLockBtn').classList.toggle('is-active', state.minimapLocked);
    guessMap.pumpResize(280);
  });

  el('gdMapZoomIn').addEventListener('click', function () { guessMap.zoomBy(1.1); });
  el('gdMapZoomOut').addEventListener('click', function () { guessMap.zoomBy(-1.1); });
  el('gdRevZoomIn').addEventListener('click', function () { revealMap.zoomBy(1.1); });
  el('gdRevZoomOut').addEventListener('click', function () { revealMap.zoomBy(-1.1); });

  el('gdRevealPeek').addEventListener('click', function () {
    el('gdRevealPeek').classList.toggle('is-big');
  });

  // ── Discord Channels Loading & Sharing ──

  function fillChannelSelect(selectEl) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    if (!state.discordConnected || state.channels.length === 0) {
      var opt0 = document.createElement('option');
      opt0.value = '';
      opt0.textContent = state.discordConnected ? 'Нет доступных каналов' : 'Discord-бот оффлайн';
      selectEl.appendChild(opt0);
      selectEl.disabled = true;
      return;
    }
    selectEl.disabled = false;
    for (var i = 0; i < state.channels.length; i++) {
      var ch = state.channels[i];
      var opt = document.createElement('option');
      opt.value = ch.id;
      opt.textContent = '#' + ch.name + (ch.category ? ' (' + ch.category + ')' : '');
      if (state.defaultChannelId && ch.id === state.defaultChannelId) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    }
  }

  function loadDiscordChannels() {
    apiJson('GET', '/api/geo/discord-channels').then(function (data) {
      state.channels = Array.isArray(data.channels) ? data.channels : [];
      state.discordConnected = Boolean(data.connected);
      state.defaultChannelId = data.defaultChannelId || '';
      fillChannelSelect(el('gdLobbyDiscordSelect'));
      fillChannelSelect(el('gdHudDiscordSelect'));
      fillChannelSelect(el('gdFinishDiscordSelect'));
    }).catch(function () {
      state.discordConnected = false;
      fillChannelSelect(el('gdLobbyDiscordSelect'));
      fillChannelSelect(el('gdHudDiscordSelect'));
      fillChannelSelect(el('gdFinishDiscordSelect'));
    });
  }

  function sendDiscordShare(kind, channelId, btnEl) {
    if (!state.room) return;
    if (btnEl) btnEl.disabled = true;
    var me = findMe();
    var payload = {
      kind: kind,
      roomCode: state.room.roomCode,
      channelId: channelId || null,
      playerName: me ? me.name : (state.playerName || 'Игрок'),
      mode: state.room.mode,
      region: state.room.region
    };
    apiJson('POST', '/api/geo/share-discord', payload).then(function (res) {
      showToast('Отправлено в #' + (res.channelName || 'Discord'), 'ok');
      el('gdHudInvitePopover').hidden = true;
    }).catch(function (err) {
      showToast(err.message || 'Не удалось отправить в Discord', 'err');
    }).then(function () {
      if (btnEl) btnEl.disabled = false;
    });
  }

  // ── Room Helpers & SSE ──

  function findMe() {
    if (!state.room || !state.playerId) return null;
    for (var i = 0; i < state.room.players.length; i++) {
      if (state.room.players[i].id === state.playerId) return state.room.players[i];
    }
    return null;
  }

  function closeSse() {
    if (state.sse) {
      try { state.sse.close(); } catch (err) {}
      state.sse = null;
    }
  }

  function connectSse(roomCode, playerId) {
    closeSse();
    var url = '/api/geo/rooms/' + encodeURIComponent(roomCode) + '/events?playerId=' + encodeURIComponent(playerId || '');
    var es = new EventSource(url);
    es.addEventListener('state', function (ev) {
      try {
        var next = JSON.parse(ev.data);
        applyRoomState(next);
      } catch (err) {}
    });
    es.onerror = function () {
      // Browser EventSource auto-reconnects seamlessly
    };
    state.sse = es;
  }

  function copyRoomLink() {
    if (!state.room) return;
    var url = buildRoomShareUrl(state.room.roomCode);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        showToast('Ссылка на комнату ' + state.room.roomCode + ' скопирована', 'ok');
      }).catch(function () {
        showToast('Код комнаты: ' + state.room.roomCode, 'ok');
      });
    } else {
      showToast('Код комнаты: ' + state.room.roomCode, 'ok');
    }
  }

  // ── UI State Transitions ──

  function updateGuessButtonState() {
    var btn = el('gdConfirmGuessBtn');
    var lbl = el('gdConfirmGuessText');
    if (!btn || !lbl || !state.room) return;
    var me = findMe();
    if (me && me.eliminated) {
      btn.disabled = true;
      lbl.textContent = 'Ты выбыл — наблюдение за раундом';
      return;
    }
    if (me && me.hasGuessed) {
      btn.disabled = true;
      lbl.textContent = state.room.mode === 'duel' ? 'Метка принята — ждём соперников...' : 'Метка принята...';
      return;
    }
    if (!state.selectedPin) {
      btn.disabled = true;
      lbl.textContent = 'Кликни на карту, чтобы поставить метку';
      return;
    }
    btn.disabled = state.busy;
    lbl.textContent = 'Подтвердить метку';
  }

  function loadRoundPhoto(proxyUrl) {
    if (!proxyUrl || state.loadedPhotoUrl === proxyUrl) return;
    state.loadedPhotoUrl = proxyUrl;
    resetPhotoView();
    var img = el('gdPhotoImg');
    var loader = el('gdPhotoLoader');
    img.classList.remove('is-ready');
    loader.hidden = false;
    img.onload = function () {
      img.classList.add('is-ready');
      loader.hidden = true;
    };
    img.onerror = function () {
      loader.hidden = true;
      showToast('Ошибка загрузки фотографии раунда', 'err');
    };
    img.src = proxyUrl;
  }

  function renderHudHpStrip(room) {
    var strip = el('gdHpStrip');
    if (!strip) return;
    if (room.mode !== 'duel') {
      strip.hidden = true;
      strip.innerHTML = '';
      return;
    }
    strip.hidden = false;
    var html = '';
    for (var i = 0; i < room.players.length; i++) {
      var p = room.players[i];
      var pct = Math.max(0, Math.min(100, (p.hp / (p.maxHp || 6000)) * 100));
      var barColor = pct > 50 ? '#34d399' : pct > 24 ? '#ffdb4d' : '#fb7185';
      var isMe = p.id === state.playerId;
      html += '<div class="gd-hp-card' + (isMe ? ' is-me' : '') + (p.eliminated ? ' is-ko' : '') + '">';
      html += '<span class="gd-p-dot" style="background:' + p.color + '"></span>';
      html += '<div class="gd-hp-col"><div class="gd-hp-row">';
      html += '<span class="gd-hp-name">' + escapeHtml(p.name) + '</span>';
      html += '<span class="gd-hp-val">' + (p.eliminated ? 'KO' : formatNumber(p.hp) + ' HP') + '</span>';
      html += '</div><div class="gd-hp-track"><div class="gd-hp-fill" style="width:' + pct.toFixed(1) + '%;background:' + barColor + '"></div></div></div>';
      if (p.hasGuessed && !p.eliminated) {
        html += '<span class="gd-hp-lock" title="Метка поставлена"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>';
      }
      html += '</div>';
    }
    strip.innerHTML = html;
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateCountdownDisplay() {
    var room = state.room;
    if (!room || room.phase !== 'guessing' || !room.currentRound) return;
    var leftSec = (room.currentRound.endsAtMs - Date.now()) / 1000;
    var timerEl = el('gdHudTimer');
    if (timerEl) {
      timerEl.textContent = formatClock(leftSec);
      timerEl.classList.toggle('is-urgent', leftSec <= 10.5);
    }
  }

  function startCountdownLoop() {
    if (state.timerRaf) clearInterval(state.timerRaf);
    updateCountdownDisplay();
    state.timerRaf = setInterval(updateCountdownDisplay, 250);
  }

  function renderLobby(room) {
    el('gdLobbyCode').textContent = room.roomCode;
    el('gdLobbyMeta').textContent = room.regionLabel + ' · ' + room.roundSec + 'с · Battle Royale 6 000 HP';
    var roster = el('gdLobbyRoster');
    var html = '';
    for (var i = 0; i < room.players.length; i++) {
      var p = room.players[i];
      html += '<div class="gd-player-chip"><div class="gd-player-chip-l">';
      html += '<span class="gd-p-dot" style="background:' + p.color + '"></span>';
      html += '<span class="gd-p-name">' + escapeHtml(p.name) + (p.id === state.playerId ? ' (вы)' : '') + '</span>';
      html += '</div>' + (p.isHost ? '<span class="gd-tag-host">Хост</span>' : '') + '</div>';
    }
    roster.innerHTML = html;

    var isHost = room.hostPlayerId === state.playerId;
    el('gdStartDuelBtn').hidden = !isHost;
    el('gdStartDuelBtn').disabled = Boolean(room.loadingNext);
    el('gdStartDuelBtnText').textContent = room.loadingNext ? 'Загрузка раунда...' : 'Начать дуэль (' + room.players.length + ')';
    el('gdWaitHostMsg').hidden = isHost;
  }

  function renderGuessing(room, prevRoundKey) {
    var cr = room.currentRound;
    if (!cr) return;
    var nextKey = room.roomCode + ':' + cr.roundNumber;
    if (nextKey !== prevRoundKey) {
      state.selectedPin = cr.myGuess ? { lat: cr.myGuess.lat, lng: cr.myGuess.lng } : null;
      guessMap.pin = state.selectedPin;
      if (room.region === 'cis') {
        guessMap.setView(54, 62, 2.6);
      } else if (room.region === 'europe') {
        guessMap.setView(50, 12, 3.6);
      } else if (room.region === 'asia') {
        guessMap.setView(28, 108, 2.8);
      } else {
        guessMap.setView(25, 18, 1.85);
      }
      guessMap.syncSize();
      guessMap.invalidate();
      loadRoundPhoto(cr.photoProxyUrl);
    } else if (cr.myGuess && !state.selectedPin) {
      state.selectedPin = { lat: cr.myGuess.lat, lng: cr.myGuess.lng };
      guessMap.pin = state.selectedPin;
      guessMap.invalidate();
    }

    el('gdHudRound').textContent = 'Раунд ' + cr.roundNumber + '/' + cr.maxRounds;
    var multBadge = el('gdHudMult');
    if (room.mode === 'duel' && cr.multiplier > 1) {
      multBadge.textContent = String(cr.multiplier) + '× урон';
      multBadge.hidden = false;
    } else {
      multBadge.hidden = true;
    }

    var me = findMe();
    if (room.mode === 'duel') {
      el('gdHudScore').textContent = me ? (formatNumber(me.hp) + ' HP') : '0 HP';
      el('gdHudDuelActions').hidden = false;
      el('gdHudCodeBtnLbl').textContent = room.roomCode;
    } else {
      el('gdHudScore').textContent = formatNumber(me ? me.score : 0) + ' pts';
      el('gdHudDuelActions').hidden = true;
      el('gdHudInvitePopover').hidden = true;
    }

    renderHudHpStrip(room);
    updateGuessButtonState();
    startCountdownLoop();
  }

  function renderReveal(room, isFreshReveal) {
    var cr = room.currentRound;
    if (!cr || !cr.reveal) return;
    var rev = cr.reveal;

    el('gdRevCity').textContent = rev.city + ', ' + rev.country;
    el('gdRevAttr').textContent = rev.attribution || 'Wikimedia Commons';
    el('gdRevPeekImg').src = cr.photoProxyUrl;

    var meGuess = null;
    for (var i = 0; i < rev.guesses.length; i++) {
      if (rev.guesses[i].playerId === state.playerId) {
        meGuess = rev.guesses[i];
        break;
      }
    }

    var myPts = meGuess ? meGuess.points : 0;
    var myDist = meGuess && meGuess.guessed ? meGuess.distKm : -1;
    el('gdRevPts').innerHTML = formatNumber(myPts) + ' <span>/ 5 000 pts</span>';
    el('gdRevDist').textContent = formatDist(myDist);
    el('gdRevBarFill').style.width = Math.max(2, Math.min(100, (myPts / 5000) * 100)).toFixed(1) + '%';

    var duelPills = el('gdRevDuelPills');
    if (room.mode === 'duel') {
      duelPills.hidden = false;
      var pHtml = '';
      if (cr.multiplier > 1) {
        pHtml += '<span class="gd-rev-p-chip" style="border-color:rgba(251,113,133,0.45);color:#fb7185">Множитель ' + cr.multiplier + '×</span>';
      }
      for (var k = 0; k < rev.guesses.length; k++) {
        var g = rev.guesses[k];
        pHtml += '<span class="gd-rev-p-chip">';
        pHtml += '<span class="gd-p-dot" style="background:' + g.color + '"></span>';
        pHtml += '<span>' + escapeHtml(g.playerName) + '</span>';
        pHtml += '<span style="color:#b4b6c4">' + formatDist(g.guessed ? g.distKm : -1) + '</span>';
        if (g.damage > 0) {
          pHtml += '<span class="gd-dmg-neg">-' + formatNumber(g.damage) + ' HP</span>';
        } else {
          pHtml += '<span class="gd-dmg-zero">0 урон</span>';
        }
        pHtml += '</span>';
      }
      duelPills.innerHTML = pHtml;
    } else {
      duelPills.hidden = true;
      duelPills.innerHTML = '';
    }

    var canAdvance = room.mode === 'solo' || room.hostPlayerId === state.playerId;
    var nextBtn = el('gdNextRoundBtn');
    var nextLbl = el('gdNextRoundLbl');
    var waitHostRev = el('gdRevWaitHost');
    nextBtn.hidden = !canAdvance;
    waitHostRev.hidden = canAdvance;
    nextBtn.disabled = Boolean(room.loadingNext);
    if (room.loadingNext) {
      nextLbl.textContent = 'Загрузка фото...';
    } else {
      nextLbl.textContent = cr.isFinalRound ? 'Итоги матча' : 'Следующий раунд';
    }

    if (isFreshReveal) {
      el('gdRevealPeek').classList.remove('is-big');
      var markers = [{
        lat: rev.actualLat,
        lng: rev.actualLng,
        isTarget: true,
        label: rev.city
      }];
      var curves = [];
      var boundsPts = [{ lat: rev.actualLat, lng: rev.actualLng }];

      for (var j = 0; j < rev.guesses.length; j++) {
        var gg = rev.guesses[j];
        if (!gg.guessed) continue;
        markers.push({
          lat: gg.lat,
          lng: gg.lng,
          color: gg.color,
          name: gg.playerName,
          tag: gg.playerName + ' · ' + formatDist(gg.distKm),
          isTarget: false
        });
        curves.push({
          fromLat: gg.lat,
          fromLng: gg.lng,
          toLat: rev.actualLat,
          toLng: rev.actualLng,
          color: gg.color
        });
        boundsPts.push({ lat: gg.lat, lng: gg.lng });
      }
      revealMap.markers = markers;
      revealMap.curves = curves;
      revealMap.pin = null;
      revealMap.fitBounds(boundsPts);
      revealMap.invalidate();
    }
  }

  function renderFinished(room) {
    var me = findMe();
    var sorted = room.players.slice().sort(function (a, b) {
      if (room.mode === 'duel') {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (a.hp !== b.hp) return b.hp - a.hp;
      }
      return b.score - a.score;
    });
    var winner = sorted[0] || me;

    if (room.mode === 'duel') {
      el('gdFinishTitle').textContent = winner ? ('Победа: ' + winner.name) : 'Дуэль завершена';
      el('gdFinishSub').textContent = room.regionLabel + ' · ' + room.roundHistory.length + ' раундов · Battle Royale 6 000 HP';
      el('gdFinishKpi1Lbl').textContent = 'HP победителя';
      el('gdFinishKpi1Val').textContent = winner ? (formatNumber(winner.hp) + ' HP') : '0 HP';
    } else {
      var total = me ? me.score : 0;
      var rank = total >= 22000 ? 'Легендарный картограф' : total >= 17500 ? 'Мастер координат' : total >= 12000 ? 'Опытный путешественник' : 'Исследователь';
      el('gdFinishTitle').textContent = rank;
      el('gdFinishSub').textContent = room.regionLabel + ' · Соло · ' + room.roundHistory.length + ' раундов';
      el('gdFinishKpi1Lbl').textContent = 'Итоговый счёт';
      el('gdFinishKpi1Val').textContent = formatNumber(total) + ' / ' + formatNumber(room.maxRounds * 5000);
    }

    var bestKm = me ? me.bestDistKm : (winner ? winner.bestDistKm : null);
    el('gdFinishKpi2Lbl').textContent = 'Лучшая метка';
    el('gdFinishKpi2Val').textContent = bestKm !== null ? formatDist(bestKm) : '—';

    var standingsEl = el('gdFinishStandings');
    if (room.mode === 'duel') {
      standingsEl.hidden = false;
      var sHtml = '';
      for (var i = 0; i < sorted.length; i++) {
        var pl = sorted[i];
        sHtml += '<div class="gd-stand-item' + (i === 0 ? ' is-first' : '') + '">';
        sHtml += '<span class="gd-td-mono">#' + (i + 1) + '</span>';
        sHtml += '<span class="gd-p-dot" style="background:' + pl.color + '"></span>';
        sHtml += '<strong>' + escapeHtml(pl.name) + '</strong>';
        sHtml += '<span class="gd-td-mono" style="color:' + (pl.eliminated ? '#fb7185' : '#34d399') + '">' + (pl.eliminated ? 'KO' : formatNumber(pl.hp) + ' HP') + '</span>';
        sHtml += '<span class="gd-td-mono" style="color:#b4b6c4">' + formatNumber(pl.score) + ' pts</span>';
        sHtml += '</div>';
      }
      standingsEl.innerHTML = sHtml;
    } else {
      standingsEl.hidden = true;
      standingsEl.innerHTML = '';
    }

    var tbody = el('gdFinishTbody');
    var rowsHtml = '';
    for (var r = 0; r < room.roundHistory.length; r++) {
      var hr = room.roundHistory[r];
      var g = null;
      for (var gi = 0; gi < hr.guesses.length; gi++) {
        if (hr.guesses[gi].playerId === state.playerId) { g = hr.guesses[gi]; break; }
      }
      if (!g && hr.guesses.length > 0) g = hr.guesses[0];
      rowsHtml += '<tr>';
      rowsHtml += '<td class="gd-td-mono">#' + hr.roundNumber + '</td>';
      rowsHtml += '<td><strong>' + escapeHtml(hr.city) + '</strong>, ' + escapeHtml(hr.country) + '</td>';
      rowsHtml += '<td class="gd-td-mono gd-td-cyan">' + formatDist(g && g.guessed ? g.distKm : -1) + '</td>';
      rowsHtml += '<td class="gd-td-mono gd-td-gold">' + formatNumber(g ? g.points : 0) + '</td>';
      if (room.mode === 'duel') {
        rowsHtml += '<td class="gd-td-mono" style="color:' + (g && g.damage > 0 ? '#fb7185' : '#34d399') + '">' + (g && g.damage > 0 ? '-' + formatNumber(g.damage) + ' HP' : '0') + '</td>';
      }
      rowsHtml += '</tr>';
    }
    el('gdFinishThDmg').hidden = room.mode !== 'duel';
    tbody.innerHTML = rowsHtml;

    var canRestart = room.mode === 'solo' || room.hostPlayerId === state.playerId;
    el('gdReplayBtn').hidden = !canRestart;
    el('gdReplayBtn').disabled = Boolean(room.loadingNext);
  }

  var lastPhase = '';
  var lastRoundKey = '';

  function applyRoomState(nextRoom) {
    var prevPhase = lastPhase;
    var prevRoundKey = lastRoundKey;
    state.room = nextRoom;
    state.roomCode = nextRoom.roomCode;
    lastPhase = nextRoom.phase;
    lastRoundKey = nextRoom.currentRound ? (nextRoom.roomCode + ':' + nextRoom.currentRound.roundNumber) : '';

    var showAmbient = nextRoom.phase === 'lobby' || nextRoom.phase === 'finished';
    el('gdAmbientBg').hidden = !showAmbient;
    el('gdSetupOverlay').hidden = true;
    el('gdLobbyOverlay').hidden = nextRoom.phase !== 'lobby';
    el('gdPhotoStage').hidden = nextRoom.phase !== 'guessing';
    el('gdHudWrap').hidden = nextRoom.phase !== 'guessing';
    el('gdZoomDock').hidden = nextRoom.phase !== 'guessing';
    el('gdMinimapShell').hidden = nextRoom.phase !== 'guessing';
    el('gdRevealLayer').hidden = nextRoom.phase !== 'reveal';
    el('gdFinishOverlay').hidden = nextRoom.phase !== 'finished';

    if (nextRoom.phase !== 'guessing' && state.timerRaf) {
      clearInterval(state.timerRaf);
      state.timerRaf = null;
    }

    if (nextRoom.phase === 'lobby') {
      renderLobby(nextRoom);
    } else if (nextRoom.phase === 'guessing') {
      renderGuessing(nextRoom, prevRoundKey);
    } else if (nextRoom.phase === 'reveal') {
      var isFresh = prevPhase !== 'reveal' || prevRoundKey !== lastRoundKey;
      renderReveal(nextRoom, isFresh);
    } else if (nextRoom.phase === 'finished') {
      renderFinished(nextRoom);
    }
  }

  function returnToSetup() {
    closeSse();
    if (state.timerRaf) { clearInterval(state.timerRaf); state.timerRaf = null; }
    state.room = null;
    state.roomCode = '';
    state.playerId = '';
    state.selectedPin = null;
    state.loadedPhotoUrl = '';
    lastPhase = '';
    lastRoundKey = '';

    el('gdAmbientBg').hidden = false;
    el('gdSetupOverlay').hidden = false;
    el('gdLobbyOverlay').hidden = true;
    el('gdPhotoStage').hidden = true;
    el('gdHudWrap').hidden = true;
    el('gdZoomDock').hidden = true;
    el('gdMinimapShell').hidden = true;
    el('gdRevealLayer').hidden = true;
    el('gdFinishOverlay').hidden = true;
    el('gdHudInvitePopover').hidden = true;
    ambientMap.syncSize();
    ambientMap.invalidate();
  }

  // ── Game Actions ──

  function saveNick(nick) {
    state.playerName = nick;
    try { localStorage.setItem('gigaGeoNick', nick); } catch (err) {}
  }

  function getNickInput() {
    var v = (el('gdNickInput').value || '').trim();
    return v || 'Исследователь';
  }

  function createAndStartRoom() {
    if (state.busy) return;
    setSetupError('');
    var nick = getNickInput();
    saveNick(nick);
    state.busy = true;
    var btn = el('gdCreateBtn');
    var lbl = el('gdCreateBtnLbl');
    btn.disabled = true;
    lbl.textContent = state.mode === 'solo' ? 'Подбираем локацию...' : 'Создаём комнату...';

    apiJson('POST', '/api/geo/rooms', {
      playerName: nick,
      mode: state.mode,
      region: state.region,
      roundSec: state.roundSec
    }).then(function (res) {
      state.playerId = res.playerId;
      state.roomCode = res.roomCode;
      applyRoomState(res.state);
      connectSse(res.roomCode, res.playerId);
      if (window.history && window.history.replaceState && state.mode === 'duel') {
        window.history.replaceState(null, '', '/games/geo?room=' + encodeURIComponent(res.roomCode));
      }
    }).catch(function (err) {
      setSetupError(err.message || 'Не удалось создать комнату.');
    }).then(function () {
      state.busy = false;
      btn.disabled = false;
      lbl.textContent = 'Начать игру';
    });
  }

  function joinRoomByCode(rawCode) {
    if (state.busy) return;
    setSetupError('');
    var code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      setSetupError('Введи код комнаты (например, GEO-7K2M).');
      return;
    }
    var nick = getNickInput();
    saveNick(nick);
    state.busy = true;
    el('gdJoinBtn').disabled = true;

    apiJson('POST', '/api/geo/rooms/' + encodeURIComponent(code) + '/join', {
      playerName: nick
    }).then(function (res) {
      state.playerId = res.playerId;
      state.roomCode = res.roomCode;
      applyRoomState(res.state);
      connectSse(res.roomCode, res.playerId);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '/games/geo?room=' + encodeURIComponent(res.roomCode));
      }
    }).catch(function (err) {
      setSetupError(err.message || 'Не удалось войти в комнату.');
    }).then(function () {
      state.busy = false;
      el('gdJoinBtn').disabled = false;
    });
  }

  function confirmGuess() {
    if (state.busy || !state.room || state.room.phase !== 'guessing' || !state.selectedPin) return;
    var me = findMe();
    if (me && (me.hasGuessed || me.eliminated)) return;
    state.busy = true;
    updateGuessButtonState();

    apiJson('POST', '/api/geo/rooms/' + encodeURIComponent(state.room.roomCode) + '/guess', {
      playerId: state.playerId,
      lat: state.selectedPin.lat,
      lng: state.selectedPin.lng
    }).then(function (res) {
      if (res.state) applyRoomState(res.state);
    }).catch(function (err) {
      showToast(err.message || 'Ошибка отправки метки', 'err');
    }).then(function () {
      state.busy = false;
      updateGuessButtonState();
    });
  }

  function advanceNextRound() {
    if (state.busy || !state.room || state.room.phase !== 'reveal') return;
    state.busy = true;
    el('gdNextRoundBtn').disabled = true;
    el('gdNextRoundLbl').textContent = 'Загрузка...';

    apiJson('POST', '/api/geo/rooms/' + encodeURIComponent(state.room.roomCode) + '/next', {
      playerId: state.playerId
    }).then(function (res) {
      if (res.state) applyRoomState(res.state);
    }).catch(function (err) {
      showToast(err.message || 'Не удалось загрузить следующий раунд', 'err');
    }).then(function () {
      state.busy = false;
      if (state.room && state.room.phase === 'reveal') {
        renderReveal(state.room, false);
      }
    });
  }

  function startDuelMatch() {
    if (state.busy || !state.room || state.room.phase !== 'lobby') return;
    state.busy = true;
    el('gdStartDuelBtn').disabled = true;
    el('gdStartDuelBtnText').textContent = 'Подбираем локацию...';

    apiJson('POST', '/api/geo/rooms/' + encodeURIComponent(state.room.roomCode) + '/start', {
      playerId: state.playerId
    }).then(function (res) {
      if (res.state) applyRoomState(res.state);
    }).catch(function (err) {
      showToast(err.message || 'Не удалось запустить дуэль', 'err');
    }).then(function () {
      state.busy = false;
      if (state.room && state.room.phase === 'lobby') {
        renderLobby(state.room);
      }
    });
  }

  function replayMatch() {
    if (state.busy || !state.room) return;
    state.busy = true;
    el('gdReplayBtn').disabled = true;
    apiJson('POST', '/api/geo/rooms/' + encodeURIComponent(state.room.roomCode) + '/restart', {
      playerId: state.playerId
    }).then(function (res) {
      if (res.state) applyRoomState(res.state);
    }).catch(function (err) {
      showToast(err.message || 'Не удалось перезапустить игру', 'err');
    }).then(function () {
      state.busy = false;
      if (state.room && state.room.phase === 'finished') {
        el('gdReplayBtn').disabled = false;
      }
    });
  }

  // ── Bind Setup & Game UI Controls ──

  try {
    var savedNick = localStorage.getItem('gigaGeoNick');
    if (savedNick) el('gdNickInput').value = savedNick;
  } catch (err) {}

  if (BOOT.initialRoom) {
    el('gdJoinCodeInput').value = BOOT.initialRoom;
    el('gdInviteBannerCode').textContent = BOOT.initialRoom;
    el('gdInviteBanner').hidden = false;
  }

  var regionBtns = document.querySelectorAll('[data-region]');
  for (var ri = 0; ri < regionBtns.length; ri++) {
    regionBtns[ri].addEventListener('click', function () {
      state.region = this.getAttribute('data-region') || 'world';
      for (var k = 0; k < regionBtns.length; k++) {
        regionBtns[k].classList.toggle('is-active', regionBtns[k] === this);
      }
    });
  }

  var modeBtns = document.querySelectorAll('[data-mode]');
  for (var mi = 0; mi < modeBtns.length; mi++) {
    modeBtns[mi].addEventListener('click', function () {
      state.mode = this.getAttribute('data-mode') || 'solo';
      for (var k = 0; k < modeBtns.length; k++) {
        modeBtns[k].classList.toggle('is-active', modeBtns[k] === this);
      }
    });
  }

  var timerBtns = document.querySelectorAll('[data-sec]');
  for (var ti = 0; ti < timerBtns.length; ti++) {
    timerBtns[ti].addEventListener('click', function () {
      state.roundSec = Number(this.getAttribute('data-sec')) || 60;
      for (var k = 0; k < timerBtns.length; k++) {
        timerBtns[k].classList.toggle('is-active', timerBtns[k] === this);
      }
    });
  }

  el('gdBrandBtn').addEventListener('click', function () {
    if (!state.room || state.room.phase === 'finished' || state.room.phase === 'lobby') {
      returnToSetup();
    } else if (window.confirm('Выйти из текущего матча в меню?')) {
      returnToSetup();
    }
  });

  el('gdCreateBtn').addEventListener('click', createAndStartRoom);
  el('gdJoinBtn').addEventListener('click', function () { joinRoomByCode(el('gdJoinCodeInput').value); });
  el('gdInviteJoinFast').addEventListener('click', function () { joinRoomByCode(BOOT.initialRoom); });
  el('gdJoinCodeInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') joinRoomByCode(el('gdJoinCodeInput').value);
  });

  el('gdCopyLobbyLink').addEventListener('click', copyRoomLink);
  el('gdHudCopyCodeBtn').addEventListener('click', copyRoomLink);
  el('gdHudInviteBtn').addEventListener('click', function () {
    var pop = el('gdHudInvitePopover');
    pop.hidden = !pop.hidden;
  });
  el('gdHudInviteClose').addEventListener('click', function () {
    el('gdHudInvitePopover').hidden = true;
  });

  el('gdLobbyDiscordSend').addEventListener('click', function () {
    sendDiscordShare('invite', el('gdLobbyDiscordSelect').value, this);
  });
  el('gdHudDiscordSend').addEventListener('click', function () {
    sendDiscordShare('invite', el('gdHudDiscordSelect').value, this);
  });
  el('gdFinishDiscordSend').addEventListener('click', function () {
    sendDiscordShare('result', el('gdFinishDiscordSelect').value, this);
  });

  el('gdStartDuelBtn').addEventListener('click', startDuelMatch);
  el('gdLeaveLobbyBtn').addEventListener('click', returnToSetup);
  el('gdConfirmGuessBtn').addEventListener('click', confirmGuess);
  el('gdNextRoundBtn').addEventListener('click', advanceNextRound);
  el('gdReplayBtn').addEventListener('click', replayMatch);
  el('gdNewGameBtn').addEventListener('click', returnToSetup);

  // Global Hotkeys (Space to confirm guess / Space or Enter for next round)
  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!state.room) return;
    if (state.room.phase === 'guessing' && (e.code === 'Space' || e.key === ' ')) {
      if (state.selectedPin && !el('gdConfirmGuessBtn').disabled) {
        e.preventDefault();
        confirmGuess();
      }
    } else if (state.room.phase === 'reveal' && (e.code === 'Space' || e.key === ' ' || e.key === 'Enter')) {
      if (!el('gdNextRoundBtn').hidden && !el('gdNextRoundBtn').disabled) {
        e.preventDefault();
        advanceNextRound();
      }
    }
  });

  loadDiscordChannels();
})();
`;

export function renderGeoDuelPage(options: GeoDuelPageOptions = {}): string {
  const bootPayload = safeJsonForScript({
    publicBaseUrl: options.publicBaseUrl ?? '',
    initialRoom: options.initialRoom ?? '',
  });

  const safeTitle = escape('Giga GeoDuel — Угадай точку на карте мира');

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${safeTitle}</title>
  <link rel="icon" type="image/svg+xml" href="${GEO_FAVICON}">
  ${FONT_LINKS}
  <style>${GEO_STYLE}</style>
</head>
<body>
  <header class="gd-top">
    <div class="gd-top-l">
      <button type="button" class="gd-brand" id="gdBrandBtn" title="В меню Giga GeoDuel">
        <span class="gd-brand-mark">${ICONS.globe}</span>
        <span>Giga GeoDuel</span>
        <span class="gd-brand-tag">GEO</span>
      </button>
    </div>
    <nav class="gd-nav" aria-label="Навигация">
      <a class="gd-nav-link" href="/games">${ICONS.gamepad}<span>Игры</span></a>
      <a class="gd-nav-link" href="/games/karaoke">${ICONS.mic}<span>Караоке</span></a>
      <a class="gd-nav-link" href="/search">${ICONS.search}<span>Поиск</span></a>
      <a class="gd-nav-link" href="/bracket">${ICONS.bracket}<span>Битвы</span></a>
      <a class="gd-nav-link" href="/comics">${ICONS.book}<span>Комиксы</span></a>
      <a class="gd-nav-link" href="/ai">${ICONS.spark}<span>Giga AI</span></a>
    </nav>
  </header>

  <main class="gd-stage" id="gdStage">
    <!-- Atmospheric Dark World Map Backdrop -->
    <div class="gd-ambient-bg" id="gdAmbientBg">
      <canvas class="gd-ambient-canvas" id="gdAmbientCanvas"></canvas>
      <div class="gd-ambient-grid"></div>
      <div class="gd-ambient-vignette"></div>
    </div>

    <!-- Pre-Game Compact Setup Overlay -->
    <section class="gd-overlay" id="gdSetupOverlay" aria-label="Настройка матча">
      <div class="gd-card">
        <div class="gd-card-head">
          <div class="gd-card-title-wrap">
            <div class="gd-card-emblem">${ICONS.compass}</div>
            <div>
              <h1 class="gd-card-title">Giga GeoDuel</h1>
              <p class="gd-card-sub">Реальные уличные фото · Анти-чит прокси · Дуэль 6 000 HP</p>
            </div>
          </div>
          <span class="gd-live-chip"><span class="gd-live-dot"></span><span>LIVE GEO</span></span>
        </div>

        <div class="gd-invite-banner" id="gdInviteBanner" hidden>
          <span>Приглашение в комнату <strong id="gdInviteBannerCode"></strong></span>
          <button type="button" class="gd-btn-sec" id="gdInviteJoinFast" style="height:30px;padding:0 11px;">Войти сейчас</button>
        </div>

        <div class="gd-field">
          <div class="gd-label"><span>Никнейм игрока</span><span>Сохраняется локально</span></div>
          <input class="gd-input" id="gdNickInput" type="text" maxlength="22" placeholder="Введи свой никнейм" autocomplete="nickname">
        </div>

        <div class="gd-field">
          <div class="gd-label"><span>Регион карты</span><span>71 город мира</span></div>
          <div class="gd-pills">
            <button type="button" class="gd-pill is-active" data-region="world">${ICONS.globe}<span>Весь мир</span></button>
            <button type="button" class="gd-pill" data-region="cis"><span>Россия и СНГ</span></button>
            <button type="button" class="gd-pill" data-region="europe"><span>Европа</span></button>
            <button type="button" class="gd-pill" data-region="asia"><span>Азия</span></button>
            <button type="button" class="gd-pill" data-region="capitals"><span>Столицы</span></button>
          </div>
        </div>

        <div class="gd-row-split">
          <div>
            <div class="gd-label"><span>Режим</span></div>
            <div class="gd-mode-grid">
              <button type="button" class="gd-mode-btn is-active" data-mode="solo">
                ${ICONS.user}
                <span>Соло<span class="gd-mode-sub">5 раундов · 25k</span></span>
              </button>
              <button type="button" class="gd-mode-btn" data-mode="duel">
                ${ICONS.shield}
                <span>Дуэль<span class="gd-mode-sub">6 000 HP · До 12</span></span>
              </button>
            </div>
          </div>
          <div>
            <div class="gd-label"><span>Таймер</span></div>
            <div class="gd-timer-pills">
              <button type="button" class="gd-timer-btn" data-sec="45">45с</button>
              <button type="button" class="gd-timer-btn is-active" data-sec="60">60с</button>
              <button type="button" class="gd-timer-btn" data-sec="90">90с</button>
            </div>
          </div>
        </div>

        <div class="gd-cta-bar">
          <button type="button" class="gd-btn-primary" id="gdCreateBtn">
            ${ICONS.play}
            <span id="gdCreateBtnLbl">Начать игру</span>
          </button>
        </div>

        <div class="gd-divider"><span>или войти к друзьям</span></div>

        <div class="gd-join-row">
          <input class="gd-input" id="gdJoinCodeInput" type="text" maxlength="12" placeholder="Код комнаты (GEO-7K2M)">
          <button type="button" class="gd-btn-sec" id="gdJoinBtn">
            ${ICONS.users}
            <span>Войти</span>
          </button>
        </div>

        <div class="gd-err-inline" id="gdSetupErr" hidden></div>
      </div>
    </section>

    <!-- Duel Lobby Overlay -->
    <section class="gd-overlay" id="gdLobbyOverlay" hidden aria-label="Лобби дуэли">
      <div class="gd-lobby-card">
        <div class="gd-card-head">
          <div class="gd-card-title-wrap">
            <div class="gd-card-emblem">${ICONS.shield}</div>
            <div>
              <h2 class="gd-card-title">Лобби GeoDuel</h2>
              <p class="gd-card-sub" id="gdLobbyMeta">Весь мир · 60с · Battle Royale 6 000 HP</p>
            </div>
          </div>
          <button type="button" class="gd-btn-sec" id="gdLeaveLobbyBtn" style="height:32px;">Выйти</button>
        </div>

        <div class="gd-room-code-box">
          <div>
            <div class="gd-code-mono" id="gdLobbyCode">GEO-0000</div>
            <div class="gd-code-meta">Отправь код или ссылку друзьям, чтобы войти в дуэль</div>
          </div>
          <button type="button" class="gd-btn-sec" id="gdCopyLobbyLink">
            ${ICONS.copy}
            <span>Копировать ссылку</span>
          </button>
        </div>

        <div class="gd-label"><span>Участники комнаты</span><span>Реальное время SSE</span></div>
        <div class="gd-roster" id="gdLobbyRoster"></div>

        <div class="gd-discord-bar">
          <select class="gd-select" id="gdLobbyDiscordSelect" aria-label="Канал Discord"></select>
          <button type="button" class="gd-btn-sec" id="gdLobbyDiscordSend" style="height:34px;">
            ${ICONS.send}
            <span>Позвать в Discord</span>
          </button>
        </div>

        <div class="gd-cta-bar">
          <button type="button" class="gd-btn-primary" id="gdStartDuelBtn">
            ${ICONS.play}
            <span id="gdStartDuelBtnText">Начать дуэль</span>
          </button>
        </div>
        <div id="gdWaitHostMsg" hidden style="text-align:center;font-family:var(--mono);font-size:12px;color:var(--ink-2);padding:8px 0 2px;">
          Ждём, пока хост запустит дуэль...
        </div>
      </div>
    </section>

    <!-- Active Round Edge-to-Edge Photo Stage -->
    <div class="gd-photo-stage" id="gdPhotoStage" hidden>
      <img class="gd-photo-img" id="gdPhotoImg" alt="Уличная фотография локации" draggable="false">
      <div class="gd-photo-loader" id="gdPhotoLoader">
        <div class="gd-spin"></div>
        <span>Загружаем уличную фотографию...</span>
      </div>
    </div>

    <!-- Floating Telemetry HUD Pill + Duel HP Bars -->
    <div class="gd-hud-wrap" id="gdHudWrap" hidden>
      <div class="gd-hud-pill">
        <span class="gd-hud-seg">${ICONS.compass}<span id="gdHudRound">Раунд 1/5</span></span>
        <span class="gd-hud-mult" id="gdHudMult" hidden>1.5× урон</span>
        <span class="gd-hud-sep"></span>
        <span class="gd-hud-seg">${ICONS.clock}<span class="gd-hud-timer" id="gdHudTimer">01:00</span></span>
        <span class="gd-hud-sep"></span>
        <span class="gd-hud-seg gd-hud-score" id="gdHudScore">0 pts</span>
        <span id="gdHudDuelActions" hidden style="display:inline-flex;align-items:center;gap:6px;">
          <span class="gd-hud-sep"></span>
          <button type="button" class="gd-hud-mini-btn" id="gdHudCopyCodeBtn" title="Копировать ссылку">${ICONS.copy}<span id="gdHudCodeBtnLbl">GEO</span></button>
          <button type="button" class="gd-hud-mini-btn" id="gdHudInviteBtn" title="Отправить приглашение в Discord">${ICONS.send}<span>Discord</span></button>
        </span>
      </div>
      <div class="gd-hp-strip" id="gdHpStrip" hidden></div>
    </div>

    <!-- Compact Discord Invite Popover (In-Duel) -->
    <div class="gd-popover" id="gdHudInvitePopover" hidden>
      <div class="gd-popover-head">
        <span>Пригласить в Discord</span>
        <button type="button" class="gd-z-btn" id="gdHudInviteClose" style="width:24px;height:24px;">${ICONS.close}</button>
      </div>
      <div style="display:flex;gap:6px;">
        <select class="gd-select" id="gdHudDiscordSelect" aria-label="Канал Discord"></select>
        <button type="button" class="gd-btn-sec" id="gdHudDiscordSend" style="height:34px;padding:0 11px;">${ICONS.send}</button>
      </div>
    </div>

    <!-- Photo Zoom Controls (Bottom-Left) -->
    <div class="gd-zoom-dock" id="gdZoomDock" hidden>
      <button type="button" class="gd-z-btn" id="gdZoomOut" title="Уменьшить фото">${ICONS.minus}</button>
      <span class="gd-z-readout" id="gdZoomReadout">1.0×</span>
      <button type="button" class="gd-z-btn" id="gdZoomIn" title="Увеличить фото">${ICONS.plus}</button>
      <button type="button" class="gd-z-btn" id="gdZoomReset" title="Сбросить масштаб 1×">${ICONS.reset}</button>
    </div>

    <!-- Custom 60 FPS Slippy Tile World Mini-Map (Bottom-Right) -->
    <aside class="gd-minimap-shell" id="gdMinimapShell" hidden aria-label="Карта для выбора точки">
      <div class="gd-map-viewport">
        <canvas class="gd-map-canvas" id="gdGuessMapCanvas"></canvas>
        <div class="gd-map-tools-l">
          <button type="button" class="gd-map-icon-btn" id="gdMapZoomIn" title="Приблизить карту">${ICONS.plus}</button>
          <button type="button" class="gd-map-icon-btn" id="gdMapZoomOut" title="Отдалить карту">${ICONS.minus}</button>
        </div>
        <div class="gd-map-tools">
          <button type="button" class="gd-map-icon-btn" id="gdMapStyleBtn" title="Переключить стиль карты">
            ${ICONS.layers}<span id="gdMapStyleLbl">Тёмная</span>
          </button>
          <button type="button" class="gd-map-icon-btn" id="gdMapLockBtn" title="Закрепить увеличенный размер карты">
            ${ICONS.expand}
          </button>
        </div>
      </div>
      <div class="gd-map-action-bar">
        <button type="button" class="gd-btn-primary gd-guess-btn" id="gdConfirmGuessBtn" disabled>
          ${ICONS.pin}
          <span id="gdConfirmGuessText">Кликни на карту, чтобы поставить метку</span>
          <span class="gd-kbd">Space</span>
        </button>
      </div>
    </aside>

    <!-- Round Reveal Overlay -->
    <section class="gd-reveal-layer" id="gdRevealLayer" hidden aria-label="Результат раунда">
      <div class="gd-reveal-map-wrap">
        <canvas class="gd-map-canvas" id="gdRevealMapCanvas"></canvas>
        <div class="gd-reveal-peek" id="gdRevealPeek" title="Нажми, чтобы увеличить фото раунда">
          <img id="gdRevPeekImg" alt="Фото раунда">
          <span class="gd-reveal-peek-tag">Фото раунда</span>
        </div>
        <div class="gd-map-tools" style="top:14px;right:14px;">
          <button type="button" class="gd-map-icon-btn" id="gdRevMapStyleBtn">${ICONS.layers}<span id="gdRevMapStyleLbl">Тёмная</span></button>
          <button type="button" class="gd-map-icon-btn" id="gdRevZoomIn" aria-label="Приблизить карту" title="Приблизить карту">${ICONS.plus}</button>
          <button type="button" class="gd-map-icon-btn" id="gdRevZoomOut" aria-label="Отдалить карту" title="Отдалить карту">${ICONS.minus}</button>
        </div>
      </div>

      <div class="gd-reveal-bar">
        <div>
          <div class="gd-rev-loc-city" id="gdRevCity">—</div>
          <div class="gd-rev-loc-attr" id="gdRevAttr">Wikimedia Commons</div>
        </div>

        <div class="gd-rev-metrics">
          <div class="gd-rev-nums">
            <div class="gd-rev-pts" id="gdRevPts">0 <span>/ 5 000 pts</span></div>
            <div class="gd-rev-dist" id="gdRevDist">—</div>
          </div>
          <div class="gd-rev-bar-track">
            <div class="gd-rev-bar-fill" id="gdRevBarFill" style="width:0%"></div>
          </div>
          <div class="gd-rev-duel-pills" id="gdRevDuelPills" hidden></div>
        </div>

        <div>
          <button type="button" class="gd-btn-primary" id="gdNextRoundBtn">
            <span id="gdNextRoundLbl">Следующий раунд</span>
            ${ICONS.arrowRight}
            <span class="gd-kbd">Space</span>
          </button>
          <div id="gdRevWaitHost" hidden style="font-family:var(--mono);font-size:12px;color:var(--ink-2);">Ждём хоста...</div>
        </div>
      </div>
    </section>

    <!-- Final Results Overlay -->
    <section class="gd-overlay" id="gdFinishOverlay" hidden aria-label="Итоги матча">
      <div class="gd-finish-card">
        <div class="gd-finish-hero">
          <div class="gd-finish-title-row">
            <div class="gd-finish-trophy">${ICONS.trophy}</div>
            <div>
              <h2 class="gd-finish-h2" id="gdFinishTitle">Матч завершён</h2>
              <p class="gd-finish-sub" id="gdFinishSub">Весь мир</p>
            </div>
          </div>
          <div class="gd-finish-kpis">
            <div class="gd-kpi">
              <div class="gd-kpi-lbl" id="gdFinishKpi1Lbl">Итоговый счёт</div>
              <div class="gd-kpi-val" id="gdFinishKpi1Val">0</div>
            </div>
            <div class="gd-kpi">
              <div class="gd-kpi-lbl" id="gdFinishKpi2Lbl">Лучшая метка</div>
              <div class="gd-kpi-val is-cyan" id="gdFinishKpi2Val">—</div>
            </div>
          </div>
        </div>

        <div class="gd-standings" id="gdFinishStandings" hidden></div>

        <div class="gd-table-wrap">
          <table class="gd-table">
            <thead>
              <tr>
                <th>Раунд</th>
                <th>Локация</th>
                <th>Дистанция</th>
                <th>Очки</th>
                <th id="gdFinishThDmg" hidden>Урон</th>
              </tr>
            </thead>
            <tbody id="gdFinishTbody"></tbody>
          </table>
        </div>

        <div class="gd-finish-footer">
          <div class="gd-finish-actions">
            <button type="button" class="gd-btn-primary" id="gdReplayBtn">${ICONS.reset}<span>Сыграть ещё</span></button>
            <button type="button" class="gd-btn-sec" id="gdNewGameBtn">Новая игра</button>
          </div>

          <div class="gd-finish-discord">
            <select class="gd-select" id="gdFinishDiscordSelect" aria-label="Канал Discord"></select>
            <button type="button" class="gd-btn-sec" id="gdFinishDiscordSend">
              ${ICONS.send}
              <span>Запостить результат в Discord</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>

  <div class="gd-toast" id="gdToast" hidden role="status" aria-live="polite"></div>

  <script>window.__GIGA_GEO_BOOT__=${bootPayload};</script>
  <script>${GEO_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
