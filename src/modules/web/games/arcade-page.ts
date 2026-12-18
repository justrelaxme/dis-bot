import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import {
  ARCADE_CONSOLES,
  ARCADE_CONSOLES_BY_ID,
  FEATURED_ARCADE_CLASSICS,
  type ArcadeConsoleId,
  type ArcadeConsoleMeta,
  type ArcadeRomEntry,
  type FeaturedArcadeClassic,
} from './arcade-catalog.js';

const ARCADE_FONT_LINKS = '<link rel="stylesheet" href="/assets/fonts/fonts.css">';

const ARCADE_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0a0a0f"/><rect x="2" y="2" width="28" height="28" rx="5" fill="#14151d" stroke="#f59e0b" stroke-width="1.75"/><rect x="6" y="6" width="20" height="12" rx="2" fill="#0a0a0f" stroke="#22d3ee" stroke-width="1.5"/><circle cx="11" cy="24" r="2.6" fill="#f59e0b"/><circle cx="20" cy="23" r="1.6" fill="#f5f3ef"/><circle cx="24" cy="25" r="1.6" fill="#22d3ee"/></svg>`,
)}`;

export interface ArcadeHallPageOptions {
  publicBaseUrl?: string | null | undefined;
  initialGames?: readonly ArcadeRomEntry[] | undefined;
}

export interface ArcadePlayPageOptions {
  consoleId?: ArcadeConsoleId | string | undefined;
  fileName?: string | undefined;
  title?: string | undefined;
  author?: string | null | undefined;
  core?: string | undefined;
  romUrl?: string | undefined;
  localOnly?: boolean | undefined;
  romEntry?: ArcadeRomEntry | undefined;
  publicBaseUrl?: string | null | undefined;
}

const CONSOLE_BIT_TAGS: Record<ArcadeConsoleId, string> = {
  nes: '8-BIT · NES',
  md: '16-BIT · MEGA DRIVE',
  gba: '32-BIT · GBA',
  snes: '16-BIT · SUPER',
  gbc: '8-BIT · COLOR',
  sms: '8-BIT · MASTER SYS',
};

const LOCAL_FALLBACK_CONSOLE: ArcadeConsoleMeta = {
  id: 'nes',
  name: 'Локальный слот',
  shortName: 'ROM',
  ejsCore: 'nes',
  repo: '',
  exts: [],
  accent: '#22d3ee',
  shellClass: 'cart-nes',
  icon: 'cart',
};

const ARC_SVG_PATHS: Record<string, string> = {
  gamepad: '<rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="0.9" fill="currentColor"/><circle cx="17.5" cy="13" r="0.9" fill="currentColor"/>',
  tv: '<rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="17 2 12 5 7 2"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  cart: '<path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><rect x="7" y="7" width="10" height="6" rx="1"/><line x1="8" y1="17" x2="16" y2="17"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  fullscreen: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="10" x2="6.01" y2="10"/><line x1="10" y1="10" x2="10.01" y2="10"/><line x1="14" y1="10" x2="14.01" y2="10"/><line x1="18" y1="10" x2="18.01" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><line x1="9" y1="2" x2="9" y2="6"/><line x1="15" y1="2" x2="15" y2="6"/><line x1="9" y1="18" x2="9" y2="22"/><line x1="15" y1="18" x2="15" y2="22"/><line x1="2" y1="9" x2="6" y2="9"/><line x1="2" y1="15" x2="6" y2="15"/><line x1="18" y1="9" x2="22" y2="9"/><line x1="18" y1="15" x2="22" y2="15"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M3 20v-4h4"/><path d="M21 4v4h-4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  cube: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  flame: '<path d="M12 2c.5 3.2-2.5 5.4-2.5 8.5a2.5 2.5 0 0 0 5 0c0-1.3-.6-2.4-1.2-3.4 2.8 1.5 5.2 4.3 5.2 8A6.5 6.5 0 0 1 12 22a6.5 6.5 0 0 1-6.5-6.5c0-4.2 3.1-7.4 6.5-13.5z"/>',
  crosshair: '<circle cx="12" cy="12" r="8"/><line x1="22" y1="12" x2="18" y2="12"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="12" y1="6" x2="12" y2="2"/><line x1="12" y1="22" x2="12" y2="18"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  skull: '<path d="M12 3a8 8 0 0 0-8 8c0 2.7 1.3 5 3.5 6.3V20a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-2.7C18.7 16 20 13.7 20 11a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.5"/><circle cx="15" cy="11" r="1.5"/><line x1="10" y1="17" x2="10" y2="20"/><line x1="14" y1="17" x2="14" y2="20"/>',
  castle: '<path d="M4 21V9h3v3h3V9h4v3h3V9h3v12H4z"/><path d="M9 21v-5a3 3 0 0 1 6 0v5"/><path d="M4 9V5h2v2h2V5h2v4"/><path d="M14 9V5h2v2h2V5h2v4"/>',
  gem: '<polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><line x1="2" y1="9" x2="22" y2="9"/><polyline points="12 21 8 9 12 3 16 9 12 21"/>',
  nes: '<rect x="2" y="7" width="20" height="10" rx="1.5"/><line x1="5.5" y1="12" x2="9.5" y2="12"/><line x1="7.5" y1="10" x2="7.5" y2="14"/><circle cx="15.5" cy="12.5" r="1.1"/><circle cx="18.5" cy="12.5" r="1.1"/>',
  md: '<path d="M5 7h14a4 4 0 0 1 3 6.6L20 17a2 2 0 0 1-3 .2L15 15H9l-2 2.2A2 2 0 0 1 4 17l-2-3.4A4 4 0 0 1 5 7z"/><circle cx="15" cy="11" r="0.9" fill="currentColor"/><circle cx="17.5" cy="10" r="0.9" fill="currentColor"/>',
  gba: '<rect x="2" y="6" width="20" height="12" rx="4"/><rect x="8" y="8.5" width="8" height="7" rx="1"/><line x1="5" y1="12" x2="6.5" y2="12"/><circle cx="18.5" cy="12" r="0.9" fill="currentColor"/>',
  snes: '<rect x="2" y="7" width="20" height="10" rx="5"/><line x1="5.5" y1="12" x2="9" y2="12"/><line x1="7.25" y1="10.25" x2="7.25" y2="13.75"/><circle cx="15.5" cy="10.5" r="0.85" fill="currentColor"/><circle cx="18" cy="12" r="0.85" fill="currentColor"/><circle cx="15.5" cy="13.5" r="0.85" fill="currentColor"/>',
  gbc: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="5" width="7" height="6" rx="0.8"/><line x1="8.5" y1="15.5" x2="11.5" y2="15.5"/><line x1="10" y1="14" x2="10" y2="17"/><circle cx="15" cy="15" r="0.9" fill="currentColor"/>',
  sms: '<rect x="4" y="4" width="16" height="16" rx="2"/><line x1="4" y1="9" x2="20" y2="9"/><line x1="9" y1="9" x2="9" y2="20"/><line x1="15" y1="9" x2="15" y2="20"/>',
};

function arcSvg(name: keyof typeof ARC_SVG_PATHS | string, size = 14): string {
  const path = ARC_SVG_PATHS[name] ?? ARC_SVG_PATHS.gamepad;
  return `<svg class="arc-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

function safeJsonForHtml(data: unknown): string {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function prettifyRomName(fileName: string): string {
  return fileName
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveConsoleMeta(consoleId: ArcadeConsoleId | string | undefined): ArcadeConsoleMeta {
  if (!consoleId) return LOCAL_FALLBACK_CONSOLE;
  return ARCADE_CONSOLES_BY_ID.get(consoleId) ?? LOCAL_FALLBACK_CONSOLE;
}

function buildClassicScreenSvg(classic: FeaturedArcadeClassic): string {
  const slug = classic.slug.toLowerCase();

  if (slug === 'minecraft') {
    return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="mcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0e4f73"/></linearGradient>
      </defs>
      <rect width="320" height="150" fill="url(#mcSky)"/>
      <rect x="248" y="16" width="24" height="24" fill="#fde047"/>
      <rect x="24" y="22" width="46" height="10" fill="#e0f2fe" opacity="0.85"/>
      <rect x="132" y="14" width="60" height="10" fill="#e0f2fe" opacity="0.72"/>
      <g transform="translate(46 46)">
        <polygon points="36,0 72,18 36,36 0,18" fill="#84cc16" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="0,18 36,36 36,76 0,58" fill="#854d0e" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="72,18 36,36 36,76 72,58" fill="#633609" stroke="#1a2e05" stroke-width="2"/>
        <polygon points="0,18 36,36 36,48 0,30" fill="#65a30d"/>
        <polygon points="72,18 36,36 36,48 72,30" fill="#4d7c0f"/>
      </g>
      <g transform="translate(128 58)">
        <polygon points="30,0 60,15 30,30 0,15" fill="#ef4444" stroke="#450a0a" stroke-width="2"/>
        <polygon points="0,15 30,30 30,64 0,49" fill="#dc2626" stroke="#450a0a" stroke-width="2"/>
        <polygon points="60,15 30,30 30,64 60,49" fill="#991b1b" stroke="#450a0a" stroke-width="2"/>
        <polygon points="0,28 30,43 30,52 0,37" fill="#f8fafc"/>
        <polygon points="60,28 30,43 30,52 60,37" fill="#cbd5e1"/>
      </g>
      <g transform="translate(202 68)">
        <polygon points="26,0 52,13 26,26 0,13" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>
        <polygon points="0,13 26,26 26,56 0,43" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
        <polygon points="52,13 26,26 26,56 52,43" fill="#475569" stroke="#0f172a" stroke-width="2"/>
        <rect x="8" y="30" width="6" height="6" fill="#22d3ee"/>
        <rect x="34" y="34" width="6" height="6" fill="#22d3ee"/>
      </g>
      <rect x="0" y="130" width="320" height="20" fill="rgba(6,12,24,0.82)"/>
      <text x="12" y="143" fill="#a3e635" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">CLASSIC 0.30 · 10P CO-OP LINK</text>
      <text x="308" y="143" text-anchor="end" fill="#fde047" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">WEBGL</text>
    </svg>`;
  }

  if (slug === 'diablo') {
    return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="diaGlow" cx="50%" cy="46%" r="54%"><stop offset="0" stop-color="#dc2626" stop-opacity="0.65"/><stop offset="1" stop-color="#090307" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="320" height="150" fill="#0b0306"/>
      <rect width="320" height="150" fill="url(#diaGlow)"/>
      <path d="M98 124 V56 Q160 6 222 56 V124" fill="none" stroke="#7f1d1d" stroke-width="6"/>
      <path d="M112 124 V60 Q160 22 208 60 V124" fill="none" stroke="#b91c1c" stroke-width="2"/>
      <circle cx="160" cy="72" r="30" fill="none" stroke="#ef4444" stroke-width="2.2" opacity="0.88"/>
      <polygon points="160,44 176,94 134,63 186,63 144,94" fill="none" stroke="#f97316" stroke-width="2"/>
      <circle cx="54" cy="96" r="24" fill="#991b1b" stroke="#f59e0b" stroke-width="2.5"/>
      <path d="M36 102 A20 20 0 0 0 72 102 Z" fill="#ef4444"/>
      <circle cx="266" cy="96" r="24" fill="#1e3a8a" stroke="#f59e0b" stroke-width="2.5"/>
      <path d="M248 102 A20 20 0 0 0 284 102 Z" fill="#3b82f6"/>
      <rect x="0" y="130" width="320" height="20" fill="#14080b"/>
      <text x="54" y="143" text-anchor="middle" fill="#fca5a5" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">LIFE</text>
      <text x="160" y="143" text-anchor="middle" fill="#fde68a" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">TRISTRAM · WASM</text>
      <text x="266" y="143" text-anchor="middle" fill="#93c5fd" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">MANA</text>
    </svg>`;
  }

  if (slug === 'freedoom') {
    return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="150" fill="#0d1117"/>
      <polygon points="0,0 112,38 112,96 0,126" fill="#1f2937" stroke="#334155" stroke-width="1.5"/>
      <polygon points="320,0 208,38 208,96 320,126" fill="#1f2937" stroke="#334155" stroke-width="1.5"/>
      <rect x="112" y="38" width="96" height="58" fill="#061218" stroke="#22c55e" stroke-width="1.8"/>
      <polygon points="0,126 112,96 208,96 320,126" fill="#14291d"/>
      <line x1="160" y1="38" x2="160" y2="96" stroke="#22c55e" stroke-dasharray="4 3" stroke-width="1.5"/>
      <circle cx="160" cy="67" r="14" fill="none" stroke="#4ade80" stroke-width="2"/>
      <circle cx="160" cy="67" r="4" fill="#ef4444"/>
      <path d="M138 126 L148 92 L172 92 L182 126 Z" fill="#475569" stroke="#cbd5e1" stroke-width="1.8"/>
      <rect x="155" y="80" width="10" height="18" fill="#38bdf8"/>
      <rect x="0" y="126" width="320" height="24" fill="#18181b" stroke="#3f3f46" stroke-width="1"/>
      <text x="14" y="142" fill="#4ade80" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">PHASE 1+2 · 64 LEVELS</text>
      <text x="306" y="142" text-anchor="end" fill="#facc15" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">AMMO 200</text>
    </svg>`;
  }

  if (slug === 'doom-dos' || slug === 'doom') {
    return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="dmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#450a0a"/><stop offset="0.65" stop-color="#b91c1c"/><stop offset="1" stop-color="#f97316"/></linearGradient>
      </defs>
      <rect width="320" height="90" fill="url(#dmSky)"/>
      <polygon points="0,90 42,58 84,82 138,44 190,76 248,50 320,86 320,90" fill="#1c1917"/>
      <rect x="0" y="90" width="320" height="36" fill="#292524"/>
      <polygon points="0,90 88,90 0,126" fill="#44403c"/>
      <polygon points="320,90 232,90 320,126" fill="#44403c"/>
      <circle cx="152" cy="70" r="3" fill="#facc15"/>
      <circle cx="168" cy="70" r="3" fill="#facc15"/>
      <path d="M142 126 L152 86 L168 86 L178 126 Z" fill="#57534e" stroke="#a8a29e" stroke-width="2"/>
      <rect x="0" y="124" width="320" height="26" fill="#3f3f46" stroke="#71717a" stroke-width="1.5"/>
      <text x="16" y="141" fill="#ef4444" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">50 AMMO</text>
      <text x="160" y="141" text-anchor="middle" fill="#fde047" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">E1M1 · 1993</text>
      <text x="304" y="141" text-anchor="end" fill="#4ade80" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">100% HP</text>
    </svg>`;
  }

  if (slug === 'wolf3d' || slug.includes('wolf')) {
    return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="62" fill="#334155"/>
      <rect y="62" width="320" height="62" fill="#475569"/>
      <polygon points="0,0 106,30 106,94 0,124" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.5"/>
      <polygon points="320,0 214,30 214,94 320,124" fill="#1e40af" stroke="#60a5fa" stroke-width="1.5"/>
      <g stroke="#0f172a" stroke-width="1.5" opacity="0.65">
        <line x1="0" y1="36" x2="106" y2="50"/><line x1="0" y1="74" x2="106" y2="74"/>
        <line x1="320" y1="36" x2="214" y2="50"/><line x1="320" y1="74" x2="214" y2="74"/>
      </g>
      <rect x="106" y="30" width="108" height="64" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
      <rect x="136" y="42" width="48" height="52" fill="#38bdf8" fill-opacity="0.18" stroke="#38bdf8" stroke-width="1.6"/>
      <rect x="150" y="92" width="20" height="32" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <rect x="0" y="124" width="320" height="26" fill="#003a9b" stroke="#facc15" stroke-width="1.8"/>
      <text x="14" y="141" fill="#fde047" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">FLOOR 1</text>
      <text x="160" y="141" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">SCORE 001992</text>
      <text x="306" y="141" text-anchor="end" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">HP 100%</text>
    </svg>`;
  }

  if (slug === 'digger') {
    return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="150" fill="#6b1d45"/>
      <g fill="#420f2b">
        <rect x="20" y="28" width="280" height="24" rx="4"/>
        <rect x="20" y="28" width="26" height="86" rx="4"/>
        <rect x="146" y="28" width="26" height="86" rx="4"/>
        <rect x="146" y="90" width="154" height="24" rx="4"/>
      </g>
      <rect x="52" y="33" width="26" height="15" rx="3" fill="#f59e0b" stroke="#000" stroke-width="1.5"/>
      <rect x="76" y="36" width="8" height="9" fill="#22d3ee"/>
      <circle cx="58" cy="48" r="4" fill="#18181b"/><circle cx="72" cy="48" r="4" fill="#18181b"/>
      <polygon points="212,33 220,40 212,47 204,40" fill="#34d399"/>
      <polygon points="244,33 252,40 244,47 236,40" fill="#34d399"/>
      <polygon points="212,95 220,102 212,109 204,102" fill="#34d399"/>
      <circle cx="96" cy="72" r="10" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
      <text x="96" y="76" text-anchor="middle" fill="#451a03" font-family="JetBrains Mono, monospace" font-size="11" font-weight="800">$</text>
      <circle cx="266" cy="102" r="9" fill="#f43f5e" stroke="#f5f3ef" stroke-width="1.5"/>
      <rect x="0" y="0" width="320" height="20" fill="#0c0a12"/>
      <text x="12" y="13" fill="#22d3ee" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">019830</text>
      <text x="308" y="13" text-anchor="end" fill="#f59e0b" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">CGA · 1983</text>
    </svg>`;
  }

  return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="320" height="150" fill="#0c0d13"/>
    <g stroke="${escape(classic.accent)}" stroke-opacity="0.28" stroke-width="1">
      <line x1="0" y1="88" x2="320" y2="88"/><line x1="0" y1="106" x2="320" y2="106"/><line x1="0" y1="126" x2="320" y2="126"/>
      <line x1="160" y1="88" x2="24" y2="150"/><line x1="160" y1="88" x2="108" y2="150"/>
      <line x1="160" y1="88" x2="212" y2="150"/><line x1="160" y1="88" x2="296" y2="150"/>
    </g>
    <circle cx="160" cy="54" r="26" fill="${escape(classic.accent)}" fill-opacity="0.14" stroke="${escape(classic.accent)}" stroke-width="1.75"/>
    <g transform="translate(148 42)" fill="none" stroke="${escape(classic.accent)}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ARC_SVG_PATHS[classic.icon] ?? ARC_SVG_PATHS.gamepad}</g>
  </svg>`;
}

const ARCADE_HALL_STYLE = `
:root {
  --arc-bg: #0a0a0f;
  --arc-chassis: #111219;
  --arc-bezel: #14151d;
  --arc-bezel-hi: #1b1d28;
  --arc-ink: #f5f3ef;
  --arc-muted: #9a9aa8;
  --arc-dim: #6e7080;
  --arc-amber: #f59e0b;
  --arc-teal: #22d3ee;
  --arc-green: #34d399;
  --arc-red: #f87171;
  --arc-line: rgba(255, 255, 255, 0.10);
  --arc-line-hi: rgba(255, 255, 255, 0.18);
  --font-disp: 'Unbounded', system-ui, sans-serif;
  --font-sans: 'Manrope', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; min-height: 100%;
  background: var(--arc-bg);
  color: var(--arc-ink);
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 1.45;
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
a { color: inherit; text-decoration: none; }
button, input, select { font: inherit; color: inherit; }
:focus-visible { outline: 1.5px solid var(--arc-amber); outline-offset: 2px; }

/* ── Matte Dark Trinitron Hardware Backdrop (Subtle Brushed Sheen, Zero Slop) ── */
.arc-stage {
  position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
  background:
    radial-gradient(60% 34% at 50% -4%, rgba(245, 158, 11, 0.055), transparent 72%),
    radial-gradient(42% 30% at 88% 8%, rgba(34, 211, 238, 0.04), transparent 70%),
    linear-gradient(180deg, #0a0a0f 0%, #0d0e15 55%, #090a0e 100%);
}
.arc-stage::after {
  content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.7) 0%, transparent 72%);
}

/* ── Scoped Optional CRT Scanlines (Typography Stays Razor-Sharp) ── */
.arc-ico { flex-shrink: 0; display: inline-block; vertical-align: -2px; }
.arc-crt-overlay {
  position: fixed; inset: 0; z-index: 1; pointer-events: none;
  opacity: 0; transition: opacity 0.2s ease;
  background:
    repeating-linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0) 0px,
      rgba(0, 0, 0, 0) 2px,
      rgba(0, 0, 0, 0.22) 3px,
      rgba(0, 0, 0, 0.22) 4px
    );
}
body.crt-on .arc-crt-overlay { opacity: 1; }
body.crt-on .cab-screen::after {
  background:
    repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.26) 2px 4px),
    radial-gradient(ellipse at center, transparent 60%, rgba(0, 0, 0, 0.42) 100%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, transparent 32%, transparent 100%);
}
body.crt-on .arc-local-player::after {
  content: ''; position: absolute; inset: 0; z-index: 5; pointer-events: none;
  background:
    repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.24) 2px 4px),
    radial-gradient(ellipse at center, transparent 64%, rgba(0, 0, 0, 0.44) 100%);
}

/* ── Slim 48px Hardware Topbar (4 Items Clean) ── */
.arc-hud {
  position: sticky; top: 0; z-index: 40;
  height: 48px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: nowrap;
  padding: 0 clamp(14px, 2.6vw, 28px);
  background: rgba(10, 10, 15, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--arc-line);
}
.arc-hud-left, .arc-hud-right {
  display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; min-width: 0;
}
.arc-hud-brand {
  display: inline-flex; align-items: center; gap: 8px;
  height: 30px; padding: 0 10px; border-radius: 7px;
  background: var(--arc-bezel);
  border: 1px solid var(--arc-line);
  font-family: var(--font-disp); font-size: 11px; font-weight: 700; letter-spacing: 0.06em;
  color: var(--arc-ink); white-space: nowrap;
  transition: border-color 0.14s, background 0.14s;
}
.arc-hud-brand:hover { border-color: rgba(245, 158, 11, 0.45); background: var(--arc-bezel-hi); }
.arc-brand-mark { display: inline-flex; align-items: center; color: var(--arc-amber); }
.hud-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 30px; padding: 0 10px; border-radius: 7px;
  border: 1px solid var(--arc-line);
  background: var(--arc-bezel);
  color: var(--arc-ink); font-family: var(--font-sans); font-size: 12px; font-weight: 600;
  cursor: pointer; white-space: nowrap;
  transition: border-color 0.14s, background 0.14s, color 0.14s;
}
.hud-btn:hover {
  border-color: var(--arc-line-hi);
  background: var(--arc-bezel-hi);
}
.hud-btn.active {
  border-color: rgba(34, 211, 238, 0.45);
  background: rgba(34, 211, 238, 0.11);
  color: #a5f3fc;
}
.hud-pad {
  display: inline-flex; align-items: center; gap: 6px;
  height: 30px; padding: 0 10px; border-radius: 7px;
  border: 1px solid var(--arc-line);
  background: var(--arc-chassis);
  font-family: var(--font-mono); font-size: 11px; font-weight: 600; color: var(--arc-muted);
  white-space: nowrap;
}
.hud-pad i {
  width: 6px; height: 6px; border-radius: 50%;
  background: #525464; display: inline-block; flex-shrink: 0;
}
.hud-pad.ready {
  border-color: rgba(52, 211, 153, 0.45);
  background: rgba(52, 211, 153, 0.10);
  color: #a7f3d0;
}
.hud-pad.ready i { background: var(--arc-green); }

