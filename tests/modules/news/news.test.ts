import vm from 'node:vm';
import type { MessageCreateOptions } from 'discord.js';
import { describe, expect, it } from 'vitest';
import { LATEST_RELEASE } from '../../../src/modules/news/changelog.js';
import { buildCustomNewsPayload, buildReleasePayload, formatHighlightLine, splitNewsPoints } from '../../../src/modules/news/format.js';
import {
  checkAndPublishPatches,
  publishLatestIfNeeded,
  publishWeeklyWrappedIfNeeded,
  type NewsStore,
} from '../../../src/modules/news/index.js';
import { buildMetaDigestPayload, computeDeadlockMetaShifts, extractPatchBullets } from '../../../src/modules/news/meta-radar.js';
import type { NewsSettingsRow } from '../../../src/modules/news/schema.js';
import { renderSvgToPng } from '../../../src/modules/web/deadlock-card-png.js';
import type { DeadlockClubReport } from '../../../src/modules/web/deadlock-meta.js';
import type { DeadlockPlayerCard } from '../../../src/modules/web/deadlock-stats.js';
import {
  buildPersonalWrapped,
  isoWeekKey,
  renderClubWrappedPage,
  renderClubWrappedSvg,
  renderPersonalWrappedPage,
  renderPersonalWrappedSvg,
  WRAPPED_CLIENT_SCRIPT,
} from '../../../src/modules/web/wrapped-page.js';

function memoryStore(initial: Partial<NewsSettingsRow> | null = null): NewsStore {
  let row: NewsSettingsRow | null = initial
    ? {
        guildId: initial.guildId ?? '1',
        enabled: initial.enabled ?? true,
        metaEnabled: initial.metaEnabled ?? true,
        wrappedEnabled: initial.wrappedEnabled ?? true,
        promosEnabled: initial.promosEnabled ?? true,
        recapsEnabled: initial.recapsEnabled ?? true,
        liveBetsEnabled: initial.liveBetsEnabled ?? true,
        channelId: initial.channelId ?? null,
        mentionRoleId: initial.mentionRoleId ?? null,
        lastReleaseId: initial.lastReleaseId ?? null,
        lastGenshinReminder: initial.lastGenshinReminder ?? null,
        lastPatchGids: initial.lastPatchGids ?? {},
        lastMetaSnapshot: initial.lastMetaSnapshot ?? {},
        lastWrappedWeek: initial.lastWrappedWeek ?? null,
        updatedAt: new Date(),
      }
    : null;
  return {
    async get() {
      return row;
    },
    async save(guildId, patch) {
      row = {
        guildId,
        enabled: patch.enabled ?? row?.enabled ?? true,
        metaEnabled: patch.metaEnabled ?? row?.metaEnabled ?? true,
        wrappedEnabled: patch.wrappedEnabled ?? row?.wrappedEnabled ?? true,
        promosEnabled: patch.promosEnabled ?? row?.promosEnabled ?? true,
        recapsEnabled: patch.recapsEnabled ?? row?.recapsEnabled ?? true,
        liveBetsEnabled: patch.liveBetsEnabled ?? row?.liveBetsEnabled ?? true,
        channelId: patch.channelId !== undefined ? patch.channelId : (row?.channelId ?? null),
        mentionRoleId: patch.mentionRoleId !== undefined ? patch.mentionRoleId : (row?.mentionRoleId ?? null),
        lastReleaseId: patch.lastReleaseId !== undefined ? patch.lastReleaseId : (row?.lastReleaseId ?? null),
        lastGenshinReminder: patch.lastGenshinReminder !== undefined ? patch.lastGenshinReminder : (row?.lastGenshinReminder ?? null),
        lastPatchGids: patch.lastPatchGids ?? row?.lastPatchGids ?? {},
        lastMetaSnapshot: patch.lastMetaSnapshot ?? row?.lastMetaSnapshot ?? {},
        lastWrappedWeek: patch.lastWrappedWeek !== undefined ? patch.lastWrappedWeek : (row?.lastWrappedWeek ?? null),
        updatedAt: new Date(),
      };
      return row;
    },
  };
}

