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
  kind:
    | 'steam_news'
    | 'steam_store'
    | 'opendota'
    | 'deadlock_api'
    | 'valorant_api'
    | 'wiki'
    | 'cheapshark'
    | 'wikipedia';
  publishedAt?: string;
  providerLabel?: string;
  thumbnailUrl?: string;
}

export interface TelemetryAbility {
  key?: string;
  name: string;
  iconUrl: string;
  desc?: string;
}

export interface TelemetryKpi {
  label: string;
  value: string;
  sub?: string;
  tone?: 'good' | 'bad' | 'gold' | 'neutral';
}

export interface TelemetryRankBar {
  label: string;
  winRate: number;
  picks?: number;
}

export interface TelemetryItem {
  name: string;
  iconUrl: string;
  cost?: number;
  statText?: string;
  ratio?: '4:3' | '1:1';
  desc?: string;
}

export interface TelemetryPhase {
  id: string;
  label: string;
  items: TelemetryItem[];
}

export interface TelemetryMatchup {
  name: string;
  portraitUrl: string;
  portraitRatio?: '16:9' | '1:1';
  winRate: number;
  deltaPct?: number;
  matches: number;
  pivotQuery: string;
}

export interface SearchTelemetryBoard {
  gameId: Exclude<GamingSearchGameId, 'auto'> | 'custom';
  entityType: 'hero' | 'agent' | 'weapon' | 'entity';
  name: string;
  subtitle?: string;
  portraitUrl?: string;
  portraitRatio?: '16:9' | '1:1';
  badge?: {
    label: string;
    tone?: 'str' | 'agi' | 'int' | 'uni' | 'cyan' | 'gold';
    iconUrl?: string;
  };
  tags?: string[];
  abilities?: TelemetryAbility[];
  kpis: TelemetryKpi[];
  rankBrackets?: TelemetryRankBar[];
  phases?: TelemetryPhase[];
  strongAgainst?: TelemetryMatchup[];
  counters?: TelemetryMatchup[];
  synergies?: TelemetryMatchup[];
  sourceLabel?: string;
  sourceUrl?: string;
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
  telemetry: SearchTelemetryBoard | null;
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
const OPENDOTA_BENCHMARKS_TTL_MS = 60 * 60_000;
const OPENDOTA_ITEMS_TTL_MS = 6 * 60 * 60_000;
const DEADLOCK_ASSETS_TTL_MS = 6 * 60 * 60_000;
const DEADLOCK_ANALYTICS_TTL_MS = 30 * 60_000;
const VALORANT_ASSETS_TTL_MS = 6 * 60 * 60_000;
const CHEAPSHARK_STORES_TTL_MS = 6 * 60 * 60_000;
const STEAM_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com';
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
  { id: 'valorant', aliases: ['valorant', 'валорант', 'вало'] },
  { id: 'deadlock', aliases: ['deadlock', 'дедлок', 'дедлока', 'дедлоке'] },
  { id: 'cs2', aliases: ['counter-strike 2', 'counter-strike', 'counter strike', 'cs2', 'cs 2', 'кс2', 'кс 2', 'csgo', 'ксго', 'контра'] },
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
      'viscous', 'вискоз', 'warden', 'варден', 'lady geist', 'гейст', 'grey talon', 'талон',
      'kelvin', 'кельвин', 'mcginnis', 'макгиннис', 'mo & krill', 'мо и крилл', 'ivy', 'айви',
      'mirage', 'мираж дедлок', 'calico', 'калико', 'sinclair', 'синклер', 'holliday',
      'holiday', 'холидей', 'vyper', 'вайпер дедлок', 'doorman', 'drifter', 'paige',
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
      'raze', 'рейз', 'phoenix', 'феникс', 'yoru', 'йору', 'neon', 'неон', 'gekko', 'гекко',
      'fade', 'фейд', 'breach', 'брич', 'skye', 'скай', 'chamber', 'чембер', 'vyse', 'вайс',
      'tejo', 'waylay', 'astra', 'астра', 'brimstone', 'бримстоун', 'harbor', 'харбор', 'kay/o',
      'vandal', 'вандал', 'phantom', 'фантом', 'operator', 'оператор', 'sheriff', 'шериф',
      'spectre', 'спектр', 'outlaw', 'аутло', 'аскент', 'ascent', 'bind', 'haven', 'viper', 'вайпер',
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

const DEADLOCK_HERO_ALIASES: ReadonlyArray<readonly [string, string]> = [
  ['хейз', 'Haze'],
  ['haze', 'Haze'],
  ['абрамс', 'Abrams'],
  ['abrams', 'Abrams'],
  ['севен', 'Seven'],
  ['seven', 'Seven'],
  ['виндикта', 'Vindicta'],
  ['vindicta', 'Vindicta'],
  ['инфернус', 'Infernus'],
  ['infernus', 'Infernus'],
  ['бибоп', 'Bebop'],
  ['bebop', 'Bebop'],
  ['рейф', 'Wraith'],
  ['wraith', 'Wraith'],
  ['шив', 'Shiv'],
  ['shiv', 'Shiv'],
  ['лэш', 'Lash'],
  ['lash', 'Lash'],
  ['парадокс', 'Paradox'],
  ['paradox', 'Paradox'],
  ['динамо', 'Dynamo'],
  ['dynamo', 'Dynamo'],
  ['покет', 'Pocket'],
  ['pocket', 'Pocket'],
  ['ямато', 'Yamato'],
  ['yamato', 'Yamato'],
  ['вискоз', 'Viscous'],
  ['viscous', 'Viscous'],
  ['варден', 'Warden'],
  ['warden', 'Warden'],
  ['леди гейст', 'Lady Geist'],
  ['гейст', 'Lady Geist'],
  ['lady geist', 'Lady Geist'],
  ['geist', 'Lady Geist'],
  ['грей талон', 'Grey Talon'],
  ['талон', 'Grey Talon'],
  ['grey talon', 'Grey Talon'],
  ['talon', 'Grey Talon'],
  ['кельвин', 'Kelvin'],
  ['kelvin', 'Kelvin'],
  ['макгиннис', 'McGinnis'],
  ['mcginnis', 'McGinnis'],
  ['мо и крилл', 'Mo & Krill'],
  ['мо крилл', 'Mo & Krill'],
  ['mo & krill', 'Mo & Krill'],
  ['mo and krill', 'Mo & Krill'],
  ['айви', 'Ivy'],
  ['ivy', 'Ivy'],
  ['мираж', 'Mirage'],
  ['mirage', 'Mirage'],
  ['калико', 'Calico'],
  ['calico', 'Calico'],
  ['холидей', 'Holliday'],
  ['holliday', 'Holliday'],
  ['holiday', 'Holliday'],
  ['вайпер', 'Vyper'],
  ['vyper', 'Vyper'],
  ['синклер', 'Sinclair'],
  ['sinclair', 'Sinclair'],
  ['мина', 'Mina'],
  ['mina', 'Mina'],
  ['билли', 'Billy'],
  ['billy', 'Billy'],
  ['пейдж', 'Paige'],
  ['paige', 'Paige'],
  ['виктор', 'Victor'],
  ['victor', 'Victor'],
  ['дорман', 'The Doorman'],
  ['doorman', 'The Doorman'],
  ['the doorman', 'The Doorman'],
  ['дрифтер', 'Drifter'],
  ['drifter', 'Drifter'],
];

const VALORANT_AGENT_ALIASES: ReadonlyArray<readonly [string, string]> = [
  ['джетт', 'Jett'],
  ['jett', 'Jett'],
  ['рейна', 'Reyna'],
  ['reyna', 'Reyna'],
  ['омен', 'Omen'],
  ['omen', 'Omen'],
  ['сова', 'Sova'],
  ['sova', 'Sova'],
  ['сейдж', 'Sage'],
  ['sage', 'Sage'],
  ['клоув', 'Clove'],
  ['clove', 'Clove'],
  ['исо', 'Iso'],
  ['iso', 'Iso'],
  ['сайфер', 'Cypher'],
  ['cypher', 'Cypher'],
  ['киллджой', 'Killjoy'],
  ['killjoy', 'Killjoy'],
  ['вайпер', 'Viper'],
  ['viper', 'Viper'],
  ['рейз', 'Raze'],
  ['raze', 'Raze'],
  ['феникс', 'Phoenix'],
  ['phoenix', 'Phoenix'],
  ['йору', 'Yoru'],
  ['yoru', 'Yoru'],
  ['неон', 'Neon'],
  ['neon', 'Neon'],
  ['гекко', 'Gekko'],
  ['gekko', 'Gekko'],
  ['gecko', 'Gekko'],
  ['фейд', 'Fade'],
  ['fade', 'Fade'],
  ['брич', 'Breach'],
  ['breach', 'Breach'],
  ['скай', 'Skye'],
  ['skye', 'Skye'],
  ['чембер', 'Chamber'],
  ['chamber', 'Chamber'],
  ['дедлок', 'Deadlock'],
  ['deadlock', 'Deadlock'],
  ['вайс', 'Vyse'],
  ['vyse', 'Vyse'],
  ['техо', 'Tejo'],
  ['теджо', 'Tejo'],
  ['tejo', 'Tejo'],
  ['вейлей', 'Waylay'],
  ['waylay', 'Waylay'],
  ['астра', 'Astra'],
  ['astra', 'Astra'],
  ['бримстоун', 'Brimstone'],
  ['брим', 'Brimstone'],
  ['brimstone', 'Brimstone'],
  ['харбор', 'Harbor'],
  ['harbor', 'Harbor'],
  ['кайо', 'KAY/O'],
  ['kay/o', 'KAY/O'],
  ['kayo', 'KAY/O'],
];

const VALORANT_WEAPON_ALIASES: ReadonlyArray<readonly [string, string]> = [
  ['вандал', 'Vandal'],
  ['vandal', 'Vandal'],
  ['фантом', 'Phantom'],
  ['phantom', 'Phantom'],
  ['оператор', 'Operator'],
  ['operator', 'Operator'],
  ['шериф', 'Sheriff'],
  ['sheriff', 'Sheriff'],
  ['спектр', 'Spectre'],
  ['spectre', 'Spectre'],
  ['гост', 'Ghost'],
  ['ghost', 'Ghost'],
  ['гардиан', 'Guardian'],
  ['guardian', 'Guardian'],
  ['маршал', 'Marshal'],
  ['marshal', 'Marshal'],
  ['аутло', 'Outlaw'],
  ['outlaw', 'Outlaw'],
  ['один', 'Odin'],
  ['odin', 'Odin'],
  ['классик', 'Classic'],
  ['classic', 'Classic'],
  ['джадж', 'Judge'],
  ['judge', 'Judge'],
  ['бульдог', 'Bulldog'],
  ['bulldog', 'Bulldog'],
  ['арес', 'Ares'],
  ['ares', 'Ares'],
  ['баки', 'Bucky'],
  ['bucky', 'Bucky'],
  ['френзи', 'Frenzy'],
  ['frenzy', 'Frenzy'],
  ['шорти', 'Shorty'],
  ['shorty', 'Shorty'],
  ['стингер', 'Stinger'],
  ['stinger', 'Stinger'],
];

const DOTA_MID_LATE_EXCLUDED_KEYS: ReadonlySet<string> = new Set([
  // Consumables & early utility
  'tango', 'tango_single', 'clarity', 'flask', 'enchanted_mango', 'faerie_fire',
  'ward_observer', 'ward_sentry', 'ward_dispenser', 'dust', 'smoke_of_deceit',
  'tpscroll', 'branches', 'blood_grenade', 'famango', 'great_famango', 'greater_famango',
  'cheese', 'aegis', 'refresher_shard', 'roshans_banner', 'bottle',
  // Intermediate components & early stat fillers
  'ogre_axe', 'staff_of_wizardry', 'blade_of_alacrity', 'point_booster', 'vitality_booster',
  'energy_booster', 'mithril_hammer', 'broadsword', 'claymore', 'javelin', 'platemail',
  'chainmail', 'helm_of_iron_will', 'ring_of_health', 'void_stone', 'ultimate_orb',
  'hyperstone', 'reaver', 'eagle', 'mystic_staff', 'sacred_relic', 'relic', 'demon_edge',
  'quarterstaff', 'belt_of_strength', 'boots_of_elves', 'robe', 'crown', 'diadem',
  'tiara_of_selemene', 'cornucopia', 'fluffy_hat', 'wind_lace', 'blight_stone',
  'orb_of_venom', 'cloak', 'gloves', 'lifesteal', 'morbid_mask', 'voodoo_mask',
  'talisman_of_evasion', 'ghost', 'ring_of_protection', 'gauntlets', 'slippers', 'mantle',
  'circlet', 'magic_stick', 'magic_wand', 'boots', 'sage_mask', 'sobi_mask',
  'ring_of_regen', 'quelling_blade', 'stout_shield', 'infused_raindrop', 'bracer',
  'wraith_band', 'null_talisman', 'soul_ring', 'orb_of_corrosion', 'soul_booster',
  'pers', 'ring_of_tarrasque', 'oblivion_staff', 'ring_of_basilius', 'buckler',
  'headdress', 'shadow_amulet', 'blades_of_attack', 'band_of_elvenskin', 'robe_of_the_magi',
]);

const DOTA_COMPLETED_CORE_KEYS: ReadonlySet<string> = new Set([
  'aghanims_shard', 'blink', 'blade_mail', 'black_king_bar', 'ultimate_scepter',
  'eternal_shroud', 'heart', 'shivas_guard', 'octarine_core', 'kaya_and_sange',
  'sange_and_yasha', 'manta', 'skadi', 'butterfly', 'daedalus', 'desolator', 'assault',
  'abyssal_blade', 'bloodthorn', 'sheepstick', 'wind_waker', 'overwhelming_blink',
  'arcane_blink', 'swift_blink', 'lotus_orb', 'crimson_guard', 'pipe', 'guardian_greaves',
  'greaves', 'force_staff', 'glimmer_cape', 'aether_lens', 'solar_crest', 'spirit_vessel',
  'rod_of_atos', 'gleipnir', 'radiance', 'mjollnir', 'bfury', 'orchid', 'ethereal_blade',
  'dagon', 'dagon_2', 'dagon_3', 'dagon_4', 'dagon_5', 'refresher', 'satanic',
  'silver_edge', 'hurricane_pike', 'harpoon', 'parasma', 'disperser', 'nullifier',
  'monkey_king_bar', 'rapier', 'moon_shard', 'phylactery', 'khanda', 'mage_slayer',
  'diffusal_blade', 'armlet', 'echo_sabre', 'hand_of_midas', 'helm_of_the_dominator',
  'vladmir', 'mekansm', 'ancient_janggo', 'drums', 'boots_of_bearing', 'travel_boots',
  'travel_boots_2', 'phase_boots', 'power_treads', 'arcane_boots', 'tranquil_boots',
  'heavens_halberd', 'yasha_and_kaya', 'bloodstone', 'witch_blade', 'meteor_hammer',
  'pavise', 'holy_locket', 'aeon_disk', 'cyclone', 'euls', 'vanguard', 'hood_of_defiance',
  'veil_of_discord', 'dragon_lance', 'mask_of_madness', 'maelstrom', 'sange', 'yasha', 'kaya',
]);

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

function cleanSourceDomain(rawDomain: string): string {
  const lower = rawDomain.toLowerCase();
  if (
    lower === 'steamstore-a.akamaihd.net' ||
    lower === 'clan.akamai.steamstatic.com' ||
    lower === 'shared.fastly.steamstatic.com' ||
    lower.endsWith('.steamstatic.com')
  ) {
    return 'store.steampowered.com';
  }
  return rawDomain;
}

function resolveProviderLabel(kind: SearchSourceItem['kind'], rawDomain: string): string {
  const domain = rawDomain.toLowerCase();
  if (kind === 'steam_news') return 'Steam News';
  if (kind === 'steam_store') return 'Steam';
  if (kind === 'opendota' || domain.includes('opendota.com')) return 'OpenDota';
  if (kind === 'deadlock_api' || domain.includes('deadlock-api.com') || domain.includes('deadlocktracker.gg')) {
    return 'Deadlock API';
  }
  if (kind === 'valorant_api') return 'Valorant API';
  if (domain.includes('valorant-api.com') || domain.includes('playvalorant.com')) return 'Valorant';
  if (kind === 'cheapshark' || domain.includes('cheapshark.com')) return 'CheapShark';
  if (domain.endsWith('.fandom.com')) return 'Fandom Wiki';
  if (domain === 'minecraft.wiki') return 'Minecraft Wiki';
  if (domain.endsWith('.wikipedia.org')) return 'Wikipedia';
  if (
    domain === 'steamstore-a.akamaihd.net' ||
    domain === 'clan.akamai.steamstatic.com' ||
    domain === 'shared.fastly.steamstatic.com' ||
    domain === 'store.steampowered.com'
  ) {
    return 'Steam';
  }
  return cleanSourceDomain(rawDomain);
}

function formatCompactCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(Math.round(value));
}

