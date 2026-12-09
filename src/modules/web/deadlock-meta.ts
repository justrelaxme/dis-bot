import { normalizeDeadlockRank } from '../identity/ranks/deadlock.js';
import { normalizeDeadlockTeam } from '../tournaments/services/deadlock-verify.js';
import type { DeadlockPlayerCard, HeroMeta } from './deadlock-stats.js';

export interface RawGlobalHeroStat {
  hero_id?: number;
  wins?: number;
  losses?: number;
  matches?: number;
  total_kills?: number;
  total_deaths?: number;
  total_assists?: number;
  total_net_worth?: number;
  total_denies?: number;
  total_player_damage?: number;
  total_boss_damage?: number;
  total_shots_hit?: number;
  total_shots_missed?: number;
}

export interface RawHeroSynergy {
  hero_id1?: number;
  hero_id2?: number;
  wins?: number;
  matches_played?: number;
}

export interface RawHeroCounter {
  hero_id?: number;
  enemy_hero_id?: number;
  wins?: number;
  matches_played?: number;
}

export interface RawRankDistRow {
  badge?: number;
  rank?: number;
  subrank?: number;
  players?: number;
}

export interface RawLaneMatchupRow {
  assigned_lane?: number;
  hero_ids?: number[];
  enemy_hero_ids?: number[];
  wins?: number;
  matches_played?: number;
  net_worth_diff?: number;
}

export interface RawHeroBuildStat {
  hero_id?: number;
  hero_build_id?: number;
  wins?: number;
  losses?: number;
  matches?: number;
  players?: number;
}

export interface RawHeroBuildEntry {
  hero_build?: {
    hero_id?: number;
    hero_build_id?: number;
    author_account_id?: number;
    last_updated_timestamp?: number;
    name?: string;
    description?: string;
    version?: number;
  };
}

export interface RawUpgradeItem {
  id?: number;
  name?: string;
  image?: string;
  image_webp?: string;
  shop_image?: string;
  shop_image_webp?: string;
  item_slot_type?: string;
  item_tier?: number;
}

interface RawMatchPlayerItem {
  game_time_s?: number;
  item_id?: number;
  sold_time_s?: number;
}

interface RawVec3 {
  x?: number;
  y?: number;
  z?: number;
}

interface RawMatchDeathDetail {
  game_time_s?: number;
  time_to_kill_s?: number;
  killer_player_slot?: number;
  death_duration_s?: number;
  death_pos?: RawVec3;
  killer_pos?: RawVec3;
}

export interface DeadlockMapMeta {
  radius: number;
  imageUrl: string | null;
}

export const DEFAULT_DEADLOCK_MAP: DeadlockMapMeta = {
  radius: 10752,
  imageUrl: 'https://assets-bucket.deadlock-api.com/assets-api-res/images/maps/minimap_midtown_mid.png',
};

export interface RawActiveMatch {
  match_id?: number;
  start_time?: number;
  net_worth_team_0?: number;
  net_worth_team_1?: number;
  spectators?: number;
  match_mode_parsed?: string;
  game_mode_parsed?: string;
  region_mode_parsed?: string;
  match_score?: number;
  players?: { account_id?: number; team?: number | string | null; hero_id?: number; abandoned?: boolean | null }[];
}

export interface RawMatchMetadataResponse {
  match_info?: RawMatchInfo;
  banned_hero_ids?: number[];
}

interface RawMatchInfo {
  match_id?: number;
  duration_s?: number;
  winning_team?: number | string | null;
  start_time?: number;
  average_badge_team0?: number | null;
  average_badge_team1?: number | null;
  mid_boss?: { team_killed?: number | null; team_claimed?: number | null; destroyed_time_s?: number | null }[];
  players?: RawMatchPlayer[];
}

interface RawMatchPlayerStat {
  time_stamp_s?: number;
  net_worth?: number;
  gold_lane_creep?: number;
  gold_lane_creep_orbs?: number;
  gold_neutral_creep?: number;
  gold_neutral_creep_orbs?: number;
  gold_player?: number;
  gold_player_orbs?: number;
  gold_boss?: number;
  gold_boss_orb?: number;
  gold_treasure?: number;
  gold_death_loss?: number;
  player_damage?: number;
  boss_damage?: number;
  player_healing?: number;
  teammate_healing?: number;
  damage_mitigated?: number;
  shots_hit?: number;
  shots_missed?: number;
  hero_bullets_hit?: number;
  hero_bullets_hit_crit?: number;
  level?: number;
}

interface RawMatchPlayer {
  account_id?: number;
  player_slot?: number;
  hero_id?: number;
  team?: number | string | null;
  assigned_lane?: number | null;
  kills?: number;
  deaths?: number;
  assists?: number;
  net_worth?: number;
  last_hits?: number;
  denies?: number;
  level?: number;
  mvp_rank?: number | null;
  abandon_match_time_s?: number | null;
  stats?: RawMatchPlayerStat[];
  items?: RawMatchPlayerItem[];
  death_details?: RawMatchDeathDetail[];
}

export interface GlobalHeroMeta {
  heroId: number;
  matches: number;
  winrate: number;
  kda: number;
  accuracyPct: number | null;
  avgDenies: number;
  avgDamage: number;
  avgObjDamage: number;
  avgNetWorth: number;
}

/** Компактная запись пары союзников для кэша Redis. */
export interface CompactPairStat {
  a: number;
  b: number;
  m: number;
  w: number;
}

export interface PersonalBanTip {
  enemyHeroId: number;
  enemyName: string;
  enemyImageUrl: string | null;
  matchupWinrate: number;
  edgeLoss: number;
  matches: number;
  worstAgainst: string;
}

export interface DuoComboTip {
  heroA: { id: number; name: string; imageUrl: string | null; playerMatches: number; playerWinrate: number | null };
  heroB: { id: number; name: string; imageUrl: string | null; playerMatches: number; playerWinrate: number | null };
  duoWinrate: number;
  synergyLift: number;
  globalMatches: number;
  score: number;
  inBothPools: boolean;
}

export interface DuoConflict {
  heroId: number;
  name: string;
  imageUrl: string | null;
  matchesA: number;
  wrA: number;
  matchesB: number;
  wrB: number;
}

export interface DuoPlanReport {
  shared: { matches: number; wins: number; losses: number; winrate: number } | null;
  conflicts: DuoConflict[];
  poolCombos: DuoComboTip[];
  metaCombos: DuoComboTip[];
}

export interface CompareMetricRow {
  label: string;
  valA: number | null;
  valB: number | null;
  textA: string;
  textB: string;
  winner: 'a' | 'b' | 'tie';
  pctA: number;
  pctB: number;
}

export interface SharedHeroCompareRow {
  heroId: number;
  name: string;
  imageUrl: string | null;
  matchesA: number;
  wrA: number;
  kdaA: number;
  matchesB: number;
  wrB: number;
  kdaB: number;
  winner: 'a' | 'b' | 'tie';
}

export interface CompareReport {
  winsA: number;
  winsB: number;
  ties: number;
  rows: CompareMetricRow[];
  categories: { label: string; winner: 'a' | 'b' | 'tie'; note: string }[];
  sharedHeroes: SharedHeroCompareRow[];
  verdict: string;
}

export interface MatchGoldBreakdown {
  lane: number;
  neutrals: number;
  players: number;
  objectives: number;
  treasure: number;
  deathLoss: number;
  total: number;
}

export interface DeadlockMatchPlayerRow {
  accountId: number;
  slot: number;
  name: string;
  heroId: number;
  heroName: string;
  heroImageUrl: string | null;
  side: 'amber' | 'sapphire';
  lane: number | null;
  kills: number;
  deaths: number;
  assists: number;
  kda: number;
  netWorth: number;
  soulsPerMin: number;
  playerDamage: number;
  damageSharePct: number;
  objDamage: number;
  healing: number;
  mitigated: number;
  lastHits: number;
  denies: number;
  level: number;
  accuracyPct: number | null;
  critPct: number | null;
  mvpRank: number | null;
  abandoned: boolean;
  gold: MatchGoldBreakdown;
  items: MatchItemSlot[];
  itemEvents: MatchItemTimelineEvent[];
  timeDeadSec: number;
  avgTtkSec: number | null;
}

/** Компактный бакет распределения игроков по бейджам для Redis. */
export interface RankDistBucket {
  b: number;
  r: number;
  s: number;
  p: number;
}

export interface RankTierBucket {
  rank: number;
  name: string;
  color: string;
  players: number;
  pct: number;
  isPlayer: boolean;
}

export interface RankPercentileSummary {
  badge: number;
  label: string;
  totalPlayers: number;
  percentileBetter: number;
  topPct: number;
  tiers: RankTierBucket[];
}

/** Компактная строка матчапа дуо-линии для кэша Redis. */
export interface CompactLaneStat {
  h: number[];
  e: number[];
  m: number;
  w: number;
  nw: number;
}

export interface LaneThreatTip {
  enemyHeroId: number;
  enemyName: string;
  enemyImageUrl: string | null;
  laneWinrate: number;
  avgNwDiff: number;
  matches: number;
  againstMain: string;
}

export interface HeroBuildTip {
  buildId: number;
  heroId: number;
  heroName: string;
  name: string;
  winrate: number;
  matches: number;
  players: number;
  updatedAt: number | null;
}

/** Компактный справочник предметов-апгрейдов для кэша Redis. */
export interface UpgradeItemMeta {
  id: number;
  n: string;
  i: string | null;
  s: 'w' | 'v' | 's' | 'o';
  t: number;
}

export interface MatchItemSlot {
  id: number;
  name: string;
  imageUrl: string | null;
  slot: 'weapon' | 'vitality' | 'spirit' | 'other';
  tier: number;
  boughtSec: number;
  boughtLabel: string;
}

export interface MatchItemTimelineEvent extends MatchItemSlot {
  soldSec: number | null;
  soldLabel: string | null;
}

export interface MatchPacingPoint {
  sec: number;
  label: string;
  nw: number;
  dmg: number;
  obj: number;
}

export interface MatchPacingMark {
  min: 10 | 20 | 30;
  nw: number;
  avgNw: number;
  leadNw: number;
  dmg: number;
  avgDmg: number;
}

