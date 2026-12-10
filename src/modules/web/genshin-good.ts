import { createHash, randomBytes } from 'node:crypto';
import { desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../core/db/client.js';
import { genshinBuildHistory, genshinRosterSnapshots } from '../extras/schema.js';
import type { FetchLike, SwrCacheLike } from './deadlock-stats.js';
import {
  buildGradeFromScore,
  packGenshinCatalog,
  parseGenshinProfile,
  type GenshinArtifact,
  type GenshinCharacterBuild,
  type GenshinElementKey,
  type GenshinPlayerCard,
  type GenshinScalingMode,
  type GenshinSubstat,
  type GenshinWeapon,
  type RawEnkaAvatarMeta,
  type RawEnkaResponse,
} from './genshin-stats.js';

const ENKA_STORE_BASE = 'https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store';
const ENKA_UI_BASE = 'https://enka.network';
const ENKA_UA = 'dis-bot/1.0 (Discord tournament bot; +https://enka.network)';
const DATA_TTL_MS = 12 * 60 * 60_000;
const FETCH_TIMEOUT_MS = 16_000;
const MAX_IMPORT_CHARS = 200;
const MAX_ARCHIVE_CHARS = 160;

export type RosterEntrySource = 'enka' | 'archive' | 'good';

export interface RawEnkaGoodAvatar extends RawEnkaAvatarMeta {
  BaseProps?: Record<string, number>;
  PropGrowCurves?: Record<string, number>;
  PromoteProps?: Record<string, number>[];
}

export interface RawEnkaGoodWeapon {
  Rarity?: number;
  WeaponType?: number;
  Icon?: string;
  AwakenIcon?: string;
  NameTextMapHash?: string | number;
  BaseProps?: Record<string, number>;
  PropGrowCurves?: Record<string, number>;
  BasePromote?: number[];
  RefineProps?: Record<string, Record<string, number>>;
}

export interface RawEnkaRelicSetMeta {
  Name?: string | number;
  AddProps?: Record<string, number>;
}

export interface GoodInventoryArtifact {
  id: number;
  slotKey: string;
  slotShort: string;
  setId: string | null;
  setName: string;
  rarity: number;
  level: number;
  mainPropNum: string;
  mainLabel: string;
  mainText: string;
  /** Суммарный вклад куска (мейнстат + сабстаты) в единицах fightPropMap (проценты в долях). */
  props: Record<string, number>;
  cv: number;
  rvWeight: number;
  summary: string;
  locationAvatarId: number | null;
  locationName: string | null;
}

export interface GoodGameData {
  avatars: Record<string, RawEnkaGoodAvatar>;
  weapons: Record<string, RawEnkaGoodWeapon>;
  curves: Record<string, number[]>;
  relicSets: Record<string, RawEnkaRelicSetMeta>;
  relicLevels: Record<string, Record<string, Record<string, number>>>;
  locEn: Record<string, string>;
  locRu: Record<string, string>;
  charByKey: Map<string, number>;
  weaponByKey: Map<string, string>;
  setByKey: Map<string, string>;
}

export interface GoodImportResult {
  format: 'GOOD' | 'ENKA';
  sourceApp: string;
  characters: GenshinCharacterBuild[];
  sources: Record<number, RosterEntrySource>;
  inventoryArtifacts: GoodInventoryArtifact[];
  importedCount: number;
  enkaMatchedCount: number;
  skippedCharacters: string[];
  warnings: string[];
}

export interface MergedEnkaRosterResult {
  card: GenshinPlayerCard;
  sources: Record<number, RosterEntrySource>;
  showcaseCount: number;
  archivedCount: number;
  syncedCount: number;
}

const ELEMENT_THEME: Record<GenshinElementKey, { key: GenshinElementKey; label: string; color: string; glow: string; soft: string }> = {
  Pyro: { key: 'Pyro', label: 'Пиро', color: '#ff6b4a', glow: 'rgba(255, 107, 74, 0.36)', soft: 'rgba(255, 107, 74, 0.16)' },
  Hydro: { key: 'Hydro', label: 'Гидро', color: '#4fc3ff', glow: 'rgba(79, 195, 255, 0.36)', soft: 'rgba(79, 195, 255, 0.16)' },
  Cryo: { key: 'Cryo', label: 'Крио', color: '#8ae8ff', glow: 'rgba(138, 232, 255, 0.34)', soft: 'rgba(138, 232, 255, 0.16)' },
  Electro: { key: 'Electro', label: 'Электро', color: '#c48bff', glow: 'rgba(184, 118, 255, 0.36)', soft: 'rgba(196, 139, 255, 0.16)' },
  Anemo: { key: 'Anemo', label: 'Анемо', color: '#5eead4', glow: 'rgba(94, 234, 212, 0.34)', soft: 'rgba(94, 234, 212, 0.15)' },
  Geo: { key: 'Geo', label: 'Гео', color: '#f5c451', glow: 'rgba(245, 196, 81, 0.36)', soft: 'rgba(245, 196, 81, 0.16)' },
  Dendro: { key: 'Dendro', label: 'Дендро', color: '#9ee847', glow: 'rgba(158, 232, 71, 0.34)', soft: 'rgba(158, 232, 71, 0.15)' },
  None: { key: 'None', label: 'Стихия', color: '#cbd5e1', glow: 'rgba(203, 213, 225, 0.25)', soft: 'rgba(203, 213, 225, 0.12)' },
};

const ENKA_EL_MAP: Record<string, GenshinElementKey> = {
  Fire: 'Pyro',
  Water: 'Hydro',
  Ice: 'Cryo',
  Electric: 'Electro',
  Wind: 'Anemo',
  Rock: 'Geo',
  Grass: 'Dendro',
};

const HP_SCALERS = new Set([10000046, 10000060, 10000087, 10000089, 10000030, 10000054, 10000070, 10000082, 10000095, 10000102, 10000125]);
const DEF_SCALERS = new Set([10000034, 10000038, 10000057, 10000094, 10000103, 10000064]);
const EM_SCALERS = new Set([10000043, 10000047, 10000073, 10000071, 10000078, 10000065, 10000109, 10000119]);
const SCALING_LABELS: Record<GenshinScalingMode, string> = {
  atk: 'Сила атаки',
  hp: 'Здоровье (HP)',
  def: 'Защита (DEF)',
  em: 'МС / Реакции',
};
const PROMOTE_MAX_LEVEL = [20, 40, 50, 60, 70, 80, 90];

const GOOD_CHAR_ALIASES: Readonly<Record<string, number>> = {
  traveleranemo: 10000005,
  travelergeo: 10000005,
  travelerelectro: 10000005,
  travelerdendro: 10000005,
  travelerhydro: 10000005,
  travelerpyro: 10000005,
  traveler: 10000005,
  childe: 10000033,
  tartaglia: 10000033,
  scaramouche: 10000075,
  wanderer: 10000075,
  raidenshogun: 10000052,
  raiden: 10000052,
  ayaka: 10000002,
  ayato: 10000066,
  kazuha: 10000047,
  kokomi: 10000054,
  itto: 10000057,
  heizou: 10000059,
  shinobu: 10000065,
  sara: 10000056,
  yae: 10000058,
  mizuki: 10000109,
  yumemizukimizuki: 10000109,
  lanyan: 10000108,
};

interface GoodStatMeta {
  propNum: string;
  fightProp: string;
  short: string;
  pct: boolean;
  maxRoll: number;
}

const GOOD_STAT_META: Readonly<Record<string, GoodStatMeta>> = {
  hp: { propNum: '2', fightProp: 'FIGHT_PROP_HP', short: 'HP', pct: false, maxRoll: 298.75 },
  hp_: { propNum: '3', fightProp: 'FIGHT_PROP_HP_PERCENT', short: 'HP%', pct: true, maxRoll: 5.83 },
  atk: { propNum: '5', fightProp: 'FIGHT_PROP_ATTACK', short: 'АТК', pct: false, maxRoll: 19.45 },
  atk_: { propNum: '6', fightProp: 'FIGHT_PROP_ATTACK_PERCENT', short: 'АТК%', pct: true, maxRoll: 5.83 },
  def: { propNum: '8', fightProp: 'FIGHT_PROP_DEFENSE', short: 'ЗАЩ', pct: false, maxRoll: 23.15 },
  def_: { propNum: '9', fightProp: 'FIGHT_PROP_DEFENSE_PERCENT', short: 'ЗАЩ%', pct: true, maxRoll: 7.29 },
  critRate_: { propNum: '20', fightProp: 'FIGHT_PROP_CRITICAL', short: 'КШ', pct: true, maxRoll: 3.89 },
  critDMG_: { propNum: '22', fightProp: 'FIGHT_PROP_CRITICAL_HURT', short: 'КУ', pct: true, maxRoll: 7.77 },
  enerRech_: { propNum: '23', fightProp: 'FIGHT_PROP_CHARGE_EFFICIENCY', short: 'ВЭ%', pct: true, maxRoll: 6.48 },
  heal_: { propNum: '26', fightProp: 'FIGHT_PROP_HEAL_ADD', short: 'Леч.%', pct: true, maxRoll: 0 },
  eleMas: { propNum: '28', fightProp: 'FIGHT_PROP_ELEMENT_MASTERY', short: 'МС', pct: false, maxRoll: 23.31 },
  physical_dmg_: { propNum: '30', fightProp: 'FIGHT_PROP_PHYSICAL_ADD_HURT', short: 'Физ%', pct: true, maxRoll: 0 },
  pyro_dmg_: { propNum: '40', fightProp: 'FIGHT_PROP_FIRE_ADD_HURT', short: 'Пиро%', pct: true, maxRoll: 0 },
  electro_dmg_: { propNum: '41', fightProp: 'FIGHT_PROP_ELEC_ADD_HURT', short: 'Электро%', pct: true, maxRoll: 0 },
  hydro_dmg_: { propNum: '42', fightProp: 'FIGHT_PROP_WATER_ADD_HURT', short: 'Гидро%', pct: true, maxRoll: 0 },
  dendro_dmg_: { propNum: '43', fightProp: 'FIGHT_PROP_GRASS_ADD_HURT', short: 'Дендро%', pct: true, maxRoll: 0 },
  anemo_dmg_: { propNum: '44', fightProp: 'FIGHT_PROP_WIND_ADD_HURT', short: 'Анемо%', pct: true, maxRoll: 0 },
  geo_dmg_: { propNum: '45', fightProp: 'FIGHT_PROP_ROCK_ADD_HURT', short: 'Гео%', pct: true, maxRoll: 0 },
  cryo_dmg_: { propNum: '46', fightProp: 'FIGHT_PROP_ICE_ADD_HURT', short: 'Крио%', pct: true, maxRoll: 0 },
};

const PROP_NUM_LABEL: Readonly<Record<string, { short: string; pct: boolean }>> = {
  '3': { short: 'HP%', pct: true },
  '6': { short: 'АТК%', pct: true },
  '9': { short: 'ЗАЩ%', pct: true },
  '20': { short: 'КШ', pct: true },
  '22': { short: 'КУ', pct: true },
  '23': { short: 'ВЭ%', pct: true },
  '28': { short: 'МС', pct: false },
  '30': { short: 'Физ%', pct: true },
};

const DMG_BONUS_PROPS: readonly (readonly [string, string, GenshinElementKey | 'Phys'])[] = [
  ['40', 'Пиро урон', 'Pyro'],
  ['41', 'Электро урон', 'Electro'],
  ['42', 'Гидро урон', 'Hydro'],
  ['43', 'Дендро урон', 'Dendro'],
  ['44', 'Анемо урон', 'Anemo'],
  ['45', 'Гео урон', 'Geo'],
  ['46', 'Крио урон', 'Cryo'],
  ['30', 'Физ. урон', 'Phys'],
];

const GOOD_SLOTS: readonly { goodKey: string; slotKey: string; label: string; short: string }[] = [
  { goodKey: 'flower', slotKey: 'EQUIP_BRACER', label: 'Цветок жизни', short: 'Цветок' },
  { goodKey: 'plume', slotKey: 'EQUIP_NECKLACE', label: 'Перо смерти', short: 'Перо' },
  { goodKey: 'sands', slotKey: 'EQUIP_SHOES', label: 'Пески времени', short: 'Часы' },
  { goodKey: 'goblet', slotKey: 'EQUIP_RING', label: 'Кубок пространства', short: 'Кубок' },
  { goodKey: 'circlet', slotKey: 'EQUIP_DRESS', label: 'Корона разума', short: 'Корона' },
];

export function normalizeGoodKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function uiUrl(path: string | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${ENKA_UI_BASE}${path.startsWith('/') ? '' : '/ui/'}${path}${path.endsWith('.png') ? '' : '.png'}`;
}

function deriveImages(side: string | undefined): { iconUrl: string | null; sideIconUrl: string | null; splashUrl: string | null } {
  if (!side) return { iconUrl: null, sideIconUrl: null, splashUrl: null };
  const clean = side.replace(/^\/ui\//, '').replace(/\.png$/, '');
  const base = clean.replace('_Side_', '_');
  const suffix = base.replace(/^UI_AvatarIcon_/, '');
  return {
    iconUrl: uiUrl(`/ui/${base}.png`),
    sideIconUrl: uiUrl(`/ui/${clean}.png`),
    splashUrl: suffix ? uiUrl(`/ui/UI_Gacha_AvatarImg_${suffix}.png`) : null,
  };
}

function formatVal(val: number, pct: boolean): string {
  return pct ? `${r1(val).toFixed(1)}%` : Math.round(val).toLocaleString('en-US').replaceAll(',', ' ');
}

function inferAscension(level: number): number {
  if (level <= 20) return 0;
  if (level <= 40) return 1;
  if (level <= 50) return 2;
  if (level <= 60) return 3;
  if (level <= 70) return 4;
  if (level <= 80) return 5;
  return 6;
}

function artifactGrade(cv: number, rvPct: number, isCritCirclet: boolean): GenshinArtifact['grade'] {
  const adjCv = isCritCirclet ? cv + 16 : cv;
  const metric = adjCv * 0.72 + (rvPct / 10) * 0.65;
  if (adjCv >= 46 || metric >= 49) return 'SSS';
  if (adjCv >= 39 || metric >= 42) return 'SS';
  if (adjCv >= 32 || metric >= 35) return 'S';
  if (adjCv >= 24 || metric >= 28) return 'A';
  if (adjCv >= 16 || metric >= 21) return 'B';
  if (adjCv >= 9 || metric >= 14) return 'C';
  return 'D';
}

function isUsefulSub(fightProp: string, scaling: GenshinScalingMode): boolean {
  if (fightProp === 'FIGHT_PROP_CHARGE_EFFICIENCY' || fightProp === 'FIGHT_PROP_ELEMENT_MASTERY') return true;
  if (scaling === 'hp') return fightProp === 'FIGHT_PROP_HP_PERCENT';
  if (scaling === 'def') return fightProp === 'FIGHT_PROP_DEFENSE_PERCENT';
  return fightProp === 'FIGHT_PROP_ATTACK_PERCENT';
}

export function buildGoodGameDataIndex(raw: {
  avatars: Record<string, RawEnkaGoodAvatar>;
  weapons: Record<string, RawEnkaGoodWeapon>;
  curves: Record<string, number[]>;
  relicSets: Record<string, RawEnkaRelicSetMeta>;
  relicLevels: Record<string, Record<string, Record<string, number>>>;
  locEn: Record<string, string>;
  locRu: Record<string, string>;
}): GoodGameData {
  const charByKey = new Map<string, number>(Object.entries(GOOD_CHAR_ALIASES));
  for (const [idStr, meta] of Object.entries(raw.avatars)) {
    const id = Number.parseInt(idStr, 10);
    if (!Number.isInteger(id) || id < 10_000_000 || id >= 11_000_000) continue;
    const hash = meta.NameTextMapHash !== undefined ? String(meta.NameTextMapHash) : '';
    const enName = hash ? raw.locEn[hash] : undefined;
    if (enName) {
      const k = normalizeGoodKey(enName);
      if (k && !charByKey.has(k)) charByKey.set(k, id);
    }
    const sideMatch = /UI_AvatarIcon_Side_([A-Za-z0-9_]+)/.exec(meta.SideIconName ?? '');
    if (sideMatch?.[1]) {
      const sk = normalizeGoodKey(sideMatch[1]);
      if (sk && !charByKey.has(sk)) charByKey.set(sk, id);
    }
  }

  const weaponByKey = new Map<string, string>();
  for (const [wid, meta] of Object.entries(raw.weapons)) {
    const hash = meta.NameTextMapHash !== undefined ? String(meta.NameTextMapHash) : '';
    const enName = hash ? raw.locEn[hash] : undefined;
    if (!enName) continue;
    const k = normalizeGoodKey(enName);
    if (!k) continue;
    // Предпочитаем валидное игровое оружие с базовой атакой и иконкой.
    if (!weaponByKey.has(k) || (meta.BaseProps?.['4'] ?? 0) > (raw.weapons[weaponByKey.get(k)!]?.BaseProps?.['4'] ?? 0)) {
      weaponByKey.set(k, wid);
    }
  }

  const setByKey = new Map<string, string>();
  for (const [sid, meta] of Object.entries(raw.relicSets)) {
    const hash = meta.Name !== undefined ? String(meta.Name) : '';
    const enName = hash ? raw.locEn[hash] : undefined;
    if (!enName) continue;
    const k = normalizeGoodKey(enName);
    if (k && !setByKey.has(k)) setByKey.set(k, sid);
  }

  return { ...raw, charByKey, weaponByKey, setByKey };
}

export interface PlayableCatalogEntry {
  avatarId: number;
  name: string;
  element: string;
  rarity: 4 | 5;
  build: GenshinCharacterBuild;
}

/** Строит список всех остальных играбельных персонажей из Enka `avatars.json` (lv.90 C0 с реальной базой) для выбора в конструкторе. */
export function buildPlayableCatalogFromGoodData(data: GoodGameData): PlayableCatalogEntry[] {
  const out: PlayableCatalogEntry[] = [];
  for (const [idStr, meta] of Object.entries(data.avatars)) {
    if (!/^\d+$/.test(idStr)) continue;
    const avatarId = Number.parseInt(idStr, 10);
    if (avatarId < 10_000_002 || avatarId >= 10_000_900 || avatarId === 10_000_117 || avatarId === 10_000_118) continue;
    const elKey = ENKA_EL_MAP[meta.Element ?? ''];
    if (!elKey) continue;
    const hash = meta.NameTextMapHash !== undefined ? String(meta.NameTextMapHash) : '';
    const name = (hash && (data.locRu[hash] || data.locEn[hash])) || '';
    if (!name || name.toLowerCase().includes('manekin') || name.toLowerCase().includes('манекен')) continue;
    const promo = meta.PromoteProps?.[6] ?? {};
    const baseHp = Math.round((meta.BaseProps?.['1'] ?? 1000) * lookupCurve(data.curves, meta.PropGrowCurves?.['1'], 90) + (promo['1'] ?? 0));
    const baseAtk = Math.round((meta.BaseProps?.['4'] ?? 25) * lookupCurve(data.curves, meta.PropGrowCurves?.['4'], 90) + (promo['4'] ?? 0) + 510);
    const baseDef = Math.round((meta.BaseProps?.['7'] ?? 55) * lookupCurve(data.curves, meta.PropGrowCurves?.['7'], 90) + (promo['7'] ?? 0));
    const element = ELEMENT_THEME[elKey];
    const imgs = deriveImages(meta.SideIconName);
    const rarity: 4 | 5 = meta.QualityType === 'QUALITY_PURPLE' ? 4 : 5;
    out.push({
      avatarId,
      name,
      element: element.label,
      rarity,
      build: {
        avatarId,
        name,
        element,
        rarity,
        level: 90,
        maxLevel: 90,
        friendship: 10,
        constellationsUnlocked: 0,
        constellations: [],
        talents: [6, 9, 9].map((lv, i) => ({ id: i + 1, base: lv, extra: 0, total: lv, crowned: false, iconUrl: null })),
        crowns: 0,
        iconUrl: imgs.iconUrl,
        sideIconUrl: imgs.sideIconUrl,
        splashUrl: imgs.splashUrl,
        scaling: HP_SCALERS.has(avatarId) ? 'hp' : DEF_SCALERS.has(avatarId) ? 'def' : EM_SCALERS.has(avatarId) ? 'em' : 'atk',
        scalingLabel: SCALING_LABELS[HP_SCALERS.has(avatarId) ? 'hp' : DEF_SCALERS.has(avatarId) ? 'def' : EM_SCALERS.has(avatarId) ? 'em' : 'atk'],
        stats: {
          hp: Math.round(baseHp * 1.45 + 4780),
          baseHp,
          atk: Math.round(baseAtk * 1.7 + 311),
          baseAtk,
          def: Math.round(baseDef * 1.2),
          baseDef,
          em: EM_SCALERS.has(avatarId) ? 720 : 80,
          critRate: 55,
          critDmg: 110,
          er: 170,
          healBonus: 0,
          dmgBonusLabel: `${element.label} урон`,
          dmgBonus: 0,
        },
        weapon: null,
        artifacts: [],
        sets: [],
        totalCv: 0,
        circletMainCv: 0,
        totalCvWithCirclet: 0,
        totalCvFull: 220,
        exactRollCv: false,
        avgRvPct: 0,
        buildScore: 0,
        buildGrade: 'B',
        radar: [],
        advice: { summary: '', weakestSlot: null, critRatioText: '', critRatioScore: 70, strengths: [], tips: [] },
      },
    });
  }
  out.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return out;
}

let memoryGoodData: { data: GoodGameData; expiresAt: number } | null = null;

/** Загружает официальные таблицы кривых, персонажей, оружия и сетов Enka.Network (кэш 12 ч). */
export async function loadGoodGameData(cache?: SwrCacheLike, fetchImpl?: FetchLike): Promise<GoodGameData> {
  if (memoryGoodData && Date.now() < memoryGoodData.expiresAt) {
    return memoryGoodData.data;
  }
  const doFetch: FetchLike = fetchImpl ?? ((url, init) => fetch(url, init));
  const getJson = async <T>(url: string): Promise<T> => {
    const res = await doFetch(url, {
      headers: { 'user-agent': ENKA_UA, accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Enka store HTTP ${res.status}`);
    return (await res.json()) as T;
  };

  const loadRaw = async () => {
    const [avatars, weapons, curves, rawRelics, relicLevels, locBase, locNew] = await Promise.all([
      getJson<Record<string, RawEnkaGoodAvatar>>(`${ENKA_STORE_BASE}/gi/avatars.json`),
      getJson<Record<string, RawEnkaGoodWeapon>>(`${ENKA_STORE_BASE}/gi/weapons.json`),
      getJson<Record<string, number[]>>(`${ENKA_STORE_BASE}/gi/curves.json`),
      getJson<{ Sets?: Record<string, RawEnkaRelicSetMeta> }>(`${ENKA_STORE_BASE}/gi/relics.json`),
      getJson<Record<string, Record<string, Record<string, number>>>>(`${ENKA_STORE_BASE}/gi/relic_levels.json`),
      getJson<Record<string, Record<string, string>>>(`${ENKA_STORE_BASE}/loc.json`).catch(() => ({}) as Record<string, Record<string, string>>),
      getJson<Record<string, Record<string, string>>>(`${ENKA_STORE_BASE}/gi/locs.json`).catch(() => ({}) as Record<string, Record<string, string>>),
    ]);
    return {
      avatars,
      weapons,
      curves,
      relicSets: rawRelics.Sets ?? {},
      relicLevels,
      locEn: { ...(locBase['en'] ?? {}), ...(locNew['en'] ?? {}) },
      locRu: { ...(locBase['ru'] ?? {}), ...(locNew['ru'] ?? {}) },
    };
  };

  const raw = cache
    ? (
        await cache.swr('genshin:enka:gooddata:v1', {
          ttlMs: DATA_TTL_MS,
          staleMs: DATA_TTL_MS * 2,
          load: loadRaw,
        })
      ).value
    : await loadRaw();

  const indexed = buildGoodGameDataIndex(raw);
  memoryGoodData = { data: indexed, expiresAt: Date.now() + 60 * 60_000 };
  return indexed;
}

