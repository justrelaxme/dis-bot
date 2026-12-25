import { randomBytes } from 'node:crypto';
import {
  getGeminiApiKey,
  getGeminiModelCascade,
  getGroqApiKey,
} from '../ai/helium-engine.js';

export type BracketPackId = 'games' | 'ru_music' | 'movies' | 'anime' | 'food' | 'custom';
export type BracketMediaKind = 'games' | 'music' | 'movie' | 'wiki';
export type BracketAspect = '16:9' | '1:1' | '2:3';

export interface BracketContender {
  id: string;
  name: string;
  subtitle?: string;
  imageUrl?: string;
  audioPreviewUrl?: string;
  aspect?: BracketAspect;
}

export interface BracketPackMeta {
  id: BracketPackId;
  title: string;
  shortTitle: string;
  description: string;
  count: number;
  aspect: BracketAspect;
  hasAudio: boolean;
  mediaKind: BracketMediaKind;
  accent: string;
  previewImages: string[];
}

export interface BracketPackResolved {
  id: BracketPackId;
  title: string;
  description: string;
  aspect: BracketAspect;
  hasAudio: boolean;
  contenders: BracketContender[];
  provider?: string;
  model?: string;
}

export interface BracketMediaSearchItem {
  id: string;
  name: string;
  subtitle?: string;
  imageUrl?: string;
  audioPreviewUrl?: string;
  aspect: BracketAspect;
  source: string;
}

export interface BracketMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  a: BracketContender | null;
  b: BracketContender | null;
  winnerId: string | null;
  votesA: number;
  votesB: number;
  tiebreakWinner?: 'a' | 'b';
}

export interface BracketRound {
  roundIndex: number;
  label: string;
  matches: BracketMatch[];
}

export interface BracketRoomPlayer {
  playerId: string;
  name: string;
  isHost: boolean;
  connected: boolean;
  votedSide: 'a' | 'b' | null;
}

