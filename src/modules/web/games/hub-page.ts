import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import { PARTY_GAME_CATALOG } from './hub-core.js';

const FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0c674"/><stop offset="1" stop-color="#e11d48"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="#0b1020"/><rect x="3" y="3" width="26" height="26" rx="6" fill="url(#g)" opacity="0.22"/><path d="M8 14.5C8 12.6 9.6 11 11.5 11h9c1.9 0 3.5 1.6 3.5 3.5l.8 4.4c.2 1.2-.7 2.1-1.9 2.1-.8 0-1.5-.4-2-1.1L19.5 18h-7l-1.4 1.9c-.5.7-1.2 1.1-2 1.1-1.2 0-2.1-.9-1.9-2.1L8 14.5z" fill="none" stroke="#faf6ef" stroke-width="1.8" stroke-linejoin="round"/><line x1="11.5" y1="14.5" x2="14.5" y2="14.5" stroke="#f0c674" stroke-width="1.6" stroke-linecap="round"/><line x1="13" y1="13" x2="13" y2="16" stroke="#f0c674" stroke-width="1.6" stroke-linecap="round"/><circle cx="19.8" cy="14" r="1" fill="#f43f5e"/><circle cx="21.4" cy="15.6" r="1" fill="#f0c674"/></svg>`,
)}`;

function hubSvg(paths: string, size = 14): string {
  return `<svg class="hub-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const HUB_SVG = {
  arrowLeft: hubSvg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 14),
  arrowRight: hubSvg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>', 13),
  gamepad: hubSvg('<line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>', 15),
  joystick: hubSvg('<path d="M21 17a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2Z"/><path d="M6 15v-2"/><path d="M12 15V9"/><circle cx="12" cy="6" r="3"/>', 14),
  clapper: hubSvg('<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="7" y1="4" x2="7" y2="20"/><line x1="17" y1="4" x2="17" y2="20"/><line x1="2" y1="12" x2="22" y2="12"/>', 14),
  download: hubSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 14),
  layers: hubSvg('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>', 12),
  grid: hubSvg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>', 13),
  flame: hubSvg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>', 13),
  mic: hubSvg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>', 13),
  sparkles: hubSvg('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>', 13),
  cards: hubSvg('<rect x="5" y="4" width="11" height="15" rx="2"/><path d="M16 7h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2"/>', 13),
  palette: hubSvg('<circle cx="13.5" cy="6.5" r=".75" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".75" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".75" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".75" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>', 13),
  users: hubSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a3.5 3.5 0 0 1 0 6.75"/>', 12),
  clock: hubSvg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>', 12),
  plus: hubSvg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 13),
  play: hubSvg('<polygon points="6 4 20 12 6 20 6 4"/>', 13),
  globe: hubSvg('<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/>', 12),
  link: hubSvg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', 13),
  maximize: hubSvg('<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>', 13),
  search: hubSvg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 13),
  close: hubSvg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 12),
  switch: hubSvg('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>', 14),
};