function lookupCurve(curves: Record<string, number[]>, curveId: number | undefined, level: number): number {
  if (curveId === undefined) return 1;
  const arr = curves[String(curveId)];
  if (!arr || arr.length === 0) return 1;
  const idx = Math.round(clamp(level, 1, arr.length)) - 1;
  return arr[idx] ?? 1;
}

function lookupRelicMainStat(data: GoodGameData, rarity: number, level: number, propNum: string): number {
  const byStar = data.relicLevels[String(Math.round(clamp(rarity, 1, 5)))];
  if (!byStar) return 0;
  const maxLv = rarity === 5 ? 20 : rarity === 4 ? 16 : rarity === 3 ? 12 : 4;
  const key = String(Math.round(clamp(level, 0, maxLv)) + 1);
  return byStar[key]?.[propNum] ?? 0;
}

interface RawGoodCharacter {
  key?: unknown;
  level?: unknown;
  constellation?: unknown;
  ascension?: unknown;
  talent?: { auto?: unknown; skill?: unknown; burst?: unknown };
}

interface RawGoodWeapon {
  key?: unknown;
  level?: unknown;
  ascension?: unknown;
  refinement?: unknown;
  location?: unknown;
}

interface RawGoodArtifact {
  setKey?: unknown;
  slotKey?: unknown;
  level?: unknown;
  rarity?: unknown;
  mainStatKey?: unknown;
  location?: unknown;
  substats?: { key?: unknown; value?: unknown }[];
}