export interface BracketRoomState {
  code: string;
  version: number;
  title: string;
  packId: BracketPackId;
  size: number;
  aspect: BracketAspect;
  phase: 'playing' | 'finished';
  hostId: string | null;
  players: BracketRoomPlayer[];
  rounds: BracketRound[];
  currentRoundIndex: number;
  currentMatchIndex: number;
  champion: BracketContender | null;
  runnerUp: BracketContender | null;
  semifinalists: BracketContender[];
  totalMatches: number;
  completedMatches: number;
  lastTiebreakNote: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BracketSseClient {
  playerId: string | null;
  write(chunk: string): void;
  close(): void;
}

export type BracketRoomOpResult =
  | { ok: true; state: BracketRoomState }
  | { ok: false; status: number; error: string };

interface CuratedGameSeed {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly steamAppId?: number;
  readonly wikiTitle?: string;
}

interface CuratedMusicSeed {
  readonly id: string;
  readonly artist: string;
  readonly track: string;
  readonly query: string;
  readonly altQuery?: string;
}

interface CuratedMovieSeed {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly query: string;
  readonly imdbId: string;
  readonly country?: 'US' | 'RU';
  readonly wikiTitle?: string;
}

interface CuratedAnimeSeed {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly anilistId: number;
}

interface CuratedFoodSeed {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly wikiTitle: string;
  readonly commonsQuery: string;
}

const PACK_CACHE_TTL_MS = 6 * 60 * 60_000;
const MEDIA_FETCH_TIMEOUT_MS = 7_500;
const AI_GEMINI_TIMEOUT_MS = 18_000;
const AI_GROQ_TIMEOUT_MS = 14_000;
const AI_POLLINATIONS_TIMEOUT_MS = 13_000;
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const POLLINATIONS_ENDPOINT = 'https://text.pollinations.ai/';
const USER_AGENT = 'GigaBracket/1.0 (https://dis-bot.local; tournament-arena)';
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_RE = /^[A-Z0-9-]{3,20}$/;
const MAX_ROOMS = 200;
const MAX_PLAYERS_PER_ROOM = 40;
const ROOM_TTL_MS = 2 * 60 * 60_000;

const CURATED_GAMES: readonly CuratedGameSeed[] = [
  { id: 'g-witcher3', name: 'The Witcher 3: Wild Hunt', subtitle: 'CD Projekt Red · 2015', steamAppId: 292030 },
  { id: 'g-eldenring', name: 'Elden Ring', subtitle: 'FromSoftware · 2022', steamAppId: 1245620 },
  { id: 'g-cyberpunk', name: 'Cyberpunk 2077', subtitle: 'CD Projekt Red · 2020', steamAppId: 1091500 },
  { id: 'g-rdr2', name: 'Red Dead Redemption 2', subtitle: 'Rockstar Games · 2018', steamAppId: 1174180 },
  { id: 'g-dota2', name: 'Dota 2', subtitle: 'Valve · MOBA', steamAppId: 570 },
  { id: 'g-cs2', name: 'Counter-Strike 2', subtitle: 'Valve · Tactical FPS', steamAppId: 730 },
  { id: 'g-bg3', name: "Baldur's Gate 3", subtitle: 'Larian Studios · 2023', steamAppId: 1086940 },
  { id: 'g-gtav', name: 'Grand Theft Auto V', subtitle: 'Rockstar Games · 2013', steamAppId: 271590 },
  { id: 'g-hl2', name: 'Half-Life 2', subtitle: 'Valve · 2004', steamAppId: 220 },
  { id: 'g-portal2', name: 'Portal 2', subtitle: 'Valve · 2011', steamAppId: 620 },
  { id: 'g-skyrim', name: 'Skyrim Special Edition', subtitle: 'Bethesda · 2011', steamAppId: 489830 },
  { id: 'g-hollow', name: 'Hollow Knight', subtitle: 'Team Cherry · 2017', steamAppId: 367520 },
  { id: 'g-hades', name: 'Hades', subtitle: 'Supergiant Games · 2020', steamAppId: 1145360 },
  { id: 'g-minecraft', name: 'Minecraft', subtitle: 'Mojang Studios · Sandbox', steamAppId: 1672970, wikiTitle: 'Minecraft' },
  { id: 'g-terraria', name: 'Terraria', subtitle: 'Re-Logic · 2011', steamAppId: 105600 },
  { id: 'g-deadlock', name: 'Deadlock', subtitle: 'Valve · Hero Shooter', steamAppId: 1422450 },
];

const CURATED_RU_MUSIC: readonly CuratedMusicSeed[] = [
  { id: 'm-kasta', artist: 'Каста', track: 'Сочиняй мечты', query: 'Каста Сочиняй мечты' },
  { id: 'm-kino', artist: 'Кино', track: 'Группа крови', query: 'Кино Группа крови', altQuery: 'Kino Gruppa krovi' },
  { id: 'm-kish', artist: 'Король и Шут', track: 'Кукла колдуна', query: 'Король и Шут Кукла колдуна' },
  { id: 'm-miyagi', artist: 'Miyagi & Эндшпиль', track: 'I Got Love', query: 'Miyagi I Got Love' },
  { id: 'm-skriptonit', artist: 'Скриптонит', track: 'Это любовь', query: 'Скриптонит Это любовь' },
  { id: 'm-pharaoh', artist: 'PHARAOH', track: 'Дико, например', query: 'PHARAOH Дико например' },
  { id: 'm-oxxxymiron', artist: 'Oxxxymiron', track: 'Город под подошвой', query: 'Oxxxymiron Город под подошвой' },
  { id: 'm-korzh', artist: 'Макс Корж', track: 'Малый повзрослел', query: 'Макс Корж Малый повзрослел' },
  { id: 'm-bi2', artist: 'Би-2', track: 'Полковнику никто не пишет', query: 'Би-2 Полковнику никто не пишет' },
  { id: 'm-splean', artist: 'Сплин', track: 'Выхода нет', query: 'Сплин Выхода нет' },
  { id: 'm-zemfira', artist: 'Земфира', track: 'Искала', query: 'Земфира Искала' },
  { id: 'm-basta', artist: 'Баста', track: 'Сансара', query: 'Баста Сансара' },
  { id: 'm-lsp', artist: 'ЛСП', track: 'Монетка', query: 'ЛСП Монетка' },
  { id: 'm-monetochka', artist: 'Монеточка', track: 'Каждый раз', query: 'Монеточка Каждый раз' },
  { id: 'm-tdd', artist: 'Три дня дождя', track: 'Отпускай', query: 'Три дня дождя Отпускай' },
  { id: 'm-noize', artist: 'Noize MC', track: 'Выдыхай', query: 'Noize MC Выдыхай' },
];

const CURATED_MOVIES: readonly CuratedMovieSeed[] = [
  { id: 'mv-interstellar', name: 'Интерстеллар', subtitle: 'Кристофер Нолан · 2014', query: 'Interstellar', imdbId: 'tt0816692' },
  { id: 'mv-inception', name: 'Начало', subtitle: 'Кристофер Нолан · 2010', query: 'Inception', imdbId: 'tt1375666' },
  { id: 'mv-matrix', name: 'Матрица', subtitle: 'Вачовски · 1999', query: 'The Matrix 1999', imdbId: 'tt0133093' },
  { id: 'mv-fightclub', name: 'Бойцовский клуб', subtitle: 'Дэвид Финчер · 1999', query: 'Fight Club', imdbId: 'tt0137523' },
  { id: 'mv-darkknight', name: 'Тёмный рыцарь', subtitle: 'Кристофер Нолан · 2008', query: 'The Dark Knight', imdbId: 'tt0468569' },
  { id: 'mv-pulpfiction', name: 'Криминальное чтиво', subtitle: 'Квентин Тарантино · 1994', query: 'Pulp Fiction', imdbId: 'tt0110912' },
  { id: 'mv-lotr', name: 'Властелин колец: Возвращение короля', subtitle: 'Питер Джексон · 2003', query: 'Return of the King', imdbId: 'tt0167260' },
  { id: 'mv-shawshank', name: 'Побег из Шоушенка', subtitle: 'Фрэнк Дарабонт · 1994', query: 'The Shawshank Redemption', imdbId: 'tt0111161' },
  { id: 'mv-greenmile', name: 'Зелёная миля', subtitle: 'Фрэнк Дарабонт · 1999', query: 'The Green Mile', imdbId: 'tt0120689' },
  { id: 'mv-forrest', name: 'Форрест Гамп', subtitle: 'Роберт Земекис · 1994', query: 'Forrest Gump', imdbId: 'tt0109830' },
  { id: 'mv-shutter', name: 'Остров проклятых', subtitle: 'Мартин Скорсезе · 2010', query: 'Shutter Island', imdbId: 'tt1130884' },
  { id: 'mv-wolf', name: 'Волк с Уолл-стрит', subtitle: 'Мартин Скорсезе · 2013', query: 'The Wolf of Wall Street', imdbId: 'tt0993846' },
  { id: 'mv-gentlemen', name: 'Джентльмены', subtitle: 'Гай Ричи · 2019', query: 'The Gentlemen 2019', imdbId: 'tt8367814' },
  { id: 'mv-brat', name: 'Брат', subtitle: 'Алексей Балабанов · 1997', query: 'Brother 1997', imdbId: 'tt0118767', country: 'RU', wikiTitle: 'Brother (1997 film)' },
  { id: 'mv-dune', name: 'Дюна', subtitle: 'Дени Вильнёв · 2021', query: 'Dune 2021', imdbId: 'tt1160419' },
  { id: 'mv-parasite', name: 'Паразиты', subtitle: 'Пон Чжун Хо · 2019', query: 'Parasite 2019', imdbId: 'tt6751668' },
];

const CURATED_ANIME: readonly CuratedAnimeSeed[] = [
  { id: 'an-aot', name: 'Атака титанов', subtitle: 'WIT Studio / MAPPA · 2013', anilistId: 16498 },
  { id: 'an-deathnote', name: 'Тетрадь смерти', subtitle: 'Madhouse · 2006', anilistId: 1535 },
  { id: 'an-fmab', name: 'Стальной алхимик: Братство', subtitle: 'Bones · 2009', anilistId: 5114 },
  { id: 'an-steins', name: 'Врата Штейна', subtitle: 'White Fox · 2011', anilistId: 9253 },
  { id: 'an-geass', name: 'Код Гиас', subtitle: 'Sunrise · 2006', anilistId: 1575 },
  { id: 'an-kny', name: 'Клинок, рассекающий демонов', subtitle: 'ufotable · 2019', anilistId: 101922 },
  { id: 'an-jjk', name: 'Магическая битва', subtitle: 'MAPPA · 2020', anilistId: 113415 },
  { id: 'an-csm', name: 'Человек-бензопила', subtitle: 'MAPPA · 2022', anilistId: 127230 },
  { id: 'an-berserk', name: 'Берсерк', subtitle: 'OLM · 1997', anilistId: 33 },
  { id: 'an-onepiece', name: 'Ван-Пис', subtitle: 'Toei Animation · 1999', anilistId: 21 },
  { id: 'an-naruto', name: 'Наруто', subtitle: 'Studio Pierrot · 2002', anilistId: 20 },
  { id: 'an-hxh', name: 'Хантер x Хантер', subtitle: 'Madhouse · 2011', anilistId: 11061 },
  { id: 'an-eva', name: 'Евангелион', subtitle: 'Gainax · 1995', anilistId: 30 },
  { id: 'an-edgerunners', name: 'Киберпанк: Бегущие по краю', subtitle: 'Trigger · 2022', anilistId: 120377 },
  { id: 'an-frieren', name: 'Провожающая в последний путь Фрирен', subtitle: 'Madhouse · 2023', anilistId: 154587 },
  { id: 'an-solo', name: 'Поднятие уровня в одиночку', subtitle: 'A-1 Pictures · 2024', anilistId: 151807 },
];

const CURATED_FOOD: readonly CuratedFoodSeed[] = [
  { id: 'fd-shawarma', name: 'Шаурма', subtitle: 'Стритфуд · Лаваш и соус', wikiTitle: 'Shawarma', commonsQuery: 'Shawarma wrap food' },
  { id: 'fd-pizza', name: 'Пицца Пепперони', subtitle: 'Италия · Классика', wikiTitle: 'Pepperoni', commonsQuery: 'Pepperoni pizza' },
  { id: 'fd-burger', name: 'Бургер с говядиной', subtitle: 'Гриль · Сочная котлета', wikiTitle: 'Cheeseburger', commonsQuery: 'Beef cheeseburger' },
  { id: 'fd-rolls', name: 'Роллы Филадельфия', subtitle: 'Япония · Лосось и сыр', wikiTitle: 'Philadelphia roll', commonsQuery: 'Philadelphia sushi roll' },
  { id: 'fd-khinkali', name: 'Хинкали', subtitle: 'Грузия · Бульон внутри', wikiTitle: 'Khinkali', commonsQuery: 'Khinkali Georgian dumplings' },
  { id: 'fd-ramen', name: 'Рамен', subtitle: 'Япония · Наваристый бульон', wikiTitle: 'Ramen', commonsQuery: 'Japanese ramen bowl' },
  { id: 'fd-pelmeni', name: 'Пельмени', subtitle: 'Домашняя классика', wikiTitle: 'Pelmeni', commonsQuery: 'Pelmeni dumplings' },
  { id: 'fd-plov', name: 'Плов', subtitle: 'Восток · Казан и зира', wikiTitle: 'Pilaf', commonsQuery: 'Uzbek plov pilaf' },
  { id: 'fd-fries', name: 'Картошка фри', subtitle: 'Хрустящий гарнир', wikiTitle: 'French fries', commonsQuery: 'French fries crispy' },
  { id: 'fd-wings', name: 'Крылышки BBQ', subtitle: 'Острые · Глазурь барбекю', wikiTitle: 'Buffalo wing', commonsQuery: 'Barbecue chicken wings' },
  { id: 'fd-taco', name: 'Тако', subtitle: 'Мексика · Кукурузная тортилья', wikiTitle: 'Taco', commonsQuery: 'Mexican street tacos' },
  { id: 'fd-khachapuri', name: 'Хачапури по-аджарски', subtitle: 'Грузия · Сыр и желток', wikiTitle: 'Khachapuri', commonsQuery: 'Adjarian khachapuri' },
  { id: 'fd-tomyum', name: 'Том Ям', subtitle: 'Таиланд · Остро-кислый суп', wikiTitle: 'Tom yum', commonsQuery: 'Tom yum soup shrimp' },
  { id: 'fd-cheburek', name: 'Чебурек', subtitle: 'Хрустящее тесто и мясо', wikiTitle: 'Chebureki', commonsQuery: 'Cheburek fried pastry' },
  { id: 'fd-pho', name: 'Фо Бо', subtitle: 'Вьетнам · Говяжий суп с лапшой', wikiTitle: 'Pho', commonsQuery: 'Vietnamese pho bo bowl' },
  { id: 'fd-ribeye', name: 'Стейк Рибай', subtitle: 'Гриль · Medium Rare', wikiTitle: 'Rib eye steak', commonsQuery: 'Grilled ribeye steak' },
];

const PACK_META_CATALOG: readonly Omit<BracketPackMeta, 'previewImages'>[] = [
  {
    id: 'games',
    title: 'Топ-16 Игр всех времён',
    shortTitle: 'Топ-16 Игр',
    description: 'От Ведьмака и Elden Ring до Dota 2, CS2, Portal 2 и Deadlock — обложки прямо из Steam.',
    count: CURATED_GAMES.length,
    aspect: '16:9',
    hasAudio: false,
    mediaKind: 'games',
    accent: '#ffdb4d',
  },
  {
    id: 'ru_music',
    title: 'Топ-16 Русских хитов',
    shortTitle: 'Русские хиты',
    description: '16 культовых треков с живыми обложками и 30-секундным аудио-превью прямо в карточках.',
    count: CURATED_RU_MUSIC.length,
    aspect: '1:1',
    hasAudio: true,
    mediaKind: 'music',
    accent: '#fb7185',
  },
  {
    id: 'movies',
    title: 'Топ-16 Культовых фильмов',
    shortTitle: 'Культовые фильмы',
    description: 'Интерстеллар, Матрица, Бойцовский клуб, Тёмный рыцарь, Брат, Дюна и другие шедевры кино.',
    count: CURATED_MOVIES.length,
    aspect: '2:3',
    hasAudio: false,
    mediaKind: 'movie',
    accent: '#38bdf8',
  },
  {
    id: 'anime',
    title: 'Топ-16 Аниме-легенд',
    shortTitle: 'Аниме-легенды',
    description: 'Атака титанов, Тетрадь смерти, Берсерк, Фрирен, Ван-Пис и Евангелион с постерами AniList.',
    count: CURATED_ANIME.length,
    aspect: '2:3',
    hasAudio: false,
    mediaKind: 'wiki',
    accent: '#a78bfa',
  },
  {
    id: 'food',
    title: 'Топ-16 Стритфуд и Еда',
    shortTitle: 'Стритфуд и Еда',
    description: 'Шаурма против Пиццы Пепперони, Хинкали против Рамена, Стейк Рибай против Том Яма.',
    count: CURATED_FOOD.length,
    aspect: '16:9',
    hasAudio: false,
    mediaKind: 'wiki',
    accent: '#34d399',
  },
];

interface CachedPackEntry {
  readonly contenders: BracketContender[];
  readonly cachedAtMs: number;
}

const packCache = new Map<BracketPackId, CachedPackEntry>();
const inFlightPackLoads = new Map<BracketPackId, Promise<BracketContender[]>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function steamHeaderUrl(appId: number): string {
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
}

function upgradeItunesArtwork(url: string | undefined): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http')) return undefined;
  return trimmed
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/\d+x\d+bb\./i, '/600x600bb.')
    .replace('100x100', '600x600');
}

