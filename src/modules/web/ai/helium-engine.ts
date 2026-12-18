import { randomBytes } from 'node:crypto';
import { ChannelType, EmbedBuilder, PermissionFlagsBits, type Client } from 'discord.js';
import type { Logger } from '../../../core/logger.js';
import {
  PARTY_GAME_CATALOG,
  PARTY_GAMES_BY_ID,
  type PartyGameCatalogMeta,
  type PartyGameId,
  type PartyHubManager,
} from '../games/hub-core.js';
import { fetchKaraokeDiscoverPage } from '../games/karaoke-discover.js';
import { searchKaraokeTracks } from '../games/karaoke-media.js';

export type AiPersonaMode = 'assistant' | 'party' | 'coder' | 'editor';
export type StudioToolId = 'photo' | 'docs' | 'thumb' | 'video' | 'audio';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiPageContext {
  currentPath?: string | undefined;
  pageTitle?: string | undefined;
}

export interface DiscordChannelInfo {
  id: string;
  name: string;
  category: string | null;
}

export type AiActionCard =
  | {
      kind: 'room_created';
      gameId: PartyGameId | 'krillion' | 'craft';
      title: string;
      roomId: string;
      url: string;
      relativeUrl: string;
      discordSent?: boolean;
      discordChannelId?: string;
      discordChannelName?: string;
      discordError?: string;
    }
  | {
      kind: 'discord_sent';
      channelId: string;
      channelName: string;
      ok: boolean;
      error?: string;
    }
  | {
      kind: 'active_rooms';
      totalRooms: number;
      totalPlayers: number;
      rooms: {
        gameId: PartyGameId;
        title: string;
        rooms: number;
        players: number;
        href: string;
      }[];
    }
  | {
      kind: 'karaoke_tracks';
      query: string;
      tracks: {
        title: string;
        artist: string;
        artworkUrl: string;
        durationSec: number;
        href: string;
      }[];
    }
  | {
      kind: 'nav_link';
      label: string;
      url: string;
      desc: string;
    }
  | {
      kind: 'game_picks';
      reason?: string;
      games: {
        gameId: PartyGameId | 'krillion' | 'craft';
        title: string;
        players: string;
        desc: string;
        href: string;
      }[];
    }
  | {
      kind: 'studio_command';
      tool: StudioToolId;
      url: string;
      label: string;
      summary: string;
      command: Record<string, unknown>;
    };

export interface AiEngineStatus {
  hasGeminiKey: boolean;
  geminiModel: string;
  hasGroqKey: boolean;
  activeEngine: 'gemini' | 'groq' | 'pollinations';
  activeModelLabel: string;
  discordConnected: boolean;
  defaultChannelId: string | null;
}

export interface HeliumChatResult {
  reply: string;
  actions: AiActionCard[];
  provider: string;
  model: string;
}

export interface HeliumRateLimitResult {
  ok: true;
}

export interface HeliumRateLimitBlocked {
  ok: false;
  retryAfterSec: number;
}

export interface HeliumChatDeps {
  hub: PartyHubManager;
  guildId: string;
  discordClient?: Client;
  publicBaseUrl?: string;
  requestOrigin?: string;
  logger?: Logger;
  selectedChannelId?: string | null;
  checkDiscordRateLimit?: () => HeliumRateLimitResult | HeliumRateLimitBlocked;
}

export interface SendDiscordInviteInput {
  discordClient?: Client;
  guildId: string;
  channelId?: string | null;
  title?: string;
  message: string;
  url?: string;
  gameTitle?: string;
  roomId?: string;
  checkDiscordRateLimit?: () => HeliumRateLimitResult | HeliumRateLimitBlocked;
  logger?: Logger;
}

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const POLLINATIONS_ENDPOINT = 'https://text.pollinations.ai/';
const GEMINI_TIMEOUT_MS = 18_000;
const GROQ_TIMEOUT_MS = 14_000;
const POLLINATIONS_TIMEOUT_MS = 12_000;
const KARAOKE_SEARCH_TIMEOUT_MS = 8_000;
const MAX_TOOL_ITERATIONS = 3;
const MAX_DISCORD_MESSAGE_CHARS = 400;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SNOWFLAKE_RE = /^\d{15,22}$/;

const GENERAL_CHANNEL_RE = /^(?:general|основн|чат|chat|игр|games?|бот|bot|пати|party|флуд|flood|лобби|lobby)/i;

interface SiteSectionSpec {
  readonly id: string;
  readonly label: string;
  readonly url: string;
  readonly desc: string;
  readonly keywords: readonly string[];
}

const SITE_SECTIONS: readonly SiteSectionSpec[] = [
  {
    id: 'karaoke',
    label: 'Giga Music · Караоке-Клуб',
    url: '/games/karaoke',
    desc: 'Миллионы треков, синхронные тексты, режим минусовки и живой голос в комнате.',
    keywords: ['karaoke', 'караоке', 'giga music', 'гига мьюзик', 'гига музыка', 'ktv', 'попеть', 'музыкальн'],
  },
  {
    id: 'studio-photo',
    label: 'GigaStudio · Фоторедактор',
    url: '/studio/photo',
    desc: 'Слои, фильтры, ретушь, цветокоррекция и быстрый экспорт прямо в браузере.',
    keywords: ['studio/photo', 'фоторедактор', 'фотошоп', 'обработать фото', 'редактор фото', 'фото'],
  },
  {
    id: 'studio-thumb',
    label: 'GigaStudio · Превью-студия',
    url: '/studio/thumb',
    desc: 'Сборка кликабельных обложек YouTube, типографика, бейджи и фоны в браузере.',
    keywords: ['studio/thumb', 'превью', 'обложк', 'thumbnail', 'миниатюр'],
  },
  {
    id: 'studio-video',
    label: 'GigaStudio · Видеомонтаж',
    url: '/studio/video',
    desc: 'Таймлайн, нарезка, титры, эффекты и экспорт роликов без установки софта.',
    keywords: ['studio/video', 'видеомонтаж', 'видеоредактор', 'монтаж видео', 'смонтировать', 'видео'],
  },
  {
    id: 'studio-audio',
    label: 'GigaStudio · Аудиостудия',
    url: '/studio/audio',
    desc: 'Многодорожечный звук, обработка голоса, эквалайзер, реверб и эффекты в браузере.',
    keywords: ['studio/audio', 'аудиостудия', 'аудиоредактор', 'обработать звук', 'редактор звука', 'аудио'],
  },
  {
    id: 'studio-docs',
    label: 'GigaStudio · Документы и AI-текст',
    url: '/studio/docs',
    desc: 'Редактор документов с мгновенной вёрсткой, ИИ-рерайтом, корректурой и экспортом.',
    keywords: ['studio/docs', 'документ', 'текстовый редактор', 'редактор текста', 'docs', 'markdown'],
  },
  {
    id: 'studio',
    label: 'GigaStudio · Медиа-студия',
    url: '/studio',
    desc: 'Единый хаб инструментов для фото, видео, аудио, превью и документов.',
    keywords: ['studio', 'студия', 'gigastudio', 'гигастудия', 'редактор'],
  },
  {
    id: 'arcade',
    label: 'Ретро-Аркада',
    url: '/arcade',
    desc: 'Классические консоли NES, SNES, SEGA, GBA и PlayStation прямо в браузере.',
    keywords: ['arcade', 'аркада', 'ретро', 'денди', 'сега', 'nes', 'snes', 'gba', 'ps1', 'эмулятор'],
  },
  {
    id: 'krillion',
    label: 'Krillion · The Daily Dive',
    url: '/krillion',
    desc: 'Викторина наоборот: самые редкие ответы и погружение до 7 000 метров с друзьями.',
    keywords: ['krillion', 'криллион', 'креветк', 'daily dive'],
  },
  {
    id: 'craft',
    label: 'GigaCraft 3D',
    url: '/games/craft',
    desc: 'Постоянный воксельный 3D-мир сервера в браузере 24/7 без лаунчера и модов.',
    keywords: ['craft', 'gigacraft', 'майнкрафт', 'майн', 'воксельн', 'песочниц'],
  },
  {
    id: 'apps',
    label: 'GigaSuite · Приложения',
    url: '/apps',
    desc: 'Десктоп-утилиты, реплей-анализаторы и единый лаунчер GigaHub для Windows.',
    keywords: ['apps', 'приложен', 'скачать', 'лаунчер', 'gigasuite', 'gigahub', 'утилит', 'exe'],
  },
  {
    id: 'games',
    label: 'Игровой хаб · Пати-игры',
    url: '/games',
    desc: '27+ мультиплеерных пати-игр по ссылке без регистрации — от Бункера до Мафии и Покера.',
    keywords: ['games', 'игровой хаб', 'пати-игр', 'игры', 'хаб', 'главн', 'каталог'],
  },
];

const STUDIO_TOOL_META: Readonly<Record<StudioToolId, { url: string; label: string; dative: string }>> = {
  photo: { url: '/studio/photo', label: 'Фоторедактор', dative: 'Фоторедакторе' },
  docs: { url: '/studio/docs', label: 'Документы', dative: 'Документах' },
  thumb: { url: '/studio/thumb', label: 'Превью-студия', dative: 'Превью-студии' },
  video: { url: '/studio/video', label: 'Видеомонтаж', dative: 'Видеомонтаже' },
  audio: { url: '/studio/audio', label: 'Аудиостудия', dative: 'Аудиостудии' },
};

type ResolvableGameId = PartyGameId | 'krillion' | 'craft';

interface GameAliasRule {
  readonly id: ResolvableGameId;
  readonly aliases: readonly string[];
}

