import { TOURNAMENT_GAME_LABELS } from '../tournaments/games.js';
import type { TournamentGame } from '../tournaments/schema.js';
import { GAME_IDENTITY, SERVER_CREDIT } from './art.js';
import { buildCosmosEngineModule } from './cosmos-engine-3d.js';
import { DRAFT_STYLE } from './draft-page.js';
import { buildDraftStage3dModule } from './draft-stage-3d.js';
import { buildThreeImportMap, CUTOUT_HELPER_CODE } from './greta-stage.js';
import { HERO_STAGE_3D_CODE } from './hero-stage-3d.js';
import { LEGEND_STANDS, type LegendStandSpec } from './legends.js';
import { scanModelInventory, type ModelInventory } from './models.js';
import { escape } from './render.js';
import { PLANETS, fallbackInhabitants, type WorldArena, type WorldInhabitant } from './worlds.js';

/**
 * Полноэкранная AAA 3D-витрина звёздной системы (`/`, `/worlds`, `/star`, `/world/:game`)
 * на едином Three.js рендерере с селективным HDR Bloom, редакционным HUD, проецируемыми
 * 3D-выносками и бесшовным спуском камеры в театральный 3D-шоурум «Зал легенд».
 */

export interface UniverseTournamentSummary {
  id: number;
  name: string;
  game: TournamentGame;
  state: string;
  entryMode: string;
  teamSize: number;
  entrantCount: number;
}

export interface UniverseBootData {
  initialGame: TournamentGame | 'founder' | null;
  liveDrafts: Partial<Record<TournamentGame, string>>;
  tournaments: UniverseTournamentSummary[];
  models?: ModelInventory;
  serverTitle?: string;
  founderName?: string;
  inhabitants?: Partial<Record<TournamentGame, readonly WorldInhabitant[]>>;
  sourceNotes?: Partial<Record<TournamentGame, string>>;
}

export interface DraftStudioOptions {
  title: string;
  game: TournamentGame;
  body: string;
  toolbar?: string;
  refImageUrl?: string | null;
  models?: ModelInventory;
}

interface SerializedWorld {
  index: string;
  game: TournamentGame;
  label: string;
  codename: string;
  sector: string;
  atmosphere: string;
  tagline: string;
  accent: string;
  secondary: string;
  nebula: string;
  formatLabel: string;
  draftSummary: string;
  inhabitantsLabel: string;
  inhabitantsCountText: string;
  inhabitantAspect: '3/4' | '16/9' | '2/1' | '1/1';
  arenasTitle: string;
  arenas: readonly WorldArena[];
  legends: readonly LegendStandSpec[];
  inhabitants: readonly WorldInhabitant[];
  liveDraftUrl: string | null;
  modelUrl: string | null;
  arenaUrl: string | null;
  refUrl: string | null;
  sourceNote: string;
}

const WORLD_NEBULA: Record<TournamentGame, string> = {
  deadlock: '154, 198, 62',
  dota2:    '238, 114, 46',
  valorant: '240, 76, 98',
  genshin:  '64, 204, 152',
  lol:      '204, 174, 112',
  tft:      '150, 130, 224',
};

function plural(n: number, one: string, few: string, many: string): string {
  const m100 = n % 100;
  if (m100 >= 11 && m100 <= 14) return `${n} ${many}`;
  const m10 = n % 10;
  if (m10 === 1) return `${n} ${one}`;
  if (m10 >= 2 && m10 <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}

function inhabitantsPhrase(game: TournamentGame, count: number): string {
  if (game === 'valorant') return plural(count, 'агент', 'агента', 'агентов');
  if (game === 'genshin') return plural(count, 'персонаж', 'персонажа', 'персонажей');
  return plural(count, 'герой', 'героя', 'героев');
}

const FONT_LINKS = `<link rel="stylesheet" href="/assets/fonts/fonts.css">`;

function favicon(accent: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'>` +
    `<rect width='32' height='32' rx='8' fill='#03060f'/>` +
    `<circle cx='16' cy='16' r='6' fill='${accent}'/>` +
    `<ellipse cx='16' cy='16' rx='13' ry='4.5' transform='rotate(-22 16 16)' fill='none' stroke='${accent}' stroke-width='1.5' opacity='.85'/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const UNIVERSE_STYLE = `
:root {
  --bg: #03060f;
  --ink: #f6f3eb;
  --muted: rgba(242, 238, 230, 0.62);
  --faint: rgba(242, 238, 230, 0.34);
  --line: rgba(255, 255, 255, 0.12);
  --line-hi: rgba(255, 255, 255, 0.34);
  --glass: rgba(8, 12, 22, 0.56);
  --glass-hi: rgba(11, 16, 29, 0.82);
  --accent: #f0c46c;
  --neb: 214, 152, 54;
  --display: 'Unbounded', 'Manrope', 'Segoe UI', system-ui, sans-serif;
  --sans: 'Manrope', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
  --ease: cubic-bezier(0.16, 1, 0.3, 1);
}

body.studio {
  --bg: #d4cdc1;
  --ink: #171614;
  --muted: rgba(23, 22, 20, 0.64);
  --faint: rgba(23, 22, 20, 0.38);
  --line: rgba(23, 22, 20, 0.14);
  --line-hi: rgba(23, 22, 20, 0.42);
  --glass: rgba(239, 234, 225, 0.66);
  --glass-hi: rgba(242, 237, 228, 0.9);
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; background: var(--bg); }
body {
  margin: 0; min-height: 100vh; color: var(--ink); background: var(--bg);
  font: 400 14.5px/1.6 var(--sans); -webkit-font-smoothing: antialiased;
  overflow-x: clip; transition: color 0.45s ease, background-color 0.45s ease;
  user-select: none;
}
body.mode-system { overflow: hidden; height: 100vh; }
body.is-dragging { cursor: grabbing !important; }
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; padding: 0; }
button:focus-visible, a:focus-visible, input:focus-visible { outline: 1px solid var(--accent); outline-offset: 3px; }

/* ── Единая полноэкранная 3D-сцена ────────────────────────────────────────────────── */
#planetsStage {
  position: fixed; inset: 0; z-index: 1; overflow: hidden;
}
#universeGL {
  position: absolute; inset: 0; width: 100%; height: 100%; display: block;
}

/* Мягкая киновиньетка и плёночное зерно (убирает бандинг на тёмных градиентах). */
.cine-vignette {
  position: fixed; inset: 0; z-index: 3; pointer-events: none;
  background:
    radial-gradient(88% 84% at 54% 48%, transparent 46%, rgba(2, 4, 10, 0.56) 100%),
    linear-gradient(to top, rgba(2, 4, 10, 0.68) 0%, transparent 28%);
  transition: opacity 0.55s ease;
}
body.studio .cine-vignette {
  background: radial-gradient(92% 88% at 54% 48%, transparent 56%, rgba(86, 78, 66, 0.24) 100%);
}
.cine-grain {
  position: fixed; inset: 0; z-index: 4; pointer-events: none; opacity: 0.036;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 180px 180px;
}

/* Резервный слой, если WebGL полностью отключён в просмотрщике. */
#fallbackLayer {
  position: absolute; inset: 0; z-index: 2; display: none; align-items: center; justify-content: center;
  background: radial-gradient(58% 60% at 52% 48%, rgba(var(--neb), 0.28), #03060f 72%);
}
body.no-webgl #fallbackLayer { display: flex; }
body.no-webgl #universeGL { display: none; }
#fallbackCanvas {
  width: min(74vmin, 620px); height: min(74vmin, 620px); object-fit: contain;
  filter: drop-shadow(0 0 42px rgba(var(--neb), 0.35)) drop-shadow(0 36px 56px rgba(0, 0, 0, 0.84));
  transition: transform 0.6s var(--ease);
}
.webgl-note {
  position: fixed; top: 82px; left: 50%; transform: translateX(-50%); z-index: 42;
  display: none; padding: 0.42rem 0.9rem; border-radius: 999px;
  background: rgba(12, 16, 28, 0.86); border: 1px solid rgba(240, 196, 108, 0.45);
  font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.1em; color: #f5e2b5;
  backdrop-filter: blur(14px); white-space: nowrap;
}
body.no-webgl .webgl-note { display: inline-flex; align-items: center; gap: 0.5rem; }

/* ── Занавес предзагрузки 3D-моделей ─────────────────────────────────────────────── */
.boot-curtain {
  position: fixed; inset: 0; z-index: 90;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.35rem;
  background: radial-gradient(60% 55% at 50% 48%, rgba(214, 152, 54, 0.12), #02040a 68%);
  transition: opacity 0.85s var(--ease), visibility 0.85s var(--ease);
}
.boot-curtain.done { opacity: 0; visibility: hidden; pointer-events: none; }
.boot-mark {
  width: 64px; height: 64px; border-radius: 50%; position: relative;
  border: 1px solid rgba(240, 196, 108, 0.55);
  box-shadow: 0 0 46px rgba(240, 196, 108, 0.28);
  animation: bootSpin 5.5s linear infinite;
}
.boot-mark::before {
  content: ''; position: absolute; inset: 10px; border-radius: 50%;
  border: 1px dashed rgba(240, 196, 108, 0.42);
}
.boot-mark::after {
  content: ''; position: absolute; left: 50%; top: -3px; width: 6px; height: 6px;
  margin-left: -3px; border-radius: 50%; background: #ffe3a3;
  box-shadow: 0 0 12px #f0c46c;
}
@keyframes bootSpin { to { transform: rotate(360deg); } }
.boot-title {
  font-family: var(--display); font-size: 0.86rem; font-weight: 500;
  letter-spacing: 0.38em; text-indent: 0.38em; text-transform: uppercase; color: #f6f3eb;
}
.boot-bar { width: min(220px, 60vw); height: 1px; background: rgba(255, 255, 255, 0.14); overflow: hidden; }
.boot-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #c98d32, #ffe2a1); transition: width 0.3s var(--ease); }
.boot-pct { font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.22em; color: rgba(246, 243, 235, 0.58); }

/* ── Проецируемые 3D-выноски небесных тел ────────────────────────────────────────── */
#hudLabels {
  position: fixed; inset: 0; z-index: 12; pointer-events: none; overflow: hidden;
  transition: opacity 0.28s ease;
}
body:not(.mode-system) #hudLabels { opacity: 0; visibility: hidden; pointer-events: none; }
body:not(.mode-system) .h-pin { pointer-events: none !important; display: none; }
.h-pin {
  position: absolute; left: 0; top: 0; pointer-events: auto;
  display: inline-flex; flex-direction: column; align-items: center; gap: 0.24rem;
  transform: translate3d(-9999px, -9999px, 0);
  opacity: 0; transition: opacity 0.3s ease;
  cursor: pointer; will-change: transform;
}
.h-pin.vis { opacity: var(--po, 0.84); }
.h-pin:hover, .h-pin.hot { opacity: 1 !important; z-index: 4; }
.h-pin-tag {
  display: inline-flex; align-items: center; gap: 0.44rem;
  padding: 0.26rem 0.62rem; border-radius: 999px;
  background: rgba(4, 7, 15, 0.52); backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.11);
  transition: border-color 0.25s, background-color 0.25s, transform 0.3s var(--ease);
}
body.studio .h-pin-tag { background: rgba(242, 237, 228, 0.72); border-color: rgba(23, 22, 20, 0.15); }
.h-pin:hover .h-pin-tag, .h-pin.hot .h-pin-tag {
  border-color: var(--pc);
  background: rgba(6, 10, 20, 0.84);
  transform: translateY(-3px);
}
body.studio .h-pin:hover .h-pin-tag, body.studio .h-pin.hot .h-pin-tag { background: rgba(248, 244, 237, 0.96); }
.h-pin-ix { font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.14em; color: var(--pc); }
.h-pin-nm { font-family: var(--display); font-size: 0.6rem; font-weight: 500; letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap; }
.h-pin-stem {
  width: 1px; height: 16px;
  background: linear-gradient(to bottom, var(--pc), transparent);
  opacity: 0.65;
}
.h-pin-dot {
  width: 5px; height: 5px; border-radius: 50%; background: var(--pc);
  box-shadow: 0 0 12px var(--pc);
}

