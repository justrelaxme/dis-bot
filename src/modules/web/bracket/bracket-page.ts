import { escape } from '../render.js';

export interface BracketPageOptions {
  publicBaseUrl?: string | null | undefined;
  initialRoom?: string | undefined;
}

const FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const BRACKET_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#09090c"/><rect x="2" y="2" width="28" height="28" rx="6.5" fill="none" stroke="#ffdb4d" stroke-opacity="0.38" stroke-width="1.5"/><path d="M7 9h6v5h5m-11 9h6v-5h5m0 0h7" fill="none" stroke="#ffdb4d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="25" cy="14" r="2" fill="#38bdf8"/></svg>',
)}`;

function svgIcon(paths: string, size = 15, cls = 'bk-ico'): string {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  bracket: svgIcon(
    '<path d="M4 6h5v5h4"/><path d="M4 18h5v-5h4"/><path d="M13 12h7"/><circle cx="20" cy="12" r="2"/>',
    16,
  ),
  trophy: svgIcon(
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    16,
  ),
  spark: svgIcon(
    '<path d="M12 3l1.7 4.6L18.3 9.3l-4.6 1.7L12 15.6l-1.7-4.6L5.7 9.3l4.6-1.7L12 3Z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z"/>',
    14,
  ),
  users: svgIcon(
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    14,
  ),
  user: svgIcon(
    '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    14,
  ),
  audio: svgIcon(
    '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    13,
  ),
  gamepad: svgIcon(
    '<line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
    14,
  ),
  film: svgIcon(
    '<rect x="2" y="3" width="20" height="18" rx="2"/><line x1="7" y1="3" x2="7" y2="21"/><line x1="17" y1="3" x2="17" y2="21"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7.5" x2="7" y2="7.5"/><line x1="2" y1="16.5" x2="7" y2="16.5"/><line x1="17" y1="7.5" x2="22" y2="7.5"/><line x1="17" y1="16.5" x2="22" y2="16.5"/>',
    14,
  ),
  star: svgIcon(
    '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    14,
  ),
  flame: svgIcon(
    '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    14,
  ),
  sliders: svgIcon(
    '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    14,
  ),
  arrowLeft: svgIcon('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 14),
  close: svgIcon('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 14),
  copy: svgIcon(
    '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    13,
  ),
  send: svgIcon('<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>', 14),
  search: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 14),
  plus: svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 14),
  refresh: svgIcon(
    '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    14,
  ),
  mic: svgIcon(
    '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    13,
  ),
  book: svgIcon(
    '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    13,
  ),
  check: svgIcon('<polyline points="20 6 9 17 4 12"/>', 14),
};

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

const BRACKET_STYLE = `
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
  --gold-soft: rgba(255, 219, 77, 0.11);
  --gold-line: rgba(255, 219, 77, 0.36);
  --rose: #fb7185;
  --rose-soft: rgba(251, 113, 133, 0.12);
  --rose-line: rgba(251, 113, 133, 0.38);
  --cyan: #38bdf8;
  --cyan-soft: rgba(56, 189, 248, 0.12);
  --cyan-line: rgba(56, 189, 248, 0.38);
  --emerald: #34d399;
  --emerald-soft: rgba(52, 211, 153, 0.12);
  --emerald-line: rgba(52, 211, 153, 0.34);
  --violet: #a78bfa;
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
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}
body {
  background:
    radial-gradient(52% 28% at 50% -4%, rgba(255, 219, 77, 0.048), transparent 68%),
    radial-gradient(36% 24% at 14% 12%, rgba(251, 113, 133, 0.028), transparent 64%),
    radial-gradient(36% 24% at 86% 12%, rgba(56, 189, 248, 0.032), transparent 64%),
    var(--bg);
}
a { color: inherit; text-decoration: none; }
button, input, textarea, select { font: inherit; color: inherit; }
.bk-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }
#gigaAiWidgetRoot { display: none !important; }

/* ── Fixed-Slot Resilient Cover Container (Zero Broken Images) ── */
.bk-img-slot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background:
    radial-gradient(circle at 30% 24%, rgba(255, 219, 77, 0.08), transparent 66%),
    linear-gradient(155deg, #161722 0%, #0c0c12 100%);
  border: 1px solid var(--line);
}
.bk-img-slot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.bk-img-slot.is-fb img,
.bk-img-slot img[hidden] {
  display: none !important;
}
.bk-img-slot.is-fb {
  background:
    radial-gradient(circle at 28% 22%, rgba(255, 219, 77, 0.14), transparent 65%),
    linear-gradient(150deg, #1b1c29 0%, #0d0e15 100%);
  border-color: var(--line-hi);
}
.bk-img-slot.is-fb::after {
  content: attr(data-fb);
  font-family: var(--display);
  font-size: clamp(22px, 3vw, 38px);
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--gold);
  text-transform: uppercase;
  user-select: none;
}
.bk-img-slot.is-mini.is-fb::after {
  font-size: 11px;
  letter-spacing: 0.04em;
}

/* ── Unified 52px Topbar ── */
.bk-top {
  position: sticky;
  top: 0;
  z-index: 40;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 clamp(14px, 2.4vw, 28px);
  background: rgba(9, 9, 12, 0.90);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}
.bk-top-l {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.bk-brand {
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
.bk-brand-mark {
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
.bk-brand:hover .bk-brand-mark {
  border-color: var(--gold);
  background: rgba(255, 219, 77, 0.18);
}
.bk-brand-tag {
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
.bk-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}
.bk-nav::-webkit-scrollbar { display: none; }
.bk-nav-link {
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
.bk-nav-link:hover {
  color: var(--ink);
  background: var(--surface-2);
  border-color: var(--line);
}
.bk-nav-link.is-active {
  color: var(--gold);
  background: var(--gold-soft);
  border-color: var(--gold-line);
}

/* ── Main Views Container ── */
.bk-wrap {
  max-width: 1220px;
  margin: 0 auto;
  padding: 16px clamp(14px, 2.2vw, 24px) 24px;
}
.bk-view[hidden] { display: none !important; }

/* ── Lobby View (Fits cleanly in 1280x720 above fold) ── */
.bk-lobby-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
}
.bk-lobby-title h1 {
  margin: 0;
  font-family: var(--display);
  font-size: clamp(22px, 2.3vw, 28px);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: #ffffff;
}
.bk-lobby-title p {
  margin: 3px 0 0;
  font-size: 13px;
  color: var(--ink-2);
}
.bk-nick-box {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 10px;
  border-radius: 9px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
  color: var(--ink-2);
  font-size: 12px;
  flex: 0 0 auto;
}
.bk-nick-input {
  width: 120px;
  border: 0;
  background: transparent;
  outline: none;
  color: var(--ink);
  font-weight: 600;
  font-size: 12.5px;
}

/* ── Lobby Control Bar ── */
.bk-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 12px;
  margin-bottom: 14px;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
}
.bk-seg {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--line);
  gap: 2px;
}
.bk-seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 11px;
  border-radius: 7px;
  border: 0;
  background: transparent;
  color: var(--ink-2);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, color 0.14s;
}
.bk-seg-btn:hover { color: var(--ink); }
.bk-seg-btn.is-active {
  background: var(--surface-3);
  color: var(--gold);
  box-shadow: inset 0 0 0 1px var(--gold-line);
}

.bk-join-inline {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding-left: 8px;
  border-left: 1px solid var(--line);
}
.bk-code-input {
  width: 112px;
  height: 34px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  outline: none;
}
.bk-code-input:focus { border-color: var(--cyan); }

.bk-ai-form {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1 1 280px;
  min-width: 240px;
  padding-left: 8px;
  border-left: 1px solid var(--line);
}
.bk-ai-input {
  flex: 1 1 auto;
  min-width: 0;
  height: 36px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.bk-ai-input:focus {
  border-color: var(--gold);
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.14);
}

/* ── Buttons ── */
.bk-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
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
  transition: border-color 0.15s, background 0.15s, color 0.15s, opacity 0.15s;
}
.bk-btn:hover:not(:disabled) {
  border-color: rgba(255, 255, 255, 0.26);
  background: var(--surface-3);
}
.bk-btn:disabled { opacity: 0.48; cursor: not-allowed; }
.bk-btn-sm { height: 32px; padding: 0 10px; font-size: 12px; border-radius: 8px; }
.bk-btn-gold {
  border-color: var(--gold);
  background: var(--gold);
  color: #0b0b0f;
}
.bk-btn-gold:hover:not(:disabled) {
  border-color: var(--gold-hi);
  background: var(--gold-hi);
  color: #09090c;
}
.bk-btn-cyan {
  border-color: var(--cyan-line);
  background: var(--cyan-soft);
  color: var(--cyan);
}
.bk-btn-cyan:hover:not(:disabled) {
  border-color: var(--cyan);
  background: rgba(56, 189, 248, 0.20);
}
.bk-btn-ghost {
  background: transparent;
  border-color: var(--line);
  color: var(--ink-2);
}
.bk-btn-ghost:hover:not(:disabled) {
  color: var(--ink);
  background: var(--surface-2);
}

/* ── 3x2 Pack Cards Grid ── */
.bk-pack-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.bk-pack-card {
  position: relative;
  display: flex;
  flex-direction: column;
  text-align: left;
  padding: 0;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.bk-pack-card:hover {
  transform: translateY(-2px);
  border-color: var(--gold-line);
  box-shadow: 0 14px 32px -18px rgba(0, 0, 0, 0.85);
}
.bk-pack-card:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.bk-pack-visual {
  position: relative;
  height: 102px;
  width: 100%;
  background:
    radial-gradient(60% 90% at 80% 10%, var(--pack-glow, rgba(255, 219, 77, 0.16)), transparent 72%),
    linear-gradient(145deg, #151621 0%, #0d0d13 100%);
  border-bottom: 1px solid var(--line);
  overflow: hidden;
}
.bk-pack-mosaic {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2px;
  opacity: 0.72;
}
.bk-pack-mosaic img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.bk-pack-visual::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(9, 9, 12, 0.18) 0%, rgba(17, 17, 22, 0.84) 100%);
  pointer-events: none;
}
.bk-pack-badges {
  position: absolute;
  top: 9px;
  left: 10px;
  right: 10px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.bk-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 23px;
  padding: 0 8px;
  border-radius: 6px;
  background: rgba(9, 9, 12, 0.82);
  border: 1px solid var(--line-hi);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ink-2);
  backdrop-filter: blur(8px);
}
.bk-pill-audio {
  color: var(--rose);
  border-color: var(--rose-line);
  background: rgba(20, 10, 14, 0.86);
}
.bk-pill-gold {
  color: var(--gold);
  border-color: var(--gold-line);
  background: rgba(20, 18, 10, 0.88);
}
.bk-pack-icon-center {
  position: absolute;
  left: 12px;
  bottom: 10px;
  z-index: 2;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  background: rgba(9, 9, 12, 0.86);
  border: 1px solid var(--line-hi);
  color: var(--pack-accent, var(--gold));
}
.bk-pack-body {
  padding: 12px 14px 13px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1 1 auto;
}
.bk-pack-title {
  font-family: var(--display);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
}
.bk-pack-desc {
  font-size: 12.2px;
  color: var(--ink-2);
  line-height: 1.42;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.bk-pack-card.is-custom .bk-pack-visual {
  background:
    radial-gradient(60% 90% at 82% 16%, rgba(255, 219, 77, 0.14), transparent 72%),
    repeating-linear-gradient(
      -45deg,
      rgba(255, 255, 255, 0.02) 0px,
      rgba(255, 255, 255, 0.02) 8px,
      transparent 8px,
      transparent 16px
    ),
    #111118;
}

/* ── Arena Stage ── */
.bk-arena-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 12px;
  border-radius: 13px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
}
.bk-arena-hl {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 320px;
}
.bk-arena-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.bk-arena-title {
  font-family: var(--display);
  font-size: 15.5px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bk-arena-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.bk-stage-pill {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--gold);
  padding: 1px 7px;
  border-radius: 5px;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
}
.bk-prog-track {
  width: 128px;
  height: 5px;
  border-radius: 999px;
  background: var(--surface-3);
  overflow: hidden;
}
.bk-prog-fill {
  height: 100%;
  width: 0%;
  background: var(--gold);
  border-radius: 999px;
  transition: width 0.25s ease;
}
.bk-arena-hr {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.bk-room-controls {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.bk-room-controls[hidden] { display: none !important; }
.bk-room-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--cyan-line);
  color: var(--cyan);
  font-family: var(--mono);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}
