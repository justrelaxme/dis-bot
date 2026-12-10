/**
 * Минималистичная витрина `/apps` (иконка + название + 2–3 тезиса)
 * и продуктовые страницы `/apps/:id` с живыми интерактивными превью
 * (Canvas 2D-реплей, мини-Gridshot, Web Audio саундпад + VU, пресеты прицела,
 * Dota GSI/Рошан, симулятор пити ×10, пинг-радар, табло OBS).
 */

export const APPS_VISUAL_STYLE = `
:root {
  --bg: #03060f;
  --ink: #f1f5fc;
  --muted: #8f9fb8;
  --faint: #596984;
  --line: rgba(255, 255, 255, 0.08);
  --line-hi: rgba(255, 255, 255, 0.19);
  --card: rgba(9, 14, 26, 0.68);
  --accent: #c8ff2e;
  --display: 'Unbounded', system-ui, sans-serif;
  --body: 'Inter', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html { scroll-behavior: smooth; }
body {
  margin: 0; background: var(--bg); color: var(--ink); font-family: var(--body);
  line-height: 1.48; min-height: 100vh; overflow-x: hidden; -webkit-font-smoothing: antialiased;
}
.ambient-gl { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; opacity: 0.55; }
.aura {
  position: fixed; inset: 0; z-index: 0; pointer-events: none;
  background: radial-gradient(ellipse 60% 40% at 50% -12%, rgba(200,255,46,0.09), transparent 65%);
}
.topbar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 0.65rem; flex-wrap: wrap;
  padding: 0.72rem clamp(1rem, 3.2vw, 2.4rem);
  background: rgba(3, 6, 15, 0.76); backdrop-filter: blur(20px); border-bottom: 1px solid var(--line);
}
.nav-row { display: flex; align-items: center; gap: 0.36rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.3rem;
  padding: 0.3rem 0.7rem; border-radius: 999px;
  border: 1px solid var(--line); background: transparent;
  color: var(--muted); text-decoration: none;
  font-family: var(--mono); font-size: 0.61rem; transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.chip:hover { color: var(--ink); border-color: var(--line-hi); background: rgba(255,255,255,0.05); }
.chip.active { color: #050912; background: var(--accent); border-color: var(--accent); font-weight: 600; }

.wrap { position: relative; z-index: 2; max-width: 1120px; margin: 0 auto; padding: clamp(2.8rem, 6vw, 4.8rem) clamp(1.1rem, 3vw, 2rem) 4.5rem; }
.eyebrow { display: inline-flex; align-items: center; font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }

/* Minimal /apps index */
.min-hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap; margin-bottom: 2.2rem; }
.min-hero h1 { margin: 0; font-family: var(--display); font-size: clamp(2rem, 4.4vw, 3.2rem); letter-spacing: -0.03em; line-height: 1.05; }
.min-hero p { margin: 0.5rem 0 0; font-size: 0.92rem; color: var(--muted); }

.filters { display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 1.5rem; }
.flt-btn {
  padding: 0.34rem 0.78rem; border-radius: 999px;
  border: 1px solid transparent; background: rgba(255,255,255,0.035);
  color: var(--muted); font-family: var(--mono); font-size: 0.6rem; cursor: pointer; transition: all 0.15s ease;
}
.flt-btn:hover { color: var(--ink); background: rgba(255,255,255,0.08); }
.flt-btn.on { color: #050912; background: var(--ink); font-weight: 600; }

.mgrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.95rem; }
@media (max-width: 960px) { .mgrid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 580px) { .mgrid { grid-template-columns: 1fr; } }

.mcard {
  position: relative; display: flex; flex-direction: column;
  padding: 1.35rem 1.4rem 1.2rem; border-radius: 20px;
  border: 1px solid var(--line); background: var(--card);
  text-decoration: none; color: var(--ink);
  backdrop-filter: blur(12px); overflow: hidden;
  transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}
.mcard::before {
  content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.24s ease;
  background: radial-gradient(280px circle at var(--mx, 25%) var(--my, 20%), color-mix(in srgb, var(--ac) 16%, transparent), transparent 65%);
}
.mcard:hover {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--ac) 52%, rgba(255,255,255,0.14));
  background: rgba(12, 18, 34, 0.84);
}
.mcard:hover::before { opacity: 1; }
.mcard-top { position: relative; display: flex; align-items: flex-start; justify-content: space-between; gap: 0.8rem; }
.mcard-ico { width: 54px; height: 54px; border-radius: 15px; display: block; border: 1px solid rgba(255,255,255,0.12); box-shadow: 0 10px 26px rgba(0,0,0,0.42); transition: transform 0.22s ease; }
.mcard:hover .mcard-ico { transform: scale(1.06); }
.mcard-tag { font-family: var(--mono); font-size: 0.53rem; color: var(--faint); letter-spacing: 0.06em; text-transform: uppercase; }
.mcard h2 { position: relative; margin: 1.05rem 0 0; font-family: var(--display); font-size: 0.96rem; font-weight: 600; letter-spacing: -0.01em; }
.mcard-pts { position: relative; margin: 0.62rem 0 0; padding: 0; list-style: none; display: grid; gap: 0.26rem; flex: 1; }
.mcard-pts li { font-size: 0.79rem; color: var(--muted); padding-left: 0.85rem; position: relative; line-height: 1.38; }
.mcard-pts li::before { content: ''; position: absolute; left: 0; top: 0.56em; width: 4px; height: 4px; border-radius: 50%; background: var(--ac); opacity: 0.85; }
.mcard-foot {
  position: relative; display: flex; align-items: center; justify-content: space-between;
  margin-top: 1.15rem; padding-top: 0.78rem; border-top: 1px solid rgba(255,255,255,0.055);
  font-family: var(--mono); font-size: 0.58rem; color: var(--faint);
}
.mcard-go { color: var(--muted); transition: color 0.16s, transform 0.16s; }
.mcard:hover .mcard-go { color: var(--ac); transform: translateX(3px); }

.soon-bar { margin-top: 3rem; display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
.soon-lbl { font-family: var(--mono); font-size: 0.58rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--faint); margin-right: 0.35rem; }
.soon-pill { padding: 0.28rem 0.68rem; border-radius: 999px; border: 1px solid var(--line); background: rgba(255,255,255,0.02); font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }

/* Buttons */
.btn-pri, .btn-sec {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.48rem;
  padding: 0.72rem 1.3rem; border-radius: 12px;
  font-family: var(--display); font-size: 0.7rem; font-weight: 600;
  text-decoration: none; cursor: pointer; border: 1px solid transparent;
  transition: transform 0.15s ease, box-shadow 0.2s ease, background 0.15s ease;
}
.btn-pri { background: var(--btn-ac, var(--accent)); color: #050912; box-shadow: 0 10px 28px color-mix(in srgb, var(--btn-ac, var(--accent)) 28%, transparent); }
.btn-pri:hover { transform: translateY(-2px); box-shadow: 0 15px 36px color-mix(in srgb, var(--btn-ac, var(--accent)) 44%, transparent); }
.btn-pri.disabled { opacity: 0.4; pointer-events: none; box-shadow: none; }
.btn-sec { background: rgba(255,255,255,0.05); color: var(--ink); border-color: var(--line-hi); }
.btn-sec:hover { background: rgba(255,255,255,0.11); transform: translateY(-1px); }
.copy-btn {
  flex-shrink: 0; padding: 0.28rem 0.6rem; border-radius: 8px;
  border: 1px solid var(--line-hi); background: rgba(255,255,255,0.06);
  color: var(--ink); font-family: var(--mono); font-size: 0.56rem; cursor: pointer;
}
.copy-btn:hover { background: rgba(255,255,255,0.14); }

/* Dedicated /apps/:id product page */
.back-link { display: inline-flex; align-items: center; gap: 0.35rem; font-family: var(--mono); font-size: 0.64rem; color: var(--muted); text-decoration: none; margin-bottom: 1.6rem; }
.back-link:hover { color: var(--ink); }
.p-hero { display: flex; align-items: center; justify-content: space-between; gap: 1.8rem; flex-wrap: wrap; }
.p-ident { display: flex; align-items: center; gap: 1.15rem; max-width: 660px; }
.p-ico { width: 76px; height: 76px; border-radius: 20px; border: 1px solid var(--line-hi); box-shadow: 0 18px 44px rgba(0,0,0,0.55); flex-shrink: 0; }
.p-ident h1 { margin: 0; font-family: var(--display); font-size: clamp(1.45rem, 3vw, 2.3rem); letter-spacing: -0.025em; }
.p-ident p { margin: 0.38rem 0 0; font-size: 0.94rem; color: var(--muted); }
.p-meta { font-family: var(--mono); font-size: 0.6rem; color: var(--faint); margin-top: 0.35rem; }
.p-cta { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }

.stage-shell { margin-top: 2rem; perspective: 1300px; }
.stage-win {
  border-radius: 22px; overflow: hidden; border: 1px solid var(--line-hi);
  background: linear-gradient(160deg, rgba(13, 21, 39, 0.92), rgba(5, 9, 19, 0.96));
  box-shadow: 0 30px 84px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.12);
  transition: transform 0.18s ease-out;
}
.stage-chrome {
  display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
  padding: 0.66rem 1rem; border-bottom: 1px solid var(--line); background: rgba(4, 7, 15, 0.78);
}
.win-dots { display: inline-flex; gap: 6px; }
.win-dots i { width: 10px; height: 10px; border-radius: 50%; display: block; opacity: 0.8; }
.stage-hint { font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }
.stage-live-badge { font-family: var(--mono); font-size: 0.54rem; letter-spacing: 0.1em; text-transform: uppercase; padding: 0.16rem 0.52rem; border-radius: 999px; background: color-mix(in srgb, var(--st-ac, var(--accent)) 15%, transparent); border: 1px solid color-mix(in srgb, var(--st-ac, var(--accent)) 52%, transparent); color: var(--st-ac, var(--accent)); }
.stage-view { padding: 1.15rem; }
.stage-view .app-art { width: 100%; max-height: 440px; height: auto; display: block; border-radius: 14px; }
.stage-canvas { width: 100%; height: 340px; display: block; border-radius: 14px; border: 1px solid var(--line-hi); background: #060b16; cursor: crosshair; }
.stage-subbar { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.75rem; }
.stage-ctrl { display: flex; align-items: center; gap: 0.36rem; flex-wrap: wrap; }
.mini-btn {
  padding: 0.32rem 0.68rem; border-radius: 8px;
  border: 1px solid var(--line-hi); background: rgba(255,255,255,0.055);
  color: var(--ink); font-family: var(--mono); font-size: 0.6rem; cursor: pointer; transition: all 0.14s;
}
.mini-btn:hover { background: rgba(255,255,255,0.13); }
.mini-btn.on { background: var(--st-ac, var(--accent)); color: #050912; border-color: transparent; font-weight: 600; }
.stage-readout { font-family: var(--mono); font-size: 0.64rem; color: #b9c9e2; }

.demo-panel { height: 340px; border-radius: 14px; border: 1px solid var(--line-hi); background: #070b15; padding: 1.25rem; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; }
.pad-grid-demo { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.75rem; flex: 1; }
.sfx-pad {
  border-radius: 14px; border: 1px solid color-mix(in srgb, var(--pc) 55%, transparent);
  background: color-mix(in srgb, var(--pc) 13%, rgba(8,12,24,0.9));
  color: var(--ink); font-family: var(--display); font-size: 0.76rem; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.25rem; transition: all 0.12s;
}
.sfx-pad small { font-family: var(--mono); font-size: 0.54rem; color: var(--muted); }
.sfx-pad:hover { background: color-mix(in srgb, var(--pc) 22%, rgba(8,12,24,0.9)); }
.sfx-pad.hit { transform: scale(0.95); box-shadow: 0 0 28px color-mix(in srgb, var(--pc) 55%, transparent); }
.vu-track { height: 10px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; margin-top: 0.8rem; }
.vu-fill { height: 100%; width: 8%; background: linear-gradient(90deg, #6ee0a8, #c8ff2e 70%, #ff4655); transition: width 0.08s ease-out; }
.scrim-bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 1rem; padding: 1.2rem 1.5rem; border-radius: 16px; border: 1px solid rgba(183,148,255,0.55); background: linear-gradient(90deg, rgba(245,166,35,0.16), rgba(18,13,34,0.94) 36%, rgba(18,13,34,0.94) 64%, rgba(94,178,255,0.16)); }
.scrim-team { font-family: var(--display); font-size: clamp(0.9rem, 1.6vw, 1.25rem); font-weight: 700; }
.scrim-score { font-family: var(--display); font-size: clamp(1.6rem, 3vw, 2.5rem); font-weight: 700; letter-spacing: 0.08em; }
.scrim-pause { text-align: center; padding: 0.56rem 0.9rem; border-radius: 10px; background: rgba(255,70,85,0.18); border: 1px solid rgba(255,70,85,0.65); font-family: var(--mono); font-size: 0.74rem; color: #ff9ea6; letter-spacing: 0.1em; }
.dota-timers { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.6rem; }
.dt-box { padding: 0.75rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.03); text-align: center; }
.dt-box span { display: block; font-family: var(--mono); font-size: 0.54rem; color: var(--faint); text-transform: uppercase; }
.dt-box b { display: block; margin-top: 4px; font-family: var(--mono); font-size: 0.96rem; color: #ffd27d; }
.dota-picks { display: grid; gap: 0.48rem; }
.dp-row { display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.85rem; border-radius: 10px; background: rgba(255,255,255,0.035); border: 1px solid var(--line); font-family: var(--mono); font-size: 0.74rem; }
.wish-big { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.wish-num { font-family: var(--display); font-size: 3rem; font-weight: 700; line-height: 1; }
.wish-bar { height: 14px; border-radius: 999px; background: rgba(255,255,255,0.08); overflow: hidden; }
.wish-fill { height: 100%; border-radius: 999px; transition: width 0.18s ease, background 0.18s ease; }
.wish-chips { display: flex; gap: 0.45rem; flex-wrap: wrap; }
.w-chip { padding: 0.3rem 0.66rem; border-radius: 8px; font-family: var(--mono); font-size: 0.66rem; border: 1px solid var(--line-hi); background: rgba(255,255,255,0.04); }
.w-chip.gold { border-color: rgba(255,213,120,0.7); background: rgba(255,213,120,0.18); color: #ffe394; font-weight: 600; }

.p-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.8rem; margin-top: 1.5rem; }
@media (max-width: 600px) { .p-metrics { grid-template-columns: 1fr; } }
.pm-box { padding: 0.95rem 1.1rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card); }
.pm-box b { display: block; font-family: var(--display); font-size: 1.08rem; color: var(--st-ac, var(--accent)); }
.pm-box span { display: block; margin-top: 0.15rem; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }

.p-feats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.85rem; margin-top: 1.8rem; }
@media (max-width: 860px) { .p-feats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 560px) { .p-feats { grid-template-columns: 1fr; } }
.pf-box { padding: 1.05rem 1.12rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card); }
.pf-box b { display: block; font-size: 0.84rem; color: var(--ink); }
.pf-box span { display: block; margin-top: 0.28rem; font-size: 0.77rem; color: var(--muted); line-height: 1.45; }

.p-cmd { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; margin-top: 1.5rem; padding: 0.72rem 0.95rem; border-radius: 13px; border: 1px solid var(--line); background: rgba(4,7,15,0.88); font-family: var(--mono); font-size: 0.66rem; }
.p-cmd code { overflow-x: auto; white-space: nowrap; color: #dbe7fa; }

.p-details { margin-top: 0.9rem; padding: 0.78rem 1rem; border-radius: 14px; border: 1px solid var(--line); background: var(--card); font-size: 0.8rem; color: var(--muted); }
.p-details summary { cursor: pointer; font-family: var(--mono); font-size: 0.64rem; color: var(--ink); list-style: none; display: flex; justify-content: space-between; }
.p-details summary::after { content: '＋'; color: var(--st-ac, var(--accent)); }
.p-details[open] summary::after { content: '−'; }
.p-details ol, .p-details ul { margin: 0.65rem 0 0.25rem; padding-left: 1.25rem; display: grid; gap: 0.28rem; }
.sha-row { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; margin-top: 0.65rem; padding-top: 0.55rem; border-top: 1px solid var(--line); font-family: var(--mono); font-size: 0.56rem; color: var(--faint); word-break: break-all; }

.p-pager { display: flex; justify-content: space-between; gap: 0.8rem; flex-wrap: wrap; margin-top: 2.6rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
.pager-link { display: inline-flex; align-items: center; gap: 0.55rem; padding: 0.55rem 0.9rem; border-radius: 13px; border: 1px solid var(--line); background: var(--card); color: var(--ink); text-decoration: none; font-family: var(--mono); font-size: 0.64rem; transition: border-color 0.16s, transform 0.16s; }
.pager-link:hover { border-color: var(--line-hi); transform: translateY(-1px); }
.pager-link img { width: 24px; height: 24px; border-radius: 6px; }

.cmp-wrap { border-radius: 18px; border: 1px solid var(--line); background: var(--card); overflow-x: auto; }
.cmp-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; min-width: 580px; }
.cmp-table th, .cmp-table td { padding: 0.72rem 0.95rem; border-bottom: 1px solid rgba(255,255,255,0.06); text-align: left; }
.cmp-table th { font-family: var(--mono); font-size: 0.58rem; text-transform: uppercase; color: var(--faint); }
.foot { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--line); display: flex; justify-content: space-between; gap: 0.6rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.58rem; color: var(--faint); }
`;