/* ── Верхняя навигационная полоса ────────────────────────────────────────────────── */
.topbar {
  position: fixed; inset: 0 0 auto; z-index: 40;
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 1rem;
  padding: 18px clamp(18px, 3.2vw, 44px) 28px;
  background: linear-gradient(to bottom, rgba(3, 6, 15, 0.88) 0%, rgba(3, 6, 15, 0.46) 62%, transparent 100%);
  pointer-events: none; transition: background 0.45s ease;
}
body.studio .topbar {
  background: linear-gradient(to bottom, rgba(212, 205, 193, 0.92) 0%, rgba(212, 205, 193, 0.45) 62%, transparent 100%);
}
.topbar > * { pointer-events: auto; }

.brand {
  justify-self: start; display: inline-flex; align-items: center; gap: 0.72rem;
  font-family: var(--display); font-size: 0.72rem; font-weight: 600;
  letter-spacing: 0.2em; text-transform: uppercase;
}
.brand-mark {
  width: 22px; height: 22px; border-radius: 50%; position: relative;
  border: 1px solid color-mix(in srgb, var(--accent) 78%, #fff);
  box-shadow: 0 0 18px color-mix(in srgb, var(--accent) 55%, transparent);
}
.brand-mark::before {
  content: ''; position: absolute; inset: 6px; border-radius: 50%; background: var(--accent);
}

.nav-pill {
  justify-self: center; display: inline-flex; align-items: center; gap: 2px;
  padding: 4px; border-radius: 999px;
  background: var(--glass); backdrop-filter: blur(22px) saturate(145%);
  -webkit-backdrop-filter: blur(22px) saturate(145%);
  border: 1px solid var(--line);
}
.nav-pill button, .nav-pill a {
  display: inline-flex; align-items: center;
  padding: 0.44rem 0.92rem; border-radius: 999px;
  font-size: 0.76rem; font-weight: 400; color: var(--muted); white-space: nowrap;
  transition: color 0.22s, background-color 0.28s var(--ease);
}
.nav-pill button:hover, .nav-pill a:hover { color: var(--ink); }
.nav-pill button.active, .nav-pill a.active { background: var(--ink); color: var(--bg); font-weight: 500; }

.nav-right {
  justify-self: end; display: inline-flex; align-items: center; gap: 0.55rem;
}
.pill-ghost {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.38rem;
  padding: 0.44rem 0.84rem; border-radius: 999px;
  border: 1px solid var(--line); background: var(--glass); backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  font-family: var(--mono); font-size: 0.63rem; letter-spacing: 0.12em; text-transform: uppercase;
  white-space: nowrap; color: var(--ink);
  transition: border-color 0.22s, background-color 0.22s;
}
.pill-ghost:hover { border-color: var(--line-hi); background: var(--glass-hi); }

.mood-btn {
  width: 34px; height: 34px; padding: 0; flex-shrink: 0;
}
.mood-btn svg { width: 15px; height: 15px; display: block; }
.mood-btn .mood-ico-moon { display: none; }
body.studio .mood-btn .mood-ico-sun { display: none; }
body.studio .mood-btn .mood-ico-moon { display: block; }

.u-dd { position: relative; display: inline-flex; align-items: center; }
.u-dd > summary { list-style: none; cursor: pointer; user-select: none; }
.u-dd > summary::-webkit-details-marker { display: none; }
.u-dd-caret { display: inline-flex; transition: transform 0.2s var(--ease); opacity: 0.78; }
.u-dd[open] > summary { border-color: var(--line-hi); background: var(--glass-hi); }
.u-dd[open] > summary .u-dd-caret { transform: rotate(180deg); opacity: 1; }
.u-dd-panel {
  position: absolute; top: calc(100% + 10px); right: 0; z-index: 70;
  min-width: 214px; padding: 6px; border-radius: 14px;
  background: var(--glass-hi); backdrop-filter: blur(22px) saturate(145%);
  -webkit-backdrop-filter: blur(22px) saturate(145%);
  border: 1px solid var(--line-hi);
  box-shadow: 0 22px 54px -16px rgba(0, 0, 0, 0.72);
  display: flex; flex-direction: column; gap: 2px;
}
.u-dd-lbl {
  padding: 5px 10px 3px;
  font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.16em;
  text-transform: uppercase; color: var(--faint);
}
.u-dd-sep { height: 1px; background: var(--line); margin: 4px 6px; }
.u-dd-item {
  width: 100%; text-align: left;
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
  padding: 0.48rem 0.68rem; border-radius: 9px;
  font-size: 0.78rem; font-weight: 500; color: var(--muted); white-space: nowrap;
  transition: color 0.16s, background-color 0.16s;
}
.u-dd-item:hover, .u-dd-item:focus-visible {
  color: var(--ink);
  background: color-mix(in srgb, var(--ink) 8%, transparent);
}
.u-dd-item.active {
  color: var(--ink);
  background: color-mix(in srgb, var(--accent) 16%, transparent);
}
.u-dd-meta {
  font-family: var(--mono); font-size: 0.6rem; color: var(--faint);
  max-width: 108px; overflow: hidden; text-overflow: ellipsis;
}
.u-dd-arrow { font-family: var(--mono); font-size: 0.66rem; color: var(--faint); }
.mobile-menu-dd { display: none; }
.u-dd-mobile-tourn { display: none; flex-direction: column; gap: 2px; }

.pill-cta {
  padding: 0.48rem 1.05rem; border-radius: 999px;
  background: var(--accent); color: #090c12;
  font-size: 0.75rem; font-weight: 600; letter-spacing: 0.01em; white-space: nowrap;
  transition: transform 0.25s var(--ease), filter 0.22s;
}
.pill-cta:hover { transform: translateY(-1px); filter: brightness(1.08); }

/* ── Режим звёздной системы — нижняя редакционная композиция ─────────────────────── */
.sys-hud {
  position: fixed; inset: auto 0 0; z-index: 20; pointer-events: none;
  display: flex; align-items: flex-end; justify-content: space-between; gap: 2rem;
  padding: 0 clamp(22px, 3.6vw, 52px) clamp(24px, 3.8vh, 42px);
  transition: opacity 0.45s var(--ease), transform 0.55s var(--ease), visibility 0.45s;
}
.sys-hud.hidden { opacity: 0; transform: translateY(22px); visibility: hidden; }
.sys-copy { max-width: 500px; pointer-events: auto; }
.eyebrow {
  display: inline-flex; align-items: center; gap: 0.62rem;
  font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.22em;
  text-transform: uppercase; color: var(--accent); margin: 0 0 0.75rem;
}
.eyebrow::before { content: ''; width: 22px; height: 1px; background: var(--accent); opacity: 0.85; }
.sys-title {
  margin: 0; font-family: var(--display); font-weight: 600;
  font-size: clamp(2rem, 4.4vw, 3.85rem); line-height: 0.98; letter-spacing: -0.04em;
  text-shadow: 0 12px 44px rgba(0, 0, 0, 0.48);
}
body.studio .sys-title { text-shadow: none; }
.sys-desc {
  margin: 0.85rem 0 1.45rem; font-size: 0.94rem; line-height: 1.58; color: var(--muted);
  max-width: 44ch;
}
.actions { display: inline-flex; align-items: center; gap: 0.72rem; flex-wrap: wrap; }
.btn-hero {
  display: inline-flex; align-items: center; gap: 0.65rem;
  padding: 0.82rem 1.55rem; border-radius: 999px;
  background: var(--ink); color: var(--bg);
  font-size: 0.84rem; font-weight: 500; letter-spacing: 0.01em;
  transition: transform 0.28s var(--ease), box-shadow 0.28s var(--ease);
}
.btn-hero:hover { transform: translateY(-2px); box-shadow: 0 16px 38px -12px color-mix(in srgb, var(--accent) 68%, #000); }
.btn-line {
  display: inline-flex; align-items: center; gap: 0.52rem;
  padding: 0.8rem 1.32rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--glass); backdrop-filter: blur(16px);
  font-size: 0.82rem; color: var(--ink);
  transition: border-color 0.22s, transform 0.25s var(--ease);
}
.btn-line:hover { border-color: var(--accent); transform: translateY(-2px); }

.sys-rail {
  display: flex; flex-direction: column; align-items: flex-end; gap: 0.85rem; pointer-events: auto;
}
.rail-list { display: inline-flex; align-items: center; gap: 0.28rem; }
.rail-btn {
  display: inline-flex; align-items: center; gap: 0.36rem;
  padding: 0.46rem 0.72rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.63rem; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--muted); border: 1px solid transparent;
  transition: color 0.2s, border-color 0.25s, background-color 0.25s;
}
.rail-btn:hover { color: var(--ink); }
.rail-btn.active {
  color: var(--ink); border-color: color-mix(in srgb, var(--accent) 72%, transparent);
  background: var(--glass); backdrop-filter: blur(16px);
}
.rail-btn i { width: 5px; height: 5px; border-radius: 50%; background: var(--rc); opacity: 0.45; }
.rail-btn.active i { opacity: 1; box-shadow: 0 0 10px var(--rc); }
.sys-hint {
  font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.18em;
  text-transform: uppercase; color: var(--faint);
}

/* ── Страница планеты и звезды (скролл поверх живой 3D-сцены) ─────────────────────── */
#detailLayer {
  position: relative; z-index: 18; pointer-events: none;
  opacity: 0; transition: opacity 0.5s var(--ease);
}
#detailLayer.open { opacity: 1; }
#detailLayer a, #detailLayer button, #detailLayer input, #detailLayer .below-deck { pointer-events: auto; }

.world-hero {
  min-height: 100vh; display: flex; flex-direction: column; justify-content: flex-end;
  padding: 112px clamp(24px, 4.4vw, 68px) clamp(44px, 7vh, 78px);
}
.wh-inner { max-width: 560px; pointer-events: auto; }
.wh-back {
  display: inline-flex; align-items: center; gap: 0.55rem; margin-bottom: 1.8rem;
  font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.2em; text-transform: uppercase;
  color: var(--muted); transition: color 0.2s, transform 0.25s var(--ease);
}
.wh-back:hover { color: var(--ink); transform: translateX(-3px); }
.wh-title {
  margin: 0; font-family: var(--display); font-weight: 600;
  font-size: clamp(2.45rem, 6vw, 5.2rem); line-height: 0.94; letter-spacing: -0.045em;
  text-shadow: 0 18px 54px rgba(0, 0, 0, 0.45);
}
body.studio .wh-title { text-shadow: none; }
.wh-lead {
  margin: 1.15rem 0 1.45rem; font-size: 1rem; line-height: 1.62; color: var(--muted); max-width: 44ch;
}
.wh-meta {
  display: flex; align-items: center; gap: 1.45rem; flex-wrap: wrap;
  padding: 0.9rem 0; margin: 0 0 1.7rem;
  border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
}
.wh-stat b {
  display: block; font-family: var(--display); font-size: 0.92rem; font-weight: 600; letter-spacing: -0.02em;
}
.wh-stat span {
  font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.16em; text-transform: uppercase; color: var(--faint);
}

.wh-worlds-row {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.65rem;
  margin-top: 2.2rem; max-width: 680px;
}
.mini-world {
  text-align: left; padding: 0.82rem 0.95rem; border-radius: 14px;
  background: var(--glass); backdrop-filter: blur(18px);
  border: 1px solid var(--line);
  transition: border-color 0.25s, transform 0.28s var(--ease);
}
.mini-world:hover { border-color: var(--wc); transform: translateY(-3px); }
.mini-world span { display: block; font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.16em; color: var(--wc); }
.mini-world b { display: block; margin-top: 0.2rem; font-family: var(--display); font-size: 0.72rem; font-weight: 600; }

