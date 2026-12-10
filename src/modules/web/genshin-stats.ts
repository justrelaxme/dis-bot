import { createHash, randomInt } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import type { Database } from '../../core/db/client.js';
import { gameAccounts } from '../identity/schema.js';
import { serverForUid } from '../identity/providers/hoyolab.js';
import { renderSvgToPng } from './deadlock-card-png.js';
import type { FetchLike, SwrCacheLike } from './deadlock-stats.js';
import { evaluateCharacterDps } from './genshin-dps.js';
import {
  renderGenshinComparePage,
  renderGenshinPlayerCardSvg,
  renderGenshinStatsPage,
} from './genshin-pages.js';

const ENKA_API_BASE = 'https://enka.network/api/uid';
const ENKA_UI_BASE = 'https://enka.network';
const ENKA_STORE_BASE = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store';
const ENKA_UA = 'dis-bot/1.0 (Discord tournament bot; +https://enka.network)';
const CHRONICLE_ABYSS_URL = 'https://bbs-api-os.hoyolab.com/game_record/genshin/api/spiralAbyss';
const HOYO_DS_SALT = '6s25p5ox5y14umn1p61aqyyvbvvl3lrt';
const HOYO_APP_VERSION = '1.5.0';

const META_TTL_MS = 12 * 60 * 60_000;
const PROFILE_MIN_TTL_MS = 3 * 60_000;
const PROFILE_STALE_MS = 30 * 60_000;
const REFRESH_COOLDOWN_MS = 60_000;
const CLUB_TTL_MS = 6 * 60_000;
const CLUB_MAX_MEMBERS = 16;
const CLUB_CONCURRENCY = 2;
const FETCH_TIMEOUT_MS = 14_000;
const UID_RE = /^\d{9,10}$/;

export type GenshinElementKey = 'Pyro' | 'Hydro' | 'Cryo' | 'Electro' | 'Anemo' | 'Geo' | 'Dendro' | 'None';
export type GenshinBuildGrade = 'SSS' | 'SS' | 'S' | 'A' | 'B' | 'C' | 'D';
export type GenshinScalingMode = 'atk' | 'hp' | 'def' | 'em';

export interface ElementTheme {
  key: GenshinElementKey;
  label: string;
  color: string;
  glow: string;
  soft: string;
}

export const ELEMENT_THEMES: Record<GenshinElementKey, ElementTheme> = {
  Pyro: { key: 'Pyro', label: 'Пиро', color: '#ff7a52', glow: 'rgba(255, 108, 64, 0.36)', soft: 'rgba(255, 122, 82, 0.16)' },
  Hydro: { key: 'Hydro', label: 'Гидро', color: '#4fc3ff', glow: 'rgba(64, 184, 255, 0.36)', soft: 'rgba(79, 195, 255, 0.16)' },
  Cryo: { key: 'Cryo', label: 'Крио', color: '#8be9ff', glow: 'rgba(130, 228, 255, 0.34)', soft: 'rgba(139, 233, 255, 0.15)' },
  Electro: { key: 'Electro', label: 'Электро', color: '#c48bff', glow: 'rgba(184, 118, 255, 0.36)', soft: 'rgba(196, 139, 255, 0.16)' },
  Anemo: { key: 'Anemo', label: 'Анемо', color: '#5eead4', glow: 'rgba(84, 232, 206, 0.34)', soft: 'rgba(94, 234, 212, 0.15)' },
  Geo: { key: 'Geo', label: 'Гео', color: '#f5c451', glow: 'rgba(245, 196, 81, 0.36)', soft: 'rgba(245, 196, 81, 0.16)' },
  Dendro: { key: 'Dendro', label: 'Дендро', color: '#9ee856', glow: 'rgba(154, 232, 82, 0.36)', soft: 'rgba(158, 232, 86, 0.16)' },
  None: { key: 'None', label: 'Без элемента', color: '#cbd5e1', glow: 'rgba(203, 213, 225, 0.25)', soft: 'rgba(203, 213, 225, 0.12)' },
};

const ENKA_ELEMENT_MAP: Record<string, GenshinElementKey> = {
  Fire: 'Pyro',
  Water: 'Hydro',
  Ice: 'Cryo',
  Electric: 'Electro',
  Wind: 'Anemo',
  Rock: 'Geo',
  Grass: 'Dendro',
};

const ENERGY_TYPE_MAP: Record<number, GenshinElementKey> = {
  1: 'Pyro',
  2: 'Hydro',
  3: 'Dendro',
  4: 'Electro',
  5: 'Cryo',
  6: 'Anemo',
  7: 'Geo',
};

const SLOT_ORDER: readonly { key: string; label: string; short: string }[] = [
  { key: 'EQUIP_BRACER', label: 'Цветок жизни', short: 'Цветок' },
  { key: 'EQUIP_NECKLACE', label: 'Перо смерти', short: 'Перо' },
  { key: 'EQUIP_SHOES', label: 'Пески времени', short: 'Часы' },
  { key: 'EQUIP_RING', label: 'Кубок пространства', short: 'Кубок' },
  { key: 'EQUIP_DRESS', label: 'Корона разума', short: 'Корона' },
];

const PROP_META: Record<string, { label: string; short: string; pct: boolean; maxRoll?: number }> = {
  FIGHT_PROP_HP: { label: 'HP', short: 'HP', pct: false, maxRoll: 298.75 },
  FIGHT_PROP_HP_PERCENT: { label: 'HP%', short: 'HP%', pct: true, maxRoll: 5.83 },
  FIGHT_PROP_ATTACK: { label: 'Сила атаки', short: 'АТК', pct: false, maxRoll: 19.45 },
  FIGHT_PROP_ATTACK_PERCENT: { label: 'Сила атаки%', short: 'АТК%', pct: true, maxRoll: 5.83 },
  FIGHT_PROP_DEFENSE: { label: 'Защита', short: 'ЗАЩ', pct: false, maxRoll: 23.15 },
  FIGHT_PROP_DEFENSE_PERCENT: { label: 'Защита%', short: 'ЗАЩ%', pct: true, maxRoll: 7.29 },
  FIGHT_PROP_CRITICAL: { label: 'Шанс крит. попадания', short: 'КШ', pct: true, maxRoll: 3.89 },
  FIGHT_PROP_CRITICAL_HURT: { label: 'Крит. урон', short: 'КУ', pct: true, maxRoll: 7.77 },
  FIGHT_PROP_CHARGE_EFFICIENCY: { label: 'Восст. энергии', short: 'ВЭ', pct: true, maxRoll: 6.48 },
  FIGHT_PROP_ELEMENT_MASTERY: { label: 'Мастерство стихий', short: 'МС', pct: false, maxRoll: 23.31 },
  FIGHT_PROP_HEAL_ADD: { label: 'Бонус лечения', short: 'Хил%', pct: true },
  FIGHT_PROP_PHYSICAL_ADD_HURT: { label: 'Физ. урон%', short: 'Физ%', pct: true },
  FIGHT_PROP_FIRE_ADD_HURT: { label: 'Пиро урон%', short: 'Пиро%', pct: true },
  FIGHT_PROP_WATER_ADD_HURT: { label: 'Гидро урон%', short: 'Гидро%', pct: true },
  FIGHT_PROP_ICE_ADD_HURT: { label: 'Крио урон%', short: 'Крио%', pct: true },
  FIGHT_PROP_ELEC_ADD_HURT: { label: 'Электро урон%', short: 'Электро%', pct: true },
  FIGHT_PROP_WIND_ADD_HURT: { label: 'Анемо урон%', short: 'Анемо%', pct: true },
  FIGHT_PROP_ROCK_ADD_HURT: { label: 'Гео урон%', short: 'Гео%', pct: true },
  FIGHT_PROP_GRASS_ADD_HURT: { label: 'Дендро урон%', short: 'Дендро%', pct: true },
  FIGHT_PROP_BASE_ATTACK: { label: 'Базовая атака', short: 'Баз. АТК', pct: false },
};

const CRIT_RATE_ROLL_PCT: Record<number, number> = {
  501201: 2.72,
  501202: 3.11,
  501203: 3.5,
  501204: 3.89,
  401201: 2.18,
  401202: 2.49,
  401203: 2.8,
  401204: 3.11,
  301201: 1.63,
  301202: 1.86,
  301203: 2.1,
  301204: 2.33,
  201201: 1.09,
  201202: 1.32,
  201203: 1.55,
  101201: 0.78,
  101202: 0.97,
};

const CRIT_DMG_ROLL_PCT: Record<number, number> = {
  501221: 5.44,
  501222: 6.22,
  501223: 6.99,
  501224: 7.77,
  401221: 4.35,
  401222: 4.97,
  401223: 5.6,
  401224: 6.22,
  301221: 3.26,
  301222: 3.73,
  301223: 4.2,
  301224: 4.66,
  201221: 2.18,
  201222: 2.64,
  201223: 3.11,
  101221: 1.55,
  101222: 1.94,
};

/** Вычисляет точный Crit Value артефакта по списку `appendPropIdList` из `ReliquaryAffixExcelConfigData`. */
export function exactCritCvFromAppendIds(
  appendPropIdList?: readonly number[],
): { cr: number; cd: number; cv: number } | null {
  if (!Array.isArray(appendPropIdList) || appendPropIdList.length < 3) return null;
  let cr = 0;
  let cd = 0;
  for (const id of appendPropIdList) {
    if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) return null;
    const crRoll = CRIT_RATE_ROLL_PCT[id];
    if (crRoll !== undefined) cr += crRoll;
    const cdRoll = CRIT_DMG_ROLL_PCT[id];
    if (cdRoll !== undefined) cd += cdRoll;
  }
  return { cr, cd, cv: cr * 2 + cd };
}