async function fetchJsonWithTimeout<T>(url: string, init: RequestInit = {}, timeoutMs = MEDIA_FETCH_TIMEOUT_MS): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Timeout after ${timeoutMs}ms`));
  }, timeoutMs);
  timer.unref?.();

  try {
    const headers = new Headers(init.headers);
    if (!headers.has('user-agent')) headers.set('user-agent', USER_AGENT);
    if (!headers.has('accept')) headers.set('accept', 'application/json');
    const res = await fetch(url, { ...init, headers, signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url: string, init: RequestInit = {}, timeoutMs = MEDIA_FETCH_TIMEOUT_MS): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Timeout after ${timeoutMs}ms`));
  }, timeoutMs);
  timer.unref?.();

  try {
    const headers = new Headers(init.headers);
    if (!headers.has('user-agent')) headers.set('user-agent', USER_AGENT);
    const res = await fetch(url, { ...init, headers, signal: controller.signal });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function mapConcurrent<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function runner(): Promise<void> {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx]!, idx);
    }
  }

  const slots = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: slots }, () => runner()));
  return results;
}

export function shuffleContenders<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomBytes(2).readUInt16BE(0) % (i + 1);
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

// ── External Live Media Resolvers ──

interface ItunesSearchResponse {
  results?: Array<{
    trackId?: number;
    trackName?: string;
    artistName?: string;
    collectionName?: string;
    artworkUrl100?: string;
    previewUrl?: string;
    releaseDate?: string;
    primaryGenreName?: string;
  }>;
}

async function queryItunes(
  term: string,
  entity: 'song' | 'movie',
  limit: number,
  country: 'RU' | 'US',
): Promise<NonNullable<ItunesSearchResponse['results']>> {
  const qs = new URLSearchParams({
    term,
    entity,
    limit: String(limit),
    country,
  });
  const url = `https://itunes.apple.com/search?${qs.toString()}`;
  let data = await fetchJsonWithTimeout<ItunesSearchResponse>(url, {}, MEDIA_FETCH_TIMEOUT_MS);
  if (!data) {
    await new Promise((r) => setTimeout(r, 600));
    data = await fetchJsonWithTimeout<ItunesSearchResponse>(url, {}, MEDIA_FETCH_TIMEOUT_MS);
  }
  return Array.isArray(data?.results) ? data.results : [];
}

interface ImdbSuggestionResponse {
  d?: Array<{
    id?: string;
    l?: string;
    q?: string;
    qid?: string;
    s?: string;
    y?: number;
    i?: { imageUrl?: string };
  }>;
}

function optimizeAmazonPoster(url: string | undefined): string | undefined {
  if (!url || typeof url !== 'string' || !url.startsWith('https://')) return undefined;
  return url.replace(/\._V1_\.(jpg|jpeg|png)$/i, '._V1_UX600_.$1');
}

async function queryImdbSuggestions(query: string): Promise<NonNullable<ImdbSuggestionResponse['d']>> {
  const slug = encodeURIComponent(query.trim().toLowerCase().slice(0, 80));
  if (!slug) return [];
  const url = `https://v3.sg.media-imdb.com/suggestion/x/${slug}.json`;
  const data = await fetchJsonWithTimeout<ImdbSuggestionResponse>(url, {}, MEDIA_FETCH_TIMEOUT_MS);
  return Array.isArray(data?.d) ? data.d : [];
}

async function resolveMoviePoster(query: string, imdbId?: string, country: 'US' | 'RU' = 'US'): Promise<string | undefined> {
  if (imdbId) {
    const byId = await queryImdbSuggestions(imdbId);
    const exact = byId.find((x) => x.id === imdbId && x.i?.imageUrl) ?? byId.find((x) => Boolean(x.i?.imageUrl));
    const poster = optimizeAmazonPoster(exact?.i?.imageUrl);
    if (poster) return poster;
  }

  const byQuery = await queryImdbSuggestions(query);
  const hit = byQuery.find((x) => x.i?.imageUrl && (x.qid === 'movie' || x.q === 'feature')) ?? byQuery.find((x) => Boolean(x.i?.imageUrl));
  const imdbPoster = optimizeAmazonPoster(hit?.i?.imageUrl);
  if (imdbPoster) return imdbPoster;

  const itunesResults = await queryItunes(query, 'movie', 3, country);
  const best = itunesResults.find((r) => Boolean(r.artworkUrl100));
  return upgradeItunesArtwork(best?.artworkUrl100);
}

async function resolveItunesSong(query: string, altQuery?: string): Promise<{ imageUrl?: string; audioPreviewUrl?: string }> {
  const pickBest = (list: NonNullable<ItunesSearchResponse['results']>) => {
    const withAudio = list.find((r) => Boolean(r.previewUrl && r.artworkUrl100));
    return withAudio ?? list.find((r) => Boolean(r.artworkUrl100 || r.previewUrl)) ?? list[0];
  };

  let results = await queryItunes(query, 'song', 5, 'RU');
  let best = pickBest(results);

  if (!best || (!best.previewUrl && !best.artworkUrl100)) {
    await new Promise((r) => setTimeout(r, 250));
    results = await queryItunes(query, 'song', 5, 'US');
    best = pickBest(results);
  }
  if ((!best || !best.previewUrl || !best.artworkUrl100) && altQuery) {
    await new Promise((r) => setTimeout(r, 250));
    const altResults = await queryItunes(altQuery, 'song', 5, 'RU');
    const altBest = pickBest(altResults);
    if (altBest && (altBest.artworkUrl100 || altBest.previewUrl)) {
      best = altBest;
    }
  }
  if (!best?.artworkUrl100) {
    try {
      const dzQs = new URLSearchParams({ q: altQuery ?? query, limit: '2' });
      const dz = await fetchJsonWithTimeout<{ data?: Array<{ preview?: string; album?: { cover_big?: string; cover_medium?: string } }> }>(
        `https://api.deezer.com/search?${dzQs.toString()}`,
        {},
        MEDIA_FETCH_TIMEOUT_MS,
      );
      const hit = dz?.data?.find((d) => Boolean(d.album?.cover_big || d.album?.cover_medium));
      if (hit) {
        const dzImg = hit.album?.cover_big ?? hit.album?.cover_medium;
        const dzPreview = best?.previewUrl ?? hit.preview;
        return {
          ...(dzImg ? { imageUrl: dzImg } : {}),
          ...(dzPreview && dzPreview.startsWith('http') ? { audioPreviewUrl: dzPreview.replace(/^http:\/\//i, 'https://') } : {}),
        };
      }
    } catch {
      // Ignore Deezer fallback error
    }
  }

  const imageUrl = upgradeItunesArtwork(best?.artworkUrl100);
  const audioPreviewUrl =
    typeof best?.previewUrl === 'string' && best.previewUrl.startsWith('http')
      ? best.previewUrl.replace(/^http:\/\//i, 'https://')
      : undefined;

  return {
    ...(imageUrl ? { imageUrl } : {}),
    ...(audioPreviewUrl ? { audioPreviewUrl } : {}),
  };
}

interface WikiPageImagesResponse {
  query?: {
    normalized?: Array<{ from?: string; to?: string }>;
    redirects?: Array<{ from?: string; to?: string }>;
    pages?: Record<
      string,
      {
        title?: string;
        thumbnail?: { source?: string };
      }
    >;
  };
}

async function fetchWikipediaPageImagesBatch(titles: readonly string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (titles.length === 0) return map;

  const qs = new URLSearchParams({
    action: 'query',
    titles: titles.join('|'),
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '800',
    redirects: '1',
    format: 'json',
  });
  const url = `https://en.wikipedia.org/w/api.php?${qs.toString()}`;
  const data = await fetchJsonWithTimeout<WikiPageImagesResponse>(url, {}, MEDIA_FETCH_TIMEOUT_MS);
  const pages = data?.query?.pages;
  if (!pages) return map;

  const titleToImage = new Map<string, string>();
  for (const page of Object.values(pages)) {
    const src = page.thumbnail?.source;
    if (page.title && src && src.startsWith('https://')) {
      titleToImage.set(page.title.toLowerCase(), src);
    }
  }

  const aliasMap = new Map<string, string>();
  for (const norm of data?.query?.normalized ?? []) {
    if (norm.from && norm.to) aliasMap.set(norm.from.toLowerCase(), norm.to.toLowerCase());
  }
  for (const redir of data?.query?.redirects ?? []) {
    if (redir.from && redir.to) aliasMap.set(redir.from.toLowerCase(), redir.to.toLowerCase());
  }

  for (const rawTitle of titles) {
    let cursor = rawTitle.toLowerCase();
    for (let hop = 0; hop < 4; hop++) {
      const hit = titleToImage.get(cursor);
      if (hit) {
        map.set(rawTitle, hit);
        break;
      }
      const next = aliasMap.get(cursor);
      if (!next || next === cursor) break;
      cursor = next;
    }
  }

  return map;
}

interface CommonsSearchResponse {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        imageinfo?: Array<{
          thumburl?: string;
          url?: string;
          mime?: string;
          width?: number;
          height?: number;
        }>;
      }
    >;
  };
}

async function searchWikimediaCommonsImages(query: string, limit = 6): Promise<Array<{ title: string; imageUrl: string }>> {
  const qs = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${query} filetype:bitmap`,
    gsrlimit: String(limit),
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '800',
    format: 'json',
  });
  const url = `https://commons.wikimedia.org/w/api.php?${qs.toString()}`;
  const data = await fetchJsonWithTimeout<CommonsSearchResponse>(url, {}, MEDIA_FETCH_TIMEOUT_MS);
  const pages = data?.query?.pages;
  if (!pages) return [];

  const out: Array<{ title: string; imageUrl: string }> = [];
  for (const page of Object.values(pages)) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const mime = (info.mime ?? '').toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) continue;
    const imageUrl = (info.thumburl || info.url || '').trim();
    if (!imageUrl.startsWith('https://upload.wikimedia.org/')) continue;
    const rawTitle = (page.title ?? '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
    out.push({ title: rawTitle || query, imageUrl });
  }
  return out;
}

interface SteamStoreSearchResponse {
  items?: Array<{
    id?: number;
    name?: string;
    tiny_image?: string;
    price?: { final?: number; currency?: string };
  }>;
}

async function searchSteamGames(query: string, limit = 8): Promise<BracketMediaSearchItem[]> {
  const qs = new URLSearchParams({
    term: query,
    l: 'russian',
    cc: 'RU',
  });
  const url = `https://store.steampowered.com/api/storesearch/?${qs.toString()}`;
  const data = await fetchJsonWithTimeout<SteamStoreSearchResponse>(url, {}, MEDIA_FETCH_TIMEOUT_MS);
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.slice(0, limit).flatMap((item) => {
    if (!item.id || !item.name) return [];
    const entry: BracketMediaSearchItem = {
      id: `steam-${item.id}`,
      name: item.name.trim(),
      subtitle: 'Steam',
      imageUrl: steamHeaderUrl(item.id),
      aspect: '16:9',
      source: 'Steam',
    };
    return [entry];
  });
}

interface AniListBatchResponse {
  data?: {
    Page?: {
      media?: Array<{
        id?: number;
        coverImage?: { extraLarge?: string | null; large?: string | null } | null;
      }>;
    };
  };
}

async function fetchAniListCoversBatch(ids: readonly number[]): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  if (ids.length === 0) return map;

  const query = `query ($ids: [Int]) {
    Page(page: 1, perPage: 25) {
      media(id_in: $ids, type: ANIME) {
        id
        coverImage {
          extraLarge
          large
        }
      }
    }
  }`;

  const data = await fetchJsonWithTimeout<AniListBatchResponse>(
    'https://graphql.anilist.co',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables: { ids } }),
    },
    MEDIA_FETCH_TIMEOUT_MS,
  );

  for (const media of data?.data?.Page?.media ?? []) {
    const cover = media.coverImage?.extraLarge || media.coverImage?.large || '';
    if (typeof media.id === 'number' && cover.startsWith('https://')) {
      map.set(media.id, cover);
    }
  }
  return map;
}

