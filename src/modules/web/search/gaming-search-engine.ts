import {
  getGeminiApiKey,
  getGeminiModelCascade,
  getGroqApiKey,
} from '../ai/helium-engine.js';

export type GamingSearchMode = 'build' | 'patch' | 'guide' | 'deals' | 'fps' | 'web';
export type GamingSearchGameId =
  | 'auto'
  | 'dota2'
  | 'deadlock'
  | 'cs2'
  | 'valorant'
  | 'genshin'
  | 'tarkov'
  | 'minecraft'
  | 'poe2';

export interface SearchSourceItem {
  index: number;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  kind: 'steam_news' | 'steam_store' | 'opendota' | 'wiki' | 'cheapshark' | 'wikipedia';
  publishedAt?: string;
}

export interface SearchGameCard {
  gameId: Exclude<GamingSearchGameId, 'auto'> | 'custom';
  title: string;
  steamAppId?: number;
  headerImage?: string;
  currentPlayers?: number;
  priceText?: string;
  discountPercent?: number;
  steamUrl?: string;
  latestPatchTitle?: string;
  latestPatchDate?: string;
  latestPatchUrl?: string;
}

export interface SearchDotaMetaCard {
  heroId: number;
  heroName: string;
  heroIconUrl?: string;
  roles: string[];
  primaryAttr: 'str' | 'agi' | 'int' | 'all';
  proWinRate?: number;
  pubWinRate?: number;
  pubPickCount?: number;
  topItems: {
    start: string[];
    early: string[];
    mid: string[];
    late: string[];
  };
  sourceUrl: string;
}

export interface SearchDealItem {
  title: string;
  cheapestPriceUsd: string;
  retailPriceUsd?: string;
  savingsPct?: number;
  thumb?: string;
  dealUrl: string;
  storeName?: string;
}

export interface GamingSearchHistoryTurn {
  query: string;
  answerSummary: string;
}

export interface GamingSearchRequest {
  query: string;
  mode?: GamingSearchMode;
  game?: GamingSearchGameId;
  history?: GamingSearchHistoryTurn[];
  imageBase64?: string;
  imageMime?: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
}

export interface GamingSearchResult {
  query: string;
  mode: GamingSearchMode;
  detectedGame: GamingSearchGameId;
  detectedGameLabel: string;
  answer: string;
  followUps: string[];
  sources: SearchSourceItem[];
  gameCard: SearchGameCard | null;
  dotaMeta: SearchDotaMetaCard | null;
  deals: SearchDealItem[];
  usedVision: boolean;
  provider: string;
  model: string;
  elapsedMs: number;
}

type KnownGameId = Exclude<GamingSearchGameId, 'auto'>;
type RawSourceItem = Omit<SearchSourceItem, 'index'>;
type SupportedImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

const FETCH_TIMEOUT_MS = 4_500;
const SUGGEST_TIMEOUT_MS = 2_500;
const GEMINI_TIMEOUT_MS = 18_000;
const GROQ_TIMEOUT_MS = 14_000;
const POLLINATIONS_TIMEOUT_MS = 12_000;

const DEFAULT_CACHE_TTL_MS = 10 * 60_000;
const SUGGEST_CACHE_TTL_MS = 5 * 60_000;
const OPENDOTA_STATS_TTL_MS = 30 * 60_000;
const OPENDOTA_ITEMS_TTL_MS = 6 * 60 * 60_000;
const CHEAPSHARK_STORES_TTL_MS = 6 * 60 * 60_000;
const MAX_CACHE_ENTRIES = 250;
const MAX_IMAGE_BASE64_CHARS = 5_600_000;

const USER_AGENT = 'GigaSearchGaming/1.0 (https://dis-bot.local; gaming-search-engine)';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const POLLINATIONS_ENDPOINT = 'https://text.pollinations.ai/';

const GAME_LABELS: Readonly<Record<GamingSearchGameId, string>> = {
  auto: 'Игры и веб',
  dota2: 'Dota 2',
  deadlock: 'Deadlock',
  cs2: 'Counter-Strike 2',
  valorant: 'Valorant',
  genshin: 'Genshin Impact',
  tarkov: 'Escape from Tarkov',
  minecraft: 'Minecraft',
  poe2: 'Path of Exile 2',
};

const KNOWN_STEAM_APP_IDS: Readonly<Partial<Record<KnownGameId, number>>> = {
  dota2: 570,
  deadlock: 1422450,
  cs2: 730,
  poe2: 2694490,
};

const FREE_TO_PLAY_GAMES: ReadonlySet<GamingSearchGameId> = new Set([
  'dota2',
  'deadlock',
  'cs2',
  'valorant',
  'genshin',
]);

interface WikiEndpointSpec {
  readonly api: string;
  readonly pageBase: string;
}

const GAME_WIKI_ENDPOINTS: Readonly<Partial<Record<KnownGameId, WikiEndpointSpec>>> = {
  dota2: { api: 'https://dota2.fandom.com/api.php', pageBase: 'https://dota2.fandom.com/wiki/' },
  genshin: { api: 'https://genshin-impact.fandom.com/api.php', pageBase: 'https://genshin-impact.fandom.com/wiki/' },
  tarkov: { api: 'https://escapefromtarkov.fandom.com/api.php', pageBase: 'https://escapefromtarkov.fandom.com/wiki/' },
  valorant: { api: 'https://valorant.fandom.com/api.php', pageBase: 'https://valorant.fandom.com/wiki/' },
  cs2: { api: 'https://counterstrike.fandom.com/api.php', pageBase: 'https://counterstrike.fandom.com/wiki/' },
  poe2: { api: 'https://pathofexile.fandom.com/api.php', pageBase: 'https://pathofexile.fandom.com/wiki/' },
  minecraft: { api: 'https://minecraft.wiki/api.php', pageBase: 'https://minecraft.wiki/w/' },
};

const EXPLICIT_GAME_ALIASES: readonly { readonly id: KnownGameId; readonly aliases: readonly string[] }[] = [
  { id: 'dota2', aliases: ['dota 2', 'dota2', 'дота 2', 'дота2', 'dota', 'дота', 'доту', 'доте', 'доты'] },
  { id: 'deadlock', aliases: ['deadlock', 'дедлок', 'дедлока', 'дедлоке'] },
  { id: 'cs2', aliases: ['counter-strike 2', 'counter-strike', 'counter strike', 'cs2', 'cs 2', 'кс2', 'кс 2', 'csgo', 'ксго', 'контра'] },
  { id: 'valorant', aliases: ['valorant', 'валорант', 'вало'] },
  { id: 'genshin', aliases: ['genshin impact', 'genshin', 'геншин импакт', 'геншин', 'генш'] },
  { id: 'tarkov', aliases: ['escape from tarkov', 'tarkov', 'тарков', 'таркова', 'таркове', 'eft', 'ефт'] },
  { id: 'minecraft', aliases: ['minecraft', 'майнкрафт', 'майнкрафта', 'майн'] },
  { id: 'poe2', aliases: ['path of exile 2', 'path of exile', 'poe2', 'poe 2', 'пое2', 'пое 2', 'экзайл'] },
];

const GAME_CONTEXT_ALIASES: readonly { readonly id: KnownGameId; readonly aliases: readonly string[] }[] = [
  {
    id: 'dota2',
    aliases: [
      'пудж', 'pudge', 'инвокер', 'invoker', 'антимаг', 'anti-mage', 'antimage', 'sf', 'сф',
      'фантомка', 'pa', 'juggernaut', 'джаггер', 'axe', 'акс', 'crystal maiden', 'cm', 'цм',
      'rubick', 'рубик', 'lina', 'лина', 'drow', 'тракса', 'tiny', 'тини', 'ember', 'ембер',
      'storm', 'шторм', 'void', 'войд', 'earthshaker', 'шейкер', 'ogre', 'огр', 'lion', 'лион',
      'hoodwink', 'белка', 'kez', 'кез', 'ringmaster', 'рингмастер', 'аганим', 'башер', 'бкб',
      'bkb', 'аспект', 'facets', 'тинкер', 'tinker', 'морф', 'morphling', 'мипо', 'meepo',
      'сларк', 'slark', 'спектра', 'spectre', 'бристл', 'bristleback', 'легионка', 'снайпер',
      'зевс', 'вич доктор', 'шаман', 'дазл', 'оракл', 'марси', 'свен', 'урса', 'тролль',
      'темпларка', 'квопа', 'некр', 'бара', 'пугна', 'арк варден', 'алхимик', 'тайд', 'энигма',
      'рики', 'никс', 'медуза', 'хускар', 'веник', 'андаинг', 'аббадон', 'лич', 'ликан',
      'кентавр', 'праймал', 'муэрта',
    ],
  },
  {
    id: 'deadlock',
    aliases: [
      'haze', 'хейз', 'abrams', 'абрамс', 'seven', 'севен', 'vindicta', 'виндикта',
      'infernus', 'инфернус', 'bebop', 'бибоп', 'wraith', 'рейф', 'shiv', 'шив', 'lash', 'лэш',
      'paradox', 'парадокс', 'dynamo', 'динамо', 'pocket', 'покет', 'yamato', 'ямато',
      'viscous', 'вискоз', 'warden', 'варден', 'calico', 'калико', 'sinclair', 'синклер',
      'holiday', 'холидей', 'vyper', 'вайпер дедлок',
    ],
  },
  {
    id: 'cs2',
    aliases: [
      'мираж', 'mirage', 'inferno', 'инферно', 'dust2', 'dust 2', 'даст', 'nuke', 'нюк',
      'anubis', 'анубис', 'ancient', 'overpass', 'смок', 'раскидка', 'прицел', 'crosshair',
      'awp', 'авп', 'ak-47', 'калаш', 'фейсит', 'faceit',
    ],
  },
  {
    id: 'valorant',
    aliases: [
      'jett', 'джетт', 'reyna', 'рейна', 'omen', 'омен', 'sova', 'сова', 'sage', 'сейдж',
      'clove', 'клоув', 'iso', 'исо', 'cypher', 'сайфер', 'killjoy', 'киллджой',
      'raze', 'рейз', 'vandal', 'phantom', 'аскент', 'ascent', 'bind', 'haven', 'viper', 'вайпер',
    ],
  },
  {
    id: 'genshin',
    aliases: [
      'арлекино', 'arlecchino', 'фурина', 'furina', 'невиллет', 'neuvillette', 'мавуика', 'mavuika',
      'нахида', 'nahida', 'райден', 'raiden', 'казуха', 'kazuha', 'ху тао', 'hu tao',
      'беннет', 'bennett', 'шилонен', 'xilonen', 'ситлали', 'citlali', 'бездна', 'артефакт',
      'артефакты', 'созвездие', 'созвездия', 'отряд', 'крутки',
    ],
  },
  {
    id: 'tarkov',
    aliases: [
      'дикий', 'чвк', 'патрон', 'патроны', 'броня', 'таможня', 'customs', 'развязка',
      'interchange', 'маяк', 'улицы таркова', 'лаба', 'квест', 'прапор', 'терапевт',
      'лыжник', 'механик', 'барахолка',
    ],
  },
  {
    id: 'minecraft',
    aliases: [
      'редстоун', 'redstone', 'зачарование', 'зачарования', 'ферма', 'незер', 'nether',
      'эндер', 'элитра', 'элитры', 'вилладжер', 'шейдер', 'шейдеры', 'модпак', 'сид',
      'верстак', 'зельеварка', 'зельеварение',
    ],
  },
  {
    id: 'poe2',
    aliases: [
      'монах', 'monk', 'ведьма', 'witch', 'наемник', 'mercenary', 'сорка', 'sorceress',
      'рейнджер', 'ranger', 'воин', 'warrior', 'атлас', 'atlas', 'дивайн', 'крафт пое',
    ],
  },
];