const HP_SCALERS = new Set([10000046, 10000060, 10000087, 10000089, 10000030, 10000054, 10000070, 10000082, 10000095, 10000102, 10000125]);
const DEF_SCALERS = new Set([10000034, 10000038, 10000057, 10000094, 10000103, 10000064]);
const EM_SCALERS = new Set([10000043, 10000047, 10000073, 10000071, 10000078, 10000065, 10000109, 10000119]);

export interface RawEnkaAvatarMeta {
  Element?: string;
  Consts?: string[];
  SkillOrder?: number[];
  Skills?: Record<string, string>;
  ProudMap?: Record<string, number>;
  NameTextMapHash?: number | string;
  SideIconName?: string;
  QualityType?: string;
  Costumes?: Record<string, { SideIcon?: string; Icon?: string; Art?: string }>;
}

export interface CompactGenshinCatalog {
  avatars: Record<
    string,
    {
      el: GenshinElementKey;
      r: 4 | 5;
      nh: string;
      side: string;
      consts: string[];
      order: number[];
      skills: Record<string, string>;
      proud: Record<string, number>;
      costumes?: Record<string, { icon?: string; art?: string }>;
    }
  >;
  namecards: Record<string, string>;
  pfps: Record<string, string>;
  loc: Record<string, string>;
  relicSets?: Record<string, string>;
}

export interface RawEnkaResponse {
  uid?: string | number;
  ttl?: number;
  region?: string;
  playerInfo?: {
    nickname?: string;
    level?: number;
    worldLevel?: number;
    signature?: string;
    nameCardId?: number;
    finishAchievementNum?: number;
    towerFloorIndex?: number;
    towerLevelIndex?: number;
    towerStarIndex?: number;
    theaterActIndex?: number;
    theaterStarIndex?: number;
    stygianIndex?: number;
    fetterCount?: number;
    showAvatarInfoList?: { avatarId?: number; level?: number; energyType?: number; costumeId?: number }[];
    profilePicture?: { id?: number; avatarId?: number };
  };
  avatarInfoList?: {
    avatarId?: number;
    skillDepotId?: number;
    costumeId?: number;
    propMap?: Record<string, { val?: string; ival?: string }>;
    talentIdList?: number[];
    fightPropMap?: Record<string, number>;
    skillLevelMap?: Record<string, number>;
    proudSkillExtraLevelMap?: Record<string, number>;
    fetterInfo?: { expLevel?: number };
    equipList?: {
      itemId?: number;
      weapon?: { level?: number; promoteLevel?: number; affixMap?: Record<string, number> };
      reliquary?: { level?: number; appendPropIdList?: number[] };
      flat?: {
        nameTextMapHash?: string | number;
        setNameTextMapHash?: string | number;
        setId?: number;
        rankLevel?: number;
        itemType?: string;
        icon?: string;
        equipType?: string;
        weaponStats?: { appendPropId?: string; statValue?: number }[];
        reliquaryMainstat?: { mainPropId?: string; statValue?: number };
        reliquarySubstats?: { appendPropId?: string; statValue?: number }[];
      };
    }[];
  }[];
}

export interface GenshinSubstat {
  id: string;
  label: string;
  value: number;
  text: string;
  tier: 'crit' | 'useful' | 'flat';
  rollUnits: number;
}

export interface GenshinArtifact {
  slotKey: string;
  slotLabel: string;
  slotShort: string;
  setName: string;
  rarity: number;
  level: number;
  iconUrl: string | null;
  mainId: string;
  mainLabel: string;
  mainText: string;
  substats: GenshinSubstat[];
  cv: number;
  rawCv: number;
  exactCv: boolean;
  rvPct: number;
  grade: GenshinBuildGrade;
}

export interface GenshinWeapon {
  itemId: number;
  name: string;
  rarity: number;
  level: number;
  maxLevel: number;
  refinement: number;
  iconUrl: string | null;
  fallbackIconUrl: string | null;
  baseAtk: number;
  subLabel: string | null;
  subText: string | null;
}

export interface GenshinTalent {
  id: number;
  base: number;
  extra: number;
  total: number;
  crowned: boolean;
  iconUrl: string | null;
}

export interface GenshinConstellation {
  index: number;
  unlocked: boolean;
  iconUrl: string | null;
}

export interface GenshinRadarAxis {
  key: string;
  label: string;
  score: number;
}

export interface GenshinBuildAdvice {
  summary: string;
  weakestSlot: { short: string; label: string; cv: number; rvPct: number; grade: GenshinBuildGrade } | null;
  critRatioText: string;
  critRatioScore: number;
  strengths: string[];
  tips: string[];
}

export interface GenshinCharacterBuild {
  avatarId: number;
  name: string;
  element: ElementTheme;
  rarity: 4 | 5;
  level: number;
  maxLevel: number;
  friendship: number;
  constellationsUnlocked: number;
  constellations: GenshinConstellation[];
  talents: GenshinTalent[];
  crowns: number;
  iconUrl: string | null;
  sideIconUrl: string | null;
  splashUrl: string | null;
  scaling: GenshinScalingMode;
  scalingLabel: string;
  stats: {
    hp: number;
    baseHp: number;
    atk: number;
    baseAtk: number;
    def: number;
    baseDef: number;
    em: number;
    critRate: number;
    critDmg: number;
    er: number;
    healBonus: number;
    dmgBonusLabel: string;
    dmgBonus: number;
  };
  weapon: GenshinWeapon | null;
  artifacts: GenshinArtifact[];
  sets: { name: string; count: number }[];
  totalCv: number;
  circletMainCv: number;
  totalCvWithCirclet: number;
  totalCvFull: number;
  exactRollCv: boolean;
  avgRvPct: number;
  buildScore: number;
  buildGrade: GenshinBuildGrade;
  radar: GenshinRadarAxis[];
  advice: GenshinBuildAdvice;
}

export type GenshinCharacterCard = GenshinCharacterBuild;

export interface GenshinPreviewAvatar {
  avatarId: number;
  name: string;
  level: number;
  element: ElementTheme;
  rarity: 4 | 5;
  iconUrl: string | null;
}

export interface GenshinAbyssSummary {
  maxFloor: string;
  totalStars: number;
  totalBattleTimes: number;
  totalWinTimes: number;
  strongestStrike: { value: number; avatarId: number; name: string; iconUrl: string | null } | null;
  floor12Chambers: { chamber: number; stars: number; teams: { avatarId: number; name: string; iconUrl: string | null }[][] }[];
}

export interface GenshinPlayerCard {
  uid: string;
  region: string;
  nickname: string;
  signature: string | null;
  ar: number;
  worldLevel: number;
  achievements: number;
  maxFriendship: number;
  abyssLabel: string | null;
  abyssFloor: number;
  abyssChamber: number;
  abyssStars: number | null;
  theaterLabel: string | null;
  theaterAct: number;
  theaterStars: number | null;
  stygianIndex: number | null;
  avatarUrl: string | null;
  namecardUrl: string | null;
  showcaseHidden: boolean;
  previews: GenshinPreviewAvatar[];
  characters: GenshinCharacterBuild[];
  avgCv: number;
  avgCvWithCirclet: number;
  avgCvFull: number;
  avgBuildScore: number;
  bestCharacter: { avatarId: number; name: string; element: ElementTheme; totalCv: number; totalCvFull: number; buildGrade: GenshinBuildGrade; buildScore: number } | null;
  totalCrowns: number;
  fiveStarCount: number;
  abyssDetail: GenshinAbyssSummary | null;
}

export interface GenshinStatsResult {
  card: GenshinPlayerCard;
  cached: boolean;
  stale: boolean;
  storedAt: string;
}

export interface GenshinCompareMetric {
  label: string;
  textA: string;
  textB: string;
  winner: 'a' | 'b' | 'tie';
  pctA: number;
  pctB: number;
}

export interface GenshinSharedCharCompare {
  avatarId: number;
  name: string;
  iconUrl: string | null;
  elementColor: string;
  a: { level: number; cons: number; cv: number; score: number; grade: GenshinBuildGrade; cr: number; cd: number; weapon: string };
  b: { level: number; cons: number; cv: number; score: number; grade: GenshinBuildGrade; cr: number; cd: number; weapon: string };
  winner: 'a' | 'b' | 'tie';
}

export interface GenshinCompareReport {
  winsA: number;
  winsB: number;
  ties: number;
  rows: GenshinCompareMetric[];
  shared: GenshinSharedCharCompare[];
  verdict: string;
}

export interface GenshinClubMemberRow {
  userId: string;
  uid: string;
  nickname: string;
  avatarUrl: string | null;
  ar: number;
  achievements: number;
  maxFriendship: number;
  abyssLabel: string;
  abyssSort: number;
  theaterLabel: string;
  avgCv: number;
  bestCv: number;
  bestCharName: string | null;
  bestCharGrade: GenshinBuildGrade | null;
  bestCharColor: string;
  crowns: number;
}

export interface GenshinClubShowcaseHit {
  uid: string;
  owner: string;
  avatarId: number;
  name: string;
  elementColor: string;
  iconUrl: string | null;
  level: number;
  cons: number;
  totalCv: number;
  totalCvFull?: number;
  scaling?: GenshinScalingMode;
  fairC0Dps?: number;
  accountAbsDps?: number;
  benchmarkAbsDps?: number;
  accountTeamLabel?: string;
  benchmarkTeamLabel?: string;
  hasSignature?: boolean;
  weaponRefinement?: number | null;
  buildScore: number;
  buildGrade: GenshinBuildGrade;
  weapon: string;
}

export interface GenshinClubArtifactHit {
  uid: string;
  owner: string;
  avatarId: number;
  charName: string;
  elementColor: string;
  slotKey: string;
  slotShort: string;
  setName: string;
  iconUrl: string | null;
  mainLabel: string;
  mainText: string;
  subsSummary: string;
  cv: number;
  exactCv: boolean;
  rvPct: number;
  grade: GenshinBuildGrade;
}

export interface GenshinClubAward {
  icon: string;
  title: string;
  winner: string;
  uid: string;
  stat: string;
  note: string;
  color: string;
}

