import type { FastifyInstance } from 'fastify';
import type { SwrOptions } from '../../core/cache.js';
import { DEADLOCK_TIERS, normalizeDeadlockRank, type DeadlockRankPayload } from '../identity/ranks/deadlock.js';
import { normalizeDeadlockTeam } from '../tournaments/services/deadlock-verify.js';
type DeadlockSide = 'amber' | 'sapphire';
import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import {
  buildDeadlockCoachReport,
  COACH_STYLE,
  renderDeadlockCoachSection,
  type DeadlockCoachReport,
} from './deadlock-coach.js';
import {
  buildMatchDetail,
  buildMetaReport,
  computeCompareReport,
  computeDuoPlan,
  computeLaneThreats,
  computePersonalBans,
  computeRankPercentile,
  DEFAULT_DEADLOCK_MAP,
  parseActiveMatches,
  parseGlobalHeroMeta,
  parseHeroCounters,
  parseHeroSynergies,
  parseLaneMatchups,
  parseRankDistribution,
  parseUpgradeItems,
  pickTopHeroBuilds,
  type ActiveMatchSummary,
  type CompactLaneStat,
  type CompactPairStat,
  type CompareReport,
  type DeadlockMapMeta,
  type DeadlockMatchDetail,
  type DuoPlanReport,
  type GlobalHeroMeta,
  type HeroBuildTip,
  type LaneThreatTip,
  type MetaPageReport,
  type PersonalBanTip,
  type RankDistBucket,
  type RankPercentileSummary,
  type RawActiveMatch,
  type RawGlobalHeroStat,
  type RawHeroBuildEntry,
  type RawHeroBuildStat,
  type RawHeroCounter,
  type RawHeroSynergy,
  type RawLaneMatchupRow,
  type RawMatchMetadataResponse,
  type RawRankDistRow,
  type RawUpgradeItem,
  type UpgradeItemMeta,
} from './deadlock-meta.js';
import { renderSvgToPng } from './deadlock-card-png.js';
import { renderDeadlockLivePage } from './deadlock-club.js';
import {
  renderDeadlockComparePage,
  renderDeadlockDuoPage,
  renderDeadlockMatchPage,
  renderDeadlockMetaPage,
  renderDeadlockPlayerCardSvg,
} from './deadlock-pages-extra.js';
import {
  buildMetadataReplayFilm,
  renderDeadlockReplayPage,
  type DeadlockMatchSalts,
} from './deadlock-replay.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import { escape } from './render.js';

/**
 * Расширенная карточка статистики игрока Deadlock поверх `api.deadlock-api.com`.
 *
 * - Принимает SteamID3 (`123456789` / `[U:1:123456789]`), SteamID64 (`7656119...`)
 *   или ссылку `steamcommunity.com/profiles/...`, а произвольный текст ищет через
 *   `/v1/players/steam-search`.
 * - Справочник героев загружается с актуального `/v1/assets/heroes` (старый хост
 *   `assets.deadlock-api.com` больше не резолвится) и сливается поверх встроенного
 *   проверенного каталога из 65 героев — «Герой #15» больше не появляется даже при
 *   временном сбое upstream.
 * - Кэширует профили (SWR: 3 мин свежести, 15 мин stale), поиск (1 мин) и справочник
 *   героев (6 ч). В продакшне использует общий Redis `Cache`, а в автономном превью
 *   и тестах — ограниченный in-memory SWR-кэш с дедупликацией запросов.
 */

const DEADLOCK_API_BASE = 'https://api.deadlock-api.com/v1';
const DEADLOCK_ASSETS_BASE = `${DEADLOCK_API_BASE}/assets`;
const DEADLOCK_ART_BASE = 'https://assets-bucket.deadlock-api.com/assets-api-res/images/heroes';
const STEAM64_OFFSET = 76561197960265728n;
const MAX_ACCOUNT_ID = 0xffffffffn;

const PROFILE_TTL_MS = 3 * 60_000;
const PROFILE_STALE_MS = 15 * 60_000;
const SEARCH_TTL_MS = 60_000;
const HEROES_TTL_MS = 6 * 3_600_000;
const MATCH_TTL_MS = 60 * 60_000;
const REFRESH_COOLDOWN_MS = 30_000;
const FETCH_TIMEOUT_MS = 15_000;
const MAX_HEROES = 16;
const MAX_MATCHES = 25;
const MAX_TREND_MATCHES = 30;
const MAX_MATES = 8;
const HEATMAP_DAYS = 84;
const MAX_MEM_ENTRIES = 300;
const DAY_SEC = 86_400;

/**
 * Снимок официального `/v1/assets/heroes` (`[id, имя, префикс_файла, только_sm]`).
 * Живой запрос всегда дополняет и переопределяет эту таблицу, чтобы новые герои патчей
 * подтягивались автоматически, а известные ID никогда не деградировали в `Герой #ID`.
 */
const HERO_FALLBACK_TUPLES: readonly (readonly [number, string, string, boolean?])[] = [
  [1, 'Infernus', 'inferno'],
  [2, 'Seven', 'gigawatt'],
  [3, 'Vindicta', 'hornet'],
  [4, 'Lady Geist', 'spectre'],
  [6, 'Abrams', 'bull'],
  [7, 'Wraith', 'wraith'],
  [8, 'McGinnis', 'engineer'],
  [10, 'Paradox', 'chrono'],
  [11, 'Dynamo', 'sumo'],
  [12, 'Kelvin', 'kelvin'],
  [13, 'Haze', 'haze'],
  [14, 'Holliday', 'astro'],
  [15, 'Bebop', 'bebop'],
  [16, 'Calico', 'nano'],
  [17, 'Grey Talon', 'archer'],
  [18, 'Mo & Krill', 'digger'],
  [19, 'Shiv', 'shiv'],
  [20, 'Ivy', 'tengu'],
  [21, 'Kali', 'kali'],
  [25, 'Warden', 'warden'],
  [27, 'Yamato', 'yamato'],
  [31, 'Lash', 'lash'],
  [35, 'Viscous', 'viscous'],
  [38, 'Gunslinger', 'gunslinger', true],
  [39, 'The Boss', 'yakuza', true],
  [48, 'Wrecker', 'wrecker'],
  [49, 'Rutger', 'rutger'],
  [50, 'Pocket', 'synth'],
  [51, 'Thumper', 'thumper', true],
  [52, 'Mirage', 'mirage'],
  [53, 'Fathom', 'slork'],
  [54, 'Cadence', 'cadence', true],
  [56, 'Bomber', ''],
  [57, 'Shield Guy', ''],
  [58, 'Vyper', 'kali'],
  [59, 'Vandal', 'vandal'],
  [60, 'Sinclair', 'magician'],
  [61, 'Trapper', 'trapper'],
  [62, 'Raven', 'operative'],
  [63, 'Mina', 'vampirebat'],
  [64, 'Drifter', 'drifter'],
  [65, 'Venator', 'priest'],
  [66, 'Victor', 'frank'],
  [67, 'Paige', 'bookworm'],
  [68, 'Boho', 'hornet', true],
  [69, 'The Doorman', 'doorman'],
  [70, 'Skyrunner', 'skyrunner'],
  [71, 'Swan', 'swan'],
  [72, 'Billy', 'punkgoat'],
  [73, 'Druid', 'druid'],
  [74, 'Graf', 'graf'],
  [75, 'Fortuna', 'fortuna'],
  [76, 'Graves', 'necro'],
  [77, 'Apollo', 'fencer'],
  [78, 'Deadman Danny', 'deadpack'],
  [79, 'Rem', 'familiar'],
  [80, 'Silver', 'werewolf'],
  [81, 'Celeste', 'unicorn'],
  [82, 'Opera', ''],
  [83, 'Test Hero', 'nano'],
  [84, 'Rat King', 'ratking'],
  [85, 'Solomon', 'chessmaster'],
  [86, 'Violet', 'artist'],
  [87, 'Nurse Harrow', 'nurse'],
  [88, 'Baba', 'baba'],
];

export interface HeroMeta {
  id: number;
  name: string;
  imageUrl: string | null;
  cardUrl?: string | null;
}

export const DEADLOCK_HERO_FALLBACK_CATALOG: Readonly<Record<number, HeroMeta>> = Object.freeze(
  Object.fromEntries(
    HERO_FALLBACK_TUPLES.map(([id, name, art, smOnly]) => [
      id,
      {
        id,
        name,
        imageUrl: art ? `${DEADLOCK_ART_BASE}/${art}_sm.webp` : null,
        cardUrl: art ? `${DEADLOCK_ART_BASE}/${art}_${smOnly ? 'sm' : 'card'}.webp` : null,
      },
    ]),
  ),
);

export interface SwrCacheLike {
  swr<T>(key: string, options: SwrOptions<T>): Promise<{ value: T; stale: boolean; storedAt: Date }>;
}

interface RawSteamProfile {
  account_id?: number;
  personaname?: string | null;
  avatarfull?: string | null;
  avatarmedium?: string | null;
  avatar?: string | null;
  countrycode?: string | null;
  profileurl?: string | null;
  last_team_avg_badge?: number | null;
  matches_played_last_30d?: number | null;
}

interface RawRankResponse {
  badge?: number | null;
  ranked_badge_level?: number | null;
  rank?: number | null;
  subrank?: number | null;
  division?: number | null;
  division_tier?: number | null;
  leaderboard_rank?: number | null;
}

interface RawHeroStats {
  hero_id?: number;
  matches_played?: number;
  wins?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  ending_level?: number;
  networth_per_min?: number;
  damage_per_min?: number;
  damage_per_soul?: number;
  damage_taken_per_min?: number;
  damage_mitigated_per_min?: number;
  obj_damage_per_min?: number;
  last_hits_per_min?: number;
  denies_per_match?: number;
  denies_per_min?: number;
  total_player_damage?: number;
  total_player_damage_taken?: number;
  total_boss_damage?: number;
  total_creep_damage?: number;
  total_neutral_damage?: number;
  accuracy?: number;
  crit_shot_rate?: number;
  mvp_rank_counts?: number[];
  mvp_rated_matches?: number;
  last_played?: number;
  time_played?: number;
}

interface RawMatchEntry {
  match_id?: number;
  hero_id?: number;
  hero_level?: number;
  start_time?: number;
  match_duration_s?: number;
  match_result?: number | string | null;
  player_team?: number | string | null;
  player_kills?: number;
  player_deaths?: number;
  player_assists?: number;
  last_hits?: number;
  denies?: number;
  net_worth?: number;
  ranked_display_badge?: number | null;
  ranked_delta?: number | null;
  game_mode?: number | string | null;
  match_mode?: number | string | null;
  abandoned_time_s?: number | null;
}

interface RawMateStats {
  mate_id?: number;
  enemy_id?: number;
  matches_played?: number;
  wins?: number;
}

interface RawAssetHero {
  id?: number;
  name?: string | null;
  class_name?: string | null;
  images?: {
    icon_hero_card_webp?: string | null;
    icon_hero_card?: string | null;
    top_bar_vertical_image_webp?: string | null;
    icon_image_small_webp?: string | null;
    icon_image_small?: string | null;
  };
}

export interface DeadlockSearchHit {
  accountId: number;
  name: string;
  avatarUrl: string | null;
  countryCode: string | null;
  matchesLast30d: number | null;
  rankLabel: string | null;
  rankTier: string | null;
}

export interface DeadlockHeroSummary {
  heroId: number;
  name: string;
  imageUrl: string | null;
  cardUrl: string | null;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  networthPerMin: number;
  damagePerMin: number;
  damagePerSoul: number | null;
  objDamagePerMin: number;
  lastHitsPerMin: number;
  deniesPerMatch: number;
  accuracyPct: number | null;
  critPct: number | null;
  timePlayedSec: number;
  lastPlayed: number;
  mvpCounts: [number, number, number];
  mvpTotal: number;
  metaWinrate: number | null;
  metaDelta: number | null;
  metaAccuracyPct: number | null;
}

export interface DeadlockMatchSummary {
  matchId: number;
  heroId: number;
  heroName: string;
  heroImageUrl: string | null;
  side: DeadlockSide | null;
  win: boolean | null;
  abandoned: boolean;
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
  netWorth: number;
  soulsPerMin: number;
  lastHits: number;
  denies: number;
  heroLevel: number | null;
  durationSec: number;
  startTime: number;
  rankedDelta: number | null;
}

export interface DeadlockMateSummary {
  accountId: number;
  name: string;
  avatarUrl: string | null;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
}

export interface DeadlockPeriodSlice {
  key: 'all' | '90d' | '30d' | '7d' | 'last20';
  label: string;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
  deltaVsAll: number | null;
  kda: number;
  soulsPerMin: number;
  avgDurationSec: number;
}

export interface DeadlockSideSplit {
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
  kda: number;
}

export interface DeadlockDurationBucket {
  label: string;
  sublabel: string;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
}

export interface DeadlockRadarAxis {
  key: string;
  label: string;
  score: number;
  display: string;
}

export interface DeadlockTrendPoint {
  matchId: number;
  heroId: number;
  heroName: string;
  win: boolean | null;
  cumDelta: number;
  kda: number;
  soulsPerMin: number;
  kills: number;
  deaths: number;
  assists: number;
  netWorth: number;
  durationSec: number;
  dateLabel: string;
}

export interface DeadlockHeatmapDay {
  dateKey: string;
  label: string;
  matches: number;
  wins: number;
  losses: number;
}

export interface DeadlockAdvancedStats {
  totalHeroesPlayed: number;
  timePlayedSec: number;
  avgDurationSec: number;
  avgEndingLevel: number | null;
  kdRatio: number;
  deathsPerMin: number | null;
  damagePerSoul: number | null;
  objDamagePerMin: number;
  damageTakenPerMin: number;
  damageMitigatedPerMin: number;
  mitigationSharePct: number | null;
  lastHitsPerMin: number;
  deniesPerMatch: number;
  accuracyPct: number | null;
  critPct: number | null;
  mvpCounts: [number, number, number];
  mvpRatedMatches: number;
  mvpPodiumPct: number | null;
  streak: { kind: 'w' | 'l' | null; count: number; bestWin: number };
  impactScore: number;
  impactGrade: string;
  archetype: string;
  archetypeHint: string;
  radar: DeadlockRadarAxis[];
  periods: DeadlockPeriodSlice[];
  sides: { amber: DeadlockSideSplit; sapphire: DeadlockSideSplit };
  durations: DeadlockDurationBucket[];
  damageMix: {
    players: number;
    objectives: number;
    creeps: number;
    neutrals: number;
    taken: number;
    total: number;
  };
  trend: DeadlockTrendPoint[];
  heatmap: DeadlockHeatmapDay[];
  historyCount: number;
}

export type { DeadlockCoachReport } from './deadlock-coach.js';

export interface DeadlockMetaSummary {
  weightedDelta: number | null;
  accuracyDelta: number | null;
  personalBans: PersonalBanTip[];
  rankPercentile: RankPercentileSummary | null;
  laneThreats: LaneThreatTip[];
  buildHero: { heroId: number; name: string; reason: 'review' | 'main' } | null;
  recommendedBuilds: HeroBuildTip[];
}

export interface DeadlockPlayerCard {
  accountId: number;
  name: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  countryCode: string | null;
  matchesLast30d: number | null;
  rank: {
    badge: number | null;
    label: string;
    tier: string;
    division: string;
    color: string;
    imageUrl: string;
    estimated: boolean;
  } | null;
  totals: {
    matches: number;
    wins: number;
    losses: number;
    winrate: number;
    avgKills: number;
    avgDeaths: number;
    avgAssists: number;
    kda: number;
    networthPerMin: number;
    damagePerMin: number;
  };
  advanced: DeadlockAdvancedStats;
  coach: DeadlockCoachReport;
  metaSummary: DeadlockMetaSummary;
  primeSamples: [number, number][];
  topHeroes: DeadlockHeroSummary[];
  recentMatches: DeadlockMatchSummary[];
  mates: DeadlockMateSummary[];
  enemies: DeadlockMateSummary[];
  partialWarnings: string[];
  fetchedAt: string;
}

