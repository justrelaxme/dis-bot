import { randomBytes } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { editDistance, shuffleArray } from './hub-core.js';

/**
 * Живой медиа-движок и античит-прокси кадров для игры «Кино / Аниме-Баттл (Framed)».
 *
 * Источники (без API-ключей, работают напрямую в РФ без VPN, БЕЗ постеров/обложек с текстом):
 * 1. Аниме: AniList GraphQL (pages 1–3, только чистые кадры серий `streamingEpisodes`, без `bannerImage`)
 *    + AniLibria v1 RU (`anilibria.top/api/v1/anime/...`, превью серий с фильтром обложек)
 *    + встроенный словарь 80+ культовых аниме с русскими названиями и сокращениями.
 * 2. Фильмы: встроенный каталог 110+ фильмов + чистые 16:9 кинокадры без текста с Film-Grab
 *    (`film-grab.com`, обрезка первых/последних кадров с титрами, кэш + negative-cache 30 мин).
 * 3. Сериалы: встроенный каталог 60+ зарубежных и российских сериалов + чистые кадры эпизодов
 *    через MyShows JSON-RPC v2 (`api.myshows.me/v2/rpc/`, только `/episodes/`, кэш 30 мин).
 * 4. Античит-прокси: непрозрачные токены `/api/games/framed/img/<12-hex>`, строгий
 *    HTTPS + non-private IP SSRF-guard (`redirect: 'manual'`, до 2 хопов), лимит 6 МБ,
 *    проверка `image/*` (без SVG), singleflight-дедупликация и 24 МБ LRU-кэш буферов.
 */

export type FramedCategory = 'anime' | 'movies' | 'series';
export type FramedCategoryFilter = 'all' | FramedCategory;

export interface FramedTitleSuggestion {
  id: string;
  titleRu: string;
  titleEn: string;
  year: number;
  category: FramedCategory;
  label: string;
}

export interface FramedPreparedRound {
  id: string;
  category: FramedCategory;
  titleRu: string;
  titleEn: string;
  aliases: readonly string[];
  year: number;
  genres: readonly string[];
  extraHint: string;
  frames: readonly string[];
}

interface CuratedTitleEntry {
  readonly id: string;
  readonly category: FramedCategory;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly aliases: readonly string[];
  readonly year: number;
  readonly genres: readonly string[];
  readonly extraHint: string;
}

interface AnimeRuDictEntry {
  readonly id: string;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly romaji?: string;
  readonly aliases: readonly string[];
  readonly year: number;
  readonly genres: readonly string[];
  readonly extraHint: string;
}

interface LiveAnimeRecord {
  readonly id: string;
  readonly franchiseKey: string;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly aliases: readonly string[];
  readonly year: number;
  readonly genres: readonly string[];
  readonly extraHint: string;
  readonly frameUrls: readonly string[];
}

interface AniLibriaCatalogRelease {
  readonly id: number;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly year: number;
  readonly genres: readonly string[];
  readonly episodesTotal: number;
}

interface CachedImageBuffer {
  readonly buf: Buffer;
  readonly contentType: string;
  readonly cachedAtMs: number;
}

interface CachedFrameList {
  readonly urls: readonly string[];
  readonly cachedAtMs: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. CONSTANTS & NORMALIZATION / FUZZY MATCHING
// ═══════════════════════════════════════════════════════════════════════════

const FRAMES_PER_ROUND = 6;
const MAX_TOKEN_ENTRIES = 1_200;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_CACHE_BYTES = 24 * 1024 * 1024;
const MAX_IMAGE_REDIRECTS = 2;
const IMAGE_FETCH_TIMEOUT_MS = 10_000;
const API_FETCH_TIMEOUT_MS = 8_500;
const ANIME_CACHE_TTL_MS = 30 * 60_000;
const STILLS_CACHE_TTL_MS = 30 * 60_000;
const MAX_STILLS_CACHE_ENTRIES = 400;
const MAX_ANILIBRIA_DETAIL_CACHE = 120;
const TOKEN_RE = /^[0-9a-f]{12}$/;

const FETCH_HEADERS: Record<string, string> = {
  'user-agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  accept: 'application/json, text/plain, */*',
  'accept-language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
};

const IMAGE_FETCH_HEADERS: Record<string, string> = {
  'user-agent': FETCH_HEADERS['user-agent']!,
  accept: 'image/avif,image/webp,image/apng,image/jpeg,image/png,image/*,*/*;q=0.8',
  'accept-language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
};

const ANILIST_GENRE_RU: Readonly<Record<string, string>> = {
  Action: 'Экшен',
  Adventure: 'Приключения',
  Comedy: 'Комедия',
  Drama: 'Драма',
  Ecchi: 'Этти',
  Fantasy: 'Фэнтези',
  Horror: 'Хоррор',
  'Mahou Shoujo': 'Махо-сёдзё',
  Mecha: 'Меха',
  Music: 'Музыка',
  Mystery: 'Детектив',
  Psychological: 'Психология',
  Romance: 'Романтика',
  'Sci-Fi': 'Фантастика',
  'Slice of Life': 'Повседневность',
  Sports: 'Спорт',
  Supernatural: 'Сверхъестественное',
  Thriller: 'Триллер',
};

const LEADING_ARTICLE_RE = /^(?:the|a|an)\s+/i;

const BANNED_COVER_URL_RE = /(?:\/poster|\/banner|\/cover|\/logo|\/key_art|titlecard)/i;

const FILMGRAB_GALLERY_RE =
  /https:\/\/film-grab\.com\/wp-content\/uploads\/photo-gallery\/[^"'<>\\,\r\n]+?\.(?:jpg|jpeg|png|webp)/gi;

const FILMGRAB_EXCLUDED_URL_RE = /(?:\/thumb\/|\/images\/|-(?:150|300)x)/i;

const SEASON_SUFFIX_RE =
  /(?:\s*[:\-–—]?\s*(?:season\s*\d+|part\s*\d+|cour\s*\d+|\d+(?:st|nd|rd|th)\s+season|final\s+season.*|the\s+final\s+chapters.*|movie\s*\d*|\(\d{4}\)|\b(?:ii|iii|iv|v)\b))+$/gi;

const EN_TO_RU_KEY_MAP: Readonly<Record<string, string>> = {
  '`': 'ё',
  '~': 'ё',
  q: 'й',
  w: 'ц',
  e: 'у',
  r: 'к',
  t: 'е',
  y: 'н',
  u: 'г',
  i: 'ш',
  o: 'щ',
  p: 'з',
  '[': 'х',
  '{': 'х',
  ']': 'ъ',
  '}': 'ъ',
  a: 'ф',
  s: 'ы',
  d: 'в',
  f: 'а',
  g: 'п',
  h: 'р',
  j: 'о',
  k: 'л',
  l: 'д',
  ';': 'ж',
  ':': 'ж',
  "'": 'э',
  '"': 'э',
  z: 'я',
  x: 'ч',
  c: 'с',
  v: 'м',
  b: 'и',
  n: 'т',
  m: 'ь',
  ',': 'б',
  '<': 'б',
  '.': 'ю',
  '>': 'ю',
};

const RU_TO_EN_KEY_MAP: Readonly<Record<string, string>> = {
  ё: '`',
  й: 'q',
  ц: 'w',
  у: 'e',
  к: 'r',
  е: 't',
  н: 'y',
  г: 'u',
  ш: 'i',
  щ: 'o',
  з: 'p',
  х: '[',
  ъ: ']',
  ф: 'a',
  ы: 's',
  в: 'd',
  а: 'f',
  п: 'g',
  р: 'h',
  о: 'j',
  л: 'k',
  д: 'l',
  ж: ';',
  э: "'",
  я: 'z',
  ч: 'x',
  с: 'c',
  м: 'v',
  и: 'b',
  т: 'n',
  ь: 'm',
  б: ',',
  ю: '.',
};

const CYR_TO_LAT_MAP: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

const LAT_SINGLE_TO_CYR_MAP: Readonly<Record<string, string>> = {
  a: 'а',
  b: 'б',
  c: 'ц',
  d: 'д',
  e: 'е',
  f: 'ф',
  g: 'г',
  h: 'х',
  i: 'и',
  j: 'й',
  k: 'к',
  l: 'л',
  m: 'м',
  n: 'н',
  o: 'о',
  p: 'п',
  q: 'к',
  r: 'р',
  s: 'с',
  t: 'т',
  u: 'у',
  v: 'в',
  w: 'в',
  x: 'кс',
  z: 'з',
};

const RU_VOWELS_SET = new Set(['а', 'е', 'и', 'о', 'у', 'ы', 'э', 'ю', 'я']);

interface QueryVariant {
  readonly norm: string;
  readonly compact: string;
  readonly penalty: number;
}

function flipLayoutEnToRu(raw: string): string {
  const lower = raw.toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i]!;
    out += EN_TO_RU_KEY_MAP[ch] ?? ch;
  }
  return out;
}

function flipLayoutRuToEn(raw: string): string {
  const lower = raw.toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i]!;
    out += RU_TO_EN_KEY_MAP[ch] ?? ch;
  }
  return out;
}

function deLeetRaw(raw: string): string {
  return raw
    .split(/(\s+)/)
    .map((tok) => {
      if (!tok || /^\s+$/.test(tok)) return tok;
      const hasLat = /[a-z]/i.test(tok);
      const hasCyr = /[а-яё]/i.test(tok);
      if (hasLat && !hasCyr && /[0134$]/.test(tok)) {
        return tok
          .replace(/1/g, 'i')
          .replace(/3/g, 'e')
          .replace(/0/g, 'o')
          .replace(/\$/g, 's')
          .replace(/4/g, 'a');
      }
      if (hasCyr && !hasLat && /[0134]/.test(tok)) {
        return tok.replace(/1/g, 'и').replace(/3/g, 'е').replace(/0/g, 'о').replace(/4/g, 'а');
      }
      return tok;
    })
    .join('');
}

function translitLatToCyr(normLat: string): string {
  let out = '';
  let i = 0;
  while (i < normLat.length) {
    const rest = normLat.slice(i);
    if (rest.startsWith('shch')) {
      out += 'щ';
      i += 4;
    } else if (rest.startsWith('sch')) {
      out += 'щ';
      i += 3;
    } else if (rest.startsWith('zh')) {
      out += 'ж';
      i += 2;
    } else if (rest.startsWith('kh')) {
      out += 'х';
      i += 2;
    } else if (rest.startsWith('ts') || rest.startsWith('tz')) {
      out += 'ц';
      i += 2;
    } else if (rest.startsWith('ch')) {
      out += 'ч';
      i += 2;
    } else if (rest.startsWith('sh')) {
      out += 'ш';
      i += 2;
    } else if (rest.startsWith('ck')) {
      out += 'к';
      i += 2;
    } else if (rest.startsWith('yo') || rest.startsWith('jo')) {
      out += 'е';
      i += 2;
    } else if (rest.startsWith('yu') || rest.startsWith('ju')) {
      out += 'ю';
      i += 2;
    } else if (rest.startsWith('ya') || rest.startsWith('ja')) {
      out += 'я';
      i += 2;
    } else if (rest.startsWith('ye') && (out.length === 0 || out.endsWith(' '))) {
      out += 'е';
      i += 2;
    } else {
      const ch = normLat[i]!;
      if (ch === 'y') {
        const prev = out.length > 0 ? out[out.length - 1]! : '';
        out += RU_VOWELS_SET.has(prev) ? 'й' : 'ы';
      } else {
        out += LAT_SINGLE_TO_CYR_MAP[ch] ?? ch;
      }
      i += 1;
    }
  }
  return out;
}

function translitCyrToLat(normCyr: string): string {
  let out = '';
  for (let i = 0; i < normCyr.length; i++) {
    const ch = normCyr[i]!;
    out += CYR_TO_LAT_MAP[ch] ?? ch;
  }
  return out;
}

function buildQueryVariants(raw: string): QueryVariant[] {
  const seen = new Set<string>();
  const out: QueryVariant[] = [];

  const push = (norm: string, penalty: number): void => {
    const clean = norm.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push({ norm: clean, compact: compactText(clean), penalty });
  };

  const baseNorm = normalizeFramedText(raw);
  push(baseNorm, 0);

  const deleeted = deLeetRaw(raw);
  const deleetedNorm = deleeted !== raw ? normalizeFramedText(deleeted) : baseNorm;
  if (deleetedNorm && deleetedNorm !== baseNorm) {
    push(deleetedNorm, 2);
  }

  const hasLat = /[a-z]/i.test(raw);
  const hasCyr = /[а-яё]/i.test(raw);

  if (hasLat) {
    push(normalizeFramedText(flipLayoutEnToRu(raw)), 3);
  }
  if (hasCyr) {
    push(normalizeFramedText(flipLayoutRuToEn(raw)), 3);
  }

  const translitSources = deleetedNorm && deleetedNorm !== baseNorm ? [baseNorm, deleetedNorm] : [baseNorm];
  for (const src of translitSources) {
    if (!src) continue;
    if (/[a-z]/.test(src)) {
      push(normalizeFramedText(translitLatToCyr(src)), 4);
    }
    if (/[а-я]/.test(src)) {
      push(normalizeFramedText(translitCyrToLat(src)), 4);
    }
  }

  return out;
}

function normalizeFramedText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`’.,:;!?()[\]{}\-–—_/\\|+×*·№#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingArticle(normalized: string): string {
  return normalized.replace(LEADING_ARTICLE_RE, '').trim();
}

function compactText(normalized: string): string {
  return normalized.replace(/\s+/g, '');
}

function franchiseKeyFromTitle(raw: string): string {
  const cleaned = raw.replace(SEASON_SUFFIX_RE, '').trim();
  const base = cleaned.split(':')[0]?.trim() || cleaned;
  return stripLeadingArticle(normalizeFramedText(base));
}

function buildTitleLabel(titleRu: string, titleEn: string, year: number): string {
  const nRu = normalizeFramedText(titleRu);
  const nEn = normalizeFramedText(titleEn);
  const yearTag = year > 0 ? ` (${year})` : '';
  if (nEn && nEn !== nRu) {
    return `${titleRu} / ${titleEn}${yearTag}`;
  }
  return `${titleRu}${yearTag}`;
}

function hasWholeWordMatch(haystack: string, needle: string): boolean {
  if (!needle || !haystack) return false;
  if (haystack === needle) return true;
  const idx = haystack.indexOf(needle);
  if (idx < 0) return false;
  const beforeOk = idx === 0 || haystack[idx - 1] === ' ';
  const afterIdx = idx + needle.length;
  const afterOk = afterIdx === haystack.length || haystack[afterIdx] === ' ';
  return beforeOk && afterOk;
}

function collectCandidateForms(entry: {
  titleRu: string;
  titleEn: string;
  aliases: readonly string[];
}): string[] {
  const rawList: string[] = [entry.titleRu, entry.titleEn, ...entry.aliases];
  if (entry.titleRu.includes(':')) {
    rawList.push(entry.titleRu.split(':')[0] ?? '');
  }
  if (entry.titleEn.includes(':')) {
    rawList.push(entry.titleEn.split(':')[0] ?? '');
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of rawList) {
    const n = normalizeFramedText(item);
    if (!n) continue;
    if (!seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
    const noArt = stripLeadingArticle(n);
    if (noArt && !seen.has(noArt)) {
      seen.add(noArt);
      out.push(noArt);
    }
  }
  return out;
}

/**
 * Умное сравнение ответа игрока с названием тайтла (RU + EN + алиасы + раскладка + транслит + допуск опечаток).
 * - Игнорирует регистр, `ё→е`, пунктуацию, leet-символы внутри слов и английские артикли `the/a/an`.
 * - Понимает перепутанную раскладку QWERTY↔ЙЦУКЕН (`yfxfkj` → `начало`, `икуфлштп ифв` → `breaking bad`)
 *   и фонетическую транслитерацию (`nachalo`, `vo vse tyazhkie`, `ataka titanov`).
 * - Понимает выбор готовой строки подсказки формата «Начало / Inception (2010)».
 * - Допускает Levenshtein <= 1 для строк длиной >= 5 и <= 2 для строк длиной >= 9.
 * - Блокирует спам-перебор ответов строгим лимитом длины и 2-частным ограничением `/`.
 */
export function isFramedGuessMatch(
  guess: string,
  entry: { titleRu: string; titleEn: string; aliases: readonly string[] },
): boolean {
  const trimmed = guess.trim();
  if (!trimmed) return false;

  // Strip optional trailing "(YYYY)" and split composite "RU / EN" labels if submitted directly.
  const withoutYear = trimmed.replace(/\(\s*(?:19|20)\d{2}\s*\)\s*$/g, '').trim();
  const slashParts = withoutYear.split('/');
  const rawSegments = slashParts.length === 2 ? [withoutYear, slashParts[0]!, slashParts[1]!] : [withoutYear];

  const candidates = collectCandidateForms(entry);
  if (candidates.length === 0) return false;

  const guessForms = new Set<string>();
  for (const rawSeg of rawSegments) {
    for (const qv of buildQueryVariants(rawSeg)) {
      guessForms.add(qv.norm);
      const noArt = stripLeadingArticle(qv.norm);
      if (noArt && noArt !== qv.norm) guessForms.add(noArt);
    }
  }
  if (guessForms.size === 0) return false;

  for (const g of guessForms) {
    if (g.length < 2) continue;
    const gCompact = compactText(g);

    for (const c of candidates) {
      if (g === c) return true;

      const cCompact = compactText(c);
      if (gCompact.length >= 2 && gCompact === cCompact) return true;

      // Whole-word containment (e.g. "атака титанов 1 сезон" matches "атака титанов",
      // or "властелин колец" matches "властелин колец братство кольца"),
      // while tightening guess->candidate prefix & length cap to block answer-stuffing.
      if (g.length >= 5 && hasWholeWordMatch(c, g)) return true;
      if (c.length >= 4 && g.length <= c.length + 18 && (g === c || g.startsWith(`${c} `))) {
        return true;
      }

      // Fuzzy typo tolerance via Levenshtein
      if (g.length >= 5 && c.length >= 5) {
        const maxDist = g.length >= 9 && c.length >= 9 ? 2 : 1;
        if (editDistance(g, c, maxDist) <= maxDist) return true;
      }
      if (gCompact.length >= 6 && cCompact.length >= 6) {
        const maxDist = gCompact.length >= 10 && cCompact.length >= 10 ? 2 : 1;
        if (editDistance(gCompact, cCompact, maxDist) <= maxDist) return true;
      }
    }
  }

  return false;
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. ANTI-CHEAT OPAQUE TOKEN PROXY + STRICT SSRF GUARD + 24 MB LRU CACHE
// ═══════════════════════════════════════════════════════════════════════════

const tokenToUrl = new Map<string, string>();
const urlToToken = new Map<string, string>();
const imageBufferCache = new Map<string, CachedImageBuffer>();
const inFlightImageFetches = new Map<string, Promise<CachedImageBuffer | null>>();
let imageCacheBytes = 0;

function evictImageCacheToken(token: string): void {
  const cached = imageBufferCache.get(token);
  if (cached) {
    imageBufferCache.delete(token);
    imageCacheBytes = Math.max(0, imageCacheBytes - cached.buf.length);
  }
}

function storeImageBuffer(token: string, buf: Buffer, contentType: string): void {
  evictImageCacheToken(token);
  if (buf.length > MAX_IMAGE_CACHE_BYTES) return;
  while (imageBufferCache.size > 0 && imageCacheBytes + buf.length > MAX_IMAGE_CACHE_BYTES) {
    const oldest = imageBufferCache.keys().next().value;
    if (oldest === undefined) break;
    evictImageCacheToken(oldest);
  }
  imageBufferCache.set(token, { buf, contentType, cachedAtMs: Date.now() });
  imageCacheBytes += buf.length;
}

/**
 * Регистрирует внешний HTTPS URL кадра за случайным 12-hex токеном и возвращает
 * непрозрачный прокси-путь `/api/games/framed/img/<token>`.
 */
export function registerFramedImageToken(realUrl: string): string {
  const cleanUrl = realUrl.trim().replace(/ /g, '%20');
  const existing = urlToToken.get(cleanUrl);
  if (existing && tokenToUrl.has(existing)) {
    // Refresh LRU position
    tokenToUrl.delete(existing);
    tokenToUrl.set(existing, cleanUrl);
    return `/api/games/framed/img/${existing}`;
  }

  while (tokenToUrl.size >= MAX_TOKEN_ENTRIES) {
    const oldestToken = tokenToUrl.keys().next().value;
    if (oldestToken === undefined) break;
    const oldUrl = tokenToUrl.get(oldestToken);
    tokenToUrl.delete(oldestToken);
    if (oldUrl && urlToToken.get(oldUrl) === oldestToken) {
      urlToToken.delete(oldUrl);
    }
    evictImageCacheToken(oldestToken);
  }

  let token = randomBytes(6).toString('hex');
  while (tokenToUrl.has(token)) {
    token = randomBytes(6).toString('hex');
  }
  tokenToUrl.set(token, cleanUrl);
  urlToToken.set(cleanUrl, token);
  return `/api/games/framed/img/${token}`;
}

function isPrivateOrLocalIpv4(ip: string): boolean {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip);
  if (!m) return true;
  const nums = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = nums as [number, number, number, number];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function parseIpv6Groups(rawIp: string): number[] | null {
  const ip = rawIp.toLowerCase().split('%')[0] ?? '';
  const doubleColon = ip.split('::');
  if (doubleColon.length > 2) return null;

  const parsePart = (part: string): number[] | null => {
    if (!part) return [];
    const tokens = part.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i]!;
      if (tok.includes('.')) {
        if (i !== tokens.length - 1) return null;
        const v4 = tok.split('.').map((p) => Number(p));
        if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
        out.push(((v4[0]! << 8) | v4[1]!) >>> 0);
        out.push(((v4[2]! << 8) | v4[3]!) >>> 0);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  const left = parsePart(doubleColon[0] ?? '');
  if (!left) return null;
  if (doubleColon.length === 1) {
    return left.length === 8 ? left : null;
  }
  const right = parsePart(doubleColon[1] ?? '');
  if (!right) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isPrivateOrLocalIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, '');
  const family = isIP(ip);
  if (family === 4) return isPrivateOrLocalIpv4(ip);
  if (family === 6) {
    const g = parseIpv6Groups(ip);
    if (!g) return true;
    if (g.every((v) => v === 0)) return true; // ::
    if (g.slice(0, 7).every((v) => v === 0) && g[7] === 1) return true; // ::1
    // IPv4-mapped ::ffff:a.b.c.d
    if (g.slice(0, 5).every((v) => v === 0) && g[5] === 0xffff) {
      const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
      return isPrivateOrLocalIpv4(v4);
    }
    // IPv4-compatible ::a.b.c.d
    if (g.slice(0, 6).every((v) => v === 0) && (g[6]! !== 0 || g[7]! > 1)) {
      const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
      return isPrivateOrLocalIpv4(v4);
    }
    const g0 = g[0]!;
    if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((g0 & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    return false;
  }
  return true;
}

async function assertSafeHttpsImageUrl(rawUrl: string): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.lan') ||
    host.endsWith('.home.arpa')
  ) {
    return null;
  }

  if (isIP(host) !== 0) {
    if (isPrivateOrLocalIp(host)) return null;
  } else {
    const recs = await lookup(host, { all: true }).catch(() => []);
    if (recs.length === 0 || recs.some((r) => isPrivateOrLocalIp(r.address))) {
      return null;
    }
  }
  return parsed;
}

/**
 * Безопасно скачивает (или отдаёт из 24 МБ LRU-кэша) кадр по непрозрачному токену.
 * - Строгий HTTPS + запрет приватных/локальных IP.
 * - `redirect: 'manual'` с повторной SSRF-валидацией до 2 перенаправлений.
 * - Максимум 6 МБ, только `image/*` (кроме `image/svg+xml`).
 */
