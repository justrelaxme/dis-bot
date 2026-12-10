import type { FastifyInstance } from 'fastify';
import type { Database } from '../../core/db/client.js';
import { SERVER_CREDIT } from './art.js';
import type { SwrCacheLike } from './deadlock-stats.js';
import {
  BENCHMARK_SUPPORT_CATALOG,
  CARRY_SET_PRESETS,
  DPS_ASSUMPTIONS_NOTE,
  F2P_SUPPORT_CATALOG,
  SIGNATURE_WEAPONS,
  SUPPORT_SET_PRESETS,
  SUPPORT_WEAPON_PRESETS,
  computePullValueRankings,
  computeSubstatPriorities,
  detectSignatureWeapon,
  evaluateAccountDps,
  evaluateCustomSquad,
  pickBestTeamForCarry,
  type CustomBuffOverrides,
  type CustomSquadInput,
  type CustomSquadResult,
  type CustomSupportSlotInput,
  type SubstatRollPriority,
} from './genshin-dps.js';
import {
  buildPlayableCatalogFromGoodData,
  createGoodImportStore,
  loadGoodGameData,
  loadMergedEnkaRoster,
  optimizeCharacterArtifacts,
  parseGoodJsonRoster,
  type GoodImportStore,
  type PlayableCatalogEntry,
  type RosterEntrySource,
} from './genshin-good.js';
import { renderGenshinShell } from './genshin-pages.js';
import {
  createGenshinStatsService,
  parseGenshinUid,
  type GenshinCharacterBuild,
  type GenshinPlayerCard,
  type GenshinStatsService,
} from './genshin-stats.js';
import { escape } from './render.js';

const SIMULATE_BODY_LIMIT = 65_536;
const IMPORT_BODY_LIMIT = 5_242_880; // 5 MB (полный GOOD JSON)
const SYNC_BODY_LIMIT = 4_096;
const VALID_WEAPON_MODES = new Set(['own', 'signature', 'nosig']);
const VALID_SUPPORT_SETS = new Set(SUPPORT_SET_PRESETS.map((s) => s.id));
const VALID_SUPPORT_WEAPONS = new Set(SUPPORT_WEAPON_PRESETS.map((w) => w.id));
const VALID_CARRY_SETS = new Set(CARRY_SET_PRESETS.map((s) => s.id));
const BENCHMARK_BY_ID = new Map(BENCHMARK_SUPPORT_CATALOG.map((b) => [b.avatarId, b]));
const F2P_BY_ID = new Map(F2P_SUPPORT_CATALOG.map((b) => [b.avatarId, b]));

function makeDemoBuild(spec: {
  avatarId: number;
  name: string;
  element: GenshinCharacterBuild['element'];
  scaling: GenshinCharacterBuild['scaling'];
  scalingLabel: string;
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
  dmgBonusLabel: string;
  dmgBonus: number;
  weaponName: string;
  weaponBaseAtk: number;
  setName: string;
  totalCv: number;
  talents: [number, number, number];
}): GenshinCharacterBuild {
  return {
    avatarId: spec.avatarId,
    name: spec.name,
    element: spec.element,
    rarity: 5,
    level: 90,
    maxLevel: 90,
    friendship: 10,
    constellationsUnlocked: 0,
    constellations: [],
    talents: spec.talents.map((lv, i) => ({ id: i + 1, base: lv, extra: 0, total: lv, crowned: lv >= 10, iconUrl: null })),
    crowns: spec.talents.filter((lv) => lv >= 10).length,
    iconUrl: null,
    sideIconUrl: null,
    splashUrl: null,
    scaling: spec.scaling,
    scalingLabel: spec.scalingLabel,
    stats: {
      hp: spec.hp,
      baseHp: spec.baseHp,
      atk: spec.atk,
      baseAtk: spec.baseAtk,
      def: spec.def,
      baseDef: spec.baseDef,
      em: spec.em,
      critRate: spec.critRate,
      critDmg: spec.critDmg,
      er: spec.er,
      healBonus: 0,
      dmgBonusLabel: spec.dmgBonusLabel,
      dmgBonus: spec.dmgBonus,
    },
    weapon: {
      itemId: 0,
      name: spec.weaponName,
      rarity: 5,
      level: 90,
      maxLevel: 90,
      refinement: 1,
      iconUrl: null,
      fallbackIconUrl: null,
      baseAtk: spec.weaponBaseAtk,
      subLabel: null,
      subText: null,
    },
    artifacts: [],
    sets: [{ name: spec.setName, count: 4 }],
    totalCv: spec.totalCv,
    circletMainCv: 62.2,
    totalCvWithCirclet: Math.round((spec.totalCv + 62.2) * 10) / 10,
    totalCvFull: Math.round((spec.critRate * 2 + spec.critDmg) * 10) / 10,
    exactRollCv: false,
    avgRvPct: 540,
    buildScore: 88,
    buildGrade: 'SS',
    radar: [],
    advice: { summary: '', weakestSlot: null, critRatioText: '', critRatioScore: 90, strengths: [], tips: [] },
  };
}

const DEMO_ROSTER: readonly GenshinCharacterBuild[] = [
  makeDemoBuild({
    avatarId: 10000096,
    name: 'Арлекино',
    element: { key: 'Pyro', label: 'Пиро', color: '#ff6b4a', glow: 'rgba(255,107,74,0.34)', soft: 'rgba(255,107,74,0.16)' },
    scaling: 'atk',
    scalingLabel: 'Сила атаки',
    hp: 18_400,
    baseHp: 13_103,
    atk: 2_320,
    baseAtk: 1_016,
    def: 810,
    baseDef: 765,
    em: 95,
    critRate: 84.5,
    critDmg: 212.0,
    er: 112,
    dmgBonusLabel: 'Пиро урон',
    dmgBonus: 46.6,
    weaponName: 'Очертания алой луны',
    weaponBaseAtk: 674,
    setName: 'Фрагмент гармонической фантазии',
    totalCv: 210.4,
    talents: [10, 8, 8],
  }),
  makeDemoBuild({
    avatarId: 10000087,
    name: 'Нёвиллет',
    element: { key: 'Hydro', label: 'Гидро', color: '#4fc3ff', glow: 'rgba(79,195,255,0.34)', soft: 'rgba(79,195,255,0.16)' },
    scaling: 'hp',
    scalingLabel: 'HP',
    hp: 38_800,
    baseHp: 14_695,
    atk: 1_050,
    baseAtk: 750,
    def: 650,
    baseDef: 576,
    em: 40,
    critRate: 61.5,
    critDmg: 278.0,
    er: 118,
    dmgBonusLabel: 'Гидро урон',
    dmgBonus: 46.6,
    weaponName: 'Обряд вечного течения',
    weaponBaseAtk: 542,
    setName: 'Охотник Сумеречного двора',
    totalCv: 205.2,
    talents: [10, 8, 9],
  }),
  ...(BENCHMARK_BY_ID.get(10000089)?.build ? [BENCHMARK_BY_ID.get(10000089)!.build] : []),
  ...(BENCHMARK_BY_ID.get(10000032)?.build ? [BENCHMARK_BY_ID.get(10000032)!.build] : []),
  ...(BENCHMARK_BY_ID.get(10000047)?.build ? [BENCHMARK_BY_ID.get(10000047)!.build] : []),
  ...(BENCHMARK_BY_ID.get(10000103)?.build ? [BENCHMARK_BY_ID.get(10000103)!.build] : []),
];

const DEMO_CARD: GenshinPlayerCard = {
  uid: 'demo',
  region: 'DEMO',
  nickname: 'Демо-стенд',
  signature: null,
  ar: 60,
  worldLevel: 9,
  achievements: 1200,
  maxFriendship: 20,
  abyssLabel: '12-3 · ★36',
  abyssFloor: 12,
  abyssChamber: 3,
  abyssStars: 36,
  theaterLabel: null,
  theaterAct: 0,
  theaterStars: null,
  stygianIndex: null,
  avatarUrl: null,
  namecardUrl: null,
  showcaseHidden: false,
  previews: [],
  characters: [...DEMO_ROSTER],
  avgCv: 207.8,
  avgCvWithCirclet: 270.0,
  avgCvFull: 381.0,
  avgBuildScore: 88,
  bestCharacter: null,
  totalCrowns: 4,
  fiveStarCount: 5,
  abyssDetail: null,
};

interface CompactTeamPick {
  source: 'roster' | 'f2p';
  avatarId: number;
  cons: number;
}

interface CompactRosterItem {
  avatarId: number;
  name: string;
  level: number;
  cons: number;
  elementLabel: string;
  elementColor: string;
  totalCv: number;
  critRate: number;
  critDmg: number;
  weaponName: string;
  weaponRefinement: number;
  hasSignature: boolean;
  setsShort: string;
  source: RosterEntrySource;
  bestHybrid: CompactTeamPick[];
  bestF2p: CompactTeamPick[];
  bestRoster: CompactTeamPick[];
}

interface CompactAccountDpsRow {
  avatarId: number;
  name: string;
  elementColor: string;
  level: number;
  cons: number;
  source: RosterEntrySource;
  hasSignature: boolean;
  weaponRefinement: number;
  totalCv: number;
  accountDps: number;
  fairC0Dps: number;
  benchmarkDps: number;
  teamLabel: string;
  teammates: { name: string; cons: number; source: 'account' | 'f2p' | 'benchmark' }[];
  isEstimated: boolean;
}

function buildRosterSnapshot(
  card: GenshinPlayerCard,
  sources: Readonly<Record<number, RosterEntrySource>>,
  selectedAvatarId?: number | null,
): {
  roster: CompactRosterItem[];
  topAccountDps: CompactAccountDpsRow[];
  initialCarryId: number;
  initialTeam: CompactTeamPick[];
  initialResult: CustomSquadResult;
  initialPriorities: SubstatRollPriority[];
} {
  const chars = card.characters;
  const byId = new Map(chars.map((c) => [c.avatarId, c]));
  const evals = evaluateAccountDps(card);
  const evalById = new Map(evals.map((e) => [e.avatarId, e]));

  const defaultCarry =
    (selectedAvatarId ? byId.get(selectedAvatarId) : undefined) ??
    byId.get(evals[0]?.avatarId ?? 0) ??
    chars[0]!;

  // Подсчитываем предрассчитанные автопачки для всех героев ростера (ограничено 200).
  const roster: CompactRosterItem[] = chars.map((c) => {
    const sig = detectSignatureWeapon(c.avatarId, c.weapon);
    const ev = evalById.get(c.avatarId);
    const bestHybrid: CompactTeamPick[] =
      ev?.accountAbs.teammates.map((m) => ({
        source: m.source === 'f2p' ? 'f2p' : 'roster',
        avatarId: m.avatarId,
        cons: m.cons,
      })) ?? pickBestTeamForCarry(c, chars, 'hybrid');
    const bestF2p: CompactTeamPick[] =
      ev?.fairC0.teammates.map((m) => ({
        source: 'f2p',
        avatarId: m.avatarId,
        cons: m.cons,
      })) ?? pickBestTeamForCarry(c, chars, 'f2p');
    const bestRoster = pickBestTeamForCarry(c, chars, 'roster-only');
    return {
      avatarId: c.avatarId,
      name: c.name,
      level: c.level,
      cons: c.constellationsUnlocked,
      elementLabel: c.element.label,
      elementColor: c.element.color,
      totalCv: c.totalCv,
      critRate: c.stats.critRate,
      critDmg: c.stats.critDmg,
      weaponName: c.weapon?.name ?? '—',
      weaponRefinement: c.weapon?.refinement ?? 1,
      hasSignature: sig.matched,
      setsShort: c.sets.length > 0 ? c.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') : 'без сета',
      source: sources[c.avatarId] ?? 'enka',
      bestHybrid,
      bestF2p,
      bestRoster,
    };
  });

  const topAccountDps: CompactAccountDpsRow[] = evals.slice(0, 30).map((ev) => {
    const ch = byId.get(ev.avatarId);
    return {
      avatarId: ev.avatarId,
      name: ev.name,
      elementColor: ch?.element.color ?? '#f5c451',
      level: ch?.level ?? 90,
      cons: ev.cons,
      source: sources[ev.avatarId] ?? 'enka',
      hasSignature: ev.hasSignatureWeapon,
      weaponRefinement: ev.weaponRefinement ?? 1,
      totalCv: ch?.totalCv ?? 0,
      accountDps: ev.accountAbs.dps,
      fairC0Dps: ev.fairC0.dps,
      benchmarkDps: ev.benchmarkAbs.dps,
      teamLabel: ev.accountAbs.teamLabel,
      teammates: ev.accountAbs.teammates.map((m) => ({
        name: m.name,
        cons: m.cons,
        source: m.source ?? 'account',
      })),
      isEstimated: ev.isEstimatedTemplate,
    };
  });

  const carryItem = roster.find((r) => r.avatarId === defaultCarry.avatarId) ?? roster[0]!;
  const initialTeam = carryItem.bestHybrid;
  const initialSupports: CustomSupportSlotInput[] = [];
  for (const pick of initialTeam) {
    if (pick.source === 'f2p') {
      const f = F2P_BY_ID.get(pick.avatarId)?.build;
      if (f) initialSupports.push({ char: f, cons: pick.cons, setOverride: 'own', isBenchmark: true });
    } else {
      const ch = byId.get(pick.avatarId);
      if (ch) initialSupports.push({ char: ch, cons: ch.constellationsUnlocked, setOverride: 'own', isBenchmark: false });
    }
  }

  const initialInput: CustomSquadInput = {
    carry: defaultCarry,
    carryCons: defaultCarry.constellationsUnlocked,
    carryWeaponMode: 'own',
    carryRefinement: defaultCarry.weapon?.refinement ?? 1,
    includeSigPassive: true,
    carrySetOverride: 'own',
    supports: initialSupports,
    enemyLevel: 90,
    enemyResPct: 10,
  };
  const initialResult = evaluateCustomSquad(initialInput);
  const initialPriorities = computeSubstatPriorities(initialInput);

  return { roster, topAccountDps, initialCarryId: defaultCarry.avatarId, initialTeam, initialResult, initialPriorities };
}

