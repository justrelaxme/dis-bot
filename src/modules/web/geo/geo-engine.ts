import { randomBytes } from 'node:crypto';

export type GeoRegionId = 'world' | 'cis' | 'europe' | 'asia' | 'capitals';
export type GeoGameMode = 'solo' | 'duel';
export type GeoRoomPhase = 'lobby' | 'guessing' | 'reveal' | 'finished';
export type GeoSeedZone = 'cis' | 'europe' | 'asia' | 'americas' | 'africa' | 'oceania';
export type GeoRoundSec = 45 | 60 | 90;

export interface GeoSeed {
  readonly id: string;
  readonly city: string;
  readonly cityEn: string;
  readonly country: string;
  readonly region: GeoSeedZone;
  readonly isCapital: boolean;
  readonly lat: number;
  readonly lng: number;
  readonly offsets: readonly (readonly [number, number])[];
  readonly fallbackQuery: string;
}

export interface GeoPhotoCandidate {
  url: string;
  lat: number;
  lng: number;
  title: string;
  attribution: string;
}

export interface GeoResolvedRound {
  roundNumber: number;
  seedId: string;
  city: string;
  country: string;
  actualLat: number;
  actualLng: number;
  photoUrl: string;
  photoToken: string;
  attribution: string;
}

export interface GeoPlayerGuess {
  playerId: string;
  playerName: string;
  color: string;
  guessed: boolean;
  lat: number;
  lng: number;
  distKm: number;
  points: number;
  damage: number;
  hpAfter: number;
  eliminatedNow: boolean;
  submittedAtMs: number;
}

export interface GeoRoundSummary {
  roundNumber: number;
  city: string;
  country: string;
  actualLat: number;
  actualLng: number;
  photoProxyUrl: string;
  attribution: string;
  multiplier: number;
  guesses: GeoPlayerGuess[];
}

export interface GeoPublicPlayer {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  score: number;
  hp: number;
  maxHp: number;
  eliminated: boolean;
  eliminatedRound: number | null;
  hasGuessed: boolean;
  lastPoints: number;
  lastDamage: number;
  bestDistKm: number | null;
}

export interface GeoPublicCurrentRound {
  roundNumber: number;
  maxRounds: number;
  photoProxyUrl: string;
  startedAtMs: number;
  endsAtMs: number;
  multiplier: number;
  isFinalRound: boolean;
  guessedPlayerIds: string[];
  myGuess: { lat: number; lng: number } | null;
  /** Revealed ONLY when phase === 'reveal' | 'finished' */
  reveal: {
    city: string;
    country: string;
    actualLat: number;
    actualLng: number;
    attribution: string;
    guesses: GeoPlayerGuess[];
  } | null;
}

export interface GeoPublicRoomState {
  roomCode: string;
  mode: GeoGameMode;
  region: GeoRegionId;
  regionLabel: string;
  roundSec: GeoRoundSec;
  phase: GeoRoomPhase;
  roundNumber: number;
  maxRounds: number;
  hostPlayerId: string;
  serverNowMs: number;
  players: GeoPublicPlayer[];
  currentRound: GeoPublicCurrentRound | null;
  roundHistory: GeoRoundSummary[];
  winnerId: string | null;
  winnerName: string | null;
  loadingNext: boolean;
}

export interface CachedGeoImage {
  buffer: Buffer;
  contentType: string;
  etag: string;
}

export interface GeoSseSubscriber {
  playerId: string | null;
  send(state: GeoPublicRoomState): void;
  close(): void;
}

export interface CreateGeoRoomInput {
  playerName: string;
  mode: GeoGameMode;
  region: GeoRegionId;
  roundSec: GeoRoundSec;
}

export interface GeoRoomActionResult {
  roomCode: string;
  playerId: string;
  state: GeoPublicRoomState;
}

export const GEO_REGION_LABELS: Record<GeoRegionId, string> = {
  world: 'Весь мир',
  cis: 'Россия и СНГ',
  europe: 'Европа',
  asia: 'Азия',
  capitals: 'Столицы',
};

const WIKIMEDIA_API_URL = 'https://commons.wikimedia.org/w/api.php';
const WIKIMEDIA_USER_AGENT = 'GigaBot/1.0 (https://vichesuki.bothost.tech)';
const WIKIMEDIA_TIMEOUT_MS = 5_000;
const SEED_CACHE_TTL_MS = 30 * 60 * 1000;

const MAX_ROOMS = 200;
const ROOM_IDLE_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_PLAYERS_PER_ROOM = 12;
const SOLO_ROUNDS = 5;
const DUEL_MAX_ROUNDS = 8;
const DUEL_START_HP = 6000;

const IMAGE_PROXY_MAX_BYTES = 6 * 1024 * 1024;
const IMAGE_CACHE_MAX_BYTES = 24 * 1024 * 1024;
const IMAGE_PROXY_TIMEOUT_MS = 10_000;
const MAX_TOKEN_ENTRIES = 2_400;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TOKEN_HEX_RE = /^[a-f0-9]{12}$/;

const BAD_FILENAME_RE =
  /logo|map|coat[_ ]of[_ ]arms|flag|diagram|scheme|plan|ticket|stamp|plaque|memorial[_ ]tablet|sign|portrait|painting|drawing|scan|document|newspaper|journal|magazine|book|menu|interior|museum|exhibit|statue[_ ]detail|grave|cemetery|medal|coin|banknote|screenshot|flower|leaf|leaves|plant|branch|bird|insect|beetle|butterfly|moth|spider|mushroom|fungus|moss|lichen|grass|weed|flora|fauna|animal|cat|dog|horse|cow|duck|pigeon|fish|shell|mineral|rock|soil|macro|closeup|close[_ ]up|inaturalist|species|botan|herbarium|disease|blight|журнал|газета|известия|скан|карта|герб|флаг|схема|билет|табличка|портрет|картина|документ|книга|интерьер|музей|экспонат|могила|кладбище|медаль|монета|банкнота|скриншот|цвет|лист|растен|птиц|насеком|гриб|животн|собак|кошк/i;

const URBAN_PREF_RE =
  /street|square|avenue|boulevard|prospekt|ulitsa|ploshchad|bridge|station|embankment|skyline|panorama|view|building|palace|cathedral|tower|center|downtown|city|town|harbor|port|metro|tram|road|architecture|улица|проспект|площадь|набережная|мост|вокзал|вид|город|панорама|здани|архитектур/i;

const PLAYER_COLORS: readonly string[] = [
  '#38bdf8',
  '#34d399',
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#e879f9',
  '#60a5fa',
  '#4ade80',
  '#fb7185',
  '#c084fc',
  '#818cf8',
];

