import { SERVER_CREDIT } from './art.js';
import { KRILLION_BASE_PROMPTS, KRILLION_PACKS, KRILLION_PROMPTS, KRILLION_TIERS } from './krillion-data.js';
import { ALLOWED_REACTIONS, KRILLION_KRILL_COLORS } from './krillion-rooms.js';
import { escape } from './render.js';

export interface RenderKrillionPageOptions {
  roomId?: string | null;
  challengeSeed?: string | null;
  challengePack?: string | null;
  challengeFrom?: string | null;
  challengeTargetDepth?: number | null;
  diveNumber: number;
  dayKey: string;
  publicBaseUrl?: string | null;
}

const KRILLION_FONT_LINKS = `<link rel="stylesheet" href="/assets/fonts/fonts.css">`;

/** Пиксельный логотип «KRILLION» в стиле референса: белый контур с розовой и бирюзовой 3D-экструзией. */
const KRILLION_LOGO_SVG = `<svg class="kr-logo-svg" viewBox="0 0 460 76" role="img" aria-label="KRILLION" shape-rendering="crispEdges">
  <defs>
    <filter id="krPop" x="-4%" y="-4%" width="108%" height="114%">
      <feDropShadow dx="0" dy="3" stdDeviation="0" flood-color="rgba(14,42,68,0.16)"/>
    </filter>
  </defs>
  <g filter="url(#krPop)" font-family="'Unbounded', 'JetBrains Mono', monospace" font-size="46" font-weight="800" letter-spacing="4" text-anchor="middle">
    <text x="227" y="56" fill="#f24d86">KRILLION</text>
    <text x="234" y="52" fill="#38d9f0">KRILLION</text>
    <text x="230" y="53" fill="#ffffff" stroke="#186f8f" stroke-width="1.8" paint-order="stroke">KRILLION</text>
  </g>
</svg>`;

const KRILLION_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect width="32" height="32" fill="#0d2a49"/><rect x="4" y="6" width="24" height="20" fill="#184e77"/><rect x="8" y="10" width="16" height="12" fill="#ff5ca8"/><rect x="10" y="12" width="4" height="4" fill="#0d2a49"/><rect x="18" y="12" width="4" height="4" fill="#40d9ef"/><rect x="12" y="18" width="8" height="2" fill="#ffffff"/></svg>`,
)}`;

export const KRILLION_STYLE = `
:root {
  --sky-top: #b8e3f2;
  --sky-bot: #d6f2fa;
  --ink: #0f2438;
  --ink-soft: #3c5d75;
  --pink: #f24d86;
  --pink-hi: #ff6ca0;
  --cyan: #38d9f0;
  --cyan-deep: #1599b5;
  --gold: #ffbe4f;
  --mint: #5de2a5;
  --violet: #c084fc;
  --red: #ff5d73;
  --card-bg: rgba(9, 22, 42, 0.86);
  --card-bg-light: rgba(255, 255, 255, 0.9);
  --card-border: rgba(56, 217, 240, 0.34);
  --pixel: 'Unbounded', 'JetBrains Mono', ui-monospace, monospace;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}

*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; min-height: 100%;
  background: #07192f;
  color: #edf8ff;
  font-family: var(--mono);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
button, input, select { font: inherit; color: inherit; }
a { color: inherit; text-decoration: none; }

/* ── Полноэкранный пиксельный океан ── */
#oceanCanvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  display: block;
  z-index: 0;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* ── Ретро CRT-сканлайны (как на скриншоте) ── */
.crt-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  pointer-events: none;
  background:
    repeating-linear-gradient(
      to bottom,
      rgba(15, 42, 68, 0.085) 0px,
      rgba(15, 42, 68, 0.085) 1px,
      transparent 1px,
      transparent 3px
    );
  transition: opacity 0.25s;
}
body.no-crt .crt-overlay { opacity: 0; }

/* ── Шкала глубины слева ── */
.depth-rail {
  position: fixed;
  left: 12px;
  top: 72px;
  bottom: 24px;
  width: 58px;
  z-index: 15;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  opacity: 0;
  transform: translateX(-16px);
  transition: opacity 0.4s, transform 0.4s;
}
body.mode-deep .depth-rail { opacity: 1; transform: none; }
.depth-rail-track {
  position: absolute;
  left: 8px;
  top: 6px;
  bottom: 6px;
  width: 3px;
  background: linear-gradient(180deg, #7fe7ff 0%, #5de2a5 25%, #63a4ff 52%, #c084fc 78%, #ff5ca8 100%);
  opacity: 0.55;
}
.depth-tick {
  position: relative;
  padding: 1px 5px 1px 18px;
  font-size: 9px;
  font-weight: 800;
  color: #eef9ff;
  text-shadow: 0 1px 3px rgba(3, 12, 26, 0.95), 0 0 6px rgba(3, 12, 26, 0.85);
}
.depth-tick::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 50%;
  width: 10px;
  height: 2px;
  background: rgba(226, 245, 255, 0.65);
}
.depth-pin {
  position: absolute;
  left: 1px;
  width: 17px;
  height: 17px;
  border-radius: 3px;
  border: 2px solid #fff;
  transform: translateY(-50%);
  transition: top 0.8s cubic-bezier(0.22, 1, 0.36, 1);
  box-shadow: 0 0 10px currentColor;
}
.depth-pin span {
  position: absolute;
  left: 22px;
  top: 50%;
  transform: translateY(-50%);
  white-space: nowrap;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(6, 16, 32, 0.86);
  border: 1px solid currentColor;
  color: #fff;
}

/* ── Верхняя панель ── */
.kr-topbar {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 30;
  height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px clamp(10px, 2.5vw, 24px);
  background: rgba(7, 22, 42, 0.88);
  border-bottom: 1px solid rgba(56, 217, 240, 0.22);
  backdrop-filter: blur(8px);
  transition: background 0.3s, border-color 0.3s;
}
body.surface-ui .kr-topbar {
  background: rgba(184, 227, 242, 0.9);
  border-bottom-color: rgba(15, 45, 74, 0.16);
}
.kr-top-group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  min-width: 0;
}
.kr-top-actions {
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.kr-top-actions::-webkit-scrollbar { display: none; }
.kr-chip {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  white-space: nowrap;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 3px;
  border: 2px solid rgba(255, 255, 255, 0.24);
  background: rgba(8, 22, 42, 0.82);
  color: #eef9ff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.1s, border-color 0.15s, background 0.15s;
}
body.surface-ui .kr-chip {
  background: rgba(255, 255, 255, 0.86);
  border-color: rgba(15, 45, 74, 0.32);
  color: #0e2438;
}
.kr-chip:hover { transform: translateY(-1px); border-color: var(--pink); }
.kr-chip.active { border-color: var(--cyan); box-shadow: 0 0 0 2px rgba(56, 217, 240, 0.28); }
.kr-chip-dot {
  width: 9px; height: 9px; border-radius: 2px; display: inline-block;
  border: 1px solid rgba(0, 0, 0, 0.35);
}

/* ── Главный контейнер поверх океана ── */
.kr-shell {
  position: relative;
  z-index: 10;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 72px 14px 44px;
}

.kr-stage {
  width: min(760px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

/* ── Титульный блок (в точности как на скриншоте) ── */
.kr-hero {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 4px;
}
.kr-logo-svg {
  width: min(440px, 90vw);
  height: auto;
  display: block;
  user-select: none;
}
.kr-subtitle {
  margin: 0;
  font-family: var(--pixel);
  font-size: clamp(11px, 2vw, 15px);
  letter-spacing: 0.28em;
  color: #1fa8c4;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.8);
}
body.mode-deep .kr-subtitle {
  color: #5ee6fa;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
}
.kr-tagline {
  margin: 4px 0 0;
  font-size: clamp(12px, 1.8vw, 14px);
  font-weight: 700;
  color: #365770;
  letter-spacing: 0.03em;
}
body.mode-deep .kr-tagline { color: #a7d4ee; }

/* ── Пиксельные карточки ── */
.kr-card {
  width: 100%;
  background: var(--card-bg);
  border: 2px solid var(--card-border);
  border-radius: 10px;
  padding: clamp(14px, 2.6vw, 22px);
  box-shadow:
    0 10px 32px rgba(3, 10, 22, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
}
.kr-card.surface-card {
  background: rgba(10, 26, 48, 0.82);
  border-color: rgba(56, 217, 240, 0.48);
}

/* ── Кнопки (чёткий пиксельный bevel без глянца) ── */
.kr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 18px;
  border-radius: 3px;
  border: 2px solid #091829;
  font-weight: 800;
  font-size: 13px;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: transform 0.08s steps(2), background-color 0.12s, box-shadow 0.08s;
  text-transform: uppercase;
}
.kr-btn:hover:not(:disabled) { transform: translateY(-1px); }
.kr-btn:active:not(:disabled) { transform: translateY(2px); }
.kr-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.kr-btn-pink {
  background: #e13b75;
  border-color: #0b1829;
  color: #ffffff;
  box-shadow: inset 0 2px 0 #ff85b0, inset 0 -2px 0 #9e1e4c, 0 3px 0 #0b1829;
}
.kr-btn-pink:hover:not(:disabled) { background: #ec4882; }
.kr-btn-pink:active:not(:disabled) { box-shadow: inset 0 2px 0 #9e1e4c, 0 1px 0 #0b1829; }
.kr-btn-cyan {
  background: #23b8d4;
  border-color: #0b1829;
  color: #041926;
  box-shadow: inset 0 2px 0 #8ef1ff, inset 0 -2px 0 #0f768c, 0 3px 0 #0b1829;
}
.kr-btn-cyan:hover:not(:disabled) { background: #33c8e4; }
.kr-btn-cyan:active:not(:disabled) { box-shadow: inset 0 2px 0 #0f768c, 0 1px 0 #0b1829; }
.kr-btn-gold {
  background: #efb034;
  border-color: #0b1829;
  color: #1c1102;
  box-shadow: inset 0 2px 0 #ffe399, inset 0 -2px 0 #a86c08, 0 3px 0 #0b1829;
}
.kr-btn-gold:hover:not(:disabled) { background: #f8be49; }
.kr-btn-gold:active:not(:disabled) { box-shadow: inset 0 2px 0 #a86c08, 0 1px 0 #0b1829; }
.kr-btn-ghost {
  background: #102642;
  border-color: rgba(127, 214, 245, 0.44);
  color: #e2f5ff;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.12), inset 0 -2px 0 rgba(0, 0, 0, 0.35), 0 2px 0 #071324;
}
.kr-btn-ghost:hover:not(:disabled) { background: #163357; border-color: var(--cyan); }
.kr-btn-sm { padding: 7px 12px; font-size: 11px; }
.kr-btn-pixel { font-family: var(--pixel); font-size: 12px; line-height: 1.35; }

.kr-cta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  width: 100%;
}
.kr-cta-big {
  padding: 15px 16px;
  flex-direction: column;
  gap: 5px;
  text-align: center;
}
.kr-cta-big small {
  font-family: var(--mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: none;
  opacity: 0.9;
}

/* ── Присоединение по коду + режимы ── */
.kr-join-row {
  display: flex;
  gap: 8px;
  align-items: stretch;
  flex-wrap: wrap;
}
.kr-input {
  flex: 1;
  min-width: 160px;
  padding: 11px 14px;
  border-radius: 7px;
  border: 2px solid rgba(56, 217, 240, 0.42);
  background: rgba(5, 14, 28, 0.85);
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.kr-input:focus {
  border-color: var(--pink);
  box-shadow: 0 0 0 3px rgba(242, 77, 134, 0.28);
}
.kr-input.kr-error {
  border-color: var(--red);
  box-shadow: 0 0 0 3px rgba(255, 93, 115, 0.32);
}
.kr-shake {
  animation: krShake 0.36s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}
@keyframes krShake {
  0%, 100% { transform: translateX(0); }
  18% { transform: translateX(-8px); }
  36% { transform: translateX(8px); }
  54% { transform: translateX(-6px); }
  72% { transform: translateX(5px); }
  88% { transform: translateX(-2px); }
}
.kr-retry-hint {
  margin-top: 9px;
  padding: 8px 12px;
  border-radius: 6px;
  background: rgba(255, 93, 115, 0.16);
  border: 1.5px solid rgba(255, 93, 115, 0.55);
  color: #ff9eab;
  font-size: 12px;
  font-weight: 800;
  text-align: center;
  line-height: 1.35;
}
.kr-wiki-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 5px;
  background: rgba(192, 132, 252, 0.24);
  border: 1.5px solid rgba(192, 132, 252, 0.72);
  color: #f1dcff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.kr-input::placeholder { color: rgba(176, 214, 238, 0.5); font-weight: 500; }

.kr-pack-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  justify-content: center;
}
.kr-pill {
  padding: 7px 11px;
  border-radius: 6px;
  border: 1.5px solid rgba(153, 219, 247, 0.28);
  background: rgba(12, 32, 56, 0.72);
  color: #d6f0ff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s, transform 0.1s;
}
.kr-pill:hover { border-color: var(--cyan); transform: translateY(-1px); }
.kr-pill.active {
  background: rgba(56, 217, 240, 0.24);
  border-color: var(--cyan);
  color: #ffffff;
}

.kr-stats-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 10px;
  margin-top: 10px;
  border-top: 1px solid rgba(140, 214, 247, 0.18);
  font-size: 12px;
  color: #a9d5ef;
}
.kr-stats-bar b { color: #fff; }

/* ── Баннер вызова / инвайта ── */
.kr-banner {
  width: 100%;
  padding: 10px 14px;
  border-radius: 8px;
  border: 2px solid var(--gold);
  background: rgba(34, 24, 6, 0.86);
  color: #ffe7a8;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

/* ── Лобби мультиплеера ── */
.kr-invite-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 8px;
  background: rgba(6, 17, 34, 0.85);
  border: 2px dashed var(--cyan);
}
.kr-invite-url {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.kr-invite-url code {
  flex: 1;
  min-width: 180px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.07);
  color: #7fe7ff;
  font-size: 12px;
  word-break: break-all;
}

.kr-roster {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 8px;
  margin-top: 10px;
}
.kr-player-tile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.06);
  border: 2px solid rgba(255, 255, 255, 0.14);
}
.kr-player-tile.is-me { border-color: var(--cyan); background: rgba(56, 217, 240, 0.12); }
.kr-player-tile.offline { opacity: 0.55; }
.kr-avatar {
  width: 28px; height: 28px; border-radius: 5px; flex-shrink: 0;
  display: grid; place-items: center;
  font-size: 15px;
  border: 2px solid rgba(255, 255, 255, 0.75);
}
.kr-p-meta { min-width: 0; flex: 1; }
.kr-p-name { font-size: 12px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kr-p-sub { font-size: 10px; color: #9fcbe6; margin-top: 2px; }

.kr-color-row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.kr-swatch {
  width: 24px; height: 24px; border-radius: 5px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  cursor: pointer;
  transition: transform 0.1s;
}
.kr-swatch.active { border-color: #fff; transform: scale(1.16); box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.35); }

.kr-cfg-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(140, 214, 247, 0.18);
}
.kr-cfg-box label {
  display: block;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #8cc4e3;
  margin-bottom: 5px;
  font-weight: 700;
}
.kr-seg { display: flex; gap: 4px; flex-wrap: wrap; }
.kr-seg button {
  padding: 5px 8px;
  border-radius: 5px;
  border: 1.5px solid rgba(153, 219, 247, 0.25);
  background: rgba(255, 255, 255, 0.05);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.kr-seg button.active { background: var(--cyan); color: #052032; border-color: #b4f7ff; }
.kr-seg button:disabled { opacity: 0.55; cursor: default; }

/* ── Экран активного раунда ── */
.kr-hud-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.kr-round-badge {
  font-family: var(--pixel);
  font-size: 11px;
  color: var(--cyan);
}
.kr-cat-badge {
  padding: 4px 9px;
  border-radius: 5px;
  background: rgba(242, 77, 134, 0.2);
  border: 1px solid rgba(242, 77, 134, 0.55);
  color: #ff9bc0;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
}
.kr-constraint-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 5px;
  background: rgba(255, 190, 79, 0.16);
  border: 1px solid rgba(255, 190, 79, 0.65);
  color: #ffd885;
  font-size: 11px;
  font-weight: 800;
  margin-bottom: 10px;
}
.kr-depth-hud {
  font-family: var(--pixel);
  font-size: 12px;
  color: #fff;
}

.kr-timer-wrap {
  position: relative;
  height: 16px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid rgba(255, 255, 255, 0.22);
  overflow: hidden;
  margin-bottom: 16px;
}
.kr-timer-fill {
  height: 100%;
  width: 100%;
  background: linear-gradient(90deg, #38d9f0, #5de2a5);
  transition: width 0.1s linear;
}
.kr-timer-fill.warn { background: linear-gradient(90deg, #ffbe4f, #ff8c42); }
.kr-timer-fill.danger { background: linear-gradient(90deg, #ff5d73, #ff2e55); animation: krPulse 0.45s infinite alternate; }
.kr-timer-txt {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 10px;
  font-weight: 800;
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
}
@keyframes krPulse { from { filter: brightness(0.95); } to { filter: brightness(1.3); } }

.kr-prompt-title {
  margin: 0 0 6px;
  font-size: clamp(19px, 3.2vw, 27px);
  line-height: 1.25;
  font-weight: 800;
  color: #ffffff;
  text-align: center;
}
.kr-prompt-hint {
  margin: 0 0 16px;
  font-size: 12px;
  color: #9ecce8;
  text-align: center;
}

.kr-answer-form {
  display: flex;
  gap: 8px;
}
.kr-answer-input {
  flex: 1;
  padding: 14px 16px;
  font-size: 17px;
  font-weight: 800;
}

.kr-status-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
  justify-content: center;
}
.kr-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
}
.kr-status-pill.done {
  border-color: var(--mint);
  background: rgba(93, 226, 165, 0.14);
  color: #b7ffdd;
}

/* ── Экран вскрытия раунда ── */
.kr-tier-stamp {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px;
  border-radius: 8px;
  border: 2px solid currentColor;
  text-align: center;
  animation: krStamp 0.32s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes krStamp {
  0% { transform: scale(0.86); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.kr-tier-title {
  font-family: var(--pixel);
  font-size: clamp(13px, 2.4vw, 18px);
}
.kr-tier-depth {
  font-family: var(--pixel);
  font-size: clamp(18px, 3vw, 26px);
  color: #fff;
}
.kr-tier-answer { font-size: 14px; font-weight: 800; color: #fff; }
.kr-tier-feedback { font-size: 12px; color: #d6eefc; max-width: 560px; }

.kr-spotlight-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 12px;
}
.kr-spot-box {
  padding: 10px 12px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.kr-spot-box h4 {
  margin: 0 0 7px;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #8cc4e3;
}
.kr-spot-list { display: flex; flex-wrap: wrap; gap: 5px; }
.kr-spot-chip {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 255, 255, 0.08);
}
.kr-spot-chip small { opacity: 0.72; margin-left: 4px; }

/* ── Таблица ответов мультиплеера ── */
.kr-mp-table {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 8px;
}
.kr-mp-row {
  display: grid;
  grid-template-columns: 1.1fr 1.2fr auto auto;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.06);
  border-left: 4px solid var(--cyan);
}
.kr-mp-row.collision {
  background: rgba(255, 190, 79, 0.12);
  border: 1.5px solid rgba(255, 190, 79, 0.55);
  border-left-width: 4px;
}
.kr-mp-player { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 800; min-width: 0; }
.kr-mp-ans { font-size: 13px; font-weight: 700; color: #fff; overflow-wrap: anywhere; }
.kr-mp-ans small { display: block; font-size: 10px; color: #ffd479; margin-top: 2px; }
.kr-tier-pill {
  padding: 3px 7px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  white-space: nowrap;
}
.kr-mp-delta {
  font-family: var(--pixel);
  font-size: 11px;
  text-align: right;
  white-space: nowrap;
}

/* ── Реакции ── */
.kr-react-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.kr-react-btn {
  width: 36px; height: 32px;
  border-radius: 6px;
  border: 1.5px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.07);
  font-size: 16px;
  cursor: pointer;
  transition: transform 0.1s, border-color 0.12s;
}
.kr-react-btn:hover { transform: scale(1.15); border-color: var(--pink); }

/* ── Итоги и пьедестал ── */
.kr-summary-hero {
  text-align: center;
  padding: 12px 6px 16px;
  border-bottom: 1px solid rgba(140, 214, 247, 0.18);
}
.kr-summary-depth {
  font-family: var(--pixel);
  font-size: clamp(24px, 5vw, 40px);
  color: #fff;
  text-shadow: 0 3px 0 #e03976, 0 0 24px rgba(56, 217, 240, 0.45);
  margin: 6px 0;
}
.kr-summary-zone {
  font-family: var(--pixel);
  font-size: 12px;
  margin-bottom: 6px;
}
.kr-emoji-bar {
  display: flex;
  justify-content: center;
  gap: 6px;
  font-size: 20px;
  margin: 10px 0 4px;
}

.kr-awards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
  gap: 8px;
  margin: 12px 0;
}
.kr-award-card {
  padding: 10px 12px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 190, 79, 0.35);
}
.kr-award-card small { display: block; font-size: 10px; color: #ffbe4f; font-weight: 800; text-transform: uppercase; }
.kr-award-card b { display: block; font-size: 13px; margin-top: 3px; color: #fff; }
.kr-award-card span { display: block; font-size: 11px; color: #a7d4ee; margin-top: 2px; }

.kr-breakdown {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 12px 0;
  max-height: 310px;
  overflow-y: auto;
}
.kr-br-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  font-size: 12px;
}
.kr-br-q { color: #9fcce8; font-size: 11px; }
.kr-br-a { font-weight: 800; color: #fff; }

/* ── Модалка лидерборда / правил ── */
.kr-modal-bg {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(3, 10, 22, 0.78);
  backdrop-filter: blur(8px);
  display: none;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.kr-modal-bg.open { display: flex; }
.kr-modal {
  width: min(640px, 100%);
  max-height: 86vh;
  overflow-y: auto;
  background: #0a1b33;
  border: 2px solid var(--cyan);
  border-radius: 10px;
  padding: 18px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
}
.kr-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}
.kr-modal-head h3 {
  margin: 0;
  font-family: var(--pixel);
  font-size: 13px;
  color: var(--cyan);
}
.kr-lb-row {
  display: grid;
  grid-template-columns: 34px 1fr auto auto;
  gap: 8px;
  align-items: center;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.05);
  margin-bottom: 5px;
  font-size: 12px;
}
.kr-lb-rank { font-family: var(--pixel); font-size: 11px; color: var(--gold); }
.kr-lb-depth { font-family: var(--pixel); font-size: 11px; color: #fff; }

/* ── Тост ── */
.kr-toast {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translate(-50%, 16px);
  z-index: 80;
  padding: 9px 16px;
  border-radius: 7px;
  background: #07192f;
  border: 2px solid var(--cyan);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s, transform 0.2s;
}
.kr-toast.on { opacity: 1; transform: translate(-50%, 0); }

.kr-foot {
  margin-top: 10px;
  padding: 7px 14px;
  border-radius: 4px;
  background: rgba(6, 18, 34, 0.88);
  border: 1px solid rgba(114, 206, 240, 0.34);
  font-size: 11px;
  font-weight: 600;
  color: #dcf2ff;
  text-align: center;
}
body.surface-ui .kr-foot {
  background: rgba(8, 22, 40, 0.92);
  border-color: rgba(56, 217, 240, 0.42);
  color: #eaf7ff;
}

.hidden { display: none !important; }

@media (max-width: 680px) {
  .kr-topbar { height: 48px; padding: 6px 10px; gap: 6px; }
  .kr-chip { padding: 5px 8px; font-size: 11px; }
  .kr-shell { padding: 64px 12px 36px; }
  .kr-cta-grid { grid-template-columns: 1fr; }
  .kr-spotlight-grid { grid-template-columns: 1fr; }
  .kr-mp-row { grid-template-columns: 1fr auto; }
  .depth-rail { display: none; }
  .kr-answer-form { flex-direction: column; }
}
`;