const GAME_ALIAS_RULES: readonly GameAliasRule[] = [
  { id: 'music', aliases: ['угадай мелодию', 'угадай песню', 'музыкальная викторина', 'мелодию', 'мелодия', 'music'] },
  {
    id: 'karaoke',
    aliases: ['giga music', 'гига мьюзик', 'гига музыка', 'караоке-клуб', 'караоке', 'karaoke', 'ktv', 'попеть', 'спеть'],
  },
  { id: 'codenames', aliases: ['кодовые имена', 'коденеймс', 'коднеймс', 'codenames', 'кодовые'] },
  { id: 'bunker', aliases: ['бункер', 'bunker', 'бункера', 'бункере'] },
  { id: 'mafia', aliases: ['мафия', 'мафию', 'мафии', 'mafia', 'город засыпает'] },
  { id: 'spy', aliases: ['шпион', 'шпиона', 'spyfall', 'спайфол', 'spy'] },
  { id: 'framed', aliases: ['кино-баттл', 'аниме-баттл', 'угадай фильм', 'угадай аниме', 'framed', 'фреймд', 'кино', 'аниме'] },
  { id: 'sigame', aliases: ['своя игра', 'свою игру', 'сигейм', 'свояк', 'свояка', 'sigame', 'siq'] },
  { id: 'krillion', aliases: ['криллион', 'krillion', 'daily dive'] },
  { id: 'craft', aliases: ['gigacraft', 'майнкрафт', 'майн', 'minecraft', 'крафт', 'craft'] },
  { id: 'poker', aliases: ['покер', 'холдем', 'poker', 'holdem'] },
  { id: 'monopoly', aliases: ['монополия', 'монополию', 'монополии', 'monopoly'] },
  { id: 'dub', aliases: ['студия дубляжа', 'дубляж', 'озвучка', 'озвучку', 'dub'] },
  { id: 'meme', aliases: ['мем-битва', 'мемы', 'мемов', 'мем', 'make it meme', 'meme'] },
  { id: 'uno', aliases: ['уно', 'uno'] },
  { id: 'durak', aliases: ['дурак', 'дурака', 'подкидной', 'переводной', 'durak'] },
  { id: 'draw', aliases: ['крокодил', 'рисовалка', 'рисовалку', 'draw', 'рисовать'] },
  { id: 'gartic', aliases: ['сломанный телефон', 'gartic phone', 'гартик', 'гарлик', 'gartic'] },
  { id: 'alias', aliases: ['элиас', 'алиас', 'alias'] },
  { id: 'bomb', aliases: ['бомба в словах', 'bombparty', 'бомбпати', 'бомба', 'бомбу', 'bomb'] },
  { id: 'imposter', aliases: ['слово-самозванец', 'импостер', 'импостера', 'самозванец', 'самозванца', 'imposter', 'impostor'] },
  { id: 'tierlist', aliases: ['тир-лист', 'тирлист', 'tierlist', 'tier list'] },
  { id: 'avalon', aliases: ['авалон', 'avalon', 'мерлин'] },
  { id: 'whoami', aliases: ['кто я', 'whoami', 'who am i', 'стикер на лоб'] },
  { id: 'wordle', aliases: ['wordle-дуэль', 'вордли', 'вордл', 'wordle', '5 букв'] },
  { id: 'battleship', aliases: ['морской бой', 'battleship', 'кораблики'] },
  { id: 'wavelength', aliases: ['длина волны', 'длину волны', 'интуиция', 'интуицию', 'телепатия', 'wavelength'] },
  { id: 'bluff', aliases: ['блеф-шоу', 'блеф', 'fibbage', 'фиббейдж', 'bluff'] },
  { id: 'quiz', aliases: ['квиз-баттл', 'квиз', 'викторина', 'викторину', 'kahoot', 'кахут', 'quiz'] },
];

const PERSONA_PROMPTS: Readonly<Record<AiPersonaMode, string>> = {
  assistant:
    'Ты Giga AI (движок Helium) — умный, лаконичный и дружелюбный ассистент игрового портала, GigaStudio и Discord-сервера. Отвечай по-русски, структурированно и без воды. У тебя есть живые инструменты сайта: 1) создание комнат для 27+ пати-игр (Giga Music / Караоке, Бункер, Мафия, Шпион, Кодовые имена, Framed, Своя Игра, Покер, Монополия и др.) и отправка приглашений в каналы Discord через бота; 2) проверка активных комнат и поиск треков для караоке; 3) ПРЯМОЕ УПРАВЛЕНИЕ редакторами GigaStudio (`studio_photo_edit` — цветокоррекция, фильтры, текст и AI-фон в фоторедакторе; `studio_docs_write` — вёрстка и запись документов; `studio_thumb_compose` — сборка обложек YouTube; `studio_video_edit` — фильтры, титры, скорость и нарезка видео; `studio_audio_fx` — эквалайзер, реверб, питч, скорость и нормализация звука). Когда пользователь просит обработать фото, сверстать документ, сделать превью, смонтировать видео, настроить звук, создать комнату или отправить ссылку в Discord — обязательно вызывай нужный инструмент!',
  party:
    'Ты Giga AI в режиме Пати-менеджера — энергичный организатор вечеров в Discord. Помогаешь выбрать лучшую игру под количество игроков и настроение, мгновенно поднимаешь игровые комнаты и отправляешь красивые приглашения в каналы Discord через бота. Отвечай живо, коротко и по делу на русском языке.',
  coder:
    'Ты Giga AI в режиме Кодера — сильный senior-разработчик. Давай точные, рабочие решения с чистыми блоками кода в Markdown, без воды и лишних вступлений. При запросе действий на сайте или в GigaStudio используй доступные инструменты.',
  editor:
    'Ты Giga AI в режиме Редактора — профессиональный копирайтер, верстальщик и корректор. Улучшай стиль, структуру, ясность текстов, делай переводы, заголовки, обложки и документы. Если пользователь просит сверстать документ или обложку — сразу вызывай `studio_docs_write` или `studio_thumb_compose`.',
};

const PERSONA_TEMPS: Readonly<Record<AiPersonaMode, number>> = {
  assistant: 0.55,
  party: 0.72,
  coder: 0.25,
  editor: 0.4,
};

export function getGeminiApiKey(): string {
  return process.env['GEMINI_API_KEY']?.trim() || process.env['GOOGLE_API_KEY']?.trim() || '';
}

export function getGeminiPrimaryModel(): string {
  return process.env['GEMINI_MODEL']?.trim() || 'gemini-helium';
}

export function getGeminiModelCascade(): string[] {
  const primary = getGeminiPrimaryModel();
  return primary === GEMINI_FALLBACK_MODEL ? [primary] : [primary, GEMINI_FALLBACK_MODEL];
}

export function getGroqApiKey(): string {
  return process.env['GROQ_API_KEY']?.trim() || '';
}

export function getDefaultDiscordChannelId(): string | null {
  const raw = process.env['AI_DISCORD_CHANNEL_ID']?.trim() ?? '';
  return SNOWFLAKE_RE.test(raw) ? raw : null;
}

export function getAiEngineStatus(deps: { discordClient?: Client }): AiEngineStatus {
  const hasGeminiKey = Boolean(getGeminiApiKey());
  const geminiModel = getGeminiPrimaryModel();
  const hasGroqKey = Boolean(getGroqApiKey());
  const activeEngine: AiEngineStatus['activeEngine'] = hasGeminiKey
    ? 'gemini'
    : hasGroqKey
      ? 'groq'
      : 'pollinations';
  const activeModelLabel = hasGeminiKey
    ? geminiModel === 'gemini-helium'
      ? 'Gemini Helium'
      : geminiModel
    : hasGroqKey
      ? 'Groq · Llama 3.3 70B'
      : 'Free Mode · +Key for Helium';
  return {
    hasGeminiKey,
    geminiModel,
    hasGroqKey,
    activeEngine,
    activeModelLabel,
    discordConnected: Boolean(deps.discordClient?.isReady()),
    defaultChannelId: getDefaultDiscordChannelId(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampNum(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.max(min, Math.min(max, value));
}

function cleanStr(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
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

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`’.,:;!?()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsTokenPhrase(haystack: string, needle: string): boolean {
  const cleanNeedle = normalizeText(needle);
  if (!cleanNeedle) return false;
  const escaped = cleanNeedle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[^a-zа-я0-9])${escaped}(?:$|[^a-zа-я0-9])`, 'i');
  return re.test(haystack);
}

export function resolveGameByQuery(rawQuery: string): ResolvableGameId | null {
  const norm = normalizeText(rawQuery);
  if (!norm) return null;

  for (const item of PARTY_GAME_CATALOG) {
    if (norm === item.id) return item.id;
  }

  for (const rule of GAME_ALIAS_RULES) {
    for (const alias of rule.aliases) {
      if (containsTokenPhrase(norm, alias)) {
        return rule.id;
      }
    }
  }

  for (const item of PARTY_GAME_CATALOG) {
    if (containsTokenPhrase(norm, item.title)) {
      return item.id;
    }
  }

  return null;
}

function getCatalogMeta(gameId: ResolvableGameId): PartyGameCatalogMeta | undefined {
  return PARTY_GAME_CATALOG.find((g) => g.id === gameId);
}

function generateKrillionCode(): string {
  const bytes = randomBytes(4);
  let tail = '';
  for (let i = 0; i < 4; i++) {
    tail += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length]!;
  }
  return `KRL-${tail}`;
}

function buildAbsoluteUrl(publicBaseUrl: string | undefined, requestOrigin: string | undefined, relativeUrl: string): string {
  const base = (publicBaseUrl || requestOrigin || '').trim().replace(/\/+$/, '');
  if (!base) return relativeUrl;
  return `${base}${relativeUrl.startsWith('/') ? relativeUrl : `/${relativeUrl}`}`;
}

function sanitizeDiscordMessage(raw: string): string {
  return raw
    .replace(/@everyone/gi, 'everyone')
    .replace(/@here/gi, 'here')
    .replace(/<@!?\d+>/g, '')
    .replace(/<@&\d+>/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, MAX_DISCORD_MESSAGE_CHARS);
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

export async function listSendableDiscordChannels(
  client: Client | undefined,
  guildId: string,
): Promise<DiscordChannelInfo[]> {
  if (!client || !client.isReady() || !guildId) return [];
  const guild = client.guilds.cache.get(guildId) ?? (await client.guilds.fetch(guildId).catch(() => null));
  if (!guild) return [];
  const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));
  if (!me) return [];

  const collection =
    guild.channels.cache.size > 0 ? guild.channels.cache : await guild.channels.fetch().catch(() => guild.channels.cache);

  const items: { id: string; name: string; category: string | null; catPos: number; pos: number }[] = [];
  for (const ch of collection.values()) {
    if (!ch) continue;
    if (ch.type !== ChannelType.GuildText && ch.type !== ChannelType.GuildAnnouncement) continue;
    if (!ch.isSendable()) continue;
    const perms = ch.permissionsFor(me);
    if (
      !perms?.has(PermissionFlagsBits.ViewChannel) ||
      !perms.has(PermissionFlagsBits.SendMessages) ||
      !perms.has(PermissionFlagsBits.EmbedLinks)
    ) {
      continue;
    }
    items.push({
      id: ch.id,
      name: ch.name,
      category: ch.parent?.name ?? null,
      catPos: ch.parent?.rawPosition ?? -1,
      pos: ch.rawPosition,
    });
  }

  items.sort((a, b) => (a.catPos !== b.catPos ? a.catPos - b.catPos : a.pos - b.pos));
  return items.slice(0, 30).map(({ id, name, category }) => ({ id, name, category }));
}