export async function fetchFramedImageByToken(
  token: string,
): Promise<{ buf: Buffer; contentType: string } | null> {
  if (!TOKEN_RE.test(token)) return null;
  const realUrl = tokenToUrl.get(token);
  if (!realUrl) return null;

  // Touch token LRU
  tokenToUrl.delete(token);
  tokenToUrl.set(token, realUrl);

  const cached = imageBufferCache.get(token);
  if (cached) {
    imageBufferCache.delete(token);
    imageBufferCache.set(token, cached);
    return { buf: cached.buf, contentType: cached.contentType };
  }

  const existingFetch = inFlightImageFetches.get(token);
  if (existingFetch) {
    const shared = await existingFetch;
    return shared ? { buf: shared.buf, contentType: shared.contentType } : null;
  }

  const fetchPromise: Promise<CachedImageBuffer | null> = (async () => {
    const initialUrl = await assertSafeHttpsImageUrl(realUrl);
    if (!initialUrl) return null;

    for (let attempt = 0; attempt < 2; attempt++) {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), IMAGE_FETCH_TIMEOUT_MS);
      try {
        let currentUrl = initialUrl;
        let response: Response | null = null;
        for (let hop = 0; hop <= MAX_IMAGE_REDIRECTS; hop++) {
          const res = await fetch(currentUrl.toString(), {
            signal: ac.signal,
            redirect: 'manual',
            headers: IMAGE_FETCH_HEADERS,
          });

          if (res.status >= 300 && res.status < 400) {
            await res.body?.cancel().catch(() => {});
            const loc = res.headers.get('location');
            if (!loc || hop === MAX_IMAGE_REDIRECTS) return null;
            let nextUrl: URL;
            try {
              nextUrl = new URL(loc, currentUrl);
            } catch {
              return null;
            }
            const validated = await assertSafeHttpsImageUrl(nextUrl.toString());
            if (!validated) return null;
            currentUrl = validated;
            continue;
          }

          response = res;
          break;
        }

        if (!response) return null;
        if (!response.ok) {
          await response.body?.cancel().catch(() => {});
          if (response.status >= 500 && attempt === 0) {
            continue;
          }
          return null;
        }

        const rawCt = (response.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
        if (!rawCt.startsWith('image/') || rawCt === 'image/svg+xml') {
          await response.body?.cancel().catch(() => {});
          return null;
        }

        const contentLength = Number(response.headers.get('content-length') ?? 0);
        if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES) {
          await response.body?.cancel().catch(() => {});
          return null;
        }

        const chunks: Buffer[] = [];
        let total = 0;
        if (response.body) {
          const reader = response.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!value) continue;
            total += value.byteLength;
            if (total > MAX_IMAGE_BYTES) {
              await reader.cancel().catch(() => {});
              return null;
            }
            chunks.push(Buffer.from(value));
          }
        } else {
          const ab = await response.arrayBuffer();
          if (ab.byteLength > MAX_IMAGE_BYTES) return null;
          total = ab.byteLength;
          chunks.push(Buffer.from(ab));
        }

        if (total < 128) return null;
        const buf = Buffer.concat(chunks, total);
        storeImageBuffer(token, buf, rawCt);
        return { buf, contentType: rawCt, cachedAtMs: Date.now() };
      } catch {
        if (attempt === 0) {
          continue;
        }
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    return null;
  })();

  inFlightImageFetches.set(token, fetchPromise);
  try {
    const fetched = await fetchPromise;
    return fetched ? { buf: fetched.buf, contentType: fetched.contentType } : null;
  } finally {
    if (inFlightImageFetches.get(token) === fetchPromise) {
      inFlightImageFetches.delete(token);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. BUILT-IN ANIME RU DICTIONARY (80+ ICONIC TITLES & ALIASES)
// ═══════════════════════════════════════════════════════════════════════════

const ANIME_RU_DICT: readonly AnimeRuDictEntry[] = [
  {
    id: 'ani-aot',
    titleRu: 'Атака титанов',
    titleEn: 'Attack on Titan',
    romaji: 'Shingeki no Kyojin',
    aliases: ['аот', 'aot', 'вторжение гигантов', 'вторжение титанов', 'shingeki no kyojin'],
    year: 2013,
    genres: ['Экшен', 'Драма', 'Фэнтези'],
    extraHint: 'Студия WIT / MAPPA · Стены и Разведкорпус',
  },
  {
    id: 'ani-death-note',
    titleRu: 'Тетрадь смерти',
    titleEn: 'Death Note',
    aliases: ['дн', 'dn', 'death note', 'тетрадка смерти'],
    year: 2006,
    genres: ['Детектив', 'Психология', 'Триллер'],
    extraHint: 'Студия Madhouse · Синигами и интеллектуальная дуэль',
  },
  {
    id: 'ani-naruto',
    titleRu: 'Наруто',
    titleEn: 'Naruto',
    romaji: 'Naruto: Shippuuden',
    aliases: ['наруто ураганные хроники', 'шипуден', 'shippuden', 'naruto shippuden'],
    year: 2002,
    genres: ['Экшен', 'Приключения', 'Сёнен'],
    extraHint: 'Студия Pierrot · Деревня Скрытого Листа',
  },
  {
    id: 'ani-demon-slayer',
    titleRu: 'Клинок, рассекающий демонов',
    titleEn: 'Demon Slayer: Kimetsu no Yaiba',
    romaji: 'Kimetsu no Yaiba',
    aliases: ['крд', 'клинок', 'истребитель демонов', 'demon slayer', 'кимэцу но яиба'],
    year: 2019,
    genres: ['Экшен', 'Фэнтези', 'Сверхъестественное'],
    extraHint: 'Студия ufotable · Стили дыхания и охотники на демонов',
  },
  {
    id: 'ani-jjk',
    titleRu: 'Магическая битва',
    titleEn: 'JUJUTSU KAISEN',
    romaji: 'Jujutsu Kaisen',
    aliases: ['жжк', 'jjk', 'магичка', 'дзюдзюцу кайсен', 'магический бой'],
    year: 2020,
    genres: ['Экшен', 'Сверхъестественное', 'Фэнтези'],
    extraHint: 'Студия MAPPA · Проклятая энергия и расширение территории',
  },
  {
    id: 'ani-one-piece',
    titleRu: 'Ван Пис',
    titleEn: 'ONE PIECE',
    romaji: 'One Piece',
    aliases: ['ванпис', 'большой куш', 'one piece', 'op'],
    year: 1999,
    genres: ['Экшен', 'Приключения', 'Комедия'],
    extraHint: 'Студия Toei · Пираты Соломенной Шляпы и Гранд Лайн',
  },
  {
    id: 'ani-chainsaw-man',
    titleRu: 'Человек-бензопила',
    titleEn: 'Chainsaw Man',
    aliases: ['чб', 'csm', 'бензопила', 'человек бензопила'],
    year: 2022,
    genres: ['Экшен', 'Хоррор', 'Сверхъестественное'],
    extraHint: 'Студия MAPPA · Охотники на демонов Бюро общественной безопасности',
  },
  {
    id: 'ani-fmab',
    titleRu: 'Стальной алхимик',
    titleEn: 'Fullmetal Alchemist: Brotherhood',
    romaji: 'Hagane no Renkinjutsushi: Fullmetal Alchemist',
    aliases: ['фма', 'fma', 'fmab', 'стальной алхимик братство', 'цельнометаллический алхимик', 'fullmetal alchemist'],
    year: 2009,
    genres: ['Экшен', 'Приключения', 'Драма'],
    extraHint: 'Студия Bones · Закон равноценного обмена',
  },
  {
    id: 'ani-tokyo-ghoul',
    titleRu: 'Токийский гуль',
    titleEn: 'Tokyo Ghoul',
    aliases: ['тг', 'tg', 'гуль', 'токийский монстр'],
    year: 2014,
    genres: ['Экшен', 'Хоррор', 'Психология'],
    extraHint: 'Студия Pierrot · Кофейня «Антейку» и кагуне',
  },
  {
    id: 'ani-opm',
    titleRu: 'Ванпанчмен',
    titleEn: 'One-Punch Man',
    romaji: 'One Punch Man',
    aliases: ['опм', 'opm', 'впм', 'ван панч мен', 'человек одного удара'],
    year: 2015,
    genres: ['Экшен', 'Комедия', 'Фантастика'],
    extraHint: 'Студия Madhouse · Ассоциация героев и 100 отжиманий',
  },
  {
    id: 'ani-code-geass',
    titleRu: 'Код Гиас',
    titleEn: 'Code Geass: Lelouch of the Rebellion',
    romaji: 'Code Geass: Hangyaku no Lelouch',
    aliases: ['код гиас восставший лелуш', 'code geass', 'гиас'],
    year: 2006,
    genres: ['Экшен', 'Меха', 'Драма'],
    extraHint: 'Студия Sunrise · Империя Британия и сила абсолютного приказа',
  },
  {
    id: 'ani-eva',
    titleRu: 'Евангелион',
    titleEn: 'Neon Genesis Evangelion',
    romaji: 'Shin Seiki Evangelion',
    aliases: ['ева', 'nge', 'нге', 'евангелион нового поколения', 'evangelion'],
    year: 1995,
    genres: ['Меха', 'Психология', 'Фантастика'],
    extraHint: 'Студия Gainax · Токио-3, NERV и Ангелы',
  },
  {
    id: 'ani-spy-family',
    titleRu: 'Семья шпиона',
    titleEn: 'SPY x FAMILY',
    romaji: 'SPY×FAMILY',
    aliases: ['шпионская семья', 'спай фэмили', 'sxf', 'spy x family', 'spy family'],
    year: 2022,
    genres: ['Комедия', 'Экшен', 'Повседневность'],
    extraHint: 'WIT / CloverWorks · Операция «Неясыть» и фиктивная семья',
  },
  {
    id: 'ani-berserk',
    titleRu: 'Берсерк',
    titleEn: 'Berserk',
    romaji: 'Kenpuu Denki Berserk',
    aliases: ['berserk', 'черный мечник'],
    year: 1997,
    genres: ['Экшен', 'Фэнтези', 'Драма'],
    extraHint: 'Тёмное фэнтези · Отряд Сокола и огромный меч',
  },
  {
    id: 'ani-spirited-away',
    titleRu: 'Унесённые призраками',
    titleEn: 'Spirited Away',
    romaji: 'Sen to Chihiro no Kamikakushi',
    aliases: ['унесенные призраками', 'сен и тихиро'],
    year: 2001,
    genres: ['Приключения', 'Фэнтези', 'Драма'],
    extraHint: 'Studio Ghibli · Купальни для духов и Хаяо Миядзаки',
  },
  {
    id: 'ani-your-name',
    titleRu: 'Твоё имя',
    titleEn: 'Your Name.',
    romaji: 'Kimi no Na wa.',
    aliases: ['твое имя', 'kimi no na wa', 'your name'],
    year: 2016,
    genres: ['Романтика', 'Драма', 'Сверхъестественное'],
    extraHint: 'Макото Синкай · Комета и обмен телами во сне',
  },
  {
    id: 'ani-solo-leveling',
    titleRu: 'Поднятие уровня в одиночку',
    titleEn: 'Solo Leveling',
    romaji: 'Ore dake Level Up na Ken',
    aliases: ['соло левелинг', 'сололевелинг', 'sl', 'поднятие уровня'],
    year: 2024,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'Студия A-1 Pictures · Врата, охотники ранга E и теневая армия',
  },
  {
    id: 'ani-frieren',
    titleRu: 'Провожающая в последний путь Фрирен',
    titleEn: "Frieren: Beyond Journey's End",
    romaji: 'Sousou no Frieren',
    aliases: ['фрирен', 'frieren', 'фриирен', 'sousou no frieren'],
    year: 2023,
    genres: ['Приключения', 'Драма', 'Фэнтези'],
    extraHint: 'Студия Madhouse · Эльфийка-маг после победы над Королём Демонов',
  },
  {
    id: 'ani-hxh',
    titleRu: 'Хантер х Хантер',
    titleEn: 'Hunter x Hunter (2011)',
    romaji: 'Hunter x Hunter',
    aliases: ['охотник х охотник', 'охотник на охотника', 'ххх', 'hxh', 'хантер'],
    year: 2011,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'Студия Madhouse · Экзамен на Охотника и энергия Нэн',
  },
  {
    id: 'ani-jojo',
    titleRu: 'Невероятные приключения ДжоДжо',
    titleEn: "JoJo's Bizarre Adventure",
    romaji: 'JoJo no Kimyou na Bouken',
    aliases: ['джоджо', 'жожо', 'jojo', 'jjba', 'джо джо'],
    year: 2012,
    genres: ['Экшен', 'Приключения', 'Сверхъестественное'],
    extraHint: 'David Production · Стенды, родословная и культовые позы',
  },
  {
    id: 'ani-bleach',
    titleRu: 'Блич',
    titleEn: 'Bleach',
    aliases: ['bleach', 'отбеливатель', 'блич тысячелетняя кровавая война'],
    year: 2004,
    genres: ['Экшен', 'Приключения', 'Сверхъестественное'],
    extraHint: 'Студия Pierrot · Общество Душ, занпакто и Банкай',
  },
  {
    id: 'ani-cowboy-bebop',
    titleRu: 'Ковбой Бибоп',
    titleEn: 'Cowboy Bebop',
    aliases: ['бибоп', 'bebop'],
    year: 1998,
    genres: ['Экшен', 'Фантастика', 'Драма'],
    extraHint: 'Студия Sunrise · Космические охотники за головами и джаз',
  },
  {
    id: 'ani-steins-gate',
    titleRu: 'Врата Штейна',
    titleEn: 'Steins;Gate',
    aliases: ['врата штайнера', 'steins gate', 'врата штейна 0'],
    year: 2011,
    genres: ['Фантастика', 'Триллер', 'Драма'],
    extraHint: 'White Fox · Акихабара, микроволновка и линии мироздания',
  },
  {
    id: 'ani-rezero',
    titleRu: 'Ре:Зеро',
    titleEn: 'Re:ZERO -Starting Life in Another World-',
    romaji: 'Re:Zero kara Hajimeru Isekai Seikatsu',
    aliases: ['резеро', 're zero', 'rezero', 'ре зеро', 'жизнь с нуля в альтернативном мире'],
    year: 2016,
    genres: ['Драма', 'Фэнтези', 'Психология'],
    extraHint: 'White Fox · Возвращение после смерти в другом мире',
  },
  {
    id: 'ani-dr-stone',
    titleRu: 'Доктор Стоун',
    titleEn: 'Dr. STONE',
    aliases: ['др стоун', 'доктор камень', 'dr stone'],
    year: 2019,
    genres: ['Приключения', 'Комедия', 'Фантастика'],
    extraHint: 'TMS Entertainment · Окаменение человечества и возрождение науки',
  },
  {
    id: 'ani-haikyuu',
    titleRu: 'Волейбол!!',
    titleEn: 'HAIKYU!!',
    romaji: 'Haikyuu!!',
    aliases: ['волейбол', 'хайкью', 'haikyu', 'haikyuu'],
    year: 2014,
    genres: ['Спорт', 'Комедия', 'Драма'],
    extraHint: 'Production I.G · Школьная команда «Карасуно»',
  },
  {
    id: 'ani-mob-psycho',
    titleRu: 'Моб Психо 100',
    titleEn: 'Mob Psycho 100',
    aliases: ['моб психо', 'мобпсихо'],
    year: 2016,
    genres: ['Экшен', 'Комедия', 'Сверхъестественное'],
    extraHint: 'Студия Bones · Школьник-эспер и шкала эмоций до 100%',
  },
  {
    id: 'ani-cyberpunk',
    titleRu: 'Киберпанк: Бегущие по краю',
    titleEn: 'Cyberpunk: Edgerunners',
    aliases: ['киберпанк', 'бегущие по краю', 'edgerunners', 'cyberpunk'],
    year: 2022,
    genres: ['Экшен', 'Фантастика', 'Драма'],
    extraHint: 'Studio Trigger · Найт-Сити, Сандевистан и киберпсихоз',
  },
  {
    id: 'ani-violet',
    titleRu: 'Вайолет Эвергарден',
    titleEn: 'Violet Evergarden',
    aliases: ['виолетта эвергарден', 'вайолет'],
    year: 2018,
    genres: ['Драма', 'Фэнтези', 'Повседневность'],
    extraHint: 'Kyoto Animation · Автозапоминающая кукла и письма',
  },
  {
    id: 'ani-vinland',
    titleRu: 'Сага о Винланде',
    titleEn: 'Vinland Saga',
    aliases: ['винланд сага', 'винланд'],
    year: 2019,
    genres: ['Экшен', 'Приключения', 'Драма'],
    extraHint: 'WIT / MAPPA · Эпоха викингов, месть и поиски мирной земли',
  },
  {
    id: 'ani-bsd',
    titleRu: 'Великий из бродячих псов',
    titleEn: 'Bungo Stray Dogs',
    romaji: 'Bungou Stray Dogs',
    aliases: ['бродячие псы', 'бсд', 'bsd', 'бродячие псы литературы'],
    year: 2016,
    genres: ['Экшен', 'Детектив', 'Сверхъестественное'],
    extraHint: 'Студия Bones · Вооружённое детективное агентство в Йокогаме',
  },
  {
    id: 'ani-mha',
    titleRu: 'Моя геройская академия',
    titleEn: 'My Hero Academia',
    romaji: 'Boku no Hero Academia',
    aliases: ['мга', 'mha', 'bnha', 'геройская академия', 'геройка'],
    year: 2016,
    genres: ['Экшен', 'Комедия', 'Фантастика'],
    extraHint: 'Студия Bones · Причуды и академия героев Юэй',
  },
  {
    id: 'ani-black-clover',
    titleRu: 'Чёрный клевер',
    titleEn: 'Black Clover',
    aliases: ['черный клевер', 'чк'],
    year: 2017,
    genres: ['Экшен', 'Фэнтези', 'Приключения'],
    extraHint: 'Студия Pierrot · Королевство Клевера и пятилистный гримуар',
  },
  {
    id: 'ani-overlord',
    titleRu: 'Повелитель',
    titleEn: 'Overlord',
    aliases: ['оверлорд', 'владыка'],
    year: 2015,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'Студия Madhouse · Гробница Назарик и застрявший игрок ММО',
  },
  {
    id: 'ani-slime',
    titleRu: 'О моём перерождении в слизь',
    titleEn: 'That Time I Got Reincarnated as a Slime',
    romaji: 'Tensei Shitara Slime Datta Ken',
    aliases: ['перерождение в слизь', 'слизь', 'tensura', 'о моем перерождении в слизь'],
    year: 2018,
    genres: ['Приключения', 'Комедия', 'Фэнтези'],
    extraHint: 'Студия 8bit · Федерация Темпест и синяя слизь',
  },
  {
    id: 'ani-made-in-abyss',
    titleRu: 'Сделано в Бездне',
    titleEn: 'Made in Abyss',
    aliases: ['созданный в бездне', 'бездна'],
    year: 2017,
    genres: ['Приключения', 'Драма', 'Фэнтези'],
    extraHint: 'Kinema Citrus · Огромная пропасть, свистки и проклятие подъёма',
  },
  {
    id: 'ani-86',
    titleRu: 'Восемьдесят шесть',
    titleEn: '86 EIGHTY-SIX',
    romaji: '86: Eighty-Six',
    aliases: ['86', 'eighty six', 'восемьдесят шесть 86'],
    year: 2021,
    genres: ['Экшен', 'Драма', 'Фантастика'],
    extraHint: 'A-1 Pictures · Сектор 86, отряд «Острие копья» и Легион',
  },
  {
    id: 'ani-oshi-no-ko',
    titleRu: 'Звёздное дитя',
    titleEn: 'Oshi No Ko',
    romaji: '[Oshi no Ko]',
    aliases: ['звездное дитя', 'ребенок идола', 'оши но ко', 'oshi no ko'],
    year: 2023,
    genres: ['Драма', 'Детектив', 'Психология'],
    extraHint: 'Doga Kobo · Тёмная сторона японского шоу-бизнеса и айдолов',
  },
  {
    id: 'ani-tokyo-revengers',
    titleRu: 'Токийские мстители',
    titleEn: 'Tokyo Revengers',
    aliases: ['тм', 'токийский мститель'],
    year: 2021,
    genres: ['Экшен', 'Драма', 'Сверхъестественное'],
    extraHint: 'LIDENFILMS · Скачки во времени и школьные банды Токио',
  },
  {
    id: 'ani-sao',
    titleRu: 'Мастера Меча Онлайн',
    titleEn: 'Sword Art Online',
    aliases: ['сао', 'sao', 'мастер меча онлайн'],
    year: 2012,
    genres: ['Экшен', 'Приключения', 'Фантастика'],
    extraHint: 'A-1 Pictures · Парящая крепость Айнкрад и VR-ловушка',
  },
  {
    id: 'ani-fairy-tail',
    titleRu: 'Хвост Феи',
    titleEn: 'Fairy Tail',
    aliases: ['фейри тейл', 'фэри тейл'],
    year: 2009,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'A-1 Pictures · Гильдия волшебников в королевстве Фиор',
  },
  {
    id: 'ani-blue-lock',
    titleRu: 'Синий замок',
    titleEn: 'BLUELOCK',
    romaji: 'Blue Lock',
    aliases: ['блю лок', 'блюлок', 'синяя тюрьма', 'blue lock'],
    year: 2022,
    genres: ['Спорт', 'Экшен', 'Драма'],
    extraHint: 'Студия 8bit · Экстремальный проект по созданию эгоиста-форварда',
  },
  {
    id: 'ani-neverland',
    titleRu: 'Обещанный Неверленд',
    titleEn: 'The Promised Neverland',
    romaji: 'Yakusoku no Neverland',
    aliases: ['обещанная страна грез', 'неверленд'],
    year: 2019,
    genres: ['Детектив', 'Психология', 'Триллер'],
    extraHint: 'CloverWorks · Приют «Благодатный дом» и страшная тайна за стеной',
  },
  {
    id: 'ani-kaguya',
    titleRu: 'Госпожа Кагуя: в любви как на войне',
    titleEn: 'Kaguya-sama: Love is War',
    romaji: 'Kaguya-sama wa Kokurasetai',
    aliases: ['кагуя', 'госпожа кагуя', 'kaguya sama'],
    year: 2019,
    genres: ['Комедия', 'Романтика', 'Психология'],
    extraHint: 'A-1 Pictures · Студсовет элитной академии и битвы признаний',
  },
  {
    id: 'ani-assassination',
    titleRu: 'Класс убийц',
    titleEn: 'Assassination Classroom',
    romaji: 'Ansatsu Kyoushitsu',
    aliases: ['класса убийц'],
    year: 2015,
    genres: ['Экшен', 'Комедия', 'Сверхъестественное'],
    extraHint: 'Студия Lerche · Жёлтый учитель со скоростью 20 Махов',
  },
  {
    id: 'ani-parasyte',
    titleRu: 'Паразит: Учение о жизни',
    titleEn: 'Parasyte -the maxim-',
    romaji: 'Kiseijuu: Sei no Kakuritsu',
    aliases: ['паразит', 'parasyte'],
    year: 2014,
    genres: ['Экшен', 'Хоррор', 'Фантастика'],
    extraHint: 'Студия Madhouse · Пришелец, поселившийся в правой руке школьника',
  },
  {
    id: 'ani-seven-deadly-sins',
    titleRu: 'Семь смертных грехов',
    titleEn: 'The Seven Deadly Sins',
    romaji: 'Nanatsu no Taizai',
    aliases: ['семь грехов'],
    year: 2014,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'A-1 Pictures · Таверна «Шляпа Кабана» и орден рыцарей',
  },
  {
    id: 'ani-noragami',
    titleRu: 'Бездомный бог',
    titleEn: 'Noragami',
    aliases: ['норагами'],
    year: 2014,
    genres: ['Экшен', 'Комедия', 'Сверхъестественное'],
    extraHint: 'Студия Bones · Бог в спортивном костюме за 5 иен',
  },
  {
    id: 'ani-akame',
    titleRu: 'Убийца Акамэ!',
    titleEn: 'Akame ga Kill!',
    aliases: ['убийца акаме', 'акаме'],
    year: 2014,
    genres: ['Экшен', 'Фэнтези', 'Драма'],
    extraHint: 'White Fox · Отряд «Ночной рейд» и артефакты Тэйгу',
  },
  {
    id: 'ani-gurren-lagann',
    titleRu: 'Гуррен-Лаганн',
    titleEn: 'Gurren Lagann',
    romaji: 'Tengen Toppa Gurren Lagann',
    aliases: ['гуррен лаганн', 'тггл', 'ttgl'],
    year: 2007,
    genres: ['Экшен', 'Меха', 'Фантастика'],
    extraHint: 'Gainax · Спиральная энергия и бур, пронзающий небеса',
  },
  {
    id: 'ani-ngnl',
    titleRu: 'Нет игры — нет жизни',
    titleEn: 'No Game, No Life',
    romaji: 'No Game No Life',
    aliases: ['нгнл', 'ngnl', 'нет игры нет жизни'],
    year: 2014,
    genres: ['Приключения', 'Комедия', 'Фэнтези'],
    extraHint: 'Madhouse · Мир Дисборд, где всё решают игры',
  },
  {
    id: 'ani-konosuba',
    titleRu: 'Коносуба',
    titleEn: "KONOSUBA -God's blessing on this wonderful world!",
    romaji: 'Kono Subarashii Sekai ni Shukufuku wo!',
    aliases: ['богиня благословляет этот прекрасный мир', 'коносуба', 'konosuba'],
    year: 2016,
    genres: ['Приключения', 'Комедия', 'Фэнтези'],
    extraHint: 'Studio Deen · Бесполезная богиня и магия Взрыва',
  },
  {
    id: 'ani-april',
    titleRu: 'Твоя апрельская ложь',
    titleEn: 'Your lie in April',
    romaji: 'Shigatsu wa Kimi no Uso',
    aliases: ['апрельская ложь'],
    year: 2014,
    genres: ['Драма', 'Музыка', 'Романтика'],
    extraHint: 'A-1 Pictures · Пианист и скрипачка весной',
  },
  {
    id: 'ani-erased',
    titleRu: 'Город, в котором меня нет',
    titleEn: 'ERASED',
    romaji: 'Boku dake ga Inai Machi',
    aliases: ['стертый', 'erased'],
    year: 2016,
    genres: ['Детектив', 'Психология', 'Триллер'],
    extraHint: 'A-1 Pictures · Возвращение на 18 лет назад в начальную школу',
  },
  {
    id: 'ani-dororo',
    titleRu: 'Дороро',
    titleEn: 'Dororo',
    aliases: ['дороро'],
    year: 2019,
    genres: ['Экшен', 'Приключения', 'Сверхъестественное'],
    extraHint: 'MAPPA · Самурай с протезами возвращает части тела у демонов',
  },
  {
    id: 'ani-fire-force',
    titleRu: 'Пламенная бригада пожарных',
    titleEn: 'Fire Force',
    romaji: 'Enen no Shouboutai',
    aliases: ['пламенная бригада'],
    year: 2019,
    genres: ['Экшен', 'Фантастика', 'Сверхъестественное'],
    extraHint: 'David Production · Самовозгорание людей и 8-я пожарная рота',
  },
  {
    id: 'ani-shield-hero',
    titleRu: 'Восхождение героя щита',
    titleEn: 'The Rising of the Shield Hero',
    romaji: 'Tate no Yuusha no Nariagari',
    aliases: ['герой щита', 'щитовик'],
    year: 2019,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'Kinema Citrus · Четыре кардинальных героя и Волны Бедствия',
  },
  {
    id: 'ani-goblin-slayer',
    titleRu: 'Убийца гоблинов',
    titleEn: 'Goblin Slayer',
    aliases: ['гоблин слейер'],
    year: 2018,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'White Fox · Авантюрист в серебряной броне с одной целью',
  },
  {
    id: 'ani-hells-paradise',
    titleRu: 'Адский рай',
    titleEn: "Hell's Paradise",
    romaji: 'Jigokuraku',
    aliases: ['дзигокураку'],
    year: 2023,
    genres: ['Экшен', 'Приключения', 'Сверхъестественное'],
    extraHint: 'MAPPA · Преступники и палачи в поисках эликсира бессмертия',
  },
  {
    id: 'ani-apothecary',
    titleRu: 'Монолог фармацевта',
    titleEn: 'The Apothecary Diaries',
    romaji: 'Kusuriya no Hitorigoto',
    aliases: ['дневники аптекаря', 'фармацевт'],
    year: 2023,
    genres: ['Драма', 'Детектив'],
    extraHint: 'OLM · Императорский дворец, яды и расследования травницы',
  },
  {
    id: 'ani-dandadan',
    titleRu: 'Дандадан',
    titleEn: 'DAN DA DAN',
    romaji: 'Dandadan',
    aliases: ['дан да дан', 'дандадан'],
    year: 2024,
    genres: ['Экшен', 'Комедия', 'Сверхъестественное'],
    extraHint: 'Science SARU · Пришельцы против призраков и Турбо-бабка',
  },
  {
    id: 'ani-kaiju-8',
    titleRu: 'Кайдзю № 8',
    titleEn: 'Kaiju No. 8',
    romaji: 'Kaijuu 8-gou',
    aliases: ['кайдзю 8', 'кайдзю номер 8'],
    year: 2024,
    genres: ['Экшен', 'Фантастика'],
    extraHint: 'Production I.G · Уборщик монстров становится гибридом кайдзю',
  },
  {
    id: 'ani-howl',
    titleRu: 'Ходячий замок',
    titleEn: "Howl's Moving Castle",
    romaji: 'Howl no Ugoku Shiro',
    aliases: ['ходячий замок хаула'],
    year: 2004,
    genres: ['Приключения', 'Фэнтези', 'Романтика'],
    extraHint: 'Studio Ghibli · Огненный демон Кальцифер и проклятие ведьмы',
  },
  {
    id: 'ani-totoro',
    titleRu: 'Мой сосед Тоторо',
    titleEn: 'My Neighbor Totoro',
    romaji: 'Tonari no Totoro',
    aliases: ['тоторо'],
    year: 1988,
    genres: ['Приключения', 'Фэнтези', 'Повседневность'],
    extraHint: 'Studio Ghibli · Котобус и хранитель леса',
  },
  {
    id: 'ani-silent-voice',
    titleRu: 'Форма голоса',
    titleEn: 'A Silent Voice',
    romaji: 'Koe no Katachi',
    aliases: ['беззвучный голос'],
    year: 2016,
    genres: ['Драма', 'Романтика'],
    extraHint: 'Kyoto Animation · Язык жестов и искупление школьного прошлого',
  },
  {
    id: 'ani-weathering',
    titleRu: 'Дитя погоды',
    titleEn: 'Weathering With You',
    romaji: 'Tenki no Ko',
    aliases: ['погода с тобой'],
    year: 2019,
    genres: ['Драма', 'Романтика', 'Фэнтези'],
    extraHint: 'Макото Синкай · Бесконечный дождь в Токио и девушка солнца',
  },
  {
    id: 'ani-gto',
    titleRu: 'Крутой учитель Онидзука',
    titleEn: 'Great Teacher Onizuka',
    aliases: ['гто', 'gto', 'онидзука'],
    year: 1999,
    genres: ['Комедия', 'Драма', 'Повседневность'],
    extraHint: 'Studio Pierrot · Бывший байкер становится классным руководителем',
  },
  {
    id: 'ani-gintama',
    titleRu: 'Гинтама',
    titleEn: 'Gintama',
    aliases: ['гинтама'],
    year: 2006,
    genres: ['Экшен', 'Комедия', 'Фантастика'],
    extraHint: 'Sunrise · Самурай с деревянным мечом и пришельцы в Эдо',
  },
  {
    id: 'ani-monster',
    titleRu: 'Монстр',
    titleEn: 'Monster',
    aliases: ['монстр'],
    year: 2004,
    genres: ['Детектив', 'Психология', 'Триллер'],
    extraHint: 'Madhouse · Нейрохирург в Германии преследует спасённого мальчика',
  },
  {
    id: 'ani-psycho-pass',
    titleRu: 'Психопаспорт',
    titleEn: 'PSYCHO-PASS',
    romaji: 'Psycho-Pass',
    aliases: ['психо паспорт'],
    year: 2012,
    genres: ['Экшен', 'Фантастика', 'Психология'],
    extraHint: 'Production I.G · Система Сивилла и коэффициент преступности',
  },
  {
    id: 'ani-eminence',
    titleRu: 'Восхождение в тени',
    titleEn: 'The Eminence in Shadow',
    romaji: 'Kage no Jitsuryokusha ni Naritakute!',
    aliases: ['тень', 'сад теней'],
    year: 2022,
    genres: ['Экшен', 'Комедия', 'Фэнтези'],
    extraHint: 'Nexus · Тайная организация «Сад теней» и ролеплей серого кардинала',
  },
  {
    id: 'ani-boruto',
    titleRu: 'Боруто',
    titleEn: 'BORUTO: NARUTO NEXT GENERATIONS',
    romaji: 'Boruto: Naruto Next Generations',
    aliases: ['боруто следующее поколение'],
    year: 2017,
    genres: ['Экшен', 'Приключения'],
    extraHint: 'Studio Pierrot · Новое поколение шиноби Конохи',
  },
  {
    id: 'ani-dbz',
    titleRu: 'Драгонболл',
    titleEn: 'Dragon Ball Z',
    romaji: 'Dragon Ball',
    aliases: ['драконий жемчуг', 'драгон болл', 'дбз', 'dbz', 'dragon ball super'],
    year: 1989,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'Toei Animation · Сайяны, Камехамеха и семь жемчужин',
  },
  {
    id: 'ani-gits',
    titleRu: 'Призрак в доспехах',
    titleEn: 'Ghost in the Shell',
    romaji: 'Koukaku Kidoutai',
    aliases: ['призрак в доспехах'],
    year: 1995,
    genres: ['Экшен', 'Фантастика', 'Психология'],
    extraHint: 'Production I.G · Девятый отдел и кибернетизация сознания',
  },
  {
    id: 'ani-horimiya',
    titleRu: 'Хоримия',
    titleEn: 'Horimiya',
    aliases: ['хоримия'],
    year: 2021,
    genres: ['Комедия', 'Романтика', 'Повседневность'],
    extraHint: 'CloverWorks · Тайная жизнь одноклассников вне школы',
  },
  {
    id: 'ani-cote',
    titleRu: 'Класс превосходства',
    titleEn: 'Classroom of the Elite',
    romaji: 'Youkoso Jitsuryoku Shijou Shugi no Kyoushitsu e',
    aliases: ['класс элиты', 'cote'],
    year: 2017,
    genres: ['Драма', 'Психология'],
    extraHint: 'Lerche · Старшая школа Кодо Икусэй и баллы класса D',
  },
  {
    id: 'ani-kakegurui',
    titleRu: 'Безумный азарт',
    titleEn: 'Kakegurui',
    aliases: ['какегуруи'],
    year: 2017,
    genres: ['Драма', 'Детектив', 'Психология'],
    extraHint: 'MAPPA · Академия Хяккао, где статус решают азартные ставки',
  },
  {
    id: 'ani-mushoku',
    titleRu: 'Реинкарнация безработного',
    titleEn: 'Mushoku Tensei: Jobless Reincarnation',
    romaji: 'Mushoku Tensei: Isekai Ittara Honki Dasu',
    aliases: ['мушоку тенсей', 'mushoku tensei'],
    year: 2021,
    genres: ['Приключения', 'Драма', 'Фэнтези'],
    extraHint: 'Studio Bind · Второй шанс прожить жизнь в магическом мире',
  },
  {
    id: 'ani-champloo',
    titleRu: 'Самурай Чамплу',
    titleEn: 'Samurai Champloo',
    aliases: ['чамплу'],
    year: 2004,
    genres: ['Экшен', 'Приключения', 'Комедия'],
    extraHint: 'Manglobe · Эпоха Эдо под хип-хоп и поиски самурая с запахом подсолнухов',
  },
  {
    id: 'ani-sakamoto',
    titleRu: 'Дни Сакамото',
    titleEn: 'SAKAMOTO DAYS',
    romaji: 'Sakamoto Days',
    aliases: ['сакамото'],
    year: 2025,
    genres: ['Экшен', 'Комедия'],
    extraHint: 'TMS Entertainment · Легендарный киллер на пенсии держит магазинчик',
  },
  {
    id: 'ani-kuroko',
    titleRu: 'Баскетбол Куроко',
    titleEn: "Kuroko's Basketball",
    romaji: 'Kuroko no Basket',
    aliases: ['куроко', 'kuroko no basket'],
    year: 2012,
    genres: ['Спорт', 'Комедия'],
    extraHint: 'Production I.G · Поколение чудес и призрачный шестой игрок',
  },
  {
    id: 'ani-tower-of-god',
    titleRu: 'Башня Бога',
    titleEn: 'Tower of God',
    romaji: 'Kami no Tou',
    aliases: ['башня бога'],
    year: 2020,
    genres: ['Экшен', 'Приключения', 'Фэнтези'],
    extraHint: 'Telecom Animation · Испытания этажей ради желания на вершине',
  },
  {
    id: 'ani-pokemon',
    titleRu: 'Покемон',
    titleEn: 'Pokémon',
    romaji: 'Pokemon',
    aliases: ['покемоны'],
    year: 1997,
    genres: ['Приключения', 'Комедия', 'Фэнтези'],
    extraHint: 'OLM · Покеболы, стадионы и карманные монстры',
  },
  {
    id: 'ani-sailor-moon',
    titleRu: 'Сейлор Мун',
    titleEn: 'Sailor Moon',
    romaji: 'Bishoujo Senshi Sailor Moon',
    aliases: ['сейлормун'],
    year: 1992,
    genres: ['Махо-сёдзё', 'Приключения', 'Романтика'],
    extraHint: 'Toei Animation · Лунная призма и воины в матросках',
  },
];

const ANIME_RU_BY_KEY = new Map<string, AnimeRuDictEntry>();
for (const entry of ANIME_RU_DICT) {
  const keys = [
    normalizeFramedText(entry.titleEn),
    stripLeadingArticle(normalizeFramedText(entry.titleEn)),
    franchiseKeyFromTitle(entry.titleEn),
    ...(entry.romaji
      ? [
          normalizeFramedText(entry.romaji),
          stripLeadingArticle(normalizeFramedText(entry.romaji)),
          franchiseKeyFromTitle(entry.romaji),
        ]
      : []),
    ...entry.aliases.map((a) => normalizeFramedText(a)),
  ];
  for (const k of keys) {
    if (k.length >= 3 && !ANIME_RU_BY_KEY.has(k)) {
      ANIME_RU_BY_KEY.set(k, entry);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. CURATED MOVIES (110) & SERIES (60) CATALOG
// ═══════════════════════════════════════════════════════════════════════════

const CURATED_MOVIES: readonly CuratedTitleEntry[] = [
  { id: 'mov-inception', category: 'movies', titleRu: 'Начало', titleEn: 'Inception', aliases: ['инсепшн'], year: 2010, genres: ['Фантастика', 'Триллер', 'Боевик'], extraHint: 'Режиссёр: Кристофер Нолан · Сны внутри снов и волчок' },
  { id: 'mov-interstellar', category: 'movies', titleRu: 'Интерстеллар', titleEn: 'Interstellar', aliases: ['межзвездный'], year: 2014, genres: ['Фантастика', 'Драма', 'Приключения'], extraHint: 'Режиссёр: Кристофер Нолан · Червоточина у Сатурна и Гаргантюа' },
  { id: 'mov-matrix', category: 'movies', titleRu: 'Матрица', titleEn: 'The Matrix', aliases: ['матрикс', 'matrix'], year: 1999, genres: ['Фантастика', 'Боевик'], extraHint: 'Красная или синяя таблетка · Зелёный код' },
  { id: 'mov-fight-club', category: 'movies', titleRu: 'Бойцовский клуб', titleEn: 'Fight Club', aliases: ['бк', 'файткаб'], year: 1999, genres: ['Триллер', 'Драма'], extraHint: 'Режиссёр: Дэвид Финчер · Первое правило клуба' },
  { id: 'mov-dark-knight', category: 'movies', titleRu: 'Тёмный рыцарь', titleEn: 'The Dark Knight', aliases: ['темный рыцарь', 'бэтмен темный рыцарь'], year: 2008, genres: ['Боевик', 'Криминал', 'Драма'], extraHint: 'Режиссёр: Кристофер Нолан · Готэм и хаос с картами' },
  { id: 'mov-lotr', category: 'movies', titleRu: 'Властелин колец: Братство Кольца', titleEn: 'The Lord of the Rings', aliases: ['властелин колец', 'вк', 'lotr', 'братство кольца'], year: 2001, genres: ['Фэнтези', 'Приключения'], extraHint: 'Питер Джексон · Средиземье и путь к Роковой горе' },
  { id: 'mov-harry-potter', category: 'movies', titleRu: 'Гарри Поттер и философский камень', titleEn: 'Harry Potter', aliases: ['гарри поттер', 'гп', 'hp', 'философский камень'], year: 2001, genres: ['Фэнтези', 'Приключения', 'Семейный'], extraHint: 'Платформа 9¾ и Школа чародейства Хогвартс' },
  { id: 'mov-pirates', category: 'movies', titleRu: 'Пираты Карибского моря', titleEn: 'Pirates of the Caribbean', aliases: ['пкм', 'проклятие черной жемчужины'], year: 2003, genres: ['Приключения', 'Фэнтези', 'Боевик'], extraHint: 'Чёрная Жемчужина, компас и капитан Джек Воробей' },
  { id: 'mov-shawshank', category: 'movies', titleRu: 'Побег из Шоушенка', titleEn: 'The Shawshank Redemption', aliases: ['шоушенк'], year: 1994, genres: ['Драма'], extraHint: 'По Стивену Кингу · Двадцать лет надежды за решёткой' },
  { id: 'mov-green-mile', category: 'movies', titleRu: 'Зелёная миля', titleEn: 'The Green Mile', aliases: ['зеленая миля'], year: 1999, genres: ['Драма', 'Фэнтези', 'Криминал'], extraHint: 'Фрэнк Дарабонт · Блок смертников и чудо исцеления' },
  { id: 'mov-forrest-gump', category: 'movies', titleRu: 'Форрест Гамп', titleEn: 'Forrest Gump', aliases: ['форест гамп'], year: 1994, genres: ['Драма', 'Комедия', 'Мелодрама'], extraHint: 'Роберт Земекис · Коробка шоколадных конфет на скамейке' },
  { id: 'mov-pulp-fiction', category: 'movies', titleRu: 'Криминальное чтиво', titleEn: 'Pulp Fiction', aliases: ['палп фикшн'], year: 1994, genres: ['Криминал', 'Драма'], extraHint: 'Квентин Тарантино · Чемодан с золотым свечением и твист' },
  { id: 'mov-joker', category: 'movies', titleRu: 'Джокер', titleEn: 'Joker', aliases: ['джокер 2019'], year: 2019, genres: ['Триллер', 'Драма', 'Криминал'], extraHint: 'Тодд Филлипс · Танец на лестнице в Готэме' },
  { id: 'mov-dune', category: 'movies', titleRu: 'Дюна', titleEn: 'Dune', aliases: ['дюна 2021', 'дюна часть вторая'], year: 2021, genres: ['Фантастика', 'Приключения', 'Драма'], extraHint: 'Дени Вильнёв · Планета Арракис, пряность и песчаные черви' },
  { id: 'mov-oppenheimer', category: 'movies', titleRu: 'Оппенгеймер', titleEn: 'Oppenheimer', aliases: ['опенгеймер'], year: 2023, genres: ['Биография', 'Драма', 'История'], extraHint: 'Кристофер Нолан · Манхэттенский проект в Лос-Аламосе' },
  { id: 'mov-parasite', category: 'movies', titleRu: 'Паразиты', titleEn: 'Parasite', aliases: ['паразиты 2019'], year: 2019, genres: ['Триллер', 'Драма', 'Комедия'], extraHint: 'Пон Джун-хо · Полуподвал, богатый особняк и бункер' },
  { id: 'mov-shutter-island', category: 'movies', titleRu: 'Остров проклятых', titleEn: 'Shutter Island', aliases: ['шатер айленд'], year: 2010, genres: ['Триллер', 'Детектив', 'Драма'], extraHint: 'Мартин Скорсезе · Лечебница на острове и маяк' },
  { id: 'mov-wolf-wall-st', category: 'movies', titleRu: 'Волк с Уолл-стрит', titleEn: 'The Wolf of Wall Street', aliases: ['волк с уолл стрит', 'волк с уол стрит'], year: 2013, genres: ['Комедия', 'Криминал', 'Биография'], extraHint: 'Мартин Скорсезе · Биржевой брокер и «продай мне эту ручку»' },
  { id: 'mov-avengers', category: 'movies', titleRu: 'Мстители', titleEn: 'The Avengers', aliases: ['мстители финал', 'мстители война бесконечности', 'avengers'], year: 2012, genres: ['Фантастика', 'Боевик', 'Приключения'], extraHint: 'Marvel · Битва за Нью-Йорк и супергеройский альянс' },
  { id: 'mov-spider-man', category: 'movies', titleRu: 'Человек-паук', titleEn: 'Spider-Man', aliases: ['человек паук', 'чп', 'spiderman', 'спайдермен'], year: 2002, genres: ['Фантастика', 'Боевик', 'Приключения'], extraHint: 'С большой силой приходит большая ответственность' },
  { id: 'mov-shrek', category: 'movies', titleRu: 'Шрек', titleEn: 'Shrek', aliases: ['шрэк'], year: 2001, genres: ['Мультфильм', 'Комедия', 'Фэнтези'], extraHint: 'DreamWorks · Болото, говорящий осёл и принцесса в башне' },
  { id: 'mov-lion-king', category: 'movies', titleRu: 'Король Лев', titleEn: 'The Lion King', aliases: ['король лев'], year: 1994, genres: ['Мультфильм', 'Драма', 'Приключения'], extraHint: 'Disney · Скала Предков и «Акуна Матата»' },
  { id: 'mov-brat', category: 'movies', titleRu: 'Брат', titleEn: 'Brother', aliases: ['брат 1'], year: 1997, genres: ['Криминал', 'Драма', 'Боевик'], extraHint: 'Алексей Балабанов · Петербург 90-х и музыка «Наутилуса»' },
  { id: 'mov-brat-2', category: 'movies', titleRu: 'Брат 2', titleEn: 'Brother 2', aliases: ['брат два'], year: 2000, genres: ['Криминал', 'Боевик', 'Драма'], extraHint: 'Алексей Балабанов · Поездка в Чикаго и вопрос о силе' },
  { id: 'mov-titanic', category: 'movies', titleRu: 'Титаник', titleEn: 'Titanic', aliases: ['титаник 1997'], year: 1997, genres: ['Мелодрама', 'Драма', 'История'], extraHint: 'Джеймс Кэмерон · Сердце Океана и ледяная ночь в Атлантике' },
  { id: 'mov-avatar', category: 'movies', titleRu: 'Аватар', titleEn: 'Avatar', aliases: ['аватар 2009'], year: 2009, genres: ['Фантастика', 'Приключения', 'Боевик'], extraHint: 'Джеймс Кэмерон · Пандора, племя На’ви и Древо Душ' },
  { id: 'mov-gladiator', category: 'movies', titleRu: 'Гладиатор', titleEn: 'Gladiator', aliases: ['гладиатор 2000'], year: 2000, genres: ['Боевик', 'Драма', 'История'], extraHint: 'Ридли Скотт · Полководец Рима на арене Колизея' },
  { id: 'mov-godfather', category: 'movies', titleRu: 'Крёстный отец', titleEn: 'The Godfather', aliases: ['крестный отец'], year: 1972, genres: ['Криминал', 'Драма'], extraHint: 'Фрэнсис Форд Коппола · Предложение, от которого нельзя отказаться' },
  { id: 'mov-schindler', category: 'movies', titleRu: 'Список Шиндлера', titleEn: "Schindler's List", aliases: ['шиндлер'], year: 1993, genres: ['Драма', 'История', 'Биография'], extraHint: 'Стивен Спилберг · Чёрно-белая хроника и красное пальто' },
  { id: 'mov-terminator-2', category: 'movies', titleRu: 'Терминатор 2: Судный день', titleEn: 'Terminator 2: Judgment Day', aliases: ['терминатор', 'терминатор 2', 'terminator 2'], year: 1991, genres: ['Фантастика', 'Боевик'], extraHint: 'Джеймс Кэмерон · Жидкий металл T-1000 и «Hasta la vista»' },
  { id: 'mov-bttf', category: 'movies', titleRu: 'Назад в будущее', titleEn: 'Back to the Future', aliases: ['bttf', 'делориан'], year: 1985, genres: ['Фантастика', 'Комедия', 'Приключения'], extraHint: 'Роберт Земекис · 88 миль в час и потоковый накопитель' },
  { id: 'mov-jurassic', category: 'movies', titleRu: 'Парк Юрского периода', titleEn: 'Jurassic Park', aliases: ['юрский период'], year: 1993, genres: ['Фантастика', 'Приключения', 'Триллер'], extraHint: 'Стивен Спилберг · Остров Нублар и дрожащая вода в стакане' },
  { id: 'mov-star-wars', category: 'movies', titleRu: 'Звёздные войны', titleEn: 'Star Wars', aliases: ['звездные войны', 'зв', 'новая надежда'], year: 1977, genres: ['Фантастика', 'Приключения', 'Боевик'], extraHint: 'Джордж Лукас · Далёкая-далёкая галактика и световые мечи' },
  { id: 'mov-alien', category: 'movies', titleRu: 'Чужой', titleEn: 'Alien', aliases: ['чужие'], year: 1979, genres: ['Хоррор', 'Фантастика'], extraHint: 'Ридли Скотт · Буксир «Ностромо» — в космосе никто не услышит крик' },
  { id: 'mov-blade-runner', category: 'movies', titleRu: 'Бегущий по лезвию 2049', titleEn: 'Blade Runner 2049', aliases: ['бегущий по лезвию', 'blade runner'], year: 2017, genres: ['Фантастика', 'Триллер', 'Драма'], extraHint: 'Дени Вильнёв · Неоновый киберпанк, репликанты и голограмма' },
  { id: 'mov-mad-max', category: 'movies', titleRu: 'Безумный Макс: Дорога ярости', titleEn: 'Mad Max: Fury Road', aliases: ['безумный макс', 'mad max'], year: 2015, genres: ['Боевик', 'Фантастика', 'Приключения'], extraHint: 'Джордж Миллер · Пустошь, боевая фура и огненный гитарист' },
  { id: 'mov-django', category: 'movies', titleRu: 'Джанго освобождённый', titleEn: 'Django Unchained', aliases: ['джанго', 'джанго освобожденный'], year: 2012, genres: ['Вестерн', 'Драма', 'Боевик'], extraHint: 'Квентин Тарантино · Охотники за головами на Диком Западе' },
  { id: 'mov-basterds', category: 'movies', titleRu: 'Бесславные ублюдки', titleEn: 'Inglourious Basterds', aliases: ['ублюдки'], year: 2009, genres: ['Военный', 'Драма', 'Боевик'], extraHint: 'Квентин Тарантино · Штрудель со сливками и парижский кинотеатр' },
  { id: 'mov-snatch', category: 'movies', titleRu: 'Большой куш', titleEn: 'Snatch', aliases: ['сп***или', 'snatch'], year: 2000, genres: ['Криминал', 'Комедия'], extraHint: 'Гай Ричи · Пропавший бриллиант и подпольный бокс в Лондоне' },
  { id: 'mov-gentlemen', category: 'movies', titleRu: 'Джентльмены', titleEn: 'The Gentlemen', aliases: ['джентельмены'], year: 2019, genres: ['Криминал', 'Боевик', 'Комедия'], extraHint: 'Гай Ричи · Британская криминальная империя и тренер в клетчатых костюмах' },
  { id: 'mov-lock-stock', category: 'movies', titleRu: 'Карты, деньги, два ствола', titleEn: 'Lock, Stock and Two Smoking Barrels', aliases: ['карты деньги два ствола'], year: 1998, genres: ['Криминал', 'Комедия'], extraHint: 'Гай Ричи · Карточный долг в полмиллиона фунтов' },
  { id: 'mov-intouchables', category: 'movies', titleRu: '1+1', titleEn: 'The Intouchables', aliases: ['неприкасаемые', 'один плюс один', 'intouchables'], year: 2011, genres: ['Драма', 'Комедия'], extraHint: 'Французский хит · Аристократ-миллионер и его дерзкий сиделка' },
  { id: 'mov-leon', category: 'movies', titleRu: 'Леон', titleEn: 'Léon: The Professional', aliases: ['леон киллер', 'leon'], year: 1994, genres: ['Боевик', 'Триллер', 'Драма'], extraHint: 'Люк Бессон · Киллер с цветком в горшке и девочка по соседству' },
  { id: 'mov-fifth-element', category: 'movies', titleRu: 'Пятый элемент', titleEn: 'The Fifth Element', aliases: ['мультипаспорт'], year: 1997, genres: ['Фантастика', 'Боевик', 'Приключения'], extraHint: 'Люк Бессон · Летающее такси, камни стихий и «Мультипаспорт»' },
  { id: 'mov-prestige', category: 'movies', titleRu: 'Престиж', titleEn: 'The Prestige', aliases: ['престиж 2006'], year: 2006, genres: ['Триллер', 'Детектив', 'Драма'], extraHint: 'Кристофер Нолан · Соперничество двух иллюзионистов в Лондоне' },
  { id: 'mov-memento', category: 'movies', titleRu: 'Помни', titleEn: 'Memento', aliases: ['мементо'], year: 2000, genres: ['Триллер', 'Детектив'], extraHint: 'Кристофер Нолан · Полароидные снимки и татуировки-подсказки' },
  { id: 'mov-tenet', category: 'movies', titleRu: 'Довод', titleEn: 'Tenet', aliases: ['тенет'], year: 2020, genres: ['Фантастика', 'Боевик', 'Триллер'], extraHint: 'Кристофер Нолан · Инверсия времени и турникеты' },
  { id: 'mov-se7en', category: 'movies', titleRu: 'Семь', titleEn: 'Se7en', aliases: ['seven', 'семь 1995'], year: 1995, genres: ['Триллер', 'Криминал', 'Детектив'], extraHint: 'Дэвид Финчер · Два детектива, дождь и «что в коробке?»' },
  { id: 'mov-silence-lambs', category: 'movies', titleRu: 'Молчание ягнят', titleEn: 'The Silence of the Lambs', aliases: ['ягнята'], year: 1991, genres: ['Триллер', 'Криминал', 'Детектив'], extraHint: 'Агент ФБР и гениальный психиатр за стеклом' },
  { id: 'mov-shining', category: 'movies', titleRu: 'Сияние', titleEn: 'The Shining', aliases: ['оверлук'], year: 1980, genres: ['Хоррор', 'Триллер'], extraHint: 'Стэнли Кубрик · Зимний отель «Оверлук» и снежный лабиринт' },
  { id: 'mov-american-psycho', category: 'movies', titleRu: 'Американский психопат', titleEn: 'American Psycho', aliases: ['патрик бэйтман'], year: 2000, genres: ['Триллер', 'Драма', 'Криминал'], extraHint: 'Идеальные визитки, плащ и утренний уход в Нью-Йорке 80-х' },
  { id: 'mov-drive', category: 'movies', titleRu: 'Драйв', titleEn: 'Drive', aliases: ['драйв 2011'], year: 2011, genres: ['Криминал', 'Драма', 'Триллер'], extraHint: 'Николас Виндинг Рефн · Куртка со скорпионом и ночной Лос-Анджелес' },
  { id: 'mov-whiplash', category: 'movies', titleRu: 'Одержимость', titleEn: 'Whiplash', aliases: ['одержимость 2014'], year: 2014, genres: ['Драма', 'Музыка'], extraHint: 'Дэмьен Шазелл · Джазовый барабанщик и безжалостный дирижёр' },
  { id: 'mov-la-la-land', category: 'movies', titleRu: 'Ла-Ла Ленд', titleEn: 'La La Land', aliases: ['ла ла ленд', 'лалаленд'], year: 2016, genres: ['Мюзикл', 'Драма', 'Мелодрама'], extraHint: 'Дэмьен Шазелл · Танец в сумерках над Лос-Анджелесом' },
  { id: 'mov-grand-budapest', category: 'movies', titleRu: 'Отель «Гранд Будапешт»', titleEn: 'The Grand Budapest Hotel', aliases: ['гранд будапешт', 'отель гранд будапешт'], year: 2014, genres: ['Комедия', 'Приключения', 'Криминал'], extraHint: 'Уэс Андерсон · Пастельная симметрия, консьерж и «Мальчик с яблоком»' },
  { id: 'mov-truman', category: 'movies', titleRu: 'Шоу Трумана', titleEn: 'The Truman Show', aliases: ['труман'], year: 1998, genres: ['Драма', 'Комедия', 'Фантастика'], extraHint: 'Вся жизнь под куполом и 5000 скрытых камер' },
  { id: 'mov-eternal-sunshine', category: 'movies', titleRu: 'Вечное сияние чистого разума', titleEn: 'Eternal Sunshine of the Spotless Mind', aliases: ['вечное сияние'], year: 2004, genres: ['Мелодрама', 'Фантастика', 'Драма'], extraHint: 'Мишель Гондри · Стирание воспоминаний о бывшей любви' },
  { id: 'mov-revenant', category: 'movies', titleRu: 'Выживший', titleEn: 'The Revenant', aliases: ['выживший 2015'], year: 2015, genres: ['Приключения', 'Драма', 'Вестерн'], extraHint: 'Алехандро Иньярриту · Зимняя глушь, медведь и долгожданный Оскар' },
  { id: 'mov-catch-me', category: 'movies', titleRu: 'Поймай меня, если сможешь', titleEn: 'Catch Me If You Can', aliases: ['поймай меня если сможешь'], year: 2002, genres: ['Криминал', 'Биография', 'Комедия'], extraHint: 'Стивен Спилберг · Юный аферист-пилот и агент ФБР' },
  { id: 'mov-gatsby', category: 'movies', titleRu: 'Великий Гэтсби', titleEn: 'The Great Gatsby', aliases: ['гэтсби'], year: 2013, genres: ['Драма', 'Мелодрама'], extraHint: 'Баз Лурман · Роскошные вечеринки 20-х и зелёный огонёк' },
  { id: 'mov-hollywood', category: 'movies', titleRu: 'Однажды в... Голливуде', titleEn: 'Once Upon a Time in Hollywood', aliases: ['однажды в голливуде'], year: 2019, genres: ['Комедия', 'Драма'], extraHint: 'Квентин Тарантино · Актёр вестернов и его каскадёр в 1969 году' },
  { id: 'mov-knives-out', category: 'movies', titleRu: 'Достать ножи', titleEn: 'Knives Out', aliases: ['ножи'], year: 2019, genres: ['Детектив', 'Комедия', 'Криминал'], extraHint: 'Райан Джонсон · Сыщик Бенуа Блан в особняке писателя' },
  { id: 'mov-gone-girl', category: 'movies', titleRu: 'Исчезнувшая', titleEn: 'Gone Girl', aliases: ['исчезнувшая 2014'], year: 2014, genres: ['Триллер', 'Детектив', 'Драма'], extraHint: 'Дэвид Финчер · Таинственное исчезновение жены в годовщину' },
  { id: 'mov-arrival', category: 'movies', titleRu: 'Прибытие', titleEn: 'Arrival', aliases: ['прибытие 2016'], year: 2016, genres: ['Фантастика', 'Драма'], extraHint: 'Дени Вильнёв · Лингвист расшифровывает круговой язык пришельцев' },
  { id: 'mov-martian', category: 'movies', titleRu: 'Марсианин', titleEn: 'The Martian', aliases: ['марсианин 2015'], year: 2015, genres: ['Фантастика', 'Приключения', 'Драма'], extraHint: 'Ридли Скотт · Выращивание картошки на Красной планете' },
  { id: 'mov-edge-tomorrow', category: 'movies', titleRu: 'Грань будущего', titleEn: 'Edge of Tomorrow', aliases: ['живи умри и снова'], year: 2014, genres: ['Фантастика', 'Боевик'], extraHint: 'Временная петля на высадке против инопланетных мимиков' },
  { id: 'mov-john-wick', category: 'movies', titleRu: 'Джон Уик', titleEn: 'John Wick', aliases: ['баба яга', 'джон уик 1'], year: 2014, genres: ['Боевик', 'Триллер'], extraHint: 'Отель «Континенталь», золотые монеты и месть за щенка' },
  { id: 'mov-deadpool', category: 'movies', titleRu: 'Дэдпул', titleEn: 'Deadpool', aliases: ['дедпул'], year: 2016, genres: ['Боевик', 'Комедия', 'Фантастика'], extraHint: 'Болтливый наёмник в красном костюме ломает четвёртую стену' },
  { id: 'mov-iron-man', category: 'movies', titleRu: 'Железный человек', titleEn: 'Iron Man', aliases: ['жч', 'тони старк'], year: 2008, genres: ['Фантастика', 'Боевик'], extraHint: 'Старт киновселенной Marvel · Реактор в груди и броня в пещере' },
  { id: 'mov-guardians', category: 'movies', titleRu: 'Стражи Галактики', titleEn: 'Guardians of the Galaxy', aliases: ['стражи'], year: 2014, genres: ['Фантастика', 'Комедия', 'Приключения'], extraHint: 'Джеймс Ганн · Кассетный плеер, говорящий енот и дерево' },
  { id: 'mov-logan', category: 'movies', titleRu: 'Логан', titleEn: 'Logan', aliases: ['росомаха логан'], year: 2017, genres: ['Фантастика', 'Боевик', 'Драма'], extraHint: 'Мрачный финал мутанта с адамантиевыми когтями' },
  { id: 'mov-the-batman', category: 'movies', titleRu: 'Бэтмен', titleEn: 'The Batman', aliases: ['бетмен', 'бэтмен 2022'], year: 2022, genres: ['Боевик', 'Криминал', 'Детектив'], extraHint: 'Мэтт Ривз · Нуарный Готэм, дождь и головоломки Загадочника' },
  { id: 'mov-fast-furious', category: 'movies', titleRu: 'Форсаж', titleEn: 'The Fast and the Furious', aliases: ['форсаж 1', 'fast and furious'], year: 2001, genres: ['Боевик', 'Криминал', 'Триллер'], extraHint: 'Уличные гонки, нитро и главное — это семья' },
  { id: 'mov-mission-imp', category: 'movies', titleRu: 'Миссия невыполнима', titleEn: 'Mission: Impossible', aliases: ['миссия невыполнима 1'], year: 1996, genres: ['Боевик', 'Триллер', 'Приключения'], extraHint: 'Агент Итан Хант, подвешивание на тросах и маски' },
  { id: 'mov-home-alone', category: 'movies', titleRu: 'Один дома', titleEn: 'Home Alone', aliases: ['кевин один дома'], year: 1990, genres: ['Комедия', 'Семейный'], extraHint: 'Крис Коламбус · Рождество и ловушки против «мокрых бандитов»' },
  { id: 'mov-the-mask', category: 'movies', titleRu: 'Маска', titleEn: 'The Mask', aliases: ['маска 1994'], year: 1994, genres: ['Комедия', 'Фэнтези'], extraHint: 'Древний артефакт Локи, жёлтый костюм и «Шикарно!»' },
  { id: 'mov-groundhog-day', category: 'movies', titleRu: 'День сурка', titleEn: 'Groundhog Day', aliases: ['сурок'], year: 1993, genres: ['Комедия', 'Фэнтези', 'Мелодрама'], extraHint: 'Панксатони, будильник в 6:00 и бесконечное 2 февраля' },
  { id: 'mov-hangover', category: 'movies', titleRu: 'Мальчишник в Вегасе', titleEn: 'The Hangover', aliases: ['мальчишник'], year: 2009, genres: ['Комедия'], extraHint: 'Утро в Лас-Вегасе с тигром в ванной и пропавшим женихом' },
  { id: 'mov-barbie', category: 'movies', titleRu: 'Барби', titleEn: 'Barbie', aliases: ['барби 2023'], year: 2023, genres: ['Комедия', 'Приключения', 'Фэнтези'], extraHint: 'Грета Гервиг · Розовый Барбилэнд и побег в реальный мир' },
  { id: 'mov-eeaao', category: 'movies', titleRu: 'Всё везде и сразу', titleEn: 'Everything Everywhere All at Once', aliases: ['все везде и сразу'], year: 2022, genres: ['Фантастика', 'Комедия', 'Боевик'], extraHint: 'Хозяйка прачечной прыгает по мультивселенным · 7 Оскаров' },
  { id: 'mov-it', category: 'movies', titleRu: 'Оно', titleEn: 'It', aliases: ['оно 2017', 'пеннивайз'], year: 2017, genres: ['Хоррор', 'Фэнтези'], extraHint: 'По Стивену Кингу · Красный шарик у ливнёвки в Дерри' },
  { id: 'mov-get-out', category: 'movies', titleRu: 'Прочь', titleEn: 'Get Out', aliases: ['прочь 2017'], year: 2017, genres: ['Хоррор', 'Триллер', 'Детектив'], extraHint: 'Джордан Пил · Знакомство с родителями и чайная ложечка' },
  { id: 'mov-saw', category: 'movies', titleRu: 'Пила', titleEn: 'Saw', aliases: ['пила игра на выживание'], year: 2004, genres: ['Хоррор', 'Триллер', 'Детектив'], extraHint: 'Джеймс Ван · Кукла на велосипеде и «Я хочу сыграть в игру»' },
  { id: 'mov-the-ring', category: 'movies', titleRu: 'Звонок', titleEn: 'The Ring', aliases: ['звонок 2002'], year: 2002, genres: ['Хоррор', 'Детектив'], extraHint: 'Проклятая видеокассета, колодец и семь дней' },
  { id: 'mov-conjuring', category: 'movies', titleRu: 'Заклятие', titleEn: 'The Conjuring', aliases: ['заклятье'], year: 2013, genres: ['Хоррор', 'Триллер'], extraHint: 'Джеймс Ван · Исследователи паранормального Уоррены и старый фермерский дом' },
  { id: 'mov-walle', category: 'movies', titleRu: 'ВАЛЛ-И', titleEn: 'WALL-E', aliases: ['валли', 'wall e', 'валл и'], year: 2008, genres: ['Мультфильм', 'Фантастика', 'Приключения'], extraHint: 'Pixar · Последний робот-уборщик на Земле и росток в ботинке' },
  { id: 'mov-toy-story', category: 'movies', titleRu: 'История игрушек', titleEn: 'Toy Story', aliases: ['той стори'], year: 1995, genres: ['Мультфильм', 'Комедия', 'Приключения'], extraHint: 'Pixar · Ковбой и космический рейнджер оживают в детской' },
  { id: 'mov-monsters-inc', category: 'movies', titleRu: 'Корпорация монстров', titleEn: 'Monsters, Inc.', aliases: ['монстры инк'], year: 2001, genres: ['Мультфильм', 'Комедия', 'Фэнтези'], extraHint: 'Pixar · Фабрика страха, двери в спальни и маленькая девочка' },
  { id: 'mov-finding-nemo', category: 'movies', titleRu: 'В поисках Немо', titleEn: 'Finding Nemo', aliases: ['немо'], year: 2003, genres: ['Мультфильм', 'Приключения', 'Комедия'], extraHint: 'Pixar · Рыба-клоун плывёт через океан до Сиднея' },
  { id: 'mov-ratatouille', category: 'movies', titleRu: 'Рататуй', titleEn: 'Ratatouille', aliases: ['рататуй 2007'], year: 2007, genres: ['Мультфильм', 'Комедия', 'Семейный'], extraHint: 'Pixar · Крысёнок-повар в элитном ресторане Парижа' },
  { id: 'mov-inside-out', category: 'movies', titleRu: 'Головоломка', titleEn: 'Inside Out', aliases: ['головоломка 2015'], year: 2015, genres: ['Мультфильм', 'Комедия', 'Драма'], extraHint: 'Pixar · Пять эмоций за пультом управления в голове' },
  { id: 'mov-coco', category: 'movies', titleRu: 'Тайна Коко', titleEn: 'Coco', aliases: ['коко'], year: 2017, genres: ['Мультфильм', 'Фэнтези', 'Музыка'], extraHint: 'Pixar · День мёртвых в Мексике, белая гитара и мост из бархатцев' },
  { id: 'mov-httyd', category: 'movies', titleRu: 'Как приручить дракона', titleEn: 'How to Train Your Dragon', aliases: ['кпд', 'беззубик'], year: 2010, genres: ['Мультфильм', 'Фэнтези', 'Приключения'], extraHint: 'DreamWorks · Остров Олух, викинги и Ночная Фурия' },
  { id: 'mov-kung-fu-panda', category: 'movies', titleRu: 'Кунг-фу Панда', titleEn: 'Kung Fu Panda', aliases: ['кунг фу панда', 'панда'], year: 2008, genres: ['Мультфильм', 'Комедия', 'Боевик'], extraHint: 'DreamWorks · Воин Дракона, пельмешки и Нефритовый дворец' },
  { id: 'mov-spiderverse', category: 'movies', titleRu: 'Человек-паук: Через вселенные', titleEn: 'Spider-Man: Into the Spider-Verse', aliases: ['через вселенные', 'спайдерверс'], year: 2018, genres: ['Мультфильм', 'Фантастика', 'Боевик'], extraHint: 'Комиксная анимация · Майлз Моралес и столкновение измерений' },
  { id: 'mov-ice-age', category: 'movies', titleRu: 'Ледниковый период', titleEn: 'Ice Age', aliases: ['ледниковый'], year: 2002, genres: ['Мультфильм', 'Комедия', 'Приключения'], extraHint: 'Мамонт, ленивец, саблезубый тигр и белка с жёлудем' },
  { id: 'mov-madagascar', category: 'movies', titleRu: 'Мадагаскар', titleEn: 'Madagascar', aliases: ['мадагаскар 2005'], year: 2005, genres: ['Мультфильм', 'Комедия', 'Приключения'], extraHint: 'DreamWorks · Побег из зоопарка Нью-Йорка и «Улыбаемся и машем»' },
  { id: 'mov-up', category: 'movies', titleRu: 'Вверх', titleEn: 'Up', aliases: ['вверх 2009'], year: 2009, genres: ['Мультфильм', 'Приключения', 'Драма'], extraHint: 'Pixar · Дом на тысячах воздушных шаров летит к Райскому водопаду' },
  { id: 'mov-twilight', category: 'movies', titleRu: 'Сумерки', titleEn: 'Twilight', aliases: ['сумерки 2008'], year: 2008, genres: ['Фэнтези', 'Мелодрама', 'Драма'], extraHint: 'Дождливый Форкс, блестящие вампиры и оборотни' },
  { id: 'mov-hunger-games', category: 'movies', titleRu: 'Голодные игры', titleEn: 'The Hunger Games', aliases: ['ги', 'сойка пересмешница'], year: 2012, genres: ['Фантастика', 'Приключения', 'Триллер'], extraHint: 'Дистрикт 12, Капитолий и арена на выживание' },
  { id: 'mov-ivan-vasilievich', category: 'movies', titleRu: 'Иван Васильевич меняет профессию', titleEn: 'Ivan Vasilievich Changes Profession', aliases: ['иван васильевич'], year: 1973, genres: ['Комедия', 'Фантастика'], extraHint: 'Леонид Гайдай · Машина времени в московской квартире и царь' },
  { id: 'mov-operation-y', category: 'movies', titleRu: 'Операция «Ы»', titleEn: 'Operation Y', aliases: ['операция ы', 'операция ы и другие приключения шурика'], year: 1965, genres: ['Комедия'], extraHint: 'Леонид Гайдай · Шурик, стройка, экзамен и знаменитая троица' },
  { id: 'mov-diamond-arm', category: 'movies', titleRu: 'Бриллиантовая рука', titleEn: 'The Diamond Arm', aliases: ['брилиантовая рука'], year: 1968, genres: ['Комедия', 'Криминал'], extraHint: 'Леонид Гайдай · «Чёрт побери!» и контрабанда в гипсе' },
  { id: 'mov-caucasian', category: 'movies', titleRu: 'Кавказская пленница', titleEn: 'Kidnapping, Caucasian Style', aliases: ['кавказская пленница или новые приключения шурика'], year: 1967, genres: ['Комедия', 'Приключения'], extraHint: 'Леонид Гайдай · Комсомолка, спортсменка и похищение в горах' },
  { id: 'mov-zhmurki', category: 'movies', titleRu: 'Жмурки', titleEn: "Dead Man's Bluff", aliases: ['жмурки 2005'], year: 2005, genres: ['Криминал', 'Комедия'], extraHint: 'Алексей Балабанов · Лихие 90-е в Нижнем Новгороде и красный чемодан' },
  { id: 'mov-bumer', category: 'movies', titleRu: 'Бумер', titleEn: 'Bumer', aliases: ['бумер 2003'], year: 2003, genres: ['Криминал', 'Драма'], extraHint: 'Чёрный BMW 750iL и самый узнаваемый рингтон 2000-х' },
  { id: 'mov-night-watch', category: 'movies', titleRu: 'Ночной дозор', titleEn: 'Night Watch', aliases: ['дозор'], year: 2004, genres: ['Фэнтези', 'Боевик', 'Триллер'], extraHint: 'Тимур Бекмамбетов · Сумрак в Москве и «Всем выйти из сумрака!»' },
  { id: 'mov-master-margarita', category: 'movies', titleRu: 'Мастер и Маргарита', titleEn: 'The Master and Margarita', aliases: ['мастер и маргарита 2024'], year: 2024, genres: ['Фэнтези', 'Драма', 'Мелодрама'], extraHint: 'Футуристическая Москва 30-х, Воланд и рукописи, которые не горят' },
  { id: 'mov-green-book', category: 'movies', titleRu: 'Зелёная книга', titleEn: 'Green Book', aliases: ['зеленая книга'], year: 2018, genres: ['Биография', 'Комедия', 'Драма'], extraHint: 'Пианист и вышибала в концертном туре по Югу США' },
  { id: 'mov-social-network', category: 'movies', titleRu: 'Социальная сеть', titleEn: 'The Social Network', aliases: ['соцсеть'], year: 2010, genres: ['Биография', 'Драма'], extraHint: 'Дэвид Финчер · Общежитие Гарварда и рождение крупнейшей соцсети' },
];

const CURATED_SERIES: readonly CuratedTitleEntry[] = [
  { id: 'ser-breaking-bad', category: 'series', titleRu: 'Во все тяжкие', titleEn: 'Breaking Bad', aliases: ['бб', 'bb', 'во все тяжкие'], year: 2008, genres: ['Криминал', 'Драма', 'Триллер'], extraHint: 'AMC · Учитель химии из Альбукерке и дом на колёсах в пустыне' },
  { id: 'ser-got', category: 'series', titleRu: 'Игра престолов', titleEn: 'Game of Thrones', aliases: ['ип', 'got', 'игры престолов'], year: 2011, genres: ['Фэнтези', 'Драма', 'Приключения'], extraHint: 'HBO · Железный трон Вестероса и «Зима близко»' },
  { id: 'ser-stranger-things', category: 'series', titleRu: 'Очень странные дела', titleEn: 'Stranger Things', aliases: ['осд', 'st'], year: 2016, genres: ['Фантастика', 'Хоррор', 'Детектив'], extraHint: 'Netflix · Городок Хоукинс 80-х, Изнанка и Демогоргон' },
  { id: 'ser-sherlock', category: 'series', titleRu: 'Шерлок', titleEn: 'Sherlock', aliases: ['шерлок холмс', 'шерлок bbc'], year: 2010, genres: ['Детектив', 'Криминал', 'Драма'], extraHint: 'BBC · Бейкер-стрит 221Б в современном Лондоне и чертоги разума' },
  { id: 'ser-the-boys', category: 'series', titleRu: 'Пацаны', titleEn: 'The Boys', aliases: ['бойз', 'the boys'], year: 2019, genres: ['Боевик', 'Фантастика', 'Комедия'], extraHint: 'Prime Video · Корпорация Vought, «Семёрка» и отряд мстителей' },
  { id: 'ser-squid-game', category: 'series', titleRu: 'Игра в кальмара', titleEn: 'Squid Game', aliases: ['кальмар'], year: 2021, genres: ['Триллер', 'Драма'], extraHint: 'Netflix · 456 участников в зелёных костюмах и гигантская кукла' },
  { id: 'ser-arcane', category: 'series', titleRu: 'Аркейн', titleEn: 'Arcane', aliases: ['аркейн лига легенд'], year: 2021, genres: ['Мультсериал', 'Фэнтези', 'Экшен'], extraHint: 'Fortiche / Netflix · Пилтовер против Зауна и хекстековые кристаллы' },
  { id: 'ser-rick-morty', category: 'series', titleRu: 'Рик и Морти', titleEn: 'Rick and Morty', aliases: ['рик морти'], year: 2013, genres: ['Мультсериал', 'Фантастика', 'Комедия'], extraHint: 'Adult Swim · Портальная пушка и безумные миры деда с внуком' },
  { id: 'ser-witcher', category: 'series', titleRu: 'Ведьмак', titleEn: 'The Witcher', aliases: ['ведьмак netflix'], year: 2019, genres: ['Фэнтези', 'Приключения', 'Боевик'], extraHint: 'Netflix · «Чеканная монета», два меча и Право Неожиданности' },
  { id: 'ser-the-office', category: 'series', titleRu: 'Офис', titleEn: 'The Office', aliases: ['офис сша'], year: 2005, genres: ['Комедия'], extraHint: 'NBC · Бумажная компания Dunder Mifflin в Скрантоне' },
  { id: 'ser-friends', category: 'series', titleRu: 'Друзья', titleEn: 'Friends', aliases: ['друзья сериал'], year: 1994, genres: ['Комедия', 'Мелодрама'], extraHint: 'NBC · Оранжевый диван в кофейне Central Perk в Нью-Йорке' },
  { id: 'ser-chernobyl', category: 'series', titleRu: 'Чернобыль', titleEn: 'Chernobyl', aliases: ['чернобыль hbo'], year: 2019, genres: ['Драма', 'История', 'Триллер'], extraHint: 'HBO · Апрель 1986 года, Припять и «3,6 рентген»' },
  { id: 'ser-peaky-blinders', category: 'series', titleRu: 'Острые козырьки', titleEn: 'Peaky Blinders', aliases: ['козырьки', 'шелби'], year: 2013, genres: ['Криминал', 'Драма'], extraHint: 'BBC · Бирмингем 1920-х и банда семьи Шелби в кепках' },
  { id: 'ser-mandalorian', category: 'series', titleRu: 'Мандалорец', titleEn: 'The Mandalorian', aliases: ['мандо', 'малыш йода'], year: 2019, genres: ['Фантастика', 'Боевик', 'Приключения'], extraHint: 'Disney+ · Бескаровая броня, Грогу и «Таков путь»' },
  { id: 'ser-money-heist', category: 'series', titleRu: 'Бумажный дом', titleEn: 'Money Heist', aliases: ['la casa de papel', 'дом из бумаги'], year: 2017, genres: ['Криминал', 'Триллер', 'Боевик'], extraHint: 'Netflix · Маски Дали, красные комбинезоны и «Белла Чао»' },
  { id: 'ser-slovo-patsana', category: 'series', titleRu: 'Слово пацана', titleEn: 'Slovo patsana', aliases: ['слово пацана кровь на асфальте', 'кровь на асфальте'], year: 2023, genres: ['Криминал', 'Драма'], extraHint: 'Казань конца 80-х · Уличные группировки и «Пацаны не извиняются»' },
  { id: 'ser-cybervillage', category: 'series', titleRu: 'Кибердеревня', titleEn: 'Cybervillage', aliases: ['кибер деревня'], year: 2023, genres: ['Фантастика', 'Комедия'], extraHint: 'Кинопоиск · Русский фермер Николай на марсианской киберферме' },
  { id: 'ser-brigada', category: 'series', titleRu: 'Бригада', titleEn: 'Brigada', aliases: ['бригада 2002'], year: 2002, genres: ['Криминал', 'Драма', 'Боевик'], extraHint: 'Четверо друзей детства и легендарная клятва 1989 года' },
  { id: 'ser-bcs', category: 'series', titleRu: 'Лучше звоните Солу', titleEn: 'Better Call Saul', aliases: ['бкс', 'bcs', 'сол гудман'], year: 2015, genres: ['Криминал', 'Драма'], extraHint: 'AMC · Приквел про адвоката Джимми Макгилла в Альбукерке' },
  { id: 'ser-sopranos', category: 'series', titleRu: 'Клан Сопрано', titleEn: 'The Sopranos', aliases: ['сопрано'], year: 1999, genres: ['Криминал', 'Драма'], extraHint: 'HBO · Босс мафии Нью-Джерси ходит к психотерапевту' },
  { id: 'ser-true-detective', category: 'series', titleRu: 'Настоящий детектив', titleEn: 'True Detective', aliases: ['настоящий детектив 1'], year: 2014, genres: ['Детектив', 'Криминал', 'Триллер'], extraHint: 'HBO · Мрачное расследование в Луизиане и «Жёлтый король»' },
  { id: 'ser-dark', category: 'series', titleRu: 'Тьма', titleEn: 'Dark', aliases: ['тьма netflix'], year: 2017, genres: ['Фантастика', 'Триллер', 'Детектив'], extraHint: 'Netflix · Немецкий городок Винден, пещера и цикл 33 года' },
  { id: 'ser-black-mirror', category: 'series', titleRu: 'Чёрное зеркало', titleEn: 'Black Mirror', aliases: ['черное зеркало'], year: 2011, genres: ['Фантастика', 'Триллер', 'Драма'], extraHint: 'Антология о тёмной стороне технологий ближайшего будущего' },
  { id: 'ser-house', category: 'series', titleRu: 'Доктор Хаус', titleEn: 'House', aliases: ['хаус', 'house md'], year: 2004, genres: ['Драма', 'Детектив'], extraHint: 'Гениальный диагност с тростью, «Все врут» и никогда не волчанка' },
  { id: 'ser-lost', category: 'series', titleRu: 'Остаться в живых', titleEn: 'Lost', aliases: ['лост', '4 8 15 16 23 42'], year: 2004, genres: ['Приключения', 'Фантастика', 'Детектив'], extraHint: 'Рейс Oceanic 815, загадочный остров и бункер с кнопкой' },
  { id: 'ser-supernatural', category: 'series', titleRu: 'Сверхъестественное', titleEn: 'Supernatural', aliases: ['спн', 'spn', 'винчестеры'], year: 2005, genres: ['Фэнтези', 'Хоррор', 'Детектив'], extraHint: 'Два брата, чёрная Impala 1967 года и охота на нечисть' },
  { id: 'ser-twd', category: 'series', titleRu: 'Ходячие мертвецы', titleEn: 'The Walking Dead', aliases: ['хм', 'twd', 'ходячие'], year: 2010, genres: ['Хоррор', 'Драма', 'Триллер'], extraHint: 'AMC · Шериф просыпается в больнице посреди зомби-апокалипсиса' },
  { id: 'ser-vikings', category: 'series', titleRu: 'Викинги', titleEn: 'Vikings', aliases: ['викинги 2013'], year: 2013, genres: ['История', 'Боевик', 'Драма'], extraHint: 'Каттегат, драккары и походы Рагнара Лодброка на запад' },
  { id: 'ser-prison-break', category: 'series', titleRu: 'Побег', titleEn: 'Prison Break', aliases: ['побег из тюрьмы'], year: 2005, genres: ['Триллер', 'Боевик', 'Криминал'], extraHint: 'Инженер набивает план тюрьмы «Фокс Ривер» на всём теле' },
  { id: 'ser-dexter', category: 'series', titleRu: 'Декстер', titleEn: 'Dexter', aliases: ['декстер 2006'], year: 2006, genres: ['Криминал', 'Триллер', 'Драма'], extraHint: 'Эксперт по брызгам крови в Майами с двойной жизнью' },
  { id: 'ser-mr-robot', category: 'series', titleRu: 'Мистер Робот', titleEn: 'Mr. Robot', aliases: ['мр робот', 'mr robot'], year: 2015, genres: ['Триллер', 'Драма', 'Криминал'], extraHint: 'Хакер в чёрном худи, общество fsociety и корпорация E Corp' },
  { id: 'ser-wednesday', category: 'series', titleRu: 'Уэнсдэй', titleEn: 'Wednesday', aliases: ['уэнздей', 'венсдей', 'венздей'], year: 2022, genres: ['Фэнтези', 'Детектив', 'Комедия'], extraHint: 'Тим Бёртон · Академия «Невермор», Вещь и готический танец' },
  { id: 'ser-tlou', category: 'series', titleRu: 'Одни из нас', titleEn: 'The Last of Us', aliases: ['тлоу', 'tlou', 'ласт оф ас'], year: 2023, genres: ['Драма', 'Хоррор', 'Фантастика'], extraHint: 'HBO · Эпидемия кордицепса и путешествие через руины США' },
  { id: 'ser-hotd', category: 'series', titleRu: 'Дом Дракона', titleEn: 'House of the Dragon', aliases: ['хотд', 'hotd'], year: 2022, genres: ['Фэнтези', 'Драма'], extraHint: 'HBO · Гражданская война Таргариенов за 200 лет до событий основного эпоса' },
  { id: 'ser-fallout', category: 'series', titleRu: 'Фоллаут', titleEn: 'Fallout', aliases: ['фолаут', 'fallout 2024'], year: 2024, genres: ['Фантастика', 'Приключения', 'Боевик'], extraHint: 'Prime Video · Убежище 33, Пип-Бой и выжженная пустошь' },
  { id: 'ser-shogun', category: 'series', titleRu: 'Сёгун', titleEn: 'Shogun', aliases: ['сегун', 'сёгун 2024'], year: 2024, genres: ['История', 'Драма', 'Военный'], extraHint: 'FX · Феодальная Япония 1600 года и английский штурман' },
  { id: 'ser-severance', category: 'series', titleRu: 'Разделение', titleEn: 'Severance', aliases: ['разделение apple'], year: 2022, genres: ['Фантастика', 'Триллер', 'Детектив'], extraHint: 'Apple TV+ · Корпорация Lumon и хирургическое разделение памяти' },
  { id: 'ser-succession', category: 'series', titleRu: 'Наследники', titleEn: 'Succession', aliases: ['наследники hbo'], year: 2018, genres: ['Драма', 'Комедия'], extraHint: 'HBO · Борьба детей за медиаимперию Waystar Royco' },
  { id: 'ser-gravity-falls', category: 'series', titleRu: 'Гравити Фолз', titleEn: 'Gravity Falls', aliases: ['гф', 'хижина чудес'], year: 2012, genres: ['Мультсериал', 'Детектив', 'Комедия'], extraHint: 'Дневник № 3, Хижина Чудес и одноглазый жёлтый треугольник' },
  { id: 'ser-adventure-time', category: 'series', titleRu: 'Время приключений', titleEn: 'Adventure Time', aliases: ['вп', 'финн и джейк'], year: 2010, genres: ['Мультсериал', 'Фэнтези', 'Приключения'], extraHint: 'Земли Ууу · Мальчик в белой шапке и растягивающийся пёс' },
  { id: 'ser-simpsons', category: 'series', titleRu: 'Симпсоны', titleEn: 'The Simpsons', aliases: ['симпсоны мультсериал'], year: 1989, genres: ['Мультсериал', 'Комедия'], extraHint: 'Спрингфилд, АЭС, розовый пончик и «Д’оу!»' },
  { id: 'ser-south-park', category: 'series', titleRu: 'Южный Парк', titleEn: 'South Park', aliases: ['саус парк', 'саут парк'], year: 1997, genres: ['Мультсериал', 'Комедия'], extraHint: 'Четверо четвероклассников из Колорадо и бумажная сатира' },
  { id: 'ser-futurama', category: 'series', titleRu: 'Футурама', titleEn: 'Futurama', aliases: ['футурама 1999'], year: 1999, genres: ['Мультсериал', 'Фантастика', 'Комедия'], extraHint: 'Межпланетный экспресс в 3000 году и робот-сгибальщик' },
  { id: 'ser-avatar-aang', category: 'series', titleRu: 'Аватар: Легенда об Аанге', titleEn: 'Avatar: The Last Airbender', aliases: ['легенда об аанге', 'аанг', 'аватар аанг'], year: 2005, genres: ['Мультсериал', 'Фэнтези', 'Приключения'], extraHint: 'Четыре народа стихий и последний маг воздуха из айсберга' },
  { id: 'ser-invincible', category: 'series', titleRu: 'Неуязвимый', titleEn: 'Invincible', aliases: ['омнимен'], year: 2021, genres: ['Мультсериал', 'Боевик', 'Фантастика'], extraHint: 'Prime Video · Жёсткая супергероика, Вильтрум и «Думай, Марк!»' },
  { id: 'ser-bojack', category: 'series', titleRu: 'Конь БоДжек', titleEn: 'BoJack Horseman', aliases: ['боджек', 'конь бо джек'], year: 2014, genres: ['Мультсериал', 'Драма', 'Комедия'], extraHint: 'Netflix · Забытая звезда ситкома 90-х в Голливуде' },
  { id: 'ser-tbbt', category: 'series', titleRu: 'Теория большого взрыва', titleEn: 'The Big Bang Theory', aliases: ['тбв', 'tbbt'], year: 2007, genres: ['Комедия', 'Мелодрама'], extraHint: 'Четверо физиков из Пасадены, комиксы и «Бугагашенька!»' },
  { id: 'ser-himym', category: 'series', titleRu: 'Как я встретил вашу маму', titleEn: 'How I Met Your Mother', aliases: ['кяввм', 'himym'], year: 2005, genres: ['Комедия', 'Мелодрама'], extraHint: 'Бар «Макларенс», жёлтый зонтик и «Леген... подожди... дарно!»' },
  { id: 'ser-scrubs', category: 'series', titleRu: 'Клиника', titleEn: 'Scrubs', aliases: ['клиника сериал'], year: 2001, genres: ['Комедия', 'Драма'], extraHint: 'Больница «Святое Сердце», мечты интернов и Уборщик' },
  { id: 'ser-shameless', category: 'series', titleRu: 'Бесстыжие', titleEn: 'Shameless', aliases: ['бесстыдники'], year: 2011, genres: ['Комедия', 'Драма'], extraHint: 'Безумное семейство Галлагеров с окраины Чикаго' },
  { id: 'ser-kuhnya', category: 'series', titleRu: 'Кухня', titleEn: 'Kitchen', aliases: ['кухня стс'], year: 2012, genres: ['Комедия'], extraHint: 'Московский ресторан французской кухни «Клод Моне» и шеф-повар' },
  { id: 'ser-interny', category: 'series', titleRu: 'Интерны', titleEn: 'Interns', aliases: ['интерны тнт'], year: 2010, genres: ['Комедия'], extraHint: 'Саркастичный зав. терапией и четверо неудачливых молодых врачей' },
  { id: 'ser-vampiry', category: 'series', titleRu: 'Вампиры средней полосы', titleEn: 'Vampires of Midland', aliases: ['вампиры смоленск'], year: 2021, genres: ['Фэнтези', 'Комедия', 'Детектив'], extraHint: 'Древняя семья мирных вампиров живёт в современном Смоленске' },
  { id: 'ser-topi', category: 'series', titleRu: 'Топи', titleEn: 'Topi', aliases: ['топи 2021'], year: 2021, genres: ['Триллер', 'Мистика', 'Драма'], extraHint: 'Пятеро москвичей едут в загадочный монастырь в глухой деревне' },
  { id: 'ser-kish', category: 'series', titleRu: 'Король и Шут', titleEn: 'Korol i Shut', aliases: ['киш', 'король и шут сериал'], year: 2023, genres: ['Биография', 'Фэнтези', 'Музыка'], extraHint: 'Панк-сказка про легендарную питерскую рок-группу и мир их песен' },
  { id: 'ser-rublevka', category: 'series', titleRu: 'Полицейский с Рублёвки', titleEn: 'Policeman from Rublyovka', aliases: ['полицейский с рублевки'], year: 2016, genres: ['Комедия', 'Криминал'], extraHint: 'Отдел полиции «Барвиха-Северное» и бесконечные перепалки с начальником' },
  { id: 'ser-hannibal', category: 'series', titleRu: 'Ганнибал', titleEn: 'Hannibal', aliases: ['ганнибал сериал'], year: 2013, genres: ['Триллер', 'Криминал', 'Драма'], extraHint: 'Эстетика высокой кухни и профайлер ФБР с эмпатией' },
  { id: 'ser-fargo', category: 'series', titleRu: 'Фарго', titleEn: 'Fargo', aliases: ['фарго сериал'], year: 2014, genres: ['Криминал', 'Триллер', 'Комедия'], extraHint: 'Заснеженная Миннесота и абсурдная цепочка преступлений' },
  { id: 'ser-westworld', category: 'series', titleRu: 'Мир Дикого Запада', titleEn: 'Westworld', aliases: ['вестворлд'], year: 2016, genres: ['Фантастика', 'Вестерн', 'Триллер'], extraHint: 'HBO · Парк развлечений с андроидами, которые начинают помнить' },
  { id: 'ser-ted-lasso', category: 'series', titleRu: 'Тед Лассо', titleEn: 'Ted Lasso', aliases: ['лассо'], year: 2020, genres: ['Комедия', 'Спорт', 'Драма'], extraHint: 'Apple TV+ · Тренер по американскому футболу возглавляет клуб АПЛ и верит в «BELIEVE»' },
];

// ═══════════════════════════════════════════════════════════════════════════
// 5. LIVE SOURCES: ANILIST + ANILIBRIA (ANIME), FILM-GRAB (MOVIES), MYSHOWS (SERIES)
// ═══════════════════════════════════════════════════════════════════════════

interface AniListRawMedia {
  id?: number;
  title?: { romaji?: string | null; english?: string | null };
  startDate?: { year?: number | null };
  genres?: string[];
  studios?: { nodes?: Array<{ name?: string | null }> };
  streamingEpisodes?: Array<{ title?: string | null; thumbnail?: string | null }>;
}

interface AniListGraphQLResponse {
  data?: {
    Page?: {
      media?: AniListRawMedia[];
    };
  };
}

interface AniLibriaRawRelease {
  id?: number;
  name?: { main?: string | null; english?: string | null; alternative?: string | null };
  year?: number | null;
  episodes_total?: number | null;
  genres?: Array<{ name?: string | null }>;
}

interface AniLibriaListResponse {
  data?: AniLibriaRawRelease[];
}

interface AniLibriaDetailResponse {
  id?: number;
  episodes?: Array<{
    ordinal?: number | null;
    preview?: {
      src?: string | null;
      preview?: string | null;
      optimized?: { src?: string | null; preview?: string | null };
    } | null;
  }>;
}

interface FilmGrabPost {
  id?: number;
  slug?: string;
  link?: string;
  title?: { rendered?: string };
}

interface MyShowsSearchItem {
  id?: number;
  title?: string | null;
  titleOriginal?: string | null;
  year?: number | null;
}

interface MyShowsEpisodeItem {
  seasonNumber?: number | null;
  episodeNumber?: number | null;
  isSpecial?: boolean | null;
  image?: string | null;
}

interface MyShowsShowDetail {
  id?: number;
  episodes?: MyShowsEpisodeItem[] | null;
}

interface MyShowsRpcResponse<T> {
  result?: T | null;
}

const ANILIST_QUERY = `
query ($page: Int) {
  Page(page: $page, perPage: 50) {
    media(type: ANIME, sort: POPULARITY_DESC) {
      id
      title { romaji english }
      startDate { year }
      genres
      studios(isMain: true) { nodes { name } }
      streamingEpisodes { thumbnail }
    }
  }
}`;

let liveAnimeCache: {
  fetchedAtMs: number;
  anilistRecords: LiveAnimeRecord[];
  anilibriaReleases: AniLibriaCatalogRelease[];
  anilibriaEnToRu: Map<string, string>;
} | null = null;
let liveAnimeInFlight: Promise<void> | null = null;

const anilibriaDetailCache = new Map<number, { urls: readonly string[]; cachedAtMs: number }>();
const movieFrameCache = new Map<string, CachedFrameList>();
const seriesFrameCache = new Map<string, CachedFrameList>();

function isCleanAnimeFrameUrl(url: string): boolean {
  const trimmed = url.trim().replace(/ /g, '%20');
  if (!trimmed.startsWith('https://')) return false;
  if (BANNED_COVER_URL_RE.test(trimmed)) return false;
  return true;
}

function storeCachedFrameList(
  cache: Map<string, CachedFrameList>,
  key: string,
  urls: readonly string[],
): void {
  cache.delete(key);
  while (cache.size >= MAX_STILLS_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
  cache.set(key, { urls, cachedAtMs: Date.now() });
}

function readCachedFrameList(cache: Map<string, CachedFrameList>, key: string): readonly string[] | null {
  const cached = cache.get(key);
  if (!cached || Date.now() - cached.cachedAtMs >= STILLS_CACHE_TTL_MS) {
    return null;
  }
  // Refresh LRU
  cache.delete(key);
  cache.set(key, cached);
  return cached.urls;
}

function pickSpreadItems<T>(items: readonly T[], count: number): T[] {
  if (items.length <= count) return [...items];
  const out: T[] = [];
  const usedIdx = new Set<number>();
  const span = items.length - 1;
  // Spread from ~5% to ~94% so frame 1 is early/ambient and frame 6 is late/iconic
  const startFrac = items.length >= 10 ? 0.05 : 0;
  const endFrac = items.length >= 10 ? 0.94 : 1;
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0.5 : startFrac + ((endFrac - startFrac) * i) / (count - 1);
    let idx = Math.round(frac * span);
    while (usedIdx.has(idx) && idx < items.length - 1) idx += 1;
    while (usedIdx.has(idx) && idx > 0) idx -= 1;
    if (!usedIdx.has(idx)) {
      usedIdx.add(idx);
      out.push(items[idx]!);
    }
  }
  return out;
}

function dedupeHttpsUrls(urls: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of urls) {
    const u = raw.trim().replace(/ /g, '%20');
    if (!u.startsWith('https://')) continue;
    const key = u.split('?')[0] ?? u;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(u);
  }
  return out;
}

async function fetchJsonWithTimeout<T>(url: string, init: RequestInit = {}): Promise<T | null> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), API_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: ac.signal,
      headers: {
        ...FETCH_HEADERS,
        ...(init.headers as Record<string, string> | undefined),
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url: string, init: RequestInit = {}): Promise<string | null> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), API_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: ac.signal,
      headers: {
        ...FETCH_HEADERS,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        ...(init.headers as Record<string, string> | undefined),
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAniListPage(page: number): Promise<AniListRawMedia[]> {
  const data = await fetchJsonWithTimeout<AniListGraphQLResponse>('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ query: ANILIST_QUERY, variables: { page } }),
  });
  return data?.data?.Page?.media ?? [];
}

async function fetchAniLibriaCatalog(): Promise<AniLibriaCatalogRelease[]> {
  const data = await fetchJsonWithTimeout<AniLibriaListResponse>(
    'https://anilibria.top/api/v1/anime/catalog/releases?limit=50',
  );
  const rawList = data?.data ?? [];
  const out: AniLibriaCatalogRelease[] = [];
  for (const item of rawList) {
    if (typeof item.id !== 'number') continue;
    const ru = (item.name?.main ?? '').trim();
    const en = (item.name?.english ?? item.name?.alternative ?? ru).trim();
    if (!ru) continue;
    const genres = (item.genres ?? [])
      .map((g) => (g.name ?? '').trim())
      .filter(Boolean)
      .slice(0, 3);
    out.push({
      id: item.id,
      titleRu: ru,
      titleEn: en || ru,
      year: typeof item.year === 'number' && item.year > 1950 ? item.year : 2024,
      genres: genres.length > 0 ? genres : ['Аниме'],
      episodesTotal: typeof item.episodes_total === 'number' ? item.episodes_total : 0,
    });
  }
  return out;
}

async function fetchAniLibriaReleaseFrames(releaseId: number): Promise<readonly string[]> {
  const cached = anilibriaDetailCache.get(releaseId);
  if (cached && Date.now() - cached.cachedAtMs < ANIME_CACHE_TTL_MS) {
    return cached.urls;
  }
  const detail = await fetchJsonWithTimeout<AniLibriaDetailResponse>(
    `https://anilibria.top/api/v1/anime/releases/${releaseId}`,
  );
  const eps = (detail?.episodes ?? []).slice().sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0));
  const rawUrls: string[] = [];
  for (const ep of eps) {
    const path =
      ep.preview?.src ??
      ep.preview?.preview ??
      ep.preview?.optimized?.src ??
      ep.preview?.optimized?.preview ??
      '';
    if (!path) continue;
    const full = path.startsWith('https://')
      ? path
      : path.startsWith('/')
        ? `https://anilibria.top${path}`
        : '';
    if (full && isCleanAnimeFrameUrl(full)) rawUrls.push(full);
  }
  const unique = dedupeHttpsUrls(rawUrls).filter(isCleanAnimeFrameUrl);
  let picked: string[] = [];
  if (unique.length >= FRAMES_PER_ROUND) {
    const pool = unique.length >= 10 ? unique.slice(1) : unique;
    picked = pickSpreadItems(pool, FRAMES_PER_ROUND);
  }

  while (anilibriaDetailCache.size >= MAX_ANILIBRIA_DETAIL_CACHE) {
    const oldest = anilibriaDetailCache.keys().next().value;
    if (oldest === undefined) break;
    anilibriaDetailCache.delete(oldest);
  }
  anilibriaDetailCache.set(releaseId, { urls: picked, cachedAtMs: Date.now() });
  return picked;
}

