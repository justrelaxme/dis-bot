import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import { getGameTheme } from './game-themes.js';
import {
  PARTY_AVATARS,
  PARTY_COLORS,
  PARTY_GAMES_BY_ID,
  PARTY_REACTIONS,
  type PartyGameId,
} from './hub-core.js';
import { WORLD_CANVAS_SCRIPT } from './world-canvas.js';

export const PARTY_ROOM_CSS = `
:root {
  --bg: #070b17;
  --panel: rgba(13, 20, 39, 0.86);
  --panel-hi: rgba(20, 30, 56, 0.92);
  --line: rgba(255, 255, 255, 0.14);
  --ink: #f4f7ff;
  --muted: #9eb2cf;
  --ac: #38bdf8;
  --ac2: #a855f7;
  --green: #34d399;
  --red: #ff4d6d;
  --gold: #facc15;
  --hud-bg: rgba(9, 15, 31, 0.72);
  --hud-border: rgba(255, 255, 255, 0.16);
  --hud-ink: #f1f6ff;
  --drawer-bg: rgba(10, 16, 32, 0.96);
  --stage-max: 1120px;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; min-height: 100%;
  background: var(--bg); color: var(--ink);
  font-family: var(--body);
  overflow-x: hidden;
}
a { color: inherit; text-decoration: none; }
button, input, select, textarea { font: inherit; color: inherit; }

/* ── Полноэкранный живой мир комнаты (BG + 60 FPS Canvas + Scene) ── */
.pr-bg {
  position: fixed; inset: 0; z-index: 0; pointer-events: none;
  background:
    radial-gradient(60% 55% at 10% 10%, color-mix(in srgb, var(--ac) 24%, transparent), transparent 65%),
    radial-gradient(55% 55% at 92% 16%, color-mix(in srgb, var(--ac2) 24%, transparent), transparent 65%),
    radial-gradient(60% 55% at 50% 95%, rgba(56, 189, 248, 0.14), transparent 70%),
    #070b17;
  transition: background 0.6s ease;
}
#prWorldCanvas {
  position: fixed; inset: 0; width: 100vw; height: 100vh;
  display: block; pointer-events: none; z-index: 1;
}
.pr-scene {
  position: fixed; inset: 0; pointer-events: none; z-index: 2; overflow: hidden;
}
@media (prefers-reduced-motion: reduce) {
  .pr-scene *, .pr-scene *::before, .pr-scene *::after,
  .pr-masthead *, .pr-masthead *::before, .pr-masthead *::after { animation: none !important; }
}
body.mafia-night .pr-bg {
  background:
    radial-gradient(55% 50% at 80% 14%, rgba(168, 85, 247, 0.28), transparent 60%),
    radial-gradient(60% 55% at 20% 85%, rgba(244, 63, 94, 0.18), transparent 65%),
    #050512;
}
body.mafia-day .pr-bg {
  background:
    radial-gradient(65% 50% at 50% 0%, rgba(251, 191, 36, 0.26), transparent 62%),
    radial-gradient(55% 50% at 88% 85%, rgba(56, 189, 248, 0.2), transparent 65%),
    #0d152a;
}

/* ── Плавающие эмодзи-реакции поверх экрана ── */
.pr-fx-layer {
  position: fixed; inset: 0; z-index: 70; pointer-events: none; overflow: hidden;
}
.pr-float-em {
  position: fixed; bottom: 72px; font-size: 32px;
  display: inline-flex; flex-direction: column; align-items: center; gap: 2px;
  animation: prFloatUp 2.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.5));
}
.pr-float-em small {
  font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px;
  background: rgba(7, 11, 23, 0.88); color: #fff; white-space: nowrap;
}
@keyframes prFloatUp {
  0% { transform: translateY(0) scale(0.6); opacity: 0; }
  15% { transform: translateY(-30px) scale(1.15); opacity: 1; }
  100% { transform: translateY(-360px) scale(0.95); opacity: 0; }
}

/* ── Парящий угловой HUD в духе Krillion (прозрачная полоса, только компактные пилюли) ── */
.pr-top {
  position: sticky; top: 0; z-index: 35;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 11px clamp(12px, 2.2vw, 24px) 6px;
  background: transparent;
  border: none;
  pointer-events: none;
}
.pr-top-l, .pr-top-r {
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
  pointer-events: auto;
}
.pr-svg {
  display: inline-block; vertical-align: middle; flex-shrink: 0;
}
.pr-title-pill {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 6px 12px; border-radius: 999px;
  background: color-mix(in srgb, var(--ac) 20%, var(--hud-bg));
  border: 1.5px solid color-mix(in srgb, var(--ac) 52%, var(--hud-border));
  backdrop-filter: blur(12px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
  font-family: var(--display); font-size: 11.5px; font-weight: 700; color: var(--hud-ink);
  letter-spacing: 0.01em;
}
.pr-switch-btn {
  cursor: pointer;
  transition: transform 0.12s, border-color 0.15s, box-shadow 0.15s, background 0.15s;
}
.pr-switch-btn:hover {
  transform: translateY(-1px);
  border-color: var(--ac);
}
.pr-switch-btn.is-host {
  border-color: color-mix(in srgb, var(--ac) 74%, var(--hud-border));
}
.pr-switch-btn.is-host:hover {
  box-shadow: 0 8px 24px color-mix(in srgb, var(--ac) 26%, rgba(0, 0, 0, 0.3));
}
.pr-switch-btn.pulse {
  animation: prSwitchPulse 1.4s ease-out 2;
}
@keyframes prSwitchPulse {
  0%, 100% { box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28); }
  50% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ac) 34%, transparent), 0 8px 24px rgba(0, 0, 0, 0.34); }
}
.pr-title-name {
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pr-switch-chev {
  display: inline-flex; align-items: center; flex-shrink: 0;
  opacity: 0.58; transition: transform 0.16s ease, opacity 0.15s;
}
.pr-switch-btn.is-host .pr-switch-chev {
  opacity: 1; color: var(--ac);
}
.pr-switch-btn[aria-expanded="true"] .pr-switch-chev {
  transform: rotate(180deg);
}
.pr-title-dot {
  width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
  background: var(--ac);
  box-shadow: 0 0 8px color-mix(in srgb, var(--ac) 72%, transparent);
}
.pr-invite-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.pr-code-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border-radius: 999px; cursor: pointer;
  background: var(--hud-bg); border: 1.5px solid var(--hud-border);
  backdrop-filter: blur(12px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
  font-family: var(--mono); font-size: 11.5px; font-weight: 800; color: #7dd3fc;
  transition: transform 0.12s, border-color 0.15s, background 0.15s;
}
.pr-code-pill:hover { transform: translateY(-1px); border-color: var(--ac); }
.pr-code-pill .pr-svg { opacity: 0.78; transition: opacity 0.15s; }
.pr-code-pill:hover .pr-svg { opacity: 1; }
.pr-invite-pop {
  position: absolute; top: calc(100% + 8px); left: 0; z-index: 65;
  width: min(300px, calc(100vw - 24px));
  display: none; flex-direction: column; gap: 10px;
  padding: 13px; border-radius: 14px;
  background: var(--drawer-bg); border: 1.5px solid var(--line);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(16px);
  color: var(--ink);
}
.pr-invite-pop.open { display: flex; }
.pr-inv-code-box {
  display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center;
  padding: 11px 10px; border-radius: 11px;
  background: rgba(255, 255, 255, 0.045); border: 1px solid var(--line);
}
.pr-inv-lbl {
  font-family: var(--mono); font-size: 9.5px; font-weight: 800;
  letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted);
}
.pr-inv-short {
  font-family: var(--mono); font-size: 28px; font-weight: 800;
  letter-spacing: 0.16em; line-height: 1.15; color: var(--ac);
  user-select: all;
}
.pr-inv-full {
  font-size: 11px; color: var(--muted); font-weight: 600;
}
.pr-inv-full code,
.pr-inv-hint code {
  font-family: var(--mono); font-size: 10.5px; font-weight: 700;
  padding: 1px 5px; border-radius: 5px;
  background: rgba(255, 255, 255, 0.08); color: var(--ink);
}
.pr-inv-hint {
  margin: 4px 0 0; font-size: 11px; line-height: 1.38; color: var(--muted);
}
.pr-inv-btns {
  display: grid; grid-template-columns: 1fr 1fr; gap: 7px;
}
.pr-inv-btn {
  width: 100%; padding: 8px 9px; font-size: 11.5px; white-space: nowrap;
}
body[data-scheme="light"] .pr-invite-pop {
  background: #ffffff;
  border-color: rgba(24, 24, 27, 0.22);
  box-shadow: 0 14px 36px rgba(24, 24, 27, 0.18);
  color: var(--ink);
}
body[data-scheme="light"] .pr-inv-code-box {
  background: rgba(24, 24, 27, 0.04);
  border-color: rgba(24, 24, 27, 0.14);
}
body[data-scheme="light"] .pr-inv-short {
  color: color-mix(in srgb, var(--ac) 68%, #0f172a);
}
body[data-scheme="light"] .pr-inv-full code,
body[data-scheme="light"] .pr-inv-hint code {
  background: rgba(24, 24, 27, 0.08);
  color: #0f172a;
}
.pr-chip {
  position: relative;
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border-radius: 999px; cursor: pointer;
  background: var(--hud-bg); border: 1.5px solid var(--hud-border);
  backdrop-filter: blur(12px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
  font-size: 12px; font-weight: 700; color: var(--hud-ink);
  transition: transform 0.12s, border-color 0.15s, background 0.15s, box-shadow 0.15s;
}
.pr-chip:hover { border-color: var(--ac); transform: translateY(-1px); }
.pr-chip:active { transform: translateY(0); }
.pr-crew-sep { opacity: 0.55; }
.pr-crew-num { font-family: var(--mono); font-size: 11.5px; font-weight: 800; }
.pr-pill-div {
  width: 1px; height: 13px; flex-shrink: 0; margin: 0 2px;
  background: currentColor; opacity: 0.22;
}
.pr-prof-dot {
  width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0;
  border: 1.5px solid rgba(255, 255, 255, 0.65);
}
.pr-sound-pill { padding: 6px 9px; min-width: 34px; height: 34px; justify-content: center; }

.pr-unread-dot {
  display: none; align-items: center; justify-content: center;
  min-width: 17px; height: 17px; padding: 0 4px;
  border-radius: 999px;
  background: #ff2e55; color: #ffffff;
  font-family: var(--mono); font-size: 10px; font-weight: 800; line-height: 1;
  box-shadow: 0 0 12px rgba(255, 46, 85, 0.85);
  animation: prUnreadPop 1.2s ease-in-out infinite alternate;
}
.pr-unread-dot.on { display: inline-flex; }
.pr-chat-pill.has-unread {
  border-color: #ff4d6d !important;
  box-shadow: 0 0 16px rgba(255, 77, 109, 0.36);
}
@keyframes prUnreadPop {
  from { transform: scale(1); }
  to { transform: scale(1.14); }
}

/* ── Центрированная игровая сцена (3 архитектурных режима: theater / tabletop / studio_chat) ── */
.pr-layout {
  position: relative; z-index: 5;
  max-width: var(--stage-max, 1120px);
  margin: 0 auto;
  padding: 6px clamp(12px, 2.5vw, 28px);
  padding-bottom: 48px;
  display: block;
}
body.pr-drawer-open .pr-layout {
  z-index: 65;
}
body[data-layout="theater"] .pr-layout {
  max-width: var(--stage-max, 1080px);
}
body[data-layout="tabletop"] .pr-layout {
  max-width: var(--stage-max, 1240px);
  padding-left: clamp(10px, 2vw, 24px);
  padding-right: clamp(10px, 2vw, 24px);
}
body[data-layout="studio_chat"] .pr-layout {
  max-width: 1360px;
  padding-left: clamp(12px, 2vw, 24px);
  padding-right: clamp(12px, 2vw, 24px);
}
.pr-stage {
  min-width: 0;
  display: flex; flex-direction: column; gap: 14px;
}
.pr-main {
  min-width: 0;
  display: flex; flex-direction: column; gap: 14px;
}

/* ── Диегетический мастхед-баннер над игровой сценой ── */
.pr-masthead {
  position: relative;
  display: flex; align-items: center; justify-content: center;
  min-height: 52px;
  user-select: none;
}

/* ── Выдвижная шторка Экипажа и Чата (по умолчанию скрыта, чтобы 100% экрана принадлежало игре) ── */
.pr-drawer-backdrop {
  position: fixed; inset: 0; z-index: 55;
  background: rgba(4, 8, 18, 0.48);
  backdrop-filter: blur(4px);
  opacity: 0; pointer-events: none;
  transition: opacity 0.24s ease;
}
body.pr-drawer-open .pr-drawer-backdrop {
  opacity: 1; pointer-events: auto;
}
.pr-drawer {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 60;
  width: min(360px, 100vw);
  max-width: 100vw;
  box-sizing: border-box;
  display: flex; flex-direction: column; gap: 12px;
  padding: 16px;
  background: var(--drawer-bg);
  border-left: 1.5px solid var(--line);
  box-shadow: -18px 0 48px rgba(0, 0, 0, 0.48);
  backdrop-filter: blur(18px);
  transform: translateX(112%);
  visibility: hidden;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.28s;
  overflow-x: hidden;
  overflow-y: auto;
}
body.pr-drawer-open .pr-drawer {
  transform: translateX(0);
  visibility: visible;
}
.pr-drawer-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  width: 100%; min-width: 0;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--line);
  flex-shrink: 0;
}
.pr-drawer-title {
  display: inline-flex; align-items: center; gap: 7px;
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  font-family: var(--display); font-size: 12.5px; font-weight: 800;
  letter-spacing: 0.02em;
}
.pr-drawer-head-r {
  display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0;
}
.pr-drawer-close {
  flex-shrink: 0; min-width: 30px; height: 30px; padding: 0 8px;
}
.pr-drawer-live {
  display: inline-flex; align-items: center; gap: 4px;
  font-family: var(--mono); font-size: 10px; font-weight: 800;
  color: var(--green);
}
.pr-drawer-live::before {
  content: ''; width: 6px; height: 6px; border-radius: 50%;
  background: currentColor; box-shadow: 0 0 8px currentColor;
}
.pr-drawer-roster-sec {
  display: flex; flex-direction: column; gap: 7px;
  flex-shrink: 0; width: 100%; min-width: 0;
}
.pr-drawer-chat-sec {
  display: flex; flex-direction: column; gap: 8px;
  flex: 1; min-height: 0; width: 100%; min-width: 0;
}
.pr-drawer-lbl {
  display: inline-flex; align-items: center; gap: 6px;
  margin: 0;
}

/* Особый режим studio_chat (Крокодил): на десктопе шторка становится физическим блокнотом справа 280px */
@media (min-width: 1041px) {
  body[data-layout="studio_chat"] .pr-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 18px;
    align-items: start;
  }
  body[data-layout="studio_chat"] .pr-drawer-backdrop {
    display: none !important;
  }
  body[data-layout="studio_chat"] .pr-drawer {
    position: sticky; top: 64px; right: auto; bottom: auto; z-index: 10;
    width: 280px; height: calc(100vh - 82px); max-height: 760px;
    transform: none !important; visibility: visible !important;
    border: 2.5px solid var(--line);
    border-radius: 14px;
    backdrop-filter: none;
  }
  body[data-layout="studio_chat"] .pr-drawer-close {
    display: none !important;
  }
}

/* ── Быстрые реакции в верхней панели справа ── */
.pr-quick-react-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.pr-quick-react-btn {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 34px; height: 34px; padding: 6px 9px;
  border-radius: 999px; cursor: pointer;
  background: var(--hud-bg); border: 1.5px solid var(--hud-border);
  backdrop-filter: blur(12px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.24);
  color: var(--hud-ink);
  transition: transform 0.14s, border-color 0.15s, background 0.15s;
}
.pr-quick-react-btn:hover { transform: translateY(-1px); border-color: var(--ac); }
.pr-quick-react-pop {
  position: absolute; top: calc(100% + 8px); right: 0; left: auto; bottom: auto; z-index: 65;
  display: none; align-items: center; gap: 4px;
  padding: 6px; border-radius: 999px;
  background: var(--drawer-bg); border: 1.5px solid var(--line);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
  backdrop-filter: blur(14px);
}
.pr-quick-react-pop.open { display: flex; }
.pr-quick-react-pop .pr-react-btn {
  flex: 0 0 auto; width: 32px; height: 32px; border-radius: 50%;
}

/* ── Универсальные компоненты UI для всех 25 игр ── */
.p-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: clamp(14px, 2vw, 22px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(14px);
}
.p-card-glow {
  border-color: color-mix(in srgb, var(--ac) 52%, rgba(255, 255, 255, 0.14));
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.4), 0 0 28px color-mix(in srgb, var(--ac) 16%, transparent);
}
.p-h1 { margin: 0; font-family: var(--display); font-size: clamp(18px, 2.5vw, 26px); font-weight: 800; letter-spacing: -0.02em; }
.p-h2 { margin: 0; font-family: var(--display); font-size: 15px; font-weight: 700; }
.p-sub { font-size: 13px; color: var(--muted); margin: 4px 0 0; line-height: 1.5; }
.p-label {
  display: block; font-family: var(--mono); font-size: 10px; font-weight: 700;
  letter-spacing: 0.1em; text-transform: uppercase; color: #8da5c9; margin-bottom: 6px;
}

.p-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  padding: 10px 16px; border-radius: 12px; border: 1.5px solid transparent;
  font-weight: 800; font-size: 13px; cursor: pointer;
  transition: transform 0.08s, filter 0.14s, border-color 0.14s, background 0.14s, box-shadow 0.08s;
}
.p-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
.p-btn:active:not(:disabled) { transform: translateY(3px); }
.p-btn:disabled { opacity: 0.48; cursor: not-allowed; }
.p-btn-primary {
  background: linear-gradient(135deg, var(--ac), var(--ac2));
  color: #061020;
  border-color: rgba(0, 0, 0, 0.25);
  box-shadow: 0 4px 0 var(--btn-depth, rgba(0, 0, 0, 0.45)), 0 10px 22px color-mix(in srgb, var(--ac) 28%, transparent);
}
.p-btn-primary:active:not(:disabled) { box-shadow: 0 1px 0 var(--btn-depth, rgba(0, 0, 0, 0.45)); }
.p-btn-red { background: linear-gradient(135deg, #ff4d6d, #e11d48); color: #fff; box-shadow: 0 4px 0 #881337; }
.p-btn-red:active:not(:disabled) { box-shadow: 0 1px 0 #881337; }
.p-btn-blue { background: linear-gradient(135deg, #38bdf8, #2563eb); color: #fff; box-shadow: 0 4px 0 #1e3a8a; }
.p-btn-blue:active:not(:disabled) { box-shadow: 0 1px 0 #1e3a8a; }
.p-btn-green { background: linear-gradient(135deg, #34d399, #059669); color: #052015; box-shadow: 0 4px 0 #064e3b; }
.p-btn-green:active:not(:disabled) { box-shadow: 0 1px 0 #064e3b; }
.p-btn-gold { background: linear-gradient(135deg, #fde047, #f59e0b); color: #1f1202; box-shadow: 0 4px 0 #92400e; }
.p-btn-gold:active:not(:disabled) { box-shadow: 0 1px 0 #92400e; }
.p-rules-drawer {
  border-radius: 12px; border: 1.5px solid var(--line);
  background: color-mix(in srgb, var(--panel) 78%, transparent);
  padding: 0; overflow: hidden;
}
.p-rules-drawer > summary {
  list-style: none; cursor: pointer; padding: 10px 14px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  font-family: var(--mono); font-size: 11.5px; font-weight: 700; color: var(--muted);
  user-select: none;
}
.p-rules-drawer > summary::-webkit-details-marker { display: none; }
.p-rules-drawer > summary::after { content: 'Настроить ▾'; color: var(--ac); font-weight: 800; }
.p-rules-drawer[open] > summary::after { content: 'Свернуть ▴'; }
.p-rules-drawer-body {
  padding: 12px 14px 14px; border-top: 1px dashed var(--line);
  display: flex; flex-direction: column; gap: 12px;
}
.p-btn-ghost,
.p-btn-sec {
  background: rgba(255, 255, 255, 0.06); border-color: var(--line); color: #e2ecff;
}
.p-btn-ghost:hover:not(:disabled),
.p-btn-sec:hover:not(:disabled) { border-color: var(--ac); background: rgba(255, 255, 255, 0.12); }
.p-btn-sm { padding: 6px 11px; font-size: 11px; border-radius: 9px; }
.p-btn-lg { padding: 13px 22px; font-size: 14px; border-radius: 14px; }

.p-input {
  width: 100%; padding: 10px 13px; border-radius: 11px;
  border: 1.5px solid rgba(255, 255, 255, 0.18);
  background: rgba(5, 10, 22, 0.85); color: #fff;
  font-size: 14px; font-weight: 600; outline: none;
}
.p-input:focus { border-color: var(--ac); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ac) 25%, transparent); }

.p-seg { display: flex; flex-wrap: wrap; gap: 6px; }
.p-seg button {
  padding: 6px 11px; border-radius: 9px; cursor: pointer;
  border: 1.5px solid var(--line); background: rgba(255, 255, 255, 0.05);
  font-size: 12px; font-weight: 700; color: #c7d6ef;
}
.p-seg button.active {
  background: var(--ac); color: #061224; border-color: transparent;
}
.p-seg button:disabled { opacity: 0.5; cursor: default; }

.p-badge,
.p-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 10px; border-radius: 999px;
  font-family: var(--mono); font-size: 11px; font-weight: 700;
  background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16);
}
.p-timer {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 12px; border-radius: 999px;
  font-family: var(--mono); font-size: 13px; font-weight: 800;
  background: rgba(56, 189, 248, 0.16); border: 1.5px solid rgba(56, 189, 248, 0.5);
  color: #bae6fd;
}
.p-timer.warn { background: rgba(250, 204, 21, 0.18); border-color: #facc15; color: #fef08a; }
.p-timer.danger { background: rgba(255, 77, 109, 0.22); border-color: #ff4d6d; color: #fecdd3; animation: pPulse 0.45s infinite alternate; }
@keyframes pPulse { from { transform: scale(1); } to { transform: scale(1.06); } }

/* ── Компактная элегантная полоска приглашения (без уродливого http://... URL) ── */
.p-invite-strip {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 14px; border-radius: 999px;
  background: color-mix(in srgb, var(--ac) 12%, var(--hud-bg));
  border: 1.5px solid color-mix(in srgb, var(--ac) 42%, var(--line));
  backdrop-filter: blur(10px);
}
.p-invite-meta {
  display: inline-flex; align-items: center; gap: 8px;
}
.p-invite-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--green); box-shadow: 0 0 10px var(--green);
  flex-shrink: 0;
}
.p-invite-lbl {
  font-family: var(--mono); font-size: 10.5px; font-weight: 700;
  letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.78;
}
.p-invite-code {
  font-family: var(--mono); font-size: 13px; font-weight: 800;
  letter-spacing: 0.1em; color: var(--ac);
}
.p-invite-actions {
  display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap;
}

.p-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.p-between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.p-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.p-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.p-grid-auto { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; }

/* ── Экипаж + Чат + Реакции внутри шторки ── */
.pr-roster-list {
  display: flex; flex-direction: column; gap: 6px;
  max-height: 196px; overflow-y: auto;
}
.pr-roster-item {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 9px; border-radius: 10px;
  background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.09);
  font-size: 12px; font-weight: 700;
}
.pr-roster-item.me { border-color: var(--ac); background: color-mix(in srgb, var(--ac) 14%, transparent); }
.pr-roster-item.off { opacity: 0.5; }
.pr-av {
  width: 26px; height: 26px; border-radius: 8px; flex-shrink: 0;
  display: grid; place-items: center; font-size: 14px;
  border: 1.5px solid rgba(255, 255, 255, 0.5);
}

.pr-chat-log {
  flex: 1; min-height: 180px; overflow-y: auto;
  display: flex; flex-direction: column; gap: 6px;
  padding: 8px; border-radius: 12px;
  background: rgba(5, 9, 20, 0.72); border: 1px solid rgba(255, 255, 255, 0.09);
  font-size: 12px; line-height: 1.42;
}
.pr-msg { padding: 5px 8px; border-radius: 8px; background: rgba(255, 255, 255, 0.05); overflow-wrap: anywhere; }
.pr-msg.system { background: rgba(56, 189, 248, 0.13); border-left: 3px solid #38bdf8; color: #d8f1ff; }
.pr-msg.guess_ok { background: rgba(52, 211, 153, 0.18); border-left: 3px solid #34d399; color: #bbf7d0; font-weight: 700; }
.pr-msg.guess_close { background: rgba(250, 204, 21, 0.16); border-left: 3px solid #facc15; color: #fef08a; font-weight: 700; }
.pr-roster-host {
  font-family: var(--mono); font-size: 9px; font-weight: 800; letter-spacing: 0.06em;
  padding: 1px 5px; border-radius: 4px; margin-right: 5px;
  background: color-mix(in srgb, var(--ac) 18%, transparent);
  color: var(--ac);
}
.pr-chat-form { display: flex; align-items: center; gap: 6px; flex-shrink: 0; width: 100%; min-width: 0; }
.pr-chat-form .p-input,
.pr-chat-form input { flex: 1 1 0%; width: auto; min-width: 0; padding: 8px 10px; font-size: 12px; }
.pr-chat-form button { flex-shrink: 0; padding: 8px 12px; }

.pr-react-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
  flex-shrink: 0;
}
.pr-react-btn {
  display: grid; place-items: center;
  min-width: 0; height: 32px; border-radius: 9px;
  border: 1px solid var(--line); background: rgba(255, 255, 255, 0.05);
  font-size: 15px; cursor: pointer; transition: transform 0.1s, border-color 0.12s;
}
.pr-react-btn:hover { transform: scale(1.14); border-color: var(--ac); }

/* ── Специфические стили Codenames ── */
.cn-board {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px;
}
.cn-card {
  position: relative; min-height: 78px; padding: 8px 6px;
  border-radius: 13px; border: 2px solid rgba(255, 255, 255, 0.16);
  background: linear-gradient(180deg, rgba(30, 41, 68, 0.92), rgba(18, 26, 46, 0.96));
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  cursor: pointer; user-select: none;
  transition: transform 0.16s, border-color 0.16s, box-shadow 0.16s;
}
.cn-card:hover:not(.revealed) { transform: translateY(-2px); border-color: #fff; }
.cn-card-word { font-weight: 800; font-size: clamp(10px, 1.3vw, 13px); letter-spacing: 0.03em; word-break: break-word; }
.cn-card.key-red { border-color: rgba(255, 77, 109, 0.7); background: linear-gradient(180deg, rgba(136, 19, 55, 0.45), rgba(30, 20, 42, 0.92)); }
.cn-card.key-blue { border-color: rgba(56, 189, 248, 0.7); background: linear-gradient(180deg, rgba(12, 74, 110, 0.5), rgba(18, 28, 52, 0.92)); }
.cn-card.key-neutral { border-color: rgba(226, 206, 165, 0.45); }
.cn-card.key-assassin { border-color: #ef4444; background: linear-gradient(180deg, rgba(18, 12, 22, 0.98), rgba(60, 10, 22, 0.92)); box-shadow: inset 0 0 14px rgba(239, 68, 68, 0.35); }
.cn-card.revealed.col-red { background: linear-gradient(135deg, #fb7185, #be123c); border-color: #fda4af; color: #fff; }
.cn-card.revealed.col-blue { background: linear-gradient(135deg, #38bdf8, #1d4ed8); border-color: #bae6fd; color: #fff; }
.cn-card.revealed.col-neutral { background: linear-gradient(135deg, #9ca3af, #64748b); border-color: #e2e8f0; color: #0f172a; opacity: 0.82; }
.cn-card.revealed.col-assassin { background: linear-gradient(135deg, #18181b, #450a0a); border-color: #f43f5e; color: #fda4af; }
.cn-marks { display: flex; gap: 3px; flex-wrap: wrap; justify-content: center; margin-top: 4px; }
.cn-mark-dot { width: 16px; height: 16px; border-radius: 50%; font-size: 9px; display: grid; place-items: center; background: rgba(0, 0, 0, 0.55); border: 1px solid #fff; }

/* ── Стили Бункера ── */
.bnk-dossier {
  padding: 13px; border-radius: 15px;
  background: rgba(15, 23, 42, 0.85); border: 1.5px solid var(--line);
  display: flex; flex-direction: column; gap: 7px;
}
.bnk-dossier.me { border-color: #f59e0b; box-shadow: 0 0 24px rgba(245, 158, 11, 0.16); }
.bnk-dossier.exiled { opacity: 0.48; filter: grayscale(0.5); }
.bnk-trait {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 6px 9px; border-radius: 9px; font-size: 12px;
  background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);
}
.bnk-trait.revealed { background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.4); }
.bnk-trait.locked { color: #6e82a3; }

/* ── Стили Крокодила (Canvas) ── */
.drw-canvas-wrap {
  position: relative; width: 100%; aspect-ratio: 16 / 10;
  border-radius: 14px; overflow: hidden;
  background: #ffffff; border: 2px solid rgba(255, 255, 255, 0.2);
  touch-action: none;
}
.drw-canvas-wrap canvas { width: 100%; height: 100%; display: block; cursor: crosshair; }
.drw-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.drw-col { width: 24px; height: 24px; border-radius: 7px; border: 2px solid rgba(255, 255, 255, 0.35); cursor: pointer; }
.drw-col.active { transform: scale(1.18); border-color: #fff; box-shadow: 0 0 0 2px #38bdf8; }

/* ── Стили Квиза (Kahoot-style) ── */
.qz-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.qz-opt {
  padding: 16px 14px; border-radius: 14px; border: 2px solid rgba(255, 255, 255, 0.2);
  font-size: 14px; font-weight: 800; color: #fff; text-align: left; cursor: pointer;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  transition: transform 0.12s, filter 0.14s, opacity 0.2s;
}
.qz-opt:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.08); }
.qz-opt.c0 { background: linear-gradient(135deg, #e11d48, #be123c); }
.qz-opt.c1 { background: linear-gradient(135deg, #2563eb, #1d4ed8); }
.qz-opt.c2 { background: linear-gradient(135deg, #d97706, #b45309); }
.qz-opt.c3 { background: linear-gradient(135deg, #059669, #047857); }
.qz-opt.picked { box-shadow: 0 0 0 3px #fff; }
.qz-opt.correct { box-shadow: 0 0 0 3px #4ade80, 0 0 26px rgba(74, 222, 128, 0.55); }
.qz-opt.wrong { opacity: 0.36; }

/* ── Модалка профиля ── */
.pr-modal-bg {
  position: fixed; inset: 0; z-index: 80;
  background: rgba(3, 8, 20, 0.78); backdrop-filter: blur(8px);
  display: none; align-items: center; justify-content: center; padding: 16px;
}
.pr-modal-bg.open { display: flex; }
.pr-modal {
  width: min(440px, 100%); background: #0c142a; border: 1.5px solid var(--ac);
  border-radius: 18px; padding: 18px; display: flex; flex-direction: column; gap: 12px;
}
.pr-av-grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
.pr-av-pick {
  height: 36px; border-radius: 9px; border: 1.5px solid var(--line); background: rgba(255, 255, 255, 0.05);
  font-size: 18px; cursor: pointer;
}
.pr-av-pick.active { border-color: var(--ac); background: color-mix(in srgb, var(--ac) 22%, transparent); }

/* ── Модалка смены игры для всей комнаты (Универсальное лобби) ── */
.pr-switch-modal {
  width: min(760px, 100%);
  max-height: min(84vh, 720px);
  overflow: hidden;
}
.pr-switch-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  flex-shrink: 0;
}
.pr-switch-head-l {
  display: flex; align-items: flex-start; gap: 10px; min-width: 0;
}
.pr-switch-ico {
  width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
  display: grid; place-items: center;
  background: color-mix(in srgb, var(--ac) 18%, transparent);
  border: 1.5px solid color-mix(in srgb, var(--ac) 48%, var(--line));
  color: var(--ac);
}
.pr-switch-sub {
  margin: 3px 0 0; font-size: 12px; line-height: 1.4; color: var(--muted);
}
.pr-switch-role-note {
  display: flex; align-items: center; gap: 8px; flex-shrink: 0;
  padding: 8px 11px; border-radius: 10px;
  font-size: 12px; font-weight: 600; line-height: 1.35;
  background: rgba(255, 255, 255, 0.05); border: 1px solid var(--line);
  color: var(--muted);
}
.pr-switch-role-note.is-host {
  background: color-mix(in srgb, var(--ac) 12%, transparent);
  border-color: color-mix(in srgb, var(--ac) 40%, var(--line));
  color: var(--ink);
}
.pr-switch-search-wrap {
  position: relative; display: flex; align-items: center; flex-shrink: 0;
}
.pr-switch-search-ico {
  position: absolute; left: 12px; pointer-events: none;
  display: inline-flex; color: var(--muted);
}
.pr-switch-search {
  padding-left: 36px; font-size: 13px;
}
.pr-switch-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px;
  overflow-y: auto; padding: 2px 3px 4px 0;
  min-height: 140px;
}
.pr-sw-card {
  position: relative;
  display: flex; flex-direction: column; justify-content: space-between; gap: 7px;
  padding: 11px 12px; border-radius: 12px; text-align: left; cursor: pointer;
  background: rgba(255, 255, 255, 0.045);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  color: var(--ink);
  transition: transform 0.12s, border-color 0.15s, background 0.15s, box-shadow 0.15s;
}
.pr-sw-card:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: var(--g-ac, var(--ac));
  background: color-mix(in srgb, var(--g-ac, var(--ac)) 12%, rgba(255, 255, 255, 0.05));
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28);
}
.pr-sw-card:disabled { cursor: default; }
.pr-sw-card.is-current {
  border-color: var(--ac);
  background: color-mix(in srgb, var(--ac) 16%, rgba(255, 255, 255, 0.05));
}
.pr-switch-grid.is-readonly .pr-sw-card:not(.is-current) {
  opacity: 0.72;
}
.pr-switch-grid.is-readonly .pr-sw-card:not(.is-current):hover {
  transform: none;
  box-shadow: none;
}
.pr-sw-top {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 6px;
}
.pr-sw-title-wrap {
  display: flex; align-items: center; gap: 7px; min-width: 0;
}
.pr-sw-dot {
  width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
  background: var(--g-ac, var(--ac));
  box-shadow: 0 0 8px color-mix(in srgb, var(--g-ac, var(--ac)) 65%, transparent);
}
.pr-sw-title {
  font-family: var(--display); font-size: 12px; font-weight: 700; line-height: 1.25;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pr-sw-tag {
  flex-shrink: 0; padding: 2px 6px; border-radius: 999px;
  font-family: var(--mono); font-size: 9px; font-weight: 800; letter-spacing: 0.04em;
  text-transform: uppercase;
  background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--muted);
}
.pr-sw-card.is-current .pr-sw-tag {
  background: var(--ac); border-color: transparent; color: #061020;
}
.pr-sw-sub {
  font-size: 11px; color: var(--muted); line-height: 1.3;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pr-sw-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  font-family: var(--mono); font-size: 10px; font-weight: 700; color: var(--muted);
  opacity: 0.88;
}
.pr-switch-empty {
  grid-column: 1 / -1; padding: 26px 14px; text-align: center;
  border-radius: 12px; border: 1px dashed var(--line);
  font-size: 12.5px; color: var(--muted);
}
body[data-scheme="light"] .pr-switch-role-note {
  background: rgba(24, 24, 27, 0.045);
  border-color: rgba(24, 24, 27, 0.16);
}
body[data-scheme="light"] .pr-sw-card {
  background: rgba(24, 24, 27, 0.035);
  border-color: rgba(24, 24, 27, 0.16);
  color: var(--ink);
}
body[data-scheme="light"] .pr-sw-card:hover:not(:disabled) {
  background: color-mix(in srgb, var(--g-ac, var(--ac)) 12%, #ffffff);
  box-shadow: 0 8px 20px rgba(24, 24, 27, 0.1);
}
body[data-scheme="light"] .pr-sw-card.is-current {
  background: color-mix(in srgb, var(--ac) 14%, #ffffff);
}
body[data-scheme="light"] .pr-sw-card.is-current .pr-sw-tag {
  color: #ffffff;
}
body[data-scheme="light"] .pr-sw-tag {
  background: rgba(24, 24, 27, 0.06);
  border-color: rgba(24, 24, 27, 0.14);
}

.pr-toast {
  position: fixed; bottom: 20px; left: 50%; transform: translate(-50%, 16px); z-index: 95;
  padding: 10px 18px; border-radius: 12px;
  background: #0b1429; border: 1.5px solid var(--ac); color: #fff;
  font-size: 13px; font-weight: 700; opacity: 0; pointer-events: none; transition: 0.2s;
}
.pr-toast.on { opacity: 1; transform: translate(-50%, 0); }

.hidden { display: none !important; }

@media (max-width: 980px) {
  .cn-board { gap: 5px; }
  .cn-card { min-height: 62px; padding: 5px 3px; }
  .p-grid-2, .qz-grid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .pr-chip-lbl { display: none; }
  .pr-crew-sep { display: none; }
  .pr-title-pill { max-width: 158px; padding: 5px 9px; font-size: 10.5px; }
  .p-invite-strip { border-radius: 14px; }
  .pr-switch-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 520px) {
  .pr-invite-pop { position: fixed; top: 56px; left: 12px; right: 12px; width: auto; }
}
@media (max-width: 460px) {
  .pr-switch-grid { grid-template-columns: 1fr; }
}
`;

