import { randomBytes } from 'node:crypto';
import {
  AttachmentBuilder,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  type Client,
  type GuildMember,
} from 'discord.js';
import type { Logger } from '../../../core/logger.js';
import {
  getDefaultDiscordChannelId,
  getGeminiApiKey,
  getGeminiModelCascade,
  getGroqApiKey,
  listSendableDiscordChannels,
  type DiscordChannelInfo,
} from '../ai/helium-engine.js';

export const COMIC_SCENE_PLATES = [
  'gaming_room',
  'gamer_shock',
  'boss_fight',
  'office',
  'street_night',
  'rooftop',
  'bar',
  'voice_call',
  'mastermind',
  'lan_chaos',
] as const;

export type ComicScenePlateId = (typeof COMIC_SCENE_PLATES)[number];
export type ComicArtSource = 'nano-banana' | 'hf-flux' | 'pollinations' | 'manga-plate';
export type ComicCameraCrop = 'full' | 'zoom_left' | 'zoom_right' | 'closeup' | 'tilt';

export type ComicStyleId = 'manga' | 'noir' | 'cyberpunk' | 'classic';
export type ComicToneId = 'meme' | 'epic' | 'noir_drama' | 'absurd';
export type ComicSettingId =
  | 'gaming_room'
  | 'voice_call'
  | 'street_night'
  | 'bar'
  | 'boss_fight'
  | 'rooftop'
  | 'office'
  | 'dungeon';
export type ComicMoodId = 'smug' | 'shock' | 'rage' | 'sad' | 'laugh' | 'cool' | 'dead';
export type ComicBubbleType = 'speech' | 'shout' | 'thought';

export interface ComicCastMember {
  id: string;
  name: string;
  avatarUrl?: string;
  accentColor: string;
}

export interface ComicPanelCharacter {
  name: string;
  slot: 'left' | 'right' | 'center';
  mood: ComicMoodId;
  speech?: string;
  bubbleType?: ComicBubbleType;
}

export interface ComicPanelSpec {
  index: number;
  setting: ComicSettingId;
  scenePlate: ComicScenePlateId;
  artUrl: string;
  artSource: ComicArtSource;
  imagePrompt?: string;
  cameraCrop?: ComicCameraCrop;
  caption: string;
  sfx?: string;
  characters: ComicPanelCharacter[];
}

export interface ComicScriptResult {
  title: string;
  subtitle: string;
  style: ComicStyleId;
  tone: ComicToneId;
  panels: [ComicPanelSpec, ComicPanelSpec, ComicPanelSpec, ComicPanelSpec];
  provider: string;
  model: string;
  artEngineLabel: string;
  elapsedMs: number;
}

export interface GenerateComicScriptInput {
  story: string;
  style: ComicStyleId;
  tone: ComicToneId;
  cast: readonly ComicCastMember[];
  logger?: Logger;
}

export interface ComicMembersResult {
  members: ComicCastMember[];
  connected: boolean;
}

export type AvatarProxyResult =
  | { ok: true; buffer: Buffer; contentType: string }
  | { ok: false; statusCode: number; error: string };

export interface ShareComicToDiscordInput {
  discordClient?: Client;
  guildId: string;
  channelId?: string | null;
  title: string;
  subtitle?: string;
  style?: ComicStyleId;
  pngBase64: string;
  publicUrl?: string;
  logger?: Logger;
}

export type ShareComicToDiscordResult =
  | { ok: true; channelId: string; channelName: string }
  | { ok: false; statusCode: number; error: string };

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const POLLINATIONS_ENDPOINT = 'https://text.pollinations.ai/';
const NANO_BANANA_MODELS = ['gemini-3.1-flash-lite-image', 'gemini-nano-banana-3'] as const;
const HF_FLUX_ENDPOINT =
  'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell';
const POLLINATIONS_IMAGE_BASE = 'https://gen.pollinations.ai/image';

const GEMINI_TIMEOUT_MS = 18_000;
const GROQ_TIMEOUT_MS = 14_000;
const POLLINATIONS_TIMEOUT_MS = 10_000;
const AVATAR_FETCH_TIMEOUT_MS = 7_000;
const NANO_BANANA_TIMEOUT_MS = 14_000;
const HF_FLUX_TIMEOUT_MS = 16_000;
const POLLINATIONS_IMAGE_TIMEOUT_MS = 16_000;
const NANO_BANANA_COOLDOWN_MS = 10 * 60 * 1000;

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const MAX_AVATAR_CACHE_BYTES = 10 * 1024 * 1024;
const AVATAR_CACHE_TTL_MS = 60 * 60 * 1000;

const MAX_COMIC_ART_BYTES = 6 * 1024 * 1024;
const MAX_COMIC_ART_CACHE_BYTES = 24 * 1024 * 1024;
const COMIC_ART_CACHE_TTL_MS = 60 * 60 * 1000;
const COMIC_ART_TOKEN_RE = /^[0-9a-f]{12}$/;

const MAX_DISCORD_PNG_BYTES = 6 * 1024 * 1024;
const MAX_DISCORD_PNG_BASE64_CHARS = 8_400_000;
const SNOWFLAKE_RE = /^\d{15,22}$/;
const GENERAL_CHANNEL_RE = /^(?:general|основн|чат|chat|игр|games?|бот|bot|пати|party|флуд|flood|лобби|lobby|мем|meme)/i;

const ALLOWED_AVATAR_HOSTS: ReadonlySet<string> = new Set([
  'cdn.discordapp.com',
  'media.discordapp.net',
]);

const VALID_SETTINGS: ReadonlySet<ComicSettingId> = new Set([
  'gaming_room',
  'voice_call',
  'street_night',
  'bar',
  'boss_fight',
  'rooftop',
  'office',
  'dungeon',
]);

const VALID_SCENE_PLATES: ReadonlySet<ComicScenePlateId> = new Set(COMIC_SCENE_PLATES);

const VALID_CAMERA_CROPS: ReadonlySet<ComicCameraCrop> = new Set([
  'full',
  'zoom_left',
  'zoom_right',
  'closeup',
  'tilt',
]);

const VALID_MOODS: ReadonlySet<ComicMoodId> = new Set([
  'smug',
  'shock',
  'rage',
  'sad',
  'laugh',
  'cool',
  'dead',
]);

const VALID_BUBBLES: ReadonlySet<ComicBubbleType> = new Set(['speech', 'shout', 'thought']);

const RASTER_STYLE_DIRECTIVES: Readonly<Record<ComicStyleId, string>> = {
  manga:
    'Japanese seinen manga ink illustration, dramatic black and white lineart, crisp screentone shading, dynamic speedlines, high contrast',
  noir: 'Dark graphic novel noir ink art, stark chiaroscuro shadows, moody amber rim lighting, rain atmosphere, cinematic framing',
  cyberpunk:
    'Cyberpunk anime graphic novel panel, crisp ink lineart, neon cyan and warm solar gold lighting, moody night cityscape',
  classic:
    'Classic bold ink comic book illustration, vibrant retro graphic novel lighting, expressive composition, clean ink contours',
};

const PLATE_DEFAULT_PROMPTS: Readonly<Record<ComicScenePlateId, string>> = {
  gaming_room: 'Confident gamer smirking in front of glowing dual-monitor gaming PC desk setup, dynamic manga angle',
  gamer_shock: 'Shocked gamer gripping head in total panic in front of bright PC monitor at dark gaming desk, dramatic impact lines',
  boss_fight: 'Colossal barbed iron meat hook on heavy chains lunging straight toward camera through smoke and shattered stone, epic action frame',
  office: 'Sweating frantic server admin typing desperately at laptop in front of towering blinking server racks',
  street_night: 'Atmospheric rainy night Tokyo alley with wet reflections, neon signage shapes, dramatic shadows',
  rooftop: 'Dramatic nocturnal anime skyscraper rooftop overlooking city skyline beneath a huge luminous full moon',
  bar: 'Moody late-night wooden bar counter with glowing amber glass, curls of smoke and venetian blind shadows',
  voice_call: 'Passionate anime vocalist shouting dramatically into a handheld karaoke microphone with explosive kinetic soundwaves',
  mastermind: 'Shadowy anime mastermind pushing up brightly gleaming reflective glasses with a sly victorious smirk',
  lan_chaos: 'Chaotic late-night LAN party desk littered with energy drink cans, tangled headphones, glowing monitors and speedlines',
};

const DEFAULT_PANEL_CROPS: readonly [ComicCameraCrop, ComicCameraCrop, ComicCameraCrop, ComicCameraCrop] = [
  'full',
  'closeup',
  'tilt',
  'zoom_right',
];

let nanoBananaCooldownUntilMs = 0;

const CAST_ACCENT_PALETTE: readonly string[] = [
  '#ffdb4d',
  '#38bdf8',
  '#34d399',
  '#fb7185',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#60a5fa',
];

export const BUILTIN_COMIC_CAST: readonly ComicCastMember[] = [
  { id: 'builtin-captain', name: 'Капитан', accentColor: '#ffdb4d' },
  { id: 'builtin-mid', name: 'Мидер', accentColor: '#38bdf8' },
  { id: 'builtin-support', name: 'Саппорт', accentColor: '#34d399' },
  { id: 'builtin-carry', name: 'Керри', accentColor: '#fb7185' },
  { id: 'builtin-admin', name: 'Админ', accentColor: '#a78bfa' },
  { id: 'builtin-rookie', name: 'Новичок', accentColor: '#fb923c' },
];

const STYLE_LABELS_RU: Readonly<Record<ComicStyleId, string>> = {
  manga: 'Манга B&W',
  noir: 'Нуар',
  cyberpunk: 'Киберпанк',
  classic: 'Классик',
};

