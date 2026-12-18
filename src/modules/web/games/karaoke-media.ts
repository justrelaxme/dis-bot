import { randomBytes } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import {
  deLeet,
  extractRutubeArtistHints,
  fetchDeezerTracks,
  flipKeyboardLayout,
  isFuzzyTextClose,
  matchesCensoredText,
  resolveMusicEntitiesYandex,
  stripCensorStars,
  transliterateRuToLat,
  type DeezerTrackItem,
  type YandexMusicTrack,
} from './smart-search.js';

/**
 * Медиа-ядро и WebRTC-сигналинг для «🎤 Караоке-Клуб» (`karaoke`, `/games/karaoke`):
 * 1. Умный параллельный поиск: Yandex Music (канонические артисты/каталоги, leet-speak, кириллица) + LRCLIB.net (LRC) + iTunes + Deezer (30с превью + HD-обложки).
 * 2. Автоматический резолвер полных треков и студийных минусовок (Rutube API + YouTube InnerTube, 0 ключей, LRU-кэш 30 мин).
 * 3. Парсер LRC-формата `[mm:ss.xx]` / `[mm:ss.xxx]` без наложения строк (`endSec <= next.startSec - 0.02`) и с авто-детекцией припевов (`chorus`) и бриджей (`bridge`).
 * 4. Безопасный SSRF-защищённый прокси превью (строго `audio-ssl.itunes.apple.com`, `*.mzstatic.com`, `*.dzcdn.net`) для AudioContext без CORS taint.
 * 5. Ограниченное FIFO-хранилище в RAM (макс. 15 МБ/файл, 30 МБ всего) для пользовательских минусовок `.mp3`/`.wav`/`.ogg`.
 * 6. Лёгкий in-memory WebRTC-сигналинг (SSE + POST) для живого P2P-войса комнаты (< 50 мс).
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
  fxTag?: string;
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
 * вычисляет `endSec` строго без наложения на следующую строку (`<= next.startSec - 0.02`) и определяет припевы (`chorus`).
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
    let endSec: number;
    if (next) {
      const maxAllowed = Math.max(curr.startSec + 0.35, next.startSec - 0.02);
      const boundedDur = Math.min(8.5, Math.max(0.35, next.startSec - curr.startSec - 0.02));
      endSec = round2(Math.min(maxAllowed, curr.startSec + boundedDur));
    } else {
      const rawEnd =
        safeTotalDur !== undefined && safeTotalDur > curr.startSec + 0.5 ? safeTotalDur : curr.startSec + 4.2;
      const clampedDur = Math.max(1.8, Math.min(8.0, rawEnd - curr.startSec));
      endSec = round2(curr.startSec + clampedDur);
    }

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
    let endSec: number;
    if (next) {
      const maxAllowed = Math.max(item.startSec + 0.35, next.startSec - 0.02);
      const boundedDur = Math.min(8.5, Math.max(0.35, next.startSec - item.startSec - 0.02));
      endSec = round2(Math.min(maxAllowed, item.startSec + boundedDur));
    } else {
      const dur = Math.max(1.8, Math.min(8.0, Math.min(4.5, slot)));
      endSec = round2(item.startSec + dur);
    }
    return {
      id: `kp-${idx + 1}`,
      startSec: item.startSec,
      endSec,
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

interface AudioPreviewItem {
  readonly source: 'itunes' | 'deezer';
  readonly key: string;
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly album: string;
  readonly durationSec: number;
  readonly previewUrl: string;
  readonly artworkUrl: string;
}

const searchCache = new Map<string, { ts: number; results: KaraokeTrackCandidate[] }>();

const TITLE_NOISE_BRACKETS_RE =
  /\s*[\[(](?:feat\.?|ft\.?|prod\.?|remaster(?:ed)?|radio edit|official(?:\s+(?:music\s+)?(?:video|audio|lyric(?:s)?))?|lyric(?:\s+video)?|live|acoustic|deluxe|version|bonus|mono|stereo|explicit|clean)[^\]()]*[\])]/gi;

function normalizeMusicKey(raw: string): string {
  return deLeet(raw)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(TITLE_NOISE_BRACKETS_RE, ' ')
    .replace(/\s+-\s+(?:remaster(?:ed)?|radio edit|live|single version|album version).*$/i, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanDisplayTitle(raw: string): string {
  return raw
    .replace(/\s*[\[(](?:official\s+(?:music\s+)?(?:video|audio)|lyric\s+video)[^\]()]*[\])]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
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

function stripLeadingArtistFromTitle(rawTitle: string, rawArtist: string): string {
  let title = rawTitle.trim();
  const artist = rawArtist.trim();
  if (!title || !artist) return title;

  const artistNorm = normalizeMusicKey(artist);
  const artistParts = artist
    .split(/(?:,|&|\bfeat\.?\b|\bft\.?\b|\bx\b|×)/i)
    .map((p) => normalizeMusicKey(p))
    .filter((p) => p.length >= 2);
  const escaped = artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const directRe = new RegExp(`^${escaped}\\s*[-\\u2013\\u2014]\\s*(.+)$`, 'i');

  // Loop up to 2 times to also clean doubled prefixes like "madk1d - madk1d - Барыга"
  for (let pass = 0; pass < 2; pass++) {
    const directMatch = directRe.exec(title);
    if (directMatch?.[1]) {
      const stripped = directMatch[1].trim();
      if (stripped.length >= 2) {
        title = stripped;
        continue;
      }
    }

    let strippedThisPass = false;
    if (artistNorm) {
      for (let i = 0; i < title.length; i++) {
        const ch = title[i];
        if (ch !== '-' && ch !== '\u2013' && ch !== '\u2014') continue;
        const prefixRaw = title.slice(0, i).trim();
        if (!prefixRaw) continue;
        const prefixNorm = normalizeMusicKey(prefixRaw);
        const prefixParts = prefixRaw
          .split(/(?:,|&|\bfeat\.?\b|\bft\.?\b|\bx\b|×)/i)
          .map((p) => normalizeMusicKey(p))
          .filter((p) => p.length >= 2);

        const exactPrefixMatch =
          prefixNorm === artistNorm ||
          (artistNorm.length >= 3 && prefixParts.includes(artistNorm)) ||
          (artistParts.length > 0 && prefixParts.length > 0 && artistParts.some((ap) => prefixParts.includes(ap)));

        if (exactPrefixMatch) {
          const stripped = title.slice(i + 1).trim();
          if (stripped.length >= 2) {
            title = stripped;
            strippedThisPass = true;
            break;
          }
        }
      }
    }
    if (!strippedThisPass) break;
  }

  return cleanDisplayTitle(title) || title;
}

function scoreNormalizedTitleMatch(a: string, b: string, rawA?: string, rawB?: string): number {
  if (!a || !b) return 0;
  if (a === b) return 60;
  if (rawA && rawB && (rawA.includes('*') || rawB.includes('*')) && matchesCensoredText(rawA, rawB)) {
    return 58;
  }
  if (a.length >= 4 && (b.includes(a) || a.includes(b))) return 44;
  return Math.round(tokenJaccard(a, b) * 48);
}

function scoreMatchAudioToLrc(
  lrcRawTitle: string,
  lrcNormTitle: string,
  lrcNormArtist: string,
  lrcDurationSec: number,
  audio: AudioPreviewItem,
): number {
  const audioTitle = normalizeMusicKey(audio.title);
  const audioArtist = normalizeMusicKey(audio.artist);
  if (!audioTitle || !audioArtist) return 0;

  let titleScore = scoreNormalizedTitleMatch(lrcNormTitle, audioTitle, lrcRawTitle, audio.title);
  if (
    lrcNormArtist.length >= 2 &&
    lrcNormTitle.startsWith(`${lrcNormArtist} `) &&
    lrcNormTitle.length > lrcNormArtist.length + 2
  ) {
    const strippedLrcTitle = lrcNormTitle.slice(lrcNormArtist.length + 1).trim();
    titleScore = Math.max(titleScore, scoreNormalizedTitleMatch(strippedLrcTitle, audioTitle));
  }
  if (titleScore < 24) return 0;

  let artistScore = 0;
  if (lrcNormArtist === audioArtist) {
    artistScore = 50;
  } else if (isFuzzyTextClose(lrcNormArtist, audioArtist)) {
    artistScore = 44;
  } else if (lrcNormArtist.length >= 3 && (audioArtist.includes(lrcNormArtist) || lrcNormArtist.includes(audioArtist))) {
    artistScore = 36;
  } else {
    artistScore = Math.round(tokenJaccard(lrcNormArtist, audioArtist) * 42);
  }

  // Reject mismatches where artist does not match unless title is a long exact match
  if (artistScore < 16 && !(titleScore >= 58 && lrcNormTitle.length >= 8)) {
    return 0;
  }

  let durationBonus = 0;
  if (lrcDurationSec > 0 && audio.durationSec > 0) {
    const diff = Math.abs(lrcDurationSec - audio.durationSec);
    if (diff <= 4) durationBonus = 15;
    else if (diff <= 10) durationBonus = 8;
    else if (diff > 45) durationBonus = -10;
  }

  const previewBonus = audio.previewUrl ? 12 : 0;
  return titleScore + artistScore + durationBonus + previewBonus;
}

function rawArtistMatchesExact(candidateArtist: string, canonicalArtist: string): boolean {
  const target = canonicalArtist.trim().toLowerCase();
  if (!target) return false;
  const candLower = candidateArtist.trim().toLowerCase();
  if (candLower === target) return true;
  const segments = candLower
    .split(/(?:,|&|\bfeat\.?\b|\bft\.?\b|\bx\b|×|\+)/i)
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.includes(target);
}

function primaryArtistBucketKey(artist: string, topYandexArtist: string | null): string {
  if (topYandexArtist && rawArtistMatchesExact(artist, topYandexArtist)) {
    return topYandexArtist.trim().toLowerCase();
  }
  const first = artist
    .split(/(?:,|&|\bfeat\.?\b|\bft\.?\b|\bx\b|×|\+)/i)[0]
    ?.trim()
    .toLowerCase();
  return first || artist.trim().toLowerCase();
}

function scoreQueryRelevance(
  expandedNorms: readonly string[],
  title: string,
  artist: string,
  topYandexArtist: string | null,
  yandexTrackKeys: ReadonlySet<string>,
): number {
  const normArtist = normalizeMusicKey(artist);
  const normTitle = normalizeMusicKey(title);
  const combined = `${normArtist} ${normTitle}`.trim();

  let bestScore = 0;
  for (const queryNorm of expandedNorms) {
    if (!queryNorm) continue;
    const qTokens = queryNorm.split(' ').filter((w) => w.length >= 2);
    if (qTokens.length === 0) continue;
    let hits = 0;
    for (const tok of qTokens) {
      if (combined.includes(tok)) hits++;
    }
    let score = Math.round((hits / qTokens.length) * 30);
    if (normArtist === queryNorm) score += 28;
    else if (normArtist.includes(queryNorm) && queryNorm.length >= 3) score += 16;
    if (score > bestScore) bestScore = score;
  }

  // Strong RU-audience relevance boost when matching Yandex Music's #1 resolved artist (e.g. "madk1d" for "madkid"/"мэдкид")
  if (topYandexArtist) {
    if (rawArtistMatchesExact(artist, topYandexArtist)) {
      bestScore += 120;
    } else if (yandexTrackKeys.has(normTitle) && normTitle.length >= 3) {
      // Collab track in top artist's Yandex catalog (e.g. "villian - ДИНАСТИЯ" featuring madk1d)
      bestScore += 95;
    }
  }

  return bestScore;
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

async function fetchItunesSongs(query: string, country: 'RU' | 'US'): Promise<ItunesSongItem[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=12&country=${country}`;
  const raw = await fetchJsonTimed(url, SEARCH_TIMEOUT_MS);
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { results?: unknown }).results)) {
    return [];
  }
  return (raw as { results: ItunesSongItem[] }).results;
}

function buildExpandedArtistQueries(
  effectiveQuery: string,
  canonicalArtists: readonly string[],
  rutubeHints: readonly string[],
): string[] {
  const out: string[] = [];
  const seenLower = new Set<string>([effectiveQuery.toLowerCase()]);

  const push = (q: string): void => {
    const trimmed = q.replace(/\s+/g, ' ').trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seenLower.has(key)) return;
    seenLower.add(key);
    out.push(trimmed);
  };

  const tokens = effectiveQuery.split(/\s+/).filter(Boolean);

  for (const artist of [...canonicalArtists, ...rutubeHints]) {
    if (out.length >= 2) break;
    const cleanArtist = artist.trim();
    if (!cleanArtist) continue;

    // Multi-word query like "madkid династия" -> replace matching prefix token with canonical "madk1d династия"
    if (tokens.length >= 2) {
      const firstTok = tokens[0]!;
      const rest = tokens.slice(1).join(' ');
      if (isFuzzyTextClose(firstTok, cleanArtist) && firstTok.toLowerCase() !== cleanArtist.toLowerCase()) {
        push(`${cleanArtist} ${rest}`);
        if (out.length >= 2) break;
      }
      const firstTwo = `${tokens[0]} ${tokens[1]}`;
      const restTwo = tokens.slice(2).join(' ');
      if (tokens.length >= 3 && isFuzzyTextClose(firstTwo, cleanArtist) && firstTwo.toLowerCase() !== cleanArtist.toLowerCase()) {
        push(`${cleanArtist} ${restTwo}`);
        if (out.length >= 2) break;
      }
    }

    push(cleanArtist);
  }

  return out.slice(0, 2);
}

/**
 * Умный мульти-источниковый поиск караоке-треков:
 * - авто-исправляет раскладку (`ьфвлшв` -> `madkid`, `rjhjkm b ien` -> `король и шут`);
 * - динамически резолвит канонических артистов (включая leet-speak и ру-сленг: `madkid`/`мэдкид` -> `madk1d`, `френдли таг` -> `FRIENDLY THUG 52 NGG`) через Yandex Music + Rutube fallback;
 * - объединяет синхронизированные тексты (`LRCLIB.net`), 30с аудио-превью (`iTunes` + `Deezer`) и каталог `Yandex Music` с балансировкой разнообразия артистов.
 */