export interface GenshinClubReport {
  generatedAt: string;
  memberCount: number;
  members: GenshinClubMemberRow[];
  topBuilds: GenshinClubShowcaseHit[];
  topArtifacts: GenshinClubArtifactHit[];
  awards: GenshinClubAward[];
}

export interface GenshinStatsService {
  getPlayerCard(uid: string, options?: { forceRefresh?: boolean }): Promise<GenshinStatsResult>;
  getCompare(uidA: string, uidB: string): Promise<{ cardA: GenshinPlayerCard; cardB: GenshinPlayerCard; report: GenshinCompareReport }>;
}

const PROMOTE_MAX_LEVEL = [20, 40, 50, 60, 70, 80, 90] as const;
const SCALING_LABELS: Record<GenshinScalingMode, string> = {
  atk: 'ATK / Крит',
  hp: 'HP / Крит',
  def: 'DEF / Крит',
  em: 'МС / Реакции',
};

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function uiUrl(path: string | undefined | null): string | null {
  if (!path || typeof path !== 'string') return null;
  const clean = path.startsWith('/ui/') ? path : `/ui/${path.replace(/^\/+/, '')}`;
  const full = clean.endsWith('.png') || clean.endsWith('.jpg') || clean.endsWith('.webp') ? clean : `${clean}.png`;
  return `${ENKA_UI_BASE}${full}`;
}

function deriveAvatarImages(sidePath: string | undefined, costume?: { icon?: string; art?: string }): {
  iconUrl: string | null;
  sideIconUrl: string | null;
  splashUrl: string | null;
} {
  const sideIconUrl = uiUrl(sidePath);
  if (costume?.art || costume?.icon) {
    return {
      iconUrl: uiUrl(costume.icon) ?? uiUrl(sidePath?.replace('UI_AvatarIcon_Side_', 'UI_AvatarIcon_')),
      sideIconUrl,
      splashUrl: uiUrl(costume.art) ?? uiUrl(sidePath?.replace('UI_AvatarIcon_Side_', 'UI_Gacha_AvatarImg_')),
    };
  }
  if (!sidePath) return { iconUrl: null, sideIconUrl: null, splashUrl: null };
  return {
    iconUrl: uiUrl(sidePath.replace('UI_AvatarIcon_Side_', 'UI_AvatarIcon_')),
    sideIconUrl,
    splashUrl: uiUrl(sidePath.replace('UI_AvatarIcon_Side_', 'UI_Gacha_AvatarImg_')),
  };
}

export function parseGenshinUid(raw: string): string | null {
  const digits = raw.trim().replace(/\s+/g, '');
  return UID_RE.test(digits) ? digits : null;
}

export function regionFromUid(uid: string): string {
  if (uid.startsWith('18')) return 'ASIA';
  switch (uid[0]) {
    case '6':
      return 'NA';
    case '7':
      return 'EU';
    case '8':
      return 'ASIA';
    case '9':
      return 'TW/HK';
    default:
      return 'CN';
  }
}

export function artifactGrade(cv: number, rvPct: number, isCircletCrit: boolean): GenshinBuildGrade {
  const adjCv = isCircletCrit ? cv + 18 : cv;
  const metric = adjCv * 0.72 + (rvPct / 10) * 0.65;
  if (adjCv >= 46 || metric >= 49) return 'SSS';
  if (adjCv >= 39 || metric >= 42) return 'SS';
  if (adjCv >= 32 || metric >= 35) return 'S';
  if (adjCv >= 24 || metric >= 28) return 'A';
  if (adjCv >= 16 || metric >= 21) return 'B';
  if (adjCv >= 9 || metric >= 14) return 'C';
  return 'D';
}

export function buildGradeFromScore(score: number): GenshinBuildGrade {
  if (score >= 90) return 'SSS';
  if (score >= 82) return 'SS';
  if (score >= 73) return 'S';
  if (score >= 62) return 'A';
  if (score >= 50) return 'B';
  if (score >= 38) return 'C';
  return 'D';
}

function formatPropValue(id: string, value: number): string {
  const meta = PROP_META[id];
  if (meta?.pct) return `${r1(value).toFixed(1)}%`;
  return Math.round(value).toLocaleString('en-US').replaceAll(',', ' ');
}

function detectScaling(avatarId: number, hp: number, def: number, em: number, atk = 2_000): GenshinScalingMode {
  if (HP_SCALERS.has(avatarId) || hp >= 33_000 || (hp >= 28_500 && atk > 0 && atk < 1_450)) return 'hp';
  if (DEF_SCALERS.has(avatarId) || def >= 2_000) return 'def';
  if (EM_SCALERS.has(avatarId) || em >= 620) return 'em';
  return 'atk';
}

function isUsefulSubstat(id: string, scaling: GenshinScalingMode): boolean {
  if (id === 'FIGHT_PROP_CHARGE_EFFICIENCY' || id === 'FIGHT_PROP_ELEMENT_MASTERY') return true;
  if (scaling === 'hp') return id === 'FIGHT_PROP_HP_PERCENT';
  if (scaling === 'def') return id === 'FIGHT_PROP_DEFENSE_PERCENT';
  if (scaling === 'em') return id === 'FIGHT_PROP_ATTACK_PERCENT';
  return id === 'FIGHT_PROP_ATTACK_PERCENT';
}

function fallbackNameFromSide(side: string | undefined, avatarId: number): string {
  if (!side) return `Персонаж #${avatarId}`;
  const m = /UI_AvatarIcon_Side_([A-Za-z0-9_]+)/.exec(side);
  return m?.[1] ? m[1] : `Персонаж #${avatarId}`;
}

export function packGenshinCatalog(
  rawAvatars: Record<string, RawEnkaAvatarMeta>,
  rawNamecards: Record<string, { Icon?: string }>,
  rawPfps: Record<string, { IconPath?: string }>,
  locBaseRu: Record<string, string>,
  locNewRu: Record<string, string>,
  locFallbackEn: Record<string, string>,
  rawRelicSets: Record<string, { Name?: string | number }> = {},
): CompactGenshinCatalog {
  const avatars: CompactGenshinCatalog['avatars'] = {};
  for (const [key, val] of Object.entries(rawAvatars)) {
    const costumes: Record<string, { icon?: string; art?: string }> = {};
    if (val.Costumes) {
      for (const [ck, cv] of Object.entries(val.Costumes)) {
        if (cv.Icon || cv.Art) {
          costumes[ck] = { ...(cv.Icon ? { icon: cv.Icon } : {}), ...(cv.Art ? { art: cv.Art } : {}) };
        }
      }
    }
    avatars[key] = {
      el: ENKA_ELEMENT_MAP[val.Element ?? ''] ?? 'None',
      r: val.QualityType === 'QUALITY_PURPLE' ? 4 : 5,
      nh: String(val.NameTextMapHash ?? ''),
      side: val.SideIconName ?? '',
      consts: Array.isArray(val.Consts) ? val.Consts : [],
      order: Array.isArray(val.SkillOrder) ? val.SkillOrder : [],
      skills: val.Skills ?? {},
      proud: val.ProudMap ?? {},
      ...(Object.keys(costumes).length > 0 ? { costumes } : {}),
    };
  }
  const namecards: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawNamecards)) {
    if (typeof v?.Icon === 'string' && v.Icon) namecards[k] = v.Icon;
  }
  const pfps: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawPfps)) {
    if (typeof v?.IconPath === 'string' && v.IconPath) pfps[k] = v.IconPath;
  }
  const loc: Record<string, string> = { ...locFallbackEn, ...locBaseRu, ...locNewRu };
  const relicSets: Record<string, string> = {};
  for (const [sid, meta] of Object.entries(rawRelicSets)) {
    const h = meta?.Name !== undefined && meta?.Name !== null ? String(meta.Name) : '';
    const resolved = h ? loc[h] : undefined;
    if (resolved) relicSets[sid] = resolved;
  }
  return { avatars, namecards, pfps, loc, relicSets };
}