export interface MatchPlayerPacing {
  accountId: number;
  slot: number;
  name: string;
  heroName: string;
  side: 'amber' | 'sapphire';
  lane: number | null;
  points: MatchPacingPoint[];
  marks: MatchPacingMark[];
}

export interface MatchLobbyPacingPoint {
  sec: number;
  label: string;
  avgNw: number;
  maxNw: number;
  avgDmg: number;
  maxDmg: number;
  avgObj: number;
  maxObj: number;
}

export interface MatchDeathEvent {
  sec: number;
  label: string;
  victimSlot: number;
  victimAccountId: number;
  victimName: string;
  victimHero: string;
  victimSide: 'amber' | 'sapphire';
  killerSlot: number | null;
  killerAccountId: number | null;
  killerName: string;
  killerHero: string | null;
  ttkSec: number | null;
  respawnSec: number;
  dx: number | null;
  dy: number | null;
  kx: number | null;
  ky: number | null;
}

export interface ActiveMatchPlayer {
  accountId: number;
  side: 'amber' | 'sapphire';
  heroId: number;
  heroName: string;
  heroImageUrl: string | null;
  abandoned: boolean;
}

export interface ActiveMatchSummary {
  matchId: number;
  startTime: number;
  amberNw: number;
  sapphireNw: number;
  spectators: number;
  matchScore: number;
  region: string;
  mode: string;
  amber: ActiveMatchPlayer[];
  sapphire: ActiveMatchPlayer[];
}

export interface ClubMemberInput {
  userId: string;
  discordName: string;
  accountId: number;
  card: DeadlockPlayerCard;
}

export interface ClubMemberRow {
  userId: string;
  discordName: string;
  accountId: number;
  steamName: string;
  avatarUrl: string | null;
  rankLabel: string;
  rankColor: string;
  rankBadge: number;
  topPct: number | null;
  impactScore: number;
  impactGrade: string;
  archetype: string;
  matchesAll: number;
  winrateAll: number;
  matches7d: number;
  winrate7d: number | null;
  matches30d: number;
  winrate30d: number | null;
  kda: number;
  networthPerMin: number;
  objDamagePerMin: number;
  accuracyPct: number | null;
  streakKind: 'w' | 'l' | null;
  streakCount: number;
  topHero: string | null;
  liveMatchId: number | null;
}

export interface ClubDuoRow {
  accountIdA: number;
  nameA: string;
  accountIdB: number;
  nameB: string;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
}

export interface ClubRecord {
  tag: string;
  holder: string;
  accountId: number;
  value: string;
  detail: string;
  matchId?: number;
}

export interface ClubAward {
  icon: string;
  title: string;
  winner: string;
  accountId: number | null;
  stat: string;
  note: string;
  tone: 'gold' | 'lime' | 'blue' | 'loss';
}

export interface DeadlockClubReport {
  generatedAt: string;
  periodLabel: string;
  memberCount: number;
  liveCount: number;
  members: ClubMemberRow[];
  duos: ClubDuoRow[];
  records: ClubRecord[];
  awards: ClubAward[];
}

export interface MatchDeathBucket {
  minLabel: string;
  amberDeaths: number;
  sapphireDeaths: number;
}

export type MetaTier = 'S' | 'A' | 'B' | 'C' | 'D';

export interface MetaHeroTierRow {
  heroId: number;
  name: string;
  imageUrl: string | null;
  matches: number;
  pickRatePct: number;
  winrate: number;
  kda: number;
  accuracyPct: number | null;
  avgDamage: number;
  avgObjDamage: number;
  avgDenies: number;
  score: number;
  tier: MetaTier;
}

export interface MetaDuoRow {
  heroA: { id: number; name: string; imageUrl: string | null };
  heroB: { id: number; name: string; imageUrl: string | null };
  duoWinrate: number;
  synergyLift: number;
  matches: number;
}

export interface MetaCounterRow {
  hero: { id: number; name: string; imageUrl: string | null };
  counter: { id: number; name: string; imageUrl: string | null };
  matchupWinrate: number;
  edgeLoss: number;
  matches: number;
}

export interface MetaPageReport {
  totalHeroMatches: number;
  approxMatches: number;
  heroes: MetaHeroTierRow[];
  topDuos: MetaDuoRow[];
  topCounters: MetaCounterRow[];
}

export interface DeadlockMatchTimelinePoint {
  sec: number;
  label: string;
  amberNw: number;
  sapphireNw: number;
  lead: number;
}

export interface DeadlockMatchDetail {
  matchId: number;
  startTime: number;
  durationSec: number;
  winner: 'amber' | 'sapphire' | null;
  amberBadge: string | null;
  sapphireBadge: string | null;
  amberKills: number;
  sapphireKills: number;
  amberSouls: number;
  sapphireSouls: number;
  amberDamage: number;
  sapphireDamage: number;
  amberGold: MatchGoldBreakdown;
  sapphireGold: MatchGoldBreakdown;
  midBosses: { sec: number; label: string; side: 'amber' | 'sapphire' | null }[];
  bannedHeroes: { id: number; name: string; imageUrl: string | null }[];
  timeline: DeadlockMatchTimelinePoint[];
  peakAmber: { lead: number; label: string };
  peakSapphire: { lead: number; label: string };
  comebackSouls: number | null;
  highlights: { tag: string; player: string; hero: string; value: string; side: 'amber' | 'sapphire' }[];
  amber: DeadlockMatchPlayerRow[];
  sapphire: DeadlockMatchPlayerRow[];
  deathTimeline: MatchDeathBucket[];
  deathEvents: MatchDeathEvent[];
  mapRadius: number;
  mapImageUrl: string | null;
  lobbyPacing: MatchLobbyPacingPoint[];
  playerPacing: MatchPlayerPacing[];
}

export type HeroResolver = (heroId: number) => HeroMeta | null;

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function r2(v: number): number {
  return Math.round(v * 100) / 100;
}