/** Парсит GOOD JSON (Inventory Kamera / Artiscan / Genshin Optimizer) или Enka JSON в точные билды персонажей. */
export function parseGoodJsonRoster(
  rawInput: unknown,
  data: GoodGameData,
  options: {
    enkaBuilds?: readonly GenshinCharacterBuild[];
    enkaSources?: Readonly<Record<number, RosterEntrySource>>;
    preferEnka?: boolean;
    maxChars?: number;
  } = {},
): GoodImportResult {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new Error('Файл должен содержать JSON-объект формата GOOD или Enka.Network.');
  }
  const obj = rawInput as Record<string, unknown>;
  const preferEnka = options.preferEnka !== false;
  const maxChars = Math.min(MAX_IMPORT_CHARS, Math.max(1, options.maxChars ?? MAX_IMPORT_CHARS));
  const enkaById = new Map((options.enkaBuilds ?? []).map((c) => [c.avatarId, c]));

  // Поддержка прямого дампа Enka API (`{ avatarInfoList: [...] }`).
  if (Array.isArray(obj['avatarInfoList'])) {
    const catalog = packGenshinCatalog(data.avatars, {}, {}, data.locRu, {}, data.locEn, data.relicSets);
    const uid = typeof obj['uid'] === 'string' || typeof obj['uid'] === 'number' ? String(obj['uid']) : '000000000';
    const card = parseGenshinProfile(uid, obj as RawEnkaResponse, catalog, null);
    if (card.characters.length === 0) {
      throw new Error('В загруженном Enka JSON нет открытых персонажей (`avatarInfoList` пуст).');
    }
    const sources: Record<number, RosterEntrySource> = {};
    const list = card.characters.slice(0, maxChars);
    for (const c of list) sources[c.avatarId] = 'enka';
    return {
      format: 'ENKA',
      sourceApp: 'Enka JSON',
      characters: list,
      sources,
      inventoryArtifacts: [],
      importedCount: list.length,
      enkaMatchedCount: list.length,
      skippedCharacters: [],
      warnings: [],
    };
  }

  const rawChars = obj['characters'];
  if (!Array.isArray(rawChars)) {
    throw new Error('Не найден массив `characters`. Экспортируй файл в формате GOOD v2/v3 (Inventory Kamera, Artiscan или Genshin Optimizer).');
  }
  if (obj['format'] !== undefined && obj['format'] !== 'GOOD') {
    throw new Error(`Неподдерживаемый формат файла: ${String(obj['format'])}. Ожидается format: "GOOD".`);
  }

  const rawWeapons = Array.isArray(obj['weapons']) ? (obj['weapons'] as RawGoodWeapon[]) : [];
  const rawArtifacts = Array.isArray(obj['artifacts']) ? (obj['artifacts'] as RawGoodArtifact[]) : [];
  const weaponByLoc = new Map<string, RawGoodWeapon>();
  for (const w of rawWeapons) {
    if (typeof w?.location === 'string' && w.location.trim()) {
      weaponByLoc.set(normalizeGoodKey(w.location), w);
    }
  }
  const artsByLoc = new Map<string, RawGoodArtifact[]>();
  for (const a of rawArtifacts) {
    if (typeof a?.location === 'string' && a.location.trim()) {
      const k = normalizeGoodKey(a.location);
      const arr = artsByLoc.get(k);
      if (arr) arr.push(a);
      else artsByLoc.set(k, [a]);
    }
  }

  const characters: GenshinCharacterBuild[] = [];
  const sources: Record<number, RosterEntrySource> = {};
  const seenIds = new Set<number>();
  const skippedCharacters: string[] = [];
  const warnings: string[] = [];
  let enkaMatchedCount = 0;

  for (const rawCh of rawChars as RawGoodCharacter[]) {
    if (characters.length >= maxChars) {
      warnings.push(`Показаны первые ${maxChars} персонажей из файла.`);
      break;
    }
    if (!rawCh || typeof rawCh !== 'object' || typeof rawCh.key !== 'string') continue;
    const keyNorm = normalizeGoodKey(rawCh.key);
    if (!keyNorm) continue;
    const avatarId = data.charByKey.get(keyNorm);
    const meta = avatarId ? data.avatars[String(avatarId)] : undefined;
    if (!avatarId || !meta || seenIds.has(avatarId)) {
      if (!avatarId) skippedCharacters.push(rawCh.key.slice(0, 40));
      continue;
    }
    seenIds.add(avatarId);

    const existingEnka = preferEnka ? enkaById.get(avatarId) : undefined;
    if (existingEnka) {
      characters.push(existingEnka);
      sources[avatarId] = options.enkaSources?.[avatarId] ?? 'enka';
      enkaMatchedCount += 1;
      continue;
    }

    const level = Math.round(clamp(Number(rawCh.level ?? 1), 1, 100));
    const ascension = Math.round(clamp(rawCh.ascension !== undefined ? Number(rawCh.ascension) : inferAscension(level), 0, 6));
    const cons = Math.round(clamp(Number(rawCh.constellation ?? 0), 0, 6));
    const elKey = ENKA_EL_MAP[meta.Element ?? ''] ?? 'None';
    const element = ELEMENT_THEME[elKey];
    const hash = meta.NameTextMapHash !== undefined ? String(meta.NameTextMapHash) : '';
    const name = (hash && (data.locRu[hash] || data.locEn[hash])) || rawCh.key;
    const imgs = deriveImages(meta.SideIconName);

    const fp: Record<string, number> = { '20': 0.05, '22': 0.5, '23': 1.0 };
    const addFp = (propNum: string, delta: number) => {
      if (!Number.isFinite(delta) || delta === 0) return;
      fp[propNum] = (fp[propNum] ?? 0) + delta;
    };

    const promo = meta.PromoteProps?.[ascension] ?? {};
    const baseHp = (meta.BaseProps?.['1'] ?? 0) * lookupCurve(data.curves, meta.PropGrowCurves?.['1'], level) + (promo['1'] ?? 0);
    const baseAtkChar = (meta.BaseProps?.['4'] ?? 0) * lookupCurve(data.curves, meta.PropGrowCurves?.['4'], level) + (promo['4'] ?? 0);
    const baseDef = (meta.BaseProps?.['7'] ?? 0) * lookupCurve(data.curves, meta.PropGrowCurves?.['7'], level) + (promo['7'] ?? 0);
    for (const [k, v] of Object.entries(meta.BaseProps ?? {})) {
      if (k === '1' || k === '4' || k === '7') continue;
      fp[k] = v;
    }
    for (const [k, v] of Object.entries(promo)) {
      if (k === '1' || k === '4' || k === '7') continue;
      addFp(k, v);
    }

    let wBaseAtk = 0;
    let weapon: GenshinWeapon | null = null;
    const gw = weaponByLoc.get(keyNorm);
    if (gw && typeof gw.key === 'string') {
      const wid = data.weaponByKey.get(normalizeGoodKey(gw.key));
      const wMeta = wid ? data.weapons[wid] : undefined;
      const wLevel = Math.round(clamp(Number(gw.level ?? 1), 1, 90));
      const wAsc = Math.round(clamp(gw.ascension !== undefined ? Number(gw.ascension) : inferAscension(wLevel), 0, 6));
      const wRef = Math.round(clamp(Number(gw.refinement ?? 1), 1, 5));
      if (wid && wMeta) {
        wBaseAtk = (wMeta.BaseProps?.['4'] ?? 0) * lookupCurve(data.curves, wMeta.PropGrowCurves?.['4'], wLevel) + (wMeta.BasePromote?.[wAsc] ?? 0);
        let subLabel: string | null = null;
        let subText: string | null = null;
        for (const [k, v] of Object.entries(wMeta.BaseProps ?? {})) {
          if (k === '4') continue;
          const scaled = v * lookupCurve(data.curves, wMeta.PropGrowCurves?.[k], wLevel);
          addFp(k, scaled);
          const pm = PROP_NUM_LABEL[k];
          if (pm) {
            subLabel = pm.short;
            subText = formatVal(pm.pct ? scaled * 100 : scaled, pm.pct);
          }
        }
        const refProps = wMeta.RefineProps?.[String(wRef - 1)];
        for (const [k, v] of Object.entries(refProps ?? {})) {
          addFp(k, v);
        }
        const wHash = wMeta.NameTextMapHash !== undefined ? String(wMeta.NameTextMapHash) : '';
        const wName = (wHash && (data.locRu[wHash] || data.locEn[wHash])) || gw.key;
        const baseIcon = uiUrl(wMeta.Icon);
        const awakenIcon = wAsc >= 2 ? uiUrl(wMeta.AwakenIcon) ?? baseIcon : baseIcon;
        weapon = {
          itemId: Number.parseInt(wid, 10) || 0,
          name: wName,
          rarity: Math.round(clamp(wMeta.Rarity ?? 4, 1, 5)),
          level: wLevel,
          maxLevel: PROMOTE_MAX_LEVEL[wAsc] ?? 90,
          refinement: wRef,
          iconUrl: awakenIcon,
          fallbackIconUrl: baseIcon,
          baseAtk: Math.round(wBaseAtk),
          subLabel,
          subText,
        };
      } else {
        warnings.push(`Оружие «${gw.key.slice(0, 36)}» (${name}) не найдено в базе Enka.`);
      }
    }

    const rawList = artsByLoc.get(keyNorm) ?? [];
    const bySlotRaw = new Map<string, RawGoodArtifact>();
    for (const a of rawList) {
      if (typeof a?.slotKey === 'string') {
        bySlotRaw.set(a.slotKey.toLowerCase(), a);
      }
    }

    const setIdCounts = new Map<string, number>();
    const setNameCounts = new Map<string, number>();
    for (const spec of GOOD_SLOTS) {
      const a = bySlotRaw.get(spec.goodKey);
      if (!a) continue;
      const setKeyNorm = typeof a.setKey === 'string' ? normalizeGoodKey(a.setKey) : '';
      const sid = setKeyNorm ? data.setByKey.get(setKeyNorm) : undefined;
      const sHash = sid && data.relicSets[sid]?.Name !== undefined ? String(data.relicSets[sid]!.Name) : '';
      const sName = (sHash && (data.locRu[sHash] || data.locEn[sHash])) || (typeof a.setKey === 'string' && a.setKey ? a.setKey : 'Артефакт');
      if (sid) setIdCounts.set(sid, (setIdCounts.get(sid) ?? 0) + 1);
      setNameCounts.set(sName, (setNameCounts.get(sName) ?? 0) + 1);

      const rarity = Math.round(clamp(Number(a.rarity ?? 5), 1, 5));
      const aLevel = Math.round(clamp(Number(a.level ?? 0), 0, rarity === 5 ? 20 : rarity === 4 ? 16 : 12));
      const mainMeta = typeof a.mainStatKey === 'string' ? GOOD_STAT_META[a.mainStatKey] : undefined;
      if (mainMeta) {
        addFp(mainMeta.propNum, lookupRelicMainStat(data, rarity, aLevel, mainMeta.propNum));
      }
      if (Array.isArray(a.substats)) {
        for (const sub of a.substats) {
          if (!sub || typeof sub.key !== 'string' || !sub.key) continue;
          const sm = GOOD_STAT_META[sub.key];
          const val = Number(sub.value ?? 0);
          if (!sm || !Number.isFinite(val) || val === 0) continue;
          addFp(sm.propNum, sm.pct ? val / 100 : val);
        }
      }
    }

    // Официальные 2pc бонусы сетов из Enka relics.json (входят в игровой экран статов).
    for (const [sid, count] of setIdCounts.entries()) {
      if (count < 2) continue;
      const addProps = data.relicSets[sid]?.AddProps;
      for (const [propNum, val] of Object.entries(addProps ?? {})) {
        addFp(propNum, val);
      }
    }

    const baseAtk = baseAtkChar + wBaseAtk;
    const hp = Math.round(baseHp * (1 + (fp['3'] ?? 0)) + (fp['2'] ?? 0));
    const atk = Math.round(baseAtk * (1 + (fp['6'] ?? 0)) + (fp['5'] ?? 0));
    const def = Math.round(baseDef * (1 + (fp['9'] ?? 0)) + (fp['8'] ?? 0));
    const em = Math.round(fp['28'] ?? 0);
    const rawCr = (fp['20'] ?? 0.05) * 100;
    const rawCd = (fp['22'] ?? 0.5) * 100;
    const critRate = r1(rawCr);
    const critDmg = r1(rawCd);
    const er = r1((fp['23'] ?? 1) * 100);
    const healBonus = r1((fp['26'] ?? 0) * 100);

    const scaling: GenshinScalingMode = HP_SCALERS.has(avatarId) || hp >= 33_000 || (hp >= 28_500 && atk > 0 && atk < 1_450)
      ? 'hp'
      : DEF_SCALERS.has(avatarId) || def >= 2_000
        ? 'def'
        : EM_SCALERS.has(avatarId) || em >= 620
          ? 'em'
          : 'atk';

    let dmgBonusLabel = `${element.label} урон`;
    let dmgBonus = 0;
    const ownDmg = DMG_BONUS_PROPS.find(([, , el]) => el === elKey);
    if (ownDmg) {
      dmgBonusLabel = ownDmg[1];
      dmgBonus = (fp[ownDmg[0]] ?? 0) * 100;
    }
    for (const [pNum, pLbl] of DMG_BONUS_PROPS) {
      const v = (fp[pNum] ?? 0) * 100;
      if (v > dmgBonus + 0.1) {
        dmgBonus = v;
        dmgBonusLabel = pLbl;
      }
    }

    let circletMainCv = 0;
    const artifacts: GenshinArtifact[] = [];
    for (const spec of GOOD_SLOTS) {
      const a = bySlotRaw.get(spec.goodKey);
      if (!a) continue;
      const setKeyNorm = typeof a.setKey === 'string' ? normalizeGoodKey(a.setKey) : '';
      const sid = setKeyNorm ? data.setByKey.get(setKeyNorm) : undefined;
      const sHash = sid && data.relicSets[sid]?.Name !== undefined ? String(data.relicSets[sid]!.Name) : '';
      const setName = (sHash && (data.locRu[sHash] || data.locEn[sHash])) || (typeof a.setKey === 'string' && a.setKey ? a.setKey : 'Артефакт');
      const rarity = Math.round(clamp(Number(a.rarity ?? 5), 1, 5));
      const aLevel = Math.round(clamp(Number(a.level ?? 0), 0, rarity === 5 ? 20 : rarity === 4 ? 16 : 12));
      const mainMeta = typeof a.mainStatKey === 'string' ? GOOD_STAT_META[a.mainStatKey] : undefined;
      const mainRaw = mainMeta ? lookupRelicMainStat(data, rarity, aLevel, mainMeta.propNum) : 0;
      const mainDisp = mainMeta?.pct ? mainRaw * 100 : mainRaw;
      if (spec.slotKey === 'EQUIP_DRESS' && mainMeta) {
        if (mainMeta.fightProp === 'FIGHT_PROP_CRITICAL') circletMainCv = r1(mainDisp * 2);
        else if (mainMeta.fightProp === 'FIGHT_PROP_CRITICAL_HURT') circletMainCv = r1(mainDisp);
      }

      let subCv = 0;
      let rawRv = 0;
      const substats: GenshinSubstat[] = (Array.isArray(a.substats) ? a.substats : [])
        .filter((s) => s && typeof s.key === 'string' && s.key && Number.isFinite(Number(s.value)) && Number(s.value) > 0)
        .map((s) => {
          const sm = GOOD_STAT_META[s.key as string];
          const val = Number(s.value);
          const isCrit = s.key === 'critRate_' || s.key === 'critDMG_';
          if (s.key === 'critRate_') subCv += val * 2;
          if (s.key === 'critDMG_') subCv += val;
          const units = sm && sm.maxRoll > 0 ? val / sm.maxRoll : 0;
          const useful = isCrit || (sm ? isUsefulSub(sm.fightProp, scaling) : false);
          if (useful) rawRv += units;
          return {
            id: sm?.fightProp ?? String(s.key),
            label: sm?.short ?? String(s.key),
            value: val,
            text: formatVal(val, Boolean(sm?.pct)),
            tier: isCrit ? 'crit' : useful ? 'useful' : 'flat',
            rollUnits: r1(units),
          };
        });
      const roundedCv = r1(subCv);
      const rvPct = Math.round(rawRv * 100);
      const isCritCirclet =
        spec.slotKey === 'EQUIP_DRESS' &&
        (mainMeta?.fightProp === 'FIGHT_PROP_CRITICAL' || mainMeta?.fightProp === 'FIGHT_PROP_CRITICAL_HURT');
      artifacts.push({
        slotKey: spec.slotKey,
        slotLabel: spec.label,
        slotShort: spec.short,
        setName,
        rarity,
        level: aLevel,
        iconUrl: null,
        mainId: mainMeta?.fightProp ?? '',
        mainLabel: mainMeta?.short ?? '—',
        mainText: mainMeta ? formatVal(mainDisp, mainMeta.pct) : '—',
        substats,
        cv: roundedCv,
        rawCv: subCv,
        exactCv: false,
        rvPct,
        grade: artifactGrade(roundedCv, rvPct, isCritCirclet),
      });
    }

    const sets = [...setNameCounts.entries()]
      .filter(([, cnt]) => cnt >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([sName, cnt]) => ({ name: sName, count: cnt >= 4 ? 4 : 2 }));

    const tAuto = Math.round(clamp(Number(rawCh.talent?.auto ?? 1), 1, 10));
    const tSkill = Math.round(clamp(Number(rawCh.talent?.skill ?? 1), 1, 10));
    const tBurst = Math.round(clamp(Number(rawCh.talent?.burst ?? 1), 1, 10));
    const talents = [tAuto, tSkill, tBurst].map((lv, i) => ({
      id: i + 1,
      base: lv,
      extra: 0,
      total: lv,
      crowned: lv >= 10,
      iconUrl: null,
    }));

    const rawTotalCv = artifacts.reduce((s, ar) => s + ar.rawCv, 0);
    const totalCv = r1(rawTotalCv);
    const totalCvWithCirclet = r1(rawTotalCv + circletMainCv);
    const totalCvFull = r1(rawCr * 2 + rawCd);
    const avgRvPct = artifacts.length > 0 ? Math.round(artifacts.reduce((s, ar) => s + ar.rvPct, 0) / artifacts.length) : 0;

    const sCrit = scaling === 'em' ? clamp((em / 920) * 100, 15, 100) : clamp((totalCv / 235) * 100, 10, 100);
    const ratio = critRate > 1 ? critDmg / critRate : 0;
    const sBalance = scaling === 'em' ? clamp((er / 165) * 100, 25, 100) : clamp(100 - Math.abs(ratio - 2.0) * 48, 20, 100);
    const sArts = clamp((avgRvPct / 560) * 100 + (sets.some((s) => s.count === 4) ? 10 : sets.length >= 2 ? 5 : 0), 10, 100);
    const topTwo = [tAuto, tSkill, tBurst].sort((a, b) => b - a).slice(0, 2);
    const sTalents = clamp(((topTwo[0]! + topTwo[1]!) / 20) * 100, 10, 100);
    const sWeapon = weapon ? clamp((weapon.level / 90) * 82 + (weapon.rarity === 5 ? 18 : 10), 15, 100) : 10;
    const sCore =
      scaling === 'hp'
        ? clamp((hp / 40_000) * 85 + (level / 90) * 15, 15, 100)
        : scaling === 'def'
          ? clamp((def / 2_600) * 85 + (level / 90) * 15, 15, 100)
          : scaling === 'em'
            ? clamp((level / 90) * 100, 15, 100)
            : clamp((atk / 2_200) * 70 + clamp((er - 100) / 40, 0, 1) * 15 + (level / 90) * 15, 15, 100);
    const buildScore = Math.round(sCrit * 0.34 + sArts * 0.24 + sTalents * 0.16 + sBalance * 0.1 + sWeapon * 0.08 + sCore * 0.08);

    characters.push({
      avatarId,
      name,
      element,
      rarity: meta.QualityType === 'QUALITY_PURPLE' ? 4 : 5,
      level,
      maxLevel: PROMOTE_MAX_LEVEL[ascension] ?? 90,
      friendship: 10,
      constellationsUnlocked: cons,
      constellations: [],
      talents,
      crowns: talents.filter((tl) => tl.crowned).length,
      iconUrl: imgs.iconUrl,
      sideIconUrl: imgs.sideIconUrl,
      splashUrl: imgs.splashUrl,
      scaling,
      scalingLabel: SCALING_LABELS[scaling],
      stats: {
        hp,
        baseHp: Math.round(baseHp),
        atk,
        baseAtk: Math.round(baseAtk),
        def,
        baseDef: Math.round(baseDef),
        em,
        critRate,
        critDmg,
        er,
        healBonus,
        dmgBonusLabel,
        dmgBonus: r1(dmgBonus),
      },
      weapon,
      artifacts,
      sets,
      totalCv,
      circletMainCv,
      totalCvWithCirclet,
      totalCvFull,
      exactRollCv: false,
      avgRvPct,
      buildScore,
      buildGrade: buildGradeFromScore(buildScore),
      radar: [],
      advice: { summary: '', weakestSlot: null, critRatioText: '', critRatioScore: Math.round(sBalance), strengths: [], tips: [] },
    });
    sources[avatarId] = 'good';
  }

  // Также подмешиваем героев из Enka-ростера, которых не было в GOOD файле (если переданы).
  if (preferEnka) {
    for (const [id, ch] of enkaById.entries()) {
      if (seenIds.has(id) || characters.length >= maxChars) continue;
      seenIds.add(id);
      characters.push(ch);
      sources[id] = options.enkaSources?.[id] ?? 'enka';
      enkaMatchedCount += 1;
    }
  }

  if (characters.length === 0) {
    throw new Error('Не удалось распознать ни одного персонажа из GOOD JSON.');
  }

  characters.sort((a, b) => b.level - a.level || b.buildScore - a.buildScore || b.totalCv - a.totalCv);

  const inventoryArtifacts: GoodInventoryArtifact[] = [];
  const slotByGood = new Map(GOOD_SLOTS.map((s) => [s.goodKey, s]));
  for (let i = 0; i < rawArtifacts.length && inventoryArtifacts.length < 1500; i += 1) {
    const a = rawArtifacts[i];
    if (!a || typeof a !== 'object') continue;
    const rarity = Math.round(clamp(Number(a.rarity ?? 5), 1, 5));
    const aLevel = Math.round(clamp(Number(a.level ?? 0), 0, rarity === 5 ? 20 : rarity === 4 ? 16 : 12));
    if (rarity < 4 || aLevel < 12) continue;
    const spec = typeof a.slotKey === 'string' ? slotByGood.get(a.slotKey.toLowerCase()) : undefined;
    const mainMeta = typeof a.mainStatKey === 'string' ? GOOD_STAT_META[a.mainStatKey] : undefined;
    if (!spec || !mainMeta) continue;
    const setKeyNorm = typeof a.setKey === 'string' ? normalizeGoodKey(a.setKey) : '';
    const sid = setKeyNorm ? data.setByKey.get(setKeyNorm) ?? null : null;
    const sHash = sid && data.relicSets[sid]?.Name !== undefined ? String(data.relicSets[sid]!.Name) : '';
    const setName = (sHash && (data.locRu[sHash] || data.locEn[sHash])) || (typeof a.setKey === 'string' && a.setKey ? a.setKey : 'Артефакт');
    const props: Record<string, number> = {};
    const mainRaw = lookupRelicMainStat(data, rarity, aLevel, mainMeta.propNum);
    if (mainRaw !== 0) props[mainMeta.propNum] = (props[mainMeta.propNum] ?? 0) + mainRaw;
    let cv = 0;
    let rvWeight = 0;
    const subParts: string[] = [];
    for (const sub of Array.isArray(a.substats) ? a.substats : []) {
      if (!sub || typeof sub.key !== 'string' || !sub.key) continue;
      const sm = GOOD_STAT_META[sub.key];
      const val = Number(sub.value ?? 0);
      if (!sm || !Number.isFinite(val) || val <= 0) continue;
      props[sm.propNum] = (props[sm.propNum] ?? 0) + (sm.pct ? val / 100 : val);
      if (sub.key === 'critRate_') cv += val * 2;
      if (sub.key === 'critDMG_') cv += val;
      if (sm.maxRoll > 0) rvWeight += val / sm.maxRoll;
      subParts.push(`${sm.short} ${formatVal(val, sm.pct)}`);
    }
    const locNorm = typeof a.location === 'string' && a.location.trim() ? normalizeGoodKey(a.location) : '';
    const locId = locNorm ? data.charByKey.get(locNorm) ?? null : null;
    const locMeta = locId ? data.avatars[String(locId)] : undefined;
    const locHash = locMeta?.NameTextMapHash !== undefined ? String(locMeta.NameTextMapHash) : '';
    const locName = locId ? (locHash && (data.locRu[locHash] || data.locEn[locHash])) || String(a.location) : null;
    const mainDisp = mainMeta.pct ? mainRaw * 100 : mainRaw;
    inventoryArtifacts.push({
      id: i,
      slotKey: spec.slotKey,
      slotShort: spec.short,
      setId: sid,
      setName,
      rarity,
      level: aLevel,
      mainPropNum: mainMeta.propNum,
      mainLabel: mainMeta.short,
      mainText: formatVal(mainDisp, mainMeta.pct),
      props,
      cv: r1(cv),
      rvWeight: r1(rvWeight),
      summary: `${setName} · ${mainMeta.short} ${formatVal(mainDisp, mainMeta.pct)} (${r1(cv).toFixed(1)} CV: ${subParts.slice(0, 3).join(', ')})`,
      locationAvatarId: locId,
      locationName: locName,
    });
  }

  return {
    format: 'GOOD',
    sourceApp: typeof obj['source'] === 'string' && obj['source'].trim() ? obj['source'].trim().slice(0, 40) : 'GOOD JSON',
    characters,
    sources,
    inventoryArtifacts,
    importedCount: characters.length,
    enkaMatchedCount,
    skippedCharacters: skippedCharacters.slice(0, 20),
    warnings: warnings.slice(0, 10),
  };
}