function cleanRichDescription(raw: string | undefined, maxLen = 180): string | undefined {
  if (!raw) return undefined;
  const cleaned = stripBbCodeAndHtml(raw.replace(/<\/>/g, ' '), maxLen);
  return cleaned || undefined;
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
  retries = 0,
): Promise<T | null> {
  const cached = dataCache.get(cacheKey);
  if (cached !== undefined) {
    return cached as T;
  }
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'user-agent': USER_AGENT,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as T;
      dataCache.set(cacheKey, json, ttlMs);
      return json;
    } catch {
      // Retry if configured
    }
  }
  return null;
}

async function fetchJsonRaw<T>(
  url: string,
  timeoutMs = FETCH_TIMEOUT_MS,
  retries = 0,
): Promise<T | null> {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          accept: 'application/json',
          'user-agent': USER_AGENT,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) continue;
      return (await res.json()) as T;
    } catch {
      // Retry if configured
    }
  }
  return null;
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
    const cleanDomain = cleanSourceDomain(extractDomain(item.url));
    sources.push({
      title: item.title,
      url: item.url,
      domain: cleanDomain,
      snippet: item.snippet,
      kind: 'steam_news',
      providerLabel: 'Steam News',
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
        providerLabel: 'Steam',
        thumbnailUrl: headerImage,
      });
    }
  }

  return { gameCard, sources, resolvedTitle: title };
}

interface OpenDotaRankCounts {
  b1Pick: number;
  b1Win: number;
  b2Pick: number;
  b2Win: number;
  b3Pick: number;
  b3Win: number;
  b4Pick: number;
  b4Win: number;
  b5Pick: number;
  b5Win: number;
  b6Pick: number;
  b6Win: number;
  b7Pick: number;
  b7Win: number;
  b8Pick: number;
  b8Win: number;
}

interface OpenDotaHeroRow {
  id: number;
  name: string;
  localized_name: string;
  primary_attr: 'str' | 'agi' | 'int' | 'all';
  roles: string[];
  img?: string;
  icon?: string;
  pro_pick?: number;
  pro_win?: number;
  pub_pick?: number;
  pub_win?: number;
  brackets: OpenDotaRankCounts;
}

interface OpenDotaItemMeta {
  id: number;
  key: string;
  name: string;
  iconUrl: string;
  cost: number;
  isComponent: boolean;
  hint?: string;
}

interface OpenDotaAbilityCompact {
  name: string;
  iconUrl: string;
  desc?: string;
}

interface OpenDotaMatchupRow {
  hero_id: number;
  games_played: number;
  wins: number;
}

interface OpenDotaBenchmarkPoint {
  percentile: number;
  value: number;
}

interface OpenDotaBenchmarksSummary {
  gpm50?: number;
  gpm80?: number;
  xpm50?: number;
  xpm80?: number;
  dmg50?: number;
  dmg80?: number;
}

interface OpenDotaItemPopularity {
  start_game_items?: Record<string, number>;
  early_game_items?: Record<string, number>;
  mid_game_items?: Record<string, number>;
  late_game_items?: Record<string, number>;
}

function readNum(obj: Record<string, unknown>, key: string): number {
  const v = obj[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function toSteamCdnUrl(rawPath: string | undefined, fallbackPath: string): string {
  const candidate = (rawPath ?? '').trim().replace(/\?.*$/, '');
  if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
    return candidate;
  }
  if (candidate.startsWith('/')) {
    return `${STEAM_CDN_BASE}${candidate}`;
  }
  if (candidate.length > 0) {
    return `${STEAM_CDN_BASE}/${candidate}`;
  }
  return `${STEAM_CDN_BASE}${fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`}`;
}

function getDotaHeroPortraitUrl(hero: OpenDotaHeroRow): string {
  const shortName = hero.name.replace(/^npc_dota_hero_/i, '');
  return toSteamCdnUrl(hero.img, `/apps/dota2/images/dota_react/heroes/${shortName}.png`);
}

function computeDotaRankBrackets(brackets: OpenDotaRankCounts): TelemetryRankBar[] {
  const specs: readonly { label: string; picks: number; wins: number }[] = [
    {
      label: 'Herald–Crus',
      picks: brackets.b1Pick + brackets.b2Pick + brackets.b3Pick,
      wins: brackets.b1Win + brackets.b2Win + brackets.b3Win,
    },
    { label: 'Archon', picks: brackets.b4Pick, wins: brackets.b4Win },
    { label: 'Legend', picks: brackets.b5Pick, wins: brackets.b5Win },
    { label: 'Ancient', picks: brackets.b6Pick, wins: brackets.b6Win },
    {
      label: 'Div–Imm',
      picks: brackets.b7Pick + brackets.b8Pick,
      wins: brackets.b7Win + brackets.b8Win,
    },
  ];

  const out: TelemetryRankBar[] = [];
  for (const s of specs) {
    if (s.picks <= 0) continue;
    out.push({
      label: s.label,
      winRate: Math.round((s.wins / s.picks) * 1000) / 10,
      picks: s.picks,
    });
  }
  return out;
}

async function getOpenDotaHeroStats(): Promise<OpenDotaHeroRow[]> {
  const cached = dataCache.get('opendota:heroStats:v2');
  if (Array.isArray(cached)) {
    return cached as OpenDotaHeroRow[];
  }
  const data = await fetchJsonRaw<unknown>('https://api.opendota.com/api/heroStats', 6_000, 1);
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
    const img = typeof row['img'] === 'string' ? row['img'] : undefined;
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
      ...(img ? { img } : {}),
      ...(icon ? { icon } : {}),
      ...(proPick !== undefined ? { pro_pick: proPick } : {}),
      ...(proWin !== undefined ? { pro_win: proWin } : {}),
      ...(pubPick !== undefined ? { pub_pick: pubPick } : {}),
      ...(pubWin !== undefined ? { pub_win: pubWin } : {}),
      brackets: {
        b1Pick: readNum(row, '1_pick'),
        b1Win: readNum(row, '1_win'),
        b2Pick: readNum(row, '2_pick'),
        b2Win: readNum(row, '2_win'),
        b3Pick: readNum(row, '3_pick'),
        b3Win: readNum(row, '3_win'),
        b4Pick: readNum(row, '4_pick'),
        b4Win: readNum(row, '4_win'),
        b5Pick: readNum(row, '5_pick'),
        b5Win: readNum(row, '5_win'),
        b6Pick: readNum(row, '6_pick'),
        b6Win: readNum(row, '6_win'),
        b7Pick: readNum(row, '7_pick'),
        b7Win: readNum(row, '7_win'),
        b8Pick: readNum(row, '8_pick'),
        b8Win: readNum(row, '8_win'),
      },
    });
  }
  if (heroes.length > 0) {
    dataCache.set('opendota:heroStats:v2', heroes, OPENDOTA_STATS_TTL_MS);
  }
  return heroes;
}

async function getOpenDotaItemMetaMap(): Promise<Map<number, OpenDotaItemMeta>> {
  const cached = dataCache.get('opendota:itemsMetaMap:v2');
  if (cached instanceof Map) return cached as Map<number, OpenDotaItemMeta>;

  const raw = await fetchJsonRaw<unknown>('https://api.opendota.com/api/constants/items', 7_000, 1);
  const map = new Map<number, OpenDotaItemMeta>();
  if (isRecord(raw)) {
    for (const [key, val] of Object.entries(raw)) {
      if (!isRecord(val)) continue;
      const id = val['id'];
      if (typeof id !== 'number' || !Number.isFinite(id)) continue;
      const dname =
        typeof val['dname'] === 'string' && val['dname'].trim() ? val['dname'].trim() : key.replace(/_/g, ' ');
      const imgStr = typeof val['img'] === 'string' ? val['img'] : undefined;
      const iconUrl = toSteamCdnUrl(imgStr, `/apps/dota2/images/dota_react/items/${key}.png`);
      const cost = typeof val['cost'] === 'number' && Number.isFinite(val['cost']) ? val['cost'] : 0;
      const qual = typeof val['qual'] === 'string' ? val['qual'].toLowerCase() : '';
      const isComponent =
        DOTA_MID_LATE_EXCLUDED_KEYS.has(key) ||
        (qual === 'component' && !DOTA_COMPLETED_CORE_KEYS.has(key) && cost < 1350);

      let hintText: string | undefined;
      if (Array.isArray(val['hint'])) {
        const firstHint = val['hint'].find((h): h is string => typeof h === 'string' && h.trim().length > 0);
        if (firstHint) hintText = cleanRichDescription(firstHint, 140);
      }
      if (!hintText && Array.isArray(val['abilities'])) {
        const firstAbil = val['abilities'].find((a) => isRecord(a) && typeof a['description'] === 'string');
        if (isRecord(firstAbil) && typeof firstAbil['description'] === 'string') {
          hintText = cleanRichDescription(firstAbil['description'], 140);
        }
      }

      map.set(id, {
        id,
        key,
        name: dname,
        iconUrl,
        cost,
        isComponent,
        ...(hintText ? { hint: hintText } : {}),
      });
    }
  }
  if (map.size > 0) {
    dataCache.set('opendota:itemsMetaMap:v2', map, OPENDOTA_ITEMS_TTL_MS);
  }
  return map;
}

async function getOpenDotaHeroAbilitiesMap(): Promise<Map<string, string[]>> {
  const cached = dataCache.get('opendota:heroAbilitiesMap');
  if (cached instanceof Map) return cached as Map<string, string[]>;

  const raw = await fetchJsonRaw<unknown>('https://api.opendota.com/api/constants/hero_abilities', 6_500, 1);
  const map = new Map<string, string[]>();
  if (isRecord(raw)) {
    for (const [heroNpc, entry] of Object.entries(raw)) {
      if (!isRecord(entry) || !Array.isArray(entry['abilities'])) continue;
      const list = entry['abilities'].filter(
        (k): k is string =>
          typeof k === 'string' &&
          k !== 'generic_hidden' &&
          !k.startsWith('special_bonus_') &&
          !k.startsWith('plus_') &&
          !k.startsWith('seasonal_'),
      );
      if (list.length > 0) {
        map.set(heroNpc, list);
      }
    }
  }
  if (map.size > 0) {
    dataCache.set('opendota:heroAbilitiesMap', map, OPENDOTA_ITEMS_TTL_MS);
  }
  return map;
}

async function getOpenDotaAbilitiesMap(): Promise<Map<string, OpenDotaAbilityCompact>> {
  const cached = dataCache.get('opendota:abilitiesCompactMap');
  if (cached instanceof Map) return cached as Map<string, OpenDotaAbilityCompact>;

  const raw = await fetchJsonRaw<unknown>('https://api.opendota.com/api/constants/abilities', 7_500, 1);
  const map = new Map<string, OpenDotaAbilityCompact>();
  if (isRecord(raw)) {
    for (const [key, val] of Object.entries(raw)) {
      if (
        key === 'generic_hidden' ||
        key.startsWith('special_bonus_') ||
        key.startsWith('plus_') ||
        !isRecord(val)
      ) {
        continue;
      }
      const dname = typeof val['dname'] === 'string' ? val['dname'].trim() : '';
      const img = typeof val['img'] === 'string' ? val['img'].trim() : '';
      if (!dname || !img) continue;
      const iconUrl = toSteamCdnUrl(img, `/apps/dota2/images/dota_react/abilities/${key}.png`);
      const desc = typeof val['desc'] === 'string' ? cleanRichDescription(val['desc'], 170) : undefined;
      map.set(key, {
        name: dname,
        iconUrl,
        ...(desc ? { desc } : {}),
      });
    }
  }
  if (map.size > 0) {
    dataCache.set('opendota:abilitiesCompactMap', map, OPENDOTA_ITEMS_TTL_MS);
  }
  return map;
}

function extractBenchmarkPercentile(rawArr: unknown, targetPercentile: number): number | undefined {
  if (!Array.isArray(rawArr)) return undefined;
  const pts: OpenDotaBenchmarkPoint[] = [];
  for (const item of rawArr) {
    if (!isRecord(item)) continue;
    const p = item['percentile'];
    const v = item['value'];
    if (typeof p === 'number' && typeof v === 'number' && Number.isFinite(p) && Number.isFinite(v)) {
      pts.push({ percentile: p, value: v });
    }
  }
  if (pts.length === 0) return undefined;
  let best = pts[0]!;
  let bestDiff = Math.abs(best.percentile - targetPercentile);
  for (const pt of pts) {
    const diff = Math.abs(pt.percentile - targetPercentile);
    if (diff < bestDiff) {
      best = pt;
      bestDiff = diff;
    }
  }
  return Math.round(best.value);
}

async function fetchOpenDotaBenchmarks(heroId: number): Promise<OpenDotaBenchmarksSummary | null> {
  const raw = await fetchJsonCached<unknown>(
    `opendota:benchmarks:${heroId}`,
    `https://api.opendota.com/api/benchmarks?hero_id=${heroId}`,
    OPENDOTA_BENCHMARKS_TTL_MS,
    5_500,
  );
  if (!isRecord(raw) || !isRecord(raw['result'])) return null;
  const res = raw['result'];
  const gpm50 = extractBenchmarkPercentile(res['gold_per_min'], 0.5);
  const gpm80 = extractBenchmarkPercentile(res['gold_per_min'], 0.8);
  const xpm50 = extractBenchmarkPercentile(res['xp_per_min'], 0.5);
  const xpm80 = extractBenchmarkPercentile(res['xp_per_min'], 0.8);
  const dmg50 = extractBenchmarkPercentile(res['hero_damage_per_min'], 0.5);
  const dmg80 = extractBenchmarkPercentile(res['hero_damage_per_min'], 0.8);
  if (gpm50 === undefined && xpm50 === undefined && dmg50 === undefined) return null;
  return {
    ...(gpm50 !== undefined ? { gpm50 } : {}),
    ...(gpm80 !== undefined ? { gpm80 } : {}),
    ...(xpm50 !== undefined ? { xpm50 } : {}),
    ...(xpm80 !== undefined ? { xpm80 } : {}),
    ...(dmg50 !== undefined ? { dmg50 } : {}),
    ...(dmg80 !== undefined ? { dmg80 } : {}),
  };
}

