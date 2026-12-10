import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import type {
  CompareReport,
  DeadlockMatchDetail,
  DeadlockMatchPlayerRow,
  DuoComboTip,
  DuoPlanReport,
  MatchDeathBucket,
  MatchGoldBreakdown,
  MetaPageReport,
  MetaTier,
} from './deadlock-meta.js';
import type { DeadlockPlayerCard, DeadlockRadarAxis } from './deadlock-stats.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import { escape } from './render.js';

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&family=Unbounded:wght@400;600;700&display=swap" media="print" onload="this.media='all'">`;

function fmtCompact(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return String(Math.round(v));
}

function fmtDur(sec: number): string {
  if (sec <= 0) return '—';
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function fmtDate(unixSec: number): string {
  if (!unixSec) return '—';
  const d = new Date(unixSec * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function wrTone(wr: number): string {
  if (wr >= 56) return '#b8d94e';
  if (wr >= 50) return '#6ee0c4';
  if (wr >= 45) return '#e8be5a';
  return '#ef6c66';
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function avatar(name: string, url: string | null, cls = 'hic'): string {
  return `<span class="${cls}"><i>${escape(initials(name))}</i>${
    url ? `<img src="${escape(url)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : ''
  }</span>`;
}

const EXTRA_STYLE = `
:root {
  --bg: #03060f;
  --ink: #f6f3eb;
  --muted: rgba(242, 238, 230, 0.65);
  --faint: rgba(242, 238, 230, 0.38);
  --line: rgba(255, 255, 255, 0.1);
  --line-hi: rgba(255, 255, 255, 0.24);
  --card: rgba(8, 13, 24, 0.78);
  --accent: #b8d94e;
  --side-b: #5eb2ff;
  --amber: #f5a623;
  --win: #9be05a;
  --loss: #ef6c66;
  --display: 'Unbounded', 'Segoe UI', system-ui, sans-serif;
  --sans: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; min-height: 100vh; color: var(--ink);
  background:
    radial-gradient(60% 48% at 15% 0%, rgba(184, 217, 78, 0.15), transparent 62%),
    radial-gradient(54% 44% at 86% 4%, rgba(94, 178, 255, 0.16), transparent 62%),
    #03060f;
  font: 400 14px/1.52 var(--sans); -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; cursor: pointer; background: none; border: 0; padding: 0; }
.ambient-gl { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: block; }
.topbar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; flex-wrap: wrap;
  padding: 14px clamp(16px, 3.4vw, 44px);
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.95) 58%, transparent);
  backdrop-filter: blur(16px);
}
.nav-row { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.36rem;
  padding: 0.4rem 0.82rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(9, 14, 25, 0.72);
  font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.08em; color: var(--muted);
  transition: color 0.18s, border-color 0.18s;
}
.chip:hover, .chip.active { color: var(--ink); border-color: var(--accent); }
.chip.hi { background: var(--accent); color: #090c12; border-color: transparent; font-weight: 600; }

.wrap { position: relative; z-index: 5; max-width: 1320px; margin: 0 auto; padding: 10px clamp(14px, 3.2vw, 40px) 84px; }
.eyebrow {
  margin: 0 0 0.42rem; display: inline-flex; align-items: center; gap: 0.55rem;
  font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--accent);
}
.eyebrow::before { content: ''; width: 18px; height: 1px; background: var(--accent); }
h1 { margin: 0; font-family: var(--display); font-weight: 600; font-size: clamp(1.5rem, 3vw, 2.35rem); letter-spacing: -0.04em; line-height: 1.06; }
h2 { margin: 0; font-family: var(--display); font-weight: 600; font-size: 0.9rem; letter-spacing: -0.02em; }

.dual-form {
  margin: 1.15rem 0 1.4rem; display: grid; grid-template-columns: 1fr auto 1fr auto; gap: 0.55rem; align-items: center;
}
.dual-form input {
  width: 100%; padding: 0.74rem 1.08rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--card); color: var(--ink);
  font: inherit; font-size: 0.88rem; backdrop-filter: blur(16px);
}
.dual-form input.a:focus { outline: none; border-color: var(--accent); }
.dual-form input.b:focus { outline: none; border-color: var(--side-b); }
.swap-btn {
  width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--line-hi); background: var(--card); font-size: 0.96rem;
  transition: border-color 0.18s, transform 0.2s;
}
.swap-btn:hover { border-color: var(--accent); transform: rotate(180deg); }
.go-btn {
  padding: 0.74rem 1.38rem; border-radius: 999px; background: var(--ink); color: #080c14;
  font-weight: 600; font-size: 0.82rem; transition: transform 0.18s, filter 0.18s;
}
.go-btn:hover { transform: translateY(-1px); filter: brightness(1.06); }

.notice {
  padding: 0.9rem 1.15rem; border-radius: 14px; margin-bottom: 1.15rem;
  border: 1px solid rgba(239, 108, 102, 0.45); background: rgba(54, 16, 18, 0.52); color: #ffd4d2; font-size: 0.85rem;
}
.panel {
  border-radius: 20px; border: 1px solid var(--line); background: var(--card);
  backdrop-filter: blur(18px); overflow: hidden; margin-top: 0.95rem;
}
.panel-head {
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  padding: 0.88rem 1.18rem; border-bottom: 1px solid var(--line);
}
.ph-sub { font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.seg { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; border: 1px solid var(--line); background: rgba(4,7,14,0.62); }
.seg button { padding: 0.26rem 0.7rem; border-radius: 999px; font-family: var(--mono); font-size: 0.59rem; color: var(--muted); }
.seg button.active { background: var(--ink); color: #080c14; font-weight: 600; }

.hic {
  position: relative; width: 34px; height: 34px; border-radius: 9px; overflow: hidden; flex-shrink: 0;
  background: linear-gradient(135deg, rgba(184,217,78,0.18), rgba(20,28,46,0.92));
  border: 1px solid rgba(255,255,255,0.1); display: inline-flex; align-items: center; justify-content: center;
}
.hic.lg { width: 54px; height: 54px; border-radius: 14px; }
.hic.md { width: 42px; height: 42px; border-radius: 11px; }
.hic.sm { width: 30px; height: 30px; border-radius: 8px; }
.hic i { font-style: normal; font-family: var(--display); font-size: 0.6rem; color: rgba(246,243,235,0.65); }
.hic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.hic img.broken { display: none; }

/* ── Compare 1v1 ─────────────────────────────────────────────────────────────────── */
.duel-banner {
  display: grid; grid-template-columns: 1fr auto 1fr; gap: 1.2rem; align-items: center;
  padding: clamp(18px, 2.5vw, 28px); border-radius: 22px;
  border: 1px solid var(--line-hi);
  background: linear-gradient(90deg, rgba(184,217,78,0.11), rgba(8,13,24,0.88) 42%, rgba(8,13,24,0.88) 58%, rgba(94,178,255,0.12));
}
.db-side { display: flex; align-items: center; gap: 0.9rem; min-width: 0; }
.db-side.b { flex-direction: row-reverse; text-align: right; }
.db-side b { display: block; font-family: var(--display); font-size: clamp(1rem, 2vw, 1.42rem); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.db-side span { display: block; font-family: var(--mono); font-size: 0.62rem; color: var(--muted); }
.db-mid { text-align: center; }
.db-score { font-family: var(--display); font-size: clamp(1.65rem, 3.2vw, 2.5rem); font-weight: 700; letter-spacing: -0.04em; line-height: 1; }
.db-score .ca { color: var(--accent); }
.db-score .cb { color: var(--side-b); }
.db-verdict { margin-top: 0.32rem; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); max-width: 28ch; }

.cmp-grid { display: grid; grid-template-columns: 1fr 1.5fr; gap: 0.95rem; margin-top: 0.95rem; align-items: start; }
.radar-wrap { padding: 0.9rem; display: flex; flex-direction: column; align-items: center; gap: 0.7rem; }
.radar-svg { width: 100%; max-width: 390px; height: auto; overflow: visible; }
.rad-lbl { fill: #f6f3eb; font-family: var(--mono); font-size: 9px; letter-spacing: 0.08em; text-transform: uppercase; }
.leg-row { display: flex; gap: 1.1rem; font-family: var(--mono); font-size: 0.63rem; color: var(--muted); }
.leg-row i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 5px; vertical-align: middle; }

.cats-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.55rem; width: 100%; }
.cat-box { padding: 0.55rem 0.65rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.028); text-align: center; }
.cat-box span { display: block; font-family: var(--mono); font-size: 0.54rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--faint); }
.cat-box b { display: block; margin-top: 0.16rem; font-family: var(--display); font-size: 0.7rem; }