// Compact Russian & shorthand alias -> canonical English hero name in OpenDota
const DOTA_HERO_ALIASES: ReadonlyArray<readonly [string, string]> = [
  ['пудж', 'Pudge'],
  ['pudge', 'Pudge'],
  ['инвокер', 'Invoker'],
  ['invoker', 'Invoker'],
  ['антимаг', 'Anti-Mage'],
  ['анти-маг', 'Anti-Mage'],
  ['anti-mage', 'Anti-Mage'],
  ['antimage', 'Anti-Mage'],
  ['ам', 'Anti-Mage'],
  ['сф', 'Shadow Fiend'],
  ['sf', 'Shadow Fiend'],
  ['шадоу финд', 'Shadow Fiend'],
  ['фантомка', 'Phantom Assassin'],
  ['мортра', 'Phantom Assassin'],
  ['pa', 'Phantom Assassin'],
  ['па', 'Phantom Assassin'],
  ['джаггер', 'Juggernaut'],
  ['джагер', 'Juggernaut'],
  ['джаггернаут', 'Juggernaut'],
  ['juggernaut', 'Juggernaut'],
  ['jugg', 'Juggernaut'],
  ['акс', 'Axe'],
  ['axe', 'Axe'],
  ['цм', 'Crystal Maiden'],
  ['цмка', 'Crystal Maiden'],
  ['cm', 'Crystal Maiden'],
  ['кристал мейден', 'Crystal Maiden'],
  ['рубик', 'Rubick'],
  ['rubick', 'Rubick'],
  ['лина', 'Lina'],
  ['lina', 'Lina'],
  ['тракса', 'Drow Ranger'],
  ['дроу', 'Drow Ranger'],
  ['drow', 'Drow Ranger'],
  ['тини', 'Tiny'],
  ['tiny', 'Tiny'],
  ['ембер', 'Ember Spirit'],
  ['эмбер', 'Ember Spirit'],
  ['ember', 'Ember Spirit'],
  ['шторм', 'Storm Spirit'],
  ['storm', 'Storm Spirit'],
  ['войд', 'Faceless Void'],
  ['faceless void', 'Faceless Void'],
  ['void', 'Faceless Void'],
  ['шейкер', 'Earthshaker'],
  ['earthshaker', 'Earthshaker'],
  ['огр', 'Ogre Magi'],
  ['ogre', 'Ogre Magi'],
  ['лион', 'Lion'],
  ['lion', 'Lion'],
  ['белка', 'Hoodwink'],
  ['худвинк', 'Hoodwink'],
  ['hoodwink', 'Hoodwink'],
  ['кез', 'Kez'],
  ['kez', 'Kez'],
  ['рингмастер', 'Ringmaster'],
  ['ringmaster', 'Ringmaster'],
  ['тинкер', 'Tinker'],
  ['tinker', 'Tinker'],
  ['морф', 'Morphling'],
  ['морфлинг', 'Morphling'],
  ['morphling', 'Morphling'],
  ['мипо', 'Meepo'],
  ['meepo', 'Meepo'],
  ['сларк', 'Slark'],
  ['slark', 'Slark'],
  ['спектра', 'Spectre'],
  ['спектру', 'Spectre'],
  ['spectre', 'Spectre'],
  ['бристл', 'Bristleback'],
  ['бристлбек', 'Bristleback'],
  ['bristleback', 'Bristleback'],
  ['легионка', 'Legion Commander'],
  ['лк', 'Legion Commander'],
  ['lc', 'Legion Commander'],
  ['снайпер', 'Sniper'],
  ['sniper', 'Sniper'],
  ['зевс', 'Zeus'],
  ['zeus', 'Zeus'],
  ['вич доктор', 'Witch Doctor'],
  ['вд', 'Witch Doctor'],
  ['wd', 'Witch Doctor'],
  ['шаман', 'Shadow Shaman'],
  ['shadow shaman', 'Shadow Shaman'],
  ['дазл', 'Dazzle'],
  ['даззл', 'Dazzle'],
  ['dazzle', 'Dazzle'],
  ['оракл', 'Oracle'],
  ['oracle', 'Oracle'],
  ['марси', 'Marci'],
  ['marci', 'Marci'],
  ['свен', 'Sven'],
  ['sven', 'Sven'],
  ['урса', 'Ursa'],
  ['ursa', 'Ursa'],
  ['тролль', 'Troll Warlord'],
  ['troll', 'Troll Warlord'],
  ['темпларка', 'Templar Assassin'],
  ['та', 'Templar Assassin'],
  ['ta', 'Templar Assassin'],
  ['пак', 'Puck'],
  ['puck', 'Puck'],
  ['квопа', 'Queen of Pain'],
  ['qop', 'Queen of Pain'],
  ['некр', 'Necrophos'],
  ['некрофос', 'Necrophos'],
  ['necrophos', 'Necrophos'],
  ['бара', 'Spirit Breaker'],
  ['баратрум', 'Spirit Breaker'],
  ['spirit breaker', 'Spirit Breaker'],
  ['пугна', 'Pugna'],
  ['pugna', 'Pugna'],
  ['зет', 'Arc Warden'],
  ['арк', 'Arc Warden'],
  ['арк варден', 'Arc Warden'],
  ['arc warden', 'Arc Warden'],
  ['алхимик', 'Alchemist'],
  ['alchemist', 'Alchemist'],
  ['дум', 'Doom'],
  ['doom', 'Doom'],
  ['тайд', 'Tidehunter'],
  ['тайда', 'Tidehunter'],
  ['tidehunter', 'Tidehunter'],
  ['энигма', 'Enigma'],
  ['enigma', 'Enigma'],
  ['рики', 'Riki'],
  ['riki', 'Riki'],
  ['бх', 'Bounty Hunter'],
  ['bh', 'Bounty Hunter'],
  ['баунти', 'Bounty Hunter'],
  ['никс', 'Nyx Assassin'],
  ['nyx', 'Nyx Assassin'],
  ['вк', 'Wraith King'],
  ['wk', 'Wraith King'],
  ['цк', 'Chaos Knight'],
  ['ck', 'Chaos Knight'],
  ['лс', 'Lifestealer'],
  ['наикс', 'Lifestealer'],
  ['lifestealer', 'Lifestealer'],
  ['луна', 'Luna'],
  ['luna', 'Luna'],
  ['медуза', 'Medusa'],
  ['medusa', 'Medusa'],
  ['хускар', 'Huskar'],
  ['huskar', 'Huskar'],
  ['вайпер', 'Viper'],
  ['viper', 'Viper'],
  ['веник', 'Venomancer'],
  ['веномансер', 'Venomancer'],
  ['venomancer', 'Venomancer'],
  ['андаинг', 'Undying'],
  ['зомби', 'Undying'],
  ['undying', 'Undying'],
  ['аббадон', 'Abaddon'],
  ['абадон', 'Abaddon'],
  ['abaddon', 'Abaddon'],
  ['лич', 'Lich'],
  ['lich', 'Lich'],
  ['ликан', 'Lycan'],
  ['lycan', 'Lycan'],
  ['кентавр', 'Centaur Warrunner'],
  ['centaur', 'Centaur Warrunner'],
  ['марс', 'Mars'],
  ['mars', 'Mars'],
  ['праймал', 'Primal Beast'],
  ['primal beast', 'Primal Beast'],
  ['муэрта', 'Muerta'],
  ['muerta', 'Muerta'],
];

const RU_TO_EN_WIKI_TERMS: ReadonlyArray<readonly [string, string]> = [
  ['арлекино', 'Arlecchino'],
  ['фурина', 'Furina'],
  ['невиллет', 'Neuvillette'],
  ['мавуика', 'Mavuika'],
  ['нахида', 'Nahida'],
  ['райден', 'Raiden Shogun'],
  ['казуха', 'Kaedehara Kazuha'],
  ['ху тао', 'Hu Tao'],
  ['беннет', 'Bennett'],
  ['шилонен', 'Xilonen'],
  ['ситлали', 'Citlali'],
  ['джетт', 'Jett'],
  ['рейна', 'Reyna'],
  ['омен', 'Omen'],
  ['сова', 'Sova'],
  ['сейдж', 'Sage'],
  ['клоув', 'Clove'],
  ['исо', 'Iso'],
  ['сайфер', 'Cypher'],
  ['киллджой', 'Killjoy'],
  ['вайпер', 'Viper'],
  ['рейз', 'Raze'],
  ['мираж', 'Mirage'],
  ['инферно', 'Inferno'],
  ['даст', 'Dust II'],
  ['нюк', 'Nuke'],
  ['анубис', 'Anubis'],
  ['таможня', 'Customs'],
  ['развязка', 'Interchange'],
  ['маяк', 'Lighthouse'],
  ['улицы таркова', 'Streets of Tarkov'],
  ['лаба', 'The Lab'],
  ['прапор', 'Prapor'],
  ['терапевт', 'Therapist'],
  ['лыжник', 'Skier'],
  ['механик', 'Mechanic'],
  ['редстоун', 'Redstone'],
  ['незер', 'The Nether'],
  ['элитра', 'Elytra'],
  ['элитры', 'Elytra'],
  ['зачарования', 'Enchanting'],
  ['зачарование', 'Enchanting'],
  ['зельеварение', 'Brewing'],
  ['монах', 'Monk'],
  ['ведьма', 'Witch'],
  ['наемник', 'Mercenary'],
  ['сорка', 'Sorceress'],
  ['рейнджер', 'Ranger'],
  ['воин', 'Warrior'],
  ['атлас', 'Atlas of Worlds'],
];