export interface DeadlockStatsResult {
  card: DeadlockPlayerCard;
  cached: boolean;
  stale: boolean;
  storedAt: string;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const TIER_COLORS: Record<string, string> = {
  INITIATE: '#9c7c63',
  SEEKER: '#c7684b',
  ACOLYTE: '#9872b8',
  SENTINEL: '#5897b8',
  MYSTIC: '#4f7bd4',
  RITUALIST: '#5aa897',
  EMISSARY: '#6cb85b',
  ORACLE: '#b8d94e',
  PHANTOM: '#d4a64a',
  ASCENDANT: '#e67845',
  ETERNUS: '#72f0d4',
};

const TIER_NAMES: Record<string, string> = {
  INITIATE: 'Initiate',
  SEEKER: 'Seeker',
  ACOLYTE: 'Acolyte',
  SENTINEL: 'Sentinel',
  MYSTIC: 'Mystic',
  RITUALIST: 'Ritualist',
  EMISSARY: 'Emissary',
  ORACLE: 'Oracle',
  PHANTOM: 'Phantom',
  ASCENDANT: 'Ascendant',
  ETERNUS: 'Eternus',
};

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&family=Unbounded:wght@400;600;700&display=swap" media="print" onload="this.media='all'">`;

function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

function resolveHeroMeta(heroId: number, liveHeroes: Readonly<Record<number, HeroMeta>>): HeroMeta | null {
  const live = liveHeroes[heroId];
  const fb = DEADLOCK_HERO_FALLBACK_CATALOG[heroId];
  if (live) {
    return {
      id: heroId,
      name: live.name,
      imageUrl: live.imageUrl ?? fb?.imageUrl ?? null,
      cardUrl: live.cardUrl ?? fb?.cardUrl ?? live.imageUrl ?? fb?.imageUrl ?? null,
    };
  }
  return fb ?? null;
}

function normalizeRatePct(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return null;
  return round1(Math.min(100, raw <= 1 ? raw * 100 : raw));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function scaleScore(value: number, low: number, high: number): number {
  if (high <= low) return 50;
  return Math.round(clamp(((value - low) / (high - low)) * 100, 8, 100));
}

/**
 * Извлекает 32-битный Steam `account_id` (SteamID3) из числа, `[U:1:...]`,
 * 64-битного SteamID64 или ссылки `steamcommunity.com/profiles/...`.
 */
export function parseDeadlockAccountId(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const profileMatch = trimmed.match(/steamcommunity\.com\/profiles\/(\d{17})(?:[/?#]|$)/i);
  const id3BracketMatch = trimmed.match(/^\[U:1:(\d{1,10})\]$/i);
  const digits = profileMatch?.[1] ?? id3BracketMatch?.[1] ?? (/^\d{1,20}$/.test(trimmed) ? trimmed : null);
  if (!digits) return null;

  try {
    const value = BigInt(digits);
    if (value >= 1n && value <= MAX_ACCOUNT_ID) return Number(value);
    if (value > STEAM64_OFFSET) {
      const converted = value - STEAM64_OFFSET;
      if (converted >= 1n && converted <= MAX_ACCOUNT_ID) return Number(converted);
    }
  } catch {
    return null;
  }
  return null;
}

/** Простой ограниченный in-memory SWR-кэш с дедупликацией одновременных загрузок. */
export function createMemorySwrCache(maxEntries = MAX_MEM_ENTRIES): SwrCacheLike {
  const store = new Map<string, { value: unknown; storedAt: number }>();
  const inflight = new Map<string, Promise<{ value: unknown; storedAt: number }>>();

  function put(key: string, value: unknown): { value: unknown; storedAt: number } {
    if (store.size >= maxEntries && !store.has(key)) {
      const oldest = store.keys().next().value;
      if (oldest !== undefined) store.delete(oldest);
    }
    const entry = { value, storedAt: Date.now() };
    store.set(key, entry);
    return entry;
  }

  function loadOnce<T>(key: string, load: () => Promise<T>): Promise<{ value: T; storedAt: number }> {
    const existing = inflight.get(key);
    if (existing) return existing as Promise<{ value: T; storedAt: number }>;
    const promise = load()
      .then((value) => put(key, value))
      .finally(() => {
        inflight.delete(key);
      });
    inflight.set(key, promise);
    return promise as Promise<{ value: T; storedAt: number }>;
  }

  return {
    async swr<T>(key: string, options: SwrOptions<T>) {
      const entry = store.get(key) as { value: T; storedAt: number } | undefined;
      const age = entry ? Date.now() - entry.storedAt : Number.POSITIVE_INFINITY;
      if (entry && age < options.ttlMs) {
        return { value: entry.value, stale: false, storedAt: new Date(entry.storedAt) };
      }
      if (entry && age < options.staleMs) {
        void loadOnce(key, options.load).catch(() => {});
        return { value: entry.value, stale: true, storedAt: new Date(entry.storedAt) };
      }
      const fresh = await loadOnce(key, options.load);
      return { value: fresh.value, stale: false, storedAt: new Date(fresh.storedAt) };
    },
  };
}

function formatRankFromPayload(
  payload: DeadlockRankPayload | null | undefined,
  accountId: number,
  estimated: boolean,
): DeadlockPlayerCard['rank'] {
  if (!payload) return null;
  const info = normalizeDeadlockRank(payload);
  if (!info || !info.tier || !info.division) return null;
  const pretty = TIER_NAMES[info.tier] ?? info.tier;
  const tierIdx = (DEADLOCK_TIERS as readonly string[]).indexOf(info.tier) + 1;
  const divNum = Math.max(1, Math.min(6, Number(info.division) || 1));
  const badge =
    typeof payload.badge === 'number' && payload.badge >= 11
      ? Math.trunc(payload.badge)
      : tierIdx >= 1
        ? tierIdx * 10 + divNum
        : null;
  return {
    badge,
    label: `${pretty} ${info.division}`,
    tier: info.tier,
    division: info.division,
    color: TIER_COLORS[info.tier] ?? '#b8d94e',
    imageUrl: `${DEADLOCK_API_BASE}/players/${accountId}/rank/image`,
    estimated,
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function safeNum(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function resolveMatchWin(entry: RawMatchEntry): boolean | null {
  const resultSide = normalizeDeadlockTeam(entry.match_result);
  const playerSide = normalizeDeadlockTeam(entry.player_team);
  if (!resultSide || !playerSide) return null;
  return resultSide === playerSide;
}

function summarizeMatchesSlice(
  key: DeadlockPeriodSlice['key'],
  label: string,
  entries: readonly RawMatchEntry[],
  allWinrate: number,
  hasAll: boolean,
): DeadlockPeriodSlice {
  let decided = 0;
  let wins = 0;
  let kills = 0;
  let deaths = 0;
  let assists = 0;
  let nw = 0;
  let dur = 0;
  for (const e of entries) {
    const w = resolveMatchWin(e);
    if (w !== null) {
      decided += 1;
      if (w) wins += 1;
    }
    kills += Math.max(0, safeNum(e.player_kills));
    deaths += Math.max(0, safeNum(e.player_deaths));
    assists += Math.max(0, safeNum(e.player_assists));
    nw += Math.max(0, safeNum(e.net_worth));
    dur += Math.max(0, safeNum(e.match_duration_s));
  }
  const matches = entries.length;
  const wr = decided > 0 ? round1((wins / decided) * 100) : 0;
  return {
    key,
    label,
    matches,
    wins,
    losses: Math.max(0, decided - wins),
    winrate: wr,
    deltaVsAll: decided > 0 && hasAll ? round1(wr - allWinrate) : null,
    kda: matches > 0 ? round2((kills + assists) / Math.max(1, deaths)) : 0,
    soulsPerMin: dur > 0 ? Math.round((nw * 60) / dur) : 0,
    avgDurationSec: matches > 0 ? Math.round(dur / matches) : 0,
  };
}

function summarizeSide(entries: readonly RawMatchEntry[], side: DeadlockSide): DeadlockSideSplit {
  let matches = 0;
  let wins = 0;
  let kills = 0;
  let deaths = 0;
  let assists = 0;
  for (const e of entries) {
    if (normalizeDeadlockTeam(e.player_team) !== side) continue;
    const w = resolveMatchWin(e);
    if (w === null) continue;
    matches += 1;
    if (w) wins += 1;
    kills += Math.max(0, safeNum(e.player_kills));
    deaths += Math.max(0, safeNum(e.player_deaths));
    assists += Math.max(0, safeNum(e.player_assists));
  }
  return {
    matches,
    wins,
    losses: Math.max(0, matches - wins),
    winrate: matches > 0 ? round1((wins / matches) * 100) : 0,
    kda: matches > 0 ? round2((kills + assists) / Math.max(1, deaths)) : 0,
  };
}

function detectArchetype(radar: readonly DeadlockRadarAxis[], avgAssists: number, avgKills: number): { name: string; hint: string } {
  const byKey = Object.fromEntries(radar.map((a) => [a.key, a.score]));
  const fight = byKey['fight'] ?? 50;
  const dmg = byKey['damage'] ?? 50;
  const farm = byKey['farm'] ?? 50;
  const obj = byKey['objectives'] ?? 50;
  const aim = byKey['aim'] ?? 50;
  const surv = byKey['survival'] ?? 50;

  if (obj >= 72 && obj >= dmg - 6) return { name: 'Осадный пушер', hint: 'Высокое давление по стражам и боссам' };
  if (aim >= 74 && dmg >= 62) return { name: 'Стрелок-снайпер', hint: 'Точная стрельба и стабильный ДПС' };
  if (avgAssists >= avgKills * 1.65 && fight >= 55) return { name: 'Плеймейкер-саппорт', hint: 'Высокий вклад в командные драки и ассисты' };
  if (dmg >= 70 && fight >= 68) return { name: 'Керри-дуэлянт', hint: 'Ведёт команду по урону и импакту в файтах' };
  if (farm >= 72 && farm >= fight) return { name: 'Макро-фермер', hint: 'Стабильно опережает темп по душам' };
  if (surv >= 74 && dmg < 65) return { name: 'Непробиваемый фронт', hint: 'Редко погибает и впитывает фокус' };
  if (fight >= 60 && dmg >= 58 && farm >= 58) return { name: 'Универсал', hint: 'Ровный баланс темпа, драки и макро' };
  return { name: 'Тактик Cursed Apple', hint: 'Развивающийся игровой профиль' };
}

function gradeFromScore(score: number): string {
  if (score >= 88) return 'S+';
  if (score >= 78) return 'S';
  if (score >= 68) return 'A';
  if (score >= 56) return 'B';
  if (score >= 42) return 'C';
  return 'D';
}

function mapSocialList(
  rows: readonly RawMateStats[],
  selfId: number,
  profiles: ReadonlyMap<number, RawSteamProfile>,
  idField: 'mate_id' | 'enemy_id',
): DeadlockMateSummary[] {
  return rows
    .filter((row) => {
      const id = row[idField];
      return typeof id === 'number' && id !== selfId && safeNum(row.matches_played) > 0;
    })
    .sort((a, b) => safeNum(b.matches_played) - safeNum(a.matches_played) || safeNum(b.wins) - safeNum(a.wins))
    .slice(0, MAX_MATES)
    .map((row) => {
      const id = row[idField]!;
      const matches = Math.max(1, Math.trunc(safeNum(row.matches_played)));
      const wins = Math.min(matches, Math.max(0, Math.trunc(safeNum(row.wins))));
      const mp = profiles.get(id);
      return {
        accountId: id,
        name: mp?.personaname?.trim() || `Игрок #${id}`,
        avatarUrl: safeHttpUrl(mp?.avatarmedium ?? mp?.avatar ?? mp?.avatarfull),
        matches,
        wins,
        losses: matches - wins,
        winrate: round1((wins / matches) * 100),
      };
    });
}

export function buildDeadlockPlayerCard(input: {
  accountId: number;
  profile: RawSteamProfile | null;
  rank: RawRankResponse | null;
  heroStats: readonly RawHeroStats[];
  matchHistory: readonly RawMatchEntry[];
  mateStats: readonly RawMateStats[];
  enemyStats?: readonly RawMateStats[];
  mateProfiles: ReadonlyMap<number, RawSteamProfile>;
  heroes: Readonly<Record<number, HeroMeta>>;
  globalMeta?: Readonly<Record<number, GlobalHeroMeta>>;
  counters?: readonly CompactPairStat[];
  rankDist?: readonly RankDistBucket[];
  laneMatchups?: readonly CompactLaneStat[];
  buildHero?: DeadlockMetaSummary['buildHero'];
  recommendedBuilds?: readonly HeroBuildTip[];
  partialWarnings?: readonly string[];
  now?: Date;
}): DeadlockPlayerCard {
  const { accountId, profile, rank, heroStats, matchHistory, mateStats, mateProfiles, heroes } = input;
  const globalMeta = input.globalMeta ?? {};
  const counters = input.counters ?? [];
  const rankDist = input.rankDist ?? [];
  const laneMatchups = input.laneMatchups ?? [];
  const enemyStats = input.enemyStats ?? [];
  const now = input.now ?? new Date();

  const validHeroes = heroStats.filter((row) => typeof row.hero_id === 'number' && safeNum(row.matches_played) > 0);

  let totalMatches = 0;
  let totalWins = 0;
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let totalTimeSec = 0;
  let nwWeighted = 0;
  let dmgWeighted = 0;
  let dpsWeighted = 0;
  let dpsWeight = 0;
  let objWeighted = 0;
  let takenWeighted = 0;
  let mitWeighted = 0;
  let lhWeighted = 0;
  let dnWeighted = 0;
  let lvlWeighted = 0;
  let lvlWeight = 0;
  let accWeighted = 0;
  let accWeight = 0;
  let critWeighted = 0;
  let critWeight = 0;
  let sumPlayerDmg = 0;
  let sumBossDmg = 0;
  let sumCreepDmg = 0;
  let sumNeutralDmg = 0;
  let sumTakenDmg = 0;
  const mvpTotals: [number, number, number] = [0, 0, 0];
  let mvpRated = 0;

  const topHeroes: DeadlockHeroSummary[] = validHeroes
    .map((row) => {
      const heroId = row.hero_id!;
      const matches = Math.max(1, Math.trunc(safeNum(row.matches_played)));
      const wins = Math.min(matches, Math.max(0, Math.trunc(safeNum(row.wins))));
      const kills = Math.max(0, safeNum(row.kills));
      const deaths = Math.max(0, safeNum(row.deaths));
      const assists = Math.max(0, safeNum(row.assists));
      const timeSec = Math.max(0, Math.trunc(safeNum(row.time_played)));
      const nw = Math.max(0, safeNum(row.networth_per_min));
      const dmg = Math.max(0, safeNum(row.damage_per_min));
      const dps = safeNum(row.damage_per_soul) > 0 ? round2(safeNum(row.damage_per_soul)) : nw > 0 && dmg > 0 ? round2(dmg / nw) : null;
      const obj = Math.max(0, safeNum(row.obj_damage_per_min));
      const taken = Math.max(0, safeNum(row.damage_taken_per_min));
      const mit = Math.max(0, safeNum(row.damage_mitigated_per_min));
      const lhPm = Math.max(0, safeNum(row.last_hits_per_min));
      const dnPm = Math.max(0, safeNum(row.denies_per_match));
      const endLvl = safeNum(row.ending_level);
      const accuracyPct = normalizeRatePct(row.accuracy);
      const critPct = normalizeRatePct(row.crit_shot_rate);
      const counts = row.mvp_rank_counts;
      const mvpCounts: [number, number, number] = [
        Math.max(0, Math.trunc(safeNum(counts?.[0]))),
        Math.max(0, Math.trunc(safeNum(counts?.[1]))),
        Math.max(0, Math.trunc(safeNum(counts?.[2]))),
      ];
      const rated = Math.max(0, Math.trunc(safeNum(row.mvp_rated_matches)));

      totalMatches += matches;
      totalWins += wins;
      totalKills += kills;
      totalDeaths += deaths;
      totalAssists += assists;
      totalTimeSec += timeSec;
      nwWeighted += nw * matches;
      dmgWeighted += dmg * matches;
      if (dps !== null) {
        dpsWeighted += dps * matches;
        dpsWeight += matches;
      }
      objWeighted += obj * matches;
      takenWeighted += taken * matches;
      mitWeighted += mit * matches;
      lhWeighted += lhPm * matches;
      dnWeighted += dnPm * matches;
      if (endLvl > 0) {
        lvlWeighted += endLvl * matches;
        lvlWeight += matches;
      }
      if (accuracyPct !== null) {
        accWeighted += accuracyPct * matches;
        accWeight += matches;
      }
      if (critPct !== null) {
        critWeighted += critPct * matches;
        critWeight += matches;
      }
      sumPlayerDmg += Math.max(0, Math.trunc(safeNum(row.total_player_damage)));
      sumBossDmg += Math.max(0, Math.trunc(safeNum(row.total_boss_damage)));
      sumCreepDmg += Math.max(0, Math.trunc(safeNum(row.total_creep_damage)));
      sumNeutralDmg += Math.max(0, Math.trunc(safeNum(row.total_neutral_damage)));
      sumTakenDmg += Math.max(0, Math.trunc(safeNum(row.total_player_damage_taken)));
      mvpTotals[0] += mvpCounts[0];
      mvpTotals[1] += mvpCounts[1];
      mvpTotals[2] += mvpCounts[2];
      mvpRated += rated;

      const meta = resolveHeroMeta(heroId, heroes);
      return {
        heroId,
        name: meta?.name ?? `Герой #${heroId}`,
        imageUrl: meta?.imageUrl ?? null,
        cardUrl: meta?.cardUrl ?? meta?.imageUrl ?? null,
        matches,
        wins,
        losses: matches - wins,
        winrate: round1((wins / matches) * 100),
        avgKills: round1(kills / matches),
        avgDeaths: round1(deaths / matches),
        avgAssists: round1(assists / matches),
        kda: round2((kills + assists) / Math.max(1, deaths)),
        networthPerMin: Math.round(nw),
        damagePerMin: Math.round(dmg),
        damagePerSoul: dps,
        objDamagePerMin: Math.round(obj),
        lastHitsPerMin: round1(lhPm),
        deniesPerMatch: round1(dnPm),
        accuracyPct,
        critPct,
        timePlayedSec: timeSec,
        lastPlayed: Math.max(0, Math.trunc(safeNum(row.last_played))),
        mvpCounts,
        mvpTotal: mvpCounts[0] + mvpCounts[1] + mvpCounts[2],
        metaWinrate: null as number | null,
        metaDelta: null as number | null,
        metaAccuracyPct: null as number | null,
      };
    })
    .sort((a, b) => b.matches - a.matches || b.winrate - a.winrate || a.name.localeCompare(b.name, 'ru'))
    .slice(0, MAX_HEROES);

  const sortedMatches = [...matchHistory]
    .filter((entry) => typeof entry.match_id === 'number')
    .sort((a, b) => safeNum(b.start_time) - safeNum(a.start_time));

  const recentMatches: DeadlockMatchSummary[] = sortedMatches.slice(0, MAX_MATCHES).map((entry) => {
    const heroId = Math.trunc(safeNum(entry.hero_id));
    const meta = resolveHeroMeta(heroId, heroes);
    const kills = Math.max(0, Math.trunc(safeNum(entry.player_kills)));
    const deaths = Math.max(0, Math.trunc(safeNum(entry.player_deaths)));
    const assists = Math.max(0, Math.trunc(safeNum(entry.player_assists)));
    const netWorth = Math.max(0, Math.trunc(safeNum(entry.net_worth)));
    const durationSec = Math.max(0, Math.trunc(safeNum(entry.match_duration_s)));
    const lvl = safeNum(entry.hero_level);
    return {
      matchId: entry.match_id!,
      heroId,
      heroName: meta?.name ?? `Герой #${heroId}`,
      heroImageUrl: meta?.imageUrl ?? null,
      side: normalizeDeadlockTeam(entry.player_team),
      win: resolveMatchWin(entry),
      abandoned: safeNum(entry.abandoned_time_s) > 0,
      kills,
      deaths,
      assists,
      kda: round2((kills + assists) / Math.max(1, deaths)),
      netWorth,
      soulsPerMin: durationSec > 0 ? Math.round((netWorth * 60) / durationSec) : 0,
      lastHits: Math.max(0, Math.trunc(safeNum(entry.last_hits))),
      denies: Math.max(0, Math.trunc(safeNum(entry.denies))),
      heroLevel: lvl > 0 ? Math.trunc(lvl) : null,
      durationSec,
      startTime: Math.max(0, Math.trunc(safeNum(entry.start_time))),
      rankedDelta: typeof entry.ranked_delta === 'number' && Number.isFinite(entry.ranked_delta) ? entry.ranked_delta : null,
    };
  });

  let effectiveHeroesCount = validHeroes.length;
  if (totalMatches === 0 && sortedMatches.length > 0) {
    let sumDur = 0;
    let sumNw = 0;
    let sumLh = 0;
    let sumDn = 0;
    const byHero = new Map<
      number,
      {
        matches: number;
        wins: number;
        kills: number;
        deaths: number;
        assists: number;
        nw: number;
        lh: number;
        dn: number;
        dur: number;
        lastPlayed: number;
      }
    >();
    for (const entry of sortedMatches) {
      const w = resolveMatchWin(entry);
      const k = Math.max(0, safeNum(entry.player_kills));
      const d = Math.max(0, safeNum(entry.player_deaths));
      const a = Math.max(0, safeNum(entry.player_assists));
      const dur = Math.max(0, safeNum(entry.match_duration_s));
      const nw = Math.max(0, safeNum(entry.net_worth));
      const lh = Math.max(0, safeNum(entry.last_hits));
      const dn = Math.max(0, safeNum(entry.denies));
      const ts = Math.max(0, Math.trunc(safeNum(entry.start_time)));
      totalMatches += 1;
      if (w === true) totalWins += 1;
      totalKills += k;
      totalDeaths += d;
      totalAssists += a;
      sumDur += dur;
      sumNw += nw;
      sumLh += lh;
      sumDn += dn;
      const hid = Math.trunc(safeNum(entry.hero_id));
      if (hid > 0) {
        const cur = byHero.get(hid) ?? { matches: 0, wins: 0, kills: 0, deaths: 0, assists: 0, nw: 0, lh: 0, dn: 0, dur: 0, lastPlayed: 0 };
        cur.matches += 1;
        if (w === true) cur.wins += 1;
        cur.kills += k;
        cur.deaths += d;
        cur.assists += a;
        cur.nw += nw;
        cur.lh += lh;
        cur.dn += dn;
        cur.dur += dur;
        if (ts > cur.lastPlayed) cur.lastPlayed = ts;
        byHero.set(hid, cur);
      }
    }
    totalTimeSec = Math.trunc(sumDur);
    if (sumDur > 0) {
      nwWeighted = ((sumNw * 60) / sumDur) * totalMatches;
      lhWeighted = ((sumLh * 60) / sumDur) * totalMatches;
    }
    dnWeighted = sumDn;
    effectiveHeroesCount = byHero.size;
    if (topHeroes.length === 0 && byHero.size > 0) {
      const derived: DeadlockHeroSummary[] = [...byHero.entries()]
        .map(([heroId, h]) => {
          const meta = resolveHeroMeta(heroId, heroes);
          return {
            heroId,
            name: meta?.name ?? `Герой #${heroId}`,
            imageUrl: meta?.imageUrl ?? null,
            cardUrl: meta?.cardUrl ?? meta?.imageUrl ?? null,
            matches: h.matches,
            wins: h.wins,
            losses: Math.max(0, h.matches - h.wins),
            winrate: round1((h.wins / h.matches) * 100),
            avgKills: round1(h.kills / h.matches),
            avgDeaths: round1(h.deaths / h.matches),
            avgAssists: round1(h.assists / h.matches),
            kda: round2((h.kills + h.assists) / Math.max(1, h.deaths)),
            networthPerMin: h.dur > 0 ? Math.round((h.nw * 60) / h.dur) : 0,
            damagePerMin: 0,
            damagePerSoul: null,
            objDamagePerMin: 0,
            lastHitsPerMin: h.dur > 0 ? round1((h.lh * 60) / h.dur) : 0,
            deniesPerMatch: round1(h.dn / h.matches),
            accuracyPct: null,
            critPct: null,
            timePlayedSec: Math.trunc(h.dur),
            lastPlayed: h.lastPlayed,
            mvpCounts: [0, 0, 0] as [number, number, number],
            mvpTotal: 0,
            metaWinrate: null as number | null,
            metaDelta: null as number | null,
            metaAccuracyPct: null as number | null,
          };
        })
        .sort((a, b) => b.matches - a.matches || b.winrate - a.winrate || a.name.localeCompare(b.name, 'ru'))
        .slice(0, MAX_HEROES);
      topHeroes.push(...derived);
    }
  }

  const divisor = Math.max(1, totalMatches);
  const allWinrate = totalMatches > 0 ? round1((totalWins / totalMatches) * 100) : 0;
  const avgKills = round1(totalKills / divisor);
  const avgDeaths = round1(totalDeaths / divisor);
  const avgAssists = round1(totalAssists / divisor);
  const kda = round2((totalKills + totalAssists) / Math.max(1, totalDeaths));
  const networthPerMin = Math.round(nwWeighted / divisor);
  const damagePerMin = Math.round(dmgWeighted / divisor);
  const objDamagePerMin = Math.round(objWeighted / divisor);
  const damageTakenPerMin = Math.round(takenWeighted / divisor);
  const damageMitigatedPerMin = Math.round(mitWeighted / divisor);
  const mitigationSharePct =
    damageTakenPerMin + damageMitigatedPerMin > 0
      ? round1((damageMitigatedPerMin / (damageTakenPerMin + damageMitigatedPerMin)) * 100)
      : null;
  const lastHitsPerMin = round1(lhWeighted / divisor);
  const deniesPerMatch = round1(dnWeighted / divisor);
  const avgEndingLevel = lvlWeight > 0 ? round1(lvlWeighted / lvlWeight) : null;
  const damagePerSoul = dpsWeight > 0 ? round2(dpsWeighted / dpsWeight) : null;
  const accuracyPct = accWeight > 0 ? round1(accWeighted / accWeight) : null;
  const critPct = critWeight > 0 ? round1(critWeighted / critWeight) : null;
  const historyDurSum = sortedMatches.reduce((acc, m) => acc + Math.max(0, safeNum(m.match_duration_s)), 0);
  const avgDurationSec =
    totalTimeSec > 0 && totalMatches > 0
      ? Math.round(totalTimeSec / totalMatches)
      : sortedMatches.length > 0
        ? Math.round(historyDurSum / sortedMatches.length)
        : 0;
  const deathsPerMin = totalTimeSec > 0 ? round2((totalDeaths * 60) / totalTimeSec) : avgDurationSec > 0 ? round2((avgDeaths * 60) / avgDurationSec) : null;

  // Текущая серия и максимальный винстрик по всей истории.
  let streakKind: 'w' | 'l' | null = null;
  let streakCount = 0;
  for (const entry of sortedMatches) {
    const w = resolveMatchWin(entry);
    if (w === null) continue;
    const k = w ? 'w' : 'l';
    if (streakKind === null) {
      streakKind = k;
      streakCount = 1;
    } else if (streakKind === k) {
      streakCount += 1;
    } else {
      break;
    }
  }
  let bestWin = 0;
  let runWin = 0;
  for (let i = sortedMatches.length - 1; i >= 0; i -= 1) {
    const w = resolveMatchWin(sortedMatches[i]!);
    if (w === true) {
      runWin += 1;
      if (runWin > bestWin) bestWin = runWin;
    } else if (w === false) {
      runWin = 0;
    }
  }

  // Срезы по периодам (основной + по таймстемпам из match-history).
  const nowSec = Math.floor(now.getTime() / 1000);
  const periods: DeadlockPeriodSlice[] = [
    {
      key: 'all',
      label: 'Всё время',
      matches: totalMatches,
      wins: totalWins,
      losses: Math.max(0, totalMatches - totalWins),
      winrate: allWinrate,
      deltaVsAll: null,
      kda,
      soulsPerMin: networthPerMin,
      avgDurationSec,
    },
    summarizeMatchesSlice('90d', '90 дней', sortedMatches.filter((m) => safeNum(m.start_time) >= nowSec - 90 * DAY_SEC), allWinrate, totalMatches > 0),
    summarizeMatchesSlice('30d', '30 дней', sortedMatches.filter((m) => safeNum(m.start_time) >= nowSec - 30 * DAY_SEC), allWinrate, totalMatches > 0),
    summarizeMatchesSlice('7d', '7 дней', sortedMatches.filter((m) => safeNum(m.start_time) >= nowSec - 7 * DAY_SEC), allWinrate, totalMatches > 0),
    summarizeMatchesSlice('last20', 'Посл. 20', sortedMatches.slice(0, 20), allWinrate, totalMatches > 0),
  ];

  // Бакеты по длительности матчей.
  const bucketDefs: readonly { label: string; sublabel: string; min: number; max: number }[] = [
    { label: '< 25м', sublabel: 'Ранняя', min: 1, max: 25 * 60 },
    { label: '25–32м', sublabel: 'Темп', min: 25 * 60, max: 32 * 60 },
    { label: '32–40м', sublabel: 'Мид-лейт', min: 32 * 60, max: 40 * 60 },
    { label: '40+м', sublabel: 'Лейт', min: 40 * 60, max: Number.POSITIVE_INFINITY },
  ];
  const durations: DeadlockDurationBucket[] = bucketDefs.map((b) => {
    let matches = 0;
    let wins = 0;
    for (const m of sortedMatches) {
      const d = safeNum(m.match_duration_s);
      if (d < b.min || d >= b.max) continue;
      const w = resolveMatchWin(m);
      if (w === null) continue;
      matches += 1;
      if (w) wins += 1;
    }
    return {
      label: b.label,
      sublabel: b.sublabel,
      matches,
      wins,
      losses: Math.max(0, matches - wins),
      winrate: matches > 0 ? round1((wins / matches) * 100) : 0,
    };
  });

  // 30-матчевая кривая формы (в хронологическом порядке слева направо).
  const chronoTrend = sortedMatches.slice(0, MAX_TREND_MATCHES).reverse();
  let cum = 0;
  const trend: DeadlockTrendPoint[] = chronoTrend.map((m) => {
    const heroId = Math.trunc(safeNum(m.hero_id));
    const meta = resolveHeroMeta(heroId, heroes);
    const w = resolveMatchWin(m);
    if (w === true) cum += 1;
    else if (w === false) cum -= 1;
    const kills = Math.max(0, Math.trunc(safeNum(m.player_kills)));
    const deaths = Math.max(0, Math.trunc(safeNum(m.player_deaths)));
    const assists = Math.max(0, Math.trunc(safeNum(m.player_assists)));
    const netWorth = Math.max(0, Math.trunc(safeNum(m.net_worth)));
    const durationSec = Math.max(0, Math.trunc(safeNum(m.match_duration_s)));
    return {
      matchId: m.match_id!,
      heroId,
      heroName: meta?.name ?? `Герой #${heroId}`,
      win: w,
      cumDelta: cum,
      kda: round2((kills + assists) / Math.max(1, deaths)),
      soulsPerMin: durationSec > 0 ? Math.round((netWorth * 60) / durationSec) : 0,
      kills,
      deaths,
      assists,
      netWorth,
      durationSec,
      dateLabel: formatDateTime(Math.max(0, Math.trunc(safeNum(m.start_time)))),
    };
  });

  // Календарь активности за последние 84 дня (12 недель).
  const dayMap = new Map<string, { matches: number; wins: number; losses: number }>();
  const anchorUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const startUtc = anchorUtc - (HEATMAP_DAYS - 1) * DAY_SEC * 1000;
  for (const m of sortedMatches) {
    const ts = safeNum(m.start_time) * 1000;
    if (ts < startUtc || ts > anchorUtc + DAY_SEC * 1000) continue;
    const d = new Date(ts);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const cur = dayMap.get(key) ?? { matches: 0, wins: 0, losses: 0 };
    cur.matches += 1;
    const w = resolveMatchWin(m);
    if (w === true) cur.wins += 1;
    else if (w === false) cur.losses += 1;
    dayMap.set(key, cur);
  }
  const heatmap: DeadlockHeatmapDay[] = [];
  for (let i = 0; i < HEATMAP_DAYS; i += 1) {
    const d = new Date(startUtc + i * DAY_SEC * 1000);
    const dateKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    const label = `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const cur = dayMap.get(dateKey);
    heatmap.push({ dateKey, label, matches: cur?.matches ?? 0, wins: cur?.wins ?? 0, losses: cur?.losses ?? 0 });
  }

  // Шестиосевой радар стиля игры (нормализация по типичным ориентирам Deadlock).
  const fightScore = scaleScore(kda, 1.1, 4.6);
  const dmgScore = damagePerMin > 0 ? scaleScore(damagePerMin, 420, 1280) : 50;
  const farmScore = networthPerMin > 0 ? scaleScore(networthPerMin, 820, 1520) : 50;
  const objScore = objDamagePerMin > 0 ? scaleScore(objDamagePerMin, 45, 240) : 50;
  const aimBase = accuracyPct !== null ? accuracyPct + (critPct ?? 10) * 0.45 : 0;
  const aimScore = accuracyPct !== null ? scaleScore(aimBase, 24, 62) : 50;
  const survScore =
    deathsPerMin !== null
      ? scaleScore(0.32 - deathsPerMin + (mitigationSharePct ?? 25) * 0.0012, 0.04, 0.27)
      : scaleScore(10 - avgDeaths, 1, 7.5);
  const radar: DeadlockRadarAxis[] = [
    { key: 'fight', label: 'Бой', score: fightScore, display: `${kda.toFixed(2)} KDA` },
    { key: 'damage', label: 'Урон', score: dmgScore, display: damagePerMin > 0 ? `${damagePerMin}/м` : '—' },
    { key: 'farm', label: 'Фарм', score: farmScore, display: networthPerMin > 0 ? `${networthPerMin}/м` : '—' },
    { key: 'objectives', label: 'Объекты', score: objScore, display: objDamagePerMin > 0 ? `${objDamagePerMin}/м` : '—' },
    { key: 'aim', label: 'Точность', score: aimScore, display: accuracyPct !== null ? `${accuracyPct.toFixed(1)}%` : '—' },
    { key: 'survival', label: 'Выживание', score: survScore, display: `${avgDeaths} смерт.` },
  ];
  const wrScore = totalMatches > 0 ? scaleScore(allWinrate, 38, 64) : 50;
  const impactScore =
    totalMatches > 0
      ? Math.round(wrScore * 0.28 + fightScore * 0.22 + dmgScore * 0.16 + farmScore * 0.14 + objScore * 0.1 + survScore * 0.1)
      : 0;
  const arch = detectArchetype(radar, avgAssists, avgKills);
  const mvpPodium = mvpTotals[0] + mvpTotals[1] + mvpTotals[2];
  const dmgTotal = sumPlayerDmg + sumBossDmg + sumCreepDmg + sumNeutralDmg;

  const mates = mapSocialList(mateStats, accountId, mateProfiles, 'mate_id');
  const enemies = mapSocialList(enemyStats, accountId, mateProfiles, 'enemy_id');

  const latestBadge = sortedMatches.find((m) => typeof m.ranked_display_badge === 'number' && m.ranked_display_badge >= 11)
    ?.ranked_display_badge;

  const resolvedRank =
    formatRankFromPayload(
      rank
        ? {
            badge: rank.badge ?? null,
            ranked_badge_level: rank.ranked_badge_level ?? null,
            rank: rank.rank ?? null,
            division: rank.division ?? rank.rank ?? null,
            division_tier: rank.division_tier ?? rank.subrank ?? null,
            leaderboard_rank: rank.leaderboard_rank ?? null,
          }
        : null,
      accountId,
      false,
    ) ??
    formatRankFromPayload(latestBadge ? { badge: latestBadge } : null, accountId, false) ??
    formatRankFromPayload(
      typeof profile?.last_team_avg_badge === 'number' ? { badge: profile.last_team_avg_badge } : null,
      accountId,
      true,
    );

  let metaDeltaSum = 0;
  let metaDeltaWeight = 0;
  let metaAccSum = 0;
  let metaAccWeight = 0;
  for (const h of topHeroes) {
    const gm = globalMeta[h.heroId];
    if (!gm) continue;
    h.metaWinrate = gm.winrate;
    h.metaDelta = round1(h.winrate - gm.winrate);
    h.metaAccuracyPct = gm.accuracyPct;
    metaDeltaSum += h.metaDelta * h.matches;
    metaDeltaWeight += h.matches;
    if (h.accuracyPct !== null && gm.accuracyPct !== null) {
      metaAccSum += (h.accuracyPct - gm.accuracyPct) * h.matches;
      metaAccWeight += h.matches;
    }
  }
  const metaSummary: DeadlockMetaSummary = {
    weightedDelta: metaDeltaWeight > 0 ? round1(metaDeltaSum / metaDeltaWeight) : null,
    accuracyDelta: metaAccWeight > 0 ? round1(metaAccSum / metaAccWeight) : null,
    personalBans: computePersonalBans(topHeroes, counters, globalMeta, (id) => resolveHeroMeta(id, heroes)),
    rankPercentile: computeRankPercentile(resolvedRank?.badge ?? null, resolvedRank?.label ?? null, rankDist),
    laneThreats: computeLaneThreats(topHeroes, laneMatchups, (id) => resolveHeroMeta(id, heroes)),
    buildHero: input.buildHero ?? null,
    recommendedBuilds: [...(input.recommendedBuilds ?? [])],
  };
  const primeSamples: [number, number][] = [];
  for (const m of sortedMatches) {
    const ts = Math.trunc(safeNum(m.start_time));
    const w = resolveMatchWin(m);
    if (ts > 0 && w !== null) primeSamples.push([ts, w ? 1 : 0]);
  }

  const sides = {
    amber: summarizeSide(sortedMatches, 'amber'),
    sapphire: summarizeSide(sortedMatches, 'sapphire'),
  };
  const recent20 = periods.find((p) => p.key === 'last20');
  const coach = buildDeadlockCoachReport({
    totalMatches,
    winrate: allWinrate,
    recent20Winrate: recent20 && recent20.matches > 0 ? recent20.winrate : null,
    recent20Delta: recent20?.deltaVsAll ?? null,
    recent20Matches: recent20?.matches ?? 0,
    avgKills,
    avgDeaths,
    avgAssists,
    kda,
    deathsPerMin,
    networthPerMin,
    damagePerMin,
    damagePerSoul,
    objDamagePerMin,
    lastHitsPerMin,
    deniesPerMatch,
    accuracyPct,
    critPct,
    mitigationSharePct,
    mvpPodiumPct: mvpRated > 0 ? round1((mvpPodium / mvpRated) * 100) : null,
    mvpRatedMatches: mvpRated,
    archetype: arch.name,
    sides,
    durations,
    heroes: topHeroes,
    mates,
    history: sortedMatches.map((m) => ({
      heroId: Math.trunc(safeNum(m.hero_id)),
      startTime: Math.max(0, Math.trunc(safeNum(m.start_time))),
      durationSec: Math.max(0, Math.trunc(safeNum(m.match_duration_s))),
      win: resolveMatchWin(m),
      abandoned: safeNum(m.abandoned_time_s) > 0,
      kills: Math.max(0, Math.trunc(safeNum(m.player_kills))),
      deaths: Math.max(0, Math.trunc(safeNum(m.player_deaths))),
      assists: Math.max(0, Math.trunc(safeNum(m.player_assists))),
      netWorth: Math.max(0, Math.trunc(safeNum(m.net_worth))),
      lastHits: Math.max(0, Math.trunc(safeNum(m.last_hits))),
    })),
  });

  return {
    accountId,
    name: profile?.personaname?.trim() || `Игрок #${accountId}`,
    avatarUrl: safeHttpUrl(profile?.avatarfull ?? profile?.avatarmedium ?? profile?.avatar),
    profileUrl: safeHttpUrl(profile?.profileurl),
    countryCode: profile?.countrycode?.trim().toUpperCase() || null,
    matchesLast30d:
      typeof profile?.matches_played_last_30d === 'number' && Number.isFinite(profile.matches_played_last_30d)
        ? Math.max(0, Math.trunc(profile.matches_played_last_30d))
        : null,
    rank: resolvedRank,
    totals: {
      matches: totalMatches,
      wins: totalWins,
      losses: Math.max(0, totalMatches - totalWins),
      winrate: allWinrate,
      avgKills,
      avgDeaths,
      avgAssists,
      kda,
      networthPerMin,
      damagePerMin,
    },
    advanced: {
      totalHeroesPlayed: effectiveHeroesCount,
      timePlayedSec: totalTimeSec,
      avgDurationSec,
      avgEndingLevel,
      kdRatio: round2(totalKills / Math.max(1, totalDeaths)),
      deathsPerMin,
      damagePerSoul,
      objDamagePerMin,
      damageTakenPerMin,
      damageMitigatedPerMin,
      mitigationSharePct,
      lastHitsPerMin,
      deniesPerMatch,
      accuracyPct,
      critPct,
      mvpCounts: mvpTotals,
      mvpRatedMatches: mvpRated,
      mvpPodiumPct: mvpRated > 0 ? round1((mvpPodium / mvpRated) * 100) : null,
      streak: { kind: streakKind, count: streakCount, bestWin },
      impactScore,
      impactGrade: totalMatches > 0 ? gradeFromScore(impactScore) : '—',
      archetype: arch.name,
      archetypeHint: arch.hint,
      radar,
      periods,
      sides,
      durations,
      damageMix: {
        players: sumPlayerDmg,
        objectives: sumBossDmg,
        creeps: sumCreepDmg,
        neutrals: sumNeutralDmg,
        taken: sumTakenDmg,
        total: dmgTotal,
      },
      trend,
      heatmap,
      historyCount: sortedMatches.length,
    },
    coach,
    metaSummary,
    primeSamples,
    topHeroes,
    recentMatches,
    mates,
    enemies,
    partialWarnings: [...(input.partialWarnings ?? [])],
    fetchedAt: now.toISOString(),
  };
}

export interface DeadlockStatsService {
  getPlayerCard(accountId: number, options?: { forceRefresh?: boolean }): Promise<DeadlockStatsResult>;
  searchPlayers(query: string): Promise<DeadlockSearchHit[]>;
  resolveAccountQuery(raw: string): Promise<number | null>;
  getCompare(accountIdA: number, accountIdB: number): Promise<{ cardA: DeadlockPlayerCard; cardB: DeadlockPlayerCard; report: CompareReport }>;
  getDuoPlan(accountIdA: number, accountIdB: number): Promise<{ cardA: DeadlockPlayerCard; cardB: DeadlockPlayerCard; plan: DuoPlanReport }>;
  getMatchDetail(matchId: number): Promise<DeadlockMatchDetail | null>;
  getMatchSalts(matchId: number): Promise<DeadlockMatchSalts | null>;
  getMetaReport(): Promise<MetaPageReport>;
  getActiveMatches(): Promise<ActiveMatchSummary[]>;
}

export function createDeadlockStatsService(options: {
  cache?: SwrCacheLike;
  fetchImpl?: FetchLike;
  apiKey?: string;
} = {}): DeadlockStatsService {
  const cache = options.cache ?? createMemorySwrCache();
  const fetchImpl: FetchLike = options.fetchImpl ?? ((url, init) => fetch(url, init));
  const apiKey = options.apiKey?.trim() || process.env['DEADLOCK_API_KEY']?.trim() || '';
  const lastForced = new Map<number, number>();

  async function fetchJson<T>(url: string, withKey: boolean): Promise<T> {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (withKey && apiKey) headers['X-API-KEY'] = apiKey;
    let response: Response;
    try {
      response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    } catch {
      response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  }

  async function loadHeroesMap(): Promise<Record<number, HeroMeta>> {
    try {
      const res = await cache.swr<Record<number, HeroMeta>>('deadlock:assets:heroes:v3', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          let lastErr: unknown;
          for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
              const list = await fetchJson<RawAssetHero[]>(`${DEADLOCK_ASSETS_BASE}/heroes`, false);
              const map: Record<number, HeroMeta> = {};
              for (const h of list) {
                if (typeof h.id !== 'number' || !h.name?.trim()) continue;
                const img = h.images;
                const small = safeHttpUrl(
                  img?.icon_image_small_webp ??
                    img?.icon_hero_card_webp ??
                    img?.top_bar_vertical_image_webp ??
                    img?.icon_hero_card ??
                    img?.icon_image_small,
                );
                const card = safeHttpUrl(img?.icon_hero_card_webp ?? img?.icon_hero_card ?? img?.top_bar_vertical_image_webp) ?? small;
                map[h.id] = { id: h.id, name: h.name.trim(), imageUrl: small, cardUrl: card };
              }
              if (Object.keys(map).length === 0) throw new Error('Empty hero catalog');
              return map;
            } catch (error) {
              lastErr = error;
            }
          }
          // Не кэшируем пустой `{}` на 6 часов: для известных 65 ID сработает встроенный fallback,
          // а живой каталог повторит загрузку на следующем запросе ради новых героев патчей.
          throw lastErr instanceof Error ? lastErr : new Error('Failed to load hero catalog');
        },
      });
      return res.value;
    } catch {
      return {};
    }
  }

  async function loadGlobalHeroMeta(): Promise<Record<number, GlobalHeroMeta>> {
    try {
      const res = await cache.swr<Record<number, GlobalHeroMeta>>('deadlock:analytics:hero-stats:v1', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const rows = await fetchJson<RawGlobalHeroStat[]>(`${DEADLOCK_API_BASE}/analytics/hero-stats`, true);
          const parsed = parseGlobalHeroMeta(rows);
          if (Object.keys(parsed).length === 0) throw new Error('Empty global hero stats');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return {};
    }
  }

  async function loadHeroCounters(): Promise<CompactPairStat[]> {
    try {
      const res = await cache.swr<CompactPairStat[]>('deadlock:analytics:counters:v1', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const rows = await fetchJson<RawHeroCounter[]>(`${DEADLOCK_API_BASE}/analytics/hero-counter-stats?min_matches=200`, true);
          const parsed = parseHeroCounters(rows);
          if (parsed.length === 0) throw new Error('Empty hero counter stats');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return [];
    }
  }

  async function loadHeroSynergies(): Promise<CompactPairStat[]> {
    try {
      const res = await cache.swr<CompactPairStat[]>('deadlock:analytics:synergies:v1', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const rows = await fetchJson<RawHeroSynergy[]>(`${DEADLOCK_API_BASE}/analytics/hero-synergy-stats?min_matches=200`, true);
          const parsed = parseHeroSynergies(rows);
          if (parsed.length === 0) throw new Error('Empty hero synergy stats');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return [];
    }
  }

  async function loadRankDistribution(): Promise<RankDistBucket[]> {
    try {
      const res = await cache.swr<RankDistBucket[]>('deadlock:analytics:rank-dist:v1', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const rows = await fetchJson<RawRankDistRow[]>(`${DEADLOCK_API_BASE}/players/rank/distribution`, true);
          const parsed = parseRankDistribution(rows);
          if (parsed.length === 0) throw new Error('Empty rank distribution');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return [];
    }
  }

  async function loadLaneMatchups(): Promise<CompactLaneStat[]> {
    try {
      const res = await cache.swr<CompactLaneStat[]>('deadlock:analytics:lanes:v1', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const rows = await fetchJson<RawLaneMatchupRow[]>(`${DEADLOCK_API_BASE}/analytics/lane-matchup-stats?min_matches=200`, true);
          const parsed = parseLaneMatchups(rows);
          if (parsed.length === 0) throw new Error('Empty lane matchup stats');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return [];
    }
  }

  async function loadHeroBuilds(heroId: number, heroName: string): Promise<HeroBuildTip[]> {
    try {
      const res = await cache.swr<HeroBuildTip[]>(`deadlock:analytics:builds:v1:${heroId}`, {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const [statsRows, catalogRows] = await Promise.all([
            fetchJson<RawHeroBuildStat[]>(`${DEADLOCK_API_BASE}/analytics/hero-build-stats/${heroId}`, true),
            fetchJson<RawHeroBuildEntry[]>(`${DEADLOCK_API_BASE}/builds?hero_id=${heroId}&sort_by=favorites&limit=25`, true).catch(
              () => [] as RawHeroBuildEntry[],
            ),
          ]);
          const picked = pickTopHeroBuilds(heroId, heroName, statsRows, catalogRows);
          if (picked.length === 0) throw new Error('Empty hero builds');
          return picked;
        },
      });
      return res.value;
    } catch {
      return [];
    }
  }

  async function loadUpgradeItems(): Promise<Record<number, UpgradeItemMeta>> {
    try {
      const res = await cache.swr<Record<number, UpgradeItemMeta>>('deadlock:assets:items:upgrade:v1', {
        ttlMs: HEROES_TTL_MS,
        staleMs: HEROES_TTL_MS * 2,
        load: async () => {
          const rows = await fetchJson<RawUpgradeItem[]>(`${DEADLOCK_ASSETS_BASE}/items/by-type/upgrade`, false);
          const parsed = parseUpgradeItems(rows);
          if (Object.keys(parsed).length === 0) throw new Error('Empty upgrade items catalog');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return {};
    }
  }

  async function loadMapMeta(): Promise<DeadlockMapMeta> {
    try {
      const res = await cache.swr<DeadlockMapMeta>('deadlock:assets:map:v1', {
        ttlMs: HEROES_TTL_MS * 4,
        staleMs: HEROES_TTL_MS * 8,
        load: async () => {
          const raw = await fetchJson<{ radius?: number; images?: { minimap?: string; plain?: string } }>(
            `${DEADLOCK_ASSETS_BASE}/map`,
            false,
          );
          const radius = typeof raw.radius === 'number' && raw.radius > 1000 ? raw.radius : DEFAULT_DEADLOCK_MAP.radius;
          const imageUrl = safeHttpUrl(raw.images?.minimap ?? raw.images?.plain) ?? DEFAULT_DEADLOCK_MAP.imageUrl;
          return { radius, imageUrl };
        },
      });
      return res.value;
    } catch {
      return DEFAULT_DEADLOCK_MAP;
    }
  }

  async function getActiveMatches(): Promise<ActiveMatchSummary[]> {
    try {
      const res = await cache.swr<ActiveMatchSummary[]>('deadlock:matches:active:v1', {
        ttlMs: 45_000,
        staleMs: 90_000,
        load: async () => {
          const [rows, heroes] = await Promise.all([
            fetchJson<RawActiveMatch[]>(`${DEADLOCK_API_BASE}/matches/active`, true),
            loadHeroesMap(),
          ]);
          const parsed = parseActiveMatches(rows, (id) => resolveHeroMeta(id, heroes));
          if (parsed.length === 0) throw new Error('Empty active matches');
          return parsed;
        },
      });
      return res.value;
    } catch {
      return [];
    }
  }

  async function fetchFreshPlayerCard(accountId: number): Promise<DeadlockPlayerCard> {
    const warnings: string[] = [];
    const safe = async <T>(label: string, fallback: T, task: Promise<T>): Promise<T> => {
      try {
        return await task;
      } catch {
        warnings.push(label);
        return fallback;
      }
    };

    const [steamList, rank, heroStats, matchHistory, mateStats, enemyStats, heroes, globalMeta, counters, rankDist, laneMatchups] = await Promise.all([
      safe<RawSteamProfile[]>(
        'профиль Steam',
        [],
        fetchJson<RawSteamProfile[]>(`${DEADLOCK_API_BASE}/players/steam?account_ids=${accountId}`, true),
      ),
      safe<RawRankResponse | null>(
        'ранг',
        null,
        fetchJson<RawRankResponse>(`${DEADLOCK_API_BASE}/players/${accountId}/rank`, true),
      ),
      safe<RawHeroStats[]>(
        'статистика по героям',
        [],
        fetchJson<RawHeroStats[]>(`${DEADLOCK_API_BASE}/players/hero-stats?account_ids=${accountId}`, true),
      ),
      safe<RawMatchEntry[]>(
        'история матчей',
        [],
        fetchJson<RawMatchEntry[]>(`${DEADLOCK_API_BASE}/players/${accountId}/match-history`, true),
      ),
      safe<RawMateStats[]>(
        'частые тиммейты',
        [],
        fetchJson<RawMateStats[]>(`${DEADLOCK_API_BASE}/players/${accountId}/mate-stats?min_matches_played=2`, true),
      ),
      fetchJson<RawMateStats[]>(`${DEADLOCK_API_BASE}/players/${accountId}/enemy-stats?min_matches_played=2`, true).catch(
        () => [] as RawMateStats[],
      ),
      loadHeroesMap(),
      loadGlobalHeroMeta(),
      loadHeroCounters(),
      loadRankDistribution(),
      loadLaneMatchups(),
    ]);

    if (warnings.length >= 5) {
      throw new Error('deadlock-api.com сейчас не отвечает. Попробуй обновить через минуту.');
    }

    const pickIds = (rows: readonly RawMateStats[], field: 'mate_id' | 'enemy_id'): number[] =>
      [...rows]
        .filter((m) => typeof m[field] === 'number' && m[field] !== accountId && safeNum(m.matches_played) > 0)
        .sort((a, b) => safeNum(b.matches_played) - safeNum(a.matches_played))
        .slice(0, MAX_MATES)
        .map((m) => m[field]!);

    const socialIds = [...new Set([...pickIds(mateStats, 'mate_id'), ...pickIds(enemyStats, 'enemy_id')])];
    const mateProfiles = new Map<number, RawSteamProfile>();
    if (socialIds.length > 0) {
      const list = await safe<RawSteamProfile[]>(
        'ники тиммейтов',
        [],
        fetchJson<RawSteamProfile[]>(`${DEADLOCK_API_BASE}/players/steam?account_ids=${socialIds.join(',')}`, true),
      );
      for (const item of list) {
        if (typeof item.account_id === 'number') mateProfiles.set(item.account_id, item);
      }
    }

    const profile = steamList.find((item) => item.account_id === accountId) ?? steamList[0] ?? null;
    const card = buildDeadlockPlayerCard({
      accountId,
      profile,
      rank,
      heroStats,
      matchHistory,
      mateStats,
      enemyStats,
      mateProfiles,
      heroes,
      globalMeta,
      counters,
      rankDist,
      laneMatchups,
      partialWarnings: warnings,
    });
    const reviewPick = card.coach.heroAdvice.review[0];
    const mainPick = card.topHeroes[0];
    const buildTarget = reviewPick
      ? { heroId: reviewPick.heroId, name: reviewPick.name, reason: 'review' as const }
      : mainPick
        ? { heroId: mainPick.heroId, name: mainPick.name, reason: 'main' as const }
        : null;
    if (buildTarget) {
      const builds = await loadHeroBuilds(buildTarget.heroId, buildTarget.name);
      if (builds.length > 0) {
        card.metaSummary.buildHero = buildTarget;
        card.metaSummary.recommendedBuilds = builds;
      }
    }
    return card;
  }

  const getPlayerCard: DeadlockStatsService['getPlayerCard'] = async (accountId, opts = {}) => {
    const now = Date.now();
    const canForce = Boolean(opts.forceRefresh) && now - (lastForced.get(accountId) ?? 0) >= REFRESH_COOLDOWN_MS;
    const cacheKey = `deadlock:player:v5:${accountId}`;
    if (canForce) lastForced.set(accountId, now);

    let loaded = false;
    const result = await cache.swr<DeadlockPlayerCard>(cacheKey, {
      ttlMs: canForce ? 0 : PROFILE_TTL_MS,
      staleMs: canForce ? 0 : PROFILE_STALE_MS,
      load: async () => {
        loaded = true;
        return fetchFreshPlayerCard(accountId);
      },
    });
    return {
      card: result.value,
      cached: !loaded,
      stale: result.stale,
      storedAt: result.storedAt.toISOString(),
    };
  };

  const searchPlayers: DeadlockStatsService['searchPlayers'] = async (query) => {
    const clean = query.trim();
    if (clean.length < 2) return [];
    const key = `deadlock:search:v1:${clean.toLowerCase()}`;
    const res = await cache.swr<DeadlockSearchHit[]>(key, {
      ttlMs: SEARCH_TTL_MS,
      staleMs: SEARCH_TTL_MS * 3,
      load: async () => {
        const url = `${DEADLOCK_API_BASE}/players/steam-search?search_query=${encodeURIComponent(clean)}&limit=8`;
        const rows = await fetchJson<RawSteamProfile[]>(url, true);
        return rows
          .filter((row) => typeof row.account_id === 'number')
          .map((row) => {
            const id = row.account_id!;
            const rank = formatRankFromPayload(
              typeof row.last_team_avg_badge === 'number' ? { badge: row.last_team_avg_badge } : null,
              id,
              true,
            );
            return {
              accountId: id,
              name: row.personaname?.trim() || `Игрок #${id}`,
              avatarUrl: safeHttpUrl(row.avatarmedium ?? row.avatar ?? row.avatarfull),
              countryCode: row.countrycode?.trim().toUpperCase() || null,
              matchesLast30d:
                typeof row.matches_played_last_30d === 'number' ? Math.max(0, Math.trunc(row.matches_played_last_30d)) : null,
              rankLabel: rank?.label ?? null,
              rankTier: rank?.tier ?? null,
            };
          });
      },
    });
    return res.value;
  };

  return {
    getPlayerCard,
    searchPlayers,
    async resolveAccountQuery(raw) {
      const parsed = parseDeadlockAccountId(raw);
      if (parsed !== null) return parsed;
      const hits = await searchPlayers(raw);
      return hits[0]?.accountId ?? null;
    },
    async getCompare(accountIdA, accountIdB) {
      const [resA, resB] = await Promise.all([getPlayerCard(accountIdA), getPlayerCard(accountIdB)]);
      return { cardA: resA.card, cardB: resB.card, report: computeCompareReport(resA.card, resB.card) };
    },
    async getDuoPlan(accountIdA, accountIdB) {
      const [resA, resB, synergies, meta, heroes] = await Promise.all([
        getPlayerCard(accountIdA),
        getPlayerCard(accountIdB),
        loadHeroSynergies(),
        loadGlobalHeroMeta(),
        loadHeroesMap(),
      ]);
      const plan = computeDuoPlan(resA.card, resB.card, synergies, meta, (id) => resolveHeroMeta(id, heroes));
      return { cardA: resA.card, cardB: resB.card, plan };
    },
    async getMatchDetail(matchId) {
      if (!Number.isSafeInteger(matchId) || matchId <= 0) return null;
      const res = await cache.swr<DeadlockMatchDetail | null>(`deadlock:match:v3:${matchId}`, {
        ttlMs: MATCH_TTL_MS,
        staleMs: MATCH_TTL_MS * 6,
        load: async () => {
          const [raw, heroes, itemsById, mapMeta] = await Promise.all([
            fetchJson<RawMatchMetadataResponse>(`${DEADLOCK_API_BASE}/matches/${matchId}/metadata`, true),
            loadHeroesMap(),
            loadUpgradeItems(),
            loadMapMeta(),
          ]);
          const ids = [
            ...new Set(
              (raw.match_info?.players ?? [])
                .map((p) => p.account_id)
                .filter((id): id is number => typeof id === 'number' && id > 0),
            ),
          ];
          const names = new Map<number, string>();
          if (ids.length > 0) {
            const profiles = await fetchJson<RawSteamProfile[]>(
              `${DEADLOCK_API_BASE}/players/steam?account_ids=${ids.join(',')}`,
              true,
            ).catch(() => [] as RawSteamProfile[]);
            for (const p of profiles) {
              if (typeof p.account_id === 'number' && p.personaname?.trim()) names.set(p.account_id, p.personaname.trim());
            }
          }
          const detail = buildMatchDetail(raw, names, (id) => resolveHeroMeta(id, heroes), itemsById, mapMeta);
          if (!detail) throw new Error('Match metadata empty');
          return detail;
        },
      });
      return res.value;
    },
    async getMatchSalts(matchId) {
      if (!Number.isSafeInteger(matchId) || matchId <= 0) return null;
      try {
        const res = await cache.swr<DeadlockMatchSalts | null>(`deadlock:salts:v1:${matchId}`, {
          ttlMs: 3_600_000,
          staleMs: 21_600_000,
          load: async () => {
            const raw = await fetchJson<{
              match_id?: number;
              metadata_salt?: number | null;
              replay_salt?: number | null;
              demo_url?: string | null;
            }>(`${DEADLOCK_API_BASE}/matches/${matchId}/salts`, true);
            return {
              matchId: typeof raw.match_id === 'number' ? raw.match_id : matchId,
              metadataSalt: typeof raw.metadata_salt === 'number' ? raw.metadata_salt : null,
              replaySalt: typeof raw.replay_salt === 'number' ? raw.replay_salt : null,
              demoUrl: typeof raw.demo_url === 'string' && raw.demo_url.length > 0 ? raw.demo_url : null,
            };
          },
        });
        return res.value;
      } catch {
        return null;
      }
    },
    async getMetaReport() {
      const [meta, synergies, counters, heroes] = await Promise.all([
        loadGlobalHeroMeta(),
        loadHeroSynergies(),
        loadHeroCounters(),
        loadHeroesMap(),
      ]);
      return buildMetaReport(meta, synergies, counters, (id) => resolveHeroMeta(id, heroes));
    },
    getActiveMatches,
  };
}

function formatDuration(sec: number): string {
  if (sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatHours(sec: number): string {
  if (sec <= 0) return '';
  const h = sec / 3600;
  return h >= 10 ? `${Math.round(h)} ч` : `${h.toFixed(1)} ч`;
}

function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(Math.round(value));
}

function formatDateShort(unixSec: number): string {
  if (!unixSec) return '';
  const d = new Date(unixSec * 1000);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatDateTime(unixSec: number): string {
  if (!unixSec) return '—';
  const d = new Date(unixSec * 1000);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm} ${hh}:${mi}`;
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function heroInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function winrateTone(wr: number): string {
  if (wr >= 56) return '#b8d94e';
  if (wr >= 50) return '#6ee0c4';
  if (wr >= 45) return '#e8be5a';
  return '#ef6c66';
}

function kdaTone(kda: number): string {
  if (kda >= 4) return '#f4cf6a';
  if (kda >= 3) return '#b8d94e';
  if (kda >= 2) return '#7adcc6';
  return 'rgba(242, 238, 230, 0.72)';
}

function gradeTone(score: number): string {
  if (score >= 78) return '#b8d94e';
  if (score >= 68) return '#6ee0c4';
  if (score >= 56) return '#e8be5a';
  return '#ef6c66';
}

function renderHeroAvatar(name: string, imageUrl: string | null, cls = 'hic-box'): string {
  return `<span class="${cls}"><i>${escape(heroInitials(name))}</i>${
    imageUrl ? `<img src="${escape(imageUrl)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : ''
  }</span>`;
}

function renderRingSvg(pct: number, color: string, size: number, stroke: number, centerHtml: string): string {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = c * clamp(pct / 100, 0, 1);
  const cx = size / 2;
  return `<div class="ring-wrap" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="${cx}" cy="${cx}" r="${r.toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="${stroke}"/>
      <circle cx="${cx}" cy="${cx}" r="${r.toFixed(1)}" fill="none" stroke="${escape(color)}" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${filled.toFixed(1)} ${c.toFixed(1)}"
        transform="rotate(-90 ${cx} ${cx})"/>
    </svg>
    <div class="ring-in">${centerHtml}</div>
  </div>`;
}

function renderRadarSvg(axes: readonly DeadlockRadarAxis[]): string {
  const cx = 190;
  const cy = 128;
  const maxR = 76;
  const n = axes.length;
  const pt = (i: number, ratio: number): [number, number] => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
    return [cx + Math.cos(a) * maxR * ratio, cy + Math.sin(a) * maxR * ratio];
  };
  const rings = [0.25, 0.5, 0.75, 1]
    .map((r) => {
      const pts = axes.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,${r === 1 ? '0.18' : '0.07'})" stroke-width="1"/>`;
    })
    .join('');
  const spokes = axes
    .map((_, i) => {
      const [x, y] = pt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`;
    })
    .join('');
  const polyPts = axes.map((ax, i) => pt(i, ax.score / 100).map((v) => v.toFixed(1)).join(',')).join(' ');
  const dots = axes
    .map((ax, i) => {
      const [x, y] = pt(i, ax.score / 100);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="#d9f574" stroke="#080c14" stroke-width="1.5"><title>${escape(ax.label)}: ${ax.score}/100 (${escape(ax.display)})</title></circle>`;
    })
    .join('');
  const labels = axes
    .map((ax, i) => {
      const [x, y] = pt(i, 1.24);
      const anchor = Math.abs(x - cx) < 10 ? 'middle' : x > cx ? 'start' : 'end';
      const dy = y < cy - 50 ? -2 : y > cy + 50 ? 9 : 2;
      return `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}" class="rad-lbl">${escape(ax.label)}</text>
        <text x="${x.toFixed(1)}" y="${(y + dy + 12).toFixed(1)}" text-anchor="${anchor}" class="rad-val">${ax.score} · ${escape(ax.display)}</text>`;
    })
    .join('');

  return `<svg class="radar-svg" viewBox="0 0 380 258" role="img" aria-label="Радар стиля игры">
    <defs>
      <radialGradient id="dlRadFill" cx="50%" cy="50%" r="60%">
        <stop offset="0%" stop-color="#b8d94e" stop-opacity="0.46"/>
        <stop offset="100%" stop-color="#4fd6b8" stop-opacity="0.14"/>
      </radialGradient>
    </defs>
    ${rings}
    ${spokes}
    <polygon points="${polyPts}" fill="url(#dlRadFill)" stroke="#b8d94e" stroke-width="2" stroke-linejoin="round"/>
    ${dots}
    ${labels}
  </svg>`;
}

function renderDurationSvg(buckets: readonly DeadlockDurationBucket[]): string {
  const hasAny = buckets.some((b) => b.matches > 0);
  if (!hasAny) {
    return '<div class="empty-mini">Недостаточно матчей с длительностью.</div>';
  }
  const w = 320;
  const h = 158;
  const padTop = 26;
  const chartH = 88;
  const baseY = padTop + chartH;
  const midY = padTop + chartH * 0.5;
  const colW = w / buckets.length;
  const barW = 42;
  const bars = buckets
    .map((b, i) => {
      const cx = colW * i + colW / 2;
      const x = cx - barW / 2;
      const bh = b.matches > 0 ? Math.max(6, (b.winrate / 100) * chartH) : 3;
      const y = baseY - bh;
      const tone = b.matches > 0 ? winrateTone(b.winrate) : 'rgba(255,255,255,0.12)';
      return `<g>
        <rect x="${x.toFixed(1)}" y="${padTop}" width="${barW}" height="${chartH}" rx="8" fill="rgba(255,255,255,0.035)"/>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="8" fill="${tone}" fill-opacity="${b.matches > 0 ? '0.86' : '0.3'}">
          <title>${escape(b.label)} (${escape(b.sublabel)}): ${b.matches > 0 ? `${b.winrate.toFixed(1)}% (${b.wins}–${b.losses})` : 'нет игр'}</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle" class="dur-pct" fill="${b.matches > 0 ? tone : 'rgba(242,238,230,0.34)'}">${b.matches > 0 ? `${Math.round(b.winrate)}%` : '—'}</text>
        <text x="${cx.toFixed(1)}" y="${baseY + 17}" text-anchor="middle" class="dur-lbl">${escape(b.label)}</text>
        <text x="${cx.toFixed(1)}" y="${baseY + 30}" text-anchor="middle" class="dur-sub">${b.matches > 0 ? `${b.wins}–${b.losses}` : '0 игр'}</text>
      </g>`;
    })
    .join('');
  return `<svg class="dur-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Винрейт по длительности матчей">
    <line x1="8" y1="${midY}" x2="${w - 8}" y2="${midY}" stroke="rgba(255,255,255,0.18)" stroke-dasharray="3 4"/>
    <text x="${w - 8}" y="${midY - 4}" text-anchor="end" class="dur-sub">50%</text>
    ${bars}
  </svg>`;
}

function renderDamageMix(mix: DeadlockAdvancedStats['damageMix'], mitPct: number | null, takenPm: number, mitPm: number): string {
  if (mix.total <= 0) {
    return '<div class="empty-mini">Подробная разбивка урона не пришла от API.</div>';
  }
  const items = [
    { label: 'По героям', value: mix.players, color: '#ef6c66' },
    { label: 'Боссы и башни', value: mix.objectives, color: '#f5a623' },
    { label: 'Крипы линии', value: mix.creeps, color: '#b8d94e' },
    { label: 'Нейтралы', value: mix.neutrals, color: '#5eb2ff' },
  ].map((it) => ({ ...it, pct: round1((it.value / mix.total) * 100) }));

  const segs = items
    .filter((it) => it.pct > 0)
    .map(
      (it) =>
        `<span style="width:${it.pct}%;background:${it.color}" title="${escape(it.label)}: ${escape(formatCompact(it.value))} (${it.pct}%)"></span>`,
    )
    .join('');
  const legend = items
    .map(
      (it) => `<div class="mix-row">
        <span class="mix-l"><i style="background:${it.color}"></i>${escape(it.label)}</span>
        <span class="mix-r"><b>${escape(formatCompact(it.value))}</b> <small>${it.pct.toFixed(0)}%</small></span>
      </div>`,
    )
    .join('');

  const tankRow =
    mitPct !== null
      ? `<div class="mix-foot"><span>Получено / поглощено</span><b>${takenPm} / ${mitPm}/м (${mitPct.toFixed(0)}%)</b></div>`
      : '';

  return `<div class="mix-wrap">
    <div class="mix-bar">${segs}</div>
    <div class="mix-list">${legend}</div>
    ${tankRow}
  </div>`;
}

function renderHeroScatterSvg(heroes: readonly DeadlockHeroSummary[]): string {
  const list = heroes.filter((h) => h.matches >= 2);
  if (list.length < 2) return '<div class="empty-mini">Сыграй хотя бы на 2 героях (от 2 матчей) для карты пула.</div>';
  const W = 490;
  const H = 226;
  const pL = 38;
  const pR = 24;
  const pT = 18;
  const pB = 28;
  const cw = W - pL - pR;
  const ch = H - pT - pB;
  const maxG = Math.max(10, ...list.map((h) => h.matches)) * 1.1;
  const sortedG = list.map((h) => h.matches).sort((a, b) => a - b);
  const medG = sortedG[Math.floor(sortedG.length / 2)] ?? 5;
  const xOf = (g: number) => pL + (Math.sqrt(g) / Math.sqrt(maxG)) * cw;
  const yOf = (wr: number) => pT + (1 - clamp((wr - 15) / 75, 0, 1)) * ch;
  const mx = xOf(medG);
  const my = yOf(50);

  const dots = list
    .map((h, i) => {
      const x = xOf(h.matches);
      const y = yOf(h.winrate);
      const r = clamp(4.8 + h.kda * 1.35, 5.5, 11.5);
      const tone = winrateTone(h.winrate);
      const showLbl = i < 6 || h.matches >= medG * 1.4 || Math.abs(h.winrate - 50) >= 16;
      const metaTxt = h.metaDelta !== null ? ` (${h.metaDelta >= 0 ? '+' : ''}${h.metaDelta.toFixed(1)}% к мете)` : '';
      const anchor = x > W - 92 ? 'end' : 'start';
      const lx = anchor === 'end' ? x - r - 4 : x + r + 4;
      return `<g class="sc-pt" data-hero-id="${h.heroId}" data-hero-name="${escape(h.name)}" style="cursor:pointer">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${tone}" fill-opacity="0.72" stroke="#060a14" stroke-width="1.4">
          <title>${escape(h.name)}: ${h.matches} игр · ${h.winrate.toFixed(1)}% WR${metaTxt} · KDA ${h.kda.toFixed(2)}</title>
        </circle>
        ${showLbl ? `<text x="${lx.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="${anchor}" class="sc-lbl">${escape(h.name)}</text>` : ''}
      </g>`;
    })
    .join('');

  return `<svg class="sc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Матрица эффективности пула героев">
    <rect x="${mx.toFixed(1)}" y="${pT}" width="${(pL + cw - mx).toFixed(1)}" height="${(my - pT).toFixed(1)}" fill="rgba(155,224,90,0.055)"/>
    <rect x="${mx.toFixed(1)}" y="${my.toFixed(1)}" width="${(pL + cw - mx).toFixed(1)}" height="${(pT + ch - my).toFixed(1)}" fill="rgba(239,108,102,0.05)"/>
    <line x1="${pL}" y1="${my.toFixed(1)}" x2="${W - pR}" y2="${my.toFixed(1)}" stroke="rgba(255,255,255,0.22)" stroke-dasharray="4 4"/>
    <line x1="${mx.toFixed(1)}" y1="${pT}" x2="${mx.toFixed(1)}" y2="${pT + ch}" stroke="rgba(255,255,255,0.14)" stroke-dasharray="3 4"/>
    <text x="${pL + 6}" y="${pT + 12}" class="sc-q">↗ Скрытые гемы</text>
    <text x="${W - pR - 6}" y="${pT + 12}" text-anchor="end" class="sc-q good">★ Коронные</text>
    <text x="${W - pR - 6}" y="${pT + ch - 6}" text-anchor="end" class="sc-q bad">⚠ Якори пула</text>
    <text x="${pL - 6}" y="${(my + 3).toFixed(1)}" text-anchor="end" class="tr-axis">50%</text>
    <text x="${pL - 6}" y="${(yOf(75) + 3).toFixed(1)}" text-anchor="end" class="tr-axis">75%</text>
    <text x="${pL - 6}" y="${(yOf(25) + 3).toFixed(1)}" text-anchor="end" class="tr-axis">25%</text>
    <text x="${W / 2}" y="${H - 7}" text-anchor="middle" class="tr-axis">матчей сыграно (размер = KDA · клик фильтрует)</text>
    ${dots}
  </svg>`;
}

function renderSocialRows(rows: readonly DeadlockMateSummary[], emptyText: string, mode: 'mate' | 'enemy', selfAccountId: number): string {
  if (rows.length === 0) return `<div class="empty-mini">${escape(emptyText)}</div>`;
  return `<div class="mates">${rows
    .map((m) => {
      const tone = winrateTone(m.winrate);
      const sub = mode === 'mate' ? `${m.matches} вместе · ${m.wins}–${m.losses}` : `${m.matches} против · ${m.wins}–${m.losses}`;
      const duoBtn =
        mode === 'mate'
          ? `<a class="duo-mini" href="/deadlock/duo?a=${selfAccountId}&b=${m.accountId}" title="Подобрать дуо-связки с ${escape(m.name)}">Дуо ✦</a>`
          : '';
      return `<div class="mate">
  <a class="mate-l" href="/deadlock/player/${m.accountId}">${renderHeroAvatar(m.name, m.avatarUrl, 'hic-box sm')}<span style="min-width:0"><b>${escape(m.name)}</b><span class="sub-mono">${sub}</span></span></a>
  <div class="mate-acts">${duoBtn}<span class="mate-r" style="color:${tone}">${m.winrate.toFixed(1)}%<div class="bar"><i style="width:${Math.min(100, m.winrate)}%;--bc:${tone}"></i></div></span></div>
</div>`;
    })
    .join('\n')}</div>`;
}

/** Клиентский скрипт интерактивных графиков, сортировки героев и фильтрации матчей. */
export const STATS_CLIENT_SCRIPT = String.raw`(function () {
  var dataEl = document.getElementById('dlTrendData');
  var svg = document.getElementById('dlTrendSvg');
  var tip = document.getElementById('dlTrendTip');
  var metaEl = document.getElementById('dlTrendMeta');
  var points = [];
  try { points = dataEl ? JSON.parse(dataEl.textContent || '[]') : []; } catch (e) { points = []; }

  var ns = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, text) {
    var node = document.createElementNS(ns, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, String(attrs[k])); });
    if (text != null) node.textContent = String(text);
    return node;
  }

  function fmtDur(s) {
    if (!s) return '—';
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function renderTrend(mode) {
    if (!svg || !points.length) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 620, H = 224, pL = 42, pR = 16, pT = 18, pB = 28;
    var cw = W - pL - pR, ch = H - pT - pB;
    var vals = points.map(function (p) {
      return mode === 'kda' ? p.kda : mode === 'spm' ? p.soulsPerMin : p.cumDelta;
    });
    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    if (mode === 'cum') { minV = Math.min(minV, -1); maxV = Math.max(maxV, 1); }
    else { minV = Math.max(0, minV * 0.84); maxV = Math.max(maxV * 1.12, mode === 'kda' ? 3 : 900); }
    if (maxV - minV < 0.01) { maxV += 1; minV -= 1; }
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    var refVal = mode === 'cum' ? 0 : avg;
    var xOf = function (i) { return points.length === 1 ? pL + cw / 2 : pL + (i / (points.length - 1)) * cw; };
    var yOf = function (v) { return pT + (1 - (v - minV) / (maxV - minV)) * ch; };

    var accent = mode === 'kda' ? '#6ee0c4' : mode === 'spm' ? '#f5b942' : '#b8d94e';
    var defs = el('defs');
    var grad = el('linearGradient', { id: 'dlAreaG', x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(el('stop', { offset: '0%', 'stop-color': accent, 'stop-opacity': '0.38' }));
    grad.appendChild(el('stop', { offset: '100%', 'stop-color': accent, 'stop-opacity': '0.01' }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    for (var g = 0; g <= 3; g++) {
      var gv = minV + ((maxV - minV) * g) / 3;
      var gy = yOf(gv);
      svg.appendChild(el('line', { x1: pL, y1: gy.toFixed(1), x2: W - pR, y2: gy.toFixed(1), stroke: 'rgba(255,255,255,0.065)' }));
      var lbl = mode === 'cum' ? (gv > 0 ? '+' : '') + Math.round(gv) : mode === 'kda' ? gv.toFixed(1) : String(Math.round(gv));
      svg.appendChild(el('text', { x: pL - 7, y: (gy + 3.5).toFixed(1), 'text-anchor': 'end', class: 'tr-axis' }, lbl));
    }

    var ry = yOf(refVal);
    svg.appendChild(el('line', { x1: pL, y1: ry.toFixed(1), x2: W - pR, y2: ry.toFixed(1), stroke: 'rgba(255,255,255,0.24)', 'stroke-dasharray': '4 4' }));

    var lineD = '', areaD = '';
    points.forEach(function (p, i) {
      var x = xOf(i), y = yOf(vals[i]);
      lineD += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
    });
    var baseY = mode === 'cum' ? yOf(0) : pT + ch;
    areaD = lineD + ' L' + xOf(points.length - 1).toFixed(1) + ' ' + baseY.toFixed(1) + ' L' + xOf(0).toFixed(1) + ' ' + baseY.toFixed(1) + ' Z';
    svg.appendChild(el('path', { d: areaD, fill: 'url(#dlAreaG)' }));
    svg.appendChild(el('path', { d: lineD, fill: 'none', stroke: accent, 'stroke-width': '2.2', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));

    var cross = el('line', { x1: 0, y1: pT, x2: 0, y2: pT + ch, stroke: 'rgba(255,255,255,0.28)', 'stroke-dasharray': '2 3', visibility: 'hidden' });
    svg.appendChild(cross);

    var stepW = points.length > 1 ? cw / (points.length - 1) : cw;
    points.forEach(function (p, i) {
      var x = xOf(i), y = yOf(vals[i]);
      var col = p.win === true ? '#9be05a' : p.win === false ? '#ef6c66' : '#a8b0c0';
      var dot = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: '3.7', fill: col, stroke: '#070b14', 'stroke-width': '1.4' });
      svg.appendChild(dot);
      var hit = el('rect', { x: (x - stepW / 2).toFixed(1), y: pT, width: Math.max(10, stepW).toFixed(1), height: ch, fill: 'transparent', style: 'cursor:crosshair' });
      hit.addEventListener('pointerenter', function () {
        dot.setAttribute('r', '5.8');
        cross.setAttribute('x1', x.toFixed(1));
        cross.setAttribute('x2', x.toFixed(1));
        cross.setAttribute('visibility', 'visible');
        if (!tip) return;
        tip.textContent = '';
        var b = document.createElement('b');
        b.textContent = p.heroName + ' · ' + (p.win === true ? 'WIN' : p.win === false ? 'LOSS' : '—');
        b.style.color = col;
        var s1 = document.createElement('span');
        s1.textContent = p.kills + '/' + p.deaths + '/' + p.assists + ' (KDA ' + p.kda.toFixed(2) + ') · ' + p.soulsPerMin + ' душ/м';
        var s2 = document.createElement('small');
        var dTxt = (p.cumDelta > 0 ? '+' : '') + p.cumDelta;
        s2.textContent = 'Баланс ' + dTxt + ' · ' + fmtDur(p.durationSec) + ' · ' + p.dateLabel;
        tip.appendChild(b);
        tip.appendChild(s1);
        tip.appendChild(s2);
        tip.style.left = Math.max(10, Math.min(72, (x / W) * 100 - 12)) + '%';
        tip.classList.add('on');
      });
      hit.addEventListener('pointerleave', function () {
        dot.setAttribute('r', '3.7');
        cross.setAttribute('visibility', 'hidden');
        if (tip) tip.classList.remove('on');
      });
      svg.appendChild(hit);
    });

    svg.appendChild(el('text', { x: pL, y: H - 8, class: 'tr-axis' }, points[0].dateLabel.split(' ')[0] || 'старые'));
    svg.appendChild(el('text', { x: W - pR, y: H - 8, 'text-anchor': 'end', class: 'tr-axis' }, 'последний · ' + (points[points.length - 1].dateLabel.split(' ')[0] || '')));
    if (metaEl) {
      if (mode === 'cum') {
        var last = points[points.length - 1].cumDelta;
        metaEl.textContent = 'Чистый баланс за ' + points.length + ' игр: ' + (last > 0 ? '+' : '') + last;
      } else if (mode === 'kda') {
        metaEl.textContent = 'Средний KDA за ' + points.length + ' игр: ' + avg.toFixed(2);
      } else {
        metaEl.textContent = 'Средние души/мин за ' + points.length + ' игр: ' + Math.round(avg);
      }
    }
  }

  document.querySelectorAll('[data-trend]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-trend]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      renderTrend(btn.getAttribute('data-trend') || 'cum');
    });
  });
  if (points.length) renderTrend('cum');

  // Переключение вкладок Тиммейты / Соперники.
  document.querySelectorAll('[data-social-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-social-tab');
      document.querySelectorAll('[data-social-tab]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.querySelectorAll('[data-social-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-social-pane') !== key; });
    });
  });

  // Сортировка таблицы героев.
  var heroBody = document.getElementById('dlHeroBody');
  document.querySelectorAll('[data-hsort]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!heroBody) return;
      var key = btn.getAttribute('data-hsort') || 'matches';
      document.querySelectorAll('[data-hsort]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      var rows = Array.prototype.slice.call(heroBody.querySelectorAll('tr[data-hero-id]'));
      rows.sort(function (a, b) {
        var av = parseFloat(a.getAttribute('data-' + key) || '-1');
        var bv = parseFloat(b.getAttribute('data-' + key) || '-1');
        return bv - av;
      });
      rows.forEach(function (r) { heroBody.appendChild(r); });
    });
  });

  // Фильтрация истории матчей по итогу и по герою.
  var matchBody = document.getElementById('dlMatchBody');
  var heroPill = document.getElementById('dlHeroFilterPill');
  var heroPillName = document.getElementById('dlHeroFilterName');
  var matchCountEl = document.getElementById('dlMatchCount');
  var filterRes = 'all';
  var filterHero = '';

  function applyMatchFilter() {
    if (!matchBody) return;
    var rows = Array.prototype.slice.call(matchBody.querySelectorAll('tr[data-hero-id]'));
    var shown = 0;
    rows.forEach(function (r) {
      var okRes = filterRes === 'all' || r.getAttribute('data-res') === filterRes;
      var okHero = !filterHero || r.getAttribute('data-hero-id') === filterHero;
      r.hidden = !(okRes && okHero);
      if (!r.hidden) shown += 1;
    });
    if (matchCountEl) matchCountEl.textContent = shown + ' из ' + rows.length;
    document.querySelectorAll('#dlHeroBody tr[data-hero-id], .main-card[data-hero-id]').forEach(function (elRow) {
      elRow.classList.toggle('selected', Boolean(filterHero && elRow.getAttribute('data-hero-id') === filterHero));
    });
  }

  document.querySelectorAll('[data-mfilter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterRes = btn.getAttribute('data-mfilter') || 'all';
      document.querySelectorAll('[data-mfilter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      applyMatchFilter();
    });
  });

  function toggleHeroFilter(hid, hname, shouldScroll) {
    if (filterHero === hid) {
      filterHero = '';
      if (heroPill) heroPill.hidden = true;
    } else {
      filterHero = hid;
      if (heroPillName) heroPillName.textContent = hname;
      if (heroPill) heroPill.hidden = false;
      if (shouldScroll) {
        var sec = document.getElementById('dlMatchesSec');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    applyMatchFilter();
  }

  document.querySelectorAll('#dlHeroBody tr[data-hero-id]').forEach(function (row) {
    row.addEventListener('click', function () {
      toggleHeroFilter(row.getAttribute('data-hero-id') || '', row.getAttribute('data-hero-name') || '', false);
    });
  });
  document.querySelectorAll('.main-card[data-hero-id], .pool-chip[data-hero-id], .sc-pt[data-hero-id]').forEach(function (cardBtn) {
    cardBtn.addEventListener('click', function () {
      toggleHeroFilter(cardBtn.getAttribute('data-hero-id') || '', cardBtn.getAttribute('data-hero-name') || '', true);
    });
  });

  // Матрица прайм-тайма (7 дней × 6 окон по 4 ч) в локальном часовом поясе браузера.
  var primeDataEl = document.getElementById('dlPrimeData');
  var primeGrid = document.getElementById('dlPrimeGrid');
  var primeNote = document.getElementById('dlPrimeNote');
  var primeTz = document.getElementById('dlPrimeTz');
  if (primeDataEl && primeGrid) {
    var samples = [];
    try { samples = JSON.parse(primeDataEl.textContent || '[]'); } catch (e) { samples = []; }
    if (samples.length) {
      var days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
      var slots = ['00–04', '04–08', '08–12', '12–16', '16–20', '20–00'];
      var grid = [];
      for (var d = 0; d < 7; d++) {
        grid[d] = [];
        for (var s = 0; s < 6; s++) grid[d][s] = { w: 0, n: 0 };
      }
      samples.forEach(function (pair) {
        var dt = new Date(pair[0] * 1000);
        var di = (dt.getDay() + 6) % 7;
        var si = Math.floor(dt.getHours() / 4);
        grid[di][si].n += 1;
        if (pair[1] === 1) grid[di][si].w += 1;
      });
      var head = document.createElement('span');
      head.className = 'pm-hd';
      primeGrid.appendChild(head);
      slots.forEach(function (sl) {
        var c = document.createElement('span');
        c.className = 'pm-hd';
        c.textContent = sl;
        primeGrid.appendChild(c);
      });
      var best = null, worst = null;
      for (var di2 = 0; di2 < 7; di2++) {
        var dl = document.createElement('span');
        dl.className = 'pm-dy';
        dl.textContent = days[di2];
        primeGrid.appendChild(dl);
        for (var si2 = 0; si2 < 6; si2++) {
          var cell = grid[di2][si2];
          var box = document.createElement('span');
          box.className = 'pm-c';
          if (cell.n > 0) {
            var wr = (cell.w / cell.n) * 100;
            var alpha = Math.min(0.86, 0.22 + cell.n * 0.09).toFixed(2);
            box.style.background = wr >= 55
              ? 'rgba(155,224,90,' + alpha + ')'
              : wr <= 45
                ? 'rgba(239,108,102,' + alpha + ')'
                : 'rgba(232,190,90,' + alpha + ')';
            box.textContent = cell.n >= 2 ? Math.round(wr) + '%' : String(cell.n);
            box.title = days[di2] + ' ' + slots[si2] + ' · ' + wr.toFixed(0) + '% (' + cell.w + '–' + (cell.n - cell.w) + ')';
            if (cell.n >= 3) {
              var cand = { lbl: days[di2] + ' ' + slots[si2], wr: wr, w: cell.w, l: cell.n - cell.w, n: cell.n };
              if (!best || cand.wr > best.wr || (cand.wr === best.wr && cand.n > best.n)) best = cand;
              if (!worst || cand.wr < worst.wr || (cand.wr === worst.wr && cand.n > worst.n)) worst = cand;
            }
          }
          primeGrid.appendChild(box);
        }
      }
      if (primeTz) {
        try { primeTz.textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || 'локальное время'; } catch (e) {}
      }
      if (primeNote) {
        var parts = [];
        if (best) parts.push('Лучшее окно: ' + best.lbl + ' — ' + best.wr.toFixed(0) + '% (' + best.w + '–' + best.l + ')');
        if (worst && (!best || worst.lbl !== best.lbl)) parts.push('Слабое: ' + worst.lbl + ' — ' + worst.wr.toFixed(0) + '% (' + worst.w + '–' + worst.l + ')');
        primeNote.textContent = parts.length ? parts.join('  ·  ') : 'Нужно от 3 матчей в одном окне, чтобы выделить прайм-тайм.';
      }
    }
  }

  // Копирование краткой карточки-сводки для Discord.
  var copyBtn = document.getElementById('dlCopyDiscord');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var txt = (copyBtn.getAttribute('data-copy') || '') + '\n' + location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          var prev = copyBtn.textContent;
          copyBtn.textContent = '✓ Скопировано';
          setTimeout(function () { copyBtn.textContent = prev; }, 2200);
        }).catch(function () {});
      }
    });
  }
  if (heroPill) {
    heroPill.addEventListener('click', function () {
      filterHero = '';
      heroPill.hidden = true;
      applyMatchFilter();
    });
  }
})();`;

const STATS_STYLE = `
:root {
  --bg: #03060f;
  --ink: #f6f3eb;
  --muted: rgba(242, 238, 230, 0.65);
  --faint: rgba(242, 238, 230, 0.38);
  --line: rgba(255, 255, 255, 0.1);
  --line-hi: rgba(255, 255, 255, 0.24);
  --card: rgba(8, 13, 24, 0.76);
  --card-hi: rgba(12, 18, 32, 0.88);
  --accent: #b8d94e;
  --win: #9be05a;
  --loss: #ef6c66;
  --amber: #f5a623;
  --sapphire: #5eb2ff;
  --display: 'Unbounded', 'Segoe UI', system-ui, sans-serif;
  --sans: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; min-height: 100vh; color: var(--ink);
  background:
    radial-gradient(64% 50% at 14% 0%, rgba(154, 198, 62, 0.17), transparent 64%),
    radial-gradient(50% 42% at 88% 8%, rgba(62, 132, 198, 0.16), transparent 62%),
    #03060f;
  font: 400 14px/1.52 var(--sans); -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; cursor: pointer; background: none; border: 0; padding: 0; }
.ambient-gl { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; display: block; }
.topbar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 0.9rem; flex-wrap: wrap;
  padding: 14px clamp(16px, 3.4vw, 44px);
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.95) 58%, transparent);
  backdrop-filter: blur(16px);
}
.nav-row { display: flex; align-items: center; gap: 0.48rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.38rem;
  padding: 0.4rem 0.82rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(9, 14, 25, 0.72);
  font-family: var(--mono); font-size: 0.63rem; letter-spacing: 0.08em; color: var(--muted);
  transition: color 0.2s, border-color 0.2s, background-color 0.2s;
}
.chip:hover { color: var(--ink); border-color: var(--accent); }
.chip.hi { background: var(--accent); color: #090c12; border-color: transparent; font-weight: 600; }

.wrap { position: relative; z-index: 5; max-width: 1320px; margin: 0 auto; padding: 10px clamp(14px, 3.2vw, 40px) 84px; }
.eyebrow {
  margin: 0 0 0.45rem; display: inline-flex; align-items: center; gap: 0.55rem;
  font-family: var(--mono); font-size: 0.61rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--accent);
}
.eyebrow::before { content: ''; width: 18px; height: 1px; background: var(--accent); }
h1 { margin: 0; font-family: var(--display); font-weight: 600; font-size: clamp(1.55rem, 3.3vw, 2.55rem); letter-spacing: -0.04em; line-height: 1.04; }
h2 { margin: 0; font-family: var(--display); font-weight: 600; font-size: 0.9rem; letter-spacing: -0.02em; }