.tug-list { padding: 0.9rem 1.15rem; display: grid; gap: 0.68rem; }
.tug-row { display: grid; gap: 0.24rem; }
.tug-top { display: grid; grid-template-columns: 82px 1fr 82px; align-items: baseline; font-family: var(--mono); font-size: 0.72rem; }
.tug-top .lbl { text-align: center; font-size: 0.6rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
.tug-top .vb { text-align: right; }
.tug-top .win-a { color: var(--accent); font-weight: 700; }
.tug-top .win-b { color: var(--side-b); font-weight: 700; }
.tug-bars { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.tug-track { height: 7px; border-radius: 999px; background: rgba(255,255,255,0.06); overflow: hidden; display: flex; }
.tug-track.l { justify-content: flex-end; }
.tug-track.l i { background: linear-gradient(270deg, #b8d94e, rgba(184,217,78,0.42)); border-radius: 999px; }
.tug-track.r i { background: linear-gradient(90deg, #5eb2ff, rgba(94,178,255,0.42)); border-radius: 999px; }

/* ── Duo synergy ─────────────────────────────────────────────────────────────────── */
.duo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(295px, 1fr)); gap: 0.8rem; padding: 1rem 1.15rem; }
.duo-card {
  padding: 0.92rem 1rem; border-radius: 16px; border: 1px solid var(--line);
  background: rgba(255,255,255,0.03); display: grid; gap: 0.62rem;
}
.duo-pair { display: flex; align-items: center; justify-content: space-between; gap: 0.55rem; }
.duo-h { display: flex; align-items: center; gap: 0.55rem; min-width: 0; flex: 1; }
.duo-h.r { flex-direction: row-reverse; text-align: right; }
.duo-h b { display: block; font-size: 0.84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.duo-h small { display: block; font-family: var(--mono); font-size: 0.57rem; color: var(--muted); }
.duo-plus { font-family: var(--display); font-size: 0.95rem; color: var(--faint); flex-shrink: 0; }
.duo-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
  padding-top: 0.52rem; border-top: 1px solid rgba(255,255,255,0.07);
  font-family: var(--mono); font-size: 0.63rem;
}
.lift { padding: 0.14rem 0.48rem; border-radius: 999px; font-size: 0.58rem; font-weight: 600; }
.lift.up { background: rgba(155,224,90,0.16); color: var(--win); border: 1px solid rgba(155,224,90,0.42); }
.lift.dn { background: rgba(239,108,102,0.14); color: var(--loss); }
.conf-row { display: flex; gap: 0.5rem; flex-wrap: wrap; padding: 0.85rem 1.15rem; }
.conf-pill {
  display: inline-flex; align-items: center; gap: 0.48rem; padding: 0.34rem 0.72rem;
  border-radius: 999px; border: 1px solid rgba(245,166,35,0.42); background: rgba(245,166,35,0.1);
  font-family: var(--mono); font-size: 0.61rem; color: #fbe0a6;
}

/* ── Match breakdown ─────────────────────────────────────────────────────────────── */
.m-banner {
  display: grid; grid-template-columns: 1fr auto 1fr; gap: 1.2rem; align-items: center;
  padding: clamp(18px, 2.6vw, 28px); border-radius: 22px; border: 1px solid var(--line-hi);
  background: linear-gradient(90deg, rgba(245,166,35,0.14), rgba(8,13,24,0.9) 42%, rgba(8,13,24,0.9) 58%, rgba(94,178,255,0.14));
}
.mb-team b { display: block; font-family: var(--display); font-size: clamp(1rem, 2.2vw, 1.48rem); }
.mb-team.amber b { color: var(--amber); }
.mb-team.sapphire { text-align: right; }
.mb-team.sapphire b { color: var(--side-b); }
.mb-team span { display: block; font-family: var(--mono); font-size: 0.64rem; color: var(--muted); margin-top: 0.16rem; }
.win-pill {
  display: inline-block; margin-bottom: 0.3rem; padding: 0.14rem 0.55rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 700;
  background: rgba(155,224,90,0.2); color: var(--win); border: 1px solid rgba(155,224,90,0.48);
}
.mb-score { font-family: var(--display); font-size: clamp(1.7rem, 3.4vw, 2.6rem); font-weight: 700; text-align: center; line-height: 1; }
.mb-meta { margin-top: 0.32rem; text-align: center; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); }
.hl-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.72rem; margin-top: 0.85rem; }
.hl-card { padding: 0.76rem 0.96rem; border-radius: 15px; border: 1px solid var(--line); background: var(--card); border-left: 3px solid var(--hc, var(--accent)); }
.hl-card span { display: block; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--faint); }
.hl-card b { display: block; margin-top: 0.16rem; font-size: 0.86rem; }
.hl-card small { display: block; font-family: var(--mono); font-size: 0.63rem; color: var(--hc, var(--accent)); margin-top: 0.1rem; }

.lead-wrap { position: relative; padding: 0.8rem 1.05rem 0.95rem; }
.lead-svg { width: 100%; height: auto; display: block; }
.ax { fill: rgba(242,238,230,0.42); font-family: var(--mono); font-size: 9.5px; }
.lead-tip {
  position: absolute; top: 14px; left: 16%; pointer-events: none; opacity: 0;
  padding: 0.48rem 0.74rem; border-radius: 11px; background: rgba(5,9,18,0.95);
  border: 1px solid var(--line-hi); font-family: var(--mono); font-size: 0.63rem; transition: opacity 0.14s;
}
.lead-tip.on { opacity: 1; }
.gold-cmp { display: grid; grid-template-columns: 1fr 1fr; gap: 0.95rem; margin-top: 0.9rem; }
.g-body { padding: 0.85rem 1.12rem; display: grid; gap: 0.65rem; }
.g-bar { display: flex; height: 10px; border-radius: 999px; overflow: hidden; gap: 2px; background: rgba(255,255,255,0.05); }
.g-bar span { display: block; height: 100%; border-radius: 3px; }
.g-grid { display: flex; flex-wrap: wrap; gap: 0.45rem 0.95rem; font-family: var(--mono); font-size: 0.62rem; color: var(--muted); }
.g-grid i { display: inline-block; width: 7px; height: 7px; border-radius: 2px; margin-right: 4px; }

.scroll-x { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.81rem; }
th { text-align: left; padding: 0.58rem 0.72rem; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); border-bottom: 1px solid var(--line); }
td { padding: 0.58rem 0.72rem; border-bottom: 1px solid rgba(255,255,255,0.05); white-space: nowrap; }
tr:last-child td { border-bottom: 0; }
tr.focus-row { background: rgba(184, 217, 78, 0.13); box-shadow: 3px 0 0 #b8d94e inset; }
.num { text-align: right; font-family: var(--mono); font-size: 0.73rem; font-variant-numeric: tabular-nums; }
.pcell { display: inline-flex; align-items: center; gap: 0.54rem; }
.pcell a:hover b { color: var(--accent); text-decoration: underline; }
.sub { display: block; font-family: var(--mono); font-size: 0.58rem; color: var(--faint); }
.dbar { margin-top: 3px; height: 3.5px; width: 64px; margin-left: auto; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; }
.dbar i { display: block; height: 100%; border-radius: 999px; }
.mvp { display: inline-block; margin-left: 5px; padding: 0.08rem 0.36rem; border-radius: 999px; font-family: var(--mono); font-size: 0.54rem; font-weight: 700; background: rgba(244,207,106,0.18); color: #f4cf6a; border: 1px solid rgba(244,207,106,0.45); }
.vs-mini { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; margin-left: 5px; border-radius: 6px; border: 1px solid var(--line); background: rgba(255,255,255,0.04); font-size: 0.66rem; color: var(--muted); vertical-align: middle; transition: border-color 0.16s, color 0.16s; }
.vs-mini:hover { border-color: var(--accent); color: var(--accent); text-decoration: none !important; }
.item-row { display: flex; flex-wrap: wrap; gap: 3px; max-width: 248px; }
.itm { position: relative; width: 24px; height: 24px; border-radius: 6px; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; background: rgba(16,22,38,0.92); border: 1px solid rgba(255,255,255,0.16); flex-shrink: 0; }
.itm.weapon { border-color: rgba(245,166,35,0.72); background: rgba(66,42,10,0.62); }
.itm.vitality { border-color: rgba(110,224,132,0.72); background: rgba(14,54,28,0.62); }
.itm.spirit { border-color: rgba(192,132,252,0.76); background: rgba(48,22,74,0.66); }
.itm i { font-style: normal; font-family: var(--mono); font-size: 0.48rem; color: rgba(246,243,235,0.72); }
.itm img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.itm img.broken { display: none; }
.death-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 0.95rem; padding: 0.95rem 1.15rem; align-items: start; }
.death-svg { width: 100%; height: auto; display: block; }
.death-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; margin-bottom: 0.72rem; }
.dk { padding: 0.54rem 0.66rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.03); }
.dk span { display: block; font-family: var(--mono); font-size: 0.52rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--faint); }
.dk b { display: block; margin-top: 0.14rem; font-family: var(--display); font-size: 0.78rem; }
.death-chips { display: flex; flex-wrap: wrap; gap: 0.36rem; max-height: 150px; overflow-y: auto; }
.dchip { padding: 0.24rem 0.52rem; border-radius: 8px; border: 1px solid var(--line); background: rgba(255,255,255,0.03); font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }
.dchip b { color: var(--ink); font-weight: 600; }

