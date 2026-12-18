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

const ARCADE_FONT_LINKS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700;800&family=Press+Start+2P&family=Unbounded:wght@600;700;800&family=VT323&display=swap" rel="stylesheet">';

const ARCADE_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#090517"/><rect x="2" y="2" width="28" height="28" rx="5" fill="none" stroke="#ff2a85" stroke-width="2"/><rect x="6" y="6" width="20" height="12" rx="2" fill="#00f0ff" fill-opacity="0.22" stroke="#00f0ff" stroke-width="1.4"/><circle cx="11" cy="24" r="3" fill="#ff2a85"/><circle cx="20" cy="23" r="1.8" fill="#ffd026"/><circle cx="24" cy="25" r="1.8" fill="#39ff88"/></svg>`,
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

const CLASSIC_ACCENT2: Record<string, string> = {
  minecraft: '#38bdf8',
  diablo: '#f59e0b',
  freedoom: '#4ade80',
  'doom-dos': '#f97316',
  wolf3d: '#facc15',
  digger: '#ff2a85',
};

const LOCAL_FALLBACK_CONSOLE: ArcadeConsoleMeta = {
  id: 'nes',
  name: 'Локальный слот',
  shortName: 'ROM',
  ejsCore: 'nes',
  repo: '',
  exts: [],
  accent: '#00f0ff',
  shellClass: 'cart-nes',
  icon: '💾',
};

const ARC_SVG_PATHS: Record<string, string> = {
  gamepad: '<rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/>',
  tv: '<rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="17 2 12 5 7 2"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  cart: '<path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><rect x="7" y="7" width="10" height="6" rx="1"/><line x1="8" y1="17" x2="16" y2="17"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  fullscreen: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="10" x2="6.01" y2="10"/><line x1="10" y1="10" x2="10.01" y2="10"/><line x1="14" y1="10" x2="14.01" y2="10"/><line x1="18" y1="10" x2="18.01" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  spark: '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><line x1="9" y1="2" x2="9" y2="6"/><line x1="15" y1="2" x2="15" y2="6"/><line x1="9" y1="18" x2="9" y2="22"/><line x1="15" y1="18" x2="15" y2="22"/><line x1="2" y1="9" x2="6" y2="9"/><line x1="2" y1="15" x2="6" y2="15"/><line x1="18" y1="9" x2="22" y2="9"/><line x1="18" y1="15" x2="22" y2="15"/>',
};

function arcSvg(name: keyof typeof ARC_SVG_PATHS, size = 14): string {
  return `<svg class="arc-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ARC_SVG_PATHS[name]}</svg>`;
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
      <rect x="52" y="33" width="26" height="15" rx="3" fill="#facc15" stroke="#000" stroke-width="1.5"/>
      <rect x="76" y="36" width="8" height="9" fill="#00f0ff"/>
      <circle cx="58" cy="48" r="4" fill="#18181b"/><circle cx="72" cy="48" r="4" fill="#18181b"/>
      <polygon points="212,33 220,40 212,47 204,40" fill="#39ff88"/>
      <polygon points="244,33 252,40 244,47 236,40" fill="#39ff88"/>
      <polygon points="212,95 220,102 212,109 204,102" fill="#39ff88"/>
      <circle cx="96" cy="72" r="10" fill="#ffd026" stroke="#78350f" stroke-width="2"/>
      <text x="96" y="76" text-anchor="middle" fill="#451a03" font-family="JetBrains Mono, monospace" font-size="11" font-weight="800">$</text>
      <circle cx="266" cy="102" r="9" fill="#ff2a85" stroke="#ffffff" stroke-width="1.5"/>
      <rect x="0" y="0" width="320" height="20" fill="#09030f"/>
      <text x="12" y="13" fill="#00f0ff" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">019830</text>
      <text x="308" y="13" text-anchor="end" fill="#ffd026" font-family="JetBrains Mono, monospace" font-size="10" font-weight="800">CGA · 1983</text>
    </svg>`;
  }

  return `<svg class="cab-svg" viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="320" height="150" fill="#090518"/>
    <g stroke="${escape(classic.accent)}" stroke-opacity="0.35" stroke-width="1">
      <line x1="0" y1="88" x2="320" y2="88"/><line x1="0" y1="104" x2="320" y2="104"/><line x1="0" y1="124" x2="320" y2="124"/>
      <line x1="160" y1="88" x2="20" y2="150"/><line x1="160" y1="88" x2="105" y2="150"/>
      <line x1="160" y1="88" x2="215" y2="150"/><line x1="160" y1="88" x2="300" y2="150"/>
    </g>
    <circle cx="160" cy="54" r="28" fill="${escape(classic.accent)}" fill-opacity="0.22" stroke="${escape(classic.accent)}" stroke-width="2"/>
    <text x="160" y="62" text-anchor="middle" font-size="24">${classic.icon}</text>
  </svg>`;
}

const ARCADE_HALL_STYLE = `
:root {
  --arc-void: #06040f;
  --arc-panel: #0e0a1d;
  --arc-bezel: #151029;
  --arc-ink: #f6f4ff;
  --arc-muted: #a49cc4;
  --arc-pink: #ff2a85;
  --arc-cyan: #00f0ff;
  --arc-gold: #ffd026;
  --arc-green: #39ff88;
  --arc-line: rgba(255, 255, 255, 0.13);
  --font-px: 'Press Start 2P', monospace;
  --font-crt: 'VT323', monospace;
  --font-disp: 'Unbounded', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; min-height: 100%;
  background: var(--arc-void);
  color: var(--arc-ink);
  font-family: var(--font-mono);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button, input, select { font: inherit; color: inherit; }

/* ── Living 1980s Perspective Neon Floor Grid ── */
.arc-stage {
  position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
  background:
    radial-gradient(62% 40% at 50% 0%, rgba(255, 42, 133, 0.18), transparent 68%),
    radial-gradient(50% 35% at 15% 18%, rgba(0, 240, 255, 0.14), transparent 65%),
    radial-gradient(48% 35% at 88% 20%, rgba(168, 85, 247, 0.16), transparent 65%),
    linear-gradient(180deg, #05030d 0%, #100626 52%, #1d0836 63%, #080414 100%);
}
.arc-horizon-glow {
  position: absolute; left: 0; right: 0; top: 58%; height: 4px;
  background: linear-gradient(90deg, transparent 4%, #00f0ff 28%, #ff2a85 50%, #00f0ff 72%, transparent 96%);
  box-shadow: 0 0 28px 6px rgba(255, 42, 133, 0.45), 0 0 60px 14px rgba(0, 240, 255, 0.25);
  opacity: 0.72;
}
.arc-grid-viewport {
  position: absolute; left: -25%; right: -25%; top: 58%; bottom: -10%;
  perspective: 360px; overflow: hidden;
  mask-image: linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.95) 26%, rgba(0,0,0,0.35) 100%);
}
.arc-grid-plane {
  position: absolute; inset: -40% 0 0 0;
  transform: rotateX(68deg);
  transform-origin: 50% 0%;
  background-image:
    linear-gradient(to right, rgba(0, 240, 255, 0.34) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 42, 133, 0.38) 1px, transparent 1px);
  background-size: 64px 48px;
  animation: arcGridScroll 4.8s linear infinite;
  opacity: 0.42;
}
@keyframes arcGridScroll {
  from { background-position: 0 0; }
  to { background-position: 0 48px; }
}

/* ── Scoped Optional CRT Scanlines (Background Stage & Screen Viewports ONLY — Hall Typography Stays Razor-Sharp) ── */
.arc-ico { flex-shrink: 0; display: inline-block; vertical-align: -2px; }
.arc-crt-overlay {
  position: fixed; inset: 0; z-index: 1; pointer-events: none;
  opacity: 0; transition: opacity 0.22s ease;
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
    repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.28) 2px 4px),
    radial-gradient(ellipse at center, transparent 58%, rgba(0, 0, 0, 0.44) 100%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, transparent 32%, transparent 100%);
}
body.crt-on .arc-local-player::after {
  content: ''; position: absolute; inset: 0; z-index: 5; pointer-events: none;
  background:
    repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.26) 2px 4px),
    radial-gradient(ellipse at center, transparent 62%, rgba(0, 0, 0, 0.48) 100%);
}

@media (prefers-reduced-motion: reduce) {
  .arc-grid-plane { animation: none; }
  .arc-coin-led { animation: none !important; }
}

/* ── Floating Arcade Top HUD ── */
.arc-hud {
  position: sticky; top: 0; z-index: 40;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 10px clamp(14px, 3vw, 36px);
  background: rgba(8, 5, 20, 0.88);
  backdrop-filter: blur(14px);
  border-bottom: 2px solid rgba(0, 240, 255, 0.34);
  box-shadow: 0 6px 28px rgba(0, 0, 0, 0.55);
}
.arc-hud-left, .arc-hud-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.arc-hud-brand {
  display: inline-flex; align-items: center; gap: 9px;
  padding: 6px 12px; border-radius: 10px;
  background: linear-gradient(135deg, rgba(255, 42, 133, 0.18), rgba(0, 240, 255, 0.14));
  border: 1px solid rgba(255, 42, 133, 0.45);
  font-family: var(--font-px); font-size: 10px; letter-spacing: 0.04em; color: #fff;
  text-shadow: 0 0 10px rgba(255, 42, 133, 0.85);
}
.hud-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 12px; border-radius: 9px;
  border: 1.5px solid rgba(255, 255, 255, 0.18);
  background: rgba(18, 13, 36, 0.9);
  color: #e9e6ff; font-family: var(--font-mono); font-size: 11.5px; font-weight: 700;
  cursor: pointer; white-space: nowrap;
  transition: transform 0.12s, border-color 0.15s, box-shadow 0.15s, background 0.15s;
}
.hud-btn:hover {
  border-color: var(--arc-cyan);
  box-shadow: 0 0 14px rgba(0, 240, 255, 0.32);
  transform: translateY(-1px);
}
.hud-btn.active {
  border-color: var(--arc-green);
  background: rgba(57, 255, 136, 0.15);
  color: #d9ffe8;
  box-shadow: 0 0 14px rgba(57, 255, 136, 0.28);
}
.hud-btn.rnd {
  border-color: var(--arc-gold);
  background: linear-gradient(135deg, rgba(255, 208, 38, 0.2), rgba(255, 42, 133, 0.18));
  color: #fff6cc;
}
.hud-btn.rnd:hover {
  border-color: #fff08a;
  box-shadow: 0 0 18px rgba(255, 208, 38, 0.44);
}
.hud-pad {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 7px 12px; border-radius: 9px;
  border: 1.5px solid rgba(164, 156, 196, 0.3);
  background: rgba(14, 10, 29, 0.9);
  font-size: 11.5px; font-weight: 700; color: #b7afd6;
}
.hud-pad i {
  width: 8px; height: 8px; border-radius: 50%;
  background: #64748b; display: inline-block;
}
.hud-pad.ready {
  border-color: var(--arc-green);
  background: rgba(57, 255, 136, 0.14);
  color: #d7ffe7;
  box-shadow: 0 0 14px rgba(57, 255, 136, 0.32);
}
.hud-pad.ready i {
  background: var(--arc-green);
  box-shadow: 0 0 10px var(--arc-green);
}