async function fetchSingleMediaCover(
  query: string,
  kind: BracketMediaKind,
): Promise<{ imageUrl?: string; audioPreviewUrl?: string }> {
  if (kind === 'games') {
    const hits = await searchSteamGames(query, 2);
    if (hits[0]?.imageUrl) return { imageUrl: hits[0].imageUrl };
    const wiki = await searchWikimediaCommonsImages(query, 2);
    if (wiki[0]?.imageUrl) return { imageUrl: wiki[0].imageUrl };
    return {};
  }

  if (kind === 'music') {
    return resolveItunesSong(query);
  }

  if (kind === 'movie') {
    const poster = await resolveMoviePoster(query, undefined, 'US');
    if (poster) return { imageUrl: poster };
    const wiki = await searchWikimediaCommonsImages(`${query} film`, 2);
    if (wiki[0]?.imageUrl) return { imageUrl: wiki[0].imageUrl };
    return {};
  }

  // wiki: try Wikipedia search + pageimages first, then Wikimedia Commons search
  const wpSearchQs = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: query,
    gsrlimit: '3',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '800',
    format: 'json',
  });
  const wpData = await fetchJsonWithTimeout<WikiPageImagesResponse>(
    `https://en.wikipedia.org/w/api.php?${wpSearchQs.toString()}`,
    {},
    MEDIA_FETCH_TIMEOUT_MS,
  );
  if (wpData?.query?.pages) {
    for (const p of Object.values(wpData.query.pages)) {
      const src = p.thumbnail?.source;
      if (src && src.startsWith('https://')) {
        return { imageUrl: src };
      }
    }
  }

  const ruWpData = await fetchJsonWithTimeout<WikiPageImagesResponse>(
    `https://ru.wikipedia.org/w/api.php?${wpSearchQs.toString()}`,
    {},
    MEDIA_FETCH_TIMEOUT_MS,
  );
  if (ruWpData?.query?.pages) {
    for (const p of Object.values(ruWpData.query.pages)) {
      const src = p.thumbnail?.source;
      if (src && src.startsWith('https://')) {
        return { imageUrl: src };
      }
    }
  }

  const commons = await searchWikimediaCommonsImages(query, 3);
  if (commons[0]?.imageUrl) return { imageUrl: commons[0].imageUrl };
  return {};
}

// ── Pack Resolvers with 6h Cache ──

async function buildPackContenders(packId: Exclude<BracketPackId, 'custom'>): Promise<BracketContender[]> {
  if (packId === 'games') {
    return CURATED_GAMES.map((g) => ({
      id: g.id,
      name: g.name,
      subtitle: g.subtitle,
      ...(g.steamAppId ? { imageUrl: steamHeaderUrl(g.steamAppId) } : {}),
      aspect: '16:9',
    }));
  }

  if (packId === 'ru_music') {
    return mapConcurrent(CURATED_RU_MUSIC, 2, async (item) => {
      const resolved = await resolveItunesSong(item.query, item.altQuery);
      return {
        id: item.id,
        name: item.track,
        subtitle: item.artist,
        ...(resolved.imageUrl ? { imageUrl: resolved.imageUrl } : {}),
        ...(resolved.audioPreviewUrl ? { audioPreviewUrl: resolved.audioPreviewUrl } : {}),
        aspect: '1:1',
      };
    });
  }

  if (packId === 'movies') {
    const wikiFallbackTitles = CURATED_MOVIES.flatMap((m) => (m.wikiTitle ? [m.wikiTitle] : []));
    const wikiMapPromise = fetchWikipediaPageImagesBatch(wikiFallbackTitles);
    const resolvedList = await mapConcurrent(CURATED_MOVIES, 6, async (item) => {
      const poster = await resolveMoviePoster(item.query, item.imdbId, item.country ?? 'US');
      return { item, poster };
    });
    const wikiMap = await wikiMapPromise;

    return resolvedList.map(({ item, poster }) => {
      const img = poster || (item.wikiTitle ? wikiMap.get(item.wikiTitle) : undefined);
      return {
        id: item.id,
        name: item.name,
        subtitle: item.subtitle,
        ...(img ? { imageUrl: img } : {}),
        aspect: '2:3',
      };
    });
  }

  if (packId === 'anime') {
    const ids = CURATED_ANIME.map((a) => a.anilistId);
    const covers = await fetchAniListCoversBatch(ids);
    return CURATED_ANIME.map((item) => {
      const img = covers.get(item.anilistId);
      return {
        id: item.id,
        name: item.name,
        subtitle: item.subtitle,
        ...(img ? { imageUrl: img } : {}),
        aspect: '2:3',
      };
    });
  }

  // food: batch Wikipedia pageimages + Wikimedia Commons fallback for any missing
  const wikiImages = await fetchWikipediaPageImagesBatch(CURATED_FOOD.map((f) => f.wikiTitle));
  return mapConcurrent(CURATED_FOOD, 4, async (item) => {
    let imageUrl = wikiImages.get(item.wikiTitle);
    if (!imageUrl) {
      const commons = await searchWikimediaCommonsImages(item.commonsQuery, 3);
      imageUrl = commons[0]?.imageUrl;
    }
    return {
      id: item.id,
      name: item.name,
      subtitle: item.subtitle,
      ...(imageUrl ? { imageUrl } : {}),
      aspect: '16:9',
    };
  });
}

