import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import type { DeadlockSnapshotRow } from '../../../src/modules/extras/schema.js';
import {
  balanceTeams6v6,
  buildLiveBetMessage,
  computeLiveBetPayout,
  DEADLOCK_EXTRAS_CLIENT_SCRIPT,
  detectNotableMatchEvents,
  parseLiveBetCustomId,
  renderTimelineSvg,
} from '../../../src/modules/web/deadlock-extras.js';
import type { DeadlockPlayerCard } from '../../../src/modules/web/deadlock-stats.js';
import { renderGenshinAbyssPage } from '../../../src/modules/web/genshin-abyss.js';
import {
  GENSHIN_BUILDER_CLIENT_SCRIPT,
  renderGenshinBuilderPage,
} from '../../../src/modules/web/genshin-builder.js';
import { renderGenshinCharCardSvg } from '../../../src/modules/web/genshin-char-card.js';
import { renderSvgToPng } from '../../../src/modules/web/deadlock-card-png.js';
import {
  BENCHMARK_SUPPORT_CATALOG,
  calcDefMultiplier,
  calcResMultiplier,
  computePullValueRankings,
  computeSubstatPriorities,
  detectSignatureWeapon,
  evaluateCharacterDps,
  evaluateCustomSquad,
  getErBracket,
  normalizeCarryWeapon,
  solveAbyssTwoTeams,
} from '../../../src/modules/web/genshin-dps.js';
import { computeBuildHash, optimizeCharacterArtifacts } from '../../../src/modules/web/genshin-good.js';
import {
  analyzeResinElixir,
  buildTodayFarmReport,
  computeBuildDmgIndex,
  computeGenshinResetReminder,
  fetchActiveGenshinPromos,
  GENSHIN_EXTRAS_CLIENT_SCRIPT,
  renderGenshinAccountDpsPage,
  sanitizePromoCode,
} from '../../../src/modules/web/genshin-extras.js';
import {
  buildKingThroneData,
  GENSHIN_KING_CLIENT_SCRIPT,
  KING_AVATAR_ID,
  KING_UID,
  renderGenshinKingPage,
} from '../../../src/modules/web/genshin-king.js';
import { GENSHIN_CLUB_SCRIPT } from '../../../src/modules/web/genshin-pages.js';
import {
  buildGenshinClubReport,
  exactCritCvFromAppendIds,
  type GenshinCharacterCard,
  type GenshinPlayerCard,
} from '../../../src/modules/web/genshin-stats.js';