async function fetchOpenDotaMatchups(heroId: number): Promise<OpenDotaMatchupRow[]> {
  const raw = await fetchJsonCached<unknown>(
    `opendota:matchups:${heroId}`,
    `https://api.opendota.com/api/heroes/${heroId}/matchups`,
    OPENDOTA_STATS_TTL_MS,
    5_500,
  );
  if (!Array.isArray(raw)) return [];
  const out: OpenDotaMatchupRow[] = [];
  for (const row of raw) {
    if (!isRecord(row)) continue;
    const oppId = row['hero_id'];
    const games = row['games_played'];
    const wins = row['wins'];
    if (
      typeof oppId === 'number' &&
      typeof games === 'number' &&
      typeof wins === 'number' &&
      games > 0
    ) {
      out.push({ hero_id: oppId, games_played: games, wins });
    }
  }
  return out;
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

function mapDotaPhaseTelemetryItems(
  bucket: Record<string, number> | undefined,
  itemMap: ReadonlyMap<number, OpenDotaItemMeta>,
  mode: 'start' | 'early' | 'mid' | 'late',
  limit = 5,
  preferExcludeKeys?: ReadonlySet<string>,
): { items: TelemetryItem[]; keys: string[] } {
  if (!bucket) return { items: [], keys: [] };

  const entries = Object.entries(bucket)
    .map(([idStr, count]) => ({ id: Number(idStr), count }))
    .filter((e) => Number.isFinite(e.id) && typeof e.count === 'number' && e.count > 0)
    .sort((a, b) => b.count - a.count);

  const isCompletedPhase = mode === 'mid' || mode === 'late';
  const primary: { meta: OpenDotaItemMeta; count: number }[] = [];
  const secondary: { meta: OpenDotaItemMeta; count: number }[] = [];
  const seenKeys = new Set<string>();

  for (const e of entries) {
    const meta = itemMap.get(e.id);
    if (!meta) continue;
    if (meta.key.startsWith('recipe_') || /^recipe/i.test(meta.name)) continue;
    if (seenKeys.has(meta.key)) continue;

    if (isCompletedPhase) {
      if (DOTA_MID_LATE_EXCLUDED_KEYS.has(meta.key) || meta.isComponent) continue;
      const isStrongCompleted = meta.cost >= 1350 || DOTA_COMPLETED_CORE_KEYS.has(meta.key);
      if (!isStrongCompleted) continue;

      seenKeys.add(meta.key);
      if (preferExcludeKeys?.has(meta.key)) {
        secondary.push({ meta, count: e.count });
      } else {
        primary.push({ meta, count: e.count });
      }
    } else {
      seenKeys.add(meta.key);
      primary.push({ meta, count: e.count });
    }
  }

  const chosen = [...primary, ...secondary].slice(0, limit);
  const items: TelemetryItem[] = chosen.map(({ meta, count }) => ({
    name: meta.name,
    iconUrl: meta.iconUrl,
    ...(meta.cost > 0 ? { cost: meta.cost } : {}),
    statText: formatCompactCount(count),
    ratio: '4:3',
    ...(meta.hint ? { desc: meta.hint } : {}),
  }));
  const keys = chosen.map(({ meta }) => meta.key);
  return { items, keys };
}

function buildDotaAbilities(
  heroNpcName: string,
  heroAbilitiesMap: ReadonlyMap<string, string[]>,
  abilitiesMap: ReadonlyMap<string, OpenDotaAbilityCompact>,
): TelemetryAbility[] {
  const rawKeys = heroAbilitiesMap.get(heroNpcName) ?? [];
  const collected: OpenDotaAbilityCompact[] = [];
  const seenNames = new Set<string>();

  for (const abilKey of rawKeys) {
    const info = abilitiesMap.get(abilKey);
    if (!info) continue;
    const lowerName = info.name.toLowerCase();
    if (seenNames.has(lowerName)) continue;
    seenNames.add(lowerName);
    collected.push(info);
    if (collected.length >= 5) break;
  }

  const hotkeys =
    collected.length === 4
      ? ['Q', 'W', 'E', 'R']
      : collected.length === 5
        ? ['Q', 'W', 'E', 'D', 'R']
        : ['Q', 'W', 'E'];

  return collected.map((ab, idx) => ({
    ...(hotkeys[idx] ? { key: hotkeys[idx] } : {}),
    name: ab.name,
    iconUrl: ab.iconUrl,
    ...(ab.desc ? { desc: ab.desc } : {}),
  }));
}

interface OpenDotaBundleResult {
  dotaMeta: SearchDotaMetaCard | null;
  telemetry: SearchTelemetryBoard | null;
  sources: RawSourceItem[];
  matchedHeroEnglishName: string | null;
}

async function fetchOpenDotaBundle(rawQuery: string): Promise<OpenDotaBundleResult> {
  const [heroes, itemMap] = await Promise.all([getOpenDotaHeroStats(), getOpenDotaItemMetaMap()]);
  if (heroes.length === 0) {
    return { dotaMeta: null, telemetry: null, sources: [], matchedHeroEnglishName: null };
  }

  const hero = matchDotaHero(rawQuery, heroes);
  if (!hero) {
    const topMeta = heroes
      .filter((h) => (h.pub_pick ?? 0) >= 2000 && typeof h.pub_win === 'number')
      .map((h) => ({
        name: h.localized_name,
        wr: Math.round(((h.pub_win ?? 0) / (h.pub_pick ?? 1)) * 1000) / 10,
      }))
      .sort((a, b) => b.wr - a.wr)
      .slice(0, 6);

    if (topMeta.length === 0) {
      return { dotaMeta: null, telemetry: null, sources: [], matchedHeroEnglishName: null };
    }

    return {
      dotaMeta: null,
      telemetry: null,
      matchedHeroEnglishName: null,
      sources: [
        {
          title: 'OpenDota · Топ винрейт героев в пабах',
          url: 'https://www.opendota.com/heroes/public',
          domain: 'opendota.com',
          providerLabel: 'OpenDota',
          snippet: `Лидеры пабов прямо сейчас: ${topMeta.map((h) => `${h.name} (${h.wr}%)`).join(', ')}.`,
          kind: 'opendota',
        },
      ],
    };
  }

  const [pop, matchupsRaw, benchmarks, heroAbilitiesMap, abilitiesMap] = await Promise.all([
    fetchJsonCached<OpenDotaItemPopularity>(
      `opendota:itempop:${hero.id}`,
      `https://api.opendota.com/api/heroes/${hero.id}/itemPopularity`,
      OPENDOTA_STATS_TTL_MS,
      5_500,
    ),
    fetchOpenDotaMatchups(hero.id),
    fetchOpenDotaBenchmarks(hero.id),
    getOpenDotaHeroAbilitiesMap(),
    getOpenDotaAbilitiesMap(),
  ]);

  const proPick = hero.pro_pick ?? 0;
  const proWin = hero.pro_win ?? 0;
  const pubPick = hero.pub_pick ?? 0;
  const pubWin = hero.pub_win ?? 0;
  const proWinRate = proPick > 0 ? Math.round((proWin / proPick) * 1000) / 10 : undefined;
  const pubWinRate = pubPick > 0 ? Math.round((pubWin / pubPick) * 1000) / 10 : undefined;

  const startPhase = mapDotaPhaseTelemetryItems(pop?.start_game_items, itemMap, 'start', 5);
  const earlyPhase = mapDotaPhaseTelemetryItems(pop?.early_game_items, itemMap, 'early', 5);
  const midPhase = mapDotaPhaseTelemetryItems(pop?.mid_game_items, itemMap, 'mid', 5);
  const midKeysSet = new Set(midPhase.keys);
  const latePhase = mapDotaPhaseTelemetryItems(pop?.late_game_items, itemMap, 'late', 5, midKeysSet);

  const topItems = {
    start: startPhase.items.slice(0, 4).map((i) => i.name),
    early: earlyPhase.items.slice(0, 4).map((i) => i.name),
    mid: midPhase.items.slice(0, 4).map((i) => i.name),
    late: latePhase.items.slice(0, 4).map((i) => i.name),
  };

  const portraitUrl = getDotaHeroPortraitUrl(hero);
  const heroIconUrl = hero.icon
    ? toSteamCdnUrl(hero.icon, `/apps/dota2/images/dota_react/heroes/icons/${hero.name.replace(/^npc_dota_hero_/i, '')}.png`)
    : portraitUrl;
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

  const rankBrackets = computeDotaRankBrackets(hero.brackets);
  const abilities = buildDotaAbilities(hero.name, heroAbilitiesMap, abilitiesMap);

  const heroById = new Map<number, OpenDotaHeroRow>();
  for (const h of heroes) heroById.set(h.id, h);

  const eligible20 = matchupsRaw.filter((m) => m.games_played >= 20 && heroById.has(m.hero_id));
  const matchupPool =
    eligible20.length >= 6
      ? eligible20
      : matchupsRaw.filter((m) => m.games_played >= 5 && heroById.has(m.hero_id));

  const heroBaseWr =
    pubWinRate ??
    (matchupPool.length > 0
      ? Math.round(
          (matchupPool.reduce((acc, m) => acc + m.wins, 0) /
            Math.max(1, matchupPool.reduce((acc, m) => acc + m.games_played, 0))) *
            1000,
        ) / 10
      : 50);

  const mappedMatchups: TelemetryMatchup[] = [];
  for (const m of matchupPool) {
    const opp = heroById.get(m.hero_id);
    if (!opp) continue;
    const winRate = Math.round((m.wins / m.games_played) * 1000) / 10;
    const deltaPct = Math.round((winRate - heroBaseWr) * 10) / 10;
    mappedMatchups.push({
      name: opp.localized_name,
      portraitUrl: getDotaHeroPortraitUrl(opp),
      portraitRatio: '16:9',
      winRate,
      deltaPct,
      matches: m.games_played,
      pivotQuery: `Dota 2 ${hero.localized_name} против ${opp.localized_name} контрпик и предметы`,
    });
  }

  const byDesc = [...mappedMatchups].sort((a, b) => b.winRate - a.winRate || b.matches - a.matches);
  const strongAbove50 = byDesc.filter((m) => m.winRate >= 50);
  const strongAgainst = (strongAbove50.length >= 5 ? strongAbove50 : byDesc).slice(0, 5);
  const strongNames = new Set(strongAgainst.map((m) => m.name));

  const counters = [...mappedMatchups]
    .filter((m) => !strongNames.has(m.name))
    .sort((a, b) => a.winRate - b.winRate || b.matches - a.matches)
    .slice(0, 5);

  const kpis: TelemetryKpi[] = [];
  if (pubWinRate !== undefined) {
    kpis.push({
      label: 'Пабы WR',
      value: `${pubWinRate}%`,
      ...(pubPick > 0 ? { sub: `${formatCompactCount(pubPick)} игр` } : {}),
      tone: pubWinRate >= 51 ? 'good' : pubWinRate <= 48.5 ? 'bad' : 'neutral',
    });
  }
  if (proWinRate !== undefined) {
    kpis.push({
      label: 'Про-сцена',
      value: `${proWinRate}%`,
      ...(proPick > 0 ? { sub: `${proPick} пиков` } : {}),
      tone: proWinRate >= 52 ? 'good' : proWinRate <= 47 ? 'bad' : 'neutral',
    });
  }
  if (benchmarks?.gpm50 !== undefined) {
    kpis.push({
      label: 'GPM (P50)',
      value: `${benchmarks.gpm50}`,
      ...(benchmarks.gpm80 !== undefined ? { sub: `P80: ${benchmarks.gpm80}` } : {}),
      tone: 'gold',
    });
  }
  if (benchmarks?.xpm50 !== undefined) {
    kpis.push({
      label: 'XPM (P50)',
      value: `${benchmarks.xpm50}`,
      ...(benchmarks.xpm80 !== undefined ? { sub: `P80: ${benchmarks.xpm80}` } : {}),
      tone: 'neutral',
    });
  }
  if (benchmarks?.dmg50 !== undefined) {
    kpis.push({
      label: 'Урон/мин',
      value: `${benchmarks.dmg50}`,
      ...(benchmarks.dmg80 !== undefined ? { sub: `P80: ${benchmarks.dmg80}` } : {}),
      tone: 'neutral',
    });
  }

  const phases: TelemetryPhase[] = [];
  if (startPhase.items.length > 0) phases.push({ id: 'start', label: 'Старт', items: startPhase.items });
  if (earlyPhase.items.length > 0) phases.push({ id: 'early', label: 'Ранняя игра', items: earlyPhase.items });
  if (midPhase.items.length > 0) phases.push({ id: 'mid', label: 'Мид-гейм', items: midPhase.items });
  if (latePhase.items.length > 0) phases.push({ id: 'late', label: 'Лейт-гейм', items: latePhase.items });

  const attrBadgeMap: Record<
    OpenDotaHeroRow['primary_attr'],
    { label: string; tone: 'str' | 'agi' | 'int' | 'uni' }
  > = {
    str: { label: 'Сила', tone: 'str' },
    agi: { label: 'Ловкость', tone: 'agi' },
    int: { label: 'Интеллект', tone: 'int' },
    all: { label: 'Универсал', tone: 'uni' },
  };
  const badgeSpec = attrBadgeMap[hero.primary_attr];

  const telemetry: SearchTelemetryBoard = {
    gameId: 'dota2',
    entityType: 'hero',
    name: hero.localized_name,
    ...(hero.roles.length > 0 ? { subtitle: hero.roles.slice(0, 3).join(' · ') } : {}),
    portraitUrl,
    portraitRatio: '16:9',
    badge: {
      label: badgeSpec.label,
      tone: badgeSpec.tone,
    },
    ...(hero.roles.length > 0 ? { tags: hero.roles.slice(0, 4) } : {}),
    ...(abilities.length > 0 ? { abilities } : {}),
    kpis,
    ...(rankBrackets.length > 0 ? { rankBrackets } : {}),
    ...(phases.length > 0 ? { phases } : {}),
    ...(strongAgainst.length > 0 ? { strongAgainst } : {}),
    ...(counters.length > 0 ? { counters } : {}),
    sourceLabel: 'OpenDota',
    sourceUrl,
  };

  const statParts: string[] = [];
  if (pubWinRate !== undefined) statParts.push(`Пабы WR: ${pubWinRate}% (${pubPick.toLocaleString('ru-RU')} игр)`);
  if (proWinRate !== undefined) statParts.push(`Про WR: ${proWinRate}% (${proPick} пиков)`);
  if (rankBrackets.length >= 2) {
    const low = rankBrackets[0];
    const high = rankBrackets[rankBrackets.length - 1];
    if (low && high) statParts.push(`Ранги: ${low.label} ${low.winRate}% → ${high.label} ${high.winRate}%`);
  }
  if (benchmarks?.gpm50 !== undefined || benchmarks?.xpm50 !== undefined) {
    const bmParts: string[] = [];
    if (benchmarks.gpm50 !== undefined) bmParts.push(`GPM ${benchmarks.gpm50}/${benchmarks.gpm80 ?? benchmarks.gpm50}`);
    if (benchmarks.xpm50 !== undefined) bmParts.push(`XPM ${benchmarks.xpm50}/${benchmarks.xpm80 ?? benchmarks.xpm50}`);
    if (benchmarks.dmg50 !== undefined) bmParts.push(`Урон/мин ${benchmarks.dmg50}`);
    statParts.push(`Бенчмарки P50/P80: ${bmParts.join(', ')}`);
  }
  if (midPhase.items.length > 0) {
    statParts.push(`Мид-кор: ${midPhase.items.slice(0, 4).map((i) => i.name).join(', ')}`);
  }
  if (latePhase.items.length > 0) {
    statParts.push(`Лейт-кор: ${latePhase.items.slice(0, 4).map((i) => i.name).join(', ')}`);
  }
  if (counters.length > 0) {
    statParts.push(`Контрпики: ${counters.slice(0, 3).map((c) => `${c.name} (${c.winRate}%)`).join(', ')}`);
  }
  if (strongAgainst.length > 0) {
    statParts.push(`Силён против: ${strongAgainst.slice(0, 3).map((s) => `${s.name} (${s.winRate}%)`).join(', ')}`);
  }

  return {
    dotaMeta,
    telemetry,
    matchedHeroEnglishName: hero.localized_name,
    sources: [
      {
        title: `OpenDota · ${hero.localized_name} — ранги, матчапы, бенчмарки и билд`,
        url: sourceUrl,
        domain: 'opendota.com',
        providerLabel: 'OpenDota',
        thumbnailUrl: portraitUrl,
        snippet: statParts.join(' | '),
        kind: 'opendota',
      },
    ],
  };
}

// ============================================================================
// Deadlock Live Telemetry Engine (api.deadlock-api.com)
// ============================================================================

interface DeadlockPopularItemRef {
  itemId: number;
  pickPct: number;
  winratePct: number;
}

interface DeadlockHeroCompact {
  id: number;
  name: string;
  role?: string;
  heroType?: string;
  tags: string[];
  portraitUrl?: string;
  popularItems: DeadlockPopularItemRef[];
}

interface DeadlockUpgradeCompact {
  id: number;
  name: string;
  slotType: 'weapon' | 'vitality' | 'spirit';
  tier: number;
  cost: number;
  iconUrl: string;
  desc?: string;
}

interface DeadlockItemsIndex {
  abilitiesByHero: Map<number, TelemetryAbility[]>;
  upgradesById: Map<number, DeadlockUpgradeCompact>;
  upgradesBySlot: Record<'weapon' | 'vitality' | 'spirit', DeadlockUpgradeCompact[]>;
}

interface DeadlockCounterRow {
  heroId: number;
  enemyHeroId: number;
  wins: number;
  matches: number;
  kills: number;
  deaths: number;
  assists: number;
  networth: number;
}

interface DeadlockSynergyRow {
  heroId1: number;
  heroId2: number;
  wins: number;
  matches: number;
}

function parseDeadlockPopularList(raw: unknown): DeadlockPopularItemRef[] {
  if (!Array.isArray(raw)) return [];
  const out: DeadlockPopularItemRef[] = [];
  for (const row of raw) {
    if (!isRecord(row)) continue;
    const itemId = row['item_id'];
    const pickPct = row['pick_pct'];
    const winratePct = row['winrate_pct'];
    if (
      typeof itemId === 'number' &&
      typeof pickPct === 'number' &&
      typeof winratePct === 'number' &&
      Number.isFinite(itemId)
    ) {
      out.push({ itemId, pickPct, winratePct });
    }
  }
  return out;
}

async function getDeadlockHeroes(): Promise<DeadlockHeroCompact[]> {
  const cached = dataCache.get('deadlock:heroes:compact');
  if (Array.isArray(cached)) return cached as DeadlockHeroCompact[];

  const raw = await fetchJsonRaw<unknown>('https://api.deadlock-api.com/v1/assets/heroes', 6_000, 1);
  if (!Array.isArray(raw)) return [];

  const heroes: DeadlockHeroCompact[] = [];
  for (const row of raw) {
    if (!isRecord(row)) continue;
    const id = row['id'];
    const name = row['name'];
    if (typeof id !== 'number' || typeof name !== 'string' || !name.trim()) continue;
    if (row['disabled'] === true) continue;

    const images = isRecord(row['images']) ? row['images'] : null;
    const portraitCandidates = images
      ? [
          images['icon_hero_card_webp'],
          images['icon_hero_card'],
          images['icon_image_small_webp'],
          images['icon_image_small'],
        ]
      : [];
    const portraitUrl = portraitCandidates.find((u): u is string => typeof u === 'string' && isSafeHttpUrl(u));

    const descObj = isRecord(row['description']) ? row['description'] : null;
    const role =
      descObj && typeof descObj['role'] === 'string' && descObj['role'].trim()
        ? cleanRichDescription(descObj['role'], 110)
        : undefined;
    const heroType =
      typeof row['hero_type'] === 'string' && row['hero_type'].trim() ? row['hero_type'].trim() : undefined;
    const tags = Array.isArray(row['tags'])
      ? row['tags'].filter((t): t is string => typeof t === 'string' && t.trim().length > 0).slice(0, 4)
      : [];

    const popObj = isRecord(row['popular_items']) ? row['popular_items'] : null;
    const popularMap = new Map<number, DeadlockPopularItemRef>();
    if (popObj) {
      for (const phaseKey of ['mid_game', 'late_game', 'early_game'] as const) {
        for (const itemRef of parseDeadlockPopularList(popObj[phaseKey])) {
          const prev = popularMap.get(itemRef.itemId);
          if (!prev || itemRef.pickPct > prev.pickPct) {
            popularMap.set(itemRef.itemId, itemRef);
          }
        }
      }
    }

    heroes.push({
      id,
      name: name.trim(),
      ...(role ? { role } : {}),
      ...(heroType ? { heroType } : {}),
      tags,
      ...(portraitUrl ? { portraitUrl } : {}),
      popularItems: [...popularMap.values()],
    });
  }

  if (heroes.length > 0) {
    dataCache.set('deadlock:heroes:compact', heroes, DEADLOCK_ASSETS_TTL_MS);
  }
  return heroes;
}

async function getDeadlockItemsIndex(): Promise<DeadlockItemsIndex> {
  const cached = dataCache.get('deadlock:items:compact');
  if (cached && typeof cached === 'object' && 'upgradesById' in cached) {
    return cached as DeadlockItemsIndex;
  }

  const empty: DeadlockItemsIndex = {
    abilitiesByHero: new Map(),
    upgradesById: new Map(),
    upgradesBySlot: { weapon: [], vitality: [], spirit: [] },
  };

  // Parse compactly & discard raw 7MB payload immediately
  const raw = await fetchJsonRaw<unknown>('https://api.deadlock-api.com/v1/assets/items', 8_000, 1);
  if (!Array.isArray(raw)) return empty;

  const rawAbilitiesByHero = new Map<number, { isUlt: boolean; abil: TelemetryAbility }[]>();

  for (const row of raw) {
    if (!isRecord(row)) continue;
    const type = row['type'];
    const id = row['id'];
    const name = typeof row['name'] === 'string' ? row['name'].trim() : '';
    if (typeof id !== 'number' || !name) continue;

    if (type === 'ability') {
      const heroId = row['hero'];
      const abilityType = typeof row['ability_type'] === 'string' ? row['ability_type'].toLowerCase() : '';
      if (typeof heroId !== 'number' || abilityType === 'melee' || name.toLowerCase() === 'melee') continue;
      if (abilityType !== 'signature' && abilityType !== 'ultimate' && abilityType !== '') continue;

      const iconCandidates = [row['image_webp'], row['image']];
      const iconUrl = iconCandidates.find((u): u is string => typeof u === 'string' && isSafeHttpUrl(u));
      if (!iconUrl) continue;

      const descObj = isRecord(row['description']) ? row['description'] : null;
      const rawDesc = descObj && typeof descObj['desc'] === 'string' ? descObj['desc'] : undefined;
      const desc = cleanRichDescription(rawDesc, 165);

      const list = rawAbilitiesByHero.get(heroId) ?? [];
      if (!list.some((x) => x.abil.name.toLowerCase() === name.toLowerCase())) {
        list.push({
          isUlt: abilityType === 'ultimate',
          abil: {
            name,
            iconUrl,
            ...(desc ? { desc } : {}),
          },
        });
        rawAbilitiesByHero.set(heroId, list);
      }
      continue;
    }

    if (type === 'upgrade') {
      if (row['shopable'] === false) continue;
      const slotRaw = row['item_slot_type'];
      if (slotRaw !== 'weapon' && slotRaw !== 'vitality' && slotRaw !== 'spirit') continue;

      const iconCandidates = [row['shop_image_webp'], row['shop_image'], row['image_webp'], row['image']];
      const iconUrl = iconCandidates.find((u): u is string => typeof u === 'string' && isSafeHttpUrl(u));
      if (!iconUrl) continue;

      const tier = typeof row['item_tier'] === 'number' && Number.isFinite(row['item_tier']) ? row['item_tier'] : 1;
      const cost =
        typeof row['cost'] === 'number' && Number.isFinite(row['cost'])
          ? row['cost']
          : tier === 1
            ? 800
            : tier === 2
              ? 1600
              : tier === 3
                ? 3200
                : 6400;

      const descObj = isRecord(row['description']) ? row['description'] : null;
      const rawDesc = descObj && typeof descObj['desc'] === 'string' ? descObj['desc'] : undefined;
      const desc = cleanRichDescription(rawDesc, 130);

      const compact: DeadlockUpgradeCompact = {
        id,
        name,
        slotType: slotRaw,
        tier,
        cost,
        iconUrl,
        ...(desc ? { desc } : {}),
      };
      empty.upgradesById.set(id, compact);
      empty.upgradesBySlot[slotRaw].push(compact);
    }
  }

  for (const [heroId, list] of rawAbilitiesByHero) {
    const sorted = list
      .sort((a, b) => Number(a.isUlt) - Number(b.isUlt))
      .slice(0, 4)
      .map((entry, idx): TelemetryAbility => ({
        key: String(idx + 1),
        ...entry.abil,
      }));
    empty.abilitiesByHero.set(heroId, sorted);
  }

  if (empty.upgradesById.size > 0 || empty.abilitiesByHero.size > 0) {
    dataCache.set('deadlock:items:compact', empty, DEADLOCK_ASSETS_TTL_MS);
  }
  return empty;
}

async function getDeadlockCounterStats(): Promise<DeadlockCounterRow[]> {
  const cached = dataCache.get('deadlock:counters:compact');
  if (Array.isArray(cached)) return cached as DeadlockCounterRow[];

  const raw = await fetchJsonRaw<unknown>('https://api.deadlock-api.com/v1/analytics/hero-counter-stats', 6_000, 1);
  if (!Array.isArray(raw)) return [];

  const rows: DeadlockCounterRow[] = [];
  for (const r of raw) {
    if (!isRecord(r)) continue;
    const heroId = r['hero_id'];
    const enemyHeroId = r['enemy_hero_id'];
    const wins = r['wins'];
    const matches = r['matches_played'];
    if (
      typeof heroId === 'number' &&
      typeof enemyHeroId === 'number' &&
      typeof wins === 'number' &&
      typeof matches === 'number' &&
      matches > 0
    ) {
      rows.push({
        heroId,
        enemyHeroId,
        wins,
        matches,
        kills: readNum(r, 'kills'),
        deaths: readNum(r, 'deaths'),
        assists: readNum(r, 'assists'),
        networth: readNum(r, 'networth'),
      });
    }
  }

  if (rows.length > 0) {
    dataCache.set('deadlock:counters:compact', rows, DEADLOCK_ANALYTICS_TTL_MS);
  }
  return rows;
}

async function getDeadlockSynergyStats(): Promise<DeadlockSynergyRow[]> {
  const cached = dataCache.get('deadlock:synergies:compact');
  if (Array.isArray(cached)) return cached as DeadlockSynergyRow[];

  const raw = await fetchJsonRaw<unknown>('https://api.deadlock-api.com/v1/analytics/hero-synergy-stats', 6_000, 1);
  if (!Array.isArray(raw)) return [];

  const rows: DeadlockSynergyRow[] = [];
  for (const r of raw) {
    if (!isRecord(r)) continue;
    const heroId1 = r['hero_id1'];
    const heroId2 = r['hero_id2'];
    const wins = r['wins'];
    const matches = r['matches_played'];
    if (
      typeof heroId1 === 'number' &&
      typeof heroId2 === 'number' &&
      typeof wins === 'number' &&
      typeof matches === 'number' &&
      matches > 0
    ) {
      rows.push({ heroId1, heroId2, wins, matches });
    }
  }

  if (rows.length > 0) {
    dataCache.set('deadlock:synergies:compact', rows, DEADLOCK_ANALYTICS_TTL_MS);
  }
  return rows;
}

function matchDeadlockHero(rawQuery: string, heroes: readonly DeadlockHeroCompact[]): DeadlockHeroCompact | null {
  const norm = normalizeQueryText(rawQuery);
  if (!norm) return null;

  for (const [alias, canonical] of DEADLOCK_HERO_ALIASES) {
    if (containsTokenPhrase(norm, alias)) {
      const target = canonical.toLowerCase();
      const found = heroes.find((h) => h.name.toLowerCase() === target);
      if (found) return found;
    }
  }

  for (const h of heroes) {
    if (containsTokenPhrase(norm, h.name)) return h;
  }

  const tokens = norm.split(' ').filter((t) => t.length >= 4 && !/^(?:deadlock|дедлок|билд|гайд|матчап|контрпик)/i.test(t));
  for (const token of tokens) {
    const found = heroes.find((h) => {
      const lname = h.name.toLowerCase();
      return lname.startsWith(token) || (lname.length >= 4 && token.startsWith(lname));
    });
    if (found) return found;
  }

  return null;
}

function buildDeadlockSlotPhase(
  slot: 'weapon' | 'vitality' | 'spirit',
  label: string,
  hero: DeadlockHeroCompact,
  itemsIndex: DeadlockItemsIndex,
  queryNorm: string,
): TelemetryPhase | null {
  const heroPopMatches: { upg: DeadlockUpgradeCompact; pickPct: number; winratePct: number; score: number }[] = [];
  const usedIds = new Set<number>();

  for (const pop of hero.popularItems) {
    const upg = itemsIndex.upgradesById.get(pop.itemId);
    if (!upg || upg.slotType !== slot) continue;
    usedIds.add(upg.id);
    const tierBonus = upg.tier >= 3 ? 16 : upg.tier === 2 ? 10 : 0;
    const kwBonus = containsTokenPhrase(queryNorm, upg.name) ? 40 : 0;
    const score = pop.pickPct * 0.75 + Math.max(0, pop.winratePct - 46) * 1.4 + tierBonus + kwBonus;
    heroPopMatches.push({ upg, pickPct: pop.pickPct, winratePct: pop.winratePct, score });
  }

  heroPopMatches.sort((a, b) => b.score - a.score);

  const items: TelemetryItem[] = heroPopMatches.slice(0, 5).map(({ upg, pickPct, winratePct }) => ({
    name: upg.name,
    iconUrl: upg.iconUrl,
    cost: upg.cost,
    statText: `${Math.round(pickPct)}% · ${winratePct.toFixed(1)}% WR`,
    ratio: '1:1',
    ...(upg.desc ? { desc: upg.desc } : {}),
  }));

  if (items.length < 4) {
    const fallbackPool = itemsIndex.upgradesBySlot[slot]
      .filter((u) => !usedIds.has(u.id))
      .sort((a, b) => {
        const aKw = containsTokenPhrase(queryNorm, a.name) ? 100 : 0;
        const bKw = containsTokenPhrase(queryNorm, b.name) ? 100 : 0;
        if (bKw !== aKw) return bKw - aKw;
        return b.tier - a.tier || b.cost - a.cost;
      });
    for (const upg of fallbackPool) {
      if (items.length >= 5) break;
      items.push({
        name: upg.name,
        iconUrl: upg.iconUrl,
        cost: upg.cost,
        statText: `T${upg.tier}`,
        ratio: '1:1',
        ...(upg.desc ? { desc: upg.desc } : {}),
      });
    }
  }

  if (items.length === 0) return null;
  return { id: slot, label, items };
}

interface DeadlockBundleResult {
  telemetry: SearchTelemetryBoard | null;
  sources: RawSourceItem[];
  matchedEntityEnglishName: string | null;
}

async function fetchDeadlockBundle(rawQuery: string): Promise<DeadlockBundleResult> {
  const [heroes, itemsIndex, counterStats, synergyStats] = await Promise.all([
    getDeadlockHeroes(),
    getDeadlockItemsIndex(),
    getDeadlockCounterStats(),
    getDeadlockSynergyStats(),
  ]);

  if (heroes.length === 0) {
    return { telemetry: null, sources: [], matchedEntityEnglishName: null };
  }

  const heroById = new Map<number, DeadlockHeroCompact>();
  for (const h of heroes) heroById.set(h.id, h);

  const hero = matchDeadlockHero(rawQuery, heroes);
  if (!hero) {
    // General Deadlock meta query: compute top winrate heroes from counter-stats
    const agg = new Map<number, { wins: number; matches: number }>();
    for (const r of counterStats) {
      const cur = agg.get(r.heroId) ?? { wins: 0, matches: 0 };
      cur.wins += r.wins;
      cur.matches += r.matches;
      agg.set(r.heroId, cur);
    }
    const topHeroes = [...agg.entries()]
      .filter(([id, s]) => s.matches >= 1000 && heroById.has(id))
      .map(([id, s]) => ({
        name: heroById.get(id)!.name,
        wr: Math.round((s.wins / s.matches) * 1000) / 10,
      }))
      .sort((a, b) => b.wr - a.wr)
      .slice(0, 6);

    if (topHeroes.length === 0) {
      return { telemetry: null, sources: [], matchedEntityEnglishName: null };
    }

    return {
      telemetry: null,
      matchedEntityEnglishName: null,
      sources: [
        {
          title: 'Deadlock API · Топ винрейт героев меты',
          url: 'https://deadlocktracker.gg/heroes',
          domain: 'deadlocktracker.gg',
          providerLabel: 'Deadlock API',
          snippet: `Лидеры текущей меты Deadlock: ${topHeroes.map((h) => `${h.name} (${h.wr}%)`).join(', ')}.`,
          kind: 'deadlock_api',
        },
      ],
    };
  }

  const heroRows = counterStats.filter((r) => r.heroId === hero.id);
  let totalWins = 0;
  let totalMatches = 0;
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let totalNetworth = 0;

  for (const r of heroRows) {
    totalWins += r.wins;
    totalMatches += r.matches;
    totalKills += r.kills;
    totalDeaths += r.deaths;
    totalAssists += r.assists;
    totalNetworth += r.networth;
  }

  const heroBaseWr = totalMatches > 0 ? Math.round((totalWins / totalMatches) * 1000) / 10 : undefined;
  const avgKda = totalDeaths > 0 ? Math.round(((totalKills + totalAssists) / totalDeaths) * 100) / 100 : undefined;
  const avgSouls = totalMatches > 0 && totalNetworth > 0 ? Math.round(totalNetworth / totalMatches) : undefined;

  const eligible150 = heroRows.filter((r) => r.matches >= 150 && heroById.has(r.enemyHeroId));
  const matchupPool =
    eligible150.length >= 6 ? eligible150 : heroRows.filter((r) => r.matches >= 30 && heroById.has(r.enemyHeroId));

  const baseWrNum = heroBaseWr ?? 50;
  const allMatchups: TelemetryMatchup[] = [];
  for (const r of matchupPool) {
    const enemy = heroById.get(r.enemyHeroId);
    if (!enemy || !enemy.portraitUrl) continue;
    const winRate = Math.round((r.wins / r.matches) * 1000) / 10;
    const deltaPct = Math.round((winRate - baseWrNum) * 10) / 10;
    allMatchups.push({
      name: enemy.name,
      portraitUrl: enemy.portraitUrl,
      portraitRatio: '1:1',
      winRate,
      deltaPct,
      matches: r.matches,
      pivotQuery: `Deadlock ${hero.name} против ${enemy.name} билд и контрпики`,
    });
  }

  const strongAgainst = [...allMatchups]
    .sort((a, b) => b.winRate - a.winRate || b.matches - a.matches)
    .slice(0, 5);
  const strongSet = new Set(strongAgainst.map((m) => m.name));
  const counters = [...allMatchups]
    .filter((m) => !strongSet.has(m.name))
    .sort((a, b) => a.winRate - b.winRate || b.matches - a.matches)
    .slice(0, 5);

  const heroSynRows = synergyStats.filter((r) => r.heroId1 === hero.id || r.heroId2 === hero.id);
  const synPool150 = heroSynRows.filter((r) => r.matches >= 150);
  const synPool = synPool150.length >= 4 ? synPool150 : heroSynRows.filter((r) => r.matches >= 30);

  const synergies: TelemetryMatchup[] = [];
  for (const r of synPool) {
    const allyId = r.heroId1 === hero.id ? r.heroId2 : r.heroId1;
    const ally = heroById.get(allyId);
    if (!ally || !ally.portraitUrl) continue;
    const winRate = Math.round((r.wins / r.matches) * 1000) / 10;
    const deltaPct = Math.round((winRate - baseWrNum) * 10) / 10;
    synergies.push({
      name: ally.name,
      portraitUrl: ally.portraitUrl,
      portraitRatio: '1:1',
      winRate,
      deltaPct,
      matches: r.matches,
      pivotQuery: `Deadlock ${hero.name} и ${ally.name} синергия и билд`,
    });
  }
  synergies.sort((a, b) => b.winRate - a.winRate || b.matches - a.matches);
  const topSynergies = synergies.slice(0, 4);

  const abilities = itemsIndex.abilitiesByHero.get(hero.id) ?? [];
  const queryNorm = normalizeQueryText(rawQuery);
  const phases: TelemetryPhase[] = [];
  const weaponPhase = buildDeadlockSlotPhase('weapon', 'Оружие', hero, itemsIndex, queryNorm);
  const vitalityPhase = buildDeadlockSlotPhase('vitality', 'Выживание', hero, itemsIndex, queryNorm);
  const spiritPhase = buildDeadlockSlotPhase('spirit', 'Спирит', hero, itemsIndex, queryNorm);
  if (weaponPhase) phases.push(weaponPhase);
  if (vitalityPhase) phases.push(vitalityPhase);
  if (spiritPhase) phases.push(spiritPhase);

  const kpis: TelemetryKpi[] = [];
  if (heroBaseWr !== undefined) {
    kpis.push({
      label: 'Винрейт',
      value: `${heroBaseWr}%`,
      sub: `${formatCompactCount(totalMatches)} матчей`,
      tone: heroBaseWr >= 51 ? 'good' : heroBaseWr <= 48.5 ? 'bad' : 'neutral',
    });
  }
  if (avgKda !== undefined) {
    kpis.push({
      label: 'Ср. KDA',
      value: avgKda.toFixed(2),
      tone: avgKda >= 2.2 ? 'good' : 'neutral',
    });
  }
  if (avgSouls !== undefined) {
    kpis.push({
      label: 'Ср. души',
      value: formatCompactCount(avgSouls),
      sub: 'за матч',
      tone: 'gold',
    });
  }
  if (topSynergies[0]) {
    kpis.push({
      label: 'Топ дуэт',
      value: topSynergies[0].name,
      sub: `${topSynergies[0].winRate}% WR`,
      tone: 'good',
    });
  }

  const badgeLabel = hero.heroType
    ? `${hero.heroType.charAt(0).toUpperCase()}${hero.heroType.slice(1)}`
    : 'Deadlock';

  const sourceUrl = 'https://deadlocktracker.gg/heroes';
  const telemetry: SearchTelemetryBoard = {
    gameId: 'deadlock',
    entityType: 'hero',
    name: hero.name,
    ...(hero.role ? { subtitle: hero.role } : {}),
    ...(hero.portraitUrl ? { portraitUrl: hero.portraitUrl, portraitRatio: '1:1' } : {}),
    badge: { label: badgeLabel, tone: 'cyan' },
    ...(hero.tags.length > 0 ? { tags: hero.tags } : {}),
    ...(abilities.length > 0 ? { abilities } : {}),
    kpis,
    ...(phases.length > 0 ? { phases } : {}),
    ...(strongAgainst.length > 0 ? { strongAgainst } : {}),
    ...(counters.length > 0 ? { counters } : {}),
    ...(topSynergies.length > 0 ? { synergies: topSynergies } : {}),
    sourceLabel: 'Deadlock API',
    sourceUrl,
  };

  const snippetParts: string[] = [];
  if (heroBaseWr !== undefined) {
    snippetParts.push(`WR: ${heroBaseWr}% (${formatCompactCount(totalMatches)} матчей)`);
  }
  if (avgKda !== undefined) snippetParts.push(`KDA: ${avgKda.toFixed(2)}`);
  if (avgSouls !== undefined) snippetParts.push(`Души/матч: ${formatCompactCount(avgSouls)}`);
  if (strongAgainst.length > 0) {
    snippetParts.push(`Силён против: ${strongAgainst.slice(0, 3).map((m) => `${m.name} (${m.winRate}%)`).join(', ')}`);
  }
  if (counters.length > 0) {
    snippetParts.push(`Контрпики: ${counters.slice(0, 3).map((m) => `${m.name} (${m.winRate}%)`).join(', ')}`);
  }
  if (topSynergies.length > 0) {
    snippetParts.push(`Синергии: ${topSynergies.slice(0, 3).map((s) => `${s.name} (${s.winRate}%)`).join(', ')}`);
  }
  if (weaponPhase && weaponPhase.items.length > 0) {
    snippetParts.push(`Оружие: ${weaponPhase.items.slice(0, 3).map((i) => i.name).join(', ')}`);
  }

  return {
    telemetry,
    matchedEntityEnglishName: hero.name,
    sources: [
      {
        title: `Deadlock API · ${hero.name} — винрейт, матчапы, синергии и билд`,
        url: sourceUrl,
        domain: 'deadlocktracker.gg',
        providerLabel: 'Deadlock API',
        ...(hero.portraitUrl ? { thumbnailUrl: hero.portraitUrl } : {}),
        snippet: snippetParts.join(' | '),
        kind: 'deadlock_api',
      },
    ],
  };
}

// ============================================================================
// Valorant Live Telemetry Engine (valorant-api.com)
// ============================================================================

interface ValorantAgentCompact {
  uuid: string;
  displayName: string;
  developerName: string;
  description?: string;
  portraitUrl: string;
  roleName: string;
  roleIconUrl?: string;
  abilities: TelemetryAbility[];
}

interface ValorantWeaponCompact {
  uuid: string;
  displayName: string;
  category: string;
  categoryText: string;
  cost: number;
  iconUrl: string;
  fireRate?: number;
  magSize?: number;
  headDmg?: number;
  bodyDmg?: number;
  legDmg?: number;
}

async function getValorantAgents(): Promise<ValorantAgentCompact[]> {
  const cached = dataCache.get('valorant:agents:ru');
  if (Array.isArray(cached)) return cached as ValorantAgentCompact[];

  const raw = await fetchJsonRaw<unknown>(
    'https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=ru-RU',
    7_000,
    1,
  );
  if (!isRecord(raw) || !Array.isArray(raw['data'])) return [];

  const slotKeyMap: Readonly<Record<string, { key: string; order: number }>> = {
    Ability1: { key: 'Q', order: 0 },
    Ability2: { key: 'E', order: 1 },
    Grenade: { key: 'C', order: 2 },
    Ultimate: { key: 'X', order: 3 },
  };

  const agents: ValorantAgentCompact[] = [];
  for (const row of raw['data']) {
    if (!isRecord(row)) continue;
    const uuid = row['uuid'];
    const displayName = typeof row['displayName'] === 'string' ? row['displayName'].trim() : '';
    const developerName = typeof row['developerName'] === 'string' ? row['developerName'].trim() : '';
    const portraitUrl =
      typeof row['displayIcon'] === 'string' && isSafeHttpUrl(row['displayIcon'])
        ? row['displayIcon']
        : typeof row['fullPortrait'] === 'string' && isSafeHttpUrl(row['fullPortrait'])
          ? row['fullPortrait']
          : '';
    if (typeof uuid !== 'string' || !displayName || !portraitUrl) continue;

    const roleObj = isRecord(row['role']) ? row['role'] : null;
    const roleName =
      roleObj && typeof roleObj['displayName'] === 'string' && roleObj['displayName'].trim()
        ? roleObj['displayName'].trim()
        : 'Агент';
    const roleIconUrl =
      roleObj && typeof roleObj['displayIcon'] === 'string' && isSafeHttpUrl(roleObj['displayIcon'])
        ? roleObj['displayIcon']
        : undefined;

    const description =
      typeof row['description'] === 'string' ? cleanRichDescription(row['description'], 160) : undefined;

    const abilEntries: { order: number; abil: TelemetryAbility }[] = [];
    if (Array.isArray(row['abilities'])) {
      for (const a of row['abilities']) {
        if (!isRecord(a)) continue;
        const slot = typeof a['slot'] === 'string' ? a['slot'] : '';
        const slotSpec = slotKeyMap[slot];
        if (!slotSpec) continue;
        const aName = typeof a['displayName'] === 'string' ? a['displayName'].trim() : '';
        const aIcon = typeof a['displayIcon'] === 'string' && isSafeHttpUrl(a['displayIcon']) ? a['displayIcon'] : '';
        if (!aName || !aIcon) continue;
        const aDesc = typeof a['description'] === 'string' ? cleanRichDescription(a['description'], 170) : undefined;
        abilEntries.push({
          order: slotSpec.order,
          abil: {
            key: slotSpec.key,
            name: aName,
            iconUrl: aIcon,
            ...(aDesc ? { desc: aDesc } : {}),
          },
        });
      }
    }
    abilEntries.sort((a, b) => a.order - b.order);

    agents.push({
      uuid,
      displayName,
      developerName,
      ...(description ? { description } : {}),
      portraitUrl,
      roleName,
      ...(roleIconUrl ? { roleIconUrl } : {}),
      abilities: abilEntries.map((e) => e.abil),
    });
  }

  if (agents.length > 0) {
    dataCache.set('valorant:agents:ru', agents, VALORANT_ASSETS_TTL_MS);
  }
  return agents;
}

async function getValorantWeapons(): Promise<ValorantWeaponCompact[]> {
  const cached = dataCache.get('valorant:weapons:ru');
  if (Array.isArray(cached)) return cached as ValorantWeaponCompact[];

  const raw = await fetchJsonRaw<unknown>('https://valorant-api.com/v1/weapons?language=ru-RU', 7_000, 1);
  if (!isRecord(raw) || !Array.isArray(raw['data'])) return [];

  const weapons: ValorantWeaponCompact[] = [];
  for (const row of raw['data']) {
    if (!isRecord(row)) continue;
    const uuid = row['uuid'];
    const displayName = typeof row['displayName'] === 'string' ? row['displayName'].trim() : '';
    const iconUrl =
      typeof row['displayIcon'] === 'string' && isSafeHttpUrl(row['displayIcon']) ? row['displayIcon'] : '';
    if (typeof uuid !== 'string' || !displayName || !iconUrl) continue;

    const shopData = isRecord(row['shopData']) ? row['shopData'] : null;
    const cost = shopData && typeof shopData['cost'] === 'number' ? shopData['cost'] : 0;
    const categoryText =
      shopData && typeof shopData['categoryText'] === 'string' && shopData['categoryText'].trim()
        ? shopData['categoryText'].trim()
        : 'Оружие';
    const category = typeof row['category'] === 'string' ? row['category'] : '';

    const stats = isRecord(row['weaponStats']) ? row['weaponStats'] : null;
    const fireRate =
      stats && typeof stats['fireRate'] === 'number' && Number.isFinite(stats['fireRate'])
        ? Math.round(stats['fireRate'] * 100) / 100
        : undefined;
    const magSize =
      stats && typeof stats['magazineSize'] === 'number' && Number.isFinite(stats['magazineSize'])
        ? stats['magazineSize']
        : undefined;

    let headDmg: number | undefined;
    let bodyDmg: number | undefined;
    let legDmg: number | undefined;
    if (stats && Array.isArray(stats['damageRanges']) && stats['damageRanges'].length > 0) {
      const firstRange = stats['damageRanges'][0];
      if (isRecord(firstRange)) {
        if (typeof firstRange['headDamage'] === 'number') headDmg = Math.round(firstRange['headDamage']);
        if (typeof firstRange['bodyDamage'] === 'number') bodyDmg = Math.round(firstRange['bodyDamage']);
        if (typeof firstRange['legDamage'] === 'number') legDmg = Math.round(firstRange['legDamage']);
      }
    }

    weapons.push({
      uuid,
      displayName,
      category,
      categoryText,
      cost,
      iconUrl,
      ...(fireRate !== undefined ? { fireRate } : {}),
      ...(magSize !== undefined ? { magSize } : {}),
      ...(headDmg !== undefined ? { headDmg } : {}),
      ...(bodyDmg !== undefined ? { bodyDmg } : {}),
      ...(legDmg !== undefined ? { legDmg } : {}),
    });
  }

  if (weapons.length > 0) {
    dataCache.set('valorant:weapons:ru', weapons, VALORANT_ASSETS_TTL_MS);
  }
  return weapons;
}

function matchValorantAgent(rawQuery: string, agents: readonly ValorantAgentCompact[]): ValorantAgentCompact | null {
  const norm = normalizeQueryText(rawQuery);
  if (!norm) return null;

  for (const [alias, canonical] of VALORANT_AGENT_ALIASES) {
    if (containsTokenPhrase(norm, alias)) {
      const target = canonical.toLowerCase();
      const found = agents.find((a) => a.displayName.toLowerCase() === target);
      if (found) return found;
    }
  }

  for (const a of agents) {
    if (containsTokenPhrase(norm, a.displayName) || (a.developerName && containsTokenPhrase(norm, a.developerName))) {
      return a;
    }
  }
  return null;
}

function matchValorantWeapon(rawQuery: string, weapons: readonly ValorantWeaponCompact[]): ValorantWeaponCompact | null {
  const norm = normalizeQueryText(rawQuery);
  if (!norm) return null;

  for (const [alias, canonical] of VALORANT_WEAPON_ALIASES) {
    if (containsTokenPhrase(norm, alias)) {
      const target = canonical.toLowerCase();
      const found = weapons.find((w) => w.displayName.toLowerCase() === target);
      if (found) return found;
    }
  }

  for (const w of weapons) {
    if (containsTokenPhrase(norm, w.displayName)) return w;
  }
  return null;
}

function buildValorantLoadoutPhases(
  weapons: readonly ValorantWeaponCompact[],
  preferSniper = false,
): TelemetryPhase[] {
  const byName = new Map<string, ValorantWeaponCompact>();
  for (const w of weapons) byName.set(w.displayName.toLowerCase(), w);

  const pickWeapons = (names: readonly string[]): TelemetryItem[] => {
    const items: TelemetryItem[] = [];
    for (const n of names) {
      const w = byName.get(n.toLowerCase());
      if (!w) continue;
      const dmgStat =
        w.headDmg !== undefined && w.bodyDmg !== undefined ? `${w.headDmg}/${w.bodyDmg} урон` : w.categoryText;
      items.push({
        name: w.displayName,
        iconUrl: w.iconUrl,
        ...(w.cost > 0 ? { cost: w.cost } : {}),
        statText: dmgStat,
        ratio: '4:3',
        desc: `${w.categoryText}${w.fireRate ? ` · ${w.fireRate} выстр/с` : ''}${w.magSize ? ` · ${w.magSize} патр.` : ''}`,
      });
    }
    return items;
  };

  const ecoItems = pickWeapons(['Classic', 'Shorty', 'Ghost', 'Sheriff']);
  const forceItems = pickWeapons(
    preferSniper ? ['Marshal', 'Outlaw', 'Spectre', 'Stinger', 'Bulldog'] : ['Spectre', 'Stinger', 'Marshal', 'Outlaw', 'Bulldog'],
  );
  const fullItems = pickWeapons(
    preferSniper ? ['Operator', 'Vandal', 'Phantom', 'Guardian', 'Odin'] : ['Vandal', 'Phantom', 'Operator', 'Guardian', 'Odin'],
  );

  const phases: TelemetryPhase[] = [];
  if (ecoItems.length > 0) phases.push({ id: 'eco', label: 'Эко', items: ecoItems });
  if (forceItems.length > 0) phases.push({ id: 'force', label: 'Форс', items: forceItems });
  if (fullItems.length > 0) phases.push({ id: 'full', label: 'Фулл-бай', items: fullItems });
  return phases;
}

interface ValorantBundleResult {
  telemetry: SearchTelemetryBoard | null;
  sources: RawSourceItem[];
  matchedEntityEnglishName: string | null;
}

async function fetchValorantBundle(rawQuery: string): Promise<ValorantBundleResult> {
  const [agents, weapons] = await Promise.all([getValorantAgents(), getValorantWeapons()]);
  if (agents.length === 0 && weapons.length === 0) {
    return { telemetry: null, sources: [], matchedEntityEnglishName: null };
  }

  const matchedAgent = matchValorantAgent(rawQuery, agents);
  const matchedWeapon = matchValorantWeapon(rawQuery, weapons);

  if (matchedAgent) {
    const isSniperAgent = /^(?:jett|chamber)$/i.test(matchedAgent.displayName);
    const phases = buildValorantLoadoutPhases(weapons, isSniperAgent);
    const ultAbility = matchedAgent.abilities.find((a) => a.key === 'X');

    const roleTagsMap: Readonly<Record<string, readonly string[]>> = {
      дуэлянт: ['Энтри-фраггер', 'Агрессия'],
      страж: ['Удержание плента', 'Фланг-контроль'],
      специалист: ['Смоки', 'Контроль карты'],
      зачинщик: ['Разведка', 'Флеш-поддержка'],
    };
    const extraTags = roleTagsMap[matchedAgent.roleName.toLowerCase()] ?? [];

    const kpis: TelemetryKpi[] = [
      { label: 'Роль', value: matchedAgent.roleName, tone: 'neutral' },
      {
        label: 'Фулл-бай',
        value: isSniperAgent ? 'Operator / Vandal' : 'Vandal / Phantom',
        sub: isSniperAgent ? '2900–4700 кр.' : '2900 кр.',
        tone: 'gold',
      },
      {
        label: 'Эко-пик',
        value: 'Sheriff / Ghost',
        sub: '500–800 кр.',
        tone: 'good',
      },
      ...(ultAbility ? [{ label: 'Ультимейт (X)', value: ultAbility.name, tone: 'neutral' as const }] : []),
    ];

    const firstSentence = matchedAgent.description?.split(/(?<=[.!?])\s+/)[0]?.slice(0, 120);
    const sourceUrl = 'https://playvalorant.com/ru-ru/agents/';

    const telemetry: SearchTelemetryBoard = {
      gameId: 'valorant',
      entityType: 'agent',
      name: matchedAgent.displayName,
      ...(firstSentence ? { subtitle: firstSentence } : {}),
      portraitUrl: matchedAgent.portraitUrl,
      portraitRatio: '1:1',
      badge: {
        label: matchedAgent.roleName,
        tone: 'cyan',
        ...(matchedAgent.roleIconUrl ? { iconUrl: matchedAgent.roleIconUrl } : {}),
      },
      tags: [matchedAgent.roleName, ...extraTags],
      ...(matchedAgent.abilities.length > 0 ? { abilities: matchedAgent.abilities } : {}),
      kpis,
      ...(phases.length > 0 ? { phases } : {}),
      sourceLabel: 'Valorant API',
      sourceUrl,
    };

    const abilSummary = matchedAgent.abilities.map((a) => `${a.key ?? ''}: ${a.name}`).join(', ');
    return {
      telemetry,
      matchedEntityEnglishName: matchedAgent.displayName,
      sources: [
        {
          title: `Valorant API · ${matchedAgent.displayName} (${matchedAgent.roleName}) — способности и арсенал`,
          url: sourceUrl,
          domain: 'valorant-api.com',
          providerLabel: 'Valorant API',
          thumbnailUrl: matchedAgent.portraitUrl,
          snippet: `${matchedAgent.description ?? ''} | Умения: ${abilSummary}`.trim(),
          kind: 'valorant_api',
        },
      ],
    };
  }

  if (matchedWeapon) {
    const phases = buildValorantLoadoutPhases(weapons, /^(?:operator|marshal|outlaw)$/i.test(matchedWeapon.displayName));
    const dmgValue =
      matchedWeapon.headDmg !== undefined &&
      matchedWeapon.bodyDmg !== undefined &&
      matchedWeapon.legDmg !== undefined
        ? `${matchedWeapon.headDmg} / ${matchedWeapon.bodyDmg} / ${matchedWeapon.legDmg}`
        : '—';

    const kpis: TelemetryKpi[] = [
      { label: 'Цена', value: `${matchedWeapon.cost} кр.`, tone: 'gold' },
      { label: 'Голова / Тело / Ноги', value: dmgValue, tone: 'good' },
      ...(matchedWeapon.fireRate !== undefined
        ? [{ label: 'Скорострельность', value: `${matchedWeapon.fireRate} выстр/с`, tone: 'neutral' as const }]
        : []),
      ...(matchedWeapon.magSize !== undefined
        ? [{ label: 'Магазин', value: `${matchedWeapon.magSize} патр.`, tone: 'neutral' as const }]
        : []),
    ];

    const sourceUrl = 'https://playvalorant.com/ru-ru/arsenal/';
    const telemetry: SearchTelemetryBoard = {
      gameId: 'valorant',
      entityType: 'weapon',
      name: matchedWeapon.displayName,
      subtitle: `${matchedWeapon.categoryText} · ${matchedWeapon.cost} кредитов`,
      portraitUrl: matchedWeapon.iconUrl,
      portraitRatio: '16:9',
      badge: { label: matchedWeapon.categoryText, tone: 'gold' },
      tags: [matchedWeapon.categoryText, `${matchedWeapon.cost} кр.`],
      kpis,
      ...(phases.length > 0 ? { phases } : {}),
      sourceLabel: 'Valorant API',
      sourceUrl,
    };

    return {
      telemetry,
      matchedEntityEnglishName: matchedWeapon.displayName,
      sources: [
        {
          title: `Valorant API · ${matchedWeapon.displayName} — характеристики и урон`,
          url: sourceUrl,
          domain: 'valorant-api.com',
          providerLabel: 'Valorant API',
          thumbnailUrl: matchedWeapon.iconUrl,
          snippet: `Класс: ${matchedWeapon.categoryText} | Цена: ${matchedWeapon.cost} кр. | Урон (голова/тело/ноги): ${dmgValue}${
            matchedWeapon.fireRate ? ` | Скорострельность: ${matchedWeapon.fireRate} выстр/с` : ''
          }${matchedWeapon.magSize ? ` | Магазин: ${matchedWeapon.magSize}` : ''}`,
          kind: 'valorant_api',
        },
      ],
    };
  }

  // General Valorant query: provide summary of available roles & key weapons
  if (agents.length > 0) {
    return {
      telemetry: null,
      matchedEntityEnglishName: null,
      sources: [
        {
          title: `Valorant API · Актуальный ростер (${agents.length} агентов)`,
          url: 'https://playvalorant.com/ru-ru/agents/',
          domain: 'valorant-api.com',
          providerLabel: 'Valorant API',
          snippet: `Доступные агенты: ${agents.slice(0, 12).map((a) => `${a.displayName} (${a.roleName})`).join(', ')}.`,
          kind: 'valorant_api',
        },
      ],
    };
  }

  return { telemetry: null, sources: [], matchedEntityEnglishName: null };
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

  const firstThumb = trimmedDeals.find((d) => isSafeHttpUrl(d.thumb))?.thumb;
  return {
    deals: trimmedDeals,
    sources: [
      {
        title: `CheapShark · Скидки и минимальные цены: ${clean}`,
        url: `https://www.cheapshark.com/search#q:${encodeURIComponent(clean)}`,
        domain: 'cheapshark.com',
        providerLabel: 'CheapShark',
        ...(firstThumb ? { thumbnailUrl: firstThumb } : {}),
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

  const rawHits: { pageid: number; title: string; snippet: string }[] = [];
  for (const item of searchData['query']['search']) {
    if (!isRecord(item)) continue;
    const pageid = item['pageid'];
    const title = item['title'];
    const snippet = typeof item['snippet'] === 'string' ? stripBbCodeAndHtml(item['snippet'], 260) : '';
    if (typeof pageid === 'number' && typeof title === 'string' && title.trim()) {
      rawHits.push({ pageid, title: title.trim(), snippet });
    }
  }

  // Prefer main articles (exact match or no subpage slash like "/Storyline") over subpages
  const cleanLower = clean.toLowerCase();
  rawHits.sort((a, b) => {
    const aExact = Number(a.title.toLowerCase() === cleanLower);
    const bExact = Number(b.title.toLowerCase() === cleanLower);
    if (bExact !== aExact) return bExact - aExact;
    const aSub = Number(a.title.includes('/'));
    const bSub = Number(b.title.includes('/'));
    return aSub - bSub;
  });
  const hits = rawHits.slice(0, limit);

  if (hits.length === 0) return [];

  const pageIds = hits.map((h) => h.pageid).join('|');
  const extractUrl = `${apiUrl}?action=query&prop=extracts|pageimages&exintro=1&explaintext=1&exchars=550&piprop=thumbnail&pithumbsize=200&pageids=${encodeURIComponent(pageIds)}&format=json`;
  const extractData = await fetchJsonCached<unknown>(`mw:ep:${apiUrl}:${pageIds}`, extractUrl);
  const pagesObj =
    isRecord(extractData) && isRecord(extractData['query']) && isRecord(extractData['query']['pages'])
      ? extractData['query']['pages']
      : null;

  const sources: RawSourceItem[] = [];
  for (const hit of hits) {
    let extractText = '';
    let thumbnailUrl: string | undefined;
    if (pagesObj) {
      const pageEntry = pagesObj[String(hit.pageid)];
      if (isRecord(pageEntry)) {
        if (typeof pageEntry['extract'] === 'string') {
          extractText = pageEntry['extract'].replace(/\s+/g, ' ').trim();
        }
        if (isRecord(pageEntry['thumbnail']) && typeof pageEntry['thumbnail']['source'] === 'string') {
          const thumbCandidate = pageEntry['thumbnail']['source'];
          // Fandom's static.wikia.nocookie.net sends CORP same-origin which browsers block cross-origin.
          if (isSafeHttpUrl(thumbCandidate) && !/static\.wikia\.nocookie\.net/i.test(thumbCandidate)) {
            thumbnailUrl = thumbCandidate;
          }
        }
      }
    }
    const finalSnippet = (extractText || hit.snippet || hit.title).slice(0, 440);
    const pageUrl = `${pageBase}${encodeURIComponent(hit.title.replace(/ /g, '_'))}`;
    const rawDomain = extractDomain(pageUrl);
    sources.push({
      title: hit.title,
      url: pageUrl,
      domain: cleanSourceDomain(rawDomain),
      providerLabel: resolveProviderLabel(kind, rawDomain),
      ...(thumbnailUrl ? { thumbnailUrl } : {}),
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
    (!wikiSpec && detectedGame !== 'deadlock') || detectedGame === 'auto' || mode === 'web' || mode === 'fps';

  if (shouldQueryRuWiki) {
    const gamePrefix = detectedGame !== 'auto' ? `${GAME_LABELS[detectedGame]} ` : '';
    const scopedRuTerm = gamePrefix && !ruTerm.toLowerCase().includes(GAME_LABELS[detectedGame].toLowerCase())
      ? `${gamePrefix}${ruTerm}`
      : ruTerm;
    tasks.push(
      queryMediaWiki('https://ru.wikipedia.org/w/api.php', 'https://ru.wikipedia.org/wiki/', scopedRuTerm.slice(0, 80), 'wikipedia', 2),
    );
  }

  const results = await Promise.all(tasks);
  const combined = results.flat();

  if (combined.length < 2 && detectedGame === 'auto') {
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
    const rawDomain = src.domain || extractDomain(src.url);
    const domain = cleanSourceDomain(rawDomain);
    const providerLabel = src.providerLabel?.trim() || resolveProviderLabel(src.kind, rawDomain);
    finalized.push({
      index: finalized.length + 1,
      title: src.title.slice(0, 140),
      url: src.url,
      domain,
      snippet: src.snippet.slice(0, 440),
      kind: src.kind,
      providerLabel,
      ...(src.publishedAt ? { publishedAt: src.publishedAt } : {}),
      ...(isSafeHttpUrl(src.thumbnailUrl) ? { thumbnailUrl: src.thumbnailUrl } : {}),
    });
    if (finalized.length >= maxSources) break;
  }
  return finalized;
}

function buildFallbackEntityTelemetryBoard(
  detectedGame: GamingSearchGameId,
  gameCard: SearchGameCard | null,
  deals: readonly SearchDealItem[],
  sources: readonly SearchSourceItem[],
): SearchTelemetryBoard | null {
  const wikiThumbSource =
    sources.find((s) => s.kind === 'wiki' && isSafeHttpUrl(s.thumbnailUrl) && !s.title.includes('/')) ??
    sources.find((s) => s.kind === 'wiki' && isSafeHttpUrl(s.thumbnailUrl)) ??
    sources.find((s) => s.kind === 'wikipedia' && isSafeHttpUrl(s.thumbnailUrl));
  if (!wikiThumbSource || !wikiThumbSource.thumbnailUrl) return null;

  const kpis: TelemetryKpi[] = [];
  if (gameCard?.currentPlayers !== undefined) {
    kpis.push({
      label: 'Steam Онлайн',
      value: formatCompactCount(gameCard.currentPlayers),
      sub: 'игроков сейчас',
      tone: 'good',
    });
  }
  if (gameCard?.priceText) {
    kpis.push({
      label: gameCard.steamAppId ? 'Цена Steam' : 'Доступ',
      value: gameCard.priceText,
      ...(gameCard.discountPercent ? { sub: `-${gameCard.discountPercent}%` } : {}),
      tone: gameCard.discountPercent ? 'good' : 'gold',
    });
  }
  const bestDeal = deals[0];
  if (bestDeal) {
    kpis.push({
      label: 'Мин. цена',
      value: `$${bestDeal.cheapestPriceUsd}`,
      ...(bestDeal.savingsPct ? { sub: `-${bestDeal.savingsPct}%` } : bestDeal.storeName ? { sub: bestDeal.storeName } : {}),
      tone: 'gold',
    });
  }
  if (gameCard?.latestPatchDate) {
    kpis.push({
      label: 'Свежий патч',
      value: gameCard.latestPatchDate,
      tone: 'neutral',
    });
  }
  if (kpis.length === 0) {
    kpis.push({
      label: 'Источник',
      value: wikiThumbSource.providerLabel ?? 'Wiki',
      sub: detectedGame !== 'auto' ? GAME_LABELS[detectedGame] : 'Игровая база',
      tone: 'neutral',
    });
  }

  const gameTitle = detectedGame !== 'auto' ? GAME_LABELS[detectedGame] : gameCard?.title ?? 'Игровая база';
  const badgeLabel = wikiThumbSource.providerLabel ?? 'Wiki';

  return {
    gameId: detectedGame !== 'auto' ? detectedGame : 'custom',
    entityType: 'entity',
    name: wikiThumbSource.title,
    subtitle: gameTitle,
    portraitUrl: wikiThumbSource.thumbnailUrl,
    portraitRatio: '1:1',
    badge: { label: badgeLabel, tone: 'cyan' },
    tags: [gameTitle, badgeLabel],
    kpis: kpis.slice(0, 4),
    sourceLabel: badgeLabel,
    sourceUrl: wikiThumbSource.url,
  };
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
  telemetry: SearchTelemetryBoard | null,
): string {
  const modeGuidance: Record<GamingSearchMode, string> = {
    build:
      'Фокус: про-аналитика меты, разбор таймингов завершённых кор-предметов, математическое подтверждение матчапами и контр-адаптация.',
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

  const hasVisualBoard = Boolean(
    telemetry &&
      ((telemetry.phases && telemetry.phases.length > 0) ||
        (telemetry.counters && telemetry.counters.length > 0) ||
        (telemetry.strongAgainst && telemetry.strongAgainst.length > 0)),
  );
  const hasMatchupData = Boolean(
    telemetry && ((telemetry.counters && telemetry.counters.length > 0) || (telemetry.strongAgainst && telemetry.strongAgainst.length > 0)),
  );
  const hasRankBrackets = Boolean(telemetry?.rankBrackets && telemetry.rankBrackets.length > 0);
  const isHeroProofQuery = telemetry !== null && (telemetry.entityType === 'hero' || hasMatchupData || hasRankBrackets);
  const isValorantEntityQuery = telemetry !== null && (telemetry.entityType === 'agent' || telemetry.entityType === 'weapon');

  const antiSlopRules: string[] = [
    'Правила ответа (Anti-Slop Pro-Coach):',
    '- Отвечай на русском языке как элитный киберспортивный тренер: лаконично, плотно по фактам, без воды, банальностей и вступлений.',
    '- Используй чистый Markdown: заголовки ###, компактные таблицы, **жирные** названия предметов, цифр и ключевых выводов.',
    '- ГИГИЕНА ЦИТИРОВАНИЯ: ставь максимум ОДНУ ссылку на источник [N] на абзац, секцию или таблицу. СТРОГО ЗАПРЕЩЕНО лепить [1] в конце каждого пункта списка!',
    '- Никогда не выдумывай несуществующие номера источников, URL или фейковые проценты винрейта, которых нет в переданных данных.',
  ];

  if (hasVisualBoard) {
    antiSlopRules.push(
      '- ЖЁСТКИЙ ЗАПРЕТ: визуальная панель телеметрии (предметы по стадиям, иконки способностей, винрейт по рангам, контрпики) УЖЕ отрендерена над твоим текстом. НИКОГДА не переписывай сырым списком стартовые/ранние/мид/лейт предметы вроде `- Iron Branch [1]`, `- Tango [1]`!',
    );
  }

  if (isHeroProofQuery) {
    antiSlopRules.push(
      '- ОБЯЗАТЕЛЬНАЯ СТРУКТУРА ДОКАЗАТЕЛЬНОГО РАЗБОРА:',
      '  1. `### Мета и винрейт по рангам` — разбери конкретные цифры винрейта, разрыв между низкими и высокими рангами / про-сценой и целевые ориентиры по бенчмаркам (GPM/XPM/урон или KDA/души).',
      '  2. `### Логика сборки и тайминги` — объясни *ПОЧЕМУ* ключевые завершённые предметы (с указанием цены) выигрывают конкретные тайминги, драки и механики, вместо сухого перечисления.',
      '  3. `### Подтверждение матчапами` — добавь компактную Markdown-таблицу `| Матчап | WR% | Матчей | Тактика / Предмет-ответ |` с РЕАЛЬНЫМИ цифрами из переданной статистики матчапов.',
    );
  } else if (isValorantEntityQuery) {
    antiSlopRules.push(
      '- ОБЯЗАТЕЛЬНАЯ СТРУКТУРА РАЗБОРА VALORANT:',
      '  1. `### Роль в мете и сильные стороны` — как агент/оружие работает в раундах и на каких дистанциях/картах раскрывается.',
      '  2. `### Способности, тайминги и экономика` — как комбинировать умения и выбирать закупы (Эко / Форс / Фулл-бай) без сухого переписывания таблицы оружия.',
      '  3. `### Контр-игра и ситуации` — компактная Markdown-таблица `| Ситуация / Противник | План игры | Оружие / Умение |`.',
    );
  }

  antiSlopRules.push(
    '- В самом конце ответа добавь отдельную строку ровно: ---FOLLOWUPS---',
    '- После строки ---FOLLOWUPS--- напиши ровно 3 коротких, конкретных вопроса на русском для продолжения диалога (по одному на строку, без нумерации и маркеров).',
  );

  return [
    'Ты Giga Search · Gaming Edition — про-коуч и игровой ИИ-поисковик на движке Gemini Helium.',
    `Контекст игры: ${detectedGameLabel}. Режим: ${mode}. ${modeGuidance[mode]}`,
    visionNote,
    ...antiSlopRules,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildLiveContextBlock(
  query: string,
  gameCard: SearchGameCard | null,
  dotaMeta: SearchDotaMetaCard | null,
  telemetry: SearchTelemetryBoard | null,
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

  if (telemetry) {
    lines.push(
      '',
      `=== ЖИВАЯ ТЕЛЕМЕТРИЯ (${telemetry.sourceLabel ?? telemetry.gameId}) · ${telemetry.name} (${telemetry.entityType}) ===`,
    );
    if (telemetry.badge || telemetry.tags?.length) {
      lines.push(
        `Профиль: ${telemetry.badge ? telemetry.badge.label : ''}${
          telemetry.tags?.length ? ` | Теги: ${telemetry.tags.join(', ')}` : ''
        }`,
      );
    }
    if (telemetry.kpis.length > 0) {
      lines.push(
        `Ключевые KPI и бенчмарки: ${telemetry.kpis
          .map((k) => `${k.label}: ${k.value}${k.sub ? ` (${k.sub})` : ''}`)
          .join(' | ')}`,
      );
    }
    if (telemetry.rankBrackets && telemetry.rankBrackets.length > 0) {
      lines.push(
        `Винрейт по рангам: ${telemetry.rankBrackets
          .map((b) => `${b.label}: ${b.winRate}%${b.picks ? ` (${formatCompactCount(b.picks)} игр)` : ''}`)
          .join(' | ')}`,
      );
    }
    if (telemetry.abilities && telemetry.abilities.length > 0) {
      lines.push(
        `Способности: ${telemetry.abilities
          .map((a) => `${a.key ? `[${a.key}] ` : ''}${a.name}${a.desc ? ` — ${a.desc.slice(0, 90)}` : ''}`)
          .join(' ; ')}`,
      );
    }
    if (telemetry.phases && telemetry.phases.length > 0) {
      lines.push('Завершённые сборки и арсенал по стадиям (УЖЕ показаны в UI-панели, НЕ переписывай голым списком):');
      for (const ph of telemetry.phases) {
        const itemsTxt = ph.items
          .map((it) => {
            const metaParts: string[] = [];
            if (it.cost) metaParts.push(`${it.cost}`);
            if (it.statText) metaParts.push(it.statText);
            return `${it.name}${metaParts.length > 0 ? ` (${metaParts.join(', ')})` : ''}`;
          })
          .join(', ');
        lines.push(`- ${ph.label}: ${itemsTxt}`);
      }
    }
    if (telemetry.strongAgainst && telemetry.strongAgainst.length > 0) {
      lines.push(
        `Силён против (ТОП-5 реальных матчапов): ${telemetry.strongAgainst
          .map(
            (m) =>
              `${m.name}: ${m.winRate}% WR${m.deltaPct !== undefined ? ` (${m.deltaPct >= 0 ? '+' : ''}${m.deltaPct}%)` : ''}, ${m.matches} матчей`,
          )
          .join(' | ')}`,
      );
    }
    if (telemetry.counters && telemetry.counters.length > 0) {
      lines.push(
        `Контрпики / слабые матчапы (ТОП-5 реальных): ${telemetry.counters
          .map(
            (m) =>
              `${m.name}: ${m.winRate}% WR${m.deltaPct !== undefined ? ` (${m.deltaPct >= 0 ? '+' : ''}${m.deltaPct}%)` : ''}, ${m.matches} матчей`,
          )
          .join(' | ')}`,
      );
    }
    if (telemetry.synergies && telemetry.synergies.length > 0) {
      lines.push(
        `Лучшие дуэты / синергии: ${telemetry.synergies
          .map(
            (s) =>
              `${s.name}: ${s.winRate}% WR${s.deltaPct !== undefined ? ` (${s.deltaPct >= 0 ? '+' : ''}${s.deltaPct}%)` : ''}, ${s.matches} матчей`,
          )
          .join(' | ')}`,
      );
    }
  } else if (dotaMeta) {
    lines.push('', `Живая статистика OpenDota по герою ${dotaMeta.heroName}:`);
    lines.push(
      `Атрибут: ${dotaMeta.primaryAttr.toUpperCase()} | Роли: ${dotaMeta.roles.join(', ') || '—'}${
        dotaMeta.pubWinRate !== undefined ? ` | Пабы WR: ${dotaMeta.pubWinRate}%` : ''
      }${dotaMeta.proWinRate !== undefined ? ` | Про WR: ${dotaMeta.proWinRate}%` : ''}`,
    );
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
    lines.push('', 'Пронумерованные источники (цитируй строго через [N], макс 1 раз на абзац/секцию):');
    for (const s of sources) {
      const dateTag = s.publishedAt ? ` (${s.publishedAt})` : '';
      const provider = s.providerLabel || s.domain;
      lines.push(`[${s.index}] ${s.title}${dateTag} — ${provider}: ${s.snippet}`);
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
  telemetry: SearchTelemetryBoard | null,
  gameCard: SearchGameCard | null,
): string[] {
  if (telemetry && telemetry.gameId === 'deadlock' && telemetry.entityType === 'hero') {
    const topCounter = telemetry.counters?.[0]?.name;
    return [
      topCounter
        ? `Как играть на ${telemetry.name} против ${topCounter} и какие предметы брать?`
        : `Какие предметы на ${telemetry.name} брать против высокого спирит-урона?`,
      `Оптимальный порядок прокачки умений на ${telemetry.name}`,
      `Лучшие напарники на линию для ${telemetry.name} в текущем патче`,
    ];
  }
  if (telemetry && telemetry.gameId === 'valorant') {
    if (telemetry.entityType === 'agent') {
      return [
        `Лучшие карты и сетапы для ${telemetry.name} в рейтинге`,
        `Как играть против ${telemetry.name} и контрить его способности?`,
        `Оптимальная экономика и выбор оружия за ${telemetry.name}`,
      ];
    }
    return [
      `Сравнение ${telemetry.name} с конкурентами по отдаче и дистанции`,
      `На каких раундах и картах ${telemetry.name} эффективнее всего?`,
      `Лучшие агенты под игру с ${telemetry.name}`,
    ];
  }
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
  telemetry: SearchTelemetryBoard | null,
  deals: readonly SearchDealItem[],
  sources: readonly SearchSourceItem[],
  hasImage: boolean,
): string {
  const sections: string[] = [];

  if (hasImage) {
    sections.push(
      '> Анализ скриншота через **Gemini Helium Vision** сейчас недоступен (нет активного `GEMINI_API_KEY` или превышен лимит). Ниже — живая телеметрия из игровых API.',
    );
  }

  if (telemetry && telemetry.entityType !== 'entity') {
    const telemetrySource = sources.find(
      (s) => s.kind === 'opendota' || s.kind === 'deadlock_api' || s.kind === 'valorant_api',
    );
    const cite = telemetrySource ? ` [${telemetrySource.index}]` : '';

    // 1. Meta & Rank Brackets
    const metaBullets: string[] = [];
    if (telemetry.kpis.length > 0) {
      metaBullets.push(
        `- **Ключевые показатели:** ${telemetry.kpis
          .map((k) => `${k.label} **${k.value}**${k.sub ? ` (${k.sub})` : ''}`)
          .join(' · ')}${cite}`,
      );
    }
    if (telemetry.rankBrackets && telemetry.rankBrackets.length >= 2) {
      const low = telemetry.rankBrackets[0];
      const high = telemetry.rankBrackets[telemetry.rankBrackets.length - 1];
      if (low && high) {
        const gap = Math.round((high.winRate - low.winRate) * 10) / 10;
        const gapSign = gap >= 0 ? `+${gap}%` : `${gap}%`;
        metaBullets.push(
          `- **Динамика по рангам:** ${telemetry.rankBrackets
            .map((b) => `${b.label} **${b.winRate}%**`)
            .join(' → ')} (разрыв высоких и низких рангов: **${gapSign}**).`,
        );
      }
    }
    if (metaBullets.length > 0) {
      const headingTitle =
        telemetry.rankBrackets && telemetry.rankBrackets.length > 0
          ? `### Мета и винрейт по рангам · ${telemetry.name}`
          : telemetry.entityType === 'hero'
            ? `### Мета и показатели · ${telemetry.name}`
            : `### Профиль и характеристики · ${telemetry.name}`;
      sections.push(`${headingTitle}\n${metaBullets.join('\n')}`);
    }

    // 2. Build Logic & Timings (only completed core/loadout phases, never raw consumables!)
    if (telemetry.phases && telemetry.phases.length > 0) {
      const corePhases = telemetry.phases.filter((p) => p.id !== 'start' && p.id !== 'early');
      const displayPhases = corePhases.length > 0 ? corePhases : telemetry.phases;
      const currencyUnit =
        telemetry.gameId === 'dota2' ? 'г' : telemetry.gameId === 'deadlock' ? ' душ' : ' кр.';
      const buildLines = displayPhases.map((ph) => {
        const itemsStr = ph.items
          .slice(0, 4)
          .map((i) => `**${i.name}**${i.cost ? ` (${i.cost}${currencyUnit})` : ''}`)
          .join(', ');
        return `- **${ph.label}:** ${itemsStr}`;
      });
      sections.push(`### Логика сборки и ключевые слоты${cite}\n${buildLines.join('\n')}`);
    }

    // 3. Matchup Proofs Table
    const hasMatchups = Boolean(
      (telemetry.strongAgainst && telemetry.strongAgainst.length > 0) ||
        (telemetry.counters && telemetry.counters.length > 0),
    );
    if (hasMatchups) {
      const rows: string[] = ['| Матчап | WR% | Дельта | Матчей | Тип |', '|---|---:|---:|---:|---|'];
      for (const m of (telemetry.strongAgainst ?? []).slice(0, 3)) {
        const d = m.deltaPct !== undefined ? `${m.deltaPct >= 0 ? '+' : ''}${m.deltaPct}%` : '—';
        rows.push(`| **${m.name}** | **${m.winRate}%** | ${d} | ${m.matches} | Выгодный |`);
      }
      for (const m of (telemetry.counters ?? []).slice(0, 3)) {
        const d = m.deltaPct !== undefined ? `${m.deltaPct >= 0 ? '+' : ''}${m.deltaPct}%` : '—';
        rows.push(`| **${m.name}** | **${m.winRate}%** | ${d} | ${m.matches} | Контрпик |`);
      }
      let matchupSection = `### Подтверждение матчапами${cite}\n${rows.join('\n')}`;
      if (telemetry.synergies && telemetry.synergies.length > 0) {
        matchupSection += `\n\n- **Лучшие дуэты:** ${telemetry.synergies
          .slice(0, 4)
          .map((s) => `**${s.name}** (${s.winRate}% WR, ${formatCompactCount(s.matches)} матчей)`)
          .join(' · ')}`;
      }
      sections.push(matchupSection);
    }
  } else {
    sections.push(`### Игровая сводка: ${query}`);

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
          `- **Пабы:** винрейт **${dotaMeta.pubWinRate}%**${dotaMeta.pubPickCount ? ` (${dotaMeta.pubPickCount.toLocaleString('ru-RU')} матчей)` : ''}`,
        );
      }
      if (dotaMeta.proWinRate !== undefined) {
        lines.push(`- **Про-сцена:** винрейт **${dotaMeta.proWinRate}%**`);
      }
      if (dotaMeta.topItems.mid.length > 0) lines.push(`- **Мид-гейм:** ${dotaMeta.topItems.mid.join(', ')}`);
      if (dotaMeta.topItems.late.length > 0) lines.push(`- **Лейт-гейм:** ${dotaMeta.topItems.late.join(', ')}`);
      sections.push(`### Мета-билд OpenDota · ${dotaMeta.heroName}${cite}\n${lines.join('\n')}`);
    }
  }

  if (deals.length > 0) {
    const dealSource = sources.find((s) => s.kind === 'cheapshark');
    const cite = dealSource ? ` [${dealSource.index}]` : '';
    const dealLines = deals.slice(0, 4).map((d) => {
      const save = d.savingsPct ? ` (**-${d.savingsPct}%**)` : '';
      const store = d.storeName ? ` · ${d.storeName}` : '';
      return `- **${d.title}** — **$${d.cheapestPriceUsd}**${save}${store}`;
    });
    sections.push(`### Лучшие цены и скидки${cite}\n${dealLines.join('\n')}`);
  }

  const factSources = sources
    .filter((s) => s.kind !== 'cheapshark' && s.kind !== 'opendota' && s.kind !== 'deadlock_api' && s.kind !== 'valorant_api')
    .slice(0, 3);
  if (factSources.length > 0 && (!telemetry || telemetry.entityType === 'entity')) {
    const lines = factSources.map((s) => `- **${s.title}** [${s.index}]: ${s.snippet}`);
    sections.push(`### Ключевые факты из источников\n${lines.join('\n')}`);
  } else if (!gameCard && !dotaMeta && !telemetry && deals.length === 0) {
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

  // Run Steam + game-specific live telemetry APIs in parallel first
  const [steamBundle, openDotaBundle, deadlockBundle, valorantBundle] = await Promise.all([
    fetchSteamBundle(detectedGame, query, mode),
    detectedGame === 'dota2'
      ? fetchOpenDotaBundle(query)
      : Promise.resolve<OpenDotaBundleResult>({
          dotaMeta: null,
          telemetry: null,
          sources: [],
          matchedHeroEnglishName: null,
        }),
    detectedGame === 'deadlock'
      ? fetchDeadlockBundle(query)
      : Promise.resolve<DeadlockBundleResult>({
          telemetry: null,
          sources: [],
          matchedEntityEnglishName: null,
        }),
    detectedGame === 'valorant'
      ? fetchValorantBundle(query)
      : Promise.resolve<ValorantBundleResult>({
          telemetry: null,
          sources: [],
          matchedEntityEnglishName: null,
        }),
  ]);

  const matchedEntityName =
    openDotaBundle.matchedHeroEnglishName ??
    deadlockBundle.matchedEntityEnglishName ??
    valorantBundle.matchedEntityEnglishName;

  const shouldFetchDeals =
    mode === 'deals' ||
    (!FREE_TO_PLAY_GAMES.has(detectedGame) && Boolean(steamBundle.resolvedTitle));

  const dealsTerm =
    steamBundle.resolvedTitle ||
    (detectedGame !== 'auto' ? GAME_LABELS[detectedGame] : extractSearchTermForStore(query));

  const [wikiSources, cheapSharkBundle] = await Promise.all([
    fetchWikiAndWikipediaSources(detectedGame, mode, query, matchedEntityName),
    shouldFetchDeals && dealsTerm
      ? fetchCheapSharkBundle(dealsTerm, mode)
      : Promise.resolve<CheapSharkBundleResult>({ deals: [], sources: [] }),
  ]);

  const sources = finalizeSources(
    [
      ...openDotaBundle.sources,
      ...deadlockBundle.sources,
      ...valorantBundle.sources,
      ...steamBundle.sources,
      ...wikiSources,
      ...cheapSharkBundle.sources,
    ],
    8,
  );

  const telemetry: SearchTelemetryBoard | null =
    openDotaBundle.telemetry ??
    deadlockBundle.telemetry ??
    valorantBundle.telemetry ??
    buildFallbackEntityTelemetryBoard(detectedGame, steamBundle.gameCard, cheapSharkBundle.deals, sources);

  const fallbackFollowUps = buildFallbackFollowUps(
    detectedGame,
    mode,
    openDotaBundle.dotaMeta,
    telemetry,
    steamBundle.gameCard,
  );

  const systemPrompt = buildSearchSystemPrompt(mode, detectedGameLabel, Boolean(parsedImage), telemetry);
  const userContextPrompt = buildLiveContextBlock(
    query,
    steamBundle.gameCard,
    openDotaBundle.dotaMeta,
    telemetry,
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
      telemetry,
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
    telemetry,
    deals: cheapSharkBundle.deals,
    usedVision,
    provider,
    model,
    elapsedMs: Math.max(1, Date.now() - startedAt),
  };
}