/* ── Global Meta ─────────────────────────────────────────────────────────────────── */
.meta-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.72rem; margin-top: 1rem; }
.mk { padding: 0.84rem 1.05rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card); }
.mk span { display: block; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.mk b { display: block; margin-top: 0.2rem; font-family: var(--display); font-size: 1.08rem; }
.mk small { display: block; margin-top: 0.1rem; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }
.meta-tools { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
.meta-search { padding: 0.36rem 0.78rem; border-radius: 999px; border: 1px solid var(--line-hi); background: rgba(4,7,14,0.72); color: var(--ink); font: inherit; font-size: 0.78rem; width: 195px; }
.meta-search:focus { outline: none; border-color: var(--accent); }
.tbadge { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 24px; border-radius: 7px; font-family: var(--display); font-size: 0.7rem; font-weight: 700; }
.t-S { background: rgba(200,255,46,0.22); color: #c8ff2e; border: 1px solid rgba(200,255,46,0.55); }
.t-A { background: rgba(110,224,196,0.18); color: #6ee0c4; border: 1px solid rgba(110,224,196,0.45); }
.t-B { background: rgba(94,178,255,0.16); color: #7cc2ff; border: 1px solid rgba(94,178,255,0.42); }
.t-C { background: rgba(232,190,90,0.16); color: #e8be5a; border: 1px solid rgba(232,190,90,0.42); }
.t-D { background: rgba(239,108,102,0.16); color: #ef6c66; border: 1px solid rgba(239,108,102,0.42); }
th[data-msort] { cursor: pointer; user-select: none; }
th[data-msort]:hover, th[data-msort].on { color: var(--accent); }
.meta-dual { display: grid; grid-template-columns: 1fr 1fr; gap: 0.95rem; margin-top: 0.95rem; }
.pair-list { padding: 0.55rem 1.05rem; display: grid; }
.pair-row { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; padding: 0.56rem 0; border-bottom: 1px solid rgba(255,255,255,0.05); }
.pair-row:last-child { border-bottom: 0; }
.pair-left { display: flex; align-items: center; gap: 0.45rem; min-width: 0; font-size: 0.81rem; }
.pair-right { text-align: right; font-family: var(--mono); font-size: 0.66rem; flex-shrink: 0; }

/* ── Tactical Map, Pacing & Item Timeline ────────────────────────────────────────── */
.map-controls { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
.map-sel { padding: 0.32rem 0.72rem; border-radius: 999px; border: 1px solid var(--line-hi); background: rgba(4,7,14,0.88); color: var(--ink); font: inherit; font-size: 0.74rem; max-width: 240px; }
.map-sel:focus { outline: none; border-color: var(--accent); }
.map-slider { display: inline-flex; align-items: center; gap: 0.42rem; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); }
.map-slider input[type=range] { width: 132px; accent-color: var(--accent); }
.map-layout { display: grid; grid-template-columns: minmax(280px, 500px) 1fr; gap: 1rem; padding: 1rem 1.15rem; align-items: start; }
.map-stage { position: relative; aspect-ratio: 1 / 1; width: 100%; border-radius: 16px; overflow: hidden; border: 1px solid var(--line-hi); background: radial-gradient(circle at 50% 50%, #10192b, #050912); }
.map-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.72; filter: saturate(0.75) contrast(1.08); pointer-events: none; }
.map-bg.broken { display: none; }
.map-svg { position: relative; z-index: 2; width: 100%; height: 100%; display: block; }
.map-tip { position: absolute; left: 10px; right: 10px; bottom: 10px; z-index: 4; padding: 0.42rem 0.68rem; border-radius: 10px; background: rgba(4,7,15,0.92); border: 1px solid var(--line-hi); font-family: var(--mono); font-size: 0.61rem; color: var(--ink); opacity: 0; pointer-events: none; transition: opacity 0.14s; }
.map-tip.on { opacity: 1; }
.map-side { display: grid; gap: 0.65rem; min-width: 0; }
.map-leg { display: flex; flex-wrap: wrap; gap: 0.55rem 0.9rem; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }
.map-feed { display: grid; gap: 0.34rem; max-height: 410px; overflow-y: auto; padding-right: 4px; }
.mf-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.36rem 0.6rem; border-radius: 9px; border: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.025); font-family: var(--mono); font-size: 0.6rem; }
.mf-row b { color: var(--ink); }

.pace-body { padding: 0.85rem 1.15rem 1rem; display: grid; gap: 0.75rem; }
.pace-marks { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.6rem; }
.pm-card { padding: 0.58rem 0.78rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.028); }
.pm-card span { display: block; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--faint); }
.pm-card b { display: inline-block; margin-top: 0.14rem; font-family: var(--display); font-size: 0.92rem; }
.pm-card small { display: block; font-family: var(--mono); font-size: 0.59rem; color: var(--muted); }
.pace-svg { width: 100%; height: auto; display: block; }

.it-body { padding: 0.88rem 1.15rem 1rem; display: grid; gap: 0.9rem; }
.it-toggle { display: inline-flex; align-items: center; gap: 0.38rem; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); cursor: pointer; }
.it-who { font-family: var(--display); font-size: 0.76rem; margin-bottom: 0.42rem; }
.it-bands { display: flex; gap: 0.55rem; overflow-x: auto; padding-bottom: 6px; }
.it-band { min-width: 128px; flex: 1 0 128px; padding: 0.55rem 0.62rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.024); display: grid; align-content: start; gap: 0.34rem; }
.it-bhead { font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--faint); border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.24rem; }
.it-chip { display: flex; align-items: center; gap: 0.4rem; padding: 0.24rem 0.32rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08); background: rgba(8,12,24,0.7); min-width: 0; }
.it-chip.sold { opacity: 0.48; }
.it-chip.sold strong { text-decoration: line-through; }
.it-chip strong { display: block; font-size: 0.68rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.it-chip em { display: block; font-style: normal; font-family: var(--mono); font-size: 0.53rem; color: var(--faint); }

/* ── Club & Live Scout ───────────────────────────────────────────────────────────── */
.award-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.75rem; margin-top: 1rem; }
.award-card { padding: 0.88rem 1rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card); border-top: 2.5px solid var(--ac, var(--accent)); }
.award-card span { display: block; font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.award-card b { display: block; margin-top: 0.24rem; font-family: var(--display); font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.award-card strong { display: inline-block; margin-top: 0.18rem; font-family: var(--mono); font-size: 0.8rem; color: var(--ac, var(--accent)); }
.award-card small { display: block; font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }
.live-pill { display: inline-flex; align-items: center; gap: 0.32rem; padding: 0.12rem 0.48rem; border-radius: 999px; background: rgba(239,108,102,0.18); border: 1px solid rgba(239,108,102,0.58); color: #ff8e89; font-family: var(--mono); font-size: 0.54rem; font-weight: 700; letter-spacing: 0.1em; margin-left: 5px; }
.live-pill::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: #ff5b54; box-shadow: 0 0 8px #ff5b54; }
.live-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(370px, 1fr)); gap: 0.85rem; margin-top: 0.95rem; }
.live-card { padding: 0.95rem 1.05rem; border-radius: 18px; border: 1px solid var(--line); background: var(--card); display: grid; gap: 0.65rem; }
.live-card.club-hit { border-color: rgba(200,255,46,0.58); box-shadow: 0 0 0 1px rgba(200,255,46,0.22) inset; }
.live-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }
.live-rosters { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
.live-col { display: grid; gap: 0.28rem; }
.live-col.sap { text-align: right; }
.live-p { display: flex; align-items: center; gap: 0.38rem; font-size: 0.74rem; padding: 0.18rem 0.3rem; border-radius: 8px; background: rgba(255,255,255,0.025); }
.live-col.sap .live-p { flex-direction: row-reverse; }
.live-p.club-me { background: rgba(184,217,78,0.18); border: 1px solid rgba(184,217,78,0.45); }
.live-bar { display: flex; height: 6px; border-radius: 999px; overflow: hidden; background: rgba(255,255,255,0.07); }

.empty-box { padding: 2.2rem 1.4rem; text-align: center; color: var(--muted); font-size: 0.88rem; }
.foot { margin-top: 2.4rem; padding-top: 1rem; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.59rem; color: var(--faint); }

@media (max-width: 960px) {
  .dual-form { grid-template-columns: 1fr; }
  .swap-btn { justify-self: center; }
  .duel-banner, .m-banner, .cmp-grid, .gold-cmp, .death-grid, .meta-dual, .map-layout, .live-grid { grid-template-columns: 1fr; }
  .db-side.b { flex-direction: row; text-align: left; }
  .mb-team.sapphire { text-align: left; }
}
`;

export function renderDeadlockExtraShell(
  title: string,
  active: 'compare' | 'duo' | 'match' | 'meta' | 'club' | 'live',
  body: string,
  draftUrl?: string | null,
  extraScript = '',
): string {
  const inv = scanModelInventory();
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(title)}</title>
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${EXTRA_STYLE}</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/deadlock/player">← Поиск DL</a>
    <a class="chip${active === 'club' ? ' active' : ''}" href="/deadlock/club">★ Клуб</a>
    <a class="chip${active === 'meta' ? ' active' : ''}" href="/deadlock/meta">◈ Мета</a>
    <a class="chip${active === 'live' ? ' active' : ''}" href="/deadlock/live">● Лайв</a>
    <a class="chip${active === 'compare' ? ' active' : ''}" href="/deadlock/compare">⚔ Сравнить 1v1</a>
    <a class="chip${active === 'duo' ? ' active' : ''}" href="/deadlock/duo">✦ Дуо-синергии</a>
    <a class="chip" href="/deadlock/balance">⚖ Баланс 6v6</a>
    <a class="chip" href="/deadlock/timeline">↗ График</a>
    <a class="chip" href="/deadlock/notes">✎ Заметки</a>
    <a class="chip" href="/wrapped">Wrapped</a>
    <a class="chip" href="/world/deadlock">Планета</a>
    <a class="chip" href="/worlds">Система</a>
  </div>
  <div class="nav-row">
    <a class="chip" href="/apps">⬇ Софт</a>
    <a class="chip" href="/leaderboard/deadlock">Лидерборд</a>
    ${draftUrl ? `<a class="chip hi" href="${escape(draftUrl)}">Драфт ↗</a>` : ''}
  </div>
</header>
<main class="wrap">
${body}
<footer class="foot"><span>Аналитика — api.deadlock-api.com/v1</span><span>${escape(SERVER_CREDIT)}</span></footer>
</main>
${extraScript}
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

const shell = renderDeadlockExtraShell;

function renderDualRadarSvg(axesA: readonly DeadlockRadarAxis[], axesB: readonly DeadlockRadarAxis[]): string {
  const cx = 195;
  const cy = 132;
  const maxR = 82;
  const n = axesA.length;
  const pt = (i: number, ratio: number): [number, number] => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
    return [cx + Math.cos(a) * maxR * ratio, cy + Math.sin(a) * maxR * ratio];
  };
  const rings = [0.25, 0.5, 0.75, 1]
    .map((r) => `<polygon points="${axesA.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,${r === 1 ? '0.18' : '0.07'})"/>`)
    .join('');
  const spokes = axesA
    .map((_, i) => {
      const [x, y] = pt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.08)"/>`;
    })
    .join('');
  const polyA = axesA.map((ax, i) => pt(i, ax.score / 100).map((v) => v.toFixed(1)).join(',')).join(' ');
  const polyB = axesB.map((ax, i) => pt(i, ax.score / 100).map((v) => v.toFixed(1)).join(',')).join(' ');
  const labels = axesA
    .map((ax, i) => {
      const [x, y] = pt(i, 1.24);
      const anchor = Math.abs(x - cx) < 10 ? 'middle' : x > cx ? 'start' : 'end';
      return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="${anchor}" class="rad-lbl">${escape(ax.label)}</text>`;
    })
    .join('');
  return `<svg class="radar-svg" viewBox="0 0 390 264" role="img" aria-label="Сравнительный радар двух игроков">
    ${rings}${spokes}
    <polygon points="${polyB}" fill="rgba(94,178,255,0.22)" stroke="#5eb2ff" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="${polyA}" fill="rgba(184,217,78,0.24)" stroke="#b8d94e" stroke-width="2" stroke-linejoin="round"/>
    ${labels}
  </svg>`;
}

export function renderDeadlockComparePage(options: {
  queryA?: string;
  queryB?: string;
  cardA?: DeadlockPlayerCard | null;
  cardB?: DeadlockPlayerCard | null;
  report?: CompareReport | null;
  error?: string | null;
  draftUrl?: string | null;
}): string {
  const qa = options.queryA ?? (options.cardA ? String(options.cardA.accountId) : '');
  const qb = options.queryB ?? (options.cardB ? String(options.cardB.accountId) : '');
  const { cardA, cardB, report } = options;
  const swapHref = `/deadlock/compare?a=${encodeURIComponent(qb)}&b=${encodeURIComponent(qa)}`;

  let content = `<p class="eyebrow">Deadlock · Дуэль профилей 1v1</p>
<h1>Сравнение игроков</h1>
<form class="dual-form" action="/deadlock/compare" method="get">
  <input class="a" type="search" name="a" value="${escape(qa)}" placeholder="Игрок A: ник Steam, SteamID3 или SteamID64" required>
  <a class="swap-btn" href="${escape(swapHref)}" title="Поменять местами">⇄</a>
  <input class="b" type="search" name="b" value="${escape(qb)}" placeholder="Игрок B: ник Steam, SteamID3 или SteamID64" required>
  <button class="go-btn" type="submit">Сравнить →</button>
</form>`;

  if (options.error) content += `<div class="notice">${escape(options.error)}</div>`;

  if (!cardA || !cardB || !report) {
    if (!options.error) {
      content += `<div class="panel"><div class="empty-box">Укажи два ника Steam, SteamID3 или SteamID64 — наложим радары стиля, сравним 10 метрик перетягиванием каната и покажем общих героев.</div></div>`;
    }
    return shell('Сравнение игроков Deadlock 1v1', 'compare', content, options.draftUrl);
  }

  const tugHtml = report.rows
    .map(
      (r) => `<div class="tug-row">
  <div class="tug-top">
    <span class="${r.winner === 'a' ? 'win-a' : ''}">${escape(r.textA)}</span>
    <span class="lbl">${escape(r.label)}</span>
    <span class="vb ${r.winner === 'b' ? 'win-b' : ''}">${escape(r.textB)}</span>
  </div>
  <div class="tug-bars">
    <div class="tug-track l"><i style="width:${r.pctA}%"></i></div>
    <div class="tug-track r"><i style="width:${r.pctB}%"></i></div>
  </div>
</div>`,
    )
    .join('');

  const catHtml = report.categories
    .map((c) => {
      const col = c.winner === 'a' ? 'var(--accent)' : c.winner === 'b' ? 'var(--side-b)' : 'var(--muted)';
      const who = c.winner === 'a' ? cardA.name : c.winner === 'b' ? cardB.name : 'Ничья';
      return `<div class="cat-box" title="${escape(c.note)}"><span>${escape(c.label)}</span><b style="color:${col}">${escape(who)}</b></div>`;
    })
    .join('');

  const sharedHtml = report.sharedHeroes.length
    ? `<div class="scroll-x"><table>
        <thead><tr><th>Герой</th><th class="num">${escape(cardA.name)} · игры</th><th class="num">WR A</th><th class="num">KDA A</th><th class="num">WR B</th><th class="num">KDA B</th><th class="num">${escape(cardB.name)} · игры</th></tr></thead>
        <tbody>${report.sharedHeroes
          .map(
            (h) => `<tr>
          <td><span class="pcell">${avatar(h.name, h.imageUrl, 'hic sm')}<b>${escape(h.name)}</b></span></td>
          <td class="num">${h.matchesA}</td>
          <td class="num" style="color:${h.winner === 'a' ? 'var(--accent)' : wrTone(h.wrA)};font-weight:${h.winner === 'a' ? '700' : '400'}">${h.wrA.toFixed(1)}%</td>
          <td class="num">${h.kdaA.toFixed(2)}</td>
          <td class="num" style="color:${h.winner === 'b' ? 'var(--side-b)' : wrTone(h.wrB)};font-weight:${h.winner === 'b' ? '700' : '400'}">${h.wrB.toFixed(1)}%</td>
          <td class="num">${h.kdaB.toFixed(2)}</td>
          <td class="num">${h.matchesB}</td>
        </tr>`,
          )
          .join('')}</tbody>
      </table></div>`
    : '<div class="empty-box">В топ-16 пулах нет пересекающихся героев.</div>';

  content += `<section class="duel-banner">
  <a class="db-side a" href="/deadlock/player/${cardA.accountId}">
    ${avatar(cardA.name, cardA.avatarUrl, 'hic lg')}
    <div style="min-width:0"><b style="color:var(--accent)">${escape(cardA.name)}</b><span>${escape(cardA.rank?.label ?? 'Нет ранга')} · ${escape(cardA.advanced.archetype)} · ${cardA.totals.matches} игр</span></div>
  </a>
  <div class="db-mid">
    <div class="db-score"><span class="ca">${report.winsA}</span> : <span class="cb">${report.winsB}</span></div>
    <div class="db-verdict">${escape(report.verdict)}</div>
    <div style="margin-top:0.55rem"><a class="chip" href="/deadlock/duo?a=${cardA.accountId}&b=${cardB.accountId}">✦ Подобрать дуо-связки</a></div>
  </div>
  <a class="db-side b" href="/deadlock/player/${cardB.accountId}">
    ${avatar(cardB.name, cardB.avatarUrl, 'hic lg')}
    <div style="min-width:0"><b style="color:var(--side-b)">${escape(cardB.name)}</b><span>${escape(cardB.rank?.label ?? 'Нет ранга')} · ${escape(cardB.advanced.archetype)} · ${cardB.totals.matches} игр</span></div>
  </a>
</section>

<div class="cmp-grid">
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Наложение радаров</h2><span class="ph-sub">6 осей</span></div>
    <div class="radar-wrap">
      ${renderDualRadarSvg(cardA.advanced.radar, cardB.advanced.radar)}
      <div class="leg-row">
        <span><i style="background:#b8d94e"></i>${escape(cardA.name)}</span>
        <span><i style="background:#5eb2ff"></i>${escape(cardB.name)}</span>
      </div>
      <div class="cats-row">${catHtml}</div>
    </div>
  </section>
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Сравнение по 10 метрикам</h2><span class="ph-sub">ничьих: ${report.ties}</span></div>
    <div class="tug-list">${tugHtml}</div>
  </section>
</div>

<section class="panel">
  <div class="panel-head"><h2>Общие герои (H2H)</h2><span class="ph-sub">${report.sharedHeroes.length} пересечений</span></div>
  ${sharedHtml}
</section>`;

  return shell(`${cardA.name} vs ${cardB.name} — Deadlock 1v1`, 'compare', content, options.draftUrl);
}

function renderDuoCards(list: readonly DuoComboTip[], nameA: string, nameB: string, empty: string): string {
  if (list.length === 0) return `<div class="empty-box">${escape(empty)}</div>`;
  return `<div class="duo-grid">${list
    .map((c) => {
      const liftCls = c.synergyLift >= 0 ? 'up' : 'dn';
      const liftTxt = `${c.synergyLift >= 0 ? '+' : ''}${c.synergyLift.toFixed(1)}% синергия`;
      const metaA = c.heroA.playerMatches > 0 ? `${nameA}: ${c.heroA.playerWinrate?.toFixed(0)}% (${c.heroA.playerMatches})` : `${nameA}: новый пик`;
      const metaB = c.heroB.playerMatches > 0 ? `${nameB}: ${c.heroB.playerWinrate?.toFixed(0)}% (${c.heroB.playerMatches})` : `${nameB}: новый пик`;
      return `<article class="duo-card">
  <div class="duo-pair">
    <div class="duo-h">${avatar(c.heroA.name, c.heroA.imageUrl, 'hic md')}<div style="min-width:0"><b>${escape(c.heroA.name)}</b><small>${escape(metaA)}</small></div></div>
    <span class="duo-plus">+</span>
    <div class="duo-h r">${avatar(c.heroB.name, c.heroB.imageUrl, 'hic md')}<div style="min-width:0"><b>${escape(c.heroB.name)}</b><small>${escape(metaB)}</small></div></div>
  </div>
  <div class="duo-foot">
    <span>Дуо WR: <b style="color:${wrTone(c.duoWinrate)}">${c.duoWinrate.toFixed(1)}%</b> · ${escape(fmtCompact(c.globalMatches))} игр</span>
    <span class="lift ${liftCls}">${liftTxt}</span>
  </div>
</article>`;
    })
    .join('')}</div>`;
}

export const DUO_CLIENT_SCRIPT = String.raw`(function () {
  document.querySelectorAll('[data-duo-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var k = btn.getAttribute('data-duo-tab');
      document.querySelectorAll('[data-duo-tab]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('[data-duo-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-duo-pane') !== k; });
    });
  });
})();`;

export function renderDeadlockDuoPage(options: {
  queryA?: string;
  queryB?: string;
  cardA?: DeadlockPlayerCard | null;
  cardB?: DeadlockPlayerCard | null;
  plan?: DuoPlanReport | null;
  error?: string | null;
  draftUrl?: string | null;
}): string {
  const qa = options.queryA ?? (options.cardA ? String(options.cardA.accountId) : '');
  const qb = options.queryB ?? (options.cardB ? String(options.cardB.accountId) : '');
  const { cardA, cardB, plan } = options;

  let content = `<p class="eyebrow">Deadlock · Синергии линии и матча</p>
<h1>Идеальное дуо</h1>
<form class="dual-form" action="/deadlock/duo" method="get">
  <input class="a" type="search" name="a" value="${escape(qa)}" placeholder="Игрок A: ник Steam или SteamID" required>
  <a class="swap-btn" href="/deadlock/duo?a=${encodeURIComponent(qb)}&b=${encodeURIComponent(qa)}" title="Поменять местами">⇄</a>
  <input class="b" type="search" name="b" value="${escape(qb)}" placeholder="Игрок B: ник Steam или SteamID" required>
  <button class="go-btn" type="submit">Подобрать →</button>
</form>`;

  if (options.error) content += `<div class="notice">${escape(options.error)}</div>`;
  if (!cardA || !cardB || !plan) {
    if (!options.error) {
      content += `<div class="panel"><div class="empty-box">Введи двух напарников — прогоним их пулы через 946 пар глобальных синергий <code>hero-synergy-stats</code>, найдём конфликты мейнов и топ-связки.</div></div>`;
    }
    return shell('Подбор дуо Deadlock', 'duo', content, options.draftUrl);
  }

  const sharedTxt = plan.shared
    ? `<div class="db-score" style="color:${wrTone(plan.shared.winrate)}">${plan.shared.winrate.toFixed(1)}%</div><div class="db-verdict">Вместе: ${plan.shared.matches} игр (${plan.shared.wins}–${plan.shared.losses})</div>`
    : `<div class="db-score" style="font-size:1.4rem;color:var(--muted)">NEW</div><div class="db-verdict">Совместных игр пока &lt; 2</div>`;

  const conflictBlock = plan.conflicts.length
    ? `<section class="panel">
        <div class="panel-head"><h2>Конфликт мейнов</h2><span class="ph-sub">кого лучше уступить в драфте</span></div>
        <div class="conf-row">${plan.conflicts
          .map((c) => {
            const better = c.wrA >= c.wrB ? cardA.name : cardB.name;
            return `<span class="conf-pill">${avatar(c.name, c.imageUrl, 'hic sm')}<b>${escape(c.name)}</b> ${c.wrA.toFixed(0)}% vs ${c.wrB.toFixed(0)}% → лучше ${escape(better)}</span>`;
          })
          .join('')}</div>
      </section>`
    : '';

  const startMeta = plan.poolCombos.length === 0;
  content += `<section class="duel-banner">
  <a class="db-side a" href="/deadlock/player/${cardA.accountId}">
    ${avatar(cardA.name, cardA.avatarUrl, 'hic lg')}
    <div style="min-width:0"><b style="color:var(--accent)">${escape(cardA.name)}</b><span>${cardA.topHeroes.slice(0, 3).map((h) => escape(h.name)).join(' · ') || 'пустой пул'}</span></div>
  </a>
  <div class="db-mid">
    ${sharedTxt}
    <div style="margin-top:0.55rem"><a class="chip" href="/deadlock/compare?a=${cardA.accountId}&b=${cardB.accountId}">⚔ Сравнить 1v1</a></div>
  </div>
  <a class="db-side b" href="/deadlock/player/${cardB.accountId}">
    ${avatar(cardB.name, cardB.avatarUrl, 'hic lg')}
    <div style="min-width:0"><b style="color:var(--side-b)">${escape(cardB.name)}</b><span>${cardB.topHeroes.slice(0, 3).map((h) => escape(h.name)).join(' · ') || 'пустой пул'}</span></div>
  </a>
</section>
${conflictBlock}
<section class="panel">
  <div class="panel-head">
    <div><h2>Рекомендованные связки</h2><span class="ph-sub">синергия = дуо WR сверх ожидаемого</span></div>
    <div class="seg" role="tablist">
      <button type="button" class="${startMeta ? '' : 'active'}" data-duo-tab="pool">Из ваших пулов (${plan.poolCombos.length})</button>
      <button type="button" class="${startMeta ? 'active' : ''}" data-duo-tab="meta">С 1 новым героем (${plan.metaCombos.length})</button>
    </div>
  </div>
  <div data-duo-pane="pool"${startMeta ? ' hidden' : ''}>${renderDuoCards(plan.poolCombos, cardA.name, cardB.name, 'Недостаточно данных глобальной синергии для ваших текущих пулов — открой вкладку с расширением.')}</div>
  <div data-duo-pane="meta"${startMeta ? '' : ' hidden'}>${renderDuoCards(plan.metaCombos, cardA.name, cardB.name, 'Данные синергий временно недоступны от deadlock-api.com.')}</div>
</section>`;

  return shell(`Дуо ${cardA.name} + ${cardB.name} — Deadlock`, 'duo', content, options.draftUrl, `<script>${DUO_CLIENT_SCRIPT}</script>`);
}

function renderGoldCard(title: string, color: string, g: MatchGoldBreakdown): string {
  const segs = [
    { label: 'Линия', val: g.lane, col: '#b8d94e' },
    { label: 'Нейтралы', val: g.neutrals, col: '#5eb2ff' },
    { label: 'Фраги', val: g.players, col: '#ef6c66' },
    { label: 'Боссы', val: g.objectives, col: '#f5a623' },
    { label: 'Сундуки', val: g.treasure, col: '#c084fc' },
  ];
  const bar = g.total > 0 ? segs.filter((s) => s.val > 0).map((s) => `<span style="width:${((s.val / g.total) * 100).toFixed(1)}%;background:${s.col}"></span>`).join('') : '';
  const items = segs.map((s) => `<span><i style="background:${s.col}"></i>${s.label}: <b>${fmtCompact(s.val)}</b></span>`).join('');
  return `<section class="panel" style="margin-top:0">
  <div class="panel-head"><h2 style="color:${color}">${escape(title)}</h2><span class="ph-sub">потери смертями: −${fmtCompact(g.deathLoss)}</span></div>
  <div class="g-body"><div class="g-bar">${bar}</div><div class="g-grid">${items}</div></div>
</section>`;
}

function renderMatchItems(r: DeadlockMatchPlayerRow): string {
  if (r.items.length === 0) return '<span class="sub">—</span>';
  return `<div class="item-row">${r.items
    .map((it) => {
      const tip = `${it.name} · T${it.tier} · ${it.boughtLabel}`;
      const abbr = initials(it.name);
      return `<span class="itm ${it.slot}" title="${escape(tip)}"><i>${escape(abbr)}</i>${
        it.imageUrl ? `<img src="${escape(it.imageUrl)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : ''
      }</span>`;
    })
    .join('')}</div>`;
}

function renderMatchTeamTable(title: string, color: string, rows: readonly DeadlockMatchPlayerRow[], focusId: number | null): string {
  const hasItems = rows.some((r) => r.items.length > 0);
  return `<section class="panel">
  <div class="panel-head"><h2 style="color:${color}">${escape(title)}</h2><span class="ph-sub">${rows.length} игроков · ник → профиль · ⚔ → 1v1</span></div>
  <div class="scroll-x"><table>
    <thead><tr><th>Игрок / герой</th><th class="num">K / D / A</th><th class="num">Души</th><th class="num">Урон</th><th class="num">Объекты</th><th class="num">Хил</th><th class="num">LH / DN</th><th class="num">Точность</th>${hasItems ? '<th>Финальный закуп</th>' : ''}<th class="num">Ур.</th></tr></thead>
    <tbody>${rows
      .map((r) => {
        const mvp = r.mvpRank ? `<span class="mvp">MVP #${r.mvpRank}</span>` : '';
        const laneTxt = r.lane ? ` · линия ${r.lane}` : '';
        const focusCls = focusId && r.accountId === focusId ? ' class="focus-row"' : '';
        const nameHtml = r.accountId > 0 ? `<a href="/deadlock/player/${r.accountId}"><b>${escape(r.name)}</b></a>` : `<b>${escape(r.name)}</b>`;
        const vsHref =
          r.accountId > 0 && (!focusId || r.accountId !== focusId)
            ? focusId
              ? `/deadlock/compare?a=${focusId}&b=${r.accountId}`
              : `/deadlock/compare?a=${r.accountId}`
            : null;
        const vsBtn = vsHref ? `<a class="vs-mini" href="${vsHref}" title="Сравнить 1v1">⚔</a>` : '';
        return `<tr${focusCls}>
  <td><span class="pcell">${avatar(r.heroName, r.heroImageUrl, 'hic sm')}<span>${nameHtml}${mvp}${vsBtn}<span class="sub">${escape(r.heroName)}${laneTxt}${r.abandoned ? ' · ЛИВ' : ''}</span></span></span></td>
  <td class="num">${r.kills} / ${r.deaths} / ${r.assists}<span class="sub">KDA ${r.kda.toFixed(2)}</span></td>
  <td class="num">${fmtCompact(r.netWorth)}<span class="sub">${r.soulsPerMin}/м</span></td>
  <td class="num">${fmtCompact(r.playerDamage)}<span class="sub">${r.damageSharePct}%</span><div class="dbar"><i style="width:${Math.min(100, r.damageSharePct * 2.5)}%;background:${color}"></i></div></td>
  <td class="num">${fmtCompact(r.objDamage)}</td>
  <td class="num">${fmtCompact(r.healing)}<span class="sub">${r.mitigated > 0 ? `блок ${fmtCompact(r.mitigated)}` : '—'}</span></td>
  <td class="num">${r.lastHits} / ${r.denies}</td>
  <td class="num">${r.accuracyPct !== null ? `${r.accuracyPct.toFixed(0)}%` : '—'}<span class="sub">${r.critPct !== null ? `${r.critPct.toFixed(0)}% крит` : '—'}</span></td>
  ${hasItems ? `<td>${renderMatchItems(r)}</td>` : ''}
  <td class="num">${r.level || '—'}</td>
</tr>`;
      })
      .join('')}</tbody>
  </table></div>