const HUB_STYLE = `
:root {
  --bg: #080b14;
  --ink: #f5f7ff;
  --muted: #9aa9c4;
  --glass: rgba(14, 19, 34, 0.82);
  --line: rgba(255, 255, 255, 0.11);
  --display: 'Unbounded', 'Inter', sans-serif;
  --serif: 'Playfair Display', Georgia, serif;
  --pop: 'Bungee', 'Unbounded', sans-serif;
  --crt: 'VT323', 'JetBrains Mono', monospace;
  --body: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; min-height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--body);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button, input { font: inherit; color: inherit; }

/* ── Studio Gallery Backdrop ── */
.hub-bg {
  position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
  background:
    radial-gradient(55% 42% at 15% 8%, rgba(251, 113, 133, 0.14), transparent 64%),
    radial-gradient(50% 42% at 86% 12%, rgba(56, 189, 248, 0.14), transparent 64%),
    radial-gradient(60% 50% at 50% 94%, rgba(168, 85, 247, 0.12), transparent 70%),
    #080b14;
}
.hub-grid-fx {
  position: fixed; inset: 0; z-index: 0; pointer-events: none; opacity: 0.24;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px);
  background-size: 28px 28px;
  mask-image: radial-gradient(90% 80% at 50% 25%, #000, transparent 92%);
}

/* ── Sticky Top Bar ── */
.hub-svg { display: inline-block; vertical-align: middle; flex-shrink: 0; }
.hub-top {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px clamp(16px, 3.5vw, 44px);
  background: rgba(8, 11, 20, 0.88);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--line);
}
.hub-top-l { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.hub-brand {
  display: inline-flex; align-items: center; gap: 9px;
  font-family: var(--display); font-size: 13px; font-weight: 800; letter-spacing: 0.05em;
  color: #faf6ef;
}
.hub-brand-dot {
  width: 28px; height: 28px; border-radius: 8px;
  display: grid; place-items: center; color: #f0c674;
  background: linear-gradient(145deg, rgba(240, 198, 116, 0.16), rgba(225, 29, 72, 0.18));
  border: 1px solid rgba(240, 198, 116, 0.42);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
}
.hub-nav { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hub-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(255, 255, 255, 0.05);
  font-size: 12px; font-weight: 600; color: #e2e8f6;
  transition: border-color 0.16s, transform 0.12s, background 0.16s, color 0.16s;
}
.hub-chip:hover { border-color: rgba(240, 198, 116, 0.56); background: rgba(240, 198, 116, 0.10); color: #faf6ef; transform: translateY(-1px); }
.hub-back { border-color: rgba(255, 255, 255, 0.16); color: #faf6ef; }

/* ── Main Container ── */
.hub-wrap {
  position: relative; z-index: 5;
  max-width: 1320px; margin: 0 auto;
  padding: 16px clamp(16px, 3vw, 36px) 56px;
}

/* ── Compact Editorial Hero (~105px so 2 rows of posters show above the fold at 1280x720) ── */
.hub-hero {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap;
  margin-bottom: 12px;
}
.hub-hero-main { max-width: 720px; }
.hub-eyebrow {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 4px 10px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
  color: #e4decb;
}
.hub-hero h1 {
  margin: 6px 0 4px;
  font-family: var(--display);
  font-size: clamp(22px, 2.8vw, 32px);
  line-height: 1.1;
  letter-spacing: -0.025em;
  color: #faf6ef;
}
.hub-hero h1 span {
  color: #f0dfc0;
}
.hub-hero p {
  margin: 0;
  font-size: 13px;
  line-height: 1.42;
  color: var(--muted);
}
.hub-hero-side {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
}
.hub-lobby-cta {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 8px 14px; border-radius: 12px; cursor: pointer;
  background: rgba(240, 198, 116, 0.12);
  border: 1px solid rgba(240, 198, 116, 0.44);
  color: #faf6ef; font-size: 12.5px; font-weight: 700;
  transition: transform 0.12s, background 0.15s, border-color 0.15s, box-shadow 0.15s;
}
.hub-lobby-cta:hover:not(:disabled) {
  transform: translateY(-1px);
  background: rgba(240, 198, 116, 0.2);
  border-color: #f0c674;
  box-shadow: 0 8px 22px rgba(240, 198, 116, 0.16);
}
.hub-lobby-cta:disabled { opacity: 0.6; cursor: wait; }
.hub-stats-pill {
  display: inline-flex; align-items: center; gap: 9px;
  padding: 8px 14px; border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
  font-family: var(--mono); font-size: 11px; color: #cbd5e1;
}
.hub-stats-pill b { color: #faf6ef; font-size: 12.5px; }
.hub-stats-op { opacity: 0.45; }

/* ── Quick Join + Filter Toolbar ── */
.hub-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 9px 12px; margin-bottom: 16px;
  border-radius: 14px;
  background: var(--glass);
  border: 1px solid var(--line);
  backdrop-filter: blur(18px);
}
.hub-join {
  display: flex; align-items: center; gap: 8px; flex: 1; min-width: 240px; max-width: 360px;
}
.hub-join input {
  flex: 1; min-width: 0; padding: 8px 12px; border-radius: 9px;
  border: 1.5px solid rgba(255, 255, 255, 0.16);
  background: rgba(5, 8, 18, 0.86);
  font-family: var(--mono); font-size: 12px; font-weight: 700;
  color: #f8fafc; outline: none;
}
.hub-join input::placeholder { color: #7e8ea9; font-weight: 500; }
.hub-join input:focus { border-color: #f0c674; box-shadow: 0 0 0 3px rgba(240, 198, 116, 0.18); }
.hub-join button,
#hubCodeBtn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: 9px; border: 0; cursor: pointer;
  background: #faf6ef; color: #090d16; font-weight: 800; font-size: 12px;
  white-space: nowrap; flex-shrink: 0;
  transition: transform 0.12s, background 0.14s;
}
.hub-join button:hover:not(:disabled) { background: #f0c674; transform: translateY(-1px); }
.hub-join button:disabled { opacity: 0.6; cursor: wait; }

.hub-search {
  position: relative; display: flex; align-items: center;
  flex: 0 1 220px; min-width: 170px;
}
.hub-search-ico {
  position: absolute; left: 10px; pointer-events: none; color: #7e8ea9;
  display: inline-flex; align-items: center;
}
.hub-search input {
  width: 100%; padding: 8px 28px 8px 30px; border-radius: 9px;
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  background: rgba(5, 8, 18, 0.86);
  font-size: 12px; font-weight: 600; color: #f8fafc; outline: none;
}
.hub-search input::placeholder { color: #7e8ea9; font-weight: 500; }
.hub-search input:focus { border-color: #f0c674; box-shadow: 0 0 0 3px rgba(240, 198, 116, 0.16); }
.hub-search-clr {
  position: absolute; right: 6px; width: 20px; height: 20px; border-radius: 6px;
  border: 0; background: transparent; color: #9aa9c4; cursor: pointer;
  display: none; place-items: center; padding: 0;
}
.hub-search-clr.on { display: grid; }
.hub-search-clr:hover { color: #ffffff; background: rgba(255,255,255,0.08); }
.hub-search-empty {
  grid-column: 1 / -1; padding: 30px 18px; text-align: center;
  border-radius: 14px; border: 1px dashed rgba(255,255,255,0.16);
  background: rgba(14,19,34,0.62); color: #9aa9c4; font-size: 13px;
}

.hub-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.hub-tab {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.04);
  color: #b5c3dc; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: all 0.15s;
}
.hub-tab:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.3); }
.hub-tab.active {
  background: #faf6ef; color: #090d16; border-color: transparent;
  box-shadow: 0 4px 14px rgba(255, 255, 255, 0.16);
}

/* ── Poster Cartridge Gallery Grid ── */
.hub-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(305px, 1fr));
  gap: 16px;
}

/* ── Base Card Frame ── */
.g-card {
  position: relative;
  display: flex; flex-direction: column;
  border-radius: 16px;
  overflow: hidden;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s, border-color 0.2s;
}
.g-card:hover {
  transform: translateY(-4px);
}

/* ── Illustrated Poster Cover (116px) ── */
.g-poster {
  position: relative;
  height: 116px;
  width: 100%;
  overflow: hidden;
  flex: 0 0 116px;
  user-select: none;
}
.g-poster-svg {
  position: absolute; inset: 0; width: 100%; height: 100%; display: block;
}
.g-poster-badges {
  position: absolute; top: 8px; right: 8px; z-index: 6;
  display: flex; flex-direction: column; align-items: flex-end; gap: 4px;
  pointer-events: none;
}
.g-badge {
  padding: 3px 9px; border-radius: 999px;
  font-family: var(--mono); font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em;
  background: rgba(8, 11, 20, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.26);
  color: #ffffff;
  backdrop-filter: blur(6px);
}
.g-live {
  display: none; align-items: center; gap: 5px;
  padding: 3px 8px; border-radius: 999px;
  background: rgba(6, 78, 59, 0.92); border: 1px solid #34d399;
  color: #ecfdf5; font-family: var(--mono); font-size: 9.5px; font-weight: 800;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
}
.g-live.on { display: inline-flex; }
.g-live i {
  width: 6px; height: 6px; border-radius: 50%; background: #34d399;
  box-shadow: 0 0 8px #34d399;
}

/* ── Card Body ── */
.g-body {
  flex: 1;
  display: flex; flex-direction: column; justify-content: space-between; gap: 9px;
  padding: 12px 15px 13px;
}
.g-head { display: flex; flex-direction: column; gap: 2px; }
.g-title {
  margin: 0;
  font-family: var(--display);
  font-size: 16.5px; font-weight: 700; line-height: 1.18; letter-spacing: -0.02em;
}
.g-sub {
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.04em;
  text-transform: uppercase;
}
.g-desc {
  margin: 4px 0 0;
  font-size: 12px; line-height: 1.4;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.g-foot { display: flex; flex-direction: column; gap: 8px; }
.g-meta {
  display: flex; gap: 6px; flex-wrap: wrap;
  font-family: var(--mono); font-size: 10px; font-weight: 700;
}
.g-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 8px; border-radius: 7px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.82);
}
.g-actions { display: flex; gap: 8px; }
.g-btn {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 9px 12px; border-radius: 10px; border: 0; cursor: pointer;
  font-weight: 800; font-size: 12px; line-height: 1.1;
  transition: transform 0.12s, filter 0.14s, box-shadow 0.14s;
}
.g-btn:hover { transform: translateY(-1px); filter: brightness(1.06); }
.g-btn:disabled { opacity: 0.6; cursor: wait; transform: none; }
.g-btn-sec {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 9px 11px; border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.06);
  color: #f1f5f9; font-weight: 700; font-size: 12px; cursor: pointer;
  transition: border-color 0.14s, background 0.14s, transform 0.12s;
}
.g-btn-sec:hover { background: rgba(255, 255, 255, 0.14); transform: translateY(-1px); }

/* ═══════════════════════════════════════════════════════════════
   PHYSICAL CARTRIDGE & POSTER MATERIALS (18 DISTINCT WORLDS)
   ═══════════════════════════════════════════════════════════════ */

/* 1. LIGHT PAPER SKETCHBOOK (draw, gartic) */
.card-light-paper {
  background:
    linear-gradient(rgba(59, 130, 246, 0.1) 1px, transparent 1px) 0 0 / 16px 16px,
    linear-gradient(90deg, rgba(59, 130, 246, 0.1) 1px, transparent 1px) 0 0 / 16px 16px,
    #fffdf7;
  color: #0f172a;
  border: 2.5px solid #1e293b;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #1e293b;
}
.card-light-paper:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #1e293b;
}
.card-light-paper .g-poster {
  border-bottom: 2.5px solid #1e293b;
  background:
    linear-gradient(rgba(59, 130, 246, 0.14) 1px, transparent 1px) 0 0 / 14px 14px,
    linear-gradient(90deg, rgba(59, 130, 246, 0.14) 1px, transparent 1px) 0 0 / 14px 14px,
    #ffffff;
}
.card-light-paper .g-badge { background: #1e293b; color: #fffdf7; border-color: #1e293b; }
.card-light-paper .g-title { color: #0f172a; }
.card-light-paper .g-sub { color: #be123c; }
.card-light-paper .g-desc { color: #334155; }
.card-light-paper .g-pill { background: rgba(15, 23, 42, 0.07); border-color: rgba(15, 23, 42, 0.22); color: #0f172a; }
.card-light-paper .g-btn {
  background: #e11d48; color: #ffffff;
  border: 2px solid #1e293b; box-shadow: 2px 2px 0 #1e293b;
}
.card-light-paper .g-btn-sec {
  background: #ffffff; color: #0f172a; border: 2px solid #1e293b;
}
.card-light-paper .g-btn-sec:hover { background: #fef08a; }

.card-gartic {
  background: radial-gradient(rgba(124, 58, 237, 0.16) 1.2px, transparent 1.2px) 0 0 / 14px 14px, #fffdf7;
  box-shadow: 5px 5px 0 #1e293b;
}
.card-gartic .g-sub { color: #6d28d9; }
.card-gartic .g-btn { background: #7c3aed; color: #ffffff; }

/* 2. PHOSPHOR AMBER CRT (bunker) */
.card-crt {
  background:
    repeating-linear-gradient(0deg, rgba(250, 204, 21, 0.05) 0 2px, transparent 2px 4px),
    linear-gradient(180deg, #0c1006 0%, #070a04 100%);
  color: #fef08a;
  border: 2px solid #ca8a04;
  border-radius: 12px;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.65), inset 0 0 24px rgba(234, 179, 8, 0.1);
}
.card-crt:hover {
  border-color: #facc15;
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.7), 0 0 26px rgba(234, 179, 8, 0.25);
}
.card-crt .g-poster { border-bottom: 2px solid #ca8a04; background: #060903; }
.card-crt .g-badge { background: #0a0e05; color: #facc15; border-color: #eab308; }
.card-crt .g-title { font-family: var(--mono); color: #fde047; letter-spacing: 0.02em; text-transform: uppercase; }
.card-crt .g-sub { color: #a3e635; }
.card-crt .g-desc { color: #d9e0c3; }
.card-crt .g-pill { background: rgba(234, 179, 8, 0.12); border-color: rgba(234, 179, 8, 0.35); color: #fef08a; }
.card-crt .g-btn { background: #eab308; color: #090c05; box-shadow: 0 0 18px rgba(234, 179, 8, 0.35); }
.card-crt .g-btn-sec { background: rgba(234, 179, 8, 0.08); border-color: rgba(234, 179, 8, 0.45); color: #fde047; }
.card-crt .g-btn-sec:hover { background: rgba(234, 179, 8, 0.2); }

/* 3. EMERALD CASINO FELT (poker, durak, uno) */
.card-felt {
  background:
    radial-gradient(circle at 50% 0%, #14633e 0%, #093520 55%, #062114 100%);
  color: #f0fdf4;
  border: 2px solid rgba(250, 204, 21, 0.52);
  box-shadow: 0 16px 34px rgba(0, 0, 0, 0.5), inset 0 0 0 3px rgba(250, 204, 21, 0.08);
}
.card-felt:hover {
  border-color: #facc15;
  box-shadow: 0 22px 42px rgba(0, 0, 0, 0.58), 0 0 26px rgba(16, 185, 129, 0.28);
}
.card-felt .g-poster { border-bottom: 1.5px solid rgba(250, 204, 21, 0.4); background: radial-gradient(circle at 50% 45%, #167247, #062b19); }
.card-felt .g-badge { background: rgba(6, 33, 20, 0.88); color: #fde047; border-color: rgba(250, 204, 21, 0.6); }
.card-felt .g-title { font-family: var(--serif); font-size: 21px; font-weight: 900; color: #fef9c3; }
.card-felt .g-sub { color: #fde047; }
.card-felt .g-desc { color: #d1fae5; }
.card-felt .g-pill { background: rgba(0, 0, 0, 0.28); border-color: rgba(250, 204, 21, 0.28); color: #ecfdf5; }
.card-felt .g-btn { background: linear-gradient(135deg, #fde047, #eab308); color: #052012; }
.card-felt .g-btn-sec { background: rgba(0, 0, 0, 0.28); border-color: rgba(250, 204, 21, 0.42); color: #fef9c3; }
.card-felt .g-btn-sec:hover { background: rgba(250, 204, 21, 0.16); }
.card-uno .g-title { font-family: var(--pop); font-size: 17px; letter-spacing: 0.01em; color: #ffffff; }
.card-uno .g-btn { background: linear-gradient(135deg, #ef4444, #facc15); color: #09090b; }

/* 4. NEO-BRUTALIST POP-ART / COMIC (meme, bluff, quiz, bomb) */
.card-pop {
  background: #14141a;
  color: #ffffff;
  border: 3px solid #09090b;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #a3e635;
}
.card-pop:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #a3e635;
}
.card-pop .g-poster { border-bottom: 3px solid #09090b; }
.card-pop .g-badge { background: #09090b; color: #a3e635; border: 1.5px solid #a3e635; }
.card-pop .g-title { font-family: var(--pop); font-size: 17px; letter-spacing: 0.01em; color: #ffffff; }
.card-pop .g-sub { color: #a3e635; }
.card-pop .g-desc { color: #d4d4d8; }
.card-pop .g-pill { background: rgba(255, 255, 255, 0.08); border: 1.5px solid rgba(255, 255, 255, 0.22); color: #f4f4f5; }
.card-pop .g-btn { background: #a3e635; color: #09090b; border: 2px solid #09090b; box-shadow: 2px 2px 0 #09090b; }
.card-pop .g-btn-sec { background: #27272a; color: #ffffff; border: 2px solid #09090b; }
.card-pop .g-btn-sec:hover { background: #3f3f46; }

.card-pop-pink {
  background: linear-gradient(180deg, #27093e 0%, #160724 100%);
  box-shadow: 5px 5px 0 #facc15;
}
.card-pop-pink:hover { box-shadow: 8px 8px 0 #facc15; }
.card-pop-pink .g-badge { color: #facc15; border-color: #facc15; }
.card-pop-pink .g-sub { color: #f472b6; }
.card-pop-pink .g-btn { background: #facc15; color: #09090b; }

.card-pop-gold {
  background: linear-gradient(180deg, #161442 0%, #0d0c2b 100%);
  box-shadow: 5px 5px 0 #facc15;
}
.card-pop-gold:hover { box-shadow: 8px 8px 0 #facc15; }
.card-pop-gold .g-badge { color: #facc15; border-color: #facc15; }
.card-pop-gold .g-sub { color: #facc15; }
.card-pop-gold .g-btn { background: #facc15; color: #09090b; }

.card-bomb {
  background: linear-gradient(180deg, #240909 0%, #140505 100%);
  box-shadow: 5px 5px 0 #fb923c;
}
.card-bomb:hover { box-shadow: 8px 8px 0 #fb923c; }
.card-bomb .g-badge { color: #fb923c; border-color: #fb923c; }
.card-bomb .g-sub { color: #fb923c; }
.card-bomb .g-btn { background: linear-gradient(135deg, #fb923c, #ef4444); color: #09090b; }

/* 5. 35MM FILMSTRIP CINEMA (dub) */
.card-cinema {
  background: linear-gradient(180deg, #180b10 0%, #0e070b 100%);
  color: #fff1f2;
  border: 2px solid rgba(239, 68, 68, 0.56);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.58);
}
.card-cinema:hover {
  border-color: #ef4444;
  box-shadow: 0 22px 42px rgba(0, 0, 0, 0.65), 0 0 26px rgba(239, 68, 68, 0.26);
}
.card-cinema .g-poster { border-bottom: 2px solid rgba(239, 68, 68, 0.48); background: #0d0609; }
.card-cinema .g-badge { background: rgba(153, 27, 27, 0.9); color: #fff; border-color: #f87171; }
.card-cinema .g-title { color: #ffffff; }
.card-cinema .g-sub { color: #fca5a5; }
.card-cinema .g-desc { color: #e2cfd4; }
.card-cinema .g-pill { background: rgba(239, 68, 68, 0.14); border-color: rgba(239, 68, 68, 0.35); color: #fecaca; }
.card-cinema .g-btn { background: linear-gradient(135deg, #ef4444, #f97316); color: #ffffff; }
.card-cinema .g-btn-sec { background: rgba(255, 255, 255, 0.06); border-color: rgba(239, 68, 68, 0.45); color: #fecaca; }

/* 5b. 35MM IMAX PROJECTION BOOTH (framed) */
.card-framed {
  background: linear-gradient(180deg, #14111a 0%, #08070a 100%);
  color: #faf6ee;
  border: 2px solid rgba(245, 158, 11, 0.48);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.64), inset 0 1px 0 rgba(255, 246, 232, 0.07);
}
.card-framed:hover {
  border-color: #fbbf24;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.72), 0 0 28px rgba(245, 158, 11, 0.24);
}
.card-framed .g-poster { border-bottom: 1.5px solid rgba(245, 158, 11, 0.42); background: #08070a; }
.card-framed .g-poster-badges { top: 18px; right: 10px; }
.card-framed .g-badge { background: rgba(8, 7, 10, 0.90); color: #fbbf24; border-color: rgba(245, 158, 11, 0.56); }
.card-framed .g-title { color: #faf6ee; }
.card-framed .g-sub { color: #fbbf24; }
.card-framed .g-desc { color: #cbc5d2; }
.card-framed .g-pill { background: rgba(245, 158, 11, 0.11); border-color: rgba(245, 158, 11, 0.28); color: #f6ead6; }
.card-framed .g-btn { background: linear-gradient(135deg, #fbbf24, #d97706); color: #0b0906; }
.card-framed .g-btn-sec { background: rgba(255, 246, 232, 0.05); border-color: rgba(245, 158, 11, 0.40); color: #faf6ee; }
.card-framed .g-btn-sec:hover { background: rgba(245, 158, 11, 0.14); border-color: #fbbf24; }

/* 6. SONAR RADAR DOME (battleship) */
.card-radar {
  background: linear-gradient(180deg, #031915 0%, #020e0c 100%);
  color: #ecfdf5;
  border: 2px solid rgba(52, 211, 153, 0.48);
  box-shadow: 0 16px 34px rgba(0, 0, 0, 0.56);
}
.card-radar:hover {
  border-color: #34d399;
  box-shadow: 0 20px 42px rgba(0, 0, 0, 0.62), 0 0 24px rgba(16, 185, 129, 0.25);
}
.card-radar .g-poster { border-bottom: 1.5px solid rgba(52, 211, 153, 0.4); background: #010e0b; }
.card-radar .g-badge { background: rgba(2, 24, 19, 0.9); color: #34d399; border-color: #34d399; }
.card-radar .g-title { font-family: var(--mono); color: #ecfdf5; text-transform: uppercase; letter-spacing: 0.02em; }
.card-radar .g-sub { color: #34d399; }
.card-radar .g-desc { color: #a7f3d0; }
.card-radar .g-pill { background: rgba(16, 185, 129, 0.14); border-color: rgba(52, 211, 153, 0.35); color: #a7f3d0; }
.card-radar .g-btn { background: #10b981; color: #021714; }
.card-radar .g-btn-sec { background: rgba(16, 185, 129, 0.1); border-color: rgba(52, 211, 153, 0.45); color: #a7f3d0; }

/* 7. LIGHT NYT EDITORIAL NEWSPAPER (wordle) */
.card-news {
  background: #f7f6f1;
  color: #121212;
  border: 2px solid #18181b;
  border-radius: 10px;
  box-shadow: 5px 5px 0 rgba(24, 24, 27, 0.9);
}
.card-news:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 rgba(24, 24, 27, 0.95);
}
.card-news .g-poster {
  border-bottom: 2px double #18181b;
  background: #f7f6f1;
  display: flex;
  flex-direction: column;
}
.card-news .g-badge { background: #18181b; color: #f7f6f1; border-color: #18181b; border-radius: 4px; }
.card-news .g-title { font-family: var(--serif); font-size: 21px; font-weight: 900; color: #111111; }
.card-news .g-sub { color: #15803d; }
.card-news .g-desc { color: #374151; }
.card-news .g-pill { background: #eae7dc; border-color: #c2beb0; color: #18181b; }
.card-news .g-btn { background: #121212; color: #ffffff; border-radius: 8px; }
.card-news .g-btn-sec { background: #f7f6f1; color: #121212; border: 1.5px solid #121212; border-radius: 8px; }
.card-news .g-btn-sec:hover { background: #e5e2d5; }

/* 8. LIGHT CORKBOARD + POST-IT (whoami, alias) */
.card-cork {
  background:
    radial-gradient(rgba(120, 74, 30, 0.15) 1px, transparent 1px) 0 0 / 10px 10px,
    linear-gradient(180deg, #f3e1c0 0%, #ebd2a7 100%);
  color: #241508;
  border: 2.5px solid #6b4423;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #4a2d14;
}
.card-cork:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #4a2d14;
}
.card-cork .g-poster {
  border-bottom: 2.5px solid #6b4423;
  background:
    radial-gradient(rgba(92, 52, 18, 0.24) 1px, transparent 1px) 0 0 / 7px 7px,
    radial-gradient(rgba(255, 240, 200, 0.2) 1px, transparent 1px) 3px 4px / 9px 9px,
    #cb9c5e;
}
.card-cork .g-badge { background: #3b2310; color: #fef08a; border-color: #6b4423; }
.card-cork .g-title { color: #231407; }
.card-cork .g-sub { color: #9a3412; }
.card-cork .g-desc { color: #432c16; }
.card-cork .g-pill { background: rgba(67, 44, 22, 0.1); border-color: rgba(107, 68, 35, 0.32); color: #241508; }
.card-cork .g-btn { background: #b45309; color: #ffffff; border: 2px solid #4a2d14; box-shadow: 2px 2px 0 #4a2d14; }
.card-cork .g-btn-sec { background: #fff9ec; color: #241508; border: 2px solid #6b4423; }
.card-cork .g-btn-sec:hover { background: #fef08a; }
.card-alias .g-sub { color: #0f766e; }
.card-alias .g-btn { background: #0f766e; color: #ffffff; }

/* 9. LIGHT MONOPOLY MINT BOARD (monopoly) */
.card-monopoly {
  background: #dceee0;
  color: #102316;
  border: 2.5px solid #122117;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #122117;
}
.card-monopoly:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #122117;
}
.card-monopoly .g-poster { border-bottom: 2.5px solid #122117; background: #cde5d3; }
.card-monopoly .g-badge { background: #122117; color: #dceee0; border-color: #122117; }
.card-monopoly .g-title { color: #102316; letter-spacing: -0.02em; }
.card-monopoly .g-sub { color: #b91c1c; }
.card-monopoly .g-desc { color: #1e3a28; }
.card-monopoly .g-pill { background: rgba(16, 35, 22, 0.09); border-color: rgba(16, 35, 22, 0.25); color: #102316; }
.card-monopoly .g-btn { background: #d62828; color: #ffffff; border: 2px solid #122117; box-shadow: 2px 2px 0 #122117; }
.card-monopoly .g-btn-sec { background: #f2fbf4; color: #102316; border: 2px solid #122117; }
.card-monopoly .g-btn-sec:hover { background: #bbf7d0; }

/* 10. LIGHT 1970s CREAM & WALNUT RADIO (wavelength) */
.card-retro70 {
  background: linear-gradient(180deg, #f6edd9 0%, #ede0c4 100%);
  color: #2b180b;
  border: 2.5px solid #4e2e18;
  border-radius: 16px;
  box-shadow: 5px 5px 0 #361e0e;
}
.card-retro70:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #361e0e;
}
.card-retro70 .g-poster { border-bottom: 3px solid #4e2e18; background: #4e2e18; }
.card-retro70 .g-badge { background: #2b180b; color: #fde68a; border-color: #92400e; }
.card-retro70 .g-title { font-family: var(--serif); font-size: 21px; font-weight: 900; color: #2b180b; }
.card-retro70 .g-sub { color: #b45309; }
.card-retro70 .g-desc { color: #4a2e1b; }
.card-retro70 .g-pill { background: rgba(78, 46, 24, 0.1); border-color: rgba(78, 46, 24, 0.28); color: #2b180b; }
.card-retro70 .g-btn { background: #c2410c; color: #fff7ed; border: 2px solid #4e2e18; box-shadow: 2px 2px 0 #4e2e18; }
.card-retro70 .g-btn-sec { background: #fbf5e9; color: #2b180b; border: 2px solid #4e2e18; }
.card-retro70 .g-btn-sec:hover { background: #fed7aa; }

/* 11. LIGHT MANILA / PARCHMENT DOSSIER (spy, codenames) */
.card-dossier {
  background: linear-gradient(180deg, #f5ebd5 0%, #e9d9b8 100%);
  color: #23170b;
  border: 2px solid #6b4e2e;
  border-radius: 12px;
  box-shadow: 5px 5px 0 #47321b;
}
.card-dossier:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #47321b;
}
.card-dossier .g-poster { border-bottom: 2px dashed #7c5b37; background: #efe1c2; }
.card-dossier .g-badge { background: #2b1c0e; color: #f5ebd5; border-color: #6b4e2e; }
.card-dossier .g-title { font-family: var(--serif); font-size: 21px; font-weight: 900; color: #23170b; }
.card-dossier .g-sub { color: #991b1b; }
.card-dossier .g-desc { color: #42301e; }
.card-dossier .g-pill { background: rgba(66, 48, 30, 0.1); border-color: rgba(107, 78, 46, 0.34); color: #23170b; }
.card-dossier .g-btn { background: #991b1b; color: #fffdf7; border: 2px solid #450a0a; }
.card-dossier .g-btn-sec { background: #fbf5e6; color: #23170b; border: 1.5px solid #6b4e2e; }
.card-dossier .g-btn-sec:hover { background: #e2cfa9; }
.card-codenames .g-sub { color: #1d4ed8; }
.card-codenames .g-btn { background: #1e293b; color: #ffffff; border-color: #0f172a; }

/* 12. KRILLION OCEAN ABYSS CARTRIDGE (krillion) */
.card-krillion {
  background: linear-gradient(180deg, #0b223d 0%, #091229 100%);
  color: #f0f9ff;
  border: 2px solid #38d9f0;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.54), 0 0 24px rgba(56, 217, 240, 0.18);
}
.card-krillion:hover {
  border-color: #7dd3fc;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.62), 0 0 32px rgba(56, 217, 240, 0.32);
}
.card-krillion .g-poster { border-bottom: 2px solid #38d9f0; background: #091229; }
.card-krillion .g-badge { background: rgba(9, 18, 41, 0.86); color: #38d9f0; border-color: #38d9f0; }
.card-krillion .g-title { color: #ffffff; }
.card-krillion .g-sub { color: #38d9f0; }
.card-krillion .g-desc { color: #bae6fd; }
.card-krillion .g-pill { background: rgba(56, 217, 240, 0.13); border-color: rgba(56, 217, 240, 0.35); color: #e0f2fe; }
.card-krillion .g-btn { background: linear-gradient(135deg, #38d9f0, #f472b6); color: #051121; }

/* 13. CRIMSON VELVET ART-DECO (mafia) */
.card-velvet {
  background: radial-gradient(circle at 50% 0%, #3a0918 0%, #1d040c 60%, #100207 100%);
  color: #fef3c7;
  border: 2px solid rgba(234, 179, 8, 0.56);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6), inset 0 0 0 3px rgba(234, 179, 8, 0.1);
}
.card-velvet:hover {
  border-color: #facc15;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.68), 0 0 26px rgba(225, 29, 72, 0.28);
}
.card-velvet .g-poster { border-bottom: 1.5px solid rgba(234, 179, 8, 0.45); background: #19040b; }
.card-velvet .g-badge { background: rgba(25, 4, 11, 0.9); color: #fde68a; border-color: #eab308; }
.card-velvet .g-title { font-family: var(--serif); font-size: 22px; font-weight: 900; color: #fef3c7; }
.card-velvet .g-sub { color: #f59e0b; }
.card-velvet .g-desc { color: #ebd6dc; }
.card-velvet .g-pill { background: rgba(234, 179, 8, 0.1); border-color: rgba(234, 179, 8, 0.3); color: #fde68a; }
.card-velvet .g-btn { background: linear-gradient(135deg, #fde68a, #d97706); color: #19040b; }
.card-velvet .g-btn-sec { background: rgba(255, 255, 255, 0.05); border-color: rgba(234, 179, 8, 0.42); color: #fef3c7; }

/* 14. SYNTHWAVE VINYL CLUB (music) */
.card-vinyl {
  background: linear-gradient(180deg, #1b0730 0%, #0d041a 100%);
  color: #fdf4ff;
  border: 2px solid rgba(244, 114, 182, 0.56);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.58);
}
.card-vinyl:hover {
  border-color: #f472b6;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.65), 0 0 28px rgba(244, 114, 182, 0.3);
}
.card-vinyl .g-poster { border-bottom: 1.5px solid rgba(244, 114, 182, 0.45); background: #160428; }
.card-vinyl .g-badge { background: rgba(22, 4, 40, 0.88); color: #f472b6; border-color: #f472b6; }
.card-vinyl .g-title { color: #ffffff; }
.card-vinyl .g-sub { color: #f472b6; }
.card-vinyl .g-desc { color: #e9d5ff; }
.card-vinyl .g-pill { background: rgba(244, 114, 182, 0.14); border-color: rgba(244, 114, 182, 0.35); color: #fbcfe8; }
.card-vinyl .g-btn { background: linear-gradient(135deg, #ec4899, #38bdf8); color: #090414; }
.card-vinyl .g-btn-sec { background: rgba(255, 255, 255, 0.06); border-color: rgba(244, 114, 182, 0.45); color: #fbcfe8; }

/* 14b. SHIBUYA VELVET & SMOKED BRASS VIP KTV (karaoke) */
.card-karaoke {
  background: linear-gradient(180deg, #16101e 0%, #0d0a11 100%);
  color: #faf6ef;
  border: 2px solid rgba(240, 198, 116, 0.46);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 244, 228, 0.06);
}
.card-karaoke:hover {
  border-color: #f0c674;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.7), 0 0 26px rgba(225, 29, 72, 0.24);
}
.card-karaoke .g-poster { border-bottom: 1.5px solid rgba(240, 198, 116, 0.36); background: #0d0a11; }
.card-karaoke .g-badge { background: rgba(13, 10, 17, 0.9); color: #f0c674; border-color: rgba(240, 198, 116, 0.56); }
.card-karaoke .g-title { color: #faf6ef; }
.card-karaoke .g-sub { color: #f0c674; }
.card-karaoke .g-desc { color: #c7bed0; }
.card-karaoke .g-pill { background: rgba(240, 198, 116, 0.1); border-color: rgba(240, 198, 116, 0.28); color: #f5e6c8; }
.card-karaoke .g-btn { background: linear-gradient(135deg, #f43f5e, #be123c); color: #faf6ef; }
.card-karaoke .g-btn-sec { background: rgba(255, 244, 228, 0.05); border-color: rgba(240, 198, 116, 0.38); color: #faf6ef; }
.card-karaoke .g-btn-sec:hover { background: rgba(240, 198, 116, 0.14); border-color: #f0c674; }

/* 15. TV STUDIO / TIER RACK / INTERROGATION (sigame, tierlist, imposter) */
.card-studio {
  background: linear-gradient(180deg, #091d54 0%, #050f2e 100%);
  color: #f8fafc;
  border: 2px solid rgba(250, 204, 21, 0.56);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.56);
}
.card-studio:hover {
  border-color: #facc15;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.64), 0 0 28px rgba(59, 130, 246, 0.3);
}
.card-studio .g-poster { border-bottom: 2px solid rgba(250, 204, 21, 0.45); background: #06143b; }
.card-studio .g-badge { background: rgba(5, 15, 46, 0.9); color: #fde047; border-color: #facc15; }
.card-studio .g-title { color: #ffffff; }
.card-studio .g-sub { color: #fde047; }
.card-studio .g-desc { color: #cbd5e1; }
.card-studio .g-pill { background: rgba(250, 204, 21, 0.12); border-color: rgba(250, 204, 21, 0.32); color: #fef08a; }
.card-studio .g-btn { background: linear-gradient(135deg, #facc15, #f59e0b); color: #050f2e; }
.card-studio .g-btn-sec { background: rgba(255, 255, 255, 0.07); border-color: rgba(250, 204, 21, 0.42); color: #fef08a; }

.card-tierlist {
  background: linear-gradient(180deg, #141622 0%, #0c0e17 100%);
  border-color: rgba(255, 255, 255, 0.22);
}
.card-tierlist:hover { border-color: #f97316; box-shadow: 0 22px 44px rgba(0, 0, 0, 0.64), 0 0 24px rgba(249, 115, 22, 0.25); }
.card-tierlist .g-poster { border-bottom-color: rgba(255, 255, 255, 0.16); background: #0d0f18; }
.card-tierlist .g-sub { color: #fb923c; }
.card-tierlist .g-pill { background: rgba(255, 255, 255, 0.08); border-color: rgba(255, 255, 255, 0.18); color: #e2e8f0; }
.card-tierlist .g-btn { background: linear-gradient(90deg, #ef4444, #f59e0b, #4ade80); color: #09090b; }

.card-imposter {
  background: linear-gradient(180deg, #0d121c 0%, #070a10 100%);
  border-color: rgba(244, 63, 94, 0.54);
}
.card-imposter:hover { border-color: #f43f5e; box-shadow: 0 22px 44px rgba(0, 0, 0, 0.65), 0 0 26px rgba(244, 63, 94, 0.28); }
.card-imposter .g-poster { border-bottom-color: rgba(244, 63, 94, 0.45); background: #070a10; }
.card-imposter .g-badge { color: #fda4af; border-color: #f43f5e; }
.card-imposter .g-sub { color: #fb7185; }
.card-imposter .g-pill { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.34); color: #fecdd3; }
.card-imposter .g-btn { background: linear-gradient(135deg, #f43f5e, #e11d48); color: #ffffff; }
.card-imposter .g-btn-sec { border-color: rgba(244, 63, 94, 0.45); color: #fecdd3; }

/* 16. TORCHLIT MEDIEVAL STONE (avalon) */
.card-stone {
  background:
    radial-gradient(circle at 12% 0%, rgba(251, 146, 60, 0.16), transparent 45%),
    linear-gradient(180deg, #1d1712 0%, #120e0b 100%);
  color: #fef3c7;
  border: 2px solid #b45309;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.6), inset 0 0 0 2px rgba(245, 158, 11, 0.12);
}
.card-stone:hover {
  border-color: #f59e0b;
  box-shadow: 0 22px 44px rgba(0, 0, 0, 0.66), 0 0 26px rgba(245, 158, 11, 0.24);
}
.card-stone .g-poster { border-bottom: 2px solid #92400e; background: #14100d; }
.card-stone .g-badge { background: rgba(20, 16, 13, 0.9); color: #fcd34d; border-color: #d97706; }
.card-stone .g-title { font-family: var(--serif); font-size: 22px; font-weight: 900; color: #fef3c7; }
.card-stone .g-sub { color: #f59e0b; }
.card-stone .g-desc { color: #e2d5c6; }
.card-stone .g-pill { background: rgba(217, 119, 6, 0.14); border-color: rgba(217, 119, 6, 0.36); color: #fde68a; }
.card-stone .g-btn { background: linear-gradient(135deg, #f59e0b, #d97706); color: #19120b; }
.card-stone .g-btn-sec { background: rgba(255, 255, 255, 0.05); border-color: rgba(217, 119, 6, 0.45); color: #fde68a; }

/* 17. VOXEL CARTRIDGE (craft) */
.card-voxel {
  background: linear-gradient(180deg, #102617 0%, #0a1821 100%);
  color: #f7fee7;
  border: 2.5px solid #84cc16;
  border-radius: 12px;
  box-shadow: 5px 5px 0 #1e3a1e;
}
.card-voxel:hover {
  transform: translate(-2px, -3px);
  box-shadow: 8px 8px 0 #365314;
}
.card-voxel .g-poster { border-bottom: 2.5px solid #65a30d; background: #0e2438; }
.card-voxel .g-badge { background: #0f172a; color: #bef264; border-color: #84cc16; border-radius: 5px; }
.card-voxel .g-title { font-family: var(--mono); color: #f7fee7; letter-spacing: 0.01em; }
.card-voxel .g-sub { color: #a3e635; }
.card-voxel .g-desc { color: #d9f99d; }
.card-voxel .g-pill { background: rgba(132, 204, 22, 0.14); border-color: rgba(132, 204, 22, 0.36); color: #ecfccb; }
.card-voxel .g-btn { background: linear-gradient(135deg, #a3e635, #22c55e); color: #09190c; border-radius: 8px; }

/* 18. OPEN-SOURCE ARENA CABINET CARDS */
.card-arena {
  background: linear-gradient(180deg, #111829 0%, #090e1a 100%);
  color: #f8fafc;
  border: 2px solid color-mix(in srgb, var(--ac) 52%, rgba(255, 255, 255, 0.14));
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.48);
}
.card-arena:hover {
  border-color: var(--ac);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6), 0 0 24px color-mix(in srgb, var(--ac) 28%, transparent);
}
.card-arena .g-poster { border-bottom: 1.5px solid color-mix(in srgb, var(--ac) 42%, transparent); }
.card-arena .g-sub { color: var(--ac); }
.card-arena .g-desc { color: #c4d1e8; }
.card-arena .g-btn { background: linear-gradient(135deg, var(--ac), var(--ac2)); color: #07101f; }

/* ═══════════════════════════════════════════════════════════════
   POSTER MICRO-COMPONENTS & SUBTLE ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */
@keyframes hubPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.85); }
}
@keyframes hubSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Hazard caution bar (Bunker) */
.p-hazard {
  position: absolute; top: 0; left: 0; right: 0; height: 11px; z-index: 4;
  background: repeating-linear-gradient(-45deg, #eab308 0 9px, #11110b 9px 18px);
  border-bottom: 1.5px solid #000;
}
.card-crt .g-poster-badges { top: 16px; }
.card-cinema .g-poster-badges { top: 20px; right: 10px; }
.card-monopoly .g-poster-badges { top: 16px; right: 18px; }
.card-retro70 .g-poster-badges { top: 15px; right: 15px; }
.p-crt-tag {
  position: absolute; top: 18px; left: 12px; z-index: 4;
  font-family: var(--crt); font-size: 20px; line-height: 1; letter-spacing: 0.06em;
  color: #facc15; text-shadow: 0 0 10px rgba(250, 204, 21, 0.7);
}
.p-crt-stat {
  position: absolute; bottom: 8px; left: 12px; z-index: 4;
  font-family: var(--mono); font-size: 9.5px; font-weight: 700;
  color: #a3e635; opacity: 0.9;
}

/* 35mm Cinema Filmstrip (Dub) */
.p-sprockets-t, .p-sprockets-b {
  position: absolute; left: 0; right: 0; height: 14px; z-index: 4;
  background:
    repeating-linear-gradient(90deg, transparent 0 6px, rgba(255, 255, 255, 0.24) 6px 14px, transparent 14px 22px) center / 100% 7px no-repeat,
    #070305;
}
.p-sprockets-t { top: 0; border-bottom: 1px solid rgba(255, 255, 255, 0.14); }
.p-sprockets-b { bottom: 0; border-top: 1px solid rgba(255, 255, 255, 0.14); }
.p-onair {
  position: absolute; top: 22px; left: 12px; z-index: 5;
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 6px;
  background: #dc2626; color: #ffffff;
  font-family: var(--mono); font-size: 11px; font-weight: 800; letter-spacing: 0.08em;
  box-shadow: 0 0 18px rgba(220, 38, 38, 0.75);
}
.p-onair i {
  width: 7px; height: 7px; border-radius: 50%; background: #ffffff;
  animation: hubPulse 1.2s ease-in-out infinite;
}

/* Wordle Newspaper Masthead + Mini Tiles */
.p-news-head {
  text-align: left;
  padding: 6px 98px 5px 12px;
  border-bottom: 1px solid #18181b;
  flex-shrink: 0;
}
.p-news-mast {
  font-family: var(--serif); font-size: 13px; font-weight: 900; letter-spacing: 0.03em;
  color: #111111; line-height: 1.05; white-space: nowrap;
}
.p-news-sub {
  margin-top: 2px; font-family: var(--mono); font-size: 8px; font-weight: 700;
  color: #52525b; letter-spacing: 0.06em; line-height: 1.1; white-space: nowrap;
}
.p-wordle-row {
  display: flex; justify-content: center; gap: 5px; margin-top: auto;
}
.p-wt {
  width: 28px; height: 28px; border-radius: 3px;
  display: grid; place-items: center;
  font-family: var(--mono); font-size: 14px; font-weight: 800; color: #ffffff;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.18);
}
.p-wt.g { background: #538d4e; }
.p-wt.y { background: #c9b458; }
.p-wt.x { background: #787c7e; }
.p-wordle-ghost {
  display: flex; justify-content: center; gap: 5px; margin-top: 5px; margin-bottom: auto;
}
.p-wordle-ghost span {
  width: 28px; height: 28px; border: 1.5px solid #c7c4b8; border-radius: 3px;
  background: rgba(255, 255, 255, 0.55);
}

/* Monopoly Header Ribbon + Streets */
.p-mono-bar {
  position: relative; z-index: 4;
  height: 36px; margin: 10px 12px 0;
  background: #d62828; border: 2px solid #122117; border-radius: 6px;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.85), 2px 2px 0 #122117;
  display: flex; align-items: center; justify-content: flex-start; padding-left: 12px;
  font-family: var(--display); font-size: 13px; font-weight: 800; letter-spacing: 0.06em; color: #ffffff;
}
.p-mono-streets {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px;
  margin: 10px 12px 0; position: relative; z-index: 4;
}
.p-street {
  height: 54px; background: #f4fbf5; border: 1.8px solid #122117; border-radius: 4px;
  overflow: hidden; display: flex; flex-direction: column; justify-content: space-between;
}
.p-street-cap { height: 15px; border-bottom: 1.5px solid #122117; display: flex; align-items: center; justify-content: center; gap: 2px; }
.p-house { width: 6px; height: 6px; background: #16a34a; border: 1px solid #052e16; border-radius: 1px; }
.p-hotel { width: 9px; height: 7px; background: #dc2626; border: 1px solid #450a0a; border-radius: 1px; }
.p-street-lbl {
  font-family: var(--mono); font-size: 8px; font-weight: 800; color: #122117;
  text-align: center; padding: 0 2px 5px;
}

/* Corkboard Post-it + Pushpin */
.p-postit {
  position: absolute; left: 20px; top: 18px; z-index: 4;
  width: 146px; padding: 14px 12px 12px;
  background: linear-gradient(160deg, #fef08a 0%, #fde047 100%);
  color: #1f140a;
  border: 1.5px solid #ca8a04;
  box-shadow: 4px 6px 10px rgba(45, 24, 5, 0.34);
  transform: rotate(-4deg);
  transition: transform 0.2s;
}
.card-cork:hover .p-postit { transform: rotate(-1deg) scale(1.03); }
.p-pin {
  position: absolute; top: -8px; left: 50%; transform: translateX(-50%);
  width: 16px; height: 16px; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fca5a5, #dc2626 55%, #7f1d1d 100%);
  border: 1.5px solid #450a0a;
  box-shadow: 0 3px 4px rgba(0, 0, 0, 0.35);
}
.p-postit-h { font-family: var(--pop); font-size: 14px; color: #1c1917; line-height: 1.1; }
.p-postit-s { margin-top: 4px; font-family: var(--mono); font-size: 10px; font-weight: 800; color: #854d0e; }
.p-postit-alt {
  position: absolute; right: 16px; bottom: 10px; z-index: 3;
  padding: 6px 10px; background: #fbcfe8; border: 1.5px solid #db2777;
  color: #831843; font-family: var(--mono); font-size: 10px; font-weight: 800;
  transform: rotate(5deg); box-shadow: 3px 4px 8px rgba(45, 24, 5, 0.25);
}

/* Top Secret / Classified Rubber Stamp */
.p-stamp {
  position: absolute; z-index: 5;
  padding: 3px 9px; border: 2.5px solid #b91c1c; border-radius: 4px;
  color: #b91c1c; font-family: var(--pop); font-size: 11px; letter-spacing: 0.08em;
  text-transform: uppercase;
  transform: rotate(-9deg);
  background: rgba(254, 242, 242, 0.65);
  box-shadow: inset 0 0 0 1px rgba(185, 28, 28, 0.3);
}
.p-stamp-dark {
  border-color: #f43f5e; color: #fb7185; background: rgba(136, 19, 55, 0.38);
  text-shadow: 0 0 10px rgba(244, 63, 94, 0.55);
}

/* Fanned Playing Cards (Poker, Durak, UNO) */
.p-card-fan {
  position: absolute; left: 18px; bottom: 10px; z-index: 4;
  display: flex; align-items: flex-end;
}
.p-pc {
  width: 52px; height: 74px; border-radius: 7px;
  background: #ffffff; border: 1.5px solid #cbd5e1;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.42);
  padding: 5px 6px; display: flex; flex-direction: column; justify-content: space-between;
  font-family: var(--mono); font-weight: 800; line-height: 1;
  transition: transform 0.22s;
}
.p-pc.blk { color: #0f172a; }
.p-pc.red { color: #dc2626; }
.p-pc-big { align-self: center; font-size: 24px; line-height: 1; }
.p-pc-1 { transform: rotate(-11deg) translateY(3px); }
.p-pc-2 { transform: rotate(7deg) translate(-12px, -2px); }
.card-felt:hover .p-pc-1 { transform: rotate(-16deg) translate(-2px, 1px); }
.card-felt:hover .p-pc-2 { transform: rotate(12deg) translate(-8px, -4px); }

/* UNO Fanned Cards */
.p-uno {
  width: 50px; height: 74px; border-radius: 8px;
  border: 2.5px solid #ffffff;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
  display: grid; place-items: center; position: relative;
  font-family: var(--pop); font-size: 20px; color: #ffffff;
  transition: transform 0.22s;
}
.p-uno-oval {
  width: 36px; height: 50px; border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.85);
  transform: rotate(22deg); position: absolute;
}
.p-uno span { position: relative; z-index: 2; text-shadow: 1.5px 1.5px 0 rgba(0, 0, 0, 0.55); }
.p-uno-r { background: #dc2626; transform: rotate(-14deg) translateY(4px); }
.p-uno-b { background: #2563eb; transform: rotate(-2deg) translate(-12px, 0); }
.p-uno-w { background: #111827; transform: rotate(11deg) translate(-22px, -3px); }
.card-uno:hover .p-uno-r { transform: rotate(-19deg) translate(-3px, 2px); }
.card-uno:hover .p-uno-w { transform: rotate(16deg) translate(-18px, -6px); }

/* SIGame 3x3 Jeopardy Mini Grid */
.p-si-grid {
  position: relative; z-index: 4;
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px;
  width: 188px; margin: 18px 0 0 16px;
}
.p-si-cell {
  height: 26px; border-radius: 4px;
  background: linear-gradient(180deg, #102a78, #081a52);
  border: 1.5px solid rgba(250, 204, 21, 0.55);
  display: grid; place-items: center;
  font-family: var(--mono); font-size: 11px; font-weight: 800; color: #fde047;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
}
.p-si-cell.hot {
  background: linear-gradient(135deg, #facc15, #f59e0b);
  color: #061338; border-color: #ffffff;
  box-shadow: 0 0 14px rgba(250, 204, 21, 0.7);
}

/* Tier-List Mini S-A-B-C-F Rack */
.p-tier-rack {
  position: relative; z-index: 4;
  display: flex; flex-direction: column; gap: 3px;
  padding: 7px 12px;
}
.p-tier-row {
  display: flex; align-items: center; gap: 4px; height: 18px;
}
.p-tier-k {
  width: 24px; height: 18px; border-radius: 3px;
  display: grid; place-items: center;
  font-family: var(--mono); font-size: 11px; font-weight: 800; color: #09090b;
}
.p-tier-track {
  flex: 1; height: 18px; border-radius: 3px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: flex; align-items: center; gap: 4px; padding: 0 4px;
}
.p-tier-chip {
  height: 11px; border-radius: 2px; opacity: 0.9;
}

/* Spinning Vinyl Record (Music) */
.p-vinyl-disc {
  position: absolute; left: 74px; top: 13px; width: 96px; height: 96px; z-index: 3;
  transition: transform 0.35s ease;
}
.card-vinyl:hover .p-vinyl-disc {
  transform: translateX(12px) rotate(48deg);
}
.p-vinyl-sleeve {
  position: absolute; left: 16px; top: 12px; width: 96px; height: 96px; z-index: 4;
  border-radius: 6px; border: 1.5px solid rgba(244, 114, 182, 0.75);
  background: linear-gradient(135deg, #2e074e 0%, #9d174d 58%, #0284c7 100%);
  box-shadow: 4px 6px 16px rgba(0, 0, 0, 0.55);
  padding: 8px; display: flex; flex-direction: column; justify-content: space-between;
}
.p-vinyl-sleeve b { font-family: var(--pop); font-size: 11px; color: #ffffff; line-height: 1.1; }
.p-vinyl-sleeve span { font-family: var(--mono); font-size: 8.5px; font-weight: 800; color: #fde047; }

/* Radar Sweep Hover */
.p-radar-sweep { transform-origin: 110px 61px; transition: transform 0.5s ease; }
.card-radar:hover .p-radar-sweep { transform: rotate(36deg); }

/* Radio Needle Hover */
.p-radio-needle { transform-origin: 160px 104px; transition: transform 0.3s ease; }
.card-retro70:hover .p-radio-needle { transform: rotate(12deg); }

/* 35mm Camera Aperture Iris Hover (Framed) */
.p-framed-aperture { transform-origin: 218px 65px; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
.card-framed:hover .p-framed-aperture { transform: rotate(30deg) scale(1.04); }

/* Shibuya Velvet KTV Spinning Vinyl Hover (Karaoke) */
.p-kar-disc { transform-origin: 120px 61px; transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
.card-karaoke:hover .p-kar-disc { transform: translateX(10px) rotate(42deg); }

/* ── Open-Source Arena Section ── */
.hub-arena { margin-top: 46px; }
.hub-arena-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  margin-bottom: 18px;
}
.hub-arena-head h2 {
  margin: 8px 0 4px;
  font-family: var(--display); font-size: clamp(20px, 2.8vw, 27px); color: #ffffff;
}
.hub-arena-head p { margin: 0; font-size: 13px; color: var(--muted); }

/* ── Footer & Toast ── */
.hub-foot {
  margin-top: 44px; padding-top: 18px; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px;
  font-family: var(--mono); font-size: 11px; color: #6e81a0;
}
.hub-toast {
  position: fixed; bottom: 22px; left: 50%; transform: translate(-50%, 16px); z-index: 90;
  padding: 10px 18px; border-radius: 12px;
  background: #0d162d; border: 1.5px solid #38bdf8; color: #fff;
  font-size: 13px; font-weight: 700; opacity: 0; pointer-events: none; transition: 0.2s;
}
.hub-toast.on { opacity: 1; transform: translate(-50%, 0); }
.hidden { display: none !important; }

@media (max-width: 560px) {
  .hub-cards { grid-template-columns: 1fr; gap: 18px; }
  .hub-stats-pill { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .p-onair i { animation: none; }
  .g-card, .p-postit, .p-pc, .p-uno, .p-vinyl-disc, .p-radar-sweep, .p-radio-needle, .p-framed-aperture, .p-kar-disc { transition: none; }
}
`;