const STYLE_EMBED_COLORS: Readonly<Record<ComicStyleId, number>> = {
  manga: 0xe4e4e7,
  noir: 0xf59e0b,
  cyberpunk: 0x38bdf8,
  classic: 0xffdb4d,
};

const TONE_DIRECTIVES: Readonly<Record<ComicToneId, string>> = {
  meme: 'Острый геймерско-дискордный мемный юмор, панчлайны, самоирония, короткие бьющие реплики.',
  epic: 'Пафосная героическая драма, которая смешно контрастирует с бытовым или игровым фейлом.',
  noir_drama: 'Мрачный детективный монолог в духе нуара, циничные наблюдения, холодная ирония.',
  absurd: 'Сюрреалистичный абсурдный поворот, эскалация до нелепого финала и неожиданный панчлайн.',
};

const STYLE_DIRECTIVES: Readonly<Record<ComicStyleId, string>> = {
  manga: 'Динамичная японская манга: резкие смены эмоций, драматичные SFX, короткие экспрессивные реплики.',
  noir: 'Чёрно-белый криминальный комикс с янтарным светом: сухие лаконичные подписи рассказчика, холодный юмор.',
  cyberpunk: 'Неоновый киберпанк 2099: техно-сленг, баги матрицы, сбои систем и наглый драйв.',
  classic: 'Классический газетный/супергеройский комикс: яркий темп, чёткая завязка и взрывной панчлайн.',
};

interface AvatarCacheEntry {
  buffer: Buffer;
  contentType: string;
  cachedAt: number;
}

class AvatarLruCache {
  private readonly store = new Map<string, AvatarCacheEntry>();
  private totalBytes = 0;

  get(key: string): AvatarCacheEntry | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > AVATAR_CACHE_TTL_MS) {
      this.store.delete(key);
      this.totalBytes = Math.max(0, this.totalBytes - entry.buffer.byteLength);
      return null;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    return entry;
  }

  set(key: string, buffer: Buffer, contentType: string): void {
    const size = buffer.byteLength;
    if (size > MAX_AVATAR_BYTES || size > MAX_AVATAR_CACHE_BYTES) return;
    const prev = this.store.get(key);
    if (prev) {
      this.totalBytes = Math.max(0, this.totalBytes - prev.buffer.byteLength);
      this.store.delete(key);
    }
    while (this.totalBytes + size > MAX_AVATAR_CACHE_BYTES && this.store.size > 0) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.store.get(oldestKey);
      this.store.delete(oldestKey);
      if (oldest) {
        this.totalBytes = Math.max(0, this.totalBytes - oldest.buffer.byteLength);
      }
    }
    this.store.set(key, { buffer, contentType, cachedAt: Date.now() });
    this.totalBytes += size;
  }
}

const avatarCache = new AvatarLruCache();

interface ComicArtCacheEntry {
  buffer: Buffer;
  contentType: string;
  cachedAt: number;
}

class ComicArtLruCache {
  private readonly store = new Map<string, ComicArtCacheEntry>();
  private totalBytes = 0;

  get(token: string): { buffer: Buffer; contentType: string } | null {
    if (!COMIC_ART_TOKEN_RE.test(token)) return null;
    const entry = this.store.get(token);
    if (!entry) return null;
    if (Date.now() - entry.cachedAt > COMIC_ART_CACHE_TTL_MS) {
      this.store.delete(token);
      this.totalBytes = Math.max(0, this.totalBytes - entry.buffer.byteLength);
      return null;
    }
    this.store.delete(token);
    this.store.set(token, entry);
    return { buffer: entry.buffer, contentType: entry.contentType };
  }

  put(buffer: Buffer, contentType: string): string | null {
    const size = buffer.byteLength;
    if (size < 512 || size > MAX_COMIC_ART_BYTES || size > MAX_COMIC_ART_CACHE_BYTES) return null;
    let token = randomBytes(6).toString('hex');
    while (this.store.has(token)) {
      token = randomBytes(6).toString('hex');
    }
    while (this.totalBytes + size > MAX_COMIC_ART_CACHE_BYTES && this.store.size > 0) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.store.get(oldestKey);
      this.store.delete(oldestKey);
      if (oldest) {
        this.totalBytes = Math.max(0, this.totalBytes - oldest.buffer.byteLength);
      }
    }
    this.store.set(token, { buffer, contentType, cachedAt: Date.now() });
    this.totalBytes += size;
    return token;
  }
}

const comicArtCache = new ComicArtLruCache();

export function getCachedComicArt(token: string): { buffer: Buffer; contentType: string } | null {
  return comicArtCache.get(token);
}

export function plateAssetUrl(plate: ComicScenePlateId): string {
  return `/assets/comics/${plate}.jpg`;
}