</section>`;
}

function renderDeathTimelineSvg(buckets: readonly MatchDeathBucket[]): string {
  const W = 560;
  const H = 166;
  const pL = 28;
  const pR = 12;
  const pT = 14;
  const pB = 26;
  const cw = W - pL - pR;
  const ch = H - pT - pB;
  const midY = pT + ch / 2;
  const peak = Math.max(2, ...buckets.map((b) => Math.max(b.amberDeaths, b.sapphireDeaths)));
  const slotW = cw / Math.max(1, buckets.length);
  const bw = Math.max(8, Math.min(34, slotW * 0.62));
  const bars = buckets
    .map((b, i) => {
      const x = pL + i * slotW + (slotW - bw) / 2;
      const hA = (b.amberDeaths / peak) * (ch / 2 - 6);
      const hS = (b.sapphireDeaths / peak) * (ch / 2 - 6);
      return `${hA > 0 ? `<rect x="${x.toFixed(1)}" y="${(midY - hA).toFixed(1)}" width="${bw.toFixed(1)}" height="${hA.toFixed(1)}" rx="3" fill="#f5a623"><title>${escape(b.minLabel)} мин: смертей Amber — ${b.amberDeaths}</title></rect>` : ''}${
        hS > 0 ? `<rect x="${x.toFixed(1)}" y="${midY.toFixed(1)}" width="${bw.toFixed(1)}" height="${hS.toFixed(1)}" rx="3" fill="#5eb2ff"><title>${escape(b.minLabel)} мин: смертей Sapphire — ${b.sapphireDeaths}</title></rect>` : ''
      }<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="ax">${escape(b.minLabel)}</text>`;
    })
    .join('');
  return `<svg class="death-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Смерти команд по 5-минутным отрезкам">
    <line x1="${pL}" y1="${midY.toFixed(1)}" x2="${W - pR}" y2="${midY.toFixed(1)}" stroke="rgba(255,255,255,0.24)" stroke-dasharray="3 3"/>
    <text x="${pL - 5}" y="${pT + 8}" text-anchor="end" class="ax">${peak}</text>
    <text x="${pL - 5}" y="${(midY + 3).toFixed(1)}" text-anchor="end" class="ax">0</text>
    <text x="${pL - 5}" y="${pT + ch}" text-anchor="end" class="ax">${peak}</text>
    ${bars}
  </svg>`;
}

function renderDeathsPanel(m: DeadlockMatchDetail, focusId: number | null): string {
  if (m.deathTimeline.length === 0 || m.deathEvents.length === 0) return '';
  const all = [...m.amber, ...m.sapphire];
  const focused = focusId ? all.find((r) => r.accountId === focusId) : undefined;
  let kpisHtml = '';
  let chipsHtml = '';
  let subNote = `всего смертей: ${m.deathEvents.length} · вверх Amber, вниз Sapphire (мин)`;

  if (focused) {
    const mine = m.deathEvents.filter((e) => e.victimSlot === focused.slot);
    const killerCounts = new Map<string, number>();
    for (const e of mine) {
      const label = e.killerHero ? `${e.killerHero}` : e.killerName;
      killerCounts.set(label, (killerCounts.get(label) ?? 0) + 1);
    }
    const nemesis = [...killerCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    subNote = `фокус: ${focused.name} (${focused.heroName}) · всего смертей в лобби: ${m.deathEvents.length}`;
    kpisHtml = `<div class="death-kpis">
      <div class="dk"><span>В таверне</span><b>${fmtDur(focused.timeDeadSec)}</b></div>
      <div class="dk"><span>Ср. TTK</span><b>${focused.avgTtkSec !== null ? `${focused.avgTtkSec}s` : '—'}</b></div>
      <div class="dk"><span>Главный враг</span><b>${escape(nemesis ? `${nemesis[0]} ×${nemesis[1]}` : '—')}</b></div>
    </div>`;
    chipsHtml = mine.length
      ? `<div class="death-chips">${mine
          .map((e) => `<span class="dchip"><b>${escape(e.label)}</b> · от ${escape(e.killerHero ?? e.killerName)}${e.ttkSec !== null ? ` (${e.ttkSec}s)` : ''}</span>`)
          .join('')}</div>`
      : '<div class="sub">Игрок завершил матч без единой смерти.</div>';
  } else {
    const hunterCounts = new Map<string, number>();
    let fastest = null as (typeof m.deathEvents)[number] | null;
    for (const e of m.deathEvents) {
      if (e.killerHero) {
        const key = `${e.killerName} (${e.killerHero})`;
        hunterCounts.set(key, (hunterCounts.get(key) ?? 0) + 1);
      }
      if (e.ttkSec !== null && (!fastest || (fastest.ttkSec ?? 999) > e.ttkSec)) fastest = e;
    }
    const topHunter = [...hunterCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const ttkVals = m.deathEvents.map((e) => e.ttkSec).filter((v): v is number => v !== null);
    const avgTtk = ttkVals.length > 0 ? (ttkVals.reduce((s, v) => s + v, 0) / ttkVals.length).toFixed(1) : null;
    kpisHtml = `<div class="death-kpis">
      <div class="dk"><span>Всего смертей</span><b>${m.deathEvents.length}</b></div>
      <div class="dk"><span>Ср. TTK</span><b>${avgTtk ? `${avgTtk}s` : '—'}</b></div>
      <div class="dk"><span>Быстрый фраг</span><b>${fastest?.ttkSec !== null && fastest ? `${fastest.ttkSec}s` : '—'}</b></div>
    </div>`;
    chipsHtml = `<div class="death-chips">${
      topHunter ? `<span class="dchip">Топ-охотник: <b>${escape(topHunter[0])}</b> (${topHunter[1]})</span>` : ''
    }${
      fastest ? `<span class="dchip"><b>${escape(fastest.label)}</b> · ${escape(fastest.killerHero ?? fastest.killerName)} → ${escape(fastest.victimHero)} (${fastest.ttkSec}s)</span>` : ''
    }</div>`;
  }

  return `<section class="panel">
  <div class="panel-head"><h2>Анализ смертей и таймлайн</h2><span class="ph-sub">${escape(subNote)}</span></div>
  <div class="death-grid">
    <div>${renderDeathTimelineSvg(m.deathTimeline)}</div>
    <div>${kpisHtml}${chipsHtml}</div>
  </div>