export const GEO_SEEDS: readonly GeoSeed[] = [
  // ── Russia & CIS (20 cities) ──
  {
    id: 'moscow',
    city: 'Москва',
    cityEn: 'Moscow',
    country: 'Россия',
    region: 'cis',
    isCapital: true,
    lat: 55.7558,
    lng: 37.6173,
    offsets: [
      [0.0, 0.0],
      [0.014, -0.022],
      [-0.016, 0.018],
      [0.024, 0.012],
    ],
    fallbackQuery: 'Moscow street city architecture',
  },
  {
    id: 'spb',
    city: 'Санкт-Петербург',
    cityEn: 'Saint Petersburg',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 59.9343,
    lng: 30.3351,
    offsets: [
      [0.0, 0.0],
      [0.012, -0.025],
      [-0.011, 0.02],
      [0.018, 0.016],
    ],
    fallbackQuery: 'Saint Petersburg street canal city',
  },
  {
    id: 'novosibirsk',
    city: 'Новосибирск',
    cityEn: 'Novosibirsk',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 55.0302,
    lng: 82.9204,
    offsets: [
      [0.0, 0.0],
      [0.01, -0.015],
      [-0.012, 0.014],
    ],
    fallbackQuery: 'Novosibirsk street city center',
  },
  {
    id: 'tashkent',
    city: 'Ташкент',
    cityEn: 'Tashkent',
    country: 'Узбекистан',
    region: 'cis',
    isCapital: true,
    lat: 41.3111,
    lng: 69.2797,
    offsets: [
      [0.0, 0.0],
      [0.012, -0.018],
      [-0.014, 0.015],
    ],
    fallbackQuery: 'Tashkent street city Uzbekistan',
  },
  {
    id: 'almaty',
    city: 'Алматы',
    cityEn: 'Almaty',
    country: 'Казахстан',
    region: 'cis',
    isCapital: false,
    lat: 43.2389,
    lng: 76.9455,
    offsets: [
      [0.0, 0.0],
      [0.011, -0.014],
      [-0.012, 0.016],
    ],
    fallbackQuery: 'Almaty street city Kazakhstan',
  },
  {
    id: 'samarkand',
    city: 'Самарканд',
    cityEn: 'Samarkand',
    country: 'Узбекистан',
    region: 'cis',
    isCapital: false,
    lat: 39.6542,
    lng: 66.9757,
    offsets: [
      [0.0, 0.0],
      [0.008, -0.01],
      [-0.006, 0.012],
    ],
    fallbackQuery: 'Samarkand city street Uzbekistan',
  },
  {
    id: 'kazan',
    city: 'Казань',
    cityEn: 'Kazan',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 55.7961,
    lng: 49.1064,
    offsets: [
      [0.0, 0.0],
      [-0.01, 0.015],
      [0.012, -0.012],
    ],
    fallbackQuery: 'Kazan street city Russia',
  },
  {
    id: 'ekaterinburg',
    city: 'Екатеринбург',
    cityEn: 'Yekaterinburg',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 56.8389,
    lng: 60.6057,
    offsets: [
      [0.0, 0.0],
      [0.01, -0.014],
      [-0.012, 0.012],
    ],
    fallbackQuery: 'Yekaterinburg street city Russia',
  },
  {
    id: 'vladivostok',
    city: 'Владивосток',
    cityEn: 'Vladivostok',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 43.1155,
    lng: 131.8855,
    offsets: [
      [0.0, 0.0],
      [0.009, 0.014],
      [-0.008, -0.01],
    ],
    fallbackQuery: 'Vladivostok street city bay',
  },
  {
    id: 'sochi',
    city: 'Сочи',
    cityEn: 'Sochi',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 43.5855,
    lng: 39.7231,
    offsets: [
      [0.0, 0.0],
      [-0.012, 0.014],
      [0.01, -0.008],
    ],
    fallbackQuery: 'Sochi street city promenade',
  },
  {
    id: 'nizhny-novgorod',
    city: 'Нижний Новгород',
    cityEn: 'Nizhny Novgorod',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 56.3269,
    lng: 44.0059,
    offsets: [
      [0.0, 0.0],
      [-0.009, -0.012],
      [0.008, 0.014],
    ],
    fallbackQuery: 'Nizhny Novgorod street city',
  },
  {
    id: 'kaliningrad',
    city: 'Калининград',
    cityEn: 'Kaliningrad',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 54.7104,
    lng: 20.5101,
    offsets: [
      [0.0, 0.0],
      [0.008, -0.015],
      [-0.009, 0.012],
    ],
    fallbackQuery: 'Kaliningrad street city Russia',
  },
  {
    id: 'krasnoyarsk',
    city: 'Красноярск',
    cityEn: 'Krasnoyarsk',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 56.0153,
    lng: 92.8932,
    offsets: [
      [0.0, 0.0],
      [0.009, -0.016],
      [-0.008, 0.014],
    ],
    fallbackQuery: 'Krasnoyarsk street city Yenisei',
  },
  {
    id: 'irkutsk',
    city: 'Иркутск',
    cityEn: 'Irkutsk',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 52.2869,
    lng: 104.2806,
    offsets: [
      [0.0, 0.0],
      [-0.008, 0.014],
      [0.01, -0.012],
    ],
    fallbackQuery: 'Irkutsk street city Russia',
  },
  {
    id: 'minsk',
    city: 'Минск',
    cityEn: 'Minsk',
    country: 'Беларусь',
    region: 'cis',
    isCapital: true,
    lat: 53.9006,
    lng: 27.559,
    offsets: [
      [0.0, 0.0],
      [0.011, 0.015],
      [-0.01, -0.014],
    ],
    fallbackQuery: 'Minsk street city Belarus',
  },
  {
    id: 'yerevan',
    city: 'Ереван',
    cityEn: 'Yerevan',
    country: 'Армения',
    region: 'cis',
    isCapital: true,
    lat: 40.1811,
    lng: 44.5136,
    offsets: [
      [0.0, 0.0],
      [0.009, -0.012],
      [-0.009, 0.012],
    ],
    fallbackQuery: 'Yerevan street city Armenia',
  },
  {
    id: 'tbilisi',
    city: 'Тбилиси',
    cityEn: 'Tbilisi',
    country: 'Грузия',
    region: 'cis',
    isCapital: true,
    lat: 41.6938,
    lng: 44.8015,
    offsets: [
      [0.0, 0.0],
      [0.01, -0.014],
      [-0.007, 0.012],
    ],
    fallbackQuery: 'Tbilisi street city Georgia',
  },
  {
    id: 'baku',
    city: 'Баку',
    cityEn: 'Baku',
    country: 'Азербайджан',
    region: 'cis',
    isCapital: true,
    lat: 40.3777,
    lng: 49.892,
    offsets: [
      [0.0, 0.0],
      [-0.008, -0.016],
      [0.01, 0.012],
    ],
    fallbackQuery: 'Baku street city Azerbaijan',
  },
  {
    id: 'astana',
    city: 'Астана',
    cityEn: 'Astana',
    country: 'Казахстан',
    region: 'cis',
    isCapital: true,
    lat: 51.1282,
    lng: 71.4304,
    offsets: [
      [0.0, 0.0],
      [0.015, -0.01],
      [-0.01, 0.015],
    ],
    fallbackQuery: 'Astana street skyline Kazakhstan',
  },
  {
    id: 'rostov-on-don',
    city: 'Ростов-на-Дону',
    cityEn: 'Rostov-on-Don',
    country: 'Россия',
    region: 'cis',
    isCapital: false,
    lat: 47.2225,
    lng: 39.7187,
    offsets: [
      [0.0, 0.0],
      [0.008, 0.014],
      [-0.007, -0.012],
    ],
    fallbackQuery: 'Rostov-on-Don street city',
  },

  // ── Europe (22 cities) ──
  {
    id: 'paris',
    city: 'Париж',
    cityEn: 'Paris',
    country: 'Франция',
    region: 'europe',
    isCapital: true,
    lat: 48.8566,
    lng: 2.3522,
    offsets: [
      [0.0, 0.0],
      [0.012, -0.022],
      [-0.012, 0.018],
      [0.022, -0.008],
    ],
    fallbackQuery: 'Paris street boulevard France',
  },
  {
    id: 'london',
    city: 'Лондон',
    cityEn: 'London',
    country: 'Великобритания',
    region: 'europe',
    isCapital: true,
    lat: 51.5074,
    lng: -0.1278,
    offsets: [
      [0.0, 0.0],
      [0.008, 0.028],
      [-0.01, -0.024],
      [0.016, -0.012],
    ],
    fallbackQuery: 'London street city UK',
  },
  {
    id: 'rome',
    city: 'Рим',
    cityEn: 'Rome',
    country: 'Италия',
    region: 'europe',
    isCapital: true,
    lat: 41.9028,
    lng: 12.4964,
    offsets: [
      [0.0, 0.0],
      [-0.008, -0.018],
      [0.01, -0.014],
      [-0.012, 0.012],
    ],
    fallbackQuery: 'Rome street piazza Italy',
  },
  {
    id: 'barcelona',
    city: 'Барселона',
    cityEn: 'Barcelona',
    country: 'Испания',
    region: 'europe',
    isCapital: false,
    lat: 41.3874,
    lng: 2.1686,
    offsets: [
      [0.0, 0.0],
      [0.012, 0.014],
      [-0.008, -0.015],
    ],
    fallbackQuery: 'Barcelona street avenue Spain',
  },
  {
    id: 'berlin',
    city: 'Берлин',
    cityEn: 'Berlin',
    country: 'Германия',
    region: 'europe',
    isCapital: true,
    lat: 52.52,
    lng: 13.405,
    offsets: [
      [0.0, 0.0],
      [-0.008, -0.026],
      [0.012, 0.02],
      [-0.015, 0.014],
    ],
    fallbackQuery: 'Berlin street city Germany',
  },
  {
    id: 'prague',
    city: 'Прага',
    cityEn: 'Prague',
    country: 'Чехия',
    region: 'europe',
    isCapital: true,
    lat: 50.0875,
    lng: 14.4213,
    offsets: [
      [0.0, 0.0],
      [-0.008, -0.015],
      [0.009, 0.016],
    ],
    fallbackQuery: 'Prague street city Czech Republic',
  },
  {
    id: 'amsterdam',
    city: 'Амстердам',
    cityEn: 'Amsterdam',
    country: 'Нидерланды',
    region: 'europe',
    isCapital: true,
    lat: 52.3676,
    lng: 4.9041,
    offsets: [
      [0.0, 0.0],
      [0.007, -0.016],
      [-0.008, 0.014],
    ],
    fallbackQuery: 'Amsterdam canal street Netherlands',
  },
  {
    id: 'vienna',
    city: 'Вена',
    cityEn: 'Vienna',
    country: 'Австрия',
    region: 'europe',
    isCapital: true,
    lat: 48.2082,
    lng: 16.3738,
    offsets: [
      [0.0, 0.0],
      [-0.01, -0.016],
      [0.011, 0.015],
    ],
    fallbackQuery: 'Vienna street city Austria',
  },
  {
    id: 'budapest',
    city: 'Будапешт',
    cityEn: 'Budapest',
    country: 'Венгрия',
    region: 'europe',
    isCapital: true,
    lat: 47.4979,
    lng: 19.0402,
    offsets: [
      [0.0, 0.0],
      [0.01, 0.018],
      [-0.009, -0.012],
    ],
    fallbackQuery: 'Budapest street city Hungary',
  },
  {
    id: 'lisbon',
    city: 'Лиссабон',
    cityEn: 'Lisbon',
    country: 'Португалия',
    region: 'europe',
    isCapital: true,
    lat: 38.7169,
    lng: -9.1399,
    offsets: [
      [0.0, 0.0],
      [0.009, -0.012],
      [-0.005, 0.01],
    ],
    fallbackQuery: 'Lisbon street tram Portugal',
  },
  {
    id: 'venice',
    city: 'Венеция',
    cityEn: 'Venice',
    country: 'Италия',
    region: 'europe',
    isCapital: false,
    lat: 45.4371,
    lng: 12.3326,
    offsets: [
      [0.0, 0.0],
      [0.005, -0.008],
      [-0.004, 0.009],
    ],
    fallbackQuery: 'Venice canal street Italy',
  },
  {
    id: 'stockholm',
    city: 'Стокгольм',
    cityEn: 'Stockholm',
    country: 'Швеция',
    region: 'europe',
    isCapital: true,
    lat: 59.3293,
    lng: 18.0686,
    offsets: [
      [0.0, 0.0],
      [-0.009, -0.014],
      [0.01, 0.016],
    ],
    fallbackQuery: 'Stockholm street city Sweden',
  },
  {
    id: 'reykjavik',
    city: 'Рейкьявик',
    cityEn: 'Reykjavik',
    country: 'Исландия',
    region: 'europe',
    isCapital: true,
    lat: 64.1466,
    lng: -21.9426,
    offsets: [
      [0.0, 0.0],
      [-0.004, 0.012],
      [0.005, -0.01],
    ],
    fallbackQuery: 'Reykjavik street city Iceland',
  },
  {
    id: 'athens',
    city: 'Афины',
    cityEn: 'Athens',
    country: 'Греция',
    region: 'europe',
    isCapital: true,
    lat: 37.9838,
    lng: 23.7275,
    offsets: [
      [0.0, 0.0],
      [-0.01, 0.008],
      [0.008, -0.01],
    ],
    fallbackQuery: 'Athens street city Greece',
  },
  {
    id: 'warsaw',
    city: 'Варшава',
    cityEn: 'Warsaw',
    country: 'Польша',
    region: 'europe',
    isCapital: true,
    lat: 52.2297,
    lng: 21.0122,
    offsets: [
      [0.0, 0.0],
      [0.014, -0.006],
      [-0.01, 0.014],
    ],
    fallbackQuery: 'Warsaw street city Poland',
  },
  {
    id: 'krakow',
    city: 'Краков',
    cityEn: 'Krakow',
    country: 'Польша',
    region: 'europe',
    isCapital: false,
    lat: 50.0619,
    lng: 19.9369,
    offsets: [
      [0.0, 0.0],
      [-0.008, 0.008],
      [0.007, -0.01],
    ],
    fallbackQuery: 'Krakow street square Poland',
  },
  {
    id: 'belgrade',
    city: 'Белград',
    cityEn: 'Belgrade',
    country: 'Сербия',
    region: 'europe',
    isCapital: true,
    lat: 44.8125,
    lng: 20.4612,
    offsets: [
      [0.0, 0.0],
      [-0.008, 0.01],
      [0.008, -0.012],
    ],
    fallbackQuery: 'Belgrade street city Serbia',
  },
  {
    id: 'zurich',
    city: 'Цюрих',
    cityEn: 'Zurich',
    country: 'Швейцария',
    region: 'europe',
    isCapital: false,
    lat: 47.3769,
    lng: 8.5417,
    offsets: [
      [0.0, 0.0],
      [-0.008, -0.008],
      [0.007, 0.01],
    ],
    fallbackQuery: 'Zurich street city Switzerland',
  },
  {
    id: 'dublin',
    city: 'Дублин',
    cityEn: 'Dublin',
    country: 'Ирландия',
    region: 'europe',
    isCapital: true,
    lat: 53.3498,
    lng: -6.2603,
    offsets: [
      [0.0, 0.0],
      [-0.008, -0.012],
      [0.008, 0.012],
    ],
    fallbackQuery: 'Dublin street city Ireland',
  },
  {
    id: 'helsinki',
    city: 'Хельсинки',
    cityEn: 'Helsinki',
    country: 'Финляндия',
    region: 'europe',
    isCapital: true,
    lat: 60.1699,
    lng: 24.9384,
    offsets: [
      [0.0, 0.0],
      [0.008, 0.014],
      [-0.007, -0.012],
    ],
    fallbackQuery: 'Helsinki street city Finland',
  },
  {
    id: 'copenhagen',
    city: 'Копенгаген',
    cityEn: 'Copenhagen',
    country: 'Дания',
    region: 'europe',
    isCapital: true,
    lat: 55.6761,
    lng: 12.5683,
    offsets: [
      [0.0, 0.0],
      [0.007, 0.015],
      [-0.008, -0.012],
    ],
    fallbackQuery: 'Copenhagen street canal Denmark',
  },
  {
    id: 'munich',
    city: 'Мюнхен',
    cityEn: 'Munich',
    country: 'Германия',
    region: 'europe',
    isCapital: false,
    lat: 48.1372,
    lng: 11.5755,
    offsets: [
      [0.0, 0.0],
      [0.009, 0.012],
      [-0.008, -0.012],
    ],
    fallbackQuery: 'Munich street city Germany',
  },

  // ── Asia (13 cities) ──
  {
    id: 'tokyo',
    city: 'Токио',
    cityEn: 'Tokyo',
    country: 'Япония',
    region: 'asia',
    isCapital: true,
    lat: 35.6762,
    lng: 139.6503,
    offsets: [
      [0.0, 0.0],
      [-0.016, 0.052],
      [0.018, 0.05],
      [0.036, 0.145],
    ],
    fallbackQuery: 'Tokyo street crossing Japan',
  },
  {
    id: 'kyoto',
    city: 'Киото',
    cityEn: 'Kyoto',
    country: 'Япония',
    region: 'asia',
    isCapital: false,
    lat: 35.0116,
    lng: 135.7681,
    offsets: [
      [0.0, 0.0],
      [-0.01, 0.01],
      [0.012, -0.012],
    ],
    fallbackQuery: 'Kyoto street city Japan',
  },
  {
    id: 'osaka',
    city: 'Осака',
    cityEn: 'Osaka',
    country: 'Япония',
    region: 'asia',
    isCapital: false,
    lat: 34.6937,
    lng: 135.5023,
    offsets: [
      [0.0, 0.0],
      [-0.022, 0.002],
      [0.01, 0.02],
    ],
    fallbackQuery: 'Osaka street city Japan',
  },
  {
    id: 'seoul',
    city: 'Сеул',
    cityEn: 'Seoul',
    country: 'Южная Корея',
    region: 'asia',
    isCapital: true,
    lat: 37.5665,
    lng: 126.978,
    offsets: [
      [0.0, 0.0],
      [-0.012, 0.016],
      [0.01, -0.018],
    ],
    fallbackQuery: 'Seoul street city Korea',
  },
  {
    id: 'singapore',
    city: 'Сингапур',
    cityEn: 'Singapore',
    country: 'Сингапур',
    region: 'asia',
    isCapital: true,
    lat: 1.2897,
    lng: 103.8501,
    offsets: [
      [0.0, 0.0],
      [0.01, -0.01],
      [-0.006, 0.012],
    ],
    fallbackQuery: 'Singapore street skyline city',
  },
  {
    id: 'hong-kong',
    city: 'Гонконг',
    cityEn: 'Hong Kong',
    country: 'Китай',
    region: 'asia',
    isCapital: false,
    lat: 22.2819,
    lng: 114.1588,
    offsets: [
      [0.0, 0.0],
      [0.018, 0.012],
      [-0.004, 0.024],
    ],
    fallbackQuery: 'Hong Kong street city',
  },
  {
    id: 'bangkok',
    city: 'Бангкок',
    cityEn: 'Bangkok',
    country: 'Таиланд',
    region: 'asia',
    isCapital: true,
    lat: 13.7563,
    lng: 100.5018,
    offsets: [
      [0.0, 0.0],
      [-0.012, 0.032],
      [-0.016, 0.012],
    ],
    fallbackQuery: 'Bangkok street city Thailand',
  },
  {
    id: 'taipei',
    city: 'Тайбэй',
    cityEn: 'Taipei',
    country: 'Тайвань',
    region: 'asia',
    isCapital: true,
    lat: 25.0478,
    lng: 121.5319,
    offsets: [
      [0.0, 0.0],
      [-0.012, 0.03],
      [-0.008, -0.02],
    ],
    fallbackQuery: 'Taipei street city Taiwan',
  },
  {
    id: 'istanbul',
    city: 'Стамбул',
    cityEn: 'Istanbul',
    country: 'Турция',
    region: 'asia',
    isCapital: false,
    lat: 41.0082,
    lng: 28.9784,
    offsets: [
      [0.0, 0.0],
      [0.024, 0.0],
      [-0.015, 0.048],
    ],
    fallbackQuery: 'Istanbul street city Turkey',
  },
  {
    id: 'dubai',
    city: 'Дубай',
    cityEn: 'Dubai',
    country: 'ОАЭ',
    region: 'asia',
    isCapital: false,
    lat: 25.2048,
    lng: 55.2708,
    offsets: [
      [0.0, 0.0],
      [-0.01, 0.006],
      [0.055, 0.03],
    ],
    fallbackQuery: 'Dubai street skyline city',
  },
  {
    id: 'kuala-lumpur',
    city: 'Куала-Лумпур',
    cityEn: 'Kuala Lumpur',
    country: 'Малайзия',
    region: 'asia',
    isCapital: true,
    lat: 3.1579,
    lng: 101.7116,
    offsets: [
      [0.0, 0.0],
      [-0.012, -0.016],
      [0.008, -0.01],
    ],
    fallbackQuery: 'Kuala Lumpur street city Malaysia',
  },
  {
    id: 'hanoi',
    city: 'Ханой',
    cityEn: 'Hanoi',
    country: 'Вьетнам',
    region: 'asia',
    isCapital: true,
    lat: 21.0285,
    lng: 105.8542,
    offsets: [
      [0.0, 0.0],
      [0.008, -0.01],
      [-0.008, 0.008],
    ],
    fallbackQuery: 'Hanoi street city Vietnam',
  },
  {
    id: 'busan',
    city: 'Пусан',
    cityEn: 'Busan',
    country: 'Южная Корея',
    region: 'asia',
    isCapital: false,
    lat: 35.1028,
    lng: 129.0403,
    offsets: [
      [0.0, 0.0],
      [0.056, 0.118],
      [0.052, 0.02],
    ],
    fallbackQuery: 'Busan street city Korea',
  },

  // ── Americas, Oceania & Africa (16 cities) ──
  {
    id: 'new-york',
    city: 'Нью-Йорк',
    cityEn: 'New York City',
    country: 'США',
    region: 'americas',
    isCapital: false,
    lat: 40.758,
    lng: -73.9855,
    offsets: [
      [0.0, 0.0],
      [-0.046, -0.018],
      [-0.032, 0.0],
      [0.014, 0.008],
    ],
    fallbackQuery: 'New York City street Manhattan',
  },
  {
    id: 'san-francisco',
    city: 'Сан-Франциско',
    cityEn: 'San Francisco',
    country: 'США',
    region: 'americas',
    isCapital: false,
    lat: 37.7897,
    lng: -122.4014,
    offsets: [
      [0.0, 0.0],
      [0.012, -0.016],
      [-0.014, -0.018],
    ],
    fallbackQuery: 'San Francisco street city California',
  },
  {
    id: 'chicago',
    city: 'Чикаго',
    cityEn: 'Chicago',
    country: 'США',
    region: 'americas',
    isCapital: false,
    lat: 41.8827,
    lng: -87.6233,
    offsets: [
      [0.0, 0.0],
      [0.01, -0.006],
      [-0.012, -0.008],
    ],
    fallbackQuery: 'Chicago street downtown Illinois',
  },
  {
    id: 'toronto',
    city: 'Торонто',
    cityEn: 'Toronto',
    country: 'Канада',
    region: 'americas',
    isCapital: false,
    lat: 43.6532,
    lng: -79.3832,
    offsets: [
      [0.0, 0.0],
      [-0.01, -0.008],
      [0.012, 0.012],
    ],
    fallbackQuery: 'Toronto street city Canada',
  },
  {
    id: 'montreal',
    city: 'Монреаль',
    cityEn: 'Montreal',
    country: 'Канада',
    region: 'americas',
    isCapital: false,
    lat: 45.5017,
    lng: -73.5673,
    offsets: [
      [0.0, 0.0],
      [0.008, 0.012],
      [-0.006, -0.01],
    ],
    fallbackQuery: 'Montreal street city Canada',
  },
  {
    id: 'rio',
    city: 'Рио-де-Жанейро',
    cityEn: 'Rio de Janeiro',
    country: 'Бразилия',
    region: 'americas',
    isCapital: false,
    lat: -22.9068,
    lng: -43.1729,
    offsets: [
      [0.0, 0.0],
      [-0.062, -0.014],
      [-0.075, -0.032],
    ],
    fallbackQuery: 'Rio de Janeiro street city Brazil',
  },
  {
    id: 'buenos-aires',
    city: 'Буэнос-Айрес',
    cityEn: 'Buenos Aires',
    country: 'Аргентина',
    region: 'americas',
    isCapital: true,
    lat: -34.6037,
    lng: -58.3816,
    offsets: [
      [0.0, 0.0],
      [-0.012, 0.012],
      [0.014, -0.014],
    ],
    fallbackQuery: 'Buenos Aires street avenue Argentina',
  },
  {
    id: 'mexico-city',
    city: 'Мехико',
    cityEn: 'Mexico City',
    country: 'Мексика',
    region: 'americas',
    isCapital: true,
    lat: 19.4326,
    lng: -99.1332,
    offsets: [
      [0.0, 0.0],
      [-0.006, -0.028],
      [-0.014, -0.034],
    ],
    fallbackQuery: 'Mexico City street downtown',
  },
  {
    id: 'lima',
    city: 'Лима',
    cityEn: 'Lima',
    country: 'Перу',
    region: 'americas',
    isCapital: true,
    lat: -12.0464,
    lng: -77.0428,
    offsets: [
      [0.0, 0.0],
      [-0.074, 0.014],
      [-0.012, 0.008],
    ],
    fallbackQuery: 'Lima street plaza Peru',
  },
  {
    id: 'santiago',
    city: 'Сантьяго',
    cityEn: 'Santiago',
    country: 'Чили',
    region: 'americas',
    isCapital: true,
    lat: -33.4372,
    lng: -70.6506,
    offsets: [
      [0.0, 0.0],
      [0.008, 0.016],
      [-0.008, -0.01],
    ],
    fallbackQuery: 'Santiago street city Chile',
  },
  {
    id: 'sydney',
    city: 'Сидней',
    cityEn: 'Sydney',
    country: 'Австралия',
    region: 'oceania',
    isCapital: false,
    lat: -33.8688,
    lng: 151.2093,
    offsets: [
      [0.0, 0.0],
      [0.01, 0.004],
      [-0.01, -0.006],
    ],
    fallbackQuery: 'Sydney street city Australia',
  },
  {
    id: 'melbourne',
    city: 'Мельбурн',
    cityEn: 'Melbourne',
    country: 'Австралия',
    region: 'oceania',
    isCapital: false,
    lat: -37.8136,
    lng: 144.9631,
    offsets: [
      [0.0, 0.0],
      [0.008, -0.008],
      [-0.008, 0.01],
    ],
    fallbackQuery: 'Melbourne street tram Australia',
  },
  {
    id: 'auckland',
    city: 'Окленд',
    cityEn: 'Auckland',
    country: 'Новая Зеландия',
    region: 'oceania',
    isCapital: false,
    lat: -36.8485,
    lng: 174.7633,
    offsets: [
      [0.0, 0.0],
      [0.006, -0.008],
      [-0.008, 0.01],
    ],
    fallbackQuery: 'Auckland street city New Zealand',
  },
  {
    id: 'cape-town',
    city: 'Кейптаун',
    cityEn: 'Cape Town',
    country: 'ЮАР',
    region: 'africa',
    isCapital: false,
    lat: -33.9249,
    lng: 18.4241,
    offsets: [
      [0.0, 0.0],
      [0.018, -0.006],
      [-0.012, -0.016],
    ],
    fallbackQuery: 'Cape Town street city South Africa',
  },
  {
    id: 'cairo',
    city: 'Каир',
    cityEn: 'Cairo',
    country: 'Египет',
    region: 'africa',
    isCapital: true,
    lat: 30.0444,
    lng: 31.2357,
    offsets: [
      [0.0, 0.0],
      [0.006, 0.018],
      [-0.008, -0.012],
    ],
    fallbackQuery: 'Cairo street city Egypt',
  },
  {
    id: 'marrakesh',
    city: 'Марракеш',
    cityEn: 'Marrakesh',
    country: 'Марокко',
    region: 'africa',
    isCapital: false,
    lat: 31.6295,
    lng: -7.9811,
    offsets: [
      [0.0, 0.0],
      [0.008, -0.012],
      [-0.006, 0.008],
    ],
    fallbackQuery: 'Marrakesh street city Morocco',
  },
];