const LOCAL_GAMING_SUGGESTIONS: readonly string[] = [
  'Pudge билд и предметы Dota 2',
  'Invoker мета билд Dota 2',
  'Deadlock последний патч и нерфы',
  'Deadlock Haze билд на урон',
  'CS2 раскидка смоков Mirage',
  'CS2 настройки FPS и запуска',
  'Valorant лучшие агенты меты',
  'Genshin Impact Арлекино лучший билд и отряд',
  'Genshin Impact Фурина артефакты и оружие',
  'Escape from Tarkov лучшие патроны таблица',
  'Escape from Tarkov квесты Прапора Таможня',
  'Minecraft ферма опыта и редстоун схемы',
  'Path of Exile 2 билд на монаха',
  'Elden Ring билд на кровоток',
  'Elden Ring скидки и лучшая цена',
  'Cyberpunk 2077 настройки графики FPS',
  'Baldur\'s Gate 3 скидки Steam',
  'Dota 2 контрпики против Phantom Assassin',
  'Counter-Strike 2 лучший прицел про-игроков',
  'Hollow Knight гайд по боссам',
  'Terraria класс стрелка билд',
  'Rust настройки оптимизации FPS',
];

const STORE_FILLER_WORDS_RE =
  /(?:^|\s)(?:билд[а-я]*|сборк[а-я]*|гайд[а-я]*|патч[а-я]*|обновлен[а-я]*|скидк[а-я]*|цен[а-я]*|купить|дешев[а-я]*|распродаж[а-я]*|настройк[а-я]*|оптимизац[а-я]*|фпс|fps|как|лучш[а-я]*|топ|мет[аые]|контрпик[а-я]*|предмет[а-я]*|артефакт[а-я]*|отряд[а-я]*|босс[а-я]*|квест[а-я]*|вики|wiki|build|builds|guide|patch|notes|deals?|price|sale|cheap|settings|best|meta|items?|how|to|for|in|on|на|по|для|в|из|про|и|с|от|до|через|под)(?=$|\s)/gi;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class TtlCache<T = unknown> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly maxEntries = MAX_CACHE_ENTRIES,
    private readonly defaultTtlMs = DEFAULT_CACHE_TTL_MS,
  ) {}

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    const now = Date.now();
    this.store.delete(key);
    this.store.set(key, { value, expiresAt: now + ttlMs });

    if (this.store.size > this.maxEntries) {
      for (const [k, v] of this.store) {
        if (v.expiresAt <= now) {
          this.store.delete(k);
        }
      }
      while (this.store.size > this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey === undefined) break;
        this.store.delete(oldestKey);
      }
    }
  }
}

const dataCache = new TtlCache<unknown>(MAX_CACHE_ENTRIES, DEFAULT_CACHE_TTL_MS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeQueryText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`’.,:;!?()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsTokenPhrase(normHaystack: string, phrase: string): boolean {
  const clean = normalizeQueryText(phrase);
  if (!clean) return false;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|[^a-zа-я0-9])${escaped}(?:$|[^a-zа-я0-9])`, 'i');
  return re.test(normHaystack);
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '');
  } catch {
    return 'web';
  }
}

function isSafeHttpUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 31 && code < 0x10ffff ? String.fromCodePoint(code) : ' ';
    });
}

function stripBbCodeAndHtml(raw: string, maxLen = 420): string {
  const cleaned = decodeHtmlEntities(
    raw
      .replace(/\{STEAM_CLAN_[A-Z_]+\}[^\s\]]*/gi, ' ')
      .replace(/\[img\][\s\S]*?\[\/img\]/gi, ' ')
      .replace(/\[url=[^\]]*\]/gi, '')
      .replace(/\[\/?url\]/gi, '')
      .replace(/\[\/?(?:b|i|u|h1|h2|h3|list|\*|quote|code|spoiler|table|tr|td|th|strike|noparse|previewyoutube|dynamiclink)[^\]]*\]/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trimEnd()}…` : cleaned;
}

function formatUnixDateIso(unixSec: number | undefined): string | undefined {
  if (typeof unixSec !== 'number' || !Number.isFinite(unixSec) || unixSec <= 0) return undefined;
  try {
    return new Date(unixSec * 1000).toISOString().slice(0, 10);
  } catch {
    return undefined;
  }
}

async function fetchJsonCached<T>(
  cacheKey: string,
  url: string,
  ttlMs = DEFAULT_CACHE_TTL_MS,
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<T | null> {
  const cached = dataCache.get(cacheKey);
  if (cached !== undefined) {
    return cached as T;
  }
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        'user-agent': USER_AGENT,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as T;
    dataCache.set(cacheKey, json, ttlMs);
    return json;
  } catch {
    return null;
  }
}

function detectGame(query: string, requested?: GamingSearchGameId): GamingSearchGameId {
  if (requested && requested !== 'auto') return requested;
  const norm = normalizeQueryText(query);
  if (!norm) return 'auto';

  for (const rule of EXPLICIT_GAME_ALIASES) {
    for (const alias of rule.aliases) {
      if (containsTokenPhrase(norm, alias)) return rule.id;
    }
  }

  for (const rule of GAME_CONTEXT_ALIASES) {
    for (const alias of rule.aliases) {
      if (containsTokenPhrase(norm, alias)) return rule.id;
    }
  }

  return 'auto';
}

function detectMode(query: string, requested?: GamingSearchMode): GamingSearchMode {
  if (requested) return requested;
  const norm = normalizeQueryText(query);
  if (!norm) return 'build';

  if (/(?:скидк|цен[аыуе]|купить|дешев|распродаж|cheap|deal|sale|price|сколько стоит)/i.test(norm)) {
    return 'deals';
  }
  if (/(?:патч|обновлен|нерф|бафф|хотфикс|patch|update|changelog|buff|nerf)/i.test(norm)) {
    return 'patch';
  }
  if (/(?:фпс|fps|лаг[аио]?|фриз|статтер|краш|вылет|ошибк|оптимизац|настройк|пинг|stutter|crash|fix|launch options)/i.test(norm)) {
    return 'fps';
  }
  if (/(?:гайд|квест|лор|вики|wiki|как пройт|где найт|рецепт|крафт|босс|карта|guide|quest|boss)/i.test(norm)) {
    return 'guide';
  }
  return 'build';
}

function extractSearchTermForStore(rawQuery: string): string {
  const trimmed = rawQuery.trim();
  if (!trimmed) return '';

  // Prefer clear Latin game title if query mixes Latin title + Russian intent words
  const latinSegments = trimmed.match(/[a-zA-Z][a-zA-Z0-9'’:&+-]*(?:\s+[a-zA-Z0-9'’:&+-]+)*/g);
  if (latinSegments && latinSegments.length > 0) {
    const filtered = latinSegments
      .map((seg) => seg.replace(STORE_FILLER_WORDS_RE, ' ').replace(/\s+/g, ' ').trim())
      .filter((seg) => seg.length >= 2 && !/^(?:fps|pc|pvp|pve|gg|ez|dps|mmr|elo|hd|4k)$/i.test(seg));
    if (filtered.length > 0) {
      const best = filtered.sort((a, b) => b.length - a.length)[0];
      if (best) return best.slice(0, 64);
    }
  }

  const stripped = trimmed
    .replace(/[?!.,:;«»"'()[\]{}]+/g, ' ')
    .replace(STORE_FILLER_WORDS_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripped.length >= 2) {
    return stripped.split(' ').slice(0, 4).join(' ').slice(0, 64);
  }
  return trimmed.slice(0, 64);
}

interface SteamStoreHit {
  id: number;
  name: string;
  priceText?: string;
  discountPercent?: number;
  headerImage: string;
  steamUrl: string;
}

async function searchSteamStore(term: string): Promise<SteamStoreHit | null> {
  const clean = term.trim();
  if (clean.length < 2) return null;

  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(clean)}&l=russian&cc=RU`;
  const data = await fetchJsonCached<unknown>(`steam:store:${clean.toLowerCase()}`, url);
  if (!isRecord(data) || !Array.isArray(data['items']) || data['items'].length === 0) {
    return null;
  }

  const normTerm = normalizeQueryText(clean);
  const items = data['items'].filter(isRecord);
  const picked =
    items.find((it) => typeof it['name'] === 'string' && normalizeQueryText(it['name']) === normTerm) ??
    items.find((it) => typeof it['name'] === 'string' && normalizeQueryText(it['name']).includes(normTerm)) ??
    items[0];

  if (!picked || typeof picked['id'] !== 'number' || typeof picked['name'] !== 'string') {
    return null;
  }

  const appId = picked['id'];
  const headerImage = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
  const steamUrl = `https://store.steampowered.com/app/${appId}/`;

  let priceText: string | undefined;
  let discountPercent: number | undefined;
  if (isRecord(picked['price'])) {
    const initial = typeof picked['price']['initial'] === 'number' ? picked['price']['initial'] : 0;
    const finalPrice = typeof picked['price']['final'] === 'number' ? picked['price']['final'] : 0;
    const currency = typeof picked['price']['currency'] === 'string' ? picked['price']['currency'] : 'RUB';
    if (finalPrice > 0) {
      const major = finalPrice / 100;
      if (currency === 'RUB') {
        priceText = `${Math.round(major).toLocaleString('ru-RU')} ₽`;
      } else if (currency === 'USD') {
        priceText = `$${major.toFixed(2)}`;
      } else if (currency === 'EUR') {
        priceText = `€${major.toFixed(2)}`;
      } else {
        priceText = `${major.toFixed(2)} ${currency}`;
      }
      if (initial > finalPrice && initial > 0) {
        discountPercent = Math.round(((initial - finalPrice) / initial) * 100);
      }
    }
  }

  return {
    id: appId,
    name: picked['name'],
    ...(priceText ? { priceText } : {}),
    ...(discountPercent && discountPercent > 0 ? { discountPercent } : {}),
    headerImage,
    steamUrl,
  };
}