</section>`;
}

export const MATCH_CLIENT_SCRIPT = String.raw`(function () {
  var elData = document.getElementById('dlLeadData');
  if (!elData) return;
  var payload = JSON.parse(elData.textContent || '{}');
  var ns = 'http://www.w3.org/2000/svg';
  function n(tag, a, t) {
    var e = document.createElementNS(ns, tag);
    if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, String(a[k])); });
    if (t != null) e.textContent = String(t);
    return e;
  }
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function fmtK(v) { var a = Math.abs(v); return a >= 1000 ? (a / 1000).toFixed(1) + 'k' : String(Math.round(a)); }
  function fmtSigned(v) { return (v >= 0 ? '+' : '−') + fmtK(v); }

  var svg = document.getElementById('dlLeadSvg');
  var tip = document.getElementById('dlLeadTip');
  var pts = payload.timeline || [];
  var bosses = payload.midBosses || [];
  if (svg && pts.length >= 2) {
    var W = 960, H = 200, pL = 54, pR = 20, pT = 18, pB = 26;
    var cw = W - pL - pR, ch = H - pT - pB;
    var maxSec = Math.max(pts[pts.length - 1].sec, 1);
    var maxAbs = Math.max(2500, Math.max.apply(null, pts.map(function (p) { return Math.abs(p.lead); })) * 1.15);
    var xOf = function (s) { return pL + (s / maxSec) * cw; };
    var yOf = function (v) { return pT + (0.5 - (v / (maxAbs * 2))) * ch; };
    var midY = yOf(0);

    var defs = n('defs');
    var gA = n('linearGradient', { id: 'gAmb', x1: '0', y1: '0', x2: '0', y2: '1' });
    gA.appendChild(n('stop', { offset: '0%', 'stop-color': '#f5a623', 'stop-opacity': '0.48' }));
    gA.appendChild(n('stop', { offset: '100%', 'stop-color': '#f5a623', 'stop-opacity': '0.02' }));
    var gS = n('linearGradient', { id: 'gSap', x1: '0', y1: '1', x2: '0', y2: '0' });
    gS.appendChild(n('stop', { offset: '0%', 'stop-color': '#5eb2ff', 'stop-opacity': '0.48' }));
    gS.appendChild(n('stop', { offset: '100%', 'stop-color': '#5eb2ff', 'stop-opacity': '0.02' }));
    var cTop = n('clipPath', { id: 'clipTop' });
    cTop.appendChild(n('rect', { x: pL, y: pT, width: cw, height: midY - pT }));
    var cBot = n('clipPath', { id: 'clipBot' });
    cBot.appendChild(n('rect', { x: pL, y: midY, width: cw, height: pT + ch - midY }));
    defs.appendChild(gA); defs.appendChild(gS); defs.appendChild(cTop); defs.appendChild(cBot);
    svg.appendChild(defs);

    [maxAbs, maxAbs / 2, 0, -maxAbs / 2, -maxAbs].forEach(function (gv) {
      var gy = yOf(gv);
      svg.appendChild(n('line', { x1: pL, y1: gy.toFixed(1), x2: W - pR, y2: gy.toFixed(1), stroke: gv === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.06)', 'stroke-dasharray': gv === 0 ? '4 4' : '' }));
      if (gv === maxAbs || gv === 0 || gv === -maxAbs) {
        svg.appendChild(n('text', { x: pL - 7, y: (gy + 3.5).toFixed(1), 'text-anchor': 'end', class: 'ax' }, gv === 0 ? '0' : (Math.abs(gv) / 1000).toFixed(0) + 'k'));
      }
    });
    var dLine = pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + xOf(p.sec).toFixed(1) + ' ' + yOf(p.lead).toFixed(1); }).join(' ');
    var dArea = dLine + ' L' + xOf(pts[pts.length - 1].sec).toFixed(1) + ' ' + midY.toFixed(1) + ' L' + xOf(pts[0].sec).toFixed(1) + ' ' + midY.toFixed(1) + ' Z';
    svg.appendChild(n('path', { d: dArea, fill: 'url(#gAmb)', 'clip-path': 'url(#clipTop)' }));
    svg.appendChild(n('path', { d: dArea, fill: 'url(#gSap)', 'clip-path': 'url(#clipBot)' }));
    svg.appendChild(n('path', { d: dLine, fill: 'none', stroke: '#f5a623', 'stroke-width': '2.2', 'clip-path': 'url(#clipTop)' }));
    svg.appendChild(n('path', { d: dLine, fill: 'none', stroke: '#5eb2ff', 'stroke-width': '2.2', 'clip-path': 'url(#clipBot)' }));

    bosses.forEach(function (b) {
      var bx = xOf(b.sec);
      var col = b.side === 'amber' ? '#f5a623' : b.side === 'sapphire' ? '#5eb2ff' : '#f6f3eb';
      svg.appendChild(n('line', { x1: bx.toFixed(1), y1: pT, x2: bx.toFixed(1), y2: pT + ch, stroke: col, 'stroke-opacity': '0.35', 'stroke-dasharray': '2 3' }));
      svg.appendChild(n('polygon', { points: bx + ',' + (midY - 6) + ' ' + (bx + 6) + ',' + midY + ' ' + bx + ',' + (midY + 6) + ' ' + (bx - 6) + ',' + midY, fill: col, stroke: '#060a14', 'stroke-width': '1.2' }));
    });

    var step = cw / Math.max(1, pts.length - 1);
    pts.forEach(function (p) {
      var x = xOf(p.sec), y = yOf(p.lead);
      var col = p.lead >= 0 ? '#f5a623' : '#5eb2ff';
      var dot = n('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: '3.2', fill: col, stroke: '#060a14', 'stroke-width': '1.2' });
      svg.appendChild(dot);
      var hit = n('rect', { x: (x - step / 2).toFixed(1), y: pT, width: Math.max(14, step).toFixed(1), height: ch, fill: 'transparent', style: 'cursor:crosshair' });
      hit.addEventListener('pointerenter', function () {
        dot.setAttribute('r', '5.5');
        if (!tip) return;
        tip.textContent = p.label + ' · ' + (p.lead >= 0 ? 'Amber +' : 'Sapphire +') + fmtK(p.lead) + ' (' + (p.amberNw / 1000).toFixed(1) + 'k / ' + (p.sapphireNw / 1000).toFixed(1) + 'k)';
        tip.style.color = col;
        tip.style.left = Math.max(6, Math.min(68, (x / W) * 100 - 10)) + '%';
        tip.classList.add('on');
      });
      hit.addEventListener('pointerleave', function () { dot.setAttribute('r', '3.2'); if (tip) tip.classList.remove('on'); });
      svg.appendChild(hit);
      if (p.sec === 0 || p.sec === maxSec || p.sec % 600 === 0) {
        svg.appendChild(n('text', { x: x.toFixed(1), y: H - 7, 'text-anchor': 'middle', class: 'ax' }, p.label));
      }
    });
  }

  /* ── Pacing 10/20/30 ──────────────────────────────────────────────────────── */
  var paceSvg = document.getElementById('dlPaceSvg');
  var paceSel = document.getElementById('dlPaceSel');
  var paceMarks = document.getElementById('dlPaceMarks');
  var lobbyP = payload.lobbyPacing || [];
  var playerP = payload.playerPacing || [];
  var paceMetric = 'nw';
  function renderPace() {
    if (!paceSvg || lobbyP.length < 2 || playerP.length === 0) return;
    var slot = paceSel ? Number(paceSel.value) : playerP[0].slot;
    var chosen = playerP.find(function (p) { return p.slot === slot; }) || playerP[0];
    var avgKey = paceMetric === 'nw' ? 'avgNw' : paceMetric === 'dmg' ? 'avgDmg' : 'avgObj';
    var maxKey = paceMetric === 'nw' ? 'maxNw' : paceMetric === 'dmg' ? 'maxDmg' : 'maxObj';
    clear(paceSvg);
    var W = 940, H = 200, pL = 54, pR = 20, pT = 16, pB = 26;
    var cw = W - pL - pR, ch = H - pT - pB;
    var maxSec = Math.max(lobbyP[lobbyP.length - 1].sec, 1);
    var maxVal = Math.max(1000, Math.max.apply(null, lobbyP.map(function (p) { return p[maxKey] || 0; })) * 1.1);
    var xOf = function (s) { return pL + (s / maxSec) * cw; };
    var yOf = function (v) { return pT + (1 - v / maxVal) * ch; };

    [0, 0.25, 0.5, 0.75, 1].forEach(function (f) {
      var gy = pT + (1 - f) * ch;
      paceSvg.appendChild(n('line', { x1: pL, y1: gy.toFixed(1), x2: W - pR, y2: gy.toFixed(1), stroke: 'rgba(255,255,255,0.06)' }));
      if (f === 0 || f === 0.5 || f === 1) {
        paceSvg.appendChild(n('text', { x: pL - 7, y: (gy + 3.5).toFixed(1), 'text-anchor': 'end', class: 'ax' }, fmtK(maxVal * f)));
      }
    });
    [600, 1200, 1800].forEach(function (mk) {
      if (mk > maxSec) return;
      var mx = xOf(mk);
      paceSvg.appendChild(n('line', { x1: mx.toFixed(1), y1: pT, x2: mx.toFixed(1), y2: pT + ch, stroke: 'rgba(200,255,46,0.22)', 'stroke-dasharray': '3 4' }));
      paceSvg.appendChild(n('text', { x: mx.toFixed(1), y: H - 7, 'text-anchor': 'middle', class: 'ax' }, (mk / 60) + 'м'));
    });
    var pathOf = function (arr, fn) { return arr.map(function (p, i) { return (i === 0 ? 'M' : 'L') + xOf(p.sec).toFixed(1) + ' ' + yOf(fn(p)).toFixed(1); }).join(' '); };
    paceSvg.appendChild(n('path', { d: pathOf(lobbyP, function (p) { return p[maxKey] || 0; }), fill: 'none', stroke: 'rgba(245,166,35,0.62)', 'stroke-width': '1.6', 'stroke-dasharray': '2 4' }));
    paceSvg.appendChild(n('path', { d: pathOf(lobbyP, function (p) { return p[avgKey] || 0; }), fill: 'none', stroke: 'rgba(148,163,184,0.85)', 'stroke-width': '1.8', 'stroke-dasharray': '5 4' }));
    if (chosen.points.length >= 2) {
      paceSvg.appendChild(n('path', { d: pathOf(chosen.points, function (p) { return p[paceMetric] || 0; }), fill: 'none', stroke: '#b8d94e', 'stroke-width': '2.8', 'stroke-linejoin': 'round' }));
      chosen.points.forEach(function (p) {
        if (p.sec === 600 || p.sec === 1200 || p.sec === 1800 || p.sec === maxSec) {
          paceSvg.appendChild(n('circle', { cx: xOf(p.sec).toFixed(1), cy: yOf(p[paceMetric] || 0).toFixed(1), r: '4', fill: '#b8d94e', stroke: '#060a14', 'stroke-width': '1.4' }));
        }
      });
    }
    if (paceMarks) {
      clear(paceMarks);
      (chosen.marks || []).forEach(function (m) {
        var card = document.createElement('div');
        card.className = 'pm-card';
        var lbl = document.createElement('span');
        lbl.textContent = m.min + ' минута · ' + chosen.heroName;
        var val = document.createElement('b');
        var vNow = paceMetric === 'dmg' ? m.dmg : m.nw;
        var vAvg = paceMetric === 'dmg' ? m.avgDmg : m.avgNw;
        var diff = vNow - vAvg;
        val.textContent = fmtK(vNow);
        val.style.color = diff >= 0 ? '#9be05a' : '#ef6c66';
        var sm = document.createElement('small');
        sm.textContent = fmtSigned(diff) + ' к среднему (' + fmtK(vAvg) + ')';
        card.appendChild(lbl); card.appendChild(val); card.appendChild(sm);
        paceMarks.appendChild(card);
      });
    }
  }
  if (paceSel) paceSel.addEventListener('change', renderPace);
  document.querySelectorAll('[data-pmetric]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      paceMetric = btn.getAttribute('data-pmetric') || 'nw';
      document.querySelectorAll('[data-pmetric]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderPace();
    });
  });
  renderPace();

  /* ── Item Purchase Timeline ───────────────────────────────────────────────── */
  var itWrap = document.getElementById('dlItemsWrap');
  var itSel = document.getElementById('dlItemsSel');
  var itVs = document.getElementById('dlItemsVs');
  var players = payload.players || [];
  var dur = Math.max(300, payload.durationSec || 1200);
  function renderItemRow(pl) {
    var box = document.createElement('div');
    var head = document.createElement('div');
    head.className = 'it-who';
    head.style.color = pl.side === 'amber' ? '#f5a623' : '#5eb2ff';
    head.textContent = pl.name + ' · ' + pl.heroName + (pl.lane ? ' (линия ' + pl.lane + ')' : '');
    box.appendChild(head);
    var bands = document.createElement('div');
    bands.className = 'it-bands';
    var count = Math.max(1, Math.min(14, Math.ceil(dur / 300)));
    for (var i = 0; i < count; i += 1) {
      var from = i * 300, to = (i + 1) * 300;
      var list = (pl.itemEvents || []).filter(function (ev) { return ev.boughtSec >= from && (i === count - 1 ? true : ev.boughtSec < to); });
      if (list.length === 0 && i >= 6) continue;
      var col = document.createElement('div');
      col.className = 'it-band';
      var bh = document.createElement('div');
      bh.className = 'it-bhead';
      bh.textContent = (i * 5) + '–' + ((i + 1) * 5) + ' мин';
      col.appendChild(bh);
      list.forEach(function (ev) {
        var chip = document.createElement('div');
        chip.className = 'it-chip' + (ev.soldSec != null ? ' sold' : '');
        chip.title = ev.name + ' · T' + ev.tier + ' · куплен ' + ev.boughtLabel + (ev.soldLabel ? ' · продан ' + ev.soldLabel : '');
        var ic = document.createElement('span');
        ic.className = 'itm ' + ev.slot;
        var ii = document.createElement('i');
        ii.textContent = (ev.name || '').slice(0, 2).toUpperCase();
        ic.appendChild(ii);
        if (ev.imageUrl) {
          var img = document.createElement('img');
          img.src = ev.imageUrl; img.alt = ''; img.loading = 'lazy';
          img.addEventListener('error', function () { img.classList.add('broken'); });
          ic.appendChild(img);
        }
        var tx = document.createElement('span');
        tx.style.minWidth = '0';
        var st = document.createElement('strong');
        st.textContent = ev.name;
        var em = document.createElement('em');
        em.textContent = ev.boughtLabel + ' · T' + ev.tier + (ev.soldLabel ? ' ✕' + ev.soldLabel : '');
        tx.appendChild(st); tx.appendChild(em);
        chip.appendChild(ic); chip.appendChild(tx);
        col.appendChild(chip);
      });
      bands.appendChild(col);
    }
    box.appendChild(bands);
    return box;
  }
  function renderItems() {
    if (!itWrap || players.length === 0) return;
    clear(itWrap);
    var slot = itSel ? Number(itSel.value) : players[0].slot;
    var chosen = players.find(function (p) { return p.slot === slot; }) || players[0];
    itWrap.appendChild(renderItemRow(chosen));
    if (itVs && itVs.checked && chosen.lane) {
      var rival = players.find(function (p) { return p.side !== chosen.side && p.lane === chosen.lane; });
      if (rival) itWrap.appendChild(renderItemRow(rival));
    }
  }
  if (itSel) itSel.addEventListener('change', renderItems);
  if (itVs) itVs.addEventListener('change', renderItems);
  renderItems();

  /* ── Tactical Death Map ───────────────────────────────────────────────────── */
  var mapSvg = document.getElementById('dlMapSvg');
  var mapTip = document.getElementById('dlMapTip');
  var mapFeed = document.getElementById('dlMapFeed');
  var mapSel = document.getElementById('dlMapSel');
  var mapRange = document.getElementById('dlMapRange');
  var mapRangeLbl = document.getElementById('dlMapRangeLbl');
  var mapMode = 'vec';
  var deaths = payload.deaths || [];
  var rad = payload.mapRadius || 10752;
  var toPx = function (x, y) {
    return [
      Math.max(12, Math.min(488, ((x + rad) / (2 * rad)) * 500)),
      Math.max(12, Math.min(488, ((rad - y) / (2 * rad)) * 500)),
    ];
  };
  function renderMap() {
    if (!mapSvg) return;
    clear(mapSvg);
    var flt = mapSel ? mapSel.value : 'all';
    var maxMin = mapRange ? Number(mapRange.value) : 999;
    if (mapRangeLbl) mapRangeLbl.textContent = 'до ' + maxMin + ' мин';
    var defs = n('defs');
    [['arrA', '#f5a623'], ['arrS', '#5eb2ff'], ['arrN', '#cbd5e1']].forEach(function (pair) {
      var mk = n('marker', { id: pair[0], viewBox: '0 0 8 8', refX: '7', refY: '4', markerWidth: '5', markerHeight: '5', orient: 'auto' });
      mk.appendChild(n('path', { d: 'M0,1 L7,4 L0,7 Z', fill: pair[1] }));
      defs.appendChild(mk);
    });
    mapSvg.appendChild(defs);
    for (var g = 100; g < 500; g += 100) {
      mapSvg.appendChild(n('line', { x1: g, y1: 0, x2: g, y2: 500, stroke: 'rgba(255,255,255,0.06)' }));
      mapSvg.appendChild(n('line', { x1: 0, y1: g, x2: 500, y2: g, stroke: 'rgba(255,255,255,0.06)' }));
    }
    var list = deaths.filter(function (d) {
      if (d.sec > maxMin * 60) return false;
      if (flt === 'all') return true;
      if (flt === 'amber' || flt === 'sapphire') return d.victimSide === flt;
      var s = Number(flt);
      return d.victimSlot === s || d.killerSlot === s;
    });
    list.forEach(function (d) {
      var vp = toPx(d.dx, d.dy);
      var kCol = d.killerHero ? (d.victimSide === 'amber' ? '#5eb2ff' : '#f5a623') : '#cbd5e1';
      var vCol = d.victimSide === 'amber' ? '#f5a623' : '#5eb2ff';
      if (mapMode === 'heat') {
        mapSvg.appendChild(n('circle', { cx: vp[0].toFixed(1), cy: vp[1].toFixed(1), r: '26', fill: vCol, 'fill-opacity': '0.18' }));
        mapSvg.appendChild(n('circle', { cx: vp[0].toFixed(1), cy: vp[1].toFixed(1), r: '11', fill: vCol, 'fill-opacity': '0.35' }));
        return;
      }
      if (d.kx != null && d.ky != null) {
        var kp = toPx(d.kx, d.ky);
        var mid = d.killerHero ? (d.victimSide === 'amber' ? 'url(#arrS)' : 'url(#arrA)') : 'url(#arrN)';
        mapSvg.appendChild(n('line', { x1: kp[0].toFixed(1), y1: kp[1].toFixed(1), x2: vp[0].toFixed(1), y2: vp[1].toFixed(1), stroke: kCol, 'stroke-width': '1.6', 'stroke-opacity': '0.68', 'marker-end': mid }));
        mapSvg.appendChild(n('circle', { cx: kp[0].toFixed(1), cy: kp[1].toFixed(1), r: '3', fill: '#060a14', stroke: kCol, 'stroke-width': '1.5' }));
      }
      var dot = n('circle', { cx: vp[0].toFixed(1), cy: vp[1].toFixed(1), r: '5', fill: vCol, stroke: '#060a14', 'stroke-width': '1.4', style: 'cursor:pointer' });
      var msg = d.label + ' · ' + (d.killerHero || d.killerName) + ' → ' + d.victimHero + (d.ttkSec != null ? ' (TTK ' + d.ttkSec + 's)' : '');
      dot.addEventListener('pointerenter', function () {
        dot.setAttribute('r', '7.5');
        if (mapTip) { mapTip.textContent = msg; mapTip.classList.add('on'); }
      });
      dot.addEventListener('pointerleave', function () {
        dot.setAttribute('r', '5');
        if (mapTip) mapTip.classList.remove('on');
      });
      mapSvg.appendChild(dot);
    });
    if (mapFeed) {
      clear(mapFeed);
      list.slice().reverse().slice(0, 30).forEach(function (d) {
        var row = document.createElement('div');
        row.className = 'mf-row';
        var left = document.createElement('span');
        var tm = document.createElement('b');
        tm.textContent = d.label + ' ';
        left.appendChild(tm);
        left.appendChild(document.createTextNode((d.killerHero || d.killerName) + ' → ' + d.victimHero));
        var right = document.createElement('span');
        right.textContent = d.ttkSec != null ? d.ttkSec + 's' : '';
        row.appendChild(left); row.appendChild(right);
        mapFeed.appendChild(row);
      });
    }
  }
  if (mapSel) mapSel.addEventListener('change', renderMap);
  if (mapRange) mapRange.addEventListener('input', renderMap);
  document.querySelectorAll('[data-mmode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      mapMode = btn.getAttribute('data-mmode') || 'vec';
      document.querySelectorAll('[data-mmode]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderMap();
    });
  });
  renderMap();
})();`;

export function renderDeadlockMatchPage(options: {
  matchId: number;
  match?: DeadlockMatchDetail | null;
  focusAccountId?: number | null;
  error?: string | null;
  draftUrl?: string | null;
}): string {
  const m = options.match;
  if (!m) {
    const body = `<p class="eyebrow">Deadlock · Разбор матча #${options.matchId}</p>