/* ── Main Hall Container ── */
.arc-wrap {
  position: relative; z-index: 10;
  max-width: 1360px; margin: 0 auto;
  padding: clamp(20px, 3vw, 34px) clamp(14px, 3vw, 34px) 72px;
}

/* ── Illuminated Arcade Cabinet Marquee Header ── */
.arc-marquee {
  position: relative; overflow: hidden;
  border-radius: 20px;
  padding: clamp(20px, 3.2vw, 34px) clamp(18px, 3.2vw, 34px);
  margin-bottom: 30px;
  background:
    radial-gradient(65% 110% at 50% 0%, rgba(255, 42, 133, 0.28), transparent 68%),
    radial-gradient(50% 90% at 88% 100%, rgba(0, 240, 255, 0.22), transparent 66%),
    linear-gradient(180deg, #160b2e 0%, #0c071b 100%);
  border: 3px solid #2b1d4d;
  box-shadow:
    inset 0 0 0 2px rgba(0, 240, 255, 0.34),
    0 0 0 1px rgba(255, 42, 133, 0.55),
    0 18px 50px rgba(0, 0, 0, 0.65),
    0 0 42px rgba(255, 42, 133, 0.2);
}
.arc-marquee::before, .arc-marquee::after {
  content: ''; position: absolute; top: 0; bottom: 0; width: 10px;
  background: repeating-linear-gradient(
    -45deg,
    #ff2a85 0 8px,
    #090517 8px 16px,
    #00f0ff 16px 24px,
    #090517 24px 32px
  );
  opacity: 0.72;
}
.arc-marquee::before { left: 0; }
.arc-marquee::after { right: 0; }
.arc-marquee-inner {
  position: relative; z-index: 2;
  display: flex; align-items: center; justify-content: space-between; gap: 22px; flex-wrap: wrap;
  padding: 0 10px;
}
.arc-coin-led {
  display: inline-flex; align-items: center; gap: 9px;
  padding: 6px 14px; border-radius: 6px;
  background: #140824;
  border: 1.5px solid var(--arc-gold);
  color: var(--arc-gold);
  font-family: var(--font-mono); font-size: 11px; font-weight: 800; letter-spacing: 0.08em;
  box-shadow: 0 0 16px rgba(255, 208, 38, 0.32);
  animation: arcBlink 1.55s steps(2, start) infinite;
}
.arc-coin-led b {
  width: 8px; height: 8px; border-radius: 50%; background: var(--arc-pink);
  box-shadow: 0 0 10px var(--arc-pink);
}
@keyframes arcBlink {
  0%, 72% { opacity: 1; }
  73%, 100% { opacity: 0.58; }
}
.arc-marquee h1 {
  margin: 14px 0 8px;
  font-family: var(--font-px);
  font-size: clamp(20px, 3.4vw, 38px);
  line-height: 1.24;
  letter-spacing: 0.03em;
  background: linear-gradient(180deg, #ffffff 0%, #8bf7ff 48%, #ff63b2 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 4px 0 rgba(40, 8, 62, 0.95)) drop-shadow(0 0 22px rgba(0, 240, 255, 0.45));
}
.arc-marquee-sub {
  margin: 0;
  font-family: var(--font-crt); font-size: clamp(20px, 2.4vw, 27px);
  letter-spacing: 0.05em; color: #d8d1f7; line-height: 1.2;
}
.arc-counters {
  display: grid; grid-template-columns: repeat(4, minmax(74px, 1fr)); gap: 10px;
}
.arc-counter {
  padding: 10px 12px; border-radius: 10px; text-align: center;
  background: rgba(5, 3, 14, 0.9);
  border: 1.5px solid rgba(0, 240, 255, 0.36);
  box-shadow: inset 0 0 14px rgba(0, 240, 255, 0.1);
}
.arc-counter strong {
  display: block; font-family: var(--font-crt); font-size: 30px; line-height: 0.95;
  color: var(--arc-cyan); text-shadow: 0 0 12px rgba(0, 240, 255, 0.72);
}
.arc-counter.gold strong { color: var(--arc-gold); text-shadow: 0 0 12px rgba(255, 208, 38, 0.72); }
.arc-counter.pink strong { color: var(--arc-pink); text-shadow: 0 0 12px rgba(255, 42, 133, 0.72); }
.arc-counter.green strong { color: var(--arc-green); text-shadow: 0 0 12px rgba(57, 255, 136, 0.72); }
.arc-counter span {
  display: block; margin-top: 4px;
  font-size: 10.5px; font-weight: 800; letter-spacing: 0.07em; color: #b7afd6; text-transform: uppercase;
}

/* ── Section Headers ── */
.arc-sec-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; flex-wrap: wrap;
  margin: 34px 0 16px;
}
.arc-sec-kicker {
  display: inline-block; padding: 4px 10px; border-radius: 5px;
  background: rgba(255, 42, 133, 0.18); border: 1px solid rgba(255, 42, 133, 0.55);
  font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: #ff8bc0; letter-spacing: 0.06em;
}
.arc-sec-kicker.cyan {
  background: rgba(0, 240, 255, 0.14); border-color: rgba(0, 240, 255, 0.52); color: #8cf8ff;
}
.arc-sec-head h2 {
  margin: 8px 0 0; font-family: var(--font-disp);
  font-size: clamp(19px, 2.5vw, 27px); font-weight: 800; letter-spacing: -0.02em; color: #fff;
}
.arc-sec-note {
  margin: 4px 0 0; font-size: 12.5px; color: var(--arc-muted);
}

/* ═══════════════════════════════════════════════════════════
   SECTION 1: 6 FEATURED LEGEND ARCADE CABINET MARQUEE CARDS
   ═══════════════════════════════════════════════════════════ */
.cab-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 22px;
}
.cab-card {
  position: relative;
  display: flex; flex-direction: column;
  border-radius: 18px 18px 14px 14px;
  background: linear-gradient(180deg, #1b1433 0%, #100b21 48%, #090614 100%);
  border: 3px solid #2b214f;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    0 14px 36px rgba(0, 0, 0, 0.62),
    0 0 24px color-mix(in srgb, var(--cab-ac) 16%, transparent);
  overflow: hidden;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s, box-shadow 0.2s;
}
.cab-card:hover {
  transform: translateY(-6px);
  border-color: var(--cab-ac);
  box-shadow:
    0 20px 44px rgba(0, 0, 0, 0.72),
    0 0 32px color-mix(in srgb, var(--cab-ac) 42%, transparent);
}
.cab-marquee-top {
  position: relative;
  padding: 11px 14px;
  background:
    linear-gradient(125deg, color-mix(in srgb, var(--cab-ac) 34%, #130b24), color-mix(in srgb, var(--cab-ac2) 26%, #0c071b));
  border-bottom: 3px solid #090512;
  box-shadow: inset 0 0 20px color-mix(in srgb, var(--cab-ac) 36%, transparent);
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.cab-marquee-logo {
  display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 190px;
}
.cab-emoji { font-size: 19px; filter: drop-shadow(0 0 8px var(--cab-ac)); flex-shrink: 0; }
.cab-name {
  margin: 0; font-family: var(--font-disp); font-size: 14px; font-weight: 800; line-height: 1.2;
  color: #ffffff; text-shadow: 0 0 14px color-mix(in srgb, var(--cab-ac) 75%, transparent);
}
.cab-stamp {
  flex-shrink: 0; padding: 3px 8px; border-radius: 5px;
  background: rgba(6, 4, 15, 0.85);
  border: 1.5px solid var(--cab-ac);
  font-family: var(--font-mono); font-size: 10.5px; font-weight: 800; color: #ffffff; letter-spacing: 0.04em;
}
.cab-bezel {
  padding: 12px 14px 8px;
  background: linear-gradient(180deg, #0b0817 0%, #130e24 100%);
}
.cab-screen {
  position: relative; height: 150px; width: 100%;
  border-radius: 14px; overflow: hidden;
  border: 3px solid #261e45;
  background: #04030a;
  box-shadow:
    inset 0 0 24px rgba(0, 0, 0, 0.88),
    0 0 16px color-mix(in srgb, var(--cab-ac) 20%, transparent);
}
.cab-svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.cab-screen::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background:
    repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0, 0, 0, 0.2) 2px 4px),
    linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, transparent 32%, transparent 100%);
}
.cab-speaker {
  margin: 8px auto 0; width: 64%; height: 5px; border-radius: 99px;
  background: repeating-linear-gradient(90deg, #2d244d 0 5px, transparent 5px 10px);
  opacity: 0.7;
}
.cab-deck {
  flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 11px;
  padding: 12px 15px 16px;
}
.cab-sub {
  font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
  color: var(--cab-ac);
}
.cab-desc {
  margin: 5px 0 0; font-size: 12.5px; line-height: 1.5; color: #cbc4e6;
}
.cab-ctrl-hint {
  padding: 6px 9px; border-radius: 7px;
  background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 10.5px; color: #a79fc8; line-height: 1.35;
}
.cab-meta {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
}
.cab-pill {
  padding: 3px 8px; border-radius: 6px;
  background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 10.5px; font-weight: 700; color: #d8d3f2;
}
.cab-coin-btn {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  width: 100%; padding: 12px 14px; border-radius: 10px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--cab-ac) 92%, #ffffff) 0%, var(--cab-ac) 56%, color-mix(in srgb, var(--cab-ac) 68%, #000) 100%);
  color: #080412;
  font-family: var(--font-mono); font-size: 12px; font-weight: 800; letter-spacing: 0.06em;
  border: 2px solid color-mix(in srgb, var(--cab-ac) 60%, #ffffff);
  box-shadow:
    0 5px 0 color-mix(in srgb, var(--cab-ac) 42%, #000),
    0 0 20px color-mix(in srgb, var(--cab-ac) 36%, transparent);
  transition: transform 0.1s, box-shadow 0.1s, filter 0.14s;
}
.cab-coin-btn:hover {
  filter: brightness(1.1);
  box-shadow:
    0 5px 0 color-mix(in srgb, var(--cab-ac) 42%, #000),
    0 0 28px color-mix(in srgb, var(--cab-ac) 65%, transparent);
}
.cab-coin-btn:active {
  transform: translateY(3px);
  box-shadow: 0 2px 0 color-mix(in srgb, var(--cab-ac) 42%, #000);
}

/* ═══════════════════════════════════════════════════════════
   SECTION 2: 320+ CONSOLE CARTRIDGE SHELF
   ═══════════════════════════════════════════════════════════ */
.shelf-panel {
  padding: 14px; border-radius: 16px; margin-bottom: 20px;
  background: rgba(14, 10, 29, 0.9);
  border: 1.5px solid rgba(0, 240, 255, 0.28);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  display: flex; flex-direction: column; gap: 12px;
}
.shelf-tabs { display: flex; gap: 7px; flex-wrap: wrap; }
.shelf-tab {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 13px; border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.04);
  color: #cbc4e6; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: all 0.14s;
}
.shelf-tab:hover {
  border-color: var(--tab-ac, var(--arc-cyan));
  color: #ffffff;
  background: rgba(255, 255, 255, 0.09);
}
.shelf-tab.active {
  background: var(--tab-ac, var(--arc-cyan));
  border-color: transparent;
  color: #070411;
  box-shadow: 0 0 18px color-mix(in srgb, var(--tab-ac, var(--arc-cyan)) 55%, transparent);
}
.shelf-tab-cnt {
  padding: 1px 6px; border-radius: 999px;
  background: rgba(0, 0, 0, 0.28);
  font-size: 10.5px; font-weight: 800;
}
.shelf-search-row {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
}
.shelf-search-box {
  position: relative; flex: 1; min-width: 240px;
}
.shelf-search-box input {
  width: 100%; padding: 11px 38px 11px 38px; border-radius: 10px;
  border: 2px solid rgba(0, 240, 255, 0.34);
  background: #070412;
  color: #ffffff; font-size: 13px; font-weight: 700; outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.shelf-search-box input::placeholder { color: #756c9b; font-weight: 500; }
.shelf-search-box input:focus {
  border-color: var(--arc-cyan);
  box-shadow: 0 0 0 3px rgba(0, 240, 255, 0.2);
}
.shelf-search-ico {
  position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
  pointer-events: none; opacity: 0.75;
}
.shelf-search-clr {
  position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
  width: 24px; height: 24px; border-radius: 6px; border: 0;
  background: rgba(255, 255, 255, 0.1); color: #fff; cursor: pointer;
  display: none; place-items: center; font-weight: 800;
}
.shelf-search-clr.on { display: grid; }
.shelf-rnd-btn {
  padding: 11px 16px; border-radius: 10px; border: 2px solid var(--arc-gold);
  background: linear-gradient(180deg, #ffe066 0%, #f59e0b 100%);
  color: #160c02; font-family: var(--font-mono); font-size: 12.5px; font-weight: 800;
  cursor: pointer; white-space: nowrap;
  box-shadow: 0 4px 0 #8a4b04, 0 0 18px rgba(255, 208, 38, 0.32);
  transition: transform 0.1s, box-shadow 0.1s, filter 0.14s;
}
.shelf-rnd-btn:hover { filter: brightness(1.08); }
.shelf-rnd-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 #8a4b04; }
.shelf-status-line {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  font-size: 11.5px; color: var(--arc-muted);
}

/* ── PHYSICAL CARTRIDGE GRID ── */
.cart-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(222px, 1fr));
  gap: 18px;
}

.cart {
  position: relative;
  display: flex; flex-direction: column;
  min-height: 204px;
  padding: 12px;
  text-decoration: none;
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s;
  overflow: hidden;
  isolation: isolate;
}
.cart:hover {
  transform: translateY(-7px) scale(1.015);
}
.cart-top-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  margin-bottom: 8px; min-height: 22px; position: relative; z-index: 2;
}
.cart-mold {
  font-family: var(--font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.04em;
  opacity: 0.92; text-transform: uppercase;
}
.cart-label {
  flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
  padding: 10px 11px; position: relative; z-index: 2;
  border-radius: 6px;
}
.cart-title {
  margin: 0; font-family: var(--font-disp); font-size: 13px; font-weight: 700;
  line-height: 1.24; word-break: break-word;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.cart-author {
  font-size: 11px; font-weight: 700; opacity: 0.88;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.cart-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  margin-top: auto; padding-top: 6px;
  font-size: 10.5px; font-weight: 800; letter-spacing: 0.04em;
}
.cart-play-tag {
  padding: 3px 8px; border-radius: 4px;
  font-family: var(--font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.04em;
  transition: transform 0.14s;
}
.cart:hover .cart-play-tag { transform: scale(1.06); }

/* 1) NES / Денди — Classic Grey Ribbed Shell + Bold Red Label Stripe */
.cart-nes {
  border-radius: 7px 7px 5px 5px;
  background: linear-gradient(180deg, #c6cbd3 0%, #aeb4be 52%, #979ea9 100%);
  border: 2px solid #6b7280;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.65),
    inset 0 -8px 0 #7b828f,
    0 10px 22px rgba(0, 0, 0, 0.55);
  color: #111827;
}
.cart-nes::before {
  content: ''; position: absolute; top: 0; left: 10px; width: 42px; height: 42px;
  background: repeating-linear-gradient(180deg, #747b87 0 3px, #b8bec8 3px 6px);
  border-left: 1px solid #69707d; border-right: 1px solid #69707d;
  opacity: 0.9; pointer-events: none;
}
.cart-nes::after {
  content: ''; position: absolute; bottom: 0; left: 26%; right: 26%; height: 7px;
  background: repeating-linear-gradient(90deg, #374151 0 3px, #1f2937 3px 6px);
  border-radius: 3px 3px 0 0; pointer-events: none;
}
.cart-nes .cart-top-bar { padding-left: 48px; }
.cart-nes .cart-mold { color: #374151; }
.cart-nes .cart-label {
  background: linear-gradient(180deg, #17171c 0%, #232530 100%);
  border: 2px solid #09090b;
  border-top: 8px solid #e52521;
  color: #f8fafc;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
}
.cart-nes .cart-author { color: #fca5a5; }
.cart-nes .cart-foot { border-top: 1px dashed rgba(255, 255, 255, 0.16); color: #cbd5e1; }
.cart-nes .cart-play-tag { background: #e52521; color: #fff; }
.cart-nes:hover { box-shadow: inset 0 2px 0 rgba(255,255,255,0.7), 0 14px 28px rgba(229, 37, 33, 0.42); }

/* 2) Sega Mega Drive — Sleek Curved Jet-Black Shell + Electric-Blue Side Grid */
.cart-sega {
  border-radius: 26px 26px 8px 8px;
  background: linear-gradient(180deg, #222634 0%, #11131b 38%, #090b10 100%);
  border: 2px solid #2c3448;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.16),
    inset 6px 0 0 #0088ff,
    0 12px 26px rgba(0, 0, 0, 0.65);
  color: #f1f5f9;
}
.cart-sega::before {
  content: ''; position: absolute; top: 0; left: 6px; bottom: 0; width: 14px;
  background-image:
    linear-gradient(to bottom, rgba(0, 136, 255, 0.55) 1px, transparent 1px),
    linear-gradient(to right, rgba(0, 136, 255, 0.35) 1px, transparent 1px);
  background-size: 7px 7px;
  opacity: 0.85; pointer-events: none;
}
.cart-sega .cart-top-bar { padding-left: 16px; }
.cart-sega .cart-mold { color: #38bdf8; text-shadow: 0 0 8px rgba(0, 136, 255, 0.7); }
.cart-sega .cart-label {
  margin-left: 14px;
  background: linear-gradient(155deg, #0b1930 0%, #090d18 100%);
  border: 1.5px solid #0088ff;
  color: #f8fafc;
}
.cart-sega .cart-author { color: #7dd3fc; }
.cart-sega .cart-foot { border-top: 1px solid rgba(56, 189, 248, 0.25); color: #93c5fd; }
.cart-sega .cart-play-tag { background: #0088ff; color: #ffffff; }
.cart-sega:hover { border-color: #38bdf8; box-shadow: inset 6px 0 0 #38bdf8, 0 14px 30px rgba(0, 136, 255, 0.45); }

/* 3) SNES — Sculpted Lavender-Grey Shell + 4 Super Famicom Dots */
.cart-snes {
  border-radius: 18px 18px 8px 8px;
  background: linear-gradient(180deg, #d7d5e5 0%, #bebbd0 55%, #a5a1ba 100%);
  border: 2px solid #7d7899;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.75),
    inset 10px 0 0 rgba(114, 108, 146, 0.22),
    inset -10px 0 0 rgba(114, 108, 146, 0.22),
    0 12px 24px rgba(0, 0, 0, 0.55);
  color: #1e1b4b;
}
.cart-snes .cart-mold { color: #4c1d95; }
.cart-snes-dots {
  display: inline-flex; align-items: center; gap: 3px;
}
.cart-snes-dots i {
  width: 7px; height: 7px; border-radius: 50%; display: inline-block;
  border: 1px solid rgba(0, 0, 0, 0.25);
}
.cart-snes .cart-label {
  background: linear-gradient(180deg, #faf8ff 0%, #ebe7f8 100%);
  border: 2px solid #5b21b6;
  border-top: 6px solid #7c3aed;
  color: #1e1b4b;
}
.cart-snes .cart-author { color: #6d28d9; }
.cart-snes .cart-foot { border-top: 1px solid rgba(109, 40, 217, 0.22); color: #4c1d95; }
.cart-snes .cart-play-tag { background: #6d28d9; color: #ffffff; }
.cart-snes:hover { box-shadow: inset 0 2px 0 rgba(255,255,255,0.8), 0 14px 30px rgba(129, 140, 248, 0.48); }

/* 4) GBA — Sleek Compact Indigo/Purple Shell + Recessed Top Grip */
.cart-gba {
  border-radius: 14px 14px 10px 10px;
  background: linear-gradient(180deg, #4338ca 0%, #312e81 45%, #1e1b4b 100%);
  border: 2.5px solid #6366f1;
  box-shadow:
    inset 0 10px 0 rgba(15, 13, 46, 0.42),
    0 12px 24px rgba(0, 0, 0, 0.6);
  color: #eef2ff;
}
.cart-gba .cart-top-bar {
  background: rgba(15, 12, 42, 0.66);
  border: 1px solid rgba(129, 140, 248, 0.45);
  border-radius: 999px; padding: 3px 10px;
}
.cart-gba .cart-mold { color: #c7d2fe; }
.cart-gba .cart-label {
  background: linear-gradient(145deg, #17153b 0%, #2a2468 100%);
  border: 2px solid #a5b4fc;
  color: #ffffff;
}
.cart-gba .cart-author { color: #a5b4fc; }
.cart-gba .cart-foot { border-top: 1px solid rgba(165, 180, 252, 0.24); color: #c7d2fe; }
.cart-gba .cart-play-tag { background: #818cf8; color: #0f0d2b; }
.cart-gba:hover { border-color: #a5b4fc; box-shadow: 0 14px 30px rgba(168, 85, 247, 0.52); }

/* 5) GBC — Translucent Atomic-Purple Shell Showing Subtle Internal PCB Traces */
.cart-gbc {
  border-radius: 14px 14px 8px 8px;
  background:
    radial-gradient(circle at 82% 24%, rgba(226, 232, 240, 0.34) 0 14px, transparent 15px),
    repeating-linear-gradient(90deg, rgba(250, 204, 21, 0.14) 0 2px, transparent 2px 14px),
    repeating-linear-gradient(180deg, rgba(57, 255, 136, 0.11) 0 2px, transparent 2px 18px),
    linear-gradient(160deg, rgba(147, 51, 234, 0.58) 0%, rgba(88, 28, 135, 0.72) 55%, rgba(59, 7, 100, 0.82) 100%);
  border: 2px solid rgba(216, 180, 254, 0.55);
  backdrop-filter: blur(4px);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.35),
    inset 0 0 22px rgba(192, 132, 252, 0.25),
    0 12px 26px rgba(0, 0, 0, 0.62);
  color: #faf5ff;
}
.cart-gbc .cart-top-bar {
  border-radius: 999px; padding: 3px 9px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(233, 213, 255, 0.38);
}
.cart-gbc .cart-mold { color: #f3e8ff; }
.cart-gbc .cart-label {
  background: rgba(15, 7, 30, 0.84);
  border: 1.5px solid #e879f9;
  color: #ffffff;
}
.cart-gbc .cart-author { color: #f0abfc; }
.cart-gbc .cart-foot { border-top: 1px solid rgba(232, 121, 249, 0.26); color: #e9d5ff; }
.cart-gbc .cart-play-tag { background: linear-gradient(90deg, #e879f9, #38bdf8); color: #120521; }
.cart-gbc:hover { border-color: #f0abfc; box-shadow: 0 14px 32px rgba(192, 132, 252, 0.54); }

/* 6) Sega Master System — Iconic Retro White Grid Card */
.cart-sms {
  border-radius: 8px;
  background-color: #f3f5fa;
  background-image:
    linear-gradient(to right, rgba(148, 163, 184, 0.34) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(148, 163, 184, 0.34) 1px, transparent 1px);
  background-size: 14px 14px;
  border: 2px solid #94a3b8;
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 12px 24px rgba(0, 0, 0, 0.52);
  color: #0f172a;
}
.cart-sms .cart-top-bar {
  background: #dc2626; margin: -12px -12px 10px -12px; padding: 7px 12px;
  border-bottom: 2px solid #0f172a;
}
.cart-sms .cart-mold { color: #ffffff; opacity: 1; }
.cart-sms .cart-label {
  background: rgba(255, 255, 255, 0.9);
  border: 2px solid #0f172a;
  color: #0f172a;
}
.cart-sms .cart-author { color: #b91c1c; }
.cart-sms .cart-foot { border-top: 1.5px solid #cbd5e1; color: #334155; }
.cart-sms .cart-play-tag { background: #dc2626; color: #ffffff; }
.cart-sms:hover { border-color: #facc15; box-shadow: 0 14px 28px rgba(250, 204, 21, 0.44); }

/* Loading skeleton & pagination */
.cart-skel {
  min-height: 204px; border-radius: 12px;
  background: linear-gradient(110deg, rgba(255,255,255,0.04) 25%, rgba(0,240,255,0.1) 50%, rgba(255,255,255,0.04) 75%);
  background-size: 200% 100%;
  border: 1px solid rgba(255, 255, 255, 0.1);
  animation: arcShimmer 1.4s ease-in-out infinite;
}
@keyframes arcShimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
.shelf-empty {
  grid-column: 1 / -1; text-align: center; padding: 38px 18px;
  border-radius: 14px; background: rgba(14, 10, 29, 0.85);
  border: 1.5px dashed rgba(0, 240, 255, 0.35);
  color: var(--arc-muted);
}
.shelf-more-wrap {
  margin-top: 22px; display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap;
}
.shelf-more-btn {
  padding: 11px 22px; border-radius: 10px;
  border: 2px solid var(--arc-cyan);
  background: rgba(0, 240, 255, 0.14);
  color: #e6fdff; font-family: var(--font-mono); font-size: 11.5px; font-weight: 800; letter-spacing: 0.05em;
  cursor: pointer; transition: transform 0.12s, background 0.15s, box-shadow 0.15s;
}
.shelf-more-btn:hover {
  background: var(--arc-cyan); color: #05030d;
  box-shadow: 0 0 22px rgba(0, 240, 255, 0.48);
  transform: translateY(-2px);
}
.shelf-more-btn.sec {
  border-color: rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.06);
  color: #d7d1f2;
}
.shelf-more-btn.sec:hover { background: rgba(255, 255, 255, 0.16); color: #fff; box-shadow: none; }

/* ═══════════════════════════════════════════════════════════
   SECTION 3: LOCAL ROM DROP-IN SLOT (COLLAPSED DRAWER)
   ═══════════════════════════════════════════════════════════ */
.arc-local-drawer {
  margin-top: 38px; border-radius: 16px;
  background: rgba(12, 8, 26, 0.92);
  border: 1.5px solid rgba(255, 42, 133, 0.35);
  overflow: hidden;
}
.arc-local-drawer summary {
  list-style: none; cursor: pointer;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 15px 18px;
  font-size: 13px; font-weight: 800; color: #f4efff;
  background: linear-gradient(90deg, rgba(255, 42, 133, 0.14), rgba(0, 240, 255, 0.08));
}
.arc-local-drawer summary::-webkit-details-marker { display: none; }
.arc-local-body {
  padding: 18px; border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex; flex-direction: column; gap: 14px;
}
.arc-local-row {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
}
.arc-local-row select {
  padding: 9px 12px; border-radius: 9px;
  background: #070412; border: 1.5px solid rgba(0, 240, 255, 0.38);
  color: #fff; font-size: 12px; font-weight: 700;
}
.arc-drop-zone {
  padding: 26px 18px; border-radius: 14px; text-align: center; cursor: pointer;
  background: rgba(6, 4, 15, 0.82);
  border: 2px dashed rgba(0, 240, 255, 0.45);
  transition: border-color 0.16s, background 0.16s, box-shadow 0.16s;
}
.arc-drop-zone:hover, .arc-drop-zone.dragover {
  border-color: var(--arc-pink);
  background: rgba(255, 42, 133, 0.1);
  box-shadow: 0 0 24px rgba(255, 42, 133, 0.25);
}
.arc-drop-zone strong { display: block; font-size: 14px; color: #fff; margin-bottom: 6px; }
.arc-drop-zone span { display: block; font-size: 11.5px; color: var(--arc-muted); }
.arc-local-player {
  display: none; position: relative; width: 100%; height: min(70vh, 580px);
  border-radius: 14px; overflow: hidden;
  background: #000; border: 3px solid var(--arc-cyan);
  box-shadow: 0 0 32px rgba(0, 240, 255, 0.28);
}
.arc-local-player.on { display: block; }
.arc-local-player iframe { width: 100%; height: 100%; border: 0; display: block; }

/* ── Footer & Toast ── */
.arc-footer {
  margin-top: 42px; padding-top: 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  font-size: 11px; color: #8b82ad;
}
.arc-toast {
  position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%) translateY(20px);
  z-index: 95; opacity: 0; pointer-events: none;
  padding: 10px 16px; border-radius: 10px;
  background: rgba(9, 5, 22, 0.96);
  border: 1.5px solid var(--arc-cyan);
  color: #fff; font-size: 12px; font-weight: 700;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
  transition: opacity 0.2s, transform 0.2s;
}
.arc-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

@media (max-width: 720px) {
  .cab-grid { grid-template-columns: 1fr; }
  .arc-counters { grid-template-columns: repeat(2, 1fr); width: 100%; }
  .cart-grid { grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 12px; }
}
`;

export const ARCADE_HALL_CLIENT_SCRIPT = `(function () {
  'use strict';

  var PAGE_SIZE = 48;
  var HALL_CRT_KEY = 'arcade_hall_crt_mode';
  var TV_ICO = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="17 2 12 5 7 2"/></svg>';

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
  var hudRndBtn = document.getElementById('arcHudRandom');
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

  function resolveConsoleIcon(consoleId) {
    var meta = consolesById[consoleId];
    return meta && meta.icon ? meta.icon : '🕹️';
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
      crtBtn.innerHTML = TV_ICO + (on ? ' CRT: ВКЛ' : ' CRT: ВЫКЛ');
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
      padText.textContent = pads.length > 1 ? 'Геймпады: ' + pads.length + ' готовы' : 'Геймпад: готов';
    } else {
      padBadge.classList.remove('ready');
      padBadge.title = 'Подключите Xbox / DualSense / USB геймпад и нажмите любую кнопку';
      padText.textContent = 'Геймпад: готов к подключению';
    }
  }
  window.addEventListener('gamepadconnected', function (ev) {
    refreshGamepad();
    var name = ev && ev.gamepad && ev.gamepad.id ? ev.gamepad.id.slice(0, 32) : 'Контроллер';
    showToast('🎮 Геймпад подключён: ' + name);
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
    var icon = resolveConsoleIcon(cid);
    var href = '/arcade/play/' + encodeURIComponent(cid) + '/' + encodeURIComponent(fname);
    var snesDots = shell === 'cart-snes'
      ? '<span class="cart-snes-dots" aria-hidden="true">' +
        '<i style="background:#ef4444"></i><i style="background:#facc15"></i>' +
        '<i style="background:#22c55e"></i><i style="background:#3b82f6"></i></span>'
      : '<span>' + escHtml(icon) + '</span>';

    return (
      '<a class="cart ' + escHtml(shell) + '" href="' + escHtml(href) + '" data-cid="' + escHtml(cid) + '">' +
        '<div class="cart-top-bar">' +
          '<span class="cart-mold">' + escHtml(bitTag) + '</span>' +
          snesDots +
        '</div>' +
        '<div class="cart-label">' +
          '<div>' +
            '<h3 class="cart-title">' + escHtml(title) + '</h3>' +
            (author ? '<div class="cart-author">by ' + escHtml(author) + '</div>' : '') +
          '</div>' +
          '<div class="cart-foot">' +
            '<span>' + escHtml(sizeLbl || 'INSTANT ROM') + '</span>' +
            '<span class="cart-play-tag">▶ PLAY</span>' +
          '</div>' +
        '</div>' +
      '</a>'
    );
  }

  function applyFilterAndRender(resetPage) {
    if (resetPage) state.shown = PAGE_SIZE;
    var q = state.query.trim().toLowerCase();
    var cid = state.activeConsole;

    state.filtered = state.allGames.filter(function (g) {
      if (cid !== 'all' && String(g.consoleId || '') !== cid) return false;
      if (!q) return true;
      var meta = consolesById[g.consoleId] || {};
      var hay = (
        String(g.title || '') + ' ' +
        String(g.author || '') + ' ' +
        String(g.fileName || '') + ' ' +
        String(g.consoleId || '') + ' ' +
        String(meta.name || '')
      ).toLowerCase();
      return hay.indexOf(q) !== -1;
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
            '<div style="font-size:28px;margin-bottom:8px">🕹️</div>' +
            '<strong style="color:#fff">По запросу картриджей не найдено</strong>' +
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
      moreBtn.textContent = '▼ ПОКАЗАТЬ ЕЩЁ (+' + nextBatch + ')';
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
  if (hudRndBtn) {
    hudRndBtn.addEventListener('click', function () {
      launchRandom(false);
    });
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
              '<strong style="color:#fff">Не удалось загрузить каталог картриджей</strong>' +
              '<div style="margin-top:8px"><button type="button" class="shelf-more-btn" id="arcRetryBtn">↻ Повторить загрузку</button></div>' +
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
      'html,body,#g{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;color:#e5e7eb;font-family:monospace}' +
      '</style></head><body><div id="g"></div><' + 'script>' +
      'var c=' + cfg + ';' +
      'window.EJS_player="#g";' +
      'window.EJS_core=c.core;' +
      'window.EJS_gameUrl=c.url;' +
      'window.EJS_gameName=c.name;' +
      'window.EJS_pathtodata=c.ejsBase;' +
      'window.EJS_language="ru-RU";' +
      'window.EJS_color="#ff2a85";' +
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
      localLabel.textContent = '▶ Запущено локально: ' + file.name + ' (ядро: ' + chosenCore + ')';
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
    const accent2 = CLASSIC_ACCENT2[c.slug] ?? '#00f0ff';
    const stampText = `${c.year} · ${c.genre}`.toUpperCase();
    return `<article class="cab-card" style="--cab-ac:${escape(c.accent)};--cab-ac2:${escape(accent2)}">
      <div class="cab-marquee-top">
        <div class="cab-marquee-logo">
          <span class="cab-emoji" aria-hidden="true">${c.icon}</span>
          <h3 class="cab-name">${escape(c.title)}</h3>
        </div>
        <span class="cab-stamp">${escape(stampText)}</span>
      </div>
      <div class="cab-bezel">
        <div class="cab-screen">
          ${buildClassicScreenSvg(c)}
        </div>
        <div class="cab-speaker" aria-hidden="true"></div>
      </div>
      <div class="cab-deck">
        <div>
          <div class="cab-sub">${escape(c.genre)} · ${escape(c.year)}</div>
          <p class="cab-desc">${escape(c.description)}</p>
        </div>
        <div class="cab-ctrl-hint">${arcSvg('keyboard', 13)} ${escape(c.controls)}</div>
        <div class="cab-meta">
          <span class="cab-pill">${escape(c.badge)}</span>
          <span class="cab-pill">CRT Ready</span>
        </div>
        <a class="cab-coin-btn" href="/arcade/classic/${encodeURIComponent(c.slug)}">${arcSvg('play', 13)} ВСТАВИТЬ ЖЕТОН</a>
      </div>
    </article>`;
  }).join('\n');

  const consoleTabsHtml = [
    `<button type="button" class="shelf-tab active" data-console-tab="all" style="--tab-ac:#00f0ff">${arcSvg('spark', 13)} Все <span class="shelf-tab-cnt" data-count-for="all">…</span></button>`,
    ...ARCADE_CONSOLES.map(
      (c) =>
        `<button type="button" class="shelf-tab" data-console-tab="${escape(c.id)}" style="--tab-ac:${escape(c.accent)}">${arcSvg('chip', 13)} ${escape(c.name)} <span class="shelf-tab-cnt" data-count-for="${escape(c.id)}">0</span></button>`,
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
<meta name="description" content="Неоновый зал аркадных автоматов 80-х/90-х: 320+ картриджей NES, Sega MD, GBA, SNES, GBC, Sega MS и 6 культовых легенд ПК — запуск в один клик с геймпадом.">
<meta property="og:title" content="🕹️ ARCADE HALL — 320+ ретро-игр из коробки">
<meta property="og:description" content="Вставляй картридж NES, Sega, SNES, GBA, GBC или запускай DOOM, Diablo I, Wolfenstein 3D и Minecraft Classic прямо в CRT-кабинете.">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/arcade`)}">` : ''}
<meta name="theme-color" content="#06040f">
<link rel="icon" href="${ARCADE_FAVICON}">
${ARCADE_FONT_LINKS}
<style>${ARCADE_HALL_STYLE}</style>
</head>
<body>
<div class="arc-stage" aria-hidden="true">
  <div class="arc-horizon-glow"></div>
  <div class="arc-grid-viewport"><div class="arc-grid-plane"></div></div>
</div>
<div class="arc-crt-overlay" aria-hidden="true"></div>

<header class="arc-hud">
  <div class="arc-hud-left">
    <a class="hud-btn" href="/games">${arcSvg('arrowLeft', 14)} Все игры</a>
    <a class="arc-hud-brand" href="/arcade">${arcSvg('gamepad', 15)} ARCADE HALL</a>
  </div>
  <div class="arc-hud-right">
    <span class="hud-pad" id="arcPadStatus" title="Подключите геймпад"><i></i><span id="arcPadText">Геймпад: готов к подключению</span></span>
    <button type="button" class="hud-btn" id="arcCrtBtn">${arcSvg('tv', 14)} CRT: ВЫКЛ</button>
    <button type="button" class="hud-btn rnd" id="arcHudRandom">${arcSvg('dice', 14)} Случайная игра</button>
  </div>
</header>

<main class="arc-wrap">
  <section class="arc-marquee">
    <div class="arc-marquee-inner">
      <div>
        <div class="arc-coin-led"><b></b><span>INSERT COIN · FREE PLAY · 99 CREDITS</span></div>
        <h1>ARCADE HALL // 320+ ИГР</h1>
        <p class="arc-marquee-sub">ИЗ КОРОБКИ · 6 КОНСОЛЕЙ + 6 ЛЕГЕНД ПК · ГЕЙМПАД PLUG &amp; PLAY · 0 МБ СКАЧИВАНИЯ</p>
      </div>
      <div class="arc-counters">
        <div class="arc-counter"><strong id="arcStatTotal">320+</strong><span>КАРТРИДЖЕЙ</span></div>
        <div class="arc-counter pink"><strong>0${FEATURED_ARCADE_CLASSICS.length}</strong><span>АВТОМАТОВ</span></div>
        <div class="arc-counter gold"><strong>0${ARCADE_CONSOLES.length}</strong><span>КОНСОЛЕЙ</span></div>
        <div class="arc-counter green"><strong>FREE</strong><span>PLAY MODE</span></div>
      </div>
    </div>
  </section>

  <section aria-labelledby="secCabinetsTitle">
    <div class="arc-sec-head">
      <div>
        <span class="arc-sec-kicker">★ HALL OF FAME · FULLSCREEN CRT CABINETS</span>
        <h2 id="secCabinetsTitle">6 легендарных игровых автоматов</h2>
        <p class="arc-sec-note">Нативные WASM/DOS/WebGL порты культовой классики — открываются в нашем CRT-кабинете без внешних переходов.</p>
      </div>
    </div>
    <div class="cab-grid">
      ${classicCardsHtml}
    </div>
  </section>

  <section aria-labelledby="secShelfTitle">
    <div class="arc-sec-head">
      <div>
        <span class="arc-sec-kicker cyan">⚡ ZERO-UPLOAD CARTRIDGE SHELF · EMULATORJS</span>
        <h2 id="secShelfTitle">Полка картриджей (320+ готовых ROM)</h2>
        <p class="arc-sec-note">Настоящие корпуса картриджей 6 систем. Жми на любой — CRT-монитор и эмулятор стартуют мгновенно.</p>
      </div>
    </div>

    <div class="shelf-panel">
      <div class="shelf-tabs" role="tablist" aria-label="Фильтр консолей">
        ${consoleTabsHtml}
      </div>
      <div class="shelf-search-row">
        <div class="shelf-search-box">
          <span class="shelf-search-ico" aria-hidden="true">${arcSvg('search', 15)}</span>
          <input id="arcSearch" type="search" placeholder="Мгновенный поиск по всем 320+ картриджам (название, автор, консоль)..." autocomplete="off">
          <button type="button" class="shelf-search-clr" id="arcSearchClear" aria-label="Очистить поиск">×</button>
        </div>
        <button type="button" class="shelf-rnd-btn" id="arcShelfRandom">${arcSvg('dice', 14)} Случайный картридж</button>
      </div>
      <div class="shelf-status-line">
        <span id="arcShelfStatus">Загружаем каталог картриджей...</span>
        <span>Поддержка Xbox / DualSense / Switch Pro + клавиатура</span>
      </div>
    </div>

    <div class="cart-grid" id="arcCartGrid"></div>

    <div class="shelf-more-wrap" id="arcMoreWrap" style="display:none">
      <button type="button" class="shelf-more-btn" id="arcMoreBtn">▼ ПОКАЗАТЬ ЕЩЁ</button>
      <button type="button" class="shelf-more-btn sec" id="arcShowAllBtn">ПОКАЗАТЬ ВСЕ</button>
    </div>
  </section>

  <details class="arc-local-drawer" id="arcLocalDrawer">
    <summary>
      <span style="display:inline-flex;align-items:center;gap:8px">${arcSvg('cart', 16)} Свой ROM-картридж с ПК (.nes, .sfc, .md, .gba, .gbc, .n64, .nds, .iso, .chd, .zip) — 100% локально</span>
      <a class="hud-btn" href="/arcade/local">${arcSvg('fullscreen', 14)} Открыть в полном CRT-кабинете</a>
    </summary>
    <div class="arc-local-body">
      <div class="arc-local-row">
        <label for="arcLocalCore" style="font-size:12px;color:#b7afd6;font-weight:700">Система (для .zip/.bin):</label>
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
        <span id="arcLocalNowPlaying" style="font-size:12px;color:#39ff88;font-weight:700"></span>
      </div>
      <div class="arc-drop-zone" id="arcLocalDrop">
        <strong>📂 Перетащи ROM-файл сюда или нажми, чтобы выбрать с диска</strong>
        <span>Файл читается напрямую через URL.createObjectURL и EmulatorJS — на сервер ничего не загружается.</span>
      </div>
      <input type="file" id="arcLocalFile" accept=".nes,.fds,.unf,.sfc,.smc,.md,.gen,.bin,.smd,.gba,.gb,.gbc,.sms,.gg,.n64,.z64,.v64,.nds,.iso,.chd,.cue,.pbp,.pce,.a26,.zip" hidden>
      <div class="arc-local-player" id="arcLocalPlayer"></div>
    </div>
  </details>

  <footer class="arc-footer">
    <span>${escape(SERVER_CREDIT)}</span>
    <span>ARCADE HALL · EmulatorJS + WASM · CRT Ready · 0 ₽ Free Play</span>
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
  --cab-bg: #05030d;
  --cab-bar: #0d081d;
  --cab-bezel: #151029;
  --cab-ink: #f6f4ff;
  --cab-muted: #9e96bf;
  --cab-pink: #ff2a85;
  --cab-cyan: #00f0ff;
  --cab-green: #39ff88;
  --cab-gold: #ffd026;
  --font-px: 'Press Start 2P', monospace;
  --font-disp: 'Unbounded', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; height: 100%; width: 100%;
  overflow: hidden;
  background:
    radial-gradient(60% 45% at 50% 0%, color-mix(in srgb, var(--ac) 20%, transparent), transparent 72%),
    var(--cab-bg);
  color: var(--cab-ink);
  font-family: var(--font-mono);
  display: flex; flex-direction: column;
}
a { color: inherit; text-decoration: none; }
button, select { font: inherit; color: inherit; }

/* ── Top Control Bezel Bar ── */
.cab-bar {
  flex: 0 0 auto; min-height: 54px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 14px;
  background: rgba(11, 7, 25, 0.96);
  border-bottom: 2px solid color-mix(in srgb, var(--ac) 65%, #2a214a);
  box-shadow: 0 6px 26px rgba(0, 0, 0, 0.65);
  z-index: 30;
}
.cab-bar-l, .cab-bar-r { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.arc-ico { flex-shrink: 0; display: inline-block; vertical-align: -2px; }
.cab-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 11px; border-radius: 8px;
  border: 1.5px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #f2efff; font-size: 11.5px; font-weight: 700; cursor: pointer;
  white-space: nowrap; transition: border-color 0.14s, background 0.14s, box-shadow 0.14s;
}
.cab-btn:hover {
  border-color: var(--ac);
  background: color-mix(in srgb, var(--ac) 18%, rgba(255, 255, 255, 0.06));
  box-shadow: 0 0 14px color-mix(in srgb, var(--ac) 34%, transparent);
}
.cab-btn.active {
  border-color: var(--cab-green);
  background: rgba(57, 255, 136, 0.16);
  color: #dcffe9;
}
.cab-btn.muted {
  border-color: var(--cab-pink);
  background: rgba(255, 42, 133, 0.18);
  color: #ffd6e8;
}
.cab-core-dock {
  display: inline-flex; align-items: center; gap: 5px;
}
.cab-core-select {
  padding: 6px 9px; border-radius: 8px;
  border: 1.5px solid rgba(0, 240, 255, 0.36);
  background: rgba(10, 6, 24, 0.92);
  color: #e9e6ff; font-size: 11px; font-weight: 700; cursor: pointer;
  max-width: 175px;
}
.cab-core-select:focus { outline: none; border-color: var(--ac); }
.cab-kbd-hint {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 5px 9px; border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(0, 0, 0, 0.36);
  font-size: 10.5px; font-weight: 700; color: #b7afd6; white-space: nowrap;
}
.cab-kbd-hint kbd {
  padding: 1px 5px; border-radius: 4px;
  background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(0, 240, 255, 0.38);
  color: #e6fdff; font-family: var(--font-mono); font-size: 10px; font-weight: 800;
}
.cab-console-badge {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 9px; border-radius: 7px;
  background: color-mix(in srgb, var(--ac) 24%, #090517);
  border: 1.5px solid var(--ac);
  color: #ffffff; font-size: 11px; font-weight: 800; white-space: nowrap;
}
.cab-title-box { display: flex; flex-direction: column; min-width: 0; }
.cab-game-title {
  font-family: var(--font-disp); font-size: 13px; font-weight: 800; color: #fff;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 30vw;
}
.cab-game-author { font-size: 11px; color: var(--cab-muted); }
.cab-pad-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 10px; border-radius: 8px;
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  background: rgba(0, 0, 0, 0.35);
  font-size: 11px; font-weight: 700; color: #9c94be;
}
.cab-pad-pill i { width: 7px; height: 7px; border-radius: 50%; background: #64748b; }
.cab-pad-pill.ready {
  border-color: var(--cab-green); color: #dcffe9; background: rgba(57, 255, 136, 0.14);
}
.cab-pad-pill.ready i { background: var(--cab-green); box-shadow: 0 0 8px var(--cab-green); }

/* ── Main Centered CRT Monitor Stage ── */
.cab-stage {
  flex: 1; min-height: 0; position: relative;
  display: flex; align-items: center; justify-content: center;
  padding: clamp(8px, 1.8vw, 18px);
  overflow: hidden;
}
.cab-stage.dragover::after {
  content: '💾 ОТПУСТИ ROM-ФАЙЛ, ЧТОБЫ ВСТАВИТЬ КАРТРИДЖ';
  position: absolute; inset: 12px; z-index: 60;
  display: grid; place-items: center;
  border-radius: 18px;
  background: rgba(8, 4, 22, 0.9);
  border: 3px dashed var(--cab-pink);
  font-family: var(--font-px); font-size: 13px; color: #fff; text-align: center;
}
.crt-shell {
  position: relative;
  width: min(100%, calc((100dvh - 118px) * 1.3333));
  height: 100%;
  max-width: 100%;
  display: flex; flex-direction: column;
  padding: 12px 12px 10px;
  border-radius: 22px;
  background: linear-gradient(180deg, #1d1735 0%, #110d22 50%, #0a0715 100%);
  border: 3px solid color-mix(in srgb, var(--ac) 52%, #2c2252);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.14),
    0 20px 60px rgba(0, 0, 0, 0.78),
    0 0 40px color-mix(in srgb, var(--ac) 24%, transparent);
  transition: width 0.2s ease;
}
.crt-shell.ratio-wide {
  width: min(100%, calc((100dvh - 118px) * 1.7777));
}
.crt-shell.ratio-full {
  width: 100%;
  padding: 6px;
  border-radius: 12px;
}
.crt-viewport {
  position: relative; flex: 1; min-height: 0; width: 100%;
  border-radius: 14px; overflow: hidden;
  background: #000000;
  border: 3px solid #06040d;
  box-shadow: inset 0 0 36px rgba(0, 0, 0, 0.95);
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
      rgba(0, 0, 0, 0.28) 3px,
      rgba(0, 0, 0, 0.28) 4px
    ),
    radial-gradient(ellipse at center, transparent 62%, rgba(0, 0, 0, 0.56) 100%);
}
body.crt-on .crt-glass { opacity: 1; }

.crt-chin {
  flex: 0 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding: 8px 6px 0;
  font-size: 10.5px; color: #9c94be;
}
.crt-power {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.06em; color: #d8d3f2;
}
.crt-power i {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--cab-green); box-shadow: 0 0 10px var(--cab-green);
}
.crt-ratios { display: inline-flex; gap: 5px; }
.crt-ratio-btn {
  padding: 3px 8px; border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.05);
  font-size: 10px; font-weight: 800; color: #c4bce3; cursor: pointer;
}
.crt-ratio-btn.active {
  background: var(--ac); border-color: transparent; color: #070411;
}

/* ── Local Drop Screen Inside CRT ── */
.crt-local-prompt {
  position: absolute; inset: 0; z-index: 15;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  padding: 24px; text-align: center;
  background:
    radial-gradient(circle at 50% 42%, rgba(255, 42, 133, 0.16), transparent 64%),
    #060410;
}
.crt-local-prompt h2 {
  margin: 0; font-family: var(--font-px); font-size: clamp(13px, 2vw, 18px);
  color: #fff; line-height: 1.5;
}
.crt-local-prompt p { margin: 0; max-width: 460px; font-size: 12.5px; color: #b5add6; line-height: 1.55; }
.crt-local-controls {
  display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap;
}
.crt-local-controls select {
  padding: 10px 12px; border-radius: 9px;
  background: #100a24; border: 1.5px solid var(--cab-cyan); color: #fff; font-weight: 700;
}
.crt-pick-btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 11px 18px; border-radius: 10px; border: 0; cursor: pointer;
  background: linear-gradient(180deg, #ff5ea5 0%, #ff2a85 100%);
  color: #fff; font-family: var(--font-mono); font-size: 12px; font-weight: 800; letter-spacing: 0.04em;
  box-shadow: 0 4px 0 #8a0e44, 0 0 22px rgba(255, 42, 133, 0.45);
}

/* ── Controls Cheat-Sheet Modal ── */
.arc-modal-bg {
  position: fixed; inset: 0; z-index: 80;
  display: none; align-items: center; justify-content: center; padding: 16px;
  background: rgba(4, 2, 12, 0.78); backdrop-filter: blur(8px);
}
.arc-modal-bg.open { display: flex; }
.arc-modal {
  width: min(520px, 100%); border-radius: 16px; padding: 20px;
  background: #120c26; border: 2px solid var(--cab-cyan);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75), 0 0 32px rgba(0, 240, 255, 0.25);
}
.arc-modal-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-bottom: 14px;
}
.arc-modal-head h3 {
  margin: 0; display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--font-mono); font-size: 13px; font-weight: 800; color: var(--cab-cyan);
}
.arc-key-grid {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;
}
.arc-key-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 10px; border-radius: 8px;
  background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 11.5px;
}
.arc-key-row kbd {
  padding: 3px 7px; border-radius: 5px;
  background: #060410; border: 1px solid var(--cab-pink);
  color: #fff; font-weight: 800; font-size: 11px;
}
.arc-modal-tip {
  margin-top: 12px; padding: 10px 12px; border-radius: 9px;
  background: rgba(57, 255, 136, 0.1); border: 1px solid rgba(57, 255, 136, 0.35);
  font-size: 11.5px; color: #d9ffe8; line-height: 1.5;
}
@media (max-width: 720px) {
  .cab-game-title { max-width: 55vw; }
  .arc-key-grid { grid-template-columns: 1fr; }
  .crt-shell { width: 100%; padding: 6px; border-radius: 12px; }
}
`;

export const ARCADE_PLAY_CLIENT_SCRIPT = `(function () {
  'use strict';

  var CRT_KEY = 'arcade_crt_mode';
  var ICO_TV = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="17 2 12 5 7 2"/></svg>';
  var ICO_LINK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  var ICO_CHECK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var ICO_VOL = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';
  var ICO_MUTE = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  var bootEl = document.getElementById('arcPlayBoot');
  var cfg = { localOnly: true, consoleId: '', fileName: '', core: 'nes', romUrl: '', accent: '#00f0ff', title: '' };
  if (bootEl && bootEl.textContent) {
    try { cfg = JSON.parse(bootEl.textContent); } catch (_err) { /* fallback */ }
  }

  var crtBtn = document.getElementById('playCrtBtn');
  var muteBtn = document.getElementById('playMuteBtn');
  var ctrlBtn = document.getElementById('playCtrlBtn');
  var modalBg = document.getElementById('playCtrlModal');
  var modalClose = document.getElementById('playCtrlClose');
  var copyBtn = document.getElementById('playCopyBtn');
  var fsBtn = document.getElementById('playFsBtn');
  var swapBtn = document.getElementById('playSwapBtn');
  var swapInput = document.getElementById('playSwapFile');
  var coreDock = document.getElementById('cabCoreDock');
  var shellEl = document.getElementById('crtShell');
  var stageEl = document.getElementById('cabStage');
  var viewportEl = document.getElementById('crtViewport');
  var promptEl = document.getElementById('crtLocalPrompt');
  var pickBtn = document.getElementById('crtLocalPickBtn');
  var coreSel = document.getElementById('crtLocalCore');
  var titleEl = document.getElementById('cabGameTitle');
  var authorEl = document.getElementById('cabGameAuthor');
  var padPill = document.getElementById('playPadPill');
  var padLbl = document.getElementById('playPadLbl');

  var bootedNative = false;
  var activeBlobUrl = null;
  var lastLocalFile = null;
  var isMuted = false;

  /* ── CRT Scanlines Toggle ── */
  function setCrt(on) {
    document.body.classList.toggle('crt-on', !!on);
    if (crtBtn) {
      crtBtn.classList.toggle('active', !!on);
      crtBtn.innerHTML = ICO_TV + (on ? ' CRT: ВКЛ' : ' CRT: ВЫКЛ');
    }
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

  /* ── Quick Mute Toggle (Button & M Key) ── */
  function applyEmulatorMute(muted) {
    isMuted = !!muted;
    if (muteBtn) {
      muteBtn.classList.toggle('muted', isMuted);
      muteBtn.innerHTML = isMuted ? (ICO_MUTE + ' Без звука') : (ICO_VOL + ' Звук');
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

  /* ── Controls Modal & Shortcuts (Esc / M) ── */
  function toggleModal(open) {
    if (modalBg) modalBg.classList.toggle('open', !!open);
  }
  if (ctrlBtn) ctrlBtn.addEventListener('click', function () { toggleModal(true); });
  if (modalClose) modalClose.addEventListener('click', function () { toggleModal(false); });
  if (modalBg) {
    modalBg.addEventListener('click', function (ev) {
      if (ev.target === modalBg) toggleModal(false);
    });
  }
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      toggleModal(false);
      return;
    }
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((ev.key === 'm' || ev.key === 'M' || ev.code === 'KeyM') && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      applyEmulatorMute(!isMuted);
    }
  });

  /* ── Copy Invite Link & Fullscreen ── */
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(function () {});
      copyBtn.innerHTML = ICO_CHECK + ' Ссылка скопирована';
      setTimeout(function () { copyBtn.innerHTML = ICO_LINK + ' Позвать друга'; }, 1800);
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
    padLbl.textContent = found ? 'Геймпад OK' : 'Геймпад';
  }
  window.addEventListener('gamepadconnected', pollGamepad);
  window.addEventListener('gamepaddisconnected', pollGamepad);
  pollGamepad();
  setInterval(pollGamepad, 2500);

  /* ── EmulatorJS Native Boot (Same-Origin Proxy + jsDelivr Mirror + Visible Loader) ── */
  function loadEmulatorNative(coreName, gameUrl, gameName, accentColor) {
    bootedNative = true;
    if (promptEl) promptEl.style.display = 'none';
    var ejsHost = document.getElementById('ejsGame');
    if (ejsHost) {
      ejsHost.innerHTML =
        '<div id="ejsBootSplash" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#070511;color:#e2e8f0;font-family:JetBrains Mono,monospace;font-size:13px;z-index:2;text-align:center;padding:20px">' +
          '<div style="width:28px;height:28px;border:2.5px solid rgba(0,240,255,.25);border-top-color:#00f0ff;border-radius:50%;animation:ejsSpin .8s linear infinite"></div>' +
          '<div style="font-weight:700;color:#fff">Загружаем ядро ' + String(coreName || '').toUpperCase() + ' и картридж…</div>' +
          '<div id="ejsBootSub" style="font-size:11.5px;color:#94a3b8">Через прокси сайта (без блокировок CDN)</div>' +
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
          sub.style.color = '#fb7185';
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
      window.EJS_color = accentColor || '#00f0ff';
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

  function dockCoreSelectorInHeader() {
    if (!coreSel || !coreDock) return;
    if (coreSel.parentNode !== coreDock) {
      coreSel.className = 'cab-core-select';
      coreDock.appendChild(coreSel);
    }
    coreDock.style.display = 'inline-flex';
  }

  function bootLocalFile(file) {
    if (!file) return;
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

    // Always keep #crtLocalCore visible in header bar for subsequent «Свой ROM» swaps!
    dockCoreSelectorInHeader();

    if (!bootedNative) {
      loadEmulatorNative(selectedCore, blobUrl, file.name, cfg.accent);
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
      color: cfg.accent || '#00f0ff',
      ejsBase: swapEjsBase,
    }).replace(/</g, '\\\\u003c');

    var frameDoc =
      '<!doctype html><html><head><meta charset="utf-8"><style>' +
      'html,body,#g{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;color:#e5e7eb;font-family:monospace}' +
      '</style></head><body><div id="g"></div><' + 'script>' +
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
    // Defer URL.revokeObjectURL until the new iframe fires load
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
  }

  /* ── Local File Swap & Drag-and-Drop Anywhere in Cabinet ── */
  if (swapBtn && swapInput) {
    swapBtn.addEventListener('click', function () {
      dockCoreSelectorInHeader();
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
      if (lastLocalFile) bootLocalFile(lastLocalFile);
    });
  }
  if (stageEl) {
    stageEl.addEventListener('dragover', function (ev) {
      ev.preventDefault();
      stageEl.classList.add('dragover');
    });
    stageEl.addEventListener('dragleave', function (ev) {
      if (ev.target === stageEl) stageEl.classList.remove('dragover');
    });
    stageEl.addEventListener('drop', function (ev) {
      ev.preventDefault();
      stageEl.classList.remove('dragover');
      var files = ev.dataTransfer && ev.dataTransfer.files;
      if (files && files[0]) bootLocalFile(files[0]);
    });
  }

  /* ── Auto-Start Server ROM Immediately ── */
  if (!cfg.localOnly && cfg.consoleId && cfg.fileName) {
    var romUrl = cfg.romUrl || ('/api/arcade/rom/' + encodeURIComponent(cfg.consoleId) + '/' + encodeURIComponent(cfg.fileName));
    loadEmulatorNative(cfg.core || 'nes', romUrl, cfg.title || cfg.fileName, cfg.accent);
  }
})();`;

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

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(displayTitle)} — ARCADE HALL</title>
<meta name="theme-color" content="#05030d">
<link rel="icon" href="${ARCADE_FAVICON}">
${ARCADE_FONT_LINKS}
<style>${ARCADE_CABINET_STYLE}</style>
</head>
<body class="crt-on" style="--ac:${escape(consoleMeta.accent)}">
<header class="cab-bar">
  <div class="cab-bar-l">
    <a class="cab-btn" href="/arcade">${arcSvg('arrowLeft', 14)} Назад в Аркаду</a>
    <span class="cab-console-badge">${arcSvg('chip', 13)} ${escape(localOnly ? 'LOCAL SLOT' : consoleMeta.name)}</span>
    <div class="cab-title-box">
      <span class="cab-game-title" id="cabGameTitle">${escape(displayTitle)}</span>
      <span class="cab-game-author" id="cabGameAuthor">${escape(displayAuthor)}</span>
    </div>
  </div>
  <div class="cab-bar-r">
    <span class="cab-kbd-hint" title="M — переключить звук · Esc — выход из полного экрана / закрыть окно"><kbd>M</kbd> Звук · <kbd>Esc</kbd> Выход</span>
    <span class="cab-pad-pill" id="playPadPill"><i></i><span id="playPadLbl">Геймпад</span></span>
    <button type="button" class="cab-btn" id="playMuteBtn" title="Включить / выключить звук (M)">${arcSvg('volume', 14)} Звук</button>
    <button type="button" class="cab-btn active" id="playCrtBtn">${arcSvg('tv', 14)} CRT: ВКЛ</button>
    <button type="button" class="cab-btn" id="playCtrlBtn">${arcSvg('gamepad', 14)} Управление</button>
    <span class="cab-core-dock" id="cabCoreDock" style="display:${localOnly ? 'none' : 'inline-flex'}">${
      localOnly
        ? ''
        : `<select id="crtLocalCore" class="cab-core-select" aria-label="Ядро консоли для своего ROM" title="Консоль для «Свой ROM» (.zip/.bin)">
            <option value="auto">Ядро: Авто</option>
            <option value="nes">NES / Денди</option>
            <option value="segaMD">Sega Mega Drive</option>
            <option value="snes">Super Nintendo</option>
            <option value="gba">Game Boy Advance</option>
            <option value="gb">Game Boy / Color</option>
            <option value="segaMS">Sega Master System</option>
            <option value="n64">Nintendo 64</option>
            <option value="nds">Nintendo DS</option>
            <option value="psx">PlayStation 1</option>
          </select>`
    }</span>
    <button type="button" class="cab-btn" id="playSwapBtn">${arcSvg('cart', 14)} Свой ROM</button>
    <button type="button" class="cab-btn" id="playCopyBtn">${arcSvg('link', 14)} Позвать друга</button>
    <button type="button" class="cab-btn" id="playFsBtn">${arcSvg('fullscreen', 14)} Полный экран</button>
  </div>
</header>

<main class="cab-stage" id="cabStage">
  <div class="crt-shell" id="crtShell">
    <div class="crt-viewport" id="crtViewport">
      <div id="ejsGame"></div>
      ${
        localOnly
          ? `<div class="crt-local-prompt" id="crtLocalPrompt">
              <div style="color:#00f0ff">${arcSvg('cart', 44)}</div>
              <h2>ВСТАВЬ СВОЙ ROM-КАРТРИДЖ</h2>
              <p>Перетащи файл (.nes, .sfc, .md, .gba, .gbc, .sms, .n64, .nds, .iso, .chd, .zip) прямо на этот экран CRT или выбери с компьютера — игра запустится 100% локально.</p>
              <div class="crt-local-controls">
                <select id="crtLocalCore" aria-label="Выбор консоли">
                  <option value="auto">Авто-определение системы</option>
                  <option value="nes">NES / Денди</option>
                  <option value="segaMD">Sega Mega Drive</option>
                  <option value="snes">Super Nintendo (SNES)</option>
                  <option value="gba">Game Boy Advance</option>
                  <option value="gb">Game Boy / Color</option>
                  <option value="segaMS">Sega Master System</option>
                  <option value="n64">Nintendo 64</option>
                  <option value="nds">Nintendo DS</option>
                  <option value="psx">PlayStation 1</option>
                </select>
                <button type="button" class="crt-pick-btn" id="crtLocalPickBtn">${arcSvg('folder', 15)} ВЫБРАТЬ ROM</button>
              </div>
            </div>`
          : ''
      }
      <div class="crt-glass" aria-hidden="true"></div>
    </div>
    <div class="crt-chin">
      <span class="crt-power"><i></i><span>TRINITRON CRT · ${escape(coreName.toUpperCase())}</span></span>
      <div class="crt-ratios" role="group" aria-label="Соотношение экрана">
        <button type="button" class="crt-ratio-btn active" data-ratio="43">4:3</button>
        <button type="button" class="crt-ratio-btn" data-ratio="169">16:9</button>
        <button type="button" class="crt-ratio-btn" data-ratio="full">FULL</button>
      </div>
    </div>
  </div>
</main>

<input type="file" id="playSwapFile" accept=".nes,.fds,.unf,.sfc,.smc,.md,.gen,.bin,.smd,.gba,.gb,.gbc,.sms,.gg,.n64,.z64,.v64,.nds,.iso,.chd,.cue,.pbp,.pce,.a26,.zip" hidden>

<div class="arc-modal-bg" id="playCtrlModal" role="dialog" aria-modal="true" aria-labelledby="playCtrlTitle">
  <div class="arc-modal">
    <div class="arc-modal-head">
      <h3 id="playCtrlTitle">${arcSvg('gamepad', 16)} УПРАВЛЕНИЕ В КАБИНЕТЕ</h3>
      <button type="button" class="cab-btn" id="playCtrlClose">${arcSvg('close', 14)} Закрыть</button>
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
      <strong>Plug &amp; Play Геймпад:</strong> Подключи Xbox, DualSense, Switch Pro или 8BitDo — кнопки подхватятся автоматически. В нижней панели EmulatorJS доступны мгновенные <b>Save / Load State</b>, перемотка и переназначение клавиш. Также можно перетащить любой свой ROM прямо на экран!
    </div>
  </div>
</div>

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
  var ICO_TV = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><polyline points="17 2 12 5 7 2"/></svg>';
  var ICO_LINK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
  var ICO_CHECK = '<svg class="arc-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var crtBtn = document.getElementById('clsCrtBtn');
  var copyBtn = document.getElementById('clsCopyBtn');
  var fsBtn = document.getElementById('clsFsBtn');
  var shellEl = document.getElementById('clsShell');
  var padPill = document.getElementById('clsPadPill');
  var padLbl = document.getElementById('clsPadLbl');

  function setCrt(on) {
    document.body.classList.toggle('crt-on', !!on);
    if (crtBtn) {
      crtBtn.classList.toggle('active', !!on);
      crtBtn.innerHTML = ICO_TV + (on ? ' CRT: ВКЛ' : ' CRT: ВЫКЛ');
    }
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
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(function () {});
      copyBtn.innerHTML = ICO_CHECK + ' Ссылка скопирована';
      setTimeout(function () { copyBtn.innerHTML = ICO_LINK + ' Скопировать ссылку'; }, 1800);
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
    padLbl.textContent = ok ? 'Геймпад OK' : 'Геймпад';
  }
  window.addEventListener('gamepadconnected', pollPad);
  window.addEventListener('gamepaddisconnected', pollPad);
  pollPad();
})();`;

export function renderArcadeClassicPage(classic: FeaturedArcadeClassic): string {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(classic.title)} (${escape(classic.year)}) — ARCADE HALL</title>
<meta name="theme-color" content="#05030d">
<link rel="icon" href="${ARCADE_FAVICON}">
${ARCADE_FONT_LINKS}
<style>${ARCADE_CABINET_STYLE}</style>
</head>
<body style="--ac:${escape(classic.accent)}">
<header class="cab-bar">
  <div class="cab-bar-l">
    <a class="cab-btn" href="/arcade">${arcSvg('arrowLeft', 14)} В Аркадный зал</a>
    <span class="cab-console-badge">${arcSvg('gamepad', 13)} ${escape(classic.badge)}</span>
    <div class="cab-title-box">
      <span class="cab-game-title">${escape(classic.title)}</span>
      <span class="cab-game-author">${escape(classic.year)} · ${escape(classic.genre)}</span>
    </div>
  </div>
  <div class="cab-bar-r">
    <span class="cab-kbd-hint" title="Esc — освободить курсор или выйти из полного экрана; M — звук внутри игры"><kbd>M</kbd> Звук · <kbd>Esc</kbd> Выход</span>
    <span class="cab-pad-pill" id="clsPadPill"><i></i><span id="clsPadLbl">Геймпад</span></span>
    <button type="button" class="cab-btn" id="clsCrtBtn">${arcSvg('tv', 14)} CRT: ВЫКЛ</button>
    <button type="button" class="cab-btn" id="clsCopyBtn">${arcSvg('link', 14)} Скопировать ссылку</button>
    <button type="button" class="cab-btn" id="clsFsBtn">${arcSvg('fullscreen', 14)} Полный экран</button>
  </div>
</header>

<main class="cab-stage" id="arcClassicStage">
  <div class="crt-shell ratio-full" id="clsShell">
    <div class="crt-viewport">
      <iframe
        class="cls-frame"
        src="${escape(classic.url)}"
        title="${escape(classic.title)}"
        allow="fullscreen; gamepad; autoplay; pointer-lock; clipboard-read; clipboard-write"
        allowfullscreen
      ></iframe>
      <div class="crt-glass" aria-hidden="true"></div>
    </div>
    <div class="crt-chin">
      <span class="crt-power"><i></i><span>${escape(classic.badge)} · ${escape(classic.year)}</span></span>
      <span>⌨️ ${escape(classic.controls)}</span>
    </div>
  </div>
</main>

<script>${ARCADE_CLASSIC_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