export async function searchKaraokeTracks(query: string): Promise<KaraokeTrackCandidate[]> {
  const cleanQuery = query.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!cleanQuery) return [];

  const cacheKey = cleanQuery.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < SEARCH_CACHE_TTL_MS) {
    return cached.results;
  }

  const flippedQuery = flipKeyboardLayout(cleanQuery);
  const effectiveQuery = flippedQuery ?? cleanQuery;
  const hasCyrillic = /[а-яё]/i.test(effectiveQuery);

  // Round 1: Parallel Yandex Music + LRCLIB + iTunes + Deezer
  const [ymRes, lrcRes, itunesRuRes, deezerRes, itunesUsRes] = await Promise.allSettled([
    resolveMusicEntitiesYandex(effectiveQuery),
    fetchLrcLibTracks(effectiveQuery),
    fetchItunesSongs(effectiveQuery, 'RU'),
    fetchDeezerTracks(effectiveQuery, 14),
    hasCyrillic ? Promise.resolve([] as ItunesSongItem[]) : fetchItunesSongs(effectiveQuery, 'US'),
  ]);

  const ym =
    ymRes.status === 'fulfilled'
      ? ymRes.value
      : { canonicalArtists: [] as readonly string[], topArtistName: null, tracks: [] as readonly YandexMusicTrack[] };

  const lrcRawList: LrcLibItem[] = lrcRes.status === 'fulfilled' ? [...lrcRes.value] : [];
  const itunesRawList: ItunesSongItem[] = [
    ...(itunesRuRes.status === 'fulfilled' ? itunesRuRes.value : []),
    ...(itunesUsRes.status === 'fulfilled' ? itunesUsRes.value : []),
  ];
  const deezerRawList: DeezerTrackItem[] = deezerRes.status === 'fulfilled' ? [...deezerRes.value] : [];

  // Round 2: Dynamic canonical expansion (e.g. "madkid" / "мэдкид" -> "madk1d", "френдли таг" -> "FRIENDLY THUG 52 NGG")
  let rutubeHints: string[] = [];
  const hasDistinctYandexArtist = ym.canonicalArtists.some(
    (a) => a.toLowerCase() !== effectiveQuery.toLowerCase(),
  );
  if (!hasDistinctYandexArtist && lrcRawList.length + itunesRawList.length + deezerRawList.length < 5) {
    rutubeHints = await extractRutubeArtistHints(effectiveQuery);
  }

  const expandedQueries = buildExpandedArtistQueries(effectiveQuery, ym.canonicalArtists, rutubeHints);
  if (expandedQueries.length === 0) {
    const deLeeted = deLeet(effectiveQuery);
    if (deLeeted.toLowerCase() !== effectiveQuery.toLowerCase()) {
      expandedQueries.push(deLeeted);
    } else if (hasCyrillic && lrcRawList.length + itunesRawList.length + deezerRawList.length < 4) {
      const translit = transliterateRuToLat(effectiveQuery);
      if (translit && translit.toLowerCase() !== effectiveQuery.toLowerCase()) {
        expandedQueries.push(translit);
      }
    }
  }

  if (expandedQueries.length > 0) {
    const round2Tasks = expandedQueries.flatMap((eq) => [
      fetchLrcLibTracks(eq).then((items) => ({ kind: 'lrc' as const, items })),
      fetchItunesSongs(eq, 'RU').then((items) => ({ kind: 'itunes' as const, items })),
      fetchDeezerTracks(eq, 14).then((items) => ({ kind: 'deezer' as const, items })),
    ]);
    const round2Res = await Promise.allSettled(round2Tasks);
    for (const r of round2Res) {
      if (r.status !== 'fulfilled') continue;
      if (r.value.kind === 'lrc') lrcRawList.push(...r.value.items);
      else if (r.value.kind === 'itunes') itunesRawList.push(...r.value.items);
      else deezerRawList.push(...r.value.items);
    }
  }

  // Deduplicate LRCLIB items
  const seenLrcIds = new Set<string>();
  const lrcItems: LrcLibItem[] = [];
  for (const item of lrcRawList) {
    const key =
      item.id !== undefined ? `id:${item.id}` : `${item.artistName ?? ''}::${item.trackName ?? item.name ?? ''}`;
    if (seenLrcIds.has(key)) continue;
    seenLrcIds.add(key);
    lrcItems.push(item);
  }

  // Build unified audio preview pool (iTunes + Deezer)
  const audioMap = new Map<string, AudioPreviewItem>();
  const addAudioItem = (item: AudioPreviewItem): void => {
    const existing = audioMap.get(item.key);
    if (!existing || (!existing.previewUrl && item.previewUrl)) {
      audioMap.set(item.key, item);
    }
  };

  for (const it of itunesRawList) {
    if (!it.trackName || !it.artistName) continue;
    const key = it.trackId
      ? `it:${it.trackId}`
      : `it:${normalizeMusicKey(it.artistName)}::${normalizeMusicKey(it.trackName)}`;
    addAudioItem({
      source: 'itunes',
      key,
      id: `it-${it.trackId ?? randomBytes(4).toString('hex')}`,
      title: it.trackName.trim().slice(0, 96),
      artist: it.artistName.trim().slice(0, 80),
      album: (it.collectionName ?? '').trim().slice(0, 96),
      durationSec: it.trackTimeMillis ? Math.round(it.trackTimeMillis / 1000) : 180,
      previewUrl: (it.previewUrl ?? '').trim(),
      artworkUrl: upgradeArtworkUrl(it.artworkUrl100 ?? it.artworkUrl60),
    });
  }

  for (const dz of deezerRawList) {
    if (!dz.title || !dz.artist) continue;
    const key = `dz:${dz.id}`;
    addAudioItem({
      source: 'deezer',
      key,
      id: `dz-${dz.id}`,
      title: dz.title.trim().slice(0, 96),
      artist: dz.artist.trim().slice(0, 80),
      album: dz.album.trim().slice(0, 96),
      durationSec: dz.durationSec,
      previewUrl: dz.previewUrl.trim(),
      artworkUrl: dz.artworkUrl.trim(),
    });
  }

  const audioPool = [...audioMap.values()];

  const expandedNorms: string[] = [];
  const seenExpandedNorms = new Set<string>();
  for (const q of [effectiveQuery, ym.topArtistName ?? '', ...expandedQueries]) {
    const norm = normalizeMusicKey(q);
    if (norm && !seenExpandedNorms.has(norm)) {
      seenExpandedNorms.add(norm);
      expandedNorms.push(norm);
    }
  }

  const yandexTrackTitleKeys = new Set<string>();
  const yandexArtworkByTitle = new Map<string, string>();
  for (const yt of ym.tracks) {
    const nt = normalizeMusicKey(yt.title);
    if (nt) {
      yandexTrackTitleKeys.add(nt);
      if (yt.artworkUrl && !yandexArtworkByTitle.has(nt)) {
        yandexArtworkByTitle.set(nt, yt.artworkUrl);
      }
    }
  }

  interface RankedCandidate {
    candidate: KaraokeTrackCandidate;
    rankScore: number;
    normArtist: string;
    normTitle: string;
    primaryArtistKey: string;
  }

  const ranked: RankedCandidate[] = [];
  const usedAudioKeys = new Set<string>();

  // 1) Process LRCLIB candidates and enrich with best matching iTunes/Deezer audio preview + HD cover
  for (const item of lrcItems) {
    const rawTitle = (item.trackName ?? item.name ?? '').trim();
    const artist = (item.artistName ?? '').trim().slice(0, 80);
    const title = stripLeadingArtistFromTitle(rawTitle, artist).slice(0, 96);
    if (!title || !artist) continue;

    const syncedLyrics = typeof item.syncedLyrics === 'string' ? item.syncedLyrics.trim() : '';
    const plainLyrics = typeof item.plainLyrics === 'string' ? item.plainLyrics.trim() : '';
    if (item.instrumental && !syncedLyrics && !plainLyrics) continue;

    const rawDuration = typeof item.duration === 'number' && Number.isFinite(item.duration) ? item.duration : 0;
    const normTitle = normalizeMusicKey(title);
    const normArtist = normalizeMusicKey(artist);

    let bestAudio: AudioPreviewItem | null = null;
    let bestMatchScore = 0;
    for (const audio of audioPool) {
      const s = scoreMatchAudioToLrc(title, normTitle, normArtist, rawDuration, audio);
      if (s > bestMatchScore) {
        bestMatchScore = s;
        bestAudio = audio;
      }
    }

    if (bestAudio) {
      usedAudioKeys.add(bestAudio.key);
    }

    const durationSec = Math.round(rawDuration > 10 ? rawDuration : (bestAudio?.durationSec ?? 180));
    const parsedSynced = syncedLyrics ? parseLrcLyrics(syncedLyrics, durationSec) : [];
    const hasSynced = parsedSynced.length >= 2;
    const lines = hasSynced
      ? parsedSynced
      : plainLyrics
        ? parsePlainLyricsToLines(plainLyrics, durationSec)
        : [];

    const previewUrl = bestAudio?.previewUrl ?? '';
    const artworkUrl = bestAudio?.artworkUrl || yandexArtworkByTitle.get(normTitle) || '';
    const album = (item.albumName ?? bestAudio?.album ?? '').trim().slice(0, 96);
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
          ? 640
          : previewUrl && lines.length > 0
            ? 420
            : lines.length > 0
              ? 210
              : 60;

    const lineQualityBonus = Math.min(40, lines.length);
    const relevanceBonus = scoreQueryRelevance(
      expandedNorms,
      title,
      artist,
      ym.topArtistName,
      yandexTrackTitleKeys,
    );
    const rankScore = tierBonus + bestMatchScore + lineQualityBonus + relevanceBonus;

    ranked.push({
      candidate,
      rankScore,
      normArtist,
      normTitle,
      primaryArtistKey: primaryArtistBucketKey(artist, ym.topArtistName),
    });
  }

  // 2) Include unmatched iTunes & Deezer preview tracks
  for (const audio of audioPool) {
    if (usedAudioKeys.has(audio.key)) continue;
    if (!audio.title || !audio.artist || !audio.previewUrl) continue;

    const title = stripLeadingArtistFromTitle(audio.title, audio.artist).slice(0, 96);
    const normTitle = normalizeMusicKey(title);
    const normArtist = normalizeMusicKey(audio.artist);

    const candidate: KaraokeTrackCandidate = {
      id: audio.id,
      title,
      artist: audio.artist,
      album: audio.album,
      durationSec: Math.max(15, Math.min(900, audio.durationSec)),
      previewUrl: audio.previewUrl,
      artworkUrl: audio.artworkUrl || yandexArtworkByTitle.get(normTitle) || '',
      syncedLyrics: '',
      plainLyrics: '',
      lines: [],
      hasSynced: false,
    };

    const relevanceBonus = scoreQueryRelevance(
      expandedNorms,
      title,
      audio.artist,
      ym.topArtistName,
      yandexTrackTitleKeys,
    );
    const sourceBonus = audio.source === 'deezer' ? 240 : 225;
    ranked.push({
      candidate,
      rankScore: sourceBonus + relevanceBonus,
      normArtist,
      normTitle,
      primaryArtistKey: primaryArtistBucketKey(audio.artist, ym.topArtistName),
    });
  }

  // 3) Include unmatched Yandex Music catalog tracks (Karaoke auto-resolves full track + minus via Rutube on click!)
  for (let i = 0; i < ym.tracks.length; i++) {
    const yt = ym.tracks[i]!;
    const title = stripLeadingArtistFromTitle(yt.title, yt.artist).slice(0, 96);
    const normTitle = normalizeMusicKey(title);
    const normArtist = normalizeMusicKey(yt.artist);
    if (!title || !yt.artist) continue;

    // Also try to enrich this Yandex track with an audioPool match (handles censored titles like "так по***" <-> "так похуй")
    let matchedAudio: AudioPreviewItem | null = null;
    let bestAudioScore = 0;
    for (const audio of audioPool) {
      const s = scoreMatchAudioToLrc(title, normTitle, normArtist, yt.durationSec, audio);
      if (s > bestAudioScore) {
        bestAudioScore = s;
        matchedAudio = audio;
      }
    }

    const displayTitle = matchedAudio && title.includes('*') ? matchedAudio.title : title;
    const candidate: KaraokeTrackCandidate = {
      id: `ym-${yt.id}`,
      title: displayTitle.slice(0, 96),
      artist: yt.artist,
      album: yt.album,
      durationSec: yt.durationSec,
      previewUrl: matchedAudio?.previewUrl ?? '',
      artworkUrl: yt.artworkUrl || matchedAudio?.artworkUrl || '',
      syncedLyrics: '',
      plainLyrics: '',
      lines: [],
      hasSynced: false,
    };

    const relevanceBonus = scoreQueryRelevance(
      expandedNorms,
      displayTitle,
      yt.artist,
      ym.topArtistName,
      yandexTrackTitleKeys,
    );
    const catalogOrderBonus = Math.max(0, 20 - i);
    const baseScore = candidate.previewUrl ? 235 : 165;
    ranked.push({
      candidate,
      rankScore: baseScore + catalogOrderBonus + relevanceBonus,
      normArtist,
      normTitle: normalizeMusicKey(displayTitle),
      primaryArtistKey: primaryArtistBucketKey(yt.artist, ym.topArtistName),
    });
  }

  ranked.sort((a, b) => b.rankScore - a.rankScore);

  // Deduplicate keeping highest-ranked variant per artist+title (including censored & collab overlap)
  const deduped: RankedCandidate[] = [];
  for (const item of ranked) {
    const isDup = deduped.some((existing) => {
      const sameTitle =
        existing.normTitle === item.normTitle ||
        matchesCensoredText(existing.candidate.title, item.candidate.title);
      if (!sameTitle) return false;

      if (existing.normArtist === item.normArtist) return true;
      if (
        existing.normArtist.length >= 3 &&
        item.normArtist.length >= 3 &&
        (existing.normArtist.includes(item.normArtist) || item.normArtist.includes(existing.normArtist))
      ) {
        return true;
      }
      return isFuzzyTextClose(existing.candidate.artist, item.candidate.artist);
    });
    if (isDup) continue;
    deduped.push(item);
  }

  // Apply artist diversity cap in top 18 when 2+ distinct matching artists exist
  // (e.g. typing "madkid" surfaces Russian "madk1d" at the very top while still preserving Japanese "MADKID" in top 10!)
  const distinctArtistKeys = new Set(deduped.slice(0, 30).map((x) => x.primaryArtistKey));
  const useDiversityCap = distinctArtistKeys.size >= 2;
  const MAX_RESULTS = 18;
  const MAX_PER_ARTIST = 8;

  const results: KaraokeTrackCandidate[] = [];
  if (!useDiversityCap) {
    for (const item of deduped.slice(0, MAX_RESULTS)) {
      results.push(item.candidate);
    }
  } else {
    const perArtistCounts = new Map<string, number>();
    const deferred: RankedCandidate[] = [];

    for (const item of deduped) {
      const count = perArtistCounts.get(item.primaryArtistKey) ?? 0;
      if (count >= MAX_PER_ARTIST) {
        deferred.push(item);
        continue;
      }
      // Guarantee a 2nd distinct artist gets visibility inside top 10 if top 6 are all from 1 artist
      if (results.length >= 6 && results.length < 10 && perArtistCounts.size === 1 && count >= 6) {
        deferred.push(item);
        continue;
      }
      perArtistCounts.set(item.primaryArtistKey, count + 1);
      results.push(item.candidate);
      if (results.length >= MAX_RESULTS) break;
    }

    // Backfill up to MAX_RESULTS respecting MAX_PER_ARTIST first, then any remaining
    for (const item of deferred) {
      if (results.length >= MAX_RESULTS) break;
      const count = perArtistCounts.get(item.primaryArtistKey) ?? 0;
      if (count >= MAX_PER_ARTIST) continue;
      perArtistCounts.set(item.primaryArtistKey, count + 1);
      results.push(item.candidate);
    }
    if (results.length < MAX_RESULTS) {
      const pickedIds = new Set(results.map((r) => r.id));
      for (const item of deferred) {
        if (results.length >= MAX_RESULTS) break;
        if (pickedIds.has(item.candidate.id)) continue;
        pickedIds.add(item.candidate.id);
        results.push(item.candidate);
      }
    }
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
const ALLOWED_DEEZER_RE = /^(?:[a-z0-9-]+\.)+dzcdn\.net$/;

function isAllowedPreviewHost(host: string): boolean {
  return host === 'audio-ssl.itunes.apple.com' || ALLOWED_MZSTATIC_RE.test(host) || ALLOWED_DEEZER_RE.test(host);
}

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
    return isAllowedPreviewHost(host);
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
    throw new Error('Разрешены только HTTPS-ссылки аудио-превью.');
  }
  if (parsed.username || parsed.password || (parsed.port && parsed.port !== '443')) {
    throw new Error('Недопустимые параметры адреса аудио-превью.');
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!isAllowedPreviewHost(host)) {
    throw new Error('Прокси разрешён только для доменов Apple/iTunes и Deezer (*.mzstatic.com, *.dzcdn.net).');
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
 * Безопасно скачивает 30-секундное превью строго с `audio-ssl.itunes.apple.com`, `*.mzstatic.com` и `*.dzcdn.net`,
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

    const fallbackMime = currentUrl.pathname.toLowerCase().endsWith('.mp3') ? 'audio/mpeg' : 'audio/mp4';
    const rawCt = (response.headers.get('content-type') ?? fallbackMime).split(';')[0]?.trim().toLowerCase() ?? '';
    const mime = rawCt.startsWith('audio/') ? rawCt : fallbackMime;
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
// 5. YOUTUBE & RUTUBE VIDEO ID PARSERS + AUTOMATIC FULL-TRACK / MINUS RESOLVER
// ═══════════════════════════════════════════════════════════════════════════

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const RUTUBE_ID_RE = /^[a-f0-9]{32}$/i;

export function parseKaraokeYoutubeId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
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

export function parseKaraokeRutubeId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (RUTUBE_ID_RE.test(trimmed)) return trimmed.toLowerCase();

  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase().replace(/^(?:www\.|m\.)/, '');
    if (host === 'rutube.ru') {
      const m = /^\/(?:video|play\/embed|shorts)\/([a-f0-9]{32})(?:\/|$)/i.exec(u.pathname);
      if (m?.[1]) return m[1].toLowerCase();
    }
  } catch {
    return null;
  }
  return null;
}