export async function sendDiscordRoomOrNote(
  input: SendDiscordInviteInput,
): Promise<{ kind: 'discord_sent'; channelId: string; channelName: string; ok: boolean; error?: string }> {
  const cleanMessage = sanitizeDiscordMessage(input.message);
  if (!cleanMessage) {
    return { kind: 'discord_sent', channelId: '', channelName: '', ok: false, error: 'Пустой текст сообщения.' };
  }

  if (input.checkDiscordRateLimit) {
    const rl = input.checkDiscordRateLimit();
    if (!rl.ok) {
      return {
        kind: 'discord_sent',
        channelId: '',
        channelName: '',
        ok: false,
        error: `Слишком частая отправка в Discord — подожди ${rl.retryAfterSec} сек.`,
      };
    }
  }

  const client = input.discordClient;
  if (!client || !client.isReady()) {
    return {
      kind: 'discord_sent',
      channelId: '',
      channelName: '',
      ok: false,
      error: 'Discord-бот сейчас не подключён к серверу.',
    };
  }

  const guild =
    client.guilds.cache.get(input.guildId) ?? (await client.guilds.fetch(input.guildId).catch(() => null));
  if (!guild) {
    return {
      kind: 'discord_sent',
      channelId: '',
      channelName: '',
      ok: false,
      error: 'Бот не нашёл целевой Discord-сервер.',
    };
  }

  const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));
  if (!me) {
    return {
      kind: 'discord_sent',
      channelId: '',
      channelName: '',
      ok: false,
      error: 'Не удалось проверить права бота на сервере.',
    };
  }

  const sendableList = await listSendableDiscordChannels(client, input.guildId);
  const requestedId = input.channelId?.trim() ?? '';
  const envDefaultId = getDefaultDiscordChannelId() ?? '';

  let chosenInfo: DiscordChannelInfo | undefined;
  if (requestedId && SNOWFLAKE_RE.test(requestedId)) {
    chosenInfo = sendableList.find((c) => c.id === requestedId);
  }
  if (!chosenInfo && requestedId) {
    const cleanName = requestedId.replace(/^#/, '').toLowerCase();
    chosenInfo = sendableList.find((c) => c.name.toLowerCase() === cleanName || c.name.toLowerCase().includes(cleanName));
  }
  if (!chosenInfo && envDefaultId) {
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
      kind: 'discord_sent',
      channelId: '',
      channelName: '',
      ok: false,
      error: 'Нет доступных текстовых каналов, куда бот может отправлять сообщения.',
    };
  }

  const channel =
    guild.channels.cache.get(chosenInfo.id) ?? (await guild.channels.fetch(chosenInfo.id).catch(() => null));
  if (
    !channel ||
    channel.guildId !== guild.id ||
    (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) ||
    !channel.isSendable()
  ) {
    return {
      kind: 'discord_sent',
      channelId: chosenInfo.id,
      channelName: chosenInfo.name,
      ok: false,
      error: 'Выбранный канал недоступен для отправки.',
    };
  }

  const perms = channel.permissionsFor(me);
  if (
    !perms?.has(PermissionFlagsBits.ViewChannel) ||
    !perms.has(PermissionFlagsBits.SendMessages) ||
    !perms.has(PermissionFlagsBits.EmbedLinks)
  ) {
    return {
      kind: 'discord_sent',
      channelId: channel.id,
      channelName: channel.name,
      ok: false,
      error: `У бота нет прав SendMessages/EmbedLinks в #${channel.name}.`,
    };
  }

  const embedTitle = (
    input.title?.trim() ||
    (input.gameTitle ? `Приглашение в ${input.gameTitle}` : 'Giga AI · Сообщение с сайта')
  ).slice(0, 120);

  const safeUrl = isSafeHttpUrl(input.url) ? input.url : undefined;
  const descLines = [cleanMessage];
  if (safeUrl && !cleanMessage.includes(safeUrl)) {
    descLines.push('', `[Открыть комнату](${safeUrl})`);
  }

  const embed = new EmbedBuilder()
    .setColor(0xffdb4d)
    .setAuthor({ name: 'Giga AI · Helium' })
    .setTitle(embedTitle)
    .setDescription(descLines.join('\n').slice(0, 1000))
    .setFooter({ text: 'Giga AI · Быстрое приглашение с портала' })
    .setTimestamp();

  if (safeUrl) {
    embed.setURL(safeUrl);
  }
  if (input.gameTitle) {
    embed.addFields({ name: 'Игра', value: input.gameTitle.slice(0, 80), inline: true });
  }
  if (input.roomId) {
    embed.addFields({ name: 'Код комнаты', value: `\`${input.roomId.slice(0, 24)}\``, inline: true });
  }

  try {
    await channel.send({
      embeds: [embed],
      allowedMentions: { parse: [] },
    });
    return {
      kind: 'discord_sent',
      channelId: channel.id,
      channelName: channel.name,
      ok: true,
    };
  } catch (err) {
    input.logger?.warn({ err, channelId: channel.id }, 'AI Discord send failed');
    return {
      kind: 'discord_sent',
      channelId: channel.id,
      channelName: channel.name,
      ok: false,
      error: 'Discord отклонил отправку сообщения в выбранный канал.',
    };
  }
}

async function runToolCreateGameRoom(
  args: Record<string, unknown>,
  deps: HeliumChatDeps,
  actions: AiActionCard[],
): Promise<Record<string, unknown>> {
  const rawGame = typeof args['game'] === 'string' ? args['game'] : '';
  const resolved = resolveGameByQuery(rawGame);
  if (!resolved) {
    return {
      ok: false,
      error: `Не удалось определить игру по запросу "${rawGame}". Доступны: Караоке (Giga Music), Бункер, Мафия, Шпион, Кодовые имена, Framed, Своя Игра, Покер, Монополия, Крокодил, Сломанный телефон, УНО, Дурак, Krillion, GigaCraft 3D и другие.`,
    };
  }

  const meta = getCatalogMeta(resolved);
  let roomId = '';
  let relativeUrl = '';
  const title = meta?.title ?? resolved;

  if (resolved === 'krillion') {
    roomId = generateKrillionCode();
    relativeUrl = `/krillion/room/${roomId}`;
  } else if (resolved === 'craft') {
    roomId = 'WORLD-247';
    relativeUrl = '/games/craft';
  } else {
    const snap = deps.hub.createRoom(resolved);
    roomId = snap.roomId;
    relativeUrl = `/games/${resolved}/room/${roomId}`;
  }

  const url = buildAbsoluteUrl(deps.publicBaseUrl, deps.requestOrigin, relativeUrl);
  const shareToDiscord = args['shareToDiscord'] === true;
  const channelArg = typeof args['channelId'] === 'string' ? args['channelId'] : deps.selectedChannelId ?? undefined;
  const customNote = typeof args['inviteNote'] === 'string' ? args['inviteNote'].trim() : '';

  const card: Extract<AiActionCard, { kind: 'room_created' }> = {
    kind: 'room_created',
    gameId: resolved,
    title,
    roomId,
    url,
    relativeUrl,
  };

  if (shareToDiscord) {
    const note = customNote || `Залетаем в «${title}»! Код комнаты: ${roomId}`;
    const sendRes = await sendDiscordRoomOrNote({
      ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
      guildId: deps.guildId,
      ...(channelArg ? { channelId: channelArg } : {}),
      title: `Сбор в ${title}`,
      message: note,
      url,
      gameTitle: title,
      roomId,
      ...(deps.checkDiscordRateLimit ? { checkDiscordRateLimit: deps.checkDiscordRateLimit } : {}),
      ...(deps.logger ? { logger: deps.logger } : {}),
    });
    card.discordSent = sendRes.ok;
    if (sendRes.channelId) card.discordChannelId = sendRes.channelId;
    if (sendRes.channelName) card.discordChannelName = sendRes.channelName;
    if (!sendRes.ok && sendRes.error) card.discordError = sendRes.error;
  }

  actions.push(card);
  return {
    ok: true,
    gameId: resolved,
    title,
    roomId,
    url,
    relativeUrl,
    discordSent: card.discordSent ?? false,
    discordChannelName: card.discordChannelName ?? null,
    discordError: card.discordError ?? null,
  };
}

async function runToolSendToDiscord(
  args: Record<string, unknown>,
  deps: HeliumChatDeps,
  actions: AiActionCard[],
): Promise<Record<string, unknown>> {
  const message = typeof args['message'] === 'string' ? args['message'] : '';
  const channelId = typeof args['channelId'] === 'string' ? args['channelId'] : deps.selectedChannelId ?? undefined;
  const title = typeof args['title'] === 'string' ? args['title'] : undefined;
  const url = typeof args['url'] === 'string' ? args['url'] : undefined;

  const res = await sendDiscordRoomOrNote({
    ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
    guildId: deps.guildId,
    ...(channelId ? { channelId } : {}),
    ...(title ? { title } : {}),
    message,
    ...(url ? { url } : {}),
    ...(deps.checkDiscordRateLimit ? { checkDiscordRateLimit: deps.checkDiscordRateLimit } : {}),
    ...(deps.logger ? { logger: deps.logger } : {}),
  });
  actions.push(res);
  return res;
}

function runToolListActiveRooms(deps: HeliumChatDeps, actions: AiActionCard[]): Record<string, unknown> {
  const stats = deps.hub.getActiveStats();
  const rooms: Extract<AiActionCard, { kind: 'active_rooms' }>['rooms'] = [];
  let totalRooms = 0;
  let totalPlayers = 0;

  for (const [gameId, entry] of Object.entries(stats) as [PartyGameId, { rooms: number; players: number }][]) {
    if (entry.rooms <= 0 && entry.players <= 0) continue;
    const meta = PARTY_GAMES_BY_ID.get(gameId);
    totalRooms += entry.rooms;
    totalPlayers += entry.players;
    rooms.push({
      gameId,
      title: meta?.title ?? gameId,
      rooms: entry.rooms,
      players: entry.players,
      href: meta?.href ?? `/games/${gameId}`,
    });
  }

  rooms.sort((a, b) => (b.players !== a.players ? b.players - a.players : b.rooms - a.rooms));
  actions.push({
    kind: 'active_rooms',
    totalRooms,
    totalPlayers,
    rooms,
  });

  return { ok: true, totalRooms, totalPlayers, rooms };
}

async function runToolSearchKaraokeTracks(
  args: Record<string, unknown>,
  actions: AiActionCard[],
): Promise<Record<string, unknown>> {
  const rawQuery = typeof args['query'] === 'string' ? args['query'].trim().slice(0, 90) : '';
  const rawVibe = typeof args['vibe'] === 'string' ? args['vibe'].trim().toLowerCase() : '';
  const tracks: Extract<AiActionCard, { kind: 'karaoke_tracks' }>['tracks'] = [];

  try {
    if (rawQuery) {
      const results = await Promise.race([
        searchKaraokeTracks(rawQuery),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('karaoke search timeout')), KARAOKE_SEARCH_TIMEOUT_MS)),
      ]);
      for (const item of results.slice(0, 6)) {
        tracks.push({
          title: item.title,
          artist: item.artist,
          artworkUrl: item.artworkUrl,
          durationSec: item.durationSec,
          href: '/games/karaoke',
        });
      }
    }

    if (tracks.length === 0) {
      const discover = await Promise.race([
        fetchKaraokeDiscoverPage({ vibe: rawVibe || 'karaoke_ru', page: 0, pageSize: 6 }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('karaoke discover timeout')), KARAOKE_SEARCH_TIMEOUT_MS)),
      ]);
      for (const item of discover.items.slice(0, 6)) {
        tracks.push({
          title: item.title,
          artist: item.artist,
          artworkUrl: item.artworkUrl,
          durationSec: item.durationSec,
          href: '/games/karaoke',
        });
      }
    }
  } catch {
    // Graceful empty fallback if external media APIs are unreachable
  }

  actions.push({
    kind: 'karaoke_tracks',
    query: rawQuery || rawVibe || 'Караоке-хиты',
    tracks,
  });

  return {
    ok: true,
    query: rawQuery || rawVibe || 'Караоке-хиты',
    count: tracks.length,
    tracks: tracks.map((t) => `${t.artist} — ${t.title}`),
  };
}