/** Клиентский движок Krillion (60 FPS пиксельный океан + WebAudio 8-bit SFX + Solo + Live SSE Multiplayer). */
export const KRILLION_CLIENT_SCRIPT = String.raw`(function () {
  var bootEl = document.getElementById('krillionBoot');
  if (!bootEl) return;
  var BOOT = JSON.parse(bootEl.textContent || '{}');

  // ── Persistent player identity (zero login friction) ──
  var LS_ID = 'krillion_player_id_v1';
  var LS_NAME = 'krillion_player_name_v1';
  var LS_COLOR = 'krillion_player_color_v1';
  var LS_HIST = 'krillion_history_v1';
  var LS_PREFS = 'krillion_prefs_v1';

  function genId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID().slice(0, 18);
    return 'p' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  }
  function loadPref() {
    try { return JSON.parse(localStorage.getItem(LS_PREFS) || '{}'); } catch (e) { return {}; }
  }
  function savePref(p) {
    try { localStorage.setItem(LS_PREFS, JSON.stringify(p)); } catch (e) {}
  }

  var playerId = localStorage.getItem(LS_ID) || genId();
  localStorage.setItem(LS_ID, playerId);
  var playerName = localStorage.getItem(LS_NAME) || ('Крилл-' + playerId.slice(-4).toUpperCase());
  var playerColor = localStorage.getItem(LS_COLOR) || BOOT.colors[0];
  var prefs = loadPref();
  var soundOn = prefs.sound !== false;
  var crtOn = prefs.crt !== false;
  if (!crtOn) document.body.classList.add('no-crt');

  // ── WebAudio 8-bit retro SFX synthesizer ──
  var audioCtx = null;
  function getAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }
  function tone(freq, dur, type, vol, delay, slideTo) {
    var ctx = getAudio();
    if (!ctx) return;
    var now = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }
  var SFX = {
    click: function () { tone(560, 0.045, 'square', 0.045, 0, 720); },
    splash: function () {
      tone(320, 0.16, 'triangle', 0.08, 0, 110);
      tone(220, 0.22, 'sine', 0.06, 0.06, 80);
    },
    tick: function () { tone(880, 0.05, 'square', 0.05, 0); },
    lock: function () { tone(440, 0.07, 'square', 0.05, 0); tone(660, 0.09, 'square', 0.05, 0.07); },
    miss: function () { tone(240, 0.15, 'sawtooth', 0.06, 0, 170); tone(165, 0.24, 'sawtooth', 0.06, 0.14, 95); },
    plankton: function () { tone(330, 0.09, 'triangle', 0.06, 0, 420); },
    too_clever: function () {
      tone(392, 0.08, 'sawtooth', 0.055, 0);
      tone(370, 0.08, 'sawtooth', 0.055, 0.09);
      tone(311, 0.18, 'sawtooth', 0.055, 0.18);
    },
    schooler: function () { tone(440, 0.09, 'square', 0.05, 0); tone(554, 0.14, 'square', 0.05, 0.09); },
    rare: function () {
      tone(440, 0.08, 'square', 0.055, 0);
      tone(554, 0.08, 'square', 0.055, 0.08);
      tone(659, 0.18, 'square', 0.06, 0.16);
    },
    deep_cut: function () {
      tone(220, 0.18, 'triangle', 0.09, 0, 140);
      tone(523, 0.09, 'square', 0.055, 0.06);
      tone(659, 0.09, 'square', 0.055, 0.14);
      tone(784, 0.22, 'square', 0.065, 0.22);
    },
    krillion: function () {
      var notes = [523, 659, 784, 1046, 987, 1046];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], i === notes.length - 1 ? 0.36 : 0.085, 'square', 0.065, i * 0.08);
      }
    },
    collision: function () {
      tone(620, 0.07, 'sawtooth', 0.07, 0, 210);
      tone(210, 0.16, 'sawtooth', 0.07, 0.07, 130);
    },
    react: function () { tone(740, 0.06, 'sine', 0.04, 0, 960); },
  };
  function playTierSfx(tier, collided) {
    if (collided) { SFX.collision(); return; }
    if (SFX[tier]) SFX[tier]();
  }

  // ── Toast helper ──
  var toastEl = document.getElementById('krToast');
  var toastTimer = 0;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtDepth(d) {
    return Math.round(d || 0).toLocaleString('ru-RU') + ' м';
  }
  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(label || 'Скопировано!'); }).catch(function () {
        fallbackCopy(text, label);
      });
    } else {
      fallbackCopy(text, label);
    }
  }
  function fallbackCopy(text, label) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(label || 'Скопировано!'); } catch (e) {}
    document.body.removeChild(ta);
  }

  // ── Local stats history ──
  function loadLocalHistory() {
    try { return JSON.parse(localStorage.getItem(LS_HIST) || '[]'); } catch (e) { return []; }
  }
  function pushLocalHistory(entry) {
    var list = loadLocalHistory();
    list.unshift(entry);
    if (list.length > 40) list.length = 40;
    try { localStorage.setItem(LS_HIST, JSON.stringify(list)); } catch (e) {}
  }
  function computeLocalStreak() {
    var list = loadLocalHistory().filter(function (x) { return x.mode === 'daily'; });
    var days = {};
    list.forEach(function (x) { days[x.dayKey] = true; });
    var keys = Object.keys(days).sort().reverse();
    if (!keys.length) return 0;
    var streak = 1;
    for (var i = 1; i < keys.length; i++) {
      var prev = Date.parse(keys[i - 1] + 'T00:00:00Z');
      var cur = Date.parse(keys[i] + 'T00:00:00Z');
      if (Math.round((prev - cur) / 86400000) === 1) streak++;
      else break;
    }
    return streak;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 60 FPS PIXEL-ART OCEAN & KRILL DIVER RENDERER
  // ══════════════════════════════════════════════════════════════════════════
  var canvas = document.getElementById('oceanCanvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var PX = 4; // Crisp retro pixel scale
  var cw = 320, ch = 180;
  var targetCamDepth = 0;
  var camDepth = 0;
  var divers = []; // [{ id, name, color, depth, displayDepth, targetDepth, deltaText, deltaLife }]
  var floatReactions = []; // [{ x, y, emoji, name, color, life }]
  var bubbles = [];
  var seaCritters = [];
  var bursts = [];

  for (var bi = 0; bi < 42; bi++) {
    bubbles.push({ x: Math.random(), y: Math.random(), r: 1 + (bi % 2), sp: 0.08 + Math.random() * 0.14 });
  }
  for (var ci = 0; ci < 18; ci++) {
    seaCritters.push({
      kind: ci % 4, // 0 fish, 1 jelly, 2 squid, 3 angler
      x: Math.random(),
      depth: 250 + ci * 380,
      dir: ci % 2 === 0 ? 1 : -1,
      sp: 0.015 + Math.random() * 0.025,
      phase: Math.random() * 6.28,
    });
  }

  function resizeCanvas() {
    if (!canvas) return;
    cw = Math.max(240, Math.floor(window.innerWidth / PX));
    ch = Math.max(160, Math.floor(window.innerHeight / PX));
    canvas.width = cw;
    canvas.height = ch;
    if (ctx) ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerpRgb(c1, c2, t) {
    t = clamp(t, 0, 1);
    return 'rgb(' +
      Math.round(lerp(c1[0], c2[0], t)) + ',' +
      Math.round(lerp(c1[1], c2[1], t)) + ',' +
      Math.round(lerp(c1[2], c2[2], t)) + ')';
  }
  function waterColorAt(depth) {
    var stops = [
      [0, [48, 178, 214]],
      [1200, [24, 114, 166]],
      [2600, [14, 62, 116]],
      [4200, [10, 28, 72]],
      [5600, [11, 14, 42]],
      [7200, [4, 5, 16]],
    ];
    for (var i = 0; i < stops.length - 1; i++) {
      if (depth <= stops[i + 1][0]) {
        var t = (depth - stops[i][0]) / (stops[i + 1][0] - stops[i][0]);
        return lerpRgb(stops[i][1], stops[i + 1][1], t);
      }
    }
    return 'rgb(4,5,16)';
  }

  function spawnBurst(color, count) {
    for (var i = 0; i < (count || 28); i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 12 + Math.random() * 38;
      bursts.push({
        x: cw * 0.5 + (Math.random() - 0.5) * 30,
        y: ch * 0.54,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 10,
        color: color || '#ff5ca8',
        life: 1.0,
      });
    }
  }

  function spawnReactionBubble(emoji, name, color) {
    var d = divers.find(function (x) { return x.name === name; });
    var rx = d ? d._screenX : cw * (0.28 + Math.random() * 0.44);
    var ry = d ? d._screenY - 8 : ch * 0.65;
    floatReactions.push({ x: rx, y: ry, emoji: emoji, name: name, color: color || '#40d9ef', life: 2.2 });
  }

  function drawPixelCloud(x, y, scale) {
    ctx.fillStyle = '#e7f8fe';
    ctx.fillRect(x, y + 3 * scale, 22 * scale, 5 * scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 2 * scale, y + 1 * scale, 18 * scale, 5 * scale);
    ctx.fillRect(x + 5 * scale, y - 2 * scale, 10 * scale, 4 * scale);
    ctx.fillRect(x + 12 * scale, y - 1 * scale, 6 * scale, 3 * scale);
  }

  function drawBoat(bx, by, t) {
    var bob = Math.round(Math.sin(t * 2.4) * 1.4);
    var y = Math.round(by + bob);
    // Mast & fluttering pink flag (matching reference screenshot!)
    ctx.fillStyle = '#15293b';
    ctx.fillRect(bx + 12, y - 17, 2, 16);
    var wave = Math.sin(t * 6) > 0 ? 1 : 0;
    ctx.fillStyle = '#f24d86';
    ctx.fillRect(bx + 3, y - 16, 9, 5);
    ctx.fillRect(bx + 1, y - 15 + wave, 3, 3);
    // Cabin
    ctx.fillStyle = '#19354d';
    ctx.fillRect(bx + 7, y - 7, 14, 7);
    ctx.fillStyle = '#7fe7ff';
    ctx.fillRect(bx + 9, y - 5, 3, 3);
    ctx.fillRect(bx + 15, y - 5, 3, 3);
    // Hull
    ctx.fillStyle = '#0e2236';
    ctx.fillRect(bx, y, 28, 5);
    ctx.fillRect(bx + 2, y + 5, 24, 3);
    ctx.fillStyle = '#f24d86';
    ctx.fillRect(bx + 1, y + 2, 26, 1);
  }

  function drawKrillSprite(x, y, color, t) {
    var cx = Math.round(x);
    var cy = Math.round(y + Math.sin(t * 4.5 + x) * 1.6);
    // Tail flutter
    var flick = Math.sin(t * 10 + x) > 0 ? 1 : 0;
    ctx.fillStyle = color;
    ctx.fillRect(cx - 5, cy - 3, 10, 6);
    ctx.fillRect(cx - 3, cy - 5, 6, 2);
    ctx.fillRect(cx - 3, cy + 3, 6, 2);
    // Fins / tail
    ctx.fillRect(cx - 7, cy - 2 + flick, 2, 3);
    ctx.fillRect(cx + 5, cy - 2 - flick, 2, 3);
    ctx.fillRect(cx - 2, cy - 7, 4, 2);
    // Eyes
    ctx.fillStyle = '#071426';
    ctx.fillRect(cx - 3, cy - 1, 2, 2);
    ctx.fillRect(cx + 1, cy - 1, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 3, cy - 1, 1, 1);
    ctx.fillRect(cx + 1, cy - 1, 1, 1);
    return { x: cx, y: cy };
  }

  function drawCritter(c, yScreen, t) {
    var cx = Math.round(c.x * cw);
    var cy = Math.round(yScreen);
    if (cy < -12 || cy > ch + 12) return;
    if (c.kind === 0) {
      // Clownfish
      ctx.fillStyle = '#ff8747';
      ctx.fillRect(cx - 4, cy - 2, 8, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, cy - 2, 2, 4);
      ctx.fillStyle = '#ff8747';
      ctx.fillRect(c.dir > 0 ? cx - 6 : cx + 4, cy - 1, 2, 2);
    } else if (c.kind === 1) {
      // Bioluminescent Jellyfish
      var pulse = Math.round(Math.sin(t * 3 + c.phase));
      ctx.fillStyle = 'rgba(255, 110, 190, 0.72)';
      ctx.fillRect(cx - 4, cy - 3, 8, 4);
      ctx.fillRect(cx - 3, cy - 5, 6, 2);
      ctx.fillStyle = 'rgba(110, 232, 255, 0.55)';
      ctx.fillRect(cx - 3, cy + 1, 1, 4 + pulse);
      ctx.fillRect(cx, cy + 1, 1, 5 - pulse);
      ctx.fillRect(cx + 2, cy + 1, 1, 4 + pulse);
    } else if (c.kind === 2) {
      // Midnight Squid
      ctx.fillStyle = 'rgba(130, 175, 255, 0.65)';
      ctx.fillRect(cx - 3, cy - 4, 6, 6);
      ctx.fillRect(cx - 2, cy - 6, 4, 2);
      ctx.fillRect(cx - 3, cy + 2, 1, 4);
      ctx.fillRect(cx, cy + 2, 1, 5);
      ctx.fillRect(cx + 2, cy + 2, 1, 4);
    } else {
      // Abyssal Anglerfish
      ctx.fillStyle = '#251a48';
      ctx.fillRect(cx - 5, cy - 3, 10, 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx + (c.dir > 0 ? 2 : -4), cy - 1, 2, 1);
      // Glowing cyan lure!
      var gx = cx + (c.dir > 0 ? 7 : -8);
      ctx.fillStyle = 'rgba(64, 217, 239, 0.35)';
      ctx.fillRect(gx - 2, cy - 6, 5, 5);
      ctx.fillStyle = '#7fe7ff';
      ctx.fillRect(gx, cy - 4, 2, 2);
    }
  }

  var lastFrameMs = performance.now();
  function renderOcean(nowMs) {
    requestAnimationFrame(renderOcean);
    if (!ctx) return;
    var dt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    var t = nowMs / 1000;

    camDepth += (targetCamDepth - camDepth) * Math.min(1, dt * 3.2);

    // Where is the ocean waterline (depth = 0) in canvas pixels?
    // At camDepth = 0, waterline sits around 78% of screen height (giving crisp retro sky + boat like screenshot!).
    var pxPerMeter = 0.22;
    var waterY = Math.round(ch * 0.84 - camDepth * pxPerMeter);

    // 1. Sky above waterline
    if (waterY > 0) {
      var skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(1, waterY));
      skyGrad.addColorStop(0, '#b5e1f0');
      skyGrad.addColorStop(1, '#d7f3fb');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, cw, waterY);

      // Drifting pixel clouds (positioned cleanly above & around the hero logo)
      var c1 = ((t * 4) % (cw + 70)) - 40;
      var c2 = ((t * 2.5 + cw * 0.52) % (cw + 80)) - 45;
      var c3 = ((t * 3.2 + cw * 0.82) % (cw + 65)) - 35;
      drawPixelCloud(Math.round(c1), Math.max(6, Math.round(ch * 0.05)), 2);
      drawPixelCloud(Math.round(c2), Math.max(14, Math.round(ch * 0.14)), 1);
      drawPixelCloud(Math.round(c3), Math.max(10, waterY - Math.round(ch * 0.26)), 1);
    }

    // 2. Underwater banded depth gradient
    var waterStart = Math.max(0, waterY);
    if (waterStart < ch) {
      var bands = 14;
      var bh = Math.ceil((ch - waterStart) / bands);
      for (var b = 0; b < bands; b++) {
        var y0 = waterStart + b * bh;
        var dAtY = Math.max(0, (y0 - waterY) / pxPerMeter);
        ctx.fillStyle = waterColorAt(dAtY);
        ctx.fillRect(0, y0, cw, bh + 1);
      }

      // Surface foam waves
      if (waterY >= -4 && waterY <= ch + 4) {
        ctx.fillStyle = '#8ceeff';
        for (var wx = 0; wx < cw; wx += 6) {
          var wy = waterY + Math.round(Math.sin(t * 3 + wx * 0.14) * 1.2);
          ctx.fillRect(wx, wy, 5, 2);
        }
        drawBoat(Math.round(cw * 0.11), waterY - 4, t);
      }

      // Sunlight shafts near surface
      if (camDepth < 2000) {
        var rayAlpha = clamp(1 - camDepth / 2000, 0, 1) * 0.09;
        ctx.fillStyle = 'rgba(180, 245, 255,' + rayAlpha.toFixed(3) + ')';
        for (var r = 0; r < 5; r++) {
          var rx = Math.round(((r * 0.22 + 0.08) * cw) + Math.sin(t * 0.7 + r) * 8);
          ctx.beginPath();
          ctx.moveTo(rx, waterStart);
          ctx.lineTo(rx + 18, waterStart);
          ctx.lineTo(rx + 42, ch);
          ctx.lineTo(rx + 14, ch);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Bioluminescent abyss specks below 3000m
      if (camDepth > 2600) {
        var bioAlpha = clamp((camDepth - 2600) / 1800, 0, 0.85);
        for (var s = 0; s < 26; s++) {
          var sx = Math.round(((s * 73 + t * 4) % cw));
          var sy = Math.round(((s * 41 + Math.sin(t + s) * 8) % ch));
          if (sy < waterStart) continue;
          ctx.fillStyle = s % 2 === 0
            ? 'rgba(64, 217, 239,' + (bioAlpha * (0.4 + 0.4 * Math.sin(t * 3 + s))).toFixed(2) + ')'
            : 'rgba(255, 92, 168,' + (bioAlpha * (0.4 + 0.4 * Math.cos(t * 2.5 + s))).toFixed(2) + ')';
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      // Sea critters per depth zone
      for (var ci = 0; ci < seaCritters.length; ci++) {
        var cr = seaCritters[ci];
        cr.x += cr.dir * cr.sp * dt;
        if (cr.x > 1.08) cr.x = -0.08;
        if (cr.x < -0.08) cr.x = 1.08;
        var cy = waterY + cr.depth * pxPerMeter;
        if (cy > waterStart + 6) drawCritter(cr, cy, t);
      }

      // Rising pixel bubbles
      ctx.fillStyle = 'rgba(205, 247, 255, 0.42)';
      for (var bi = 0; bi < bubbles.length; bi++) {
        var bub = bubbles[bi];
        bub.y -= bub.sp * dt;
        if (bub.y < 0) { bub.y = 1; bub.x = Math.random(); }
        var byp = Math.round(waterStart + bub.y * (ch - waterStart));
        ctx.fillRect(Math.round(bub.x * cw), byp, bub.r, bub.r);
      }
    }

    // 3. Draw player krill diver(s)
    var count = divers.length;
    for (var di = 0; di < count; di++) {
      var d = divers[di];
      d.displayDepth += (d.targetDepth - d.displayDepth) * Math.min(1, dt * 3.8);
      var slotFrac = count === 1 ? 0.5 : (0.18 + (0.64 * di) / Math.max(1, count - 1));
      var dx = cw * slotFrac;
      var dy = d.displayDepth <= 5
        ? Math.max(18, waterY + 6)
        : clamp(waterY + d.displayDepth * pxPerMeter, 20, ch - 18);
      d._screenX = dx;
      d._screenY = dy;
      var pos = drawKrillSprite(dx, dy, d.color, t);
      // Draw mini label in multiplayer
      if (count > 1) {
        ctx.fillStyle = 'rgba(5,16,32,0.72)';
        ctx.fillRect(pos.x - 18, pos.y + 8, 36, 7);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.name.slice(0, 7), pos.x, pos.y + 13);
      }
    }

    // 4. Celebration bursts
    for (var p = bursts.length - 1; p >= 0; p--) {
      var pt = bursts[p];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 28 * dt;
      pt.life -= dt * 1.1;
      if (pt.life <= 0) { bursts.splice(p, 1); continue; }
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = clamp(pt.life, 0, 1);
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
      ctx.globalAlpha = 1;
    }

    // 5. Floating reaction emojis
    for (var ri = floatReactions.length - 1; ri >= 0; ri--) {
      var re = floatReactions[ri];
      re.y -= 18 * dt;
      re.life -= dt;
      if (re.life <= 0) { floatReactions.splice(ri, 1); continue; }
      ctx.globalAlpha = clamp(re.life / 0.8, 0, 1);
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(re.emoji, Math.round(re.x), Math.round(re.y));
      ctx.globalAlpha = 1;
    }
  }
  requestAnimationFrame(renderOcean);

  function syncDepthRail() {
    var host = document.getElementById('depthPinsHost');
    if (!host) return;
    var maxD = Math.max(7000, (state.totalRounds || 7) * 1000);
    host.innerHTML = divers.map(function (d) {
      var pct = clamp((d.targetDepth / maxD) * 100, 1, 99);
      return '<div class="depth-pin" style="top:' + pct.toFixed(1) + '%;background:' + esc(d.color) + ';color:' + esc(d.color) + '"><span>' + esc(d.name.slice(0, 14)) + ' · ' + Math.round(d.targetDepth) + 'м</span></div>';
    }).join('');
  }

  function setCanvasMood(depth, isDeep, playerList) {
    targetCamDepth = depth;
    document.body.classList.toggle('mode-deep', Boolean(isDeep));
    document.body.classList.toggle('surface-ui', !isDeep);
    if (playerList) {
      var prevById = {};
      divers.forEach(function (x) { prevById[x.id] = x; });
      divers = playerList.map(function (p) {
        var prev = prevById[p.id];
        return {
          id: p.id,
          name: p.name,
          color: p.color,
          targetDepth: p.depth || 0,
          displayDepth: prev ? prev.displayDepth : (p.depth || 0),
          _screenX: cw * 0.5,
          _screenY: ch * 0.5,
        };
      });
      syncDepthRail();
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // APPLICATION STATE (SOLO + LIVE MULTIPLAYER ROOM)
  // ══════════════════════════════════════════════════════════════════════════
  var state = {
    view: 'home', // 'home' | 'solo-play' | 'solo-reveal' | 'solo-summary' | 'mp-lobby' | 'mp-play' | 'mp-reveal' | 'mp-summary'
    dailyMeta: null,
    // Solo state
    soloMode: 'daily',
    soloPack: 'mix',
    soloSeed: '',
    soloRoundSeconds: 25,
    soloPrompts: [],
    soloIndex: 0,
    soloResults: [],
    soloTotalPoints: 0,
    soloTotalDepth: 0,
    soloStartedAtMs: 0,
    soloRoundEndsAtMs: 0,
    soloSubmitting: false,
    soloTimedOut: false,
    soloChallenge: BOOT.challenge || null,
    soloFinishMeta: null,
    // Multiplayer state
    roomId: BOOT.roomId || null,
    room: null,
    sse: null,
    clockOffsetMs: 0,
    mpSubmittedRound: -1,
    lastKnownPhase: '',
    lastKnownRound: -1,
    totalRounds: 7,
  };

  var stageEl = document.getElementById('krStage');
  var countdownInterval = null;
  var lastTickSec = -1;

  function stopRoundTicker() {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    lastTickSec = -1;
  }

  function updateTopbar() {
    var nickBtn = document.getElementById('nickBtn');
    if (nickBtn) {
      nickBtn.innerHTML = '<span class="kr-chip-dot" style="background:' + esc(playerColor) + '"></span>' + esc(playerName);
    }
    var sndBtn = document.getElementById('soundBtn');
    if (sndBtn) sndBtn.textContent = soundOn ? 'Звук: ВКЛ' : 'Звук: ВЫКЛ';
    var crtBtn = document.getElementById('crtBtn');
    if (crtBtn) crtBtn.textContent = crtOn ? 'CRT: ВКЛ' : 'CRT: ВЫКЛ';
  }
  updateTopbar();

  // Topbar actions
  document.getElementById('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn;
    prefs.sound = soundOn;
    savePref(prefs);
    updateTopbar();
    if (soundOn) SFX.click();
  });
  document.getElementById('crtBtn').addEventListener('click', function () {
    crtOn = !crtOn;
    prefs.crt = crtOn;
    savePref(prefs);
    document.body.classList.toggle('no-crt', !crtOn);
    updateTopbar();
    SFX.click();
  });
  document.getElementById('nickBtn').addEventListener('click', function () {
    var next = window.prompt('Твой ник в Krillion (виден друзьям и в лидерборде):', playerName);
    if (next && next.trim()) {
      playerName = next.trim().slice(0, 22);
      localStorage.setItem(LS_NAME, playerName);
      updateTopbar();
      showToast('Ник обновлён: ' + playerName);
      if (state.roomId && state.room) joinCurrentRoom();
    }
  });
  document.getElementById('lbBtn').addEventListener('click', function () { SFX.click(); openLeaderboardModal('daily'); });
  document.getElementById('rulesBtn').addEventListener('click', function () { SFX.click(); openRulesModal(); });

  // ── API fetch helper ──
  function api(url, opts) {
    return fetch(url, Object.assign({ headers: { 'content-type': 'application/json' } }, opts || {}))
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok) {
            var err = new Error(data.error || ('Ошибка ' + r.status));
            err.status = r.status;
            throw err;
          }
          return data;
        });
      });
  }

  function triggerInputShake(inp, hintEl, msg) {
    SFX.miss();
    if (hintEl) {
      hintEl.textContent = msg;
      hintEl.classList.remove('hidden');
    }
    if (inp) {
      inp.classList.remove('kr-shake');
      inp.classList.add('kr-error');
      void inp.offsetWidth;
      inp.classList.add('kr-shake');
      inp.focus();
      try { inp.select(); } catch (e) {}
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // HOME / SOLO FLOW
  // ══════════════════════════════════════════════════════════════════════════
  function fetchDailyMeta() {
    return api('/api/krillion/daily').then(function (data) {
      state.dailyMeta = data;
      if (state.view === 'home') renderHome();
      return data;
    }).catch(function () {});
  }

  function formatHms(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  var CLIENT_LATIN_TO_CYR = {
    a: 'аэ', b: 'б', c: 'ксцч', d: 'д', e: 'еэи', f: 'ф', g: 'гд', h: 'хг',
    i: 'иай', j: 'джйя', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'пф',
    q: 'к', r: 'р', s: 'сшщ', t: 'тц', u: 'уюа', v: 'в', w: 'ву', x: 'кзхс',
    y: 'яюйеиы', z: 'зж',
  };

  function formatTopicCounter(count) {
    var n = Math.max(100, Number(count) || 1200);
    var floored = Math.floor(n / 100) * 100;
    return String(floored).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '+ тем';
  }

  function describeConstraintBadge(c) {
    if (!c) return '';
    if (c.kind === 'starts_with') return '⚡ На букву «' + String(c.letter || '').toUpperCase() + '»';
    if (c.kind === 'ends_with') return '⚡ Кончается на «' + String(c.letter || '').toUpperCase() + '»';
    if (c.kind === 'max_length') return '⚡ Короткое (до ' + c.chars + ' букв)';
    if (c.kind === 'min_length') return '⚡ Длинное (от ' + c.chars + ' букв)';
    if (c.kind === 'multi_word') return '⚡ Из 2+ слов';
    return '';
  }

  function checkClientConstraint(raw, c) {
    if (!c) return null;
    var trimmed = String(raw || '').trim();
    if (!trimmed) return null;
    var cleanEdge = trimmed
      .replace(/^[«»"'\u0060’‘([\s]+/, '')
      .replace(/[«»"'\u0060’‘)\]\s!?.:;,]+$/, '')
      .toLowerCase()
      .replace(/ё/g, 'е');
    if (c.kind === 'starts_with') {
      var target = String(c.letter || '').toLowerCase().replace(/ё/g, 'е').slice(0, 1);
      var m1 = /^[a-zа-я]/.exec(cleanEdge);
      var actual = m1 ? m1[0] : '';
      var ok1 = false;
      if (actual === target) {
        ok1 = true;
      } else if (actual) {
        var aCyr = /[а-я]/.test(actual);
        var tCyr = /[а-я]/.test(target);
        if (aCyr !== tCyr) {
          var lat = aCyr ? target : actual;
          var cyr = aCyr ? actual : target;
          var mapStr = CLIENT_LATIN_TO_CYR[lat] || '';
          ok1 = mapStr.indexOf(cyr) >= 0;
        }
      }
      return ok1 ? null : ('Ответ должен начинаться на букву «' + target.toUpperCase() + '»!');
    }
    if (c.kind === 'ends_with') {
      var target2 = String(c.letter || '').toLowerCase().replace(/ё/g, 'е').slice(0, 1);
      var m2 = /[a-zа-я]$/.exec(cleanEdge);
      var last = m2 ? m2[0] : '';
      return last === target2 ? null : ('Ответ должен заканчиваться на букву «' + target2.toUpperCase() + '»!');
    }
    if (c.kind === 'min_length') {
      var lenMin = trimmed.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я]/g, '').length;
      return lenMin >= c.chars ? null : ('Ответ должен быть не короче ' + c.chars + ' букв!');
    }
    if (c.kind === 'max_length') {
      var lenMax = trimmed.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я]/g, '').length;
      return (lenMax >= 1 && lenMax <= c.chars) ? null : ('Ответ должен быть короче ' + (c.chars + 1) + ' букв!');
    }
    if (c.kind === 'multi_word') {
      var wClean = trimmed.replace(/[«»"'\u0060’‘]/g, '').replace(/[-–—_/\\.,:;!?()]+/g, ' ').trim();
      var words = wClean ? wClean.split(/\s+/).filter(function (w) { return /[a-zа-яё0-9]/i.test(w); }).length : 0;
      return (/[a-zа-яё]/i.test(trimmed) && words >= 2) ? null : 'Ответ должен быть из 2+ слов!';
    }
    return null;
  }

  function renderHome() {
    stopRoundTicker();
    closeSse();
    state.view = 'home';
    state.roomId = null;
    state.room = null;
    setCanvasMood(0, false, [{ id: playerId, name: playerName, color: playerColor, depth: 0 }]);

    var hist = loadLocalHistory();
    var bestDepth = hist.reduce(function (m, x) { return Math.max(m, x.totalDepth || 0); }, 0);
    var streak = computeLocalStreak();
    var diveNum = (state.dailyMeta && state.dailyMeta.diveNumber) || BOOT.diveNumber || 1;
    var playersToday = (state.dailyMeta && state.dailyMeta.playersToday) || 0;
    var nextIn = (state.dailyMeta && state.dailyMeta.secondsUntilNextDaily) || 0;

    var chBanner = state.soloChallenge
      ? '<div class="kr-banner"><span>⚔ Тебе бросили вызов! <b>' + esc(state.soloChallenge.from) + '</b> нырнул на <b>' + fmtDepth(state.soloChallenge.targetDepth) + '</b>. Сможешь глубже?</span><button class="kr-btn kr-btn-gold kr-btn-sm" id="acceptChallengeBtn">Принять вызов →</button></div>'
      : '';

    var packsHtml = BOOT.packs.map(function (p) {
      return '<button type="button" class="kr-pill" data-solo-pack="' + esc(p.id) + '">' + esc(p.short) + '</button>';
    }).join('');

    stageEl.innerHTML =
      '<div class="kr-hero">' +
        BOOT.logoSvg +
        '<p class="kr-subtitle">THE DAILY DIVE</p>' +
        '<p class="kr-tagline">7 тем · 25 секунд на ответ · чем реже ответ — тем глубже</p>' +
      '</div>' +
      chBanner +
      '<div class="kr-card surface-card">' +
        '<div class="kr-cta-grid">' +
          '<button type="button" class="kr-btn kr-btn-pink kr-cta-big" id="startDailyBtn">' +
            '<span class="kr-btn-pixel">Ежедневный #' + diveNum + '</span>' +
            '<small>Общие 7 тем дня · рейтинг сервера' + (playersToday ? ' (' + playersToday + ' игр.)' : '') + '</small>' +
          '</button>' +
          '<button type="button" class="kr-btn kr-btn-cyan kr-cta-big" id="createRoomBtn">' +
            '<span class="kr-btn-pixel">Дуэль с другом</span>' +
            '<small>Создать комнату и скинуть ссылку в Discord</small>' +
          '</button>' +
        '</div>' +
        '<div style="margin-top:12px" class="kr-join-row">' +
          '<input class="kr-input" id="joinCodeInput" placeholder="Есть код комнаты друга? Например: KRL-7X4M" maxlength="20" autocomplete="off">' +
          '<button type="button" class="kr-btn kr-btn-ghost" id="joinCodeBtn">Войти в комнату →</button>' +
        '</div>' +
        '<div style="margin-top:14px">' +
          '<div style="font-size:11px;color:#8cc4e3;font-weight:700;margin-bottom:7px;text-align:center">ИЛИ СВОБОДНОЕ ПОГРУЖЕНИЕ ПО ТЕМАТИЧЕСКОМУ ПАКУ:</div>' +
          '<div class="kr-pack-strip">' + packsHtml + '<button type="button" class="kr-pill" id="hardcoreBtn">Хардкор 15с</button></div>' +
        '</div>' +
        '<div class="kr-stats-bar">' +
          '<span>Серия: <b>' + streak + ' дн.</b></span>' +
          '<span>Личный рекорд: <b>' + fmtDepth(bestDepth) + '</b></span>' +
          (nextIn ? '<span>До нового дня: <b id="dailyCountdown">' + formatHms(nextIn) + '</b></span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="kr-foot">' + esc(BOOT.credit) + ' · ' + formatTopicCounter(BOOT.promptCount) + ' · Вики-проверка · ' + Math.floor((BOOT.answerCount || 4000) / 100) * 100 + '+ ответов · live-дуэли</div>';

    document.getElementById('startDailyBtn').addEventListener('click', function () {
      SFX.splash();
      startSoloRun({ mode: 'daily', pack: 'mix', roundSeconds: 25 });
    });
    document.getElementById('createRoomBtn').addEventListener('click', function () {
      SFX.click();
      createAndEnterRoom();
    });
    var accBtn = document.getElementById('acceptChallengeBtn');
    if (accBtn && state.soloChallenge) {
      accBtn.addEventListener('click', function () {
        SFX.splash();
        startSoloRun({
          mode: 'challenge',
          pack: state.soloChallenge.pack || 'mix',
          seed: state.soloChallenge.seed,
          roundSeconds: 25,
        });
      });
    }
    var joinInp = document.getElementById('joinCodeInput');
    function goJoin() {
      var val = (joinInp.value || '').trim();
      var m = val.match(/room\/([A-Za-z0-9-]+)/i);
      var code = (m ? m[1] : val).toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (code.length < 3) { showToast('Введи код комнаты, например KRL-7X4M'); return; }
      SFX.click();
      enterRoom(code, true);
    }
    document.getElementById('joinCodeBtn').addEventListener('click', goJoin);
    joinInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') goJoin(); });

    stageEl.querySelectorAll('[data-solo-pack]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        SFX.splash();
        var pack = btn.getAttribute('data-solo-pack') || 'mix';
        startSoloRun({ mode: pack === 'mix' ? 'free' : pack, pack: pack, seed: genId(), roundSeconds: 25 });
      });
    });
    document.getElementById('hardcoreBtn').addEventListener('click', function () {
      SFX.splash();
      startSoloRun({ mode: 'hardcore', pack: 'mix', seed: genId(), roundSeconds: 15 });
    });
  }

  function startSoloRun(opts) {
    var qs = '?mode=' + encodeURIComponent(opts.mode) + '&pack=' + encodeURIComponent(opts.pack || 'mix');
    if (opts.seed) qs += '&seed=' + encodeURIComponent(opts.seed);
    api('/api/krillion/daily' + qs).then(function (data) {
      state.soloMode = opts.mode;
      state.soloPack = opts.pack || 'mix';
      state.soloSeed = data.seed || data.dayKey;
      state.soloRoundSeconds = opts.roundSeconds || 25;
      state.soloPrompts = data.prompts || [];
      state.totalRounds = state.soloPrompts.length || 7;
      state.soloIndex = 0;
      state.soloResults = [];
      state.soloTotalPoints = 0;
      state.soloTotalDepth = 0;
      state.soloStartedAtMs = Date.now();
      state.soloFinishMeta = null;
      beginSoloRound();
    }).catch(function (err) {
      showToast('Не удалось начать заныр: ' + err.message);
    });
  }

  function beginSoloRound() {
    stopRoundTicker();
    state.view = 'solo-play';
    state.soloSubmitting = false;
    state.soloTimedOut = false;
    var prompt = state.soloPrompts[state.soloIndex];
    if (!prompt) { finishSoloRun(); return; }

    var ms = state.soloRoundSeconds * 1000;
    state.soloRoundEndsAtMs = Date.now() + ms;
    setCanvasMood(Math.max(420, state.soloTotalDepth), true, [
      { id: playerId, name: playerName, color: playerColor, depth: state.soloTotalDepth },
    ]);

    stageEl.innerHTML =
      '<div class="kr-card">' +
        '<div class="kr-hud-row">' +
          '<span class="kr-round-badge">РАУНД ' + (state.soloIndex + 1) + ' / ' + state.soloPrompts.length + '</span>' +
          '<span class="kr-cat-badge">' + esc(prompt.category) + '</span>' +
          '<span class="kr-depth-hud">🌊 ' + fmtDepth(state.soloTotalDepth) + '</span>' +
        '</div>' +
        '<div class="kr-timer-wrap"><div class="kr-timer-fill" id="krTimerFill"></div><div class="kr-timer-txt" id="krTimerTxt">' + state.soloRoundSeconds + 'с</div></div>' +
        (prompt.constraint ? '<div style="text-align:center"><span class="kr-constraint-badge">' + esc(describeConstraintBadge(prompt.constraint)) + '</span></div>' : '') +
        '<h2 class="kr-prompt-title">' + esc(prompt.prompt) + '</h2>' +
        '<p class="kr-prompt-hint">' + esc(prompt.hint) + ' · избегай очевидных ответов и ловушек!</p>' +
        '<form class="kr-answer-form" id="soloForm">' +
          '<input class="kr-input kr-answer-input" id="soloInput" placeholder="Введи самый редкий ответ..." maxlength="80" autocomplete="off" autofocus>' +
          '<button type="submit" class="kr-btn kr-btn-pink" id="soloSubmitBtn">Нырнуть ↓</button>' +
        '</form>' +
        '<div class="kr-retry-hint hidden" id="soloRetryHint"></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:11px;color:#8cc4e3;gap:8px;flex-wrap:wrap">' +
          '<span>RU / EN · 🧠 Википедия · промах не сжигает таймер</span>' +
          '<button type="button" class="kr-btn kr-btn-ghost kr-btn-sm" id="soloGiveUpBtn">Пропустить (0м)</button>' +
        '</div>' +
      '</div>';

    var inp = document.getElementById('soloInput');
    var hintEl = document.getElementById('soloRetryHint');
    setTimeout(function () { if (inp) inp.focus(); }, 20);
    if (inp) {
      inp.addEventListener('input', function () {
        inp.classList.remove('kr-error');
      });
    }

    document.getElementById('soloForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var val = inp ? inp.value : '';
      var leftMs = state.soloRoundEndsAtMs - Date.now();
      if (!val.trim() && leftMs > 0) {
        triggerInputShake(inp, hintEl, '❌ Введи ответ или нажми «Пропустить» — время ещё идёт!');
        return;
      }
      submitSoloAnswer(val, { allowRetry: leftMs > 0 });
    });
    document.getElementById('soloGiveUpBtn').addEventListener('click', function () {
      submitSoloAnswer('', { allowRetry: false });
    });

    countdownInterval = setInterval(function () {
      var leftMs = state.soloRoundEndsAtMs - Date.now();
      var leftSec = Math.max(0, leftMs / 1000);
      var pct = clamp((leftMs / ms) * 100, 0, 100);
      var fill = document.getElementById('krTimerFill');
      var txt = document.getElementById('krTimerTxt');
      if (fill) {
        fill.style.width = pct.toFixed(1) + '%';
        fill.className = 'kr-timer-fill' + (leftSec <= 5 ? ' danger' : leftSec <= 10 ? ' warn' : '');
      }
      if (txt) txt.textContent = leftSec.toFixed(1) + 'с';
      var whole = Math.ceil(leftSec);
      if (whole <= 5 && whole > 0 && whole !== lastTickSec) {
        lastTickSec = whole;
        SFX.tick();
      }
      if (leftMs <= 0) {
        stopRoundTicker();
        state.soloTimedOut = true;
        if (!state.soloSubmitting) {
          submitSoloAnswer(inp ? inp.value : '', { allowRetry: false });
        }
      }
    }, 80);
  }

  function submitSoloAnswer(raw, opts) {
    if (state.soloSubmitting || state.view !== 'solo-play') return;
    var allowRetry = Boolean(opts && opts.allowRetry);
    state.soloSubmitting = true;
    if (!allowRetry) stopRoundTicker();

    var roundIdx = state.soloIndex;
    var prompt = state.soloPrompts[roundIdx];
    var btn = document.getElementById('soloSubmitBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Проверка...';
    }

    api('/api/krillion/check', {
      method: 'POST',
      body: JSON.stringify({ promptId: prompt.id, answer: raw, allowRetry: allowRetry }),
    }).then(function (res) {
      if (state.view !== 'solo-play' || state.soloIndex !== roundIdx) return;

      if (res && res.accepted === false) {
        state.soloSubmitting = false;
        var btnNow = document.getElementById('soloSubmitBtn');
        if (btnNow) {
          btnNow.disabled = false;
          btnNow.textContent = 'Нырнуть ↓';
        }
        var inpNow = document.getElementById('soloInput');
        var hintNow = document.getElementById('soloRetryHint');
        if (state.soloTimedOut || state.soloRoundEndsAtMs - Date.now() <= 0) {
          submitSoloAnswer(raw, { allowRetry: false });
          return;
        }
        var trimmed = (raw || '').trim();
        var constraintMsg = checkClientConstraint(trimmed, prompt && prompt.constraint);
        var msg = constraintMsg
          ? ('❌ ' + constraintMsg)
          : trimmed
            ? ('❌ «' + trimmed + '» не найдено — впиши другой вариант, время ещё есть!')
            : ('❌ ' + (res.message || 'Ответ не найден — попробуй другой вариант!'));
        triggerInputShake(inpNow, hintNow, msg);
        return;
      }

      stopRoundTicker();
      state.soloTotalPoints += res.points;
      state.soloTotalDepth += res.depth;
      state.soloResults.push({ prompt: prompt, eval: res });
      playTierSfx(res.tier, false);
      if (res.tier === 'krillion' || res.tier === 'deep_cut') {
        spawnBurst(res.color, res.tier === 'krillion' ? 46 : 24);
      }
      setCanvasMood(Math.max(480, state.soloTotalDepth), true, [
        { id: playerId, name: playerName, color: playerColor, depth: state.soloTotalDepth },
      ]);
      renderSoloReveal(prompt, res);
    }).catch(function (err) {
      state.soloSubmitting = false;
      var btnErr = document.getElementById('soloSubmitBtn');
      if (btnErr) {
        btnErr.disabled = false;
        btnErr.textContent = 'Нырнуть ↓';
      }
      showToast('Ошибка проверки: ' + err.message);
    });
  }

  function renderSpotlightHtml(popular, gems) {
    var popHtml = (popular || []).map(function (x) {
      return '<span class="kr-spot-chip">' + esc(x.canonical) + '<small>' + x.pct + '%</small></span>';
    }).join('') || '<span class="kr-spot-chip">—</span>';
    var gemHtml = (gems || []).map(function (x) {
      return '<span class="kr-spot-chip" style="border:1px solid rgba(255,92,168,0.45);color:#ffb3d5">💎 ' + esc(x.canonical) + '<small>' + x.pct + '%</small></span>';
    }).join('') || '<span class="kr-spot-chip">—</span>';
    return '<div class="kr-spotlight-grid">' +
      '<div class="kr-spot-box"><h4>Поверхность (планктон и ловушки)</h4><div class="kr-spot-list">' + popHtml + '</div></div>' +
      '<div class="kr-spot-box"><h4>Жемчужины дна (850–1000м)</h4><div class="kr-spot-list">' + gemHtml + '</div></div>' +
    '</div>';
  }

  function renderSoloReveal(prompt, res) {
    state.view = 'solo-reveal';
    var isLast = state.soloIndex >= state.soloPrompts.length - 1;
    var ansLine = res.matched
      ? esc(res.canonical) + (res.fuzzyCorrected ? ' <small style="color:#7fe7ff">(засчитано с опечаткой)</small>' : '') + ' · ' + res.rarityPct + '% игроков'
      : (res.rawInput ? '«' + esc(res.rawInput) + '» — не найдено' : 'Время вышло');

    var wikiBadge = res.wikiVerified
      ? '<div class="kr-wiki-badge">🧠 Подтверждено Википедией</div>'
      : '';

    stageEl.innerHTML =
      '<div class="kr-card">' +
        '<div class="kr-hud-row">' +
          '<span class="kr-round-badge">РАУНД ' + (state.soloIndex + 1) + ' / ' + state.soloPrompts.length + '</span>' +
          '<span class="kr-cat-badge">' + esc(prompt.category) + '</span>' +
          '<span class="kr-depth-hud">🌊 ' + fmtDepth(state.soloTotalDepth) + '</span>' +
        '</div>' +
        '<div class="kr-tier-stamp" style="color:' + esc(res.color) + ';background:' + esc(BOOT.tiers[res.tier].bg) + '">' +
          '<div class="kr-tier-title">' + res.emoji + ' ' + esc(res.tierLabel.toUpperCase()) + '</div>' +
          '<div class="kr-tier-depth">+' + res.depth + ' м</div>' +
          '<div class="kr-tier-answer">' + ansLine + '</div>' +
          wikiBadge +
          '<div class="kr-tier-feedback">' + esc(res.feedback) + '</div>' +
        '</div>' +
        renderSpotlightHtml(res.popularExamples, res.trenchGems) +
        '<div style="display:flex;justify-content:center;margin-top:16px">' +
          '<button type="button" class="kr-btn kr-btn-cyan" id="soloNextBtn">' + (isLast ? 'Показать итоги погружения →' : 'Следующая тема → (Enter)') + '</button>' +
        '</div>' +
      '</div>';

    var btn = document.getElementById('soloNextBtn');
    function goNext() {
      SFX.click();
      document.removeEventListener('keydown', onKey);
      state.soloIndex += 1;
      if (state.soloIndex < state.soloPrompts.length) beginSoloRound();
      else finishSoloRun();
    }
    function onKey(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goNext(); }
    }
    btn.addEventListener('click', goNext);
    setTimeout(function () { document.addEventListener('keydown', onKey); }, 120);
  }

  function finishSoloRun() {
    state.view = 'solo-summary';
    var durationMs = Date.now() - state.soloStartedAtMs;
    var payload = {
      mode: state.soloMode,
      dayKey: state.soloMode === 'daily' ? ((state.dailyMeta && state.dailyMeta.dayKey) || BOOT.dayKey) : (state.soloPack + ':' + state.soloSeed),
      playerId: playerId,
      playerName: playerName,
      rounds: state.soloPrompts.length,
      durationMs: durationMs,
      answers: state.soloResults.map(function (r) {
        return {
          promptId: r.prompt.id,
          rawInput: r.eval.rawInput,
          canonical: r.eval.canonical,
          tier: r.eval.tier,
          points: r.eval.points,
          depth: r.eval.depth,
        };
      }),
    };

    pushLocalHistory({
      mode: state.soloMode,
      dayKey: payload.dayKey,
      totalDepth: state.soloTotalDepth,
      maxDepth: state.soloPrompts.length * 1000,
      tiers: state.soloResults.map(function (r) { return r.eval.tier; }),
      ts: Date.now(),
    });

    renderSoloSummary(null);
    api('/api/krillion/finish', { method: 'POST', body: JSON.stringify(payload) })
      .then(function (meta) {
        state.soloFinishMeta = meta;
        if (state.view === 'solo-summary') renderSoloSummary(meta);
      })
      .catch(function () {});
  }

  function renderSoloSummary(meta) {
    var maxDepth = state.soloPrompts.length * 1000;
    var bracket = (meta && meta.bracket) || resolveClientBracket(state.soloTotalPoints, state.soloPrompts.length);
    var emojiBar = state.soloResults.map(function (r) { return r.eval.emoji; }).join(' ');

    var challengeVerdict = '';
    if (state.soloChallenge && state.soloMode === 'challenge') {
      var won = state.soloTotalDepth > state.soloChallenge.targetDepth;
      var tie = state.soloTotalDepth === state.soloChallenge.targetDepth;
      challengeVerdict = '<div class="kr-banner" style="margin-bottom:10px;border-color:' + (won ? '#5de2a5' : '#ff5d73') + '">' +
        '<span>' + (won ? '🏆 ПОБЕДА В ВЫЗОВЕ! Ты нырнул глубже ' + esc(state.soloChallenge.from) + ' (' + fmtDepth(state.soloTotalDepth) + ' против ' + fmtDepth(state.soloChallenge.targetDepth) + ')!'
          : tie ? '🤝 НИЧЬЯ с ' + esc(state.soloChallenge.from) + ' — ровно ' + fmtDepth(state.soloTotalDepth) + '!'
          : '💀 ' + esc(state.soloChallenge.from) + ' остался глубже (' + fmtDepth(state.soloChallenge.targetDepth) + ' против твоих ' + fmtDepth(state.soloTotalDepth) + ')!') +
        '</span></div>';
    }

    var rowsHtml = state.soloResults.map(function (r, idx) {
      var ev = r.eval;
      return '<div class="kr-br-row">' +
        '<div><div class="kr-br-q">' + (idx + 1) + '. ' + esc(r.prompt.prompt) + '</div>' +
        '<div class="kr-br-a">' + ev.emoji + ' ' + esc(ev.canonical || ev.rawInput || 'Пропуск') + ' <span style="color:' + esc(ev.color) + ';font-size:11px">(' + esc(ev.tierLabel) + (ev.matched ? ' · ' + ev.rarityPct + '%' : '') + ')</span>' + (ev.wikiVerified ? ' <span class="kr-wiki-badge" style="padding:1px 6px;font-size:10px">🧠 Вики</span>' : '') + '</div></div>' +
        '<div style="font-family:var(--pixel);font-size:11px;color:' + esc(ev.color) + '">+' + ev.depth + 'м</div>' +
      '</div>';
    }).join('');

    var rankBadge = meta && meta.rank
      ? ' · Место сегодня: <b>#' + meta.rank + '</b> из ' + meta.totalPlayers
      : '';

    stageEl.innerHTML =
      challengeVerdict +
      '<div class="kr-card">' +
        '<div class="kr-summary-hero">' +
          '<div class="kr-summary-zone" style="color:' + esc(bracket.color) + '">' + esc(bracket.zone.toUpperCase()) + ' · ' + esc(bracket.title.toUpperCase()) + '</div>' +
          '<div class="kr-summary-depth">' + fmtDepth(state.soloTotalDepth) + '</div>' +
          '<div style="font-size:12px;color:#a8d6f0">из ' + fmtDepth(maxDepth) + ' возможных' + rankBadge + '</div>' +
          '<div class="kr-emoji-bar">' + emojiBar + '</div>' +
          '<div style="font-size:12px;color:#cde8f8;margin-top:6px">' + esc(bracket.verdict) + '</div>' +
        '</div>' +
        '<div class="kr-breakdown">' + rowsHtml + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px">' +
          '<button type="button" class="kr-btn kr-btn-pink" id="shareSoloBtn">Отчёт в Discord</button>' +
          '<button type="button" class="kr-btn kr-btn-gold" id="challengeLinkBtn">Ссылка-вызов другу</button>' +
          '<button type="button" class="kr-btn kr-btn-cyan" id="soloToRoomBtn">Живая дуэль</button>' +
          '<button type="button" class="kr-btn kr-btn-ghost" id="soloHomeBtn">На главную</button>' +
        '</div>' +
      '</div>';

    document.getElementById('shareSoloBtn').addEventListener('click', function () {
      var title = state.soloMode === 'daily'
        ? ('KRILLION #' + ((state.dailyMeta && state.dailyMeta.diveNumber) || BOOT.diveNumber))
        : ('KRILLION · ' + state.soloMode.toUpperCase());
      var shareUrl = buildChallengeUrl();
      var txt = '🦐 ' + title + '\n🌊 ' + fmtDepth(state.soloTotalDepth) + ' / ' + fmtDepth(maxDepth) + ' · ' + bracket.title +
        '\n' + state.soloResults.map(function (r) { return r.eval.emoji; }).join('') +
        '\n⚔ Побей мой рекорд: ' + shareUrl;
      copyText(txt, 'Отчёт для Discord скопирован!');
    });
    document.getElementById('challengeLinkBtn').addEventListener('click', function () {
      var url = buildChallengeUrl();
      copyText('⚔ Бросаю вызов в KRILLION! Я нырнул на ' + fmtDepth(state.soloTotalDepth) + ' — попробуй глубже на тех же 7 темах:\n' + url, 'Ссылка-вызов скопирована!');
    });
    document.getElementById('soloToRoomBtn').addEventListener('click', function () { SFX.click(); createAndEnterRoom(); });
    document.getElementById('soloHomeBtn').addEventListener('click', function () { SFX.click(); renderHome(); });
  }

  function buildChallengeUrl() {
    var base = window.location.origin + '/krillion';
    var q = new URLSearchParams();
    q.set('challenge', state.soloSeed || BOOT.dayKey);
    q.set('pack', state.soloPack || 'mix');
    q.set('from', playerName);
    q.set('target', String(state.soloTotalDepth));
    return base + '?' + q.toString();
  }

  function resolveClientBracket(points, rounds) {
    var ratio = points / Math.max(100, (rounds || 7) * 100);
    if (ratio >= 450 / 700) return { title: 'Один на криллион', zone: 'Марианская впадина', verdict: 'Невероятная глубина!', color: '#ff5ca8' };
    if (ratio >= 351 / 700) return { title: 'Хозяин бездны', zone: 'Абиссальная зона', verdict: 'Единицы добираются сюда!', color: '#c084fc' };
    if (ratio >= 251 / 700) return { title: 'Редкий экземпляр', zone: 'Полуночная зона', verdict: 'Глубже солнечного света!', color: '#63a4ff' };
    if (ratio >= 151 / 700) return { title: 'Стайный ныряльщик', zone: 'Сумеречная зона', verdict: 'Уверенно в толще воды.', color: '#5de2a5' };
    return { title: 'Планктон', zone: 'Солнечная поверхность', verdict: 'Пора нырять глубже!', color: '#7fe7ff' };
  }

  // ══════════════════════════════════════════════════════════════════════════
  // LIVE MULTIPLAYER ROOM BY INVITE LINK (SSE + REST)
  // ══════════════════════════════════════════════════════════════════════════
  function closeSse() {
    if (state.sse) {
      try { state.sse.close(); } catch (e) {}
      state.sse = null;
    }
  }

  function createAndEnterRoom() {
    api('/api/krillion/rooms', { method: 'POST', body: JSON.stringify({}) })
      .then(function (data) {
        enterRoom(data.roomId, true);
        var url = window.location.origin + '/krillion/room/' + data.roomId;
        copyText(url, 'Комната ' + data.roomId + ' создана! Ссылка скопирована.');
      })
      .catch(function (err) {
        showToast('Не удалось создать комнату: ' + err.message);
      });
  }

  function enterRoom(roomId, pushUrl) {
    stopRoundTicker();
    closeSse();
    state.roomId = roomId;
    state.mpSubmittedRound = -1;
    state.lastKnownPhase = '';
    state.lastKnownRound = -1;
    if (pushUrl && window.history && window.history.pushState) {
      window.history.pushState({}, '', '/krillion/room/' + encodeURIComponent(roomId));
    }

    joinCurrentRoom().then(function () {
      connectRoomSse(roomId);
    });
  }

  function joinCurrentRoom() {
    if (!state.roomId) return Promise.resolve();
    return api('/api/krillion/rooms/' + encodeURIComponent(state.roomId) + '/join', {
      method: 'POST',
      body: JSON.stringify({ playerId: playerId, name: playerName, color: playerColor, ready: true }),
    }).then(function (data) {
      if (data && data.state) applyRoomState(data.state);
    }).catch(function (err) {
      showToast(err.message);
    });
  }

  function connectRoomSse(roomId) {
    closeSse();
    var url = '/api/krillion/rooms/' + encodeURIComponent(roomId) + '/events?playerId=' + encodeURIComponent(playerId);
    var es = new EventSource(url);
    state.sse = es;
    es.addEventListener('init', function (e) {
      try { applyRoomState(JSON.parse(e.data)); } catch (err) {}
    });
    es.addEventListener('state', function (e) {
      try { applyRoomState(JSON.parse(e.data)); } catch (err) {}
    });
    es.addEventListener('reaction', function (e) {
      try {
        var r = JSON.parse(e.data);
        SFX.react();
        spawnReactionBubble(r.emoji, r.playerName, r.color);
      } catch (err) {}
    });
  }

  function applyRoomState(room) {
    if (!room) return;
    if (room.serverNowMs) {
      state.clockOffsetMs = room.serverNowMs - Date.now();
    }
    var prevPhase = state.lastKnownPhase;
    var prevRound = state.lastKnownRound;
    state.room = room;
    state.totalRounds = room.totalRounds || room.config.rounds;
    state.lastKnownPhase = room.phase;
    state.lastKnownRound = room.roundIndex;

    var playerDivers = (room.players || []).map(function (p) {
      return { id: p.playerId, name: p.name, color: p.color, depth: p.totalDepth || 0 };
    });
    var avgDepth = playerDivers.length
      ? playerDivers.reduce(function (s, x) { return s + x.depth; }, 0) / playerDivers.length
      : 0;
    var isDeep = room.phase !== 'lobby';
    setCanvasMood(isDeep ? Math.max(460, avgDepth) : 0, isDeep, playerDivers);

    if (room.phase === 'playing' && (prevPhase !== 'playing' || prevRound !== room.roundIndex)) {
      state.mpSubmittedRound = -1;
      SFX.splash();
      renderMpPlay();
      return;
    }
    if (room.phase === 'reveal' && (prevPhase !== 'reveal' || prevRound !== room.roundIndex)) {
      var myPick = room.lastRound && room.lastRound.picks.find(function (x) { return x.playerId === playerId; });
      if (myPick) {
        playTierSfx(myPick.tier, myPick.collidedWith && myPick.collidedWith.length > 0);
        if (myPick.tier === 'krillion' || myPick.tier === 'deep_cut') spawnBurst(myPick.color, 36);
      }
      renderMpReveal();
      return;
    }
    if (room.phase === 'finished' && prevPhase !== 'finished') {
      SFX.krillion();
      spawnBurst('#ff5ca8', 48);
      renderMpSummary();
      return;
    }

    // Re-render current phase without nuking active typing input
    if (room.phase === 'lobby') {
      renderMpLobby();
    } else if (room.phase === 'playing') {
      updateMpPlayingPeersOnly();
    } else if (room.phase === 'reveal') {
      renderMpReveal();
    } else if (room.phase === 'finished') {
      renderMpSummary();
    }
  }

  function renderReactionStripHtml() {
    return '<div class="kr-react-bar">' +
      BOOT.reactions.map(function (em) {
        return '<button type="button" class="kr-react-btn" data-react="' + em + '" title="Отправить реакцию">' + em + '</button>';
      }).join('') +
    '</div>';
  }
  function bindReactions() {
    stageEl.querySelectorAll('[data-react]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var em = btn.getAttribute('data-react');
        if (!state.roomId || !em) return;
        api('/api/krillion/rooms/' + encodeURIComponent(state.roomId) + '/react', {
          method: 'POST',
          body: JSON.stringify({ playerId: playerId, emoji: em }),
        }).catch(function () {});
      });
    });
  }

  function renderMpLobby() {
    stopRoundTicker();
    state.view = 'mp-lobby';
    var room = state.room;
    if (!room) return;
    var isHost = room.hostId === playerId;
    var inviteUrl = window.location.origin + '/krillion/room/' + room.roomId;

    var rosterHtml = room.players.map(function (p) {
      var isMe = p.playerId === playerId;
      return '<div class="kr-player-tile' + (isMe ? ' is-me' : '') + (p.connected ? '' : ' offline') + '">' +
        '<div class="kr-avatar" style="background:' + esc(p.color) + '">🦐</div>' +
        '<div class="kr-p-meta">' +
          '<div class="kr-p-name">' + (p.isHost ? '👑 ' : '') + esc(p.name) + (isMe ? ' (ты)' : '') + '</div>' +
          '<div class="kr-p-sub">' + (p.connected ? '● в лобби' : '○ переподключение') + (p.winsCount ? ' · 🏆 ' + p.winsCount : '') + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    var swatchesHtml = BOOT.colors.map(function (c) {
      return '<button type="button" class="kr-swatch' + (c === playerColor ? ' active' : '') + '" data-color="' + c + '" style="background:' + c + '" title="Цвет криля"></button>';
    }).join('');

    var packBtns = BOOT.packs.map(function (pk) {
      return '<button type="button" class="' + (room.config.pack === pk.id ? 'active' : '') + '" data-cfg-pack="' + pk.id + '"' + (isHost ? '' : ' disabled') + '>' + esc(pk.short) + '</button>';
    }).join('');
    var roundsBtns = [5, 7, 10].map(function (n) {
      return '<button type="button" class="' + (room.config.rounds === n ? 'active' : '') + '" data-cfg-rounds="' + n + '"' + (isHost ? '' : ' disabled') + '>' + n + '</button>';
    }).join('');
    var secBtns = [15, 25, 35].map(function (s) {
      return '<button type="button" class="' + (room.config.roundSeconds === s ? 'active' : '') + '" data-cfg-sec="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
    }).join('');

    var hostObj = room.players.find(function (p) { return p.isHost; });
    var startBlock = isHost
      ? '<button type="button" class="kr-btn kr-btn-pink kr-btn-pixel" id="mpStartBtn" style="width:100%;padding:15px">Ныряем вместе (' + room.players.length + ' игр.)</button>'
      : '<div style="text-align:center;padding:12px;border-radius:7px;background:rgba(56,217,240,0.12);border:1px solid rgba(56,217,240,0.35);font-size:12px;font-weight:700">Ждём, пока хост <b>' + esc(hostObj ? hostObj.name : '') + '</b> запустит погружение</div>';

    stageEl.innerHTML =
      '<div class="kr-hero">' +
        BOOT.logoSvg +
        '<p class="kr-subtitle">КОМНАТА ДУЭЛИ · ' + esc(room.roomId) + '</p>' +
      '</div>' +
      '<div class="kr-card surface-card">' +
        '<div class="kr-invite-box">' +
          '<div style="font-size:11px;font-weight:800;color:#7fe7ff;text-transform:uppercase">Отправь ссылку другу — он сразу попадёт на эту лодку:</div>' +
          '<div class="kr-invite-url">' +
            '<code>' + esc(inviteUrl) + '</code>' +
            '<button type="button" class="kr-btn kr-btn-cyan kr-btn-sm" id="copyInviteBtn">Ссылка</button>' +
            '<button type="button" class="kr-btn kr-btn-gold kr-btn-sm" id="copyDiscordInviteBtn">Для Discord</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:12px">' +
          '<div style="font-size:12px;font-weight:800">ЭКИПАЖ НА БОРТУ (' + room.players.length + ' / 12)</div>' +
          '<div class="kr-color-row"><span style="font-size:11px;color:#9fcbe6">Твой цвет:</span>' + swatchesHtml + '</div>' +
        '</div>' +
        '<div class="kr-roster">' + rosterHtml + '</div>' +
        '<div class="kr-cfg-grid">' +
          '<div class="kr-cfg-box"><label>Пак тем</label><div class="kr-seg">' + packBtns + '</div></div>' +
          '<div class="kr-cfg-box"><label>Раундов</label><div class="kr-seg">' + roundsBtns + '</div></div>' +
          '<div class="kr-cfg-box"><label>Таймер</label><div class="kr-seg">' + secBtns + '</div></div>' +
          '<div class="kr-cfg-box"><label>Одинаковый ответ</label><div class="kr-seg">' +
            '<button type="button" class="' + (room.config.collisionPenalty ? 'active' : '') + '" data-cfg-col="1"' + (isHost ? '' : ' disabled') + '>Штраф ×0.5</button>' +
            '<button type="button" class="' + (!room.config.collisionPenalty ? 'active' : '') + '" data-cfg-col="0"' + (isHost ? '' : ' disabled') + '>Без штрафа</button>' +
          '</div></div>' +
        '</div>' +
        '<div style="margin-top:14px">' + startBlock + '</div>' +
        renderReactionStripHtml() +
        '<div style="text-align:center;margin-top:10px"><button type="button" class="kr-btn kr-btn-ghost kr-btn-sm" id="leaveRoomBtn">← Выйти на главную</button></div>' +
      '</div>';

    document.getElementById('copyInviteBtn').addEventListener('click', function () {
      SFX.click();
      copyText(inviteUrl, 'Ссылка на комнату скопирована!');
    });
    document.getElementById('copyDiscordInviteBtn').addEventListener('click', function () {
      SFX.click();
      copyText('🦐 Залетай в дуэль KRILLION (' + room.roomId + ')! Кто нырнёт глубже?\n' + inviteUrl, 'Приглашение для Discord скопировано!');
    });
    document.getElementById('leaveRoomBtn').addEventListener('click', function () {
      SFX.click();
      if (window.history && window.history.pushState) window.history.pushState({}, '', '/krillion');
      renderHome();
    });

    stageEl.querySelectorAll('[data-color]').forEach(function (sw) {
      sw.addEventListener('click', function () {
        SFX.click();
        playerColor = sw.getAttribute('data-color');
        localStorage.setItem(LS_COLOR, playerColor);
        updateTopbar();
        joinCurrentRoom();
      });
    });

    if (isHost) {
      function patchCfg(patch) {
        SFX.click();
        api('/api/krillion/rooms/' + encodeURIComponent(room.roomId) + '/config', {
          method: 'POST',
          body: JSON.stringify(Object.assign({ playerId: playerId }, patch)),
        }).catch(function (err) { showToast(err.message); });
      }
      stageEl.querySelectorAll('[data-cfg-pack]').forEach(function (b) {
        b.addEventListener('click', function () { patchCfg({ pack: b.getAttribute('data-cfg-pack') }); });
      });
      stageEl.querySelectorAll('[data-cfg-rounds]').forEach(function (b) {
        b.addEventListener('click', function () { patchCfg({ rounds: Number(b.getAttribute('data-cfg-rounds')) }); });
      });
      stageEl.querySelectorAll('[data-cfg-sec]').forEach(function (b) {
        b.addEventListener('click', function () { patchCfg({ roundSeconds: Number(b.getAttribute('data-cfg-sec')) }); });
      });
      stageEl.querySelectorAll('[data-cfg-col]').forEach(function (b) {
        b.addEventListener('click', function () { patchCfg({ collisionPenalty: b.getAttribute('data-cfg-col') === '1' }); });
      });
      var startBtn = document.getElementById('mpStartBtn');
      if (startBtn) {
        startBtn.addEventListener('click', function () {
          api('/api/krillion/rooms/' + encodeURIComponent(room.roomId) + '/start', {
            method: 'POST',
            body: JSON.stringify({ playerId: playerId }),
          }).catch(function (err) { showToast(err.message); });
        });
      }
    }
    bindReactions();
  }

  function buildMpPeersHtml(room) {
    return room.players.map(function (p) {
      var done = p.answeredCurrent;
      return '<span class="kr-status-pill' + (done ? ' done' : '') + '">' +
        '<span class="kr-chip-dot" style="background:' + esc(p.color) + '"></span>' +
        esc(p.name) + (done ? ' ✓' : ' ⏳') +
      '</span>';
    }).join('');
  }

  function updateMpPlayingPeersOnly() {
    var box = document.getElementById('mpPeersStrip');
    if (box && state.room) box.innerHTML = buildMpPeersHtml(state.room);
  }

  function renderMpPlay() {
    stopRoundTicker();
    state.view = 'mp-play';
    var room = state.room;
    if (!room || !room.currentPrompt) return;
    var prompt = room.currentPrompt;
    var me = room.players.find(function (p) { return p.playerId === playerId; });
    var alreadyAnswered = (me && me.answeredCurrent) || state.mpSubmittedRound === room.roundIndex;

    var bodyForm = alreadyAnswered
      ? '<div style="text-align:center;padding:16px;border-radius:8px;background:rgba(93,226,165,0.14);border:2px solid #5de2a5;font-weight:800">✓ Твой ответ зафиксирован! Ждём остальных ныряльщиков...</div>' + renderReactionStripHtml()
      : '<form class="kr-answer-form" id="mpAnswerForm">' +
          '<input class="kr-input kr-answer-input" id="mpAnswerInput" placeholder="Введи самый редкий ответ (не совпади с другом!)..." maxlength="80" autocomplete="off" autofocus>' +
          '<button type="submit" class="kr-btn kr-btn-pink" id="mpSubmitBtn">Нырнуть ↓</button>' +
        '</form>' +
        '<div class="kr-retry-hint hidden" id="mpRetryHint"></div>' +
        '<div style="text-align:center;margin-top:8px;font-size:11px;color:#8cc4e3">RU / EN · 🧠 умная проверка Википедией · ошибка не блокирует раунд</div>';

    stageEl.innerHTML =
      '<div class="kr-card">' +
        '<div class="kr-hud-row">' +
          '<span class="kr-round-badge">РАУНД ' + (room.roundIndex + 1) + ' / ' + room.totalRounds + '</span>' +
          '<span class="kr-cat-badge">' + esc(prompt.category) + (room.config.collisionPenalty ? ' · ⚡ ×0.5' : '') + '</span>' +
          '<span class="kr-depth-hud">🌊 ' + fmtDepth(me ? me.totalDepth : 0) + '</span>' +
        '</div>' +
        '<div class="kr-timer-wrap"><div class="kr-timer-fill" id="krTimerFill"></div><div class="kr-timer-txt" id="krTimerTxt">' + room.config.roundSeconds + 'с</div></div>' +
        (prompt.constraint ? '<div style="text-align:center"><span class="kr-constraint-badge">' + esc(describeConstraintBadge(prompt.constraint)) + '</span></div>' : '') +
        '<h2 class="kr-prompt-title">' + esc(prompt.prompt) + '</h2>' +
        '<p class="kr-prompt-hint">' + esc(prompt.hint) + '</p>' +
        bodyForm +
        '<div class="kr-status-pills" id="mpPeersStrip">' + buildMpPeersHtml(room) + '</div>' +
      '</div>';

    if (alreadyAnswered) {
      bindReactions();
    } else {
      var inp = document.getElementById('mpAnswerInput');
      setTimeout(function () { if (inp) inp.focus(); }, 20);
      if (inp) {
        inp.addEventListener('input', function () {
          inp.classList.remove('kr-error');
        });
      }
      document.getElementById('mpAnswerForm').addEventListener('submit', function (e) {
        e.preventDefault();
        submitMpAnswer(inp ? inp.value : '');
      });
    }

    var totalMs = room.config.roundSeconds * 1000;
    countdownInterval = setInterval(function () {
      if (!state.room || state.room.phase !== 'playing' || !state.room.roundEndsAtMs) {
        stopRoundTicker();
        return;
      }
      var serverNow = Date.now() + state.clockOffsetMs;
      var leftMs = Math.max(0, state.room.roundEndsAtMs - serverNow);
      var leftSec = leftMs / 1000;
      var pct = clamp((leftMs / totalMs) * 100, 0, 100);
      var fill = document.getElementById('krTimerFill');
      var txt = document.getElementById('krTimerTxt');
      if (fill) {
        fill.style.width = pct.toFixed(1) + '%';
        fill.className = 'kr-timer-fill' + (leftSec <= 5 ? ' danger' : leftSec <= 10 ? ' warn' : '');
      }
      if (txt) txt.textContent = leftSec.toFixed(1) + 'с';
      var whole = Math.ceil(leftSec);
      if (whole <= 5 && whole > 0 && whole !== lastTickSec) {
        lastTickSec = whole;
        SFX.tick();
      }
    }, 90);
  }

  function submitMpAnswer(raw) {
    if (!state.room || state.mpSubmittedRound === state.room.roundIndex) return;
    var leftMs = state.room.roundEndsAtMs
      ? (state.room.roundEndsAtMs - (Date.now() + state.clockOffsetMs))
      : 0;
    var allowRetry = leftMs > 500;
    var inp = document.getElementById('mpAnswerInput');
    var hintEl = document.getElementById('mpRetryHint');
    var btn = document.getElementById('mpSubmitBtn');

    if (!(raw || '').trim() && allowRetry) {
      triggerInputShake(inp, hintEl, '❌ Введи ответ — таймер ещё идёт!');
      return;
    }

    state.mpSubmittedRound = state.room.roundIndex;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Проверка...';
    }

    api('/api/krillion/rooms/' + encodeURIComponent(state.room.roomId) + '/submit', {
      method: 'POST',
      body: JSON.stringify({ playerId: playerId, answer: raw, allowRetry: allowRetry }),
    }).then(function (data) {
      SFX.lock();
      if (data && data.state) {
        applyRoomState(data.state);
        if (data.state.phase === 'playing') renderMpPlay();
      }
    }).catch(function (err) {
      state.mpSubmittedRound = -1;
      var btnNow = document.getElementById('mpSubmitBtn');
      if (btnNow) {
        btnNow.disabled = false;
        btnNow.textContent = 'Нырнуть ↓';
      }
      if (err && err.status === 422) {
        var inpNow = document.getElementById('mpAnswerInput');
        var hintNow = document.getElementById('mpRetryHint');
        var mpPrompt = state.room && state.room.currentPrompt;
        var mpConstraintMsg = checkClientConstraint(raw, mpPrompt && mpPrompt.constraint);
        triggerInputShake(inpNow, hintNow, '❌ ' + (mpConstraintMsg || err.message));
      } else {
        showToast(err.message);
      }
    });
  }

  function renderMpReveal() {
    stopRoundTicker();
    state.view = 'mp-reveal';
    var room = state.room;
    if (!room || !room.lastRound) return;
    var lr = room.lastRound;
    var isHost = room.hostId === playerId;
    var isLast = room.roundIndex >= room.totalRounds - 1;

    var colorById = {};
    var depthById = {};
    room.players.forEach(function (p) { colorById[p.playerId] = p.color; depthById[p.playerId] = p.totalDepth; });

    var rows = lr.picks.map(function (pk) {
      var col = pk.collidedWith && pk.collidedWith.length > 0;
      var pColor = colorById[pk.playerId] || '#40d9ef';
      var ansText = pk.matched
        ? esc(pk.canonical) + (pk.fuzzyCorrected ? ' (опечатка ✓)' : '') + (pk.wikiVerified ? ' <span class="kr-wiki-badge" style="padding:1px 6px;font-size:10px;vertical-align:middle">🧠 Википедия</span>' : '')
        : (pk.rawInput ? '«' + esc(pk.rawInput) + '» — мимо' : 'Не успел');
      var subText = col
        ? '⚡ СТОЛКНОВЕНИЕ с ' + esc(pk.collidedWith.join(', ')) + ' (×0.5!)'
        : (pk.matched ? pk.rarityPct + '% игроков' : '');
      return '<div class="kr-mp-row' + (col ? ' collision' : '') + '" style="border-left-color:' + esc(pColor) + '">' +
        '<div class="kr-mp-player"><span class="kr-chip-dot" style="background:' + esc(pColor) + '"></span><span>' + esc(pk.playerName) + '</span></div>' +
        '<div class="kr-mp-ans">' + ansText + (subText ? '<small>' + subText + '</small>' : '') + '</div>' +
        '<span class="kr-tier-pill" style="color:' + esc(pk.color) + ';background:' + esc(BOOT.tiers[pk.tier].bg) + '">' + pk.emoji + ' ' + esc(pk.tierLabel) + '</span>' +
        '<div class="kr-mp-delta" style="color:' + esc(pk.color) + '">+' + pk.finalDepth + 'м<div style="font-family:var(--mono);font-size:10px;color:#9fcbe6">' + fmtDepth(depthById[pk.playerId]) + '</div></div>' +
      '</div>';
    }).join('');

    var samplePick = lr.picks[0];
    var spotlight = samplePick ? renderSpotlightHtml(samplePick.popularExamples, samplePick.trenchGems) : '';

    stageEl.innerHTML =
      '<div class="kr-card">' +
        '<div class="kr-hud-row">' +
          '<span class="kr-round-badge">ИТОГ РАУНДА ' + (lr.roundIndex + 1) + ' / ' + room.totalRounds + '</span>' +
          '<span class="kr-cat-badge">' + esc(lr.prompt.category) + '</span>' +
          '<span class="kr-depth-hud" id="mpRevealTimer">Автопереход...</span>' +
        '</div>' +
        '<div style="font-size:15px;font-weight:800;margin-bottom:8px;text-align:center">' + esc(lr.prompt.prompt) + '</div>' +
        '<div class="kr-mp-table">' + rows + '</div>' +
        spotlight +
        renderReactionStripHtml() +
        '<div style="display:flex;justify-content:center;margin-top:14px">' +
          '<button type="button" class="kr-btn kr-btn-cyan" id="mpNextBtn">' +
            (isHost ? (isLast ? 'Открыть пьедестал →' : 'Следующий раунд →') : 'Готов к следующему →') +
          '</button>' +
        '</div>' +
      '</div>';

    bindReactions();
    document.getElementById('mpNextBtn').addEventListener('click', function () {
      SFX.click();
      api('/api/krillion/rooms/' + encodeURIComponent(room.roomId) + '/next', {
        method: 'POST',
        body: JSON.stringify({ playerId: playerId }),
      }).catch(function () {});
    });

    countdownInterval = setInterval(function () {
      if (!state.room || state.room.phase !== 'reveal' || !state.room.revealEndsAtMs) {
        stopRoundTicker();
        return;
      }
      var left = Math.max(0, Math.ceil((state.room.revealEndsAtMs - (Date.now() + state.clockOffsetMs)) / 1000));
      var el = document.getElementById('mpRevealTimer');
      if (el) el.textContent = 'Далее через ' + left + 'с';
    }, 250);
  }

  function renderMpSummary() {
    stopRoundTicker();
    state.view = 'mp-summary';
    var room = state.room;
    if (!room) return;
    var isHost = room.hostId === playerId;
    var maxDepth = room.totalRounds * 1000;

    var winners = room.players.filter(function (p) { return room.winnerIds.indexOf(p.playerId) !== -1; });
    var winHeadline = winners.length > 1
      ? '🤝 НИЧЬЯ: ' + winners.map(function (w) { return w.name; }).join(' & ')
      : winners[0]
        ? '👑 ПОБЕДИТЕЛЬ: ' + winners[0].name
        : 'ЗАНЫР ЗАВЕРШЁН';

    var podiumHtml = room.players.map(function (p, idx) {
      var medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : ('#' + (idx + 1));
      var bar = (p.tiers || []).map(function (t) { return BOOT.tiers[t] ? BOOT.tiers[t].emoji : '⬜'; }).join('');
      return '<div class="kr-lb-row" style="border-left:4px solid ' + esc(p.color) + '">' +
        '<span class="kr-lb-rank">' + medal + '</span>' +
        '<div><b>' + esc(p.name) + '</b>' + (p.winsCount ? ' <small style="color:#ffbe4f">🏆 ' + p.winsCount + '</small>' : '') + '<div style="font-size:13px;margin-top:2px">' + bar + '</div></div>' +
        '<span class="kr-lb-depth">' + fmtDepth(p.totalDepth) + '</span>' +
        '<span style="font-size:11px;color:#9fcbe6">' + Math.round((p.totalDepth / maxDepth) * 100) + '%</span>' +
      '</div>';
    }).join('');

    var awardsHtml = '';
    if (room.awards) {
      var cards = [];
      if (room.awards.deepestPick) {
        cards.push('<div class="kr-award-card"><small>💎 Самый глубокий ответ</small><b>' + esc(room.awards.deepestPick.answer) + ' (+' + room.awards.deepestPick.depth + 'м)</b><span>' + esc(room.awards.deepestPick.playerName) + ' · ' + esc(room.awards.deepestPick.prompt) + '</span></div>');
      }
      if (room.awards.mostCleverTraps) {
        cards.push('<div class="kr-award-card"><small>🤡 Главный «Слишком умный»</small><b>' + esc(room.awards.mostCleverTraps.playerName) + '</b><span>Попался в ловушку ' + room.awards.mostCleverTraps.count + ' раз(а)</span></div>');
      }
      if (room.awards.mostCollisions) {
        cards.push('<div class="kr-award-card"><small>⚡ Магнит столкновений</small><b>' + esc(room.awards.mostCollisions.playerName) + '</b><span>Совпал с друзьями ' + room.awards.mostCollisions.count + ' раз(а)</span></div>');
      }
      if (cards.length) awardsHtml = '<div class="kr-awards-grid">' + cards.join('') + '</div>';
    }

    var historyHtml = (room.history || []).map(function (h) {
      var picksLine = h.picks.map(function (pk) {
        return '<span class="kr-spot-chip">' + esc(pk.playerName) + ': <b>' + esc(pk.canonical || pk.rawInput || '—') + '</b> ' + pk.emoji + ' +' + pk.finalDepth + 'м</span>';
      }).join('');
      return '<div class="kr-br-row" style="flex-direction:column;align-items:stretch;gap:6px">' +
        '<div class="kr-br-q">' + (h.roundIndex + 1) + '. ' + esc(h.prompt.prompt) + '</div>' +
        '<div class="kr-spot-list">' + picksLine + '</div>' +
      '</div>';
    }).join('');

    stageEl.innerHTML =
      '<div class="kr-card">' +
        '<div class="kr-summary-hero">' +
          '<div class="kr-summary-zone" style="color:#ffbe4f">ДУЭЛЬ ' + esc(room.roomId) + ' · ИГРА #' + room.seriesGame + '</div>' +
          '<div class="kr-summary-depth" style="font-size:clamp(18px,3.6vw,28px)">' + esc(winHeadline) + '</div>' +
        '</div>' +
        '<div style="margin-top:12px">' + podiumHtml + '</div>' +
        awardsHtml +
        '<details style="margin-top:10px"><summary style="cursor:pointer;font-size:12px;font-weight:700;color:#7fe7ff">📜 Разбор всех ' + room.totalRounds + ' раундов</summary><div class="kr-breakdown">' + historyHtml + '</div></details>' +
        renderReactionStripHtml() +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:14px">' +
          (isHost
            ? '<button type="button" class="kr-btn kr-btn-pink" id="mpRematchBtn">Реванш (новые вопросы)</button>'
            : '<span style="font-size:12px;color:#9fcbe6;align-self:center">Ждём реванш от хоста...</span>') +
          '<button type="button" class="kr-btn kr-btn-gold" id="mpShareBtn">Итоги в Discord</button>' +
          '<button type="button" class="kr-btn kr-btn-ghost" id="mpBackHomeBtn">На главную</button>' +
        '</div>' +
      '</div>';

    bindReactions();
    var rematchBtn = document.getElementById('mpRematchBtn');
    if (rematchBtn) {
      rematchBtn.addEventListener('click', function () {
        SFX.splash();
        api('/api/krillion/rooms/' + encodeURIComponent(room.roomId) + '/start', {
          method: 'POST',
          body: JSON.stringify({ playerId: playerId }),
        }).catch(function (err) { showToast(err.message); });
      });
    }
    document.getElementById('mpShareBtn').addEventListener('click', function () {
      var lines = ['🦐 KRILLION · Итоги дуэли (' + room.roomId + ')', winHeadline];
      room.players.forEach(function (p, i) {
        var bar = (p.tiers || []).map(function (t) { return BOOT.tiers[t] ? BOOT.tiers[t].emoji : '⬜'; }).join('');
        lines.push((i + 1) + '. ' + p.name + ' — ' + fmtDepth(p.totalDepth) + ' ' + bar);
      });
      lines.push('⚔ Сыграть реванш: ' + window.location.origin + '/krillion/room/' + room.roomId);
      copyText(lines.join('\n'), 'Итоги дуэли скопированы для Discord!');
    });
    document.getElementById('mpBackHomeBtn').addEventListener('click', function () {
      SFX.click();
      if (window.history && window.history.pushState) window.history.pushState({}, '', '/krillion');
      renderHome();
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // MODALS: LEADERBOARD & RULES
  // ══════════════════════════════════════════════════════════════════════════
  var modalBg = document.getElementById('krModalBg');
  var modalBox = document.getElementById('krModalBox');
  function closeModal() { modalBg.classList.remove('open'); }
  modalBg.addEventListener('click', function (e) { if (e.target === modalBg) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  function openLeaderboardModal(scope) {
    modalBg.classList.add('open');
    modalBox.innerHTML =
      '<div class="kr-modal-head"><h3>🏆 РЕЙТИНГ ГЛУБИНЫ</h3><button class="kr-btn kr-btn-ghost kr-btn-sm" id="closeModalBtn">✕</button></div>' +
      '<div class="kr-seg" style="margin-bottom:12px">' +
        '<button type="button" class="' + (scope === 'daily' ? 'active' : '') + '" data-lb-tab="daily">Сегодня (Ежедневный)</button>' +
        '<button type="button" class="' + (scope === 'alltime' ? 'active' : '') + '" data-lb-tab="alltime">Рекорды всех времён</button>' +
        '<button type="button" class="' + (scope === 'mine' ? 'active' : '') + '" data-lb-tab="mine">Мои заныры</button>' +
      '</div>' +
      '<div id="lbListBody" style="font-size:12px;color:#9fcbe6">Загрузка...</div>';

    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
    modalBox.querySelectorAll('[data-lb-tab]').forEach(function (b) {
      b.addEventListener('click', function () { SFX.click(); openLeaderboardModal(b.getAttribute('data-lb-tab')); });
    });

    if (scope === 'mine') {
      var hist = loadLocalHistory();
      var body = document.getElementById('lbListBody');
      if (!hist.length) {
        body.innerHTML = '<div style="padding:18px;text-align:center">Ты ещё не совершал погружений — время нырнуть!</div>';
        return;
      }
      body.innerHTML = hist.map(function (h, i) {
        var bar = (h.tiers || []).map(function (t) { return BOOT.tiers[t] ? BOOT.tiers[t].emoji : '⬜'; }).join('');
        return '<div class="kr-lb-row">' +
          '<span class="kr-lb-rank">#' + (i + 1) + '</span>' +
          '<div><b>' + esc(String(h.mode || 'daily').toUpperCase()) + '</b> <small style="color:#8cc4e3">' + esc(h.dayKey || '') + '</small><div>' + bar + '</div></div>' +
          '<span class="kr-lb-depth">' + fmtDepth(h.totalDepth) + '</span>' +
          '<span style="font-size:10px;color:#8cc4e3">/ ' + fmtDepth(h.maxDepth || 7000) + '</span>' +
        '</div>';
      }).join('');
      return;
    }

    api('/api/krillion/leaderboard?scope=' + encodeURIComponent(scope)).then(function (data) {
      var body = document.getElementById('lbListBody');
      if (!body) return;
      if (!data.entries || !data.entries.length) {
        body.innerHTML = '<div style="padding:18px;text-align:center">Пока пусто — стань первым покорителем впадины!</div>';
        return;
      }
      body.innerHTML = data.entries.map(function (e, i) {
        var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ('#' + (i + 1));
        return '<div class="kr-lb-row">' +
          '<span class="kr-lb-rank">' + medal + '</span>' +
          '<div><b>' + esc(e.playerName) + '</b> <small style="color:#8cc4e3">' + esc(e.bracketTitle) + '</small></div>' +
          '<span class="kr-lb-depth">' + fmtDepth(e.totalDepth) + '</span>' +
          '<span style="font-size:10px;color:#8cc4e3">' + esc(e.mode) + '</span>' +
        '</div>';
      }).join('');
    }).catch(function () {
      var body = document.getElementById('lbListBody');
      if (body) body.textContent = 'Не удалось загрузить рейтинг.';
    });
  }

  function openRulesModal() {
    modalBg.classList.add('open');
    var tierOrder = ['krillion', 'deep_cut', 'rare', 'schooler', 'too_clever', 'plankton', 'miss'];
    var listHtml = tierOrder.map(function (id) {
      var t = BOOT.tiers[id];
      return '<div class="kr-lb-row" style="border-left:4px solid ' + esc(t.color) + '">' +
        '<span style="font-size:16px">' + t.emoji + '</span>' +
        '<div><b style="color:' + esc(t.color) + '">' + esc(t.label) + '</b><div style="font-size:11px;color:#a8d6f0">' + esc(t.tagline) + '</div></div>' +
        '<span class="kr-lb-depth">+' + t.depth + 'м</span>' +
        '<span style="font-size:10px;color:#8cc4e3">' + t.points + ' очк.</span>' +
      '</div>';
    }).join('');
    modalBox.innerHTML =
      '<div class="kr-modal-head"><h3>📖 КАК ИГРАТЬ В KRILLION 2.0</h3><button class="kr-btn kr-btn-ghost kr-btn-sm" id="closeModalBtn">✕</button></div>' +
      '<p style="font-size:12px;line-height:1.55;color:#cfeafb;margin-top:0">Это викторина наоборот: <b>называй самый РЕДКИЙ правильный ответ</b>, который никто другой не вспомнит. Чем реже ответ — тем глубже твой криль погружается в океан (до 7 000 м!).</p>' +
      '<p style="font-size:12px;line-height:1.55;color:#a8f5d0"><b>🔄 Безопасные попытки:</b> если ответ не найден, раунд не заканчивается — можно сразу вписать другой вариант, пока тикает таймер!<br><b>🧠 Умная Википедия:</b> редкие реальные ответы вне базы автоматически проверяются через Википедию и приносят до +1000 м!</p>' +
      '<p style="font-size:12px;line-height:1.55;color:#ffd885"><b>⚡ Правило дуэлей с друзьями:</b> если двое игроков в комнате написали <b>одинаковый</b> ответ в одном раунде, происходит <b>Столкновение</b> — глубина обоих режется вдвое! Придётся читать мысли друга.</p>' +
      listHtml;
    document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  }

  // ── Boot sequence ──
  fetchDailyMeta();
  if (BOOT.roomId) {
    enterRoom(BOOT.roomId, false);
  } else {
    renderHome();
  }
})();
`;