export interface FullKaraokeMediaResolution {
  rutubeId: string;
  rutubeTitle: string;
  rutubeDurationSec: number;
  rutubeMinusId: string;
  rutubeMinusTitle: string;
  rutubeMinusDurationSec: number;
  youtubeId: string;
  youtubeDurationSec: number;
  youtubeMinusId: string;
}

const FULL_MEDIA_TIMEOUT_MS = 5_500;
const FULL_MEDIA_CACHE_TTL_MS = 30 * 60_000;
const MAX_FULL_MEDIA_CACHE_ENTRIES = 200;
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const fullMediaCache = new Map<string, { ts: number; data: FullKaraokeMediaResolution }>();

interface FullMediaCandidate {
  id: string;
  title: string;
  author: string;
  durationSec: number;
}

interface RutubeSearchItem {
  id?: unknown;
  title?: unknown;
  duration?: unknown;
  author?: { name?: unknown } | null;
  is_hidden?: unknown;
  is_deleted?: unknown;
  is_paid?: unknown;
  is_locked?: unknown;
  is_livestream?: unknown;
}

// Cyrillic-safe word boundaries (JS `\b` fails on Cyrillic letters)
const MINUS_KEYWORD_RE =
  /(?:^|[^a-zа-яё0-9])(минус(?:овк[а-яё]*)?|караоке|karaoke|instrumental|инструментал|backing\s+track|off\s+vocal|без\s+вокала|без\s+голоса)(?=$|[^a-zа-яё0-9])/i;

