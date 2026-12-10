import type { FastifyInstance } from 'fastify';
import { SERVER_CREDIT } from './art.js';
import type { SwrCacheLike } from './deadlock-stats.js';
import {
  BENCHMARK_SUPPORT_CATALOG,
  CARRY_SET_PRESETS,
  DPS_ASSUMPTIONS_NOTE,
  SIGNATURE_WEAPONS,
  SUPPORT_SET_PRESETS,
  detectSignatureWeapon,
  evaluateAccountDps,
  evaluateCustomSquad,
  type CustomBuffOverrides,
  type CustomSquadInput,
  type CustomSquadResult,
  type CustomSupportSlotInput,
} from './genshin-dps.js';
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
const VALID_WEAPON_MODES = new Set(['own', 'signature', 'nosig']);
const VALID_SUPPORT_SETS = new Set(SUPPORT_SET_PRESETS.map((s) => s.id));
const VALID_CARRY_SETS = new Set(CARRY_SET_PRESETS.map((s) => s.id));
const BENCHMARK_BY_ID = new Map(BENCHMARK_SUPPORT_CATALOG.map((b) => [b.avatarId, b]));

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
  nickname: 'Демо-стенд (Arlecchino / Neuvillette)',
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

const BUILDER_STYLE = `
[hidden] { display: none !important; }
.gb-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-top: 0.65rem; }
.gb-note { margin: 0.4rem 0 0; font-family: var(--mono); font-size: 0.61rem; color: var(--faint); max-width: 78ch; }
.gb-uid-form { display: flex; gap: 0.45rem; align-items: center; flex-wrap: wrap; margin-top: 0.9rem; }
.gb-uid-form input {
  width: 240px; padding: 0.56rem 0.95rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--card); color: var(--ink); font-family: var(--mono); font-size: 0.74rem;
}
.gb-uid-form input:focus { outline: none; border-color: var(--gold); }
.gb-layout { display: grid; grid-template-columns: minmax(0, 1.32fr) minmax(320px, 0.88fr); gap: 1rem; margin-top: 1rem; align-items: start; }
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
.gb-field select, .gb-field input[type="number"] {
  width: 100%; padding: 0.48rem 0.68rem; border-radius: 11px;
  border: 1px solid var(--line-hi); background: #0a1020; color: var(--ink); font: 400 0.8rem/1.3 var(--sans);
}
.gb-field select:focus, .gb-field input:focus { outline: none; border-color: var(--el); }
.gb-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
.gb-row3 { display: grid; grid-template-columns: 1.25fr 0.75fr 0.75fr; gap: 0.45rem; }
.gb-check { display: inline-flex; align-items: center; gap: 0.44rem; font-size: 0.76rem; color: var(--muted); cursor: pointer; }
.gb-check input { accent-color: var(--gold); width: 15px; height: 15px; }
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
  var benchmarks = init.benchmarks || [];
  var sigs = init.signatures || {};
  var rosterMap = {};
  roster.forEach(function (r) { rosterMap[String(r.avatarId)] = r; });
  var benchMap = {};
  benchmarks.forEach(function (b) { benchMap[String(b.avatarId)] = b; });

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
  if (!carrySel) return;

  var supEls = [0, 1, 2].map(function (i) {
    return {
      sel: document.getElementById('gbSupSel' + i),
      cons: document.getElementById('gbSupCons' + i),
      set: document.getElementById('gbSupSet' + i),
      meta: document.getElementById('gbSupMeta' + i),
    };
  });

  var buffKeys = ['atkPct', 'flatAtk', 'dmgPct', 'em', 'critRate', 'critDmg', 'resShred', 'defShred'];
  var lastResult = init.initialResult || null;
  var baseline = null;
  var timer = null;
  var activeCtrl = null;

  function fmtInt(v) { return Math.round(Number(v) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function mk(tag, cls, txt) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (txt != null) d.textContent = String(txt);
    return d;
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
        s.meta.textContent = 'Витрина · ' + r.elementLabel + ' · ' + r.setsShort;
      } else if (benchMap[id]) {
        var b = benchMap[id];
        s.meta.textContent = 'Эталон lv.90 · ' + b.element + ' · ' + b.role;
      } else {
        s.meta.textContent = '';
      }
    });
    if (dupWarn) dupWarn.hidden = !hasDup;
  }

  function applyBestTeamForCarry(avatarId) {
    var rc = rosterMap[String(avatarId)];
    if (!rc) return;
    carryCons.value = String(rc.cons);
    carryWMode.value = 'own';
    carryRef.value = String(rc.weaponRefinement || 1);
    carrySigPass.checked = true;
    carrySet.value = 'own';
    carryTal.value = '';
    var team = rc.bestTeam || [];
    supEls.forEach(function (s, idx) {
      var tid = team[idx];
      if (tid && rosterMap[String(tid)]) {
        s.sel.value = 'roster:' + tid;
        s.cons.value = String(rosterMap[String(tid)].cons);
        s.set.value = 'own';
      } else {
        s.sel.value = '';
        s.cons.value = '0';
        s.set.value = 'own';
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
    if (fairEl) fairEl.textContent = 'Честный C0 эталон: ' + fmtInt(res.fairC0Ref) + '/с';
    if (teamEl) teamEl.textContent = bd.teamLabel;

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
            var lbl = mk('b', '', c.name + ' C' + c.cons + (c.isBenchmark ? ' · этал.' : ''));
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
        source: parts[0] === 'roster' ? 'roster' : 'benchmark',
        avatarId: avatarId,
        cons: parseInt(s.cons.value || '0', 10) || 0,
        setOverride: s.set.value || 'own',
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
    return {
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
          if (!r.ok) throw new Error(data && data.error ? data.error : 'Ошибка расчёта');
          return data;
        });
      })
      .then(function (data) {
        renderResult(data);
        if (statusEl) statusEl.textContent = 'Актуально';
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (statusEl) statusEl.textContent = '';
        if (errBox) {
          errBox.textContent = err && err.message ? err.message : 'Не удалось пересчитать DPS.';
          errBox.hidden = false;
        }
      });
  }

  function scheduleSim() {
    updateSlotMeta();
    clearTimeout(timer);
    timer = setTimeout(runSimulate, 130);
  }

  carrySel.addEventListener('change', function () {
    applyBestTeamForCarry(carrySel.value);
    runSimulate();
  });
  carryWMode.addEventListener('change', function () {
    if (carryWMode.value === 'nosig') carrySigPass.checked = false;
    else carrySigPass.checked = true;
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
    if (s.sel) {
      s.sel.addEventListener('change', function () {
        var raw = String(s.sel.value || '');
        var p = raw.split(':');
        if (p[0] === 'roster' && rosterMap[p[1]]) s.cons.value = String(rosterMap[p[1]].cons);
        else s.cons.value = '0';
        s.set.value = 'own';
        scheduleSim();
      });
    }
    if (s.cons) s.cons.addEventListener('change', scheduleSim);
    if (s.set) s.set.addEventListener('change', scheduleSim);
  });
  buffKeys.forEach(function (k) {
    var inp = document.getElementById('gbBuff_' + k);
    if (inp) inp.addEventListener('input', scheduleSim);
  });

  var bestBtn = document.getElementById('gbBestBtn');
  if (bestBtn) {
    bestBtn.addEventListener('click', function () {
      applyBestTeamForCarry(carrySel.value);
      runSimulate();
    });
  }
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
      applyBestTeamForCarry(carrySel.value);
      runSimulate();
    });
  }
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

  updateSlotMeta();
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
  selectedAvatarId?: number | null;
  isDemo?: boolean;
  queryUid?: string;
  error?: string | null;
  publicBaseUrl?: string | null;
} = {}): string {
  const isDemo = options.isDemo ?? !options.card;
  const card = options.card ?? DEMO_CARD;
  const roster = card.characters;

  if (options.error || roster.length === 0) {
    const body = `<div class="gb-head">
  <div>
    <p class="eyebrow">Genshin Impact · Конструктор пачек и DPS</p>
    <h1>Симулятор отряда</h1>
  </div>
  <a class="chip" href="/genshin/builder">Открыть демо-стенд</a>