.bk-online-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--line-hi);
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--ink-2);
}
.bk-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--emerald);
  box-shadow: 0 0 8px rgba(52, 211, 153, 0.7);
}

/* ── Split Duel Stage ── */
.bk-duel-shell {
  position: relative;
}
.bk-duel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-items: stretch;
}
.bk-vs-medallion {
  position: absolute;
  left: 50%;
  top: 44%;
  transform: translate(-50%, -50%);
  z-index: 6;
  width: 60px;
  height: 60px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 35% 30%, #232432 0%, #09090d 72%);
  border: 2px solid var(--gold);
  box-shadow: 0 0 0 6px rgba(9, 9, 12, 0.92), 0 12px 30px rgba(0, 0, 0, 0.75);
  font-family: var(--display);
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--gold);
  pointer-events: none;
  user-select: none;
}

.bk-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background: var(--surface);
  border: 1.5px solid var(--line-hi);
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.bk-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: 3;
}
.bk-card-a::before { background: var(--rose); }
.bk-card-b::before { background: var(--cyan); }
.bk-card:hover {
  transform: scale(1.012);
  border-color: var(--gold-line);
  box-shadow: 0 18px 38px -18px rgba(0, 0, 0, 0.85);
}
.bk-card.is-selected {
  border-color: var(--gold);
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.28), 0 18px 36px -18px rgba(255, 219, 77, 0.25);
}

.bk-card-media {
  position: relative;
  width: 100%;
  background: #0b0b10;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-bottom: 1px solid var(--line);
}
.bk-card-media.aspect-16-9 { height: clamp(210px, 34vh, 305px); }
.bk-card-media.aspect-1-1 { height: clamp(230px, 37vh, 320px); }
.bk-card-media.aspect-2-3 { height: clamp(255px, 41vh, 350px); }

.bk-card-media .bk-img-slot {
  width: 100%;
  height: 100%;
  border: 0;
}
.bk-card-media.aspect-2-3 .bk-img-slot img {
  object-fit: contain;
  background: #0a0a0f;
}
.bk-card-media.aspect-1-1 .bk-img-slot img {
  object-fit: contain;
  background: #0a0a0f;
}

.bk-card-corner {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  background: rgba(9, 9, 12, 0.84);
  border: 1px solid var(--line-hi);
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--ink);
  backdrop-filter: blur(8px);
}
.bk-card-a .bk-card-corner { border-color: var(--rose-line); color: var(--rose); }
.bk-card-b .bk-card-corner { border-color: var(--cyan-line); color: var(--cyan); }

.bk-card-voted-tag {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 4;
  display: none;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  background: var(--gold);
  color: #09090c;
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
}
.bk-card.is-selected .bk-card-voted-tag { display: inline-flex; }

/* ── 44px Circular Audio Preview Button with 30s SVG Progress Ring ── */
.bk-audio-dock {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border-radius: 999px;
  background: rgba(9, 9, 12, 0.88);
  border: 1px solid var(--line-hi);
  backdrop-filter: blur(10px);
}
.bk-audio-dock.is-playing {
  border-color: var(--gold-line);
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.14);
}
.bk-audio-btn {
  position: relative;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--gold);
  display: grid;
  place-items: center;
  cursor: pointer;
  flex: 0 0 auto;
  transition: background 0.15s;
}
.bk-audio-btn:hover { background: var(--surface-3); }
.bk-audio-ring {
  position: absolute;
  inset: 0;
  width: 44px;
  height: 44px;
  transform: rotate(-90deg);
  pointer-events: none;
}
.bk-audio-ring-bg {
  fill: none;
  stroke: rgba(255, 255, 255, 0.14);
  stroke-width: 2.5;
}
.bk-audio-ring-fg {
  fill: none;
  stroke: var(--gold);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-dasharray: 119.38;
  stroke-dashoffset: 119.38;
  transition: stroke-dashoffset 0.12s linear;
}
.bk-audio-time {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--ink-2);
  padding-right: 2px;
}

.bk-card-body {
  padding: 14px 16px 15px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: 1 1 auto;
}
.bk-card-info { min-width: 0; }
.bk-card-name {
  margin: 0;
  font-family: var(--display);
  font-size: clamp(16px, 1.8vw, 20px);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
  line-height: 1.22;
}
.bk-card-sub {
  margin: 3px 0 0;
  font-size: 12.5px;
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bk-pick-btn {
  flex: 0 0 auto;
  height: 36px;
  padding: 0 14px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  color: var(--ink);
  font-family: var(--display);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s, border-color 0.14s, color 0.14s;
}
.bk-card:hover .bk-pick-btn {
  border-color: var(--gold-line);
  background: var(--gold-soft);
  color: var(--gold);
}
.bk-card.is-selected .bk-pick-btn {
  border-color: var(--gold);
  background: var(--gold);
  color: #09090c;
}

[hidden] { display: none !important; }
/* ── Room Vote Bar ── */
.bk-room-bar {
  margin-top: 14px;
  padding: 12px 16px;
  border-radius: 13px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.bk-vote-meter {
  flex: 1 1 320px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.bk-vote-nums {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: var(--mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.bk-vote-a { color: var(--rose); font-weight: 800; }
.bk-vote-b { color: var(--cyan); font-weight: 800; }
.bk-vote-mid { color: var(--ink-2); font-weight: 700; }
.bk-split-bar {
  height: 9px;
  border-radius: 999px;
  background: var(--surface-3);
  overflow: hidden;
  display: flex;
}
.bk-split-a {
  height: 100%;
  background: var(--rose);
  transition: width 0.24s ease;
}
.bk-split-b {
  height: 100%;
  background: var(--cyan);
  transition: width 0.24s ease;
}
.bk-room-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.bk-players-strip {
  margin-top: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.bk-player-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 25px;
  padding: 0 9px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--line);
  font-size: 11.5px;
  color: var(--ink-2);
}
.bk-player-chip.is-voted-a { border-color: var(--rose-line); color: var(--rose); }
.bk-player-chip.is-voted-b { border-color: var(--cyan-line); color: var(--cyan); }
.bk-player-chip.is-host { font-weight: 700; }
.bk-tiebreak-note {
  margin-top: 10px;
  padding: 8px 12px;
  border-radius: 9px;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
  font-size: 12.5px;
  font-weight: 600;
}

/* ── Champion Podium ── */
.bk-podium-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.bk-champ-card {
  position: relative;
  border-radius: 18px;
  background:
    radial-gradient(62% 52% at 50% 0%, rgba(255, 219, 77, 0.14), transparent 70%),
    var(--surface);
  border: 1.5px solid var(--gold-line);
  overflow: hidden;
}
.bk-champ-media {
  position: relative;
  height: clamp(230px, 36vh, 330px);
  background: #0a0a0f;
  border-bottom: 1px solid var(--line);
}
.bk-champ-media .bk-img-slot {
  width: 100%;
  height: 100%;
  border: 0;
}
.bk-champ-media.is-contain .bk-img-slot img { object-fit: contain; }
.bk-champ-body {
  padding: 18px 20px 20px;
}
.bk-champ-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--gold);
  margin-bottom: 6px;
}
.bk-champ-name {
  margin: 0;
  font-family: var(--display);
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 900;
  letter-spacing: -0.03em;
  color: #ffffff;
  line-height: 1.12;
}
.bk-champ-sub {
  margin: 5px 0 0;
  font-size: 13.5px;
  color: var(--ink-2);
}
.bk-podium-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.bk-panel {
  padding: 15px 16px;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
}
.bk-panel-title {
  margin: 0 0 10px;
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--muted);
}
.bk-standings-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bk-stand-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.bk-stand-rank {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  display: grid;
  place-items: center;
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 800;
  background: var(--bg);
  border: 1px solid var(--line-hi);
  color: var(--ink-2);
  flex: 0 0 auto;
}
.bk-stand-thumb {
  width: 38px;
  height: 38px;
  border-radius: 7px;
  flex: 0 0 auto;
}
.bk-stand-info { min-width: 0; }
.bk-stand-name {
  font-family: var(--display);
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bk-stand-meta {
  font-size: 11.5px;
  color: var(--muted);
}
.bk-path-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bk-path-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: var(--ink-2);
  padding: 5px 8px;
  border-radius: 7px;
  background: var(--surface-2);
}
.bk-path-stage {
  font-family: var(--mono);
  font-size: 10.5px;
  color: var(--gold);
  flex: 0 0 auto;
}
.bk-discord-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.bk-select {
  flex: 1 1 170px;
  min-width: 0;
  height: 36px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-size: 12.5px;
  outline: none;
}
.bk-select:focus { border-color: var(--gold); }
.bk-podium-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 14px;
}