export const GAMES_HUB_CLIENT_SCRIPT = String.raw`(function () {
  var toastEl = document.getElementById('hubToast');
  var tTimer = 0;
  function toast(m) {
    if (!toastEl) return;
    toastEl.textContent = m;
    toastEl.classList.add('on');
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  }

  // Smart client search + filter tabs (handles RU<->EN keyboard layout flip, translit, synonyms, 1-char typo)
  var cards = Array.prototype.slice.call(document.querySelectorAll('#hubCards .g-card'));
  var arenaCards = Array.prototype.slice.call(document.querySelectorAll('#arenaCards .g-card'));
  var activeFilter = 'all';
  var searchInp = document.getElementById('hubSearchInput');
  var searchClr = document.getElementById('hubSearchClear');
  var hubGrid = document.getElementById('hubCards');
  var EN_LAY = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
  var RU_LAY = "йцукенгшщзхъфывапролджэячсмитьбю";
  function flipLayout(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var ei = EN_LAY.indexOf(ch);
      if (ei >= 0) { out += RU_LAY.charAt(ei); continue; }
      var ri = RU_LAY.indexOf(ch);
      if (ri >= 0) { out += EN_LAY.charAt(ri); continue; }
      out += ch;
    }
    return out;
  }
  var TR_RU = { 'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya' };
  function toLat(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      out += (TR_RU[c] !== undefined ? TR_RU[c] : c);
    }
    return out;
  }
  function normSearch(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function editDist1(a, b) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return 2;
    var i = 0, j = 0, d = 0;
    while (i < la && j < lb) {
      if (a.charCodeAt(i) === b.charCodeAt(j)) { i++; j++; continue; }
      d++;
      if (d > 1) return 2;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    if (i < la || j < lb) d++;
    return d;
  }
  function cardMatchesQuery(hayNorm, hayLat, rawQ) {
    if (!rawQ) return true;
    var variants = [normSearch(rawQ)];
    var fl = normSearch(flipLayout(rawQ.toLowerCase()));
    if (fl && variants.indexOf(fl) === -1) variants.push(fl);
    var hayWords = hayNorm.split(' ').concat(hayLat.split(' '));
    for (var v = 0; v < variants.length; v++) {
      var qv = variants[v];
      if (!qv) continue;
      var qLat = toLat(qv);
      if (hayNorm.indexOf(qv) !== -1 || (qLat.length >= 2 && hayLat.indexOf(qLat) !== -1)) return true;
      var toks = qv.split(' ').filter(Boolean);
      if (toks.length === 0) continue;
      var allOk = true;
      for (var t = 0; t < toks.length; t++) {
        var tk = toks[t];
        var tkLat = toLat(tk);
        var hit = hayNorm.indexOf(tk) !== -1 || (tkLat.length >= 2 && hayLat.indexOf(tkLat) !== -1);
        if (!hit && tk.length >= 4) {
          for (var w = 0; w < hayWords.length; w++) {
            var hw = hayWords[w];
            if (hw.length >= 4 && (editDist1(tk, hw) <= 1 || editDist1(tkLat, hw) <= 1)) { hit = true; break; }
          }
        }
        if (!hit) { allOk = false; break; }
      }
      if (allOk) return true;
    }
    return false;
  }
  function prepCardIndex(list) {
    list.forEach(function (c) {
      var txt = (c.getAttribute('data-search') || '') + ' ' + (c.textContent || '');
      var n = normSearch(txt);
      c._hNorm = n;
      c._hLat = toLat(n);
    });
  }
  prepCardIndex(cards);
  prepCardIndex(arenaCards);
  function applyHubFilters() {
    var q = searchInp ? searchInp.value.trim() : '';
    if (searchClr) searchClr.classList.toggle('on', q.length > 0);
    var visCount = 0;
    cards.forEach(function (c) {
      var tags = c.getAttribute('data-tags') || '';
      var tabOk = q.length > 0 || activeFilter === 'all' || tags.indexOf(activeFilter) !== -1;
      var qOk = cardMatchesQuery(c._hNorm || '', c._hLat || '', q);
      var show = tabOk && qOk;
      c.classList.toggle('hidden', !show);
      if (show) visCount++;
    });
    var arenaVis = 0;
    arenaCards.forEach(function (c) {
      var qOk = cardMatchesQuery(c._hNorm || '', c._hLat || '', q);
      c.classList.toggle('hidden', !qOk);
      if (qOk) arenaVis++;
    });
    var emptyEl = document.getElementById('hubSearchEmpty');
    if (visCount === 0 && arenaVis === 0 && q) {
      if (!emptyEl && hubGrid) {
        emptyEl = document.createElement('div');
        emptyEl.id = 'hubSearchEmpty';
        emptyEl.className = 'hub-search-empty';
        hubGrid.appendChild(emptyEl);
      }
      if (emptyEl) emptyEl.textContent = 'По запросу «' + q + '» игр не найдено. Попробуй сбросить поиск.';
    } else if (emptyEl) {
      emptyEl.remove();
    }
  }
  document.querySelectorAll('[data-hub-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-hub-filter]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-hub-filter') || 'all';
      applyHubFilters();
    });
  });
  if (searchInp) searchInp.addEventListener('input', applyHubFilters);
  if (searchClr) searchClr.addEventListener('click', function () {
    if (searchInp) { searchInp.value = ''; searchInp.focus(); }
    applyHubFilters();
  });

  // Universal join by short room code (47PH), full code (KAR-47PH / KAR47PH) or pasted invite link
  var codeInp = document.getElementById('hubCodeInput');
  var goBtn = document.getElementById('hubCodeBtn');
  var codeBusy = false;
  function goCode() {
    if (codeBusy) return;
    var raw = (codeInp && codeInp.value || '').trim();
    if (!raw) { toast('Введи 4-значный код (например 47PH), код комнаты (KAR-47PH) или ссылку'); return; }
    var urlMatch = raw.match(/(\/(?:games\/[a-z]+\/room|krillion\/room)\/[A-Za-z0-9-]+)/i);
    if (urlMatch) { window.location.href = urlMatch[1]; return; }
    codeBusy = true;
    if (goBtn) goBtn.disabled = true;
    fetch('/api/games/resolve-code/' + encodeURIComponent(raw))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          return { ok: r.ok, data: data };
        });
      })
      .then(function (res) {
        if (res.ok && res.data && res.data.url) {
          window.location.href = res.data.url;
          return;
        }
        codeBusy = false;
        if (goBtn) goBtn.disabled = false;
        toast((res.data && res.data.error) || 'Комната с таким кодом не найдена. Проверь код у хоста или вставь ссылку.');
      })
      .catch(function () {
        codeBusy = false;
        if (goBtn) goBtn.disabled = false;
        toast('Ошибка сети при поиске комнаты по коду');
      });
  }
  if (goBtn) goBtn.addEventListener('click', goCode);
  if (codeInp) codeInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') goCode(); });

  // 1-click Universal Company Lobby CTA
  var quickLobbyBtn = document.getElementById('hubQuickLobbyBtn');
  if (quickLobbyBtn) {
    quickLobbyBtn.addEventListener('click', function () {
      quickLobbyBtn.disabled = true;
      fetch('/api/games/codenames/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.invitePath) {
            window.location.href = d.invitePath + '?lobby=1';
          } else {
            quickLobbyBtn.disabled = false;
            toast('Не удалось создать общее лобби');
          }
        })
        .catch(function () {
          quickLobbyBtn.disabled = false;
          toast('Ошибка сети при создании лобби');
        });
    });
  }

  // Instant room creation from card CTA
  document.querySelectorAll('[data-create-game]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var gid = btn.getAttribute('data-create-game');
      if (!gid) return;
      btn.disabled = true;
      fetch('/api/games/' + encodeURIComponent(gid) + '/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.invitePath) {
            window.location.href = d.invitePath;
          } else {
            btn.disabled = false;
            toast('Не удалось создать комнату');
          }
        })
        .catch(function () {
          btn.disabled = false;
          toast('Ошибка сети при создании комнаты');
        });
    });
  });

  // Live active rooms counters
  fetch('/api/games/active')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data || !data.stats) return;
      Object.keys(data.stats).forEach(function (gid) {
        var st = data.stats[gid];
        var el = document.querySelector('[data-live-id="' + gid + '"]');
        if (el && st && st.rooms > 0) {
          el.classList.add('on');
          el.innerHTML = '<i></i>' + st.players + ' в игре (' + st.rooms + ')';
        }
      });
    })
    .catch(function () {});
})();
`;