.search-bar { margin: 1.15rem 0 1.65rem; display: flex; gap: 0.58rem; flex-wrap: wrap; }
.search-bar input {
  flex: 1 1 320px; padding: 0.76rem 1.18rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--card); color: var(--ink);
  font: inherit; font-size: 0.9rem; backdrop-filter: blur(18px);
}
.search-bar input:focus { outline: none; border-color: var(--accent); }
.search-bar button {
  padding: 0.76rem 1.45rem; border-radius: 999px; border: 0;
  background: var(--ink); color: #080c14; font-weight: 600; font-size: 0.82rem;
  transition: transform 0.2s, filter 0.2s;
}
.search-bar button:hover { transform: translateY(-1px); filter: brightness(1.06); }
.search-help { margin: -1.15rem 0 1.5rem; font-family: var(--mono); font-size: 0.61rem; letter-spacing: 0.06em; color: var(--faint); }

.notice {
  padding: 0.9rem 1.15rem; border-radius: 14px; margin-bottom: 1.15rem;
  border: 1px solid rgba(235, 168, 76, 0.38); background: rgba(42, 29, 12, 0.45);
  color: #f6dfb8; font-size: 0.84rem;
}
.notice.err { border-color: rgba(239, 108, 102, 0.45); background: rgba(54, 16, 18, 0.52); color: #ffd4d2; }

.hits { display: grid; grid-template-columns: repeat(auto-fill, minmax(265px, 1fr)); gap: 0.8rem; }
.hit {
  display: flex; align-items: center; gap: 0.85rem; padding: 0.84rem 1rem; border-radius: 16px;
  border: 1px solid var(--line); background: var(--card); backdrop-filter: blur(16px);
  transition: border-color 0.2s, transform 0.2s;
}
.hit:hover { border-color: var(--accent); transform: translateY(-2px); }
.av { width: 46px; height: 46px; border-radius: 12px; object-fit: cover; flex-shrink: 0; background: rgba(255,255,255,0.06); border: 1px solid var(--line); }
.hit-meta { min-width: 0; }
.hit-meta b { display: block; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hit-meta span { display: block; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); margin-top: 0.14rem; }

/* ── Шапка профиля с фоновым артом мейна ─────────────────────────────────────────── */
.hero-card {
  position: relative; overflow: hidden;
  display: flex; align-items: center; justify-content: space-between; gap: 1.4rem; flex-wrap: wrap;
  padding: clamp(20px, 2.8vw, 30px); border-radius: 24px;
  border: 1px solid var(--line-hi); background: var(--card-hi); backdrop-filter: blur(22px);
}
.hc-bg {
  position: absolute; inset: 0; pointer-events: none; z-index: 0;
  background-size: cover; background-position: 80% 18%; opacity: 0.14;
  mask-image: linear-gradient(95deg, transparent 15%, #000 88%);
  -webkit-mask-image: linear-gradient(95deg, transparent 15%, #000 88%);
  filter: saturate(1.15);
}
.hc-left, .hc-right { position: relative; z-index: 1; display: flex; align-items: center; gap: 1.1rem; flex-wrap: wrap; min-width: 0; }
.hc-av {
  width: 84px; height: 84px; border-radius: 20px; object-fit: cover; flex-shrink: 0;
  border: 1px solid var(--line-hi); background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 14px 36px -14px rgba(0, 0, 0, 0.9);
}
.hc-sub { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; margin-top: 0.4rem; font-family: var(--mono); font-size: 0.64rem; color: var(--muted); }
.hc-sub a { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.form-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.68rem; }
.form-dots { display: inline-flex; gap: 3.5px; }
.fdot {
  width: 20px; height: 20px; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center;
  font-family: var(--mono); font-size: 0.56rem; font-weight: 600;
}
.fdot.w { background: rgba(155, 224, 90, 0.2); color: var(--win); border: 1px solid rgba(155, 224, 90, 0.45); }
.fdot.l { background: rgba(239, 108, 102, 0.18); color: var(--loss); border: 1px solid rgba(239, 108, 102, 0.4); }
.fdot.u { background: rgba(255, 255, 255, 0.08); color: var(--muted); }
.streak-pill {
  padding: 0.18rem 0.58rem; border-radius: 999px; font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.06em;
  border: 1px solid var(--line); background: rgba(255,255,255,0.05); color: var(--muted);
}
.streak-pill.w { border-color: rgba(155, 224, 90, 0.5); color: var(--win); background: rgba(155, 224, 90, 0.12); }
.streak-pill.l { border-color: rgba(239, 108, 102, 0.5); color: var(--loss); background: rgba(239, 108, 102, 0.12); }

.rank-box, .impact-box {
  display: inline-flex; align-items: center; gap: 0.78rem;
  padding: 0.68rem 1.05rem; border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--rc, #b8d94e) 48%, transparent);
  background: color-mix(in srgb, var(--rc, #b8d94e) 9%, rgba(5, 9, 17, 0.84));
}
.rank-box img { width: 48px; height: 48px; object-fit: contain; }
.rank-box img.broken { display: none; }
.rank-box b, .impact-box b { display: block; font-family: var(--display); font-size: 0.94rem; color: var(--rc, #b8d94e); }
.rank-box span, .impact-box span { display: block; font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }

.ring-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.ring-in { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
.ring-grade { font-family: var(--display); font-size: 0.96rem; font-weight: 700; }
.ring-sub { font-family: var(--mono); font-size: 0.52rem; color: var(--muted); margin-top: 2px; }

/* ── Срезы винрейта по периодам ──────────────────────────────────────────────────── */
.period-strip {
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.65rem; margin-top: 0.85rem;
}
.p-card {
  padding: 0.76rem 0.95rem; border-radius: 15px;
  border: 1px solid var(--line); background: var(--card); backdrop-filter: blur(14px);
}
.p-card.primary { border-color: rgba(184, 217, 78, 0.4); background: linear-gradient(135deg, rgba(184, 217, 78, 0.09), rgba(8, 13, 24, 0.84)); }
.p-top { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; }
.p-lbl { font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }
.p-delta { font-family: var(--mono); font-size: 0.58rem; font-weight: 600; }
.p-delta.up { color: var(--win); }
.p-delta.dn { color: var(--loss); }
.p-mid { display: flex; align-items: baseline; justify-content: space-between; margin-top: 0.24rem; gap: 0.4rem; }
.p-mid b { font-family: var(--display); font-size: 1.08rem; letter-spacing: -0.02em; }
.p-mid span { font-family: var(--mono); font-size: 0.64rem; color: var(--muted); }
.p-foot { margin-top: 0.16rem; font-family: var(--mono); font-size: 0.59rem; color: var(--faint); }

/* ── Топ-3 сигнатурных героя ─────────────────────────────────────────────────────── */
.mains-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.8rem; margin-top: 0.85rem; }
.main-card {
  position: relative; overflow: hidden; text-align: left; width: 100%;
  display: flex; align-items: center; justify-content: space-between; gap: 0.9rem;
  padding: 0.9rem 1.08rem; border-radius: 18px;
  border: 1px solid var(--line); background: var(--card); backdrop-filter: blur(16px);
  transition: border-color 0.22s, transform 0.22s;
}
.main-card:hover, .main-card.selected { border-color: var(--mc, var(--accent)); transform: translateY(-2px); }
.main-card.selected { box-shadow: 0 0 0 1px var(--mc, var(--accent)) inset; }
.main-bg {
  position: absolute; inset: 0; background-size: cover; background-position: center 20%; opacity: 0.16; pointer-events: none;
  mask-image: linear-gradient(90deg, transparent 5%, #000 95%);
  -webkit-mask-image: linear-gradient(90deg, transparent 5%, #000 95%);
}
.main-l { position: relative; z-index: 1; display: flex; align-items: center; gap: 0.78rem; min-width: 0; }
.main-rank { font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.14em; color: var(--mc, var(--accent)); text-transform: uppercase; }
.main-l b { display: block; font-family: var(--display); font-size: 0.94rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.main-meta { display: block; font-family: var(--mono); font-size: 0.62rem; color: var(--muted); margin-top: 0.12rem; }
.main-r { position: relative; z-index: 1; }

/* ── Сетка KPI ───────────────────────────────────────────────────────────────────── */
.kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.8rem; margin-top: 0.85rem; }
.kpi {
  padding: 1rem 1.18rem; border-radius: 18px;
  border: 1px solid var(--line); background: var(--card); backdrop-filter: blur(18px);
}
.kpi-flex { display: flex; align-items: center; justify-content: space-between; gap: 0.9rem; }
.kpi span.klbl { display: block; font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.16em; text-transform: uppercase; color: var(--faint); }
.kpi b.kval { display: block; margin-top: 0.24rem; font-family: var(--display); font-size: 1.42rem; letter-spacing: -0.03em; }
.kpi small { display: block; margin-top: 0.2rem; font-family: var(--mono); font-size: 0.63rem; color: var(--muted); }
.bar { margin-top: 0.42rem; height: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: 999px; background: var(--bc, var(--accent)); }

/* ── Панели визуализаций ─────────────────────────────────────────────────────────── */
.panel {
  border-radius: 20px; border: 1px solid var(--line); background: var(--card);
  backdrop-filter: blur(18px); overflow: hidden;
}
.panel-head {
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  padding: 0.88rem 1.18rem; border-bottom: 1px solid var(--line);
}
.panel-head .ph-sub { font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.seg { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 999px; border: 1px solid var(--line); background: rgba(4, 7, 14, 0.62); }
.seg button {
  padding: 0.24rem 0.62rem; border-radius: 999px; font-family: var(--mono); font-size: 0.58rem;
  letter-spacing: 0.06em; color: var(--muted); transition: background-color 0.2s, color 0.2s;
}
.seg button:hover { color: var(--ink); }
.seg button.active { background: var(--ink); color: #080c14; font-weight: 600; }

.viz-row-1 { display: grid; grid-template-columns: 1fr 1.68fr; gap: 0.9rem; margin-top: 1rem; }
.viz-row-2 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.9rem; margin-top: 0.9rem; }
.radar-body { padding: 0.6rem 0.85rem 1rem; display: flex; flex-direction: column; align-items: center; }
.radar-svg { width: 100%; max-width: 380px; height: auto; display: block; overflow: visible; }
.rad-lbl { fill: #f6f3eb; font-family: var(--mono); font-size: 9px; letter-spacing: 0.08em; text-transform: uppercase; }
.rad-val { fill: rgba(242, 238, 230, 0.54); font-family: var(--mono); font-size: 8px; }
.arch-cap { font-family: var(--mono); font-size: 0.61rem; color: var(--muted); text-align: center; margin-top: 0.15rem; }

.trend-body { position: relative; padding: 0.7rem 1rem 0.85rem; }
.trend-svg { width: 100%; height: auto; display: block; }
.tr-axis { fill: rgba(242, 238, 230, 0.42); font-family: var(--mono); font-size: 9.5px; }
.trend-tip {
  position: absolute; top: 14px; left: 16%; pointer-events: none; opacity: 0;
  padding: 0.52rem 0.76rem; border-radius: 12px; min-width: 175px;
  background: rgba(5, 9, 18, 0.94); border: 1px solid var(--line-hi);
  backdrop-filter: blur(14px); box-shadow: 0 16px 38px rgba(0, 0, 0, 0.7);
  transition: opacity 0.14s ease;
}
.trend-tip.on { opacity: 1; }
.trend-tip b { display: block; font-family: var(--display); font-size: 0.7rem; }
.trend-tip span { display: block; font-family: var(--mono); font-size: 0.62rem; color: var(--ink); margin-top: 2px; }
.trend-tip small { display: block; font-family: var(--mono); font-size: 0.56rem; color: var(--muted); margin-top: 2px; }
.trend-meta { margin-top: 0.35rem; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); }

/* ── Стороны, длительность, урон, теплокарта ─────────────────────────────────────── */
.sides-body { padding: 1rem 1.18rem; display: grid; gap: 0.9rem; }
.side-item b { font-family: var(--display); font-size: 0.84rem; }
.side-top { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; margin-bottom: 0.32rem; }
.side-top span { font-family: var(--mono); font-size: 0.64rem; color: var(--muted); }
.side-bar { height: 8px; border-radius: 999px; background: rgba(255,255,255,0.07); overflow: hidden; }
.side-bar i { display: block; height: 100%; border-radius: 999px; }
.side-bar.amber i { background: linear-gradient(90deg, #c97a16, #f7bf4f); }
.side-bar.sapphire i { background: linear-gradient(90deg, #2d76c4, #7cc7ff); }
.side-dot { display: inline-block; width: 7px; height: 7px; border-radius: 2px; margin-right: 5px; vertical-align: middle; }
.side-dot.a { background: var(--amber); box-shadow: 0 0 8px rgba(245, 166, 35, 0.6); }
.side-dot.b { background: var(--sapphire); box-shadow: 0 0 8px rgba(94, 178, 255, 0.6); }

.dur-body { padding: 0.7rem 0.9rem 0.8rem; }
.dur-svg { width: 100%; height: auto; display: block; }
.dur-pct { font-family: var(--mono); font-size: 10.5px; font-weight: 600; }
.dur-lbl { fill: #f6f3eb; font-family: var(--mono); font-size: 9.5px; }
.dur-sub { fill: rgba(242, 238, 230, 0.44); font-family: var(--mono); font-size: 8.5px; }

.mix-wrap { padding: 1rem 1.18rem; display: grid; gap: 0.78rem; }
.mix-bar { display: flex; height: 11px; border-radius: 999px; overflow: hidden; gap: 2px; background: rgba(255,255,255,0.05); }
.mix-bar span { display: block; height: 100%; border-radius: 3px; }
.mix-list { display: grid; gap: 0.42rem; }
.mix-row { display: flex; align-items: center; justify-content: space-between; font-size: 0.79rem; }
.mix-l { display: inline-flex; align-items: center; gap: 0.48rem; color: var(--muted); }
.mix-l i { width: 8px; height: 8px; border-radius: 3px; flex-shrink: 0; }
.mix-r { font-family: var(--mono); font-size: 0.72rem; }
.mix-r small { color: var(--faint); margin-left: 3px; }
.mix-foot {
  padding-top: 0.58rem; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; font-family: var(--mono); font-size: 0.62rem; color: var(--muted);
}
.mix-foot b { color: var(--ink); font-weight: 500; }

.heat-panel { margin-top: 0.9rem; }
.heat-body { padding: 0.88rem 1.18rem 1rem; overflow-x: auto; }
.heat-grid { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 13px); gap: 4px; width: max-content; min-width: 100%; justify-content: space-between; }
.hcell-day { width: 13px; height: 13px; border-radius: 3.5px; background: rgba(255, 255, 255, 0.055); border: 1px solid rgba(255, 255, 255, 0.04); }
.hcell-day.w1 { background: rgba(155, 224, 90, 0.28); }
.hcell-day.w2 { background: rgba(155, 224, 90, 0.56); }
.hcell-day.w3 { background: rgba(184, 217, 78, 0.92); box-shadow: 0 0 8px rgba(184, 217, 78, 0.35); }
.hcell-day.m1 { background: rgba(232, 190, 90, 0.38); }
.hcell-day.m2 { background: rgba(232, 190, 90, 0.72); }
.hcell-day.l1 { background: rgba(239, 108, 102, 0.28); }
.hcell-day.l2 { background: rgba(239, 108, 102, 0.58); }
.hcell-day.l3 { background: rgba(239, 108, 102, 0.88); }
.heat-legend { display: flex; align-items: center; gap: 0.45rem; font-family: var(--mono); font-size: 0.57rem; color: var(--faint); }
.heat-legend i { width: 10px; height: 10px; border-radius: 2.5px; display: inline-block; }

.ban-strip { margin-top: 0.9rem; padding: 0.78rem 1.15rem; display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; flex-wrap: wrap; }
.ban-pills { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.ban-pill {
  display: inline-flex; align-items: center; gap: 0.42rem; padding: 0.28rem 0.62rem 0.28rem 0.34rem;
  border-radius: 999px; border: 1px solid rgba(239,108,102,0.38); background: rgba(239,108,102,0.09);
  font-family: var(--mono); font-size: 0.6rem; color: #ffd4d1;
}
.ban-pill small { color: rgba(255,212,209,0.68); font-size: 0.54rem; }
.viz-row-adv { display: grid; grid-template-columns: 1fr 1.25fr; gap: 0.9rem; margin-top: 0.9rem; }
.prime-body { padding: 0.8rem 1.08rem 0.95rem; }
.prime-grid { display: grid; grid-template-columns: 28px repeat(6, minmax(0, 1fr)); gap: 4px; align-items: center; }
.pm-hd, .pm-dy { font-family: var(--mono); font-size: 0.56rem; color: var(--faint); text-align: center; }
.pm-dy { text-align: left; }
.pm-c {
  height: 24px; border-radius: 6px; background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.04);
  display: flex; align-items: center; justify-content: center; font-family: var(--mono); font-size: 0.56rem; color: #060a14; font-weight: 700;
}
.prime-note { margin-top: 0.55rem; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }
.sc-body { padding: 0.65rem 0.95rem 0.85rem; }
.sc-svg { width: 100%; height: auto; display: block; overflow: visible; }
.sc-lbl { fill: rgba(246,243,235,0.88); font-family: var(--mono); font-size: 8.5px; pointer-events: none; }
.sc-q { fill: rgba(242,238,230,0.3); font-family: var(--mono); font-size: 8px; text-transform: uppercase; letter-spacing: 0.08em; }
.sc-q.good { fill: rgba(155,224,90,0.52); }
.sc-q.bad { fill: rgba(239,108,102,0.52); }
.meta-d { display: block; font-family: var(--mono); font-size: 0.55rem; margin-top: 2px; }
.meta-d.up { color: var(--win); }
.meta-d.dn { color: var(--loss); }
.mate-acts { display: inline-flex; align-items: center; gap: 0.5rem; flex-shrink: 0; }
.mate-l:hover b, .m-link:hover b { color: var(--accent); text-decoration: underline; }
.duo-mini {
  padding: 0.2rem 0.48rem; border-radius: 999px; font-family: var(--mono); font-size: 0.54rem;
  border: 1px solid rgba(184,217,78,0.36); color: #d8f182; background: rgba(184,217,78,0.08);
  transition: background-color 0.16s, border-color 0.16s;
}
.duo-mini:hover { background: rgba(184,217,78,0.2); border-color: var(--accent); }

/* ── Таблицы героев, тиммейтов и матчей ──────────────────────────────────────────── */
.grid-2 { display: grid; grid-template-columns: 1.75fr 1fr; gap: 0.9rem; margin-top: 0.95rem; align-items: start; }
.scroll-x { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
th {
  text-align: left; padding: 0.6rem 0.78rem; font-family: var(--mono); font-size: 0.56rem;
  letter-spacing: 0.13em; text-transform: uppercase; color: var(--faint);
  border-bottom: 1px solid var(--line); font-weight: 500;
}
td { padding: 0.62rem 0.78rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); white-space: nowrap; }
tr:last-child td { border-bottom: 0; }
#dlHeroBody tr[data-hero-id] { cursor: pointer; transition: background-color 0.15s; }
#dlHeroBody tr[data-hero-id]:hover { background: rgba(255, 255, 255, 0.04); }
#dlHeroBody tr.selected { background: rgba(184, 217, 78, 0.12); }
.num { text-align: right; font-variant-numeric: tabular-nums; font-family: var(--mono); font-size: 0.75rem; }
.hcell { display: inline-flex; align-items: center; gap: 0.58rem; }
.hic-box {
  position: relative; width: 34px; height: 34px; border-radius: 9px; overflow: hidden; flex-shrink: 0;
  background: linear-gradient(135deg, rgba(184, 217, 78, 0.18), rgba(20, 28, 46, 0.92));
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: inline-flex; align-items: center; justify-content: center;
}
.hic-box.lg { width: 46px; height: 46px; border-radius: 12px; }
.hic-box.sm { width: 32px; height: 32px; border-radius: 8px; }
.hic-box i { font-style: normal; font-family: var(--display); font-size: 0.62rem; color: rgba(246, 243, 235, 0.65); }
.hic-box img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.hic-box img.broken { display: none; }
.wr-cell { min-width: 78px; }
.mvp-tag { font-family: var(--mono); font-size: 0.68rem; color: #f4cf6a; }
.badge-res {
  display: inline-block; padding: 0.16rem 0.5rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.56rem; font-weight: 600; letter-spacing: 0.1em;
}
.badge-res.w { background: rgba(155, 224, 90, 0.16); color: var(--win); }
.badge-res.l { background: rgba(239, 108, 102, 0.16); color: var(--loss); }
.badge-res.u { background: rgba(255, 255, 255, 0.08); color: var(--muted); }
.sub-mono { display: block; font-family: var(--mono); font-size: 0.59rem; color: var(--faint); }
.delta-p { color: var(--win); font-family: var(--mono); font-size: 0.63rem; margin-left: 4px; }
.delta-n { color: var(--loss); font-family: var(--mono); font-size: 0.63rem; margin-left: 4px; }
.filter-tag {
  display: inline-flex; align-items: center; gap: 0.36rem;
  padding: 0.24rem 0.66rem; border-radius: 999px;
  border: 1px solid rgba(184, 217, 78, 0.55); background: rgba(184, 217, 78, 0.15);
  color: #e4f79c; font-family: var(--mono); font-size: 0.59rem;
}
.filter-tag[hidden] { display: none; }

.mates { padding: 0.45rem; display: grid; gap: 0.3rem; }
.mate {
  display: flex; align-items: center; justify-content: space-between; gap: 0.72rem;
  padding: 0.54rem 0.68rem; border-radius: 12px; transition: background-color 0.18s;
}
.mate:hover { background: rgba(255, 255, 255, 0.05); }
.mate-l { display: flex; align-items: center; gap: 0.62rem; min-width: 0; }
.mate-l b { display: block; font-size: 0.82rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mate-r { text-align: right; min-width: 68px; font-family: var(--mono); font-size: 0.73rem; }

.builds-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 0.72rem; padding: 0.9rem 1.15rem; }
.build-card { padding: 0.78rem 0.94rem; border-radius: 14px; border: 1px solid var(--line); background: rgba(255,255,255,0.03); display: grid; gap: 0.36rem; }
.build-card b { font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.build-meta { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-family: var(--mono); font-size: 0.63rem; color: var(--muted); }
.build-id { display: inline-flex; align-items: center; padding: 0.14rem 0.48rem; border-radius: 7px; border: 1px solid rgba(184,217,78,0.42); background: rgba(184,217,78,0.1); color: #b8d94e; font-family: var(--mono); font-size: 0.6rem; user-select: all; }
.rank-dist-body { padding: 0.85rem 1.1rem 0.95rem; }
.rank-dist-svg { width: 100%; height: auto; display: block; }
.rd-lbl { fill: rgba(242,238,230,0.52); font-family: var(--mono); font-size: 9px; }
.rd-val { fill: rgba(242,238,230,0.72); font-family: var(--mono); font-size: 8.5px; }

.live-chip { border-color: rgba(239,108,102,0.62) !important; background: rgba(239,108,102,0.18) !important; color: #ff9c97 !important; font-weight: 600; }

.empty-box { padding: 2.2rem 1.4rem; text-align: center; color: var(--muted); font-size: 0.88rem; }
.empty-mini { padding: 1.5rem 1rem; text-align: center; color: var(--faint); font-family: var(--mono); font-size: 0.66rem; }
.foot {
  margin-top: 2.4rem; padding-top: 1.05rem; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  font-family: var(--mono); font-size: 0.59rem; letter-spacing: 0.11em; color: var(--faint);
}

@media (max-width: 1080px) {
  .period-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mains-strip, .kpis, .viz-row-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .viz-row-1, .viz-row-adv, .grid-2 { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .period-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mains-strip, .kpis, .viz-row-2 { grid-template-columns: 1fr; }
}
`;

function renderRankDistSvg(summary: RankPercentileSummary): string {
  const W = 880;
  const H = 166;
  const pL = 18;
  const pR = 18;
  const pT = 28;
  const pB = 30;
  const cw = W - pL - pR;
  const ch = H - pT - pB;
  const peak = Math.max(1, ...summary.tiers.map((t) => t.pct));
  const slotW = cw / summary.tiers.length;
  const bw = slotW * 0.66;
  const bars = summary.tiers
    .map((t, i) => {
      const x = pL + i * slotW + (slotW - bw) / 2;
      const bh = Math.max(4, (t.pct / peak) * (ch - 6));
      const y = pT + ch - bh;
      const cx = x + bw / 2;
      return `<g>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${t.color}" fill-opacity="${t.isPlayer ? '0.96' : '0.42'}"${t.isPlayer ? ' stroke="#f6f3eb" stroke-width="2"' : ''}>
          <title>${escape(t.name)}: ${t.pct.toFixed(1)}% (${formatCompact(t.players)} игроков)</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" class="rd-val"${t.isPlayer ? ' style="fill:#c8ff2e;font-weight:700"' : ''}>${t.isPlayer ? `▼ ${t.pct.toFixed(1)}%` : `${t.pct.toFixed(1)}%`}</text>
        <text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="rd-lbl"${t.isPlayer ? ' style="fill:#f6f3eb;font-weight:700"' : ''}>${escape(t.name.slice(0, 7))}</text>
      </g>`;
    })
    .join('');
  return `<svg class="rank-dist-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Распределение рангов Deadlock: выше ${summary.percentileBetter}% игроков">${bars}</svg>`;
}

export function renderDeadlockStatsPage(options: {
  query?: string;
  searchHits?: readonly DeadlockSearchHit[];
  result?: DeadlockStatsResult | null;
  liveMatch?: ActiveMatchSummary | null;
  error?: string | null;
  draftUrl?: string | null;
  publicBaseUrl?: string;
}): string {
  const query = options.query ?? (options.result ? String(options.result.card.accountId) : '');
  const card = options.result?.card ?? null;
  const pageTitle = card ? `${card.name} — статистика Deadlock` : 'Статистика игроков Deadlock';

  let bodyHtml = '';
  let trendJson = '';
  let primeJson = '';
  if (options.error) {
    bodyHtml += `<div class="notice err">${escape(options.error)}</div>`;
  }

  if (options.searchHits && options.searchHits.length > 0) {
    const items = options.searchHits
      .map(
        (hit) => `<a class="hit" href="/deadlock/player/${hit.accountId}">
  ${hit.avatarUrl ? `<img class="av" src="${escape(hit.avatarUrl)}" alt="">` : '<div class="av"></div>'}
  <div class="hit-meta">
    <b>${escape(hit.name)}${hit.countryCode ? ` · ${escape(hit.countryCode)}` : ''}</b>
    <span>ID ${hit.accountId}${hit.rankLabel ? ` · ${escape(hit.rankLabel)}` : ''}${hit.matchesLast30d !== null ? ` · ${hit.matchesLast30d} за 30д` : ''}</span>
  </div>
</a>`,
      )
      .join('\n');
    bodyHtml += `<div class="hits">${items}</div>`;
  } else if (!card && query.trim() && !options.error) {
    bodyHtml += `<div class="panel"><div class="empty-box">По запросу «${escape(query)}» профили в deadlock-api.com не найдены. Попробуй вставить SteamID3 (например, <code>123456789</code>) или SteamID64 (17 цифр).</div></div>`;
  } else if (!card && !options.error) {
    bodyHtml += `<div class="panel"><div class="empty-box">Введи ник Steam, SteamID3, SteamID64 или ссылку <code>steamcommunity.com/profiles/...</code> — откроется ранг, радар стиля игры, динамика формы, срезы винрейта (всё время / 90д / 30д / 7д), стороны Amber/Sapphire, длительность, структура урона, календарь активности, топ-герои, тиммейты и последние 25 матчей.</div></div>`;
  }

  if (card && options.result) {
    const adv = card.advanced;
    if (card.partialWarnings.length > 0) {
      bodyHtml += `<div class="notice">Часть разделов временно не вернулась от API: ${escape(card.partialWarnings.join(', '))}.</div>`;
    }

    const formDots = card.recentMatches
      .slice(0, 12)
      .map((m) =>
        m.win === true
          ? `<span class="fdot w" title="${escape(m.heroName)} · Победа (${m.kills}/${m.deaths}/${m.assists})">W</span>`
          : m.win === false
            ? `<span class="fdot l" title="${escape(m.heroName)} · Поражение (${m.kills}/${m.deaths}/${m.assists})">L</span>`
            : '<span class="fdot u" title="Нет итога">·</span>',
      )
      .join('');

    const streakHtml =
      adv.streak.kind && adv.streak.count >= 2
        ? `<span class="streak-pill ${adv.streak.kind}">${adv.streak.kind === 'w' ? '▲' : '▼'} Серия ${adv.streak.count}${adv.streak.kind.toUpperCase()}</span>`
        : '';
    const bestStreakHtml = adv.streak.bestWin >= 3 ? `<span class="streak-pill">Рекорд ${adv.streak.bestWin}W</span>` : '';

    const cacheLabel = options.result.stale
      ? `из кэша (обновляется · ${formatClock(options.result.storedAt)})`
      : options.result.cached
        ? `из кэша · ${formatClock(options.result.storedAt)}`
        : `обновлено · ${formatClock(options.result.storedAt)}`;

    const hoursLabel = formatHours(adv.timePlayedSec);
    const topBgUrl = card.topHeroes[0]?.cardUrl ?? card.topHeroes[0]?.imageUrl ?? null;

    const rankPct = card.metaSummary.rankPercentile;
    const rankSub = rankPct
      ? `топ ${rankPct.topPct.toFixed(1)}% · выше ${rankPct.percentileBetter.toFixed(1)}%`
      : card.rank?.estimated
        ? 'ср. ранг лобби'
        : 'ранг Deadlock';
    const rankHtml = card.rank
      ? `<div class="rank-box" style="--rc:${escape(card.rank.color)}">
  <img src="${escape(card.rank.imageUrl)}" alt="${escape(card.rank.label)}" onerror="this.classList.add('broken')">
  <div><b>${escape(card.rank.label)}</b><span>${escape(rankSub)}</span></div>
</div>`
      : `<div class="rank-box" style="--rc:rgba(242,238,230,0.45)"><div><b>Нет ранга</b><span>калибровка / скрыт</span></div></div>`;

    const gTone = gradeTone(adv.impactScore);
    const impactHtml = `<div class="impact-box" style="--rc:${gTone}" title="${escape(adv.archetypeHint)}">
  ${renderRingSvg(adv.impactScore, gTone, 50, 4.5, `<span class="ring-grade" style="color:${gTone}">${escape(adv.impactGrade)}</span><span class="ring-sub">${adv.impactScore}</span>`)}
  <div><b>${escape(adv.archetype)}</b><span>индекс формы</span></div>
</div>`;

    const periodCards = adv.periods
      .map((p) => {
        const tone = p.matches > 0 ? winrateTone(p.winrate) : 'var(--faint)';
        const delta =
          p.deltaVsAll !== null && p.deltaVsAll !== 0
            ? `<span class="p-delta ${p.deltaVsAll > 0 ? 'up' : 'dn'}">${p.deltaVsAll > 0 ? '+' : ''}${p.deltaVsAll.toFixed(1)}%</span>`
            : '';
        return `<div class="p-card${p.key === 'all' ? ' primary' : ''}">
  <div class="p-top"><span class="p-lbl">${escape(p.label)}</span>${delta}</div>
  <div class="p-mid"><b style="color:${tone}">${p.matches > 0 ? `${p.winrate.toFixed(1)}%` : '—'}</b><span>${p.matches > 0 ? `${p.wins}–${p.losses}` : '0 игр'}</span></div>
  <div class="p-foot">${p.matches > 0 ? `KDA ${p.kda.toFixed(2)} · ${p.soulsPerMin > 0 ? `${p.soulsPerMin}/м` : formatDuration(p.avgDurationSec)}` : 'нет матчей в выборке'}</div>
</div>`;
      })
      .join('\n');

    const mainsHtml =
      card.topHeroes.length > 0
        ? `<section class="mains-strip" aria-label="Главные герои">${card.topHeroes
            .slice(0, 3)
            .map((h, i) => {
              const tone = winrateTone(h.winrate);
              const bg = h.cardUrl ?? h.imageUrl;
              const mvp = h.mvpTotal > 0 ? ` · ★${h.mvpTotal}` : '';
              const mDelta = h.metaDelta !== null ? ` · ${h.metaDelta >= 0 ? '+' : ''}${h.metaDelta.toFixed(1)}% к мете` : '';
              return `<button type="button" class="main-card" data-hero-id="${h.heroId}" data-hero-name="${escape(h.name)}" style="--mc:${tone}" title="Фильтровать матчи по ${escape(h.name)}">
  ${bg ? `<span class="main-bg" style="background-image:url('${escape(bg)}')"></span>` : ''}
  <span class="main-l">
    ${renderHeroAvatar(h.name, h.imageUrl, 'hic-box lg')}
    <span style="min-width:0">
      <span class="main-rank">Мейн #${i + 1}${mvp}${mDelta}</span>
      <b>${escape(h.name)}</b>
      <span class="main-meta">${h.matches} игр (${h.wins}–${h.losses}) · KDA ${h.kda.toFixed(2)} · ${h.damagePerMin > 0 ? `${h.damagePerMin} dmg/м` : `${h.networthPerMin} душ/м`}</span>
    </span>
  </span>
  <span class="main-r">${renderRingSvg(h.winrate, tone, 48, 4.2, `<span class="ring-sub" style="color:${tone};font-weight:600;margin:0">${Math.round(h.winrate)}%</span>`)}</span>
</button>`;
            })
            .join('\n')}</section>`
        : '';

    const wrTone = winrateTone(card.totals.winrate);
    const last20 = adv.periods.find((p) => p.key === 'last20');
    const last20Note =
      last20 && last20.matches > 0
        ? `посл. ${last20.matches}: ${last20.winrate.toFixed(1)}%${last20.deltaVsAll ? ` (${last20.deltaVsAll > 0 ? '+' : ''}${last20.deltaVsAll.toFixed(1)}%)` : ''}`
        : `${card.totals.wins} побед · ${card.totals.losses} поражений`;
    const mvpText =
      adv.mvpRatedMatches > 0
        ? `🥇${adv.mvpCounts[0]} 🥈${adv.mvpCounts[1]} 🥉${adv.mvpCounts[2]} · ${adv.mvpPodiumPct?.toFixed(0)}% подиум`
        : `${adv.totalHeroesPlayed} героев в пуле`;

    const activeDays = adv.heatmap.filter((d) => d.matches > 0).length;
    const heatTotal = adv.heatmap.reduce((acc, d) => acc + d.matches, 0);
    const heatCells = adv.heatmap
      .map((d) => {
        let cls = 'hcell-day';
        if (d.matches > 0) {
          const lvl = d.matches >= 5 ? 3 : d.matches >= 3 ? 2 : 1;
          if (d.wins > d.losses) cls += ` w${lvl}`;
          else if (d.losses > d.wins) cls += ` l${lvl}`;
          else cls += ` m${Math.min(2, lvl)}`;
        }
        const title = d.matches > 0 ? `${d.label} · ${d.matches} игр (${d.wins}–${d.losses})` : `${d.label} · нет игр`;
        return `<span class="${cls}" title="${escape(title)}"></span>`;
      })
      .join('');

    const heroRows = card.topHeroes.length
      ? card.topHeroes
          .map((h) => {
            const tone = winrateTone(h.winrate);
            const metaLine =
              h.metaDelta !== null
                ? `<span class="meta-d ${h.metaDelta >= 0 ? 'up' : 'dn'}" title="Глобальный WR ${h.metaWinrate?.toFixed(1)}%">${h.metaDelta >= 0 ? '+' : ''}${h.metaDelta.toFixed(1)}% мета</span>`
                : '';
            const subParts = [h.timePlayedSec > 0 ? formatHours(h.timePlayedSec) : '', h.lastPlayed ? formatDateShort(h.lastPlayed) : ''].filter(Boolean);
            const aimText = h.accuracyPct !== null ? `${h.accuracyPct.toFixed(1)}%` : '—';
            const critText = h.critPct !== null ? `${h.critPct.toFixed(1)}% крит` : h.objDamagePerMin > 0 ? `${h.objDamagePerMin} obj/м` : '—';
            const mvpCell = h.mvpTotal > 0 ? `<span class="mvp-tag">★ ${h.mvpTotal}</span><span class="sub-mono">${h.mvpCounts[0]}/${h.mvpCounts[1]}/${h.mvpCounts[2]}</span>` : '<span class="sub-mono">—</span>';
            return `<tr data-hero-id="${h.heroId}" data-hero-name="${escape(h.name)}" data-matches="${h.matches}" data-winrate="${h.winrate}" data-kda="${h.kda}" data-dmg="${h.damagePerMin}" data-nw="${h.networthPerMin}" data-mvp="${h.mvpTotal}">
  <td><span class="hcell">${renderHeroAvatar(h.name, h.imageUrl)}<span><b>${escape(h.name)}</b>${subParts.length ? `<span class="sub-mono">${escape(subParts.join(' · '))}</span>` : ''}</span></span></td>
  <td class="num">${h.matches}<span class="sub-mono">${h.wins}–${h.losses}</span></td>
  <td class="num wr-cell" style="color:${tone}">${h.winrate.toFixed(1)}%<div class="bar"><i style="width:${Math.min(100, h.winrate)}%;--bc:${tone}"></i></div>${metaLine}</td>
  <td class="num" style="color:${kdaTone(h.kda)}">${h.kda.toFixed(2)}<span class="sub-mono">${h.avgKills}/${h.avgDeaths}/${h.avgAssists}</span></td>
  <td class="num">${h.damagePerMin > 0 ? h.damagePerMin : '—'}<span class="sub-mono">${h.damagePerSoul !== null ? `${h.damagePerSoul.toFixed(2)}/душа` : h.objDamagePerMin > 0 ? `${h.objDamagePerMin} obj/м` : '—'}</span></td>
  <td class="num">${h.networthPerMin}<span class="sub-mono">${h.lastHitsPerMin > 0 ? `${h.lastHitsPerMin} LH/м` : 'душ/мин'}</span></td>
  <td class="num">${aimText}<span class="sub-mono">${critText}</span></td>
  <td class="num">${mvpCell}</td>
</tr>`;
          })
          .join('\n')
      : '<tr><td colspan="8" class="empty-box">Данных по героям пока нет.</td></tr>';

    const matchRows = card.recentMatches.length
      ? card.recentMatches
          .map((m) => {
            const cls = m.win === true ? 'w' : m.win === false ? 'l' : 'u';
            const resText = m.abandoned ? 'ЛИВ' : m.win === true ? 'WIN' : m.win === false ? 'LOSS' : '—';
            const delta =
              m.rankedDelta !== null && m.rankedDelta !== 0
                ? `<span class="${m.rankedDelta > 0 ? 'delta-p' : 'delta-n'}">${m.rankedDelta > 0 ? '+' : ''}${m.rankedDelta}</span>`
                : '';
            const sideDot = m.side ? `<span class="side-dot ${m.side === 'amber' ? 'a' : 'b'}" title="${m.side === 'amber' ? 'Amber Hand' : 'Sapphire Flame'}"></span>` : '';
            const lhPm = m.durationSec > 0 ? `${round1((m.lastHits * 60) / m.durationSec)}/м` : '';
            return `<tr data-hero-id="${m.heroId}" data-res="${cls}">
  <td><a class="hcell m-link" href="/deadlock/match/${m.matchId}?focus=${card.accountId}" title="Открыть разбор матча #${m.matchId}">${renderHeroAvatar(m.heroName, m.heroImageUrl, 'hic-box sm')}<span><b>${escape(m.heroName)}</b><span class="sub-mono">${sideDot}#${m.matchId} ↗</span></span></a></td>
  <td><span class="badge-res ${cls}">${resText}</span>${delta}</td>
  <td class="num" style="color:${kdaTone(m.kda)}">${m.kills} / ${m.deaths} / ${m.assists}<span class="sub-mono">KDA ${m.kda.toFixed(2)}</span></td>
  <td class="num">${escape(formatCompact(m.netWorth))}<span class="sub-mono">${m.soulsPerMin > 0 ? `${m.soulsPerMin}/м` : '—'}</span></td>
  <td class="num">${m.lastHits} / ${m.denies}<span class="sub-mono">${lhPm || '—'}</span></td>
  <td class="num">${m.heroLevel ?? '—'}</td>
  <td class="num">${escape(formatDuration(m.durationSec))}</td>
  <td class="num">${escape(formatDateTime(m.startTime))}</td>
</tr>`;
          })
          .join('\n')
      : '<tr><td colspan="8" class="empty-box">История матчей пуста или ещё не проиндексирована.</td></tr>';

    const sAmb = adv.sides.amber;
    const sSap = adv.sides.sapphire;
    trendJson = JSON.stringify(adv.trend).replaceAll('<', '\\u003c');
    primeJson = JSON.stringify(card.primeSamples).replaceAll('<', '\\u003c');
    const ms = card.metaSummary;
    const metaKpiNote = ms.weightedDelta !== null ? ` · vs мета: ${ms.weightedDelta >= 0 ? '+' : ''}${ms.weightedDelta.toFixed(1)}%` : '';
    const accMetaNote = ms.accuracyDelta !== null ? ` · vs мета: ${ms.accuracyDelta >= 0 ? '+' : ''}${ms.accuracyDelta.toFixed(1)}%` : '';
    const topNames = card.topHeroes.slice(0, 3).map((h) => `${h.name} (${h.winrate.toFixed(0)}%, ${h.matches})`).join(' · ');
    const discordSummary = [
      `**${card.name}** — Deadlock${card.rank ? ` · ${card.rank.label}` : ''} · Грейд **${adv.impactGrade}** (${adv.archetype})`,
      `WR: **${card.totals.winrate.toFixed(1)}%** (${card.totals.wins}W–${card.totals.losses}L) · KDA **${card.totals.kda.toFixed(2)}** · ${card.totals.networthPerMin} душ/м${card.totals.damagePerMin > 0 ? ` · ${card.totals.damagePerMin} dmg/м` : ''}`,
      topNames ? `Мейны: ${topNames}` : '',
      `Тренер: ${card.coach.summary}`,
    ]
      .filter(Boolean)
      .join('\n');
    const bansHtml =
      ms.personalBans.length > 0
        ? `<section class="panel ban-strip" aria-label="Рекомендованные личные баны">
  <div><h2>Личный бан-лист</h2><span class="ph-sub">контрпики твоих топ-3 мейнов по базе deadlock-api</span></div>
  <div class="ban-pills">${ms.personalBans
    .map(
      (b) =>
        `<span class="ban-pill" title="Средний WR твоих мейнов против ${escape(b.enemyName)}: ${b.matchupWinrate}% (−${b.edgeLoss}% к базовому · ${escape(formatCompact(b.matches))} игр)">${renderHeroAvatar(b.enemyName, b.enemyImageUrl, 'hic-box sm')}<b>${escape(b.enemyName)}</b><span>${b.matchupWinrate.toFixed(1)}%</span><small>vs ${escape(b.worstAgainst)}</small></span>`,
    )
    .join('')}</div>
</section>`
        : '';
    const lanesHtml =
      ms.laneThreats.length > 0
        ? `<section class="panel ban-strip" aria-label="Опасные оппоненты на линии">
  <div><h2>Опасные линии (15 мин)</h2><span class="ph-sub">тяжёлые враги на старте против твоих топ-3 мейнов</span></div>
  <div class="ban-pills">${ms.laneThreats
    .map((l) => {
      const nwTxt = `${l.avgNwDiff >= 0 ? '+' : '−'}${Math.abs(l.avgNwDiff)}`;
      return `<span class="ban-pill" title="WR линии: ${l.laneWinrate}% · разница душ на 15-й минуте: ${nwTxt} · ${escape(formatCompact(l.matches))} игр">${renderHeroAvatar(l.enemyName, l.enemyImageUrl, 'hic-box sm')}<b>${escape(l.enemyName)}</b><span>${nwTxt} душ</span><small>${l.laneWinrate.toFixed(0)}% vs ${escape(l.againstMain)}</small></span>`;
    })
    .join('')}</div>
</section>`
        : '';
    const buildsHtml =
      ms.buildHero && ms.recommendedBuilds.length > 0
        ? `<section class="panel" aria-label="Рекомендованные билды">
  <div class="panel-head">
    <div><h2>Топ-билды · ${escape(ms.buildHero.name)}</h2><span class="ph-sub">${ms.buildHero.reason === 'review' ? 'под слабого героя из разбора тренера' : 'под твоего главного мейна'} · вставь ID в поиске билдов Deadlock</span></div>
  </div>
  <div class="builds-grid">${ms.recommendedBuilds
    .map(
      (b) => `<article class="build-card">
    <b title="${escape(b.name)}">${escape(b.name)}</b>
    <div class="build-meta">
      <span><strong style="color:${winrateTone(b.winrate)}">${b.winrate.toFixed(1)}% WR</strong> · ${escape(formatCompact(b.matches))} игр</span>
      <span class="build-id" title="ID билда в Deadlock">ID ${b.buildId}</span>
    </div>
  </article>`,
    )
    .join('')}</div>
</section>`
        : '';
    const rankDistHtml = ms.rankPercentile
      ? `<section class="panel" aria-label="Распределение рангов">
  <div class="panel-head">
    <h2>Распределение рангов · выше ${ms.rankPercentile.percentileBetter.toFixed(1)}% игроков</h2>
    <span class="ph-sub">${escape(ms.rankPercentile.label)} · топ ${ms.rankPercentile.topPct.toFixed(1)}% · выборка ${escape(formatCompact(ms.rankPercentile.totalPlayers))}</span>
  </div>
  <div class="rank-dist-body">${renderRankDistSvg(ms.rankPercentile)}</div>
</section>`
      : '';

    const liveMe = options.liveMatch
      ? [...options.liveMatch.amber, ...options.liveMatch.sapphire].find((p) => p.accountId === card.accountId)
      : undefined;
    const liveBtn = liveMe
      ? `<a class="chip live-chip" href="/deadlock/live">● LIVE · ${escape(liveMe.heroName)}</a>`
      : '';
    bodyHtml += `<section class="hero-card">
  ${topBgUrl ? `<div class="hc-bg" style="background-image:url('${escape(topBgUrl)}')"></div>` : ''}
  <div class="hc-left">
    ${card.avatarUrl ? `<img class="hc-av" src="${escape(card.avatarUrl)}" alt="${escape(card.name)}">` : '<div class="hc-av"></div>'}
    <div style="min-width:0">
      <h1>${escape(card.name)}</h1>
      <div class="hc-sub">
        <span>ID ${card.accountId}</span>
        ${card.countryCode ? `<span>${escape(card.countryCode)}</span>` : ''}
        ${hoursLabel ? `<span>${escape(hoursLabel)} в игре</span>` : ''}
        ${card.matchesLast30d !== null ? `<span>${card.matchesLast30d} за 30д</span>` : ''}
        ${adv.avgDurationSec > 0 ? `<span>ср. матч ${escape(formatDuration(adv.avgDurationSec))}</span>` : ''}
        ${card.profileUrl ? `<a href="${escape(card.profileUrl)}" target="_blank" rel="noopener noreferrer">Steam ↗</a>` : ''}
        <span>${escape(cacheLabel)}</span>
      </div>
      ${formDots ? `<div class="form-row"><div class="form-dots" aria-label="Последние матчи">${formDots}</div>${streakHtml}${bestStreakHtml}</div>` : ''}
    </div>
  </div>
  <div class="hc-right">
    ${impactHtml}
    ${rankHtml}
    <a class="chip" href="#dlCoachSec">✦ Разбор</a>
    <a class="chip" href="/deadlock/compare?a=${card.accountId}">⚔ Сравнить</a>
    ${liveBtn}
    <button type="button" class="chip" id="dlCopyDiscord" data-copy="${escape(discordSummary)}">Для Discord</button>
    <a class="chip" href="/deadlock/player/${card.accountId}/card.png" target="_blank" rel="noopener">Визитка PNG</a>
    <a class="chip" href="/deadlock/player/${card.accountId}?refresh=1">↻ Обновить</a>
  </div>
</section>

<section class="period-strip" aria-label="Винрейт по периодам">
  ${periodCards}
</section>

${mainsHtml}

<section class="kpis" aria-label="Ключевые показатели за всё время">
  <div class="kpi kpi-flex">
    <div>
      <span class="klbl">Винрейт · всё время</span>
      <b class="kval" style="color:${wrTone}">${card.totals.winrate.toFixed(1)}%</b>
      <small>${card.totals.matches} игр (${card.totals.wins}W–${card.totals.losses}L) · ${escape(last20Note)}${metaKpiNote}</small>
    </div>
    ${renderRingSvg(card.totals.winrate, wrTone, 64, 5.2, `<span class="ring-sub" style="color:${wrTone};font-weight:600;margin:0">${card.totals.wins}W</span><span class="ring-sub">${card.totals.losses}L</span>`)}
  </div>
  <div class="kpi">
    <span class="klbl">Боевой KDA</span>
    <b class="kval" style="color:${kdaTone(card.totals.kda)}">${card.totals.kda.toFixed(2)}</b>
    <small>${card.totals.avgKills} / ${card.totals.avgDeaths} / ${card.totals.avgAssists} · K/D ${adv.kdRatio.toFixed(2)}${adv.deathsPerMin !== null ? ` · ${adv.deathsPerMin}/м смерт.` : ''}</small>
  </div>
  <div class="kpi">
    <span class="klbl">Урон и КПД</span>
    <b class="kval">${card.totals.damagePerMin > 0 ? card.totals.damagePerMin : '—'}</b>
    <small>урона/мин${adv.damagePerSoul !== null ? ` · ${adv.damagePerSoul.toFixed(2)} dmg/душа` : ''}${adv.damageMix.players > 0 ? ` · всего ${escape(formatCompact(adv.damageMix.players))}` : ''}</small>
  </div>
  <div class="kpi">
    <span class="klbl">Экономика · фарм</span>
    <b class="kval">${card.totals.networthPerMin > 0 ? card.totals.networthPerMin : '—'}</b>
    <small>душ/мин${adv.lastHitsPerMin > 0 ? ` · ${adv.lastHitsPerMin} LH/м` : ''}${adv.deniesPerMatch > 0 ? ` · ${adv.deniesPerMatch} DN/матч` : ''}${adv.avgEndingLevel !== null ? ` · ср. ур. ${adv.avgEndingLevel}` : ''}</small>
  </div>
  <div class="kpi">
    <span class="klbl">Точность стрельбы</span>
    <b class="kval">${adv.accuracyPct !== null ? `${adv.accuracyPct.toFixed(1)}%` : '—'}</b>
    <div class="bar"><i style="width:${adv.accuracyPct ?? 0}%;--bc:#6ee0c4"></i></div>
    <small>${adv.critPct !== null ? `криты / хедшоты: ${adv.critPct.toFixed(1)}%` : 'нет телеметрии попаданий'}${accMetaNote}</small>
  </div>
  <div class="kpi">
    <span class="klbl">Объекты и MVP</span>
    <b class="kval">${adv.objDamagePerMin > 0 ? adv.objDamagePerMin : adv.totalHeroesPlayed}</b>
    <small>${adv.objDamagePerMin > 0 ? `obj dmg/мин · ${mvpText}` : mvpText}</small>
  </div>
</section>

<div class="viz-row-1">
  <section class="panel">
    <div class="panel-head"><h2>Профиль стиля</h2><span class="ph-sub">6 осей · всё время</span></div>
    <div class="radar-body">
      ${renderRadarSvg(adv.radar)}
      <div class="arch-cap">${escape(adv.archetype)} — ${escape(adv.archetypeHint)}</div>
    </div>
  </section>
  <section class="panel">
    <div class="panel-head">
      <h2>Динамика формы</h2>
      <div class="seg" role="tablist" aria-label="Метрика графика">
        <button type="button" class="active" data-trend="cum">Тренд W/L</button>
        <button type="button" data-trend="kda">KDA</button>
        <button type="button" data-trend="spm">Души/мин</button>
      </div>
    </div>
    <div class="trend-body">
      ${
        adv.trend.length > 0
          ? `<svg id="dlTrendSvg" class="trend-svg" viewBox="0 0 620 224" role="img" aria-label="График последних матчей"></svg>
             <div id="dlTrendTip" class="trend-tip" role="status"></div>
             <div id="dlTrendMeta" class="trend-meta"></div>`
          : '<div class="empty-mini">Недостаточно матчей для построения графика.</div>'
      }
    </div>
  </section>
</div>

${renderDeadlockCoachSection(card.coach)}
${buildsHtml}
${bansHtml}
${lanesHtml}

<div class="viz-row-2">
  <section class="panel">
    <div class="panel-head"><h2>Стороны карты</h2><span class="ph-sub">${adv.historyCount} игр</span></div>
    <div class="sides-body">
      <div class="side-item">
        <div class="side-top"><b><span class="side-dot a"></span>Amber Hand</b><span>${sAmb.matches > 0 ? `${sAmb.winrate.toFixed(1)}% · ${sAmb.wins}–${sAmb.losses} · KDA ${sAmb.kda.toFixed(2)}` : 'нет данных'}</span></div>
        <div class="side-bar amber"><i style="width:${sAmb.matches > 0 ? Math.min(100, sAmb.winrate) : 0}%"></i></div>
      </div>
      <div class="side-item">
        <div class="side-top"><b><span class="side-dot b"></span>Sapphire Flame</b><span>${sSap.matches > 0 ? `${sSap.winrate.toFixed(1)}% · ${sSap.wins}–${sSap.losses} · KDA ${sSap.kda.toFixed(2)}` : 'нет данных'}</span></div>
        <div class="side-bar sapphire"><i style="width:${sSap.matches > 0 ? Math.min(100, sSap.winrate) : 0}%"></i></div>
      </div>
    </div>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>Длительность</h2><span class="ph-sub">винрейт по темпу</span></div>
    <div class="dur-body">${renderDurationSvg(adv.durations)}</div>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>Структура урона</h2><span class="ph-sub">${adv.damageMix.total > 0 ? escape(formatCompact(adv.damageMix.total)) : 'всё время'}</span></div>
    ${renderDamageMix(adv.damageMix, adv.mitigationSharePct, adv.damageTakenPerMin, adv.damageMitigatedPerMin)}
  </section>
</div>

<section class="panel heat-panel">
  <div class="panel-head">
    <div><h2>Активность за 12 недель</h2></div>
    <div class="heat-legend">
      <span>${heatTotal} игр · ${activeDays} дн.</span>
      <i style="background:rgba(239,108,102,0.75)" title="Преимущественно поражения"></i>
      <i style="background:rgba(232,190,90,0.68)" title="Ровно 50/50"></i>
      <i style="background:rgba(155,224,90,0.55)" title="Победный день"></i>
      <i style="background:rgba(184,217,78,0.92)" title="Горячий победный день (5+ игр)"></i>
    </div>
  </div>
  <div class="heat-body"><div class="heat-grid" aria-label="Календарь игр за 84 дня">${heatCells}</div></div>
</section>

<div class="viz-row-adv">
  <section class="panel">
    <div class="panel-head"><h2>Прайм-тайм · когда ты тащишь</h2><span class="ph-sub" id="dlPrimeTz">по истории</span></div>
    <div class="prime-body">
      ${card.primeSamples.length > 0 ? '<div id="dlPrimeGrid" class="prime-grid" aria-label="Матрица винрейта по дням недели и часам"></div><div id="dlPrimeNote" class="prime-note"></div>' : '<div class="empty-mini">Нет матчей с отметками времени.</div>'}
    </div>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>Эффективность пула</h2><span class="ph-sub">игры × винрейт</span></div>
    <div class="sc-body">${renderHeroScatterSvg(card.topHeroes)}</div>
  </section>
</div>
${rankDistHtml}

<div class="grid-2">
  <section class="panel">
    <div class="panel-head">
      <div><h2>Пул героев</h2><span class="ph-sub">клик по строке фильтрует матчи · до ${MAX_HEROES}</span></div>
      <div class="seg" role="tablist" aria-label="Сортировка героев">
        <button type="button" class="active" data-hsort="matches">Игры</button>
        <button type="button" data-hsort="winrate">WR%</button>
        <button type="button" data-hsort="kda">KDA</button>
        <button type="button" data-hsort="dmg">Урон</button>
        <button type="button" data-hsort="nw">Души</button>
        <button type="button" data-hsort="mvp">MVP</button>
      </div>
    </div>
    <div class="scroll-x"><table>
      <thead><tr><th>Герой</th><th class="num">Игры</th><th class="num">WR</th><th class="num">KDA</th><th class="num">Урон/м</th><th class="num">Души/м</th><th class="num">Меткость</th><th class="num">MVP</th></tr></thead>
      <tbody id="dlHeroBody">${heroRows}</tbody>
    </table></div>
  </section>
  <section class="panel">
    <div class="panel-head">
      <h2>Игроки рядом</h2>
      <div class="seg" role="tablist" aria-label="Союзники и соперники">
        <button type="button" class="active" data-social-tab="mates">Тиммейты (${card.mates.length})</button>
        <button type="button" data-social-tab="enemies">Соперники (${card.enemies.length})</button>
      </div>
    </div>
    <div data-social-pane="mates">${renderSocialRows(card.mates, 'Нет тиммейтов с 2+ совместными матчами.', 'mate', card.accountId)}</div>
    <div data-social-pane="enemies" hidden>${renderSocialRows(card.enemies, 'Нет частых соперников (2+ встреч).', 'enemy', card.accountId)}</div>
  </section>
</div>

<section class="panel" id="dlMatchesSec" style="margin-top:0.95rem">
  <div class="panel-head">
    <div class="nav-row">
      <h2>Последние матчи</h2>
      <span class="ph-sub" id="dlMatchCount">${card.recentMatches.length} из ${card.recentMatches.length}</span>
      <button type="button" class="filter-tag" id="dlHeroFilterPill" hidden><span id="dlHeroFilterName"></span> ✕</button>
    </div>
    <div class="seg" role="tablist" aria-label="Фильтр матчей">
      <button type="button" class="active" data-mfilter="all">Все</button>
      <button type="button" data-mfilter="w">Победы</button>
      <button type="button" data-mfilter="l">Поражения</button>
    </div>
  </div>
  <div class="scroll-x"><table>
    <thead><tr><th>Герой</th><th>Итог</th><th class="num">K / D / A</th><th class="num">Души</th><th class="num">LH / DN</th><th class="num">Ур.</th><th class="num">Время</th><th class="num">Дата</th></tr></thead>
    <tbody id="dlMatchBody">${matchRows}</tbody>
  </table></div>
</section>`;
  }

  const inv = scanModelInventory();
  const baseUrl = (options.publicBaseUrl ?? '').replace(/\/+$/, '');
  const ogTags = card
    ? `<meta property="og:type" content="profile">
<meta property="og:title" content="${escape(`${card.name} — ${card.rank?.label ?? 'Deadlock'} · ${card.totals.winrate.toFixed(1)}% WR`)}">
<meta property="og:description" content="${escape(`Грейд ${card.advanced.impactGrade} (${card.advanced.archetype}) · KDA ${card.totals.kda.toFixed(2)} · ${card.totals.networthPerMin} душ/м · ${card.totals.matches} матчей`)}">
<meta property="og:image" content="${escape(`${baseUrl}/deadlock/player/${card.accountId}/card.png`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`
    : '';

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(pageTitle)}</title>
<meta name="theme-color" content="#03060f">
${ogTags}
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${STATS_STYLE}\n${COACH_STYLE}</style>
</head>
<body>
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<header class="topbar">
  <div class="nav-row">
    <a class="chip" href="/world/deadlock">← Планета Deadlock</a>
    <a class="chip" href="/star">★ Звезда</a>
    <a class="chip" href="/worlds">Вся система</a>
  </div>
  <div class="nav-row">
    <a class="chip" href="/deadlock/club">★ Клуб</a>
    <a class="chip" href="/deadlock/meta">◈ Мета</a>
    <a class="chip" href="/deadlock/live">● Лайв</a>
    <a class="chip" href="/deadlock/compare">⚔ Сравнить 1v1</a>
    <a class="chip" href="/deadlock/duo">✦ Дуо-синергии</a>
    <a class="chip" href="/deadlock/balance">⚖ 6v6</a>
    <a class="chip" href="/deadlock/timeline">↗ График</a>
    <a class="chip" href="/deadlock/notes">✎ Заметки</a>
    <a class="chip" href="/wrapped">Wrapped</a>
    <a class="chip" href="/apps">⬇ Софт</a>
    <a class="chip" href="/leaderboard/deadlock">Лидерборд</a>
    ${options.draftUrl ? `<a class="chip hi" href="${escape(options.draftUrl)}">Драфт ↗</a>` : ''}
  </div>
</header>
<main class="wrap">
  <p class="eyebrow">Deadlock API · Скаутинг и аналитика</p>
  ${card ? '' : '<h1>Статистика игрока</h1>'}
  <form class="search-bar" action="/deadlock/player" method="get">
    <input type="search" name="q" value="${escape(query)}" placeholder="Ник Steam, SteamID3, SteamID64 или ссылка steamcommunity.com/profiles/…" autocomplete="off" required>
    <button type="submit">Найти профиль →</button>
  </form>
  <p class="search-help">Основные итоги — за всё время; срезы 90д / 30д / 7д / посл. 20 строятся по истории матчей · Кэш SWR: 3 мин · deadlock-api.com</p>
  ${bodyHtml}
  <footer class="foot"><span>Данные игроков — api.deadlock-api.com/v1</span><span>${escape(SERVER_CREDIT)}</span></footer>
</main>
${trendJson || primeJson ? `<script id="dlTrendData" type="application/json">${trendJson || '[]'}</script><script id="dlPrimeData" type="application/json">${primeJson || '[]'}</script><script>${STATS_CLIENT_SCRIPT}</script>` : ''}
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

export function registerDeadlockStatsRoutes(
  server: FastifyInstance,
  options: {
    cache?: SwrCacheLike;
    service?: DeadlockStatsService;
    resolveDraftUrl?: () => Promise<string | null> | string | null;
    resolveClubAccountIds?: () => Promise<ReadonlySet<number>>;
    publicBaseUrl?: string;
  } = {},
): void {
  const service = options.service ?? createDeadlockStatsService({ ...(options.cache ? { cache: options.cache } : {}) });

  server.get<{ Querystring: { q?: string } }>('/deadlock/player', async (request, reply) => {
    const q = (request.query.q ?? '').trim();
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    if (!q) {
      return reply.type('text/html; charset=utf-8').send(renderDeadlockStatsPage({ draftUrl }));
    }

    const parsedId = parseDeadlockAccountId(q);
    if (parsedId !== null) {
      return reply.redirect(`/deadlock/player/${parsedId}`);
    }

    try {
      const searchHits = await service.searchPlayers(q);
      return reply.type('text/html; charset=utf-8').send(renderDeadlockStatsPage({ query: q, searchHits, draftUrl }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось выполнить поиск в deadlock-api.com.';
      return reply.code(502).type('text/html; charset=utf-8').send(renderDeadlockStatsPage({ query: q, error: message, draftUrl }));
    }
  });

  server.get<{ Params: { accountId: string }; Querystring: { refresh?: string } }>(
    '/deadlock/player/:accountId',
    async (request, reply) => {
      const raw = request.params.accountId;
      const accountId = parseDeadlockAccountId(raw);
      const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
      if (accountId === null) {
        return reply
          .code(400)
          .type('text/html; charset=utf-8')
          .send(renderDeadlockStatsPage({ query: raw, error: 'Некорректный Steam ID. Укажи SteamID3 или SteamID64.', draftUrl }));
      }
      if (String(accountId) !== raw) {
        return reply.redirect(`/deadlock/player/${accountId}`);
      }

      try {
        const [result, active] = await Promise.all([
          service.getPlayerCard(accountId, { forceRefresh: request.query.refresh === '1' }),
          service.getActiveMatches().catch(() => [] as ActiveMatchSummary[]),
        ]);
        const liveMatch = active.find((m) => [...m.amber, ...m.sapphire].some((p) => p.accountId === accountId)) ?? null;
        return reply
          .header('cache-control', 'private, max-age=30')
          .type('text/html; charset=utf-8')
          .send(renderDeadlockStatsPage({ result, liveMatch, draftUrl, ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}) }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Не удалось загрузить профиль из deadlock-api.com.';
        return reply
          .code(502)
          .type('text/html; charset=utf-8')
          .send(renderDeadlockStatsPage({ query: raw, error: message, draftUrl }));
      }
    },
  );

  server.get<{ Params: { accountId: string }; Querystring: { refresh?: string } }>(
    '/api/deadlock/player/:accountId',
    async (request, reply) => {
      const accountId = parseDeadlockAccountId(request.params.accountId);
      if (accountId === null) {
        return reply.code(400).send({ error: 'Invalid Steam account ID.' });
      }
      try {
        const result = await service.getPlayerCard(accountId, { forceRefresh: request.query.refresh === '1' });
        return reply.header('cache-control', 'private, max-age=30').send(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upstream deadlock-api error.';
        return reply.code(502).send({ error: message });
      }
    },
  );

  server.get<{ Querystring: { q?: string } }>('/api/deadlock/search', async (request, reply) => {
    const q = (request.query.q ?? '').trim();
    if (q.length < 2) return reply.send({ items: [] });
    try {
      const items = await service.searchPlayers(q);
      return reply.header('cache-control', 'private, max-age=30').send({ items });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream deadlock-api error.';
      return reply.code(502).send({ error: message });
    }
  });

  server.get<{ Querystring: { a?: string; b?: string } }>('/deadlock/compare', async (request, reply) => {
    const qa = (request.query.a ?? '').trim();
    const qb = (request.query.b ?? '').trim();
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    if (!qa || !qb) {
      return reply.type('text/html; charset=utf-8').send(renderDeadlockComparePage({ queryA: qa, queryB: qb, draftUrl }));
    }
    try {
      const [idA, idB] = await Promise.all([service.resolveAccountQuery(qa), service.resolveAccountQuery(qb)]);
      if (!idA || !idB) {
        return reply
          .code(404)
          .type('text/html; charset=utf-8')
          .send(renderDeadlockComparePage({ queryA: qa, queryB: qb, error: 'Не удалось найти одного или обоих игроков. Попробуй указать SteamID3 / SteamID64.', draftUrl }));
      }
      const data = await service.getCompare(idA, idB);
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(renderDeadlockComparePage({ queryA: String(idA), queryB: String(idB), ...data, draftUrl }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки профилей из deadlock-api.com.';
      return reply.code(502).type('text/html; charset=utf-8').send(renderDeadlockComparePage({ queryA: qa, queryB: qb, error: message, draftUrl }));
    }
  });

  server.get<{ Querystring: { a?: string; b?: string } }>('/deadlock/duo', async (request, reply) => {
    const qa = (request.query.a ?? '').trim();
    const qb = (request.query.b ?? '').trim();
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    if (!qa || !qb) {
      return reply.type('text/html; charset=utf-8').send(renderDeadlockDuoPage({ queryA: qa, queryB: qb, draftUrl }));
    }
    try {
      const [idA, idB] = await Promise.all([service.resolveAccountQuery(qa), service.resolveAccountQuery(qb)]);
      if (!idA || !idB) {
        return reply
          .code(404)
          .type('text/html; charset=utf-8')
          .send(renderDeadlockDuoPage({ queryA: qa, queryB: qb, error: 'Не удалось найти одного или обоих напарников. Попробуй указать SteamID3 / SteamID64.', draftUrl }));
      }
      const data = await service.getDuoPlan(idA, idB);
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(renderDeadlockDuoPage({ queryA: String(idA), queryB: String(idB), ...data, draftUrl }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка расчёта дуо-синергий.';
      return reply.code(502).type('text/html; charset=utf-8').send(renderDeadlockDuoPage({ queryA: qa, queryB: qb, error: message, draftUrl }));
    }
  });

  server.get<{ Params: { matchId: string }; Querystring: { focus?: string } }>('/deadlock/match/:matchId', async (request, reply) => {
    const matchId = /^\d{1,14}$/.test(request.params.matchId) ? Number(request.params.matchId) : 0;
    const focusAccountId = request.query.focus ? parseDeadlockAccountId(request.query.focus) : null;
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    if (!matchId) {
      return reply.code(400).type('text/html; charset=utf-8').send(renderDeadlockMatchPage({ matchId: 0, error: 'Некорректный ID матча.', draftUrl }));
    }
    try {
      const match = await service.getMatchDetail(matchId);
      return reply
        .header('cache-control', 'private, max-age=120')
        .type('text/html; charset=utf-8')
        .send(renderDeadlockMatchPage({ matchId, match, focusAccountId, draftUrl }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить метаданные матча.';
      return reply.code(502).type('text/html; charset=utf-8').send(renderDeadlockMatchPage({ matchId, error: message, draftUrl }));
    }
  });

  server.get<{ Querystring: { a?: string; b?: string } }>('/api/deadlock/compare', async (request, reply) => {
    const idA = parseDeadlockAccountId(request.query.a ?? '');
    const idB = parseDeadlockAccountId(request.query.b ?? '');
    if (!idA || !idB) return reply.code(400).send({ error: 'Provide valid a and b Steam account IDs.' });
    try {
      return reply.header('cache-control', 'private, max-age=30').send(await service.getCompare(idA, idB));
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get<{ Querystring: { a?: string; b?: string } }>('/api/deadlock/duo', async (request, reply) => {
    const idA = parseDeadlockAccountId(request.query.a ?? '');
    const idB = parseDeadlockAccountId(request.query.b ?? '');
    if (!idA || !idB) return reply.code(400).send({ error: 'Provide valid a and b Steam account IDs.' });
    try {
      return reply.header('cache-control', 'private, max-age=30').send(await service.getDuoPlan(idA, idB));
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get<{ Params: { accountId: string } }>('/deadlock/player/:accountId/card.png', async (request, reply) => {
    const accountId = parseDeadlockAccountId(request.params.accountId);
    if (accountId === null) return reply.code(400).send({ error: 'Invalid Steam account ID.' });
    try {
      const result = await service.getPlayerCard(accountId);
      const png = renderSvgToPng(renderDeadlockPlayerCardSvg(result.card));
      return reply.header('cache-control', 'public, max-age=180').type('image/png').send(png);
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Card render error.' });
    }
  });

  server.get('/deadlock/live', async (_request, reply) => {
    const [draftUrl, matches, clubAccountIds] = await Promise.all([
      Promise.resolve(options.resolveDraftUrl?.()).then((v) => v ?? null),
      service.getActiveMatches().catch(() => [] as ActiveMatchSummary[]),
      options.resolveClubAccountIds?.().catch(() => new Set<number>()) ?? Promise.resolve(new Set<number>()),
    ]);
    return reply
      .header('cache-control', 'public, max-age=30')
      .type('text/html; charset=utf-8')
      .send(renderDeadlockLivePage({ matches, clubAccountIds, draftUrl }));
  });

  server.get('/api/deadlock/live', async (_request, reply) => {
    return reply.header('cache-control', 'public, max-age=30').send({ items: await service.getActiveMatches() });
  });

  server.get<{ Params: { accountId: string } }>('/deadlock/player/:accountId/card.svg', async (request, reply) => {
    const accountId = parseDeadlockAccountId(request.params.accountId);
    if (accountId === null) return reply.code(400).send({ error: 'Invalid Steam account ID.' });
    try {
      const result = await service.getPlayerCard(accountId);
      return reply
        .header('cache-control', 'public, max-age=180')
        .type('image/svg+xml; charset=utf-8')
        .send(renderDeadlockPlayerCardSvg(result.card));
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get('/deadlock/meta', async (_request, reply) => {
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    try {
      const report = await service.getMetaReport();
      return reply
        .header('cache-control', 'public, max-age=300')
        .type('text/html; charset=utf-8')
        .send(renderDeadlockMetaPage({ report, draftUrl }));
    } catch {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(
          renderDeadlockMetaPage({
            report: { totalHeroMatches: 0, approxMatches: 0, heroes: [], topDuos: [], topCounters: [] },
            draftUrl,
          }),
        );
    }
  });

  server.get('/api/deadlock/meta', async (_request, reply) => {
    try {
      return reply.header('cache-control', 'public, max-age=300').send(await service.getMetaReport());
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get<{ Params: { matchId: string } }>('/api/deadlock/match/:matchId', async (request, reply) => {
    const matchId = /^\d{1,14}$/.test(request.params.matchId) ? Number(request.params.matchId) : 0;
    if (!matchId) return reply.code(400).send({ error: 'Invalid match ID.' });
    try {
      const match = await service.getMatchDetail(matchId);
      if (!match) return reply.code(404).send({ error: 'Match not found.' });
      return reply.header('cache-control', 'private, max-age=120').send(match);
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get<{ Params: { matchId: string }; Querystring: { focus?: string } }>('/deadlock/match/:matchId/replay', async (request, reply) => {
    const matchId = /^\d{1,14}$/.test(request.params.matchId) ? Number(request.params.matchId) : 0;
    const focusAccountId = request.query.focus ? parseDeadlockAccountId(request.query.focus) : null;
    const draftUrl = (await options.resolveDraftUrl?.()) ?? null;
    if (!matchId) {
      return reply.code(400).type('text/html; charset=utf-8').send(renderDeadlockReplayPage({ matchId: 0, error: 'Некорректный ID матча.', draftUrl }));
    }
    try {
      const [match, salts] = await Promise.all([service.getMatchDetail(matchId), service.getMatchSalts(matchId)]);
      const film = match ? buildMetadataReplayFilm(match, focusAccountId) : null;
      return reply
        .header('cache-control', 'private, max-age=120')
        .type('text/html; charset=utf-8')
        .send(renderDeadlockReplayPage({ matchId, match, film, focusAccountId, salts, draftUrl }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Не удалось загрузить реплей матча.';
      return reply.code(502).type('text/html; charset=utf-8').send(renderDeadlockReplayPage({ matchId, error: message, draftUrl }));
    }
  });

  server.get<{ Params: { matchId: string }; Querystring: { focus?: string } }>('/api/deadlock/match/:matchId/replay', async (request, reply) => {
    const matchId = /^\d{1,14}$/.test(request.params.matchId) ? Number(request.params.matchId) : 0;
    const focusAccountId = request.query.focus ? parseDeadlockAccountId(request.query.focus) : null;
    if (!matchId) return reply.code(400).send({ error: 'Invalid match ID.' });
    try {
      const match = await service.getMatchDetail(matchId);
      if (!match) return reply.code(404).send({ error: 'Match not found.' });
      return reply.header('cache-control', 'private, max-age=120').send(buildMetadataReplayFilm(match, focusAccountId));
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get<{ Params: { matchId: string } }>('/api/deadlock/match/:matchId/salts', async (request, reply) => {
    const matchId = /^\d{1,14}$/.test(request.params.matchId) ? Number(request.params.matchId) : 0;
    if (!matchId) return reply.code(400).send({ error: 'Invalid match ID.' });
    const salts = await service.getMatchSalts(matchId);
    if (!salts) return reply.code(404).send({ error: 'Salts unavailable.' });
    return reply.header('cache-control', 'public, max-age=300').send(salts);
  });
}