export interface ArtifactSwapEntry {
  slotKey: string;
  slotShort: string;
  changed: boolean;
  fromSummary: string;
  toSummary: string;
  fromOwner: string | null;
  cvDelta: number;
}

export interface ArtifactOptimizeResult {
  currentDps: number;
  bestDps: number;
  dpsGain: number;
  pctGain: number;
  currentEr: number;
  bestEr: number;
  currentSets: string;
  bestSets: string;
  testedCombos: number;
  metMinEr: boolean;
  swaps: ArtifactSwapEntry[];
}

function artifactPropsFromBuild(ar: GenshinArtifact): Record<string, number> {
  const props: Record<string, number> = {};
  const fightToMeta = new Map(Object.values(GOOD_STAT_META).map((m) => [m.fightProp, m]));
  const mm = fightToMeta.get(ar.mainId);
  if (mm) {
    const num = Number.parseFloat(ar.mainText.replaceAll(' ', '').replaceAll('%', ''));
    if (Number.isFinite(num)) props[mm.propNum] = (props[mm.propNum] ?? 0) + (mm.pct ? num / 100 : num);
  }
  for (const s of ar.substats) {
    const sm = fightToMeta.get(s.id);
    if (sm && Number.isFinite(s.value)) {
      props[sm.propNum] = (props[sm.propNum] ?? 0) + (sm.pct ? s.value / 100 : s.value);
    }
  }
  return props;
}

