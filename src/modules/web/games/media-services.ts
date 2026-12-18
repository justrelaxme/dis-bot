import { randomBytes } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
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
  readonly mediaUrl?: string | null;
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
  readonly tags?: readonly string[];
  readonly category?: string;
  readonly isAutoMusic?: boolean;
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
    tags: ['Загруженный .siq'],
    category: 'siq',
    isAutoMusic: false,
  };
}

/** Общая полка загруженных на сервер `.siq`-паков (кэшируются в памяти сервера). */
const serverSiqLibrary = new Map<string, ParsedSiqPack>();
const MAX_SERVER_SIQ_PACKS = 24;
const MAX_SIQ_FETCH_BYTES = 32 * 1024 * 1024;
const SIQ_FETCH_TIMEOUT_MS = 15_000;
const MAX_SIQ_REDIRECTS = 4;

export interface ServerSiqPackSummary {
  id: string;
  title: string;
  author: string;
  rounds: number;
  questionCount: number;
  tags: readonly string[];
  category?: string;
  isAutoMusic: boolean;
}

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

export function listServerSiqPacks(): ServerSiqPackSummary[] {
  return [...serverSiqLibrary.values()].map((p) => ({
    id: p.id,
    title: p.title,
    author: p.author,
    rounds: p.rounds.length,
    questionCount: p.questionCount,
    tags: p.tags ?? (p.isAutoMusic ? ['Музыка', 'Аудио'] : ['Загруженный .siq']),
    ...(p.category ? { category: p.category } : {}),
    isAutoMusic: Boolean(p.isAutoMusic),
  }));
}

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = nums as [number, number, number, number];
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 10) return true; // 10.0.0.0/8 RFC1918
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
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

function isBlockedIp(rawIp: string): boolean {
  const ip = rawIp.trim().replace(/^\[|\]$/g, '');
  const family = isIP(ip);
  if (family === 4) return isBlockedIpv4(ip);
  if (family === 6) {
    const g = parseIpv6Groups(ip);
    if (!g) return true;
    if (g.every((v) => v === 0)) return true; // ::
    if (g.slice(0, 7).every((v) => v === 0) && g[7] === 1) return true; // ::1
    // IPv4-mapped ::ffff:a.b.c.d
    if (g.slice(0, 5).every((v) => v === 0) && g[5] === 0xffff) {
      const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
      return isBlockedIpv4(v4);
    }
    // IPv4-compatible ::a.b.c.d
    if (g.slice(0, 6).every((v) => v === 0) && (g[6]! !== 0 || g[7]! > 1)) {
      const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
      return isBlockedIpv4(v4);
    }
    const g0 = g[0]!;
    if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((g0 & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    return false;
  }
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Некорректный URL. Укажите полную ссылку http:// или https://.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Разрешены только ссылки с протоколом http:// или https://.');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Запрещена загрузка с локальных или внутренних адресов.');
  }

  if (isIP(host) !== 0) {
    if (isBlockedIp(host)) {
      throw new Error('Запрещена загрузка с приватных или loopback IP-адресов.');
    }
    return parsed;
  }

  let records: { address: string; family: number }[];
  try {
    records = await lookup(host, { all: true });
  } catch {
    throw new Error('Не удалось разрешить доменное имя указанной ссылки.');
  }

  if (records.length === 0) {
    throw new Error('Домен не вернул ни одного IP-адреса.');
  }
  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error('Домен указывает на локальный или приватный IP-адрес.');
    }
  }
  return parsed;
}

/**
 * Скачивает `.siq`-архив по внешней HTTP(S)-ссылке с SSRF-защитой,
 * таймаутом 15с и лимитом 32 МБ, парсит его и сохраняет на полку сервера.
 */
