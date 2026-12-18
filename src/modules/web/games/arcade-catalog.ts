/**
 * Retro Arcade Catalog & Safe CORS-Clean ROM Proxy:
 * 1. Консоли EmulatorJS + публичные homebrew-репозитории `retrobrews/*-games`.
 * 2. Проверенные WASM-классики (HTTP 200, без X-Frame-Options/frame-ancestors).
 * 3. Авто-индексатор GitHub Contents API + README.md с 6-часовым кэшем и 24 проверенными fallback-ROM.
 * 4. Безопасный прокси-загрузчик ROM с жёсткой валидацией, лимитом 16 МБ и LRU-кэшем.
 */

// ═══════════════════════════════════════════════════════════════════════════
// 1. SUPPORTED CONSOLES (EMULATORJS <-> RETROBREWS)
// ═══════════════════════════════════════════════════════════════════════════

export type ArcadeConsoleId = 'nes' | 'md' | 'gba' | 'snes' | 'gbc' | 'sms';

export interface ArcadeConsoleMeta {
  readonly id: ArcadeConsoleId;
  readonly name: string;
  readonly shortName: string;
  readonly ejsCore: string;
  readonly repo: string;
  readonly exts: readonly string[];
  readonly accent: string;
  readonly shellClass: string;
  readonly icon: string;
}

export const ARCADE_CONSOLES: readonly ArcadeConsoleMeta[] = [
  {
    id: 'nes',
    name: 'NES / Денди',
    shortName: 'NES',
    ejsCore: 'nes',
    repo: 'nes-games',
    exts: ['.nes'],
    accent: '#ef4444',
    shellClass: 'cart-nes',
    icon: 'nes',
  },
  {
    id: 'md',
    name: 'Sega Mega Drive',
    shortName: 'SEGA',
    ejsCore: 'segaMD',
    repo: 'md-games',
    exts: ['.bin', '.md', '.gen'],
    accent: '#38bdf8',
    shellClass: 'cart-sega',
    icon: 'md',
  },
  {
    id: 'gba',
    name: 'Game Boy Advance',
    shortName: 'GBA',
    ejsCore: 'gba',
    repo: 'gba-games',
    exts: ['.gba'],
    accent: '#a855f7',
    shellClass: 'cart-gba',
    icon: 'gba',
  },
  {
    id: 'snes',
    name: 'Super Nintendo',
    shortName: 'SNES',
    ejsCore: 'snes',
    repo: 'snes-games',
    exts: ['.sfc', '.smc'],
    accent: '#818cf8',
    shellClass: 'cart-snes',
    icon: 'snes',
  },
  {
    id: 'gbc',
    name: 'Game Boy / Color',
    shortName: 'GBC',
    ejsCore: 'gb',
    repo: 'gbc-games',
    exts: ['.gb', '.gbc'],
    accent: '#c084fc',
    shellClass: 'cart-gbc',
    icon: 'gbc',
  },
  {
    id: 'sms',
    name: 'Sega Master System',
    shortName: 'SMS',
    ejsCore: 'segaMS',
    repo: 'sms-games',
    exts: ['.sms'],
    accent: '#facc15',
    shellClass: 'cart-sms',
    icon: 'sms',
  },
];

export const ARCADE_CONSOLES_BY_ID: ReadonlyMap<string, ArcadeConsoleMeta> = new Map(
  ARCADE_CONSOLES.map((c) => [c.id, c]),
);