async function fetchSteamOnline(appId: number): Promise<number | undefined> {
  const url = `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appId}`;
  const data = await fetchJsonCached<unknown>(`steam:online:${appId}`, url, 5 * 60_000);
  if (!isRecord(data) || !isRecord(data['response'])) return undefined;
  const count = data['response']['player_count'];
  return typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : undefined;
}

interface SteamNewsEntry {
  title: string;
  url: string;
  snippet: string;
  publishedAt?: string;
  isOfficial: boolean;
}

async function fetchSteamNews(appId: number): Promise<SteamNewsEntry[]> {
  const url = `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=5&maxlength=750`;
  const data = await fetchJsonCached<unknown>(`steam:news:${appId}`, url);
  if (!isRecord(data) || !isRecord(data['appnews']) || !Array.isArray(data['appnews']['newsitems'])) {
    return [];
  }

  const out: SteamNewsEntry[] = [];
  for (const raw of data['appnews']['newsitems']) {
    if (!isRecord(raw)) continue;
    const title = typeof raw['title'] === 'string' ? decodeHtmlEntities(raw['title']).trim() : '';
    const itemUrl = typeof raw['url'] === 'string' ? raw['url'].trim() : '';
    const contents = typeof raw['contents'] === 'string' ? stripBbCodeAndHtml(raw['contents'], 380) : '';
    const dateUnix = typeof raw['date'] === 'number' ? raw['date'] : undefined;
    const feedname = typeof raw['feedname'] === 'string' ? raw['feedname'] : '';
    if (!title || !isSafeHttpUrl(itemUrl)) continue;
    const publishedAt = formatUnixDateIso(dateUnix);
    out.push({
      title,
      url: itemUrl,
      snippet: contents || title,
      ...(publishedAt ? { publishedAt } : {}),
      isOfficial:
        feedname === 'steam_community_announcements' ||
        /patch|update|hotfix|notes|патч|обновлен/i.test(title),
    });
  }
  return out;
}

interface SteamBundleResult {
  gameCard: SearchGameCard | null;
  sources: RawSourceItem[];
  resolvedTitle: string;
}

async function fetchSteamBundle(
  detectedGame: GamingSearchGameId,
  rawQuery: string,
  mode: GamingSearchMode,
): Promise<SteamBundleResult> {
  let appId: number | undefined = detectedGame !== 'auto' ? KNOWN_STEAM_APP_IDS[detectedGame] : undefined;
  let storeHit: SteamStoreHit | null = null;

  if (appId === undefined && detectedGame === 'auto') {
    const storeTerm = extractSearchTermForStore(rawQuery);
    if (storeTerm) {
      storeHit = await searchSteamStore(storeTerm);
      if (!storeHit && storeTerm.includes(' ')) {
        const shorter = storeTerm.split(' ').slice(0, 2).join(' ');
        if (shorter !== storeTerm) {
          storeHit = await searchSteamStore(shorter);
        }
      }
      if (storeHit) {
        appId = storeHit.id;
      }
    }
  } else if (detectedGame === 'poe2') {
    storeHit = await searchSteamStore('Path of Exile 2');
  }

  if (appId === undefined) {
    if (detectedGame !== 'auto') {
      return {
        gameCard: {
          gameId: detectedGame,
          title: GAME_LABELS[detectedGame],
          ...(FREE_TO_PLAY_GAMES.has(detectedGame) ? { priceText: 'Бесплатно' } : {}),
        },
        sources: [],
        resolvedTitle: GAME_LABELS[detectedGame],
      };
    }
    return { gameCard: null, sources: [], resolvedTitle: extractSearchTermForStore(rawQuery) };
  }

  const [currentPlayers, newsItems] = await Promise.all([
    fetchSteamOnline(appId),
    fetchSteamNews(appId),
  ]);

  const title = storeHit?.name ?? (detectedGame !== 'auto' ? GAME_LABELS[detectedGame] : `Steam App #${appId}`);
  const headerImage =
    storeHit?.headerImage ?? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
  const steamUrl = storeHit?.steamUrl ?? `https://store.steampowered.com/app/${appId}/`;

  const priceText =
    storeHit?.priceText ?? (detectedGame !== 'auto' && FREE_TO_PLAY_GAMES.has(detectedGame) ? 'Бесплатно' : undefined);
  const discountPercent = storeHit?.discountPercent;

  const latestPatch = newsItems.find((n) => n.isOfficial) ?? newsItems[0];

  const gameCard: SearchGameCard = {
    gameId: detectedGame !== 'auto' ? detectedGame : 'custom',
    title,
    steamAppId: appId,
    headerImage,
    steamUrl,
    ...(currentPlayers !== undefined ? { currentPlayers } : {}),
    ...(priceText ? { priceText } : {}),
    ...(discountPercent !== undefined ? { discountPercent } : {}),
    ...(latestPatch?.title ? { latestPatchTitle: latestPatch.title } : {}),
    ...(latestPatch?.publishedAt ? { latestPatchDate: latestPatch.publishedAt } : {}),
    ...(latestPatch?.url ? { latestPatchUrl: latestPatch.url } : {}),
  };

  const sources: RawSourceItem[] = [];
  const newsLimit = mode === 'patch' ? 3 : 2;
  const sortedNews = [...newsItems].sort((a, b) => Number(b.isOfficial) - Number(a.isOfficial));
  for (const item of sortedNews.slice(0, newsLimit)) {
    sources.push({
      title: item.title,
      url: item.url,
      domain: extractDomain(item.url),
      snippet: item.snippet,
      kind: 'steam_news',
      ...(item.publishedAt ? { publishedAt: item.publishedAt } : {}),
    });
  }

  if (storeHit && (mode === 'deals' || storeHit.priceText || currentPlayers !== undefined)) {
    const parts: string[] = [];
    if (priceText) {
      parts.push(discountPercent ? `Цена в Steam: ${priceText} (-${discountPercent}%)` : `Цена в Steam: ${priceText}`);
    }
    if (currentPlayers !== undefined) {
      parts.push(`Онлайн сейчас: ${currentPlayers.toLocaleString('ru-RU')} игроков`);
    }
    if (parts.length > 0) {
      sources.push({
        title: `${title} в Steam`,
        url: steamUrl,
        domain: 'store.steampowered.com',
        snippet: parts.join(' · '),
        kind: 'steam_store',
      });
    }
  }

  return { gameCard, sources, resolvedTitle: title };
}

interface OpenDotaHeroRow {
  id: number;
  name: string;
  localized_name: string;
  primary_attr: 'str' | 'agi' | 'int' | 'all';
  roles: string[];
  icon?: string;
  pro_pick?: number;
  pro_win?: number;
  pub_pick?: number;
  pub_win?: number;
}

interface OpenDotaItemPopularity {
  start_game_items?: Record<string, number>;
  early_game_items?: Record<string, number>;
  mid_game_items?: Record<string, number>;
  late_game_items?: Record<string, number>;
}

async function getOpenDotaHeroStats(): Promise<OpenDotaHeroRow[]> {
  const data = await fetchJsonCached<unknown>(
    'opendota:heroStats',
    'https://api.opendota.com/api/heroStats',
    OPENDOTA_STATS_TTL_MS,
  );
  if (!Array.isArray(data)) return [];
  const heroes: OpenDotaHeroRow[] = [];
  for (const row of data) {
    if (!isRecord(row)) continue;
    const id = row['id'];
    const name = row['name'];
    const localizedName = row['localized_name'];
    const primaryAttr = row['primary_attr'];
    if (
      typeof id !== 'number' ||
      typeof name !== 'string' ||
      typeof localizedName !== 'string' ||
      (primaryAttr !== 'str' && primaryAttr !== 'agi' && primaryAttr !== 'int' && primaryAttr !== 'all')
    ) {
      continue;
    }
    const roles = Array.isArray(row['roles'])
      ? row['roles'].filter((r): r is string => typeof r === 'string')
      : [];
    const icon = typeof row['icon'] === 'string' ? row['icon'] : undefined;
    const proPick = typeof row['pro_pick'] === 'number' ? row['pro_pick'] : undefined;
    const proWin = typeof row['pro_win'] === 'number' ? row['pro_win'] : undefined;
    const pubPick = typeof row['pub_pick'] === 'number' ? row['pub_pick'] : undefined;
    const pubWin = typeof row['pub_win'] === 'number' ? row['pub_win'] : undefined;
    heroes.push({
      id,
      name,
      localized_name: localizedName,
      primary_attr: primaryAttr,
      roles,
      ...(icon ? { icon } : {}),
      ...(proPick !== undefined ? { pro_pick: proPick } : {}),
      ...(proWin !== undefined ? { pro_win: proWin } : {}),
      ...(pubPick !== undefined ? { pub_pick: pubPick } : {}),
      ...(pubWin !== undefined ? { pub_win: pubWin } : {}),
    });
  }
  return heroes;
}

async function getOpenDotaItemNameMap(): Promise<Map<number, string>> {
  const cached = dataCache.get('opendota:itemsMap');
  if (cached instanceof Map) return cached as Map<number, string>;

  const raw = await fetchJsonCached<unknown>(
    'opendota:constants:items',
    'https://api.opendota.com/api/constants/items',
    OPENDOTA_ITEMS_TTL_MS,
  );
  const map = new Map<number, string>();
  if (isRecord(raw)) {
    for (const [key, val] of Object.entries(raw)) {
      if (!isRecord(val)) continue;
      const id = val['id'];
      const dname = typeof val['dname'] === 'string' && val['dname'].trim() ? val['dname'].trim() : key.replace(/_/g, ' ');
      if (typeof id === 'number' && Number.isFinite(id)) {
        map.set(id, dname);
      }
    }
  }
  if (map.size > 0) {
    dataCache.set('opendota:itemsMap', map, OPENDOTA_ITEMS_TTL_MS);
  }
  return map;
}

