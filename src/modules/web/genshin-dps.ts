import type {
  GenshinCharacterBuild,
  GenshinElementKey,
  GenshinPlayerCard,
  GenshinScalingMode,
} from './genshin-stats.js';

export type AmpReactionKind = 'vape15' | 'vape20' | 'melt15' | 'melt20';
export type QuickenReactionKind = 'aggravate' | 'spread';
export type LunarReactionKind = 'lunar-charged' | 'lunar-bloom' | 'lunar';
export type DpsReactionKind = AmpReactionKind | QuickenReactionKind | LunarReactionKind;
export type DpsRankingMode = 'fair' | 'account' | 'benchmark';

export interface BuffBundle {
  atkPct?: number;
  flatAtk?: number;
  hpPct?: number;
  flatHp?: number;
  defPct?: number;
  flatDef?: number;
  em?: number;
  critRate?: number;
  critDmg?: number;
  dmgPct?: number;
  resShred?: number;
  defShred?: number;
  defIgnore?: number;
  reactBonus?: number;
  flatDmgPerRot?: number;
  finalMult?: number;
  grantsHpDrain?: boolean;
  grantsFreeze?: boolean;
  grantsBurning?: boolean;
  notes?: string[];
}

export interface ResolvedBuffBundle {
  atkPct: number;
  flatAtk: number;
  hpPct: number;
  flatHp: number;
  defPct: number;
  flatDef: number;
  em: number;
  critRate: number;
  critDmg: number;
  dmgPct: number;
  resShred: number;
  defShred: number;
  defIgnore: number;
  reactBonus: number;
  flatDmgPerRot: number;
  finalMult: number;
  grantsHpDrain: boolean;
  grantsFreeze: boolean;
  grantsBurning: boolean;
  notes: string[];
}

export type TeamPickMode = 'hybrid' | 'f2p' | 'roster-only';

export interface ConditionalSetContext {
  hasHpDrain: boolean;
  isFreeze: boolean;
  er: number;
  burstShare: number;
  hasBondOfLife: boolean;
  isPlunge: boolean;
  isBurning: boolean;
  isNatlan?: boolean;
  isHexerei?: boolean;
  isPhysical?: boolean;
  elementKey?: GenshinElementKey;
  reactionKind?: DpsReactionKind;
}

export interface ConstellationEffect {
  label: string;
  atkPct?: number;
  flatAtk?: number;
  hpPct?: number;
  defPct?: number;
  em?: number;
  critRate?: number;
  critDmg?: number;
  dmgPct?: number;
  resShred?: number;
  defShred?: number;
  defIgnore?: number;
  reactBonus?: number;
  finalMult?: number;
  talentBoost?: number;
  talentSlot?: 0 | 1 | 2;
}

export type ConstellationNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeroDpsProfile {
  avatarId: number;
  scaling: GenshinScalingMode;
  rotSec: number;
  /** Суммарный motion value за ротацию при талантах 10 ур. (в долях: 50.0 = 5000%). */
  totalMv: number;
  /** Дополнительный MV от МС за ротацию для гибридов (Аль-Хайтам, Нахида, Тигнари). */
  emMv?: number;
  /** Конвертация эффективного HP в плоскую АТК (Ху Тао: доля от HP, кап 4 × baseAtk). */
  hpToFlatAtkRatio?: number;
  /** Доли вклада талантов [Обычная, Элем. навык, Взрыв стихий], сумма = 1. */
  talentWeights: readonly [number, number, number];
  /** Доля урона Взрыва стихий для 4× Эмблемы рассечённой судьбы. */
  burstShare: number;
  /** Рекомендуемое восстановление энергии (%) для стабильной ротации. */
  recommendedEr?: number;
  /** Собственный динамический бонус урона/КШ/АТК от пассивок в бою, отсутствующий в Enka-статах. */
  selfBuffs?: BuffBundle;
  reaction?: {
    kind: DpsReactionKind;
    /** Для Пар/Таяние/Лунных — доля урона с реакцией [0..1]. */
    share?: number;
    /** Для Обострения/Разрастания — число срабатываний за ротацию. */
    hits?: number;
  };
  reactionLabel: string;
  hasHpDrain?: boolean;
  hasBondOfLife?: boolean;
  isFreeze?: boolean;
  isPlunge?: boolean;
  isBurning?: boolean;
  isPhysical?: boolean;
  /** Особое правило Chasca: конвертирует пули от Пиро/Гидро/Крио/Электро тиммейтов. */
  isChasca?: boolean;
  benchmarkTeamLabel: string;
  benchmarkBuffs: BuffBundle;
  cEffects: Partial<Record<ConstellationNumber, ConstellationEffect>>;
}

export interface SupportEvalContext {
  isPlunge?: boolean;
  isFreeze?: boolean;
  isBurning?: boolean;
  isPhysical?: boolean;
  reactionKind?: DpsReactionKind;
  squad?: readonly GenshinCharacterBuild[];
}

export interface SupportContribution {
  buffs: ResolvedBuffBundle;
  tags: string[];
  setKeyUsed: string | null;
}

export interface DpsTeammateNote {
  avatarId: number;
  name: string;
  cons: number;
  elementColor: string;
  iconUrl: string | null;
  summary: string;
  source?: 'account' | 'f2p' | 'benchmark';
}

export interface DpsCalcBreakdown {
  dps: number;
  rotationDmg: number;
  rotSec: number;
  effectiveCr: number;
  effectiveCd: number;
  teamLabel: string;
  teammates: DpsTeammateNote[];
  buffs: string[];
  activeConstellations: string[];
}

export interface CharacterDpsEvaluation {
  avatarId: number;
  name: string;
  cons: number;
  isEstimatedTemplate: boolean;
  reactionLabel: string;
  hasSignatureWeapon: boolean;
  signatureName: string | null;
  weaponRefinement: number | null;
  erPct: number;
  erBracket: number;
  recommendedEr: number;
  erDeficit: number;
  fairC0: DpsCalcBreakdown;
  accountAbs: DpsCalcBreakdown;
  benchmarkAbs: DpsCalcBreakdown;
}

export interface SignatureWeaponSpec {
  avatarId: number;
  name: string;
  keywords: readonly string[];
  baseNote: string;
  passive: {
    dmgPct?: number;
    critRate?: number;
    critDmg?: number;
    atkPct?: number;
    hpPct?: number;
    defPct?: number;
    em?: number;
    defIgnore?: number;
    reactBonus?: number;
  };
  simStatDelta?: {
    critRate?: number;
    critDmg?: number;
    atkPct?: number;
    hpPct?: number;
    defPct?: number;
    em?: number;
    baseAtkBonus?: number;
  };
}

export interface SupportSetPreset {
  id: string;
  label: string;
  setName: string | null;
}

export interface SupportWeaponPreset {
  id: string;
  label: string;
  weaponName: string | null;
  defaultRef: number;
  baseAtkOverride?: number;
  note: string;
}

export interface BenchmarkSupportCatalogEntry {
  avatarId: number;
  name: string;
  element: string;
  role: string;
  defaultSetId: string;
  build: GenshinCharacterBuild;
}

export interface CustomBuffOverrides {
  atkPct?: number;
  flatAtk?: number;
  dmgPct?: number;
  em?: number;
  critRate?: number;
  critDmg?: number;
  resShred?: number;
  defShred?: number;
}

export interface CustomSupportSlotInput {
  char: GenshinCharacterBuild;
  cons: number;
  setOverride?: string | null;
  weaponOverride?: string | null;
  weaponRefinement?: number | null;
  isBenchmark?: boolean;
}

export interface CustomSquadInput {
  carry: GenshinCharacterBuild;
  carryCons: number;
  carryWeaponMode: 'own' | 'signature' | 'nosig';
  carryRefinement: number;
  includeSigPassive: boolean;
  carrySetOverride?: string | null;
  carryTalentLevel?: number | null;
  supports: readonly CustomSupportSlotInput[];
  enemyLevel?: number;
  enemyResPct?: number;
  rotSecOverride?: number | null;
  customBuffs?: CustomBuffOverrides;
}

export interface CustomSquadMultipliers {
  scalingLabel: string;
  effectiveBaseStat: number;
  effectiveCrRaw: number;
  effectiveCrClamped: number;
  crOvercap: number;
  effectiveCd: number;
  critMult: number;
  dmgBonusPct: number;
  reactionMult: number;
  reactionLabel: string;
  defMult: number;
  resMult: number;
  totalMotionPct: number;
  rotSec: number;
}

export interface CustomSquadContribution {
  avatarId: number;
  name: string;
  cons: number;
  isBenchmark: boolean;
  dpsGain: number;
  pctGain: number;
  summary: string;
}

export interface CustomSquadResult {
  breakdown: DpsCalcBreakdown;
  multipliers: CustomSquadMultipliers;
  contributions: CustomSquadContribution[];
  hasSignature: boolean;
  signatureName: string | null;
  activeWeaponLabel: string;
  resonances: string[];
  fairC0Ref: number;
  recommendedEr: number;
  erDeficit: number;
  erAdjustedDps: number;
  carryAvatarId: number;
  carryName: string;
}

export interface SubstatRollPriority {
  key: string;
  label: string;
  rollText: string;
  dpsGain: number;
  pctGain: number;
}

export interface PullValueOption {
  id: string;
  kind: 'constellation' | 'signature' | 'refinement' | 'support';
  label: string;
  detail: string;
  newDps: number;
  dpsGain: number;
  pctGain: number;
  teamLabel: string;
}

export interface AbyssTeamSolution {
  carryAvatarId: number;
  carryName: string;
  carryCons: number;
  elementColor: string;
  iconUrl: string | null;
  hasSignature: boolean;
  dps: number;
  fairC0Dps: number;
  teamLabel: string;
  teammates: DpsTeammateNote[];
}

export interface AbyssTwoTeamAlternative {
  totalDps: number;
  carryAId: number;
  carryBId: number;
  carryA: string;
  carryB: string;
  teamA: string;
  teamB: string;
  dpsA: number;
  dpsB: number;
}

export interface AbyssTwoTeamResult {
  totalDps: number;
  mode: 'hybrid' | 'roster-only';
  sideA: AbyssTeamSolution | null;
  sideB: AbyssTeamSolution | null;
  alternatives: AbyssTwoTeamAlternative[];
}

export const ER_BRACKETS = [100, 110, 120, 130, 140, 160, 180, 200] as const;

const DEFAULT_RECOMMENDED_ER = 120;
const STANDARD_FAIR_WEAPON_BASE_ATK = 565;
const STANDARD_FAIR_WEAPON_CRIT_RATE = 22.1;

/** Возвращает наибольший ER-брекет из `ER_BRACKETS`, не превышающий `erPct` (минимум 100). */
export function getErBracket(erPct: number): number {
  const safe = Number.isFinite(erPct) ? erPct : 100;
  let best: number = ER_BRACKETS[0];
  for (const bracket of ER_BRACKETS) {
    if (bracket <= safe) best = bracket;
    else break;
  }
  return best;
}

/** Заменяет статы оружия на унифицированный стандарт (565 баз. АТК, +22.1% КШ) для честного сравнения артефактов. */
export function normalizeCarryWeapon(carry: GenshinCharacterBuild): GenshinCharacterBuild {
  const stats = { ...carry.stats };
  const oldBaseAtk = Math.max(0, stats.baseAtk);
  const weapon = carry.weapon;
  const standardWeapon: NonNullable<GenshinCharacterBuild['weapon']> = {
    itemId: 0,
    name: `Стандарт 4★ (${STANDARD_FAIR_WEAPON_BASE_ATK} · ${STANDARD_FAIR_WEAPON_CRIT_RATE}% КШ)`,
    rarity: 4,
    level: 90,
    maxLevel: 90,
    refinement: 1,
    iconUrl: null,
    fallbackIconUrl: null,
    baseAtk: STANDARD_FAIR_WEAPON_BASE_ATK,
    subLabel: 'КШ',
    subText: `${STANDARD_FAIR_WEAPON_CRIT_RATE}%`,
  };

  if (!weapon) {
    const newBaseAtk = Math.round(oldBaseAtk + STANDARD_FAIR_WEAPON_BASE_ATK);
    const atkMult = oldBaseAtk > 0 ? clamp((stats.atk - 311) / oldBaseAtk, 1, 3.8) : 1;
    stats.baseAtk = newBaseAtk;
    stats.atk = Math.max(0, Math.round(stats.atk + (newBaseAtk - oldBaseAtk) * (1 + Math.max(0, atkMult - 1))));
    stats.critRate = r1(Math.max(5, stats.critRate) + STANDARD_FAIR_WEAPON_CRIT_RATE);
    stats.critDmg = r1(Math.max(50, stats.critDmg));
    stats.er = r1(Math.max(100, stats.er));
    return { ...carry, stats, weapon: standardWeapon };
  }

  const wBase = Math.max(0, weapon.baseAtk);
  const charBaseAtk = Math.max(100, oldBaseAtk - wBase);
  const newBaseAtk = Math.round(charBaseAtk + STANDARD_FAIR_WEAPON_BASE_ATK);

  const subMatch = weapon.subText ? /[\d.]+/.exec(weapon.subText.replace(',', '.')) : null;
  const parsedSub = subMatch ? Number.parseFloat(subMatch[0]) : Number.NaN;
  const subVal = Number.isFinite(parsedSub) && parsedSub > 0 ? parsedSub : 0;
  const subLabel = weapon.subLabel?.trim() ?? '';

  const atkWithoutSub = subLabel === 'АТК%' ? stats.atk - oldBaseAtk * (subVal / 100) : stats.atk;
  const atkMult = oldBaseAtk > 0 ? clamp((atkWithoutSub - 311) / oldBaseAtk, 1, 3.8) : 1;
  stats.baseAtk = newBaseAtk;
  stats.atk = Math.max(0, Math.round(atkWithoutSub + (newBaseAtk - oldBaseAtk) * (1 + Math.max(0, atkMult - 1))));

  if (subVal > 0) {
    if (subLabel === 'HP%') {
      stats.hp = Math.max(0, Math.round(stats.hp - stats.baseHp * (subVal / 100)));
    } else if (subLabel === 'ЗАЩ%') {
      stats.def = Math.max(0, Math.round(stats.def - stats.baseDef * (subVal / 100)));
    } else if (subLabel === 'КШ') {
      stats.critRate -= subVal;
    } else if (subLabel === 'КУ') {
      stats.critDmg -= subVal;
    } else if (subLabel === 'ВЭ%' || subLabel === 'ВЭ') {
      stats.er -= subVal;
    } else if (subLabel === 'МС') {
      stats.em = Math.max(0, Math.round(stats.em - subVal));
    } else if (subLabel === 'Физ%' && stats.dmgBonusLabel.startsWith('Физ')) {
      stats.dmgBonus = r1(Math.max(0, stats.dmgBonus - subVal));
    }
  }

  stats.hp = Math.max(0, stats.hp);
  stats.def = Math.max(0, stats.def);
  stats.em = Math.max(0, stats.em);
  stats.critRate = r1(Math.max(5, stats.critRate) + STANDARD_FAIR_WEAPON_CRIT_RATE);
  stats.critDmg = r1(Math.max(50, stats.critDmg));
  stats.er = r1(Math.max(100, stats.er));
  stats.dmgBonus = r1(Math.max(0, stats.dmgBonus));

  return { ...carry, stats, weapon: standardWeapon };
}

export const DPS_ASSUMPTIONS_NOTE =
  'Ротационный расчёт (враг 90 ур., резист 10%, база F2P 4★ → свои прем-герои, без покадрового ICD).';

const DEFAULT_ENEMY_LEVEL = 90;
const DEFAULT_BASE_RES = 0.1;
const MAX_TEAMMATES = 3;
const MAX_EXACT_CANDIDATES = 22;
const BUILT_ROSTER_MIN_LEVEL = 70;

const SHIELDER_AVATAR_IDS = new Set<number>([
  10000024, // Beidou
  10000030, // Zhongli
  10000034, // Noelle
  10000039, // Diona
  10000044, // Xinyan
  10000048, // Yanfei
  10000050, // Thoma
  10000061, // Kirara
  10000070, // Nilou (legacy entry retained)
  10000072, // Candace
  10000074, // Layla
  10000082, // Baizhu
  10000107, // Citlali
  10000108, // Lan Yan
  10000116, // Ineffa
  10000131, // Nicole
]);

const HEALER_AVATAR_IDS = new Set<number>([
  10000003, // Jean
  10000014, // Barbara
  10000032, // Bennett
  10000034, // Noelle
  10000035, // Qiqi
  10000039, // Diona
  10000053, // Sayu
  10000054, // Sangonomiya Kokomi
  10000065, // Kuki Shinobu
  10000068, // Dori
  10000077, // Yaoyao
  10000080, // Mika
  10000082, // Baizhu
  10000088, // Charlotte
  10000090, // Chevreuse
  10000093, // Xianyun
  10000095, // Sigewinne
  10000103, // Xilonen
  10000109, // Yumemizuki Mizuki
  10000110, // Iansan
  10000112, // Escoffier
  10000113, // Ifa
]);

const FRACTURED_HALO_PATTERNS: readonly string[] = ['расколотый ореол', 'fractured halo'];

const PECH_ELEMENTS = new Set<GenshinElementKey>(['Pyro', 'Hydro', 'Cryo', 'Electro']);

const NATLAN_AVATAR_IDS = new Set<number>([
  10000100, // Kachina
  10000101, // Kinich
  10000102, // Mualani
  10000103, // Xilonen
  10000104, // Chasca
  10000105, // Ororon
  10000106, // Mavuika
  10000107, // Citlali
  10000110, // Iansan
  10000111, // Varesa
  10000113, // Ifa
]);

const NOD_KRAI_LUNAR_IDS = new Set<number>([
  10000116, // Ineffa
  10000119, // Lauma
  10000120, // Flins
  10000121, // Aino
  10000122, // Nefer
  10000125, // Columbina
]);

export const HEXEREI_AVATAR_IDS = new Set<number>([
  10000020, // Razor
  10000022, // Venti
  10000029, // Klee
  10000031, // Fischl
  10000038, // Albedo
  10000041, // Mona
  10000043, // Sucrose
  10000123, // Durin
  10000128, // Varka
  10000131, // Nicole
  10000132, // Prune
]);

/** Стандартная кривая множителя талантов Genshin Impact, нормированная к 10 ур. (= 1.0). */
const TALENT_MULT_BY_LEVEL: readonly number[] = [
  0.556, // 0 fallback
  0.556, // 1
  0.597, // 2
  0.639, // 3
  0.694, // 4
  0.736, // 5
  0.778, // 6
  0.833, // 7
  0.889, // 8
  0.944, // 9
  1.0, // 10
  1.056, // 11
  1.111, // 12
  1.181, // 13
  1.25, // 14
  1.319, // 15
];

/** Опорные точки LevelMultiplier для реакций (Genshin Wiki; ур. 90 = 1446.85). */
const LEVEL_MULTIPLIER_ANCHORS: readonly (readonly [number, number])[] = [
  [1, 17.17],
  [10, 34.14],
  [20, 80.58],
  [30, 136.29],
  [40, 207.38],
  [50, 323.6],
  [60, 492.88],
  [70, 765.64],
  [80, 1077.44],
  [85, 1253.84],
  [90, 1446.85],
  [95, 1561.47],
  [100, 1674.81],
];

const CONSTELLATION_STEPS: readonly ConstellationNumber[] = [1, 2, 3, 4, 5, 6];

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function r1(value: number): number {
  return Math.round(value * 10) / 10;
}

function normalizeName(raw: string): string {
  return raw.toLowerCase().replaceAll('ё', 'е').replaceAll('’', "'").trim();
}

function hasAnyPattern(normalized: string, patterns: readonly string[]): boolean {
  for (const p of patterns) {
    if (normalized.includes(p)) return true;
  }
  return false;
}

function createEmptyBuffs(): ResolvedBuffBundle {
  return {
    atkPct: 0,
    flatAtk: 0,
    hpPct: 0,
    flatHp: 0,
    defPct: 0,
    flatDef: 0,
    em: 0,
    critRate: 0,
    critDmg: 0,
    dmgPct: 0,
    resShred: 0,
    defShred: 0,
    defIgnore: 0,
    reactBonus: 0,
    flatDmgPerRot: 0,
    finalMult: 1,
    grantsHpDrain: false,
    grantsFreeze: false,
    grantsBurning: false,
    notes: [],
  };
}

function mergeBuffs(target: ResolvedBuffBundle, patch: BuffBundle | undefined): void {
  if (!patch) return;
  target.atkPct += patch.atkPct ?? 0;
  target.flatAtk += patch.flatAtk ?? 0;
  target.hpPct += patch.hpPct ?? 0;
  target.flatHp += patch.flatHp ?? 0;
  target.defPct += patch.defPct ?? 0;
  target.flatDef += patch.flatDef ?? 0;
  target.em += patch.em ?? 0;
  target.critRate += patch.critRate ?? 0;
  target.critDmg += patch.critDmg ?? 0;
  target.dmgPct += patch.dmgPct ?? 0;
  target.resShred += patch.resShred ?? 0;
  target.defShred += patch.defShred ?? 0;
  target.defIgnore += patch.defIgnore ?? 0;
  target.reactBonus += patch.reactBonus ?? 0;
  target.flatDmgPerRot += patch.flatDmgPerRot ?? 0;
  if (patch.finalMult !== undefined && patch.finalMult > 0) {
    target.finalMult *= patch.finalMult;
  }
  if (patch.grantsHpDrain) target.grantsHpDrain = true;
  if (patch.grantsFreeze) target.grantsFreeze = true;
  if (patch.grantsBurning) target.grantsBurning = true;
  if (patch.notes) {
    for (const note of patch.notes) {
      if (note) target.notes.push(note);
    }
  }
}