<h1>Матч не найден</h1>
<div class="notice">${escape(options.error ?? 'Метаданные этого матча недоступны или ещё не проиндексированы в deadlock-api.com.')}</div>`;
    return shell(`Матч #${options.matchId} — Deadlock`, 'match', body, options.draftUrl);
  }

  const mbAmb = m.midBosses.filter((b) => b.side === 'amber').length;
  const mbSap = m.midBosses.filter((b) => b.side === 'sapphire').length;
  const peakNote = `Пик Amber +${fmtCompact(m.peakAmber.lead)} (${m.peakAmber.label}) · Пик Sapphire +${fmtCompact(m.peakSapphire.lead)} (${m.peakSapphire.label})${m.comebackSouls ? ` · Камбэк с −${fmtCompact(m.comebackSouls)}!` : ''}`;
  const allPlayers = [...m.amber, ...m.sapphire];
  const focusPlayer = options.focusAccountId ? allPlayers.find((p) => p.accountId === options.focusAccountId) : allPlayers[0];
  const defaultSlot = focusPlayer?.slot ?? allPlayers[0]?.slot ?? 0;
  const mapDeaths = m.deathEvents.filter((d) => d.dx !== null && d.dy !== null);
  const maxMin = Math.max(5, Math.ceil(m.durationSec / 60));
  const hasItemsTimeline = allPlayers.some((p) => p.itemEvents.length > 0);
  const hasPacing = m.lobbyPacing.length >= 2 && m.playerPacing.length > 0;
  const needsScript = m.timeline.length >= 2 || mapDeaths.length > 0 || hasItemsTimeline || hasPacing;
  const playerOpts = allPlayers
    .map((p) => `<option value="${p.slot}"${p.slot === defaultSlot ? ' selected' : ''}>${escape(`${p.name} (${p.heroName}) · ${p.side === 'amber' ? 'Amber' : 'Sapphire'}`)}</option>`)
    .join('');
  const leadJson = JSON.stringify({
    timeline: m.timeline,
    midBosses: m.midBosses,
    durationSec: m.durationSec,
    mapRadius: m.mapRadius,
    players: allPlayers.map((p) => ({ slot: p.slot, accountId: p.accountId, name: p.name, heroName: p.heroName, side: p.side, lane: p.lane, itemEvents: p.itemEvents })),
    deaths: mapDeaths.map((d) => ({ sec: d.sec, label: d.label, victimSlot: d.victimSlot, victimHero: d.victimHero, victimSide: d.victimSide, killerSlot: d.killerSlot, killerHero: d.killerHero, killerName: d.killerName, ttkSec: d.ttkSec, dx: d.dx, dy: d.dy, kx: d.kx, ky: d.ky })),
    lobbyPacing: m.lobbyPacing,
    playerPacing: m.playerPacing,
  }).replaceAll('<', '\\u003c');
  const pacingPanel = hasPacing
    ? `<section class="panel">
  <div class="panel-head">
    <div><h2>Пейсинг матча · 10 / 20 / 30 мин</h2><span class="ph-sub">лайм — игрок · пунктир — среднее лобби · точки — лидер</span></div>
    <div class="map-controls">
      <select id="dlPaceSel" class="map-sel" aria-label="Выбор игрока для пейсинга">${playerOpts}</select>
      <div class="seg" role="tablist">
        <button type="button" class="active" data-pmetric="nw">Души</button>
        <button type="button" data-pmetric="dmg">Урон</button>
        <button type="button" data-pmetric="obj">Объекты</button>
      </div>
    </div>
  </div>
  <div class="pace-body">
    <div id="dlPaceMarks" class="pace-marks"></div>
    <svg id="dlPaceSvg" class="pace-svg" viewBox="0 0 940 200" role="img" aria-label="График пейсинга игрока против лобби"></svg>
  </div>
</section>`
    : '';
  const itemsTimelinePanel = hasItemsTimeline
    ? `<section class="panel">
  <div class="panel-head">
    <div><h2>Лента таймингов закупа</h2><span class="ph-sub">покупки и проданные слоты по 5-минутным отрезкам</span></div>
    <div class="map-controls">
      <select id="dlItemsSel" class="map-sel" aria-label="Выбор игрока для ленты закупа">${playerOpts}</select>
      <label class="it-toggle"><input id="dlItemsVs" type="checkbox" checked> Сравнить с визави</label>
    </div>
  </div>
  <div id="dlItemsWrap" class="it-body"></div>
</section>`
    : '';
  const mapPanel =
    mapDeaths.length > 0
      ? `<section class="panel">
  <div class="panel-head">
    <div><h2>Карта смертей и килл-векторов</h2><span class="ph-sub">${mapDeaths.length} отметок с координатами · стрелка убийца → жертва</span></div>
    <div class="map-controls">
      <select id="dlMapSel" class="map-sel" aria-label="Фильтр карты смертей">
        <option value="all"${!options.focusAccountId ? ' selected' : ''}>Все игроки</option>
        <option value="amber">Смерти Amber</option>
        <option value="sapphire">Смерти Sapphire</option>
        ${allPlayers.map((p) => `<option value="${p.slot}"${options.focusAccountId && p.accountId === options.focusAccountId ? ' selected' : ''}>${escape(`${p.name} (${p.heroName})`)}</option>`).join('')}
      </select>
      <label class="map-slider"><span id="dlMapRangeLbl">до ${maxMin} мин</span><input id="dlMapRange" type="range" min="2" max="${maxMin}" value="${maxMin}"></label>
      <div class="seg" role="tablist">
        <button type="button" class="active" data-mmode="vec">Векторы</button>
        <button type="button" data-mmode="heat">Тепловая</button>
      </div>
    </div>
  </div>
  <div class="map-layout">
    <div class="map-stage">
      ${m.mapImageUrl ? `<img class="map-bg" src="${escape(m.mapImageUrl)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : ''}
      <svg id="dlMapSvg" class="map-svg" viewBox="0 0 500 500" role="img" aria-label="Карта смертей матча Deadlock"></svg>
      <div id="dlMapTip" class="map-tip"></div>
    </div>
    <div class="map-side">
      <div class="map-leg">
        <span><b style="color:var(--amber)">●</b> смерть Amber</span>
        <span><b style="color:var(--side-b)">●</b> смерть Sapphire</span>
        <span><b>○→</b> позиция убийцы</span>
      </div>
      <div id="dlMapFeed" class="map-feed"></div>
    </div>
  </div>
