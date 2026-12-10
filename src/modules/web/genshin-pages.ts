import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import type {
  GenshinBuildGrade,
  GenshinClubReport,
  GenshinCompareReport,
  GenshinPlayerCard,
} from './genshin-stats.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import { escape } from './render.js';

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Unbounded:wght@400;600;700&display=swap" media="print" onload="this.media='all'">`;

function fmtInt(v: number): string {
  return Math.round(v).toLocaleString('en-US').replaceAll(',', ' ');
}

function fmtClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

function gradeColor(g: GenshinBuildGrade): string {
  if (g === 'SSS') return '#ffdc5e';
  if (g === 'SS') return '#ff9f43';
  if (g === 'S') return '#c8ff2e';
  if (g === 'A') return '#5eead4';
  if (g === 'B') return '#60a5fa';
  if (g === 'C') return '#cbd5e1';
  return '#ef6c66';
}

function clip(text: string, max: number): string {
  const s = text.replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1))}…`;
}

const GENSHIN_STYLE = `
:root {
  --bg: #040711;
  --ink: #f7f4ec;
  --muted: rgba(244, 240, 232, 0.68);
  --faint: rgba(244, 240, 232, 0.4);
  --line: rgba(255, 255, 255, 0.11);
  --line-hi: rgba(255, 255, 255, 0.25);
  --card: rgba(8, 13, 25, 0.8);
  --el: #4fc3ff;
  --glow: rgba(79, 195, 255, 0.36);
  --soft: rgba(79, 195, 255, 0.16);
  --gold: #f5c451;
  --display: 'Unbounded', 'Segoe UI', system-ui, sans-serif;
  --sans: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body {
  margin: 0; min-height: 100vh; color: var(--ink);
  background:
    radial-gradient(62% 52% at 18% 4%, var(--glow), transparent 64%),
    radial-gradient(50% 45% at 86% 6%, rgba(245, 196, 81, 0.14), transparent 64%),
    #040711;
  font: 400 14px/1.5 var(--sans); -webkit-font-smoothing: antialiased;
  transition: background 0.35s ease;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; cursor: pointer; background: none; border: 0; padding: 0; }
.ambient-gl { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: block; }
.topbar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  padding: 14px clamp(16px, 3.2vw, 44px);
  background: linear-gradient(180deg, rgba(4, 7, 17, 0.96) 58%, transparent);
  backdrop-filter: blur(16px);
}
.nav-row { display: flex; align-items: center; gap: 0.42rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.34rem;
  padding: 0.4rem 0.82rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(9, 14, 26, 0.75);
  font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.08em; color: var(--muted);
  transition: color 0.18s, border-color 0.18s, background 0.18s;
}
.chip:hover, .chip.active { color: var(--ink); border-color: var(--el); }
.chip.hi { background: var(--gold); color: #090c12; border-color: transparent; font-weight: 600; }

.wrap { position: relative; z-index: 5; max-width: 1380px; margin: 0 auto; padding: 10px clamp(14px, 3vw, 40px) 84px; }
.eyebrow {
  margin: 0 0 0.4rem; display: inline-flex; align-items: center; gap: 0.55rem;
  font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--el);
}
.eyebrow::before { content: ''; width: 18px; height: 1px; background: var(--el); }
h1 { margin: 0; font-family: var(--display); font-weight: 600; font-size: clamp(1.5rem, 3vw, 2.35rem); letter-spacing: -0.04em; line-height: 1.06; }
h2 { margin: 0; font-family: var(--display); font-weight: 600; font-size: 0.9rem; letter-spacing: -0.02em; }

.search-bar { margin: 0.95rem 0 0.4rem; display: flex; gap: 0.55rem; max-width: 680px; }
.search-bar input {
  flex: 1; padding: 0.74rem 1.12rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--card); color: var(--ink);
  font: inherit; font-size: 0.9rem; backdrop-filter: blur(16px);
}
.search-bar input:focus { outline: none; border-color: var(--el); }
.search-bar button, .go-btn {
  padding: 0.74rem 1.38rem; border-radius: 999px; background: var(--ink); color: #080c14;
  font-weight: 600; font-size: 0.82rem; white-space: nowrap; transition: transform 0.18s;
}
.search-bar button:hover, .go-btn:hover { transform: translateY(-1px); }
.search-help { margin: 0 0 1.2rem; font-family: var(--mono); font-size: 0.6rem; color: var(--faint); }
.notice {
  padding: 0.88rem 1.15rem; border-radius: 14px; margin-bottom: 1rem;
  border: 1px solid rgba(239, 108, 102, 0.45); background: rgba(54, 16, 18, 0.55); color: #ffd4d2; font-size: 0.84rem;
}

.panel {
  border-radius: 22px; border: 1px solid var(--line); background: var(--card);
  backdrop-filter: blur(18px); overflow: hidden; margin-top: 1rem;
}
.panel-head {
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  padding: 0.88rem 1.18rem; border-bottom: 1px solid var(--line);
}
.ph-sub { font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.11em; text-transform: uppercase; color: var(--faint); }

/* ── Profile Hero Banner ─────────────────────────────────────────────────────────── */
.profile-banner {
  position: relative; border-radius: 24px; overflow: hidden; border: 1px solid var(--line-hi);
  background: var(--card); padding: clamp(18px, 2.8vw, 30px);
  display: flex; align-items: center; justify-content: space-between; gap: 1.2rem; flex-wrap: wrap;
}
.pb-bg {
  position: absolute; inset: 0; background-size: cover; background-position: center;
  opacity: 0.34; filter: saturate(1.1); pointer-events: none;
}
.pb-scrim {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, rgba(4,7,17,0.94) 10%, rgba(4,7,17,0.72) 55%, rgba(4,7,17,0.88) 100%);
}
.pb-left, .pb-right { position: relative; z-index: 2; display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.pb-av {
  width: 78px; height: 78px; border-radius: 50%; overflow: hidden; flex-shrink: 0;
  border: 2px solid var(--el); box-shadow: 0 0 28px var(--glow);
  background: radial-gradient(circle, rgba(255,255,255,0.12), #0a1020);
}
.pb-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pb-sig { margin: 0.25rem 0 0; font-size: 0.84rem; color: var(--muted); max-width: 54ch; }
.pb-meta { margin-top: 0.42rem; display: flex; gap: 0.45rem 0.78rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); }
.pb-meta b { color: var(--ink); }

.kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(156px, 1fr)); gap: 0.72rem; margin-top: 0.85rem; }
.kpi {
  padding: 0.78rem 0.96rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card);
}
.kpi span { display: block; font-family: var(--mono); font-size: 0.54rem; letter-spacing: 0.13em; text-transform: uppercase; color: var(--faint); }
.kpi b { display: block; margin-top: 0.16rem; font-family: var(--display); font-size: 1.06rem; }
.kpi small { display: block; font-family: var(--mono); font-size: 0.58rem; color: var(--muted); margin-top: 0.08rem; }

/* ── Character Dock ──────────────────────────────────────────────────────────────── */
.char-dock {
  display: flex; gap: 0.62rem; overflow-x: auto; padding: 0.95rem 0.15rem 0.35rem; scrollbar-width: thin;
}
.cd-btn {
  position: relative; flex: 0 0 auto; min-width: 104px; padding: 0.48rem 0.58rem;
  border-radius: 16px; border: 1px solid var(--line); background: rgba(9, 14, 26, 0.76);
  display: flex; flex-direction: column; align-items: center; gap: 0.28rem;
  transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s, background 0.2s;
}
.cd-btn:hover { transform: translateY(-3px); border-color: var(--cel, var(--el)); }
.cd-btn.active {
  border-color: var(--cel, var(--el));
  background: linear-gradient(180deg, rgba(255,255,255,0.09), rgba(8,13,25,0.94));
  box-shadow: 0 0 24px -4px var(--cel, var(--el));
  transform: translateY(-3px);
}
.cd-pic {
  position: relative; width: 62px; height: 62px; border-radius: 14px; overflow: hidden;
  border: 1.5px solid var(--cel, var(--el));
}
.cd-pic.r5 { background: linear-gradient(145deg, rgba(210,145,62,0.55), rgba(34,24,18,0.92)); }
.cd-pic.r4 { background: linear-gradient(145deg, rgba(142,102,208,0.55), rgba(26,20,38,0.92)); }
.cd-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cd-cons {
  position: absolute; top: 3px; right: 3px; padding: 1px 5px; border-radius: 6px;
  background: rgba(4,7,17,0.86); font-family: var(--mono); font-size: 0.54rem; font-weight: 700; color: #fff;
}
.cd-grade {
  position: absolute; bottom: 3px; left: 3px; padding: 1px 4px; border-radius: 5px;
  background: rgba(4,7,17,0.88); font-family: var(--display); font-size: 0.48rem; font-weight: 700;
}
.cd-name { font-size: 0.72rem; font-weight: 600; max-width: 92px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cd-cv { font-family: var(--mono); font-size: 0.56rem; color: var(--muted); }

/* ── Full-Body Showcase Stage ────────────────────────────────────────────────────── */
.stage {
  position: relative; margin-top: 0.85rem; border-radius: 26px; overflow: hidden;
  border: 1px solid var(--line-hi);
  background:
    radial-gradient(54% 72% at 22% 48%, var(--glow), transparent 72%),
    linear-gradient(135deg, rgba(10, 16, 32, 0.94), rgba(5, 8, 18, 0.96));
  display: grid; grid-template-columns: minmax(310px, 1.12fr) minmax(290px, 0.96fr) minmax(300px, 1.02fr);
  gap: 0; min-height: 590px;
}
.st-art {
  position: relative; overflow: hidden; min-height: 540px;
  display: flex; flex-direction: column; justify-content: space-between; padding: 22px;
}
.st-ring {
  position: absolute; left: 50%; top: 50%; width: 410px; height: 410px; transform: translate(-50%, -50%);
  border-radius: 50%; border: 1px dashed var(--soft); box-shadow: 0 0 110px 18px var(--glow) inset;
  pointer-events: none;
}
@keyframes giFloat { 0%, 100% { transform: translate(-50%, -48%) scale(1.04); } 50% { transform: translate(-50%, -50.5%) scale(1.055); } }
.st-splash {
  position: absolute; left: 52%; top: 50%; height: 112%; width: auto; max-width: none;
  transform: translate(-50%, -48%) scale(1.04);
  object-fit: contain; pointer-events: none; user-select: none;
  filter: drop-shadow(0 24px 48px rgba(0, 0, 0, 0.72));
  animation: giFloat 7.5s ease-in-out infinite;
}
.st-vignette {
  position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(4,7,17,0.72) 0%, transparent 24%, transparent 66%, rgba(4,7,17,0.95) 100%),
    linear-gradient(90deg, transparent 70%, rgba(5,8,18,0.92) 100%);
}
.st-head, .st-foot { position: relative; z-index: 3; }
.st-el-tag {
  display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.22rem 0.65rem; border-radius: 999px;
  border: 1px solid var(--el); background: rgba(4,7,17,0.68);
  font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--el);
}
.st-title {
  margin: 0.45rem 0 0; font-family: var(--display); font-size: clamp(1.5rem, 2.5vw, 2.2rem);
  font-weight: 700; letter-spacing: -0.04em; line-height: 1.04; text-shadow: 0 6px 26px rgba(0,0,0,0.85);
}
.st-lvl { margin-top: 0.3rem; font-family: var(--mono); font-size: 0.68rem; color: var(--muted); }
.st-stars { color: var(--gold); letter-spacing: 2px; font-size: 0.8rem; margin-right: 0.4rem; }