function buildCharacterAdvice(ch: Omit<GenshinCharacterBuild, 'advice'>): GenshinBuildAdvice {
  const strengths: string[] = [];
  const tips: string[] = [];

  const cr = ch.stats.critRate;
  const cd = ch.stats.critDmg;
  const ratio = cr > 1 ? cd / cr : 0;
  const critRatioText = cr > 1 ? `1 : ${ratio.toFixed(2)}` : '—';
  const critRatioScore = ch.scaling === 'em' ? 82 : Math.round(clamp(100 - Math.abs(ratio - 2.0) * 52, 22, 100));

  if (ch.scaling === 'em') {
    if (ch.stats.em >= 800) strengths.push(`Сильный стек МС (${Math.round(ch.stats.em)})`);
    else tips.push(`Добери мастерство стихий ближе к 800+ (сейчас ${Math.round(ch.stats.em)}).`);
  } else {
    if (ch.totalCv >= 200) strengths.push(`Топовая крит-масса ${ch.totalCv.toFixed(1)} CV`);
    else if (ch.totalCv >= 165) strengths.push(`Крепкие артефакты (${ch.totalCv.toFixed(1)} CV)`);
    else if (ch.artifacts.length === 5) tips.push(`Подними общую крит-массу со ${ch.totalCv.toFixed(0)} до 170+ CV.`);

    if (cr < 55 && ch.artifacts.length >= 4) {
      tips.push(`Низкий шанс крита (${cr.toFixed(1)}%) — урон нестабилен, целься в 65–75% или корону на КШ.`);
    } else if (cr > 100) {
      tips.push(`Оверкап шанса крита (${cr.toFixed(1)}%) — ${r1(cr - 100)}% уходит впустую, перелей в КУ.`);
    } else if (ratio >= 1.75 && ratio <= 2.3) {
      strengths.push(`Ровный баланс КШ:КУ (${critRatioText})`);
    } else if (ratio > 2.45) {
      tips.push(`Перекос в крит. урон (${critRatioText}) — дополнительный КШ даст больше ДПС, чем КУ.`);
    } else if (ratio > 0 && ratio < 1.55) {
      tips.push(`Перекос в шанс крита (${critRatioText}) — добирай крит. урон на кусках/короне.`);
    }
  }

  const fiveStarArts = ch.artifacts.filter((a) => a.level >= 16);
  const scoreArt = (a: GenshinArtifact): number => {
    const circBonus = a.slotKey === 'EQUIP_DRESS' && (a.mainId === 'FIGHT_PROP_CRITICAL' || a.mainId === 'FIGHT_PROP_CRITICAL_HURT') ? 13 : 0;
    const gobBonus = a.slotKey === 'EQUIP_RING' && a.mainId.includes('ADD_HURT') ? 7 : 0;
    return ch.scaling === 'em' ? a.rvPct : a.cv + circBonus + gobBonus + a.rvPct * 0.04;
  };
  const weakest = ch.artifacts.length > 0 ? [...ch.artifacts].sort((a, b) => scoreArt(a) - scoreArt(b))[0] : undefined;
  const weakestSlot = weakest ? { short: weakest.slotShort, label: weakest.slotLabel, cv: weakest.cv, rvPct: weakest.rvPct, grade: weakest.grade } : null;

  if (weakest && fiveStarArts.length >= 3 && (weakest.grade === 'D' || weakest.grade === 'C' || weakest.grade === 'B')) {
    tips.push(`Проще всего усилить слот «${weakest.slotShort}» (${weakest.cv.toFixed(1)} CV, грейд ${weakest.grade}).`);
  }
  if (ch.artifacts.length < 5) {
    tips.push(`Надето только ${ch.artifacts.length} из 5 артефактов.`);
  } else if (ch.sets.some((s) => s.count >= 4)) {
    strengths.push(`Собран полный сет ×4`);
  } else if (ch.sets.filter((s) => s.count >= 2).length < 2) {
    tips.push('Собери сет-бонус 4 предмета или комбинацию 2+2.');
  }

  const maxTalent = Math.max(0, ...ch.talents.map((t) => t.base));
  const avgTalent = ch.talents.length > 0 ? ch.talents.reduce((s, t) => s + t.base, 0) / ch.talents.length : 0;
  if (ch.crowns > 0) strengths.push(`Короновано талантов: ${ch.crowns}`);
  else if (maxTalent < 8 && ch.level >= 80) tips.push(`Ключевой талант лишь ${maxTalent} ур. — докачай до 8–9 для гарантированного прироста.`);
  if (avgTalent >= 8.3 && ch.crowns === 0) strengths.push('Высокая прокачка талантов');

  if (ch.weapon && ch.weapon.level < 90 && ch.level >= 80) {
    tips.push(`Докачай оружие «${ch.weapon.name}» до 90 ур. (сейчас ${ch.weapon.level}).`);
  }
  if (ch.stats.er < 115 && ch.scaling !== 'hp') {
    tips.push(`Восст. энергии ${ch.stats.er.toFixed(0)}% — проверь, хватает ли ульты по откату в отряде.`);
  }
  if (ch.level < 80) {
    tips.push(`Уровень персонажа ${ch.level} — возвышение даст базовые статы и доступ к высоким талантам.`);
  }

  const summary =
    ch.buildScore >= 82
      ? `${ch.name} собран на уровне эндгейма (${ch.buildGrade}, ${ch.totalCv.toFixed(1)} CV) — готов закрывать 12-й этаж Бездны.`
      : ch.buildScore >= 62
        ? `Уверенный рабочий билд ${ch.name} (${ch.buildGrade}, ${ch.totalCv.toFixed(1)} CV)${weakestSlot ? `; главный резерв роста — ${weakestSlot.short.toLowerCase()}.` : '.'}`
        : `Билд ${ch.name} в процессе сборки (${ch.buildGrade}, ${ch.totalCv.toFixed(1)} CV) — начни с базовых уровней, оружия и талантов.`;

  return {
    summary,
    weakestSlot,
    critRatioText,
    critRatioScore,
    strengths: strengths.slice(0, 4),
    tips: tips.slice(0, 4),
  };
}