export function isArcadeConsoleId(value: string): value is ArcadeConsoleId {
  return ARCADE_CONSOLES_BY_ID.has(value);
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. VERIFIED LIVE FEATURED WASM CLASSICS (IFRAME-SAFE)
// ═══════════════════════════════════════════════════════════════════════════

export interface FeaturedArcadeClassic {
  readonly slug: string;
  readonly title: string;
  readonly url: string;
  readonly description: string;
  readonly badge: string;
  readonly genre: string;
  readonly year: string;
  readonly accent: string;
  readonly icon: string;
  readonly controls: string;
}

export const FEATURED_ARCADE_CLASSICS: readonly FeaturedArcadeClassic[] = [
  {
    slug: 'minecraft',
    title: 'Minecraft Classic',
    url: 'https://classic.minecraft.net/',
    description: 'Mojang Official · Мультиплеер до 10 друзей по ссылке!',
    badge: 'MOJANG · 10P',
    genre: '3D Песочница',
    year: '2009',
    accent: '#4ade80',
    icon: 'cube',
    controls: 'WASD — движение · ЛКМ/ПКМ — блоки · B — инвентарь',
  },
  {
    slug: 'diablo',
    title: 'Diablo I (WASM)',
    url: 'https://d07riv.github.io/diabloweb/',
    description: 'Культовая Action-RPG 1996 года в браузере — жми «Play Shareware» и сразу в Тристрам!',
    badge: 'ACTION RPG · WASM',
    genre: 'RPG / Dungeon',
    year: '1996',
    accent: '#ef4444',
    icon: 'flame',
    controls: 'Мышь — перемещение и атака · I — инвентарь · 1–8 — зелья',
  },
  {
    slug: 'freedoom',
    title: 'Freedoom (DOOM Engine)',
    url: 'https://raz0red.github.io/webprboom/',
    description: 'Полноценный шутер на движке DOOM — 64 уровня, 60 FPS, оружие и демоны в WASM!',
    badge: 'FPS · 64 УРОВНЯ',
    genre: '3D Шутер',
    year: '1993',
    accent: '#f97316',
    icon: 'crosshair',
    controls: 'Стрелки/WASD — ход · Ctrl/Space — огонь и двери · 1–7 — оружие',
  },
  {
    slug: 'doom-dos',
    title: 'DOOM Shareware (DOS)',
    url: 'https://js-dos.com/games/doom.exe.html',
    description: 'Оригинальный эпизод Knee-Deep in the Dead на DOSBox WASM прямо в браузере!',
    badge: 'DOSBOX · CLASSIC',
    genre: '3D Шутер',
    year: '1993',
    accent: '#dc2626',
    icon: 'skull',
    controls: 'Стрелки — ход · Ctrl — огонь · Space — открыть · Shift — бег',
  },
  {
    slug: 'wolf3d',
    title: 'Wolfenstein 3D (DOS)',
    url: 'https://js-dos.com/games/wolf3d.exe.html',
    description: 'Прародитель 3D-шутеров — побег из замка Вольфенштейн в DOSBox WASM!',
    badge: 'DOSBOX · RETRO',
    genre: '3D Шутер',
    year: '1992',
    accent: '#38bdf8',
    icon: 'castle',
    controls: 'Стрелки — ход · Ctrl — выстрел · Space — двери · 1–4 — оружие',
  },
  {
    slug: 'digger',
    title: 'Digger Classic (DOS)',
    url: 'https://js-dos.com/games/digger.com.html',
    description: 'Легендарная аркада 1983 года под классическую музыку в DOSBox WASM!',
    badge: 'АРКАДА · 1983',
    genre: 'Аркада',
    year: '1983',
    accent: '#f59e0b',
    icon: 'gem',
    controls: 'Стрелки — рыть тоннели · F1 / Space — огненный шар',
  },
];

export const FEATURED_ARCADE_BY_SLUG: ReadonlyMap<string, FeaturedArcadeClassic> = new Map(
  FEATURED_ARCADE_CLASSICS.map((g) => [g.slug, g]),
);

// ═══════════════════════════════════════════════════════════════════════════
// 3. AUTO-INDEXED RETROBREWS CATALOG + VERIFIED BUILT-IN FALLBACK
// ═══════════════════════════════════════════════════════════════════════════

export interface ArcadeRomEntry {
  readonly id: string;
  readonly consoleId: ArcadeConsoleId;
  readonly fileName: string;
  readonly title: string;
  readonly author: string;
  readonly sizeBytes: number;
  readonly sizeKb: number;
  readonly romUrl: string;
}

const USER_AGENT = 'DisBot-Arcade/1.0';
const CATALOG_REQUEST_TIMEOUT_MS = 5_000;
const CATALOG_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CATALOG_FALLBACK_RETRY_MS = 5 * 60 * 1000;
const ROM_REQUEST_TIMEOUT_MS = 12_000;
const MAX_ROM_BYTES = 16 * 1024 * 1024;
const MAX_ROM_CACHE_BYTES = 16 * 1024 * 1024;
const MAX_ROM_CACHE_ENTRIES = 40;
const SAFE_ROM_FILENAME_RE = /^[A-Za-z0-9._-]{1,120}$/;

/** Non-ROM repo files that happen to share an extension (e.g. `README.md` in `md-games`). */
const RESERVED_NON_ROM_NAMES = new Set([
  'readme.md',
  'license.md',
  'changelog.md',
  'contributing.md',
  'code_of_conduct.md',
  'security.md',
]);

const PRESERVED_UPPER_TOKENS = new Set([
  'ASCII',
  'RPG',
  'FPS',
  'NES',
  'SNES',
  'GBA',
  'GBC',
  'SMS',
  'MD',
  'CCCP',
  'UFO',
  'USA',
  'CPU',
  'CRT',
  'HD',
  'TV',
  'AI',
  'DX',
  'EX',
  'VS',
  'II',
  'III',
  'IV',
  'VI',
  'VII',
  'VIII',
  'IX',
  'XI',
  '2D',
  '3D',
  '2P',
  '4P',
  '8K',
  '16K',
  '1K',
]);

export function buildArcadeRomUrl(consoleId: ArcadeConsoleId, fileName: string): string {
  return `/api/arcade/rom/${consoleId}/${encodeURIComponent(fileName)}`;
}

function makeRomEntry(
  consoleId: ArcadeConsoleId,
  fileName: string,
  title: string,
  author: string,
  sizeBytes: number,
): ArcadeRomEntry {
  const safeBytes = Math.max(0, Math.floor(sizeBytes));
  return {
    id: `${consoleId}:${fileName}`,
    consoleId,
    fileName,
    title,
    author,
    sizeBytes: safeBytes,
    sizeKb: Math.max(1, Math.round(safeBytes / 1024)),
    romUrl: buildArcadeRomUrl(consoleId, fileName),
  };
}

/**
 * 24 проверенных реальных ROM-файла из `retrobrews/*-games` по всем 6 консолям:
 * гарантируют рабочий непустой каталог даже при rate-limit или оффлайне GitHub API.
 */
export const FALLBACK_ARCADE_ROMS: readonly ArcadeRomEntry[] = [
  // NES / Денди (5)
  makeRomEntry('nes', '31in1realgame-multicart.nes', '31 In 1 Real Game!', 'Mojon Twins', 393_232),
  makeRomEntry('nes', '3in12ppak.nes', '3-In-1 2P Pak', 'SlyDog Studios', 40_976),
  makeRomEntry('nes', 'indivisibleonnes.nes', 'Indivisible On NES', 'KasumiDirect', 262_160),
  makeRomEntry('nes', 'driar.nes', 'Driar', 'Adolfsson, Eriksson', 131_088),
  makeRomEntry('nes', 'falling.nes', 'Falling', 'Tragicmuffin (Jesse Williams)', 40_976),
  // Sega Mega Drive (4)
  makeRomEntry('md', '30yearsofnintendont.bin', '30 Years Of Nintendont', 'Dr. Ludos', 524_288),
  makeRomEntry('md', 'asciiwar.bin', 'ASCII WAR', 'ComradeOj', 2_387_437),
  makeRomEntry('md', 'cavestory.bin', 'Cave Story', 'Andy Grind', 3_997_696),
  makeRomEntry('md', 'fixitfelixjr.bin', 'Fix It Felix Jr.', 'Airwalk Studios (dra600n)', 601_870),
  // Game Boy Advance (4)
  makeRomEntry('gba', '3weeksinparadise.gba', '3 Weeks In Paradise', 'Bootlegger', 3_818_646),
  makeRomEntry('gba', 'anguna.gba', 'Anguna', 'Nathan Tolbert, Chris Hildenbrand', 1_710_888),
  makeRomEntry('gba', 'anotherworld.gba', 'Another World', 'Foxy', 2_010_358),
  makeRomEntry('gba', 'blastarenaadvance.gba', 'Blast Arena Advance', 'Mathew Carr', 1_242_192),
  // Super Nintendo (4)
  makeRomEntry('snes', 'astrohawk.smc', 'Astrohawk', 'Paul Lay', 786_944),
  makeRomEntry('snes', 'blt.sfc', 'Blt', 'Charles Doty (cdoty)', 262_144),
  makeRomEntry('snes', 'jetpilotrising.sfc', 'Jet Pilot Rising', 'Dieter Von Laser (D4S)', 524_288),
  makeRomEntry('snes', 'superbossgaiden.sfc', 'Super Boss Gaiden', 'Chrono Moogle and Dieter Von Laser (D4S)', 524_288),
  // Game Boy / Color (4)
  makeRomEntry('gbc', 'blastah.gb', 'Blastah', 'Black Box', 65_536),
  makeRomEntry('gbc', 'brickster.gbc', 'Brickster', 'Stephane Hockenhull', 32_768),
  makeRomEntry('gbc', 'initiald.gbc', 'InitialD', 'GGracia10', 131_072),
  makeRomEntry('gbc', 'ucity.gbc', 'uCity', 'AntonioND/SkyLyrac (Antonio Nino Diaz)', 131_072),
  // Sega Master System (3)
  makeRomEntry('sms', '2048grz.sms', '2048 [GRZ]', 'Julien Verneuil (Grz-)', 32_768),
  makeRomEntry('sms', '3dcity.sms', '3D City', 'Steven Boland (SteveProXNA)', 65_536),
  makeRomEntry('sms', 'astroforce.sms', 'Astro Force', 'Enrique Ruiz (Eruiz00)', 262_144),
];

const FALLBACK_BY_CONSOLE: ReadonlyMap<ArcadeConsoleId, readonly ArcadeRomEntry[]> = new Map(
  ARCADE_CONSOLES.map((c) => [c.id, FALLBACK_ARCADE_ROMS.filter((r) => r.consoleId === c.id)]),
);

interface ParsedReadmeEntry {
  readonly title: string;
  readonly author: string;
  readonly normFull: string;
  readonly normMain: string;
  readonly firstWord: string;
}

interface GitHubContentItem {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, n: string) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, h: string) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function normalizeMatchKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function formatTitleWord(word: string): string {
  if (!word) return word;
  const upper = word.toUpperCase();
  if (PRESERVED_UPPER_TOKENS.has(upper)) return upper;
  return word.replace(/[A-Za-z]+/g, (seg) => {
    const segUpper = seg.toUpperCase();
    if (PRESERVED_UPPER_TOKENS.has(segUpper)) return segUpper;
    return seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase();
  });
}