function setBonusPropsForPieces(
  pieces: readonly (GoodInventoryArtifact | null)[],
  relicSets: Record<string, RawEnkaRelicSetMeta>,
): { props: Record<string, number>; sets: { name: string; count: number }[] } {
  const idCounts = new Map<string, number>();
  const nameCounts = new Map<string, number>();
  for (const p of pieces) {
    if (!p) continue;
    if (p.setId) idCounts.set(p.setId, (idCounts.get(p.setId) ?? 0) + 1);
    nameCounts.set(p.setName, (nameCounts.get(p.setName) ?? 0) + 1);
  }
  const props: Record<string, number> = {};
  for (const [sid, cnt] of idCounts.entries()) {
    if (cnt < 2) continue;
    for (const [k, v] of Object.entries(relicSets[sid]?.AddProps ?? {})) {
      props[k] = (props[k] ?? 0) + v;
    }
  }
  const sets = [...nameCounts.entries()]
    .filter(([, cnt]) => cnt >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([name, cnt]) => ({ name, count: cnt >= 4 ? 4 : 2 }));
  return { props, sets };
}

/** Быстрый beam-search подбор 5 артефактов из GOOD-инвентаря под реальный DPS выбранной пачки. */
export function optimizeCharacterArtifacts(options: {
  carry: GenshinCharacterBuild;
  inventory: readonly GoodInventoryArtifact[];
  relicSets: Record<string, RawEnkaRelicSetMeta>;
  lockEquipped: boolean;
  minEr: number;
  evaluateDps: (candidate: GenshinCharacterBuild) => number;
}): ArtifactOptimizeResult {
  const { carry, inventory, relicSets, lockEquipped, minEr, evaluateDps } = options;
  const setByRuName = new Map<string, string>();
  const currentBySlot = new Map<string, GoodInventoryArtifact>();
  for (const p of inventory) {
    if (p.setId && !setByRuName.has(p.setName)) setByRuName.set(p.setName, p.setId);
    if (p.locationAvatarId === carry.avatarId && !currentBySlot.has(p.slotKey)) {
      currentBySlot.set(p.slotKey, p);
    }
  }
  for (const ar of carry.artifacts) {
    if (!currentBySlot.has(ar.slotKey)) {
      currentBySlot.set(ar.slotKey, {
        id: -(currentBySlot.size + 1),
        slotKey: ar.slotKey,
        slotShort: ar.slotShort,
        setId: setByRuName.get(ar.setName) ?? null,
        setName: ar.setName,
        rarity: ar.rarity,
        level: ar.level,
        mainPropNum: '',
        mainLabel: ar.mainLabel,
        mainText: ar.mainText,
        props: artifactPropsFromBuild(ar),
        cv: ar.cv,
        rvWeight: ar.rvPct / 100,
        summary: `${ar.setName} · ${ar.mainLabel} ${ar.mainText} (${ar.cv.toFixed(1)} CV)`,
        locationAvatarId: carry.avatarId,
        locationName: carry.name,
      });
    }
  }

  const oldPieces = GOOD_SLOTS.map((s) => currentBySlot.get(s.slotKey) ?? null);
  const oldSetInfo = setBonusPropsForPieces(oldPieces, relicSets);
  const oldTotal: Record<string, number> = { ...oldSetInfo.props };
  for (const p of oldPieces) {
    if (!p) continue;
    for (const [k, v] of Object.entries(p.props)) oldTotal[k] = (oldTotal[k] ?? 0) + v;
  }

  const ownDmgProp = DMG_BONUS_PROPS.find(([, , el]) => el === carry.element.key)?.[0] ?? '40';
  const buildCandidate = (pieces: readonly (GoodInventoryArtifact | null)[]): GenshinCharacterBuild => {
    const nextSetInfo = setBonusPropsForPieces(pieces, relicSets);
    const nextTotal: Record<string, number> = { ...nextSetInfo.props };
    for (const p of pieces) {
      if (!p) continue;
      for (const [k, v] of Object.entries(p.props)) nextTotal[k] = (nextTotal[k] ?? 0) + v;
    }
    const d = (k: string) => (nextTotal[k] ?? 0) - (oldTotal[k] ?? 0);
    const hp = Math.max(1, Math.round(carry.stats.hp + carry.stats.baseHp * d('3') + d('2')));
    const atk = Math.max(1, Math.round(carry.stats.atk + carry.stats.baseAtk * d('6') + d('5')));
    const def = Math.max(1, Math.round(carry.stats.def + carry.stats.baseDef * d('9') + d('8')));
    const em = Math.max(0, Math.round(carry.stats.em + d('28')));
    const critRate = r1(Math.max(0, carry.stats.critRate + d('20') * 100));
    const critDmg = r1(Math.max(0, carry.stats.critDmg + d('22') * 100));
    const er = r1(Math.max(100, carry.stats.er + d('23') * 100));
    const dmgDelta = (carry.stats.dmgBonusLabel.startsWith('Физ') ? d('30') : d(ownDmgProp)) * 100;
    const dmgBonus = r1(Math.max(0, carry.stats.dmgBonus + dmgDelta));
    return {
      ...carry,
      stats: { ...carry.stats, hp, atk, def, em, critRate, critDmg, er, dmgBonus },
      sets: nextSetInfo.sets,
    };
  };

  const scorePiece = (p: GoodInventoryArtifact): number => {
    const scaleProp = carry.scaling === 'hp' ? '3' : carry.scaling === 'def' ? '9' : carry.scaling === 'em' ? '28' : '6';
    const scaleBonus = (p.props[scaleProp] ?? 0) * (scaleProp === '28' ? 0.14 : 62);
    const dmgBonus = (p.props[ownDmgProp] ?? 0) * 68;
    const erBonus = minEr > 100 ? (p.props['23'] ?? 0) * 64 : (p.props['23'] ?? 0) * 10;
    const crMain = p.slotKey === 'EQUIP_DRESS' && (p.mainPropNum === '20' || p.mainPropNum === '22') ? 28 : 0;
    const curBonus = p.locationAvatarId === carry.avatarId ? 4 : 0;
    return p.cv * 1.15 + scaleBonus + dmgBonus + erBonus + crMain + p.rvWeight * 1.6 + curBonus;
  };

  const eligible = inventory.filter(
    (p) => !lockEquipped || p.locationAvatarId === null || p.locationAvatarId === carry.avatarId,
  );
  const slotPools: (GoodInventoryArtifact | null)[][] = GOOD_SLOTS.map((spec) => {
    const cur = currentBySlot.get(spec.slotKey) ?? null;
    const candidates = eligible.filter((p) => p.slotKey === spec.slotKey).sort((a, b) => scorePiece(b) - scorePiece(a));
    const picked: GoodInventoryArtifact[] = [];
    const ids = new Set<number>();
    const add = (item: GoodInventoryArtifact | null) => {
      if (!item || ids.has(item.id)) return;
      ids.add(item.id);
      picked.push(item);
    };
    add(cur);
    for (const c of candidates.slice(0, 7)) add(c);
    if (minEr > 105) {
      const topEr = [...candidates].sort((a, b) => (b.props['23'] ?? 0) - (a.props['23'] ?? 0)).slice(0, 2);
      for (const c of topEr) add(c);
    }
    return picked.length > 0 ? picked : [null];
  });

  const currentDps =
    oldPieces.filter(Boolean).length < 4 && carry.sets.length > 0
      ? evaluateDps(buildCandidate(oldPieces))
      : evaluateDps(carry);
  let beam: { pieces: (GoodInventoryArtifact | null)[]; score: number }[] = [{ pieces: [], score: 0 }];
  for (let sIdx = 0; sIdx < 4; sIdx += 1) {
    const pool = slotPools[sIdx]!;
    const next: { pieces: (GoodInventoryArtifact | null)[]; score: number }[] = [];
    for (const st of beam) {
      for (const p of pool) {
        const setBonus = p?.setId ? st.pieces.filter((x) => x?.setId === p.setId).length * 7 : 0;
        next.push({ pieces: [...st.pieces, p], score: st.score + (p ? scorePiece(p) : 0) + setBonus });
      }
    }
    next.sort((a, b) => b.score - a.score);
    beam = next.slice(0, 85);
  }

  let testedCombos = 0;
  let bestAny: { pieces: (GoodInventoryArtifact | null)[]; dps: number; er: number; sets: string } = {
    pieces: oldPieces,
    dps: currentDps,
    er: carry.stats.er,
    sets: oldSetInfo.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') || 'Без сета',
  };
  let bestErMet: typeof bestAny | null = carry.stats.er >= minEr ? bestAny : null;

  const lastPool = slotPools[4]!;
  for (const st of beam) {
    for (const p of lastPool) {
      const pieces = [...st.pieces, p];
      const cand = buildCandidate(pieces);
      const dps = evaluateDps(cand);
      testedCombos += 1;
      const setsLabel = cand.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') || 'Без сета';
      if (dps > bestAny.dps) bestAny = { pieces, dps, er: cand.stats.er, sets: setsLabel };
      if (cand.stats.er >= minEr && (!bestErMet || dps > bestErMet.dps)) {
        bestErMet = { pieces, dps, er: cand.stats.er, sets: setsLabel };
      }
    }
  }

  const chosen = bestErMet ?? bestAny;
  const swaps: ArtifactSwapEntry[] = GOOD_SLOTS.map((spec, idx) => {
    const from = oldPieces[idx] ?? null;
    const to = chosen.pieces[idx] ?? null;
    const changed = (from?.id ?? null) !== (to?.id ?? null);
    return {
      slotKey: spec.slotKey,
      slotShort: spec.short,
      changed,
      fromSummary: from?.summary ?? 'Пусто',
      toSummary: to?.summary ?? 'Пусто',
      fromOwner: changed && to?.locationAvatarId && to.locationAvatarId !== carry.avatarId ? to.locationName : null,
      cvDelta: r1((to?.cv ?? 0) - (from?.cv ?? 0)),
    };
  });
  const dpsGain = Math.round(chosen.dps - currentDps);
  return {
    currentDps: Math.round(currentDps),
    bestDps: Math.round(chosen.dps),
    dpsGain,
    pctGain: currentDps > 0 ? Math.round((dpsGain / currentDps) * 1000) / 10 : 0,
    currentEr: carry.stats.er,
    bestEr: chosen.er,
    currentSets: oldSetInfo.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') || 'Без сета',
    bestSets: chosen.sets,
    testedCombos,
    metMinEr: bestErMet !== null,
    swaps,
  };
}

