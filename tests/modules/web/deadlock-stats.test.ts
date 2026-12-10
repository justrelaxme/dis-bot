import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { createDlDigestCommand } from '../../../src/modules/identity/commands/dldigest.js';
import { createDlStatsCommand } from '../../../src/modules/identity/commands/dlstats.js';
import { renderSvgToPng } from '../../../src/modules/web/deadlock-card-png.js';
import {
  buildMetadataReplayFilm,
  renderDeadlockReplayPage,
  REPLAY_CLIENT_SCRIPT,
} from '../../../src/modules/web/deadlock-replay.js';
import {
  buildDeadlockDigestMessage,
  CLUB_CLIENT_SCRIPT,
  LIVE_CLIENT_SCRIPT,
  renderDeadlockClubPage,
  renderDeadlockLivePage,
} from '../../../src/modules/web/deadlock-club.js';
import {
  buildClubReport,
  buildMatchDetail,
  buildMetaReport,
  computeCompareReport,
  computeDuoPlan,
  computeLaneThreats,
  computeRankPercentile,
  parseActiveMatches,
  parseGlobalHeroMeta,
  parseHeroCounters,
  parseHeroSynergies,
  parseLaneMatchups,
  parseRankDistribution,
  parseUpgradeItems,
  pickTopHeroBuilds,
} from '../../../src/modules/web/deadlock-meta.js';
import {
  DUO_CLIENT_SCRIPT,
  MATCH_CLIENT_SCRIPT,
  META_CLIENT_SCRIPT,
  renderDeadlockComparePage,
  renderDeadlockDuoPage,
  renderDeadlockMatchPage,
  renderDeadlockMetaPage,
  renderDeadlockPlayerCardSvg,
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

  it('считает перцентиль рангов, опасные линии, билды, предметы/смерти матча, тир-лист и SVG-визитку', () => {
    expect(() => new vm.Script(META_CLIENT_SCRIPT)).not.toThrow();

    const dist = parseRankDistribution([
      { badge: 11, rank: 1, subrank: 1, players: 200 },
      { badge: 51, rank: 5, subrank: 1, players: 500 },
      { badge: 92, rank: 9, subrank: 2, players: 200 },
      { badge: 116, rank: 11, subrank: 6, players: 100 },
    ]);
    const pct = computeRankPercentile(92, 'Phantom 2', dist);
    expect(pct?.percentileBetter).toBe(80);
    expect(pct?.topPct).toBe(20);
    expect(pct?.tiers.find((t) => t.isPlayer)?.rank).toBe(9);

    const resolve = (id: number) => DEADLOCK_HERO_FALLBACK_CATALOG[id] ?? null;
    const lanes = parseLaneMatchups([
      { assigned_lane: 1, hero_ids: [1, 13], enemy_hero_ids: [15, 31], wins: 130, matches_played: 300, net_worth_diff: -620 },
    ]);
    const threats = computeLaneThreats([{ heroId: 1, name: 'Infernus', matches: 20 }], lanes, resolve);
    expect(threats.map((t) => t.enemyName)).toContain('Bebop');
    expect(threats[0]?.avgNwDiff).toBe(-620);

    const builds = pickTopHeroBuilds(
      15,
      'Bebop',
      [
        { hero_id: 15, hero_build_id: 1084, wins: 600, matches: 1000, players: 400 },
        { hero_id: 15, hero_build_id: 9999, wins: 50, matches: 60, players: 30 },
        { hero_id: 15, hero_build_id: 2048, wins: 270, matches: 500, players: 200 },
      ],
      [{ hero_build: { hero_id: 15, hero_build_id: 1084, name: 'UltraGUNBOP', last_updated_timestamp: 1_796_000_000 } }],
    );
    expect(builds[0]).toMatchObject({ buildId: 1084, name: 'UltraGUNBOP', winrate: 60 });
    expect(builds).toHaveLength(2);

    const items = parseUpgradeItems([
      { id: 101, name: 'Extended Magazine', image_webp: 'https://cdn.example/mag.webp', item_slot_type: 'weapon', item_tier: 1 },
      { id: 202, name: 'Glass Cannon', image_webp: 'https://cdn.example/gc.webp', item_slot_type: 'weapon', item_tier: 4 },
    ]);
    const detail = buildMatchDetail(
      {
        match_info: {
          match_id: 888,
          duration_s: 1200,
          winning_team: 0,
          start_time: 1_796_700_000,
          players: [
            {
              account_id: 10,
              player_slot: 1,
              hero_id: 1,
              team: 0,
              kills: 2,
              deaths: 0,
              assists: 1,
              net_worth: 20_000,
              stats: [
                { time_stamp_s: 600, net_worth: 9_500, player_damage: 4_200, boss_damage: 1_100 },
                { time_stamp_s: 1200, net_worth: 20_000, player_damage: 11_000, boss_damage: 3_500 },
              ],
              items: [
                { item_id: 101, game_time_s: 90, sold_time_s: 500 },
                { item_id: 202, game_time_s: 800, sold_time_s: 0 },
              ],
            },
            {
              account_id: 20,
              player_slot: 7,
              hero_id: 15,
              team: 1,
              kills: 0,
              deaths: 2,
              assists: 0,
              net_worth: 15_000,
              stats: [
                { time_stamp_s: 600, net_worth: 7_500, player_damage: 2_800, boss_damage: 500 },
                { time_stamp_s: 1200, net_worth: 15_000, player_damage: 7_000, boss_damage: 1_200 },
              ],
              death_details: [
                { game_time_s: 240, time_to_kill_s: 3.5, killer_player_slot: 1, death_duration_s: 18, death_pos: { x: -4000, y: 1200 }, killer_pos: { x: -4500, y: 900 } },
                { game_time_s: 660, time_to_kill_s: 4.5, killer_player_slot: 1, death_duration_s: 32, death_pos: { x: 2200, y: -3100 }, killer_pos: { x: 1800, y: -2700 } },
              ],
            },
          ],
        },
      },
      new Map([[10, 'Alpha'], [20, 'Beta']]),
      resolve,
      items,
    );
    expect(detail?.amber[0]?.items.map((i) => i.name)).toEqual(['Glass Cannon']);
    expect(detail?.amber[0]?.itemEvents).toHaveLength(2);
    expect(detail?.amber[0]?.itemEvents[0]?.soldLabel).toBe('8:20');
    expect(detail?.sapphire[0]?.timeDeadSec).toBe(50);
    expect(detail?.sapphire[0]?.avgTtkSec).toBe(4);
    expect(detail?.deathEvents[0]).toMatchObject({ killerHero: 'Infernus', dx: -4000, dy: 1200, kx: -4500, ky: 900 });
    expect(detail?.playerPacing[0]?.marks[0]).toMatchObject({ min: 10, nw: 9500, avgNw: 8500, leadNw: 1000 });
    const matchHtml = renderDeadlockMatchPage({ matchId: 888, match: detail, focusAccountId: 20 });
    expect(matchHtml).toContain('Финальный закуп');
    expect(matchHtml).toContain('Glass Cannon');
    expect(matchHtml).toContain('Анализ смертей и таймлайн');
    expect(matchHtml).toContain('Карта смертей и килл-векторов');
    expect(matchHtml).toContain('Лента таймингов закупа');
    expect(matchHtml).toContain('Пейсинг матча');
    expect(matchHtml).toContain('/deadlock/compare?a=20&b=10');
    expect(() => new vm.Script(MATCH_CLIENT_SCRIPT)).not.toThrow();

    const meta = parseGlobalHeroMeta([
      { hero_id: 1, matches: 10000, wins: 5400, total_kills: 80000, total_deaths: 50000, total_assists: 90000 },
      { hero_id: 15, matches: 8000, wins: 4000, total_kills: 50000, total_deaths: 50000, total_assists: 60000 },
      { hero_id: 31, matches: 6000, wins: 2700, total_kills: 35000, total_deaths: 50000, total_assists: 45000 },
    ]);
    const synergies = parseHeroSynergies([{ hero_id1: 1, hero_id2: 15, matches_played: 500, wins: 300 }]);
    const counters = parseHeroCounters([{ hero_id: 15, enemy_hero_id: 31, matches_played: 500, wins: 210 }]);
    const report = buildMetaReport(meta, synergies, counters, resolve);
    expect(report.heroes[0]?.tier).toBe('S');
    expect(report.topDuos[0]?.synergyLift).toBe(6);
    expect(renderDeadlockMetaPage({ report })).toContain('Тир-лист героев');

    const xssCard = buildDeadlockPlayerCard({
      accountId: 42,
      profile: { account_id: 42, personaname: '<script>alert(1)</script>' },
      rank: { badge: 92 },
      heroStats: [{ hero_id: 1, matches_played: 10, wins: 6, kills: 60, deaths: 30, assists: 50, networth_per_min: 1200 }],
      matchHistory: [],
      mateStats: [],
      mateProfiles: new Map(),
      heroes: {},
      rankDist: dist,
      laneMatchups: lanes,
      buildHero: { heroId: 15, name: 'Bebop', reason: 'review' },
      recommendedBuilds: builds,
    });
    const svg = renderDeadlockPlayerCardSvg(xssCard);
    expect(svg.startsWith('<?xml')).toBe(true);
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('ТОП 20.0%');
    const png = renderSvgToPng(svg);
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(png.length).toBeGreaterThan(2000);
    const html = renderDeadlockStatsPage({
      result: { card: xssCard, cached: false, stale: false, storedAt: '2026-12-09T12:00:00Z' },
      publicBaseUrl: 'https://vichesuki.bothost.tech/',
    });
    expect(html).toContain('https://vichesuki.bothost.tech/deadlock/player/42/card.png');
    expect(html).toContain('Распределение рангов');
    expect(html).toContain('Опасные линии (15 мин)');
    expect(html).toContain('UltraGUNBOP');

    expect(() => new vm.Script(CLUB_CLIENT_SCRIPT)).not.toThrow();
    expect(() => new vm.Script(LIVE_CLIENT_SCRIPT)).not.toThrow();
    const active = parseActiveMatches(
      [
        {
          match_id: 999001,
          start_time: 1_796_800_000,
          net_worth_team_0: 52_000,
          net_worth_team_1: 48_000,
          spectators: 12,
          match_score: 2600,
          region_mode_parsed: 'europe',
          game_mode_parsed: 'KECitadelGameModeNormal',
          match_mode_parsed: 'Ranked',
          players: [
            { account_id: 42, team: 0, hero_id: 1 },
            { account_id: 99, team: 1, hero_id: 15 },
          ],
        },
      ],
      resolve,
    );
    expect(active).toHaveLength(1);
    const club = buildClubReport([{ userId: 'u1', discordName: 'TestUser', accountId: 42, card: xssCard }], active);
    expect(club.liveCount).toBe(1);
    expect(club.awards.length).toBeGreaterThan(0);
    expect(renderDeadlockClubPage({ report: club })).toContain('Клуб сервера');
    expect(renderDeadlockLivePage({ matches: active, clubAccountIds: new Set([42]) })).toContain('Матчи в эфире');
    expect(buildDeadlockDigestMessage(club, 'https://vichesuki.bothost.tech').embeds[0]?.data.title).toContain('Дайджест клуба Deadlock');
    expect(createDlDigestCommand({ db: {} as never, guildId: 'g1', service: {} as never }).builder.name).toBe('dldigest');
  });

  it('команда /dlstats резолвит привязанный Steam и просит /link при его отсутствии', async () => {
    const sampleCard = buildDeadlockPlayerCard({
      accountId: 12345,
      profile: { account_id: 12345, personaname: 'Yoshi' },
      rank: { badge: 94 },
      heroStats: [{ hero_id: 15, matches_played: 20, wins: 12, kills: 120, deaths: 60, assists: 140, networth_per_min: 1300 }],
      matchHistory: [],
      mateStats: [],
      mateProfiles: new Map(),
      heroes: {},
    });
    const editReply = vi.fn().mockResolvedValue(undefined);
    const fakeService = {
      resolveAccountQuery: vi.fn().mockResolvedValue(12345),
      getPlayerCard: vi.fn().mockResolvedValue({ card: sampleCard, cached: false, stale: false, storedAt: '2026-12-09T12:00:00Z' }),
    };
    const cmdUnlinked = createDlStatsCommand({
      linking: { listAccounts: vi.fn().mockResolvedValue([]) },
      service: fakeService as never,
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(cmdUnlinked.builder.name).toBe('dlstats');
    const makeInteraction = (query: string | null) =>
      ({
        user: { id: 'u1', displayName: 'Yoshi' },
        options: { getString: () => query, getUser: () => null },
        editReply,
      }) as never;

    await expect(cmdUnlinked.execute(makeInteraction(null), {} as never)).rejects.toThrow('/link steam');

    const cmdLinked = createDlStatsCommand({
      linking: { listAccounts: vi.fn().mockResolvedValue([{ provider: 'steam', externalId: '76561197960278073' }] as never) },
      service: fakeService as never,
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    await cmdLinked.execute(makeInteraction(null), {} as never);
    expect(editReply).toHaveBeenCalledTimes(1);
    const payload = editReply.mock.calls[0]?.[0] as { embeds: { data: { title?: string } }[]; components: unknown[] };
    expect(payload.embeds[0]?.data.title).toContain('Yoshi');
    expect(payload.components).toHaveLength(1);
  });

  it('builds deterministic 2D replay film with death grades, episodes, and valid client script', () => {
    const match = buildMatchDetail(
      {
        match_info: {
          match_id: 151765909,
          duration_s: 1620,
          winning_team: 0,
          start_time: 1_760_000_000,
          mid_boss: [{ team_killed: 0, team_claimed: 0, destroyed_time_s: 960 }],
          players: [
            {
              account_id: 101,
              player_slot: 1,
              hero_id: 13,
              team: 0,
              kills: 6,
              deaths: 2,
              assists: 4,
              net_worth: 26000,
              level: 16,
              stats: [
                { time_stamp_s: 300, net_worth: 5000 },
                { time_stamp_s: 600, net_worth: 12000 },
                { time_stamp_s: 900, net_worth: 21000 },
              ],
              death_details: [
                { game_time_s: 210, time_to_kill_s: 1.9, killer_player_slot: 2, death_duration_s: 15, death_pos: { x: 1200, y: -900 }, killer_pos: { x: 800, y: -600 } },
                { game_time_s: 740, time_to_kill_s: 5.4, killer_player_slot: 2, death_duration_s: 28, death_pos: { x: -400, y: 1500 }, killer_pos: { x: -100, y: 1200 } },
              ],
            },
            {
              account_id: 202,
              player_slot: 2,
              hero_id: 1,
              team: 1,
              kills: 2,
              deaths: 1,
              assists: 1,
              net_worth: 19000,
              level: 14,
              stats: [
                { time_stamp_s: 300, net_worth: 4800 },
                { time_stamp_s: 600, net_worth: 8000 },
                { time_stamp_s: 900, net_worth: 14500 },
              ],
              death_details: [
                { game_time_s: 744, time_to_kill_s: 4.1, killer_player_slot: 1, death_duration_s: 25, death_pos: { x: -120, y: 1180 }, killer_pos: { x: -380, y: 1480 } },
              ],
            },
          ],
        },
      },
      new Map([
        [101, 'Alpha'],
        [202, 'Bravo'],
      ]),
      (id) => ({ id, name: id === 13 ? 'Haze' : 'Infernus', imageUrl: null }),
    );
    expect(match).not.toBeNull();
    const film = buildMetadataReplayFilm(match!, 101);
    expect(film.schemaVersion).toBe(1);
    expect(film.source).toBe('metadata');
    expect(film.summary.coachRating).toBeGreaterThanOrEqual(18);
    expect(film.summary.coachRating).toBeLessThanOrEqual(99);
    expect(film.summary.deathsGraded.mistake).toBe(1);
    expect(film.summary.deathsGraded.trade).toBe(1);
    expect(film.episodes.some((e) => e.kind === 'objective')).toBe(true);
    expect(film.episodes.some((e) => e.kind === 'mistake' && e.demoCommand.startsWith('demo_gototick '))).toBe(true);
    for (let i = 1; i < film.episodes.length; i += 1) {
      expect(film.episodes[i]!.pauseSec).toBeGreaterThanOrEqual(film.episodes[i - 1]!.pauseSec);
    }
    const html = renderDeadlockReplayPage({
      matchId: 151765909,
      match: match!,
      film,
      focusAccountId: 101,
      salts: { matchId: 151765909, metadataSalt: 1, replaySalt: 2, demoUrl: 'http://example.invalid/demo.dem.bz2' },
    });
    expect(html).toContain('rpCanvas');
    expect(html).toContain('rpDropzone');
    expect(html).toContain('gigalock-replay.exe --match 151765909 --focus 101');
    expect(() => new vm.Script(REPLAY_CLIENT_SCRIPT)).not.toThrow();
  });
});