const MINUS_WITH_VOCALS_RE =
  /(?:^|[^a-zа-яё0-9])(с\s+вокалом|с\s+голосом|with\s+vocals?)(?=$|[^a-zа-яё0-9])/i;

const MINUS_PLUS_RE = /(?:^|[^a-zа-яё0-9])(плюс|plus)(?=$|[^a-zа-яё0-9])/i;

const MINUS_SINGLE_INST_RE =
  /(?:^|[^a-zа-яё0-9])(для\s+гитар[а-яё]*|guitar\s+backing|drumless|no\s+drums|без\s+ударных|без\s+гитар[а-яё]*|пианино|piano\s+cover)(?=$|[^a-zа-яё0-9])/i;

const HARD_NOISE_RE =
  /(?:^|[^a-zа-яё0-9])(разбор|аккорды|табы|урок|реакция|reaction|интервью|сборник|лучшие\s+песни|1\s+час|hour|tutorial|lesson|пародия|parody|полный\s+концерт|full\s+album)(?=$|[^a-zа-яё0-9])/gi;

const SOFT_NOISE_RE =
  /(?:^|[^a-zа-яё0-9])(cover|кавер|8d|slowed|nightcore|sped\s+up|remix|ремикс)(?=$|[^a-zа-яё0-9])/gi;

