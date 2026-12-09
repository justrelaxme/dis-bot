import type { FastifyInstance } from 'fastify';
import type { SwrOptions } from '../../core/cache.js';
import { normalizeDeadlockRank, type DeadlockRankPayload } from '../identity/ranks/deadlock.js';
import { normalizeDeadlockTeam } from '../tournaments/services/deadlock-verify.js';
import { SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import { escape } from './render.js';

/**
 * Карточка статистики игрока Deadlock поверх публичного API `api.deadlock-api.com`.
 *
 * - Принимает SteamID3 (`123456789` / `[U:1:123456789]`), SteamID64 (`7656119...`)
 *   или ссылку `steamcommunity.com/profiles/...`, а произвольный текст ищет через
 *   `/v1/players/steam-search`.
 * - Кэширует профили (SWR: 3 мин свежести, 15 мин stale), поиск (1 мин) и справочник
 *   героев (6 ч). В продакшне использует общий Redis `Cache`, а в автономном превью
 *   и тестах — встроенный ограниченный in-memory SWR-кэш с дедупликацией запросов.
 */

const DEADLOCK_API_BASE = 'https://api.deadlock-api.com/v1';
const DEADLOCK_ASSETS_BASE = 'https://assets.deadlock-api.com/v2';
const STEAM64_OFFSET = 76561197960265728n;
const MAX_ACCOUNT_ID = 0xffffffffn;

const PROFILE_TTL_MS = 3 * 60_000;
const PROFILE_STALE_MS = 15 * 60_000;
const SEARCH_TTL_MS = 60_000;
const HEROES_TTL_MS = 6 * 3_600_000;
const REFRESH_COOLDOWN_MS = 30_000;
const FETCH_TIMEOUT_MS = 12_000;
const MAX_HEROES = 8;
const MAX_MATCHES = 15;
const MAX_MATES = 8;
const MAX_MEM_ENTRIES = 300;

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
  networth_per_min?: number;
  damage_per_min?: number;
  last_hits_per_min?: number;
  accuracy?: number;
  crit_shot_rate?: number;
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

export interface HeroMeta {
  id: number;
  name: string;
  imageUrl: string | null;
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
  accuracyPct: number | null;
}

export interface DeadlockMatchSummary {
  matchId: number;
  heroId: number;
  heroName: string;
  heroImageUrl: string | null;
  win: boolean | null;
  abandoned: boolean;
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
  netWorth: number;
  lastHits: number;
  denies: number;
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

export interface DeadlockPlayerCard {
  accountId: number;
  name: string;
  avatarUrl: string | null;
  profileUrl: string | null;
  countryCode: string | null;
  matchesLast30d: number | null;
  rank: {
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
  topHeroes: DeadlockHeroSummary[];
  recentMatches: DeadlockMatchSummary[];
  mates: DeadlockMateSummary[];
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
  return {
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

/** Собирает нормализованную карточку игрока из сырых ответов `api.deadlock-api.com`. */
export function buildDeadlockPlayerCard(input: {
  accountId: number;
  profile: RawSteamProfile | null;
  rank: RawRankResponse | null;
  heroStats: readonly RawHeroStats[];
  matchHistory: readonly RawMatchEntry[];
  mateStats: readonly RawMateStats[];
  mateProfiles: ReadonlyMap<number, RawSteamProfile>;
  heroes: Readonly<Record<number, HeroMeta>>;
  partialWarnings?: readonly string[];
  now?: Date;
}): DeadlockPlayerCard {
  const { accountId, profile, rank, heroStats, matchHistory, mateStats, mateProfiles, heroes } = input;

  const validHeroes = heroStats.filter((row) => typeof row.hero_id === 'number' && safeNum(row.matches_played) > 0);

  let totalMatches = 0;
  let totalWins = 0;
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let nwWeighted = 0;
  let dmgWeighted = 0;

  const topHeroes: DeadlockHeroSummary[] = validHeroes
    .map((row) => {
      const heroId = row.hero_id!;
      const matches = Math.max(1, Math.trunc(safeNum(row.matches_played)));
      const wins = Math.min(matches, Math.max(0, Math.trunc(safeNum(row.wins))));
      const kills = Math.max(0, safeNum(row.kills));
      const deaths = Math.max(0, safeNum(row.deaths));
      const assists = Math.max(0, safeNum(row.assists));
      const nw = Math.max(0, safeNum(row.networth_per_min));
      const dmg = Math.max(0, safeNum(row.damage_per_min));
      const rawAcc = typeof row.accuracy === 'number' && Number.isFinite(row.accuracy) ? row.accuracy : null;
      const accuracyPct = rawAcc === null ? null : round1(rawAcc <= 1 ? rawAcc * 100 : rawAcc);

      totalMatches += matches;
      totalWins += wins;
      totalKills += kills;
      totalDeaths += deaths;
      totalAssists += assists;
      nwWeighted += nw * matches;
      dmgWeighted += dmg * matches;

      const meta = heroes[heroId];
      return {
        heroId,
        name: meta?.name ?? `Герой #${heroId}`,
        imageUrl: meta?.imageUrl ?? null,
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
        accuracyPct,
      };
    })
    .sort((a, b) => b.matches - a.matches || b.winrate - a.winrate || a.name.localeCompare(b.name, 'ru'))
    .slice(0, MAX_HEROES);

  const sortedMatches = [...matchHistory]
    .filter((entry) => typeof entry.match_id === 'number')
    .sort((a, b) => safeNum(b.start_time) - safeNum(a.start_time));

  const recentMatches: DeadlockMatchSummary[] = sortedMatches.slice(0, MAX_MATCHES).map((entry) => {
    const heroId = Math.trunc(safeNum(entry.hero_id));
    const meta = heroes[heroId];
    const kills = Math.max(0, Math.trunc(safeNum(entry.player_kills)));
    const deaths = Math.max(0, Math.trunc(safeNum(entry.player_deaths)));
    const assists = Math.max(0, Math.trunc(safeNum(entry.player_assists)));
    return {
      matchId: entry.match_id!,
      heroId,
      heroName: meta?.name ?? `Герой #${heroId}`,
      heroImageUrl: meta?.imageUrl ?? null,
      win: resolveMatchWin(entry),
      abandoned: safeNum(entry.abandoned_time_s) > 0,
      kills,
      deaths,
      assists,
      kda: round2((kills + assists) / Math.max(1, deaths)),
      netWorth: Math.max(0, Math.trunc(safeNum(entry.net_worth))),
      lastHits: Math.max(0, Math.trunc(safeNum(entry.last_hits))),
      denies: Math.max(0, Math.trunc(safeNum(entry.denies))),
      durationSec: Math.max(0, Math.trunc(safeNum(entry.match_duration_s))),
      startTime: Math.max(0, Math.trunc(safeNum(entry.start_time))),
      rankedDelta: typeof entry.ranked_delta === 'number' && Number.isFinite(entry.ranked_delta) ? entry.ranked_delta : null,
    };
  });

  // Если hero-stats пуст, но история матчей пришла — считаем сводные цифры по ней.
  if (totalMatches === 0 && sortedMatches.length > 0) {
    for (const entry of sortedMatches) {
      totalMatches += 1;
      if (resolveMatchWin(entry) === true) totalWins += 1;
      totalKills += Math.max(0, safeNum(entry.player_kills));
      totalDeaths += Math.max(0, safeNum(entry.player_deaths));
      totalAssists += Math.max(0, safeNum(entry.player_assists));
    }
  }

  const mates: DeadlockMateSummary[] = mateStats
    .filter((row) => typeof row.mate_id === 'number' && row.mate_id !== accountId && safeNum(row.matches_played) > 0)
    .sort((a, b) => safeNum(b.matches_played) - safeNum(a.matches_played) || safeNum(b.wins) - safeNum(a.wins))
    .slice(0, MAX_MATES)
    .map((row) => {
      const mateId = row.mate_id!;
      const matches = Math.max(1, Math.trunc(safeNum(row.matches_played)));
      const wins = Math.min(matches, Math.max(0, Math.trunc(safeNum(row.wins))));
      const mp = mateProfiles.get(mateId);
      return {
        accountId: mateId,
        name: mp?.personaname?.trim() || `Игрок #${mateId}`,
        avatarUrl: safeHttpUrl(mp?.avatarmedium ?? mp?.avatar ?? mp?.avatarfull),
        matches,
        wins,
        losses: matches - wins,
        winrate: round1((wins / matches) * 100),
      };
    });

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

  const divisor = Math.max(1, totalMatches);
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
      winrate: totalMatches > 0 ? round1((totalWins / totalMatches) * 100) : 0,
      avgKills: round1(totalKills / divisor),
      avgDeaths: round1(totalDeaths / divisor),
      avgAssists: round1(totalAssists / divisor),
      kda: round2((totalKills + totalAssists) / Math.max(1, totalDeaths)),
      networthPerMin: Math.round(nwWeighted / divisor),
      damagePerMin: Math.round(dmgWeighted / divisor),
    },
    topHeroes,
    recentMatches,
    mates,
    partialWarnings: [...(input.partialWarnings ?? [])],
    fetchedAt: (input.now ?? new Date()).toISOString(),
  };
}

export interface DeadlockStatsService {
  getPlayerCard(accountId: number, options?: { forceRefresh?: boolean }): Promise<DeadlockStatsResult>;
  searchPlayers(query: string): Promise<DeadlockSearchHit[]>;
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
    const response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  }

  async function loadHeroesMap(): Promise<Record<number, HeroMeta>> {
    try {
      const res = await cache.swr<Record<number, HeroMeta>>('deadlock:assets:heroes:v2', {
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
                map[h.id] = {
                  id: h.id,
                  name: h.name.trim(),
                  imageUrl: safeHttpUrl(
                    img?.icon_image_small_webp ??
                      img?.icon_hero_card_webp ??
                      img?.top_bar_vertical_image_webp ??
                      img?.icon_hero_card ??
                      img?.icon_image_small,
                  ),
                };
              }
              if (Object.keys(map).length === 0) throw new Error('Empty hero catalog');
              return map;
            } catch (error) {
              lastErr = error;
            }
          }
          // Бросаем наружу, чтобы сбойный пустой `{}` не закэшировался на 6 часов.
          throw lastErr instanceof Error ? lastErr : new Error('Failed to load hero catalog');
        },
      });
      return res.value;
    } catch {
      return {};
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

    const [steamList, rank, heroStats, matchHistory, mateStats, heroes] = await Promise.all([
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
      loadHeroesMap(),
    ]);

    if (warnings.length >= 5) {
      throw new Error('deadlock-api.com сейчас не отвечает. Попробуй обновить через минуту.');
    }

    const topMateIds = [...mateStats]
      .filter((m) => typeof m.mate_id === 'number' && m.mate_id !== accountId && safeNum(m.matches_played) > 0)
      .sort((a, b) => safeNum(b.matches_played) - safeNum(a.matches_played))
      .slice(0, MAX_MATES)
      .map((m) => m.mate_id!);

    const mateProfiles = new Map<number, RawSteamProfile>();
    if (topMateIds.length > 0) {
      const list = await safe<RawSteamProfile[]>(
        'ники тиммейтов',
        [],
        fetchJson<RawSteamProfile[]>(`${DEADLOCK_API_BASE}/players/steam?account_ids=${topMateIds.join(',')}`, true),
      );
      for (const item of list) {
        if (typeof item.account_id === 'number') mateProfiles.set(item.account_id, item);
      }
    }

    const profile = steamList.find((item) => item.account_id === accountId) ?? steamList[0] ?? null;
    return buildDeadlockPlayerCard({
      accountId,
      profile,
      rank,
      heroStats,
      matchHistory,
      mateStats,
      mateProfiles,
      heroes,
      partialWarnings: warnings,
    });
  }

  return {
    async getPlayerCard(accountId, opts = {}) {
      const now = Date.now();
      const canForce = Boolean(opts.forceRefresh) && now - (lastForced.get(accountId) ?? 0) >= REFRESH_COOLDOWN_MS;
      const cacheKey = `deadlock:player:v1:${accountId}`;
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
    },

    async searchPlayers(query) {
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
    },
  };
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatSouls(netWorth: number): string {
  if (netWorth >= 1000) return `${(netWorth / 1000).toFixed(1)}k`;
  return String(netWorth);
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

function winrateTone(wr: number): string {
  if (wr >= 55) return '#b8d94e';
  if (wr >= 50) return '#7fd6c2';
  if (wr >= 45) return '#e2b75b';
  return '#eb6a64';
}

const STATS_STYLE = `
:root {
  --bg: #03060f;
  --ink: #f6f3eb;
  --muted: rgba(242, 238, 230, 0.64);
  --faint: rgba(242, 238, 230, 0.36);
  --line: rgba(255, 255, 255, 0.11);
  --line-hi: rgba(255, 255, 255, 0.28);
  --card: rgba(9, 14, 25, 0.72);
  --accent: #b8d94e;
  --win: #9be05a;
  --loss: #ee6a64;
  --display: 'Unbounded', 'Segoe UI', system-ui, sans-serif;
  --sans: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; min-height: 100vh; color: var(--ink);
  background:
    radial-gradient(62% 52% at 18% 0%, rgba(154, 198, 62, 0.18), transparent 65%),
    radial-gradient(50% 44% at 86% 10%, rgba(56, 118, 168, 0.16), transparent 62%),
    #03060f;
  font: 400 14.5px/1.55 var(--sans); -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; cursor: pointer; }
.topbar {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  padding: 15px clamp(16px, 3.6vw, 44px);
  background: linear-gradient(180deg, rgba(3, 6, 15, 0.94) 55%, transparent);
  backdrop-filter: blur(16px);
}
.nav-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.4rem;
  padding: 0.42rem 0.86rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(9, 14, 25, 0.68);
  font-family: var(--mono); font-size: 0.65rem; letter-spacing: 0.08em; color: var(--muted);
  transition: color 0.2s, border-color 0.2s;
}
.chip:hover { color: var(--ink); border-color: var(--accent); }
.chip.hi { background: var(--accent); color: #090c12; border-color: transparent; font-weight: 600; }

.wrap { max-width: 1240px; margin: 0 auto; padding: 14px clamp(16px, 3.6vw, 44px) 84px; }
.eyebrow {
  margin: 0 0 0.5rem; display: inline-flex; align-items: center; gap: 0.55rem;
  font-family: var(--mono); font-size: 0.63rem; letter-spacing: 0.22em; text-transform: uppercase; color: var(--accent);
}
.eyebrow::before { content: ''; width: 18px; height: 1px; background: var(--accent); }
h1 { margin: 0; font-family: var(--display); font-weight: 600; font-size: clamp(1.65rem, 3.6vw, 2.75rem); letter-spacing: -0.04em; line-height: 1.04; }
h2 { margin: 0; font-family: var(--display); font-weight: 600; font-size: 1rem; letter-spacing: -0.02em; }

.search-bar {
  margin: 1.4rem 0 2rem; display: flex; gap: 0.6rem; flex-wrap: wrap;
}
.search-bar input {
  flex: 1 1 320px; padding: 0.82rem 1.2rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--card); color: var(--ink);
  font: inherit; font-size: 0.92rem; backdrop-filter: blur(18px);
}
.search-bar input:focus { outline: none; border-color: var(--accent); }
.search-bar button {
  padding: 0.82rem 1.5rem; border-radius: 999px; border: 0;
  background: var(--ink); color: #080c14; font-weight: 600; font-size: 0.84rem;
  transition: transform 0.2s, filter 0.2s;
}
.search-bar button:hover { transform: translateY(-1px); filter: brightness(1.06); }
.search-help { margin: -1.35rem 0 1.8rem; font-family: var(--mono); font-size: 0.63rem; letter-spacing: 0.08em; color: var(--faint); }

.notice {
  padding: 1rem 1.25rem; border-radius: 16px; margin-bottom: 1.4rem;
  border: 1px solid rgba(235, 168, 76, 0.38); background: rgba(42, 29, 12, 0.42);
  color: #f6dfb8; font-size: 0.86rem;
}
.notice.err { border-color: rgba(238, 106, 100, 0.45); background: rgba(54, 16, 18, 0.48); color: #ffd4d2; }

.hits { display: grid; grid-template-columns: repeat(auto-fill, minmax(265px, 1fr)); gap: 0.85rem; }
.hit {
  display: flex; align-items: center; gap: 0.9rem; padding: 0.88rem 1rem; border-radius: 16px;
  border: 1px solid var(--line); background: var(--card); backdrop-filter: blur(16px);
  transition: border-color 0.22s, transform 0.22s;
}
.hit:hover { border-color: var(--accent); transform: translateY(-2px); }
.av {
  width: 48px; height: 48px; border-radius: 12px; object-fit: cover; flex-shrink: 0;
  background: rgba(255, 255, 255, 0.06); border: 1px solid var(--line);
}
.hit-meta { min-width: 0; }
.hit-meta b { display: block; font-size: 0.92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hit-meta span { display: block; font-family: var(--mono); font-size: 0.62rem; color: var(--muted); margin-top: 0.14rem; }

.hero-card {
  display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap;
  padding: clamp(20px, 3vw, 32px); border-radius: 22px;
  border: 1px solid var(--line-hi); background: var(--card); backdrop-filter: blur(22px);
}
.hc-left { display: flex; align-items: center; gap: 1.25rem; min-width: 0; }
.hc-av {
  width: 82px; height: 82px; border-radius: 18px; object-fit: cover; flex-shrink: 0;
  border: 1px solid var(--line-hi); background: rgba(255, 255, 255, 0.05);
}
.hc-sub { display: flex; align-items: center; gap: 0.7rem; flex-wrap: wrap; margin-top: 0.45rem; font-family: var(--mono); font-size: 0.66rem; color: var(--muted); }
.hc-sub a { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.form-dots { display: inline-flex; gap: 4px; margin-top: 0.65rem; }
.fdot {
  width: 20px; height: 20px; border-radius: 6px; display: inline-flex; align-items: center; justify-content: center;
  font-family: var(--mono); font-size: 0.58rem; font-weight: 600;
}
.fdot.w { background: rgba(155, 224, 90, 0.2); color: var(--win); border: 1px solid rgba(155, 224, 90, 0.45); }
.fdot.l { background: rgba(238, 106, 100, 0.18); color: var(--loss); border: 1px solid rgba(238, 106, 100, 0.4); }
.fdot.u { background: rgba(255, 255, 255, 0.08); color: var(--muted); }

.rank-box {
  display: inline-flex; align-items: center; gap: 0.9rem;
  padding: 0.78rem 1.2rem; border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--rc, #b8d94e) 52%, transparent);
  background: color-mix(in srgb, var(--rc, #b8d94e) 10%, rgba(6, 10, 18, 0.78));
}
.rank-box img { width: 52px; height: 52px; object-fit: contain; }
.rank-box img.broken { display: none; }
.rank-box b { display: block; font-family: var(--display); font-size: 1.02rem; color: var(--rc, #b8d94e); }
.rank-box span { display: block; font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }

.kpis {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.85rem; margin-top: 1rem;
}
.kpi {
  padding: 1.1rem 1.25rem; border-radius: 18px;
  border: 1px solid var(--line); background: var(--card); backdrop-filter: blur(18px);
}
.kpi span { display: block; font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.16em; text-transform: uppercase; color: var(--faint); }
.kpi b { display: block; margin-top: 0.28rem; font-family: var(--display); font-size: 1.48rem; letter-spacing: -0.03em; }
.kpi small { display: block; margin-top: 0.2rem; font-family: var(--mono); font-size: 0.66rem; color: var(--muted); }
.bar { margin-top: 0.45rem; height: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: 999px; background: var(--bc, var(--accent)); }

.grid-2 { display: grid; grid-template-columns: 1.55fr 1fr; gap: 1rem; margin-top: 1.15rem; align-items: start; }
.panel {
  border-radius: 20px; border: 1px solid var(--line); background: var(--card);
  backdrop-filter: blur(18px); overflow: hidden;
}
.panel-head {
  display: flex; align-items: baseline; justify-content: space-between; gap: 0.8rem;
  padding: 1rem 1.25rem; border-bottom: 1px solid var(--line);
}
.panel-head span { font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--faint); }

.scroll-x { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
th {
  text-align: left; padding: 0.66rem 0.9rem; font-family: var(--mono); font-size: 0.58rem;
  letter-spacing: 0.14em; text-transform: uppercase; color: var(--faint);
  border-bottom: 1px solid var(--line); font-weight: 500;
}
td { padding: 0.68rem 0.9rem; border-bottom: 1px solid rgba(255, 255, 255, 0.05); white-space: nowrap; }
tr:last-child td { border-bottom: 0; }
.num { text-align: right; font-variant-numeric: tabular-nums; font-family: var(--mono); font-size: 0.78rem; }
.hcell { display: inline-flex; align-items: center; gap: 0.62rem; }
.hic {
  width: 32px; height: 32px; border-radius: 8px; object-fit: cover; flex-shrink: 0;
  background: rgba(255, 255, 255, 0.07);
}
.hic.broken { visibility: hidden; }
.wr-cell { min-width: 78px; }
.badge-res {
  display: inline-block; padding: 0.18rem 0.52rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.58rem; font-weight: 600; letter-spacing: 0.1em;
}
.badge-res.w { background: rgba(155, 224, 90, 0.16); color: var(--win); }
.badge-res.l { background: rgba(238, 106, 100, 0.16); color: var(--loss); }
.badge-res.u { background: rgba(255, 255, 255, 0.08); color: var(--muted); }
.sub-mono { display: block; font-family: var(--mono); font-size: 0.62rem; color: var(--faint); }
.delta-p { color: var(--win); font-family: var(--mono); font-size: 0.66rem; margin-left: 4px; }
.delta-n { color: var(--loss); font-family: var(--mono); font-size: 0.66rem; margin-left: 4px; }

.mates { padding: 0.5rem; display: grid; gap: 0.35rem; }
.mate {
  display: flex; align-items: center; justify-content: space-between; gap: 0.8rem;
  padding: 0.6rem 0.72rem; border-radius: 12px; transition: background-color 0.2s;
}
.mate:hover { background: rgba(255, 255, 255, 0.05); }
.mate-l { display: flex; align-items: center; gap: 0.68rem; min-width: 0; }
.mate-l img { width: 34px; height: 34px; border-radius: 9px; object-fit: cover; background: rgba(255, 255, 255, 0.07); }
.mate-l b { display: block; font-size: 0.84rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mate-r { text-align: right; min-width: 72px; font-family: var(--mono); font-size: 0.76rem; }

.empty-box { padding: 2.2rem 1.4rem; text-align: center; color: var(--muted); font-size: 0.9rem; }
.foot {
  margin-top: 2.6rem; padding-top: 1.1rem; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.12em; color: var(--faint);
}

@media (max-width: 960px) {
  .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .grid-2 { grid-template-columns: 1fr; }
}
`;

export function renderDeadlockStatsPage(options: {
  query?: string;
  searchHits?: readonly DeadlockSearchHit[];
  result?: DeadlockStatsResult | null;
  error?: string | null;
  draftUrl?: string | null;
}): string {
  const query = options.query ?? (options.result ? String(options.result.card.accountId) : '');
  const card = options.result?.card ?? null;
  const pageTitle = card ? `${card.name} — статистика Deadlock` : 'Статистика игроков Deadlock';

  let bodyHtml = '';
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
    bodyHtml += `<div class="panel"><div class="empty-box">Введи ник Steam, SteamID3, SteamID64 или ссылку <code>steamcommunity.com/profiles/...</code> — откроется ранг, топ-герои, винрейт, KDA, последние 15 матчей и частые тиммейты из <code>deadlock-api.com</code>.</div></div>`;
  }

  if (card && options.result) {
    if (card.partialWarnings.length > 0) {
      bodyHtml += `<div class="notice">Часть разделов временно не вернулась от API: ${escape(card.partialWarnings.join(', '))}.</div>`;
    }

    const formDots = card.recentMatches
      .slice(0, 10)
      .map((m) =>
        m.win === true
          ? '<span class="fdot w" title="Победа">W</span>'
          : m.win === false
            ? '<span class="fdot l" title="Поражение">L</span>'
            : '<span class="fdot u" title="Нет итога">·</span>',
      )
      .join('');

    const cacheLabel = options.result.stale
      ? `из кэша (обновляется в фоне · ${formatClock(options.result.storedAt)})`
      : options.result.cached
        ? `из кэша · ${formatClock(options.result.storedAt)}`
        : `обновлено сейчас · ${formatClock(options.result.storedAt)}`;

    const rankHtml = card.rank
      ? `<div class="rank-box" style="--rc:${escape(card.rank.color)}">
  <img src="${escape(card.rank.imageUrl)}" alt="${escape(card.rank.label)}" onerror="this.classList.add('broken')">
  <div><b>${escape(card.rank.label)}</b><span>${card.rank.estimated ? 'ср. ранг лобби' : 'ранг Deadlock'}</span></div>
</div>`
      : `<div class="rank-box" style="--rc:rgba(242,238,230,0.45)"><div><b>Нет ранга</b><span>калибровка / скрыт</span></div></div>`;

    const heroRows = card.topHeroes.length
      ? card.topHeroes
          .map((h) => {
            const tone = winrateTone(h.winrate);
            return `<tr>
  <td><span class="hcell">${h.imageUrl ? `<img class="hic" src="${escape(h.imageUrl)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : '<span class="hic"></span>'}<b>${escape(h.name)}</b></span></td>
  <td class="num">${h.matches}<span class="sub-mono">${h.wins}–${h.losses}</span></td>
  <td class="num wr-cell" style="color:${tone}">${h.winrate.toFixed(1)}%<div class="bar"><i style="width:${Math.min(100, h.winrate)}%;--bc:${tone}"></i></div></td>
  <td class="num">${h.kda.toFixed(2)}<span class="sub-mono">${h.avgKills}/${h.avgDeaths}/${h.avgAssists}</span></td>
  <td class="num">${h.networthPerMin}<span class="sub-mono">${h.damagePerMin} dmg</span></td>
</tr>`;
          })
          .join('\n')
      : '<tr><td colspan="5" class="empty-box">Данных по героям пока нет.</td></tr>';

    const matesHtml = card.mates.length
      ? `<div class="mates">${card.mates
          .map((m) => {
            const tone = winrateTone(m.winrate);
            return `<a class="mate" href="/deadlock/player/${m.accountId}">
  <span class="mate-l">${m.avatarUrl ? `<img src="${escape(m.avatarUrl)}" alt="" loading="lazy">` : '<img class="hic broken" alt="">'}<span><b>${escape(m.name)}</b><span class="sub-mono">${m.matches} игр · ${m.wins}–${m.losses}</span></span></span>
  <span class="mate-r" style="color:${tone}">${m.winrate.toFixed(1)}%<div class="bar"><i style="width:${Math.min(100, m.winrate)}%;--bc:${tone}"></i></div></span>
</a>`;
          })
          .join('\n')}</div>`
      : '<div class="empty-box">Пока нет тиммейтов с 2+ совместными матчами.</div>';

    const matchRows = card.recentMatches.length
      ? card.recentMatches
          .map((m) => {
            const cls = m.win === true ? 'w' : m.win === false ? 'l' : 'u';
            const resText = m.abandoned ? 'ЛИВ' : m.win === true ? 'WIN' : m.win === false ? 'LOSS' : '—';
            const delta =
              m.rankedDelta !== null && m.rankedDelta !== 0
                ? `<span class="${m.rankedDelta > 0 ? 'delta-p' : 'delta-n'}">${m.rankedDelta > 0 ? '+' : ''}${m.rankedDelta}</span>`
                : '';
            return `<tr>
  <td><span class="hcell">${m.heroImageUrl ? `<img class="hic" src="${escape(m.heroImageUrl)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : '<span class="hic"></span>'}<span><b>${escape(m.heroName)}</b><span class="sub-mono">#${m.matchId}</span></span></span></td>
  <td><span class="badge-res ${cls}">${resText}</span>${delta}</td>
  <td class="num">${m.kills} / ${m.deaths} / ${m.assists}<span class="sub-mono">KDA ${m.kda.toFixed(2)}</span></td>
  <td class="num">${escape(formatSouls(m.netWorth))}</td>
  <td class="num">${m.lastHits} / ${m.denies}</td>
  <td class="num">${escape(formatDuration(m.durationSec))}</td>
  <td class="num">${escape(formatDateTime(m.startTime))}</td>
</tr>`;
          })
          .join('\n')
      : '<tr><td colspan="7" class="empty-box">История матчей пуста или ещё не проиндексирована.</td></tr>';

    const wrTone = winrateTone(card.totals.winrate);
    bodyHtml += `<section class="hero-card">
  <div class="hc-left">
    ${card.avatarUrl ? `<img class="hc-av" src="${escape(card.avatarUrl)}" alt="${escape(card.name)}">` : '<div class="hc-av"></div>'}
    <div>
      <h1>${escape(card.name)}</h1>
      <div class="hc-sub">
        <span>ID ${card.accountId}</span>
        ${card.countryCode ? `<span>${escape(card.countryCode)}</span>` : ''}
        ${card.matchesLast30d !== null ? `<span>${card.matchesLast30d} матчей за 30д</span>` : ''}
        ${card.profileUrl ? `<a href="${escape(card.profileUrl)}" target="_blank" rel="noopener noreferrer">Steam ↗</a>` : ''}
        <span>${escape(cacheLabel)}</span>
      </div>
      ${formDots ? `<div class="form-dots" aria-label="Последние матчи">${formDots}</div>` : ''}
    </div>
  </div>
  <div class="nav-row">
    ${rankHtml}
    <a class="chip" href="/deadlock/player/${card.accountId}?refresh=1">↻ Обновить</a>
  </div>
</section>

<section class="kpis">
  <div class="kpi"><span>Матчи</span><b>${card.totals.matches}</b><small>${card.totals.wins} побед · ${card.totals.losses} поражений</small></div>
  <div class="kpi"><span>Винрейт</span><b style="color:${wrTone}">${card.totals.winrate.toFixed(1)}%</b><div class="bar"><i style="width:${Math.min(100, card.totals.winrate)}%;--bc:${wrTone}"></i></div></div>
  <div class="kpi"><span>Средний KDA</span><b>${card.totals.kda.toFixed(2)}</b><small>${card.totals.avgKills} / ${card.totals.avgDeaths} / ${card.totals.avgAssists}</small></div>
  <div class="kpi"><span>Темп в минуту</span><b>${card.totals.networthPerMin}</b><small>душ/мин · ${card.totals.damagePerMin} урона/мин</small></div>
</section>

<div class="grid-2">
  <section class="panel">
    <div class="panel-head"><h2>Топ-герои</h2><span>по количеству игр</span></div>
    <div class="scroll-x"><table>
      <thead><tr><th>Герой</th><th class="num">Игры</th><th class="num">WR</th><th class="num">KDA</th><th class="num">NW/мин</th></tr></thead>
      <tbody>${heroRows}</tbody>
    </table></div>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>Частые тиммейты</h2><span>от 2 совместных</span></div>
    ${matesHtml}
  </section>
</div>

<section class="panel" style="margin-top:1.15rem">
  <div class="panel-head"><h2>Последние матчи</h2><span>до ${MAX_MATCHES} игр</span></div>
  <div class="scroll-x"><table>
    <thead><tr><th>Герой</th><th>Итог</th><th class="num">K / D / A</th><th class="num">Души</th><th class="num">LH / DN</th><th class="num">Время</th><th class="num">Дата</th></tr></thead>
    <tbody>${matchRows}</tbody>
  </table></div>
</section>`;
  }

  const inv = scanModelInventory();

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(pageTitle)}</title>
<meta name="theme-color" content="#03060f">
${FONT_LINKS}
${buildThreeImportMap(inv.hasLocalThree)}
<style>${STATS_STYLE}
.ambient-gl{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block}
.wrap{position:relative;z-index:5}</style>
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
    <a class="chip" href="/leaderboard/deadlock">Лидерборд</a>
    ${options.draftUrl ? `<a class="chip hi" href="${escape(options.draftUrl)}">Драфт ↗</a>` : ''}
  </div>
</header>
<main class="wrap">
  <p class="eyebrow">Deadlock API · Кэшируемый профиль</p>
  ${card ? '' : '<h1>Статистика игрока</h1>'}
  <form class="search-bar" action="/deadlock/player" method="get">
    <input type="search" name="q" value="${escape(query)}" placeholder="Ник Steam, SteamID3, SteamID64 или ссылка steamcommunity.com/profiles/…" autocomplete="off" required>
    <button type="submit">Найти профиль →</button>
  </form>
  <p class="search-help">Кэш профиля: 3 мин свежести (до 15 мин мгновенная выдача с фоновым обновлением) · Источник: deadlock-api.com</p>
  ${bodyHtml}
  <footer class="foot"><span>Данные игроков — api.deadlock-api.com</span><span>${escape(SERVER_CREDIT)}</span></footer>
</main>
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
        const result = await service.getPlayerCard(accountId, { forceRefresh: request.query.refresh === '1' });
        return reply
          .header('cache-control', 'private, max-age=30')
          .type('text/html; charset=utf-8')
          .send(renderDeadlockStatsPage({ result, draftUrl }));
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
}