</section>`
      : '';
  const hlHtml = m.highlights
    .map(
      (h) => `<div class="hl-card" style="--hc:${h.side === 'amber' ? 'var(--amber)' : 'var(--side-b)'}">
  <span>${escape(h.tag)}</span><b>${escape(h.player)} · ${escape(h.hero)}</b><small>${escape(h.value)}</small>
</div>`,
    )
    .join('');

  const banHtml = m.bannedHeroes.length
    ? `<div class="conf-row" style="padding:0.65rem 0 0">${m.bannedHeroes.map((b) => `<span class="chip">BAN · ${escape(b.name)}</span>`).join('')}</div>`
    : '';

  const body = `<p class="eyebrow">Deadlock · Разбор матча #${m.matchId}</p>
<section class="m-banner">
  <div class="mb-team amber">
    ${m.winner === 'amber' ? '<span class="win-pill">Победа</span>' : ''}
    <b>Amber Hand</b>
    <span>Души: ${fmtCompact(m.amberSouls)} · Урон: ${fmtCompact(m.amberDamage)} · Босс: ${mbAmb}${m.amberBadge ? ` · ${escape(m.amberBadge)}` : ''}</span>
  </div>
  <div>
    <div class="mb-score"><span style="color:var(--amber)">${m.amberKills}</span> : <span style="color:var(--side-b)">${m.sapphireKills}</span></div>
    <div class="mb-meta">${fmtDur(m.durationSec)} · ${fmtDate(m.startTime)}</div>
    <div style="margin-top:0.5rem"><a class="chip hi" href="/deadlock/match/${m.matchId}/replay${options.focusAccountId ? `?focus=${options.focusAccountId}` : ''}">▶ Авто-разбор (2D)</a></div>
  </div>
  <div class="mb-team sapphire">
    ${m.winner === 'sapphire' ? '<span class="win-pill">Победа</span>' : ''}
    <b>Sapphire Flame</b>
    <span>Души: ${fmtCompact(m.sapphireSouls)} · Урон: ${fmtCompact(m.sapphireDamage)} · Босс: ${mbSap}${m.sapphireBadge ? ` · ${escape(m.sapphireBadge)}` : ''}</span>
  </div>
</section>
${banHtml}
${hlHtml ? `<div class="hl-strip">${hlHtml}</div>` : ''}
${
  m.timeline.length >= 2
    ? `<section class="panel">
        <div class="panel-head"><h2>Перевес по душам</h2><span class="ph-sub">${escape(peakNote)}</span></div>
        <div class="lead-wrap"><svg id="dlLeadSvg" class="lead-svg" viewBox="0 0 960 200" role="img" aria-label="График перевеса по душам"></svg><div id="dlLeadTip" class="lead-tip"></div></div>
      </section>`
    : ''
}
${renderMatchTeamTable('Amber Hand', '#f5a623', m.amber, options.focusAccountId ?? null)}
${renderMatchTeamTable('Sapphire Flame', '#5eb2ff', m.sapphire, options.focusAccountId ?? null)}
<div class="gold-cmp">
  ${renderGoldCard('Источники душ · Amber Hand', '#f5a623', m.amberGold)}
  ${renderGoldCard('Источники душ · Sapphire Flame', '#5eb2ff', m.sapphireGold)}
</div>
${pacingPanel}
${itemsTimelinePanel}
${mapPanel}
${renderDeathsPanel(m, options.focusAccountId ?? null)}`;

  return shell(
    `Матч #${m.matchId} (${m.amberKills}:${m.sapphireKills}) — Deadlock`,
    'match',
    body,
    options.draftUrl,
    needsScript ? `<script id="dlLeadData" type="application/json">${leadJson}</script><script>${MATCH_CLIENT_SCRIPT}</script>` : '',
  );
}

export const META_CLIENT_SCRIPT = String.raw`(function () {
  var tbody = document.getElementById('dlMetaBody');
  var search = document.getElementById('dlMetaSearch');
  if (!tbody) return;
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
  var activeTier = 'ALL';
  var sortKey = 'score';
  var sortDir = -1;

  function apply() {
    var q = search ? search.value.trim().toLowerCase() : '';
    rows.sort(function (a, b) {
      if (sortKey === 'name') {
        var na = a.getAttribute('data-name') || '';
        var nb = b.getAttribute('data-name') || '';
        return na.localeCompare(nb) * sortDir;
      }
      var va = parseFloat(a.getAttribute('data-' + sortKey) || '-999');
      var vb = parseFloat(b.getAttribute('data-' + sortKey) || '-999');
      return (va - vb) * sortDir;
    });
    var shown = 0;
    rows.forEach(function (tr) {
      var okTier = activeTier === 'ALL' || tr.getAttribute('data-tier') === activeTier;
      var okName = !q || (tr.getAttribute('data-name') || '').indexOf(q) !== -1;
      tr.hidden = !(okTier && okName);
      if (!tr.hidden) shown += 1;
      tbody.appendChild(tr);
    });
    var cnt = document.getElementById('dlMetaCount');
    if (cnt) cnt.textContent = shown + ' из ' + rows.length;
  }

  document.querySelectorAll('[data-mtier]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeTier = btn.getAttribute('data-mtier') || 'ALL';
      document.querySelectorAll('[data-mtier]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      apply();
    });
  });
  document.querySelectorAll('th[data-msort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-msort') || 'score';
      if (sortKey === k) sortDir = -sortDir;
      else { sortKey = k; sortDir = k === 'name' ? 1 : -1; }
      document.querySelectorAll('th[data-msort]').forEach(function (h) { h.classList.toggle('on', h === th); });
      apply();
    });
  });
  if (search) search.addEventListener('input', apply);
})();`;

