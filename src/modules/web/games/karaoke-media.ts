import { randomBytes } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/**
 * Медиа-ядро и WebRTC-сигналинг для «🎤 Караоке-Клуб» (`karaoke`, `/games/karaoke`):
 * 1. Параллельный поиск синхронизированных текстов (LRCLIB.net) + 30с аудио-превью и HD-обложек (iTunes Search API, 0 ключей).
 * 2. Парсер LRC-формата `[mm:ss.xx]` / `[mm:ss.xxx]` с авто-детекцией припевов (`chorus`) и бриджей (`bridge`).
 * 3. Безопасный SSRF-защищённый прокси iTunes-превью (строго `audio-ssl.itunes.apple.com` и `*.mzstatic.com`) для AudioContext без CORS taint.
 * 4. Ограниченное FIFO-хранилище в RAM (макс. 15 МБ/файл, 30 МБ всего) для пользовательских минусовок `.mp3`/`.wav`/`.ogg`.
 * 5. Лёгкий in-memory WebRTC-сигналинг (SSE + POST) для живого P2P-войса комнаты (< 50 мс).
 */

export type KaraokeLineSection = 'verse' | 'chorus' | 'bridge';

export interface KaraokeLine {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  section: KaraokeLineSection;
  assignedTo?: string | 'ALL';
  challengeTag?: string;
}

export interface KaraokeTrackCandidate {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  previewUrl: string;
  artworkUrl: string;
  syncedLyrics: string;
  plainLyrics: string;
  lines: KaraokeLine[];
  hasSynced: boolean;
}

export interface KaraokePreset {
  readonly id: string;
  readonly label: string;
  readonly query: string;
  readonly artist: string;
  readonly title: string;
  readonly emoji: string;
  readonly genre: string;
}