export const APPS_SHOWCASE_SCRIPT = String.raw`(function () {
  function clr(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function mk(tag, cls, txt) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined) el.textContent = txt;
    return el;
  }
  function copyText(text, btn) {
    if (!text || !navigator.clipboard || !navigator.clipboard.writeText) return;
    navigator.clipboard.writeText(text).then(function () {
      if (!btn) return;
      var prev = btn.textContent;
      btn.textContent = '✓';
      setTimeout(function () { btn.textContent = prev; }, 1100);
    }).catch(function () {});
  }

  // Minimal /apps index: cursor glow & discipline filter
  document.querySelectorAll('.mcard').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  var filterBtns = Array.prototype.slice.call(document.querySelectorAll('[data-app-flt]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-app-card]'));
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-app-flt') || 'all';
      filterBtns.forEach(function (b) { b.className = 'flt-btn' + (b === btn ? ' on' : ''); });
      cards.forEach(function (c) {
        c.hidden = !(key === 'all' || c.getAttribute('data-disc') === key);
      });
    });
  });

  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () { copyText(btn.getAttribute('data-copy-text') || '', btn); });
  });

  // Dedicated /apps/:id page interactive window
  var stageWin = document.getElementById('stageWin');
  if (stageWin && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    stageWin.addEventListener('mousemove', function (e) {
      var r = stageWin.getBoundingClientRect();
      var nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      var ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      stageWin.style.transform = 'rotateY(' + (nx * 3.4).toFixed(2) + 'deg) rotateX(' + (-ny * 2.4).toFixed(2) + 'deg)';
    });
    stageWin.addEventListener('mouseleave', function () {
      stageWin.style.transform = 'rotateY(0deg) rotateX(0deg)';
    });
  }

  var host = document.getElementById('singleDemoHost');
  if (!host) return;
  var demoId = host.getAttribute('data-demo-id') || '';

  var audioCtx = null;
  function getAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    return audioCtx;
  }
  function playTone(kind) {
    var ac = getAudio();
    if (!ac) return;
    var now = ac.currentTime;
    function osc(type, f0, f1, dur, delay, gainVal) {
      var o = ac.createOscillator();
      var g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, now + delay);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + delay + dur);
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(gainVal, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(now + delay); o.stop(now + delay + dur + 0.02);
    }
    if (kind === 'hit') osc('triangle', 880, 520, 0.07, 0, 0.14);
    else if (kind === 'horn') [0, 0.13, 0.26].forEach(function (d, i) { osc('sawtooth', 440, 446, i === 2 ? 0.36 : 0.1, d, 0.07); });
    else if (kind === 'fanfare') [523, 659, 784, 1046].forEach(function (f, i) { osc('triangle', f, f, 0.24, i * 0.09, 0.11); });
    else if (kind === 'badum') { osc('sine', 160, 58, 0.14, 0, 0.2); osc('sine', 120, 48, 0.16, 0.15, 0.2); }
    else if (kind === 'beep') { osc('sine', 960, 960, 0.11, 0, 0.12); osc('sine', 1280, 1280, 0.14, 0.13, 0.12); }
    else if (kind === 'ok') { osc('sine', 587, 880, 0.18, 0, 0.12); osc('sine', 880, 1175, 0.22, 0.11, 0.1); }
    else if (kind === 'err') osc('sawtooth', 240, 130, 0.26, 0, 0.09);
  }
  function setupCanvas(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(260, canvas.clientWidth || 860);
    var h = 340;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  if (demoId === 'gigalock-studio') {
    clr(host);
    var c = mk('canvas', 'stage-canvas'), bar = mk('div', 'stage-subbar'), ctrl = mk('div', 'stage-ctrl');
    var bPlay = mk('button', 'mini-btn on', '❚❚ Плей'), bSpot = mk('button', 'mini-btn', '◎ Стоп-кадр'), bSp = mk('button', 'mini-btn', '1×');
    var out = mk('span', 'stage-readout', '07:44 · DXGI ddagrab · 60 FPS');
    ctrl.append(bPlay, bSpot, bSp); bar.append(ctrl, out); host.append(c, bar);
    var playing = true, spot = false, speed = 1, t = 0, last = 0;
    bPlay.onclick = function () { playing = !playing; bPlay.textContent = playing ? '❚❚ Плей' : '▶ Плей'; bPlay.className = 'mini-btn' + (playing ? ' on' : ''); };
    bSpot.onclick = function () { spot = !spot; bSpot.className = 'mini-btn' + (spot ? ' on' : ''); if (spot) t = 3.1; };
    bSp.onclick = function () { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; bSp.textContent = speed + '×'; };
    var heroes = [
      { n: 'HAZ', col: '#f5a623', x: function (u) { return 0.18 + u * 0.42; }, y: function (u) { return 0.78 - u * 0.36; }, cash: true },
      { n: 'ABR', col: '#f5a623', x: function (u) { return 0.14 + u * 0.22; }, y: function (u) { return 0.82 - u * 0.18; } },
      { n: 'PRX', col: '#f5a623', x: function (u) { return 0.26 + u * 0.26; }, y: function (u) { return 0.36 + Math.sin(u * 2) * 0.08; } },
      { n: 'LSH', col: '#5eb2ff', x: function (u) { return 0.82 - u * 0.2; }, y: function (u) { return 0.18 + u * 0.22; } },
      { n: 'INF', col: '#5eb2ff', x: function (u) { return 0.86 - u * 0.23; }, y: function (u) { return 0.48 - u * 0.04; } },
      { n: 'KLV', col: '#5eb2ff', x: function (u) { return 0.72 - u * 0.16; }, y: function (u) { return 0.74 - u * 0.22; } }
    ];
    (function loop(ts) {
      var dt = last ? Math.min(0.08, (ts - last) / 1000) : 0; last = ts;
      if (playing && !spot) t = (t + dt * 0.65 * speed) % 5;
      var u = Math.min(1, t / 3.4), s = setupCanvas(c), ctx = s.ctx, w = s.w, h = s.h;
      if (ctx) {
        ctx.fillStyle = '#070d19'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        for (var i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo((w * i) / 12, 0); ctx.lineTo((w * i) / 12, h); ctx.stroke(); }
        for (var j = 1; j < 6; j++) { ctx.beginPath(); ctx.moveTo(0, (h * j) / 6); ctx.lineTo(w, (h * j) / 6); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 14; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.9); ctx.quadraticCurveTo(w * 0.42, h * 0.5, w * 0.9, h * 0.1); ctx.stroke();
        heroes.forEach(function (hr) {
          ctx.strokeStyle = hr.col; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.45; ctx.beginPath();
          for (var k = 0; k <= 12; k++) { var uu = Math.max(0, u - (12 - k) * 0.032); var px = hr.x(uu) * w, py = hr.y(uu) * h; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
          ctx.stroke(); ctx.globalAlpha = 1;
          var cx = hr.x(u) * w, cy = hr.y(u) * h;
          if (hr.cash) { ctx.strokeStyle = '#f5a623'; ctx.setLineDash([3, 2]); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
          ctx.fillStyle = '#070d19'; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = hr.col; ctx.lineWidth = 2.8; ctx.stroke();
          ctx.fillStyle = '#eef3fb'; ctx.font = '700 8.5px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(hr.n, cx, cy);
        });
        if (spot || t > 3.1) {
          var fx = heroes[0].x(u) * w, fy = heroes[0].y(u) * h;
          var gr = ctx.createRadialGradient(fx, fy, 26, fx, fy, w * 0.42);
          gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(2,5,12,0.68)');
          ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = '#ef6c66'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(fx, fy, 28 + Math.sin(ts / 140) * 4, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(6,10,20,0.92)'; ctx.fillRect(20, h - 62, Math.min(430, w - 40), 44);
          ctx.strokeStyle = '#ef6c66'; ctx.lineWidth = 1.2; ctx.strokeRect(20, h - 62, Math.min(430, w - 40), 44);
          ctx.fillStyle = '#fff'; ctx.font = '700 10.5px "JetBrains Mono", monospace'; ctx.textAlign = 'left'; ctx.fillText('07:51 · Haze · Ульт готов + 3 400 душ на руках', 32, h - 43);
          ctx.fillStyle = '#c8ff2e'; ctx.font = '500 9.5px "JetBrains Mono", monospace'; ctx.fillText('demo_gototick 29760 · клип 1/12', 32, h - 26);
        }
      }
      out.textContent = '07:' + String(44 + Math.floor(u * 8)).padStart(2, '0') + ' · DXGI ddagrab · 60 FPS';
      requestAnimationFrame(loop);
    })(0);
  } else if (demoId === 'gigaaim-warmup') {
    clr(host);
    var ac = mk('canvas', 'stage-canvas'), ab = mk('div', 'stage-subbar'), actrl = mk('div', 'stage-ctrl');
    var bR = mk('button', 'mini-btn', 'Сброс'), bSn = mk('button', 'mini-btn on', '♪ Звук');
    var aout = mk('span', 'stage-readout', 'Очки: 0 · Точность: 100% · Серия: 0');
    actrl.append(bR, bSn); ab.append(actrl, aout); host.append(ac, ab);
    var hits = 0, miss = 0, streak = 0, soundOn = true, pops = [], targets = [];
    function spawn() {
      for (var n = 0; n < 25; n++) {
        var tx = 0.16 + Math.random() * 0.68, ty = 0.18 + Math.random() * 0.64;
        if (targets.every(function (o) { return Math.hypot(o.x - tx, o.y - ty) > 0.15; })) return { x: tx, y: ty, r: 22, born: performance.now() };
      }
      return { x: 0.5, y: 0.5, r: 22, born: performance.now() };
    }
    function syncA() { var acc = hits + miss ? Math.round((hits / (hits + miss)) * 100) : 100; aout.textContent = 'Очки: ' + (hits * 1000) + ' · Точность: ' + acc + '% · Серия: ' + streak; }
    function resetA() { hits = 0; miss = 0; streak = 0; targets = []; targets.push(spawn(), spawn(), spawn()); syncA(); }
    bR.onclick = resetA;
    bSn.onclick = function () { soundOn = !soundOn; bSn.className = 'mini-btn' + (soundOn ? ' on' : ''); };
    ac.addEventListener('mousedown', function (e) {
      var r = ac.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, w = Math.max(260, ac.clientWidth || 860), h = 340;
      var idx = targets.findIndex(function (tg) { return Math.hypot(tg.x * w - mx, tg.y * h - my) <= tg.r + 4; });
      if (idx !== -1) { var ht = targets.splice(idx, 1)[0]; pops.push({ x: ht.x * w, y: ht.y * h, age: 0 }); targets.push(spawn()); hits += 1; streak += 1; if (soundOn) playTone('hit'); }
      else { miss += 1; streak = 0; }
      syncA();
    });
    resetA();
    (function loop(ts) {
      var s = setupCanvas(ac), ctx = s.ctx, w = s.w, h = s.h;
      if (ctx) {
        ctx.fillStyle = '#11070d'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255,70,85,0.12)';
        var cx = w / 2, cy = h / 2;
        for (var i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 38, cy - 70); ctx.lineTo(cx + i * 135, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + i * 38, cy + 70); ctx.lineTo(cx + i * 135, 0); ctx.stroke(); }
        ctx.strokeRect(cx - 190, cy - 70, 380, 140);
        targets.forEach(function (tg) {
          var rad = tg.r * Math.min(1, (ts - tg.born) / 90), px = tg.x * w, py = tg.y * h;
          var gr = ctx.createRadialGradient(px - 6, py - 6, 2, px, py, rad);
          gr.addColorStop(0, '#ff9aa2'); gr.addColorStop(0.55, '#ff4655'); gr.addColorStop(1, '#8c1422');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
        });
        pops = pops.filter(function (p) { return p.age < 1; });
        pops.forEach(function (p) { p.age += 0.08; ctx.strokeStyle = 'rgba(200,255,46,' + (1 - p.age) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 14 + p.age * 26, 0, Math.PI * 2); ctx.stroke(); });
      }
      requestAnimationFrame(loop);
    })(0);
  } else if (demoId === 'gigasound-deck') {
    clr(host);
    var sp = mk('div', 'demo-panel'), sg = mk('div', 'pad-grid-demo'), vt = mk('div', 'vu-track'), vf = mk('div', 'vu-fill');
    vt.appendChild(vf);
    var tm = 0;
    [['Клаксон', 'Alt+Shift+1', '#c8ff2e', 'horn'], ['Фанфара', 'Alt+Shift+2', '#b794ff', 'fanfare'], ['Ба-дум', 'Alt+Shift+3', '#5eb2ff', 'badum'], ['Таймер', 'Alt+Shift+4', '#f5a623', 'beep'], ['Готово', 'Alt+Shift+5', '#6ee0a8', 'ok'], ['Ошибка', 'Alt+Shift+6', '#ff4655', 'err']].forEach(function (p) {
      var b = mk('button', 'sfx-pad'); b.type = 'button'; b.style.setProperty('--pc', p[2]);
      b.append(mk('span', '', p[0]), mk('small', '', p[1]));
      b.onclick = function () { playTone(p[3]); b.classList.add('hit'); vf.style.width = (72 + Math.round(Math.random() * 24)) + '%'; clearTimeout(tm); tm = setTimeout(function () { vf.style.width = '8%'; }, 420); setTimeout(function () { b.classList.remove('hit'); }, 180); };
      sg.appendChild(b);
    });
    sp.append(sg, vt); host.appendChild(sp);
  } else if (demoId === 'gigaval-clip') {
    clr(host);
    var vc = mk('canvas', 'stage-canvas'), vb = mk('div', 'stage-subbar'), vctrl = mk('div', 'stage-ctrl');
    var prs = [
      { n: 'Pro Cyan', col: '#00ffd5', l: 9, t: 2, g: 4, dot: false, code: '0;P;c;5;h;0;0t;1;0l;4;0o;2;1b;0' },
      { n: 'Dot Lime', col: '#c8ff2e', l: 0, t: 0, g: 0, dot: true, code: '0;P;c;1;d;1;z;3;0b;0;1b;0' },
      { n: 'Crimson', col: '#ff4655', l: 11, t: 2.5, g: 5, dot: false, code: '0;P;c;7;h;0;0t;2;0l;5;0o;3;1b;0' },
      { n: 'Mini White', col: '#ffffff', l: 6, t: 2, g: 2, dot: false, code: '0;P;h;0;0t;1;0l;3;0o;1;1b;0' }
    ];
    var bgs = [['#161b26', '#263042'], ['#c9b99b', '#a89677'], ['#1e354d', '#0e1c2b']], pi = 0, bi = 0;
    var cout = mk('button', 'mini-btn', prs[0].code); cout.onclick = function () { copyText(prs[pi].code, cout); };
    function drawV() {
      var s = setupCanvas(vc), ctx = s.ctx, w = s.w, h = s.h, pr = prs[pi]; if (!ctx) return;
      var gr = ctx.createLinearGradient(0, 0, w, h); gr.addColorStop(0, bgs[bi][0]); gr.addColorStop(1, bgs[bi][1]);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 60, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pr.col;
      if (pr.dot) ctx.fillRect(w / 2 - 3, h / 2 - 3, 6, 6);
      if (pr.l > 0) { ctx.fillRect(w / 2 - pr.t / 2, h / 2 - pr.g - pr.l, pr.t, pr.l); ctx.fillRect(w / 2 - pr.t / 2, h / 2 + pr.g, pr.t, pr.l); ctx.fillRect(w / 2 - pr.g - pr.l, h / 2 - pr.t / 2, pr.l, pr.t); ctx.fillRect(w / 2 + pr.g, h / 2 - pr.t / 2, pr.l, pr.t); }
      cout.textContent = pr.code;
    }
    prs.forEach(function (pr, i) { var b = mk('button', 'mini-btn' + (i === 0 ? ' on' : ''), pr.n); b.setAttribute('data-pr', String(i)); b.onclick = function () { pi = i; vctrl.querySelectorAll('[data-pr]').forEach(function (x, xi) { x.className = 'mini-btn' + (xi === i ? ' on' : ''); }); drawV(); }; vctrl.appendChild(b); });
    var bBg = mk('button', 'mini-btn', '◐ Фон'); bBg.onclick = function () { bi = (bi + 1) % bgs.length; drawV(); }; vctrl.appendChild(bBg);
    vb.append(vctrl, cout); host.append(vc, vb); requestAnimationFrame(drawV);
  } else if (demoId === 'gigadota-draft') {
    clr(host);
    var dp = mk('div', 'demo-panel'), dt = mk('div', 'dota-timers'), tR = mk('b', '', 'ЖИВ'), tW = mk('b', '', '01:12'), tS = mk('b', '', '00:18'), tB = mk('b', '', '+640g ✓');
    tB.style.color = '#6ee0a8';
    [['Рошан', tR], ['Wisdom', tW], ['Стак :45', tS], ['Байбек', tB]].forEach(function (x) { var bx = mk('div', 'dt-box'); bx.append(mk('span', '', x[0]), x[1]); dt.appendChild(bx); });
    var pk = mk('div', 'dota-picks');
    var sets = { pa: [['#1 Axe · Pos 3', '+4.9%'], ['#2 Razor · Pos 2', '+3.8%'], ['Контр-предметы', 'MKB · Blade Mail · Ghost']], pl: [['#1 Earthshaker · Pos 4', '+5.6%'], ['#2 Leshrac · Pos 2', '+4.4%'], ['Контр-предметы', 'Mjollnir · Shiva · Crimson']], bb: [['#1 Viper · Pos 2', '+4.7%'], ['#2 Slark · Pos 1', '+3.9%'], ['Контр-предметы', 'Silver Edge · Vessel']] };
    function showD(k) { clr(pk); sets[k].forEach(function (r) { var rw = mk('div', 'dp-row'), rg = mk('span', '', r[1]); rg.style.color = '#6ee0a8'; rw.append(mk('span', '', r[0]), rg); pk.appendChild(rw); }); }
    showD('pa'); dp.append(dt, pk);
    var db = mk('div', 'stage-subbar'), dctrl = mk('div', 'stage-ctrl'), rs = 0, ws = 72, ss = 18;
    var bRo = mk('button', 'mini-btn on', '☠ Рошан убит'); bRo.onclick = function () { rs = 480; }; dctrl.appendChild(bRo);
    [['vs PA', 'pa'], ['vs PL', 'pl'], ['vs Bristle', 'bb']].forEach(function (x) { var b = mk('button', 'mini-btn', x[0]); b.onclick = function () { showD(x[1]); }; dctrl.appendChild(b); });
    db.append(dctrl, mk('span', 'stage-readout', 'Valve GSI · :41930')); host.append(dp, db);
    setInterval(function () { if (rs > 0) { rs -= 1; tR.textContent = String(Math.floor(rs / 60)).padStart(2, '0') + ':' + String(rs % 60).padStart(2, '0'); } ws = ws > 0 ? ws - 1 : 420; ss = ss > 0 ? ss - 1 : 60; tW.textContent = '0' + Math.floor(ws / 60) + ':' + String(ws % 60).padStart(2, '0'); tS.textContent = '00:' + String(ss).padStart(2, '0'); }, 1000);
  } else if (demoId === 'gigawish-sync') {
    clr(host);
    var wp = mk('div', 'demo-panel'), wt = mk('div', 'wish-big'), wn = mk('div', 'wish-num', '68 / 90'), wo = mk('div', 'stage-readout', '');
    wt.append(wn, wo);
    var wb = mk('div', 'wish-bar'), wf = mk('div', 'wish-fill'); wb.appendChild(wf);
    var wch = mk('div', 'wish-chips'), hist = [['Furina · 29', false], ['Mona · 78', false], ['Arlecchino · 54', true]], pity = 68, rad = 2;
    var sl = mk('input'); sl.type = 'range'; sl.min = '0'; sl.max = '89'; sl.value = '68'; sl.style.width = '100%'; sl.style.accentColor = '#ffd578';
    function renW() {
      wn.textContent = pity + ' / 90'; wn.style.color = pity >= 74 ? '#ffd578' : '#7cd7ff';
      wf.style.width = Math.round((pity / 90) * 100) + '%'; wf.style.background = pity >= 74 ? 'linear-gradient(90deg,#f5a623,#ffd578)' : 'linear-gradient(90deg,#5eb2ff,#7cd7ff)';
      var rate = pity >= 73 ? Math.min(100, 0.6 + (pity - 72) * 6).toFixed(1) : '0.6';
      wo.textContent = 'Шанс 5★: ' + rate + '% · Radiance ' + '●'.repeat(rad) + '○'.repeat(3 - rad);
      sl.value = String(pity); clr(wch);
      hist.slice(-7).forEach(function (h) { wch.appendChild(mk('span', 'w-chip' + (h[1] ? ' gold' : ''), h[0])); });
    }
    sl.oninput = function () { pity = parseInt(sl.value, 10) || 0; renW(); };
    wp.append(wt, wb, sl, wch);
    var wbar = mk('div', 'stage-subbar'), b10 = mk('button', 'mini-btn on', '✦ Симуляция ×10');
    b10.onclick = function () {
      for (var i = 0; i < 10; i++) { pity += 1; var pr = pity >= 74 ? Math.min(1, 0.006 + (pity - 73) * 0.06) : 0.006; if (Math.random() < pr || pity >= 90) { var nm = ['Xilonen', 'Furina', 'Mavuika', 'Neuvillette']; hist.push([nm[Math.floor(Math.random() * nm.length)] + ' · ' + pity, true]); pity = 0; rad = (rad + 1) % 4; playTone('fanfare'); } }
      renW();
    };
    wbar.append(b10, mk('span', 'stage-readout', 'UIGF v2/v3/v4 · Paimon.moe')); host.append(wp, wbar); renW();
  } else if (demoId === 'gigaping-radar') {
    clr(host);
    var pc = mk('canvas', 'stage-canvas'), pb = mk('div', 'stage-subbar'), pctrl = mk('div', 'stage-ctrl'), pout = mk('span', 'stage-readout', '');
    var cls = [['Stockholm', 24], ['Warsaw', 28], ['Frankfurt', 32], ['Vienna', 37]], base = 24, lbl = 'Stockholm', pts = [];
    for (var qi = 0; qi < 48; qi++) pts.push(base + (Math.random() - 0.45) * 6);
    cls.forEach(function (cl, idx) { var b = mk('button', 'mini-btn' + (idx === 0 ? ' on' : ''), cl[0]); b.onclick = function () { lbl = cl[0]; base = cl[1]; pts = pts.map(function () { return base + (Math.random() - 0.45) * 7; }); pctrl.querySelectorAll('.mini-btn').forEach(function (x, xi) { x.className = 'mini-btn' + (xi === idx ? ' on' : ''); }); }; pctrl.appendChild(b); });
    pb.append(pctrl, pout); host.append(pc, pb);
    function drawP() {
      var s = setupCanvas(pc), ctx = s.ctx, w = s.w, h = s.h; if (!ctx) return;
      ctx.fillStyle = '#060e1a'; ctx.fillRect(0, 0, w, h);
      var bw = (w - 40) / pts.length, sum = 0, jit = 0;
      pts.forEach(function (v, i) { sum += v; if (i > 0) jit += Math.abs(v - pts[i - 1]); var bh = Math.min(h - 60, (v / 95) * (h - 60)); ctx.fillStyle = v > 65 ? '#ff5a5f' : v > 42 ? '#ffd27d' : '#5eb2ff'; ctx.fillRect(20 + i * bw, h - 26 - bh, Math.max(4, bw - 4), bh); });
      var avg = sum / pts.length, ay = h - 26 - (avg / 95) * (h - 60);
      ctx.strokeStyle = '#c8ff2e'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(20, ay); ctx.lineTo(w - 20, ay); ctx.stroke(); ctx.setLineDash([]);
      pout.textContent = lbl + ' · avg ' + avg.toFixed(0) + ' ms · jitter ' + (jit / (pts.length - 1)).toFixed(1) + ' ms';
    }
    drawP();
    setInterval(function () { pts.push(Math.max(8, base + (Math.random() - 0.45) * 6 + (Math.random() < 0.08 ? 38 : 0))); if (pts.length > 48) pts.shift(); drawP(); }, 550);
  } else if (demoId === 'gigascrim-agent') {
    clr(host);
    var scp = mk('div', 'demo-panel'); scp.style.justifyContent = 'center'; scp.style.gap = '1rem';
    var top = mk('div', 'scrim-bar'), tA = mk('div', 'scrim-team', 'AMBER HAND'), sc = mk('div', 'scrim-score', '2 : 1'), tB = mk('div', 'scrim-team', 'SAPPHIRE');
    tA.style.color = '#f5a623'; tB.style.color = '#5eb2ff'; tB.style.textAlign = 'right'; top.append(tA, sc, tB);
    var pe = mk('div', 'scrim-pause', '❚❚ ТЕХПАУЗА · ПРОБЛЕМА С ПОДКЛЮЧЕНИЕМ'); pe.hidden = true;
    scp.append(top, pe);
    var sa = 2, sb = 1, sbar = mk('div', 'stage-subbar'), sctrl = mk('div', 'stage-ctrl');
    var bA = mk('button', 'mini-btn', '+1 Amber'), bB = mk('button', 'mini-btn', '+1 Sapphire'), bPa = mk('button', 'mini-btn', '❚❚ Техпауза'), bRs = mk('button', 'mini-btn', 'Сброс');
    bA.onclick = function () { sa += 1; sc.textContent = sa + ' : ' + sb; };
    bB.onclick = function () { sb += 1; sc.textContent = sa + ' : ' + sb; };
    bPa.onclick = function () { pe.hidden = !pe.hidden; bPa.className = 'mini-btn' + (pe.hidden ? '' : ' on'); };
    bRs.onclick = function () { sa = 0; sb = 0; pe.hidden = true; bPa.className = 'mini-btn'; sc.textContent = '0 : 0'; };
    sctrl.append(bA, bB, bPa, bRs); sbar.append(sctrl, mk('span', 'stage-readout', 'SSE → http://127.0.0.1:42900/overlay'));
    host.append(scp, sbar);
  }
})();`;