export function parseGenshinProfile(
  uid: string,
  raw: RawEnkaResponse,
  catalog: CompactGenshinCatalog,
  abyssDetail: GenshinAbyssSummary | null = null,
): GenshinPlayerCard {
  const info = raw.playerInfo ?? {};
  const t = (hash: string | number | undefined, fallback: string): string => {
    const key = String(hash ?? '');
    return (key && catalog.loc[key]?.trim()) || fallback;
  };
  const lookupAvatar = (avatarId: number, depotId?: number) =>
    (depotId ? catalog.avatars[`${avatarId}-${depotId}`] : undefined) ?? catalog.avatars[String(avatarId)];

  let avatarUrl: string | null = null;
  if (info.profilePicture?.id) {
    avatarUrl = uiUrl(catalog.pfps[String(info.profilePicture.id)]);
  }
  if (!avatarUrl && info.profilePicture?.avatarId) {
    const pm = lookupAvatar(info.profilePicture.avatarId);
    avatarUrl = deriveAvatarImages(pm?.side).iconUrl;
  }
  const namecardUrl = info.nameCardId ? uiUrl(catalog.namecards[String(info.nameCardId)]) : null;

  const previews: GenshinPreviewAvatar[] = (info.showAvatarInfoList ?? [])
    .filter((p) => typeof p.avatarId === 'number')
    .map((p) => {
      const id = p.avatarId!;
      const meta = lookupAvatar(id);
      const elKey = (p.energyType ? ENERGY_TYPE_MAP[p.energyType] : undefined) ?? meta?.el ?? 'None';
      const costume = p.costumeId ? meta?.costumes?.[String(p.costumeId)] : undefined;
      return {
        avatarId: id,
        name: t(meta?.nh, fallbackNameFromSide(meta?.side, id)),
        level: Math.max(1, Math.trunc(p.level ?? 1)),
        element: ELEMENT_THEMES[elKey],
        rarity: meta?.r ?? 5,
        iconUrl: deriveAvatarImages(meta?.side, costume).iconUrl,
      };
    });

  const characters: GenshinCharacterBuild[] = (raw.avatarInfoList ?? [])
    .filter((a) => typeof a.avatarId === 'number')
    .map((a) => {
      const avatarId = a.avatarId!;
      const meta = lookupAvatar(avatarId, a.skillDepotId);
      const name = t(meta?.nh, fallbackNameFromSide(meta?.side, avatarId));
      const element = ELEMENT_THEMES[meta?.el ?? 'None'];
      const costume = a.costumeId ? meta?.costumes?.[String(a.costumeId)] : undefined;
      const imgs = deriveAvatarImages(meta?.side, costume);

      const level = Math.max(1, Number.parseInt(a.propMap?.['4001']?.val ?? a.propMap?.['4001']?.ival ?? '1', 10) || 1);
      const asc = clamp(Number.parseInt(a.propMap?.['1002']?.val ?? a.propMap?.['1002']?.ival ?? '0', 10) || 0, 0, 6);
      const maxLevel = PROMOTE_MAX_LEVEL[asc] ?? 90;
      const fp = a.fightPropMap ?? {};
      const hp = Math.round(fp['2000'] ?? 0);
      const baseHp = Math.round(fp['1'] ?? 0);
      const atk = Math.round(fp['2001'] ?? 0);
      const baseAtk = Math.round(fp['4'] ?? 0);
      const def = Math.round(fp['2002'] ?? 0);
      const baseDef = Math.round(fp['7'] ?? 0);
      const em = Math.round(fp['28'] ?? 0);
      const rawCritRate = (fp['20'] ?? 0) * 100;
      const rawCritDmg = (fp['22'] ?? 0) * 100;
      const critRate = r1(rawCritRate);
      const critDmg = r1(rawCritDmg);
      const er = r1((fp['23'] ?? 0) * 100);
      const healBonus = r1((fp['26'] ?? 0) * 100);

      const bonusCandidates: [string, number][] = [
        ['Пиро урон', (fp['40'] ?? 0) * 100],
        ['Электро урон', (fp['41'] ?? 0) * 100],
        ['Гидро урон', (fp['42'] ?? 0) * 100],
        ['Дендро урон', (fp['43'] ?? 0) * 100],
        ['Анемо урон', (fp['44'] ?? 0) * 100],
        ['Гео урон', (fp['45'] ?? 0) * 100],
        ['Крио урон', (fp['46'] ?? 0) * 100],
        ['Физ. урон', (fp['30'] ?? 0) * 100],
      ];
      bonusCandidates.sort((x, y) => y[1] - x[1]);
      const topBonus: [string, number] = bonusCandidates[0] && bonusCandidates[0][1] > 0.5 ? bonusCandidates[0] : [`${element.label} урон`, 0];
      const scaling = detectScaling(avatarId, hp, def, em, atk);

      const unlockedCount = Array.isArray(a.talentIdList) ? a.talentIdList.length : 0;
      const constellations: GenshinConstellation[] = Array.from({ length: 6 }, (_, i) => ({
        index: i + 1,
        unlocked: i < unlockedCount,
        iconUrl: uiUrl(meta?.consts[i]),
      }));

      const skillOrder = meta?.order.length ? meta.order : Object.keys(a.skillLevelMap ?? {}).map(Number).slice(0, 3);
      const talents: GenshinTalent[] = skillOrder.map((sid) => {
        const base = Math.max(1, Math.trunc(a.skillLevelMap?.[String(sid)] ?? 1));
        const proudId = meta?.proud[String(sid)];
        const extra = proudId !== undefined ? Math.max(0, Math.trunc(a.proudSkillExtraLevelMap?.[String(proudId)] ?? 0)) : 0;
        return { id: sid, base, extra, total: base + extra, crowned: base >= 10, iconUrl: uiUrl(meta?.skills[String(sid)]) };
      });
      const crowns = talents.filter((tl) => tl.crowned).length;

      let weapon: GenshinWeapon | null = null;
      let circletMainVal = 0;
      const artBySlot = new Map<string, GenshinArtifact>();
      const setCounts = new Map<string, number>();

      for (const eqItem of a.equipList ?? []) {
        const flat = eqItem.flat;
        if (!flat) continue;
        if (flat.itemType === 'ITEM_WEAPON' && eqItem.weapon) {
          const wPromo = clamp(eqItem.weapon.promoteLevel ?? 0, 0, 6);
          const affixVals = Object.values(eqItem.weapon.affixMap ?? {});
          const refinement = clamp((affixVals[0] ?? 0) + 1, 1, 5);
          const stats = flat.weaponStats ?? [];
          const wBase = Math.round(stats.find((s) => s.appendPropId === 'FIGHT_PROP_BASE_ATTACK')?.statValue ?? 0);
          const wSub = stats.find((s) => s.appendPropId && s.appendPropId !== 'FIGHT_PROP_BASE_ATTACK');
          const subId = wSub?.appendPropId ?? null;
          const baseIcon = uiUrl(flat.icon);
          const awakenIcon = flat.icon && wPromo >= 2 ? uiUrl(`${flat.icon}_Awaken`) : baseIcon;
          weapon = {
            itemId: eqItem.itemId ?? 0,
            name: t(flat.nameTextMapHash, `Оружие #${eqItem.itemId ?? ''}`),
            rarity: clamp(flat.rankLevel ?? 4, 1, 5),
            level: Math.max(1, Math.trunc(eqItem.weapon.level ?? 1)),
            maxLevel: PROMOTE_MAX_LEVEL[wPromo] ?? 90,
            refinement,
            iconUrl: awakenIcon,
            fallbackIconUrl: baseIcon,
            baseAtk: wBase,
            subLabel: subId ? PROP_META[subId]?.short ?? subId : null,
            subText: subId && typeof wSub?.statValue === 'number' ? formatPropValue(subId, wSub.statValue) : null,
          };
        } else if (flat.itemType === 'ITEM_RELIQUARY' && eqItem.reliquary && flat.equipType) {
          const slotInfo = SLOT_ORDER.find((s) => s.key === flat.equipType);
          if (!slotInfo) continue;
          const rawSetId =
            flat.setId !== undefined
              ? String(flat.setId)
              : /UI_RelicIcon_(\d+)_/.exec(flat.icon ?? '')?.[1] ?? '';
          const setName =
            t(flat.setNameTextMapHash, '') || (rawSetId ? catalog.relicSets?.[rawSetId] : undefined) || 'Артефакт';
          setCounts.set(setName, (setCounts.get(setName) ?? 0) + 1);
          const mainId = flat.reliquaryMainstat?.mainPropId ?? '';
          const mainVal = flat.reliquaryMainstat?.statValue ?? 0;
          if (slotInfo.key === 'EQUIP_DRESS') circletMainVal = mainVal;
          let subCv = 0;
          let rawRvUnits = 0;
          const substats: GenshinSubstat[] = (flat.reliquarySubstats ?? []).map((sub) => {
            const id = sub.appendPropId ?? '';
            const val = sub.statValue ?? 0;
            const pm = PROP_META[id];
            const isCrit = id === 'FIGHT_PROP_CRITICAL' || id === 'FIGHT_PROP_CRITICAL_HURT';
            if (id === 'FIGHT_PROP_CRITICAL') subCv += val * 2;
            if (id === 'FIGHT_PROP_CRITICAL_HURT') subCv += val;
            const rawUnits = pm?.maxRoll ? val / pm.maxRoll : 0;
            const units = r1(rawUnits);
            const useful = isCrit || isUsefulSubstat(id, scaling);
            if (useful) rawRvUnits += rawUnits;
            return {
              id,
              label: pm?.short ?? id,
              value: val,
              text: formatPropValue(id, val),
              tier: isCrit ? 'crit' : useful ? 'useful' : 'flat',
              rollUnits: units,
            };
          });
          const exact = exactCritCvFromAppendIds(eqItem.reliquary.appendPropIdList);
          const exactCv = exact !== null && !(exact.cv === 0 && subCv > 0.5);
          const rawCv = exactCv ? exact.cv : subCv;
          const roundedCv = r1(rawCv);
          const rvPct = Math.round(rawRvUnits * 100);
          const isCircletCrit =
            slotInfo.key === 'EQUIP_DRESS' && (mainId === 'FIGHT_PROP_CRITICAL' || mainId === 'FIGHT_PROP_CRITICAL_HURT');
          artBySlot.set(slotInfo.key, {
            slotKey: slotInfo.key,
            slotLabel: slotInfo.label,
            slotShort: slotInfo.short,
            setName,
            rarity: clamp(flat.rankLevel ?? 5, 1, 5),
            level: Math.max(0, Math.trunc((eqItem.reliquary.level ?? 1) - 1)),
            iconUrl: uiUrl(flat.icon),
            mainId,
            mainLabel: PROP_META[mainId]?.short ?? mainId,
            mainText: formatPropValue(mainId, mainVal),
            substats,
            cv: roundedCv,
            rawCv,
            exactCv,
            rvPct,
            grade: artifactGrade(roundedCv, rvPct, isCircletCrit),
          });
        }
      }

      const artifacts = SLOT_ORDER.map((s) => artBySlot.get(s.key)).filter((x): x is GenshinArtifact => Boolean(x));
      const sets = [...setCounts.entries()]
        .filter(([, cnt]) => cnt >= 2)
        .sort((x, y) => y[1] - x[1])
        .map(([setName, count]) => ({ name: setName, count: count >= 4 ? 4 : 2 }));

      const rawTotalCv = artifacts.reduce((sum, ar) => sum + ar.rawCv, 0);
      const totalCv = r1(rawTotalCv);
      const circlet = artBySlot.get('EQUIP_DRESS');
      const circletMainCv = r1(
        circlet?.mainId === 'FIGHT_PROP_CRITICAL'
          ? circletMainVal * 2
          : circlet?.mainId === 'FIGHT_PROP_CRITICAL_HURT'
            ? circletMainVal
            : 0,
      );
      const totalCvWithCirclet = r1(rawTotalCv + circletMainCv);
      const totalCvFull = r1(rawCritRate * 2 + rawCritDmg);
      const exactRollCv = artifacts.length > 0 && artifacts.every((ar) => ar.exactCv);
      const avgRvPct = artifacts.length > 0 ? Math.round(artifacts.reduce((sum, ar) => sum + ar.rvPct, 0) / artifacts.length) : 0;

      const sCrit = scaling === 'em' ? clamp((em / 920) * 100, 15, 100) : clamp((totalCv / 235) * 100, 10, 100);
      const ratio = critRate > 1 ? critDmg / critRate : 0;
      const sBalance = scaling === 'em' ? clamp((er / 165) * 100, 25, 100) : clamp(100 - Math.abs(ratio - 2.0) * 48, 20, 100);
      const sArts = clamp((avgRvPct / 560) * 100 + (sets.some((s) => s.count === 4) ? 10 : sets.length >= 2 ? 5 : 0), 10, 100);
      const topTwoTalents = [...talents].map((tl) => tl.base).sort((x, y) => y - x).slice(0, 2);
      const avgTopT = topTwoTalents.length > 0 ? topTwoTalents.reduce((s, v) => s + v, 0) / topTwoTalents.length : 1;
      const sTalents = clamp((avgTopT / 10) * 100, 10, 100);
      const sWeapon = weapon ? clamp((weapon.level / 90) * 82 + (weapon.rarity === 5 ? 18 : 10), 15, 100) : 10;
      const sCore =
        scaling === 'hp'
          ? clamp((hp / 40_000) * 85 + (level / 90) * 15, 15, 100)
          : scaling === 'def'
            ? clamp((def / 2_600) * 85 + (level / 90) * 15, 15, 100)
            : scaling === 'em'
              ? clamp((level / 90) * 100, 15, 100)
              : clamp((atk / 2_200) * 70 + clamp((er - 100) / 40, 0, 1) * 15 + (level / 90) * 15, 15, 100);

      const radar: GenshinRadarAxis[] = [
        { key: 'crit', label: scaling === 'em' ? 'Мастерство' : 'Крит-масса', score: Math.round(sCrit) },
        { key: 'bal', label: scaling === 'em' ? 'Энергия' : 'Баланс 1:2', score: Math.round(sBalance) },
        { key: 'rv', label: 'Артефакты', score: Math.round(sArts) },
        { key: 'tal', label: 'Таланты', score: Math.round(sTalents) },
        { key: 'weap', label: 'Оружие', score: Math.round(sWeapon) },
        { key: 'core', label: 'База / Ур.', score: Math.round(sCore) },
      ];
      const buildScore = Math.round(sCrit * 0.34 + sArts * 0.24 + sTalents * 0.16 + sBalance * 0.1 + sWeapon * 0.08 + sCore * 0.08);
      const base: Omit<GenshinCharacterBuild, 'advice'> = {
        avatarId,
        name,
        element,
        rarity: meta?.r ?? 5,
        level,
        maxLevel,
        friendship: Math.max(1, Math.trunc(a.fetterInfo?.expLevel ?? 1)),
        constellationsUnlocked: unlockedCount,
        constellations,
        talents,
        crowns,
        iconUrl: imgs.iconUrl,
        sideIconUrl: imgs.sideIconUrl,
        splashUrl: imgs.splashUrl,
        scaling,
        scalingLabel: SCALING_LABELS[scaling],
        stats: { hp, baseHp, atk, baseAtk, def, baseDef, em, critRate, critDmg, er, healBonus, dmgBonusLabel: topBonus[0], dmgBonus: r1(topBonus[1]) },
        weapon,
        artifacts,
        sets,
        totalCv,
        circletMainCv,
        totalCvWithCirclet,
        totalCvFull,
        exactRollCv,
        avgRvPct,
        buildScore,
        buildGrade: buildGradeFromScore(buildScore),
        radar,
      };
      return { ...base, advice: buildCharacterAdvice(base) };
    });

  characters.sort((a, b) => b.buildScore - a.buildScore || b.totalCv - a.totalCv || b.level - a.level);

  const abyssFloor = abyssDetail ? Number.parseInt(abyssDetail.maxFloor.split('-')[0] ?? '0', 10) || 0 : Math.trunc(info.towerFloorIndex ?? 0);
  const abyssChamber = abyssDetail ? Number.parseInt(abyssDetail.maxFloor.split('-')[1] ?? '0', 10) || 0 : Math.trunc(info.towerLevelIndex ?? 0);
  const abyssStars = abyssDetail ? abyssDetail.totalStars : typeof info.towerStarIndex === 'number' ? info.towerStarIndex : null;
  const abyssLabel = abyssFloor > 0 ? `${abyssFloor}-${abyssChamber || 1}${abyssStars !== null ? ` · ★${abyssStars}` : ''}` : null;
  const theaterAct = Math.trunc(info.theaterActIndex ?? 0);
  const theaterStars = typeof info.theaterStarIndex === 'number' ? info.theaterStarIndex : null;
  const theaterLabel = theaterAct > 0 ? `Акт ${theaterAct}${theaterStars !== null ? ` · ★${theaterStars}` : ''}` : null;

  const avgCv = characters.length > 0 ? r1(characters.reduce((s, c) => s + c.totalCv, 0) / characters.length) : 0;
  const avgCvWithCirclet =
    characters.length > 0 ? r1(characters.reduce((s, c) => s + c.totalCvWithCirclet, 0) / characters.length) : 0;
  const avgCvFull = characters.length > 0 ? r1(characters.reduce((s, c) => s + c.totalCvFull, 0) / characters.length) : 0;
  const avgBuildScore = characters.length > 0 ? Math.round(characters.reduce((s, c) => s + c.buildScore, 0) / characters.length) : 0;
  const best = characters[0];

  return {
    uid,
    region: (raw.region?.trim() || regionFromUid(uid)).toUpperCase(),
    nickname: info.nickname?.trim() || `UID ${uid}`,
    signature: info.signature?.trim() || null,
    ar: Math.max(1, Math.trunc(info.level ?? 1)),
    worldLevel: Math.max(0, Math.trunc(info.worldLevel ?? 0)),
    achievements: Math.max(0, Math.trunc(info.finishAchievementNum ?? 0)),
    maxFriendship: Math.max(0, Math.trunc(info.fetterCount ?? 0)),
    abyssLabel,
    abyssFloor,
    abyssChamber,
    abyssStars,
    theaterLabel,
    theaterAct,
    theaterStars,
    stygianIndex: typeof info.stygianIndex === 'number' && info.stygianIndex > 0 ? info.stygianIndex : null,
    avatarUrl,
    namecardUrl,
    showcaseHidden: characters.length === 0,
    previews,
    characters,
    avgCv,
    avgCvWithCirclet,
    avgCvFull,
    avgBuildScore,
    bestCharacter: best
      ? {
          avatarId: best.avatarId,
          name: best.name,
          element: best.element,
          totalCv: best.totalCv,
          totalCvFull: best.totalCvFull,
          buildGrade: best.buildGrade,
          buildScore: best.buildScore,
        }
      : null,
    totalCrowns: characters.reduce((s, c) => s + c.crowns, 0),
    fiveStarCount: characters.filter((c) => c.rarity === 5).length,
    abyssDetail,
  };
}

