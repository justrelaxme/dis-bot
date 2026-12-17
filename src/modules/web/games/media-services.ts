import { inflateRawSync } from 'node:zlib';

/**
 * Сервисы медиа и паков без доп. зависимостей и ключей:
 * 1. Чистый Node.js ZIP + XML парсер настоящих SIGame-паков (`.siq`) с извлечением Images / Audio / Video!
 * 2. Авто-загрузчик реальных 30-секундных аудио-превью с обложками через бесплатный iTunes Search API (+ fallback).
 */

// ═══════════════════════════════════════════════════════════════════════════
// 1. PURE NODE.JS `.SIQ` (SIGAME ZIP + CONTENT.XML) PARSER & MEDIA STORE
// ═══════════════════════════════════════════════════════════════════════════

export interface SiqQuestion {
  readonly id: string;
  readonly price: number;
  readonly type: 'standard' | 'cat' | 'stake';
  readonly prompt: string;
  readonly mediaType: 'none' | 'image' | 'audio' | 'video';
  readonly mediaKey: string | null;
  readonly answers: readonly string[];
  readonly comment: string;
}

export interface SiqTheme {
  readonly name: string;
  readonly questions: readonly SiqQuestion[];
}

export interface SiqRound {
  readonly name: string;
  readonly themes: readonly SiqTheme[];
}

export interface ParsedSiqPack {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly rounds: readonly SiqRound[];
  readonly mediaFiles: ReadonlyMap<string, { mime: string; data: Buffer }>;
  readonly questionCount: number;
}

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => String.fromCharCode(parseInt(h, 16)))
    .trim();
}

function getAttr(tag: string, name: string): string {
  const re = new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tag.match(re);
  return decodeXmlEntities((m?.[1] ?? m?.[2] ?? '').trim());
}

/** Распаковывает ZIP-архив (Store 0 и Deflate 8) через стандартный `node:zlib` без внешних пакетов. */
export function extractZipEntries(buf: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // Locate End of Central Directory (EOCD) signature 0x06054b50 from end
  const maxSearch = Math.min(buf.length, 65_557);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= buf.length - maxSearch; i--) {
    if (i < 0) break;
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Файл не является корректным ZIP / .siq архивом.');
  }
  const cdCount = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  let ptr = cdOffset;

  for (let i = 0; i < cdCount && ptr + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
    const method = buf.readUInt16LE(ptr + 10);
    const compSize = buf.readUInt32LE(ptr + 20);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localHeaderOff = buf.readUInt32LE(ptr + 42);
    const rawName = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    ptr += 46 + nameLen + extraLen + commentLen;

    if (rawName.endsWith('/') || compSize > 28 * 1024 * 1024) continue;
    if (localHeaderOff + 30 > buf.length || buf.readUInt32LE(localHeaderOff) !== 0x04034b50) continue;

    const lNameLen = buf.readUInt16LE(localHeaderOff + 26);
    const lExtraLen = buf.readUInt16LE(localHeaderOff + 28);
    const dataStart = localHeaderOff + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize > buf.length) continue;
    const compData = buf.subarray(dataStart, dataStart + compSize);

    try {
      const content = method === 0 ? Buffer.from(compData) : method === 8 ? inflateRawSync(compData) : null;
      if (content) {
        entries.set(rawName.replace(/\\/g, '/'), content);
      }
    } catch {
      // Skip malformed entry
    }
  }
  return entries;
}