// ── Distance & Scoring ──

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371.0088;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (lng2 - lng1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(Math.max(0, Math.min(1, a))), Math.sqrt(Math.max(0, 1 - a)));
  const km = R * c;
  return Number.isFinite(km) && km >= 0 ? km : 0;
}

export function calculateGeoScore(distKm: number, region: GeoRegionId): number {
  if (!Number.isFinite(distKm) || distKm < 0) return 0;
  if (distKm <= 0.15) return 5000;
  const scaleFactor = region === 'world' || region === 'capitals' ? 2000 : 850;
  const raw = Math.round(5000 * Math.exp(-distKm / scaleFactor));
  return Math.max(0, Math.min(5000, raw));
}

export function getDuelRoundMultiplier(roundNumber: number): number {
  if (roundNumber <= 2) return 1;
  if (roundNumber === 3) return 1.5;
  if (roundNumber === 4) return 2;
  return 2.5;
}

export function sanitizeGeoRegion(raw: unknown): GeoRegionId {
  if (raw === 'cis' || raw === 'europe' || raw === 'asia' || raw === 'capitals' || raw === 'world') {
    return raw;
  }
  return 'world';
}

export function sanitizeGeoRoundSec(raw: unknown): GeoRoundSec {
  if (raw === 45 || raw === 60 || raw === 90) return raw;
  return 60;
}