function polishReadmeTitle(rawTitle: string): string {
  const clean = decodeHtmlEntities(rawTitle.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return clean;
  const letters = clean.replace(/[^A-Za-z]/g, '');
  // GBA README lists every title in ALL CAPS; normalize long all-caps titles while keeping short acronyms.
  if (letters.length >= 6 && letters === letters.toUpperCase()) {
    return clean
      .split(' ')
      .map((token) => formatTitleWord(token))
      .join(' ');
  }
  return clean;
}

function parseReadmeEntries(markdown: string): readonly ParsedReadmeEntry[] {
  const result: ParsedReadmeEntry[] = [];
  const lineRe = /^\s*[-*]\s*<b>(.+?)<\/b>\s+by\s+(.+?)\s*$/i;
  for (const line of markdown.split(/\r?\n/)) {
    const match = lineRe.exec(line);
    if (!match) continue;
    const rawTitle = match[1] ?? '';
    const rawAuthor = match[2] ?? '';
    const title = polishReadmeTitle(rawTitle);
    const author = decodeHtmlEntities(rawAuthor.replace(/<[^>]+>/g, ''))
      .replace(/\s+/g, ' ')
      .trim();
    if (!title) continue;

    const normFull = normalizeMatchKey(title);
    const stripped = title.replace(/\s*[[(][^\]()]*[\])]\s*/g, ' ').trim();
    const normMain = normalizeMatchKey(stripped);
    const firstWordMatch = stripped
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .match(/[a-z0-9]+/);
    result.push({
      title,
      author: author || 'Retrobrews Homebrew',
      normFull,
      normMain: normMain || normFull,
      firstWord: firstWordMatch?.[0] ?? '',
    });
  }
  return result;
}