function matchDotaHero(rawQuery: string, heroes: readonly OpenDotaHeroRow[]): OpenDotaHeroRow | null {
  const norm = normalizeQueryText(rawQuery);
  if (!norm) return null;

  for (const [alias, canonical] of DOTA_HERO_ALIASES) {
    if (containsTokenPhrase(norm, alias)) {
      const targetNorm = canonical.toLowerCase();
      const found = heroes.find((h) => h.localized_name.toLowerCase() === targetNorm);
      if (found) return found;
    }
  }

  // Exact localized name or slug phrase match
  for (const h of heroes) {
    const slug = h.name.replace(/^npc_dota_hero_/i, '').replace(/_/g, ' ');
    if (containsTokenPhrase(norm, h.localized_name) || containsTokenPhrase(norm, slug)) {
      return h;
    }
  }

  // Partial stem match for multi-char hero names (>= 4 chars)
  const tokens = norm.split(' ').filter((t) => t.length >= 4);
  for (const token of tokens) {
    const found = heroes.find((h) => {
      const lname = h.localized_name.toLowerCase();
      return lname.startsWith(token) || token.startsWith(lname);
    });
    if (found) return found;
  }

  return null;
}

function mapTopItemsPhase(
  bucket: Record<string, number> | undefined,
  itemMap: ReadonlyMap<number, string>,
  limit = 4,
): string[] {
  if (!bucket) return [];
  const entries = Object.entries(bucket)
    .map(([idStr, count]) => ({ id: Number(idStr), count }))
    .filter((e) => Number.isFinite(e.id) && typeof e.count === 'number' && e.count > 0)
    .sort((a, b) => b.count - a.count);

  const names: string[] = [];
  const seen = new Set<string>();
  for (const e of entries) {
    const name = itemMap.get(e.id);
    if (!name || /recipe/i.test(name)) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    if (names.length >= limit) break;
  }
  return names;
}

interface OpenDotaBundleResult {
  dotaMeta: SearchDotaMetaCard | null;
  sources: RawSourceItem[];
  matchedHeroEnglishName: string | null;
}

async function fetchOpenDotaBundle(rawQuery: string): Promise<OpenDotaBundleResult> {
  const [heroes, itemMap] = await Promise.all([getOpenDotaHeroStats(), getOpenDotaItemNameMap()]);
  if (heroes.length === 0) {
    return { dotaMeta: null, sources: [], matchedHeroEnglishName: null };
  }

  const hero = matchDotaHero(rawQuery, heroes);
  if (!hero) {
    // General Dota 2 meta query: surface top pub winrate heroes
    const topMeta = heroes
      .filter((h) => (h.pub_pick ?? 0) >= 2000 && typeof h.pub_win === 'number')
      .map((h) => ({
        name: h.localized_name,
        wr: Math.round(((h.pub_win ?? 0) / (h.pub_pick ?? 1)) * 1000) / 10,
      }))
      .sort((a, b) => b.wr - a.wr)
      .slice(0, 6);

    if (topMeta.length === 0) {
      return { dotaMeta: null, sources: [], matchedHeroEnglishName: null };
    }

    return {
      dotaMeta: null,
      matchedHeroEnglishName: null,
      sources: [
        {
          title: 'OpenDota · Топ винрейт героев в пабах',
          url: 'https://www.opendota.com/heroes/public',
          domain: 'opendota.com',
          snippet: `Лидеры пабов прямо сейчас: ${topMeta.map((h) => `${h.name} (${h.wr}%)`).join(', ')}.`,
          kind: 'opendota',
        },
      ],
    };
  }

  const pop = await fetchJsonCached<OpenDotaItemPopularity>(
    `opendota:itempop:${hero.id}`,
    `https://api.opendota.com/api/heroes/${hero.id}/itemPopularity`,
    OPENDOTA_STATS_TTL_MS,
  );

  const proPick = hero.pro_pick ?? 0;
  const proWin = hero.pro_win ?? 0;
  const pubPick = hero.pub_pick ?? 0;
  const pubWin = hero.pub_win ?? 0;
  const proWinRate = proPick > 0 ? Math.round((proWin / proPick) * 1000) / 10 : undefined;
  const pubWinRate = pubPick > 0 ? Math.round((pubWin / pubPick) * 1000) / 10 : undefined;

  const topItems = {
    start: mapTopItemsPhase(pop?.start_game_items, itemMap, 4),
    early: mapTopItemsPhase(pop?.early_game_items, itemMap, 4),
    mid: mapTopItemsPhase(pop?.mid_game_items, itemMap, 4),
    late: mapTopItemsPhase(pop?.late_game_items, itemMap, 4),
  };

  const heroIconUrl = hero.icon
    ? hero.icon.startsWith('http')
      ? hero.icon
      : `https://cdn.cloudflare.steamstatic.com${hero.icon.replace(/\?$/, '')}`
    : undefined;
  const sourceUrl = `https://www.opendota.com/heroes/${hero.id}`;

  const dotaMeta: SearchDotaMetaCard = {
    heroId: hero.id,
    heroName: hero.localized_name,
    ...(heroIconUrl ? { heroIconUrl } : {}),
    roles: hero.roles,
    primaryAttr: hero.primary_attr,
    ...(proWinRate !== undefined ? { proWinRate } : {}),
    ...(pubWinRate !== undefined ? { pubWinRate } : {}),
    ...(pubPick > 0 ? { pubPickCount: pubPick } : {}),
    topItems,
    sourceUrl,
  };

  const statParts: string[] = [];
  if (pubWinRate !== undefined) statParts.push(`Пабы WR: ${pubWinRate}% (${pubPick.toLocaleString('ru-RU')} игр)`);
  if (proWinRate !== undefined) statParts.push(`Про-сцена WR: ${proWinRate}%`);
  if (hero.roles.length > 0) statParts.push(`Роли: ${hero.roles.join(', ')}`);
  if (topItems.early.length > 0) statParts.push(`Ранняя игра: ${topItems.early.join(', ')}`);
  if (topItems.mid.length > 0) statParts.push(`Мид-гейм: ${topItems.mid.join(', ')}`);
  if (topItems.late.length > 0) statParts.push(`Лейт: ${topItems.late.join(', ')}`);

  return {
    dotaMeta,
    matchedHeroEnglishName: hero.localized_name,
    sources: [
      {
        title: `OpenDota · ${hero.localized_name} — живая мета и билд`,
        url: sourceUrl,
        domain: 'opendota.com',
        snippet: statParts.join(' | '),
        kind: 'opendota',
      },
    ],
  };
}

async function getCheapSharkStoreMap(): Promise<Map<string, string>> {
  const cached = dataCache.get('cheapshark:storesMap');
  if (cached instanceof Map) return cached as Map<string, string>;

  const raw = await fetchJsonCached<unknown>(
    'cheapshark:stores',
    'https://www.cheapshark.com/api/1.0/stores',
    CHEAPSHARK_STORES_TTL_MS,
  );
  const map = new Map<string, string>();
  if (Array.isArray(raw)) {
    for (const s of raw) {
      if (!isRecord(s)) continue;
      const id = typeof s['storeID'] === 'string' ? s['storeID'] : '';
      const name = typeof s['storeName'] === 'string' ? s['storeName'] : '';
      if (id && name) map.set(id, name);
    }
  }
  if (map.size > 0) {
    dataCache.set('cheapshark:storesMap', map, CHEAPSHARK_STORES_TTL_MS);
  }
  return map;
}

interface CheapSharkBundleResult {
  deals: SearchDealItem[];
  sources: RawSourceItem[];
}

async function fetchCheapSharkBundle(term: string, mode: GamingSearchMode): Promise<CheapSharkBundleResult> {
  const clean = term.trim();
  if (clean.length < 2) return { deals: [], sources: [] };

  const gamesUrl = `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(clean)}&limit=5`;
  const dealsUrl = `https://www.cheapshark.com/api/1.0/deals?title=${encodeURIComponent(clean)}&sortBy=Savings&pageSize=4`;

  const [gamesRaw, dealsRaw, storeMap] = await Promise.all([
    fetchJsonCached<unknown>(`cheapshark:games:${clean.toLowerCase()}`, gamesUrl),
    mode === 'deals'
      ? fetchJsonCached<unknown>(`cheapshark:deals:${clean.toLowerCase()}`, dealsUrl)
      : Promise.resolve(null),
    mode === 'deals' ? getCheapSharkStoreMap() : Promise.resolve(new Map<string, string>()),
  ]);

  const deals: SearchDealItem[] = [];
  const seenKeys = new Set<string>();

  if (Array.isArray(dealsRaw)) {
    for (const row of dealsRaw) {
      if (!isRecord(row)) continue;
      const title = typeof row['title'] === 'string' ? row['title'].trim() : '';
      const salePrice = typeof row['salePrice'] === 'string' ? row['salePrice'].trim() : '';
      const normalPrice = typeof row['normalPrice'] === 'string' ? row['normalPrice'].trim() : undefined;
      const dealId = typeof row['dealID'] === 'string' ? row['dealID'].trim() : '';
      const thumb = typeof row['thumb'] === 'string' && isSafeHttpUrl(row['thumb']) ? row['thumb'] : undefined;
      const storeId = typeof row['storeID'] === 'string' ? row['storeID'] : '';
      const savingsNum = typeof row['savings'] === 'string' ? Math.round(Number(row['savings'])) : undefined;
      if (!title || !salePrice || !dealId) continue;

      const dedupeKey = `${title.toLowerCase()}|${salePrice}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const storeName = storeId ? storeMap.get(storeId) : undefined;
      const safeDealId = /%[0-9a-f]{2}/i.test(dealId)
        ? dealId.replace(/[^A-Za-z0-9%._~-]/g, '')
        : encodeURIComponent(dealId);
      deals.push({
        title,
        cheapestPriceUsd: salePrice,
        ...(normalPrice && normalPrice !== salePrice ? { retailPriceUsd: normalPrice } : {}),
        ...(savingsNum !== undefined && Number.isFinite(savingsNum) && savingsNum > 0
          ? { savingsPct: savingsNum }
          : {}),
        ...(thumb ? { thumb } : {}),
        dealUrl: `https://www.cheapshark.com/redirect?dealID=${safeDealId}`,
        ...(storeName ? { storeName } : {}),
      });
    }
  }

  if (Array.isArray(gamesRaw)) {
    for (const row of gamesRaw) {
      if (!isRecord(row)) continue;
      const title = typeof row['external'] === 'string' ? row['external'].trim() : '';
      const cheapest = typeof row['cheapest'] === 'string' ? row['cheapest'].trim() : '';
      const dealId = typeof row['cheapestDealID'] === 'string' ? row['cheapestDealID'].trim() : '';
      const thumb = typeof row['thumb'] === 'string' && isSafeHttpUrl(row['thumb']) ? row['thumb'] : undefined;
      if (!title || !cheapest || !dealId) continue;

      const dedupeKey = `${title.toLowerCase()}|${cheapest}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const safeDealId = /%[0-9a-f]{2}/i.test(dealId)
        ? dealId.replace(/[^A-Za-z0-9%._~-]/g, '')
        : encodeURIComponent(dealId);
      deals.push({
        title,
        cheapestPriceUsd: cheapest,
        ...(thumb ? { thumb } : {}),
        dealUrl: `https://www.cheapshark.com/redirect?dealID=${safeDealId}`,
      });
      if (deals.length >= 5) break;
    }
  }

  const trimmedDeals = deals.slice(0, 5);
  if (trimmedDeals.length === 0) {
    return { deals: [], sources: [] };
  }

  const snippet = trimmedDeals
    .slice(0, 4)
    .map((d) => {
      const saveStr = d.savingsPct ? ` (-${d.savingsPct}%)` : '';
      const storeStr = d.storeName ? ` · ${d.storeName}` : '';
      return `${d.title}: $${d.cheapestPriceUsd}${saveStr}${storeStr}`;
    })
    .join(' | ');

  return {
    deals: trimmedDeals,
    sources: [
      {
        title: `CheapShark · Скидки и минимальные цены: ${clean}`,
        url: `https://www.cheapshark.com/search#q:${encodeURIComponent(clean)}`,
        domain: 'cheapshark.com',
        snippet,
        kind: 'cheapshark',
      },
    ],
  };
}