function lookupAnimeRuDict(english: string, romaji: string): AnimeRuDictEntry | undefined {
  const keys = [
    normalizeFramedText(english),
    stripLeadingArticle(normalizeFramedText(english)),
    franchiseKeyFromTitle(english),
    normalizeFramedText(romaji),
    stripLeadingArticle(normalizeFramedText(romaji)),
    franchiseKeyFromTitle(romaji),
  ];
  for (const k of keys) {
    if (!k) continue;
    const hit = ANIME_RU_BY_KEY.get(k);
    if (hit) return hit;
  }
  // Named sequel fallback (e.g. "Tokyo Ghoul √A", "Noragami Aragoto", "Sword Art Online Alicization")
  for (const k of keys) {
    if (!k || k.length < 7) continue;
    for (const entry of ANIME_RU_DICT) {
      const enKey = stripLeadingArticle(normalizeFramedText(entry.titleEn.split(':')[0] ?? entry.titleEn));
      if (enKey.length >= 6 && k.startsWith(`${enKey} `)) return entry;
      if (entry.romaji) {
        const rmKey = stripLeadingArticle(normalizeFramedText(entry.romaji.split(':')[0] ?? entry.romaji));
        if (rmKey.length >= 6 && k.startsWith(`${rmKey} `)) return entry;
      }
    }
  }
  return undefined;
}