export function stripEmojis(raw: string): string {
  return raw
    .replace(/[\p{Extended_Pictographic}\u{FE0E}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  const cleaned = stripEmojis(raw.replace(/[\r\n\t]+/g, ' '));
  if (cleaned.length <= maxLen) return cleaned;
  const slice = cleaned.slice(0, maxLen).trimEnd();
  const lastSpace = slice.lastIndexOf(' ');
  if (lastSpace >= Math.floor(maxLen * 0.65)) {
    return slice.slice(0, lastSpace).trimEnd();
  }
  return slice;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickMemberAccentColor(member: GuildMember): string {
  const hex = member.displayHexColor;
  if (hex && /^#[0-9a-f]{6}$/i.test(hex) && hex.toLowerCase() !== '#000000') {
    return hex;
  }
  const idx = hashString(member.id) % CAST_ACCENT_PALETTE.length;
  return CAST_ACCENT_PALETTE[idx] ?? '#ffdb4d';
}

function presenceRank(member: GuildMember): number {
  const status = member.presence?.status;
  if (status === 'online') return 0;
  if (status === 'idle') return 1;
  if (status === 'dnd') return 2;
  return 3;
}

function sanitizeAccentColor(raw: string | undefined, seed: string): string {
  if (raw && /^#[0-9a-f]{6}$/i.test(raw.trim())) {
    return raw.trim();
  }
  const idx = hashString(seed) % CAST_ACCENT_PALETTE.length;
  return CAST_ACCENT_PALETTE[idx] ?? '#ffdb4d';
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Timeout after ${timeoutMs}ms`));
  }, timeoutMs);
  timer.unref?.();
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function listDiscordComicMembers(
  discordClient: Client | undefined,
  guildId: string,
): Promise<ComicMembersResult> {
  if (!discordClient || !discordClient.isReady() || !guildId) {
    return {
      members: BUILTIN_COMIC_CAST.map((m) => ({ ...m })),
      connected: false,
    };
  }

  const guild =
    discordClient.guilds.cache.get(guildId) ??
    (await discordClient.guilds.fetch(guildId).catch(() => null));
  if (!guild) {
    return {
      members: BUILTIN_COMIC_CAST.map((m) => ({ ...m })),
      connected: false,
    };
  }

  let membersPool = [...guild.members.cache.values()].filter((m) => !m.user.bot);
  if (membersPool.length < 10) {
    const fetched = await guild.members.fetch({ limit: 40, time: 3000 }).catch(() => null);
    if (fetched && fetched.size > 0) {
      membersPool = [...fetched.values()].filter((m) => !m.user.bot);
    }
  }

  if (membersPool.length === 0) {
    return {
      members: BUILTIN_COMIC_CAST.map((m) => ({ ...m })),
      connected: true,
    };
  }

  membersPool.sort((a, b) => {
    const pa = presenceRank(a);
    const pb = presenceRank(b);
    if (pa !== pb) return pa - pb;
    return a.displayName.localeCompare(b.displayName, 'ru', { sensitivity: 'base' });
  });

  const mapped: ComicCastMember[] = membersPool.slice(0, 40).map((m) => {
    const rawName = cleanText(m.displayName || m.user.username, 22) || 'Игрок';
    const rawAvatar = m.displayAvatarURL({ extension: 'png', size: 256 });
    const entry: ComicCastMember = {
      id: m.id,
      name: rawName,
      accentColor: pickMemberAccentColor(m),
    };
    if (rawAvatar && rawAvatar.startsWith('https://')) {
      entry.avatarUrl = `/api/comics/avatar?url=${encodeURIComponent(rawAvatar)}`;
    }
    return entry;
  });

  return {
    members: mapped,
    connected: true,
  };
}

function validateDiscordAvatarUrl(rawUrl: string): URL | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 512) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password || parsed.port) return null;
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_AVATAR_HOSTS.has(host)) return null;
  if (!parsed.pathname || parsed.pathname === '/' || parsed.pathname.includes('..')) return null;
  return parsed;
}

async function readLimitedResponseBuffer(response: Response, maxBytes: number): Promise<Buffer | null> {
  const clHeader = response.headers.get('content-length');
  if (clHeader) {
    const declared = Number(clHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return null;
    }
  }

  const body = response.body;
  if (!body) {
    const ab = await response.arrayBuffer();
    if (ab.byteLength > maxBytes) return null;
    return Buffer.from(ab);
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, total);
}

export async function fetchDiscordAvatarProxy(rawUrl: string): Promise<AvatarProxyResult> {
  const validated = validateDiscordAvatarUrl(rawUrl);
  if (!validated) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Разрешены только HTTPS-аватары с cdn.discordapp.com или media.discordapp.net.',
    };
  }

  const cacheKey = validated.toString();
  const hit = avatarCache.get(cacheKey);
  if (hit) {
    return { ok: true, buffer: hit.buffer, contentType: hit.contentType };
  }

  try {
    let targetUrl = cacheKey;
    let res = await fetchWithTimeout(
      targetUrl,
      {
        method: 'GET',
        redirect: 'manual',
        headers: {
          accept: 'image/png, image/webp, image/jpeg, image/gif',
        },
      },
      AVATAR_FETCH_TIMEOUT_MS,
    );

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location') ?? '';
      const nextValidated = validateDiscordAvatarUrl(loc);
      if (!nextValidated) {
        return { ok: false, statusCode: 403, error: 'Небезопасный редирект аватара.' };
      }
      targetUrl = nextValidated.toString();
      res = await fetchWithTimeout(
        targetUrl,
        {
          method: 'GET',
          redirect: 'error',
          headers: {
            accept: 'image/png, image/webp, image/jpeg, image/gif',
          },
        },
        AVATAR_FETCH_TIMEOUT_MS,
      );
    }

    if (!res.ok) {
      return { ok: false, statusCode: 502, error: 'Discord CDN не вернул изображение аватара.' };
    }

    const rawCt = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!rawCt.startsWith('image/')) {
      return { ok: false, statusCode: 415, error: 'Ответ сервера не является изображением.' };
    }

    const buffer = await readLimitedResponseBuffer(res, MAX_AVATAR_BYTES);
    if (!buffer || buffer.byteLength === 0) {
      return { ok: false, statusCode: 413, error: 'Размер аватара превышает лимит 2 МБ.' };
    }

    avatarCache.set(cacheKey, buffer, rawCt);
    return { ok: true, buffer, contentType: rawCt };
  } catch {
    return { ok: false, statusCode: 502, error: 'Не удалось загрузить аватар с Discord CDN.' };
  }
}

function buildScriptSystemPrompt(style: ComicStyleId, tone: ComicToneId): string {
  return [
    'Ты — топовый сценарист и режиссёр коротких 4-кадровых комиксов на русском языке для Discord-сервера друзей.',
    `Художественный стиль: ${STYLE_LABELS_RU[style]} (${STYLE_DIRECTIVES[style]})`,
    `Комедийный тон: ${TONE_DIRECTIVES[tone]}`,
    '',
    'ОБЯЗАТЕЛЬНАЯ СТРУКТУРА 4 КАДРОВ:',
    '- Кадр 0 (index: 0): Завязка — задай ситуацию, обещание или уверенный старт.',
    '- Кадр 1 (index: 1): Эскалация — ставки растут, экшен, уверенность зашкаливает или всё начинает идти не по плану.',
    '- Кадр 2 (index: 2): Поворот / Фейл — резкий облом, тильт, шок, баг или катастрофа.',
    '- Кадр 3 (index: 3): Панчлайн — хлёсткая финальная добивка, которая замыкает шутку.',
    '',
    'ВИЗУАЛЬНЫЕ СЦЕНЫ (scenePlate — выбери 4 РАЗНЫХ значения для 4 кадров!):',
    '- "gaming_room": уверенный геймер с ухмылкой за двумя мониторами',
    '- "gamer_shock": геймер в полном шоке/тильте схватился за голову у ПК',
    '- "boss_fight": гигантский железный хук на цепях летит прямо в камеру, эпичный экшен',
    '- "office": вспотевший админ в панике за ноутбуком перед серверными стойками',
    '- "street_night": атмосферная дождливая ночная улица Токио / нуар-переулок',
    '- "rooftop": драматичная ночная крыша мегаполиса под полной луной',
    '- "bar": мрачный ночной бар с деревянной стойкой и дымом',
    '- "voice_call": страстный крик в караоке-микрофон со звуковыми волнами',
    '- "mastermind": теневой гений поправляет сияющие очки со злодейской ухмылкой',
    '- "lan_chaos": хаотичный ночной LAN-стол в банках энергетиков, проводах и мониторах',
    '',
    'СТРОГИЕ ПРАВИЛА ФОРМАТА JSON:',
    '- Верни ТОЛЬКО один валидный JSON-объект без Markdown-обрамления и без комментариев.',
    '- НИ ОДНОГО эмодзи или смайлика ни в одном поле!',
    '- Поле title: короткий сочный заголовок выпуска на русском (до 42 символов).',
    '- Поле subtitle: короткий подзаголовок/слоган (до 56 символов).',
    '- Поле panels: массив ровно из 4 объектов (index 0, 1, 2, 3).',
    '- Поле setting: строго одно из ["gaming_room","voice_call","street_night","bar","boss_fight","rooftop","office","dungeon"].',
    '- Поле scenePlate: строго одно из 10 значений выше, ВСЕ 4 КАДРА ДОЛЖНЫ ИМЕТЬ РАЗНЫЕ scenePlate!',
    '- Поле cameraCrop: строго одно из ["full","zoom_left","zoom_right","closeup","tilt"].',
    '- Поле imagePrompt: яркое визуальное описание сцены кадра НА АНГЛИЙСКОМ ЯЗЫКЕ (до 200 символов, динамичный манга/комикс-кадр, БЕЗ текста и БЕЗ речевых пузырей!).',
    '- Поле caption: краткая подпись рассказчика в верхнем левом углу кадра (до 65 символов).',
    '- Поле sfx: необязательный комикс-звук капсом на русском до 14 символов (например "БАН!", "КРИТ!", "ТИЛЬТ!", "ХУК!", "КРАШ!", "БАМ!"). Ставь в 2-3 кадрах.',
    '- Поле characters: массив из 1 или 2 персонажей в кадре. Используй ТОЛЬКО точные имена из переданного списка актёров!',
    '- Если персонаж 1 — slot "left" или "right". Если 2 — один "left", второй "right".',
    '- Поле mood: строго одно из ["smug","shock","rage","sad","laugh","cool","dead"].',
    '- Поле speech: живая, бьющая реплика до 75 символов (без воды, чтобы идеально читалась в пузыре).',
    '- Поле bubbleType: строго одно из ["speech","shout","thought"].',
  ].join('\n');
}

function buildScriptUserPrompt(story: string, cast: readonly ComicCastMember[]): string {
  const castNames = cast.map((c, idx) => `${idx + 1}. ${c.name}`).join('\n');
  return [
    `Сюжет пользователя: ${story}`,
    '',
    'Актёры выпуска (используй ТОЛЬКО эти имена):',
    castNames,
    '',
    'Верни строго JSON по схеме (4 кадра с 4 РАЗНЫМИ scenePlate):',
    '{"title":"...","subtitle":"...","panels":[{"index":0,"setting":"gaming_room","scenePlate":"gaming_room","cameraCrop":"full","imagePrompt":"Confident anime gamer smirking at dual monitors, dramatic manga ink","caption":"...","sfx":"...","characters":[{"name":"...","slot":"left","mood":"smug","speech":"...","bubbleType":"speech"}]}]}',
  ].join('\n');
}

function extractJsonObjectString(raw: string): string | null {
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  return stripped.slice(start, end + 1);
}

function matchCastName(rawName: string, cast: readonly ComicCastMember[], fallbackIndex: number): string {
  const cleaned = cleanText(rawName, 28).toLowerCase();
  if (cleaned) {
    const exact = cast.find((m) => m.name.toLowerCase() === cleaned);
    if (exact) return exact.name;
    const partial = cast.find(
      (m) => m.name.toLowerCase().includes(cleaned) || cleaned.includes(m.name.toLowerCase()),
    );
    if (partial) return partial.name;
  }
  const chosen = cast[fallbackIndex % cast.length] ?? BUILTIN_COMIC_CAST[0]!;
  return chosen.name;
}

function normalizeSetting(raw: unknown, fallback: ComicSettingId): ComicSettingId {
  if (typeof raw === 'string' && VALID_SETTINGS.has(raw as ComicSettingId)) {
    return raw as ComicSettingId;
  }
  return fallback;
}

function normalizeScenePlate(raw: unknown): ComicScenePlateId | null {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase().replace(/\.jpg$/i, '');
    if (VALID_SCENE_PLATES.has(clean as ComicScenePlateId)) {
      return clean as ComicScenePlateId;
    }
  }
  return null;
}

function normalizeCameraCrop(raw: unknown, panelIndex: number): ComicCameraCrop {
  if (typeof raw === 'string' && VALID_CAMERA_CROPS.has(raw as ComicCameraCrop)) {
    return raw as ComicCameraCrop;
  }
  return DEFAULT_PANEL_CROPS[panelIndex % 4] ?? 'full';
}

function normalizeImagePrompt(raw: unknown, plate: ComicScenePlateId): string {
  const cleaned = cleanText(raw, 220);
  if (cleaned.length >= 16 && /[a-zA-Z]{4,}/.test(cleaned)) {
    return cleaned;
  }
  return PLATE_DEFAULT_PROMPTS[plate];
}

function scorePlateForPanel(
  plate: ComicScenePlateId,
  panel: ComicPanelSpec,
  storyLow: string,
  style: ComicStyleId,
): number {
  const panelText = [
    panel.caption,
    panel.sfx ?? '',
    panel.imagePrompt ?? '',
    ...panel.characters.map((c) => c.speech ?? ''),
  ]
    .join(' ')
    .toLowerCase();
  const moods = panel.characters.map((c) => c.mood);
  const hasMood = (...targets: ComicMoodId[]): boolean => moods.some((m) => targets.includes(m));
  let score = 0;

  // Direct setting alignment
  if (panel.setting === plate) score += 26;
  if (panel.setting === 'dungeon' && plate === 'boss_fight') score += 22;

  // Panel-local keyword signals (highest weight)
  switch (plate) {
    case 'boss_fight':
      if (/хук|пудж|босс|файт|катка|крит|ульт|керри|рейд|арен|дракон|меч|монстр|hook|boss|battle/i.test(panelText)) {
        score += 36;
      }
      if (/хук|пудж|босс|файт|катка/i.test(storyLow) && (panel.index === 1 || panel.index === 2)) {
        score += 18;
      }
      break;
    case 'gamer_shock':
      if (hasMood('shock', 'rage', 'dead')) score += 26;
      if (/тильт|шок|паник|ужас|крик|проигр|луз|мегакрип|краш|притянул|что ты|shock|panic/i.test(panelText)) {
        score += 32;
      }
      if (panel.index === 2) score += 12;
      break;
    case 'mastermind':
      if (hasMood('smug', 'cool')) score += 24;
      if (/план|хитр|гений|инициац|фича|ивент|задуман|очки|учись|все по плану|всё по плану|mastermind|smirk/i.test(panelText)) {
        score += 34;
      }
      if (panel.index === 3) score += 16;
      break;
    case 'gaming_room':
      if (/геймер|пк|комп|монитор|мышь|клав|00:00|спать|быстр|катка|gamer|monitor/i.test(panelText)) {
        score += 26;
      }
      if (panel.index === 0) score += 18;
      break;
    case 'lan_chaos':
      if (hasMood('rage', 'dead', 'laugh')) score += 14;
      if (/хаос|утро|рассвет|04:|05:|будильник|энергетик|банки|разгром|лан|lan|ночн|четвёрт|лузстрик|chaos/i.test(panelText)) {
        score += 34;
      }
      if (panel.index === 1 || panel.index === 2 || panel.index === 3) score += 8;
      break;
    case 'office':
      if (/админ|сервер|роль|ролей|бан|вайп|код|деплой|офис|работ|настройк|клик|мисклик|admin|server/i.test(panelText)) {
        score += 38;
      }
      if (/админ|сервер|роль|бан/i.test(storyLow)) score += 14;
      break;
    case 'voice_call':
      if (/караок|микро|войс|петь|спою|песн|робоголос|вокал|звук|наушник|куплет|микрофон|karaoke|mic/i.test(panelText)) {
        score += 38;
      }
      if (/караок|микро|войс|петь|робоголос/i.test(storyLow)) score += 14;
      break;
    case 'street_night':
      if (/ночь|ночн|улиц|дожд|фонар|переулок|город|alley|rain|street/i.test(panelText)) {
        score += 34;
      }
      if (/ночь|улиц/i.test(storyLow)) score += 14;
      if (style === 'noir') score += 12;
      break;
    case 'bar':
      if (/бар|пиво|пив|коктейл|выпи|кружк|туса|клуб|таверн|bar|drink/i.test(panelText)) {
        score += 34;
      }
      if (/бар|пиво/i.test(storyLow)) score += 14;
      if (style === 'noir') score += 8;
      break;
    case 'rooftop':
      if (/финал|крыш|луна|небо|рассвет|горизонт|птиц|тишин|rooftop|moon|skyline/i.test(panelText)) {
        score += 32;
      }
      if (/финал|крыш/i.test(storyLow)) score += 14;
      if (style === 'cyberpunk') score += 12;
      if (panel.index === 3) score += 10;
      break;
  }

  return score;
}

function assignDistinctScenePlates(
  panels: [ComicPanelSpec, ComicPanelSpec, ComicPanelSpec, ComicPanelSpec],
  preferredPlates: readonly (ComicScenePlateId | null)[],
  story: string,
  style: ComicStyleId,
): void {
  const storyLow = story.toLowerCase();
  const used = new Set<ComicScenePlateId>();

  for (let i = 0; i < 4; i++) {
    const panel = panels[i]!;
    const preferred = preferredPlates[i] ?? null;

    let chosen: ComicScenePlateId | null = null;
    if (preferred && !used.has(preferred)) {
      chosen = preferred;
    } else {
      let bestPlate: ComicScenePlateId = COMIC_SCENE_PLATES[i] ?? 'gaming_room';
      let bestScore = -1;
      for (const candidate of COMIC_SCENE_PLATES) {
        if (used.has(candidate)) continue;
        const score = scorePlateForPanel(candidate, panel, storyLow, style);
        if (score > bestScore) {
          bestScore = score;
          bestPlate = candidate;
        }
      }
      chosen = bestPlate;
    }

    used.add(chosen);
    panel.scenePlate = chosen;
    panel.artUrl = plateAssetUrl(chosen);
    panel.artSource = 'manga-plate';
    panel.cameraCrop = normalizeCameraCrop(panel.cameraCrop, i);
    panel.imagePrompt = normalizeImagePrompt(panel.imagePrompt, chosen);
  }
}

function normalizeMood(raw: unknown, fallback: ComicMoodId): ComicMoodId {
  if (typeof raw === 'string' && VALID_MOODS.has(raw as ComicMoodId)) {
    return raw as ComicMoodId;
  }
  return fallback;
}

function normalizeBubbleType(raw: unknown, mood: ComicMoodId): ComicBubbleType {
  if (typeof raw === 'string' && VALID_BUBBLES.has(raw as ComicBubbleType)) {
    return raw as ComicBubbleType;
  }
  if (mood === 'rage' || mood === 'shock') return 'shout';
  if (mood === 'sad' || mood === 'dead') return 'thought';
  return 'speech';
}

function parseAndNormalizeComicScript(
  rawText: string,
  story: string,
  style: ComicStyleId,
  tone: ComicToneId,
  cast: readonly ComicCastMember[],
  defaultSetting: ComicSettingId,
): Omit<ComicScriptResult, 'provider' | 'model' | 'artEngineLabel' | 'elapsedMs'> | null {
  const jsonStr = extractJsonObjectString(rawText);
  if (!jsonStr) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || !Array.isArray(parsed['panels']) || parsed['panels'].length < 4) {
    return null;
  }

  const rawPanels = parsed['panels'].slice(0, 4);
  const title = cleanText(parsed['title'], 44) || 'ХРОНИКИ СЕРВЕРА';
  const subtitle = cleanText(parsed['subtitle'], 58) || 'Спецвыпуск Giga Comics Forge';

  const defaultMoods: readonly ComicMoodId[] = ['smug', 'cool', 'shock', 'dead'];
  const normalizedPanels: ComicPanelSpec[] = [];
  const preferredPlates: (ComicScenePlateId | null)[] = [];
  let totalSpeechChars = 0;

  for (let i = 0; i < 4; i++) {
    const rawPanel = rawPanels[i];
    if (!isRecord(rawPanel)) return null;

    const setting = normalizeSetting(rawPanel['setting'], defaultSetting);
    const preferredPlate = normalizeScenePlate(rawPanel['scenePlate']);
    preferredPlates.push(preferredPlate);
    const cameraCrop = normalizeCameraCrop(rawPanel['cameraCrop'], i);
    const caption = cleanText(rawPanel['caption'], 65) || `Кадр ${i + 1}`;
    const rawSfx = cleanText(rawPanel['sfx'], 14).toUpperCase();
    const rawPrompt = typeof rawPanel['imagePrompt'] === 'string' ? cleanText(rawPanel['imagePrompt'], 220) : '';

    const rawChars = Array.isArray(rawPanel['characters']) ? rawPanel['characters'] : [];
    const chars: ComicPanelCharacter[] = [];
    const usedNames = new Set<string>();

    for (let cIdx = 0; cIdx < Math.min(2, rawChars.length); cIdx++) {
      const rawChar = rawChars[cIdx];
      if (!isRecord(rawChar)) continue;
      let name = matchCastName(typeof rawChar['name'] === 'string' ? rawChar['name'] : '', cast, i + cIdx);
      if (usedNames.has(name) && cast.length > 1) {
        const alt = cast.find((m) => !usedNames.has(m.name));
        if (alt) name = alt.name;
      }
      if (usedNames.has(name)) continue;
      usedNames.add(name);

      const mood = normalizeMood(rawChar['mood'], defaultMoods[i] ?? 'smug');
      const speech = cleanText(rawChar['speech'], 75);
      if (speech) totalSpeechChars += speech.length;

      const bubbleType = normalizeBubbleType(rawChar['bubbleType'], mood);
      const rawSlot = rawChar['slot'];
      const slot: 'left' | 'right' | 'center' =
        rawSlot === 'left' || rawSlot === 'right' || rawSlot === 'center' ? rawSlot : 'center';

      const charSpec: ComicPanelCharacter = { name, slot, mood };
      if (speech) {
        charSpec.speech = speech;
        charSpec.bubbleType = bubbleType;
      }
      chars.push(charSpec);
    }

    if (chars.length === 0) {
      const fallbackActor = cast[i % cast.length] ?? BUILTIN_COMIC_CAST[0]!;
      chars.push({
        name: fallbackActor.name,
        slot: i % 2 === 0 ? 'left' : 'right',
        mood: defaultMoods[i] ?? 'smug',
      });
    }

    if (chars.length === 1) {
      const only = chars[0]!;
      only.slot = only.slot === 'left' || only.slot === 'right' ? only.slot : i % 2 === 0 ? 'left' : 'right';
    } else if (chars.length >= 2) {
      chars[0]!.slot = 'left';
      chars[1]!.slot = 'right';
    }

    const provisionalPlate: ComicScenePlateId = preferredPlate ?? (COMIC_SCENE_PLATES[i] ?? 'gaming_room');
    const panelSpec: ComicPanelSpec = {
      index: i,
      setting,
      scenePlate: provisionalPlate,
      artUrl: plateAssetUrl(provisionalPlate),
      artSource: 'manga-plate',
      cameraCrop,
      caption,
      characters: chars,
    };
    if (rawPrompt) {
      panelSpec.imagePrompt = rawPrompt;
    }
    if (rawSfx) {
      panelSpec.sfx = rawSfx;
    }
    normalizedPanels.push(panelSpec);
  }

  if (normalizedPanels.length !== 4 || totalSpeechChars < 12) {
    return null;
  }

  const tuple: [ComicPanelSpec, ComicPanelSpec, ComicPanelSpec, ComicPanelSpec] = [
    normalizedPanels[0]!,
    normalizedPanels[1]!,
    normalizedPanels[2]!,
    normalizedPanels[3]!,
  ];
  assignDistinctScenePlates(tuple, preferredPlates, story, style);

  return {
    title,
    subtitle,
    style,
    tone,
    panels: tuple,
  };
}

function extractGeminiText(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload['candidates']) || payload['candidates'].length === 0) {
    return '';
  }
  const first = payload['candidates'][0];
  if (!isRecord(first) || !isRecord(first['content']) || !Array.isArray(first['content']['parts'])) {
    return '';
  }
  const out: string[] = [];
  for (const part of first['content']['parts']) {
    if (isRecord(part) && typeof part['text'] === 'string' && part['text'].trim()) {
      out.push(part['text']);
    }
  }
  return out.join('\n').trim();
}

function extractOpenAiContent(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload['choices']) || payload['choices'].length === 0) {
    return '';
  }
  const first = payload['choices'][0];
  if (!isRecord(first)) return '';
  const msg = first['message'];
  if (isRecord(msg) && typeof msg['content'] === 'string') return msg['content'].trim();
  if (typeof first['text'] === 'string') return first['text'].trim();
  return '';
}

function isPollinationsError(text: string): boolean {
  return /^(?:error\b|402\b|429\b|important notice\b)|payment required|rate limit exceeded|enter\.pollinations\.ai/i.test(
    text,
  );
}

async function callGeminiScript(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<{ text: string; model: string } | null> {
  const models = getGeminiModelCascade();
  for (const model of models) {
    const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    for (const useJsonMime of [true, false]) {
      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
              generationConfig: {
                temperature: 0.85,
                maxOutputTokens: 1600,
                ...(useJsonMime ? { responseMimeType: 'application/json' } : {}),
              },
            }),
          },
          GEMINI_TIMEOUT_MS,
        );
        if (!res.ok) {
          if (useJsonMime && res.status === 400) continue;
          break;
        }
        const data: unknown = await res.json();
        const text = extractGeminiText(data);
        if (text) return { text, model };
        break;
      } catch {
        break;
      }
    }
  }
  return null;
}

async function callGroqScript(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(
      GROQ_ENDPOINT,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.85,
          max_tokens: 1600,
        }),
      },
      GROQ_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const data: unknown = await res.json();
    return extractOpenAiContent(data) || null;
  } catch {
    return null;
  }
}

async function callPollinationsScript(systemPrompt: string, userPrompt: string): Promise<string | null> {
  const models = ['openai', 'mistral'] as const;
  for (const model of models) {
    try {
      const seed = Math.floor(Math.random() * 1_000_000) + 1;
      const res = await fetchWithTimeout(
        POLLINATIONS_ENDPOINT,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'text/plain, application/json',
          },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            model,
            seed,
          }),
        },
        POLLINATIONS_TIMEOUT_MS,
      );
      if (!res.ok) continue;
      const raw = (await res.text()).trim();
      if (!raw || isPollinationsError(raw)) continue;
      if (raw.startsWith('{') && raw.endsWith('}')) {
        try {
          const parsed: unknown = JSON.parse(raw);
          const wrapped = extractOpenAiContent(parsed);
          if (wrapped && !isPollinationsError(wrapped)) return wrapped;
        } catch {
          // might already be the comic JSON directly
        }
      }
      return raw;
    } catch {
      // try next model
    }
  }
  return null;
}

function inferSettingFromStory(story: string, style: ComicStyleId): ComicSettingId {
  const low = story.toLowerCase();
  if (/караок|микро|войс|звонок|голос|робоголос|дискорд/i.test(low)) return 'voice_call';
  if (/босс|рейд|дракон|пудж|хук|керри|мид|катка|дота|арена/i.test(low)) return 'boss_fight';
  if (/бар|пив|коктейл|туса|клуб/i.test(low)) return 'bar';
  if (/крыш|небо|ночь|луна|город/i.test(low)) return 'rooftop';
  if (/офис|работ|начальник|созвон|дедлайн|админ|сервер|роль/i.test(low)) return 'office';
  if (/данж|подземел|сундук|маг|меч/i.test(low)) return 'dungeon';
  if (/улиц|дожд|фонар|переулок/i.test(low)) return 'street_night';
  if (style === 'noir') return 'street_night';
  if (style === 'cyberpunk') return 'rooftop';
  return 'gaming_room';
}

function splitStoryBeats(story: string): string[] {
  const parts = story
    .split(/(?:[.!?;\n]+|\s+—\s+|\s+-\s+|,\s*(?:и|а|но|потом|вдруг)\s+|\s+(?:и вдруг|но)\s+)/i)
    .map((s) => cleanText(s, 64))
    .filter((s) => s.length >= 4);
  return parts;
}

interface LocalPanelDraft {
  index: number;
  setting: ComicSettingId;
  scenePlate?: ComicScenePlateId;
  cameraCrop?: ComicCameraCrop;
  caption: string;
  sfx?: string;
  characters: ComicPanelCharacter[];
}

function finalizeLocalPanels(
  drafts: [LocalPanelDraft, LocalPanelDraft, LocalPanelDraft, LocalPanelDraft],
  story: string,
  style: ComicStyleId,
): [ComicPanelSpec, ComicPanelSpec, ComicPanelSpec, ComicPanelSpec] {
  const preferred: (ComicScenePlateId | null)[] = drafts.map((d) => d.scenePlate ?? null);
  const built = drafts.map((d, i): ComicPanelSpec => {
    const plate: ComicScenePlateId = d.scenePlate ?? (COMIC_SCENE_PLATES[i] ?? 'gaming_room');
    const spec: ComicPanelSpec = {
      index: d.index,
      setting: d.setting,
      scenePlate: plate,
      artUrl: plateAssetUrl(plate),
      artSource: 'manga-plate',
      cameraCrop: d.cameraCrop ?? DEFAULT_PANEL_CROPS[i % 4] ?? 'full',
      imagePrompt: PLATE_DEFAULT_PROMPTS[plate],
      caption: d.caption,
      characters: d.characters,
    };
    if (d.sfx) spec.sfx = d.sfx;
    return spec;
  });
  const tuple: [ComicPanelSpec, ComicPanelSpec, ComicPanelSpec, ComicPanelSpec] = [
    built[0]!,
    built[1]!,
    built[2]!,
    built[3]!,
  ];
  assignDistinctScenePlates(tuple, preferred, story, style);
  return tuple;
}

function buildLocalFallbackScript(
  story: string,
  style: ComicStyleId,
  tone: ComicToneId,
  cast: readonly ComicCastMember[],
): Omit<ComicScriptResult, 'provider' | 'model' | 'artEngineLabel' | 'elapsedMs'> {
  const a1 = cast[0]?.name ?? 'Капитан';
  const a2 = cast[1]?.name ?? a1;
  const a3 = cast[2]?.name ?? a1;
  const hasTwo = cast.length >= 2;
  const low = story.toLowerCase();
  const baseSetting = inferSettingFromStory(story, style);

  if (/спать|00:00|последнюю/i.test(low)) {
    return {
      title: 'ПОСЛЕДНЯЯ ДО ПОБЕДЫ',
      subtitle: 'Хроника одного ночного обещания',
      style,
      tone,
      panels: finalizeLocalPanels(
        [
          {
            index: 0,
            setting: 'gaming_room',
            scenePlate: 'gaming_room',
            cameraCrop: 'full',
            caption: '23:55 · Клятва на всю комнату',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'smug', speech: 'Ровно в 00:00 спать. Одна быстрая и всё!', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'cool', speech: 'База. Быстро закроем за 20 минут.', bubbleType: 'speech' },
                ]
              : [{ name: a1, slot: 'left', mood: 'smug', speech: 'Ровно в 00:00 спать. Одна быстрая катка!', bubbleType: 'speech' }],
          },
          {
            index: 1,
            setting: 'boss_fight',
            scenePlate: 'lan_chaos',
            cameraCrop: 'closeup',
            caption: '01:40 · Лузстрик в самом разгаре',
            sfx: 'ТИЛЬТ!',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'rage', speech: 'Нельзя ложиться на лузе! Регаем ещё!', bubbleType: 'shout' },
                  { name: a2, slot: 'right', mood: 'shock', speech: 'Это уже четвёртая «последняя» подряд!', bubbleType: 'speech' },
                ]
              : [{ name: a1, slot: 'right', mood: 'rage', speech: 'Нельзя спать после луза! Регаем ещё!', bubbleType: 'shout' }],
          },
          {
            index: 2,
            setting: 'voice_call',
            scenePlate: 'gamer_shock',
            cameraCrop: 'tilt',
            caption: '04:12 · На горизонте мигает рассвет',
            sfx: 'КРАШ!',
            characters: hasTwo
              ? [
                  { name: a2, slot: 'left', mood: 'dead', speech: 'Птицы поют... а у нас опять мегакрипы.', bubbleType: 'thought' },
                  { name: a3, slot: 'right', mood: 'rage', speech: 'Да я почти затащил! Не сдаёмся!', bubbleType: 'shout' },
                ]
              : [{ name: a1, slot: 'right', mood: 'shock', speech: 'Почему за окном уже светло?!', bubbleType: 'shout' }],
          },
          {
            index: 3,
            setting: 'rooftop',
            scenePlate: 'rooftop',
            cameraCrop: 'zoom_right',
            caption: '05:30 · Долгожданная победа',
            sfx: 'ГГ ВП!',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'laugh', speech: 'Мы победили! На кураже ещё одну?', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'dead', speech: 'Мой будильник звонит через 20 минут...', bubbleType: 'thought' },
                ]
              : [{ name: a1, slot: 'left', mood: 'dead', speech: 'Победа... а на работу через полчаса.', bubbleType: 'thought' }],
          },
        ],
        story,
        style,
      ),
    };
  }

  if (/пудж|хук|керри/i.test(low)) {
    return {
      title: 'ХУК НА ТЫСЯЧУ ОЧКОВ',
      subtitle: 'Мастер-класс по доставке проблем в команду',
      style,
      tone,
      panels: finalizeLocalPanels(
        [
          {
            index: 0,
            setting: 'gaming_room',
            scenePlate: 'gaming_room',
            cameraCrop: 'full',
            caption: '42-я минута · Решающий файт у базы',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'smug', speech: 'Смотри и учись, сейчас выбью мидера!', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'cool', speech: 'Главное не тащи вражеского керри к нам.', bubbleType: 'speech' },
                ]
              : [{ name: a1, slot: 'left', mood: 'smug', speech: 'Смотри и учись, сейчас выбью мидера!', bubbleType: 'speech' }],
          },
          {
            index: 1,
            setting: 'boss_fight',
            scenePlate: 'boss_fight',
            cameraCrop: 'closeup',
            caption: 'Идеальный прицел сквозь туман войны',
            sfx: 'ХУК!',
            characters: [{ name: a1, slot: 'left', mood: 'cool', speech: 'Полетел ровно в точку!', bubbleType: 'shout' }],
          },
          {
            index: 2,
            setting: 'gaming_room',
            scenePlate: 'gamer_shock',
            cameraCrop: 'tilt',
            caption: 'В центр команды прилетает перефармленный босс',
            sfx: 'ТИЛЬТ!',
            characters: hasTwo
              ? [
                  { name: a2, slot: 'left', mood: 'shock', speech: 'Ты зачем вражеского керри прямо в нас притянул?!', bubbleType: 'shout' },
                  { name: a1, slot: 'right', mood: 'sad', speech: 'В темноте он казался саппортом...', bubbleType: 'speech' },
                ]
              : [{ name: a1, slot: 'right', mood: 'shock', speech: 'Ты зачем вражеского керри прямо в нас притянул?!', bubbleType: 'shout' }],
          },
          {
            index: 3,
            setting: 'gaming_room',
            scenePlate: 'mastermind',
            cameraCrop: 'zoom_right',
            caption: 'Таверна · 90 секунд абсолютной тишины',
            sfx: 'ГГ!',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'smug', speech: 'Всё по плану. Тактическая инициация.', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'dead', speech: 'Заберите у него кнопку хука навсегда...', bubbleType: 'thought' },
                ]
              : [{ name: a1, slot: 'left', mood: 'smug', speech: 'Всё по плану. Тактическая инициация.', bubbleType: 'speech' }],
          },
        ],
        story,
        style,
      ),
    };
  }

  if (/админ|роль|сервер/i.test(low)) {
    return {
      title: 'ДЕНЬ БОЛЬШОЙ КНОПКИ',
      subtitle: 'Админ просто хотел навести порядок',
      style,
      tone,
      panels: finalizeLocalPanels(
        [
          {
            index: 0,
            setting: 'office',
            scenePlate: 'office',
            cameraCrop: 'full',
            caption: 'Обычный вечер в настройках сервера',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'cool', speech: 'Сейчас аккуратно почищу старые роли.', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'smug', speech: 'Только не жми «Удалить всем», ладно?', bubbleType: 'speech' },
                ]
              : [{ name: a1, slot: 'left', mood: 'cool', speech: 'Наведу идеальный порядок в ролях за секунду.', bubbleType: 'speech' }],
          },
          {
            index: 1,
            setting: 'office',
            scenePlate: 'gamer_shock',
            cameraCrop: 'closeup',
            caption: 'Одно неловкое движение мышкой',
            sfx: 'КЛИК!',
            characters: [{ name: a1, slot: 'right', mood: 'shock', speech: 'Погодите... а где все 47 ролей сервера?!', bubbleType: 'shout' }],
          },
          {
            index: 2,
            setting: 'voice_call',
            scenePlate: 'lan_chaos',
            cameraCrop: 'tilt',
            caption: 'Общий чат взрывается через 3 секунды',
            sfx: 'ХАОС!',
            characters: hasTwo
              ? [
                  { name: a2, slot: 'left', mood: 'rage', speech: 'ПОЧЕМУ МЫ ВСЕ ТЕПЕРЬ «ГОСТИ БЕЗ ПРАВ»?!', bubbleType: 'shout' },
                  { name: a1, slot: 'right', mood: 'sad', speech: 'Спокойно, главное не подавать виду...', bubbleType: 'thought' },
                ]
              : [{ name: a1, slot: 'left', mood: 'sad', speech: 'Импровизируем. Назовём это реформой.', bubbleType: 'thought' }],
          },
          {
            index: 3,
            setting: 'office',
            scenePlate: 'mastermind',
            cameraCrop: 'zoom_left',
            caption: 'Официальное объявление от администрации',
            sfx: 'ФИЧА!',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'smug', speech: 'Поздравляю! Стартовал сезонный вайп ролей!', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'dead', speech: 'Он реально продал мисклик как ивент...', bubbleType: 'thought' },
                ]
              : [{ name: a1, slot: 'left', mood: 'smug', speech: 'Это не баг — это новый сезон с нуля!', bubbleType: 'speech' }],
          },
        ],
        story,
        style,
      ),
    };
  }

  if (/караоке|робоголос|песн|микро/i.test(low)) {
    return {
      title: 'РОБО-КОНЦЕРТ ГОДА',
      subtitle: 'Вокал на частоте 9000 Гц',
      style,
      tone,
      panels: finalizeLocalPanels(
        [
          {
            index: 0,
            setting: 'gaming_room',
            scenePlate: 'gaming_room',
            cameraCrop: 'full',
            caption: 'Уютный вечер в караоке-комнате',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'smug', speech: 'Ща спою так, что мурашки пойдут!', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'cool', speech: 'Только не трогай крутилку эффектов...', bubbleType: 'speech' },
                ]
              : [{ name: a1, slot: 'left', mood: 'smug', speech: 'Включаю студийный режим на максимум!', bubbleType: 'speech' }],
          },
          {
            index: 1,
            setting: 'voice_call',
            scenePlate: 'voice_call',
            cameraCrop: 'closeup',
            caption: 'Режим «Робоголос» выкручен на 100%',
            sfx: 'БЗЗЗТ!',
            characters: [{ name: a1, slot: 'left', mood: 'laugh', speech: 'БИП-БУП! Я — ВОКАЛЬНЫЙ ТЕРМИНАТОР!', bubbleType: 'shout' }],
          },
          {
            index: 2,
            setting: 'bar',
            scenePlate: 'gamer_shock',
            cameraCrop: 'tilt',
            caption: 'Наушники всей комнаты выходят из строя',
            sfx: 'АААА!',
            characters: hasTwo
              ? [
                  { name: a2, slot: 'left', mood: 'shock', speech: 'У МЕНЯ СТЕКЛА ДРОЖАТ! СБАВЬ БАС!', bubbleType: 'shout' },
                  { name: a3, slot: 'right', mood: 'dead', speech: 'Даже бот попросился в мут...', bubbleType: 'thought' },
                ]
              : [{ name: a1, slot: 'right', mood: 'shock', speech: 'Почему все одновременно нажали выход?!', bubbleType: 'shout' }],
          },
          {
            index: 3,
            setting: 'bar',
            scenePlate: 'bar',
            cameraCrop: 'zoom_right',
            caption: 'Сольный аншлаг для одного слушателя',
            sfx: 'БИС!',
            characters: hasTwo
              ? [
                  { name: a1, slot: 'left', mood: 'cool', speech: 'О, заценили! Запускаю второй куплет!', bubbleType: 'speech' },
                  { name: a2, slot: 'right', mood: 'sad', speech: 'Я забыл, где кнопка отключения звука...', bubbleType: 'thought' },
                ]
              : [{ name: a1, slot: 'left', mood: 'cool', speech: 'Чистый хит! Ставлю на повтор!', bubbleType: 'speech' }],
          },
        ],
        story,
        style,
      ),
    };
  }

  const beats = splitStoryBeats(story);
  const beat0 = cleanText(beats[0] ?? story, 58) || 'Всё начиналось максимально спокойно';
  const beat1 = cleanText(beats[1] ?? 'План выходит из-под контроля', 58);
  const titleWords = cleanText(beat0.split(/\s+/).slice(0, 4).join(' '), 36).toUpperCase() || 'ИСТОРИЯ СЕРВЕРА';

  const toneSubtitle: Record<ComicToneId, string> = {
    meme: 'Реальная хроника из голосового канала',
    epic: 'Легенда, которую передают шёпотом',
    noir_drama: 'Дело закрыто, но осадок остался',
    absurd: 'Логика покинула этот сервер',
  };

  const panel2Setting: ComicSettingId = baseSetting === 'gaming_room' ? 'boss_fight' : baseSetting;

  return {
    title: titleWords.length > 36 ? `${titleWords.slice(0, 33).trimEnd()}...` : titleWords,
    subtitle: toneSubtitle[tone],
    style,
    tone,
    panels: finalizeLocalPanels(
      [
        {
          index: 0,
          setting: baseSetting,
          cameraCrop: 'full',
          caption: cleanText(`Начало · ${beat0}`, 65),
          characters: hasTwo
            ? [
                { name: a1, slot: 'left', mood: 'smug', speech: cleanText(`Слушай план: ${beat0}`, 74), bubbleType: 'speech' },
                { name: a2, slot: 'right', mood: 'cool', speech: 'Звучит идеально. Что может пойти не так?', bubbleType: 'speech' },
              ]
            : [{ name: a1, slot: 'left', mood: 'smug', speech: cleanText(`Идеальный план: ${beat0}`, 74), bubbleType: 'speech' }],
        },
        {
          index: 1,
          setting: panel2Setting,
          cameraCrop: 'closeup',
          caption: 'Пять минут спустя · Ставки растут',
          sfx: 'ВОУ!',
          characters: hasTwo
            ? [
                { name: a1, slot: 'left', mood: 'cool', speech: 'Всё под контролем, смотри как красиво!', bubbleType: 'speech' },
                { name: a2, slot: 'right', mood: 'shock', speech: cleanText(`Постой... ${beat1}?`, 74), bubbleType: 'shout' },
              ]
            : [{ name: a1, slot: 'right', mood: 'cool', speech: 'Всё идёт ровно по графику... вроде бы.', bubbleType: 'speech' }],
        },
        {
          index: 2,
          setting: panel2Setting,
          cameraCrop: 'tilt',
          caption: 'Критический поворот сюжета',
          sfx: 'КРАШ!',
          characters: hasTwo
            ? [
                { name: a2, slot: 'left', mood: 'rage', speech: 'ТЫ ЖЕ КЛЯЛСЯ, ЧТО ЭТО СРАБОТАЕТ!', bubbleType: 'shout' },
                { name: a3, slot: 'right', mood: 'shock', speech: 'Я снимаю это на клип для всего сервера!', bubbleType: 'speech' },
              ]
            : [{ name: a1, slot: 'right', mood: 'rage', speech: 'ЭТО НЕ ТО, НА ЧТО Я ПОДПИСЫВАЛСЯ!', bubbleType: 'shout' }],
        },
        {
          index: 3,
          setting: baseSetting,
          cameraCrop: 'zoom_right',
          caption: 'Финал · Тишина в голосовом канале',
          sfx: 'ГГ!',
          characters: hasTwo
            ? [
                { name: a1, slot: 'left', mood: 'smug', speech: 'Зато контент получился на 10 из 10.', bubbleType: 'speech' },
                { name: a2, slot: 'right', mood: 'dead', speech: 'Никому не говорите, что я был с ним...', bubbleType: 'thought' },
              ]
            : [{ name: a1, slot: 'left', mood: 'dead', speech: 'Делаем вид, что так и было задумано.', bubbleType: 'thought' }],
        },
      ],
      story,
      style,
    ),
  };
}

/* ── Tier-1 Live AI Raster Art Cascade (Nano Banana -> HF FLUX -> Pollinations -> Manga Plates HD) ── */

type RasterFetchResult =
  | { ok: true; buffer: Buffer; contentType: string }
  | { ok: false; status: number; shouldCooldown: boolean };

function buildRasterPanelPrompt(panel: ComicPanelSpec, style: ComicStyleId): string {
  const base = (panel.imagePrompt ?? '').trim() || PLATE_DEFAULT_PROMPTS[panel.scenePlate];
  return `${base}. ${RASTER_STYLE_DIRECTIVES[style]}. NO text, NO speech bubbles, NO letters, NO borders, NO captions, NO watermark.`;
}

function extractGeminiInlineImage(payload: unknown): { buffer: Buffer; contentType: string } | null {
  if (!isRecord(payload) || !Array.isArray(payload['candidates'])) return null;
  for (const cand of payload['candidates']) {
    if (!isRecord(cand) || !isRecord(cand['content']) || !Array.isArray(cand['content']['parts'])) continue;
    for (const part of cand['content']['parts']) {
      if (!isRecord(part)) continue;
      const inline = isRecord(part['inlineData'])
        ? part['inlineData']
        : isRecord(part['inline_data'])
          ? part['inline_data']
          : null;
      if (!inline) continue;
      const dataStr = typeof inline['data'] === 'string' ? inline['data'].trim() : '';
      const rawMime =
        typeof inline['mimeType'] === 'string'
          ? inline['mimeType']
          : typeof inline['mime_type'] === 'string'
            ? inline['mime_type']
            : 'image/png';
      const mime = rawMime.split(';')[0]?.trim().toLowerCase() ?? 'image/png';
      if (!dataStr || !mime.startsWith('image/')) continue;
      const buf = Buffer.from(dataStr, 'base64');
      if (buf.byteLength >= 1024 && buf.byteLength <= MAX_COMIC_ART_BYTES) {
        return { buffer: buf, contentType: mime };
      }
    }
  }
  return null;
}

async function fetchNanoBananaImage(
  apiKey: string,
  model: string,
  prompt: string,
): Promise<RasterFetchResult> {
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['IMAGE'],
          },
        }),
      },
      NANO_BANANA_TIMEOUT_MS,
    );

    if (!res.ok) {
      const errSnippet = (await res.text().catch(() => '')).slice(0, 500);
      const isQuotaOrRegion =
        res.status === 429 ||
        ((res.status === 400 || res.status === 403) &&
          /country|region|location|billing|free\s*tier|quota|payment|not\s+available|permission|not\s+supported|modality/i.test(
            errSnippet,
          ));
      return { ok: false, status: res.status, shouldCooldown: isQuotaOrRegion };
    }

    const payload: unknown = await res.json();
    const extracted = extractGeminiInlineImage(payload);
    if (!extracted) {
      return { ok: false, status: 502, shouldCooldown: false };
    }
    return { ok: true, buffer: extracted.buffer, contentType: extracted.contentType };
  } catch {
    return { ok: false, status: 0, shouldCooldown: false };
  }
}

async function fetchHfFluxImage(hfToken: string, prompt: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  try {
    const res = await fetchWithTimeout(
      HF_FLUX_ENDPOINT,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${hfToken}`,
          'content-type': 'application/json',
          accept: 'image/jpeg, image/png, image/webp',
        },
        body: JSON.stringify({ inputs: prompt }),
      },
      HF_FLUX_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const rawCt = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!rawCt.startsWith('image/')) return null;
    const buf = await readLimitedResponseBuffer(res, MAX_COMIC_ART_BYTES);
    if (!buf || buf.byteLength < 1024) return null;
    return { buffer: buf, contentType: rawCt };
  } catch {
    return null;
  }
}