export function sanitizeGeoRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return null;
  if (/^GEO-[A-Z0-9]{4}$/.test(cleaned)) return cleaned;
  if (/^[A-Z0-9]{4}$/.test(cleaned)) return `GEO-${cleaned}`;
  if (/^GEO[A-Z0-9]{4}$/.test(cleaned)) return `GEO-${cleaned.slice(3)}`;
  if (/^[A-Z0-9-]{4,12}$/.test(cleaned)) return cleaned;
  return null;
}

export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Игрок';
  const cleaned = raw
    .replace(/[\r\n\t<>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 22);
  return cleaned || 'Игрок';
}

// ── Anti-Cheat Opaque Photo Token Registry & LRU Buffer Proxy ──

const tokenToUrl = new Map<string, string>();
const imageLruCache = new Map<string, CachedGeoImage>();
let imageCacheTotalBytes = 0;
const inFlightImageFetches = new Map<string, Promise<CachedGeoImage | null>>();

export function isAllowedWikimediaImageUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && parsed.hostname === 'upload.wikimedia.org';
  } catch {
    return false;
  }
}

export function registerGeoPhotoToken(url: string): string {
  if (!isAllowedWikimediaImageUrl(url)) {
    throw new Error('Disallowed geo image URL host');
  }
  const token = randomBytes(6).toString('hex');
  tokenToUrl.set(token, url);
  if (tokenToUrl.size > MAX_TOKEN_ENTRIES) {
    const oldestKey = tokenToUrl.keys().next().value;
    if (oldestKey) tokenToUrl.delete(oldestKey);
  }
  return token;
}

