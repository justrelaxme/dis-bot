import { escape } from '../render.js';

const FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const AI_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#09090c"/><rect x="2.5" y="2.5" width="27" height="27" rx="6" fill="none" stroke="#ffdb4d" stroke-opacity="0.35" stroke-width="1.5"/><path d="M16 6l2.4 6.6L25 15l-6.6 2.4L16 24l-2.4-6.6L7 15l6.6-2.4L16 6z" fill="#ffdb4d"/></svg>',
)}`;

function svgIcon(paths: string, size = 16, cls = 'ai-ico'): string {
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  spark: svgIcon(
    '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    16,
  ),
  sparkLg: svgIcon(
    '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
    24,
  ),
  arrowLeft: svgIcon('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>', 14),
  plus: svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 15),
  send: svgIcon('<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>', 16),
  menu: svgIcon('<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>', 18),
  close: svgIcon('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 16),
  hash: svgIcon('<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>', 14),
  refresh: svgIcon('<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>', 13),
  settings: svgIcon(
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    13,
  ),
  mic: svgIcon('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>', 16),
  users: svgIcon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a3.5 3.5 0 0 1 0 6.75"/>', 16),
  radio: svgIcon('<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/>', 16),
  code: svgIcon('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 16),
  sliders: svgIcon('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>', 14),
  search: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 13),
};

const AI_PAGE_STYLE = `
:root {
  --bg: #09090c;
  --surface: #121216;
  --surface-2: #18181f;
  --surface-3: #1f1f28;
  --line: rgba(255, 255, 255, 0.08);
  --line-hi: rgba(255, 255, 255, 0.16);
  --ink: #ffffff;
  --ink-2: #b4b4c0;
  --muted: #7b7b8a;
  --gold: #ffdb4d;
  --gold-hi: #ffe67a;
  --gold-soft: rgba(255, 219, 77, 0.12);
  --gold-line: rgba(255, 219, 77, 0.32);
  --ok: #34d399;
  --ok-soft: rgba(52, 211, 153, 0.13);
  --warn: #fb7185;
  --warn-soft: rgba(251, 113, 133, 0.13);
  --font: 'Manrope', 'Inter', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font);
  font-size: 14px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
}
a { color: inherit; text-decoration: none; }
button, input, textarea, select { font: inherit; color: inherit; }
.ai-ico { display: inline-block; flex: 0 0 auto; vertical-align: middle; }

.ai-app {
  display: grid;
  grid-template-columns: 268px minmax(0, 1fr);
  height: 100dvh;
  width: 100%;
  background:
    radial-gradient(48% 36% at 82% 6%, rgba(255, 219, 77, 0.05), transparent 70%),
    var(--bg);
}

/* ── Sidebar ── */
.ai-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 12px;
  background: var(--surface);
  border-right: 1px solid var(--line);
  min-height: 0;
  z-index: 30;
}
.ai-brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 4px;
}
.ai-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}
.ai-brand-mark {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
  flex: 0 0 auto;
}
.ai-brand-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
.ai-model-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
  font-size: 11px;
  font-family: var(--mono);
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 185px;
}
.ai-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--gold);
  box-shadow: 0 0 8px rgba(255, 219, 77, 0.65);
  flex: 0 0 auto;
}
.ai-dot.ok {
  background: var(--ok);
  box-shadow: 0 0 8px rgba(52, 211, 153, 0.65);
}
.ai-back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--line);
  transition: border-color 0.16s, color 0.16s, background 0.16s;
}
.ai-back-link:hover {
  color: var(--ink);
  border-color: var(--line-hi);
  background: rgba(255, 255, 255, 0.06);
}
.ai-new-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid var(--gold-line);
  background: var(--gold);
  color: #09090c;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s, transform 0.12s;
}
.ai-new-btn:hover { background: var(--gold-hi); }
.ai-new-btn:active { transform: translateY(1px); }

.ai-side-sec-lbl {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--muted);
  padding: 0 4px;
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ai-chats-wrap {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.ai-chats {
  flex: 1 1 auto;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-right: 2px;
}
.ai-chats::-webkit-scrollbar,
.ai-feed::-webkit-scrollbar { width: 5px; }
.ai-chats::-webkit-scrollbar-thumb,
.ai-feed::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.12);
  border-radius: 999px;
}
.ai-chat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 8px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid transparent;
  color: var(--ink-2);
  transition: background 0.14s, color 0.14s, border-color 0.14s;
}
.ai-chat-item:hover {
  background: rgba(255, 255, 255, 0.04);
  color: var(--ink);
}
.ai-chat-item.active {
  background: var(--surface-2);
  border-color: var(--line-hi);
  color: var(--ink);
}
.ai-chat-name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}
.ai-chat-acts {
  display: flex;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.14s;
}
.ai-chat-item:hover .ai-chat-acts,
.ai-chat-item.active .ai-chat-acts { opacity: 1; }
.ai-icon-btn {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 0;
  background: transparent;
  color: var(--muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background 0.14s, color 0.14s;
}
.ai-icon-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--ink);
}

.ai-modes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.ai-mode-btn {
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.02);
  color: var(--ink-2);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  text-align: center;
  transition: all 0.15s;
}
.ai-mode-btn:hover {
  border-color: var(--line-hi);
  color: var(--ink);
}
.ai-mode-btn.active {
  background: var(--gold-soft);
  border-color: var(--gold-line);
  color: var(--gold);
  font-weight: 600;
}

.ai-discord-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.ai-select-row {
  display: flex;
  gap: 5px;
  align-items: center;
}
.ai-select {
  flex: 1 1 auto;
  min-width: 0;
  height: 34px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--surface-2);
  color: var(--ink);
  font-size: 12px;
  outline: none;
}
.ai-select:focus { border-color: var(--gold-line); }

.ai-key-hint {
  border: 1px solid var(--line);
  background: rgba(255, 219, 77, 0.04);
  border-radius: 9px;
  padding: 7px 9px;
  font-size: 11.5px;
  color: var(--ink-2);
}
.ai-key-hint[hidden] { display: none; }
.ai-key-hint summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--gold);
  font-weight: 600;
}
.ai-key-hint summary::-webkit-details-marker { display: none; }
.ai-key-hint p {
  margin: 6px 0 0;
  color: var(--muted);
  line-height: 1.45;
}
.ai-key-hint code {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--ink);
  background: rgba(255, 255, 255, 0.07);
  padding: 1px 4px;
  border-radius: 4px;
}

/* ── Main Column ── */
.ai-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  position: relative;
}
.ai-topbar {
  height: 54px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 20px;
  border-bottom: 1px solid var(--line);
  background: rgba(9, 9, 12, 0.8);
  backdrop-filter: blur(12px);
}
.ai-topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.ai-menu-btn {
  display: none;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink);
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.ai-chat-heading {
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ai-topbar-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}
.ai-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  font-size: 11.5px;
  color: var(--ink-2);
  font-family: var(--mono);
}

.ai-feed {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 24px 20px 18px;
}
.ai-feed-inner {
  max-width: 820px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ── Welcome Empty State ── */
.ai-welcome {
  padding: 44px 0 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.ai-welcome-mark {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  display: grid;
  place-items: center;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
  margin-bottom: 16px;
}
.ai-welcome h1 {
  margin: 0 0 8px;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.ai-welcome p {
  margin: 0 0 28px;
  max-width: 520px;
  color: var(--ink-2);
  font-size: 14px;
}
.ai-starters {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  text-align: left;
}
.ai-starter {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 14px 15px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
  cursor: pointer;
  transition: border-color 0.16s, background 0.16s, transform 0.14s;
}
.ai-starter:hover {
  border-color: var(--gold-line);
  background: var(--surface-2);
  transform: translateY(-1px);
}
.ai-starter-ico {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.04);
  color: var(--gold);
  flex: 0 0 auto;
}
.ai-starter-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.35;
}
.ai-starter-sub {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 3px;
}

/* ── Messages ── */
.ai-msg {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ai-msg.user { align-items: flex-end; }
.ai-msg.assistant { align-items: flex-start; }
.ai-bubble {
  max-width: min(100%, 680px);
  padding: 12px 15px;
  border-radius: 14px;
  word-wrap: break-word;
  overflow-wrap: anywhere;
}
.ai-msg.user .ai-bubble {
  background: var(--surface-2);
  border: 1px solid var(--line-hi);
  border-bottom-right-radius: 4px;
  color: var(--ink);
}
.ai-msg.assistant .ai-bubble {
  background: var(--surface);
  border: 1px solid var(--line);
  border-bottom-left-radius: 4px;
  color: var(--ink);
  width: 100%;
  max-width: 100%;
}
.ai-msg-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: var(--muted);
  padding: 0 2px;
}
.ai-md p { margin: 0 0 9px; }
.ai-md p:last-child { margin-bottom: 0; }
.ai-md h1, .ai-md h2, .ai-md h3 {
  margin: 12px 0 6px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.ai-md h1 { font-size: 17px; }
.ai-md h2 { font-size: 15.5px; }
.ai-md h3 { font-size: 14.5px; }
.ai-md ul, .ai-md ol { margin: 6px 0 10px 18px; padding: 0; }
.ai-md li { margin: 3px 0; }
.ai-md a { color: var(--gold); text-decoration: underline; text-underline-offset: 2px; }
.ai-md code {
  font-family: var(--mono);
  font-size: 12.5px;
  padding: 1px 5px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.08);
  color: #f4f4f6;
}
.ai-code-wrap {
  margin: 10px 0;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: #0c0c10;
  overflow: hidden;
}
.ai-code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border-bottom: 1px solid var(--line);
  font-family: var(--mono);
  font-size: 11px;
  color: var(--muted);
}
.ai-code-copy {
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.04);
  color: var(--ink-2);
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  cursor: pointer;
}
.ai-code-copy:hover { color: var(--ink); border-color: var(--line-hi); }
.ai-code-wrap pre {
  margin: 0;
  padding: 12px;
  overflow-x: auto;
  font-family: var(--mono);
  font-size: 12.5px;
  line-height: 1.5;
}
.ai-code-wrap pre code { background: transparent; padding: 0; }