const GAME_FILTER_TAGS: Record<string, string> = {
  framed: 'viral quiz fun',
  karaoke: 'viral quiz fun voice',
  dub: 'viral fun voice creative',
  meme: 'viral fun creative',
  imposter: 'viral social voice',
  tierlist: 'viral fun voice',
  poker: 'cards duel',
  monopoly: 'cards social',
  codenames: 'social team',
  bunker: 'social voice viral',
  mafia: 'social voice',
  spy: 'social voice',
  avalon: 'social voice',
  whoami: 'social voice',
  alias: 'social team',
  draw: 'fun creative',
  gartic: 'viral fun creative',
  bluff: 'fun voice',
  wavelength: 'fun voice viral',
  bomb: 'fun words',
  wordle: 'fun words quiz',
  uno: 'cards duel',
  durak: 'cards duel',
  battleship: 'cards duel',
  quiz: 'quiz',
  sigame: 'quiz viral',
  music: 'quiz fun viral',
  krillion: 'quiz fun viral',
  craft: 'fun sandbox',
};

const CARD_MATERIAL_CLASS: Record<string, string> = {
  krillion: 'card-krillion',
  bunker: 'card-crt',
  draw: 'card-light-paper',
  gartic: 'card-light-paper card-gartic',
  wordle: 'card-news',
  monopoly: 'card-monopoly',
  spy: 'card-dossier',
  codenames: 'card-dossier card-codenames',
  whoami: 'card-cork',
  alias: 'card-cork card-alias',
  wavelength: 'card-retro70',
  dub: 'card-cinema',
  framed: 'card-framed',
  meme: 'card-pop',
  bluff: 'card-pop card-pop-pink',
  quiz: 'card-pop card-pop-gold',
  bomb: 'card-pop card-bomb',
  poker: 'card-felt',
  durak: 'card-felt card-durak',
  uno: 'card-felt card-uno',
  battleship: 'card-radar',
  mafia: 'card-velvet',
  sigame: 'card-studio',
  music: 'card-vinyl',
  karaoke: 'card-karaoke',
  tierlist: 'card-studio card-tierlist',
  imposter: 'card-studio card-imposter',
  avalon: 'card-stone',
  craft: 'card-voxel',
};

