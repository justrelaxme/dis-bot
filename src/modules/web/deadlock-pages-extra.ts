import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import type {
  CompareReport,
  DeadlockMatchDetail,
  DeadlockMatchPlayerRow,
  DuoComboTip,
  DuoPlanReport,
  MatchGoldBreakdown,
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
.empty-box { padding: 2.2rem 1.4rem; text-align: center; color: var(--muted); font-size: 0.88rem; }
.foot { margin-top: 2.4rem; padding-top: 1rem; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.59rem; color: var(--faint); }

@media (max-width: 960px) {
  .dual-form { grid-template-columns: 1fr; }
  .swap-btn { justify-self: center; }
  .duel-banner, .m-banner, .cmp-grid, .gold-cmp { grid-template-columns: 1fr; }
  .db-side.b { flex-direction: row; text-align: left; }
  .mb-team.sapphire { text-align: left; }
}
`;

function shell(title: string, active: 'compare' | 'duo' | 'match', body: string, draftUrl?: string | null, extraScript = ''): string {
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
    <a class="chip${active === 'compare' ? ' active' : ''}" href="/deadlock/compare">⚔ Сравнить 1v1</a>
    <a class="chip${active === 'duo' ? ' active' : ''}" href="/deadlock/duo">✦ Дуо-синергии</a>
    <a class="chip" href="/world/deadlock">Планета</a>
    <a class="chip" href="/worlds">Система</a>
  </div>
  <div class="nav-row">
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

function renderMatchTeamTable(title: string, color: string, rows: readonly DeadlockMatchPlayerRow[], focusId: number | null): string {
  return `<section class="panel">
  <div class="panel-head"><h2 style="color:${color}">${escape(title)}</h2><span class="ph-sub">${rows.length} игроков · клик по нику открывает профиль</span></div>
  <div class="scroll-x"><table>
    <thead><tr><th>Игрок / герой</th><th class="num">K / D / A</th><th class="num">Души</th><th class="num">Урон</th><th class="num">Объекты</th><th class="num">Хил</th><th class="num">LH / DN</th><th class="num">Точность</th><th class="num">Ур.</th></tr></thead>
    <tbody>${rows
      .map((r) => {
        const mvp = r.mvpRank ? `<span class="mvp">MVP #${r.mvpRank}</span>` : '';
        const laneTxt = r.lane ? ` · линия ${r.lane}` : '';
        const focusCls = focusId && r.accountId === focusId ? ' class="focus-row"' : '';
        const nameHtml = r.accountId > 0 ? `<a href="/deadlock/player/${r.accountId}"><b>${escape(r.name)}</b></a>` : `<b>${escape(r.name)}</b>`;
        return `<tr${focusCls}>
  <td><span class="pcell">${avatar(r.heroName, r.heroImageUrl, 'hic sm')}<span>${nameHtml}${mvp}<span class="sub">${escape(r.heroName)}${laneTxt}${r.abandoned ? ' · ЛИВ' : ''}</span></span></span></td>
  <td class="num">${r.kills} / ${r.deaths} / ${r.assists}<span class="sub">KDA ${r.kda.toFixed(2)}</span></td>
  <td class="num">${fmtCompact(r.netWorth)}<span class="sub">${r.soulsPerMin}/м</span></td>
  <td class="num">${fmtCompact(r.playerDamage)}<span class="sub">${r.damageSharePct}%</span><div class="dbar"><i style="width:${Math.min(100, r.damageSharePct * 2.5)}%;background:${color}"></i></div></td>
  <td class="num">${fmtCompact(r.objDamage)}</td>
  <td class="num">${fmtCompact(r.healing)}<span class="sub">${r.mitigated > 0 ? `блок ${fmtCompact(r.mitigated)}` : '—'}</span></td>
  <td class="num">${r.lastHits} / ${r.denies}</td>
  <td class="num">${r.accuracyPct !== null ? `${r.accuracyPct.toFixed(0)}%` : '—'}<span class="sub">${r.critPct !== null ? `${r.critPct.toFixed(0)}% крит` : '—'}</span></td>
  <td class="num">${r.level || '—'}</td>
</tr>`;
      })
      .join('')}</tbody>
  </table></div>
</section>`;
}

export const MATCH_CLIENT_SCRIPT = String.raw`(function () {
  var elData = document.getElementById('dlLeadData');
  var svg = document.getElementById('dlLeadSvg');
  var tip = document.getElementById('dlLeadTip');
  if (!elData || !svg) return;
  var payload = JSON.parse(elData.textContent || '{}');
  var pts = payload.timeline || [];
  var bosses = payload.midBosses || [];
  if (pts.length < 2) return;
  var ns = 'http://www.w3.org/2000/svg';
  function n(tag, a, t) {
    var e = document.createElementNS(ns, tag);
    if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, String(a[k])); });
    if (t != null) e.textContent = String(t);
    return e;
  }
  var W = 960, H = 200, pL = 54, pR = 20, pT = 18, pB = 26;
  var cw = W - pL - pR, ch = H - pT - pB;
  var maxSec = Math.max(pts[pts.length - 1].sec, 1);
  var maxAbs = Math.max(2500, Math.max.apply(null, pts.map(function (p) { return Math.abs(p.lead); })) * 1.15);
  var xOf = function (s) { return pL + (s / maxSec) * cw; };
  var yOf = function (v) { return pT + (0.5 - (v / (maxAbs * 2))) * ch; };
  var midY = yOf(0);
  var fmtK = function (v) { var a = Math.abs(v); return (v >= 0 ? '+' : '−') + (a >= 1000 ? (a / 1000).toFixed(1) + 'k' : String(a)); };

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
    svg.appendChild(n('polygon', { points: bx + ',' + (midY - 6) + ' ' + (bx + 6) + ',' + midY + ' ' + bx + ',' + (midY + 6) + ' ' + (bx - 6) + ',' + midY, fill: col, stroke: '#060a14', 'stroke-width': '1.2' }, null));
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
      tip.textContent = p.label + ' · ' + (p.lead >= 0 ? 'Amber ' : 'Sapphire ') + fmtK(Math.abs(p.lead)) + ' (' + (p.amberNw / 1000).toFixed(1) + 'k / ' + (p.sapphireNw / 1000).toFixed(1) + 'k)';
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
  const leadJson = JSON.stringify({ timeline: m.timeline, midBosses: m.midBosses }).replaceAll('<', '\\u003c');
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
</div>`;

  return shell(
    `Матч #${m.matchId} (${m.amberKills}:${m.sapphireKills}) — Deadlock`,
    'match',
    body,
    options.draftUrl,
    m.timeline.length >= 2 ? `<script id="dlLeadData" type="application/json">${leadJson}</script><script>${MATCH_CLIENT_SCRIPT}</script>` : '',
  );
}
