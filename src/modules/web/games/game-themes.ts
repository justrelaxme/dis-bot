import type { PartyGameId } from './hub-core.js';

export type GameLayoutArchetype = 'theater' | 'tabletop' | 'studio_chat';

export interface GameThemeSpec {
  fontLink: string;
  themeColor: string;
  colorScheme: 'dark' | 'light';
  layout: GameLayoutArchetype;
  mastheadHtml: string;
  sceneHtml: string;
  css: string;
  label: string;
}

const LOCAL_FONT_LINK = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

/**
 * Единая WCAG AA+ контрастная база для всех 8 светлых тем
 * (spy, draw, gartic, wavelength, monopoly, whoami, alias, wordle).
 * Обеспечивает чёткий тёмный текст, пилюли HUD, шторку экипажа/чата, док, полоску приглашения,
 * поля ввода, кнопки (в т.ч. :disabled) и безопасные перегрузки инлайновых пастелей.
 */
const LIGHT_SCHEME_BASE_CSS = `
body[data-scheme="light"] {
  --ink: #18181b;
  --muted: #4b5563;
  --line: rgba(24, 24, 27, 0.2);
  --panel: rgba(255, 255, 255, 0.94);
  --panel-hi: #ffffff;
  --hud-bg: rgba(255, 255, 255, 0.92);
  --hud-border: rgba(24, 24, 27, 0.22);
  --hud-ink: #18181b;
  --drawer-bg: #fffdf8;
  color: var(--ink);
}
body[data-scheme="light"] .pr-title-pill {
  background: color-mix(in srgb, var(--ac) 16%, #ffffff);
  border: 1.5px solid color-mix(in srgb, var(--ac) 56%, #18181b);
  color: var(--ink);
  box-shadow: 0 5px 16px rgba(24, 24, 27, 0.12);
}
body[data-scheme="light"] .pr-code-pill {
  background: rgba(255, 255, 255, 0.94);
  border: 1.5px solid rgba(24, 24, 27, 0.24);
  color: #0f172a;
  box-shadow: 0 5px 14px rgba(24, 24, 27, 0.1);
}
body[data-scheme="light"] .pr-code-pill:hover {
  background: color-mix(in srgb, var(--ac) 16%, #ffffff);
  border-color: var(--ac);
}
body[data-scheme="light"] .pr-chip {
  background: rgba(255, 255, 255, 0.92);
  border: 1.5px solid rgba(24, 24, 27, 0.22);
  color: var(--ink);
  box-shadow: 0 5px 14px rgba(24, 24, 27, 0.1);
}
body[data-scheme="light"] .pr-chip:hover {
  background: color-mix(in srgb, var(--ac) 12%, #ffffff);
  border-color: var(--ac);
}
body[data-scheme="light"] .pr-drawer-backdrop {
  background: rgba(15, 23, 42, 0.36);
}
body[data-scheme="light"] .pr-drawer {
  background: var(--drawer-bg);
  border-left: 2px solid var(--line);
  color: var(--ink);
  box-shadow: -14px 0 40px rgba(24, 24, 27, 0.18);
  backdrop-filter: none;
}
body[data-scheme="light"] .pr-drawer-live { color: #047857; }
body[data-scheme="light"] .pr-floating-crew,
body[data-scheme="light"] .pr-quick-react-btn {
  background: rgba(255, 255, 255, 0.94);
  border: 1.5px solid rgba(24, 24, 27, 0.24);
  color: var(--ink);
  box-shadow: 0 8px 22px rgba(24, 24, 27, 0.14);
}
body[data-scheme="light"] .pr-quick-react-pop {
  background: #ffffff;
  border: 1.5px solid rgba(24, 24, 27, 0.22);
  box-shadow: 0 10px 28px rgba(24, 24, 27, 0.18);
}
body[data-scheme="light"] .p-card {
  background: var(--panel);
  border-color: var(--line);
  color: var(--ink);
  box-shadow: 0 10px 28px rgba(24, 24, 27, 0.09);
  backdrop-filter: none;
}
body[data-scheme="light"] .p-card-glow {
  border-color: color-mix(in srgb, var(--ac) 60%, rgba(24, 24, 27, 0.24));
  box-shadow: 0 12px 30px rgba(24, 24, 27, 0.12);
}
body[data-scheme="light"] .p-sub { color: var(--muted); }
body[data-scheme="light"] .p-label { color: var(--muted); }
body[data-scheme="light"] .p-btn-primary {
  color: #ffffff;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.22);
}
body[data-scheme="light"] .p-btn-primary:disabled {
  background: #cbd5e1;
  color: #334155;
  border: 1.5px solid #94a3b8;
  text-shadow: none;
  opacity: 0.94;
  box-shadow: none;
}
body[data-scheme="light"] .p-btn-ghost,
body[data-scheme="light"] .p-btn-sec {
  background: rgba(24, 24, 27, 0.06);
  border-color: rgba(24, 24, 27, 0.24);
  color: var(--ink);
}
body[data-scheme="light"] .p-btn-ghost:hover:not(:disabled),
body[data-scheme="light"] .p-btn-sec:hover:not(:disabled) {
  background: rgba(24, 24, 27, 0.11);
  border-color: var(--ac);
}
body[data-scheme="light"] .p-input {
  background: #ffffff;
  border: 1.5px solid rgba(24, 24, 27, 0.26);
  color: var(--ink);
}
body[data-scheme="light"] .p-input::placeholder { color: #71717a; }
body[data-scheme="light"] .p-seg button {
  background: rgba(24, 24, 27, 0.05);
  border-color: rgba(24, 24, 27, 0.2);
  color: var(--ink);
}
body[data-scheme="light"] .p-seg button.active {
  background: var(--ac);
  color: #ffffff;
  border-color: transparent;
}
body[data-scheme="light"] .p-badge,
body[data-scheme="light"] .p-pill {
  background: rgba(24, 24, 27, 0.06);
  border: 1.5px solid rgba(24, 24, 27, 0.2);
  color: var(--ink);
}
body[data-scheme="light"] .p-timer {
  background: color-mix(in srgb, var(--ac) 16%, #ffffff);
  border-color: color-mix(in srgb, var(--ac) 72%, #18181b);
  color: #0f172a;
}
body[data-scheme="light"] .p-timer.warn {
  background: #fef3c7;
  border-color: #d97706;
  color: #78350f;
}
body[data-scheme="light"] .p-timer.danger {
  background: #fee2e2;
  border-color: #dc2626;
  color: #991b1b;
}
body[data-scheme="light"] .p-invite-strip {
  background: rgba(255, 255, 255, 0.92);
  border-color: rgba(24, 24, 27, 0.22);
  color: var(--ink);
  box-shadow: 0 6px 18px rgba(24, 24, 27, 0.08);
  backdrop-filter: none;
}
body[data-scheme="light"] .p-invite-lbl { color: var(--muted); opacity: 1; }
body[data-scheme="light"] .p-invite-code { color: #0f172a; }
body[data-scheme="light"] .pr-roster-item {
  background: rgba(24, 24, 27, 0.045);
  border-color: rgba(24, 24, 27, 0.14);
  color: var(--ink);
}
body[data-scheme="light"] .pr-roster-item.me {
  background: color-mix(in srgb, var(--ac) 14%, #ffffff);
  border-color: var(--ac);
}
body[data-scheme="light"] .pr-av {
  border-color: rgba(24, 24, 27, 0.28);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
}
body[data-scheme="light"] .pr-chat-log {
  background: rgba(24, 24, 27, 0.045);
  border: 1.5px solid rgba(24, 24, 27, 0.16);
  color: var(--ink);
}
body[data-scheme="light"] .pr-msg {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(24, 24, 27, 0.1);
  color: var(--ink);
}
body[data-scheme="light"] .pr-msg b {
  text-shadow: 0 0 1px rgba(0, 0, 0, 0.45);
}
body[data-scheme="light"] .pr-msg.system {
  background: #e0f2fe;
  border-left-color: #0284c7;
  color: #0c4a6e;
}
body[data-scheme="light"] .pr-msg.guess_ok {
  background: #d1fae5;
  border-left-color: #059669;
  color: #065f46;
}
body[data-scheme="light"] .pr-msg.guess_close {
  background: #fef3c7;
  border-left-color: #d97706;
  color: #92400e;
}
body[data-scheme="light"] .pr-react-btn {
  background: rgba(255, 255, 255, 0.9);
  border-color: rgba(24, 24, 27, 0.2);
}
body[data-scheme="light"] .pr-modal-bg {
  background: rgba(15, 23, 42, 0.52);
}
body[data-scheme="light"] .pr-modal {
  background: #fffdf8;
  border: 2px solid var(--ac);
  color: var(--ink);
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.25);
}
body[data-scheme="light"] .pr-av-pick {
  background: rgba(24, 24, 27, 0.05);
  border-color: rgba(24, 24, 27, 0.18);
}
body[data-scheme="light"] .drw-col { border-color: rgba(24, 24, 27, 0.35); }
body[data-scheme="light"] .pr-toast {
  background: #18181b;
  color: #ffffff;
  border-color: var(--ac);
}

/* Безопасные контрастные перегрузки инлайновых пастельных цветов внутри светлых .p-card */
body[data-scheme="light"] .p-card [style*="color:#fff"]:not(.p-btn):not(.p-btn *):not(.drw-pick-card):not(.drw-pick-card *):not(.gar-bubble):not(.gar-bubble *):not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-vote-box *):not(.spy-win-banner *):not(.als-podium *):not(.als-act-btn):not(.als-act-btn *):not(.wrd-tile):not(.wrd-key):not(.wrd-secret-tile):not(.who-sticky),
body[data-scheme="light"] .p-card [style*="color: #fff"]:not(.p-btn):not(.p-btn *):not(.drw-pick-card):not(.gar-bubble):not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#f8fafc"]:not(.p-btn):not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *):not(.als-act-btn),
body[data-scheme="light"] .p-card [style*="color:#f1f5f9"]:not(.p-btn):not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#e2e8f0"]:not(.p-btn):not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#cbd5e1"]:not(.p-btn):not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *) {
  color: var(--ink) !important;
}
body[data-scheme="light"] .p-card [style*="color:#fde047"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *):not(.als-podium *),
body[data-scheme="light"] .p-card [style*="color:#fef08a"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#fcd34d"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#fde68a"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *) {
  color: #92400e !important;
}
body[data-scheme="light"] .p-card [style*="color:#7dd3fc"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *):not(.als-podium *),
body[data-scheme="light"] .p-card [style*="color:#bae6fd"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#67e8f9"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *) {
  color: #0369a1 !important;
}
body[data-scheme="light"] .p-card [style*="color:#fda4af"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-vote-box *):not(.spy-win-banner *):not(.als-podium *),
body[data-scheme="light"] .p-card [style*="color:#fecdd3"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-vote-box *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#fca5a5"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *) {
  color: #be123c !important;
}
body[data-scheme="light"] .p-card [style*="color:#6ee7b7"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#a7f3d0"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#bbf7d0"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *),
body[data-scheme="light"] .p-card [style*="color:#d1fae5"]:not(.spy-card-spy *):not(.spy-card-civ *):not(.spy-win-banner *) {
  color: #047857 !important;
}
body[data-scheme="light"] .p-card [style*="color:#d8b4fe"]:not(.spy-card-spy *):not(.spy-card-civ *),
body[data-scheme="light"] .p-card [style*="color:#e9d5ff"]:not(.spy-card-spy *):not(.spy-card-civ *) {
  color: #6d28d9 !important;
}
body[data-scheme="light"] .p-card [style*="color:#9eb2cf"]:not(.spy-card-spy *):not(.spy-card-civ *),
body[data-scheme="light"] .p-card [style*="color:#94a3b8"]:not(.spy-card-spy *):not(.spy-card-civ *) {
  color: var(--muted) !important;
}
`;

