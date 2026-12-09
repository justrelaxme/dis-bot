import type { DraftGroup, DraftOption, DraftSide } from '../tournaments/draft/pools.js';
import { GROUP_LABELS } from '../tournaments/draft/pools.js';
import { formatCost } from '../tournaments/genshin/cost.js';
import { escape } from './render.js';

/**
 * Интерактивная арена драфта: лента волн банов и пиков, командные деки со слотами,
 * тактическая панель подтверждения хода, всплывающие оповещения и синхронизация по SSE.
 *
 * Все плитки пула рендерятся на сервере один раз — клиент лишь переключает классы, чтобы
 * анимации зачёркивания бана и подсветки пика проигрывались плавно, без мигания DOM.
 */

export const DRAFT_STYLE = `
.draft-top { display:flex; align-items:flex-end; justify-content:space-between; gap:1rem; flex-wrap:wrap; margin-bottom:1.1rem; }
.draft-tools-top { display:flex; gap:.45rem; align-items:center; flex-wrap:wrap; }
.sfx-btn {
  display:inline-flex; align-items:center; gap:.4rem; cursor:pointer;
  font-family:var(--mono); font-size:.66rem; letter-spacing:.14em; text-transform:uppercase;
  color:var(--dim); background:var(--sheet); border:1px solid var(--rule); padding:.36rem .68rem;
  backdrop-filter:blur(10px); transition:color .2s, border-color .2s, background .2s;
}
.sfx-btn:hover, .sfx-btn[aria-pressed="true"] { color:var(--bone); border-color:var(--accent); background:color-mix(in srgb, var(--accent) 12%, var(--sheet)); }

/* ── Лента волн банов и пиков ────────────────────────────────────────────────────────── */
.timeline {
  display:flex; align-items:center; gap:.28rem; overflow-x:auto; padding:.58rem .72rem;
  margin:0 0 1rem; background:var(--sheet); backdrop-filter:blur(14px);
  border:1px solid var(--rule); clip-path:var(--panel);
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.06);
}
.timeline:empty { display:none; }
.tl-sep { width:1px; height:22px; background:var(--rule-hi); margin:0 .32rem; flex:0 0 auto; opacity:.7; }
.pip {
  position:relative; flex:1 0 28px; height:26px; display:grid; place-items:center;
  font-family:var(--mono); font-size:.58rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase;
  color:var(--dim); background:rgba(255,255,255,.025); border:1px solid var(--rule);
  transition:transform .25s var(--ease), border-color .25s, background .25s, color .25s, box-shadow .25s;
}
.pip.sa { --who:var(--side-a); }
.pip.sb { --who:var(--side-b); }
.pip.done { color:var(--who); border-color:color-mix(in srgb, var(--who) 52%, transparent); background:color-mix(in srgb, var(--who) 13%, transparent); }
.pip.done.ban { color:var(--ember); border-color:rgba(255,84,73,.48); background:rgba(255,84,73,.12); text-decoration:line-through; }
.pip.now {
  color:#06090e; background:var(--who); border-color:var(--who); transform:scaleY(1.12);
  box-shadow:0 0 16px color-mix(in srgb, var(--who) 75%, transparent); z-index:2;
}
.pip.now.ban { background:var(--ember); border-color:var(--ember); color:#fff; box-shadow:0 0 18px rgba(255,84,73,.8); }

/* ── Две командные деки и центральный таймер ─────────────────────────────────────────── */
.duel {
  display:grid; grid-template-columns:1fr minmax(12rem,14.5rem) 1fr; gap:.8rem; align-items:stretch;
  margin:0 0 .95rem; animation:enter .5s var(--ease) .06s both;
}
.team {
  position:relative; display:flex; flex-direction:column; gap:.6rem;
  border:1px solid var(--rule); clip-path:var(--panel); padding:.78rem .95rem .82rem;
  background:var(--sheet); backdrop-filter:blur(16px); overflow:hidden;
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.07);
  transition:border-color .3s, box-shadow .3s, background .3s;
}
.team.ta { --who:var(--side-a); }
.team.tb { --who:var(--side-b); text-align:right; }
.team::before {
  content:''; position:absolute; inset:0 auto 0 0; width:3.5px; background:var(--who);
  transform:scaleY(.35); transform-origin:top; transition:transform .35s var(--ease);
}
.team.tb::before { inset:0 0 0 auto; }
.team.act {
  border-color:color-mix(in srgb, var(--who) 85%, #fff);
  background:linear-gradient(135deg, color-mix(in srgb, var(--who) 13%, rgba(14,19,29,.88)), rgba(14,19,29,.82));
  box-shadow:var(--shadow), 0 0 36px -14px var(--who);
}
.team.tb.act { background:linear-gradient(225deg, color-mix(in srgb, var(--who) 13%, rgba(14,19,29,.88)), rgba(14,19,29,.82)); }
.team.act::before { transform:scaleY(1); box-shadow:0 0 16px var(--who); }
.team.act::after {
  content:''; position:absolute; inset:0 0 auto; height:2px;
  background:linear-gradient(90deg, transparent, var(--who), transparent);
  animation:scanBar 2.2s ease-in-out infinite;
}
@keyframes scanBar { 0%{transform:translateX(-100%)} 100%{transform:translateX(100%)} }

.team-head { display:flex; align-items:baseline; justify-content:space-between; gap:.5rem; }
.team.tb .team-head { flex-direction:row-reverse; }
.team .tn {
  display:block; font-family:var(--display); font-weight:800; font-size:clamp(.95rem,2.4vw,1.24rem);
  line-height:1.1; letter-spacing:-.035em; text-transform:uppercase;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}
.team .tr { display:block; font-family:var(--mono); font-size:.6rem; letter-spacing:.18em; text-transform:uppercase; color:var(--who); margin-top:.14rem; opacity:.9; }
.team .ready-dot { font-family:var(--mono); font-size:.58rem; letter-spacing:.14em; text-transform:uppercase; color:var(--dim); white-space:nowrap; }
.team .ready-dot.ok { color:var(--accent); }

/* Слоты пиков. */
.team .tp { display:grid; grid-template-columns:repeat(auto-fit, minmax(46px, 1fr)); gap:.34rem; min-height:60px; }
.pslot {
  position:relative; height:62px; overflow:hidden; display:grid; place-items:center;
  background:rgba(6,9,15,.65); border:1px dashed var(--rule-hi);
  transition:border-color .25s, transform .25s var(--ease), box-shadow .25s;
}
.pslot .idx { font-family:var(--mono); font-size:.6rem; color:var(--rule-hi); letter-spacing:.08em; }
.pslot.next-up {
  border-style:solid; border-color:var(--who);
  background:color-mix(in srgb, var(--who) 12%, rgba(6,9,15,.72));
  animation:slotPulse 1.5s ease-in-out infinite;
}
@keyframes slotPulse { 0%,100%{box-shadow:inset 0 0 0 0 transparent} 50%{box-shadow:inset 0 0 18px -4px var(--who)} }
.pslot.filled {
  border-style:solid; border-color:var(--who);
  box-shadow:0 8px 18px -12px #000, 0 0 14px -8px var(--who);
  animation:slotLock .38s var(--ease) both;
}
@keyframes slotLock { from { opacity:0; transform:scale(.82) translateY(6px); } to { opacity:1; transform:none; } }
.pslot img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 16%; }
.pslot .cap {
  position:absolute; inset:auto 0 0; padding:.14rem .22rem; font-family:var(--mono); font-size:.52rem;
  text-align:center; color:#fff; background:linear-gradient(180deg, transparent, rgba(5,7,11,.94));
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.team .tp .none { font-family:var(--mono); font-size:.66rem; color:var(--dim); opacity:.6; align-self:center; }

/* Полоса банов каждой стороны. */
.tbans { display:flex; align-items:center; gap:.28rem; flex-wrap:wrap; min-height:26px; }
.team.tb .tbans { justify-content:flex-end; }
.tbans .blbl { font-family:var(--mono); font-size:.56rem; letter-spacing:.16em; text-transform:uppercase; color:var(--dim); margin-right:.2rem; }
.team.tb .tbans .blbl { order:9; margin-right:0; margin-left:.2rem; }
.bslot {
  position:relative; width:34px; height:24px; overflow:hidden; display:grid; place-items:center;
  background:rgba(6,9,15,.62); border:1px dashed rgba(255,84,73,.34);
  font-family:var(--mono); font-size:.55rem; color:var(--dim);
}
.bslot.next-up { border-style:solid; border-color:var(--ember); box-shadow:0 0 12px -4px var(--ember); }
.bslot.filled { border-style:solid; border-color:rgba(255,84,73,.65); }
.bslot img { width:100%; height:100%; object-fit:cover; object-position:center 20%; filter:grayscale(1) brightness(.55) contrast(1.15); }
.bslot.filled::after { content:''; position:absolute; inset:50% -15% auto; height:1.5px; background:var(--ember); rotate:-18deg; }

/* Центральный узел хода и таймера. */
.clash {
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.45rem;
  padding:.65rem; background:var(--sheet); backdrop-filter:blur(16px);
  border:1px solid var(--rule); clip-path:var(--panel);
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.07);
}
.wave-tag { font-family:var(--mono); font-size:.56rem; letter-spacing:.2em; text-transform:uppercase; color:var(--dim); text-align:center; }
.turn {
  position:relative; width:100%; text-align:center; overflow:hidden;
  font-family:var(--mono); font-size:.73rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase;
  background:rgba(6,9,15,.68); border:1px solid var(--rule); padding:.52rem .68rem .6rem;
  transition:border-color .25s, color .25s, box-shadow .25s;
}
.turn.mine { border-color:var(--accent); color:var(--accent); box-shadow:var(--glow); }
.turn.mine.is-ban { border-color:var(--ember); color:#ff7f76; box-shadow:0 0 24px -10px var(--ember); }
.turn.urgent { border-color:var(--ember); color:var(--ember); animation:urgentPulse .85s ease-in-out infinite; }
@keyframes urgentPulse { 0%,100%{box-shadow:0 0 0 0 rgba(255,84,73,.45)} 50%{box-shadow:0 0 22px -2px rgba(255,84,73,.75)} }
.turn.over { border-color:var(--ember); color:var(--ember); }
.clock { display:block; font-family:var(--display); font-size:1.38rem; line-height:1.15; margin-top:.12rem; font-variant-numeric:tabular-nums; color:var(--bone); }
.fuse { position:absolute; left:0; bottom:0; height:3px; width:100%; background:var(--accent); box-shadow:0 0 10px var(--accent); transform-origin:left; transition:transform .95s linear; }
.turn.mine.is-ban .fuse, .turn.urgent .fuse, .turn.over .fuse { background:var(--ember); box-shadow:0 0 10px var(--ember); }

.skip {
  width:100%; background:rgba(255,255,255,.03); border:1px solid var(--rule-hi); color:var(--bone);
  font-family:var(--mono); font-size:.67rem; font-weight:600; letter-spacing:.12em; text-transform:uppercase;
  padding:.42rem .65rem; cursor:pointer; transition:border-color .2s, background .2s, color .2s, transform .2s var(--ease);
}
.skip.ready { background:var(--accent); color:#06090e; border-color:var(--accent); font-weight:800; box-shadow:0 8px 22px -10px var(--accent); }
.skip.ready:hover:not([disabled]) { filter:brightness(1.08); transform:translateY(-1px); color:#06090e; }
.skip:hover:not([disabled]) { border-color:var(--accent); color:var(--accent); background:color-mix(in srgb, var(--accent) 10%, transparent); }
.skip[disabled] { opacity:.4; cursor:default; }
@media (max-width:780px) {
  .duel { grid-template-columns:1fr; }
  .team.tb { text-align:left; }
  .team.tb .team-head { flex-direction:row; }
  .team.tb::before { inset:0 auto 0 0; }
  .team.tb .tbans { justify-content:flex-start; }
  .team.tb .tbans .blbl { order:0; margin-right:.2rem; margin-left:0; }
}

.next {
  color:var(--bone); font-size:.9rem; margin:0; padding:.48rem .9rem;
  background:linear-gradient(90deg, color-mix(in srgb, var(--accent) 12%, transparent), transparent 72%);
  border-left:2.5px solid var(--accent); min-height:1.35em;
}
.err { color:var(--ember); font-family:var(--mono); font-size:.78rem; min-height:1.15em; margin:.4rem 0 0; }

/* Всплывающее оповещение о совершенном бане или пике. */
.action-banner {
  position:fixed; left:50%; top:4.8rem; z-index:70; pointer-events:none;
  display:flex; align-items:center; gap:.75rem; padding:.58rem 1.05rem .58rem .65rem;
  background:rgba(10,14,22,.92); backdrop-filter:blur(16px);
  border:1px solid var(--bc, var(--accent)); clip-path:var(--panel);
  box-shadow:0 22px 50px -16px #000, 0 0 34px -10px var(--bc, var(--accent));
  opacity:0; transform:translate(-50%, -18px) scale(.94);
  transition:opacity .26s ease, transform .34s var(--ease);
}
.action-banner.show { opacity:1; transform:translate(-50%, 0) scale(1); }
.action-banner img { width:40px; height:40px; object-fit:cover; object-position:center 16%; border:1px solid var(--bc, var(--accent)); }
.action-banner span { display:block; font-family:var(--mono); font-size:.6rem; letter-spacing:.18em; text-transform:uppercase; color:var(--bc, var(--accent)); }
.action-banner b { display:block; font-family:var(--display); font-size:.92rem; text-transform:uppercase; color:var(--bone); }

/* ── Плавающая панель подтверждения выбора ───────────────────────────────────────────── */
.stage-bar {
  position:fixed; left:50%; bottom:1.1rem; z-index:65; width:min(540px, calc(100vw - 1.5rem));
  display:flex; align-items:center; gap:.85rem; padding:.6rem .78rem;
  background:rgba(10,14,22,.94); backdrop-filter:blur(18px);
  border:1px solid var(--sc, var(--accent)); clip-path:var(--panel);
  box-shadow:0 26px 64px -16px #000, 0 0 40px -12px var(--sc, var(--accent));
  opacity:0; transform:translate(-50%, 24px); pointer-events:none;
  transition:opacity .22s ease, transform .28s var(--ease);
}
.stage-bar.open { opacity:1; transform:translate(-50%, 0); pointer-events:auto; }
.stage-bar img { width:46px; height:58px; object-fit:cover; object-position:center 15%; border:1px solid var(--sc, var(--accent)); background:var(--sheet-solid); flex:0 0 auto; }
.stage-bar .sm { min-width:0; flex:1 1 auto; }
.stage-bar .sm span { display:block; font-family:var(--mono); font-size:.58rem; letter-spacing:.18em; text-transform:uppercase; color:var(--sc, var(--accent)); }
.stage-bar .sm b { display:block; font-family:var(--display); font-size:1rem; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.stage-bar .go {
  font-family:var(--mono); font-size:.73rem; font-weight:800; letter-spacing:.12em; text-transform:uppercase;
  padding:.58rem .95rem; background:var(--sc, var(--accent)); color:#06090e; border:none; cursor:pointer;
  clip-path:polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
  white-space:nowrap;
}
.stage-bar.is-ban .go { color:#fff; }
.stage-bar .cancel { background:none; border:1px solid var(--rule-hi); color:var(--dim); font-family:var(--mono); font-size:.7rem; padding:.52rem .62rem; cursor:pointer; }
.stage-bar .cancel:hover { color:var(--bone); border-color:var(--bone); }

/* ── Итоговая карточка завершённого драфта ───────────────────────────────────────────── */
.summary-box {
  display:none; margin:1.3rem 0 0; padding:1.1rem 1.2rem;
  background:linear-gradient(135deg, color-mix(in srgb, var(--accent) 12%, rgba(12,17,26,.9)), rgba(12,17,26,.86));
  border:1px solid color-mix(in srgb, var(--accent) 60%, transparent); clip-path:var(--panel);
  box-shadow:var(--shadow), var(--glow); animation:enter .45s var(--ease) both;
}
.summary-box.open { display:block; }
.summary-head { display:flex; align-items:center; justify-content:space-between; gap:.8rem; flex-wrap:wrap; margin-bottom:.85rem; }
.summary-head h3 { margin:0; font-size:1.05rem; }
.summary-cols { display:grid; gap:.9rem; grid-template-columns:repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); }
.summary-team { padding:.75rem .85rem; background:rgba(6,9,15,.55); border:1px solid var(--rule); }
.summary-team strong { display:block; font-family:var(--mono); font-size:.7rem; letter-spacing:.16em; text-transform:uppercase; color:var(--who); margin-bottom:.5rem; }
.summary-team .slist { display:flex; gap:.35rem; flex-wrap:wrap; }
.summary-team .sitem { font-family:var(--mono); font-size:.72rem; padding:.22rem .48rem; background:rgba(255,255,255,.04); border:1px solid color-mix(in srgb, var(--who) 40%, transparent); }

/* ── Фаза и панель фильтров пула ─────────────────────────────────────────────────────── */
.phase { margin-top:1.7rem; }
.phase h2 { margin:0 0 .55rem; display:flex; align-items:baseline; gap:.75rem; flex-wrap:wrap; }
.phase h2::after { display:none; }
.phase h2 .num { font-family:var(--mono); color:var(--dim); letter-spacing:.1em; }
.phase h2 .pm { color:var(--dim); letter-spacing:.12em; }
.phase.act h2 { color:var(--bone); }
.phase.act h2 .num, .phase.act h2 .pm { color:var(--accent); }
.phase .pres { font-size:.9rem; color:var(--dim); margin:.8rem 0 0; }
.phase .pres b { color:var(--accent); }
.phase:not(.act) .tile.free { opacity:.32; }

.pool-bar { display:flex; align-items:center; gap:.55rem; flex-wrap:wrap; margin-bottom:.9rem; }
.filter {
  flex:1 1 13rem; max-width:22rem; background:rgba(10,14,22,.82); color:var(--bone); font-family:var(--mono);
  font-size:.82rem; border:1px solid var(--rule-hi); padding:.5rem .75rem; backdrop-filter:blur(10px);
  transition:border-color .2s, box-shadow .2s;
}
.filter:focus { outline:none; border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent); }
.st-pills { display:flex; gap:.28rem; flex-wrap:wrap; }
.st-pill {
  font-family:var(--mono); font-size:.64rem; letter-spacing:.12em; text-transform:uppercase;
  color:var(--dim); background:rgba(255,255,255,.025); border:1px solid var(--rule); padding:.4rem .62rem;
  cursor:pointer; transition:color .18s, border-color .18s, background .18s;
}
.st-pill:hover { color:var(--bone); border-color:var(--rule-hi); }
.st-pill[aria-pressed="true"] { color:#06090e; background:var(--accent); border-color:var(--accent); font-weight:700; }
.pcount { margin-left:auto; font-family:var(--mono); font-size:.66rem; letter-spacing:.16em; text-transform:uppercase; color:var(--dim); }

/* ── Плитки пула ─────────────────────────────────────────────────────────────────────── */
.board { display:grid; gap:.58rem; grid-template-columns:repeat(auto-fill,minmax(102px,1fr)); }
.phase[data-group="maps"] .board { grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); }
.phase[data-group="deadlock-heroes"] .board { grid-template-columns:repeat(auto-fill,minmax(102px,1fr)); }
.phase[data-group="agents"] .board { grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); }
.phase[data-group="characters"] .board { grid-template-columns:repeat(auto-fill,minmax(86px,1fr)); }
.phase[data-group="champions"] .board { grid-template-columns:repeat(auto-fill,minmax(82px,1fr)); }

.tile {
  position:relative; display:block; width:100%; padding:0; text-align:left; overflow:hidden;
  background:var(--sheet); border:1px solid var(--rule); clip-path:var(--panel); color:inherit;
  font:inherit; cursor:default;
  animation:enter .36s var(--ease) both; animation-delay:var(--delay,0ms);
  transition:border-color .2s, transform .24s var(--ease), opacity .3s, box-shadow .24s;
}
.tile .art {
  position:relative; display:grid; place-items:center; overflow:hidden; aspect-ratio:16/9;
  background:radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--accent) 18%, #161d2b), #0a0e16);
}
.tile .art .mono-fb { font-family:var(--display); font-size:1.25rem; font-weight:800; color:var(--accent); opacity:.68; }
.phase[data-group="deadlock-heroes"] .tile .art { aspect-ratio:3/4; }
.phase[data-group="deadlock-heroes"] .tile .art img { object-position:center 14%; }
.phase[data-group="agents"] .tile .art { aspect-ratio:2/1; }
.phase[data-group="characters"] .tile .art,
.phase[data-group="champions"] .tile .art { aspect-ratio:1/1; }
.tile .art img { position:absolute; inset:0; display:block; width:100%; height:100%; object-fit:cover;
  transition:filter .38s, transform .44s var(--ease), opacity .3s; }
.tile .art img.broken { display:none; }
.tile .art img.alt { opacity:0; object-fit:contain; background:var(--ink-2); padding:4%; }
.tile .tl { display:block; padding:.36rem .5rem .4rem; font-family:var(--mono); font-size:.71rem; font-weight:600;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.tile .by { display:none; }

.tile.hot { cursor:pointer; }
.board[data-intent="ban"] .tile.hot:hover,
.board[data-intent="ban"] .tile.hot:focus-visible { border-color:var(--ember); box-shadow:0 14px 28px -12px #000, 0 0 22px -8px var(--ember); }
.board[data-intent="pick-a"] .tile.hot:hover,
.board[data-intent="pick-a"] .tile.hot:focus-visible { border-color:var(--side-a); box-shadow:0 14px 28px -12px #000, 0 0 22px -8px var(--side-a); }
.board[data-intent="pick-b"] .tile.hot:hover,
.board[data-intent="pick-b"] .tile.hot:focus-visible { border-color:var(--side-b); box-shadow:0 14px 28px -12px #000, 0 0 22px -8px var(--side-b); }
.tile.hot:hover, .tile.hot:focus-visible { border-color:var(--accent); transform:translateY(-4px) scale(1.022); box-shadow:0 14px 28px -12px #000, var(--glow); z-index:2; }
.tile.hot:hover .art img:not(.alt), .tile.hot:focus-visible .art img:not(.alt) { transform:scale(1.09); }
.tile.hot:hover .art img.alt, .tile.hot:focus-visible .art img.alt { opacity:1; }

.tile.staged { transform:translateY(-4px) scale(1.03); border-color:var(--accent); box-shadow:0 0 0 1px var(--accent), 0 0 28px -6px var(--accent); z-index:3; }
.board[data-intent="ban"] .tile.staged { border-color:var(--ember); box-shadow:0 0 0 1px var(--ember), 0 0 28px -6px var(--ember); }
.board[data-intent="pick-a"] .tile.staged { border-color:var(--side-a); box-shadow:0 0 0 1px var(--side-a), 0 0 28px -6px var(--side-a); }
.board[data-intent="pick-b"] .tile.staged { border-color:var(--side-b); box-shadow:0 0 0 1px var(--side-b), 0 0 28px -6px var(--side-b); }

.tile.banned { opacity:.48; }
.tile.banned .art img { filter:grayscale(1) brightness(.36) contrast(1.16); }
.tile.banned .tl { color:var(--dim); text-decoration:line-through; }
.tile.banned .art::after { content:''; position:absolute; left:-14%; right:-14%; top:calc(50% - 1.5px);
  height:2.5px; background:var(--ember); box-shadow:0 0 10px var(--ember); rotate:-15deg; transform-origin:left;
  animation:strike .34s var(--ease) both; }
@keyframes strike { from { transform:scaleX(0); } to { transform:scaleX(1); } }

.tile.by-a { --who:var(--side-a); }
.tile.by-b { --who:var(--side-b); }
.tile.by-both { --who:var(--bone); }
.tile.by-a, .tile.by-b, .tile.by-both { border-color:var(--who); box-shadow:0 0 18px -12px var(--who); }
.tile.by-a::before, .tile.by-b::before, .tile.by-both::before { content:''; position:absolute;
  inset:0 0 auto; height:3px; background:var(--who); z-index:2; transform-origin:left;
  animation:strike .3s var(--ease) both; }
.tile.by-both::before { background:linear-gradient(90deg,var(--side-a) 0 50%,var(--side-b) 50% 100%); }
.tile.by-a .by, .tile.by-b .by, .tile.by-both .by { display:block; padding:0 .5rem .36rem;
  font-family:var(--mono); font-size:.58rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase;
  color:var(--who); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

.tile .lack { position:absolute; left:0; right:0; top:0; z-index:2; padding:.16rem .3rem;
  font-family:var(--mono); font-size:.56rem; letter-spacing:.08em; text-transform:uppercase;
  background:color-mix(in srgb,var(--ink) 84%,transparent); color:var(--dim);
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.tile.lacks-you .art img { filter:grayscale(.6) brightness(.72); }

.tile .rig { display:flex; gap:.3rem; align-items:baseline; padding:0 .5rem .3rem;
  font-family:var(--mono); font-size:.6rem; color:var(--dim); }
.tile .rig b { color:var(--bone); font-weight:500; }
.tile .rig .pt { margin-left:auto; color:var(--accent); }
.tile.pricey .rig .pt { color:var(--ember); }

.purse { position:sticky; top:3.9rem; z-index:12; display:flex; flex-wrap:wrap; gap:.6rem 1.2rem;
  align-items:baseline; padding:.52rem .78rem; margin-bottom:.75rem;
  background:rgba(10,14,22,.88); backdrop-filter:blur(12px); border:1px solid var(--rule); clip-path:var(--panel);
  font-family:var(--mono); font-size:.74rem; }
.purse .who { color:var(--dim); }
.purse b { color:var(--bone); font-weight:600; }
.purse .over b { color:var(--ember); }
.purse .cap { color:var(--dim); margin-left:auto; }

.tile.mirror { border-style:dashed; border-color:var(--accent); }
.tile.mirror .by::after { content:' · можно и тебе'; color:var(--accent); }

.tile.won { border-color:var(--accent);
  box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 42%,transparent), 0 0 28px -12px var(--accent); }
.tile.won .tl { color:var(--accent); }
.tile.won .art img { filter:none; }
.phase:not(.act) .tile.won { opacity:1; }
`;

