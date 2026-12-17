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

export const PARTY_ROOM_CSS = `
:root {
  --bg: #070b17;
  --panel: rgba(13, 20, 39, 0.84);
  --panel-hi: rgba(20, 30, 56, 0.9);
  --line: rgba(255, 255, 255, 0.12);
  --ink: #f4f7ff;
  --muted: #9eb2cf;
  --ac: #38bdf8;
  --ac2: #a855f7;
  --green: #34d399;
  --red: #ff4d6d;
  --gold: #facc15;
  --display: 'Unbounded', 'Inter', sans-serif;
  --body: 'Inter', system-ui, sans-serif;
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

/* ── Динамичный красочный фон комнаты ── */
.pr-bg {
  position: fixed; inset: 0; z-index: 0; pointer-events: none;
  background:
    radial-gradient(60% 55% at 10% 10%, color-mix(in srgb, var(--ac) 24%, transparent), transparent 65%),
    radial-gradient(55% 55% at 92% 16%, color-mix(in srgb, var(--ac2) 24%, transparent), transparent 65%),
    radial-gradient(60% 55% at 50% 95%, rgba(56, 189, 248, 0.14), transparent 70%),
    #070b17;
  transition: background 0.6s ease;
}
.pr-scene {
  position: fixed; inset: 0; pointer-events: none; z-index: 1; overflow: hidden;
}
@media (prefers-reduced-motion: reduce) {
  .pr-scene *, .pr-scene *::before, .pr-scene *::after { animation: none !important; }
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
  filter: drop-shadow(0 6px 14px rgba(0,0,0,0.5));
}
.pr-float-em small {
  font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px;
  background: rgba(7, 11, 23, 0.85); color: #fff; white-space: nowrap;
}
@keyframes prFloatUp {
  0% { transform: translateY(0) scale(0.6); opacity: 0; }
  15% { transform: translateY(-30px) scale(1.15); opacity: 1; }
  100% { transform: translateY(-360px) scale(0.95); opacity: 0; }
}

/* ── Верхняя полоса комнаты ── */
.pr-top {
  position: sticky; top: 0; z-index: 35;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 10px clamp(12px, 2.4vw, 26px);
  background: rgba(7, 11, 23, 0.82); backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--line);
}
.pr-top-l, .pr-top-r { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pr-title-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 12px; border-radius: 12px;
  background: color-mix(in srgb, var(--ac) 16%, rgba(255,255,255,0.05));
  border: 1px solid color-mix(in srgb, var(--ac) 48%, transparent);
  font-family: var(--display); font-size: 12px; font-weight: 700;
}
.pr-code-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border-radius: 10px; cursor: pointer;
  background: rgba(255,255,255,0.06); border: 1px solid var(--line);
  font-family: var(--mono); font-size: 12px; font-weight: 800; color: #7dd3fc;
}
.pr-code-pill:hover { border-color: var(--ac); background: rgba(56,189,248,0.14); }
.pr-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border-radius: 10px; cursor: pointer;
  background: rgba(255,255,255,0.06); border: 1px solid var(--line);
  font-size: 12px; font-weight: 700; color: #e2ecff;
  transition: transform 0.1s, border-color 0.15s, background 0.15s;
}
.pr-chip:hover { border-color: var(--ac); transform: translateY(-1px); }

/* ── Двухколоночная арена: игра слева, экипаж + чат справа ── */
.pr-layout {
  position: relative; z-index: 5;
  max-width: 1460px; margin: 0 auto;
  padding: 14px clamp(12px, 2vw, 24px) 40px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 310px;
  gap: 16px;
  align-items: start;
}
.pr-main {
  min-width: 0;
  display: flex; flex-direction: column; gap: 14px;
}
.pr-side {
  position: sticky; top: 66px;
  display: flex; flex-direction: column; gap: 12px;
}

/* ── Универсальные компоненты UI для всех 8 игр ── */
.p-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: clamp(14px, 2vw, 20px);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.34);
  backdrop-filter: blur(14px);
}
.p-card-glow {
  border-color: color-mix(in srgb, var(--ac) 52%, rgba(255,255,255,0.14));
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.38), 0 0 28px color-mix(in srgb, var(--ac) 16%, transparent);
}
.p-h1 { margin: 0; font-family: var(--display); font-size: clamp(18px, 2.6vw, 26px); font-weight: 800; letter-spacing: -0.02em; }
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
  transition: transform 0.1s, filter 0.14s, border-color 0.14s, background 0.14s;
}
.p-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
.p-btn:active:not(:disabled) { transform: translateY(1px); }
.p-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.p-btn-primary {
  background: linear-gradient(135deg, var(--ac), var(--ac2));
  color: #061020;
  box-shadow: 0 8px 20px color-mix(in srgb, var(--ac) 32%, transparent);
}
.p-btn-red { background: linear-gradient(135deg, #ff4d6d, #e11d48); color: #fff; }
.p-btn-blue { background: linear-gradient(135deg, #38bdf8, #2563eb); color: #fff; }
.p-btn-green { background: linear-gradient(135deg, #34d399, #059669); color: #052015; }
.p-btn-gold { background: linear-gradient(135deg, #fde047, #f59e0b); color: #1f1202; }
.p-btn-ghost,
.p-btn-sec {
  background: rgba(255,255,255,0.06); border-color: var(--line); color: #e2ecff;
}
.p-btn-ghost:hover:not(:disabled),
.p-btn-sec:hover:not(:disabled) { border-color: var(--ac); background: rgba(255,255,255,0.11); }
.p-btn-sm { padding: 6px 11px; font-size: 11px; border-radius: 9px; }
.p-btn-lg { padding: 13px 22px; font-size: 14px; border-radius: 14px; }

.p-input {
  width: 100%; padding: 10px 13px; border-radius: 11px;
  border: 1.5px solid rgba(255,255,255,0.16);
  background: rgba(5, 10, 22, 0.85); color: #fff;
  font-size: 14px; font-weight: 600; outline: none;
}
.p-input:focus { border-color: var(--ac); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ac) 25%, transparent); }

.p-seg { display: flex; flex-wrap: wrap; gap: 6px; }
.p-seg button {
  padding: 6px 11px; border-radius: 9px; cursor: pointer;
  border: 1.5px solid var(--line); background: rgba(255,255,255,0.05);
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
  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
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

.p-invite-strip {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 12px 14px; border-radius: 14px;
  background: color-mix(in srgb, var(--ac) 12%, rgba(7,11,23,0.8));
  border: 1.5px dashed color-mix(in srgb, var(--ac) 65%, transparent);
}
.p-invite-strip code {
  font-family: var(--mono); font-size: 12px; color: #bae6fd; word-break: break-all;
}

.p-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.p-between { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.p-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.p-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.p-grid-auto { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; }

/* ── Сайдбар: Игроки + Чат + Реакции ── */
.pr-roster-list {
  display: flex; flex-direction: column; gap: 6px;
  max-height: 220px; overflow-y: auto;
}
.pr-roster-item {
  display: flex; align-items: center; gap: 8px;
  padding: 7px 9px; border-radius: 10px;
  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
  font-size: 12px; font-weight: 700;
}
.pr-roster-item.me { border-color: var(--ac); background: color-mix(in srgb, var(--ac) 12%, transparent); }
.pr-roster-item.off { opacity: 0.5; }
.pr-av {
  width: 26px; height: 26px; border-radius: 8px; flex-shrink: 0;
  display: grid; place-items: center; font-size: 14px;
  border: 1.5px solid rgba(255,255,255,0.5);
}

.pr-chat-box { display: flex; flex-direction: column; gap: 8px; }
.pr-chat-log {
  height: 260px; overflow-y: auto;
  display: flex; flex-direction: column; gap: 6px;
  padding: 8px; border-radius: 12px;
  background: rgba(5, 9, 20, 0.72); border: 1px solid rgba(255,255,255,0.08);
  font-size: 12px; line-height: 1.4;
}
.pr-msg { padding: 5px 8px; border-radius: 8px; background: rgba(255,255,255,0.04); overflow-wrap: anywhere; }
.pr-msg.system { background: rgba(56, 189, 248, 0.12); border-left: 3px solid #38bdf8; color: #d8f1ff; }
.pr-msg.guess_ok { background: rgba(52, 211, 153, 0.18); border-left: 3px solid #34d399; color: #bbf7d0; font-weight: 700; }
.pr-msg.guess_close { background: rgba(250, 204, 21, 0.16); border-left: 3px solid #facc15; color: #fef08a; font-weight: 700; }
.pr-chat-form { display: flex; gap: 6px; }
.pr-chat-form input { padding: 8px 10px; font-size: 12px; }

.pr-react-strip {
  display: flex; justify-content: space-between; gap: 4px; flex-wrap: wrap;
}
.pr-react-btn {
  flex: 1; min-width: 30px; height: 32px; border-radius: 9px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.05);
  font-size: 15px; cursor: pointer; transition: transform 0.1s, border-color 0.12s;
}
.pr-react-btn:hover { transform: scale(1.14); border-color: var(--ac); }

/* ── Специфические стили Codenames ── */
.cn-board {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px;
}
.cn-card {
  position: relative; min-height: 78px; padding: 8px 6px;
  border-radius: 13px; border: 2px solid rgba(255,255,255,0.16);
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
.cn-mark-dot { width: 16px; height: 16px; border-radius: 50%; font-size: 9px; display: grid; place-items: center; background: rgba(0,0,0,0.55); border: 1px solid #fff; }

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
  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
}
.bnk-trait.revealed { background: rgba(245, 158, 11, 0.12); border-color: rgba(245, 158, 11, 0.4); }
.bnk-trait.locked { color: #6e82a3; }

/* ── Стили Крокодила (Canvas) ── */
.drw-canvas-wrap {
  position: relative; width: 100%; aspect-ratio: 16 / 10;
  border-radius: 14px; overflow: hidden;
  background: #ffffff; border: 2px solid rgba(255,255,255,0.2);
  touch-action: none;
}
.drw-canvas-wrap canvas { width: 100%; height: 100%; display: block; cursor: crosshair; }
.drw-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.drw-col { width: 24px; height: 24px; border-radius: 7px; border: 2px solid rgba(255,255,255,0.35); cursor: pointer; }
.drw-col.active { transform: scale(1.18); border-color: #fff; box-shadow: 0 0 0 2px #38bdf8; }

/* ── Стили Квиза (Kahoot-style) ── */
.qz-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.qz-opt {
  padding: 16px 14px; border-radius: 14px; border: 2px solid rgba(255,255,255,0.2);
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
  height: 36px; border-radius: 9px; border: 1.5px solid var(--line); background: rgba(255,255,255,0.05);
  font-size: 18px; cursor: pointer;
}
.pr-av-pick.active { border-color: var(--ac); background: color-mix(in srgb, var(--ac) 22%, transparent); }

.pr-toast {
  position: fixed; bottom: 20px; left: 50%; transform: translate(-50%, 16px); z-index: 95;
  padding: 10px 18px; border-radius: 12px;
  background: #0b1429; border: 1.5px solid var(--ac); color: #fff;
  font-size: 13px; font-weight: 700; opacity: 0; pointer-events: none; transition: 0.2s;
}
.pr-toast.on { opacity: 1; transform: translate(-50%, 0); }

.hidden { display: none !important; }

@media (max-width: 980px) {
  .pr-layout { grid-template-columns: 1fr; }
  .pr-side { position: static; }
  .cn-board { gap: 5px; }
  .cn-card { min-height: 62px; padding: 5px 3px; }
  .p-grid-2, .qz-grid { grid-template-columns: 1fr; }
}
`;

