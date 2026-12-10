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
import {
  analyzeResinElixir,
  buildTodayFarmReport,
  computeBuildDmgIndex,
  computeGenshinResetReminder,
  fetchActiveGenshinPromos,
  GENSHIN_EXTRAS_CLIENT_SCRIPT,
  sanitizePromoCode,
} from '../../../src/modules/web/genshin-extras.js';
import { exactCritCvFromAppendIds, type GenshinCharacterCard } from '../../../src/modules/web/genshin-stats.js';

describe('Genshin Impact extras (#1–#5)', () => {
  it('computes exact 5-star roll CV from appendPropIdList without rounding drift', () => {
    const res = exactCritCvFromAppendIds([501204, 501204, 501224, 501001]); // 2x 3.888 CR + 7.770 CD
    expect(res).not.toBeNull();
    expect(res!.cv).toBeCloseTo(3.888 * 4 + 7.77, 2);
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