</div>
<form class="gb-uid-form" action="/genshin/builder" method="get">
  <input type="search" name="uid" value="${escape(options.queryUid ?? '')}" placeholder="UID Genshin (9–10 цифр)" inputmode="numeric" required>
  <button class="chip hi" type="submit">Загрузить витрину →</button>
</form>
${options.error ? `<div class="notice">${escape(options.error)}</div>` : ''}
<section class="panel"><div class="empty-box">На витрине этого UID нет открытых персонажей. Включи «Показать детали персонажа» в профиле игры или открой <a class="chip" href="/genshin/builder">демо-стенд</a>.</div></section>`;
    return renderGenshinShell('Конструктор пачек — Genshin Impact', 'builder', body, {
      extraStyle: BUILDER_STYLE,
      credit: SERVER_CREDIT,
    });
  }

  const evals = evaluateAccountDps(card);
  const evalById = new Map(evals.map((e) => [e.avatarId, e]));
  const rosterById = new Map(roster.map((c) => [c.avatarId, c]));
  const defaultCarry =
    (options.selectedAvatarId ? rosterById.get(options.selectedAvatarId) : undefined) ??
    rosterById.get([...evals].sort((a, b) => b.accountAbs.dps - a.accountAbs.dps)[0]?.avatarId ?? 0) ??
    roster[0]!;
  const carryEval = evalById.get(defaultCarry.avatarId);
  const initialMateIds = (carryEval?.accountAbs.teammates ?? [])
    .map((m) => m.avatarId)
    .filter((id) => id !== defaultCarry.avatarId && rosterById.has(id))
    .slice(0, 3);

  const initialSupports: CustomSupportSlotInput[] = initialMateIds.map((id) => {
    const ch = rosterById.get(id)!;
    return { char: ch, cons: ch.constellationsUnlocked, setOverride: 'own', isBenchmark: false };
  });
  const initialResult: CustomSquadResult = evaluateCustomSquad({
    carry: defaultCarry,
    carryCons: defaultCarry.constellationsUnlocked,
    carryWeaponMode: 'own',
    carryRefinement: defaultCarry.weapon?.refinement ?? 1,
    includeSigPassive: true,
    carrySetOverride: 'own',
    supports: initialSupports,
    enemyLevel: 90,
    enemyResPct: 10,
  });

  const carryOptsHtml = roster
    .map((c) => {
      const ev = evalById.get(c.avatarId);
      const star = ev?.hasSignatureWeapon ? ' ★' : '';
      return `<option value="${c.avatarId}"${c.avatarId === defaultCarry.avatarId ? ' selected' : ''}>${escape(c.name)} · C${c.constellationsUnlocked}${star} (${c.totalCv.toFixed(0)} CV)</option>`;
    })
    .join('');

  const carrySetOptsHtml = CARRY_SET_PRESETS.map(
    (s) => `<option value="${escape(s.id)}">${escape(s.label)}</option>`,
  ).join('');
  const supSetOptsHtml = SUPPORT_SET_PRESETS.map(
    (s) => `<option value="${escape(s.id)}">${escape(s.label)}</option>`,
  ).join('');
  const talentOptsHtml = [
    '<option value="" selected>Как на витрине</option>',
    ...[6, 7, 8, 9, 10, 11, 12, 13].map((lv) => `<option value="${lv}">Все таланты ур. ${lv}</option>`),
  ].join('');

  const renderSupportSlot = (idx: number): string => {
    const pickedId = initialMateIds[idx];
    const pickedChar = pickedId ? rosterById.get(pickedId) : undefined;
    const rosterGroup = roster
      .map(
        (c) => `<option value="roster:${c.avatarId}"${pickedId === c.avatarId ? ' selected' : ''}>${escape(c.name)} (C${c.constellationsUnlocked} · ${escape(c.element.label)})</option>`,
      )
      .join('');
    const benchGroup = BENCHMARK_SUPPORT_CATALOG.map(
      (b) => `<option value="benchmark:${b.avatarId}">${escape(b.name)} (${escape(b.element)} · ${escape(b.role)})</option>`,
    ).join('');
    return `<article class="gb-slot">
  <div class="gb-slot-head">
    <span class="gb-slot-role">Слот ${idx + 2} · Саппорт</span>
  </div>
  <div class="gb-field">
    <label for="gbSupSel${idx}">Персонаж</label>
    <select id="gbSupSel${idx}">
      <option value=""${!pickedId ? ' selected' : ''}>— Пустой слот —</option>
      <optgroup label="${isDemo ? 'Демо-витрина' : 'Моя витрина'}">${rosterGroup}</optgroup>
      <optgroup label="Эталонные саппорты (${BENCHMARK_SUPPORT_CATALOG.length})">${benchGroup}</optgroup>
    </select>
  </div>
  <div class="gb-row2">
    <div class="gb-field">
      <label for="gbSupCons${idx}">Созвездие</label>
      <select id="gbSupCons${idx}">${consOptions(pickedChar?.constellationsUnlocked ?? 0)}</select>
    </div>
    <div class="gb-field">
      <label for="gbSupSet${idx}">Командный 4pc сет</label>
      <select id="gbSupSet${idx}">${supSetOptsHtml}</select>
    </div>
  </div>
  <div id="gbSupMeta${idx}" class="gb-slot-meta"></div>