/** Индивидуальные SVG/CSS обложки-постеры для каждой из 29 игр. */
const GAME_POSTER_ART: Record<string, string> = {
  krillion: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="kr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#bae6fd"/></linearGradient>
        <linearGradient id="kr-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0284c7"/><stop offset="0.45" stop-color="#0c4a6e"/><stop offset="1" stop-color="#070a1c"/></linearGradient>
      </defs>
      <rect width="320" height="50" fill="url(#kr-sky)"/>
      <rect x="26" y="10" width="16" height="16" fill="#fde047"/>
      <rect x="22" y="14" width="24" height="8" fill="#fef08a" opacity="0.65"/>
      <rect x="76" y="14" width="28" height="8" fill="#ffffff" opacity="0.9"/>
      <rect x="82" y="10" width="16" height="6" fill="#ffffff" opacity="0.9"/>
      <rect x="196" y="18" width="22" height="7" fill="#ffffff" opacity="0.75"/>
      <rect x="0" y="46" width="320" height="76" fill="url(#kr-sea)"/>
      <path d="M0 48 h20 v-4 h20 v4 h20 v-4 h20 v4 h20 v-4 h20 v4 h20 v-4 h20 v4 h20 v-4 h20 v4 h20 v-4 h20 v4 h20 v-4 h20 v4 h20 v-4 h20 v4 v6 H0 Z" fill="#38d9f0"/>
      <path d="M0 54 h24 v-3 h24 v3 h24 v-3 h24 v3 h24 v-3 h24 v3 h24 v-3 h24 v3 h24 v-3 h24 v3 h24 v-3 h24 v3 h24 v-3 h24 v3 v6 H0 Z" fill="#0ea5e9" opacity="0.7"/>
      <rect x="122" y="34" width="34" height="10" fill="#92400e"/>
      <rect x="126" y="44" width="26" height="4" fill="#78350f"/>
      <rect x="137" y="18" width="3" height="16" fill="#fef3c7"/>
      <polygon points="140,18 156,31 140,31" fill="#ffffff"/>
      <line x1="154" y1="42" x2="154" y2="108" stroke="#bae6fd" stroke-width="1.5" stroke-dasharray="3 3"/>
      <circle cx="154" cy="108" r="3" fill="#f472b6"/>
      <g fill="#f472b6">
        <rect x="182" y="92" width="12" height="5"/>
        <rect x="194" y="90" width="6" height="4"/>
        <rect x="178" y="95" width="4" height="4"/>
        <rect x="198" y="92" width="2" height="2" fill="#070a1c"/>
      </g>
      <g fill="#38d9f0" opacity="0.55" font-family="JetBrains Mono, monospace" font-size="8" font-weight="800">
        <text x="12" y="72">1 000М</text>
        <text x="12" y="92">4 000М</text>
      </g>
      <rect x="12" y="98" width="70" height="17" rx="4" fill="#070a1c" stroke="#38d9f0" stroke-width="1.4"/>
      <text x="47" y="110" text-anchor="middle" fill="#38d9f0" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">7 000М</text>
    </svg>`,

  bunker: `
    <div class="p-hazard"></div>
    <div class="p-crt-tag">☢ VAULT-13</div>
    <div class="p-crt-stat">CRT-OS v4.2 · RAD 4.8 Sv</div>
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="bnk-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#eab308" stroke-opacity="0.14" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="320" height="122" fill="#060903"/>
      <rect width="320" height="122" fill="url(#bnk-grid)"/>
      <path d="M0 72 L46 72 L58 58 L70 86 L82 40 L94 94 L106 66 L124 72 L174 72 L188 52 L202 90 L214 48 L226 84 L238 72 L320 72"
            fill="none" stroke="#facc15" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M0 72 L46 72 L58 58 L70 86 L82 40 L94 94 L106 66 L124 72 L174 72 L188 52 L202 90 L214 48 L226 84 L238 72 L320 72"
            fill="none" stroke="#fde047" stroke-width="7" stroke-opacity="0.2" stroke-linejoin="round"/>
      <circle cx="268" cy="74" r="20" fill="none" stroke="#84cc16" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.65"/>
      <circle cx="268" cy="74" r="5" fill="#facc15"/>
    </svg>`,

  draw: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="#334155">
        <circle cx="28" cy="11" r="4.5"/><circle cx="58" cy="11" r="4.5"/><circle cx="88" cy="11" r="4.5"/>
        <circle cx="118" cy="11" r="4.5"/><circle cx="148" cy="11" r="4.5"/><circle cx="178" cy="11" r="4.5"/>
      </g>
      <path d="M24 88 C 48 34, 86 104, 118 56 C 146 14, 174 106, 214 60" fill="none" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/>
      <path d="M36 96 C 72 60, 108 110, 146 68 C 176 36, 206 94, 248 54" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" opacity="0.88"/>
      <path d="M58 46 l5 11 l12 2 l-9 8 l2 12 l-10 -6 l-10 6 l2 -12 l-9 -8 l12 -2 z" fill="#facc15" stroke="#1e293b" stroke-width="2" stroke-linejoin="round"/>
      <g transform="translate(212 36) rotate(24)">
        <rect x="0" y="0" width="54" height="14" rx="2" fill="#facc15" stroke="#1e293b" stroke-width="2.2"/>
        <rect x="54" y="0" width="12" height="14" rx="2" fill="#fb7185" stroke="#1e293b" stroke-width="2.2"/>
        <polygon points="0,0 -15,7 0,14" fill="#fde68a" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="-9,4.2 -15,7 -9,9.8" fill="#1e293b"/>
      </g>
    </svg>`,

  gartic: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect x="14" y="24" width="118" height="44" rx="10" fill="#fef08a" stroke="#1e293b" stroke-width="2.4"/>
      <polygon points="44,68 56,68 42,82" fill="#fef08a" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/>
      <text x="73" y="44" text-anchor="middle" fill="#1e293b" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="800">«КОТ В</text>
      <text x="73" y="58" text-anchor="middle" fill="#1e293b" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="800">КОСМОСЕ»</text>
      <path d="M138 48 Q 160 30 176 52" fill="none" stroke="#7c3aed" stroke-width="3.5" stroke-linecap="round"/>
      <polygon points="178,55 168,53 175,44" fill="#7c3aed"/>
      <g transform="translate(172 30) rotate(3)">
        <rect x="0" y="0" width="76" height="80" rx="6" fill="#ffffff" stroke="#1e293b" stroke-width="2.4"/>
        <rect x="7" y="7" width="62" height="56" rx="4" fill="#e0f2fe" stroke="#1e293b" stroke-width="1.6"/>
        <circle cx="38" cy="37" r="19" fill="none" stroke="#0284c7" stroke-width="2.2"/>
        <polygon points="27,31 32,22 36,30" fill="#f97316" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="49,31 44,22 40,30" fill="#f97316" stroke="#1e293b" stroke-width="1.4"/>
        <circle cx="38" cy="39" r="11" fill="#fb923c" stroke="#1e293b" stroke-width="1.6"/>
        <circle cx="34" cy="37" r="1.8" fill="#1e293b"/>
        <circle cx="42" cy="37" r="1.8" fill="#1e293b"/>
        <path d="M35 43 Q38 46 41 43" fill="none" stroke="#1e293b" stroke-width="1.5"/>
        <text x="38" y="75" text-anchor="middle" fill="#6d28d9" font-family="JetBrains Mono, monospace" font-size="9" font-weight="800">АЛЬБОМ #3</text>
      </g>
    </svg>`,

  wordle: `
    <div class="p-news-head">
      <div class="p-news-mast">THE DAILY WORDLE</div>
      <div class="p-news-sub">EDITION 5×6 · SPEED DUEL</div>
    </div>
    <div class="p-wordle-row">
      <span class="p-wt g">С</span>
      <span class="p-wt y">Л</span>
      <span class="p-wt x">О</span>
      <span class="p-wt g">В</span>
      <span class="p-wt g">О</span>
    </div>
    <div class="p-wordle-ghost"><span></span><span></span><span></span><span></span><span></span></div>`,

  monopoly: `
    <div class="p-mono-bar">МОНОПОЛИЯ</div>
    <div class="p-mono-streets">
      <div class="p-street">
        <div class="p-street-cap" style="background:#ef4444"><span class="p-house"></span><span class="p-house"></span></div>
        <div class="p-street-lbl">АРБАТ</div>
      </div>
      <div class="p-street">
        <div class="p-street-cap" style="background:#facc15"><span class="p-house"></span><span class="p-house"></span><span class="p-house"></span></div>
        <div class="p-street-lbl">ТВЕРСКАЯ</div>
      </div>
      <div class="p-street">
        <div class="p-street-cap" style="background:#16a34a"><span class="p-hotel"></span></div>
        <div class="p-street-lbl">НЕВСКИЙ</div>
      </div>
      <div class="p-street">
        <div class="p-street-cap" style="background:#1d4ed8"><span class="p-hotel"></span></div>
        <div class="p-street-lbl">СИТИ 400</div>
      </div>
    </div>`,

  spy: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#efe1c2"/>
      <rect x="0" y="0" width="44" height="122" fill="#d9c39a"/>
      <line x1="44" y1="0" x2="44" y2="122" stroke="#7c5b37" stroke-width="2" stroke-dasharray="5 4"/>
      <circle cx="44" cy="24" r="5" fill="#f5ebd5" stroke="#7c5b37" stroke-width="1.5"/>
      <circle cx="44" cy="98" r="5" fill="#f5ebd5" stroke="#7c5b37" stroke-width="1.5"/>
      <text x="22" y="66" text-anchor="middle" transform="rotate(-90 22 66)" fill="#5c3d1e" font-family="JetBrains Mono, monospace" font-size="9" font-weight="800" letter-spacing="1.5">PASSPORT</text>
      <circle cx="118" cy="62" r="28" fill="none" stroke="#6b4e2e" stroke-width="3.5"/>
      <circle cx="118" cy="62" r="22" fill="#fffdf7" fill-opacity="0.55"/>
      <line x1="138" y1="82" x2="158" y2="102" stroke="#47321b" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M108 66 Q118 52 128 66" fill="#23170b"/>
      <circle cx="118" cy="52" r="6" fill="#23170b"/>
      <text x="172" y="96" fill="#6b4e2e" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="800">LOC: #42 / 50+</text>
    </svg>
    <div class="p-stamp" style="left:156px;top:36px">TOP SECRET</div>`,

  codenames: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#efe2c4"/>
      <path d="M14 20 h78 l12 12 h202 v78 H14 Z" fill="#e6d3ac" stroke="#7c5b37" stroke-width="1.6"/>
      <text x="24" y="30" fill="#5c3d1e" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="800">FILE #5x5</text>
      <g transform="translate(26 42)">
        <rect x="0" y="0" width="32" height="24" rx="4" fill="#dc2626" stroke="#450a0a" stroke-width="1.5"/>
        <rect x="38" y="0" width="32" height="24" rx="4" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
        <rect x="76" y="0" width="32" height="24" rx="4" fill="#d6c29a" stroke="#7c5b37" stroke-width="1.5"/>
        <rect x="114" y="0" width="32" height="24" rx="4" fill="#dc2626" stroke="#450a0a" stroke-width="1.5"/>
        <rect x="152" y="0" width="32" height="24" rx="4" fill="#111827" stroke="#000" stroke-width="1.5"/>
        <text x="168" y="16" text-anchor="middle" fill="#f8fafc" font-size="12">☠</text>
        <rect x="0" y="30" width="32" height="24" rx="4" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
        <rect x="38" y="30" width="32" height="24" rx="4" fill="#d6c29a" stroke="#7c5b37" stroke-width="1.5"/>
        <rect x="76" y="30" width="32" height="24" rx="4" fill="#dc2626" stroke="#450a0a" stroke-width="1.5"/>
        <rect x="114" y="30" width="32" height="24" rx="4" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
        <rect x="152" y="30" width="32" height="24" rx="4" fill="#d6c29a" stroke="#7c5b37" stroke-width="1.5"/>
      </g>
    </svg>
    <div class="p-stamp" style="left:162px;top:64px">TOP SECRET</div>`,

  whoami: `
    <div class="p-postit">
      <span class="p-pin"></span>
      <div class="p-postit-h">КТО Я?!</div>
      <div class="p-postit-s">??? · ДА / НЕТ</div>
    </div>
    <div class="p-postit-alt">СТИКЕР НА ЛОБ</div>`,

  alias: `
    <div class="p-postit" style="width:154px;padding:12px 12px 10px;background:linear-gradient(160deg,#fef08a,#fde047)">
      <span class="p-pin"></span>
      <div class="p-postit-h" style="font-size:12px">1. КОСМОС</div>
      <div class="p-postit-s" style="color:#0f766e">2. БАНАН · 3. ДРАКОН</div>
    </div>
    <div class="p-postit-alt" style="background:#ccfbf1;border-color:#0f766e;color:#115e59">⏳ 60 СЕК</div>`,

  wavelength: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#4e2e18"/>
      <rect x="10" y="10" width="300" height="102" rx="10" fill="#fbf3e1" stroke="#854d0e" stroke-width="2"/>
      <path d="M 68 104 A 92 92 0 0 1 252 104 Z" fill="#efe2c8" stroke="#78350f" stroke-width="2"/>
      <path d="M 122 22 A 92 92 0 0 1 198 22 L 160 104 Z" fill="#0d9488"/>
      <path d="M 136 16 A 92 92 0 0 1 184 16 L 160 104 Z" fill="#eab308"/>
      <path d="M 148 13 A 92 92 0 0 1 172 13 L 160 104 Z" fill="#ea580c"/>
      <path d="M 155 12 A 92 92 0 0 1 165 12 L 160 104 Z" fill="#dc2626"/>
      <g class="p-radio-needle">
        <line x1="160" y1="104" x2="136" y2="24" stroke="#b91c1c" stroke-width="3.5" stroke-linecap="round"/>
      </g>
      <circle cx="160" cy="104" r="9" fill="#2b180b" stroke="#f59e0b" stroke-width="2.5"/>
      <text x="24" y="30" fill="#4e2e18" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">FM 70s</text>
      <text x="24" y="102" fill="#78350f" font-family="JetBrains Mono, monospace" font-size="9" font-weight="800">КРИНЖ</text>
      <text x="296" y="102" text-anchor="end" fill="#78350f" font-family="JetBrains Mono, monospace" font-size="9" font-weight="800">БАЗА</text>
    </svg>`,

  dub: `
    <div class="p-sprockets-t"></div>
    <div class="p-sprockets-b"></div>
    <div class="p-onair"><i></i>ON AIR</div>
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="dub-glow" cx="62%" cy="50%" r="55%"><stop offset="0" stop-color="#ef4444" stop-opacity="0.34"/><stop offset="1" stop-color="#0d0609" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="320" height="122" fill="#12070b"/>
      <rect width="320" height="122" fill="url(#dub-glow)"/>
      <g fill="#ef4444">
        <rect x="24" y="64" width="6" height="22" rx="3" opacity="0.6"/>
        <rect x="36" y="54" width="6" height="42" rx="3" opacity="0.85"/>
        <rect x="48" y="60" width="6" height="30" rx="3"/>
        <rect x="60" y="48" width="6" height="50" rx="3" fill="#f97316"/>
        <rect x="72" y="58" width="6" height="34" rx="3"/>
        <rect x="84" y="44" width="6" height="56" rx="3" fill="#facc15"/>
        <rect x="96" y="56" width="6" height="36" rx="3"/>
        <rect x="108" y="64" width="6" height="22" rx="3" opacity="0.7"/>
        <rect x="120" y="52" width="6" height="44" rx="3" fill="#f97316"/>
        <rect x="132" y="62" width="6" height="26" rx="3" opacity="0.75"/>
      </g>
      <g transform="translate(178 30)">
        <rect x="12" y="4" width="22" height="36" rx="11" fill="#1f1217" stroke="#fca5a5" stroke-width="2.2"/>
        <line x1="16" y1="15" x2="30" y2="15" stroke="#fca5a5" stroke-width="1.5"/>
        <line x1="16" y1="22" x2="30" y2="22" stroke="#fca5a5" stroke-width="1.5"/>
        <line x1="16" y1="29" x2="30" y2="29" stroke="#fca5a5" stroke-width="1.5"/>
        <path d="M6 28 a17 17 0 0 0 34 0" fill="none" stroke="#ef4444" stroke-width="2.4"/>
        <line x1="23" y1="45" x2="23" y2="60" stroke="#ef4444" stroke-width="2.4"/>
        <line x1="12" y1="60" x2="34" y2="60" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>
      </g>
    </svg>`,

  framed: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="frm-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#13101a"/>
          <stop offset="0.55" stop-color="#09080c"/>
          <stop offset="1" stop-color="#060508"/>
        </linearGradient>
        <linearGradient id="frm-beam" x1="0.4" y1="0" x2="0.6" y2="1">
          <stop offset="0" stop-color="#fbbf24" stop-opacity="0.22"/>
          <stop offset="0.55" stop-color="#f59e0b" stop-opacity="0.06"/>
          <stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="frm-scene" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1a121b"/>
          <stop offset="0.48" stop-color="#45191a"/>
          <stop offset="0.78" stop-color="#b45309"/>
          <stop offset="1" stop-color="#140c10"/>
        </linearGradient>
        <radialGradient id="frm-lens" cx="42%" cy="38%" r="58%">
          <stop offset="0" stop-color="#fbbf24" stop-opacity="0.42"/>
          <stop offset="0.52" stop-color="#b45309" stop-opacity="0.16"/>
          <stop offset="1" stop-color="#08070a" stop-opacity="0.92"/>
        </radialGradient>
        <clipPath id="frm-iris-clip">
          <circle cx="218" cy="65" r="22"/>
        </clipPath>
      </defs>
      <rect width="320" height="122" fill="url(#frm-bg)"/>
      <polygon points="88,13 134,13 212,109 22,109" fill="url(#frm-beam)"/>
      <!-- Top & bottom 35mm filmstrip sprocket rails -->
      <rect x="0" y="0" width="320" height="13" fill="#060508"/>
      <rect x="0" y="109" width="320" height="13" fill="#060508"/>
      <line x1="0" y1="13" x2="320" y2="13" stroke="#f59e0b" stroke-opacity="0.34" stroke-width="1"/>
      <line x1="0" y1="109" x2="320" y2="109" stroke="#f59e0b" stroke-opacity="0.34" stroke-width="1"/>
      <g fill="#1c1824" stroke="#f59e0b" stroke-opacity="0.32" stroke-width="0.9">
        <rect x="10" y="3" width="11" height="7" rx="1.6"/><rect x="34" y="3" width="11" height="7" rx="1.6"/>
        <rect x="58" y="3" width="11" height="7" rx="1.6"/><rect x="82" y="3" width="11" height="7" rx="1.6"/>
        <rect x="106" y="3" width="11" height="7" rx="1.6"/><rect x="130" y="3" width="11" height="7" rx="1.6"/>
        <rect x="154" y="3" width="11" height="7" rx="1.6"/><rect x="178" y="3" width="11" height="7" rx="1.6"/>
        <rect x="202" y="3" width="11" height="7" rx="1.6"/><rect x="226" y="3" width="11" height="7" rx="1.6"/>
        <rect x="250" y="3" width="11" height="7" rx="1.6"/><rect x="274" y="3" width="11" height="7" rx="1.6"/>
        <rect x="298" y="3" width="11" height="7" rx="1.6"/>
        <rect x="10" y="112" width="11" height="7" rx="1.6"/><rect x="34" y="112" width="11" height="7" rx="1.6"/>
        <rect x="58" y="112" width="11" height="7" rx="1.6"/><rect x="82" y="112" width="11" height="7" rx="1.6"/>
        <rect x="106" y="112" width="11" height="7" rx="1.6"/><rect x="130" y="112" width="11" height="7" rx="1.6"/>
        <rect x="154" y="112" width="11" height="7" rx="1.6"/><rect x="178" y="112" width="11" height="7" rx="1.6"/>
        <rect x="202" y="112" width="11" height="7" rx="1.6"/><rect x="226" y="112" width="11" height="7" rx="1.6"/>
        <rect x="250" y="112" width="11" height="7" rx="1.6"/><rect x="274" y="112" width="11" height="7" rx="1.6"/>
        <rect x="298" y="112" width="11" height="7" rx="1.6"/>
      </g>
      <!-- Golden 2.39:1 widescreen cinema frame -->
      <rect x="18" y="22" width="152" height="78" rx="4" fill="url(#frm-scene)" stroke="#f59e0b" stroke-width="1.8"/>
      <!-- Cinematic widescreen letterbox & horizon silhouette -->
      <rect x="19" y="23" width="150" height="10" fill="#08070a" fill-opacity="0.88"/>
      <rect x="19" y="89" width="150" height="10" fill="#08070a" fill-opacity="0.88"/>
      <circle cx="114" cy="59" r="14" fill="#fbbf24" fill-opacity="0.82"/>
      <circle cx="114" cy="59" r="22" fill="#f59e0b" fill-opacity="0.22"/>
      <path d="M19 89 V74 L42 63 L64 73 L92 56 L116 69 L142 59 L169 72 V89 Z" fill="#0b080e"/>
      <path d="M19 89 V80 H36 V69 H47 V80 H59 V72 H68 V80 H130 V70 H141 V80 H169 V89 Z" fill="#070509" fill-opacity="0.92"/>
      <!-- Optical crop L-brackets & center frame mark -->
      <g stroke="#fbbf24" stroke-width="1.5" fill="none">
        <path d="M24 38 V35 H29 M164 38 V35 H159 M24 84 V87 H29 M164 84 V87 H159"/>
      </g>
      <path d="M90 61 H98 M94 57 V65" stroke="#faf6ee" stroke-opacity="0.45" stroke-width="1"/>
      <circle cx="26" cy="28" r="2.2" fill="#dc2626"/>
      <text x="33" y="30.5" fill="#faf6ee" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="800" letter-spacing="0.8">FRAME 01/06</text>
      <text x="163" y="30.5" text-anchor="end" fill="#fbbf24" font-family="JetBrains Mono, monospace" font-size="6.5" font-weight="800">2.39:1</text>
      <text x="24" y="96.5" fill="#9e98a6" font-family="JetBrains Mono, monospace" font-size="6.4" font-weight="700" letter-spacing="0.9">KODAK 5219 · 35MM</text>
      <!-- Mechanical 6-blade camera shutter aperture iris -->
      <g class="p-framed-aperture">
        <circle cx="218" cy="65" r="30" fill="#0d0b12" stroke="#f59e0b" stroke-opacity="0.58" stroke-width="1.6"/>
        <circle cx="218" cy="65" r="26.5" fill="none" stroke="#faf6ee" stroke-opacity="0.22" stroke-width="1.2" stroke-dasharray="3 4"/>
        <circle cx="218" cy="65" r="22" fill="url(#frm-lens)" stroke="#fbbf24" stroke-width="1.4"/>
        <g clip-path="url(#frm-iris-clip)" stroke="#f59e0b" stroke-opacity="0.72" stroke-width="1.2">
          <line x1="211" y1="53" x2="244" y2="53"/>
          <line x1="225" y1="53" x2="242" y2="82"/>
          <line x1="232" y1="65" x2="216" y2="93"/>
          <line x1="225" y1="77" x2="192" y2="77"/>
          <line x1="211" y1="77" x2="194" y2="48"/>
          <line x1="204" y1="65" x2="220" y2="37"/>
        </g>
        <polygon points="211,53 225,53 232,65 225,77 211,77 204,65" fill="#08070a" fill-opacity="0.78" stroke="#fbbf24" stroke-width="1.1"/>
        <circle cx="215" cy="62" r="2.2" fill="#faf6ee" fill-opacity="0.78"/>
        <circle cx="222" cy="69" r="1.1" fill="#fbbf24" fill-opacity="0.65"/>
        <circle cx="218" cy="35" r="2.2" fill="#dc2626"/>
      </g>
      <text x="260" y="96" fill="#fbbf24" fill-opacity="0.72" font-family="JetBrains Mono, monospace" font-size="7.5" font-weight="800" letter-spacing="1.1">IMAX</text>
    </svg>`,

  meme: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id="mem-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.5" fill="#a3e635" fill-opacity="0.24"/>
        </pattern>
      </defs>
      <rect width="320" height="122" fill="#12121a"/>
      <rect width="320" height="122" fill="url(#mem-dots)"/>
      <g transform="translate(16 14) rotate(-2)">
        <rect x="0" y="0" width="168" height="92" rx="6" fill="#27272a" stroke="#a3e635" stroke-width="2.5"/>
        <text x="84" y="21" text-anchor="middle" fill="#ffffff" stroke="#09090b" stroke-width="3" paint-order="stroke" font-family="Bungee, Unbounded, sans-serif" font-size="13">TOP TEXT</text>
        <circle cx="84" cy="50" r="17" fill="#facc15" stroke="#09090b" stroke-width="2.2"/>
        <rect x="70" y="42" width="12" height="7" rx="1.5" fill="#09090b"/>
        <rect x="86" y="42" width="12" height="7" rx="1.5" fill="#09090b"/>
        <line x1="82" y1="45" x2="86" y2="45" stroke="#09090b" stroke-width="2"/>
        <path d="M76 55 Q84 62 92 55" fill="none" stroke="#09090b" stroke-width="2.2" stroke-linecap="round"/>
        <text x="84" y="84" text-anchor="middle" fill="#ffffff" stroke="#09090b" stroke-width="3" paint-order="stroke" font-family="Bungee, Unbounded, sans-serif" font-size="12">BOTTOM TEXT</text>
      </g>
      <g transform="translate(204 54) rotate(8)">
        <polygon points="34,0 44,14 62,12 52,26 64,40 44,38 34,52 24,38 4,40 16,26 6,12 24,14" fill="#f43f5e" stroke="#09090b" stroke-width="2.4"/>
        <text x="34" y="30" text-anchor="middle" fill="#ffffff" font-family="Bungee, sans-serif" font-size="11">LOL!</text>
      </g>
    </svg>`,

  bluff: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#2c0947"/>
      <g fill="#ec4899" opacity="0.28">
        <polygon points="160,61 0,0 56,0"/><polygon points="160,61 116,0 184,0"/>
        <polygon points="160,61 244,0 320,0"/><polygon points="160,61 320,54 320,118"/>
        <polygon points="160,61 230,122 140,122"/><polygon points="160,61 70,122 0,122"/>
      </g>
      <g transform="translate(18 22) rotate(-3)">
        <rect x="0" y="0" width="184" height="66" rx="12" fill="#facc15" stroke="#09090b" stroke-width="3"/>
        <polygon points="44,66 64,66 42,84" fill="#facc15" stroke="#09090b" stroke-width="2.6" stroke-linejoin="round"/>
        <text x="92" y="29" text-anchor="middle" fill="#09090b" font-family="Unbounded, sans-serif" font-size="12" font-weight="800">ФАКТ ИЛИ</text>
        <text x="92" y="51" text-anchor="middle" fill="#be185d" font-family="Unbounded, sans-serif" font-size="15" font-weight="800">БЛЕФ?!</text>
      </g>
    </svg>`,

  quiz: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#151240"/>
      <polygon points="212,8 182,66 206,66 188,116 244,50 218,50" fill="#facc15" stroke="#09090b" stroke-width="2.6" stroke-linejoin="round"/>
      <g transform="translate(16 18)">
        <rect x="0" y="0" width="76" height="38" rx="7" fill="#ef4444" stroke="#09090b" stroke-width="2.4"/>
        <polygon points="38,9 49,29 27,29" fill="#ffffff"/>
        <rect x="84" y="0" width="76" height="38" rx="7" fill="#3b82f6" stroke="#09090b" stroke-width="2.4"/>
        <polygon points="122,9 133,19 122,29 111,19" fill="#ffffff"/>
        <rect x="0" y="46" width="76" height="38" rx="7" fill="#eab308" stroke="#09090b" stroke-width="2.4"/>
        <circle cx="38" cy="65" r="10" fill="#ffffff"/>
        <rect x="84" y="46" width="76" height="38" rx="7" fill="#22c55e" stroke="#09090b" stroke-width="2.4"/>
        <rect x="113" y="56" width="18" height="18" rx="2" fill="#ffffff"/>
      </g>
    </svg>`,

  bomb: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#230708"/>
      <g fill="#ea580c" opacity="0.24">
        <polygon points="118,66 0,0 44,0"/><polygon points="118,66 110,0 166,0"/>
        <polygon points="118,66 240,0 320,26"/><polygon points="118,66 320,96 260,122"/>
      </g>
      <circle cx="104" cy="74" r="34" fill="#18181b" stroke="#09090b" stroke-width="3"/>
      <circle cx="104" cy="74" r="30" fill="none" stroke="#3f3f46" stroke-width="1.5"/>
      <path d="M88 58 A 18 18 0 0 1 106 50" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.55"/>
      <rect x="95" y="34" width="18" height="10" rx="2" fill="#27272a" stroke="#09090b" stroke-width="2.2"/>
      <path d="M104 34 C 108 18, 134 14, 148 26" fill="none" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
      <polygon points="154,10 160,21 173,20 163,29 169,41 156,35 147,44 148,31 136,26 149,22" fill="#facc15" stroke="#ef4444" stroke-width="2"/>
      <rect x="184" y="58" width="66" height="32" rx="8" fill="#ef4444" stroke="#09090b" stroke-width="2.5"/>
      <text x="217" y="80" text-anchor="middle" fill="#ffffff" font-family="Bungee, monospace" font-size="16">08s</text>
    </svg>`,

  poker: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <ellipse cx="160" cy="116" rx="145" ry="68" fill="none" stroke="#facc15" stroke-opacity="0.34" stroke-width="2"/>
      <g transform="translate(152 60)">
        <ellipse cx="22" cy="36" rx="22" ry="9" fill="#991b1b" stroke="#fde047" stroke-width="1.8"/>
        <ellipse cx="22" cy="29" rx="22" ry="9" fill="#dc2626" stroke="#fde047" stroke-width="1.8"/>
        <ellipse cx="22" cy="22" rx="22" ry="9" fill="#ef4444" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="6 4"/>
        <text x="22" y="25" text-anchor="middle" fill="#fef9c3" font-family="JetBrains Mono, monospace" font-size="8" font-weight="800">ALL-IN</text>
      </g>
    </svg>
    <div class="p-card-fan">
      <div class="p-pc blk p-pc-1"><span>A♠</span><span class="p-pc-big">♠</span></div>
      <div class="p-pc red p-pc-2"><span>K♥</span><span class="p-pc-big">♥</span></div>
    </div>`,

  durak: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect x="176" y="42" width="52" height="34" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="214" y="64" text-anchor="middle" fill="#dc2626" font-family="JetBrains Mono, monospace" font-size="13" font-weight="800">6♦</text>
      <rect x="150" y="28" width="44" height="62" rx="6" fill="#1e3a8a" stroke="#ffffff" stroke-width="2"/>
      <rect x="155" y="33" width="34" height="52" rx="3" fill="none" stroke="#93c5fd" stroke-width="1.2" stroke-dasharray="3 2"/>
    </svg>
    <div class="p-card-fan">
      <div class="p-pc blk p-pc-1"><span>Т♣</span><span class="p-pc-big">♣</span></div>
      <div class="p-pc red p-pc-2"><span>К♦</span><span class="p-pc-big">♦</span></div>
    </div>`,

  uno: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="242" cy="78" r="26" fill="none" stroke="#facc15" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="5 4"/>
      <g transform="translate(226 62)">
        <rect x="0" y="0" width="14" height="14" rx="2" fill="#ef4444"/>
        <rect x="16" y="0" width="14" height="14" rx="2" fill="#3b82f6"/>
        <rect x="0" y="16" width="14" height="14" rx="2" fill="#facc15"/>
        <rect x="16" y="16" width="14" height="14" rx="2" fill="#22c55e"/>
      </g>
    </svg>
    <div class="p-card-fan" style="left:22px;bottom:14px">
      <div class="p-uno p-uno-r"><div class="p-uno-oval"></div><span>7</span></div>
      <div class="p-uno p-uno-b"><div class="p-uno-oval"></div><span>⇄</span></div>
      <div class="p-uno p-uno-w"><div class="p-uno-oval" style="border-color:#facc15"></div><span style="color:#fde047">+4</span></div>
    </div>`,

  battleship: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bat-swp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399" stop-opacity="0.58"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="320" height="122" fill="#010e0b"/>
      <g stroke="#10b981" stroke-opacity="0.34" fill="none">
        <circle cx="110" cy="61" r="18"/><circle cx="110" cy="61" r="36"/><circle cx="110" cy="61" r="54"/>
        <line x1="48" y1="61" x2="172" y2="61"/><line x1="110" y1="4" x2="110" y2="118"/>
      </g>
      <path class="p-radar-sweep" d="M 110 61 L 110 7 A 54 54 0 0 1 157 34 Z" fill="url(#bat-swp)"/>
      <circle cx="134" cy="36" r="3.5" fill="#34d399"/>
      <circle cx="88" cy="76" r="3.5" fill="#34d399"/>
      <circle cx="138" cy="78" r="5" fill="none" stroke="#f43f5e" stroke-width="2"/>
      <circle cx="138" cy="78" r="2" fill="#f43f5e"/>
      <text x="192" y="88" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">SONAR 10×10</text>
      <text x="192" y="102" fill="#6ee7b7" font-family="JetBrains Mono, monospace" font-size="8.5" opacity="0.8">LOCKED: E-7</text>
    </svg>`,

  mafia: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="maf-moon" cx="50%" cy="38%" r="54%"><stop offset="0" stop-color="#facc15" stop-opacity="0.35"/><stop offset="1" stop-color="#19040b" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="320" height="122" fill="#1b040c"/>
      <rect width="320" height="122" fill="url(#maf-moon)"/>
      <path d="M12 24 V12 H24 M308 24 V12 H296 M12 98 V110 H24 M308 98 V110 H296" fill="none" stroke="#eab308" stroke-width="1.6" opacity="0.65"/>
      <circle cx="118" cy="44" r="24" fill="#fde68a"/>
      <circle cx="128" cy="39" r="21" fill="#1b040c"/>
      <path d="M0 122 V82 H24 V66 H48 V90 H66 V52 H96 V86 H118 V70 H148 V92 H174 V46 H204 V82 H228 V64 H258 V88 H282 V72 H320 V122 Z" fill="#090205"/>
      <g fill="#facc15" opacity="0.85">
        <rect x="74" y="62" width="4" height="5"/><rect x="84" y="62" width="4" height="5"/><rect x="74" y="72" width="4" height="5"/>
        <rect x="182" y="56" width="4" height="5"/><rect x="192" y="66" width="4" height="5"/><rect x="182" y="76" width="4" height="5"/>
        <rect x="236" y="74" width="4" height="5"/><rect x="246" y="74" width="4" height="5"/>
      </g>
    </svg>`,

  sigame: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="si-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047" stop-opacity="0.34"/><stop offset="1" stop-color="#fde047" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="320" height="122" fill="#06143d"/>
      <polygon points="36,0 132,122 0,122" fill="url(#si-beam)"/>
      <polygon points="284,0 320,122 188,122" fill="url(#si-beam)"/>
    </svg>
    <div class="p-si-grid">
      <div class="p-si-cell">100</div><div class="p-si-cell">200</div><div class="p-si-cell">300</div>
      <div class="p-si-cell">200</div><div class="p-si-cell hot">500</div><div class="p-si-cell">400</div>
      <div class="p-si-cell">300</div><div class="p-si-cell">400</div><div class="p-si-cell">500</div>
    </div>`,

  music: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="mus-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d0538"/><stop offset="0.62" stop-color="#4c0848"/><stop offset="1" stop-color="#0d031c"/></linearGradient>
      </defs>
      <rect width="320" height="122" fill="url(#mus-bg)"/>
      <g stroke="#38bdf8" stroke-opacity="0.45" stroke-width="1">
        <line x1="0" y1="78" x2="320" y2="78"/><line x1="0" y1="90" x2="320" y2="90"/><line x1="0" y1="106" x2="320" y2="106"/>
        <line x1="160" y1="78" x2="20" y2="122"/><line x1="160" y1="78" x2="96" y2="122"/>
        <line x1="160" y1="78" x2="224" y2="122"/><line x1="160" y1="78" x2="300" y2="122"/>
      </g>
    </svg>
    <svg class="p-vinyl-disc" viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="48" r="46" fill="#0a0a0f" stroke="#3f3f46" stroke-width="2"/>
      <circle cx="48" cy="48" r="36" fill="none" stroke="#27272a" stroke-width="1.5"/>
      <circle cx="48" cy="48" r="26" fill="none" stroke="#27272a" stroke-width="1.5"/>
      <circle cx="48" cy="48" r="16" fill="#ec4899" stroke="#fbcfe8" stroke-width="1.5"/>
      <circle cx="48" cy="48" r="4" fill="#09090b"/>
    </svg>
    <div class="p-vinyl-sleeve">
      <b>SYNTH<br>HITS</b>
      <span>30s LIVE</span>
    </div>`,

  karaoke: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="kar-velvet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#171021"/>
          <stop offset="0.55" stop-color="#0e0a14"/>
          <stop offset="1" stop-color="#09070d"/>
        </linearGradient>
        <radialGradient id="kar-glow-brass" cx="38%" cy="48%" r="54%">
          <stop offset="0" stop-color="#f0c674" stop-opacity="0.18"/>
          <stop offset="1" stop-color="#0d0a11" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="kar-glow-ruby" cx="78%" cy="32%" r="48%">
          <stop offset="0" stop-color="#e11d48" stop-opacity="0.22"/>
          <stop offset="1" stop-color="#0d0a11" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="kar-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f9dfa1"/>
          <stop offset="0.55" stop-color="#d8a852"/>
          <stop offset="1" stop-color="#8c6324"/>
        </linearGradient>
      </defs>
      <rect width="320" height="122" fill="url(#kar-velvet)"/>
      <rect width="320" height="122" fill="url(#kar-glow-brass)"/>
      <rect width="320" height="122" fill="url(#kar-glow-ruby)"/>
      <!-- Subtle lounge pinstripe lines -->
      <line x1="0" y1="108" x2="320" y2="108" stroke="#f0c674" stroke-opacity="0.16" stroke-width="1"/>
      <!-- Spinning Vinyl Record peeking from sleeve -->
      <g class="p-kar-disc">
        <circle cx="120" cy="61" r="41" fill="#0b0810" stroke="#2c2436" stroke-width="1.6"/>
        <circle cx="120" cy="61" r="34" fill="none" stroke="#f0c674" stroke-opacity="0.16" stroke-width="1"/>
        <circle cx="120" cy="61" r="27" fill="none" stroke="#faf6ef" stroke-opacity="0.10" stroke-width="1"/>
        <circle cx="120" cy="61" r="20" fill="none" stroke="#f0c674" stroke-opacity="0.14" stroke-width="1"/>
        <path d="M120 20 A41 41 0 0 1 154 38" fill="none" stroke="#faf6ef" stroke-opacity="0.18" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="120" cy="61" r="14" fill="url(#kar-brass)" stroke="#1b1424" stroke-width="1.4"/>
        <circle cx="120" cy="61" r="3.4" fill="#0d0a11"/>
      </g>
      <!-- Shibuya Velvet Vinyl Sleeve -->
      <rect x="18" y="16" width="88" height="88" rx="6" fill="#181222" stroke="#f0c674" stroke-opacity="0.58" stroke-width="1.4"/>
      <rect x="23" y="21" width="78" height="78" rx="4" fill="none" stroke="#faf6ef" stroke-opacity="0.10" stroke-width="1"/>
      <circle cx="31" cy="30" r="2.6" fill="#e11d48"/>
      <text x="38" y="32.5" fill="#fda4af" font-family="JetBrains Mono, monospace" font-size="6.8" font-weight="800" letter-spacing="1.1">VIP KTV</text>
      <text x="29" y="57" fill="#faf6ef" font-family="Unbounded, sans-serif" font-size="10.5" font-weight="800">SHIBUYA</text>
      <text x="29" y="71" fill="#f0c674" font-family="Unbounded, sans-serif" font-size="9.5" font-weight="700">VELVET</text>
      <line x1="29" y1="80" x2="92" y2="80" stroke="#f0c674" stroke-opacity="0.28" stroke-width="1"/>
      <text x="29" y="91" fill="#a89eb0" font-family="JetBrains Mono, monospace" font-size="6.6" font-weight="700" letter-spacing="0.7">LRCLIB · LIVE</text>
      <!-- Smoked Brass Studio Condenser Mic -->
      <g transform="translate(182 22)">
        <rect x="14" y="4" width="22" height="36" rx="11" fill="#1b1622" stroke="url(#kar-brass)" stroke-width="2"/>
        <line x1="18" y1="14" x2="32" y2="14" stroke="#f0c674" stroke-opacity="0.68" stroke-width="1.4"/>
        <line x1="18" y1="21" x2="32" y2="21" stroke="#f0c674" stroke-opacity="0.68" stroke-width="1.4"/>
        <line x1="18" y1="28" x2="32" y2="28" stroke="#f0c674" stroke-opacity="0.68" stroke-width="1.4"/>
        <path d="M7 28 a18 18 0 0 0 36 0" fill="none" stroke="url(#kar-brass)" stroke-width="2.1" stroke-linecap="round"/>
        <line x1="25" y1="46" x2="25" y2="62" stroke="#f0c674" stroke-width="2.2" stroke-linecap="round"/>
        <line x1="13" y1="62" x2="37" y2="62" stroke="#f0c674" stroke-width="2.4" stroke-linecap="round"/>
      </g>
      <!-- Acoustic equalizer bars -->
      <g fill="#f0c674" fill-opacity="0.78">
        <rect x="242" y="68" width="4" height="16" rx="2"/>
        <rect x="250" y="56" width="4" height="28" rx="2" fill="#f43f5e"/>
        <rect x="258" y="46" width="4" height="38" rx="2"/>
        <rect x="266" y="60" width="4" height="24" rx="2" fill="#f43f5e"/>
        <rect x="274" y="52" width="4" height="32" rx="2"/>
        <rect x="282" y="64" width="4" height="20" rx="2" fill-opacity="0.55"/>
      </g>
      <text x="242" y="98" fill="#a89eb0" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" letter-spacing="0.9">WEBRTC VOCAL</text>
    </svg>`,
  tierlist: `
    <div class="p-tier-rack">
      <div class="p-tier-row"><span class="p-tier-k" style="background:#ef4444">S</span><span class="p-tier-track"><span class="p-tier-chip" style="width:36px;background:#fca5a5"></span><span class="p-tier-chip" style="width:24px;background:#fde047"></span></span></div>
      <div class="p-tier-row"><span class="p-tier-k" style="background:#f97316">A</span><span class="p-tier-track"><span class="p-tier-chip" style="width:28px;background:#fdba74"></span><span class="p-tier-chip" style="width:42px;background:#38bdf8"></span></span></div>
      <div class="p-tier-row"><span class="p-tier-k" style="background:#facc15">B</span><span class="p-tier-track"><span class="p-tier-chip" style="width:32px;background:#86efac"></span></span></div>
      <div class="p-tier-row"><span class="p-tier-k" style="background:#4ade80">C</span><span class="p-tier-track"><span class="p-tier-chip" style="width:22px;background:#c4b5fd"></span><span class="p-tier-chip" style="width:28px;background:#f472b6"></span></span></div>
      <div class="p-tier-row"><span class="p-tier-k" style="background:#a855f7">F</span><span class="p-tier-track"><span class="p-tier-chip" style="width:48px;background:#64748b"></span></span></div>
    </div>`,

  imposter: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="imp-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8f0" stop-opacity="0.34"/><stop offset="1" stop-color="#e2e8f0" stop-opacity="0.02"/></linearGradient>
      </defs>
      <rect width="320" height="122" fill="#070a10"/>
      <polygon points="104,0 132,0 198,122 38,122" fill="url(#imp-beam)"/>
      <rect x="102" y="0" width="32" height="7" rx="3" fill="#94a3b8"/>
      <circle cx="118" cy="54" r="16" fill="#0f172a" stroke="#64748b" stroke-width="1.6"/>
      <path d="M84 116 C 84 84, 152 84, 152 116 Z" fill="#0f172a" stroke="#64748b" stroke-width="1.6"/>
      <text x="118" y="61" text-anchor="middle" fill="#f43f5e" font-family="Bungee, sans-serif" font-size="20">?</text>
    </svg>
    <div class="p-stamp p-stamp-dark" style="left:172px;top:52px">CLASSIFIED</div>`,

  avalon: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="avl-t1" cx="15%" cy="40%" r="48%"><stop offset="0" stop-color="#fb923c" stop-opacity="0.35"/><stop offset="1" stop-color="#14100d" stop-opacity="0"/></radialGradient>
        <radialGradient id="avl-t2" cx="85%" cy="40%" r="48%"><stop offset="0" stop-color="#f59e0b" stop-opacity="0.28"/><stop offset="1" stop-color="#14100d" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="320" height="122" fill="#15110e"/>
      <rect width="320" height="122" fill="url(#avl-t1)"/>
      <rect width="320" height="122" fill="url(#avl-t2)"/>
      <path d="M126 18 L178 18 L178 60 C178 86 152 104 152 104 C152 104 126 86 126 60 Z" fill="#1e3a8a" stroke="#f59e0b" stroke-width="3"/>
      <path d="M152 24 V94 M132 54 H172" stroke="#fde68a" stroke-width="4"/>
      <circle cx="72" cy="76" r="22" fill="#991b1b" stroke="#7f1d1d" stroke-width="3"/>
      <circle cx="72" cy="76" r="15" fill="none" stroke="#fca5a5" stroke-width="1.5" stroke-dasharray="3 2"/>
      <text x="72" y="81" text-anchor="middle" fill="#fde68a" font-size="14">♛</text>
    </svg>`,

  craft: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="crf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0ea5e9"/><stop offset="1" stop-color="#0f291e"/></linearGradient>
      </defs>
      <rect width="320" height="122" fill="url(#crf-sky)"/>
      <g transform="translate(38 22)">
        <polygon points="34,0 68,18 34,36 0,18" fill="#84cc16" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="0,18 34,36 34,74 0,56" fill="#78350f" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="68,18 34,36 34,74 68,56" fill="#5c280b" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="0,18 34,36 34,46 0,28" fill="#65a30d"/>
        <polygon points="68,18 34,36 34,46 68,28" fill="#4d7c0f"/>
      </g>
      <g transform="translate(116 34)">
        <polygon points="32,0 64,17 32,34 0,17" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
        <polygon points="0,17 32,34 32,70 0,53" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
        <polygon points="64,17 32,34 32,70 64,53" fill="#475569" stroke="#0f172a" stroke-width="2"/>
        <rect x="10" y="34" width="7" height="7" fill="#22d3ee"/>
        <rect x="20" y="46" width="6" height="6" fill="#38bdf8"/>
        <rect x="42" y="38" width="8" height="7" fill="#22d3ee"/>
        <rect x="38" y="52" width="6" height="6" fill="#67e8f9"/>
      </g>
      <g transform="translate(190 48)">
        <polygon points="24,0 48,13 24,26 0,13" fill="#38bdf8" stroke="#083344" stroke-width="2"/>
        <polygon points="0,13 24,26 24,54 0,41" fill="#0284c7" stroke="#083344" stroke-width="2"/>
        <polygon points="48,13 24,26 24,54 48,41" fill="#0369a1" stroke="#083344" stroke-width="2"/>
      </g>
    </svg>`,
};