async function loadCachedPack(packId: Exclude<BracketPackId, 'custom'>): Promise<BracketContender[]> {
  const now = Date.now();
  const cached = packCache.get(packId);
  if (cached && now - cached.cachedAtMs < PACK_CACHE_TTL_MS) {
    return cached.contenders;
  }

  const pending = inFlightPackLoads.get(packId);
  if (pending) return pending;

  const loader = buildPackContenders(packId)
    .then((contenders) => {
      packCache.set(packId, { contenders, cachedAtMs: Date.now() });
      return contenders;
    })
    .finally(() => {
      inFlightPackLoads.delete(packId);
    });

  inFlightPackLoads.set(packId, loader);
  return loader;
}

export function listBracketPacksMeta(): BracketPackMeta[] {
  return PACK_META_CATALOG.map((meta) => {
    const cached = packCache.get(meta.id);
    let previewImages: string[] = [];
    if (cached) {
      previewImages = cached.contenders
        .map((c) => c.imageUrl)
        .filter((u): u is string => Boolean(u))
        .slice(0, 4);
    } else if (meta.id === 'games') {
      previewImages = CURATED_GAMES.slice(0, 4)
        .map((g) => (g.steamAppId ? steamHeaderUrl(g.steamAppId) : ''))
        .filter(Boolean);
    }
    return {
      ...meta,
      previewImages,
    };
  });
}

export function isValidCuratedPackId(raw: string): raw is Exclude<BracketPackId, 'custom'> {
  return raw === 'games' || raw === 'ru_music' || raw === 'movies' || raw === 'anime' || raw === 'food';
}

export async function resolveBracketPack(
  packId: Exclude<BracketPackId, 'custom'>,
  size: 8 | 16 = 16,
): Promise<BracketPackResolved> {
  const meta = PACK_META_CATALOG.find((p) => p.id === packId)!;
  const all = await loadCachedPack(packId);
  const shuffled = shuffleContenders(all).slice(0, size);

  return {
    id: meta.id,
    title: size === 8 ? meta.title.replace('Топ-16', 'Топ-8') : meta.title,
    description: meta.description,
    aspect: meta.aspect,
    hasAudio: meta.hasAudio,
    contenders: shuffled,
  };
}

export async function searchBracketMedia(
  rawQuery: string,
  kind: BracketMediaKind = 'wiki',
): Promise<BracketMediaSearchItem[]> {
  const query = rawQuery.trim().slice(0, 120);
  if (query.length < 2) return [];

  if (kind === 'games') {
    return searchSteamGames(query, 10);
  }

  if (kind === 'music') {
    let list = await queryItunes(query, 'song', 10, 'RU');
    if (list.length === 0) {
      list = await queryItunes(query, 'song', 10, 'US');
    }
    return list.flatMap((item, idx) => {
      const name = item.trackName?.trim();
      if (!name) return [];
      const imageUrl = upgradeItunesArtwork(item.artworkUrl100);
      const audioPreviewUrl =
        typeof item.previewUrl === 'string' && item.previewUrl.startsWith('http')
          ? item.previewUrl.replace(/^http:\/\//i, 'https://')
          : undefined;
      const entry: BracketMediaSearchItem = {
        id: `itunes-song-${item.trackId ?? idx}`,
        name,
        ...(item.artistName ? { subtitle: item.artistName.trim() } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        ...(audioPreviewUrl ? { audioPreviewUrl } : {}),
        aspect: '1:1',
        source: 'iTunes',
      };
      return [entry];
    });
  }

  if (kind === 'movie') {
    const imdbList = await queryImdbSuggestions(query);
    const imdbItems: BracketMediaSearchItem[] = imdbList.slice(0, 10).flatMap((item, idx) => {
      const name = item.l?.trim();
      if (!name) return [];
      const imageUrl = optimizeAmazonPoster(item.i?.imageUrl);
      const subParts = [item.s?.trim(), item.y ? String(item.y) : ''].filter(Boolean);
      const entry: BracketMediaSearchItem = {
        id: `imdb-${item.id ?? idx}`,
        name,
        ...(subParts.length > 0 ? { subtitle: subParts.join(' · ') } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        aspect: '2:3',
        source: 'IMDb',
      };
      return [entry];
    });
    if (imdbItems.length > 0) return imdbItems;

    let list = await queryItunes(query, 'movie', 10, 'US');
    if (list.length === 0) {
      list = await queryItunes(query, 'movie', 10, 'RU');
    }
    return list.flatMap((item, idx) => {
      const name = item.trackName?.trim();
      if (!name) return [];
      const imageUrl = upgradeItunesArtwork(item.artworkUrl100);
      const year = item.releaseDate ? item.releaseDate.slice(0, 4) : '';
      const subParts = [item.artistName?.trim(), year].filter(Boolean);
      const entry: BracketMediaSearchItem = {
        id: `itunes-movie-${item.trackId ?? idx}`,
        name,
        ...(subParts.length > 0 ? { subtitle: subParts.join(' · ') } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        aspect: '2:3',
        source: 'iTunes',
      };
      return [entry];
    });
  }

  // wiki: Wikimedia Commons search
  const commons = await searchWikimediaCommonsImages(query, 10);
  return commons.map((item, idx) => ({
    id: `wiki-${idx}-${randomBytes(2).toString('hex')}`,
    name: item.title.slice(0, 80),
    subtitle: 'Wikimedia Commons',
    imageUrl: item.imageUrl,
    aspect: '16:9',
    source: 'Wikimedia',
  }));
}

// ── Gemini Helium AI Pack Generator ──

interface AiDraftContender {
  name: string;
  subtitle?: string;
  searchQuery: string;
}

interface AiDraftPack {
  title: string;
  mediaKind: BracketMediaKind;
  contenders: AiDraftContender[];
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

function parseAiDraftPack(raw: unknown, topic: string, size: 8 | 16): AiDraftPack | null {
  if (!isRecord(raw)) return null;
  const rawList = raw['contenders'];
  if (!Array.isArray(rawList)) return null;

  const rawKind = typeof raw['mediaKind'] === 'string' ? raw['mediaKind'].trim().toLowerCase() : 'wiki';
  const mediaKind: BracketMediaKind =
    rawKind === 'games' || rawKind === 'music' || rawKind === 'movie' || rawKind === 'wiki' ? rawKind : 'wiki';

  const title =
    typeof raw['title'] === 'string' && raw['title'].trim().length >= 2
      ? raw['title'].trim().slice(0, 84)
      : `Турнир: ${topic.slice(0, 68)}`;

  const seen = new Set<string>();
  const contenders: AiDraftContender[] = [];
  for (const entry of rawList) {
    if (!isRecord(entry)) continue;
    const name = typeof entry['name'] === 'string' ? entry['name'].trim().slice(0, 72) : '';
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const subtitle =
      typeof entry['subtitle'] === 'string' && entry['subtitle'].trim()
        ? entry['subtitle'].trim().slice(0, 72)
        : undefined;
    const searchQuery =
      typeof entry['searchQuery'] === 'string' && entry['searchQuery'].trim()
        ? entry['searchQuery'].trim().slice(0, 96)
        : name;

    contenders.push({
      name,
      ...(subtitle ? { subtitle } : {}),
      searchQuery,
    });
    if (contenders.length >= size) break;
  }

  if (contenders.length < Math.min(size, 6)) return null;
  return { title, mediaKind, contenders };
}

function buildAiPackPrompt(topic: string, size: 8 | 16): string {
  return [
    `Составь турнирную сетку из ровно ${size} культовых и РАЗНЫХ участников по теме: "${topic}".`,
    'Верни СТРОГО валидный JSON-объект без лишнего текста, без markdown-обёртки, без эмодзи:',
    '{',
    '  "title": "Короткое яркое название турнира на русском (до 60 символов)",',
    '  "mediaKind": "games | music | movie | wiki",',
    '  "contenders": [',
    '    { "name": "Название участника", "subtitle": "Короткая подпись (автор / год / игра / жанр)", "searchQuery": "Точный поисковый запрос для обложки (на английском для фильмов/игр/вики, артист + трек для music)" }',
    '  ]',
    '}',
    'Правила:',
    `- Ровно ${size} уникальных участников без дублей.`,
    '- mediaKind = "games" для видеоигр, "music" для песен/треков, "movie" для фильмов, "wiki" для персонажей, боссов, мультиков, еды, мемов, сериалов и всего остального.',
    '- Никаких Unicode-эмодзи в строках.',
  ].join('\n');
}

async function tryGeminiAiPack(topic: string, size: 8 | 16): Promise<{ draft: AiDraftPack; model: string } | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;

  const prompt = buildAiPackPrompt(topic, size);
  const models = getGeminiModelCascade();

  for (const model of models) {
    const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.65,
        responseMimeType: 'application/json',
      },
    };
    const data = await fetchJsonWithTimeout<Record<string, unknown>>(
      url,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
      AI_GEMINI_TIMEOUT_MS,
    );
    if (!data) continue;

    const candidates = data['candidates'];
    const first = Array.isArray(candidates) ? candidates[0] : null;
    const content = isRecord(first) ? first['content'] : null;
    const parts = isRecord(content) ? content['parts'] : null;
    const text =
      Array.isArray(parts) && isRecord(parts[0]) && typeof parts[0]['text'] === 'string' ? parts[0]['text'] : '';
    const parsed = parseAiDraftPack(extractJsonObject(text), topic, size);
    if (parsed) return { draft: parsed, model };
  }

  return null;
}

async function tryGroqAiPack(topic: string, size: 8 | 16): Promise<{ draft: AiDraftPack; model: string } | null> {
  const apiKey = getGroqApiKey();
  if (!apiKey) return null;

  const data = await fetchJsonWithTimeout<Record<string, unknown>>(
    GROQ_ENDPOINT,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.65,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You output strict JSON tournament brackets with no emojis.' },
          { role: 'user', content: buildAiPackPrompt(topic, size) },
        ],
      }),
    },
    AI_GROQ_TIMEOUT_MS,
  );
  if (!data) return null;

  const choices = data['choices'];
  const first = Array.isArray(choices) ? choices[0] : null;
  const msg = isRecord(first) ? first['message'] : null;
  const text = isRecord(msg) && typeof msg['content'] === 'string' ? msg['content'] : '';
  const parsed = parseAiDraftPack(extractJsonObject(text), topic, size);
  return parsed ? { draft: parsed, model: GROQ_MODEL } : null;
}