/* ── Action Cards ── */
.ai-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.ai-card {
  border: 1px solid var(--line-hi);
  background: var(--surface-2);
  border-radius: 12px;
  padding: 13px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ai-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.ai-card-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}
.ai-card-sub {
  font-size: 12px;
  color: var(--ink-2);
}
.ai-code-pill {
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 7px;
  background: var(--gold-soft);
  border: 1px solid var(--gold-line);
  color: var(--gold);
  letter-spacing: 0.04em;
}
.ai-card-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  align-items: center;
}
.ai-btn-gold {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 8px;
  border: 1px solid var(--gold);
  background: var(--gold);
  color: #09090c;
  font-weight: 700;
  font-size: 12.5px;
  cursor: pointer;
  transition: background 0.14s;
}
.ai-btn-gold:hover { background: var(--gold-hi); }
.ai-btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 11px;
  border-radius: 8px;
  border: 1px solid var(--line-hi);
  background: rgba(255, 255, 255, 0.03);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.14s, background 0.14s;
}
.ai-btn-ghost:hover { background: rgba(255, 255, 255, 0.07); border-color: rgba(255, 255, 255, 0.28); }
.ai-btn-ghost:disabled { opacity: 0.55; cursor: default; }
.ai-status-ok {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 8px;
  background: var(--ok-soft);
  border: 1px solid rgba(52, 211, 153, 0.3);
  color: var(--ok);
  font-size: 12px;
  font-weight: 600;
}
.ai-status-warn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 8px;
  background: var(--warn-soft);
  border: 1px solid rgba(251, 113, 133, 0.3);
  color: var(--warn);
  font-size: 12px;
}

.ai-list-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.ai-mini-card {
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.02);
  border-radius: 10px;
  padding: 10px 11px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ai-mini-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ai-mini-title { font-size: 13px; font-weight: 700; }
.ai-mini-tag { font-size: 11px; color: var(--muted); font-family: var(--mono); }
.ai-mini-desc { font-size: 12px; color: var(--ink-2); line-height: 1.4; }

.ai-track-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 9px;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.02);
  transition: border-color 0.14s, background 0.14s;
}
.ai-track-row:hover { border-color: var(--gold-line); background: rgba(255, 255, 255, 0.05); }
.ai-track-art {
  width: 36px;
  height: 36px;
  border-radius: 7px;
  object-fit: cover;
  background: var(--surface-3);
  flex: 0 0 auto;
}
.ai-track-meta { flex: 1 1 auto; min-width: 0; }
.ai-track-title { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ai-track-artist { font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ai-track-dur { font-family: var(--mono); font-size: 11px; color: var(--muted); }

/* ── Typing Dots ── */
.ai-typing {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
}
.ai-typing span {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--gold);
  animation: aiPulse 1.1s infinite ease-in-out;
}
.ai-typing span:nth-child(2) { animation-delay: 0.18s; }
.ai-typing span:nth-child(3) { animation-delay: 0.36s; }
@keyframes aiPulse {
  0%, 80%, 100% { opacity: 0.25; transform: scale(0.85); }
  40% { opacity: 1; transform: scale(1.1); }
}

/* ── Composer ── */
.ai-composer-dock {
  flex: 0 0 auto;
  padding: 10px 20px 16px;
  border-top: 1px solid var(--line);
  background: rgba(9, 9, 12, 0.92);
}
.ai-composer-inner {
  max-width: 820px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ai-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ai-chip {
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-2);
  font-size: 12px;
  cursor: pointer;
  transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.ai-chip:hover {
  border-color: var(--gold-line);
  color: var(--gold);
  background: var(--gold-soft);
}
.ai-input-box {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 8px 10px 8px 14px;
  border-radius: 14px;
  border: 1px solid var(--line-hi);
  background: var(--surface);
  transition: border-color 0.15s;
}
.ai-input-box:focus-within { border-color: var(--gold-line); }
.ai-input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  outline: none;
  resize: none;
  min-height: 24px;
  max-height: 160px;
  line-height: 1.5;
  color: var(--ink);
  font-size: 14px;
  padding: 4px 0;
}
.ai-input::placeholder { color: var(--muted); }
.ai-send-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 0;
  background: var(--gold);
  color: #09090c;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex: 0 0 auto;
  transition: background 0.14s, opacity 0.14s;
}
.ai-send-btn:hover { background: var(--gold-hi); }
.ai-send-btn:disabled { opacity: 0.4; cursor: default; }