const LIVE_NOISE_RE = /(?:^|[^a-zа-яё0-9])(live|лайв|концерт|акустика|acoustic)(?=$|[^a-zа-яё0-9])/gi;

const ORIGINAL_AUDIO_BONUS_RE = /(?:^|[^a-zа-яё0-9])(audio|аудио|official|оригинал|hq|hd)(?=$|[^a-zа-яё0-9])/i;

function parseDurationTextToSec(raw: string): number {
  const clean = raw.trim();
  if (!clean) return 0;
  const parts = clean.split(':').map((p) => Number.parseInt(p.trim(), 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0]! * 60 + parts[1]!;
  if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  return 0;
}

function extractMusicTokens(norm: string): string[] {
  if (!norm) return [];
  const all = norm.split(' ').filter(Boolean);
  const long = all.filter((w) => w.length >= 2);
  return long.length > 0 ? long : all;
}

function countTokenHits(
  tokens: readonly string[],
  wordSet: ReadonlySet<string>,
  normText: string,
  censoredPrefixes: readonly string[] = [],
): number {
  let hits = 0;
  for (const tok of tokens) {
    if (wordSet.has(tok) || (tok.length >= 4 && normText.includes(tok))) {
      hits++;
    } else if (censoredPrefixes.includes(tok) && tok.length >= 2) {
      // Censored word like "по***" -> match any candidate word starting with "по" (e.g. "похуй")
      for (const w of wordSet) {
        if (w.startsWith(tok) && w.length > tok.length) {
          hits++;
          break;
        }
      }
    }
  }
  return hits;
}

function extractCensoredPrefixes(rawTitle: string): string[] {
  if (!rawTitle.includes('*')) return [];
  const prefixes: string[] = [];
  const re = /([\p{L}\p{N}]{2,})\*+/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawTitle)) !== null) {
    const norm = normalizeMusicKey(m[1] ?? '');
    if (norm.length >= 2) prefixes.push(norm);
  }
  return prefixes;
}