async function ensureLiveAnimeCache(): Promise<void> {
  if (liveAnimeCache && Date.now() - liveAnimeCache.fetchedAtMs < ANIME_CACHE_TTL_MS) {
    return;
  }
  if (liveAnimeInFlight) {
    await liveAnimeInFlight;
    return;
  }

  liveAnimeInFlight = (async () => {
    const [p1, p2, p3, anilibriaReleases] = await Promise.all([
      fetchAniListPage(1),
      fetchAniListPage(2),
      fetchAniListPage(3),
      fetchAniLibriaCatalog(),
    ]);

    const anilibriaEnToRu = new Map<string, string>();
    for (const rel of anilibriaReleases) {
      const k1 = normalizeFramedText(rel.titleEn);
      const k2 = franchiseKeyFromTitle(rel.titleEn);
      if (k1.length >= 3 && !anilibriaEnToRu.has(k1)) anilibriaEnToRu.set(k1, rel.titleRu);
      if (k2.length >= 3 && !anilibriaEnToRu.has(k2)) anilibriaEnToRu.set(k2, rel.titleRu);
    }

    // Group AniList results by franchise so sequels share frames and never duplicate in a match
    const byFranchise = new Map<
      string,
      {
        id: string;
        franchiseKey: string;
        titleRu: string;
        titleEn: string;
        aliases: Set<string>;
        year: number;
        genres: string[];
        extraHint: string;
        rawThumbUrls: string[];
      }
    >();

    for (const media of [...p1, ...p2, ...p3]) {
      const english = (media.title?.english ?? '').trim();
      const romaji = (media.title?.romaji ?? '').trim();
      const primaryEn = english || romaji;
      if (!primaryEn) continue;

      const thumbs = (media.streamingEpisodes ?? [])
        .map((ep) => (ep.thumbnail ?? '').trim())
        .filter(isCleanAnimeFrameUrl);

      if (thumbs.length === 0) continue;

      const dictHit = lookupAnimeRuDict(english, romaji);
      const fKey = dictHit ? dictHit.id : franchiseKeyFromTitle(primaryEn) || normalizeFramedText(primaryEn);
      const anilibriaRu =
        anilibriaEnToRu.get(normalizeFramedText(primaryEn)) ??
        anilibriaEnToRu.get(franchiseKeyFromTitle(primaryEn));

      const existing = byFranchise.get(fKey);
      if (existing) {
        for (const t of thumbs) existing.rawThumbUrls.push(t);
        if (english) existing.aliases.add(english);
        if (romaji) existing.aliases.add(romaji);
        const y = media.startDate?.year;
        if (typeof y === 'number' && y > 1950 && (existing.year === 0 || y < existing.year)) {
          existing.year = y;
        }
        continue;
      }

      const titleRu = dictHit?.titleRu ?? anilibriaRu ?? primaryEn;
      const titleEn = dictHit?.titleEn ?? primaryEn;
      const aliasSet = new Set<string>();
      if (dictHit) {
        for (const a of dictHit.aliases) aliasSet.add(a);
        if (dictHit.romaji) aliasSet.add(dictHit.romaji);
      }
      if (english) aliasSet.add(english);
      if (romaji) aliasSet.add(romaji);
      if (anilibriaRu) aliasSet.add(anilibriaRu);

      const genresRu = dictHit
        ? [...dictHit.genres]
        : (media.genres ?? [])
            .map((g) => ANILIST_GENRE_RU[g] ?? g)
            .filter(Boolean)
            .slice(0, 3);

      const studioName = media.studios?.nodes?.find((s) => s.name)?.name?.trim() ?? '';
      const extraHint =
        dictHit?.extraHint ??
        (studioName ? `Студия: ${studioName} · Аниме-сериал` : 'Популярное аниме из топа AniList');

      const year =
        dictHit?.year ??
        (typeof media.startDate?.year === 'number' && media.startDate.year > 1950 ? media.startDate.year : 2020);

      byFranchise.set(fKey, {
        id: dictHit?.id ?? `al-${media.id ?? fKey}`,
        franchiseKey: fKey,
        titleRu,
        titleEn,
        aliases: aliasSet,
        year,
        genres: genresRu.length > 0 ? genresRu : ['Аниме'],
        extraHint,
        rawThumbUrls: [...thumbs],
      });
    }

    const anilistRecords: LiveAnimeRecord[] = [];
    for (const grp of byFranchise.values()) {
      const uniqueThumbs = dedupeHttpsUrls(grp.rawThumbUrls).filter(isCleanAnimeFrameUrl);
      if (uniqueThumbs.length < FRAMES_PER_ROUND) continue;
      const pool = uniqueThumbs.length >= 10 ? uniqueThumbs.slice(1) : uniqueThumbs;
      const frames = pickSpreadItems(pool, FRAMES_PER_ROUND);
      if (frames.length < FRAMES_PER_ROUND) continue;
      anilistRecords.push({
        id: grp.id,
        franchiseKey: grp.franchiseKey,
        titleRu: grp.titleRu,
        titleEn: grp.titleEn,
        aliases: [...grp.aliases],
        year: grp.year,
        genres: grp.genres,
        extraHint: grp.extraHint,
        frameUrls: frames,
      });
    }

    if (anilistRecords.length > 0 || anilibriaReleases.length > 0) {
      liveAnimeCache = {
        fetchedAtMs: Date.now(),
        anilistRecords,
        anilibriaReleases,
        anilibriaEnToRu,
      };
    }
  })().finally(() => {
    liveAnimeInFlight = null;
  });

  await liveAnimeInFlight;
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    });
}