function fmtMmSs(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function fmtCompact(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return String(Math.round(v));
}

function badgeLabel(badge: number | null | undefined): string | null {
  if (typeof badge !== 'number' || badge < 11) return null;
  const info = normalizeDeadlockRank({ badge });
  if (!info?.tier || !info.division) return null;
  const name = info.tier.charAt(0) + info.tier.slice(1).toLowerCase();
  return `${name} ${info.division}`;
}

export function parseGlobalHeroMeta(rows: readonly RawGlobalHeroStat[]): Record<number, GlobalHeroMeta> {
  const out: Record<number, GlobalHeroMeta> = {};
  for (const row of rows) {
    const heroId = row.hero_id;
    const matches = Math.max(0, num(row.matches));
    if (typeof heroId !== 'number' || matches < 50) continue;
    const wins = Math.min(matches, Math.max(0, num(row.wins)));
    const kills = Math.max(0, num(row.total_kills));
    const deaths = Math.max(1, num(row.total_deaths));
    const assists = Math.max(0, num(row.total_assists));
    const hits = Math.max(0, num(row.total_shots_hit));
    const missed = Math.max(0, num(row.total_shots_missed));
    out[heroId] = {
      heroId,
      matches,
      winrate: r1((wins / matches) * 100),
      kda: r2((kills + assists) / deaths),
      accuracyPct: hits + missed > 0 ? r1((hits / (hits + missed)) * 100) : null,
      avgDenies: r1(Math.max(0, num(row.total_denies)) / matches),
      avgDamage: Math.round(Math.max(0, num(row.total_player_damage)) / matches),
      avgObjDamage: Math.round(Math.max(0, num(row.total_boss_damage)) / matches),
      avgNetWorth: Math.round(Math.max(0, num(row.total_net_worth)) / matches),
    };
  }
  return out;
}

export function parseHeroSynergies(rows: readonly RawHeroSynergy[]): CompactPairStat[] {
  const out: CompactPairStat[] = [];
  for (const row of rows) {
    const a = row.hero_id1;
    const b = row.hero_id2;
    const m = Math.trunc(num(row.matches_played));
    if (typeof a !== 'number' || typeof b !== 'number' || a === b || m < 100) continue;
    const wins = Math.min(m, Math.max(0, num(row.wins)));
    out.push({ a, b, m, w: r2((wins / m) * 100) });
  }
  return out;
}

export function parseHeroCounters(rows: readonly RawHeroCounter[]): CompactPairStat[] {
  const out: CompactPairStat[] = [];
  for (const row of rows) {
    const a = row.hero_id;
    const b = row.enemy_hero_id;
    const m = Math.trunc(num(row.matches_played));
    if (typeof a !== 'number' || typeof b !== 'number' || a === b || m < 100) continue;
    const wins = Math.min(m, Math.max(0, num(row.wins)));
    out.push({ a, b, m, w: r2((wins / m) * 100) });
  }
  return out;
}

/**
 * Выбирает топ-5 самых неудобных врагов против главных героев игрока с поправкой
 * на базовый глобальный винрейт каждого мейна (ищет реальные контрпики, а не просто имбу).
 */
export function computePersonalBans(
  mains: readonly { heroId: number; name: string; matches: number }[],
  counters: readonly CompactPairStat[],
  meta: Readonly<Record<number, GlobalHeroMeta>>,
  resolveHero: HeroResolver,
): PersonalBanTip[] {
  const top = mains.filter((h) => h.matches >= 2).slice(0, 3);
  if (top.length === 0 || counters.length === 0) return [];

  const mainIds = new Set(top.map((h) => h.heroId));
  const weightById = new Map(top.map((h) => [h.heroId, Math.max(1, h.matches)]));
  const nameById = new Map(top.map((h) => [h.heroId, h.name]));

  const agg = new Map<number, { wrSum: number; dropSum: number; wTotal: number; games: number; worstDrop: number; worstMain: string }>();
  for (const row of counters) {
    if (!mainIds.has(row.a)) continue;
    const wt = weightById.get(row.a) ?? 1;
    const baseWr = meta[row.a]?.winrate ?? 50;
    const drop = baseWr - row.w;
    if (drop <= 0.3 && row.w >= 49.5) continue;
    const cur = agg.get(row.b) ?? { wrSum: 0, dropSum: 0, wTotal: 0, games: 0, worstDrop: -99, worstMain: '' };
    cur.wrSum += row.w * wt;
    cur.dropSum += drop * wt;
    cur.wTotal += wt;
    cur.games += row.m;
    if (drop > cur.worstDrop) {
      cur.worstDrop = drop;
      cur.worstMain = nameById.get(row.a) ?? `#${row.a}`;
    }
    agg.set(row.b, cur);
  }

  return [...agg.entries()]
    .map(([enemyHeroId, v]) => {
      const hm = resolveHero(enemyHeroId);
      const matchupWinrate = r1(v.wrSum / v.wTotal);
      const edgeLoss = r1(v.dropSum / v.wTotal);
      return {
        enemyHeroId,
        enemyName: hm?.name ?? `Герой #${enemyHeroId}`,
        enemyImageUrl: hm?.imageUrl ?? null,
        matchupWinrate,
        edgeLoss,
        matches: v.games,
        worstAgainst: v.worstMain,
      };
    })
    .filter((x) => x.edgeLoss > 0.6 || x.matchupWinrate < 48.5)
    .sort((a, b) => b.edgeLoss + (50 - b.matchupWinrate) * 0.45 - (a.edgeLoss + (50 - a.matchupWinrate) * 0.45))
    .slice(0, 5);
}

/**
 * Подбирает лучшие синергичные связки героев под пару игроков с учётом их личных пулов,
 * глобального дуо-винрейта и чистого прироста синергии (`duoWR - (wrA + wrB - 50)`).
 */
export function computeDuoPlan(
  cardA: DeadlockPlayerCard,
  cardB: DeadlockPlayerCard,
  synergies: readonly CompactPairStat[],
  meta: Readonly<Record<number, GlobalHeroMeta>>,
  resolveHero: HeroResolver,
): DuoPlanReport {
  const mateRow = cardA.mates.find((m) => m.accountId === cardB.accountId);
  const shared = mateRow
    ? { matches: mateRow.matches, wins: mateRow.wins, losses: mateRow.losses, winrate: mateRow.winrate }
    : null;

  const mapA = new Map(cardA.topHeroes.map((h) => [h.heroId, h]));
  const mapB = new Map(cardB.topHeroes.map((h) => [h.heroId, h]));

  const conflicts: DuoConflict[] = [];
  for (const hA of cardA.topHeroes.slice(0, 5)) {
    const hB = mapB.get(hA.heroId);
    if (hB && hA.matches >= 4 && hB.matches >= 4) {
      conflicts.push({
        heroId: hA.heroId,
        name: hA.name,
        imageUrl: hA.imageUrl,
        matchesA: hA.matches,
        wrA: hA.winrate,
        matchesB: hB.matches,
        wrB: hB.winrate,
      });
    }
  }
  conflicts.sort((x, y) => y.matchesA + y.matchesB - (x.matchesA + x.matchesB));

  const poolSetA = new Set(cardA.topHeroes.slice(0, 10).map((h) => h.heroId));
  const poolSetB = new Set(cardB.topHeroes.slice(0, 10).map((h) => h.heroId));
  const topMainsA = new Set(cardA.topHeroes.slice(0, 4).map((h) => h.heroId));
  const topMainsB = new Set(cardB.topHeroes.slice(0, 4).map((h) => h.heroId));

  const buildTip = (idA: number, idB: number, row: CompactPairStat, inBoth: boolean): DuoComboTip => {
    const hA = mapA.get(idA);
    const hB = mapB.get(idB);
    const resA = resolveHero(idA);
    const resB = resolveHero(idB);
    const baseA = meta[idA]?.winrate ?? 50;
    const baseB = meta[idB]?.winrate ?? 50;
    const lift = r1(row.w - (baseA + baseB - 50));
    const comfortA = hA ? Math.min(4.5, Math.log2(hA.matches + 1) * 0.9) + (hA.winrate - 50) * 0.16 : 0;
    const comfortB = hB ? Math.min(4.5, Math.log2(hB.matches + 1) * 0.9) + (hB.winrate - 50) * 0.16 : 0;
    const score = r2(row.w + lift * 1.45 + (inBoth ? (comfortA + comfortB) * 0.75 : (comfortA + comfortB) * 0.35));
    return {
      heroA: {
        id: idA,
        name: hA?.name ?? resA?.name ?? `Герой #${idA}`,
        imageUrl: hA?.imageUrl ?? resA?.imageUrl ?? null,
        playerMatches: hA?.matches ?? 0,
        playerWinrate: hA ? hA.winrate : null,
      },
      heroB: {
        id: idB,
        name: hB?.name ?? resB?.name ?? `Герой #${idB}`,
        imageUrl: hB?.imageUrl ?? resB?.imageUrl ?? null,
        playerMatches: hB?.matches ?? 0,
        playerWinrate: hB ? hB.winrate : null,
      },
      duoWinrate: r1(row.w),
      synergyLift: lift,
      globalMatches: row.m,
      score,
      inBothPools: inBoth,
    };
  };

  const poolRaw: DuoComboTip[] = [];
  const metaRaw: DuoComboTip[] = [];

  for (const row of synergies) {
    if (poolSetA.has(row.a) && poolSetB.has(row.b)) poolRaw.push(buildTip(row.a, row.b, row, true));
    if (poolSetA.has(row.b) && poolSetB.has(row.a)) poolRaw.push(buildTip(row.b, row.a, row, true));
    if (topMainsA.has(row.a) || topMainsB.has(row.b)) metaRaw.push(buildTip(row.a, row.b, row, poolSetA.has(row.a) && poolSetB.has(row.b)));
    if (topMainsA.has(row.b) || topMainsB.has(row.a)) metaRaw.push(buildTip(row.b, row.a, row, poolSetA.has(row.b) && poolSetB.has(row.a)));
  }

  const dedupePick = (list: DuoComboTip[]): DuoComboTip[] => {
    list.sort((x, y) => y.score - x.score);
    const seen = new Set<string>();
    const usedA = new Map<number, number>();
    const usedB = new Map<number, number>();
    const out: DuoComboTip[] = [];
    for (const item of list) {
      const key = `${item.heroA.id}:${item.heroB.id}`;
      if (seen.has(key)) continue;
      if ((usedA.get(item.heroA.id) ?? 0) >= 3 || (usedB.get(item.heroB.id) ?? 0) >= 3) continue;
      seen.add(key);
      usedA.set(item.heroA.id, (usedA.get(item.heroA.id) ?? 0) + 1);
      usedB.set(item.heroB.id, (usedB.get(item.heroB.id) ?? 0) + 1);
      out.push(item);
      if (out.length >= 8) break;
    }
    return out;
  };

  const metaFallback =
    metaRaw.length > 0
      ? metaRaw
      : synergies.slice(0, 60).map((row) => buildTip(row.a, row.b, row, false));

  return {
    shared,
    conflicts: conflicts.slice(0, 4),
    poolCombos: dedupePick(poolRaw),
    metaCombos: dedupePick(metaFallback),
  };
}

/** Сравнивает двух игроков Deadlock по 10 метрикам, 3 категориям и общим героям. */
export function computeCompareReport(a: DeadlockPlayerCard, b: DeadlockPlayerCard): CompareReport {
  const recA = a.advanced.periods.find((p) => p.key === 'last20');
  const recB = b.advanced.periods.find((p) => p.key === 'last20');

  const specs: { label: string; a: number | null; b: number | null; fmt: (v: number) => string; lowerBetter?: boolean; eps: number }[] = [
    { label: 'Винрейт · всё время', a: a.totals.matches > 0 ? a.totals.winrate : null, b: b.totals.matches > 0 ? b.totals.winrate : null, fmt: (v) => `${v.toFixed(1)}%`, eps: 0.4 },
    { label: 'Форма · посл. 20', a: recA && recA.matches > 0 ? recA.winrate : null, b: recB && recB.matches > 0 ? recB.winrate : null, fmt: (v) => `${v.toFixed(1)}%`, eps: 0.5 },
    { label: 'Индекс формы', a: a.totals.matches > 0 ? a.advanced.impactScore : null, b: b.totals.matches > 0 ? b.advanced.impactScore : null, fmt: (v) => `${Math.round(v)}`, eps: 1 },
    { label: 'Боевой KDA', a: a.totals.matches > 0 ? a.totals.kda : null, b: b.totals.matches > 0 ? b.totals.kda : null, fmt: (v) => v.toFixed(2), eps: 0.08 },
    { label: 'Урон / мин', a: a.totals.damagePerMin > 0 ? a.totals.damagePerMin : null, b: b.totals.damagePerMin > 0 ? b.totals.damagePerMin : null, fmt: (v) => `${Math.round(v)}`, eps: 15 },
    { label: 'Души / мин', a: a.totals.networthPerMin > 0 ? a.totals.networthPerMin : null, b: b.totals.networthPerMin > 0 ? b.totals.networthPerMin : null, fmt: (v) => `${Math.round(v)}`, eps: 18 },
    { label: 'Урон по объектам / м', a: a.advanced.objDamagePerMin > 0 ? a.advanced.objDamagePerMin : null, b: b.advanced.objDamagePerMin > 0 ? b.advanced.objDamagePerMin : null, fmt: (v) => `${Math.round(v)}`, eps: 8 },
    { label: 'Смертей / матч', a: a.totals.matches > 0 ? a.totals.avgDeaths : null, b: b.totals.matches > 0 ? b.totals.avgDeaths : null, fmt: (v) => v.toFixed(1), lowerBetter: true, eps: 0.2 },
    { label: 'Точность стрельбы', a: a.advanced.accuracyPct, b: b.advanced.accuracyPct, fmt: (v) => `${v.toFixed(1)}%`, eps: 0.5 },
    { label: 'Криты / хедшоты', a: a.advanced.critPct, b: b.advanced.critPct, fmt: (v) => `${v.toFixed(1)}%`, eps: 0.4 },
  ];

  let winsA = 0;
  let winsB = 0;
  let ties = 0;
  const rows: CompareMetricRow[] = specs.map((s) => {
    let winner: 'a' | 'b' | 'tie' = 'tie';
    if (s.a !== null && s.b !== null && Math.abs(s.a - s.b) > s.eps) {
      winner = s.lowerBetter ? (s.a < s.b ? 'a' : 'b') : s.a > s.b ? 'a' : 'b';
    }
    if (winner === 'a') winsA += 1;
    else if (winner === 'b') winsB += 1;
    else ties += 1;
    const peak = Math.max(s.a ?? 0, s.b ?? 0, 0.001);
    return {
      label: s.label,
      valA: s.a,
      valB: s.b,
      textA: s.a !== null ? s.fmt(s.a) : '—',
      textB: s.b !== null ? s.fmt(s.b) : '—',
      winner,
      pctA: s.a !== null ? Math.max(8, Math.round((s.a / peak) * 100)) : 0,
      pctB: s.b !== null ? Math.max(8, Math.round((s.b / peak) * 100)) : 0,
    };
  });

  const rad = (c: DeadlockPlayerCard, key: string): number => c.advanced.radar.find((x) => x.key === key)?.score ?? 50;
  const cat = (label: string, sA: number, sB: number, note: string): { label: string; winner: 'a' | 'b' | 'tie'; note: string } => ({
    label,
    winner: Math.abs(sA - sB) <= 3 ? 'tie' : sA > sB ? 'a' : 'b',
    note,
  });
  const categories = [
    cat('Механика', rad(a, 'aim') + rad(a, 'damage'), rad(b, 'aim') + rad(b, 'damage'), 'Точность + ДПС'),
    cat('Макро и темп', rad(a, 'farm') + rad(a, 'objectives'), rad(b, 'farm') + rad(b, 'objectives'), 'Фарм душ + объекты'),
    cat('Выживаемость', rad(a, 'survival') + rad(a, 'fight'), rad(b, 'survival') + rad(b, 'fight'), 'Смертность + KDA'),
  ];

  const byB = new Map(b.topHeroes.map((h) => [h.heroId, h]));
  const sharedHeroes: SharedHeroCompareRow[] = [];
  for (const hA of a.topHeroes) {
    const hB = byB.get(hA.heroId);
    if (!hB) continue;
    const scoreA = hA.winrate + hA.kda * 2.2;
    const scoreB = hB.winrate + hB.kda * 2.2;
    sharedHeroes.push({
      heroId: hA.heroId,
      name: hA.name,
      imageUrl: hA.imageUrl,
      matchesA: hA.matches,
      wrA: hA.winrate,
      kdaA: hA.kda,
      matchesB: hB.matches,
      wrB: hB.winrate,
      kdaB: hB.kda,
      winner: Math.abs(scoreA - scoreB) <= 1.2 ? 'tie' : scoreA > scoreB ? 'a' : 'b',
    });
  }
  sharedHeroes.sort((x, y) => Math.min(y.matchesA, y.matchesB) - Math.min(x.matchesA, x.matchesB) || y.matchesA + y.matchesB - (x.matchesA + x.matchesB));

  const verdict =
    winsA > winsB
      ? `${a.name} забирает дуэль ${winsA}:${winsB} по ключевым метрикам.`
      : winsB > winsA
        ? `${b.name} забирает дуэль ${winsB}:${winsA} по ключевым метрикам.`
        : `Равная дуэль ${winsA}:${winsB} — у игроков сопоставимый общий уровень.`;

  return { winsA, winsB, ties, rows, categories, sharedHeroes: sharedHeroes.slice(0, 10), verdict };
}

function emptyGold(): MatchGoldBreakdown {
  return { lane: 0, neutrals: 0, players: 0, objectives: 0, treasure: 0, deathLoss: 0, total: 0 };
}

function addGold(dst: MatchGoldBreakdown, src: MatchGoldBreakdown): void {
  dst.lane += src.lane;
  dst.neutrals += src.neutrals;
  dst.players += src.players;
  dst.objectives += src.objectives;
  dst.treasure += src.treasure;
  dst.deathLoss += src.deathLoss;
  dst.total += src.total;
}

const RANK_TIERS: readonly { rank: number; name: string; color: string }[] = [
  { rank: 1, name: 'Initiate', color: '#8c8d94' },
  { rank: 2, name: 'Seeker', color: '#b07659' },
  { rank: 3, name: 'Alchemist', color: '#6fa9d8' },
  { rank: 4, name: 'Arcanist', color: '#5ec78c' },
  { rank: 5, name: 'Ritualist', color: '#d99b43' },
  { rank: 6, name: 'Emissary', color: '#d95763' },
  { rank: 7, name: 'Archon', color: '#b972f5' },
  { rank: 8, name: 'Oracle', color: '#e5be4b' },
  { rank: 9, name: 'Phantom', color: '#7c6ef6' },
  { rank: 10, name: 'Ascendant', color: '#ff5a7e' },
  { rank: 11, name: 'Eternus', color: '#c8ff2e' },
];

export function parseRankDistribution(rows: readonly RawRankDistRow[]): RankDistBucket[] {
  const out: RankDistBucket[] = [];
  for (const row of rows) {
    const b = Math.trunc(num(row.badge));
    const r = Math.trunc(num(row.rank));
    const s = Math.trunc(num(row.subrank));
    const p = Math.max(0, Math.trunc(num(row.players)));
    if (b < 11 || r < 1 || r > 11 || p <= 0) continue;
    out.push({ b, r, s, p });
  }
  out.sort((a, b) => a.b - b.b);
  return out;
}

/** Считает долю игроков ниже указанного бейджа Deadlock и распределение по 11 дивизионам. */
export function computeRankPercentile(
  badge: number | null,
  label: string | null,
  buckets: readonly RankDistBucket[],
): RankPercentileSummary | null {
  if (typeof badge !== 'number' || badge < 11 || buckets.length === 0) return null;
  let total = 0;
  let below = 0;
  let at = 0;
  const byRank = new Map<number, number>();
  let playerRank = Math.floor(badge / 10);

  for (const b of buckets) {
    total += b.p;
    byRank.set(b.r, (byRank.get(b.r) ?? 0) + b.p);
    if (b.b < badge) below += b.p;
    else if (b.b === badge) {
      at += b.p;
      playerRank = b.r;
    }
  }
  if (total <= 0) return null;

  const percentileBetter = r1(Math.min(99.9, Math.max(0.1, ((below + at * 0.5) / total) * 100)));
  const topPct = r1(Math.min(99.9, Math.max(0.1, 100 - percentileBetter)));
  const tiers: RankTierBucket[] = RANK_TIERS.map((t) => {
    const players = byRank.get(t.rank) ?? 0;
    return {
      rank: t.rank,
      name: t.name,
      color: t.color,
      players,
      pct: r1((players / total) * 100),
      isPlayer: t.rank === playerRank,
    };
  });

  return {
    badge,
    label: label ?? badgeLabel(badge) ?? `Бейдж ${badge}`,
    totalPlayers: total,
    percentileBetter,
    topPct,
    tiers,
  };
}

export function parseLaneMatchups(rows: readonly RawLaneMatchupRow[]): CompactLaneStat[] {
  const out: CompactLaneStat[] = [];
  for (const row of rows) {
    const h = Array.isArray(row.hero_ids) ? row.hero_ids.filter((x): x is number => typeof x === 'number' && x > 0) : [];
    const e = Array.isArray(row.enemy_hero_ids) ? row.enemy_hero_ids.filter((x): x is number => typeof x === 'number' && x > 0) : [];
    const m = Math.trunc(num(row.matches_played));
    if (h.length === 0 || e.length === 0 || m < 100) continue;
    const wins = Math.min(m, Math.max(0, num(row.wins)));
    out.push({ h, e, m, w: r2((wins / m) * 100), nw: Math.round(num(row.net_worth_diff)) });
  }
  return out;
}

/** Определяет 5 самых тяжёлых оппонентов на линии (по WR и разнице душ на 15-й минуте) для топ-3 мейнов. */
export function computeLaneThreats(
  mains: readonly { heroId: number; name: string; matches: number }[],
  lanes: readonly CompactLaneStat[],
  resolveHero: HeroResolver,
): LaneThreatTip[] {
  const top = mains.filter((h) => h.matches >= 2).slice(0, 3);
  if (top.length === 0 || lanes.length === 0) return [];

  const agg = new Map<number, { wrSum: number; nwSum: number; wTotal: number; games: number; worstSev: number; againstMain: string }>();
  for (const row of lanes) {
    for (const main of top) {
      if (!row.h.includes(main.heroId)) continue;
      const wt = Math.max(1, main.matches) * Math.log2(row.m + 1);
      const sev = (50 - row.w) * 1.15 + Math.max(0, -row.nw) / 140;
      for (const enemyId of row.e) {
        if (enemyId === main.heroId) continue;
        const cur = agg.get(enemyId) ?? { wrSum: 0, nwSum: 0, wTotal: 0, games: 0, worstSev: -99, againstMain: main.name };
        cur.wrSum += row.w * wt;
        cur.nwSum += row.nw * wt;
        cur.wTotal += wt;
        cur.games += row.m;
        if (sev > cur.worstSev) {
          cur.worstSev = sev;
          cur.againstMain = main.name;
        }
        agg.set(enemyId, cur);
      }
    }
  }

  return [...agg.entries()]
    .map(([enemyHeroId, v]) => {
      const hm = resolveHero(enemyHeroId);
      return {
        enemyHeroId,
        enemyName: hm?.name ?? `Герой #${enemyHeroId}`,
        enemyImageUrl: hm?.imageUrl ?? null,
        laneWinrate: r1(v.wrSum / v.wTotal),
        avgNwDiff: Math.round(v.nwSum / v.wTotal),
        matches: v.games,
        againstMain: v.againstMain,
      };
    })
    .filter((x) => x.avgNwDiff <= -80 || x.laneWinrate < 49.2)
    .sort((a, b) => (50 - b.laneWinrate) * 1.15 + Math.max(0, -b.avgNwDiff) / 140 - ((50 - a.laneWinrate) * 1.15 + Math.max(0, -a.avgNwDiff) / 140))
    .slice(0, 5);
}

/** Выбирает до 3 сильных и актуальных билдов героя по байесовскому винрейту и выборке. */
export function pickTopHeroBuilds(
  heroId: number,
  heroName: string,
  statsRows: readonly RawHeroBuildStat[],
  catalogRows: readonly RawHeroBuildEntry[],
): HeroBuildTip[] {
  const byId = new Map<number, { wins: number; matches: number; players: number }>();
  for (const row of statsRows) {
    const id = Math.trunc(num(row.hero_build_id));
    const matches = Math.max(0, Math.trunc(num(row.matches)));
    if (id <= 0 || matches <= 0) continue;
    const wins = Math.min(matches, Math.max(0, Math.trunc(num(row.wins))));
    const players = Math.max(0, Math.trunc(num(row.players)));
    const cur = byId.get(id) ?? { wins: 0, matches: 0, players: 0 };
    cur.wins += wins;
    cur.matches += matches;
    cur.players += players;
    byId.set(id, cur);
  }

  const names = new Map<number, { name: string; updatedAt: number | null }>();
  for (const entry of catalogRows) {
    const hb = entry.hero_build;
    const id = Math.trunc(num(hb?.hero_build_id));
    const title = typeof hb?.name === 'string' ? hb.name.trim() : '';
    if (id <= 0 || !title) continue;
    const ts = typeof hb?.last_updated_timestamp === 'number' && hb.last_updated_timestamp > 0 ? Math.trunc(hb.last_updated_timestamp) : null;
    names.set(id, { name: title, updatedAt: ts });
  }

  const all = [...byId.entries()];
  const strict = all.filter(([, v]) => v.matches >= 150);
  const pool = strict.length >= 2 ? strict : all.filter(([, v]) => v.matches >= 25);

  return pool
    .map(([buildId, v]) => {
      const meta = names.get(buildId);
      const bayes = (v.wins + 100) / (v.matches + 200);
      const score = bayes + (meta ? 0.016 : 0) + Math.min(0.012, Math.log10(v.matches) * 0.0022);
      return {
        score,
        tip: {
          buildId,
          heroId,
          heroName,
          name: meta?.name ?? `Билд #${buildId}`,
          winrate: r1((v.wins / v.matches) * 100),
          matches: v.matches,
          players: v.players,
          updatedAt: meta?.updatedAt ?? null,
        } satisfies HeroBuildTip,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.tip);
}

function shortItemSlot(raw: string | undefined): 'w' | 'v' | 's' | 'o' {
  const s = (raw ?? '').toLowerCase();
  if (s === 'weapon') return 'w';
  if (s === 'vitality') return 'v';
  if (s === 'spirit') return 's';
  return 'o';
}

function expandItemSlot(code: 'w' | 'v' | 's' | 'o'): MatchItemSlot['slot'] {
  if (code === 'w') return 'weapon';
  if (code === 'v') return 'vitality';
  if (code === 's') return 'spirit';
  return 'other';
}

export function parseUpgradeItems(rows: readonly RawUpgradeItem[]): Record<number, UpgradeItemMeta> {
  const out: Record<number, UpgradeItemMeta> = {};
  for (const row of rows) {
    const id = Math.trunc(num(row.id));
    const name = typeof row.name === 'string' ? row.name.trim() : '';
    if (id <= 0 || !name) continue;
    const img = row.shop_image_webp || row.image_webp || row.shop_image || row.image || null;
    const tier = Math.max(1, Math.min(4, Math.trunc(num(row.item_tier) || 1)));
    out[id] = { id, n: name, i: typeof img === 'string' && img.length > 0 ? img : null, s: shortItemSlot(row.item_slot_type), t: tier };
  }
  return out;
}

/** Собирает глобальный тир-лист S–D, лучшие дуо-связки и жёсткие контрпики патча. */
export function buildMetaReport(
  meta: Readonly<Record<number, GlobalHeroMeta>>,
  synergies: readonly CompactPairStat[],
  counters: readonly CompactPairStat[],
  resolveHero: HeroResolver,
): MetaPageReport {
  const entries = Object.values(meta);
  const totalHeroMatches = entries.reduce((sum, e) => sum + e.matches, 0);
  const approxMatches = Math.max(1, Math.round(totalHeroMatches / 12));
  const avgWr = entries.length > 0 ? entries.reduce((sum, e) => sum + e.winrate, 0) / entries.length : 50;

  const scored = entries
    .map((m) => {
      const hm = resolveHero(m.heroId);
      const pickRatePct = r1((m.matches / approxMatches) * 100);
      const popAdj = Math.min(1.8, Math.max(-1.2, Math.log10(Math.max(0.5, pickRatePct) / 18) * 1.4));
      const score = r2(m.winrate - avgWr + popAdj);
      return {
        heroId: m.heroId,
        name: hm?.name ?? `Герой #${m.heroId}`,
        imageUrl: hm?.imageUrl ?? null,
        matches: m.matches,
        pickRatePct,
        winrate: m.winrate,
        kda: m.kda,
        accuracyPct: m.accuracyPct,
        avgDamage: m.avgDamage,
        avgObjDamage: m.avgObjDamage,
        avgDenies: m.avgDenies,
        score,
        tier: 'B' as MetaTier,
      };
    })
    .sort((a, b) => b.score - a.score || b.winrate - a.winrate);

  const n = scored.length;
  for (let i = 0; i < n; i += 1) {
    const row = scored[i]!;
    const frac = n <= 1 ? 0 : i / n;
    row.tier = frac < 0.14 ? 'S' : frac < 0.37 ? 'A' : frac < 0.67 ? 'B' : frac < 0.87 ? 'C' : 'D';
  }

  const heroRef = (id: number) => {
    const hm = resolveHero(id);
    return { id, name: hm?.name ?? `Герой #${id}`, imageUrl: hm?.imageUrl ?? null };
  };

  const topDuos: MetaDuoRow[] = synergies
    .filter((row) => row.m >= 250)
    .map((row) => {
      const baseA = meta[row.a]?.winrate ?? 50;
      const baseB = meta[row.b]?.winrate ?? 50;
      return {
        heroA: heroRef(row.a),
        heroB: heroRef(row.b),
        duoWinrate: r1(row.w),
        synergyLift: r1(row.w - (baseA + baseB - 50)),
        matches: row.m,
      };
    })
    .sort((a, b) => b.synergyLift - a.synergyLift || b.duoWinrate - a.duoWinrate)
    .slice(0, 8);

  const topCounters: MetaCounterRow[] = counters
    .filter((row) => row.m >= 250)
    .map((row) => {
      const baseA = meta[row.a]?.winrate ?? 50;
      return {
        hero: heroRef(row.a),
        counter: heroRef(row.b),
        matchupWinrate: r1(row.w),
        edgeLoss: r1(baseA - row.w),
        matches: row.m,
      };
    })
    .filter((x) => x.edgeLoss > 0)
    .sort((a, b) => b.edgeLoss - a.edgeLoss || a.matchupWinrate - b.matchupWinrate)
    .slice(0, 8);

  return { totalHeroMatches, approxMatches, heroes: scored, topDuos, topCounters };
}

function coord(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null;
}

function prettyGameMode(gameMode: string | undefined, matchMode: string | undefined): string {
  const g = (gameMode ?? '').toLowerCase();
  if (g.includes('brawl')) return 'Street Brawl';
  if (g.includes('ranked')) return 'Ranked';
  if (matchMode && matchMode.trim()) return matchMode.trim();
  return 'Standard';
}

export function parseActiveMatches(rows: readonly RawActiveMatch[], resolveHero: HeroResolver): ActiveMatchSummary[] {
  const out: ActiveMatchSummary[] = [];
  for (const row of rows) {
    const matchId = Math.trunc(num(row.match_id));
    if (matchId <= 0 || !Array.isArray(row.players) || row.players.length === 0) continue;
    const amber: ActiveMatchPlayer[] = [];
    const sapphire: ActiveMatchPlayer[] = [];
    for (const p of row.players) {
      const heroId = Math.trunc(num(p.hero_id));
      const hm = resolveHero(heroId);
      const side = normalizeDeadlockTeam(p.team) ?? 'amber';
      const entry: ActiveMatchPlayer = {
        accountId: Math.max(0, Math.trunc(num(p.account_id))),
        side,
        heroId,
        heroName: hm?.name ?? `Герой #${heroId}`,
        heroImageUrl: hm?.imageUrl ?? null,
        abandoned: Boolean(p.abandoned),
      };
      if (side === 'amber') amber.push(entry);
      else sapphire.push(entry);
    }
    out.push({
      matchId,
      startTime: Math.max(0, Math.trunc(num(row.start_time))),
      amberNw: Math.max(0, Math.trunc(num(row.net_worth_team_0))),
      sapphireNw: Math.max(0, Math.trunc(num(row.net_worth_team_1))),
      spectators: Math.max(0, Math.trunc(num(row.spectators))),
      matchScore: Math.max(0, Math.trunc(num(row.match_score))),
      region: (row.region_mode_parsed ?? 'other').trim().toLowerCase() || 'other',
      mode: prettyGameMode(row.game_mode_parsed, row.match_mode_parsed),
      amber,
      sapphire,
    });
  }
  out.sort((a, b) => b.spectators - a.spectators || b.matchScore - a.matchScore);
  return out.slice(0, 60);
}

/** Собирает клубный рейтинг, внутренние дуо-стаки, рекорды и номинации дайджеста сервера. */
export function buildClubReport(
  entries: readonly ClubMemberInput[],
  activeMatches: readonly ActiveMatchSummary[] = [],
  now = new Date(),
): DeadlockClubReport {
  const liveByAccount = new Map<number, number>();
  for (const m of activeMatches) {
    for (const p of [...m.amber, ...m.sapphire]) {
      if (p.accountId > 0 && !liveByAccount.has(p.accountId)) liveByAccount.set(p.accountId, m.matchId);
    }
  }

  const members: ClubMemberRow[] = entries.map((e) => {
    const c = e.card;
    const p7 = c.advanced.periods.find((p) => p.key === '7d');
    const p30 = c.advanced.periods.find((p) => p.key === '30d');
    return {
      userId: e.userId,
      discordName: e.discordName,
      accountId: e.accountId,
      steamName: c.name,
      avatarUrl: c.avatarUrl,
      rankLabel: c.rank?.label ?? 'Нет ранга',
      rankColor: c.rank?.color ?? '#9aa3b2',
      rankBadge: c.rank?.badge ?? 0,
      topPct: c.metaSummary.rankPercentile?.topPct ?? null,
      impactScore: Math.round(c.advanced.impactScore),
      impactGrade: c.advanced.impactGrade,
      archetype: c.advanced.archetype,
      matchesAll: c.totals.matches,
      winrateAll: c.totals.winrate,
      matches7d: p7?.matches ?? 0,
      winrate7d: p7 && p7.matches > 0 ? p7.winrate : null,
      matches30d: p30?.matches ?? 0,
      winrate30d: p30 && p30.matches > 0 ? p30.winrate : null,
      kda: c.totals.kda,
      networthPerMin: Math.round(c.totals.networthPerMin),
      objDamagePerMin: Math.round(c.advanced.objDamagePerMin),
      accuracyPct: c.advanced.accuracyPct,
      streakKind: c.advanced.streak.kind,
      streakCount: c.advanced.streak.count,
      topHero: c.topHeroes[0]?.name ?? null,
      liveMatchId: liveByAccount.get(e.accountId) ?? null,
    };
  });

  members.sort(
    (a, b) =>
      Number(b.liveMatchId !== null) - Number(a.liveMatchId !== null) ||
      b.rankBadge - a.rankBadge ||
      b.impactScore - a.impactScore ||
      b.winrateAll - a.winrateAll,
  );

  const byAcc = new Map(entries.map((e) => [e.accountId, e]));
  const duoMap = new Map<string, ClubDuoRow>();
  for (const e of entries) {
    for (const mate of e.card.mates) {
      const other = byAcc.get(mate.accountId);
      if (!other || mate.accountId === e.accountId || mate.matches < 2) continue;
      const [lo, hi] = e.accountId < mate.accountId ? [e, other] : [other, e];
      const key = `${lo.accountId}:${hi.accountId}`;
      const prev = duoMap.get(key);
      if (!prev || mate.matches > prev.matches) {
        duoMap.set(key, {
          accountIdA: lo.accountId,
          nameA: lo.card.name,
          accountIdB: hi.accountId,
          nameB: hi.card.name,
          matches: mate.matches,
          wins: mate.wins,
          losses: mate.losses,
          winrate: mate.winrate,
        });
      }
    }
  }
  const duos = [...duoMap.values()].sort((a, b) => b.winrate * 0.6 + Math.log2(b.matches + 1) * 8 - (a.winrate * 0.6 + Math.log2(a.matches + 1) * 8)).slice(0, 8);

  const records: ClubRecord[] = [];
  let bestKills: { name: string; accountId: number; kills: number; hero: string; kda: string; matchId: number } | null = null;
  let bestMatchKda: { name: string; accountId: number; score: number; hero: string; kda: string; matchId: number } | null = null;
  let bestWinStreak: { name: string; accountId: number; count: number } | null = null;
  for (const e of entries) {
    if (e.card.advanced.streak.bestWin >= 3 && (!bestWinStreak || e.card.advanced.streak.bestWin > bestWinStreak.count)) {
      bestWinStreak = { name: e.card.name, accountId: e.accountId, count: e.card.advanced.streak.bestWin };
    }
    for (const m of e.card.recentMatches) {
      const kdaTxt = `${m.kills}/${m.deaths}/${m.assists}`;
      if (!bestKills || m.kills > bestKills.kills) {
        bestKills = { name: e.card.name, accountId: e.accountId, kills: m.kills, hero: m.heroName, kda: kdaTxt, matchId: m.matchId };
      }
      const sc = (m.kills + m.assists) / Math.max(1, m.deaths);
      if (m.kills + m.assists >= 8 && (!bestMatchKda || sc > bestMatchKda.score)) {
        bestMatchKda = { name: e.card.name, accountId: e.accountId, score: sc, hero: m.heroName, kda: kdaTxt, matchId: m.matchId };
      }
    }
  }
  if (bestKills && bestKills.kills > 0) {
    records.push({ tag: 'Фраги за матч', holder: bestKills.name, accountId: bestKills.accountId, value: String(bestKills.kills), detail: `${bestKills.hero} · ${bestKills.kda}`, matchId: bestKills.matchId });
  }
  if (bestMatchKda) {
    records.push({ tag: 'Лучший KDA матча', holder: bestMatchKda.name, accountId: bestMatchKda.accountId, value: r1(bestMatchKda.score).toFixed(1), detail: `${bestMatchKda.hero} · ${bestMatchKda.kda}`, matchId: bestMatchKda.matchId });
  }
  const topFarm = [...members].filter((m) => m.networthPerMin > 0).sort((a, b) => b.networthPerMin - a.networthPerMin)[0];
  if (topFarm) {
    records.push({ tag: 'Фарм душ / мин', holder: topFarm.steamName, accountId: topFarm.accountId, value: `${topFarm.networthPerMin}`, detail: `${topFarm.matchesAll} матчей` });
  }
  if (bestWinStreak) {
    records.push({ tag: 'Рекорд винстрика', holder: bestWinStreak.name, accountId: bestWinStreak.accountId, value: `${bestWinStreak.count}W`, detail: 'подряд по истории' });
  }
  const topAccRec = [...members].filter((m) => m.accuracyPct !== null).sort((a, b) => (b.accuracyPct ?? 0) - (a.accuracyPct ?? 0))[0];
  if (topAccRec && topAccRec.accuracyPct !== null) {
    records.push({ tag: 'Точность стрельбы', holder: topAccRec.steamName, accountId: topAccRec.accountId, value: `${topAccRec.accuracyPct.toFixed(1)}%`, detail: topAccRec.topHero ?? 'всё время' });
  }

  const active7 = members.filter((m) => m.matches7d >= 2);
  const active30 = members.filter((m) => m.matches30d >= 3);
  const use7 = active7.length >= 1;
  const use30 = !use7 && active30.length >= 1;
  const periodLabel = use7 ? 'за 7 дней' : use30 ? 'за 30 дней' : 'за всё время';

  const awards: ClubAward[] = [];
  const pool = use7 ? active7 : use30 ? active30 : members.filter((m) => m.matchesAll > 0);
  const mvp = [...pool].sort((a, b) => {
    const wa = use7 ? (a.winrate7d ?? 0) : use30 ? (a.winrate30d ?? 0) : a.winrateAll;
    const wb = use7 ? (b.winrate7d ?? 0) : use30 ? (b.winrate30d ?? 0) : b.winrateAll;
    return wb * 1.2 + b.impactScore * 0.45 - (wa * 1.2 + a.impactScore * 0.45);
  })[0];
  if (mvp) {
    const wr = use7 ? (mvp.winrate7d ?? mvp.winrateAll) : use30 ? (mvp.winrate30d ?? mvp.winrateAll) : mvp.winrateAll;
    const cnt = use7 ? mvp.matches7d : use30 ? mvp.matches30d : mvp.matchesAll;
    awards.push({ icon: '👑', title: `MVP (${periodLabel})`, winner: mvp.steamName, accountId: mvp.accountId, stat: `${wr.toFixed(1)}% WR`, note: `${cnt} игр · грейд ${mvp.impactGrade}`, tone: 'gold' });
  }
  const grinder = [...members]
    .filter((m) => (use7 ? m.matches7d : use30 ? m.matches30d : m.matchesAll) > 0)
    .sort((a, b) => (use7 ? b.matches7d - a.matches7d : use30 ? b.matches30d - a.matches30d : b.matchesAll - a.matchesAll))[0];
  if (grinder) {
    const cnt = use7 ? grinder.matches7d : use30 ? grinder.matches30d : grinder.matchesAll;
    awards.push({ icon: '🔥', title: 'Главный работяга', winner: grinder.steamName, accountId: grinder.accountId, stat: `${cnt} игр`, note: periodLabel, tone: 'lime' });
  }
  if (topAccRec && topAccRec.accuracyPct !== null) {
    awards.push({ icon: '🎯', title: 'Снайпер клуба', winner: topAccRec.steamName, accountId: topAccRec.accountId, stat: `${topAccRec.accuracyPct.toFixed(1)}%`, note: `KDA ${topAccRec.kda.toFixed(2)}`, tone: 'blue' });
  }
  const siege = [...members].filter((m) => m.objDamagePerMin > 0).sort((a, b) => b.objDamagePerMin - a.objDamagePerMin)[0];
  if (siege) {
    awards.push({ icon: '🗼', title: 'Осадник', winner: siege.steamName, accountId: siege.accountId, stat: `${siege.objDamagePerMin}/м`, note: 'урон по объектам', tone: 'gold' });
  }
  if (duos[0]) {
    awards.push({ icon: '✦', title: 'Лучший дуо-стак', winner: `${duos[0].nameA} + ${duos[0].nameB}`, accountId: duos[0].accountIdA, stat: `${duos[0].winrate.toFixed(0)}% WR`, note: `${duos[0].matches} совместных игр`, tone: 'lime' });
  }
  const cold = [...members].filter((m) => m.streakKind === 'l' && m.streakCount >= 3).sort((a, b) => b.streakCount - a.streakCount)[0];
  if (cold) {
    awards.push({ icon: '🧊', title: 'Тильт-алерт', winner: cold.steamName, accountId: cold.accountId, stat: `${cold.streakCount}L подряд`, note: 'нужен перерыв и дуо', tone: 'loss' });
  } else {
    const hot = [...members].filter((m) => m.streakKind === 'w' && m.streakCount >= 3).sort((a, b) => b.streakCount - a.streakCount)[0];
    if (hot) {
      awards.push({ icon: '⚡', title: 'Горячая серия', winner: hot.steamName, accountId: hot.accountId, stat: `${hot.streakCount}W подряд`, note: hot.topHero ?? 'на ходу', tone: 'lime' });
    }
  }

  return {
    generatedAt: now.toISOString(),
    periodLabel,
    memberCount: members.length,
    liveCount: members.filter((m) => m.liveMatchId !== null).length,
    members,
    duos,
    records,
    awards,
  };
}

export function buildMatchDetail(
  raw: RawMatchMetadataResponse,
  names: ReadonlyMap<number, string>,
  resolveHero: HeroResolver,
  itemsById: Readonly<Record<number, UpgradeItemMeta>> = {},
  mapMeta: DeadlockMapMeta = DEFAULT_DEADLOCK_MAP,
): DeadlockMatchDetail | null {
  const mi = raw.match_info;
  if (!mi || typeof mi.match_id !== 'number' || !Array.isArray(mi.players) || mi.players.length === 0) return null;

  const durationSec = Math.max(0, Math.trunc(num(mi.duration_s)));
  const startTime = Math.max(0, Math.trunc(num(mi.start_time)));
  const winner = normalizeDeadlockTeam(mi.winning_team);

  const timeBuckets = new Map<number, { amber: number; sapphire: number }>();
  const amberGold = emptyGold();
  const sapphireGold = emptyGold();
  const rawRows: DeadlockMatchPlayerRow[] = [];

  for (let pIdx = 0; pIdx < mi.players.length; pIdx += 1) {
    const p = mi.players[pIdx]!;
    const side = normalizeDeadlockTeam(p.team) ?? 'amber';
    const slot = typeof p.player_slot === 'number' ? Math.trunc(p.player_slot) : pIdx;
    const accountId = Math.trunc(num(p.account_id));
    const heroId = Math.trunc(num(p.hero_id));
    const hm = resolveHero(heroId);
    const stats = Array.isArray(p.stats) ? p.stats : [];
    const last = stats.length > 0 ? stats[stats.length - 1] : undefined;

    for (const snap of stats) {
      const ts = Math.max(0, Math.trunc(num(snap.time_stamp_s)));
      if (ts <= 0) continue;
      const bucketKey = Math.abs(ts - durationSec) <= 30 ? durationSec : Math.round(ts / 60) * 60;
      const b = timeBuckets.get(bucketKey) ?? { amber: 0, sapphire: 0 };
      if (side === 'amber') b.amber += Math.max(0, Math.trunc(num(snap.net_worth)));
      else b.sapphire += Math.max(0, Math.trunc(num(snap.net_worth)));
      timeBuckets.set(bucketKey, b);
    }

    const kills = Math.max(0, Math.trunc(num(p.kills)));
    const deaths = Math.max(0, Math.trunc(num(p.deaths)));
    const assists = Math.max(0, Math.trunc(num(p.assists)));
    const netWorth = Math.max(0, Math.trunc(num(p.net_worth || last?.net_worth)));
    const lane = Math.max(0, Math.trunc(num(last?.gold_lane_creep) + num(last?.gold_lane_creep_orbs)));
    const neutrals = Math.max(0, Math.trunc(num(last?.gold_neutral_creep) + num(last?.gold_neutral_creep_orbs)));
    const playersGold = Math.max(0, Math.trunc(num(last?.gold_player) + num(last?.gold_player_orbs)));
    const objectives = Math.max(0, Math.trunc(num(last?.gold_boss) + num(last?.gold_boss_orb)));
    const treasure = Math.max(0, Math.trunc(num(last?.gold_treasure)));
    const deathLoss = Math.max(0, Math.trunc(num(last?.gold_death_loss)));
    const gold: MatchGoldBreakdown = {
      lane,
      neutrals,
      players: playersGold,
      objectives,
      treasure,
      deathLoss,
      total: lane + neutrals + playersGold + objectives + treasure,
    };
    if (side === 'amber') addGold(amberGold, gold);
    else addGold(sapphireGold, gold);

    const sHit = Math.max(0, num(last?.shots_hit));
    const sMiss = Math.max(0, num(last?.shots_missed));
    const hHit = Math.max(0, num(last?.hero_bullets_hit));
    const hCrit = Math.max(0, num(last?.hero_bullets_hit_crit));
    const mvpRaw = typeof p.mvp_rank === 'number' && p.mvp_rank >= 1 && p.mvp_rank <= 3 ? Math.trunc(p.mvp_rank) : null;

  const itemMap = new Map<number, MatchItemSlot>();
    const itemEvents: MatchItemTimelineEvent[] = [];
    if (Array.isArray(p.items)) {
      for (const it of p.items) {
        const itemId = Math.trunc(num(it.item_id));
        const info = itemsById[itemId];
        if (!info) continue;
        const boughtSec = Math.max(0, Math.trunc(num(it.game_time_s)));
        const rawSold = Math.trunc(num(it.sold_time_s));
        const soldSec = rawSold > 0 ? rawSold : null;
        const slotName = expandItemSlot(info.s);
        itemEvents.push({
          id: itemId,
          name: info.n,
          imageUrl: info.i,
          slot: slotName,
          tier: info.t,
          boughtSec,
          boughtLabel: fmtMmSs(boughtSec),
          soldSec,
          soldLabel: soldSec !== null ? fmtMmSs(soldSec) : null,
        });
        if (soldSec !== null) continue;
        const prev = itemMap.get(itemId);
        if (!prev || boughtSec < prev.boughtSec) {
          itemMap.set(itemId, {
            id: itemId,
            name: info.n,
            imageUrl: info.i,
            slot: slotName,
            tier: info.t,
            boughtSec,
            boughtLabel: fmtMmSs(boughtSec),
          });
        }
      }
    }
    itemEvents.sort((a, b) => a.boughtSec - b.boughtSec || b.tier - a.tier);
    const items = [...itemMap.values()].sort((a, b) => b.tier - a.tier || a.boughtSec - b.boughtSec).slice(0, 16);

    rawRows.push({
      accountId,
      slot,
      name: names.get(accountId)?.trim() || (accountId > 0 ? `Игрок #${accountId}` : 'Бот'),
      heroId,
      heroName: hm?.name ?? `Герой #${heroId}`,
      heroImageUrl: hm?.imageUrl ?? null,
      side,
      lane: typeof p.assigned_lane === 'number' && p.assigned_lane > 0 ? Math.trunc(p.assigned_lane) : null,
      kills,
      deaths,
      assists,
      kda: r2((kills + assists) / Math.max(1, deaths)),
      netWorth,
      soulsPerMin: durationSec > 0 ? Math.round((netWorth * 60) / durationSec) : 0,
      playerDamage: Math.max(0, Math.trunc(num(last?.player_damage))),
      damageSharePct: 0,
      objDamage: Math.max(0, Math.trunc(num(last?.boss_damage))),
      healing: Math.max(0, Math.trunc(num(last?.player_healing) + num(last?.teammate_healing))),
      mitigated: Math.max(0, Math.trunc(num(last?.damage_mitigated))),
      lastHits: Math.max(0, Math.trunc(num(p.last_hits))),
      denies: Math.max(0, Math.trunc(num(p.denies))),
      level: Math.max(0, Math.trunc(num(p.level || last?.level))),
      accuracyPct: sHit + sMiss > 0 ? r1((sHit / (sHit + sMiss)) * 100) : null,
      critPct: hHit > 0 && hCrit > 0 ? r1((hCrit / hHit) * 100) : null,
      mvpRank: mvpRaw,
      abandoned: num(p.abandon_match_time_s) > 0,
      gold,
      items,
      itemEvents: itemEvents.slice(0, 48),
      timeDeadSec: 0,
      avgTtkSec: null,
    });
  }

  const bySlot = new Map(rawRows.map((row) => [row.slot, row]));
  const deathEvents: MatchDeathEvent[] = [];
  let maxDeathSec = durationSec;
  for (let pIdx = 0; pIdx < mi.players.length; pIdx += 1) {
    const p = mi.players[pIdx]!;
    const slot = typeof p.player_slot === 'number' ? Math.trunc(p.player_slot) : pIdx;
    const victim = bySlot.get(slot);
    if (!victim || !Array.isArray(p.death_details) || p.death_details.length === 0) continue;
    let ttkSum = 0;
    let ttkCount = 0;
    let deadSum = 0;
    for (const d of p.death_details) {
      const sec = Math.max(0, Math.trunc(num(d.game_time_s)));
      if (sec > maxDeathSec) maxDeathSec = sec;
      const respawnSec = Math.max(0, Math.trunc(num(d.death_duration_s)));
      deadSum += respawnSec;
      const rawTtk = typeof d.time_to_kill_s === 'number' && Number.isFinite(d.time_to_kill_s) && d.time_to_kill_s > 0 && d.time_to_kill_s < 120 ? r1(d.time_to_kill_s) : null;
      if (rawTtk !== null) {
        ttkSum += rawTtk;
        ttkCount += 1;
      }
      const kSlot = typeof d.killer_player_slot === 'number' ? Math.trunc(d.killer_player_slot) : null;
      const killer = kSlot !== null ? bySlot.get(kSlot) : undefined;
      deathEvents.push({
        sec,
        label: fmtMmSs(sec),
        victimSlot: victim.slot,
        victimAccountId: victim.accountId,
        victimName: victim.name,
        victimHero: victim.heroName,
        victimSide: victim.side,
        killerSlot: kSlot,
        killerAccountId: killer?.accountId ?? null,
        killerName: killer?.name ?? 'Башня / нейтралы',
        killerHero: killer?.heroName ?? null,
        ttkSec: rawTtk,
        respawnSec,
        dx: coord(d.death_pos?.x),
        dy: coord(d.death_pos?.y),
        kx: coord(d.killer_pos?.x),
        ky: coord(d.killer_pos?.y),
      });
    }
    victim.timeDeadSec = deadSum;
    victim.avgTtkSec = ttkCount > 0 ? r1(ttkSum / ttkCount) : null;
  }
  deathEvents.sort((a, b) => a.sec - b.sec);

  const bucketCount = deathEvents.length > 0 ? Math.max(1, Math.min(20, Math.ceil(Math.max(300, maxDeathSec) / 300))) : 0;
  const deathTimeline: MatchDeathBucket[] = Array.from({ length: bucketCount }, (_, i) => ({
    minLabel: `${i * 5}–${(i + 1) * 5}`,
    amberDeaths: 0,
    sapphireDeaths: 0,
  }));
  for (const ev of deathEvents) {
    const idx = Math.min(bucketCount - 1, Math.floor(ev.sec / 300));
    const bucket = deathTimeline[idx];
    if (!bucket) continue;
    if (ev.victimSide === 'amber') bucket.amberDeaths += 1;
    else bucket.sapphireDeaths += 1;
  }

  const amber = rawRows.filter((r) => r.side === 'amber').sort((a, b) => (a.mvpRank ?? 9) - (b.mvpRank ?? 9) || b.netWorth - a.netWorth);
  const sapphire = rawRows.filter((r) => r.side === 'sapphire').sort((a, b) => (a.mvpRank ?? 9) - (b.mvpRank ?? 9) || b.netWorth - a.netWorth);

  const sumBy = (arr: readonly DeadlockMatchPlayerRow[], fn: (r: DeadlockMatchPlayerRow) => number): number =>
    arr.reduce((acc, r) => acc + fn(r), 0);

  const amberDamage = sumBy(amber, (r) => r.playerDamage);
  const sapphireDamage = sumBy(sapphire, (r) => r.playerDamage);
  for (const r of amber) r.damageSharePct = amberDamage > 0 ? r1((r.playerDamage / amberDamage) * 100) : 0;
  for (const r of sapphire) r.damageSharePct = sapphireDamage > 0 ? r1((r.playerDamage / sapphireDamage) * 100) : 0;

  const timeline: DeadlockMatchTimelinePoint[] = [
    { sec: 0, label: '0:00', amberNw: 0, sapphireNw: 0, lead: 0 },
    ...[...timeBuckets.entries()]
      .sort((a, b) => a[0] - b[0])
      .filter(([, v]) => v.amber > 0 && v.sapphire > 0)
      .map(([sec, v]) => ({
        sec,
        label: fmtMmSs(sec),
        amberNw: v.amber,
        sapphireNw: v.sapphire,
        lead: v.amber - v.sapphire,
      })),
  ];

  let peakAmber = { lead: 0, label: '0:00' };
  let peakSapphire = { lead: 0, label: '0:00' };
  for (const pt of timeline) {
    if (pt.lead > peakAmber.lead) peakAmber = { lead: pt.lead, label: pt.label };
    if (-pt.lead > peakSapphire.lead) peakSapphire = { lead: -pt.lead, label: pt.label };
  }
  const comebackSouls =
    winner === 'amber' && peakSapphire.lead >= 6000
      ? peakSapphire.lead
      : winner === 'sapphire' && peakAmber.lead >= 6000
        ? peakAmber.lead
        : null;

  const midBosses = (mi.mid_boss ?? [])
    .filter((mb) => typeof mb.destroyed_time_s === 'number')
    .map((mb) => ({
      sec: Math.max(0, Math.trunc(num(mb.destroyed_time_s))),
      label: fmtMmSs(num(mb.destroyed_time_s)),
      side: normalizeDeadlockTeam(mb.team_claimed ?? mb.team_killed),
    }))
    .sort((a, b) => a.sec - b.sec);

  const bannedHeroes = (raw.banned_hero_ids ?? [])
    .filter((id): id is number => typeof id === 'number' && id > 0)
    .map((id) => {
      const hm = resolveHero(id);
      return { id, name: hm?.name ?? `Герой #${id}`, imageUrl: hm?.imageUrl ?? null };
    });

  const topOf = (fn: (r: DeadlockMatchPlayerRow) => number): DeadlockMatchPlayerRow | undefined =>
    [...rawRows].sort((a, b) => fn(b) - fn(a))[0];

  const highlights: DeadlockMatchDetail['highlights'] = [];
  const dmgKing = topOf((r) => r.playerDamage);
  if (dmgKing && dmgKing.playerDamage > 0) {
    highlights.push({ tag: 'Лидер урона', player: dmgKing.name, hero: dmgKing.heroName, value: `${fmtCompact(dmgKing.playerDamage)} (${dmgKing.damageSharePct}%)`, side: dmgKing.side });
  }
  const farmKing = topOf((r) => r.netWorth);
  if (farmKing && farmKing.netWorth > 0) {
    highlights.push({ tag: 'Топ фарма', player: farmKing.name, hero: farmKing.heroName, value: `${fmtCompact(farmKing.netWorth)} · ${farmKing.soulsPerMin}/м`, side: farmKing.side });
  }
  const objKing = topOf((r) => r.objDamage);
  if (objKing && objKing.objDamage > 0) {
    highlights.push({ tag: 'Осадник', player: objKing.name, hero: objKing.heroName, value: `${fmtCompact(objKing.objDamage)} по целям`, side: objKing.side });
  }
  const healKing = topOf((r) => r.healing);
  if (healKing && healKing.healing > 0) {
    highlights.push({ tag: 'Поддержка / хил', player: healKing.name, hero: healKing.heroName, value: fmtCompact(healKing.healing), side: healKing.side });
  }

  const paceLobbyMap = new Map<number, { n: number; nw: number; maxNw: number; dmg: number; maxDmg: number; obj: number; maxObj: number }>();
  const rawSeriesBySlot = new Map<number, MatchPacingPoint[]>();
  for (let pIdx = 0; pIdx < mi.players.length; pIdx += 1) {
    const p = mi.players[pIdx]!;
    const slot = typeof p.player_slot === 'number' ? Math.trunc(p.player_slot) : pIdx;
    const stats = Array.isArray(p.stats) ? p.stats : [];
    const bySec = new Map<number, MatchPacingPoint>();
    bySec.set(0, { sec: 0, label: '0:00', nw: 0, dmg: 0, obj: 0 });
    for (const snap of stats) {
      const ts = Math.max(0, Math.trunc(num(snap.time_stamp_s)));
      if (ts <= 0) continue;
      const bSec = Math.abs(ts - durationSec) <= 30 ? durationSec : Math.round(ts / 60) * 60;
      bySec.set(bSec, {
        sec: bSec,
        label: fmtMmSs(bSec),
        nw: Math.max(0, Math.trunc(num(snap.net_worth))),
        dmg: Math.max(0, Math.trunc(num(snap.player_damage))),
        obj: Math.max(0, Math.trunc(num(snap.boss_damage))),
      });
    }
    const pts = [...bySec.values()].sort((a, b) => a.sec - b.sec);
    rawSeriesBySlot.set(slot, pts);
    for (const pt of pts) {
      const acc = paceLobbyMap.get(pt.sec) ?? { n: 0, nw: 0, maxNw: 0, dmg: 0, maxDmg: 0, obj: 0, maxObj: 0 };
      acc.n += 1;
      acc.nw += pt.nw;
      acc.dmg += pt.dmg;
      acc.obj += pt.obj;
      if (pt.nw > acc.maxNw) acc.maxNw = pt.nw;
      if (pt.dmg > acc.maxDmg) acc.maxDmg = pt.dmg;
      if (pt.obj > acc.maxObj) acc.maxObj = pt.obj;
      paceLobbyMap.set(pt.sec, acc);
    }
  }
  const lobbyPacing: MatchLobbyPacingPoint[] = [...paceLobbyMap.entries()]
    .filter(([sec, v]) => sec === 0 || v.n >= Math.min(2, rawRows.length))
    .sort((a, b) => a[0] - b[0])
    .map(([sec, v]) => ({
      sec,
      label: fmtMmSs(sec),
      avgNw: Math.round(v.nw / v.n),
      maxNw: v.maxNw,
      avgDmg: Math.round(v.dmg / v.n),
      maxDmg: v.maxDmg,
      avgObj: Math.round(v.obj / v.n),
      maxObj: v.maxObj,
    }));

  const nearestLobby = (targetSec: number): MatchLobbyPacingPoint | undefined => {
    let best: MatchLobbyPacingPoint | undefined;
    let bestDiff = 121;
    for (const pt of lobbyPacing) {
      const diff = Math.abs(pt.sec - targetSec);
      if (diff < bestDiff) {
        best = pt;
        bestDiff = diff;
      }
    }
    return best;
  };
  const nearestPlayer = (pts: readonly MatchPacingPoint[], targetSec: number): MatchPacingPoint | undefined => {
    let best: MatchPacingPoint | undefined;
    let bestDiff = 121;
    for (const pt of pts) {
      const diff = Math.abs(pt.sec - targetSec);
      if (diff < bestDiff) {
        best = pt;
        bestDiff = diff;
      }
    }
    return best;
  };
  const playerPacing: MatchPlayerPacing[] = [...amber, ...sapphire].map((row) => {
    const points = rawSeriesBySlot.get(row.slot) ?? [];
    const marks: MatchPacingMark[] = [];
    for (const min of [10, 20, 30] as const) {
      const target = min * 60;
      if (durationSec < target - 60) continue;
      const lp = nearestLobby(target);
      const pp = nearestPlayer(points, target);
      if (!lp || !pp) continue;
      marks.push({ min, nw: pp.nw, avgNw: lp.avgNw, leadNw: pp.nw - lp.avgNw, dmg: pp.dmg, avgDmg: lp.avgDmg });
    }
    return {
      accountId: row.accountId,
      slot: row.slot,
      name: row.name,
      heroName: row.heroName,
      side: row.side,
      lane: row.lane,
      points,
      marks,
    };
  });

  return {
    matchId: Math.trunc(mi.match_id),
    startTime,
    durationSec,
    winner,
    amberBadge: badgeLabel(mi.average_badge_team0),
    sapphireBadge: badgeLabel(mi.average_badge_team1),
    amberKills: sumBy(amber, (r) => r.kills),
    sapphireKills: sumBy(sapphire, (r) => r.kills),
    amberSouls: sumBy(amber, (r) => r.netWorth),
    sapphireSouls: sumBy(sapphire, (r) => r.netWorth),
    amberDamage,
    sapphireDamage,
    amberGold,
    sapphireGold,
    midBosses,
    bannedHeroes,
    timeline,
    peakAmber,
    peakSapphire,
    comebackSouls,
    highlights,
    amber,
    sapphire,
    deathTimeline,
    deathEvents,
    mapRadius: mapMeta.radius > 0 ? mapMeta.radius : DEFAULT_DEADLOCK_MAP.radius,
    mapImageUrl: mapMeta.imageUrl,
    lobbyPacing,
    playerPacing,
  };
}