function countFilteredMatches(re: RegExp, rawText: string, queryNorm: string): number {
  re.lastIndex = 0;
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawText)) !== null) {
    const matched = normalizeMusicKey(m[1] ?? '');
    if (!matched || seen.has(matched)) continue;
    if (queryNorm && queryNorm.includes(matched)) continue;
    seen.add(matched);
  }
  return seen.size;
}

interface MatchContext {
  normArtist: string;
  normTitle: string;
  queryNorm: string;
  artistTokens: readonly string[];
  titleTokens: readonly string[];
  censoredTitlePrefixes: readonly string[];
  targetDurationSec: number;
  queryHasMinus: boolean;
}

function scoreFullMediaCandidate(
  cand: FullMediaCandidate,
  ctx: MatchContext,
  mode: 'original' | 'minus',
): number {
  if (cand.durationSec < 45 || cand.durationSec > 720) return Number.NEGATIVE_INFINITY;

  const isMinusTitle = MINUS_KEYWORD_RE.test(cand.title);
  if (mode === 'minus' && !isMinusTitle) return Number.NEGATIVE_INFINITY;

  const candTitleNorm = normalizeMusicKey(cand.title);
  if (!candTitleNorm) return Number.NEGATIVE_INFINITY;
  const candAuthorNorm = normalizeMusicKey(cand.author);
  const candTitleWords = new Set(candTitleNorm.split(' ').filter(Boolean));
  const candAuthorWords = new Set(candAuthorNorm.split(' ').filter(Boolean));

  const titleHits = countTokenHits(
    ctx.titleTokens,
    candTitleWords,
    candTitleNorm,
    ctx.censoredTitlePrefixes,
  );
  if (ctx.titleTokens.length > 0) {
    if (titleHits === 0) return Number.NEGATIVE_INFINITY;
    if (ctx.titleTokens.length >= 2 && titleHits / ctx.titleTokens.length < 0.5) {
      return Number.NEGATIVE_INFINITY;
    }
  }

  let score = 0;
  if (ctx.titleTokens.length > 0) {
    score += Math.round((titleHits / ctx.titleTokens.length) * 55);
  }
  if (ctx.normTitle.length >= 3 && candTitleNorm.includes(ctx.normTitle)) {
    score += 14;
  }

  if (ctx.artistTokens.length > 0) {
    const artistTitleHits = countTokenHits(ctx.artistTokens, candTitleWords, candTitleNorm);
    const artistAuthorHits = countTokenHits(ctx.artistTokens, candAuthorWords, candAuthorNorm);
    if (artistTitleHits > 0) {
      score += Math.round((artistTitleHits / ctx.artistTokens.length) * 45);
    } else if (artistAuthorHits > 0) {
      score += Math.round((artistAuthorHits / ctx.artistTokens.length) * 32);
    } else {
      score -= 48;
    }
  }

  if (ctx.targetDurationSec > 0) {
    const diff = Math.abs(cand.durationSec - ctx.targetDurationSec);
    if (diff <= 6) score += 55;
    else if (diff <= 15) score += 38;
    else if (diff <= 30) score += 20;
    else if (diff <= 60) score += 5;
    else score -= Math.min(55, 10 + Math.round((diff - 60) * 0.45));
  }

  score -= countFilteredMatches(HARD_NOISE_RE, cand.title, ctx.queryNorm) * 85;
  score -= countFilteredMatches(SOFT_NOISE_RE, cand.title, ctx.queryNorm) * 55;
  score -= countFilteredMatches(LIVE_NOISE_RE, cand.title, ctx.queryNorm) * 24;

  if (mode === 'original') {
    if (isMinusTitle && !ctx.queryHasMinus) score -= 70;
    if (ORIGINAL_AUDIO_BONUS_RE.test(cand.title)) score += 6;
  } else {
    if (MINUS_WITH_VOCALS_RE.test(cand.title)) score -= 130;
    if (MINUS_PLUS_RE.test(cand.title)) score -= 60;
    if (MINUS_SINGLE_INST_RE.test(cand.title)) score -= 35;
    score += 10;
  }

  return score;
}