export async function fetchSiqFromUrl(rawUrl: string, titleOverride?: string): Promise<ParsedSiqPack> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), SIQ_FETCH_TIMEOUT_MS);

  try {
    let currentUrl = await assertSafeExternalUrl(rawUrl);
    let response: Response | null = null;

    for (let hop = 0; hop <= MAX_SIQ_REDIRECTS; hop++) {
      const res = await fetch(currentUrl.toString(), {
        signal: ac.signal,
        redirect: 'manual',
        headers: {
          'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          accept: 'application/octet-stream, application/zip, */*',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) {
          throw new Error(`Сервер вернул редирект (${res.status}) без заголовка Location.`);
        }
        if (hop === MAX_SIQ_REDIRECTS) {
          throw new Error('Слишком много редиректов при скачивании .siq файла.');
        }
        const nextUrl = new URL(loc, currentUrl);
        currentUrl = await assertSafeExternalUrl(nextUrl.toString());
        continue;
      }

      response = res;
      break;
    }

    if (!response) {
      throw new Error('Не удалось получить ответ от удалённого сервера.');
    }
    if (!response.ok) {
      throw new Error(`Не удалось скачать .siq файл (HTTP ${response.status}).`);
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > MAX_SIQ_FETCH_BYTES) {
        throw new Error('Файл .siq по ссылке превышает лимит 32 МБ.');
      }
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;

    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_SIQ_FETCH_BYTES) {
          try {
            await reader.cancel();
          } catch {
            // ignore cancel error
          }
          throw new Error('Файл .siq по ссылке превышает лимит 32 МБ.');
        }
        chunks.push(Buffer.from(value));
      }
    } else {
      const arrBuf = await response.arrayBuffer();
      if (arrBuf.byteLength > MAX_SIQ_FETCH_BYTES) {
        throw new Error('Файл .siq по ссылке превышает лимит 32 МБ.');
      }
      totalBytes = arrBuf.byteLength;
      chunks.push(Buffer.from(arrBuf));
    }

    if (totalBytes < 64) {
      throw new Error('Скачанный файл слишком мал и не является корректным .siq архивом.');
    }

    const buf = Buffer.concat(chunks, totalBytes);
    const rawSegment = currentUrl.pathname.split('/').pop() ?? '';
    const decodedSegment = (() => {
      try {
        return decodeURIComponent(rawSegment);
      } catch {
        return rawSegment;
      }
    })();
    const fallbackTitle =
      titleOverride?.trim().slice(0, 80) ||
      decodedSegment
        .replace(/\.siq$/i, '')
        .replace(/\.zip$/i, '')
        .replace(/[_+]+/g, ' ')
        .trim()
        .slice(0, 64) ||
      'Пак .siq по ссылке';

    const packId = `siq-${randomBytes(4).toString('hex')}`;
    const parsed = parseSiqBuffer(buf, packId, fallbackTitle);
    const pack: ParsedSiqPack = {
      ...parsed,
      title: titleOverride?.trim() && parsed.title === 'Пак SIGame' ? titleOverride.trim().slice(0, 80) : parsed.title,
      tags: ['Комьюнити .siq', 'Загруженный .siq'],
      category: 'siq',
      isAutoMusic: false,
    };
    saveServerSiqPack(pack);
    return pack;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Превышено время скачивания файла .siq (15 сек).');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export interface CommunitySiqPackItem {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly themes: readonly string[];
  readonly questionCount: number;
  readonly roundCount: number;
  readonly sizeBytes: number;
  readonly sizeMb: number;
  readonly imageCount: number;
  readonly audioCount: number;
  readonly videoCount: number;
  readonly packDate: string;
  readonly downloadUrl: string;
}

interface FirepacksRawResponse {
  total?: number;
  packages?: {
    id?: number | string;
    name?: string;
    authors?: string[];
    rounds?: { themes?: { name?: string }[] }[];
    contentStat?: { image?: number; audio?: number; video?: number };
    size?: number;
    questionCount?: number;
    roundCount?: number;
    packDate?: string;
    url?: string;
  }[];
}

export interface CommunitySiqSearchResult {
  total: number;
  items: CommunitySiqPackItem[];
  unavailable?: boolean;
  error?: string;
}

/**
 * Живой поиск по 10 900+ реальным пользовательским `.siq`-пакам SIGame (FirePacks public JSON API).
 * Возвращает паки до 32 МБ с прямыми ссылками для мгновенной загрузки в комнату в 1 клик.
 */
export async function searchCommunitySiqPacks(
  query: string,
  sort: 'popular' | 'newest' | 'small' = 'popular',
): Promise<CommunitySiqSearchResult> {
  const cleanQ = query.trim().slice(0, 80);
  const sortParams =
    sort === 'small'
      ? { sort: 'size', dir: 'asc' }
      : sort === 'newest'
        ? { sort: 'added', dir: 'desc' }
        : { sort: 'downloads', dir: 'desc' };

  const params = new URLSearchParams({
    ...sortParams,
    page: '1',
    pageSize: '28',
    unrated: '1',
  });
  if (cleanQ) params.set('search', cleanQ);

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 6_500);
  try {
    const res = await fetch(`https://firepacks.net/api/packages?${params.toString()}`, {
      signal: ac.signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        accept: 'application/json',
      },
    });
    if (!res.ok) {
      return {
        total: 0,
        items: [],
        unavailable: true,
        error: `Каталог FirePacks временно недоступен (HTTP ${res.status}). Попробуйте повторить поиск или загрузите .siq файл вручную.`,
      };
    }
    const data = (await res.json()) as FirepacksRawResponse;
    const rawList = Array.isArray(data.packages) ? data.packages : [];

    const items: CommunitySiqPackItem[] = [];
    for (const p of rawList) {
      const dlUrl = typeof p.url === 'string' ? p.url.trim() : '';
      const sizeBytes = Number(p.size ?? 0);
      if (!dlUrl || !/^https?:\/\//i.test(dlUrl)) continue;
      if (!Number.isFinite(sizeBytes) || sizeBytes < 2048 || sizeBytes > MAX_SIQ_FETCH_BYTES) continue;

      const themes: string[] = [];
      for (const r of p.rounds ?? []) {
        for (const t of r.themes ?? []) {
          const tn = typeof t.name === 'string' ? t.name.trim() : '';
          if (tn && themes.length < 8) themes.push(tn.slice(0, 42));
        }
      }

      items.push({
        id: String(p.id ?? items.length),
        name: (typeof p.name === 'string' && p.name.trim() ? p.name.trim() : 'Пользовательский пак').slice(0, 84),
        author: (Array.isArray(p.authors) && p.authors[0] ? String(p.authors[0]).trim() : 'Сообщество').slice(0, 44),
        themes,
        questionCount: Math.max(1, Number(p.questionCount ?? 25) || 25),
        roundCount: Math.max(1, Number(p.roundCount ?? 1) || 1),
        sizeBytes,
        sizeMb: Math.max(0.1, Math.round((sizeBytes / (1024 * 1024)) * 10) / 10),
        imageCount: Math.max(0, Number(p.contentStat?.image ?? 0) || 0),
        audioCount: Math.max(0, Number(p.contentStat?.audio ?? 0) || 0),
        videoCount: Math.max(0, Number(p.contentStat?.video ?? 0) || 0),
        packDate: typeof p.packDate === 'string' ? p.packDate.slice(0, 16) : '',
        downloadUrl: dlUrl,
      });
      if (items.length >= 16) break;
    }

    return {
      total: Number.isFinite(Number(data.total)) ? Number(data.total) : items.length,
      items,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      total: 0,
      items: [],
      unavailable: true,
      error: isAbort
        ? 'Каталог FirePacks не ответил за 6.5 сек. Повторите поиск или загрузите .siq файл вручную.'
        : 'Не удалось подключиться к каталогу FirePacks. Проверьте соединение или загрузите .siq файл вручную.',
    };
  } finally {
    clearTimeout(timer);
  }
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

async function queryItunesStore(term: string, limit: number, country: 'RU' | 'US'): Promise<AutoMusicTrack[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&country=${country}&limit=${limit}`;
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
    return tracks;
  } catch {
    return [];
  } finally {
    clearTimeout(t);
  }
}

async function fetchItunesTerm(term: string, limit = 8): Promise<AutoMusicTrack[]> {
  const key = `${term.toLowerCase().trim()}:${limit}`;
  const cached = musicQueryCache.get(key);
  if (cached && Date.now() - cached.ts < MUSIC_CACHE_TTL_MS) return cached.tracks;

  // Prefer RU storefront so Cyrillic / Russian artists match reliably; fall back to US if empty.
  let tracks = await queryItunesStore(term, limit, 'RU');
  if (tracks.length === 0) {
    tracks = await queryItunesStore(term, limit, 'US');
  }
  if (tracks.length > 0) {
    musicQueryCache.set(key, { ts: Date.now(), tracks });
  }
  return tracks;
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

const MUSIC_SIGAME_PRICES = [100, 200, 300, 400, 500] as const;

function shuffleCopy<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function buildMusicSiqQuestion(id: string, price: number, track: AutoMusicTrack): SiqQuestion {
  const rawAnswers = [
    track.title,
    track.artist,
    `${track.artist} - ${track.title}`,
    `${track.artist} ${track.title}`,
  ];
  const answers: string[] = [];
  const seen = new Set<string>();
  for (const a of rawAnswers) {
    const trimmed = a.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    answers.push(trimmed);
  }
  const yearSuffix = track.year ? ` (${track.year})` : '';
  return {
    id,
    price,
    type: 'standard',
    prompt: '🎵 Угадайте исполнителя или название трека!',
    mediaType: 'audio',
    mediaKey: null,
    mediaUrl: track.previewUrl,
    answers,
    comment: `${track.artist} — ${track.title}${yearSuffix}`,
  };
}

/**
 * Автоматически генерирует полноценный музыкальный SIGame-пак (5 тем × 5 вопросов = 25 живых 30с аудио-треков)
 * через iTunes Search API по кастомному запросу или как микс 5 разнообразных жанров.
 */
export async function generateAutoMusicSiqPack(customQuery?: string): Promise<ParsedSiqPack> {
  const cleanQuery = (customQuery ?? '').trim().slice(0, 80);
  const themes: SiqTheme[] = [];
  let qSeq = 0;

  if (cleanQuery) {
    const primary = await fetchAutoMusicPool({
      presetId: 'pop_hits',
      customQuery: cleanQuery,
      needed: 35,
    });
    const deduped: AutoMusicTrack[] = [];
    const seen = new Set<string>();
    for (const tr of primary) {
      const k = `${tr.artist.toLowerCase()}::${tr.title.toLowerCase()}`;
      if (seen.has(k) || !tr.previewUrl) continue;
      seen.add(k);
      deduped.push(tr);
    }

    if (deduped.length === 0) {
      throw new Error(`По запросу «${cleanQuery}» не найдено треков с аудио-превью. Попробуйте другого артиста или жанр.`);
    }

    // Если iTunes вернул меньше 25 треков, добираем популярные хиты для заполнения табло 5×5.
    if (deduped.length < 25) {
      const extra = await fetchAutoMusicPool({ presetId: 'pop_hits', needed: 28 });
      for (const tr of shuffleCopy(extra)) {
        if (deduped.length >= 25) break;
        const k = `${tr.artist.toLowerCase()}::${tr.title.toLowerCase()}`;
        if (seen.has(k) || !tr.previewUrl) continue;
        seen.add(k);
        deduped.push(tr);
      }
    }

    const selected = deduped.slice(0, 25);
    const themeNames = [
      `🔥 Хиты: ${cleanQuery.slice(0, 28)}`,
      '⚡ Быстрый старт',
      '🎸 Классика и Альбомы',
      '🎧 Глубокий срез',
      '🏆 Финальный раунд',
    ];

    // Распределяем по темам «змейкой», чтобы топ-хиты чаще попадали на 100–200, а редкие треки на 400–500.
    const buckets: AutoMusicTrack[][] = [[], [], [], [], []];
    for (let i = 0; i < selected.length; i++) {
      const targetBucket = buckets[i % 5]!;
      if (targetBucket.length < 5) {
        targetBucket.push(selected[i]!);
      }
    }

    for (let tIdx = 0; tIdx < buckets.length; tIdx++) {
      const tracks = buckets[tIdx]!;
      if (tracks.length === 0) continue;
      const questions: SiqQuestion[] = tracks.map((tr, idx) => {
        qSeq += 1;
        const price = MUSIC_SIGAME_PRICES[idx] ?? (idx + 1) * 100;
        return buildMusicSiqQuestion(`msq-${qSeq}`, price, tr);
      });
      themes.push({
        name: (themeNames[tIdx] ?? `Подборка ${tIdx + 1}`).slice(0, 60),
        questions,
      });
    }
  } else {
    const [popPool, rockPool, ruRockPool, ruRapPool, animePool, ostPool] = await Promise.all([
      fetchAutoMusicPool({ presetId: 'pop_hits', needed: 16 }),
      fetchAutoMusicPool({ presetId: 'rock_classic', needed: 16 }),
      fetchAutoMusicPool({ presetId: 'ru_rock', needed: 16 }),
      fetchAutoMusicPool({ presetId: 'ru_pop_rap', needed: 16 }),
      fetchAutoMusicPool({ presetId: 'anime_ost', needed: 12 }),
      fetchAutoMusicPool({ presetId: 'game_movie_ost', needed: 12 }),
    ]);

    const mixedOstPool = [...shuffleCopy(animePool).slice(0, 8), ...shuffleCopy(ostPool).slice(0, 8)];
    const themeSources: { name: string; pool: AutoMusicTrack[] }[] = [
      { name: '🔥 Мировые поп-хиты', pool: popPool },
      { name: '🎸 Рок и Метал', pool: rockPool },
      { name: '⚡ Русский рок', pool: ruRockPool },
      { name: '🎤 Ру-хиты и Рэп', pool: ruRapPool },
      { name: '🇯🇵 Аниме и OST игр', pool: mixedOstPool },
    ];

    const usedKeys = new Set<string>();
    for (const src of themeSources) {
      const picked: AutoMusicTrack[] = [];
      for (const tr of shuffleCopy(src.pool)) {
        if (picked.length >= 5) break;
        const k = `${tr.artist.toLowerCase()}::${tr.title.toLowerCase()}`;
        if (usedKeys.has(k) || !tr.previewUrl) continue;
        usedKeys.add(k);
        picked.push(tr);
      }
      if (picked.length === 0) continue;
      const questions: SiqQuestion[] = picked.map((tr, idx) => {
        qSeq += 1;
        const price = MUSIC_SIGAME_PRICES[idx] ?? (idx + 1) * 100;
        return buildMusicSiqQuestion(`msq-${qSeq}`, price, tr);
      });
      themes.push({ name: src.name, questions });
    }
  }

  if (themes.length === 0 || qSeq === 0) {
    throw new Error('Не удалось загрузить аудио-треки из iTunes API. Попробуйте снова чуть позже.');
  }

  const packId = `music-${randomBytes(4).toString('hex')}`;
  const title = cleanQuery
    ? `🎵 Муз-SIGame: ${cleanQuery.slice(0, 48)}`
    : '🎵 Музыкальный SIGame · Микс 5 жанров';

  const pack: ParsedSiqPack = {
    id: packId,
    title,
    author: 'Auto-Music iTunes',
    rounds: [
      {
        name: cleanQuery
          ? `Раунд 1 · ${cleanQuery.slice(0, 40)}`
          : 'Раунд 1 · Угадай мелодию (30с аудио)',
        themes,
      },
    ],
    mediaFiles: new Map(),
    questionCount: qSeq,
    tags: cleanQuery ? ['Музыка', 'Аудио', cleanQuery.slice(0, 20)] : ['Музыка', 'Аудио', 'Авто-пак'],
    category: 'music',
    isAutoMusic: true,
  };

  saveServerSiqPack(pack);
  return pack;
}