/* ── Modals (Bracket Tree, Custom Builder, Discord Invite) ── */
.bk-modal {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: rgba(5, 5, 8, 0.80);
  backdrop-filter: blur(8px);
}
.bk-modal[hidden] { display: none !important; }
.bk-modal-box {
  width: min(1160px, 100%);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--line-hi);
  box-shadow: 0 28px 64px rgba(0, 0, 0, 0.85);
  overflow: hidden;
}
.bk-modal-box.is-narrow { width: min(500px, 100%); }
.bk-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--line);
  background: var(--surface-2);
}
.bk-modal-head h2 {
  margin: 0;
  font-family: var(--display);
  font-size: 15.5px;
  font-weight: 800;
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.bk-modal-body {
  padding: 16px;
  overflow: auto;
  flex: 1 1 auto;
}

/* ── Interactive Knockout Tree ── */
.bk-tree-scroll {
  overflow-x: auto;
  padding-bottom: 8px;
}
.bk-tree-cols {
  display: flex;
  align-items: stretch;
  gap: 24px;
  min-width: max-content;
}
.bk-tree-col {
  width: 214px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bk-tree-col-head {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--bg);
  border: 1px solid var(--line);
  text-align: center;
}
.bk-tree-matches {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  gap: 12px;
}
.bk-tree-match {
  position: relative;
  border-radius: 10px;
  background: var(--bg);
  border: 1px solid var(--line);
  overflow: hidden;
}
.bk-tree-match.is-current {
  border-color: var(--gold);
  box-shadow: 0 0 0 2px rgba(255, 219, 77, 0.18);
}
.bk-tree-slot {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  min-height: 32px;
  font-size: 12px;
  color: var(--ink-2);
}
.bk-tree-slot + .bk-tree-slot { border-top: 1px solid var(--line); }
.bk-tree-slot.is-winner {
  background: var(--gold-soft);
  color: var(--gold);
  font-weight: 700;
}
.bk-tree-slot.is-loser { opacity: 0.44; }
.bk-tree-thumb {
  width: 22px;
  height: 22px;
  border-radius: 4px;
  flex: 0 0 auto;
}
.bk-tree-nm {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bk-tree-score {
  font-family: var(--mono);
  font-size: 10.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

/* ── Custom Builder Modal ── */
.bk-builder-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 16px;
}
.bk-field-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.bk-input {
  flex: 1 1 180px;
  min-width: 0;
  height: 36px;
  padding: 0 11px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-size: 13px;
  outline: none;
}
.bk-input:focus, .bk-textarea:focus { border-color: var(--gold); }
.bk-textarea {
  width: 100%;
  min-height: 76px;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--line-hi);
  background: var(--bg);
  color: var(--ink);
  font-size: 12.5px;
  resize: vertical;
  outline: none;
}
.bk-search-results, .bk-custom-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 300px;
  overflow-y: auto;
  padding-right: 2px;
}
.bk-search-item, .bk-custom-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px 8px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--line);
}
.bk-search-thumb {
  width: 42px;
  height: 34px;
  border-radius: 6px;
  flex: 0 0 auto;
}
.bk-search-info { min-width: 0; flex: 1 1 auto; }
.bk-search-name {
  font-weight: 700;
  font-size: 12.5px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bk-search-sub {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Toast & Loading Overlay ── */
.bk-toast {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 95;
  max-width: 380px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--gold-line);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.72);
  opacity: 0;
  transform: translateY(10px);
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.bk-toast.is-show {
  opacity: 1;
  transform: translateY(0);
}
.bk-toast.is-err {
  border-color: var(--rose-line);
  color: var(--rose);
}
.bk-loading-bar {
  display: none;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 12px;
  border-radius: 11px;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
  font-size: 13px;
  font-weight: 700;
}
.bk-loading-bar.is-show { display: flex; }
@keyframes bkSpin { to { transform: rotate(360deg); } }
.bk-spin {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  border: 2px solid rgba(255, 219, 77, 0.25);
  border-top-color: var(--gold);
  animation: bkSpin 0.75s linear infinite;
  flex: 0 0 auto;
}

@media (max-width: 980px) {
  .bk-pack-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bk-podium-grid, .bk-builder-grid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .bk-pack-grid { grid-template-columns: 1fr; }
  .bk-duel { grid-template-columns: 1fr; gap: 14px; }
  .bk-vs-medallion {
    position: relative;
    left: auto;
    top: auto;
    transform: none;
    margin: -8px auto;
    width: 48px;
    height: 48px;
    font-size: 13px;
  }
  .bk-join-inline, .bk-ai-form { border-left: 0; padding-left: 0; }
  .bk-lobby-head { flex-direction: column; align-items: flex-start; }
}
`;

const BRACKET_CLIENT_SCRIPT = `(function () {
  'use strict';

  var BOOT = window.__GIGA_BRACKET_BOOT__ || {};
  var STORAGE_PID = 'giga_bracket_pid_v1';
  var STORAGE_NAME = 'giga_bracket_name_v1';

  function genId(prefix) {
    var rnd = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    return prefix + '-' + rnd;
  }

  function loadPlayerId() {
    try {
      var v = localStorage.getItem(STORAGE_PID);
      if (v && v.length >= 6) return v;
      var fresh = genId('p');
      localStorage.setItem(STORAGE_PID, fresh);
      return fresh;
    } catch (e) {
      return genId('p');
    }
  }

  function loadPlayerName() {
    try {
      return (localStorage.getItem(STORAGE_NAME) || '').trim() || 'Игрок';
    } catch (e) {
      return 'Игрок';
    }
  }

  function savePlayerName(name) {
    try {
      localStorage.setItem(STORAGE_NAME, name);
    } catch (e) {}
  }

  var state = {
    view: 'lobby', // lobby | arena | podium
    mode: 'solo',  // solo | room
    size: 16,
    playerId: loadPlayerId(),
    playerName: loadPlayerName(),
    packsMeta: [],
    discordChannels: [],
    discordConnected: false,
    defaultChannelId: null,
    // Active tournament (solo or room)
    title: '',
    packId: 'games',
    aspect: '16:9',
    rounds: [],
    currentRoundIndex: 0,
    currentMatchIndex: 0,
    initialContenders: [],
    // Room-only state
    roomCode: null,
    roomState: null,
    sse: null,
    busy: false,
    // Custom builder
    customSize: 8,
    customKind: 'games',
    customItems: [],
    customSearchResults: [],
  };

  // Single audio controller so playing A auto-pauses B and match switch stops audio
  var audioEl = new Audio();
  audioEl.preload = 'none';
  var activeAudioSide = null; // 'a' | 'b' | 'champ' | 'search' | null
  var activeAudioUrl = '';
  var audioRaf = 0;

  var $ = function (id) { return document.getElementById(id); };

  window.__bkImgErr = function (img) {
    if (!img) return;
    img.hidden = true;
    if (img.parentElement) img.parentElement.classList.add('is-fb');
  };

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function monogram(name) {
    var clean = String(name || '?').replace(/[^a-zA-Z0-9а-яА-ЯёЁ ]/g, ' ').trim();
    if (!clean) return 'GB';
    var parts = clean.split(/\\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  var toastTimer = 0;
  function showToast(msg, isErr) {
    var el = $('bkToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-err', Boolean(isErr));
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-show');
    }, 3400);
  }

  function setLoading(text) {
    var bar = $('bkLoadingBar');
    var lbl = $('bkLoadingText');
    if (!bar || !lbl) return;
    if (text) {
      lbl.textContent = text;
      bar.classList.add('is-show');
    } else {
      bar.classList.remove('is-show');
    }
  }

  function stopAudio() {
    try {
      audioEl.pause();
      audioEl.currentTime = 0;
    } catch (e) {}
    if (audioRaf) {
      cancelAnimationFrame(audioRaf);
      audioRaf = 0;
    }
    activeAudioSide = null;
    activeAudioUrl = '';
    updateAudioRings();
  }

  function formatSec(sec) {
    var s = Math.max(0, Math.ceil(sec));
    return '0:' + (s < 10 ? '0' + s : String(s));
  }

  function playSvg() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7 4 20 12 7 20 7 4"/></svg>';
  }

  function pauseSvg() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
  }

  function updateAudioRings() {
    var docks = document.querySelectorAll('[data-audio-dock]');
    var dur = audioEl.duration && isFinite(audioEl.duration) ? audioEl.duration : 30;
    var cur = audioEl.currentTime || 0;
    var pct = Math.max(0, Math.min(1, cur / Math.max(1, dur)));
    var circ = 119.38;

    for (var i = 0; i < docks.length; i++) {
      var dock = docks[i];
      var side = dock.getAttribute('data-audio-dock');
      var url = dock.getAttribute('data-audio-url') || '';
      var isThis = activeAudioSide === side && activeAudioUrl === url && !audioEl.paused;
      dock.classList.toggle('is-playing', isThis);
      var iconWrap = dock.querySelector('[data-audio-icon]');
      if (iconWrap) iconWrap.innerHTML = isThis ? pauseSvg() : playSvg();
      var ring = dock.querySelector('.bk-audio-ring-fg');
      if (ring) ring.style.strokeDashoffset = isThis ? String(circ * (1 - pct)) : String(circ);
      var tEl = dock.querySelector('.bk-audio-time');
      if (tEl) tEl.textContent = isThis ? formatSec(Math.max(0, dur - cur)) : '0:30';
    }
  }

  function tickAudioLoop() {
    if (!audioEl.paused && activeAudioSide) {
      updateAudioRings();
      audioRaf = requestAnimationFrame(tickAudioLoop);
    } else {
      audioRaf = 0;
      updateAudioRings();
    }
  }

  audioEl.addEventListener('ended', function () {
    stopAudio();
  });
  audioEl.addEventListener('error', function () {
    if (activeAudioSide) {
      showToast('Не удалось воспроизвести 30-сек превью этого трека.', true);
      stopAudio();
    }
  });

  function toggleAudio(side, url) {
    if (!url) return;
    if (activeAudioSide === side && activeAudioUrl === url && !audioEl.paused) {
      stopAudio();
      return;
    }
    stopAudio();
    activeAudioSide = side;
    activeAudioUrl = url;
    audioEl.src = url;
    audioEl.currentTime = 0;
    var p = audioEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        showToast('Браузер заблокировал воспроизведение — нажми ещё раз.', true);
        stopAudio();
      });
    }
    tickAudioLoop();
  }

  function setView(viewName) {
    if (viewName !== 'arena') stopAudio();
    state.view = viewName;
    $('bkViewLobby').hidden = viewName !== 'lobby';
    $('bkViewArena').hidden = viewName !== 'arena';
    $('bkViewPodium').hidden = viewName !== 'podium';
  }

  function closeSse() {
    if (state.sse) {
      try { state.sse.close(); } catch (e) {}
      state.sse = null;
    }
  }

  function updateUrlRoom(code) {
    try {
      var u = new URL(window.location.href);
      if (code) u.searchParams.set('room', code);
      else u.searchParams.delete('room');
      window.history.replaceState({}, '', u.pathname + u.search);
    } catch (e) {}
  }

  // ── Client-side Solo Bracket Engine ──

  function roundLabelForCount(cnt) {
    if (cnt <= 1) return 'Финал';
    if (cnt === 2) return '1/2 финала';
    if (cnt === 4) return '1/4 финала';
    if (cnt === 8) return '1/8 финала';
    return '1/' + cnt + ' финала';
  }

  function shuffleLocal(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function buildSoloRounds(contenders) {
    var len = contenders.length;
    var size = len >= 32 ? 32 : len >= 16 ? 16 : len >= 8 ? 8 : 4;
    var list = contenders.slice(0, size);
    while (list.length < size) {
      list.push({ id: 'pad-' + (list.length + 1), name: 'Участник #' + (list.length + 1), aspect: state.aspect });
    }
    var totalRounds = Math.round(Math.log2(size));
    var rounds = [];
    for (var r = 0; r < totalRounds; r++) {
      var matchCount = size / Math.pow(2, r + 1);
      var matches = [];
      for (var m = 0; m < matchCount; m++) {
        matches.push({
          id: 'r' + r + 'm' + m,
          roundIndex: r,
          matchIndex: m,
          a: r === 0 ? list[m * 2] : null,
          b: r === 0 ? list[m * 2 + 1] : null,
          winnerId: null,
          votesA: 0,
          votesB: 0,
        });
      }
      rounds.push({ roundIndex: r, label: roundLabelForCount(matchCount), matches: matches });
    }
    return rounds;
  }

  function findNextOpen(rounds) {
    for (var r = 0; r < rounds.length; r++) {
      var ms = rounds[r].matches;
      for (var m = 0; m < ms.length; m++) {
        if (!ms[m].winnerId && ms[m].a && ms[m].b) {
          return { roundIndex: r, matchIndex: m };
        }
      }
    }
    return null;
  }

  function startSoloTournament(pack) {
    closeSse();
    state.roomCode = null;
    state.roomState = null;
    updateUrlRoom(null);

    state.title = pack.title || 'Турнир Giga Bracket';
    state.packId = pack.id || 'custom';
    state.aspect = pack.aspect || '16:9';
    state.initialContenders = (pack.contenders || []).slice();
    state.rounds = buildSoloRounds(state.initialContenders);
    state.currentRoundIndex = 0;
    state.currentMatchIndex = 0;
    setView('arena');
    renderArena();
  }

  function soloPickWinner(side) {
    var round = state.rounds[state.currentRoundIndex];
    if (!round) return;
    var match = round.matches[state.currentMatchIndex];
    if (!match || !match.a || !match.b || match.winnerId) return;

    stopAudio();
    var winner = side === 'a' ? match.a : match.b;
    match.winnerId = winner.id;
    match.votesA = side === 'a' ? 1 : 0;
    match.votesB = side === 'b' ? 1 : 0;

    var nextRound = state.rounds[state.currentRoundIndex + 1];
    if (nextRound) {
      var target = nextRound.matches[Math.floor(state.currentMatchIndex / 2)];
      if (target) {
        if (state.currentMatchIndex % 2 === 0) target.a = winner;
        else target.b = winner;
      }
    }

    var nextOpen = findNextOpen(state.rounds);
    if (nextOpen) {
      state.currentRoundIndex = nextOpen.roundIndex;
      state.currentMatchIndex = nextOpen.matchIndex;
      renderArena();
    } else {
      setView('podium');
      renderPodium();
    }
  }

  // ── Multiplayer Room API & SSE ──

  async function apiJson(url, opts) {
    var res = await fetch(url, opts);
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || ('Ошибка запроса (' + res.status + ')'));
    }
    return data;
  }

  function applyRoomState(rs) {
    var prevKey = state.roomState
      ? (state.roomState.currentRoundIndex + ':' + state.roomState.currentMatchIndex + ':' + state.roomState.phase)
      : '';
    var nextKey = rs.currentRoundIndex + ':' + rs.currentMatchIndex + ':' + rs.phase;
    if (prevKey && prevKey !== nextKey) {
      stopAudio();
    }

    state.roomCode = rs.code;
    state.roomState = rs;
    state.title = rs.title;
    state.packId = rs.packId;
    state.aspect = rs.aspect || '16:9';
    state.rounds = rs.rounds || [];
    state.currentRoundIndex = rs.currentRoundIndex || 0;
    state.currentMatchIndex = rs.currentMatchIndex || 0;

    if (rs.phase === 'finished') {
      setView('podium');
      renderPodium();
    } else {
      setView('arena');
      renderArena();
    }
    if (!$('bkTreeModal').hidden) {
      renderBracketTree();
    }
  }

  function connectRoomSse(code) {
    closeSse();
    var url = '/api/bracket/rooms/' + encodeURIComponent(code) + '/events?playerId=' + encodeURIComponent(state.playerId);
    var es = new EventSource(url);
    state.sse = es;

    var onPayload = function (ev) {
      try {
        var rs = JSON.parse(ev.data);
        if (rs && rs.code) applyRoomState(rs);
      } catch (e) {}
    };
    es.addEventListener('init', onPayload);
    es.addEventListener('state', onPayload);
  }

  async function createAndEnterRoom(payload) {
    setLoading('Создаём живую комнату...');
    try {
      var body = Object.assign({}, payload, {
        playerId: state.playerId,
        playerName: state.playerName,
      });
      var data = await apiJson('/api/bracket/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      updateUrlRoom(data.code);
      applyRoomState(data.state);
      connectRoomSse(data.code);
      showToast('Комната ' + data.code + ' создана — скопируй ссылку для друзей!');
    } catch (err) {
      showToast(err.message || 'Не удалось создать комнату.', true);
    } finally {
      setLoading('');
    }
  }

  async function joinRoomByCode(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      showToast('Введи код комнаты, например BRK-A7K2.', true);
      return;
    }
    setLoading('Подключаемся к комнате ' + code + '...');
    try {
      var data = await apiJson('/api/bracket/rooms/' + encodeURIComponent(code) + '/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: state.playerId, name: state.playerName }),
      });
      updateUrlRoom(data.state.code);
      applyRoomState(data.state);
      connectRoomSse(data.state.code);
      showToast('Подключено к комнате ' + data.state.code);
    } catch (err) {
      showToast(err.message || 'Комната не найдена.', true);
      updateUrlRoom(null);
    } finally {
      setLoading('');
    }
  }

  async function voteInRoom(side) {
    if (!state.roomCode) return;
    try {
      var data = await apiJson('/api/bracket/rooms/' + encodeURIComponent(state.roomCode) + '/vote', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: state.playerId, side: side, name: state.playerName }),
      });
      applyRoomState(data.state);
    } catch (err) {
      showToast(err.message || 'Не удалось отправить голос.', true);
    }
  }

  async function advanceRoomMatch() {
    if (!state.roomCode) return;
    try {
      var data = await apiJson('/api/bracket/rooms/' + encodeURIComponent(state.roomCode) + '/advance', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: state.playerId }),
      });
      applyRoomState(data.state);
    } catch (err) {
      showToast(err.message || 'Не удалось зафиксировать раунд.', true);
    }
  }

  async function restartCurrentTournament() {
    if (state.roomCode) {
      try {
        var data = await apiJson('/api/bracket/rooms/' + encodeURIComponent(state.roomCode) + '/restart', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ playerId: state.playerId, reshuffle: true }),
        });
        applyRoomState(data.state);
        showToast('Сетка перемешана — новый забег!');
      } catch (err) {
        showToast(err.message || 'Не удалось перезапустить комнату.', true);
      }
      return;
    }
    if (state.initialContenders.length >= 4) {
      startSoloTournament({
        id: state.packId,
        title: state.title,
        aspect: state.aspect,
        contenders: shuffleLocal(state.initialContenders),
      });
    } else {
      setView('lobby');
    }
  }

  // ── Pack Launching ──

  async function launchCuratedPack(packId) {
    if (state.busy) return;
    state.busy = true;
    setLoading('Загружаем обложки и превью...');
    try {
      if (state.mode === 'room') {
        await createAndEnterRoom({ packId: packId, size: state.size });
      } else {
        var data = await apiJson('/api/bracket/packs/' + encodeURIComponent(packId) + '?size=' + state.size);
        startSoloTournament(data.pack);
      }
      loadPacksMeta();
    } catch (err) {
      showToast(err.message || 'Не удалось загрузить пак.', true);
    } finally {
      state.busy = false;
      setLoading('');
    }
  }

  async function launchAiTopic(topic) {
    var clean = String(topic || '').trim();
    if (clean.length < 2) {
      showToast('Введи любую тему для ИИ-турнира.', true);
      return;
    }
    if (state.busy) return;
    state.busy = true;
    setLoading('Gemini собирает участников и обложки по теме «' + clean + '»...');
    try {
      var data = await apiJson('/api/bracket/ai-pack', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ topic: clean, size: state.size }),
      });
      var pack = data.pack;
      if (state.mode === 'room') {
        await createAndEnterRoom({
          title: pack.title,
          packId: 'custom',
          aspect: pack.aspect,
          contenders: pack.contenders,
        });
      } else {
        startSoloTournament(pack);
      }
      showToast('Сетка готова (' + pack.contenders.length + ' уч.)');
    } catch (err) {
      showToast(err.message || 'Ошибка ИИ-генерации.', true);
    } finally {
      state.busy = false;
      setLoading('');
    }
  }

  // ── Rendering: Arena ──

  function aspectClass(aspect) {
    if (aspect === '1:1') return 'aspect-1-1';
    if (aspect === '2:3') return 'aspect-2-3';
    return 'aspect-16-9';
  }

  function buildCoverHtml(item, extraCls) {
    var fb = escHtml(monogram(item && item.name));
    var url = item && item.imageUrl ? String(item.imageUrl) : '';
    var cls = 'bk-img-slot ' + (extraCls || '') + (url ? '' : ' is-fb');
    var imgTag = url
      ? '<img src="' + escHtml(url) + '" alt="' + escHtml(item.name) + '" loading="eager" decoding="async" onerror="window.__bkImgErr(this)">'
      : '';
    return '<div class="' + cls + '" data-fb="' + fb + '">' + imgTag + '</div>';
  }

  function buildAudioDockHtml(side, url) {
    if (!url) return '';
    return (
      '<div class="bk-audio-dock" data-audio-dock="' + side + '" data-audio-url="' + escHtml(url) + '">' +
        '<button type="button" class="bk-audio-btn" data-audio-toggle="' + side + '" data-audio-url="' + escHtml(url) + '" title="Слушать 30 сек превью">' +
          '<svg class="bk-audio-ring" viewBox="0 0 44 44" aria-hidden="true">' +
            '<circle class="bk-audio-ring-bg" cx="22" cy="22" r="19"/>' +
            '<circle class="bk-audio-ring-fg" cx="22" cy="22" r="19"/>' +
          '</svg>' +
          '<span data-audio-icon>' + playSvg() + '</span>' +
        '</button>' +
        '<span class="bk-audio-time">0:30</span>' +
      '</div>'
    );
  }

  function countMatchesProgress() {
    var total = 0;
    var done = 0;
    for (var r = 0; r < state.rounds.length; r++) {
      var ms = state.rounds[r].matches;
      for (var m = 0; m < ms.length; m++) {
        total += 1;
        if (ms[m].winnerId) done += 1;
      }
    }
    return { total: total, done: done };
  }

  function renderArena() {
    var round = state.rounds[state.currentRoundIndex];
    var match = round ? round.matches[state.currentMatchIndex] : null;
    if (!round || !match || !match.a || !match.b) return;

    var prog = countMatchesProgress();
    $('bkArenaTitle').textContent = state.title;
    $('bkStagePill').textContent =
      round.label + ' · Матч ' + (state.currentMatchIndex + 1) + ' из ' + round.matches.length;
    var pct = prog.total > 0 ? Math.round((prog.done / prog.total) * 100) : 0;
    $('bkProgFill').style.width = pct + '%';

    var isRoom = Boolean(state.roomCode && state.roomState);
    $('bkRoomControls').hidden = !isRoom;
    $('bkRoomBar').hidden = !isRoom;
    $('bkPlayersStrip').hidden = !isRoom;

    var myVote = null;
    if (isRoom) {
      var rs = state.roomState;
      $('bkRoomCodeLabel').textContent = rs.code;
      var online = 0;
      var voted = 0;
      for (var i = 0; i < rs.players.length; i++) {
        var pl = rs.players[i];
        if (pl.connected) online += 1;
        if (pl.votedSide) voted += 1;
        if (pl.playerId === state.playerId) myVote = pl.votedSide;
      }
      $('bkOnlineCount').textContent = String(Math.max(1, online));

      var vA = match.votesA || 0;
      var vB = match.votesB || 0;
      var vSum = vA + vB;
      var pctA = vSum > 0 ? Math.round((vA / vSum) * 100) : 50;
      var pctB = vSum > 0 ? (100 - pctA) : 50;

      $('bkVoteLabelA').textContent = 'A: ' + vA + ' (' + pctA + '%)';
      $('bkVoteLabelB').textContent = 'B: ' + vB + ' (' + pctB + '%)';
      $('bkVoteSummary').textContent = 'Проголосовали: ' + voted + ' / ' + Math.max(1, online);
      $('bkSplitA').style.width = (vSum > 0 ? pctA : 50) + '%';
      $('bkSplitB').style.width = (vSum > 0 ? pctB : 50) + '%';

      var isHost = rs.hostId === state.playerId;
      var hostConnected = false;
      var allOnlineVoted = online > 0;
      for (var j = 0; j < rs.players.length; j++) {
        if (rs.players[j].playerId === rs.hostId && rs.players[j].connected) hostConnected = true;
        if (rs.players[j].connected && !rs.players[j].votedSide) allOnlineVoted = false;
      }
      var canAdvance = isHost || allOnlineVoted || !hostConnected;
      var advBtn = $('bkAdvanceBtn');
      advBtn.disabled = !canAdvance;
      advBtn.textContent =
        prog.done + 1 >= prog.total ? 'Определить чемпиона' : 'Зафиксировать раунд';

      var tieEl = $('bkTiebreakNote');
      if (rs.lastTiebreakNote) {
        tieEl.textContent = rs.lastTiebreakNote;
        tieEl.hidden = false;
      } else {
        tieEl.hidden = true;
      }

      var stripHtml = '';
      for (var k = 0; k < rs.players.length; k++) {
        var p = rs.players[k];
        var cls = 'bk-player-chip' + (p.isHost ? ' is-host' : '') + (p.votedSide === 'a' ? ' is-voted-a' : p.votedSide === 'b' ? ' is-voted-b' : '');
        var suffix = p.votedSide ? (' · ' + p.votedSide.toUpperCase()) : '';
        stripHtml += '<span class="' + cls + '">' + escHtml(p.name) + (p.isHost ? ' (хост)' : '') + suffix + '</span>';
      }
      $('bkPlayersStrip').innerHTML = stripHtml;
    } else {
      $('bkTiebreakNote').hidden = true;
    }

    renderDuelCard('a', match.a, myVote === 'a', isRoom);
    renderDuelCard('b', match.b, myVote === 'b', isRoom);
    updateAudioRings();
  }

  function renderDuelCard(side, item, isSelected, isRoom) {
    var card = $(side === 'a' ? 'bkCardA' : 'bkCardB');
    if (!card) return;
    card.classList.toggle('is-selected', Boolean(isSelected));
    var asp = item.aspect || state.aspect || '16:9';
    var keyHint = side === 'a' ? 'A · 1 / ←' : 'B · 2 / →';
    var actionLabel = isRoom ? (isSelected ? 'Ваш голос' : 'Голосовать') : 'Выбрать';

    card.innerHTML =
      '<div class="bk-card-media ' + aspectClass(asp) + '">' +
        '<span class="bk-card-corner">' + keyHint + '</span>' +
        '<span class="bk-card-voted-tag">Выбрано</span>' +
        buildCoverHtml(item, '') +
        buildAudioDockHtml(side, item.audioPreviewUrl || '') +
      '</div>' +
      '<div class="bk-card-body">' +
        '<div class="bk-card-info">' +
          '<h3 class="bk-card-name">' + escHtml(item.name) + '</h3>' +
          '<p class="bk-card-sub">' + escHtml(item.subtitle || (side === 'a' ? 'Претендент A' : 'Претендент B')) + '</p>' +
        '</div>' +
        '<span class="bk-pick-btn">' + actionLabel + '</span>' +
      '</div>';
  }

  // ── Rendering: Knockout Tree Modal ──

  function renderBracketTree() {
    var host = $('bkTreeBody');
    if (!host) return;
    var colsHtml = '';
    for (var r = 0; r < state.rounds.length; r++) {
      var round = state.rounds[r];
      var matchesHtml = '';
      for (var m = 0; m < round.matches.length; m++) {
        var mt = round.matches[m];
        var isCur =
          state.view === 'arena' &&
          r === state.currentRoundIndex &&
          m === state.currentMatchIndex &&
          !mt.winnerId;
        var slotHtml = function (c, votes) {
          if (!c) {
            return '<div class="bk-tree-slot"><span class="bk-tree-nm" style="color:var(--muted)">Ожидание...</span></div>';
          }
          var cls = 'bk-tree-slot';
          if (mt.winnerId) {
            cls += mt.winnerId === c.id ? ' is-winner' : ' is-loser';
          }
          var score = mt.votesA + mt.votesB > 0 && state.roomCode ? '<span class="bk-tree-score">' + votes + '</span>' : '';
          return (
            '<div class="' + cls + '">' +
              buildCoverHtml(c, 'bk-tree-thumb is-mini') +
              '<span class="bk-tree-nm">' + escHtml(c.name) + '</span>' +
              score +
            '</div>'
          );
        };
        matchesHtml +=
          '<div class="bk-tree-match' + (isCur ? ' is-current' : '') + '">' +
            slotHtml(mt.a, mt.votesA || 0) +
            slotHtml(mt.b, mt.votesB || 0) +
          '</div>';
      }
      colsHtml +=
        '<div class="bk-tree-col">' +
          '<div class="bk-tree-col-head">' + escHtml(round.label) + '</div>' +
          '<div class="bk-tree-matches">' + matchesHtml + '</div>' +
        '</div>';
    }
    host.innerHTML = '<div class="bk-tree-scroll"><div class="bk-tree-cols">' + colsHtml + '</div></div>';
  }

  // ── Rendering: Champion Podium ──

  function computePodiumData() {
    var finalRound = state.rounds[state.rounds.length - 1];
    var finalMatch = finalRound && finalRound.matches[0];
    if (!finalMatch || !finalMatch.winnerId || !finalMatch.a || !finalMatch.b) return null;

    var champion = finalMatch.winnerId === finalMatch.a.id ? finalMatch.a : finalMatch.b;
    var runnerUp = finalMatch.winnerId === finalMatch.a.id ? finalMatch.b : finalMatch.a;
    var semis = [];
    var semiRound = state.rounds[state.rounds.length - 2];
    if (semiRound) {
      for (var i = 0; i < semiRound.matches.length; i++) {
        var sm = semiRound.matches[i];
        if (!sm.winnerId || !sm.a || !sm.b) continue;
        var loser = sm.winnerId === sm.a.id ? sm.b : sm.a;
        if (loser.id !== champion.id && loser.id !== runnerUp.id) semis.push(loser);
      }
    }

    var path = [];
    var totalMatches = 0;
    for (var r = 0; r < state.rounds.length; r++) {
      var rnd = state.rounds[r];
      for (var m = 0; m < rnd.matches.length; m++) {
        var mt = rnd.matches[m];
        totalMatches += 1;
        if (mt.winnerId === champion.id && mt.a && mt.b) {
          var beaten = mt.a.id === champion.id ? mt.b : mt.a;
          path.push({ stage: rnd.label, opponent: beaten.name });
        }
      }
    }

    return { champion: champion, runnerUp: runnerUp, semifinalists: semis, path: path, totalMatches: totalMatches };
  }

  function renderPodium() {
    var pod = computePodiumData();
    if (!pod) return;
    var c = pod.champion;
    var asp = c.aspect || state.aspect || '16:9';

    var mediaEl = $('bkChampMedia');
    mediaEl.className = 'bk-champ-media' + (asp !== '16:9' ? ' is-contain' : '');
    mediaEl.innerHTML = buildCoverHtml(c, '') + buildAudioDockHtml('champ', c.audioPreviewUrl || '');

    $('bkChampTitle').textContent = c.name;
    $('bkChampSub').textContent = (c.subtitle ? c.subtitle + ' · ' : '') + state.title;

    var standHtml =
      '<div class="bk-stand-row">' +
        '<span class="bk-stand-rank">2</span>' +
        buildCoverHtml(pod.runnerUp, 'bk-stand-thumb is-mini') +
        '<div class="bk-stand-info">' +
          '<div class="bk-stand-name">' + escHtml(pod.runnerUp.name) + '</div>' +
          '<div class="bk-stand-meta">Финалист · 2 место</div>' +
        '</div>' +
      '</div>';

    for (var i = 0; i < pod.semifinalists.length; i++) {
      var sf = pod.semifinalists[i];
      standHtml +=
        '<div class="bk-stand-row">' +
          '<span class="bk-stand-rank">3-4</span>' +
          buildCoverHtml(sf, 'bk-stand-thumb is-mini') +
          '<div class="bk-stand-info">' +
            '<div class="bk-stand-name">' + escHtml(sf.name) + '</div>' +
            '<div class="bk-stand-meta">Полуфиналист</div>' +
          '</div>' +
        '</div>';
    }
    $('bkStandingsList').innerHTML = standHtml;

    var pathHtml = '';
    for (var j = 0; j < pod.path.length; j++) {
      pathHtml +=
        '<div class="bk-path-item">' +
          '<span>Победа над: <strong>' + escHtml(pod.path[j].opponent) + '</strong></span>' +
          '<span class="bk-path-stage">' + escHtml(pod.path[j].stage) + '</span>' +
        '</div>';
    }
    $('bkChampPath').innerHTML = pathHtml;
    updateAudioRings();
  }

  // ── Pack Cards Mosaic Upgrade ──

  async function loadPacksMeta() {
    try {
      var data = await apiJson('/api/bracket/packs');
      state.packsMeta = data.packs || [];
      for (var i = 0; i < state.packsMeta.length; i++) {
        var pk = state.packsMeta[i];
        var mosaic = document.querySelector('[data-pack-mosaic="' + pk.id + '"]');
        if (!mosaic || !pk.previewImages || pk.previewImages.length === 0) continue;
        var html = '';
        for (var j = 0; j < pk.previewImages.length && j < 4; j++) {
          html += '<img src="' + escHtml(pk.previewImages[j]) + '" alt="" loading="lazy" decoding="async" onerror="this.hidden=true">';
        }
        mosaic.innerHTML = html;
      }
    } catch (e) {}
  }

  // ── Discord Channels & Sharing ──

  async function loadDiscordChannels() {
    try {
      var data = await apiJson('/api/bracket/discord-channels');
      state.discordChannels = data.channels || [];
      state.discordConnected = Boolean(data.connected);
      state.defaultChannelId = data.defaultChannelId || null;
      populateChannelSelect($('bkDiscordSelect'));
      populateChannelSelect($('bkInviteDiscordSelect'));
    } catch (e) {}
  }

  function populateChannelSelect(sel) {
    if (!sel) return;
    if (!state.discordConnected || state.discordChannels.length === 0) {
      sel.innerHTML = '<option value="">Discord-бот не подключён</option>';
      sel.disabled = true;
      return;
    }
    sel.disabled = false;
    var html = '';
    for (var i = 0; i < state.discordChannels.length; i++) {
      var ch = state.discordChannels[i];
      var lbl = '#' + ch.name + (ch.category ? ' (' + ch.category + ')' : '');
      var selected = state.defaultChannelId && ch.id === state.defaultChannelId ? ' selected' : '';
      html += '<option value="' + escHtml(ch.id) + '"' + selected + '>' + escHtml(lbl) + '</option>';
    }
    sel.innerHTML = html;
  }

  async function shareChampionToDiscord() {
    var pod = computePodiumData();
    if (!pod) return;
    var btn = $('bkShareChampBtn');
    btn.disabled = true;
    try {
      var sel = $('bkDiscordSelect');
      var res = await apiJson('/api/bracket/share-discord', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'champion',
          channelId: sel && sel.value ? sel.value : null,
          title: state.title,
          championName: pod.champion.name,
          championSubtitle: pod.champion.subtitle || undefined,
          championImageUrl: pod.champion.imageUrl || undefined,
          runnerUpName: pod.runnerUp.name,
          semifinalists: pod.semifinalists.map(function (s) { return s.name; }),
          totalMatches: pod.totalMatches,
          roomCode: state.roomCode || undefined,
        }),
      });
      showToast('Чемпион опубликован в #' + res.channelName);
    } catch (err) {
      showToast(err.message || 'Ошибка отправки в Discord.', true);
    } finally {
      btn.disabled = false;
    }
  }

  async function shareRoomInviteToDiscord() {
    if (!state.roomCode || !state.roomState) return;
    var btn = $('bkSendInviteDiscordBtn');
    btn.disabled = true;
    try {
      var sel = $('bkInviteDiscordSelect');
      var res = await apiJson('/api/bracket/share-discord', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'room_invite',
          channelId: sel && sel.value ? sel.value : null,
          roomCode: state.roomCode,
          title: state.roomState.title,
          size: state.roomState.size,
          playersCount: Math.max(1, state.roomState.players.length),
        }),
      });
      $('bkInviteModal').hidden = true;
      showToast('Инвайт в комнату отправлен в #' + res.channelName);
    } catch (err) {
      showToast(err.message || 'Ошибка отправки в Discord.', true);
    } finally {
      btn.disabled = false;
    }
  }

  // ── Custom Contender Builder ──

  function renderCustomList() {
    var listEl = $('bkCustomList');
    $('bkCustomCount').textContent = state.customItems.length + ' / ' + state.customSize;
    var html = '';
    for (var i = 0; i < state.customItems.length; i++) {
      var it = state.customItems[i];
      html +=
        '<div class="bk-custom-item">' +
          buildCoverHtml(it, 'bk-search-thumb is-mini') +
          '<div class="bk-search-info">' +
            '<div class="bk-search-name">' + escHtml(it.name) + '</div>' +
            '<div class="bk-search-sub">' + escHtml(it.subtitle || (it.audioPreviewUrl ? '30s аудио' : 'Свой участник')) + '</div>' +
          '</div>' +
          '<button type="button" class="bk-btn bk-btn-sm bk-btn-ghost" data-custom-del="' + i + '">Убрать</button>' +
        '</div>';
    }
    if (!html) {
      html = '<div style="font-size:12.5px;color:var(--muted);padding:12px 4px">Добавь участников через живой поиск обложек слева или списком построчно.</div>';
    }
    listEl.innerHTML = html;
    var ready = state.customItems.length >= 4;
    $('bkCustomStartSolo').disabled = !ready;
    $('bkCustomStartRoom').disabled = !ready;
  }

  function renderMediaSearchResults() {
    var host = $('bkMediaResults');
    if (state.customSearchResults.length === 0) {
      host.innerHTML = '<div style="font-size:12.5px;color:var(--muted);padding:8px 2px">Введи запрос и нажми «Найти» — подтянутся обложки (и 30с превью для музыки).</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < state.customSearchResults.length; i++) {
      var it = state.customSearchResults[i];
      html +=
        '<div class="bk-search-item">' +
          buildCoverHtml(it, 'bk-search-thumb is-mini') +
          '<div class="bk-search-info">' +
            '<div class="bk-search-name">' + escHtml(it.name) + '</div>' +
            '<div class="bk-search-sub">' + escHtml((it.subtitle || it.source) + (it.audioPreviewUrl ? ' · 30s аудио' : '')) + '</div>' +
          '</div>' +
          '<button type="button" class="bk-btn bk-btn-sm bk-btn-gold" data-media-add="' + i + '">+ Добавить</button>' +
        '</div>';
    }
    host.innerHTML = html;
  }

  async function runMediaSearch() {
    var q = ($('bkMediaQuery').value || '').trim();
    if (q.length < 2) return;
    var btn = $('bkMediaSearchBtn');
    btn.disabled = true;
    try {
      var url = '/api/bracket/media-search?q=' + encodeURIComponent(q) + '&kind=' + encodeURIComponent(state.customKind);
      var data = await apiJson(url);
      state.customSearchResults = data.items || [];
      renderMediaSearchResults();
    } catch (err) {
      showToast('Поиск медиа временно недоступен.', true);
    } finally {
      btn.disabled = false;
    }
  }

  function addCustomItem(item) {
    if (state.customItems.length >= state.customSize) {
      showToast('Достигнут лимит сетки (' + state.customSize + ' уч.).', true);
      return;
    }
    state.customItems.push({
      id: genId('c'),
      name: String(item.name || '').trim().slice(0, 84),
      subtitle: item.subtitle ? String(item.subtitle).trim().slice(0, 84) : undefined,
      imageUrl: item.imageUrl || undefined,
      audioPreviewUrl: item.audioPreviewUrl || undefined,
      aspect: item.aspect || '16:9',
    });
    renderCustomList();
  }

  function addBulkCustomLines() {
    var raw = ($('bkCustomBulk').value || '').trim();
    if (!raw) return;
    var lines = raw.split(/\\r?\\n/);
    var added = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      if (state.customItems.length >= state.customSize) break;
      addCustomItem({ name: line, aspect: '16:9' });
      added += 1;
    }
    $('bkCustomBulk').value = '';
    if (added > 0) showToast('Добавлено участников: ' + added);
  }

  function launchCustomBracket(asRoom) {
    if (state.customItems.length < 4) {
      showToast('Нужно минимум 4 участника (оптимально 8, 16 или 32).', true);
      return;
    }
    var title = ($('bkCustomTitle').value || '').trim() || 'Свой турнир Giga Bracket';
    var aspect = state.customItems[0].aspect || '16:9';
    var list = shuffleLocal(state.customItems);
    $('bkBuilderModal').hidden = true;

    if (asRoom) {
      createAndEnterRoom({
        title: title,
        packId: 'custom',
        aspect: aspect,
        contenders: list,
      });
    } else {
      startSoloTournament({
        id: 'custom',
        title: title,
        aspect: aspect,
        contenders: list,
      });
    }
  }

  // ── Event Binding ──

  function bindEvents() {
    var nickInput = $('bkNickInput');
    nickInput.value = state.playerName;
    nickInput.addEventListener('change', function () {
      var val = nickInput.value.trim().slice(0, 24) || 'Игрок';
      nickInput.value = val;
      state.playerName = val;
      savePlayerName(val);
    });

    $('bkBrandHome').addEventListener('click', function () {
      closeSse();
      state.roomCode = null;
      state.roomState = null;
      updateUrlRoom(null);
      setView('lobby');
    });

    $('bkBackLobbyBtn').addEventListener('click', function () {
      closeSse();
      state.roomCode = null;
      state.roomState = null;
      updateUrlRoom(null);
      setView('lobby');
    });

    $('bkPodiumLobbyBtn').addEventListener('click', function () {
      closeSse();
      state.roomCode = null;
      state.roomState = null;
      updateUrlRoom(null);
      setView('lobby');
    });

    document.querySelectorAll('[data-size-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sz = Number(btn.getAttribute('data-size-btn')) === 8 ? 8 : 16;
        state.size = sz;
        document.querySelectorAll('[data-size-btn]').forEach(function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-size-btn')) === sz);
        });
      });
    });

    document.querySelectorAll('[data-mode-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var md = btn.getAttribute('data-mode-btn') === 'room' ? 'room' : 'solo';
        state.mode = md;
        document.querySelectorAll('[data-mode-btn]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-mode-btn') === md);
        });
      });
    });

    $('bkJoinBtn').addEventListener('click', function () {
      joinRoomByCode($('bkJoinCodeInput').value);
    });
    $('bkJoinCodeInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        joinRoomByCode($('bkJoinCodeInput').value);
      }
    });

    $('bkAiForm').addEventListener('submit', function (e) {
      e.preventDefault();
      launchAiTopic($('bkAiTopicInput').value);
    });

    document.querySelectorAll('[data-pack-id]').forEach(function (card) {
      card.addEventListener('click', function () {
        var pid = card.getAttribute('data-pack-id');
        if (pid === 'custom') {
          $('bkBuilderModal').hidden = false;
          renderCustomList();
          renderMediaSearchResults();
          return;
        }
        launchCuratedPack(pid);
      });
    });

    // Duel cards click + delegated audio toggle
    var handleCardClick = function (side, e) {
      var audioBtn = e.target && e.target.closest ? e.target.closest('[data-audio-toggle]') : null;
      if (audioBtn) {
        e.stopPropagation();
        toggleAudio(audioBtn.getAttribute('data-audio-toggle'), audioBtn.getAttribute('data-audio-url'));
        return;
      }
      if (state.roomCode) voteInRoom(side);
      else soloPickWinner(side);
    };

    $('bkCardA').addEventListener('click', function (e) { handleCardClick('a', e); });
    $('bkCardB').addEventListener('click', function (e) { handleCardClick('b', e); });
    $('bkCardA').addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === $('bkCardA')) {
        e.preventDefault();
        handleCardClick('a', e);
      }
    });
    $('bkCardB').addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === $('bkCardB')) {
        e.preventDefault();
        handleCardClick('b', e);
      }
    });

    $('bkChampMedia').addEventListener('click', function (e) {
      var audioBtn = e.target && e.target.closest ? e.target.closest('[data-audio-toggle]') : null;
      if (audioBtn) {
        e.stopPropagation();
        toggleAudio(audioBtn.getAttribute('data-audio-toggle'), audioBtn.getAttribute('data-audio-url'));
      }
    });

    $('bkAdvanceBtn').addEventListener('click', advanceRoomMatch);
    $('bkRestartBtn').addEventListener('click', restartCurrentTournament);

    $('bkCopyRoomBtn').addEventListener('click', function () {
      if (!state.roomCode) return;
      var url = window.location.origin + '/bracket?room=' + encodeURIComponent(state.roomCode);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          showToast('Ссылка на комнату ' + state.roomCode + ' скопирована!');
        }).catch(function () {
          showToast('Код комнаты: ' + state.roomCode);
        });
      } else {
        showToast('Код комнаты: ' + state.roomCode);
      }
    });

    // Modals open/close
    var openTree = function () {
      renderBracketTree();
      $('bkTreeModal').hidden = false;
    };
    $('bkOpenTreeBtn').addEventListener('click', openTree);
    $('bkPodiumTreeBtn').addEventListener('click', openTree);
    $('bkCloseTreeBtn').addEventListener('click', function () { $('bkTreeModal').hidden = true; });
    $('bkTreeModal').addEventListener('click', function (e) {
      if (e.target === $('bkTreeModal')) $('bkTreeModal').hidden = true;
    });

    $('bkOpenInviteDiscordBtn').addEventListener('click', function () {
      $('bkInviteModal').hidden = false;
    });
    $('bkCloseInviteBtn').addEventListener('click', function () { $('bkInviteModal').hidden = true; });
    $('bkInviteModal').addEventListener('click', function (e) {
      if (e.target === $('bkInviteModal')) $('bkInviteModal').hidden = true;
    });
    $('bkSendInviteDiscordBtn').addEventListener('click', shareRoomInviteToDiscord);
    $('bkShareChampBtn').addEventListener('click', shareChampionToDiscord);

    // Custom Builder events
    $('bkCloseBuilderBtn').addEventListener('click', function () { $('bkBuilderModal').hidden = true; });
    $('bkBuilderModal').addEventListener('click', function (e) {
      if (e.target === $('bkBuilderModal')) $('bkBuilderModal').hidden = true;
    });
    document.querySelectorAll('[data-custom-size]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.customSize = Number(btn.getAttribute('data-custom-size')) || 8;
        document.querySelectorAll('[data-custom-size]').forEach(function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-custom-size')) === state.customSize);
        });
        renderCustomList();
      });
    });
    $('bkMediaKindSelect').addEventListener('change', function () {
      state.customKind = $('bkMediaKindSelect').value;
    });
    $('bkMediaSearchBtn').addEventListener('click', runMediaSearch);
    $('bkMediaQuery').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        runMediaSearch();
      }
    });
    $('bkMediaResults').addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-media-add]') : null;
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-media-add'));
      if (state.customSearchResults[idx]) addCustomItem(state.customSearchResults[idx]);
    });
    $('bkCustomList').addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-custom-del]') : null;
      if (!btn) return;
      var idx = Number(btn.getAttribute('data-custom-del'));
      if (idx >= 0 && idx < state.customItems.length) {
        state.customItems.splice(idx, 1);
        renderCustomList();
      }
    });
    $('bkCustomBulkBtn').addEventListener('click', addBulkCustomLines);
    $('bkCustomStartSolo').addEventListener('click', function () { launchCustomBracket(false); });
    $('bkCustomStartRoom').addEventListener('click', function () { launchCustomBracket(true); });

    // Hotkeys: ArrowLeft / 1 -> A, ArrowRight / 2 -> B, Escape -> close modal
    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape') {
        $('bkTreeModal').hidden = true;
        $('bkBuilderModal').hidden = true;
        $('bkInviteModal').hidden = true;
        return;
      }

      if (state.view !== 'arena') return;
      if (!$('bkTreeModal').hidden || !$('bkBuilderModal').hidden || !$('bkInviteModal').hidden) return;

      if (e.key === 'ArrowLeft' || e.key === '1') {
        e.preventDefault();
        if (state.roomCode) voteInRoom('a');
        else soloPickWinner('a');
      } else if (e.key === 'ArrowRight' || e.key === '2') {
        e.preventDefault();
        if (state.roomCode) voteInRoom('b');
        else soloPickWinner('b');
      }
    });
  }

  bindEvents();
  loadPacksMeta();
  loadDiscordChannels();

  if (BOOT.initialRoom) {
    $('bkJoinCodeInput').value = BOOT.initialRoom;
    joinRoomByCode(BOOT.initialRoom);
  }
})();`;

export function renderBracketPage(options: BracketPageOptions = {}): string {
  const initialRoom = (options.initialRoom ?? '').trim();
  const bootPayload = safeJsonForScript({
    initialRoom,
    publicBaseUrl: options.publicBaseUrl ?? null,
  });

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Giga Bracket — Битва всего на свете</title>
<meta name="description" content="Интерактивная турнирная арена на выбывание: 8/16/32, обложки Steam и AniList, 30-секундные превью русских хитов, ИИ-сборка сеток и живые комнаты с друзьями.">
<meta name="theme-color" content="#09090c">
<link rel="icon" href="${BRACKET_FAVICON}">
${FONT_LINKS}
<style>${BRACKET_STYLE}</style>
</head>
<body>
<header class="bk-top">
  <div class="bk-top-l">
    <button type="button" class="bk-brand" id="bkBrandHome" title="На главную Giga Bracket">
      <span class="bk-brand-mark">${ICONS.bracket}</span>
      <span>Giga Bracket</span>
      <span class="bk-brand-tag">Arena</span>
    </button>
  </div>
  <nav class="bk-nav" aria-label="Разделы портала">
    <a class="bk-nav-link" href="/games">${ICONS.gamepad}<span>Игры</span></a>
    <a class="bk-nav-link" href="/games/karaoke">${ICONS.mic}<span>Караоке</span></a>
    <a class="bk-nav-link" href="/search">${ICONS.search}<span>Поиск</span></a>
    <a class="bk-nav-link is-active" href="/bracket" aria-current="page">${ICONS.trophy}<span>Битвы</span></a>
    <a class="bk-nav-link" href="/comics">${ICONS.book}<span>Комиксы</span></a>
    <a class="bk-nav-link" href="/ai">${ICONS.spark}<span>Giga AI</span></a>
  </nav>
</header>

<main class="bk-wrap">
  <div class="bk-loading-bar" id="bkLoadingBar" role="status" aria-live="polite">
    <span class="bk-spin" aria-hidden="true"></span>
    <span id="bkLoadingText">Загрузка...</span>
  </div>

  <!-- ═══ VIEW 1: LOBBY ═══ -->
  <section class="bk-view" id="bkViewLobby">
    <div class="bk-lobby-head">
      <div class="bk-lobby-title">
        <h1>Битва всего на свете</h1>
        <p>Плей-офф 8 / 16 / 32 с живыми обложками, 30-секундным аудио, генератором сеток Gemini и комнатами с друзьями.</p>
      </div>
      <label class="bk-nick-box" title="Твой ник в мультиплеерных комнатах">
        ${ICONS.user}
        <span>Ник:</span>
        <input class="bk-nick-input" id="bkNickInput" type="text" maxlength="24" placeholder="Игрок" autocomplete="off">
      </label>
    </div>

    <div class="bk-controls">
      <div class="bk-seg" role="group" aria-label="Размер сетки">
        <button type="button" class="bk-seg-btn" data-size-btn="8">8 уч.</button>
        <button type="button" class="bk-seg-btn is-active" data-size-btn="16">16 уч.</button>
      </div>

      <div class="bk-seg" role="group" aria-label="Режим игры">
        <button type="button" class="bk-seg-btn is-active" data-mode-btn="solo">${ICONS.user}<span>Соло</span></button>
        <button type="button" class="bk-seg-btn" data-mode-btn="room">${ICONS.users}<span>Комната с друзьями</span></button>
      </div>

      <div class="bk-join-inline">
        <input class="bk-code-input" id="bkJoinCodeInput" type="text" maxlength="16" placeholder="BRK-XXXX" value="${escape(initialRoom)}" autocomplete="off">
        <button type="button" class="bk-btn bk-btn-sm bk-btn-cyan" id="bkJoinBtn">Войти</button>
      </div>

      <form class="bk-ai-form" id="bkAiForm">
        <input class="bk-ai-input" id="bkAiTopicInput" type="text" maxlength="120" placeholder="Введи тему — Gemini соберёт сетку (напр. Боссы игр)" autocomplete="off">
        <button type="submit" class="bk-btn bk-btn-gold">${ICONS.spark}<span>Собрать</span></button>
      </form>
    </div>

    <div class="bk-pack-grid">
      <button type="button" class="bk-pack-card" data-pack-id="games" style="--pack-accent:#ffdb4d;--pack-glow:rgba(255,219,77,0.18)">
        <div class="bk-pack-visual">
          <div class="bk-pack-mosaic" data-pack-mosaic="games"></div>
          <div class="bk-pack-badges">
            <span class="bk-pill bk-pill-gold">Steam HD</span>
            <span class="bk-pill">16:9</span>
          </div>
          <span class="bk-pack-icon-center">${ICONS.gamepad}</span>
        </div>
        <div class="bk-pack-body">
          <span class="bk-pack-title">Топ-16 Игр</span>
          <span class="bk-pack-desc">Ведьмак 3, Elden Ring, Cyberpunk 2077, Dota 2, CS2, Portal 2, Hollow Knight и Deadlock.</span>
        </div>
      </button>

      <button type="button" class="bk-pack-card" data-pack-id="ru_music" style="--pack-accent:#fb7185;--pack-glow:rgba(251,113,133,0.18)">
        <div class="bk-pack-visual">
          <div class="bk-pack-mosaic" data-pack-mosaic="ru_music"></div>
          <div class="bk-pack-badges">
            <span class="bk-pill bk-pill-audio">${ICONS.audio}<span>30s превью</span></span>
            <span class="bk-pill">1:1</span>
          </div>
          <span class="bk-pack-icon-center">${ICONS.audio}</span>
        </div>
        <div class="bk-pack-body">
          <span class="bk-pack-title">Топ-16 Русских хитов</span>
          <span class="bk-pack-desc">Кино, КиШ, Каста, Miyagi, Скриптонит, Би-2, Сплин, Баста и Земфира — слушай прямо в дуэли.</span>
        </div>
      </button>

      <button type="button" class="bk-pack-card" data-pack-id="movies" style="--pack-accent:#38bdf8;--pack-glow:rgba(56,189,248,0.18)">
        <div class="bk-pack-visual">
          <div class="bk-pack-mosaic" data-pack-mosaic="movies"></div>
          <div class="bk-pack-badges">
            <span class="bk-pill">Cinema</span>
            <span class="bk-pill">2:3</span>
          </div>
          <span class="bk-pack-icon-center">${ICONS.film}</span>
        </div>
        <div class="bk-pack-body">
          <span class="bk-pack-title">Топ-16 Фильмов</span>
          <span class="bk-pack-desc">Интерстеллар, Матрица, Бойцовский клуб, Тёмный рыцарь, Брат, Дюна и Паразиты.</span>
        </div>
      </button>

      <button type="button" class="bk-pack-card" data-pack-id="anime" style="--pack-accent:#a78bfa;--pack-glow:rgba(167,139,250,0.18)">
        <div class="bk-pack-visual">
          <div class="bk-pack-mosaic" data-pack-mosaic="anime"></div>
          <div class="bk-pack-badges">
            <span class="bk-pill">AniList</span>
            <span class="bk-pill">2:3</span>
          </div>
          <span class="bk-pack-icon-center">${ICONS.star}</span>
        </div>
        <div class="bk-pack-body">
          <span class="bk-pack-title">Топ-16 Аниме</span>
          <span class="bk-pack-desc">Атака титанов, Тетрадь смерти, Берсерк, Фрирен, Врата Штейна, Евангелион и Ван-Пис.</span>
        </div>
      </button>

      <button type="button" class="bk-pack-card" data-pack-id="food" style="--pack-accent:#34d399;--pack-glow:rgba(52,211,153,0.18)">
        <div class="bk-pack-visual">
          <div class="bk-pack-mosaic" data-pack-mosaic="food"></div>
          <div class="bk-pack-badges">
            <span class="bk-pill">Streetfood</span>
            <span class="bk-pill">16:9</span>
          </div>
          <span class="bk-pack-icon-center">${ICONS.flame}</span>
        </div>
        <div class="bk-pack-body">
          <span class="bk-pack-title">Топ-16 Стритфуд</span>
          <span class="bk-pack-desc">Шаурма, Пицца Пепперони, Бургер, Хинкали, Рамен, Хачапури, Том Ям и Стейк Рибай.</span>
        </div>
      </button>

      <button type="button" class="bk-pack-card is-custom" data-pack-id="custom" style="--pack-accent:#ffdb4d">
        <div class="bk-pack-visual">
          <div class="bk-pack-badges">
            <span class="bk-pill bk-pill-gold">Конструктор</span>
            <span class="bk-pill">8 / 16 / 32</span>
          </div>
          <span class="bk-pack-icon-center">${ICONS.sliders}</span>
        </div>
        <div class="bk-pack-body">
          <span class="bk-pack-title">Свой турнир</span>
          <span class="bk-pack-desc">Собери сетку из своих претендентов с живым поиском обложек Steam, iTunes и Wikimedia.</span>
        </div>
      </button>
    </div>
  </section>

  <!-- ═══ VIEW 2: VS ARENA STAGE ═══ -->
  <section class="bk-view" id="bkViewArena" hidden>
    <div class="bk-arena-head">
      <div class="bk-arena-hl">
        <button type="button" class="bk-btn bk-btn-sm bk-btn-ghost" id="bkBackLobbyBtn" title="В лобби">${ICONS.arrowLeft}<span>Лобби</span></button>
        <div class="bk-arena-meta">
          <div class="bk-arena-title" id="bkArenaTitle">Турнир</div>
          <div class="bk-arena-sub">
            <span class="bk-stage-pill" id="bkStagePill">1/8 финала · Матч 1 из 8</span>
            <div class="bk-prog-track" aria-hidden="true"><div class="bk-prog-fill" id="bkProgFill"></div></div>
          </div>
        </div>
      </div>

      <div class="bk-arena-hr">
        <span class="bk-room-controls" id="bkRoomControls" hidden>
          <button type="button" class="bk-room-pill" id="bkCopyRoomBtn" title="Скопировать ссылку на комнату">
            ${ICONS.copy}
            <span id="bkRoomCodeLabel">BRK-0000</span>
          </button>
          <button type="button" class="bk-btn bk-btn-sm" id="bkOpenInviteDiscordBtn">${ICONS.send}<span>В Discord</span></button>
          <span class="bk-online-pill" title="Игроков онлайн в комнате">
            <span class="bk-live-dot" aria-hidden="true"></span>
            <span id="bkOnlineCount">1</span>
            <span>онлайн</span>
          </span>
        </span>
        <button type="button" class="bk-btn bk-btn-sm" id="bkOpenTreeBtn">${ICONS.bracket}<span>Сетка</span></button>
      </div>
    </div>

    <div class="bk-duel-shell">
      <div class="bk-duel">
        <article class="bk-card bk-card-a" id="bkCardA" tabindex="0" role="button" aria-label="Претендент A"></article>
        <div class="bk-vs-medallion" aria-hidden="true">VS</div>
        <article class="bk-card bk-card-b" id="bkCardB" tabindex="0" role="button" aria-label="Претендент B"></article>
      </div>
    </div>

    <div class="bk-tiebreak-note" id="bkTiebreakNote" hidden></div>

    <div class="bk-room-bar" id="bkRoomBar" hidden>
      <div class="bk-vote-meter">
        <div class="bk-vote-nums">
          <span class="bk-vote-a" id="bkVoteLabelA">A: 0 (50%)</span>
          <span class="bk-vote-mid" id="bkVoteSummary">Проголосовали: 0 / 1</span>
          <span class="bk-vote-b" id="bkVoteLabelB">B: 0 (50%)</span>
        </div>
        <div class="bk-split-bar" aria-hidden="true">
          <div class="bk-split-a" id="bkSplitA" style="width:50%"></div>
          <div class="bk-split-b" id="bkSplitB" style="width:50%"></div>
        </div>
      </div>
      <div class="bk-room-actions">
        <button type="button" class="bk-btn bk-btn-gold" id="bkAdvanceBtn">Зафиксировать раунд</button>
      </div>
    </div>

    <div class="bk-players-strip" id="bkPlayersStrip" hidden></div>
  </section>

  <!-- ═══ VIEW 3: CHAMPION PODIUM ═══ -->
  <section class="bk-view" id="bkViewPodium" hidden>
    <div class="bk-podium-grid">
      <div class="bk-champ-card">
        <div class="bk-champ-media" id="bkChampMedia"></div>
        <div class="bk-champ-body">
          <div class="bk-champ-eyebrow">${ICONS.trophy}<span>Чемпион турнира</span></div>
          <h2 class="bk-champ-name" id="bkChampTitle">—</h2>
          <p class="bk-champ-sub" id="bkChampSub"></p>
          <div class="bk-podium-actions">
            <button type="button" class="bk-btn" id="bkPodiumTreeBtn">${ICONS.bracket}<span>Посмотреть всю сетку</span></button>
            <button type="button" class="bk-btn" id="bkRestartBtn">${ICONS.refresh}<span>Сыграть ещё раз</span></button>
            <button type="button" class="bk-btn bk-btn-ghost" id="bkPodiumLobbyBtn">Новый турнир</button>
          </div>
        </div>
      </div>

      <div class="bk-podium-side">
        <div class="bk-panel">
          <h3 class="bk-panel-title">Пьедестал</h3>
          <div class="bk-standings-list" id="bkStandingsList"></div>
        </div>

        <div class="bk-panel">
          <h3 class="bk-panel-title">Путь чемпиона</h3>
          <div class="bk-path-list" id="bkChampPath"></div>
        </div>

        <div class="bk-panel">
          <h3 class="bk-panel-title">Поделиться в Discord</h3>
          <div class="bk-discord-row">
            <select class="bk-select" id="bkDiscordSelect" aria-label="Канал Discord"></select>
            <button type="button" class="bk-btn bk-btn-gold" id="bkShareChampBtn">${ICONS.send}<span>Запостить чемпиона</span></button>
          </div>
        </div>
      </div>
    </div>
  </section>
</main>

<!-- ═══ MODAL: INTERACTIVE KNOCKOUT TREE ═══ -->
<div class="bk-modal" id="bkTreeModal" hidden role="dialog" aria-modal="true" aria-label="Турнирная сетка">
  <div class="bk-modal-box">
    <div class="bk-modal-head">
      <h2>${ICONS.bracket}<span>Турнирная сетка</span></h2>
      <button type="button" class="bk-btn bk-btn-sm bk-btn-ghost" id="bkCloseTreeBtn">${ICONS.close}<span>Закрыть</span></button>
    </div>
    <div class="bk-modal-body" id="bkTreeBody"></div>
  </div>
</div>

<!-- ═══ MODAL: CUSTOM CONTENDER BUILDER ═══ -->
<div class="bk-modal" id="bkBuilderModal" hidden role="dialog" aria-modal="true" aria-label="Конструктор своего турнира">
  <div class="bk-modal-box">
    <div class="bk-modal-head">
      <h2>${ICONS.sliders}<span>Свой турнир</span></h2>
      <button type="button" class="bk-btn bk-btn-sm bk-btn-ghost" id="bkCloseBuilderBtn">${ICONS.close}<span>Закрыть</span></button>
    </div>
    <div class="bk-modal-body">
      <div class="bk-field-row">
        <input class="bk-input" id="bkCustomTitle" type="text" maxlength="84" placeholder="Название турнира (напр. Лучший саундтрек из игр)">
        <div class="bk-seg" role="group" aria-label="Размер своего турнира">
          <button type="button" class="bk-seg-btn is-active" data-custom-size="8">8</button>
          <button type="button" class="bk-seg-btn" data-custom-size="16">16</button>
          <button type="button" class="bk-seg-btn" data-custom-size="32">32</button>
        </div>
      </div>

      <div class="bk-builder-grid">
        <div>
          <div class="bk-panel-title">Живой поиск обложек и аудио</div>
          <div class="bk-field-row">
            <select class="bk-select" id="bkMediaKindSelect" style="flex:0 0 132px" aria-label="Источник медиа">
              <option value="games">Steam Игры</option>
              <option value="music">Музыка (30s)</option>
              <option value="movie">Кино (iTunes)</option>
              <option value="wiki">Wikimedia</option>
            </select>
            <input class="bk-input" id="bkMediaQuery" type="text" maxlength="96" placeholder="Название игры, трека, фильма...">
            <button type="button" class="bk-btn bk-btn-sm bk-btn-cyan" id="bkMediaSearchBtn">${ICONS.search}<span>Найти</span></button>
          </div>
          <div class="bk-search-results" id="bkMediaResults"></div>

          <div class="bk-panel-title" style="margin-top:12px">Быстрый ввод списком (по одному на строку)</div>
          <textarea class="bk-textarea" id="bkCustomBulk" placeholder="Участник 1&#10;Участник 2&#10;Участник 3"></textarea>
          <div style="margin-top:7px">
            <button type="button" class="bk-btn bk-btn-sm" id="bkCustomBulkBtn">${ICONS.plus}<span>Добавить строки</span></button>
          </div>
        </div>

        <div>
          <div class="bk-panel-title" style="display:flex;justify-content:space-between">
            <span>Состав турнира</span>
            <span id="bkCustomCount" style="color:var(--gold)">0 / 8</span>
          </div>
          <div class="bk-custom-list" id="bkCustomList"></div>
          <div class="bk-podium-actions" style="margin-top:12px">
            <button type="button" class="bk-btn bk-btn-gold" id="bkCustomStartSolo" disabled>Запустить Соло</button>
            <button type="button" class="bk-btn bk-btn-cyan" id="bkCustomStartRoom" disabled>${ICONS.users}<span>Создать комнату</span></button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- ═══ MODAL: ROOM INVITE TO DISCORD ═══ -->
<div class="bk-modal" id="bkInviteModal" hidden role="dialog" aria-modal="true" aria-label="Отправить инвайт в Discord">
  <div class="bk-modal-box is-narrow">
    <div class="bk-modal-head">
      <h2>${ICONS.send}<span>Пригласить в Discord</span></h2>
      <button type="button" class="bk-btn bk-btn-sm bk-btn-ghost" id="bkCloseInviteBtn">${ICONS.close}</button>
    </div>
    <div class="bk-modal-body">
      <p style="margin:0 0 12px;font-size:13px;color:var(--ink-2)">Отправим карточку с кодом комнаты и прямой ссылкой на живое голосование.</p>
      <div class="bk-discord-row">
        <select class="bk-select" id="bkInviteDiscordSelect" aria-label="Канал Discord"></select>
        <button type="button" class="bk-btn bk-btn-gold" id="bkSendInviteDiscordBtn">${ICONS.send}<span>Отправить</span></button>
      </div>
    </div>
  </div>
</div>

<div class="bk-toast" id="bkToast" role="status" aria-live="polite"></div>

<script>window.__GIGA_BRACKET_BOOT__=${bootPayload};</script>
<script>${BRACKET_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