function pickBestFullCandidate(
  candidates: readonly FullMediaCandidate[],
  ctx: MatchContext,
  mode: 'original' | 'minus',
  minScore: number,
): FullMediaCandidate | null {
  let best: FullMediaCandidate | null = null;
  let bestScore = minScore - 1;
  for (const cand of candidates) {
    const s = scoreFullMediaCandidate(cand, ctx, mode);
    if (s > bestScore) {
      bestScore = s;
      best = cand;
    }
  }
  return best;
}

async function fetchRutubeSearchCandidates(query: string): Promise<FullMediaCandidate[]> {
  const url = `https://rutube.ru/api/search/video/?query=${encodeURIComponent(query)}&page=1`;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FULL_MEDIA_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      headers: {
        'user-agent': BROWSER_USER_AGENT,
        accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const raw = (await res.json()) as { results?: unknown };
    if (!raw || !Array.isArray(raw.results)) return [];

    const out: FullMediaCandidate[] = [];
    for (const entry of (raw.results as RutubeSearchItem[]).slice(0, 50)) {
      if (!entry || typeof entry !== 'object') continue;
      if (entry.is_hidden || entry.is_deleted || entry.is_paid || entry.is_locked || entry.is_livestream) {
        continue;
      }
      const id = parseKaraokeRutubeId(entry.id);
      const title = typeof entry.title === 'string' ? entry.title.trim() : '';
      const durationSec = typeof entry.duration === 'number' && Number.isFinite(entry.duration) ? Math.round(entry.duration) : 0;
      const author = typeof entry.author?.name === 'string' ? entry.author.name.trim() : '';
      if (!id || !title || durationSec <= 0) continue;
      out.push({ id, title, author, durationSec });
    }
    return out;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function extractYoutubeText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const rec = node as { simpleText?: unknown; runs?: unknown };
  if (typeof rec.simpleText === 'string') return rec.simpleText;
  if (Array.isArray(rec.runs)) {
    return rec.runs
      .map((r) => (r && typeof r === 'object' && typeof (r as { text?: unknown }).text === 'string' ? (r as { text: string }).text : ''))
      .join('');
  }
  return '';
}

function collectYoutubeVideoRenderers(root: unknown, maxItems = 40): FullMediaCandidate[] {
  const out: FullMediaCandidate[] = [];
  const seen = new Set<string>();

  const walk = (node: unknown, depth: number): void => {
    if (out.length >= maxItems || depth > 25 || !node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) {
        walk(item, depth + 1);
        if (out.length >= maxItems) return;
      }
      return;
    }

    const rec = node as Record<string, unknown>;
    const vr = rec.videoRenderer;
    if (vr && typeof vr === 'object' && !Array.isArray(vr)) {
      const vrRec = vr as Record<string, unknown>;
      const videoId = typeof vrRec.videoId === 'string' ? vrRec.videoId.trim() : '';
      if (YT_ID_RE.test(videoId) && !seen.has(videoId)) {
        const title = extractYoutubeText(vrRec.title).trim();
        const lenText = extractYoutubeText(vrRec.lengthText).trim();
        const durationSec = parseDurationTextToSec(lenText);
        const author = extractYoutubeText(vrRec.ownerText ?? vrRec.longBylineText).trim();
        if (title && durationSec > 0) {
          seen.add(videoId);
          out.push({ id: videoId, title, author, durationSec });
        }
      }
      return;
    }

    for (const val of Object.values(rec)) {
      walk(val, depth + 1);
      if (out.length >= maxItems) return;
    }
  };

  walk(root, 0);
  return out;
}

async function fetchYoutubeInnerTubeCandidates(query: string): Promise<FullMediaCandidate[]> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FULL_MEDIA_TIMEOUT_MS);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      signal: ac.signal,
      headers: {
        'content-type': 'application/json',
        'user-agent': BROWSER_USER_AGENT,
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20241001.01.00',
            hl: 'ru',
            gl: 'RU',
          },
        },
        query,
      }),
    });
    if (!res.ok) return [];
    const raw: unknown = await res.json();
    return collectYoutubeVideoRenderers(raw);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Автоматически подбирает полную студийную дорожку и студийную минусовку на Rutube и YouTube (без API-ключей и VPN).
 * Использует кириллически-безопасный скоринг по совпадению артиста/трека, близости длительности к LRC и фильтрации шума.
 */