async function fetchPollinationsRasterImage(
  polliKey: string,
  prompt: string,
  seed: number,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const url = `${POLLINATIONS_IMAGE_BASE}/${encodeURIComponent(prompt)}?width=768&height=576&nologo=true&seed=${seed}`;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          authorization: `Bearer ${polliKey}`,
          accept: 'image/jpeg, image/png, image/webp',
        },
      },
      POLLINATIONS_IMAGE_TIMEOUT_MS,
    );
    if (!res.ok) return null;
    const rawCt = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!rawCt.startsWith('image/')) return null;
    const buf = await readLimitedResponseBuffer(res, MAX_COMIC_ART_BYTES);
    if (!buf || buf.byteLength < 1024) return null;
    return { buffer: buf, contentType: rawCt };
  } catch {
    return null;
  }
}

function attachLiveArt(
  panel: ComicPanelSpec,
  img: { buffer: Buffer; contentType: string },
  source: Exclude<ComicArtSource, 'manga-plate'>,
): boolean {
  const token = comicArtCache.put(img.buffer, img.contentType);
  if (!token) return false;
  panel.artUrl = `/api/comics/art/${token}`;
  panel.artSource = source;
  return true;
}

async function hydratePanelsWithLiveArt(
  panels: [ComicPanelSpec, ComicPanelSpec, ComicPanelSpec, ComicPanelSpec],
  style: ComicStyleId,
  logger?: Logger,
): Promise<string> {
  const prompts = panels.map((p) => buildRasterPanelPrompt(p, style));

  // 1) Tier-1A: Gemini Nano Banana (probe panel 0 first, 10-min cooldown on 429 / 400 region-billing)
  const geminiKey = getGeminiApiKey();
  if (geminiKey && Date.now() >= nanoBananaCooldownUntilMs) {
    let winningModel: string | null = null;
    let firstImage: { buffer: Buffer; contentType: string } | null = null;
    let sawHardFailure = false;

    for (const model of NANO_BANANA_MODELS) {
      const probe = await fetchNanoBananaImage(geminiKey, model, prompts[0]!);
      if (probe.ok) {
        winningModel = model;
        firstImage = { buffer: probe.buffer, contentType: probe.contentType };
        break;
      }
      if (probe.shouldCooldown) {
        nanoBananaCooldownUntilMs = Date.now() + NANO_BANANA_COOLDOWN_MS;
        logger?.info({ model, status: probe.status }, 'Nano Banana unavailable (quota/region), cooling down for 10m');
        sawHardFailure = true;
        break;
      }
      if (probe.status === 400 || probe.status === 403 || probe.status === 404) {
        sawHardFailure = true;
      }
    }

    if (winningModel && firstImage) {
      attachLiveArt(panels[0], firstImage, 'nano-banana');
      const restResults = await Promise.all(
        [1, 2, 3].map((idx) => fetchNanoBananaImage(geminiKey, winningModel, prompts[idx]!)),
      );
      for (let r = 0; r < restResults.length; r++) {
        const res = restResults[r];
        const target = panels[r + 1];
        if (res && res.ok && target) {
          attachLiveArt(target, { buffer: res.buffer, contentType: res.contentType }, 'nano-banana');
        }
      }
      return 'Nano Banana Live';
    }

    if (sawHardFailure && Date.now() >= nanoBananaCooldownUntilMs) {
      nanoBananaCooldownUntilMs = Date.now() + NANO_BANANA_COOLDOWN_MS;
    }
  }

  // 2) Tier-1B: HuggingFace FLUX.1-schnell
  const hfToken = (process.env['HF_TOKEN'] ?? '').trim();
  if (hfToken) {
    const hfResults = await Promise.all(prompts.map((pr) => fetchHfFluxImage(hfToken, pr)));
    let hfAttached = 0;
    for (let i = 0; i < 4; i++) {
      const img = hfResults[i];
      const target = panels[i];
      if (img && target && attachLiveArt(target, img, 'hf-flux')) {
        hfAttached += 1;
      }
    }
    if (hfAttached > 0) {
      return 'FLUX Live';
    }
  }

  // 3) Tier-1C: Pollinations authenticated image endpoint
  const polliKey = (process.env['POLLINATIONS_API_KEY'] ?? '').trim();
  if (polliKey) {
    const baseSeed = Math.floor(Math.random() * 900_000) + 1;
    const polliResults = await Promise.all(
      prompts.map((pr, idx) => fetchPollinationsRasterImage(polliKey, pr, baseSeed + idx)),
    );
    let polliAttached = 0;
    for (let i = 0; i < 4; i++) {
      const img = polliResults[i];
      const target = panels[i];
      if (img && target && attachLiveArt(target, img, 'pollinations')) {
        polliAttached += 1;
      }
    }
    if (polliAttached > 0) {
      return 'Pollinations Live';
    }
  }

  // 4) Instant 0ms default: studio-grade Nano Banana Japanese Manga scene plates
  return 'Manga Plates HD';
}