export function renderDeadlockMetaPage(options: {
  report: MetaPageReport;
  draftUrl?: string | null;
}): string {
  const { report } = options;
  const topWr = [...report.heroes].sort((a, b) => b.winrate - a.winrate)[0];
  const topPick = [...report.heroes].sort((a, b) => b.pickRatePct - a.pickRatePct)[0];
  const topDuo = report.topDuos[0];
  const tiers: ('ALL' | MetaTier)[] = ['ALL', 'S', 'A', 'B', 'C', 'D'];
  const tierButtons = tiers
    .map((t) => `<button type="button" class="${t === 'ALL' ? 'active' : ''}" data-mtier="${t}">${t === 'ALL' ? 'Все' : t}</button>`)
    .join('');

  const rowsHtml = report.heroes
    .map(
      (h) => `<tr data-tier="${h.tier}" data-name="${escape(h.name.toLowerCase())}" data-score="${h.score}" data-wr="${h.winrate}" data-pick="${h.pickRatePct}" data-kda="${h.kda}" data-acc="${h.accuracyPct ?? -1}" data-dmg="${h.avgDamage}" data-obj="${h.avgObjDamage}" data-denies="${h.avgDenies}">
  <td><span class="tbadge t-${h.tier}">${h.tier}</span></td>
  <td><span class="pcell">${avatar(h.name, h.imageUrl, 'hic sm')}<b>${escape(h.name)}</b></span></td>
  <td class="num" style="color:${wrTone(h.winrate)};font-weight:700">${h.winrate.toFixed(1)}%</td>
  <td class="num">${h.pickRatePct.toFixed(1)}%<span class="sub">${fmtCompact(h.matches)} игр</span></td>
  <td class="num">${h.kda.toFixed(2)}</td>
  <td class="num">${h.accuracyPct !== null ? `${h.accuracyPct.toFixed(1)}%` : '—'}</td>
  <td class="num">${fmtCompact(h.avgDamage)}</td>
  <td class="num">${fmtCompact(h.avgObjDamage)}</td>
  <td class="num">${h.avgDenies.toFixed(1)}</td>
</tr>`,
    )
    .join('');

  const duosHtml = report.topDuos.length
    ? `<div class="pair-list">${report.topDuos
        .map(
          (d) => `<div class="pair-row">
  <span class="pair-left">${avatar(d.heroA.name, d.heroA.imageUrl, 'hic sm')}<b>${escape(d.heroA.name)}</b><span style="color:var(--faint)">+</span>${avatar(d.heroB.name, d.heroB.imageUrl, 'hic sm')}<b>${escape(d.heroB.name)}</b></span>
  <span class="pair-right"><b style="color:${wrTone(d.duoWinrate)}">${d.duoWinrate.toFixed(1)}%</b> <span class="lift up">+${d.synergyLift.toFixed(1)}%</span><span class="sub">${fmtCompact(d.matches)} игр</span></span>
</div>`,
        )
        .join('')}</div>`
    : '<div class="empty-box">Данные синергий временно недоступны.</div>';

  const countersHtml = report.topCounters.length
    ? `<div class="pair-list">${report.topCounters
        .map(
          (c) => `<div class="pair-row">
  <span class="pair-left">${avatar(c.counter.name, c.counter.imageUrl, 'hic sm')}<b>${escape(c.counter.name)}</b><span style="color:var(--loss)">▶</span>${avatar(c.hero.name, c.hero.imageUrl, 'hic sm')}<span>${escape(c.hero.name)}</span></span>
  <span class="pair-right"><b style="color:var(--loss)">${c.matchupWinrate.toFixed(1)}%</b> <span class="lift dn">−${c.edgeLoss.toFixed(1)}%</span><span class="sub">${fmtCompact(c.matches)} игр</span></span>
</div>`,
        )
        .join('')}</div>`
    : '<div class="empty-box">Данные контрпиков временно недоступны.</div>';

  const body = `<p class="eyebrow">Deadlock · Глобальная мета патча</p>
<h1>Тир-лист героев</h1>
<div class="meta-kpis">
  <div class="mk"><span>Героев в выборке</span><b>${report.heroes.length}</b><small>~${fmtCompact(report.approxMatches)} матчей</small></div>
  <div class="mk"><span>Лидер винрейта</span><b style="color:var(--accent)">${escape(topWr?.name ?? '—')}</b><small>${topWr ? `${topWr.winrate.toFixed(1)}% WR · ${fmtCompact(topWr.matches)} игр` : 'нет данных'}</small></div>
  <div class="mk"><span>Частый пик</span><b>${escape(topPick?.name ?? '—')}</b><small>${topPick ? `${topPick.pickRatePct.toFixed(1)}% пикрейт · ${topPick.winrate.toFixed(1)}% WR` : 'нет данных'}</small></div>
  <div class="mk"><span>Лучшая синергия</span><b style="color:var(--side-b)">${escape(topDuo ? `${topDuo.heroA.name} + ${topDuo.heroB.name}` : '—')}</b><small>${topDuo ? `${topDuo.duoWinrate.toFixed(1)}% (+${topDuo.synergyLift.toFixed(1)}%)` : 'нет данных'}</small></div>
</div>
<section class="panel">
  <div class="panel-head">
    <div><h2>Тир-лист S–D</h2><span id="dlMetaCount" class="ph-sub">${report.heroes.length} из ${report.heroes.length} · клик по колонке сортирует</span></div>
    <div class="meta-tools">
      <div class="seg" role="tablist">${tierButtons}</div>
      <input id="dlMetaSearch" class="meta-search" type="search" placeholder="Найти героя…">
    </div>
  </div>
  ${
    report.heroes.length
      ? `<div class="scroll-x"><table>
    <thead><tr>
      <th data-msort="score" class="on">Тир</th>
      <th data-msort="name">Герой</th>
      <th data-msort="wr" class="num">WR%</th>
      <th data-msort="pick" class="num">Пикрейт</th>
      <th data-msort="kda" class="num">KDA</th>
      <th data-msort="acc" class="num">Точность</th>
      <th data-msort="dmg" class="num">Урон</th>
      <th data-msort="obj" class="num">Объекты</th>
      <th data-msort="denies" class="num">Денаи</th>
    </tr></thead>
    <tbody id="dlMetaBody">${rowsHtml}</tbody>
  </table></div>`
      : '<div class="empty-box">Сводка меты временно недоступна от deadlock-api.com.</div>'
  }
</section>
<div class="meta-dual">
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Топ-8 дуо-связок патча</h2><span class="ph-sub">по чистому приросту синергии</span></div>
    ${duosHtml}
  </section>
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Топ-8 жёстких контрпиков</h2><span class="ph-sub">просадка WR жертвы от базы</span></div>
    ${countersHtml}
  </section>
</div>`;

  return shell('Мета и тир-лист героев Deadlock', 'meta', body, options.draftUrl, `<script>${META_CLIENT_SCRIPT}</script>`);
}

function clipText(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, Math.max(1, max - 1))}…`;
}

/** Генерирует векторную OpenGraph-визитку 1200×630 для предпросмотра профиля Deadlock в Discord и соцсетях. */
export function renderDeadlockPlayerCardSvg(card: DeadlockPlayerCard): string {
  const rankColor = card.rank?.color ?? '#b8d94e';
  const rankLabel = card.rank?.label ?? 'Без ранга';
  const pct = card.metaSummary.rankPercentile;
  const rankSub = pct ? `ВЫШЕ ${pct.percentileBetter.toFixed(1)}% · ТОП ${pct.topPct.toFixed(1)}%` : `STEAM3 #${card.accountId}`;
  const score = Math.max(0, Math.min(100, Math.round(card.advanced.impactScore)));
  const r = 56;
  const circ = 2 * Math.PI * r;
  const dash = ((score / 100) * circ).toFixed(1);
  const rec = card.advanced.periods.find((p) => p.key === 'last20');

  const kpis = [
    { label: 'ВИНРЕЙТ', value: `${card.totals.winrate.toFixed(1)}%`, sub: `${card.totals.wins}W · ${card.totals.losses}L`, col: wrTone(card.totals.winrate) },
    { label: 'ПОСЛ. 20', value: rec && rec.matches > 0 ? `${rec.winrate.toFixed(0)}%` : '—', sub: rec ? `${rec.wins}W · ${rec.losses}L` : 'нет игр', col: rec ? wrTone(rec.winrate) : '#9aa3b2' },
    { label: 'БОЕВОЙ KDA', value: card.totals.kda.toFixed(2), sub: `${card.totals.avgKills}/${card.totals.avgDeaths}/${card.totals.avgAssists}`, col: '#f6f3eb' },
    { label: 'ДУШИ / МИН', value: String(Math.round(card.totals.networthPerMin)), sub: `урон ${Math.round(card.totals.damagePerMin)}/м`, col: '#f5a623' },
    { label: 'ТОЧНОСТЬ', value: card.advanced.accuracyPct !== null ? `${card.advanced.accuracyPct.toFixed(1)}%` : '—', sub: `MVP: ${card.advanced.mvpCounts[0] + card.advanced.mvpCounts[1] + card.advanced.mvpCounts[2]}`, col: '#5eb2ff' },
  ];

  const kpiSvg = kpis
    .map((k, i) => {
      const x = 64 + i * 218;
      return `<g transform="translate(${x},222)">
    <rect width="202" height="114" rx="18" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.11)"/>
    <text x="20" y="34" fill="rgba(242,238,230,0.48)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13" letter-spacing="1.6">${escape(k.label)}</text>
    <text x="20" y="76" fill="${k.col}" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="34" font-weight="700">${escape(k.value)}</text>
    <text x="20" y="99" fill="rgba(242,238,230,0.58)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13">${escape(k.sub)}</text>
  </g>`;
    })
    .join('');

  const mainsSvg = card.topHeroes
    .slice(0, 3)
    .map((h, i) => {
      const x = 64 + i * 362;
      const bw = Math.max(12, Math.min(286, Math.round((h.winrate / 100) * 286)));
      return `<g transform="translate(${x},368)">
    <rect width="346" height="106" rx="16" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.1)"/>
    <text x="22" y="38" fill="#f6f3eb" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="22" font-weight="700">${escape(clipText(h.name, 16))}</text>
    <text x="324" y="38" text-anchor="end" fill="${wrTone(h.winrate)}" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="20" font-weight="700">${h.winrate.toFixed(1)}%</text>
    <text x="22" y="64" fill="rgba(242,238,230,0.58)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13">${h.matches} игр · KDA ${h.kda.toFixed(2)} · ${Math.round(h.networthPerMin)}/м</text>
    <rect x="22" y="80" width="286" height="8" rx="4" fill="rgba(255,255,255,0.08)"/>
    <rect x="22" y="80" width="${bw}" height="8" rx="4" fill="${wrTone(h.winrate)}"/>
  </g>`;
    })
    .join('');

  const formSvg = card.recentMatches
    .slice(0, 12)
    .map((m, i) => {
      const x = 64 + i * 32;
      const fill = m.win ? '#9be05a' : '#ef6c66';
      return `<rect x="${x}" y="502" width="24" height="24" rx="6" fill="${fill}" fill-opacity="0.24" stroke="${fill}" stroke-opacity="0.72"/>
  <text x="${x + 12}" y="519" text-anchor="middle" fill="${fill}" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13" font-weight="700">${m.win ? 'W' : 'L'}</text>`;
    })
    .join('');

  const summary = clipText(card.coach.summary || `${card.advanced.archetype} · ${card.totals.matches} матчей`, 72);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="Карточка игрока ${escape(card.name)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#09111f"/>
      <stop offset="55%" stop-color="#050913"/>
      <stop offset="100%" stop-color="#0a0e1d"/>
    </linearGradient>
    <radialGradient id="gL" cx="14%" cy="10%" r="55%">
      <stop offset="0%" stop-color="#b8d94e" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#b8d94e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gR" cx="88%" cy="12%" r="52%">
      <stop offset="0%" stop-color="#5eb2ff" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#5eb2ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#gL)"/>
  <rect width="1200" height="630" fill="url(#gR)"/>
  <rect x="28" y="28" width="1144" height="574" rx="28" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
  <rect x="64" y="64" width="6" height="118" rx="3" fill="${escape(rankColor)}"/>
  <text x="88" y="88" fill="#b8d94e" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="14" letter-spacing="3.2">DEADLOCK · SCOUTING CARD</text>
  <text x="88" y="144" fill="#f6f3eb" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="52" font-weight="700">${escape(clipText(card.name, 20))}</text>
  <text x="88" y="177" fill="${escape(rankColor)}" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="18" font-weight="700">${escape(rankLabel.toUpperCase())}</text>
  <text x="${88 + Math.min(260, rankLabel.length * 12 + 24)}" y="177" fill="rgba(242,238,230,0.62)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="15">${escape(rankSub)} · ${escape(card.advanced.archetype)}</text>
  <g transform="translate(1062,124)">
    <circle r="${r}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" stroke-width="10"/>
    <circle r="${r}" fill="none" stroke="#b8d94e" stroke-width="10" stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90)"/>
    <text y="6" text-anchor="middle" fill="#f6f3eb" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="34" font-weight="700">${escape(card.advanced.impactGrade)}</text>
    <text y="28" text-anchor="middle" fill="#b8d94e" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="13">${score}/100</text>
  </g>
  ${kpiSvg}
  ${mainsSvg}
  ${formSvg}
  <text x="468" y="519" fill="rgba(242,238,230,0.78)" font-family="DejaVu Sans,Segoe UI,Inter,sans-serif" font-size="16">${escape(summary)}</text>
  <line x1="64" y1="554" x2="1136" y2="554" stroke="rgba(255,255,255,0.09)"/>
  <text x="64" y="582" fill="rgba(242,238,230,0.45)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="14">vichesuki.bothost.tech · /deadlock/player/${card.accountId}</text>
  <text x="1136" y="582" text-anchor="end" fill="rgba(242,238,230,0.45)" font-family="DejaVu Sans Mono,ui-monospace,Consolas,monospace" font-size="14">api.deadlock-api.com/v1 · ${card.totals.matches} матчей</text>
</svg>`;
}