const BUILDER_STYLE = `
[hidden] { display: none !important; }
.gb-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-top: 0.65rem; }
.gb-note { margin: 0.4rem 0 0; font-family: var(--mono); font-size: 0.61rem; color: var(--faint); max-width: 82ch; }
.gb-import-bar {
  margin-top: 0.9rem; padding: 0.82rem 1.05rem; border-radius: 18px;
  border: 1px dashed rgba(245, 196, 81, 0.36); background: rgba(10, 15, 29, 0.72);
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
  transition: border-color 0.16s, background 0.16s;
}
.gb-import-bar.drag { border-color: var(--gold); background: rgba(245, 196, 81, 0.12); }
.gb-uid-form { display: flex; gap: 0.42rem; align-items: center; flex-wrap: wrap; }
.gb-uid-form input[type="search"] {
  width: 210px; padding: 0.46rem 0.88rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: #070c19; color: var(--ink); font-family: var(--mono); font-size: 0.72rem;
}
.gb-uid-form input[type="search"]:focus { outline: none; border-color: var(--gold); }
.gb-toolbar { display: flex; gap: 0.42rem; align-items: center; flex-wrap: wrap; margin-top: 0.65rem; }
.gb-import-info { margin-top: 0.5rem; font-family: var(--mono); font-size: 0.61rem; color: var(--muted); display: flex; gap: 0.65rem; flex-wrap: wrap; align-items: center; }
.gb-layout { display: grid; grid-template-columns: minmax(0, 1.32fr) minmax(320px, 0.88fr); gap: 1rem; margin-top: 0.9rem; align-items: start; }
.gb-slots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.8rem; }
.gb-slot {
  padding: 0.95rem 1.05rem; border-radius: 18px; border: 1px solid var(--line); background: var(--card);
  backdrop-filter: blur(16px); display: grid; gap: 0.62rem;
}
.gb-slot.carry { border-color: rgba(245, 196, 81, 0.52); background: linear-gradient(160deg, rgba(245, 196, 81, 0.08), rgba(8, 13, 25, 0.86)); }
.gb-slot-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.gb-slot-role { font-family: var(--mono); font-size: 0.57rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--faint); }
.gb-slot.carry .gb-slot-role { color: var(--gold); }
.gb-slot-meta { font-family: var(--mono); font-size: 0.6rem; color: var(--muted); min-height: 1em; }
.gb-field { display: grid; gap: 0.24rem; }
.gb-field label { font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--faint); }
.gb-field select, .gb-field input[type="number"], .gb-field input[type="search"] {
  width: 100%; padding: 0.48rem 0.68rem; border-radius: 11px;
  border: 1px solid var(--line-hi); background: #0a1020; color: var(--ink); font: 400 0.8rem/1.3 var(--sans);
}
.gb-row-wep { display: grid; grid-template-columns: minmax(0, 1.85fr) minmax(66px, 0.58fr); gap: 0.45rem; }
.gb-help { margin-top: 0.42rem; font-size: 0.75rem; color: var(--muted); }
.gb-help summary { cursor: pointer; font-family: var(--mono); font-size: 0.6rem; color: var(--el); }
.gb-help ol { margin: 0.45rem 0 0; padding-left: 1.25rem; display: grid; gap: 0.25rem; line-height: 1.45; }
.gb-help a { color: var(--gold); text-decoration: underline; text-underline-offset: 2px; }
.gb-field select:focus, .gb-field input:focus { outline: none; border-color: var(--el); }
.gb-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.gb-row3 { display: grid; grid-template-columns: 1.25fr 0.75fr 0.75fr; gap: 0.45rem; }
.gb-check { display: inline-flex; align-items: center; gap: 0.42rem; font-size: 0.73rem; color: var(--muted); cursor: pointer; }
.gb-check input { accent-color: var(--gold); width: 14px; height: 14px; }
.gb-adv {
  margin-top: 0.85rem; border-radius: 18px; border: 1px solid var(--line); background: var(--card); overflow: hidden;
}
.gb-adv summary {
  padding: 0.82rem 1.08rem; cursor: pointer; list-style: none; display: flex; align-items: center; justify-content: space-between;
  font-family: var(--display); font-size: 0.82rem;
}
.gb-adv summary::-webkit-details-marker { display: none; }
.gb-adv-body { padding: 0.2rem 1.08rem 1rem; display: grid; gap: 0.8rem; border-top: 1px solid var(--line); }
.gb-enemy-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.65rem; padding-top: 0.65rem; }
.gb-buff-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.5rem; }
.gb-result {
  position: sticky; top: 72px; padding: 1.15rem 1.22rem; border-radius: 22px;
  border: 1px solid var(--line-hi); background: rgba(7, 12, 24, 0.9); backdrop-filter: blur(20px);
  display: grid; gap: 0.85rem;
}
.gb-dps-box { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap; }
.gb-dps-num { font-family: var(--display); font-size: clamp(1.75rem, 2.8vw, 2.35rem); font-weight: 700; color: var(--gold); line-height: 1.02; }
.gb-dps-sub { margin-top: 0.28rem; font-family: var(--mono); font-size: 0.63rem; color: var(--muted); }
.gb-delta {
  padding: 0.34rem 0.68rem; border-radius: 12px; font-family: var(--mono); font-size: 0.68rem; font-weight: 600;
  border: 1px solid var(--line-hi); background: rgba(255,255,255,0.04); text-align: right;
}
.gb-delta.pos { color: #4ade80; border-color: rgba(74,222,128,0.45); background: rgba(74,222,128,0.1); }
.gb-delta.neg { color: #ef6c66; border-color: rgba(239,108,102,0.45); background: rgba(239,108,102,0.1); }
.gb-mults { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45rem; }
.gb-mult { padding: 0.52rem 0.68rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.028); }
.gb-mult span { display: block; font-family: var(--mono); font-size: 0.54rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--faint); }
.gb-mult b { display: block; margin-top: 0.14rem; font-family: var(--mono); font-size: 0.8rem; color: var(--ink); }
.gb-mult small { display: block; font-family: var(--mono); font-size: 0.55rem; color: #ff9f43; }
.gb-sec-title { font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--faint); margin-bottom: 0.38rem; }
.gb-contribs { display: grid; gap: 0.48rem; }
.gb-cb-top { display: flex; justify-content: space-between; gap: 0.5rem; font-size: 0.76rem; }
.gb-cb-top span { font-family: var(--mono); font-size: 0.66rem; color: var(--gold); }
.gb-cb-track { height: 7px; border-radius: 999px; background: rgba(255,255,255,0.07); overflow: hidden; margin-top: 3px; }
.gb-cb-track i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--el), var(--gold)); }
.gb-pills { display: flex; flex-wrap: wrap; gap: 0.32rem; }
.gb-pill {
  padding: 0.16rem 0.5rem; border-radius: 999px; font-family: var(--mono); font-size: 0.55rem;
  border: 1px solid var(--line); background: rgba(255,255,255,0.035); color: var(--muted);
}
.gb-pill.gold { border-color: rgba(245,196,81,0.5); color: var(--gold); background: rgba(245,196,81,0.11); }
.gb-pill.cyan { border-color: rgba(79,195,255,0.48); color: #7dd3fc; background: rgba(79,195,255,0.1); }
.gb-err { padding: 0.5rem 0.72rem; border-radius: 10px; border: 1px solid rgba(239,108,102,0.5); background: rgba(239,108,102,0.12); color: #fca5a5; font-size: 0.74rem; }
.gb-top-row { cursor: pointer; transition: background 0.14s; }
.gb-top-row:hover { background: rgba(255, 255, 255, 0.04); }
.gb-src {
  display: inline-block; margin-left: 0.32rem; padding: 0.06rem 0.36rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.52rem; border: 1px solid var(--line); color: var(--faint);
}
.gb-src.f2p { border-color: rgba(94, 234, 212, 0.42); color: #5eead4; }
.gb-src.good { border-color: rgba(196, 139, 255, 0.45); color: #d8b4fe; }
.gb-src.archive { border-color: rgba(96, 165, 250, 0.45); color: #93c5fd; }
@media (max-width: 1080px) {
  .gb-layout { grid-template-columns: 1fr; }
  .gb-result { position: static; }
}
@media (max-width: 720px) {
  .gb-slots, .gb-enemy-grid { grid-template-columns: 1fr; }
  .gb-buff-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
`;

