import { describe, expect, it, vi } from 'vitest';
import {
  buildDeadlockPlayerCard,
  createDeadlockStatsService,
  parseDeadlockAccountId,
  renderDeadlockStatsPage,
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
      if (url.includes('/v2/heroes')) return jsonResponse([{ id: 6, name: 'Abrams' }]);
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

  it('не кэширует пустой справочник героев при временном сбое assets.deadlock-api.com', async () => {
    let heroCalls = 0;
    const fetchMock = vi.fn<FetchLike>(async (url) => {
      if (url.includes('/v2/heroes')) {
        heroCalls += 1;
        if (heroCalls <= 2) return jsonResponse({}, 503);
        return jsonResponse([{ id: 6, name: 'Abrams' }]);
      }
      if (url.includes('/players/steam')) return jsonResponse([{ account_id: 77, personaname: 'Test' }]);
      if (url.includes('/rank')) return jsonResponse({ badge: 81 });
      if (url.includes('/hero-stats')) return jsonResponse([{ hero_id: 6, matches_played: 3, wins: 2, kills: 9, deaths: 3, assists: 12 }]);
      return jsonResponse([]);
    });

    const service = createDeadlockStatsService({ fetchImpl: fetchMock });
    const first = await service.getPlayerCard(77);
    expect(first.card.topHeroes[0]?.name).toBe('Герой #6');

    const second = await service.getPlayerCard(78);
    expect(second.card.topHeroes[0]?.name).toBe('Abrams');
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
});