/** Индивидуальные SVG постеры для встроенных Open-Source Arena хитов. */
const ARENA_POSTER_ART: Record<string, string> = {
  suroi: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#2a160c"/>
      <circle cx="122" cy="62" r="46" fill="#3f6212" fill-opacity="0.45" stroke="#f97316" stroke-width="3" stroke-dasharray="8 4"/>
      <rect x="102" y="44" width="26" height="26" rx="3" fill="#92400e" stroke="#fde68a" stroke-width="2"/>
      <line x1="102" y1="57" x2="128" y2="57" stroke="#fde68a" stroke-width="1.5"/>
      <circle cx="152" cy="72" r="9" fill="#fb923c" stroke="#09090b" stroke-width="2"/>
      <line x1="158" y1="68" x2="176" y2="58" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
    </svg>`,
  classicube: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#122b18"/>
      <g transform="translate(64 24)">
        <polygon points="36,0 72,18 36,36 0,18" fill="#a3e635" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="0,18 36,36 36,74 0,56" fill="#854d0e" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="72,18 36,36 36,74 72,56" fill="#713f12" stroke="#1a2e05" stroke-width="2"/>
      </g>
      <g transform="translate(148 36)">
        <polygon points="28,0 56,14 28,28 0,14" fill="#dc2626" stroke="#450a0a" stroke-width="2"/>
        <polygon points="0,14 28,28 28,58 0,44" fill="#b91c1c" stroke="#450a0a" stroke-width="2"/>
        <polygon points="56,14 28,28 28,58 56,44" fill="#991b1b" stroke="#450a0a" stroke-width="2"/>
      </g>
    </svg>`,
  mk48: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#071e36"/>
      <path d="M18 76 Q 90 64 160 76 T 302 76" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="2"/>
      <path d="M56 70 L182 70 L206 58 L164 58 L154 44 L108 44 L102 58 L46 58 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <rect x="122" y="34" width="18" height="10" fill="#94a3b8"/>
      <line x1="168" y1="52" x2="196" y2="44" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
  kiomet: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#1e0a36"/>
      <line x1="76" y1="74" x2="152" y2="48" stroke="#a855f7" stroke-width="3" stroke-dasharray="6 4"/>
      <line x1="152" y1="48" x2="228" y2="76" stroke="#ec4899" stroke-width="3" stroke-dasharray="6 4"/>
      <polygon points="76,56 92,65 92,83 76,92 60,83 60,65" fill="#7c3aed" stroke="#e9d5ff" stroke-width="2"/>
      <polygon points="152,26 172,38 172,60 152,72 132,60 132,38" fill="#ec4899" stroke="#ffffff" stroke-width="2.2"/>
      <text x="152" y="54" text-anchor="middle" fill="#ffffff" font-size="14">♛</text>
      <polygon points="228,58 244,67 244,85 228,94 212,85 212,67" fill="#4f46e5" stroke="#c7d2fe" stroke-width="2"/>
    </svg>`,
  freeciv: `
    <svg class="g-poster-svg" viewBox="0 0 320 122" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="122" fill="#291d07"/>
      <g fill="none" stroke="#facc15" stroke-opacity="0.25" stroke-width="1.4">
        <polygon points="74,30 98,44 98,72 74,86 50,72 50,44"/>
        <polygon points="122,30 146,44 146,72 122,86 98,72 98,44"/>
        <polygon points="170,30 194,44 194,72 170,86 146,72 146,44"/>
      </g>
      <polygon points="78,44 122,22 166,44" fill="#facc15" stroke="#451a03" stroke-width="2"/>
      <rect x="86" y="44" width="10" height="36" fill="#fef08a" stroke="#451a03" stroke-width="1.6"/>
      <rect x="117" y="44" width="10" height="36" fill="#fef08a" stroke="#451a03" stroke-width="1.6"/>
      <rect x="148" y="44" width="10" height="36" fill="#fef08a" stroke="#451a03" stroke-width="1.6"/>
      <rect x="76" y="80" width="92" height="10" rx="2" fill="#f59e0b" stroke="#451a03" stroke-width="2"/>
    </svg>`,
};

export interface EmbeddedArenaGame {
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string;
  readonly desc: string;
  readonly emoji: string;
  readonly badge: string;
  readonly embedUrl: string;
  readonly accent: string;
  readonly accent2: string;
  readonly gradient: string;
  readonly cta: string;
}

/**
 * Только проверенные Open-Source браузерные хиты без X-Frame-Options/frame-ancestors,
 * которые запускаются прямо ВНУТРИ нашего сайта (`/games/arena/:slug`) без ухода на внешние сайты!
 */
export const EMBEDDED_ARENA_GAMES: readonly EmbeddedArenaGame[] = [
  {
    slug: 'suroi',
    title: 'Suroi',
    subtitle: '2D Королевская битва · Сквады',
    desc: 'Открытый наследник surviv.io: лут, здания, десятки пушек, сужающаяся зона и игра отрядом прямо внутри сайта.',
    emoji: '🔫',
    badge: 'Battle Royale · MIT',
    embedUrl: 'https://suroi.io',
    accent: '#f97316',
    accent2: '#ef4444',
    gradient: 'linear-gradient(135deg,#331407 0%,#350c12 100%)',
    cta: 'Играть внутри сайта',
  },
  {
    slug: 'classicube',
    title: 'ClassiCube',
    subtitle: 'Minecraft Classic · 60 FPS WebGL',
    desc: 'Открытый движок Minecraft Classic прямо в окне сайта с 24/7 серверами, паркуром и стройкой.',
    emoji: '🧱',
    badge: 'Minecraft · WASM',
    embedUrl: 'https://www.classicube.net/server/play/',
    accent: '#84cc16',
    accent2: '#10b981',
    gradient: 'linear-gradient(135deg,#152e09 0%,#072b21 100%)',
    cta: 'Играть внутри сайта',
  },
  {
    slug: 'mk48',
    title: 'mk48.io',
    subtitle: 'Морские баталии · Подлодки и линкоры',
    desc: 'Open-source морской экшен от катера до авианосца и атомной подлодки в одной живой акватории.',
    emoji: '🚢',
    badge: 'Rust + WASM',
    embedUrl: 'https://mk48.io',
    accent: '#38bdf8',
    accent2: '#6366f1',
    gradient: 'linear-gradient(135deg,#07243b 0%,#181744 100%)',
    cta: 'Играть внутри сайта',
  },
  {
    slug: 'kiomet',
    title: 'Kiomet',
    subtitle: 'Быстрая RTS · Захват башен',
    desc: 'Защищай короля, захватывай башни снабжения и дави соперников армиями в реальном времени.',
    emoji: '⚔️',
    badge: 'RTS · Rust + WASM',
    embedUrl: 'https://kiomet.com',
    accent: '#a855f7',
    accent2: '#ec4899',
    gradient: 'linear-gradient(135deg,#250d3f 0%,#350b24 100%)',
    cta: 'Играть внутри сайта',
  },
  {
    slug: 'freeciv',
    title: 'Freeciv Web',
    subtitle: 'Цивилизация в браузере',
    desc: 'Полноценная открытая 4X-стратегия от каменного века до космоса — прямо внутри сайта.',
    emoji: '🏛️',
    badge: '4X Strategy · GPL',
    embedUrl: 'https://www.freecivweb.org',
    accent: '#facc15',
    accent2: '#f97316',
    gradient: 'linear-gradient(135deg,#302205 0%,#341406 100%)',
    cta: 'Играть внутри сайта',
  },
];

export const EMBEDDED_ARENA_BY_SLUG: ReadonlyMap<string, EmbeddedArenaGame> = new Map(
  EMBEDDED_ARENA_GAMES.map((g) => [g.slug, g]),
);

export function renderEmbeddedArenaPage(game: EmbeddedArenaGame): string {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(game.title)} — Игровой клуб</title>
<link rel="icon" href="${FAVICON}">
${FONT_LINKS}
<style>
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;height:100%;overflow:hidden;background:#050812;color:#f5f7ff;font-family:'Inter',system-ui,sans-serif;display:flex;flex-direction:column}
.ar-top{height:50px;flex:0 0 50px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;background:rgba(7,11,23,0.95);border-bottom:1px solid rgba(255,255,255,0.12)}
.ar-l,.ar-r{display:flex;align-items:center;gap:8px}
.ar-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#f1f5f9;font-size:12px;font-weight:700;text-decoration:none;cursor:pointer;transition:border-color 0.14s,background 0.14s}
.ar-btn:hover{border-color:${game.accent};background:rgba(255,255,255,0.12)}
.ar-title{display:inline-flex;align-items:center;gap:8px;font-family:'Unbounded','Inter',sans-serif;font-size:13px;font-weight:700}
.ar-badge{padding:3px 8px;border-radius:999px;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;background:color-mix(in srgb,${game.accent} 24%,rgba(0,0,0,0.5));border:1px solid ${game.accent};color:#fff}
.ar-frame-wrap{flex:1;position:relative;background:#000}
.ar-frame{width:100%;height:100%;border:0;display:block;background:#000}
</style>
</head>
<body>
<header class="ar-top">
  <div class="ar-l">
    <a class="ar-btn" href="/games">${HUB_SVG.arrowLeft}<span>Все игры</span></a>
    <span class="ar-title">${HUB_SVG.gamepad}<span>${escape(game.title)}</span></span>
    <span class="ar-badge">${escape(game.badge)}</span>
  </div>
  <div class="ar-r">
    <button type="button" class="ar-btn" id="arCopyBtn">${HUB_SVG.link}<span>Позвать друга</span></button>
    <button type="button" class="ar-btn" id="arFsBtn">${HUB_SVG.maximize}<span>Полный экран</span></button>
  </div>
</header>
<main class="ar-frame-wrap" id="arWrap">
  <iframe class="ar-frame" src="${escape(game.embedUrl)}" title="${escape(game.title)}" allow="fullscreen; gamepad; autoplay; clipboard-read; clipboard-write; pointer-lock" allowfullscreen></iframe>
</main>
<script>
(function(){
  var fsBtn = document.getElementById('arFsBtn');
  var wrap = document.getElementById('arWrap');
  if (fsBtn && wrap) {
    fsBtn.addEventListener('click', function(){
      if (!document.fullscreenElement && wrap.requestFullscreen) wrap.requestFullscreen().catch(function(){});
      else if (document.exitFullscreen) document.exitFullscreen().catch(function(){});
    });
  }
  var cp = document.getElementById('arCopyBtn');
  if (cp) {
    var cpLabel = cp.querySelector('span');
    cp.addEventListener('click', function(){
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(function(){});
      if (cpLabel) cpLabel.textContent = 'Ссылка скопирована';
      setTimeout(function(){ if (cpLabel) cpLabel.textContent = 'Позвать друга'; }, 1800);
    });
  }
})();
</script>
</body>
</html>`;
}