function inlineState(state: unknown): string {
  return JSON.stringify(state).replaceAll('<', '\\u003c');
}

function monogram(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  return label.slice(0, 2).toUpperCase();
}

export interface DraftShellState {
  matchId: number;
  armed?: boolean;
  present?: { a: boolean; b: boolean };
  tournamentId?: number;
  tournamentName: string;
  game?: string;
  teams: { a: string; b: string };
  you: 'a' | 'b' | null;
  pool?: DraftOption[];
  sequence?: { side: 'a' | 'b'; kind: 'ban' | 'pick'; group: DraftGroup }[];
  choices?: { step: number; side: 'a' | 'b'; kind: 'ban' | 'pick'; optionId: string | null }[];
  phases: { group: DraftGroup; total: number; done: number; resultIds: string[] }[];
  costCap?: number | null;
}

function lacking(option: DraftOption, you: DraftSide | null): { text: string; mine: boolean } | null {
  if (!option.owned || !you) return null;
  const foe: DraftSide = you === 'a' ? 'b' : 'a';
  if (!option.owned.includes(you)) return { text: 'нет у тебя', mine: true };
  if (!option.owned.includes(foe)) return { text: 'нет у соперника', mine: false };
  return null;
}

function rigOf(
  option: DraftOption,
  you: DraftSide | null,
  cap: number | null,
): { html: string; cost: number; pricey: boolean } {
  const mine = you ? option.builds?.find((build) => build.side === you) : undefined;
  if (!mine) return { html: '', cost: 0, pricey: false };

  const parts = [`<b>C${mine.constellation}</b>`];
  if (mine.weapon) {
    parts.push(`${escape(mine.weapon.name)} R${mine.weapon.refinement}`);
  }
  const pricey = cap !== null && mine.cost > cap;

  return {
    cost: mine.cost,
    pricey,
    html: `<span class="rig">${parts.join(' · ')}<span class="pt">${formatCost(mine.cost)}</span></span>`,
  };
}

