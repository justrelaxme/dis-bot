import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import { PARTY_GAME_CATALOG } from './hub-core.js';

const FONT_LINKS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700;800&family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=Unbounded:wght@600;700;800&family=VT323&display=swap" rel="stylesheet">';

const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4d6d"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="#0b1020"/><rect x="3" y="3" width="26" height="26" rx="6" fill="url(#g)" opacity="0.22"/><text x="16" y="22" font-size="16" text-anchor="middle">🎮</text></svg>`,
)}`;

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
.hub-top {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px clamp(16px, 3.5vw, 44px);
  background: rgba(8, 11, 20, 0.84);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--line);
}
.hub-brand {
  display: inline-flex; align-items: center; gap: 10px;
  font-family: var(--display); font-size: 13px; font-weight: 800; letter-spacing: 0.05em;
}
.hub-brand-dot {
  width: 28px; height: 28px; border-radius: 9px;
  display: grid; place-items: center; font-size: 15px;
  background: linear-gradient(135deg, #ff4d6d, #f59e0b, #38bdf8);
  box-shadow: 0 0 18px rgba(255, 77, 109, 0.42);
}
.hub-nav { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hub-chip {
  padding: 6px 12px; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(255, 255, 255, 0.05);
  font-size: 12px; font-weight: 600; color: #dbe6ff;
  transition: border-color 0.16s, transform 0.12s, background 0.16s;
}
.hub-chip:hover { border-color: #38bdf8; background: rgba(56, 189, 248, 0.14); transform: translateY(-1px); }

/* ── Main Container ── */
.hub-wrap {
  position: relative; z-index: 5;
  max-width: 1300px; margin: 0 auto;
  padding: clamp(20px, 3vw, 34px) clamp(16px, 3vw, 36px) 64px;
}

/* ── Compact Confident Hero ── */
.hub-hero {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; flex-wrap: wrap;
  margin-bottom: 20px;
}
.hub-hero-main { max-width: 720px; }
.hub-eyebrow {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 5px 12px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.16);
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase;
  color: #e2f1ff;
}
.hub-hero h1 {
  margin: 10px 0 6px;
  font-family: var(--display);
  font-size: clamp(26px, 4.2vw, 44px);
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: #ffffff;
}
.hub-hero h1 span {
  background: linear-gradient(95deg, #38bdf8 0%, #f472b6 54%, #fde047 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hub-hero p {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--muted);
}
.hub-stats-pill {
  display: inline-flex; align-items: center; gap: 14px;
  padding: 10px 16px; border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--line);
  font-family: var(--mono); font-size: 11px; color: #cbd5e1;
}
.hub-stats-pill b { color: #ffffff; font-size: 13px; }

/* ── Quick Join + Filter Toolbar ── */
.hub-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 14px; margin-bottom: 24px;
  border-radius: 16px;
  background: var(--glass);
  border: 1px solid var(--line);
  backdrop-filter: blur(18px);
}
.hub-join {
  display: flex; align-items: center; gap: 8px; flex: 1; min-width: 250px; max-width: 420px;
}
.hub-join input {
  flex: 1; min-width: 0; padding: 9px 13px; border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.16);
  background: rgba(5, 8, 18, 0.86);
  font-family: var(--mono); font-size: 12px; font-weight: 700;
  color: #f8fafc; outline: none;
}
.hub-join input::placeholder { color: #7484a3; font-weight: 500; }
.hub-join input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.22); }
.hub-join button,
#hubCodeBtn {
  padding: 9px 15px; border-radius: 10px; border: 0; cursor: pointer;
  background: #f8fafc; color: #090d16; font-weight: 800; font-size: 12px;
  white-space: nowrap; flex-shrink: 0;
  transition: transform 0.12s, background 0.14s;
}
.hub-join button:hover { background: #38bdf8; transform: translateY(-1px); }

.hub-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.hub-tab {
  padding: 7px 13px; border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.04);
  color: #b5c3dc; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: all 0.15s;
}
.hub-tab:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.3); }
.hub-tab.active {
  background: #ffffff; color: #090d16; border-color: transparent;
  box-shadow: 0 4px 14px rgba(255, 255, 255, 0.2);
}

/* ── Poster Cartridge Gallery Grid ── */
.hub-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 22px;
}

/* ── Base Card Frame ── */
.g-card {
  position: relative;
  display: flex; flex-direction: column;
  border-radius: 18px;
  overflow: hidden;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s, border-color 0.2s;
}
.g-card:hover {
  transform: translateY(-5px);
}

/* ── Illustrated Poster Cover (122px) ── */
.g-poster {
  position: relative;
  height: 122px;
  width: 100%;
  overflow: hidden;
  flex: 0 0 122px;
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
  display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
  padding: 15px 17px 16px;
}
.g-head { display: flex; flex-direction: column; gap: 3px; }
.g-title {
  margin: 0;
  font-family: var(--display);
  font-size: 18px; font-weight: 700; line-height: 1.18; letter-spacing: -0.02em;
}
.g-sub {
  font-family: var(--mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.04em;
  text-transform: uppercase;
}
.g-desc {
  margin: 6px 0 0;
  font-size: 12.5px; line-height: 1.46;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.g-foot { display: flex; flex-direction: column; gap: 10px; }
.g-meta {
  display: flex; gap: 6px; flex-wrap: wrap;
  font-family: var(--mono); font-size: 10.5px; font-weight: 700;
}
.g-pill {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px; border-radius: 7px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.82);
}
.g-actions { display: flex; gap: 8px; }
.g-btn {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 10px 13px; border-radius: 11px; border: 0; cursor: pointer;
  font-weight: 800; font-size: 12.5px; line-height: 1.1;
  transition: transform 0.12s, filter 0.14s, box-shadow 0.14s;
}
.g-btn:hover { transform: translateY(-1px); filter: brightness(1.06); }
.g-btn:disabled { opacity: 0.6; cursor: wait; transform: none; }
.g-btn-sec {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 10px 12px; border-radius: 11px;
  border: 1.5px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.06);
  color: #f1f5f9; font-weight: 700; font-size: 12px; cursor: pointer;
  transition: border-color 0.14s, background 0.14s, transform 0.12s;
}
.g-btn-sec:hover { background: rgba(255, 255, 255, 0.14); transform: translateY(-1px); }

/* ═══════════════════════════════════════════════════════════════
   PHYSICAL CARTRIDGE & POSTER MATERIALS (17 DISTINCT WORLDS)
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
  padding: 10px 12px;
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
  .g-card, .p-postit, .p-pc, .p-uno, .p-vinyl-disc, .p-radar-sweep, .p-radio-needle { transition: none; }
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

  // Filter tabs
  var cards = Array.prototype.slice.call(document.querySelectorAll('#hubCards .g-card'));
  document.querySelectorAll('[data-hub-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-hub-filter]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var f = btn.getAttribute('data-hub-filter');
      cards.forEach(function (c) {
        var tags = c.getAttribute('data-tags') || '';
        c.classList.toggle('hidden', f !== 'all' && tags.indexOf(f) === -1);
      });
    });
  });

  // Universal join by room code or pasted invite link
  var PREFIX_MAP = {
    CDN: '/games/codenames/room/',
    BNK: '/games/bunker/room/',
    MAF: '/games/mafia/room/',
    SPY: '/games/spy/room/',
    DRW: '/games/draw/room/',
    BLF: '/games/bluff/room/',
    WAV: '/games/wavelength/room/',
    QIZ: '/games/quiz/room/',
    SIG: '/games/sigame/room/',
    MUS: '/games/music/room/',
    GAR: '/games/gartic/room/',
    BMB: '/games/bomb/room/',
    UNO: '/games/uno/room/',
    DRK: '/games/durak/room/',
    AVL: '/games/avalon/room/',
    WHO: '/games/whoami/room/',
    ALS: '/games/alias/room/',
    WRD: '/games/wordle/room/',
    SHP: '/games/battleship/room/',
    DUB: '/games/dub/room/',
    MEM: '/games/meme/room/',
    IMP: '/games/imposter/room/',
    TIR: '/games/tierlist/room/',
    PKR: '/games/poker/room/',
    MON: '/games/monopoly/room/',
    KAR: '/games/karaoke/room/',
    KRL: '/krillion/room/',
  };
  var codeInp = document.getElementById('hubCodeInput');
  function goCode() {
    var raw = (codeInp && codeInp.value || '').trim();
    if (!raw) { toast('Вставь код комнаты (например BNK-7X4M или ссылку)'); return; }
    var urlMatch = raw.match(/(\/(?:games\/[a-z]+\/room|krillion\/room)\/[A-Za-z0-9-]+)/i);
    if (urlMatch) { window.location.href = urlMatch[1]; return; }
    var code = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    var pref = code.slice(0, 3);
    if (PREFIX_MAP[pref]) {
      window.location.href = PREFIX_MAP[pref] + encodeURIComponent(code);
      return;
    }
    toast('Неизвестный префикс кода. Используй полную ссылку или код вида CDN-XXXX / BNK-XXXX / MAF-XXXX.');
  }
  var goBtn = document.getElementById('hubCodeBtn');
  if (goBtn) goBtn.addEventListener('click', goCode);
  if (codeInp) codeInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') goCode(); });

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
  karaoke: 'card-vinyl',
  tierlist: 'card-studio card-tierlist',
  imposter: 'card-studio card-imposter',
  avalon: 'card-stone',
  craft: 'card-voxel',
};

/** Индивидуальные SVG/CSS обложки-постеры для каждой из 27 игр. */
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
    <div style="display:flex;align-items:center;justify-content:center;gap:14px;width:100%;height:100%;background:radial-gradient(circle at 30% 30%,rgba(236,72,153,0.34),transparent 62%),radial-gradient(circle at 75% 70%,rgba(34,211,238,0.28),transparent 60%),#130524">
      <div style="font-size:38px;filter:drop-shadow(0 0 14px rgba(236,72,153,0.75))">🎤</div>
      <div style="display:flex;flex-direction:column;gap:4px;text-align:left">
        <span style="font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:800;padding:2px 7px;border-radius:999px;background:linear-gradient(90deg,#ec4899,#22d3ee);color:#090414;width:fit-content">KTV · МИНУС / ПЛЮС</span>
        <span style="font-family:'Unbounded',sans-serif;font-size:12px;font-weight:800;color:#fff;text-shadow:0 0 12px rgba(236,72,153,0.6)">ПОЁМ ПО РОЛЯМ</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:9.5px;color:#67e8f9">LRCLIB · WebRTC LIVE</span>
      </div>
    </div>`,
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
    cta: '🔫 Играть внутри сайта',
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
    cta: '🧱 Играть внутри сайта',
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
    cta: '🚢 Играть внутри сайта',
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
    cta: '⚔️ Играть внутри сайта',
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
    cta: '🏛️ Играть внутри сайта',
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
    <a class="ar-btn" href="/games">← Все игры</a>
    <span class="ar-title"><span>${game.emoji}</span><span>${escape(game.title)}</span></span>
    <span class="ar-badge">${escape(game.badge)}</span>
  </div>
  <div class="ar-r">
    <button type="button" class="ar-btn" id="arCopyBtn">🔗 Позвать друга</button>
    <button type="button" class="ar-btn" id="arFsBtn">⛶ Полный экран</button>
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
    cp.addEventListener('click', function(){
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(function(){});
      cp.textContent = '✓ Ссылка скопирована';
      setTimeout(function(){ cp.textContent = '🔗 Позвать друга'; }, 1800);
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
        ? `<a class="g-btn" href="/krillion">🦐 Нырнуть в Krillion →</a>`
        : g.id === 'craft'
          ? `<a class="g-btn" href="/games/craft">⛏️ Войти в 3D-мир 24/7 →</a>`
          : `<button type="button" class="g-btn" data-create-game="${escape(g.id)}">⚡ Создать комнату</button>`;
    const secBtn = isDirect
      ? ''
      : `<a class="g-btn-sec" href="${escape(g.href)}">Открыть</a>`;
    const matCls = CARD_MATERIAL_CLASS[g.id] ?? 'card-studio';
    const posterArt = GAME_POSTER_ART[g.id] ?? '';

    return `<article class="g-card ${matCls}" data-tags="${GAME_FILTER_TAGS[g.id] ?? 'all'}" style="--ac:${g.accent};--ac2:${g.accent2}">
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
            <span class="g-pill">👥 ${escape(g.players)}</span>
            <span class="g-pill">⏱ ${escape(g.duration)}</span>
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
        <div class="g-actions"><a class="g-btn" href="/games/arena/${escape(g.slug)}">${escape(g.cta)}</a></div>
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
<meta property="og:title" content="🎮 Игровой клуб сервера — ${totalGames} игр по одной ссылке">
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
  <a class="hub-brand" href="/games">
    <span class="hub-brand-dot">🎮</span>
    <span>ИГРОВОЙ КЛУБ</span>
  </a>
  <nav class="hub-nav">
    <a class="hub-chip" href="/worlds">← Миры</a>
    <a class="hub-chip" href="/arcade" style="border-color:rgba(244,63,94,0.55);background:rgba(244,63,94,0.14)">🕹️ Аркада (314)</a>
    <a class="hub-chip" href="/studio" style="border-color:rgba(56,189,248,0.55);background:rgba(56,189,248,0.14)">🎬 GigaStudio</a>
    <a class="hub-chip" href="/krillion">🦐 Krillion</a>
    <a class="hub-chip" href="/apps">⬇ Софт</a>
    <a class="hub-chip" href="/hall">Зал славы</a>
  </nav>
</header>

<main class="hub-wrap">
  <section class="hub-hero">
    <div class="hub-hero-main">
      <span class="hub-eyebrow">⚡ ${totalAll} ${cartridgeLabel} · БЕЗ РЕГИСТРАЦИИ · МГНОВЕННО В БРАУЗЕРЕ</span>
      <h1>Выбирай картридж — <span>играй в один клик</span></h1>
      <p>Создай комнату, кинь ссылку в Discord — и запускайте с ПК или телефона прямо сейчас.</p>
    </div>
    <div class="hub-stats-pill">
      <span><b>${totalGames}</b> парти-игр</span>
      <span><b>${EMBEDDED_ARENA_GAMES.length}</b> arena-хита</span>
      <span><b>0 ₽</b> · без скачивания</span>
    </div>
  </section>

  <section class="hub-toolbar">
    <div class="hub-join">
      <input id="hubCodeInput" placeholder="Код комнаты (BNK-..., SIG-..., UNO-...) или ссылка" autocomplete="off">
      <button type="button" id="hubCodeBtn">Войти →</button>
    </div>
    <div class="hub-tabs">
      <button type="button" class="hub-tab active" data-hub-filter="all">Все (${totalGames})</button>
      <button type="button" class="hub-tab" data-hub-filter="viral">🔥 Хиты</button>
      <button type="button" class="hub-tab" data-hub-filter="social">🗣️ Роли и голос</button>
      <button type="button" class="hub-tab" data-hub-filter="quiz">🧠 Квизы и музыка</button>
      <button type="button" class="hub-tab" data-hub-filter="cards">🃏 Карты и 1v1</button>
      <button type="button" class="hub-tab" data-hub-filter="fun">🎨 Угар и 3D</button>
    </div>
  </section>

  <section class="hub-cards" id="hubCards">
    ${cardsHtml}
  </section>

  <section class="hub-arena">
    <div class="hub-arena-head">
      <div>
        <span class="hub-eyebrow">🌐 OPEN-SOURCE АРЕНА · ВНУТРИ НАШЕГО САЙТА · 0 МБ RAM</span>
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