function buildEnglishWikiQuery(rawQuery: string, matchedHeroEnglishName: string | null): string {
  if (matchedHeroEnglishName) {
    return matchedHeroEnglishName;
  }

  const norm = normalizeQueryText(rawQuery);
  const translated: string[] = [];
  for (const [ru, en] of RU_TO_EN_WIKI_TERMS) {
    if (containsTokenPhrase(norm, ru)) {
      translated.push(en);
    }
  }
  if (translated.length > 0) {
    return translated.slice(0, 3).join(' ');
  }

  return extractSearchTermForStore(rawQuery) || rawQuery.trim().slice(0, 80);
}

async function queryMediaWiki(
  apiUrl: string,
  pageBase: string,
  searchTerm: string,
  kind: 'wiki' | 'wikipedia',
  limit = 2,
): Promise<RawSourceItem[]> {
  const clean = searchTerm.trim();
  if (clean.length < 2) return [];

  const searchUrl = `${apiUrl}?action=query&list=search&srsearch=${encodeURIComponent(clean)}&format=json&srlimit=3&utf8=1`;
  const searchData = await fetchJsonCached<unknown>(`mw:s:${apiUrl}:${clean.toLowerCase()}`, searchUrl);

  if (!isRecord(searchData) || !isRecord(searchData['query']) || !Array.isArray(searchData['query']['search'])) {
    return [];
  }

  const hits: { pageid: number; title: string; snippet: string }[] = [];
  for (const item of searchData['query']['search']) {
    if (!isRecord(item)) continue;
    const pageid = item['pageid'];
    const title = item['title'];
    const snippet = typeof item['snippet'] === 'string' ? stripBbCodeAndHtml(item['snippet'], 260) : '';
    if (typeof pageid === 'number' && typeof title === 'string' && title.trim()) {
      hits.push({ pageid, title: title.trim(), snippet });
    }
    if (hits.length >= limit) break;
  }

  if (hits.length === 0) return [];

  const pageIds = hits.map((h) => h.pageid).join('|');
  const extractUrl = `${apiUrl}?action=query&prop=extracts&exintro=1&explaintext=1&exchars=550&pageids=${encodeURIComponent(pageIds)}&format=json`;
  const extractData = await fetchJsonCached<unknown>(`mw:e:${apiUrl}:${pageIds}`, extractUrl);
  const pagesObj =
    isRecord(extractData) && isRecord(extractData['query']) && isRecord(extractData['query']['pages'])
      ? extractData['query']['pages']
      : null;

  const sources: RawSourceItem[] = [];
  for (const hit of hits) {
    let extractText = '';
    if (pagesObj) {
      const pageEntry = pagesObj[String(hit.pageid)];
      if (isRecord(pageEntry) && typeof pageEntry['extract'] === 'string') {
        extractText = pageEntry['extract'].replace(/\s+/g, ' ').trim();
      }
    }
    const finalSnippet = (extractText || hit.snippet || hit.title).slice(0, 440);
    const pageUrl = `${pageBase}${encodeURIComponent(hit.title.replace(/ /g, '_'))}`;
    sources.push({
      title: hit.title,
      url: pageUrl,
      domain: extractDomain(pageUrl),
      snippet: finalSnippet,
      kind,
    });
  }

  return sources;
}

async function fetchWikiAndWikipediaSources(
  detectedGame: GamingSearchGameId,
  mode: GamingSearchMode,
  rawQuery: string,
  matchedHeroEnglishName: string | null,
): Promise<RawSourceItem[]> {
  const wikiSpec = detectedGame !== 'auto' ? GAME_WIKI_ENDPOINTS[detectedGame] : undefined;
  const wikiTerm = buildEnglishWikiQuery(rawQuery, matchedHeroEnglishName);
  const ruTerm = rawQuery.replace(STORE_FILLER_WORDS_RE, ' ').replace(/\s+/g, ' ').trim() || rawQuery.trim();

  const tasks: Promise<RawSourceItem[]>[] = [];

  if (wikiSpec) {
    tasks.push(queryMediaWiki(wikiSpec.api, wikiSpec.pageBase, wikiTerm, 'wiki', 2));
  }

  const shouldQueryRuWiki =
    !wikiSpec || detectedGame === 'auto' || detectedGame === 'deadlock' || mode === 'web' || mode === 'fps' || mode === 'guide';

  if (shouldQueryRuWiki) {
    tasks.push(
      queryMediaWiki('https://ru.wikipedia.org/w/api.php', 'https://ru.wikipedia.org/wiki/', ruTerm.slice(0, 80), 'wikipedia', 2),
    );
  }

  const results = await Promise.all(tasks);
  const combined = results.flat();

  if (combined.length < 2) {
    const enTerm = wikiTerm.slice(0, 80);
    if (enTerm.length >= 2) {
      const enWiki = await queryMediaWiki(
        'https://en.wikipedia.org/w/api.php',
        'https://en.wikipedia.org/wiki/',
        enTerm,
        'wikipedia',
        2,
      );
      combined.push(...enWiki);
    }
  }

  return combined;
}

function finalizeSources(rawSources: readonly RawSourceItem[], maxSources = 8): SearchSourceItem[] {
  const seen = new Set<string>();
  const finalized: SearchSourceItem[] = [];
  for (const src of rawSources) {
    if (!isSafeHttpUrl(src.url)) continue;
    const key = src.url.toLowerCase().replace(/\/+$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    finalized.push({
      index: finalized.length + 1,
      title: src.title.slice(0, 140),
      url: src.url,
      domain: src.domain,
      snippet: src.snippet.slice(0, 440),
      kind: src.kind,
      ...(src.publishedAt ? { publishedAt: src.publishedAt } : {}),
    });
    if (finalized.length >= maxSources) break;
  }
  return finalized;
}

function parseVisionImage(
  imageBase64?: string,
  imageMime?: SupportedImageMime,
): { data: string; mimeType: SupportedImageMime } | null {
  if (!imageBase64) return null;
  let raw = imageBase64.trim();
  if (!raw) return null;

  let detectedMime: SupportedImageMime = imageMime ?? 'image/jpeg';
  const dataUriMatch = raw.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/i);
  if (dataUriMatch?.[1] && dataUriMatch[2]) {
    const lowerMime = dataUriMatch[1].toLowerCase();
    if (
      lowerMime === 'image/png' ||
      lowerMime === 'image/jpeg' ||
      lowerMime === 'image/webp' ||
      lowerMime === 'image/gif'
    ) {
      detectedMime = imageMime ?? lowerMime;
    }
    raw = dataUriMatch[2];
  } else {
    raw = raw.replace(/^data:[^;]+;base64,/i, '');
  }

  raw = raw.replace(/\s+/g, '');
  if (raw.length < 32 || raw.length > MAX_IMAGE_BASE64_CHARS) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(raw)) return null;

  return { data: raw, mimeType: detectedMime };
}