.const-rail {
  position: absolute; right: 14px; top: 50%; transform: translateY(-50%); z-index: 4;
  display: grid; gap: 0.48rem;
}
.c-orb {
  width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  border: 1.5px solid var(--el); background: rgba(6, 11, 22, 0.84); box-shadow: 0 0 14px var(--glow);
  overflow: hidden; position: relative;
}
.c-orb.locked { opacity: 0.3; border-color: rgba(255,255,255,0.2); box-shadow: none; filter: grayscale(1); }
.c-orb img { width: 74%; height: 74%; object-fit: contain; }

.tal-row { display: flex; gap: 0.65rem; align-items: center; }
.tal-orb {
  position: relative; width: 48px; height: 48px; border-radius: 14px;
  border: 1.5px solid rgba(255,255,255,0.22); background: rgba(5, 9, 19, 0.86);
  display: inline-flex; align-items: center; justify-content: center; backdrop-filter: blur(8px);
}
.tal-orb.crowned { border-color: var(--gold); box-shadow: 0 0 18px rgba(245,196,81,0.45); }
.tal-orb img { width: 72%; height: 72%; object-fit: contain; }
.tal-lv {
  position: absolute; bottom: -7px; left: 50%; transform: translateX(-50%);
  padding: 1px 7px; border-radius: 999px; background: #0a1120; border: 1px solid var(--line-hi);
  font-family: var(--mono); font-size: 0.6rem; font-weight: 700; color: #fff;
}
.tal-lv.boost { color: #5eead4; border-color: rgba(94,234,212,0.58); }
.tal-crown { position: absolute; top: -8px; right: -4px; font-size: 0.72rem; color: var(--gold); }

/* ── Center Stats Column ─────────────────────────────────────────────────────────── */
.st-mid {
  position: relative; z-index: 3; padding: 20px; border-left: 1px solid var(--line); border-right: 1px solid var(--line);
  display: flex; flex-direction: column; gap: 0.85rem; justify-content: space-between;
}
.weap-card {
  display: flex; align-items: center; gap: 0.8rem; padding: 0.7rem 0.82rem; border-radius: 16px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.035);
}
.weap-ic {
  width: 60px; height: 60px; border-radius: 14px; overflow: hidden; flex-shrink: 0; position: relative;
  border: 1px solid rgba(245,196,81,0.45);
}
.weap-ic.r5 { background: linear-gradient(145deg, rgba(210,145,62,0.55), rgba(26,20,16,0.92)); }
.weap-ic.r4 { background: linear-gradient(145deg, rgba(142,102,208,0.55), rgba(24,18,36,0.92)); }
.weap-ic img { width: 100%; height: 100%; object-fit: contain; }
.weap-meta { min-width: 0; flex: 1; }
.weap-meta b { display: block; font-size: 0.88rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.weap-pills { display: flex; gap: 0.36rem; flex-wrap: wrap; margin-top: 0.28rem; font-family: var(--mono); font-size: 0.59rem; }
.wpill { padding: 0.12rem 0.45rem; border-radius: 6px; background: rgba(255,255,255,0.07); color: var(--ink); }
.wpill.ref { background: rgba(245,196,81,0.18); color: var(--gold); border: 1px solid rgba(245,196,81,0.42); font-weight: 700; }

.stat-list { display: grid; gap: 0.34rem; }
.srow {
  display: flex; align-items: baseline; justify-content: space-between; gap: 0.6rem;
  padding: 0.32rem 0.56rem; border-radius: 9px; background: rgba(255,255,255,0.026);
}
.srow span { font-size: 0.78rem; color: var(--muted); }
.srow b { font-family: var(--mono); font-size: 0.78rem; font-variant-numeric: tabular-nums; }
.srow small { font-family: var(--mono); font-size: 0.56rem; color: var(--faint); margin-left: 5px; font-weight: 400; }

.sets-row { display: flex; flex-wrap: wrap; gap: 0.38rem; }
.set-pill {
  padding: 0.24rem 0.62rem; border-radius: 999px; font-family: var(--mono); font-size: 0.59rem;
  border: 1px solid var(--el); background: var(--soft); color: var(--ink);
}
.score-box {
  display: grid; grid-template-columns: auto 1fr; gap: 0.75rem; align-items: center;
  padding: 0.65rem 0.82rem; border-radius: 16px; border: 1px solid var(--line); background: rgba(255,255,255,0.03);
}
.cv-bar {
  grid-column: 1 / -1; display: flex; flex-direction: column; gap: 0.34rem;
  padding-top: 0.5rem; border-top: 1px solid var(--line);
}
.cv-readout {
  font-family: var(--mono); font-size: 0.63rem; letter-spacing: 0.06em; color: var(--gold);
  display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; flex-wrap: wrap;
}
.cv-seg {
  display: inline-grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px;
  padding: 2px; border-radius: 999px; border: 1px solid var(--line); background: rgba(4, 7, 17, 0.72);
}
.cv-btn {
  padding: 0.24rem 0.48rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.54rem; letter-spacing: 0.04em; color: var(--muted);
  white-space: nowrap; transition: color 0.16s, background 0.16s;
}
.cv-btn:hover { color: var(--ink); }
.cv-btn.active { background: var(--el); color: #050914; font-weight: 700; }
.radar-svg { width: 100%; max-width: 240px; height: auto; justify-self: center; overflow: visible; }
.rad-lbl { fill: rgba(244,240,232,0.78); font-family: var(--mono); font-size: 8.2px; }

/* ── Artifacts Column ────────────────────────────────────────────────────────────── */
.st-arts { position: relative; z-index: 3; padding: 16px 18px; display: grid; gap: 0.56rem; align-content: center; }
.art-card {
  display: grid; grid-template-columns: 56px 1fr; gap: 0.68rem; align-items: center;
  padding: 0.58rem 0.72rem; border-radius: 15px; border: 1px solid var(--line);
  background: rgba(255,255,255,0.032);
}
.art-card.weak { border-color: rgba(239,108,102,0.52); background: rgba(239,108,102,0.06); }
.art-ic {
  position: relative; width: 56px; height: 56px; border-radius: 12px; overflow: hidden;
  border: 1px solid rgba(255,255,255,0.16);
  background: linear-gradient(145deg, rgba(210,145,62,0.34), rgba(12,18,32,0.92));
}
.art-ic img { width: 100%; height: 100%; object-fit: contain; }
.art-lv {
  position: absolute; bottom: 2px; right: 2px; padding: 0 4px; border-radius: 5px;
  background: rgba(4,7,17,0.88); font-family: var(--mono); font-size: 0.52rem; font-weight: 700;
}
.art-top { display: flex; align-items: baseline; justify-content: space-between; gap: 0.4rem; }
.art-main b { font-family: var(--mono); font-size: 0.88rem; }
.art-main span { font-size: 0.69rem; color: var(--muted); margin-right: 4px; }
.art-badge { display: inline-flex; align-items: center; gap: 0.3rem; font-family: var(--mono); font-size: 0.58rem; }
.g-pill { padding: 1px 6px; border-radius: 6px; font-family: var(--display); font-size: 0.54rem; font-weight: 700; background: rgba(4,7,17,0.82); border: 1px solid currentColor; }
.art-subs { display: grid; grid-template-columns: 1fr 1fr; gap: 0.18rem 0.6rem; margin-top: 0.28rem; font-family: var(--mono); font-size: 0.63rem; color: var(--faint); }
.art-subs .crit { color: #ffdc5e; font-weight: 600; }
.art-subs .useful { color: var(--el); }
.rv-bar { margin-top: 0.3rem; height: 3px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; }
.rv-bar i { display: block; height: 100%; border-radius: 999px; background: var(--el); }

/* ── Coach & Overview ────────────────────────────────────────────────────────────── */
.coach-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 1rem; padding: 1rem 1.2rem; }
.coach-sum { margin: 0 0 0.7rem; font-size: 0.9rem; color: var(--ink); }
.tip-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 0.45rem; }
.tip-list li { padding: 0.5rem 0.74rem; border-radius: 11px; border: 1px solid var(--line); background: rgba(255,255,255,0.028); font-size: 0.8rem; color: var(--muted); }
.tip-list li.good { border-color: rgba(158,232,86,0.38); color: #dcf9be; background: rgba(158,232,86,0.07); }
.ov-bars { padding: 0.9rem 1.2rem; display: grid; gap: 0.5rem; }
.ov-row { display: grid; grid-template-columns: 132px 1fr 96px; gap: 0.7rem; align-items: center; font-size: 0.78rem; }
.ov-track { height: 9px; border-radius: 999px; background: rgba(255,255,255,0.07); overflow: hidden; }
.ov-track i { display: block; height: 100%; border-radius: 999px; }

.abyss-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.7rem; padding: 0.9rem 1.15rem; }
.ab-room { padding: 0.7rem 0.85rem; border-radius: 14px; border: 1px solid var(--line); background: rgba(255,255,255,0.028); display: grid; gap: 0.42rem; }
.ab-team { display: flex; gap: 0.35rem; align-items: center; }
.ab-team img { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--line-hi); object-fit: cover; }