const SAMPLE_CLUB: DeadlockClubReport = {
  generatedAt: '2026-12-10T10:00:00.000Z',
  periodLabel: 'Неделя',
  memberCount: 2,
  liveCount: 0,
  members: [
    {
      userId: 'u1',
      discordName: 'Ace',
      accountId: 100,
      steamName: 'Ace',
      avatarUrl: null,
      rankLabel: 'Phantom II',
      rankScore: 82,
      rankColor: '#d4a64a',
      matchesAll: 120,
      matches7d: 14,
      winrateAll: 58.3,
      winrateRecent: 64.2,
      kda: 3.45,
      spm: 1020,
      topHero: 'Haze',
      topHeroImg: null,
      liveMatchId: null,
      score: 91,
    },
  ] as unknown as DeadlockClubReport['members'],
  duos: [{ accountIdA: 100, nameA: 'Ace', accountIdB: 101, nameB: 'Rex', matches: 8, wins: 6, losses: 2, winrate: 75 }] as unknown as DeadlockClubReport['duos'],
  records: [],
  awards: [{ icon: '★', title: 'MVP недели', winner: 'Ace', accountId: 100, stat: '58.3% WR', note: 'KDA 3.45', tone: 'gold' }],
};

describe('модуль коротких новостей (news)', () => {
  it('выделяет смысловой акцент до двоеточия и разбивает пункты', () => {
    expect(formatHighlightLine('Новый софт: 14 утилит на Rust')).toBe('• **Новый софт** — 14 утилит на Rust');
    expect(splitNewsPoints('Клипы: DXGI + звук; Аим — 3D-камера\nОбычная строка')).toEqual([
      '• **Клипы** — DXGI + звук',
      '• **Аим** — 3D-камера',
      '• Обычная строка',
    ]);
  });

  it('собирает человеческий анонс с валидными кнопками и режет небезопасные ссылки', () => {
    const payload = buildReleasePayload(LATEST_RELEASE, { publicBaseUrl: 'https://vichesuki.bothost.tech/' });
    expect(payload.embeds).toHaveLength(1);
    expect(payload.components).toHaveLength(1);

    const custom = buildCustomNewsPayload({
      title: 'Мини-обновление',
      pointsRaw: 'Починили пинг: теперь без задержек',
      linkUrl: 'javascript:alert(1)',
    });
    expect(custom.components).toBeUndefined();
  });

  it('автоматически постит свежий релиз один раз после ребута и не дублирует на следующем', async () => {
    const store = memoryStore();
    const sent: MessageCreateOptions[] = [];
    const send = async (_channelId: string, payload: MessageCreateOptions) => {
      sent.push(payload);
      return 'ok' as const;
    };

    const first = await publishLatestIfNeeded({ store, send, guildId: '1', defaultChannelId: '999', publicBaseUrl: 'https://vichesuki.bothost.tech' });
    const second = await publishLatestIfNeeded({ store, send, guildId: '1', defaultChannelId: '999', publicBaseUrl: 'https://vichesuki.bothost.tech' });
    expect(first.status).toBe('published');
    expect(second.status).toBe('already-sent');
    expect(sent).toHaveLength(1);
  });

  it('не постит при выключенной авто-отправке и при отсутствии канала', async () => {
    expect((await publishLatestIfNeeded({ store: memoryStore(), send: async () => 'ok', guildId: '1' })).status).toBe('no-channel');
    expect(
      (await publishLatestIfNeeded({ store: memoryStore({ enabled: false, channelId: '999' }), send: async () => 'ok', guildId: '1' })).status,
    ).toBe('disabled');
  });
});

describe('GigaMeta Radar (патчи Steam + сдвиги WR)', () => {
  it('чистит Steam BBCode и достаёт короткие тезисы', () => {
    const bullets = extractPatchBullets(
      '[h2]Major Balance Update[/h2]\n[*] Haze base bullet damage reduced from 6.2 to 5.7 across all stages.\n[*] Mid-boss respawn timer increased by 60 seconds.\nRead more at https://example.com',
    );
    expect(bullets).toHaveLength(3);
    expect(bullets[1]).toContain('Haze base bullet damage');
  });

  it('считает дельты винрейта и на первом запуске тихо запоминает gid без спама', async () => {
    const shifts = computeDeadlockMetaShifts(
      [
        { name: 'Haze', winrate: 55.2, tier: 'S', matches: 5000 },
        { name: 'Bebop', winrate: 46.1, tier: 'C', matches: 4000 },
      ],
      { Haze: 51.0, Bebop: 49.5 },
    );
    expect(shifts.hasDelta).toBe(true);
    expect(shifts.risers[0]?.name).toBe('Haze');
    expect(shifts.risers[0]?.delta).toBe(4.2);
    expect(shifts.fallers[0]?.name).toBe('Bebop');

    let currentGid = '1001';
    const fakeFetch = async (url: string) => {
      if (url.includes('ISteamNews')) {
        return new Response(
          JSON.stringify({ appnews: { newsitems: [{ gid: currentGid, title: 'Balance Update', url: 'https://store.steampowered.com/news/1', contents: 'Hero damage adjusted significantly for ranked balance.', date: 1796810000 }] } }),
          { status: 200 },
        );
      }
      return new Response('[]', { status: 200 });
    };
    const store = memoryStore({ channelId: '777' });
    const posted: MessageCreateOptions[] = [];
    const send = async (_ch: string, p: MessageCreateOptions) => {
      posted.push(p);
      return 'ok' as const;
    };

    const seed = await checkAndPublishPatches({ store, send, guildId: '1', fetchImpl: fakeFetch });
    expect(seed.seeded).toHaveLength(3);
    expect(posted).toHaveLength(0);

    currentGid = '1002';
    const alert = await checkAndPublishPatches({ store, send, guildId: '1', fetchImpl: fakeFetch, publicBaseUrl: 'https://vichesuki.bothost.tech' });
    expect(alert.published).toHaveLength(3);
    expect(posted).toHaveLength(3);

    const manual = buildMetaDigestPayload(
      { game: { id: 'deadlock', label: 'Deadlock', appId: 1422450, color: 0xc8ff2e, webPath: '/deadlock/meta' }, patch: null, ...shifts },
      { mode: 'manual', publicBaseUrl: 'https://vichesuki.bothost.tech' },
    );
    expect(manual.embeds).toHaveLength(1);
  });
});

