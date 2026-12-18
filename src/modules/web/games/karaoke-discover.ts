/**
 * Живая витрина и «Моя Волна» для Караоке-Клуба (0 API-ключей, работает из РФ):
 * - Чарт РФ Топ-100 Яндекс Музыки (`landing3/chart/russia`)
 * - 7 плейлистовых подборок из публичного API Яндекс Музыки (с резервным поиском и Deezer)
 * - Мировые хиты через Deezer Global Chart (`api.deezer.com/chart/0/tracks`) с 30с MP3-превью
 * - Бесконечная «Моя Волна» с детерминированной перемешкой (`mulberry32`) по `seed`
 * - Дискография артиста (`/artists/:id/tracks` + резервный поиск по имени)
 * - Мгновенные 30с аудио-превью (параллельно Deezer + iTunes RU, обёрнутые в SSRF-прокси)
 * - In-memory кэш с TTL + дедупликация параллельных запросов + встроенный фолбэк-пул
 */

export type KaraokeDiscoverVibeId =
  | 'wave'
  | 'chart'
  | 'karaoke_ru'
  | 'rock'
  | 'rap'
  | 'nostalgia'
  | 'pop'
  | 'lyric'
  | 'anime'
  | 'world';

export interface KaraokeDiscoverVibe {
  readonly id: KaraokeDiscoverVibeId;
  readonly label: string;
  readonly subtitle: string;
  readonly accent: string;
}

export const KARAOKE_DISCOVER_VIBES: readonly KaraokeDiscoverVibe[] = [
  { id: 'wave', label: 'Моя Волна', subtitle: 'Бесконечный поток под караоке', accent: '#ff3b7f' },
  { id: 'chart', label: 'Чарт РФ', subtitle: 'Топ-100 Яндекс Музыки сейчас', accent: '#f59e0b' },
  { id: 'karaoke_ru', label: 'Караоке-хиты', subtitle: 'Главные песни для компании', accent: '#ec4899' },
  { id: 'rock', label: 'Русский рок', subtitle: 'КиШ, Кино, Звери, БИ-2, Сплин', accent: '#ef4444' },
  { id: 'rap', label: 'Рэп и хип-хоп', subtitle: 'Каста, Баста, Скриптонит, Miyagi', accent: '#8b5cf6' },
  { id: 'nostalgia', label: 'Хиты 2000-х', subtitle: 'МакSим, Руки Вверх, ностальгия', accent: '#06b6d4' },
  { id: 'pop', label: 'Поп-вечеринка', subtitle: 'Танцевальные и громкие припевы', accent: '#f43f5e' },
  { id: 'lyric', label: 'Лирика', subtitle: 'Красивые дуэты и медляки', accent: '#a855f7' },
  { id: 'anime', label: 'Аниме и Игры', subtitle: 'Опенинги, OST и гик-классика', accent: '#3b82f6' },
  { id: 'world', label: 'Мировые хиты', subtitle: 'Queen, Linkin Park, культовый запад', accent: '#10b981' },
];

export interface KaraokeDiscoverTrack {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  album: string;
  durationSec: number;
  artworkUrl: string;
  previewUrl: string;
  chartPos?: number;
  explicit?: boolean;
  vibeHint?: string;
}

export interface KaraokeDiscoverPageResult {
  vibe: KaraokeDiscoverVibeId;
  vibes: typeof KARAOKE_DISCOVER_VIBES;
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
  seed: number;
  items: KaraokeDiscoverTrack[];
}

export interface KaraokeArtistTracksResult {
  artistName: string;
  artistId: string;
  page: number;
  hasMore: boolean;
  items: KaraokeDiscoverTrack[];
}

export interface KaraokeQuickPreviewResult {
  previewUrl: string;
  artworkUrl: string;
  durationSec: number;
}

type PlaylistBackedVibeId = 'karaoke_ru' | 'rock' | 'rap' | 'nostalgia' | 'pop' | 'lyric' | 'anime';

interface PlaylistVibeConfig {
  readonly query: string;
  readonly fallbackQuery: string;
  readonly vibeHint: string;
}

const PLAYLIST_VIBE_CONFIGS: Readonly<Record<PlaylistBackedVibeId, PlaylistVibeConfig>> = {
  karaoke_ru: {
    query: 'Русские караоке-хиты',
    fallbackQuery: 'караоке хиты русские',
    vibeHint: 'Караоке-хиты',
  },
  rock: {
    query: 'Русский рок лучшие песни',
    fallbackQuery: 'Король и Шут Кино Звери',
    vibeHint: 'Русский рок',
  },
  rap: {
    query: 'Русский рэп хиты',
    fallbackQuery: 'Каста Баста Скриптонит Miyagi',
    vibeHint: 'Рэп и хип-хоп',
  },
  nostalgia: {
    query: 'Хиты 2000-х русские',
    fallbackQuery: 'МакSим Руки Вверх хиты 2000',
    vibeHint: 'Хиты 2000-х',
  },
  pop: {
    query: 'Русская поп музыка хиты',
    fallbackQuery: 'русская поп музыка хиты',
    vibeHint: 'Поп-вечеринка',
  },
  lyric: {
    query: 'Романтические русские песни',
    fallbackQuery: 'русские песни о любви лирика',
    vibeHint: 'Лирика',
  },
  anime: {
    query: 'Аниме опенинги лучшие',
    fallbackQuery: 'anime opening ost',
    vibeHint: 'Аниме и Игры',
  },
};

const VALID_VIBE_IDS = new Set<string>(KARAOKE_DISCOVER_VIBES.map((v) => v.id));
const WAVE_SOURCE_VIBES: readonly KaraokeDiscoverVibeId[] = [
  'chart',
  'karaoke_ru',
  'rock',
  'rap',
  'nostalgia',
  'world',
];

const YANDEX_API_BASE = 'https://api.music.yandex.net';
const YANDEX_HEADERS: Readonly<Record<string, string>> = {
  'user-agent': 'Yandex-Music-API',
  'accept-language': 'ru',
  accept: 'application/json',
};
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const UPSTREAM_TIMEOUT_MS = 5_500;
const QUICK_PREVIEW_TIMEOUT_MS = 3_800;

const VIBE_CACHE_TTL_MS = 20 * 60_000;
const VIBE_FALLBACK_TTL_MS = 60_000;
const VIBE_CACHE_MAX = 12;

const ARTIST_CACHE_TTL_MS = 15 * 60_000;
const ARTIST_CACHE_MAX = 80;