function stripDiacritics(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normLatinTitle(raw: string): string {
  return normalizeFramedText(stripDiacritics(raw).replace(/&/g, ' and '));
}

function toWpSlug(raw: string): string {
  return stripDiacritics(raw)
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function pickBestFilmGrabPost(posts: readonly FilmGrabPost[], entry: CuratedTitleEntry): FilmGrabPost | null {
  const targetFull = normLatinTitle(entry.titleEn);
  const targetNoArt = stripLeadingArticle(targetFull);
  if (!targetFull) return null;

  const allowFranchiseSubtitle =
    !entry.titleEn.includes(':') && targetFull.length >= 10 && targetFull.split(' ').length >= 2;
  const escapedEn = stripDiacritics(entry.titleEn)
    .replace(/&/g, '(?:&|and)')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const franchiseSubtitleRe = allowFranchiseSubtitle
    ? new RegExp(`^${escapedEn}\\s*(?::|\\s+[-–—]\\s+|\\s+and\\s+the\\s+)`, 'i')
    : null;

  let bestPost: FilmGrabPost | null = null;
  let bestScore = -1;
  let bestLinkDate = '';

  for (const post of posts) {
    const link = (post.link ?? '').trim();
    if (!link.startsWith('https://film-grab.com/')) continue;
    const decoded = decodeHtmlEntities(post.title?.rendered ?? '').trim();
    if (!decoded) continue;

    const ym = /\(\s*((?:19|20)\d{2})\s*\)\s*$/.exec(decoded);
    const postYear = ym ? Number(ym[1]) : null;
    if (postYear !== null && Math.abs(postYear - entry.year) > 1) {
      continue;
    }

    const titleNoYear = ym ? decoded.slice(0, ym.index).trim() : decoded;
    const postNorm = normLatinTitle(titleNoYear);
    const postNoArt = stripLeadingArticle(postNorm);
    const linkDate = /\/(\d{4}\/\d{2}\/\d{2})\//.exec(link)?.[1] ?? '9999/99/99';

    let score = 0;
    if (postNorm === targetFull || (targetNoArt.length >= 2 && postNoArt === targetNoArt)) {
      score = 1000;
      if (postNorm === targetFull) score += 20;
      if (postYear !== null && Math.abs(postYear - entry.year) <= 1) score += 200;
    } else if (franchiseSubtitleRe && franchiseSubtitleRe.test(stripDiacritics(titleNoYear))) {
      score = 400;
      if (/(?:fellowship|philosopher|sorcerer|curse of the black pearl|a new hope|part 1|part one)/i.test(titleNoYear)) {
        score += 80;
      }
    }

    if (score <= 0) continue;

    const betterScore = score > bestScore;
    // For equal franchise-subtitle score, prefer earliest posted film (usually film #1 in a saga)
    const betterTie = score === bestScore && score < 1000 && linkDate < bestLinkDate;
    if (betterScore || betterTie) {
      bestScore = score;
      bestPost = post;
      bestLinkDate = linkDate;
    }
  }

  return bestPost;
}

function extractFilmGrabGalleryUrls(html: string): string[] {
  const matches = html.match(FILMGRAB_GALLERY_RE) ?? [];
  const cleaned: string[] = [];
  for (const raw of matches) {
    if (FILMGRAB_EXCLUDED_URL_RE.test(raw) || BANNED_COVER_URL_RE.test(raw)) continue;
    cleaned.push(raw.trim().replace(/ /g, '%20'));
  }
  return dedupeHttpsUrls(cleaned);
}

async function resolveFilmGrabMovieFrames(entry: CuratedTitleEntry): Promise<readonly string[]> {
  const cached = readCachedFrameList(movieFrameCache, entry.id);
  if (cached !== null) return cached;

  const baseSlug = toWpSlug(entry.titleEn);
  const noArtSlug = toWpSlug(entry.titleEn.replace(LEADING_ARTICLE_RE, ''));
  const slugCandidates = [
    ...(baseSlug ? [`${baseSlug}-${entry.year}`, baseSlug] : []),
    ...(noArtSlug && noArtSlug !== baseSlug ? [noArtSlug] : []),
  ];

  let bestPost: FilmGrabPost | null = null;

  if (slugCandidates.length > 0) {
    const slugPosts = await fetchJsonWithTimeout<FilmGrabPost[]>(
      `https://film-grab.com/wp-json/wp/v2/posts?slug=${encodeURIComponent(slugCandidates.join(','))}&_fields=id,slug,link,title`,
    );
    if (Array.isArray(slugPosts) && slugPosts.length > 0) {
      bestPost = pickBestFilmGrabPost(slugPosts, entry);
    }
  }

  if (!bestPost) {
    const searchPosts = await fetchJsonWithTimeout<FilmGrabPost[]>(
      `https://film-grab.com/wp-json/wp/v2/posts?search=${encodeURIComponent(entry.titleEn)}&search_columns=post_title&per_page=15&_fields=id,slug,link,title`,
    );
    if (Array.isArray(searchPosts) && searchPosts.length > 0) {
      bestPost = pickBestFilmGrabPost(searchPosts, entry);
    }
  }

  if (!bestPost) {
    const asciiTitle = stripDiacritics(entry.titleEn);
    const broadPosts = await fetchJsonWithTimeout<FilmGrabPost[]>(
      `https://film-grab.com/wp-json/wp/v2/posts?search=${encodeURIComponent(asciiTitle)}&per_page=10&_fields=id,slug,link,title`,
    );
    if (Array.isArray(broadPosts) && broadPosts.length > 0) {
      bestPost = pickBestFilmGrabPost(broadPosts, entry);
    }
  }

  const postLink = bestPost?.link?.trim() ?? '';
  if (!postLink) {
    storeCachedFrameList(movieFrameCache, entry.id, []);
    return [];
  }

  const html = await fetchTextWithTimeout(postLink);
  if (!html) {
    storeCachedFrameList(movieFrameCache, entry.id, []);
    return [];
  }

  const uniq = extractFilmGrabGalleryUrls(html);
  // Anti-title-card rule: Film-Grab frames are chronological (01..65); trim opening titles & end credits.
  const middle =
    uniq.length >= 14
      ? uniq.slice(4, -4)
      : uniq.length >= 10
        ? uniq.slice(2, -2)
        : uniq;

  if (middle.length < FRAMES_PER_ROUND) {
    storeCachedFrameList(movieFrameCache, entry.id, []);
    return [];
  }

  const selected = pickSpreadItems(middle, FRAMES_PER_ROUND);
  storeCachedFrameList(movieFrameCache, entry.id, selected);
  return selected;
}

async function myShowsRpc<T>(
  method: string,
  params: Record<string, unknown>,
  id: number,
): Promise<T | null> {
  const resp = await fetchJsonWithTimeout<MyShowsRpcResponse<T>>('https://api.myshows.me/v2/rpc/', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method, params, id }),
  });
  return resp?.result ?? null;
}