function resolveSiteSection(rawSection: string): SiteSectionSpec {
  const norm = normalizeText(rawSection);
  for (const spec of SITE_SECTIONS) {
    if (norm === spec.id || norm === spec.url.replace(/^\//, '')) {
      return spec;
    }
  }
  for (const spec of SITE_SECTIONS) {
    for (const kw of spec.keywords) {
      if (norm.includes(kw)) return spec;
    }
  }
  return SITE_SECTIONS[SITE_SECTIONS.length - 1]!;
}

function runToolOpenSiteSection(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const raw = typeof args['section'] === 'string' ? args['section'] : 'games';
  const spec = resolveSiteSection(raw);
  actions.push({
    kind: 'nav_link',
    label: spec.label,
    url: spec.url,
    desc: spec.desc,
  });
  return { ok: true, label: spec.label, url: spec.url, desc: spec.desc };
}

function runToolRecommendGames(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const playersNum =
    typeof args['players'] === 'number' && Number.isFinite(args['players']) && args['players'] >= 1
      ? Math.min(24, Math.floor(args['players']))
      : null;
  const mood = typeof args['mood'] === 'string' ? normalizeText(args['mood']) : '';

  const scored = PARTY_GAME_CATALOG.map((item) => {
    let score = 0;
    if (playersNum !== null) {
      if (playersNum >= item.minPlayers && playersNum <= item.maxPlayers) score += 20;
      else score -= 30;
    }
    if (mood) {
      const hay = normalizeText(`${item.title} ${item.subtitle} ${item.tagline} ${item.badge} ${item.id}`);
      if (/весел|угар|смеш|ржач|мем|фан/.test(mood) && ['gartic', 'meme', 'bluff', 'dub', 'bunker'].includes(item.id)) {
        score += 18;
      }
      if (/спор|дедукц|мафи|обман|шпион|роль|психолог/.test(mood) && ['bunker', 'mafia', 'spy', 'avalon', 'imposter'].includes(item.id)) {
        score += 18;
      }
      if (/рисов|картин|творч/.test(mood) && ['draw', 'gartic', 'meme'].includes(item.id)) {
        score += 20;
      }
      if (/музык|петь|голос|караок|песн/.test(mood) && ['karaoke', 'music', 'dub'].includes(item.id)) {
        score += 22;
      }
      if (/карт|настол|покер|дурак|уно|монопол/.test(mood) && ['poker', 'monopoly', 'uno', 'durak'].includes(item.id)) {
        score += 20;
      }
      if (/кино|фильм|аним|викторин|знан|квиз|интеллект/.test(mood) && ['framed', 'sigame', 'quiz', 'krillion', 'codenames'].includes(item.id)) {
        score += 18;
      }
      if (/быстр|5 мин|коротк/.test(mood) && ['spy', 'bomb', 'wordle', 'framed', 'imposter'].includes(item.id)) {
        score += 15;
      }
      if (/вдво|дуэл|1v1|2 чел|двоих/.test(mood) && ['battleship', 'codenames', 'wordle', 'durak', 'uno', 'wavelength'].includes(item.id)) {
        score += 16;
      }
      if (/соло|один|одному/.test(mood) && item.minPlayers === 1) {
        score += 18;
      }
      for (const token of mood.split(' ')) {
        if (token.length >= 3 && hay.includes(token)) score += 6;
      }
    } else if (['bunker', 'karaoke', 'codenames', 'framed', 'gartic', 'mafia'].includes(item.id)) {
      score += 10;
    }
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const picks = scored.slice(0, 4).map(({ item }) => ({
    gameId: item.id,
    title: item.title,
    players: item.players,
    desc: item.tagline,
    href: item.href,
  }));

  const reasonParts: string[] = [];
  if (playersNum !== null) reasonParts.push(`на ${playersNum} чел.`);
  if (mood) reasonParts.push(mood);

  actions.push({
    kind: 'game_picks',
    ...(reasonParts.length > 0 ? { reason: reasonParts.join(' · ') } : {}),
    games: picks,
  });

  return {
    ok: true,
    picks: picks.map((p) => ({ gameId: p.gameId, title: p.title, players: p.players })),
  };
}

// ── GigaStudio Agent Tools ──────────────────────────────────────────────────

const PHOTO_PRESETS = new Set(['cinematic', 'vintage', 'bw', 'cyber', 'warm', 'vivid', 'reset']);
const THUMB_PRESETS = new Set(['youtube_bold', 'cinema', 'minimal', 'neon']);
const VIDEO_PRESETS = new Set(['none', 'cinema', 'warm', 'bw', 'vivid']);

function runToolStudioPhotoEdit(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const command: Record<string, unknown> = {};
  const details: string[] = [];

  const preset = cleanStr(args['preset'], 20)?.toLowerCase();
  if (preset && PHOTO_PRESETS.has(preset)) {
    command['preset'] = preset;
    details.push(`пресет ${preset}`);
  }
  const brightness = clampNum(args['brightness'], -100, 100);
  if (brightness !== undefined) {
    command['brightness'] = Math.round(brightness);
    details.push(`яркость ${brightness > 0 ? '+' : ''}${Math.round(brightness)}`);
  }
  const contrast = clampNum(args['contrast'], -100, 100);
  if (contrast !== undefined) {
    command['contrast'] = Math.round(contrast);
    details.push(`контраст ${contrast > 0 ? '+' : ''}${Math.round(contrast)}`);
  }
  const saturation = clampNum(args['saturation'], -100, 100);
  if (saturation !== undefined) {
    command['saturation'] = Math.round(saturation);
    details.push(`насыщенность ${saturation > 0 ? '+' : ''}${Math.round(saturation)}`);
  }
  const exposure = clampNum(args['exposure'], -100, 100);
  if (exposure !== undefined) {
    command['exposure'] = Math.round(exposure);
    details.push(`экспозиция ${exposure > 0 ? '+' : ''}${Math.round(exposure)}`);
  }
  const temperature = clampNum(args['temperature'], -100, 100);
  if (temperature !== undefined) {
    command['temperature'] = Math.round(temperature);
    details.push(`температура ${temperature > 0 ? '+' : ''}${Math.round(temperature)}`);
  }
  const vignette = clampNum(args['vignette'], 0, 100);
  if (vignette !== undefined) {
    command['vignette'] = Math.round(vignette);
    details.push(`виньетка ${Math.round(vignette)}%`);
  }
  const sharpen = clampNum(args['sharpen'], 0, 100);
  if (sharpen !== undefined) {
    command['sharpen'] = Math.round(sharpen);
    details.push(`резкость ${Math.round(sharpen)}%`);
  }

  if (isRecord(args['textOverlay'])) {
    const text = cleanStr(args['textOverlay']['text'], 140);
    if (text) {
      const color = cleanStr(args['textOverlay']['color'], 24);
      const size = clampNum(args['textOverlay']['size'], 12, 240);
      const yPct = clampNum(args['textOverlay']['yPct'], 5, 95);
      command['textOverlay'] = {
        text,
        ...(color ? { color } : {}),
        ...(size !== undefined ? { size: Math.round(size) } : {}),
        ...(yPct !== undefined ? { yPct: Math.round(yPct) } : {}),
      };
      details.push(`текст «${text.slice(0, 32)}»`);
    }
  }

  const generateBgPrompt = cleanStr(args['generateBgPrompt'], 300);
  if (generateBgPrompt) {
    command['generateBgPrompt'] = generateBgPrompt;
    details.push(`AI-фон`);
  }

  if (Object.keys(command).length === 0) {
    command['preset'] = 'cinematic';
    details.push('пресет cinematic');
  }

  const meta = STUDIO_TOOL_META.photo;
  const summary = details.join(' · ');
  actions.push({
    kind: 'studio_command',
    tool: 'photo',
    url: meta.url,
    label: meta.label,
    summary,
    command,
  });

  return { ok: true, tool: 'photo', url: meta.url, summary, command };
}

function runToolStudioDocsWrite(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const title = cleanStr(args['title'], 140);
  const htmlOrMarkdown = cleanStr(args['htmlOrMarkdown'], 12_000) ?? '';
  const rawMode = cleanStr(args['mode'], 16)?.toLowerCase();
  const mode: 'replace' | 'append' = rawMode === 'append' ? 'append' : 'replace';

  if (!htmlOrMarkdown) {
    return { ok: false, error: 'Не передано содержимое документа (htmlOrMarkdown).' };
  }

  const command: Record<string, unknown> = {
    ...(title ? { title } : {}),
    htmlOrMarkdown,
    mode,
  };
  const meta = STUDIO_TOOL_META.docs;
  const summary = `${title ? `«${title}» · ` : ''}${mode === 'append' ? 'добавление в конец' : 'новая вёрстка'} (${htmlOrMarkdown.length} симв.)`;

  actions.push({
    kind: 'studio_command',
    tool: 'docs',
    url: meta.url,
    label: meta.label,
    summary,
    command,
  });

  return { ok: true, tool: 'docs', url: meta.url, summary, mode };
}

function runToolStudioThumbCompose(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const headline = cleanStr(args['headline'], 100) ?? 'НОВЫЙ ВЫПУСК';
  const subheadline = cleanStr(args['subheadline'], 120);
  const badge = cleanStr(args['badge'], 36);
  const bgPrompt = cleanStr(args['bgPrompt'], 300);
  const rawPreset = cleanStr(args['stylePreset'], 24)?.toLowerCase();
  const stylePreset = rawPreset && THUMB_PRESETS.has(rawPreset) ? rawPreset : 'youtube_bold';

  const command: Record<string, unknown> = {
    headline,
    ...(subheadline ? { subheadline } : {}),
    ...(badge ? { badge } : {}),
    ...(bgPrompt ? { bgPrompt } : {}),
    stylePreset,
  };

  const parts = [`«${headline}»`, `стиль ${stylePreset}`];
  if (badge) parts.push(`бейдж ${badge}`);
  if (bgPrompt) parts.push('AI-фон');

  const meta = STUDIO_TOOL_META.thumb;
  const summary = parts.join(' · ');
  actions.push({
    kind: 'studio_command',
    tool: 'thumb',
    url: meta.url,
    label: meta.label,
    summary,
    command,
  });

  return { ok: true, tool: 'thumb', url: meta.url, summary, command };
}

function runToolStudioVideoEdit(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const command: Record<string, unknown> = {};
  const parts: string[] = [];

  const filterPreset = cleanStr(args['filterPreset'], 20)?.toLowerCase();
  if (filterPreset && VIDEO_PRESETS.has(filterPreset)) {
    command['filterPreset'] = filterPreset;
    parts.push(`фильтр ${filterPreset}`);
  }
  const titleText = cleanStr(args['titleText'], 120);
  if (titleText) {
    command['titleText'] = titleText;
    parts.push(`титр «${titleText.slice(0, 28)}»`);
  }
  const subtitleText = cleanStr(args['subtitleText'], 140);
  if (subtitleText) {
    command['subtitleText'] = subtitleText;
    parts.push('субтитры');
  }
  const speed = clampNum(args['speed'], 0.25, 4);
  if (speed !== undefined) {
    const rounded = Math.round(speed * 100) / 100;
    command['speed'] = rounded;
    parts.push(`скорость ${rounded}x`);
  }
  const trimStartSec = clampNum(args['trimStartSec'], 0, 7200);
  if (trimStartSec !== undefined) {
    command['trimStartSec'] = Math.round(trimStartSec * 10) / 10;
    parts.push(`старт ${command['trimStartSec']}с`);
  }
  const trimEndSec = clampNum(args['trimEndSec'], 0, 7200);
  if (trimEndSec !== undefined) {
    command['trimEndSec'] = Math.round(trimEndSec * 10) / 10;
    parts.push(`конец ${command['trimEndSec']}с`);
  }

  if (Object.keys(command).length === 0) {
    command['filterPreset'] = 'cinema';
    parts.push('фильтр cinema');
  }

  const meta = STUDIO_TOOL_META.video;
  const summary = parts.join(' · ');
  actions.push({
    kind: 'studio_command',
    tool: 'video',
    url: meta.url,
    label: meta.label,
    summary,
    command,
  });

  return { ok: true, tool: 'video', url: meta.url, summary, command };
}

function runToolStudioAudioFx(args: Record<string, unknown>, actions: AiActionCard[]): Record<string, unknown> {
  const command: Record<string, unknown> = {};
  const parts: string[] = [];

  const bassDb = clampNum(args['bassDb'], -12, 12);
  if (bassDb !== undefined) {
    command['bassDb'] = Math.round(bassDb * 10) / 10;
    parts.push(`бас ${bassDb > 0 ? '+' : ''}${command['bassDb']} дБ`);
  }
  const midDb = clampNum(args['midDb'], -12, 12);
  if (midDb !== undefined) {
    command['midDb'] = Math.round(midDb * 10) / 10;
    parts.push(`середина ${midDb > 0 ? '+' : ''}${command['midDb']} дБ`);
  }
  const trebleDb = clampNum(args['trebleDb'], -12, 12);
  if (trebleDb !== undefined) {
    command['trebleDb'] = Math.round(trebleDb * 10) / 10;
    parts.push(`высокие ${trebleDb > 0 ? '+' : ''}${command['trebleDb']} дБ`);
  }
  const reverbMix = clampNum(args['reverbMix'], 0, 100);
  if (reverbMix !== undefined) {
    command['reverbMix'] = Math.round(reverbMix);
    parts.push(`реверб ${Math.round(reverbMix)}%`);
  }
  const pitchSemitones = clampNum(args['pitchSemitones'], -12, 12);
  if (pitchSemitones !== undefined) {
    command['pitchSemitones'] = Math.round(pitchSemitones);
    parts.push(`питч ${pitchSemitones > 0 ? '+' : ''}${Math.round(pitchSemitones)} пт`);
  }
  const speed = clampNum(args['speed'], 0.5, 2);
  if (speed !== undefined) {
    command['speed'] = Math.round(speed * 100) / 100;
    parts.push(`скорость ${command['speed']}x`);
  }
  if (typeof args['normalize'] === 'boolean') {
    command['normalize'] = args['normalize'];
    if (args['normalize']) parts.push('нормализация');
  }

  if (Object.keys(command).length === 0) {
    command['normalize'] = true;
    parts.push('нормализация');
  }

  const meta = STUDIO_TOOL_META.audio;
  const summary = parts.join(' · ');
  actions.push({
    kind: 'studio_command',
    tool: 'audio',
    url: meta.url,
    label: meta.label,
    summary,
    command,
  });

  return { ok: true, tool: 'audio', url: meta.url, summary, command };
}

async function executeSiteTool(
  name: string,
  args: Record<string, unknown>,
  deps: HeliumChatDeps,
  actions: AiActionCard[],
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'create_game_room':
      return runToolCreateGameRoom(args, deps, actions);
    case 'send_to_discord':
      return runToolSendToDiscord(args, deps, actions);
    case 'list_active_rooms':
      return runToolListActiveRooms(deps, actions);
    case 'search_karaoke_tracks':
      return runToolSearchKaraokeTracks(args, actions);
    case 'open_site_section':
      return runToolOpenSiteSection(args, actions);
    case 'recommend_games':
      return runToolRecommendGames(args, actions);
    case 'studio_photo_edit':
      return runToolStudioPhotoEdit(args, actions);
    case 'studio_docs_write':
      return runToolStudioDocsWrite(args, actions);
    case 'studio_thumb_compose':
      return runToolStudioThumbCompose(args, actions);
    case 'studio_video_edit':
      return runToolStudioVideoEdit(args, actions);
    case 'studio_audio_fx':
      return runToolStudioAudioFx(args, actions);
    default:
      return { ok: false, error: `Unknown tool: ${name}` };
  }
}

const GEMINI_FUNCTION_DECLARATIONS = [
  {
    name: 'create_game_room',
    description:
      'Создаёт реальную игровую комнату в Party Hub (или Krillion / GigaCraft 3D) и возвращает готовую ссылку и код комнаты. Если пользователь также просит скинуть ссылку в Discord / позвать друзей в чат, укажи shareToDiscord=true.',
    parameters: {
      type: 'OBJECT',
      properties: {
        game: {
          type: 'STRING',
          description:
            'Название или ID игры на русском или английском (karaoke, bunker, mafia, spy, codenames, framed, sigame, poker, monopoly, uno, durak, gartic, draw, meme, dub, alias, bomb, imposter, tierlist, avalon, whoami, wordle, battleship, wavelength, music, quiz, bluff, krillion, craft).',
        },
        shareToDiscord: {
          type: 'BOOLEAN',
          description: 'true — сразу отправить приглашение с ссылкой в канал Discord через бота.',
        },
        channelId: {
          type: 'STRING',
          description: 'Необязательный ID или имя канала Discord, если пользователь указал конкретный канал.',
        },
        inviteNote: {
          type: 'STRING',
          description: 'Необязательный короткий текст приглашения для Discord (до 200 символов).',
        },
      },
      required: ['game'],
    },
  },
  {
    name: 'send_to_discord',
    description: 'Отправляет оформленное embed-сообщение от имени бота в выбранный текстовый канал Discord-сервера.',
    parameters: {
      type: 'OBJECT',
      properties: {
        message: { type: 'STRING', description: 'Текст сообщения (до 400 символов).' },
        title: { type: 'STRING', description: 'Необязательный заголовок карточки.' },
        url: { type: 'STRING', description: 'Необязательная ссылка https:// для прикрепления.' },
        channelId: { type: 'STRING', description: 'Необязательный ID или название канала Discord.' },
      },
      required: ['message'],
    },
  },
  {
    name: 'list_active_rooms',
    description: 'Показывает живой список активных комнат и количество игроков на сервере прямо сейчас.',
    parameters: {
      type: 'OBJECT',
      properties: {},
    },
  },
  {
    name: 'search_karaoke_tracks',
    description: 'Ищет песни и подборки для Giga Music (Караоке-Клуб) по артисту, названию трека или настроению.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Исполнитель или название трека.' },
        vibe: {
          type: 'STRING',
          description: 'Жанр/подборка: wave, chart, karaoke_ru, rock, rap, nostalgia, pop, lyric, anime, world.',
        },
      },
    },
  },
  {
    name: 'open_site_section',
    description:
      'Возвращает карточку быстрого перехода в раздел портала: /games, /games/karaoke, /arcade, /studio, /studio/photo, /studio/thumb, /studio/video, /studio/audio, /studio/docs, /krillion, /games/craft, /apps.',
    parameters: {
      type: 'OBJECT',
      properties: {
        section: { type: 'STRING', description: 'Название или путь раздела сайта.' },
      },
      required: ['section'],
    },
  },
  {
    name: 'recommend_games',
    description: 'Подбирает 4 лучшие пати-игры портала под количество игроков и настроение компании.',
    parameters: {
      type: 'OBJECT',
      properties: {
        players: { type: 'INTEGER', description: 'Количество игроков (от 1 до 24).' },
        mood: { type: 'STRING', description: 'Настроение или жанр (угар, споры, музыка, карты, кино, быстро).' },
      },
    },
  },
  {
    name: 'studio_photo_edit',
    description:
      'Применяет цветокоррекцию, пресеты, резкость, виньетку, текстовый слой или генерацию AI-фона прямо в Фоторедакторе GigaStudio (/studio/photo).',
    parameters: {
      type: 'OBJECT',
      properties: {
        preset: {
          type: 'STRING',
          description: 'Один из пресетов: cinematic, vintage, bw, cyber, warm, vivid, reset.',
        },
        brightness: { type: 'INTEGER', description: 'Яркость от -100 до 100.' },
        contrast: { type: 'INTEGER', description: 'Контраст от -100 до 100.' },
        saturation: { type: 'INTEGER', description: 'Насыщенность от -100 до 100.' },
        exposure: { type: 'INTEGER', description: 'Экспозиция от -100 до 100.' },
        temperature: { type: 'INTEGER', description: 'Температура от -100 (холодный) до 100 (тёплый).' },
        vignette: { type: 'INTEGER', description: 'Виньетка от 0 до 100.' },
        sharpen: { type: 'INTEGER', description: 'Резкость от 0 до 100.' },
        textOverlay: {
          type: 'OBJECT',
          description: 'Необязательный текстовый слой поверх фото.',
          properties: {
            text: { type: 'STRING', description: 'Текст на изображении.' },
            color: { type: 'STRING', description: 'CSS-цвет текста, например #ffffff или #ffdb4d.' },
            size: { type: 'INTEGER', description: 'Размер шрифта в px (12..240).' },
            yPct: { type: 'INTEGER', description: 'Вертикальная позиция в процентах (5..95).' },
          },
          required: ['text'],
        },
        generateBgPrompt: {
          type: 'STRING',
          description: 'Промпт для генерации нового фона/изображения в фоторедакторе.',
        },
      },
    },
  },
  {
    name: 'studio_docs_write',
    description:
      'Верстает и записывает структурированный документ (HTML или Markdown) прямо в редактор Документов GigaStudio (/studio/docs).',
    parameters: {
      type: 'OBJECT',
      properties: {
        title: { type: 'STRING', description: 'Заголовок документа.' },
        htmlOrMarkdown: { type: 'STRING', description: 'Полное содержимое документа в Markdown или чистом HTML.' },
        mode: { type: 'STRING', description: 'replace (заменить документ) или append (добавить в конец).' },
      },
      required: ['htmlOrMarkdown'],
    },
  },
  {
    name: 'studio_thumb_compose',
    description:
      'Собирает дизайн кликабельной обложки / превью для YouTube и стримов в Превью-студии GigaStudio (/studio/thumb).',
    parameters: {
      type: 'OBJECT',
      properties: {
        headline: { type: 'STRING', description: 'Крупный главный заголовок на обложке.' },
        subheadline: { type: 'STRING', description: 'Дополнительный подзаголовок.' },
        badge: { type: 'STRING', description: 'Короткий стикер/бейдж (например: NEW, ТОП, 2026, LIVE).' },
        bgPrompt: { type: 'STRING', description: 'Описание желаемого фона для генерации.' },
        stylePreset: {
          type: 'STRING',
          description: 'Стиль композиции: youtube_bold, cinema, minimal, neon.',
        },
      },
      required: ['headline'],
    },
  },
  {
    name: 'studio_video_edit',
    description:
      'Применяет цветофильтр, титры, субтитры, скорость воспроизведения и обрезку таймлайна в Видеомонтаже GigaStudio (/studio/video).',
    parameters: {
      type: 'OBJECT',
      properties: {
        filterPreset: { type: 'STRING', description: 'Фильтр: none, cinema, warm, bw, vivid.' },
        titleText: { type: 'STRING', description: 'Текст главного титра на видео.' },
        subtitleText: { type: 'STRING', description: 'Текст субтитров / подписи снизу.' },
        speed: { type: 'NUMBER', description: 'Скорость воспроизведения (0.25..4.0, например 1.5 или 0.75).' },
        trimStartSec: { type: 'NUMBER', description: 'Начало обрезки в секундах.' },
        trimEndSec: { type: 'NUMBER', description: 'Конец обрезки в секундах.' },
      },
    },
  },
  {
    name: 'studio_audio_fx',
    description:
      'Настраивает 3-полосный эквалайзер, реверберацию, сдвиг тона (питч), скорость и нормализацию в Аудиостудии GigaStudio (/studio/audio).',
    parameters: {
      type: 'OBJECT',
      properties: {
        bassDb: { type: 'NUMBER', description: 'Низкие частоты / бас в дБ (-12..12).' },
        midDb: { type: 'NUMBER', description: 'Средние частоты в дБ (-12..12).' },
        trebleDb: { type: 'NUMBER', description: 'Высокие частоты в дБ (-12..12).' },
        reverbMix: { type: 'INTEGER', description: 'Уровень реверберации (0..100%).' },
        pitchSemitones: { type: 'INTEGER', description: 'Сдвиг тональности в полутонах (-12..12).' },
        speed: { type: 'NUMBER', description: 'Скорость воспроизведения (0.5..2.0).' },
        normalize: { type: 'BOOLEAN', description: 'Включить нормализацию громкости.' },
      },
    },
  },
] as const;