export async function generateComicScript(input: GenerateComicScriptInput): Promise<ComicScriptResult> {
  const startedAt = Date.now();
  const cleanStory = cleanText(input.story, 600) || 'Друзья зашли в дискорд на одну катку и пропали до утра';
  const normalizedCast: ComicCastMember[] =
    input.cast.length > 0
      ? input.cast.slice(0, 4).map((m, i) => {
          const name = cleanText(m.name, 22) || BUILTIN_COMIC_CAST[i % BUILTIN_COMIC_CAST.length]!.name;
          const member: ComicCastMember = {
            id: m.id || `cast-${i}`,
            name,
            accentColor: sanitizeAccentColor(m.accentColor, name),
          };
          if (m.avatarUrl) member.avatarUrl = m.avatarUrl;
          return member;
        })
      : BUILTIN_COMIC_CAST.slice(0, 2).map((m) => ({ ...m }));

  const defaultSetting = inferSettingFromStory(cleanStory, input.style);
  const systemPrompt = buildScriptSystemPrompt(input.style, input.tone);
  const userPrompt = buildScriptUserPrompt(cleanStory, normalizedCast);

  let scriptBody: Omit<ComicScriptResult, 'provider' | 'model' | 'artEngineLabel' | 'elapsedMs'> | null = null;
  let provider = 'local';
  let model = 'giga-director-v1';

  const geminiKey = getGeminiApiKey();
  if (geminiKey) {
    const geminiRes = await callGeminiScript(geminiKey, systemPrompt, userPrompt);
    if (geminiRes) {
      const parsed = parseAndNormalizeComicScript(
        geminiRes.text,
        cleanStory,
        input.style,
        input.tone,
        normalizedCast,
        defaultSetting,
      );
      if (parsed) {
        scriptBody = parsed;
        provider = 'gemini';
        model = geminiRes.model;
      } else {
        input.logger?.warn({ model: geminiRes.model }, 'Comics Gemini JSON validation failed, trying next provider');
      }
    }
  }

  if (!scriptBody) {
    const groqKey = getGroqApiKey();
    if (groqKey) {
      const groqText = await callGroqScript(groqKey, systemPrompt, userPrompt);
      if (groqText) {
        const parsed = parseAndNormalizeComicScript(
          groqText,
          cleanStory,
          input.style,
          input.tone,
          normalizedCast,
          defaultSetting,
        );
        if (parsed) {
          scriptBody = parsed;
          provider = 'groq';
          model = GROQ_MODEL;
        } else {
          input.logger?.warn('Comics Groq JSON validation failed, trying next provider');
        }
      }
    }
  }

  if (!scriptBody) {
    const polliText = await callPollinationsScript(systemPrompt, userPrompt);
    if (polliText) {
      const parsed = parseAndNormalizeComicScript(
        polliText,
        cleanStory,
        input.style,
        input.tone,
        normalizedCast,
        defaultSetting,
      );
      if (parsed) {
        scriptBody = parsed;
        provider = 'pollinations';
        model = 'free-llm';
      }
    }
  }

  if (!scriptBody) {
    scriptBody = buildLocalFallbackScript(cleanStory, input.style, input.tone, normalizedCast);
    provider = 'local';
    model = 'giga-director-v1';
  }

  const artEngineLabel = await hydratePanelsWithLiveArt(scriptBody.panels, input.style, input.logger);

  return {
    ...scriptBody,
    provider,
    model,
    artEngineLabel,
    elapsedMs: Date.now() - startedAt,
  };
}