describe('GigaWrapped (слайды, PNG-постеры и понедельничная отправка)', () => {
  it('строит персональный и клубный Wrapped, рендерит валидный PNG и клиентский JS', () => {
    const fakeCard = {
      accountId: 883807189,
      name: 'AcePlayer',
      rank: { label: 'Phantom II' },
      totals: { matches: 90, wins: 54, losses: 36, winrate: 60, avgKills: 10.2, avgDeaths: 4.1, avgAssists: 9.5, kda: 4.8, networthPerMin: 1110, damagePerMin: 900 },
      advanced: { periods: [{ key: '7d', label: '7д', matches: 12, wins: 8, losses: 4, winrate: 66.7, deltaVsAll: 6.7, kda: 5.1 }] },
      topHeroes: [{ heroId: 13, name: 'Haze', imageUrl: null, matches: 30, winrate: 63.3, kda: 4.9, timePlayedSec: 54_000, mvpTotal: 7, metaDelta: 4.1 }],
      recentMatches: [
        { matchId: 1, heroName: 'Haze', win: true, kills: 16, deaths: 2, assists: 10 },
        { matchId: 2, heroName: 'Haze', win: true, kills: 12, deaths: 3, assists: 8 },
        { matchId: 3, heroName: 'Bebop', win: false, kills: 2, deaths: 11, assists: 4 },
      ],
      mates: [{ accountId: 2, name: 'DuoBro', matches: 15, wins: 11, losses: 4, winrate: 73.3 }],
      enemies: [{ accountId: 3, name: 'Rival', matches: 4, wins: 1, losses: 3, winrate: 25 }],
    } as unknown as DeadlockPlayerCard;

    const w = buildPersonalWrapped(fakeCard);
    expect(w.archetype.title).toBe('Главный босс лобби');
    expect(w.bestStreak).toBe(2);
    expect(w.bestMatch?.matchId).toBe(1);
    expect(w.roughMatch?.matchId).toBe(3);

    const personalHtml = renderPersonalWrappedPage({ wrapped: w, publicBaseUrl: 'https://vichesuki.bothost.tech' });
    const clubHtml = renderClubWrappedPage({ report: SAMPLE_CLUB, publicBaseUrl: 'https://vichesuki.bothost.tech' });
    expect(personalHtml).toContain('AcePlayer');
    expect(clubHtml).toContain('MVP недели');

    const pPng = renderSvgToPng(renderPersonalWrappedSvg(w), 600);
    const cPng = renderSvgToPng(renderClubWrappedSvg(SAMPLE_CLUB), 600);
    expect(pPng.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(cPng.subarray(0, 4).toString('hex')).toBe('89504e47');
    expect(() => new vm.Script(WRAPPED_CLIENT_SCRIPT)).not.toThrow();
    expect(isoWeekKey(new Date('2026-12-14T12:00:00Z'))).toMatch(/^2026-W\d{2}$/);
  });

  it('отправляет еженедельный GigaWrapped ровно один раз за ISO-неделю', async () => {
    const store = memoryStore({ channelId: '555' });
    let count = 0;
    const monday = new Date('2026-12-14T12:00:00Z');
    const deps = {
      store,
      loadClub: async () => SAMPLE_CLUB,
      send: async () => {
        count += 1;
        return 'ok' as const;
      },
      guildId: '1',
      now: monday,
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    };
    expect(await publishWeeklyWrappedIfNeeded(deps)).toBe('published');
    expect(await publishWeeklyWrappedIfNeeded(deps)).toBe('already-sent');
    expect(count).toBe(1);
  });
});