const QUICK_PREVIEW_CACHE_TTL_MS = 15 * 60_000;
const QUICK_PREVIEW_MISS_TTL_MS = 2 * 60_000;
const QUICK_PREVIEW_CACHE_MAX = 120;

const MAX_PLAYLIST_TRACKS = 100;
const ARTIST_PAGE_SIZE = 25;

const ALLOWED_MZSTATIC_RE = /^(?:[a-z0-9-]+\.)+mzstatic\.com$/;
const ALLOWED_DEEZER_RE = /^(?:[a-z0-9-]+\.)+dzcdn\.net$/;
const NUMERIC_ID_RE = /^\d{1,16}$/;

// ═══════════════════════════════════════════════════════════════════════════
// 1. BUILT-IN CURATED RUSSIAN KARAOKE FALLBACK POOL (NEVER EMPTY OFFLINE)
// ═══════════════════════════════════════════════════════════════════════════

interface FallbackTrackSeed {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly album: string;
  readonly durationSec: number;
  readonly vibes: readonly KaraokeDiscoverVibeId[];
  readonly vibeHint: string;
}

const FALLBACK_TRACK_SEEDS: readonly FallbackTrackSeed[] = [
  {
    id: 'fb-kish-kukla',
    title: 'Кукла колдуна',
    artist: 'Король и Шут',
    album: 'Акустический альбом',
    durationSec: 202,
    vibes: ['rock', 'karaoke_ru', 'wave'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-kish-lesnik',
    title: 'Лесник',
    artist: 'Король и Шут',
    album: 'Будь как дома, Путник',
    durationSec: 192,
    vibes: ['rock', 'karaoke_ru', 'wave'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-kino-gruppa',
    title: 'Группа крови',
    artist: 'Кино',
    album: 'Группа крови',
    durationSec: 285,
    vibes: ['rock', 'karaoke_ru', 'wave'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-kino-zvezda',
    title: 'Звезда по имени Солнце',
    artist: 'Кино',
    album: 'Звезда по имени Солнце',
    durationSec: 225,
    vibes: ['rock', 'lyric', 'karaoke_ru'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-maksim-znaesh',
    title: 'Знаешь ли ты',
    artist: 'МакSим',
    album: 'Трудный возраст',
    durationSec: 242,
    vibes: ['nostalgia', 'karaoke_ru', 'lyric', 'pop'],
    vibeHint: 'Хиты 2000-х',
  },
  {
    id: 'fb-zveri-rayony',
    title: 'Районы-кварталы',
    artist: 'Звери',
    album: 'Районы-кварталы',
    durationSec: 204,
    vibes: ['rock', 'nostalgia', 'karaoke_ru'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-basta-sansara',
    title: 'Сансара',
    artist: 'Баста',
    album: 'Сансара',
    durationSec: 363,
    vibes: ['rap', 'karaoke_ru', 'lyric'],
    vibeHint: 'Рэп и хип-хоп',
  },
  {
    id: 'fb-basta-medlyachok',
    title: 'Выпускной (Медлячок)',
    artist: 'Баста',
    album: 'Баста 5',
    durationSec: 334,
    vibes: ['rap', 'lyric', 'karaoke_ru'],
    vibeHint: 'Лирика',
  },
  {
    id: 'fb-kasta-mechty',
    title: 'Сочиняй мечты',
    artist: 'Каста',
    album: 'ХЗ',
    durationSec: 216,
    vibes: ['rap', 'karaoke_ru', 'nostalgia'],
    vibeHint: 'Рэп и хип-хоп',
  },
  {
    id: 'fb-ruki-kroshka',
    title: 'Крошка моя',
    artist: 'Руки Вверх!',
    album: 'Сделай погромче!',
    durationSec: 249,
    vibes: ['nostalgia', 'pop', 'karaoke_ru'],
    vibeHint: 'Хиты 2000-х',
  },
  {
    id: 'fb-ruki-18',
    title: '18 мне уже',
    artist: 'Руки Вверх!',
    album: 'Не бойся, я с тобой',
    durationSec: 247,
    vibes: ['nostalgia', 'pop', 'karaoke_ru'],
    vibeHint: 'Хиты 2000-х',
  },
  {
    id: 'fb-bi2-polkovniku',
    title: 'Полковнику никто не пишет',
    artist: 'БИ-2',
    album: 'БИ-2',
    durationSec: 294,
    vibes: ['rock', 'karaoke_ru', 'nostalgia'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-splean-vyhoda',
    title: 'Выхода нет',
    artist: 'Сплин',
    album: 'Гранатовый альбом',
    durationSec: 225,
    vibes: ['rock', 'lyric', 'karaoke_ru'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-zhuki-batareyka',
    title: 'Батарейка',
    artist: 'Жуки',
    album: 'Батарейка',
    durationSec: 210,
    vibes: ['karaoke_ru', 'rock', 'nostalgia'],
    vibeHint: 'Караоке-хиты',
  },
  {
    id: 'fb-skriptonit-lyubov',
    title: 'Это любовь',
    artist: 'Скриптонит',
    album: 'Дом с нормальными явлениями',
    durationSec: 279,
    vibes: ['rap', 'lyric', 'chart'],
    vibeHint: 'Рэп и хип-хоп',
  },
  {
    id: 'fb-miyagi-minor',
    title: 'Minor',
    artist: 'Miyagi & Andy Panda',
    album: 'YAMAKASI',
    durationSec: 175,
    vibes: ['rap', 'chart'],
    vibeHint: 'Рэп и хип-хоп',
  },
  {
    id: 'fb-anna-asti-tsaritsa',
    title: 'Царица',
    artist: 'ANNA ASTI',
    album: 'Царица',
    durationSec: 214,
    vibes: ['pop', 'chart', 'karaoke_ru'],
    vibeHint: 'Поп-вечеринка',
  },
  {
    id: 'fb-leps-ryumka',
    title: 'Рюмка водки на столе',
    artist: 'Григорий Лепс',
    album: 'На струнах дождя',
    durationSec: 277,
    vibes: ['karaoke_ru', 'pop', 'nostalgia'],
    vibeHint: 'Караоке-хиты',
  },
  {
    id: 'fb-meladze-salyut',
    title: 'Салют, Вера',
    artist: 'Валерий Меладзе',
    album: 'Вопреки',
    durationSec: 223,
    vibes: ['karaoke_ru', 'pop', 'lyric'],
    vibeHint: 'Поп-вечеринка',
  },
  {
    id: 'fb-zemfira-iskala',
    title: 'Искала',
    artist: 'Земфира',
    album: 'Прости меня моя любовь',
    durationSec: 214,
    vibes: ['rock', 'nostalgia', 'lyric'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-smyslovye-vechno',
    title: 'Вечно молодой',
    artist: 'Смысловые Галлюцинации',
    album: '3000',
    durationSec: 193,
    vibes: ['rock', 'karaoke_ru', 'nostalgia'],
    vibeHint: 'Русский рок',
  },
  {
    id: 'fb-queen-bohemian',
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    album: 'A Night at the Opera',
    durationSec: 354,
    vibes: ['world', 'karaoke_ru'],
    vibeHint: 'Мировые хиты',
  },
  {
    id: 'fb-lp-numb',
    title: 'Numb',
    artist: 'Linkin Park',
    album: 'Meteora',
    durationSec: 187,
    vibes: ['world', 'rock', 'nostalgia'],
    vibeHint: 'Мировые хиты',
  },
  {
    id: 'fb-bonjovi-life',
    title: "It's My Life",
    artist: 'Bon Jovi',
    album: 'Crush',
    durationSec: 224,
    vibes: ['world', 'nostalgia', 'pop'],
    vibeHint: 'Мировые хиты',
  },
  {
    id: 'fb-yoasobi-idol',
    title: 'Idol',
    artist: 'YOASOBI',
    album: 'THE BOOK 3',
    durationSec: 213,
    vibes: ['anime', 'world', 'pop'],
    vibeHint: 'Аниме и Игры',
  },
  {
    id: 'fb-yonezu-kickback',
    title: 'KICK BACK',
    artist: 'Kenshi Yonezu',
    album: 'LOST CORNER',
    durationSec: 193,
    vibes: ['anime', 'world'],
    vibeHint: 'Аниме и Игры',
  },
];

function buildFallbackPool(vibe: KaraokeDiscoverVibeId): KaraokeDiscoverTrack[] {
  const matched: KaraokeDiscoverTrack[] = [];
  const rest: KaraokeDiscoverTrack[] = [];
  for (const seed of FALLBACK_TRACK_SEEDS) {
    const track: KaraokeDiscoverTrack = {
      id: seed.id,
      title: seed.title,
      artist: seed.artist,
      album: seed.album,
      durationSec: seed.durationSec,
      artworkUrl: '',
      previewUrl: '',
      vibeHint: seed.vibeHint,
    };
    if (seed.vibes.includes(vibe)) {
      matched.push(track);
    } else {
      rest.push(track);
    }
  }
  const ordered = [...matched, ...rest];
  if (vibe === 'chart') {
    return ordered.map((t, idx) => ({ ...t, chartPos: idx + 1 }));
  }
  return ordered;
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. HELPERS: NORMALIZATION, PRNG, CACHE, ALLOWED PREVIEW URLS
// ═══════════════════════════════════════════════════════════════════════════

interface CacheEntry<T> {
  readonly expiresAt: number;
  readonly value: T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function lruGet<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() >= entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function lruSet<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number, maxEntries: number): void {
  if (cache.has(key)) {
    cache.delete(key);
  }
  while (cache.size >= maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
  cache.set(key, { expiresAt: Date.now() + ttlMs, value });
}

function normalizeCompareText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTrackKey(artist: string, title: string): string {
  return `${normalizeCompareText(artist)}::${normalizeCompareText(title)}`;
}

function deduplicateTracks(tracks: readonly KaraokeDiscoverTrack[]): KaraokeDiscoverTrack[] {
  const seen = new Set<string>();
  const out: KaraokeDiscoverTrack[] = [];
  for (const track of tracks) {
    const key = normalizeTrackKey(track.artist, track.title);
    if (!key || key === '::' || seen.has(key)) continue;
    seen.add(key);
    out.push(track);
  }
  return out;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function isAllowedPreviewUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    return host === 'audio-ssl.itunes.apple.com' || ALLOWED_MZSTATIC_RE.test(host) || ALLOWED_DEEZER_RE.test(host);
  } catch {
    return false;
  }
}

function wrapPreviewProxyUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed || !isAllowedPreviewUrl(trimmed)) return '';
  return `/api/games/karaoke/preview-proxy?url=${encodeURIComponent(trimmed)}`;
}

function formatYandexCoverUri(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const noProto = trimmed.replace(/^https?:\/\//i, '');
  if (!noProto) return '';
  return `https://${noProto.replace('%%', '400x400')}`;
}

function upgradeItunesArtworkUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';
  return trimmed.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/i, '/400x400bb.$1');
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. UPSTREAM HTTP CLIENT (YANDEX ANTI-429 PACING + DEEZER + ITUNES)
// ═══════════════════════════════════════════════════════════════════════════

let ymGateChain: Promise<void> = Promise.resolve();
let ymLastReqAt = 0;
const YM_MIN_GAP_MS = 85;

async function fetchYandexJson(url: string, timeoutMs = UPSTREAM_TIMEOUT_MS): Promise<unknown> {
  const runOnce = async (): Promise<{ ok: boolean; rateLimited: boolean; data: unknown }> => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: ac.signal,
        headers: YANDEX_HEADERS,
      });
      if (res.status === 429 || res.status === 503) {
        return { ok: false, rateLimited: true, data: null };
      }
      const text = await res.text();
      if (!res.ok) {
        const rl = /concurrency|limit|too many/i.test(text);
        return { ok: false, rateLimited: rl, data: null };
      }
      if (/concurrency limit/i.test(text)) {
        return { ok: false, rateLimited: true, data: null };
      }
      try {
        return { ok: true, rateLimited: false, data: JSON.parse(text) as unknown };
      } catch {
        return { ok: false, rateLimited: false, data: null };
      }
    } catch {
      return { ok: false, rateLimited: false, data: null };
    } finally {
      clearTimeout(timer);
    }
  };

  const serialized = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = ymGateChain.then(async () => {
      const wait = ymLastReqAt + YM_MIN_GAP_MS - Date.now();
      if (wait > 0) await sleepMs(wait);
      ymLastReqAt = Date.now();
      return fn();
    });
    ymGateChain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };

  const first = await serialized(runOnce);
  if (first.ok) return first.data;
  if (first.rateLimited) {
    await sleepMs(260);
    const second = await serialized(runOnce);
    if (second.ok) return second.data;
  }
  return null;
}

async function fetchPublicJson(url: string, timeoutMs = UPSTREAM_TIMEOUT_MS): Promise<unknown> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      headers: {
        'user-agent': BROWSER_UA,
        accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. TRACK PARSERS (YANDEX MUSIC, DEEZER, ITUNES)
// ═══════════════════════════════════════════════════════════════════════════

function parseYandexTrack(
  rawEntry: unknown,
  opts?: { chartPos?: number; vibeHint?: string },
): KaraokeDiscoverTrack | null {
  if (!isRecord(rawEntry)) return null;
  const wrapperChartPos =
    isRecord(rawEntry.chart) && typeof rawEntry.chart.position === 'number' && Number.isFinite(rawEntry.chart.position)
      ? Math.round(rawEntry.chart.position)
      : undefined;

  const trackObj = isRecord(rawEntry.track) ? rawEntry.track : rawEntry;
  const rawId = trackObj.id;
  const idStr = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId).trim() : '';
  const title = typeof trackObj.title === 'string' ? trackObj.title.trim() : '';
  if (!idStr || !title) return null;

  const artistNames: string[] = [];
  let firstArtistId = '';
  if (Array.isArray(trackObj.artists)) {
    for (const a of trackObj.artists) {
      if (!isRecord(a)) continue;
      if (typeof a.name === 'string' && a.name.trim()) {
        artistNames.push(a.name.trim());
      }
      if (!firstArtistId && (typeof a.id === 'string' || typeof a.id === 'number')) {
        const candidateId = String(a.id).trim();
        if (NUMERIC_ID_RE.test(candidateId)) {
          firstArtistId = candidateId;
        }
      }
    }
  }
  const artist = artistNames.join(', ');
  if (!artist) return null;

  const firstAlbum = Array.isArray(trackObj.albums) && isRecord(trackObj.albums[0]) ? trackObj.albums[0] : null;
  const album = firstAlbum && typeof firstAlbum.title === 'string' ? firstAlbum.title.trim() : '';

  const durationMs =
    typeof trackObj.durationMs === 'number' && Number.isFinite(trackObj.durationMs) ? trackObj.durationMs : 0;
  const durationSec = durationMs > 1000 ? Math.max(15, Math.min(900, Math.round(durationMs / 1000))) : 180;

  const artworkUrl =
    formatYandexCoverUri(trackObj.coverUri) ||
    formatYandexCoverUri(trackObj.ogImage) ||
    (firstAlbum ? formatYandexCoverUri(firstAlbum.coverUri) : '');

  const innerChartPos =
    isRecord(trackObj.chart) && typeof trackObj.chart.position === 'number' && Number.isFinite(trackObj.chart.position)
      ? Math.round(trackObj.chart.position)
      : undefined;
  const resolvedChartPos = opts?.chartPos ?? wrapperChartPos ?? innerChartPos;
  const explicit = trackObj.contentWarning === 'explicit';
  const vibeHint = opts?.vibeHint?.trim() ?? '';

  return {
    id: `ym-${idStr}`,
    title: title.slice(0, 96),
    artist: artist.slice(0, 80),
    ...(firstArtistId ? { artistId: firstArtistId } : {}),
    album: album.slice(0, 96),
    durationSec,
    artworkUrl,
    previewUrl: '',
    ...(resolvedChartPos !== undefined && resolvedChartPos > 0 ? { chartPos: resolvedChartPos } : {}),
    ...(explicit ? { explicit: true } : {}),
    ...(vibeHint ? { vibeHint } : {}),
  };
}

function parseDeezerTrack(
  rawEntry: unknown,
  opts?: { chartPos?: number; vibeHint?: string },
): KaraokeDiscoverTrack | null {
  if (!isRecord(rawEntry)) return null;
  const rawId = rawEntry.id;
  const idStr = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId).trim() : '';
  const title = typeof rawEntry.title === 'string' ? rawEntry.title.trim() : '';
  const artist = isRecord(rawEntry.artist) && typeof rawEntry.artist.name === 'string' ? rawEntry.artist.name.trim() : '';
  if (!idStr || !title || !artist) return null;

  const albumObj = isRecord(rawEntry.album) ? rawEntry.album : null;
  const album = albumObj && typeof albumObj.title === 'string' ? albumObj.title.trim() : '';
  const artworkUrl =
    (albumObj && typeof albumObj.cover_big === 'string' && albumObj.cover_big.trim()) ||
    (albumObj && typeof albumObj.cover_xl === 'string' && albumObj.cover_xl.trim()) ||
    (albumObj && typeof albumObj.cover_medium === 'string' && albumObj.cover_medium.trim()) ||
    '';

  const rawPreview = typeof rawEntry.preview === 'string' ? rawEntry.preview.trim() : '';
  const previewUrl = wrapPreviewProxyUrl(rawPreview);
  const dur =
    typeof rawEntry.duration === 'number' && Number.isFinite(rawEntry.duration) && rawEntry.duration > 10
      ? Math.max(15, Math.min(900, Math.round(rawEntry.duration)))
      : 180;
  const explicit = rawEntry.explicit_lyrics === true;
  const chartPos = opts?.chartPos;
  const vibeHint = opts?.vibeHint?.trim() ?? '';

  return {
    id: `dz-${idStr}`,
    title: title.slice(0, 96),
    artist: artist.slice(0, 80),
    album: album.slice(0, 96),
    durationSec: dur,
    artworkUrl,
    previewUrl,
    ...(chartPos !== undefined && chartPos > 0 ? { chartPos } : {}),
    ...(explicit ? { explicit: true } : {}),
    ...(vibeHint ? { vibeHint } : {}),
  };
}

function parseItunesTrack(
  rawEntry: unknown,
  opts?: { vibeHint?: string },
): KaraokeDiscoverTrack | null {
  if (!isRecord(rawEntry)) return null;
  const rawId = rawEntry.trackId;
  const idStr = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId).trim() : '';
  const title = typeof rawEntry.trackName === 'string' ? rawEntry.trackName.trim() : '';
  const artist = typeof rawEntry.artistName === 'string' ? rawEntry.artistName.trim() : '';
  if (!idStr || !title || !artist) return null;

  const album = typeof rawEntry.collectionName === 'string' ? rawEntry.collectionName.trim() : '';
  const rawPreview = typeof rawEntry.previewUrl === 'string' ? rawEntry.previewUrl.trim() : '';
  const previewUrl = wrapPreviewProxyUrl(rawPreview);
  const artworkUrl =
    upgradeItunesArtworkUrl(rawEntry.artworkUrl100) || upgradeItunesArtworkUrl(rawEntry.artworkUrl60);
  const ms =
    typeof rawEntry.trackTimeMillis === 'number' && Number.isFinite(rawEntry.trackTimeMillis)
      ? rawEntry.trackTimeMillis
      : 0;
  const durationSec = ms > 1000 ? Math.max(15, Math.min(900, Math.round(ms / 1000))) : 180;
  const explicit = rawEntry.trackExplicitness === 'explicit';
  const vibeHint = opts?.vibeHint?.trim() ?? '';

  return {
    id: `it-${idStr}`,
    title: title.slice(0, 96),
    artist: artist.slice(0, 80),
    album: album.slice(0, 96),
    durationSec,
    artworkUrl,
    previewUrl,
    ...(explicit ? { explicit: true } : {}),
    ...(vibeHint ? { vibeHint } : {}),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. LIVE VIBE LOADERS + 20-MINUTE IN-MEMORY CACHE + IN-FLIGHT DEDUP
// ═══════════════════════════════════════════════════════════════════════════

interface CachedVibePool {
  readonly items: KaraokeDiscoverTrack[];
  readonly isFallback: boolean;
}

const vibePoolCache = new Map<string, CacheEntry<CachedVibePool>>();
const vibeInFlight = new Map<KaraokeDiscoverVibeId, Promise<KaraokeDiscoverTrack[]>>();
const waveSeedCache = new Map<string, CacheEntry<KaraokeDiscoverTrack[]>>();

async function fetchYandexTrackSearch(
  query: string,
  page = 0,
  vibeHint?: string,
): Promise<{ tracks: KaraokeDiscoverTrack[]; total: number; perPage: number }> {
  const url = `${YANDEX_API_BASE}/search?text=${encodeURIComponent(query)}&type=track&page=${page}`;
  const raw = await fetchYandexJson(url);
  if (!isRecord(raw) || !isRecord(raw.result) || !isRecord(raw.result.tracks)) {
    return { tracks: [], total: 0, perPage: 20 };
  }
  const tracksObj = raw.result.tracks;
  const list = Array.isArray(tracksObj.results) ? tracksObj.results : [];
  const parsed: KaraokeDiscoverTrack[] = [];
  for (const item of list) {
    const tr = parseYandexTrack(item, vibeHint ? { vibeHint } : undefined);
    if (tr) parsed.push(tr);
  }
  const total = typeof tracksObj.total === 'number' && Number.isFinite(tracksObj.total) ? tracksObj.total : parsed.length;
  const perPage =
    typeof tracksObj.perPage === 'number' && Number.isFinite(tracksObj.perPage) && tracksObj.perPage > 0
      ? tracksObj.perPage
      : 20;
  return { tracks: deduplicateTracks(parsed), total, perPage };
}

async function fetchDeezerSearchList(query: string, limit = 30, vibeHint?: string): Promise<KaraokeDiscoverTrack[]> {
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=${limit}`;
  const raw = await fetchPublicJson(url);
  if (!isRecord(raw) || !Array.isArray(raw.data)) return [];
  const parsed: KaraokeDiscoverTrack[] = [];
  for (const item of raw.data) {
    const tr = parseDeezerTrack(item, vibeHint ? { vibeHint } : undefined);
    if (tr) parsed.push(tr);
  }
  return deduplicateTracks(parsed);
}

async function fetchChartLive(): Promise<KaraokeDiscoverTrack[]> {
  const raw = await fetchYandexJson(`${YANDEX_API_BASE}/landing3/chart/russia`);
  if (isRecord(raw) && isRecord(raw.result) && isRecord(raw.result.chart) && Array.isArray(raw.result.chart.tracks)) {
    const parsed: KaraokeDiscoverTrack[] = [];
    for (let i = 0; i < raw.result.chart.tracks.length && parsed.length < 100; i++) {
      const entry = raw.result.chart.tracks[i];
      const tr = parseYandexTrack(entry, { chartPos: i + 1, vibeHint: 'Чарт РФ' });
      if (tr) parsed.push(tr);
    }
    const deduped = deduplicateTracks(parsed);
    if (deduped.length >= 10) return deduped;
  }

  // Fallback to Yandex track search
  const fallbackSearch = await fetchYandexTrackSearch('хиты 2025 русские', 0, 'Чарт РФ');
  if (fallbackSearch.tracks.length >= 5) {
    return fallbackSearch.tracks.map((t, idx) => ({ ...t, chartPos: idx + 1 }));
  }
  return [];
}

async function fetchPlaylistVibeLive(vibeId: PlaylistBackedVibeId): Promise<KaraokeDiscoverTrack[]> {
  const cfg = PLAYLIST_VIBE_CONFIGS[vibeId];

  // 1) Search curated playlist on Yandex Music
  const searchUrl = `${YANDEX_API_BASE}/search?text=${encodeURIComponent(cfg.query)}&type=playlist&page=0`;
  const searchRaw = await fetchYandexJson(searchUrl);

  interface PlaylistCandidate {
    uid: string;
    kind: string;
    trackCount: number;
  }

  const candidates: PlaylistCandidate[] = [];
  if (
    isRecord(searchRaw) &&
    isRecord(searchRaw.result) &&
    isRecord(searchRaw.result.playlists) &&
    Array.isArray(searchRaw.result.playlists.results)
  ) {
    for (const pl of searchRaw.result.playlists.results) {
      if (!isRecord(pl)) continue;
      const uid = typeof pl.uid === 'string' || typeof pl.uid === 'number' ? String(pl.uid).trim() : '';
      const kind = typeof pl.kind === 'string' || typeof pl.kind === 'number' ? String(pl.kind).trim() : '';
      const trackCount = typeof pl.trackCount === 'number' && Number.isFinite(pl.trackCount) ? pl.trackCount : 0;
      if (!NUMERIC_ID_RE.test(uid) || !NUMERIC_ID_RE.test(kind) || trackCount < 20) continue;
      candidates.push({ uid, kind, trackCount });
    }
  }

  // Pick the highest trackCount playlist (preferring reasonably sized playlists <= 700 tracks first)
  const reasonable = candidates.filter((c) => c.trackCount <= 700);
  const poolToSort = reasonable.length > 0 ? reasonable : candidates;
  poolToSort.sort((a, b) => b.trackCount - a.trackCount);

  for (const picked of poolToSort.slice(0, 2)) {
    const plUrl = `${YANDEX_API_BASE}/users/${encodeURIComponent(picked.uid)}/playlists/${encodeURIComponent(picked.kind)}`;
    const plRaw = await fetchYandexJson(plUrl);
    if (isRecord(plRaw) && isRecord(plRaw.result) && Array.isArray(plRaw.result.tracks)) {
      const parsed: KaraokeDiscoverTrack[] = [];
      for (const entry of plRaw.result.tracks) {
        if (parsed.length >= MAX_PLAYLIST_TRACKS) break;
        const tr = parseYandexTrack(entry, { vibeHint: cfg.vibeHint });
        if (tr) parsed.push(tr);
      }
      const deduped = deduplicateTracks(parsed);
      if (deduped.length >= 10) {
        return deduped;
      }
    }
  }

  // 2) Fallback: Yandex track search
  const ymSearch = await fetchYandexTrackSearch(cfg.fallbackQuery, 0, cfg.vibeHint);
  if (ymSearch.tracks.length >= 6) {
    return ymSearch.tracks;
  }

  // 3) Fallback: Deezer track search
  const dzSearch = await fetchDeezerSearchList(cfg.fallbackQuery, 35, cfg.vibeHint);
  if (dzSearch.length >= 5) {
    return dzSearch;
  }

  return [];
}

async function fetchWorldLive(): Promise<KaraokeDiscoverTrack[]> {
  // 1) Deezer global chart (instant 30s MP3 preview + HD cover_big)
  const dzRaw = await fetchPublicJson('https://api.deezer.com/chart/0/tracks?limit=60');
  if (isRecord(dzRaw) && Array.isArray(dzRaw.data)) {
    const parsed: KaraokeDiscoverTrack[] = [];
    for (let i = 0; i < dzRaw.data.length; i++) {
      const tr = parseDeezerTrack(dzRaw.data[i], { chartPos: i + 1, vibeHint: 'Мировые хиты' });
      if (tr) parsed.push(tr);
    }
    const deduped = deduplicateTracks(parsed);
    if (deduped.length >= 10) return deduped;
  }

  // 2) Fallback: iTunes top rock/pop hits
  const itRaw = await fetchPublicJson(
    'https://itunes.apple.com/search?term=greatest+hits+rock+pop&media=music&entity=song&limit=45',
  );
  if (isRecord(itRaw) && Array.isArray(itRaw.results)) {
    const parsed: KaraokeDiscoverTrack[] = [];
    for (const item of itRaw.results) {
      const tr = parseItunesTrack(item, { vibeHint: 'Мировые хиты' });
      if (tr) parsed.push(tr);
    }
    const deduped = deduplicateTracks(parsed);
    if (deduped.length >= 6) return deduped;
  }

  // 3) Fallback: Yandex search
  const ymSearch = await fetchYandexTrackSearch('Queen Linkin Park Coldplay', 0, 'Мировые хиты');
  return ymSearch.tracks;
}

async function loadVibePool(vibeId: Exclude<KaraokeDiscoverVibeId, 'wave'>): Promise<KaraokeDiscoverTrack[]> {
  const cached = lruGet(vibePoolCache, vibeId);
  if (cached) return cached.items;

  const existing = vibeInFlight.get(vibeId);
  if (existing) return existing;

  const task = (async (): Promise<KaraokeDiscoverTrack[]> => {
    let live: KaraokeDiscoverTrack[] = [];
    if (vibeId === 'chart') {
      live = await fetchChartLive();
    } else if (vibeId === 'world') {
      live = await fetchWorldLive();
    } else {
      live = await fetchPlaylistVibeLive(vibeId);
    }

    if (live.length > 0) {
      lruSet(vibePoolCache, vibeId, { items: live, isFallback: false }, VIBE_CACHE_TTL_MS, VIBE_CACHE_MAX);
      return live;
    }

    const fallback = buildFallbackPool(vibeId);
    lruSet(vibePoolCache, vibeId, { items: fallback, isFallback: true }, VIBE_FALLBACK_TTL_MS, VIBE_CACHE_MAX);
    return fallback;
  })();

  vibeInFlight.set(vibeId, task);
  try {
    return await task;
  } finally {
    vibeInFlight.delete(vibeId);
  }
}

async function loadWavePool(seed: number): Promise<KaraokeDiscoverTrack[]> {
  const seedKey = `wave::${seed}`;
  const cachedWave = lruGet(waveSeedCache, seedKey);
  if (cachedWave) return cachedWave;

  const warmPools: KaraokeDiscoverTrack[][] = [];
  const coldVibes: Exclude<KaraokeDiscoverVibeId, 'wave'>[] = [];

  for (const src of WAVE_SOURCE_VIBES) {
    if (src === 'wave') continue;
    const hit = lruGet(vibePoolCache, src);
    if (hit && !hit.isFallback && hit.items.length > 0) {
      warmPools.push(hit.items);
    } else {
      coldVibes.push(src);
    }
  }

  // Fetch up to 3 cold pools in parallel when wave cache is cold
  if (warmPools.length < 3 && coldVibes.length > 0) {
    const needCount = Math.min(3, coldVibes.length);
    const toFetch = coldVibes.slice(0, needCount);
    const fetched = await Promise.allSettled(toFetch.map((v) => loadVibePool(v)));
    for (const res of fetched) {
      if (res.status === 'fulfilled' && res.value.length > 0) {
        warmPools.push(res.value);
      }
    }
  }

  const combined: KaraokeDiscoverTrack[] = [];
  for (const pool of warmPools) {
    for (const tr of pool) {
      // Strip chartPos in wave view so cards display vibeHint cleanly instead of stale chart ranks
      const { chartPos: _ignored, ...rest } = tr;
      void _ignored;
      combined.push(rest);
    }
  }

  const deduped = deduplicateTracks(combined);
  const basePool = deduped.length > 0 ? deduped : buildFallbackPool('wave');
  const shuffled = deterministicShuffle(basePool, seed);

  lruSet(waveSeedCache, seedKey, shuffled, VIBE_CACHE_TTL_MS, VIBE_CACHE_MAX);
  return shuffled;
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. PUBLIC API: DISCOVER FEED, ARTIST DISCOGRAPHY, QUICK 30S PREVIEW
// ═══════════════════════════════════════════════════════════════════════════

export async function fetchKaraokeDiscoverPage(params: {
  vibe?: string;
  page?: number;
  pageSize?: number;
  seed?: number;
}): Promise<KaraokeDiscoverPageResult> {
  const rawVibe = typeof params.vibe === 'string' ? params.vibe.trim().toLowerCase() : '';
  const vibe: KaraokeDiscoverVibeId = VALID_VIBE_IDS.has(rawVibe)
    ? (rawVibe as KaraokeDiscoverVibeId)
    : 'wave';

  const page =
    typeof params.page === 'number' && Number.isFinite(params.page) && params.page >= 0
      ? Math.min(50, Math.floor(params.page))
      : 0;

  const pageSize =
    typeof params.pageSize === 'number' && Number.isFinite(params.pageSize)
      ? Math.max(6, Math.min(60, Math.floor(params.pageSize)))
      : 24;

  const seed =
    typeof params.seed === 'number' && Number.isFinite(params.seed) && params.seed > 0
      ? Math.floor(params.seed) >>> 0
      : Math.max(1, Math.floor(Date.now() / VIBE_CACHE_TTL_MS) >>> 0);

  const fullPool = vibe === 'wave' ? await loadWavePool(seed) : await loadVibePool(vibe);
  const total = fullPool.length;
  const start = page * pageSize;
  const items = start < total ? fullPool.slice(start, start + pageSize) : [];
  const hasMore = start + items.length < total;

  return {
    vibe,
    vibes: KARAOKE_DISCOVER_VIBES,
    page,
    pageSize,
    total,
    hasMore,
    seed,
    items,
  };
}

const artistTracksCache = new Map<string, CacheEntry<KaraokeArtistTracksResult>>();
const artistInFlight = new Map<string, Promise<KaraokeArtistTracksResult>>();

export async function fetchKaraokeArtistTracks(params: {
  artistId?: string;
  artistName?: string;
  page?: number;
}): Promise<KaraokeArtistTracksResult> {
  const rawId = typeof params.artistId === 'string' ? params.artistId.trim() : '';
  const cleanArtistId = NUMERIC_ID_RE.test(rawId) ? rawId : '';
  const cleanArtistName = typeof params.artistName === 'string' ? params.artistName.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  const page =
    typeof params.page === 'number' && Number.isFinite(params.page) && params.page >= 0
      ? Math.min(20, Math.floor(params.page))
      : 0;

  if (!cleanArtistId && !cleanArtistName) {
    return { artistName: '', artistId: '', page, hasMore: false, items: [] };
  }

  const cacheKey = `${cleanArtistId || 'name'}::${normalizeCompareText(cleanArtistName)}::${page}`;
  const cached = lruGet(artistTracksCache, cacheKey);
  if (cached) return cached;

  const existing = artistInFlight.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<KaraokeArtistTracksResult> => {
    // 1) Direct Yandex artist tracks endpoint when numeric artistId is provided
    if (cleanArtistId) {
      const tracksUrl = `${YANDEX_API_BASE}/artists/${encodeURIComponent(cleanArtistId)}/tracks?page=${page}&page-size=${ARTIST_PAGE_SIZE}`;
      const briefUrl =
        !cleanArtistName && page === 0
          ? `${YANDEX_API_BASE}/artists/${encodeURIComponent(cleanArtistId)}/brief-info`
          : '';

      const [tracksRaw, briefRaw] = await Promise.all([
        fetchYandexJson(tracksUrl),
        briefUrl ? fetchYandexJson(briefUrl) : Promise.resolve(null),
      ]);

      let resolvedName = cleanArtistName;
      if (
        !resolvedName &&
        isRecord(briefRaw) &&
        isRecord(briefRaw.result) &&
        isRecord(briefRaw.result.artist) &&
        typeof briefRaw.result.artist.name === 'string' &&
        briefRaw.result.artist.name.trim()
      ) {
        resolvedName = briefRaw.result.artist.name.trim();
      }

      if (isRecord(tracksRaw) && isRecord(tracksRaw.result) && Array.isArray(tracksRaw.result.tracks)) {
        const parsed: KaraokeDiscoverTrack[] = [];
        for (const item of tracksRaw.result.tracks) {
          const tr = parseYandexTrack(item);
          if (tr) parsed.push(tr);
        }
        const items = deduplicateTracks(parsed);
        if (!resolvedName && items[0]) {
          resolvedName = items[0].artist.split(',')[0]?.trim() ?? items[0].artist;
        }

        const pager = isRecord(tracksRaw.result.pager) ? tracksRaw.result.pager : null;
        const total = pager && typeof pager.total === 'number' && Number.isFinite(pager.total) ? pager.total : 0;
        const perPage =
          pager && typeof pager.perPage === 'number' && Number.isFinite(pager.perPage) && pager.perPage > 0
            ? pager.perPage
            : ARTIST_PAGE_SIZE;
        const hasMore = total > 0 ? (page + 1) * perPage < total : tracksRaw.result.tracks.length >= ARTIST_PAGE_SIZE;

        if (items.length > 0) {
          const result: KaraokeArtistTracksResult = {
            artistName: resolvedName,
            artistId: cleanArtistId,
            page,
            hasMore,
            items,
          };
          lruSet(artistTracksCache, cacheKey, result, ARTIST_CACHE_TTL_MS, ARTIST_CACHE_MAX);
          return result;
        }
      }
    }

    // 2) Fallback or primary path by artistName: Yandex track search prioritizing matching artist
    if (cleanArtistName) {
      const searchRes = await fetchYandexTrackSearch(cleanArtistName, page);
      const normTarget = normalizeCompareText(cleanArtistName);

      if (searchRes.tracks.length > 0) {
        const exactMatches: KaraokeDiscoverTrack[] = [];
        const secondary: KaraokeDiscoverTrack[] = [];
        let foundArtistId = cleanArtistId;

        for (const tr of searchRes.tracks) {
          const normArtist = normalizeCompareText(tr.artist);
          const isMatch =
            normTarget.length > 0 &&
            (normArtist === normTarget ||
              normArtist.includes(normTarget) ||
              (normArtist.length >= 3 && normTarget.includes(normArtist)));
          if (isMatch) {
            exactMatches.push(tr);
            if (!foundArtistId && tr.artistId) {
              foundArtistId = tr.artistId;
            }
          } else {
            secondary.push(tr);
          }
        }

        const ordered = exactMatches.length >= 5 ? exactMatches : [...exactMatches, ...secondary];
        const hasMore =
          searchRes.total > 0
            ? (page + 1) * searchRes.perPage < searchRes.total
            : searchRes.tracks.length >= 15;

        const result: KaraokeArtistTracksResult = {
          artistName: cleanArtistName,
          artistId: foundArtistId,
          page,
          hasMore,
          items: ordered,
        };
        lruSet(artistTracksCache, cacheKey, result, ARTIST_CACHE_TTL_MS, ARTIST_CACHE_MAX);
        return result;
      }

      // 3) Secondary fallback: Deezer artist/track search on page 0
      if (page === 0) {
        const dzTracks = await fetchDeezerSearchList(cleanArtistName, 25);
        if (dzTracks.length > 0) {
          const matching = dzTracks.filter((tr) => {
            const na = normalizeCompareText(tr.artist);
            return na === normTarget || na.includes(normTarget) || (na.length >= 3 && normTarget.includes(na));
          });
          const items = matching.length > 0 ? matching : dzTracks;
          const result: KaraokeArtistTracksResult = {
            artistName: cleanArtistName,
            artistId: cleanArtistId,
            page,
            hasMore: false,
            items,
          };
          lruSet(artistTracksCache, cacheKey, result, ARTIST_CACHE_TTL_MS, ARTIST_CACHE_MAX);
          return result;
        }

        // 4) Offline fallback filter
        const fallbackMatches = buildFallbackPool('wave').filter((tr) =>
          normalizeCompareText(tr.artist).includes(normTarget),
        );
        if (fallbackMatches.length > 0) {
          return {
            artistName: cleanArtistName,
            artistId: cleanArtistId,
            page,
            hasMore: false,
            items: fallbackMatches,
          };
        }
      }
    }

    return {
      artistName: cleanArtistName,
      artistId: cleanArtistId,
      page,
      hasMore: false,
      items: [],
    };
  })();

  artistInFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    artistInFlight.delete(cacheKey);
  }
}

interface QuickPreviewCandidate {
  readonly artist: string;
  readonly title: string;
  readonly rawPreviewUrl: string;
  readonly artworkUrl: string;
  readonly durationSec: number;
  readonly source: 'deezer' | 'itunes';
}

const quickPreviewCache = new Map<string, CacheEntry<KaraokeQuickPreviewResult | null>>();
const quickPreviewInFlight = new Map<string, Promise<KaraokeQuickPreviewResult | null>>();

function scoreQuickPreviewCandidate(queryTokens: readonly string[], cand: QuickPreviewCandidate): number {
  const hay = normalizeCompareText(`${cand.artist} ${cand.title}`);
  if (!hay) return 0;
  let score = cand.source === 'deezer' ? 2 : 1;
  for (const tok of queryTokens) {
    if (tok.length < 2) continue;
    if (hay.includes(tok)) {
      score += 10;
    }
  }
  return score;
}

export async function fetchKaraokeQuickPreview(query: string): Promise<KaraokeQuickPreviewResult | null> {
  const clean = query.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!clean) return null;

  const cacheKey = normalizeCompareText(clean) || clean.toLowerCase();
  const cached = lruGet(quickPreviewCache, cacheKey);
  if (cached !== undefined) return cached;

  const existing = quickPreviewInFlight.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<KaraokeQuickPreviewResult | null> => {
    const dzUrl = `https://api.deezer.com/search?q=${encodeURIComponent(clean)}&limit=3`;
    const itUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&media=music&entity=song&country=RU&limit=3`;

    const [dzSettled, itSettled] = await Promise.allSettled([
      fetchPublicJson(dzUrl, QUICK_PREVIEW_TIMEOUT_MS),
      fetchPublicJson(itUrl, QUICK_PREVIEW_TIMEOUT_MS),
    ]);

    const candidates: QuickPreviewCandidate[] = [];

    if (dzSettled.status === 'fulfilled' && isRecord(dzSettled.value) && Array.isArray(dzSettled.value.data)) {
      for (const item of dzSettled.value.data) {
        if (!isRecord(item)) continue;
        const rawPreview = typeof item.preview === 'string' ? item.preview.trim() : '';
        if (!rawPreview || !isAllowedPreviewUrl(rawPreview)) continue;
        const artist = isRecord(item.artist) && typeof item.artist.name === 'string' ? item.artist.name.trim() : '';
        const title = typeof item.title === 'string' ? item.title.trim() : '';
        const albumObj = isRecord(item.album) ? item.album : null;
        const artworkUrl =
          (albumObj && typeof albumObj.cover_big === 'string' && albumObj.cover_big.trim()) ||
          (albumObj && typeof albumObj.cover_medium === 'string' && albumObj.cover_medium.trim()) ||
          '';
        const durationSec =
          typeof item.duration === 'number' && Number.isFinite(item.duration) && item.duration > 10
            ? Math.max(15, Math.min(900, Math.round(item.duration)))
            : 180;
        candidates.push({ artist, title, rawPreviewUrl: rawPreview, artworkUrl, durationSec, source: 'deezer' });
      }
    }

    if (itSettled.status === 'fulfilled' && isRecord(itSettled.value) && Array.isArray(itSettled.value.results)) {
      for (const item of itSettled.value.results) {
        if (!isRecord(item)) continue;
        const rawPreview = typeof item.previewUrl === 'string' ? item.previewUrl.trim() : '';
        if (!rawPreview || !isAllowedPreviewUrl(rawPreview)) continue;
        const artist = typeof item.artistName === 'string' ? item.artistName.trim() : '';
        const title = typeof item.trackName === 'string' ? item.trackName.trim() : '';
        const artworkUrl =
          upgradeItunesArtworkUrl(item.artworkUrl100) || upgradeItunesArtworkUrl(item.artworkUrl60);
        const ms =
          typeof item.trackTimeMillis === 'number' && Number.isFinite(item.trackTimeMillis)
            ? item.trackTimeMillis
            : 0;
        const durationSec = ms > 1000 ? Math.max(15, Math.min(900, Math.round(ms / 1000))) : 180;
        candidates.push({ artist, title, rawPreviewUrl: rawPreview, artworkUrl, durationSec, source: 'itunes' });
      }
    }

    if (candidates.length === 0) {
      lruSet(quickPreviewCache, cacheKey, null, QUICK_PREVIEW_MISS_TTL_MS, QUICK_PREVIEW_CACHE_MAX);
      return null;
    }

    const queryTokens = normalizeCompareText(clean).split(' ').filter(Boolean);
    let best = candidates[0]!;
    let bestScore = scoreQuickPreviewCandidate(queryTokens, best);
    for (let i = 1; i < candidates.length; i++) {
      const cand = candidates[i]!;
      const score = scoreQuickPreviewCandidate(queryTokens, cand);
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    const previewUrl = wrapPreviewProxyUrl(best.rawPreviewUrl);
    if (!previewUrl) {
      lruSet(quickPreviewCache, cacheKey, null, QUICK_PREVIEW_MISS_TTL_MS, QUICK_PREVIEW_CACHE_MAX);
      return null;
    }

    const result: KaraokeQuickPreviewResult = {
      previewUrl,
      artworkUrl: best.artworkUrl,
      durationSec: best.durationSec,
    };
    lruSet(quickPreviewCache, cacheKey, result, QUICK_PREVIEW_CACHE_TTL_MS, QUICK_PREVIEW_CACHE_MAX);
    return result;
  })();

  quickPreviewInFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    quickPreviewInFlight.delete(cacheKey);
  }
}
