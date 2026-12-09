/**
 * Оформление витрины: единая система токенов, слоёв глубины и анимаций.
 *
 * Визуальный язык — космический атлас игровых миров: каждая дисциплина является отдельной
 * обитаемой планетой со своим акцентом (`--accent`), световыми ореолами и живым слоем частиц
 * на `<canvas>` (см. `cosmos.ts`). При этом сохраняется тактическая строгость турнирного
 * табло: панели со срезанными углами (`--panel`), стеклянная глубина с тонким верхним бликом,
 * акцидентная гарнитура `Unbounded` (вшита в `font.ts`) и моноширинные табличные цифры.
 */

import { FONT_FACE } from './font.js';

/** Геометрия сетки. Считается на сервере, поэтому размеры нужны и коду, и стилям. */
export const MATCH_H = 58;
/** Зазор между карточками — под номер матча над каждой. */
export const V_GAP = 20;
export const PITCH = MATCH_H + V_GAP;
export const COL_W = 208;
export const LINK_W = 44;

export const STYLE = `
${FONT_FACE}
:root {
  --ink:#090c12; --ink-2:#05070b;
  --sheet:rgba(17,22,31,.76); --sheet-solid:#121722; --sheet-2:rgba(28,36,50,.82);
  --rule:rgba(130,152,188,.2); --rule-hi:rgba(190,210,242,.34);
  --bone:#edf2fa; --dim:#98a5b9; --ember:#ff5449;
  --accent:#3fd4e8;
  /* Две стороны драфта: Amber Hand (тёплый янтарь) и Sapphire Flame (холодный сапфир). */
  --side-a:#f5a623; --side-b:#4da3ff;
  --mono: ui-monospace,'SF Mono','Cascadia Mono','JetBrains Mono',Consolas,'Liberation Mono',monospace;
  --sans: ui-sans-serif,system-ui,-apple-system,'Segoe UI Variable Display','Segoe UI',Roboto,sans-serif;
  --display: 'Unbounded', var(--sans);
  --match-h:${MATCH_H}px; --pitch:${PITCH}px; --col-w:${COL_W}px; --link-w:${LINK_W}px;
  --ease:cubic-bezier(.16,1,.3,1);
  --shadow: 0 18px 42px -18px rgba(0,3,10,.88);
  --glow: 0 0 28px -10px color-mix(in srgb, var(--accent) 52%, transparent);
  --cut:11px;
  --panel: polygon(var(--cut) 0, 100% 0, 100% calc(100% - var(--cut)), calc(100% - var(--cut)) 100%, 0 100%, 0 var(--cut));
}
* { box-sizing:border-box; }
html { -webkit-text-size-adjust:100%; scroll-behavior:smooth; background:var(--ink-2); }
body {
  margin:0; min-height:100vh; background:var(--ink); color:var(--bone); font-family:var(--sans);
  font-size:16px; line-height:1.5; overflow-x:hidden;
  background-image:
    radial-gradient(1100px 560px at 82% -8%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 64%),
    radial-gradient(920px 520px at 12% 104%, color-mix(in srgb, var(--accent) 9%, rgba(77,163,255,.12)), transparent 64%),
    linear-gradient(rgba(148,174,214,.032) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148,174,214,.032) 1px, transparent 1px);
  background-size:100% 100%, 100% 100%, 56px 56px, 56px 56px;
  background-attachment:fixed;
  transition:filter .38s var(--ease), transform .42s var(--ease);
}
body.warping .wrap, body.warping .band { opacity:0; transform:scale(1.045); transition:opacity .32s ease, transform .42s var(--ease); }
a { color:inherit; text-decoration:none; }
img { max-width:100%; }

/* Космический слой с частицами планеты и занавес гиперпрыжка. */
.cosmos { position:fixed; inset:0; width:100%; height:100%; z-index:0; pointer-events:none; }
.warp-veil {
  position:fixed; inset:0; z-index:90; pointer-events:none; opacity:0;
  background:radial-gradient(circle at 50% 46%, color-mix(in srgb, var(--warp-c, var(--accent)) 36%, #fff) 0%, color-mix(in srgb, var(--warp-c, var(--accent)) 22%, var(--ink-2)) 42%, var(--ink-2) 100%);
  transition:opacity .38s ease-in;
}
body.warping .warp-veil { opacity:.92; }

/* Тонкое зерно поверх атмосферы. */
body::after {
  content:''; position:fixed; inset:0; z-index:9; pointer-events:none; opacity:.028;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");
}

.skiplink { position:absolute; left:-999px; top:0; z-index:95; background:var(--sheet-solid);
  border:1px solid var(--accent); color:var(--bone); padding:.55rem .9rem; font-family:var(--mono);
  font-size:.8rem; }
.skiplink:focus { left:.6rem; top:.6rem; }

/* ── Полоса игрового арта ─────────────────────────────────────────────────────────────── */
.band {
  position:relative; z-index:1; display:flex; gap:2px; height:clamp(150px,22vw,248px);
  overflow:hidden; background:var(--ink-2);
  mask-image:linear-gradient(180deg, #000 45%, transparent 100%);
  -webkit-mask-image:linear-gradient(180deg, #000 45%, transparent 100%);
}
.band::after {
  content:''; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(110deg, transparent 35%, color-mix(in srgb, var(--accent) 18%, #fff) 50%, transparent 65%);
  transform:translateX(-110%); animation:sheen 1.8s var(--ease) .25s both;
}
@keyframes sheen { to { transform:translateX(120%); } }
.band figure { position:relative; flex:1 1 0; margin:0; overflow:hidden; isolation:isolate;
  clip-path:inset(0 0 100% 0); animation:wipe .62s var(--ease) both; animation-delay:var(--delay,0ms); }
.band img { width:100%; height:100%; object-fit:cover; object-position:center 28%;
  filter:grayscale(.92) contrast(1.16) brightness(.6); transform:scale(1.1);
  animation:settle 1.3s var(--ease) both; animation-delay:var(--delay,0ms); }
.band figure::before { content:''; position:absolute; inset:0; background:var(--accent);
  mix-blend-mode:color; opacity:.62; }
.band figure::after { content:''; position:absolute; inset:0;
  background:linear-gradient(180deg, rgba(9,12,18,.12) 0%, rgba(9,12,18,.94) 100%); }
@keyframes wipe { to { clip-path:inset(0); } }
@keyframes settle { to { transform:scale(1.01); } }
@media (max-width:720px) { .band figure:nth-child(n+4) { display:none; } }
@media (max-width:420px) { .band figure:nth-child(n+3) { display:none; } }
body.band-compact .band { height:clamp(92px,11vw,126px); opacity:.52; }
body.band-compact .wrap { margin-top:calc(-1 * clamp(4.2rem,8vw,6.2rem)); }

.wrap {
  max-width:80rem; margin:calc(-1 * clamp(4.8rem,9vw,8.2rem)) auto 0;
  padding:1.1rem 1.25rem 4.5rem; position:relative; z-index:2;
}

/* ── Стеклянная навигационная панель ─────────────────────────────────────────────────── */
.top {
  position:sticky; top:.7rem; z-index:30;
  display:flex; align-items:center; gap:1rem 1.4rem; flex-wrap:wrap;
  padding:.62rem 1rem; margin-bottom:2rem;
  background:rgba(10,14,22,.72);
  backdrop-filter:blur(16px) saturate(135%);
  -webkit-backdrop-filter:blur(16px) saturate(135%);
  border:1px solid var(--rule);
  box-shadow:0 12px 32px -18px #000, inset 0 1px 0 rgba(255,255,255,.07);
  clip-path:polygon(9px 0, 100% 0, 100% calc(100% - 9px), calc(100% - 9px) 100%, 0 100%, 0 9px);
}
.mark {
  display:inline-flex; align-items:center; gap:.58rem;
  font-family:var(--mono); font-size:.72rem; font-weight:700; letter-spacing:.22em;
  text-transform:uppercase; color:var(--bone); white-space:nowrap;
}
.mark::before {
  content:''; width:10px; height:10px; transform:rotate(45deg); flex:0 0 auto;
  background:var(--accent);
  box-shadow:0 0 14px var(--accent), 0 0 2px #fff;
  transition:transform .35s var(--ease);
}
.mark:hover::before { transform:rotate(135deg) scale(1.14); }
.top nav {
  display:flex; gap:.25rem .38rem; margin-left:auto; align-items:center;
  font-family:var(--mono); font-size:.72rem; letter-spacing:.1em; text-transform:uppercase;
  color:var(--dim); flex-wrap:wrap;
}
.top nav a {
  position:relative; padding:.34rem .58rem;
  border:1px solid transparent; transition:color .2s, border-color .2s, background .2s;
}
.top nav a::after {
  content:''; position:absolute; left:.58rem; right:.58rem; bottom:2px; height:1.5px;
  background:var(--accent); box-shadow:0 0 10px var(--accent);
  transform:scaleX(0); transform-origin:center; transition:transform .28s var(--ease);
}
.top nav a:hover, .top nav a:focus-visible { color:var(--bone); background:rgba(255,255,255,.035); }
.top nav a:hover::after, .top nav a:focus-visible::after { transform:scaleX(1); }
.top nav a[aria-current] {
  color:var(--bone);
  background:color-mix(in srgb, var(--accent) 12%, transparent);
  border-color:color-mix(in srgb, var(--accent) 36%, transparent);
}
.top nav a[aria-current]::after { transform:scaleX(1); }

@keyframes enter { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }

.eyebrow {
  display:inline-flex; align-items:center; gap:.55rem;
  font-family:var(--mono); font-size:.7rem; letter-spacing:.26em; text-transform:uppercase;
  color:var(--accent); margin:0 0 .55rem; animation:enter .48s var(--ease) both;
}
.eyebrow::before { content:''; width:18px; height:1.5px; background:var(--accent); box-shadow:0 0 8px var(--accent); }
h1 {
  font-family:var(--display); font-size:clamp(1.85rem,5vw,3.15rem); line-height:1.03;
  margin:0 0 .68rem; font-weight:800; letter-spacing:-.045em; text-transform:uppercase;
  text-wrap:balance; animation:enter .52s var(--ease) .04s both;
  text-shadow:0 12px 34px rgba(0,0,0,.55);
}
h2 {
  font-family:var(--mono); font-size:.76rem; letter-spacing:.22em; text-transform:uppercase;
  color:var(--dim); font-weight:600; margin:2.5rem 0 1rem;
  animation:enter .48s var(--ease) both;
}
h2::after {
  content:''; display:block; width:2.6rem; height:2px;
  background:linear-gradient(90deg, var(--accent), transparent);
  margin-top:.5rem; transform-origin:left; animation:swipe .6s var(--ease) .1s both;
}
@keyframes swipe { from { transform:scaleX(0); } to { transform:scaleX(1); } }
h3 { font-family:var(--display); margin:0 0 .32rem; font-size:1.22rem; letter-spacing:-.04em;
  text-transform:uppercase; font-weight:700; }
.lede { color:var(--dim); font-size:.96rem; margin:0 0 1.55rem; max-width:60ch;
  animation:enter .52s var(--ease) .08s both; }
.mono { font-family:var(--mono); }
.dim { color:var(--dim); }

.live { display:inline-flex; align-items:center; gap:.48rem; font-family:var(--mono);
  font-size:.69rem; letter-spacing:.16em; text-transform:uppercase; color:var(--ember); font-weight:600; }
.live::before { content:''; width:7px; height:7px; border-radius:50%; background:var(--ember);
  box-shadow:0 0 0 0 rgba(255,84,73,.65); animation:pulse 1.9s ease-out infinite; }
@keyframes pulse { 70%{box-shadow:0 0 0 10px rgba(255,84,73,0);} 100%{box-shadow:0 0 0 0 rgba(255,84,73,0);} }

.chip {
  display:inline-flex; align-items:center; gap:.35rem; font-family:var(--mono);
  font-size:.67rem; letter-spacing:.14em; text-transform:uppercase; color:var(--dim);
  background:rgba(255,255,255,.025); border:1px solid var(--rule); padding:.24rem .56rem;
  transition:color .2s, border-color .2s, background .2s, transform .2s var(--ease);
}
a.chip:hover, button.chip:hover { color:var(--bone); border-color:var(--accent); background:color-mix(in srgb, var(--accent) 12%, transparent); transform:translateY(-1px); }

/* ── Универсальные тактические кнопки ────────────────────────────────────────────────── */
.cta {
  position:relative; display:inline-flex; align-items:center; justify-content:center; gap:.55rem;
  font-family:var(--mono); font-size:.76rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase;
  padding:.68rem 1.2rem; border:1px solid var(--accent); cursor:pointer; overflow:hidden;
  background:var(--accent); color:#06090e; clip-path:var(--panel);
  box-shadow:0 10px 28px -12px var(--accent);
  transition:transform .24s var(--ease), box-shadow .24s, filter .24s, background .24s, color .24s;
}
.cta::after {
  content:''; position:absolute; inset:0;
  background:linear-gradient(110deg, transparent 25%, rgba(255,255,255,.45) 50%, transparent 75%);
  transform:translateX(-120%); transition:transform .55s var(--ease);
}
.cta:hover { transform:translateY(-2px); box-shadow:0 14px 36px -10px var(--accent); filter:brightness(1.06); }
.cta:hover::after { transform:translateX(120%); }
.cta:active { transform:translateY(0) scale(.985); }
.cta.ghost {
  background:rgba(15,20,30,.66); color:var(--bone); border-color:var(--rule-hi);
  backdrop-filter:blur(10px); box-shadow:none;
}
.cta.ghost:hover { border-color:var(--accent); color:var(--accent); background:color-mix(in srgb, var(--accent) 10%, rgba(15,20,30,.8)); box-shadow:var(--glow); }

/* ── Карточка турнира ─────────────────────────────────────────────────────────────────── */
.card {
  position:relative; display:grid; grid-template-columns:auto 1fr; align-items:center; gap:1.1rem;
  background:var(--sheet); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);
  border:1px solid var(--rule); clip-path:var(--panel); overflow:hidden;
  padding:.92rem 1.25rem .92rem 1.35rem; margin-bottom:.78rem;
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.06);
  transition:border-color .24s, transform .28s var(--ease), box-shadow .28s, background .24s;
  animation:enter .48s var(--ease) both; animation-delay:var(--delay,0ms);
}
.card::before {
  content:''; position:absolute; left:0; top:0; bottom:0; width:3px;
  background:var(--mark,var(--accent)); box-shadow:0 0 14px var(--mark,var(--accent));
  transform:scaleY(.34); transform-origin:top; transition:transform .34s var(--ease);
}
.card::after {
  content:''; position:absolute; inset:0; pointer-events:none;
  background:linear-gradient(108deg, transparent 32%, color-mix(in srgb, var(--mark,var(--accent)) 10%, #fff) 50%, transparent 68%);
  transform:translateX(-115%); transition:transform .7s var(--ease); opacity:.6;
}
.card:hover, .card:focus-visible {
  border-color:color-mix(in srgb, var(--mark,var(--accent)) 65%, transparent);
  background:rgba(22,29,42,.88);
  transform:translateY(-2px) translateX(3px);
  box-shadow:0 20px 44px -20px #000, 0 0 26px -14px var(--mark,var(--accent));
}
.card:hover::before, .card:focus-visible::before { transform:scaleY(1); }
.card:hover::after { transform:translateX(120%); }
.card:active { transform:translateX(2px) scale(.994); }
.card .sig { width:62px; height:62px; overflow:hidden; flex:0 0 auto;
  background:var(--sheet-solid); border:1px solid var(--rule); isolation:isolate; position:relative; }
.card .sig img { width:100%; height:100%; object-fit:cover; object-position:center 20%;
  filter:grayscale(.85) brightness(.78) contrast(1.12);
  transition:filter .35s, transform .48s var(--ease); }
.card .sig::after { content:''; position:absolute; inset:0; background:var(--mark,var(--accent));
  mix-blend-mode:color; opacity:.55; transition:opacity .35s; }
.card:hover .sig img { filter:none; transform:scale(1.1); }
.card:hover .sig::after { opacity:0; }
.card .name { display:block; font-family:var(--display); font-size:1.02rem; font-weight:700;
  letter-spacing:-.04em; text-transform:uppercase; }
.card .meta { display:block; color:var(--dim); font-size:.82rem; margin-top:.22rem; font-family:var(--mono); }
.card .tail { display:block; margin-top:.52rem; }
@media (max-width:520px) { .card .sig { display:none; } .card { grid-template-columns:1fr; } }

/* ── Сетка ────────────────────────────────────────────────────────────────────────────── */
.bracket { overflow-x:auto; overflow-y:hidden; padding:.35rem 0 1.25rem; -webkit-overflow-scrolling:touch; }
.grid { position:relative; display:flex; align-items:stretch; }
.col { position:relative; flex:0 0 var(--col-w); width:var(--col-w); }
.col > .rlabel { position:absolute; top:-1.6rem; left:0; font-family:var(--mono); font-size:.66rem;
  letter-spacing:.2em; text-transform:uppercase; color:var(--accent); opacity:.82; }
.links { position:relative; flex:0 0 var(--link-w); width:var(--link-w); }
.links svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
.links path { fill:none; stroke:var(--rule-hi); stroke-width:1.5;
  stroke-dasharray:var(--len); stroke-dashoffset:var(--len);
  animation:draw .6s var(--ease) forwards; animation-delay:var(--delay); }
@keyframes draw { to { stroke-dashoffset:0; } }

.m {
  position:absolute; left:0; width:100%; height:var(--match-h);
  background:var(--sheet); backdrop-filter:blur(10px);
  border:1px solid var(--rule); clip-path:var(--panel); overflow:hidden;
  box-shadow:0 10px 26px -16px #000, inset 0 1px 0 rgba(255,255,255,.06);
  opacity:0; transform:translateY(8px); animation:rise .45s var(--ease) forwards;
  animation-delay:var(--delay); transition:border-color .2s, transform .24s var(--ease), box-shadow .24s;
}
@keyframes rise { to { opacity:1; transform:none; } }
.m:hover { border-color:var(--accent); transform:translateY(-2px); box-shadow:0 14px 28px -14px #000, var(--glow); }
.m.live-m { border-color:rgba(255,84,73,.62); box-shadow:0 0 22px -12px rgba(255,84,73,.75); }
.m.dead-m { opacity:.3; border-style:dashed; }
.m .s { display:flex; align-items:center; justify-content:space-between; gap:.5rem;
  height:calc(var(--match-h)/2 - 1px); padding:0 .65rem; font-family:var(--mono); font-size:.8rem; }
.m .s + .s { border-top:1px solid var(--rule); }
.m .s .nm { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.m .s .sd { color:var(--dim); font-size:.76rem; font-variant-numeric:tabular-nums; }
.m .s.won { color:var(--accent); background:color-mix(in srgb, var(--accent) 7%, transparent); font-weight:600; }
.m .s.won .sd { color:var(--accent); }
.m .s.tbd { color:var(--dim); opacity:.65; }
.m .seed { color:var(--dim); font-size:.66rem; margin-right:.42rem; }
.col > .mno { position:absolute; left:.1rem; font-family:var(--mono); font-size:.62rem; line-height:1;
  letter-spacing:.08em; color:var(--dim); white-space:nowrap; }
.col > .mno a { color:var(--accent); text-decoration:none; font-weight:600; }
.col > .mno a:hover { text-decoration:underline; }
main.swapped .m, main.swapped .card, main.swapped h1, main.swapped h2, main.swapped .lede,
main.swapped .eyebrow, main.swapped .pl { animation:none; opacity:1; transform:none; }
main.swapped .links path { animation:none; stroke-dashoffset:0; }

/* ── Таблицы ─────────────────────────────────────────────────────────────────────────── */
.scroll {
  overflow-x:auto; -webkit-overflow-scrolling:touch;
  background:var(--sheet); backdrop-filter:blur(12px);
  border:1px solid var(--rule); clip-path:var(--panel);
  padding:.35rem .75rem; box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.05);
}
table { width:100%; border-collapse:collapse; font-family:var(--mono); font-size:.86rem; }
thead th { text-align:left; padding:.72rem .6rem; border-bottom:1px solid var(--rule);
  color:var(--dim); font-weight:600; font-size:.66rem; letter-spacing:.17em; text-transform:uppercase;
  white-space:nowrap; }
tbody td { padding:.7rem .6rem; border-bottom:1px solid rgba(130,152,188,.11); transition:background .18s; }
tbody tr:last-child td { border-bottom:none; }
tbody tr { animation:rise .36s var(--ease) backwards; animation-delay:var(--delay); }
tbody tr:hover td { background:color-mix(in srgb, var(--accent) 7%, rgba(255,255,255,.02)); }
td.pos { color:var(--dim); text-align:right; width:3rem; font-size:1rem; font-variant-numeric:tabular-nums; }
tbody tr:nth-child(-n+3) td.pos { color:var(--accent); font-weight:700; }
td.acct { font-family:var(--sans); font-weight:600; }
.medal { display:inline-flex; align-items:center; gap:.56rem; white-space:nowrap; }
.medal::before { content:''; width:9px; height:9px; transform:rotate(45deg);
  background:var(--tc); box-shadow:0 0 10px var(--tc); flex:0 0 auto; }
td.num { text-align:right; color:var(--dim); font-variant-numeric:tabular-nums; }
td.acct a { border-bottom:1px solid transparent; transition:color .18s, border-color .18s; }
td.acct a:hover, td.acct a:focus-visible { color:var(--accent); border-color:var(--accent); }
td.champ { color:var(--accent); font-weight:700; }
.claimed { font-family:var(--mono); font-size:.6rem; letter-spacing:.1em; text-transform:uppercase;
  color:var(--dim); border:1px solid var(--rule); padding:.1rem .32rem;
  margin-left:.45rem; white-space:nowrap; }

/* ── Пьедестал ────────────────────────────────────────────────────────────────────────── */
.podium { display:grid; gap:.7rem; grid-template-columns:repeat(auto-fit,minmax(min(100%,14.5rem),1fr));
  margin-bottom:.75rem; }
.pl {
  position:relative; display:grid; grid-template-columns:auto 1fr; grid-template-rows:auto auto;
  gap:.06rem .9rem; align-items:center;
  background:var(--sheet); backdrop-filter:blur(12px);
  border:1px solid var(--rule); clip-path:var(--panel); padding:1rem 1.2rem; overflow:hidden;
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.06);
  animation:enter .5s var(--ease) both; animation-delay:var(--delay,0ms);
  transition:transform .24s var(--ease), border-color .24s;
}
.pl:hover { transform:translateY(-2px); border-color:var(--rule-hi); }
.pl.first {
  border-color:color-mix(in srgb, var(--accent) 72%, transparent);
  background:linear-gradient(135deg, color-mix(in srgb, var(--accent) 14%, rgba(17,22,31,.88)), rgba(17,22,31,.8));
  box-shadow:var(--shadow), var(--glow);
}
.pl .mk { grid-row:1 / span 2; font-family:var(--mono); font-size:2.4rem; line-height:.85;
  font-weight:700; color:var(--rule-hi); font-variant-numeric:tabular-nums; }
.pl.first .mk { color:var(--accent); font-size:3rem; text-shadow:0 0 22px color-mix(in srgb, var(--accent) 55%, transparent); }
.pl .who { font-weight:700; font-size:1.05rem; letter-spacing:-.015em; overflow:hidden;
  text-overflow:ellipsis; white-space:nowrap; }
.pl.first .who { font-family:var(--display); color:var(--accent); font-size:1.25rem;
  letter-spacing:-.04em; text-transform:uppercase; }
.pl .pn { font-family:var(--mono); font-size:.66rem; letter-spacing:.18em; text-transform:uppercase;
  color:var(--dim); }
.pl.stat .mk { color:var(--bone); }
.pl.stat.first .mk { color:var(--accent); }
.pl.stat .pn { grid-row:1 / span 2; align-self:center; }

.empty {
  background:var(--sheet); backdrop-filter:blur(10px);
  border:1px dashed var(--rule-hi); padding:2.2rem 1.4rem; text-align:center;
  clip-path:var(--panel);
}
.empty p { margin:.35rem 0; color:var(--dim); }
.empty code, code.k { font-family:var(--mono); color:var(--accent); }

/* ── Плавающий орбитальный телепорт внизу страницы ───────────────────────────────────── */
.warp-dock {
  display:flex; align-items:center; justify-content:space-between; gap:.8rem; flex-wrap:wrap;
  margin-top:2.8rem; padding:.75rem 1rem;
  background:var(--sheet); backdrop-filter:blur(14px);
  border:1px solid var(--rule); clip-path:var(--panel);
}
.warp-dock .lbl { font-family:var(--mono); font-size:.66rem; letter-spacing:.2em; text-transform:uppercase; color:var(--dim); }
.warp-orbs { display:flex; gap:.45rem; flex-wrap:wrap; }
.worb {
  display:inline-flex; align-items:center; gap:.5rem; padding:.38rem .72rem;
  font-family:var(--mono); font-size:.7rem; letter-spacing:.08em; text-transform:uppercase;
  color:var(--dim); background:rgba(255,255,255,.025); border:1px solid var(--rule);
  transition:color .22s, border-color .22s, transform .24s var(--ease), background .22s, box-shadow .24s;
}
.worb i {
  width:13px; height:13px; border-radius:50%; display:inline-block; flex:0 0 auto;
  background:radial-gradient(circle at 32% 30%, #fff 0%, var(--pc) 38%, color-mix(in srgb, var(--pc) 30%, #05070b) 100%);
  box-shadow:0 0 10px var(--pc);
  transition:transform .3s var(--ease);
}
.worb:hover, .worb.here {
  color:var(--bone); border-color:var(--pc);
  background:color-mix(in srgb, var(--pc) 13%, transparent);
  box-shadow:0 0 18px -8px var(--pc); transform:translateY(-2px);
}
.worb:hover i, .worb.here i { transform:scale(1.22); }

footer { margin-top:2rem; padding-top:1.1rem; border-top:1px solid var(--rule);
  color:var(--dim); font-size:.76rem; font-family:var(--mono); }
footer p { margin:.3rem 0; }
.credit { color:rgba(152,165,185,.72); }

:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
@media (max-width:640px) {
  :root { --col-w:170px; --link-w:30px; }
  .wrap { padding:.95rem .85rem 3.5rem; }
  .top { position:static; }
}

@media (prefers-reduced-motion:reduce) {
  html { scroll-behavior:auto; }
  .links path { animation:none; stroke-dashoffset:0; }
  .band::after { animation:none; display:none; }
  .m, tbody tr, h1, h2, .eyebrow, .lede, .card, .fmt, .slot, .pl, .band figure, .band img, .tile, .pnode, .sphere {
    animation:none !important; opacity:1 !important; transform:none; clip-path:none; }
  h2::after { animation:none; transform:none; }
  .live::before { animation:none; }
  * { transition:none !important; }
}
`;