/* ── Compare & Club ──────────────────────────────────────────────────────────────── */
.dual-form { margin: 1.05rem 0 1.3rem; display: grid; grid-template-columns: 1fr auto 1fr auto; gap: 0.55rem; align-items: center; }
.dual-form input { width: 100%; padding: 0.74rem 1.08rem; border-radius: 999px; border: 1px solid var(--line-hi); background: var(--card); color: var(--ink); font: inherit; }
.swap-btn { width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--line-hi); background: var(--card); }
.duel-banner { display: grid; grid-template-columns: 1fr auto 1fr; gap: 1rem; align-items: center; padding: 22px; border-radius: 22px; border: 1px solid var(--line-hi); background: var(--card); }
.db-side { display: flex; align-items: center; gap: 0.8rem; min-width: 0; }
.db-side.b { flex-direction: row-reverse; text-align: right; }
.db-side b { display: block; font-family: var(--display); font-size: 1.15rem; }
.db-side span { display: block; font-family: var(--mono); font-size: 0.62rem; color: var(--muted); }
.db-score { font-family: var(--display); font-size: 2.1rem; font-weight: 700; text-align: center; }
.tug-list { padding: 0.9rem 1.15rem; display: grid; gap: 0.62rem; }
.tug-top { display: grid; grid-template-columns: 100px 1fr 100px; font-family: var(--mono); font-size: 0.72rem; }
.tug-top .lbl { text-align: center; font-size: 0.59rem; text-transform: uppercase; color: var(--muted); }
.tug-top .vb { text-align: right; }
.tug-bars { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-top: 3px; }
.tug-track { height: 7px; border-radius: 999px; background: rgba(255,255,255,0.06); overflow: hidden; display: flex; }
.tug-track.l { justify-content: flex-end; }
.award-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.72rem; margin-top: 1rem; }
.award-card { padding: 0.86rem 1rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card); border-top: 2.5px solid var(--ac, var(--gold)); }
.award-card span { display: block; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.award-card b { display: block; margin-top: 0.2rem; font-family: var(--display); font-size: 0.94rem; }
.award-card strong { display: inline-block; margin-top: 0.14rem; font-family: var(--mono); font-size: 0.78rem; color: var(--ac, var(--gold)); }
.award-card small { display: block; font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }
.scroll-x { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.81rem; }
th { text-align: left; padding: 0.58rem 0.72rem; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); border-bottom: 1px solid var(--line); }
th[data-gsort] { cursor: pointer; }
th[data-gsort].on, th[data-gsort]:hover { color: var(--gold); }
td { padding: 0.58rem 0.72rem; border-bottom: 1px solid rgba(255,255,255,0.05); white-space: nowrap; }
.num { text-align: right; font-family: var(--mono); font-size: 0.74rem; }
.empty-box { padding: 2.2rem 1.4rem; text-align: center; color: var(--muted); font-size: 0.88rem; }
.prev-grid { display: flex; flex-wrap: wrap; gap: 0.7rem; justify-content: center; margin-top: 1rem; }
.foot { margin-top: 2.4rem; padding-top: 1rem; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.59rem; color: var(--faint); }