function buildSystemPrompt(mode: AiPersonaMode, pageContext?: AiPageContext): string {
  const base = PERSONA_PROMPTS[mode];
  const ctxLines: string[] = [];
  if (pageContext?.currentPath) {
    ctxLines.push(`Текущая страница пользователя: ${pageContext.currentPath}`);
  }
  if (pageContext?.pageTitle) {
    ctxLines.push(`Заголовок страницы: ${pageContext.pageTitle}`);
  }
  if (ctxLines.length === 0) return base;
  return `${base}\n\nКонтекст браузера:\n${ctxLines.join('\n')}`;
}

interface GeminiFunctionCallPart {
  name: string;
  args: Record<string, unknown>;
}

interface GeminiTurnResponse {
  text: string;
  functionCalls: GeminiFunctionCallPart[];
  rawParts: unknown[];
}

async function callGeminiTurn(
  apiKey: string,
  model: string,
  systemPrompt: string,
  contents: unknown[],
  temperature: number,
): Promise<GeminiTurnResponse | null> {
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
          generationConfig: {
            temperature,
            maxOutputTokens: 1600,
          },
        }),
      },
      GEMINI_TIMEOUT_MS,
    );

    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!isRecord(data) || !Array.isArray(data['candidates']) || data['candidates'].length === 0) {
      return null;
    }
    const first = data['candidates'][0];
    if (!isRecord(first) || !isRecord(first['content']) || !Array.isArray(first['content']['parts'])) {
      return null;
    }

    const rawParts = first['content']['parts'] as unknown[];
    const textChunks: string[] = [];
    const functionCalls: GeminiFunctionCallPart[] = [];

    for (const part of rawParts) {
      if (!isRecord(part)) continue;
      if (typeof part['text'] === 'string' && part['text'].trim()) {
        textChunks.push(part['text']);
      }
      if (isRecord(part['functionCall']) && typeof part['functionCall']['name'] === 'string') {
        const rawArgs = isRecord(part['functionCall']['args']) ? part['functionCall']['args'] : {};
        functionCalls.push({
          name: part['functionCall']['name'],
          args: rawArgs,
        });
      }
    }

    return {
      text: textChunks.join('\n').trim(),
      functionCalls,
      rawParts,
    };
  } catch {
    return null;
  }
}

