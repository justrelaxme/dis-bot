import { describe, expect, it } from 'vitest';
import { rankScore } from '../../../../src/modules/identity/ranks/compare.js';
import {
  DEADLOCK_MODE,
  DEADLOCK_TIERS,
  normalizeDeadlockRank,
} from '../../../../src/modules/identity/ranks/deadlock.js';

describe('normalizeDeadlockRank', () => {
  it('содержит все 11 ранговых тиров от Initiate до Eternus', () => {
    expect(DEADLOCK_TIERS).toHaveLength(11);
    expect(DEADLOCK_TIERS[0]).toBe('INITIATE');
    expect(DEADLOCK_TIERS[10]).toBe('ETERNUS');
  });

  it('разбирает числовой код значка tier * 10 + subrank', () => {
    expect(normalizeDeadlockRank({ badge: 11 })).toMatchObject({
      mode: DEADLOCK_MODE,
      scale: 'deadlock-badge',
      tier: 'INITIATE',
      division: '1',
      points: null,
      source: 'api',
    });
    expect(normalizeDeadlockRank({ ranked_badge_level: 84 })).toMatchObject({
      tier: 'ORACLE',
      division: '4',
    });
    expect(normalizeDeadlockRank({ rank: 116, leaderboard_rank: 27 })).toMatchObject({
      tier: 'ETERNUS',
      division: '6',
      points: 27,
    });
  });

  it('разбирает раздельные поля division и division_tier', () => {
    expect(normalizeDeadlockRank({ division: 6, division_tier: 5 })).toMatchObject({
      tier: 'RITUALIST',
      division: '5',
    });
  });

  it('возвращает null для некалиброванного Obscurus и некорректных подрангов', () => {
    expect(normalizeDeadlockRank({ badge: 0 })).toBeNull();
    expect(normalizeDeadlockRank({ badge: null })).toBeNull();
    expect(normalizeDeadlockRank({ badge: 50 })).toBeNull();
    expect(normalizeDeadlockRank({ badge: 57 })).toBeNull();
    expect(normalizeDeadlockRank({ badge: 121 })).toBeNull();
    expect(normalizeDeadlockRank({ division: 0, division_tier: 1 })).toBeNull();
  });

  it('упорядочивает все подранги 1–6 и ставит Initiate 1 строго выше отсутствия ранга', () => {
    const initiate1 = normalizeDeadlockRank({ badge: 11 })!;
    const initiate5 = normalizeDeadlockRank({ badge: 15 })!;
    const initiate6 = normalizeDeadlockRank({ badge: 16 })!;
    const seeker1 = normalizeDeadlockRank({ badge: 21 })!;
    const eternus6Top1 = normalizeDeadlockRank({ badge: 116, leaderboard_rank: 1 })!;
    const eternus6Top500 = normalizeDeadlockRank({ badge: 116, leaderboard_rank: 500 })!;

    expect(rankScore(initiate1)).toBeGreaterThan(0);
    expect(rankScore(initiate6)).toBeGreaterThan(rankScore(initiate5));
    expect(rankScore(seeker1)).toBeGreaterThan(rankScore(initiate6));
    expect(rankScore(eternus6Top1)).toBe(rankScore(eternus6Top500));
  });
});