async function tryPollinationsAiPack(topic: string, size: 8 | 16): Promise<{ draft: AiDraftPack; model: string } | null> {
  const text = await fetchTextWithTimeout(
    POLLINATIONS_ENDPOINT,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: 'Return ONLY valid JSON object, no markdown, no emojis.' },
          { role: 'user', content: buildAiPackPrompt(topic, size) },
        ],
        model: 'openai',
        jsonMode: true,
      }),
    },
    AI_POLLINATIONS_TIMEOUT_MS,
  );
  if (!text) return null;
  const parsed = parseAiDraftPack(extractJsonObject(text), topic, size);
  return parsed ? { draft: parsed, model: 'pollinations' } : null;
}

function buildDeterministicFallbackPack(topic: string, size: 8 | 16): AiDraftPack {
  const lower = topic.toLowerCase();

  if (/(босс|boss|souls|elden|dark souls|секиро|ведьмак|игр|game|шутер|рпг)/i.test(lower)) {
    const bosses: AiDraftContender[] = [
      { name: 'Маления, Клинок Микеллы', subtitle: 'Elden Ring', searchQuery: 'Elden Ring' },
      { name: 'Иссин Асина, Мастер меча', subtitle: 'Sekiro: Shadows Die Twice', searchQuery: 'Sekiro' },
      { name: 'Радан, Бич Звёзд', subtitle: 'Elden Ring', searchQuery: 'Elden Ring Shadow of the Erdtree' },
      { name: 'Безымянный Король', subtitle: 'Dark Souls III', searchQuery: 'Dark Souls III' },
      { name: 'Арториас Путник Бездны', subtitle: 'Dark Souls', searchQuery: 'Dark Souls Remastered' },
      { name: 'Детлафф ван дер Эретайн', subtitle: 'The Witcher 3: Blood and Wine', searchQuery: 'The Witcher 3' },
      { name: 'GLaDOS', subtitle: 'Portal 2', searchQuery: 'Portal 2' },
      { name: 'Сефирот', subtitle: 'Final Fantasy VII', searchQuery: 'Final Fantasy VII Remake' },
      { name: 'Вергилий', subtitle: 'Devil May Cry 5', searchQuery: 'Devil May Cry 5' },
      { name: 'Рафаил', subtitle: "Baldur's Gate 3", searchQuery: "Baldur's Gate 3" },
      { name: 'Санс', subtitle: 'Undertale', searchQuery: 'Undertale' },
      { name: 'Аид', subtitle: 'Hades', searchQuery: 'Hades' },
      { name: 'Сияние', subtitle: 'Hollow Knight', searchQuery: 'Hollow Knight' },
      { name: 'Кибердемон', subtitle: 'DOOM Eternal', searchQuery: 'DOOM Eternal' },
      { name: 'Адам Смэшер', subtitle: 'Cyberpunk 2077', searchQuery: 'Cyberpunk 2077' },
      { name: 'Лич-Король Артас', subtitle: 'World of Warcraft', searchQuery: 'Warcraft III' },
    ];
    return {
      title: topic.slice(0, 64),
      mediaKind: 'games',
      contenders: bosses.slice(0, size),
    };
  }

  if (/(мульт|cartoon|детств|дисне|pixar|пиксар|шрек)/i.test(lower)) {
    const cartoons: AiDraftContender[] = [
      { name: 'Шрек', subtitle: 'DreamWorks · 2001', searchQuery: 'Shrek' },
      { name: 'Гравити Фолз', subtitle: 'Disney · 2012', searchQuery: 'Gravity Falls' },
      { name: 'Аватар: Легенда об Аанге', subtitle: 'Nickelodeon · 2005', searchQuery: 'Avatar The Last Airbender' },
      { name: 'Король Лев', subtitle: 'Disney · 1994', searchQuery: 'The Lion King' },
      { name: 'ВАЛЛ-И', subtitle: 'Pixar · 2008', searchQuery: 'WALL-E' },
      { name: 'Рататуй', subtitle: 'Pixar · 2007', searchQuery: 'Ratatouille' },
      { name: 'Как приручить дракона', subtitle: 'DreamWorks · 2010', searchQuery: 'How to Train Your Dragon' },
      { name: 'Кунг-фу Панда', subtitle: 'DreamWorks · 2008', searchQuery: 'Kung Fu Panda' },
      { name: 'Губка Боб Квадратные Штаны', subtitle: 'Nickelodeon · 1999', searchQuery: 'SpongeBob SquarePants' },
      { name: 'Том и Джерри', subtitle: 'MGM · Классика', searchQuery: 'Tom and Jerry' },
      { name: 'Смешарики', subtitle: 'Петербург · 2004', searchQuery: 'Kikoriki' },
      { name: 'Время приключений', subtitle: 'Cartoon Network · 2010', searchQuery: 'Adventure Time' },
      { name: 'Тачки', subtitle: 'Pixar · 2006', searchQuery: 'Cars 2006' },
      { name: 'Корпорация монстров', subtitle: 'Pixar · 2001', searchQuery: 'Monsters Inc' },
      { name: 'Суперсемейка', subtitle: 'Pixar · 2004', searchQuery: 'The Incredibles' },
      { name: 'Скуби-Ду', subtitle: 'Hanna-Barbera · Классика', searchQuery: 'Scooby-Doo' },
    ];
    return {
      title: topic.slice(0, 64),
      mediaKind: 'movie',
      contenders: cartoons.slice(0, size),
    };
  }

  if (/(трек|песн|музык|рэп|рок|хит|song|music)/i.test(lower)) {
    return {
      title: topic.slice(0, 64),
      mediaKind: 'music',
      contenders: CURATED_RU_MUSIC.slice(0, size).map((m) => ({
        name: m.track,
        subtitle: m.artist,
        searchQuery: m.query,
      })),
    };
  }

  // Generic versatile fallback from curated cross-category legends
  const genericPool: AiDraftContender[] = CURATED_GAMES.slice(0, 8)
    .map((g) => ({ name: g.name, subtitle: g.subtitle, searchQuery: g.name }))
    .concat(CURATED_MOVIES.slice(0, 8).map((m) => ({ name: m.name, subtitle: m.subtitle, searchQuery: m.query })));

  return {
    title: topic.slice(0, 64),
    mediaKind: 'wiki',
    contenders: genericPool.slice(0, size),
  };
}

export async function generateAiBracketPack(
  rawTopic: string,
  size: 8 | 16 = 8,
): Promise<BracketPackResolved> {
  const topic = rawTopic.trim().slice(0, 120);
  if (!topic) {
    return resolveBracketPack('games', size);
  }

  let draft: AiDraftPack | null = null;
  let provider = 'fallback';
  let model = 'deterministic';

  const geminiHit = await tryGeminiAiPack(topic, size);
  if (geminiHit) {
    draft = geminiHit.draft;
    provider = 'gemini';
    model = geminiHit.model;
  } else {
    const groqHit = await tryGroqAiPack(topic, size);
    if (groqHit) {
      draft = groqHit.draft;
      provider = 'groq';
      model = groqHit.model;
    } else {
      const pollHit = await tryPollinationsAiPack(topic, size);
      if (pollHit) {
        draft = pollHit.draft;
        provider = 'pollinations';
        model = pollHit.model;
      }
    }
  }

  if (!draft) {
    draft = buildDeterministicFallbackPack(topic, size);
  }

  // Ensure exact power-of-2 count (8 or 16)
  while (draft.contenders.length < size) {
    const idx = draft.contenders.length + 1;
    draft.contenders.push({
      name: `${topic.slice(0, 32)} #${idx}`,
      subtitle: 'Участник сетки',
      searchQuery: topic,
    });
  }
  const trimmedDrafts = draft.contenders.slice(0, size);
  const aspect: BracketAspect =
    draft.mediaKind === 'music' ? '1:1' : draft.mediaKind === 'movie' ? '2:3' : '16:9';

  const enriched = await mapConcurrent(trimmedDrafts, 4, async (item, idx) => {
    const media = await fetchSingleMediaCover(item.searchQuery, draft.mediaKind);
    const contender: BracketContender = {
      id: `ai-${idx + 1}-${randomBytes(2).toString('hex')}`,
      name: item.name,
      ...(item.subtitle ? { subtitle: item.subtitle } : {}),
      ...(media.imageUrl ? { imageUrl: media.imageUrl } : {}),
      ...(media.audioPreviewUrl ? { audioPreviewUrl: media.audioPreviewUrl } : {}),
      aspect,
    };
    return contender;
  });

  const hasAudio = enriched.some((c) => Boolean(c.audioPreviewUrl));

  return {
    id: 'custom',
    title: draft.title,
    description: `Сетка собрана ИИ по теме «${topic}» (${size} участников).`,
    aspect,
    hasAudio,
    contenders: shuffleContenders(enriched),
    provider,
    model,
  };
}