function buildSearchSystemPrompt(
  mode: GamingSearchMode,
  detectedGameLabel: string,
  hasImage: boolean,
): string {
  const modeGuidance: Record<GamingSearchMode, string> = {
    build:
      'Фокус: актуальный мета-билд, порядок предметов/артефактов по стадиям, синергии, сильные/слабые матчапы и практические советы.',
    patch:
      'Фокус: свежие изменения патчей, главные нерфы/баффы, что изменилось в мете и на что обратить внимание прямо сейчас.',
    guide:
      'Фокус: понятный пошаговый гайд, механики, квесты, локации, цифры и проверенные факты из вики.',
    deals:
      'Фокус: актуальные цены, скидки, сравнение магазинов, стоит ли брать сейчас и на какие издания обратить внимание.',
    fps:
      'Фокус: конкретные настройки графики, параметры запуска, устранение статтеров/лагов/вылетов и прирост FPS.',
    web:
      'Фокус: точный, структурированный ответ на игровой или околоигровой вопрос на основе найденных источников.',
  };

  const visionNote = hasImage
    ? 'Пользователь приложил игровой скриншот: обязательно разбери, что видно на экране (герои, предметы, счёт, статы, ошибка, настройки) и дай конкретные рекомендации.'
    : '';

  return [
    'Ты Giga Search · Gaming Edition — элитный игровой ИИ-поисковик на движке Gemini Helium.',
    `Контекст игры: ${detectedGameLabel}. Режим: ${mode}. ${modeGuidance[mode]}`,
    visionNote,
    'Правила ответа:',
    '- Отвечай на русском языке, лаконично, структурно, без воды и вступлений.',
    '- Используй чистый Markdown: заголовки ###, списки, **жирные** названия предметов, цифр и ключевых выводов.',
    '- Опирайся на переданные живые данные (Steam, OpenDota, CheapShark, Wiki) и ставь ссылки на источники в квадратных скобках [1], [2] строго в пределах переданных номеров.',
    '- Никогда не выдумывай несуществующие номера источников или URL.',
    '- В самом конце ответа добавь отдельную строку ровно: ---FOLLOWUPS---',
    '- После строки ---FOLLOWUPS--- напиши ровно 3 коротких, конкретных вопроса на русском для продолжения диалога (по одному на строку, без нумерации и маркеров).',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildLiveContextBlock(
  query: string,
  gameCard: SearchGameCard | null,
  dotaMeta: SearchDotaMetaCard | null,
  deals: readonly SearchDealItem[],
  sources: readonly SearchSourceItem[],
): string {
  const lines: string[] = [`Запрос пользователя: ${query}`];

  if (gameCard) {
    const cardParts = [`Игра: ${gameCard.title}`];
    if (gameCard.currentPlayers !== undefined) {
      cardParts.push(`Онлайн в Steam: ${gameCard.currentPlayers.toLocaleString('ru-RU')}`);
    }
    if (gameCard.priceText) {
      cardParts.push(
        gameCard.discountPercent
          ? `Цена Steam: ${gameCard.priceText} (-${gameCard.discountPercent}%)`
          : `Цена Steam: ${gameCard.priceText}`,
      );
    }
    if (gameCard.latestPatchTitle) {
      cardParts.push(
        `Последняя новость/патч: "${gameCard.latestPatchTitle}"${gameCard.latestPatchDate ? ` (${gameCard.latestPatchDate})` : ''}`,
      );
    }
    lines.push('', 'Живые данные Steam:', cardParts.join(' | '));
  }

  if (dotaMeta) {
    lines.push('', `Живая статистика OpenDota по герою ${dotaMeta.heroName}:`);
    lines.push(
      `Атрибут: ${dotaMeta.primaryAttr.toUpperCase()} | Роли: ${dotaMeta.roles.join(', ') || '—'}${
        dotaMeta.pubWinRate !== undefined ? ` | Пабы WR: ${dotaMeta.pubWinRate}%` : ''
      }${dotaMeta.proWinRate !== undefined ? ` | Про WR: ${dotaMeta.proWinRate}%` : ''}`,
    );
    if (dotaMeta.topItems.start.length > 0) lines.push(`Старт: ${dotaMeta.topItems.start.join(', ')}`);
    if (dotaMeta.topItems.early.length > 0) lines.push(`Ранняя игра: ${dotaMeta.topItems.early.join(', ')}`);
    if (dotaMeta.topItems.mid.length > 0) lines.push(`Мид-гейм: ${dotaMeta.topItems.mid.join(', ')}`);
    if (dotaMeta.topItems.late.length > 0) lines.push(`Лейт-гейм: ${dotaMeta.topItems.late.join(', ')}`);
  }

  if (deals.length > 0) {
    lines.push('', 'Живые цены CheapShark:');
    for (const d of deals) {
      const orig = d.retailPriceUsd ? ` (обычно $${d.retailPriceUsd})` : '';
      const sav = d.savingsPct ? ` -${d.savingsPct}%` : '';
      const st = d.storeName ? ` [${d.storeName}]` : '';
      lines.push(`- ${d.title}: $${d.cheapestPriceUsd}${orig}${sav}${st}`);
    }
  }

  if (sources.length > 0) {
    lines.push('', 'Пронумерованные источники (цитируй через [N]):');
    for (const s of sources) {
      const dateTag = s.publishedAt ? ` (${s.publishedAt})` : '';
      lines.push(`[${s.index}] ${s.title}${dateTag} — ${s.domain}: ${s.snippet}`);
    }
  } else {
    lines.push('', 'Внешних источников не найдено — отвечай на основе актуальных игровых знаний и честно отметь, если нужны уточнения.');
  }

  return lines.join('\n');
}

function buildFallbackFollowUps(
  detectedGame: GamingSearchGameId,
  mode: GamingSearchMode,
  dotaMeta: SearchDotaMetaCard | null,
  gameCard: SearchGameCard | null,
): string[] {
  if (dotaMeta) {
    return [
      `Кто лучше всего контрит ${dotaMeta.heroName} на линии и в лейте?`,
      `Какие аспекты и таланты брать на ${dotaMeta.heroName}?`,
      `Ситуативные предметы на ${dotaMeta.heroName} против магов и физ-урона`,
    ];
  }
  const title = gameCard?.title || (detectedGame !== 'auto' ? GAME_LABELS[detectedGame] : 'эту игру');
  if (mode === 'deals') {
    return [
      `Стоит ли брать Deluxe-издание ${title} или хватит базы?`,
      `Похожие игры на ${title} с хорошими скидками`,
      `Какие системные требования у ${title}?`,
    ];
  }
  if (mode === 'patch') {
    return [
      `Кто сильнее всего вырос в мете ${title} после патча?`,
      `Какие главные нерфы в последнем обновлении ${title}?`,
      `Лучший билд под текущий патч ${title}`,
    ];
  }
  if (mode === 'fps') {
    return [
      `Оптимальные параметры запуска для ${title}`,
      `Как убрать статтеры и микрофризы в ${title}?`,
      `Лучшие настройки графики для стабильного FPS в ${title}`,
    ];
  }
  return [
    `Какие главные ошибки новичков в ${title}?`,
    `Что изменилось в последнем патче ${title}?`,
    `Оптимальные настройки графики и FPS для ${title}`,
  ];
}

function splitAnswerAndFollowUps(
  rawText: string,
  fallbackFollowUps: readonly string[],
): { answer: string; followUps: string[] } {
  const parts = rawText.split(/\r?\n?\s*---FOLLOWUPS---\s*\r?\n?/i);
  const answer = (parts[0] ?? rawText).trim();
  const followUps: string[] = [];

  if (parts[1]) {
    const rawLines = parts[1].split(/\r?\n/);
    for (const line of rawLines) {
      const cleaned = line
        .replace(/^\s*(?:[-*•]+|\d+[.)])\s*/, '')
        .replace(/^[«"'`]+|[»"'`]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const endsAbruptly = /(?:^|\s)(?:и|в|на|с|по|для|при|или|без|как|что|под|над|к|от|до|из|о|об)$/i.test(cleaned);
      if (cleaned.length >= 14 && cleaned.length <= 140 && !endsAbruptly) {
        followUps.push(cleaned);
      }
      if (followUps.length >= 3) break;
    }
  }

  for (const fb of fallbackFollowUps) {
    if (followUps.length >= 3) break;
    if (!followUps.some((f) => f.toLowerCase() === fb.toLowerCase())) {
      followUps.push(fb);
    }
  }

  return { answer, followUps: followUps.slice(0, 3) };
}

async function callGeminiSearch(
  apiKey: string,
  systemPrompt: string,
  history: readonly GamingSearchHistoryTurn[],
  userContextPrompt: string,
  image: { data: string; mimeType: SupportedImageMime } | null,
): Promise<{ text: string; model: string; usedVision: boolean } | null> {
  const models = getGeminiModelCascade();
  const contents: unknown[] = [];

  for (const turn of history.slice(-6)) {
    contents.push({ role: 'user', parts: [{ text: turn.query.slice(0, 400) }] });
    contents.push({ role: 'model', parts: [{ text: turn.answerSummary.slice(0, 900) }] });
  }

  const userParts: unknown[] = [{ text: userContextPrompt }];
  if (image) {
    userParts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }
  contents.push({ role: 'user', parts: userParts });

  for (const model of models) {
    const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 2400,
          },
        }),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      });
      if (!res.ok) continue;
      const data: unknown = await res.json();
      if (!isRecord(data) || !Array.isArray(data['candidates']) || data['candidates'].length === 0) {
        continue;
      }
      const first = data['candidates'][0];
      if (!isRecord(first) || !isRecord(first['content']) || !Array.isArray(first['content']['parts'])) {
        continue;
      }
      const chunks: string[] = [];
      for (const part of first['content']['parts']) {
        if (isRecord(part) && typeof part['text'] === 'string' && part['text'].trim()) {
          chunks.push(part['text']);
        }
      }
      const text = chunks.join('\n').trim();
      if (text) {
        return { text, model, usedVision: Boolean(image) };
      }
    } catch {
      // Try next model in cascade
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

async function callGroqSearch(
  apiKey: string,
  systemPrompt: string,
  history: readonly GamingSearchHistoryTurn[],
  userContextPrompt: string,
): Promise<string | null> {
  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
  ];
  for (const turn of history.slice(-6)) {
    messages.push({ role: 'user', content: turn.query.slice(0, 400) });
    messages.push({ role: 'assistant', content: turn.answerSummary.slice(0, 900) });
  }
  messages.push({ role: 'user', content: userContextPrompt });

  try {
    const res = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: 0.4,
        max_tokens: 1500,
      }),
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    });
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

async function callPollinationsSearch(
  systemPrompt: string,
  userContextPrompt: string,
): Promise<string | null> {
  const models = ['openai', 'mistral', 'llama'] as const;
  for (const model of models) {
    try {
      const seed = Math.floor(Math.random() * 1_000_000) + 1;
      const res = await fetch(POLLINATIONS_ENDPOINT, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'text/plain, application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContextPrompt.slice(0, 4000) },
          ],
          model,
          seed,
        }),
        signal: AbortSignal.timeout(POLLINATIONS_TIMEOUT_MS),
      });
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