export interface BuildHistoryPoint {
  buildHash: string;
  weaponName: string;
  setsLabel: string;
  totalCv: number;
  totalCvFull: number;
  avgRvPct: number;
  fairC0Dps: number;
  accountDps: number;
  recordedAt: string;
}

export function computeBuildHash(ch: GenshinCharacterBuild): string {
  const sig = [
    ch.level,
    ch.constellationsUnlocked,
    ch.weapon?.itemId ?? 0,
    ch.weapon?.refinement ?? 0,
    ch.talents.map((t) => t.base).join('/'),
    ch.artifacts.map((a) => `${a.slotKey}:${a.setName}:${a.mainId}:${a.cv.toFixed(1)}:${a.rvPct}`).join('|'),
  ].join('#');
  return createHash('sha256').update(sig).digest('hex').slice(0, 16);
}

/** Записывает уникальную версию каждой сборки Enka и возвращает до 5 последних точек на героя. */
export async function recordAndLoadBuildHistory(
  db: Database | undefined,
  uid: string,
  characters: readonly GenshinCharacterBuild[],
  dpsByAvatar: ReadonlyMap<number, { fairC0: number; account: number }>,
): Promise<Record<number, BuildHistoryPoint[]>> {
  if (!db || characters.length === 0) return {};
  try {
    const now = new Date();
    const values = characters.map((ch) => {
      const d = dpsByAvatar.get(ch.avatarId);
      return {
        uid,
        avatarId: ch.avatarId,
        buildHash: computeBuildHash(ch),
        level: ch.level,
        cons: ch.constellationsUnlocked,
        weaponName: ch.weapon?.name ?? '—',
        setsLabel: ch.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') || 'Без сета',
        totalCv: ch.totalCv,
        totalCvFull: ch.totalCvFull,
        avgRvPct: ch.avgRvPct,
        fairC0Dps: Math.round(d?.fairC0 ?? 0),
        accountDps: Math.round(d?.account ?? 0),
        recordedAt: now,
      };
    });
    await db
      .insert(genshinBuildHistory)
      .values(values)
      .onConflictDoUpdate({
        target: [genshinBuildHistory.uid, genshinBuildHistory.avatarId, genshinBuildHistory.buildHash],
        set: {
          fairC0Dps: sql`excluded.fair_c0_dps`,
          accountDps: sql`excluded.account_dps`,
          setsLabel: sql`excluded.sets_label`,
        },
      });
    const rows = await db
      .select()
      .from(genshinBuildHistory)
      .where(eq(genshinBuildHistory.uid, uid))
      .orderBy(desc(genshinBuildHistory.recordedAt))
      .limit(300);
    const out: Record<number, BuildHistoryPoint[]> = {};
    for (const r of rows) {
      const list = out[r.avatarId] ?? (out[r.avatarId] = []);
      if (list.length >= 5) continue;
      list.push({
        buildHash: r.buildHash,
        weaponName: r.weaponName,
        setsLabel: r.setsLabel,
        totalCv: r.totalCv,
        totalCvFull: r.totalCvFull,
        avgRvPct: r.avgRvPct,
        fairC0Dps: r.fairC0Dps,
        accountDps: r.accountDps,
        recordedAt: r.recordedAt.toISOString(),
      });
    }
    return out;
  } catch {
    return {};
  }
}