async function runGeminiWithTools(
  apiKey: string,
  systemPrompt: string,
  messages: readonly AiChatMessage[],
  temperature: number,
  deps: HeliumChatDeps,
  actions: AiActionCard[],
): Promise<{ reply: string; model: string } | null> {
  const models = getGeminiModelCascade();

  for (const model of models) {
    const contents: unknown[] = messages.slice(-14).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    let succeeded = false;
    let finalText = '';

    for (let iter = 0; iter < MAX_TOOL_ITERATIONS; iter++) {
      const turn = await callGeminiTurn(apiKey, model, systemPrompt, contents, temperature);
      if (!turn) {
        succeeded = false;
        break;
      }
      succeeded = true;

      if (turn.functionCalls.length === 0) {
        finalText = turn.text;
        break;
      }

      contents.push({ role: 'model', parts: turn.rawParts });

      const responseParts: unknown[] = [];
      for (const fc of turn.functionCalls) {
        const result = await executeSiteTool(fc.name, fc.args, deps, actions);
        responseParts.push({
          functionResponse: {
            name: fc.name,
            response: result,
          },
        });
      }
      contents.push({ role: 'user', parts: responseParts });

      if (iter === MAX_TOOL_ITERATIONS - 1) {
        const closingTurn = await callGeminiTurn(apiKey, model, systemPrompt, contents, temperature);
        finalText = closingTurn?.text || turn.text;
      }
    }

    if (succeeded && (finalText || actions.length > 0)) {
      return {
        reply: finalText || summarizeActionsRussian(actions),
        model,
      };
    }
  }

  return null;
}

function extractOpenAiContent(payload: unknown): string {
  if (!isRecord(payload)) return '';
  const choices = payload['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0];
    if (isRecord(first)) {
      const msg = first['message'];
      if (isRecord(msg) && typeof msg['content'] === 'string') return msg['content'].trim();
      if (typeof first['text'] === 'string') return first['text'].trim();
    }
  }
  return '';
}

async function callGroqChat(
  apiKey: string,
  systemPrompt: string,
  messages: readonly AiChatMessage[],
  temperature: number,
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
            ...messages.slice(-12).map((m) => ({ role: m.role, content: m.content })),
          ],
          temperature,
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

function isPollinationsError(text: string): boolean {
  return /^(?:error\b|402\b|429\b|important notice\b)|payment required|rate limit exceeded|enter\.pollinations\.ai/i.test(
    text,
  );
}

async function callPollinationsChat(
  systemPrompt: string,
  messages: readonly AiChatMessage[],
): Promise<string | null> {
  const models = ['openai', 'mistral', 'llama'] as const;
  let triedGet = false;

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
              ...messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
            ],
            model,
            seed,
          }),
        },
        POLLINATIONS_TIMEOUT_MS,
      );

      if (res.status === 402 || res.status === 429) {
        if (!triedGet) {
          triedGet = true;
          const lastUser = messages[messages.length - 1]?.content ?? '';
          const compact = `${systemPrompt.slice(0, 320)}\n\nПользователь: ${lastUser.slice(0, 900)}`;
          const getUrl = `${POLLINATIONS_ENDPOINT}${encodeURIComponent(compact)}?model=openai&seed=${seed}`;
          const getRes = await fetchWithTimeout(getUrl, { method: 'GET' }, POLLINATIONS_TIMEOUT_MS).catch(() => null);
          if (getRes?.ok) {
            const txt = (await getRes.text()).trim();
            if (txt && !isPollinationsError(txt)) return txt;
          }
        }
        continue;
      }

      if (!res.ok) continue;
      const raw = (await res.text()).trim();
      if (!raw) continue;
      if (raw.startsWith('{') && raw.endsWith('}')) {
        try {
          const parsed: unknown = JSON.parse(raw);
          const content = extractOpenAiContent(parsed);
          if (content && !isPollinationsError(content)) return content;
        } catch {
          // treat as plain text
        }
      }
      if (!isPollinationsError(raw)) return raw;
    } catch {
      // try next model
    }
  }

  return null;
}