function tile(option: DraftOption, index: number, you: DraftSide | null, cap: number | null): string {
  const art = option.imageUrl
    ? `<img src="${escape(option.imageUrl)}" alt="${escape(option.label)}" loading="${index < 12 ? 'eager' : 'lazy'}" decoding="async" onerror="this.classList.add('broken')">`
    : '';
  const scheme =
    option.group === 'maps' && option.iconUrl
      ? `<img class="alt" src="${escape(option.iconUrl)}" alt="" loading="lazy" decoding="async">`
      : '';

  const lack = lacking(option, you);
  const note = lack ? `<span class="lack">${escape(lack.text)}</span>` : '';
  const rig = rigOf(option, you, cap);
  const fb = `<span class="mono-fb" aria-hidden="true">${escape(monogram(option.label))}</span>`;

  return `<button type="button" class="tile free${lack?.mine ? ' lacks-you' : ''}${rig.pricey ? ' pricey' : ''}" data-id="${escape(option.id)}" data-cost="${rig.cost}" data-lack="${lack?.mine ? 1 : 0}" style="--delay:${Math.min(index, 28) * 14}ms">
<span class="art">${fb}${art}${scheme}${note}</span>
<span class="tl">${escape(option.label)}</span>
${rig.html}
<span class="by"></span>
</button>`;
}