/** Парсит настоящий SIGame `.siq` буфер в готовую структуру раундов, тем, вопросов и медиа. */
export function parseSiqBuffer(buf: Buffer, packId: string, fallbackTitle = 'Загруженный пак .siq'): ParsedSiqPack {
  const zip = extractZipEntries(buf);
  let xmlBuf: Buffer | undefined;
  const mediaFiles = new Map<string, { mime: string; data: Buffer }>();
  const mediaLookup = new Map<string, string>(); // normalized basename -> key

  for (const [name, data] of zip) {
    const lower = name.toLowerCase();
    if (lower === 'content.xml' || lower.endsWith('/content.xml')) {
      xmlBuf = data;
      continue;
    }
    const ext = lower.split('.').pop() ?? '';
    const mime = MIME_BY_EXT[ext];
    if (mime && data.length <= 16 * 1024 * 1024) {
      const decodedName = (() => {
        try {
          return decodeURIComponent(name);
        } catch {
          return name;
        }
      })();
      const base = decodedName.split('/').pop() ?? decodedName;
      const safeKey = `m_${mediaFiles.size}_${ext}`;
      mediaFiles.set(safeKey, { mime, data });
      mediaLookup.set(base.toLowerCase(), safeKey);
      mediaLookup.set(decodedName.toLowerCase(), safeKey);
      mediaLookup.set(name.toLowerCase(), safeKey);
    }
  }

  if (!xmlBuf) {
    throw new Error('В архиве .siq не найден content.xml.');
  }

  const xml = xmlBuf.toString('utf8').replace(/^\uFEFF/, '');
  const pkgOpen = xml.match(/<package\b[^>]*>/i)?.[0] ?? '';
  const title = getAttr(pkgOpen, 'name') || fallbackTitle;
  const authorMatch = xml.match(/<author>([\s\S]*?)<\/author>/i);
  const author = authorMatch ? decodeXmlEntities(authorMatch[1] ?? '') : 'Сообщество SIGame';

  const rounds: SiqRound[] = [];
  let qSeq = 0;

  const roundRe = /<round\b([^>]*)>([\s\S]*?)<\/round>/gi;
  let rm: RegExpExecArray | null;
  while ((rm = roundRe.exec(xml)) !== null) {
    const rAttrs = rm[1] ?? '';
    const rBody = rm[2] ?? '';
    const rType = getAttr(`<r ${rAttrs}>`, 'type').toLowerCase();
    if (rType === 'final') continue; // Skip final single-question betting round for fast board flow
    const roundName = getAttr(`<r ${rAttrs}>`, 'name') || `Раунд ${rounds.length + 1}`;

    const themes: SiqTheme[] = [];
    const themeRe = /<theme\b([^>]*)>([\s\S]*?)<\/theme>/gi;
    let tm: RegExpExecArray | null;
    while ((tm = themeRe.exec(rBody)) !== null) {
      const tAttrs = tm[1] ?? '';
      const tBody = tm[2] ?? '';
      const themeName = getAttr(`<t ${tAttrs}>`, 'name') || `Тема ${themes.length + 1}`;
      const questions: SiqQuestion[] = [];

      const qRe = /<question\b([^>]*)>([\s\S]*?)<\/question>/gi;
      let qm: RegExpExecArray | null;
      while ((qm = qRe.exec(tBody)) !== null) {
        const qAttrs = qm[1] ?? '';
        const qBody = qm[2] ?? '';
        const priceNum = Number(getAttr(`<q ${qAttrs}>`, 'price')) || (questions.length + 1) * 100;
        const typeTag = qBody.match(/<type\b([^>]*)>/i)?.[1] ?? '';
        const rawType = getAttr(`<x ${typeTag}>`, 'name').toLowerCase();
        const type: SiqQuestion['type'] =
          rawType.includes('bagcat') || rawType.includes('cat') || rawType.includes('secret')
            ? 'cat'
            : rawType.includes('auction') || rawType.includes('stake')
              ? 'stake'
              : 'standard';

        // Parse atoms (v4) OR params/item (v5)
        const promptParts: string[] = [];
        let mediaType: SiqQuestion['mediaType'] = 'none';
        let mediaKey: string | null = null;

        const scenarioBlock =
          qBody.match(/<scenario>([\s\S]*?)<\/scenario>/i)?.[1] ??
          qBody.match(/<param\b[^>]*name=["']question["'][^>]*>([\s\S]*?)<\/param>/i)?.[1] ??
          qBody;

        const atomRe = /<(?:atom|item)\b([^>]*)>([\s\S]*?)<\/(?:atom|item)>/gi;
        let am: RegExpExecArray | null;
        while ((am = atomRe.exec(scenarioBlock)) !== null) {
          const aAttrs = am[1] ?? '';
          const aVal = decodeXmlEntities(am[2] ?? '');
          const aType = getAttr(`<a ${aAttrs}>`, 'type').toLowerCase();
          if (aType === 'marker') break; // Everything after marker is answer media
          if (aType === 'image' || aType === 'voice' || aType === 'audio' || aType === 'video') {
            const cleanRef = aVal.replace(/^@/, '').trim();
            const found =
              mediaLookup.get(cleanRef.toLowerCase()) ??
              mediaLookup.get((cleanRef.split('/').pop() ?? cleanRef).toLowerCase()) ??
              null;
            if (found) {
              mediaKey = found;
              mediaType = aType === 'image' ? 'image' : aType === 'video' ? 'video' : 'audio';
            }
          } else if (aVal) {
            promptParts.push(aVal);
          }
        }

        // Answers
        const rightBlock = qBody.match(/<right>([\s\S]*?)<\/right>/i)?.[1] ?? '';
        const answers: string[] = [];
        const ansRe = /<answer>([\s\S]*?)<\/answer>/gi;
        let anm: RegExpExecArray | null;
        while ((anm = ansRe.exec(rightBlock)) !== null) {
          const val = decodeXmlEntities(anm[1] ?? '');
          if (val) answers.push(val);
        }

        const commentMatch = qBody.match(/<comments?>([\s\S]*?)<\/comments?>/i);
        const comment = commentMatch ? decodeXmlEntities(commentMatch[1] ?? '') : '';

        if (answers.length === 0) continue;
        const prompt =
          promptParts.join(' ').trim() ||
          (mediaType === 'image'
            ? 'Что изображено на картинке?'
            : mediaType === 'audio'
              ? 'Угадайте по аудиофрагменту!'
              : mediaType === 'video'
                ? 'Угадайте по видеофрагменту!'
                : 'Ответьте на вопрос');

        qSeq += 1;
        questions.push({
          id: `sq-${qSeq}`,
          price: Math.max(100, Math.min(2000, priceNum)),
          type,
          prompt: prompt.slice(0, 420),
          mediaType,
          mediaKey,
          answers,
          comment: comment.slice(0, 260),
        });
        if (questions.length >= 6) break;
      }

      if (questions.length > 0) {
        themes.push({ name: themeName.slice(0, 60), questions });
      }
      if (themes.length >= 6) break;
    }

    if (themes.length > 0) {
      rounds.push({ name: roundName.slice(0, 60), themes });
    }
    if (rounds.length >= 4) break;
  }

  if (rounds.length === 0) {
    throw new Error('В паке .siq не удалось найти вопросы.');
  }

  return {
    id: packId,
    title: title.slice(0, 80),
    author: author.slice(0, 60),
    rounds,
    mediaFiles,
    questionCount: qSeq,
  };
}

/** Общая полка загруженных на сервер `.siq`-паков (кэшируются в памяти сервера). */
const serverSiqLibrary = new Map<string, ParsedSiqPack>();
const MAX_SERVER_SIQ_PACKS = 12;

export function saveServerSiqPack(pack: ParsedSiqPack): void {
  if (serverSiqLibrary.size >= MAX_SERVER_SIQ_PACKS && !serverSiqLibrary.has(pack.id)) {
    const oldest = serverSiqLibrary.keys().next().value;
    if (oldest) serverSiqLibrary.delete(oldest);
  }
  serverSiqLibrary.set(pack.id, pack);
}

export function getServerSiqPack(id: string): ParsedSiqPack | null {
  return serverSiqLibrary.get(id) ?? null;
}

export function listServerSiqPacks(): { id: string; title: string; author: string; rounds: number; questionCount: number }[] {
  return [...serverSiqLibrary.values()].map((p) => ({
    id: p.id,
    title: p.title,
    author: p.author,
    rounds: p.rounds.length,
    questionCount: p.questionCount,
  }));
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. АВТО-ПОДБОР РЕАЛЬНОЙ МУЗЫКИ (ITUNES SEARCH API — 30С ПРЕВЬЮ + ОБЛОЖКИ)
// ═══════════════════════════════════════════════════════════════════════════

export interface AutoMusicTrack {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly displayLabel: string;
  readonly previewUrl: string;
  readonly artworkUrl: string;
  readonly genre: string;
  readonly year: string;
}

export interface MusicPlaylistPreset {
  readonly id: string;
  readonly label: string;
  readonly emoji: string;
  readonly queries: readonly string[];
}

export const MUSIC_PLAYLIST_PRESETS: readonly MusicPlaylistPreset[] = [
  {
    id: 'pop_hits',
    label: 'Мировые поп-хиты',
    emoji: '🔥',
    queries: ['The Weeknd Blinding Lights', 'Dua Lipa', 'Billie Eilish', 'Imagine Dragons', 'Lady Gaga', 'Adele', 'Bruno Mars', 'Coldplay'],
  },
  {
    id: 'rock_classic',
    label: 'Рок и Метал',
    emoji: '🎸',
    queries: ['Linkin Park', 'Queen Bohemian', 'Nirvana', 'Rammstein', 'Metallica', 'AC/DC', 'System of a Down', 'Red Hot Chili Peppers'],
  },
  {
    id: 'ru_rock',
    label: 'Русский рок',
    emoji: '⚡',
    queries: ['Король и Шут', 'Кино Виктор Цой', 'Би-2', 'Сплин', 'Земфира', 'Мумий Тролль', 'Ария', 'Звери'],
  },
  {
    id: 'ru_pop_rap',
    label: 'Ру-хиты и Рэп',
    emoji: '🎤',
    queries: ['Miyagi', 'Скриптонит', 'Макс Корж', 'Баста', 'Мот', 'Zivert', 'Instasamka', 'Три дня дождя'],
  },
  {
    id: 'anime_ost',
    label: 'Аниме-опенинги',
    emoji: '🇯🇵',
    queries: ['YOASOBI Idol', 'Kenshi Yonezu Kick Back', 'LiSA Gurenge', 'Linked Horizon Shinzou', 'Creepy Nuts Bling-Bang-Bang-Born', 'TK Unravel', 'Aimer', 'Eve Kaikai Kitan'],
  },
  {
    id: 'game_movie_ost',
    label: 'OST Игр и Кино',
    emoji: '🎮',
    queries: ['Hans Zimmer Interstellar', 'Mick Gordon BFG Division', 'HOYO-MiX Genshin', 'Arcane Enemy', 'Cyberpunk 2077 I Really Want to Stay', 'Howard Shore Lord of the Rings', 'Ramin Djawadi Game of Thrones', 'John Williams Star Wars'],
  },
];

const musicQueryCache = new Map<string, { ts: number; tracks: AutoMusicTrack[] }>();
const MUSIC_CACHE_TTL_MS = 60 * 60_000;

async function fetchItunesTerm(term: string, limit = 8): Promise<AutoMusicTrack[]> {
  const key = `${term.toLowerCase().trim()}:${limit}`;
  const cached = musicQueryCache.get(key);
  if (cached && Date.now() - cached.ts < MUSIC_CACHE_TTL_MS) return cached.tracks;

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`;
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 5_500);
  try {
    const res = await fetch(url, { signal: ac.signal, headers: { accept: 'application/json' } });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: {
        trackId?: number;
        trackName?: string;
        artistName?: string;
        previewUrl?: string;
        artworkUrl100?: string;
        primaryGenreName?: string;
        releaseDate?: string;
      }[];
    };
    const tracks: AutoMusicTrack[] = [];
    const seen = new Set<string>();
    for (const r of data.results ?? []) {
      if (!r.previewUrl || !r.trackName || !r.artistName) continue;
      const cleanTitle = r.trackName.replace(/\s*\((?:feat\.|ft\.|Remastered|Radio Edit|Official)[^)]*\)/gi, '').trim();
      const dedupe = `${r.artistName.toLowerCase()}::${cleanTitle.toLowerCase()}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      tracks.push({
        id: String(r.trackId ?? Math.random().toString(36).slice(2)),
        title: cleanTitle.slice(0, 64),
        artist: r.artistName.slice(0, 48),
        displayLabel: `${r.artistName} — ${cleanTitle}`.slice(0, 88),
        previewUrl: r.previewUrl,
        artworkUrl: (r.artworkUrl100 ?? '').replace('100x100bb', '300x300bb'),
        genre: r.primaryGenreName ?? 'Музыка',
        year: (r.releaseDate ?? '').slice(0, 4),
      });
    }
    musicQueryCache.set(key, { ts: Date.now(), tracks });
    return tracks;
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

/**
 * Автоматически подбирает пул реальных треков с 30с превью для пресета или кастомного запроса игрока.
 */
export async function fetchAutoMusicPool(options: {
  presetId: string;
  customQuery?: string;
  needed?: number;
}): Promise<AutoMusicTrack[]> {
  const needed = Math.max(12, options.needed ?? 28);
  const custom = options.customQuery?.trim();
  if (custom) {
    return fetchItunesTerm(custom, Math.min(40, needed + 10));
  }
  const preset = MUSIC_PLAYLIST_PRESETS.find((p) => p.id === options.presetId) ?? MUSIC_PLAYLIST_PRESETS[0]!;
  const batches = await Promise.all(preset.queries.map((q) => fetchItunesTerm(q, 5)));
  const pool: AutoMusicTrack[] = [];
  const seen = new Set<string>();
  for (const list of batches) {
    for (const tr of list) {
      const k = `${tr.artist.toLowerCase()}::${tr.title.toLowerCase()}`;
      if (seen.has(k)) continue;
      seen.add(k);
      pool.push(tr);
    }
  }
  return pool;
}