function abyssScore(c: GenshinPlayerCard): number {
  return c.abyssFloor * 10_000 + c.abyssChamber * 100 + (c.abyssStars ?? 0);
}

export function computeGenshinCompare(a: GenshinPlayerCard, b: GenshinPlayerCard): GenshinCompareReport {
  const specs: { label: string; a: number; b: number; textA: string; textB: string; eps: number }[] = [
    { label: 'Ранг приключений', a: a.ar, b: b.ar, textA: `AR ${a.ar}`, textB: `AR ${b.ar}`, eps: 0 },
    { label: 'Витая Бездна', a: abyssScore(a), b: abyssScore(b), textA: a.abyssLabel ?? '—', textB: b.abyssLabel ?? '—', eps: 0 },
    { label: 'Театр Воображариум', a: a.theaterAct * 20 + (a.theaterStars ?? 0), b: b.theaterAct * 20 + (b.theaterStars ?? 0), textA: a.theaterLabel ?? '—', textB: b.theaterLabel ?? '—', eps: 0 },
    { label: 'Достижения', a: a.achievements, b: b.achievements, textA: String(a.achievements), textB: String(b.achievements), eps: 5 },
    { label: 'Лучший билд (CV)', a: a.bestCharacter?.totalCv ?? 0, b: b.bestCharacter?.totalCv ?? 0, textA: a.bestCharacter ? `${a.bestCharacter.totalCv.toFixed(1)}` : '—', textB: b.bestCharacter ? `${b.bestCharacter.totalCv.toFixed(1)}` : '—', eps: 1.5 },
    { label: 'Средний CV витрины', a: a.avgCv, b: b.avgCv, textA: a.avgCv > 0 ? a.avgCv.toFixed(1) : '—', textB: b.avgCv > 0 ? b.avgCv.toFixed(1) : '—', eps: 1.5 },
    { label: 'Средний рейтинг билда', a: a.avgBuildScore, b: b.avgBuildScore, textA: a.avgBuildScore > 0 ? `${a.avgBuildScore}/100` : '—', textB: b.avgBuildScore > 0 ? `${b.avgBuildScore}/100` : '—', eps: 1 },
    { label: 'Короны на витрине', a: a.totalCrowns, b: b.totalCrowns, textA: String(a.totalCrowns), textB: String(b.totalCrowns), eps: 0 },
    { label: 'Дружба 10 ур.', a: a.maxFriendship, b: b.maxFriendship, textA: String(a.maxFriendship), textB: String(b.maxFriendship), eps: 0 },
  ];

  let winsA = 0;
  let winsB = 0;
  let ties = 0;
  const rows: GenshinCompareMetric[] = specs.map((s) => {
    const winner: 'a' | 'b' | 'tie' = Math.abs(s.a - s.b) <= s.eps ? 'tie' : s.a > s.b ? 'a' : 'b';
    if (winner === 'a') winsA += 1;
    else if (winner === 'b') winsB += 1;
    else ties += 1;
    const peak = Math.max(s.a, s.b, 1);
    return {
      label: s.label,
      textA: s.textA,
      textB: s.textB,
      winner,
      pctA: s.a > 0 ? Math.max(8, Math.round((s.a / peak) * 100)) : 0,
      pctB: s.b > 0 ? Math.max(8, Math.round((s.b / peak) * 100)) : 0,
    };
  });

  const mapB = new Map(b.characters.map((c) => [c.avatarId, c]));
  const shared: GenshinSharedCharCompare[] = [];
  for (const ca of a.characters) {
    const cb = mapB.get(ca.avatarId);
    if (!cb) continue;
    const winner: 'a' | 'b' | 'tie' =
      Math.abs(ca.buildScore - cb.buildScore) <= 1 && Math.abs(ca.totalCv - cb.totalCv) <= 2
        ? 'tie'
        : ca.buildScore !== cb.buildScore
          ? ca.buildScore > cb.buildScore
            ? 'a'
            : 'b'
          : ca.totalCv > cb.totalCv
            ? 'a'
            : 'b';
    shared.push({
      avatarId: ca.avatarId,
      name: ca.name,
      iconUrl: ca.iconUrl,
      elementColor: ca.element.color,
      a: { level: ca.level, cons: ca.constellationsUnlocked, cv: ca.totalCv, score: ca.buildScore, grade: ca.buildGrade, cr: ca.stats.critRate, cd: ca.stats.critDmg, weapon: ca.weapon?.name ?? '—' },
      b: { level: cb.level, cons: cb.constellationsUnlocked, cv: cb.totalCv, score: cb.buildScore, grade: cb.buildGrade, cr: cb.stats.critRate, cd: cb.stats.critDmg, weapon: cb.weapon?.name ?? '—' },
      winner,
    });
  }
  shared.sort((x, y) => Math.max(y.a.score, y.b.score) - Math.max(x.a.score, x.b.score));

  const verdict =
    winsA > winsB
      ? `${a.nickname} впереди ${winsA}:${winsB} по прогрессу и витрине.`
      : winsB > winsA
        ? `${b.nickname} впереди ${winsB}:${winsA} по прогрессу и витрине.`
        : `Равный счёт ${winsA}:${winsB} — аккаунты одного уровня.`;

  return { winsA, winsB, ties, rows, shared, verdict };
}