export async function resolveFullKaraokeMedia(
  artist: string,
  title: string,
  targetDurationSec = 0,
): Promise<FullKaraokeMediaResolution> {
  const empty: FullKaraokeMediaResolution = {
    rutubeId: '',
    rutubeTitle: '',
    rutubeDurationSec: 0,
    rutubeMinusId: '',
    rutubeMinusTitle: '',
    rutubeMinusDurationSec: 0,
    youtubeId: '',
    youtubeDurationSec: 0,
    youtubeMinusId: '',
  };

  const cleanArtist = artist.replace(/\s+/g, ' ').trim().slice(0, 80);
  const rawCleanTitle = stripLeadingArtistFromTitle(title.replace(/\s+/g, ' ').trim(), cleanArtist).slice(0, 96);
  const searchCleanTitle = stripCensorStars(rawCleanTitle);
  if (!cleanArtist && !rawCleanTitle) return empty;

  const safeTargetDur =
    typeof targetDurationSec === 'number' && Number.isFinite(targetDurationSec) && targetDurationSec > 10
      ? Math.round(targetDurationSec)
      : 0;

  const normArtist = normalizeMusicKey(cleanArtist);
  const normTitle = normalizeMusicKey(searchCleanTitle || rawCleanTitle);
  const cacheKey = `${normArtist}::${normTitle}::${Math.round(safeTargetDur / 5)}`;

  const now = Date.now();
  const cached = fullMediaCache.get(cacheKey);
  if (cached) {
    if (now - cached.ts < FULL_MEDIA_CACHE_TTL_MS) {
      // Refresh LRU position
      fullMediaCache.delete(cacheKey);
      fullMediaCache.set(cacheKey, cached);
      return cached.data;
    }
    fullMediaCache.delete(cacheKey);
  }

  const baseQuery = `${cleanArtist} ${searchCleanTitle || rawCleanTitle}`.trim();
  const hasCyrillic = /[а-яё]/i.test(baseQuery);
  const minusSuffix = hasCyrillic ? 'минус' : 'karaoke instrumental';
  const minusQuery = `${baseQuery} ${minusSuffix}`.trim();
  const ytOriginalQuery = `${baseQuery} audio`.trim();

  const [rtOrigRes, rtMinusRes, ytOrigRes, ytMinusRes] = await Promise.allSettled([
    fetchRutubeSearchCandidates(baseQuery),
    fetchRutubeSearchCandidates(minusQuery),
    fetchYoutubeInnerTubeCandidates(ytOriginalQuery),
    fetchYoutubeInnerTubeCandidates(minusQuery),
  ]);

  const rtOrigList = rtOrigRes.status === 'fulfilled' ? rtOrigRes.value : [];
  const rtMinusList = rtMinusRes.status === 'fulfilled' ? rtMinusRes.value : [];
  const ytOrigList = ytOrigRes.status === 'fulfilled' ? ytOrigRes.value : [];
  const ytMinusList = ytMinusRes.status === 'fulfilled' ? ytMinusRes.value : [];

  const ctx: MatchContext = {
    normArtist,
    normTitle,
    queryNorm: `${normArtist} ${normTitle}`.trim(),
    artistTokens: extractMusicTokens(normArtist),
    titleTokens: extractMusicTokens(normTitle),
    censoredTitlePrefixes: extractCensoredPrefixes(rawCleanTitle),
    targetDurationSec: safeTargetDur,
    queryHasMinus: MINUS_KEYWORD_RE.test(baseQuery),
  };

  const bestRtOrig = pickBestFullCandidate(rtOrigList, ctx, 'original', 25);
  const bestRtMinus =
    pickBestFullCandidate(rtMinusList, ctx, 'minus', 20) ??
    pickBestFullCandidate(rtOrigList, ctx, 'minus', 25);
  const bestYtOrig = pickBestFullCandidate(ytOrigList, ctx, 'original', 25);
  const bestYtMinus =
    pickBestFullCandidate(ytMinusList, ctx, 'minus', 20) ??
    pickBestFullCandidate(ytOrigList, ctx, 'minus', 25);

  const resolved: FullKaraokeMediaResolution = {
    rutubeId: bestRtOrig?.id ?? '',
    rutubeTitle: bestRtOrig?.title.slice(0, 140) ?? '',
    rutubeDurationSec: bestRtOrig?.durationSec ?? 0,
    rutubeMinusId: bestRtMinus?.id ?? '',
    rutubeMinusTitle: bestRtMinus?.title.slice(0, 140) ?? '',
    rutubeMinusDurationSec: bestRtMinus?.durationSec ?? 0,
    youtubeId: bestYtOrig?.id ?? '',
    youtubeDurationSec: bestYtOrig?.durationSec ?? 0,
    youtubeMinusId: bestYtMinus?.id ?? '',
  };

  // Bounded LRU cache (max 200 entries)
  while (fullMediaCache.size >= MAX_FULL_MEDIA_CACHE_ENTRIES) {
    const oldestKey = fullMediaCache.keys().next().value;
    if (oldestKey === undefined) break;
    fullMediaCache.delete(oldestKey);
  }
  fullMediaCache.set(cacheKey, { ts: now, data: resolved });
  return resolved;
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
export const MAX_KARAOKE_AUDIO_CHUNK_BYTES = 24_576;
const MAX_VOICE_CHUNKS_PER_SEC = 65;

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

  private readonly chunkRateByPeer = new Map<string, { windowStartMs: number; count: number }>();

  broadcastVoiceChunk(
    rawRoomId: string,
    input: {
      fromPeerId: string;
      seq: number;
      sampleRate: number;
      encoding: 'ulaw8';
      data: string;
    },
  ): { ok: true; relayed: number } | { ok: false; error: string; status: number } {
    const roomId = sanitizeKaraokeVoiceRoomId(rawRoomId);
    if (!roomId) return { ok: false, error: 'Некорректный код комнаты.', status: 400 };
    const { fromPeerId, seq, sampleRate, encoding, data } = input;
    if (!isValidKaraokePeerId(fromPeerId)) {
      return { ok: false, error: 'Некорректный идентификатор пира.', status: 400 };
    }
    if (encoding !== 'ulaw8' || !Number.isFinite(sampleRate) || sampleRate < 8000 || sampleRate > 48000) {
      return { ok: false, error: 'Неподдерживаемый формат аудио-чанка.', status: 400 };
    }
    if (!data || data.length > MAX_KARAOKE_AUDIO_CHUNK_BYTES) {
      return { ok: false, error: 'Размер аудио-чанка превышает лимит 24 КБ.', status: 413 };
    }

    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Голосовая комната не найдена.', status: 404 };

    const sender = room.peers.get(fromPeerId);
    if (!sender) return { ok: false, error: 'Отправитель не подключён к голосовой комнате.', status: 403 };

    const now = Date.now();
    const rateKey = `${roomId}:${fromPeerId}`;
    const rate = this.chunkRateByPeer.get(rateKey);
    if (!rate || now - rate.windowStartMs >= 1000) {
      this.chunkRateByPeer.set(rateKey, { windowStartMs: now, count: 1 });
      if (this.chunkRateByPeer.size > 512) {
        const oldestKey = this.chunkRateByPeer.keys().next().value;
        if (oldestKey !== undefined) this.chunkRateByPeer.delete(oldestKey);
      }
    } else if (rate.count >= MAX_VOICE_CHUNKS_PER_SEC) {
      return { ok: true, relayed: 0 };
    } else {
      rate.count += 1;
    }

    room.lastActivityAt = now;
    const frame = formatKaraokeVoiceSse('voice_chunk', {
      roomId,
      fromPeerId,
      fromName: sender.name,
      seq: Number.isFinite(seq) ? Math.floor(seq) : 0,
      sampleRate: Math.round(sampleRate),
      encoding,
      data,
      ts: now,
    });

    let relayed = 0;
    for (const peer of [...room.peers.values()]) {
      if (peer.peerId === fromPeerId) continue;
      peer.write(frame);
      relayed += 1;
    }
    return { ok: true, relayed };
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