const MYSHOWS_SPINOFF_RE =
  /(?:мини\s*эпизод|minisodes|bridging\s+the\s+rift|making\s+of|behind\s+the\s+scenes|война\s+за\s+отель|корея|\bkorea\b)/i;

function pickBestMyShowsMatch(
  items: readonly MyShowsSearchItem[],
  entry: CuratedTitleEntry,
): { show: MyShowsSearchItem; score: number } | null {
  const ruNorm = normalizeFramedText(entry.titleRu);
  const enNorm = normalizeFramedText(entry.titleEn);
  const enNoArt = stripLeadingArticle(enNorm);
  const aliasNorms = new Set(entry.aliases.map((a) => normalizeFramedText(a)).filter((a) => a.length >= 4));

  let best: { show: MyShowsSearchItem; score: number } | null = null;

  for (let idx = 0; idx < items.length; idx++) {
    const show = items[idx]!;
    if (typeof show.id !== 'number' || show.id <= 0) continue;

    const sRu = normalizeFramedText(show.title ?? '');
    const sOrig = normalizeFramedText(show.titleOriginal ?? '');
    const sOrigNoArt = stripLeadingArticle(sOrig);
    if (!sRu && !sOrig) continue;

    let score = 0;
    if (
      (ruNorm && sRu === ruNorm) ||
      (enNorm && sOrig === enNorm) ||
      (enNoArt.length >= 3 && sOrigNoArt === enNoArt)
    ) {
      score = 1000;
    } else if ((sRu && aliasNorms.has(sRu)) || (sOrig && aliasNorms.has(sOrig))) {
      score = 920;
    } else if (ruNorm.length >= 4 && sRu.startsWith(`${ruNorm} `)) {
      const extra = sRu.length - ruNorm.length;
      score = 780 - Math.min(140, extra * 3);
    } else if (enNorm.length >= 4 && sOrig.startsWith(`${enNorm} `)) {
      const extra = sOrig.length - enNorm.length;
      score = 780 - Math.min(140, extra * 3);
    }

    if (score <= 0) continue;

    if (MYSHOWS_SPINOFF_RE.test(sRu) || MYSHOWS_SPINOFF_RE.test(sOrig)) {
      score -= 220;
    }

    if (typeof show.year === 'number' && show.year > 1950 && entry.year > 1950) {
      const diff = Math.abs(show.year - entry.year);
      if (diff === 0) score += 200;
      else if (diff === 1) score += 120;
      else if (diff <= 3) score += 30;
      else if (diff >= 5) score -= 180;
    }

    // Small popularity tie-breaker (MyShows orders more popular matches earlier)
    score -= Math.min(20, idx);

    if (score >= 650 && (!best || score > best.score)) {
      best = { show, score };
    }
  }

  return best;
}