/* ── Бесшовный 3D-шоурум «Зал легенд» (прозрачное окно в камеру y = -34) ─────────── */
.hall-stage {
  position: relative; min-height: 112vh; scroll-margin-top: 0;
  display: grid; grid-template-rows: auto 1fr auto;
  padding: 96px clamp(22px, 3.8vw, 56px) clamp(26px, 4vh, 42px);
}
.hall-ghost {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  font-family: var(--display); font-weight: 700; font-size: clamp(4.8rem, 16vw, 15.5rem);
  letter-spacing: -0.055em; line-height: 1; text-transform: uppercase; white-space: nowrap;
  color: transparent; -webkit-text-stroke: 1px rgba(255, 255, 255, 0.075);
  pointer-events: none; z-index: 0; transition: opacity 0.45s ease;
}
body.studio .hall-ghost { -webkit-text-stroke-color: rgba(23, 22, 20, 0.08); }

.hall-top {
  position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem;
}
.hall-top h2 {
  margin: 0; font-family: var(--display); font-weight: 600;
  font-size: clamp(1.3rem, 2.5vw, 2.05rem); letter-spacing: -0.03em;
}
.hall-ctrls { display: inline-flex; align-items: center; gap: 0.5rem; }

.hall-mid {
  position: relative; z-index: 2;
  display: grid; grid-template-columns: minmax(220px, 310px) 1fr minmax(220px, 310px);
  align-items: center; gap: 1.5rem;
}
.hall-col { pointer-events: auto; }
.hall-col.left {
  padding-left: 1.05rem; border-left: 1px solid color-mix(in srgb, var(--ha, var(--accent)) 68%, transparent);
}
.hall-role {
  font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.2em;
  text-transform: uppercase; color: var(--ha, var(--accent)); margin: 0 0 0.4rem;
}
.hall-name {
  margin: 0; font-family: var(--display); font-weight: 600;
  font-size: clamp(1.85rem, 3.2vw, 2.9rem); line-height: 1; letter-spacing: -0.04em;
}
.hall-quote {
  margin: 0.9rem 0; font-style: italic; font-size: 0.88rem; color: var(--muted);
}
.hall-card-k {
  font-family: var(--mono); font-size: 0.57rem; letter-spacing: 0.18em;
  text-transform: uppercase; color: var(--ha, var(--accent)); margin: 1.15rem 0 0.22rem;
}
.hall-card-t { font-family: var(--display); font-size: 0.84rem; font-weight: 600; margin: 0 0 0.28rem; }
.hall-card-b { font-size: 0.82rem; line-height: 1.52; color: var(--muted); margin: 0; }

.hall-col.right {
  text-align: right; padding-right: 1.05rem;
  border-right: 1px solid var(--line);
}
.hall-tags { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.36rem; margin: 1rem 0 1.25rem; }
.hall-tag {
  padding: 0.28rem 0.64rem; border-radius: 999px; border: 1px solid var(--line);
  background: var(--glass); backdrop-filter: blur(12px);
  font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.08em; color: var(--muted);
}
.hall-loading {
  justify-self: center; font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.2em;
  text-transform: uppercase; color: var(--muted); opacity: 0; transition: opacity 0.25s;
}
.hall-loading.on { opacity: 1; }

.hall-foot {
  position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 0.7rem;
}
.hall-arrow {
  width: 40px; height: 40px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid var(--line); background: var(--glass); backdrop-filter: blur(16px);
  transition: border-color 0.22s, transform 0.22s var(--ease);
}
.hall-arrow:hover { border-color: var(--ha, var(--accent)); transform: scale(1.06); }
.hall-strip {
  display: inline-flex; align-items: center; gap: 0.25rem; padding: 4px; border-radius: 999px;
  border: 1px solid var(--line); background: var(--glass); backdrop-filter: blur(20px);
}
.hall-tab {
  display: inline-flex; align-items: center; gap: 0.45rem;
  padding: 0.48rem 1rem; border-radius: 999px;
  font-size: 0.78rem; color: var(--muted);
  transition: color 0.22s, background-color 0.28s var(--ease);
}
.hall-tab span { font-family: var(--mono); font-size: 0.58rem; opacity: 0.65; }
.hall-tab:hover { color: var(--ink); }
.hall-tab.active { background: var(--ink); color: var(--bg); font-weight: 500; }
.hall-stage.arena-only { min-height: 98vh; }
.hall-stage.arena-only .hall-top { text-shadow: 0 3px 22px rgba(0, 0, 0, 0.84); }
.hall-arena-foot {
  position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between;
  gap: 1rem; flex-wrap: wrap;
}
.hall-arena-hint {
  padding: 0.44rem 0.92rem; border-radius: 999px;
  border: 1px solid var(--line); background: var(--glass); backdrop-filter: blur(16px);
  font-family: var(--mono); font-size: 0.61rem; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--muted);
}

/* ── Нижняя палуба (пул героев, арены, турниры) ──────────────────────────────────── */
.below-deck {
  position: relative; z-index: 22;
  background: linear-gradient(to bottom, transparent 0%, rgba(4, 7, 15, 0.84) 9%, rgba(4, 7, 15, 0.96) 22%);
  backdrop-filter: blur(18px);
  padding: clamp(68px, 10vh, 118px) clamp(22px, 4.4vw, 68px) 92px;
  user-select: text;
}
body.studio .below-deck {
  background: linear-gradient(to bottom, transparent 0%, rgba(218, 211, 199, 0.86) 9%, rgba(218, 211, 199, 0.97) 22%);
}
.deck-in { max-width: 1320px; margin: 0 auto; }
.sec { margin-top: clamp(54px, 8vh, 96px); scroll-margin-top: 86px; }
.sec:first-child { margin-top: 0; }
.sec-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 1.2rem; flex-wrap: wrap;
  padding-bottom: 1.1rem; border-bottom: 1px solid var(--line); margin-bottom: 1.7rem;
}
.sec-head h3 {
  margin: 0; font-family: var(--display); font-weight: 600;
  font-size: clamp(1.3rem, 2.6vw, 2rem); letter-spacing: -0.03em;
}
.sec-note { font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.14em; color: var(--faint); }
.search {
  min-width: 240px; padding: 0.58rem 1rem; border-radius: 999px;
  border: 1px solid var(--line); background: var(--glass);
  color: var(--ink); font: inherit; font-size: 0.82rem;
}
.search::placeholder { color: var(--faint); }

.roster-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(142px, 1fr)); gap: 0.85rem;
}
.roster-grid.wide { grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); }
.being {
  text-align: left; border-radius: 14px; overflow: hidden;
  border: 1px solid var(--line); background: var(--glass);
  transition: transform 0.28s var(--ease), border-color 0.24s;
}
.being:hover { transform: translateY(-4px); border-color: var(--accent); }
.being.legend { border-color: color-mix(in srgb, var(--accent) 48%, transparent); }
.being-media {
  position: relative; aspect-ratio: var(--ar, 3/4); overflow: hidden;
  background: radial-gradient(70% 70% at 50% 34%, rgba(var(--neb), 0.26), rgba(8, 12, 22, 0.92));
  display: flex; align-items: center; justify-content: center;
}
.being-media img {
  position: relative; z-index: 1; width: 100%; height: 100%; object-fit: cover; display: block;
  transition: transform 0.45s var(--ease), opacity 0.25s;
}
.being:hover .being-media img { transform: scale(1.06); }
.being-media img.broken { opacity: 0; }
.being-mono {
  position: absolute; font-family: var(--display); font-weight: 600; font-size: 1.55rem;
  letter-spacing: -0.04em; color: color-mix(in srgb, var(--accent) 72%, #fff); opacity: 0.42;
}
.being-3d {
  position: absolute; top: 8px; right: 8px; z-index: 2;
  padding: 0.16rem 0.46rem; border-radius: 999px;
  background: rgba(4, 7, 15, 0.82); border: 1px solid var(--accent);
  font-family: var(--mono); font-size: 0.52rem; letter-spacing: 0.14em; color: var(--accent);
}
.being-cap { padding: 0.56rem 0.7rem 0.68rem; }
.being-cap b { display: block; font-size: 0.82rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.being-cap span { display: block; font-size: 0.69rem; color: var(--faint); margin-top: 0.1rem; }

.arenas-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem;
}
.arena {
  position: relative; border-radius: 16px; overflow: hidden;
  border: 1px solid var(--line); background: var(--glass);
  transition: transform 0.3s var(--ease), border-color 0.25s;
}
.arena:hover { transform: translateY(-4px); border-color: var(--accent); }
.arena-pic { position: relative; aspect-ratio: 16/10; overflow: hidden; background: rgba(10, 14, 24, 0.9); }
.arena-pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: opacity 0.35s, transform 0.5s var(--ease); }
.arena-pic img.bp { opacity: 0; object-fit: contain; padding: 10px; background: rgba(8, 12, 22, 0.94); }
.arena:hover .arena-pic img.photo { transform: scale(1.05); }
.arena.has-bp:hover .arena-pic img.bp { opacity: 1; }
.arena.has-bp:hover .arena-pic img.photo { opacity: 0.14; }
.arena-cap { padding: 0.78rem 0.95rem 0.92rem; display: flex; align-items: baseline; justify-content: space-between; gap: 0.6rem; }
.arena-cap b { font-family: var(--display); font-size: 0.84rem; font-weight: 500; }
.arena-cap span { font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }

.t-list { display: grid; gap: 0.65rem; }
.t-row {
  width: 100%; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  padding: 1rem 1.2rem; border-radius: 14px; border: 1px solid var(--line); background: var(--glass);
  transition: border-color 0.24s, transform 0.24s var(--ease);
}
.t-row:hover { border-color: var(--accent); transform: translateX(4px); }
.t-row b { font-family: var(--display); font-size: 0.9rem; font-weight: 500; }
.t-row span { font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }
.t-empty { padding: 1.4rem; border: 1px dashed var(--line); border-radius: 14px; color: var(--muted); font-size: 0.88rem; }

.deck-foot {
  margin-top: 4.5rem; padding-top: 1.4rem; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.14em; color: var(--faint);
}

/* ── Перетаскивание .glb ─────────────────────────────────────────────────────────── */
.drop-veil {
  position: fixed; inset: 0; z-index: 95; display: none; align-items: center; justify-content: center;
  background: rgba(3, 6, 15, 0.82); backdrop-filter: blur(22px);
}
.drop-veil.on { display: flex; }
.drop-box {
  padding: 2.6rem 3.4rem; border-radius: 22px; text-align: center;
  border: 1px dashed var(--accent);
}
.drop-box b { display: block; font-family: var(--display); font-size: 1.15rem; margin-bottom: 0.45rem; }
.drop-box span { font-family: var(--mono); font-size: 0.68rem; letter-spacing: 0.14em; color: var(--muted); }