</article>`;
  };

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
    roster: roster.map((c) => {
      const ev = evalById.get(c.avatarId);
      const sig = detectSignatureWeapon(c.avatarId, c.weapon);
      return {
        avatarId: c.avatarId,
        name: c.name,
        cons: c.constellationsUnlocked,
        elementLabel: c.element.label,
        totalCv: c.totalCv,
        critRate: c.stats.critRate,
        critDmg: c.stats.critDmg,
        weaponName: c.weapon?.name ?? '—',
        weaponRefinement: c.weapon?.refinement ?? 1,
        hasSignature: sig.matched,
        setsShort: c.sets.length > 0 ? c.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') : 'без сета',
        bestTeam: (ev?.accountAbs.teammates ?? []).map((m) => m.avatarId).filter((id) => rosterById.has(id)).slice(0, 3),
      };
    }),
    benchmarks: BENCHMARK_SUPPORT_CATALOG.map((b) => ({
      avatarId: b.avatarId,
      name: b.name,
      element: b.element,
      role: b.role,
    })),
    signatures: Object.fromEntries(
      Object.values(SIGNATURE_WEAPONS).map((s) => [String(s.avatarId), { name: s.name, baseNote: s.baseNote }]),
    ),
    initialResult,
  };

  const body = `<div class="gb-head">
  <div>
    <p class="eyebrow">Genshin Impact · ${isDemo ? 'Демо-режим' : `${escape(card.nickname)} · UID ${escape(card.uid)}`}</p>
    <h1>Конструктор пачек</h1>
    <p class="gb-note">${escape(DPS_ASSUMPTIONS_NOTE)} В слоты 2–4 можно ставить как своих героев с реальными статами, так и ${BENCHMARK_SUPPORT_CATALOG.length} эталонных саппортов (lv.90).</p>
  </div>
  <div class="nav-row">
    ${!isDemo ? `<a class="chip" href="/genshin/dps/${escape(card.uid)}">⚡ Топ DPS</a><a class="chip" href="/genshin/player/${escape(card.uid)}">← К витрине</a>` : ''}
    <a class="chip" href="/genshin/club">★ Клуб</a>
  </div>