export function buildGenshinClubReport(
  entries: readonly { userId: string; card: GenshinPlayerCard }[],
  now = new Date(),
): GenshinClubReport {
  const members: GenshinClubMemberRow[] = entries.map(({ userId, card }) => ({
    userId,
    uid: card.uid,
    nickname: card.nickname,
    avatarUrl: card.avatarUrl,
    ar: card.ar,
    achievements: card.achievements,
    maxFriendship: card.maxFriendship,
    abyssLabel: card.abyssLabel ?? '—',
    abyssSort: abyssScore(card),
    theaterLabel: card.theaterLabel ?? '—',
    avgCv: card.avgCv,
    bestCv: card.bestCharacter?.totalCv ?? 0,
    bestCharName: card.bestCharacter?.name ?? null,
    bestCharGrade: card.bestCharacter?.buildGrade ?? null,
    bestCharColor: card.bestCharacter?.element.color ?? '#f5c451',
    crowns: card.totalCrowns,
  }));
  members.sort((a, b) => b.abyssSort - a.abyssSort || b.avgCv - a.avgCv || b.achievements - a.achievements);

  const topBuilds: GenshinClubShowcaseHit[] = entries
    .flatMap(({ card }) =>
      card.characters.map((ch) => {
        const dps = evaluateCharacterDps(ch, card.characters);
        return {
          uid: card.uid,
          owner: card.nickname,
          avatarId: ch.avatarId,
          name: ch.name,
          elementColor: ch.element.color,
          iconUrl: ch.iconUrl,
          level: ch.level,
          cons: ch.constellationsUnlocked,
          totalCv: ch.totalCv,
          totalCvFull: ch.totalCvFull,
          scaling: ch.scaling,
          fairC0Dps: dps.fairC0.dps,
          accountAbsDps: dps.accountAbs.dps,
          benchmarkAbsDps: dps.benchmarkAbs.dps,
          accountTeamLabel: dps.accountAbs.teamLabel,
          benchmarkTeamLabel: dps.benchmarkAbs.teamLabel,
          hasSignature: dps.hasSignatureWeapon,
          weaponRefinement: dps.weaponRefinement,
          buildScore: ch.buildScore,
          buildGrade: ch.buildGrade,
          weapon: ch.weapon?.name ?? '—',
        };
      }),
    )
    .sort((a, b) => b.buildScore - a.buildScore || b.totalCv - a.totalCv)
    .slice(0, 60);

  const allArtifacts: GenshinClubArtifactHit[] = entries.flatMap(({ card }) =>
    card.characters.flatMap((ch) =>
      ch.artifacts
        .filter((ar) => ar.cv > 0 || ar.rvPct >= 200)
        .map((ar) => ({
          uid: card.uid,
          owner: card.nickname,
          avatarId: ch.avatarId,
          charName: ch.name,
          elementColor: ch.element.color,
          slotKey: ar.slotKey,
          slotShort: ar.slotShort,
          setName: ar.setName,
          iconUrl: ar.iconUrl,
          mainLabel: ar.mainLabel,
          mainText: ar.mainText,
          subsSummary: [...ar.substats]
            .sort((x, y) => (x.tier === 'crit' ? 0 : 1) - (y.tier === 'crit' ? 0 : 1) || y.rollUnits - x.rollUnits)
            .slice(0, 3)
            .map((x) => `${x.label} ${x.text}`)
            .join(' · '),
          cv: ar.cv,
          exactCv: ar.exactCv,
          rvPct: ar.rvPct,
          grade: ar.grade,
        })),
    ),
  );
  const bySlotPool = new Set<GenshinClubArtifactHit>();
  for (const s of SLOT_ORDER) {
    allArtifacts
      .filter((a) => a.slotKey === s.key)
      .sort((a, b) => b.cv - a.cv || b.rvPct - a.rvPct)
      .slice(0, 15)
      .forEach((a) => bySlotPool.add(a));
    allArtifacts
      .filter((a) => a.slotKey === s.key)
      .sort((a, b) => b.rvPct - a.rvPct || b.cv - a.cv)
      .slice(0, 10)
      .forEach((a) => bySlotPool.add(a));
  }
  const topArtifacts = [...bySlotPool].sort((a, b) => b.cv - a.cv || b.rvPct - a.rvPct).slice(0, 80);

  const awards: GenshinClubAward[] = [];
  const abyssKing = [...members].filter((m) => m.abyssSort > 0).sort((a, b) => b.abyssSort - a.abyssSort)[0];
  if (abyssKing) awards.push({ icon: '👑', title: 'Король Бездны', winner: abyssKing.nickname, uid: abyssKing.uid, stat: abyssKing.abyssLabel, note: `AR ${abyssKing.ar}`, color: '#f5c451' });
  if (topBuilds[0]) {
    awards.push({ icon: '💎', title: 'Лучший билд клуба', winner: `${topBuilds[0].owner}`, uid: topBuilds[0].uid, stat: `${topBuilds[0].name} · ${topBuilds[0].buildGrade}`, note: `${topBuilds[0].totalCv.toFixed(1)} CV`, color: topBuilds[0].elementColor });
  }
  const avgKing = [...members].filter((m) => m.avgCv > 0).sort((a, b) => b.avgCv - a.avgCv)[0];
  if (avgKing) awards.push({ icon: '⚔', title: 'Мастер критов', winner: avgKing.nickname, uid: avgKing.uid, stat: `${avgKing.avgCv.toFixed(1)} ср. CV`, note: `корон: ${avgKing.crowns}`, color: '#c48bff' });
  const achKing = [...members].filter((m) => m.achievements > 0).sort((a, b) => b.achievements - a.achievements)[0];
  if (achKing) awards.push({ icon: '🏆', title: 'Охотник за ачивками', winner: achKing.nickname, uid: achKing.uid, stat: String(achKing.achievements), note: `дружба 10: ${achKing.maxFriendship}`, color: '#5eead4' });

  if (topArtifacts[0]) {
    const ba = topArtifacts[0];
    awards.push({ icon: '✦', title: 'Лучший артефакт', winner: ba.owner, uid: ba.uid, stat: `${ba.cv.toFixed(1)} CV`, note: `${ba.slotShort} · ${ba.charName} (RV ${ba.rvPct}%)`, color: '#ffdc5e' });
  }
  return { generatedAt: now.toISOString(), memberCount: members.length, members, topBuilds, topArtifacts, awards };
}

function makeMemoryCache(): SwrCacheLike {
  const store = new Map<string, { value: unknown; expiresAt: number; storedAt: Date }>();
  return {
    async swr<T>(key: string, opts: { ttlMs: number; staleMs: number; load: () => Promise<T> }) {
      const hit = store.get(key);
      if (hit && opts.ttlMs > 0 && Date.now() < hit.expiresAt) {
        return { value: hit.value as T, stale: false, storedAt: hit.storedAt };
      }
      const value = await opts.load();
      const storedAt = new Date();
      store.set(key, { value, expiresAt: Date.now() + Math.max(opts.ttlMs, 1000), storedAt });
      return { value, stale: false, storedAt };
    },
  };
}

function hoyoDsHeader(): string {
  const t = Math.floor(Date.now() / 1000);
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let r = '';
  for (let i = 0; i < 6; i += 1) r += chars[randomInt(0, chars.length)] ?? 'a';
  const h = createHash('md5').update(`salt=${HOYO_DS_SALT}&t=${t}&r=${r}`).digest('hex');
  return `${t},${r},${h}`;
}