async function resolveMyShowsSeriesFrames(entry: CuratedTitleEntry): Promise<readonly string[]> {
  const cached = readCachedFrameList(seriesFrameCache, entry.id);
  if (cached !== null) return cached;

  const firstQuery = (entry.titleEn || entry.titleRu).trim();
  const secondQuery = entry.titleRu.trim();
  const combinedItems: MyShowsSearchItem[] = [];

  if (firstQuery) {
    const res1 = await myShowsRpc<MyShowsSearchItem[]>('shows.Search', { query: firstQuery }, 1);
    if (Array.isArray(res1)) combinedItems.push(...res1);
  }

  let match = pickBestMyShowsMatch(combinedItems, entry);

  if (
    (!match || match.score < 950) &&
    secondQuery &&
    normalizeFramedText(secondQuery) !== normalizeFramedText(firstQuery)
  ) {
    const res2 = await myShowsRpc<MyShowsSearchItem[]>('shows.Search', { query: secondQuery }, 1);
    if (Array.isArray(res2) && res2.length > 0) {
      const seenIds = new Set(combinedItems.map((s) => s.id));
      for (const s of res2) {
        if (!seenIds.has(s.id)) combinedItems.push(s);
      }
      match = pickBestMyShowsMatch(combinedItems, entry);
    }
  }

  const showId = match?.show.id;
  if (typeof showId !== 'number' || showId <= 0) {
    storeCachedFrameList(seriesFrameCache, entry.id, []);
    return [];
  }

  const detail = await myShowsRpc<MyShowsShowDetail>(
    'shows.GetById',
    { showId, withEpisodes: true },
    2,
  );
  const rawEpisodes = Array.isArray(detail?.episodes) ? detail.episodes : [];

  const validEpisodes = rawEpisodes.filter(
    (ep) =>
      typeof ep.image === 'string' &&
      ep.image.startsWith('https://') &&
      ep.image.includes('/episodes/') &&
      !BANNED_COVER_URL_RE.test(ep.image),
  );

  const regularEpisodes = validEpisodes.filter(
    (ep) => !ep.isSpecial && (ep.seasonNumber ?? 0) > 0 && (ep.episodeNumber ?? 0) > 0,
  );
  const chosenEpisodes = (regularEpisodes.length >= 5 ? regularEpisodes : validEpisodes)
    .slice()
    .sort(
      (a, b) =>
        (a.seasonNumber ?? 0) - (b.seasonNumber ?? 0) ||
        (a.episodeNumber ?? 0) - (b.episodeNumber ?? 0),
    );

  const unique = dedupeHttpsUrls(chosenEpisodes.map((ep) => ep.image ?? ''));
  const pool = unique.length >= 8 ? unique.slice(1) : unique;

  if (pool.length < 5) {
    storeCachedFrameList(seriesFrameCache, entry.id, []);
    return [];
  }

  const selected = pool.length >= FRAMES_PER_ROUND ? pickSpreadItems(pool, FRAMES_PER_ROUND) : pool;
  storeCachedFrameList(seriesFrameCache, entry.id, selected);
  return selected;
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  const runWorker = async (): Promise<void> => {
    while (nextIdx < items.length) {
      const cur = nextIdx;
      nextIdx += 1;
      results[cur] = await worker(items[cur]!);
    }
  };

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. SMART RU + EN AUTOCOMPLETE SEARCH
// ═══════════════════════════════════════════════════════════════════════════

interface SearchableTitleItem {
  readonly id: string;
  readonly category: FramedCategory;
  readonly titleRu: string;
  readonly titleEn: string;
  readonly year: number;
  readonly label: string;
  readonly normForms: readonly string[];
  readonly compactForms: readonly string[];
}

function buildSearchableItem(
  id: string,
  category: FramedCategory,
  titleRu: string,
  titleEn: string,
  year: number,
  aliases: readonly string[],
): SearchableTitleItem {
  const normForms = collectCandidateForms({ titleRu, titleEn, aliases });
  const compactForms = normForms.map(compactText);
  return {
    id,
    category,
    titleRu,
    titleEn,
    year,
    label: buildTitleLabel(titleRu, titleEn, year),
    normForms,
    compactForms,
  };
}

const STATIC_SEARCH_ITEMS: readonly SearchableTitleItem[] = [
  ...CURATED_MOVIES.map((m) => buildSearchableItem(m.id, 'movies', m.titleRu, m.titleEn, m.year, m.aliases)),
  ...CURATED_SERIES.map((s) => buildSearchableItem(s.id, 'series', s.titleRu, s.titleEn, s.year, s.aliases)),
  ...ANIME_RU_DICT.map((a) =>
    buildSearchableItem(
      a.id,
      'anime',
      a.titleRu,
      a.titleEn,
      a.year,
      a.romaji ? [...a.aliases, a.romaji] : a.aliases,
    ),
  ),
];

function getAllSearchableItems(): SearchableTitleItem[] {
  const out = [...STATIC_SEARCH_ITEMS];
  if (!liveAnimeCache) return out;

  const seenIds = new Set<string>(out.map((i) => i.id));
  const seenKeys = new Set<string>(out.map((i) => `${i.category}:${normalizeFramedText(i.titleRu)}`));

  for (const rec of liveAnimeCache.anilistRecords) {
    const k = `anime:${normalizeFramedText(rec.titleRu)}`;
    if (seenIds.has(rec.id) || seenKeys.has(k)) continue;
    seenIds.add(rec.id);
    seenKeys.add(k);
    out.push(buildSearchableItem(rec.id, 'anime', rec.titleRu, rec.titleEn, rec.year, rec.aliases));
  }

  for (const rel of liveAnimeCache.anilibriaReleases) {
    const id = `alru-${rel.id}`;
    const k = `anime:${normalizeFramedText(rel.titleRu)}`;
    if (seenIds.has(id) || seenKeys.has(k)) continue;
    seenIds.add(id);
    seenKeys.add(k);
    out.push(buildSearchableItem(id, 'anime', rel.titleRu, rel.titleEn, rel.year, [rel.titleEn]));
  }

  return out;
}

function scoreMultiWordTokenMatch(qTokens: readonly string[], fTokens: readonly string[]): number {
  if (qTokens.length < 2 || fTokens.length < qTokens.length) return 0;
  const used = new Set<number>();
  let prevIdx = -1;
  let inOrder = true;
  let allPrefix = true;

  for (const qt of qTokens) {
    let matchedIdx = -1;
    let matchedPrefix = false;

    for (let j = 0; j < fTokens.length; j++) {
      if (used.has(j)) continue;
      const ft = fTokens[j]!;
      if (ft.startsWith(qt)) {
        matchedIdx = j;
        matchedPrefix = true;
        break;
      }
    }

    if (matchedIdx < 0 && qt.length >= 4) {
      for (let j = 0; j < fTokens.length; j++) {
        if (used.has(j)) continue;
        const ft = fTokens[j]!;
        if (ft.length < 4) continue;
        const exactFuzzy = editDistance(qt, ft, 1) <= 1;
        const prefixFuzzy =
          !exactFuzzy && qt.length >= 5 && ft.length > qt.length && editDistance(qt, ft.slice(0, qt.length), 1) <= 1;
        if (exactFuzzy || prefixFuzzy) {
          matchedIdx = j;
          matchedPrefix = false;
          break;
        }
      }
    }

    if (matchedIdx < 0) return 0;
    used.add(matchedIdx);
    if (matchedIdx < prevIdx) inOrder = false;
    prevIdx = matchedIdx;
    if (!matchedPrefix) allPrefix = false;
  }

  return (allPrefix ? 82 : 62) + (inOrder ? 5 : 0);
}

/**
 * Быстрый автокомплит (до 12 совпадений) по всему каталогу фильмов, сериалов, аниме
 * и закэшированным живым тайтлам AniList + AniLibria (RU + EN + алиасы + раскладка
 * QWERTY↔ЙЦУКЕН + фонетический транслит + de-leet + multi-word префиксы + опечатки).
 */
export function searchFramedTitles(
  query: string,
  category: FramedCategoryFilter = 'all',
): FramedTitleSuggestion[] {
  const variants = buildQueryVariants(query);
  if (variants.length === 0) return [];

  const variantTokens = variants.map((v) => v.norm.split(' ').filter(Boolean));
  const items = getAllSearchableItems();
  const scored: Array<{ item: SearchableTitleItem; score: number }> = [];

  for (const item of items) {
    if (category !== 'all' && item.category !== category) continue;

    let best = 0;
    for (let i = 0; i < item.normForms.length; i++) {
      const form = item.normForms[i]!;
      const comp = item.compactForms[i]!;
      const formTokens = form.split(' ').filter(Boolean);
      const isPrimary = i < 2;
      const bonus = isPrimary ? 10 : 0;

      for (let vi = 0; vi < variants.length; vi++) {
        const qv = variants[vi]!;
        const qNorm = qv.norm;
        const qCompact = qv.compact;
        const qTokens = variantTokens[vi]!;

        let candidateScore = 0;
        if (form === qNorm || (qCompact.length >= 2 && comp === qCompact)) {
          candidateScore = 120 + bonus;
        } else if (form.startsWith(qNorm) || (qCompact.length >= 2 && comp.startsWith(qCompact))) {
          candidateScore = 95 + bonus;
        } else if (qTokens.length >= 2) {
          const tokScore = scoreMultiWordTokenMatch(qTokens, formTokens);
          if (tokScore > 0) {
            candidateScore = tokScore + bonus;
          }
        }

        if (candidateScore === 0) {
          if (form.includes(` ${qNorm}`)) {
            candidateScore = 75 + bonus;
          } else if (form.includes(qNorm) || (qCompact.length >= 3 && comp.includes(qCompact))) {
            candidateScore = 55 + bonus;
          } else if (qNorm.length >= 4) {
            for (const w of formTokens) {
              if (w.length < 4) continue;
              const maxDist = qNorm.length >= 9 && w.length >= 9 ? 2 : 1;
              if (editDistance(qNorm, w, maxDist) <= maxDist) {
                candidateScore = 32 + bonus;
                break;
              }
            }
            if (candidateScore === 0 && form.length >= 4 && Math.abs(form.length - qNorm.length) <= 2) {
              const maxDist = qNorm.length >= 9 && form.length >= 9 ? 2 : 1;
              if (editDistance(qNorm, form, maxDist) <= maxDist) {
                candidateScore = 38 + bonus;
              }
            }
            if (
              candidateScore === 0 &&
              qCompact.length >= 5 &&
              comp.length >= 5 &&
              Math.abs(comp.length - qCompact.length) <= 2
            ) {
              const maxDist = qCompact.length >= 10 && comp.length >= 10 ? 2 : 1;
              if (editDistance(qCompact, comp, maxDist) <= maxDist) {
                candidateScore = 34 + bonus;
              }
            }
          }
        }

        if (candidateScore > 0) {
          best = Math.max(best, Math.max(1, candidateScore - qv.penalty));
        }
      }
    }

    if (best > 0) {
      scored.push({ item, score: best });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.titleRu.length - b.item.titleRu.length;
  });

  return scored.slice(0, 12).map(({ item }) => ({
    id: item.id,
    titleRu: item.titleRu,
    titleEn: item.titleEn,
    year: item.year,
    category: item.category,
    label: item.label,
  }));
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. ROUND POOL BUILDER (`prepareFramedRoundPool`)
// ═══════════════════════════════════════════════════════════════════════════

function toPreparedRound(
  base: {
    id: string;
    category: FramedCategory;
    titleRu: string;
    titleEn: string;
    aliases: readonly string[];
    year: number;
    genres: readonly string[];
    extraHint: string;
  },
  rawFrameUrls: readonly string[],
): FramedPreparedRound | null {
  const unique = dedupeHttpsUrls(rawFrameUrls);
  if (unique.length === 0) return null;
  const sixUrls = unique.slice(0, FRAMES_PER_ROUND);
  // Pad only in rare network-degraded fallback where 3-5 frames came back
  while (sixUrls.length < FRAMES_PER_ROUND) {
    sixUrls.push(sixUrls[sixUrls.length % unique.length]!);
  }
  const tokenized = sixUrls.map((u) => registerFramedImageToken(u));
  return {
    id: base.id,
    category: base.category,
    titleRu: base.titleRu,
    titleEn: base.titleEn,
    aliases: base.aliases,
    year: base.year,
    genres: base.genres,
    extraHint: base.extraHint,
    frames: tokenized,
  };
}

async function buildAnimeRounds(needed: number): Promise<FramedPreparedRound[]> {
  if (needed <= 0) return [];
  await ensureLiveAnimeCache();

  const rounds: FramedPreparedRound[] = [];
  const usedFranchiseKeys = new Set<string>();

  const anilistPool = shuffleArray(liveAnimeCache?.anilistRecords ?? []);
  // Keep up to 2 slots for fresh Russian AniLibria releases when available & needed >= 4
  const reserveForAniLibria =
    needed >= 4 && (liveAnimeCache?.anilibriaReleases.length ?? 0) > 0 ? Math.min(2, Math.floor(needed / 3)) : 0;
  const anilistTarget = Math.max(0, needed - reserveForAniLibria);

  for (const rec of anilistPool) {
    if (rounds.length >= anilistTarget) break;
    if (usedFranchiseKeys.has(rec.franchiseKey)) continue;
    const prepared = toPreparedRound(
      {
        id: rec.id,
        category: 'anime',
        titleRu: rec.titleRu,
        titleEn: rec.titleEn,
        aliases: rec.aliases,
        year: rec.year,
        genres: rec.genres,
        extraHint: rec.extraHint,
      },
      rec.frameUrls,
    );
    if (prepared) {
      usedFranchiseKeys.add(rec.franchiseKey);
      rounds.push(prepared);
    }
  }

  // Supplement / enrich from AniLibria v1 RU releases with episode preview frames
  const remaining = needed - rounds.length;
  if (remaining > 0 && liveAnimeCache && liveAnimeCache.anilibriaReleases.length > 0) {
    const candidates = shuffleArray(
      liveAnimeCache.anilibriaReleases.filter((r) => r.episodesTotal === 0 || r.episodesTotal >= 6),
    ).slice(0, remaining + 4);

    const resolved = await mapWithConcurrency(candidates, 4, async (rel) => {
      const fKey = franchiseKeyFromTitle(rel.titleEn || rel.titleRu);
      if (usedFranchiseKeys.has(fKey)) return null;
      const frames = await fetchAniLibriaReleaseFrames(rel.id);
      if (frames.length < FRAMES_PER_ROUND) return null;
      return { rel, fKey, frames };
    });

    for (const item of resolved) {
      if (rounds.length >= needed) break;
      if (!item || usedFranchiseKeys.has(item.fKey)) continue;
      const dictHit = lookupAnimeRuDict(item.rel.titleEn, item.rel.titleEn);
      const aliases = new Set<string>([item.rel.titleRu, item.rel.titleEn]);
      if (dictHit) {
        for (const a of dictHit.aliases) aliases.add(a);
      }
      const prepared = toPreparedRound(
        {
          id: `alru-${item.rel.id}`,
          category: 'anime',
          titleRu: dictHit?.titleRu ?? item.rel.titleRu,
          titleEn: dictHit?.titleEn ?? item.rel.titleEn,
          aliases: [...aliases],
          year: item.rel.year,
          genres: item.rel.genres,
          extraHint: dictHit?.extraHint ?? `AniLibria · Выход: ${item.rel.year} · ${item.rel.genres.join(', ')}`,
        },
        item.frames,
      );
      if (prepared) {
        usedFranchiseKeys.add(item.fKey);
        rounds.push(prepared);
      }
    }
  }

  // If still short (e.g. AniLibria releases had <6 previews), top up from remaining AniList pool
  if (rounds.length < needed) {
    for (const rec of anilistPool) {
      if (rounds.length >= needed) break;
      if (usedFranchiseKeys.has(rec.franchiseKey)) continue;
      const prepared = toPreparedRound(
        {
          id: rec.id,
          category: 'anime',
          titleRu: rec.titleRu,
          titleEn: rec.titleEn,
          aliases: rec.aliases,
          year: rec.year,
          genres: rec.genres,
          extraHint: rec.extraHint,
        },
        rec.frameUrls,
      );
      if (prepared) {
        usedFranchiseKeys.add(rec.franchiseKey);
        rounds.push(prepared);
      }
    }
  }

  return rounds;
}

async function buildMovieRounds(needed: number): Promise<FramedPreparedRound[]> {
  if (needed <= 0) return [];
  const shuffled = shuffleArray(CURATED_MOVIES);
  const rounds: FramedPreparedRound[] = [];
  let nextIdx = 0;
  const workerCount = Math.min(5, shuffled.length);

  const runWorker = async (): Promise<void> => {
    while (rounds.length < needed && nextIdx < shuffled.length) {
      const entry = shuffled[nextIdx]!;
      nextIdx += 1;
      const urls = await resolveFilmGrabMovieFrames(entry);
      if (rounds.length >= needed) break;
      if (urls.length < FRAMES_PER_ROUND) continue;
      const prepared = toPreparedRound(entry, urls);
      if (prepared && rounds.length < needed) {
        rounds.push(prepared);
      }
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return rounds;
}

async function buildSeriesRounds(needed: number): Promise<FramedPreparedRound[]> {
  if (needed <= 0) return [];
  const shuffled = shuffleArray(CURATED_SERIES);
  const rounds: FramedPreparedRound[] = [];
  const fiveFrameFallback: Array<{ entry: CuratedTitleEntry; urls: readonly string[] }> = [];
  let nextIdx = 0;
  const workerCount = Math.min(5, shuffled.length);

  const runWorker = async (): Promise<void> => {
    while (rounds.length < needed && nextIdx < shuffled.length) {
      const entry = shuffled[nextIdx]!;
      nextIdx += 1;
      const urls = await resolveMyShowsSeriesFrames(entry);
      if (rounds.length >= needed) break;
      if (urls.length >= FRAMES_PER_ROUND) {
        const prepared = toPreparedRound(entry, urls);
        if (prepared && rounds.length < needed) {
          rounds.push(prepared);
        }
      } else if (urls.length >= 5) {
        fiveFrameFallback.push({ entry, urls });
      }
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));

  if (rounds.length < needed) {
    for (const item of fiveFrameFallback) {
      if (rounds.length >= needed) break;
      const prepared = toPreparedRound(item.entry, item.urls);
      if (prepared) rounds.push(prepared);
    }
  }

  return rounds;
}

/**
 * Собирает и перемешивает пул из `count` раундов для выбранной категории.
 * Каждый раунд содержит 6 непрозрачных прокси-URL `/api/games/framed/img/<token>`.
 */
export async function prepareFramedRoundPool(opts: {
  category: FramedCategoryFilter;
  count: number;
}): Promise<FramedPreparedRound[]> {
  const safeCount = Math.max(1, Math.min(15, Math.round(opts.count)));

  let animeNeed = 0;
  let moviesNeed = 0;
  let seriesNeed = 0;

  if (opts.category === 'anime') {
    animeNeed = safeCount;
  } else if (opts.category === 'movies') {
    moviesNeed = safeCount;
  } else if (opts.category === 'series') {
    seriesNeed = safeCount;
  } else {
    // Balanced mix for 'all'
    const base = Math.floor(safeCount / 3);
    const rem = safeCount % 3;
    animeNeed = base + (rem >= 1 ? 1 : 0);
    moviesNeed = base + (rem >= 2 ? 1 : 0);
    seriesNeed = base;
  }

  const [animeRounds, movieRounds, seriesRounds] = await Promise.all([
    buildAnimeRounds(animeNeed),
    buildMovieRounds(moviesNeed),
    buildSeriesRounds(seriesNeed),
  ]);

  let combined = [...animeRounds, ...movieRounds, ...seriesRounds];

  // Cross-category fallback in 'all' mode if one upstream returned fewer than requested
  if (opts.category === 'all' && combined.length < safeCount) {
    const deficit = safeCount - combined.length;
    const usedIds = new Set(combined.map((r) => r.id));
    const extra = await buildAnimeRounds(deficit + 2);
    for (const r of extra) {
      if (combined.length >= safeCount) break;
      if (!usedIds.has(r.id)) {
        usedIds.add(r.id);
        combined.push(r);
      }
    }
  }

  combined = shuffleArray(combined).slice(0, safeCount);
  return combined;
}