// ── Knockout Tournament Bracket Math ──

export function normalizeBracketSize(count: number): 4 | 8 | 16 | 32 {
  if (count >= 32) return 32;
  if (count >= 16) return 16;
  if (count >= 8) return 8;
  return 4;
}

export function getRoundLabel(matchesInRound: number): string {
  if (matchesInRound <= 1) return 'Финал';
  if (matchesInRound === 2) return '1/2 финала';
  if (matchesInRound === 4) return '1/4 финала';
  if (matchesInRound === 8) return '1/8 финала';
  return `1/${matchesInRound} финала`;
}

export function buildBracketRounds(rawContenders: readonly BracketContender[]): BracketRound[] {
  const size = normalizeBracketSize(rawContenders.length);
  const padded: BracketContender[] = rawContenders.slice(0, size).map((c, idx) => ({
    ...c,
    id: c.id || `c-${idx + 1}`,
  }));

  while (padded.length < size) {
    const n = padded.length + 1;
    padded.push({
      id: `pad-${n}`,
      name: `Участник #${n}`,
      aspect: padded[0]?.aspect ?? '16:9',
    });
  }

  const totalRounds = Math.round(Math.log2(size));
  const rounds: BracketRound[] = [];

  for (let r = 0; r < totalRounds; r++) {
    const matchCount = size / Math.pow(2, r + 1);
    const matches: BracketMatch[] = [];
    for (let m = 0; m < matchCount; m++) {
      matches.push({
        id: `r${r}m${m}`,
        roundIndex: r,
        matchIndex: m,
        a: r === 0 ? (padded[m * 2] ?? null) : null,
        b: r === 0 ? (padded[m * 2 + 1] ?? null) : null,
        winnerId: null,
        votesA: 0,
        votesB: 0,
      });
    }
    rounds.push({
      roundIndex: r,
      label: getRoundLabel(matchCount),
      matches,
    });
  }

  return rounds;
}

function findNextOpenMatch(rounds: readonly BracketRound[]): { roundIndex: number; matchIndex: number } | null {
  for (let r = 0; r < rounds.length; r++) {
    const round = rounds[r]!;
    for (let m = 0; m < round.matches.length; m++) {
      const match = round.matches[m]!;
      if (!match.winnerId && match.a && match.b) {
        return { roundIndex: r, matchIndex: m };
      }
    }
  }
  return null;
}

function extractPodium(rounds: readonly BracketRound[]): {
  champion: BracketContender | null;
  runnerUp: BracketContender | null;
  semifinalists: BracketContender[];
} {
  const finalRound = rounds[rounds.length - 1];
  const finalMatch = finalRound?.matches[0];
  if (!finalMatch || !finalMatch.winnerId || !finalMatch.a || !finalMatch.b) {
    return { champion: null, runnerUp: null, semifinalists: [] };
  }

  const champion = finalMatch.winnerId === finalMatch.a.id ? finalMatch.a : finalMatch.b;
  const runnerUp = finalMatch.winnerId === finalMatch.a.id ? finalMatch.b : finalMatch.a;
  const semifinalists: BracketContender[] = [];

  const semiRound = rounds[rounds.length - 2];
  if (semiRound) {
    for (const sm of semiRound.matches) {
      if (!sm.winnerId || !sm.a || !sm.b) continue;
      const loser = sm.winnerId === sm.a.id ? sm.b : sm.a;
      if (loser.id !== champion.id && loser.id !== runnerUp.id) {
        semifinalists.push(loser);
      }
    }
  }

  return { champion, runnerUp, semifinalists };
}

// ── Live Multiplayer Room Manager (SSE, max 200 rooms, 2h TTL) ──

interface InternalBracketPlayer {
  playerId: string;
  name: string;
  connectedCount: number;
  joinedAtMs: number;
}

interface InternalBracketRoom {
  code: string;
  version: number;
  title: string;
  packId: BracketPackId;
  size: number;
  aspect: BracketAspect;
  phase: 'playing' | 'finished';
  hostId: string | null;
  initialContenders: BracketContender[];
  players: Map<string, InternalBracketPlayer>;
  rounds: BracketRound[];
  currentRoundIndex: number;
  currentMatchIndex: number;
  currentVotes: Map<string, 'a' | 'b'>;
  lastTiebreakNote: string | null;
  clients: Set<BracketSseClient>;
  createdAtMs: number;
  updatedAtMs: number;
}

export function sanitizeBracketRoomCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!ROOM_CODE_RE.test(cleaned)) return null;
  return cleaned;
}

export function generateBracketRoomCode(): string {
  const bytes = randomBytes(4);
  let tail = '';
  for (let i = 0; i < 4; i++) {
    tail += ROOM_CODE_ALPHABET[bytes[i]! % ROOM_CODE_ALPHABET.length]!;
  }
  return `BRK-${tail}`;
}

export function formatBracketSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function cleanPlayerName(raw: string | undefined): string {
  const s = (raw ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24);
  return s || 'Игрок';
}

export interface CreateBracketRoomInput {
  title: string;
  packId: BracketPackId;
  aspect: BracketAspect;
  contenders: BracketContender[];
  hostPlayerId?: string;
  hostName?: string;
}

export interface RestartBracketRoomInput {
  reshuffle?: boolean;
  title?: string;
  packId?: BracketPackId;
  aspect?: BracketAspect;
  contenders?: BracketContender[];
}

export class BracketRoomManager {
  private readonly rooms = new Map<string, InternalBracketRoom>();
  private readonly gcInterval: ReturnType<typeof setInterval>;

  constructor() {
    this.gcInterval = setInterval(() => this.evictStaleRooms(), 5 * 60_000);
    this.gcInterval.unref?.();
  }

  destroy(): void {
    clearInterval(this.gcInterval);
    for (const room of this.rooms.values()) {
      for (const client of [...room.clients]) {
        client.close();
      }
      room.clients.clear();
    }
    this.rooms.clear();
  }

  createRoom(input: CreateBracketRoomInput): BracketRoomState {
    this.evictStaleRooms();
    let code = generateBracketRoomCode();
    while (this.rooms.has(code)) {
      code = generateBracketRoomCode();
    }

    const size = normalizeBracketSize(input.contenders.length);
    const trimmed = input.contenders.slice(0, size);
    const rounds = buildBracketRounds(trimmed);
    const now = Date.now();
    const players = new Map<string, InternalBracketPlayer>();
    let hostId: string | null = null;

    if (input.hostPlayerId && input.hostPlayerId.trim()) {
      const pid = input.hostPlayerId.trim().slice(0, 48);
      hostId = pid;
      players.set(pid, {
        playerId: pid,
        name: cleanPlayerName(input.hostName),
        connectedCount: 0,
        joinedAtMs: now,
      });
    }

    const room: InternalBracketRoom = {
      code,
      version: 1,
      title: input.title.trim().slice(0, 96) || 'Турнир Giga Bracket',
      packId: input.packId,
      size,
      aspect: input.aspect,
      phase: 'playing',
      hostId,
      initialContenders: trimmed,
      players,
      rounds,
      currentRoundIndex: 0,
      currentMatchIndex: 0,
      currentVotes: new Map(),
      lastTiebreakNote: null,
      clients: new Set(),
      createdAtMs: now,
      updatedAtMs: now,
    };

    this.rooms.set(code, room);
    return this.toPublicState(room);
  }

  getRoomState(rawCode: string): BracketRoomState | null {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return null;
    const room = this.rooms.get(code);
    if (!room) return null;
    room.updatedAtMs = Date.now();
    return this.toPublicState(room);
  }

  joinRoom(rawCode: string, rawPlayerId: string, rawName?: string): BracketRoomOpResult {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return { ok: false, status: 404, error: 'Некорректный код комнаты.' };
    const room = this.rooms.get(code);
    if (!room) return { ok: false, status: 404, error: 'Комната не найдена или истекла.' };

    const playerId = rawPlayerId.trim().slice(0, 48);
    if (!playerId) return { ok: false, status: 400, error: 'Отсутствует playerId.' };

    const existing = room.players.get(playerId);
    if (existing) {
      if (rawName && rawName.trim()) {
        existing.name = cleanPlayerName(rawName);
      }
    } else {
      if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
        return { ok: false, status: 409, error: 'В комнате достигнут лимит участников.' };
      }
      room.players.set(playerId, {
        playerId,
        name: cleanPlayerName(rawName),
        connectedCount: 0,
        joinedAtMs: Date.now(),
      });
    }

    if (!room.hostId || !room.players.has(room.hostId)) {
      room.hostId = playerId;
    }