function diceBigramSimilarity(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0;
  if (a === b) return 1;
  const counts = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    counts.set(bg, (counts.get(bg) ?? 0) + 1);
  }
  let overlap = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const prev = counts.get(bg) ?? 0;
    if (prev > 0) {
      overlap += 1;
      counts.set(bg, prev - 1);
    }
  }
  return (2 * overlap) / (a.length - 1 + (b.length - 1));
}

function stripRomExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

function humanizeRomFileName(fileName: string): string {
  const stem = stripRomExtension(fileName);
  const spaced = stem
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  if (!spaced) return fileName;
  return spaced
    .split(' ')
    .map((word) => formatTitleWord(word))
    .join(' ');
}

function matchReadmeEntry(
  fileName: string,
  entries: readonly ParsedReadmeEntry[],
): ParsedReadmeEntry | undefined {
  if (entries.length === 0) return undefined;
  const stem = stripRomExtension(fileName);
  const stemNorm = normalizeMatchKey(stem);
  const stemBase = normalizeMatchKey(
    stem.replace(/[-_](?:multicart|demo|beta|proto|final|rev\d+|fix\d*|v\d+(?:\.\d+)*)$/i, ''),
  );
  if (!stemNorm) return undefined;

  // Tier 1: exact normalized match against full or bracket-stripped README title.
  for (const entry of entries) {
    if (
      entry.normFull === stemNorm ||
      entry.normFull === stemBase ||
      (entry.normMain.length >= 3 && (entry.normMain === stemNorm || entry.normMain === stemBase))
    ) {
      return entry;
    }
  }

  // Tier 2: strong prefix/suffix containment (e.g. `31in1realgame-multicart` -> `31in1realgame`, `burly` -> `burlybear...`).
  let bestContain: ParsedReadmeEntry | undefined;
  let bestContainScore = 0;
  for (const entry of entries) {
    const candidates = entry.normMain !== entry.normFull ? [entry.normFull, entry.normMain] : [entry.normFull];
    for (const target of candidates) {
      if (target.length < 4) continue;
      for (const probe of stemBase && stemBase !== stemNorm ? [stemNorm, stemBase] : [stemNorm]) {
        if (probe.length < 4) continue;
        const isContained =
          probe.startsWith(target) ||
          target.startsWith(probe) ||
          (probe.length >= 6 && target.endsWith(probe));
        if (!isContained) continue;
        const shorter = Math.min(probe.length, target.length);
        const longer = Math.max(probe.length, target.length);
        const ratio = shorter / longer;
        const firstWordMatch = probe.length >= 5 && entry.firstWord === probe;
        if (ratio >= 0.45 || firstWordMatch) {
          const score = firstWordMatch ? Math.max(ratio, 0.55) : ratio;
          if (score > bestContainScore) {
            bestContainScore = score;
            bestContain = entry;
          }
        }
      }
    }
  }
  if (bestContain) return bestContain;

  // Tier 3: Dice bigram similarity for minor filename typos/variants (e.g. `bareknuckleprincesss` -> `bareknuckledprincess`).
  if (stemBase.length >= 5) {
    let bestFuzzy: ParsedReadmeEntry | undefined;
    let bestFuzzyScore = 0.72;
    for (const entry of entries) {
      const scoreFull = entry.normFull.length >= 5 ? diceBigramSimilarity(stemBase, entry.normFull) : 0;
      const scoreMain = entry.normMain.length >= 5 ? diceBigramSimilarity(stemBase, entry.normMain) : 0;
      const score = Math.max(scoreFull, scoreMain);
      if (score >= bestFuzzyScore) {
        bestFuzzyScore = score;
        bestFuzzy = entry;
      }
    }
    if (bestFuzzy) return bestFuzzy;
  }

  return undefined;
}