const GAME_THEMES: Record<PartyGameId, GameThemeSpec> = {
  /* ── 1. CODENAMES: Секретный стол разведки (ореховый стол + манила-папки + штамп TOP SECRET) ── */
  codenames: {
    label: 'Секретный стол разведки',
    themeColor: '#1b110a',
    colorScheme: 'dark',
    layout: 'tabletop',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-cn">' +
        '<span class="mh-cn-tab">FILE #05-X</span>' +
        '<div class="mh-cn-body">' +
          '<span class="mh-cn-title">КОДОВЫЕ ИМЕНА // ДОСЬЕ 5×5</span>' +
          '<span class="mh-cn-stamp">TOP SECRET</span>' +
        '</div>' +
      '</div>',
    sceneHtml:
      '<div class="cn-desk-lamp"></div>' +
      '<svg class="cn-desk-ring" viewBox="0 0 180 180" fill="none">' +
        '<circle cx="90" cy="90" r="68" stroke="rgba(180,126,66,0.16)" stroke-width="5" stroke-dasharray="14 6 42 5"/>' +
        '<circle cx="90" cy="90" r="62" stroke="rgba(110,66,28,0.12)" stroke-width="2"/>' +
      '</svg>' +
      '<div class="cn-desk-stamp">TOP SECRET // EYES ONLY</div>',
    css: `
body[data-game="codenames"] {
  --bg: #1b110a;
  --ac: #c82333 !important;
  --ac2: #1d4ed8 !important;
  --ink: #23180e;
  --muted: #614d36;
  --line: rgba(94, 67, 36, 0.36);
  --panel: linear-gradient(180deg, #f3e6c8 0%, #e7d4aa 100%);
  --hud-bg: rgba(34, 19, 10, 0.88);
  --hud-border: rgba(212, 164, 89, 0.5);
  --hud-ink: #f5e7c9;
  --drawer-bg: #f1e3c2;
  --display: 'JetBrains Mono', 'Unbounded', monospace;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
  color: #f4e8cd;
}
body[data-game="codenames"] .pr-bg {
  background:
    repeating-linear-gradient(90deg, rgba(64, 38, 19, 0.22) 0 2px, transparent 2px 18px),
    repeating-linear-gradient(180deg, rgba(255, 200, 120, 0.03) 0 3px, rgba(0, 0, 0, 0.14) 3px 9px),
    radial-gradient(65% 55% at 50% 0%, rgba(245, 193, 98, 0.24), transparent 64%),
    linear-gradient(180deg, #27180e 0%, #170e08 100%);
}
.cn-desk-lamp {
  position: absolute; top: -120px; left: 50%; transform: translateX(-50%);
  width: min(920px, 110vw); height: 420px;
  background: radial-gradient(ellipse at 50% 20%, rgba(255, 214, 130, 0.22), rgba(255, 180, 70, 0.06) 48%, transparent 72%);
}
.cn-desk-ring { position: absolute; right: 28px; bottom: 26px; width: 170px; height: 170px; opacity: 0.7; }
.cn-desk-stamp {
  position: absolute; left: 26px; bottom: 64px;
  font-family: var(--mono); font-size: 13px; letter-spacing: 0.22em;
  color: rgba(215, 58, 73, 0.22); border: 2px solid rgba(215, 58, 73, 0.2);
  padding: 5px 12px; transform: rotate(-6deg);
}
/* Мастхед Codenames: манила-папка с язычком и штампом TOP SECRET */
.mh-cn {
  display: inline-flex; flex-direction: column; align-items: flex-start;
  max-width: 100%;
}
.mh-cn-tab {
  padding: 3px 14px 2px; border-radius: 6px 6px 0 0;
  background: #e3cea0; border: 1.5px solid #a88758; border-bottom: none;
  font-family: var(--mono); font-size: 10px; font-weight: 800;
  letter-spacing: 0.14em; color: #5b401e; margin-left: 14px;
}
.mh-cn-body {
  display: inline-flex; align-items: center; gap: 14px; flex-wrap: wrap; justify-content: center;
  padding: 10px 20px; border-radius: 6px;
  background: linear-gradient(180deg, #f5e9cc 0%, #e7d4aa 100%);
  border: 1.5px solid #a88758;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 250, 235, 0.8);
}
.mh-cn-title {
  font-family: var(--mono);
  font-size: clamp(14px, 2vw, 20px); font-weight: 700;
  letter-spacing: 0.08em; color: #23180e;
}
.mh-cn-stamp {
  padding: 3px 9px; border-radius: 3px;
  border: 2.5px solid #b91c1c; color: #b91c1c;
  font-family: var(--mono); font-size: 11px; font-weight: 800;
  letter-spacing: 0.16em; transform: rotate(-6deg);
  box-shadow: inset 0 0 0 1px rgba(185, 28, 28, 0.25);
}
body[data-game="codenames"] .pr-title-pill {
  background: rgba(153, 27, 27, 0.88);
  border: 1.5px solid #d4a459; color: #fef3c7; border-radius: 5px; letter-spacing: 0.04em;
}
body[data-game="codenames"] .pr-code-pill {
  background: rgba(34, 20, 11, 0.9); border-color: rgba(212, 164, 89, 0.55); color: #fde68a; border-radius: 5px;
}
body[data-game="codenames"] .pr-chip {
  background: rgba(34, 20, 11, 0.9); border-color: rgba(212, 164, 89, 0.42); color: #f4e6c8; border-radius: 5px;
}
body[data-game="codenames"] .pr-drawer {
  background: linear-gradient(180deg, #f3e6c8 0%, #e4cfa2 100%);
  border-left: 2px solid #a88758; color: #21170e; backdrop-filter: none;
}
body[data-game="codenames"] .pr-drawer-head { border-bottom-color: rgba(120, 86, 44, 0.35); }
body[data-game="codenames"] .pr-drawer-live { color: #991b1b; }
body[data-game="codenames"] .p-card:not(.cn-win-banner) {
  position: relative;
  background: linear-gradient(180deg, #f5e9cc 0%, #e8d6ae 100%);
  border: 1.5px solid #a88758;
  border-radius: 6px;
  color: #21170e;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 250, 235, 0.72);
  backdrop-filter: none;
}
body[data-game="codenames"] .cn-win-banner.red {
  background: linear-gradient(135deg, #991b1b, #450a0a); border: 2px solid #fca5a5; color: #ffffff;
}
body[data-game="codenames"] .cn-win-banner.blue {
  background: linear-gradient(135deg, #1e3a8a, #0f172a); border: 2px solid #93c5fd; color: #ffffff;
}
body[data-game="codenames"] .p-label { color: #6e5230; }
body[data-game="codenames"] .p-sub { color: #5b462c; }
body[data-game="codenames"] .p-btn-primary {
  background: linear-gradient(180deg, #b91c1c, #991b1b);
  color: #fef3c7; border-radius: 5px; box-shadow: 0 4px 0 #5c1010;
}
body[data-game="codenames"] .p-btn-primary:disabled,
body[data-game="codenames"] .p-btn-gold:disabled {
  background: #6e141c; color: #fff8eb; border: 1.5px solid #4a0d13;
  box-shadow: 0 2px 0 #4a0d13; opacity: 0.62;
}
body[data-game="codenames"] .p-btn-ghost,
body[data-game="codenames"] .p-btn-sec {
  background: rgba(94, 67, 36, 0.12); border-color: rgba(94, 67, 36, 0.42);
  color: #2a1d10; border-radius: 5px;
}
body[data-game="codenames"] .p-input {
  background: #fdf8ec; border: 1.5px solid #9c7f4c; color: #1f160d; border-radius: 4px;
}
body[data-game="codenames"] .p-seg button {
  background: rgba(94, 67, 36, 0.1); border-color: rgba(94, 67, 36, 0.35); color: #2b1e11; border-radius: 4px;
}
body[data-game="codenames"] .p-seg button.active { background: #991b1b; color: #fef3c7; }
body[data-game="codenames"] .p-badge,
body[data-game="codenames"] .p-pill {
  background: rgba(94, 67, 36, 0.12); border-color: rgba(94, 67, 36, 0.35); color: #23180e;
}
body[data-game="codenames"] .p-timer { background: #fef3c7; border-color: #92400e; color: #78350f; }
body[data-game="codenames"] .p-invite-strip {
  background: linear-gradient(180deg, #f3e6c8, #e6d3a7);
  border: 1.5px solid #a88758; border-radius: 6px; color: #21170e; backdrop-filter: none;
}
body[data-game="codenames"] .p-invite-lbl { color: #6e5230; opacity: 1; }
body[data-game="codenames"] .p-invite-code { color: #991b1b; }
body[data-game="codenames"] .pr-roster-item {
  background: rgba(255, 250, 236, 0.72); border-color: rgba(120, 86, 44, 0.34); color: #23180e;
}
body[data-game="codenames"] .pr-chat-log {
  background: #f9f1dc; border: 1.5px solid #b59763; color: #23180e; border-radius: 5px;
}
body[data-game="codenames"] .pr-msg { background: rgba(255, 252, 244, 0.92); color: #23180e; }
body[data-game="codenames"] .pr-msg.system { background: #e8dcc0; border-left-color: #991b1b; color: #451a03; }
body[data-game="codenames"] .pr-msg.guess_ok { background: #d1fae5; border-left-color: #059669; color: #065f46; }
body[data-game="codenames"] .pr-react-btn { background: #fbf4e2; border-color: #b59763; }
body[data-game="codenames"] .pr-modal { background: #f3e6c8; border-color: #9a7438; color: #23180e; }
body[data-game="codenames"] .cn-card {
  border-radius: 6px; border: 2px solid #b09362;
  background: linear-gradient(180deg, #fcf7ea 0%, #efe2c4 100%);
  color: #1f160d;
  box-shadow: 0 3px 0 #a38552, 0 5px 10px rgba(0, 0, 0, 0.18);
  font-family: var(--mono);
}
body[data-game="codenames"] .cn-card:hover:not(.revealed) { border-color: #991b1b; }
body[data-game="codenames"] .cn-card.key-red { border-color: #b91c1c; background: linear-gradient(180deg, #fde8e8, #f7c6c6); color: #5c0f15; }
body[data-game="codenames"] .cn-card.key-blue { border-color: #1d4ed8; background: linear-gradient(180deg, #e0edff, #c5dcfc); color: #102a5c; }
body[data-game="codenames"] .cn-card.key-neutral { border-color: #a68b5b; background: linear-gradient(180deg, #f3e6c8, #e5d2a7); color: #3f2f1a; }
body[data-game="codenames"] .cn-card.key-assassin { border-color: #18181b; background: linear-gradient(180deg, #27272a, #09090b); color: #fca5a5; }
body[data-game="codenames"] .cn-card.revealed.col-red { background: linear-gradient(135deg, #c81e3a, #881326); border-color: #fca5a5; color: #fff; }
body[data-game="codenames"] .cn-card.revealed.col-blue { background: linear-gradient(135deg, #2563eb, #1e3a8a); border-color: #93c5fd; color: #fff; }
body[data-game="codenames"] .cn-card.revealed.col-neutral { background: linear-gradient(135deg, #d6c39c, #b79f72); border-color: #8c7349; color: #2b2114; }
body[data-game="codenames"] .cn-card.revealed.col-assassin { background: linear-gradient(135deg, #18181b, #450a0a); border-color: #ef4444; color: #fecaca; }
body[data-game="codenames"] .cn-team-box.red { background: rgba(185, 28, 28, 0.1); border-color: #b91c1c; }
body[data-game="codenames"] .cn-team-box.blue { background: rgba(29, 78, 216, 0.1); border-color: #1d4ed8; }
body[data-game="codenames"] .cn-member-row { background: rgba(255, 251, 240, 0.8); border-color: rgba(120, 86, 44, 0.3); color: #21170e; }
body[data-game="codenames"] .cn-role-tag.cap { background: #92400e; color: #fef3c7; border-color: #78350f; }
body[data-game="codenames"] .cn-role-tag.op { background: rgba(94, 67, 36, 0.15); color: #3f2d18; border-color: rgba(94, 67, 36, 0.35); }
body[data-game="codenames"] .cn-score-pill.red { background: #991b1b; border-color: #7f1d1d; color: #fff5f5; }
body[data-game="codenames"] .cn-score-pill.blue { background: #1e3a8a; border-color: #1e40af; color: #eff6ff; }
body[data-game="codenames"] .cn-clue-pill.red { background: #991b1b; border-color: #fca5a5; color: #ffffff; }
body[data-game="codenames"] .cn-clue-pill.blue { background: #1e3a8a; border-color: #93c5fd; color: #ffffff; }
body[data-game="codenames"] .cn-num-btn { background: #fbf4e2; border-color: #a88d5b; color: #21170e; }
body[data-game="codenames"] .cn-confirm-bar { background: rgba(180, 83, 9, 0.14); border-color: #b45309; color: #21170e; }
body[data-game="codenames"] .cn-log-chip.red { background: #991b1b; color: #fff; border-color: #7f1d1d; }
body[data-game="codenames"] .cn-log-chip.blue { background: #1e3a8a; color: #fff; border-color: #1e40af; }
body[data-game="codenames"] .cn-win-banner.red,
body[data-game="codenames"] .cn-win-banner.blue { color: #ffffff; }
body[data-game="codenames"] .p-card [style*="color:#fff"]:not(.p-btn):not(.cn-card.revealed *):not(.cn-clue-pill *):not(.cn-win-banner *),
body[data-game="codenames"] .p-card [style*="color:#fde047"]:not(.cn-clue-pill *):not(.cn-win-banner *) {
  color: #7c2d12 !important;
}
`,
  },

  /* ── 2. BUNKER: Терминал Убежища Fallout (фосфорный амбер/оливковый CRT + полосы опасности) ── */
  bunker: {
    label: 'Терминал Убежища Fallout',
    themeColor: '#080b05',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-bnk">' +
        '<div class="mh-bnk-hazard"></div>' +
        '<div class="mh-bnk-screen">' +
          '<span class="mh-bnk-prompt">&gt; VAULT-OS v4.2 // ПРОТОКОЛ «БУНКЕР»<span class="mh-bnk-cur"></span></span>' +
          '<span class="mh-bnk-stat">RAD 4.8 Sv · SEALED</span>' +
        '</div>' +
        '<div class="mh-bnk-hazard"></div>' +
      '</div>',
    sceneHtml:
      '<div class="bnk-crt-scan"></div>' +
      '<div class="bnk-crt-beam"></div>' +
      '<div class="bnk-crt-vig"></div>' +
      '<svg class="bnk-rad-mark" viewBox="0 0 120 120" fill="currentColor">' +
        '<circle cx="60" cy="60" r="11"/>' +
        '<path d="M60 44 L44 16 A50 50 0 0 1 76 16 Z"/>' +
        '<path d="M46 68 L14 68 A50 50 0 0 0 30 96 Z"/>' +
        '<path d="M74 68 L106 68 A50 50 0 0 1 90 96 Z"/>' +
      '</svg>',
    css: `
body[data-game="bunker"] {
  --bg: #080b05;
  --ac: #f59e0b !important;
  --ac2: #84cc16 !important;
  --ink: #f4e6b8;
  --muted: #98a87c;
  --line: rgba(245, 158, 11, 0.34);
  --panel: rgba(13, 18, 9, 0.94);
  --hud-bg: rgba(14, 19, 10, 0.9);
  --hud-border: rgba(245, 158, 11, 0.48);
  --hud-ink: #f4e6b8;
  --drawer-bg: #0d1208;
  --display: 'JetBrains Mono', 'Unbounded', monospace;
  --body: 'JetBrains Mono', 'Manrope', monospace;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="bunker"] .pr-bg {
  background:
    radial-gradient(60% 55% at 50% 45%, rgba(163, 196, 60, 0.1), transparent 70%),
    radial-gradient(50% 45% at 15% 15%, rgba(245, 158, 11, 0.12), transparent 65%),
    #080b05;
}
.bnk-crt-scan {
  position: absolute; inset: 0;
  background: repeating-linear-gradient(to bottom, rgba(245, 184, 46, 0.04) 0px, rgba(245, 184, 46, 0.04) 1px, rgba(0, 0, 0, 0.34) 2px, rgba(0, 0, 0, 0.34) 4px);
}
.bnk-crt-beam {
  position: absolute; left: 0; right: 0; height: 140px; top: -140px;
  background: linear-gradient(to bottom, transparent, rgba(245, 184, 46, 0.09), transparent);
  animation: bnkSweep 7s linear infinite;
}
.bnk-crt-vig { position: absolute; inset: 0; box-shadow: inset 0 0 120px rgba(0, 0, 0, 0.85); }
.bnk-rad-mark { position: absolute; right: 26px; bottom: 26px; width: 150px; height: 150px; color: rgba(245, 184, 46, 0.08); }
@keyframes bnkSweep { from { transform: translateY(0); } to { transform: translateY(120vh); } }
/* Мастхед Бункера: CRT-терминал + полосы радиационной опасности */
.mh-bnk {
  width: 100%; border: 2px solid #f59e0b; border-radius: 4px; overflow: hidden;
  background: #0c1107;
  box-shadow: 0 0 28px rgba(245, 158, 11, 0.16), inset 0 0 32px rgba(132, 204, 22, 0.08);
}
.mh-bnk-hazard {
  height: 6px;
  background: repeating-linear-gradient(-45deg, #f59e0b 0 10px, #10140a 10px 20px);
}
.mh-bnk-screen {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 10px 18px;
}
.mh-bnk-prompt {
  font-family: var(--mono);
  font-size: clamp(15px, 2.1vw, 21px); font-weight: 700; letter-spacing: 0.05em;
  color: #bef264; text-shadow: 0 0 12px rgba(190, 242, 100, 0.45);
}
.mh-bnk-cur {
  display: inline-block; width: 10px; height: 18px; margin-left: 6px; vertical-align: -3px;
  background: #f59e0b; box-shadow: 0 0 10px #f59e0b;
  animation: bnkCur 0.85s steps(1) infinite;
}
@keyframes bnkCur { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }
.mh-bnk-stat {
  padding: 3px 9px; border: 1px solid #f59e0b; border-radius: 2px;
  font-family: var(--mono); font-size: 11px; font-weight: 700; letter-spacing: 0.08em;
  color: #fde68a; background: rgba(245, 158, 11, 0.14);
}
body[data-game="bunker"] .pr-title-pill {
  border-radius: 3px; background: rgba(245, 158, 11, 0.18);
  border: 1.5px solid #f59e0b; color: #fde68a; font-size: 16px; letter-spacing: 0.06em;
  text-shadow: 0 0 10px rgba(245, 158, 11, 0.45);
}
body[data-game="bunker"] .pr-code-pill,
body[data-game="bunker"] .pr-chip,
body[data-game="bunker"] .pr-floating-crew,
body[data-game="bunker"] .pr-quick-react-btn {
  border-radius: 3px; background: #141a0d; border-color: rgba(245, 158, 11, 0.5); color: #f4e6b8;
}
body[data-game="bunker"] .pr-drawer {
  border-left: 2px solid #f59e0b; background: #0c1108; backdrop-filter: none;
}
body[data-game="bunker"] .p-card:not(.bnk-cat-card):not(.bnk-result-banner):not(.bnk-verdict-card) {
  border-radius: 4px;
  border: 2px solid #f59e0b;
  background:
    radial-gradient(circle at 8px 8px, rgba(245, 158, 11, 0.55) 1.5px, transparent 2px),
    radial-gradient(circle at calc(100% - 8px) 8px, rgba(245, 158, 11, 0.55) 1.5px, transparent 2px),
    radial-gradient(circle at 8px calc(100% - 8px), rgba(245, 158, 11, 0.55) 1.5px, transparent 2px),
    radial-gradient(circle at calc(100% - 8px) calc(100% - 8px), rgba(245, 158, 11, 0.55) 1.5px, transparent 2px),
    linear-gradient(180deg, rgba(16, 22, 11, 0.95), rgba(10, 14, 7, 0.97));
  box-shadow: inset 0 0 40px rgba(245, 158, 11, 0.08), 0 12px 30px rgba(0, 0, 0, 0.68);
  backdrop-filter: none;
}
body[data-game="bunker"] .bnk-cat-card,
body[data-game="bunker"] .bnk-result-banner,
body[data-game="bunker"] .bnk-verdict-card { border-radius: 4px; backdrop-filter: none; }
body[data-game="bunker"] .p-h1 { font-size: clamp(19px, 2.5vw, 26px); letter-spacing: 0.04em; color: #fde68a; text-shadow: 0 0 12px rgba(245, 158, 11, 0.35); }
body[data-game="bunker"] .p-h2 { font-size: 18px; letter-spacing: 0.04em; color: #f59e0b; }
body[data-game="bunker"] .p-label { color: #b5c48c; }
body[data-game="bunker"] .p-btn { border-radius: 3px; text-transform: uppercase; letter-spacing: 0.06em; font-family: var(--mono); }
body[data-game="bunker"] .p-btn-primary { background: #f59e0b; color: #12150a; box-shadow: 0 0 18px rgba(245, 158, 11, 0.42); }
body[data-game="bunker"] .p-btn-primary:disabled,
body[data-game="bunker"] .p-btn-gold:disabled {
  background: #27200a; color: #fef3c7; border: 1.5px solid #f59e0b;
  box-shadow: none !important; opacity: 0.62;
}
body[data-game="bunker"] .p-input { background: #090d06; border-color: rgba(245, 158, 11, 0.5); border-radius: 3px; color: #fef3c7; }
body[data-game="bunker"] .p-seg button { border-radius: 2px; border-color: rgba(245, 158, 11, 0.38); }
body[data-game="bunker"] .p-invite-strip { border-radius: 3px; border-color: #f59e0b; background: rgba(14, 20, 9, 0.94); }
body[data-game="bunker"] .pr-chat-log { background: #070a04; border-color: rgba(245, 158, 11, 0.32); border-radius: 3px; }
body[data-game="bunker"] .bnk-dossier { background: rgba(14, 19, 10, 0.94); border-radius: 4px; border-color: rgba(245, 158, 11, 0.38); }
body[data-game="bunker"] .bnk-trait { border-radius: 3px; }
body[data-game="bunker"] .pr-modal { background: #10150b; border-color: #f59e0b; border-radius: 4px; }
`,
  },

  /* ── 3. MAFIA: Красный бархат Чикаго 30-х (ар-деко золото + луна + день/ночь) ── */
  mafia: {
    label: 'Красный бархат Чикаго 30-х',
    themeColor: '#14050a',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-mf">' +
        '<span class="mh-mf-line"></span>' +
        '<div class="mh-mf-plaque">' +
          '<span class="mh-mf-sub">GRAND NOIR PLAYBILL</span>' +
          '<span class="mh-mf-title">MAFIA · CHICAGO 1932</span>' +
        '</div>' +
        '<span class="mh-mf-line"></span>' +
      '</div>',
    sceneHtml:
      '<div class="mf-moon"></div>' +
      '<div class="mf-fog"></div>' +
      '<svg class="mf-deco-l" viewBox="0 0 180 180" fill="none">' +
        '<path d="M0 180 L0 12 L168 12 M16 180 L16 28 L168 28 M0 80 L68 12 M0 120 L108 12" stroke="rgba(226,184,87,0.22)" stroke-width="1.5"/>' +
      '</svg>' +
      '<svg class="mf-deco-r" viewBox="0 0 180 180" fill="none">' +
        '<path d="M180 0 L180 168 L12 168 M164 0 L164 152 L12 152 M180 100 L112 168 M180 60 L72 168" stroke="rgba(226,184,87,0.2)" stroke-width="1.5"/>' +
      '</svg>',
    css: `
body[data-game="mafia"] {
  --bg: #14050a;
  --ac: #e2b857 !important;
  --ac2: #be123c !important;
  --ink: #fbf2e3;
  --muted: #c7a6ae;
  --line: rgba(246, 211, 121, 0.36);
  --panel: rgba(28, 7, 15, 0.9);
  --hud-bg: rgba(26, 6, 14, 0.88);
  --hud-border: rgba(246, 211, 121, 0.45);
  --hud-ink: #f6dca0;
  --drawer-bg: #18050c;
  --display: 'Unbounded', Georgia, serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="mafia"] .pr-bg {
  background:
    radial-gradient(62% 55% at 84% 12%, rgba(226, 184, 87, 0.16), transparent 60%),
    radial-gradient(60% 55% at 14% 85%, rgba(159, 18, 57, 0.34), transparent 65%),
    linear-gradient(180deg, #1b060d 0%, #100307 100%);
}
body[data-game="mafia"].mafia-night .pr-bg {
  background:
    radial-gradient(50% 45% at 86% 14%, rgba(226, 232, 240, 0.2), transparent 58%),
    radial-gradient(60% 55% at 15% 88%, rgba(136, 19, 55, 0.34), transparent 66%),
    linear-gradient(180deg, #0b0411 0%, #12040a 100%);
}
body[data-game="mafia"].mafia-day .pr-bg {
  background:
    radial-gradient(65% 50% at 50% -5%, rgba(245, 158, 11, 0.34), transparent 62%),
    radial-gradient(55% 55% at 85% 88%, rgba(159, 18, 57, 0.24), transparent 66%),
    linear-gradient(180deg, #2b1312 0%, #18080b 100%);
}
.mf-moon {
  position: absolute; top: 68px; right: clamp(20px, 6vw, 90px);
  width: 96px; height: 96px; border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fff9e6 0%, #e6c67c 60%, rgba(226, 184, 87, 0.15) 100%);
  box-shadow: 0 0 54px rgba(245, 208, 122, 0.36), 0 0 110px rgba(226, 184, 87, 0.18);
  opacity: 0.72; transition: transform 0.8s ease, background 0.8s ease, box-shadow 0.8s ease;
}
body[data-game="mafia"].mafia-night .mf-moon {
  background: radial-gradient(circle at 35% 35%, #f8fafc 0%, #cbd5e1 62%, rgba(148, 163, 184, 0.15) 100%);
  box-shadow: 0 0 70px rgba(226, 232, 240, 0.42); opacity: 0.9; transform: scale(1.08);
}
body[data-game="mafia"].mafia-day .mf-moon {
  background: radial-gradient(circle at 50% 50%, #fef08a 0%, #f59e0b 65%, transparent 100%);
  box-shadow: 0 0 90px rgba(251, 191, 36, 0.55); transform: translateY(-18px) scale(1.16);
}
.mf-fog { position: absolute; inset: auto 0 0 0; height: 34vh; background: linear-gradient(to top, rgba(12, 2, 6, 0.78), transparent); }
.mf-deco-l { position: absolute; top: 56px; left: 12px; width: 140px; height: 140px; }
.mf-deco-r { position: absolute; bottom: 12px; right: 12px; width: 140px; height: 140px; }
/* Мастхед Мафии: Ар-деко театральная афиша с золотой каймой */
.mh-mf { display: flex; align-items: center; gap: 14px; width: 100%; justify-content: center; }
.mh-mf-line {
  flex: 1; height: 1.5px; max-width: 180px;
  background: linear-gradient(90deg, transparent, rgba(246, 211, 121, 0.7), transparent);
}
.mh-mf-plaque {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: 9px 26px; border-radius: 6px;
  background: linear-gradient(180deg, rgba(46, 10, 22, 0.95), rgba(22, 5, 11, 0.96));
  border: 1.5px solid #e2b857;
  outline: 1px solid rgba(246, 211, 121, 0.3); outline-offset: -5px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
}
.mh-mf-sub {
  font-family: var(--mono); font-size: 9px; font-weight: 700; letter-spacing: 0.28em; color: #d6b267;
}
.mh-mf-title {
  font-family: var(--display);
  font-size: clamp(15px, 2.2vw, 22px); font-weight: 800; letter-spacing: 0.1em;
  color: #f9e3ac; text-shadow: 0 2px 12px rgba(226, 184, 87, 0.35);
}
body[data-game="mafia"] .pr-title-pill {
  background: rgba(40, 9, 19, 0.92); border: 1px solid rgba(246, 211, 121, 0.65);
  color: #f6dca0; font-size: 13.5px; letter-spacing: 0.04em; border-radius: 6px;
}
body[data-game="mafia"] .pr-code-pill,
body[data-game="mafia"] .pr-chip { border-radius: 6px; }
body[data-game="mafia"] .pr-code-pill {
  background: rgba(42, 8, 18, 0.88);
  border-color: rgba(226, 184, 87, 0.52);
  color: #f6d379;
}
body[data-game="mafia"] .pr-drawer {
  border-left: 1.5px solid rgba(246, 211, 121, 0.52);
  background: linear-gradient(180deg, #210710, #130409);
}
body[data-game="mafia"] .p-card {
  border-radius: 10px;
  border: 1.5px solid rgba(246, 211, 121, 0.52);
  outline: 1px solid rgba(246, 211, 121, 0.22);
  outline-offset: -6px;
  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.58);
}
body[data-game="mafia"] .p-card:not(.mf-phase-night):not(.mf-newspaper):not(.mf-phase-day):not(.mf-phase-vote):not(.mf-team-mafia):not(.mf-team-civilians):not(.mf-team-maniac):not(.mf-win-banner) {
  background: linear-gradient(180deg, rgba(34, 9, 18, 0.92), rgba(20, 5, 11, 0.94));
}
body[data-game="mafia"] .p-h1 { font-size: clamp(22px, 3vw, 30px); color: #f6dca0; letter-spacing: 0.01em; }
body[data-game="mafia"] .p-h2 { color: #f3d48c; font-size: 18px; }
body[data-game="mafia"] .p-label { color: #d6b267; }
body[data-game="mafia"] .p-btn-primary { background: linear-gradient(135deg, #e2b857, #b4832b); color: #1b060d; border-radius: 8px; }
body[data-game="mafia"] .p-input { background: rgba(14, 3, 8, 0.88); border-color: rgba(226, 184, 87, 0.38); border-radius: 8px; }
body[data-game="mafia"] .pr-chat-log { background: rgba(12, 3, 7, 0.82); border-color: rgba(226, 184, 87, 0.28); }
body[data-game="mafia"] .pr-modal { background: #1c060e; border-color: #e2b857; }
`,
  },

  /* ── 4. SPY: Винтажный паспорт (СВЕТЛАЯ ТЕМА: пергамент + бордо и золото + посадочный талон) ── */
  spy: {
    label: 'Винтажный паспорт',
    themeColor: '#641220',
    colorScheme: 'light',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-spy">' +
        '<div class="mh-spy-crest">PASS</div>' +
        '<div class="mh-spy-mid">' +
          '<span class="mh-spy-title">SPYFALL · МЕЖДУНАРОДНЫЙ РОЗЫСК</span>' +
          '<span class="mh-spy-sub">BOARDING PASS · PRIORITY CLEARANCE · NO REG</span>' +
        '</div>' +
        '<span class="mh-spy-stub">GATE 07</span>' +
      '</div>',
    sceneHtml:
      '<svg class="spy-compass" viewBox="0 0 260 260" fill="none">' +
        '<circle cx="130" cy="130" r="118" stroke="#641220" stroke-width="1.2" stroke-dasharray="4 6"/>' +
        '<circle cx="130" cy="130" r="88" stroke="#1d3557" stroke-width="1"/>' +
        '<polygon points="130,12 146,114 248,130 146,146 130,248 114,146 12,130 114,114" stroke="#641220" stroke-width="1.3" fill="rgba(100,18,32,0.04)"/>' +
        '<polygon points="130,44 139,121 216,130 139,139 130,216 121,139 44,130 121,121" stroke="#1d3557" stroke-width="1" fill="none"/>' +
      '</svg>' +
      '<div class="spy-stamp-a">VISA · APPROVED</div>' +
      '<div class="spy-stamp-b">AIR MAIL</div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="spy"] {
  --bg: #f4ead5;
  --ac: #6e1423 !important;
  --ac2: #1d3557 !important;
  --ink: #1e1610;
  --muted: #5b4938;
  --line: rgba(94, 67, 42, 0.3);
  --panel: #fbf5e6;
  --drawer-bg: #faf1dc;
  --display: 'Unbounded', Georgia, serif;
  --body: 'Manrope', Georgia, serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="spy"] .pr-bg {
  background:
    radial-gradient(65% 55% at 15% 15%, rgba(180, 140, 82, 0.16), transparent 65%),
    radial-gradient(55% 55% at 88% 85%, rgba(100, 18, 32, 0.08), transparent 65%),
    repeating-linear-gradient(0deg, rgba(110, 82, 46, 0.03) 0 1px, transparent 1px 28px),
    #f4ead5;
}
.spy-compass { position: absolute; right: -42px; bottom: -42px; width: 320px; height: 320px; opacity: 0.16; animation: spySpin 110s linear infinite; }
.spy-stamp-a {
  position: absolute; left: 22px; bottom: 68px; padding: 6px 12px;
  border: 2px solid rgba(110, 20, 35, 0.22); border-radius: 6px;
  font-family: var(--mono); font-size: 11px; font-weight: 800; letter-spacing: 0.14em;
  color: rgba(110, 20, 35, 0.25); transform: rotate(-9deg);
}
.spy-stamp-b {
  position: absolute; left: 32px; top: 88px; padding: 4px 10px;
  border: 1.5px dashed rgba(29, 53, 87, 0.24);
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.18em;
  color: rgba(29, 53, 87, 0.26); transform: rotate(5deg);
}
@keyframes spySpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
/* Мастхед Шпиона: бордовый паспортный герб + перфорированный посадочный талон */
.mh-spy {
  display: inline-flex; align-items: stretch; max-width: 100%; overflow: hidden;
  border-radius: 8px; border: 2px solid #6e1423;
  background: #fdf8ec;
  box-shadow: 0 10px 24px rgba(68, 43, 18, 0.18);
}
.mh-spy-crest {
  display: grid; place-items: center; padding: 10px 14px;
  background: linear-gradient(180deg, #6e1423, #4a0b16);
  border-right: 2px solid #d4af64; font-family: var(--mono); font-size: 11px; font-weight: 800; letter-spacing: 0.14em; color: #f6dca0;
}
.mh-spy-mid {
  display: flex; flex-direction: column; justify-content: center; gap: 2px;
  padding: 8px 18px;
}
.mh-spy-title {
  font-family: var(--display);
  font-size: clamp(13px, 1.9vw, 17px); font-weight: 800; letter-spacing: 0.04em; color: #6e1423;
}
.mh-spy-sub {
  font-family: var(--mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; color: #1d3557;
}
.mh-spy-stub {
  display: grid; place-items: center; padding: 8px 14px;
  border-left: 2px dashed #a88758; background: #f3e4c3;
  font-family: var(--mono); font-size: 11px; font-weight: 800; color: #1d3557;
}
body[data-game="spy"] .pr-title-pill {
  background: linear-gradient(180deg, #6e1423, #520d19); border-color: #d4af64; color: #fdf4dc;
  font-size: 13.5px; letter-spacing: 0.03em; border-radius: 8px;
}
body[data-game="spy"] .pr-code-pill,
body[data-game="spy"] .pr-chip {
  background: #fdf8ec; border-color: #8f6b43; color: #2b1d12; border-radius: 8px;
}
body[data-game="spy"] .pr-drawer {
  background: #faf1dc; border-left: 2px dashed #9d7d52; color: #1e1610;
}
body[data-game="spy"] .p-card:not(.spy-card-spy):not(.spy-card-civ):not(.spy-card-hidden):not(.spy-vote-box):not(.spy-win-banner) {
  background-color: #fbf5e6;
  border: 1.5px solid #a88758;
  border-radius: 6px;
  box-shadow: 0 12px 28px rgba(68, 43, 18, 0.16), inset 0 0 0 3px #fdf8ec;
  background-image:
    repeating-linear-gradient(135deg, #6e1423 0 12px, transparent 12px 20px, #1d3557 20px 32px, transparent 32px 40px),
    linear-gradient(180deg, #fdf8ec 0%, #f6ebd4 100%);
  background-size: 100% 5px, 100% 100%;
  background-repeat: no-repeat;
  padding-top: calc(clamp(14px, 2vw, 20px) + 4px);
}
body[data-game="spy"] .spy-card-spy { background: linear-gradient(135deg, #6e1423, #3b0a14); border: 2px solid #d4af64; color: #fdf6e9; }
body[data-game="spy"] .spy-card-civ { background: linear-gradient(135deg, #14453d, #1d3557); border: 2px solid #d4af64; color: #fdf6e9; }
body[data-game="spy"] .spy-card-hidden { background: #2b2119; border: 2px dashed #c7ad83; color: #f4ead5; }
body[data-game="spy"] .spy-vote-box { background: linear-gradient(135deg, #5e1120, #2b1822); border: 2px solid #d4af64; color: #fdf6e9; }
body[data-game="spy"] .spy-win-civilians { background: linear-gradient(135deg, #14532d, #1d3557); border: 2px solid #d4af64; color: #fdf6e9; }
body[data-game="spy"] .spy-win-spy { background: linear-gradient(135deg, #7f1d1d, #3b0a14); border: 2px solid #d4af64; color: #fdf6e9; }
body[data-game="spy"] .p-btn-primary { background: linear-gradient(135deg, #7f1d2d, #5c0f1d); color: #fdf4dc; }
body[data-game="spy"] .p-input { background: #fffdf7; border-color: #a68960; }
body[data-game="spy"] .pr-chat-log { background: #f4e7cb; border-color: #bfa277; }
body[data-game="spy"] .spy-loc-card { background: #fffaf0; border-color: #c7ad83; color: #1e1610; }
body[data-game="spy"] .spy-loc-card:hover { background: #eef6f0; border-color: #1d3557; }
body[data-game="spy"] .spy-loc-card.crossed { background: #e8dcc4; border-color: #cbb692; }
body[data-game="spy"] .spy-loc-card.crossed .spy-loc-name { color: #786550; }
body[data-game="spy"] .spy-guess-btn { background: #1d3557; border-color: #1d3557; color: #f8fafc; }
body[data-game="spy"] .spy-confirm-box { background: #fef3c7; border-color: #b45309; color: #1e1610; }
body[data-game="spy"] .spy-vote-btn { background: #fffaf0; border-color: #c7ad83; color: #1e1610; }
body[data-game="spy"] .spy-reveal-row { background: #fffaf0; border-color: #c7ad83; color: #1e1610; }
body[data-game="spy"] .spy-card-spy,
body[data-game="spy"] .spy-card-civ,
body[data-game="spy"] .spy-vote-box,
body[data-game="spy"] .spy-card-hidden,
body[data-game="spy"] .spy-win-banner { color: #fdf6e9; border-style: solid; }
body[data-game="spy"] .spy-card-spy .p-sub,
body[data-game="spy"] .spy-card-civ .p-sub,
body[data-game="spy"] .spy-vote-box .p-sub,
body[data-game="spy"] .spy-win-banner .p-sub { color: #f3e6cf; }
body[data-game="spy"] .spy-vote-box .spy-vote-btn { background: rgba(255, 250, 240, 0.94); color: #1e1610; }
`,
  },

  /* ── 5. DRAW: Скетчбук художника (СВЕТЛАЯ ТЕМА + studio_chat: физический блокнот справа!) ── */
  draw: {
    label: 'Скетчбук художника',
    themeColor: '#fffdf7',
    colorScheme: 'light',
    layout: 'studio_chat',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-drw">' +
        '<span class="mh-drw-tape mh-drw-tl"></span>' +
        '<span class="mh-drw-title">КРОКОДИЛ</span>' +
        '<span class="mh-drw-tag">SKETCH &amp; GUESS</span>' +
        '<span class="mh-drw-tape mh-drw-tr"></span>' +
      '</div>',
    sceneHtml:
      '<div class="drw-margin-line"></div>' +
      '<svg class="drw-doodle-a" viewBox="0 0 120 120" fill="none">' +
        '<path d="M20 75 Q45 20 85 45 T105 95" stroke="#fb7185" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 7"/>' +
        '<path d="M62 18 L68 34 L84 36 L71 46 L75 62 L62 52 L48 62 L52 46 L39 36 L55 34 Z" stroke="#0284c7" stroke-width="2.5" fill="rgba(250,204,21,0.28)"/>' +
      '</svg>' +
      '<svg class="drw-doodle-b" viewBox="0 0 140 80" fill="none">' +
        '<path d="M10 42 C28 12, 48 68, 70 38 C92 8, 112 64, 130 34" stroke="#22c55e" stroke-width="3.5" stroke-linecap="round"/>' +
      '</svg>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="draw"] {
  --bg: #fffdf7;
  --ac: #f43f5e !important;
  --ac2: #0284c7 !important;
  --ink: #1e293b;
  --muted: #475569;
  --line: #1e293b;
  --panel: #ffffff;
  --drawer-bg: #fffef5;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="draw"] .pr-bg {
  background:
    linear-gradient(to right, rgba(59, 130, 246, 0.13) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(59, 130, 246, 0.13) 1px, transparent 1px),
    #fffdf7;
  background-size: 24px 24px;
}
.drw-margin-line { position: absolute; top: 0; bottom: 0; left: 54px; width: 2px; background: rgba(244, 63, 94, 0.25); }
.drw-doodle-a { position: absolute; right: 20px; bottom: 20px; width: 118px; height: 118px; opacity: 0.45; }
.drw-doodle-b { position: absolute; left: 72px; bottom: 22px; width: 140px; height: 74px; opacity: 0.35; }
/* Мастхед Крокодила: наклеенный скотчем комикс-стикер с наклоном -1.2deg */
.mh-drw {
  position: relative; display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding: 9px 24px; border-radius: 12px;
  background: #fde047; border: 2.5px solid #1e293b;
  box-shadow: 6px 6px 0 #1e293b;
  transform: rotate(-1.2deg);
}
.mh-drw-title {
  font-family: var(--display);
  font-size: clamp(17px, 2.4vw, 24px); font-weight: 800; color: #1e293b; letter-spacing: 0.02em;
}
.mh-drw-tag {
  padding: 3px 9px; border-radius: 8px;
  background: #f43f5e; border: 2px solid #1e293b; color: #ffffff;
  font-family: var(--mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.08em;
}
.mh-drw-tape {
  position: absolute; width: 34px; height: 12px;
  background: rgba(255, 255, 255, 0.72); border: 1.5px solid rgba(30, 41, 59, 0.35);
}
.mh-drw-tl { top: -6px; left: -10px; transform: rotate(-28deg); }
.mh-drw-tr { bottom: -6px; right: -10px; transform: rotate(-22deg); }
body[data-game="draw"] .pr-title-pill {
  background: #fde047; border: 2px solid #1e293b; color: #1e293b;
  border-radius: 10px; box-shadow: 3px 3px 0 #1e293b; font-size: 13.5px;
}
body[data-game="draw"] .pr-code-pill,
body[data-game="draw"] .pr-chip {
  background: #ffffff; border: 2px solid #1e293b; color: #1e293b;
  border-radius: 10px; box-shadow: 2px 2px 0 #1e293b;
}
/* Физический блокнот угадывания (studio_chat margin pad) */
body[data-game="draw"] .pr-drawer {
  background:
    linear-gradient(90deg, transparent 22px, rgba(244, 63, 94, 0.35) 22px, rgba(244, 63, 94, 0.35) 24px, transparent 24px),
    repeating-linear-gradient(to bottom, transparent 0 25px, rgba(59, 130, 246, 0.12) 25px 26px),
    #fffef4;
  border: 2.5px solid #1e293b;
  box-shadow: 6px 6px 0 #1e293b;
  color: #1e293b;
  padding-left: 30px;
}
body[data-game="draw"] .pr-drawer-head { border-bottom: 2px dashed rgba(30, 41, 59, 0.28); }
body[data-game="draw"] .pr-drawer-title { font-family: var(--display); font-size: 13px; color: #1e293b; }
body[data-game="draw"] .p-card {
  background: #ffffff;
  border: 2.5px solid #1e293b;
  border-radius: 14px;
  box-shadow: 6px 6px 0 #1e293b;
}
body[data-game="draw"] .p-rules-drawer {
  border: 2.5px solid #1e293b;
  box-shadow: 4px 4px 0 #1e293b;
  background: #ffffff;
  border-radius: 12px;
}
body[data-game="draw"] .p-invite-strip {
  background: #fef9c3; border: 2px solid #1e293b; border-radius: 12px; box-shadow: 4px 4px 0 #1e293b;
}
body[data-game="draw"] .p-btn { border: 2px solid #1e293b; border-radius: 10px; box-shadow: 3px 3px 0 #1e293b; }
body[data-game="draw"] .p-btn:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #1e293b; }
body[data-game="draw"] .p-btn-primary { background: #f43f5e; color: #ffffff; }
body[data-game="draw"] .p-btn-ghost,
body[data-game="draw"] .p-btn-sec { background: #fef9c3; color: #1e293b; }
body[data-game="draw"] .p-input { border: 2px solid #1e293b; border-radius: 10px; box-shadow: 2px 2px 0 rgba(30, 41, 59, 0.18); }
body[data-game="draw"] .p-seg button { border: 2px solid #1e293b; background: #fffdf7; }
body[data-game="draw"] .p-seg button.active { background: #0284c7; color: #fff; border-color: #1e293b; }
body[data-game="draw"] .pr-chat-log { background: rgba(255, 255, 255, 0.84); border: 2px solid #1e293b; border-radius: 10px; }
body[data-game="draw"] .drw-canvas-wrap { border: 3px solid #1e293b; box-shadow: 4px 4px 0 #cbd5e1; border-radius: 12px; }
body[data-game="draw"] .drw-word-banner { background: #fef08a; border: 2.5px solid #1e293b; box-shadow: 4px 4px 0 #1e293b; }
body[data-game="draw"] .drw-word-text { color: #1e293b; text-shadow: none; }
body[data-game="draw"] .drw-word-sub { color: #334155; }
body[data-game="draw"] .drw-toolbar { background: #f8fafc; border: 2px solid #1e293b; }
body[data-game="draw"] .drw-size-btn { background: #ffffff; border: 2px solid #1e293b; }
body[data-game="draw"] .drw-size-btn.active { background: #bae6fd; border-color: #0284c7; }
body[data-game="draw"] .drw-size-dot { background: #1e293b; }
body[data-game="draw"] .drw-guess-feedback { color: #b45309; }
body[data-game="draw"] .drw-score-chip { background: #fffdf7; border: 2px solid #1e293b; color: #1e293b; }
body[data-game="draw"] .drw-score-chip.guessed { background: #bbf7d0; border-color: #15803d; }
body[data-game="draw"] .drw-score-chip.drawer { background: #ffe4e6; border-color: #e11d48; }
body[data-game="draw"] .drw-pod-col { background: #fffdf7; border: 2.5px solid #1e293b; box-shadow: 4px 4px 0 #1e293b; color: #1e293b; }
body[data-game="draw"] .drw-pod-col.r1 { background: #fef08a; }
body[data-game="draw"] .drw-pod-col.r2 { background: #e0f2fe; }
body[data-game="draw"] .drw-pod-col.r3 { background: #ffedd5; }
`,
  },

  /* ── 6. GARTIC: Акварельная мастерская (СВЕТЛАЯ ТЕМА: пастельная прошитая лента + нео-брутализм) ── */
  gartic: {
    label: 'Акварельная мастерская',
    themeColor: '#fef6e4',
    colorScheme: 'light',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-gar">' +
        '<span class="mh-gar-title">СЛОМАННЫЙ ТЕЛЕФОН</span>' +
        '<span class="mh-gar-pill">ALBUM CHAIN</span>' +
      '</div>',
    sceneHtml:
      '<div class="gar-blob gar-b1"></div>' +
      '<div class="gar-blob gar-b2"></div>' +
      '<div class="gar-blob gar-b3"></div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="gartic"] {
  --bg: #fef6e4;
  --ac: #ff6b6b !important;
  --ac2: #14b8a6 !important;
  --ink: #231942;
  --muted: #5a4e75;
  --line: #1e293b;
  --panel: #ffffff;
  --drawer-bg: #fffdf7;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="gartic"] .pr-bg {
  background:
    radial-gradient(circle, rgba(255, 107, 107, 0.16) 2px, transparent 2.5px),
    radial-gradient(circle, rgba(20, 184, 166, 0.14) 2px, transparent 2.5px),
    #fef6e4;
  background-size: 36px 36px;
  background-position: 0 0, 18px 18px;
}
.gar-blob { position: absolute; border-radius: 50%; filter: blur(46px); opacity: 0.38; }
.gar-b1 { width: 320px; height: 320px; left: -60px; top: 60px; background: #fda4af; }
.gar-b2 { width: 340px; height: 340px; right: -70px; top: 25%; background: #99f6e4; }
.gar-b3 { width: 300px; height: 300px; left: 32%; bottom: -90px; background: #fde68a; }
/* Мастхед Gartic: пастельная прошитая лента */
.mh-gar {
  display: inline-flex; align-items: center; gap: 11px; flex-wrap: wrap; justify-content: center;
  padding: 9px 24px; border-radius: 999px;
  background: linear-gradient(90deg, #ffe4e6 0%, #fef3c7 50%, #ccfbf1 100%);
  border: 2.5px solid #1e293b;
  outline: 2px dashed rgba(255, 107, 107, 0.6); outline-offset: -6px;
  box-shadow: 5px 5px 0 #1e293b;
}
.mh-gar-ic { font-size: 22px; animation: garBounce 2.2s ease-in-out infinite; }
@keyframes garBounce { 0%, 100% { transform: rotate(-8deg) translateY(0); } 50% { transform: rotate(8deg) translateY(-3px); } }
.mh-gar-title {
  font-family: var(--display);
  font-size: clamp(15px, 2.2vw, 21px); font-weight: 800; color: #231942; letter-spacing: 0.02em;
}
.mh-gar-pill {
  padding: 3px 9px; border-radius: 999px; background: #14b8a6; color: #ffffff;
  border: 2px solid #1e293b; font-family: var(--mono); font-size: 10px; font-weight: 800;
}
body[data-game="gartic"] .pr-title-pill {
  background: #ff6b6b; border: 2px solid #1e293b; color: #ffffff;
  border-radius: 999px; box-shadow: 3px 3px 0 #1e293b; font-size: 13px;
}
body[data-game="gartic"] .pr-code-pill,
body[data-game="gartic"] .pr-chip {
  background: #ffffff; border: 2px solid #1e293b; color: #231942;
  border-radius: 999px; box-shadow: 2px 2px 0 #1e293b;
}
body[data-game="gartic"] .pr-drawer { border-left: 2.5px solid #1e293b; background: #fffdf7; }
body[data-game="gartic"] .p-card {
  background: #ffffff;
  border: 2.5px solid #1e293b;
  border-radius: 14px;
  box-shadow: 6px 6px 0 #1e293b;
}
body[data-game="gartic"] .p-invite-strip {
  background: #fffdf7; border: 2px solid #1e293b; box-shadow: 4px 4px 0 #14b8a6;
}
body[data-game="gartic"] .p-btn { border-radius: 14px; border: 2px solid #1e293b; box-shadow: 0 4px 0 #1e293b; }
body[data-game="gartic"] .p-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 0 #1e293b; }
body[data-game="gartic"] .p-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 #1e293b; }
body[data-game="gartic"] .p-btn-primary { background: linear-gradient(135deg, #ff6b6b, #f97316); color: #ffffff; }
body[data-game="gartic"] .p-input { border-radius: 12px; border: 2px solid #1e293b; }
body[data-game="gartic"] .pr-chat-log { background: #fef9ef; border: 2px solid #1e293b; border-radius: 12px; }
body[data-game="gartic"] .gar-prompt-banner { background: linear-gradient(135deg, #ffe4e6, #fef3c7); border: 2.5px solid #1e293b; border-radius: 16px; box-shadow: 4px 4px 0 #ff6b6b; }
body[data-game="gartic"] .gar-prompt-label { color: #be123c; }
body[data-game="gartic"] .gar-prompt-text { color: #231942; }
body[data-game="gartic"] .gar-pchip { background: #fff; border: 1.5px solid #cbd5e1; color: #334155; }
body[data-game="gartic"] .gar-pchip.done { background: #ccfbf1; border-color: #0d9488; color: #115e59; }
body[data-game="gartic"] .gar-pchip.pending { background: #fef3c7; border-color: #d97706; color: #92400e; }
body[data-game="gartic"] .gar-toolbar { background: #fef6e4; border: 2px solid #1e293b; border-radius: 14px; }
body[data-game="gartic"] .gar-size-btn { background: #ffffff; border: 2px solid #1e293b; }
body[data-game="gartic"] .gar-size-dot { background: #1e293b; }
body[data-game="gartic"] .gar-char-cnt,
body[data-game="gartic"] .gar-slide-meta { color: #5a4e75; }
body[data-game="gartic"] .gar-wait-item { background: #fef6e4; border: 1.5px solid #f4a261; color: #231942; }
body[data-game="gartic"] .gar-wait-item.done { background: #ccfbf1; border-color: #14b8a6; }
body[data-game="gartic"] .gar-album-tab { background: #ffffff; border: 2px solid #1e293b; color: #231942; }
body[data-game="gartic"] .gar-album-tab.active { background: #ff6b6b; border-color: #1e293b; color: #ffffff; }
body[data-game="gartic"] .gar-art-frame { background: #ffffff; border: 3px solid #1e293b; border-radius: 16px; }
body[data-game="gartic"] .gar-showcase-bar { background: #fef6e4; border: 2px solid #1e293b; color: #231942; }
`,
  },

  /* ── 7. BLUFF: Jackbox Поп-Арт Шоу (электрический фиолетовый + неон-маджента + жёлтые тени) ── */
  bluff: {
    label: 'Jackbox Поп-Арт Шоу',
    themeColor: '#1e0845',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-blf">' +
        '<span class="mh-blf-title">БЛЕФ-ШОУ!</span>' +
        '<span class="mh-blf-pow">FAKE IT!</span>' +
      '</div>',
    sceneHtml:
      '<div class="blf-sunburst"></div>' +
      '<div class="blf-halftone"></div>' +
      '<svg class="blf-bolt" viewBox="0 0 120 140" fill="none">' +
        '<polygon points="72,6 18,78 58,78 44,134 104,58 64,58" fill="#facc15" stroke="#09090b" stroke-width="5" stroke-linejoin="round"/>' +
      '</svg>',
    css: `
body[data-game="bluff"] {
  --bg: #1e0845;
  --ac: #ec4899 !important;
  --ac2: #facc15 !important;
  --ink: #ffffff;
  --muted: #e9d5ff;
  --line: #09090b;
  --panel: #2d0d66;
  --hud-bg: #1e0845;
  --hud-border: #09090b;
  --hud-ink: #ffffff;
  --drawer-bg: #260a58;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="bluff"] .pr-bg {
  background: radial-gradient(70% 60% at 50% 35%, #3b1080 0%, #1e0845 65%, #110429 100%);
}
.blf-sunburst {
  position: absolute; left: 50%; top: 50%; width: 170vmax; height: 170vmax;
  margin-left: -85vmax; margin-top: -85vmax;
  background: repeating-conic-gradient(from 0deg, rgba(236, 72, 153, 0.14) 0deg 12deg, transparent 12deg 24deg);
  animation: blfRotate 48s linear infinite;
}
.blf-halftone {
  position: absolute; inset: 0;
  background-image: radial-gradient(rgba(250, 204, 21, 0.14) 1.5px, transparent 1.5px);
  background-size: 18px 18px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.5), transparent 65%);
}
.blf-bolt { position: absolute; right: 24px; bottom: 24px; width: 92px; height: 108px; opacity: 0.25; transform: rotate(12deg); }
@keyframes blfRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
/* Мастхед Блеф-Шоу: поп-арт всплеск с наклоном -2deg и жёлтой тенью */
.mh-blf {
  display: inline-flex; align-items: center; gap: 14px;
  padding: 10px 26px; border-radius: 14px;
  background: #ec4899; border: 3px solid #09090b;
  box-shadow: 7px 7px 0 #facc15;
  transform: rotate(-2deg);
}
.mh-blf-title {
  font-family: var(--display);
  font-size: clamp(18px, 2.6vw, 26px); font-weight: 800; color: #ffffff;
  text-shadow: 3px 3px 0 #09090b; letter-spacing: 0.03em;
}
.mh-blf-pow {
  padding: 4px 10px; border-radius: 8px;
  background: #facc15; color: #09090b; border: 2.5px solid #09090b;
  font-family: var(--mono); font-size: 11px; font-weight: 800; transform: rotate(5deg);
}
body[data-game="bluff"] .pr-title-pill {
  background: #facc15; color: #09090b; border: 2.5px solid #09090b;
  box-shadow: 3px 3px 0 #09090b; border-radius: 8px;
}
body[data-game="bluff"] .pr-code-pill,
body[data-game="bluff"] .pr-chip,
body[data-game="bluff"] .pr-floating-crew,
body[data-game="bluff"] .pr-quick-react-btn {
  background: #2b0b62; color: #fff; border: 2.5px solid #09090b;
  box-shadow: 3px 3px 0 #09090b; border-radius: 8px;
}
body[data-game="bluff"] .pr-drawer {
  border-left: 3px solid #09090b; background: #260a58; box-shadow: -8px 0 0 #ec4899; backdrop-filter: none;
}
body[data-game="bluff"] .p-card {
  background: #2c0c64;
  border: 3px solid #09090b;
  border-radius: 16px;
  box-shadow: 7px 7px 0 #facc15;
  backdrop-filter: none;
}
body[data-game="bluff"] .p-invite-strip {
  background: #2c0c64; border: 3px solid #09090b; box-shadow: 5px 5px 0 #ec4899; border-radius: 12px;
}
body[data-game="bluff"] .p-btn { border: 2.5px solid #09090b; border-radius: 10px; box-shadow: 4px 4px 0 #09090b; text-transform: uppercase; }
body[data-game="bluff"] .p-btn:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: 2px 2px 0 #09090b; }
body[data-game="bluff"] .p-btn-primary { background: #facc15; color: #09090b; }
body[data-game="bluff"] .p-input { background: #140530; border: 2.5px solid #09090b; box-shadow: 3px 3px 0 #ec4899; }
body[data-game="bluff"] .pr-chat-log { background: #160634; border: 2.5px solid #09090b; }
body[data-game="bluff"] .pr-modal { background: #2c0c64; border: 3px solid #09090b; box-shadow: 8px 8px 0 #facc15; }
`,
  },

  /* ── 8. QUIZ: Телевизионная Арена Kahoot (полуночный индиго + лучи прожекторов + поп-аркада) ── */
  quiz: {
    label: 'Телевизионная Арена Kahoot',
    themeColor: '#0e052b',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-qz">' +
        '<span class="mh-qz-spd"></span>' +
        '<span class="mh-qz-title">КВИЗ-БАТТЛ</span>' +
        '<span class="mh-qz-live">LIVE</span>' +
        '<span class="mh-qz-spd mh-qz-spd-r"></span>' +
      '</div>',
    sceneHtml:
      '<div class="qz-beam qz-beam-l"></div>' +
      '<div class="qz-beam qz-beam-r"></div>' +
      '<div class="qz-stage-dots"></div>',
    css: `
body[data-game="quiz"] {
  --bg: #0e052b;
  --ac: #facc15 !important;
  --ac2: #7c3aed !important;
  --ink: #ffffff;
  --muted: #c4b5fd;
  --line: rgba(167, 139, 250, 0.34);
  --panel: rgba(23, 10, 66, 0.92);
  --hud-bg: rgba(22, 9, 64, 0.88);
  --hud-border: rgba(250, 204, 21, 0.45);
  --hud-ink: #ffffff;
  --drawer-bg: #160842;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="quiz"] .pr-bg {
  background:
    radial-gradient(65% 50% at 50% 0%, rgba(124, 58, 237, 0.42), transparent 62%),
    radial-gradient(50% 45% at 50% 100%, rgba(250, 204, 21, 0.16), transparent 65%),
    #0e052b;
}
.qz-beam { position: absolute; top: -15%; width: 34vw; height: 130vh; transform-origin: top center; filter: blur(16px); opacity: 0.24; }
.qz-beam-l {
  left: 6%; background: linear-gradient(to bottom, rgba(250, 204, 21, 0.72), rgba(168, 85, 247, 0.18) 65%, transparent);
  clip-path: polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%); animation: qzBeamL 7s ease-in-out infinite alternate;
}
.qz-beam-r {
  right: 6%; background: linear-gradient(to bottom, rgba(56, 189, 248, 0.72), rgba(124, 58, 237, 0.18) 65%, transparent);
  clip-path: polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%); animation: qzBeamR 8.5s ease-in-out infinite alternate;
}
.qz-stage-dots {
  position: absolute; inset: auto 0 0 0; height: 180px;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 2px, transparent 2px);
  background-size: 32px 32px; mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.55), transparent);
}
@keyframes qzBeamL { from { transform: rotate(-18deg); } to { transform: rotate(12deg); } }
@keyframes qzBeamR { from { transform: rotate(18deg); } to { transform: rotate(-12deg); } }
/* Мастхед Квиз-Баттла: неоновый бродкаст-гребень с лучами скорости */
.mh-qz {
  display: inline-flex; align-items: center; gap: 14px;
  padding: 9px 26px; border-radius: 14px;
  background: linear-gradient(135deg, #4c1d95, #1e1b4b);
  border: 3px solid #09090b;
  box-shadow: 7px 7px 0 #facc15, 0 0 30px rgba(124, 58, 237, 0.45);
}
.mh-qz-spd {
  width: 28px; height: 6px; border-radius: 999px;
  background: linear-gradient(90deg, transparent, #38bdf8, #facc15);
}
.mh-qz-spd-r { background: linear-gradient(270deg, transparent, #38bdf8, #facc15); }
.mh-qz-title {
  font-family: var(--display);
  font-size: clamp(16px, 2.3vw, 22px); font-weight: 800; color: #ffffff;
  text-shadow: 0 0 18px rgba(250, 204, 21, 0.55);
}
.mh-qz-live {
  padding: 3px 9px; border-radius: 6px; background: #ef4444; color: #ffffff;
  font-family: var(--mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.08em;
  box-shadow: 0 0 14px rgba(239, 68, 68, 0.75);
}
body[data-game="quiz"] .pr-title-pill { background: #facc15; color: #120624; border: 2px solid #09090b; }
body[data-game="quiz"] .pr-drawer { border-left: 3px solid #09090b; background: #160842; box-shadow: -6px 0 0 #7c3aed; backdrop-filter: none; }
body[data-game="quiz"] .p-card {
  background: linear-gradient(180deg, rgba(33, 15, 92, 0.94), rgba(18, 8, 52, 0.96));
  border: 3px solid #09090b;
  border-radius: 16px;
  box-shadow: 7px 7px 0 #facc15;
  backdrop-filter: none;
}
body[data-game="quiz"] .p-btn { border-radius: 12px; border: 2px solid #09090b; box-shadow: 0 5px 0 #09090b, inset 0 1px 0 rgba(255, 255, 255, 0.35); }
body[data-game="quiz"] .p-btn:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 2px 0 #09090b; }
body[data-game="quiz"] .p-btn-primary {
  background: linear-gradient(180deg, #fde047, #eab308); color: #1a0c00;
  box-shadow: 0 5px 0 #854d0e, inset 0 1px 0 rgba(255, 255, 255, 0.65);
}
body[data-game="quiz"] .qz-opt { box-shadow: 0 5px 0 rgba(0, 0, 0, 0.55), inset 0 2px 0 rgba(255, 255, 255, 0.3); border-width: 0; }
body[data-game="quiz"] .qz-opt:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 2px 0 rgba(0, 0, 0, 0.55); }
`,
  },

  /* ── 9. WAVELENGTH: Ретро-радиола 70-х (СВЕТЛАЯ ТЕМА: винтажный крем + орех и латунь + FM-шкала) ── */
  wavelength: {
    label: 'Ретро-радиола 70-х',
    themeColor: '#4a2c18',
    colorScheme: 'light',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-wl">' +
        '<div class="mh-wl-face">' +
          '<span class="mh-wl-fm">FM 104.7</span>' +
          '<span class="mh-wl-title">ДЛИНА ВОЛНЫ</span>' +
          '<span class="mh-wl-led">STEREO</span>' +
        '</div>' +
        '<div class="mh-wl-ticks"><span class="mh-wl-needle"></span></div>' +
      '</div>',
    sceneHtml:
      '<svg class="wl-ring-bg" viewBox="0 0 360 360" fill="none">' +
        '<circle cx="180" cy="180" r="164" stroke="#4a2c18" stroke-width="2" stroke-dasharray="3 7"/>' +
        '<circle cx="180" cy="180" r="130" stroke="#d9532f" stroke-width="1.4"/>' +
        '<circle cx="180" cy="180" r="96" stroke="#3c7a57" stroke-width="1.4" stroke-dasharray="10 6"/>' +
        '<circle cx="180" cy="180" r="62" stroke="#4a2c18" stroke-width="1"/>' +
      '</svg>' +
      '<div class="wl-grille"></div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="wavelength"] {
  --bg: #f5ecd9;
  --ac: #d9532f !important;
  --ac2: #3c7a57 !important;
  --ink: #2c1a0e;
  --muted: #664c38;
  --line: rgba(92, 58, 33, 0.34);
  --panel: #fbf5e6;
  --drawer-bg: #faf0da;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="wavelength"] .pr-bg {
  background:
    repeating-linear-gradient(0deg, rgba(74, 44, 24, 0.03) 0 2px, transparent 2px 10px),
    radial-gradient(65% 55% at 15% 18%, rgba(217, 83, 47, 0.1), transparent 65%),
    radial-gradient(55% 55% at 88% 82%, rgba(60, 122, 87, 0.12), transparent 65%),
    #f5ecd9;
}
.wl-ring-bg { position: absolute; right: -80px; bottom: -80px; width: 390px; height: 390px; opacity: 0.16; }
.wl-grille {
  position: absolute; left: 0; top: 0; bottom: 0; width: 20px;
  background: repeating-linear-gradient(to bottom, rgba(74, 44, 24, 0.14) 0 3px, transparent 3px 8px);
}
/* Мастхед Wavelength: винтажная 70s Hi-Fi латунная радиола */
.mh-wl {
  width: min(560px, 100%); padding: 10px 18px 8px; border-radius: 16px;
  background: linear-gradient(180deg, #5c3a21, #3e2412);
  border: 2.5px solid #d4a24c;
  box-shadow: 0 7px 0 #2a170b, 0 12px 24px rgba(44, 26, 14, 0.25);
}
.mh-wl-face {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
}
.mh-wl-fm {
  font-family: var(--mono); font-size: 12px; font-weight: 800; color: #facc15;
  padding: 2px 8px; border-radius: 6px; background: rgba(0, 0, 0, 0.35); border: 1px solid #d4a24c;
}
.mh-wl-title {
  font-family: var(--display); font-size: clamp(14px, 2vw, 19px); font-weight: 800;
  letter-spacing: 0.06em; color: #fae5b2;
}
.mh-wl-led {
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.12em;
  color: #fff; background: #d9532f; padding: 2px 8px; border-radius: 999px;
  box-shadow: 0 0 10px rgba(217, 83, 47, 0.7);
}
.mh-wl-ticks {
  position: relative; height: 10px; margin-top: 7px; border-radius: 999px;
  background:
    repeating-linear-gradient(90deg, rgba(250, 229, 178, 0.65) 0 1.5px, transparent 1.5px 14px),
    rgba(16, 9, 4, 0.6);
  border: 1px solid rgba(212, 162, 76, 0.45);
}
.mh-wl-needle {
  position: absolute; top: -2px; bottom: -2px; left: 56%; width: 3px; border-radius: 2px;
  background: #f97316; box-shadow: 0 0 8px #fb923c;
}
body[data-game="wavelength"] .pr-title-pill {
  background: #4a2c18; border: 1.5px solid #d4a24c; color: #fae5b2; border-radius: 12px;
}
body[data-game="wavelength"] .pr-code-pill,
body[data-game="wavelength"] .pr-chip {
  background: #fbf5e6; border: 2px solid #5c3a21; color: #2c1a0e; border-radius: 12px;
}
body[data-game="wavelength"] .pr-drawer { border-left: 2.5px solid #5c3a21; background: #faf0da; }
body[data-game="wavelength"] .p-card {
  background: #fbf5e6;
  border: 2.5px solid #5c3a21;
  border-radius: 20px;
  box-shadow: 0 10px 0 #5c3a21;
}
body[data-game="wavelength"] .p-invite-strip {
  background: #fbf5e6; border: 2px solid #5c3a21; box-shadow: 0 4px 0 #5c3a21;
}
body[data-game="wavelength"] .p-btn-primary {
  background: linear-gradient(180deg, #e05e3a, #c2411f); color: #fff8eb; box-shadow: 0 4px 0 #7c250e;
}
body[data-game="wavelength"] .p-input { background: #fffdf7; border: 2px solid #5c3a21; }
body[data-game="wavelength"] .pr-chat-log { background: #efe1c6; border: 2px solid #8a6440; }
body[data-game="wavelength"] .wl-spectrum {
  background: linear-gradient(90deg, rgba(217, 83, 47, 0.22) 0%, #fcf7ea 45%, #fcf7ea 55%, rgba(60, 122, 87, 0.24) 100%);
  border: 2px solid #4a2c18;
}
body[data-game="wavelength"] .wl-side-l { color: #b93818; }
body[data-game="wavelength"] .wl-side-r { color: #245c3e; }
body[data-game="wavelength"] .wl-arrow { color: #664c38; }
body[data-game="wavelength"] .wl-clue-hero { background: linear-gradient(135deg, #fff5e1, #fae6c3); border: 2px solid #d9532f; box-shadow: 0 6px 18px rgba(217, 83, 47, 0.14); }
body[data-game="wavelength"] .wl-clue-word { color: #2c1a0e; }
body[data-game="wavelength"] .wl-dial-wrap { background: #3e2414; border: 3px solid #d4a24c; border-radius: 18px; padding: 14px 12px 10px; box-shadow: inset 0 4px 16px rgba(0, 0, 0, 0.45); }
body[data-game="wavelength"] .wl-range { background: linear-gradient(90deg, #d9532f, #d4a24c, #3c7a57); }
body[data-game="wavelength"] .wl-range::-webkit-slider-thumb { border-color: #4a2c18; background: #fae5b2; }
body[data-game="wavelength"] .wl-res-row { background: #fffaf0; border-color: #c9ae85; color: #2c1a0e; }
body[data-game="wavelength"] .wl-res-row.bullseye { background: #fde8e2; border-color: #d9532f; }
body[data-game="wavelength"] .wl-res-row.close { background: #fef3c7; border-color: #d97706; }
body[data-game="wavelength"] .wl-res-row.near { background: #dcfce7; border-color: #3c7a57; }
body[data-game="wavelength"] .wl-pod { background: #fffaf0; border: 2px solid #5c3a21; color: #2c1a0e; }
body[data-game="wavelength"] .wl-pod.r1 { background: #fef3c7; border-color: #d4a24c; }
body[data-game="wavelength"] .wl-pod.r2 { background: #f1f5f9; border-color: #94a3b8; }
body[data-game="wavelength"] .wl-pod.r3 { background: #ffedd5; border-color: #d9532f; }
`,
  },

  /* ── 10. SIGAME: Телестудия «Своя Игра» (королевский ТВ-синий + золотой маркюи + ON AIR) ── */
  sigame: {
    label: 'Телестудия «Своя Игра»',
    themeColor: '#04103a',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-si">' +
        '<span class="mh-si-kicker">STUDIO A · QUIZ</span>' +
        '<span class="mh-si-sep" aria-hidden="true">/</span>' +
        '<span class="mh-si-title">СВОЯ ИГРА</span>' +
        '<span class="mh-si-air"><i class="mh-si-dot" aria-hidden="true"></i>ON AIR</span>' +
      '</div>',
    sceneHtml:
      '<div class="si-spot si-spot-1"></div>' +
      '<div class="si-spot si-spot-2"></div>' +
      '<div class="si-studio-floor"></div>',
    css: `
body[data-game="sigame"] {
  --bg: #04103a;
  --ac: #fbbf24 !important;
  --ac2: #3b82f6 !important;
  --ink: #f8fbff;
  --muted: #9ec0f5;
  --line: rgba(251, 191, 36, 0.36);
  --panel: rgba(8, 25, 84, 0.92);
  --hud-bg: rgba(7, 22, 76, 0.88);
  --hud-border: rgba(251, 191, 36, 0.45);
  --hud-ink: #f8fbff;
  --drawer-bg: #07174d;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="sigame"] .pr-bg {
  background:
    radial-gradient(65% 50% at 50% 0%, rgba(37, 99, 235, 0.44), transparent 62%),
    radial-gradient(55% 45% at 50% 100%, rgba(251, 191, 36, 0.16), transparent 65%),
    linear-gradient(180deg, #061854 0%, #030b2b 100%);
}
.si-spot {
  position: absolute; top: -80px; width: 42vw; height: 115vh; transform-origin: top center;
  filter: blur(18px); opacity: 0.24;
  background: linear-gradient(to bottom, rgba(253, 224, 71, 0.78), rgba(251, 191, 36, 0.16) 58%, transparent);
  clip-path: polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%);
}
.si-spot-1 { left: 2%; animation: siSpotL 8s ease-in-out infinite alternate; }
.si-spot-2 { right: 2%; animation: siSpotR 9.5s ease-in-out infinite alternate; }
.si-studio-floor {
  position: absolute; inset: auto 0 0 0; height: 120px;
  background: linear-gradient(to top, rgba(251, 191, 36, 0.14), transparent);
  border-top: 1px solid rgba(251, 191, 36, 0.16);
}
@keyframes siSpotL { from { transform: rotate(-16deg); } to { transform: rotate(8deg); } }
@keyframes siSpotR { from { transform: rotate(16deg); } to { transform: rotate(-8deg); } }
/* Мастхед Своей Игры: ТВ-планка студии с индикатором ON AIR */
.mh-si {
  display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: center;
  padding: 8px 22px; border-radius: 10px;
  background: linear-gradient(180deg, #0f2c8c, #071752);
  border: 1.5px solid rgba(251, 191, 36, 0.72);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
.mh-si-kicker {
  font-family: var(--mono); font-size: 10px; font-weight: 700; letter-spacing: 0.16em;
  color: #93c5fd; text-transform: uppercase;
}
.mh-si-sep { color: rgba(255, 255, 255, 0.25); font-family: var(--mono); font-size: 11px; }
.mh-si-title {
  font-family: var(--display);
  font-size: clamp(15px, 2.1vw, 21px); font-weight: 800; letter-spacing: 0.08em; color: #fef08a;
  text-shadow: 0 2px 12px rgba(251, 191, 36, 0.38);
}
.mh-si-air {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 3px 9px; border-radius: 5px; background: rgba(220, 38, 38, 0.9); color: #ffffff;
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.12em;
  border: 1px solid rgba(254, 202, 202, 0.45);
}
.mh-si-dot {
  width: 6px; height: 6px; border-radius: 50%; background: #ffffff; display: block;
  animation: siBlink 1.4s ease-in-out infinite alternate;
}
@keyframes siBlink { from { opacity: 0.45; } to { opacity: 1; } }
body[data-game="sigame"] .pr-title-pill {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.28), rgba(37, 99, 235, 0.4));
  border: 1.5px solid #fbbf24; color: #fef08a; letter-spacing: 0.04em;
}
body[data-game="sigame"] .pr-drawer { border-left: 2px solid #fbbf24; background: #07174d; }
body[data-game="sigame"] .p-card {
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(12, 34, 108, 0.92), rgba(5, 16, 58, 0.96));
  border: 2px solid #94a3b8;
  box-shadow: inset 0 0 0 1px rgba(251, 191, 36, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 14px 36px rgba(0, 0, 0, 0.55);
}
body[data-game="sigame"] .p-btn-primary {
  background: linear-gradient(180deg, #fde047, #d97706); color: #05103a; box-shadow: 0 0 18px rgba(251, 191, 36, 0.4);
}
body[data-game="sigame"] .p-btn-primary:disabled,
body[data-game="sigame"] .p-btn-gold:disabled {
  background: #112668; color: #fef9c3; border: 1.5px solid #fbbf24;
  box-shadow: none; opacity: 0.62;
}
body[data-game="sigame"] .p-h1 { color: #fef08a; text-shadow: 0 2px 14px rgba(251, 191, 36, 0.35); }
`,
  },

  /* ── 11. MUSIC: Hi-Fi Винил-Лаунж (обсидиан + тёплое шампань-золото + глубокий рубин) ── */
  music: {
    label: 'Hi-Fi Винил-Лаунж',
    themeColor: '#110421',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-mus">' +
        '<span class="mh-mus-rule" aria-hidden="true"></span>' +
        '<div class="mh-mus-plaque">' +
          '<div class="mh-mus-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
          '<span class="mh-mus-kicker">HI-FI VINYL</span>' +
          '<span class="mh-mus-sep" aria-hidden="true">/</span>' +
          '<span class="mh-mus-title">УГАДАЙ МЕЛОДИЮ</span>' +
          '<div class="mh-mus-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
        '</div>' +
        '<span class="mh-mus-rule" aria-hidden="true"></span>' +
      '</div>',
    sceneHtml:
      '<div class="mus-lounge-glow"></div>' +
      '<svg class="mus-vinyl-rings" viewBox="0 0 360 360" fill="none">' +
        '<circle cx="180" cy="180" r="168" stroke="#e2b866" stroke-width="1.2"/>' +
        '<circle cx="180" cy="180" r="142" stroke="#e2b866" stroke-width="0.9" stroke-dasharray="6 10"/>' +
        '<circle cx="180" cy="180" r="116" stroke="#e2b866" stroke-width="0.8"/>' +
        '<circle cx="180" cy="180" r="90" stroke="#b91c42" stroke-width="1"/>' +
        '<circle cx="180" cy="180" r="56" stroke="#e2b866" stroke-width="1.1"/>' +
        '<circle cx="180" cy="180" r="12" stroke="#e2b866" stroke-width="1.4"/>' +
      '</svg>' +
      '<div class="mus-lounge-vig"></div>',
    css: `
body[data-game="music"] {
  --bg: #0c090b;
  --ac: #e2b866 !important;
  --ac2: #9f1239 !important;
  --ink: #f7f1e8;
  --muted: #b8a89c;
  --line: rgba(226, 184, 102, 0.24);
  --panel: rgba(20, 15, 18, 0.92);
  --panel-hi: rgba(29, 22, 26, 0.95);
  --hud-bg: rgba(15, 11, 14, 0.92);
  --hud-border: rgba(226, 184, 102, 0.3);
  --hud-ink: #f7f1e8;
  --drawer-bg: #110c0f;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="music"] .pr-bg {
  background:
    radial-gradient(56% 44% at 16% 8%, rgba(226, 184, 102, 0.11), transparent 64%),
    radial-gradient(52% 46% at 86% 90%, rgba(159, 18, 57, 0.14), transparent 66%),
    linear-gradient(180deg, #130e11 0%, #0c090b 58%, #080607 100%);
}
.mus-lounge-glow {
  position: absolute; top: -80px; left: 50%; transform: translateX(-50%);
  width: min(820px, 100vw); height: 320px;
  background: radial-gradient(ellipse at 50% 20%, rgba(226, 184, 102, 0.12), rgba(159, 18, 57, 0.05) 52%, transparent 74%);
}
.mus-vinyl-rings {
  position: absolute; right: -70px; bottom: -70px;
  width: min(380px, 65vw); height: min(380px, 65vw); opacity: 0.09;
}
.mus-lounge-vig {
  position: absolute; inset: 0;
  background: radial-gradient(ellipse 78% 74% at 50% 44%, transparent 40%, rgba(6, 4, 5, 0.72) 100%);
}
/* Мастхед Угадай Мелодию: тёплая винил-лаунж планка с латунным обрамлением */
.mh-mus {
  display: flex; align-items: center; justify-content: center; gap: 14px; width: 100%;
}
.mh-mus-rule {
  flex: 1; height: 1px; max-width: 180px;
  background: linear-gradient(90deg, transparent, rgba(226, 184, 102, 0.34), transparent);
}
.mh-mus-plaque {
  display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: center;
  padding: 8px 20px; border-radius: 999px;
  background: linear-gradient(180deg, rgba(26, 19, 23, 0.94), rgba(14, 10, 12, 0.96));
  border: 1px solid rgba(226, 184, 102, 0.34);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.54), inset 0 1px 0 rgba(245, 222, 176, 0.1);
}
.mh-mus-kicker {
  font-family: var(--mono); font-size: 10px; font-weight: 700; letter-spacing: 0.16em;
  color: #e2b866; text-transform: uppercase;
}
.mh-mus-sep { color: rgba(247, 241, 232, 0.24); font-family: var(--mono); font-size: 11px; }
.mh-mus-title {
  font-family: var(--display);
  font-size: clamp(13px, 1.8vw, 17px); font-weight: 800; letter-spacing: 0.08em;
  color: #faf4ea;
}
.mh-mus-eq { display: inline-flex; align-items: flex-end; gap: 3px; height: 16px; }
.mh-mus-eq i {
  display: block; width: 3px; border-radius: 2px;
  background: linear-gradient(to top, #9f1239, #e2b866);
  animation: musEq 0.85s ease-in-out infinite alternate;
}
.mh-mus-eq i:nth-child(1) { height: 7px; animation-delay: 0s; }
.mh-mus-eq i:nth-child(2) { height: 14px; animation-delay: 0.18s; }
.mh-mus-eq i:nth-child(3) { height: 10px; animation-delay: 0.35s; }
.mh-mus-eq i:nth-child(4) { height: 13px; animation-delay: 0.12s; }
@keyframes musEq { from { transform: scaleY(0.35); } to { transform: scaleY(1); } }
body[data-game="music"] .pr-title-pill {
  background: linear-gradient(180deg, rgba(26, 19, 23, 0.94), rgba(15, 11, 14, 0.96));
  border: 1px solid rgba(226, 184, 102, 0.34); color: #faf4ea; border-radius: 10px;
}
body[data-game="music"] .pr-code-pill {
  background: rgba(16, 12, 14, 0.94); border-color: rgba(226, 184, 102, 0.3); color: #e2b866; border-radius: 10px;
}
body[data-game="music"] .pr-chip {
  background: rgba(16, 12, 14, 0.9); border-color: rgba(245, 222, 176, 0.14); color: #efe7dc; border-radius: 10px;
}
body[data-game="music"] .pr-drawer { border-left: 1px solid rgba(226, 184, 102, 0.28); background: #110c0f; }
body[data-game="music"] .p-card {
  background: linear-gradient(180deg, rgba(24, 18, 21, 0.94), rgba(14, 10, 13, 0.96));
  border: 1px solid rgba(226, 184, 102, 0.24);
  border-radius: 16px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(245, 222, 176, 0.08);
}
body[data-game="music"] .p-card-glow {
  border-color: rgba(226, 184, 102, 0.34);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.6), 0 0 24px rgba(226, 184, 102, 0.07);
}
body[data-game="music"] .p-btn-primary,
body[data-game="music"] .p-btn-gold {
  background: linear-gradient(180deg, #ebd092 0%, #c99742 100%);
  color: #160e05;
  border: 1px solid rgba(247, 232, 198, 0.42);
  box-shadow: 0 3px 0 #6e4f1a, 0 8px 20px rgba(0, 0, 0, 0.36);
}
body[data-game="music"] .p-btn-primary:disabled,
body[data-game="music"] .p-btn-gold:disabled {
  background: #251c20; color: #f7efe2; border: 1.5px solid #c99742;
  box-shadow: none; opacity: 0.62;
}
body[data-game="music"] .p-seg button.active {
  background: linear-gradient(135deg, #e2b866, #c4923e); color: #160e05; border-color: transparent;
}
body[data-game="music"] .p-input {
  background: rgba(11, 8, 10, 0.92); border-color: rgba(226, 184, 102, 0.24); color: #f7f1e8;
}
body[data-game="music"] .pr-chat-log { background: rgba(10, 7, 9, 0.88); border-color: rgba(226, 184, 102, 0.16); }
body[data-game="music"] .pr-modal { background: #161013; border-color: rgba(226, 184, 102, 0.38); }
body[data-game="music"] .p-h1 { color: #faf4ea; text-shadow: none; }
`,
  },

  /* ── 12. BOMB: Взрывной Аркад-Комикс (вулканический уголь + трафарет + шевроны опасности) ── */
  bomb: {
    label: 'Взрывной Аркад-Комикс',
    themeColor: '#180808',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-bmb">' +
        '<div class="mh-bmb-chev"></div>' +
        '<div class="mh-bmb-mid">' +
          '<span class="mh-bmb-title">БОМБА В СЛОВАХ</span>' +
          '<span class="mh-bmb-badge">8 SEC FUSE</span>' +
        '</div>' +
        '<div class="mh-bmb-chev"></div>' +
      '</div>',
    sceneHtml:
      '<div class="bmb-ember"></div>' +
      '<div class="bmb-stripe-l"></div>' +
      '<div class="bmb-stripe-r"></div>',
    css: `
body[data-game="bomb"] {
  --bg: #180808;
  --ac: #f97316 !important;
  --ac2: #ef4444 !important;
  --ink: #fff5ed;
  --muted: #fdba74;
  --line: rgba(249, 115, 22, 0.45);
  --panel: rgba(34, 12, 10, 0.94);
  --hud-bg: rgba(32, 10, 8, 0.9);
  --hud-border: rgba(249, 115, 22, 0.55);
  --hud-ink: #fff5ed;
  --drawer-bg: #1e0a09;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="bomb"] .pr-bg {
  background:
    radial-gradient(70% 55% at 50% 100%, rgba(239, 68, 68, 0.34), transparent 64%),
    radial-gradient(50% 45% at 85% 15%, rgba(249, 115, 22, 0.2), transparent 60%),
    #180808;
}
.bmb-ember {
  position: absolute; inset: auto 0 -40px 0; height: 42vh;
  background: radial-gradient(ellipse at 50% 100%, rgba(251, 146, 60, 0.42), rgba(220, 38, 38, 0.16) 52%, transparent 75%);
  animation: bmbPulse 2.6s ease-in-out infinite alternate;
}
.bmb-stripe-l, .bmb-stripe-r {
  position: absolute; top: 0; bottom: 0; width: 10px; opacity: 0.42;
  background: repeating-linear-gradient(-45deg, #f97316 0 10px, #180808 10px 20px);
}
.bmb-stripe-l { left: 0; }
.bmb-stripe-r { right: 0; }
@keyframes bmbPulse { from { opacity: 0.65; transform: scaleY(0.95); } to { opacity: 1; transform: scaleY(1.08); } }
/* Мастхед Бомбы: трафарет + предупреждающие шевроны */
.mh-bmb {
  width: min(560px, 100%); border-radius: 10px; overflow: hidden;
  border: 2.5px solid #f97316; background: #260c0a;
  box-shadow: 0 6px 0 #7c2d12, 0 0 28px rgba(239, 68, 68, 0.28);
}
.mh-bmb-chev {
  height: 7px;
  background: repeating-linear-gradient(-45deg, #f97316 0 11px, #180808 11px 22px);
}
.mh-bmb-mid {
  display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap;
  padding: 9px 18px;
}
.mh-bmb-title {
  font-family: var(--display); font-size: clamp(15px, 2.2vw, 22px); font-weight: 800;
  letter-spacing: 0.05em; color: #fff5ed; text-shadow: 2px 2px 0 #7c2d12;
}
.mh-bmb-badge {
  padding: 3px 9px; border-radius: 5px; background: #ef4444; color: #fff;
  font-family: var(--mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.08em;
}
body[data-game="bomb"] .pr-drawer { border-left: 2.5px solid #ea580c; background: #1e0a09; backdrop-filter: none; }
body[data-game="bomb"] .p-card {
  background: linear-gradient(180deg, rgba(40, 14, 12, 0.94), rgba(24, 8, 8, 0.96));
  border: 2.5px solid #ea580c; border-radius: 10px;
  box-shadow: 0 7px 0 #7c2d12, 0 14px 32px rgba(0, 0, 0, 0.55);
  backdrop-filter: none;
}
body[data-game="bomb"] .p-btn { border: 2px solid #09090b; box-shadow: 0 4px 0 #7c2d12; text-transform: uppercase; }
body[data-game="bomb"] .p-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 #7c2d12; }
body[data-game="bomb"] .p-btn-primary { background: linear-gradient(180deg, #fb923c, #dc2626); color: #ffffff; }
body[data-game="bomb"] .p-input { background: #120505; border: 2px solid #f97316; }
body[data-game="bomb"] .pr-chat-log { background: #120505; border-color: rgba(249, 115, 22, 0.35); }
`,
  },

  /* ── 13. UNO: Карнавальный Стол UNO (глянцевый изумруд + 4-цветный логотип + белые рамки) ── */
  uno: {
    label: 'Карнавальный Стол UNO',
    themeColor: '#0c3329',
    colorScheme: 'dark',
    layout: 'tabletop',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-uno">' +
        '<span class="mh-uno-dots"><i style="background:#ef4444"></i><i style="background:#facc15"></i><i style="background:#22c55e"></i><i style="background:#3b82f6"></i></span>' +
        '<span class="mh-uno-title">UNO ОНЛАЙН</span>' +
      '</div>',
    sceneHtml:
      '<div class="uno-oval"></div>' +
      '<div class="uno-fan uno-f1"></div>' +
      '<div class="uno-fan uno-f2"></div>' +
      '<div class="uno-fan uno-f3"></div>' +
      '<div class="uno-fan uno-f4"></div>',
    css: `
body[data-game="uno"] {
  --bg: #0c3329;
  --ac: #facc15 !important;
  --ac2: #ef4444 !important;
  --ink: #ffffff;
  --muted: #b5e3d3;
  --line: rgba(255, 255, 255, 0.38);
  --panel: rgba(11, 58, 46, 0.92);
  --hud-bg: rgba(9, 44, 35, 0.9);
  --hud-border: rgba(255, 255, 255, 0.55);
  --hud-ink: #ffffff;
  --drawer-bg: #0b3328;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="uno"] .pr-bg {
  background:
    radial-gradient(60% 55% at 50% 45%, rgba(22, 128, 96, 0.45), transparent 65%),
    radial-gradient(50% 45% at 12% 15%, rgba(239, 68, 68, 0.2), transparent 60%),
    radial-gradient(50% 45% at 90% 85%, rgba(59, 130, 246, 0.2), transparent 60%),
    #0c3329;
}
.uno-oval {
  position: absolute; left: 50%; top: 50%; width: 78vw; height: 52vh;
  transform: translate(-50%, -50%) rotate(-12deg);
  border-radius: 50%; border: 4px solid rgba(255, 255, 255, 0.08);
  background: radial-gradient(ellipse, rgba(255, 255, 255, 0.04), transparent 70%);
}
.uno-fan { position: absolute; width: 76px; height: 112px; border-radius: 12px; border: 4px solid rgba(255, 255, 255, 0.22); opacity: 0.14; }
.uno-f1 { right: 44px; bottom: 26px; background: #ef4444; transform: rotate(-16deg); }
.uno-f2 { right: 26px; bottom: 30px; background: #facc15; transform: rotate(-4deg); }
.uno-f3 { right: 12px; bottom: 26px; background: #3b82f6; transform: rotate(9deg); }
.uno-f4 { left: 22px; bottom: 64px; background: #22c55e; transform: rotate(-12deg); }
/* Мастхед UNO: глянцевый наклонённый карнавальный логотип с белой окантовкой */
.mh-uno {
  display: inline-flex; align-items: center; gap: 12px;
  padding: 9px 26px; border-radius: 999px;
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 55%, #b91c1c 100%);
  border: 3px solid #ffffff;
  box-shadow: 0 7px 0 rgba(0, 0, 0, 0.38), 0 0 26px rgba(250, 204, 21, 0.35);
  transform: rotate(-2deg);
}
.mh-uno-dots { display: inline-flex; gap: 4px; }
.mh-uno-dots i { width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid #fff; display: block; }
.mh-uno-title {
  font-family: var(--display); font-size: clamp(16px, 2.3vw, 22px); font-weight: 800;
  color: #fde047; letter-spacing: 0.06em;
  text-shadow: 2px 3px 0 #111827;
}
body[data-game="uno"] .pr-title-pill {
  background: #ef4444; border: 2px solid #ffffff; color: #ffffff; box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
}
body[data-game="uno"] .pr-drawer { border-left: 3px solid rgba(255, 255, 255, 0.78); background: #0a3026; }
body[data-game="uno"] .p-card {
  background: linear-gradient(165deg, rgba(16, 74, 59, 0.94), rgba(9, 44, 35, 0.96));
  border: 3px solid rgba(255, 255, 255, 0.84);
  border-radius: 22px;
  box-shadow: inset 0 0 0 4px rgba(10, 48, 38, 0.85), 0 14px 32px rgba(0, 0, 0, 0.46);
}
body[data-game="uno"] .p-btn-primary {
  background: linear-gradient(180deg, #fde047, #f59e0b); color: #1c1200;
  border: 2px solid #ffffff; box-shadow: 0 4px 0 rgba(0, 0, 0, 0.35);
}
body[data-game="uno"] .pr-chat-log { background: rgba(6, 30, 23, 0.82); border-color: rgba(255, 255, 255, 0.25); }
body[data-game="uno"] .pr-modal { background: #0c3329; border: 2.5px solid #ffffff; }
`,
  },

  /* ── 14. DURAK: Зелёное Сукно Казино (изумрудное сукно + табличка из красного дерева и золота) ── */
  durak: {
    label: 'Зелёное Сукно Казино',
    themeColor: '#0b3d24',
    colorScheme: 'dark',
    layout: 'tabletop',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-drk">' +
        '<span class="mh-drk-kicker">TABLE 06</span>' +
        '<span class="mh-drk-sep" aria-hidden="true">/</span>' +
        '<span class="mh-drk-title">ДУРАК ОНЛАЙН</span>' +
      '</div>',
    sceneHtml:
      '<div class="drk-felt-grain"></div>' +
      '<div class="drk-suit drk-s1">♠</div>' +
      '<div class="drk-suit drk-s2">♥</div>' +
      '<div class="drk-suit drk-s3">♣</div>' +
      '<div class="drk-suit drk-s4">♦</div>',
    css: `
body[data-game="durak"] {
  --bg: #0b3d24;
  --ac: #d4af37 !important;
  --ac2: #b91c1c !important;
  --ink: #f8f4ea;
  --muted: #b5d6c3;
  --line: rgba(212, 175, 55, 0.44);
  --panel: rgba(8, 48, 28, 0.9);
  --hud-bg: rgba(46, 18, 10, 0.9);
  --hud-border: rgba(212, 175, 55, 0.58);
  --hud-ink: #f9e6b3;
  --drawer-bg: #09321d;
  --display: 'Unbounded', Georgia, serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="durak"] .pr-bg {
  background:
    radial-gradient(68% 60% at 50% 35%, rgba(28, 128, 76, 0.55), transparent 68%),
    radial-gradient(90% 90% at 50% 50%, #0d4a2b 0%, #062415 100%);
}
.drk-felt-grain {
  position: absolute; inset: 0; opacity: 0.22;
  background-image:
    repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.04) 0 1px, transparent 1px 4px),
    repeating-linear-gradient(-45deg, rgba(0, 0, 0, 0.12) 0 1px, transparent 1px 4px);
}
.drk-suit { position: absolute; font-size: 96px; line-height: 1; opacity: 0.06; font-family: Georgia, serif; color: #f8f4ea; }
.drk-s1 { top: 82px; left: 24px; }
.drk-s2 { top: 82px; right: 28px; color: #fca5a5; }
.drk-s3 { bottom: 60px; left: 30px; }
.drk-s4 { bottom: 20px; right: 32px; color: #fca5a5; }
/* Мастхед Дурака: табличка из красного дерева с золотой оправой */
.mh-drk {
  display: inline-flex; align-items: center; gap: 14px;
  padding: 9px 28px; border-radius: 999px;
  background: linear-gradient(180deg, #4b2013, #2c1008);
  border: 2px solid #d4af37;
  box-shadow: inset 0 1px 0 rgba(255, 226, 150, 0.45), 0 10px 26px rgba(0, 0, 0, 0.5);
}
.mh-drk-kicker { font-family: var(--mono); font-size: 10px; font-weight: 700; letter-spacing: 0.16em; color: #d4af37; }
.mh-drk-sep { font-family: var(--mono); font-size: 11px; color: rgba(249, 230, 179, 0.35); }
.mh-drk-title {
  font-family: var(--display);
  font-size: clamp(14px, 2vw, 20px); font-weight: 800; letter-spacing: 0.08em; color: #f9e6b3;
}
body[data-game="durak"] .pr-title-pill {
  background: linear-gradient(180deg, #4b2013, #2c1008); border: 1.5px solid #d4af37; color: #f9e6b3; font-size: 13.5px;
}
body[data-game="durak"] .pr-drawer { border-left: 2px solid #d4af37; background: #072b18; }
body[data-game="durak"] .p-card {
  background: radial-gradient(circle at 50% 0%, rgba(16, 85, 52, 0.92), rgba(7, 40, 24, 0.96));
  border: 2px solid rgba(212, 175, 55, 0.58);
  border-radius: 24px;
  box-shadow: inset 0 0 0 3px rgba(6, 36, 21, 0.72), 0 14px 32px rgba(0, 0, 0, 0.48);
}
body[data-game="durak"] .p-h1 { color: #f9e6b3; }
body[data-game="durak"] .p-btn-primary { background: linear-gradient(135deg, #e5c158, #b88a1e); color: #1d0c04; }
body[data-game="durak"] .pr-chat-log { background: rgba(5, 28, 16, 0.8); border-color: rgba(212, 175, 55, 0.3); }
body[data-game="durak"] .pr-modal { background: #0a3620; border-color: #d4af37; }
`,
  },

  /* ── 15. POKER: VIP Клуб Монте-Карло (глубокий изумрудный бархат + шампань-золото + филигрань) ── */
  poker: {
    label: 'VIP Клуб Монте-Карло',
    themeColor: '#05231b',
    colorScheme: 'dark',
    layout: 'tabletop',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-pkr">' +
        '<span class="mh-pkr-kicker">MONTE CARLO</span>' +
        '<span class="mh-pkr-sep" aria-hidden="true">/</span>' +
        '<span class="mh-pkr-title">TEXAS HOLD’EM</span>' +
        '<span class="mh-pkr-tag">VIP CLUB</span>' +
      '</div>',
    sceneHtml:
      '<div class="pkr-halo"></div>' +
      '<svg class="pkr-fil-l" viewBox="0 0 180 180" fill="none">' +
        '<path d="M12 168 L12 12 L168 12" stroke="#e6c886" stroke-width="1.6"/>' +
        '<path d="M24 146 L24 24 L146 24" stroke="#e6c886" stroke-width="0.9" stroke-dasharray="4 4"/>' +
        '<polygon points="36,36 48,24 60,36 48,48" stroke="#e6c886" stroke-width="1.2" fill="rgba(230,200,134,0.12)"/>' +
      '</svg>' +
      '<svg class="pkr-fil-r" viewBox="0 0 180 180" fill="none">' +
        '<path d="M168 12 L168 168 L12 168" stroke="#e6c886" stroke-width="1.6"/>' +
        '<path d="M156 34 L156 156 L34 156" stroke="#e6c886" stroke-width="0.9" stroke-dasharray="4 4"/>' +
        '<polygon points="144,144 132,156 120,144 132,132" stroke="#e6c886" stroke-width="1.2" fill="rgba(230,200,134,0.12)"/>' +
      '</svg>',
    css: `
body[data-game="poker"] {
  --bg: #05231b;
  --ac: #e6c886 !important;
  --ac2: #b88b3a !important;
  --ink: #faf5e8;
  --muted: #a9c7bc;
  --line: rgba(230, 200, 134, 0.42);
  --panel: rgba(6, 36, 28, 0.94);
  --hud-bg: rgba(24, 10, 8, 0.88);
  --hud-border: rgba(230, 200, 134, 0.55);
  --hud-ink: #f6e4bc;
  --drawer-bg: #062119;
  --display: 'Unbounded', Georgia, serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="poker"] .pr-bg {
  background:
    repeating-linear-gradient(45deg, rgba(230, 200, 134, 0.025) 0 1px, transparent 1px 22px),
    repeating-linear-gradient(-45deg, rgba(230, 200, 134, 0.025) 0 1px, transparent 1px 22px),
    radial-gradient(62% 50% at 50% 10%, rgba(230, 200, 134, 0.16), transparent 60%),
    radial-gradient(75% 75% at 50% 50%, #093529 0%, #031712 100%);
}
.pkr-halo { position: absolute; top: -80px; left: 50%; transform: translateX(-50%); width: 760px; height: 260px; background: radial-gradient(ellipse, rgba(230, 200, 134, 0.16), transparent 70%); }
.pkr-fil-l { position: absolute; top: 62px; left: 14px; width: 150px; height: 150px; opacity: 0.36; }
.pkr-fil-r { position: absolute; bottom: 14px; right: 14px; width: 150px; height: 150px; opacity: 0.36; }
/* Мастхед Покера: золотой герб Монте-Карло */
.mh-pkr {
  display: inline-flex; align-items: center; gap: 14px;
  padding: 9px 28px; border-radius: 999px;
  background: linear-gradient(180deg, #27100c, #150705);
  border: 1.5px solid #e6c886;
  outline: 1px solid rgba(230, 200, 134, 0.28); outline-offset: -5px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55);
}
.mh-pkr-kicker {
  font-family: var(--mono); font-size: 10px; font-weight: 700; letter-spacing: 0.16em; color: #e6c886;
}
.mh-pkr-sep { font-family: var(--mono); font-size: 11px; color: rgba(246, 228, 188, 0.35); }
.mh-pkr-title {
  font-family: var(--display);
  font-size: clamp(14px, 2vw, 20px); font-weight: 800; letter-spacing: 0.1em; color: #f6e4bc;
}
.mh-pkr-tag {
  padding: 2px 8px; border-radius: 999px;
  border: 1px solid rgba(230, 200, 134, 0.45); background: rgba(230, 200, 134, 0.12);
  font-family: var(--mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; color: #f6e4bc;
}
body[data-game="poker"] .pr-title-pill {
  background: rgba(34, 14, 10, 0.92); border: 1px solid #e6c886; color: #f6e4bc; font-size: 13.5px; letter-spacing: 0.04em;
}
body[data-game="poker"] .pr-drawer { border-left: 2px solid #e6c886; background: #051e17; }
body[data-game="poker"] .p-card {
  background: radial-gradient(circle at 50% 0%, rgba(16, 85, 52, 0.92), rgba(7, 40, 24, 0.96));
  border: 2px solid rgba(212, 175, 55, 0.58);
  outline: 1px solid rgba(230, 200, 134, 0.22);
  outline-offset: -7px;
  border-radius: 24px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.58);
}
body[data-game="poker"] .p-h1 { color: #f6e4bc; letter-spacing: 0.02em; text-shadow: 0 2px 1px rgba(0, 0, 0, 0.65), 0 0 18px rgba(230, 200, 134, 0.22); }
body[data-game="poker"] .p-h2 { color: #ebd29b; font-size: 18px; }
body[data-game="poker"] .p-label { color: #d6b879; }
body[data-game="poker"] .p-btn-primary {
  background: linear-gradient(135deg, #f3dca4, #c79a44); color: #160904; box-shadow: 0 6px 18px rgba(230, 200, 134, 0.28);
}
body[data-game="poker"] .p-btn-primary:disabled,
body[data-game="poker"] .p-btn-gold:disabled {
  background: #173428; color: #f9ebc8; border: 1.5px solid #e6c886;
  box-shadow: none; opacity: 0.62;
}
body[data-game="poker"] .pr-chat-log { background: rgba(3, 19, 15, 0.85); border-color: rgba(230, 200, 134, 0.28); }
body[data-game="poker"] .pr-modal { background: #072920; border-color: #e6c886; }
`,
  },

  /* ── 16. MONOPOLY: Классическая Настолка (СВЕТЛАЯ ТЕМА: знаменитый красный баннер + карты собственности) ── */
  monopoly: {
    label: 'Классическая Настолка',
    themeColor: '#d62828',
    colorScheme: 'light',
    layout: 'tabletop',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-mnp">' +
        '<span class="mh-mnp-kicker">BOARD EDITION</span>' +
        '<span class="mh-mnp-title">МОНОПОЛИЯ</span>' +
      '</div>',
    sceneHtml:
      '<div class="mnp-scene-frame"></div>' +
      '<div class="mnp-watermark">MONOPOLY</div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="monopoly"] {
  --bg: #dceee0;
  --ac: #d62828 !important;
  --ac2: #15803d !important;
  --ink: #111827;
  --muted: #243e2d;
  --line: #111827;
  --panel: #f5fbf6;
  --drawer-bg: #f3faf5;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="monopoly"] .pr-bg {
  background: radial-gradient(60% 55% at 50% 45%, rgba(255, 255, 255, 0.45), transparent 68%), #dceee0;
}
.mnp-scene-frame {
  position: absolute; inset: 16px;
  border: 2px solid rgba(18, 33, 23, 0.14);
  outline: 1px solid rgba(21, 128, 61, 0.16); outline-offset: -8px;
}
.mnp-watermark {
  position: absolute; left: 50%; top: 52%; transform: translate(-50%, -50%) rotate(-24deg);
  font-family: var(--display); font-size: clamp(54px, 10vw, 128px); font-weight: 800;
  letter-spacing: 0.14em; color: rgba(214, 40, 40, 0.06);
  border: 6px solid rgba(214, 40, 40, 0.06); padding: 8px 34px;
}
/* Мастхед Монополии: знаменитая ярко-красная лента в чёрной рамке */
.mh-mnp {
  display: inline-flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap;
  padding: 8px 28px; border-radius: 6px;
  background: #d62828; border: 3px solid #111111; color: #ffffff;
  box-shadow: inset 0 0 0 2px #ffffff, 5px 5px 0 #111111;
}
.mh-mnp-kicker {
  padding: 2px 8px; border-radius: 3px; background: rgba(17, 17, 17, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.45);
  font-family: var(--mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; color: #ffffff;
}
.mh-mnp-title {
  font-family: var(--display); font-size: clamp(18px, 2.5vw, 26px); font-weight: 800;
  letter-spacing: 0.1em; color: #ffffff; text-shadow: 2px 2px 0 #111111;
}
body[data-game="monopoly"] .pr-title-pill {
  background: #d62828; border: 2px solid #111827; color: #ffffff;
  font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase;
  border-radius: 6px; box-shadow: 2px 2px 0 #111827;
}
body[data-game="monopoly"] .pr-code-pill,
body[data-game="monopoly"] .pr-chip {
  background: #ffffff; border: 2px solid #111827; color: #111827;
  border-radius: 6px; box-shadow: 2px 2px 0 rgba(17, 24, 39, 0.25);
}
body[data-game="monopoly"] .pr-drawer { border-left: 2.5px solid #111827; background: #f5fbf6; }
body[data-game="monopoly"] .p-card {
  background: #f5fbf6;
  border: 2.5px solid #111827;
  outline: 1.5px solid #15803d;
  outline-offset: -6px;
  border-radius: 8px;
  box-shadow: 0 10px 24px rgba(12, 35, 20, 0.15);
}
body[data-game="monopoly"] .p-rules-drawer {
  border: 2px solid #122117;
  background: #f8fcf9;
  border-radius: 8px;
}
body[data-game="monopoly"] .p-invite-strip {
  background: #f5fbf6; border: 2px solid #111827; border-radius: 8px; box-shadow: 3px 3px 0 #15803d;
}
body[data-game="monopoly"] .p-h1 { text-transform: uppercase; letter-spacing: 0.04em; color: #111827; }
body[data-game="monopoly"] .p-btn { border: 2px solid #111827; border-radius: 6px; box-shadow: 2px 2px 0 #111827; }
body[data-game="monopoly"] .p-btn-primary { background: #15803d; color: #ffffff; }
body[data-game="monopoly"] .p-btn-ghost,
body[data-game="monopoly"] .p-btn-sec { background: #ffffff; color: #111827; }
body[data-game="monopoly"] .p-input { background: #ffffff; border: 2px solid #111827; border-radius: 6px; }
body[data-game="monopoly"] .pr-chat-log { background: #e8f5eb; border: 2px solid #15803d; border-radius: 6px; }
`,
  },

  /* ── 17. AVALON: Средневековый Круглый Стол (замковый камень + факелы + геральдический штандарт) ── */
  avalon: {
    label: 'Средневековый Круглый Стол',
    themeColor: '#16110c',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-av">' +
        '<span class="mh-av-title">AVALON · КРУГЛЫЙ СТОЛ</span>' +
      '</div>',
    sceneHtml:
      '<div class="av-torch av-t-l"></div>' +
      '<div class="av-torch av-t-r"></div>' +
      '<svg class="av-crest" viewBox="0 0 220 220" fill="none">' +
        '<circle cx="110" cy="110" r="96" stroke="#d9a441" stroke-width="1.5" stroke-dasharray="8 6"/>' +
        '<path d="M110 26 L166 52 V112 C166 154 140 182 110 196 C80 182 54 154 54 112 V52 Z" stroke="#d9a441" stroke-width="2" fill="rgba(217,164,65,0.05)"/>' +
        '<line x1="110" y1="36" x2="110" y2="184" stroke="#d9a441" stroke-width="1.4"/>' +
        '<line x1="64" y1="98" x2="156" y2="98" stroke="#d9a441" stroke-width="1.4"/>' +
      '</svg>',
    css: `
body[data-game="avalon"] {
  --bg: #16110c;
  --ac: #d9a441 !important;
  --ac2: #9f1239 !important;
  --ink: #f5ebd6;
  --muted: #bfa98a;
  --line: rgba(246, 211, 121, 0.38);
  --panel: rgba(28, 22, 16, 0.94);
  --hud-bg: rgba(28, 20, 14, 0.9);
  --hud-border: rgba(217, 164, 65, 0.5);
  --hud-ink: #f6dca0;
  --drawer-bg: #1a140e;
  --display: 'Unbounded', Georgia, serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="avalon"] .pr-bg {
  background:
    repeating-linear-gradient(0deg, rgba(255, 225, 175, 0.025) 0 1px, transparent 1px 42px),
    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.22) 0 2px, transparent 2px 84px),
    radial-gradient(65% 55% at 50% 40%, #241b13 0%, #110d09 100%);
}
.av-torch {
  position: absolute; top: 10%; width: 32vw; height: 76vh; border-radius: 50%; filter: blur(42px);
  background: radial-gradient(circle, rgba(245, 158, 11, 0.28), rgba(180, 83, 9, 0.1) 52%, transparent 72%);
  animation: avFlicker 3.2s ease-in-out infinite alternate;
}
.av-t-l { left: -14vw; }
.av-t-r { right: -14vw; animation-delay: 1.4s; }
.av-crest { position: absolute; left: 50%; top: 54%; transform: translate(-50%, -50%); width: min(360px, 70vw); height: min(360px, 70vw); opacity: 0.09; }
@keyframes avFlicker { 0% { opacity: 0.55; transform: scale(0.96); } 50% { opacity: 0.9; transform: scale(1.04); } 100% { opacity: 0.72; transform: scale(0.99); } }
/* Мастхед Авалона: позолоченный средневековый штандарт */
.mh-av {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 10px 34px; border-radius: 4px;
  background: linear-gradient(180deg, #3c121d 0%, #220911 100%);
  border: 2px solid #d9a441;
  outline: 1px solid rgba(246, 211, 121, 0.32); outline-offset: -5px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.62);
}
.mh-av-title {
  font-family: var(--display); font-size: clamp(14px, 2vw, 20px); font-weight: 800;
  letter-spacing: 0.1em; color: #f7df9d; text-shadow: 0 2px 12px rgba(217, 164, 65, 0.4);
}
body[data-game="avalon"] .pr-title-pill {
  background: rgba(34, 24, 15, 0.92); border: 1.5px solid #d9a441; color: #f6dca0;
  letter-spacing: 0.06em; font-size: 13px; border-radius: 6px;
}
body[data-game="avalon"] .pr-drawer { border-left: 1.5px solid #d9a441; background: #1a140e; }
body[data-game="avalon"] .p-card {
  background: linear-gradient(180deg, rgba(34, 26, 18, 0.94), rgba(21, 16, 11, 0.96));
  border: 1.5px solid rgba(246, 211, 121, 0.52);
  outline: 1px solid rgba(246, 211, 121, 0.22);
  outline-offset: -6px;
  border-radius: 10px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62);
}
body[data-game="avalon"] .p-h1 { color: #f6dca0; letter-spacing: 0.04em; }
body[data-game="avalon"] .p-h2 { color: #e8c373; font-size: 17px; }
body[data-game="avalon"] .p-label { color: #cfa968; }
body[data-game="avalon"] .p-btn-primary { background: linear-gradient(135deg, #e5b856, #a8751d); color: #191107; }
body[data-game="avalon"] .pr-chat-log { background: rgba(15, 11, 7, 0.85); border-color: rgba(217, 164, 65, 0.28); }
body[data-game="avalon"] .pr-modal { background: #1e1710; border-color: #d9a441; }
`,
  },

  /* ── 18. WHOAMI: Пробковая Доска со Стикерами (СВЕТЛАЯ ТЕМА: жёлтый Post-it на красной кнопке) ── */
  whoami: {
    label: 'Пробковая Доска со Стикерами',
    themeColor: '#6b4423',
    colorScheme: 'light',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-who">' +
        '<span class="mh-who-pin" aria-hidden="true"></span>' +
        '<span class="mh-who-title">КТО Я?</span>' +
        '<span class="mh-who-sub">СТИКЕР НА ЛБУ</span>' +
      '</div>',
    sceneHtml:
      '<div class="who-cork-grain"></div>' +
      '<div class="who-board-edge"></div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="whoami"] {
  --bg: #e8d2ae;
  --ac: #dc2626 !important;
  --ac2: #ca8a04 !important;
  --ink: #261a0d;
  --muted: #5c452b;
  --line: rgba(107, 68, 35, 0.34);
  --panel: #fef9c3;
  --drawer-bg: #fff9d6;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="whoami"] .pr-bg {
  background:
    radial-gradient(circle at 20% 30%, rgba(160, 108, 52, 0.16) 1px, transparent 2px),
    radial-gradient(circle at 75% 65%, rgba(92, 54, 18, 0.15) 1.5px, transparent 2.5px),
    radial-gradient(circle at 45% 80%, rgba(255, 240, 200, 0.26) 1px, transparent 2px),
    linear-gradient(160deg, #edd8b7 0%, #dfc295 55%, #d6b582 100%);
  background-size: 16px 16px, 22px 22px, 13px 13px, 100% 100%;
}
.who-cork-grain { position: absolute; inset: 0; background-image: radial-gradient(rgba(82, 48, 16, 0.12) 1px, transparent 0); background-size: 9px 9px; opacity: 0.55; }
.who-board-edge { position: absolute; inset: 0; box-shadow: inset 0 0 0 10px rgba(107, 68, 35, 0.35), inset 0 0 50px rgba(74, 42, 14, 0.28); }
/* Мастхед Кто я?: жёлтый Post-it стикер на красной кнопке-гвоздике */
.mh-who {
  position: relative; display: inline-flex; align-items: center; gap: 12px;
  padding: 14px 28px 10px; border-radius: 3px;
  background: linear-gradient(180deg, #fef08a 0%, #fde047 100%);
  border: 1.5px solid #ca8a04;
  box-shadow: 5px 9px 18px rgba(60, 35, 10, 0.28);
  transform: rotate(-1.6deg);
}
.mh-who-pin {
  position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
  width: 15px; height: 15px; border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fca5a5, #dc2626 55%, #7f1d1d 100%);
  box-shadow: 0 3px 5px rgba(0, 0, 0, 0.4);
}
.mh-who-title { font-family: var(--display); font-size: clamp(17px, 2.4vw, 24px); font-weight: 800; color: #261a0d; line-height: 1.05; }
.mh-who-sub { font-family: var(--mono); font-size: 10px; font-weight: 800; color: #92400e; letter-spacing: 0.1em; }
body[data-game="whoami"] .pr-title-pill {
  background: #fef08a; border: 1.5px solid #92400e; color: #261a0d;
  border-radius: 4px; box-shadow: 2px 3px 0 rgba(60, 35, 10, 0.26); transform: rotate(-1deg);
}
body[data-game="whoami"] .pr-code-pill,
body[data-game="whoami"] .pr-chip {
  background: #fffbe6; border: 1.5px solid #92400e; color: #261a0d; border-radius: 6px;
}
body[data-game="whoami"] .pr-drawer { border-left: 2px solid #ca8a04; background: #fff9d6; }
body[data-game="whoami"] .p-card {
  position: relative;
  background: #fef9c3;
  border: 1.5px solid #ca8a04;
  border-radius: 4px;
  box-shadow: 4px 8px 20px rgba(60, 35, 10, 0.22);
  padding-top: calc(clamp(14px, 2vw, 20px) + 6px);
}
body[data-game="whoami"] .p-card::before {
  content: ''; position: absolute; top: 8px; left: 50%; transform: translateX(-50%);
  width: 13px; height: 13px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle at 35% 35%, #fca5a5, #dc2626 55%, #7f1d1d 100%);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.36);
}
body[data-game="whoami"] .p-invite-strip {
  background: #fef9c3; border: 1.5px solid #ca8a04; border-radius: 4px; box-shadow: 3px 5px 14px rgba(60, 35, 10, 0.16);
}
body[data-game="whoami"] .p-btn-primary { background: #dc2626; color: #ffffff; border-radius: 8px; box-shadow: 0 3px 0 #7f1d1d; }
body[data-game="whoami"] .p-input { background: #fffef7; border-color: #b58d47; }
body[data-game="whoami"] .pr-chat-log { background: #fffdf2; border-color: #cca963; }
body[data-game="whoami"] .who-card { background: #fffdf0; border: 1.5px solid #d4b46a; color: #261a0d; box-shadow: 2px 5px 12px rgba(74, 44, 16, 0.16); }
body[data-game="whoami"] .who-card.turn { border-color: #dc2626; box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.2); }
body[data-game="whoami"] .who-card.guessed { background: #dcfce7; border-color: #16a34a; }
body[data-game="whoami"] .who-card.me { border-color: #9333ea; }
body[data-game="whoami"] .who-note-chip { background: #fef08a; border-color: #ca8a04; color: #422006; }
body[data-game="whoami"] .who-note-del { color: #b91c1c; }
body[data-game="whoami"] .who-log-item { background: #fffaf0; border-left-color: #b45309; color: #261a0d; }
body[data-game="whoami"] .who-log-item.ok { background: #dcfce7; border-left-color: #16a34a; color: #14532d; }
body[data-game="whoami"] .who-podium-row { background: #fffdf0; border-color: #d4b46a; color: #261a0d; }
`,
  },

  /* ── 19. ALIAS: Яркая Вечеринка (СВЕТЛАЯ ТЕМА: сочный коралл-апельсин + 60 СЕК бейдж) ── */
  alias: {
    label: 'Яркая Вечеринка',
    themeColor: '#fff5eb',
    colorScheme: 'light',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-als">' +
        '<span class="mh-als-title">АЛИАС</span>' +
        '<span class="mh-als-sec">60 СЕК</span>' +
      '</div>',
    sceneHtml:
      '<svg class="als-confetti" viewBox="0 0 600 320" fill="none">' +
        '<circle cx="70" cy="60" r="14" fill="#f97316" opacity="0.22"/>' +
        '<rect x="500" y="34" width="24" height="24" rx="5" fill="#0d9488" opacity="0.2" transform="rotate(24 512 46)"/>' +
        '<polygon points="120,270 144,230 168,270" fill="#eab308" opacity="0.24"/>' +
        '<circle cx="520" cy="260" r="18" fill="#fb7185" opacity="0.2"/>' +
        '<rect x="290" y="20" width="18" height="18" rx="4" fill="#f97316" opacity="0.18" transform="rotate(-18 299 29)"/>' +
      '</svg>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="alias"] {
  --bg: #fff5eb;
  --ac: #f97316 !important;
  --ac2: #0d9488 !important;
  --ink: #1c1917;
  --muted: #57534e;
  --line: rgba(249, 115, 22, 0.34);
  --panel: #ffffff;
  --drawer-bg: #fffaf5;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="alias"] .pr-bg {
  background:
    radial-gradient(60% 55% at 12% 10%, rgba(249, 115, 22, 0.16), transparent 60%),
    radial-gradient(55% 55% at 90% 85%, rgba(13, 148, 136, 0.14), transparent 60%),
    #fff5eb;
}
.als-confetti { position: absolute; inset: 0; width: 100%; height: 100%; animation: alsFloat 9s ease-in-out infinite alternate; }
@keyframes alsFloat { from { transform: translateY(0); } to { transform: translateY(-14px); } }
/* Мастхед Алиаса: сочный оранжево-коралловый настольный бейдж */
.mh-als {
  display: inline-flex; align-items: center; gap: 12px;
  padding: 9px 24px; border-radius: 999px;
  background: linear-gradient(135deg, #fb923c, #f97316, #ea580c);
  border: 2.5px solid #9a3412;
  box-shadow: 0 6px 0 #9a3412, 0 12px 24px rgba(249, 115, 22, 0.28);
}
.mh-als-title { font-family: var(--display); font-size: clamp(16px, 2.3vw, 22px); font-weight: 800; color: #ffffff; letter-spacing: 0.04em; }
.mh-als-sec {
  padding: 4px 10px; border-radius: 999px; background: #0d9488; color: #ffffff;
  border: 2px solid #ffffff; font-family: var(--mono); font-size: 11px; font-weight: 800;
}
body[data-game="alias"] .pr-title-pill {
  background: #f97316; border: 2px solid #c2410c; color: #ffffff; border-radius: 999px; box-shadow: 0 3px 0 #c2410c;
}
body[data-game="alias"] .pr-code-pill,
body[data-game="alias"] .pr-chip {
  background: #ffffff; border: 2px solid #0d9488; color: #115e59; border-radius: 999px;
}
body[data-game="alias"] .pr-drawer { border-left: 2.5px solid #f97316; background: #fffaf5; }
body[data-game="alias"] .p-card:not(.als-podium) {
  background: #ffffff; border: 2.5px solid #fdba74; border-radius: 20px;
  box-shadow: 0 7px 0 rgba(249, 115, 22, 0.18), 0 12px 24px rgba(28, 25, 23, 0.06);
}
body[data-game="alias"] .als-podium.red { background: linear-gradient(135deg, #e11d48, #9f1239); border: 2.5px solid #fda4af; border-radius: 20px; }
body[data-game="alias"] .als-podium.blue { background: linear-gradient(135deg, #0d9488, #115e59); border: 2.5px solid #5eead4; border-radius: 20px; }
body[data-game="alias"] .p-timer {
  font-size: 16px; padding: 7px 16px; border-width: 2.5px;
  background: #fff7ed; border-color: #f97316; color: #9a3412; box-shadow: 0 4px 0 rgba(249, 115, 22, 0.22);
}
body[data-game="alias"] .p-btn-primary { background: linear-gradient(135deg, #f97316, #ea580c); color: #ffffff; box-shadow: 0 4px 0 #9a3412; }
body[data-game="alias"] .p-seg button.active { background: #0d9488; color: #ffffff; }
body[data-game="alias"] .pr-chat-log { background: #fffaf5; border: 2px solid #fed7aa; }
body[data-game="alias"] .als-team-box.red { background: #fff1f2; border-color: #f43f5e; color: #1c1917; }
body[data-game="alias"] .als-team-box.blue { background: #f0fdfa; border-color: #0d9488; color: #1c1917; }
body[data-game="alias"] .als-sc-side.red { background: #ffe4e6; border-color: #f43f5e; color: #881337; }
body[data-game="alias"] .als-sc-side.blue { background: #ccfbf1; border-color: #0d9488; color: #134e4a; }
body[data-game="alias"] .als-bar { background: rgba(28, 25, 23, 0.12); }
body[data-game="alias"] .als-word-stage {
  background: linear-gradient(180deg, #ffffff, #fff7ed); border: 3px solid #f97316;
  box-shadow: 0 10px 0 rgba(249, 115, 22, 0.2), 0 16px 32px rgba(28, 25, 23, 0.1);
}
body[data-game="alias"] .als-word-big { color: #1c1917; text-shadow: none; }
body[data-game="alias"] .als-counter-box { background: #fff7ed; border: 2px solid #fdba74; color: #1c1917; }
body[data-game="alias"] .als-sum-item.hit { background: #dcfce7; border-color: #16a34a; color: #14532d; }
body[data-game="alias"] .als-sum-item.skip { background: #fee2e2; border-color: #ef4444; color: #991b1b; }
body[data-game="alias"] .als-podium { color: #ffffff; }
body[data-game="alias"] .als-podium .p-sub { color: #f8fafc; }
`,
  },

  /* ── 20. WORDLE: Газетный Минимализм NYT (СВЕТЛАЯ ТЕМА: газетная полоса + двойные линейки + 2px радиус) ── */
  wordle: {
    label: 'Газетный Минимализм NYT',
    themeColor: '#f7f6f1',
    colorScheme: 'light',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-wrd">' +
        '<div class="mh-wrd-title">THE DAILY WORDLE</div>' +
        '<div class="mh-wrd-meta"><span>ЕЖЕДНЕВНЫЙ ВЫПУСК</span><span>·</span><span>5 БУКВ · 6 ПОПЫТОК</span></div>' +
      '</div>',
    sceneHtml: '<div class="wrd-columns"></div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="wordle"] {
  --bg: #f7f6f1;
  --ac: #538d4e !important;
  --ac2: #111111 !important;
  --ink: #111111;
  --muted: #525252;
  --line: #18181b;
  --panel: #ffffff;
  --drawer-bg: #faf9f5;
  --stage-max: 960px;
  --display: 'Unbounded', Georgia, serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="wordle"] .pr-bg { background: #f7f6f1; }
.wrd-columns {
  position: absolute; inset: 0; max-width: 1460px; margin: 0 auto;
  background: repeating-linear-gradient(90deg, transparent 0 24.9%, rgba(17, 17, 17, 0.035) 24.9% 25%);
}
/* Мастхед Wordle: газетная шапка NYT с двойными линейками */
.mh-wrd {
  width: 100%; text-align: center; padding: 8px 0 7px;
  border-top: 3px double #111111;
  border-bottom: 1.5px solid #111111;
}
.mh-wrd-title {
  font-family: var(--display);
  font-size: clamp(20px, 3vw, 30px); font-weight: 800; letter-spacing: 0.04em; color: #111111; line-height: 1.05;
}
.mh-wrd-meta {
  display: inline-flex; align-items: center; gap: 10px; margin-top: 4px;
  font-family: var(--mono); font-size: 10px; font-weight: 700; letter-spacing: 0.14em; color: #525252;
}
body[data-game="wordle"] .pr-title-pill {
  background: #ffffff; border: 1.5px solid #18181b; color: #111111;
  font-family: var(--display); font-size: 13px; font-weight: 800;
  border-radius: 2px; box-shadow: none;
}
body[data-game="wordle"] .pr-code-pill,
body[data-game="wordle"] .pr-chip,
body[data-game="wordle"] .pr-floating-crew,
body[data-game="wordle"] .pr-quick-react-btn {
  background: #ffffff; border: 1.5px solid #18181b; color: #111111; border-radius: 2px; box-shadow: none;
}
body[data-game="wordle"] .pr-drawer { border-left: 1.5px solid #18181b; background: #faf9f5; box-shadow: none; }
body[data-game="wordle"] .p-card {
  background: #ffffff;
  border: 1.5px solid #18181b;
  border-radius: 2px;
  box-shadow: none;
}
body[data-game="wordle"] .p-invite-strip {
  background: #ffffff; border: 1.5px solid #18181b; border-radius: 2px; box-shadow: none;
}
body[data-game="wordle"] .p-h1 { font-size: clamp(22px, 3vw, 30px); letter-spacing: -0.01em; color: #111111; }
body[data-game="wordle"] .p-btn { border-radius: 2px; box-shadow: none; }
body[data-game="wordle"] .p-btn-primary { background: #111111; color: #ffffff; box-shadow: none; }
body[data-game="wordle"] .p-btn-ghost,
body[data-game="wordle"] .p-btn-sec { background: #f7f6f1; border: 1.5px solid #18181b; color: #111111; }
body[data-game="wordle"] .p-input { background: #ffffff; border: 1.5px solid #18181b; border-radius: 2px; }
body[data-game="wordle"] .p-seg button { border-radius: 2px; border: 1.5px solid #18181b; background: #f7f6f1; }
body[data-game="wordle"] .p-seg button.active { background: #111111; color: #ffffff; border-color: #111111; }
body[data-game="wordle"] .pr-chat-log { background: #faf9f5; border: 1.5px solid #18181b; border-radius: 2px; }
body[data-game="wordle"] .pr-roster-item { border-radius: 2px; background: #ffffff; border-color: #d4d3cc; }
body[data-game="wordle"] .wrd-tile { border-radius: 2px; border: 2px solid #d3d6da; background: #ffffff; color: #111111; font-family: var(--body); }
body[data-game="wordle"] .wrd-tile.filled { border-color: #878a8c; color: #111111; }
body[data-game="wordle"] .wrd-tile.st-correct { background: #6aaa64; border-color: #6aaa64; color: #ffffff; box-shadow: none; }
body[data-game="wordle"] .wrd-tile.st-present { background: #c9b458; border-color: #c9b458; color: #ffffff; box-shadow: none; }
body[data-game="wordle"] .wrd-tile.st-absent { background: #787c7e; border-color: #787c7e; color: #ffffff; }
body[data-game="wordle"] .wrd-key { border-radius: 3px; border: none; background: #d3d6da; color: #111111; }
body[data-game="wordle"] .wrd-key.st-correct { background: #6aaa64; color: #ffffff; }
body[data-game="wordle"] .wrd-key.st-present { background: #c9b458; color: #ffffff; }
body[data-game="wordle"] .wrd-key.st-absent { background: #787c7e; color: #ffffff; opacity: 1; }
body[data-game="wordle"] .wrd-opp-card { background: #faf9f5; border: 1px solid #18181b; border-radius: 2px; }
body[data-game="wordle"] .wrd-opp-card.solved { background: #eef6ee; border-color: #6aaa64; }
body[data-game="wordle"] .wrd-mini-cell { background: #e2e2dc; }
body[data-game="wordle"] .wrd-mini-cell.st-correct { background: #6aaa64; }
body[data-game="wordle"] .wrd-mini-cell.st-present { background: #c9b458; }
body[data-game="wordle"] .wrd-mini-cell.st-absent { background: #787c7e; }
body[data-game="wordle"] .wrd-res-row { background: #faf9f5; border-color: #d4d3cc; }
body[data-game="wordle"] .wrd-secret-tile { background: #6aaa64; border-color: #538d4e; color: #ffffff; border-radius: 2px; box-shadow: none; }
`,
  },

  /* ── 21. BATTLESHIP: Сонар Подводной Лодки (вращающийся радар + тактический зелёный HUD) ── */
  battleship: {
    label: 'Сонар Подводной Лодки',
    themeColor: '#021210',
    colorScheme: 'dark',
    layout: 'tabletop',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-shp">' +
        '<span class="mh-shp-dot" aria-hidden="true"></span>' +
        '<span class="mh-shp-title">МОРСКОЙ БОЙ // SONAR GRID 10×10</span>' +
        '<span class="mh-shp-depth">DEPTH -180M</span>' +
      '</div>',
    sceneHtml:
      '<div class="shp-radar">' +
        '<div class="shp-radar-sweep"></div>' +
        '<div class="shp-radar-ring r1"></div>' +
        '<div class="shp-radar-ring r2"></div>' +
        '<div class="shp-radar-ring r3"></div>' +
        '<div class="shp-radar-cross-h"></div>' +
        '<div class="shp-radar-cross-v"></div>' +
      '</div>',
    css: `
body[data-game="battleship"] {
  --bg: #021210;
  --ac: #34d399 !important;
  --ac2: #10b981 !important;
  --ink: #d1fae5;
  --muted: #6ee7b7;
  --line: rgba(52, 211, 153, 0.36);
  --panel: rgba(2, 22, 19, 0.9);
  --hud-bg: rgba(2, 22, 18, 0.9);
  --hud-border: rgba(52, 211, 153, 0.5);
  --hud-ink: #a7f3d0;
  --drawer-bg: #021814;
  --display: 'JetBrains Mono', 'Unbounded', monospace;
  --body: 'JetBrains Mono', 'Manrope', monospace;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="battleship"] .pr-bg {
  background: radial-gradient(60% 60% at 50% 50%, rgba(16, 185, 129, 0.14), transparent 70%), #021210;
}
.shp-radar {
  position: absolute; left: 50%; top: 52%; transform: translate(-50%, -50%);
  width: min(820px, 110vmin); height: min(820px, 110vmin); border-radius: 50%; opacity: 0.45;
}
.shp-radar-sweep {
  position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(from 0deg, rgba(52, 211, 153, 0.42) 0deg, rgba(52, 211, 153, 0.08) 44deg, transparent 78deg);
  animation: shpRadarSpin 6s linear infinite;
}
.shp-radar-ring { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); border-radius: 50%; border: 1px solid rgba(52, 211, 153, 0.24); }
.shp-radar-ring.r1 { width: 34%; height: 34%; }
.shp-radar-ring.r2 { width: 66%; height: 66%; }
.shp-radar-ring.r3 { width: 98%; height: 98%; border-style: dashed; }
.shp-radar-cross-h { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(52, 211, 153, 0.2); }
.shp-radar-cross-v { position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: rgba(52, 211, 153, 0.2); }
@keyframes shpRadarSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
/* Мастхед Морского Боя: тактическая планка подлодки с пульсирующей точкой сонара */
.mh-shp {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 18px; border-radius: 4px;
  background: rgba(2, 24, 20, 0.9);
  border: 1.5px solid rgba(52, 211, 153, 0.56);
  box-shadow: 0 0 26px rgba(16, 185, 129, 0.18);
}
.mh-shp-dot {
  width: 10px; height: 10px; border-radius: 50%; background: #34d399;
  box-shadow: 0 0 12px #34d399;
  animation: shpDot 1.3s ease-in-out infinite alternate;
}
@keyframes shpDot { from { opacity: 0.4; transform: scale(0.85); } to { opacity: 1; transform: scale(1.2); } }
.mh-shp-title {
  flex: 1; font-family: var(--mono);
  font-size: clamp(13px, 2vw, 18px); font-weight: 700; letter-spacing: 0.08em; color: #a7f3d0;
  text-shadow: 0 0 10px rgba(52, 211, 153, 0.45);
}
.mh-shp-depth {
  padding: 3px 9px; border-radius: 3px; border: 1px solid rgba(52, 211, 153, 0.48);
  font-size: 10.5px; font-weight: 700; color: #34d399;
}
body[data-game="battleship"] .pr-title-pill {
  background: rgba(52, 211, 153, 0.16); border: 1px solid #34d399; color: #a7f3d0;
  border-radius: 4px; text-transform: uppercase; letter-spacing: 0.06em;
}
body[data-game="battleship"] .pr-code-pill,
body[data-game="battleship"] .pr-chip,
body[data-game="battleship"] .pr-floating-crew,
body[data-game="battleship"] .pr-quick-react-btn { border-radius: 4px; }
body[data-game="battleship"] .pr-drawer { border-left: 1.5px solid #34d399; background: #021814; }
body[data-game="battleship"] .p-card {
  background: rgba(2, 22, 19, 0.88);
  border: 1.5px solid rgba(52, 211, 153, 0.5);
  border-radius: 4px;
  box-shadow: 0 0 24px rgba(16, 185, 129, 0.14), inset 0 0 18px rgba(52, 211, 153, 0.05);
}
body[data-game="battleship"] .p-invite-strip { border-radius: 4px; border-color: rgba(52, 211, 153, 0.5); }
body[data-game="battleship"] .p-btn { border-radius: 4px; text-transform: uppercase; }
body[data-game="battleship"] .p-btn-primary { background: #34d399; color: #021210; }
body[data-game="battleship"] .p-input { background: #021512; border-color: rgba(52, 211, 153, 0.48); border-radius: 4px; }
body[data-game="battleship"] .pr-chat-log { background: #021410; border-color: rgba(52, 211, 153, 0.34); border-radius: 4px; }
body[data-game="battleship"] .shp-hdr { color: #34d399; }
body[data-game="battleship"] .shp-cell { border-color: rgba(52, 211, 153, 0.28); background: linear-gradient(180deg, #042721, #021814); }
body[data-game="battleship"] .shp-cell.ship { background: linear-gradient(135deg, #34d399, #059669); border-color: #a7f3d0; }
body[data-game="battleship"] .pr-modal { background: #031c17; border-color: #34d399; border-radius: 6px; }
`,
  },

  /* ── 22. DUB: Киностудия Озвучки ON AIR (35mm перфорация + светящийся лайтбокс ON AIR + консоль) ── */
  dub: {
    label: 'Киностудия Озвучки ON AIR',
    themeColor: '#120c10',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-dub">' +
        '<span class="mh-dub-onair"><i class="mh-dub-dot" aria-hidden="true"></i>ON AIR</span>' +
        '<span class="mh-dub-title">СТУДИЯ ДУБЛЯЖА</span>' +
        '<span class="mh-dub-film">35MM · STUDIO A</span>' +
      '</div>',
    sceneHtml:
      '<div class="dub-film-top"></div>' +
      '<div class="dub-film-bot"></div>' +
      '<div class="dub-rim"></div>' +
      '<svg class="dub-wave" viewBox="0 0 600 80" fill="none">' +
        '<path d="M0 40 Q30 10 60 40 T120 40 T180 40 T240 40 T300 40 T360 40 T420 40 T480 40 T540 40 T600 40" stroke="rgba(245,158,11,0.16)" stroke-width="2"/>' +
      '</svg>',
    css: `
body[data-game="dub"] {
  --bg: #120c10;
  --ac: #ef4444 !important;
  --ac2: #f59e0b !important;
  --ink: #faf5f0;
  --muted: #c7b5bd;
  --line: rgba(239, 68, 68, 0.36);
  --panel: rgba(18, 12, 18, 0.92);
  --hud-bg: rgba(22, 14, 20, 0.9);
  --hud-border: rgba(239, 68, 68, 0.45);
  --hud-ink: #faf5f0;
  --drawer-bg: #160e14;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="dub"] .pr-bg {
  background:
    radial-gradient(55% 45% at 88% 8%, rgba(245, 158, 11, 0.2), transparent 62%),
    radial-gradient(50% 45% at 12% 85%, rgba(239, 68, 68, 0.16), transparent 65%),
    #120c10;
}
.dub-film-top, .dub-film-bot {
  position: absolute; left: 0; right: 0; height: 12px; opacity: 0.45;
  background: repeating-linear-gradient(90deg, #090608 0 12px, #2e2329 12px 24px, #090608 24px 36px);
  border-top: 1px solid rgba(255, 255, 255, 0.08); border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.dub-film-top { top: 0; }
.dub-film-bot { bottom: 0; }
.dub-rim { position: absolute; top: 0; right: 0; width: 45vw; height: 45vh; background: radial-gradient(circle at 100% 0%, rgba(251, 191, 36, 0.2), transparent 68%); }
.dub-wave { position: absolute; left: 0; right: 0; bottom: 26px; width: 100%; height: 64px; opacity: 0.7; }
/* Мастхед Дубляжа: светящийся красный лайтбокс ON AIR + 35mm кадр */
.mh-dub {
  display: inline-flex; align-items: center; gap: 14px; flex-wrap: wrap; justify-content: center;
  padding: 9px 22px; border-radius: 10px;
  background: rgba(18, 11, 16, 0.94);
  border: 1.5px solid rgba(239, 68, 68, 0.5);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.62);
}
.mh-dub-onair {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 11px; border-radius: 5px; background: #dc2626; color: #ffffff;
  font-family: var(--mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.14em;
  box-shadow: 0 0 14px rgba(239, 68, 68, 0.65);
  animation: dubOnAir 1.3s ease-in-out infinite alternate;
}
.mh-dub-dot { width: 6px; height: 6px; border-radius: 50%; background: #ffffff; display: block; }
@keyframes dubOnAir { from { opacity: 0.72; box-shadow: 0 0 8px rgba(239, 68, 68, 0.45); } to { opacity: 1; box-shadow: 0 0 18px rgba(239, 68, 68, 0.8); } }
.mh-dub-title {
  font-family: var(--display); font-size: clamp(15px, 2.1vw, 21px); font-weight: 800;
  letter-spacing: 0.06em; color: #fef3c7;
}
.mh-dub-film {
  padding: 3px 8px; border-radius: 4px; border: 1px dashed rgba(245, 158, 11, 0.55);
  font-family: var(--mono); font-size: 10px; font-weight: 700; color: #fbbf24;
}
body[data-game="dub"] .pr-title-pill {
  background: rgba(24, 15, 21, 0.92); border: 1.5px solid rgba(245, 158, 11, 0.52);
  color: #fef3c7; font-size: 13.5px; letter-spacing: 0.06em; text-transform: uppercase;
}
body[data-game="dub"] .pr-drawer { border-left: 1.5px solid rgba(239, 68, 68, 0.5); background: #150d13; }
body[data-game="dub"] .p-card {
  background: rgba(18, 12, 18, 0.9);
  border: 1.5px solid rgba(239, 68, 68, 0.42);
  border-radius: 12px;
  box-shadow: inset 0 1px 0 rgba(251, 191, 36, 0.28), 0 18px 44px rgba(0, 0, 0, 0.6);
}
body[data-game="dub"] .p-h1 { text-transform: uppercase; letter-spacing: 0.03em; color: #fef3c7; }
body[data-game="dub"] .p-btn-primary { background: linear-gradient(135deg, #ef4444, #b91c1c); color: #ffffff; box-shadow: 0 0 18px rgba(239, 68, 68, 0.4); }
body[data-game="dub"] .pr-chat-log { background: rgba(12, 7, 10, 0.84); border-color: rgba(245, 158, 11, 0.24); }
body[data-game="dub"] .pr-modal { background: #1c1318; border-color: #ef4444; }
`,
  },

  /* ── 23. MEME: Мем-Фабрика TikTok Studio (кислотный лайм #a3e635 + хот-пинк #f43f5e + стикер-тени) ── */
  meme: {
    label: 'Мем-Фабрика Studio',
    themeColor: '#101015',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-mem">' +
        '<span class="mh-mem-kicker">STUDIO</span>' +
        '<span class="mh-mem-title">МЕМ-БИТВА</span>' +
        '<span class="mh-mem-tag">#TRENDING</span>' +
      '</div>',
    sceneHtml:
      '<div class="mem-grid"></div>' +
      '<div class="mem-sticker mem-s1">POV</div>' +
      '<div class="mem-sticker mem-s2">LIVE</div>',
    css: `
body[data-game="meme"] {
  --bg: #101015;
  --ac: #a3e635 !important;
  --ac2: #f43f5e !important;
  --ink: #fafafa;
  --muted: #b4b4c6;
  --line: #09090b;
  --panel: #171720;
  --hud-bg: #161620;
  --hud-border: #a3e635;
  --hud-ink: #fafafa;
  --drawer-bg: #14141d;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="meme"] .pr-bg {
  background:
    radial-gradient(50% 45% at 14% 16%, rgba(163, 230, 53, 0.14), transparent 60%),
    radial-gradient(50% 45% at 88% 82%, rgba(244, 63, 94, 0.18), transparent 60%),
    #101015;
}
.mem-grid {
  position: absolute; inset: 0; opacity: 0.12;
  background-image:
    linear-gradient(to right, rgba(163, 230, 53, 0.35) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(244, 63, 94, 0.35) 1px, transparent 1px);
  background-size: 48px 48px;
}
.mem-sticker { position: absolute; padding: 6px 14px; font-family: var(--display); font-size: 14px; font-weight: 800; border-radius: 10px; opacity: 0.18; }
.mem-s1 { left: 24px; bottom: 68px; background: #a3e635; color: #101015; transform: rotate(-8deg); box-shadow: 4px 4px 0 #f43f5e; }
.mem-s2 { right: 24px; bottom: 28px; background: #f43f5e; color: #fff; transform: rotate(7deg); box-shadow: 4px 4px 0 #a3e635; }
/* Мастхед Мем-Битвы: кислотно-лаймовый штамп креатора с жёсткой розовой тенью 4px 4px 0 */
.mh-mem {
  display: inline-flex; align-items: center; gap: 12px; flex-wrap: wrap; justify-content: center;
  padding: 9px 22px; border-radius: 12px;
  background: #a3e635; color: #09090b; border: 3px solid #09090b;
  box-shadow: 4px 4px 0 #f43f5e;
}
.mh-mem-kicker {
  padding: 2px 7px; border-radius: 5px; background: #09090b; color: #a3e635;
  font-family: var(--mono); font-size: 9.5px; font-weight: 800; letter-spacing: 0.12em;
}
.mh-mem-title { font-family: var(--display); font-size: clamp(16px, 2.3vw, 22px); font-weight: 800; color: #09090b; }
.mh-mem-tag {
  padding: 3px 9px; border-radius: 7px; background: #f43f5e; color: #ffffff;
  border: 2px solid #09090b; font-family: var(--mono); font-size: 10.5px; font-weight: 800;
}
body[data-game="meme"] .pr-title-pill {
  background: #a3e635; color: #09090b; border: 2px solid #09090b; box-shadow: 3px 3px 0 #f43f5e; border-radius: 10px;
}
body[data-game="meme"] .pr-drawer { border-left: 3px solid #f43f5e; background: #14141d; backdrop-filter: none; }
body[data-game="meme"] .p-card {
  background: #181822;
  border: 3px solid #09090b;
  border-radius: 16px;
  box-shadow: 7px 7px 0 #a3e635;
  backdrop-filter: none;
}
body[data-game="meme"] .p-invite-strip { background: #181822; border: 2.5px solid #a3e635; box-shadow: 4px 4px 0 #f43f5e; border-radius: 12px; }
body[data-game="meme"] .p-btn { border-radius: 10px; border: 2.5px solid #09090b; box-shadow: 4px 4px 0 #09090b; }
body[data-game="meme"] .p-btn-primary { background: #a3e635; color: #09090b; box-shadow: 4px 4px 0 #f43f5e; }
body[data-game="meme"] .p-input { background: #0e0e14; border: 2px solid #3f3f52; }
body[data-game="meme"] .pr-chat-log { background: #0d0d13; border: 2px solid #2e2e3f; }
body[data-game="meme"] .pr-modal { background: #181822; border: 2.5px solid #a3e635; box-shadow: 6px 6px 0 #f43f5e; }
`,
  },

  /* ── 24. IMPOSTER: Комната Допроса (холодная сталь + конус лампы + штамп CLASSIFIED) ── */
  imposter: {
    label: 'Комната Допроса',
    themeColor: '#0a0f16',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-imp">' +
        '<span class="mh-imp-stamp">CLASSIFIED</span>' +
        '<span class="mh-imp-title">СЛОВО-САМОЗВАНЕЦ</span>' +
        '<span class="mh-imp-case">CASE #404</span>' +
      '</div>',
    sceneHtml:
      '<div class="imp-lamp-cone"></div>' +
      '<svg class="imp-print" viewBox="0 0 180 180" fill="none">' +
        '<path d="M90 26 C55 26 36 52 36 90 C36 126 54 152 90 156" stroke="rgba(226,232,240,0.12)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M90 38 C122 38 142 60 142 94 C142 122 126 146 96 154" stroke="rgba(226,232,240,0.12)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M90 50 C64 50 50 68 50 92 C50 116 64 136 90 140" stroke="rgba(220,38,38,0.16)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M90 62 C110 62 124 76 124 96 C124 114 112 128 92 132" stroke="rgba(226,232,240,0.12)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M90 74 C76 74 68 84 68 96 C68 108 76 118 90 118" stroke="rgba(220,38,38,0.18)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M90 86 C98 86 104 92 104 100" stroke="rgba(226,232,240,0.14)" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>',
    css: `
body[data-game="imposter"] {
  --bg: #0a0f16;
  --ac: #dc2626 !important;
  --ac2: #64748b !important;
  --ink: #e2e8f0;
  --muted: #8b9bb0;
  --line: rgba(148, 163, 184, 0.28);
  --panel: rgba(16, 23, 34, 0.94);
  --hud-bg: rgba(12, 18, 28, 0.9);
  --hud-border: rgba(148, 163, 184, 0.36);
  --hud-ink: #e2e8f0;
  --drawer-bg: #0d131d;
  --display: 'Unbounded', 'JetBrains Mono', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="imposter"] .pr-bg {
  background: radial-gradient(50% 45% at 50% 0%, rgba(226, 232, 240, 0.14), transparent 62%), linear-gradient(180deg, #0d141e 0%, #070b10 100%);
}
.imp-lamp-cone {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%);
  width: min(860px, 110vw); height: 78vh;
  background: linear-gradient(to bottom, rgba(226, 232, 240, 0.18), rgba(148, 163, 184, 0.05) 55%, transparent);
  clip-path: polygon(38% 0%, 62% 0%, 100% 100%, 0% 100%);
  animation: impBuzz 6s ease-in-out infinite;
}
.imp-print { position: absolute; right: 24px; bottom: 20px; width: 170px; height: 170px; }
@keyframes impBuzz { 0%, 92%, 100% { opacity: 0.9; } 94% { opacity: 0.55; } 96% { opacity: 0.95; } 98% { opacity: 0.65; } }
/* Мастхед Самозванца: папка допроса со штампом CLASSIFIED */
.mh-imp {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 18px; border-radius: 4px;
  background: linear-gradient(180deg, rgba(20, 29, 43, 0.95), rgba(11, 16, 24, 0.96));
  border: 1px solid rgba(148, 163, 184, 0.34);
  border-top: 3px solid #dc2626;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55);
}
.mh-imp-stamp {
  padding: 3px 9px; border-radius: 2px; background: #dc2626; color: #ffffff;
  font-family: var(--mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.14em;
  transform: rotate(-3deg);
}
.mh-imp-title {
  flex: 1; text-align: center;
  font-family: var(--display); font-size: clamp(15px, 2.1vw, 21px); font-weight: 800;
  letter-spacing: 0.06em; color: #f1f5f9;
}
.mh-imp-case { font-family: var(--mono); font-size: 11px; font-weight: 700; color: #94a3b8; }
body[data-game="imposter"] .pr-title-pill {
  background: rgba(18, 25, 37, 0.94); border: 1px solid rgba(148, 163, 184, 0.42);
  border-radius: 4px; text-transform: uppercase; letter-spacing: 0.08em; font-size: 13px;
}
body[data-game="imposter"] .pr-code-pill,
body[data-game="imposter"] .pr-chip { border-radius: 4px; }
body[data-game="imposter"] .pr-drawer { border-left: 1.5px solid #dc2626; background: #0d131d; }
body[data-game="imposter"] .p-card {
  position: relative;
  background: linear-gradient(180deg, rgba(19, 27, 40, 0.94), rgba(11, 16, 24, 0.96));
  border: 1px solid rgba(148, 163, 184, 0.3);
  border-top: 3px solid #dc2626;
  border-radius: 4px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.58);
}
body[data-game="imposter"] .p-invite-strip { border-radius: 4px; border-color: rgba(220, 38, 38, 0.45); }
body[data-game="imposter"] .p-h1 { text-transform: uppercase; letter-spacing: 0.04em; }
body[data-game="imposter"] .p-btn { border-radius: 4px; }
body[data-game="imposter"] .p-btn-primary { background: #dc2626; color: #ffffff; }
body[data-game="imposter"] .p-input { background: #080c12; border-color: rgba(148, 163, 184, 0.34); border-radius: 4px; }
body[data-game="imposter"] .pr-chat-log { background: #070b10; border-color: rgba(148, 163, 184, 0.22); border-radius: 4px; }
body[data-game="imposter"] .pr-modal { background: #101722; border-color: #dc2626; border-radius: 6px; }
`,
  },

  /* ── 25. TIERLIST: Киберспортивная Студия Споров (6-цветные блоки S-A-B-C-D-F + металл) ── */
  tierlist: {
    label: 'Киберспортивная Студия Споров',
    themeColor: '#0d0f18',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-tl">' +
        '<div class="mh-tl-ranks"><i style="background:#ff4d6d">S</i><i style="background:#fb923c">A</i><i style="background:#facc15;color:#111">B</i><i style="background:#4ade80;color:#111">C</i><i style="background:#38bdf8;color:#111">D</i><i style="background:#a855f7">F</i></div>' +
        '<span class="mh-tl-title">ТИР-ЛИСТ СПОРОВ</span>' +
        '<span class="mh-tl-tag">RANK ARENA</span>' +
      '</div>',
    sceneHtml:
      '<div class="tl-spectrum-rail"></div>' +
      '<div class="tl-arena-glow"></div>' +
      '<div class="tl-hex-mesh"></div>',
    css: `
body[data-game="tierlist"] {
  --bg: #0d0f18;
  --ac: #facc15 !important;
  --ac2: #38bdf8 !important;
  --ink: #f8fafc;
  --muted: #94a3b8;
  --line: rgba(148, 163, 184, 0.32);
  --panel: rgba(20, 24, 38, 0.94);
  --hud-bg: rgba(18, 22, 36, 0.9);
  --hud-border: rgba(148, 163, 184, 0.38);
  --hud-ink: #f8fafc;
  --drawer-bg: #111522;
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="tierlist"] .pr-bg {
  background:
    radial-gradient(60% 45% at 20% 10%, rgba(255, 77, 109, 0.14), transparent 60%),
    radial-gradient(60% 45% at 85% 90%, rgba(56, 189, 248, 0.16), transparent 60%),
    linear-gradient(180deg, #101320 0%, #090b12 100%);
}
.tl-spectrum-rail {
  position: absolute; left: 0; top: 0; bottom: 0; width: 5px;
  background: linear-gradient(180deg, #ff4d6d 0%, #fb923c 20%, #facc15 40%, #4ade80 60%, #38bdf8 80%, #a855f7 100%);
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.45);
}
.tl-arena-glow {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 820px; height: 220px;
  background: radial-gradient(ellipse at 50% 0%, rgba(56, 189, 248, 0.16), transparent 72%);
}
.tl-hex-mesh {
  position: absolute; inset: 0; opacity: 0.08;
  background-image:
    linear-gradient(30deg, rgba(148, 163, 184, 0.5) 1px, transparent 1px),
    linear-gradient(150deg, rgba(148, 163, 184, 0.5) 1px, transparent 1px);
  background-size: 36px 22px;
}
/* Мастхед Тир-Листа: киберспортивная планка с 6-цветными блоками S A B C D F */
.mh-tl {
  display: inline-flex; align-items: center; gap: 14px; flex-wrap: wrap; justify-content: center;
  padding: 9px 22px; border-radius: 10px;
  background: linear-gradient(180deg, #1b2034, #101321);
  border: 1.5px solid rgba(148, 163, 184, 0.42);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 12px 30px rgba(0, 0, 0, 0.52);
}
.mh-tl-ranks { display: inline-flex; gap: 3px; }
.mh-tl-ranks i {
  width: 22px; height: 22px; border-radius: 4px; display: grid; place-items: center;
  font-style: normal; font-family: var(--mono); font-size: 11px; font-weight: 800; color: #ffffff;
}
.mh-tl-title {
  font-family: var(--display);
  font-size: clamp(14px, 2vw, 19px); font-weight: 800; letter-spacing: 0.05em; color: #ffffff;
}
.mh-tl-tag {
  padding: 2px 8px; border-radius: 4px; background: rgba(250, 204, 21, 0.14);
  border: 1px solid rgba(250, 204, 21, 0.42); color: #fde68a;
  font-family: var(--mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.12em;
}
body[data-game="tierlist"] .pr-title-pill {
  background: linear-gradient(90deg, rgba(255, 77, 109, 0.28), rgba(250, 204, 21, 0.22), rgba(56, 189, 248, 0.28));
  border: 1.5px solid rgba(250, 204, 21, 0.55); color: #ffffff; border-radius: 6px; letter-spacing: 0.04em;
}
body[data-game="tierlist"] .pr-drawer { border-left: 2px solid #facc15; background: #111522; }
body[data-game="tierlist"] .p-card {
  background: linear-gradient(180deg, rgba(25, 30, 48, 0.94), rgba(14, 17, 29, 0.96));
  border: 1.5px solid rgba(148, 163, 184, 0.36);
  border-radius: 10px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 14px 36px rgba(0, 0, 0, 0.52);
}
body[data-game="tierlist"] .p-btn-primary {
  background: linear-gradient(90deg, #ff4d6d, #fb923c, #facc15); color: #090b12;
  box-shadow: 0 0 18px rgba(251, 146, 60, 0.35);
}
body[data-game="tierlist"] .pr-chat-log { background: #0a0d16; border-color: rgba(148, 163, 184, 0.24); }
body[data-game="tierlist"] .pr-modal { background: #141827; border-color: #facc15; }
`,
  },

  /* ── 26. KARAOKE: Shibuya Velvet & Smoked Brass VIP KTV Lounge (обсидиан + тёплая латунь + бархатный рубин) ── */
  karaoke: {
    label: 'Shibuya Velvet KTV Lounge',
    themeColor: '#9f1239',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-kar">' +
        '<span class="mh-kar-rule" aria-hidden="true"></span>' +
        '<div class="mh-kar-plaque">' +
          '<span class="mh-kar-dot" aria-hidden="true"></span>' +
          '<span class="mh-kar-kicker">SHIBUYA · VIP SUITE</span>' +
          '<span class="mh-kar-sep" aria-hidden="true">/</span>' +
          '<span class="mh-kar-title">VELVET KTV LOUNGE</span>' +
          '<span class="mh-kar-tag">HI-FI · LIVE</span>' +
        '</div>' +
        '<span class="mh-kar-rule" aria-hidden="true"></span>' +
      '</div>',
    sceneHtml:
      '<div class="kar-velvet-vig"></div>' +
      '<div class="kar-velvet-grain"></div>',
    css: `
body[data-game="karaoke"] {
  --bg: #09070c;
  --ac: #f0c674 !important;
  --ac2: #f43f5e !important;
  --ink: #faf6ef;
  --muted: #a89eb0;
  --line: rgba(255, 244, 228, 0.10);
  --panel: rgba(18, 14, 23, 0.90);
  --panel-hi: rgba(26, 20, 34, 0.94);
  --hud-bg: rgba(14, 11, 18, 0.92);
  --hud-border: rgba(240, 198, 116, 0.22);
  --hud-ink: #faf6ef;
  --drawer-bg: #0e0b13;
  --stage-max: min(1260px, 96vw);
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
  --red: #f43f5e;
  --gold: #f0c674;
  --btn-depth: #6e0d28;
  color: var(--ink);
}
body[data-game="karaoke"] .pr-bg {
  background:
    radial-gradient(58% 48% at 14% 6%, rgba(240, 198, 116, 0.11), transparent 64%),
    radial-gradient(54% 46% at 88% 10%, rgba(190, 18, 60, 0.14), transparent 64%),
    radial-gradient(72% 42% at 50% 100%, rgba(18, 14, 23, 0.94), transparent 76%),
    linear-gradient(180deg, #120e17 0%, #09070c 58%, #07050a 100%);
}
.kar-velvet-vig {
  position: absolute; inset: 0;
  background: radial-gradient(ellipse 78% 72% at 50% 44%, transparent 38%, rgba(6, 4, 9, 0.72) 100%);
}
.kar-velvet-grain {
  position: absolute; inset: 0; opacity: 0.036;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
  background-size: 140px 140px;
  mix-blend-mode: overlay;
}
body[data-game="karaoke"] .pr-layout,
body[data-game="karaoke"] .p-stage {
  max-width: min(1260px, 96vw);
}
body[data-game="karaoke"] .pr-stage {
  width: 100%;
  gap: 12px;
}
body[data-game="karaoke"] .pr-masthead {
  min-height: 38px;
}
.mh-kar {
  display: flex; align-items: center; justify-content: center; gap: 14px; width: 100%;
}
.mh-kar-rule {
  flex: 1; height: 1px; max-width: 190px;
  background: linear-gradient(90deg, transparent, rgba(240, 198, 116, 0.34), transparent);
}
.mh-kar-plaque {
  display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
  padding: 7px 18px; border-radius: 999px;
  background: linear-gradient(180deg, rgba(22, 17, 29, 0.90), rgba(12, 9, 16, 0.94));
  border: 1px solid rgba(240, 198, 116, 0.24);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.56), inset 0 1px 0 rgba(255, 244, 228, 0.08);
  backdrop-filter: blur(14px);
}
.mh-kar-dot {
  width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
  background: #f43f5e;
  box-shadow: 0 0 10px rgba(244, 63, 94, 0.72);
  animation: karVelvetPulse 2.4s ease-in-out infinite alternate;
}
@keyframes karVelvetPulse {
  from { opacity: 0.55; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1.08); }
}
.mh-kar-kicker {
  font-family: var(--mono); font-size: 10px; font-weight: 700;
  letter-spacing: 0.16em; text-transform: uppercase; color: #f0c674;
}
.mh-kar-sep {
  color: rgba(255, 244, 228, 0.22); font-family: var(--mono); font-size: 11px;
}
.mh-kar-title {
  font-family: var(--display); font-size: clamp(12.5px, 1.55vw, 15.5px); font-weight: 700;
  letter-spacing: 0.12em; text-transform: uppercase; color: #faf6ef;
}
.mh-kar-tag {
  padding: 2px 8px; border-radius: 999px;
  background: rgba(190, 18, 60, 0.22); border: 1px solid rgba(244, 63, 94, 0.36);
  font-family: var(--mono); font-size: 9.5px; font-weight: 700;
  letter-spacing: 0.14em; color: #fda4af;
}
body[data-game="karaoke"] .pr-top,
body[data-game="karaoke"] .p-top {
  background: linear-gradient(180deg, rgba(9, 7, 12, 0.74) 0%, rgba(9, 7, 12, 0) 100%);
  padding-top: 12px; padding-bottom: 8px;
}
body[data-game="karaoke"] .pr-title-pill {
  background: linear-gradient(180deg, rgba(24, 18, 31, 0.94), rgba(14, 11, 18, 0.94));
  border: 1px solid rgba(240, 198, 116, 0.32);
  border-radius: 10px;
  color: #faf6ef;
  font-family: var(--display); font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(240, 198, 116, 0.15);
}
body[data-game="karaoke"] .pr-code-pill {
  background: rgba(14, 11, 18, 0.92);
  border: 1px solid rgba(240, 198, 116, 0.28);
  border-radius: 10px;
  color: #f0c674;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.40);
}
body[data-game="karaoke"] .pr-code-pill:hover {
  background: rgba(24, 19, 30, 0.96);
  border-color: rgba(240, 198, 116, 0.62);
  color: #fbe1a8;
}
body[data-game="karaoke"] .pr-chip {
  background: rgba(14, 11, 18, 0.88);
  border: 1px solid rgba(255, 244, 228, 0.11);
  border-radius: 10px;
  color: #ede6dc;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 244, 228, 0.05);
}
body[data-game="karaoke"] .pr-chip:hover {
  background: rgba(24, 19, 31, 0.94);
  border-color: rgba(240, 198, 116, 0.44);
  color: #faf6ef;
}
body[data-game="karaoke"] .pr-unread-dot {
  background: #f43f5e;
  box-shadow: 0 0 10px rgba(244, 63, 94, 0.72);
}
body[data-game="karaoke"] .pr-chat-pill.has-unread {
  border-color: rgba(244, 63, 94, 0.75) !important;
  box-shadow: 0 0 16px rgba(190, 18, 60, 0.36);
}
body[data-game="karaoke"] .pr-floating-dock {
  left: 14px; bottom: 14px; gap: 7px;
}
body[data-game="karaoke"] .p-dock,
body[data-game="karaoke"] .pr-floating-crew,
body[data-game="karaoke"] .pr-quick-react-btn {
  background: rgba(14, 11, 18, 0.92);
  border: 1px solid rgba(240, 198, 116, 0.22);
  color: #faf6ef;
  border-radius: 12px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.54), inset 0 1px 0 rgba(255, 244, 228, 0.06);
}
body[data-game="karaoke"] .pr-floating-crew {
  padding: 5px 10px 5px 7px; font-size: 11px;
}
body[data-game="karaoke"] .pr-quick-react-btn {
  width: 34px; height: 34px; font-size: 15px; color: #f0c674;
}
body[data-game="karaoke"] .pr-floating-crew:hover,
body[data-game="karaoke"] .pr-quick-react-btn:hover {
  background: rgba(22, 17, 29, 0.96);
  border-color: rgba(240, 198, 116, 0.54);
}
body[data-game="karaoke"] .pr-quick-react-pop {
  background: rgba(14, 11, 18, 0.96);
  border: 1px solid rgba(240, 198, 116, 0.26);
  border-radius: 14px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.68);
}
body[data-game="karaoke"] .p-card {
  background: linear-gradient(180deg, rgba(20, 15, 26, 0.90) 0%, rgba(13, 10, 18, 0.94) 100%);
  border: 1px solid rgba(255, 244, 228, 0.10);
  border-radius: 16px;
  color: #faf6ef;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.54), inset 0 1px 0 rgba(255, 244, 228, 0.06);
}
body[data-game="karaoke"] .p-card-glow {
  border-color: rgba(240, 198, 116, 0.28);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.60), 0 0 32px rgba(240, 198, 116, 0.08);
}
body[data-game="karaoke"] .p-h1,
body[data-game="karaoke"] .p-h2 {
  color: #faf6ef; letter-spacing: -0.01em;
}
body[data-game="karaoke"] .p-sub { color: #a89eb0; }
body[data-game="karaoke"] .p-label { color: #a89eb0; letter-spacing: 0.12em; }
body[data-game="karaoke"] .p-btn {
  border-radius: 10px; font-weight: 700; letter-spacing: 0.01em;
}
body[data-game="karaoke"] .p-btn-primary {
  background: linear-gradient(135deg, #e11d48 0%, #be123c 100%);
  color: #faf6ef;
  border: 1px solid rgba(240, 198, 116, 0.34);
  box-shadow: 0 3px 0 #6e0d28, 0 10px 24px rgba(190, 18, 60, 0.34), inset 0 1px 0 rgba(255, 244, 228, 0.22);
  text-shadow: 0 1px 2px rgba(9, 7, 12, 0.45);
}
body[data-game="karaoke"] .p-btn-primary:hover:not(:disabled) {
  filter: brightness(1.08);
  border-color: rgba(240, 198, 116, 0.56);
  box-shadow: 0 4px 0 #6e0d28, 0 12px 28px rgba(244, 63, 94, 0.42), inset 0 1px 0 rgba(255, 244, 228, 0.28);
}
body[data-game="karaoke"] .p-btn-ghost,
body[data-game="karaoke"] .p-btn-sec {
  background: rgba(255, 244, 228, 0.045);
  border: 1px solid rgba(255, 244, 228, 0.11);
  color: #ede6dc;
}
body[data-game="karaoke"] .p-btn-ghost:hover:not(:disabled),
body[data-game="karaoke"] .p-btn-sec:hover:not(:disabled) {
  background: rgba(240, 198, 116, 0.10);
  border-color: rgba(240, 198, 116, 0.40);
  color: #faf6ef;
}
body[data-game="karaoke"] .p-badge,
body[data-game="karaoke"] .p-pill {
  background: rgba(255, 244, 228, 0.055);
  border: 1px solid rgba(240, 198, 116, 0.20);
  color: #f3ece2;
}
body[data-game="karaoke"] .p-timer {
  background: rgba(240, 198, 116, 0.12);
  border-color: rgba(240, 198, 116, 0.40);
  color: #f7deb0;
}
body[data-game="karaoke"] .p-input {
  background: rgba(9, 7, 12, 0.88);
  border: 1px solid rgba(255, 244, 228, 0.13);
  border-radius: 10px;
  color: #faf6ef;
}
body[data-game="karaoke"] .p-input::placeholder { color: #7e7388; }
body[data-game="karaoke"] .p-input:focus {
  border-color: rgba(240, 198, 116, 0.62);
  box-shadow: 0 0 0 3px rgba(240, 198, 116, 0.14);
}
body[data-game="karaoke"] .p-seg button {
  background: rgba(255, 244, 228, 0.04);
  border: 1px solid rgba(255, 244, 228, 0.10);
  color: #cbc2d4;
}
body[data-game="karaoke"] .p-seg button.active {
  background: linear-gradient(135deg, #f0c674, #d99b43);
  color: #120e17;
  border-color: transparent;
}
body[data-game="karaoke"] .p-invite-strip {
  background: rgba(14, 11, 18, 0.90);
  border: 1px solid rgba(240, 198, 116, 0.22);
  border-radius: 12px;
}
body[data-game="karaoke"] .p-invite-dot {
  background: #f43f5e;
  box-shadow: 0 0 9px rgba(244, 63, 94, 0.72);
}
body[data-game="karaoke"] .p-invite-code { color: #f0c674; }
body[data-game="karaoke"] .pr-drawer {
  background: linear-gradient(180deg, #130e19 0%, #0b0810 100%);
  border-left: 1px solid rgba(240, 198, 116, 0.22);
  box-shadow: -20px 0 54px rgba(0, 0, 0, 0.68);
}
body[data-game="karaoke"] .pr-drawer-head { border-bottom-color: rgba(255, 244, 228, 0.09); }
body[data-game="karaoke"] .pr-drawer-live { color: #f43f5e; }
body[data-game="karaoke"] .pr-roster-item {
  background: rgba(255, 244, 228, 0.035);
  border-color: rgba(255, 244, 228, 0.08);
}
body[data-game="karaoke"] .pr-roster-item.me {
  background: rgba(240, 198, 116, 0.09);
  border-color: rgba(240, 198, 116, 0.36);
}
body[data-game="karaoke"] .pr-chat-log {
  background: rgba(8, 6, 11, 0.86);
  border: 1px solid rgba(255, 244, 228, 0.08);
}
body[data-game="karaoke"] .pr-msg { background: rgba(255, 244, 228, 0.04); }
body[data-game="karaoke"] .pr-msg.system {
  background: rgba(240, 198, 116, 0.09);
  border-left-color: #d99b43;
  color: #f4e7ce;
}
body[data-game="karaoke"] .pr-react-btn {
  background: rgba(255, 244, 228, 0.04);
  border-color: rgba(255, 244, 228, 0.10);
}
body[data-game="karaoke"] .pr-react-btn:hover {
  border-color: rgba(240, 198, 116, 0.48);
  background: rgba(240, 198, 116, 0.10);
}
body[data-game="karaoke"] .pr-modal {
  background: linear-gradient(180deg, #16101e 0%, #0d0a12 100%);
  border: 1px solid rgba(240, 198, 116, 0.34);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
}
body[data-game="karaoke"] .pr-av-pick.active {
  border-color: #f0c674;
  background: rgba(240, 198, 116, 0.16);
}
body[data-game="karaoke"] .pr-toast {
  background: rgba(14, 11, 18, 0.96);
  border: 1px solid rgba(240, 198, 116, 0.42);
  color: #faf6ef;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62);
}
`,
  },

  /* ── 27. FRAMED: 35mm IMAX Projection Booth & Filmstrip Theater (обсидиан + Kodak янтарь + премьерный кармин) ── */
  framed: {
    label: '35mm IMAX Projection Booth',
    themeColor: '#b45309',
    colorScheme: 'dark',
    layout: 'theater',
    fontLink: LOCAL_FONT_LINK,
    mastheadHtml:
      '<div class="mh-frm">' +
        '<span class="mh-frm-rule" aria-hidden="true"></span>' +
        '<div class="mh-frm-plaque">' +
          '<span class="mh-frm-lamp" aria-hidden="true"></span>' +
          '<span class="mh-frm-kicker">35MM PROJECTION</span>' +
          '<span class="mh-frm-sep" aria-hidden="true">&middot;</span>' +
          '<span class="mh-frm-title">FRAMED BATTLE</span>' +
          '<span class="mh-frm-spec">2.39:1</span>' +
        '</div>' +
        '<span class="mh-frm-rule" aria-hidden="true"></span>' +
      '</div>',
    sceneHtml:
      '<div class="frm-booth-vig"></div>' +
      '<div class="frm-film-grain"></div>',
    css: `
body[data-game="framed"] {
  --bg: #08070a;
  --ac: #f59e0b !important;
  --ac2: #dc2626 !important;
  --ink: #faf6ee;
  --muted: #9e98a6;
  --line: rgba(255, 246, 232, 0.11);
  --panel: rgba(17, 15, 21, 0.92);
  --panel-hi: rgba(25, 22, 31, 0.96);
  --hud-bg: rgba(12, 10, 15, 0.92);
  --hud-border: rgba(245, 158, 11, 0.24);
  --hud-ink: #faf6ee;
  --drawer-bg: #0c0a10;
  --stage-max: min(1180px, 96vw);
  --display: 'Unbounded', 'Manrope', sans-serif;
  --body: 'Manrope', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
  --gold: #fbbf24;
  --red: #e11d48;
  --btn-depth: #78350f;
  color: var(--ink);
}
body[data-game="framed"] .pr-bg {
  background:
    radial-gradient(56% 42% at 50% -4%, rgba(251, 191, 36, 0.10), transparent 64%),
    radial-gradient(48% 42% at 88% 92%, rgba(220, 38, 38, 0.08), transparent 68%),
    radial-gradient(46% 38% at 12% 90%, rgba(245, 158, 11, 0.06), transparent 68%),
    linear-gradient(180deg, #110f15 0%, #08070a 56%, #050407 100%);
}
.frm-booth-vig {
  position: absolute; inset: 0;
  background: radial-gradient(ellipse 76% 72% at 50% 42%, transparent 36%, rgba(5, 4, 7, 0.76) 100%);
}
.frm-film-grain {
  position: absolute; inset: 0; opacity: 0.032;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.86' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E");
  background-size: 140px 140px;
  mix-blend-mode: overlay;
}
body[data-game="framed"] .pr-layout,
body[data-game="framed"] .p-stage {
  max-width: min(1180px, 96vw);
}
body[data-game="framed"] .pr-stage {
  width: 100%;
  gap: 12px;
}
body[data-game="framed"] .pr-masthead {
  min-height: 38px;
}
.mh-frm {
  display: flex; align-items: center; justify-content: center; gap: 14px; width: 100%;
}
.mh-frm-rule {
  flex: 1; height: 1px; max-width: 196px;
  background: linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.36), transparent);
}
.mh-frm-plaque {
  display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
  padding: 7px 18px; border-radius: 7px;
  background: linear-gradient(180deg, rgba(21, 18, 26, 0.94), rgba(11, 9, 14, 0.96));
  border: 1px solid rgba(245, 158, 11, 0.28);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.60), inset 0 1px 0 rgba(255, 246, 232, 0.08);
  backdrop-filter: blur(14px);
}
.mh-frm-lamp {
  width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
  background: #dc2626;
  box-shadow: 0 0 10px rgba(220, 38, 38, 0.80);
  animation: frmLampPulse 2.6s ease-in-out infinite alternate;
}
@keyframes frmLampPulse {
  from { opacity: 0.52; transform: scale(0.92); }
  to { opacity: 1; transform: scale(1.08); }
}
.mh-frm-kicker {
  font-family: var(--mono); font-size: 10px; font-weight: 700;
  letter-spacing: 0.18em; text-transform: uppercase; color: #fbbf24;
}
.mh-frm-sep {
  color: rgba(255, 246, 232, 0.28); font-family: var(--mono); font-size: 12px; font-weight: 700;
}
.mh-frm-title {
  font-family: var(--display); font-size: clamp(12px, 1.5vw, 15px); font-weight: 700;
  letter-spacing: 0.12em; text-transform: uppercase; color: #faf6ee;
}
.mh-frm-spec {
  padding: 2px 7px; border-radius: 4px;
  background: rgba(220, 38, 38, 0.16); border: 1px solid rgba(225, 29, 72, 0.36);
  font-family: var(--mono); font-size: 9.5px; font-weight: 700;
  letter-spacing: 0.12em; color: #fda4af;
}
body[data-game="framed"] .pr-top,
body[data-game="framed"] .p-top {
  background: linear-gradient(180deg, rgba(8, 7, 10, 0.82) 0%, rgba(8, 7, 10, 0) 100%);
  padding-top: 12px; padding-bottom: 8px;
}
body[data-game="framed"] .pr-title-pill {
  background: linear-gradient(180deg, rgba(22, 19, 28, 0.94), rgba(12, 10, 15, 0.96));
  border: 1px solid rgba(245, 158, 11, 0.34);
  border-radius: 8px;
  color: #faf6ee;
  font-family: var(--display); font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(251, 191, 36, 0.16);
}
body[data-game="framed"] .pr-code-pill {
  background: rgba(12, 10, 15, 0.94);
  border: 1px solid rgba(245, 158, 11, 0.30);
  border-radius: 8px;
  color: #fbbf24;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.44);
}
body[data-game="framed"] .pr-code-pill:hover {
  background: rgba(22, 19, 28, 0.96);
  border-color: rgba(251, 191, 36, 0.66);
  color: #fde68a;
}
body[data-game="framed"] .pr-chip {
  background: rgba(17, 15, 21, 0.90);
  border: 1px solid rgba(255, 246, 232, 0.11);
  border-radius: 8px;
  color: #ede8df;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 246, 232, 0.05);
}
body[data-game="framed"] .pr-chip:hover {
  background: rgba(24, 21, 30, 0.96);
  border-color: rgba(245, 158, 11, 0.46);
  color: #faf6ee;
}
body[data-game="framed"] .pr-unread-dot {
  background: #e11d48;
  box-shadow: 0 0 10px rgba(225, 29, 72, 0.78);
}
body[data-game="framed"] .pr-chat-pill.has-unread {
  border-color: rgba(225, 29, 72, 0.78) !important;
  box-shadow: 0 0 16px rgba(220, 38, 38, 0.36);
}
body[data-game="framed"] .pr-floating-dock {
  left: 14px; bottom: 14px; gap: 7px;
}
body[data-game="framed"] .p-dock,
body[data-game="framed"] .pr-floating-crew,
body[data-game="framed"] .pr-quick-react-btn {
  background: rgba(12, 10, 15, 0.92);
  border: 1px solid rgba(245, 158, 11, 0.24);
  color: #faf6ee;
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 246, 232, 0.06);
}
body[data-game="framed"] .pr-floating-crew {
  padding: 5px 10px 5px 7px; font-size: 11px;
}
body[data-game="framed"] .pr-quick-react-btn {
  width: 34px; height: 34px; font-size: 14px; color: #fbbf24;
}
body[data-game="framed"] .pr-floating-crew:hover,
body[data-game="framed"] .pr-quick-react-btn:hover {
  background: rgba(21, 18, 27, 0.96);
  border-color: rgba(251, 191, 36, 0.54);
}
body[data-game="framed"] .pr-quick-react-pop {
  background: rgba(12, 10, 15, 0.96);
  border: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: 12px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.70);
}
body[data-game="framed"] .p-card {
  background: linear-gradient(180deg, rgba(20, 18, 25, 0.92) 0%, rgba(12, 10, 16, 0.96) 100%);
  border: 1px solid rgba(255, 246, 232, 0.11);
  border-radius: 12px;
  color: #faf6ee;
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.60), inset 0 1px 0 rgba(255, 246, 232, 0.06);
}
body[data-game="framed"] .p-card-glow {
  border-color: rgba(245, 158, 11, 0.34);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.66), 0 0 32px rgba(245, 158, 11, 0.09);
}
body[data-game="framed"] .p-h1,
body[data-game="framed"] .p-h2 {
  color: #faf6ee; letter-spacing: -0.015em;
}
body[data-game="framed"] .p-sub { color: #9e98a6; }
body[data-game="framed"] .p-label { color: #9e98a6; letter-spacing: 0.12em; }
body[data-game="framed"] .p-btn {
  border-radius: 9px; font-weight: 700; letter-spacing: 0.01em;
}
body[data-game="framed"] .p-btn-primary {
  background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
  color: #0b0906;
  border: 1px solid rgba(254, 243, 199, 0.36);
  box-shadow: 0 3px 0 #78350f, 0 10px 24px rgba(245, 158, 11, 0.28), inset 0 1px 0 rgba(255, 251, 235, 0.44);
  text-shadow: none;
}
body[data-game="framed"] .p-btn-primary:hover:not(:disabled) {
  filter: brightness(1.06);
  border-color: rgba(254, 243, 199, 0.58);
  box-shadow: 0 4px 0 #78350f, 0 12px 28px rgba(251, 191, 36, 0.36), inset 0 1px 0 rgba(255, 251, 235, 0.54);
}
body[data-game="framed"] .p-btn-red {
  background: linear-gradient(180deg, #e11d48 0%, #b91c1c 100%);
  color: #faf6ee;
  border: 1px solid rgba(255, 246, 232, 0.18);
  box-shadow: 0 3px 0 #7f1d1d, 0 10px 22px rgba(220, 38, 38, 0.30);
}
body[data-game="framed"] .p-btn-ghost,
body[data-game="framed"] .p-btn-sec {
  background: rgba(255, 246, 232, 0.045);
  border: 1px solid rgba(255, 246, 232, 0.11);
  color: #ede8df;
}
body[data-game="framed"] .p-btn-ghost:hover:not(:disabled),
body[data-game="framed"] .p-btn-sec:hover:not(:disabled) {
  background: rgba(245, 158, 11, 0.10);
  border-color: rgba(245, 158, 11, 0.44);
  color: #faf6ee;
}
body[data-game="framed"] .p-badge,
body[data-game="framed"] .p-pill {
  background: rgba(255, 246, 232, 0.055);
  border: 1px solid rgba(245, 158, 11, 0.22);
  color: #f4eee4;
}
body[data-game="framed"] .p-timer {
  background: rgba(245, 158, 11, 0.12);
  border-color: rgba(245, 158, 11, 0.42);
  color: #fde68a;
}
body[data-game="framed"] .p-timer.warn {
  background: rgba(251, 191, 36, 0.18);
  border-color: #fbbf24;
  color: #fef3c7;
}
body[data-game="framed"] .p-timer.danger {
  background: rgba(220, 38, 38, 0.22);
  border-color: #e11d48;
  color: #fecdd3;
}
body[data-game="framed"] .p-input {
  background: rgba(8, 7, 10, 0.90);
  border: 1px solid rgba(255, 246, 232, 0.13);
  border-radius: 9px;
  color: #faf6ee;
}
body[data-game="framed"] .p-input::placeholder { color: #756f7e; }
body[data-game="framed"] .p-input:focus {
  border-color: rgba(245, 158, 11, 0.65);
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.14);
}
body[data-game="framed"] .p-seg button {
  background: rgba(255, 246, 232, 0.04);
  border: 1px solid rgba(255, 246, 232, 0.11);
  border-radius: 8px;
  color: #cbc4d3;
}
body[data-game="framed"] .p-seg button.active {
  background: linear-gradient(135deg, #fbbf24, #d97706);
  color: #0b0906;
  border-color: transparent;
}
body[data-game="framed"] .p-rules-drawer {
  border-radius: 10px;
  border: 1px solid rgba(255, 246, 232, 0.11);
  background: rgba(14, 12, 18, 0.86);
}
body[data-game="framed"] .p-invite-strip {
  background: rgba(14, 12, 18, 0.92);
  border: 1px solid rgba(245, 158, 11, 0.24);
  border-radius: 10px;
}
body[data-game="framed"] .p-invite-dot {
  background: #dc2626;
  box-shadow: 0 0 9px rgba(220, 38, 38, 0.76);
}
body[data-game="framed"] .p-invite-code { color: #fbbf24; }
body[data-game="framed"] .pr-drawer {
  background: linear-gradient(180deg, #131018 0%, #09070c 100%);
  border-left: 1px solid rgba(245, 158, 11, 0.24);
  box-shadow: -20px 0 54px rgba(0, 0, 0, 0.72);
}
body[data-game="framed"] .pr-drawer-head { border-bottom-color: rgba(255, 246, 232, 0.09); }
body[data-game="framed"] .pr-drawer-live { color: #e11d48; }
body[data-game="framed"] .pr-roster-item {
  background: rgba(255, 246, 232, 0.035);
  border-color: rgba(255, 246, 232, 0.09);
}
body[data-game="framed"] .pr-roster-item.me {
  background: rgba(245, 158, 11, 0.10);
  border-color: rgba(245, 158, 11, 0.38);
}
body[data-game="framed"] .pr-chat-log {
  background: rgba(8, 7, 10, 0.88);
  border: 1px solid rgba(255, 246, 232, 0.09);
  border-radius: 10px;
}
body[data-game="framed"] .pr-msg { background: rgba(255, 246, 232, 0.04); }
body[data-game="framed"] .pr-msg.system {
  background: rgba(245, 158, 11, 0.10);
  border-left-color: #f59e0b;
  color: #f7ebd4;
}
body[data-game="framed"] .pr-msg.guess_ok {
  background: rgba(52, 211, 153, 0.14);
  border-left-color: #34d399;
  color: #d1fae5;
}
body[data-game="framed"] .pr-msg.guess_close {
  background: rgba(251, 191, 36, 0.15);
  border-left-color: #fbbf24;
  color: #fef3c7;
}
body[data-game="framed"] .pr-react-btn {
  background: rgba(255, 246, 232, 0.04);
  border-color: rgba(255, 246, 232, 0.10);
}
body[data-game="framed"] .pr-react-btn:hover {
  border-color: rgba(245, 158, 11, 0.50);
  background: rgba(245, 158, 11, 0.11);
}
body[data-game="framed"] .pr-modal {
  background: linear-gradient(180deg, #16131c 0%, #0b090e 100%);
  border: 1px solid rgba(245, 158, 11, 0.34);
  border-radius: 14px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.76);
}
body[data-game="framed"] .pr-av-pick.active {
  border-color: #fbbf24;
  background: rgba(245, 158, 11, 0.16);
}
body[data-game="framed"] .pr-toast {
  background: rgba(12, 10, 15, 0.96);
  border: 1px solid rgba(245, 158, 11, 0.44);
  color: #faf6ee;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.66);
}
`,
  },
};

export function getGameTheme(gameId: PartyGameId): GameThemeSpec {
  return GAME_THEMES[gameId];
}