/**
 * Общая клиентская оболочка для всех 8 мультиплеерных комнат.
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
  };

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
  var clockOffsetMs = 0;
  var lastSnap = null;
  var renderers = {};
  var customListeners = {};
  var lastChatCount = 0;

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

  function inviteBarHtml() {
    return '<div class="p-invite-strip">' +
      '<div><span class="p-label" style="margin-bottom:2px">🔗 Ссылка для друзей (без регистрации)</span><code>' + esc(inviteUrl) + '</code></div>' +
      '<div class="p-row">' +
        '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-copy-invite="link">📋 Ссылка</button>' +
        '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-copy-invite="discord">💬 В Discord</button>' +
      '</div>' +
    '</div>';
  }
  function bindInviteButtons(root) {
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
    timeLeftSec: timeLeftSec,
    fmtTimer: fmtTimer,
    copyText: copyText,
    inviteUrl: inviteUrl,
    inviteBarHtml: inviteBarHtml,
    bindInviteButtons: bindInviteButtons,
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

  function updateHeaderProfile() {
    var pBtn = document.getElementById('prProfileBtn');
    if (pBtn) pBtn.innerHTML = esc(playerAvatar) + ' ' + esc(playerName);
    var sBtn = document.getElementById('prSoundBtn');
    if (sBtn) sBtn.textContent = soundOn ? '🔊 Звук' : '🔇 Тихо';
  }
  updateHeaderProfile();

  // Render right sidebar roster + chat
  function renderSidebar(snap) {
    var countEl = document.getElementById('prRosterCount');
    if (countEl) countEl.textContent = String(snap.players.length);
    var rEl = document.getElementById('prRoster');
    if (rEl) {
      rEl.innerHTML = snap.players.map(function (p) {
        var isMe = p.playerId === playerId;
        return '<div class="pr-roster-item' + (isMe ? ' me' : '') + (p.connected ? '' : ' off') + '">' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (p.isHost ? '👑 ' : '') + esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
          '<span style="font-size:10px;color:' + (p.connected ? '#34d399' : '#64748b') + '">' + (p.connected ? '●' : '○') + '</span>' +
        '</div>';
      }).join('');
    }
    var cEl = document.getElementById('prChatLog');
    if (cEl && snap.chat) {
      var atBottom = cEl.scrollHeight - cEl.scrollTop - cEl.clientHeight < 48;
      cEl.innerHTML = snap.chat.length
        ? snap.chat.map(function (m) {
            if (m.kind !== 'chat') {
              return '<div class="pr-msg ' + esc(m.kind) + '">' + esc(m.text) + '</div>';
            }
            return '<div class="pr-msg"><b style="color:' + esc(m.color) + '">' + esc(m.avatar) + ' ' + esc(m.playerName) + ':</b> ' + esc(m.text) + '</div>';
          }).join('')
        : '<div style="color:#64748b;text-align:center;margin-top:24px">Чат комнаты пуст — напиши привет!</div>';
      if (atBottom || snap.chat.length !== lastChatCount) {
        cEl.scrollTop = cEl.scrollHeight;
      }
      lastChatCount = snap.chat.length;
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
    if (snap.serverNowMs) clockOffsetMs = snap.serverNowMs - Date.now();
    lastSnap = snap;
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

  // Header controls
  document.getElementById('prCodeBtn').addEventListener('click', function () {
    SFX.click();
    copyText(inviteUrl, 'Ссылка на комнату ' + BOOT.roomId + ' скопирована!');
  });
  document.getElementById('prSoundBtn').addEventListener('click', function () {
    soundOn = !soundOn;
    localStorage.setItem(LS_SND, soundOn ? '1' : '0');
    updateHeaderProfile();
    if (soundOn) SFX.click();
  });

  // Profile modal
  var pModal = document.getElementById('prProfileModal');
  function openProfileModal() {
    pModal.classList.add('open');
    document.getElementById('prNickInp').value = playerName;
    pModal.querySelectorAll('[data-av]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-av') === playerAvatar);
    });
    pModal.querySelectorAll('[data-col]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-col') === playerColor);
    });
  }
  document.getElementById('prProfileBtn').addEventListener('click', function () { SFX.click(); openProfileModal(); });
  document.getElementById('prProfileClose').addEventListener('click', function () { pModal.classList.remove('open'); });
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
  document.getElementById('prProfileSave').addEventListener('click', function () {
    var val = (document.getElementById('prNickInp').value || '').trim().slice(0, 22);
    if (val) playerName = val;
    localStorage.setItem(LS_NAME, playerName);
    localStorage.setItem(LS_AV, playerAvatar);
    localStorage.setItem(LS_COL, playerColor);
    updateHeaderProfile();
    pModal.classList.remove('open');
    SFX.pop();
    joinRoom();
  });

  // Chat submit
  document.getElementById('prChatForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = document.getElementById('prChatInput');
    var txt = (inp && inp.value || '').trim();
    if (!txt) return;
    inp.value = '';
    req(apiBase + '/chat', { playerId: playerId, text: txt }).catch(function (err) { toast(err.message); });
  });

  // Reactions
  document.querySelectorAll('[data-pr-react]').forEach(function (b) {
    b.addEventListener('click', function () {
      var em = b.getAttribute('data-pr-react');
      if (!em) return;
      req(apiBase + '/react', { playerId: playerId, emoji: em }).catch(function () {});
    });
  });

  // Boot SSE & join room
  function connectSse() {
    var es = new EventSource(apiBase + '/events?playerId=' + encodeURIComponent(playerId));
    es.addEventListener('init', function (e) { try { applySnapshot(JSON.parse(e.data)); } catch (err) {} });
    es.addEventListener('state', function (e) { try { applySnapshot(JSON.parse(e.data)); } catch (err) {} });
    es.addEventListener('reaction', function (e) {
      try {
        var r = JSON.parse(e.data);
        SFX.pop();
        spawnFloatReaction(r);
      } catch (err) {}
    });
    ['draw_stroke', 'draw_clear_reload', 'bomb_typing'].forEach(function (evName) {
      es.addEventListener(evName, function (e) {
        try {
          var d = JSON.parse(e.data);
          (customListeners[evName] || []).forEach(function (fn) { fn(d); });
        } catch (err) {}
      });
    });
  }

  joinRoom().then(connectSse);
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

  const bootPayload = JSON.stringify({
    gameId: options.gameId,
    roomId: options.roomId,
    meta,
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
${theme.fontLink}
<style>${PARTY_ROOM_CSS}
${theme.css}</style>
</head>
<body data-game="${meta.id}" data-scheme="${theme.colorScheme}" style="--ac:${meta.accent};--ac2:${meta.accent2}">
<div class="pr-bg" aria-hidden="true"></div>
<div class="pr-scene" aria-hidden="true">${theme.sceneHtml}</div>
<div class="pr-fx-layer" id="prFxLayer" aria-hidden="true"></div>

<header class="pr-top">
  <div class="pr-top-l">
    <a class="pr-chip" href="/games">← Все игры</a>
    <span class="pr-title-pill">${meta.emoji} ${escape(meta.title)}</span>
    <button type="button" class="pr-code-pill" id="prCodeBtn" title="Нажми чтобы скопировать ссылку для друзей">🔗 ${escape(options.roomId)}</button>
  </div>
  <div class="pr-top-r">
    <button type="button" class="pr-chip" id="prProfileBtn">Игрок</button>
    <button type="button" class="pr-chip" id="prSoundBtn">🔊 Звук</button>
  </div>
</header>

<div class="pr-layout">
  <main class="pr-main" id="prGameRoot">
    <div class="p-card" style="text-align:center;padding:42px 20px">Подключение к комнате ${escape(options.roomId)}...</div>
  </main>

  <aside class="pr-side">
    <section class="p-card" style="padding:14px">
      <div class="p-between" style="margin-bottom:8px">
        <span class="p-label" style="margin:0">👥 Экипаж (<span id="prRosterCount">0</span>)</span>
        <span style="font-size:10px;color:#64748b">LIVE</span>
      </div>
      <div class="pr-roster-list" id="prRoster"></div>
    </section>

    <section class="p-card pr-chat-box" style="padding:14px">
      <span class="p-label" style="margin:0">💬 Чат комнаты</span>
      <div class="pr-chat-log" id="prChatLog"></div>
      <form class="pr-chat-form" id="prChatForm">
        <input class="p-input" id="prChatInput" placeholder="Написать в чат..." maxlength="180" autocomplete="off">
        <button type="submit" class="p-btn p-btn-primary p-btn-sm">→</button>
      </form>
      <div class="pr-react-strip">${reactBtns}</div>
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

<div class="pr-toast" id="prToast" role="status"></div>

<script id="partyBoot" type="application/json">${bootPayload}</script>
<script>${PARTY_SHELL_SCRIPT}</script>
<script>${options.gameClientScript}</script>
</body>
</html>`;
}