/** Сохраняет проверенные Enka-сборки персонажа в PostgreSQL, не удаляя героев из прошлых витрин. */
export async function upsertEnkaRosterSnapshots(db: Database, card: GenshinPlayerCard): Promise<number> {
  if (card.characters.length === 0) return 0;
  const now = new Date();
  const rows = card.characters.map((ch) => ({
    uid: card.uid,
    avatarId: ch.avatarId,
    nickname: card.nickname,
    ar: card.ar,
    buildJson: ch as unknown as Record<string, unknown>,
    updatedAt: now,
  }));
  await db
    .insert(genshinRosterSnapshots)
    .values(rows)
    .onConflictDoUpdate({
      target: [genshinRosterSnapshots.uid, genshinRosterSnapshots.avatarId],
      set: {
        nickname: sql`excluded.nickname`,
        ar: sql`excluded.ar`,
        buildJson: sql`excluded.build_json`,
        updatedAt: sql`excluded.updated_at`,
      },
    });
  return rows.length;
}

/** Мержит актуальную Enka-витрину с ранее накопленными снимками того же UID в PostgreSQL. */
export async function loadMergedEnkaRoster(
  db: Database | undefined,
  card: GenshinPlayerCard,
  options: { saveCurrent?: boolean } = {},
): Promise<MergedEnkaRosterResult> {
  const sources: Record<number, RosterEntrySource> = {};
  for (const ch of card.characters) sources[ch.avatarId] = 'enka';
  if (!db) {
    return {
      card,
      sources,
      showcaseCount: card.characters.length,
      archivedCount: 0,
      syncedCount: 0,
    };
  }
  try {
    const syncedCount = options.saveCurrent !== false ? await upsertEnkaRosterSnapshots(db, card) : 0;
    const saved = await db
      .select({ avatarId: genshinRosterSnapshots.avatarId, buildJson: genshinRosterSnapshots.buildJson })
      .from(genshinRosterSnapshots)
      .where(eq(genshinRosterSnapshots.uid, card.uid))
      .orderBy(desc(genshinRosterSnapshots.updatedAt))
      .limit(MAX_ARCHIVE_CHARS);

    const seen = new Set(card.characters.map((c) => c.avatarId));
    const archived: GenshinCharacterBuild[] = [];
    for (const row of saved) {
      if (seen.has(row.avatarId)) continue;
      const b = row.buildJson as GenshinCharacterBuild | null;
      if (!b || typeof b !== 'object' || typeof b.avatarId !== 'number' || !b.stats) continue;
      seen.add(row.avatarId);
      archived.push(b);
      sources[row.avatarId] = 'archive';
    }
    const merged = [...card.characters, ...archived];
    return {
      card: archived.length > 0 ? { ...card, characters: merged, showcaseHidden: false } : card,
      sources,
      showcaseCount: card.characters.length,
      archivedCount: archived.length,
      syncedCount,
    };
  } catch {
    return {
      card,
      sources,
      showcaseCount: card.characters.length,
      archivedCount: 0,
      syncedCount: 0,
    };
  }
}