function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export function renderGamesHubPage(options?: { publicBaseUrl?: string | null }): string {
  const baseUrl = options?.publicBaseUrl?.replace(/\/$/, '') ?? '';
  const totalGames = PARTY_GAME_CATALOG.length;
  const totalAll = totalGames + EMBEDDED_ARENA_GAMES.length;
  const cartridgeLabel = pluralizeRu(totalAll, 'КАРТРИДЖ', 'КАРТРИДЖА', 'КАРТРИДЖЕЙ');

  const cardsHtml = PARTY_GAME_CATALOG.map((g) => {
    const isDirect = g.id === 'krillion' || g.id === 'craft';
    const ctaBtn =
      g.id === 'krillion'
        ? `<a class="g-btn" href="/krillion"><span>Нырнуть в Krillion</span>${HUB_SVG.arrowRight}</a>`
        : g.id === 'craft'
          ? `<a class="g-btn" href="/games/craft"><span>Войти в 3D-мир 24/7</span>${HUB_SVG.arrowRight}</a>`
          : `<button type="button" class="g-btn" data-create-game="${escape(g.id)}">${HUB_SVG.plus}<span>Создать комнату</span></button>`;
    const secBtn = isDirect
      ? ''
      : `<a class="g-btn-sec" href="${escape(g.href)}">Открыть</a>`;
    const matCls = CARD_MATERIAL_CLASS[g.id] ?? 'card-studio';
    const posterArt = GAME_POSTER_ART[g.id] ?? '';

    return `<article class="g-card ${matCls}" data-tags="${GAME_FILTER_TAGS[g.id] ?? 'all'}" data-search="${escape(`${g.id} ${g.title} ${g.subtitle} ${g.badge} ${g.tagline}`)}" style="--ac:${g.accent};--ac2:${g.accent2}">
      <div class="g-poster">
        ${posterArt}
        <div class="g-poster-badges">
          <span class="g-badge">${escape(g.badge)}</span>
          <span class="g-live" data-live-id="${escape(g.id)}"></span>
        </div>
      </div>
      <div class="g-body">
        <div class="g-head">
          <h2 class="g-title">${escape(g.title)}</h2>
          <div class="g-sub">${escape(g.subtitle)}</div>
          <p class="g-desc">${escape(g.tagline)}</p>
        </div>
        <div class="g-foot">
          <div class="g-meta">
            <span class="g-pill">${HUB_SVG.users}<span>${escape(g.players)}</span></span>
            <span class="g-pill">${HUB_SVG.clock}<span>${escape(g.duration)}</span></span>
          </div>
          <div class="g-actions">${ctaBtn}${secBtn}</div>
        </div>
      </div>
    </article>`;
  }).join('\n');

  const arenaCardsHtml = EMBEDDED_ARENA_GAMES.map(
    (g) => `<article class="g-card card-arena" style="--ac:${g.accent};--ac2:${g.accent2}">
      <div class="g-poster">
        ${ARENA_POSTER_ART[g.slug] ?? ''}
        <div class="g-poster-badges">
          <span class="g-badge">${escape(g.badge)}</span>
        </div>
      </div>
      <div class="g-body">
        <div class="g-head">
          <h3 class="g-title">${escape(g.title)}</h3>
          <div class="g-sub">${escape(g.subtitle)}</div>
          <p class="g-desc">${escape(g.desc)}</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="/games/arena/${escape(g.slug)}">${HUB_SVG.play}<span>${escape(g.cta)}</span></a></div>
      </div>
    </article>`,
  ).join('\n');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Игровой клуб — ${totalGames} мультиплеерных игр по ссылке (SIGame, Codenames, Бункер, Мафия, UNO, Дурак, GigaCraft 3D)</title>
<meta name="description" content="${totalGames} бесплатных мультиплеерных игр для компании в Discord по одной ссылке — без регистрации и скачивания.">
<meta property="og:title" content="Игровой клуб сервера — ${totalGames} игр + ${EMBEDDED_ARENA_GAMES.length} арена">
<meta property="og:description" content="Своя Игра (.siq), Угадай мелодию, Кодовые имена, Бункер, Мафия, Авалон, Шпион, UNO, Дурак, Сломанный телефон, Бомба, Крокодил, Krillion и 3D-мир GigaCraft!">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/games`)}">` : ''}
<meta name="theme-color" content="#080b14">
<link rel="icon" href="${FAVICON}">
${FONT_LINKS}
<style>${HUB_STYLE}</style>
</head>
<body>
<div class="hub-bg" aria-hidden="true"></div>
<div class="hub-grid-fx" aria-hidden="true"></div>