export function resolveGeoPhotoTokenUrl(token: string): string | null {
  if (!TOKEN_HEX_RE.test(token)) return null;
  return tokenToUrl.get(token) ?? null;
}

function setCachedImage(url: string, img: CachedGeoImage): void {
  const existing = imageLruCache.get(url);
  if (existing) {
    imageCacheTotalBytes -= existing.buffer.byteLength;
    imageLruCache.delete(url);
  }
  if (img.buffer.byteLength > IMAGE_CACHE_MAX_BYTES) return;
  while (imageCacheTotalBytes + img.buffer.byteLength > IMAGE_CACHE_MAX_BYTES && imageLruCache.size > 0) {
    const oldestKey = imageLruCache.keys().next().value;
    if (!oldestKey) break;
    const evicted = imageLruCache.get(oldestKey);
    imageLruCache.delete(oldestKey);
    if (evicted) imageCacheTotalBytes -= evicted.buffer.byteLength;
  }
  imageLruCache.set(url, img);
  imageCacheTotalBytes += img.buffer.byteLength;
}

function getCachedImage(url: string): CachedGeoImage | null {
  const hit = imageLruCache.get(url);
  if (!hit) return null;
  // Refresh LRU recency
  imageLruCache.delete(url);
  imageLruCache.set(url, hit);
  return hit;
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

async function downloadWikimediaImage(url: string): Promise<CachedGeoImage | null> {
  if (!isAllowedWikimediaImageUrl(url)) return null;
  const cached = getCachedImage(url);
  if (cached) return cached;

  const existingFlight = inFlightImageFetches.get(url);
  if (existingFlight) return existingFlight;

  const promise = (async (): Promise<CachedGeoImage | null> => {
    try {
      const res = await fetchWithTimeout(
        url,
        {
          headers: {
            'user-agent': WIKIMEDIA_USER_AGENT,
            accept: 'image/jpeg,image/webp,image/*;q=0.8',
          },
          redirect: 'follow',
        },
        IMAGE_PROXY_TIMEOUT_MS,
      );
      if (!res.ok) return null;
      if (res.url && !isAllowedWikimediaImageUrl(res.url)) return null;

      const rawCt = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
      if (!rawCt.startsWith('image/')) return null;

      const contentLenHeader = Number(res.headers.get('content-length') ?? '0');
      if (Number.isFinite(contentLenHeader) && contentLenHeader > IMAGE_PROXY_MAX_BYTES) {
        return null;
      }

      if (!res.body) {
        const ab = await res.arrayBuffer();
        if (ab.byteLength === 0 || ab.byteLength > IMAGE_PROXY_MAX_BYTES) return null;
        const buf = Buffer.from(ab);
        const item: CachedGeoImage = {
          buffer: buf,
          contentType: rawCt === 'image/jpg' ? 'image/jpeg' : rawCt,
          etag: `"geo-${randomBytes(4).toString('hex')}-${buf.byteLength}"`,
        };
        setCachedImage(url, item);
        return item;
      }

      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > IMAGE_PROXY_MAX_BYTES) {
          await reader.cancel().catch(() => undefined);
          return null;
        }
        chunks.push(value);
      }
      if (total === 0) return null;

      const buf = Buffer.concat(chunks, total);
      const item: CachedGeoImage = {
        buffer: buf,
        contentType: rawCt === 'image/jpg' ? 'image/jpeg' : rawCt,
        etag: `"geo-${randomBytes(4).toString('hex')}-${buf.byteLength}"`,
      };
      setCachedImage(url, item);
      return item;
    } catch {
      return null;
    } finally {
      inFlightImageFetches.delete(url);
    }
  })();

  inFlightImageFetches.set(url, promise);
  return promise;
}

export async function fetchGeoProxyImage(token: string): Promise<CachedGeoImage | null> {
  const url = resolveGeoPhotoTokenUrl(token);
  if (!url) return null;
  return downloadWikimediaImage(url);
}

// ── Live Wikimedia Commons Geosearch + Quality Filter ──

interface SeedCacheEntry {
  fetchedAtMs: number;
  candidates: GeoPhotoCandidate[];
}

const seedPhotoCache = new Map<string, SeedCacheEntry>();

interface WikimediaImageInfoRaw {
  url?: unknown;
  thumburl?: unknown;
  mime?: unknown;
  width?: unknown;
  height?: unknown;
  extmetadata?: unknown;
}

interface WikimediaPageRaw {
  title?: unknown;
  coordinates?: unknown;
  imageinfo?: unknown;
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function extractAttribution(title: string, extmetadata: unknown): string {
  let artist = '';
  let license = '';
  if (typeof extmetadata === 'object' && extmetadata !== null) {
    const meta = extmetadata as Record<string, unknown>;
    const artistObj = meta['Artist'];
    if (typeof artistObj === 'object' && artistObj !== null) {
      const val = (artistObj as Record<string, unknown>)['value'];
      if (typeof val === 'string') {
        artist = stripHtmlTags(val).slice(0, 56);
      }
    }
    const licObj = meta['LicenseShortName'];
    if (typeof licObj === 'object' && licObj !== null) {
      const val = (licObj as Record<string, unknown>)['value'];
      if (typeof val === 'string') {
        license = stripHtmlTags(val).slice(0, 32);
      }
    }
  }
  if (artist && license) return `${artist} (${license}) · Wikimedia Commons`;
  if (artist) return `${artist} · Wikimedia Commons`;
  if (license) return `${license} · Wikimedia Commons`;
  const cleanTitle = title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').slice(0, 50);
  return cleanTitle ? `${cleanTitle} · Wikimedia Commons` : 'Wikimedia Commons';
}

function parseWikimediaPages(
  payload: unknown,
  fallbackLat: number,
  fallbackLng: number,
  maxDistFromSeedKm: number,
): GeoPhotoCandidate[] {
  if (typeof payload !== 'object' || payload === null) return [];
  const queryObj = (payload as Record<string, unknown>)['query'];
  if (typeof queryObj !== 'object' || queryObj === null) return [];
  const pagesObj = (queryObj as Record<string, unknown>)['pages'];
  if (typeof pagesObj !== 'object' || pagesObj === null) return [];

  const results: GeoPhotoCandidate[] = [];
  const seenUrls = new Set<string>();

  for (const rawPage of Object.values(pagesObj as Record<string, unknown>)) {
    if (typeof rawPage !== 'object' || rawPage === null) continue;
    const page = rawPage as WikimediaPageRaw;
    const title = typeof page.title === 'string' ? page.title : '';
    if (!title || BAD_FILENAME_RE.test(title)) continue;

    if (!Array.isArray(page.imageinfo) || page.imageinfo.length === 0) continue;
    const ii = page.imageinfo[0] as WikimediaImageInfoRaw | undefined;
    if (!ii || typeof ii !== 'object') continue;

    const mime = typeof ii.mime === 'string' ? ii.mime.toLowerCase() : '';
    if (mime !== 'image/jpeg') continue;

    const width = typeof ii.width === 'number' ? ii.width : 0;
    const height = typeof ii.height === 'number' ? ii.height : 0;
    if (width < 800 || height < 480) continue;
    if (width <= height * 1.05) continue;
    if (width / height > 3.2) continue;

    const thumbUrl = typeof ii.thumburl === 'string' ? ii.thumburl : '';
    const origUrl = typeof ii.url === 'string' ? ii.url : '';
    const chosenUrl =
      thumbUrl && isAllowedWikimediaImageUrl(thumbUrl)
        ? thumbUrl
        : origUrl && isAllowedWikimediaImageUrl(origUrl)
          ? origUrl
          : '';
    if (!chosenUrl || seenUrls.has(chosenUrl)) continue;

    let lat = fallbackLat;
    let lng = fallbackLng;
    if (Array.isArray(page.coordinates) && page.coordinates.length > 0) {
      const c0 = page.coordinates[0] as Record<string, unknown> | undefined;
      const cLat = typeof c0?.['lat'] === 'number' ? c0['lat'] : NaN;
      const cLng = typeof c0?.['lon'] === 'number' ? c0['lon'] : NaN;
      if (Number.isFinite(cLat) && Number.isFinite(cLng)) {
        const dist = haversineKm(fallbackLat, fallbackLng, cLat, cLng);
        if (dist <= maxDistFromSeedKm) {
          lat = cLat;
          lng = cLng;
        }
      }
    }

    const attribution = extractAttribution(title, ii.extmetadata);
    if (/inaturalist|flowersabc/i.test(attribution)) continue;

    seenUrls.add(chosenUrl);
    results.push({
      url: chosenUrl,
      lat,
      lng,
      title,
      attribution,
    });
  }

  results.sort((a, b) => Number(URBAN_PREF_RE.test(b.title)) - Number(URBAN_PREF_RE.test(a.title)));
  return results;
}

async function queryWikimediaGeosearch(lat: number, lng: number): Promise<GeoPhotoCandidate[]> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'geosearch',
    ggscoord: `${lat.toFixed(5)}|${lng.toFixed(5)}`,
    ggsradius: '4000',
    ggslimit: '18',
    ggsnamespace: '6',
    prop: 'imageinfo|coordinates',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '1280',
    format: 'json',
  });
  try {
    const res = await fetchWithTimeout(
      `${WIKIMEDIA_API_URL}?${params.toString()}`,
      {
        headers: {
          'user-agent': WIKIMEDIA_USER_AGENT,
          accept: 'application/json',
        },
      },
      WIKIMEDIA_TIMEOUT_MS,
    );
    if (!res.ok) return [];
    const data: unknown = await res.json();
    return parseWikimediaPages(data, lat, lng, 12);
  } catch {
    return [];
  }
}