export const GENSHIN_BUILDER_CLIENT_SCRIPT = String.raw`(function () {
  var dataEl = document.getElementById('gbInitData');
  if (!dataEl) return;
  var init = JSON.parse(dataEl.textContent || '{}');
  var roster = init.roster || [];
  var topDpsRows = init.topAccountDps || [];
  var f2pList = init.f2p || [];
  var benchmarks = init.benchmarks || [];
  var extraChars = init.extraChars || [];
  var supWepDefaults = init.supWepDefaults || {};
  var sigs = init.signatures || {};
  var baseRoster = roster.slice();
  var baseTopDps = topDpsRows.slice();
  var importToken = null;
  var lastRawJsonText = null;
  var STORAGE_KEY = 'gigabot_genshin_good_v1';

  var rosterMap = {};
  var f2pMap = {};
  var benchMap = {};
  var extraMap = {};
  f2pList.forEach(function (f) { f2pMap[String(f.avatarId)] = f; });
  benchmarks.forEach(function (b) { benchMap[String(b.avatarId)] = b; });
  extraChars.forEach(function (x) { extraMap[String(x.avatarId)] = x; });
  function rebuildRosterMap() {
    rosterMap = {};
    roster.forEach(function (r) { rosterMap[String(r.avatarId)] = r; });
  }
  rebuildRosterMap();

  var carrySel = document.getElementById('gbCarrySel');
  var carryCons = document.getElementById('gbCarryCons');
  var carryWMode = document.getElementById('gbCarryWMode');
  var carryRef = document.getElementById('gbCarryRef');
  var carrySigPass = document.getElementById('gbCarrySigPass');
  var carrySet = document.getElementById('gbCarrySet');
  var carryTal = document.getElementById('gbCarryTal');
  var carryMeta = document.getElementById('gbCarryMeta');
  var enemyLv = document.getElementById('gbEnemyLv');
  var enemyRes = document.getElementById('gbEnemyRes');
  var enemyResVal = document.getElementById('gbEnemyResVal');
  var rotSec = document.getElementById('gbRotSec');
  var dupWarn = document.getElementById('gbDupWarn');
  var errBox = document.getElementById('gbErrBox');
  var statusEl = document.getElementById('gbStatus');
  var rosterBadge = document.getElementById('gbRosterBadge');
  var importWarn = document.getElementById('gbImportWarn');
  var clearImportBtn = document.getElementById('gbClearImportBtn');
  var restoreBtn = document.getElementById('gbRestoreBtn');
  var preferEnkaEl = document.getElementById('gbPreferEnka');
  var topBody = document.getElementById('gbTopDpsBody');
  var topCountEl = document.getElementById('gbTopDpsCount');
  if (!carrySel) return;

  var supEls = [0, 1, 2].map(function (i) {
    return {
      search: document.getElementById('gbSupSearch' + i),
      sel: document.getElementById('gbSupSel' + i),
      cons: document.getElementById('gbSupCons' + i),
      set: document.getElementById('gbSupSet' + i),
      wep: document.getElementById('gbSupWep' + i),
      ref: document.getElementById('gbSupRef' + i),
      meta: document.getElementById('gbSupMeta' + i),
    };
  });

  var buffKeys = ['atkPct', 'flatAtk', 'dmgPct', 'em', 'critRate', 'critDmg', 'resShred', 'defShred'];
  var lastResult = init.initialResult || null;
  var lastPriorities = init.initialPriorities || [];
  var inventoryCount = 0;
  var abyssLink = document.getElementById('gbAbyssLink');
  var erWarnEl = document.getElementById('gbErWarn');
  var prioEl = document.getElementById('gbPrios');
  var pvBody = document.getElementById('gbPullValBody');
  var pvBtn = document.getElementById('gbPullValBtn');
  var artOptBtn = document.getElementById('gbArtOptBtn');
  var artOptBody = document.getElementById('gbArtOptBody');
  var artOptLock = document.getElementById('gbArtLock');
  var artOptEr = document.getElementById('gbArtMinEr');
  var artOptHint = document.getElementById('gbArtHint');
  var baseline = null;
  var timer = null;
  var activeCtrl = null;
  var reimporting = false;

  function fmtInt(v) { return Math.round(Number(v) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function srcText(src) { return src === 'good' ? 'GOOD' : src === 'archive' ? 'архив' : 'стенд'; }
  function mk(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = String(txt);
    return d;
  }

  function fillOneSupportSelect(s, query) {
    if (!s.sel) return;
    var q = String(query || '').trim().toLowerCase().replace(/ё/g, 'е');
    var match = function (txt) { return !q || txt.toLowerCase().replace(/ё/g, 'е').indexOf(q) !== -1; };
    var prev = s.sel.value;
    var frag = document.createDocumentFragment();
    var emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = q ? '— Показаны совпадения —' : '— Пустой слот —';
    frag.appendChild(emptyOpt);

    var addGroup = function (label, items) {
      if (!items.length) return;
      var og = document.createElement('optgroup');
      og.label = label + ' (' + items.length + ')';
      items.forEach(function (it) {
        var o = document.createElement('option');
        o.value = it.val;
        o.textContent = it.txt;
        og.appendChild(o);
      });
      frag.appendChild(og);
    };

    var mineItems = roster
      .filter(function (r) { return ('roster:' + r.avatarId) === prev || match(r.name + ' ' + r.elementLabel); })
      .map(function (r) { return { val: 'roster:' + r.avatarId, txt: r.name + ' (C' + r.cons + ' · ур.' + r.level + ' · ' + srcText(r.source) + ')' }; });
    var f2pItems = f2pList
      .filter(function (f) { return ('f2p:' + f.avatarId) === prev || match(f.name + ' ' + f.element + ' ' + f.role); })
      .map(function (f) { return { val: 'f2p:' + f.avatarId, txt: f.name + ' (F2P C' + f.cons + ' · ' + f.role + ')' }; });
    var benchItems = benchmarks
      .filter(function (b) { return ('benchmark:' + b.avatarId) === prev || match(b.name + ' ' + b.element + ' ' + b.role); })
      .map(function (b) { return { val: 'benchmark:' + b.avatarId, txt: b.name + ' (' + b.element + ' · ' + b.role + ')' }; });
    var extraItems = extraChars
      .filter(function (x) { return ('extra:' + x.avatarId) === prev || match(x.name + ' ' + x.element); })
      .map(function (x) { return { val: 'extra:' + x.avatarId, txt: x.name + ' (' + x.element + ' · резонанс/сет/оруж.)' }; });

    addGroup(importToken ? 'Загруженный ростер' : init.isDemo ? 'Демо-витрина' : 'Мой ростер', mineItems);
    addGroup('База F2P 4★', f2pItems);
    addGroup('Эталонные саппорты', benchItems);
    addGroup('Все остальные персонажи', extraItems);

    s.sel.replaceChildren(frag);
    if (prev) s.sel.value = prev;
  }

  function populateSelects(selectedCarryId) {
    var carryOpts = roster.map(function (r) {
      var o = document.createElement('option');
      o.value = String(r.avatarId);
      o.textContent = r.name + ' · C' + r.cons + (r.hasSignature ? ' ★' : '') + ' · ур.' + r.level + ' (' + r.totalCv.toFixed(0) + ' CV · ' + srcText(r.source) + ')';
      if (String(r.avatarId) === String(selectedCarryId)) o.selected = true;
      return o;
    });
    carrySel.replaceChildren.apply(carrySel, carryOpts);

    supEls.forEach(function (s) {
      fillOneSupportSelect(s, s.search ? s.search.value : '');
    });
  }

  function renderTopTable() {
    if (!topBody) return;
    if (topCountEl) topCountEl.textContent = 'топ-' + topDpsRows.length + ' из ' + roster.length + ' героев · клик загружает в слоты';
    var trs = topDpsRows.map(function (row, idx) {
      var tr = mk('tr', 'gb-top-row');
      tr.appendChild(mk('td', 'num', String(idx + 1)));

      var tdName = document.createElement('td');
      var b = mk('b', '', row.name);
      b.style.color = row.elementColor;
      tdName.appendChild(b);
      tdName.appendChild(document.createTextNode(' C' + row.cons + ' · ' + row.level));
      if (row.hasSignature) {
        var st = mk('span', '', ' ★R' + row.weaponRefinement);
        st.style.color = 'var(--gold)';
        tdName.appendChild(st);
      }
      tdName.appendChild(mk('span', 'gb-src ' + row.source, srcText(row.source)));
      tr.appendChild(tdName);

      var tdTeam = document.createElement('td');
      if (row.teammates && row.teammates.length) {
        row.teammates.forEach(function (m, mi) {
          if (mi > 0) tdTeam.appendChild(document.createTextNode(' · '));
          tdTeam.appendChild(document.createTextNode(m.name + ' C' + m.cons));
          if (m.source === 'f2p') tdTeam.appendChild(mk('span', 'gb-src f2p', 'F2P'));
        });
      } else {
        tdTeam.textContent = row.teamLabel || 'Соло';
      }
      tr.appendChild(tdTeam);

      tr.appendChild(mk('td', 'num', row.totalCv.toFixed(1) + ' CV'));
      var tdAcc = mk('td', 'num', fmtInt(row.accountDps) + '/с');
      tdAcc.style.color = 'var(--gold)';
      tdAcc.style.fontWeight = '700';
      tr.appendChild(tdAcc);
      tr.appendChild(mk('td', 'num', fmtInt(row.fairC0Dps) + '/с'));
      tr.appendChild(mk('td', 'num', fmtInt(row.benchmarkDps) + '/с'));

      tr.addEventListener('click', function () {
        carrySel.value = String(row.avatarId);
        applyTeamForCarry(row.avatarId, 'hybrid');
        runSimulate();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      return tr;
    });
    topBody.replaceChildren.apply(topBody, trs);
  }

  function updateSlotMeta() {
    var cid = String(carrySel.value || '');
    var rc = rosterMap[cid];
    var sig = sigs[cid];
    if (carryMeta && rc) {
      var parts = [rc.weaponName + ' R' + rc.weaponRefinement];
      if (rc.hasSignature) parts.push('★ своя сигна');
      else if (sig) parts.push('сигна: ' + sig.name);
      parts.push(rc.totalCv.toFixed(1) + ' CV');
      parts.push(rc.critRate.toFixed(0) + '/' + rc.critDmg.toFixed(0));
      parts.push(srcText(rc.source));
      carryMeta.textContent = parts.join(' · ');
    }
    var seen = {};
    if (cid) seen[cid] = true;
    var hasDup = false;
    supEls.forEach(function (s) {
      if (!s.sel || !s.meta) return;
      var raw = String(s.sel.value || '');
      if (!raw) { s.meta.textContent = 'Слот пуст'; return; }
      var split = raw.split(':');
      var src = split[0], id = split[1];
      if (seen[id]) hasDup = true;
      seen[id] = true;
      if (src === 'roster' && rosterMap[id]) {
        var r = rosterMap[id];
        s.meta.textContent = 'Мой (' + srcText(r.source) + ') · ' + r.weaponName + ' R' + r.weaponRefinement + ' · ' + r.setsShort;
      } else if (src === 'f2p' && f2pMap[id]) {
        var f = f2pMap[id];
        s.meta.textContent = 'База F2P 4★ · ' + f.element + ' · ' + f.role;
      } else if (src === 'benchmark' && benchMap[id]) {
        var b = benchMap[id];
        s.meta.textContent = 'Эталон lv.90 · ' + b.element + ' · ' + b.role;
      } else if (extraMap[id]) {
        var x = extraMap[id];
        s.meta.textContent = x.element + ' · учитываются резонанс, 4pc сет и выбранное оружие';
      } else {
        s.meta.textContent = '';
      }
    });
    if (dupWarn) dupWarn.hidden = !hasDup;
  }

  function applyTeamForCarry(avatarId, mode) {
    var rc = rosterMap[String(avatarId)];
    if (!rc) return;
    if (mode === 'f2p') {
      carryCons.value = '0';
      carryWMode.value = 'nosig';
      carrySigPass.checked = false;
      carryTal.value = '10';
    } else {
      carryCons.value = String(rc.cons);
      carryWMode.value = 'own';
      carryRef.value = String(rc.weaponRefinement || 1);
      carrySigPass.checked = true;
      carryTal.value = '';
    }
    carrySet.value = 'own';
    var team = mode === 'f2p' ? (rc.bestF2p || []) : mode === 'roster' ? (rc.bestRoster || []) : (rc.bestHybrid || []);
    supEls.forEach(function (s, idx) {
      if (s.search && s.search.value) {
        s.search.value = '';
        fillOneSupportSelect(s, '');
      }
      var pick = team[idx];
      if (!pick) {
        s.sel.value = '';
        s.cons.value = '0';
        s.set.value = 'own';
        if (s.wep) s.wep.value = 'own';
        if (s.ref) s.ref.value = '1';
        return;
      }
      if (pick.source === 'f2p' && f2pMap[String(pick.avatarId)]) {
        s.sel.value = 'f2p:' + pick.avatarId;
        s.cons.value = String(f2pMap[String(pick.avatarId)].cons);
        s.set.value = 'own';
        if (s.wep) s.wep.value = 'own';
        if (s.ref) s.ref.value = '1';
      } else if (rosterMap[String(pick.avatarId)]) {
        s.sel.value = 'roster:' + pick.avatarId;
        s.cons.value = String(rosterMap[String(pick.avatarId)].cons);
        s.set.value = 'own';
        if (s.wep) s.wep.value = 'own';
        if (s.ref) s.ref.value = String(rosterMap[String(pick.avatarId)].weaponRefinement || 1);
      } else {
        s.sel.value = '';
        s.cons.value = '0';
        s.set.value = 'own';
        if (s.wep) s.wep.value = 'own';
        if (s.ref) s.ref.value = '1';
      }
    });
    updateSlotMeta();
  }

  function renderResult(res) {
    if (!res || !res.breakdown || !res.multipliers) return;
    lastResult = res;
    var bd = res.breakdown;
    var mu = res.multipliers;
    var dpsEl = document.getElementById('gbDpsNum');
    var subEl = document.getElementById('gbDpsSub');
    var fairEl = document.getElementById('gbFairRef');
    var teamEl = document.getElementById('gbTeamLine');
    if (dpsEl) dpsEl.textContent = fmtInt(bd.dps) + '/с';
    if (subEl) subEl.textContent = fmtInt(bd.rotationDmg) + ' за ' + mu.rotSec + ' с · ' + res.activeWeaponLabel;
    if (fairEl) fairEl.textContent = 'Честный C0 · F2P (эталон оруж.): ' + fmtInt(res.fairC0Ref) + '/с';
    if (teamEl) teamEl.textContent = bd.teamLabel;
    if (erWarnEl) {
      if (typeof res.erDeficit === 'number' && res.erDeficit > 0) {
        erWarnEl.textContent = '⚠ ВЭ ниже цели на ' + res.erDeficit.toFixed(0) + '% (рек. ' + res.recommendedEr + '%) → с учётом ВЭ: ~' + fmtInt(res.erAdjustedDps) + '/с';
        erWarnEl.hidden = false;
      } else {
        erWarnEl.hidden = true;
      }
    }

    var deltaEl = document.getElementById('gbDeltaBox');
    if (deltaEl) {
      if (!baseline) {
        deltaEl.hidden = true;
      } else {
        var diff = Math.round(bd.dps - baseline.dps);
        var pct = baseline.dps > 0 ? ((diff / baseline.dps) * 100) : 0;
        var sign = diff > 0 ? '+' : '';
        deltaEl.hidden = false;
        deltaEl.className = 'gb-delta' + (diff > 0 ? ' pos' : diff < 0 ? ' neg' : '');
        deltaEl.replaceChildren(
          mk('div', '', sign + pct.toFixed(1) + '% (' + sign + fmtInt(diff) + '/с)'),
          mk('div', '', 'база: ' + fmtInt(baseline.dps) + '/с'),
        );
      }
    }

    var multsEl = document.getElementById('gbMults');
    if (multsEl) {
      var cells = [
        { k: mu.scalingLabel, v: fmtInt(mu.effectiveBaseStat) },
        {
          k: 'Эфф. КШ / КУ (×' + mu.critMult.toFixed(2) + ')',
          v: mu.effectiveCrRaw.toFixed(1) + '% / ' + mu.effectiveCd.toFixed(1) + '%',
          warn: mu.crOvercap > 0.5 ? 'Перекап КШ +' + mu.crOvercap.toFixed(1) + '%' : '',
        },
        { k: 'Бонус урона', v: '+' + mu.dmgBonusPct.toFixed(1) + '%' },
        { k: mu.reactionLabel || 'Реакция', v: '×' + mu.reactionMult.toFixed(2) },
        { k: 'Множ. DEF', v: '×' + mu.defMult.toFixed(3) },
        { k: 'Множ. RES', v: '×' + mu.resMult.toFixed(3) },
      ];
      multsEl.replaceChildren.apply(
        multsEl,
        cells.map(function (c) {
          var box = mk('div', 'gb-mult');
          box.appendChild(mk('span', '', c.k));
          box.appendChild(mk('b', '', c.v));
          if (c.warn) box.appendChild(mk('small', '', c.warn));
          return box;
        }),
      );
    }

    var cbEl = document.getElementById('gbContribs');
    if (cbEl) {
      var list = (res.contributions || []).slice().sort(function (a, b) { return b.dpsGain - a.dpsGain; });
      if (!list.length) {
        cbEl.replaceChildren(mk('div', 'gb-slot-meta', 'Добавь саппортов в слоты 2–4, чтобы увидеть вклад каждого.'));
      } else {
        var maxGain = Math.max(1, list.reduce(function (m, x) { return Math.max(m, Math.abs(x.dpsGain)); }, 1));
        cbEl.replaceChildren.apply(
          cbEl,
          list.map(function (c) {
            var row = mk('div');
            var top = mk('div', 'gb-cb-top');
            var lbl = mk('b', '', c.name + ' C' + c.cons + (c.isBenchmark ? ' · шабл.' : ' · мой'));
            var sgn = c.dpsGain >= 0 ? '+' : '';
            var val = mk('span', '', sgn + fmtInt(c.dpsGain) + '/с (' + sgn + c.pctGain.toFixed(1) + '%)');
            top.appendChild(lbl);
            top.appendChild(val);
            var track = mk('div', 'gb-cb-track');
            var bar = mk('i');
            bar.style.width = Math.max(3, Math.round((Math.max(0, c.dpsGain) / maxGain) * 100)) + '%';
            track.appendChild(bar);
            row.appendChild(top);
            row.appendChild(track);
            if (c.summary) row.appendChild(mk('div', 'gb-slot-meta', c.summary));
            return row;
          }),
        );
      }
    }

    var pillsEl = document.getElementById('gbPills');
    if (pillsEl) {
      var nodes = [];
      (res.resonances || []).forEach(function (r) { nodes.push(mk('span', 'gb-pill cyan', r)); });
      (bd.activeConstellations || []).forEach(function (c) { nodes.push(mk('span', 'gb-pill gold', c)); });
      (bd.buffs || []).forEach(function (b) { nodes.push(mk('span', 'gb-pill', b)); });
      pillsEl.replaceChildren.apply(pillsEl, nodes.length ? nodes : [mk('span', 'gb-slot-meta', 'Активных доп. баффов нет.')]);
    }

    if (prioEl && Array.isArray(lastPriorities)) {
      var topP = lastPriorities.slice(0, 6);
      var maxP = Math.max(0.1, topP.reduce(function (m, x) { return Math.max(m, x.pctGain); }, 0.1));
      prioEl.replaceChildren.apply(
        prioEl,
        topP.map(function (p) {
          var row = mk('div');
          var top = mk('div', 'gb-cb-top');
          top.appendChild(mk('span', '', p.label + ' (' + p.rollText + ')'));
          var val = mk('span', '', '+' + p.pctGain.toFixed(2) + '% (+' + fmtInt(p.dpsGain) + ')');
          val.style.color = p.pctGain > 0 ? '#7dd3fc' : 'var(--faint)';
          top.appendChild(val);
          var trk = mk('div', 'gb-cb-track');
          var bar = mk('i');
          bar.style.width = (p.pctGain > 0 ? Math.max(3, Math.round((p.pctGain / maxP) * 100)) : 0) + '%';
          bar.style.background = '#4fc3ff';
          trk.appendChild(bar);
          row.appendChild(top);
          row.appendChild(trk);
          return row;
        }),
      );
    }
  }

  function buildPayload() {
    var supports = [];
    supEls.forEach(function (s) {
      var raw = String(s.sel.value || '');
      if (!raw) return;
      var parts = raw.split(':');
      var avatarId = parseInt(parts[1] || '0', 10);
      if (!avatarId) return;
      supports.push({
        source: parts[0] === 'roster' ? 'roster' : parts[0] === 'f2p' ? 'f2p' : parts[0] === 'extra' ? 'extra' : 'benchmark',
        avatarId: avatarId,
        cons: parseInt(s.cons.value || '0', 10) || 0,
        setOverride: s.set.value || 'own',
        weaponOverride: s.wep ? (s.wep.value || 'own') : 'own',
        weaponRefinement: s.ref ? (parseInt(s.ref.value || '1', 10) || 1) : 1,
      });
    });
    var customBuffs = {};
    buffKeys.forEach(function (k) {
      var inp = document.getElementById('gbBuff_' + k);
      if (!inp || inp.value === '') return;
      var n = parseFloat(inp.value);
      if (Number.isFinite(n) && n !== 0) customBuffs[k] = n;
    });
    var rotVal = rotSec && rotSec.value !== '' ? parseFloat(rotSec.value) : null;
    var talVal = carryTal && carryTal.value !== '' ? parseInt(carryTal.value, 10) : null;
    var payload = {
      uid: init.uid || 'demo',
      carryAvatarId: parseInt(carrySel.value || '0', 10),
      carryCons: parseInt(carryCons.value || '0', 10) || 0,
      carryWeaponMode: carryWMode.value || 'own',
      carryRefinement: parseInt(carryRef.value || '1', 10) || 1,
      includeSigPassive: Boolean(carrySigPass.checked),
      carrySetOverride: carrySet.value || 'own',
      carryTalentLevel: Number.isFinite(talVal) ? talVal : null,
      supports: supports,
      enemyLevel: parseInt(enemyLv.value || '90', 10) || 90,
      enemyResPct: parseFloat(enemyRes.value || '10') || 0,
      rotSecOverride: Number.isFinite(rotVal) ? rotVal : null,
      customBuffs: customBuffs,
    };
    if (importToken) payload.importToken = importToken;
    return payload;
  }

  function runSimulate() {
    updateSlotMeta();
    if (activeCtrl) activeCtrl.abort();
    activeCtrl = new AbortController();
    if (statusEl) statusEl.textContent = 'Считаю…';
    if (errBox) errBox.hidden = true;
    fetch('/api/genshin/simulate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(buildPayload()),
      signal: activeCtrl.signal,
    })
      .then(function (r) {
        return r.json().then(function (data) {
          if (r.status === 410 && lastRawJsonText && !reimporting) {
            reimporting = true;
            return uploadGoodText(lastRawJsonText, true).then(function () { reimporting = false; return null; });
          }
          if (!r.ok) throw new Error(data && data.error ? data.error : 'Ошибка расчёта');
          return data;
        });
      })
      .then(function (data) {
        if (!data) return;
        if (Array.isArray(data.priorities)) lastPriorities = data.priorities;
        renderResult(data);
        if (statusEl) statusEl.textContent = 'Актуально';
      })
      .catch(function (err) {
        reimporting = false;
        if (err && err.name === 'AbortError') return;
        if (statusEl) statusEl.textContent = '';
        if (errBox) {
          errBox.textContent = err && err.message ? err.message : 'Не удалось пересчитать DPS.';
          errBox.hidden = false;
        }
      });
  }

  function uploadGoodText(text, silentSave) {
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (_e) {
      if (errBox) { errBox.textContent = 'Файл не является корректным JSON.'; errBox.hidden = false; }
      return Promise.resolve();
    }
    if (statusEl) statusEl.textContent = 'Импортирую…';
    if (errBox) errBox.hidden = true;
    if (importWarn) importWarn.hidden = true;
    return fetch('/api/genshin/import-good', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        uid: init.isDemo ? '' : (init.uid || ''),
        preferEnka: preferEnkaEl ? Boolean(preferEnkaEl.checked) : true,
        data: parsed,
      }),
    })
      .then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok) throw new Error(data && data.error ? data.error : 'Ошибка импорта JSON');
          return data;
        });
      })
      .then(function (data) {
        importToken = data.importToken;
        inventoryCount = data.inventoryCount || 0;
        if (Array.isArray(data.initialPriorities)) lastPriorities = data.initialPriorities;
        if (abyssLink) abyssLink.href = '/genshin/abyss?import=' + encodeURIComponent(importToken);
        if (artOptHint) {
          artOptHint.textContent = inventoryCount > 0
            ? 'Загружено артефактов (4–5★, ур. ≥12): ' + inventoryCount
            : 'В этом файле нет инвентаря артефактов (нужен экспорт GOOD JSON из Inventory Kamera / Artiscan / Genshin Optimizer).';
        }
        lastRawJsonText = text;
        if (!silentSave && text.length <= 4200000) {
          try { localStorage.setItem(STORAGE_KEY, text); } catch (_e) {}
        }
        roster = data.roster || [];
        topDpsRows = data.topAccountDps || [];
        rebuildRosterMap();
        populateSelects(data.initialCarryId);
        applyTeamForCarry(data.initialCarryId, 'hybrid');
        if (data.initialResult) renderResult(data.initialResult);
        renderTopTable();
        if (rosterBadge) {
          rosterBadge.textContent = 'Импорт ' + data.sourceApp + ': ' + data.importedCount + ' героев' + (data.enkaMatchedCount > 0 ? ' (из Enka: ' + data.enkaMatchedCount + ')' : '');
        }
        var notes = [];
        if (data.skippedCharacters && data.skippedCharacters.length) {
          notes.push('Пропущено (' + data.skippedCharacters.length + '): ' + data.skippedCharacters.slice(0, 6).join(', '));
        }
        if (data.warnings && data.warnings.length) notes.push(data.warnings.slice(0, 2).join(' · '));
        if (importWarn && notes.length) {
          importWarn.textContent = notes.join(' · ');
          importWarn.hidden = false;
        }
        if (clearImportBtn) clearImportBtn.hidden = false;
        if (restoreBtn) restoreBtn.hidden = true;
        if (statusEl) statusEl.textContent = 'Импортировано ✓';
      })
      .catch(function (err) {
        if (statusEl) statusEl.textContent = '';
        if (errBox) {
          errBox.textContent = err && err.message ? err.message : 'Не удалось импортировать файл.';
          errBox.hidden = false;
        }
      });
  }

  function handleFile(file) {
    if (!file) return;
    if (file.size > 5200000) {
      if (errBox) { errBox.textContent = 'Файл слишком большой (максимум 5 МБ).'; errBox.hidden = false; }
      return;
    }
    var reader = new FileReader();
    reader.onload = function () { uploadGoodText(String(reader.result || ''), false); };
    reader.onerror = function () {
      if (errBox) { errBox.textContent = 'Не удалось прочитать файл.'; errBox.hidden = false; }
    };
    reader.readAsText(file, 'utf-8');
  }

  var fileInp = document.getElementById('gbFileInput');
  var pickFileBtn = document.getElementById('gbPickFileBtn');
  var dropZone = document.getElementById('gbImportBar');
  if (pickFileBtn && fileInp) {
    pickFileBtn.addEventListener('click', function () { fileInp.value = ''; fileInp.click(); });
    fileInp.addEventListener('change', function () { handleFile(fileInp.files && fileInp.files[0]); });
  }
  if (dropZone) {
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('drag'); });
    dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('drag'); });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });
  }
  if (clearImportBtn) {
    clearImportBtn.addEventListener('click', function () {
      importToken = null;
      inventoryCount = 0;
      if (abyssLink) abyssLink.href = init.isDemo ? '/genshin/abyss' : '/genshin/abyss/' + encodeURIComponent(init.uid);
      if (artOptHint) artOptHint.textContent = 'Загрузи GOOD JSON выше, чтобы оптимизатор видел все артефакты инвентаря.';
      if (artOptBody) artOptBody.replaceChildren();
      lastRawJsonText = null;
      try { localStorage.removeItem(STORAGE_KEY); } catch (_e) {}
      roster = baseRoster.slice();
      topDpsRows = baseTopDps.slice();
      rebuildRosterMap();
      populateSelects(init.initialCarryId);
      applyTeamForCarry(init.initialCarryId, 'hybrid');
      renderTopTable();
      clearImportBtn.hidden = true;
      if (importWarn) importWarn.hidden = true;
      if (rosterBadge) rosterBadge.textContent = init.baseBadgeText || '';
      runSimulate();
    });
  }
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved && restoreBtn) {
      restoreBtn.hidden = false;
      restoreBtn.addEventListener('click', function () { uploadGoodText(saved, true); });
    }
  } catch (_e) {}

  var syncBtn = document.getElementById('gbSyncEnkaBtn');
  if (syncBtn && !init.isDemo) {
    syncBtn.addEventListener('click', function () {
      syncBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Обновляю стенд…';
      fetch('/api/genshin/roster/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ uid: init.uid }),
      })
        .then(function (r) {
          return r.json().then(function (data) {
            if (!r.ok) throw new Error(data && data.error ? data.error : 'Ошибка синхронизации');
            return data;
          });
        })
        .then(function (data) {
          importToken = null;
          baseRoster = data.roster || [];
          baseTopDps = data.topAccountDps || [];
          roster = baseRoster.slice();
          topDpsRows = baseTopDps.slice();
          rebuildRosterMap();
          populateSelects(data.initialCarryId);
          applyTeamForCarry(data.initialCarryId, 'hybrid');
          if (data.initialResult) renderResult(data.initialResult);
          renderTopTable();
          init.baseBadgeText = 'Ростер Enka: ' + roster.length + ' (стенд ' + data.showcaseCount + ' · архив ' + data.archivedCount + ')';
          if (rosterBadge) rosterBadge.textContent = init.baseBadgeText + ' · сохранено +' + data.syncedCount;
          if (statusEl) statusEl.textContent = 'Стенд сохранён ✓';
        })
        .catch(function (err) {
          if (errBox) { errBox.textContent = err && err.message ? err.message : 'Не удалось обновить стенд.'; errBox.hidden = false; }
          if (statusEl) statusEl.textContent = '';
        })
        .finally(function () { syncBtn.disabled = false; });
    });
  }

  function scheduleSim() {
    updateSlotMeta();
    clearTimeout(timer);
    timer = setTimeout(runSimulate, 130);
  }

  carrySel.addEventListener('change', function () {
    applyTeamForCarry(carrySel.value, 'hybrid');
    runSimulate();
  });
  carryWMode.addEventListener('change', function () {
    carrySigPass.checked = carryWMode.value !== 'nosig';
    scheduleSim();
  });
  [carryCons, carryRef, carrySigPass, carrySet, carryTal, enemyLv, rotSec].forEach(function (el) {
    if (el) el.addEventListener('change', scheduleSim);
  });
  if (enemyRes) {
    enemyRes.addEventListener('input', function () {
      if (enemyResVal) enemyResVal.textContent = enemyRes.value + '%';
      scheduleSim();
    });
  }
  supEls.forEach(function (s) {
    if (s.search) {
      s.search.addEventListener('input', function () {
        fillOneSupportSelect(s, s.search.value);
      });
    }
    if (s.sel) {
      s.sel.addEventListener('change', function () {
        var p = String(s.sel.value || '').split(':');
        if (p[0] === 'roster' && rosterMap[p[1]]) {
          s.cons.value = String(rosterMap[p[1]].cons);
          if (s.ref) s.ref.value = String(rosterMap[p[1]].weaponRefinement || 1);
        } else if (p[0] === 'f2p' && f2pMap[p[1]]) {
          s.cons.value = String(f2pMap[p[1]].cons);
          if (s.ref) s.ref.value = '1';
        } else {
          s.cons.value = '0';
          if (s.ref) s.ref.value = '1';
        }
        s.set.value = 'own';
        if (s.wep) s.wep.value = 'own';
        scheduleSim();
      });
    }
    if (s.wep) {
      s.wep.addEventListener('change', function () {
        var wid = s.wep.value || 'own';
        if (wid === 'own') {
          var p = String(s.sel.value || '').split(':');
          if (s.ref) s.ref.value = p[0] === 'roster' && rosterMap[p[1]] ? String(rosterMap[p[1]].weaponRefinement || 1) : '1';
        } else if (s.ref && supWepDefaults[wid]) {
          s.ref.value = String(supWepDefaults[wid]);
        }
        scheduleSim();
      });
    }
    if (s.ref) s.ref.addEventListener('change', scheduleSim);
    if (s.cons) s.cons.addEventListener('change', scheduleSim);
    if (s.set) s.set.addEventListener('change', scheduleSim);
  });
  buffKeys.forEach(function (k) {
    var inp = document.getElementById('gbBuff_' + k);
    if (inp) inp.addEventListener('input', scheduleSim);
  });

  var bestHybridBtn = document.getElementById('gbBestHybridBtn');
  var bestF2pBtn = document.getElementById('gbBestF2pBtn');
  var bestOwnBtn = document.getElementById('gbBestOwnBtn');
  if (bestHybridBtn) bestHybridBtn.addEventListener('click', function () { applyTeamForCarry(carrySel.value, 'hybrid'); runSimulate(); });
  if (bestF2pBtn) bestF2pBtn.addEventListener('click', function () { applyTeamForCarry(carrySel.value, 'f2p'); runSimulate(); });
  if (bestOwnBtn) bestOwnBtn.addEventListener('click', function () { applyTeamForCarry(carrySel.value, 'roster'); runSimulate(); });

  var pinBtn = document.getElementById('gbPinBtn');
  var unpinBtn = document.getElementById('gbUnpinBtn');
  if (pinBtn) {
    pinBtn.addEventListener('click', function () {
      if (!lastResult || !lastResult.breakdown) return;
      baseline = { dps: lastResult.breakdown.dps, label: lastResult.breakdown.teamLabel };
      if (unpinBtn) unpinBtn.hidden = false;
      renderResult(lastResult);
    });
  }
  if (unpinBtn) {
    unpinBtn.addEventListener('click', function () {
      baseline = null;
      unpinBtn.hidden = true;
      if (lastResult) renderResult(lastResult);
    });
  }
  var resetBtn = document.getElementById('gbResetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      enemyLv.value = '90';
      enemyRes.value = '10';
      if (enemyResVal) enemyResVal.textContent = '10%';
      rotSec.value = '';
      buffKeys.forEach(function (k) {
        var inp = document.getElementById('gbBuff_' + k);
        if (inp) inp.value = '';
      });
      applyTeamForCarry(carrySel.value, 'hybrid');
      runSimulate();
    });
  }
  var subTabs = Array.prototype.slice.call(document.querySelectorAll('[data-gbtab]'));
  var subPanels = Array.prototype.slice.call(document.querySelectorAll('[data-gbpanel]'));
  function loadPullValue() {
    if (!pvBody) return;
    pvBody.replaceChildren(mk('div', 'empty-box', 'Считаю прирост от конст, сигны и недостающих 5★ саппортов…'));
    var req = { uid: init.uid || 'demo', carryAvatarId: parseInt(carrySel.value || '0', 10) };
    if (importToken) req.importToken = importToken;
    fetch('/api/genshin/pull-value', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
    })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Ошибка'); return d; }); })
      .then(function (data) {
        var opts = data.options || [];
        if (!opts.length) {
          pvBody.replaceChildren(mk('div', 'empty-box', 'Доступных апгрейдов для этого героя не найдено.'));
          return;
        }
        var maxG = Math.max(1, opts.reduce(function (m, x) { return Math.max(m, x.dpsGain); }, 1));
        var kindLbl = { constellation: 'Конста', signature: 'Сигна', refinement: 'Пробужд.', support: '5★ саппорт' };
        var wrap = mk('div', 'gb-contribs');
        wrap.style.padding = '0.9rem 1.15rem';
        wrap.appendChild(mk('div', 'gb-slot-meta', 'База: ' + fmtInt(data.baseDps) + '/с (' + data.baseTeamLabel + ')'));
        opts.forEach(function (o, idx) {
          var row = mk('div');
          var top = mk('div', 'gb-cb-top');
          var left = mk('b', '', '#' + (idx + 1) + ' ' + o.label + ' ');
          left.appendChild(mk('span', 'gb-src ' + (o.kind === 'support' ? 'archive' : 'good'), kindLbl[o.kind] || o.kind));
          var sgn = o.dpsGain >= 0 ? '+' : '';
          var right = mk('span', '', sgn + o.pctGain.toFixed(1) + '% (' + sgn + fmtInt(o.dpsGain) + '/с → ' + fmtInt(o.newDps) + '/с)');
          right.style.color = o.dpsGain > 0 ? '#4ade80' : 'var(--muted)';
          top.appendChild(left);
          top.appendChild(right);
          var trk = mk('div', 'gb-cb-track');
          var bar = mk('i');
          bar.style.width = (o.dpsGain > 0 ? Math.max(3, Math.round((o.dpsGain / maxG) * 100)) : 0) + '%';
          trk.appendChild(bar);
          row.appendChild(top);
          row.appendChild(trk);
          row.appendChild(mk('div', 'gb-slot-meta', o.detail + ' · ' + o.teamLabel));
          wrap.appendChild(row);
        });
        pvBody.replaceChildren(wrap);
      })
      .catch(function (err) {
        pvBody.replaceChildren(mk('div', 'empty-box', err && err.message ? err.message : 'Не удалось рассчитать Pull Value.'));
      });
  }
  function runArtOptimize() {
    if (!artOptBody) return;
    if (!importToken || inventoryCount <= 0) {
      artOptBody.replaceChildren(mk('div', 'empty-box', 'Сначала загрузи файл GOOD JSON (Inventory Kamera / Artiscan / Genshin Optimizer) с инвентарём артефактов.'));
      return;
    }
    artOptBody.replaceChildren(mk('div', 'empty-box', 'Подбираю лучшие 5 кусков под выбранную пачку…'));
    var payload = buildPayload();
    payload.lockEquipped = Boolean(artOptLock && artOptLock.checked);
    payload.minEr = artOptEr && artOptEr.value !== '' ? (parseFloat(artOptEr.value) || 0) : 0;
    fetch('/api/genshin/optimize-artifacts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.error || 'Ошибка'); return d; }); })
      .then(function (data) {
        var box = mk('div');
        box.style.padding = '0.85rem 1.1rem';
        var sgn = data.dpsGain >= 0 ? '+' : '';
        var head = mk('div', 'gb-dps-sub', 'Было: ' + fmtInt(data.currentDps) + '/с (ВЭ ' + data.currentEr + '%, ' + data.currentSets + ') → Стало: ' + fmtInt(data.bestDps) + '/с (' + sgn + data.pctGain.toFixed(1) + '%, ВЭ ' + data.bestEr + '%, ' + data.bestSets + ') · проверено ' + data.testedCombos + ' комб.');
        head.style.color = data.dpsGain > 0 ? '#4ade80' : 'var(--muted)';
        head.style.marginBottom = '0.65rem';
        box.appendChild(head);
        if (!data.metMinEr) {
          box.appendChild(mk('div', 'gb-err', 'Ни одна из проверенных комбинаций не набрала заданный минимум ВЭ — показан лучший DPS.'));
        }
        var tbl = document.createElement('table');
        var thead = document.createElement('thead');
        var htr = document.createElement('tr');
        ['Слот', 'Статус', 'Сейчас', 'Поставить', 'Δ CV'].forEach(function (t) { htr.appendChild(mk('th', '', t)); });
        thead.appendChild(htr);
        tbl.appendChild(thead);
        var tb = document.createElement('tbody');
        (data.swaps || []).forEach(function (sw) {
          var tr = document.createElement('tr');
          tr.appendChild(mk('td', '', sw.slotShort));
          var st = mk('td', '', sw.changed ? (sw.fromOwner ? 'Снять с ' + sw.fromOwner : 'Заменить') : 'Оставить');
          st.style.color = sw.changed ? 'var(--gold)' : 'var(--faint)';
          tr.appendChild(st);
          var tdF = mk('td', '', sw.fromSummary);
          tdF.style.whiteSpace = 'normal';
          tdF.style.fontSize = '0.7rem';
          var tdT = mk('td', '', sw.toSummary);
          tdT.style.whiteSpace = 'normal';
          tdT.style.fontSize = '0.7rem';
          if (sw.changed) tdT.style.color = 'var(--ink)';
          tr.appendChild(tdF);
          tr.appendChild(tdT);
          var dc = (sw.cvDelta >= 0 ? '+' : '') + sw.cvDelta.toFixed(1);
          tr.appendChild(mk('td', 'num', dc));
          tb.appendChild(tr);
        });
        tbl.appendChild(tb);
        var sc = mk('div', 'scroll-x');
        sc.appendChild(tbl);
        box.appendChild(sc);
        artOptBody.replaceChildren(box);
      })
      .catch(function (err) {
        artOptBody.replaceChildren(mk('div', 'empty-box', err && err.message ? err.message : 'Ошибка оптимизатора.'));
      });
  }
  subTabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-gbtab');
      subTabs.forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-gbtab') === id); });
      subPanels.forEach(function (p) { p.hidden = p.getAttribute('data-gbpanel') !== id; });
      if (id === 'pullval') loadPullValue();
    });
  });
  if (pvBtn) pvBtn.addEventListener('click', loadPullValue);
  if (artOptBtn) artOptBtn.addEventListener('click', runArtOptimize);

  var copyBtn = document.getElementById('gbCopyBtn');
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener('click', function () {
      if (!lastResult || !lastResult.breakdown) return;
      var bd = lastResult.breakdown;
      var mu = lastResult.multipliers;
      var lines = [
        '**' + lastResult.carryName + ' C' + carryCons.value + '** — **' + fmtInt(bd.dps) + ' DPS** (' + fmtInt(bd.rotationDmg) + ' за ' + mu.rotSec + ' с)',
        'Отряд: ' + bd.teamLabel,
        'Оружие: ' + lastResult.activeWeaponLabel + ' · Эфф. ' + mu.effectiveCrRaw.toFixed(1) + '% / ' + mu.effectiveCd.toFixed(1) + '%',
      ];
      if (baseline) {
        var diff = Math.round(bd.dps - baseline.dps);
        var pct = baseline.dps > 0 ? (diff / baseline.dps) * 100 : 0;
        lines.push('Δ vs база: ' + (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% (' + (diff >= 0 ? '+' : '') + fmtInt(diff) + '/с)');
      }
      if (init.shareUrl) lines.push(init.shareUrl + '?char=' + lastResult.carryAvatarId);
      navigator.clipboard.writeText(lines.join('\n')).then(function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = 'Скопировано ✓';
        setTimeout(function () { copyBtn.textContent = old; }, 1600);
      });
    });
  }

  populateSelects(init.initialCarryId);
  applyTeamForCarry(init.initialCarryId, 'hybrid');
  renderTopTable();
  if (lastResult) renderResult(lastResult);
})();`;