/* ── Модалка быстрого осмотра героя ──────────────────────────────────────────────── */
.modal-bg {
  position: fixed; inset: 0; z-index: 80; display: none; align-items: center; justify-content: center;
  padding: 20px; background: rgba(2, 4, 10, 0.76); backdrop-filter: blur(20px);
}
.modal-bg.open { display: flex; }
.modal-card {
  width: min(820px, 100%); border-radius: 22px; overflow: hidden;
  display: grid; grid-template-columns: 1fr 1fr;
  background: var(--glass-hi); border: 1px solid var(--line-hi);
}
.modal-vis {
  position: relative; min-height: 360px; display: flex; align-items: center; justify-content: center;
  background: radial-gradient(65% 65% at 50% 44%, rgba(var(--neb), 0.3), rgba(5, 8, 16, 0.96));
}
.modal-vis canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.modal-vis img {
  position: relative; z-index: 2; max-width: 72%; max-height: 82%; object-fit: contain;
  border-radius: 12px; box-shadow: 0 24px 50px rgba(0, 0, 0, 0.7);
}
.modal-vis img.broken { display: none; }
.modal-mono { position: absolute; z-index: 1; font-family: var(--display); font-size: 3.4rem; opacity: 0.25; }
.modal-info { padding: 1.9rem; display: flex; flex-direction: column; justify-content: space-between; gap: 1.2rem; }
.modal-info h4 { margin: 0.35rem 0 0.25rem; font-family: var(--display); font-size: 1.5rem; letter-spacing: -0.03em; }
.modal-sub { font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent); }
.modal-desc { font-size: 0.86rem; color: var(--muted); margin: 0.8rem 0 0; }
.modal-acts { display: flex; gap: 0.55rem; flex-wrap: wrap; }

/* ── Выезжающая панель турниров и рейтингов ──────────────────────────────────────── */
.drawer-bg {
  position: fixed; inset: 0; z-index: 82; display: none; justify-content: flex-end;
  background: rgba(2, 4, 10, 0.66); backdrop-filter: blur(14px);
}
.drawer-bg.open { display: flex; }
.drawer {
  width: min(760px, 100vw); height: 100%; display: flex; flex-direction: column;
  background: #080c17; color: #f6f3eb; border-left: 1px solid rgba(255, 255, 255, 0.14);
}
.drawer-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 0.8rem;
  padding: 15px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