async function queryWikimediaFallbackSearch(
  queryText: string,
  seedLat: number,
  seedLng: number,
): Promise<GeoPhotoCandidate[]> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: queryText,
    gsrnamespace: '6',
    gsrlimit: '18',
    prop: 'imageinfo|coordinates',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '1280',
    format: 'json',
  });
  try {
    const res = await fetchWithTimeout(
      `${WIKIMEDIA_API_URL}?${params.toString()}`,
      {
        headers: {
          'user-agent': WIKIMEDIA_USER_AGENT,
          accept: 'application/json',
        },
      },
      WIKIMEDIA_TIMEOUT_MS,
    );
    if (!res.ok) return [];
    const data: unknown = await res.json();
    return parseWikimediaPages(data, seedLat, seedLng, 35);
  } catch {
    return [];
  }
}

export async function fetchSeedCandidates(seed: GeoSeed): Promise<GeoPhotoCandidate[]> {
  const now = Date.now();
  const cached = seedPhotoCache.get(seed.id);
  if (cached && now - cached.fetchedAtMs < SEED_CACHE_TTL_MS && cached.candidates.length > 0) {
    return cached.candidates;
  }

  const offsetIdx = Math.floor(Math.random() * seed.offsets.length);
  const offset = seed.offsets[offsetIdx] ?? [0, 0];
  const probeLat = seed.lat + offset[0];
  const probeLng = seed.lng + offset[1];

  const [geoPrimary, streetSearch] = await Promise.all([
    queryWikimediaGeosearch(probeLat, probeLng),
    queryWikimediaFallbackSearch(seed.fallbackQuery, seed.lat, seed.lng),
  ]);
  const seen = new Set<string>();
  let candidates: GeoPhotoCandidate[] = [];
  for (const item of [...streetSearch, ...geoPrimary]) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    candidates.push(item);
  }
  candidates.sort((a, b) => Number(URBAN_PREF_RE.test(b.title)) - Number(URBAN_PREF_RE.test(a.title)));
  if (candidates.length === 0 && (offset[0] !== 0 || offset[1] !== 0)) {
    candidates = await queryWikimediaGeosearch(seed.lat, seed.lng);
  }
  if (candidates.length === 0) {
    candidates = await queryWikimediaFallbackSearch(`${seed.cityEn} city`, seed.lat, seed.lng);
  }

  if (candidates.length > 0) {
    seedPhotoCache.set(seed.id, { fetchedAtMs: now, candidates });
  }
  return candidates;
}

export function getSeedsForRegion(region: GeoRegionId): GeoSeed[] {
  if (region === 'world') return [...GEO_SEEDS];
  if (region === 'capitals') return GEO_SEEDS.filter((s) => s.isCapital);
  return GEO_SEEDS.filter((s) => s.region === region);
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    const swap = arr[j];
    if (tmp !== undefined && swap !== undefined) {
      arr[i] = swap;
      arr[j] = tmp;
    }
  }
  return arr;
}

export async function resolveRoundLocation(
  region: GeoRegionId,
  roundNumber: number,
  usedSeedIds: ReadonlySet<string>,
  usedPhotoUrls: ReadonlySet<string>,
): Promise<GeoResolvedRound> {
  const pool = getSeedsForRegion(region);
  const freshSeeds = pool.filter((s) => !usedSeedIds.has(s.id));
  const ordered = shuffleInPlace(freshSeeds.length > 0 ? [...freshSeeds] : [...pool]);

  const maxAttempts = Math.min(ordered.length, 8);
  for (let i = 0; i < maxAttempts; i += 1) {
    const seed = ordered[i];
    if (!seed) continue;
    const candidates = await fetchSeedCandidates(seed);
    if (candidates.length === 0) continue;

    const unusedPhotos = candidates.filter((c) => !usedPhotoUrls.has(c.url));
    const pickPool = unusedPhotos.length > 0 ? unusedPhotos : candidates;
    const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
    if (!chosen) continue;

    const token = registerGeoPhotoToken(chosen.url);
    return {
      roundNumber,
      seedId: seed.id,
      city: seed.city,
      country: seed.country,
      actualLat: chosen.lat,
      actualLng: chosen.lng,
      photoUrl: chosen.url,
      photoToken: token,
      attribution: chosen.attribution,
    };
  }

  throw new Error('Не удалось загрузить уличное фото из Wikimedia Commons. Попробуй ещё раз.');
}

// ── Solo & Multiplayer Battle Royale Room Manager ──

interface GeoPlayerInternal {
  id: string;
  name: string;
  color: string;
  score: number;
  hp: number;
  maxHp: number;
  eliminated: boolean;
  eliminatedRound: number | null;
  lastPoints: number;
  lastDamage: number;
  bestDistKm: number | null;
}

interface GeoActiveGuessInternal {
  lat: number;
  lng: number;
  submittedAtMs: number;
}

interface GeoRoomInternal {
  code: string;
  mode: GeoGameMode;
  region: GeoRegionId;
  roundSec: GeoRoundSec;
  phase: GeoRoomPhase;
  roundNumber: number;
  maxRounds: number;
  hostPlayerId: string;
  createdAtMs: number;
  lastActivityAtMs: number;
  players: GeoPlayerInternal[];
  usedSeedIds: Set<string>;
  usedPhotoUrls: Set<string>;
  currentRound: GeoResolvedRound | null;
  roundStartedAtMs: number;
  roundEndsAtMs: number;
  currentGuesses: Map<string, GeoActiveGuessInternal>;
  currentReveal: GeoRoundSummary | null;
  roundHistory: GeoRoundSummary[];
  prefetchedNextRound: Promise<GeoResolvedRound | null> | null;
  prefetchedForRoundNumber: number;
  roundTimer: ReturnType<typeof setTimeout> | null;
  loadingNext: boolean;
  winnerId: string | null;
  winnerName: string | null;
  subscribers: Set<GeoSseSubscriber>;
}

function generateRoomCode(existing: ReadonlyMap<string, GeoRoomInternal>): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const bytes = randomBytes(4);
    let suffix = '';
    for (let i = 0; i < 4; i += 1) {
      const b = bytes[i] ?? 0;
      suffix += CODE_ALPHABET[b % CODE_ALPHABET.length] ?? 'G';
    }
    const code = `GEO-${suffix}`;
    if (!existing.has(code)) return code;
  }
  return `GEO-${randomBytes(2).toString('hex').toUpperCase()}`;
}

function generatePlayerId(): string {
  return `p_${randomBytes(6).toString('hex')}`;
}

export class GeoRoomManager {
  private readonly rooms = new Map<string, GeoRoomInternal>();

  getRoomCount(): number {
    return this.rooms.size;
  }

  hasRoom(rawCode: string): boolean {
    const code = sanitizeGeoRoomCode(rawCode);
    return code ? this.rooms.has(code) : false;
  }

  pruneIdleRooms(): void {
    const cutoff = Date.now() - ROOM_IDLE_TTL_MS;
    for (const [code, room] of this.rooms) {
      if (room.lastActivityAtMs < cutoff) {
        this.destroyRoom(code);
      }
    }
  }