    room.version += 1;
    room.updatedAtMs = Date.now();
    const state = this.toPublicState(room);
    this.broadcast(room, 'state', state);
    return { ok: true, state };
  }

  castVote(rawCode: string, rawPlayerId: string, side: 'a' | 'b', rawName?: string): BracketRoomOpResult {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return { ok: false, status: 404, error: 'Некорректный код комнаты.' };
    const room = this.rooms.get(code);
    if (!room) return { ok: false, status: 404, error: 'Комната не найдена.' };
    if (room.phase !== 'playing') {
      return { ok: false, status: 409, error: 'Турнир уже завершён.' };
    }

    const playerId = rawPlayerId.trim().slice(0, 48);
    if (!playerId) return { ok: false, status: 400, error: 'Отсутствует playerId.' };

    if (!room.players.has(playerId)) {
      if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
        return { ok: false, status: 409, error: 'В комнате достигнут лимит участников.' };
      }
      room.players.set(playerId, {
        playerId,
        name: cleanPlayerName(rawName),
        connectedCount: 0,
        joinedAtMs: Date.now(),
      });
      if (!room.hostId) room.hostId = playerId;
    }

    const match = room.rounds[room.currentRoundIndex]?.matches[room.currentMatchIndex];
    if (!match || !match.a || !match.b || match.winnerId) {
      return { ok: false, status: 409, error: 'Текущий матч недоступен для голосования.' };
    }

    room.currentVotes.set(playerId, side);
    this.syncMatchVotes(room, match);

    room.version += 1;
    room.updatedAtMs = Date.now();
    const state = this.toPublicState(room);
    this.broadcast(room, 'state', state);
    return { ok: true, state };
  }

  advanceMatch(rawCode: string, rawPlayerId: string, tiebreakSide?: 'a' | 'b'): BracketRoomOpResult {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return { ok: false, status: 404, error: 'Некорректный код комнаты.' };
    const room = this.rooms.get(code);
    if (!room) return { ok: false, status: 404, error: 'Комната не найдена.' };
    if (room.phase !== 'playing') {
      return { ok: false, status: 409, error: 'Турнир уже завершён.' };
    }

    const playerId = rawPlayerId.trim().slice(0, 48);
    const isHost = room.hostId === playerId;
    const hostPlayer = room.hostId ? room.players.get(room.hostId) : undefined;
    const connectedPlayers = [...room.players.values()].filter((p) => p.connectedCount > 0);
    const allConnectedVoted =
      connectedPlayers.length > 0 && connectedPlayers.every((p) => room.currentVotes.has(p.playerId));
    const hostAbsent = !hostPlayer || hostPlayer.connectedCount === 0;

    if (!isHost && !allConnectedVoted && !hostAbsent) {
      return {
        ok: false,
        status: 403,
        error: 'Зафиксировать раунд может хост или любой игрок, когда все онлайн проголосовали.',
      };
    }

    const match = room.rounds[room.currentRoundIndex]?.matches[room.currentMatchIndex];
    if (!match || !match.a || !match.b || match.winnerId) {
      return { ok: false, status: 409, error: 'Текущий матч уже завершён.' };
    }

    this.syncMatchVotes(room, match);

    let winnerSide: 'a' | 'b';
    let tiebreakNote: string | null = null;
    if (match.votesA > match.votesB) {
      winnerSide = 'a';
    } else if (match.votesB > match.votesA) {
      winnerSide = 'b';
    } else {
      winnerSide =
        isHost && tiebreakSide
          ? tiebreakSide
          : randomBytes(1)[0]! % 2 === 0
            ? 'a'
            : 'b';
      match.tiebreakWinner = winnerSide;
      const winName = winnerSide === 'a' ? match.a.name : match.b.name;
      tiebreakNote =
        isHost && tiebreakSide
          ? `Ничья ${match.votesA}:${match.votesB} — решением хоста прошёл «${winName}».`
          : `Ничья ${match.votesA}:${match.votesB} — жребий выбрал «${winName}».`;
    }

    const winner = winnerSide === 'a' ? match.a : match.b;
    match.winnerId = winner.id;
    room.lastTiebreakNote = tiebreakNote;

    const nextRound = room.rounds[room.currentRoundIndex + 1];
    if (nextRound) {
      const targetMatch = nextRound.matches[Math.floor(room.currentMatchIndex / 2)];
      if (targetMatch) {
        if (room.currentMatchIndex % 2 === 0) {
          targetMatch.a = winner;
        } else {
          targetMatch.b = winner;
        }
      }
    }

    room.currentVotes.clear();
    const nextOpen = findNextOpenMatch(room.rounds);
    if (nextOpen) {
      room.currentRoundIndex = nextOpen.roundIndex;
      room.currentMatchIndex = nextOpen.matchIndex;
    } else {
      room.phase = 'finished';
    }

    room.version += 1;
    room.updatedAtMs = Date.now();
    const state = this.toPublicState(room);
    this.broadcast(room, 'state', state);
    return { ok: true, state };
  }

  restartRoom(rawCode: string, rawPlayerId: string, opts: RestartBracketRoomInput = {}): BracketRoomOpResult {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return { ok: false, status: 404, error: 'Некорректный код комнаты.' };
    const room = this.rooms.get(code);
    if (!room) return { ok: false, status: 404, error: 'Комната не найдена.' };

    const playerId = rawPlayerId.trim().slice(0, 48);
    const isHost = room.hostId === playerId;
    const hostPlayer = room.hostId ? room.players.get(room.hostId) : undefined;
    const hostAbsent = !hostPlayer || hostPlayer.connectedCount === 0;
    if (!isHost && room.phase !== 'finished' && !hostAbsent) {
      return { ok: false, status: 403, error: 'Перезапустить активный турнир может только хост.' };
    }

    if (opts.contenders && opts.contenders.length >= 4) {
      const size = normalizeBracketSize(opts.contenders.length);
      room.initialContenders = opts.contenders.slice(0, size);
      room.size = size;
    }
    if (opts.title && opts.title.trim()) {
      room.title = opts.title.trim().slice(0, 96);
    }
    if (opts.packId) {
      room.packId = opts.packId;
    }
    if (opts.aspect) {
      room.aspect = opts.aspect;
    }

    const baseList = opts.reshuffle === false ? room.initialContenders : shuffleContenders(room.initialContenders);
    room.rounds = buildBracketRounds(baseList);
    room.currentRoundIndex = 0;
    room.currentMatchIndex = 0;
    room.currentVotes.clear();
    room.lastTiebreakNote = null;
    room.phase = 'playing';
    room.version += 1;
    room.updatedAtMs = Date.now();

    const state = this.toPublicState(room);
    this.broadcast(room, 'state', state);
    return { ok: true, state };
  }

  attachClient(rawCode: string, client: BracketSseClient): BracketRoomState | null {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return null;
    const room = this.rooms.get(code);
    if (!room) return null;

    room.clients.add(client);
    if (client.playerId) {
      const p = room.players.get(client.playerId);
      if (p) {
        p.connectedCount += 1;
      }
    }
    room.updatedAtMs = Date.now();
    const state = this.toPublicState(room);
    this.broadcast(room, 'state', state);
    return state;
  }

  detachClient(rawCode: string, client: BracketSseClient): void {
    const code = sanitizeBracketRoomCode(rawCode);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room) return;

    room.clients.delete(client);
    if (client.playerId) {
      const p = room.players.get(client.playerId);
      if (p) {
        p.connectedCount = Math.max(0, p.connectedCount - 1);
      }
    }
    room.updatedAtMs = Date.now();
    if (room.clients.size > 0) {
      this.broadcast(room, 'state', this.toPublicState(room));
    }
  }

  private syncMatchVotes(room: InternalBracketRoom, match: BracketMatch): void {
    let a = 0;
    let b = 0;
    for (const side of room.currentVotes.values()) {
      if (side === 'a') a += 1;
      else b += 1;
    }
    match.votesA = a;
    match.votesB = b;
  }

  private toPublicState(room: InternalBracketRoom): BracketRoomState {
    const podium = extractPodium(room.rounds);
    let totalMatches = 0;
    let completedMatches = 0;
    for (const round of room.rounds) {
      for (const m of round.matches) {
        totalMatches += 1;
        if (m.winnerId) completedMatches += 1;
      }
    }

    const players: BracketRoomPlayer[] = [...room.players.values()]
      .sort((a, b) => a.joinedAtMs - b.joinedAtMs)
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        isHost: p.playerId === room.hostId,
        connected: p.connectedCount > 0,
        votedSide: room.currentVotes.get(p.playerId) ?? null,
      }));

    return {
      code: room.code,
      version: room.version,
      title: room.title,
      packId: room.packId,
      size: room.size,
      aspect: room.aspect,
      phase: room.phase,
      hostId: room.hostId,
      players,
      rounds: room.rounds,
      currentRoundIndex: room.currentRoundIndex,
      currentMatchIndex: room.currentMatchIndex,
      champion: podium.champion,
      runnerUp: podium.runnerUp,
      semifinalists: podium.semifinalists,
      totalMatches,
      completedMatches,
      lastTiebreakNote: room.lastTiebreakNote,
      createdAtMs: room.createdAtMs,
      updatedAtMs: room.updatedAtMs,
    };
  }

  private broadcast(room: InternalBracketRoom, event: string, data: unknown): void {
    if (room.clients.size === 0) return;
    const chunk = formatBracketSseEvent(event, data);
    for (const client of [...room.clients]) {
      client.write(chunk);
    }
  }

  private evictStaleRooms(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms) {
      if (room.clients.size === 0 && now - room.updatedAtMs > ROOM_TTL_MS) {
        this.rooms.delete(code);
      }
    }

    if (this.rooms.size >= MAX_ROOMS) {
      const sorted = [...this.rooms.entries()].sort((a, b) => a[1].updatedAtMs - b[1].updatedAtMs);
      for (const [code, room] of sorted) {
        if (this.rooms.size < MAX_ROOMS) break;
        for (const c of [...room.clients]) c.close();
        room.clients.clear();
        this.rooms.delete(code);
      }
    }
  }
}