function buildDeterministicLocalSummary(
  query: string,
  detectedGameLabel: string,
  gameCard: SearchGameCard | null,
  dotaMeta: SearchDotaMetaCard | null,
  deals: readonly SearchDealItem[],
  sources: readonly SearchSourceItem[],
  hasImage: boolean,
): string {
  const sections: string[] = [`### Игровая сводка: ${query}`];

  if (hasImage) {
    sections.push(
      '> Анализ скриншота через **Gemini Helium Vision** сейчас недоступен (нет активного `GEMINI_API_KEY` или превышен лимит). Ниже — живые факты из игровых API.',
    );
  }

  if (gameCard) {
    const bullets: string[] = [`- **Игра:** ${gameCard.title}`];
    if (gameCard.currentPlayers !== undefined) {
      bullets.push(`- **Онлайн в Steam:** **${gameCard.currentPlayers.toLocaleString('ru-RU')}** игроков`);
    }
    if (gameCard.priceText) {
      bullets.push(
        `- **Цена в Steam:** **${gameCard.priceText}**${gameCard.discountPercent ? ` (скидка **-${gameCard.discountPercent}%**)` : ''}`,
      );
    }
    if (gameCard.latestPatchTitle) {
      bullets.push(
        `- **Свежий патч / новость:** ${gameCard.latestPatchTitle}${gameCard.latestPatchDate ? ` (${gameCard.latestPatchDate})` : ''}`,
      );
    }
    sections.push(`### Steam · ${detectedGameLabel}\n${bullets.join('\n')}`);
  }

  if (dotaMeta) {
    const dotaSource = sources.find((s) => s.kind === 'opendota');
    const cite = dotaSource ? ` [${dotaSource.index}]` : '';
    const lines: string[] = [];
    if (dotaMeta.pubWinRate !== undefined) {
      lines.push(
        `- **Пабы:** винрейт **${dotaMeta.pubWinRate}%**${dotaMeta.pubPickCount ? ` (${dotaMeta.pubPickCount.toLocaleString('ru-RU')} матчей)` : ''}${cite}`,
      );
    }
    if (dotaMeta.proWinRate !== undefined) {
      lines.push(`- **Про-сцена:** винрейт **${dotaMeta.proWinRate}%**${cite}`);
    }
    if (dotaMeta.roles.length > 0) {
      lines.push(`- **Роли:** ${dotaMeta.roles.join(', ')}`);
    }
    if (dotaMeta.topItems.start.length > 0) lines.push(`- **Старт:** ${dotaMeta.topItems.start.join(', ')}`);
    if (dotaMeta.topItems.early.length > 0) lines.push(`- **Ранняя игра:** ${dotaMeta.topItems.early.join(', ')}`);
    if (dotaMeta.topItems.mid.length > 0) lines.push(`- **Мид-гейм:** ${dotaMeta.topItems.mid.join(', ')}`);
    if (dotaMeta.topItems.late.length > 0) lines.push(`- **Лейт-гейм:** ${dotaMeta.topItems.late.join(', ')}`);
    sections.push(`### Мета-билд OpenDota · ${dotaMeta.heroName}\n${lines.join('\n')}`);
  }

  if (deals.length > 0) {
    const dealSource = sources.find((s) => s.kind === 'cheapshark');
    const cite = dealSource ? ` [${dealSource.index}]` : '';
    const dealLines = deals.slice(0, 4).map((d) => {
      const save = d.savingsPct ? ` (**-${d.savingsPct}%**)` : '';
      const store = d.storeName ? ` · ${d.storeName}` : '';
      return `- **${d.title}** — **$${d.cheapestPriceUsd}**${save}${store}${cite}`;
    });
    sections.push(`### Лучшие цены и скидки\n${dealLines.join('\n')}`);
  }

  const factSources = sources.filter((s) => s.kind !== 'cheapshark').slice(0, 4);
  if (factSources.length > 0) {
    const lines = factSources.map((s) => `- **${s.title}** [${s.index}]: ${s.snippet}`);
    sections.push(`### Ключевые факты из источников\n${lines.join('\n')}`);
  } else if (!gameCard && !dotaMeta && deals.length === 0) {
    sections.push(
      'Не удалось получить живые данные от внешних API и ИИ-моделей. Попробуй уточнить название игры/героя или повторить запрос через минуту.',
    );
  }

  return sections.join('\n\n');
}

export async function fetchSearchSuggestions(q: string): Promise<string[]> {
  const trimmed = q.trim();
  const norm = normalizeQueryText(trimmed);

  const localMatches = norm
    ? LOCAL_GAMING_SUGGESTIONS.filter((s) => normalizeQueryText(s).includes(norm))
    : [...LOCAL_GAMING_SUGGESTIONS.slice(0, 7)];

  if (!trimmed) {
    return localMatches.slice(0, 7);
  }

  const cacheKey = `suggest:${norm}`;
  const cached = dataCache.get(cacheKey);
  if (Array.isArray(cached)) {
    return cached as string[];
  }

  const remoteSuggestions: string[] = [];
  try {
    const url = `https://suggest.yandex.ru/suggest-ya.cgi?part=${encodeURIComponent(trimmed)}&uil=ru&v=4`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json, text/plain',
        'user-agent': USER_AGENT,
      },
      signal: AbortSignal.timeout(SUGGEST_TIMEOUT_MS),
    });
    if (res.ok) {
      const payload: unknown = await res.json();
      if (Array.isArray(payload) && Array.isArray(payload[1])) {
        for (const entry of payload[1] as unknown[]) {
          let candidate = '';
          if (typeof entry === 'string') {
            candidate = entry;
          } else if (Array.isArray(entry)) {
            if (typeof entry[1] === 'string' && entry[1].trim()) {
              candidate = entry[1];
            } else {
              const firstStr = entry.find(
                (v): v is string => typeof v === 'string' && v.trim().length >= 2 && !/^https?:\/\//i.test(v.trim()),
              );
              if (firstStr) candidate = firstStr;
            }
          }
          const clean = stripBbCodeAndHtml(candidate, 100);
          if (clean.length >= 2) {
            remoteSuggestions.push(clean);
          }
        }
      }
    }
  } catch {
    // Graceful fallback to local matches
  }

  const merged: string[] = [];
  const seen = new Set<string>();
  for (const item of [...localMatches, ...remoteSuggestions]) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
    if (merged.length >= 7) break;
  }

  dataCache.set(cacheKey, merged, SUGGEST_CACHE_TTL_MS);
  return merged;
}

export async function runGigaGamingSearch(req: GamingSearchRequest): Promise<GamingSearchResult> {
  const startedAt = Date.now();
  const query = req.query.trim();
  const detectedGame = detectGame(query, req.game);
  const mode = detectMode(query, req.mode);
  const detectedGameLabel = GAME_LABELS[detectedGame];
  const history = req.history ?? [];
  const parsedImage = parseVisionImage(req.imageBase64, req.imageMime);

  // Run Steam + OpenDota in parallel first so matched hero name & resolved Steam title enrich Wiki & CheapShark
  const [steamBundle, openDotaBundle] = await Promise.all([
    fetchSteamBundle(detectedGame, query, mode),
    detectedGame === 'dota2'
      ? fetchOpenDotaBundle(query)
      : Promise.resolve<OpenDotaBundleResult>({ dotaMeta: null, sources: [], matchedHeroEnglishName: null }),
  ]);

  const shouldFetchDeals =
    mode === 'deals' ||
    (!FREE_TO_PLAY_GAMES.has(detectedGame) && Boolean(steamBundle.resolvedTitle));

  const dealsTerm =
    steamBundle.resolvedTitle ||
    (detectedGame !== 'auto' ? GAME_LABELS[detectedGame] : extractSearchTermForStore(query));

  const [wikiSources, cheapSharkBundle] = await Promise.all([
    fetchWikiAndWikipediaSources(detectedGame, mode, query, openDotaBundle.matchedHeroEnglishName),
    shouldFetchDeals && dealsTerm
      ? fetchCheapSharkBundle(dealsTerm, mode)
      : Promise.resolve<CheapSharkBundleResult>({ deals: [], sources: [] }),
  ]);

  const sources = finalizeSources(
    [
      ...openDotaBundle.sources,
      ...steamBundle.sources,
      ...wikiSources,
      ...cheapSharkBundle.sources,
    ],
    8,
  );

  const fallbackFollowUps = buildFallbackFollowUps(
    detectedGame,
    mode,
    openDotaBundle.dotaMeta,
    steamBundle.gameCard,
  );

  const systemPrompt = buildSearchSystemPrompt(mode, detectedGameLabel, Boolean(parsedImage));
  const userContextPrompt = buildLiveContextBlock(
    query,
    steamBundle.gameCard,
    openDotaBundle.dotaMeta,
    cheapSharkBundle.deals,
    sources,
  );

  let rawAnswer = '';
  let provider = 'local';
  let model = 'live-aggregator';
  let usedVision = false;

  // 1) Primary LLM: Gemini (gemini-helium -> gemini-3.5-flash-lite) + Vision
  const geminiKey = getGeminiApiKey();
  if (geminiKey) {
    const geminiRes = await callGeminiSearch(geminiKey, systemPrompt, history, userContextPrompt, parsedImage);
    if (geminiRes) {
      rawAnswer = geminiRes.text;
      provider = 'gemini';
      model = geminiRes.model;
      usedVision = geminiRes.usedVision;
    }
  }

  // 2) Secondary LLM: Groq
  if (!rawAnswer) {
    const groqKey = getGroqApiKey();
    if (groqKey) {
      const groqText = await callGroqSearch(groqKey, systemPrompt, history, userContextPrompt);
      if (groqText) {
        rawAnswer = groqText;
        provider = 'groq';
        model = GROQ_MODEL;
      }
    }
  }

  // 3) Keyless fallback: Pollinations
  if (!rawAnswer) {
    const pollinationsText = await callPollinationsSearch(systemPrompt, userContextPrompt);
    if (pollinationsText) {
      rawAnswer = pollinationsText;
      provider = 'pollinations';
      model = 'free-llm';
    }
  }

  // 4) Guaranteed deterministic local fallback
  let answer = '';
  let followUps: string[] = [...fallbackFollowUps];
  if (rawAnswer) {
    const split = splitAnswerAndFollowUps(rawAnswer, fallbackFollowUps);
    answer = split.answer;
    followUps = split.followUps;
  } else {
    answer = buildDeterministicLocalSummary(
      query,
      detectedGameLabel,
      steamBundle.gameCard,
      openDotaBundle.dotaMeta,
      cheapSharkBundle.deals,
      sources,
      Boolean(parsedImage),
    );
  }

  return {
    query,
    mode,
    detectedGame,
    detectedGameLabel,
    answer,
    followUps,
    sources,
    gameCard: steamBundle.gameCard,
    dotaMeta: openDotaBundle.dotaMeta,
    deals: cheapSharkBundle.deals,
    usedVision,
    provider,
    model,
    elapsedMs: Math.max(1, Date.now() - startedAt),
  };
}