function summarizeActionsRussian(actions: readonly AiActionCard[]): string {
  const parts: string[] = [];
  for (const card of actions) {
    if (card.kind === 'room_created') {
      let line = `Комната для **${card.title}** готова (код \`${card.roomId}\`).`;
      if (card.discordSent && card.discordChannelName) {
        line += ` Ссылка уже отправлена ботом в канал **#${card.discordChannelName}**.`;
      } else if (card.discordSent === false && card.discordError) {
        line += ` В Discord отправить не удалось: ${card.discordError}`;
      }
      parts.push(line);
    } else if (card.kind === 'discord_sent') {
      parts.push(
        card.ok
          ? `Готово — бот отправил сообщение в канал **#${card.channelName}**.`
          : `Не удалось отправить в Discord: ${card.error ?? 'канал недоступен'}.`,
      );
    } else if (card.kind === 'active_rooms') {
      if (card.totalRooms === 0) {
        parts.push(
          'Сейчас на сервере нет активных комнат — можешь первой создать любую игру, например написать «Сделай руму в Бункер» или «Сделай руму в караоке».',
        );
      } else {
        parts.push(
          `Сейчас активно **${card.totalRooms}** комн. и **${card.totalPlayers}** игр. Выбирай нужную ниже и подключайся.`,
        );
      }
    } else if (card.kind === 'karaoke_tracks') {
      parts.push(
        card.tracks.length > 0
          ? `Подобрал треки по запросу «${card.query}» для Giga Music — открывай караоке и добавляй в очередь.`
          : `Не удалось загрузить треки по запросу «${card.query}», но ты можешь сразу открыть Giga Music и воспользоваться живым поиском внутри.`,
      );
    } else if (card.kind === 'nav_link') {
      parts.push(`Переход в раздел **${card.label}** готов — жми на карточку ниже.`);
    } else if (card.kind === 'game_picks') {
      parts.push(
        card.reason
          ? `Подобрал отличные игры (${card.reason}). Нажми «Создать руму» на любой карточке.`
          : 'Вот лучшие пати-игры портала для старта — жми «Создать руму» на любой карточке.',
      );
    } else if (card.kind === 'studio_command') {
      const meta = STUDIO_TOOL_META[card.tool];
      parts.push(`Команда для **${meta.label}** готова: ${card.summary}.`);
    }
  }
  return parts.join('\n\n') || 'Готово.';
}