.dtitle { font-family: var(--display); font-size: 0.82rem; font-weight: 500; }
.dacts { display: inline-flex; gap: 0.5rem; }
.drawer-body { flex: 1; overflow: auto; }
.drawer-body iframe { width: 100%; height: 100%; border: 0; display: block; background: #060912; }

.toast {
  position: fixed; bottom: 24px; left: 50%; transform: translate(-50%, 16px); z-index: 96;
  padding: 0.56rem 1.15rem; border-radius: 999px;
  background: rgba(10, 15, 28, 0.92); border: 1px solid var(--accent); color: #f6f3eb;
  font-family: var(--mono); font-size: 0.66rem; letter-spacing: 0.12em;
  opacity: 0; pointer-events: none; transition: opacity 0.28s, transform 0.35s var(--ease);
}
.toast.on { opacity: 1; transform: translate(-50%, 0); }

@media (max-width: 1020px) {
  .topbar { grid-template-columns: auto 1fr; padding: 14px 16px 22px; gap: 0.65rem; }
  .nav-pill { display: none; }
  .mobile-menu-dd { display: inline-flex; }
  .sys-hud { flex-direction: column; align-items: flex-start; gap: 1rem; }
  .sys-rail { align-items: flex-start; }
  .hall-mid { grid-template-columns: 1fr; gap: 1rem; align-content: space-between; }
  .hall-col.right { text-align: left; padding-right: 0; border-right: 0; padding-left: 1.05rem; border-left: 1px solid var(--line); }
  .hall-tags { justify-content: flex-start; }
  .wh-worlds-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .modal-card { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .tourn-menu-dd { display: none; }
  .u-dd-mobile-tourn { display: flex; }
  .nav-right { gap: 0.4rem; }
  .brand { font-size: 0.66rem; letter-spacing: 0.14em; gap: 0.5rem; }
  .pill-ghost { padding: 0.42rem 0.68rem; }
  .pill-cta { padding: 0.44rem 0.84rem; font-size: 0.72rem; }
}
`;

export const UNIVERSE_CLIENT_CODE = String.raw`(function () {
  var bootEl = document.getElementById('universeBoot');
  if (!bootEl) return;
  var boot = JSON.parse(bootEl.textContent || '{}');
  var worlds = boot.worlds || [];
  var byGame = {};
  worlds.forEach(function (w) { byGame[w.game] = w; });
  var order = ['founder'].concat(worlds.map(function (w) { return w.game; }));

  var engine = null;
  var currentView = boot.initialGame || null; // null = system, 'founder' = star, game = world
  var focusId = currentView || 'founder';
  var activeLegendIdx = 0;
  var wheelLock = 0;
  var heroStage = null;
  var modalGame = null;
  var modalList = [];
  var modalIdx = 0;

  var curtain = document.getElementById('bootCurtain');
  var bootFill = document.getElementById('bootFill');
  var bootPct = document.getElementById('bootPct');
  var hudLabels = document.getElementById('hudLabels');
  var sysHud = document.getElementById('sysHud');
  var detailLayer = document.getElementById('detailLayer');
  var fallbackCanvas = document.getElementById('fallbackCanvas');
  var moodBtn = document.getElementById('moodBtn');
  var dropVeil = document.getElementById('dropVeil');
  var toastEl = document.getElementById('toast');
  var toastTimer = 0;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function mono(name) {
    var parts = String(name || '?').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(name || '?').slice(0, 2).toUpperCase();
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 3200);
  }

  function hideCurtain() {
    if (curtain) curtain.classList.add('done');
  }

  function setAccent(accent, neb) {
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--neb', neb);
    document.body.style.setProperty('--accent', accent);
    document.body.style.setProperty('--neb', neb);
  }

  function renderFallback(id) {
    if (!document.body.classList.contains('no-webgl') || !fallbackCanvas || !window.keyStudioCutout) return;
    var url = id === 'founder'
      ? (boot.founder.citadelRefUrl || boot.founder.refUrl)
      : (byGame[id] && byGame[id].refUrl);
    if (url) window.keyStudioCutout(url, fallbackCanvas, { interiorCut: id === 'founder', maxDim: 820 });
  }

  function infoFor(id) {
    if (id === 'founder') {
      return {
        eyebrow: '00 · Главная звезда · ' + boot.founderName,
        title: boot.serverTitle,
        desc: 'Личный монумент в центре звёздной системы. Вокруг на орбитах — игровые миры, турнирные сетки, живой драфт и коллекционный зал 3D-легенд.',
        cta: 'Открыть цитадель →',
        secondaryLabel: 'Запустить драфт',
        secondaryHref: boot.defaultDraftUrl,
        accent: '#f0c46c',
        neb: '214, 152, 54',
      };
    }
    var w = byGame[id] || worlds[0];
    return {
      eyebrow: w.index + ' · ' + w.sector + ' · ' + w.codename,
      title: w.label,
      desc: w.tagline || w.atmosphere,
      cta: 'Войти в мир →',
      secondaryLabel: w.liveDraftUrl ? 'Живой драфт ↗' : null,
      secondaryHref: w.liveDraftUrl,
      accent: w.accent,
      neb: w.nebula,
    };
  }

  // Проецируемые 3D-метки над звездой и планетами.
  var pinEls = {};
  if (hudLabels) {
    var items = [{ id: 'founder', index: '00', label: boot.serverTitle, accent: '#f0c46c' }].concat(
      worlds.map(function (w) { return { id: w.game, index: w.index, label: w.label, accent: w.accent }; }),
    );
    items.forEach(function (it) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'h-pin';
      btn.style.setProperty('--pc', it.accent);
      btn.innerHTML =
        '<span class="h-pin-tag"><span class="h-pin-ix">' + esc(it.index) + '</span>' +
        '<span class="h-pin-nm">' + esc(it.label) + '</span></span>' +
        '<span class="h-pin-stem"></span><span class="h-pin-dot"></span>';
      btn.addEventListener('click', function () {
        if (focusId === it.id && it.id !== 'founder') enterView(it.id, true);
        else if (focusId === 'founder' && it.id === 'founder') enterView('founder', true);
        else focusSystem(it.id);
      });
      hudLabels.appendChild(btn);
      pinEls[it.id] = btn;
    });
  }

  function updatePins(proj) {
    Object.keys(pinEls).forEach(function (id) {
      var el = pinEls[id];
      var p = proj[id];
      if (!p || !p.visible) {
        el.classList.remove('vis');
        return;
      }
      var scale = Math.max(0.76, Math.min(1.06, 17.5 / Math.max(p.depth, 10)));
      var op = Math.max(0.46, Math.min(0.95, 22 / Math.max(p.depth, 10)));
      el.style.setProperty('--po', op.toFixed(2));
      el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) translate(-50%,-100%) scale(' + scale.toFixed(3) + ')';
      el.classList.add('vis');
      el.classList.toggle('hot', focusId === id);
    });
  }

  function syncNav() {
    document.querySelectorAll('[data-nav]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.nav === 'system');
    });
    document.querySelectorAll('[data-rail]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.rail === focusId);
    });
  }

  function syncSystemHud() {
    var info = infoFor(focusId);
    setAccent(info.accent, info.neb);
    var eb = document.getElementById('sysEyebrow');
    var ti = document.getElementById('sysTitle');
    var ds = document.getElementById('sysDesc');
    var go = document.getElementById('sysEnter');
    var sec = document.getElementById('sysSecondary');
    if (eb) eb.textContent = info.eyebrow;
    if (ti) ti.textContent = info.title;
    if (ds) ds.textContent = info.desc;
    if (go) go.textContent = info.cta;
    if (sec) {
      if (info.secondaryHref && info.secondaryLabel) {
        sec.hidden = false;
        sec.href = info.secondaryHref;
        sec.textContent = info.secondaryLabel;
      } else {
        sec.hidden = true;
      }
    }
    if (sysHud) sysHud.classList.toggle('hidden', currentView !== null);
    syncNav();
    renderFallback(focusId);
  }

  function focusSystem(id) {
    focusId = id || 'founder';
    currentView = null;
    document.body.classList.add('mode-system');
    if (detailLayer) {
      detailLayer.classList.remove('open');
      detailLayer.innerHTML = '';
    }
    window.scrollTo(0, 0);
    syncSystemHud();
    if (engine) {
      engine.setScroll(0, 0);
      engine.setView('system', focusId, false);
    }
  }

  function buildStarMarkup() {
    var totalModels = (boot.founder.modelUrl ? 1 : 0) +
      worlds.filter(function (w) { return Boolean(w.modelUrl); }).length +
      worlds.filter(function (w) { return Boolean(w.arenaUrl); }).length +
      (boot.trophyUrl ? 1 : 0) +
      Object.keys(boot.heroModels || {}).length;
    var cards = worlds.map(function (w) {
      return '<button type="button" class="mini-world" data-jump="' + esc(w.game) + '" style="--wc:' + esc(w.accent) + '">' +
        '<span>' + esc(w.index) + ' · ' + esc(w.formatLabel) + '</span>' +
        '<b>' + esc(w.label) + '</b></button>';
    }).join('');
    return '<section class="world-hero">' +
      '<div class="wh-inner">' +
        '<button type="button" class="wh-back" id="backToSystem">← Вернуться к орбитам</button>' +
        '<p class="eyebrow">00 · Центр системы · ' + esc(boot.founderName) + '</p>' +
        '<h1 class="wh-title">' + esc(boot.serverTitle) + '</h1>' +
        '<p class="wh-lead">Скульптура основателя «Командор» парит в сердце системы на обсидиановом обелиске. Зажми мышь в любой точке экрана, чтобы осмотреть модель на 360°, или приблизь портретный ракурс.</p>' +
        '<div class="wh-meta">' +
          '<div class="wh-stat"><b>' + worlds.length + ' мира</b><span>Дисциплины</span></div>' +
          '<div class="wh-stat"><b>' + totalModels + ' GLB</b><span>3D-скульптуры PBR</span></div>' +
          '<div class="wh-stat"><b>' + esc(byGame.deadlock ? byGame.deadlock.inhabitantsCountText : '44 героя') + '</b><span>Пул Deadlock</span></div>' +
        '</div>' +
        '<div class="actions">' +
          '<button type="button" class="btn-hero" id="closeupBtn">Крупный план</button>' +
          '<button type="button" class="btn-line" id="resetCamBtn">Сбросить ракурс</button>' +
          (boot.defaultDraftUrl ? '<a class="btn-line" href="' + esc(boot.defaultDraftUrl) + '">Открыть драфт ↗</a>' : '') +
        '</div>' +
        '<div class="wh-worlds-row">' + cards + '</div>' +
      '</div>' +
    '</section>';
  }

  function has3dLegends(w) {
    if (!w.legends || !w.legends.length) return false;
    var hm = boot.heroModels || {};
    var hr = boot.heroRefs || {};
    return w.legends.some(function (l) {
      var k = l.id.toLowerCase();
      return Boolean(hm[k] || hr[k]);
    });
  }

  function buildWorldMarkup(w) {
    var showHall = has3dLegends(w);
    var showArenaHall = !showHall && Boolean(w.arenaUrl);
    var heroModels = boot.heroModels || {};
    var legendMap = {};
    (w.legends || []).forEach(function (l, i) { legendMap[l.id.toLowerCase()] = i; });
    var ts = (boot.tournaments || []).filter(function (t) { return t.game === w.game; });

    var hallHtml = '';
    if (showHall) {
      var first = w.legends[0];
      var tabs = w.legends.map(function (l, i) {
        return '<button type="button" class="hall-tab' + (i === 0 ? ' active' : '') + '" data-lidx="' + i + '">' +
          '<span>0' + (i + 1) + '</span>' + esc(l.label) + '</button>';
      }).join('');
      hallHtml =
        '<section class="hall-stage" id="legendsHall" style="--ha:' + esc(first.accent || w.accent) + '">' +
          '<div class="hall-ghost" id="hallGhost">' + esc(first.label) + '</div>' +
          '<div class="hall-top">' +
            '<div><p class="eyebrow">01 · Внутри мира · Зал легенд 360°</p><h2>Зал легенд</h2></div>' +
            '<div class="hall-ctrls">' +
              '<button type="button" class="pill-ghost" id="hallCloseupBtn">Крупный план</button>' +
              '<button type="button" class="pill-ghost" id="hallResetBtn">Сброс</button>' +
            '</div>' +
          '</div>' +
          '<div class="hall-mid">' +
            '<div class="hall-col left">' +
              '<p class="hall-role" id="hallRole"></p>' +
              '<h3 class="hall-name" id="hallName"></h3>' +
              '<p class="hall-quote" id="hallQuote"></p>' +
              '<p class="hall-card-k" id="hallLK"></p>' +
              '<p class="hall-card-t" id="hallLT"></p>' +
              '<p class="hall-card-b" id="hallLB"></p>' +
            '</div>' +
            '<div class="hall-loading" id="hallLoading">Загрузка 3D-скульптуры…</div>' +
            '<div class="hall-col right">' +
              '<p class="hall-card-k" id="hallRK"></p>' +
              '<p class="hall-card-t" id="hallRT"></p>' +
              '<p class="hall-card-b" id="hallRB"></p>' +
              '<div class="hall-tags" id="hallTags"></div>' +
              (w.liveDraftUrl ? '<a class="btn-line" href="' + esc(w.liveDraftUrl) + '">Выбрать в драфте →</a>' : '') +
            '</div>' +
          '</div>' +
          '<div class="hall-foot">' +
            '<button type="button" class="hall-arrow" id="hallPrev" aria-label="Предыдущий">←</button>' +
            '<div class="hall-strip">' + tabs + '</div>' +
            '<button type="button" class="hall-arrow" id="hallNext" aria-label="Следующий">→</button>' +
          '</div>' +
        '</section>';
    } else if (showArenaHall) {
      hallHtml =
        '<section class="hall-stage arena-only" id="legendsHall" style="--ha:' + esc(w.accent) + '">' +
          '<div class="hall-ghost">' + esc(w.label) + '</div>' +
          '<div class="hall-top">' +
            '<div><p class="eyebrow">01 · Внутри мира · 3D-арена 360°</p><h2>Арена ' + esc(w.label) + '</h2></div>' +
            '<div class="hall-ctrls">' +
              '<button type="button" class="pill-ghost" id="hallCloseupBtn">Крупный план</button>' +
              '<button type="button" class="pill-ghost" id="hallResetBtn">Сброс</button>' +
            '</div>' +
          '</div>' +
          '<div class="hall-mid"><span></span><div class="hall-loading" id="hallLoading">Загрузка 3D-арены…</div><span></span></div>' +
          '<div class="hall-arena-foot">' +
            '<span class="hall-arena-hint">Тяни сцену на 360° — осмотр локации</span>' +
            (w.liveDraftUrl ? '<a class="btn-line" href="' + esc(w.liveDraftUrl) + '">Открыть 3D-драфт →</a>' : '') +
          '</div>' +
        '</section>';
    }

    var wideGrid = w.inhabitantAspect === '16/9' || w.inhabitantAspect === '2/1';
    var rosterCards = (w.inhabitants || []).map(function (item, idx) {
      var k = item.id.toLowerCase();
      var isLeg = legendMap[k] !== undefined && Boolean(heroModels[k]);
      return '<button type="button" class="being' + (isLeg ? ' legend' : '') + '" data-idx="' + idx + '" data-id="' + esc(k) + '" data-name="' + esc(item.label.toLowerCase()) + '">' +
        '<div class="being-media" style="--ar:' + esc(w.inhabitantAspect) + '">' +
          '<span class="being-mono">' + esc(mono(item.label)) + '</span>' +
          (item.imageUrl ? '<img src="' + esc(item.imageUrl) + '" alt="' + esc(item.label) + '" loading="lazy" onerror="this.classList.add(\'broken\')">' : '') +
          (isLeg ? '<span class="being-3d">3D</span>' : '') +
        '</div>' +
        '<div class="being-cap"><b>' + esc(item.label) + '</b>' +
          (item.subtitle ? '<span>' + esc(item.subtitle) + '</span>' : '') +
        '</div>' +
      '</button>';
    }).join('');

    var arenaCards = (w.arenas || []).map(function (a) {
      var hasBp = Boolean(a.altImageUrl);
      return '<article class="arena' + (hasBp ? ' has-bp' : '') + '">' +
        '<div class="arena-pic">' +
          (a.imageUrl ? '<img class="photo" src="' + esc(a.imageUrl) + '" alt="' + esc(a.name) + '" loading="lazy">' : '') +
          (hasBp ? '<img class="bp" src="' + esc(a.altImageUrl) + '" alt="Схема ' + esc(a.name) + '" loading="lazy">' : '') +
        '</div>' +
        '<div class="arena-cap"><b>' + esc(a.name) + '</b><span>' + esc(a.tag || w.label) + '</span></div>' +
      '</article>';
    }).join('');

    var stateLabels = { registration: 'Регистрация', running: 'Идёт', finished: 'Завершён', cancelled: 'Отменён', draft: 'Черновик' };
    var tHtml = ts.length
      ? ts.map(function (t) {
          var st = stateLabels[t.state] || t.state;
          var mode = t.entryMode === 'solo' ? 'Соло 1×1' : 'Команды ' + t.teamSize + '×' + t.teamSize;
          return '<button type="button" class="t-row" data-drawer="/t/' + t.id + '" data-title="' + esc(t.name) + '">' +
            '<b>' + esc(t.name) + '</b>' +
            '<span>' + esc(st) + ' · ' + esc(mode) + ' · участников: ' + t.entrantCount + ' →</span>' +
          '</button>';
        }).join('')
      : '<div class="t-empty">Активных турниров по ' + esc(w.label) + ' сейчас нет. Создай сетку командой бота в Discord.</div>';

    var hasStage = showHall || showArenaHall;
    var secNumRoster = hasStage ? '02' : '01';
    var secNumArena = hasStage ? '03' : '02';
    var secNumTourn = hasStage ? '04' : '03';

    return '<section class="world-hero">' +
      '<div class="wh-inner">' +
        '<button type="button" class="wh-back" id="backToSystem">← Вернуться к орбитам</button>' +
        '<p class="eyebrow">' + esc(w.index) + ' · ' + esc(w.sector) + ' · ' + esc(w.codename) + '</p>' +
        '<h1 class="wh-title">' + esc(w.label) + '</h1>' +
        '<p class="wh-lead">' + esc(w.atmosphere) + '</p>' +
        '<div class="wh-meta">' +
          '<div class="wh-stat"><b>' + esc(w.inhabitantsCountText) + '</b><span>' + esc(w.inhabitantsLabel) + '</span></div>' +
          '<div class="wh-stat"><b>' + esc(w.formatLabel) + '</b><span>Формат</span></div>' +
          '<div class="wh-stat"><b>' + esc(w.draftSummary) + '</b><span>Драфт</span></div>' +
        '</div>' +
        '<div class="actions">' +
          (showHall
            ? '<a class="btn-hero" href="#legendsHall">Зал легенд ↓</a>'
            : (showArenaHall
              ? '<a class="btn-hero" href="#legendsHall">Заглянуть внутрь ↓</a>'
              : '<a class="btn-hero" href="#rosterSec">' + esc(w.inhabitantsLabel) + ' ↓</a>')) +
          (w.liveDraftUrl ? '<a class="btn-line" href="' + esc(w.liveDraftUrl) + '">Открыть драфт ↗</a>' : '') +
          (w.game === 'deadlock' ? '<a class="btn-line" href="/deadlock/player">Статистика игрока ↗</a>' : '') +
          (w.game === 'genshin' ? '<a class="btn-line" href="/genshin/player">Витрина UID ↗</a>' : '') +
          '<button type="button" class="btn-line" data-drawer="/leaderboard/' + esc(w.game) + '" data-title="Рейтинг · ' + esc(w.label) + '">Рейтинг</button>' +
        '</div>' +
      '</div>' +
    '</section>' +
    hallHtml +
    '<div class="below-deck" id="belowDeck"><div class="deck-in">' +
      '<section class="sec" id="rosterSec">' +
        '<div class="sec-head">' +
          '<div><p class="eyebrow">' + secNumRoster + ' · База дисциплины</p><h3>' + esc(w.inhabitantsLabel) + '</h3>' +
            '<span class="sec-note" id="rosterCount">' + esc(w.inhabitantsCountText) + (w.sourceNote ? ' · ' + esc(w.sourceNote) : '') + '</span></div>' +
          '<input class="search" id="rosterSearch" type="search" placeholder="Поиск по имени…">' +
        '</div>' +
        '<div class="roster-grid' + (wideGrid ? ' wide' : '') + '" id="rosterGrid">' + rosterCards + '</div>' +
      '</section>' +
      (w.arenas && w.arenas.length
        ? '<section class="sec" id="arenasSec">' +
            '<div class="sec-head"><div><p class="eyebrow">' + secNumArena + ' · Локации</p><h3>' + esc(w.arenasTitle) + '</h3></div></div>' +
            '<div class="arenas-grid">' + arenaCards + '</div>' +
          '</section>'
        : '') +
      '<section class="sec" id="tournSec">' +
        '<div class="sec-head"><div><p class="eyebrow">' + secNumTourn + ' · Соревнования</p><h3>Турниры ' + esc(w.label) + '</h3></div>' +
          '<button type="button" class="pill-ghost" data-drawer="/season" data-title="Сезон">Сезон →</button></div>' +
        '<div class="t-list">' + tHtml + '</div>' +
      '</section>' +
      '<footer class="deck-foot"><span>' + esc(boot.serverTitle) + ' · ' + esc(w.codename) + '</span><span>' + esc(boot.credit) + '</span></footer>' +
    '</div></div>';
  }

  function showLegend(w, idx) {
    if (!w || !w.legends || !w.legends.length) return;
    activeLegendIdx = (idx + w.legends.length) % w.legends.length;
    var item = w.legends[activeLegendIdx];
    var accent = item.accent || w.accent;
    var hall = document.getElementById('legendsHall');
    if (hall) hall.style.setProperty('--ha', accent);
    var setText = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = val || ''; };
    setText('hallGhost', item.label);
    setText('hallRole', item.role);
    setText('hallName', item.label);
    setText('hallQuote', item.quote ? '«' + item.quote + '»' : '');
    setText('hallLK', item.leftCard && item.leftCard.label);
    setText('hallLT', item.leftCard && item.leftCard.title);
    setText('hallLB', item.leftCard && item.leftCard.text);
    setText('hallRK', item.rightCard && item.rightCard.label);
    setText('hallRT', item.rightCard && item.rightCard.title);
    setText('hallRB', item.rightCard && item.rightCard.text);
    var tagsEl = document.getElementById('hallTags');
    if (tagsEl) {
      tagsEl.innerHTML = (item.tags || []).map(function (t) { return '<span class="hall-tag">' + esc(t) + '</span>'; }).join('');
    }
    document.querySelectorAll('.hall-tab').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.lidx) === activeLegendIdx);
    });
    var slug = item.id.toLowerCase();
    var glbUrl = (boot.heroModels || {})[slug] || null;
    if (engine) engine.showHeroModel(slug, glbUrl, accent);
    else if (fallbackCanvas && window.keyStudioCutout) {
      var refUrl = (boot.heroRefs || {})[slug];
      if (refUrl) window.keyStudioCutout(refUrl, fallbackCanvas, { interiorCut: true, maxDim: 820 });
    }
  }

  function syncScrollToEngine() {
    if (!engine) return;
    if (!currentView || currentView === 'founder') {
      engine.setScroll(0, 0);
      return;
    }
    var hall = document.getElementById('legendsHall');
    var deck = document.getElementById('belowDeck');
    var vh = Math.max(1, window.innerHeight);
    var hallMix = 0;
    var scrollBelow = 0;
    if (hall) {
      var hr = hall.getBoundingClientRect();
      hallMix = Math.max(0, Math.min(1, (vh - hr.top) / (vh * 0.88)));
    }
    if (deck) {
      var dr = deck.getBoundingClientRect();
      scrollBelow = Math.max(0, Math.min(1, (vh - dr.top) / (vh * 0.9)));
    }
    engine.setScroll(hallMix, scrollBelow);
  }
  window.addEventListener('scroll', syncScrollToEngine, { passive: true });

  function enterView(id, pushUrl) {
    currentView = id;
    focusId = id;
    var isStar = id === 'founder';
    var w = isStar ? null : (byGame[id] || worlds[0]);
    var info = infoFor(isStar ? 'founder' : w.game);
    setAccent(info.accent, info.neb);
    document.body.classList.remove('mode-system');
    if (sysHud) sysHud.classList.add('hidden');
    window.scrollTo(0, 0);

    if (detailLayer) {
      detailLayer.innerHTML = isStar ? buildStarMarkup() : buildWorldMarkup(w);
      requestAnimationFrame(function () { detailLayer.classList.add('open'); });
    }

    var back = document.getElementById('backToSystem');
    if (back) back.addEventListener('click', function () { goSystem(true); });

    if (isStar) {
      var cb = document.getElementById('closeupBtn');
      if (cb) cb.addEventListener('click', function () {
        if (!engine) return;
        cb.textContent = engine.toggleCloseup() ? 'Общий план' : 'Крупный план';
      });
      var rb = document.getElementById('resetCamBtn');
      if (rb) rb.addEventListener('click', function () {
        if (engine) engine.resetOrbit();
        if (cb) cb.textContent = 'Крупный план';
      });
      detailLayer.querySelectorAll('[data-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () { enterView(btn.dataset.jump, true); });
      });
    } else {
      if (has3dLegends(w)) {
        showLegend(w, 0);
        var prev = document.getElementById('hallPrev');
        var next = document.getElementById('hallNext');
        if (prev) prev.addEventListener('click', function () { showLegend(w, activeLegendIdx - 1); });
        if (next) next.addEventListener('click', function () { showLegend(w, activeLegendIdx + 1); });
        detailLayer.querySelectorAll('.hall-tab').forEach(function (b) {
          b.addEventListener('click', function () { showLegend(w, Number(b.dataset.lidx)); });
        });
      }
      var hcb = document.getElementById('hallCloseupBtn');
      if (hcb) hcb.addEventListener('click', function () {
        if (!engine) return;
        hcb.textContent = engine.toggleCloseup() ? 'Общий план' : 'Крупный план';
      });
      var hrb = document.getElementById('hallResetBtn');
      if (hrb) hrb.addEventListener('click', function () {
        if (engine) engine.resetOrbit();
        if (hcb) hcb.textContent = 'Крупный план';
      });
      var legendIdxById = {};
      (w.legends || []).forEach(function (l, i) { legendIdxById[l.id.toLowerCase()] = i; });
      var search = document.getElementById('rosterSearch');
      var countEl = document.getElementById('rosterCount');
      var cards = Array.prototype.slice.call(detailLayer.querySelectorAll('#rosterGrid .being'));
      if (search) {
        search.addEventListener('input', function () {
          var q = search.value.trim().toLowerCase();
          var shown = 0;
          cards.forEach(function (c) {
            var hide = Boolean(q && (c.dataset.name || '').indexOf(q) < 0);
            c.hidden = hide;
            if (!hide) shown += 1;
          });
          if (countEl) countEl.textContent = q ? (shown + ' / ' + w.inhabitants.length) : w.inhabitantsCountText;
        });
      }
      cards.forEach(function (c) {
        c.addEventListener('click', function () {
          var bid = c.dataset.id;
          if (legendIdxById[bid] !== undefined && (boot.heroModels || {})[bid]) {
            showLegend(w, legendIdxById[bid]);
            var hall = document.getElementById('legendsHall');
            if (hall) hall.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else {
            openHeroModal(w, Number(c.dataset.idx));
          }
        });
      });
    }

    if (pushUrl) {
      var path = isStar ? '/star' : '/world/' + w.game;
      history.pushState({ view: id }, '', path);
    }
    syncNav();
    renderFallback(id);
    if (engine) {
      if (engine.setWorldArena) engine.setWorldArena(isStar ? null : (w.arenaUrl || null));
      if (!isStar && !has3dLegends(w)) engine.showHeroModel(null, null, w.accent);
      engine.setView(isStar ? 'star' : 'world', id, true);
      syncScrollToEngine();
    }
  }

  function goSystem(pushUrl) {
    focusSystem('founder');
    if (pushUrl) history.pushState({ view: null }, '', '/worlds');
  }

  // Модалка быстрого осмотра героев без персональной GLB-статуи.
  var modal = document.getElementById('heroModal');
  function openHeroModal(w, idx) {
    modalGame = w;
    modalList = w.inhabitants || [];
    modalIdx = (idx + modalList.length) % modalList.length;
    var item = modalList[modalIdx];
    if (!modal || !item) return;
    document.getElementById('hmTitle').textContent = item.label;
    document.getElementById('hmSub').textContent = item.subtitle || w.inhabitantsLabel;
    document.getElementById('hmDesc').textContent = w.label + ' · ' + w.codename + ' — доступен в турнирном пуле дисциплины.';
    document.getElementById('hmMono').textContent = mono(item.label);
    var img = document.getElementById('hmImg');
    img.classList.remove('broken');
    if (item.imageUrl) { img.src = item.imageUrl; img.alt = item.label; }
    else { img.classList.add('broken'); }
    modal.classList.add('open');
    var stageCanvas = document.getElementById('hmCanvas');
    if (heroStage && heroStage.destroy) heroStage.destroy();
    if (stageCanvas && window.createHeroStage) {
      heroStage = window.createHeroStage(stageCanvas, { name: item.label, accent: w.accent, game: w.game });
    }
  }
  function closeHeroModal() {
    if (modal) modal.classList.remove('open');
    if (heroStage && heroStage.destroy) { heroStage.destroy(); heroStage = null; }
  }
  var hmClose = document.getElementById('hmClose');
  var hmPrev = document.getElementById('hmPrev');
  var hmNext = document.getElementById('hmNext');
  if (hmClose) hmClose.addEventListener('click', closeHeroModal);
  if (hmPrev) hmPrev.addEventListener('click', function () { if (modalGame) openHeroModal(modalGame, modalIdx - 1); });
  if (hmNext) hmNext.addEventListener('click', function () { if (modalGame) openHeroModal(modalGame, modalIdx + 1); });
  if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeHeroModal(); });

  // Выезжающая панель турниров / рейтингов / правил.
  var drawerBg = document.getElementById('drawerBg');
  var drawerTitle = document.getElementById('drawerTitle');
  var drawerFull = document.getElementById('drawerFull');
  var drawerBody = document.getElementById('drawerBody');
  function openDrawer(url, title) {
    if (!drawerBg || !drawerBody) return;
    drawerTitle.textContent = title || 'Обзор';
    drawerFull.href = url;
    drawerBody.innerHTML = '<iframe src="' + esc(url) + '" title="' + esc(title || 'Обзор') + '"></iframe>';
    drawerBg.classList.add('open');
  }
  function closeDrawer() {
    if (!drawerBg || !drawerBody) return;
    drawerBg.classList.remove('open');
    drawerBody.innerHTML = '';
  }
  function closeDropdowns(except) {
    document.querySelectorAll('details.u-dd[open]').forEach(function (d) {
      if (d !== except) d.open = false;
    });
  }
  document.querySelectorAll('details.u-dd').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) closeDropdowns(d);
    });
  });
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-drawer]') : null;
    if (btn) {
      e.preventDefault();
      closeDropdowns(null);
      openDrawer(btn.getAttribute('data-drawer'), btn.getAttribute('data-title'));
      return;
    }
    var inside = e.target && e.target.closest ? e.target.closest('details.u-dd') : null;
    if (!inside) closeDropdowns(null);
  });
  var dc = document.getElementById('drawerClose');
  if (dc) dc.addEventListener('click', closeDrawer);
  if (drawerBg) drawerBg.addEventListener('click', function (e) { if (e.target === drawerBg) closeDrawer(); });

  // Глобальная навигация, клавиатура и колёсико в режиме обзора.
  document.querySelectorAll('[data-nav]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.dataset.nav;
      closeDropdowns(null);
      if (key === 'system') goSystem(true);
      else enterView(key, true);
    });
  });
  document.querySelectorAll('[data-rail]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.dataset.rail;
      if (focusId === key && currentView === null) enterView(key, true);
      else focusSystem(key);
    });
  });
  var sysEnter = document.getElementById('sysEnter');
  if (sysEnter) sysEnter.addEventListener('click', function () { enterView(focusId, true); });
  var brandBtn = document.getElementById('brandBtn');
  if (brandBtn) brandBtn.addEventListener('click', function (e) { e.preventDefault(); goSystem(true); });

  if (moodBtn) {
    moodBtn.addEventListener('click', function () {
      var on = document.body.classList.toggle('studio');
      moodBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      moodBtn.setAttribute('title', on ? 'Смена освещения сцены: тёмный космос' : 'Смена освещения сцены: светлая студия');
      if (engine) engine.setStudio(on);
    });
  }

  window.addEventListener('wheel', function (e) {
    if (currentView !== null || (drawerBg && drawerBg.classList.contains('open'))) return;
    var now = Date.now();
    if (now - wheelLock < 420 || Math.abs(e.deltaY) < 18) return;
    wheelLock = now;
    var idx = order.indexOf(focusId);
    var next = (idx + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length;
    focusSystem(order[next]);
  }, { passive: true });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.querySelector('details.u-dd[open]')) { closeDropdowns(null); return; }
      if (modal && modal.classList.contains('open')) return closeHeroModal();
      if (drawerBg && drawerBg.classList.contains('open')) return closeDrawer();
      if (currentView !== null) return goSystem(true);
      if (focusId !== 'founder') return focusSystem('founder');
    }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (currentView === null) {
      if (e.key === 'ArrowRight') {
        focusSystem(order[(order.indexOf(focusId) + 1) % order.length]);
      } else if (e.key === 'ArrowLeft') {
        focusSystem(order[(order.indexOf(focusId) - 1 + order.length) % order.length]);
      } else if (e.key === 'Enter') {
        enterView(focusId, true);
      }
    } else if (currentView !== 'founder' && byGame[currentView] && has3dLegends(byGame[currentView])) {
      if (e.key === 'ArrowRight') showLegend(byGame[currentView], activeLegendIdx + 1);
      else if (e.key === 'ArrowLeft') showLegend(byGame[currentView], activeLegendIdx - 1);
    }
  });

  window.addEventListener('popstate', function () {
    var p = location.pathname;
    if (p === '/star') enterView('founder', false);
    else if (p.indexOf('/world/') === 0) {
      var g = p.slice('/world/'.length).replace(/\/.*/, '');
      if (byGame[g]) enterView(g, false);
      else focusSystem('founder');
    } else focusSystem('founder');
  });

  // Drag-and-drop примерка любого локального .glb прямо в живую 3D-сцену.
  var dragDepth = 0;
  window.addEventListener('dragenter', function (e) {
    if (!e.dataTransfer || e.dataTransfer.types.indexOf('Files') < 0) return;
    dragDepth += 1;
    if (dropVeil) dropVeil.classList.add('on');
  });
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('dragleave', function () {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0 && dropVeil) dropVeil.classList.remove('on');
  });
  window.addEventListener('drop', function (e) {
    e.preventDefault();
    dragDepth = 0;
    if (dropVeil) dropVeil.classList.remove('on');
    var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file || !/\.glb$/i.test(file.name)) return showToast('Перетащи файл в формате .glb');
    if (!engine) return showToast('WebGL недоступен — открой сайт в Chrome или Edge');
    var url = URL.createObjectURL(file);
    engine.loadDroppedGlb(url).then(function (slotName) {
      showToast('Примерено ' + file.name + ' → ' + slotName);
    }).catch(function () {
      showToast('Не удалось прочитать ' + file.name);
    });
  });

  // Инициализация стартового UI и запуск 3D-движка.
  if (currentView) enterView(currentView, false);
  else syncSystemHud();

  var safetyTimer = setTimeout(hideCurtain, 6500);

  function bootEngine() {
    if (engine || !window.createCosmosEngine) return;
    var glCanvas = document.getElementById('universeGL');
    window.createCosmosEngine(glCanvas, boot, {
      onProgress: function (pct) {
        if (bootFill) bootFill.style.width = pct + '%';
        if (bootPct) bootPct.textContent = (pct < 10 ? '0' : '') + pct + '%';
      },
      onProject: updatePins,
      onSelect: function (id) {
        if (focusId === id) enterView(id, true);
        else focusSystem(id);
      },
      onHeroLoading: function (loading) {
        var el = document.getElementById('hallLoading');
        if (el) el.classList.toggle('on', Boolean(loading));
      },
    }).then(function (inst) {
      clearTimeout(safetyTimer);
      if (!inst) {
        document.body.classList.add('no-webgl');
        renderFallback(focusId);
        hideCurtain();
        return;
      }
      engine = inst;
      window.__cosmosEngine = inst;
      if (currentView) {
        engine.setView(currentView === 'founder' ? 'star' : 'world', currentView, true);
        if (currentView !== 'founder' && byGame[currentView]) {
          var cw = byGame[currentView];
          if (engine.setWorldArena) engine.setWorldArena(cw.arenaUrl || null);
          if (has3dLegends(cw)) showLegend(cw, activeLegendIdx);
          else engine.showHeroModel(null, null, cw.accent);
        }
        syncScrollToEngine();
        if (location.hash === '#legendsHall') {
          var h = document.getElementById('legendsHall');
          if (h) setTimeout(function () { h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 140);
        }
      }
      setTimeout(hideCurtain, 160);
    }).catch(function () {
      clearTimeout(safetyTimer);
      document.body.classList.add('no-webgl');
      renderFallback(focusId);
      hideCurtain();
    });
  }

  window.addEventListener('cosmos-engine-ready', bootEngine);
  if (window.createCosmosEngine) bootEngine();
})();`;

export function renderUniversePage(input: UniverseBootData): string {
  const models = input.models;
  const hasLocalThree = Boolean(models?.hasLocalThree);
  const serverTitle = input.serverTitle?.trim() || 'Цитадель';
  const founderName = input.founderName?.trim() || 'Владелец сервера';

  const worlds: SerializedWorld[] = PLANETS.map((planet, index) => {
    const rawInhabitants = input.inhabitants?.[planet.game] ?? fallbackInhabitants(planet.game);
    const label = TOURNAMENT_GAME_LABELS[planet.game] ?? planet.game;
    return {
      index: String(index + 1).padStart(2, '0'),
      game: planet.game,
      label,
      codename: planet.codename,
      sector: planet.sector,
      atmosphere: planet.atmosphere,
      tagline: planet.tagline,
      accent: planet.accent,
      secondary: planet.secondary,
      nebula: WORLD_NEBULA[planet.game] ?? '160, 180, 210',
      formatLabel: planet.formatLabel,
      draftSummary: planet.draftSummary,
      inhabitantsLabel: planet.inhabitantsLabel,
      inhabitantsCountText: inhabitantsPhrase(planet.game, rawInhabitants.length),
      inhabitantAspect: planet.inhabitantAspect,
      arenasTitle: planet.arenasTitle,
      arenas: planet.arenas,
      legends: LEGEND_STANDS[planet.game] ?? [],
      inhabitants: rawInhabitants,
      liveDraftUrl: input.liveDrafts[planet.game] ?? null,
      modelUrl: models?.planets[planet.game] ?? null,
      arenaUrl: models?.arenas[planet.game] ?? null,
      refUrl: models?.refs[planet.game] ?? null,
      sourceNote: input.sourceNotes?.[planet.game] ?? '',
    };
  });

  const latestTournament =
    input.tournaments.find((t) => t.state === 'running' || t.state === 'registration') ??
    input.tournaments[0] ??
    null;

  const defaultDraftUrl =
    input.liveDrafts.deadlock ??
    Object.values(input.liveDrafts).find((value): value is string => Boolean(value)) ??
    null;

  const initialWorld =
    input.initialGame && input.initialGame !== 'founder'
      ? worlds.find((item) => item.game === input.initialGame) ?? null
      : null;

  const title = initialWorld
    ? `${initialWorld.label} · ${serverTitle}`
    : input.initialGame === 'founder'
      ? `Звезда · ${serverTitle}`
      : `${serverTitle} — звёздная система`;

  const chevronSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const sunSvg = `<svg class="mood-ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
  const moonSvg = `<svg class="mood-ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

  const navItemsHtml = [
    `<button type="button" class="active" data-nav="system">Миры</button>`,
    `<a href="/games">Игры</a>`,
    `<a href="/arcade">Аркада</a>`,
    `<a href="/studio">Студия</a>`,
    `<a href="/apps">Софт</a>`,
  ].join('');

  const tournamentItemsHtml = [
    latestTournament
      ? `<button type="button" class="u-dd-item" data-drawer="/t/${latestTournament.id}" data-title="${escape(latestTournament.name)}"><span>Сетка</span><span class="u-dd-meta">${escape(latestTournament.name)}</span></button>`
      : '',
    `<button type="button" class="u-dd-item" data-drawer="/hall" data-title="Зал славы"><span>Зал славы</span></button>`,
    `<button type="button" class="u-dd-item" data-drawer="/season" data-title="Сезон"><span>Сезон</span></button>`,
    `<button type="button" class="u-dd-item" data-drawer="/rules" data-title="Правила"><span>Правила</span></button>`,
    `<div class="u-dd-sep" role="separator"></div>`,
    `<a class="u-dd-item" href="/deadlock/player"><span>Стата Deadlock</span><span class="u-dd-arrow">↗</span></a>`,
    `<a class="u-dd-item" href="/genshin/player"><span>Стата Genshin</span><span class="u-dd-arrow">↗</span></a>`,
  ].join('');

  const railButtons = [
    `<button type="button" class="rail-btn active" data-rail="founder" style="--rc:#f0c46c" title="${escape(serverTitle)}"><i></i>00</button>`,
    ...worlds.map(
      (w) => `<button type="button" class="rail-btn" data-rail="${escape(w.game)}" style="--rc:${escape(w.accent)}" title="${escape(w.label)}"><i></i>${escape(w.index)}</button>`,
    ),
  ].join('');

  const bootJson = JSON.stringify({
    initialGame: input.initialGame ?? null,
    serverTitle,
    founderName,
    defaultDraftUrl,
    founder: {
      modelUrl: models?.founder.modelUrl ?? null,
      refUrl: models?.founder.refUrl ?? null,
      minimalRefUrl: '/models/refs/founder-minimal.jpg',
      citadelRefUrl: '/models/refs/founder-citadel.jpg',
    },
    worlds,
    trophyUrl: models?.trophyUrl ?? null,
    heroModels: models?.heroes ?? {},
    heroRefs: models?.heroRefs ?? {},
    tournaments: input.tournaments,
    credit: SERVER_CREDIT,
  }).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(title)}</title>
<meta name="theme-color" content="#03060f">
<link rel="icon" href="${favicon(initialWorld?.accent ?? '#f0c46c')}">
${FONT_LINKS}
${buildThreeImportMap(hasLocalThree)}
<style>${UNIVERSE_STYLE}</style>
</head>
<body class="${input.initialGame ? '' : 'mode-system'}">
<div class="boot-curtain" id="bootCurtain" aria-hidden="true">
  <div class="boot-mark"></div>
  <div class="boot-title">${escape(serverTitle)}</div>
  <div class="boot-bar"><div class="boot-fill" id="bootFill"></div></div>
  <div class="boot-pct" id="bootPct">00%</div>
</div>

<div id="planetsStage" aria-label="Интерактивная 3D звёздная система">
  <canvas id="universeGL"></canvas>
  <div id="fallbackLayer"><canvas id="fallbackCanvas"></canvas></div>
</div>
<div class="cine-vignette" aria-hidden="true"></div>
<div class="cine-grain" aria-hidden="true"></div>
<div class="webgl-note">WebGL отключён в этом окне — открой ссылку в Chrome или Edge для полной 3D-сцены</div>
<div id="hudLabels"></div>

<header class="topbar">
  <a class="brand" id="brandBtn" href="/">
    <span class="brand-mark" aria-hidden="true"></span>
    <span>${escape(serverTitle)}</span>
  </a>
  <nav class="nav-pill" aria-label="Разделы сайта">${navItemsHtml}</nav>
  <div class="nav-right">
    <details class="u-dd mobile-menu-dd" id="mobileMenu">
      <summary class="pill-ghost"><span>Меню</span><span class="u-dd-caret">${chevronSvg}</span></summary>
      <div class="u-dd-panel" role="menu">
        <span class="u-dd-lbl">Разделы</span>
        <button type="button" class="u-dd-item active" data-nav="system"><span>Миры</span></button>
        <a class="u-dd-item" href="/games"><span>Игры</span></a>
        <a class="u-dd-item" href="/arcade"><span>Аркада</span></a>
        <a class="u-dd-item" href="/studio"><span>Студия</span></a>
        <a class="u-dd-item" href="/apps"><span>Софт</span></a>
        <div class="u-dd-mobile-tourn">
          <div class="u-dd-sep" role="separator"></div>
          <span class="u-dd-lbl">Турниры</span>
          ${tournamentItemsHtml}
        </div>
      </div>
    </details>
    <details class="u-dd tourn-menu-dd" id="tournMenu">
      <summary class="pill-ghost"><span>Турниры</span><span class="u-dd-caret">${chevronSvg}</span></summary>
      <div class="u-dd-panel" role="menu">${tournamentItemsHtml}</div>
    </details>
    <button type="button" class="pill-ghost mood-btn" id="moodBtn" title="Смена освещения сцены" aria-label="Смена освещения сцены" aria-pressed="false">${sunSvg}${moonSvg}</button>
    ${defaultDraftUrl ? `<a class="pill-cta" href="${escape(defaultDraftUrl)}">Драфт</a>` : ''}
  </div>
</header>

<section class="sys-hud${input.initialGame ? ' hidden' : ''}" id="sysHud">
  <div class="sys-copy">
    <p class="eyebrow" id="sysEyebrow">00 · Главная звезда · ${escape(founderName)}</p>
    <h1 class="sys-title" id="sysTitle">${escape(serverTitle)}</h1>
    <p class="sys-desc" id="sysDesc">Личный монумент в центре звёздной системы. Вокруг на орбитах — игровые миры, турнирные сетки, живой драфт и коллекционный зал 3D-легенд.</p>
    <div class="actions">
      <button type="button" class="btn-hero" id="sysEnter">Открыть цитадель →</button>
      <a class="btn-line" id="sysSecondary" href="${escape(defaultDraftUrl ?? '/worlds')}"${defaultDraftUrl ? '' : ' hidden'}>Запустить драфт</a>
    </div>
  </div>
  <div class="sys-rail">
    <div class="rail-list" aria-label="Быстрый фокус">${railButtons}</div>
    <div class="sys-hint">Тяни 360° · Колесо — орбиты · Перетащи .glb</div>
  </div>
</section>

<main id="detailLayer" aria-live="polite"></main>

<div class="drop-veil" id="dropVeil">
  <div class="drop-box">
    <b>Отпусти .glb для 3D-примерки</b>
    <span>Модель сразу встанет на текущий объект сцены или подиум</span>
  </div>
</div>

<div class="modal-bg" id="heroModal" role="dialog" aria-modal="true" aria-labelledby="hmTitle">
  <div class="modal-card">
    <div class="modal-vis">
      <canvas id="hmCanvas"></canvas>
      <span class="modal-mono" id="hmMono"></span>
      <img id="hmImg" src="" alt="" onerror="this.classList.add('broken')">
    </div>
    <div class="modal-info">
      <div>
        <span class="modal-sub" id="hmSub"></span>
        <h4 id="hmTitle"></h4>
        <p class="modal-desc" id="hmDesc"></p>
      </div>
      <div class="modal-acts">
        <button type="button" class="pill-ghost" id="hmPrev">← Пред.</button>
        <button type="button" class="pill-ghost" id="hmNext">След. →</button>
        <button type="button" class="pill-ghost" id="hmClose">Закрыть</button>
      </div>
    </div>
  </div>
</div>

<div class="drawer-bg" id="drawerBg" role="dialog" aria-modal="true" aria-labelledby="drawerTitle">
  <div class="drawer">
    <div class="drawer-bar">
      <span class="dtitle" id="drawerTitle">Обзор</span>
      <div class="dacts">
        <a class="pill-ghost" id="drawerFull" href="/">Полная страница ↗</a>
        <button type="button" class="pill-ghost" id="drawerClose">Закрыть</button>
      </div>
    </div>
    <div class="drawer-body" id="drawerBody"></div>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script id="universeBoot" type="application/json">${bootJson}</script>
<script>${CUTOUT_HELPER_CODE}</script>
<script>${HERO_STAGE_3D_CODE}</script>
<script type="module">${buildCosmosEngineModule(hasLocalThree)}</script>
<script>${UNIVERSE_CLIENT_CODE}</script>
</body>
</html>`;
}