describe('Genshin Impact extras (#1–#5)', () => {
  it('computes exact 5-star roll CV from appendPropIdList without rounding drift', () => {
    const res = exactCritCvFromAppendIds([501204, 501204, 501224, 501001]); // 2x 3.89 CR + 7.77 CD
    expect(res).not.toBeNull();
    expect(res!.cv).toBeCloseTo(3.89 * 4 + 7.77, 4);
    expect(exactCritCvFromAppendIds([])).toBeNull();
  });

  it('sanitizes promo codes and falls back cleanly on primary endpoint error', async () => {
    expect(sanitizePromoCode('genshingift')).toBe('GENSHINGIFT');
    expect(sanitizePromoCode('bad code!')).toBeNull();

    const fakeFetch = (async (url: string) => {
      if (url.includes('ennead')) return new Response('', { status: 503 });
      return new Response(
        JSON.stringify({
          codes: [
            { code: 'GENSHINGIFT', rewards: ['50 Primogems'] },
            { code: 'genshingift', rewards: ['duplicate'] },
          ],
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    const list = await fetchActiveGenshinPromos(fakeFetch);
    expect(list).toHaveLength(1);
    expect(list[0]?.redeemUrl).toBe('https://genshin.hoyoverse.com/en/gift?code=GENSHINGIFT');
  });

  it('scores Mini-Akasha DMG index, ranks Sanctifying Elixir slots, and builds farm/reset report', () => {
    const ch = {
      avatarId: 10000089,
      name: 'Фурина',
      scaling: 'hp',
      element: { key: 'Hydro', label: 'Гидро', color: '#4fc3ff', glow: '', soft: '' },
      stats: { hp: 40000, atk: 1200, def: 700, em: 60, critRate: 75, critDmg: 175, er: 170, dmgBonus: 46.6 },
      talents: [
        { id: 1, base: 1, extra: 0, total: 1, crowned: false, iconUrl: null },
        { id: 2, base: 10, extra: 0, total: 10, crowned: true, iconUrl: null },
        { id: 3, base: 10, extra: 0, total: 10, crowned: true, iconUrl: null },
      ],
      artifacts: [
        { slotKey: 'EQUIP_BRACER', slotShort: 'Цветок', mainId: 'FIGHT_PROP_HP', cv: 40, rvPct: 620, grade: 'SS' },
        { slotKey: 'EQUIP_NECKLACE', slotShort: 'Перо', mainId: 'FIGHT_PROP_ATTACK', cv: 36, rvPct: 580, grade: 'S' },
        { slotKey: 'EQUIP_SHOES', slotShort: 'Часы', mainId: 'FIGHT_PROP_HP_PERCENT', cv: 24, rvPct: 450, grade: 'A' },
        { slotKey: 'EQUIP_RING', slotShort: 'Кубок', mainId: 'FIGHT_PROP_WATER_ADD_HURT', cv: 7.8, rvPct: 240, grade: 'C' },
        { slotKey: 'EQUIP_DRESS', slotShort: 'Корона', mainId: 'FIGHT_PROP_CRITICAL', cv: 21, rvPct: 470, grade: 'S' },
      ],
    } as unknown as GenshinCharacterCard;

    expect(computeBuildDmgIndex(ch).index).toBeGreaterThan(50_000);
    const opt = analyzeResinElixir(ch);
    expect(opt.slots).toHaveLength(5);
    expect(opt.bestElixir).not.toBeNull();

    const sunday = buildTodayFarmReport({ now: new Date('2026-12-13T12:00:00Z'), server: 'eu' });
    expect(sunday.isSunday).toBe(true);
    expect(computeGenshinResetReminder(new Date('2026-12-15T12:00:00Z'))?.key).toBe('2026-12-abyss');
    expect(computeGenshinResetReminder(new Date('2026-12-31T12:00:00Z'))?.key).toBe('2026-12-theater');
    expect(() => new vm.Script(GENSHIN_EXTRAS_CLIENT_SCRIPT)).not.toThrow();
    expect(GENSHIN_EXTRAS_CLIENT_SCRIPT).not.toMatch(/\b(innerHTML|outerHTML|insertAdjacentHTML)\b/);
  });

  it('evaluates fair C0 vs absolute DPS, signature weapons, custom squad drop-one & club top artifacts', () => {
    expect(calcDefMultiplier(90, 90, 0, 0)).toBeCloseTo(0.5, 4);
    expect(calcDefMultiplier(90, 90, 0, 60)).toBeGreaterThan(0.7);
    expect(calcResMultiplier(0.1, 40)).toBeCloseTo(1.15, 4);

    const makeChar = (over: Partial<GenshinCharacterCard>): GenshinCharacterCard =>
      ({
        avatarId: 10000096,
        name: 'Арлекино',
        element: { key: 'Pyro', label: 'Пиро', color: '#ff6b4a', glow: '', soft: '' },
        rarity: 5,
        level: 90,
        maxLevel: 90,
        friendship: 10,
        constellationsUnlocked: 0,
        constellations: [],
        talents: [
          { id: 1, base: 10, extra: 0, total: 10, crowned: true, iconUrl: null },
          { id: 2, base: 8, extra: 0, total: 8, crowned: false, iconUrl: null },
          { id: 3, base: 8, extra: 0, total: 8, crowned: false, iconUrl: null },
        ],
        crowns: 1,
        iconUrl: null,
        sideIconUrl: null,
        splashUrl: null,
        scaling: 'atk',
        scalingLabel: 'Сила атаки',
        stats: {
          hp: 18500,
          baseHp: 13103,
          atk: 2300,
          baseAtk: 1016,
          def: 800,
          baseDef: 765,
          em: 80,
          critRate: 85,
          critDmg: 210,
          er: 110,
          healBonus: 0,
          dmgBonusLabel: 'Пиро урон',
          dmgBonus: 46.6,
        },
        weapon: {
          itemId: 1,
          name: 'Очертания алой луны',
          rarity: 5,
          level: 90,
          maxLevel: 90,
          refinement: 1,
          iconUrl: null,
          fallbackIconUrl: null,
          baseAtk: 674,
          subLabel: 'КШ',
          subText: '22.1%',
        },
        artifacts: [
          {
            slotKey: 'EQUIP_BRACER',
            slotLabel: 'Цветок',
            slotShort: 'Цветок',
            setName: 'Фрагмент гармонической фантазии',
            rarity: 5,
            level: 20,
            iconUrl: null,
            mainId: 'FIGHT_PROP_HP',
            mainLabel: 'HP',
            mainText: '4 780',
            substats: [],
            cv: 46.6,
            rawCv: 46.6,
            exactCv: true,
            rvPct: 680,
            grade: 'SSS',
          },
        ],
        sets: [{ name: 'Фрагмент гармонической фантазии', count: 4 }],
        totalCv: 210,
        circletMainCv: 62.2,
        totalCvWithCirclet: 272.2,
        totalCvFull: 380,
        exactRollCv: true,
        avgRvPct: 560,
        buildScore: 90,
        buildGrade: 'SS',
        radar: [],
        advice: { summary: '', weakestSlot: null, critRatioText: '', critRatioScore: 90, strengths: [], tips: [] },
        ...over,
      }) as GenshinCharacterCard;

    const arleC0 = makeChar({ constellationsUnlocked: 0 });
    const arleC6 = makeChar({
      constellationsUnlocked: 6,
      talents: [
        { id: 1, base: 10, extra: 3, total: 13, crowned: true, iconUrl: null },
        { id: 2, base: 8, extra: 0, total: 8, crowned: false, iconUrl: null },
        { id: 3, base: 8, extra: 3, total: 11, crowned: false, iconUrl: null },
      ],
    });
    const bennett = BENCHMARK_SUPPORT_CATALOG.find((b) => b.avatarId === 10000032)!.build;
    const furinaTop = BENCHMARK_SUPPORT_CATALOG.find((b) => b.avatarId === 10000089)!.build;
    const kazuha = BENCHMARK_SUPPORT_CATALOG.find((b) => b.avatarId === 10000047)!.build;

    const sigRu = detectSignatureWeapon(10000096, arleC0.weapon);
    const sigEn = detectSignatureWeapon(10000096, { ...arleC0.weapon!, name: "Crimson Moon's Semblance", refinement: 9 });
    expect(sigRu.matched).toBe(true);
    expect(sigEn.matched).toBe(true);
    expect(sigEn.refinement).toBe(5);

    const evC0F2p = evaluateCharacterDps(arleC0, [arleC0]);
    const evC0Team = evaluateCharacterDps(arleC0, [arleC0, furinaTop, kazuha]);
    const evC6Team = evaluateCharacterDps(arleC6, [arleC6, furinaTop, kazuha]);
    expect(evC0F2p.hasSignatureWeapon).toBe(true);
    expect(evC0F2p.fairC0.teammates.every((m) => m.source === 'f2p')).toBe(true);
    expect(evC0Team.fairC0.dps).toBe(evC6Team.fairC0.dps);
    expect(evC0Team.accountAbs.dps).toBeGreaterThan(evC0F2p.accountAbs.dps);
    expect(evC6Team.accountAbs.dps).toBeGreaterThan(evC0Team.accountAbs.dps);
    expect(evC0Team.benchmarkAbs.dps).toBeGreaterThanOrEqual(evC0Team.accountAbs.dps);

    const simOwn = evaluateCustomSquad({
      carry: arleC0,
      carryCons: 0,
      carryWeaponMode: 'own',
      carryRefinement: 1,
      includeSigPassive: true,
      supports: [
        { char: bennett, cons: 5, setOverride: 'noblesse', isBenchmark: true },
        { char: kazuha, cons: 0, setOverride: 'vv', isBenchmark: true },
      ],
      enemyLevel: 90,
      enemyResPct: 10,
      customBuffs: { critRate: 25 },
    });
    const simNoSig = evaluateCustomSquad({
      carry: arleC0,
      carryCons: 0,
      carryWeaponMode: 'nosig',
      carryRefinement: 1,
      includeSigPassive: false,
      supports: [
        { char: bennett, cons: 5, setOverride: 'noblesse', isBenchmark: true },
        { char: kazuha, cons: 0, setOverride: 'vv', isBenchmark: true },
      ],
      enemyLevel: 100,
      enemyResPct: 50,
    });
    expect(simOwn.contributions).toHaveLength(2);
    expect(simOwn.contributions.every((c) => c.dpsGain > 0)).toBe(true);
    expect(simOwn.multipliers.crOvercap).toBeGreaterThan(0);
    expect(simOwn.breakdown.dps).toBeGreaterThan(simNoSig.breakdown.dps);

    const card = {
      uid: '710633922',
      region: 'EU',
      nickname: 'TestPlayer',
      ar: 60,
      achievements: 1000,
      maxFriendship: 10,
      abyssLabel: '12-3 · ★36',
      abyssFloor: 12,
      abyssChamber: 3,
      abyssStars: 36,
      theaterLabel: null,
      avatarUrl: null,
      avgCv: 210,
      totalCrowns: 1,
      bestCharacter: null,
      characters: [arleC0, bennett],
    } as unknown as GenshinPlayerCard;
    const club = buildGenshinClubReport([{ userId: '1', card }]);
    expect(club.topBuilds[0]?.hasSignature).toBe(true);
    expect(club.topBuilds[0]?.accountAbsDps).toBeGreaterThan(0);
    expect(club.topArtifacts?.[0]?.cv).toBeCloseTo(46.6, 1);

    expect(renderGenshinBuilderPage({ isDemo: true })).toContain('gbInitData');
    expect(renderGenshinAccountDpsPage({ uid: card.uid, card })).toContain('Топ персонажей по DPS');
    const mitya = makeChar({ avatarId: KING_AVATAR_ID, name: 'Митя', totalCv: 206.8, totalCvFull: 417.4, circletMainCv: 0, avgRvPct: 676 });
    const throneData = buildKingThroneData({
      kingCard: { ...card, uid: KING_UID, nickname: 'Римка', characters: [mitya, arleC0] },
      clubCards: [{ userId: '2', card: { ...card, uid: '700000001', nickname: 'Guest', characters: [bennett] } }],
      kneels: 7,
    });
    expect(throneData?.subjects).toHaveLength(2);
    expect(throneData?.subjects.some((s) => s.avatarId === KING_AVATAR_ID)).toBe(false);
    const kingHtml = renderGenshinKingPage({ data: throneData });
    expect(kingHtml).toContain('На колени перед королём');
    expect(kingHtml).toContain('Guest');
    for (const src of [GENSHIN_CLUB_SCRIPT, GENSHIN_BUILDER_CLIENT_SCRIPT, GENSHIN_KING_CLIENT_SCRIPT]) {
      expect(() => new vm.Script(src)).not.toThrow();
      expect(src).not.toMatch(/\b(innerHTML|outerHTML|insertAdjacentHTML)\b/);
    }

    // Akasha-level upgrades: weapon normalization, ER brackets, +1 roll, Pull Value, Abyss 2x4, artifact beam search, PNG card
    const norm = normalizeCarryWeapon(arleC0);
    expect(norm.stats.baseAtk).toBe(arleC0.stats.baseAtk - 674 + 565);
    expect(getErBracket(100)).toBe(100);
    expect(getErBracket(137)).toBe(130);
    expect(getErBracket(245)).toBe(200);

    const overcapPrios = computeSubstatPriorities({
      carry: arleC0,
      carryCons: 0,
      carryWeaponMode: 'own',
      carryRefinement: 1,
      includeSigPassive: true,
      supports: [{ char: bennett, cons: 5, isBenchmark: true }],
      customBuffs: { critRate: 30 },
    });
    expect(overcapPrios).toHaveLength(8);
    expect(overcapPrios.find((p) => p.key === 'critRate')?.dpsGain).toBe(0);

    const pv = computePullValueRankings(arleC0, [arleC0]);
    expect(pv.options.length).toBeGreaterThan(0);
    expect(pv.options[0]!.dpsGain).toBeGreaterThan(0);

    const furina = BENCHMARK_SUPPORT_CATALOG.find((b) => b.avatarId === 10000089)!.build;
    const neuv = makeChar({ avatarId: 10000087, name: 'Нёвиллет', scaling: 'hp', element: { key: 'Hydro', label: 'Гидро', color: '#4fc3ff', glow: '', soft: '' } });
    const abyss = solveAbyssTwoTeams([arleC0, neuv, furina, kazuha, bennett], { mode: 'hybrid' });
    expect(abyss.sideA).not.toBeNull();
    expect(abyss.sideB).not.toBeNull();
    const idsA = new Set([abyss.sideA!.carryAvatarId, ...abyss.sideA!.teammates.map((t) => t.avatarId)]);
    const idsB = [abyss.sideB!.carryAvatarId, ...abyss.sideB!.teammates.map((t) => t.avatarId)];
    expect(idsB.some((id) => idsA.has(id))).toBe(false);
    expect(renderGenshinAbyssPage({ uid: card.uid, characters: [arleC0, neuv], result: abyss })).toContain('Две пачки без дублей');

    const weakFlower = {
      id: 1, slotKey: 'EQUIP_BRACER', slotShort: 'Цветок', setId: '15035', setName: 'Фрагмент гармонической фантазии',
      rarity: 5, level: 20, mainPropNum: '2', mainLabel: 'HP', mainText: '4 780',
      props: { '2': 4780, '20': 0.03 }, cv: 6, rvWeight: 1, summary: 'Слабый цветок', locationAvatarId: arleC0.avatarId, locationName: 'Арлекино',
    };
    const godFlower = {
      id: 2, slotKey: 'EQUIP_BRACER', slotShort: 'Цветок', setId: '15035', setName: 'Фрагмент гармонической фантазии',
      rarity: 5, level: 20, mainPropNum: '2', mainLabel: 'HP', mainText: '4 780',
      props: { '2': 4780, '20': 0.14, '22': 0.22 }, cv: 50, rvWeight: 7, summary: 'Топ цветок', locationAvatarId: null, locationName: null,
    };
    const artOpt = optimizeCharacterArtifacts({
      carry: arleC0,
      inventory: [weakFlower, godFlower],
      relicSets: { '15035': { Name: 'x', AddProps: { '6': 0.18 } } },
      lockEquipped: true,
      minEr: 100,
      evaluateDps: (cand) => evaluateCustomSquad({ carry: cand, carryCons: 0, carryWeaponMode: 'own', carryRefinement: 1, includeSigPassive: true, supports: [] }).breakdown.dps,
    });
    expect(artOpt.bestDps).toBeGreaterThan(artOpt.currentDps);
    expect(artOpt.swaps.find((s) => s.slotKey === 'EQUIP_BRACER')?.changed).toBe(true);

    const nicole = BENCHMARK_SUPPORT_CATALOG.find((b) => b.avatarId === 10000131)?.build;
    expect(nicole).toBeDefined();
    const withNicoleC0 = evaluateCustomSquad({
      carry: arleC0,
      carryCons: 0,
      carryWeaponMode: 'own',
      carryRefinement: 1,
      includeSigPassive: true,
      supports: [{ char: nicole!, cons: 0, setOverride: 'noblesse', weaponOverride: 'none', isBenchmark: true }],
    });
    const withNicoleSigC2 = evaluateCustomSquad({
      carry: arleC0,
      carryCons: 0,
      carryWeaponMode: 'own',
      carryRefinement: 1,
      includeSigPassive: true,
      supports: [{ char: nicole!, cons: 2, setOverride: 'noblesse', weaponOverride: 'angelos_heptades', weaponRefinement: 1, isBenchmark: true }],
    });
    expect(withNicoleSigC2.breakdown.dps).toBeGreaterThan(withNicoleC0.breakdown.dps);
    expect(withNicoleSigC2.breakdown.buffs.some((b) => b.includes('Гептада'))).toBe(true);

    expect(computeBuildHash(arleC0)).toBe(computeBuildHash({ ...arleC0 }));
    const charSvg = renderGenshinCharCardSvg({ card, ch: arleC0, dpsEval: evC0Team, priorities: overcapPrios });
    const charPng = renderSvgToPng(charSvg);
    expect(charPng[0]).toBe(0x89);
    expect(charPng[1]).toBe(0x50);
    expect(charPng.byteLength).toBeGreaterThan(10_000);
  });
});

describe('Deadlock extras (#6–#10)', () => {
  it('seeds quietly once then detects rank-up and monster match events', () => {
    const card = {
      rank: { badge: 72, label: 'Phantom II' },
      recentMatches: [
        { matchId: 500, heroName: 'Haze', win: true, kills: 20, deaths: 1, assists: 12, kda: 32, durationSec: 1500 },
        { matchId: 499, heroName: 'Haze', win: true, kills: 10, deaths: 3, assists: 8, kda: 6, durationSec: 1800 },
      ],
    } as unknown as DeadlockPlayerCard;

    const seed = detectNotableMatchEvents({ playerName: 'Ace', accountId: 10, card, lastMatchId: 0, lastRankBadge: null });
    expect(seed.seeded).toBe(true);
    expect(seed.events).toHaveLength(0);

    const next = detectNotableMatchEvents({ playerName: 'Ace', accountId: 10, card, lastMatchId: 499, lastRankBadge: 71 });
    expect(next.events.map((e) => e.kind)).toContain('rank-up');
    expect(next.events.map((e) => e.kind)).toContain('monster');
  });

  it('balances 6v6 optimally and avoids hero main conflicts when possible', () => {
    const res = balanceTeams6v6([
      { id: '1', name: 'P1', rankScore: 90, mainHero: 'Haze' },
      { id: '2', name: 'P2', rankScore: 90, mainHero: 'Haze' },
      { id: '3', name: 'P3', rankScore: 70, mainHero: 'Bebop' },
      { id: '4', name: 'P4', rankScore: 70, mainHero: 'Lash' },
      { id: '5', name: 'P5', rankScore: 50, mainHero: 'Abrams' },
      { id: '6', name: 'P6', rankScore: 50, mainHero: 'Seven' },
    ]);
    expect(res.amber).toHaveLength(3);
    expect(res.sapphire).toHaveLength(3);
    expect(res.diff).toBeLessThanOrEqual(1);
    expect(res.heroConflicts).toHaveLength(0);
  });

  it('renders timeline SVG cleanly and handles live bet helpers + safe client JS', () => {
    expect(renderTimelineSvg([], 'rankScore')).toContain('<svg');
    const row = { dayKey: '2026-12-10', rankScore: 72, winrate: 56.5, spm: 1040 } as DeadlockSnapshotRow;
    expect(renderTimelineSvg([row, { ...row, dayKey: '2026-12-11', rankScore: 76 }], 'rankScore')).toContain('<svg');

    expect(parseLiveBetCustomId('dlbet:12345:99:win')).toEqual({ matchId: 12345, accountId: 99, pick: 'win' });
    expect(parseLiveBetCustomId('dlbet:bad')).toBeNull();
    expect(computeLiveBetPayout(1, 5)).toBe(100);
    const msg = buildLiveBetMessage({
      matchId: 12345,
      accountId: 99,
      playerName: 'Ace',
      heroName: 'Haze',
      side: 'amber',
      winVotes: 2,
      lossVotes: 1,
      status: 'open',
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(msg.embeds).toHaveLength(1);
    expect(() => new vm.Script(DEADLOCK_EXTRAS_CLIENT_SCRIPT)).not.toThrow();
    expect(DEADLOCK_EXTRAS_CLIENT_SCRIPT).not.toMatch(/\b(innerHTML|outerHTML|insertAdjacentHTML)\b/);
  });
});