function sanitizeDiscordText(raw: string, maxLen: number): string {
  return cleanText(
    raw
      .replace(/@everyone/gi, 'everyone')
      .replace(/@here/gi, 'here')
      .replace(/<@!?\d+>/g, '')
      .replace(/<@&\d+>/g, ''),
    maxLen,
  );
}

function isSafeHttpUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function decodeValidatedPng(rawBase64: string): Buffer | null {
  const trimmed = rawBase64.trim();
  const cleanB64 = trimmed.replace(/^data:image\/png;base64,/i, '');
  if (!cleanB64 || cleanB64.length > MAX_DISCORD_PNG_BASE64_CHARS) return null;
  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanB64)) return null;

  const buf = Buffer.from(cleanB64, 'base64');
  if (buf.byteLength < 64 || buf.byteLength > MAX_DISCORD_PNG_BYTES) return null;

  // Verify PNG magic signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47 ||
    buf[4] !== 0x0d ||
    buf[5] !== 0x0a ||
    buf[6] !== 0x1a ||
    buf[7] !== 0x0a
  ) {
    return null;
  }

  return buf;
}

export async function shareComicToDiscord(
  input: ShareComicToDiscordInput,
): Promise<ShareComicToDiscordResult> {
  const pngBuffer = decodeValidatedPng(input.pngBase64);
  if (!pngBuffer) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Некорректный PNG-файл комикса или превышен лимит 6 МБ.',
    };
  }

  const client = input.discordClient;
  if (!client || !client.isReady()) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Discord-бот сейчас не подключён к серверу.',
    };
  }

  const guild =
    client.guilds.cache.get(input.guildId) ??
    (await client.guilds.fetch(input.guildId).catch(() => null));
  if (!guild) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Бот не нашёл целевой Discord-сервер.',
    };
  }

  const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));
  if (!me) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Не удалось проверить права бота на сервере.',
    };
  }

  const sendableList = await listSendableDiscordChannels(client, input.guildId);
  const requestedId = input.channelId?.trim() ?? '';
  const envDefaultId = getDefaultDiscordChannelId() ?? '';

  let chosenInfo: DiscordChannelInfo | undefined;
  if (requestedId) {
    if (SNOWFLAKE_RE.test(requestedId)) {
      chosenInfo = sendableList.find((c) => c.id === requestedId);
    } else {
      const cleanName = requestedId.replace(/^#/, '').toLowerCase();
      chosenInfo = sendableList.find((c) => c.name.toLowerCase() === cleanName);
    }
    if (!chosenInfo) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Выбранный канал недоступен или не относится к этому Discord-серверу.',
      };
    }
  } else {
    if (envDefaultId) {
      chosenInfo = sendableList.find((c) => c.id === envDefaultId);
    }
    if (!chosenInfo) {
      chosenInfo = sendableList.find((c) => GENERAL_CHANNEL_RE.test(c.name));
    }
    if (!chosenInfo) {
      chosenInfo = sendableList[0];
    }
    if (!chosenInfo) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Нет доступных текстовых каналов, куда бот может отправить комикс.',
      };
    }
  }

  const channel =
    guild.channels.cache.get(chosenInfo.id) ??
    (await guild.channels.fetch(chosenInfo.id).catch(() => null));
  if (
    !channel ||
    channel.guildId !== guild.id ||
    (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) ||
    !channel.isSendable()
  ) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Выбранный канал недоступен для отправки.',
    };
  }

  const perms = channel.permissionsFor(me);
  if (
    !perms?.has(PermissionFlagsBits.ViewChannel) ||
    !perms.has(PermissionFlagsBits.SendMessages) ||
    !perms.has(PermissionFlagsBits.EmbedLinks) ||
    !perms.has(PermissionFlagsBits.AttachFiles)
  ) {
    return {
      ok: false,
      statusCode: 400,
      error: `У бота нет прав SendMessages/EmbedLinks/AttachFiles в #${channel.name}.`,
    };
  }

  const style: ComicStyleId = input.style ?? 'manga';
  const cleanTitle = sanitizeDiscordText(input.title, 100) || 'Новый выпуск Giga Comics';
  const cleanSubtitle = sanitizeDiscordText(input.subtitle ?? '', 140);
  const styleLabel = STYLE_LABELS_RU[style];
  const description = cleanSubtitle
    ? `${cleanSubtitle}\nСтиль: ${styleLabel}`
    : `Свежий 4-кадровый выпуск из студии · Стиль: ${styleLabel}`;

  const attachment = new AttachmentBuilder(pngBuffer, { name: 'giga-comic.png' });
  const embed = new EmbedBuilder()
    .setColor(STYLE_EMBED_COLORS[style])
    .setTitle(cleanTitle)
    .setDescription(description)
    .setImage('attachment://giga-comic.png')
    .setFooter({ text: 'Giga Comics Forge' })
    .setTimestamp();

  if (isSafeHttpUrl(input.publicUrl)) {
    embed.setURL(input.publicUrl);
  }

  try {
    await channel.send({
      embeds: [embed],
      files: [attachment],
      allowedMentions: { parse: [] },
    });
    return {
      ok: true,
      channelId: channel.id,
      channelName: channel.name,
    };
  } catch (err) {
    input.logger?.warn({ err, channelId: channel.id }, 'Giga Comics Discord upload failed');
    return {
      ok: false,
      statusCode: 400,
      error: 'Discord отклонил публикацию комикса в выбранный канал.',
    };
  }
}