export function renderKrillionPage(options: RenderKrillionPageOptions): string {
  const isRoom = Boolean(options.roomId);
  const title = isRoom
    ? `Дуэль ${options.roomId} — KRILLION · The Daily Dive`
    : options.challengeFrom
      ? `Вызов от ${options.challengeFrom} — KRILLION · The Daily Dive`
      : `KRILLION — Ежедневное погружение · Заныр #${options.diveNumber}`;
  const topicFloor = Math.floor(KRILLION_PROMPTS.length / 100) * 100;
  const topicCounterLabel = `${String(topicFloor).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}+ тем · Вики-проверка`;
  const description = isRoom
    ? `Живая дуэль в KRILLION (комната ${options.roomId}): 7 тем, 25 секунд на ответ, чем реже ответ — тем глубже! Подключайся по ссылке.`
    : options.challengeFrom
      ? `${options.challengeFrom} нырнул на ${options.challengeTargetDepth ?? 0} м в KRILLION. Попробуй превзойти результат на тех же вопросах!`
      : `Викторина наоборот (${topicCounterLabel}): 7 тем · 25 секунд · чем реже ответ, тем глубже погружение. Играй один или соревнуйся с друзьями по ссылке!`;

  const ogUrl = options.publicBaseUrl
    ? `${options.publicBaseUrl.replace(/\/$/, '')}${isRoom ? `/krillion/room/${options.roomId}` : '/krillion'}`
    : '';

  const bootPayload = JSON.stringify({
    roomId: options.roomId ?? null,
    diveNumber: options.diveNumber,
    dayKey: options.dayKey,
    challenge:
      options.challengeSeed && options.challengeFrom
        ? {
            seed: options.challengeSeed,
            pack: options.challengePack ?? 'mix',
            from: options.challengeFrom,
            targetDepth: options.challengeTargetDepth ?? 0,
          }
        : null,
    packs: KRILLION_PACKS,
    tiers: KRILLION_TIERS,
    colors: KRILLION_KRILL_COLORS,
    reactions: ALLOWED_REACTIONS,
    logoSvg: KRILLION_LOGO_SVG,
    credit: SERVER_CREDIT,
    promptCount: KRILLION_PROMPTS.length,
    answerCount: KRILLION_BASE_PROMPTS.reduce((sum, p) => sum + p.answers.length, 0),
  }).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:type" content="website">
${ogUrl ? `<meta property="og:url" content="${escape(ogUrl)}">` : ''}
<meta name="theme-color" content="#38d9f0">
<link rel="icon" href="${KRILLION_FAVICON}">
${KRILLION_FONT_LINKS}
<style>${KRILLION_STYLE}</style>
</head>
<body class="surface-ui">
<canvas id="oceanCanvas" aria-hidden="true"></canvas>
<div class="crt-overlay" aria-hidden="true"></div>

<aside class="depth-rail" aria-hidden="true">
  <div class="depth-rail-track"></div>
  <div id="depthPinsHost"></div>
  <div class="depth-tick">0м</div>
  <div class="depth-tick">1500м</div>
  <div class="depth-tick">3000м</div>
  <div class="depth-tick">4500м</div>
  <div class="depth-tick">6000м</div>
  <div class="depth-tick">7000м</div>
</aside>

<header class="kr-topbar">
  <div class="kr-top-group">
    <a class="kr-chip" href="/games">← Игры</a>
  </div>
  <div class="kr-top-group kr-top-actions">
    <button type="button" class="kr-chip" id="nickBtn" title="Сменить ник">Ныряльщик</button>
    <button type="button" class="kr-chip" id="lbBtn">Топ</button>
    <button type="button" class="kr-chip" id="rulesBtn">Правила</button>
    <button type="button" class="kr-chip" id="soundBtn">Звук: ВКЛ</button>
    <button type="button" class="kr-chip" id="crtBtn">CRT: ВКЛ</button>
  </div>
</header>

<main class="kr-shell">
  <div class="kr-stage" id="krStage"></div>
</main>

<div class="kr-modal-bg" id="krModalBg" role="dialog" aria-modal="true">
  <div class="kr-modal" id="krModalBox"></div>
</div>

<div class="kr-toast" id="krToast" role="status" aria-live="polite"></div>

<script id="krillionBoot" type="application/json">${bootPayload}</script>
<script>${KRILLION_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