/* ── Main Hall Container ── */
.arc-wrap {
  position: relative; z-index: 10;
  max-width: 1320px; margin: 0 auto;
  padding: 16px clamp(14px, 2.6vw, 28px) 64px;
}

/* ── Compact Trinitron Hardware Marquee (~104px, Above-the-Fold Friendly) ── */
.arc-marquee {
  position: relative; overflow: hidden;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 18px;
  background: linear-gradient(180deg, #161822 0%, #111219 100%);
  border: 1px solid var(--arc-line);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 10px 28px rgba(0, 0, 0, 0.36);
}
.arc-marquee-rail {
  position: absolute; top: 0; left: 0; right: 0; height: 2px;
  background: linear-gradient(90deg, var(--arc-amber) 0%, rgba(245, 158, 11, 0.45) 38%, rgba(34, 211, 238, 0.35) 72%, transparent 100%);
}
.arc-marquee-inner {
  display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap;
}
.arc-marquee-copy { min-width: 0; flex: 1 1 420px; }
.arc-eyebrow {
  display: inline-flex; align-items: center; gap: 7px;
  font-family: var(--font-mono); font-size: 10.5px; font-weight: 700;
  letter-spacing: 0.09em; color: var(--arc-amber); text-transform: uppercase;
}
.arc-eyebrow i {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--arc-amber); display: inline-block;
}
.arc-marquee h1 {
  margin: 5px 0 4px;
  font-family: var(--font-disp);
  font-size: clamp(20px, 2.2vw, 26px);
  font-weight: 800; line-height: 1.15; letter-spacing: -0.02em;
  color: var(--arc-ink);
}
.arc-marquee-sub {
  margin: 0;
  font-family: var(--font-sans); font-size: 13px; font-weight: 500;
  color: var(--arc-muted); line-height: 1.35;
}
.arc-spec-strip {
  display: grid; grid-template-columns: repeat(4, minmax(66px, auto));
  background: #0c0d13;
  border: 1px solid var(--arc-line);
  border-radius: 9px;
  overflow: hidden;
  flex-shrink: 0;
}
.arc-spec-cell {
  padding: 9px 14px; text-align: center;
  border-left: 1px solid var(--arc-line);
}
.arc-spec-cell:first-child { border-left: 0; }
.arc-spec-cell strong {
  display: block; font-family: var(--font-mono); font-size: 17px; font-weight: 700;
  line-height: 1.1; font-variant-numeric: tabular-nums;
  color: var(--arc-ink);
}
.arc-spec-cell.amber strong { color: var(--arc-amber); }
.arc-spec-cell.teal strong { color: var(--arc-teal); }
.arc-spec-cell.green strong { color: var(--arc-green); }
.arc-spec-cell span {
  display: block; margin-top: 3px;
  font-family: var(--font-mono); font-size: 9.5px; font-weight: 600;
  letter-spacing: 0.08em; color: var(--arc-dim); text-transform: uppercase;
}

/* ── Compact Section Headers ── */
.arc-sec-head {
  display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  margin: 22px 0 12px;
}
.arc-sec-head.first { margin-top: 0; }
.arc-sec-title-wrap { display: inline-flex; align-items: center; gap: 9px; }
.arc-sec-tag {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  letter-spacing: 0.08em; text-transform: uppercase;
  padding: 3px 7px; border-radius: 5px;
  background: rgba(245, 158, 11, 0.10);
  border: 1px solid rgba(245, 158, 11, 0.28);
  color: var(--arc-amber);
}
.arc-sec-tag.teal {
  background: rgba(34, 211, 238, 0.10);
  border-color: rgba(34, 211, 238, 0.28);
  color: var(--arc-teal);
}
.arc-sec-head h2 {
  margin: 0; font-family: var(--font-disp);
  font-size: clamp(15px, 1.65vw, 18px); font-weight: 700; letter-spacing: -0.015em;
  color: var(--arc-ink);
}
.arc-sec-note {
  margin: 0; font-family: var(--font-sans); font-size: 12px; color: var(--arc-muted);
}

/* ═══════════════════════════════════════════════════════════
   SECTION 1: 6 FEATURED LEGEND CRT CABINET CARDS
   ═══════════════════════════════════════════════════════════ */
.cab-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.cab-card {
  position: relative;
  display: flex; flex-direction: column;
  border-radius: 12px;
  background: var(--arc-bezel);
  border: 1px solid var(--arc-line);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 8px 24px rgba(0, 0, 0, 0.38);
  overflow: hidden;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.cab-card:hover {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--cab-ac) 48%, rgba(255, 255, 255, 0.18));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 14px 32px rgba(0, 0, 0, 0.55);
}
/* Uniform Fixed-Height Cabinet Header — Zero Wrapping Across All 6 Titles */
.cab-marquee-top {
  height: 44px; flex: 0 0 44px;
  padding: 0 12px;
  background: linear-gradient(180deg, #191b26 0%, #14151d 100%);
  border-bottom: 1px solid var(--arc-line);
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: nowrap;
}
.cab-marquee-logo {
  display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 auto; overflow: hidden;
}
.cab-ico-box {
  width: 24px; height: 24px; border-radius: 6px; flex-shrink: 0;
  display: grid; place-items: center;
  background: color-mix(in srgb, var(--cab-ac) 14%, #0d0e14);
  border: 1px solid color-mix(in srgb, var(--cab-ac) 34%, rgba(255, 255, 255, 0.08));
  color: var(--cab-ac);
}
.cab-name {
  margin: 0; font-family: var(--font-disp); font-size: 12.5px; font-weight: 700; line-height: 1.2;
  color: var(--arc-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cab-stamp {
  flex-shrink: 0; white-space: nowrap;
  padding: 2px 7px; border-radius: 5px;
  background: #0c0d13;
  border: 1px solid rgba(255, 255, 255, 0.11);
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  color: var(--arc-muted); letter-spacing: 0.04em;
}
.cab-bezel {
  padding: 10px 12px 6px;
  background: #0e0f15;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}
.cab-screen {
  position: relative; height: 126px; width: 100%;
  border-radius: 8px; overflow: hidden;
  border: 1.5px solid #242634;
  background: #050609;
  box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.82);
}
.cab-svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.cab-screen::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background:
    repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.14) 2px 4px),
    linear-gradient(135deg, rgba(255, 255, 255, 0.07) 0%, transparent 32%, transparent 100%);
}
.cab-speaker {
  margin: 6px auto 0; width: 52%; height: 4px; border-radius: 99px;
  background: repeating-linear-gradient(90deg, #272938 0 4px, transparent 4px 8px);
  opacity: 0.75;
}
.cab-deck {
  flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
  padding: 10px 12px 12px;
}
.cab-meta-row {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
}
.cab-sub {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
  text-transform: uppercase; color: var(--cab-ac); white-space: nowrap;
}
.cab-pill {
  padding: 2px 6px; border-radius: 4px;
  background: rgba(255, 255, 255, 0.05); border: 1px solid var(--arc-line);
  font-family: var(--font-mono); font-size: 9.5px; font-weight: 700; color: var(--arc-muted);
  white-space: nowrap;
}
.cab-desc {
  margin: 4px 0 0; font-family: var(--font-sans); font-size: 12px; line-height: 1.42;
  color: #c2c2cf;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  min-height: 34px;
}
.cab-ctrl-hint {
  display: flex; align-items: center; gap: 6px;
  padding: 5px 8px; border-radius: 6px;
  background: #0d0e14; border: 1px solid rgba(255, 255, 255, 0.07);
  font-family: var(--font-mono); font-size: 10px; color: var(--arc-muted);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cab-ctrl-hint span { overflow: hidden; text-overflow: ellipsis; }
.cab-coin-btn {
  display: flex; align-items: center; justify-content: center; gap: 7px;
  width: 100%; height: 35px; border-radius: 8px;
  background: rgba(245, 158, 11, 0.12);
  color: #fcd34d;
  font-family: var(--font-mono); font-size: 11px; font-weight: 700; letter-spacing: 0.06em;
  border: 1px solid rgba(245, 158, 11, 0.36);
  transition: background 0.14s, color 0.14s, border-color 0.14s, transform 0.1s;
}
.cab-coin-btn:hover {
  background: var(--arc-amber);
  border-color: var(--arc-amber);
  color: #0a0a0f;
}
.cab-coin-btn:active { transform: translateY(1px); }

/* ═══════════════════════════════════════════════════════════
   SECTION 2: 320+ CONSOLE CARTRIDGE SHELF
   ═══════════════════════════════════════════════════════════ */
.shelf-panel {
  padding: 12px; border-radius: 12px; margin-bottom: 16px;
  background: var(--arc-bezel);
  border: 1px solid var(--arc-line);
  display: flex; flex-direction: column; gap: 10px;
}
.shelf-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.shelf-tab {
  display: inline-flex; align-items: center; gap: 6px;
  height: 32px; padding: 0 11px; border-radius: 8px;
  border: 1px solid var(--arc-line);
  background: var(--arc-chassis);
  color: var(--arc-muted); font-family: var(--font-sans); font-size: 12px; font-weight: 600;
  cursor: pointer; transition: border-color 0.14s, color 0.14s, background 0.14s;
}
.shelf-tab:hover {
  border-color: color-mix(in srgb, var(--tab-ac, var(--arc-teal)) 55%, rgba(255, 255, 255, 0.2));
  color: var(--arc-ink);
  background: var(--arc-bezel-hi);
}
.shelf-tab.active {
  background: var(--tab-ac, var(--arc-teal));
  border-color: transparent;
  color: #0a0a0f;
  font-weight: 700;
}
.shelf-tab-cnt {
  padding: 1px 6px; border-radius: 999px;
  background: rgba(0, 0, 0, 0.24);
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
}
.shelf-search-row {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}
.shelf-search-box {
  position: relative; flex: 1; min-width: 240px;
}
.shelf-search-box input {
  width: 100%; height: 38px; padding: 0 34px 0 36px; border-radius: 8px;
  border: 1px solid var(--arc-line);
  background: var(--arc-bg);
  color: var(--arc-ink); font-family: var(--font-sans); font-size: 13px; font-weight: 500;
  outline: none; transition: border-color 0.14s, box-shadow 0.14s;
}
.shelf-search-box input::placeholder { color: var(--arc-dim); }
.shelf-search-box input:focus {
  border-color: rgba(34, 211, 238, 0.65);
  box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.12);
}
.shelf-search-ico {
  position: absolute; left: 11px; top: 50%; transform: translateY(-50%);
  pointer-events: none; color: var(--arc-dim);
}
.shelf-search-clr {
  position: absolute; right: 7px; top: 50%; transform: translateY(-50%);
  width: 24px; height: 24px; border-radius: 6px; border: 0;
  background: rgba(255, 255, 255, 0.08); color: var(--arc-ink); cursor: pointer;
  display: none; place-items: center;
}
.shelf-search-clr.on { display: grid; }
.shelf-rnd-btn {
  display: inline-flex; align-items: center; gap: 7px;
  height: 38px; padding: 0 14px; border-radius: 8px;
  border: 1px solid var(--arc-amber);
  background: var(--arc-amber);
  color: #0a0a0f; font-family: var(--font-sans); font-size: 12.5px; font-weight: 700;
  cursor: pointer; white-space: nowrap;
  transition: filter 0.14s, transform 0.1s;
}
.shelf-rnd-btn:hover { filter: brightness(1.08); }
.shelf-rnd-btn:active { transform: translateY(1px); }
.shelf-status-line {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  font-family: var(--font-mono); font-size: 11px; color: var(--arc-muted);
}

/* ── PHYSICAL CARTRIDGE GRID ── */
.cart-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(216px, 1fr));
  gap: 14px;
}