@media (max-width: 1120px) {
  .stage { grid-template-columns: 1fr; }
  .st-art { min-height: 460px; }
  .st-mid { border-left: 0; border-right: 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  .coach-grid, .dual-form, .duel-banner { grid-template-columns: 1fr; }
}
`;

export type GenshinNavTab = 'player' | 'compare' | 'club' | 'today' | 'leaderboard' | 'promos' | 'optimizer' | 'dps' | 'builder' | 'king' | 'abyss';

export function renderGenshinShell(
  title: string,
  active: GenshinNavTab,
  body: string,
  opts: { ogTags?: string; elementStyle?: string; extraStyle?: string; footerNote?: string; credit?: string; script?: string } = {},
): string {
  const inv = scanModelInventory();
  const footerNote = opts.footerNote ?? 'Данные витрины — Enka.Network · официальные ассеты Genshin Impact';
  const credit = opts.credit ?? SERVER_CREDIT;
  return `<!doctype html>
<html lang="ru"${opts.elementStyle ? ` style="${escape(opts.elementStyle)}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(title)}</title>
<meta name="theme-color" content="#040711">
${opts.ogTags ?? ''}
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${GENSHIN_STYLE}${opts.extraStyle ?? ''}</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/world/genshin">← Планета Genshin</a>
    <a class="chip${active === 'player' ? ' active' : ''}" href="/genshin/player">✦ Витрина UID</a>
    <a class="chip${active === 'club' ? ' active' : ''}" href="/genshin/club">★ Клуб</a>
    <a class="chip${active === 'king' ? ' active' : ''}" href="/genshin/king" style="border-color:rgba(255,220,94,0.45);color:#ffdc5e">♛ Король</a>
    <a class="chip${active === 'compare' ? ' active' : ''}" href="/genshin/compare">⚔ Сравнить 1v1</a>
    <a class="chip${active === 'today' ? ' active' : ''}" href="/genshin/today">Сегодня</a>
    <a class="chip${active === 'leaderboard' ? ' active' : ''}" href="/genshin/leaderboard">Мини-Akasha</a>
    <a class="chip${active === 'builder' ? ' active' : ''}" href="/genshin/builder">🧩 Конструктор</a>
    <a class="chip${active === 'abyss' ? ' active' : ''}" href="/genshin/abyss">⚔ Бездна 2×4</a>
    <a class="chip${active === 'promos' ? ' active' : ''}" href="/genshin/promos">Промокоды</a>
    <a class="chip" href="/worlds">Система</a>
  </div>
  <div class="nav-row">
    <a class="chip" href="/apps">⬇ Софт</a>
    <a class="chip" href="/deadlock/player">Стата DL</a>
    <a class="chip" href="/leaderboard/genshin">Лидерборд</a>
  </div>
</header>
<main class="wrap">
${body}
<footer class="foot"><span>${escape(footerNote)}</span><span>${escape(credit)}</span></footer>
</main>
${opts.script ?? ''}
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

function giShell(
  title: string,
  active: GenshinNavTab,
  body: string,
  opts: { ogTags?: string; elementStyle?: string; script?: string } = {},
): string {
  return renderGenshinShell(title, active, body, opts);
}

export const GENSHIN_CLIENT_SCRIPT = String.raw`(function () {
  var copyBtn = document.getElementById('giCopyDiscord');
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(copyBtn.getAttribute('data-copy') || '').then(function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = 'Скопировано ✓';
        setTimeout(function () { copyBtn.textContent = old; }, 1600);
      });
    });
  }
  var dataEl = document.getElementById('giCharsData');
  var stage = document.getElementById('giStage');
  var coach = document.getElementById('giCoachBody');
  if (!dataEl || !stage) return;
  var chars = JSON.parse(dataEl.textContent || '[]');
  if (!chars.length) return;
  var gCols = { SSS: '#ffdc5e', SS: '#ff9f43', S: '#c8ff2e', A: '#5eead4', B: '#60a5fa', C: '#cbd5e1', D: '#ef6c66' };
  var cvMode = 'sub';
  var cvModes = [
    ['sub', 'Сабстаты'],
    ['circ', '+ Корона'],
    ['full', 'Весь персонаж'],
  ];
  var ns = 'http://www.w3.org/2000/svg';
  function cvValueFor(c, mode) {
    if (mode === 'circ') return typeof c.totalCvWithCirclet === 'number' ? c.totalCvWithCirclet : c.totalCv;
    if (mode === 'full') return typeof c.totalCvFull === 'number' ? c.totalCvFull : c.stats.critRate * 2 + c.stats.critDmg;
    return c.totalCv;
  }
  function el(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = String(txt);
    return d;
  }
  function sn(tag, attrs, txt) {
    var d = document.createElementNS(ns, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { d.setAttribute(k, String(attrs[k])); });
    if (txt != null) d.textContent = String(txt);
    return d;
  }
  function fmt(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }

  function buildRadar(axes, color) {
    var svg = sn('svg', { class: 'radar-svg', viewBox: '0 0 240 166', role: 'img', 'aria-label': 'Радар качества билда' });
    var cx = 120, cy = 83, mr = 50, n = axes.length;
    function pt(i, r) {
      var a = -Math.PI / 2 + (i * Math.PI * 2) / n;
      return [cx + Math.cos(a) * mr * r, cy + Math.sin(a) * mr * r];
    }
    [0.33, 0.66, 1].forEach(function (r) {
      svg.appendChild(sn('polygon', { points: axes.map(function (_, i) { return pt(i, r).map(function (v) { return v.toFixed(1); }).join(','); }).join(' '), fill: 'none', stroke: 'rgba(255,255,255,' + (r === 1 ? '0.2' : '0.08') + ')' }));
    });
    axes.forEach(function (_, i) {
      var p = pt(i, 1);
      svg.appendChild(sn('line', { x1: cx, y1: cy, x2: p[0].toFixed(1), y2: p[1].toFixed(1), stroke: 'rgba(255,255,255,0.08)' }));
    });
    var poly = axes.map(function (ax, i) { return pt(i, ax.score / 100).map(function (v) { return v.toFixed(1); }).join(','); }).join(' ');
    svg.appendChild(sn('polygon', { points: poly, fill: color, 'fill-opacity': '0.26', stroke: color, 'stroke-width': '2', 'stroke-linejoin': 'round' }));
    axes.forEach(function (ax, i) {
      var p = pt(i, 1.32);
      var anc = Math.abs(p[0] - cx) < 8 ? 'middle' : p[0] > cx ? 'start' : 'end';
      svg.appendChild(sn('text', { x: p[0].toFixed(1), y: (p[1] + 3).toFixed(1), 'text-anchor': anc, class: 'rad-lbl' }, ax.label));
    });
    return svg;
  }

  function buildRing(score, grade, color) {
    var svg = sn('svg', { width: '74', height: '74', viewBox: '0 0 74 74' });
    var r = 30, circ = 2 * Math.PI * r;
    svg.appendChild(sn('circle', { cx: '37', cy: '37', r: r, fill: 'none', stroke: 'rgba(255,255,255,0.1)', 'stroke-width': '6' }));
    svg.appendChild(sn('circle', { cx: '37', cy: '37', r: r, fill: 'none', stroke: color, 'stroke-width': '6', 'stroke-linecap': 'round', 'stroke-dasharray': ((score / 100) * circ).toFixed(1) + ' ' + circ.toFixed(1), transform: 'rotate(-90 37 37)' }));
    var gt = sn('text', { x: '37', y: '39', 'text-anchor': 'middle', fill: color, 'font-size': grade.length > 2 ? '14' : '17', 'font-weight': '700', 'font-family': 'Unbounded,sans-serif' }, grade);
    var st = sn('text', { x: '37', y: '53', 'text-anchor': 'middle', fill: 'rgba(244,240,232,0.72)', 'font-size': '9.5', 'font-family': 'JetBrains Mono,monospace' }, score + '/100');
    svg.appendChild(gt); svg.appendChild(st);
    return svg;
  }

  function render(idx) {
    var c = chars[idx] || chars[0];
    var root = document.documentElement.style;
    root.setProperty('--el', c.element.color);
    root.setProperty('--glow', c.element.glow);
    root.setProperty('--soft', c.element.soft);
    document.querySelectorAll('[data-gi-idx]').forEach(function (b) {
      b.classList.toggle('active', Number(b.getAttribute('data-gi-idx')) === idx);
    });
    clear(stage);

    /* Left: full-body gacha art */
    var art = el('div', 'st-art');
    art.appendChild(el('div', 'st-ring'));
    if (c.splashUrl || c.iconUrl) {
      var img = document.createElement('img');
      img.className = 'st-splash';
      img.src = c.splashUrl || c.iconUrl;
      img.alt = c.name;
      img.addEventListener('error', function () {
        if (c.iconUrl && img.src !== c.iconUrl) img.src = c.iconUrl;
      });
      art.appendChild(img);
    }
    art.appendChild(el('div', 'st-vignette'));

    var head = el('div', 'st-head');
    head.appendChild(el('span', 'st-el-tag', c.element.label + ' · ' + c.scalingLabel));
    head.appendChild(el('h2', 'st-title', c.name));
    var lvl = el('div', 'st-lvl');
    lvl.appendChild(el('span', 'st-stars', c.rarity === 5 ? '★★★★★' : '★★★★'));
    lvl.appendChild(document.createTextNode('Ур. ' + c.level + '/' + c.maxLevel + ' · C' + c.constellationsUnlocked + ' · ❤ ' + c.friendship));
    head.appendChild(lvl);
    art.appendChild(head);

    var cRail = el('div', 'const-rail');
    c.constellations.forEach(function (co) {
      var orb = el('span', 'c-orb' + (co.unlocked ? '' : ' locked'));
      orb.title = 'Созвездие C' + co.index + (co.unlocked ? ' (открыто)' : ' (закрыто)');
      if (co.iconUrl) {
        var ci = document.createElement('img');
        ci.src = co.iconUrl; ci.alt = 'C' + co.index; ci.loading = 'lazy';
        orb.appendChild(ci);
      } else orb.textContent = 'C' + co.index;
      cRail.appendChild(orb);
    });
    art.appendChild(cRail);

    var foot = el('div', 'st-foot');
    var tRow = el('div', 'tal-row');
    c.talents.forEach(function (tl, ti) {
      var orb = el('span', 'tal-orb' + (tl.crowned ? ' crowned' : ''));
      orb.title = ['Обычная атака', 'Элемент. навык', 'Взрыв стихии'][ti] + ': ' + tl.base + (tl.extra > 0 ? ' (+' + tl.extra + ')' : '');
      if (tl.iconUrl) {
        var imgT = document.createElement('img');
        imgT.src = tl.iconUrl; imgT.alt = ''; imgT.loading = 'lazy';
        orb.appendChild(imgT);
      }
      if (tl.crowned) orb.appendChild(el('span', 'tal-crown', '♛'));
      orb.appendChild(el('span', 'tal-lv' + (tl.extra > 0 ? ' boost' : ''), tl.total));
      tRow.appendChild(orb);
    });
    foot.appendChild(tRow);
    art.appendChild(foot);
    stage.appendChild(art);

    /* Center: weapon, stats, sets, build score & radar */
    var mid = el('div', 'st-mid');
    if (c.weapon) {
      var wc = el('div', 'weap-card');
      var wic = el('span', 'weap-ic ' + (c.weapon.rarity === 5 ? 'r5' : 'r4'));
      if (c.weapon.iconUrl) {
        var wi = document.createElement('img');
        wi.src = c.weapon.iconUrl; wi.alt = c.weapon.name;
        wi.addEventListener('error', function () {
          if (c.weapon.fallbackIconUrl && wi.src !== c.weapon.fallbackIconUrl) wi.src = c.weapon.fallbackIconUrl;
        });
        wic.appendChild(wi);
      }
      var wm = el('div', 'weap-meta');
      wm.appendChild(el('b', '', c.weapon.name));
      var wp = el('div', 'weap-pills');
      wp.appendChild(el('span', 'wpill ref', 'R' + c.weapon.refinement));
      wp.appendChild(el('span', 'wpill', 'Ур. ' + c.weapon.level + '/' + c.weapon.maxLevel));
      wp.appendChild(el('span', 'wpill', 'АТК ' + c.weapon.baseAtk));
      if (c.weapon.subLabel && c.weapon.subText) wp.appendChild(el('span', 'wpill', c.weapon.subLabel + ' ' + c.weapon.subText));
      wm.appendChild(wp);
      wc.appendChild(wic); wc.appendChild(wm);
      mid.appendChild(wc);
    }

    var sl = el('div', 'stat-list');
    var s = c.stats;
    var statRows = [
      ['Макс. HP', fmt(s.hp), fmt(s.baseHp) + ' +' + fmt(Math.max(0, s.hp - s.baseHp))],
      ['Сила атаки', fmt(s.atk), fmt(s.baseAtk) + ' +' + fmt(Math.max(0, s.atk - s.baseAtk))],
      ['Защита', fmt(s.def), fmt(s.baseDef) + ' +' + fmt(Math.max(0, s.def - s.baseDef))],
      ['Мастерство стихий', fmt(s.em), ''],
      ['Шанс крит. попадания', s.critRate.toFixed(1) + '%', ''],
      ['Крит. урон', s.critDmg.toFixed(1) + '%', 'КШ:КУ ' + c.advice.critRatioText],
      ['Общая крит-масса', (typeof c.totalCvFull === 'number' ? c.totalCvFull : (s.critRate * 2 + s.critDmg)).toFixed(1) + ' CV', 'саб. ' + c.totalCv.toFixed(1) + ' · +кор. ' + (typeof c.totalCvWithCirclet === 'number' ? c.totalCvWithCirclet : c.totalCv).toFixed(1)],
      ['Восст. энергии', s.er.toFixed(1) + '%', ''],
    ];
    if (s.dmgBonus > 0) statRows.push([s.dmgBonusLabel, s.dmgBonus.toFixed(1) + '%', '']);
    if (s.healBonus > 0) statRows.push(['Бонус лечения', s.healBonus.toFixed(1) + '%', '']);
    statRows.forEach(function (sr) {
      var row = el('div', 'srow');
      row.appendChild(el('span', '', sr[0]));
      var bv = el('b', '', sr[1]);
      if (sr[2]) bv.appendChild(el('small', '', sr[2]));
      row.appendChild(bv);
      sl.appendChild(row);
    });
    mid.appendChild(sl);

    if (c.sets.length) {
      var setsR = el('div', 'sets-row');
      c.sets.forEach(function (st) {
        setsR.appendChild(el('span', 'set-pill', '×' + st.count + ' ' + st.name));
      });
      mid.appendChild(setsR);
    }

    var sb = el('div', 'score-box');
    var gc = gCols[c.buildGrade] || '#c8ff2e';
    var ringCol = el('div');
    ringCol.style.textAlign = 'center';
    ringCol.appendChild(buildRing(c.buildScore, c.buildGrade, gc));
    var ringCv = el('div', 'ph-sub', cvValueFor(c, cvMode).toFixed(1) + ' CV');
    ringCol.appendChild(ringCv);
    sb.appendChild(ringCol);
    sb.appendChild(buildRadar(c.radar, c.element.color));

    var cvBar = el('div', 'cv-bar');
    var cvReadout = el('div', 'cv-readout');
    cvReadout.setAttribute('data-cv-readout', '');
    var cvSeg = el('div', 'cv-seg');
    cvSeg.setAttribute('role', 'group');
    cvSeg.setAttribute('aria-label', 'Режим отображения CV');
    var cvBtns = [];
    function syncCv() {
      var val = cvValueFor(c, cvMode);
      var suffix = c.exactRollCv && cvMode !== 'full' ? ' · точные роллы' : '';
      ringCv.textContent = val.toFixed(1) + ' CV';
      cvReadout.textContent = val.toFixed(1) + ' CV' + suffix;
      cvBtns.forEach(function (btn) {
        var on = btn.getAttribute('data-cv-mode') === cvMode;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    cvModes.forEach(function (pair) {
      var b = el('button', 'cv-btn', pair[1]);
      b.type = 'button';
      b.setAttribute('data-cv-mode', pair[0]);
      b.addEventListener('click', function () {
        cvMode = pair[0];
        syncCv();
      });
      cvBtns.push(b);
      cvSeg.appendChild(b);
    });
    syncCv();
    cvBar.appendChild(cvReadout);
    cvBar.appendChild(cvSeg);
    sb.appendChild(cvBar);
    mid.appendChild(sb);
    stage.appendChild(mid);

    /* Right: 5 artifact cards */
    var arts = el('div', 'st-arts');
    var weakShort = c.advice.weakestSlot ? c.advice.weakestSlot.short : '';
    if (!c.artifacts.length) {
      arts.appendChild(el('div', 'empty-box', 'Артефакты не надеты.'));
    }
    c.artifacts.forEach(function (ar) {
      var card = el('article', 'art-card' + (ar.slotShort === weakShort && c.artifacts.length >= 4 && (ar.grade === 'D' || ar.grade === 'C' || ar.grade === 'B') ? ' weak' : ''));
      card.title = ar.slotLabel + ' · ' + ar.setName + ' · RV ' + ar.rvPct + '%';
      var ic = el('span', 'art-ic');
      if (ar.iconUrl) {
        var ai = document.createElement('img');
        ai.src = ar.iconUrl; ai.alt = ar.slotShort; ai.loading = 'lazy';
        ic.appendChild(ai);
      }
      ic.appendChild(el('span', 'art-lv', '+' + ar.level));
      var body = el('div');
      var top = el('div', 'art-top');
      var mn = el('div', 'art-main');
      mn.appendChild(el('span', '', ar.mainLabel));
      mn.appendChild(el('b', '', ar.mainText));
      var bg = el('div', 'art-badge');
      bg.appendChild(el('span', '', ar.cv.toFixed(1) + ' CV'));
      var gp = el('span', 'g-pill', ar.grade);
      gp.style.color = gCols[ar.grade] || '#cbd5e1';
      bg.appendChild(gp);
      top.appendChild(mn); top.appendChild(bg);
      body.appendChild(top);

      var subs = el('div', 'art-subs');
      ar.substats.forEach(function (sub) {
        subs.appendChild(el('span', sub.tier, sub.label + ' +' + sub.text));
      });
      body.appendChild(subs);
      var rvb = el('div', 'rv-bar');
      var rvi = document.createElement('i');
      rvi.style.width = Math.min(100, Math.round((ar.rvPct / 650) * 100)) + '%';
      rvb.appendChild(rvi);
      body.appendChild(rvb);
      card.appendChild(ic); card.appendChild(body);
      arts.appendChild(card);
    });
    var stageUid = stage.getAttribute('data-uid');
    if (stageUid) {
      var actRow = el('div', 'nav-row');
      actRow.style.marginTop = '0.35rem';
      var pngLink = el('a', 'chip', '🖼 Карточка PNG');
      pngLink.href = '/genshin/player/' + encodeURIComponent(stageUid) + '/char/' + c.avatarId + '.png';
      pngLink.target = '_blank';
      pngLink.rel = 'noopener';
      var bldLink = el('a', 'chip', '🧩 В конструктор');
      bldLink.href = '/genshin/builder/' + encodeURIComponent(stageUid) + '?char=' + c.avatarId;
      actRow.appendChild(pngLink);
      actRow.appendChild(bldLink);
      arts.appendChild(actRow);
    }
    stage.appendChild(arts);

    /* Build coach panel */
    if (coach) {
      clear(coach);
      var leftC = el('div');
      leftC.appendChild(el('p', 'coach-sum', c.advice.summary));
      var tUl = el('ul', 'tip-list');
      if (c.advice.tips.length) {
        c.advice.tips.forEach(function (tp) { tUl.appendChild(el('li', '', '→ ' + tp)); });
      } else {
        tUl.appendChild(el('li', 'good', '✓ Явных просадок не найдено — сбалансированная сборка.'));
      }
      leftC.appendChild(tUl);
      var rightC = el('div');
      var gUl = el('ul', 'tip-list');
      c.advice.strengths.forEach(function (st) { gUl.appendChild(el('li', 'good', '✦ ' + st)); });
      if (c.advice.weakestSlot) {
        gUl.appendChild(el('li', '', 'Цель перефарма: ' + c.advice.weakestSlot.short + ' (' + c.advice.weakestSlot.cv.toFixed(1) + ' CV · RV ' + c.advice.weakestSlot.rvPct + '% · ' + c.advice.weakestSlot.grade + ')'));
      }
      gUl.appendChild(el('li', '', 'Баланс критов КШ:КУ — ' + c.advice.critRatioText + ' · ср. RV артефактов ' + c.avgRvPct + '%'));
      rightC.appendChild(gUl);
      coach.appendChild(leftC); coach.appendChild(rightC);
    }
  }

  document.querySelectorAll('[data-gi-idx]').forEach(function (btn) {
    btn.addEventListener('click', function () { render(Number(btn.getAttribute('data-gi-idx')) || 0); });
  });
  render(0);
})();`;

export function renderGenshinStatsPage(options: {
  query?: string;
  result?: { card: GenshinPlayerCard; cached: boolean; stale: boolean; storedAt: string } | null;
  error?: string | null;
  publicBaseUrl?: string;
}): string {
  const card = options.result?.card ?? null;
  const query = options.query ?? card?.uid ?? '';
  const leadEl = card?.bestCharacter?.element ?? card?.characters[0]?.element;
  const elementStyle = leadEl ? `--el:${leadEl.color};--glow:${leadEl.glow};--soft:${leadEl.soft}` : undefined;
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');

  const ogTags = card
    ? `<meta property="og:type" content="profile">
<meta property="og:title" content="${escape(`${card.nickname} · AR ${card.ar}${card.abyssLabel ? ` · Бездна ${card.abyssLabel}` : ''} — Genshin`)}">
<meta property="og:description" content="${escape(`${card.bestCharacter ? `Топ-билд: ${card.bestCharacter.name} (${card.bestCharacter.buildGrade}, ${card.bestCharacter.totalCv.toFixed(1)} CV) · ` : ''}Ачивок: ${card.achievements} · Ср. CV: ${card.avgCv.toFixed(1)}`)}">
<meta property="og:image" content="${escape(`${baseUrl}/genshin/player/${card.uid}/card.png`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`
    : '';

  let body = `<p class="eyebrow">Enka.Network · Витрина и разбор билдов</p>
${card ? '' : '<h1>Статистика Genshin Impact</h1>'}
<form class="search-bar" action="/genshin/player" method="get">
  <input type="search" name="q" value="${escape(query)}" placeholder="UID из 9–10 цифр (например, 700378769)" inputmode="numeric" pattern="[0-9\\s]{9,12}" required>
  <button type="submit">Открыть витрину →</button>
</form>
<p class="search-help">В игре включи «Показать детали персонажа» на стенде профиля · Кэш SWR: от 3 мин · Enka.Network</p>`;

  if (options.error) body += `<div class="notice">${escape(options.error)}</div>`;
  if (!card && !options.error) {
    body += `<div class="panel"><div class="empty-box">Введи UID игрока Genshin Impact — загрузим полноростовые арты персонажей, созвездия, таланты, оружие, артефакты с подсчётом <b>CV / RV</b>, грейдом <b>D–SSS</b>, 6-осевым радаром и разбором слабых слотов.</div></div>`;
    return giShell('Статистика игроков Genshin Impact', 'player', body);
  }

  let script = '';
  if (card && options.result) {
    const cacheTxt = options.result.stale
      ? `кэш обновляется · ${fmtClock(options.result.storedAt)}`
      : options.result.cached
        ? `из кэша · ${fmtClock(options.result.storedAt)}`
        : `обновлено · ${fmtClock(options.result.storedAt)}`;
    const discordCopy = [
      `**${card.nickname}** — Genshin Impact (${card.region}) · AR **${card.ar}** / WL ${card.worldLevel}`,
      `${card.abyssLabel ? `Бездна: **${card.abyssLabel}** · ` : ''}${card.theaterLabel ? `Театр: **${card.theaterLabel}** · ` : ''}Ачивки: **${card.achievements}**`,
      card.bestCharacter
        ? `Лучший билд: **${card.bestCharacter.name}** (${card.bestCharacter.buildGrade}, арт. ${card.bestCharacter.totalCv.toFixed(1)} / общ. ${card.bestCharacter.totalCvFull.toFixed(1)} CV) · Ср. CV: **${card.avgCv.toFixed(1)}** (общ. **${card.avgCvFull.toFixed(1)}**)`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    body += `<section class="profile-banner">
  ${card.namecardUrl ? `<div class="pb-bg" style="background-image:url('${escape(card.namecardUrl)}')"></div>` : ''}
  <div class="pb-scrim"></div>
  <div class="pb-left">
    <div class="pb-av">${card.avatarUrl ? `<img src="${escape(card.avatarUrl)}" alt="${escape(card.nickname)}">` : ''}</div>
    <div>
      <h1>${escape(card.nickname)}</h1>
      ${card.signature ? `<p class="pb-sig">«${escape(card.signature)}»</p>` : ''}
      <div class="pb-meta">
        <span>UID <b>${escape(card.uid)}</b></span>
        <span>Регион <b>${escape(card.region)}</b></span>
        <span>AR <b>${card.ar}</b> · WL <b>${card.worldLevel}</b></span>
        <span>${escape(cacheTxt)}</span>
      </div>
    </div>
  </div>
  <div class="pb-right">
    <a class="chip" href="/genshin/dps/${escape(card.uid)}">⚡ Топ DPS</a>
    <a class="chip" href="/genshin/builder/${escape(card.uid)}">🧩 Пачки</a>
    <a class="chip" href="/genshin/abyss/${escape(card.uid)}">⚔ Бездна 2×4</a>
    <a class="chip" href="/genshin/optimizer/${escape(card.uid)}">Смола и эликсир</a>
    <a class="chip" href="/genshin/compare?a=${escape(card.uid)}">⚔ Сравнить</a>
    <button type="button" class="chip" id="giCopyDiscord" data-copy="${escape(discordCopy)}">Для Discord</button>
    <a class="chip hi" href="/genshin/player/${escape(card.uid)}/card.png" target="_blank" rel="noopener">Визитка PNG</a>
    <a class="chip" href="/genshin/player/${escape(card.uid)}?refresh=1">↻ Обновить</a>
  </div>
</section>

<div class="kpi-strip">
  <div class="kpi"><span>Витая Бездна</span><b style="color:var(--gold)">${escape(card.abyssLabel ?? '—')}</b><small>${card.abyssDetail ? `побед ${card.abyssDetail.totalWinTimes}/${card.abyssDetail.totalBattleTimes}` : 'текущий цикл'}</small></div>
  <div class="kpi"><span>Воображариум</span><b style="color:#c48bff">${escape(card.theaterLabel ?? '—')}</b><small>${card.stygianIndex ? `Stygian: ${card.stygianIndex}` : 'театр'}</small></div>
  <div class="kpi"><span>Достижения</span><b>${fmtInt(card.achievements)}</b><small>дружба 10 ур.: ${card.maxFriendship}</small></div>
  <div class="kpi"><span>Средний CV</span><b style="color:var(--el)">${card.avgCv > 0 ? card.avgCv.toFixed(1) : '—'}</b><small>${card.avgCvFull > 0 ? `общий: ${card.avgCvFull.toFixed(1)} CV` : `${card.characters.length} на витрине`}</small></div>
  <div class="kpi"><span>Лучший билд</span><b style="color:${card.bestCharacter ? gradeColor(card.bestCharacter.buildGrade) : 'var(--muted)'}">${escape(card.bestCharacter ? `${card.bestCharacter.buildGrade} · ${card.bestCharacter.totalCv.toFixed(0)}` : '—')}</b><small>${escape(card.bestCharacter?.name ?? 'витрина скрыта')}</small></div>
  <div class="kpi"><span>Короны / 5★</span><b>♛ ${card.totalCrowns}</b><small>5★ на витрине: ${card.fiveStarCount}</small></div>
</div>`;

    if (card.showcaseHidden) {
      const prevs = card.previews
        .map(
          (p) => `<div class="cd-btn" style="--cel:${p.element.color};cursor:default">
  <span class="cd-pic ${p.rarity === 5 ? 'r5' : 'r4'}">${p.iconUrl ? `<img src="${escape(p.iconUrl)}" alt="${escape(p.name)}">` : ''}</span>
  <span class="cd-name">${escape(p.name)}</span>
  <span class="cd-cv">Ур. ${p.level}</span>
</div>`,
        )
        .join('');
      body += `<section class="panel"><div class="empty-box">
        Детали персонажей на витрине этого UID скрыты. В игре: <b>Меню Паймон → Изменить профиль → Стенд персонажей → включи «Показать детали персонажа»</b>, подожди ~2 минуты и нажми «Обновить».
        ${prevs ? `<div class="prev-grid">${prevs}</div>` : ''}
      </div></section>`;
    } else {
      const dock = card.characters
        .map(
          (ch, idx) => `<button type="button" class="cd-btn${idx === 0 ? ' active' : ''}" data-gi-idx="${idx}" style="--cel:${ch.element.color}">
  <span class="cd-pic ${ch.rarity === 5 ? 'r5' : 'r4'}">
    ${ch.iconUrl ? `<img src="${escape(ch.iconUrl)}" alt="${escape(ch.name)}" loading="lazy">` : ''}
    <span class="cd-cons">C${ch.constellationsUnlocked}</span>
    <span class="cd-grade" style="color:${gradeColor(ch.buildGrade)}">${ch.buildGrade}</span>
  </span>
  <span class="cd-name">${escape(ch.name)}</span>
  <span class="cd-cv">${ch.totalCv.toFixed(0)} CV · ${ch.level}</span>
</button>`,
        )
        .join('');

      const peakCv = Math.max(180, ...card.characters.map((c) => c.totalCv));
      const overviewRows = card.characters
        .map(
          (ch, idx) => `<button type="button" class="ov-row" data-gi-idx="${idx}" style="text-align:left">
  <span><b style="color:${ch.element.color}">${escape(ch.name)}</b> <small style="color:var(--faint);font-family:var(--mono)">C${ch.constellationsUnlocked}</small></span>
  <span class="ov-track"><i style="width:${Math.max(4, Math.round((ch.totalCv / peakCv) * 100))}%;background:${ch.element.color}"></i></span>
  <span class="num"><b style="color:${gradeColor(ch.buildGrade)}">${ch.buildGrade}</b> · ${ch.totalCv.toFixed(1)} / <small style="color:var(--muted)">${ch.totalCvFull.toFixed(1)} общ.</small></span>
</button>`,
        )
        .join('');

      body += `<nav class="char-dock" aria-label="Персонажи на витрине">${dock}</nav>
<section id="giStage" class="stage" data-uid="${escape(card.uid)}" aria-live="polite"></section>
<section class="panel">
  <div class="panel-head"><h2>Разбор билда и советы</h2><span class="ph-sub">CV = 2×КШ + КУ (по умолчанию — только сабстаты, как Akasha.cv) · RV — эффективность полезных роллов</span></div>
  <div id="giCoachBody" class="coach-grid"></div>
</section>
<section class="panel">
  <div class="panel-head"><h2>Рейтинг витрины по крит-массе</h2><span class="ph-sub">сабстаты артефактов (Akasha) / общая 2×КШ + КУ</span></div>
  <div class="ov-bars">${overviewRows}</div>
</section>`;

      const payload = JSON.stringify(card.characters).replaceAll('<', '\\u003c');
      script = `<script id="giCharsData" type="application/json">${payload}</script><script>${GENSHIN_CLIENT_SCRIPT}</script>`;
    }

    if (card.abyssDetail && card.abyssDetail.floor12Chambers.length > 0) {
      const ab = card.abyssDetail;
      const rooms = ab.floor12Chambers
        .map(
          (rm) => `<div class="ab-room">
  <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:0.64rem"><b>12-${rm.chamber}</b><span style="color:var(--gold)">${'★'.repeat(rm.stars)}</span></div>
  ${rm.teams
    .map(
      (tm) =>
        `<div class="ab-team">${tm.map((av) => (av.iconUrl ? `<img src="${escape(av.iconUrl)}" alt="${escape(av.name)}" title="${escape(av.name)}" loading="lazy">` : `<span>${escape(av.name)}</span>`)).join('')}</div>`,
    )
    .join('')}
</div>`,
        )
        .join('');
      const strike = ab.strongestStrike ? ` · макс. удар: ${ab.strongestStrike.name} (${fmtInt(ab.strongestStrike.value)})` : '';
      body += `<section class="panel">
  <div class="panel-head"><h2>Витая Бездна · 12 этаж (HoYoLAB)</h2><span class="ph-sub">★${ab.totalStars}/36 · боёв ${ab.totalBattleTimes}${escape(strike)}</span></div>
  <div class="abyss-grid">${rooms}</div>
</section>`;
    }
  }

  return giShell(card ? `${card.nickname} — Genshin Impact` : 'Статистика Genshin Impact', 'player', body, {
    ogTags,
    ...(elementStyle ? { elementStyle } : {}),
    script,
  });
}

export function renderGenshinComparePage(options: {
  queryA?: string;
  queryB?: string;
  cardA?: GenshinPlayerCard | null;
  cardB?: GenshinPlayerCard | null;
  report?: GenshinCompareReport | null;
  error?: string | null;
}): string {
  const qa = options.queryA ?? options.cardA?.uid ?? '';
  const qb = options.queryB ?? options.cardB?.uid ?? '';
  const { cardA, cardB, report } = options;

  let body = `<p class="eyebrow">Genshin Impact · Дуэль аккаунтов 1v1</p>
<h1>Сравнение UID</h1>
<form class="dual-form" action="/genshin/compare" method="get">
  <input type="search" name="a" value="${escape(qa)}" placeholder="UID игрока A (9–10 цифр)" required>
  <a class="swap-btn" href="/genshin/compare?a=${encodeURIComponent(qb)}&b=${encodeURIComponent(qa)}" title="Поменять местами">⇄</a>
  <input type="search" name="b" value="${escape(qb)}" placeholder="UID игрока B (9–10 цифр)" required>
  <button class="go-btn" type="submit">Сравнить →</button>
</form>`;

  if (options.error) body += `<div class="notice">${escape(options.error)}</div>`;
  if (!cardA || !cardB || !report) {
    if (!options.error) body += '<div class="panel"><div class="empty-box">Введи два UID Genshin Impact — сравним прогресс, Бездну, средний CV и общих персонажей на витринах.</div></div>';
    return giShell('Сравнение Genshin 1v1', 'compare', body);
  }

  const tug = report.rows
    .map(
      (r) => `<div>
  <div class="tug-top">
    <span style="color:${r.winner === 'a' ? '#f5c451' : 'inherit'};font-weight:${r.winner === 'a' ? '700' : '400'}">${escape(r.textA)}</span>
    <span class="lbl">${escape(r.label)}</span>
    <span class="vb" style="color:${r.winner === 'b' ? '#4fc3ff' : 'inherit'};font-weight:${r.winner === 'b' ? '700' : '400'}">${escape(r.textB)}</span>
  </div>
  <div class="tug-bars">
    <div class="tug-track l"><i style="width:${r.pctA}%;background:#f5c451;border-radius:999px"></i></div>
    <div class="tug-track"><i style="width:${r.pctB}%;background:#4fc3ff;border-radius:999px"></i></div>
  </div>
</div>`,
    )
    .join('');

  const shared = report.shared.length
    ? `<div class="scroll-x"><table>
  <thead><tr><th>Персонаж</th><th>${escape(cardA.nickname)}</th><th class="num">CV / КШ:КУ</th><th class="num">Грейд A</th><th class="num">Грейд B</th><th class="num">CV / КШ:КУ</th><th>${escape(cardB.nickname)}</th></tr></thead>
  <tbody>${report.shared
    .map(
      (s) => `<tr>
    <td><b style="color:${s.elementColor}">${escape(s.name)}</b></td>
    <td>C${s.a.cons} · ${escape(clip(s.a.weapon, 22))}</td>
    <td class="num">${s.a.cv.toFixed(1)} · ${s.a.cr.toFixed(0)}/${s.a.cd.toFixed(0)}</td>
    <td class="num"><b style="color:${gradeColor(s.a.grade)}">${s.a.grade}</b></td>
    <td class="num"><b style="color:${gradeColor(s.b.grade)}">${s.b.grade}</b></td>
    <td class="num">${s.b.cv.toFixed(1)} · ${s.b.cr.toFixed(0)}/${s.b.cd.toFixed(0)}</td>
    <td>C${s.b.cons} · ${escape(clip(s.b.weapon, 22))}</td>
  </tr>`,
    )
    .join('')}</tbody>
</table></div>`
    : '<div class="empty-box">На витринах нет одинаковых персонажей.</div>';

  body += `<section class="duel-banner">
  <a class="db-side" href="/genshin/player/${escape(cardA.uid)}"><div class="pb-av" style="width:58px;height:58px;border-color:#f5c451">${cardA.avatarUrl ? `<img src="${escape(cardA.avatarUrl)}" alt="">` : ''}</div><div><b style="color:#f5c451">${escape(cardA.nickname)}</b><span>AR ${cardA.ar} · UID ${escape(cardA.uid)}</span></div></a>
  <div><div class="db-score"><span style="color:#f5c451">${report.winsA}</span> : <span style="color:#4fc3ff">${report.winsB}</span></div><div class="ph-sub" style="text-align:center">${escape(report.verdict)}</div></div>
  <a class="db-side b" href="/genshin/player/${escape(cardB.uid)}"><div class="pb-av" style="width:58px;height:58px;border-color:#4fc3ff">${cardB.avatarUrl ? `<img src="${escape(cardB.avatarUrl)}" alt="">` : ''}</div><div><b style="color:#4fc3ff">${escape(cardB.nickname)}</b><span>AR ${cardB.ar} · UID ${escape(cardB.uid)}</span></div></a>
</section>
<section class="panel"><div class="panel-head"><h2>Сравнение показателей</h2><span class="ph-sub">ничьих: ${report.ties}</span></div><div class="tug-list">${tug}</div></section>
<section class="panel"><div class="panel-head"><h2>Общие персонажи на витрине</h2><span class="ph-sub">${report.shared.length} пересечений</span></div>${shared}</section>`;

  return giShell(`${cardA.nickname} vs ${cardB.nickname} — Genshin`, 'compare', body);
}

export const GENSHIN_CLUB_SCRIPT = String.raw`(function () {
  var tbody = document.getElementById('giClubBody');
  if (!tbody) return;
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
  var key = 'abyss', dir = -1;
  document.querySelectorAll('th[data-gsort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-gsort') || 'abyss';
      if (key === k) dir = -dir; else { key = k; dir = -1; }
      document.querySelectorAll('th[data-gsort]').forEach(function (h) { h.classList.toggle('on', h === th); });
      rows.sort(function (a, b) { return (parseFloat(a.getAttribute('data-' + key) || '0') - parseFloat(b.getAttribute('data-' + key) || '0')) * dir; });
      rows.forEach(function (tr) { tbody.appendChild(tr); });
    });
  });
  function fmtN(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  var bBody = document.getElementById('giBuildsBody');
  var bBtns = Array.prototype.slice.call(document.querySelectorAll('[data-gbflt]'));
  var bSigBtns = Array.prototype.slice.call(document.querySelectorAll('[data-gbsig]'));
  var bDpsTh = document.getElementById('giBuildsDpsTh');
  var bEmpty = document.getElementById('giBuildsEmpty');
  if (bBody && bBtns.length) {
    var bRows = Array.prototype.slice.call(bBody.querySelectorAll('tr'));
    var curMode = 'abs', curSig = 'all';
    function applyBFlt() {
      bBtns.forEach(function (btn) { btn.classList.toggle('active', btn.getAttribute('data-gbflt') === curMode); });
      bSigBtns.forEach(function (btn) { btn.classList.toggle('active', btn.getAttribute('data-gbsig') === curSig); });
      if (bDpsTh) {
        bDpsTh.textContent = curMode === 'fair' ? 'Честный C0 DPS' : curMode === 'bench' ? 'Эталон + C DPS' : 'Абс. DPS';
      }
      var list = bRows.filter(function (tr) {
        var sc = tr.getAttribute('data-sc') || 'atk';
        var sig = tr.getAttribute('data-sig') === '1';
        if (curMode === 'crit' && sc === 'em') return false;
        if (curMode === 'em' && sc !== 'em') return false;
        if (curSig === 'sig' && !sig) return false;
        if (curSig === 'nosig' && sig) return false;
        return true;
      });
      var attrMap = { abs: 'data-abs', fair: 'data-fair', bench: 'data-bench', crit: 'data-cv', fullcv: 'data-fullcv', score: 'data-score', em: 'data-score' };
      var attr = attrMap[curMode] || 'data-abs';
      var dpsAttr = curMode === 'fair' ? 'data-fair' : curMode === 'bench' ? 'data-bench' : 'data-abs';
      var teamAttr = curMode === 'abs' || curMode === 'score' || curMode === 'crit' || curMode === 'fullcv' || curMode === 'em' ? 'data-ateam' : 'data-bteam';
      list.sort(function (a, b) {
        return (parseFloat(b.getAttribute(attr) || '0') - parseFloat(a.getAttribute(attr) || '0')) || (parseFloat(b.getAttribute('data-cv') || '0') - parseFloat(a.getAttribute('data-cv') || '0'));
      });
      var shown = new Set(list.slice(0, 15));
      bRows.forEach(function (tr) { tr.hidden = !shown.has(tr); });
      list.slice(0, 15).forEach(function (tr, idx) {
        var numCell = tr.querySelector('td.num');
        if (numCell) numCell.textContent = String(idx + 1);
        var dpsCell = tr.querySelector('[data-dps-val]');
        var teamEl = tr.querySelector('[data-team-val]');
        var dv = parseFloat(tr.getAttribute(dpsAttr) || '0');
        if (dpsCell) dpsCell.textContent = dv > 0 ? fmtN(dv) + '/с' : '—';
        if (teamEl) teamEl.textContent = tr.getAttribute(teamAttr) || '';
        bBody.appendChild(tr);
      });
      if (bEmpty) bEmpty.hidden = list.length > 0;
    }
    bBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { curMode = btn.getAttribute('data-gbflt') || 'abs'; applyBFlt(); });
    });
    bSigBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { curSig = btn.getAttribute('data-gbsig') || 'all'; applyBFlt(); });
    });
    applyBFlt();
  }
  var aBody = document.getElementById('giArtsBody');
  var aSlotBtns = Array.prototype.slice.call(document.querySelectorAll('[data-gaslot]'));
  var aSortBtns = Array.prototype.slice.call(document.querySelectorAll('[data-gasort]'));
  if (aBody) {
    var aRows = Array.prototype.slice.call(aBody.querySelectorAll('tr'));
    var curSlot = 'all', curSort = 'cv';
    function applyArts() {
      aSlotBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-gaslot') === curSlot); });
      aSortBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-gasort') === curSort); });
      var list = aRows.filter(function (tr) { return curSlot === 'all' || tr.getAttribute('data-slot') === curSlot; });
      var keyAttr = curSort === 'rv' ? 'data-rv' : 'data-cv';
      var secAttr = curSort === 'rv' ? 'data-cv' : 'data-rv';
      list.sort(function (a, b) {
        return (parseFloat(b.getAttribute(keyAttr) || '0') - parseFloat(a.getAttribute(keyAttr) || '0')) || (parseFloat(b.getAttribute(secAttr) || '0') - parseFloat(a.getAttribute(secAttr) || '0'));
      });
      var shown = new Set(list.slice(0, 15));
      aRows.forEach(function (tr) { tr.hidden = !shown.has(tr); });
      list.slice(0, 15).forEach(function (tr, idx) {
        var numCell = tr.querySelector('td.num');
        if (numCell) numCell.textContent = String(idx + 1);
        aBody.appendChild(tr);
      });
    }
    aSlotBtns.forEach(function (b) { b.addEventListener('click', function () { curSlot = b.getAttribute('data-gaslot') || 'all'; applyArts(); }); });
    aSortBtns.forEach(function (b) { b.addEventListener('click', function () { curSort = b.getAttribute('data-gasort') || 'cv'; applyArts(); }); });
    applyArts();
  }
})();`;

export function renderGenshinClubPage(report: GenshinClubReport): string {
  if (report.memberCount === 0) {
    const body = `<p class="eyebrow">Genshin Impact · Клуб сервера</p>
<h1>Клуб Тейвата</h1>
<div class="panel"><div class="empty-box">Пока никто не подтвердил UID Genshin. Привяжи через <code>/link</code> в Discord — профиль, лучший билд и рейтинг CV появятся здесь автоматически.</div></div>`;
    return giShell('Клуб Genshin Impact', 'club', body);
  }
  const awards = report.awards
    .map(
      (a) => `<a class="award-card" style="--ac:${a.color}" href="/genshin/player/${escape(a.uid)}"><span>${escape(a.icon)} ${escape(a.title)}</span><b>${escape(a.winner)}</b><strong>${escape(a.stat)}</strong><small>${escape(a.note)}</small></a>`,
    )
    .join('');
  const rows = report.members
    .map(
      (m, i) => `<tr data-abyss="${m.abyssSort}" data-ar="${m.ar}" data-ach="${m.achievements}" data-avg="${m.avgCv}" data-best="${m.bestCv}" data-cr="${m.crowns}">
  <td class="num">${i + 1}</td>
  <td><a href="/genshin/player/${escape(m.uid)}"><b>${escape(m.nickname)}</b></a></td>
  <td class="num">${m.ar}</td>
  <td class="num" style="color:var(--gold);font-weight:600">${escape(m.abyssLabel)}</td>
  <td class="num">${escape(m.theaterLabel)}</td>
  <td class="num">${m.avgCv > 0 ? m.avgCv.toFixed(1) : '—'}</td>
  <td>${m.bestCharName ? `<b style="color:${m.bestCharColor}">${escape(m.bestCharName)}</b> · <span style="color:${gradeColor(m.bestCharGrade ?? 'C')}">${m.bestCharGrade}</span> (${m.bestCv.toFixed(0)})` : '—'}</td>
  <td class="num">${fmtInt(m.achievements)}</td>
  <td class="num">♛ ${m.crowns}</td>
</tr>`,
    )
    .join('');
  const builds = report.topBuilds
    .map(
      (b, i) => `<tr data-sc="${escape(b.scaling ?? 'atk')}" data-sig="${b.hasSignature ? '1' : '0'}" data-cv="${b.totalCv}" data-fullcv="${b.totalCvFull ?? b.totalCv}" data-score="${b.buildScore}" data-abs="${b.accountAbsDps ?? 0}" data-fair="${b.fairC0Dps ?? 0}" data-bench="${b.benchmarkAbsDps ?? 0}" data-ateam="${escape(b.accountTeamLabel ?? '')}" data-bteam="${escape(b.benchmarkTeamLabel ?? '')}"${i >= 15 ? ' hidden' : ''}>
  <td class="num">${i + 1}</td>
  <td><a href="/genshin/leaderboard/${b.avatarId}"><b style="color:${b.elementColor}">${escape(b.name)}</b></a> C${b.cons}</td>
  <td><a href="/genshin/dps/${escape(b.uid)}">${escape(b.owner)}</a></td>
  <td>${b.hasSignature ? '<span title="Сигнатурное оружие" style="color:var(--gold)">★</span> ' : ''}${escape(clip(b.weapon, 22))}${b.weaponRefinement ? ` <small style="color:var(--faint)">R${b.weaponRefinement}</small>` : ''}<small data-team-val style="display:block;font-family:var(--mono);font-size:0.56rem;color:var(--faint)">${escape(b.accountTeamLabel ?? '')}</small></td>
  <td class="num" style="color:var(--gold);font-weight:700" data-dps-val>${b.accountAbsDps ? `${fmtInt(b.accountAbsDps)}/с` : '—'}</td>
  <td class="num"><b>${b.totalCv.toFixed(1)}</b>${typeof b.totalCvFull === 'number' ? ` <small style="color:var(--muted)">/ ${b.totalCvFull.toFixed(1)}</small>` : ''}</td>
  <td class="num"><b style="color:${gradeColor(b.buildGrade)}">${b.buildGrade}</b> (${b.buildScore})</td>
</tr>`,
    )
    .join('');
  const artList = report.topArtifacts ?? [];
  const artRows = artList
    .map(
      (a, i) => `<tr data-slot="${escape(a.slotKey)}" data-cv="${a.cv}" data-rv="${a.rvPct}"${i >= 15 ? ' hidden' : ''}>
  <td class="num">${i + 1}</td>
  <td><span style="display:inline-flex;align-items:center;gap:0.45rem">${a.iconUrl ? `<img src="${escape(a.iconUrl)}" alt="" width="26" height="26" style="border-radius:6px;background:rgba(255,255,255,0.06)" loading="lazy">` : ''}<span><b>${escape(a.slotShort)}</b> <small style="color:var(--faint)">${escape(a.mainLabel)} ${escape(a.mainText)}</small><small style="display:block;font-size:0.64rem;color:var(--muted)">${escape(clip(a.setName, 26))}</small></span></span></td>
  <td style="font-family:var(--mono);font-size:0.64rem;color:var(--muted)">${escape(a.subsSummary)}</td>
  <td><a href="/genshin/player/${escape(a.uid)}"><b style="color:${a.elementColor}">${escape(a.charName)}</b></a> <small style="color:var(--faint)">· ${escape(a.owner)}</small></td>
  <td class="num"><b style="color:var(--gold)">${a.cv.toFixed(1)} CV</b>${a.exactCv ? ' <small style="color:var(--faint)">★</small>' : ''}</td>
  <td class="num">${a.rvPct}%</td>
  <td class="num"><b style="color:${gradeColor(a.grade)}">${a.grade}</b></td>
</tr>`,
    )
    .join('');
  const body = `<p class="eyebrow">Genshin Impact · Клуб сервера · ${report.memberCount} игроков</p>
<h1>Клуб Тейвата</h1>
<section class="award-grid">${awards}</section>
<section class="panel">
  <div class="panel-head"><h2>Рейтинг участников</h2><span class="ph-sub">клик по колонке сортирует · подтверждённые UID</span></div>
  <div class="scroll-x"><table>
    <thead><tr><th class="num">#</th><th>Игрок</th><th data-gsort="ar" class="num">AR</th><th data-gsort="abyss" class="num on">Бездна</th><th class="num">Театр</th><th data-gsort="avg" class="num">Ср. CV</th><th data-gsort="best">Лучший билд</th><th data-gsort="ach" class="num">Ачивки</th><th data-gsort="cr" class="num">Короны</th></tr></thead>
    <tbody id="giClubBody">${rows}</tbody>
  </table></div>
</section>
${
  report.topBuilds.length
    ? `<section class="panel"><div class="panel-head"><h2>Топ сборок персонажей сервера</h2><div class="nav-row"><button type="button" class="chip active" data-gbflt="abs">F2P → прем</button><button type="button" class="chip" data-gbflt="fair">Честный C0 · F2P</button><button type="button" class="chip" data-gbflt="bench">Прем-эталон + C</button><button type="button" class="chip" data-gbflt="crit">CV саб.</button><button type="button" class="chip" data-gbflt="fullcv">CV общ.</button><button type="button" class="chip" data-gbflt="em">EM</button><button type="button" class="chip" data-gbflt="score">Оценка</button><span style="width:1px;height:18px;background:var(--line-hi);margin:0 0.15rem"></span><button type="button" class="chip active" data-gbsig="all">Все оруж.</button><button type="button" class="chip" data-gbsig="sig">★ С сигной</button><button type="button" class="chip" data-gbsig="nosig">Без сигны</button></div></div><div class="scroll-x"><table><thead><tr><th class="num">#</th><th>Персонаж</th><th>Владелец</th><th>Оружие и пачка</th><th id="giBuildsDpsTh" class="num">Абс. DPS</th><th class="num">CV (саб./общ.)</th><th class="num">Оценка</th></tr></thead><tbody id="giBuildsBody">${builds}</tbody></table></div><div id="giBuildsEmpty" class="empty-box" hidden>По выбранным фильтрам сборок нет.</div></section>`
    : ''
}${
  artList.length
    ? `<section class="panel"><div class="panel-head"><h2>Топ артефактов сервера</h2><div class="nav-row"><button type="button" class="chip active" data-gaslot="all">Все</button><button type="button" class="chip" data-gaslot="EQUIP_BRACER">Цветок</button><button type="button" class="chip" data-gaslot="EQUIP_NECKLACE">Перо</button><button type="button" class="chip" data-gaslot="EQUIP_SHOES">Часы</button><button type="button" class="chip" data-gaslot="EQUIP_RING">Кубок</button><button type="button" class="chip" data-gaslot="EQUIP_DRESS">Корона</button><button type="button" class="chip active" data-gasort="cv">↓ CV</button><button type="button" class="chip" data-gasort="rv">↓ RV%</button></div></div><div class="scroll-x"><table><thead><tr><th class="num">#</th><th>Артефакт</th><th>Ключевые сабстаты</th><th>Персонаж</th><th class="num">CV</th><th class="num">RV</th><th class="num">Грейд</th></tr></thead><tbody id="giArtsBody">${artRows}</tbody></table></div></section>`
    : ''
}`;
  return giShell('Клуб Genshin Impact', 'club', body, { script: `<script>${GENSHIN_CLUB_SCRIPT}</script>` });
}

/** Векторная визитка Genshin 1200×630 (конвертируется в PNG для Discord `/gistats` и `og:image`). */
export function renderGenshinPlayerCardSvg(card: GenshinPlayerCard): string {
  const best = card.characters[0];
  const elCol = best?.element.color ?? '#f5c451';
  const grade = best?.buildGrade ?? '—';
  const score = best?.buildScore ?? 0;
  const gCol = best ? gradeColor(best.buildGrade) : '#cbd5e1';
  const r = 56;
  const circ = 2 * Math.PI * r;
  const dash = ((score / 100) * circ).toFixed(1);

  const kpis = [
    { label: 'РАНГ / МИР', val: `AR ${card.ar}`, sub: `WL ${card.worldLevel} · ${card.region}`, col: '#f7f4ec' },
    { label: 'ВИТАЯ БЕЗДНА', val: card.abyssLabel ?? '—', sub: card.theaterLabel ?? 'текущий цикл', col: '#f5c451' },
    { label: 'ДОСТИЖЕНИЯ', val: fmtInt(card.achievements), sub: `дружба 10: ${card.maxFriendship}`, col: '#5eead4' },
    { label: 'СРЕДНИЙ CV', val: card.avgCv > 0 ? card.avgCv.toFixed(1) : '—', sub: `${card.characters.length} на витрине`, col: elCol },
    { label: 'КОРОНЫ', val: `${card.totalCrowns}`, sub: `5★ витрины: ${card.fiveStarCount}`, col: '#ffdc5e' },
  ];
  const kpiSvg = kpis
    .map(
      (k, i) => `<g transform="translate(${64 + i * 218},220)">
    <rect width="202" height="114" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.12)"/>
    <text x="20" y="34" fill="rgba(244,240,232,0.5)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13" letter-spacing="1.4">${escape(k.label)}</text>
    <text x="20" y="76" fill="${k.col}" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="31" font-weight="700">${escape(k.val)}</text>
    <text x="20" y="99" fill="rgba(244,240,232,0.58)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13">${escape(clip(k.sub, 20))}</text>
  </g>`,
    )
    .join('');

  const charsSvg = card.characters
    .slice(0, 4)
    .map((ch, i) => {
      const x = 64 + i * 272;
      const bw = Math.max(12, Math.min(216, Math.round((ch.totalCv / 240) * 216)));
      return `<g transform="translate(${x},368)">
    <rect width="256" height="148" rx="16" fill="rgba(255,255,255,0.038)" stroke="${ch.element.color}" stroke-opacity="0.45"/>
    <text x="18" y="34" fill="${ch.element.color}" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="12">${escape(ch.element.label.toUpperCase())} · C${ch.constellationsUnlocked} · LV.${ch.level}</text>
    <text x="18" y="64" fill="#f7f4ec" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="21" font-weight="700">${escape(clip(ch.name, 14))}</text>
    <text x="238" y="64" text-anchor="end" fill="${gradeColor(ch.buildGrade)}" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="20" font-weight="700">${ch.buildGrade}</text>
    <text x="18" y="92" fill="rgba(244,240,232,0.72)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13">${ch.totalCv.toFixed(1)} CV · ${ch.stats.critRate.toFixed(0)}/${ch.stats.critDmg.toFixed(0)}</text>
    <text x="18" y="112" fill="rgba(244,240,232,0.5)" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="12">${escape(clip(ch.weapon?.name ?? '—', 24))}</text>
    <rect x="18" y="126" width="216" height="7" rx="3.5" fill="rgba(255,255,255,0.08)"/>
    <rect x="18" y="126" width="${bw}" height="7" rx="3.5" fill="${ch.element.color}"/>
  </g>`;
    })
    .join('');

  const sub = card.signature
    ? clip(card.signature, 54)
    : best
      ? `Лучший билд: ${best.name} (${best.totalCv.toFixed(1)} CV · ${best.stats.critRate.toFixed(1)}% / ${best.stats.critDmg.toFixed(1)}%)`
      : 'Открой детали персонажей на витрине в игре';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="Карточка Genshin ${escape(card.nickname)}">
  <defs>
    <linearGradient id="gbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1224"/>
      <stop offset="55%" stop-color="#050914"/>
      <stop offset="100%" stop-color="#0d0f20"/>
    </linearGradient>
    <radialGradient id="ge1" cx="15%" cy="12%" r="58%">
      <stop offset="0%" stop-color="${elCol}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${elCol}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ge2" cx="88%" cy="14%" r="48%">
      <stop offset="0%" stop-color="#f5c451" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#f5c451" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#gbg)"/>
  <rect width="1200" height="630" fill="url(#ge1)"/>
  <rect width="1200" height="630" fill="url(#ge2)"/>
  <rect x="28" y="28" width="1144" height="574" rx="28" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="1.5"/>
  <rect x="64" y="64" width="6" height="118" rx="3" fill="${elCol}"/>
  <text x="88" y="88" fill="${elCol}" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="14" letter-spacing="3.2">GENSHIN IMPACT · SHOWCASE CARD</text>
  <text x="88" y="144" fill="#f7f4ec" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="50" font-weight="700">${escape(clip(card.nickname, 20))}</text>
  <text x="88" y="177" fill="rgba(244,240,232,0.68)" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="17">${escape(sub)}</text>
  <g transform="translate(1062,124)">
    <circle r="${r}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" stroke-width="10"/>
    <circle r="${r}" fill="none" stroke="${gCol}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90)"/>
    <text y="7" text-anchor="middle" fill="${gCol}" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="${grade.length > 2 ? '26' : '32'}" font-weight="700">${escape(grade)}</text>
    <text y="29" text-anchor="middle" fill="rgba(244,240,232,0.72)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13">${best ? `${score}/100` : 'UID'}</text>
  </g>
  ${kpiSvg}
  ${charsSvg || '<text x="64" y="450" fill="rgba(244,240,232,0.58)" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="22">Витрина персонажей скрыта — включи «Показать детали персонажа» в профиле игры.</text>'}
  <line x1="64" y1="554" x2="1136" y2="554" stroke="rgba(255,255,255,0.09)"/>
  <text x="64" y="582" fill="rgba(244,240,232,0.45)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="14">vichesuki.bothost.tech · /genshin/player/${escape(card.uid)}</text>
  <text x="1136" y="582" text-anchor="end" fill="rgba(244,240,232,0.45)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="14">Enka.Network · UID ${escape(card.uid)}</text>
</svg>`;
}