/**
 * Общая клиентская оболочка для всех 25 мультиплеерных комнат.
 * Предоставляет `window.PARTY_API` для подключения модулей-рендереров игр.
 */
export const PARTY_SHELL_SCRIPT = String.raw`(function () {
  var bootEl = document.getElementById('partyBoot');
  if (!bootEl) return;
  var BOOT = JSON.parse(bootEl.textContent || '{}');

  var LS_ID = 'giga_party_pid_v1';
  var LS_NAME = 'giga_party_name_v1';
  var LS_AV = 'giga_party_av_v1';
  var LS_COL = 'giga_party_col_v1';
  var LS_SND = 'giga_party_snd_v1';

  function genId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID().slice(0, 18);
    return 'u' + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
  }

  var playerId = localStorage.getItem(LS_ID) || genId();
  localStorage.setItem(LS_ID, playerId);
  var playerName = localStorage.getItem(LS_NAME) || ('Игрок-' + playerId.slice(-4).toUpperCase());
  var playerAvatar = localStorage.getItem(LS_AV) || BOOT.avatars[Math.floor(Math.random() * BOOT.avatars.length)];
  var playerColor = localStorage.getItem(LS_COL) || BOOT.colors[Math.floor(Math.random() * BOOT.colors.length)];
  var soundOn = localStorage.getItem(LS_SND) !== '0';

  // ── WebAudio Arcade SFX ──
  var audioCtx = null;
  function getAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    return audioCtx;
  }
  function tone(freq, dur, type, vol, delay, to) {
    var ctx = getAudio();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(vol || 0.055, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.01);
  }
  var SFX = {
    click: function () { tone(560, 0.04, 'triangle', 0.04, 0, 720); },
    pop: function () { tone(680, 0.06, 'sine', 0.045, 0, 940); },
    tick: function () { tone(880, 0.04, 'square', 0.04, 0); },
    reveal: function () { tone(440, 0.08, 'triangle', 0.05, 0); tone(660, 0.14, 'triangle', 0.055, 0.08); },
    buzz: function () { tone(200, 0.18, 'sawtooth', 0.055, 0, 120); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, i === 3 ? 0.32 : 0.09, 'triangle', 0.06, i * 0.08); }); },
    night: function () { tone(330, 0.25, 'sine', 0.05, 0, 196); },
    day: function () { tone(392, 0.12, 'triangle', 0.05, 0); tone(523, 0.2, 'triangle', 0.05, 0.11); },
    cardFlip: function () { tone(920, 0.035, 'triangle', 0.038, 0, 340); tone(520, 0.04, 'sine', 0.028, 0.025, 760); },
    chipClink: function () { tone(2400, 0.045, 'sine', 0.04, 0, 2900); tone(3120, 0.06, 'triangle', 0.035, 0.04, 2700); },
    stampSlam: function () { tone(115, 0.11, 'sawtooth', 0.08, 0, 44); tone(260, 0.05, 'square', 0.035, 0.02, 90); },
    buzzerHorn: function () { tone(185, 0.26, 'sawtooth', 0.075, 0, 178); tone(192, 0.26, 'sawtooth', 0.065, 0, 184); },
    airlock: function () { tone(150, 0.22, 'sawtooth', 0.06, 0, 58); tone(780, 0.16, 'triangle', 0.03, 0.08, 220); },
    diceRattle: function () { [420, 590, 480, 660].forEach(function (f, i) { tone(f, 0.035, 'square', 0.035, i * 0.055, f * 0.72); }); },
    clapper: function () { tone(1280, 0.04, 'square', 0.08, 0, 160); tone(320, 0.07, 'triangle', 0.06, 0.01, 90); },
    fanfare: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, i === 4 ? 0.36 : 0.09, 'triangle', 0.06, i * 0.065); }); },
  };

  function injectStyle(id, css) {
    if (!id || document.getElementById(id)) return;
    var st = document.createElement('style');
    st.id = id;
    st.textContent = css;
    var themeEl = document.getElementById('prThemeStyle');
    if (themeEl && themeEl.parentNode) {
      themeEl.parentNode.insertBefore(st, themeEl);
    } else {
      document.head.appendChild(st);
    }
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var toastEl = document.getElementById('prToast');
  var toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }
  function copyText(txt, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(msg || 'Скопировано!'); }).catch(function () { fbCopy(txt, msg); });
    } else fbCopy(txt, msg);
  }
  function fbCopy(txt, msg) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(msg || 'Скопировано!'); } catch (e) {}
    document.body.removeChild(ta);
  }

  var apiBase = '/api/games/' + encodeURIComponent(BOOT.gameId) + '/rooms/' + encodeURIComponent(BOOT.roomId);
  var inviteUrl = window.location.origin + '/games/' + BOOT.gameId + '/room/' + BOOT.roomId;
  var shortCode = BOOT.shortCode || (BOOT.roomId && BOOT.roomId.indexOf('-') !== -1 ? BOOT.roomId.split('-').slice(1).join('-') : BOOT.roomId);
  var clockOffsetMs = 0;
  var lastSnap = null;
  var renderers = {};
  var customListeners = {};
  var lastChatCount = -1;
  var unreadCount = 0;
  var migrating = false;
  var switchingGame = false;

  // ── Выдвижная шторка Экипажа и Чата ──
  function isDockedChat() {
    return document.body.getAttribute('data-layout') === 'studio_chat' && window.innerWidth >= 1041;
  }
  function isDrawerOpen() {
    return isDockedChat() || document.body.classList.contains('pr-drawer-open');
  }
  function syncUnreadBadge() {
    var dot = document.getElementById('prUnreadDot');
    var chatBtn = document.getElementById('prChatBtn');
    if (dot) {
      dot.textContent = unreadCount > 9 ? '9+' : (unreadCount > 0 ? String(unreadCount) : '');
      dot.classList.toggle('on', unreadCount > 0);
    }
    if (chatBtn) chatBtn.classList.toggle('has-unread', unreadCount > 0);
  }
  function openDrawer(focusChat) {
    unreadCount = 0;
    syncUnreadBadge();
    var pop = document.getElementById('prQuickReactPop');
    if (pop) pop.classList.remove('open');
    if (!isDockedChat()) {
      document.body.classList.add('pr-drawer-open');
    }
    var cEl = document.getElementById('prChatLog');
    if (cEl) cEl.scrollTop = cEl.scrollHeight;
    if (focusChat) {
      var inp = document.getElementById('prChatInput');
      if (inp) setTimeout(function () { inp.focus(); }, 120);
    }
  }
  function closeDrawer() {
    document.body.classList.remove('pr-drawer-open');
  }
  function toggleDrawer(focusChat) {
    if (isDockedChat()) {
      if (focusChat) {
        var inp = document.getElementById('prChatInput');
        if (inp) inp.focus();
      }
      return;
    }
    if (document.body.classList.contains('pr-drawer-open')) closeDrawer();
    else openDrawer(focusChat);
  }

  function req(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || ('Ошибка ' + r.status));
        return d;
      });
    });
  }

  function act(action, payload) {
    return req(apiBase + '/action', {
      playerId: playerId,
      action: action,
      payload: payload || {},
    }).then(function (d) {
      if (d && d.snapshot) applySnapshot(d.snapshot);
      return d;
    }).catch(function (err) {
      SFX.buzz();
      toast(err.message);
      throw err;
    });
  }

  function joinRoom() {
    return req(apiBase + '/join', {
      playerId: playerId,
      name: playerName,
      avatar: playerAvatar,
      color: playerColor,
    }).then(function (d) {
      if (d && d.snapshot) applySnapshot(d.snapshot);
    }).catch(function (err) {
      toast(err.message);
    });
  }

  function timeLeftSec(endsAtMs) {
    if (!endsAtMs) return 0;
    return Math.max(0, Math.ceil((endsAtMs - (Date.now() + clockOffsetMs)) / 1000));
  }

  function fmtTimer(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m > 0 ? (m + ':' + String(s).padStart(2, '0')) : (s + 'с');
  }

  function spawnFloatReaction(r) {
    var layer = document.getElementById('prFxLayer');
    if (!layer) return;
    var el = document.createElement('div');
    el.className = 'pr-float-em';
    el.style.left = (12 + Math.random() * 72).toFixed(1) + 'vw';
    el.innerHTML = '<span>' + esc(r.emoji) + '</span><small style="border:1px solid ' + esc(r.color || '#38bdf8') + '">' + esc(r.playerName) + '</small>';
    layer.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2200);
  }

  function copyInvite() {
    copyText(inviteUrl, 'Ссылка на комнату ' + BOOT.roomId + ' скопирована!');
  }

  function inviteBarHtml() {
    return '';
  }
  function bindInviteButtons(root) {
    if (!root) return;
    root.querySelectorAll('[data-copy-invite]').forEach(function (btn) {
      if (btn.getAttribute('data-bound-invite')) return;
      btn.setAttribute('data-bound-invite', '1');
      btn.addEventListener('click', function () {
        SFX.click();
        if (btn.getAttribute('data-copy-invite') === 'discord') {
          copyText(BOOT.meta.emoji + ' Залетай в «' + BOOT.meta.title + '» (комната ' + BOOT.roomId + ')!\n' + inviteUrl, 'Приглашение для Discord скопировано!');
        } else {
          copyText(inviteUrl, 'Ссылка на комнату скопирована!');
        }
      });
    });
  }

  // Expose unified API for game-specific UI modules
  window.PARTY_API = {
    boot: BOOT,
    esc: esc,
    act: act,
    toast: toast,
    sfx: SFX,
    injectStyle: injectStyle,
    timeLeftSec: timeLeftSec,
    fmtTimer: fmtTimer,
    copyText: copyText,
    copyInvite: copyInvite,
    inviteUrl: inviteUrl,
    inviteBarHtml: inviteBarHtml,
    inviteStripHtml: inviteBarHtml,
    bindInviteButtons: bindInviteButtons,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    toggleDrawer: toggleDrawer,
    openSwitchModal: function () { openSwitchModal(); },
    me: function () { return { playerId: playerId, name: playerName, avatar: playerAvatar, color: playerColor }; },
    getSnap: function () { return lastSnap; },
    registerRenderer: function (gameId, impl) {
      renderers[gameId] = impl;
      if (lastSnap && lastSnap.gameId === gameId) renderMain(lastSnap);
    },
    onCustomEvent: function (evName, fn) {
      if (!customListeners[evName]) customListeners[evName] = [];
      customListeners[evName].push(fn);
    },
  };

  var SVG_VOL_ON = '<svg class="pr-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  var SVG_VOL_OFF = '<svg class="pr-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  var SVG_USER = '<svg class="pr-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

  function updateHeaderProfile() {
    var pBtn = document.getElementById('prProfileBtn');
    if (pBtn) {
      pBtn.innerHTML =
        '<span class="pr-prof-dot" style="background:' + esc(playerColor) + '" aria-hidden="true"></span>' +
        SVG_USER +
        '<span class="pr-chip-lbl">' + esc(playerName) + '</span>';
    }
    var sBtn = document.getElementById('prSoundBtn');
    if (sBtn) {
      sBtn.innerHTML = soundOn ? SVG_VOL_ON : SVG_VOL_OFF;
      sBtn.title = soundOn ? 'Звук включён' : 'Звук выключен';
      sBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    }
  }
  updateHeaderProfile();

  // Render drawer roster + chat sync
  function renderSidebar(snap) {
    var totalPlayers = snap.players ? snap.players.length : 0;
    var countEl = document.getElementById('prRosterCount');
    if (countEl) countEl.textContent = String(totalPlayers);
    var hudCountEl = document.getElementById('prPlayerCount');
    if (hudCountEl) hudCountEl.textContent = String(totalPlayers);

    var rEl = document.getElementById('prRoster');
    if (rEl && snap.players) {
      rEl.innerHTML = snap.players.map(function (p) {
        var isMe = p.playerId === playerId;
        return '<div class="pr-roster-item' + (isMe ? ' me' : '') + (p.connected ? '' : ' off') + '">' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (p.isHost ? '<span class="pr-roster-host">ХОСТ</span>' : '') + esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
          '<span style="font-size:10px;color:' + (p.connected ? '#34d399' : '#64748b') + '">' + (p.connected ? '●' : '○') + '</span>' +
        '</div>';
      }).join('');
    }
    var cEl = document.getElementById('prChatLog');
    if (cEl && snap.chat) {
      var atBottom = cEl.scrollHeight - cEl.scrollTop - cEl.clientHeight < 48;
      var newLen = snap.chat.length;
      if (lastChatCount >= 0 && newLen > lastChatCount && !isDrawerOpen()) {
        unreadCount += (newLen - lastChatCount);
        syncUnreadBadge();
      }
      cEl.innerHTML = newLen
        ? snap.chat.map(function (m) {
            if (m.kind !== 'chat') {
              return '<div class="pr-msg ' + esc(m.kind) + '">' + esc(m.text) + '</div>';
            }
            return '<div class="pr-msg"><b style="color:' + esc(m.color) + '">' + esc(m.avatar) + ' ' + esc(m.playerName) + ':</b> ' + esc(m.text) + '</div>';
          }).join('')
        : '<div style="opacity:0.6;text-align:center;margin-top:24px">Чат комнаты пуст — напиши привет!</div>';
      if (atBottom || newLen !== lastChatCount) {
        cEl.scrollTop = cEl.scrollHeight;
      }
      lastChatCount = newLen;
    }
  }

  function renderMain(snap) {
    var root = document.getElementById('prGameRoot');
    if (!root) return;
    var impl = renderers[snap.gameId];
    if (impl && impl.render) {
      impl.render(root, snap);
      bindInviteButtons(root);
    }
  }

  function applySnapshot(snap) {
    if (!snap) return;
    if (snap.switchedTo && snap.switchedTo.url) {
      migrateToRoom(snap.switchedTo);
      return;
    }
    if (snap.serverNowMs) clockOffsetMs = snap.serverNowMs - Date.now();
    var g = snap.game || {};
    document.body.dataset.phase = String(g.phase || g.street || 'lobby');
    lastSnap = snap;
    syncHostAffordance(snap);
    renderSidebar(snap);
    renderMain(snap);
  }

  // 1-second local countdown refresh for timer badges inside games
  setInterval(function () {
    if (!lastSnap) return;
    document.querySelectorAll('[data-countdown-ms]').forEach(function (el) {
      var ms = Number(el.getAttribute('data-countdown-ms'));
      if (!ms) return;
      var sec = timeLeftSec(ms);
      el.textContent = '⏱ ' + fmtTimer(sec);
      el.classList.toggle('warn', sec <= 15 && sec > 5);
      el.classList.toggle('danger', sec <= 5 && sec > 0);
    });
    var impl = renderers[lastSnap.gameId];
    if (impl && impl.onTick) impl.onTick(document.getElementById('prGameRoot'), lastSnap);
  }, 500);

  // Header & Drawer controls
  var codeBtn = document.getElementById('prCodeBtn');
  var invitePop = document.getElementById('prInvitePop');
  var invCopyLink = document.getElementById('prInvCopyLink');
  var invCopyCode = document.getElementById('prInvCopyCode');
  function closeInvitePop() {
    if (invitePop) invitePop.classList.remove('open');
    if (codeBtn) codeBtn.setAttribute('aria-expanded', 'false');
  }
  if (codeBtn && invitePop) {
    codeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      SFX.click();
      if (qReactPop) qReactPop.classList.remove('open');
      var willOpen = !invitePop.classList.contains('open');
      invitePop.classList.toggle('open', willOpen);
      codeBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) {
      if (!invitePop.classList.contains('open')) return;
      if (!invitePop.contains(e.target) && !codeBtn.contains(e.target)) {
        closeInvitePop();
      }
    });
  } else if (codeBtn) {
    codeBtn.addEventListener('click', function () { SFX.click(); copyInvite(); });
  }
  if (invCopyLink) invCopyLink.addEventListener('click', function () {
    SFX.click();
    copyText(window.location.href, 'Ссылка-приглашение скопирована');
    closeInvitePop();
  });
  if (invCopyCode) invCopyCode.addEventListener('click', function () {
    SFX.click();
    copyText(shortCode, 'Код ' + shortCode + ' скопирован — друг может ввести его на /games');
    closeInvitePop();
  });

  // Universal Party Lobby: Host Game Switcher modal + smart RU/EN search
  var swBtn = document.getElementById('prSwitchGameBtn');
  var swModal = document.getElementById('prSwitchModal');
  var swClose = document.getElementById('prSwitchClose');
  var swSearch = document.getElementById('prSwitchSearch');
  var swGrid = document.getElementById('prSwitchGrid');
  var swRoleNote = document.getElementById('prSwitchRoleNote');
  var SW_EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
  var SW_RU = "йцукенгшщзхъфывапролджэячсмитьбю";
  var SW_TR = { 'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya' };
  function swFlip(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var ei = SW_EN.indexOf(ch);
      if (ei >= 0) { out += SW_RU.charAt(ei); continue; }
      var ri = SW_RU.indexOf(ch);
      if (ri >= 0) { out += SW_EN.charAt(ri); continue; }
      out += ch;
    }
    return out;
  }
  function swLat(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      out += (SW_TR[c] !== undefined ? SW_TR[c] : c);
    }
    return out;
  }
  function swNorm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var switchList = (BOOT.switchGames || []).map(function (g) {
    var hay = swNorm(g.id + ' ' + g.title + ' ' + g.subtitle + ' ' + g.badge + ' ' + g.players);
    return {
      id: g.id,
      title: g.title,
      subtitle: g.subtitle,
      badge: g.badge,
      accent: g.accent,
      players: g.players,
      duration: g.duration,
      _norm: hay,
      _lat: swLat(hay),
    };
  });
  function swMatches(item, rawQ) {
    if (!rawQ) return true;
    var variants = [swNorm(rawQ)];
    var fl = swNorm(swFlip(rawQ.toLowerCase()));
    if (fl && variants.indexOf(fl) === -1) variants.push(fl);
    for (var v = 0; v < variants.length; v++) {
      var qv = variants[v];
      if (!qv) continue;
      var qLat = swLat(qv);
      if (item._norm.indexOf(qv) !== -1 || (qLat.length >= 2 && item._lat.indexOf(qLat) !== -1)) return true;
      var toks = qv.split(' ').filter(Boolean);
      if (!toks.length) continue;
      var ok = true;
      for (var t = 0; t < toks.length; t++) {
        var tk = toks[t];
        var tkLat = swLat(tk);
        if (item._norm.indexOf(tk) === -1 && !(tkLat.length >= 2 && item._lat.indexOf(tkLat) !== -1)) {
          ok = false;
          break;
        }
      }
      if (ok) return true;
    }
    return false;
  }
  function isMeHost() {
    return !!(lastSnap && lastSnap.hostId === playerId);
  }
  function getHostName() {
    if (!lastSnap || !lastSnap.players) return '';
    for (var i = 0; i < lastSnap.players.length; i++) {
      if (lastSnap.players[i].playerId === lastSnap.hostId) return lastSnap.players[i].name || '';
    }
    return '';
  }
  function syncHostAffordance(snap) {
    var hostNow = !!(snap && snap.hostId === playerId);
    if (swBtn) swBtn.classList.toggle('is-host', hostNow);
    if (swModal && swModal.classList.contains('open')) renderSwitchGrid();
  }
  function closeSwitchModal() {
    if (swModal) swModal.classList.remove('open');
    if (swBtn) swBtn.setAttribute('aria-expanded', 'false');
  }
  function renderSwitchGrid() {
    if (!swGrid) return;
    var hostNow = isMeHost();
    if (swRoleNote) {
      swRoleNote.classList.toggle('is-host', hostNow);
      if (hostNow) {
        swRoleNote.textContent = 'Ты хост — нажми на любую игру, чтобы мгновенно перенести всю комнату.';
      } else {
        var hName = getHostName();
        swRoleNote.textContent = 'Сменить игру для всей комнаты может хост' + (hName ? (' (сейчас хост: ' + hName + ')') : '') + '.';
      }
    }
    swGrid.classList.toggle('is-readonly', !hostNow);
    var q = swSearch ? swSearch.value.trim() : '';
    var items = switchList.filter(function (g) { return swMatches(g, q); });
    if (!items.length) {
      swGrid.innerHTML = '<div class="pr-switch-empty">По запросу «' + esc(q) + '» игр не найдено.</div>';
      return;
    }
    swGrid.innerHTML = items.map(function (g) {
      var isCur = g.id === BOOT.gameId;
      return '<button type="button" class="pr-sw-card' + (isCur ? ' is-current' : '') + '" data-switch-game="' + esc(g.id) + '" style="--g-ac:' + esc(g.accent) + '"' + (isCur || switchingGame ? ' disabled' : '') + '>' +
        '<div>' +
          '<div class="pr-sw-top">' +
            '<span class="pr-sw-title-wrap"><span class="pr-sw-dot" aria-hidden="true"></span><span class="pr-sw-title">' + esc(g.title) + '</span></span>' +
            '<span class="pr-sw-tag">' + (isCur ? 'Текущая' : esc(g.badge)) + '</span>' +
          '</div>' +
          '<div class="pr-sw-sub">' + esc(g.subtitle) + '</div>' +
        '</div>' +
        '<div class="pr-sw-meta"><span>' + esc(g.players) + '</span><span>' + esc(g.duration) + '</span></div>' +
      '</button>';
    }).join('');
  }
  function openSwitchModal() {
    if (!swModal) return;
    closeInvitePop();
    if (qReactPop) qReactPop.classList.remove('open');
    swModal.classList.add('open');
    if (swBtn) swBtn.setAttribute('aria-expanded', 'true');
    if (swSearch) swSearch.value = '';
    renderSwitchGrid();
    if (swSearch && window.innerWidth > 720) {
      setTimeout(function () { swSearch.focus(); }, 60);
    }
  }
  function migrateToRoom(target) {
    if (migrating || !target || !target.url) return;
    migrating = true;
    closeSwitchModal();
    closeInvitePop();
    SFX.pop();
    toast('Хост сменил игру → ' + (target.title || target.gameId));
    setTimeout(function () {
      window.location.href = target.url;
    }, 220);
  }
  if (swBtn) swBtn.addEventListener('click', function () { SFX.click(); openSwitchModal(); });
  if (swClose) swClose.addEventListener('click', function () { SFX.click(); closeSwitchModal(); });
  if (swModal) swModal.addEventListener('click', function (e) { if (e.target === swModal) closeSwitchModal(); });
  if (swSearch) swSearch.addEventListener('input', renderSwitchGrid);
  if (swGrid) swGrid.addEventListener('click', function (e) {
    var card = e.target && e.target.closest ? e.target.closest('[data-switch-game]') : null;
    if (!card || card.disabled) return;
    var targetId = card.getAttribute('data-switch-game');
    if (!targetId || targetId === BOOT.gameId) return;
    if (!isMeHost()) {
      SFX.buzz();
      toast('Сменить игру для всей комнаты может только хост');
      return;
    }
    if (switchingGame || migrating) return;
    switchingGame = true;
    SFX.click();
    var tag = card.querySelector('.pr-sw-tag');
    if (tag) tag.textContent = 'Переключаем…';
    swGrid.querySelectorAll('[data-switch-game]').forEach(function (el) { el.disabled = true; });
    req(apiBase + '/switch-game', { playerId: playerId, targetGameId: targetId })
      .then(function (res) {
        if (res && res.url) migrateToRoom(res);
      })
      .catch(function (err) {
        switchingGame = false;
        SFX.buzz();
        toast(err && err.message ? err.message : 'Не удалось переключить игру');
        renderSwitchGrid();
      });
  });

  if (window.location.search && window.location.search.indexOf('lobby=1') !== -1) {
    if (window.history && history.replaceState) {
      try { history.replaceState(null, '', window.location.pathname); } catch (e) {}
    }
    if (swBtn) swBtn.classList.add('pulse');
    setTimeout(function () {
      toast('Общее лобби готово — делись кодом ' + shortCode + ' или выбери игру сверху');
    }, 320);
  }

  var chatBtn = document.getElementById('prChatBtn');
  if (chatBtn) chatBtn.addEventListener('click', function () { SFX.click(); toggleDrawer(isDockedChat()); });
  var drawerClose = document.getElementById('prDrawerClose');
  if (drawerClose) drawerClose.addEventListener('click', function () { SFX.click(); closeDrawer(); });
  var drawerBackdrop = document.getElementById('prDrawerBackdrop');
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', function () { closeDrawer(); });

  var soundBtn = document.getElementById('prSoundBtn');
  if (soundBtn) soundBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    localStorage.setItem(LS_SND, soundOn ? '1' : '0');
    updateHeaderProfile();
    if (soundOn) SFX.click();
  });

  // Topbar quick reactions popover
  var qReactBtn = document.getElementById('prQuickReactBtn');
  var qReactPop = document.getElementById('prQuickReactPop');
  if (qReactBtn && qReactPop) {
    qReactBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      SFX.click();
      qReactPop.classList.toggle('open');
    });
    document.addEventListener('click', function (e) {
      if (!qReactPop.classList.contains('open')) return;
      if (!qReactPop.contains(e.target) && !qReactBtn.contains(e.target)) {
        qReactPop.classList.remove('open');
      }
    });
  }

  // Profile modal
  var pModal = document.getElementById('prProfileModal');
  function openProfileModal() {
    if (!pModal) return;
    pModal.classList.add('open');
    var nickInp = document.getElementById('prNickInp');
    if (nickInp) nickInp.value = playerName;
    pModal.querySelectorAll('[data-av]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-av') === playerAvatar);
    });
    pModal.querySelectorAll('[data-col]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-col') === playerColor);
    });
  }
  var profBtn = document.getElementById('prProfileBtn');
  if (profBtn) profBtn.addEventListener('click', function () { SFX.click(); openProfileModal(); });
  var profClose = document.getElementById('prProfileClose');
  if (profClose && pModal) profClose.addEventListener('click', function () { pModal.classList.remove('open'); });
  if (pModal) {
    pModal.addEventListener('click', function (e) { if (e.target === pModal) pModal.classList.remove('open'); });
    pModal.querySelectorAll('[data-av]').forEach(function (b) {
      b.addEventListener('click', function () {
        SFX.click();
        playerAvatar = b.getAttribute('data-av');
        pModal.querySelectorAll('[data-av]').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    pModal.querySelectorAll('[data-col]').forEach(function (b) {
      b.addEventListener('click', function () {
        SFX.click();
        playerColor = b.getAttribute('data-col');
        pModal.querySelectorAll('[data-col]').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
  }
  var profSave = document.getElementById('prProfileSave');
  if (profSave) profSave.addEventListener('click', function () {
    var nickInp = document.getElementById('prNickInp');
    var val = (nickInp && nickInp.value || '').trim().slice(0, 22);
    if (val) playerName = val;
    localStorage.setItem(LS_NAME, playerName);
    localStorage.setItem(LS_AV, playerAvatar);
    localStorage.setItem(LS_COL, playerColor);
    updateHeaderProfile();
    if (pModal) pModal.classList.remove('open');
    SFX.pop();
    joinRoom();
  });

  // Escape closes overlays cleanly
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (swModal && swModal.classList.contains('open')) {
      closeSwitchModal();
      return;
    }
    if (invitePop && invitePop.classList.contains('open')) {
      closeInvitePop();
      return;
    }
    if (pModal && pModal.classList.contains('open')) {
      pModal.classList.remove('open');
      return;
    }
    if (qReactPop && qReactPop.classList.contains('open')) {
      qReactPop.classList.remove('open');
      return;
    }
    if (document.body.classList.contains('pr-drawer-open')) {
      closeDrawer();
    }
  });

  // Chat submit
  var chatForm = document.getElementById('prChatForm');
  if (chatForm) chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = document.getElementById('prChatInput');
    var txt = (inp && inp.value || '').trim();
    if (!txt) return;
    inp.value = '';
    req(apiBase + '/chat', { playerId: playerId, text: txt }).catch(function (err) { toast(err.message); });
  });

  // Reactions (both drawer strip & quick floating popover)
  document.querySelectorAll('[data-pr-react]').forEach(function (b) {
    b.addEventListener('click', function () {
      var em = b.getAttribute('data-pr-react');
      if (!em) return;
      if (qReactPop) qReactPop.classList.remove('open');
      req(apiBase + '/react', { playerId: playerId, emoji: em }).catch(function () {});
    });
  });

  // Boot SSE & join room
  function connectSse() {
    var es = new EventSource(apiBase + '/events?playerId=' + encodeURIComponent(playerId));
    es.addEventListener('init', function (e) { try { applySnapshot(JSON.parse(e.data)); } catch (err) {} });
    es.addEventListener('state', function (e) { try { applySnapshot(JSON.parse(e.data)); } catch (err) {} });
    es.addEventListener('room_switched', function (e) {
      try {
        var target = JSON.parse(e.data);
        migrateToRoom(target);
      } catch (err) {}
    });
    es.addEventListener('reaction', function (e) {
      try {
        var r = JSON.parse(e.data);
        SFX.pop();
        spawnFloatReaction(r);
      } catch (err) {}
    });
    ['draw_stroke', 'draw_clear_reload', 'bomb_typing', 'karaoke_energy'].forEach(function (evName) {
      es.addEventListener(evName, function (e) {
        try {
          var d = JSON.parse(e.data);
          (customListeners[evName] || []).forEach(function (fn) { fn(d); });
        } catch (err) {}
      });
    });
  }

  joinRoom().then(connectSse);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();
`;