</div>

<form class="gb-uid-form" action="/genshin/builder" method="get">
  <input type="search" name="uid" value="${isDemo ? '' : escape(card.uid)}" placeholder="Загрузить свой UID (9–10 цифр)" inputmode="numeric" required>
  <button class="chip hi" type="submit">Загрузить UID</button>
  <button type="button" class="chip" id="gbBestBtn">★ Лучшая с витрины</button>
  <button type="button" class="chip" id="gbPinBtn">📌 Закрепить базу (A)</button>
  <button type="button" class="chip" id="gbUnpinBtn" hidden>Сброс базы</button>
  <button type="button" class="chip" id="gbResetBtn">↺ Сбросить</button>
  <button type="button" class="chip" id="gbCopyBtn">Для Discord</button>
</form>

<div id="gbDupWarn" class="notice" hidden>В отряде выбран дубликат персонажа — повторяющиеся слоты автоматически игнорируются в расчёте.</div>

<div class="gb-layout">
  <div>
    <div class="gb-slots">
      <article class="gb-slot carry">
        <div class="gb-slot-head">
          <span class="gb-slot-role">Слот 1 · Основной DD (Керри)</span>
        </div>
        <div class="gb-field">
          <label for="gbCarrySel">Персонаж</label>
          <select id="gbCarrySel">${carryOptsHtml}</select>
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
            <select id="gbCarryRef">${refOptions(defaultCarry.weapon?.refinement ?? 1)}</select>
          </div>
          <div class="gb-field">
            <label for="gbCarryCons">Созвездие</label>
            <select id="gbCarryCons">${consOptions(defaultCarry.constellationsUnlocked)}</select>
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
        <div id="gbDpsNum" class="gb-dps-num">${Math.round(initialResult.breakdown.dps).toLocaleString('en-US').replaceAll(',', ' ')}/с</div>
        <div id="gbDpsSub" class="gb-dps-sub"></div>
        <div id="gbFairRef" class="gb-slot-meta" style="margin-top:0.18rem"></div>
      </div>
      <div id="gbDeltaBox" class="gb-delta" hidden></div>
    </div>
    <div id="gbTeamLine" class="gb-slot-meta"></div>
    <div id="gbMults" class="gb-mults"></div>
    <div>
      <div class="gb-sec-title">Вклад каждого саппорта (drop-one)</div>
      <div id="gbContribs" class="gb-contribs"></div>
    </div>
    <div>
      <div class="gb-sec-title">Активные резонансы, консты и баффы</div>
      <div id="gbPills" class="gb-pills"></div>
    </div>
  </aside>