.cart {
  position: relative;
  display: flex; flex-direction: column;
  min-height: 196px;
  padding: 11px;
  text-decoration: none;
  transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
  overflow: hidden;
  isolation: isolate;
}
.cart:hover { transform: translateY(-4px); }
.cart-top-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  margin-bottom: 8px; min-height: 20px; position: relative; z-index: 2;
}
.cart-mold {
  font-family: var(--font-mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.04em;
  opacity: 0.9; text-transform: uppercase;
}
.cart-sys-ico { display: inline-flex; align-items: center; opacity: 0.85; }
.cart-label {
  flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
  padding: 9px 10px; position: relative; z-index: 2;
  border-radius: 6px;
}
.cart-title {
  margin: 0; font-family: var(--font-disp); font-size: 12px; font-weight: 700;
  line-height: 1.25; word-break: break-word;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.cart-author {
  margin-top: 3px;
  font-family: var(--font-sans); font-size: 11px; font-weight: 600; opacity: 0.86;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cart-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  margin-top: auto; padding-top: 6px;
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; letter-spacing: 0.04em;
}
.cart-play-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 7px; border-radius: 4px;
  font-family: var(--font-mono); font-size: 9.5px; font-weight: 700; letter-spacing: 0.05em;
}

/* 1) NES / Денди — Classic Grey Ribbed Shell + Red Label Stripe */
.cart-nes {
  border-radius: 7px 7px 5px 5px;
  background: linear-gradient(180deg, #bfc5ce 0%, #a8aeb8 54%, #9299a4 100%);
  border: 1.5px solid #6b7280;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), inset 0 -7px 0 #767d8a, 0 8px 20px rgba(0, 0, 0, 0.45);
  color: #111827;
}
.cart-nes::before {
  content: ''; position: absolute; top: 0; left: 10px; width: 38px; height: 38px;
  background: repeating-linear-gradient(180deg, #747b87 0 3px, #b4bac4 3px 6px);
  border-left: 1px solid #69707d; border-right: 1px solid #69707d;
  opacity: 0.9; pointer-events: none;
}
.cart-nes::after {
  content: ''; position: absolute; bottom: 0; left: 26%; right: 26%; height: 6px;
  background: repeating-linear-gradient(90deg, #374151 0 3px, #1f2937 3px 6px);
  border-radius: 3px 3px 0 0; pointer-events: none;
}
.cart-nes .cart-top-bar { padding-left: 44px; }
.cart-nes .cart-mold, .cart-nes .cart-sys-ico { color: #374151; }
.cart-nes .cart-label {
  background: linear-gradient(180deg, #16171d 0%, #20222b 100%);
  border: 1.5px solid #09090b;
  border-top: 6px solid #dc2626;
  color: #f5f3ef;
}
.cart-nes .cart-author { color: #fca5a5; }
.cart-nes .cart-foot { border-top: 1px solid rgba(255, 255, 255, 0.12); color: #cbd5e1; }
.cart-nes .cart-play-tag { background: #dc2626; color: #fff; }
.cart-nes:hover { box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.6), 0 12px 26px rgba(0, 0, 0, 0.65); }

/* 2) Sega Mega Drive — Curved Matte-Black Shell + Blue Side Grid */
.cart-sega {
  border-radius: 22px 22px 7px 7px;
  background: linear-gradient(180deg, #1d202b 0%, #12141c 44%, #0b0c12 100%);
  border: 1.5px solid #2b3245;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 5px 0 0 #0284c7, 0 10px 22px rgba(0, 0, 0, 0.55);
  color: #f5f3ef;
}
.cart-sega::before {
  content: ''; position: absolute; top: 0; left: 5px; bottom: 0; width: 12px;
  background-image:
    linear-gradient(to bottom, rgba(56, 189, 248, 0.42) 1px, transparent 1px),
    linear-gradient(to right, rgba(56, 189, 248, 0.26) 1px, transparent 1px);
  background-size: 6px 6px;
  opacity: 0.78; pointer-events: none;
}
.cart-sega .cart-top-bar { padding-left: 14px; }
.cart-sega .cart-mold, .cart-sega .cart-sys-ico { color: #38bdf8; }
.cart-sega .cart-label {
  margin-left: 12px;
  background: linear-gradient(155deg, #0d1a2d 0%, #0a0e18 100%);
  border: 1px solid rgba(56, 189, 248, 0.45);
  color: #f5f3ef;
}
.cart-sega .cart-author { color: #7dd3fc; }
.cart-sega .cart-foot { border-top: 1px solid rgba(56, 189, 248, 0.2); color: #93c5fd; }
.cart-sega .cart-play-tag { background: #0284c7; color: #ffffff; }
.cart-sega:hover { border-color: #38bdf8; }

/* 3) SNES — Sculpted Grey Shell + 4 Super Famicom Dots */
.cart-snes {
  border-radius: 16px 16px 7px 7px;
  background: linear-gradient(180deg, #d2d0df 0%, #bbb8cb 55%, #a39fb5 100%);
  border: 1.5px solid #7a7691;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), inset 8px 0 0 rgba(100, 96, 128, 0.2), inset -8px 0 0 rgba(100, 96, 128, 0.2), 0 10px 22px rgba(0, 0, 0, 0.48);
  color: #1e1b4b;
}
.cart-snes .cart-mold { color: #4338ca; }
.cart-snes-dots { display: inline-flex; align-items: center; gap: 3px; }
.cart-snes-dots i {
  width: 7px; height: 7px; border-radius: 50%; display: inline-block;
  border: 1px solid rgba(0, 0, 0, 0.25);
}
.cart-snes .cart-label {
  background: linear-gradient(180deg, #f8f7fc 0%, #eae7f4 100%);
  border: 1.5px solid #4f46e5;
  border-top: 5px solid #6366f1;
  color: #1e1b4b;
}
.cart-snes .cart-author { color: #4f46e5; }
.cart-snes .cart-foot { border-top: 1px solid rgba(79, 70, 229, 0.2); color: #3730a3; }
.cart-snes .cart-play-tag { background: #4f46e5; color: #ffffff; }

/* 4) GBA — Compact Slate-Indigo Shell */
.cart-gba {
  border-radius: 12px 12px 8px 8px;
  background: linear-gradient(180deg, #3730a3 0%, #272270 48%, #1a1847 100%);
  border: 1.5px solid #5b5bd6;
  box-shadow: inset 0 8px 0 rgba(10, 9, 32, 0.42), 0 10px 22px rgba(0, 0, 0, 0.52);
  color: #eef2ff;
}
.cart-gba .cart-top-bar {
  background: rgba(12, 11, 34, 0.65);
  border: 1px solid rgba(129, 140, 248, 0.35);
  border-radius: 999px; padding: 2px 9px;
}
.cart-gba .cart-mold, .cart-gba .cart-sys-ico { color: #c7d2fe; }
.cart-gba .cart-label {
  background: linear-gradient(145deg, #141333 0%, #221f54 100%);
  border: 1.5px solid #818cf8;
  color: #ffffff;
}
.cart-gba .cart-author { color: #a5b4fc; }
.cart-gba .cart-foot { border-top: 1px solid rgba(165, 180, 252, 0.22); color: #c7d2fe; }
.cart-gba .cart-play-tag { background: #818cf8; color: #0c0b22; }
.cart-gba:hover { border-color: #a5b4fc; }

/* 5) GBC — Translucent Smoked-Violet Cartridge with PCB Trace Pattern */
.cart-gbc {
  border-radius: 12px 12px 7px 7px;
  background:
    radial-gradient(circle at 82% 24%, rgba(226, 232, 240, 0.22) 0 13px, transparent 14px),
    repeating-linear-gradient(90deg, rgba(245, 158, 11, 0.10) 0 2px, transparent 2px 14px),
    repeating-linear-gradient(180deg, rgba(52, 211, 153, 0.08) 0 2px, transparent 2px 18px),
    linear-gradient(160deg, rgba(107, 33, 168, 0.62) 0%, rgba(71, 24, 112, 0.76) 55%, rgba(41, 14, 68, 0.88) 100%);
  border: 1.5px solid rgba(192, 132, 252, 0.42);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 10px 22px rgba(0, 0, 0, 0.54);
  color: #f5f3ef;
}
.cart-gbc .cart-top-bar {
  border-radius: 999px; padding: 2px 8px;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(216, 180, 254, 0.28);
}
.cart-gbc .cart-mold, .cart-gbc .cart-sys-ico { color: #e9d5ff; }
.cart-gbc .cart-label {
  background: rgba(14, 10, 24, 0.88);
  border: 1px solid rgba(192, 132, 252, 0.55);
  color: #f5f3ef;
}
.cart-gbc .cart-author { color: #d8b4fe; }
.cart-gbc .cart-foot { border-top: 1px solid rgba(192, 132, 252, 0.24); color: #e9d5ff; }
.cart-gbc .cart-play-tag { background: #c084fc; color: #12081f; }
.cart-gbc:hover { border-color: #d8b4fe; }

/* 6) Sega Master System — Retro White Grid Card */
.cart-sms {
  border-radius: 8px;
  background-color: #eef0f5;
  background-image:
    linear-gradient(to right, rgba(148, 163, 184, 0.32) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.32) 1px, transparent 1px);
  background-size: 14px 14px;
  border: 1.5px solid #94a3b8;
  box-shadow: inset 0 1px 0 #ffffff, 0 10px 22px rgba(0, 0, 0, 0.45);
  color: #0f172a;
}
.cart-sms .cart-top-bar {
  background: #dc2626; margin: -11px -11px 9px -11px; padding: 6px 11px;
  border-bottom: 1.5px solid #0f172a;
}
.cart-sms .cart-mold, .cart-sms .cart-sys-ico { color: #ffffff; opacity: 1; }
.cart-sms .cart-label {
  background: rgba(255, 255, 255, 0.92);
  border: 1.5px solid #0f172a;
  color: #0f172a;
}
.cart-sms .cart-author { color: #b91c1c; }
.cart-sms .cart-foot { border-top: 1px solid #cbd5e1; color: #334155; }
.cart-sms .cart-play-tag { background: #dc2626; color: #ffffff; }
.cart-sms:hover { border-color: var(--arc-amber); }

/* Loading skeleton & pagination */
.cart-skel {
  min-height: 196px; border-radius: 10px;
  background: linear-gradient(110deg, rgba(255, 255, 255, 0.03) 25%, rgba(255, 255, 255, 0.07) 50%, rgba(255, 255, 255, 0.03) 75%);
  background-size: 200% 100%;
  border: 1px solid var(--arc-line);
  animation: arcShimmer 1.4s ease-in-out infinite;
}
@keyframes arcShimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
.shelf-empty {
  grid-column: 1 / -1; text-align: center; padding: 34px 18px;
  border-radius: 12px; background: var(--arc-bezel);
  border: 1px dashed var(--arc-line-hi);
  color: var(--arc-muted);
}
.shelf-empty-ico { color: var(--arc-amber); margin-bottom: 8px; display: inline-flex; }
.shelf-more-wrap {
  margin-top: 18px; display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap;
}
.shelf-more-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 36px; padding: 0 18px; border-radius: 8px;
  border: 1px solid rgba(34, 211, 238, 0.45);
  background: rgba(34, 211, 238, 0.10);
  color: #a5f3fc; font-family: var(--font-mono); font-size: 11px; font-weight: 700; letter-spacing: 0.05em;
  cursor: pointer; transition: background 0.14s, color 0.14s, border-color 0.14s;
}
.shelf-more-btn:hover {
  background: var(--arc-teal); border-color: var(--arc-teal); color: #0a0a0f;
}
.shelf-more-btn.sec {
  border-color: var(--arc-line);
  background: var(--arc-bezel);
  color: var(--arc-muted);
}
.shelf-more-btn.sec:hover { background: var(--arc-bezel-hi); border-color: var(--arc-line-hi); color: var(--arc-ink); }

/* ═══════════════════════════════════════════════════════════
   SECTION 3: LOCAL ROM DROP-IN SLOT (COLLAPSED DRAWER)
   ═══════════════════════════════════════════════════════════ */
.arc-local-drawer {
  margin-top: 28px; border-radius: 12px;
  background: var(--arc-bezel);
  border: 1px solid var(--arc-line);
  overflow: hidden;
}
.arc-local-drawer summary {
  list-style: none; cursor: pointer;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 16px;
  font-family: var(--font-sans); font-size: 13px; font-weight: 600; color: var(--arc-ink);
  background: linear-gradient(180deg, #171923 0%, #14151d 100%);
}
.arc-local-drawer summary::-webkit-details-marker { display: none; }
.arc-local-body {
  padding: 16px; border-top: 1px solid var(--arc-line);
  display: flex; flex-direction: column; gap: 12px;
}
.arc-local-row {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
}
.arc-local-row select {
  height: 34px; padding: 0 10px; border-radius: 7px;
  background: var(--arc-bg); border: 1px solid var(--arc-line-hi);
  color: var(--arc-ink); font-size: 12px; font-weight: 600;
}
.arc-drop-zone {
  padding: 22px 16px; border-radius: 10px; text-align: center; cursor: pointer;
  background: var(--arc-bg);
  border: 1.5px dashed rgba(255, 255, 255, 0.18);
  transition: border-color 0.15s, background 0.15s;
}
.arc-drop-zone:hover, .arc-drop-zone.dragover {
  border-color: var(--arc-amber);
  background: rgba(245, 158, 11, 0.06);
}
.arc-drop-zone strong {
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 13.5px; font-weight: 700; color: var(--arc-ink); margin-bottom: 5px;
}
.arc-drop-zone span { display: block; font-size: 11.5px; color: var(--arc-muted); }
.arc-local-player {
  display: none; position: relative; width: 100%; height: min(70vh, 560px);
  border-radius: 10px; overflow: hidden;
  background: #000; border: 1.5px solid var(--arc-line-hi);
}
.arc-local-player.on { display: block; }
.arc-local-player iframe { width: 100%; height: 100%; border: 0; display: block; }

/* ── Footer & Toast ── */
.arc-footer {
  margin-top: 34px; padding-top: 16px;
  border-top: 1px solid var(--arc-line);
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  font-family: var(--font-mono); font-size: 11px; color: var(--arc-dim);
}
.arc-toast {
  position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%) translateY(18px);
  z-index: 95; opacity: 0; pointer-events: none;
  padding: 9px 15px; border-radius: 8px;
  background: #14151d;
  border: 1px solid rgba(34, 211, 238, 0.45);
  color: var(--arc-ink); font-family: var(--font-sans); font-size: 12px; font-weight: 600;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
  transition: opacity 0.2s, transform 0.2s;
}
.arc-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

@media (max-width: 1060px) {
  .cab-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .cab-grid { grid-template-columns: 1fr; }
  .arc-spec-strip { grid-template-columns: repeat(4, 1fr); width: 100%; }
  .arc-spec-cell { padding: 8px 6px; }
  .cart-grid { grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 10px; }
}
`;

export const ARCADE_HALL_CLIENT_SCRIPT = `(function () {
  'use strict';

  var PAGE_SIZE = 48;
  var HALL_CRT_KEY = 'arcade_hall_crt_mode';
  var TV_ICO = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="17 2 12 5 7 2"/></svg>';
  var PLAY_ICO = '<svg class="arc-ico" width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  var EMPTY_ICO = '<svg class="arc-ico" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="0.9" fill="currentColor"/><circle cx="17.5" cy="13" r="0.9" fill="currentColor"/></svg>';
  var CONSOLE_SVG_PATHS = {
    nes: '<rect x="2" y="7" width="20" height="10" rx="1.5"/><line x1="5.5" y1="12" x2="9.5" y2="12"/><line x1="7.5" y1="10" x2="7.5" y2="14"/><circle cx="15.5" cy="12.5" r="1.1"/><circle cx="18.5" cy="12.5" r="1.1"/>',
    md: '<path d="M5 7h14a4 4 0 0 1 3 6.6L20 17a2 2 0 0 1-3 .2L15 15H9l-2 2.2A2 2 0 0 1 4 17l-2-3.4A4 4 0 0 1 5 7z"/><circle cx="15" cy="11" r="0.9" fill="currentColor"/><circle cx="17.5" cy="10" r="0.9" fill="currentColor"/>',
    gba: '<rect x="2" y="6" width="20" height="12" rx="4"/><rect x="8" y="8.5" width="8" height="7" rx="1"/><line x1="5" y1="12" x2="6.5" y2="12"/><circle cx="18.5" cy="12" r="0.9" fill="currentColor"/>',
    snes: '<rect x="2" y="7" width="20" height="10" rx="5"/><line x1="5.5" y1="12" x2="9" y2="12"/><line x1="7.25" y1="10.25" x2="7.25" y2="13.75"/><circle cx="15.5" cy="10.5" r="0.85" fill="currentColor"/><circle cx="18" cy="12" r="0.85" fill="currentColor"/>',
    gbc: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><rect x="8.5" y="5" width="7" height="6" rx="0.8"/><line x1="8.5" y1="15.5" x2="11.5" y2="15.5"/><line x1="10" y1="14" x2="10" y2="17"/><circle cx="15" cy="15" r="0.9" fill="currentColor"/>',
    sms: '<rect x="4" y="4" width="16" height="16" rx="2"/><line x1="4" y1="9" x2="20" y2="9"/><line x1="9" y1="9" x2="9" y2="20"/><line x1="15" y1="9" x2="15" y2="20"/>',
  };

  var bootEl = document.getElementById('arcBootData');
  var boot = { consoles: [], classics: [], initialGames: [] };
  if (bootEl && bootEl.textContent) {
    try {
      boot = JSON.parse(bootEl.textContent);
    } catch (_err) {
      boot = { consoles: [], classics: [], initialGames: [] };
    }
  }

  var consolesById = {};
  var i;
  for (i = 0; i < (boot.consoles || []).length; i++) {
    var cm = boot.consoles[i];
    if (cm && cm.id) consolesById[cm.id] = cm;
  }

  var state = {
    allGames: Array.isArray(boot.initialGames) ? boot.initialGames.slice() : [],
    filtered: [],
    activeConsole: 'all',
    query: '',
    shown: PAGE_SIZE,
    loaded: false,
    localBlobUrl: null,
  };

  var gridEl = document.getElementById('arcCartGrid');
  var searchEl = document.getElementById('arcSearch');
  var clearBtn = document.getElementById('arcSearchClear');
  var statusEl = document.getElementById('arcShelfStatus');
  var moreWrap = document.getElementById('arcMoreWrap');
  var moreBtn = document.getElementById('arcMoreBtn');
  var allBtn = document.getElementById('arcShowAllBtn');
  var totalStatEl = document.getElementById('arcStatTotal');
  var toastEl = document.getElementById('arcToast');
  var crtBtn = document.getElementById('arcCrtBtn');
  var padBadge = document.getElementById('arcPadStatus');
  var padText = document.getElementById('arcPadText');
  var shelfRndBtn = document.getElementById('arcShelfRandom');

  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveShellClass(consoleId) {
    var meta = consolesById[consoleId];
    if (meta && meta.shellClass) return meta.shellClass;
    var k = String(consoleId || '').toLowerCase();
    if (k === 'nes') return 'cart-nes';
    if (k === 'md' || k === 'segamd' || k === 'sega') return 'cart-sega';
    if (k === 'snes') return 'cart-snes';
    if (k === 'gba') return 'cart-gba';
    if (k === 'gbc' || k === 'gb') return 'cart-gbc';
    if (k === 'sms' || k === 'segams') return 'cart-sms';
    return 'cart-nes';
  }

  function resolveConsoleTag(consoleId) {
    var meta = consolesById[consoleId];
    if (meta && meta.bitTag) return meta.bitTag;
    return String(consoleId || 'ROM').toUpperCase();
  }

  function resolveConsoleSvg(consoleId) {
    var k = String(consoleId || 'nes').toLowerCase();
    var p = CONSOLE_SVG_PATHS[k] || CONSOLE_SVG_PATHS.nes;
    return '<span class="cart-sys-ico" aria-hidden="true"><svg class="arc-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg></span>';
  }

  function getGameSizeLabel(g) {
    if (g.sizeKb && isFinite(Number(g.sizeKb))) {
      var kb = Number(g.sizeKb);
      return kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB';
    }
    var bytes = Number(g.sizeBytes || 0);
    if (!bytes || !isFinite(bytes)) return '';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  /* ── CRT Mode Toggle (Hall Defaults OFF so Typography Stays Razor-Sharp) ── */
  function applyCrt(on) {
    document.body.classList.toggle('crt-on', !!on);
    if (crtBtn) {
      crtBtn.classList.toggle('active', !!on);
      crtBtn.innerHTML = TV_ICO + '<span>' + (on ? 'CRT · ВКЛ' : 'CRT') + '</span>';
    }
    try {
      localStorage.setItem(HALL_CRT_KEY, on ? '1' : '0');
    } catch (_err) {
      /* ignore storage block */
    }
  }
  var initialCrt = false;
  try {
    if (localStorage.getItem(HALL_CRT_KEY) === '1') initialCrt = true;
  } catch (_err) {
    initialCrt = false;
  }
  applyCrt(initialCrt);
  if (crtBtn) {
    crtBtn.addEventListener('click', function () {
      applyCrt(!document.body.classList.contains('crt-on'));
    });
  }

  /* ── Gamepad Plug-and-Play Live Detector ── */
  function refreshGamepad() {
    if (!padBadge || !padText) return;
    var pads = [];
    if (navigator.getGamepads) {
      try {
        var raw = navigator.getGamepads();
        for (var p = 0; p < raw.length; p++) {
          if (raw[p] && raw[p].connected) pads.push(raw[p]);
        }
      } catch (_err) {
        pads = [];
      }
    }
    if (pads.length > 0) {
      padBadge.classList.add('ready');
      padBadge.title = pads[0].id || 'Gamepad connected';
      padText.textContent = pads.length > 1 ? 'Пад ×' + pads.length : 'Пад OK';
    } else {
      padBadge.classList.remove('ready');
      padBadge.title = 'Подключите Xbox / DualSense / USB геймпад и нажмите любую кнопку';
      padText.textContent = 'Пад';
    }
  }
  window.addEventListener('gamepadconnected', function (ev) {
    refreshGamepad();
    var name = ev && ev.gamepad && ev.gamepad.id ? ev.gamepad.id.slice(0, 32) : 'Контроллер';
    showToast('Геймпад подключён: ' + name);
  });
  window.addEventListener('gamepaddisconnected', refreshGamepad);
  refreshGamepad();
  setInterval(refreshGamepad, 2500);

  /* ── Console Counts & Filtering ── */
  function updateCounts(byConsole, total) {
    var counts = {};
    if (byConsole && typeof byConsole === 'object') {
      var keys = Object.keys(byConsole);
      for (var k = 0; k < keys.length; k++) {
        counts[keys[k]] = Number(byConsole[keys[k]]) || 0;
      }
    } else {
      for (var g = 0; g < state.allGames.length; g++) {
        var cid = String(state.allGames[g].consoleId || 'nes');
        counts[cid] = (counts[cid] || 0) + 1;
      }
    }
    var sum = typeof total === 'number' && total >= 0 ? total : state.allGames.length;
    if (totalStatEl && sum > 0) {
      totalStatEl.textContent = String(sum);
    }
    var allBadge = document.querySelector('[data-count-for="all"]');
    if (allBadge) allBadge.textContent = String(sum);
    var badges = document.querySelectorAll('[data-count-for]');
    for (var b = 0; b < badges.length; b++) {
      var id = badges[b].getAttribute('data-count-for');
      if (id && id !== 'all') {
        badges[b].textContent = String(counts[id] || 0);
      }
    }
  }

  function renderCartridgeCard(g) {
    var cid = String(g.consoleId || 'nes');
    var fname = String(g.fileName || '');
    var title = String(g.title || fname);
    var author = g.author ? String(g.author).trim() : '';
    var sizeLbl = getGameSizeLabel(g);
    var shell = resolveShellClass(cid);
    var bitTag = resolveConsoleTag(cid);
    var href = '/arcade/play/' + encodeURIComponent(cid) + '/' + encodeURIComponent(fname);
    var topMark = shell === 'cart-snes'
      ? '<span class="cart-snes-dots" aria-hidden="true">' +
        '<i style="background:#ef4444"></i><i style="background:#facc15"></i>' +
        '<i style="background:#22c55e"></i><i style="background:#3b82f6"></i></span>'
      : resolveConsoleSvg(cid);

    return (
      '<a class="cart ' + escHtml(shell) + '" href="' + escHtml(href) + '" data-cid="' + escHtml(cid) + '">' +
        '<div class="cart-top-bar">' +
          '<span class="cart-mold">' + escHtml(bitTag) + '</span>' +
          topMark +
        '</div>' +
        '<div class="cart-label">' +
          '<div>' +
            '<h3 class="cart-title">' + escHtml(title) + '</h3>' +
            (author ? '<div class="cart-author">by ' + escHtml(author) + '</div>' : '') +
          '</div>' +
          '<div class="cart-foot">' +
            '<span>' + escHtml(sizeLbl || 'ROM') + '</span>' +
            '<span class="cart-play-tag">' + PLAY_ICO + ' PLAY</span>' +
          '</div>' +
        '</div>' +
      '</a>'
    );
  }

  var ARC_EN_LAY = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
  var ARC_RU_LAY = "йцукенгшщзхъфывапролджэячсмитьбю";
  var ARC_TR_RU = { 'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c','ч':'ch','ш':'sh','щ':'sh','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya' };
  var ARC_SYNONYMS = {
    'марио':'mario', 'соник':'sonic', 'мортал':'mortal', 'дум':'doom', 'диабло':'diablo',
    'майнкрафт':'minecraft', 'зельда':'zelda', 'контра':'contra', 'денди':'nes', 'сега':'sega',
    'геймбой':'gba', 'танчики':'tank battle', 'тетрис':'tetris', 'пакман':'pac', 'пещера':'cave',
    'гонки':'race racing', 'стрелялка':'shoot', 'платформер':'platform', 'покемон':'pokemon',
    'дракон':'dragon', 'рыцарь':'knight', 'ниндзя':'ninja', 'космос':'space', 'замки':'castle'
  };
  function arcFlipLayout(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var ei = ARC_EN_LAY.indexOf(ch);
      if (ei >= 0) { out += ARC_RU_LAY.charAt(ei); continue; }
      var ri = ARC_RU_LAY.indexOf(ch);
      if (ri >= 0) { out += ARC_EN_LAY.charAt(ri); continue; }
      out += ch;
    }
    return out;
  }
  function arcToLat(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      out += (ARC_TR_RU[c] !== undefined ? ARC_TR_RU[c] : c);
    }
    return out;
  }
  function arcNorm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function arcEditDist1(a, b) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return 2;
    var i = 0, j = 0, d = 0;
    while (i < la && j < lb) {
      if (a.charCodeAt(i) === b.charCodeAt(j)) { i++; j++; continue; }
      d++;
      if (d > 1) return 2;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    if (i < la || j < lb) d++;
    return d;
  }
  function buildArcadeQueryVariants(raw) {
    var out = [];
    function pushV(val) {
      var n = arcNorm(val);
      if (n && out.indexOf(n) === -1) out.push(n);
    }
    var low = String(raw || '').trim().toLowerCase();
    if (!low) return out;
    pushV(low);
    var fl = arcFlipLayout(low);
    pushV(fl);
    pushV(arcToLat(low));
    pushV(arcToLat(fl));
    var baseTokens = arcNorm(low).split(' ').concat(arcNorm(fl).split(' '));
    for (var i = 0; i < baseTokens.length; i++) {
      var syn = ARC_SYNONYMS[baseTokens[i]];
      if (syn) pushV(syn);
    }
    return out;
  }
  function arcadeMatchesVariants(hay, hayWords, variants) {
    for (var v = 0; v < variants.length; v++) {
      var qv = variants[v];
      if (hay.indexOf(qv) !== -1) return true;
      var toks = qv.split(' ').filter(Boolean);
      if (toks.length === 0) continue;
      var ok = true;
      for (var t = 0; t < toks.length; t++) {
        var tk = toks[t];
        var hit = hay.indexOf(tk) !== -1;
        if (!hit && tk.length >= 4) {
          for (var w = 0; w < hayWords.length; w++) {
            var hw = hayWords[w];
            if (hw.length >= 4 && arcEditDist1(tk, hw) <= 1) { hit = true; break; }
          }
        }
        if (!hit) { ok = false; break; }
      }
      if (ok) return true;
    }
    return false;
  }

  function applyFilterAndRender(resetPage) {
    if (resetPage) state.shown = PAGE_SIZE;
    var q = state.query.trim().toLowerCase();
    var qVariants = q ? buildArcadeQueryVariants(q) : [];
    var cid = state.activeConsole;

    state.filtered = state.allGames.filter(function (g) {
      if (cid !== 'all' && String(g.consoleId || '') !== cid) return false;
      if (!q) return true;
      var meta = consolesById[g.consoleId] || {};
      var hay = arcNorm(
        String(g.title || '') + ' ' +
        String(g.author || '') + ' ' +
        String(g.fileName || '') + ' ' +
        String(g.consoleId || '') + ' ' +
        String(meta.name || '')
      );
      var hayWords = hay.split(' ');
      return arcadeMatchesVariants(hay, hayWords, qVariants);
    });

    if (!gridEl) return;

    if (state.filtered.length === 0) {
      if (!state.loaded) {
        var skels = '';
        for (var s = 0; s < 12; s++) skels += '<div class="cart-skel" aria-hidden="true"></div>';
        gridEl.innerHTML = skels;
      } else {
        gridEl.innerHTML =
          '<div class="shelf-empty">' +
            '<div class="shelf-empty-ico">' + EMPTY_ICO + '</div>' +
            '<div><strong style="color:#f5f3ef">По запросу картриджей не найдено</strong></div>' +
            '<div style="margin-top:6px">Сбрось поиск или выбери другую консоль — на полке ждут сотни игр.</div>' +
          '</div>';
      }
      if (moreWrap) moreWrap.style.display = 'none';
      if (statusEl) {
        statusEl.textContent = state.loaded ? 'Найдено 0 картриджей' : 'Загружаем полку картриджей...';
      }
      return;
    }

    var slice = state.filtered.slice(0, state.shown);
    var html = [];
    for (var idx = 0; idx < slice.length; idx++) {
      html.push(renderCartridgeCard(slice[idx]));
    }
    gridEl.innerHTML = html.join('');

    var remaining = state.filtered.length - slice.length;
    if (statusEl) {
      statusEl.textContent =
        'Показано ' + slice.length + ' из ' + state.filtered.length + ' картриджей' +
        (q ? ' по запросу «' + state.query.trim() + '»' : '');
    }
    if (moreWrap) {
      moreWrap.style.display = remaining > 0 ? 'flex' : 'none';
    }
    if (moreBtn && remaining > 0) {
      var nextBatch = Math.min(PAGE_SIZE, remaining);
      moreBtn.textContent = 'ПОКАЗАТЬ ЕЩЁ (+' + nextBatch + ')';
    }
    if (allBtn && remaining > 0) {
      allBtn.textContent = 'ПОКАЗАТЬ ВСЕ (' + state.filtered.length + ')';
    }
  }

  /* ── Tab Clicks ── */
  var tabButtons = document.querySelectorAll('[data-console-tab]');
  for (var t = 0; t < tabButtons.length; t++) {
    tabButtons[t].addEventListener('click', function () {
      var chosen = this.getAttribute('data-console-tab') || 'all';
      state.activeConsole = chosen;
      for (var j = 0; j < tabButtons.length; j++) {
        tabButtons[j].classList.toggle('active', tabButtons[j].getAttribute('data-console-tab') === chosen);
      }
      applyFilterAndRender(true);
    });
  }

  /* ── Instant Search ── */
  if (searchEl) {
    searchEl.addEventListener('input', function () {
      state.query = searchEl.value || '';
      if (clearBtn) clearBtn.classList.toggle('on', state.query.length > 0);
      applyFilterAndRender(true);
    });
  }
  if (clearBtn && searchEl) {
    clearBtn.addEventListener('click', function () {
      searchEl.value = '';
      state.query = '';
      clearBtn.classList.remove('on');
      applyFilterAndRender(true);
      searchEl.focus();
    });
  }

  /* ── Pagination Buttons ── */
  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      state.shown += PAGE_SIZE;
      applyFilterAndRender(false);
    });
  }
  if (allBtn) {
    allBtn.addEventListener('click', function () {
      state.shown = state.filtered.length;
      applyFilterAndRender(false);
    });
  }

  /* ── Random Game Launcher ── */
  function launchRandom(useFilteredOnly) {
    var pool = useFilteredOnly && state.filtered.length > 0 ? state.filtered : state.allGames;
    if (pool.length > 0) {
      var pick = pool[Math.floor(Math.random() * pool.length)];
      window.location.href =
        '/arcade/play/' + encodeURIComponent(pick.consoleId) + '/' + encodeURIComponent(pick.fileName);
      return;
    }
    var classics = Array.isArray(boot.classics) ? boot.classics : [];
    if (classics.length > 0) {
      var cPick = classics[Math.floor(Math.random() * classics.length)];
      window.location.href = '/arcade/classic/' + encodeURIComponent(cPick);
    }
  }
  if (shelfRndBtn) {
    shelfRndBtn.addEventListener('click', function () {
      launchRandom(true);
    });
  }

  /* ── Auto-Load 320+ Catalog from /api/arcade/catalog ── */
  function loadCatalog() {
    applyFilterAndRender(true);
    fetch('/api/arcade/catalog', { headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        state.loaded = true;
        if (data && Array.isArray(data.games)) {
          state.allGames = data.games;
        }
        updateCounts(data && data.byConsole ? data.byConsole : null, data && data.total);
        applyFilterAndRender(true);
      })
      .catch(function () {
        state.loaded = true;
        if (state.allGames.length > 0) {
          updateCounts(null, state.allGames.length);
          applyFilterAndRender(true);
        } else if (gridEl) {
          gridEl.innerHTML =
            '<div class="shelf-empty">' +
              '<strong style="color:#f5f3ef">Не удалось загрузить каталог картриджей</strong>' +
              '<div style="margin-top:10px"><button type="button" class="shelf-more-btn" id="arcRetryBtn">Повторить загрузку</button></div>' +
            '</div>';
          var retry = document.getElementById('arcRetryBtn');
          if (retry) retry.addEventListener('click', function () { state.loaded = false; loadCatalog(); });
        }
      });
  }
  loadCatalog();

  /* ── Section 3: Local ROM Drop-In Slot (100% Browser-Side EmulatorJS) ── */
  var dropZone = document.getElementById('arcLocalDrop');
  var fileInput = document.getElementById('arcLocalFile');
  var coreSelect = document.getElementById('arcLocalCore');
  var localWrap = document.getElementById('arcLocalPlayer');
  var localLabel = document.getElementById('arcLocalNowPlaying');

  function detectCoreByExt(name) {
    var m = String(name || '').toLowerCase().match(/\\.([a-z0-9]+)$/);
    var ext = m ? m[1] : '';
    var map = {
      nes: 'nes', fds: 'nes', unf: 'nes',
      sfc: 'snes', smc: 'snes',
      md: 'segaMD', gen: 'segaMD', smd: 'segaMD', bin: 'segaMD',
      gba: 'gba',
      gb: 'gb', gbc: 'gb',
      sms: 'segaMS',
      gg: 'segaGG',
      n64: 'n64', z64: 'n64', v64: 'n64',
      nds: 'nds',
      iso: 'psx', chd: 'psx', cue: 'psx', pbp: 'psx',
      pce: 'pce',
      a26: 'atari2600',
    };
    return map[ext] || '';
  }

  function bootLocalRom(file) {
    if (!file || !localWrap) return;
    var prevBlobUrl = state.localBlobUrl;
    var blobUrl = URL.createObjectURL(file);
    state.localBlobUrl = blobUrl;

    var autoCore = detectCoreByExt(file.name);
    var chosenCore = (coreSelect && coreSelect.value && coreSelect.value !== 'auto')
      ? coreSelect.value
      : (autoCore || 'nes');

    var ejsBase = window.location.origin + '/api/arcade/ejs/';
    var cfg = JSON.stringify({
      core: chosenCore,
      url: blobUrl,
      name: file.name,
      ejsBase: ejsBase,
    }).replace(/</g, '\\\\u003c');

    var frameHtml =
      '<!doctype html><html><head><meta charset="utf-8"><style>' +
      'html,body,#g{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;color:#f5f3ef;font-family:monospace}' +
      '</style></head><body><div id="g"></div><' + 'script>' +
      'var c=' + cfg + ';' +
      'window.EJS_player="#g";' +
      'window.EJS_core=c.core;' +
      'window.EJS_gameUrl=c.url;' +
      'window.EJS_gameName=c.name;' +
      'window.EJS_pathtodata=c.ejsBase;' +
      'window.EJS_language="ru-RU";' +
      'window.EJS_color="#f59e0b";' +
      'window.EJS_startOnLoaded=true;' +
      '<' + '/script><' + 'script src="' + ejsBase + 'loader.js"><' + '/script>' +
      '</body></html>';

    localWrap.innerHTML = '';
    var iframe = document.createElement('iframe');
    iframe.setAttribute('allow', 'fullscreen; gamepad; autoplay');
    iframe.setAttribute('allowfullscreen', 'true');
    if (prevBlobUrl) {
      (function (oldUrl) {
        var revoked = false;
        function revokeOld() {
          if (revoked) return;
          revoked = true;
          try { URL.revokeObjectURL(oldUrl); } catch (_err) { /* ignore */ }
        }
        iframe.addEventListener('load', revokeOld, { once: true });
        setTimeout(revokeOld, 15000);
      })(prevBlobUrl);
    }
    iframe.srcdoc = frameHtml;
    localWrap.appendChild(iframe);
    localWrap.classList.add('on');
    if (localLabel) {
      localLabel.textContent = 'Запущено локально: ' + file.name + ' (ядро: ' + chosenCore + ')';
    }
    showToast('Локальный картридж вставлен: ' + file.name);
  }

  if (dropZone && fileInput) {
    dropZone.addEventListener('click', function () { fileInput.click(); });
    dropZone.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', function () {
      dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', function (ev) {
      ev.preventDefault();
      dropZone.classList.remove('dragover');
      var files = ev.dataTransfer && ev.dataTransfer.files;
      if (files && files[0]) bootLocalRom(files[0]);
    });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) bootLocalRom(fileInput.files[0]);
      fileInput.value = '';
    });
  }
})();`;

export function renderArcadeHallPage(options?: ArcadeHallPageOptions): string {
  const baseUrl = options?.publicBaseUrl?.replace(/\/$/, '') ?? '';
  const initialGames = options?.initialGames ?? [];

  const consolesClientMeta = ARCADE_CONSOLES.map((c) => ({
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    ejsCore: c.ejsCore,
    accent: c.accent,
    shellClass: c.shellClass,
    icon: c.icon,
    bitTag: CONSOLE_BIT_TAGS[c.id],
  }));

  const classicCardsHtml = FEATURED_ARCADE_CLASSICS.map((c) => {
    return `<article class="cab-card" style="--cab-ac:${escape(c.accent)}">
      <div class="cab-marquee-top">
        <div class="cab-marquee-logo">
          <span class="cab-ico-box" aria-hidden="true">${arcSvg(c.icon, 14)}</span>
          <h3 class="cab-name" title="${escape(c.title)}">${escape(c.title)}</h3>
        </div>
        <span class="cab-stamp">${escape(c.year)}</span>
      </div>
      <div class="cab-bezel">
        <div class="cab-screen">
          ${buildClassicScreenSvg(c)}
        </div>
        <div class="cab-speaker" aria-hidden="true"></div>
      </div>
      <div class="cab-deck">
        <div>
          <div class="cab-meta-row">
            <span class="cab-sub">${escape(c.genre)}</span>
            <span class="cab-pill">${escape(c.badge)}</span>
          </div>
          <p class="cab-desc">${escape(c.description)}</p>
        </div>
        <div class="cab-ctrl-hint" title="${escape(c.controls)}">${arcSvg('keyboard', 13)}<span>${escape(c.controls)}</span></div>
        <a class="cab-coin-btn" href="/arcade/classic/${encodeURIComponent(c.slug)}">${arcSvg('play', 11)} ЗАПУСТИТЬ КАБИНЕТ</a>
      </div>
    </article>`;
  }).join('\n');

  const consoleTabsHtml = [
    `<button type="button" class="shelf-tab active" data-console-tab="all" style="--tab-ac:#22d3ee">${arcSvg('grid', 13)} Все <span class="shelf-tab-cnt" data-count-for="all">…</span></button>`,
    ...ARCADE_CONSOLES.map(
      (c) =>
        `<button type="button" class="shelf-tab" data-console-tab="${escape(c.id)}" style="--tab-ac:${escape(c.accent)}">${arcSvg(c.icon, 13)} ${escape(c.name)} <span class="shelf-tab-cnt" data-count-for="${escape(c.id)}">0</span></button>`,
    ),
  ].join('\n');

  const bootPayload = safeJsonForHtml({
    consoles: consolesClientMeta,
    classics: FEATURED_ARCADE_CLASSICS.map((c) => c.slug),
    initialGames,
  });

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>ARCADE HALL — 320+ ретро-игр и легенд ПК прямо в браузере</title>
<meta name="description" content="Зал аркадных CRT-кабинетов: 320+ картриджей NES, Sega MD, GBA, SNES, GBC, Sega MS и 6 культовых легенд ПК — запуск в один клик с геймпадом и 2P Co-Op.">
<meta property="og:title" content="ARCADE HALL — 320+ ретро-игр из коробки">
<meta property="og:description" content="Вставляй картридж NES, Sega, SNES, GBA, GBC или запускай DOOM, Diablo I, Wolfenstein 3D и Minecraft Classic прямо в CRT-кабинете.">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/arcade`)}">` : ''}
<meta name="theme-color" content="#0a0a0f">
<link rel="icon" href="${ARCADE_FAVICON}">
${ARCADE_FONT_LINKS}
<style>${ARCADE_HALL_STYLE}</style>
</head>
<body>
<div class="arc-stage" aria-hidden="true"></div>
<div class="arc-crt-overlay" aria-hidden="true"></div>

<header class="arc-hud">
  <div class="arc-hud-left">
    <a class="hud-btn" href="/games">${arcSvg('arrowLeft', 14)}<span>Игры</span></a>
    <a class="arc-hud-brand" href="/arcade"><span class="arc-brand-mark">${arcSvg('gamepad', 15)}</span><span>ARCADE HALL</span></a>
  </div>
  <div class="arc-hud-right">
    <span class="hud-pad" id="arcPadStatus" title="Подключите геймпад Xbox / DualSense / USB"><i></i><span id="arcPadText">Пад</span></span>
    <button type="button" class="hud-btn" id="arcCrtBtn">${arcSvg('tv', 14)}<span>CRT</span></button>
  </div>
</header>

<main class="arc-wrap">
  <section class="arc-marquee">
    <div class="arc-marquee-rail" aria-hidden="true"></div>
    <div class="arc-marquee-inner">
      <div class="arc-marquee-copy">
        <div class="arc-eyebrow"><i></i><span>TRINITRON CABINET HALL · FREE PLAY · 2P CO-OP</span></div>
        <h1>ARCADE HALL</h1>
        <p class="arc-marquee-sub">6 классических ПК-кабинетов и полка из 320+ картриджей 6 консолей — запуск мгновенно в браузере.</p>
      </div>
      <div class="arc-spec-strip" aria-label="Сводка зала">
        <div class="arc-spec-cell amber"><strong id="arcStatTotal">320+</strong><span>ROM</span></div>
        <div class="arc-spec-cell"><strong>0${FEATURED_ARCADE_CLASSICS.length}</strong><span>WASM</span></div>
        <div class="arc-spec-cell teal"><strong>0${ARCADE_CONSOLES.length}</strong><span>СИСТЕМ</span></div>
        <div class="arc-spec-cell green"><strong>2P</strong><span>CO-OP</span></div>
      </div>
    </div>
  </section>

  <section aria-labelledby="secCabinetsTitle">
    <div class="arc-sec-head first">
      <div class="arc-sec-title-wrap">
        <span class="arc-sec-tag">HALL OF FAME</span>
        <h2 id="secCabinetsTitle">6 легендарных CRT-кабинетов</h2>
      </div>
      <p class="arc-sec-note">Нативные WASM / DOS / WebGL порты — без скачивания и внешних переходов</p>
    </div>
    <div class="cab-grid">
      ${classicCardsHtml}
    </div>
  </section>

  <section aria-labelledby="secShelfTitle">
    <div class="arc-sec-head">
      <div class="arc-sec-title-wrap">
        <span class="arc-sec-tag teal">EMULATORJS</span>
        <h2 id="secShelfTitle">Полка картриджей (320+ ROM)</h2>
      </div>
      <p class="arc-sec-note">6 ретро-систем с живым 2P WebRTC Co-Op и геймпадом Plug &amp; Play</p>
    </div>

    <div class="shelf-panel">
      <div class="shelf-tabs" role="tablist" aria-label="Фильтр консолей">
        ${consoleTabsHtml}
      </div>
      <div class="shelf-search-row">
        <div class="shelf-search-box">
          <span class="shelf-search-ico" aria-hidden="true">${arcSvg('search', 15)}</span>
          <input id="arcSearch" type="search" placeholder="Поиск по всем 320+ картриджам (название, автор, консоль)..." autocomplete="off">
          <button type="button" class="shelf-search-clr" id="arcSearchClear" aria-label="Очистить поиск">${arcSvg('close', 13)}</button>
        </div>
        <button type="button" class="shelf-rnd-btn" id="arcShelfRandom">${arcSvg('dice', 14)} Случайный картридж</button>
      </div>
      <div class="shelf-status-line">
        <span id="arcShelfStatus">Загружаем каталог картриджей...</span>
        <span>Xbox / DualSense / Switch Pro + клавиатура</span>
      </div>
    </div>

    <div class="cart-grid" id="arcCartGrid"></div>

    <div class="shelf-more-wrap" id="arcMoreWrap" style="display:none">
      <button type="button" class="shelf-more-btn" id="arcMoreBtn">ПОКАЗАТЬ ЕЩЁ</button>
      <button type="button" class="shelf-more-btn sec" id="arcShowAllBtn">ПОКАЗАТЬ ВСЕ</button>
    </div>
  </section>

  <details class="arc-local-drawer" id="arcLocalDrawer">
    <summary>
      <span style="display:inline-flex;align-items:center;gap:8px">${arcSvg('cart', 15)} Свой ROM-картридж с ПК (.nes, .sfc, .md, .gba, .gbc, .n64, .nds, .iso, .chd, .zip) — 100% локально</span>
      <a class="hud-btn" href="/arcade/local">${arcSvg('fullscreen', 14)} Открыть в CRT-кабинете</a>
    </summary>
    <div class="arc-local-body">
      <div class="arc-local-row">
        <label for="arcLocalCore" style="font-size:12px;color:#9a9aa8;font-weight:600">Система (для .zip/.bin):</label>
        <select id="arcLocalCore">
          <option value="auto">Авто-определение по расширению</option>
          <option value="nes">NES / Денди (.nes, .fds)</option>
          <option value="segaMD">Sega Mega Drive (.md, .gen, .bin)</option>
          <option value="snes">Super Nintendo (.sfc, .smc)</option>
          <option value="gba">Game Boy Advance (.gba)</option>
          <option value="gb">Game Boy / Color (.gb, .gbc)</option>
          <option value="segaMS">Sega Master System (.sms)</option>
          <option value="segaGG">Sega Game Gear (.gg)</option>
          <option value="n64">Nintendo 64 (.n64, .z64, .v64)</option>
          <option value="nds">Nintendo DS (.nds)</option>
          <option value="psx">PlayStation 1 (.iso, .chd, .cue)</option>
        </select>
        <span id="arcLocalNowPlaying" style="font-size:12px;color:#34d399;font-weight:600"></span>
      </div>
      <div class="arc-drop-zone" id="arcLocalDrop">
        <strong>${arcSvg('folder', 15)} Перетащи ROM-файл сюда или нажми, чтобы выбрать с диска</strong>
        <span>Файл читается напрямую через URL.createObjectURL и EmulatorJS — на сервер ничего не загружается.</span>
      </div>
      <input type="file" id="arcLocalFile" accept=".nes,.fds,.unf,.sfc,.smc,.md,.gen,.bin,.smd,.gba,.gb,.gbc,.sms,.gg,.n64,.z64,.v64,.nds,.iso,.chd,.cue,.pbp,.pce,.a26,.zip" hidden>
      <div class="arc-local-player" id="arcLocalPlayer"></div>
    </div>
  </details>

  <footer class="arc-footer">
    <span>${escape(SERVER_CREDIT)}</span>
    <span>ARCADE HALL · EmulatorJS + WASM · Trinitron CRT · Free Play</span>
  </footer>
</main>

<div class="arc-toast" id="arcToast" role="status"></div>
<script id="arcBootData" type="application/json">${bootPayload}</script>
<script>${ARCADE_HALL_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

/* ═══════════════════════════════════════════════════════════════════════════
   CRT CABINET PLAYER PAGE (`/arcade/play/:consoleId/:fileName` & `/arcade/local`)
   ═══════════════════════════════════════════════════════════════════════════ */

const ARCADE_CABINET_STYLE = `
:root {
  --cab-bg: #0a0a0f;
  --cab-bar: #111219;
  --cab-bezel: #14151d;
  --cab-bezel-hi: #1b1d28;
  --cab-ink: #f5f3ef;
  --cab-muted: #9a9aa8;
  --cab-dim: #6e7080;
  --cab-amber: #f59e0b;
  --cab-teal: #22d3ee;
  --cab-green: #34d399;
  --cab-red: #f87171;
  --cab-line: rgba(255, 255, 255, 0.10);
  --cab-line-hi: rgba(255, 255, 255, 0.18);
  --font-disp: 'Unbounded', system-ui, sans-serif;
  --font-sans: 'Manrope', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; height: 100%; width: 100%;
  overflow: hidden;
  background:
    radial-gradient(56% 36% at 50% 0%, color-mix(in srgb, var(--ac, #f59e0b) 9%, transparent), transparent 72%),
    var(--cab-bg);
  color: var(--cab-ink);
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 1.4;
  display: flex; flex-direction: column;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button, select { font: inherit; color: inherit; }
:focus-visible { outline: 1.5px solid var(--cab-amber); outline-offset: 1px; }

/* ── Single-Row 48px Hardware Cabinet Header (Zero Wrap at 1280px & 1440px) ── */
.cab-bar {
  height: 48px; flex: 0 0 48px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: nowrap;
  padding: 0 12px;
  background: var(--cab-bar);
  border-bottom: 1px solid var(--cab-line);
  position: relative; z-index: 40;
}
.cab-bar-l {
  display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; min-width: 0; flex: 1 1 auto;
  overflow: hidden;
}
.cab-bar-r {
  display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; flex-shrink: 0;
}
.arc-ico { flex-shrink: 0; display: inline-block; vertical-align: -2px; }
.cab-btn {
  display: inline-flex; align-items: center; gap: 6px;
  height: 30px; padding: 0 10px; border-radius: 7px;
  border: 1px solid var(--cab-line);
  background: var(--cab-bezel);
  color: var(--cab-ink); font-family: var(--font-sans); font-size: 12px; font-weight: 600;
  cursor: pointer; white-space: nowrap; flex-shrink: 0;
  transition: border-color 0.14s, background 0.14s, color 0.14s;
}
.cab-btn:hover {
  border-color: var(--cab-line-hi);
  background: var(--cab-bezel-hi);
}
.cab-btn.active {
  border-color: rgba(34, 211, 238, 0.45);
  background: rgba(34, 211, 238, 0.11);
  color: #a5f3fc;
}
.cab-btn.coop-btn {
  border-color: rgba(245, 158, 11, 0.38);
  background: rgba(245, 158, 11, 0.11);
  color: #fde68a;
}
.cab-btn.coop-btn:hover {
  border-color: var(--cab-amber);
  background: rgba(245, 158, 11, 0.2);
}
.cab-btn.coop-active {
  border-color: rgba(52, 211, 153, 0.48);
  background: rgba(52, 211, 153, 0.14);
  color: #a7f3d0;
}
.cab-menu-trigger[aria-expanded="true"] {
  border-color: rgba(245, 158, 11, 0.55);
  background: var(--cab-bezel-hi);
  color: var(--cab-ink);
}
.cab-game-chip {
  display: inline-flex; align-items: center; gap: 7px;
  height: 30px; padding: 0 10px; border-radius: 7px;
  background: #0d0e14;
  border: 1px solid var(--cab-line);
  min-width: 0; max-width: 100%; overflow: hidden;
}
.cab-chip-sys {
  flex-shrink: 0;
  font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em;
  color: var(--ac, var(--cab-amber)); text-transform: uppercase;
}
.cab-chip-sep {
  flex-shrink: 0; color: var(--cab-dim); font-family: var(--font-mono); font-size: 11px;
}
.cab-game-title {
  font-family: var(--font-disp); font-size: 11.5px; font-weight: 700; color: var(--cab-ink);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
}

.cab-coop-badge {
  display: none; align-items: center; gap: 6px;
  height: 30px; padding: 0 9px; border-radius: 7px; cursor: pointer;
  border: 1px solid rgba(34, 211, 238, 0.42);
  background: rgba(34, 211, 238, 0.10);
  color: #cffafe; font-family: var(--font-mono); font-size: 10.5px; font-weight: 700;
  white-space: nowrap; flex-shrink: 0;
  transition: border-color 0.14s, background 0.14s;
}
.cab-coop-badge.on { display: inline-flex; }
.cab-coop-badge:hover { border-color: var(--cab-teal); background: rgba(34, 211, 238, 0.16); }
.cab-coop-badge i {
  width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;
  background: var(--cab-amber);
}
.cab-coop-badge.live {
  border-color: rgba(52, 211, 153, 0.48);
  background: rgba(52, 211, 153, 0.12);
  color: #a7f3d0;
}
.cab-coop-badge.live i { background: var(--cab-green); }
.cab-coop-badge.guest {
  border-color: rgba(245, 158, 11, 0.48);
  background: rgba(245, 158, 11, 0.12);
  color: #fde68a;
}

/* ── Cabinet Settings Popover Dropdown ── */
.cab-menu-wrap { position: relative; flex-shrink: 0; }
.cab-popover {
  display: none;
  position: absolute; top: calc(100% + 7px); right: 0; z-index: 65;
  width: 288px; max-width: calc(100vw - 24px);
  padding: 6px;
  border-radius: 10px;
  background: #14151d;
  border: 1px solid var(--cab-line-hi);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  flex-direction: column; gap: 3px;
}
.cab-popover.open { display: flex; }
.cab-pop-meta {
  padding: 6px 8px 8px;
  border-bottom: 1px solid var(--cab-line);
  margin-bottom: 3px;
  display: flex; flex-direction: column; gap: 2px;
}
.cab-pop-title {
  font-family: var(--font-mono); font-size: 10px; font-weight: 700;
  letter-spacing: 0.06em; text-transform: uppercase; color: var(--ac, var(--cab-amber));
}
.cab-game-author {
  font-size: 11.5px; color: var(--cab-muted);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cab-pop-sep {
  height: 1px; background: var(--cab-line); margin: 4px 2px;
}
.cab-pop-item {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 7px 9px; border-radius: 7px; border: 1px solid transparent;
  background: transparent; color: var(--cab-ink);
  font-family: var(--font-sans); font-size: 12px; font-weight: 600;
  cursor: pointer; text-align: left;
  transition: background 0.12s, border-color 0.12s;
}
.cab-pop-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.06);
}
.cab-pop-l { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.cab-pop-r { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
.cab-pop-kbd {
  padding: 1px 5px; border-radius: 4px;
  background: #0a0a0f; border: 1px solid var(--cab-line);
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--cab-muted);
}
.cab-pop-state {
  padding: 2px 6px; border-radius: 5px;
  background: #0d0e14; border: 1px solid var(--cab-line);
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--cab-muted);
}
.cab-pop-item.active .cab-pop-state {
  border-color: rgba(34, 211, 238, 0.45);
  background: rgba(34, 211, 238, 0.12);
  color: #a5f3fc;
}
.cab-pop-item.muted .cab-pop-state {
  border-color: rgba(248, 113, 113, 0.45);
  background: rgba(248, 113, 113, 0.12);
  color: #fecaca;
}
.cab-pop-field {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 5px 9px;
}
.cab-pop-field label {
  font-family: var(--font-mono); font-size: 11px; font-weight: 600; color: var(--cab-muted);
  white-space: nowrap;
}
.cab-core-select {
  flex: 1; min-width: 0; height: 28px; padding: 0 8px; border-radius: 6px;
  border: 1px solid var(--cab-line-hi);
  background: var(--cab-bg);
  color: var(--cab-ink); font-family: var(--font-sans); font-size: 11.5px; font-weight: 600;
  cursor: pointer;
}
.cab-core-select:focus { outline: none; border-color: var(--cab-teal); }
.cab-pop-ratio {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 6px 9px 4px;
  font-family: var(--font-mono); font-size: 11px; font-weight: 600; color: var(--cab-muted);
}
.cab-pad-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 7px; border-radius: 5px;
  border: 1px solid var(--cab-line);
  background: #0d0e14;
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--cab-muted);
}
.cab-pad-pill i { width: 6px; height: 6px; border-radius: 50%; background: #525464; }
.cab-pad-pill.ready {
  border-color: rgba(52, 211, 153, 0.45); color: #a7f3d0; background: rgba(52, 211, 153, 0.12);
}
.cab-pad-pill.ready i { background: var(--cab-green); }

.cab-toast {
  position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%) translateY(16px);
  z-index: 95; opacity: 0; pointer-events: none;
  max-width: min(520px, calc(100vw - 28px));
  padding: 9px 15px; border-radius: 8px;
  background: #14151d;
  border: 1px solid rgba(34, 211, 238, 0.45);
  color: var(--cab-ink); font-family: var(--font-sans); font-size: 12px; font-weight: 600; text-align: center;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.72);
  transition: opacity 0.2s, transform 0.2s;
}
.cab-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

/* ── 2P Co-Op Guest CRT Video Viewport & Live HUD ── */
.coop-guest-stage {
  position: absolute; inset: 0; z-index: 16;
  display: flex; align-items: center; justify-content: center;
  background: #000000; overflow: hidden;
}
.coop-remote-video {
  width: 100%; height: 100%; object-fit: contain; display: block; background: #000000;
}
.coop-live-hud {
  position: absolute; top: 10px; left: 10px; z-index: 27;
  display: inline-flex; align-items: center; gap: 7px;
  padding: 4px 10px; border-radius: 7px;
  background: rgba(10, 10, 15, 0.86); backdrop-filter: blur(8px);
  border: 1px solid var(--cab-line-hi);
  color: var(--cab-ink); font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; letter-spacing: 0.05em;
  pointer-events: none;
}
.coop-live-dot {
  width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
  background: var(--cab-amber);
}
.coop-live-dot.live { background: var(--cab-green); }
.coop-wait-ov {
  position: absolute; inset: 0; z-index: 26;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  padding: 24px; text-align: center;
  background: rgba(10, 10, 15, 0.94);
}
.coop-wait-ov.hidden { display: none; }
.coop-spinner {
  width: 28px; height: 28px; border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.14); border-top-color: var(--cab-amber);
  animation: coopSpin 0.8s linear infinite;
}
@keyframes coopSpin { to { transform: rotate(360deg); } }
.coop-wait-title {
  font-family: var(--font-disp); font-size: clamp(13px, 1.8vw, 17px); font-weight: 700; color: var(--cab-ink);
}
.coop-wait-sub {
  font-size: 12.5px; color: var(--cab-muted); max-width: 420px; line-height: 1.5;
}
.coop-unmute-btn {
  position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 28;
  display: none; align-items: center; gap: 7px;
  padding: 8px 15px; border-radius: 999px; cursor: pointer;
  border: 1px solid rgba(245, 158, 11, 0.65);
  background: rgba(17, 18, 25, 0.94); backdrop-filter: blur(8px);
  color: #fde68a; font-family: var(--font-sans); font-size: 12px; font-weight: 700;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.72);
}
.coop-unmute-btn.show { display: inline-flex; }
.coop-unmute-btn:hover { background: var(--cab-amber); color: #0a0a0f; }

/* ── Classic Iframe Watchdog Top-Center Non-Blocking Bar ── */
.cls-watchdog {
  position: absolute; top: 10px; left: 50%; transform: translateX(-50%) translateY(-10px);
  z-index: 28; max-width: calc(100% - 24px);
  display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap;
  padding: 8px 12px; border-radius: 9px;
  background: rgba(17, 18, 25, 0.95); backdrop-filter: blur(10px);
  border: 1px solid rgba(245, 158, 11, 0.55);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.72);
  color: var(--cab-ink); font-size: 11.5px; font-weight: 600;
  opacity: 0; pointer-events: none; visibility: hidden;
  transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease;
}
.cls-watchdog.show {
  opacity: 1; pointer-events: auto; visibility: visible;
  transform: translateX(-50%) translateY(0);
}
.cls-watchdog-dot {
  width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
  background: var(--cab-amber);
}
.cls-watchdog-msg { line-height: 1.35; color: var(--cab-ink); }
.cls-watchdog-acts { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.cls-watchdog-btn {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 5px 10px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--cab-line-hi);
  background: var(--cab-bezel-hi);
  color: var(--cab-ink); font-size: 11px; font-weight: 700; white-space: nowrap;
  transition: border-color 0.14s, background 0.14s;
}
.cls-watchdog-btn:hover { border-color: var(--cab-teal); background: rgba(34, 211, 238, 0.14); }
.cls-watchdog-btn.pri {
  border-color: rgba(245, 158, 11, 0.55); background: rgba(245, 158, 11, 0.15); color: #fde68a;
}
.cls-watchdog-btn.pri:hover { background: var(--cab-amber); color: #0a0a0f; }
.cls-watchdog-close {
  display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; padding: 0; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--cab-line); background: transparent; color: var(--cab-muted);
}
.cls-watchdog-close:hover { color: var(--cab-ink); border-color: var(--cab-line-hi); }

/* ── Main Centered Trinitron CRT Monitor Stage (Maximized Viewport: calc(100dvh - 64px)) ── */
.cab-stage {
  flex: 1; min-height: 0; position: relative;
  display: flex; align-items: center; justify-content: center;
  padding: 8px 12px;
  overflow: hidden;
}
.cab-stage.dragover::after {
  content: 'ОТПУСТИ ROM-ФАЙЛ, ЧТОБЫ ВСТАВИТЬ КАРТРИДЖ';
  position: absolute; inset: 10px; z-index: 60;
  display: grid; place-items: center;
  border-radius: 12px;
  background: rgba(10, 10, 15, 0.92);
  border: 2px dashed var(--cab-amber);
  font-family: var(--font-disp); font-size: 14px; font-weight: 700; color: var(--cab-ink); text-align: center;
}
.crt-shell {
  position: relative;
  width: min(100%, calc((100dvh - 64px) * 1.3333));
  height: calc(100dvh - 64px);
  max-height: 100%;
  max-width: 100%;
  display: flex; flex-direction: column;
  padding: 10px 10px 8px;
  border-radius: 14px;
  background: linear-gradient(180deg, #181a24 0%, #14151d 55%, #0e0f15 100%);
  border: 1px solid var(--cab-line-hi);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.07),
    0 20px 54px rgba(0, 0, 0, 0.72);
  transition: width 0.18s ease;
}
.crt-shell.ratio-wide {
  width: min(100%, calc((100dvh - 64px) * 1.7777));
}
.crt-shell.ratio-full {
  width: 100%;
  padding: 6px;
  border-radius: 10px;
}
.crt-shell:fullscreen {
  width: 100vw; height: 100vh; max-height: none;
  padding: 0; border-radius: 0; border: 0;
}
.crt-shell:fullscreen .crt-viewport { border-radius: 0; border: 0; }
.crt-shell:fullscreen .crt-chin { display: none; }
.crt-viewport {
  position: relative; flex: 1; min-height: 0; width: 100%;
  border-radius: 9px; overflow: hidden;
  background: #000000;
  border: 2px solid #08090d;
  box-shadow: inset 0 0 28px rgba(0, 0, 0, 0.92);
}
#ejsGame, .cls-frame, .swap-frame {
  width: 100%; height: 100%; border: 0; display: block; background: #000;
}
.crt-glass {
  position: absolute; inset: 0; z-index: 25; pointer-events: none;
  opacity: 0; transition: opacity 0.2s ease;
  background:
    repeating-linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0) 0px,
      rgba(0, 0, 0, 0) 2px,
      rgba(0, 0, 0, 0.26) 3px,
      rgba(0, 0, 0, 0.26) 4px
    ),
    radial-gradient(ellipse at center, transparent 64%, rgba(0, 0, 0, 0.5) 100%);
}
body.crt-on .crt-glass { opacity: 1; }

.crt-chin {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 6px 4px 0;
  font-family: var(--font-mono); font-size: 10px; color: var(--cab-dim);
  white-space: nowrap; overflow: hidden;
}
.crt-power {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; letter-spacing: 0.06em; color: var(--cab-muted);
}
.crt-power i {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--cab-green);
}
.crt-chin-hint {
  display: inline-flex; align-items: center; gap: 5px; min-width: 0;
  overflow: hidden; text-overflow: ellipsis;
}
.crt-ratios {
  display: inline-flex; gap: 3px;
  padding: 2px; border-radius: 6px;
  background: var(--cab-bg); border: 1px solid var(--cab-line);
}
.crt-ratio-btn {
  padding: 3px 8px; border-radius: 4px; border: 0;
  background: transparent;
  font-family: var(--font-mono); font-size: 10px; font-weight: 700; color: var(--cab-muted); cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.crt-ratio-btn:hover { color: var(--cab-ink); }
.crt-ratio-btn.active {
  background: var(--cab-amber); color: #0a0a0f;
}

/* ── Local Drop Screen Inside CRT ── */
.crt-local-prompt {
  position: absolute; inset: 0; z-index: 15;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
  padding: 24px; text-align: center;
  background: radial-gradient(circle at 50% 42%, rgba(245, 158, 11, 0.07), transparent 64%), #0a0a0f;
}
.crt-local-prompt h2 {
  margin: 0; font-family: var(--font-disp); font-size: clamp(15px, 1.9vw, 20px);
  font-weight: 700; color: var(--cab-ink); line-height: 1.3;
}
.crt-local-prompt p { margin: 0; max-width: 460px; font-size: 12.5px; color: var(--cab-muted); line-height: 1.5; }
.crt-local-controls {
  display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap;
}
.crt-local-controls select {
  height: 36px; padding: 0 11px; border-radius: 8px;
  background: var(--cab-bezel); border: 1px solid var(--cab-line-hi); color: var(--cab-ink); font-weight: 600;
}
.crt-pick-btn {
  display: inline-flex; align-items: center; gap: 7px;
  height: 36px; padding: 0 16px; border-radius: 8px; border: 1px solid var(--cab-amber); cursor: pointer;
  background: var(--cab-amber);
  color: #0a0a0f; font-family: var(--font-mono); font-size: 11.5px; font-weight: 700; letter-spacing: 0.04em;
  transition: filter 0.14s;
}
.crt-pick-btn:hover { filter: brightness(1.08); }

/* ── Controls Cheat-Sheet Modal ── */
.arc-modal-bg {
  position: fixed; inset: 0; z-index: 80;
  display: none; align-items: center; justify-content: center; padding: 16px;
  background: rgba(6, 6, 10, 0.80); backdrop-filter: blur(8px);
}
.arc-modal-bg.open { display: flex; }
.arc-modal {
  width: min(500px, 100%); border-radius: 12px; padding: 18px;
  background: #14151d; border: 1px solid var(--cab-line-hi);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.78);
}
.arc-modal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-bottom: 14px;
}
.arc-modal-head h3 {
  margin: 0; display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--font-disp); font-size: 13px; font-weight: 700; color: var(--cab-ink);
}
.arc-key-grid {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 7px;
}
.arc-key-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 10px; border-radius: 7px;
  background: #0d0e14; border: 1px solid var(--cab-line);
  font-size: 11.5px; color: var(--cab-muted);
}
.arc-key-row kbd {
  padding: 2px 6px; border-radius: 4px;
  background: #191b25; border: 1px solid rgba(245, 158, 11, 0.35);
  color: #fde68a; font-family: var(--font-mono); font-weight: 700; font-size: 10.5px;
}
.arc-modal-tip {
  margin-top: 12px; padding: 10px 12px; border-radius: 8px;
  background: rgba(34, 211, 238, 0.07); border: 1px solid rgba(34, 211, 238, 0.24);
  font-size: 11.5px; color: #cffafe; line-height: 1.5;
}
@media (max-width: 720px) {
  .cab-btn span { display: none; }
  .cab-menu-trigger span { display: inline; }
  .arc-key-grid { grid-template-columns: 1fr; }
  .crt-shell { width: 100%; padding: 6px; border-radius: 10px; }
}
`;

export const ARCADE_PLAY_CLIENT_SCRIPT = `(function () {
  'use strict';

  var CRT_KEY = 'arcade_crt_mode';
  var ICO_LINK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  var ICO_CHECK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var ICO_VOL = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
  var ICO_MUTE = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  var ICO_USERS = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  var ICO_CLOSE = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

  var COOP_ROOM_RE = /^[A-Z0-9_-]{3,24}$/;
  var COOP_DEFAULT_ICE = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];
  var coopIceServers = COOP_DEFAULT_ICE.slice();
  var coopIcePromise = null;

  var bootEl = document.getElementById('arcPlayBoot');
  var cfg = { localOnly: true, consoleId: '', fileName: '', core: 'nes', romUrl: '', accent: '#f59e0b', title: '' };
  if (bootEl && bootEl.textContent) {
    try { cfg = JSON.parse(bootEl.textContent); } catch (_err) { /* fallback */ }
  }

  var menuBtn = document.getElementById('playMenuBtn');
  var menuPop = document.getElementById('playMenuPop');
  var crtBtn = document.getElementById('playCrtBtn');
  var crtState = document.getElementById('playCrtState');
  var muteBtn = document.getElementById('playMuteBtn');
  var muteIco = document.getElementById('playMuteIco');
  var muteState = document.getElementById('playMuteState');
  var ctrlBtn = document.getElementById('playCtrlBtn');
  var modalBg = document.getElementById('playCtrlModal');
  var modalClose = document.getElementById('playCtrlClose');
  var copyBtn = document.getElementById('playCopyBtn');
  var fsBtn = document.getElementById('playFsBtn');
  var swapBtn = document.getElementById('playSwapBtn');
  var swapInput = document.getElementById('playSwapFile');
  var romSection = document.getElementById('cabRomSection');
  var coreSel = document.getElementById('crtLocalCore');
  var promptCoreSel = document.getElementById('crtPromptCore');
  var shellEl = document.getElementById('crtShell');
  var stageEl = document.getElementById('cabStage');
  var viewportEl = document.getElementById('crtViewport');
  var promptEl = document.getElementById('crtLocalPrompt');
  var pickBtn = document.getElementById('crtLocalPickBtn');
  var titleEl = document.getElementById('cabGameTitle');
  var authorEl = document.getElementById('cabGameAuthor');
  var padPill = document.getElementById('playPadPill');
  var padLbl = document.getElementById('playPadLbl');
  var coopBtn = document.getElementById('playCoopBtn');
  var coopBadge = document.getElementById('playCoopBadge');
  var coopBadgeTxt = document.getElementById('playCoopBadgeTxt');
  var cabToastEl = document.getElementById('cabToast');

  var bootedNative = false;
  var activeBlobUrl = null;
  var lastLocalFile = null;
  var isMuted = false;
  var cabToastTimer = null;
  var coopAudioDest = null;

  /* ── Cabinet Settings Popover Menu ── */
  function setCabMenuOpen(open) {
    if (!menuPop || !menuBtn) return;
    menuPop.classList.toggle('open', !!open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeCabMenu() { setCabMenuOpen(false); }
  if (menuBtn && menuPop) {
    menuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      setCabMenuOpen(!menuPop.classList.contains('open'));
    });
    menuPop.addEventListener('click', function (ev) {
      ev.stopPropagation();
    });
    document.addEventListener('click', function () {
      closeCabMenu();
    });
    window.addEventListener('blur', closeCabMenu);
  }

  function showCabToast(msg, ms) {
    if (!cabToastEl) return;
    cabToastEl.textContent = String(msg || '');
    cabToastEl.classList.add('show');
    if (cabToastTimer) clearTimeout(cabToastTimer);
    cabToastTimer = setTimeout(function () {
      cabToastEl.classList.remove('show');
    }, ms || 3400);
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).catch(function () {
        fallbackCopyText(text);
      });
      return;
    }
    fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (_e) { /* ignore */ }
  }

  /* ── Transparent WebAudio Output Tap for Host Co-Op Audio Stream ── */
  function installAudioTapOnWindow(win) {
    try {
      if (!win || !win.AudioNode || !win.AudioNode.prototype || win.__arcAudioTapInstalled) return;
      win.__arcAudioTapInstalled = true;
      var origConnect = win.AudioNode.prototype.connect;
      var tapped = typeof win.WeakSet === 'function' ? new win.WeakSet() : null;
      win.AudioNode.prototype.connect = function (dest) {
        var res = origConnect.apply(this, arguments);
        try {
          var ctx = this && this.context;
          if (ctx && dest === ctx.destination && typeof ctx.createMediaStreamDestination === 'function') {
            if (!ctx.__arcCoopDest) {
              ctx.__arcCoopDest = ctx.createMediaStreamDestination();
            }
            var hadAudioDest = !!coopAudioDest;
            win.__arcCoopAudioDest = ctx.__arcCoopDest;
            coopAudioDest = ctx.__arcCoopDest;
            if (this !== ctx.__arcCoopDest && (!tapped || !tapped.has(this))) {
              if (tapped) tapped.add(this);
              origConnect.call(this, ctx.__arcCoopDest);
            }
            if (!hadAudioDest && typeof attachLateAudioToHostPeers === 'function') {
              setTimeout(attachLateAudioToHostPeers, 120);
            }
          }
        } catch (_tapErr) { /* never interrupt emulator audio */ }
        return res;
      };
    } catch (_e) { /* ignore */ }
  }

  function parseCoopQueryParam() {
    try {
      var params = new URLSearchParams(window.location.search);
      var raw = params.get('coop');
      if (!raw) return '';
      var clean = String(raw).trim().toUpperCase();
      return COOP_ROOM_RE.test(clean) ? clean : '';
    } catch (_e) {
      return '';
    }
  }

  var initialCoopRoom = parseCoopQueryParam();
  if (!initialCoopRoom) {
    installAudioTapOnWindow(window);
  }

  /* ── Dynamic ICE/TURN Loader (/api/webrtc/ice with STUN Fallback) ── */
  function normalizeIceServers(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.iceServers) ? raw.iceServers : null);
    if (!list || !list.length) return null;
    var valid = list.filter(function (s) {
      return s && (typeof s.urls === 'string' ? s.urls.length > 0 : (Array.isArray(s.urls) && s.urls.length > 0));
    });
    return valid.length ? valid : null;
  }

  function fetchCoopIceServers() {
    if (coopIcePromise) return coopIcePromise;
    var req = fetch('/api/webrtc/ice', { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 1800); });
    coopIcePromise = Promise.race([req, timeout]).then(function (data) {
      var parsed = normalizeIceServers(data);
      if (parsed) coopIceServers = parsed;
      return coopIceServers;
    }).catch(function () {
      return coopIceServers;
    });
    return coopIcePromise;
  }

  /* ── CRT Scanlines Toggle ── */
  function setCrt(on) {
    document.body.classList.toggle('crt-on', !!on);
    if (crtBtn) crtBtn.classList.toggle('active', !!on);
    if (crtState) crtState.textContent = on ? 'ВКЛ' : 'ВЫКЛ';
    try { localStorage.setItem(CRT_KEY, on ? '1' : '0'); } catch (_err) { /* ignore */ }
  }
  var startCrt = true;
  try { if (localStorage.getItem(CRT_KEY) === '0') startCrt = false; } catch (_err) { startCrt = true; }
  setCrt(startCrt);
  if (crtBtn) {
    crtBtn.addEventListener('click', function () {
      setCrt(!document.body.classList.contains('crt-on'));
    });
  }

  /* ── Quick Mute Toggle (Button & M Key — Works for Both Emulator & Co-Op Guest Video) ── */
  function applyEmulatorMute(muted) {
    isMuted = !!muted;
    if (muteBtn) muteBtn.classList.toggle('muted', isMuted);
    if (muteIco) muteIco.innerHTML = isMuted ? ICO_MUTE : ICO_VOL;
    if (muteState) muteState.textContent = isMuted ? 'ВЫКЛ' : 'ВКЛ';
    var remoteVid = document.getElementById('coopRemoteVideo');
    if (remoteVid) {
      try {
        remoteVid.muted = isMuted;
        if (!isMuted) {
          remoteVid.play().catch(function () {});
          var unmBtn = document.getElementById('coopUnmuteBtn');
          if (unmBtn) unmBtn.classList.remove('show');
        }
      } catch (_vErr) { /* ignore */ }
    }
    try {
      var emu = window.EJS_emulator;
      if (emu && typeof emu.setVolume === 'function') {
        emu.setVolume(isMuted ? 0 : 1);
      } else if (emu && typeof emu.toggleMuted === 'function') {
        emu.toggleMuted();
      }
      var swapIframe = viewportEl && viewportEl.querySelector('.swap-frame');
      if (swapIframe && swapIframe.contentWindow && swapIframe.contentWindow.EJS_emulator) {
        var sEmu = swapIframe.contentWindow.EJS_emulator;
        if (typeof sEmu.setVolume === 'function') sEmu.setVolume(isMuted ? 0 : 1);
      }
    } catch (_err) { /* ignore cross-context audio block */ }
  }
  if (muteBtn) {
    muteBtn.addEventListener('click', function () {
      applyEmulatorMute(!isMuted);
    });
  }

  /* ── Aspect Ratio Switcher (4:3 / 16:9 / FULL) ── */
  var ratioBtns = document.querySelectorAll('[data-ratio]');
  for (var r = 0; r < ratioBtns.length; r++) {
    ratioBtns[r].addEventListener('click', function () {
      var mode = this.getAttribute('data-ratio') || '43';
      if (shellEl) {
        shellEl.classList.toggle('ratio-wide', mode === '169');
        shellEl.classList.toggle('ratio-full', mode === 'full');
      }
      for (var j = 0; j < ratioBtns.length; j++) {
        ratioBtns[j].classList.toggle('active', ratioBtns[j].getAttribute('data-ratio') === mode);
      }
    });
  }

  /* ── Controls Modal & Shortcuts (Esc / M) — Guarded with ev.isTrusted Against Synthetic P2 Keys ── */
  function toggleModal(open) {
    if (modalBg) modalBg.classList.toggle('open', !!open);
  }
  if (ctrlBtn) {
    ctrlBtn.addEventListener('click', function () {
      closeCabMenu();
      toggleModal(true);
    });
  }
  if (modalClose) modalClose.addEventListener('click', function () { toggleModal(false); });
  if (modalBg) {
    modalBg.addEventListener('click', function (ev) {
      if (ev.target === modalBg) toggleModal(false);
    });
  }
  window.addEventListener('keydown', function (ev) {
    if (!ev.isTrusted) return;
    if (ev.key === 'Escape') {
      toggleModal(false);
      closeCabMenu();
      return;
    }
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((ev.key === 'm' || ev.key === 'M' || ev.code === 'KeyM') && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      applyEmulatorMute(!isMuted);
    }
  });

  /* ── Fullscreen Toggle ── */
  if (fsBtn && shellEl) {
    fsBtn.addEventListener('click', function () {
      if (!document.fullscreenElement && shellEl.requestFullscreen) {
        shellEl.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    });
  }

  /* ── Gamepad Detection ── */
  function pollGamepad() {
    if (!padPill || !padLbl || !navigator.getGamepads) return;
    var found = null;
    try {
      var list = navigator.getGamepads();
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].connected) { found = list[i]; break; }
      }
    } catch (_err) { found = null; }
    padPill.classList.toggle('ready', !!found);
    padLbl.textContent = found ? 'OK' : 'Нет';
  }
  window.addEventListener('gamepadconnected', pollGamepad);
  window.addEventListener('gamepaddisconnected', pollGamepad);
  pollGamepad();
  setInterval(pollGamepad, 2500);

  /* ═══════════════════════════════════════════════════════════════════════════
     PARSEC-STYLE 2-PLAYER WEBRTC CO-OP (60 FPS STREAM + RELIABLE P2PAD CHANNEL)
     ═══════════════════════════════════════════════════════════════════════════ */
  var coop = {
    role: '', // '' | 'host' | 'guest'
    roomId: '',
    peerId: '',
    sse: null,
    hostPeers: {}, // guestPeerId -> { pc, dc, iceQueue, pressedBtns, canvasTimer, rttMs, live }
    hostStream: null,
    hostStreamCanvas: null,
    hostRefreshTimer: null,
    guestPc: null,
    guestDc: null,
    guestHostPeerId: '',
    guestIceQueue: [],
    guestPingTimer: null,
    guestRttMs: 0,
    guestGpRaf: 0,
    guestKbdMode: 'wasd',
    guestPressedKeyToBtn: {},
    guestKbdCounts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    guestGpState: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    guestSentState: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    guestListenersBound: false,
  };

  var P2_FALLBACK_KEYS = {
    0: { key: 'n', code: 'KeyN', keyCode: 78 },
    1: { key: 'u', code: 'KeyU', keyCode: 85 },
    2: { key: '0', code: 'Numpad0', keyCode: 96 },
    3: { key: 'Enter', code: 'NumpadEnter', keyCode: 13 },
    4: { key: 'i', code: 'KeyI', keyCode: 73 },
    5: { key: 'k', code: 'KeyK', keyCode: 75 },
    6: { key: 'j', code: 'KeyJ', keyCode: 74 },
    7: { key: 'l', code: 'KeyL', keyCode: 76 },
    8: { key: 'm', code: 'KeyM', keyCode: 77 },
    9: { key: 'o', code: 'KeyO', keyCode: 79 },
    10: { key: 'h', code: 'KeyH', keyCode: 72 },
    11: { key: 'p', code: 'KeyP', keyCode: 80 },
  };

  function randomCoopChars(len) {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = '';
    for (var i = 0; i < len; i++) {
      out += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    }
    return out;
  }

  /* Construct ?coop=ROOM invite URL WITHOUT mutating Host's own browser URL */
  function buildCoopInviteUrl(roomId) {
    try {
      var u = new URL(window.location.href);
      if (roomId) u.searchParams.set('coop', roomId);
      else u.searchParams.delete('coop');
      return u.toString();
    } catch (_e) {
      return window.location.href;
    }
  }

  /* ── Copy Invite Link Button ── */
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var shareUrl = (coop.role === 'host' && coop.roomId) ? buildCoopInviteUrl(coop.roomId) : window.location.href;
      copyTextSafe(shareUrl);
      copyBtn.innerHTML = ICO_CHECK + '<span>Скопировано</span>';
      setTimeout(function () { copyBtn.innerHTML = ICO_LINK + '<span>Позвать</span>'; }, 1800);
    });
  }

  function updateCoopBadge(text, mode) {
    if (!coopBadge || !coopBadgeTxt) return;
    if (!text) {
      coopBadge.classList.remove('on', 'live', 'guest');
      return;
    }
    coopBadgeTxt.textContent = text;
    coopBadge.classList.add('on');
    coopBadge.classList.toggle('live', mode === 'live');
    coopBadge.classList.toggle('guest', mode === 'guest');
  }

  function sendCoopSignal(toPeerId, payload) {
    if (!coop.roomId || !coop.peerId || !toPeerId) return;
    fetch('/api/arcade/coop/' + encodeURIComponent(coop.roomId) + '/signal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fromPeerId: coop.peerId,
        toPeerId: toPeerId,
        payload: payload,
      }),
    }).catch(function () {});
  }

  function findLargestCanvas(root) {
    if (!root || !root.querySelectorAll) return null;
    var direct = root.querySelector('canvas.ejs_canvas');
    if (direct && direct.width > 0 && direct.height > 0) return direct;
    var list = root.querySelectorAll('canvas');
    var best = null;
    var bestArea = 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var area = (c.width || 0) * (c.height || 0);
      if (area > bestArea) {
        bestArea = area;
        best = c;
      }
    }
    return best;
  }

  function getActiveEmuContext() {
    var swapIframe = viewportEl ? viewportEl.querySelector('.swap-frame') : null;
    if (swapIframe) {
      try {
        var sWin = swapIframe.contentWindow;
        var sDoc = swapIframe.contentDocument;
        if (sWin && sDoc) {
          return {
            win: sWin,
            doc: sDoc,
            canvas: findLargestCanvas(sDoc),
            emu: sWin.EJS_emulator || null,
          };
        }
      } catch (_e) { /* ignore cross-origin */ }
    }
    var ejsHost = document.getElementById('ejsGame') || viewportEl || document;
    return {
      win: window,
      doc: document,
      canvas: findLargestCanvas(ejsHost),
      emu: window.EJS_emulator || null,
    };
  }

  function injectPlayer2Input(btnIdx, val) {
    var pressed = val ? 1 : 0;
    var ctx = getActiveEmuContext();
    try {
      var emu = ctx.emu || window.EJS_emulator;
      if (emu && emu.gameManager && typeof emu.gameManager.simulateInput === 'function') {
        emu.gameManager.simulateInput(1, btnIdx, pressed);
        return;
      }
    } catch (_e) { /* fallback to synthetic keyboard event */ }

    var map = P2_FALLBACK_KEYS[btnIdx];
    if (!map) return;
    try {
      var targetWin = ctx.win || window;
      var targetEl = ctx.canvas || ctx.doc || targetWin;
      var evt = new targetWin.KeyboardEvent(pressed ? 'keydown' : 'keyup', {
        key: map.key,
        code: map.code,
        keyCode: map.keyCode,
        which: map.keyCode,
        bubbles: true,
        cancelable: true,
      });
      targetEl.dispatchEvent(evt);
    } catch (_kErr) { /* ignore */ }
  }

  function releaseHostPeerButtons(peer) {
    if (!peer || !peer.pressedBtns) return;
    var keys = Object.keys(peer.pressedBtns);
    for (var i = 0; i < keys.length; i++) {
      var b = Number(keys[i]);
      if (peer.pressedBtns[b]) {
        peer.pressedBtns[b] = 0;
        injectPlayer2Input(b, 0);
      }
    }
  }

  function captureHostMediaStream() {
    var ctx = getActiveEmuContext();
    var canvas = ctx.canvas;
    if (!canvas || !canvas.width || !canvas.height) return null;

    var videoStream = null;
    try {
      if (typeof canvas.captureStream === 'function') {
        videoStream = canvas.captureStream(60);
      } else if (typeof canvas.mozCaptureStream === 'function') {
        videoStream = canvas.mozCaptureStream(60);
      }
    } catch (_e) {
      videoStream = null;
    }
    if (!videoStream) return null;

    var tracks = [];
    var vTracks = videoStream.getVideoTracks();
    for (var i = 0; i < vTracks.length; i++) {
      try { vTracks[i].contentHint = 'motion'; } catch (_hErr) { /* ignore */ }
      tracks.push(vTracks[i]);
    }

    var audioTrack = null;
    try {
      var tapDest = (ctx.win && ctx.win.__arcCoopAudioDest) || coopAudioDest;
      if (tapDest && tapDest.stream) {
        var aList = tapDest.stream.getAudioTracks();
        if (aList && aList.length) audioTrack = aList[0];
      }
    } catch (_aErr) { /* ignore */ }

    if (!audioTrack && ctx.doc && ctx.doc.querySelectorAll) {
      try {
        var mediaEls = ctx.doc.querySelectorAll('audio, video');
        for (var m = 0; m < mediaEls.length; m++) {
          var el = mediaEls[m];
          if (el && el.id !== 'coopRemoteVideo' && typeof el.captureStream === 'function') {
            var mStream = el.captureStream();
            var ma = mStream ? mStream.getAudioTracks() : [];
            if (ma && ma.length) {
              audioTrack = ma[0];
              break;
            }
          }
        }
      } catch (_mErr) { /* ignore */ }
    }

    if (audioTrack) tracks.push(audioTrack);
    return {
      stream: new window.MediaStream(tracks),
      canvas: canvas,
      videoTrack: vTracks[0] || null,
      audioTrack: audioTrack,
    };
  }

  function ensureHostStream() {
    var ctx = getActiveEmuContext();
    if (coop.hostStream && coop.hostStreamCanvas === ctx.canvas) {
      var vt = coop.hostStream.getVideoTracks()[0];
      if (vt && vt.readyState === 'live') return coop.hostStream;
    }
    var captured = captureHostMediaStream();
    if (!captured) return null;
    if (coop.hostStream) {
      coop.hostStream.getVideoTracks().forEach(function (t) { try { t.stop(); } catch (_e) {} });
    }
    coop.hostStream = captured.stream;
    coop.hostStreamCanvas = captured.canvas;
    return coop.hostStream;
  }

  function refreshHostBadge() {
    if (coop.role !== 'host') return;
    var ids = Object.keys(coop.hostPeers);
    if (!ids.length) {
      updateCoopBadge(coop.roomId + ' · Ждём 2P', 'wait');
      return;
    }
    var livePeer = null;
    for (var i = 0; i < ids.length; i++) {
      var p = coop.hostPeers[ids[i]];
      if (p && p.live) { livePeer = p; break; }
    }
    if (livePeer) {
      var pingStr = livePeer.rttMs > 0 ? (' · ' + livePeer.rttMs + ' ms') : '';
      updateCoopBadge(coop.roomId + ' · LIVE' + pingStr, 'live');
    } else {
      updateCoopBadge(coop.roomId + ' · 2P...', 'wait');
    }
  }

  function closeHostPeer(guestPeerId) {
    var peer = coop.hostPeers[guestPeerId];
    if (!peer) return;
    if (peer.canvasTimer) clearInterval(peer.canvasTimer);
    releaseHostPeerButtons(peer);
    try { if (peer.dc) peer.dc.close(); } catch (_e) {}
    try { if (peer.pc) peer.pc.close(); } catch (_e) {}
    delete coop.hostPeers[guestPeerId];
    refreshHostBadge();
  }

  function startHostOfferForPeer(guestPeerId, peer, stream) {
    if (coop.role !== 'host' || coop.hostPeers[guestPeerId] !== peer) return;
    var pc = new window.RTCPeerConnection({ iceServers: coopIceServers });
    peer.pc = pc;
    peer.iceQueue = [];

    stream.getTracks().forEach(function (track) {
      try {
        var sender = pc.addTrack(track, stream);
        if (track.kind === 'video' && sender && typeof sender.getParameters === 'function' && typeof sender.setParameters === 'function') {
          var params = sender.getParameters();
          if (!params.encodings || !params.encodings.length) params.encodings = [{}];
          params.encodings[0].maxBitrate = 3500000;
          params.degradationPreference = 'maintain-framerate';
          sender.setParameters(params).catch(function () {});
        }
      } catch (_tErr) { /* ignore */ }
    });

    /* Reliable ordered DataChannel — prevents dropped keyup packets / stuck buttons */
    var dc = pc.createDataChannel('p2pad', { ordered: true });
    peer.dc = dc;

    dc.onopen = function () {
      peer.live = true;
      refreshHostBadge();
      showCabToast('Player 2 подключился к ' + coop.roomId + '!', 2600);
    };
    dc.onclose = function () {
      peer.live = false;
      releaseHostPeerButtons(peer);
      refreshHostBadge();
    };
    dc.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (_e) { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'ping') {
        if (typeof msg.rtt === 'number' && msg.rtt > 0 && msg.rtt < 9999) {
          peer.rttMs = Math.round(msg.rtt);
          refreshHostBadge();
        }
        if (dc.readyState === 'open') {
          try { dc.send(JSON.stringify({ t: 'pong', ts: msg.ts })); } catch (_pErr) {}
        }
        return;
      }
      if (msg.t === 'btn') {
        var b = Number(msg.b);
        var v = msg.v ? 1 : 0;
        if (Number.isInteger(b) && b >= 0 && b <= 15) {
          peer.pressedBtns[b] = v;
          injectPlayer2Input(b, v);
        }
      }
    };

    pc.onicecandidate = function (ev) {
      if (ev.candidate) {
        sendCoopSignal(guestPeerId, { type: 'ice', candidate: ev.candidate.toJSON() });
      }
    };

    /* Retry late audio attachment as soon as initial offer/answer settles to stable */
    pc.onsignalingstatechange = function () {
      if (coop.hostPeers[guestPeerId] !== peer || peer.pc !== pc) return;
      if (pc.signalingState === 'stable') {
        attachLateAudioToHostPeers();
      }
    };

    pc.oniceconnectionstatechange = function () {
      if (coop.hostPeers[guestPeerId] !== peer || peer.pc !== pc) return;
      var st = pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        peer.live = true;
        refreshHostBadge();
      } else if (st === 'disconnected') {
        peer.live = false;
        releaseHostPeerButtons(peer);
        refreshHostBadge();
      } else if (st === 'failed' || st === 'closed') {
        closeHostPeer(guestPeerId);
      }
    };

    pc.createOffer().then(function (offer) {
      return pc.setLocalDescription(offer);
    }).then(function () {
      if (pc.localDescription) {
        sendCoopSignal(guestPeerId, { type: 'offer', sdp: pc.localDescription.toJSON() });
      }
    }).catch(function () {
      peer.live = false;
      refreshHostBadge();
    });
  }

  function connectHostToGuest(guestPeerId) {
    if (coop.role !== 'host' || !guestPeerId || guestPeerId === coop.peerId) return;
    if (coop.hostPeers[guestPeerId]) return;

    var peer = {
      peerId: guestPeerId,
      pc: null,
      dc: null,
      iceQueue: [],
      pressedBtns: {},
      canvasTimer: null,
      rttMs: 0,
      live: false,
    };
    coop.hostPeers[guestPeerId] = peer;
    refreshHostBadge();

    var stream = ensureHostStream();
    if (stream) {
      startHostOfferForPeer(guestPeerId, peer, stream);
      return;
    }

    if (cfg.localOnly && !bootedNative) {
      showCabToast('Player 2 в комнате — вставь ROM-файл, чтобы начать стрим!', 3600);
    }
    var attempts = 0;
    peer.canvasTimer = setInterval(function () {
      if (coop.role !== 'host' || coop.hostPeers[guestPeerId] !== peer) {
        clearInterval(peer.canvasTimer);
        peer.canvasTimer = null;
        return;
      }
      var readyStream = ensureHostStream();
      if (readyStream) {
        clearInterval(peer.canvasTimer);
        peer.canvasTimer = null;
        startHostOfferForPeer(guestPeerId, peer, readyStream);
        return;
      }
      attempts += 1;
      if (attempts > 180) {
        clearInterval(peer.canvasTimer);
        peer.canvasTimer = null;
      }
    }, 350);
  }

  function refreshHostCoopStreams() {
    if (coop.role !== 'host') return;
    if (coop.hostRefreshTimer) {
      clearInterval(coop.hostRefreshTimer);
      coop.hostRefreshTimer = null;
    }
    var tries = 0;
    coop.hostRefreshTimer = setInterval(function () {
      tries += 1;
      if (coop.role !== 'host' || tries > 60) {
        clearInterval(coop.hostRefreshTimer);
        coop.hostRefreshTimer = null;
        return;
      }
      var captured = captureHostMediaStream();
      if (!captured || !captured.videoTrack) return;
      clearInterval(coop.hostRefreshTimer);
      coop.hostRefreshTimer = null;

      if (coop.hostStream) {
        coop.hostStream.getVideoTracks().forEach(function (t) { try { t.stop(); } catch (_e) {} });
      }
      coop.hostStream = captured.stream;
      coop.hostStreamCanvas = captured.canvas;

      var ids = Object.keys(coop.hostPeers);
      for (var i = 0; i < ids.length; i++) {
        (function (gid) {
          var p = coop.hostPeers[gid];
          if (!p || !p.pc) return;
          var senders = p.pc.getSenders ? p.pc.getSenders() : [];
          var hasAudioSender = false;
          for (var s = 0; s < senders.length; s++) {
            if (senders[s].track && senders[s].track.kind === 'video' && captured.videoTrack) {
              senders[s].replaceTrack(captured.videoTrack).catch(function () {});
            } else if (senders[s].track && senders[s].track.kind === 'audio') {
              hasAudioSender = true;
              if (captured.audioTrack && senders[s].track !== captured.audioTrack) {
                senders[s].replaceTrack(captured.audioTrack).catch(function () {});
              }
            }
          }
          if (!hasAudioSender && captured.audioTrack && p.pc.signalingState === 'stable') {
            try {
              p.pc.addTrack(captured.audioTrack, coop.hostStream);
              p.pc.createOffer().then(function (offer) {
                return p.pc.setLocalDescription(offer);
              }).then(function () {
                if (p.pc && p.pc.localDescription) {
                  sendCoopSignal(gid, { type: 'offer', sdp: p.pc.localDescription.toJSON() });
                }
              }).catch(function () {});
            } catch (_aErr) { /* ignore */ }
          }
        })(ids[i]);
      }
    }, 400);
  }

  function attachLateAudioToHostPeers() {
    if (coop.role !== 'host') return;
    var ctx = getActiveEmuContext();
    var tapDest = (ctx.win && ctx.win.__arcCoopAudioDest) || coopAudioDest;
    if (!tapDest || !tapDest.stream) return;
    var aTracks = tapDest.stream.getAudioTracks();
    var audioTrack = aTracks && aTracks[0];
    if (!audioTrack) return;
    var ids = Object.keys(coop.hostPeers);
    for (var i = 0; i < ids.length; i++) {
      (function (gid) {
        var peer = coop.hostPeers[gid];
        if (!peer || !peer.pc || peer.pc.signalingState !== 'stable') return;
        var senders = peer.pc.getSenders ? peer.pc.getSenders() : [];
        var hasAudio = false;
        for (var s = 0; s < senders.length; s++) {
          if (senders[s].track && senders[s].track.kind === 'audio') {
            hasAudio = true;
            if (senders[s].track !== audioTrack) {
              senders[s].replaceTrack(audioTrack).catch(function () {});
            }
            break;
          }
        }
        if (hasAudio) return;
        try {
          if (coop.hostStream && coop.hostStream.getAudioTracks().indexOf(audioTrack) === -1) {
            coop.hostStream.addTrack(audioTrack);
          }
          peer.pc.addTrack(audioTrack, coop.hostStream || tapDest.stream);
          peer.pc.createOffer().then(function (offer) {
            return peer.pc.setLocalDescription(offer);
          }).then(function () {
            if (peer.pc && peer.pc.localDescription) {
              sendCoopSignal(gid, { type: 'offer', sdp: peer.pc.localDescription.toJSON() });
            }
          }).catch(function () {});
        } catch (_aErr) { /* ignore */ }
      })(ids[i]);
    }
  }

  function handleHostCoopSignal(msg) {
    var fromId = msg && msg.fromPeerId;
    var payload = msg && msg.payload;
    if (!fromId || !payload) return;

    /* Handle renegotiation even if Host already closed the failed peer */
    if (payload.type === 'coop_renegotiate') {
      if (coop.hostPeers[fromId]) closeHostPeer(fromId);
      connectHostToGuest(fromId);
      return;
    }

    var peer = coop.hostPeers[fromId];
    if (!peer || !peer.pc) return;

    if (payload.type === 'answer' && payload.sdp) {
      peer.pc.setRemoteDescription(new window.RTCSessionDescription(payload.sdp)).then(function () {
        while (peer.iceQueue.length) {
          var cand = peer.iceQueue.shift();
          peer.pc.addIceCandidate(new window.RTCIceCandidate(cand)).catch(function () {});
        }
      }).catch(function () {});
    } else if (payload.type === 'ice' && payload.candidate) {
      if (peer.pc.remoteDescription) {
        peer.pc.addIceCandidate(new window.RTCIceCandidate(payload.candidate)).catch(function () {});
      } else {
        peer.iceQueue.push(payload.candidate);
      }
    }
  }

  function stopCoopHost(silent) {
    if (coop.hostRefreshTimer) {
      clearInterval(coop.hostRefreshTimer);
      coop.hostRefreshTimer = null;
    }
    if (coop.sse) {
      try { coop.sse.close(); } catch (_e) {}
      coop.sse = null;
    }
    var ids = Object.keys(coop.hostPeers);
    for (var i = 0; i < ids.length; i++) closeHostPeer(ids[i]);
    if (coop.hostStream) {
      coop.hostStream.getVideoTracks().forEach(function (t) { try { t.stop(); } catch (_e) {} });
      coop.hostStream = null;
      coop.hostStreamCanvas = null;
    }
    coop.role = '';
    coop.roomId = '';
    coop.peerId = '';
    updateCoopBadge('', '');
    if (coopBtn) {
      coopBtn.classList.remove('coop-active');
      coopBtn.innerHTML = ICO_USERS + '<span>Кооп 2P</span>';
    }
    if (!silent) showCabToast('Режим Кооп 2P остановлен', 2200);
  }

  function startCoopHost() {
    if (typeof window.RTCPeerConnection !== 'function' || typeof window.EventSource !== 'function') {
      showCabToast('Ваш браузер не поддерживает WebRTC для Кооп 2P.', 3200);
      return;
    }
    if (coop.role === 'host') {
      stopCoopHost(false);
      return;
    }

    var roomId = 'ARC-' + randomCoopChars(4);
    var peerId = 'host_' + randomCoopChars(8).toLowerCase();
    coop.role = 'host';
    coop.roomId = roomId;
    coop.peerId = peerId;

    copyTextSafe(buildCoopInviteUrl(roomId));
    showCabToast('Кооп-комната ' + roomId + ' создана! Ссылка скопирована — скинь другу', 4200);

    if (coopBtn) {
      coopBtn.classList.add('coop-active');
      coopBtn.innerHTML = ICO_CLOSE + '<span>Стоп 2P</span>';
    }
    updateCoopBadge(roomId + ' · Ждём 2P', 'wait');

    fetchCoopIceServers().then(function () {
      if (coop.role !== 'host' || coop.roomId !== roomId) return;
      var esUrl =
        '/api/arcade/coop/' + encodeURIComponent(roomId) +
        '/events?peerId=' + encodeURIComponent(peerId) +
        '&role=host&name=Host';
      var es = new window.EventSource(esUrl);
      coop.sse = es;

      es.addEventListener('coop_peers', function (ev) {
        if (coop.sse !== es || coop.role !== 'host') return;
        var data;
        try { data = JSON.parse(ev.data); } catch (_e) { return; }
        var activeGuests = {};
        var list = Array.isArray(data.peers) ? data.peers : [];
        for (var i = 0; i < list.length; i++) {
          var p = list[i];
          if (!p || !p.peerId || p.peerId === coop.peerId) continue;
          activeGuests[p.peerId] = true;
          connectHostToGuest(p.peerId);
        }
        var existing = Object.keys(coop.hostPeers);
        for (var k = 0; k < existing.length; k++) {
          if (!activeGuests[existing[k]]) closeHostPeer(existing[k]);
        }
        refreshHostBadge();
      });

      es.addEventListener('coop_signal', function (ev) {
        if (coop.sse !== es || coop.role !== 'host') return;
        var data;
        try { data = JSON.parse(ev.data); } catch (_e) { return; }
        handleHostCoopSignal(data);
      });
    });
  }

  /* ── Guest (Player 2) Mode: CRT Video Receiver + Keyboard & 60 FPS Gamepad Input ── */
  function syncGuestBtn(b) {
    var nextVal = (coop.guestKbdCounts[b] > 0 || coop.guestGpState[b] > 0) ? 1 : 0;
    if (nextVal !== coop.guestSentState[b]) {
      if (coop.guestDc && coop.guestDc.readyState === 'open') {
        try {
          coop.guestDc.send(JSON.stringify({ t: 'btn', b: b, v: nextVal }));
          coop.guestSentState[b] = nextVal;
        } catch (_e) { /* keep previous guestSentState so next change retries cleanly */ }
      }
    }
  }

  function releaseAllGuestKeys() {
    var codes = Object.keys(coop.guestPressedKeyToBtn);
    for (var i = 0; i < codes.length; i++) {
      var btn = coop.guestPressedKeyToBtn[codes[i]];
      delete coop.guestPressedKeyToBtn[codes[i]];
      if (typeof btn === 'number' && coop.guestKbdCounts[btn] > 0) {
        coop.guestKbdCounts[btn] -= 1;
        syncGuestBtn(btn);
      }
    }
  }

  function resolveGuestKeyButton(code) {
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyZ' || code === 'KeyX') {
      coop.guestKbdMode = 'arrows';
    } else if (code === 'KeyW' || code === 'KeyD' || code === 'KeyJ' || code === 'KeyK' || code === 'KeyU' || code === 'KeyI') {
      coop.guestKbdMode = 'wasd';
    }
    switch (code) {
      case 'ArrowUp':
      case 'KeyW': return 4;
      case 'ArrowDown': return 5;
      case 'ArrowLeft': return 6;
      case 'ArrowRight':
      case 'KeyD': return 7;
      case 'KeyZ':
      case 'KeyJ': return 0;
      case 'KeyX':
      case 'KeyK': return 8;
      case 'KeyU': return 1;
      case 'KeyI': return 9;
      case 'KeyA': return coop.guestKbdMode === 'arrows' ? 1 : 6;
      case 'KeyS': return coop.guestKbdMode === 'arrows' ? 9 : 5;
      case 'KeyQ': return 10;
      case 'KeyE': return 11;
      case 'Enter':
      case 'NumpadEnter': return 3;
      case 'ShiftLeft':
      case 'ShiftRight': return 2;
      default: return -1;
    }
  }

  function bindGuestInputListeners() {
    if (coop.guestListenersBound) return;
    coop.guestListenersBound = true;

    window.addEventListener('keydown', function (ev) {
      if (coop.role !== 'guest') return;
      if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
      var ae = document.activeElement;
      var tag = ae && ae.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (modalBg && modalBg.classList.contains('open')) return;

      var btn = resolveGuestKeyButton(ev.code);
      if (btn < 0) return;
      ev.preventDefault();
      if (ev.repeat || coop.guestPressedKeyToBtn[ev.code] !== undefined) return;
      coop.guestPressedKeyToBtn[ev.code] = btn;
      coop.guestKbdCounts[btn] += 1;
      syncGuestBtn(btn);
    });

    window.addEventListener('keyup', function (ev) {
      if (coop.role !== 'guest') return;
      var btn = coop.guestPressedKeyToBtn[ev.code];
      if (btn === undefined) return;
      ev.preventDefault();
      delete coop.guestPressedKeyToBtn[ev.code];
      if (coop.guestKbdCounts[btn] > 0) coop.guestKbdCounts[btn] -= 1;
      syncGuestBtn(btn);
    });

    window.addEventListener('blur', releaseAllGuestKeys);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) releaseAllGuestKeys();
    });
  }

  function pollGuestGamepadFrame() {
    if (coop.role !== 'guest') {
      coop.guestGpRaf = 0;
      return;
    }
    var next = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    if (navigator.getGamepads) {
      try {
        var pads = navigator.getGamepads();
        var pad = null;
        for (var i = 0; i < pads.length; i++) {
          if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
        }
        if (pad) {
          var b = pad.buttons || [];
          var ax = pad.axes || [];
          var dead = 0.38;
          if (b[0] && b[0].pressed) next[0] = 1;
          if (b[2] && b[2].pressed) next[1] = 1;
          if (b[8] && b[8].pressed) next[2] = 1;
          if (b[9] && b[9].pressed) next[3] = 1;
          if ((b[12] && b[12].pressed) || (ax.length > 1 && ax[1] < -dead)) next[4] = 1;
          if ((b[13] && b[13].pressed) || (ax.length > 1 && ax[1] > dead)) next[5] = 1;
          if ((b[14] && b[14].pressed) || (ax.length > 0 && ax[0] < -dead)) next[6] = 1;
          if ((b[15] && b[15].pressed) || (ax.length > 0 && ax[0] > dead)) next[7] = 1;
          if (b[1] && b[1].pressed) next[8] = 1;
          if (b[3] && b[3].pressed) next[9] = 1;
          if (b[4] && b[4].pressed) next[10] = 1;
          if (b[5] && b[5].pressed) next[11] = 1;
        }
      } catch (_gpErr) { /* ignore */ }
    }
    for (var idx = 0; idx < 12; idx++) {
      if (coop.guestGpState[idx] !== next[idx]) {
        coop.guestGpState[idx] = next[idx];
        syncGuestBtn(idx);
      }
    }
    coop.guestGpRaf = window.requestAnimationFrame(pollGuestGamepadFrame);
  }

  function closeGuestPeer() {
    if (coop.guestPingTimer) {
      clearInterval(coop.guestPingTimer);
      coop.guestPingTimer = null;
    }
    try { if (coop.guestDc) coop.guestDc.close(); } catch (_e) {}
    try { if (coop.guestPc) coop.guestPc.close(); } catch (_e) {}
    coop.guestDc = null;
    coop.guestPc = null;
    coop.guestIceQueue = [];
    coop.guestRttMs = 0;
    coop.guestSentState = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  function updateGuestHud(text, isLive) {
    var dot = document.getElementById('coopLiveDot');
    var lbl = document.getElementById('coopLiveText');
    if (dot) dot.classList.toggle('live', !!isLive);
    if (lbl) lbl.textContent = text;
    updateCoopBadge(isLive ? ('2P LIVE' + (coop.guestRttMs > 0 ? (' · ' + coop.guestRttMs + ' ms') : '')) : (coop.roomId + ' · ...'), isLive ? 'live' : 'guest');
  }

  function handleGuestCoopSignal(msg) {
    var fromId = msg && msg.fromPeerId;
    var payload = msg && msg.payload;
    if (!fromId || !payload) return;

    if (payload.type === 'offer' && payload.sdp) {
      var pc = coop.guestPc;
      var reuseExisting = !!(
        pc &&
        coop.guestHostPeerId === fromId &&
        pc.connectionState !== 'closed' &&
        pc.connectionState !== 'failed'
      );
      if (!reuseExisting) {
        closeGuestPeer();
        coop.guestHostPeerId = fromId;
        pc = new window.RTCPeerConnection({ iceServers: coopIceServers });
        coop.guestPc = pc;
        coop.guestIceQueue = [];

        pc.onicecandidate = function (ev) {
          if (ev.candidate) {
            sendCoopSignal(fromId, { type: 'ice', candidate: ev.candidate.toJSON() });
          }
        };

        pc.ontrack = function (ev) {
          var videoEl = document.getElementById('coopRemoteVideo');
          if (!videoEl) return;
          var stream = (ev.streams && ev.streams[0]) || null;
          if (!stream) {
            if (videoEl.srcObject && typeof videoEl.srcObject.addTrack === 'function') {
              videoEl.srcObject.addTrack(ev.track);
              stream = videoEl.srcObject;
            } else {
              stream = new window.MediaStream([ev.track]);
            }
          }
          if (videoEl.srcObject !== stream) {
            videoEl.srcObject = stream;
          }
          var waitOv = document.getElementById('coopWaitOv');
          var unmuteBtn = document.getElementById('coopUnmuteBtn');
          var hideWait = function () {
            if (waitOv) waitOv.classList.add('hidden');
          };
          videoEl.addEventListener('playing', hideWait, { once: true });
          videoEl.addEventListener('loadeddata', hideWait, { once: true });

          videoEl.muted = isMuted;
          var p = videoEl.play();
          if (p && typeof p.catch === 'function') {
            p.catch(function () {
              videoEl.muted = true;
              videoEl.play().catch(function () {});
              if (unmuteBtn) unmuteBtn.classList.add('show');
            });
          }
        };

        pc.ondatachannel = function (ev) {
          if (!ev.channel || ev.channel.label !== 'p2pad') return;
          var dc = ev.channel;
          coop.guestDc = dc;
          dc.onopen = function () {
            coop.guestSentState = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            for (var bi = 0; bi < 12; bi++) syncGuestBtn(bi);
            updateGuestHud('2P CO-OP · LIVE', true);
            showCabToast('Подключено к хосту! Управляй Player 2 с клавиатуры или геймпада', 3000);
            if (coop.guestPingTimer) clearInterval(coop.guestPingTimer);
            var sendPing = function () {
              if (dc.readyState === 'open') {
                try { dc.send(JSON.stringify({ t: 'ping', ts: Date.now(), rtt: coop.guestRttMs })); } catch (_pErr) {}
              }
            };
            sendPing();
            coop.guestPingTimer = setInterval(sendPing, 2000);
          };
          dc.onmessage = function (mEv) {
            var d;
            try { d = JSON.parse(mEv.data); } catch (_e) { return; }
            if (d && d.t === 'pong' && typeof d.ts === 'number') {
              coop.guestRttMs = Math.max(1, Math.round(Date.now() - d.ts));
              updateGuestHud('2P CO-OP · LIVE · ' + coop.guestRttMs + ' ms', true);
            }
          };
          dc.onclose = function () {
            updateGuestHud('2P CO-OP · ПЕРЕПОДКЛЮЧЕНИЕ...', false);
          };
        };

        pc.oniceconnectionstatechange = function () {
          if (coop.guestPc !== pc) return;
          var st = pc.iceConnectionState;
          if (st === 'failed') {
            updateGuestHud('2P CO-OP · ПЕРЕПОДКЛЮЧЕНИЕ...', false);
            var targetHost = coop.guestHostPeerId;
            closeGuestPeer();
            if (targetHost) {
              sendCoopSignal(targetHost, { type: 'coop_renegotiate' });
            }
          } else if (st === 'disconnected') {
            updateGuestHud('2P CO-OP · СВЯЗЬ ПРЕРВАНА', false);
          }
        };
      }

      pc.setRemoteDescription(new window.RTCSessionDescription(payload.sdp)).then(function () {
        while (coop.guestIceQueue.length) {
          var cand = coop.guestIceQueue.shift();
          pc.addIceCandidate(new window.RTCIceCandidate(cand)).catch(function () {});
        }
        return pc.createAnswer();
      }).then(function (answer) {
        return pc.setLocalDescription(answer);
      }).then(function () {
        if (pc.localDescription) {
          sendCoopSignal(fromId, { type: 'answer', sdp: pc.localDescription.toJSON() });
        }
      }).catch(function () {
        updateGuestHud('2P CO-OP · ОШИБКА WEBRTC', false);
      });
    } else if (payload.type === 'ice' && payload.candidate && coop.guestPc) {
      if (coop.guestPc.remoteDescription) {
        coop.guestPc.addIceCandidate(new window.RTCIceCandidate(payload.candidate)).catch(function () {});
      } else {
        coop.guestIceQueue.push(payload.candidate);
      }
    }
  }

  function startCoopGuest(roomId) {
    coop.role = 'guest';
    coop.roomId = roomId;
    coop.peerId = 'guest_' + randomCoopChars(8).toLowerCase();

    if (promptEl) promptEl.style.display = 'none';
    var ejsHost = document.getElementById('ejsGame');
    if (ejsHost) ejsHost.style.display = 'none';
    if (romSection) romSection.style.display = 'none';
    if (authorEl) authorEl.textContent = '2P Co-Op Guest · Комната ' + roomId;

    if (coopBtn) {
      coopBtn.classList.add('coop-active');
      coopBtn.innerHTML = ICO_CLOSE + '<span>Выйти 2P</span>';
    }
    updateCoopBadge(roomId + ' · ...', 'guest');

    if (viewportEl) {
      var stage = document.createElement('div');
      stage.className = 'coop-guest-stage';
      stage.id = 'coopGuestStage';
      stage.innerHTML =
        '<video id="coopRemoteVideo" class="coop-remote-video" autoplay playsinline></video>' +
        '<div class="coop-live-hud" id="coopLiveHud">' +
          '<span class="coop-live-dot" id="coopLiveDot"></span>' +
          '<span id="coopLiveText">2P CO-OP · ПОДКЛЮЧЕНИЕ...</span>' +
        '</div>' +
        '<div class="coop-wait-ov" id="coopWaitOv">' +
          '<div class="coop-spinner"></div>' +
          '<div class="coop-wait-title">2P CO-OP · ' + roomId + '</div>' +
          '<div class="coop-wait-sub" id="coopWaitSub">Подключаемся к экрану хоста (60 FPS WebRTC)...</div>' +
        '</div>' +
        '<button type="button" class="coop-unmute-btn" id="coopUnmuteBtn">' + ICO_VOL + ' Нажми, чтобы включить звук</button>';
      viewportEl.insertBefore(stage, viewportEl.firstChild);

      var unmuteBtn = document.getElementById('coopUnmuteBtn');
      var videoEl = document.getElementById('coopRemoteVideo');
      var doUnmute = function () {
        if (!videoEl) return;
        isMuted = false;
        videoEl.muted = false;
        videoEl.play().catch(function () {});
        if (unmuteBtn) unmuteBtn.classList.remove('show');
        if (muteBtn) muteBtn.classList.remove('muted');
        if (muteIco) muteIco.innerHTML = ICO_VOL;
        if (muteState) muteState.textContent = 'ВКЛ';
      };
      if (unmuteBtn) unmuteBtn.addEventListener('click', doUnmute);
      if (videoEl) {
        videoEl.addEventListener('click', function () {
          if (unmuteBtn && unmuteBtn.classList.contains('show')) doUnmute();
        });
      }
    }

    bindGuestInputListeners();
    if (!coop.guestGpRaf) {
      coop.guestGpRaf = window.requestAnimationFrame(pollGuestGamepadFrame);
    }

    if (typeof window.RTCPeerConnection !== 'function' || typeof window.EventSource !== 'function') {
      var subErr = document.getElementById('coopWaitSub');
      if (subErr) subErr.textContent = 'Браузер не поддерживает WebRTC для 2P Co-Op.';
      return;
    }

    fetchCoopIceServers().then(function () {
      if (coop.role !== 'guest' || coop.roomId !== roomId) return;
      var esUrl =
        '/api/arcade/coop/' + encodeURIComponent(roomId) +
        '/events?peerId=' + encodeURIComponent(coop.peerId) +
        '&role=guest&name=Player2';
      var es = new window.EventSource(esUrl);
      coop.sse = es;

      es.addEventListener('coop_peers', function (ev) {
        if (coop.sse !== es || coop.role !== 'guest') return;
        var data;
        try { data = JSON.parse(ev.data); } catch (_e) { return; }
        var list = Array.isArray(data.peers) ? data.peers : [];
        var hasHost = false;
        for (var i = 0; i < list.length; i++) {
          if (list[i] && list[i].role === 'host') { hasHost = true; break; }
        }
        var waitSub = document.getElementById('coopWaitSub');
        var waitOv = document.getElementById('coopWaitOv');
        if (!hasHost) {
          closeGuestPeer();
          if (waitOv) waitOv.classList.remove('hidden');
          if (waitSub) waitSub.textContent = 'Ожидание хоста в комнате ' + roomId + '...';
          updateGuestHud('2P CO-OP · ОЖИДАНИЕ ХОСТА', false);
        } else if (!coop.guestPc && waitSub) {
          waitSub.textContent = 'Хост найден! Получаем 60 FPS видеопоток...';
        }
      });

      es.addEventListener('coop_signal', function (ev) {
        if (coop.sse !== es || coop.role !== 'guest') return;
        var data;
        try { data = JSON.parse(ev.data); } catch (_e) { return; }
        handleGuestCoopSignal(data);
      });
    });
  }

  function teardownCoop() {
    if (coop.guestGpRaf) {
      window.cancelAnimationFrame(coop.guestGpRaf);
      coop.guestGpRaf = 0;
    }
    if (coop.role === 'host') {
      stopCoopHost(true);
    } else if (coop.role === 'guest') {
      releaseAllGuestKeys();
      closeGuestPeer();
      if (coop.sse) { try { coop.sse.close(); } catch (_e) {} coop.sse = null; }
    }
  }
  window.addEventListener('beforeunload', teardownCoop);
  window.addEventListener('pagehide', teardownCoop);

  if (coopBtn) {
    coopBtn.addEventListener('click', function () {
      if (coop.role === 'guest') {
        teardownCoop();
        try {
          var cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('coop');
          window.location.href = cleanUrl.pathname + cleanUrl.search;
        } catch (_e) {
          window.location.href = '/arcade';
        }
        return;
      }
      startCoopHost();
    });
  }

  if (coopBadge) {
    coopBadge.addEventListener('click', function () {
      if (!coop.roomId) return;
      copyTextSafe(buildCoopInviteUrl(coop.roomId));
      showCabToast('Ссылка кооп-комнаты ' + coop.roomId + ' скопирована!', 2400);
    });
  }

  /* ── EmulatorJS Native Boot (Same-Origin Proxy + jsDelivr Mirror + Visible Loader) ── */
  function loadEmulatorNative(coreName, gameUrl, gameName, accentColor) {
    bootedNative = true;
    if (promptEl) promptEl.style.display = 'none';
    var ejsHost = document.getElementById('ejsGame');
    if (ejsHost) {
      ejsHost.innerHTML =
        '<div id="ejsBootSplash" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#0a0a0f;color:#f5f3ef;font-family:JetBrains Mono,monospace;font-size:12.5px;z-index:2;text-align:center;padding:20px">' +
          '<div style="width:26px;height:26px;border:2px solid rgba(255,255,255,.14);border-top-color:#f59e0b;border-radius:50%;animation:ejsSpin .8s linear infinite"></div>' +
          '<div style="font-weight:700;color:#f5f3ef">Загружаем ядро ' + String(coreName || '').toUpperCase() + ' и картридж…</div>' +
          '<div id="ejsBootSub" style="font-size:11px;color:#9a9aa8">Через прокси сайта (без блокировок CDN)</div>' +
        '</div>' +
        '<style>@keyframes ejsSpin{to{transform:rotate(360deg)}}</style>';
    }

    var mirrors = [
      window.location.origin + '/api/arcade/ejs/',
      'https://cdn.jsdelivr.net/gh/EmulatorJS/EmulatorJS@latest/data/',
      'https://cdn.emulatorjs.org/stable/data/',
    ];

    function bootWithMirror(idx) {
      var base = mirrors[idx];
      if (!base) {
        var sub = document.getElementById('ejsBootSub');
        if (sub) {
          sub.style.color = '#f87171';
          sub.textContent = 'Не удалось загрузить эмулятор. Попробуйте обновить страницу.';
        }
        return;
      }
      window.EJS_player = '#ejsGame';
      window.EJS_core = coreName;
      window.EJS_gameUrl = gameUrl;
      window.EJS_gameName = gameName;
      window.EJS_pathtodata = base;
      window.EJS_language = 'ru-RU';
      window.EJS_color = accentColor || '#f59e0b';
      window.EJS_startOnLoaded = true;

      var script = document.createElement('script');
      script.src = base + 'loader.js';
      script.onerror = function () {
        script.remove();
        var sub = document.getElementById('ejsBootSub');
        if (sub) sub.textContent = 'Переключаемся на резервное зеркало эмулятора…';
        bootWithMirror(idx + 1);
      };
      document.body.appendChild(script);
    }

    bootWithMirror(0);
  }

  function detectCore(fileName) {
    var m = String(fileName || '').toLowerCase().match(/\\.([a-z0-9]+)$/);
    var ext = m ? m[1] : '';
    var map = {
      nes: 'nes', fds: 'nes', unf: 'nes',
      sfc: 'snes', smc: 'snes',
      md: 'segaMD', gen: 'segaMD', smd: 'segaMD', bin: 'segaMD',
      gba: 'gba',
      gb: 'gb', gbc: 'gb',
      sms: 'segaMS', gg: 'segaGG',
      n64: 'n64', z64: 'n64', v64: 'n64',
      nds: 'nds',
      iso: 'psx', chd: 'psx', cue: 'psx', pbp: 'psx',
      pce: 'pce', a26: 'atari2600',
    };
    return map[ext] || '';
  }

  function bootLocalFile(file) {
    if (!file || coop.role === 'guest') return;
    lastLocalFile = file;
    var prevBlobUrl = activeBlobUrl;
    var blobUrl = URL.createObjectURL(file);
    activeBlobUrl = blobUrl;

    var autoCore = detectCore(file.name);
    var selectedCore = (coreSel && coreSel.value && coreSel.value !== 'auto')
      ? coreSel.value
      : (autoCore || cfg.core || 'nes');

    if (titleEl) titleEl.textContent = file.name.replace(/\\.[a-z0-9]{2,5}$/i, '');
    if (authorEl) authorEl.textContent = 'Локальный картридж (' + selectedCore + ')';

    if (!bootedNative) {
      loadEmulatorNative(selectedCore, blobUrl, file.name, cfg.accent);
      if (coop.role === 'host') refreshHostCoopStreams();
      return;
    }

    if (!viewportEl) return;
    if (promptEl) promptEl.style.display = 'none';
    var oldEjs = document.getElementById('ejsGame');
    if (oldEjs) oldEjs.remove();
    var oldSwap = viewportEl.querySelector('.swap-frame');
    if (oldSwap) oldSwap.remove();

    var swapEjsBase = window.location.origin + '/api/arcade/ejs/';
    var swapCfg = JSON.stringify({
      core: selectedCore,
      url: blobUrl,
      name: file.name,
      color: cfg.accent || '#f59e0b',
      ejsBase: swapEjsBase,
    }).replace(/</g, '\\\\u003c');

    var swapAudioTapSnippet =
      '(function(){try{var o=AudioNode.prototype.connect,t=typeof WeakSet==="function"?new WeakSet():null;' +
      'AudioNode.prototype.connect=function(d){var r=o.apply(this,arguments);try{var x=this&&this.context;' +
      'if(x&&d===x.destination&&x.createMediaStreamDestination){if(!x.__arcCoopDest)x.__arcCoopDest=x.createMediaStreamDestination();' +
      'window.__arcCoopAudioDest=x.__arcCoopDest;if(this!==x.__arcCoopDest&&(!t||!t.has(this))){if(t)t.add(this);o.call(this,x.__arcCoopDest);}}}catch(e){}return r;};}catch(e){}})();';

    var frameDoc =
      '<!doctype html><html><head><meta charset="utf-8"><style>' +
      'html,body,#g{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;color:#f5f3ef;font-family:monospace}' +
      '</style></head><body><div id="g"></div><' + 'script>' +
      swapAudioTapSnippet +
      'var c=' + swapCfg + ';' +
      'window.EJS_player="#g";' +
      'window.EJS_core=c.core;' +
      'window.EJS_gameUrl=c.url;' +
      'window.EJS_gameName=c.name;' +
      'window.EJS_pathtodata=c.ejsBase;' +
      'window.EJS_language="ru-RU";' +
      'window.EJS_color=c.color;' +
      'window.EJS_startOnLoaded=true;' +
      '<' + '/script><' + 'script src="' + swapEjsBase + 'loader.js"><' + '/script>' +
      '</body></html>';

    var iframe = document.createElement('iframe');
    iframe.className = 'swap-frame';
    iframe.setAttribute('allow', 'fullscreen; gamepad; autoplay');
    iframe.setAttribute('allowfullscreen', 'true');
    if (prevBlobUrl) {
      (function (oldUrl) {
        var revoked = false;
        function revokeOld() {
          if (revoked) return;
          revoked = true;
          try { URL.revokeObjectURL(oldUrl); } catch (_err) { /* ignore */ }
        }
        iframe.addEventListener('load', revokeOld, { once: true });
        setTimeout(revokeOld, 15000);
      })(prevBlobUrl);
    }
    iframe.srcdoc = frameDoc;
    viewportEl.insertBefore(iframe, viewportEl.firstChild);
    if (coop.role === 'host') refreshHostCoopStreams();
  }

  /* ── Local File Swap & Drag-and-Drop Anywhere in Cabinet ── */
  if (swapBtn && swapInput) {
    swapBtn.addEventListener('click', function () {
      closeCabMenu();
      swapInput.click();
    });
  }
  if (pickBtn && swapInput) {
    pickBtn.addEventListener('click', function () { swapInput.click(); });
  }
  if (swapInput) {
    swapInput.addEventListener('change', function () {
      if (swapInput.files && swapInput.files[0]) bootLocalFile(swapInput.files[0]);
      swapInput.value = '';
    });
  }
  if (coreSel) {
    coreSel.addEventListener('change', function () {
      if (promptCoreSel) promptCoreSel.value = coreSel.value;
      if (lastLocalFile) bootLocalFile(lastLocalFile);
    });
  }
  if (promptCoreSel) {
    promptCoreSel.addEventListener('change', function () {
      if (coreSel) coreSel.value = promptCoreSel.value;
      if (lastLocalFile) bootLocalFile(lastLocalFile);
    });
  }
  if (stageEl) {
    stageEl.addEventListener('dragover', function (ev) {
      if (coop.role === 'guest') return;
      ev.preventDefault();
      stageEl.classList.add('dragover');
    });
    stageEl.addEventListener('dragleave', function (ev) {
      if (ev.target === stageEl) stageEl.classList.remove('dragover');
    });
    stageEl.addEventListener('drop', function (ev) {
      if (coop.role === 'guest') return;
      ev.preventDefault();
      stageEl.classList.remove('dragover');
      var files = ev.dataTransfer && ev.dataTransfer.files;
      if (files && files[0]) bootLocalFile(files[0]);
    });
  }

  /* ── Startup: Guest 2P Co-Op Stream OR Native EmulatorJS ROM ── */
  if (initialCoopRoom) {
    startCoopGuest(initialCoopRoom);
  } else if (!cfg.localOnly && cfg.consoleId && cfg.fileName) {
    var romUrl = cfg.romUrl || ('/api/arcade/rom/' + encodeURIComponent(cfg.consoleId) + '/' + encodeURIComponent(cfg.fileName));
    loadEmulatorNative(cfg.core || 'nes', romUrl, cfg.title || cfg.fileName, cfg.accent);
  }
})();`;

const CORE_OPTIONS_HTML = `<option value="auto">Авто</option>
  <option value="nes">NES / Денди</option>
  <option value="segaMD">Sega Mega Drive</option>
  <option value="snes">Super Nintendo</option>
  <option value="gba">Game Boy Advance</option>
  <option value="gb">Game Boy / Color</option>
  <option value="segaMS">Sega Master System</option>
  <option value="n64">Nintendo 64</option>
  <option value="nds">Nintendo DS</option>
  <option value="psx">PlayStation 1</option>`;

export function renderArcadePlayPage(options: ArcadePlayPageOptions = {}): string {
  const entry = options.romEntry;
  const resolvedConsoleId = options.consoleId ?? entry?.consoleId;
  const resolvedFileName = options.fileName ?? entry?.fileName;
  const localOnly = Boolean(options.localOnly) || !resolvedConsoleId || !resolvedFileName;

  const consoleMeta = resolveConsoleMeta(resolvedConsoleId);
  const coreName = options.core ?? consoleMeta.ejsCore;
  const rawTitle = options.title ?? entry?.title ?? '';
  const displayTitle =
    rawTitle.trim().length > 0
      ? rawTitle.trim()
      : resolvedFileName
        ? prettifyRomName(resolvedFileName)
        : 'Свой ROM-картридж';
  const rawAuthor = options.author ?? entry?.author ?? '';
  const displayAuthor =
    rawAuthor.trim().length > 0
      ? rawAuthor.trim()
      : localOnly
        ? '100% локально в браузере'
        : `${consoleMeta.name} · Instant ROM`;

  const resolvedRomUrl =
    options.romUrl ??
    (resolvedConsoleId && resolvedFileName
      ? `/api/arcade/rom/${encodeURIComponent(resolvedConsoleId)}/${encodeURIComponent(resolvedFileName)}`
      : '');

  const bootPayload = safeJsonForHtml({
    localOnly,
    consoleId: resolvedConsoleId ?? '',
    fileName: resolvedFileName ?? '',
    core: coreName,
    romUrl: resolvedRomUrl,
    accent: consoleMeta.accent,
    title: displayTitle,
  });

  const chipSys = localOnly ? 'LOCAL' : consoleMeta.shortName;

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(displayTitle)} — ARCADE HALL</title>
<meta name="theme-color" content="#0a0a0f">
<link rel="icon" href="${ARCADE_FAVICON}">
${ARCADE_FONT_LINKS}
<style>${ARCADE_CABINET_STYLE}</style>
</head>
<body class="crt-on" style="--ac:${escape(consoleMeta.accent)}">
<header class="cab-bar">
  <div class="cab-bar-l">
    <a class="cab-btn" href="/arcade">${arcSvg('arrowLeft', 14)}<span>Аркада</span></a>
    <div class="cab-game-chip" title="${escape(displayTitle)} — ${escape(displayAuthor)}">
      <span class="cab-chip-sys">${escape(chipSys)}</span>
      <span class="cab-chip-sep" aria-hidden="true">·</span>
      <span class="cab-game-title" id="cabGameTitle">${escape(displayTitle)}</span>
    </div>
  </div>
  <div class="cab-bar-r">
    <button type="button" class="cab-btn coop-btn" id="playCoopBtn" title="2-Player WebRTC Co-Op (60 FPS)">${arcSvg('users', 14)}<span>Кооп 2P</span></button>
    <button type="button" class="cab-coop-badge" id="playCoopBadge" title="Нажми, чтобы скопировать ссылку для 2-го игрока"><i></i><span id="playCoopBadgeTxt">2P</span></button>
    <button type="button" class="cab-btn" id="playCopyBtn" title="Скопировать ссылку">${arcSvg('link', 14)}<span>Позвать</span></button>
    <button type="button" class="cab-btn" id="playFsBtn" title="Полный экран">${arcSvg('fullscreen', 14)}<span>Полный экран</span></button>
    <div class="cab-menu-wrap">
      <button type="button" class="cab-btn cab-menu-trigger" id="playMenuBtn" aria-haspopup="true" aria-expanded="false">${arcSvg('settings', 14)}<span>Кабинет</span>${arcSvg('chevronDown', 13)}</button>
      <div class="cab-popover" id="playMenuPop" role="menu" aria-label="Настройки кабинета">
        <div class="cab-pop-meta">
          <span class="cab-pop-title">${escape(localOnly ? 'Локальный слот' : consoleMeta.name)}</span>
          <span class="cab-game-author" id="cabGameAuthor">${escape(displayAuthor)}</span>
        </div>
        <button type="button" class="cab-pop-item" id="playMuteBtn" role="menuitem">
          <span class="cab-pop-l"><span id="playMuteIco">${arcSvg('volume', 14)}</span><span>Звук</span></span>
          <span class="cab-pop-r"><kbd class="cab-pop-kbd">M</kbd><span class="cab-pop-state" id="playMuteState">ВКЛ</span></span>
        </button>
        <button type="button" class="cab-pop-item active" id="playCrtBtn" role="menuitem">
          <span class="cab-pop-l">${arcSvg('tv', 14)}<span>CRT-сканлайны</span></span>
          <span class="cab-pop-r"><span class="cab-pop-state" id="playCrtState">ВКЛ</span></span>
        </button>
        <div id="cabRomSection">
          <div class="cab-pop-sep"></div>
          <button type="button" class="cab-pop-item" id="playSwapBtn" role="menuitem">
            <span class="cab-pop-l">${arcSvg('folder', 14)}<span>Свой ROM</span></span>
            <span class="cab-pop-r"><span class="cab-pop-state">Файл</span></span>
          </button>
          <div class="cab-pop-field" id="cabCoreDock">
            <label for="crtLocalCore">Ядро:</label>
            <select id="crtLocalCore" class="cab-core-select" aria-label="Ядро консоли для своего ROM">${CORE_OPTIONS_HTML}</select>
          </div>
        </div>
        <div class="cab-pop-sep"></div>
        <button type="button" class="cab-pop-item" id="playCtrlBtn" role="menuitem">
          <span class="cab-pop-l">${arcSvg('gamepad', 14)}<span>Управление и геймпад</span></span>
          <span class="cab-pad-pill" id="playPadPill"><i></i><span id="playPadLbl">Нет</span></span>
        </button>
        <div class="cab-pop-ratio">
          <span>Экран</span>
          <div class="crt-ratios" role="group" aria-label="Соотношение экрана">
            <button type="button" class="crt-ratio-btn active" data-ratio="43">4:3</button>
            <button type="button" class="crt-ratio-btn" data-ratio="169">16:9</button>
            <button type="button" class="crt-ratio-btn" data-ratio="full">FULL</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</header>

<main class="cab-stage" id="cabStage">
  <div class="crt-shell" id="crtShell">
    <div class="crt-viewport" id="crtViewport">
      <div id="ejsGame"></div>
      ${
        localOnly
          ? `<div class="crt-local-prompt" id="crtLocalPrompt">
              <div style="color:#f59e0b">${arcSvg('cart', 40)}</div>
              <h2>ВСТАВЬ СВОЙ ROM-КАРТРИДЖ</h2>
              <p>Перетащи файл (.nes, .sfc, .md, .gba, .gbc, .sms, .n64, .nds, .iso, .chd, .zip) прямо на этот экран CRT или выбери с компьютера — игра запустится 100% локально.</p>
              <div class="crt-local-controls">
                <select id="crtPromptCore" aria-label="Выбор консоли">${CORE_OPTIONS_HTML}</select>
                <button type="button" class="crt-pick-btn" id="crtLocalPickBtn">${arcSvg('folder', 15)} ВЫБРАТЬ ROM</button>
              </div>
            </div>`
          : ''
      }
      <div class="crt-glass" aria-hidden="true"></div>
    </div>
    <div class="crt-chin">
      <span class="crt-power"><i></i><span>TRINITRON CRT · ${escape(coreName.toUpperCase())}</span></span>
      <span class="crt-chin-hint">M — звук · Esc — выход · Перетащи ROM для замены</span>
    </div>
  </div>
</main>

<input type="file" id="playSwapFile" accept=".nes,.fds,.unf,.sfc,.smc,.md,.gen,.bin,.smd,.gba,.gb,.gbc,.sms,.gg,.n64,.z64,.v64,.nds,.iso,.chd,.cue,.pbp,.pce,.a26,.zip" hidden>

<div class="arc-modal-bg" id="playCtrlModal" role="dialog" aria-modal="true" aria-labelledby="playCtrlTitle">
  <div class="arc-modal">
    <div class="arc-modal-head">
      <h3 id="playCtrlTitle">${arcSvg('gamepad', 16)} Управление в кабинете</h3>
      <button type="button" class="cab-btn" id="playCtrlClose">${arcSvg('close', 14)}<span>Закрыть</span></button>
    </div>
    <div class="arc-key-grid">
      <div class="arc-key-row"><span>Крестовина / Движение</span><kbd>↑↓←→ / WASD</kbd></div>
      <div class="arc-key-row"><span>Кнопка A / Прыжок</span><kbd>X / K</kbd></div>
      <div class="arc-key-row"><span>Кнопка B / Атака</span><kbd>Z / J</kbd></div>
      <div class="arc-key-row"><span>START / Пауза</span><kbd>Enter</kbd></div>
      <div class="arc-key-row"><span>SELECT / Режим</span><kbd>Shift</kbd></div>
      <div class="arc-key-row"><span>Шифты L / R</span><kbd>Q / E</kbd></div>
    </div>
    <div class="arc-modal-tip">
      <strong>Plug &amp; Play Геймпад и Кооп 2P:</strong> Подключи Xbox, DualSense, Switch Pro или 8BitDo — кнопки подхватятся автоматически. Жми <b>Кооп 2P</b>, чтобы создать комнату и скинуть другу ссылку: его клавиатура и геймпад подключатся прямо на 2-й порт консоли с живым 60 FPS стримом. В нижней панели EmulatorJS доступны <b>Save / Load State</b>, перемотка и переназначение клавиш.
    </div>
  </div>
</div>

<div class="cab-toast" id="cabToast" role="status"></div>
<script id="arcPlayBoot" type="application/json">${bootPayload}</script>
<script>${ARCADE_PLAY_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

/* ═══════════════════════════════════════════════════════════════════════════
   FEATURED CLASSIC CABINET PAGE (`/arcade/classic/:slug`)
   ═══════════════════════════════════════════════════════════════════════════ */

export const ARCADE_CLASSIC_CLIENT_SCRIPT = `(function () {
  'use strict';

  var CRT_KEY = 'arcade_crt_mode';
  var ICO_LINK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  var ICO_CHECK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  var menuBtn = document.getElementById('clsMenuBtn');
  var menuPop = document.getElementById('clsMenuPop');
  var crtBtn = document.getElementById('clsCrtBtn');
  var crtState = document.getElementById('clsCrtState');
  var copyBtn = document.getElementById('clsCopyBtn');
  var fsBtn = document.getElementById('clsFsBtn');
  var shellEl = document.getElementById('clsShell');
  var padPill = document.getElementById('clsPadPill');
  var padLbl = document.getElementById('clsPadLbl');
  var ctrlBtn = document.getElementById('clsCtrlBtn');
  var modalBg = document.getElementById('clsCtrlModal');
  var modalClose = document.getElementById('clsCtrlClose');
  var frameEl = document.getElementById('clsFrame');
  var watchdogEl = document.getElementById('clsWatchdog');
  var reloadBtn = document.getElementById('clsReloadBtn');
  var menuReloadBtn = document.getElementById('clsMenuReloadBtn');
  var dismissBtn = document.getElementById('clsWatchdogDismiss');

  var frameLoaded = false;
  var watchdogTimer = null;

  /* ── Cabinet Settings Popover Menu ── */
  function setClsMenuOpen(open) {
    if (!menuPop || !menuBtn) return;
    menuPop.classList.toggle('open', !!open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeClsMenu() { setClsMenuOpen(false); }
  if (menuBtn && menuPop) {
    menuBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      setClsMenuOpen(!menuPop.classList.contains('open'));
    });
    menuPop.addEventListener('click', function (ev) {
      ev.stopPropagation();
    });
    document.addEventListener('click', closeClsMenu);
    window.addEventListener('blur', closeClsMenu);
  }

  function showWatchdog() {
    if (watchdogEl) watchdogEl.classList.add('show');
  }
  function hideWatchdog() {
    if (watchdogEl) watchdogEl.classList.remove('show');
  }
  function armWatchdog() {
    frameLoaded = false;
    hideWatchdog();
    if (watchdogTimer) clearTimeout(watchdogTimer);
    watchdogTimer = setTimeout(function () {
      if (!frameLoaded) showWatchdog();
    }, 9000);
  }
  function reloadClassicFrame() {
    if (!frameEl) return;
    var targetSrc = frameEl.getAttribute('data-src') || frameEl.src;
    armWatchdog();
    frameEl.src = 'about:blank';
    setTimeout(function () {
      if (targetSrc) frameEl.src = targetSrc;
    }, 60);
  }

  /* Bind load/error listeners BEFORE setting frameEl.src from data-src (eliminates fast-cache load race) */
  if (frameEl) {
    frameEl.addEventListener('load', function () {
      var cur = frameEl.getAttribute('src') || '';
      if (!cur || cur === 'about:blank') return;
      frameLoaded = true;
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      hideWatchdog();
    });
    frameEl.addEventListener('error', function () {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      showWatchdog();
    });
    armWatchdog();
    var initialSrc = frameEl.getAttribute('data-src');
    if (initialSrc) {
      frameEl.src = initialSrc;
    }
  }

  if (reloadBtn) reloadBtn.addEventListener('click', reloadClassicFrame);
  if (menuReloadBtn) {
    menuReloadBtn.addEventListener('click', function () {
      closeClsMenu();
      reloadClassicFrame();
    });
  }
  if (dismissBtn) dismissBtn.addEventListener('click', hideWatchdog);

  function setCrt(on) {
    document.body.classList.toggle('crt-on', !!on);
    if (crtBtn) crtBtn.classList.toggle('active', !!on);
    if (crtState) crtState.textContent = on ? 'ВКЛ' : 'ВЫКЛ';
    try { localStorage.setItem(CRT_KEY, on ? '1' : '0'); } catch (_err) { /* ignore */ }
  }
  var startCrt = false;
  try { if (localStorage.getItem(CRT_KEY) === '1') startCrt = true; } catch (_err) { startCrt = false; }
  setCrt(startCrt);

  if (crtBtn) {
    crtBtn.addEventListener('click', function () {
      setCrt(!document.body.classList.contains('crt-on'));
    });
  }

  /* ── Aspect Ratio Switcher (4:3 / 16:9 / FULL) ── */
  var ratioBtns = document.querySelectorAll('[data-ratio]');
  for (var r = 0; r < ratioBtns.length; r++) {
    ratioBtns[r].addEventListener('click', function () {
      var mode = this.getAttribute('data-ratio') || 'full';
      if (shellEl) {
        shellEl.classList.toggle('ratio-wide', mode === '169');
        shellEl.classList.toggle('ratio-full', mode === 'full');
      }
      for (var j = 0; j < ratioBtns.length; j++) {
        ratioBtns[j].classList.toggle('active', ratioBtns[j].getAttribute('data-ratio') === mode);
      }
    });
  }

  /* ── Controls Modal ── */
  function toggleModal(open) {
    if (modalBg) modalBg.classList.toggle('open', !!open);
  }
  if (ctrlBtn) {
    ctrlBtn.addEventListener('click', function () {
      closeClsMenu();
      toggleModal(true);
    });
  }
  if (modalClose) modalClose.addEventListener('click', function () { toggleModal(false); });
  if (modalBg) {
    modalBg.addEventListener('click', function (ev) {
      if (ev.target === modalBg) toggleModal(false);
    });
  }
  window.addEventListener('keydown', function (ev) {
    if (!ev.isTrusted) return;
    if (ev.key === 'Escape') {
      toggleModal(false);
      closeClsMenu();
    }
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(function () {});
      copyBtn.innerHTML = ICO_CHECK + '<span>Скопировано</span>';
      setTimeout(function () { copyBtn.innerHTML = ICO_LINK + '<span>Позвать</span>'; }, 1800);
    });
  }
  if (fsBtn && shellEl) {
    fsBtn.addEventListener('click', function () {
      if (!document.fullscreenElement && shellEl.requestFullscreen) {
        shellEl.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    });
  }
  function pollPad() {
    if (!padPill || !padLbl || !navigator.getGamepads) return;
    var ok = false;
    try {
      var list = navigator.getGamepads();
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].connected) { ok = true; break; }
      }
    } catch (_err) { ok = false; }
    padPill.classList.toggle('ready', ok);
    padLbl.textContent = ok ? 'OK' : 'Нет';
  }
  window.addEventListener('gamepadconnected', pollPad);
  window.addEventListener('gamepaddisconnected', pollPad);
  pollPad();
})();`;

export function renderArcadeClassicPage(classic: FeaturedArcadeClassic): string {
  const chipSys = classic.badge.split('·')[0]?.trim() || 'WASM';

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(classic.title)} (${escape(classic.year)}) — ARCADE HALL</title>
<meta name="theme-color" content="#0a0a0f">
<link rel="icon" href="${ARCADE_FAVICON}">
${ARCADE_FONT_LINKS}
<style>${ARCADE_CABINET_STYLE}</style>
</head>
<body style="--ac:${escape(classic.accent)}">
<header class="cab-bar">
  <div class="cab-bar-l">
    <a class="cab-btn" href="/arcade">${arcSvg('arrowLeft', 14)}<span>Аркада</span></a>
    <div class="cab-game-chip" title="${escape(classic.title)} · ${escape(classic.year)} · ${escape(classic.genre)}">
      <span class="cab-chip-sys">${escape(chipSys)}</span>
      <span class="cab-chip-sep" aria-hidden="true">·</span>
      <span class="cab-game-title">${escape(classic.title)}</span>
    </div>
  </div>
  <div class="cab-bar-r">
    <button type="button" class="cab-btn" id="clsCopyBtn" title="Скопировать ссылку">${arcSvg('link', 14)}<span>Позвать</span></button>
    <button type="button" class="cab-btn" id="clsFsBtn" title="Полный экран">${arcSvg('fullscreen', 14)}<span>Полный экран</span></button>
    <div class="cab-menu-wrap">
      <button type="button" class="cab-btn cab-menu-trigger" id="clsMenuBtn" aria-haspopup="true" aria-expanded="false">${arcSvg('settings', 14)}<span>Кабинет</span>${arcSvg('chevronDown', 13)}</button>
      <div class="cab-popover" id="clsMenuPop" role="menu" aria-label="Настройки кабинета">
        <div class="cab-pop-meta">
          <span class="cab-pop-title">${escape(classic.badge)}</span>
          <span class="cab-game-author">${escape(classic.year)} · ${escape(classic.genre)}</span>
        </div>
        <button type="button" class="cab-pop-item" id="clsCrtBtn" role="menuitem">
          <span class="cab-pop-l">${arcSvg('tv', 14)}<span>CRT-сканлайны</span></span>
          <span class="cab-pop-r"><span class="cab-pop-state" id="clsCrtState">ВЫКЛ</span></span>
        </button>
        <button type="button" class="cab-pop-item" id="clsMenuReloadBtn" role="menuitem">
          <span class="cab-pop-l">${arcSvg('refresh', 14)}<span>Перезагрузить порт</span></span>
        </button>
        <div class="cab-pop-sep"></div>
        <button type="button" class="cab-pop-item" id="clsCtrlBtn" role="menuitem">
          <span class="cab-pop-l">${arcSvg('gamepad', 14)}<span>Управление и геймпад</span></span>
          <span class="cab-pad-pill" id="clsPadPill"><i></i><span id="clsPadLbl">Нет</span></span>
        </button>
        <div class="cab-pop-ratio">
          <span>Экран</span>
          <div class="crt-ratios" role="group" aria-label="Соотношение экрана">
            <button type="button" class="crt-ratio-btn" data-ratio="43">4:3</button>
            <button type="button" class="crt-ratio-btn" data-ratio="169">16:9</button>
            <button type="button" class="crt-ratio-btn active" data-ratio="full">FULL</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</header>

<main class="cab-stage" id="arcClassicStage">
  <div class="crt-shell ratio-full" id="clsShell">
    <div class="crt-viewport">
      <iframe
        id="clsFrame"
        class="cls-frame"
        data-src="${escape(classic.url)}"
        title="${escape(classic.title)}"
        allow="fullscreen; gamepad; autoplay; pointer-lock; clipboard-read; clipboard-write"
        allowfullscreen
      ></iframe>
      <div class="cls-watchdog" id="clsWatchdog" role="status" aria-live="polite">
        <span class="cls-watchdog-dot" aria-hidden="true"></span>
        <span class="cls-watchdog-msg">Классика загружается дольше обычного — внешний порт может быть ограничен провайдером</span>
        <div class="cls-watchdog-acts">
          <button type="button" class="cls-watchdog-btn pri" id="clsReloadBtn">${arcSvg('refresh', 13)} Перезагрузить</button>
          <a class="cls-watchdog-btn" href="/arcade">${arcSvg('cart', 13)} К полке картриджей</a>
          <button type="button" class="cls-watchdog-close" id="clsWatchdogDismiss" aria-label="Скрыть">${arcSvg('close', 13)}</button>
        </div>
      </div>
      <div class="crt-glass" aria-hidden="true"></div>
    </div>
    <div class="crt-chin">
      <span class="crt-power"><i></i><span>${escape(classic.badge)} · ${escape(classic.year)}</span></span>
      <span class="crt-chin-hint">${arcSvg('keyboard', 12)}<span>${escape(classic.controls)}</span></span>
    </div>
  </div>
</main>

<div class="arc-modal-bg" id="clsCtrlModal" role="dialog" aria-modal="true" aria-labelledby="clsCtrlTitle">
  <div class="arc-modal">
    <div class="arc-modal-head">
      <h3 id="clsCtrlTitle">${arcSvg('keyboard', 16)} Управление — ${escape(classic.title)}</h3>
      <button type="button" class="cab-btn" id="clsCtrlClose">${arcSvg('close', 14)}<span>Закрыть</span></button>
    </div>
    <div class="arc-modal-tip" style="margin-top:0">
      <strong>Клавиши порта:</strong> ${escape(classic.controls)}
    </div>
    <div class="arc-modal-tip">
      <strong>Совет:</strong> Кликни внутрь экрана игры для захвата управления. Нажми <kbd>Esc</kbd>, чтобы освободить курсор или выйти из полного экрана.
    </div>
  </div>
</div>

<script>${ARCADE_CLASSIC_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