export function renderPartyRoomPage(options: {
  gameId: PartyGameId;
  roomId: string;
  gameClientScript: string;
  publicBaseUrl?: string | null;
}): string {
  const meta = PARTY_GAMES_BY_ID.get(options.gameId);
  if (!meta) throw new Error(`Unknown gameId: ${options.gameId}`);
  const theme = getGameTheme(options.gameId);
  const title = `${meta.emoji} ${meta.title} · Комната ${options.roomId}`;
  const desc = `${meta.tagline} Подключайся к комнате ${options.roomId} по ссылке — без регистрации!`;
  const ogUrl = options.publicBaseUrl
    ? `${options.publicBaseUrl.replace(/\/$/, '')}/games/${options.gameId}/room/${options.roomId}`
    : '';

  const shortCode = options.roomId.includes('-')
    ? options.roomId.split('-').slice(1).join('-')
    : options.roomId;
  const switchGames = [...PARTY_GAMES_BY_ID.values()].map((g) => ({
    id: g.id,
    title: g.title,
    subtitle: g.subtitle,
    badge: g.badge,
    accent: g.accent,
    players: g.players,
    duration: g.duration,
  }));

  const bootPayload = JSON.stringify({
    gameId: options.gameId,
    roomId: options.roomId,
    shortCode,
    meta,
    switchGames,
    avatars: PARTY_AVATARS,
    colors: PARTY_COLORS,
    reactions: PARTY_REACTIONS,
    credit: SERVER_CREDIT,
  }).replaceAll('<', '\\u003c');

  const avPicker = PARTY_AVATARS.map(
    (a) => `<button type="button" class="pr-av-pick" data-av="${a}">${a}</button>`,
  ).join('');
  const colPicker = PARTY_COLORS.map(
    (c) => `<button type="button" class="drw-col" data-col="${c}" style="background:${c}"></button>`,
  ).join('');
  const reactBtns = PARTY_REACTIONS.map(
    (em) => `<button type="button" class="pr-react-btn" data-pr-react="${em}">${em}</button>`,
  ).join('');
  const shellSvg = (paths: string, size = 15): string =>
    `<svg class="pr-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const icoArrowLeft = shellSvg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 14);
  const icoLink = shellSvg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', 13);
  const icoUsers = shellSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a3.5 3.5 0 0 1 0 6.75"/>', 14);
  const icoChat = shellSvg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', 14);
  const icoSparkles = shellSvg('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>', 15);
  const icoVolume = shellSvg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>', 15);
  const icoUser = shellSvg('<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', 14);
  const icoNote = shellSvg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 14);
  const icoChevronDown = shellSvg('<polyline points="6 9 12 15 18 9"/>', 13);
  const icoCopy = shellSvg('<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', 13);
  const icoSearch = shellSvg('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 14);
  const icoClose = shellSvg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 14);
  const icoSwitch = shellSvg('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>', 15);
  const codeHintText =
    shortCode.length === 4
      ? 'Друг может ввести эти 4 символа на <code>/games</code> или перейти по ссылке'
      : 'Друг может ввести этот код на <code>/games</code> или перейти по ссылке';

  const drawerHeading =
    options.gameId === 'draw' ? `${icoNote}<span>Блокнот угадывания</span>` : `${icoUsers}<span>Игроки и чат</span>`;
  const chatPlaceholder = options.gameId === 'draw' ? 'Пиши догадку...' : 'Написать в чат...';

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="${theme.colorScheme}">
<title>${escape(title)}</title>
<meta name="description" content="${escape(desc)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(desc)}">
${ogUrl ? `<meta property="og:url" content="${escape(ogUrl)}">` : ''}
<meta name="theme-color" content="${theme.themeColor}">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<style id="prBaseStyle">${PARTY_ROOM_CSS}</style>
<style id="prThemeStyle">${theme.css}</style>
</head>
<body data-game="${meta.id}" data-scheme="${theme.colorScheme}" data-layout="${theme.layout}" style="--ac:${meta.accent};--ac2:${meta.accent2}">
<div class="pr-bg" aria-hidden="true"></div>
<canvas id="prWorldCanvas" aria-hidden="true"></canvas>
<div class="pr-scene" aria-hidden="true">${theme.sceneHtml}</div>
<div class="pr-fx-layer" id="prFxLayer" aria-hidden="true"></div>

<header class="pr-top">
  <div class="pr-top-l">
    <a class="pr-chip pr-back-pill" href="/games">${icoArrowLeft}<span class="pr-chip-lbl">Игры</span></a>
    <button type="button" class="pr-title-pill pr-switch-btn" id="prSwitchGameBtn" title="Сменить игру для всей комнаты (Хост)" aria-haspopup="dialog" aria-expanded="false"><span class="pr-title-dot" aria-hidden="true"></span><span class="pr-title-name">${escape(meta.title)}</span><span class="pr-switch-chev" id="prSwitchChev" aria-hidden="true">${icoChevronDown}</span></button>
    <div class="pr-invite-wrap">
      <button type="button" class="pr-code-pill" id="prCodeBtn" title="Код комнаты и ссылка-приглашение" aria-haspopup="true" aria-expanded="false"><span>#${escape(options.roomId)}</span>${icoLink}</button>
      <div class="pr-invite-pop" id="prInvitePop" role="dialog" aria-label="Пригласить в комнату">
        <div class="pr-inv-code-box">
          <span class="pr-inv-lbl">Код комнаты</span>
          <div class="pr-inv-short" id="prInvShort">${escape(shortCode)}</div>
          <div class="pr-inv-full">Полный код: <code>${escape(options.roomId)}</code></div>
          <p class="pr-inv-hint">${codeHintText}</p>
        </div>
        <div class="pr-inv-btns">
          <button type="button" class="p-btn p-btn-primary p-btn-sm pr-inv-btn" id="prInvCopyLink">${icoLink}<span>Копировать ссылку</span></button>
          <button type="button" class="p-btn p-btn-ghost p-btn-sm pr-inv-btn" id="prInvCopyCode">${icoCopy}<span>Копировать код</span></button>
        </div>
      </div>
    </div>
  </div>
  <div class="pr-top-r">
    <button type="button" class="pr-chip pr-chat-pill pr-crew-pill" id="prChatBtn" title="Открыть игроков и чат комнаты">${icoUsers}<span class="pr-chip-lbl">Игроки</span><span class="pr-crew-sep" aria-hidden="true">·</span><span class="pr-crew-num" id="prPlayerCount">0</span><span class="pr-pill-div" aria-hidden="true"></span>${icoChat}<span class="pr-chip-lbl">Чат</span><span class="pr-unread-dot" id="prUnreadDot" aria-hidden="true"></span></button>
    <div class="pr-quick-react-wrap">
      <button type="button" class="pr-chip pr-quick-react-btn" id="prQuickReactBtn" title="Отправить быструю реакцию" aria-label="Реакции">${icoSparkles}</button>
      <div class="pr-quick-react-pop" id="prQuickReactPop">${reactBtns}</div>
    </div>
    <button type="button" class="pr-chip pr-profile-pill" id="prProfileBtn" title="Профиль игрока">${icoUser}<span class="pr-chip-lbl">Игрок</span></button>
    <button type="button" class="pr-chip pr-sound-pill" id="prSoundBtn" title="Звук" aria-label="Звук">${icoVolume}</button>
  </div>
</header>

<div class="pr-layout">
  <div class="pr-stage">
    <header class="pr-masthead" aria-label="${escape(meta.title)}">${theme.mastheadHtml}</header>
    <main class="pr-main" id="prGameRoot">
      <div class="p-card" style="text-align:center;padding:42px 20px">Подключение к комнате ${escape(options.roomId)}...</div>
    </main>
  </div>

  <div class="pr-drawer-backdrop" id="prDrawerBackdrop" aria-hidden="true"></div>
  <aside class="pr-drawer" id="prDrawer" aria-label="Экипаж и чат комнаты">
    <div class="pr-drawer-head">
      <span class="pr-drawer-title">${drawerHeading}</span>
      <div class="pr-drawer-head-r">
        <span class="pr-drawer-live">LIVE</span>
        <button type="button" class="p-btn p-btn-ghost p-btn-sm pr-drawer-close" id="prDrawerClose" aria-label="Закрыть панель">✕</button>
      </div>
    </div>

    <section class="pr-drawer-roster-sec">
      <span class="p-label pr-drawer-lbl">${icoUsers}<span>Игроки (<span id="prRosterCount">0</span>)</span></span>
      <div class="pr-roster-list" id="prRoster"></div>
    </section>

    <section class="pr-drawer-chat-sec">
      <span class="p-label pr-drawer-lbl">${icoChat}<span>Чат комнаты</span></span>
      <div class="pr-chat-log" id="prChatLog"></div>
      <form class="pr-chat-form" id="prChatForm">
        <input class="p-input" id="prChatInput" placeholder="${chatPlaceholder}" maxlength="180" autocomplete="off">
        <button type="submit" class="p-btn p-btn-primary p-btn-sm" aria-label="Отправить">→</button>
      </form>
      <div class="pr-react-strip" id="prReacts">${reactBtns}</div>
    </section>
  </aside>
</div>

<div class="pr-modal-bg" id="prProfileModal" role="dialog" aria-modal="true">
  <div class="pr-modal">
    <div class="p-between"><h3 class="p-h2">Твой профиль в комнате</h3><button type="button" class="p-btn p-btn-ghost p-btn-sm" id="prProfileClose">✕</button></div>
    <div>
      <label class="p-label" for="prNickInp">Никнейм</label>
      <input class="p-input" id="prNickInp" maxlength="22" placeholder="Твой ник">
    </div>
    <div>
      <span class="p-label">Аватар</span>
      <div class="pr-av-grid">${avPicker}</div>
    </div>
    <div>
      <span class="p-label">Цвет</span>
      <div class="drw-tools">${colPicker}</div>
    </div>
    <button type="button" class="p-btn p-btn-primary" id="prProfileSave">Сохранить</button>
  </div>
</div>

<div class="pr-modal-bg" id="prSwitchModal" role="dialog" aria-modal="true" aria-labelledby="prSwitchTitle">
  <div class="pr-modal pr-switch-modal">
    <div class="pr-switch-head">
      <div class="pr-switch-head-l">
        <span class="pr-switch-ico" aria-hidden="true">${icoSwitch}</span>
        <div>
          <h3 class="p-h2" id="prSwitchTitle">Сменить игру для всей комнаты</h3>
          <p class="pr-switch-sub">Все игроки автоматически перейдут в новую игру с сохранением кода ${escape(shortCode)}</p>
        </div>
      </div>
      <button type="button" class="p-btn p-btn-ghost p-btn-sm" id="prSwitchClose" aria-label="Закрыть">${icoClose}</button>
    </div>
    <div class="pr-switch-role-note" id="prSwitchRoleNote"></div>
    <div class="pr-switch-search-wrap">
      <span class="pr-switch-search-ico" aria-hidden="true">${icoSearch}</span>
      <input class="p-input pr-switch-search" id="prSwitchSearch" type="search" placeholder="Найти игру (мафия, бункер, karaoke, uno)…" autocomplete="off" aria-label="Поиск игры">
    </div>
    <div class="pr-switch-grid" id="prSwitchGrid"></div>
  </div>
</div>

<div class="pr-toast" id="prToast" role="status"></div>

<script id="partyBoot" type="application/json">${bootPayload}</script>
<script>${PARTY_SHELL_SCRIPT}</script>
<script>${WORLD_CANVAS_SCRIPT}</script>
<script>${options.gameClientScript}</script>
</body>
</html>`;
}