export function createGenshinStatsService(options: {
  cache?: SwrCacheLike;
  fetchImpl?: FetchLike;
  hoyolabCookie?: string;
} = {}): GenshinStatsService {
  const cache = options.cache ?? makeMemoryCache();
  const fetchImpl: FetchLike = options.fetchImpl ?? ((url, init) => fetch(url, init));
  const cookie = options.hoyolabCookie?.trim() || process.env['HOYOLAB_COOKIE']?.trim() || '';
  const lastForced = new Map<string, number>();

  async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
    const res = await fetchImpl(url, {
      headers: { 'user-agent': ENKA_UA, accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      (err as Error & { status?: number }).status = res.status;
      throw err;
    }
    return (await res.json()) as T;
  }

  async function loadCatalog(): Promise<CompactGenshinCatalog> {
    try {
      const res = await cache.swr<CompactGenshinCatalog>('genshin:enka:catalog:v2', {
        ttlMs: META_TTL_MS,
        staleMs: META_TTL_MS * 2,
        load: async () => {
          const [avatars, namecards, pfps, locBase, locNew, rawRelics] = await Promise.all([
            fetchJson<Record<string, RawEnkaAvatarMeta>>(`${ENKA_STORE_BASE}/gi/avatars.json`),
            fetchJson<Record<string, { Icon?: string }>>(`${ENKA_STORE_BASE}/gi/namecards.json`).catch(() => ({})),
            fetchJson<Record<string, { IconPath?: string }>>(`${ENKA_STORE_BASE}/gi/pfps.json`).catch(() => ({})),
            fetchJson<Record<string, Record<string, string>>>(`${ENKA_STORE_BASE}/loc.json`).catch(() => ({}) as Record<string, Record<string, string>>),
            fetchJson<Record<string, Record<string, string>>>(`${ENKA_STORE_BASE}/gi/locs.json`).catch(() => ({}) as Record<string, Record<string, string>>),
            fetchJson<{ Sets?: Record<string, { Name?: string | number }> }>(`${ENKA_STORE_BASE}/gi/relics.json`).catch(() => ({ Sets: {} })),
          ]);
          if (Object.keys(avatars).length === 0) throw new Error('Empty Enka catalog');
          const locEn = { ...(locBase['en'] ?? {}), ...(locNew['en'] ?? {}) };
          return packGenshinCatalog(avatars, namecards, pfps, locBase['ru'] ?? {}, locNew['ru'] ?? {}, locEn, rawRelics.Sets ?? {});
        },
      });
      return res.value;
    } catch {
      return { avatars: {}, namecards: {}, pfps: {}, loc: {} };
    }
  }

  async function loadHoyoAbyss(uid: string, catalog: CompactGenshinCatalog): Promise<GenshinAbyssSummary | null> {
    if (!cookie) return null;
    const server = serverForUid(uid);
    if (!server) return null;
    try {
      const url = `${CHRONICLE_ABYSS_URL}?schedule_type=1&role_id=${uid}&server=${server}`;
      const json = await fetchJson<{
        retcode?: number;
        data?: {
          is_unlock?: boolean;
          max_floor?: string;
          total_star?: number;
          total_battle_times?: number;
          total_win_times?: number;
          damage_rank?: { avatar_id?: number; value?: number; avatar_icon?: string }[];
          floors?: {
            index?: number;
            levels?: { index?: number; star?: number; battles?: { avatars?: { id?: number; icon?: string }[] }[] }[];
          }[];
        };
      }>(url, {
        Cookie: cookie,
        DS: hoyoDsHeader(),
        'x-rpc-app_version': HOYO_APP_VERSION,
        'x-rpc-client_type': '5',
        'x-rpc-language': 'ru-ru',
      });
      if (json.retcode !== 0 || !json.data?.is_unlock) return null;
      const d = json.data;
      const charName = (id: number) => {
        const m = catalog.avatars[String(id)];
        return (m?.nh && catalog.loc[m.nh]) || fallbackNameFromSide(m?.side, id);
      };
      const topDmg = d.damage_rank?.[0];
      const f12 = (d.floors ?? []).find((f) => f.index === 12);
      const floor12Chambers = (f12?.levels ?? []).map((lv) => ({
        chamber: lv.index ?? 0,
        stars: lv.star ?? 0,
        teams: (lv.battles ?? []).map((b) =>
          (b.avatars ?? []).map((av) => ({
            avatarId: av.id ?? 0,
            name: charName(av.id ?? 0),
            iconUrl: av.icon ?? deriveAvatarImages(catalog.avatars[String(av.id ?? 0)]?.side).iconUrl,
          })),
        ),
      }));
      return {
        maxFloor: d.max_floor ?? '',
        totalStars: d.total_star ?? 0,
        totalBattleTimes: d.total_battle_times ?? 0,
        totalWinTimes: d.total_win_times ?? 0,
        strongestStrike:
          topDmg && topDmg.avatar_id && topDmg.value
            ? {
                avatarId: topDmg.avatar_id,
                value: topDmg.value,
                name: charName(topDmg.avatar_id),
                iconUrl: topDmg.avatar_icon ?? deriveAvatarImages(catalog.avatars[String(topDmg.avatar_id)]?.side).iconUrl,
              }
            : null,
        floor12Chambers,
      };
    } catch {
      return null;
    }
  }

  const getPlayerCard: GenshinStatsService['getPlayerCard'] = async (rawUid, opts = {}) => {
    const uid = parseGenshinUid(rawUid);
    if (!uid) throw new Error('Некорректный UID Genshin (ожидается 9–10 цифр).');
    const now = Date.now();
    const canForce = Boolean(opts.forceRefresh) && now - (lastForced.get(uid) ?? 0) >= REFRESH_COOLDOWN_MS;
    if (canForce) lastForced.set(uid, now);
    let loaded = false;

    const result = await cache.swr<GenshinPlayerCard>(`genshin:enka:player:v4:${uid}`, {
      ttlMs: canForce ? 0 : PROFILE_MIN_TTL_MS,
      staleMs: canForce ? 0 : PROFILE_STALE_MS,
      load: async () => {
        loaded = true;
        const [raw, catalog] = await Promise.all([
          fetchJson<RawEnkaResponse>(`${ENKA_API_BASE}/${uid}`).catch((err: unknown) => {
            const st = (err as { status?: number })?.status;
            if (st === 400) throw new Error('Неверный формат UID.');
            if (st === 404) throw new Error(`Игрок с UID ${uid} не найден в Enka.Network.`);
            if (st === 424) throw new Error('Идёт обслуживание сервера Genshin Impact или Enka.Network.');
            if (st === 429) throw new Error('Слишком много запросов к Enka.Network — попробуй через минуту.');
            throw new Error('Enka.Network сейчас не отвечает. Попробуй обновить чуть позже.');
          }),
          loadCatalog(),
        ]);
        const abyss = await loadHoyoAbyss(uid, catalog);
        return parseGenshinProfile(uid, raw, catalog, abyss);
      },
    });
    return { card: result.value, cached: !loaded, stale: result.stale, storedAt: result.storedAt.toISOString() };
  };

  return {
    getPlayerCard,
    async getCompare(uidA, uidB) {
      const [a, b] = await Promise.all([getPlayerCard(uidA), getPlayerCard(uidB)]);
      return { cardA: a.card, cardB: b.card, report: computeGenshinCompare(a.card, b.card) };
    },
  };
}

export async function loadGenshinClubCards(options: {
  db: Database;
  service: GenshinStatsService;
}): Promise<{ userId: string; card: GenshinPlayerCard }[]> {
  const rows = await options.db
    .select({ userId: gameAccounts.userId, externalId: gameAccounts.externalId })
    .from(gameAccounts)
    .where(and(eq(gameAccounts.provider, 'enka'), isNotNull(gameAccounts.verifiedAt)))
    .orderBy(desc(gameAccounts.updatedAt))
    .limit(CLUB_MAX_MEMBERS);
  const valid = rows
    .map((r) => ({ userId: r.userId, uid: parseGenshinUid(r.externalId) }))
    .filter((x): x is { userId: string; uid: string } => x.uid !== null);
  if (valid.length === 0) return [];

  const out: { userId: string; card: GenshinPlayerCard }[] = [];
  let idx = 0;
  const workers = Array.from({ length: Math.min(CLUB_CONCURRENCY, valid.length) }, async () => {
    while (idx < valid.length) {
      const cur = valid[idx]!;
      idx += 1;
      try {
        const res = await options.service.getPlayerCard(cur.uid);
        out.push({ userId: cur.userId, card: res.card });
      } catch {
        // Пропускаем временно недоступный UID, чтобы клуб и лидерборд открывались всегда.
      }
    }
  });
  await Promise.all(workers);
  return out;
}

export async function loadGenshinClubReport(options: {
  db: Database;
  guildId: string;
  service: GenshinStatsService;
  cache?: SwrCacheLike;
  forceRefresh?: boolean;
  now?: Date;
}): Promise<GenshinClubReport> {
  const build = async (): Promise<GenshinClubReport> => {
    const out = await loadGenshinClubCards({ db: options.db, service: options.service });
    return buildGenshinClubReport(out, options.now);
  };

  if (!options.cache) return build();
  const res = await options.cache.swr<GenshinClubReport>(`genshin:club:v4:${options.guildId}`, {
    ttlMs: options.forceRefresh ? 0 : CLUB_TTL_MS,
    staleMs: options.forceRefresh ? 0 : CLUB_TTL_MS * 3,
    load: build,
  });
  return res.value;
}

export function registerGenshinStatsRoutes(
  server: FastifyInstance,
  options: {
    cache?: SwrCacheLike;
    service?: GenshinStatsService;
    hoyolabCookie?: string;
    publicBaseUrl?: string;
  } = {},
): void {
  const service =
    options.service ??
    createGenshinStatsService({
      ...(options.cache ? { cache: options.cache } : {}),
      ...(options.hoyolabCookie ? { hoyolabCookie: options.hoyolabCookie } : {}),
    });

  server.get<{ Querystring: { q?: string } }>('/genshin/player', async (request, reply) => {
    const q = (request.query.q ?? '').trim();
    if (!q) return reply.type('text/html; charset=utf-8').send(renderGenshinStatsPage({}));
    const uid = parseGenshinUid(q);
    if (uid) return reply.redirect(`/genshin/player/${uid}`);
    return reply
      .code(400)
      .type('text/html; charset=utf-8')
      .send(renderGenshinStatsPage({ query: q, error: 'Введи UID из 9 или 10 цифр (он виден в правом нижнем углу игры).' }));
  });

  server.get<{ Params: { uid: string }; Querystring: { refresh?: string } }>('/genshin/player/:uid', async (request, reply) => {
    const raw = request.params.uid;
    const uid = parseGenshinUid(raw);
    if (!uid) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinStatsPage({ query: raw, error: 'Некорректный UID Genshin (ожидается 9–10 цифр).' }));
    }
    try {
      const result = await service.getPlayerCard(uid, { forceRefresh: request.query.refresh === '1' });
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(renderGenshinStatsPage({ result, ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}) }));
    } catch (err) {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(renderGenshinStatsPage({ query: uid, error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' }));
    }
  });

  server.get<{ Params: { uid: string } }>('/genshin/player/:uid/card.svg', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    if (!uid) return reply.code(400).send({ error: 'Invalid Genshin UID.' });
    try {
      const result = await service.getPlayerCard(uid);
      return reply
        .header('cache-control', 'public, max-age=180')
        .type('image/svg+xml; charset=utf-8')
        .send(renderGenshinPlayerCardSvg(result.card));
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });

  server.get<{ Params: { uid: string } }>('/genshin/player/:uid/card.png', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    if (!uid) return reply.code(400).send({ error: 'Invalid Genshin UID.' });
    try {
      const result = await service.getPlayerCard(uid);
      const png = renderSvgToPng(renderGenshinPlayerCardSvg(result.card));
      return reply.header('cache-control', 'public, max-age=180').type('image/png').send(png);
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Card render error.' });
    }
  });

  server.get<{ Querystring: { a?: string; b?: string } }>('/genshin/compare', async (request, reply) => {
    const qa = (request.query.a ?? '').trim();
    const qb = (request.query.b ?? '').trim();
    if (!qa || !qb) return reply.type('text/html; charset=utf-8').send(renderGenshinComparePage({ queryA: qa, queryB: qb }));
    const uidA = parseGenshinUid(qa);
    const uidB = parseGenshinUid(qb);
    if (!uidA || !uidB) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinComparePage({ queryA: qa, queryB: qb, error: 'Укажи два корректных UID из 9–10 цифр.' }));
    }
    try {
      const data = await service.getCompare(uidA, uidB);
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(renderGenshinComparePage({ queryA: uidA, queryB: uidB, ...data }));
    } catch (err) {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(renderGenshinComparePage({ queryA: qa, queryB: qb, error: err instanceof Error ? err.message : 'Ошибка сравнения.' }));
    }
  });

  server.get<{ Params: { uid: string }; Querystring: { refresh?: string } }>('/api/genshin/player/:uid', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    if (!uid) return reply.code(400).send({ error: 'Invalid Genshin UID.' });
    try {
      return reply
        .header('cache-control', 'private, max-age=30')
        .send(await service.getPlayerCard(uid, { forceRefresh: request.query.refresh === '1' }));
    } catch (err) {
      return reply.code(502).send({ error: err instanceof Error ? err.message : 'Upstream error.' });
    }
  });
}