function interpolateLevelMultiplier(charLevel: number): number {
  const first = LEVEL_MULTIPLIER_ANCHORS[0]!;
  const last = LEVEL_MULTIPLIER_ANCHORS[LEVEL_MULTIPLIER_ANCHORS.length - 1]!;
  const lv = clamp(charLevel, first[0], last[0]);
  for (let i = 0; i < LEVEL_MULTIPLIER_ANCHORS.length - 1; i += 1) {
    const a = LEVEL_MULTIPLIER_ANCHORS[i]!;
    const b = LEVEL_MULTIPLIER_ANCHORS[i + 1]!;
    if (lv >= a[0] && lv <= b[0]) {
      if (lv === a[0]) return a[1];
      if (lv === b[0]) return b[1];
      const t = (lv - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return last[1];
}

function talentMultiplier(level: number): number {
  const clamped = Math.round(clamp(level, 1, TALENT_MULT_BY_LEVEL.length - 1));
  return TALENT_MULT_BY_LEVEL[clamped] ?? 1.0;
}

function readSupportTalent(support: GenshinCharacterBuild, slot: 0 | 1 | 2, fallback = 9): number {
  const talent = support.talents[slot];
  if (!talent) return fallback;
  return clamp(talent.total, 1, 15);
}

/** Множитель защиты врага (срез и игнор ограничены диапазоном [0, 90]%). */
export function calcDefMultiplier(
  charLevel: number,
  enemyLevel = DEFAULT_ENEMY_LEVEL,
  defShredPct = 0,
  defIgnorePct = 0,
): number {
  const shred = clamp(defShredPct, 0, 90);
  const ignore = clamp(defIgnorePct, 0, 90);
  const c = Math.max(0, charLevel) + 100;
  const e = Math.max(0, enemyLevel) + 100;
  return c / (c + e * (1 - shred / 100) * (1 - ignore / 100));
}

/** Множитель элементального/физ. сопротивления врага по кусочной формуле Genshin Wiki. */
export function calcResMultiplier(baseRes = DEFAULT_BASE_RES, shredPct = 0): number {
  const r = baseRes - shredPct / 100;
  if (r < 0) return 1 - r / 2;
  if (r < 0.75) return 1 - r;
  return 1 / (4 * r + 1);
}

/** Множитель усиливающих реакций (Пар / Таяние). */
export function calcAmpMultiplier(kind: AmpReactionKind, em: number, reactBonusPct = 0): number {
  const safeEm = Math.max(0, em);
  const base = kind === 'vape20' || kind === 'melt20' ? 2.0 : 1.5;
  return base * (1 + (2.78 * safeEm) / (safeEm + 1400) + reactBonusPct / 100);
}

/** Аддитивный базовый бонус урона от Стимуляции (Обострение / Разрастание). */
export function calcQuickenFlat(
  charLevel: number,
  kind: QuickenReactionKind,
  em: number,
  reactBonusPct = 0,
): number {
  const safeEm = Math.max(0, em);
  const lm = interpolateLevelMultiplier(charLevel);
  const coeff = kind === 'spread' ? 1.25 : 1.15;
  return lm * coeff * (1 + (5 * safeEm) / (safeEm + 1200) + reactBonusPct / 100);
}

function calcLunarMultiplier(em: number, share: number, reactBonusPct: number): number {
  const s = clamp(share, 0, 1);
  if (s <= 0) return 1;
  const safeEm = Math.max(0, em);
  const bonus = (6 * safeEm) / (safeEm + 2000) + reactBonusPct / 100;
  return 1 + s * Math.max(0, bonus);
}

interface ConditionalSetRule {
  id: string;
  patterns: readonly string[];
  apply: (out: ResolvedBuffBundle, ctx: ConditionalSetContext) => void;
}

const CONDITIONAL_SET_RULES: readonly ConditionalSetRule[] = [
  {
    id: 'mh',
    patterns: ['marechaussee hunter', 'охотник сумеречного'],
    apply: (out, ctx) => {
      out.dmgPct += 15;
      if (ctx.hasHpDrain) {
        out.critRate += 36;
        out.notes.push('4× Охотник (+36% КШ, +15% урона)');
      } else {
        out.notes.push('4× Охотник (+15% урона)');
      }
    },
  },
  {
    id: 'obsidian',
    patterns: ['obsidian codex', 'обсидиановый фолиант'],
    apply: (out, ctx) => {
      if (ctx.isNatlan) {
        out.critRate += 40;
        out.dmgPct += 15;
        out.notes.push('4× Обсидиан (+40% КШ, +15% урона)');
      }
    },
  },
  {
    id: 'blizzard',
    patterns: ['blizzard strayer', 'заблудший в метели'],
    apply: (out, ctx) => {
      const cr = ctx.isFreeze ? 40 : 20;
      out.critRate += cr;
      out.notes.push(`4× Метель (+${cr}% КШ)`);
    },
  },
  {
    id: 'emblem',
    patterns: ['emblem of severed fate', 'эмблема рассеченной судьбы'],
    apply: (out, ctx) => {
      const dmg = Math.min(75, Math.max(0, ctx.er) * 0.25) * clamp(ctx.burstShare, 0, 1);
      if (dmg > 0) {
        out.dmgPct += dmg;
        out.notes.push(`4× Эмблема (+${r1(dmg)}% урона)`);
      }
    },
  },
  {
    id: 'whimsy',
    patterns: ['fragment of harmonic whimsy', 'harmonic whimsy', 'фрагмент гармонической фантазии'],
    apply: (out, ctx) => {
      if (ctx.hasBondOfLife) {
        out.dmgPct += 54;
        out.notes.push('4× Фантазия (+54% урона)');
      }
    },
  },
  {
    id: 'reverie',
    patterns: ['unfinished reverie', 'незаконченные грезы'],
    apply: (out, ctx) => {
      if (ctx.isBurning) {
        out.dmgPct += 50;
        out.notes.push('4× Грёзы (+50% урона)');
      }
    },
  },
  {
    id: 'golden_troupe',
    patterns: ['golden troupe', 'золотая труппа'],
    apply: (out) => {
      out.dmgPct += 65;
      out.notes.push('4× Золотая труппа (+65% урона)');
    },
  },
  {
    id: 'gilded',
    patterns: ['gilded dreams', 'позолоченные сны'],
    apply: (out) => {
      out.em += 150;
      out.atkPct += 14;
      out.notes.push('4× Позолоченные сны (+150 МС, +14% АТК)');
    },
  },
  {
    id: 'crimson_witch',
    patterns: ['crimson witch', 'горящая алая ведьма'],
    apply: (out) => {
      out.dmgPct += 15;
      out.reactBonus += 15;
      out.notes.push('4× Алая ведьма (+15% урона, +15% реакц.)');
    },
  },
  {
    id: 'desert_pavilion',
    patterns: ['desert pavilion', 'хроники чертогов'],
    apply: (out) => {
      out.dmgPct += 40;
      out.notes.push('4× Чертоги в пустыне (+40% урона)');
    },
  },
  {
    id: 'nighttime_whispers',
    patterns: ['nighttime whispers', 'ночной шепот'],
    apply: (out) => {
      out.dmgPct += 50;
      out.notes.push('4× Ночной шёпот (+50% урона)');
    },
  },
  {
    id: 'vermillion',
    patterns: ['vermillion hereafter', 'киноварное загробье'],
    apply: (out, ctx) => {
      if (ctx.hasHpDrain) {
        out.atkPct += 48;
        out.notes.push('4× Киноварь (+48% АТК)');
      }
    },
  },
  {
    id: 'shimenawa',
    patterns: ['shimenawa', 'воспоминания симэнавы'],
    apply: (out) => {
      out.dmgPct += 45;
      out.notes.push('4× Симэнава (+45% урона)');
    },
  },
  {
    id: 'gladiator',
    patterns: ['gladiator', 'конец гладиатора'],
    apply: (out) => {
      out.dmgPct += 30;
      out.notes.push('4× Гладиатор (+30% урона)');
    },
  },
  {
    id: 'wanderers_troupe',
    patterns: ["wanderer's troupe", 'wanderers troupe', 'странствующий ансамбль'],
    apply: (out) => {
      out.dmgPct += 30;
      out.notes.push('4× Ансамбль (+30% урона)');
    },
  },
  {
    id: 'deep_galleries',
    patterns: ['finale of the deep galleries', 'финал галерей глубин', 'финал глубоких галерей'],
    apply: (out) => {
      out.dmgPct += 55;
      out.notes.push('4× Финал галерей глубин (+55% урона)');
    },
  },
  {
    id: 'long_nights_oath',
    patterns: ["long night's oath", 'long nights oath', 'клятва долгой ночи'],
    apply: (out, ctx) => {
      if (ctx.isPlunge) {
        out.dmgPct += 60;
        out.notes.push('4× Клятва долгой ночи (+60% урона)');
      }
    },
  },
  {
    id: 'skys_unveiling',
    patterns: [
      "night of the sky's unveiling",
      'night of the skys unveiling',
      'ночь открытия неба',
      'ночь откровения',
      'небесного откровения',
    ],
    apply: (out) => {
      out.critRate += 30;
      out.reactBonus += 10;
      out.notes.push('4× Ночь открытия неба (+30% КШ, +10% реакц.)');
    },
  },
  {
    id: 'aubade',
    patterns: ['aubade of morningstar and moon', 'рассветная песнь звезды и луны', 'рассветная песнь'],
    apply: (out, ctx) => {
      const isLunar =
        ctx.reactionKind === 'lunar' ||
        ctx.reactionKind === 'lunar-charged' ||
        ctx.reactionKind === 'lunar-bloom';
      if (isLunar) {
        out.reactBonus += 60;
        out.notes.push('4× Рассветная песнь (+60% лун. реакц.)');
      } else {
        out.notes.push('4× Рассветная песнь (нужна лун. реакц.)');
      }
    },
  },
  {
    id: 'rising_winds',
    patterns: ['a day carved from rising winds', 'day carved from rising winds', 'день восходящих ветров'],
    apply: (out, ctx) => {
      out.atkPct += 25;
      if (ctx.isHexerei) {
        out.critRate += 20;
        out.notes.push('4× День восходящих ветров (+25% АТК, +20% КШ)');
      } else {
        out.notes.push('4× День восходящих ветров (+25% АТК)');
      }
    },
  },
  {
    id: 'deep_shadow',
    patterns: ['disenchantment in deep shadow', 'застывшее в тени разочарование', 'застывшее в тени'],
    apply: (out, ctx) => {
      out.critRate += 16;
      const qualifies =
        ctx.elementKey === undefined ||
        ctx.elementKey === 'Cryo' ||
        ctx.elementKey === 'Electro' ||
        Boolean(ctx.isPhysical);
      if (qualifies) {
        out.reactBonus += 40;
        out.notes.push('4× Застывшее в тени (+16% КШ, +40% реакц.)');
      } else {
        out.notes.push('4× Застывшее в тени (+16% КШ)');
      }
    },
  },
  {
    id: 'scarlet_proof',
    patterns: ['scarlet proof', 'багряное доказательство'],
    apply: (out, ctx) => {
      out.critRate += 16;
      const qualifies =
        ctx.elementKey === undefined ||
        ctx.elementKey === 'Anemo' ||
        PECH_ELEMENTS.has(ctx.elementKey);
      if (qualifies) {
        out.reactBonus += 40;
        out.notes.push('4× Багряное доказательство (+16% КШ, +40% реакц.)');
      } else {
        out.notes.push('4× Багряное доказательство (+16% КШ)');
      }
    },
  },
  {
    id: 'heart_furnace',
    patterns: ['heart of the furnace', 'сердце горна'],
    apply: (out) => {
      out.atkPct += 12;
      out.reactBonus += 50;
      out.notes.push('4× Сердце горна (+12% АТК, +50% реакц.)');
    },
  },
  {
    id: 'husk',
    patterns: ['husk of opulent dreams', 'кокон сладких грез'],
    apply: (out) => {
      out.defPct += 24;
      out.dmgPct += 24;
      out.notes.push('4× Кокон (+24% ЗАЩ, +24% Гео)');
    },
  },
  {
    id: 'nymphs_dream',
    patterns: ["nymph's dream", 'nymphs dream', 'сон нимфы'],
    apply: (out) => {
      out.atkPct += 25;
      out.dmgPct += 15;
      out.notes.push('4× Сон нимфы (+25% АТК, +15% Гидро)');
    },
  },
  {
    id: 'heart_of_depth',
    patterns: ['heart of depth', 'сердце глубин'],
    apply: (out) => {
      out.dmgPct += 30;
      out.notes.push('4× Сердце глубин (+30% урона)');
    },
  },
  {
    id: 'thundering_fury',
    patterns: ['thundering fury', 'громогласный рев ярости'],
    apply: (out) => {
      out.reactBonus += 20;
      out.notes.push('4× Рёв ярости (+20% Обостр.)');
    },
  },
  {
    id: 'pale_flame',
    patterns: ['pale flame', 'бледный огонь'],
    apply: (out, ctx) => {
      out.atkPct += 18;
      if (ctx.isPhysical) {
        out.dmgPct += 25;
        out.notes.push('4× Бледный огонь (+18% АТК, +25% физ.)');
      } else {
        out.notes.push('4× Бледный огонь (+18% АТК)');
      }
    },
  },
  {
    id: 'retracing_bolide',
    patterns: ['retracing bolide', 'встречная комета'],
    apply: (out) => {
      out.dmgPct += 35;
      out.notes.push('4× Встречная комета (+35% урона)');
    },
  },
  {
    id: 'echoes',
    patterns: ['echoes of an offering', 'отголоски подношения'],
    apply: (out) => {
      out.dmgPct += 28;
      out.notes.push('4× Отголоски подношения (+28% ур. ср.)');
    },
  },
  {
    id: 'vourukasha',
    patterns: ["vourukasha's glow", 'vourukashas glow', 'сияние вурукаши'],
    apply: (out, ctx) => {
      const dmg = ctx.hasHpDrain ? 40 : 10;
      out.dmgPct += dmg;
      out.notes.push(`4× Вурукаши (+${dmg}% урона)`);
    },
  },
  {
    id: 'paradise_lost',
    patterns: ['flower of paradise lost', 'цветок потерянного рая'],
    apply: (out) => {
      out.reactBonus += 80;
      out.notes.push('4× Цветок потерянного рая (+80% бутон.)');
    },
  },
  {
    id: 'bloodstained',
    patterns: ['bloodstained chivalry', 'рыцарь крови'],
    apply: (out) => {
      out.dmgPct += 25;
      out.notes.push('4× Рыцарь крови (+25% урона ср.)');
    },
  },
];

/** Определяет условные бонусы полных (4×) сетов артефактов керри на RU и EN. */
export function detectConditionalSetBuffs(
  sets: readonly { name: string; count: number }[],
  ctx: ConditionalSetContext,
): ResolvedBuffBundle {
  const out = createEmptyBuffs();
  const seen = new Set<string>();
  for (const set of sets) {
    if (set.count < 4 || !set.name) continue;
    const norm = normalizeName(set.name);
    for (const rule of CONDITIONAL_SET_RULES) {
      if (seen.has(rule.id)) continue;
      if (hasAnyPattern(norm, rule.patterns)) {
        seen.add(rule.id);
        rule.apply(out, ctx);
        break;
      }
    }
  }
  return out;
}

/** Подтверждённые 5★ сигнатурные оружия профилированных персонажей (условные боевые пассивки R1). */
export const SIGNATURE_WEAPONS: Readonly<Record<number, SignatureWeaponSpec>> = {
  10000096: {
    avatarId: 10000096,
    name: 'Очертания алой луны',
    keywords: ['очертания алой луны', "crimson moon's semblance", 'crimson moons semblance'],
    baseNote: 'Долг жизни ≥30%: +36% урона',
    passive: { dmgPct: 36 },
    simStatDelta: { baseAtkBonus: 110, critRate: 10 },
  },
  10000106: {
    avatarId: 10000106,
    name: 'Тысяча ослепительных солнц',
    keywords: ['тысяча ослепительных солнц', 'a thousand blazing suns', 'thousand blazing suns'],
    baseNote: 'Ночной дух: +49% АТК, +35% КУ',
    passive: { atkPct: 49, critDmg: 35 },
    simStatDelta: { baseAtkBonus: 175, critRate: 11 },
  },
  10000087: {
    avatarId: 10000087,
    name: 'Обряд вечного течения',
    keywords: ['обряд вечного течения', 'tome of the eternal flow'],
    baseNote: '3 стака заряж. атаки: +42% урона',
    passive: { dmgPct: 42 },
    simStatDelta: { critDmg: 44, hpPct: 16 },
  },
  10000089: {
    avatarId: 10000089,
    name: 'Блеск тихих вод',
    keywords: ['блеск тихих вод', 'splendor of tranquil waters'],
    baseNote: 'Стаки HP: +24% урона, +28% HP',
    passive: { dmgPct: 24, hpPct: 28 },
    simStatDelta: { critDmg: 50 },
  },
  10000046: {
    avatarId: 10000046,
    name: 'Посох Хомы',
    keywords: ['посох хомы', 'staff of homa'],
    baseNote: 'Ниже 50% HP: доп. бонус АТК от HP',
    passive: { atkPct: 42 },
    simStatDelta: { baseAtkBonus: 98, critDmg: 44, hpPct: 20 },
  },
  10000114: {
    avatarId: 10000114,
    name: 'Лазурное сияние',
    keywords: ['лазурное сияние', 'azurelight'],
    baseNote: 'При 0 энергии: +48% АТК, +40% КУ',
    passive: { atkPct: 48, critDmg: 40 },
    simStatDelta: { baseAtkBonus: 110, critRate: 22 },
  },
  10000102: {
    avatarId: 10000102,
    name: 'Лови волну',
    keywords: ['лови волну', "surf's up", 'surfs up'],
    baseNote: 'Стаки после Пара: +40% урона ср.',
    passive: { dmgPct: 40 },
    simStatDelta: { critDmg: 44, hpPct: 20 },
  },
  10000111: {
    avatarId: 10000111,
    name: 'Переливающиеся чаяния',
    keywords: ['переливающиеся чаяния', 'vivid notions'],
    baseNote: 'Падения: +56% КУ ср.',
    passive: { critDmg: 56 },
    simStatDelta: { baseAtkBonus: 110, critDmg: 22, atkPct: 28 },
  },
  10000101: {
    avatarId: 10000101,
    name: 'Клык Горного короля',
    keywords: ['клык горного короля', 'fang of the mountain king'],
    baseNote: '6 стаков Горения: +60% урона',
    passive: { dmgPct: 60 },
    simStatDelta: { baseAtkBonus: 175, critRate: 11 },
  },
  10000104: {
    avatarId: 10000104,
    name: 'Алое перо звёздного грифа',
    keywords: ['алое перо звездного грифа', "astral vulture's crimson plumage", 'astral vultures crimson plumage'],
    baseNote: 'После Рассеивания: +24% АТК, +44% урона',
    passive: { atkPct: 24, dmgPct: 44 },
    simStatDelta: { baseAtkBonus: 98, critDmg: 36 },
  },
  10000091: {
    avatarId: 10000091,
    name: 'Вердикт',
    keywords: ['вердикт', 'verdict'],
    baseNote: '2 печати Кристалла: +26% урона ср.',
    passive: { dmgPct: 26 },
    simStatDelta: { baseAtkBonus: 110, critRate: 22, atkPct: 20 },
  },
  10000098: {
    avatarId: 10000098,
    name: 'Отпущение грехов',
    keywords: ['отпущение грехов', 'absolution'],
    baseNote: '3 стака Долга жизни: +48% урона',
    passive: { dmgPct: 48 },
    simStatDelta: { baseAtkBonus: 110, critDmg: 44 },
  },
  10000086: {
    avatarId: 10000086,
    name: 'Казначейский надзор',
    keywords: ['казначейский надзор', 'cashflow supervision'],
    baseNote: '3 стака смены HP: +45% урона ср.',
    passive: { dmgPct: 45 },
    simStatDelta: { baseAtkBonus: 110, critRate: 22, atkPct: 16 },
  },
  10000084: {
    avatarId: 10000084,
    name: 'Первый великий фокус',
    keywords: ['первый великий фокус', 'the first great magic'],
    baseNote: 'Моно Пиро стаки: +48% АТК',
    passive: { atkPct: 48 },
    simStatDelta: { baseAtkBonus: 98, critDmg: 36 },
  },
  10000099: {
    avatarId: 10000099,
    name: 'Элегия Люмидус',
    keywords: ['элегия люмидус', 'lumidouce elegy'],
    baseNote: '2 стака Горения: +36% урона',
    passive: { dmgPct: 36 },
    simStatDelta: { baseAtkBonus: 98, critRate: 22, atkPct: 15 },
  },
  10000075: {
    avatarId: 10000075,
    name: 'Воспоминания Тулайтуллы',
    keywords: ['воспоминания тулайтуллы', "tulaytullah's remembrance", 'tulaytullahs remembrance'],
    baseNote: 'Стойка навыка: +44% урона ср.',
    passive: { dmgPct: 44 },
    simStatDelta: { baseAtkBonus: 110, critDmg: 22 },
  },
  10000026: {
    avatarId: 10000026,
    name: 'Нефритовый коршун',
    keywords: ['нефритовый коршун', 'primordial jade winged-spear'],
    baseNote: '7 стаков: +22.4% АТК, +12% урона',
    passive: { atkPct: 22.4, dmgPct: 12 },
    simStatDelta: { baseAtkBonus: 110, critRate: 11 },
  },
  10000052: {
    avatarId: 10000052,
    name: 'Сияющая жатва',
    keywords: ['сияющая жатва', 'engulfing lightning'],
    baseNote: 'После ульты: +32% АТК, +8% урона ср.',
    passive: { atkPct: 32, dmgPct: 8 },
    simStatDelta: { baseAtkBonus: 98, atkPct: 28 },
  },
  10000002: {
    avatarId: 10000002,
    name: 'Рассекающий туман',
    keywords: ['рассекающий туман', 'mistsplitter reforged'],
    baseNote: '3 печати тумана: +28% урона',
    passive: { dmgPct: 28 },
    simStatDelta: { baseAtkBonus: 110, critDmg: 32 },
  },
  10000060: {
    avatarId: 10000060,
    name: 'Аква симулякрум',
    keywords: ['аква симулякрум', 'aqua simulacrum'],
    baseNote: 'Рядом с врагом: +20% урона',
    passive: { dmgPct: 20 },
    simStatDelta: { critDmg: 56, hpPct: 16 },
  },
  10000037: {
    avatarId: 10000037,
    name: 'Лук Амоса',
    keywords: ['лук амоса', "amos' bow", 'amos bow'],
    baseNote: 'Дальность выстрела: +40% урона ср.',
    passive: { dmgPct: 40 },
    simStatDelta: { baseAtkBonus: 98, atkPct: 24 },
  },
  10000049: {
    avatarId: 10000049,
    name: 'Громовой пульс',
    keywords: ['громовой пульс', 'thundering pulse'],
    baseNote: '3 печати грома: +36% урона ср.',
    passive: { dmgPct: 36 },
    simStatDelta: { baseAtkBonus: 98, critDmg: 36, atkPct: 20 },
  },
  10000029: {
    avatarId: 10000029,
    name: 'Молитва святым ветрам',
    keywords: ['молитва святым ветрам', 'lost prayer to the sacred winds'],
    baseNote: 'На поле (ср. 2 стака): +16% урона',
    passive: { dmgPct: 16 },
    simStatDelta: { baseAtkBonus: 98, critRate: 22 },
  },
  10000078: {
    avatarId: 10000078,
    name: 'Свет лиственного разреза',
    keywords: ['свет лиственного разреза', 'light of foliar incision'],
    baseNote: 'Бонус от МС: +24% урона, +60 МС экв.',
    passive: { dmgPct: 24, em: 60 },
    simStatDelta: { critDmg: 56, critRate: 4 },
  },
  10000073: {
    avatarId: 10000073,
    name: 'Сновидения тысячи ночей',
    keywords: ['сновидения тысячи ночей', 'a thousand floating dreams', 'thousand floating dreams'],
    baseNote: 'Пассивка стихий: +20% урона, +32 МС',
    passive: { dmgPct: 20, em: 32 },
    simStatDelta: { em: 120 },
  },
  10000051: {
    avatarId: 10000051,
    name: 'Песнь разбитых сосен',
    keywords: ['песнь разбитых сосен', 'song of broken pines'],
    baseNote: 'Тысячелетняя симфония: +20% АТК, +12% ур.',
    passive: { atkPct: 20, dmgPct: 12 },
    simStatDelta: { baseAtkBonus: 175, atkPct: 16 },
  },
  10000058: {
    avatarId: 10000058,
    name: 'Истина кагура',
    keywords: ['истина кагура', "kagura's verity", 'kaguras verity'],
    baseNote: '3 стака танца: +40% урона ср.',
    passive: { dmgPct: 40 },
    simStatDelta: { baseAtkBonus: 98, critDmg: 36 },
  },
  10000069: {
    avatarId: 10000069,
    name: 'Охотничья тропа',
    keywords: ['охотничья тропа', "hunter's path", 'hunters path'],
    baseNote: 'Бонус CA от МС: +26% урона, +50 МС экв.',
    passive: { dmgPct: 26, em: 50 },
    simStatDelta: { critRate: 30 },
  },
  10000116: {
    avatarId: 10000116,
    name: 'Расколотый ореол',
    keywords: ['расколотый ореол', 'fractured halo'],
    baseNote: 'Навык/ульта + щит: +24% АТК, +40% ур. Лунного заряда',
    passive: { atkPct: 24, reactBonus: 40 },
    simStatDelta: { baseAtkBonus: 98, critDmg: 36 },
  },
  10000119: {
    avatarId: 10000119,
    name: 'Зеркало прядильщицы ночи',
    keywords: ['зеркало прядильщицы ночи', "nightweaver's looking glass", 'nightweavers looking glass'],
    baseNote: 'Двойной бафф: +120 МС, +40% Лун. бутонизации',
    passive: { em: 120, reactBonus: 40 },
    simStatDelta: { em: 100 },
  },
  10000120: {
    avatarId: 10000120,
    name: 'Окровавленные руины',
    keywords: ['окровавленные руины', 'bloodsoaked ruins'],
    baseNote: 'Ульта + Лунный заряд: +36% Лун. заряда, +28% КУ',
    passive: { reactBonus: 36, critDmg: 28 },
    simStatDelta: { baseAtkBonus: 110, critRate: 11 },
  },
  10000122: {
    avatarId: 10000122,
    name: 'Шкатулка истин',
    keywords: ['шкатулка истин', 'reliquary of truth'],
    baseNote: 'Лунная синергия: +120 МС, +36% КУ',
    passive: { em: 120, critDmg: 36 },
    simStatDelta: { critDmg: 44, critRate: 8 },
  },
  10000123: {
    avatarId: 10000123,
    name: 'Атаме артис',
    keywords: ['атаме артис', 'athame artis'],
    baseNote: 'Боевой бафф: +20% АТК, +24% урона, +16% КУ',
    passive: { atkPct: 20, dmgPct: 24, critDmg: 16 },
    simStatDelta: { baseAtkBonus: 98, critRate: 22 },
  },
  10000125: {
    avatarId: 10000125,
    name: 'Вызов ноктюрна',
    keywords: ['вызов ноктюрна', "nocturne's curtain call", 'nocturnes curtain call'],
    baseNote: 'Лунная реакция: +14% HP, +60% КУ лун. реакций (ср. +42% КУ)',
    passive: { hpPct: 14, critDmg: 42 },
    simStatDelta: { critDmg: 44, hpPct: 10 },
  },
  10000131: {
    avatarId: 10000131,
    name: 'Гептада ангела',
    keywords: ['гептада ангела', "angelos' heptades", 'angelos heptades'],
    baseNote: 'Щит: до +26% урона активному герою от АТК',
    passive: { dmgPct: 26 },
  },
  10000136: {
    avatarId: 10000136,
    name: 'Звёздный указ',
    keywords: ['звездный указ', 'starsealed edict'],
    baseNote: 'Навык + 3 стака реакций: +120 МС, +36% КУ реакц.',
    passive: { em: 120, critDmg: 28 },
  },
};

/** Проверяет, экипировано ли на персонаже подтверждённое сигнатурное 5★ оружие. */
export function detectSignatureWeapon(
  avatarId: number,
  weapon: GenshinCharacterBuild['weapon'],
): { matched: boolean; spec: SignatureWeaponSpec | null; refinement: number } {
  const spec = SIGNATURE_WEAPONS[avatarId] ?? null;
  const refinement = Math.round(clamp(weapon?.refinement ?? 1, 1, 5));
  if (!spec || !weapon?.name) {
    return { matched: false, spec: null, refinement };
  }
  const matched = hasAnyPattern(normalizeName(weapon.name), spec.keywords);
  return { matched, spec: matched ? spec : null, refinement };
}

function buildSignaturePassiveBuff(spec: SignatureWeaponSpec, refinement: number): BuffBundle {
  const ref = Math.round(clamp(refinement, 1, 5));
  const refScale = 1 + (ref - 1) * 0.25;
  const p = spec.passive;
  const parts: string[] = [];
  const buff: BuffBundle = {};

  const scale = (value: number | undefined): number | undefined =>
    value !== undefined && value !== 0 ? r1(value * refScale) : undefined;

  const dmgPct = scale(p.dmgPct);
  if (dmgPct !== undefined) {
    buff.dmgPct = dmgPct;
    parts.push(`+${dmgPct}% урона`);
  }
  const critRate = scale(p.critRate);
  if (critRate !== undefined) {
    buff.critRate = critRate;
    parts.push(`+${critRate}% КШ`);
  }
  const critDmg = scale(p.critDmg);
  if (critDmg !== undefined) {
    buff.critDmg = critDmg;
    parts.push(`+${critDmg}% КУ`);
  }
  const atkPct = scale(p.atkPct);
  if (atkPct !== undefined) {
    buff.atkPct = atkPct;
    parts.push(`+${atkPct}% АТК`);
  }
  const hpPct = scale(p.hpPct);
  if (hpPct !== undefined) {
    buff.hpPct = hpPct;
    parts.push(`+${hpPct}% HP`);
  }
  const defPct = scale(p.defPct);
  if (defPct !== undefined) {
    buff.defPct = defPct;
    parts.push(`+${defPct}% ЗАЩ`);
  }
  const em = scale(p.em);
  if (em !== undefined) {
    buff.em = Math.round(em);
    parts.push(`+${buff.em} МС`);
  }
  const defIgnore = scale(p.defIgnore);
  if (defIgnore !== undefined) {
    buff.defIgnore = defIgnore;
    parts.push(`игнор ${defIgnore}% ЗАЩ`);
  }
  const reactBonus = scale(p.reactBonus);
  if (reactBonus !== undefined) {
    buff.reactBonus = reactBonus;
    parts.push(`+${reactBonus}% реакц.`);
  }

  buff.notes = [parts.length > 0 ? `★ Сигна R${ref} (${parts.join(', ')})` : `★ Сигна R${ref} (${spec.name})`];
  return buff;
}

export const SUPPORT_SET_PRESETS: readonly SupportSetPreset[] = [
  { id: 'own', label: 'Свой сет', setName: null },
  { id: 'none', label: 'Без командного сета', setName: null },
  { id: 'noblesse', label: '4× Церемония древней знати', setName: 'Церемония древней знати' },
  { id: 'scroll', label: '4× Свиток героя сожжённого города', setName: 'Свиток героя сожжённого города' },
  { id: 'silken', label: '4× Серенада шёлковой луны', setName: 'Серенада шёлковой луны' },
  { id: 'celestial_gift', label: '4× Дар небес', setName: 'Дар небес' },
  { id: 'heart_furnace', label: '4× Сердце горна', setName: 'Сердце горна' },
  { id: 'vv', label: '4× Изумрудная тень', setName: 'Изумрудная тень' },
  { id: 'deepwood', label: '4× Воспоминания дремучего леса', setName: 'Воспоминания дремучего леса' },
  { id: 'tenacity', label: '4× Стойкость Миллелита', setName: 'Стойкость Миллелита' },
  { id: 'archaic_petra', label: '4× Архаичный камень', setName: 'Архаичный камень' },
  { id: 'instructor', label: '4× Инструктор', setName: 'Инструктор' },
  { id: 'sodp', label: '4× Песнь былых времён', setName: 'Песнь былых времён' },
];

export const SUPPORT_WEAPON_PRESETS: readonly SupportWeaponPreset[] = [
  { id: 'own', label: 'Своё оружие', weaponName: null, defaultRef: 1, note: 'Оружие из профиля / шаблона' },
  { id: 'none', label: 'Без бафф-пассивки', weaponName: '', defaultRef: 1, note: 'Отключить командную пассивку' },
  { id: 'ttds', label: 'Эпос о драконоборцах (3★)', weaponName: 'Эпос о драконоборцах', defaultRef: 5, note: '+48% АТК (R5)' },
  { id: 'freedom_sworn', label: 'Клятва свободы', weaponName: 'Клятва свободы', defaultRef: 1, note: '+20% АТК, +16% ур.' },
  { id: 'elegy', label: 'Элегия погибели', weaponName: 'Элегия погибели', defaultRef: 1, note: '+100 МС, +20% АТК' },
  { id: 'angelos_heptades', label: 'Гептада ангела (сигна Николь)', weaponName: 'Гептада ангела', defaultRef: 1, note: 'Щит: до +26% ур.' },
  { id: 'starcallers_watch', label: 'Бдение взывающего к звёздам', weaponName: 'Бдение взывающего к звёздам', defaultRef: 1, note: 'Щит: +28% ур.' },
  { id: 'peak_patrol', label: 'Песнь патруля пиков', weaponName: 'Песнь патруля пиков', defaultRef: 1, note: 'До +25.6% эл. ур.' },
  { id: 'symphonist', label: 'Симфонист ароматов', weaponName: 'Симфонист ароматов', defaultRef: 1, note: 'Хил: +32% АТК' },
  { id: 'khaj_nisut', label: 'Ключ Хадж-Нисут', weaponName: 'Ключ Хадж-Нисут', defaultRef: 1, note: '0.2% HP → МС отряду' },
  { id: 'fractured_halo', label: 'Расколотый ореол', weaponName: 'Расколотый ореол', defaultRef: 1, note: 'Щит: +40% Лун. зар.' },
  { id: 'nightweaver', label: 'Зеркало прядильщицы ночи', weaponName: 'Зеркало прядильщицы ночи', defaultRef: 1, note: '+40% Лун. бут.' },
  { id: 'athame_artis', label: 'Атаме артис', weaponName: 'Атаме артис', defaultRef: 1, note: '+16% АТК отряду' },
  { id: 'thousand_dreams', label: 'Сновидения тысячи ночей', weaponName: 'Сновидения тысячи ночей', defaultRef: 1, note: '+40 МС отряду' },
  { id: 'hakushin', label: 'Кольцо Хакусин (4★)', weaponName: 'Кольцо Хакусин', defaultRef: 5, note: '+20% эл. ур. (R5)' },
  { id: 'hymn_maelstrom', label: 'Ода водоворота', weaponName: 'Ода водоворота', defaultRef: 1, note: 'Хил (HP>40k): до +24% АТК' },
  { id: 'aquila', label: 'Высокая база 674 (Сокол / Туман)', weaponName: 'Меч Сокола', defaultRef: 1, baseAtkOverride: 674, note: 'Для Беннета / Сары' },
  { id: 'sapwood', label: '4★ стандарт 565 (Фавоний / Дерев.)', weaponName: 'Деревянный клинок', defaultRef: 1, baseAtkOverride: 565, note: 'Базовая 4★ пушка' },
];

export const CARRY_SET_PRESETS: readonly SupportSetPreset[] = [
  { id: 'own', label: 'Свой сет', setName: null },
  { id: 'none', label: 'Без 4× сета', setName: null },
  // 6.x Нод-Край и новые 5★ сеты
  { id: 'skys_unveiling', label: '4× Ночь открытия неба', setName: 'Ночь открытия неба' },
  { id: 'aubade', label: '4× Рассветная песнь звезды и луны', setName: 'Рассветная песнь звезды и луны' },
  { id: 'rising_winds', label: '4× День восходящих ветров', setName: 'День восходящих ветров' },
  { id: 'deep_shadow', label: '4× Застывшее в тени разочарование', setName: 'Застывшее в тени разочарование' },
  { id: 'scarlet_proof', label: '4× Багряное доказательство', setName: 'Багряное доказательство' },
  { id: 'heart_furnace', label: '4× Сердце горна', setName: 'Сердце горна' },
  // Натлан / Фонтейн
  { id: 'obsidian', label: '4× Обсидиановый фолиант', setName: 'Обсидиановый фолиант' },
  { id: 'deep_galleries', label: '4× Финал галерей глубин', setName: 'Финал галерей глубин' },
  { id: 'long_nights_oath', label: '4× Клятва долгой ночи', setName: 'Клятва долгой ночи' },
  { id: 'mh', label: '4× Охотник Сумеречного двора', setName: 'Охотник Сумеречного двора' },
  { id: 'golden_troupe', label: '4× Золотая труппа', setName: 'Золотая труппа' },
  { id: 'whimsy', label: '4× Фрагмент гармонической фантазии', setName: 'Фрагмент гармонической фантазии' },
  { id: 'reverie', label: '4× Незаконченные грёзы', setName: 'Незаконченные грёзы' },
  { id: 'nighttime_whispers', label: '4× Ночной шёпот в лесу эха', setName: 'Ночной шёпот в лесу эха' },
  // Сумеру / Инадзума / классика
  { id: 'gilded', label: '4× Позолоченные сны', setName: 'Позолоченные сны' },
  { id: 'desert_pavilion', label: '4× Хроники Чертогов в пустыне', setName: 'Хроники Чертогов в пустыне' },
  { id: 'paradise_lost', label: '4× Цветок потерянного рая', setName: 'Цветок потерянного рая' },
  { id: 'nymphs_dream', label: '4× Сон нимфы', setName: 'Сон нимфы' },
  { id: 'vourukasha', label: '4× Сияние Вурукаши', setName: 'Сияние Вурукаши' },
  { id: 'emblem', label: '4× Эмблема рассечённой судьбы', setName: 'Эмблема рассечённой судьбы' },
  { id: 'shimenawa', label: '4× Воспоминания Симэнавы', setName: 'Воспоминания Симэнавы' },
  { id: 'husk', label: '4× Кокон сладких грёз', setName: 'Кокон сладких грёз' },
  { id: 'vermillion', label: '4× Киноварное загробье', setName: 'Киноварное загробье' },
  { id: 'echoes', label: '4× Отголоски подношения', setName: 'Отголоски подношения' },
  { id: 'crimson_witch', label: '4× Горящая алая ведьма', setName: 'Горящая алая ведьма' },
  { id: 'blizzard', label: '4× Заблудший в метели', setName: 'Заблудший в метели' },
  { id: 'heart_of_depth', label: '4× Сердце глубин', setName: 'Сердце глубин' },
  { id: 'thundering_fury', label: '4× Громогласный рёв ярости', setName: 'Громогласный рёв ярости' },
  { id: 'pale_flame', label: '4× Бледный огонь', setName: 'Бледный огонь' },
  { id: 'bloodstained', label: '4× Рыцарь крови', setName: 'Рыцарь крови' },
  { id: 'retracing_bolide', label: '4× Встречная комета', setName: 'Встречная комета' },
  { id: 'gladiator', label: '4× Конец гладиатора', setName: 'Конец гладиатора' },
  { id: 'wanderers_troupe', label: '4× Странствующий ансамбль', setName: 'Странствующий ансамбль' },
];

const SUPPORT_ELEMENT_THEMES: Record<GenshinElementKey, GenshinCharacterBuild['element']> = {
  Pyro: { key: 'Pyro', label: 'Пиро', color: '#ff7a52', glow: 'rgba(255, 108, 64, 0.36)', soft: 'rgba(255, 122, 82, 0.16)' },
  Hydro: { key: 'Hydro', label: 'Гидро', color: '#4fc3ff', glow: 'rgba(64, 184, 255, 0.36)', soft: 'rgba(79, 195, 255, 0.16)' },
  Cryo: { key: 'Cryo', label: 'Крио', color: '#8be9ff', glow: 'rgba(130, 228, 255, 0.34)', soft: 'rgba(139, 233, 255, 0.15)' },
  Electro: { key: 'Electro', label: 'Электро', color: '#c48bff', glow: 'rgba(184, 118, 255, 0.36)', soft: 'rgba(196, 139, 255, 0.16)' },
  Anemo: { key: 'Anemo', label: 'Анемо', color: '#5eead4', glow: 'rgba(84, 232, 206, 0.34)', soft: 'rgba(94, 234, 212, 0.15)' },
  Geo: { key: 'Geo', label: 'Гео', color: '#f5c451', glow: 'rgba(245, 196, 81, 0.36)', soft: 'rgba(245, 196, 81, 0.16)' },
  Dendro: { key: 'Dendro', label: 'Дендро', color: '#9ee856', glow: 'rgba(154, 232, 82, 0.36)', soft: 'rgba(158, 232, 86, 0.16)' },
  None: { key: 'None', label: 'Без элемента', color: '#cbd5e1', glow: 'rgba(203, 213, 225, 0.25)', soft: 'rgba(203, 213, 225, 0.12)' },
};

const SCALING_LABELS: Record<GenshinScalingMode, string> = {
  atk: 'АТК',
  hp: 'HP',
  def: 'ЗАЩ',
  em: 'МС',
};

function resolvePresetSets(
  original: readonly { name: string; count: number }[],
  override: string | null | undefined,
  presets: readonly SupportSetPreset[],
): { name: string; count: number }[] {
  if (!override || override === 'own') {
    return original.map((s) => ({ name: s.name, count: s.count }));
  }
  if (override === 'none') return [];
  const preset = presets.find((p) => p.id === override);
  if (!preset || !preset.setName) {
    return original.map((s) => ({ name: s.name, count: s.count }));
  }
  return [{ name: preset.setName, count: 4 }];
}

interface BenchmarkSupportSeed {
  avatarId: number;
  name: string;
  element: GenshinElementKey;
  rarity: 4 | 5;
  role: string;
  scaling: GenshinScalingMode;
  defaultSetId: string;
  customSetName?: string;
  cons?: number;
  talents?: readonly [number, number, number];
  weaponName?: string;
  weaponRarity?: 4 | 5;
  weaponBaseAtk?: number;
  baseHp?: number;
  hp?: number;
  baseAtk?: number;
  atk?: number;
  baseDef?: number;
  def?: number;
  em?: number;
  critRate?: number;
  er?: number;
}

function createBenchmarkSupportEntry(seed: BenchmarkSupportSeed): BenchmarkSupportCatalogEntry {
  const theme = SUPPORT_ELEMENT_THEMES[seed.element];
  const baseAtk = seed.baseAtk ?? 720;
  const cons = Math.round(clamp(seed.cons ?? 0, 0, 6));
  const [t0, t1, t2] = seed.talents ?? [6, 10, 10];
  const sets = seed.customSetName
    ? [{ name: seed.customSetName, count: 4 }]
    : resolvePresetSets([], seed.defaultSetId, SUPPORT_SET_PRESETS);
  const makeTalent = (idx: number, total: number) => ({
    id: seed.avatarId * 10 + idx,
    base: total,
    extra: 0,
    total,
    crowned: total >= 10,
    iconUrl: null,
  });
  const talents = [makeTalent(1, t0), makeTalent(2, t1), makeTalent(3, t2)];
  const build: GenshinCharacterBuild = {
    avatarId: seed.avatarId,
    name: seed.name,
    element: theme,
    rarity: seed.rarity,
    level: 90,
    maxLevel: 90,
    friendship: 10,
    constellationsUnlocked: cons,
    constellations: Array.from({ length: 6 }, (_, i) => ({ index: i + 1, unlocked: i < cons, iconUrl: null })),
    talents,
    crowns: talents.filter((t) => t.crowned).length,
    iconUrl: null,
    sideIconUrl: null,
    splashUrl: null,
    scaling: seed.scaling,
    scalingLabel: SCALING_LABELS[seed.scaling],
    stats: {
      hp: seed.hp ?? 20000,
      baseHp: seed.baseHp ?? 12000,
      atk: seed.atk ?? 1600,
      baseAtk,
      def: seed.def ?? 800,
      baseDef: seed.baseDef ?? 700,
      em: seed.em ?? 0,
      critRate: seed.critRate ?? 50,
      critDmg: 100,
      er: seed.er ?? 200,
      healBonus: 0,
      dmgBonusLabel: `${theme.label} урон`,
      dmgBonus: 0,
    },
    weapon: {
      itemId: 0,
      name: seed.weaponName ?? 'Эталонное оружие 90 ур.',
      rarity: seed.weaponRarity ?? seed.rarity,
      level: 90,
      maxLevel: 90,
      refinement: 1,
      iconUrl: null,
      fallbackIconUrl: null,
      baseAtk: seed.weaponBaseAtk ?? Math.max(454, baseAtk - 200),
      subLabel: null,
      subText: null,
    },
    artifacts: [],
    sets,
    totalCv: 0,
    circletMainCv: 0,
    totalCvWithCirclet: 0,
    totalCvFull: 0,
    exactRollCv: false,
    avgRvPct: 0,
    buildScore: 75,
    buildGrade: 'A',
    radar: [],
    advice: {
      summary: `Эталонный шаблон ${seed.name} (ур. 90, C${cons}, таланты ${t0}/${t1}/${t2}).`,
      weakestSlot: null,
      critRatioText: `${seed.critRate ?? 50}:100`,
      critRatioScore: 70,
      strengths: [],
      tips: [],
    },
  };

  return {
    avatarId: seed.avatarId,
    name: seed.name,
    element: seed.element,
    role: seed.role,
    defaultSetId: seed.defaultSetId,
    build,
  };
}

/** Базовый каталог из 15 универсальных 4★ F2P-саппортов (ур. 90, 4★ оружие) для Fair C0 и гибридного подбора. */
export const F2P_SUPPORT_CATALOG: readonly BenchmarkSupportCatalogEntry[] = (
  [
    { avatarId: 10000032, name: 'Беннет', element: 'Pyro', rarity: 4, role: 'АТК-бафф · хил', scaling: 'hp', cons: 5, talents: [1, 9, 12], defaultSetId: 'noblesse', weaponName: 'F2P 4★ меч (565)', weaponRarity: 4, hp: 26000, baseAtk: 756, er: 230 },
    { avatarId: 10000043, name: 'Сахароза', element: 'Anemo', rarity: 4, role: 'МС-бафф · Рассеивание', scaling: 'em', cons: 6, talents: [1, 9, 12], defaultSetId: 'vv', weaponName: 'F2P 4★ катализатор', weaponRarity: 4, baseAtk: 624, em: 800, er: 165 },
    { avatarId: 10000025, name: 'Син Цю', element: 'Hydro', rarity: 4, role: 'Гидро аппликатор · защита', scaling: 'atk', cons: 6, talents: [1, 12, 12], defaultSetId: 'none', customSetName: 'Эмблема рассечённой судьбы', weaponName: 'F2P 4★ меч (ВЭ)', weaponRarity: 4, baseAtk: 656, atk: 1600, er: 210 },
    { avatarId: 10000023, name: 'Сян Лин', element: 'Pyro', rarity: 4, role: 'Пиро аппликатор · резонанс', scaling: 'atk', cons: 6, talents: [1, 9, 12], defaultSetId: 'none', customSetName: 'Эмблема рассечённой судьбы', weaponName: 'Улов R5 (4★)', weaponRarity: 4, baseAtk: 735, atk: 1500, em: 240, er: 210 },
    { avatarId: 10000031, name: 'Фишль', element: 'Electro', rarity: 4, role: 'Электро аппликатор · резонанс', scaling: 'atk', cons: 6, talents: [1, 12, 9], defaultSetId: 'none', customSetName: 'Золотая труппа', weaponName: 'Бесструнный (4★)', weaponRarity: 4, baseAtk: 754, atk: 1900, em: 120, er: 130 },
    { avatarId: 10000045, name: 'Розария', element: 'Cryo', rarity: 4, role: 'Крио аппликатор · бафф КШ', scaling: 'atk', cons: 6, talents: [1, 9, 12], defaultSetId: 'noblesse', weaponName: 'F2P 4★ копьё', weaponRarity: 4, baseAtk: 694, atk: 1550, critRate: 75, er: 185 },
    { avatarId: 10000039, name: 'Диона', element: 'Cryo', rarity: 4, role: 'Крио щит/хил · C6 +200 МС', scaling: 'hp', cons: 6, talents: [1, 12, 12], defaultSetId: 'noblesse', weaponName: 'F2P 4★ лук (ВЭ)', weaponRarity: 4, baseAtk: 666, hp: 30000, er: 200 },
    { avatarId: 10000077, name: 'Яо Яо', element: 'Dendro', rarity: 4, role: 'Дендро хил · аппликатор', scaling: 'hp', cons: 2, talents: [1, 9, 9], defaultSetId: 'deepwood', weaponName: 'F2P 4★ копьё (ВЭ)', weaponRarity: 4, baseAtk: 666, hp: 32000, er: 180 },
    { avatarId: 10000076, name: 'Фарузан', element: 'Anemo', rarity: 4, role: 'Анемо саппорт · C6 КУ', scaling: 'atk', cons: 6, talents: [1, 9, 12], defaultSetId: 'tenacity', weaponName: 'F2P 4★ лук (ВЭ)', weaponRarity: 4, baseAtk: 650, er: 260 },
    { avatarId: 10000055, name: 'Горо', element: 'Geo', rarity: 4, role: 'Гео/ЗАЩ саппорт · C6 КУ', scaling: 'def', cons: 6, talents: [1, 12, 9], defaultSetId: 'noblesse', weaponName: 'F2P 4★ лук (ВЭ)', weaponRarity: 4, baseAtk: 637, def: 1500, er: 230 },
    { avatarId: 10000056, name: 'Кудзё Сара', element: 'Electro', rarity: 4, role: 'Электро саппорт · C6 КУ', scaling: 'atk', cons: 6, talents: [1, 12, 9], defaultSetId: 'none', customSetName: 'Эмблема рассечённой судьбы', weaponName: 'F2P 4★ лук (565)', weaponRarity: 4, baseAtk: 760, er: 210 },
    { avatarId: 10000090, name: 'Шеврёз', element: 'Pyro', rarity: 4, role: 'Перегрузка · срез и АТК', scaling: 'hp', cons: 0, talents: [1, 9, 6], defaultSetId: 'sodp', weaponName: 'F2P 4★ копьё (HP)', weaponRarity: 4, baseAtk: 647, hp: 40000, er: 165 },
    { avatarId: 10000100, name: 'Качина', element: 'Geo', rarity: 4, role: 'Натлан · 4× Свиток героя', scaling: 'def', cons: 0, talents: [1, 8, 8], defaultSetId: 'scroll', weaponName: 'F2P 4★ копьё', weaponRarity: 4, baseAtk: 666, def: 2100, er: 170 },
    { avatarId: 10000110, name: 'Иансан', element: 'Electro', rarity: 4, role: 'Натлан · плоская АТК', scaling: 'atk', cons: 0, talents: [1, 8, 9], defaultSetId: 'scroll', weaponName: 'F2P 4★ копьё (АТК)', weaponRarity: 4, baseAtk: 760, atk: 2350, er: 195 },
    { avatarId: 10000121, name: 'Айно', element: 'Hydro', rarity: 4, role: 'Нод-Край · Гидро и МС', scaling: 'em', cons: 0, talents: [1, 8, 8], defaultSetId: 'silken', weaponName: 'F2P 4★ оружие', weaponRarity: 4, baseAtk: 660, em: 360, er: 205 },
  ] satisfies readonly BenchmarkSupportSeed[]
).map(createBenchmarkSupportEntry);

/** Каталог 28 эталонных саппортов (ур. 90, C0, таланты 6/10/10) для симулятора отряда. */
export const BENCHMARK_SUPPORT_CATALOG: readonly BenchmarkSupportCatalogEntry[] = (
  [
    { avatarId: 10000032, name: 'Беннет', element: 'Pyro', rarity: 4, role: 'АТК-бафф · хил', scaling: 'hp', defaultSetId: 'noblesse', hp: 28000, baseAtk: 799, er: 220 },
    { avatarId: 10000047, name: 'Кадзуха', element: 'Anemo', rarity: 5, role: 'Элем. урон · стяжка', scaling: 'em', defaultSetId: 'vv', em: 900, er: 170 },
    { avatarId: 10000089, name: 'Фурина', element: 'Hydro', rarity: 5, role: 'Фанфары · дренаж HP', scaling: 'hp', defaultSetId: 'none', hp: 40000, critRate: 70, er: 180 },
    { avatarId: 10000103, name: 'Шилонен', element: 'Geo', rarity: 5, role: 'Срез рез. · хил', scaling: 'def', defaultSetId: 'scroll', def: 3200, er: 180 },
    { avatarId: 10000030, name: 'Чжун Ли', element: 'Geo', rarity: 5, role: 'Щит · срез 20% рез.', scaling: 'hp', defaultSetId: 'tenacity', hp: 50000, er: 130 },
    { avatarId: 10000107, name: 'Ситлали', element: 'Cryo', rarity: 5, role: 'Щит · Пиро/Гидро срез', scaling: 'em', defaultSetId: 'scroll', em: 850, er: 180 },
    { avatarId: 10000073, name: 'Нахида', element: 'Dendro', rarity: 5, role: 'МС-бафф · Дендро статус', scaling: 'em', defaultSetId: 'deepwood', em: 880, er: 140 },
    { avatarId: 10000112, name: 'Эскофье', element: 'Cryo', rarity: 5, role: 'Крио/Гидро срез · хил', scaling: 'atk', defaultSetId: 'none', atk: 2200, er: 170 },
    { avatarId: 10000093, name: 'Сянь Юнь', element: 'Anemo', rarity: 5, role: 'Урон падений · хил', scaling: 'atk', defaultSetId: 'vv', atk: 3500, er: 190 },
    { avatarId: 10000063, name: 'Шэнь Хэ', element: 'Cryo', rarity: 5, role: 'Крио перья · срез рез.', scaling: 'atk', defaultSetId: 'noblesse', atk: 3400, er: 185 },
    { avatarId: 10000076, name: 'Фарузан', element: 'Anemo', rarity: 4, role: 'Анемо бафф · срез рез.', scaling: 'atk', defaultSetId: 'tenacity', baseAtk: 674, er: 260 },
    { avatarId: 10000056, name: 'Сара', element: 'Electro', rarity: 4, role: 'АТК-бафф · C6 Электро КУ', scaling: 'atk', defaultSetId: 'noblesse', baseAtk: 760, er: 210 },
    { avatarId: 10000055, name: 'Горо', element: 'Geo', rarity: 4, role: 'ЗАЩ/Гео бафф', scaling: 'def', defaultSetId: 'noblesse', def: 1600, er: 230 },
    { avatarId: 10000090, name: 'Шеврёз', element: 'Pyro', rarity: 4, role: 'Перегрузка · срез и АТК', scaling: 'hp', defaultSetId: 'noblesse', hp: 40000, er: 160 },
    { avatarId: 10000110, name: 'Иансан', element: 'Electro', rarity: 4, role: 'Плоская АТК · Натлан', scaling: 'atk', defaultSetId: 'scroll', atk: 2600, er: 190 },
    { avatarId: 10000060, name: 'Е Лань', element: 'Hydro', rarity: 5, role: 'Бафф урона · Гидро статус', scaling: 'hp', defaultSetId: 'none', hp: 34000, critRate: 70, er: 190 },
    { avatarId: 10000025, name: 'Син Цю', element: 'Hydro', rarity: 4, role: 'Гидро статус · защита', scaling: 'atk', defaultSetId: 'noblesse', atk: 1700, er: 210 },
    { avatarId: 10000043, name: 'Сахароза', element: 'Anemo', rarity: 4, role: 'МС-бафф · Рассеивание', scaling: 'em', defaultSetId: 'vv', em: 850, er: 160 },
    { avatarId: 10000041, name: 'Мона', element: 'Hydro', rarity: 5, role: 'Омен бафф · Гидро', scaling: 'atk', defaultSetId: 'noblesse', er: 230 },
    { avatarId: 10000045, name: 'Розария', element: 'Cryo', rarity: 4, role: 'Шара КШ · Крио статус', scaling: 'atk', defaultSetId: 'noblesse', critRate: 85, er: 180 },
    { avatarId: 10000125, name: 'Коломбина', element: 'Hydro', rarity: 5, role: 'Лунные реакции · Гидро', scaling: 'hp', defaultSetId: 'silken', hp: 38000, er: 180 },
    { avatarId: 10000119, name: 'Лаума', element: 'Dendro', rarity: 5, role: 'Лунная бут. · срез рез.', scaling: 'em', defaultSetId: 'deepwood', em: 950, er: 170 },
    { avatarId: 10000116, name: 'Инеффа', element: 'Electro', rarity: 5, role: 'Лунный заряд · МС-бафф', scaling: 'atk', defaultSetId: 'silken', atk: 2400, er: 170 },
    { avatarId: 10000123, name: 'Дурин', element: 'Pyro', rarity: 5, role: 'Срез рез. · Пиро статус', scaling: 'atk', defaultSetId: 'noblesse', atk: 2200, er: 175 },
    { avatarId: 10000121, name: 'Айно', element: 'Hydro', rarity: 4, role: 'МС-бафф · Гидро статус', scaling: 'em', defaultSetId: 'silken', em: 400, er: 200 },
    { avatarId: 10000082, name: 'Бай Чжу', element: 'Dendro', rarity: 5, role: 'Хил · бонус реакций', scaling: 'hp', defaultSetId: 'deepwood', hp: 50000, er: 190 },
    { avatarId: 10000105, name: 'Оророн', element: 'Electro', rarity: 4, role: 'Свиток героя · Электро', scaling: 'atk', defaultSetId: 'scroll', atk: 1900, er: 180 },
    {
      avatarId: 10000131,
      name: 'Николь',
      element: 'Pyro',
      rarity: 5,
      role: 'Щит · +АТК · C2 срез · C6 игнор',
      scaling: 'atk',
      defaultSetId: 'noblesse',
      weaponName: 'Кодекс Фавония',
      weaponRarity: 4,
      weaponBaseAtk: 510,
      baseHp: 10410,
      hp: 16200,
      baseAtk: 907,
      atk: 3450,
      baseDef: 563,
      def: 680,
      em: 60,
      critRate: 50,
      er: 175,
    },
  ] satisfies readonly BenchmarkSupportSeed[]
).map(createBenchmarkSupportEntry);

/** Откалиброванные KQM-профили 18–20 с ротаций (таланты 10 ур.) для 35 ключевых персонажей. */
export const HERO_DPS_PROFILES: Readonly<Record<number, HeroDpsProfile>> = {
  // Arlecchino
  10000096: {
    avatarId: 10000096,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 100,
    totalMv: 72,
    talentWeights: [0.85, 0.08, 0.07],
    burstShare: 0.07,
    hasBondOfLife: true,
    reaction: { kind: 'vape15', share: 0.35 },
    reactionLabel: 'Пар ×1.5',
    benchmarkTeamLabel: 'Беннет · Кадзуха · Е Лань',
    benchmarkBuffs: {
      atkPct: 45,
      flatAtk: 980,
      dmgPct: 68,
      resShred: 40,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Е Лань (+32% урона)'],
    },
    cEffects: {
      1: { label: 'C1 (+24% Долг жизни)', finalMult: 1.24 },
      2: { label: 'C2 (+12% ротация)', finalMult: 1.12 },
      3: { label: 'C3 (+3 обыч. атака)', talentBoost: 3, talentSlot: 0 },
      6: { label: 'C6 (+10% КШ, +70% КУ, +15%)', critRate: 10, critDmg: 70, finalMult: 1.15 },
    },
  },
  // Mavuika
  10000106: {
    avatarId: 10000106,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 100,
    totalMv: 50,
    talentWeights: [0.05, 0.3, 0.65],
    burstShare: 0.65,
    selfBuffs: { dmgPct: 28, notes: ['Пассивка A4 (+28% урона)'] },
    reaction: { kind: 'melt20', share: 0.55 },
    reactionLabel: 'Таяние ×2.0',
    benchmarkTeamLabel: 'Ситлали · Шилонен · Беннет',
    benchmarkBuffs: {
      atkPct: 45,
      flatAtk: 980,
      dmgPct: 40,
      resShred: 56,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Свиток героя (+40% урона)', 'Шилонен + Ситлали (-56% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+40% АТК)', atkPct: 40 },
      2: { label: 'C2 (-20% ЗАЩ, +25% урон)', defShred: 20, finalMult: 1.25 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+10% урона)', dmgPct: 10 },
      5: { label: 'C5 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+25% ротация)', finalMult: 1.25 },
    },
  },
  // Neuvillette
  10000087: {
    avatarId: 10000087,
    scaling: 'hp',
    rotSec: 20,
    recommendedEr: 120,
    totalMv: 5.65,
    talentWeights: [0.8, 0.08, 0.12],
    burstShare: 0.12,
    hasHpDrain: true,
    reactionLabel: 'Гиперкерри',
    benchmarkTeamLabel: 'Фурина · Кадзуха · Шилонен',
    benchmarkBuffs: {
      hpPct: 25,
      dmgPct: 128,
      resShred: 76,
      grantsHpDrain: true,
      notes: ['2× Гидро (+25% HP)', 'Фурина C0 (+52% урона)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Шилонен + Свиток (+40% урона, -36% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+22% Дракон. стак)', finalMult: 1.22 },
      2: { label: 'C2 (+42% КУ заряж.)', critDmg: 42 },
      3: { label: 'C3 (+3 обыч. атака)', talentBoost: 3, talentSlot: 0 },
      6: { label: 'C6 (+28% ротация)', finalMult: 1.28 },
    },
  },
  // Furina (sub-DPS)
  10000089: {
    avatarId: 10000089,
    scaling: 'hp',
    rotSec: 20,
    recommendedEr: 160,
    totalMv: 3.15,
    talentWeights: [0, 0.88, 0.12],
    burstShare: 0.12,
    hasHpDrain: true,
    selfBuffs: { dmgPct: 28, notes: ['Пассивка A4 (+28% урона E)'] },
    reactionLabel: 'Саб-ДД · Гидро',
    benchmarkTeamLabel: 'Нёвиллет · Кадзуха · Шилонен',
    benchmarkBuffs: {
      hpPct: 25,
      dmgPct: 128,
      resShred: 76,
      grantsHpDrain: true,
      notes: ['2× Гидро (+25% HP)', 'Фанфары C0 (+52% урона)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Шилонен + Свиток (+40% урона, -36% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+37% урона фанфар)', dmgPct: 37 },
      2: { label: 'C2 (+140% HP)', hpPct: 140 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2, dmgPct: 16 },
      5: { label: 'C5 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+28% ротация)', finalMult: 1.28 },
    },
  },
  // Hu Tao
  10000046: {
    avatarId: 10000046,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 105,
    totalMv: 34,
    hpToFlatAtkRatio: 0.0626,
    talentWeights: [0.78, 0.08, 0.14],
    burstShare: 0.14,
    hasHpDrain: true,
    selfBuffs: { dmgPct: 33, notes: ['Пассивка A4 (+33% Пиро <50% HP)'] },
    reaction: { kind: 'vape15', share: 0.85 },
    reactionLabel: 'Пар ×1.5',
    benchmarkTeamLabel: 'Фурина · Е Лань · Шилонен',
    benchmarkBuffs: {
      hpPct: 25,
      dmgPct: 112,
      resShred: 36,
      grantsHpDrain: true,
      notes: ['2× Гидро (+25% HP)', 'Фурина C0 (+52% урона)', 'Е Лань (+32% урона)', 'Шилонен (-36% рез., +28% урон ср.)'],
    },
    cEffects: {
      1: { label: 'C1 (+18% темп CA)', finalMult: 1.18 },
      2: { label: 'C2 (+8% урона)', dmgPct: 8 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1, finalMult: 1.06 },
      6: { label: 'C6 (+12% ср. КШ)', critRate: 12 },
    },
  },
  // Skirk
  10000114: {
    avatarId: 10000114,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 100,
    totalMv: 92,
    talentWeights: [0.68, 0.08, 0.24],
    burstShare: 0.24,
    isFreeze: true,
    reactionLabel: 'Заморозка',
    benchmarkTeamLabel: 'Эскофье · Фурина · Шэнь Хэ',
    benchmarkBuffs: {
      atkPct: 20,
      critRate: 15,
      dmgPct: 67,
      resShred: 70,
      flatDmgPerRot: 28000,
      grantsHpDrain: true,
      grantsFreeze: true,
      notes: ['2× Крио (+15% КШ)', 'Эскофье (-55% рез.)', 'Фурина C0 (+52% урона)', 'Шэнь Хэ + Знать (+20% АТК, +15% урона, -15% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+20% доп. удары)', finalMult: 1.2 },
      2: { label: 'C2 (+50% АТК, +12%)', atkPct: 50, finalMult: 1.12 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      5: { label: 'C5 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+28% ротация)', finalMult: 1.28 },
    },
  },
  // Mualani
  10000102: {
    avatarId: 10000102,
    scaling: 'hp',
    rotSec: 18,
    recommendedEr: 100,
    totalMv: 2.6,
    talentWeights: [0, 0.78, 0.22],
    burstShare: 0.22,
    reaction: { kind: 'vape20', share: 0.95 },
    reactionLabel: 'Пар ×2.0',
    benchmarkTeamLabel: 'Шилонен · Кадзуха · Мавуика',
    benchmarkBuffs: {
      dmgPct: 98,
      resShred: 76,
      notes: ['Шилонен + Свиток (+40% урона, -36% рез.)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Мавуика (+22% урона ср.)'],
    },
    cEffects: {
      1: { label: 'C1 (+24% первый укус)', finalMult: 1.24 },
      2: { label: 'C2 (+15% темп)', finalMult: 1.15 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (+10% ульта)', finalMult: 1.1 },
      6: { label: 'C6 (+28% все укусы)', finalMult: 1.28 },
    },
  },
  // Varesa
  10000111: {
    avatarId: 10000111,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 115,
    totalMv: 76,
    talentWeights: [0.65, 0.05, 0.3],
    burstShare: 0.3,
    isPlunge: true,
    selfBuffs: { atkPct: 25, notes: ['Пассивка (+25% АТК)'] },
    reactionLabel: 'Падения · Электро',
    benchmarkTeamLabel: 'Иансан · Шеврёз · Мавуика',
    benchmarkBuffs: {
      atkPct: 85,
      flatAtk: 690,
      dmgPct: 62,
      resShred: 40,
      notes: ['2× Пиро (+25% АТК)', 'Иансан + Свиток (+690 АТК, +40% урона)', 'Шеврёз + Знать (+60% АТК, -40% рез.)', 'Мавуика (+22% урона ср.)'],
    },
    cEffects: {
      1: { label: 'C1 (+12% ротация)', finalMult: 1.12 },
      2: { label: 'C2 (+22% доп. ульты)', finalMult: 1.22 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+18% урона)', dmgPct: 30, finalMult: 1.06 },
      6: { label: 'C6 (+10% КШ, +60% КУ)', critRate: 10, critDmg: 60 },
    },
  },
  // Kinich
  10000101: {
    avatarId: 10000101,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 120,
    totalMv: 72,
    talentWeights: [0, 0.85, 0.15],
    burstShare: 0.15,
    isBurning: true,
    reactionLabel: 'Горение',
    benchmarkTeamLabel: 'Эмилия · Беннет · Мавуика',
    benchmarkBuffs: {
      atkPct: 45,
      flatAtk: 980,
      dmgPct: 28,
      resShred: 30,
      grantsBurning: true,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', '4× Дендро-сет (-30% рез.)', 'Мавуика/Свиток (+28% урона ср.)'],
    },
    cEffects: {
      1: { label: 'C1 (+65% КУ пушки ср.)', critDmg: 65 },
      2: { label: 'C2 (-30% Дендро рез., +12%)', resShred: 30, finalMult: 1.12 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+25% рикошет)', finalMult: 1.25 },
    },
  },
  // Chasca
  10000104: {
    avatarId: 10000104,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 105,
    totalMv: 54,
    talentWeights: [0, 0.86, 0.14],
    burstShare: 0.14,
    isChasca: true,
    selfBuffs: { dmgPct: 35, notes: ['Пассивка A1 (+35% урона пуль)'] },
    reaction: { kind: 'vape15', share: 0.5 },
    reactionLabel: 'Пар ×1.5',
    benchmarkTeamLabel: 'Фурина · Беннет · Ситлали',
    benchmarkBuffs: {
      atkPct: 20,
      flatAtk: 980,
      dmgPct: 86,
      resShred: 20,
      grantsHpDrain: true,
      notes: ['Фурина C0 (+52% урона)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Ситлали + Свиток (+34% урона ср., -20% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+18% конверсия)', finalMult: 1.18 },
      2: { label: 'C2 (+22% AoE пуля)', finalMult: 1.22 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+45% КУ, +20% темп)', critDmg: 45, finalMult: 1.2 },
    },
  },
  // Navia
  10000091: {
    avatarId: 10000091,
    scaling: 'atk',
    rotSec: 20,
    recommendedEr: 120,
    totalMv: 68,
    talentWeights: [0.22, 0.62, 0.16],
    burstShare: 0.16,
    selfBuffs: { atkPct: 40, notes: ['Пассивка A4 (+40% АТК)'] },
    reactionLabel: 'Гео',
    benchmarkTeamLabel: 'Шилонен · Беннет · Фурина',
    benchmarkBuffs: {
      atkPct: 20,
      flatAtk: 980,
      dmgPct: 107,
      resShred: 56,
      grantsHpDrain: true,
      notes: ['2× Гео (+15% урона, -20% рез.)', 'Шилонен + Свиток (+40% урона, -36% рез.)', 'Фурина C0 (+52% урона)', 'Беннет + Знать (+980 АТК, +20% АТК)'],
    },
    cEffects: {
      1: { label: 'C1 (+5% комфорт E/Q)', finalMult: 1.05 },
      2: { label: 'C2 (+22% ср. КШ)', critRate: 22, finalMult: 1.08 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (-20% Гео рез.)', resShred: 20 },
      6: { label: 'C6 (+65% ср. КУ E)', critDmg: 65 },
    },
  },
  // Clorinde
  10000098: {
    avatarId: 10000098,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 110,
    totalMv: 52,
    talentWeights: [0, 0.78, 0.22],
    burstShare: 0.22,
    hasHpDrain: true,
    hasBondOfLife: true,
    selfBuffs: { critRate: 20, notes: ['Пассивка A4 (+20% КШ)'] },
    reaction: { kind: 'aggravate', hits: 14 },
    reactionLabel: 'Обострение',
    benchmarkTeamLabel: 'Фишль · Нахида · Кадзуха',
    benchmarkBuffs: {
      em: 220,
      dmgPct: 36,
      resShred: 40,
      notes: ['Нахида (+220 МС)', 'Кадзуха VV (+36% урона, -40% рез.)', '14 Обострений/рот.'],
    },
    cEffects: {
      1: { label: 'C1 (+20% доп. тени)', finalMult: 1.2 },
      2: { label: 'C2 (+14% усил. A1)', finalMult: 1.14 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+10% КШ, +70% КУ, +15%)', critRate: 10, critDmg: 70, finalMult: 1.15 },
    },
  },
  // Wriothesley
  10000086: {
    avatarId: 10000086,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 110,
    totalMv: 58,
    talentWeights: [0.85, 0.05, 0.1],
    burstShare: 0.1,
    hasHpDrain: true,
    selfBuffs: { atkPct: 30, notes: ['Пассивка A4 (+30% АТК)'] },
    reaction: { kind: 'melt15', share: 0.4 },
    reactionLabel: 'Таяние ×1.5',
    benchmarkTeamLabel: 'Беннет · Сян Лин · Шилонен',
    benchmarkBuffs: {
      atkPct: 45,
      flatAtk: 980,
      dmgPct: 40,
      resShred: 36,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Шилонен + Свиток (+40% урона, -36% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+22% цикл CA)', finalMult: 1.22 },
      2: { label: 'C2 (+10% урон Q)', finalMult: 1.1 },
      3: { label: 'C3 (+3 обыч. атака)', talentBoost: 3, talentSlot: 0 },
      4: { label: 'C4 (+12% скорость атаки)', finalMult: 1.12 },
      6: { label: 'C6 (+8% КШ, +40% КУ, +18%)', critRate: 8, critDmg: 40, finalMult: 1.18 },
    },
  },
  // Lyney
  10000084: {
    avatarId: 10000084,
    scaling: 'atk',
    rotSec: 20,
    recommendedEr: 115,
    totalMv: 68,
    talentWeights: [0.58, 0.24, 0.18],
    burstShare: 0.18,
    hasHpDrain: true,
    selfBuffs: { dmgPct: 80, notes: ['Пассивка A4 (+80% по Пиро)'] },
    reactionLabel: 'Моно Пиро',
    benchmarkTeamLabel: 'Беннет · Кадзуха · Чжун Ли',
    benchmarkBuffs: {
      atkPct: 65,
      flatAtk: 980,
      dmgPct: 36,
      resShred: 60,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Чжун Ли + Миллелит (+20% АТК, -20% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+16% доп. шляпа)', finalMult: 1.16 },
      2: { label: 'C2 (+48% ср. КУ)', critDmg: 48 },
      3: { label: 'C3 (+3 обыч. атака)', talentBoost: 3, talentSlot: 0 },
      4: { label: 'C4 (-20% Пиро рез.)', resShred: 20 },
      6: { label: 'C6 (+25% доп. стрела)', finalMult: 1.25 },
    },
  },
  // Emilie (sub-DPS)
  10000099: {
    avatarId: 10000099,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 125,
    totalMv: 46,
    talentWeights: [0, 0.72, 0.28],
    burstShare: 0.28,
    isBurning: true,
    selfBuffs: { dmgPct: 36, notes: ['Пассивка A4 (+36% по Горению)'] },
    reactionLabel: 'Саб-ДД · Горение',
    benchmarkTeamLabel: 'Кинич · Беннет · Мавуика',
    benchmarkBuffs: {
      atkPct: 45,
      resShred: 30,
      grantsBurning: true,
      notes: ['2× Пиро (+25% АТК)', '4× Знать (+20% АТК)', '4× Дендро-сет (-30% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+18% парфюм)', dmgPct: 20, finalMult: 1.12 },
      2: { label: 'C2 (-30% Дендро рез.)', resShred: 30 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (+16% ульта)', finalMult: 1.16 },
      6: { label: 'C6 (+24% ротация)', finalMult: 1.24 },
    },
  },
  // Wanderer
  10000075: {
    avatarId: 10000075,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 105,
    totalMv: 66,
    talentWeights: [0.85, 0.05, 0.1],
    burstShare: 0.1,
    selfBuffs: { atkPct: 30, notes: ['Пассивка A1 (Пиро +30% АТК)'] },
    reactionLabel: 'Анемо гиперкерри',
    benchmarkTeamLabel: 'Фарузан C6 · Беннет · Фурина',
    benchmarkBuffs: {
      atkPct: 40,
      flatAtk: 980,
      critDmg: 40,
      dmgPct: 84,
      resShred: 30,
      grantsHpDrain: true,
      notes: ['Фарузан C6 (+32% урона, -30% рез., +40% КУ)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Фурина C0 (+52% урона)', '4× Миллелит (+20% АТК)'],
    },
    cEffects: {
      1: { label: 'C1 (+10% скорость)', finalMult: 1.1 },
      2: { label: 'C2 (+14% усил. ульта)', finalMult: 1.14 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      5: { label: 'C5 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+26% доп. удары)', finalMult: 1.26 },
    },
  },
  // Xiao
  10000026: {
    avatarId: 10000026,
    scaling: 'atk',
    rotSec: 20,
    recommendedEr: 125,
    totalMv: 54,
    talentWeights: [0.86, 0.14, 0],
    burstShare: 0,
    hasHpDrain: true,
    isPlunge: true,
    selfBuffs: { dmgPct: 105, notes: ['Ульта + A1 (+105% урона ср.)'] },
    reactionLabel: 'Падения · Анемо',
    benchmarkTeamLabel: 'Фарузан C6 · Сянь Юнь · Фурина',
    benchmarkBuffs: {
      atkPct: 40,
      critRate: 6,
      critDmg: 40,
      dmgPct: 84,
      resShred: 30,
      flatDmgPerRot: 56000,
      grantsHpDrain: true,
      notes: ['Фарузан C6 (+32% урона, -30% рез., +40% КУ)', 'Сянь Юнь (+7000×8 плоск. урон, +6% КШ)', 'Фурина C0 (+52% урона)'],
    },
    cEffects: {
      1: { label: 'C1 (+5% заряд E)', finalMult: 1.05 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      5: { label: 'C5 (+3 ульта)', talentBoost: 3, talentSlot: 2, dmgPct: 14 },
      6: { label: 'C6 (+22% ср. спам E)', finalMult: 1.22 },
    },
  },
  // Raiden Shogun
  10000052: {
    avatarId: 10000052,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 220,
    totalMv: 52,
    talentWeights: [0, 0.1, 0.9],
    burstShare: 0.9,
    selfBuffs: { dmgPct: 24, notes: ['Навык E (+24% урона Q)'] },
    reactionLabel: 'Электро гиперкерри',
    benchmarkTeamLabel: 'Сара C6 · Кадзуха · Беннет',
    benchmarkBuffs: {
      atkPct: 40,
      flatAtk: 1620,
      critDmg: 60,
      dmgPct: 36,
      resShred: 40,
      notes: ['Беннет + Знать (+980 АТК, +20% АТК)', 'Сара C6 (+640 АТК, +60% КУ)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Резонанс/Миллелит (+20% АТК)'],
    },
    cEffects: {
      1: { label: 'C1 (+9% решимость)', finalMult: 1.09 },
      2: { label: 'C2 (игнор 60% ЗАЩ)', defIgnore: 60 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (бафф отряда)', finalMult: 1.02 },
    },
  },
  // Kamisato Ayaka
  10000002: {
    avatarId: 10000002,
    scaling: 'atk',
    rotSec: 20,
    recommendedEr: 140,
    totalMv: 68,
    talentWeights: [0.3, 0.1, 0.6],
    burstShare: 0.6,
    isFreeze: true,
    selfBuffs: { dmgPct: 18, notes: ['Спринт A4 (+18% Крио)'] },
    reactionLabel: 'Заморозка',
    benchmarkTeamLabel: 'Эскофье · Фурина · Шэнь Хэ',
    benchmarkBuffs: {
      atkPct: 20,
      critRate: 15,
      dmgPct: 67,
      resShred: 70,
      flatDmgPerRot: 28000,
      grantsHpDrain: true,
      grantsFreeze: true,
      notes: ['2× Крио (+15% КШ)', 'Эскофье (-55% рез.)', 'Фурина C0 (+52% урона)', 'Шэнь Хэ + Знать (+20% АТК, +15% урона, -15% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+3% откат E)', finalMult: 1.03 },
      2: { label: 'C2 (+26% бок. вихри)', finalMult: 1.26 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (-30% ЗАЩ)', defShred: 30 },
      6: { label: 'C6 (+14% усил. CA)', finalMult: 1.14 },
    },
  },
  // Yelan (sub-DPS)
  10000060: {
    avatarId: 10000060,
    scaling: 'hp',
    rotSec: 18,
    recommendedEr: 165,
    totalMv: 3.1,
    talentWeights: [0, 0.25, 0.75],
    burstShare: 0.75,
    selfBuffs: { hpPct: 18, notes: ['Пассивка A1 (+18% HP ср.)'] },
    reactionLabel: 'Саб-ДД · Гидро',
    benchmarkTeamLabel: 'Фурина · Кадзуха · Шилонен',
    benchmarkBuffs: {
      hpPct: 25,
      dmgPct: 128,
      resShred: 76,
      grantsHpDrain: true,
      notes: ['2× Гидро (+25% HP)', 'Фурина C0 (+52% урона)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Шилонен + Свиток (+40% урона, -36% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+16% доп. E)', finalMult: 1.16 },
      2: { label: 'C2 (+20% доп. стрелы Q)', finalMult: 1.2 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+20% HP)', hpPct: 20 },
      6: { label: 'C6 (+38% прорывные стрелы)', finalMult: 1.38 },
    },
  },
  // Ganyu
  10000037: {
    avatarId: 10000037,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 110,
    totalMv: 46,
    talentWeights: [0.92, 0.08, 0],
    burstShare: 0,
    selfBuffs: { critRate: 20, notes: ['Пассивка A1 (+20% КШ CA)'] },
    reaction: { kind: 'melt15', share: 0.65 },
    reactionLabel: 'Таяние ×1.5',
    benchmarkTeamLabel: 'Беннет · Сян Лин · Чжун Ли',
    benchmarkBuffs: {
      atkPct: 65,
      flatAtk: 980,
      resShred: 20,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Чжун Ли + Миллелит (+20% АТК, -20% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (-15% Крио рез.)', resShred: 15 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+8% ср. урон)', dmgPct: 8 },
      6: { label: 'C6 (+24% мгнов. выстрелы)', finalMult: 1.24 },
    },
  },
  // Yoimiya
  10000049: {
    avatarId: 10000049,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 105,
    totalMv: 52,
    talentWeights: [0.84, 0.08, 0.08],
    burstShare: 0.08,
    selfBuffs: { dmgPct: 14, notes: ['Пассивка A1 (+14% Пиро ср.)'] },
    reaction: { kind: 'vape15', share: 0.48 },
    reactionLabel: 'Пар ×1.5',
    benchmarkTeamLabel: 'Беннет · Е Лань · Чжун Ли',
    benchmarkBuffs: {
      atkPct: 65,
      flatAtk: 980,
      dmgPct: 32,
      resShred: 20,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Е Лань (+32% урона)', 'Чжун Ли + Миллелит (+20% АТК, -20% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+8% ср. АТК)', atkPct: 8 },
      2: { label: 'C2 (+25% Пиро урона)', dmgPct: 25 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+24% доп. стрелы)', finalMult: 1.24 },
    },
  },
  // Klee
  10000029: {
    avatarId: 10000029,
    scaling: 'atk',
    rotSec: 20,
    recommendedEr: 120,
    totalMv: 54,
    talentWeights: [0.46, 0.24, 0.3],
    burstShare: 0.3,
    reaction: { kind: 'vape15', share: 0.4 },
    reactionLabel: 'Пар ×1.5',
    benchmarkTeamLabel: 'Беннет · Фурина · Кадзуха',
    benchmarkBuffs: {
      atkPct: 45,
      flatAtk: 980,
      dmgPct: 88,
      resShred: 40,
      grantsHpDrain: true,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Фурина C0 (+52% урона)', 'Кадзуха VV (+36% урона, -40% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+8% искры)', finalMult: 1.08 },
      2: { label: 'C2 (-23% ЗАЩ)', defShred: 23 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (+10% взрыв)', finalMult: 1.1 },
      6: { label: 'C6 (+10% Пиро)', dmgPct: 10 },
    },
  },
  // Alhaitham
  10000078: {
    avatarId: 10000078,
    scaling: 'em',
    rotSec: 18,
    recommendedEr: 125,
    totalMv: 64,
    emMv: 76,
    talentWeights: [0.28, 0.56, 0.16],
    burstShare: 0.16,
    selfBuffs: { dmgPct: 45, notes: ['Пассивка A4 (+45% урона от МС)'] },
    reaction: { kind: 'spread', hits: 16 },
    reactionLabel: 'Разрастание',
    benchmarkTeamLabel: 'Нахида · Фурина · Куки Синобу',
    benchmarkBuffs: {
      em: 300,
      dmgPct: 52,
      resShred: 30,
      grantsHpDrain: true,
      notes: ['2× Дендро (+80 МС)', 'Нахида + Дендро-сет (+220 МС, -30% рез.)', 'Фурина C0 (+52% урона)', '16 Разрастаний/рот.'],
    },
    cEffects: {
      1: { label: 'C1 (+4% откат E)', finalMult: 1.04 },
      2: { label: 'C2 (+150 ср. МС)', em: 150 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (+12% Дендро ср.)', dmgPct: 12 },
      6: { label: 'C6 (+10% КШ, +70% КУ)', critRate: 10, critDmg: 70 },
    },
  },
  // Nahida (sub-DPS / driver)
  10000073: {
    avatarId: 10000073,
    scaling: 'em',
    rotSec: 18,
    recommendedEr: 120,
    totalMv: 28,
    emMv: 68,
    talentWeights: [0.15, 0.85, 0],
    burstShare: 0,
    selfBuffs: { critRate: 18, dmgPct: 55, notes: ['Пассивка A4 (+18% КШ, +55% урона ср.)'] },
    reaction: { kind: 'spread', hits: 9 },
    reactionLabel: 'Саб-ДД · Разрастание',
    benchmarkTeamLabel: 'Фишль · Кадзуха · Куки Синобу',
    benchmarkBuffs: {
      em: 200,
      resShred: 30,
      notes: ['Купол A1 (+200 МС ср.)', '4× Дендро-сет (-30% рез.)', '9 Разрастаний/рот.'],
    },
    cEffects: {
      1: { label: 'C1 (+10% частота E)', finalMult: 1.1 },
      2: { label: 'C2 (-30% ЗАЩ, +12% урон)', defShred: 30, finalMult: 1.12 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+35% прока A4)', finalMult: 1.35 },
    },
  },
  // Eula
  10000051: {
    avatarId: 10000051,
    scaling: 'atk',
    rotSec: 20,
    recommendedEr: 130,
    totalMv: 64,
    talentWeights: [0.38, 0.08, 0.54],
    burstShare: 0.54,
    isPhysical: true,
    selfBuffs: { resShred: 25, notes: ['Долг. E (-25% физ. рез.)'] },
    reactionLabel: 'Физ. урон',
    benchmarkTeamLabel: 'Райдэн · Фурина · Мика',
    benchmarkBuffs: {
      atkPct: 20,
      critRate: 15,
      dmgPct: 86,
      resShred: 40,
      grantsHpDrain: true,
      notes: ['Сверхпроводник (-40% физ. рез.)', '2× Крио (+15% КШ)', 'Фурина C0 (+52% урона)', 'Мика + Знать (+20% АТК, +20% физ.)', 'Райдэн E (+14% урона ср.)'],
    },
    cEffects: {
      1: { label: 'C1 (+30% физ. урон)', dmgPct: 30 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+10% ср. ульта)', finalMult: 1.1 },
      6: { label: 'C6 (+45% стаки меча)', finalMult: 1.45 },
    },
  },
  // Fischl (sub-DPS)
  10000031: {
    avatarId: 10000031,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 120,
    totalMv: 36,
    talentWeights: [0, 0.85, 0.15],
    burstShare: 0.15,
    reaction: { kind: 'aggravate', hits: 14 },
    reactionLabel: 'Саб-ДД · Обострение',
    benchmarkTeamLabel: 'Клоринда · Нахида · Кадзуха',
    benchmarkBuffs: {
      dmgPct: 36,
      resShred: 40,
      notes: ['Кадзуха VV (+36% урона, -40% рез.)', '14 Обострений/рот. (с A4)'],
    },
    cEffects: {
      2: { label: 'C2 (+5% вызов E)', finalMult: 1.05 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+25% атаки Оза)', finalMult: 1.25 },
    },
  },
  // Yae Miko (sub-DPS)
  10000058: {
    avatarId: 10000058,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 130,
    totalMv: 44,
    talentWeights: [0, 0.74, 0.26],
    burstShare: 0.26,
    selfBuffs: { dmgPct: 18, notes: ['Пассивка A4 (+18% E ср.)'] },
    reaction: { kind: 'aggravate', hits: 11 },
    reactionLabel: 'Саб-ДД · Обострение',
    benchmarkTeamLabel: 'Тигнари · Нахида · Кадзуха',
    benchmarkBuffs: {
      em: 120,
      dmgPct: 36,
      resShred: 40,
      notes: ['Нахида (+120 МС ср.)', 'Кадзуха VV (+36% урона, -40% рез.)', '11 Обострений/рот.'],
    },
    cEffects: {
      2: { label: 'C2 (+20% ур. тотемов)', finalMult: 1.2 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (+20% Электро)', dmgPct: 20 },
      6: { label: 'C6 (игнор 45% ср. ЗАЩ)', defIgnore: 45 },
    },
  },
  // Tighnari
  10000069: {
    avatarId: 10000069,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 115,
    totalMv: 44,
    emMv: 12,
    talentWeights: [0.62, 0.04, 0.34],
    burstShare: 0.34,
    selfBuffs: { dmgPct: 24, em: 50, notes: ['Пассивки A1/A4 (+50 МС, +24% урона)'] },
    reaction: { kind: 'spread', hits: 12 },
    reactionLabel: 'Разрастание',
    benchmarkTeamLabel: 'Яэ Мико · Нахида · Чжун Ли',
    benchmarkBuffs: {
      em: 300,
      resShred: 50,
      notes: ['2× Дендро (+80 МС)', 'Нахида + Дендро-сет (+220 МС, -30% рез.)', 'Чжун Ли (-20% рез.)', '12 Разрастаний/рот.'],
    },
    cEffects: {
      1: { label: 'C1 (+10% ср. КШ CA)', critRate: 10 },
      2: { label: 'C2 (+20% Дендро)', dmgPct: 20 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+90 ср. МС)', em: 90 },
      6: { label: 'C6 (+25% доп. стрела)', finalMult: 1.25 },
    },
  },
  // Flins (Nod-Krai)
  10000120: {
    avatarId: 10000120,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 120,
    totalMv: 92,
    talentWeights: [0.22, 0.18, 0.6],
    burstShare: 0.6,
    reaction: { kind: 'lunar-charged', share: 0.72 },
    reactionLabel: 'Лунный заряд',
    benchmarkTeamLabel: 'Инеффа · Коломбина · Сахароза',
    benchmarkBuffs: {
      em: 360,
      dmgPct: 20,
      resShred: 40,
      reactBonus: 54,
      notes: ['Инеффа (+140 МС, +22% лун. реакц.)', 'Коломбина + Шёлковая луна (+22% лун., +20% урон)', 'Сахароза VV (+220 МС, -40% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+20% мини-ульта)', finalMult: 1.2 },
      2: { label: 'C2 (-25% Электро рез., +10%)', resShred: 25, finalMult: 1.1 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+20% АТК, +100 МС)', atkPct: 20, em: 100 },
      6: { label: 'C6 (+26% лун. множ.)', finalMult: 1.26 },
    },
  },
  // Nefer (Nod-Krai)
  10000122: {
    avatarId: 10000122,
    scaling: 'em',
    rotSec: 18,
    recommendedEr: 115,
    totalMv: 16,
    emMv: 125,
    talentWeights: [0.1, 0.75, 0.15],
    burstShare: 0.15,
    reaction: { kind: 'lunar-bloom', share: 0.8 },
    reactionLabel: 'Лунная бутонизация',
    benchmarkTeamLabel: 'Лаума · Коломбина · Нахида',
    benchmarkBuffs: {
      em: 460,
      resShred: 55,
      reactBonus: 62,
      notes: ['2× Дендро (+80 МС)', 'Лаума (+160 МС, -25% рез., +25% лун.)', 'Коломбина + Шёлковая луна (+27% лун.)', 'Нахида + Дендро-сет (+220 МС, -30% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+20% лун. урон)', finalMult: 1.2 },
      2: { label: 'C2 (+200 МС, +14%)', em: 200, finalMult: 1.14 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (-20% Дендро рез.)', resShred: 20 },
      6: { label: 'C6 (+28% ротация)', finalMult: 1.28 },
    },
  },
  // Columbina (Nod-Krai, sub-DPS / enabler)
  10000125: {
    avatarId: 10000125,
    scaling: 'hp',
    rotSec: 18,
    recommendedEr: 150,
    totalMv: 3.4,
    talentWeights: [0.05, 0.68, 0.27],
    burstShare: 0.27,
    reaction: { kind: 'lunar', share: 0.65 },
    reactionLabel: 'Лунные реакции',
    benchmarkTeamLabel: 'Лаума · Инеффа · Сахароза',
    benchmarkBuffs: {
      em: 360,
      resShred: 40,
      reactBonus: 48,
      notes: ['Лаума/Инеффа (+140 МС, +38% лун. реакц.)', '4× Шёлковая луна (+10% лун.)', 'Сахароза VV (+220 МС, -40% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+16% лун. проки)', finalMult: 1.16 },
      2: { label: 'C2 (+34% HP, +12%)', hpPct: 34, finalMult: 1.12 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      4: { label: 'C4 (+10% ротация)', finalMult: 1.1 },
      6: { label: 'C6 (+60% лун. КУ)', critDmg: 60 },
    },
  },
  // Ineffa (Nod-Krai, sub-DPS / shielder)
  10000116: {
    avatarId: 10000116,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 130,
    totalMv: 50,
    talentWeights: [0, 0.72, 0.28],
    burstShare: 0.28,
    reaction: { kind: 'lunar-charged', share: 0.7 },
    reactionLabel: 'Саб-ДД · Лунный заряд',
    benchmarkTeamLabel: 'Флинс · Коломбина · Сахароза',
    benchmarkBuffs: {
      em: 320,
      dmgPct: 20,
      resShred: 40,
      reactBonus: 38,
      notes: ['Коломбина + Шёлковая луна (+38% лун., +20% урон)', 'Сахароза VV (+200 МС ср., -40% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+20% лун. реакц.)', reactBonus: 20, finalMult: 1.08 },
      2: { label: 'C2 (-15% рез., +18%)', resShred: 15, finalMult: 1.18 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+28% доп. разряды)', finalMult: 1.28 },
    },
  },
  // Durin
  10000123: {
    avatarId: 10000123,
    scaling: 'atk',
    rotSec: 18,
    recommendedEr: 135,
    totalMv: 52,
    talentWeights: [0.05, 0.25, 0.7],
    burstShare: 0.7,
    reaction: { kind: 'vape15', share: 0.4 },
    reactionLabel: 'Пар ×1.5',
    benchmarkTeamLabel: 'Фурина · Беннет · Кадзуха',
    benchmarkBuffs: {
      atkPct: 45,
      flatAtk: 980,
      dmgPct: 88,
      resShred: 40,
      grantsHpDrain: true,
      notes: ['2× Пиро (+25% АТК)', 'Беннет + Знать (+980 АТК, +20% АТК)', 'Фурина C0 (+52% урона)', 'Кадзуха VV (+36% урона, -40% рез.)'],
    },
    cEffects: {
      1: { label: 'C1 (+16% бафф/урон)', finalMult: 1.16 },
      2: { label: 'C2 (+25% урона, +12%)', dmgPct: 25, finalMult: 1.12 },
      3: { label: 'C3 (+3 ульта)', talentBoost: 3, talentSlot: 2 },
      4: { label: 'C4 (+10% ротация)', finalMult: 1.1 },
      6: { label: 'C6 (игнор 30% ЗАЩ)', defIgnore: 30 },
    },
  },
  // Lauma (Nod-Krai, sub-DPS / support)
  10000119: {
    avatarId: 10000119,
    scaling: 'em',
    rotSec: 18,
    recommendedEr: 155,
    totalMv: 10,
    emMv: 82,
    talentWeights: [0, 0.7, 0.3],
    burstShare: 0.3,
    reaction: { kind: 'lunar-bloom', share: 0.75 },
    reactionLabel: 'Саб-ДД · Лунная бут.',
    benchmarkTeamLabel: 'Нефер · Коломбина · Нахида',
    benchmarkBuffs: {
      em: 360,
      resShred: 55,
      reactBonus: 36,
      notes: ['2× Дендро (+80 МС)', 'Свой срез + Дендро-сет (-55% рез.)', 'Коломбина + Шёлковая луна (+36% лун.)'],
    },
    cEffects: {
      1: { label: 'C1 (+6% комфорт/урон)', finalMult: 1.06 },
      2: { label: 'C2 (+20% лун., +12%)', reactBonus: 20, finalMult: 1.12 },
      3: { label: 'C3 (+3 навык)', talentBoost: 3, talentSlot: 1 },
      6: { label: 'C6 (+28% ротация)', finalMult: 1.28 },
    },
  },
};

function buildFallbackProfile(carry: GenshinCharacterBuild): HeroDpsProfile {
  const scaling = carry.scaling;
  const isPech = PECH_ELEMENTS.has(carry.element.key);
  const mvByScaling: Record<GenshinScalingMode, number> = {
    atk: 34,
    hp: 2.3,
    def: 3.1,
    em: 48,
  };
  let benchmarkTeamLabel = 'Фурина · Кадзуха · Беннет';
  let benchmarkBuffs: BuffBundle = {
    atkPct: 20,
    flatAtk: 880,
    dmgPct: 88,
    resShred: isPech ? 40 : 20,
    grantsHpDrain: true,
    notes: isPech
      ? ['Фурина C0 (+52% урона)', 'Кадзуха VV (+36% урона, -40% рез.)', 'Беннет + Знать (+880 АТК, +20% АТК)']
      : ['Фурина C0 (+52% урона)', 'Универс. саппорт (+36% урона, -20% рез.)', 'Беннет + Знать (+880 АТК, +20% АТК)'],
  };

  if (scaling === 'hp') {
    benchmarkTeamLabel = 'Фурина · Кадзуха · Шилонен';
    benchmarkBuffs = {
      hpPct: 25,
      dmgPct: 120,
      resShred: isPech ? 56 : 20,
      grantsHpDrain: true,
      notes: ['2× Гидро (+25% HP)', 'Фурина C0 (+52% урона)', 'Элем. бафф (+68% урона)'],
    };
  } else if (scaling === 'def') {
    benchmarkTeamLabel = 'Горо · Шилонен · Фурина';
    benchmarkBuffs = {
      defPct: 25,
      flatDef: 370,
      dmgPct: 95,
      resShred: carry.element.key === 'Geo' ? 56 : 20,
      grantsHpDrain: true,
      notes: ['Горо (+25% ЗАЩ, +370 ЗАЩ)', 'Шилонен + Свиток (-36% рез., +40% урона)', 'Фурина C0 (+52% урона)'],
    };
  } else if (scaling === 'em') {
    benchmarkTeamLabel = 'Нахида · Фурина · Кадзуха';
    benchmarkBuffs = {
      em: 250,
      dmgPct: 52,
      resShred: carry.element.key === 'Dendro' ? 30 : 40,
      grantsHpDrain: true,
      notes: ['Нахида (+250 МС)', 'Фурина C0 (+52% урона)', 'Срез резиста'],
    };
  }

  return {
    avatarId: carry.avatarId,
    scaling,
    rotSec: 20,
    totalMv: mvByScaling[scaling],
    talentWeights: [0.3, 0.35, 0.35],
    burstShare: 0.35,
    recommendedEr: DEFAULT_RECOMMENDED_ER,
    reactionLabel: 'Шаблонная оценка',
    benchmarkTeamLabel,
    benchmarkBuffs,
    cEffects: {},
  };
}

function applySupportArtifactSet(
  support: GenshinCharacterBuild,
  carry: GenshinCharacterBuild,
  ctx: SupportEvalContext,
  out: ResolvedBuffBundle,
  tags: string[],
  usedSetKeys?: Set<string>,
): string | null {
  const claim = (key: string): boolean => {
    if (!usedSetKeys) return true;
    if (usedSetKeys.has(key)) return false;
    usedSetKeys.add(key);
    return true;
  };
  const carryEl = carry.element.key;
  const isPhysical = Boolean(ctx.isPhysical);

  for (const set of support.sets) {
    if (set.count < 4 || !set.name) continue;
    const norm = normalizeName(set.name);

    if (hasAnyPattern(norm, ['noblesse oblige', 'церемония древней знати'])) {
      if (!claim('noblesse')) continue;
      out.atkPct += 20;
      tags.push('4× Знать');
      out.notes.push('4× Знать (+20% АТК)');
      return 'noblesse';
    }
    if (hasAnyPattern(norm, ['tenacity of the millelith', 'стойкость миллелита'])) {
      if (!claim('tenacity')) continue;
      out.atkPct += 20;
      tags.push('4× Миллелит');
      out.notes.push('4× Миллелит (+20% АТК)');
      return 'tenacity';
    }
    if (hasAnyPattern(norm, ['scroll of the hero', 'свиток героя'])) {
      if (isPhysical) continue;
      const canTrigger =
        PECH_ELEMENTS.has(carryEl) ||
        PECH_ELEMENTS.has(support.element.key) ||
        support.element.key === carryEl;
      if (!canTrigger || !claim('scroll')) continue;
      const bonus = NATLAN_AVATAR_IDS.has(support.avatarId) ? 40 : 12;
      out.dmgPct += bonus;
      tags.push(`4× Свиток +${bonus}%`);
      out.notes.push(`4× Свиток (+${bonus}% урона)`);
      return 'scroll';
    }
    if (hasAnyPattern(norm, ['viridescent venerer', 'изумрудная тень'])) {
      if (isPhysical || !PECH_ELEMENTS.has(carryEl) || !claim('vv')) continue;
      out.resShred += 40;
      tags.push('4× VV');
      out.notes.push('4× Изумр. тень (-40% рез.)');
      return 'vv';
    }
    if (hasAnyPattern(norm, ['deepwood memories', 'воспоминания дремучего леса'])) {
      if (carryEl !== 'Dendro' || !claim('deepwood')) continue;
      out.resShred += 30;
      tags.push('4× Дендро');
      out.notes.push('4× Дендро-сет (-30% рез.)');
      return 'deepwood';
    }
    if (hasAnyPattern(norm, ['instructor', 'инструктор'])) {
      if (!claim('instructor')) continue;
      out.em += 120;
      tags.push('4× Инструктор');
      out.notes.push('4× Инструктор (+120 МС)');
      return 'instructor';
    }
    if (hasAnyPattern(norm, ['song of days past', 'песнь былых времен'])) {
      if (!claim('sodp')) continue;
      out.flatDmgPerRot += 7500;
      tags.push('4× Песнь');
      out.notes.push('4× Песнь былых времён');
      return 'sodp';
    }
    if (hasAnyPattern(norm, ['silken moon', "silken moon's serenade", 'серенада шелковой луны', 'шелковой луны', 'шелковая луна'])) {
      if (!claim('silken_moon')) continue;
      out.em += 120;
      out.reactBonus += 10;
      tags.push('4× Серенада луны');
      out.notes.push('4× Серенада шёлковой луны (+120 МС, +10% реакц.)');
      return 'silken_moon';
    }
    if (hasAnyPattern(norm, ['celestial gift', 'дар небес'])) {
      if (isPhysical) continue;
      const squad = ctx.squad ?? [carry, support];
      let hexCount = 0;
      for (const member of squad) {
        if (HEXEREI_AVATAR_IDS.has(member.avatarId)) hexCount += 1;
      }
      const isSupHex = HEXEREI_AVATAR_IDS.has(support.avatarId);
      const dmg = hexCount >= 2 ? 40 : support.element.key === carryEl || isSupHex ? 20 : 0;
      if (dmg <= 0 || !claim('set_celestial_gift')) continue;
      out.dmgPct += dmg;
      tags.push(`4× Дар небес +${dmg}%`);
      out.notes.push(`4× Дар небес (+${dmg}% эл. урона)`);
      return 'set_celestial_gift';
    }
    if (hasAnyPattern(norm, ['heart of the furnace', 'сердце горна'])) {
      if (!claim('set_heart_furnace')) continue;
      out.reactBonus += 50;
      tags.push('4× Сердце горна');
      out.notes.push('4× Сердце горна (+50% реакц.)');
      return 'set_heart_furnace';
    }
    if (hasAnyPattern(norm, ['archaic petra', 'архаичный камень'])) {
      if (isPhysical || !PECH_ELEMENTS.has(carryEl) || !claim('set_petra')) continue;
      out.dmgPct += 35;
      tags.push('4× Арх. камень');
      out.notes.push('4× Архаичный камень (+35% эл. урона)');
      return 'set_petra';
    }
    if (hasAnyPattern(norm, ['aubade of morningstar and moon', 'рассветная песнь звезды и луны'])) {
      tags.push('4× Рассветная песнь');
      return 'aubade_self';
    }
    if (hasAnyPattern(norm, ['a day carved from rising winds', 'day carved from rising winds', 'день восходящих ветров'])) {
      tags.push('4× Восх. ветра');
      return 'rising_winds_self';
    }
  }
  return null;
}

function applySupportWeaponBuff(
  support: GenshinCharacterBuild,
  carry: GenshinCharacterBuild,
  ctx: SupportEvalContext,
  out: ResolvedBuffBundle,
  tags: string[],
  usedSetKeys?: Set<string>,
): void {
  const weapon = support.weapon;
  if (!weapon?.name) return;
  const norm = normalizeName(weapon.name);
  const ref = Math.round(clamp(weapon.refinement, 1, 5));
  const refScale = 1 + (ref - 1) * 0.25;
  const isShielder = SHIELDER_AVATAR_IDS.has(support.avatarId);
  const isHealer = HEALER_AVATAR_IDS.has(support.avatarId);
  const claim = (key: string): boolean => {
    if (!usedSetKeys) return true;
    if (usedSetKeys.has(key)) return false;
    usedSetKeys.add(key);
    return true;
  };

  if (hasAnyPattern(norm, ['эпос о драконоборцах', 'thrilling tales'])) {
    if (!claim('weapon_ttds')) return;
    const atkPct = r1(24 * refScale);
    out.atkPct += atkPct;
    tags.push(`Эпос R${ref} (+${atkPct}% АТК)`);
    out.notes.push(`${support.name}: Эпос R${ref} (+${atkPct}% АТК)`);
    return;
  }
  if (hasAnyPattern(norm, ['клятва свободы', 'freedom-sworn', 'freedom sworn'])) {
    if (!claim('weapon_freedom_sworn')) return;
    const dmgPct = r1(16 * refScale);
    out.dmgPct += dmgPct;
    const parts = [`+${dmgPct}% ур.`];
    if (claim('weapon_millennial_atk')) {
      const atkPct = r1(20 * refScale);
      out.atkPct += atkPct;
      parts.unshift(`+${atkPct}% АТК`);
    }
    tags.push(`Клятва R${ref}`);
    out.notes.push(`${support.name}: Клятва свободы R${ref} (${parts.join(', ')})`);
    return;
  }
  if (hasAnyPattern(norm, ['элегия погибели', 'elegy for the end'])) {
    if (!claim('weapon_elegy')) return;
    const em = Math.round(100 * refScale);
    out.em += em;
    const parts = [`+${em} МС`];
    if (claim('weapon_millennial_atk')) {
      const atkPct = r1(20 * refScale);
      out.atkPct += atkPct;
      parts.push(`+${atkPct}% АТК`);
    }
    tags.push(`Элегия R${ref}`);
    out.notes.push(`${support.name}: Элегия погибели R${ref} (${parts.join(', ')})`);
    return;
  }
  if (hasAnyPattern(norm, ['гептада ангела', "angelos' heptades", 'angelos heptades'])) {
    if (!isShielder || !claim('weapon_angelos_heptades')) return;
    const dmgPct = r1(Math.min(26, (Math.max(0, support.stats.atk) / 1000) * 10) * refScale);
    if (dmgPct <= 0) return;
    out.dmgPct += dmgPct;
    tags.push(`Гептада R${ref} (+${dmgPct}% ур.)`);
    out.notes.push(`${support.name}: Гептада ангела R${ref} (+${dmgPct}% урона)`);
    return;
  }
  if (hasAnyPattern(norm, ['бдение взывающего к звездам', "starcaller's watch", 'starcallers watch'])) {
    if (!isShielder || !claim('weapon_starcallers_watch')) return;
    const dmgPct = r1(28 * refScale);
    out.dmgPct += dmgPct;
    tags.push(`Бдение R${ref} (+${dmgPct}% ур.)`);
    out.notes.push(`${support.name}: Бдение R${ref} (+${dmgPct}% урона)`);
    return;
  }
  if (hasAnyPattern(norm, ['песнь патруля пиков', 'peak patrol song'])) {
    if (ctx.isPhysical || !claim('weapon_peak_patrol')) return;
    const dmgPct = r1(Math.min(25.6, (Math.max(0, support.stats.def) / 1000) * 8) * refScale);
    if (dmgPct <= 0) return;
    out.dmgPct += dmgPct;
    tags.push(`Патруль R${ref} (+${dmgPct}% ур.)`);
    out.notes.push(`${support.name}: Песнь патруля пиков R${ref} (+${dmgPct}% эл. ур.)`);
    return;
  }
  if (hasAnyPattern(norm, ['симфонист ароматов', 'symphonist of scents'])) {
    if (!isHealer || !claim('weapon_symphonist')) return;
    const atkPct = r1(32 * refScale);
    out.atkPct += atkPct;
    tags.push(`Симфонист R${ref} (+${atkPct}% АТК)`);
    out.notes.push(`${support.name}: Симфонист ароматов R${ref} (+${atkPct}% АТК)`);
    return;
  }
  if (hasAnyPattern(norm, ['ключ хадж-нисут', 'key of khaj-nisut', 'key of khaj nisut'])) {
    if (!claim('weapon_khaj_nisut')) return;
    const em = Math.round(Math.max(0, support.stats.hp) * 0.002 * refScale);
    if (em <= 0) return;
    out.em += em;
    tags.push(`Ключ R${ref} (+${em} МС)`);
    out.notes.push(`${support.name}: Ключ Хадж-Нисут R${ref} (+${em} МС)`);
    return;
  }
  if (hasAnyPattern(norm, FRACTURED_HALO_PATTERNS)) {
    if (ctx.reactionKind !== 'lunar-charged' || !isShielder || !claim('weapon_fractured_halo')) return;
    const bonus = r1(40 * refScale);
    out.reactBonus += bonus;
    tags.push(`Ореол R${ref} (+${bonus}% Лун. зар.)`);
    out.notes.push(`${support.name}: Ореол R${ref} (+${bonus}% Лун. зар.)`);
    return;
  }
  if (hasAnyPattern(norm, ['зеркало прядильщицы ночи', "nightweaver's looking glass", 'nightweavers looking glass'])) {
    if (ctx.reactionKind !== 'lunar-bloom' || !claim('weapon_nightweaver')) return;
    const bonus = r1(40 * refScale);
    out.reactBonus += bonus;
    tags.push(`Зеркало R${ref} (+${bonus}% Лун. бут.)`);
    out.notes.push(`${support.name}: Зеркало прядильщицы ночи R${ref} (+${bonus}% Лун. бут.)`);
    return;
  }
  if (hasAnyPattern(norm, ['атаме артис', 'athame artis'])) {
    if (!claim('weapon_athame_artis')) return;
    const atkPct = r1(16 * refScale);
    out.atkPct += atkPct;
    tags.push(`Атаме R${ref} (+${atkPct}% АТК)`);
    out.notes.push(`${support.name}: Атаме артис R${ref} (+${atkPct}% АТК)`);
    return;
  }
  if (hasAnyPattern(norm, ['сновидения тысячи ночей', 'a thousand floating dreams', 'thousand floating dreams'])) {
    if (!claim('weapon_thousand_dreams')) return;
    const em = Math.round(40 + (ref - 1) * 2);
    out.em += em;
    tags.push(`Сновидения R${ref} (+${em} МС)`);
    out.notes.push(`${support.name}: Сновидения тысячи ночей R${ref} (+${em} МС)`);
    return;
  }
  if (hasAnyPattern(norm, ['кольцо хакусин', 'hakushin ring'])) {
    if (ctx.isPhysical || (carry.element.key !== 'Electro' && support.element.key !== 'Electro')) return;
    if (!claim('weapon_hakushin')) return;
    const dmgPct = r1(10 * refScale);
    out.dmgPct += dmgPct;
    tags.push(`Хакусин R${ref} (+${dmgPct}% ур.)`);
    out.notes.push(`${support.name}: Кольцо Хакусин R${ref} (+${dmgPct}% эл. ур.)`);
    return;
  }
  if (hasAnyPattern(norm, ['ода водоворота', 'hymn of the maelstrom'])) {
    if (!isHealer || support.stats.hp <= 40_000 || !claim('weapon_hymn_maelstrom')) return;
    const atkPct = r1(Math.min(8, ((support.stats.hp - 40_000) / 1000) * 0.4) * 3 * refScale);
    if (atkPct <= 0) return;
    out.atkPct += atkPct;
    tags.push(`Водоворот R${ref} (+${atkPct}% АТК)`);
    out.notes.push(`${support.name}: Ода водоворота R${ref} (+${atkPct}% АТК)`);
  }
}

/** Оценивает реальный бафф конкретного саппорта с витрины аккаунта для данного керри. */
export function evaluateSupportForCarry(
  support: GenshinCharacterBuild,
  carry: GenshinCharacterBuild,
  ctx: SupportEvalContext = {},
  usedSetKeys?: Set<string>,
): SupportContribution {
  const out = createEmptyBuffs();
  const tags: string[] = [];
  const cons = clamp(support.constellationsUnlocked, 0, 6);
  const carryEl = carry.element.key;
  const isPech = PECH_ELEMENTS.has(carryEl) && !ctx.isPhysical;
  const squad = ctx.squad ?? [carry, support];

  const countEl = (el: GenshinElementKey): number => {
    let n = 0;
    for (const member of squad) {
      if (member.element.key === el) n += 1;
    }
    return n;
  };

  switch (support.avatarId) {
    case 10000032: {
      // Bennett
      const qLv = readSupportTalent(support, 2, 10);
      const ratio = 1.008 * talentMultiplier(qLv) + (cons >= 1 ? 0.2 : 0);
      const flatAtk = Math.round(Math.max(0, support.stats.baseAtk) * ratio);
      if (flatAtk > 0) {
        out.flatAtk += flatAtk;
        tags.push(`+${flatAtk} АТК`);
        out.notes.push(`Беннет (+${flatAtk} АТК)`);
      }
      if (cons >= 6 && carryEl === 'Pyro') {
        out.dmgPct += 15;
        tags.push('+15% Пиро');
        out.notes.push('Беннет C6 (+15% Пиро)');
      }
      break;
    }
    case 10000047: {
      // Kazuha
      if (isPech) {
        const dmg = r1(Math.max(0, support.stats.em) * 0.04);
        if (dmg > 0) {
          out.dmgPct += dmg;
          tags.push(`+${dmg}% ур.`);
          out.notes.push(`Кадзуха (+${dmg}% урона)`);
        }
      }
      if (cons >= 2) {
        out.em += 200;
        tags.push('+200 МС');
        out.notes.push('Кадзуха C2 (+200 МС)');
      }
      break;
    }
    case 10000089: {
      // Furina
      const qLv = readSupportTalent(support, 2, 10);
      const basePerStack = 0.25 * talentMultiplier(qLv);
      const avgFanfare = cons >= 2 ? 385 : cons >= 1 ? 310 : 210;
      const dmg = r1(Math.min(cons >= 1 ? 124 : 75, avgFanfare * basePerStack));
      out.dmgPct += dmg;
      out.grantsHpDrain = true;
      tags.push(`+${dmg}% ур.`);
      out.notes.push(`Фурина C${cons} (+${dmg}% урона)`);
      break;
    }
    case 10000103: {
      // Xilonen
      if (isPech || (carryEl === 'Geo' && !ctx.isPhysical)) {
        const eLv = readSupportTalent(support, 1, 10);
        const shred = Math.round(clamp(9 + eLv * 2.7, 12, 45));
        out.resShred += shred;
        tags.push(`-${shred}% рез.`);
        out.notes.push(`Шилонен (-${shred}% рез.)`);
        if (cons >= 2) {
          if (carryEl === 'Pyro') {
            out.atkPct += 45;
            tags.push('+45% АТК');
            out.notes.push('Шилонен C2 (+45% АТК)');
          } else if (carryEl === 'Hydro') {
            out.hpPct += 45;
            tags.push('+45% HP');
            out.notes.push('Шилонен C2 (+45% HP)');
          } else if (carryEl === 'Cryo') {
            out.critDmg += 60;
            tags.push('+60% КУ');
            out.notes.push('Шилонен C2 (+60% КУ)');
          } else if (carryEl === 'Geo') {
            out.dmgPct += 50;
            tags.push('+50% ур.');
            out.notes.push('Шилонен C2 (+50% урона)');
          }
        }
      }
      break;
    }
    case 10000030: {
      // Zhongli
      out.resShred += 20;
      tags.push('-20% рез.');
      out.notes.push('Чжун Ли (-20% рез.)');
      break;
    }
    case 10000107: {
      // Citlali
      if ((carryEl === 'Pyro' || carryEl === 'Hydro') && !ctx.isPhysical) {
        const shred = cons >= 2 ? 40 : 20;
        out.resShred += shred;
        tags.push(`-${shred}% рез.`);
        out.notes.push(`Ситлали (-${shred}% рез.)`);
      }
      if (cons >= 1 && support.stats.em > 0) {
        out.flatDmgPerRot += Math.round(support.stats.em * 14);
        tags.push('C1 перья');
      }
      if (cons >= 2) {
        out.em += 250;
        tags.push('+250 МС');
        out.notes.push('Ситлали C2 (+250 МС)');
      }
      break;
    }
    case 10000073: {
      // Nahida
      if (carryEl === 'Dendro' || isPech) {
        const emShare = Math.round(Math.min(250, Math.max(0, support.stats.em) * 0.25));
        if (emShare > 0) {
          out.em += emShare;
          tags.push(`+${emShare} МС`);
          out.notes.push(`Нахида (+${emShare} МС)`);
        }
      }
      if (cons >= 2) {
        if (ctx.reactionKind === 'aggravate' || ctx.reactionKind === 'spread') {
          out.defShred += 30;
          tags.push('-30% ЗАЩ');
          out.notes.push('Нахида C2 (-30% ЗАЩ)');
        } else if (ctx.reactionKind === 'lunar-bloom' || ctx.isBurning) {
          out.reactBonus += 15;
          tags.push('+15% реакц.');
          out.notes.push('Нахида C2 (+15% реакц.)');
        }
      }
      break;
    }
    case 10000112: {
      // Escoffier
      if ((carryEl === 'Cryo' || carryEl === 'Hydro') && !ctx.isPhysical) {
        const hcCount = countEl('Cryo') + countEl('Hydro');
        const allHc = hcCount === squad.length && squad.length >= 4;
        const shred = allHc ? 55 : hcCount >= 3 ? 15 : hcCount === 2 ? 10 : 5;
        out.resShred += shred;
        tags.push(`-${shred}% рез.`);
        out.notes.push(`Эскофье (-${shred}% рез.)`);
        if (cons >= 1 && carryEl === 'Cryo' && (allHc || hcCount === squad.length)) {
          const cd = hcCount >= 4 ? 60 : 30;
          out.critDmg += cd;
          tags.push(`+${cd}% КУ`);
          out.notes.push(`Эскофье C1 (+${cd}% КУ)`);
        }
      }
      break;
    }
    case 10000093: {
      // Xianyun
      if (ctx.isPlunge) {
        const mult = cons >= 2 ? 4.0 : 2.0;
        const cap = cons >= 2 ? 18000 : 9000;
        const perHit = Math.round(Math.min(cap, Math.max(0, support.stats.atk) * mult));
        out.flatDmgPerRot += perHit * 8;
        out.critRate += 6;
        tags.push(`+${perHit}×8 пад.`);
        out.notes.push(`Сянь Юнь (+${perHit}×8 пад., +6% КШ)`);
      }
      break;
    }
    case 10000063: {
      // Shenhe
      if (carryEl === 'Cryo' && !ctx.isPhysical) {
        const eLv = readSupportTalent(support, 1, 10);
        const qLv = readSupportTalent(support, 2, 10);
        const quillRatio = 0.822 * talentMultiplier(eLv);
        const quills = cons >= 6 ? 16 : cons >= 1 ? 12 : 10;
        const flatTotal = Math.round(Math.max(0, support.stats.atk) * quillRatio * quills);
        const shred = Math.round(clamp(5 + qLv, 6, 15));
        out.flatDmgPerRot += flatTotal;
        out.resShred += shred;
        out.dmgPct += 15;
        tags.push(`-${shred}% рез., перья`);
        out.notes.push(`Шэнь Хэ (+15% урона, -${shred}% рез., ${quills} перьев)`);
        if (cons >= 2) {
          out.critDmg += 15;
          tags.push('+15% КУ');
          out.notes.push('Шэнь Хэ C2 (+15% КУ)');
        }
      }
      break;
    }
    case 10000076: {
      // Faruzan
      if (carryEl === 'Anemo') {
        const qLv = readSupportTalent(support, 2, 10);
        const dmg = r1(32.4 * talentMultiplier(qLv));
        out.resShred += 30;
        out.dmgPct += dmg;
        out.flatDmgPerRot += Math.round(Math.max(0, support.stats.baseAtk) * 0.32 * 5);
        tags.push(`+${dmg}% ур., -30% рез.`);
        out.notes.push(`Фарузан (+${dmg}% урона, -30% рез.)`);
        if (cons >= 6) {
          out.critDmg += 40;
          tags.push('+40% КУ');
          out.notes.push('Фарузан C6 (+40% КУ)');
        }
      }
      break;
    }
    case 10000056: {
      // Kujou Sara
      const eLv = readSupportTalent(support, 1, 10);
      const flatAtk = Math.round(Math.max(0, support.stats.baseAtk) * 0.773 * talentMultiplier(eLv));
      if (flatAtk > 0) {
        out.flatAtk += flatAtk;
        tags.push(`+${flatAtk} АТК`);
        out.notes.push(`Сара (+${flatAtk} АТК)`);
      }
      if (cons >= 6 && carryEl === 'Electro') {
        out.critDmg += 60;
        tags.push('+60% КУ');
        out.notes.push('Сара C6 (+60% КУ)');
      }
      break;
    }
    case 10000055: {
      // Gorou
      const geoCount = countEl('Geo');
      if (carryEl === 'Geo' || carry.scaling === 'def') {
        const eLv = readSupportTalent(support, 1, 10);
        const flatDef = Math.round(371 * talentMultiplier(eLv));
        out.flatDef += flatDef;
        out.defPct += 25;
        tags.push(`+${flatDef} и +25% ЗАЩ`);
        out.notes.push(`Горо (+${flatDef} ЗАЩ, +25% ЗАЩ)`);
        if (geoCount >= 3 && carryEl === 'Geo') {
          out.dmgPct += 15;
          tags.push('+15% Гео');
          out.notes.push('Горо (+15% Гео)');
        }
        if (cons >= 6 && carryEl === 'Geo') {
          const cd = geoCount >= 3 ? 40 : geoCount === 2 ? 20 : 10;
          out.critDmg += cd;
          tags.push(`+${cd}% КУ`);
          out.notes.push(`Горо C6 (+${cd}% КУ)`);
        }
      }
      break;
    }
    case 10000090: {
      // Chevreuse
      const pyroCount = countEl('Pyro');
      const electroCount = countEl('Electro');
      const pureOverload = pyroCount >= 1 && electroCount >= 1 && pyroCount + electroCount === squad.length;
      if (pureOverload && (carryEl === 'Pyro' || carryEl === 'Electro') && !ctx.isPhysical) {
        const atkPct = Math.min(40, Math.floor(Math.max(0, support.stats.hp) / 1000));
        out.resShred += 40;
        out.atkPct += atkPct;
        tags.push(`-40% рез., +${atkPct}% АТК`);
        out.notes.push(`Шеврёз (-40% рез., +${atkPct}% АТК)`);
        if (cons >= 6) {
          out.dmgPct += 40;
          tags.push('+40% ур.');
          out.notes.push('Шеврёз C6 (+40% урона ср.)');
        }
      }
      break;
    }
    case 10000110: {
      // Iansan
      const qLv = readSupportTalent(support, 2, 10);
      const cap = qLv >= 13 ? 810 : 690;
      const flatAtk = Math.round(Math.min(cap, Math.max(0, support.stats.atk) * 0.27 * talentMultiplier(qLv)));
      if (flatAtk > 0) {
        out.flatAtk += flatAtk;
        tags.push(`+${flatAtk} АТК`);
        out.notes.push(`Иансан (+${flatAtk} АТК)`);
      }
      if (cons >= 2) {
        out.atkPct += 30;
        tags.push('+30% АТК');
        out.notes.push('Иансан C2 (+30% АТК)');
      }
      if (cons >= 6) {
        out.dmgPct += 25;
        tags.push('+25% ур.');
        out.notes.push('Иансан C6 (+25% урона)');
      }
      break;
    }
    case 10000060: {
      // Yelan
      out.dmgPct += 32;
      tags.push('+32% ур.');
      out.notes.push('Е Лань (+32% урона ср.)');
      if (cons >= 4) {
        out.hpPct += 20;
        tags.push('+20% HP');
        out.notes.push('Е Лань C4 (+20% HP ср.)');
      }
      break;
    }
    case 10000025: {
      // Xingqiu
      if (cons >= 2 && carryEl === 'Hydro') {
        out.resShred += 15;
        tags.push('-15% Гидро');
        out.notes.push('Син Цю C2 (-15% Гидро рез.)');
      }
      break;
    }
    case 10000043: {
      // Sucrose
      const emShare = Math.round((isPech ? 50 : 0) + Math.max(0, support.stats.em) * 0.2);
      if (emShare > 0) {
        out.em += emShare;
        tags.push(`+${emShare} МС`);
        out.notes.push(`Сахароза (+${emShare} МС)`);
      }
      if (cons >= 6 && isPech) {
        out.dmgPct += 14;
        tags.push('+14% ур.');
        out.notes.push('Сахароза C6 (+14% урона ср.)');
      }
      break;
    }
    case 10000041: {
      // Mona
      const qLv = readSupportTalent(support, 2, 10);
      const omen = Math.round(60 * talentMultiplier(qLv) * (ctx.isFreeze ? 0.56 : 0.46));
      out.dmgPct += omen;
      tags.push(`+${omen}% ур.`);
      out.notes.push(`Мона (+${omen}% урона ср.)`);
      if (cons >= 1 && (ctx.reactionKind === 'vape15' || ctx.reactionKind === 'vape20' || ctx.reactionKind === 'lunar-charged')) {
        out.reactBonus += 15;
        tags.push('+15% реакц.');
      }
      if (cons >= 4) {
        out.critRate += 15;
        tags.push('+15% КШ');
        out.notes.push('Мона C4 (+15% КШ)');
      }
      break;
    }
    case 10000039: {
      // Diona
      if (cons >= 6 && (carry.scaling === 'em' || ctx.reactionKind !== undefined || ctx.isBurning)) {
        out.em += 200;
        tags.push('+200 МС');
        out.notes.push('Диона C6 (+200 МС)');
      }
      break;
    }
    case 10000045: {
      // Rosaria
      const crShare = r1(Math.min(15, Math.max(0, support.stats.critRate) * 0.15));
      if (crShare > 0) {
        out.critRate += crShare;
        tags.push(`+${crShare}% КШ`);
        out.notes.push(`Розария (+${crShare}% КШ)`);
      }
      if (cons >= 6 && ctx.isPhysical) {
        out.resShred += 20;
        tags.push('-20% физ.');
        out.notes.push('Розария C6 (-20% физ. рез.)');
      }
      break;
    }
    case 10000125: {
      // Columbina
      const isLunar =
        ctx.reactionKind === 'lunar-charged' ||
        ctx.reactionKind === 'lunar-bloom' ||
        ctx.reactionKind === 'lunar';
      const dmg = cons >= 2 ? 32 : 20;
      out.dmgPct += dmg;
      if (isLunar) {
        const lunarBonus = Math.round(Math.min(36, (Math.max(0, support.stats.hp) / 1000) * 0.9)) + (cons >= 2 ? 15 : 0);
        out.reactBonus += lunarBonus;
        tags.push(`+${lunarBonus}% лун.`);
        out.notes.push(`Коломбина (+${dmg}% урона, +${lunarBonus}% лун.)`);
      } else {
        tags.push(`+${dmg}% ур.`);
        out.notes.push(`Коломбина (+${dmg}% урона)`);
      }
      break;
    }
    case 10000119: {
      // Lauma
      if ((carryEl === 'Dendro' || carryEl === 'Hydro') && !ctx.isPhysical) {
        out.resShred += 25;
        tags.push('-25% рез.');
        out.notes.push('Лаума (-25% рез.)');
      }
      if (carryEl === 'Dendro' || ctx.reactionKind === 'lunar-bloom') {
        const emShare = Math.round(Math.min(160, Math.max(0, support.stats.em) * 0.16));
        const bonus = cons >= 2 ? 45 : 25;
        out.em += emShare;
        out.reactBonus += bonus;
        tags.push(`+${bonus}% лун.`);
        out.notes.push(`Лаума (+${emShare} МС, +${bonus}% лун. бут.)`);
        if (cons >= 2 && ctx.reactionKind === 'lunar-bloom') {
          out.critRate += 10;
          tags.push('+10% КШ');
        }
      }
      break;
    }
    case 10000116: {
      // Ineffa
      const emShare = Math.round(Math.min(160, Math.max(0, support.stats.atk) * 0.06));
      if (emShare > 0) {
        out.em += emShare;
        tags.push(`+${emShare} МС`);
      }
      if (ctx.reactionKind === 'lunar-charged' || ctx.reactionKind === 'lunar') {
        const bonus = cons >= 1 ? 40 : 22;
        out.reactBonus += bonus;
        tags.push(`+${bonus}% лун.`);
        out.notes.push(`Инеффа (+${emShare} МС, +${bonus}% лун. зар.)`);
      } else if (emShare > 0) {
        out.notes.push(`Инеффа (+${emShare} МС)`);
      }
      if (cons >= 2 && isPech) {
        out.resShred += 15;
        tags.push('-15% рез.');
        out.notes.push('Инеффа C2 (-15% рез.)');
      }
      break;
    }
    case 10000123: {
      // Durin
      if (!ctx.isPhysical && carryEl !== 'Hydro' && carryEl !== 'Cryo') {
        out.resShred += 20;
        tags.push('-20% рез.');
        out.notes.push('Дурин (-20% рез.)');
      }
      out.atkPct += 20;
      tags.push('+20% АТК');
      out.notes.push('Дурин (+20% АТК)');
      if (cons >= 2) {
        out.dmgPct += 25;
        tags.push('+25% ур.');
        out.notes.push('Дурин C2 (+25% урона)');
      }
      break;
    }
    case 10000121: {
      // Aino
      const emBuff = cons >= 1 ? 120 : 80;
      out.em += emBuff;
      tags.push(`+${emBuff} МС`);
      out.notes.push(`Айно (+${emBuff} МС)`);
      if (
        cons >= 6 &&
        (ctx.reactionKind === 'lunar-charged' ||
          ctx.reactionKind === 'lunar-bloom' ||
          ctx.reactionKind === 'lunar')
      ) {
        out.reactBonus += 25;
        tags.push('+25% лун.');
        out.notes.push('Айно C6 (+25% лун.)');
      }
      break;
    }
    case 10000082: {
      // Baizhu
      const hpK = Math.max(0, support.stats.hp) / 1000;
      if (ctx.reactionKind === 'aggravate' || ctx.reactionKind === 'spread') {
        const bonus = Math.round(Math.min(40, hpK * 0.8));
        if (bonus > 0) {
          out.reactBonus += bonus;
          tags.push(`+${bonus}% стим.`);
          out.notes.push(`Бай Чжу (+${bonus}% стимул.)`);
        }
      } else if (ctx.reactionKind === 'lunar-bloom' || ctx.isBurning) {
        const bonus = Math.round(Math.min(50, hpK));
        if (bonus > 0) {
          out.reactBonus += bonus;
          tags.push(`+${bonus}% реакц.`);
          out.notes.push(`Бай Чжу (+${bonus}% реакц.)`);
        }
      }
      break;
    }
    case 10000105: {
      // Ororon
      if (cons >= 6) {
        out.atkPct += 30;
        tags.push('+30% АТК');
        out.notes.push('Оророн C6 (+30% АТК)');
      }
      break;
    }
    case 10000131: {
      // Nicole (Pyro shield / ATK / C2 shred / C6 def ignore)
      const baseELv = readSupportTalent(support, 1, 10);
      const eLv = clamp(baseELv + (cons >= 3 && (support.talents[1]?.extra ?? 0) === 0 ? 3 : 0), 1, 15);
      const ratio =
        eLv >= 13
          ? 0.177
          : eLv >= 12
            ? 0.168
            : eLv >= 11
              ? 0.159
              : eLv >= 10
                ? 0.15
                : eLv >= 9
                  ? 0.1425
                  : 0.15 * talentMultiplier(eLv);
      const cap = ratio * 4000;
      const graceAtk = Math.min(cap, Math.max(0, support.stats.atk) * ratio);
      const p1Atk = support.level >= 20 ? 300 : 0;
      const c2Atk = cons >= 2 ? 300 : 0;
      const totalFlat = Math.round(graceAtk + p1Atk + c2Atk);
      if (totalFlat > 0) {
        out.flatAtk += totalFlat;
        const label = `Николь (+${totalFlat} АТК)`;
        tags.push(label);
        out.notes.push(label);
      }
      if (cons >= 1 && !ctx.isPhysical) {
        out.flatDmgPerRot += Math.round(Math.max(0, carry.stats.atk) * 15);
        tags.push('C1 коорд.');
        out.notes.push('Николь C1 (коорд. атаки)');
      }
      if (cons >= 2 && !ctx.isPhysical) {
        out.resShred += 25;
        tags.push('-25% рез.');
        out.notes.push('Николь C2 (-25% рез.)');
      }
      if (cons >= 4) {
        out.flatDmgPerRot += Math.round(Math.max(0, support.stats.atk) * 5.6);
        tags.push('C4 +ур.');
        out.notes.push('Николь C4 (+70% АТК × 8)');
      }
      if (cons >= 6) {
        out.defIgnore += 40;
        tags.push('C6 -40% игн. ЗАЩ');
        out.notes.push('Николь C6 (игнор 40% ЗАЩ)');
      }
      break;
    }
    default:
      break;
  }

  applySupportWeaponBuff(support, carry, ctx, out, tags, usedSetKeys);
  const setKeyUsed = applySupportArtifactSet(support, carry, ctx, out, tags, usedSetKeys);
  return { buffs: out, tags, setKeyUsed };
}

function computeResonanceBuffs(
  squad: readonly GenshinCharacterBuild[],
  carryEl: GenshinElementKey,
  isPhysical: boolean,
): ResolvedBuffBundle {
  const out = createEmptyBuffs();
  const counts = new Map<GenshinElementKey, number>();
  for (const member of squad) {
    counts.set(member.element.key, (counts.get(member.element.key) ?? 0) + 1);
  }
  if ((counts.get('Pyro') ?? 0) >= 2) {
    out.atkPct += 25;
    out.notes.push('2× Пиро (+25% АТК)');
  }
  if ((counts.get('Hydro') ?? 0) >= 2) {
    out.hpPct += 25;
    out.notes.push('2× Гидро (+25% HP)');
  }
  if ((counts.get('Cryo') ?? 0) >= 2) {
    out.critRate += 15;
    out.notes.push('2× Крио (+15% КШ)');
  }
  if ((counts.get('Geo') ?? 0) >= 2) {
    out.dmgPct += 15;
    if (carryEl === 'Geo' && !isPhysical) {
      out.resShred += 20;
      out.notes.push('2× Гео (+15% урона, -20% рез.)');
    } else {
      out.notes.push('2× Гео (+15% урона)');
    }
  }
  if ((counts.get('Dendro') ?? 0) >= 2) {
    out.em += 80;
    out.notes.push('2× Дендро (+80 МС)');
  }
  return out;
}

function resolveAccountReactionScale(
  profile: HeroDpsProfile,
  carryEl: GenshinElementKey,
  squad: readonly GenshinCharacterBuild[],
): { scale: number; isFreeze: boolean; isBurning: boolean; isSuperconduct: boolean } {
  const elements = new Set<GenshinElementKey>();
  let hasOtherLunar = false;
  for (const member of squad) {
    elements.add(member.element.key);
    if (member.avatarId !== profile.avatarId && NOD_KRAI_LUNAR_IDS.has(member.avatarId)) {
      hasOtherLunar = true;
    }
  }
  const hasPyro = elements.has('Pyro');
  const hasHydro = elements.has('Hydro');
  const hasCryo = elements.has('Cryo');
  const hasElectro = elements.has('Electro');
  const hasDendro = elements.has('Dendro');

  const isFreeze = Boolean(profile.isFreeze) && hasHydro && hasCryo;
  const isBurning = Boolean(profile.isBurning) && hasPyro && hasDendro;
  const isSuperconduct = Boolean(profile.isPhysical) && hasCryo && hasElectro;

  if (!profile.reaction) {
    return { scale: 0, isFreeze, isBurning, isSuperconduct };
  }
  if (profile.isChasca) {
    let pechDistinct = 0;
    for (const el of PECH_ELEMENTS) {
      if (elements.has(el)) pechDistinct += 1;
    }
    if (hasPyro && hasHydro) return { scale: 1, isFreeze, isBurning, isSuperconduct };
    if (pechDistinct >= 2) return { scale: 0.5, isFreeze, isBurning, isSuperconduct };
    return { scale: 0, isFreeze, isBurning, isSuperconduct };
  }

  switch (profile.reaction.kind) {
    case 'vape15':
    case 'vape20':
      return {
        scale: (carryEl === 'Pyro' && hasHydro) || (carryEl === 'Hydro' && hasPyro) ? 1 : 0,
        isFreeze,
        isBurning,
        isSuperconduct,
      };
    case 'melt15':
    case 'melt20':
      return {
        scale: (carryEl === 'Pyro' && hasCryo) || (carryEl === 'Cryo' && hasPyro) ? 1 : 0,
        isFreeze,
        isBurning,
        isSuperconduct,
      };
    case 'aggravate':
    case 'spread':
      return {
        scale: hasElectro && hasDendro ? 1 : 0,
        isFreeze,
        isBurning,
        isSuperconduct,
      };
    case 'lunar-charged':
      return {
        scale: hasHydro && hasElectro ? 1 : 0,
        isFreeze,
        isBurning,
        isSuperconduct,
      };
    case 'lunar-bloom':
      return {
        scale: hasHydro && hasDendro ? 1 : 0,
        isFreeze,
        isBurning,
        isSuperconduct,
      };
    case 'lunar':
      return {
        scale: hasElectro || hasDendro || hasOtherLunar ? 1 : 0,
        isFreeze,
        isBurning,
        isSuperconduct,
      };
  }
}

interface CalcRunOptions {
  normalizeC0: boolean;
  exactConsTalents?: boolean;
  teamBuffs: ResolvedBuffBundle;
  extraBuffs?: BuffBundle;
  teamLabel: string;
  teammates: DpsTeammateNote[];
  reactionScale: number;
  isFreeze: boolean;
  isBurning: boolean;
  enemyLevel?: number;
  baseRes?: number;
  rotSec?: number;
  overrideTalentLevel?: number;
}

interface DetailedCalcResult {
  breakdown: DpsCalcBreakdown;
  multipliers: CustomSquadMultipliers;
}

function r3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function computeRotationDetailed(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  opts: CalcRunOptions,
): DetailedCalcResult {
  const charLevel = opts.normalizeC0 ? DEFAULT_ENEMY_LEVEL : Math.max(1, carry.level);
  const cons = opts.normalizeC0 ? 0 : clamp(carry.constellationsUnlocked, 0, 6);
  const enemyLevel = opts.enemyLevel ?? DEFAULT_ENEMY_LEVEL;
  const baseRes = opts.baseRes ?? DEFAULT_BASE_RES;
  const rotSec = opts.rotSec ?? profile.rotSec;

  const totalBuffs = createEmptyBuffs();
  mergeBuffs(totalBuffs, profile.selfBuffs);
  mergeBuffs(totalBuffs, opts.teamBuffs);
  mergeBuffs(totalBuffs, opts.extraBuffs);

  const activeConstellations: string[] = [];
  const consTalentBonus: [number, number, number] = [0, 0, 0];
  for (const step of CONSTELLATION_STEPS) {
    if (step > cons) break;
    const effect = profile.cEffects[step];
    if (!effect) continue;
    activeConstellations.push(effect.label);
    mergeBuffs(totalBuffs, effect);
    if (effect.talentBoost !== undefined && effect.talentSlot !== undefined) {
      consTalentBonus[effect.talentSlot] = Math.max(consTalentBonus[effect.talentSlot], effect.talentBoost);
    }
  }

  const hasHpDrain = Boolean(profile.hasHpDrain || totalBuffs.grantsHpDrain);
  const isFreeze = opts.isFreeze || totalBuffs.grantsFreeze;
  const isBurning = opts.isBurning || totalBuffs.grantsBurning;

  const setBuffs = detectConditionalSetBuffs(carry.sets, {
    hasHpDrain,
    isFreeze,
    er: carry.stats.er,
    burstShare: profile.burstShare,
    hasBondOfLife: Boolean(profile.hasBondOfLife),
    isPlunge: Boolean(profile.isPlunge),
    isBurning,
    isNatlan: NATLAN_AVATAR_IDS.has(carry.avatarId),
    isHexerei: HEXEREI_AVATAR_IDS.has(carry.avatarId),
    isPhysical: Boolean(profile.isPhysical),
    elementKey: carry.element.key,
    ...(profile.reaction ? { reactionKind: profile.reaction.kind } : {}),
  });
  mergeBuffs(totalBuffs, setBuffs);

  let talentScale = 1;
  if (!opts.normalizeC0 && opts.overrideTalentLevel !== undefined) {
    talentScale = talentMultiplier(opts.overrideTalentLevel);
  } else if (!opts.normalizeC0 && carry.talents.length > 0) {
    let weighted = 0;
    let weightSum = 0;
    const slots: readonly (0 | 1 | 2)[] = [0, 1, 2];
    for (const slot of slots) {
      const w = profile.talentWeights[slot];
      if (w <= 0) continue;
      const t = carry.talents[slot];
      const bonus = opts.exactConsTalents ? consTalentBonus[slot] : Math.max(t?.extra ?? 0, consTalentBonus[slot]);
      const lv = t ? t.base + bonus : 1;
      weighted += w * talentMultiplier(lv);
      weightSum += w;
    }
    talentScale = weightSum > 0 ? weighted / weightSum : 1;
  }

  const baseHp = Math.max(0, carry.stats.baseHp);
  const baseAtk = Math.max(0, carry.stats.baseAtk);
  const baseDef = Math.max(0, carry.stats.baseDef);

  const effHp = Math.max(0, carry.stats.hp) + baseHp * (totalBuffs.hpPct / 100) + totalBuffs.flatHp;
  const huTaoBonus =
    profile.hpToFlatAtkRatio !== undefined
      ? Math.min(baseAtk * 4, effHp * profile.hpToFlatAtkRatio)
      : 0;
  const effAtk =
    Math.max(0, carry.stats.atk) + baseAtk * (totalBuffs.atkPct / 100) + totalBuffs.flatAtk + huTaoBonus;
  const effDef = Math.max(0, carry.stats.def) + baseDef * (totalBuffs.defPct / 100) + totalBuffs.flatDef;
  const effEm = Math.max(0, carry.stats.em) + totalBuffs.em;

  const isHybridEm = profile.emMv !== undefined && profile.emMv > 0;
  const primaryStatValue =
    profile.scaling === 'hp'
      ? effHp
      : profile.scaling === 'def'
        ? effDef
        : profile.scaling === 'em'
          ? effEm
          : effAtk;
  const baseRotDmg = isHybridEm
    ? (effAtk * profile.totalMv + effEm * (profile.emMv ?? 0)) * talentScale
    : primaryStatValue * profile.totalMv * talentScale;

  let ampOrLunarMult = 1;
  let quickenFlatTotal = 0;
  if (profile.reaction && opts.reactionScale > 0) {
    const { kind, share = 0, hits = 0 } = profile.reaction;
    if (kind === 'vape15' || kind === 'vape20' || kind === 'melt15' || kind === 'melt20') {
      const effShare = clamp(share * opts.reactionScale, 0, 1);
      const amp = calcAmpMultiplier(kind, effEm, totalBuffs.reactBonus);
      ampOrLunarMult = 1 - effShare + effShare * amp;
    } else if (kind === 'aggravate' || kind === 'spread') {
      const effHits = Math.max(0, hits * opts.reactionScale);
      quickenFlatTotal = effHits * calcQuickenFlat(charLevel, kind, effEm, totalBuffs.reactBonus);
    } else {
      const effShare = clamp(share * opts.reactionScale, 0, 1);
      ampOrLunarMult = calcLunarMultiplier(effEm, effShare, totalBuffs.reactBonus);
    }
  }

  const effectiveCrRaw = r1(carry.stats.critRate + totalBuffs.critRate);
  const effectiveCrClamped = clamp(carry.stats.critRate + totalBuffs.critRate, 0, 100);
  const effectiveCd = Math.max(0, carry.stats.critDmg + totalBuffs.critDmg);
  const critMult = 1 + (effectiveCrClamped / 100) * (effectiveCd / 100);
  const dmgBonusPct = Math.max(0, carry.stats.dmgBonus) + totalBuffs.dmgPct;
  const dmgMult = Math.max(0.1, 1 + dmgBonusPct / 100);
  const defMult = calcDefMultiplier(charLevel, enemyLevel, totalBuffs.defShred, totalBuffs.defIgnore);
  const resMult = calcResMultiplier(baseRes, totalBuffs.resShred);

  const rawRotDmg =
    (baseRotDmg + quickenFlatTotal + totalBuffs.flatDmgPerRot) *
    ampOrLunarMult *
    dmgMult *
    critMult *
    defMult *
    resMult *
    totalBuffs.finalMult;

  const rotationDmg = Number.isFinite(rawRotDmg) && rawRotDmg > 0 ? Math.round(rawRotDmg) : 0;
  const dps = Math.round(rotationDmg / rotSec);

  const reactionMult =
    quickenFlatTotal > 0 && baseRotDmg > 0
      ? (baseRotDmg + quickenFlatTotal) / baseRotDmg
      : ampOrLunarMult;

  const breakdown: DpsCalcBreakdown = {
    dps,
    rotationDmg,
    rotSec: r1(rotSec),
    effectiveCr: r1(effectiveCrClamped),
    effectiveCd: r1(effectiveCd),
    teamLabel: opts.teamLabel,
    teammates: opts.teammates,
    buffs: Array.from(new Set(totalBuffs.notes)),
    activeConstellations,
  };

  const multipliers: CustomSquadMultipliers = {
    scalingLabel: isHybridEm ? 'АТК + МС' : SCALING_LABELS[profile.scaling],
    effectiveBaseStat: Math.round(primaryStatValue),
    effectiveCrRaw,
    effectiveCrClamped: r1(effectiveCrClamped),
    crOvercap: Math.max(0, r1(effectiveCrRaw - 100)),
    effectiveCd: r1(effectiveCd),
    critMult: r3(critMult),
    dmgBonusPct: r1(dmgBonusPct),
    reactionMult: r3(reactionMult),
    reactionLabel:
      profile.reaction && opts.reactionScale === 0
        ? `${profile.reactionLabel} (нет апплик.)`
        : profile.reactionLabel,
    defMult: r3(defMult),
    resMult: r3(resMult),
    totalMotionPct: Math.round((profile.totalMv + (profile.emMv ?? 0)) * talentScale * 100),
    rotSec: r1(rotSec),
  };

  return { breakdown, multipliers };
}

function buildReactionEnablerTag(
  member: GenshinCharacterBuild,
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
): string | null {
  const mEl = member.element.key;
  const cEl = carry.element.key;
  if (profile.isPhysical && mEl === 'Electro') return 'Сверхпроводник';
  if (profile.isFreeze && ((cEl === 'Cryo' && mEl === 'Hydro') || (cEl === 'Hydro' && mEl === 'Cryo'))) {
    return 'Заморозка';
  }
  if (profile.isBurning && ((cEl === 'Dendro' && mEl === 'Pyro') || (cEl === 'Pyro' && mEl === 'Dendro'))) {
    return 'Горение';
  }
  if (!profile.reaction) return null;
  const kind = profile.reaction.kind;
  if ((kind === 'vape15' || kind === 'vape20') && ((cEl === 'Pyro' && mEl === 'Hydro') || (cEl === 'Hydro' && mEl === 'Pyro'))) {
    return 'статус для Пара';
  }
  if ((kind === 'melt15' || kind === 'melt20') && ((cEl === 'Pyro' && mEl === 'Cryo') || (cEl === 'Cryo' && mEl === 'Pyro'))) {
    return 'статус для Таяния';
  }
  if ((kind === 'aggravate' || kind === 'spread') && ((cEl === 'Electro' && mEl === 'Dendro') || (cEl === 'Dendro' && mEl === 'Electro'))) {
    return 'Стимуляция';
  }
  if (kind === 'lunar-charged' && ((cEl === 'Electro' && mEl === 'Hydro') || (cEl === 'Hydro' && mEl === 'Electro'))) {
    return 'Лунный заряд';
  }
  if (kind === 'lunar-bloom' && ((cEl === 'Dendro' && mEl === 'Hydro') || (cEl === 'Hydro' && mEl === 'Dendro'))) {
    return 'Лунная бут.';
  }
  if (kind === 'lunar' && (mEl === 'Electro' || mEl === 'Dendro' || NOD_KRAI_LUNAR_IDS.has(member.avatarId))) {
    return 'Лунные реакц.';
  }
  return null;
}

interface SquadEvalExtra {
  normalizeC0?: boolean;
  exactConsTalents?: boolean;
  extraBuffs?: BuffBundle;
  enemyLevel?: number;
  baseRes?: number;
  rotSec?: number;
  overrideTalentLevel?: number;
  emptyTeamLabel?: string;
  sourceByAvatarId?: ReadonlyMap<number, 'account' | 'f2p' | 'benchmark'>;
}

function fracturedHaloRefinement(member: GenshinCharacterBuild): number {
  if (
    !SHIELDER_AVATAR_IDS.has(member.avatarId) ||
    !member.weapon?.name ||
    !hasAnyPattern(normalizeName(member.weapon.name), FRACTURED_HALO_PATTERNS)
  ) {
    return 0;
  }
  return Math.round(clamp(member.weapon.refinement, 1, 5));
}

function evaluateSquadDetailed(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  picked: readonly GenshinCharacterBuild[],
  extra: SquadEvalExtra = {},
): DetailedCalcResult & { resonances: string[] } {
  const squad: GenshinCharacterBuild[] = [carry, ...picked];
  const reactState = resolveAccountReactionScale(profile, carry.element.key, squad);
  const resonanceBuffs = computeResonanceBuffs(squad, carry.element.key, Boolean(profile.isPhysical));
  const resonances = [...resonanceBuffs.notes];
  const teamBuffs = createEmptyBuffs();
  mergeBuffs(teamBuffs, resonanceBuffs);

  if (reactState.isSuperconduct) {
    teamBuffs.resShred += 40;
    teamBuffs.notes.push('Сверхпроводник (-40% физ. рез.)');
  }

  // Натланцы (4× Свиток +40%) и старшее пробуждение Ореола оцениваются первыми.
  const ordered = [...picked].sort((a, b) => {
    const aNat = NATLAN_AVATAR_IDS.has(a.avatarId) ? 1 : 0;
    const bNat = NATLAN_AVATAR_IDS.has(b.avatarId) ? 1 : 0;
    if (bNat !== aNat) return bNat - aNat;
    const haloDiff = fracturedHaloRefinement(b) - fracturedHaloRefinement(a);
    if (haloDiff !== 0) return haloDiff;
    return a.avatarId - b.avatarId;
  });

  const supportCtx: SupportEvalContext = {
    isPlunge: Boolean(profile.isPlunge),
    isFreeze: reactState.isFreeze,
    isBurning: reactState.isBurning,
    isPhysical: Boolean(profile.isPhysical),
    squad,
    ...(profile.reaction ? { reactionKind: profile.reaction.kind } : {}),
  };

  const usedSetKeys = new Set<string>();
  const teammates: DpsTeammateNote[] = [];

  for (const mate of ordered) {
    const contrib = evaluateSupportForCarry(mate, carry, supportCtx, usedSetKeys);
    mergeBuffs(teamBuffs, contrib.buffs);
    const parts = [`C${clamp(mate.constellationsUnlocked, 0, 6)}`, ...contrib.tags];
    if (contrib.tags.length === 0) {
      const enabler = buildReactionEnablerTag(mate, carry, profile);
      parts.push(enabler ?? `резонанс ${mate.element.label}`);
    }
    const source = extra.sourceByAvatarId?.get(mate.avatarId);
    teammates.push({
      avatarId: mate.avatarId,
      name: mate.name,
      cons: clamp(mate.constellationsUnlocked, 0, 6),
      elementColor: mate.element.color,
      iconUrl: mate.iconUrl,
      summary: parts.slice(0, 3).join(' · '),
      ...(source ? { source } : {}),
    });
  }

  if (profile.reaction && reactState.scale === 0 && picked.length > 0) {
    teamBuffs.notes.push(`Нет аппликатора (${profile.reactionLabel})`);
  }

  const result = computeRotationDetailed(carry, profile, {
    normalizeC0: Boolean(extra.normalizeC0),
    ...(extra.exactConsTalents ? { exactConsTalents: true } : {}),
    teamBuffs,
    teamLabel:
      teammates.length > 0
        ? teammates.map((m) => m.name).join(' · ')
        : (extra.emptyTeamLabel ?? 'Соло (нет саппортов на витрине)'),
    teammates,
    reactionScale: reactState.scale,
    isFreeze: reactState.isFreeze,
    isBurning: reactState.isBurning,
    ...(extra.extraBuffs ? { extraBuffs: extra.extraBuffs } : {}),
    ...(extra.enemyLevel !== undefined ? { enemyLevel: extra.enemyLevel } : {}),
    ...(extra.baseRes !== undefined ? { baseRes: extra.baseRes } : {}),
    ...(extra.rotSec !== undefined ? { rotSec: extra.rotSec } : {}),
    ...(extra.overrideTalentLevel !== undefined ? { overrideTalentLevel: extra.overrideTalentLevel } : {}),
  });

  return { ...result, resonances };
}

type CandidateSource = 'account' | 'f2p' | 'benchmark';

interface TaggedCandidate {
  build: GenshinCharacterBuild;
  source: CandidateSource;
}

function getRequiredPartnerElements(
  profile: HeroDpsProfile,
  carryEl: GenshinElementKey,
): GenshinElementKey[] {
  const required = new Set<GenshinElementKey>();
  if (profile.isPhysical) {
    if (carryEl === 'Cryo') required.add('Electro');
    else if (carryEl === 'Electro') required.add('Cryo');
    else {
      required.add('Cryo');
      required.add('Electro');
    }
  }
  if (profile.isFreeze) {
    if (carryEl === 'Cryo') required.add('Hydro');
    else if (carryEl === 'Hydro') required.add('Cryo');
  }
  if (profile.isBurning) {
    if (carryEl === 'Dendro') required.add('Pyro');
    else if (carryEl === 'Pyro') required.add('Dendro');
  }
  if (profile.isChasca) {
    required.add('Pyro');
    required.add('Hydro');
    required.add('Cryo');
    required.add('Electro');
  } else if (profile.reaction) {
    switch (profile.reaction.kind) {
      case 'vape15':
      case 'vape20':
        if (carryEl === 'Pyro') required.add('Hydro');
        else if (carryEl === 'Hydro') required.add('Pyro');
        break;
      case 'melt15':
      case 'melt20':
        if (carryEl === 'Pyro') required.add('Cryo');
        else if (carryEl === 'Cryo') required.add('Pyro');
        break;
      case 'aggravate':
      case 'spread':
        if (carryEl === 'Electro') required.add('Dendro');
        else if (carryEl === 'Dendro') required.add('Electro');
        break;
      case 'lunar-charged':
        if (carryEl === 'Electro') required.add('Hydro');
        else if (carryEl === 'Hydro') required.add('Electro');
        break;
      case 'lunar-bloom':
        if (carryEl === 'Dendro') required.add('Hydro');
        else if (carryEl === 'Hydro') required.add('Dendro');
        break;
      case 'lunar':
        required.add('Electro');
        required.add('Dendro');
        break;
    }
  }
  return Array.from(required);
}

function evaluateTaggedCombo(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  combo: readonly TaggedCandidate[],
  baseExtra: SquadEvalExtra,
): DpsCalcBreakdown {
  const sourceByAvatarId = new Map<number, CandidateSource>();
  const builds: GenshinCharacterBuild[] = [];
  for (const item of combo) {
    sourceByAvatarId.set(item.build.avatarId, item.source);
    builds.push(item.build);
  }
  return evaluateSquadDetailed(carry, profile, builds, { ...baseExtra, sourceByAvatarId }).breakdown;
}

function buildBenchmarkCandidatePool(carryAvatarId: number): TaggedCandidate[] {
  const f2pById = new Map<number, GenshinCharacterBuild>();
  for (const entry of F2P_SUPPORT_CATALOG) {
    f2pById.set(entry.avatarId, entry.build);
  }
  const seen = new Set<number>([carryAvatarId]);
  const pool: TaggedCandidate[] = [];

  for (const entry of BENCHMARK_SUPPORT_CATALOG) {
    if (seen.has(entry.avatarId)) continue;
    seen.add(entry.avatarId);
    const f2p = f2pById.get(entry.avatarId);
    let build = entry.build;
    if (f2p && entry.build.rarity === 4) {
      const mergedCons = Math.max(entry.build.constellationsUnlocked, f2p.constellationsUnlocked);
      const mergedTalents = entry.build.talents.map((t, idx) => {
        const ft = f2p.talents[idx];
        const total = Math.max(t.total, ft?.total ?? t.total);
        return { ...t, base: total, extra: 0, total, crowned: total >= 10 };
      });
      build = {
        ...entry.build,
        stats: {
          ...entry.build.stats,
          baseAtk: Math.max(entry.build.stats.baseAtk, f2p.stats.baseAtk),
          atk: Math.max(entry.build.stats.atk, f2p.stats.atk),
          hp: Math.max(entry.build.stats.hp, f2p.stats.hp),
          em: Math.max(entry.build.stats.em, f2p.stats.em),
        },
        constellationsUnlocked: mergedCons,
        constellations: entry.build.constellations.map((c, idx) => ({ ...c, unlocked: idx < mergedCons })),
        talents: mergedTalents,
      };
    }
    pool.push({ build, source: 'benchmark' });
  }

  for (const entry of F2P_SUPPORT_CATALOG) {
    if (seen.has(entry.avatarId)) continue;
    seen.add(entry.avatarId);
    pool.push({ build: entry.build, source: 'benchmark' });
  }

  return pool;
}

function pruneLargeCandidatePool(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  candidates: readonly TaggedCandidate[],
  baseExtra: SquadEvalExtra,
): readonly TaggedCandidate[] {
  if (candidates.length <= MAX_EXACT_CANDIDATES) return candidates;
  // Для реакционных керри добавляем в одиночный скоринг лучшего партнёра, чтобы EM/реакц.-бафферы (Инеффа, Нахида, Сахароза) не получали 0 при прунинге.
  const requiredElements = getRequiredPartnerElements(profile, carry.element.key);
  const soloScores = candidates.map((candidate) => ({
    candidate,
    solo: evaluateTaggedCombo(carry, profile, [candidate], baseExtra).dps,
  }));
  const partnerAnchor =
    requiredElements.length > 0
      ? [...soloScores]
          .filter((x) => requiredElements.includes(x.candidate.build.element.key) && x.candidate.build.avatarId !== carry.avatarId)
          .sort((a, b) => b.solo - a.solo || a.candidate.build.avatarId - b.candidate.build.avatarId)[0]?.candidate ?? null
      : null;
  const scored = soloScores
    .map(({ candidate, solo }) => {
      const paired =
        partnerAnchor && partnerAnchor.build.avatarId !== candidate.build.avatarId
          ? evaluateTaggedCombo(carry, profile, [candidate, partnerAnchor], baseExtra).dps
          : solo;
      return { candidate, dps: Math.max(solo, paired) };
    })
    .sort(
      (a, b) =>
        b.dps - a.dps ||
        (a.candidate.source === 'account' ? 0 : 1) - (b.candidate.source === 'account' ? 0 : 1) ||
        a.candidate.build.avatarId - b.candidate.build.avatarId,
    );

  const keyOf = (c: TaggedCandidate): string => `${c.source}:${c.build.avatarId}`;
  const selected = new Map<string, TaggedCandidate>();
  const perElement = new Map<GenshinElementKey, number>();

  const tryAdd = (c: TaggedCandidate): void => {
    const key = keyOf(c);
    if (selected.has(key) || selected.size >= MAX_EXACT_CANDIDATES) return;
    selected.set(key, c);
    perElement.set(c.build.element.key, (perElement.get(c.build.element.key) ?? 0) + 1);
  };

  for (const reqEl of requiredElements) {
    const matches = [...soloScores]
      .filter((item) => item.candidate.build.element.key === reqEl)
      .sort((a, b) => b.solo - a.solo || a.candidate.build.avatarId - b.candidate.build.avatarId)
      .slice(0, 3);
    for (const match of matches) tryAdd(match.candidate);
  }
  const rk = profile.reaction?.kind;
  if (rk === 'lunar' || rk === 'lunar-charged' || rk === 'lunar-bloom') {
    for (const item of scored.filter((x) => NOD_KRAI_LUNAR_IDS.has(x.candidate.build.avatarId)).slice(0, 3)) {
      tryAdd(item.candidate);
    }
  }

  for (const item of scored) {
    if (selected.size >= MAX_EXACT_CANDIDATES) break;
    const count = perElement.get(item.candidate.build.element.key) ?? 0;
    if (count < 3) tryAdd(item.candidate);
  }
  for (const item of scored) {
    if (selected.size >= MAX_EXACT_CANDIDATES) break;
    tryAdd(item.candidate);
  }
  return Array.from(selected.values());
}

function buildCandidatePool(
  carry: GenshinCharacterBuild,
  roster: readonly GenshinCharacterBuild[],
  mode: TeamPickMode,
): TaggedCandidate[] {
  const pool: TaggedCandidate[] = [];
  const rosterById = new Map<number, GenshinCharacterBuild>();
  if (mode !== 'f2p') {
    for (const member of roster) {
      if (member.avatarId === carry.avatarId) continue;
      const existing = rosterById.get(member.avatarId);
      if (!existing || member.level > existing.level) {
        rosterById.set(member.avatarId, member);
      }
    }
    for (const member of rosterById.values()) {
      pool.push({ build: member, source: 'account' });
    }
  }
  if (mode === 'f2p' || mode === 'hybrid') {
    for (const entry of F2P_SUPPORT_CATALOG) {
      if (entry.avatarId === carry.avatarId) continue;
      const owned = rosterById.get(entry.avatarId);
      if (mode === 'hybrid' && owned && owned.level >= BUILT_ROSTER_MIN_LEVEL) continue;
      pool.push({ build: entry.build, source: 'f2p' });
    }
  }
  return pool;
}

function isBetterTeamBreakdown(next: DpsCalcBreakdown, current: DpsCalcBreakdown): boolean {
  if (next.dps !== current.dps) return next.dps > current.dps;
  const accountCount = (b: DpsCalcBreakdown): number =>
    b.teammates.reduce((acc, m) => acc + (m.source === 'account' ? 1 : 0), 0);
  const accDiff = accountCount(next) - accountCount(current);
  if (accDiff !== 0) return accDiff > 0;
  return next.teammates.length > current.teammates.length;
}

function teamSignatureKey(breakdown: DpsCalcBreakdown): string {
  if (breakdown.teammates.length === 0) return '';
  return breakdown.teammates
    .map((m) => m.avatarId)
    .sort((a, b) => a - b)
    .join(',');
}

function pickBestFromPool(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  rawPool: readonly TaggedCandidate[],
  baseExtra: SquadEvalExtra,
): DpsCalcBreakdown {
  const candidates = pruneLargeCandidatePool(carry, profile, rawPool, baseExtra);
  let best = evaluateTaggedCombo(carry, profile, [], baseExtra);
  if (candidates.length === 0) return best;

  const maxSize = Math.min(MAX_TEAMMATES, candidates.length);
  const currentCombo: TaggedCandidate[] = [];
  const usedAvatarIds = new Set<number>();

  const search = (startIdx: number, targetSize: number): void => {
    if (currentCombo.length === targetSize) {
      const candidate = evaluateTaggedCombo(carry, profile, currentCombo, baseExtra);
      if (isBetterTeamBreakdown(candidate, best)) {
        best = candidate;
      }
      return;
    }
    const remainingNeeded = targetSize - currentCombo.length;
    for (let i = startIdx; i <= candidates.length - remainingNeeded; i += 1) {
      const item = candidates[i];
      if (!item || usedAvatarIds.has(item.build.avatarId)) continue;
      usedAvatarIds.add(item.build.avatarId);
      currentCombo.push(item);
      search(i + 1, targetSize);
      currentCombo.pop();
      usedAvatarIds.delete(item.build.avatarId);
    }
  };

  for (let size = 1; size <= maxSize; size += 1) {
    search(0, size);
  }
  return best;
}

function collectTopTeamBreakdowns(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  roster: readonly GenshinCharacterBuild[],
  mode: TeamPickMode,
  baseExtra: SquadEvalExtra,
  limit = 8,
): DpsCalcBreakdown[] {
  const rawPool = buildCandidatePool(carry, roster, mode);
  const candidates = pruneLargeCandidatePool(carry, profile, rawPool, baseExtra);
  const solo = evaluateTaggedCombo(carry, profile, [], baseExtra);
  if (candidates.length === 0) return [solo];

  const byKey = new Map<string, DpsCalcBreakdown>();
  const record = (candidate: DpsCalcBreakdown): void => {
    const key = teamSignatureKey(candidate);
    const existing = byKey.get(key);
    if (!existing || isBetterTeamBreakdown(candidate, existing)) {
      byKey.set(key, candidate);
    }
  };

  const maxSize = Math.min(MAX_TEAMMATES, candidates.length);
  const currentCombo: TaggedCandidate[] = [];
  const usedAvatarIds = new Set<number>();

  const search = (startIdx: number, targetSize: number): void => {
    if (currentCombo.length === targetSize) {
      record(evaluateTaggedCombo(carry, profile, currentCombo, baseExtra));
      return;
    }
    const remainingNeeded = targetSize - currentCombo.length;
    for (let i = startIdx; i <= candidates.length - remainingNeeded; i += 1) {
      const item = candidates[i];
      if (!item || usedAvatarIds.has(item.build.avatarId)) continue;
      usedAvatarIds.add(item.build.avatarId);
      currentCombo.push(item);
      search(i + 1, targetSize);
      currentCombo.pop();
      usedAvatarIds.delete(item.build.avatarId);
    }
  };

  for (let size = 1; size <= maxSize; size += 1) {
    search(0, size);
  }

  const sorted = Array.from(byKey.values()).sort((a, b) => (isBetterTeamBreakdown(a, b) ? -1 : 1));
  const picked = new Map<string, DpsCalcBreakdown>();
  for (const item of sorted.slice(0, limit)) {
    picked.set(teamSignatureKey(item), item);
  }

  // Добавляем по 1 лучшему резервному составу без каждого участника топ-1, чтобы обе половины не падали в соло из-за одного саппорта.
  const topOne = sorted[0];
  if (topOne) {
    for (const mate of topOne.teammates) {
      const backup = sorted.find((sq) => sq.teammates.every((m) => m.avatarId !== mate.avatarId));
      if (backup) picked.set(teamSignatureKey(backup), backup);
    }
  }
  picked.set('', solo);
  return Array.from(picked.values()).sort((a, b) => (isBetterTeamBreakdown(a, b) ? -1 : 1));
}

function pickBestTeamBreakdown(
  carry: GenshinCharacterBuild,
  profile: HeroDpsProfile,
  roster: readonly GenshinCharacterBuild[],
  mode: TeamPickMode,
  baseExtra: SquadEvalExtra,
): DpsCalcBreakdown {
  return pickBestFromPool(carry, profile, buildCandidatePool(carry, roster, mode), baseExtra);
}

/** Подбирает оптимальный отряд (до 3 тиммейтов) в режиме `hybrid`, `f2p` или `roster-only`. */
export function pickBestTeamForCarry(
  carry: GenshinCharacterBuild,
  roster: readonly GenshinCharacterBuild[],
  mode: TeamPickMode = 'hybrid',
): { source: 'roster' | 'f2p'; avatarId: number; cons: number }[] {
  const profile = HERO_DPS_PROFILES[carry.avatarId] ?? buildFallbackProfile(carry);
  const sig = mode === 'f2p' ? null : detectSignatureWeapon(carry.avatarId, carry.weapon);
  const sigBuff = sig?.matched && sig.spec ? buildSignaturePassiveBuff(sig.spec, sig.refinement) : undefined;
  const targetCarry = mode === 'f2p' ? normalizeCarryWeapon(carry) : carry;
  const breakdown = pickBestTeamBreakdown(targetCarry, profile, roster, mode, {
    normalizeC0: mode === 'f2p',
    ...(sigBuff ? { extraBuffs: sigBuff } : {}),
  });
  return breakdown.teammates.map((mate) => ({
    source: mate.source === 'f2p' ? 'f2p' : 'roster',
    avatarId: mate.avatarId,
    cons: mate.cons,
  }));
}

function computeFairC0Breakdown(carry: GenshinCharacterBuild, profile: HeroDpsProfile): DpsCalcBreakdown {
  return pickBestTeamBreakdown(normalizeCarryWeapon(carry), profile, [], 'f2p', {
    normalizeC0: true,
    emptyTeamLabel: 'Соло (F2P)',
  });
}

function computeErAdjustedDps(dps: number, erDeficit: number): number {
  if (erDeficit <= 0) return dps;
  const penalty = Math.min(1.45, 1 + (erDeficit / 100) * 0.45);
  return Math.round(dps / penalty);
}

/** Вычисляет Fair C0 (F2P + стандарт оружия), Account Absolute (F2P → свои прем-герои) и Benchmark Absolute ДПС персонажа. */
export function evaluateCharacterDps(
  carry: GenshinCharacterBuild,
  roster: readonly GenshinCharacterBuild[] = [],
): CharacterDpsEvaluation {
  const known = HERO_DPS_PROFILES[carry.avatarId];
  const profile = known ?? buildFallbackProfile(carry);
  const sig = detectSignatureWeapon(carry.avatarId, carry.weapon);
  const sigBuff = sig.matched && sig.spec ? buildSignaturePassiveBuff(sig.spec, sig.refinement) : undefined;
  const sigExtra: SquadEvalExtra = sigBuff ? { extraBuffs: sigBuff } : {};

  const fairC0 = computeFairC0Breakdown(carry, profile);
  const accountAbs = pickBestTeamBreakdown(carry, profile, roster, 'hybrid', sigExtra);
  const benchmarkAbs = pickBestFromPool(carry, profile, buildBenchmarkCandidatePool(carry.avatarId), {
    ...sigExtra,
    emptyTeamLabel: profile.benchmarkTeamLabel,
  });

  const erPct = r1(Math.max(0, carry.stats.er));
  const recommendedEr = profile.recommendedEr ?? DEFAULT_RECOMMENDED_ER;
  const erDeficit = Math.max(0, r1(recommendedEr - erPct));

  return {
    avatarId: carry.avatarId,
    name: carry.name,
    cons: clamp(carry.constellationsUnlocked, 0, 6),
    isEstimatedTemplate: known === undefined,
    reactionLabel: profile.reactionLabel,
    hasSignatureWeapon: sig.matched,
    signatureName: sig.matched && sig.spec ? sig.spec.name : null,
    weaponRefinement: carry.weapon ? Math.round(clamp(carry.weapon.refinement, 1, 5)) : null,
    erPct,
    erBracket: getErBracket(erPct),
    recommendedEr,
    erDeficit,
    fairC0,
    accountAbs,
    benchmarkAbs,
  };
}

/** Оценивает всех персонажей с витрины игрока и сортирует по убыванию `accountAbs.dps`. */
export function evaluateAccountDps(card: GenshinPlayerCard): CharacterDpsEvaluation[] {
  return card.characters
    .map((character) => evaluateCharacterDps(character, card.characters))
    .sort((a, b) => b.accountAbs.dps - a.accountAbs.dps || b.fairC0.dps - a.fairC0.dps);
}

function buildCustomOverridesBuff(raw: CustomBuffOverrides | undefined): BuffBundle | undefined {
  if (!raw) return undefined;
  const buff: BuffBundle = {};
  const parts: string[] = [];

  const add = (
    value: number | undefined,
    min: number,
    max: number,
    assign: (v: number) => void,
    format: (v: number) => string,
  ): void => {
    if (value === undefined || !Number.isFinite(value) || value === 0) return;
    const clamped = r1(clamp(value, min, max));
    if (clamped === 0) return;
    assign(clamped);
    parts.push(format(clamped));
  };

  const sign = (v: number): string => (v > 0 ? `+${v}` : String(v));
  add(raw.atkPct, -100, 400, (v) => { buff.atkPct = v; }, (v) => `${sign(v)}% АТК`);
  add(raw.flatAtk, -2000, 5000, (v) => { buff.flatAtk = Math.round(v); }, (v) => `${sign(Math.round(v))} АТК`);
  add(raw.dmgPct, -100, 400, (v) => { buff.dmgPct = v; }, (v) => `${sign(v)}% ур.`);
  add(raw.em, -500, 2000, (v) => { buff.em = Math.round(v); }, (v) => `${sign(Math.round(v))} МС`);
  add(raw.critRate, -100, 100, (v) => { buff.critRate = v; }, (v) => `${sign(v)}% КШ`);
  add(raw.critDmg, -100, 400, (v) => { buff.critDmg = v; }, (v) => `${sign(v)}% КУ`);
  add(raw.resShred, -100, 200, (v) => { buff.resShred = v; }, (v) => `-${v}% рез.`);
  add(raw.defShred, 0, 90, (v) => { buff.defShred = v; }, (v) => `-${v}% ЗАЩ`);

  if (parts.length === 0) return undefined;
  buff.notes = [`Ручные баффы (${parts.join(', ')})`];
  return buff;
}

function applySimWeaponStatDelta(
  stats: GenshinCharacterBuild['stats'],
  delta: NonNullable<SignatureWeaponSpec['simStatDelta']>,
): GenshinCharacterBuild['stats'] {
  const extraBase = delta.baseAtkBonus ?? 0;
  const newBaseAtk = Math.max(0, Math.round(stats.baseAtk + extraBase));
  const atk = Math.max(0, Math.round(stats.atk + extraBase + newBaseAtk * ((delta.atkPct ?? 0) / 100)));
  const hp = Math.max(0, Math.round(stats.hp + stats.baseHp * ((delta.hpPct ?? 0) / 100)));
  const def = Math.max(0, Math.round(stats.def + stats.baseDef * ((delta.defPct ?? 0) / 100)));
  const em = Math.max(0, Math.round(stats.em + (delta.em ?? 0)));
  const critRate = r1(stats.critRate + (delta.critRate ?? 0));
  const critDmg = r1(Math.max(0, stats.critDmg + (delta.critDmg ?? 0)));
  return { ...stats, baseAtk: newBaseAtk, atk, hp, def, em, critRate, critDmg };
}

interface PreparedSupport {
  build: GenshinCharacterBuild;
  cons: number;
  isBenchmark: boolean;
}

interface PreparedCustomSquad {
  profile: HeroDpsProfile;
  simCarry: GenshinCharacterBuild;
  preparedSupports: PreparedSupport[];
  supportBuilds: GenshinCharacterBuild[];
  extraBuffs: ResolvedBuffBundle;
  evalExtra: SquadEvalExtra;
  hasSignature: boolean;
  signatureName: string | null;
  activeWeaponLabel: string;
}

function applySupportWeaponOverride(
  char: GenshinCharacterBuild,
  weaponOverride: string | null | undefined,
  weaponRefinement: number | null | undefined,
): { weapon: GenshinCharacterBuild['weapon']; stats: GenshinCharacterBuild['stats'] } {
  const explicitRef =
    weaponRefinement !== null && weaponRefinement !== undefined && Number.isFinite(weaponRefinement)
      ? Math.round(clamp(weaponRefinement, 1, 5))
      : undefined;

  if (!weaponOverride || weaponOverride === 'own') {
    if (explicitRef !== undefined && char.weapon) {
      return { weapon: { ...char.weapon, refinement: explicitRef }, stats: char.stats };
    }
    return { weapon: char.weapon, stats: char.stats };
  }
  if (weaponOverride === 'none') {
    return { weapon: null, stats: char.stats };
  }
  const preset = SUPPORT_WEAPON_PRESETS.find((p) => p.id === weaponOverride);
  if (!preset || preset.weaponName === null) {
    return { weapon: char.weapon, stats: char.stats };
  }
  if (preset.weaponName === '') {
    return { weapon: null, stats: char.stats };
  }

  const ref = explicitRef ?? preset.defaultRef;
  const oldWeapon = char.weapon;
  const nextWeapon: NonNullable<GenshinCharacterBuild['weapon']> = oldWeapon
    ? { ...oldWeapon, name: preset.weaponName, refinement: ref }
    : {
        itemId: 0,
        name: preset.weaponName,
        rarity: 5,
        level: 90,
        maxLevel: 90,
        refinement: ref,
        iconUrl: null,
        fallbackIconUrl: null,
        baseAtk: preset.baseAtkOverride ?? 565,
        subLabel: null,
        subText: null,
      };

  if (preset.baseAtkOverride !== undefined) {
    const oldWBase = oldWeapon?.baseAtk ?? 510;
    const charBaseAtk = Math.max(100, char.stats.baseAtk - oldWBase);
    const newBaseAtk = Math.round(charBaseAtk + preset.baseAtkOverride);
    const deltaBase = newBaseAtk - char.stats.baseAtk;
    return {
      weapon: { ...nextWeapon, baseAtk: preset.baseAtkOverride },
      stats: {
        ...char.stats,
        baseAtk: newBaseAtk,
        atk: Math.max(0, Math.round(char.stats.atk + deltaBase)),
      },
    };
  }

  return { weapon: nextWeapon, stats: char.stats };
}

function prepareCustomSquad(input: CustomSquadInput): PreparedCustomSquad {
  const { carry } = input;
  const profile = HERO_DPS_PROFILES[carry.avatarId] ?? buildFallbackProfile(carry);
  const carryCons = Math.round(clamp(input.carryCons, 0, 6));
  const refinement = Math.round(clamp(input.carryRefinement, 1, 5));
  const enemyLevel = Math.round(clamp(input.enemyLevel ?? DEFAULT_ENEMY_LEVEL, 1, 110));
  const enemyResPct = clamp(input.enemyResPct ?? DEFAULT_BASE_RES * 100, -50, 90);
  const baseRes = enemyResPct / 100;
  const rotSec =
    input.rotSecOverride !== null && input.rotSecOverride !== undefined && Number.isFinite(input.rotSecOverride)
      ? clamp(input.rotSecOverride, 10, 35)
      : profile.rotSec;
  const overrideTalentLevel =
    input.carryTalentLevel !== null && input.carryTalentLevel !== undefined && Number.isFinite(input.carryTalentLevel)
      ? Math.round(clamp(input.carryTalentLevel, 1, 13))
      : undefined;

  const knownSig = SIGNATURE_WEAPONS[carry.avatarId] ?? null;
  const ownSig = detectSignatureWeapon(carry.avatarId, carry.weapon);
  const extraBuffs = createEmptyBuffs();
  let simStats = { ...carry.stats };
  let hasSignature = false;
  let activeWeaponLabel = carry.weapon ? `${carry.weapon.name} R${ownSig.refinement}` : 'Без оружия';

  if (input.carryWeaponMode === 'signature') {
    if (knownSig) {
      hasSignature = true;
      if (!ownSig.matched && knownSig.simStatDelta) {
        simStats = applySimWeaponStatDelta(simStats, knownSig.simStatDelta);
      }
      if (input.includeSigPassive) {
        mergeBuffs(extraBuffs, buildSignaturePassiveBuff(knownSig, refinement));
      }
      activeWeaponLabel = input.includeSigPassive
        ? `${knownSig.name} R${refinement}`
        : `${knownSig.name} R${refinement} (без пасс.)`;
    } else {
      activeWeaponLabel = `${carry.weapon?.name ?? 'Своё оружие'} (сигна не указана)`;
    }
  } else if (input.carryWeaponMode === 'own') {
    hasSignature = ownSig.matched;
    if (ownSig.matched && ownSig.spec) {
      if (input.includeSigPassive) {
        mergeBuffs(extraBuffs, buildSignaturePassiveBuff(ownSig.spec, refinement));
      }
      activeWeaponLabel = input.includeSigPassive
        ? `${ownSig.spec.name} R${refinement}`
        : `${ownSig.spec.name} R${refinement} (без пасс.)`;
    }
  } else {
    hasSignature = false;
    activeWeaponLabel = carry.weapon ? `${carry.weapon.name} (без пасс. сигны)` : 'Без оружия';
  }

  mergeBuffs(extraBuffs, buildCustomOverridesBuff(input.customBuffs));

  const exactConsTalents = carryCons !== Math.round(clamp(carry.constellationsUnlocked, 0, 6));
  const simCarry: GenshinCharacterBuild = {
    ...carry,
    constellationsUnlocked: carryCons,
    stats: simStats,
    sets: resolvePresetSets(carry.sets, input.carrySetOverride, CARRY_SET_PRESETS),
  };

  const seenIds = new Set<number>([carry.avatarId]);
  const preparedSupports: PreparedSupport[] = [];
  for (const slot of input.supports) {
    if (preparedSupports.length >= MAX_TEAMMATES) break;
    if (seenIds.has(slot.char.avatarId)) continue;
    seenIds.add(slot.char.avatarId);
    const cons = Math.round(clamp(slot.cons, 0, 6));
    const resolvedWeapon = applySupportWeaponOverride(slot.char, slot.weaponOverride, slot.weaponRefinement);
    preparedSupports.push({
      cons,
      isBenchmark: Boolean(slot.isBenchmark),
      build: {
        ...slot.char,
        constellationsUnlocked: cons,
        weapon: resolvedWeapon.weapon,
        stats: resolvedWeapon.stats,
        sets: resolvePresetSets(slot.char.sets, slot.setOverride, SUPPORT_SET_PRESETS),
      },
    });
  }

  const sourceByAvatarId = new Map<number, CandidateSource>();
  for (const slot of preparedSupports) {
    sourceByAvatarId.set(slot.build.avatarId, slot.isBenchmark ? 'benchmark' : 'account');
  }

  const evalExtra: SquadEvalExtra = {
    extraBuffs,
    enemyLevel,
    baseRes,
    rotSec,
    sourceByAvatarId,
    emptyTeamLabel: 'Соло (добавьте саппортов)',
    ...(exactConsTalents ? { exactConsTalents: true } : {}),
    ...(overrideTalentLevel !== undefined ? { overrideTalentLevel } : {}),
  };

  return {
    profile,
    simCarry,
    preparedSupports,
    supportBuilds: preparedSupports.map((s) => s.build),
    extraBuffs,
    evalExtra,
    hasSignature,
    signatureName: knownSig ? knownSig.name : null,
    activeWeaponLabel,
  };
}

/** Симулирует кастомный отряд до 4 слотов с точным разбором множителей и drop-one вкладом саппортов. */
export function evaluateCustomSquad(input: CustomSquadInput): CustomSquadResult {
  const prep = prepareCustomSquad(input);
  const full = evaluateSquadDetailed(prep.simCarry, prep.profile, prep.supportBuilds, prep.evalExtra);
  const noteById = new Map<number, DpsTeammateNote>();
  for (const note of full.breakdown.teammates) {
    noteById.set(note.avatarId, note);
  }

  const contributions: CustomSquadContribution[] = prep.preparedSupports.map((slot, idx) => {
    const withoutBuilds = prep.supportBuilds.filter((_, j) => j !== idx);
    const without = evaluateSquadDetailed(prep.simCarry, prep.profile, withoutBuilds, prep.evalExtra);
    const dpsGain = Math.round(full.breakdown.dps - without.breakdown.dps);
    const pctGain =
      without.breakdown.dps > 0 ? r1(((full.breakdown.dps - without.breakdown.dps) / without.breakdown.dps) * 100) : 0;
    return {
      avatarId: slot.build.avatarId,
      name: slot.build.name,
      cons: slot.cons,
      isBenchmark: slot.isBenchmark,
      dpsGain,
      pctGain,
      summary: noteById.get(slot.build.avatarId)?.summary ?? `C${slot.cons}`,
    };
  });

  const fairC0Ref = computeFairC0Breakdown(input.carry, prep.profile).dps;
  const recommendedEr = prep.profile.recommendedEr ?? DEFAULT_RECOMMENDED_ER;
  const erDeficit = Math.max(0, r1(recommendedEr - prep.simCarry.stats.er));
  const erAdjustedDps = computeErAdjustedDps(full.breakdown.dps, erDeficit);

  return {
    breakdown: full.breakdown,
    multipliers: full.multipliers,
    contributions,
    hasSignature: prep.hasSignature,
    signatureName: prep.signatureName,
    activeWeaponLabel: prep.activeWeaponLabel,
    resonances: full.resonances,
    fairC0Ref,
    recommendedEr,
    erDeficit,
    erAdjustedDps,
    carryAvatarId: input.carry.avatarId,
    carryName: input.carry.name,
  };
}

const AVERAGE_FIVE_STAR_ROLLS: readonly { key: string; label: string; rollText: string; patch: BuffBundle }[] = [
  { key: 'critRate', label: 'КШ', rollText: '+3.3%', patch: { critRate: 3.31 } },
  { key: 'critDmg', label: 'КУ', rollText: '+6.6%', patch: { critDmg: 6.61 } },
  { key: 'atkPct', label: 'АТК%', rollText: '+5.0%', patch: { atkPct: 4.96 } },
  { key: 'flatAtk', label: 'АТК', rollText: '+17', patch: { flatAtk: 16.54 } },
  { key: 'hpPct', label: 'HP%', rollText: '+5.0%', patch: { hpPct: 4.96 } },
  { key: 'flatHp', label: 'HP', rollText: '+254', patch: { flatHp: 253.94 } },
  { key: 'defPct', label: 'ЗАЩ%', rollText: '+6.2%', patch: { defPct: 6.2 } },
  { key: 'em', label: 'МС', rollText: '+20', patch: { em: 19.81 } },
];

/** Оценивает прирост ДПС от +1 среднего 5★ ролла каждого сабстата для заданного отряда. */
export function computeSubstatPriorities(input: CustomSquadInput): SubstatRollPriority[] {
  const prep = prepareCustomSquad(input);
  const baseDps = evaluateSquadDetailed(prep.simCarry, prep.profile, prep.supportBuilds, prep.evalExtra).breakdown.dps;

  return AVERAGE_FIVE_STAR_ROLLS.map((roll) => {
    const rolledExtra = createEmptyBuffs();
    mergeBuffs(rolledExtra, prep.extraBuffs);
    mergeBuffs(rolledExtra, roll.patch);
    const nextDps = evaluateSquadDetailed(prep.simCarry, prep.profile, prep.supportBuilds, {
      ...prep.evalExtra,
      extraBuffs: rolledExtra,
    }).breakdown.dps;
    const dpsGain = Math.round(nextDps - baseDps);
    const pctGain = baseDps > 0 ? Math.round(((nextDps - baseDps) / baseDps) * 10000) / 100 : 0;
    return {
      key: roll.key,
      label: roll.label,
      rollText: roll.rollText,
      dpsGain,
      pctGain,
    };
  }).sort((a, b) => b.pctGain - a.pctGain || b.dpsGain - a.dpsGain);
}

/** Оценивает ценность круток (созвездия, сигна/пробуждение, отсутствующие 5★ саппорты) для керри. */
export function computePullValueRankings(
  carry: GenshinCharacterBuild,
  roster: readonly GenshinCharacterBuild[],
): { baseDps: number; baseTeamLabel: string; options: PullValueOption[] } {
  const profile = HERO_DPS_PROFILES[carry.avatarId] ?? buildFallbackProfile(carry);
  const carryCons = Math.round(clamp(carry.constellationsUnlocked, 0, 6));
  const ownSig = detectSignatureWeapon(carry.avatarId, carry.weapon);
  const baseSigBuff = ownSig.matched && ownSig.spec ? buildSignaturePassiveBuff(ownSig.spec, ownSig.refinement) : undefined;
  const baseExtra: SquadEvalExtra = baseSigBuff ? { extraBuffs: baseSigBuff } : {};

  const base = pickBestTeamBreakdown(carry, profile, roster, 'hybrid', baseExtra);
  const baseDps = base.dps;
  const optionsById = new Map<string, PullValueOption>();

  const pushOption = (
    id: string,
    kind: PullValueOption['kind'],
    label: string,
    detail: string,
    result: DpsCalcBreakdown,
    alwaysKeep: boolean,
  ): void => {
    if (optionsById.has(id)) return;
    const dpsGain = Math.round(result.dps - baseDps);
    if (!alwaysKeep && dpsGain <= 0) return;
    const pctGain = baseDps > 0 ? r1((dpsGain / baseDps) * 100) : 0;
    optionsById.set(id, {
      id,
      kind,
      label,
      detail,
      newDps: result.dps,
      dpsGain,
      pctGain,
      teamLabel: result.teamLabel,
    });
  };

  const simulateCons = (targetCons: number): DpsCalcBreakdown => {
    const clonedCarry: GenshinCharacterBuild = {
      ...carry,
      constellationsUnlocked: targetCons,
      talents: carry.talents.map((t) => ({ ...t, extra: 0, total: t.base })),
    };
    return pickBestTeamBreakdown(clonedCarry, profile, roster, 'hybrid', {
      ...baseExtra,
      exactConsTalents: true,
    });
  };

  const consLabelOf = (step: number): string | undefined => {
    if (step < 1 || step > 6) return undefined;
    return profile.cEffects[step as ConstellationNumber]?.label;
  };

  if (carryCons < 6) {
    const next1 = carryCons + 1;
    pushOption(
      `c${next1}`,
      'constellation',
      `C${next1}`,
      consLabelOf(next1) ?? `Созвездие C${next1}`,
      simulateCons(next1),
      true,
    );
  }
  if (carryCons + 2 <= 6) {
    const next1 = carryCons + 1;
    const next2 = carryCons + 2;
    const detail = [consLabelOf(next1), consLabelOf(next2)].filter((s): s is string => Boolean(s)).join(' + ');
    pushOption(
      `c${next2}`,
      'constellation',
      `C${next2} (от C${carryCons})`,
      detail || `До созвездия C${next2}`,
      simulateCons(next2),
      false,
    );
  }

  const knownSig = SIGNATURE_WEAPONS[carry.avatarId];
  if (knownSig) {
    if (!ownSig.matched) {
      const sigCarry: GenshinCharacterBuild = {
        ...carry,
        stats: knownSig.simStatDelta ? applySimWeaponStatDelta(carry.stats, knownSig.simStatDelta) : { ...carry.stats },
      };
      const sigResult = pickBestTeamBreakdown(sigCarry, profile, roster, 'hybrid', {
        extraBuffs: buildSignaturePassiveBuff(knownSig, 1),
      });
      pushOption(`sig_${knownSig.avatarId}`, 'signature', `${knownSig.name} R1`, knownSig.baseNote, sigResult, true);
    } else if (ownSig.refinement < 5) {
      const nextRef = ownSig.refinement + 1;
      const refResult = pickBestTeamBreakdown(carry, profile, roster, 'hybrid', {
        extraBuffs: buildSignaturePassiveBuff(knownSig, nextRef),
      });
      pushOption(
        `ref_${knownSig.avatarId}_r${nextRef}`,
        'refinement',
        `${knownSig.name} R${nextRef}`,
        `Пробуждение R${ownSig.refinement} → R${nextRef}`,
        refResult,
        true,
      );
    }
  }

  const f2pIds = new Set<number>(F2P_SUPPORT_CATALOG.map((e) => e.avatarId));
  const builtRosterIds = new Set<number>();
  for (const member of roster) {
    if (member.level >= BUILT_ROSTER_MIN_LEVEL) builtRosterIds.add(member.avatarId);
  }

  for (const entry of BENCHMARK_SUPPORT_CATALOG) {
    if (entry.avatarId === carry.avatarId || builtRosterIds.has(entry.avatarId) || f2pIds.has(entry.avatarId)) {
      continue;
    }
    const supResult = pickBestTeamBreakdown(carry, profile, [...roster, entry.build], 'hybrid', baseExtra);
    pushOption(`sup_${entry.avatarId}`, 'support', `${entry.name} C0`, entry.role, supResult, false);
  }

  const options = Array.from(optionsById.values())
    .sort((a, b) => b.dpsGain - a.dpsGain || b.pctGain - a.pctGain)
    .slice(0, 12);

  return { baseDps, baseTeamLabel: base.teamLabel, options };
}

/** Подбирает 2 непересекающихся отряда для Бездны (даже F2P 4★ не дублируются между половинами). */
export function solveAbyssTwoTeams(
  roster: readonly GenshinCharacterBuild[],
  options?: { mode?: 'hybrid' | 'roster-only'; lockCarryA?: number | null; lockCarryB?: number | null },
): AbyssTwoTeamResult {
  const mode: 'hybrid' | 'roster-only' = options?.mode === 'roster-only' ? 'roster-only' : 'hybrid';
  const lockA = options?.lockCarryA ?? null;
  const lockB = options?.lockCarryB ?? null;
  const emptyResult: AbyssTwoTeamResult = { totalDps: 0, mode, sideA: null, sideB: null, alternatives: [] };

  if (lockA !== null && lockB !== null && lockA === lockB) return emptyResult;

  const uniqueMap = new Map<number, GenshinCharacterBuild>();
  for (const member of roster) {
    const existing = uniqueMap.get(member.avatarId);
    if (!existing || member.level > existing.level) {
      uniqueMap.set(member.avatarId, member);
    }
  }
  const uniqueRoster = Array.from(uniqueMap.values());
  if (uniqueRoster.length === 0) return emptyResult;
  if (lockA !== null && !uniqueMap.has(lockA)) return emptyResult;
  if (lockB !== null && !uniqueMap.has(lockB)) return emptyResult;

  interface RankedCarry {
    char: GenshinCharacterBuild;
    profile: HeroDpsProfile;
    hasSignature: boolean;
    sigExtra: SquadEvalExtra;
    bestDps: number;
    squads: { breakdown: DpsCalcBreakdown; memberIds: number[] }[];
  }

  const ranked = uniqueRoster
    .map((char) => {
      const profile = HERO_DPS_PROFILES[char.avatarId] ?? buildFallbackProfile(char);
      const sig = detectSignatureWeapon(char.avatarId, char.weapon);
      const sigBuff = sig.matched && sig.spec ? buildSignaturePassiveBuff(sig.spec, sig.refinement) : undefined;
      const sigExtra: SquadEvalExtra = sigBuff ? { extraBuffs: sigBuff } : {};
      const best = pickBestTeamBreakdown(char, profile, uniqueRoster, mode, sigExtra);
      return { char, profile, hasSignature: sig.matched, sigExtra, bestDps: best.dps, best };
    })
    .sort((a, b) => b.bestDps - a.bestDps);

  const toSolution = (entry: { char: GenshinCharacterBuild; profile: HeroDpsProfile; hasSignature: boolean }, breakdown: DpsCalcBreakdown): AbyssTeamSolution => ({
    carryAvatarId: entry.char.avatarId,
    carryName: entry.char.name,
    carryCons: Math.round(clamp(entry.char.constellationsUnlocked, 0, 6)),
    elementColor: entry.char.element.color,
    iconUrl: entry.char.iconUrl,
    hasSignature: entry.hasSignature,
    dps: breakdown.dps,
    fairC0Dps: computeFairC0Breakdown(entry.char, entry.profile).dps,
    teamLabel: breakdown.teamLabel,
    teammates: breakdown.teammates,
  });

  if (ranked.length === 1) {
    const only = ranked[0]!;
    const sol = toSolution(only, only.best);
    if (lockB !== null && lockA === null) {
      return { totalDps: sol.dps, mode, sideA: null, sideB: sol, alternatives: [] };
    }
    return { totalDps: sol.dps, mode, sideA: sol, sideB: null, alternatives: [] };
  }

  const topPool = ranked.slice(0, 10);
  const ensureIncluded = (avatarId: number | null): void => {
    if (avatarId === null || topPool.some((item) => item.char.avatarId === avatarId)) return;
    const found = ranked.find((item) => item.char.avatarId === avatarId);
    if (found) topPool.push(found);
  };
  ensureIncluded(lockA);
  ensureIncluded(lockB);

  const prepared: RankedCarry[] = topPool.map((item) => ({
    char: item.char,
    profile: item.profile,
    hasSignature: item.hasSignature,
    sigExtra: item.sigExtra,
    bestDps: item.bestDps,
    squads: collectTopTeamBreakdowns(item.char, item.profile, uniqueRoster, mode, item.sigExtra, 8).map((breakdown) => ({
      breakdown,
      memberIds: [item.char.avatarId, ...breakdown.teammates.map((m) => m.avatarId)],
    })),
  }));

  const isDisjoint = (aIds: readonly number[], bIds: readonly number[]): boolean => {
    for (const idA of aIds) {
      for (const idB of bIds) {
        if (idA === idB) return false;
      }
    }
    return true;
  };

  interface PairCandidate {
    totalDps: number;
    entryA: RankedCarry;
    entryB: RankedCarry;
    breakdownA: DpsCalcBreakdown;
    breakdownB: DpsCalcBreakdown;
  }

  const pairs: PairCandidate[] = [];
  const evaluatePair = (first: RankedCarry, second: RankedCarry, preserveOrder: boolean): void => {
    let bestPair: PairCandidate | null = null;
    for (const sqA of first.squads) {
      if (bestPair && sqA.breakdown.dps + second.bestDps <= bestPair.totalDps) break;
      for (const sqB of second.squads) {
        const totalDps = sqA.breakdown.dps + sqB.breakdown.dps;
        if (bestPair && totalDps <= bestPair.totalDps) break;
        if (!isDisjoint(sqA.memberIds, sqB.memberIds)) continue;
        const swap = !preserveOrder && sqB.breakdown.dps > sqA.breakdown.dps;
        bestPair = swap
          ? { totalDps, entryA: second, entryB: first, breakdownA: sqB.breakdown, breakdownB: sqA.breakdown }
          : { totalDps, entryA: first, entryB: second, breakdownA: sqA.breakdown, breakdownB: sqB.breakdown };
        break;
      }
    }
    if (bestPair) pairs.push(bestPair);
  };

  if (lockA !== null && lockB !== null) {
    const a = prepared.find((p) => p.char.avatarId === lockA);
    const b = prepared.find((p) => p.char.avatarId === lockB);
    if (a && b) evaluatePair(a, b, true);
  } else if (lockA !== null) {
    const a = prepared.find((p) => p.char.avatarId === lockA);
    if (a) {
      for (const b of prepared) {
        if (b.char.avatarId !== a.char.avatarId) evaluatePair(a, b, true);
      }
    }
  } else if (lockB !== null) {
    const b = prepared.find((p) => p.char.avatarId === lockB);
    if (b) {
      for (const a of prepared) {
        if (a.char.avatarId !== b.char.avatarId) evaluatePair(a, b, true);
      }
    }
  } else {
    for (let i = 0; i < prepared.length; i += 1) {
      const a = prepared[i];
      if (!a) continue;
      for (let j = i + 1; j < prepared.length; j += 1) {
        const b = prepared[j];
        if (!b) continue;
        evaluatePair(a, b, false);
      }
    }
  }

  pairs.sort((a, b) => b.totalDps - a.totalDps);
  const winner = pairs[0];
  if (!winner) return emptyResult;

  const alternatives: AbyssTwoTeamAlternative[] = pairs.slice(1, 6).map((p) => ({
    totalDps: p.totalDps,
    carryAId: p.entryA.char.avatarId,
    carryBId: p.entryB.char.avatarId,
    carryA: p.entryA.char.name,
    carryB: p.entryB.char.name,
    teamA: p.breakdownA.teamLabel,
    teamB: p.breakdownB.teamLabel,
    dpsA: p.breakdownA.dps,
    dpsB: p.breakdownB.dps,
  }));

  return {
    totalDps: winner.totalDps,
    mode,
    sideA: toSolution(winner.entryA, winner.breakdownA),
    sideB: toSolution(winner.entryB, winner.breakdownB),
    alternatives,
  };
}