function isGitHubContentItem(raw: unknown): raw is GitHubContentItem {
  if (typeof raw !== 'object' || raw === null) return false;
  const rec = raw as Record<string, unknown>;
  return typeof rec.name === 'string' && typeof rec.type === 'string' && typeof rec.size === 'number';
}

export function isValidArcadeRomFileName(consoleId: string, fileName: string): boolean {
  const consoleMeta = ARCADE_CONSOLES_BY_ID.get(consoleId);
  if (!consoleMeta) return false;
  if (!SAFE_ROM_FILENAME_RE.test(fileName)) return false;
  if (fileName.startsWith('.') || fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return false;
  }
  const lower = fileName.toLowerCase();
  if (RESERVED_NON_ROM_NAMES.has(lower)) return false;
  return consoleMeta.exts.some((ext) => lower.endsWith(ext));
}

interface JsDelivrFileItem {
  readonly name?: unknown;
  readonly size?: unknown;
}

async function fetchConsoleFileList(consoleMeta: ArcadeConsoleMeta): Promise<GitHubContentItem[] | null> {
  // Primary: jsDelivr package metadata (zero GitHub 60/hr IP rate limit!)
  try {
    const jsdUrl = `https://data.jsdelivr.com/v1/packages/gh/retrobrews/${consoleMeta.repo}@master?structure=flat`;
    const res = await fetch(jsdUrl, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(CATALOG_REQUEST_TIMEOUT_MS),
    });
    if (res.ok) {
      const json = (await res.json()) as { files?: unknown };
      if (Array.isArray(json.files)) {
        const items: GitHubContentItem[] = [];
        for (const f of json.files as JsDelivrFileItem[]) {
          if (typeof f?.name !== 'string' || typeof f?.size !== 'number') continue;
          const cleanName = f.name.replace(/^\/+/, '');
          if (cleanName.includes('/')) continue;
          items.push({ name: cleanName, type: 'file', size: f.size });
        }
        if (items.length > 0) return items;
      }
    }
  } catch {
    // fall through to GitHub Contents API
  }

  // Fallback: GitHub Contents API
  try {
    const contentsUrl = `https://api.github.com/repos/retrobrews/${consoleMeta.repo}/contents`;
    const res = await fetch(contentsUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/vnd.github+json',
      },
      signal: AbortSignal.timeout(CATALOG_REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const parsedJson: unknown = await res.json();
    if (!Array.isArray(parsedJson)) return null;
    return parsedJson.filter(isGitHubContentItem);
  } catch {
    return null;
  }
}