const PHASE_LEAD: Record<DraftGroup, string> = {
  maps: 'Банят по очереди. Оставшаяся карта — решающая: её никто не выбирал, поэтому спорить не о чем.',
  heroes:
    'Сначала баны, потом пики змейкой. Забаненного не берёт никто. А вот взятого соперником взять можно — чужой пик виден, и под него берут контрпик.',
  'deadlock-heroes':
    'В формате 6×6 драфт идёт в две волны (2 бана, 6 пиков змейкой, ещё 2 бана и 6 пиков). Герои уникальны на весь матч: забаненного и взятого соперником выбрать уже нельзя.',
  agents:
    'Сначала баны, потом пики. Забаненного не берёт никто, но взятого соперником взять можно: его пик виден, и под него подбирают ответ.',
  characters:
    'Восемь пиков на этаж: четыре на первую половину, четыре на вторую. Забаненного не берёт никто, а взятого соперником взять можно — свой аккаунт от чужого выбора не меняется.',
  champions:
    'Сначала баны, потом пики змейкой. Забаненного не берёт никто, а взятого соперником взять можно — под чужой пик и берут контрпик.',
};

function embeddable(state: DraftShellState): DraftShellState {
  if (!state.pool) return state;
  return {
    ...state,
    pool: state.pool.map((option) =>
      option.builds
        ? { ...option, builds: option.builds.filter((build) => build.side === state.you) }
        : option,
    ),
  };
}