export const BUILTIN_KARAOKE_PRESETS: readonly KaraokePreset[] = [
  {
    id: 'kish_kukla',
    label: 'Король и Шут — Кукла колдуна',
    query: 'Король и Шут Кукла колдуна',
    artist: 'Король и Шут',
    title: 'Кукла колдуна',
    emoji: '🎸',
    genre: 'Русский рок',
  },
  {
    id: 'kino_gruppa_krovi',
    label: 'Кино — Группа крови',
    query: 'Кино Группа крови',
    artist: 'Кино',
    title: 'Группа крови',
    emoji: '⭐',
    genre: 'Легенда',
  },
  {
    id: 'maksim_znaesh_li_ty',
    label: 'МакSим — Знаешь ли ты',
    query: 'МакSим Знаешь ли ты',
    artist: 'МакSим',
    title: 'Знаешь ли ты',
    emoji: '💔',
    genre: 'Караоке-хит',
  },
  {
    id: 'zveri_rayony',
    label: 'Звери — Районы-кварталы',
    query: 'Звери Районы-кварталы',
    artist: 'Звери',
    title: 'Районы-кварталы',
    emoji: '🔥',
    genre: 'Рок-хит',
  },
  {
    id: 'linkin_park_numb',
    label: 'Linkin Park — Numb',
    query: 'Linkin Park Numb',
    artist: 'Linkin Park',
    title: 'Numb',
    emoji: '⚡',
    genre: 'Рок',
  },
  {
    id: 'queen_bohemian',
    label: 'Queen — Bohemian Rhapsody',
    query: 'Queen Bohemian Rhapsody',
    artist: 'Queen',
    title: 'Bohemian Rhapsody',
    emoji: '👑',
    genre: 'Классика',
  },
  {
    id: 'basta_sansara',
    label: 'Баста — Сансара',
    query: 'Баста Сансара',
    artist: 'Баста',
    title: 'Сансара',
    emoji: '🎤',
    genre: 'Хором',
  },
  {
    id: 'yoasobi_idol',
    label: 'YOASOBI — Idol',
    query: 'YOASOBI Idol',
    artist: 'YOASOBI',
    title: 'Idol',
    emoji: '✨',
    genre: 'Аниме',
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// 1. LRC & PLAIN LYRICS PARSER + AUTOMATIC CHORUS / BRIDGE DETECTION
// ═══════════════════════════════════════════════════════════════════════════

const LRC_TIME_TAG_RE = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const LRC_OFFSET_TAG_RE = /^\[offset:\s*([+-]?\d+)\s*\]$/i;
const ENHANCED_WORD_TAG_RE = /<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/g;
const INSTRUMENTAL_LINE_RE =
  /^(?:[\[({]?\s*(?:instrumental|music|interlude|intro|outro|solo|break|проигрыш|инструментал|музыка|вступление|соло)\s*[\])}]?|[♪♫♬♩🎵🎶•·\-–—~_.…\s]+)$/i;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeLyricForChorus(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isIgnorableLyricText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (INSTRUMENTAL_LINE_RE.test(trimmed)) return true;
  // Ignore pure punctuation/symbols without any letters or digits
  if (!/[\p{L}\p{N}]/u.test(trimmed)) return true;
  return false;
}

/**
 * Помечает повторяющиеся блоки строк как `'chorus'`, а контрастную позднюю секцию между припевами — как `'bridge'`.
 */
function detectLyricSections(entries: readonly { startSec: number; text: string }[]): KaraokeLineSection[] {
  const n = entries.length;
  const sections: KaraokeLineSection[] = new Array<KaraokeLineSection>(n).fill('verse');
  if (n < 4) return sections;

  const norms = entries.map((e) => normalizeLyricForChorus(e.text));

  // 1) Detect repeated consecutive blocks of 2+ lines separated in the song
  const pairPositions = new Map<string, number[]>();
  for (let i = 0; i < n - 1; i++) {
    const a = norms[i] ?? '';
    const b = norms[i + 1] ?? '';
    if (a.length < 3 && b.length < 3) continue;
    const key = `${a}||${b}`;
    const list = pairPositions.get(key) ?? [];
    list.push(i);
    pairPositions.set(key, list);
  }

  for (const positions of pairPositions.values()) {
    if (positions.length < 2) continue;
    const first = positions[0]!;
    const last = positions[positions.length - 1]!;
    if (last - first < 2) continue;
    for (const pos of positions) {
      sections[pos] = 'chorus';
      if (pos + 1 < n) sections[pos + 1] = 'chorus';
    }
  }

  // 2) Detect standalone repeated hook lines (substantial length, repeated across sections)
  const linePositions = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const norm = norms[i] ?? '';
    if (norm.length < 10) continue;
    const list = linePositions.get(norm) ?? [];
    list.push(i);
    linePositions.set(norm, list);
  }

  for (const positions of linePositions.values()) {
    if (positions.length < 2) continue;
    const first = positions[0]!;
    const last = positions[positions.length - 1]!;
    if (positions.length >= 3 || last - first >= 4) {
      for (const pos of positions) {
        sections[pos] = 'chorus';
      }
    }
  }

  // 3) Smooth 1-line variation sandwiched tightly inside a chorus stanza
  for (let i = 1; i < n - 1; i++) {
    if (sections[i] !== 'verse') continue;
    if (sections[i - 1] === 'chorus' && sections[i + 1] === 'chorus') {
      const gapBefore = entries[i]!.startSec - entries[i - 1]!.startSec;
      const gapAfter = entries[i + 1]!.startSec - entries[i]!.startSec;
      if (gapBefore <= 6.5 && gapAfter <= 6.5) {
        sections[i] = 'chorus';
      }
    }
  }

  // 4) Detect bridge: a distinct non-chorus block late in the song (55%..90%) sitting between two chorus blocks
  if (n >= 14) {
    const chorusBlocks: { start: number; end: number }[] = [];
    let idx = 0;
    while (idx < n) {
      if (sections[idx] === 'chorus') {
        const start = idx;
        while (idx < n && sections[idx] === 'chorus') idx++;
        chorusBlocks.push({ start, end: idx - 1 });
      } else {
        idx++;
      }
    }
    if (chorusBlocks.length >= 2) {
      const prevChorus = chorusBlocks[chorusBlocks.length - 2]!;
      const lastChorus = chorusBlocks[chorusBlocks.length - 1]!;
      const gapStart = prevChorus.end + 1;
      const gapEnd = lastChorus.start - 1;
      const gapLen = gapEnd - gapStart + 1;
      if (gapLen >= 2 && gapLen <= 10 && gapStart >= Math.floor(n * 0.5)) {
        for (let k = gapStart; k <= gapEnd; k++) {
          sections[k] = 'bridge';
        }
      }
    }
  }

  return sections;
}

/**
 * Парсит LRC-текст (`[mm:ss.xx]` / `[mm:ss.xxx]`), убирает пустые/инструментальные строки,
 * вычисляет `endSec` (`nextLine.startSec - 0.08`, зажатый в `[1.8s, 9s]`) и определяет припевы (`chorus`).
 */
export function parseLrcLyrics(syncedLrc: string, totalDurationSec?: number): KaraokeLine[] {
  if (!syncedLrc || typeof syncedLrc !== 'string') return [];

  let offsetSec = 0;
  const rawEntries: { startSec: number; text: string }[] = [];
  const rawLines = syncedLrc.replace(/\r\n?/g, '\n').split('\n');

  for (const rawLine of rawLines) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) continue;

    const offsetMatch = LRC_OFFSET_TAG_RE.exec(trimmedLine);
    if (offsetMatch?.[1]) {
      const ms = Number.parseInt(offsetMatch[1], 10);
      if (Number.isFinite(ms)) {
        offsetSec = Math.max(-10, Math.min(10, ms / 1000));
      }
      continue;
    }

    const timestamps: number[] = [];
    LRC_TIME_TAG_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = LRC_TIME_TAG_RE.exec(trimmedLine)) !== null) {
      const mins = Number.parseInt(match[1] ?? '0', 10);
      const secs = Number.parseInt(match[2] ?? '0', 10);
      const fracStr = match[3] ?? '';
      const frac = fracStr ? Number.parseFloat(`0.${fracStr}`) : 0;
      if (Number.isFinite(mins) && Number.isFinite(secs) && Number.isFinite(frac)) {
        timestamps.push(mins * 60 + secs + frac);
      }
    }

    if (timestamps.length === 0) continue;

    const cleanText = trimmedLine
      .replace(LRC_TIME_TAG_RE, '')
      .replace(ENHANCED_WORD_TAG_RE, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);

    if (isIgnorableLyricText(cleanText)) continue;

    for (const ts of timestamps) {
      const adjusted = Math.max(0, round2(ts - offsetSec));
      rawEntries.push({ startSec: adjusted, text: cleanText });
    }
  }

  if (rawEntries.length === 0) return [];

  rawEntries.sort((a, b) => a.startSec - b.startSec);

  // Deduplicate near-identical timestamp + text pairs
  const deduped: { startSec: number; text: string }[] = [];
  for (const entry of rawEntries) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(prev.startSec - entry.startSec) < 0.08 && prev.text === entry.text) {
      continue;
    }
    deduped.push(entry);
    if (deduped.length >= 260) break;
  }

  const sections = detectLyricSections(deduped);
  const safeTotalDur =
    typeof totalDurationSec === 'number' && Number.isFinite(totalDurationSec) && totalDurationSec > 5
      ? totalDurationSec
      : undefined;

  const lines: KaraokeLine[] = [];
  for (let i = 0; i < deduped.length; i++) {
    const curr = deduped[i]!;
    const next = deduped[i + 1];
    let rawEnd: number;
    if (next) {
      rawEnd = next.startSec - 0.08;
    } else if (safeTotalDur !== undefined && safeTotalDur > curr.startSec + 0.5) {
      rawEnd = safeTotalDur;
    } else {
      rawEnd = curr.startSec + 4.2;
    }
    const clampedDur = Math.max(1.8, Math.min(9.0, rawEnd - curr.startSec));
    const endSec = round2(curr.startSec + clampedDur);

    lines.push({
      id: `kl-${i + 1}`,
      startSec: curr.startSec,
      endSec,
      text: curr.text,
      section: sections[i] ?? 'verse',
    });
  }

  return lines;
}