async function fetchConsoleCatalog(consoleMeta: ArcadeConsoleMeta): Promise<readonly ArcadeRomEntry[] | null> {
  const readmeUrl = `https://raw.githubusercontent.com/retrobrews/${consoleMeta.repo}/master/README.md`;

  const [filesRes, readmeRes] = await Promise.allSettled([
    fetchConsoleFileList(consoleMeta),
    fetch(readmeUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(CATALOG_REQUEST_TIMEOUT_MS),
    }),
  ]);

  const parsedJson = filesRes.status === 'fulfilled' ? filesRes.value : null;
  if (!parsedJson || parsedJson.length === 0) {
    return null;
  }

  let readmeEntries: readonly ParsedReadmeEntry[] = [];
  if (readmeRes.status === 'fulfilled' && readmeRes.value.ok) {
    try {
      const md = await readmeRes.value.text();
      readmeEntries = parseReadmeEntries(md);
    } catch {
      readmeEntries = [];
    }
  }

  const roms: ArcadeRomEntry[] = [];
  for (const item of parsedJson) {
    if (item.type !== 'file') continue;
    if (item.size <= 0 || item.size > MAX_ROM_BYTES) continue;
    if (!isValidArcadeRomFileName(consoleMeta.id, item.name)) continue;

    const matched = matchReadmeEntry(item.name, readmeEntries);
    const title = matched?.title ?? humanizeRomFileName(item.name);
    const author = matched?.author ?? 'Retrobrews Homebrew';
    roms.push(makeRomEntry(consoleMeta.id, item.name, title, author, item.size));
  }

  if (roms.length === 0) return null;
  roms.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }));
  return roms;
}

interface CatalogCacheState {
  entries: readonly ArcadeRomEntry[];
  expiresAt: number;
  hasLiveData: boolean;
}

let catalogCache: CatalogCacheState | null = null;
let inFlightCatalogPromise: Promise<readonly ArcadeRomEntry[]> | null = null;

async function refreshArcadeCatalog(): Promise<readonly ArcadeRomEntry[]> {
  const results = await Promise.all(
    ARCADE_CONSOLES.map(async (consoleMeta) => {
      try {
        const live = await fetchConsoleCatalog(consoleMeta);
        return { consoleId: consoleMeta.id, live };
      } catch {
        return { consoleId: consoleMeta.id, live: null };
      }
    }),
  );

  let liveConsoleCount = 0;
  const merged: ArcadeRomEntry[] = [];
  for (const { consoleId, live } of results) {
    if (live && live.length > 0) {
      liveConsoleCount += 1;
      merged.push(...live);
    } else {
      const fallback = FALLBACK_BY_CONSOLE.get(consoleId) ?? [];
      merged.push(...fallback);
    }
  }

  const finalList: readonly ArcadeRomEntry[] = merged.length > 0 ? merged : FALLBACK_ARCADE_ROMS;
  const ttl = liveConsoleCount > 0 ? CATALOG_CACHE_TTL_MS : CATALOG_FALLBACK_RETRY_MS;
  catalogCache = {
    entries: finalList,
    expiresAt: Date.now() + ttl,
    hasLiveData: liveConsoleCount > 0,
  };
  return finalList;
}

/**
 * Возвращает полный каталог ROM по всем 6 консолям (авто-индекс `retrobrews/*-games`, кэш 6 часов).
 * При сбое/rate-limit GitHub API бесшовно подставляет встроенный проверенный каталог из 24 ROM.
 */
export async function getArcadeCatalog(options?: { forceRefresh?: boolean }): Promise<readonly ArcadeRomEntry[]> {
  const now = Date.now();
  if (!options?.forceRefresh && catalogCache && catalogCache.expiresAt > now) {
    return catalogCache.entries;
  }
  if (!inFlightCatalogPromise) {
    inFlightCatalogPromise = refreshArcadeCatalog().finally(() => {
      inFlightCatalogPromise = null;
    });
  }
  return inFlightCatalogPromise;
}

/**
 * Немедленно возвращает кэшированный каталог или встроенный fallback (без ожидания сети).
 */
export function getCachedArcadeCatalogSync(): readonly ArcadeRomEntry[] {
  return catalogCache?.entries ?? FALLBACK_ARCADE_ROMS;
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. SAFE CORS-CLEAN ROM PROXY WITH LRU MEMORY CACHE
// ═══════════════════════════════════════════════════════════════════════════

export interface ArcadeRomPayload {
  readonly buf: Buffer;
  readonly fileName: string;
  readonly contentType: string;
}

export class ArcadeRomError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ArcadeRomError';
    this.status = status;
  }
}

const ROM_CONTENT_TYPE = 'application/octet-stream';
const romLruCache = new Map<string, Buffer>();
let romLruTotalBytes = 0;
const inFlightRomFetches = new Map<string, Promise<Buffer>>();

function getCachedRom(cacheKey: string): Buffer | undefined {
  const existing = romLruCache.get(cacheKey);
  if (!existing) return undefined;
  // Refresh recency for LRU eviction.
  romLruCache.delete(cacheKey);
  romLruCache.set(cacheKey, existing);
  return existing;
}

