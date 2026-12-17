import type { PartyGameId } from './hub-core.js';

export interface GameThemeSpec {
  fontLink: string;
  themeColor: string;
  colorScheme: 'dark' | 'light';
  sceneHtml: string;
  css: string;
  label: string;
}

const FONT_PRECONNECT =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>';

function buildFontLink(extraFamilies: readonly string[]): string {
  const base = [
    'Inter:wght@400;500;600;700;800',
    'JetBrains+Mono:wght@500;700;800',
  ];
  const all = [...base, ...extraFamilies];
  const query = all.map((f) => `family=${f}`).join('&');
  return `${FONT_PRECONNECT}<link href="https://fonts.googleapis.com/css2?${query}&display=swap" rel="stylesheet">`;
}

/**
 * Единая WCAG-контрастная основа для всех светлых тем (spy, draw, gartic, wavelength, monopoly, whoami, alias, wordle).
 * Гарантирует читаемый тёмный текст, поля ввода, кнопки, чат, ростер, модалку и безопасные перегрузки
 * инлайновых светлых цветов внутри `.p-card`, не ломая цветные игровые кнопки и тёмные бейджи.
 */
const LIGHT_SCHEME_BASE_CSS = `
body[data-scheme="light"] {
  --ink: #18181b;
  --muted: #4b5563;
  --line: rgba(24, 24, 27, 0.16);
  --panel: rgba(255, 255, 255, 0.92);
  --panel-hi: #ffffff;
  color: var(--ink);
}
body[data-scheme="light"] .pr-top {
  background: rgba(255, 255, 255, 0.88);
  border-bottom: 1.5px solid var(--line);
  color: var(--ink);
}
body[data-scheme="light"] .pr-title-pill {
  background: color-mix(in srgb, var(--ac) 14%, #ffffff);
  border: 1.5px solid color-mix(in srgb, var(--ac) 48%, transparent);
  color: var(--ink);
}
body[data-scheme="light"] .pr-code-pill {
  background: rgba(24, 24, 27, 0.06);
  border: 1.5px solid rgba(24, 24, 27, 0.18);
  color: #0f172a;
}
body[data-scheme="light"] .pr-code-pill:hover {
  background: color-mix(in srgb, var(--ac) 16%, #ffffff);
  border-color: var(--ac);
}
body[data-scheme="light"] .pr-chip {
  background: rgba(24, 24, 27, 0.05);
  border: 1.5px solid rgba(24, 24, 27, 0.18);
  color: var(--ink);
}
body[data-scheme="light"] .pr-chip:hover {
  background: color-mix(in srgb, var(--ac) 12%, #ffffff);
  border-color: var(--ac);
}
body[data-scheme="light"] .p-card {
  background: var(--panel);
  border-color: var(--line);
  color: var(--ink);
  box-shadow: 0 10px 28px rgba(24, 24, 27, 0.09);
  backdrop-filter: none;
}
body[data-scheme="light"] .p-card-glow {
  border-color: color-mix(in srgb, var(--ac) 60%, rgba(24, 24, 27, 0.2));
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
  opacity: 0.92;
  box-shadow: none;
}
body[data-scheme="light"] .p-btn-ghost,
body[data-scheme="light"] .p-btn-sec {
  background: rgba(24, 24, 27, 0.05);
  border-color: rgba(24, 24, 27, 0.22);
  color: var(--ink);
}
body[data-scheme="light"] .p-btn-ghost:hover:not(:disabled),
body[data-scheme="light"] .p-btn-sec:hover:not(:disabled) {
  background: rgba(24, 24, 27, 0.1);
  border-color: var(--ac);
}
body[data-scheme="light"] .p-input {
  background: #ffffff;
  border: 1.5px solid rgba(24, 24, 27, 0.24);
  color: var(--ink);
}
body[data-scheme="light"] .p-input::placeholder { color: #71717a; }
body[data-scheme="light"] .p-seg button {
  background: rgba(24, 24, 27, 0.05);
  border-color: rgba(24, 24, 27, 0.18);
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
  border: 1.5px solid rgba(24, 24, 27, 0.18);
  color: var(--ink);
}
body[data-scheme="light"] .p-timer {
  background: color-mix(in srgb, var(--ac) 16%, #ffffff);
  border-color: color-mix(in srgb, var(--ac) 70%, #18181b);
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
  background: color-mix(in srgb, var(--ac) 10%, #ffffff);
  border-color: color-mix(in srgb, var(--ac) 60%, #18181b);
}
body[data-scheme="light"] .p-invite-strip code { color: #0f172a; font-weight: 700; }
body[data-scheme="light"] .pr-roster-item {
  background: rgba(24, 24, 27, 0.04);
  border-color: rgba(24, 24, 27, 0.12);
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
  background: rgba(24, 24, 27, 0.04);
  border: 1.5px solid rgba(24, 24, 27, 0.14);
  color: var(--ink);
}
body[data-scheme="light"] .pr-msg {
  background: rgba(255, 255, 255, 0.82);
  border: 1px solid rgba(24, 24, 27, 0.08);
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
  background: rgba(255, 255, 255, 0.85);
  border-color: rgba(24, 24, 27, 0.18);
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
  background: rgba(24, 24, 27, 0.04);
  border-color: rgba(24, 24, 27, 0.16);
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
    label: '🕵️ Секретный стол разведки',
    themeColor: '#1b110a',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Special+Elite', 'PT+Mono']),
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
  --line: rgba(94, 67, 36, 0.34);
  --panel: linear-gradient(180deg, #f3e6c8 0%, #e7d4aa 100%);
  --display: 'Special Elite', 'PT Mono', 'JetBrains Mono', monospace;
  --mono: 'PT Mono', 'JetBrains Mono', monospace;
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
.cn-desk-ring {
  position: absolute; right: 28px; bottom: 26px; width: 170px; height: 170px; opacity: 0.7;
}
.cn-desk-stamp {
  position: absolute; left: 26px; bottom: 24px;
  font-family: 'Special Elite', monospace; font-size: 13px; letter-spacing: 0.22em;
  color: rgba(215, 58, 73, 0.22); border: 2px solid rgba(215, 58, 73, 0.2);
  padding: 5px 12px; transform: rotate(-6deg);
}
body[data-game="codenames"] .pr-top {
  background: linear-gradient(180deg, #24150c, #180e08);
  border-bottom: 2px solid #9a7438;
  color: #f5e7c9;
  backdrop-filter: none;
}
body[data-game="codenames"] .pr-title-pill {
  background: rgba(185, 28, 28, 0.22);
  border: 1.5px solid #d4a459;
  color: #fef3c7;
  border-radius: 5px;
  letter-spacing: 0.04em;
}
body[data-game="codenames"] .pr-code-pill {
  background: rgba(245, 222, 179, 0.1);
  border-color: rgba(212, 164, 89, 0.45);
  color: #fde68a;
  border-radius: 5px;
}
body[data-game="codenames"] .pr-chip {
  background: rgba(245, 222, 179, 0.08);
  border-color: rgba(212, 164, 89, 0.35);
  color: #f4e6c8;
  border-radius: 5px;
}
body[data-game="codenames"] .p-card:not(.cn-win-banner) {
  position: relative;
  background: linear-gradient(180deg, #f5e9cc 0%, #e8d6ae 100%);
  border: 1.5px solid #a88d5b;
  border-radius: 6px;
  color: #21170e;
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 250, 235, 0.7);
  backdrop-filter: none;
}
body[data-game="codenames"] .cn-win-banner.red {
  background: linear-gradient(135deg, #991b1b, #450a0a);
  border: 2px solid #fca5a5;
  color: #ffffff;
}
body[data-game="codenames"] .cn-win-banner.blue {
  background: linear-gradient(135deg, #1e3a8a, #0f172a);
  border: 2px solid #93c5fd;
  color: #ffffff;
}
body[data-game="codenames"] .pr-main > .p-card:first-child::after {
  content: 'TOP SECRET';
  position: absolute; top: 10px; right: 14px; pointer-events: none;
  font-family: 'Special Elite', 'PT Mono', monospace; font-size: 10px; font-weight: 800;
  letter-spacing: 0.16em; color: rgba(185, 28, 28, 0.52);
  border: 2px solid rgba(185, 28, 28, 0.44); padding: 2px 7px; border-radius: 3px;
  transform: rotate(7deg);
}
body[data-game="codenames"] .p-label { color: #6e5230; }
body[data-game="codenames"] .p-sub { color: #5b462c; }
body[data-game="codenames"] .p-btn-primary {
  background: linear-gradient(180deg, #b91c1c, #991b1b);
  color: #fef3c7; border-radius: 5px; box-shadow: 0 4px 0 #5c1010;
}
body[data-game="codenames"] .p-btn-ghost,
body[data-game="codenames"] .p-btn-sec {
  background: rgba(94, 67, 36, 0.1); border-color: rgba(94, 67, 36, 0.4);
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
body[data-game="codenames"] .p-timer {
  background: #fef3c7; border-color: #92400e; color: #78350f;
}
body[data-game="codenames"] .p-invite-strip {
  background: rgba(139, 98, 42, 0.12); border-color: #8f662d; border-radius: 5px;
}
body[data-game="codenames"] .p-invite-strip code { color: #3b2610; }
body[data-game="codenames"] .pr-roster-item {
  background: rgba(255, 250, 236, 0.65); border-color: rgba(120, 86, 44, 0.3); color: #23180e;
}
body[data-game="codenames"] .pr-chat-log {
  background: #f9f1dc; border: 1.5px solid #b59763; color: #23180e; border-radius: 5px;
}
body[data-game="codenames"] .pr-msg { background: rgba(255, 252, 244, 0.9); color: #23180e; }
body[data-game="codenames"] .pr-msg.system { background: #e8dcc0; border-left-color: #991b1b; color: #451a03; }
body[data-game="codenames"] .pr-react-btn { background: #fbf4e2; border-color: #b59763; }
body[data-game="codenames"] .pr-modal { background: #f3e6c8; border-color: #9a7438; color: #23180e; }
/* Настольные карточки Codenames как печатные агентские карточки */
body[data-game="codenames"] .cn-card {
  border-radius: 7px;
  border: 2px solid #b09362;
  background: linear-gradient(180deg, #fcf7ea 0%, #efe2c4 100%);
  color: #1f160d;
  box-shadow: 0 3px 0 #a38552, 0 5px 10px rgba(0, 0, 0, 0.18);
  font-family: 'PT Mono', 'JetBrains Mono', monospace;
}
body[data-game="codenames"] .cn-card:hover:not(.revealed) { border-color: #991b1b; }
body[data-game="codenames"] .cn-card.key-red {
  border-color: #b91c1c; background: linear-gradient(180deg, #fde8e8, #f7c6c6); color: #5c0f15;
}
body[data-game="codenames"] .cn-card.key-blue {
  border-color: #1d4ed8; background: linear-gradient(180deg, #e0edff, #c5dcfc); color: #102a5c;
}
body[data-game="codenames"] .cn-card.key-neutral {
  border-color: #a68b5b; background: linear-gradient(180deg, #f3e6c8, #e5d2a7); color: #3f2f1a;
}
body[data-game="codenames"] .cn-card.key-assassin {
  border-color: #18181b; background: linear-gradient(180deg, #27272a, #09090b); color: #fca5a5;
}
body[data-game="codenames"] .cn-card.revealed.col-red {
  background: linear-gradient(135deg, #c81e3a, #881326); border-color: #fca5a5; color: #fff;
}
body[data-game="codenames"] .cn-card.revealed.col-blue {
  background: linear-gradient(135deg, #2563eb, #1e3a8a); border-color: #93c5fd; color: #fff;
}
body[data-game="codenames"] .cn-card.revealed.col-neutral {
  background: linear-gradient(135deg, #d6c39c, #b79f72); border-color: #8c7349; color: #2b2114;
}
body[data-game="codenames"] .cn-card.revealed.col-assassin {
  background: linear-gradient(135deg, #18181b, #450a0a); border-color: #ef4444; color: #fecaca;
}
body[data-game="codenames"] .cn-team-box.red {
  background: rgba(185, 28, 28, 0.1); border-color: #b91c1c;
}
body[data-game="codenames"] .cn-team-box.blue {
  background: rgba(29, 78, 216, 0.1); border-color: #1d4ed8;
}
body[data-game="codenames"] .cn-member-row {
  background: rgba(255, 251, 240, 0.78); border-color: rgba(120, 86, 44, 0.3); color: #21170e;
}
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
    label: '☢️ Терминал Убежища Fallout',
    themeColor: '#080b05',
    colorScheme: 'dark',
    fontLink: buildFontLink(['VT323']),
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
  --ac: #f5b82e !important;
  --ac2: #d97706 !important;
  --ink: #f4e6b8;
  --muted: #98a87c;
  --line: rgba(245, 184, 46, 0.28);
  --panel: rgba(15, 20, 11, 0.92);
  --display: 'VT323', 'JetBrains Mono', monospace;
  --body: 'JetBrains Mono', 'Inter', monospace;
  --mono: 'JetBrains Mono', monospace;
}
body[data-game="bunker"] .pr-bg {
  background:
    radial-gradient(60% 55% at 50% 45%, rgba(163, 196, 60, 0.1), transparent 70%),
    radial-gradient(50% 45% at 15% 15%, rgba(245, 184, 46, 0.12), transparent 65%),
    #080b05;
}
.bnk-crt-scan {
  position: absolute; inset: 0;
  background: repeating-linear-gradient(
    to bottom,
    rgba(245, 184, 46, 0.04) 0px,
    rgba(245, 184, 46, 0.04) 1px,
    rgba(0, 0, 0, 0.34) 2px,
    rgba(0, 0, 0, 0.34) 4px
  );
}
.bnk-crt-beam {
  position: absolute; left: 0; right: 0; height: 140px; top: -140px;
  background: linear-gradient(to bottom, transparent, rgba(245, 184, 46, 0.09), transparent);
  animation: bnkSweep 7s linear infinite;
}
.bnk-crt-vig {
  position: absolute; inset: 0;
  box-shadow: inset 0 0 120px rgba(0, 0, 0, 0.85);
}
.bnk-rad-mark {
  position: absolute; right: 26px; bottom: 26px; width: 150px; height: 150px;
  color: rgba(245, 184, 46, 0.08);
}
@keyframes bnkSweep { from { transform: translateY(0); } to { transform: translateY(120vh); } }
body[data-game="bunker"] .pr-top {
  background: #11160c;
  border: 0;
  border-bottom: 6px solid transparent;
  border-image: repeating-linear-gradient(-45deg, #f5b82e 0 11px, #12150c 11px 22px) 1;
  backdrop-filter: none;
}
body[data-game="bunker"] .pr-title-pill {
  border-radius: 3px;
  background: rgba(245, 184, 46, 0.14);
  border: 1.5px solid #f5b82e;
  color: #fde68a;
  font-size: 16px; letter-spacing: 0.06em;
  text-shadow: 0 0 10px rgba(245, 184, 46, 0.45);
}
body[data-game="bunker"] .pr-code-pill,
body[data-game="bunker"] .pr-chip {
  border-radius: 3px; background: #171e10; border-color: rgba(245, 184, 46, 0.38); color: #f4e6b8;
}
body[data-game="bunker"] .p-card:not(.bnk-cat-card):not(.bnk-result-banner):not(.bnk-verdict-card) {
  border-radius: 4px;
  border: 1.5px solid rgba(245, 184, 46, 0.42);
  background:
    radial-gradient(circle at 8px 8px, rgba(245, 184, 46, 0.45) 1.5px, transparent 2px),
    radial-gradient(circle at calc(100% - 8px) 8px, rgba(245, 184, 46, 0.45) 1.5px, transparent 2px),
    radial-gradient(circle at 8px calc(100% - 8px), rgba(245, 184, 46, 0.45) 1.5px, transparent 2px),
    radial-gradient(circle at calc(100% - 8px) calc(100% - 8px), rgba(245, 184, 46, 0.45) 1.5px, transparent 2px),
    linear-gradient(180deg, rgba(18, 24, 13, 0.94), rgba(11, 15, 8, 0.96));
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65), inset 0 0 24px rgba(132, 204, 22, 0.05);
  backdrop-filter: none;
}
body[data-game="bunker"] .bnk-cat-card,
body[data-game="bunker"] .bnk-result-banner,
body[data-game="bunker"] .bnk-verdict-card { border-radius: 4px; backdrop-filter: none; }
body[data-game="bunker"] .p-h1 { font-size: clamp(24px, 3.2vw, 34px); letter-spacing: 0.04em; color: #fde68a; text-shadow: 0 0 12px rgba(245, 184, 46, 0.35); }
body[data-game="bunker"] .p-h2 { font-size: 20px; letter-spacing: 0.04em; color: #f5b82e; }
body[data-game="bunker"] .p-label { color: #b5c48c; }
body[data-game="bunker"] .p-btn { border-radius: 3px; text-transform: uppercase; letter-spacing: 0.04em; }
body[data-game="bunker"] .p-btn-primary { background: #f5b82e; color: #12150a; box-shadow: 0 0 16px rgba(245, 184, 46, 0.35); }
body[data-game="bunker"] .p-input { background: #090d06; border-color: rgba(245, 184, 46, 0.45); border-radius: 3px; color: #fef3c7; }
body[data-game="bunker"] .pr-chat-log { background: #070a04; border-color: rgba(245, 184, 46, 0.28); border-radius: 3px; }
body[data-game="bunker"] .bnk-dossier { background: rgba(14, 19, 10, 0.94); border-radius: 4px; border-color: rgba(245, 184, 46, 0.32); }
body[data-game="bunker"] .bnk-trait { border-radius: 3px; }
body[data-game="bunker"] .pr-modal { background: #10150b; border-color: #f5b82e; border-radius: 4px; }
`,
  },

  /* ── 3. MAFIA: Красный бархат Чикаго 30-х (ар-деко золото + луна + день/ночь) ── */
  mafia: {
    label: '🎭 Красный бархат Чикаго 30-х',
    themeColor: '#14050a',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Playfair+Display:ital,wght@0,600;0,700;0,800;1,600']),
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
  --line: rgba(226, 184, 87, 0.32);
  --panel: rgba(28, 7, 15, 0.88);
  --display: 'Playfair Display', Georgia, serif;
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
  box-shadow: 0 0 70px rgba(226, 232, 240, 0.42);
  opacity: 0.9; transform: scale(1.08);
}
body[data-game="mafia"].mafia-day .mf-moon {
  background: radial-gradient(circle at 50% 50%, #fef08a 0%, #f59e0b 65%, transparent 100%);
  box-shadow: 0 0 90px rgba(251, 191, 36, 0.55);
  transform: translateY(-18px) scale(1.16);
}
.mf-fog {
  position: absolute; inset: auto 0 0 0; height: 34vh;
  background: linear-gradient(to top, rgba(12, 2, 6, 0.78), transparent);
}
.mf-deco-l { position: absolute; top: 56px; left: 12px; width: 140px; height: 140px; }
.mf-deco-r { position: absolute; bottom: 12px; right: 12px; width: 140px; height: 140px; }
body[data-game="mafia"] .pr-top {
  background: linear-gradient(180deg, rgba(32, 7, 16, 0.96), rgba(20, 5, 10, 0.94));
  border-bottom: 1px solid rgba(226, 184, 87, 0.55);
  box-shadow: 0 3px 0 rgba(20, 5, 10, 0.9), 0 4px 0 rgba(226, 184, 87, 0.25);
}
body[data-game="mafia"] .pr-title-pill {
  background: rgba(226, 184, 87, 0.12);
  border: 1px solid rgba(226, 184, 87, 0.6);
  color: #f6dca0; font-size: 14px; letter-spacing: 0.03em; border-radius: 6px;
}
body[data-game="mafia"] .p-card {
  border-radius: 10px;
  border: 1px solid rgba(226, 184, 87, 0.45);
  outline: 1px solid rgba(226, 184, 87, 0.18);
  outline-offset: -5px;
  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.58);
}
body[data-game="mafia"] .p-card:not(.mf-phase-night):not(.mf-newspaper):not(.mf-phase-day):not(.mf-phase-vote):not(.mf-team-mafia):not(.mf-team-civilians):not(.mf-team-maniac):not(.mf-win-banner) {
  background: linear-gradient(180deg, rgba(34, 9, 18, 0.92), rgba(20, 5, 11, 0.94));
}
body[data-game="mafia"] .p-h1 { font-size: clamp(22px, 3vw, 30px); color: #f6dca0; letter-spacing: 0.01em; }
body[data-game="mafia"] .p-h2 { color: #f3d48c; font-size: 18px; }
body[data-game="mafia"] .p-label { color: #d6b267; }
body[data-game="mafia"] .p-btn-primary {
  background: linear-gradient(135deg, #e2b857, #b4832b); color: #1b060d;
  border-radius: 8px;
}
body[data-game="mafia"] .p-input { background: rgba(14, 3, 8, 0.88); border-color: rgba(226, 184, 87, 0.35); border-radius: 8px; }
body[data-game="mafia"] .pr-chat-log { background: rgba(12, 3, 7, 0.78); border-color: rgba(226, 184, 87, 0.25); }
body[data-game="mafia"] .pr-modal { background: #1c060e; border-color: #e2b857; }
`,
  },

  /* ── 4. SPY: Винтажный паспорт (СВЕТЛАЯ ТЕМА: пергамент + бордовая обложка + роза ветров) ── */
  spy: {
    label: '🔍 Винтажный паспорт',
    themeColor: '#641220',
    colorScheme: 'light',
    fontLink: buildFontLink(['Playfair+Display:wght@700;800', 'PT+Serif:wght@400;700']),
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
  --line: rgba(94, 67, 42, 0.28);
  --panel: #fbf5e6;
  --display: 'Playfair Display', Georgia, serif;
  --body: 'PT Serif', 'Inter', Georgia, serif;
}
body[data-game="spy"] .pr-bg {
  background:
    radial-gradient(65% 55% at 15% 15%, rgba(180, 140, 82, 0.16), transparent 65%),
    radial-gradient(55% 55% at 88% 85%, rgba(100, 18, 32, 0.08), transparent 65%),
    repeating-linear-gradient(0deg, rgba(110, 82, 46, 0.03) 0 1px, transparent 1px 28px),
    #f4ead5;
}
.spy-compass {
  position: absolute; right: -42px; bottom: -42px; width: 320px; height: 320px;
  opacity: 0.16; animation: spySpin 110s linear infinite;
}
.spy-stamp-a {
  position: absolute; left: 22px; bottom: 30px; padding: 6px 12px;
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
body[data-game="spy"] .pr-top {
  background: linear-gradient(180deg, #6e1423, #520d19);
  border-bottom: 3px solid #d4af64;
  color: #f9eccf;
}
body[data-game="spy"] .pr-title-pill {
  background: rgba(212, 175, 100, 0.16); border-color: #d4af64; color: #fdf4dc;
  font-size: 14px; letter-spacing: 0.03em;
}
body[data-game="spy"] .pr-code-pill {
  background: rgba(255, 245, 224, 0.14); border-color: rgba(212, 175, 100, 0.55); color: #fef3c7;
}
body[data-game="spy"] .pr-chip {
  background: rgba(255, 245, 224, 0.12); border-color: rgba(212, 175, 100, 0.42); color: #fdf4dc;
}
body[data-game="spy"] .p-card:not(.spy-card-spy):not(.spy-card-civ):not(.spy-card-hidden):not(.spy-vote-box):not(.spy-win-banner) {
  background-color: #fbf5e6;
  border: 1.5px dashed #9d7d52;
  border-radius: 10px;
  box-shadow: 0 8px 22px rgba(68, 43, 18, 0.12), inset 0 0 0 3px #fdf8ec;
  background-image:
    repeating-linear-gradient(135deg, #6e1423 0 12px, transparent 12px 20px, #1d3557 20px 32px, transparent 32px 40px),
    linear-gradient(180deg, #fdf8ec 0%, #f6ebd4 100%);
  background-size: 100% 5px, 100% 100%;
  background-repeat: no-repeat;
  padding-top: calc(clamp(14px, 2vw, 20px) + 4px);
}
body[data-game="spy"] .pr-side .p-card { padding-top: 19px !important; }
body[data-game="spy"] .spy-card-spy {
  background: linear-gradient(135deg, #6e1423, #3b0a14);
  border: 2px solid #d4af64;
  color: #fdf6e9;
}
body[data-game="spy"] .spy-card-civ {
  background: linear-gradient(135deg, #14453d, #1d3557);
  border: 2px solid #d4af64;
  color: #fdf6e9;
}
body[data-game="spy"] .spy-card-hidden {
  background: #2b2119;
  border: 2px dashed #c7ad83;
  color: #f4ead5;
}
body[data-game="spy"] .spy-vote-box {
  background: linear-gradient(135deg, #5e1120, #2b1822);
  border: 2px solid #d4af64;
  color: #fdf6e9;
}
body[data-game="spy"] .spy-win-civilians {
  background: linear-gradient(135deg, #14532d, #1d3557);
  border: 2px solid #d4af64;
  color: #fdf6e9;
}
body[data-game="spy"] .spy-win-spy {
  background: linear-gradient(135deg, #7f1d1d, #3b0a14);
  border: 2px solid #d4af64;
  color: #fdf6e9;
}
body[data-game="spy"] .p-btn-primary { background: linear-gradient(135deg, #7f1d2d, #5c0f1d); color: #fdf4dc; }
body[data-game="spy"] .p-input { background: #fffdf7; border-color: #a68960; }
body[data-game="spy"] .pr-chat-log { background: #f4e7cb; border-color: #bfa277; }
/* Адаптация карточек локаций и голосования Шпиона к светлому пергаменту */
body[data-game="spy"] .spy-loc-card {
  background: #fffaf0; border-color: #c7ad83; color: #1e1610;
}
body[data-game="spy"] .spy-loc-card:hover { background: #eef6f0; border-color: #1d3557; }
body[data-game="spy"] .spy-loc-card.crossed { background: #e8dcc4; border-color: #cbb692; }
body[data-game="spy"] .spy-loc-card.crossed .spy-loc-name { color: #786550; }
body[data-game="spy"] .spy-guess-btn {
  background: #1d3557; border-color: #1d3557; color: #f8fafc;
}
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

  /* ── 5. DRAW: Скетчбук художника (СВЕТЛАЯ ТЕМА: тетрадь в клетку + чернильные контуры 2.5px + твёрдая тень) ── */
  draw: {
    label: '🎨 Скетчбук художника',
    themeColor: '#fffdf7',
    colorScheme: 'light',
    fontLink: buildFontLink(['Balsamiq+Sans:wght@400;700', 'Caveat:wght@700']),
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
  --display: 'Balsamiq Sans', 'Inter', cursive, sans-serif;
  --body: 'Balsamiq Sans', 'Inter', sans-serif;
}
body[data-game="draw"] .pr-bg {
  background:
    linear-gradient(to right, rgba(59, 130, 246, 0.13) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(59, 130, 246, 0.13) 1px, transparent 1px),
    #fffdf7;
  background-size: 24px 24px;
}
.drw-margin-line {
  position: absolute; top: 0; bottom: 0; left: 54px; width: 2px;
  background: rgba(244, 63, 94, 0.25);
}
.drw-doodle-a { position: absolute; right: 20px; bottom: 20px; width: 118px; height: 118px; opacity: 0.45; }
.drw-doodle-b { position: absolute; left: 72px; bottom: 22px; width: 140px; height: 74px; opacity: 0.35; }
body[data-game="draw"] .pr-top {
  background: #fffdf7;
  border-bottom: 2.5px solid #1e293b;
  box-shadow: 0 3px 0 rgba(30, 41, 59, 0.12);
}
body[data-game="draw"] .pr-title-pill {
  background: #fde047; border: 2px solid #1e293b; color: #1e293b;
  border-radius: 10px; box-shadow: 3px 3px 0 #1e293b; font-size: 14px;
}
body[data-game="draw"] .pr-code-pill,
body[data-game="draw"] .pr-chip {
  background: #ffffff; border: 2px solid #1e293b; color: #1e293b;
  border-radius: 10px; box-shadow: 2px 2px 0 #1e293b;
}
body[data-game="draw"] .p-card {
  background: #ffffff;
  border: 2.5px solid #1e293b;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #1e293b;
}
body[data-game="draw"] .p-btn {
  border: 2px solid #1e293b; border-radius: 10px;
  box-shadow: 3px 3px 0 #1e293b;
}
body[data-game="draw"] .p-btn:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #1e293b; }
body[data-game="draw"] .p-btn-primary { background: #f43f5e; color: #ffffff; }
body[data-game="draw"] .p-btn-ghost,
body[data-game="draw"] .p-btn-sec { background: #fef9c3; color: #1e293b; }
body[data-game="draw"] .p-input { border: 2px solid #1e293b; border-radius: 10px; box-shadow: 2px 2px 0 rgba(30, 41, 59, 0.18); }
body[data-game="draw"] .p-seg button { border: 2px solid #1e293b; background: #fffdf7; }
body[data-game="draw"] .p-seg button.active { background: #0284c7; color: #fff; border-color: #1e293b; }
body[data-game="draw"] .pr-chat-log { background: #fffdf7; border: 2px solid #1e293b; border-radius: 10px; }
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

  /* ── 6. GARTIC: Акварельная мастерская (СВЕТЛАЯ ТЕМА: сливочный крем + пастельный горошек + округлые 22px комикс-карточки) ── */
  gartic: {
    label: '🖍️ Акварельная мастерская',
    themeColor: '#fef6e4',
    colorScheme: 'light',
    fontLink: buildFontLink(['Balsamiq+Sans:wght@400;700', 'Rubik:wght@600;700;800']),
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
  --line: rgba(255, 107, 107, 0.35);
  --panel: #fffdf9;
  --display: 'Balsamiq Sans', 'Rubik', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
}
body[data-game="gartic"] .pr-bg {
  background:
    radial-gradient(circle, rgba(255, 107, 107, 0.16) 2px, transparent 2.5px),
    radial-gradient(circle, rgba(20, 184, 166, 0.14) 2px, transparent 2.5px),
    #fef6e4;
  background-size: 36px 36px;
  background-position: 0 0, 18px 18px;
}
.gar-blob {
  position: absolute; border-radius: 50%; filter: blur(46px); opacity: 0.38;
}
.gar-b1 { width: 320px; height: 320px; left: -60px; top: 60px; background: #fda4af; }
.gar-b2 { width: 340px; height: 340px; right: -70px; top: 25%; background: #99f6e4; }
.gar-b3 { width: 300px; height: 300px; left: 32%; bottom: -90px; background: #fde68a; }
body[data-game="gartic"] .pr-top {
  background: rgba(255, 250, 240, 0.94);
  border-bottom: 3px solid #ff6b6b;
}
body[data-game="gartic"] .pr-title-pill {
  background: #ff6b6b; border: 2px solid #231942; color: #ffffff;
  border-radius: 999px; box-shadow: 0 3px 0 #231942; font-size: 13px;
}
body[data-game="gartic"] .pr-code-pill,
body[data-game="gartic"] .pr-chip {
  background: #ffffff; border: 2px solid #14b8a6; color: #231942; border-radius: 999px;
}
body[data-game="gartic"] .p-card {
  background: #fffdf9;
  border: 2.5px solid #ff6b6b;
  border-radius: 22px;
  box-shadow: 0 7px 0 rgba(255, 107, 107, 0.22), 0 12px 24px rgba(35, 25, 66, 0.08);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}
body[data-game="gartic"] .pr-side .p-card {
  border-color: #14b8a6;
  box-shadow: 0 7px 0 rgba(20, 184, 166, 0.22), 0 12px 24px rgba(35, 25, 66, 0.08);
}
body[data-game="gartic"] .p-btn { border-radius: 16px; border: 2px solid #231942; box-shadow: 0 4px 0 #231942; }
body[data-game="gartic"] .p-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 0 #231942; }
body[data-game="gartic"] .p-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 #231942; }
body[data-game="gartic"] .p-btn-primary { background: linear-gradient(135deg, #ff6b6b, #f97316); color: #ffffff; }
body[data-game="gartic"] .p-input { border-radius: 15px; border: 2px solid #f4a261; }
body[data-game="gartic"] .pr-chat-log { background: #fef9ef; border: 2px solid #99f6e4; border-radius: 16px; }
/* Специфические элементы Gartic на светлом фоне */
body[data-game="gartic"] .gar-prompt-banner {
  background: linear-gradient(135deg, #ffe4e6, #fef3c7);
  border: 2.5px solid #ff6b6b; border-radius: 20px; box-shadow: 0 5px 0 rgba(255, 107, 107, 0.2);
}
body[data-game="gartic"] .gar-prompt-label { color: #be123c; }
body[data-game="gartic"] .gar-prompt-text { color: #231942; }
body[data-game="gartic"] .gar-pchip { background: #fff; border: 1.5px solid #cbd5e1; color: #334155; }
body[data-game="gartic"] .gar-pchip.done { background: #ccfbf1; border-color: #0d9488; color: #115e59; }
body[data-game="gartic"] .gar-pchip.pending { background: #fef3c7; border-color: #d97706; color: #92400e; }
body[data-game="gartic"] .gar-toolbar { background: #fef6e4; border: 2px solid #14b8a6; border-radius: 18px; }
body[data-game="gartic"] .gar-size-btn { background: #ffffff; border: 2px solid #231942; }
body[data-game="gartic"] .gar-size-dot { background: #231942; }
body[data-game="gartic"] .gar-char-cnt,
body[data-game="gartic"] .gar-slide-meta { color: #5a4e75; }
body[data-game="gartic"] .gar-wait-item { background: #fef6e4; border: 1.5px solid #f4a261; color: #231942; }
body[data-game="gartic"] .gar-wait-item.done { background: #ccfbf1; border-color: #14b8a6; }
body[data-game="gartic"] .gar-album-tab { background: #ffffff; border: 2px solid #231942; color: #231942; }
body[data-game="gartic"] .gar-album-tab.active { background: #ff6b6b; border-color: #231942; color: #ffffff; }
body[data-game="gartic"] .gar-art-frame { background: #ffffff; border: 3px solid #14b8a6; border-radius: 20px; }
body[data-game="gartic"] .gar-showcase-bar { background: #fef6e4; border: 2px solid #ff6b6b; color: #231942; }
`,
  },

  /* ── 7. BLUFF: Jackbox Поп-Арт Шоу (электрический фиолетовый + неон-маджента + жёлтые бруталистские тени) ── */
  bluff: {
    label: '🤡 Jackbox Поп-Арт Шоу',
    themeColor: '#1e0845',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Bungee', 'Unbounded:wght@700;800', 'Rubik:wght@600;800']),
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
  --display: 'Bungee', 'Unbounded', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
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
.blf-bolt {
  position: absolute; right: 24px; bottom: 24px; width: 92px; height: 108px;
  opacity: 0.25; transform: rotate(12deg);
}
@keyframes blfRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
body[data-game="bluff"] .pr-top {
  background: #ec4899;
  border-bottom: 3px solid #09090b;
  box-shadow: 0 5px 0 #facc15;
  backdrop-filter: none;
}
body[data-game="bluff"] .pr-title-pill {
  background: #facc15; color: #09090b; border: 2.5px solid #09090b;
  box-shadow: 3px 3px 0 #09090b; border-radius: 8px;
}
body[data-game="bluff"] .pr-code-pill,
body[data-game="bluff"] .pr-chip {
  background: #1e0845; color: #fff; border: 2.5px solid #09090b;
  box-shadow: 3px 3px 0 #09090b; border-radius: 8px;
}
body[data-game="bluff"] .p-card {
  background: #2c0c64;
  border: 3px solid #09090b;
  border-radius: 14px;
  box-shadow: 6px 6px 0 #facc15;
  backdrop-filter: none;
}
body[data-game="bluff"] .pr-side .p-card { box-shadow: 6px 6px 0 #ec4899; }
body[data-game="bluff"] .p-btn {
  border: 2.5px solid #09090b; border-radius: 10px; box-shadow: 4px 4px 0 #09090b;
  text-transform: uppercase;
}
body[data-game="bluff"] .p-btn:active:not(:disabled) { transform: translate(2px, 2px); box-shadow: 2px 2px 0 #09090b; }
body[data-game="bluff"] .p-btn-primary { background: #facc15; color: #09090b; }
body[data-game="bluff"] .p-input { background: #140530; border: 2.5px solid #09090b; box-shadow: 3px 3px 0 #ec4899; }
body[data-game="bluff"] .pr-chat-log { background: #160634; border: 2.5px solid #09090b; }
body[data-game="bluff"] .pr-modal { background: #2c0c64; border: 3px solid #09090b; box-shadow: 8px 8px 0 #facc15; }
`,
  },

  /* ── 8. QUIZ: Телевизионная Арена Kahoot (полуночный индиго + лучи прожекторов + 3D аркадные кнопки) ── */
  quiz: {
    label: '⚡ Телевизионная Арена Kahoot',
    themeColor: '#0e052b',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Rubik:wght@600;700;800;900', 'Unbounded:wght@700;800']),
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
  --line: rgba(167, 139, 250, 0.28);
  --panel: rgba(23, 10, 66, 0.88);
  --display: 'Unbounded', 'Rubik', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
}
body[data-game="quiz"] .pr-bg {
  background:
    radial-gradient(65% 50% at 50% 0%, rgba(124, 58, 237, 0.42), transparent 62%),
    radial-gradient(50% 45% at 50% 100%, rgba(250, 204, 21, 0.16), transparent 65%),
    #0e052b;
}
.qz-beam {
  position: absolute; top: -15%; width: 34vw; height: 130vh;
  transform-origin: top center; filter: blur(16px); opacity: 0.24;
}
.qz-beam-l {
  left: 6%;
  background: linear-gradient(to bottom, rgba(250, 204, 21, 0.72), rgba(168, 85, 247, 0.18) 65%, transparent);
  clip-path: polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%);
  animation: qzBeamL 7s ease-in-out infinite alternate;
}
.qz-beam-r {
  right: 6%;
  background: linear-gradient(to bottom, rgba(56, 189, 248, 0.72), rgba(124, 58, 237, 0.18) 65%, transparent);
  clip-path: polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%);
  animation: qzBeamR 8.5s ease-in-out infinite alternate;
}
.qz-stage-dots {
  position: absolute; inset: auto 0 0 0; height: 180px;
  background-image: radial-gradient(rgba(255, 255, 255, 0.14) 2px, transparent 2px);
  background-size: 32px 32px;
  mask-image: linear-gradient(to top, rgba(0, 0, 0, 0.55), transparent);
}
@keyframes qzBeamL { from { transform: rotate(-18deg); } to { transform: rotate(12deg); } }
@keyframes qzBeamR { from { transform: rotate(18deg); } to { transform: rotate(-12deg); } }
body[data-game="quiz"] .pr-top {
  background: rgba(18, 7, 54, 0.92);
  border-bottom: 2px solid rgba(250, 204, 21, 0.55);
}
body[data-game="quiz"] .p-card {
  background: linear-gradient(180deg, rgba(33, 15, 92, 0.92), rgba(18, 8, 52, 0.94));
  border: 2px solid rgba(167, 139, 250, 0.36);
  box-shadow: 0 8px 0 rgba(7, 2, 22, 0.65), 0 18px 36px rgba(0, 0, 0, 0.45);
}
body[data-game="quiz"] .p-btn {
  border-radius: 12px;
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.35);
}
body[data-game="quiz"] .p-btn:active:not(:disabled) {
  transform: translateY(3px);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.45);
}
body[data-game="quiz"] .p-btn-primary {
  background: linear-gradient(180deg, #fde047, #eab308); color: #1a0c00;
  box-shadow: 0 5px 0 #a16207, inset 0 1px 0 rgba(255, 255, 255, 0.65);
}
body[data-game="quiz"] .qz-opt {
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.48), inset 0 2px 0 rgba(255, 255, 255, 0.3);
  border-width: 0;
}
body[data-game="quiz"] .qz-opt:active:not(:disabled) {
  transform: translateY(3px);
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.48);
}
`,
  },

  /* ── 9. WAVELENGTH: Ретро-радиола 70-х (СВЕТЛАЯ ТЕМА: винтажный крем + ореховый верх с латунью + терракота/авокадо) ── */
  wavelength: {
    label: '📡 Ретро-радиола 70-х',
    themeColor: '#4a2c18',
    colorScheme: 'light',
    fontLink: buildFontLink(['Rubik:wght@600;700;800', 'Playfair+Display:wght@700;800']),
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
  --line: rgba(74, 44, 24, 0.25);
  --panel: #fbf5e6;
  --display: 'Rubik', 'Inter', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
}
body[data-game="wavelength"] .pr-bg {
  background:
    repeating-linear-gradient(0deg, rgba(74, 44, 24, 0.03) 0 2px, transparent 2px 10px),
    radial-gradient(65% 55% at 15% 18%, rgba(217, 83, 47, 0.1), transparent 65%),
    radial-gradient(55% 55% at 88% 82%, rgba(60, 122, 87, 0.12), transparent 65%),
    #f5ecd9;
}
.wl-ring-bg {
  position: absolute; right: -80px; bottom: -80px; width: 390px; height: 390px; opacity: 0.16;
}
.wl-grille {
  position: absolute; left: 0; top: 56px; bottom: 0; width: 22px;
  background: repeating-linear-gradient(to bottom, rgba(74, 44, 24, 0.14) 0 3px, transparent 3px 8px);
}
body[data-game="wavelength"] .pr-top {
  background:
    repeating-linear-gradient(90deg, rgba(255, 220, 160, 0.04) 0 3px, rgba(0, 0, 0, 0.1) 3px 14px),
    linear-gradient(180deg, #5c371f, #3e2312);
  border-bottom: 3px solid #d4a24c;
  color: #f6dca0;
}
body[data-game="wavelength"] .pr-title-pill {
  background: rgba(212, 162, 76, 0.18); border: 1.5px solid #e2b866; color: #fae5b2;
  letter-spacing: 0.03em;
}
body[data-game="wavelength"] .pr-code-pill {
  background: rgba(255, 244, 220, 0.12); border-color: rgba(226, 184, 102, 0.55); color: #fde68a;
}
body[data-game="wavelength"] .pr-chip {
  background: rgba(255, 244, 220, 0.1); border-color: rgba(226, 184, 102, 0.4); color: #f6e7c6;
}
body[data-game="wavelength"] .p-card {
  background: linear-gradient(180deg, #fcf7ea 0%, #f4e7ce 100%);
  border: 2px solid #9e7b56;
  border-radius: 16px;
  box-shadow: 0 8px 20px rgba(74, 44, 24, 0.14), inset 0 1px 0 #ffffff;
}
body[data-game="wavelength"] .p-btn-primary {
  background: linear-gradient(180deg, #e05e3a, #c2411f); color: #fff8eb;
  box-shadow: 0 4px 0 #7c250e;
}
body[data-game="wavelength"] .p-input { background: #fffdf7; border-color: #9e7b56; }
body[data-game="wavelength"] .pr-chat-log { background: #efe1c6; border-color: #b59268; }
/* Стилизация шкалы Wavelength в стиле 70s Hi-Fi */
body[data-game="wavelength"] .wl-spectrum {
  background: linear-gradient(90deg, rgba(217, 83, 47, 0.22) 0%, #fcf7ea 45%, #fcf7ea 55%, rgba(60, 122, 87, 0.24) 100%);
  border: 2px solid #4a2c18;
}
body[data-game="wavelength"] .wl-side-l { color: #b93818; }
body[data-game="wavelength"] .wl-side-r { color: #245c3e; }
body[data-game="wavelength"] .wl-arrow { color: #664c38; }
body[data-game="wavelength"] .wl-clue-hero {
  background: linear-gradient(135deg, #fff5e1, #fae6c3);
  border: 2px solid #d9532f; box-shadow: 0 6px 18px rgba(217, 83, 47, 0.14);
}
body[data-game="wavelength"] .wl-clue-word { color: #2c1a0e; }
body[data-game="wavelength"] .wl-dial-wrap {
  background: #3e2414; border: 3px solid #d4a24c; border-radius: 18px; padding: 14px 12px 10px;
  box-shadow: inset 0 4px 16px rgba(0, 0, 0, 0.45);
}
body[data-game="wavelength"] .wl-range { background: linear-gradient(90deg, #d9532f, #d4a24c, #3c7a57); }
body[data-game="wavelength"] .wl-range::-webkit-slider-thumb { border-color: #4a2c18; background: #fae5b2; }
body[data-game="wavelength"] .wl-res-row { background: #fffaf0; border-color: #c9ae85; color: #2c1a0e; }
body[data-game="wavelength"] .wl-res-row.bullseye { background: #fde8e2; border-color: #d9532f; }
body[data-game="wavelength"] .wl-res-row.close { background: #fef3c7; border-color: #d97706; }
body[data-game="wavelength"] .wl-res-row.near { background: #dcfce7; border-color: #3c7a57; }
body[data-game="wavelength"] .wl-pod { background: #fffaf0; border: 2px solid #9e7b56; color: #2c1a0e; }
body[data-game="wavelength"] .wl-pod.r1 { background: #fef3c7; border-color: #d4a24c; }
body[data-game="wavelength"] .wl-pod.r2 { background: #f1f5f9; border-color: #94a3b8; }
body[data-game="wavelength"] .wl-pod.r3 { background: #ffedd5; border-color: #d9532f; }
`,
  },

  /* ── 10. SIGAME: Телестудия «Своя Игра» (королевский ТВ-синий + двойные золотые прожекторы + хромированные рамки) ── */
  sigame: {
    label: '📺 Телестудия «Своя Игра»',
    themeColor: '#04103a',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Russo+One', 'Unbounded:wght@700;800']),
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
  --panel: rgba(8, 25, 84, 0.9);
  --display: 'Russo One', 'Unbounded', sans-serif;
}
body[data-game="sigame"] .pr-bg {
  background:
    radial-gradient(65% 50% at 50% 0%, rgba(37, 99, 235, 0.44), transparent 62%),
    radial-gradient(55% 45% at 50% 100%, rgba(251, 191, 36, 0.16), transparent 65%),
    linear-gradient(180deg, #061854 0%, #030b2b 100%);
}
.si-spot {
  position: absolute; top: -80px; width: 42vw; height: 115vh;
  transform-origin: top center; filter: blur(18px); opacity: 0.24;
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
body[data-game="sigame"] .pr-top {
  background: linear-gradient(180deg, #091f6e, #051346);
  border-bottom: 2px solid #fbbf24;
  box-shadow: 0 2px 22px rgba(251, 191, 36, 0.25);
}
body[data-game="sigame"] .pr-title-pill {
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.26), rgba(37, 99, 235, 0.28));
  border: 1.5px solid #fbbf24; color: #fef08a; letter-spacing: 0.04em;
}
body[data-game="sigame"] .p-card {
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(12, 34, 108, 0.92), rgba(5, 16, 58, 0.96));
  border: 2px solid #94a3b8;
  box-shadow:
    inset 0 0 0 1px rgba(251, 191, 36, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    0 14px 36px rgba(0, 0, 0, 0.55);
}
body[data-game="sigame"] .p-btn-primary {
  background: linear-gradient(180deg, #fde047, #d97706); color: #05103a;
  box-shadow: 0 0 18px rgba(251, 191, 36, 0.4);
}
body[data-game="sigame"] .p-h1 { color: #fef08a; text-shadow: 0 2px 14px rgba(251, 191, 36, 0.35); }
`,
  },

  /* ── 11. MUSIC: Виниловый Синтвейв-Клуб (сливовый неон + перспектива сетки + полосатое синтвейв-солнце) ── */
  music: {
    label: '💿 Виниловый Синтвейв-Клуб',
    themeColor: '#110421',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Orbitron:wght@700;800', 'Russo+One']),
    sceneHtml:
      '<div class="mus-sun"></div>' +
      '<div class="mus-grid-wrap"><div class="mus-grid"></div></div>' +
      '<div class="mus-horizon"></div>',
    css: `
body[data-game="music"] {
  --bg: #110421;
  --ac: #ff2e97 !important;
  --ac2: #22d3ee !important;
  --ink: #fdf4ff;
  --muted: #d8b4fe;
  --line: rgba(255, 46, 151, 0.36);
  --panel: rgba(22, 6, 44, 0.86);
  --display: 'Orbitron', 'Russo One', sans-serif;
}
body[data-game="music"] .pr-bg {
  background:
    radial-gradient(60% 45% at 50% 62%, rgba(255, 46, 151, 0.28), transparent 64%),
    radial-gradient(50% 45% at 88% 15%, rgba(34, 211, 238, 0.2), transparent 60%),
    linear-gradient(180deg, #0b0217 0%, #1c0536 58%, #26063b 100%);
}
.mus-sun {
  position: absolute; left: 50%; bottom: 18vh; transform: translateX(-50%);
  width: min(360px, 68vw); height: min(360px, 68vw); border-radius: 50%;
  background: linear-gradient(180deg, #fde047 0%, #fb7185 45%, #ec4899 78%, #7e22ce 100%);
  opacity: 0.34;
  mask-image: repeating-linear-gradient(to bottom, #000 0 14px, transparent 14px 19px);
  box-shadow: 0 0 90px rgba(255, 46, 151, 0.55);
}
.mus-horizon {
  position: absolute; left: 0; right: 0; bottom: 26vh; height: 2px;
  background: linear-gradient(90deg, transparent, #22d3ee, #ff2e97, #22d3ee, transparent);
  box-shadow: 0 0 18px #ff2e97;
}
.mus-grid-wrap {
  position: absolute; left: 0; right: 0; bottom: 0; height: 28vh;
  perspective: 260px; overflow: hidden;
}
.mus-grid {
  position: absolute; inset: -40% -50% 0 -50%;
  background:
    linear-gradient(to right, rgba(34, 211, 238, 0.34) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 46, 151, 0.42) 1px, transparent 1px);
  background-size: 46px 34px;
  transform: rotateX(68deg);
  animation: musGridMove 4s linear infinite;
}
@keyframes musGridMove { from { background-position: 0 0; } to { background-position: 0 34px; } }
body[data-game="music"] .pr-top {
  background: rgba(17, 4, 33, 0.9);
  border: 0;
  border-bottom: 2px solid transparent;
  border-image: linear-gradient(90deg, #22d3ee, #ff2e97, #facc15) 1;
}
body[data-game="music"] .p-card {
  background: linear-gradient(160deg, rgba(27, 8, 54, 0.9), rgba(14, 4, 30, 0.92));
  border: 1.5px solid rgba(255, 46, 151, 0.48);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.52), 0 0 22px rgba(34, 211, 238, 0.14);
}
body[data-game="music"] .p-btn-primary {
  background: linear-gradient(90deg, #ff2e97, #22d3ee); color: #090212;
  box-shadow: 0 0 22px rgba(255, 46, 151, 0.45);
}
body[data-game="music"] .p-h1 { text-shadow: 0 0 16px rgba(255, 46, 151, 0.5); }
`,
  },

  /* ── 12. BOMB: Взрывной Аркад-Комикс (вулканический уголь + красно-оранжевые полосы опасности + тлеющий жар) ── */
  bomb: {
    label: '💣 Взрывной Аркад-Комикс',
    themeColor: '#180808',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Russo+One', 'Rubik:wght@600;800']),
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
  --line: rgba(249, 115, 22, 0.42);
  --panel: rgba(34, 12, 10, 0.92);
  --display: 'Russo One', 'Rubik', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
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
body[data-game="bomb"] .pr-top {
  background: #210a0a;
  border: 0;
  border-bottom: 5px solid transparent;
  border-image: repeating-linear-gradient(-45deg, #ef4444 0 12px, #f97316 12px 24px, #180808 24px 36px) 1;
}
body[data-game="bomb"] .p-card {
  background: linear-gradient(180deg, rgba(40, 14, 12, 0.94), rgba(24, 8, 8, 0.96));
  border: 2.5px solid #ea580c;
  border-radius: 12px;
  box-shadow: 0 6px 0 #7c2d12, 0 14px 32px rgba(0, 0, 0, 0.55);
}
body[data-game="bomb"] .p-btn {
  border: 2px solid #09090b; box-shadow: 0 4px 0 #7c2d12; text-transform: uppercase;
}
body[data-game="bomb"] .p-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 #7c2d12; }
body[data-game="bomb"] .p-btn-primary { background: linear-gradient(180deg, #fb923c, #dc2626); color: #ffffff; }
body[data-game="bomb"] .p-input { background: #120505; border: 2px solid #f97316; }
body[data-game="bomb"] .pr-chat-log { background: #120505; border-color: rgba(249, 115, 22, 0.35); }
`,
  },

  /* ── 13. UNO: Карнавальный Стол UNO (глянцевый изумруд + 4-цветная полоса + белые рамки карт) ── */
  uno: {
    label: '🃏 Карнавальный Стол UNO',
    themeColor: '#0c3329',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Rubik:wght@600;700;800;900', 'Unbounded:wght@700;800']),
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
  --line: rgba(255, 255, 255, 0.34);
  --panel: rgba(11, 58, 46, 0.9);
  --display: 'Rubik', 'Unbounded', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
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
.uno-fan {
  position: absolute; width: 76px; height: 112px; border-radius: 12px;
  border: 4px solid rgba(255, 255, 255, 0.22); opacity: 0.14;
}
.uno-f1 { right: 44px; bottom: 26px; background: #ef4444; transform: rotate(-16deg); }
.uno-f2 { right: 26px; bottom: 30px; background: #facc15; transform: rotate(-4deg); }
.uno-f3 { right: 12px; bottom: 26px; background: #3b82f6; transform: rotate(9deg); }
.uno-f4 { left: 22px; bottom: 24px; background: #22c55e; transform: rotate(-12deg); }
body[data-game="uno"] .pr-top {
  background:
    linear-gradient(90deg, #ef4444 0 25%, #facc15 25% 50%, #3b82f6 50% 75%, #22c55e 75% 100%) top / 100% 5px no-repeat,
    linear-gradient(180deg, #0b2c23, #08211a);
  padding-top: 15px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.28);
}
body[data-game="uno"] .pr-title-pill {
  background: #ef4444; border: 2px solid #ffffff; color: #ffffff;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
}
body[data-game="uno"] .p-card {
  background: linear-gradient(165deg, rgba(16, 74, 59, 0.94), rgba(9, 44, 35, 0.96));
  border: 2.5px solid rgba(255, 255, 255, 0.78);
  border-radius: 18px;
  box-shadow: inset 0 0 0 3px rgba(12, 51, 41, 0.85), 0 12px 30px rgba(0, 0, 0, 0.42);
}
body[data-game="uno"] .p-btn-primary {
  background: linear-gradient(180deg, #fde047, #f59e0b); color: #1c1200;
  border: 2px solid #ffffff; box-shadow: 0 4px 0 rgba(0, 0, 0, 0.35);
}
body[data-game="uno"] .pr-chat-log { background: rgba(6, 30, 23, 0.82); border-color: rgba(255, 255, 255, 0.25); }
body[data-game="uno"] .pr-modal { background: #0c3329; border: 2.5px solid #ffffff; }
`,
  },

  /* ── 14. DURAK: Зелёное Сукно Казино (изумрудное тканое сукно + красное дерево и золото + масти) ── */
  durak: {
    label: '♣️ Зелёное Сукно Казино',
    themeColor: '#0b3d24',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Playfair+Display:wght@700;800']),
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
  --line: rgba(212, 175, 55, 0.36);
  --panel: rgba(8, 48, 28, 0.88);
  --display: 'Playfair Display', Georgia, serif;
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
.drk-suit {
  position: absolute; font-size: 96px; line-height: 1; opacity: 0.06;
  font-family: Georgia, serif; color: #f8f4ea;
}
.drk-s1 { top: 82px; left: 24px; }
.drk-s2 { top: 82px; right: 28px; color: #fca5a5; }
.drk-s3 { bottom: 20px; left: 30px; }
.drk-s4 { bottom: 20px; right: 32px; color: #fca5a5; }
body[data-game="durak"] .pr-top {
  background:
    repeating-linear-gradient(90deg, rgba(255, 210, 150, 0.04) 0 2px, transparent 2px 12px),
    linear-gradient(180deg, #431d11, #2a1009);
  border-bottom: 3px solid #d4af37;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
}
body[data-game="durak"] .pr-title-pill {
  background: rgba(212, 175, 55, 0.16); border: 1.5px solid #d4af37; color: #f9e6b3;
  font-size: 14px;
}
body[data-game="durak"] .p-card {
  background: linear-gradient(180deg, rgba(10, 56, 33, 0.92), rgba(6, 36, 21, 0.95));
  border: 1.5px solid rgba(212, 175, 55, 0.52);
  border-radius: 14px;
  box-shadow: inset 0 0 0 3px rgba(6, 36, 21, 0.7), 0 12px 28px rgba(0, 0, 0, 0.44);
}
body[data-game="durak"] .p-h1 { color: #f9e6b3; }
body[data-game="durak"] .p-btn-primary { background: linear-gradient(135deg, #e5c158, #b88a1e); color: #1d0c04; }
body[data-game="durak"] .pr-chat-log { background: rgba(5, 28, 16, 0.8); border-color: rgba(212, 175, 55, 0.3); }
body[data-game="durak"] .pr-modal { background: #0a3620; border-color: #d4af37; }
`,
  },

  /* ── 15. POKER: VIP Клуб Монте-Карло (глубокий изумрудный бархат + шампань-золото + филигрань) ── */
  poker: {
    label: '💎 VIP Клуб Монте-Карло',
    themeColor: '#05231b',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Playfair+Display:wght@700;800', 'Cormorant+Garamond:wght@600;700']),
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
  --line: rgba(230, 200, 134, 0.36);
  --panel: rgba(6, 36, 28, 0.92);
  --display: 'Playfair Display', 'Cormorant Garamond', Georgia, serif;
}
body[data-game="poker"] .pr-bg {
  background:
    repeating-linear-gradient(45deg, rgba(230, 200, 134, 0.025) 0 1px, transparent 1px 22px),
    repeating-linear-gradient(-45deg, rgba(230, 200, 134, 0.025) 0 1px, transparent 1px 22px),
    radial-gradient(62% 50% at 50% 10%, rgba(230, 200, 134, 0.16), transparent 60%),
    radial-gradient(75% 75% at 50% 50%, #093529 0%, #031712 100%);
}
.pkr-halo {
  position: absolute; top: -80px; left: 50%; transform: translateX(-50%);
  width: 760px; height: 260px;
  background: radial-gradient(ellipse, rgba(230, 200, 134, 0.16), transparent 70%);
}
.pkr-fil-l { position: absolute; top: 62px; left: 14px; width: 150px; height: 150px; opacity: 0.36; }
.pkr-fil-r { position: absolute; bottom: 14px; right: 14px; width: 150px; height: 150px; opacity: 0.36; }
body[data-game="poker"] .pr-top {
  background: linear-gradient(180deg, #240f0b, #160806);
  border-bottom: 1.5px solid #e6c886;
  box-shadow: 0 3px 0 #160806, 0 4px 0 rgba(230, 200, 134, 0.35);
}
body[data-game="poker"] .pr-title-pill {
  background: rgba(230, 200, 134, 0.12); border: 1px solid #e6c886; color: #f6e4bc;
  font-size: 14px; letter-spacing: 0.04em;
}
body[data-game="poker"] .p-card {
  background: linear-gradient(180deg, rgba(8, 43, 33, 0.94), rgba(4, 24, 19, 0.96));
  border: 1.5px solid rgba(230, 200, 134, 0.55);
  outline: 1px solid rgba(230, 200, 134, 0.22);
  outline-offset: -6px;
  border-radius: 12px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.58);
}
body[data-game="poker"] .p-h1 {
  color: #f6e4bc; letter-spacing: 0.02em;
  text-shadow: 0 2px 1px rgba(0, 0, 0, 0.65), 0 0 18px rgba(230, 200, 134, 0.22);
}
body[data-game="poker"] .p-h2 { color: #ebd29b; font-size: 18px; }
body[data-game="poker"] .p-label { color: #d6b879; }
body[data-game="poker"] .p-btn-primary {
  background: linear-gradient(135deg, #f3dca4, #c79a44); color: #160904;
  box-shadow: 0 6px 18px rgba(230, 200, 134, 0.28);
}
body[data-game="poker"] .pr-chat-log { background: rgba(3, 19, 15, 0.85); border-color: rgba(230, 200, 134, 0.28); }
body[data-game="poker"] .pr-modal { background: #072920; border-color: #e6c886; }
`,
  },

  /* ── 16. MONOPOLY: Классическая Настолка (СВЕТЛАЯ ТЕМА: мятно-кремовая доска + красный баннер + купюрные рамки) ── */
  monopoly: {
    label: '🎩 Классическая Настолка',
    themeColor: '#d62828',
    colorScheme: 'light',
    fontLink: buildFontLink(['Oswald:wght@600;700', 'Rubik:wght@500;700;800']),
    sceneHtml:
      '<div class="mnp-board-frame"></div>' +
      '<div class="mnp-watermark">MONOPOLY</div>',
    css:
      LIGHT_SCHEME_BASE_CSS +
      `
body[data-game="monopoly"] {
  --bg: #dceee0;
  --ac: #d62828 !important;
  --ac2: #15803d !important;
  --ink: #122117;
  --muted: #395443;
  --line: rgba(18, 33, 23, 0.26);
  --panel: #f5fbf6;
  --display: 'Oswald', 'Rubik', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
}
body[data-game="monopoly"] .pr-bg {
  background:
    radial-gradient(60% 55% at 50% 45%, rgba(255, 255, 255, 0.45), transparent 68%),
    #dceee0;
}
.mnp-board-frame {
  position: absolute; inset: 66px 18px 18px 18px;
  border: 2px solid rgba(18, 33, 23, 0.14);
  outline: 1px solid rgba(21, 128, 61, 0.16); outline-offset: -8px;
}
.mnp-watermark {
  position: absolute; left: 50%; top: 52%; transform: translate(-50%, -50%) rotate(-24deg);
  font-family: 'Oswald', sans-serif; font-size: clamp(64px, 12vw, 150px); font-weight: 700;
  letter-spacing: 0.14em; color: rgba(214, 40, 40, 0.06);
  border: 6px solid rgba(214, 40, 40, 0.06); padding: 8px 34px;
}
body[data-game="monopoly"] .pr-top {
  background: #d62828;
  border-bottom: 4px solid #122117;
  box-shadow: inset 0 -3px 0 #ffffff, 0 4px 16px rgba(18, 33, 23, 0.22);
  color: #ffffff;
}
body[data-game="monopoly"] .pr-title-pill {
  background: #ffffff; border: 2px solid #122117; color: #d62828;
  font-size: 15px; letter-spacing: 0.08em; text-transform: uppercase;
  border-radius: 6px; box-shadow: 2px 2px 0 #122117;
}
body[data-game="monopoly"] .pr-code-pill,
body[data-game="monopoly"] .pr-chip {
  background: rgba(255, 255, 255, 0.18); border: 1.5px solid #ffffff; color: #ffffff;
  border-radius: 6px;
}
body[data-game="monopoly"] .pr-code-pill:hover,
body[data-game="monopoly"] .pr-chip:hover {
  background: #ffffff; color: #d62828; border-color: #122117;
}
body[data-game="monopoly"] .p-card {
  background: linear-gradient(180deg, #f8fcf9 0%, #eaf5ec 100%);
  border: 2px solid #122117;
  outline: 1.5px solid #15803d;
  outline-offset: -6px;
  border-radius: 8px;
  box-shadow: 4px 4px 0 rgba(18, 33, 23, 0.2);
}
body[data-game="monopoly"] .p-h1 { text-transform: uppercase; letter-spacing: 0.04em; color: #122117; }
body[data-game="monopoly"] .p-btn { border: 2px solid #122117; border-radius: 6px; box-shadow: 2px 2px 0 #122117; }
body[data-game="monopoly"] .p-btn-primary { background: #15803d; color: #ffffff; }
body[data-game="monopoly"] .p-btn-ghost,
body[data-game="monopoly"] .p-btn-sec { background: #ffffff; color: #122117; }
body[data-game="monopoly"] .p-input { background: #ffffff; border: 2px solid #122117; border-radius: 6px; }
body[data-game="monopoly"] .pr-chat-log { background: #e8f5eb; border: 2px solid #15803d; border-radius: 6px; }
`,
  },

  /* ── 17. AVALON: Средневековый Круглый Стол (замковый камень + мерцающие факелы + геральдическое золото + Cinzel) ── */
  avalon: {
    label: '🛡️ Средневековый Круглый Стол',
    themeColor: '#16110c',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Cinzel:wght@600;700;800', 'Cormorant+Garamond:wght@600;700']),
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
  --line: rgba(217, 164, 65, 0.36);
  --panel: rgba(28, 22, 16, 0.92);
  --display: 'Cinzel', 'Cormorant Garamond', Georgia, serif;
}
body[data-game="avalon"] .pr-bg {
  background:
    repeating-linear-gradient(0deg, rgba(255, 225, 175, 0.025) 0 1px, transparent 1px 42px),
    repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.22) 0 2px, transparent 2px 84px),
    radial-gradient(65% 55% at 50% 40%, #241b13 0%, #110d09 100%);
}
.av-torch {
  position: absolute; top: 10%; width: 32vw; height: 76vh; border-radius: 50%;
  filter: blur(42px);
  background: radial-gradient(circle, rgba(245, 158, 11, 0.28), rgba(180, 83, 9, 0.1) 52%, transparent 72%);
  animation: avFlicker 3.2s ease-in-out infinite alternate;
}
.av-t-l { left: -14vw; }
.av-t-r { right: -14vw; animation-delay: 1.4s; }
.av-crest {
  position: absolute; left: 50%; top: 54%; transform: translate(-50%, -50%);
  width: min(360px, 70vw); height: min(360px, 70vw); opacity: 0.09;
}
@keyframes avFlicker {
  0% { opacity: 0.55; transform: scale(0.96); }
  50% { opacity: 0.9; transform: scale(1.04); }
  100% { opacity: 0.72; transform: scale(0.99); }
}
body[data-game="avalon"] .pr-top {
  background: linear-gradient(180deg, #241a11, #17110b);
  border-bottom: 2px solid #d9a441;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.55);
}
body[data-game="avalon"] .pr-title-pill {
  background: rgba(217, 164, 65, 0.14); border: 1.5px solid #d9a441; color: #f6dca0;
  letter-spacing: 0.06em; font-size: 13px; border-radius: 6px;
}
body[data-game="avalon"] .p-card {
  background: linear-gradient(180deg, rgba(34, 26, 18, 0.94), rgba(21, 16, 11, 0.96));
  border: 1.5px solid rgba(217, 164, 65, 0.52);
  outline: 1px solid rgba(217, 164, 65, 0.2);
  outline-offset: -5px;
  border-radius: 10px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.62);
}
body[data-game="avalon"] .p-h1 { color: #f6dca0; letter-spacing: 0.04em; }
body[data-game="avalon"] .p-h2 { color: #e8c373; font-size: 17px; }
body[data-game="avalon"] .p-label { color: #cfa968; }
body[data-game="avalon"] .p-btn-primary {
  background: linear-gradient(135deg, #e5b856, #a8751d); color: #191107;
}
body[data-game="avalon"] .pr-chat-log { background: rgba(15, 11, 7, 0.85); border-color: rgba(217, 164, 65, 0.28); }
body[data-game="avalon"] .pr-modal { background: #1e1710; border-color: #d9a441; }
`,
  },

  /* ── 18. WHOAMI: Пробковая Доска со Стикерами (СВЕТЛАЯ ТЕМА: текстура пробки + жёлтые стикеры + красные кнопки-гвоздики) ── */
  whoami: {
    label: '🏷️ Пробковая Доска со Стикерами',
    themeColor: '#6b4423',
    colorScheme: 'light',
    fontLink: buildFontLink(['Balsamiq+Sans:wght@400;700', 'Caveat:wght@700']),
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
  --line: rgba(107, 68, 35, 0.28);
  --panel: #fff8dc;
  --display: 'Balsamiq Sans', 'Inter', sans-serif;
  --body: 'Balsamiq Sans', 'Inter', sans-serif;
}
body[data-game="whoami"] .pr-bg {
  background:
    radial-gradient(circle at 20% 30%, rgba(160, 108, 52, 0.16) 1px, transparent 2px),
    radial-gradient(circle at 75% 65%, rgba(92, 54, 18, 0.15) 1.5px, transparent 2.5px),
    radial-gradient(circle at 45% 80%, rgba(255, 240, 200, 0.26) 1px, transparent 2px),
    linear-gradient(160deg, #edd8b7 0%, #dfc295 55%, #d6b582 100%);
  background-size: 16px 16px, 22px 22px, 13px 13px, 100% 100%;
}
.who-cork-grain {
  position: absolute; inset: 0;
  background-image: radial-gradient(rgba(82, 48, 16, 0.12) 1px, transparent 0);
  background-size: 9px 9px;
  opacity: 0.55;
}
.who-board-edge {
  position: absolute; inset: 0;
  box-shadow: inset 0 0 0 10px rgba(107, 68, 35, 0.35), inset 0 0 50px rgba(74, 42, 14, 0.28);
}
body[data-game="whoami"] .pr-top {
  background: linear-gradient(180deg, #7c4f28, #5c381a);
  border-bottom: 3px solid #3f240e;
  color: #fff8dc;
}
body[data-game="whoami"] .pr-title-pill {
  background: #fef08a; border: 1.5px solid #92400e; color: #261a0d;
  border-radius: 4px; box-shadow: 2px 3px 0 rgba(0, 0, 0, 0.28);
  transform: rotate(-1deg);
}
body[data-game="whoami"] .pr-code-pill,
body[data-game="whoami"] .pr-chip {
  background: rgba(255, 248, 220, 0.18); border-color: rgba(254, 240, 138, 0.5); color: #fff8dc;
}
body[data-game="whoami"] .p-card {
  position: relative;
  background: linear-gradient(180deg, #fffbe6 0%, #fef3b5 100%);
  border: 1.5px solid #d4b46a;
  border-radius: 4px 12px 12px 12px;
  box-shadow: 2px 7px 18px rgba(68, 40, 12, 0.24), 0 1px 0 rgba(255, 255, 255, 0.8) inset;
  padding-top: calc(clamp(14px, 2vw, 20px) + 6px);
}
body[data-game="whoami"] .p-card::before {
  content: '';
  position: absolute; top: 8px; left: 50%; transform: translateX(-50%);
  width: 13px; height: 13px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle at 35% 35%, #fca5a5, #dc2626 55%, #7f1d1d 100%);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.36);
}
body[data-game="whoami"] .pr-side .p-card {
  background: linear-gradient(180deg, #fffdf0 0%, #fdf2be 100%);
  padding-top: 24px !important;
}
body[data-game="whoami"] .p-btn-primary {
  background: #dc2626; color: #ffffff; border-radius: 8px; box-shadow: 0 3px 0 #7f1d1d;
}
body[data-game="whoami"] .p-input { background: #fffef7; border-color: #b58d47; }
body[data-game="whoami"] .pr-chat-log { background: #fffdf2; border-color: #cca963; }
/* Адаптация стикер-карточек WhoAmI к светлой пробковой доске */
body[data-game="whoami"] .who-card {
  background: #fffdf0; border: 1.5px solid #d4b46a; color: #261a0d;
  box-shadow: 2px 5px 12px rgba(74, 44, 16, 0.16);
}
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

  /* ── 19. ALIAS: Яркая Вечеринка (СВЕТЛАЯ ТЕМА: персиково-белый + коралл и бирюза + крупный таймер) ── */
  alias: {
    label: '🗣️ Яркая Вечеринка',
    themeColor: '#fff5eb',
    colorScheme: 'light',
    fontLink: buildFontLink(['Rubik:wght@600;700;800;900', 'Unbounded:wght@700;800']),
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
  --line: rgba(249, 115, 22, 0.28);
  --panel: #ffffff;
  --display: 'Unbounded', 'Rubik', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
}
body[data-game="alias"] .pr-bg {
  background:
    radial-gradient(60% 55% at 12% 10%, rgba(249, 115, 22, 0.16), transparent 60%),
    radial-gradient(55% 55% at 90% 85%, rgba(13, 148, 136, 0.14), transparent 60%),
    #fff5eb;
}
.als-confetti {
  position: absolute; inset: 0; width: 100%; height: 100%;
  animation: alsFloat 9s ease-in-out infinite alternate;
}
@keyframes alsFloat { from { transform: translateY(0); } to { transform: translateY(-14px); } }
body[data-game="alias"] .pr-top {
  background: rgba(255, 250, 245, 0.94);
  border-bottom: 3px solid #f97316;
}
body[data-game="alias"] .pr-title-pill {
  background: #f97316; border: 2px solid #c2410c; color: #ffffff;
  border-radius: 999px; box-shadow: 0 3px 0 #c2410c;
}
body[data-game="alias"] .pr-code-pill,
body[data-game="alias"] .pr-chip {
  background: #ffffff; border: 2px solid #0d9488; color: #115e59; border-radius: 999px;
}
body[data-game="alias"] .p-card:not(.als-podium) {
  background: #ffffff;
  border: 2.5px solid #fdba74;
  border-radius: 20px;
  box-shadow: 0 7px 0 rgba(249, 115, 22, 0.16), 0 12px 24px rgba(28, 25, 23, 0.06);
}
body[data-game="alias"] .als-podium.red {
  background: linear-gradient(135deg, #e11d48, #9f1239);
  border: 2.5px solid #fda4af;
  border-radius: 20px;
}
body[data-game="alias"] .als-podium.blue {
  background: linear-gradient(135deg, #0d9488, #115e59);
  border: 2.5px solid #5eead4;
  border-radius: 20px;
}
body[data-game="alias"] .pr-side .p-card {
  border-color: #5eead4;
  box-shadow: 0 7px 0 rgba(13, 148, 136, 0.14);
}
body[data-game="alias"] .p-timer {
  font-size: 16px; padding: 7px 16px; border-width: 2.5px;
  background: #fff7ed; border-color: #f97316; color: #9a3412;
  box-shadow: 0 4px 0 rgba(249, 115, 22, 0.22);
}
body[data-game="alias"] .p-btn-primary {
  background: linear-gradient(135deg, #f97316, #ea580c); color: #ffffff;
  box-shadow: 0 4px 0 #9a3412;
}
body[data-game="alias"] .p-seg button.active { background: #0d9488; color: #ffffff; }
body[data-game="alias"] .pr-chat-log { background: #fffaf5; border: 2px solid #fed7aa; }
/* Адаптация элементов Alias под яркий светлый фон */
body[data-game="alias"] .als-team-box.red { background: #fff1f2; border-color: #f43f5e; color: #1c1917; }
body[data-game="alias"] .als-team-box.blue { background: #f0fdfa; border-color: #0d9488; color: #1c1917; }
body[data-game="alias"] .als-sc-side.red { background: #ffe4e6; border-color: #f43f5e; color: #881337; }
body[data-game="alias"] .als-sc-side.blue { background: #ccfbf1; border-color: #0d9488; color: #134e4a; }
body[data-game="alias"] .als-bar { background: rgba(28, 25, 23, 0.12); }
body[data-game="alias"] .als-word-stage {
  background: linear-gradient(180deg, #ffffff, #fff7ed);
  border: 3px solid #f97316;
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

  /* ── 20. WORDLE: Газетный Минимализм NYT (СВЕТЛАЯ ТЕМА: газетная бумага #f7f6f1 + строгий чёрный + мастхед Playfair) ── */
  wordle: {
    label: '🟩 Газетный Минимализм NYT',
    themeColor: '#f7f6f1',
    colorScheme: 'light',
    fontLink: buildFontLink(['Playfair+Display:wght@700;800', 'PT+Serif:wght@400;700']),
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
  --line: #d4d3cc;
  --panel: #ffffff;
  --display: 'Playfair Display', Georgia, serif;
  --body: 'Inter', -apple-system, sans-serif;
}
body[data-game="wordle"] .pr-bg { background: #f7f6f1; }
.wrd-columns {
  position: absolute; inset: 0; max-width: 1460px; margin: 0 auto;
  background: repeating-linear-gradient(90deg, transparent 0 24.9%, rgba(17, 17, 17, 0.035) 24.9% 25%);
}
body[data-game="wordle"] .pr-top {
  background: #faf9f5;
  border-bottom: 2px solid #111111;
  box-shadow: 0 3px 0 #faf9f5, 0 4px 0 #111111;
  backdrop-filter: none;
}
body[data-game="wordle"] .pr-title-pill {
  background: transparent; border: none; color: #111111;
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 18px; font-weight: 800; letter-spacing: 0.02em; padding: 4px 6px;
}
body[data-game="wordle"] .pr-code-pill,
body[data-game="wordle"] .pr-chip {
  background: #ffffff; border: 1px solid #111111; color: #111111; border-radius: 4px;
}
body[data-game="wordle"] .p-card {
  background: #ffffff;
  border: 1px solid #d4d3cc;
  border-radius: 6px;
  box-shadow: none;
}
body[data-game="wordle"] .p-h1 { font-size: clamp(22px, 3vw, 30px); letter-spacing: -0.01em; color: #111111; }
body[data-game="wordle"] .p-btn { border-radius: 4px; }
body[data-game="wordle"] .p-btn-primary { background: #111111; color: #ffffff; box-shadow: none; }
body[data-game="wordle"] .p-btn-ghost,
body[data-game="wordle"] .p-btn-sec { background: #f7f6f1; border: 1px solid #111111; color: #111111; }
body[data-game="wordle"] .p-input { background: #ffffff; border: 1px solid #111111; border-radius: 4px; }
body[data-game="wordle"] .p-seg button { border-radius: 4px; border: 1px solid #d4d3cc; background: #f7f6f1; }
body[data-game="wordle"] .p-seg button.active { background: #111111; color: #ffffff; border-color: #111111; }
body[data-game="wordle"] .pr-chat-log { background: #faf9f5; border: 1px solid #d4d3cc; border-radius: 4px; }
body[data-game="wordle"] .pr-roster-item { border-radius: 4px; background: #faf9f5; border-color: #e5e4dd; }
/* Иконическая NYT Wordle сетка и клавиатура */
body[data-game="wordle"] .wrd-tile {
  border-radius: 3px; border: 2px solid #d3d6da; background: #ffffff; color: #111111;
  font-family: 'Inter', sans-serif;
}
body[data-game="wordle"] .wrd-tile.filled { border-color: #878a8c; color: #111111; }
body[data-game="wordle"] .wrd-tile.st-correct { background: #6aaa64; border-color: #6aaa64; color: #ffffff; box-shadow: none; }
body[data-game="wordle"] .wrd-tile.st-present { background: #c9b458; border-color: #c9b458; color: #ffffff; box-shadow: none; }
body[data-game="wordle"] .wrd-tile.st-absent { background: #787c7e; border-color: #787c7e; color: #ffffff; }
body[data-game="wordle"] .wrd-key {
  border-radius: 4px; border: none; background: #d3d6da; color: #111111;
}
body[data-game="wordle"] .wrd-key.st-correct { background: #6aaa64; color: #ffffff; }
body[data-game="wordle"] .wrd-key.st-present { background: #c9b458; color: #ffffff; }
body[data-game="wordle"] .wrd-key.st-absent { background: #787c7e; color: #ffffff; opacity: 1; }
body[data-game="wordle"] .wrd-opp-card { background: #faf9f5; border: 1px solid #d4d3cc; border-radius: 4px; }
body[data-game="wordle"] .wrd-opp-card.solved { background: #eef6ee; border-color: #6aaa64; }
body[data-game="wordle"] .wrd-mini-cell { background: #e2e2dc; }
body[data-game="wordle"] .wrd-mini-cell.st-correct { background: #6aaa64; }
body[data-game="wordle"] .wrd-mini-cell.st-present { background: #c9b458; }
body[data-game="wordle"] .wrd-mini-cell.st-absent { background: #787c7e; }
body[data-game="wordle"] .wrd-res-row { background: #faf9f5; border-color: #d4d3cc; }
body[data-game="wordle"] .wrd-secret-tile { background: #6aaa64; border-color: #538d4e; color: #ffffff; border-radius: 4px; box-shadow: none; }
`,
  },

  /* ── 21. BATTLESHIP: Сонар Подводной Лодки (вращающийся зелёный радар conic-gradient 6s + кольца сонара + фосфор) ── */
  battleship: {
    label: '🚢 Сонар Подводной Лодки',
    themeColor: '#021210',
    colorScheme: 'dark',
    fontLink: buildFontLink(['IBM+Plex+Mono:wght@500;700', 'Russo+One']),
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
  --line: rgba(52, 211, 153, 0.3);
  --panel: rgba(3, 25, 21, 0.88);
  --display: 'IBM Plex Mono', 'JetBrains Mono', monospace;
  --body: 'IBM Plex Mono', 'JetBrains Mono', monospace;
  --mono: 'IBM Plex Mono', 'JetBrains Mono', monospace;
}
body[data-game="battleship"] .pr-bg {
  background:
    radial-gradient(60% 60% at 50% 50%, rgba(16, 185, 129, 0.14), transparent 70%),
    #021210;
}
.shp-radar {
  position: absolute; left: 50%; top: 52%; transform: translate(-50%, -50%);
  width: min(820px, 110vmin); height: min(820px, 110vmin);
  border-radius: 50%; opacity: 0.5;
}
.shp-radar-sweep {
  position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(from 0deg, rgba(52, 211, 153, 0.42) 0deg, rgba(52, 211, 153, 0.08) 44deg, transparent 78deg);
  animation: shpRadarSpin 6s linear infinite;
}
.shp-radar-ring {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  border-radius: 50%; border: 1px solid rgba(52, 211, 153, 0.24);
}
.shp-radar-ring.r1 { width: 34%; height: 34%; }
.shp-radar-ring.r2 { width: 66%; height: 66%; }
.shp-radar-ring.r3 { width: 98%; height: 98%; border-style: dashed; }
.shp-radar-cross-h {
  position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(52, 211, 153, 0.2);
}
.shp-radar-cross-v {
  position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: rgba(52, 211, 153, 0.2);
}
@keyframes shpRadarSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
body[data-game="battleship"] .pr-top {
  background: rgba(2, 20, 17, 0.94);
  border-bottom: 1.5px solid #34d399;
}
body[data-game="battleship"] .pr-title-pill {
  background: rgba(52, 211, 153, 0.14); border: 1px solid #34d399; color: #a7f3d0;
  border-radius: 4px; text-transform: uppercase; letter-spacing: 0.06em;
}
body[data-game="battleship"] .p-card {
  background: rgba(3, 26, 22, 0.88);
  border: 1.5px solid rgba(52, 211, 153, 0.42);
  border-radius: 6px;
  box-shadow: 0 0 24px rgba(16, 185, 129, 0.12), inset 0 0 18px rgba(52, 211, 153, 0.05);
}
body[data-game="battleship"] .p-btn { border-radius: 4px; text-transform: uppercase; }
body[data-game="battleship"] .p-btn-primary { background: #34d399; color: #021210; }
body[data-game="battleship"] .p-input { background: #021512; border-color: rgba(52, 211, 153, 0.45); border-radius: 4px; }
body[data-game="battleship"] .pr-chat-log { background: #021410; border-color: rgba(52, 211, 153, 0.3); border-radius: 4px; }
body[data-game="battleship"] .shp-hdr { color: #34d399; }
body[data-game="battleship"] .shp-cell {
  border-color: rgba(52, 211, 153, 0.28);
  background: linear-gradient(180deg, #042721, #021814);
}
body[data-game="battleship"] .shp-cell.ship {
  background: linear-gradient(135deg, #34d399, #059669); border-color: #a7f3d0;
}
body[data-game="battleship"] .pr-modal { background: #031c17; border-color: #34d399; border-radius: 6px; }
`,
  },

  /* ── 22. DUB: Киностудия Озвучки ON AIR (35mm перфорация киноплёнки + пульсирующий ON AIR + тёплый студийный свет) ── */
  dub: {
    label: '🎬 Киностудия Озвучки ON AIR',
    themeColor: '#120c10',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Oswald:wght@600;700']),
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
  --line: rgba(245, 158, 11, 0.28);
  --panel: rgba(28, 19, 24, 0.92);
  --display: 'Oswald', 'Inter', sans-serif;
}
body[data-game="dub"] .pr-bg {
  background:
    radial-gradient(55% 45% at 88% 8%, rgba(245, 158, 11, 0.2), transparent 62%),
    radial-gradient(50% 45% at 12% 85%, rgba(239, 68, 68, 0.16), transparent 65%),
    #120c10;
}
.dub-film-top, .dub-film-bot {
  position: absolute; left: 0; right: 0; height: 14px; opacity: 0.45;
  background:
    repeating-linear-gradient(90deg, #090608 0 12px, #2e2329 12px 24px, #090608 24px 36px);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.dub-film-top { top: 0; }
.dub-film-bot { bottom: 0; }
.dub-rim {
  position: absolute; top: 0; right: 0; width: 45vw; height: 45vh;
  background: radial-gradient(circle at 100% 0%, rgba(251, 191, 36, 0.2), transparent 68%);
}
.dub-wave {
  position: absolute; left: 0; right: 0; bottom: 26px; width: 100%; height: 64px; opacity: 0.7;
}
body[data-game="dub"] .pr-top {
  background: rgba(18, 12, 16, 0.94);
  border-bottom: 2px solid rgba(239, 68, 68, 0.55);
}
body[data-game="dub"] .pr-title-pill {
  background: rgba(245, 158, 11, 0.12); border: 1.5px solid rgba(245, 158, 11, 0.48);
  color: #fef3c7; font-size: 14px; letter-spacing: 0.06em; text-transform: uppercase;
}
body[data-game="dub"] .pr-title-pill::after {
  content: '● ON AIR';
  margin-left: 8px; padding: 2px 7px; border-radius: 4px;
  background: #dc2626; color: #ffffff;
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.1em;
  box-shadow: 0 0 14px rgba(239, 68, 68, 0.85);
  animation: dubOnAir 1.3s ease-in-out infinite alternate;
}
@keyframes dubOnAir { from { opacity: 0.65; box-shadow: 0 0 6px rgba(239, 68, 68, 0.5); } to { opacity: 1; box-shadow: 0 0 18px rgba(239, 68, 68, 0.95); } }
body[data-game="dub"] .p-card {
  background: linear-gradient(180deg, rgba(33, 22, 28, 0.94), rgba(20, 13, 17, 0.96));
  border: 1.5px solid rgba(245, 158, 11, 0.34);
  box-shadow: inset 0 1px 0 rgba(251, 191, 36, 0.35), 0 14px 36px rgba(0, 0, 0, 0.55);
}
body[data-game="dub"] .p-h1 { text-transform: uppercase; letter-spacing: 0.03em; color: #fef3c7; }
body[data-game="dub"] .p-btn-primary {
  background: linear-gradient(135deg, #ef4444, #b91c1c); color: #ffffff;
  box-shadow: 0 0 18px rgba(239, 68, 68, 0.4);
}
body[data-game="dub"] .pr-chat-log { background: rgba(12, 7, 10, 0.84); border-color: rgba(245, 158, 11, 0.24); }
body[data-game="dub"] .pr-modal { background: #1c1318; border-color: #ef4444; }
`,
  },

  /* ── 23. MEME: Мем-Фабрика TikTok Studio (обсидиан + кислотный лайм #a3e635 и хот-пинк #f43f5e + стикер-тени 4px) ── */
  meme: {
    label: '😂 Мем-Фабрика TikTok Studio',
    themeColor: '#101015',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Rubik:wght@600;700;800;900', 'Unbounded:wght@700;800']),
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
  --line: rgba(163, 230, 53, 0.45);
  --panel: #171720;
  --display: 'Unbounded', 'Rubik', sans-serif;
  --body: 'Rubik', 'Inter', sans-serif;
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
.mem-sticker {
  position: absolute; padding: 6px 14px; font-family: 'Unbounded', sans-serif;
  font-size: 14px; font-weight: 800; border-radius: 10px; opacity: 0.18;
}
.mem-s1 { left: 24px; bottom: 26px; background: #a3e635; color: #101015; transform: rotate(-8deg); box-shadow: 4px 4px 0 #f43f5e; }
.mem-s2 { right: 24px; bottom: 28px; background: #f43f5e; color: #fff; transform: rotate(7deg); box-shadow: 4px 4px 0 #a3e635; }
body[data-game="meme"] .pr-top {
  background: #101015;
  border: 0;
  border-bottom: 3px solid transparent;
  border-image: linear-gradient(90deg, #a3e635, #f43f5e, #22d3ee) 1;
  backdrop-filter: none;
}
body[data-game="meme"] .pr-title-pill {
  background: #a3e635; color: #09090b; border: 2px solid #09090b;
  box-shadow: 3px 3px 0 #f43f5e; border-radius: 10px;
}
body[data-game="meme"] .p-card {
  background: #181822;
  border: 2.5px solid #a3e635;
  border-radius: 14px;
  box-shadow: 4px 4px 0 #f43f5e;
  backdrop-filter: none;
}
body[data-game="meme"] .pr-side .p-card {
  border-color: #f43f5e;
  box-shadow: 4px 4px 0 #a3e635;
}
body[data-game="meme"] .p-btn { border-radius: 10px; border: 2px solid #09090b; box-shadow: 3px 3px 0 #09090b; }
body[data-game="meme"] .p-btn-primary { background: #a3e635; color: #09090b; box-shadow: 3px 3px 0 #f43f5e; }
body[data-game="meme"] .p-input { background: #0e0e14; border: 2px solid #3f3f52; }
body[data-game="meme"] .pr-chat-log { background: #0d0d13; border: 2px solid #2e2e3f; }
body[data-game="meme"] .pr-modal { background: #181822; border: 2.5px solid #a3e635; box-shadow: 6px 6px 0 #f43f5e; }
`,
  },

  /* ── 24. IMPOSTER: Комната Допроса (холодная сталь + конус флуоресцентной лампы + CLASSIFIED + отпечаток пальца) ── */
  imposter: {
    label: '🤫 Комната Допроса',
    themeColor: '#0a0f16',
    colorScheme: 'dark',
    fontLink: buildFontLink(['IBM+Plex+Mono:wght@500;700', 'Oswald:wght@600;700']),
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
  --line: rgba(148, 163, 184, 0.24);
  --panel: rgba(16, 23, 34, 0.92);
  --display: 'Oswald', 'IBM Plex Mono', sans-serif;
  --mono: 'IBM Plex Mono', 'JetBrains Mono', monospace;
}
body[data-game="imposter"] .pr-bg {
  background:
    radial-gradient(50% 45% at 50% 0%, rgba(226, 232, 240, 0.14), transparent 62%),
    linear-gradient(180deg, #0d141e 0%, #070b10 100%);
}
.imp-lamp-cone {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%);
  width: min(860px, 110vw); height: 78vh;
  background: linear-gradient(to bottom, rgba(226, 232, 240, 0.18), rgba(148, 163, 184, 0.05) 55%, transparent);
  clip-path: polygon(38% 0%, 62% 0%, 100% 100%, 0% 100%);
  animation: impBuzz 6s ease-in-out infinite;
}
.imp-print {
  position: absolute; right: 24px; bottom: 20px; width: 170px; height: 170px;
}
@keyframes impBuzz {
  0%, 92%, 100% { opacity: 0.9; }
  94% { opacity: 0.55; }
  96% { opacity: 0.95; }
  98% { opacity: 0.65; }
}
body[data-game="imposter"] .pr-top {
  background: rgba(10, 15, 22, 0.95);
  border-bottom: 1.5px solid rgba(148, 163, 184, 0.3);
}
body[data-game="imposter"] .pr-title-pill {
  background: rgba(148, 163, 184, 0.1); border: 1px solid rgba(148, 163, 184, 0.42);
  border-radius: 4px; text-transform: uppercase; letter-spacing: 0.08em; font-size: 13px;
}
body[data-game="imposter"] .pr-title-pill::after {
  content: 'CLASSIFIED';
  margin-left: 8px; padding: 2px 6px; border-radius: 3px;
  background: #dc2626; color: #fff;
  font-family: var(--mono); font-size: 9px; font-weight: 800; letter-spacing: 0.12em;
}
body[data-game="imposter"] .p-card {
  position: relative;
  background: linear-gradient(180deg, rgba(19, 27, 40, 0.94), rgba(11, 16, 24, 0.96));
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-top: 3px solid #dc2626;
  border-radius: 6px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.58);
}
body[data-game="imposter"] .p-h1 { text-transform: uppercase; letter-spacing: 0.04em; }
body[data-game="imposter"] .p-btn { border-radius: 4px; }
body[data-game="imposter"] .p-btn-primary { background: #dc2626; color: #ffffff; }
body[data-game="imposter"] .p-input { background: #080c12; border-color: rgba(148, 163, 184, 0.34); border-radius: 4px; }
body[data-game="imposter"] .pr-chat-log { background: #070b10; border-color: rgba(148, 163, 184, 0.22); border-radius: 4px; }
body[data-game="imposter"] .pr-modal { background: #101722; border-color: #dc2626; border-radius: 6px; }
`,
  },

  /* ── 25. TIERLIST: Киберспортивная Студия Споров (арена-сланец + радужная полоса S-F + металлические рамы) ── */
  tierlist: {
    label: '🏆 Киберспортивная Студия Споров',
    themeColor: '#0d0f18',
    colorScheme: 'dark',
    fontLink: buildFontLink(['Orbitron:wght@700;800', 'Russo+One']),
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
  --line: rgba(148, 163, 184, 0.28);
  --panel: rgba(20, 24, 38, 0.92);
  --display: 'Orbitron', 'Russo One', sans-serif;
}
body[data-game="tierlist"] .pr-bg {
  background:
    radial-gradient(60% 45% at 20% 10%, rgba(255, 77, 109, 0.14), transparent 60%),
    radial-gradient(60% 45% at 85% 90%, rgba(56, 189, 248, 0.16), transparent 60%),
    linear-gradient(180deg, #101320 0%, #090b12 100%);
}
.tl-spectrum-rail {
  position: absolute; left: 0; top: 56px; bottom: 0; width: 5px;
  background: linear-gradient(180deg, #ff4d6d 0%, #fb923c 20%, #facc15 40%, #4ade80 60%, #38bdf8 80%, #a855f7 100%);
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.45);
}
.tl-arena-glow {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%);
  width: 820px; height: 220px;
  background: radial-gradient(ellipse at 50% 0%, rgba(56, 189, 248, 0.16), transparent 72%);
}
.tl-hex-mesh {
  position: absolute; inset: 0; opacity: 0.08;
  background-image:
    linear-gradient(30deg, rgba(148, 163, 184, 0.5) 1px, transparent 1px),
    linear-gradient(150deg, rgba(148, 163, 184, 0.5) 1px, transparent 1px);
  background-size: 36px 22px;
}
body[data-game="tierlist"] .pr-top {
  background:
    linear-gradient(180deg, #ff4d6d 0%, #fb923c 20%, #facc15 40%, #4ade80 60%, #38bdf8 80%, #a855f7 100%) left / 6px 100% no-repeat,
    linear-gradient(180deg, #161a28, #0e111b);
  padding-left: calc(clamp(12px, 2.4vw, 26px) + 6px);
  border-bottom: 1.5px solid rgba(148, 163, 184, 0.34);
  box-shadow: 0 2px 0 rgba(255, 77, 109, 0.16);
}
body[data-game="tierlist"] .pr-title-pill {
  background: linear-gradient(90deg, rgba(255, 77, 109, 0.22), rgba(250, 204, 21, 0.16), rgba(56, 189, 248, 0.22));
  border: 1.5px solid rgba(250, 204, 21, 0.55); color: #ffffff;
  border-radius: 6px; letter-spacing: 0.04em;
}
body[data-game="tierlist"] .p-card {
  background: linear-gradient(180deg, rgba(25, 30, 48, 0.94), rgba(14, 17, 29, 0.96));
  border: 1.5px solid rgba(148, 163, 184, 0.34);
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
};

export function getGameTheme(gameId: PartyGameId): GameThemeSpec {
  return GAME_THEMES[gameId];
}