.ai-scrim {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.62);
  z-index: 25;
}
@media (max-width: 860px) {
  .ai-app { grid-template-columns: minmax(0, 1fr); }
  .ai-side {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 276px;
    transform: translateX(-100%);
    transition: transform 0.2s ease;
  }
  .ai-side.open { transform: translateX(0); }
  .ai-scrim.open { display: block; }
  .ai-menu-btn { display: inline-flex; }
  .ai-starters, .ai-list-grid { grid-template-columns: minmax(0, 1fr); }
  .ai-topbar { padding: 0 12px; }
  .ai-feed { padding: 16px 12px; }
  .ai-composer-dock { padding: 8px 12px 12px; }
}
`;

const AI_PAGE_CLIENT_SCRIPT = String.raw`(function () {
  'use strict';

  var STORAGE_KEY = 'giga_ai_state_v1';
  var CHANNEL_KEY = 'giga_ai_discord_channel';
  var PENDING_STUDIO_KEY = 'giga_ai_pending_studio_cmd';

  var MODE_LABELS = {
    assistant: 'Универсальный',
    party: 'Пати-менеджер',
    coder: 'Кодер',
    editor: 'Редактор'
  };

  var STUDIO_DATIVE = {
    photo: 'Фоторедакторе',
    docs: 'Документах',
    thumb: 'Превью-студии',
    video: 'Видеомонтаже',
    audio: 'Аудиостудии'
  };

  function el(id) { return document.getElementById(id); }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    var s = String(url || '').trim();
    if (/^https?:\/\//i.test(s) || (s.charAt(0) === '/' && s.charAt(1) !== '/')) {
      return s;
    }
    return '#';
  }

  function formatDur(sec) {
    var n = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(n / 60);
    var s = n % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function genId() {
    return 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function normalizePath(p) {
    var clean = String(p || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
    return clean || '/';
  }

  window.GIGA_AI_APPLY_STUDIO_CMD = function (card) {
    if (!card || !card.tool || !card.command) return false;
    var targetUrl = card.url || ('/studio/' + card.tool);
    if (
      normalizePath(window.location.pathname) === normalizePath(targetUrl) &&
      typeof window.GIGA_AI_STUDIO_BRIDGE === 'function'
    ) {
      try {
        window.GIGA_AI_STUDIO_BRIDGE(card.tool, card.command);
        return true;
      } catch (e) {
        return false;
      }
    }
    try {
      sessionStorage.setItem(
        PENDING_STUDIO_KEY,
        JSON.stringify({ tool: card.tool, command: card.command, ts: Date.now() })
      );
    } catch (e) {}
    window.location.href = targetUrl;
    return false;
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.chats) && parsed.chats.length > 0) {
          return {
            chats: parsed.chats.slice(0, 24),
            activeChatId: parsed.activeChatId || parsed.chats[0].id,
            mode: MODE_LABELS[parsed.mode] ? parsed.mode : 'assistant'
          };
        }
      }
    } catch (e) {}
    var first = { id: genId(), title: 'Новый чат', messages: [], updatedAt: Date.now() };
    return { chats: [first], activeChatId: first.id, mode: 'assistant' };
  }

  var state = loadState();
  var busy = false;
  var selectedChannelId = '';
  try { selectedChannelId = localStorage.getItem(CHANNEL_KEY) || ''; } catch (e) {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        chats: state.chats.slice(0, 24),
        activeChatId: state.activeChatId,
        mode: state.mode
      }));
    } catch (e) {}
  }

  function getActiveChat() {
    for (var i = 0; i < state.chats.length; i++) {
      if (state.chats[i].id === state.activeChatId) return state.chats[i];
    }
    var fallback = state.chats[0];
    if (!fallback) {
      fallback = { id: genId(), title: 'Новый чат', messages: [], updatedAt: Date.now() };
      state.chats.unshift(fallback);
    }
    state.activeChatId = fallback.id;
    return fallback;
  }

  function inlineMd(text) {
    var out = escHtml(text);
    out = out.replace(/\x60([^\x60]+)\x60/g, '<code>$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, function (_m, lbl, href) {
      var target = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a href="' + escHtml(safeHref(href)) + '"' + target + '>' + lbl + '</a>';
    });
    return out;
  }

  function renderMarkdown(raw) {
    var src = String(raw || '').replace(/\r\n/g, '\n');
    var blocks = [];
    var fenced = src.replace(/\x60\x60\x60([a-zA-Z0-9_+-]*)\n([\s\S]*?)\x60\x60\x60/g, function (_m, lang, code) {
      var idx = blocks.length;
      blocks.push({ lang: lang || 'code', code: code.replace(/\n$/, '') });
      return '\n@@CODEBLOCK_' + idx + '@@\n';
    });

    var lines = fenced.split('\n');
    var html = [];
    var inUl = false;
    var inOl = false;

    function closeLists() {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (inOl) { html.push('</ol>'); inOl = false; }
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var trimmed = line.trim();
      if (!trimmed) {
        closeLists();
        continue;
      }
      var cbMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
      if (cbMatch) {
        closeLists();
        var blk = blocks[Number(cbMatch[1])];
        if (blk) {
          html.push(
            '<div class="ai-code-wrap"><div class="ai-code-head"><span>' +
              escHtml(blk.lang) +
              '</span><button type="button" class="ai-code-copy" data-copy-code="' +
              escHtml(blk.code) +
              '">Копировать</button></div><pre><code>' +
              escHtml(blk.code) +
              '</code></pre></div>'
          );
        }
        continue;
      }
      var hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        var lvl = hMatch[1].length;
        html.push('<h' + lvl + '>' + inlineMd(hMatch[2]) + '</h' + lvl + '>');
        continue;
      }
      var ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { html.push('</ol>'); inOl = false; }
        if (!inUl) { html.push('<ul>'); inUl = true; }
        html.push('<li>' + inlineMd(ulMatch[1]) + '</li>');
        continue;
      }
      var olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (inUl) { html.push('</ul>'); inUl = false; }
        if (!inOl) { html.push('<ol>'); inOl = true; }
        html.push('<li>' + inlineMd(olMatch[1]) + '</li>');
        continue;
      }
      closeLists();
      html.push('<p>' + inlineMd(trimmed) + '</p>');
    }
    closeLists();
    return '<div class="ai-md">' + html.join('') + '</div>';
  }

  function renderActionCards(actions, msgIdx) {
    if (!Array.isArray(actions) || actions.length === 0) return '';
    var parts = ['<div class="ai-actions">'];
    for (var i = 0; i < actions.length; i++) {
      var c = actions[i];
      if (!c || !c.kind) continue;
      if (c.kind === 'room_created') {
        var discordHtml = '';
        if (c.discordSent && c.discordChannelName) {
          discordHtml = '<span class="ai-status-ok">Отправлено в #' + escHtml(c.discordChannelName) + '</span>';
        } else {
          discordHtml =
            '<button type="button" class="ai-btn-ghost" data-discord-invite="1" data-msg-idx="' +
            msgIdx +
            '" data-act-idx="' +
            i +
            '">Скинуть в Discord</button>';
          if (c.discordError) {
            discordHtml += '<span class="ai-status-warn">' + escHtml(c.discordError) + '</span>';
          }
        }
        parts.push(
          '<div class="ai-card">' +
            '<div class="ai-card-head">' +
              '<div><div class="ai-card-title">' + escHtml(c.title) + '</div><div class="ai-card-sub">' + escHtml(c.url || c.relativeUrl) + '</div></div>' +
              '<span class="ai-code-pill">#' + escHtml(c.roomId) + '</span>' +
            '</div>' +
            '<div class="ai-card-btns">' +
              '<a class="ai-btn-gold" href="' + escHtml(safeHref(c.relativeUrl || c.url)) + '">Открыть комнату</a>' +
              '<button type="button" class="ai-btn-ghost" data-copy-url="' + escHtml(c.url || c.relativeUrl) + '">Копировать ссылку</button>' +
              discordHtml +
            '</div>' +
          '</div>'
        );
      } else if (c.kind === 'discord_sent') {
        parts.push(
          '<div class="ai-card">' +
            (c.ok
              ? '<span class="ai-status-ok">Отправлено ботом в #' + escHtml(c.channelName) + '</span>'
              : '<span class="ai-status-warn">' + escHtml(c.error || 'Не удалось отправить в Discord') + '</span>') +
          '</div>'
        );
      } else if (c.kind === 'active_rooms') {
        var roomItems = '';
        if (Array.isArray(c.rooms) && c.rooms.length > 0) {
          roomItems = '<div class="ai-list-grid">';
          for (var r = 0; r < c.rooms.length; r++) {
            var rm = c.rooms[r];
            roomItems +=
              '<a class="ai-mini-card" href="' + escHtml(safeHref(rm.href)) + '">' +
                '<div class="ai-mini-top"><span class="ai-mini-title">' + escHtml(rm.title) + '</span><span class="ai-mini-tag">' + escHtml(rm.players) + ' игр.</span></div>' +
                '<div class="ai-mini-desc">Активных комнат: ' + escHtml(rm.rooms) + ' — открыть раздел</div>' +
              '</a>';
          }
          roomItems += '</div>';
        } else {
          roomItems =
            '<div class="ai-card-btns">' +
              '<button type="button" class="ai-btn-gold" data-quick-prompt="Сделай руму в караоке">Создать Giga Music</button>' +
              '<button type="button" class="ai-btn-ghost" data-quick-prompt="Создай комнату в Бункер">Создать Бункер</button>' +
            '</div>';
        }
        parts.push(
          '<div class="ai-card">' +
            '<div class="ai-card-head">' +
              '<div class="ai-card-title">Активные комнаты на сервере</div>' +
              '<span class="ai-code-pill">' + escHtml(c.totalRooms || 0) + ' комн. / ' + escHtml(c.totalPlayers || 0) + ' игр.</span>' +
            '</div>' +
            roomItems +
          '</div>'
        );
      } else if (c.kind === 'karaoke_tracks') {
        var tRows = '';
        if (Array.isArray(c.tracks)) {
          for (var t = 0; t < c.tracks.length; t++) {
            var tr = c.tracks[t];
            var art = tr.artworkUrl
              ? '<img class="ai-track-art" src="' + escHtml(safeHref(tr.artworkUrl)) + '" alt="" loading="lazy">'
              : '<div class="ai-track-art"></div>';
            tRows +=
              '<a class="ai-track-row" href="' + escHtml(safeHref(tr.href || '/games/karaoke')) + '">' +
                art +
                '<div class="ai-track-meta"><div class="ai-track-title">' + escHtml(tr.title) + '</div><div class="ai-track-artist">' + escHtml(tr.artist) + '</div></div>' +
                '<span class="ai-track-dur">' + escHtml(formatDur(tr.durationSec)) + '</span>' +
              '</a>';
          }
        }
        parts.push(
          '<div class="ai-card">' +
            '<div class="ai-card-head">' +
              '<div class="ai-card-title">Giga Music · ' + escHtml(c.query || 'Подборка') + '</div>' +
              '<a class="ai-btn-gold" href="/games/karaoke">Открыть караоке</a>' +
            '</div>' +
            tRows +
          '</div>'
        );
      } else if (c.kind === 'game_picks') {
        var gCards = '<div class="ai-list-grid">';
        if (Array.isArray(c.games)) {
          for (var g = 0; g < c.games.length; g++) {
            var gm = c.games[g];
            gCards +=
              '<div class="ai-mini-card">' +
                '<div class="ai-mini-top"><span class="ai-mini-title">' + escHtml(gm.title) + '</span><span class="ai-mini-tag">' + escHtml(gm.players) + '</span></div>' +
                '<div class="ai-mini-desc">' + escHtml(gm.desc) + '</div>' +
                '<div class="ai-card-btns"><button type="button" class="ai-btn-gold" data-quick-prompt="' + escHtml('Создай комнату в ' + gm.title) + '">Создать руму</button></div>' +
              '</div>';
          }
        }
        gCards += '</div>';
        parts.push(
          '<div class="ai-card">' +
            '<div class="ai-card-head"><div class="ai-card-title">Рекомендованные пати-игры' + (c.reason ? ' · ' + escHtml(c.reason) : '') + '</div></div>' +
            gCards +
          '</div>'
        );
      } else if (c.kind === 'nav_link') {
        parts.push(
          '<div class="ai-card">' +
            '<div class="ai-card-head">' +
              '<div><div class="ai-card-title">' + escHtml(c.label) + '</div><div class="ai-card-sub">' + escHtml(c.desc) + '</div></div>' +
              '<a class="ai-btn-gold" href="' + escHtml(safeHref(c.url)) + '">Перейти</a>' +
            '</div>' +
          '</div>'
        );
      } else if (c.kind === 'studio_command') {
        var dative = STUDIO_DATIVE[c.tool] || c.label || 'редакторе';
        var ctrl = c._appliedLive
          ? '<span class="ai-status-ok">Применено в редакторе</span><button type="button" class="ai-btn-ghost" data-studio-apply="1" data-msg-idx="' + msgIdx + '" data-act-idx="' + i + '">Повторить</button>'
          : '<button type="button" class="ai-btn-gold" data-studio-apply="1" data-msg-idx="' + msgIdx + '" data-act-idx="' + i + '">Применить в ' + escHtml(dative) + '</button>';
        parts.push(
          '<div class="ai-card">' +
            '<div class="ai-card-head">' +
              '<div><div class="ai-card-title">GigaStudio · ' + escHtml(c.label || c.tool) + '</div><div class="ai-card-sub">' + escHtml(c.summary || '') + '</div></div>' +
              '<span class="ai-code-pill">' + escHtml(String(c.tool || '').toUpperCase()) + '</span>' +
            '</div>' +
            '<div class="ai-card-btns">' + ctrl + '</div>' +
          '</div>'
        );
      }
    }
    parts.push('</div>');
    return parts.join('');
  }

  function renderSidebar() {
    var listEl = el('aiChatList');
    if (listEl) {
      var html = [];
      for (var i = 0; i < state.chats.length; i++) {
        var ch = state.chats[i];
        var cls = ch.id === state.activeChatId ? 'ai-chat-item active' : 'ai-chat-item';
        html.push(
          '<div class="' + cls + '" data-chat-id="' + escHtml(ch.id) + '">' +
            '<span class="ai-chat-name">' + escHtml(ch.title || 'Новый чат') + '</span>' +
            '<span class="ai-chat-acts">' +
              '<button type="button" class="ai-icon-btn" title="Переименовать" data-rename-chat="' + escHtml(ch.id) + '"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg></button>' +
              '<button type="button" class="ai-icon-btn" title="Удалить" data-delete-chat="' + escHtml(ch.id) + '"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
            '</span>' +
          '</div>'
        );
      }
      listEl.innerHTML = html.join('');
    }
    var modeBtns = document.querySelectorAll('[data-ai-mode]');
    for (var m = 0; m < modeBtns.length; m++) {
      var btn = modeBtns[m];
      if (btn.getAttribute('data-ai-mode') === state.mode) btn.classList.add('active');
      else btn.classList.remove('active');
    }
    var modeBadge = el('aiActiveModeBadge');
    if (modeBadge) modeBadge.textContent = MODE_LABELS[state.mode] || 'Универсальный';
  }

  function renderFeed() {
    var chat = getActiveChat();
    var titleEl = el('aiChatTitle');
    if (titleEl) titleEl.textContent = chat.title || 'Новый чат';

    var welcome = el('aiWelcome');
    var msgsEl = el('aiMessages');
    if (!msgsEl) return;

    if (!chat.messages || chat.messages.length === 0) {
      if (welcome) welcome.style.display = 'flex';
      msgsEl.innerHTML = '';
      return;
    }

    if (welcome) welcome.style.display = 'none';
    var html = [];
    for (var i = 0; i < chat.messages.length; i++) {
      var msg = chat.messages[i];
      if (msg.role === 'user') {
        html.push(
          '<div class="ai-msg user">' +
            '<div class="ai-bubble">' + escHtml(msg.content).replace(/\n/g, '<br>') + '</div>' +
          '</div>'
        );
      } else {
        var meta = msg.model ? '<div class="ai-msg-meta"><span class="ai-dot"></span><span>Giga AI · ' + escHtml(msg.model) + '</span></div>' : '';
        html.push(
          '<div class="ai-msg assistant">' +
            meta +
            '<div class="ai-bubble">' + renderMarkdown(msg.content) + '</div>' +
            renderActionCards(msg.actions, i) +
          '</div>'
        );
      }
    }
    if (busy) {
      html.push('<div class="ai-msg assistant"><div class="ai-typing"><span></span><span></span><span></span></div></div>');
    }
    msgsEl.innerHTML = html.join('');

    var feed = el('aiFeed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  function autoResizeInput() {
    var inp = el('aiInput');
    if (!inp) return;
    inp.style.height = 'auto';
    inp.style.height = Math.min(160, Math.max(24, inp.scrollHeight)) + 'px';
  }

  function sendPrompt(rawText) {
    var text = String(rawText || '').trim();
    if (!text || busy) return;
    var chat = getActiveChat();
    if (!Array.isArray(chat.messages)) chat.messages = [];
    if (chat.messages.length === 0 && (!chat.title || chat.title === 'Новый чат')) {
      chat.title = text.slice(0, 42);
    }
    chat.messages.push({ role: 'user', content: text });
    chat.updatedAt = Date.now();
    busy = true;
    saveState();
    renderSidebar();
    renderFeed();

    var inp = el('aiInput');
    if (inp) { inp.value = ''; autoResizeInput(); }
    var sendBtn = el('aiSendBtn');
    if (sendBtn) sendBtn.disabled = true;

    var payloadMessages = [];
    var sliceStart = Math.max(0, chat.messages.length - 14);
    for (var i = sliceStart; i < chat.messages.length; i++) {
      payloadMessages.push({ role: chat.messages[i].role, content: chat.messages[i].content });
    }

    fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: payloadMessages,
        mode: state.mode,
        channelId: selectedChannelId || null,
        pageContext: { currentPath: window.location.pathname, pageTitle: document.title }
      })
    })
      .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
      .then(function (res) {
        if (!res.ok || !res.data || !res.data.ok) {
          var errMsg = (res.data && res.data.error) || 'Не удалось получить ответ. Попробуй ещё раз.';
          chat.messages.push({ role: 'assistant', content: errMsg, actions: [], model: 'error' });
        } else {
          var acts = Array.isArray(res.data.actions) ? res.data.actions : [];
          chat.messages.push({
            role: 'assistant',
            content: res.data.reply || 'Готово.',
            actions: acts,
            model: res.data.model || 'helium'
          });
        }
      })
      .catch(function () {
        chat.messages.push({
          role: 'assistant',
          content: 'Ошибка соединения с сервером Giga AI. Проверь интернет и повтори запрос.',
          actions: [],
          model: 'offline'
        });
      })
      .then(function () {
        busy = false;
        chat.updatedAt = Date.now();
        saveState();
        renderFeed();
        if (sendBtn) sendBtn.disabled = false;
        if (inp) inp.focus();
      });
  }

  function loadStatus() {
    fetch('/api/ai/status')
      .then(function (r) { return r.json(); })
      .then(function (st) {
        var pill = el('aiModelLabel');
        if (pill && st && st.activeModelLabel) pill.textContent = st.activeModelLabel;
        var dot = el('aiModelDot');
        if (dot && st && st.hasGeminiKey) dot.classList.add('ok');
        var hint = el('aiKeyHint');
        if (hint && st) hint.hidden = Boolean(st.hasGeminiKey);
      })
      .catch(function () {});
  }

  function loadChannels() {
    var sel = el('aiDiscordChannel');
    if (!sel) return;
    fetch('/api/ai/discord-channels')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var list = (data && Array.isArray(data.channels)) ? data.channels : [];
        var opts = ['<option value="">Авто-выбор канала</option>'];
        for (var i = 0; i < list.length; i++) {
          var ch = list[i];
          var lbl = '#' + ch.name + (ch.category ? ' (' + ch.category + ')' : '');
          var isSel = selectedChannelId === ch.id ? ' selected' : '';
          opts.push('<option value="' + escHtml(ch.id) + '"' + isSel + '>' + escHtml(lbl) + '</option>');
        }
        sel.innerHTML = opts.join('');
        var dDot = el('aiDiscordDot');
        if (dDot) {
          if (data && data.connected) dDot.classList.add('ok');
          else dDot.classList.remove('ok');
        }
      })
      .catch(function () {});
  }

  function closeMobileDrawer() {
    var side = el('aiSidebar');
    var scrim = el('aiScrim');
    if (side) side.classList.remove('open');
    if (scrim) scrim.classList.remove('open');
  }

  var menuBtn = el('aiMenuBtn');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var side = el('aiSidebar');
      var scrim = el('aiScrim');
      if (side) side.classList.toggle('open');
      if (scrim) scrim.classList.toggle('open');
    });
  }
  var scrimEl = el('aiScrim');
  if (scrimEl) scrimEl.addEventListener('click', closeMobileDrawer);

  var newBtn = el('aiNewChatBtn');
  if (newBtn) {
    newBtn.addEventListener('click', function () {
      var next = { id: genId(), title: 'Новый чат', messages: [], updatedAt: Date.now() };
      state.chats.unshift(next);
      state.activeChatId = next.id;
      saveState();
      renderSidebar();
      renderFeed();
      closeMobileDrawer();
      var inp = el('aiInput');
      if (inp) inp.focus();
    });
  }

  var refreshChBtn = el('aiRefreshChannels');
  if (refreshChBtn) refreshChBtn.addEventListener('click', loadChannels);

  var chanSel = el('aiDiscordChannel');
  if (chanSel) {
    chanSel.addEventListener('change', function () {
      selectedChannelId = chanSel.value || '';
      try { localStorage.setItem(CHANNEL_KEY, selectedChannelId); } catch (e) {}
    });
  }

  document.addEventListener('click', function (ev) {
    var target = ev.target;
    if (!target || !target.closest) return;

    var renameBtn = target.closest('[data-rename-chat]');
    if (renameBtn) {
      ev.stopPropagation();
      var rId = renameBtn.getAttribute('data-rename-chat');
      for (var i = 0; i < state.chats.length; i++) {
        if (state.chats[i].id === rId) {
          var nextTitle = window.prompt('Новое название чата:', state.chats[i].title || 'Новый чат');
          if (nextTitle && nextTitle.trim()) {
            state.chats[i].title = nextTitle.trim().slice(0, 48);
            saveState();
            renderSidebar();
            renderFeed();
          }
          break;
        }
      }
      return;
    }

    var delBtn = target.closest('[data-delete-chat]');
    if (delBtn) {
      ev.stopPropagation();
      var dId = delBtn.getAttribute('data-delete-chat');
      state.chats = state.chats.filter(function (c) { return c.id !== dId; });
      if (state.chats.length === 0) {
        var fresh = { id: genId(), title: 'Новый чат', messages: [], updatedAt: Date.now() };
        state.chats.push(fresh);
        state.activeChatId = fresh.id;
      } else if (state.activeChatId === dId) {
        state.activeChatId = state.chats[0].id;
      }
      saveState();
      renderSidebar();
      renderFeed();
      return;
    }

    var chatItem = target.closest('[data-chat-id]');
    if (chatItem) {
      state.activeChatId = chatItem.getAttribute('data-chat-id');
      saveState();
      renderSidebar();
      renderFeed();
      closeMobileDrawer();
      return;
    }

    var modeBtn = target.closest('[data-ai-mode]');
    if (modeBtn) {
      var m = modeBtn.getAttribute('data-ai-mode');
      if (MODE_LABELS[m]) {
        state.mode = m;
        saveState();
        renderSidebar();
      }
      return;
    }

    var quickBtn = target.closest('[data-quick-prompt]');
    if (quickBtn) {
      sendPrompt(quickBtn.getAttribute('data-quick-prompt'));
      return;
    }

    var copyCodeBtn = target.closest('[data-copy-code]');
    if (copyCodeBtn) {
      var txt = copyCodeBtn.getAttribute('data-copy-code') || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      copyCodeBtn.textContent = 'Скопировано';
      setTimeout(function () { copyCodeBtn.textContent = 'Копировать'; }, 1400);
      return;
    }

    var copyUrlBtn = target.closest('[data-copy-url]');
    if (copyUrlBtn) {
      var u = copyUrlBtn.getAttribute('data-copy-url') || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(u).catch(function () {});
      }
      copyUrlBtn.textContent = 'Скопировано';
      setTimeout(function () { copyUrlBtn.textContent = 'Копировать ссылку'; }, 1400);
      return;
    }

    var discBtn = target.closest('[data-discord-invite]');
    if (discBtn) {
      var mIdx = Number(discBtn.getAttribute('data-msg-idx'));
      var aIdx = Number(discBtn.getAttribute('data-act-idx'));
      var chat = getActiveChat();
      var card = chat.messages[mIdx] && chat.messages[mIdx].actions && chat.messages[mIdx].actions[aIdx];
      if (!card) return;
      discBtn.disabled = true;
      discBtn.textContent = 'Отправка...';
      fetch('/api/ai/send-invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          channelId: selectedChannelId || null,
          title: 'Сбор в ' + (card.title || 'игру'),
          message: 'Залетаем в «' + (card.title || 'игру') + '»! Код комнаты: ' + (card.roomId || ''),
          url: card.url || (window.location.origin + (card.relativeUrl || '')),
          gameTitle: card.title,
          roomId: card.roomId
        })
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) {
            card.discordSent = true;
            card.discordChannelName = res.channelName || 'discord';
            card.discordError = '';
          } else {
            card.discordError = (res && res.error) || 'Не удалось отправить в Discord.';
          }
          saveState();
          renderFeed();
        })
        .catch(function () {
          card.discordError = 'Сбой сети при отправке в Discord.';
          saveState();
          renderFeed();
        });
      return;
    }

    var studioBtn = target.closest('[data-studio-apply]');
    if (studioBtn) {
      var smIdx = Number(studioBtn.getAttribute('data-msg-idx'));
      var saIdx = Number(studioBtn.getAttribute('data-act-idx'));
      var sChat = getActiveChat();
      var sCard = sChat.messages[smIdx] && sChat.messages[smIdx].actions && sChat.messages[smIdx].actions[saIdx];
      if (!sCard) return;
      var applied = window.GIGA_AI_APPLY_STUDIO_CMD(sCard);
      if (applied) {
        sCard._appliedLive = true;
        saveState();
        renderFeed();
      }
      return;
    }
  });

  var inpEl = el('aiInput');
  if (inpEl) {
    inpEl.addEventListener('input', autoResizeInput);
    inpEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        sendPrompt(inpEl.value);
      }
    });
  }

  var sendEl = el('aiSendBtn');
  if (sendEl) {
    sendEl.addEventListener('click', function () {
      var v = inpEl ? inpEl.value : '';
      sendPrompt(v);
    });
  }

  renderSidebar();
  renderFeed();
  loadStatus();
  loadChannels();
})();`;

export function renderAiChatPage(options: { publicBaseUrl: string | null }): string {
  const baseMeta = options.publicBaseUrl ? `<meta name="giga-public-base" content="${escape(options.publicBaseUrl)}">` : '';
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Giga AI · Helium</title>
<meta name="description" content="Giga AI (Helium) — умный ассистент портала с созданием комнат, отправкой в Discord и управлением GigaStudio.">
${baseMeta}
<link rel="icon" href="${AI_FAVICON}">
${FONT_LINKS}
<style>${AI_PAGE_STYLE}</style>
</head>
<body>
<div class="ai-scrim" id="aiScrim"></div>
<div class="ai-app">
  <aside class="ai-side" id="aiSidebar">
    <div class="ai-brand-row">
      <div class="ai-brand">
        <div class="ai-brand-mark">${ICONS.spark}</div>
        <div>
          <div class="ai-brand-title">Giga AI</div>
          <div class="ai-model-pill"><span class="ai-dot" id="aiModelDot"></span><span id="aiModelLabel">Helium</span></div>
        </div>
      </div>
    </div>

    <a class="ai-back-link" href="/games">${ICONS.arrowLeft}<span>На главную / Игры</span></a>

    <button type="button" class="ai-new-btn" id="aiNewChatBtn">${ICONS.plus}<span>Новый чат</span></button>

    <div class="ai-chats-wrap">
      <div class="ai-side-sec-lbl"><span>Чаты</span></div>
      <div class="ai-chats" id="aiChatList"></div>
    </div>

    <div>
      <div class="ai-side-sec-lbl"><span>Режим ассистента</span></div>
      <div class="ai-modes">
        <button type="button" class="ai-mode-btn active" data-ai-mode="assistant">Универсальный</button>
        <button type="button" class="ai-mode-btn" data-ai-mode="party">Пати-менеджер</button>
        <button type="button" class="ai-mode-btn" data-ai-mode="coder">Кодер</button>
        <button type="button" class="ai-mode-btn" data-ai-mode="editor">Редактор</button>
      </div>
    </div>

    <div class="ai-discord-box">
      <div class="ai-side-sec-lbl">
        <span>${ICONS.hash} Канал Discord для бота</span>
        <span class="ai-dot" id="aiDiscordDot"></span>
      </div>
      <div class="ai-select-row">
        <select class="ai-select" id="aiDiscordChannel" aria-label="Канал Discord">
          <option value="">Авто-выбор канала</option>
        </select>
        <button type="button" class="ai-icon-btn" id="aiRefreshChannels" title="Обновить каналы">${ICONS.refresh}</button>
      </div>
      <details class="ai-key-hint" id="aiKeyHint" hidden>
        <summary>${ICONS.settings}<span>Подключить Gemini Helium</span></summary>
        <p>Добавь <code>GEMINI_API_KEY</code> в настройках окружения Bothost — и чат переключится на нативный <code>gemini-helium</code> с функцией вызова инструментов.</p>
      </details>
    </div>
  </aside>

  <main class="ai-main">
    <header class="ai-topbar">
      <div class="ai-topbar-left">
        <button type="button" class="ai-menu-btn" id="aiMenuBtn" aria-label="Меню">${ICONS.menu}</button>
        <div class="ai-chat-heading" id="aiChatTitle">Новый чат</div>
      </div>
      <div class="ai-topbar-badges">
        <span class="ai-badge" id="aiActiveModeBadge">Универсальный</span>
        <a class="ai-badge" href="/search">${ICONS.search}<span>Giga Search</span></a>
        <a class="ai-badge" href="/studio">${ICONS.sliders}<span>GigaStudio</span></a>
      </div>
    </header>

    <section class="ai-feed" id="aiFeed">
      <div class="ai-feed-inner">
        <div class="ai-welcome" id="aiWelcome">
          <div class="ai-welcome-mark">${ICONS.sparkLg}</div>
          <h1>Giga AI · Helium</h1>
          <p>Создаю игровые комнаты, зову друзей в Discord через бота, настраиваю редакторы GigaStudio и помогаю с любыми задачами.</p>
          <div class="ai-starters">
            <button type="button" class="ai-starter" data-quick-prompt="Сделай руму в Giga Music и скинь ссылку в Discord">
              <span class="ai-starter-ico">${ICONS.mic}</span>
              <span>
                <span class="ai-starter-title">Сделай руму в Giga Music и скинь ссылку в Discord</span>
                <span class="ai-starter-sub">Создаст комнату караоке и отправит инвайт ботом</span>
              </span>
            </button>
            <button type="button" class="ai-starter" data-quick-prompt="Создай комнату в Бункер и позови друзей в чат">
              <span class="ai-starter-ico">${ICONS.users}</span>
              <span>
                <span class="ai-starter-title">Создай комнату в Бункер и позови друзей в чат</span>
                <span class="ai-starter-sub">Мгновенное лобби и карточка в выбранный канал</span>
              </span>
            </button>
            <button type="button" class="ai-starter" data-quick-prompt="Во что сейчас играют на сервере?">
              <span class="ai-starter-ico">${ICONS.radio}</span>
              <span>
                <span class="ai-starter-title">Во что сейчас играют на сервере?</span>
                <span class="ai-starter-sub">Живой статус активных комнат Party Hub</span>
              </span>
            </button>
            <button type="button" class="ai-starter" data-quick-prompt="Помоги с кодом или ответь на любой вопрос">
              <span class="ai-starter-ico">${ICONS.code}</span>
              <span>
                <span class="ai-starter-title">Помоги с кодом или ответь на любой вопрос</span>
                <span class="ai-starter-sub">Отладка, рефакторинг, тексты и правки в GigaStudio</span>
              </span>
            </button>
          </div>
        </div>
        <div id="aiMessages" class="ai-feed-inner"></div>
      </div>
    </section>

    <footer class="ai-composer-dock">
      <div class="ai-composer-inner">
        <div class="ai-chips">
          <button type="button" class="ai-chip" data-quick-prompt="Сделай руму в караоке и скинь ссылку в Discord">+ Рума + Discord</button>
          <button type="button" class="ai-chip" data-quick-prompt="Во что сейчас играют на сервере?">Активные румы</button>
          <button type="button" class="ai-chip" data-quick-prompt="Открой Giga Music">Открыть Giga Music</button>
        </div>
        <div class="ai-input-box">
          <textarea class="ai-input" id="aiInput" rows="1" placeholder="Спроси Giga AI, создай комнату или дай команду редактору GigaStudio..."></textarea>
          <button type="button" class="ai-send-btn" id="aiSendBtn" aria-label="Отправить">${ICONS.send}</button>
        </div>
      </div>
    </footer>
  </main>
</div>
<script>${AI_PAGE_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

export const AI_WIDGET_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var STORAGE_KEY = 'giga_ai_state_v1';
  var CHANNEL_KEY = 'giga_ai_discord_channel';
  var PENDING_STUDIO_KEY = 'giga_ai_pending_studio_cmd';
  var PENDING_TTL_MS = 120000;

  var STUDIO_DATIVE = {
    photo: 'Фоторедакторе',
    docs: 'Документах',
    thumb: 'Превью-студии',
    video: 'Видеомонтаже',
    audio: 'Аудиостудии'
  };

  function normalizePath(p) {
    var clean = String(p || '').split('?')[0].split('#')[0].replace(/\/+$/, '');
    return clean || '/';
  }

  function showStudioToast(text) {
    if (!document.body) return;
    var existing = document.getElementById('gigaAiStudioToast');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var div = document.createElement('div');
    div.id = 'gigaAiStudioToast';
    div.style.cssText =
      'position:fixed;bottom:76px;right:18px;z-index:99;padding:9px 14px;border-radius:10px;' +
      'background:rgba(18,18,22,0.95);border:1px solid rgba(52,211,153,0.45);color:#34d399;' +
      'font:600 12.5px/1.35 Manrope,Inter,system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.45);' +
      'backdrop-filter:blur(12px);pointer-events:none;';
    div.textContent = text;
    document.body.appendChild(div);
    setTimeout(function () {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 3200);
  }

  window.GIGA_AI_APPLY_STUDIO_CMD = function (card) {
    if (!card || !card.tool || !card.command) return false;
    var targetUrl = card.url || ('/studio/' + card.tool);
    if (
      normalizePath(window.location.pathname) === normalizePath(targetUrl) &&
      typeof window.GIGA_AI_STUDIO_BRIDGE === 'function'
    ) {
      try {
        window.GIGA_AI_STUDIO_BRIDGE(card.tool, card.command);
        showStudioToast('Giga AI: применено в редакторе');
        return true;
      } catch (e) {
        return false;
      }
    }
    try {
      sessionStorage.setItem(
        PENDING_STUDIO_KEY,
        JSON.stringify({ tool: card.tool, command: card.command, ts: Date.now() })
      );
    } catch (e) {}
    window.location.href = targetUrl;
    return false;
  };

  function tryFlushPendingStudioCmd() {
    var path = normalizePath(window.location.pathname);
    if (path.indexOf('/studio/') !== 0) return true;
    var raw = null;
    try { raw = sessionStorage.getItem(PENDING_STUDIO_KEY); } catch (e) { return true; }
    if (!raw) return true;
    var parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) {
      try { sessionStorage.removeItem(PENDING_STUDIO_KEY); } catch (e2) {}
      return true;
    }
    if (!parsed || !parsed.tool || !parsed.command || (Date.now() - Number(parsed.ts || 0) > PENDING_TTL_MS)) {
      try { sessionStorage.removeItem(PENDING_STUDIO_KEY); } catch (e3) {}
      return true;
    }
    if (path !== ('/studio/' + parsed.tool)) return true;
    if (typeof window.GIGA_AI_STUDIO_BRIDGE === 'function') {
      try { sessionStorage.removeItem(PENDING_STUDIO_KEY); } catch (e4) {}
      try {
        window.GIGA_AI_STUDIO_BRIDGE(parsed.tool, parsed.command);
        showStudioToast('Giga AI: правки применены в редакторе');
      } catch (e5) {}
      return true;
    }
    return false;
  }

  (function watchPendingStudio() {
    if (tryFlushPendingStudioCmd()) return;
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (tryFlushPendingStudioCmd() || tries >= 35) {
        clearInterval(timer);
      }
    }, 150);
    window.addEventListener('load', function () {
      if (tryFlushPendingStudioCmd()) clearInterval(timer);
    });
  })();

  if (window.self !== window.top) return;
  var curPath = normalizePath(window.location.pathname);
  if (curPath === '/ai' || curPath.indexOf('/ai/') === 0) return;
  if (document.getElementById('gigaAiWidgetRoot')) return;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    var s = String(url || '').trim();
    if (/^https?:\/\//i.test(s) || (s.charAt(0) === '/' && s.charAt(1) !== '/')) return s;
    return '#';
  }

  function formatDur(sec) {
    var n = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(n / 60);
    var s = n % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function genId() {
    return 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.chats) && parsed.chats.length > 0) {
          return {
            chats: parsed.chats.slice(0, 24),
            activeChatId: parsed.activeChatId || parsed.chats[0].id,
            mode: parsed.mode || 'assistant'
          };
        }
      }
    } catch (e) {}
    var first = { id: genId(), title: 'Новый чат', messages: [], updatedAt: Date.now() };
    return { chats: [first], activeChatId: first.id, mode: 'assistant' };
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        chats: st.chats.slice(0, 24),
        activeChatId: st.activeChatId,
        mode: st.mode
      }));
    } catch (e) {}
  }

  function getActiveChat(st) {
    for (var i = 0; i < st.chats.length; i++) {
      if (st.chats[i].id === st.activeChatId) return st.chats[i];
    }
    var first = st.chats[0];
    if (!first) {
      first = { id: genId(), title: 'Новый чат', messages: [], updatedAt: Date.now() };
      st.chats.unshift(first);
    }
    st.activeChatId = first.id;
    return first;
  }

  function inlineMd(text) {
    var out = escHtml(text);
    out = out.replace(/\x60([^\x60]+)\x60/g, '<code class="gaw-icode">$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, function (_m, lbl, href) {
      var target = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return '<a class="gaw-link" href="' + escHtml(safeHref(href)) + '"' + target + '>' + lbl + '</a>';
    });
    return out;
  }

  function renderMd(raw) {
    var src = String(raw || '').replace(/\r\n/g, '\n');
    var blocks = [];
    var fenced = src.replace(/\x60\x60\x60([a-zA-Z0-9_+-]*)\n([\s\S]*?)\x60\x60\x60/g, function (_m, lang, code) {
      var idx = blocks.length;
      blocks.push({ lang: lang || 'code', code: code.replace(/\n$/, '') });
      return '\n@@WCB_' + idx + '@@\n';
    });
    var lines = fenced.split('\n');
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].trim();
      if (!ln) continue;
      var cb = ln.match(/^@@WCB_(\d+)@@$/);
      if (cb) {
        var b = blocks[Number(cb[1])];
        if (b) {
          out.push('<pre class="gaw-pre"><code>' + escHtml(b.code) + '</code></pre>');
        }
        continue;
      }
      var bullet = ln.match(/^[-*]\s+(.+)$/);
      if (bullet) {
        out.push('<div class="gaw-li">&#8226; ' + inlineMd(bullet[1]) + '</div>');
        continue;
      }
      out.push('<p class="gaw-p">' + inlineMd(ln.replace(/^#{1,3}\s+/, '')) + '</p>');
    }
    return out.join('');
  }

  function mountWidget() {
    if (!document.body || document.getElementById('gigaAiWidgetRoot')) return;

    var css =
      'body.gm-stage-open #gigaAiWidgetRoot{display:none!important}' +
      '#gigaAiWidgetRoot{position:fixed;bottom:18px;right:18px;z-index:95;font-family:Manrope,Inter,system-ui,-apple-system,sans-serif;color:#fff;font-size:13px;line-height:1.45}' +
      '#gigaAiWidgetRoot *,#gigaAiWidgetRoot *::before,#gigaAiWidgetRoot *::after{box-sizing:border-box}' +
      '#gigaAiWidgetRoot button,#gigaAiWidgetRoot input,#gigaAiWidgetRoot select{font:inherit;color:inherit}' +
      '#gigaAiWidgetRoot a{color:inherit;text-decoration:none}' +
      '#gigaAiWidgetRoot .gaw-fab{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 15px 0 13px;border-radius:999px;border:1px solid rgba(255,219,77,0.38);background:rgba(15,15,20,0.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 12px 32px rgba(0,0,0,0.52),0 0 0 1px rgba(255,255,255,0.04) inset;transition:transform .15s,border-color .15s,background .15s}' +
      '#gigaAiWidgetRoot .gaw-fab:hover{transform:translateY(-1px);border-color:rgba(255,219,77,0.72);background:rgba(22,22,29,0.96)}' +
      '#gigaAiWidgetRoot .gaw-fab-ico{color:#ffdb4d;display:inline-flex}' +
      '#gigaAiWidgetRoot .gaw-panel{display:none;flex-direction:column;width:380px;height:540px;max-width:calc(100vw - 24px);max-height:calc(100vh - 96px);margin-bottom:10px;border-radius:16px;border:1px solid rgba(255,255,255,0.14);background:rgba(12,12,16,0.95);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 24px 64px rgba(0,0,0,0.68);overflow:hidden}' +
      '#gigaAiWidgetRoot.open .gaw-panel{display:flex}' +
      '#gigaAiWidgetRoot .gaw-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 12px;border-bottom:1px solid rgba(255,255,255,0.08);background:rgba(18,18,22,0.9)}' +
      '#gigaAiWidgetRoot .gaw-title-wrap{display:flex;align-items:center;gap:7px;min-width:0}' +
      '#gigaAiWidgetRoot .gaw-dot{width:7px;height:7px;border-radius:999px;background:#ffdb4d;flex:0 0 auto}' +
      '#gigaAiWidgetRoot .gaw-dot.ok{background:#34d399}' +
      '#gigaAiWidgetRoot .gaw-title{font-weight:700;font-size:13px;white-space:nowrap}' +
      '#gigaAiWidgetRoot .gaw-head-acts{display:flex;align-items:center;gap:5px}' +
      '#gigaAiWidgetRoot .gaw-hbtn{height:26px;padding:0 7px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.03);color:#b4b4c0;font-size:11px;display:inline-flex;align-items:center;gap:4px;cursor:pointer}' +
      '#gigaAiWidgetRoot .gaw-hbtn:hover{color:#fff;border-color:rgba(255,255,255,0.24)}' +
      '#gigaAiWidgetRoot .gaw-subbar{display:flex;align-items:center;gap:6px;padding:7px 12px;border-bottom:1px solid rgba(255,255,255,0.06);background:rgba(255,255,255,0.015)}' +
      '#gigaAiWidgetRoot .gaw-sel{flex:1 1 auto;min-width:0;height:28px;padding:0 8px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:#18181f;color:#fff;font-size:11.5px;outline:none}' +
      '#gigaAiWidgetRoot .gaw-feed{flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px}' +
      '#gigaAiWidgetRoot .gaw-feed::-webkit-scrollbar{width:4px}' +
      '#gigaAiWidgetRoot .gaw-feed::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.15);border-radius:999px}' +
      '#gigaAiWidgetRoot .gaw-empty{padding:18px 8px;text-align:center;color:#9a9aaa;font-size:12.5px}' +
      '#gigaAiWidgetRoot .gaw-msg{display:flex;flex-direction:column;gap:6px}' +
      '#gigaAiWidgetRoot .gaw-msg.user{align-items:flex-end}' +
      '#gigaAiWidgetRoot .gaw-msg.assistant{align-items:flex-start}' +
      '#gigaAiWidgetRoot .gaw-bub{max-width:92%;padding:9px 11px;border-radius:11px;word-wrap:break-word;overflow-wrap:anywhere}' +
      '#gigaAiWidgetRoot .gaw-msg.user .gaw-bub{background:#1f1f28;border:1px solid rgba(255,255,255,0.12);border-bottom-right-radius:3px}' +
      '#gigaAiWidgetRoot .gaw-msg.assistant .gaw-bub{background:#14141a;border:1px solid rgba(255,255,255,0.08);border-bottom-left-radius:3px;width:100%;max-width:100%}' +
      '#gigaAiWidgetRoot .gaw-p{margin:0 0 6px}' +
      '#gigaAiWidgetRoot .gaw-p:last-child{margin-bottom:0}' +
      '#gigaAiWidgetRoot .gaw-li{margin:2px 0;padding-left:4px}' +
      '#gigaAiWidgetRoot .gaw-icode{font-family:"JetBrains Mono",monospace;font-size:11.5px;padding:1px 4px;border-radius:4px;background:rgba(255,255,255,0.08)}' +
      '#gigaAiWidgetRoot .gaw-pre{margin:6px 0;padding:8px;border-radius:8px;background:#09090c;border:1px solid rgba(255,255,255,0.08);overflow-x:auto;font-family:"JetBrains Mono",monospace;font-size:11.5px}' +
      '#gigaAiWidgetRoot .gaw-link{color:#ffdb4d;text-decoration:underline}' +
      '#gigaAiWidgetRoot .gaw-card{width:100%;border:1px solid rgba(255,255,255,0.14);background:#18181f;border-radius:10px;padding:9px 10px;display:flex;flex-direction:column;gap:7px}' +
      '#gigaAiWidgetRoot .gaw-card-top{display:flex;align-items:center;justify-content:space-between;gap:6px}' +
      '#gigaAiWidgetRoot .gaw-card-t{font-weight:700;font-size:12.5px}' +
      '#gigaAiWidgetRoot .gaw-card-s{font-size:11.5px;color:#a1a1aa}' +
      '#gigaAiWidgetRoot .gaw-code{font-family:"JetBrains Mono",monospace;font-size:11px;font-weight:700;padding:2px 6px;border-radius:5px;background:rgba(255,219,77,0.12);border:1px solid rgba(255,219,77,0.32);color:#ffdb4d}' +
      '#gigaAiWidgetRoot .gaw-btns{display:flex;flex-wrap:wrap;gap:5px;align-items:center}' +
      '#gigaAiWidgetRoot .gaw-gold{display:inline-flex;align-items:center;padding:5px 9px;border-radius:7px;border:1px solid #ffdb4d;background:#ffdb4d;color:#09090c;font-weight:700;font-size:11.5px;cursor:pointer}' +
      '#gigaAiWidgetRoot .gaw-gold:hover{background:#ffe67a}' +
      '#gigaAiWidgetRoot .gaw-ghost{display:inline-flex;align-items:center;padding:5px 8px;border-radius:7px;border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.03);color:#fff;font-size:11.5px;cursor:pointer}' +
      '#gigaAiWidgetRoot .gaw-ghost:hover{background:rgba(255,255,255,0.08)}' +
      '#gigaAiWidgetRoot .gaw-ok{display:inline-flex;align-items:center;padding:3px 7px;border-radius:6px;background:rgba(52,211,153,0.14);border:1px solid rgba(52,211,153,0.34);color:#34d399;font-size:11px;font-weight:600}' +
      '#gigaAiWidgetRoot .gaw-warn{display:inline-flex;align-items:center;padding:3px 7px;border-radius:6px;background:rgba(251,113,133,0.14);border:1px solid rgba(251,113,133,0.34);color:#fb7185;font-size:11px}' +
      '#gigaAiWidgetRoot .gaw-pills{display:flex;flex-wrap:wrap;gap:5px;padding:7px 10px 4px;border-top:1px solid rgba(255,255,255,0.06)}' +
      '#gigaAiWidgetRoot .gaw-pill{padding:4px 8px;border-radius:999px;border:1px solid rgba(255,255,255,0.1);background:#15151b;color:#b4b4c0;font-size:11px;cursor:pointer}' +
      '#gigaAiWidgetRoot .gaw-pill:hover{border-color:rgba(255,219,77,0.4);color:#ffdb4d}' +
      '#gigaAiWidgetRoot .gaw-foot{display:flex;gap:6px;padding:8px 10px 10px}' +
      '#gigaAiWidgetRoot .gaw-inp{flex:1 1 auto;min-width:0;height:36px;padding:0 10px;border-radius:9px;border:1px solid rgba(255,255,255,0.14);background:#16161d;color:#fff;font-size:12.5px;outline:none}' +
      '#gigaAiWidgetRoot .gaw-inp:focus{border-color:rgba(255,219,77,0.45)}' +
      '#gigaAiWidgetRoot .gaw-send{width:36px;height:36px;border-radius:9px;border:0;background:#ffdb4d;color:#09090c;display:grid;place-items:center;cursor:pointer;flex:0 0 auto}' +
      '#gigaAiWidgetRoot .gaw-send:disabled{opacity:0.45;cursor:default}';

    var styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    var studioChip = '';
    if (curPath === '/studio/photo') {
      studioChip = '<button type="button" class="gaw-pill" data-w-prompt="Сделай киношную цветокоррекцию и виньетку для фото">Кино-цвет фото</button>';
    } else if (curPath === '/studio/video') {
      studioChip = '<button type="button" class="gaw-pill" data-w-prompt="Примени кино-фильтр к видео и ускорь в 1.25x">Кино-фильтр видео</button>';
    } else if (curPath === '/studio/audio') {
      studioChip = '<button type="button" class="gaw-pill" data-w-prompt="Сделай slowed + reverb и добавь басов для аудио">Slowed + Reverb</button>';
    } else if (curPath === '/studio/thumb') {
      studioChip = '<button type="button" class="gaw-pill" data-w-prompt="Собери превью YouTube с заголовком «ЛУЧШИЙ КАДРОВЫЙ РАЗБОР»">Собрать превью</button>';
    } else if (curPath === '/studio/docs') {
      studioChip = '<button type="button" class="gaw-pill" data-w-prompt="Сверстай в документах короткий бриф проекта">Сверстать бриф</button>';
    }

    var root = document.createElement('div');
    root.id = 'gigaAiWidgetRoot';
    root.innerHTML =
      '<div class="gaw-panel" id="gawPanel" role="dialog" aria-label="Giga AI">' +
        '<div class="gaw-head">' +
          '<div class="gaw-title-wrap"><span class="gaw-dot" id="gawModelDot"></span><span class="gaw-title">Giga AI &#183; Helium</span></div>' +
          '<div class="gaw-head-acts">' +
            '<a class="gaw-hbtn" href="/ai" title="На весь экран">На весь экран</a>' +
            '<button type="button" class="gaw-hbtn" id="gawCloseBtn" aria-label="Закрыть"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
          '</div>' +
        '</div>' +
        '<div class="gaw-subbar">' +
          '<select class="gaw-sel" id="gawChannelSel" aria-label="Канал Discord"><option value="">Discord: авто-канал</option></select>' +
        '</div>' +
        '<div class="gaw-feed" id="gawFeed"></div>' +
        '<div class="gaw-pills">' +
          studioChip +
          '<button type="button" class="gaw-pill" data-w-prompt="Сделай руму в караоке и скинь ссылку в Discord">Рума в Караоке + Discord</button>' +
          '<button type="button" class="gaw-pill" data-w-prompt="Создай комнату в Бункер">Рума в Бункер</button>' +
          '<button type="button" class="gaw-pill" data-w-prompt="Во что сейчас играют на сервере?">Кто играет?</button>' +
        '</div>' +
        '<div class="gaw-foot">' +
          '<input class="gaw-inp" id="gawInput" type="text" placeholder="Команда или вопрос Giga AI...">' +
          '<button type="button" class="gaw-send" id="gawSendBtn" aria-label="Отправить"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="gaw-fab" id="gawFabBtn" aria-label="Открыть Giga AI">' +
        '<span class="gaw-fab-ico"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg></span>' +
        '<span>Giga AI</span>' +
      '</button>';

    document.body.appendChild(root);

    var state = loadState();
    var busy = false;
    var loadedMeta = false;
    var selectedChannelId = '';
    try { selectedChannelId = localStorage.getItem(CHANNEL_KEY) || ''; } catch (e) {}

    var feedEl = document.getElementById('gawFeed');
    var inputEl = document.getElementById('gawInput');
    var sendBtn = document.getElementById('gawSendBtn');
    var chanSel = document.getElementById('gawChannelSel');
    var fabBtn = document.getElementById('gawFabBtn');
    var closeBtn = document.getElementById('gawCloseBtn');

    function renderWidgetActions(actions, msgIdx) {
      if (!Array.isArray(actions) || actions.length === 0) return '';
      var out = [];
      for (var i = 0; i < actions.length; i++) {
        var c = actions[i];
        if (!c || !c.kind) continue;
        if (c.kind === 'room_created') {
          var dPart = (c.discordSent && c.discordChannelName)
            ? '<span class="gaw-ok">В #' + escHtml(c.discordChannelName) + '</span>'
            : '<button type="button" class="gaw-ghost" data-w-discord="1" data-m="' + msgIdx + '" data-a="' + i + '">В Discord</button>';
          out.push(
            '<div class="gaw-card">' +
              '<div class="gaw-card-top"><span class="gaw-card-t">' + escHtml(c.title) + '</span><span class="gaw-code">#' + escHtml(c.roomId) + '</span></div>' +
              '<div class="gaw-btns">' +
                '<a class="gaw-gold" href="' + escHtml(safeHref(c.relativeUrl || c.url)) + '">Открыть</a>' +
                '<button type="button" class="gaw-ghost" data-w-copy="' + escHtml(c.url || c.relativeUrl) + '">Копировать</button>' +
                dPart +
              '</div>' +
              (c.discordError ? '<span class="gaw-warn">' + escHtml(c.discordError) + '</span>' : '') +
            '</div>'
          );
        } else if (c.kind === 'discord_sent') {
          out.push(
            '<div class="gaw-card">' +
              (c.ok
                ? '<span class="gaw-ok">Отправлено в #' + escHtml(c.channelName) + '</span>'
                : '<span class="gaw-warn">' + escHtml(c.error || 'Ошибка отправки в Discord') + '</span>') +
            '</div>'
          );
        } else if (c.kind === 'active_rooms') {
          var rows = '';
          if (Array.isArray(c.rooms) && c.rooms.length > 0) {
            for (var r = 0; r < c.rooms.length; r++) {
              var rm = c.rooms[r];
              rows += '<a class="gaw-ghost" href="' + escHtml(safeHref(rm.href)) + '">' + escHtml(rm.title) + ' (' + escHtml(rm.players) + ')</a>';
            }
          }
          out.push(
            '<div class="gaw-card">' +
              '<div class="gaw-card-top"><span class="gaw-card-t">Активные комнаты</span><span class="gaw-code">' + escHtml(c.totalRooms || 0) + ' / ' + escHtml(c.totalPlayers || 0) + '</span></div>' +
              (rows ? '<div class="gaw-btns">' + rows + '</div>' : '<div class="gaw-card-s">Пока пусто — создай первую комнату.</div>') +
            '</div>'
          );
        } else if (c.kind === 'karaoke_tracks') {
          var tHtml = '';
          if (Array.isArray(c.tracks)) {
            for (var t = 0; t < c.tracks.length; t++) {
              var tr = c.tracks[t];
              tHtml += '<div class="gaw-card-s">' + escHtml(tr.artist) + ' — ' + escHtml(tr.title) + ' (' + escHtml(formatDur(tr.durationSec)) + ')</div>';
            }
          }
          out.push(
            '<div class="gaw-card">' +
              '<div class="gaw-card-top"><span class="gaw-card-t">Giga Music</span><a class="gaw-gold" href="/games/karaoke">Открыть</a></div>' +
              tHtml +
            '</div>'
          );
        } else if (c.kind === 'game_picks') {
          var gBtns = '';
          if (Array.isArray(c.games)) {
            for (var g = 0; g < c.games.length; g++) {
              gBtns += '<button type="button" class="gaw-ghost" data-w-prompt="' + escHtml('Создай комнату в ' + c.games[g].title) + '">' + escHtml(c.games[g].title) + '</button>';
            }
          }
          out.push(
            '<div class="gaw-card"><div class="gaw-card-t">Подборка игр</div><div class="gaw-btns">' + gBtns + '</div></div>'
          );
        } else if (c.kind === 'nav_link') {
          out.push(
            '<div class="gaw-card"><div class="gaw-card-top"><span class="gaw-card-t">' + escHtml(c.label) + '</span><a class="gaw-gold" href="' + escHtml(safeHref(c.url)) + '">Открыть</a></div><div class="gaw-card-s">' + escHtml(c.desc) + '</div></div>'
          );
        } else if (c.kind === 'studio_command') {
          var dat = STUDIO_DATIVE[c.tool] || c.label || 'редакторе';
          var btnRow = c._appliedLive
            ? '<span class="gaw-ok">Применено в редакторе</span><button type="button" class="gaw-ghost" data-w-studio="1" data-m="' + msgIdx + '" data-a="' + i + '">Повторить</button>'
            : '<button type="button" class="gaw-gold" data-w-studio="1" data-m="' + msgIdx + '" data-a="' + i + '">Применить в ' + escHtml(dat) + '</button>';
          out.push(
            '<div class="gaw-card">' +
              '<div class="gaw-card-top"><span class="gaw-card-t">GigaStudio &#183; ' + escHtml(c.label || c.tool) + '</span><span class="gaw-code">' + escHtml(String(c.tool || '').toUpperCase()) + '</span></div>' +
              '<div class="gaw-card-s">' + escHtml(c.summary || '') + '</div>' +
              '<div class="gaw-btns">' + btnRow + '</div>' +
            '</div>'
          );
        }
      }
      return out.join('');
    }

    function renderWidgetFeed() {
      if (!feedEl) return;
      state = loadState();
      var chat = getActiveChat(state);
      if (!chat.messages || chat.messages.length === 0) {
        feedEl.innerHTML = '<div class="gaw-empty">Попроси создать комнату, позвать друзей в Discord или изменить параметры в GigaStudio прямо отсюда.</div>';
        return;
      }
      var html = [];
      var start = Math.max(0, chat.messages.length - 20);
      for (var i = start; i < chat.messages.length; i++) {
        var m = chat.messages[i];
        if (m.role === 'user') {
          html.push('<div class="gaw-msg user"><div class="gaw-bub">' + escHtml(m.content).replace(/\n/g, '<br>') + '</div></div>');
        } else {
          html.push('<div class="gaw-msg assistant"><div class="gaw-bub">' + renderMd(m.content) + '</div>' + renderWidgetActions(m.actions, i) + '</div>');
        }
      }
      if (busy) {
        html.push('<div class="gaw-msg assistant"><div class="gaw-bub">Думаю...</div></div>');
      }
      feedEl.innerHTML = html.join('');
      feedEl.scrollTop = feedEl.scrollHeight;
    }

    function loadWidgetMeta() {
      if (loadedMeta) return;
      loadedMeta = true;
      fetch('/api/ai/status')
        .then(function (r) { return r.json(); })
        .then(function (st) {
          var dot = document.getElementById('gawModelDot');
          if (dot && st && st.hasGeminiKey) dot.classList.add('ok');
        })
        .catch(function () {});
      fetch('/api/ai/discord-channels')
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!chanSel) return;
          var list = (data && Array.isArray(data.channels)) ? data.channels : [];
          var opts = ['<option value="">Discord: авто-канал</option>'];
          for (var i = 0; i < list.length; i++) {
            var ch = list[i];
            var isSel = selectedChannelId === ch.id ? ' selected' : '';
            opts.push('<option value="' + escHtml(ch.id) + '"' + isSel + '>#' + escHtml(ch.name) + '</option>');
          }
          chanSel.innerHTML = opts.join('');
        })
        .catch(function () {});
    }

    function sendWidgetPrompt(rawText) {
      var text = String(rawText || '').trim();
      if (!text || busy) return;
      state = loadState();
      var chat = getActiveChat(state);
      if (!Array.isArray(chat.messages)) chat.messages = [];
      if (chat.messages.length === 0 && (!chat.title || chat.title === 'Новый чат')) {
        chat.title = text.slice(0, 42);
      }
      chat.messages.push({ role: 'user', content: text });
      chat.updatedAt = Date.now();
      busy = true;
      saveState(state);
      renderWidgetFeed();
      if (inputEl) inputEl.value = '';
      if (sendBtn) sendBtn.disabled = true;

      var payloadMessages = [];
      var sliceStart = Math.max(0, chat.messages.length - 12);
      for (var i = sliceStart; i < chat.messages.length; i++) {
        payloadMessages.push({ role: chat.messages[i].role, content: chat.messages[i].content });
      }

      fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          messages: payloadMessages,
          mode: state.mode || 'assistant',
          channelId: selectedChannelId || null,
          pageContext: { currentPath: window.location.pathname, pageTitle: document.title }
        })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.data || !res.data.ok) {
            chat.messages.push({ role: 'assistant', content: (res.data && res.data.error) || 'Ошибка Giga AI.', actions: [] });
          } else {
            var acts = Array.isArray(res.data.actions) ? res.data.actions : [];
            for (var a = 0; a < acts.length; a++) {
              var card = acts[a];
              if (
                card &&
                card.kind === 'studio_command' &&
                normalizePath(window.location.pathname) === normalizePath(card.url || ('/studio/' + card.tool)) &&
                typeof window.GIGA_AI_STUDIO_BRIDGE === 'function'
              ) {
                try {
                  window.GIGA_AI_STUDIO_BRIDGE(card.tool, card.command);
                  card._appliedLive = true;
                  showStudioToast('Giga AI: применено в редакторе');
                } catch (e) {}
              }
            }
            chat.messages.push({
              role: 'assistant',
              content: res.data.reply || 'Готово.',
              actions: acts,
              model: res.data.model || 'helium'
            });
          }
        })
        .catch(function () {
          chat.messages.push({ role: 'assistant', content: 'Ошибка связи с сервером Giga AI.', actions: [] });
        })
        .then(function () {
          busy = false;
          chat.updatedAt = Date.now();
          saveState(state);
          renderWidgetFeed();
          if (sendBtn) sendBtn.disabled = false;
          if (inputEl) inputEl.focus();
        });
    }

    if (fabBtn) {
      fabBtn.addEventListener('click', function () {
        root.classList.toggle('open');
        if (root.classList.contains('open')) {
          loadWidgetMeta();
          renderWidgetFeed();
          if (inputEl) inputEl.focus();
        }
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        root.classList.remove('open');
      });
    }
    if (chanSel) {
      chanSel.addEventListener('change', function () {
        selectedChannelId = chanSel.value || '';
        try { localStorage.setItem(CHANNEL_KEY, selectedChannelId); } catch (e) {}
      });
    }
    if (sendBtn) {
      sendBtn.addEventListener('click', function () {
        sendWidgetPrompt(inputEl ? inputEl.value : '');
      });
    }
    if (inputEl) {
      inputEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          sendWidgetPrompt(inputEl.value);
        }
      });
    }

    root.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target || !target.closest) return;

      var pBtn = target.closest('[data-w-prompt]');
      if (pBtn) {
        sendWidgetPrompt(pBtn.getAttribute('data-w-prompt'));
        return;
      }

      var cBtn = target.closest('[data-w-copy]');
      if (cBtn) {
        var u = cBtn.getAttribute('data-w-copy') || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(u).catch(function () {});
        }
        cBtn.textContent = 'Готово';
        setTimeout(function () { cBtn.textContent = 'Копировать'; }, 1200);
        return;
      }

      var dBtn = target.closest('[data-w-discord]');
      if (dBtn) {
        var mIdx = Number(dBtn.getAttribute('data-m'));
        var aIdx = Number(dBtn.getAttribute('data-a'));
        state = loadState();
        var chat = getActiveChat(state);
        var card = chat.messages[mIdx] && chat.messages[mIdx].actions && chat.messages[mIdx].actions[aIdx];
        if (!card) return;
        dBtn.disabled = true;
        dBtn.textContent = '...';
        fetch('/api/ai/send-invite', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            channelId: selectedChannelId || null,
            title: 'Сбор в ' + (card.title || 'игру'),
            message: 'Залетаем в «' + (card.title || 'игру') + '»! Код комнаты: ' + (card.roomId || ''),
            url: card.url || (window.location.origin + (card.relativeUrl || '')),
            gameTitle: card.title,
            roomId: card.roomId
          })
        })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok) {
              card.discordSent = true;
              card.discordChannelName = res.channelName || 'discord';
              card.discordError = '';
            } else {
              card.discordError = (res && res.error) || 'Ошибка отправки';
            }
            saveState(state);
            renderWidgetFeed();
          })
          .catch(function () {
            card.discordError = 'Сбой сети';
            saveState(state);
            renderWidgetFeed();
          });
        return;
      }

      var sBtn = target.closest('[data-w-studio]');
      if (sBtn) {
        var sm = Number(sBtn.getAttribute('data-m'));
        var sa = Number(sBtn.getAttribute('data-a'));
        state = loadState();
        var sChat = getActiveChat(state);
        var sCard = sChat.messages[sm] && sChat.messages[sm].actions && sChat.messages[sm].actions[sa];
        if (!sCard) return;
        var ok = window.GIGA_AI_APPLY_STUDIO_CMD(sCard);
        if (ok) {
          sCard._appliedLive = true;
          saveState(state);
          renderWidgetFeed();
        }
        return;
      }
    });

    window.addEventListener('storage', function (ev) {
      if (ev.key === STORAGE_KEY && root.classList.contains('open')) {
        renderWidgetFeed();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWidget);
  } else {
    mountWidget();
  }
})();`;