function putCachedRom(cacheKey: string, buf: Buffer): void {
  if (buf.byteLength <= 0 || buf.byteLength > MAX_ROM_CACHE_BYTES) return;
  const previous = romLruCache.get(cacheKey);
  if (previous) {
    romLruTotalBytes -= previous.byteLength;
    romLruCache.delete(cacheKey);
  }
  while (romLruCache.size >= MAX_ROM_CACHE_ENTRIES || romLruTotalBytes + buf.byteLength > MAX_ROM_CACHE_BYTES) {
    const oldestKey = romLruCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestBuf = romLruCache.get(oldestKey);
    romLruCache.delete(oldestKey);
    if (oldestBuf) {
      romLruTotalBytes -= oldestBuf.byteLength;
    }
  }
  romLruCache.set(cacheKey, buf);
  romLruTotalBytes += buf.byteLength;
}

async function readResponseWithByteLimit(res: Response, maxBytes: number): Promise<Buffer> {
  const contentLengthHeader = res.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await res.body?.cancel();
      throw new ArcadeRomError(413, 'ROM превышает максимально допустимый размер 16 МБ.');
    }
  }

  if (!res.body) {
    const arr = await res.arrayBuffer();
    if (arr.byteLength > maxBytes) {
      throw new ArcadeRomError(413, 'ROM превышает максимально допустимый размер 16 МБ.');
    }
    return Buffer.from(arr);
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ArcadeRomError(413, 'ROM превышает максимально допустимый размер 16 МБ.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total);
}

async function downloadRomFromRetrobrews(consoleMeta: ArcadeConsoleMeta, fileName: string): Promise<Buffer> {
  const encodedFile = encodeURIComponent(fileName);
  const candidateUrls = [
    `https://raw.githubusercontent.com/retrobrews/${consoleMeta.repo}/master/${encodedFile}`,
    `https://cdn.jsdelivr.net/gh/retrobrews/${consoleMeta.repo}@master/${encodedFile}`,
  ];

  let lastError: ArcadeRomError | null = null;
  let all404 = true;

  for (const url of candidateUrls) {
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(ROM_REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      all404 = false;
      const isAbort = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      lastError = new ArcadeRomError(
        isAbort ? 504 : 502,
        isAbort ? 'Таймаут загрузки ROM с сервера retrobrews.' : 'Ошибка сети при загрузке ROM.',
      );
      continue;
    }

    if (res.status === 404) {
      await res.body?.cancel().catch(() => {});
      lastError = new ArcadeRomError(404, 'ROM-файл не найден в репозитории.');
      continue;
    }

    all404 = false;
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      lastError = new ArcadeRomError(502, `Не удалось загрузить ROM (HTTP ${res.status}).`);
      continue;
    }

    try {
      const buf = await readResponseWithByteLimit(res, MAX_ROM_BYTES);
      if (buf.byteLength === 0) {
        lastError = new ArcadeRomError(502, 'Получен пустой ROM-файл.');
        continue;
      }
      return buf;
    } catch (err) {
      if (err instanceof ArcadeRomError && err.status === 413) {
        throw err;
      }
      lastError = err instanceof ArcadeRomError
        ? err
        : new ArcadeRomError(502, 'Ошибка чтения ROM-файла при загрузке.');
    }
  }

  if (all404) {
    throw new ArcadeRomError(404, 'ROM-файл не найден в репозитории.');
  }
  throw lastError ?? new ArcadeRomError(502, 'Не удалось загрузить ROM-файл.');
}

/**
 * Безопасно валидирует консоль и имя ROM, проверяет LRU-кэш (до 16 МБ / 40 ROM)
 * и при промахе скачивает файл из `raw.githubusercontent.com/retrobrews/<repo>/master/<fileName>`.
 */
export async function fetchArcadeRom(consoleId: string, fileName: string): Promise<ArcadeRomPayload> {
  const consoleMeta = ARCADE_CONSOLES_BY_ID.get(consoleId);
  if (!consoleMeta) {
    throw new ArcadeRomError(400, 'Неизвестная игровая консоль.');
  }
  if (!isValidArcadeRomFileName(consoleMeta.id, fileName)) {
    throw new ArcadeRomError(400, 'Недопустимое имя или расширение ROM-файла.');
  }

  const cacheKey = `${consoleMeta.id}:${fileName}`;
  const cached = getCachedRom(cacheKey);
  if (cached) {
    return { buf: cached, fileName, contentType: ROM_CONTENT_TYPE };
  }

  let pending = inFlightRomFetches.get(cacheKey);
  if (!pending) {
    pending = downloadRomFromRetrobrews(consoleMeta, fileName)
      .then((buf) => {
        putCachedRom(cacheKey, buf);
        return buf;
      })
      .finally(() => {
        inFlightRomFetches.delete(cacheKey);
      });
    inFlightRomFetches.set(cacheKey, pending);
  }

  const buf = await pending;
  return { buf, fileName, contentType: ROM_CONTENT_TYPE };
}