/**
 * Фолбэк-парсер обычного текста песни (без таймкодов), равномерно раскладывающий строки по длительности трека.
 */
export function parsePlainLyricsToLines(plainLyrics: string, totalDurationSec = 180): KaraokeLine[] {
  if (!plainLyrics || typeof plainLyrics !== 'string') return [];
  const rawLines = plainLyrics
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim().slice(0, 180))
    .filter((l) => !isIgnorableLyricText(l))
    .slice(0, 200);

  if (rawLines.length === 0) return [];

  const safeDur = Math.max(24, Math.min(480, Number.isFinite(totalDurationSec) ? totalDurationSec : 180));
  const leadIn = Math.min(6, Math.max(1.5, safeDur * 0.04));
  const usable = Math.max(16, safeDur - leadIn - 2);
  const slot = Math.max(2.1, Math.min(5.5, usable / rawLines.length));

  const synthetic = rawLines.map((text, idx) => ({
    startSec: round2(leadIn + idx * slot),
    text,
  }));
  const sections = detectLyricSections(synthetic);

  return synthetic.map((item, idx) => {
    const next = synthetic[idx + 1];
    const rawEnd = next ? next.startSec - 0.08 : item.startSec + Math.min(4.5, slot);
    const dur = Math.max(1.8, Math.min(9.0, rawEnd - item.startSec));
    return {
      id: `kp-${idx + 1}`,
      startSec: item.startSec,
      endSec: round2(item.startSec + dur),
      text: item.text,
      section: sections[idx] ?? 'verse',
    };
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. LIVE SEARCH: LRCLIB.NET + ITUNES SEARCH API + FUZZY MATCHING
// ═══════════════════════════════════════════════════════════════════════════

const KARAOKE_USER_AGENT = 'DisBot-Karaoke/1.0';
const SEARCH_TIMEOUT_MS = 7_500;
const SEARCH_CACHE_TTL_MS = 10 * 60_000;
const MAX_SEARCH_CACHE_ENTRIES = 120;

interface LrcLibItem {
  id?: number;
  name?: string;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

interface ItunesSongItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  trackTimeMillis?: number;
}

const searchCache = new Map<string, { ts: number; results: KaraokeTrackCandidate[] }>();

const MIXED_LATIN_TO_CYRILLIC: Record<string, string> = {
  a: 'а',
  c: 'с',
  e: 'е',
  k: 'к',
  m: 'м',
  o: 'о',
  p: 'р',
  s: 'с',
  t: 'т',
  x: 'х',
  y: 'у',
};

function normalizeMusicKey(raw: string): string {
  let s = raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s*[\[(](?:feat\.?|ft\.?|remaster(?:ed)?|radio edit|official|live|acoustic|deluxe|version|bonus|mono|stereo)[^\]()]*[\])]/gi, ' ')
    .replace(/\s+-\s+(?:remaster(?:ed)?|radio edit|live|single version|album version).*$/i, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Handle stylized mixed-script names like "МакSим" -> "максим"
  if (/[а-я]/i.test(s) && /[a-z]/i.test(s)) {
    s = s
      .split(' ')
      .map((word) => {
        if (/[а-я]/i.test(word) && /[a-z]/i.test(word)) {
          return word.replace(/[acekmopstxy]/g, (ch) => MIXED_LATIN_TO_CYRILLIC[ch] ?? ch);
        }
        return word;
      })
      .join(' ');
  }
  return s;
}

function tokenJaccard(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const setA = new Set(a.split(' ').filter((w) => w.length >= 2));
  const setB = new Set(b.split(' ').filter((w) => w.length >= 2));
  if (setA.size === 0 || setB.size === 0) return a.includes(b) || b.includes(a) ? 0.65 : 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function upgradeArtworkUrl(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/\d+x\d+bb\./i, '/600x600bb.').replace('100x100bb', '600x600bb');
}

function scoreMatchItunesToLrc(
  lrcNormTitle: string,
  lrcNormArtist: string,
  lrcDurationSec: number,
  it: ItunesSongItem,
): number {
  const itTitle = normalizeMusicKey(it.trackName ?? '');
  const itArtist = normalizeMusicKey(it.artistName ?? '');
  if (!itTitle || !itArtist) return 0;

  let titleScore = 0;
  if (lrcNormTitle === itTitle) {
    titleScore = 60;
  } else if (lrcNormTitle.length >= 4 && (itTitle.includes(lrcNormTitle) || lrcNormTitle.includes(itTitle))) {
    titleScore = 44;
  } else {
    titleScore = Math.round(tokenJaccard(lrcNormTitle, itTitle) * 48);
  }
  if (titleScore < 24) return 0;

  let artistScore = 0;
  if (lrcNormArtist === itArtist) {
    artistScore = 50;
  } else if (lrcNormArtist.length >= 3 && (itArtist.includes(lrcNormArtist) || lrcNormArtist.includes(itArtist))) {
    artistScore = 36;
  } else {
    artistScore = Math.round(tokenJaccard(lrcNormArtist, itArtist) * 42);
  }

  // Reject mismatches where artist does not match unless title is a long exact match
  if (artistScore < 16 && !(titleScore === 60 && lrcNormTitle.length >= 8)) {
    return 0;
  }

  let durationBonus = 0;
  if (lrcDurationSec > 0 && typeof it.trackTimeMillis === 'number' && it.trackTimeMillis > 0) {
    const diff = Math.abs(lrcDurationSec - it.trackTimeMillis / 1000);
    if (diff <= 4) durationBonus = 15;
    else if (diff <= 10) durationBonus = 8;
    else if (diff > 45) durationBonus = -10;
  }

  const previewBonus = it.previewUrl ? 12 : 0;
  return titleScore + artistScore + durationBonus + previewBonus;
}

function scoreQueryRelevance(queryNorm: string, title: string, artist: string): number {
  if (!queryNorm) return 0;
  const normArtist = normalizeMusicKey(artist);
  const normTitle = normalizeMusicKey(title);
  const combined = `${normArtist} ${normTitle}`.trim();
  const qTokens = queryNorm.split(' ').filter((w) => w.length >= 2);
  if (qTokens.length === 0) return 0;
  let hits = 0;
  for (const tok of qTokens) {
    if (combined.includes(tok)) hits++;
  }
  let score = Math.round((hits / qTokens.length) * 30);
  // Prioritize tracks actually by the searched artist over another artist's song named after them
  if (normArtist === queryNorm) score += 28;
  else if (normArtist.includes(queryNorm) && queryNorm.length >= 3) score += 16;
  return score;
}

async function fetchJsonTimed(url: string, timeoutMs: number): Promise<unknown> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      headers: {
        'user-agent': KARAOKE_USER_AGENT,
        accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLrcLibTracks(query: string): Promise<LrcLibItem[]> {
  const url = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
  const raw = await fetchJsonTimed(url, SEARCH_TIMEOUT_MS);
  if (!Array.isArray(raw)) return [];
  return raw as LrcLibItem[];
}

async function fetchLrcLibByArtist(artistName: string): Promise<LrcLibItem[]> {
  const url = `https://lrclib.net/api/search?artist_name=${encodeURIComponent(artistName)}`;
  const raw = await fetchJsonTimed(url, SEARCH_TIMEOUT_MS);
  if (!Array.isArray(raw)) return [];
  return raw as LrcLibItem[];
}

async function fetchItunesSongs(query: string, country: 'RU' | 'US'): Promise<ItunesSongItem[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=12&country=${country}`;
  const raw = await fetchJsonTimed(url, SEARCH_TIMEOUT_MS);
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { results?: unknown }).results)) {
    return [];
  }
  return (raw as { results: ItunesSongItem[] }).results;
}

/**
 * Ищет караоке-треки параллельно в `LRCLIB.net` (синхронизированные LRC-субтитры) и `iTunes` (30с аудио-превью + HD-обложки),
 * склеивая совпадения по fuzzy-матчингу `artist + trackName`. Приоритизирует треки с LRC + previewUrl.
 */
export async function searchKaraokeTracks(query: string): Promise<KaraokeTrackCandidate[]> {
  const cleanQuery = query.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!cleanQuery) return [];

  const cacheKey = cleanQuery.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < SEARCH_CACHE_TTL_MS) {
    return cached.results;
  }

  const hasCyrillic = /[а-яё]/i.test(cleanQuery);
  const isShortArtistQuery = cleanQuery.split(' ').length <= 2;

  // Always query LRCLIB (+ artist_name for short artist queries like «Кино») + iTunes in parallel
  const [lrcRes, lrcArtistRes, itunesRuRes, itunesUsRes] = await Promise.allSettled([
    fetchLrcLibTracks(cleanQuery),
    isShortArtistQuery ? fetchLrcLibByArtist(cleanQuery) : Promise.resolve([] as LrcLibItem[]),
    fetchItunesSongs(cleanQuery, 'RU'),
    hasCyrillic ? Promise.resolve([] as ItunesSongItem[]) : fetchItunesSongs(cleanQuery, 'US'),
  ]);

  const lrcRawList: LrcLibItem[] = [
    ...(lrcRes.status === 'fulfilled' ? lrcRes.value : []),
    ...(lrcArtistRes.status === 'fulfilled' ? lrcArtistRes.value : []),
  ];
  const seenLrcIds = new Set<string>();
  const lrcItems: LrcLibItem[] = [];
  for (const item of lrcRawList) {
    const key = item.id !== undefined ? `id:${item.id}` : `${item.artistName ?? ''}::${item.trackName ?? item.name ?? ''}`;
    if (seenLrcIds.has(key)) continue;
    seenLrcIds.add(key);
    lrcItems.push(item);
  }
  const itunesMap = new Map<string, ItunesSongItem>();
  const addItunesList = (list: ItunesSongItem[]): void => {
    for (const item of list) {
      if (!item.trackName || !item.artistName) continue;
      const key = item.trackId
        ? `id:${item.trackId}`
        : `${normalizeMusicKey(item.artistName)}::${normalizeMusicKey(item.trackName)}`;
      const existing = itunesMap.get(key);
      if (!existing || (!existing.previewUrl && item.previewUrl)) {
        itunesMap.set(key, item);
      }
    }
  };
  if (itunesRuRes.status === 'fulfilled') addItunesList(itunesRuRes.value);
  if (itunesUsRes.status === 'fulfilled') addItunesList(itunesUsRes.value);

  const itunesPool = [...itunesMap.values()];
  const queryNorm = normalizeMusicKey(cleanQuery);

  interface RankedCandidate {
    candidate: KaraokeTrackCandidate;
    rankScore: number;
    dedupeKey: string;
  }

  const ranked: RankedCandidate[] = [];
  const usedItunesIds = new Set<number>();

  // 1) Process LRCLIB candidates and enrich with best matching iTunes audio preview + HD cover
  for (const item of lrcItems) {
    const title = (item.trackName ?? item.name ?? '').trim().slice(0, 96);
    const artist = (item.artistName ?? '').trim().slice(0, 80);
    if (!title || !artist) continue;

    const syncedLyrics = typeof item.syncedLyrics === 'string' ? item.syncedLyrics.trim() : '';
    const plainLyrics = typeof item.plainLyrics === 'string' ? item.plainLyrics.trim() : '';
    if (item.instrumental && !syncedLyrics && !plainLyrics) continue;

    const rawDuration = typeof item.duration === 'number' && Number.isFinite(item.duration) ? item.duration : 0;
    const normTitle = normalizeMusicKey(title);
    const normArtist = normalizeMusicKey(artist);

    let bestItunes: ItunesSongItem | null = null;
    let bestMatchScore = 0;
    for (const it of itunesPool) {
      const s = scoreMatchItunesToLrc(normTitle, normArtist, rawDuration, it);
      if (s > bestMatchScore) {
        bestMatchScore = s;
        bestItunes = it;
      }
    }

    if (bestItunes?.trackId) {
      usedItunesIds.add(bestItunes.trackId);
    }

    const durationSec = Math.round(
      rawDuration > 10
        ? rawDuration
        : bestItunes?.trackTimeMillis
          ? bestItunes.trackTimeMillis / 1000
          : 180,
    );

    const parsedSynced = syncedLyrics ? parseLrcLyrics(syncedLyrics, durationSec) : [];
    const hasSynced = parsedSynced.length >= 2;
    const lines = hasSynced
      ? parsedSynced
      : plainLyrics
        ? parsePlainLyricsToLines(plainLyrics, durationSec)
        : [];

    const previewUrl = bestItunes?.previewUrl?.trim() ?? '';
    const artworkUrl = upgradeArtworkUrl(bestItunes?.artworkUrl100 ?? bestItunes?.artworkUrl60);
    const album = (item.albumName ?? bestItunes?.collectionName ?? '').trim().slice(0, 96);
    const id = item.id !== undefined ? `lrc-${item.id}` : `lrc-${randomBytes(4).toString('hex')}`;

    const candidate: KaraokeTrackCandidate = {
      id,
      title,
      artist,
      album,
      durationSec: Math.max(15, Math.min(900, durationSec)),
      previewUrl,
      artworkUrl,
      syncedLyrics,
      plainLyrics,
      lines,
      hasSynced,
    };

    const tierBonus =
      hasSynced && previewUrl
        ? 1_000
        : hasSynced
          ? 600
          : previewUrl && lines.length > 0
            ? 350
            : lines.length > 0
              ? 180
              : 50;

    const lineQualityBonus = Math.min(40, lines.length);
    const relevanceBonus = scoreQueryRelevance(queryNorm, title, artist);
    const rankScore = tierBonus + bestMatchScore + lineQualityBonus + relevanceBonus;
    const dedupeKey = `${normArtist}::${normTitle}`;

    ranked.push({ candidate, rankScore, dedupeKey });
  }

  // 2) Include unmatched iTunes preview tracks as fallback (for songs without LRCLIB hits yet)
  for (const it of itunesPool) {
    if (it.trackId && usedItunesIds.has(it.trackId)) continue;
    const title = (it.trackName ?? '').trim().slice(0, 96);
    const artist = (it.artistName ?? '').trim().slice(0, 80);
    const previewUrl = (it.previewUrl ?? '').trim();
    if (!title || !artist || !previewUrl) continue;

    const normTitle = normalizeMusicKey(title);
    const normArtist = normalizeMusicKey(artist);
    const dedupeKey = `${normArtist}::${normTitle}`;
    const durationSec = it.trackTimeMillis ? Math.round(it.trackTimeMillis / 1000) : 180;

    const candidate: KaraokeTrackCandidate = {
      id: `it-${it.trackId ?? randomBytes(4).toString('hex')}`,
      title,
      artist,
      album: (it.collectionName ?? '').trim().slice(0, 96),
      durationSec: Math.max(15, Math.min(900, durationSec)),
      previewUrl,
      artworkUrl: upgradeArtworkUrl(it.artworkUrl100 ?? it.artworkUrl60),
      syncedLyrics: '',
      plainLyrics: '',
      lines: [],
      hasSynced: false,
    };

    const relevanceBonus = scoreQueryRelevance(queryNorm, title, artist);
    ranked.push({ candidate, rankScore: 220 + relevanceBonus, dedupeKey });
  }

  ranked.sort((a, b) => b.rankScore - a.rankScore);

  // Deduplicate keeping highest-ranked variant per normalized artist+title
  const seenKeys = new Set<string>();
  const results: KaraokeTrackCandidate[] = [];
  for (const item of ranked) {
    if (seenKeys.has(item.dedupeKey)) continue;
    seenKeys.add(item.dedupeKey);
    results.push(item.candidate);
    if (results.length >= 15) break;
  }

  // Cache bounded FIFO
  if (searchCache.size >= MAX_SEARCH_CACHE_ENTRIES) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(cacheKey, { ts: Date.now(), results });
  return results;
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. SSRF-SAFE ITUNES AUDIO PREVIEW PROXY (ZERO CORS TAINT FOR AUDIO CONTEXT)
// ═══════════════════════════════════════════════════════════════════════════

const PROXY_TIMEOUT_MS = 10_000;
const MAX_PROXY_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_PROXY_REDIRECTS = 3;
const MAX_PROXY_CACHE_BYTES = 15 * 1024 * 1024;
const MAX_PROXY_CACHE_ENTRIES = 20;

const ALLOWED_MZSTATIC_RE = /^(?:[a-z0-9-]+\.)+mzstatic\.com$/;

interface CachedProxyAudio {
  buf: Buffer;
  mime: string;
}

const proxyAudioCache = new Map<string, CachedProxyAudio>();
let proxyCacheBytes = 0;

function isPrivateOrLocalIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (
    lower === '::1' ||
    lower === '::' ||
    lower === '0.0.0.0' ||
    lower.startsWith('fe80:') ||
    lower.startsWith('fc') ||
    lower.startsWith('fd')
  ) {
    return true;
  }
  const mappedV4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(lower);
  const v4 = mappedV4?.[1] ?? lower;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(v4);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

export function isAllowedKaraokePreviewUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.port && parsed.port !== '443') return false;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    return host === 'audio-ssl.itunes.apple.com' || ALLOWED_MZSTATIC_RE.test(host);
  } catch {
    return false;
  }
}

async function assertSafeApplePreviewUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Некорректный URL аудио-превью.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Разрешены только HTTPS-ссылки Apple/iTunes аудио.');
  }
  if (parsed.username || parsed.password || (parsed.port && parsed.port !== '443')) {
    throw new Error('Недопустимые параметры адреса аудио-превью.');
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (host !== 'audio-ssl.itunes.apple.com' && !ALLOWED_MZSTATIC_RE.test(host)) {
    throw new Error('Прокси разрешён только для доменов audio-ssl.itunes.apple.com и *.mzstatic.com.');
  }
  if (isIP(host) !== 0) {
    throw new Error('Прямые IP-адреса запрещены.');
  }

  const records = await lookup(host, { all: true }).catch(() => []);
  if (records.length === 0 || records.some((r) => isPrivateOrLocalIp(r.address))) {
    throw new Error('Не удалось безопасно разрешить адрес аудио-сервера.');
  }
  return parsed;
}

/**
 * Безопасно скачивает 30-секундное превью строго с `audio-ssl.itunes.apple.com` / `*.mzstatic.com`,
 * чтобы браузерный `AudioContext` + Mid-Side Vocal Remover работали без CORS-ограничений.
 */
export async function searchKaraokeAudioProxy(previewUrl: string): Promise<{ buf: Buffer; mime: string }> {
  const cleanUrl = previewUrl.trim();
  if (!cleanUrl || cleanUrl.length > 1000) {
    throw new Error('Отсутствует URL аудио-превью.');
  }

  const cached = proxyAudioCache.get(cleanUrl);
  if (cached) {
    return { buf: cached.buf, mime: cached.mime };
  }

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), PROXY_TIMEOUT_MS);

  try {
    let currentUrl = await assertSafeApplePreviewUrl(cleanUrl);
    let response: Response | null = null;

    for (let hop = 0; hop <= MAX_PROXY_REDIRECTS; hop++) {
      const res = await fetch(currentUrl.toString(), {
        signal: ac.signal,
        redirect: 'manual',
        headers: {
          'user-agent': KARAOKE_USER_AGENT,
          accept: 'audio/*,*/*;q=0.8',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc || hop === MAX_PROXY_REDIRECTS) {
          throw new Error('Некорректный редирект аудио-превью.');
        }
        const nextUrl = new URL(loc, currentUrl);
        currentUrl = await assertSafeApplePreviewUrl(nextUrl.toString());
        continue;
      }

      response = res;
      break;
    }

    if (!response || !response.ok) {
      throw new Error(`Не удалось загрузить аудио-превью (HTTP ${response?.status ?? 502}).`);
    }

    const declaredLen = Number(response.headers.get('content-length') ?? 0);
    if (Number.isFinite(declaredLen) && declaredLen > MAX_PROXY_AUDIO_BYTES) {
      throw new Error('Аудио-превью превышает лимит 10 МБ.');
    }

    const chunks: Buffer[] = [];
    let total = 0;
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        total += value.byteLength;
        if (total > MAX_PROXY_AUDIO_BYTES) {
          await reader.cancel().catch(() => {});
          throw new Error('Аудио-превью превышает лимит 10 МБ.');
        }
        chunks.push(Buffer.from(value));
      }
    } else {
      const ab = await response.arrayBuffer();
      if (ab.byteLength > MAX_PROXY_AUDIO_BYTES) {
        throw new Error('Аудио-превью превышает лимит 10 МБ.');
      }
      total = ab.byteLength;
      chunks.push(Buffer.from(ab));
    }

    if (total < 128) {
      throw new Error('Пустой аудио-ответ от сервера превью.');
    }

    const rawCt = (response.headers.get('content-type') ?? 'audio/mp4').split(';')[0]?.trim().toLowerCase() ?? '';
    const mime = rawCt.startsWith('audio/') ? rawCt : 'audio/mp4';
    const buf = Buffer.concat(chunks, total);

    // FIFO cache so every player in the room gets instant playback without re-fetching Apple
    while (
      proxyAudioCache.size > 0 &&
      (proxyCacheBytes + buf.length > MAX_PROXY_CACHE_BYTES || proxyAudioCache.size >= MAX_PROXY_CACHE_ENTRIES)
    ) {
      const oldestKey = proxyAudioCache.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = proxyAudioCache.get(oldestKey);
      proxyAudioCache.delete(oldestKey);
      if (oldest) proxyCacheBytes = Math.max(0, proxyCacheBytes - oldest.buf.length);
    }
    proxyAudioCache.set(cleanUrl, { buf, mime });
    proxyCacheBytes += buf.length;

    return { buf, mime };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Таймаут загрузки аудио-превью iTunes.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. FIFO IN-MEMORY BACKING TRACK AUDIO STORE (MAX 15 MB/FILE, 30 MB TOTAL)
// ═══════════════════════════════════════════════════════════════════════════

export const MAX_KARAOKE_AUDIO_BYTES = 15 * 1024 * 1024;
export const MAX_KARAOKE_STORE_BYTES = 30 * 1024 * 1024;
const MAX_KARAOKE_STORE_ENTRIES = 40;
const KARAOKE_AUDIO_ID_RE = /^kaud-[0-9a-f]{16}$/;

interface StoredKaraokeAudio {
  buf: Buffer;
  mime: string;
}

const karaokeAudioStore = new Map<string, StoredKaraokeAudio>();
let karaokeStoreBytes = 0;

export function sanitizeKaraokeAudioMime(rawMime: string | undefined): string {
  const base = (rawMime ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  switch (base) {
    case 'audio/mpeg':
    case 'audio/mp3':
      return 'audio/mpeg';
    case 'audio/wav':
    case 'audio/x-wav':
    case 'audio/wave':
      return 'audio/wav';
    case 'audio/ogg':
    case 'application/ogg':
      return 'audio/ogg';
    case 'audio/mp4':
    case 'audio/x-m4a':
    case 'audio/m4a':
      return 'audio/mp4';
    case 'audio/webm':
    case 'video/webm':
      return 'audio/webm';
    case 'audio/aac':
      return 'audio/aac';
    case 'audio/flac':
      return 'audio/flac';
    default:
      return 'audio/mpeg';
  }
}

export function isValidKaraokeAudioId(id: string): boolean {
  return KARAOKE_AUDIO_ID_RE.test(id);
}

/** Сохраняет загруженную хостом минусовку/песню (`.mp3`/`.wav`/`.ogg`) в RAM с FIFO-вытеснением (≤ 30 МБ). */
export function saveKaraokeAudio(buf: Buffer, mime: string): string {
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    throw new Error('Пустой аудиофайл.');
  }
  if (buf.length > MAX_KARAOKE_AUDIO_BYTES) {
    throw new Error('Аудиофайл превышает лимит 15 МБ.');
  }

  while (
    karaokeAudioStore.size > 0 &&
    (karaokeStoreBytes + buf.length > MAX_KARAOKE_STORE_BYTES || karaokeAudioStore.size >= MAX_KARAOKE_STORE_ENTRIES)
  ) {
    const oldestKey = karaokeAudioStore.keys().next().value;
    if (oldestKey === undefined) break;
    const oldest = karaokeAudioStore.get(oldestKey);
    karaokeAudioStore.delete(oldestKey);
    if (oldest) {
      karaokeStoreBytes = Math.max(0, karaokeStoreBytes - oldest.buf.length);
    }
  }

  const id = `kaud-${randomBytes(8).toString('hex')}`;
  const safeMime = sanitizeKaraokeAudioMime(mime);
  karaokeAudioStore.set(id, { buf, mime: safeMime });
  karaokeStoreBytes += buf.length;
  return id;
}

export function getKaraokeAudio(id: string): { buf: Buffer; mime: string } | null {
  if (!isValidKaraokeAudioId(id)) return null;
  const found = karaokeAudioStore.get(id);
  return found ? { buf: found.buf, mime: found.mime } : null;
}

export function getKaraokeAudioStoreStats(): { count: number; totalBytes: number; maxBytes: number } {
  return {
    count: karaokeAudioStore.size,
    totalBytes: karaokeStoreBytes,
    maxBytes: MAX_KARAOKE_STORE_BYTES,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. YOUTUBE VIDEO ID PARSER
// ═══════════════════════════════════════════════════════════════════════════

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function parseKaraokeYoutubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (YT_ID_RE.test(trimmed)) return trimmed;

  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const seg = u.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
      return YT_ID_RE.test(seg) ? seg : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
      const v = u.searchParams.get('v') ?? '';
      if (YT_ID_RE.test(v)) return v;
      const m = /^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/.exec(u.pathname);
      if (m?.[1]) return m[1];
    }
  } catch {
    return null;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. LIGHTWEIGHT P2P WEBRTC VOICE SIGNALING HUB (SSE + POST PER ROOM)
// ═══════════════════════════════════════════════════════════════════════════

const VOICE_ROOM_ID_RE = /^[A-Z0-9_-]{3,32}$/;
const VOICE_PEER_ID_RE = /^[a-zA-Z0-9_-]{3,48}$/;
const MAX_VOICE_ROOMS = 120;
const MAX_VOICE_PEERS_PER_ROOM = 16;
const VOICE_ROOM_IDLE_TTL_MS = 30 * 60_000;
const VOICE_ROOM_GC_MS = 60_000;
export const MAX_KARAOKE_SIGNAL_BYTES = 64_000;

export interface KaraokeVoicePeerPublic {
  peerId: string;
  name: string;
  avatar: string;
  color: string;
  muted: boolean;
  joinedAt: number;
}

export interface KaraokeVoicePeerClient {
  readonly peerId: string;
  readonly name: string;
  readonly avatar: string;
  readonly color: string;
  muted: boolean;
  readonly joinedAt: number;
  write(chunk: string): void;
  close(): void;
}

interface KaraokeVoiceRoom {
  readonly roomId: string;
  readonly peers: Map<string, KaraokeVoicePeerClient>;
  lastActivityAt: number;
}

export function sanitizeKaraokeVoiceRoomId(raw: string): string | null {
  const norm = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  return VOICE_ROOM_ID_RE.test(norm) ? norm : null;
}

export function isValidKaraokePeerId(raw: string): boolean {
  return VOICE_PEER_ID_RE.test(raw.trim());
}

export function formatKaraokeVoiceSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function listVoicePeers(room: KaraokeVoiceRoom): KaraokeVoicePeerPublic[] {
  const list: KaraokeVoicePeerPublic[] = [];
  for (const peer of room.peers.values()) {
    list.push({
      peerId: peer.peerId,
      name: peer.name,
      avatar: peer.avatar,
      color: peer.color,
      muted: peer.muted,
      joinedAt: peer.joinedAt,
    });
  }
  list.sort((a, b) => a.joinedAt - b.joinedAt);
  return list;
}

/**
 * In-memory WebRTC сигналинг для комнат караоке (аналог Squad P2P Drop):
 * хранит только SSE-хендлы пиров, 0 байт голоса проходит через сервер — живой звук идёт напрямую P2P!
 */
export class KaraokeVoiceSignalHub {
  private readonly rooms = new Map<string, KaraokeVoiceRoom>();
  private readonly gcTimer: ReturnType<typeof setInterval>;

  constructor() {
    this.gcTimer = setInterval(() => this.runGc(), VOICE_ROOM_GC_MS);
    this.gcTimer.unref?.();
  }

  private runGc(): void {
    const now = Date.now();
    for (const [roomId, room] of this.rooms) {
      const idleMs = now - room.lastActivityAt;
      if (idleMs >= VOICE_ROOM_IDLE_TTL_MS) {
        for (const peer of [...room.peers.values()]) {
          peer.close();
        }
        this.rooms.delete(roomId);
      } else if (room.peers.size === 0 && idleMs >= 60_000) {
        this.rooms.delete(roomId);
      }
    }
  }

  private getOrCreateRoom(roomId: string): KaraokeVoiceRoom | null {
    const existing = this.rooms.get(roomId);
    if (existing) {
      existing.lastActivityAt = Date.now();
      return existing;
    }

    if (this.rooms.size >= MAX_VOICE_ROOMS) {
      this.runGc();
    }
    if (this.rooms.size >= MAX_VOICE_ROOMS) {
      let oldestEmptyId: string | null = null;
      let oldestTs = Number.POSITIVE_INFINITY;
      for (const [id, r] of this.rooms) {
        if (r.peers.size === 0 && r.lastActivityAt < oldestTs) {
          oldestTs = r.lastActivityAt;
          oldestEmptyId = id;
        }
      }
      if (oldestEmptyId) this.rooms.delete(oldestEmptyId);
    }
    if (this.rooms.size >= MAX_VOICE_ROOMS) return null;

    const created: KaraokeVoiceRoom = {
      roomId,
      peers: new Map(),
      lastActivityAt: Date.now(),
    };
    this.rooms.set(roomId, created);
    return created;
  }

  private broadcastPeers(room: KaraokeVoiceRoom): void {
    const peers = listVoicePeers(room);
    const ts = Date.now();
    for (const peer of [...room.peers.values()]) {
      peer.write(
        formatKaraokeVoiceSse('voice_peers', {
          roomId: room.roomId,
          selfPeerId: peer.peerId,
          peers,
          ts,
        }),
      );
    }
  }

  attachPeer(
    rawRoomId: string,
    client: KaraokeVoicePeerClient,
  ): { ok: true; roomId: string; peers: KaraokeVoicePeerPublic[] } | { ok: false; error: string; status: number } {
    const roomId = sanitizeKaraokeVoiceRoomId(rawRoomId);
    if (!roomId) return { ok: false, error: 'Некорректный код голосовой комнаты.', status: 400 };
    if (!isValidKaraokePeerId(client.peerId)) {
      return { ok: false, error: 'Некорректный peerId.', status: 400 };
    }

    const room = this.getOrCreateRoom(roomId);
    if (!room) {
      return { ok: false, error: 'Достигнут лимит голосовых комнат караоке.', status: 503 };
    }

    const replacing = room.peers.has(client.peerId);
    if (!replacing && room.peers.size >= MAX_VOICE_PEERS_PER_ROOM) {
      return { ok: false, error: `В голосовом канале уже максимум участников (${MAX_VOICE_PEERS_PER_ROOM}).`, status: 409 };
    }

    const previous = room.peers.get(client.peerId);
    room.peers.set(client.peerId, client);
    room.lastActivityAt = Date.now();

    if (previous && previous !== client) {
      previous.close();
    }

    this.broadcastPeers(room);
    return { ok: true, roomId, peers: listVoicePeers(room) };
  }

  detachPeer(rawRoomId: string, peerId: string, client: KaraokeVoicePeerClient): void {
    const roomId = sanitizeKaraokeVoiceRoomId(rawRoomId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;
    if (room.peers.get(peerId) === client) {
      room.peers.delete(peerId);
      room.lastActivityAt = Date.now();
      if (room.peers.size > 0) {
        this.broadcastPeers(room);
      }
    }
  }

  setPeerMuted(
    rawRoomId: string,
    peerId: string,
    muted: boolean,
  ): { ok: true } | { ok: false; error: string; status: number } {
    const roomId = sanitizeKaraokeVoiceRoomId(rawRoomId);
    if (!roomId) return { ok: false, error: 'Некорректный код комнаты.', status: 400 };
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Голосовая комната не найдена.', status: 404 };
    const peer = room.peers.get(peerId);
    if (!peer) return { ok: false, error: 'Участник не подключён к голосовому каналу.', status: 404 };

    peer.muted = muted;
    room.lastActivityAt = Date.now();
    this.broadcastPeers(room);
    return { ok: true };
  }

  relaySignal(
    rawRoomId: string,
    input: { fromPeerId: string; toPeerId: string; payload: Record<string, unknown> },
  ): { ok: true } | { ok: false; error: string; status: number } {
    const roomId = sanitizeKaraokeVoiceRoomId(rawRoomId);
    if (!roomId) return { ok: false, error: 'Некорректный код комнаты.', status: 400 };
    const { fromPeerId, toPeerId, payload } = input;
    if (!isValidKaraokePeerId(fromPeerId) || !isValidKaraokePeerId(toPeerId)) {
      return { ok: false, error: 'Некорректные идентификаторы пиров.', status: 400 };
    }
    if (fromPeerId === toPeerId) {
      return { ok: false, error: 'Нельзя отправить WebRTC-сигнал самому себе.', status: 400 };
    }

    const serialized = JSON.stringify(payload);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_KARAOKE_SIGNAL_BYTES) {
      return { ok: false, error: 'Размер WebRTC-сигнала превышает лимит 64 КБ.', status: 413 };
    }

    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Голосовая комната не найдена.', status: 404 };

    const sender = room.peers.get(fromPeerId);
    if (!sender) return { ok: false, error: 'Отправитель не подключён к голосовой комнате.', status: 403 };

    const target = room.peers.get(toPeerId);
    if (!target) return { ok: false, error: 'Получатель не в сети.', status: 404 };

    room.lastActivityAt = Date.now();
    target.write(
      formatKaraokeVoiceSse('voice_signal', {
        roomId,
        fromPeerId,
        fromName: sender.name,
        toPeerId,
        payload,
        ts: Date.now(),
      }),
    );
    return { ok: true };
  }

  getRoomPeers(rawRoomId: string): KaraokeVoicePeerPublic[] {
    const roomId = sanitizeKaraokeVoiceRoomId(rawRoomId);
    if (!roomId) return [];
    const room = this.rooms.get(roomId);
    return room ? listVoicePeers(room) : [];
  }

  closeAll(): void {
    clearInterval(this.gcTimer);
    for (const room of this.rooms.values()) {
      for (const peer of [...room.peers.values()]) {
        peer.close();
      }
    }
    this.rooms.clear();
  }
}

export const karaokeVoiceHub = new KaraokeVoiceSignalHub();