<header class="hub-top">
  <div class="hub-top-l">
    <a class="hub-chip hub-back" href="/">${HUB_SVG.arrowLeft}<span>Главная</span></a>
    <a class="hub-brand" href="/games">
      <span class="hub-brand-dot" aria-hidden="true">${HUB_SVG.gamepad}</span>
      <span>ИГРОВОЙ КЛУБ</span>
    </a>
  </div>
  <nav class="hub-nav">
    <a class="hub-chip" href="/games/geo">${HUB_SVG.globe}<span>GeoDuel</span></a>
    <a class="hub-chip" href="/bracket">${HUB_SVG.flame}<span>Битвы</span></a>
    <a class="hub-chip" href="/comics">${HUB_SVG.palette}<span>Комиксы</span></a>
    <a class="hub-chip" href="/search">${HUB_SVG.search}<span>Поиск</span></a>
    <a class="hub-chip" href="/arcade">${HUB_SVG.joystick}<span>Аркада</span></a>
    <a class="hub-chip" href="/studio">${HUB_SVG.clapper}<span>Студия</span></a>
    <a class="hub-chip" href="/apps">${HUB_SVG.download}<span>Софт</span></a>
    <a class="hub-chip" href="/razryv">${HUB_SVG.download}<span>Razryv</span></a>
  </nav>
</header>

<main class="hub-wrap">
  <section class="hub-hero">
    <div class="hub-hero-main">
      <span class="hub-eyebrow">${HUB_SVG.layers}<span>${totalGames} ИГР + ${EMBEDDED_ARENA_GAMES.length} АРЕНА = ${totalAll} ${cartridgeLabel} · БЕЗ РЕГИСТРАЦИИ</span></span>
      <h1>Выбирай картридж — <span>играй в один клик</span></h1>
      <p>Создай комнату или введи 4-значный код друга — внутри хост может переключать любые 27 игр без новой ссылки.</p>
    </div>
    <div class="hub-hero-side">
      <button type="button" class="hub-lobby-cta" id="hubQuickLobbyBtn" title="Создать общее лобби компании — внутри хост сможет переключать любую из 27 игр">
        ${HUB_SVG.switch}<span>Создать общее лобби</span>
      </button>
      <div class="hub-stats-pill">
        <span><b>${totalGames}</b> игр</span>
        <span class="hub-stats-op" aria-hidden="true">+</span>
        <span><b>${EMBEDDED_ARENA_GAMES.length}</b> арена</span>
        <span class="hub-stats-op" aria-hidden="true">=</span>
        <span><b>${totalAll}</b> всего</span>
      </div>
    </div>
  </section>

  <section class="hub-toolbar">
    <div class="hub-join">
      <input id="hubCodeInput" placeholder="Код (47PH / KAR-47PH) или ссылка…" autocomplete="off">
      <button type="button" id="hubCodeBtn"><span>Войти</span>${HUB_SVG.arrowRight}</button>
    </div>
    <div class="hub-search">
      <span class="hub-search-ico">${HUB_SVG.search}</span>
      <input id="hubSearchInput" type="search" placeholder="Найти игру…" autocomplete="off" aria-label="Поиск по играм">
      <button type="button" class="hub-search-clr" id="hubSearchClear" title="Очистить" aria-label="Очистить">${HUB_SVG.close}</button>
    </div>
    <div class="hub-tabs">
      <button type="button" class="hub-tab active" data-hub-filter="all">${HUB_SVG.grid}<span>Все (${totalGames})</span></button>
      <button type="button" class="hub-tab" data-hub-filter="viral">${HUB_SVG.flame}<span>Хиты</span></button>
      <button type="button" class="hub-tab" data-hub-filter="social">${HUB_SVG.mic}<span>Роли и голос</span></button>
      <button type="button" class="hub-tab" data-hub-filter="quiz">${HUB_SVG.sparkles}<span>Квизы и музыка</span></button>
      <button type="button" class="hub-tab" data-hub-filter="cards">${HUB_SVG.cards}<span>Карты и 1v1</span></button>
      <button type="button" class="hub-tab" data-hub-filter="fun">${HUB_SVG.palette}<span>Угар и 3D</span></button>
    </div>
  </section>

  <section class="hub-cards" id="hubCards">
    ${cardsHtml}
  </section>

  <section class="hub-arena">
    <div class="hub-arena-head">
      <div>
        <span class="hub-eyebrow">${HUB_SVG.globe}<span>OPEN-SOURCE АРЕНА · ${EMBEDDED_ARENA_GAMES.length} ХИТОВ ВНУТРИ САЙТА</span></span>
        <h2>Крупные открытые браузерные хиты</h2>
        <p>Запускаются прямо внутри сайта без перехода на сторонние страницы и без установки.</p>
      </div>
    </div>
    <div class="hub-cards" id="arenaCards">
      ${arenaCardsHtml}
    </div>
  </section>

  <footer class="hub-foot">
    <span>${escape(SERVER_CREDIT)}</span>
    <span>Реальное время (SSE) · Античит на сервере · 8-bit звук</span>
  </footer>
</main>

<div class="hub-toast" id="hubToast" role="status"></div>
<script>${GAMES_HUB_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