export function getArcadeCatalogCacheStats(): {
  readonly catalogCount: number;
  readonly catalogHasLiveData: boolean;
  readonly romCacheEntries: number;
  readonly romCacheBytes: number;
} {
  return {
    catalogCount: catalogCache?.entries.length ?? FALLBACK_ARCADE_ROMS.length,
    catalogHasLiveData: catalogCache?.hasLiveData ?? false,
    romCacheEntries: romLruCache.size,
    romCacheBytes: romLruTotalBytes,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. SAME-ORIGIN EMULATORJS ASSET PROXY (DEFEATS CLOUDFLARE/ISP BLOCKS)
// ═══════════════════════════════════════════════════════════════════════════

const SAFE_EJS_PATH_RE = /^[A-Za-z0-9._/-]{1,120}$/;
const MAX_EJS_ASSET_BYTES = 18 * 1024 * 1024;
const MAX_EJS_CACHE_BYTES = 32 * 1024 * 1024;
const MAX_EJS_CACHE_ENTRIES = 80;

export interface EmulatorJsAssetPayload {
  readonly buf: Buffer;
  readonly contentType: string;
}

const ejsLruCache = new Map<string, EmulatorJsAssetPayload>();
let ejsLruTotalBytes = 0;
const inFlightEjsFetches = new Map<string, Promise<EmulatorJsAssetPayload>>();

function guessEjsContentType(relPath: string): string {
  const lower = relPath.toLowerCase();
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'application/javascript; charset=utf-8';
  if (lower.endsWith('.css')) return 'text/css; charset=utf-8';
  if (lower.endsWith('.json')) return 'application/json; charset=utf-8';
  if (lower.endsWith('.wasm')) return 'application/wasm';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.woff2')) return 'font/woff2';
  return 'application/octet-stream';
}

function getCachedEjsAsset(key: string): EmulatorJsAssetPayload | undefined {
  const hit = ejsLruCache.get(key);
  if (!hit) return undefined;
  ejsLruCache.delete(key);
  ejsLruCache.set(key, hit);
  return hit;
}

function putCachedEjsAsset(key: string, payload: EmulatorJsAssetPayload): void {
  const prev = ejsLruCache.get(key);
  if (prev) {
    ejsLruCache.delete(key);
    ejsLruTotalBytes -= prev.buf.length;
  }
  if (payload.buf.length > MAX_EJS_CACHE_BYTES) return;
  while (
    ejsLruCache.size >= MAX_EJS_CACHE_ENTRIES ||
    ejsLruTotalBytes + payload.buf.length > MAX_EJS_CACHE_BYTES
  ) {
    const oldestKey = ejsLruCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldest = ejsLruCache.get(oldestKey);
    ejsLruCache.delete(oldestKey);
    if (oldest) ejsLruTotalBytes -= oldest.buf.length;
  }
  ejsLruCache.set(key, payload);
  ejsLruTotalBytes += payload.buf.length;
}

export async function fetchEmulatorJsAsset(rawRelPath: string): Promise<EmulatorJsAssetPayload> {
  const clean = rawRelPath.replace(/^\/+/, '').replace(/\/+/g, '/');
  if (!clean || !SAFE_EJS_PATH_RE.test(clean) || clean.includes('..') || clean.startsWith('.')) {
    throw new ArcadeRomError(400, 'Некорректный путь ресурса EmulatorJS.');
  }

  const cached = getCachedEjsAsset(clean);
  if (cached) return cached;

  let pending = inFlightEjsFetches.get(clean);
  if (!pending) {
    pending = (async () => {
      const encoded = clean
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      const urls = [
        `https://cdn.emulatorjs.org/stable/data/${encoded}`,
        `https://cdn.jsdelivr.net/gh/EmulatorJS/EmulatorJS@latest/data/${encoded}`,
      ];
      let all404 = true;
      for (const url of urls) {
        try {
          const res = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(15_000),
          });
          if (res.status === 404) continue;
          all404 = false;
          if (!res.ok) continue;
          const ab = await res.arrayBuffer();
          const buf = Buffer.from(ab);
          if (buf.length === 0 || buf.length > MAX_EJS_ASSET_BYTES) continue;
          const payload: EmulatorJsAssetPayload = {
            buf,
            contentType: guessEjsContentType(clean),
          };
          putCachedEjsAsset(clean, payload);
          return payload;
        } catch {
          all404 = false;
        }
      }
      if (all404) throw new ArcadeRomError(404, 'Ресурс EmulatorJS не найден.');
      throw new ArcadeRomError(502, 'Не удалось загрузить ресурс EmulatorJS.');
    })().finally(() => {
      inFlightEjsFetches.delete(clean);
    });
    inFlightEjsFetches.set(clean, pending);
  }

  return pending;
}