export interface GoodImportSession {
  token: string;
  label: string;
  characters: GenshinCharacterBuild[];
  byId: Map<number, GenshinCharacterBuild>;
  sources: Record<number, RosterEntrySource>;
  inventoryArtifacts: GoodInventoryArtifact[];
  relicSets: Record<string, RawEnkaRelicSetMeta>;
  expiresAt: number;
}

export interface GoodImportStore {
  put(
    label: string,
    characters: GenshinCharacterBuild[],
    sources: Record<number, RosterEntrySource>,
    inventoryArtifacts?: GoodInventoryArtifact[],
    relicSets?: Record<string, RawEnkaRelicSetMeta>,
  ): GoodImportSession;
  get(token: string): GoodImportSession | null;
  delete(token: string): void;
}

const SESSION_TTL_MS = 2 * 60 * 60_000;
const SESSION_MAX = 60;

/** Временное in-memory хранилище импортированных GOOD-ростеров (никогда не попадает в публичные рейтинги). */
export function createGoodImportStore(): GoodImportStore {
  const map = new Map<string, GoodImportSession>();
  const sweep = (now: number) => {
    for (const [k, v] of map.entries()) {
      if (v.expiresAt <= now) map.delete(k);
    }
    while (map.size >= SESSION_MAX) {
      const oldest = map.keys().next().value;
      if (!oldest) break;
      map.delete(oldest);
    }
  };
  return {
    put(label, characters, sources, inventoryArtifacts = [], relicSets = {}) {
      const now = Date.now();
      sweep(now);
      const token = randomBytes(18).toString('base64url');
      const session: GoodImportSession = {
        token,
        label,
        characters,
        byId: new Map(characters.map((c) => [c.avatarId, c])),
        sources,
        inventoryArtifacts,
        relicSets,
        expiresAt: now + SESSION_TTL_MS,
      };
      map.set(token, session);
      return session;
    },
    get(token) {
      if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
      const hit = map.get(token);
      if (!hit) return null;
      if (hit.expiresAt <= Date.now()) {
        map.delete(token);
        return null;
      }
      return hit;
    },
    delete(token) {
      map.delete(token);
    },
  };
}