</div>`;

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
    return reply
      .header('cache-control', 'public, max-age=120')
      .type('text/html; charset=utf-8')
      .send(
        renderGenshinBuilderPage({
          isDemo: true,
          selectedAvatarId,
          ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
        }),
      );
  });

  server.get<{ Params: { uid: string }; Querystring: { char?: string } }>('/genshin/builder/:uid', async (request, reply) => {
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
      const { card } = await service.getPlayerCard(uid);
      return reply
        .header('cache-control', 'private, max-age=60')
        .type('text/html; charset=utf-8')
        .send(
          renderGenshinBuilderPage({
            card,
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

  server.post<{ Body: SimulateBody }>(
    '/api/genshin/simulate',
    { bodyLimit: SIMULATE_BODY_LIMIT },
    async (request, reply) => {
      const body = request.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return reply.code(400).send({ error: 'Ожидается JSON-объект параметров отряда.' });
      }
      const rawUid = typeof body.uid === 'string' ? body.uid.trim() : 'demo';
      let card: GenshinPlayerCard;
      if (rawUid === 'demo') {
        card = DEMO_CARD;
      } else {
        const uid = parseGenshinUid(rawUid);
        if (!uid) return reply.code(400).send({ error: 'Некорректный UID Genshin.' });
        try {
          card = (await service.getPlayerCard(uid)).card;
        } catch (err) {
          return reply.code(502).send({ error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' });
        }
      }

      const rosterById = new Map(card.characters.map((c) => [c.avatarId, c]));
      const carryId = typeof body.carryAvatarId === 'number' && Number.isInteger(body.carryAvatarId) ? body.carryAvatarId : 0;
      const carry = rosterById.get(carryId) ?? BENCHMARK_BY_ID.get(carryId)?.build;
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
      const supports: CustomSupportSlotInput[] = [];
      for (const item of rawSupports) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
        const slot = item as Record<string, unknown>;
        const sid = typeof slot['avatarId'] === 'number' && Number.isInteger(slot['avatarId']) ? slot['avatarId'] : 0;
        if (!sid || sid === carry.avatarId) continue;
        const useBench = slot['source'] === 'benchmark';
        const resolved = useBench ? BENCHMARK_BY_ID.get(sid)?.build : rosterById.get(sid) ?? BENCHMARK_BY_ID.get(sid)?.build;
        if (!resolved) continue;
        const setRaw = typeof slot['setOverride'] === 'string' ? slot['setOverride'] : 'own';
        supports.push({
          char: resolved,
          cons: Math.round(clampNum(slot['cons'], 0, 6, useBench ? 0 : resolved.constellationsUnlocked)),
          setOverride: VALID_SUPPORT_SETS.has(setRaw) ? setRaw : 'own',
          isBenchmark: useBench || !rosterById.has(sid),
        });
      }

      const result = evaluateCustomSquad({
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
      });

      return reply.header('cache-control', 'no-store').send(result);
    },
  );
}
