import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import {
  buildMatchDetail,
  computeCompareReport,
  computeDuoPlan,
  parseGlobalHeroMeta,
  parseHeroCounters,
  parseHeroSynergies,
} from '../../../src/modules/web/deadlock-meta.js';
import {
  DUO_CLIENT_SCRIPT,
  MATCH_CLIENT_SCRIPT,
  renderDeadlockComparePage,
  renderDeadlockDuoPage,
  renderDeadlockMatchPage,
} from '../../../src/modules/web/deadlock-pages-extra.js';
import {
  buildDeadlockPlayerCard,
  createDeadlockStatsService,
  DEADLOCK_HERO_FALLBACK_CATALOG,
  parseDeadlockAccountId,
  renderDeadlockStatsPage,
  STATS_CLIENT_SCRIPT,
  type FetchLike,
} from '../../../src/modules/web/deadlock-stats.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('статистика игрока Deadlock', () => {
  it('распознаёт SteamID3, скобочный формат, SteamID64 и ссылку на профиль', () => {
    expect(parseDeadlockAccountId('123456789')).toBe(123456789);
    expect(parseDeadlockAccountId('[U:1:123456789]')).toBe(123456789);
    expect(parseDeadlockAccountId('76561198083722517')).toBe(123456789);
    expect(parseDeadlockAccountId('https://steamcommunity.com/profiles/76561198083722517/')).toBe(123456789);
    expect(parseDeadlockAccountId('Vesper')).toBeNull();
    expect(parseDeadlockAccountId('0')).toBeNull();
    expect(parseDeadlockAccountId('')).toBeNull();
  });

  it('агрегирует ранг, топ-героев, матчи и частых тиммейтов', () => {
    const card = buildDeadlockPlayerCard({
      accountId: 42,
      profile: {
        account_id: 42,
        personaname: 'Vesper',
        avatarfull: 'https://cdn.example/v.jpg',
        profileurl: 'https://steamcommunity.com/profiles/76561197960265770/',
        countrycode: 'ru',
        matches_played_last_30d: 18,
      },
      rank: { badge: 94 },
      heroStats: [
        { hero_id: 1, matches_played: 10, wins: 6, kills: 80, deaths: 40, assists: 100, networth_per_min: 1100, damage_per_min: 900, accuracy: 0.42 },
        { hero_id: 2, matches_played: 30, wins: 21, kills: 300, deaths: 100, assists: 200, networth_per_min: 1300, damage_per_min: 1200, accuracy: 51.4 },
      ],
      matchHistory: [
        { match_id: 101, hero_id: 1, start_time: 1000, match_duration_s: 1800, match_result: 0, player_team: 1, player_kills: 3, player_deaths: 7, player_assists: 5, last_hits: 90, denies: 4, net_worth: 26400 },
        { match_id: 102, hero_id: 2, start_time: 2000, match_duration_s: 2105, match_result: 'Team0', player_team: 'Team0', player_kills: 12, player_deaths: 2, player_assists: 9, last_hits: 145, denies: 12, net_worth: 41200, ranked_delta: 24 },
      ],
      mateStats: [
        { mate_id: 42, matches_played: 99, wins: 99 },
        { mate_id: 7, matches_played: 12, wins: 9 },
        { mate_id: 9, matches_played: 4, wins: 2 },
      ],
      mateProfiles: new Map([[7, { account_id: 7, personaname: 'NoirShot', avatarmedium: 'https://cdn.example/n.jpg' }]]),
      heroes: {
        1: { id: 1, name: 'Infernus', imageUrl: 'https://cdn.example/inf.webp' },
        2: { id: 2, name: 'Vindicta', imageUrl: 'https://cdn.example/vin.webp' },
      },
      now: new Date('2026-12-09T12:00:00Z'),
    });

    expect(card.rank).toMatchObject({ label: 'Phantom 4', tier: 'PHANTOM', division: '4', estimated: false });
    expect(card.countryCode).toBe('RU');
    expect(card.totals.matches).toBe(40);
    expect(card.totals.wins).toBe(27);
    expect(card.totals.winrate).toBe(67.5);
    expect(card.totals.kda).toBe(4.86);
    expect(card.totals.networthPerMin).toBe(1250);
    expect(card.topHeroes[0]?.name).toBe('Vindicta');
    expect(card.topHeroes[0]?.accuracyPct).toBe(51.4);
    expect(card.topHeroes[1]?.accuracyPct).toBe(42);
    expect(card.recentMatches.map((m) => [m.matchId, m.win])).toEqual([
      [102, true],
      [101, false],
    ]);
    expect(card.mates).toHaveLength(2);
    expect(card.mates[0]).toMatchObject({ accountId: 7, name: 'NoirShot', matches: 12, winrate: 75 });
    expect(card.mates[1]?.name).toBe('Игрок #9');
  });

  it('кэширует профиль игрока и переживает частичный сбой одного эндпоинта', async () => {
    const fetchMock = vi.fn<FetchLike>(async (url) => {
      if (url.includes('/players/steam?account_ids=55')) return jsonResponse([{ account_id: 55, personaname: 'Kael' }]);
      if (url.includes('/players/55/rank')) return jsonResponse({}, 503);
      if (url.includes('/players/hero-stats')) return jsonResponse([{ hero_id: 6, matches_played: 5, wins: 3, kills: 30, deaths: 15, assists: 30 }]);
      if (url.includes('/players/55/match-history')) return jsonResponse([]);
      if (url.includes('/players/55/mate-stats')) return jsonResponse([]);
      if (url.includes('/v1/assets/heroes')) return jsonResponse([{ id: 6, name: 'Abrams' }]);
      return jsonResponse([], 404);
    });

    const service = createDeadlockStatsService({ fetchImpl: fetchMock });
    const first = await service.getPlayerCard(55);
    expect(first.cached).toBe(false);
    expect(first.card.name).toBe('Kael');
    expect(first.card.partialWarnings).toEqual(['ранг']);
    const callsAfterFirst = fetchMock.mock.calls.length;

    const second = await service.getPlayerCard(55);
    expect(second.cached).toBe(true);
    expect(fetchMock.mock.calls.length).toBe(callsAfterFirst);
  });

  it('резолвит Bebop (#15) из встроенного каталога и не кэширует сбой /v1/assets/heroes', async () => {
    expect(DEADLOCK_HERO_FALLBACK_CATALOG[15]?.name).toBe('Bebop');
    let heroCalls = 0;
    const fetchMock = vi.fn<FetchLike>(async (url) => {
      if (url.includes('/v1/assets/heroes')) {
        heroCalls += 1;
        if (heroCalls <= 2) return jsonResponse({}, 503);
        return jsonResponse([{ id: 9999, name: 'FutureHero' }]);
      }
      if (url.includes('/players/steam')) return jsonResponse([{ account_id: 77, personaname: 'Test' }]);
      if (url.includes('/rank')) return jsonResponse({ badge: 81 });
      if (url.includes('/hero-stats')) {
        return jsonResponse([
          { hero_id: 15, matches_played: 5, wins: 3, kills: 20, deaths: 10, assists: 25 },
          { hero_id: 9999, matches_played: 3, wins: 2, kills: 9, deaths: 3, assists: 12 },
        ]);
      }
      return jsonResponse([]);
    });

    const service = createDeadlockStatsService({ fetchImpl: fetchMock });
    const first = await service.getPlayerCard(77);
    expect(first.card.topHeroes[0]?.name).toBe('Bebop');
    expect(first.card.topHeroes[0]?.imageUrl).toContain('bebop_sm.webp');
    expect(first.card.topHeroes[1]?.name).toBe('Герой #9999');

    const second = await service.getPlayerCard(78);
    expect(second.card.topHeroes[0]?.name).toBe('Bebop');
    expect(second.card.topHeroes[1]?.name).toBe('FutureHero');
  });

  it('строит расширенную аналитику, срезы периодов, радар и валидный клиентский скрипт', () => {
    expect(() => new vm.Script(STATS_CLIENT_SCRIPT)).not.toThrow();
    const now = new Date('2026-12-09T12:00:00Z');
    const nowSec = Math.floor(now.getTime() / 1000);
    const card = buildDeadlockPlayerCard({
      accountId: 88,
      profile: { account_id: 88, personaname: 'Valkyrie' },
      rank: { badge: 102 },
      heroStats: [
        {
          hero_id: 15,
          matches_played: 20,
          wins: 13,
          time_played: 42_000,
          ending_level: 34.5,
          kills: 180,
          deaths: 80,
          assists: 220,
          networth_per_min: 1380,
          damage_per_min: 980,
          damage_per_soul: 0.71,
          obj_damage_per_min: 195,
          damage_taken_per_min: 520,
          damage_mitigated_per_min: 310,
          last_hits_per_min: 7.4,
          denies_per_match: 4.2,
          total_player_damage: 650_000,
          total_boss_damage: 140_000,
          total_creep_damage: 900_000,
          total_neutral_damage: 450_000,
          accuracy: 0.48,
          crit_shot_rate: 0.16,
          mvp_rank_counts: [4, 3, 2],
          mvp_rated_matches: 18,
        },
      ],
      matchHistory: [
        { match_id: 1, hero_id: 15, start_time: nowSec - 3600, match_duration_s: 1400, match_result: 0, player_team: 0, player_kills: 10, player_deaths: 2, player_assists: 11, net_worth: 34_000, last_hits: 98, denies: 5, hero_level: 31 },
        { match_id: 2, hero_id: 15, start_time: nowSec - 2 * 86_400, match_duration_s: 2100, match_result: 0, player_team: 0, player_kills: 8, player_deaths: 4, player_assists: 9, net_worth: 44_000, last_hits: 140, denies: 3, hero_level: 35 },
        { match_id: 3, hero_id: 15, start_time: nowSec - 45 * 86_400, match_duration_s: 2600, match_result: 0, player_team: 1, player_kills: 4, player_deaths: 7, player_assists: 6, net_worth: 41_000, last_hits: 120, denies: 2, hero_level: 33 },
      ],
      mateStats: [],
      enemyStats: [{ enemy_id: 99, matches_played: 5, wins: 4 }],
      mateProfiles: new Map([[99, { account_id: 99, personaname: 'RivalX' }]]),
      heroes: {},
      now,
    });

    expect(card.topHeroes[0]?.name).toBe('Bebop');
    expect(card.advanced.radar).toHaveLength(6);
    expect(card.advanced.heatmap).toHaveLength(84);
    expect(card.advanced.streak).toEqual({ kind: 'w', count: 2, bestWin: 2 });
    expect(card.advanced.mvpCounts).toEqual([4, 3, 2]);
    expect(card.advanced.mvpPodiumPct).toBe(50);
    expect(card.advanced.critPct).toBe(16);
    expect(card.advanced.sides.amber).toMatchObject({ matches: 2, wins: 2, winrate: 100 });
    expect(card.advanced.sides.sapphire).toMatchObject({ matches: 1, wins: 0, winrate: 0 });
    expect(card.advanced.periods.find((p) => p.key === '7d')?.matches).toBe(2);
    expect(card.advanced.periods.find((p) => p.key === '90d')?.matches).toBe(3);
    expect(card.advanced.damageMix.total).toBe(2_140_000);
    expect(card.enemies[0]).toMatchObject({ accountId: 99, name: 'RivalX', winrate: 80 });

    const html = renderDeadlockStatsPage({
      result: { card, cached: false, stale: false, storedAt: now.toISOString() },
      draftUrl: '/draft/1',
    });
    expect(html).toContain('Bebop');
    expect(html).toContain('id="dlTrendSvg"');
    expect(html).toContain('id="dlTrendData"');
    expect(html).toContain('Профиль стиля');
    expect(html).toContain('Активность за 12 недель');
    expect(html).toContain('Amber Hand');
    expect(html).toContain('RivalX');

    const fallbackPool = buildDeadlockPlayerCard({
      accountId: 88,
      profile: { account_id: 88, personaname: 'Valkyrie' },
      rank: null,
      heroStats: [],
      matchHistory: [
        { match_id: 1, hero_id: 15, start_time: nowSec - 3600, match_duration_s: 1800, match_result: 0, player_team: 0, player_kills: 9, player_deaths: 3, player_assists: 12, net_worth: 36_000, last_hits: 120, denies: 4 },
        { match_id: 2, hero_id: 2, start_time: nowSec - 7200, match_duration_s: 1800, match_result: 1, player_team: 0, player_kills: 5, player_deaths: 5, player_assists: 8, net_worth: 30_000, last_hits: 100, denies: 2 },
      ],
      mateStats: [],
      mateProfiles: new Map(),
      heroes: {},
      now,
    });
    expect(fallbackPool.advanced.totalHeroesPlayed).toBe(2);
    expect(fallbackPool.topHeroes.map((h) => h.name)).toEqual(['Bebop', 'Seven']);
  });

  it('экранирует HTML-символы и отбрасывает небезопасные ссылки профиля', () => {
    const card = buildDeadlockPlayerCard({
      accountId: 10,
      profile: { account_id: 10, personaname: '<script>alert(1)</script>', profileurl: 'javascript:alert(1)' },
      rank: null,
      heroStats: [],
      matchHistory: [],
      mateStats: [],
      mateProfiles: new Map(),
      heroes: {},
    });
    const html = renderDeadlockStatsPage({
      result: { card, cached: false, stale: false, storedAt: '2026-12-09T12:00:00Z' },
      draftUrl: '/draft/1',
    });
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('javascript:alert(1)');
    expect(html).toContain('/leaderboard/deadlock');
    expect(html).toContain('/draft/1');
  });

  it('строит персональный разбор тренера: победы/поражения, сессии, якорь пула и советы', () => {
    const now = new Date('2026-12-09T12:00:00Z');
    const base = Math.floor(now.getTime() / 1000) - 20 * 3600;
    const history = [
      { match_id: 1, hero_id: 87, start_time: base, match_duration_s: 1800, match_result: 0, player_team: 0, player_kills: 8, player_deaths: 2, player_assists: 16, net_worth: 40_000, last_hits: 140, denies: 5 },
      { match_id: 2, hero_id: 87, start_time: base + 2200, match_duration_s: 1900, match_result: 0, player_team: 0, player_kills: 9, player_deaths: 2, player_assists: 14, net_worth: 42_000, last_hits: 150, denies: 4 },
      { match_id: 3, hero_id: 79, start_time: base + 4400, match_duration_s: 2300, match_result: 1, player_team: 0, player_kills: 2, player_deaths: 7, player_assists: 8, net_worth: 35_000, last_hits: 100, denies: 2 },
      { match_id: 4, hero_id: 79, start_time: base + 7000, match_duration_s: 2400, match_result: 1, player_team: 0, player_kills: 3, player_deaths: 8, player_assists: 9, net_worth: 36_000, last_hits: 102, denies: 1 },
    ];
    const card = buildDeadlockPlayerCard({
      accountId: 88,
      profile: { account_id: 88, personaname: 'CoachTest' },
      rank: null,
      heroStats: [
        { hero_id: 87, matches_played: 40, wins: 24, time_played: 76_000, kills: 240, deaths: 120, assists: 560, networth_per_min: 1130, damage_per_min: 590, obj_damage_per_min: 82, accuracy: 0.54, crit_shot_rate: 0.24 },
        { hero_id: 79, matches_played: 25, wins: 8, time_played: 48_000, kills: 70, deaths: 130, assists: 260, networth_per_min: 1050, damage_per_min: 420, obj_damage_per_min: 60, accuracy: 0.49 },
      ],
      matchHistory: history,
      mateStats: [],
      mateProfiles: new Map(),
      heroes: {},
      now,
    });

    expect(card.coach.confidence).toBe('high');
    expect(card.coach.winLoss.wins).toBe(2);
    expect(card.coach.winLoss.losses).toBe(2);
    expect(card.coach.sessions).toMatchObject({ count: 1, maxInSession: 4 });
    expect(card.coach.heroAdvice.climb[0]?.name).toBe('Nurse Harrow');
    expect(card.coach.heroAdvice.review[0]?.name).toBe('Rem');
    expect(card.coach.focusAreas.some((f) => f.key === 'hero-anchor')).toBe(true);
    expect(card.coach.focusAreas.some((f) => f.key === 'low-obj')).toBe(true);
    expect(card.coach.focusAreas.some((f) => f.key === 'deaths')).toBe(true);
    expect(card.coach.actionPlan.length).toBeGreaterThanOrEqual(2);

    const html = renderDeadlockStatsPage({
      result: { card, cached: false, stale: false, storedAt: now.toISOString() },
    });
    expect(html).toContain('id="dlCoachSec"');
    expect(html).toContain('Разбор тренера');
    expect(html).toContain('Победы vs поражения');
    expect(html).toContain('Просадка на Rem');
  });

  it('считает мету, личные баны, сравнение 1v1, дуо-синергии и разбор матча', () => {
    expect(() => new vm.Script(DUO_CLIENT_SCRIPT)).not.toThrow();
    expect(() => new vm.Script(MATCH_CLIENT_SCRIPT)).not.toThrow();

    const meta = parseGlobalHeroMeta([
      { hero_id: 1, matches: 1000, wins: 500, total_kills: 7000, total_deaths: 6000, total_assists: 9000, total_shots_hit: 4000, total_shots_missed: 6000 },
      { hero_id: 15, matches: 1000, wins: 520, total_kills: 8000, total_deaths: 6000, total_assists: 8000, total_shots_hit: 4500, total_shots_missed: 5500 },
      { hero_id: 31, matches: 1000, wins: 510, total_kills: 8500, total_deaths: 6000, total_assists: 8500 },
    ]);
    const synergies = parseHeroSynergies([
      { hero_id1: 1, hero_id2: 15, matches_played: 5000, wins: 2800 },
      { hero_id1: 1, hero_id2: 31, matches_played: 4000, wins: 2040 },
    ]);
    const counters = parseHeroCounters([
      { hero_id: 1, enemy_hero_id: 31, matches_played: 3000, wins: 1320 },
    ]);
    const resolve = (id: number) => DEADLOCK_HERO_FALLBACK_CATALOG[id] ?? null;

    const cardA = buildDeadlockPlayerCard({
      accountId: 1,
      profile: { account_id: 1, personaname: 'Alpha' },
      rank: { badge: 92 },
      heroStats: [
        { hero_id: 1, matches_played: 30, wins: 19, kills: 240, deaths: 100, assists: 260, networth_per_min: 1350, damage_per_min: 960, obj_damage_per_min: 170, accuracy: 0.48 },
        { hero_id: 15, matches_played: 10, wins: 5, kills: 60, deaths: 50, assists: 80, networth_per_min: 1180, damage_per_min: 720 },
      ],
      matchHistory: [
        { match_id: 777, hero_id: 1, start_time: 1_796_700_000, match_duration_s: 1900, match_result: 0, player_team: 0, player_kills: 10, player_deaths: 2, player_assists: 11, net_worth: 42_000 },
      ],
      mateStats: [{ mate_id: 2, matches_played: 14, wins: 9 }],
      mateProfiles: new Map([[2, { account_id: 2, personaname: 'Beta' }]]),
      heroes: {},
      globalMeta: meta,
      counters,
    });
    const cardB = buildDeadlockPlayerCard({
      accountId: 2,
      profile: { account_id: 2, personaname: 'Beta' },
      rank: { badge: 84 },
      heroStats: [
        { hero_id: 15, matches_played: 25, wins: 15, kills: 170, deaths: 95, assists: 220, networth_per_min: 1240, damage_per_min: 810, obj_damage_per_min: 130, accuracy: 0.42 },
      ],
      matchHistory: [],
      mateStats: [],
      mateProfiles: new Map(),
      heroes: {},
      globalMeta: meta,
      counters,
    });

    expect(cardA.topHeroes[0]?.metaDelta).toBe(13.3);
    expect(cardA.metaSummary.personalBans[0]?.enemyName).toBe('Lash');
    const playerHtml = renderDeadlockStatsPage({ result: { card: cardA, cached: false, stale: false, storedAt: '2026-12-09T12:00:00Z' } });
    expect(playerHtml).toContain('Личный бан-лист');
    expect(playerHtml).toContain('id="dlPrimeGrid"');
    expect(playerHtml).toContain('Эффективность пула');
    expect(playerHtml).toContain('/deadlock/match/777?focus=1');
    expect(playerHtml).toContain('/deadlock/duo?a=1&b=2');

    const cmp = computeCompareReport(cardA, cardB);
    expect(cmp.winsA).toBeGreaterThan(cmp.winsB);
    expect(cmp.sharedHeroes[0]?.name).toBe('Bebop');
    expect(renderDeadlockComparePage({ cardA, cardB, report: cmp })).toContain('Наложение радаров');

    const duo = computeDuoPlan(cardA, cardB, synergies, meta, resolve);
    expect(duo.shared?.matches).toBe(14);
    expect(duo.conflicts[0]?.name).toBe('Bebop');
    expect(duo.poolCombos[0]).toMatchObject({ duoWinrate: 56, synergyLift: 4 });
    expect(renderDeadlockDuoPage({ cardA, cardB, plan: duo })).toContain('Конфликт мейнов');

    const detail = buildMatchDetail(
      {
        match_info: {
          match_id: 777,
          duration_s: 1800,
          winning_team: 1,
          start_time: 1_796_700_000,
          mid_boss: [{ team_claimed: 1, destroyed_time_s: 1500 }],
          players: [
            { account_id: 1, hero_id: 1, team: 0, kills: 8, deaths: 4, assists: 5, net_worth: 38_000, last_hits: 140, denies: 5, level: 30, stats: [{ time_stamp_s: 900, net_worth: 22_000 }, { time_stamp_s: 1800, net_worth: 38_000, player_damage: 32_000, boss_damage: 6000, player_healing: 4000, gold_lane_creep: 18_000 }] },
            { account_id: 2, hero_id: 15, team: 1, kills: 11, deaths: 2, assists: 9, net_worth: 44_000, last_hits: 165, denies: 8, level: 33, mvp_rank: 1, stats: [{ time_stamp_s: 900, net_worth: 14_000 }, { time_stamp_s: 1800, net_worth: 44_000, player_damage: 41_000, boss_damage: 9500, player_healing: 2500, gold_player: 16_000 }] },
          ],
        },
      },
      new Map([[1, 'Alpha'], [2, 'Beta']]),
      resolve,
    );
    expect(detail).not.toBeNull();
    expect(detail?.winner).toBe('sapphire');
    expect(detail?.comebackSouls).toBe(8000);
    expect(detail?.midBosses).toHaveLength(1);
    const matchHtml = renderDeadlockMatchPage({ matchId: 777, match: detail, focusAccountId: 2 });
    expect(matchHtml).toContain('Перевес по душам');
    expect(matchHtml).toContain('Камбэк');
    expect(matchHtml).toContain('MVP #1');
  });
});