function clampNum(v: unknown, lo: number, hi: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function parseCustomBuffs(raw: unknown): CustomBuffOverrides {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const out: CustomBuffOverrides = {};
  const setBounded = (key: keyof CustomBuffOverrides, lo: number, hi: number) => {
    const n = obj[key];
    if (typeof n === 'number' && Number.isFinite(n) && n !== 0) {
      out[key] = Math.max(lo, Math.min(hi, n));
    }
  };
  setBounded('atkPct', -100, 300);
  setBounded('flatAtk', -1000, 4000);
  setBounded('dmgPct', -100, 300);
  setBounded('em', 0, 1500);
  setBounded('critRate', -50, 100);
  setBounded('critDmg', -100, 300);
  setBounded('resShred', -50, 160);
  setBounded('defShred', 0, 90);
  return out;
}

function consOptions(selected: number): string {
  return [0, 1, 2, 3, 4, 5, 6]
    .map((c) => `<option value="${c}"${c === selected ? ' selected' : ''}>C${c}</option>`)
    .join('');
}

function refOptions(selected: number): string {
  return [1, 2, 3, 4, 5]
    .map((r) => `<option value="${r}"${r === selected ? ' selected' : ''}>R${r}</option>`)
    .join('');
}

export function renderGenshinBuilderPage(options: {
  card?: GenshinPlayerCard | null;
  sources?: Readonly<Record<number, RosterEntrySource>>;
  allPlayable?: readonly PlayableCatalogEntry[];
  showcaseCount?: number;
  archivedCount?: number;
  selectedAvatarId?: number | null;
  isDemo?: boolean;
  queryUid?: string;
  error?: string | null;
  publicBaseUrl?: string | null;
} = {}): string {
  const isDemo = options.isDemo ?? !options.card;
  const card = options.card ?? DEMO_CARD;
  const sources = options.sources ?? {};

  if (options.error || card.characters.length === 0) {
    const body = `<div class="gb-head">
  <div>
    <p class="eyebrow">Genshin Impact · Конструктор пачек и DPS</p>
    <h1>Симулятор отряда</h1>
  </div>
  <a class="chip" href="/genshin/builder">Открыть демо-стенд / импорт JSON</a>
</div>
<form class="gb-uid-form" style="margin-top:0.9rem" action="/genshin/builder" method="get">
  <input type="search" name="uid" value="${escape(options.queryUid ?? '')}" placeholder="UID Genshin (9–10 цифр)" inputmode="numeric" required>
  <button class="chip hi" type="submit">Загрузить витрину →</button>
</form>
${options.error ? `<div class="notice">${escape(options.error)}</div>` : ''}
<section class="panel"><div class="empty-box">На витрине этого UID нет открытых персонажей. Открой <a class="chip" href="/genshin/builder">конструктор</a>, чтобы загрузить полный <code>GOOD JSON</code> аккаунта.</div></section>`;
    return renderGenshinShell('Конструктор пачек — Genshin Impact', 'builder', body, {
      extraStyle: BUILDER_STYLE,
      credit: SERVER_CREDIT,
    });
  }

  const snap = buildRosterSnapshot(card, sources, options.selectedAvatarId);
  const carryChar = card.characters.find((c) => c.avatarId === snap.initialCarryId) ?? card.characters[0]!;
  const showcaseCount = options.showcaseCount ?? card.characters.length;
  const archivedCount = options.archivedCount ?? 0;
  const baseBadgeText = isDemo
    ? `Демо-ростер: ${card.characters.length} героев (+ ${F2P_SUPPORT_CATALOG.length} F2P 4★)`
    : `Ростер Enka: ${card.characters.length} (стенд ${showcaseCount}${archivedCount > 0 ? ` · архив ${archivedCount}` : ''})`;

  const carrySetOptsHtml = CARRY_SET_PRESETS.map(
    (s) => `<option value="${escape(s.id)}">${escape(s.label)}</option>`,
  ).join('');
  const supSetOptsHtml = SUPPORT_SET_PRESETS.map(
    (s) => `<option value="${escape(s.id)}">${escape(s.label)}</option>`,
  ).join('');
  const supWepOptsHtml = SUPPORT_WEAPON_PRESETS.map(
    (w) => `<option value="${escape(w.id)}">${escape(w.label)}</option>`,
  ).join('');
  const talentOptsHtml = [
    '<option value="" selected>Как на аккаунте</option>',
    ...[6, 7, 8, 9, 10, 11, 12, 13].map((lv) => `<option value="${lv}">Все таланты ур. ${lv}</option>`),
  ].join('');

  const renderSupportSlot = (idx: number): string => `<article class="gb-slot">
  <div class="gb-slot-head">
    <span class="gb-slot-role">Слот ${idx + 2} · Саппорт</span>
  </div>
  <div class="gb-field">
    <label for="gbSupSearch${idx}">Персонаж</label>
    <input id="gbSupSearch${idx}" type="search" placeholder="Поиск героя (напр. Николь, Фурина)…" autocomplete="off" style="margin-bottom:0.28rem;padding:0.36rem 0.64rem;font-size:0.74rem">
    <select id="gbSupSel${idx}"></select>
  </div>
  <div class="gb-row-wep">
    <div class="gb-field">
      <label for="gbSupWep${idx}">Оружие саппорта</label>
      <select id="gbSupWep${idx}">${supWepOptsHtml}</select>
    </div>
    <div class="gb-field">
      <label for="gbSupRef${idx}">Пробужд.</label>
      <select id="gbSupRef${idx}">${refOptions(1)}</select>
    </div>
  </div>
  <div class="gb-row2">
    <div class="gb-field">
      <label for="gbSupCons${idx}">Созвездие</label>
      <select id="gbSupCons${idx}">${consOptions(0)}</select>
    </div>
    <div class="gb-field">
      <label for="gbSupSet${idx}">Командный 4pc сет</label>
      <select id="gbSupSet${idx}">${supSetOptsHtml}</select>
    </div>
  </div>
  <div id="gbSupMeta${idx}" class="gb-slot-meta"></div>
</article>`;

  const enemyLvOpts = [80, 85, 90, 95, 100, 103]
    .map((lv) => `<option value="${lv}"${lv === 90 ? ' selected' : ''}>Ур. ${lv}${lv === 100 ? ' (Бездна 12-3)' : lv === 90 ? ' (стандарт)' : ''}</option>`)
    .join('');

  const buffInputs = [
    ['atkPct', '+АТК %'],
    ['flatAtk', '+Плоск. АТК'],
    ['dmgPct', '+Урон %'],
    ['em', '+Мастерство'],
    ['critRate', '+КШ %'],
    ['critDmg', '+КУ %'],
    ['resShred', '−Резист %'],
    ['defShred', '−Защита %'],
  ]
    .map(
      ([id, label]) => `<div class="gb-field"><label for="gbBuff_${id}">${label}</label><input id="gbBuff_${id}" type="number" step="1" placeholder="0"></div>`,
    )
    .join('');

  const cleanBase = (options.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const shareUrl = !isDemo && /^https?:\/\//i.test(cleanBase) ? `${cleanBase}/genshin/builder/${card.uid}` : null;

  const initPayload = {
    uid: isDemo ? 'demo' : card.uid,
    isDemo,
    shareUrl,
    baseBadgeText,
    roster: snap.roster,
    topAccountDps: snap.topAccountDps,
    initialCarryId: snap.initialCarryId,
    initialTeam: snap.initialTeam,
    initialResult: snap.initialResult,
    initialPriorities: snap.initialPriorities,
    f2p: F2P_SUPPORT_CATALOG.map((f) => ({
      avatarId: f.avatarId,
      name: f.name,
      cons: f.build.constellationsUnlocked,
      element: f.element,
      role: f.role,
    })),
    benchmarks: BENCHMARK_SUPPORT_CATALOG.map((b) => ({
      avatarId: b.avatarId,
      name: b.name,
      element: b.build.element.label,
      role: b.role,
    })),
    extraChars: (options.allPlayable ?? [])
      .filter((p) => !BENCHMARK_BY_ID.has(p.avatarId) && !F2P_BY_ID.has(p.avatarId))
      .map((p) => ({ avatarId: p.avatarId, name: p.name, element: p.element })),
    supWepDefaults: Object.fromEntries(SUPPORT_WEAPON_PRESETS.map((w) => [w.id, w.defaultRef])),
    signatures: Object.fromEntries(
      Object.values(SIGNATURE_WEAPONS).map((s) => [String(s.avatarId), { name: s.name, baseNote: s.baseNote }]),
    ),
  };

  const body = `<div class="gb-head">
  <div>
    <p class="eyebrow">Genshin Impact · ${isDemo ? 'Демо / Импорт файла' : `${escape(card.nickname)} · UID ${escape(card.uid)}`}</p>
    <h1>Конструктор пачек</h1>
    <p class="gb-note">${escape(DPS_ASSUMPTIONS_NOTE)} По умолчанию ставится универсальная база из ${F2P_SUPPORT_CATALOG.length} F2P 4★ саппортов и автоматически улучшается твоими премиум-героями.</p>
  </div>
  <div class="nav-row">
    ${!isDemo ? `<a class="chip" href="/genshin/dps/${escape(card.uid)}">⚡ Топ DPS</a><a class="chip" href="/genshin/player/${escape(card.uid)}">← К витрине</a>` : ''}
    <a class="chip" id="gbAbyssLink" href="${isDemo ? '/genshin/abyss' : `/genshin/abyss/${escape(card.uid)}`}">⚔ Бездна 2×4</a>
    <a class="chip" href="/genshin/club">★ Клуб</a>
  </div>
</div>

<section id="gbImportBar" class="gb-import-bar">
  <form class="gb-uid-form" action="/genshin/builder" method="get">
    <input type="search" name="uid" value="${isDemo ? '' : escape(card.uid)}" placeholder="UID Enka (9–10 цифр)" inputmode="numeric" required>
    <button class="chip" type="submit">Загрузить UID</button>
    ${!isDemo ? '<button type="button" class="chip" id="gbSyncEnkaBtn" title="Сохраняет текущих героев стенда в архив PostgreSQL, не удаляя прошлых">↻ Добавить стенд в архив</button>' : ''}
  </form>
  <div class="gb-uid-form">
    <input type="file" id="gbFileInput" accept=".json,application/json" hidden>
    <button type="button" class="chip hi" id="gbPickFileBtn">📂 Загрузить GOOD / Enka JSON</button>
    <button type="button" class="chip" id="gbRestoreBtn" hidden>↺ Прошлый файл</button>
    <button type="button" class="chip" id="gbClearImportBtn" hidden>✕ Убрать файл</button>
    ${!isDemo ? '<label class="gb-check" title="Для героев, которые уже есть в Enka, брать их точный fightPropMap"><input type="checkbox" id="gbPreferEnka" checked> Приоритет Enka</label>' : ''}
  </div>
</section>
<div class="gb-import-info">
  <span id="gbRosterBadge">${escape(baseBadgeText)}</span>
  <span style="color:var(--faint)">Перетащи сюда GOOD / Enka JSON (до 5 МБ; только для твоего расчёта, клубный рейтинг не затрагивается)</span>
</div>
<details class="gb-help">
  <summary>? Как выгрузить файл GOOD JSON со всеми персонажами и артефактами</summary>
  <ol>
    <li><b>GigaScan (наш софт, RU + EN):</b> скачай <a href="/apps/gigascan">gigascan.exe</a> — быстрый экспорт всех героев через HoYoLAB за 2 сек и безопасный Windows OCR-сканер сумки прямо на русском языке.</li>
    <li><b>Inventory Kamera (ПК, ~2–3 мин):</b> скачай с <a href="https://github.com/Andrewthe13th/Inventory_Kamera/releases" target="_blank" rel="noopener">GitHub Releases</a>, временно поставь язык текста <b>English</b> и окно 16:9, отметь Characters / Weapons / Artifacts → <code>Scan</code>.</li>
    <li><b>Artiscan (браузер / телефон):</b> запиши видео пролистывания инвентаря (на English) и конвертируй на <a href="https://artiscan.ninjabay.org/" target="_blank" rel="noopener">artiscan.ninjabay.org</a>.</li>
    <li><b>Genshin Optimizer:</b> если база уже там — вкладка <code>Database → Download</code> (GOOD).</li>
    <li><b>Без сторонних программ:</b> меняй по 12 героев на стенде в игре и жми <b>«↻ Добавить стенд в архив»</b> — все герои склеятся в один точный Enka-ростер.</li>
  </ol>
</details>
<div id="gbImportWarn" class="notice" hidden></div>

<div class="gb-toolbar">
  <button type="button" class="chip active" id="gbBestHybridBtn">★ F2P + мои прем</button>
  <button type="button" class="chip" id="gbBestF2pBtn">Только F2P (4★)</button>
  <button type="button" class="chip" id="gbBestOwnBtn">Только мои</button>
  <span style="width:1px;height:18px;background:var(--line-hi);margin:0 0.1rem"></span>
  <button type="button" class="chip" id="gbPinBtn">📌 Закрепить базу (A)</button>
  <button type="button" class="chip" id="gbUnpinBtn" hidden>Сброс базы</button>
  <button type="button" class="chip" id="gbResetBtn">↺ Сбросить</button>
  <button type="button" class="chip" id="gbCopyBtn">Для Discord</button>
</div>

<div id="gbDupWarn" class="notice" hidden>В отряде выбран дубликат персонажа — повторяющиеся слоты игнорируются в расчёте.</div>

<div class="gb-layout">
  <div>
    <div class="gb-slots">
      <article class="gb-slot carry">
        <div class="gb-slot-head">
          <span class="gb-slot-role">Слот 1 · Основной DD (Керри)</span>
        </div>
        <div class="gb-field">
          <label for="gbCarrySel">Персонаж</label>
          <select id="gbCarrySel"></select>
        </div>
        <div class="gb-row3">
          <div class="gb-field">
            <label for="gbCarryWMode">Оружие</label>
            <select id="gbCarryWMode">
              <option value="own" selected>Своё оружие</option>
              <option value="signature">★ Сигна (тест)</option>
              <option value="nosig">Без пассивки</option>
            </select>
          </div>
          <div class="gb-field">
            <label for="gbCarryRef">Пробужд.</label>
            <select id="gbCarryRef">${refOptions(carryChar.weapon?.refinement ?? 1)}</select>
          </div>
          <div class="gb-field">
            <label for="gbCarryCons">Созвездие</label>
            <select id="gbCarryCons">${consOptions(carryChar.constellationsUnlocked)}</select>
          </div>
        </div>
        <div class="gb-row2">
          <div class="gb-field">
            <label for="gbCarrySet">4pc сет артефактов</label>
            <select id="gbCarrySet">${carrySetOptsHtml}</select>
          </div>
          <div class="gb-field">
            <label for="gbCarryTal">Уровень талантов</label>
            <select id="gbCarryTal">${talentOptsHtml}</select>
          </div>
        </div>
        <label class="gb-check"><input type="checkbox" id="gbCarrySigPass" checked> Учитывать пассивку сигнатурного оружия</label>
        <div id="gbCarryMeta" class="gb-slot-meta"></div>
      </article>
      ${renderSupportSlot(0)}
      ${renderSupportSlot(1)}
      ${renderSupportSlot(2)}
    </div>

    <details class="gb-adv">
      <summary><span>Враг, ротация и ручные баффы</span><span class="gb-slot-role">раскрыть ▾</span></summary>
      <div class="gb-adv-body">
        <div class="gb-enemy-grid">
          <div class="gb-field">
            <label for="gbEnemyLv">Уровень врага</label>
            <select id="gbEnemyLv">${enemyLvOpts}</select>
          </div>
          <div class="gb-field">
            <label for="gbEnemyRes">Базовый резист: <b id="gbEnemyResVal">10%</b></label>
            <input id="gbEnemyRes" type="range" min="-20" max="70" step="5" value="10">
          </div>
          <div class="gb-field">
            <label for="gbRotSec">Ротация (сек., пусто = авто)</label>
            <input id="gbRotSec" type="number" min="10" max="35" step="0.5" placeholder="Авто">
          </div>
        </div>
        <div>
          <div class="gb-sec-title">Дополнительные ручные баффы (еда, карты Бездны, Эпос)</div>
          <div class="gb-buff-grid">${buffInputs}</div>
        </div>
      </div>
    </details>
  </div>

  <aside class="gb-result" aria-live="polite">
    <div class="gb-slot-head">
      <span class="gb-slot-role">Результат симуляции</span>
      <span id="gbStatus" class="gb-slot-meta">Готово</span>
    </div>
    <div id="gbErrBox" class="gb-err" hidden></div>
    <div class="gb-dps-box">
      <div>
        <div id="gbDpsNum" class="gb-dps-num">${Math.round(snap.initialResult.breakdown.dps).toLocaleString('en-US').replaceAll(',', ' ')}/с</div>
        <div id="gbDpsSub" class="gb-dps-sub"></div>
        <div id="gbFairRef" class="gb-slot-meta" style="margin-top:0.18rem"></div>
      </div>
      <div id="gbDeltaBox" class="gb-delta" hidden></div>
    </div>
    <div id="gbTeamLine" class="gb-slot-meta"></div>
    <div id="gbErWarn" class="gb-slot-meta" style="color:#ff9f43" hidden></div>
    <div id="gbMults" class="gb-mults"></div>
    <div>
      <div class="gb-sec-title">Вклад каждого саппорта (drop-one)</div>
      <div id="gbContribs" class="gb-contribs"></div>
    </div>
    <div>
      <div class="gb-sec-title">Приоритет +1 ср. 5★ ролла</div>
      <div id="gbPrios" class="gb-contribs"></div>
    </div>
    <div>
      <div class="gb-sec-title">Активные резонансы, консты и баффы</div>
      <div id="gbPills" class="gb-pills"></div>
    </div>
  </aside>
</div>

<section class="panel" style="margin-top:1.1rem">
  <div class="panel-head">
    <div class="nav-row">
      <button type="button" class="chip active" data-gbtab="top">⚡ Топ DPS ростера</button>
      <button type="button" class="chip" data-gbtab="pullval">💎 Что выбить (Pull Value)</button>
      <button type="button" class="chip" data-gbtab="artopt">⚙ Оптимизатор артефактов</button>
    </div>
    <span id="gbTopDpsCount" class="ph-sub"></span>
  </div>
  <div data-gbpanel="top" class="scroll-x"><table>
    <thead><tr><th class="num">#</th><th>Персонаж</th><th>Лучшая пачка</th><th class="num">CV саб.</th><th class="num">F2P + мои</th><th class="num">Честный C0 · F2P</th><th class="num">Прем-эталон</th></tr></thead>
    <tbody id="gbTopDpsBody"></tbody>
  </table></div>
  <div data-gbpanel="pullval" hidden>
    <div style="padding:0.75rem 1.1rem 0;display:flex;justify-content:space-between;align-items:center;gap:0.6rem;flex-wrap:wrap">
      <span class="gb-slot-meta">Сравнение прироста DPS активного керри: следующая конста vs сигнатура vs каждый отсутствующий 5★ саппорт (C0).</span>
      <button type="button" class="chip" id="gbPullValBtn">↻ Обновить расчёт</button>
    </div>
    <div id="gbPullValBody"><div class="empty-box">Нажми вкладку или «Обновить расчёт».</div></div>
  </div>
  <div data-gbpanel="artopt" hidden>
    <div style="padding:0.75rem 1.1rem;display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;border-bottom:1px solid var(--line)">
      <label class="gb-check"><input type="checkbox" id="gbArtLock"> Не снимать с других героев</label>
      <label class="gb-check">Мин. ВЭ%: <input type="number" id="gbArtMinEr" min="100" max="300" step="5" placeholder="100" style="width:74px;padding:0.28rem 0.5rem;border-radius:8px;border:1px solid var(--line-hi);background:#091020;color:var(--ink)"></label>
      <button type="button" class="chip hi" id="gbArtOptBtn">⚙ Подобрать 5 лучших кусков</button>
      <span id="gbArtHint" class="gb-slot-meta">Загрузи GOOD JSON выше, чтобы оптимизатор видел все артефакты инвентаря.</span>
    </div>
    <div id="gbArtOptBody"></div>
  </div>
</section>`;

  const serialized = JSON.stringify(initPayload).replaceAll('<', '\\u003c');
  const script = `<script id="gbInitData" type="application/json">${serialized}</script><script>${GENSHIN_BUILDER_CLIENT_SCRIPT}</script>`;
  const title = isDemo ? 'Конструктор пачек — Genshin Impact' : `${card.nickname} — Конструктор пачек`;
  return renderGenshinShell(title, 'builder', body, {
    extraStyle: BUILDER_STYLE,
    credit: SERVER_CREDIT,
    script,
  });
}

interface SimulateBody {
  uid?: unknown;
  importToken?: unknown;
  carryAvatarId?: unknown;
  carryCons?: unknown;
  carryWeaponMode?: unknown;
  carryRefinement?: unknown;
  includeSigPassive?: unknown;
  carrySetOverride?: unknown;
  carryTalentLevel?: unknown;
  supports?: unknown;
  enemyLevel?: unknown;
  enemyResPct?: unknown;
  rotSecOverride?: unknown;
  customBuffs?: unknown;
}

export function registerGenshinBuilderRoutes(
  server: FastifyInstance,
  options: {
    db?: Database;
    cache?: SwrCacheLike;
    service?: GenshinStatsService;
    importStore?: GoodImportStore;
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
  const importStore = options.importStore ?? createGoodImportStore();

  server.get<{ Querystring: { uid?: string; char?: string } }>('/genshin/builder', async (request, reply) => {
    const rawUid = (request.query.uid ?? '').trim();
    const parsedChar = request.query.char ? Number.parseInt(request.query.char, 10) : Number.NaN;
    const selectedAvatarId = Number.isInteger(parsedChar) && parsedChar > 0 ? parsedChar : null;
    if (rawUid) {
      const uid = parseGenshinUid(rawUid);
      if (uid) return reply.redirect(`/genshin/builder/${uid}${selectedAvatarId ? `?char=${selectedAvatarId}` : ''}`);
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinBuilderPage({ queryUid: rawUid, error: 'Некорректный UID Genshin (ожидается 9–10 цифр).' }));
    }
    const allPlayable = await loadGoodGameData(options.cache)
      .then(buildPlayableCatalogFromGoodData)
      .catch(() => [] as PlayableCatalogEntry[]);
    return reply
      .header('cache-control', 'public, max-age=120')
      .type('text/html; charset=utf-8')
      .send(
        renderGenshinBuilderPage({
          isDemo: true,
          allPlayable,
          selectedAvatarId,
          ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
        }),
      );
  });

  server.get<{ Params: { uid: string }; Querystring: { char?: string; refresh?: string } }>('/genshin/builder/:uid', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    if (!uid) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinBuilderPage({ queryUid: request.params.uid, error: 'Некорректный UID Genshin (ожидается 9–10 цифр).' }));
    }
    const parsedChar = request.query.char ? Number.parseInt(request.query.char, 10) : Number.NaN;
    const selectedAvatarId = Number.isInteger(parsedChar) && parsedChar > 0 ? parsedChar : null;
    try {
      const [{ card }, allPlayable] = await Promise.all([
        service.getPlayerCard(uid, { forceRefresh: request.query.refresh === '1' }),
        loadGoodGameData(options.cache)
          .then(buildPlayableCatalogFromGoodData)
          .catch(() => [] as PlayableCatalogEntry[]),
      ]);
      const merged = await loadMergedEnkaRoster(options.db, card, { saveCurrent: true });
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(
          renderGenshinBuilderPage({
            card: merged.card,
            sources: merged.sources,
            allPlayable,
            showcaseCount: merged.showcaseCount,
            archivedCount: merged.archivedCount,
            isDemo: false,
            selectedAvatarId,
            ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
          }),
        );
    } catch (err) {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(
          renderGenshinBuilderPage({
            queryUid: uid,
            error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.',
          }),
        );
    }
  });

  server.post<{ Body: { uid?: unknown } }>(
    '/api/genshin/roster/sync',
    { bodyLimit: SYNC_BODY_LIMIT },
    async (request, reply) => {
      const rawUid = typeof request.body?.uid === 'string' ? request.body.uid.trim() : '';
      const uid = parseGenshinUid(rawUid);
      if (!uid) return reply.code(400).send({ error: 'Некорректный UID Genshin (9–10 цифр).' });
      try {
        const { card } = await service.getPlayerCard(uid, { forceRefresh: true });
        const merged = await loadMergedEnkaRoster(options.db, card, { saveCurrent: true });
        if (merged.card.characters.length === 0) {
          return reply.code(400).send({ error: 'На витрине сейчас нет открытых персонажей.' });
        }
        const snap = buildRosterSnapshot(merged.card, merged.sources);
        return reply.header('cache-control', 'no-store').send({
          ...snap,
          showcaseCount: merged.showcaseCount,
          archivedCount: merged.archivedCount,
          syncedCount: merged.syncedCount,
        });
      } catch (err) {
        return reply.code(502).send({ error: err instanceof Error ? err.message : 'Ошибка синхронизации с Enka.Network.' });
      }
    },
  );

  server.post<{ Body: { uid?: unknown; preferEnka?: unknown; data?: unknown } }>(
    '/api/genshin/import-good',
    { bodyLimit: IMPORT_BODY_LIMIT },
    async (request, reply) => {
      const body = request.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return reply.code(400).send({ error: 'Ожидается JSON-запрос с полем `data`.' });
      }
      const rawData = body.data ?? body;
      const preferEnka = body.preferEnka !== false;
      const uid = typeof body.uid === 'string' ? parseGenshinUid(body.uid.trim()) : null;

      let enkaBuilds: GenshinCharacterBuild[] | undefined;
      let enkaSources: Record<number, RosterEntrySource> | undefined;
      if (uid && preferEnka) {
        const live = await service.getPlayerCard(uid).catch(() => null);
        if (live) {
          const merged = await loadMergedEnkaRoster(options.db, live.card, { saveCurrent: false });
          enkaBuilds = merged.card.characters;
          enkaSources = merged.sources;
        }
      }

      try {
        const gameData = await loadGoodGameData(options.cache);
        const imported = parseGoodJsonRoster(rawData, gameData, {
          preferEnka,
          ...(enkaBuilds ? { enkaBuilds } : {}),
          ...(enkaSources ? { enkaSources } : {}),
        });
        const session = importStore.put(
          imported.sourceApp,
          imported.characters,
          imported.sources,
          imported.inventoryArtifacts,
          gameData.relicSets,
        );
        const virtualCard: GenshinPlayerCard = { ...DEMO_CARD, uid: uid ?? 'good', characters: imported.characters };
        const snap = buildRosterSnapshot(virtualCard, imported.sources);
        return reply.header('cache-control', 'no-store').send({
          importToken: session.token,
          format: imported.format,
          sourceApp: imported.sourceApp,
          importedCount: imported.importedCount,
          inventoryCount: imported.inventoryArtifacts.length,
          enkaMatchedCount: imported.enkaMatchedCount,
          skippedCharacters: imported.skippedCharacters,
          warnings: imported.warnings,
          ...snap,
        });
      } catch (err) {
        return reply.code(400).send({ error: err instanceof Error ? err.message : 'Не удалось разобрать JSON-файл.' });
      }
    },
  );

  server.post<{ Body: SimulateBody }>(
    '/api/genshin/simulate',
    { bodyLimit: SIMULATE_BODY_LIMIT },
    async (request, reply) => {
      const body = request.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return reply.code(400).send({ error: 'Ожидается JSON-объект параметров отряда.' });
      }

      let rosterById: Map<number, GenshinCharacterBuild>;
      const token = typeof body.importToken === 'string' ? body.importToken.trim() : '';
      if (token) {
        const session = importStore.get(token);
        if (!session) {
          return reply.code(410).send({ error: 'Сессия импорта истекла — загрузи файл повторно.' });
        }
        rosterById = session.byId;
      } else {
        const rawUid = typeof body.uid === 'string' ? body.uid.trim() : 'demo';
        let card: GenshinPlayerCard;
        if (rawUid === 'demo') {
          card = DEMO_CARD;
        } else {
          const uid = parseGenshinUid(rawUid);
          if (!uid) return reply.code(400).send({ error: 'Некорректный UID Genshin.' });
          try {
            const live = await service.getPlayerCard(uid);
            card = (await loadMergedEnkaRoster(options.db, live.card, { saveCurrent: false })).card;
          } catch (err) {
            return reply.code(502).send({ error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' });
          }
        }
        rosterById = new Map(card.characters.map((c) => [c.avatarId, c]));
      }

      const carryId = typeof body.carryAvatarId === 'number' && Number.isInteger(body.carryAvatarId) ? body.carryAvatarId : 0;
      const carry = rosterById.get(carryId) ?? F2P_BY_ID.get(carryId)?.build ?? BENCHMARK_BY_ID.get(carryId)?.build;
      if (!carry) {
        return reply.code(400).send({ error: 'Выбранный основной персонаж не найден.' });
      }

      const weaponModeRaw = typeof body.carryWeaponMode === 'string' ? body.carryWeaponMode : 'own';
      const carryWeaponMode = (VALID_WEAPON_MODES.has(weaponModeRaw) ? weaponModeRaw : 'own') as CustomSquadInput['carryWeaponMode'];
      const carrySetRaw = typeof body.carrySetOverride === 'string' ? body.carrySetOverride : 'own';
      const carrySetOverride = VALID_CARRY_SETS.has(carrySetRaw) ? carrySetRaw : 'own';
      const carryTalentLevel =
        typeof body.carryTalentLevel === 'number' && Number.isFinite(body.carryTalentLevel)
          ? Math.round(clampNum(body.carryTalentLevel, 1, 13, 10))
          : null;
      const rotSecOverride =
        typeof body.rotSecOverride === 'number' && Number.isFinite(body.rotSecOverride)
          ? clampNum(body.rotSecOverride, 10, 35, 20)
          : null;

      const rawSupports = Array.isArray(body.supports) ? body.supports.slice(0, 3) : [];
      const needsExtra = rawSupports.some((it) => it && typeof it === 'object' && (it as Record<string, unknown>)['source'] === 'extra');
      const extraById = needsExtra
        ? new Map(
            (await loadGoodGameData(options.cache).then(buildPlayableCatalogFromGoodData).catch(() => [])).map((e) => [e.avatarId, e.build]),
          )
        : new Map<number, GenshinCharacterBuild>();
      const supports: CustomSupportSlotInput[] = [];
      for (const item of rawSupports) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const slot = item as Record<string, unknown>;
        const sid = typeof slot['avatarId'] === 'number' && Number.isInteger(slot['avatarId']) ? slot['avatarId'] : 0;
        if (!sid || sid === carry.avatarId) continue;
        const src = slot['source'];
        const resolved =
          src === 'f2p'
            ? F2P_BY_ID.get(sid)?.build
            : src === 'benchmark'
              ? BENCHMARK_BY_ID.get(sid)?.build
              : src === 'extra'
                ? extraById.get(sid)
                : rosterById.get(sid) ?? F2P_BY_ID.get(sid)?.build ?? BENCHMARK_BY_ID.get(sid)?.build;
        if (!resolved) continue;
        const isTemplate = src === 'f2p' || src === 'benchmark' || src === 'extra' || !rosterById.has(sid);
        const setRaw = typeof slot['setOverride'] === 'string' ? slot['setOverride'] : 'own';
        const wepRaw = typeof slot['weaponOverride'] === 'string' ? slot['weaponOverride'] : 'own';
        const wepRef = Math.round(clampNum(slot['weaponRefinement'], 1, 5, resolved.weapon?.refinement ?? 1));
        supports.push({
          char: resolved,
          cons: Math.round(clampNum(slot['cons'], 0, 6, resolved.constellationsUnlocked)),
          setOverride: VALID_SUPPORT_SETS.has(setRaw) ? setRaw : 'own',
          weaponOverride: VALID_SUPPORT_WEAPONS.has(wepRaw) ? wepRaw : 'own',
          weaponRefinement: wepRef,
          isBenchmark: isTemplate,
        });
      }

      const simInput: CustomSquadInput = {
        carry,
        carryCons: Math.round(clampNum(body.carryCons, 0, 6, carry.constellationsUnlocked)),
        carryWeaponMode,
        carryRefinement: Math.round(clampNum(body.carryRefinement, 1, 5, carry.weapon?.refinement ?? 1)),
        includeSigPassive: body.includeSigPassive !== false && carryWeaponMode !== 'nosig',
        carrySetOverride,
        carryTalentLevel,
        supports,
        enemyLevel: Math.round(clampNum(body.enemyLevel, 1, 110, 90)),
        enemyResPct: clampNum(body.enemyResPct, -50, 90, 10),
        rotSecOverride,
        customBuffs: parseCustomBuffs(body.customBuffs),
      };
      const result = evaluateCustomSquad(simInput);
      const priorities = computeSubstatPriorities(simInput);

      return reply.header('cache-control', 'no-store').send({ ...result, priorities });
    },
  );

  server.post<{ Body: { uid?: unknown; importToken?: unknown; carryAvatarId?: unknown } }>(
    '/api/genshin/pull-value',
    { bodyLimit: SYNC_BODY_LIMIT },
    async (request, reply) => {
      const body = request.body;
      let chars: GenshinCharacterBuild[];
      const token = typeof body?.importToken === 'string' ? body.importToken.trim() : '';
      if (token) {
        const session = importStore.get(token);
        if (!session) return reply.code(410).send({ error: 'Сессия импорта истекла — загрузи файл повторно.' });
        chars = session.characters;
      } else {
        const rawUid = typeof body?.uid === 'string' ? body.uid.trim() : 'demo';
        if (rawUid === 'demo') {
          chars = DEMO_CARD.characters;
        } else {
          const uid = parseGenshinUid(rawUid);
          if (!uid) return reply.code(400).send({ error: 'Некорректный UID Genshin.' });
          const live = await service.getPlayerCard(uid).catch(() => null);
          if (!live) return reply.code(502).send({ error: 'Не удалось загрузить профиль Enka.Network.' });
          chars = (await loadMergedEnkaRoster(options.db, live.card, { saveCurrent: false })).card.characters;
        }
      }
      const cid = typeof body?.carryAvatarId === 'number' && Number.isInteger(body.carryAvatarId) ? body.carryAvatarId : 0;
      const carry = chars.find((c) => c.avatarId === cid);
      if (!carry) return reply.code(400).send({ error: 'Персонаж не найден в ростере.' });
      return reply.header('cache-control', 'no-store').send(computePullValueRankings(carry, chars));
    },
  );

  server.post<{ Body: SimulateBody & { lockEquipped?: unknown; minEr?: unknown } }>(
    '/api/genshin/optimize-artifacts',
    { bodyLimit: SIMULATE_BODY_LIMIT },
    async (request, reply) => {
      const body = request.body;
      const token = typeof body?.importToken === 'string' ? body.importToken.trim() : '';
      if (!token) return reply.code(400).send({ error: 'Сначала загрузи файл GOOD JSON с инвентарём артефактов.' });
      const session = importStore.get(token);
      if (!session) return reply.code(410).send({ error: 'Сессия импорта истекла — загрузи файл повторно.' });
      if (session.inventoryArtifacts.length === 0) {
        return reply.code(400).send({ error: 'В загруженном файле нет прокачанных артефактов (4–5★, ур. ≥12).' });
      }
      const carryId = typeof body.carryAvatarId === 'number' && Number.isInteger(body.carryAvatarId) ? body.carryAvatarId : 0;
      const carry = session.byId.get(carryId);
      if (!carry) return reply.code(400).send({ error: 'Выбранный керри не найден в файле.' });

      const rawSupports = Array.isArray(body.supports) ? body.supports.slice(0, 3) : [];
      const needsExtra = rawSupports.some((it) => it && typeof it === 'object' && (it as Record<string, unknown>)['source'] === 'extra');
      const extraById = needsExtra
        ? new Map(
            (await loadGoodGameData(options.cache).then(buildPlayableCatalogFromGoodData).catch(() => [])).map((e) => [e.avatarId, e.build]),
          )
        : new Map<number, GenshinCharacterBuild>();
      const supports: CustomSupportSlotInput[] = [];
      for (const item of rawSupports) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const slot = item as Record<string, unknown>;
        const sid = typeof slot['avatarId'] === 'number' && Number.isInteger(slot['avatarId']) ? slot['avatarId'] : 0;
        if (!sid || sid === carry.avatarId) continue;
        const src = slot['source'];
        const resolved =
          src === 'f2p'
            ? F2P_BY_ID.get(sid)?.build
            : src === 'benchmark'
              ? BENCHMARK_BY_ID.get(sid)?.build
              : src === 'extra'
                ? extraById.get(sid)
                : session.byId.get(sid) ?? F2P_BY_ID.get(sid)?.build ?? BENCHMARK_BY_ID.get(sid)?.build;
        if (!resolved) continue;
        const setRaw = typeof slot['setOverride'] === 'string' ? slot['setOverride'] : 'own';
        const wepRaw = typeof slot['weaponOverride'] === 'string' ? slot['weaponOverride'] : 'own';
        const wepRef = Math.round(clampNum(slot['weaponRefinement'], 1, 5, resolved.weapon?.refinement ?? 1));
        supports.push({
          char: resolved,
          cons: Math.round(clampNum(slot['cons'], 0, 6, resolved.constellationsUnlocked)),
          setOverride: VALID_SUPPORT_SETS.has(setRaw) ? setRaw : 'own',
          weaponOverride: VALID_SUPPORT_WEAPONS.has(wepRaw) ? wepRaw : 'own',
          weaponRefinement: wepRef,
          isBenchmark: src === 'f2p' || src === 'benchmark' || src === 'extra' || !session.byId.has(sid),
        });
      }
      const weaponModeRaw = typeof body.carryWeaponMode === 'string' ? body.carryWeaponMode : 'own';
      const carryWeaponMode = (VALID_WEAPON_MODES.has(weaponModeRaw) ? weaponModeRaw : 'own') as CustomSquadInput['carryWeaponMode'];
      const baseInput: CustomSquadInput = {
        carry,
        carryCons: Math.round(clampNum(body.carryCons, 0, 6, carry.constellationsUnlocked)),
        carryWeaponMode,
        carryRefinement: Math.round(clampNum(body.carryRefinement, 1, 5, carry.weapon?.refinement ?? 1)),
        includeSigPassive: body.includeSigPassive !== false && carryWeaponMode !== 'nosig',
        carrySetOverride: 'own',
        carryTalentLevel:
          typeof body.carryTalentLevel === 'number' && Number.isFinite(body.carryTalentLevel)
            ? Math.round(clampNum(body.carryTalentLevel, 1, 13, 10))
            : null,
        supports,
        enemyLevel: Math.round(clampNum(body.enemyLevel, 1, 110, 90)),
        enemyResPct: clampNum(body.enemyResPct, -50, 90, 10),
        rotSecOverride:
          typeof body.rotSecOverride === 'number' && Number.isFinite(body.rotSecOverride)
            ? clampNum(body.rotSecOverride, 10, 35, 20)
            : null,
        customBuffs: parseCustomBuffs(body.customBuffs),
      };
      const optResult = optimizeCharacterArtifacts({
        carry,
        inventory: session.inventoryArtifacts,
        relicSets: session.relicSets,
        lockEquipped: body.lockEquipped === true,
        minEr: clampNum(body.minEr, 0, 300, 0),
        evaluateDps: (cand) => evaluateCustomSquad({ ...baseInput, carry: cand }).breakdown.dps,
      });
      return reply.header('cache-control', 'no-store').send(optResult);
    },
  );
}