function extractExplicitChannelHint(rawText: string): string | undefined {
  const hashMatch = rawText.match(/#([a-zа-яё0-9_-]{2,32})/i);
  if (hashMatch?.[1]) return hashMatch[1];
  const namedMatch = rawText.match(/(?:в\s+канал|канал)\s+[«"']?([a-zа-яё0-9_-]{2,32})[»"']?/i);
  if (namedMatch?.[1]) return namedMatch[1];
  return undefined;
}

function extractKaraokeQuery(rawText: string): { query: string; vibe: string } {
  const norm = normalizeText(rawText);
  const quoted = rawText.match(/[«"']([^»"']{2,64})[»"']/);
  if (quoted?.[1]) return { query: quoted[1].trim(), vibe: '' };

  if (/(?:^|\s)рок(?:\s|$)|rock/.test(norm)) return { query: '', vibe: 'rock' };
  if (/рэп|хип|rap/.test(norm)) return { query: '', vibe: 'rap' };
  if (/2000|ностальг|ретро/.test(norm)) return { query: '', vibe: 'nostalgia' };
  if (/поп|танц/.test(norm)) return { query: '', vibe: 'pop' };
  if (/лирик|медляк|дуэт/.test(norm)) return { query: '', vibe: 'lyric' };
  if (/аниме|anime|ost/.test(norm)) return { query: '', vibe: 'anime' };
  if (/чарт|топ|популярн/.test(norm)) return { query: '', vibe: 'chart' };
  if (/зарубеж|английск|миров/.test(norm)) return { query: '', vibe: 'world' };

  const cleaned = rawText
    .replace(
      /(?:найди|поищи|подбери|покажи|включи|посоветуй|хочу|можно|давай|песни|песню|песен|треки|треков|трек|хиты|хитов|для|в|на|про|по|караоке|giga music|гига мьюзик|спеть|попеть)/gi,
      ' ',
    )
    .replace(/[?!.,:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return { query: cleaned.slice(0, 64), vibe: cleaned ? '' : 'karaoke_ru' };
}

function extractQuotedText(rawText: string): string | undefined {
  const m = rawText.match(/[«"']([^»"']{2,140})[»"']/);
  return m?.[1]?.trim();
}

function tryRouteStudioIntent(
  userText: string,
  norm: string,
  pageContext: AiPageContext | undefined,
  actions: AiActionCard[],
): boolean {
  const curPath = (pageContext?.currentPath ?? '').toLowerCase();
  const onPhoto = curPath.startsWith('/studio/photo');
  const onDocs = curPath.startsWith('/studio/docs');
  const onThumb = curPath.startsWith('/studio/thumb');
  const onVideo = curPath.startsWith('/studio/video');
  const onAudio = curPath.startsWith('/studio/audio');

  // A) Thumbnail composer
  if (
    /(?:сделай|создай|собери|сверстай|оформи)\s+(?:превью|обложк|thumbnail|миниатюр)/i.test(norm) ||
    (onThumb && /(?:заголовок|превью|обложк|бейдж|стиль|фон|неон|кино|минимал)/i.test(norm))
  ) {
    const quoted = extractQuotedText(userText);
    const headline =
      quoted ||
      userText
        .replace(/(?:сделай|создай|собери|сверстай|оформи|превью|обложку|обложка|для\s+ютуба|youtube|в\s+стиле\s+\S+|с\s+заголовком|на\s+тему)/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 64) ||
      'ГЛАВНЫЙ ХИТ';
    const stylePreset = /неон|кибер|neon/.test(norm)
      ? 'neon'
      : /кино|cinema/.test(norm)
        ? 'cinema'
        : /минимал|чист|minimal/.test(norm)
          ? 'minimal'
          : 'youtube_bold';
    const badge = /стрим|live/.test(norm) ? 'LIVE' : /топ|top/.test(norm) ? 'ТОП' : /нов|new/.test(norm) ? 'NEW' : undefined;
    runToolStudioThumbCompose(
      {
        headline,
        stylePreset,
        ...(badge ? { badge } : {}),
      },
      actions,
    );
    return true;
  }

  // B) Audio FX
  if (
    /(?:аудио|звук|трек|дорожк|голос).*(?:бас|реверб|эхо|питч|тональност|ускор|замедл|нормализ|эквалайзер|slowed)/i.test(norm) ||
    /(?:добавь\s+бас|накрути\s+бас|slowed\s*\+?\s*reverb|добавь\s+реверб|нормализуй\s+(?:звук|аудио)|повысь\s+питч|понизь\s+питч)/i.test(
      norm,
    ) ||
    (onAudio && /(?:бас|реверб|эхо|питч|скорост|ускор|замедл|нормализ|высок|средн)/i.test(norm))
  ) {
    const args: Record<string, unknown> = {};
    if (/slowed/.test(norm) || /замедл/.test(norm)) args['speed'] = 0.85;
    if (/ускор|nightcore/.test(norm)) args['speed'] = 1.25;
    const speedMatch = norm.match(/(?:скорост[а-я]*|в)\s*(\d+(?:[.,]\d+)?)\s*(?:x|х|раз)/);
    if (speedMatch?.[1]) args['speed'] = Number(speedMatch[1].replace(',', '.'));
    if (/бас|bass/.test(norm)) args['bassDb'] = /убери|уменьш|минус/.test(norm) ? -6 : 6;
    if (/реверб|эхо|reverb/.test(norm)) args['reverbMix'] = /убери|выкл/.test(norm) ? 0 : 45;
    if (/высок|treble|звонк/.test(norm)) args['trebleDb'] = /убери|уменьш/.test(norm) ? -4 : 5;
    const pitchMatch = norm.match(/питч[а-я]*\s*(?:на\s*)?([+-]?\d+)/);
    if (pitchMatch?.[1]) args['pitchSemitones'] = Number(pitchMatch[1]);
    else if (/повысь\s+питч|выше\s+тон/.test(norm)) args['pitchSemitones'] = 2;
    else if (/понизь\s+питч|ниже\s+тон/.test(norm)) args['pitchSemitones'] = -2;
    if (/нормализ/.test(norm)) args['normalize'] = true;
    runToolStudioAudioFx(args, actions);
    return true;
  }

  // C) Video Edit
  if (
    /(?:видео|ролик|клип).*(?:фильтр|кино|чб|черно|тепл|ярк|титр|субтитр|ускор|замедл|обреж|нареж|смонтируй)/i.test(norm) ||
    /(?:смонтируй\s+видео|обрежь\s+видео|ускорь\s+видео|замедли\s+видео|добавь\s+титр)/i.test(norm) ||
    (onVideo && /(?:фильтр|кино|чб|черно|тепл|ярк|титр|субтитр|скорост|ускор|замедл|обреж)/i.test(norm))
  ) {
    const args: Record<string, unknown> = {};
    if (/кино|cinema/.test(norm)) args['filterPreset'] = 'cinema';
    else if (/чб|черно[\s-]*бел|bw/.test(norm)) args['filterPreset'] = 'bw';
    else if (/тепл|warm/.test(norm)) args['filterPreset'] = 'warm';
    else if (/ярк|сочн|vivid/.test(norm)) args['filterPreset'] = 'vivid';
    else if (/сброс|без\s+фильтр/.test(norm)) args['filterPreset'] = 'none';
    const quoted = extractQuotedText(userText);
    if (quoted && /титр|надпис|текст/.test(norm)) args['titleText'] = quoted;
    if (quoted && /субтитр/.test(norm)) args['subtitleText'] = quoted;
    const speedMatch = norm.match(/(\d+(?:[.,]\d+)?)\s*(?:x|х|раз)/);
    if (speedMatch?.[1]) args['speed'] = Number(speedMatch[1].replace(',', '.'));
    else if (/ускор/.test(norm)) args['speed'] = 1.5;
    else if (/замедл/.test(norm)) args['speed'] = 0.5;
    const trimMatch = norm.match(/с\s*(\d+)\s*(?:с|сек)?\s*(?:до|по|-)\s*(\d+)/);
    if (trimMatch?.[1] && trimMatch?.[2]) {
      args['trimStartSec'] = Number(trimMatch[1]);
      args['trimEndSec'] = Number(trimMatch[2]);
    }
    runToolStudioVideoEdit(args, actions);
    return true;
  }

  // D) Photo Edit
  if (
    /(?:фото|фотк|картинк|изображен|снимок).*(?:кино|винтаж|чб|черно|кибер|неон|тепл|ярк|контраст|насыщ|виньетк|резкост|экспозиц|текст|надпис|фон|сброс|обработ|цветокор)/i.test(
      norm,
    ) ||
    /(?:цветокоррекц|сделай\s+(?:киношн|чб|черно[\s-]*бел|винтаж|киберпанк)|добавь\s+виньетк|добавь\s+текст\s+на\s+фото|сбрось\s+фильтр)/i.test(
      norm,
    ) ||
    (onPhoto &&
      /(?:кино|винтаж|чб|черно|кибер|тепл|ярк|контраст|насыщ|виньетк|резкост|экспозиц|температур|текст|надпис|фон|сброс)/i.test(
        norm,
      ))
  ) {
    const args: Record<string, unknown> = {};
    if (/сброс|reset|оригинал/.test(norm)) args['preset'] = 'reset';
    else if (/кино|cinema/.test(norm)) args['preset'] = 'cinematic';
    else if (/винтаж|ретро|пленк|vintage/.test(norm)) args['preset'] = 'vintage';
    else if (/чб|черно[\s-]*бел|bw/.test(norm)) args['preset'] = 'bw';
    else if (/кибер|неон|cyber/.test(norm)) args['preset'] = 'cyber';
    else if (/тепл|закат|warm/.test(norm)) args['preset'] = 'warm';
    else if (/сочн|насыщенн[а-я]*\s+пресет|vivid/.test(norm)) args['preset'] = 'vivid';

    if (/ярч|повыс[а-я]*\s+яркост|добавь\s+яркост/.test(norm)) args['brightness'] = 20;
    else if (/темн|убав[а-я]*\s+яркост/.test(norm)) args['brightness'] = -20;
    if (/контраст/.test(norm)) args['contrast'] = /убав|меньш|сниз/.test(norm) ? -18 : 24;
    if (/насыщ/.test(norm)) args['saturation'] = /убав|меньш|сниз/.test(norm) ? -25 : 28;
    if (/виньетк/.test(norm)) args['vignette'] = /убер|выкл/.test(norm) ? 0 : 45;
    if (/резкост|четк/.test(norm)) args['sharpen'] = 40;
    if (/теплее/.test(norm)) args['temperature'] = 25;
    if (/холоднее/.test(norm)) args['temperature'] = -25;

    const quoted = extractQuotedText(userText);
    if (quoted && /текст|надпис|подпис/.test(norm)) {
      args['textOverlay'] = { text: quoted, color: '#ffffff', size: 64, yPct: 82 };
    }
    if (/сгенерируй\s+фон|новый\s+фон|создай\s+фон/.test(norm)) {
      args['generateBgPrompt'] = quoted || userText.slice(0, 180);
    }

    runToolStudioPhotoEdit(args, actions);
    return true;
  }

  // E) Docs Writer
  if (
    /(?:сверстай|напиши|создай|оформи)\s+(?:в\s+документ[а-я]*|документ|статью|отчет|отчёт|резюме|план|бриф)(?:$|\s)/i.test(
      norm,
    ) ||
    (onDocs && /(?:сверстай|вставь\s+в\s+редактор|напиши\s+в\s+документ|добавь\s+раздел)/i.test(norm))
  ) {
    const topic =
      extractQuotedText(userText) ||
      userText
        .replace(/(?:сверстай|напиши|создай|оформи|в\s+документах|в\s+редакторе|документ|про|на\s+тему)/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 96) ||
      'Новый документ';
    const md = [
      `# ${topic}`,
      '',
      '## 1. Главная цель',
      `Краткое описание задачи и ключевой контекст по теме «${topic}».`,
      '',
      '## 2. Основные тезисы',
      '- Ключевой пункт 1: структура и приоритеты.',
      '- Ключевой пункт 2: план действий и сроки.',
      '- Ключевой пункт 3: ожидаемый результат и метрики.',
      '',
      '## 3. Следующие шаги',
      '1. Согласовать детали с командой.',
      '2. Запустить первый этап реализации.',
    ].join('\n');
    runToolStudioDocsWrite(
      {
        title: topic,
        htmlOrMarkdown: md,
        mode: /добавь\s+в\s+конец|допиши/.test(norm) ? 'append' : 'replace',
      },
      actions,
    );
    return true;
  }

  return false;
}

async function runRussianIntentPreRouter(
  userText: string,
  pageContext: AiPageContext | undefined,
  deps: HeliumChatDeps,
  actions: AiActionCard[],
): Promise<boolean> {
  const norm = normalizeText(userText);
  if (!norm) return false;

  const wantsDiscord =
    /(?:дискорд|discord|(?:^|\s)дс(?:\s|$)|в\s+чат|в\s+канал|позови|разошли|скинь\s+ссылк|отправь\s+ссылк|закинь\s+в)/i.test(
      norm,
    );
  const explicitChannel = extractExplicitChannelHint(userText);

  // 1) Active rooms query
  if (
    /(?:во\s+что.*играют|кто\s+(?:сейчас\s+)?играет|активн[а-я]*\s+(?:рум|комнат|игр)|живы[а-я]*\s+(?:рум|комнат)|онлайн\s+комнат|список\s+(?:рум|комнат)|что\s+сейчас\s+запущено)/i.test(
      norm,
    )
  ) {
    runToolListActiveRooms(deps, actions);
    return true;
  }

  // 2) Create game room (+ optional Discord invite)
  const hasRoomNoun = /(?:рум[уыае]?|комнат[уыае]?|лобби|инвайт|парти[юяи]|матч|ссылк[уа])/i.test(norm);
  const hasCreateVerb =
    /(?:сделай|создай|запусти|подними|организуй|замути|собери|открой|погнали|давай\s+в|хочу\s+в)/i.test(norm);
  const resolvedGame = resolveGameByQuery(userText);

  if (
    resolvedGame &&
    (hasRoomNoun ||
      (hasCreateVerb &&
        !/^(?:открой|перейди|покажи)\s+(?:раздел|страницу|giga music|караоке|студи|аркад|приложен)/i.test(norm)))
  ) {
    const pureNavOpen =
      /^(?:открой|перейди\s+в|покажи|дай\s+ссылку\s+на)\s+(?:giga music|гига мьюзик|караоке|криллион|майнкрафт|gigacraft)$/i.test(
        norm,
      );
    if (!pureNavOpen) {
      await runToolCreateGameRoom(
        {
          game: resolvedGame,
          shareToDiscord: wantsDiscord,
          ...(explicitChannel ? { channelId: explicitChannel } : {}),
        },
        deps,
        actions,
      );
      return true;
    }
  }

  // 3) GigaStudio live editor commands (photo, docs, thumb, video, audio)
  if (tryRouteStudioIntent(userText, norm, pageContext, actions)) {
    return true;
  }

  // 4) Karaoke track search
  if (
    /(?:найди|поищи|подбери|покажи|какие).*(?:песн|трек|хит|музык).*(?:караок|спеть|петь|giga music)?|(?:что\s+(?:спеть|попеть)|треки\s+(?:для|в)\s+караок|песни\s+(?:для|в)\s+караок)/i.test(
      norm,
    )
  ) {
    const { query, vibe } = extractKaraokeQuery(userText);
    await runToolSearchKaraokeTracks({ query, vibe }, actions);
    return true;
  }

  // 5) Recommend party games
  if (
    /(?:посоветуй|подбери|порекомендуй|во\s+что\s+(?:поиграть|сыграть)|какую\s+игру|что\s+выбрать\s+из\s+игр)/i.test(
      norm,
    )
  ) {
    const playersMatch = norm.match(/\b(\d{1,2})\s*(?:чел|игрок|друз|люд|персон)/);
    const players = playersMatch?.[1] ? Number(playersMatch[1]) : undefined;
    runToolRecommendGames(
      {
        ...(players && Number.isFinite(players) ? { players } : {}),
        mood: norm,
      },
      actions,
    );
    return true;
  }

  // 6) Standalone Discord send
  if (wantsDiscord && /(?:отправь|скинь|напиши|передай|позови|сообщи|опубликуй)/i.test(norm)) {
    const cleanedMsg = userText
      .replace(
        /(?:отправь|скинь|напиши|передай|опубликуй)\s+(?:в\s+)?(?:дискорд|discord|дс|чат|канал(?:\s+#?[a-zа-яё0-9_-]+)?)\s*[:,-]?\s*/i,
        '',
      )
      .trim();
    await runToolSendToDiscord(
      {
        message: cleanedMsg || userText,
        ...(explicitChannel ? { channelId: explicitChannel } : {}),
      },
      deps,
      actions,
    );
    return true;
  }

  // 7) Open site section
  if (
    /(?:открой|перейди|дай\s+ссылку|где\s+(?:находится|тут)|покажи\s+(?:раздел|страницу)|хочу\s+в\s+(?:студи|аркад|приложен))/i.test(
      norm,
    )
  ) {
    for (const spec of SITE_SECTIONS) {
      if (spec.keywords.some((kw) => norm.includes(kw))) {
        runToolOpenSiteSection({ section: spec.id }, actions);
        return true;
      }
    }
  }

  return false;
}

export async function runHeliumAssistantChat(
  messages: readonly AiChatMessage[],
  mode: AiPersonaMode,
  pageContext: AiPageContext | undefined,
  deps: HeliumChatDeps,
): Promise<HeliumChatResult> {
  const actions: AiActionCard[] = [];
  const systemPrompt = buildSystemPrompt(mode, pageContext);
  const temperature = PERSONA_TEMPS[mode];
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  // 1) Primary path: Google Gemini (gemini-helium -> gemini-3.5-flash-lite) with native Function Calling
  const geminiKey = getGeminiApiKey();
  if (geminiKey) {
    const geminiRes = await runGeminiWithTools(geminiKey, systemPrompt, messages, temperature, deps, actions);
    if (geminiRes) {
      if (actions.length === 0 && lastUserMsg) {
        const matched = await runRussianIntentPreRouter(lastUserMsg, pageContext, deps, actions);
        if (matched && !geminiRes.reply) {
          return {
            reply: summarizeActionsRussian(actions),
            actions,
            provider: 'gemini',
            model: geminiRes.model,
          };
        }
      }
      return {
        reply: geminiRes.reply,
        actions,
        provider: 'gemini',
        model: geminiRes.model,
      };
    }
  }

  // 2) Instant Russian Intent Pre-Router for live site & GigaStudio actions (0 API keys required!)
  if (lastUserMsg) {
    const routed = await runRussianIntentPreRouter(lastUserMsg, pageContext, deps, actions);
    if (routed && actions.length > 0) {
      return {
        reply: summarizeActionsRussian(actions),
        actions,
        provider: 'action-router',
        model: 'helium-actions',
      };
    }
  }

  // 3) Secondary LLM: Groq (Llama 3.3 70B)
  const groqKey = getGroqApiKey();
  if (groqKey) {
    const groqReply = await callGroqChat(groqKey, systemPrompt, messages, temperature);
    if (groqReply) {
      return {
        reply: groqReply,
        actions,
        provider: 'groq',
        model: GROQ_MODEL,
      };
    }
  }

  // 4) Keyless LLM fallback: Pollinations
  const pollinationsReply = await callPollinationsChat(systemPrompt, messages);
  if (pollinationsReply) {
    return {
      reply: pollinationsReply,
      actions,
      provider: 'pollinations',
      model: 'free-llm',
    };
  }

  // 5) Guaranteed offline/rate-limited fallback (never crashes!)
  return {
    reply:
      'Бесплатный внешний ИИ сейчас перегружен, но живые команды портала и GigaStudio работают мгновенно!\n\nПопробуй написать:\n- «Сделай руму в караоке и скинь ссылку в Discord»\n- «Сделай киношную цветокоррекцию и виньетку для фото»\n- «Собери превью YouTube с заголовком "ТОП 5 ФИШЕК"»\n- «Во что сейчас играют на сервере?»\n\nЧтобы включить полную мощь **Gemini Helium**, добавь `GEMINI_API_KEY` в переменные окружения сервера.',
    actions,
    provider: 'fallback',
    model: 'helium-actions',
  };
}