  private destroyRoom(code: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = null;
    }
    for (const sub of room.subscribers) {
      sub.close();
    }
    room.subscribers.clear();
    this.rooms.delete(code);
  }

  private enforceRoomCap(): void {
    this.pruneIdleRooms();
    while (this.rooms.size >= MAX_ROOMS) {
      let oldestCode: string | null = null;
      let oldestAt = Number.POSITIVE_INFINITY;
      for (const [code, room] of this.rooms) {
        if (room.lastActivityAtMs < oldestAt) {
          oldestAt = room.lastActivityAtMs;
          oldestCode = code;
        }
      }
      if (!oldestCode) break;
      this.destroyRoom(oldestCode);
    }
  }

  private clearRoundTimer(room: GeoRoomInternal): void {
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = null;
    }
  }

  private isMatchDecidedAfterCurrentReveal(room: GeoRoomInternal): boolean {
    if (room.roundNumber >= room.maxRounds) return true;
    if (room.mode === 'duel' && room.players.length >= 2) {
      const aliveCount = room.players.filter((p) => !p.eliminated).length;
      if (aliveCount <= 1) return true;
    }
    return false;
  }

  private triggerPrefetchNextRound(room: GeoRoomInternal, nextRoundNum: number): void {
    if (nextRoundNum > room.maxRounds) return;
    if (room.prefetchedForRoundNumber === nextRoundNum && room.prefetchedNextRound) return;

    room.prefetchedForRoundNumber = nextRoundNum;
    const usedSeedsSnap = new Set(room.usedSeedIds);
    const usedUrlsSnap = new Set(room.usedPhotoUrls);

    room.prefetchedNextRound = resolveRoundLocation(room.region, nextRoundNum, usedSeedsSnap, usedUrlsSnap)
      .then((resolved) => {
        // Warm image proxy buffer cache in background so image opens instantaneously
        void downloadWikimediaImage(resolved.photoUrl);
        return resolved;
      })
      .catch(() => null);
  }

  private async takeOrResolveRound(room: GeoRoomInternal, roundNum: number): Promise<GeoResolvedRound> {
    if (room.prefetchedForRoundNumber === roundNum && room.prefetchedNextRound) {
      const pre = await room.prefetchedNextRound;
      room.prefetchedNextRound = null;
      room.prefetchedForRoundNumber = 0;
      if (pre && !room.usedSeedIds.has(pre.seedId)) {
        return pre;
      }
    }
    return resolveRoundLocation(room.region, roundNum, room.usedSeedIds, room.usedPhotoUrls);
  }

  private beginGuessingRound(room: GeoRoomInternal, resolved: GeoResolvedRound): void {
    this.clearRoundTimer(room);
    const now = Date.now();

    room.phase = 'guessing';
    room.roundNumber = resolved.roundNumber;
    room.currentRound = resolved;
    room.currentReveal = null;
    room.currentGuesses.clear();
    room.usedSeedIds.add(resolved.seedId);
    room.usedPhotoUrls.add(resolved.photoUrl);
    room.roundStartedAtMs = now;
    room.roundEndsAtMs = now + room.roundSec * 1000;
    room.lastActivityAtMs = now;
    room.loadingNext = false;

    // Warm current photo and prefetch the next round in background
    void downloadWikimediaImage(resolved.photoUrl);
    this.triggerPrefetchNextRound(room, resolved.roundNumber + 1);

    const delayMs = Math.max(1000, room.roundEndsAtMs - Date.now() + 150);
    room.roundTimer = setTimeout(() => {
      if (room.phase === 'guessing' && room.currentRound?.roundNumber === resolved.roundNumber) {
        this.finalizeRoundReveal(room);
      }
    }, delayMs);
    room.roundTimer.unref?.();

    this.broadcast(room);
  }

  private finalizeRoundReveal(room: GeoRoomInternal): void {
    if (room.phase !== 'guessing' || !room.currentRound) return;
    this.clearRoundTimer(room);

    const round = room.currentRound;
    const multiplier = room.mode === 'duel' ? getDuelRoundMultiplier(round.roundNumber) : 1;
    const alivePlayers = room.players.filter((p) => !p.eliminated);

    const rawResults = alivePlayers.map((player) => {
      const guess = room.currentGuesses.get(player.id);
      if (!guess) {
        return {
          player,
          guessed: false,
          lat: 0,
          lng: 0,
          distKm: 20_015,
          points: 0,
          submittedAtMs: room.roundEndsAtMs,
        };
      }
      const distKm = haversineKm(round.actualLat, round.actualLng, guess.lat, guess.lng);
      const points = calculateGeoScore(distKm, room.region);
      return {
        player,
        guessed: true,
        lat: guess.lat,
        lng: guess.lng,
        distKm,
        points,
        submittedAtMs: guess.submittedAtMs,
      };
    });

    const bestRoundScore = rawResults.reduce((acc, item) => Math.max(acc, item.points), 0);
    const guesses: GeoPlayerGuess[] = [];

    for (const r of rawResults) {
      r.player.score += r.points;
      r.player.lastPoints = r.points;
      if (r.guessed && (r.player.bestDistKm === null || r.distKm < r.player.bestDistKm)) {
        r.player.bestDistKm = r.distKm;
      }

      let damage = 0;
      let eliminatedNow = false;
      if (room.mode === 'duel' && alivePlayers.length >= 2) {
        damage = Math.max(0, Math.round((bestRoundScore - r.points) * multiplier));
        r.player.hp = Math.max(0, r.player.hp - damage);
        r.player.lastDamage = damage;
        if (r.player.hp <= 0) {
          r.player.eliminated = true;
          r.player.eliminatedRound = round.roundNumber;
          eliminatedNow = true;
        }
      } else {
        r.player.lastDamage = 0;
      }

      guesses.push({
        playerId: r.player.id,
        playerName: r.player.name,
        color: r.player.color,
        guessed: r.guessed,
        lat: r.guessed ? r.lat : 0,
        lng: r.guessed ? r.lng : 0,
        distKm: r.guessed ? r.distKm : -1,
        points: r.points,
        damage,
        hpAfter: r.player.hp,
        eliminatedNow,
        submittedAtMs: r.submittedAtMs,
      });
    }

    guesses.sort((a, b) => b.points - a.points);

    const summary: GeoRoundSummary = {
      roundNumber: round.roundNumber,
      city: round.city,
      country: round.country,
      actualLat: round.actualLat,
      actualLng: round.actualLng,
      photoProxyUrl: `/api/geo/img/${round.photoToken}`,
      attribution: round.attribution,
      multiplier,
      guesses,
    };

    room.currentReveal = summary;
    room.roundHistory.push(summary);
    room.phase = 'reveal';
    room.lastActivityAtMs = Date.now();

    if (this.isMatchDecidedAfterCurrentReveal(room)) {
      const winner = this.pickMatchWinner(room);
      room.winnerId = winner?.id ?? null;
      room.winnerName = winner?.name ?? null;
    }

    this.broadcast(room);
  }

  private pickMatchWinner(room: GeoRoomInternal): GeoPlayerInternal | null {
    if (room.players.length === 0) return null;
    const sorted = [...room.players].sort((a, b) => {
      if (room.mode === 'duel') {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (a.hp !== b.hp) return b.hp - a.hp;
      }
      return b.score - a.score;
    });
    return sorted[0] ?? null;
  }

  public serializeRoomState(room: GeoRoomInternal, viewerPlayerId: string | null): GeoPublicRoomState {
    const isRevealed = room.phase === 'reveal' || room.phase === 'finished';
    const guessedIds = Array.from(room.currentGuesses.keys());
    const viewerGuessRaw = viewerPlayerId ? room.currentGuesses.get(viewerPlayerId) : undefined;

    let currentRound: GeoPublicCurrentRound | null = null;
    if (room.currentRound) {
      const revealPayload =
        isRevealed && room.currentReveal
          ? {
              city: room.currentReveal.city,
              country: room.currentReveal.country,
              actualLat: room.currentReveal.actualLat,
              actualLng: room.currentReveal.actualLng,
              attribution: room.currentReveal.attribution,
              guesses: room.currentReveal.guesses,
            }
          : null;

      currentRound = {
        roundNumber: room.currentRound.roundNumber,
        maxRounds: room.maxRounds,
        photoProxyUrl: `/api/geo/img/${room.currentRound.photoToken}`,
        startedAtMs: room.roundStartedAtMs,
        endsAtMs: room.roundEndsAtMs,
        multiplier: room.mode === 'duel' ? getDuelRoundMultiplier(room.currentRound.roundNumber) : 1,
        isFinalRound: isRevealed ? this.isMatchDecidedAfterCurrentReveal(room) : room.currentRound.roundNumber >= room.maxRounds,
        guessedPlayerIds: guessedIds,
        myGuess: viewerGuessRaw ? { lat: viewerGuessRaw.lat, lng: viewerGuessRaw.lng } : null,
        reveal: revealPayload,
      };
    }

    return {
      roomCode: room.code,
      mode: room.mode,
      region: room.region,
      regionLabel: GEO_REGION_LABELS[room.region],
      roundSec: room.roundSec,
      phase: room.phase,
      roundNumber: room.roundNumber,
      maxRounds: room.maxRounds,
      hostPlayerId: room.hostPlayerId,
      serverNowMs: Date.now(),
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        isHost: p.id === room.hostPlayerId,
        score: p.score,
        hp: p.hp,
        maxHp: p.maxHp,
        eliminated: p.eliminated,
        eliminatedRound: p.eliminatedRound,
        hasGuessed: room.currentGuesses.has(p.id),
        lastPoints: p.lastPoints,
        lastDamage: p.lastDamage,
        bestDistKm: p.bestDistKm,
      })),
      currentRound,
      roundHistory: room.roundHistory,
      winnerId: room.winnerId,
      winnerName: room.winnerName,
      loadingNext: room.loadingNext,
    };
  }

  private broadcast(room: GeoRoomInternal): void {
    for (const sub of room.subscribers) {
      sub.send(this.serializeRoomState(room, sub.playerId));
    }
  }

  getRoomState(rawCode: string, viewerPlayerId: string | null = null): GeoPublicRoomState | null {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) return null;
    const room = this.rooms.get(code);
    if (!room) return null;
    return this.serializeRoomState(room, viewerPlayerId);
  }

  async createRoom(input: CreateGeoRoomInput): Promise<GeoRoomActionResult> {
    this.enforceRoomCap();

    const code = generateRoomCode(this.rooms);
    const playerId = generatePlayerId();
    const playerName = sanitizePlayerName(input.playerName);
    const mode: GeoGameMode = input.mode === 'duel' ? 'duel' : 'solo';
    const region = sanitizeGeoRegion(input.region);
    const roundSec = sanitizeGeoRoundSec(input.roundSec);
    const maxRounds = mode === 'solo' ? SOLO_ROUNDS : DUEL_MAX_ROUNDS;
    const now = Date.now();

    const hostPlayer: GeoPlayerInternal = {
      id: playerId,
      name: playerName,
      color: PLAYER_COLORS[0] ?? '#38bdf8',
      score: 0,
      hp: DUEL_START_HP,
      maxHp: DUEL_START_HP,
      eliminated: false,
      eliminatedRound: null,
      lastPoints: 0,
      lastDamage: 0,
      bestDistKm: null,
    };

    const room: GeoRoomInternal = {
      code,
      mode,
      region,
      roundSec,
      phase: 'lobby',
      roundNumber: 0,
      maxRounds,
      hostPlayerId: playerId,
      createdAtMs: now,
      lastActivityAtMs: now,
      players: [hostPlayer],
      usedSeedIds: new Set<string>(),
      usedPhotoUrls: new Set<string>(),
      currentRound: null,
      roundStartedAtMs: 0,
      roundEndsAtMs: 0,
      currentGuesses: new Map<string, GeoActiveGuessInternal>(),
      currentReveal: null,
      roundHistory: [],
      prefetchedNextRound: null,
      prefetchedForRoundNumber: 0,
      roundTimer: null,
      loadingNext: false,
      winnerId: null,
      winnerName: null,
      subscribers: new Set<GeoSseSubscriber>(),
    };

    this.rooms.set(code, room);

    if (mode === 'solo') {
      try {
        const round1 = await resolveRoundLocation(region, 1, room.usedSeedIds, room.usedPhotoUrls);
        this.beginGuessingRound(room, round1);
      } catch (err) {
        this.destroyRoom(code);
        throw err;
      }
    } else {
      // Prefetch round 1 right away in background while players join the duel lobby!
      this.triggerPrefetchNextRound(room, 1);
    }

    return {
      roomCode: code,
      playerId,
      state: this.serializeRoomState(room, playerId),
    };
  }

  joinRoom(rawCode: string, rawPlayerName: string, existingPlayerId?: string): GeoRoomActionResult {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) throw new Error('Некорректный код комнаты.');
    const room = this.rooms.get(code);
    if (!room) throw new Error('Комната не найдена или уже закрыта.');

    room.lastActivityAtMs = Date.now();
    const cleanName = sanitizePlayerName(rawPlayerName);

    if (existingPlayerId) {
      const existing = room.players.find((p) => p.id === existingPlayerId);
      if (existing) {
        if (cleanName && cleanName !== 'Игрок') {
          existing.name = cleanName;
        }
        this.broadcast(room);
        return {
          roomCode: room.code,
          playerId: existing.id,
          state: this.serializeRoomState(room, existing.id),
        };
      }
    }

    if (room.mode === 'solo') {
      throw new Error('Это одиночная игра — к ней нельзя подключиться.');
    }
    if (room.phase !== 'lobby') {
      throw new Error('Матч в этой комнате уже идёт.');
    }
    if (room.players.length >= MAX_PLAYERS_PER_ROOM) {
      throw new Error(`В комнате уже максимум игроков (${MAX_PLAYERS_PER_ROOM}).`);
    }

    const playerId = generatePlayerId();
    const color = PLAYER_COLORS[room.players.length % PLAYER_COLORS.length] ?? '#38bdf8';
    room.players.push({
      id: playerId,
      name: cleanName,
      color,
      score: 0,
      hp: DUEL_START_HP,
      maxHp: DUEL_START_HP,
      eliminated: false,
      eliminatedRound: null,
      lastPoints: 0,
      lastDamage: 0,
      bestDistKm: null,
    });

    this.broadcast(room);
    return {
      roomCode: room.code,
      playerId,
      state: this.serializeRoomState(room, playerId),
    };
  }

  async startGame(rawCode: string, playerId: string): Promise<GeoPublicRoomState> {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) throw new Error('Некорректный код комнаты.');
    const room = this.rooms.get(code);
    if (!room) throw new Error('Комната не найдена.');
    if (room.hostPlayerId !== playerId) {
      throw new Error('Только хост может запустить матч.');
    }
    if (room.phase !== 'lobby') {
      return this.serializeRoomState(room, playerId);
    }
    if (room.loadingNext) {
      return this.serializeRoomState(room, playerId);
    }

    room.loadingNext = true;
    room.lastActivityAtMs = Date.now();
    this.broadcast(room);

    try {
      const round1 = await this.takeOrResolveRound(room, 1);
      this.beginGuessingRound(room, round1);
      return this.serializeRoomState(room, playerId);
    } catch (err) {
      room.loadingNext = false;
      this.broadcast(room);
      throw err;
    }
  }

  submitGuess(rawCode: string, playerId: string, lat: number, lng: number): GeoPublicRoomState {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) throw new Error('Некорректный код комнаты.');
    const room = this.rooms.get(code);
    if (!room) throw new Error('Комната не найдена.');

    if (room.phase !== 'guessing' || !room.currentRound) {
      return this.serializeRoomState(room, playerId);
    }

    const player = room.players.find((p) => p.id === playerId);
    if (!player) throw new Error('Игрок не найден в комнате.');
    if (player.eliminated) throw new Error('Ты уже выбыл из дуэли — наблюдай за финалом.');

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new Error('Некорректные координаты метки.');
    }

    if (!room.currentGuesses.has(playerId)) {
      room.currentGuesses.set(playerId, {
        lat,
        lng,
        submittedAtMs: Date.now(),
      });
      room.lastActivityAtMs = Date.now();

      const alivePlayers = room.players.filter((p) => !p.eliminated);
      const everyoneGuessed = alivePlayers.length > 0 && alivePlayers.every((p) => room.currentGuesses.has(p.id));
      if (everyoneGuessed) {
        this.finalizeRoundReveal(room);
      } else {
        this.broadcast(room);
      }
    }

    return this.serializeRoomState(room, playerId);
  }

  async nextRound(rawCode: string, playerId: string): Promise<GeoPublicRoomState> {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) throw new Error('Некорректный код комнаты.');
    const room = this.rooms.get(code);
    if (!room) throw new Error('Комната не найдена.');

    if (room.mode === 'duel' && room.hostPlayerId !== playerId) {
      throw new Error('Только хост может переключить раунд.');
    }
    if (room.phase !== 'reveal') {
      return this.serializeRoomState(room, playerId);
    }
    if (room.loadingNext) {
      return this.serializeRoomState(room, playerId);
    }

    if (this.isMatchDecidedAfterCurrentReveal(room)) {
      const winner = this.pickMatchWinner(room);
      room.winnerId = winner?.id ?? null;
      room.winnerName = winner?.name ?? null;
      room.phase = 'finished';
      room.lastActivityAtMs = Date.now();
      this.broadcast(room);
      return this.serializeRoomState(room, playerId);
    }

    room.loadingNext = true;
    room.lastActivityAtMs = Date.now();
    this.broadcast(room);

    try {
      const nextNum = room.roundNumber + 1;
      const nextResolved = await this.takeOrResolveRound(room, nextNum);
      this.beginGuessingRound(room, nextResolved);
      return this.serializeRoomState(room, playerId);
    } catch (err) {
      room.loadingNext = false;
      this.broadcast(room);
      throw err;
    }
  }

  async restartRoom(
    rawCode: string,
    playerId: string,
    opts?: { region?: GeoRegionId | undefined; roundSec?: GeoRoundSec | undefined },
  ): Promise<GeoPublicRoomState> {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) throw new Error('Некорректный код комнаты.');
    const room = this.rooms.get(code);
    if (!room) throw new Error('Комната не найдена.');
    if (room.hostPlayerId !== playerId) {
      throw new Error('Только хост может перезапустить игру.');
    }

    this.clearRoundTimer(room);
    if (opts?.region) room.region = sanitizeGeoRegion(opts.region);
    if (opts?.roundSec) room.roundSec = sanitizeGeoRoundSec(opts.roundSec);

    room.phase = 'lobby';
    room.roundNumber = 0;
    room.currentRound = null;
    room.currentReveal = null;
    room.currentGuesses.clear();
    room.roundHistory = [];
    room.prefetchedNextRound = null;
    room.prefetchedForRoundNumber = 0;
    room.winnerId = null;
    room.winnerName = null;
    room.lastActivityAtMs = Date.now();

    // Keep seed history bounded so replay stays fresh
    if (room.usedSeedIds.size > 40) {
      room.usedSeedIds.clear();
    }

    for (const p of room.players) {
      p.score = 0;
      p.hp = DUEL_START_HP;
      p.maxHp = DUEL_START_HP;
      p.eliminated = false;
      p.eliminatedRound = null;
      p.lastPoints = 0;
      p.lastDamage = 0;
      p.bestDistKm = null;
    }

    room.loadingNext = true;
    this.broadcast(room);

    try {
      const round1 = await resolveRoundLocation(room.region, 1, room.usedSeedIds, room.usedPhotoUrls);
      this.beginGuessingRound(room, round1);
      return this.serializeRoomState(room, playerId);
    } catch (err) {
      room.loadingNext = false;
      this.broadcast(room);
      throw err;
    }
  }

  subscribeGeoRoom(rawCode: string, subscriber: GeoSseSubscriber): () => void {
    const code = sanitizeGeoRoomCode(rawCode);
    if (!code) return () => undefined;
    const room = this.rooms.get(code);
    if (!room) return () => undefined;

    room.subscribers.add(subscriber);
    subscriber.send(this.serializeRoomState(room, subscriber.playerId));

    return () => {
      room.subscribers.delete(subscriber);
    };
  }
}

export const geoRoomManager = new GeoRoomManager();