const DRAFT_STUDIO_OVERRIDE = `
:root {
  --bone: #f6f3eb;
  --dim: rgba(240, 236, 228, 0.66);
  --ink-2: #060912;
  --sheet: rgba(9, 13, 24, 0.72);
  --sheet-solid: #0b101d;
  --rule: rgba(255, 255, 255, 0.12);
  --rule-hi: rgba(255, 255, 255, 0.28);
  --side-a: #f5a623;
  --side-b: #5eb2ff;
  --ember: #ff5b52;
  --panel: none;
  --shadow: 0 24px 60px -28px rgba(0, 0, 0, 0.85);
  --glow: 0 0 30px -12px var(--accent);
  --display: 'Unbounded', 'Manrope', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --sans: 'Manrope', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
  --ease: cubic-bezier(0.16, 1, 0.3, 1);
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; min-height: 100vh; color: var(--bone);
  background: radial-gradient(75% 70% at 50% 25%, rgba(var(--neb), 0.22), #03060f 72%);
  font: 400 14.5px/1.55 var(--sans); -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; }
h1 { margin: 0; font-family: var(--display); font-weight: 600; font-size: clamp(1.35rem, 2.5vw, 2rem); letter-spacing: -0.035em; line-height: 1.1; }
h2 { font-family: var(--display); font-weight: 600; font-size: 0.96rem; letter-spacing: -0.02em; }
.eyebrow { margin: 0 0 0.35rem; font-family: var(--mono); font-size: 0.65rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--accent); }
.chip {
  display: inline-flex; align-items: center; gap: 0.38rem;
  padding: 0.38rem 0.78rem; border-radius: 999px;
  background: rgba(9, 13, 24, 0.66); backdrop-filter: blur(18px);
  border: 1px solid var(--rule); color: var(--dim);
  font-family: var(--mono); font-size: 0.67rem;
  transition: color 0.2s, border-color 0.2s, background 0.2s;
}
.chip:hover { color: #fff; border-color: var(--accent); }
.chip.active { color: #090c12; background: #f6f3eb; border-color: transparent; font-weight: 600; }

.draft-gl {
  position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; display: block;
}
body.has-draft-3d { background: #03060f; --sheet: rgba(8, 12, 22, 0.56); }
body.has-draft-3d .draft-planet-bg { display: none; }
body.has-draft-3d .draft-bar {
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.78) 40%, transparent);
  backdrop-filter: blur(10px);
}
.draft-stage-window {
  display: none; position: relative; height: clamp(235px, 40vh, 405px);
  align-items: flex-start; justify-content: flex-end; padding-top: 6px;
  pointer-events: none;
}
body.has-draft-3d .draft-stage-window { display: flex; }
body.has-draft-3d .head a.sfx-btn[href^="/world"] { display: none; }
.draft-stage-pill {
  display: inline-flex; align-items: center; gap: 0.48rem;
  padding: 0.34rem 0.84rem; border-radius: 999px;
  background: rgba(5, 9, 18, 0.66); border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(14px);
  font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.14em; text-transform: uppercase;
  color: rgba(242, 238, 230, 0.78);
}
.draft-stage-pill i {
  width: 6px; height: 6px; border-radius: 50%; background: var(--accent);
  box-shadow: 0 0 10px var(--accent);
}
body.has-draft-3d .draft-wrap { pointer-events: none; }
body.has-draft-3d .draft-wrap > :not(.draft-stage-window) { pointer-events: auto; }
.draft-planet-bg {
  position: fixed; left: 50%; top: 52%; width: min(74vmin, 640px); height: min(74vmin, 640px);
  transform: translate(-50%, -50%); z-index: 0; opacity: 0.22; pointer-events: none;
}
.draft-bar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  padding: 16px clamp(16px, 3.2vw, 40px);
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.92) 48%, transparent);
  backdrop-filter: blur(14px);
}
.draft-nav-l { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; }
.draft-wrap { position: relative; z-index: 10; max-width: 1380px; margin: 0 auto; padding: 8px clamp(16px, 3.2vw, 40px) 104px; }

.timeline, .team, .clash, .summary-box { border-radius: 18px; backdrop-filter: blur(22px) saturate(140%); }
.pip { border-radius: 7px; }
.pslot { border-radius: 10px; }
.bslot { border-radius: 6px; }
.turn { border-radius: 12px; }
.skip, .sfx-btn, .st-pill, .filter { border-radius: 999px; }
.filter { padding: 0.54rem 1rem; }
.tile { border-radius: 13px; transition: transform 0.28s var(--ease), border-color 0.22s, opacity 0.22s; }
.tile:hover:not([disabled]) { transform: translateY(-4px); }
.stage-bar, .action-banner { border-radius: 20px; backdrop-filter: blur(26px); }
.stage-bar img, .action-banner img { border-radius: 11px; }
.stage-bar .go { clip-path: none; border-radius: 999px; padding: 0.64rem 1.2rem; }
.stage-bar .cancel { border-radius: 999px; padding: 0.56rem 0.9rem; }
.next { border-radius: 0 12px 12px 0; }
.summary-team { border-radius: 14px; }
.summary-team .sitem { border-radius: 999px; }
@keyframes enter { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
`;