export function draftShell(state: DraftShellState): string {
  const pool = state.pool ?? [];
  const groups = state.phases.map((phase) => phase.group);
  const cap = state.costCap ?? null;

  const sections = state.phases
    .map((phase, order) => {
      const options = pool.filter((option) => option.group === phase.group);
      const labels = GROUP_LABELS[phase.group];
      const search =
        options.length > 24
          ? `<input class="filter" data-filter="${phase.group}" placeholder="Поиск — ${escape(
              labels.of,
            )} (клавиша /)" autocomplete="off" aria-label="Поиск: ${escape(labels.many.toLowerCase())}">`
          : '';
      const toolbar =
        options.length > 8
          ? `<div class="pool-bar">${search}<div class="st-pills" data-stgroup="${phase.group}">
  <button type="button" class="st-pill" data-st="all" aria-pressed="true">Все</button>
  <button type="button" class="st-pill" data-st="free" aria-pressed="false">Свободные</button>
  <button type="button" class="st-pill" data-st="picked" aria-pressed="false">Взяты</button>
  <button type="button" class="st-pill" data-st="banned" aria-pressed="false">В бане</button>
</div><span class="pcount" data-pcount="${phase.group}">${options.length} всего</span></div>`
          : '';

      return `<section class="phase" data-group="${phase.group}" id="ph-${phase.group}">
<h2><span class="num">Фаза ${order + 1}</span> ${escape(labels.many)} <span class="pm" data-pm="${phase.group}"></span></h2>
<p class="lede">${PHASE_LEAD[phase.group]}</p>
${toolbar}
<div class="board" data-board="${phase.group}">${options.map((option, index) => tile(option, index, state.you, cap)).join('')}</div>
<p class="pres" data-pres="${phase.group}"></p>
</section>`;
    })
    .join('\n');

  const twoPhase = groups.length > 1;
  const priced = pool.some((option) => (option.builds?.length ?? 0) > 0);
  const purse = priced
    ? `<div class="purse" id="purse">
<span class="who">Потрачено:</span>
<span data-purse="a"><span class="who">${escape(state.teams.a)}</span> <b>0</b></span>
<span data-purse="b"><span class="who">${escape(state.teams.b)}</span> <b>0</b></span>
${cap === null ? '<span class="cap">без потолка</span>' : `<span class="cap">потолок ${escape(formatCost(cap))}</span>`}
</div>`
    : '';

  const hasPlanetPage = state.game !== undefined && ['deadlock', 'dota2', 'valorant', 'genshin'].includes(state.game);
  const worldLink = state.game
    ? `<a class="sfx-btn" href="${hasPlanetPage ? `/world/${escape(state.game)}` : '/worlds'}">${hasPlanetPage ? '← Планета' : '← Все миры'}</a>`
    : '';

  return `<div class="draft-top">
  <div>
    <p class="eyebrow">${escape(state.tournamentName)}</p>
    <h1>Драфт</h1>
    <p class="lede" style="margin-bottom:0">${
      twoPhase
        ? 'Сначала делите карту, потом агентов. Ходы идут по очереди, страница обновляется сама.'
        : 'Выбирай кликом и подтверждай ход — двойной клик или Enter фиксируют выбор сразу.'
    }</p>
  </div>
  <div class="draft-tools-top">
    ${worldLink}
    <button type="button" class="sfx-btn" id="sfxBtn" aria-pressed="true">Звук: вкл</button>
  </div>
</div>

<div class="timeline" id="timeline" aria-label="Последовательность банов и пиков"></div>

<div class="duel">
  <div class="team ta" id="teamA">
    <div class="team-head">
      <div>
        <span class="tn" id="nameA">—</span>
        <span class="tr">${state.game === 'deadlock' ? 'сторона A · Amber Hand' : 'сторона A'}</span>
      </div>
      <span class="ready-dot" id="readyA"></span>
    </div>
    <div class="tp" id="picksA"></div>
    <div class="tbans" id="bansA"></div>
  </div>
  <div class="clash">
    <span class="wave-tag" id="waveTag">драфт</span>
    <span class="turn" id="turn">загрузка…<i class="fuse" id="fuse"></i></span>
    <button type="button" class="skip ready" id="ready" hidden>На месте</button>
    <button type="button" class="skip" id="skip" hidden>Пропустить бан</button>
  </div>
  <div class="team tb" id="teamB">
    <div class="team-head">
      <div>
        <span class="tn" id="nameB">—</span>
        <span class="tr">${state.game === 'deadlock' ? 'сторона B · Sapphire Flame' : 'сторона B'}</span>
      </div>
      <span class="ready-dot" id="readyB"></span>
    </div>
    <div class="tp" id="picksB"></div>
    <div class="tbans" id="bansB"></div>
  </div>
</div>

<p class="next" id="next"></p>
<p class="err" id="err" role="status"></p>

<section class="summary-box" id="summary"></section>

${purse}
${sections}

<div class="action-banner" id="actionBanner" aria-live="polite"></div>

<div class="stage-bar" id="stageBar" role="region" aria-label="Подтверждение хода">
  <img id="stageImg" alt="">
  <div class="sm"><span id="stageKind">Выбор</span><b id="stageName">—</b></div>
  <button type="button" class="go" id="stageGo">Подтвердить</button>
  <button type="button" class="cancel" id="stageCancel" aria-label="Отменить">×</button>
</div>

<script>
(function () {
  var state = ${inlineState(embeddable(state))};
  var token = new URLSearchParams(location.search).get('as') || '';
  var CAP = state.costCap === undefined ? null : state.costCap;
  var pool = state.pool || [];
  var byId = {};
  pool.forEach(function (option) { byId[option.id] = option; });
  var filters = {};
  var statusFilters = {};
  var stagedId = null;
  var lastStep = typeof state.step === 'number' ? state.step : 0;
  var lastTickSec = -1;
  var bannerTimer = null;

  var el = function (id) { return document.getElementById(id); };
  var esc = function (value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
  var teamName = function (side) { return side === 'a' ? state.teams.a : state.teams.b; };
  var isMirrored = function (group) { return group !== 'maps' && group !== 'deadlock-heroes'; };

  // Компактные синтезированные звуки без внешних аудиофайлов.
  var soundOn = true;
  try { soundOn = localStorage.getItem('draft:sfx') !== '0'; } catch (e) {}
  var audioCtx = null;
  function updateSfxBtn() {
    var b = el('sfxBtn');
    if (!b) return;
    b.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    b.textContent = soundOn ? 'Звук: вкл' : 'Звук: выкл';
  }
  function tone(freq, endFreq, dur, type, vol) {
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(vol || 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch (e) {}
  }
  function playSfx(kind) {
    if (kind === 'ban') { tone(240, 88, 0.24, 'sawtooth', 0.045); }
    else if (kind === 'pick') { tone(360, 540, 0.16, 'triangle', 0.055); setTimeout(function () { tone(540, 720, 0.22, 'sine', 0.04); }, 70); }
    else if (kind === 'select') { tone(480, 560, 0.06, 'sine', 0.03); }
    else if (kind === 'tick') { tone(660, 620, 0.05, 'square', 0.018); }
  }
  el('sfxBtn')?.addEventListener('click', function () {
    soundOn = !soundOn;
    try { localStorage.setItem('draft:sfx', soundOn ? '1' : '0'); } catch (e) {}
    updateSfxBtn();
    if (soundOn) playSfx('select');
  });
  updateSfxBtn();

  function myTurn() {
    return !state.done && state.you && state.current && state.current.side === state.you;
  }
  function heldBy(id, side) { return (state.picks && state.picks[side] ? state.picks[side].indexOf(id) >= 0 : false); }
  function isBanned(id) { return state.banned ? state.banned.indexOf(id) >= 0 : false; }

  function showBanner(choice) {
    var box = el('actionBanner');
    if (!box || !choice) return;
    var option = choice.optionId ? byId[choice.optionId] : null;
    var isBan = choice.kind === 'ban';
    var color = isBan ? 'var(--ember)' : (choice.side === 'a' ? 'var(--side-a)' : 'var(--side-b)');
    box.style.setProperty('--bc', color);
    var thumb = option && (option.iconUrl || option.imageUrl) ? '<img src="' + esc(option.iconUrl || option.imageUrl) + '" alt="">' : '';
    var title = option ? option.label : 'Бан пропущен';
    var sub = teamName(choice.side) + (isBan ? ' · бан' : ' · пик');
    box.innerHTML = thumb + '<div><span>' + esc(sub) + '</span><b>' + esc(title) + '</b></div>';
    box.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { box.classList.remove('show'); }, 2400);
  }

  function waveLabel() {
    if (state.done) return 'драфт завершён';
    if (!state.current) return 'ожидание';
    var seq = state.sequence || [];
    if (seq.length === 16 && state.current.group === 'deadlock-heroes') {
      if (state.step < 2) return 'волна 1 · баны';
      if (state.step < 8) return 'волна 1 · пики 1-2-2-1';
      if (state.step < 10) return 'волна 2 · мид-баны';
      return 'волна 2 · финал пиков';
    }
    return 'шаг ' + (state.step + 1) + ' из ' + (state.total || seq.length || 1) + ' · ' + (state.current.kind === 'ban' ? 'бан' : 'пик');
  }

  function nextHint() {
    if (state.done) {
      var last = state.phases[state.phases.length - 1];
      if (last && last.group === 'maps') {
        return 'Драфт закончен. Создавайте лобби на выбранной карте, играйте, и победитель пишет /match report в ветке матча.';
      }
      return 'Драфт закончен. Собирайтесь в лобби, берите то, что выбрали, — забаненное не берёт никто. После игры победитель пишет /match report.';
    }
    if (!state.you) return 'Режим зрителя: ходят капитаны по личным ссылкам. Страница обновляется вживую.';
    if (!state.current) return 'Ждём начала.';
    if (state.current.side !== state.you) return 'Ход соперника (' + teamName(state.current.side) + '). Как только он зафиксирует выбор, очередь перейдёт к тебе.';
    var meta = {
      maps: { what: 'карту', which: 'которую', him: 'её' },
      heroes: { what: 'героя', which: 'которого', him: 'его' },
      'deadlock-heroes': { what: 'героя', which: 'которого', him: 'его' },
      agents: { what: 'агента', which: 'которого', him: 'его' },
      characters: { what: 'персонажа', which: 'которого', him: 'его' },
      champions: { what: 'чемпиона', which: 'которого', him: 'его' },
    }[state.current.group] || { what: 'вариант', which: 'который', him: 'его' };
    if (state.current.kind === 'ban') {
      return 'Твой бан: убери ' + meta.what + ', ' + meta.which + ' не хочешь видеть в игре. Можно и пропустить.';
    }
    return isMirrored(state.current.group)
      ? 'Твой пик: возьми ' + meta.what + ' себе. Пул зеркальный — соперник тоже может взять ' + meta.him + '.'
      : 'Твой пик: возьми ' + meta.what + ' себе. Соперник ' + meta.him + ' уже не возьмёт.';
  }

  function renderTimeline() {
    var root = el('timeline');
    if (!root) return;
    var seq = state.sequence || [];
    if (!seq.length) { root.innerHTML = ''; return; }
    var choices = state.choices || [];
    var parts = [];
    for (var i = 0; i < seq.length; i += 1) {
      var s = seq[i];
      if (i > 0 && (seq[i - 1].kind !== s.kind || seq[i - 1].group !== s.group)) {
        parts.push('<span class="tl-sep" aria-hidden="true"></span>');
      }
      var done = i < choices.length;
      var now = !state.done && i === state.step;
      var ch = done ? choices[i] : null;
      var opt = ch && ch.optionId ? byId[ch.optionId] : null;
      var tip = (i + 1) + '. ' + teamName(s.side) + ' — ' + (s.kind === 'ban' ? 'бан' : 'пик') + (done ? ': ' + (opt ? opt.label : 'пропуск') : '');
      var cls = 'pip s' + s.side + ' ' + s.kind + (done ? ' done' : '') + (now ? ' now' : '');
      parts.push('<span class="' + cls + '" title="' + esc(tip) + '">' + (s.kind === 'ban' ? 'B' : 'P') + '</span>');
    }
    root.innerHTML = parts.join('');
  }

  function renderStage() {
    var bar = el('stageBar');
    if (!bar) return;
    if (!myTurn() || !stagedId || !byId[stagedId]) {
      stagedId = null;
      bar.classList.remove('open');
      return;
    }
    var option = byId[stagedId];
    var isBan = state.current.kind === 'ban';
    var color = isBan ? 'var(--ember)' : (state.you === 'a' ? 'var(--side-a)' : 'var(--side-b)');
    bar.style.setProperty('--sc', color);
    bar.classList.toggle('is-ban', isBan);
    var img = el('stageImg');
    if (option.imageUrl || option.iconUrl) {
      img.src = option.imageUrl || option.iconUrl;
      img.style.display = 'block';
    } else {
      img.style.display = 'none';
    }
    el('stageKind').textContent = (isBan ? 'Подтвердить бан · ' : 'Подтвердить пик · ') + teamName(state.you);
    el('stageName').textContent = option.label;
    el('stageGo').textContent = isBan ? 'Забанить' : 'Выбрать';
    bar.classList.add('open');
  }

  function renderTeams() {
    el('nameA').textContent = state.teams.a;
    el('nameB').textContent = state.teams.b;
    var seq = state.sequence || [];
    var choices = state.choices || [];

    var purse = el('purse');
    if (purse) {
      ['a', 'b'].forEach(function (side) {
        var spent = (state.picks[side] || []).reduce(function (sum, id) {
          var node = document.querySelector('.tile[data-id="' + CSS.escape(id) + '"]');
          return sum + (node ? Number(node.dataset.cost || 0) : 0);
        }, 0);
        var box = purse.querySelector('[data-purse="' + side + '"]');
        if (!box) return;
        box.querySelector('b').textContent = String(Math.round(spent * 10) / 10);
        box.className = CAP !== null && spent > CAP ? 'over' : '';
      });
    }

    ['a', 'b'].forEach(function (side) {
      var suffix = side === 'a' ? 'A' : 'B';
      var plate = el('team' + suffix);
      var active = !state.done && state.current && state.current.side === side;
      plate.className = 'team t' + side + (active ? ' act' : '');

      var rd = el('ready' + suffix);
      if (rd && state.present) {
        var here = !!state.present[side];
        rd.textContent = here ? '● на месте' : '○ ожидание';
        rd.className = 'ready-dot' + (here ? ' ok' : '');
      }

      var taken = (state.picks && state.picks[side]) || [];
      var pickQuota = seq.filter(function (s) { return s.side === side && s.kind === 'pick'; }).length;
      var slotCount = Math.max(pickQuota, taken.length);
      var picksHtml = '';
      if (slotCount === 0) {
        picksHtml = '<span class="none">пока ничего</span>';
      } else {
        for (var i = 0; i < slotCount; i += 1) {
          var id = taken[i];
          if (id) {
            var opt = byId[id] || { label: id };
            var src = opt.imageUrl || opt.iconUrl;
            picksHtml += '<span class="pslot filled" title="' + esc(opt.label) + '">' +
              (src ? '<img src="' + esc(src) + '" alt="' + esc(opt.label) + '">' : '') +
              '<span class="cap">' + esc(opt.label) + '</span></span>';
          } else {
            var nextUp = active && state.current.kind === 'pick' && i === taken.length;
            picksHtml += '<span class="pslot' + (nextUp ? ' next-up' : '') + '"><span class="idx">' + String(i + 1).padStart(2, '0') + '</span></span>';
          }
        }
      }
      el('picks' + suffix).innerHTML = picksHtml;

      var banQuota = seq.filter(function (s) { return s.side === side && s.kind === 'ban'; }).length;
      var sideBans = choices.filter(function (c) { return c.side === side && c.kind === 'ban'; });
      var bansBox = el('bans' + suffix);
      if (bansBox) {
        var bTotal = Math.max(banQuota, sideBans.length);
        if (bTotal === 0) { bansBox.innerHTML = ''; return; }
        var bh = '<span class="blbl">Баны</span>';
        for (var j = 0; j < bTotal; j += 1) {
          var bc = sideBans[j];
          if (bc) {
            var bopt = bc.optionId ? byId[bc.optionId] : null;
            var bsrc = bopt && (bopt.iconUrl || bopt.imageUrl);
            bh += '<span class="bslot filled" title="' + esc(bopt ? bopt.label : 'пропуск') + '">' +
              (bsrc ? '<img src="' + esc(bsrc) + '" alt="' + esc(bopt.label) + '">' : '—') + '</span>';
          } else {
            var bNext = active && state.current.kind === 'ban' && j === sideBans.length;
            bh += '<span class="bslot' + (bNext ? ' next-up' : '') + '"></span>';
          }
        }
        bansBox.innerHTML = bh;
      }
    });
  }

  function renderTurn() {
    var turn = el('turn');
    var wave = el('waveTag');
    if (wave) wave.textContent = waveLabel();
    var fuse = '<i class="fuse" id="fuse"></i>';
    if (state.done) {
      turn.className = 'turn';
      turn.innerHTML = 'Драфт закончен' + fuse;
    } else if (state.armed === false) {
      var waiting = [];
      if (state.present && !state.present.a) waiting.push(esc(teamName('a')));
      if (state.present && !state.present.b) waiting.push(esc(teamName('b')));
      var isBan0 = state.current && state.current.kind === 'ban';
      turn.className = 'turn' + (myTurn() ? ' mine' + (isBan0 ? ' is-ban' : '') : '');
      turn.innerHTML = (waiting.length > 0 ? 'Ждём: ' + waiting.join(', ') : 'Старт…') + fuse;
    } else if (!state.current) {
      turn.className = 'turn';
      turn.innerHTML = 'Ожидание' + fuse;
    } else {
      var ban = state.current.kind === 'ban';
      var label = myTurn()
        ? 'Твой ход · ' + (ban ? 'бан' : 'пик')
        : esc(teamName(state.current.side)) + ' · ' + (ban ? 'банит' : 'выбирает');
      turn.className = 'turn' + (myTurn() ? ' mine' + (ban ? ' is-ban' : '') : '');
      turn.innerHTML = label + '<span class="clock" id="clock"></span>' + fuse;
    }

    var skip = el('skip');
    var canSkip = !!(myTurn() && state.current.kind === 'ban');
    skip.hidden = !canSkip;
    skip.disabled = !canSkip;

    var ready = el('ready');
    var canReady = !!(state.you && !state.done && state.armed === false && state.present && !state.present[state.you]);
    ready.hidden = !canReady;
    ready.disabled = !canReady;
  }

  function tileClass(id, group, resultIds, button) {
    var mirrored = isMirrored(group);
    var banned = isBanned(id);
    var byA = heldBy(id, 'a');
    var byB = heldBy(id, 'b');

    var classes = ['tile'];
    if (banned) classes.push('banned');
    else if (byA && byB) classes.push('by-both');
    else if (byA) classes.push('by-a');
    else if (byB) classes.push('by-b');
    else classes.push('free');

    if (resultIds.indexOf(id) >= 0) classes.push('won');
    if (button && button.dataset.lack === '1') classes.push('lacks-you');
    if (CAP !== null && Number(button && button.dataset.cost) > CAP) classes.push('pricey');

    if (myTurn() && state.current.group === group) {
      var mine = heldBy(id, state.you);
      var blocked = banned || mine || (!mirrored && (byA || byB));
      if (!blocked) {
        classes.push('hot');
        if (stagedId === id) classes.push('staged');
        var byFoe = state.you === 'a' ? byB : byA;
        if (mirrored && byFoe) classes.push('mirror');
      }
    }
    return classes.join(' ');
  }

  function renderPhases() {
    state.phases.forEach(function (phase) {
      var section = el('ph-' + phase.group);
      if (!section) return;
      var active = !state.done && state.current && state.current.group === phase.group;
      section.className = 'phase' + (active ? ' act' : '');

      var meta = section.querySelector('[data-pm]');
      if (meta) meta.textContent = phase.done + ' из ' + phase.total;

      var board = section.querySelector('[data-board]');
      var intent = active && myTurn() ? (state.current.kind === 'ban' ? 'ban' : 'pick-' + state.you) : '';
      if (board.dataset.intent !== intent) board.dataset.intent = intent;

      var needle = filters[phase.group] || '';
      var mode = statusFilters[phase.group] || 'all';
      var shown = 0;
      var total = board.children.length;

      Array.prototype.forEach.call(board.children, function (button) {
        var id = button.dataset.id;
        var next = tileClass(id, phase.group, phase.resultIds, button);
        if (button.className !== next) button.className = next;

        var by = button.querySelector('.by');
        var holders = [];
        var banned = isBanned(id);
        var byA = heldBy(id, 'a');
        var byB = heldBy(id, 'b');
        if (!banned) {
          if (byA) holders.push(state.teams.a);
          if (byB) holders.push(state.teams.b);
        }
        var label = holders.join(' и ');
        if (by.textContent !== label) by.textContent = label;

        var option = byId[id] || { label: '' };
        var textMiss = needle && option.label.toLowerCase().indexOf(needle) < 0;
        var stateMiss =
          (mode === 'free' && (banned || (!isMirrored(phase.group) && (byA || byB)))) ||
          (mode === 'picked' && (!byA && !byB)) ||
          (mode === 'banned' && !banned);
        var hidden = !!(textMiss || stateMiss);
        button.hidden = hidden;
        if (!hidden) shown += 1;
      });

      var pc = section.querySelector('[data-pcount]');
      if (pc) pc.textContent = shown === total ? (total + ' всего') : (shown + ' из ' + total);

      var result = section.querySelector('[data-pres]');
      if (!result) return;
      if (phase.done < phase.total || phase.resultIds.length === 0) {
        result.innerHTML = '';
        return;
      }
      var names = phase.resultIds.map(function (id) { return esc((byId[id] || { label: id }).label); });
      result.innerHTML =
        phase.group === 'maps'
          ? 'Играете на <b>' + names.join('</b>, <b>') + '</b>. Оставшуюся карту не выбирал никто — она решающая.'
          : 'Взято: <b>' + names.join('</b>, <b>') + '</b>. Воспроизведите это в лобби.';
    });
  }

  function renderSummary() {
    var box = el('summary');
    if (!box) return;
    if (!state.done) { box.classList.remove('open'); return; }
    var nameOf = function (id) { return (byId[id] || { label: id }).label; };
    var picksA = (state.picks && state.picks.a || []).map(nameOf);
    var picksB = (state.picks && state.picks.b || []).map(nameOf);
    var bans = (state.banned || []).map(nameOf);
    box.innerHTML =
      '<div class="summary-head"><h3>Итог драфта · готово к лобби</h3><button type="button" class="chip" id="copyDraft">Скопировать для Discord</button></div>' +
      '<div class="summary-cols">' +
      '<div class="summary-team" style="--who:var(--side-a)"><strong>' + esc(state.teams.a) + '</strong><div class="slist">' +
      picksA.map(function (n) { return '<span class="sitem">' + esc(n) + '</span>'; }).join('') + '</div></div>' +
      '<div class="summary-team" style="--who:var(--side-b)"><strong>' + esc(state.teams.b) + '</strong><div class="slist">' +
      picksB.map(function (n) { return '<span class="sitem">' + esc(n) + '</span>'; }).join('') + '</div></div>' +
      '</div>' +
      (bans.length ? '<p class="dim mono" style="font-size:.74rem;margin:.7rem 0 0">Баны: ' + esc(bans.join(', ')) + '</p>' : '');
    box.classList.add('open');
    var copyBtn = el('copyDraft');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var md = '**' + state.tournamentName + ' — итог драфта**\\n' +
          '• **' + state.teams.a + ':** ' + (picksA.join(', ') || '—') + '\\n' +
          '• **' + state.teams.b + ':** ' + (picksB.join(', ') || '—') +
          (bans.length ? '\\n• **Баны:** ' + bans.join(', ') : '');
        if (navigator.clipboard) {
          navigator.clipboard.writeText(md).then(function () { copyBtn.textContent = 'Скопировано ✓'; setTimeout(function () { copyBtn.textContent = 'Скопировать для Discord'; }, 2000); });
        }
      });
    }
  }

  var hoveredId = null;
  function emitDraft3d() {
    var picksAIds = (state.picks && state.picks.a) || [];
    var picksBIds = (state.picks && state.picks.b) || [];
    var pickMap = function (id) {
      var o = byId[id];
      return o ? { id: o.id, label: o.label, imageUrl: o.imageUrl || o.iconUrl || null } : { id: id, label: id, imageUrl: null };
    };
    var pid = stagedId || hoveredId || null;
    var seq = state.sequence || [];
    var teamPicks = 0;
    for (var i = 0; i < seq.length; i += 1) {
      if (seq[i] && seq[i].side === 'a' && seq[i].kind === 'pick' && seq[i].group !== 'valorant-maps') teamPicks += 1;
    }
    var detail = {
      picksA: picksAIds.filter(function (id) { return !byId[id] || byId[id].group !== 'valorant-maps'; }).map(pickMap),
      picksB: picksBIds.filter(function (id) { return !byId[id] || byId[id].group !== 'valorant-maps'; }).map(pickMap),
      banCount: (state.banned || []).length,
      activeSide: state.current ? state.current.side : null,
      activeKind: state.current ? state.current.kind : 'pick',
      previewOption: pid ? pickMap(pid) : null,
      teamSize: teamPicks || 6,
      done: Boolean(state.done),
    };
    window.__lastDraft3dSync = detail;
    window.dispatchEvent(new CustomEvent('draft-3d-sync', { detail: detail }));
  }

  function render() {
    renderTimeline();
    renderTeams();
    renderTurn();
    renderPhases();
    renderStage();
    renderSummary();
    el('next').textContent = nextHint();
    emitDraft3d();
    tick();
  }

  var STEP_MS = 60000;
  function tick() {
    var clock = el('clock');
    var fuse = el('fuse');
    var turn = el('turn');
    if (!state.deadlineAt) {
      if (clock) clock.textContent = '';
      if (fuse) fuse.style.transform = 'scaleX(0)';
      turn.classList.remove('urgent', 'over');
      return;
    }
    var leftMs = Math.max(0, new Date(state.deadlineAt).getTime() - Date.now());
    var left = Math.round(leftMs / 1000);
    if (clock) clock.textContent = left + ' с';
    if (fuse) fuse.style.transform = 'scaleX(' + Math.min(1, leftMs / STEP_MS) + ')';
    turn.classList.toggle('urgent', left > 0 && left <= 10);
    turn.classList.toggle('over', left === 0);
    if (left > 0 && left <= 5 && left !== lastTickSec && myTurn()) {
      lastTickSec = left;
      playSfx('tick');
    }
  }

  function apply(next) {
    if (!next.pool) next.pool = pool;
    var advanced = typeof next.step === 'number' && next.step > lastStep;
    var latest = advanced && next.choices && next.choices.length ? next.choices[next.choices.length - 1] : null;
    if (advanced) {
      lastStep = next.step;
      stagedId = null;
      lastTickSec = -1;
    }
    state = next;
    render();
    if (latest) {
      playSfx(latest.kind);
      showBanner(latest);
    }
  }

  function say(message) { el('err').textContent = message || ''; }

  async function refresh() {
    try {
      var response = await fetch('/api/draft/' + state.matchId + (token ? '?as=' + encodeURIComponent(token) : ''), { cache: 'no-store' });
      if (response.ok) apply(await response.json());
    } catch (error) {}
  }

  async function choose(optionId) {
    say('');
    try {
      var response = await fetch('/api/draft/' + state.matchId + '/choose', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: token, optionId: optionId }),
      });
      var body = await response.json();
      if (!response.ok) { say(body.error || 'Ход не принят.'); await refresh(); return; }
      apply(body);
    } catch (error) {
      say('Не дошло до сервера — попробуй ещё раз.');
    }
  }

  document.addEventListener('click', function (event) {
    var pill = event.target.closest ? event.target.closest('.st-pill') : null;
    if (pill) {
      var group = pill.parentElement.dataset.stgroup;
      statusFilters[group] = pill.dataset.st;
      Array.prototype.forEach.call(pill.parentElement.children, function (b) {
        b.setAttribute('aria-pressed', b === pill ? 'true' : 'false');
      });
      renderPhases();
      return;
    }
    var button = event.target.closest ? event.target.closest('.tile') : null;
    if (!button || !button.classList.contains('hot')) return;
    var id = button.dataset.id;
    // Первый клик ставит героя на подтверждение, повторный сразу фиксирует ход.
    if (stagedId === id) { choose(id); return; }
    stagedId = id;
    playSfx('select');
    renderPhases();
    renderStage();
    emitDraft3d();
  });

  document.addEventListener('mouseover', function (event) {
    var tile = event.target && event.target.closest ? event.target.closest('.tile.hot') : null;
    var nextId = tile ? tile.dataset.id : null;
    if (nextId !== hoveredId) {
      hoveredId = nextId;
      if (!stagedId) emitDraft3d();
    }
  });
  document.addEventListener('mouseout', function (event) {
    var tile = event.target && event.target.closest ? event.target.closest('.tile.hot') : null;
    if (!tile) return;
    if (hoveredId === tile.dataset.id) {
      hoveredId = null;
      if (!stagedId) emitDraft3d();
    }
  });

  el('stageGo').addEventListener('click', function () { if (stagedId) choose(stagedId); });
  el('stageCancel').addEventListener('click', function () { stagedId = null; renderPhases(); renderStage(); emitDraft3d(); });
  el('skip').addEventListener('click', function () { stagedId = null; choose(null); });

  el('ready').addEventListener('click', async function () {
    say('');
    try {
      var response = await fetch('/api/draft/' + state.matchId + '/ready', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: token }),
      });
      var body = await response.json();
      if (!response.ok) { say(body.error || 'Отметка не принята.'); return; }
      playSfx('pick');
      apply(body);
    } catch (error) {
      say('Не дошло до сервера — попробуй ещё раз.');
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-filter]'), function (input) {
    input.addEventListener('input', function () {
      filters[input.dataset.filter] = input.value.trim().toLowerCase();
      renderPhases();
    });
  });

  document.addEventListener('keydown', function (event) {
    var typing = event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName);
    if (event.key === '/' && !typing) {
      var firstFilter = document.querySelector('[data-filter]');
      if (firstFilter) { event.preventDefault(); firstFilter.focus(); }
      return;
    }
    if (event.key === 'Escape' && stagedId) {
      stagedId = null;
      renderPhases();
      renderStage();
    } else if (event.key === 'Enter' && stagedId && !typing) {
      event.preventDefault();
      choose(stagedId);
    }
  });

  render();
  setInterval(tick, 1000);

  var live = false;
  if (state.tournamentId && 'EventSource' in window) {
    var source = new EventSource('/api/live/t/' + state.tournamentId);
    source.addEventListener('open', function () { if (live === false) refresh(); live = true; });
    source.addEventListener('error', function () { live = false; });
    source.addEventListener('change', function (event) {
      try {
        var data = JSON.parse(event.data);
        if (!data.matchIds || data.matchIds.indexOf(state.matchId) !== -1) refresh();
      } catch (error) {
        refresh();
      }
    });
  }
  setInterval(function () { if (!state.done && !live) refresh(); }, 2000);
  setInterval(function () { refresh(); }, 30000);
})();
</script>`;
}