/** Полноэкранная космическая оболочка драфта. */
export function renderDraftStudioPage(options: DraftStudioOptions): string {
  const accent = GAME_IDENTITY[options.game]?.accent ?? '#b8d94e';
  const nebula = WORLD_NEBULA[options.game] ?? WORLD_NEBULA.deadlock;
  const label = TOURNAMENT_GAME_LABELS[options.game] ?? options.game;
  const planet = PLANETS.find((item) => item.game === options.game);
  const planetHref = planet ? `/world/${planet.game}` : '/worlds';
  const refUrl = options.refImageUrl ?? (planet ? `/models/refs/${planet.game}.jpg` : null);
  const inv = options.models ?? scanModelInventory();
  const teamSize = options.game === 'deadlock' ? 6 : options.game === 'genshin' ? 1 : 5;
  const draft3dBoot = JSON.stringify({
    game: options.game,
    accent,
    arenaUrl: inv.arenas[options.game] ?? null,
    heroModels: inv.heroes,
    teamSize,
  }).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(options.title)}</title>
<meta name="theme-color" content="#03060f">
<link rel="icon" href="${favicon(accent)}">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${DRAFT_STYLE}\n${DRAFT_STUDIO_OVERRIDE}</style>
</head>
<body style="--accent:${accent};--neb:${nebula}">
<canvas class="draft-gl" id="draftGL" aria-hidden="true"></canvas>
${refUrl ? `<canvas class="draft-planet-bg" id="draftPlanetBg" aria-hidden="true"></canvas>` : ''}
<header class="draft-bar">
  <div class="draft-nav-l">
    <a class="chip" href="${planetHref}">← Планета ${escape(label)}</a>
    ${options.game === 'deadlock' ? `<a class="chip" href="/deadlock/player" target="_blank" rel="noopener noreferrer">Статистика игрока ↗</a>` : ''}
    ${options.game === 'genshin' ? `<a class="chip" href="/genshin/player" target="_blank" rel="noopener noreferrer">Витрина UID ↗</a>` : ''}
    <a class="chip" href="/star">★ Звезда</a>
    <a class="chip" href="/worlds">Вся система</a>
  </div>
  ${options.toolbar ? `<div class="draft-nav-l">${options.toolbar}</div>` : ''}
</header>
<main class="draft-wrap" id="main">
<div class="draft-stage-window" id="draftStageWindow" aria-hidden="true"><span class="draft-stage-pill"><i></i>3D-арена · тяни на 360° · наводи и пикай героев</span></div>
${options.body}
</main>
<script id="draft3dBoot" type="application/json">${draft3dBoot}</script>
<script type="module">${buildDraftStage3dModule(inv.hasLocalThree)}</script>
${refUrl ? `<script>${CUTOUT_HELPER_CODE}</script><script>(function(){var c=document.getElementById('draftPlanetBg');if(c&&window.keyStudioCutout)window.keyStudioCutout('${escape(refUrl)}',c);})();</script>` : ''}
</body>
</html>`;
}
