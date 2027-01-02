import type { Client } from 'discord.js';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Cache } from '../../core/cache.js';
import type { Database } from '../../core/db/client.js';
import type { Logger } from '../../core/logger.js';
import { verificationPossible } from '../identity/providers/provider.js';
import { gameAccounts, playerPages } from '../identity/schema.js';
import { ACHIEVEMENTS } from '../progression/rules.js';
import { achievements } from '../progression/schema.js';
import { DEADLOCK_MODE } from '../identity/ranks/deadlock.js';
import { rankScore } from '../identity/ranks/compare.js';
import type { ProviderId, RankScale, RankSource } from '../identity/schema.js';
import { KNOWN_TOURNAMENT_GAMES, TOURNAMENT_GAME_LABELS } from '../tournaments/games.js';
import {
  matchDrafts,
  tournamentEntrants,
  tournamentMatches,
  tournaments,
  type TournamentGame,
} from '../tournaments/schema.js';
import { TITLE_BONUS } from '../tournaments/placements.js';
import { createCircuitService, sharedPlaces } from '../tournaments/services/circuit.js';
import { finishedTournaments, playerRecord, titlesByTeam } from '../tournaments/services/records.js';
import { GAME_RANK_MODES, GAME_TO_PROVIDER } from '../tournaments/services/strength.js';
import {
  page,
  renderBracket,
  renderHall,
  renderLeaderboard,
  renderNotFound,
  renderPlayer,
  renderSeason,
  type LeaderboardEntry,
  type PlayerView,
} from './render.js';
import { listVerifiedSteamClubLinks, loadServerClubReport, renderDeadlockClubPage } from './deadlock-club.js';
import { registerAiAssistantRoutes } from './ai/routes.js';
import { registerBracketRoutes } from './bracket/routes.js';
import { registerComicsRoutes } from './comics/routes.js';
import { registerGeoDuelRoutes } from './geo/routes.js';
import { registerGigaSearchRoutes } from './search/routes.js';
import { registerCurioRoutes } from './curio/routes.js';
import { registerRazryvRoutes } from './razryv/routes.js';
import { registerRusKingdomsRoutes } from './ruskingdoms/routes.js';
import { registerAppsRoutes } from './apps-page.js';
import { registerGamesHubRoutes } from './games/routes.js';
import { registerKrillionRoutes } from './krillion-routes.js';
import { registerStratRoutes } from './strat-board.js';
import { registerStudioRoutes } from './studio/routes.js';
import { registerVodRoutes } from './vod-room.js';
import { registerWrappedRoutes } from './wrapped-page.js';
import { registerDeadlockExtrasRoutes } from './deadlock-extras.js';
import { createDeadlockStatsService, registerDeadlockStatsRoutes } from './deadlock-stats.js';
import { registerGenshinAbyssRoutes } from './genshin-abyss.js';
import { registerGenshinBuilderRoutes } from './genshin-builder.js';
import { registerGenshinExtrasRoutes } from './genshin-extras.js';
import { createGoodImportStore } from './genshin-good.js';
import { registerGenshinKingRoutes } from './genshin-king.js';
import { renderGenshinClubPage } from './genshin-pages.js';
import { createGenshinStatsService, loadGenshinClubReport, registerGenshinStatsRoutes } from './genshin-stats.js';
import { registerModelAssetRoutes, scanModelInventory } from './models.js';
import { RULES_STYLE, renderRules } from './rules.js';
import { renderUniversePage } from './universe-page.js';
import { planetByGame } from './worlds.js';

/** Название игры для строки привязки на карточке игрока. */
const PROVIDER_GAMES: Record<ProviderId, string> = {
  steam: 'Steam (Dota 2 / Deadlock)',
  'riot-lol': 'League of Legends',
  'riot-tft': 'Teamfight Tactics',
  'riot-valorant': 'Valorant',
  enka: 'Genshin Impact',
};

/** Название игры по конкретному режиму ранга — нужно для Steam, где живут Dota 2 и Deadlock. */
const MODE_GAMES: Record<string, string> = {
  'dota-mmr': 'Dota 2',
  [DEADLOCK_MODE]: 'Deadlock',
};

/** Провайдеры, у которых привязку подтвердить нечем: их ранг показывается с пометкой. */
const UNVERIFIABLE = (Object.keys(PROVIDER_GAMES) as ProviderId[]).filter((provider) => !verificationPossible(provider));
const PAGE_TTL_MS = 60 * 1_000;
const PAGE_STALE_MS = 10 * 60 * 1_000;

/**
 * Страницы события — список турниров и сетка. Им та же стратегия противопоказана, и это
 * выяснилось на живом турнире: капитан отметил состав, а страница показывала прежний
 * статус. Причём не только минуту: `swr` отдаёт устаревшее сразу и обновляет в фоне, так
 * что первая перезагрузка после минуты снова показывала старое, и лишь следующая — новое.
 * Для страницы, которая обещает «обновляется по ходу вечера», это выглядит поломкой.
 *
 * Поэтому здесь короткая свежесть и **нет** окна устаревания: как только пять секунд
 * прошли, страница собирается заново под локом. Толпу, пришедшую по ссылке из объявления,
 * лок держит по-прежнему — а он и был единственной причиной кэшировать эти страницы.
 * Цена решения: если Postgres на секунду отвалится, вместо устаревшей страницы будет
 * ошибка. Для страницы события это честнее: устаревшая сетка хуже отсутствующей, потому
 * что по ней принимают решения.
 */
const LIVE_TTL_MS = 5_000;

const LEADERBOARD_LIMIT = 100;
const HALL_LIMIT = 50;
const TITLES_LIMIT = 10;

/** `db.execute` требует, чтобы форма строки была совместима с Record<string, unknown>. */
interface LeaderboardRow extends Record<string, unknown> {
  display_name: string;
  mode: string;
  scale: RankScale;
  tier: string | null;
  division: string | null;
  points: number | null;
  source: RankSource;
}

export interface WebRoutesDeps {
  db: Database;
  cache: Cache;
  logger: Logger;
  discordClient?: Client;
  publicBaseUrl?: string;
  hoyolabCookie?: string;
  /**
   * Сервер, чью летопись показываем. Бот живёт на одном сервере (DISCORD_GUILD_ID), но
   * база на это не рассчитана: страницы без фильтра однажды смешали бы два сервера в
   * одну таблицу, и объяснять это пришлось бы уже пользователям.
   */
  guildId: string;
}

// Принимаем все понимаемые дисциплины (включая LoL и TFT), как и обещает render.ts:
// старые ссылки на лидерборды не должны превращаться в 404.
function isGame(value: string): value is TournamentGame {
  return (KNOWN_TOURNAMENT_GAMES as readonly string[]).includes(value);
}

export function registerWebRoutes(server: FastifyInstance, deps: WebRoutesDeps): void {
  const { db, cache } = deps;
  const circuit = createCircuitService({ db });
  registerModelAssetRoutes(server);
  const deadlockService = createDeadlockStatsService({ cache });
  const resolveDeadlockDraftUrl = async (): Promise<string | null> => {
    const [row] = await db
      .select({ matchId: matchDrafts.matchId })
      .from(matchDrafts)
      .innerJoin(tournaments, eq(tournaments.id, matchDrafts.tournamentId))
      .where(
        and(
          eq(tournaments.guildId, deps.guildId),
          eq(tournaments.game, 'deadlock'),
          eq(tournaments.state, 'running'),
          isNull(matchDrafts.completedAt),
        ),
      )
      .orderBy(desc(matchDrafts.id))
      .limit(1);
    return row ? `/draft/${row.matchId}` : null;
  };
  registerDeadlockStatsRoutes(server, {
    cache,
    service: deadlockService,
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    resolveDraftUrl: resolveDeadlockDraftUrl,
    resolveClubAccountIds: async () => new Set((await listVerifiedSteamClubLinks(db)).map((l) => l.accountId)),
  });
  registerAppsRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    resolveDraftUrl: resolveDeadlockDraftUrl,
  });
  registerRazryvRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerRusKingdomsRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerCurioRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerKrillionRoutes(server, {
    db,
    guildId: deps.guildId,
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  const { hub } = registerGamesHubRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerAiAssistantRoutes(server, {
    hub,
    guildId: deps.guildId,
    ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    logger: deps.logger,
  });
  registerGigaSearchRoutes(server, {
    guildId: deps.guildId,
    ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    logger: deps.logger,
  });
  registerGeoDuelRoutes(server, {
    guildId: deps.guildId,
    ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    logger: deps.logger,
  });
  registerBracketRoutes(server, {
    guildId: deps.guildId,
    ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    logger: deps.logger,
  });
  registerComicsRoutes(server, {
    guildId: deps.guildId,
    ...(deps.discordClient ? { discordClient: deps.discordClient } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
    logger: deps.logger,
  });
  registerStudioRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerWrappedRoutes(server, {
    db,
    cache,
    guildId: deps.guildId,
    service: deadlockService,
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerStratRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerVodRoutes(server, {
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerDeadlockExtrasRoutes(server, {
    db,
    cache,
    guildId: deps.guildId,
    service: deadlockService,
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });

  server.get<{ Querystring: { refresh?: string } }>('/deadlock/club', async (request, reply) => {
    const [draftUrl, report] = await Promise.all([
      resolveDeadlockDraftUrl(),
      loadServerClubReport({
        db,
        guildId: deps.guildId,
        service: deadlockService,
        cache,
        forceRefresh: request.query.refresh === '1',
      }),
    ]);
    return reply
      .header('cache-control', 'private, max-age=60')
      .type('text/html; charset=utf-8')
      .send(renderDeadlockClubPage({ report, draftUrl }));
  });

  server.get('/api/deadlock/club', async (_request, reply) => {
    const report = await loadServerClubReport({ db, guildId: deps.guildId, service: deadlockService, cache });
    return reply.header('cache-control', 'private, max-age=60').send(report);
  });

  const genshinService = createGenshinStatsService({
    cache,
    ...(deps.hoyolabCookie ? { hoyolabCookie: deps.hoyolabCookie } : {}),
  });
  registerGenshinStatsRoutes(server, {
    cache,
    service: genshinService,
    ...(deps.hoyolabCookie ? { hoyolabCookie: deps.hoyolabCookie } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerGenshinExtrasRoutes(server, {
    db,
    guildId: deps.guildId,
    cache,
    service: genshinService,
    ...(deps.hoyolabCookie ? { hoyolabCookie: deps.hoyolabCookie } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  const goodImportStore = createGoodImportStore();
  registerGenshinBuilderRoutes(server, {
    db,
    cache,
    service: genshinService,
    importStore: goodImportStore,
    ...(deps.hoyolabCookie ? { hoyolabCookie: deps.hoyolabCookie } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  registerGenshinAbyssRoutes(server, {
    db,
    cache,
    service: genshinService,
    importStore: goodImportStore,
    ...(deps.hoyolabCookie ? { hoyolabCookie: deps.hoyolabCookie } : {}),
  });
  registerGenshinKingRoutes(server, {
    db,
    guildId: deps.guildId,
    cache,
    service: genshinService,
    ...(deps.hoyolabCookie ? { hoyolabCookie: deps.hoyolabCookie } : {}),
    ...(deps.publicBaseUrl ? { publicBaseUrl: deps.publicBaseUrl } : {}),
  });
  server.get<{ Querystring: { refresh?: string } }>('/genshin/club', async (request, reply) => {
    const report = await loadGenshinClubReport({
      db,
      guildId: deps.guildId,
      service: genshinService,
      cache,
      forceRefresh: request.query.refresh === '1',
    });
    return reply.header('cache-control', 'private, max-age=60').type('text/html; charset=utf-8').send(renderGenshinClubPage(report));
  });
  server.get('/api/genshin/club', async (_request, reply) => {
    const report = await loadGenshinClubReport({ db, guildId: deps.guildId, service: genshinService, cache });
    return reply.header('cache-control', 'private, max-age=60').send(report);
  });

  /** Отдаёт готовый HTML из кэша, а если его нет — строит и кладёт. */
  async function cached(
    key: string,
    build: () => Promise<string>,
    ttlMs = PAGE_TTL_MS,
    staleMs = PAGE_STALE_MS,
  ): Promise<string> {
    const result = await cache.swr(key, { ttlMs, staleMs, load: build });
    return result.value;
  }

  /** Страница события: короткая свежесть, без окна устаревания. */
  const cachedLive = (key: string, build: () => Promise<string>): Promise<string> =>
    cached(key, build, LIVE_TTL_MS, LIVE_TTL_MS);

  async function buildUniverse(initialGame: TournamentGame | 'founder' | null): Promise<string> {
    const [rows, openDrafts] = await Promise.all([
      db
        .select({
          tournament: tournaments,
          entrantCount: sql<number>`count(${tournamentEntrants.id})::int`,
        })
        .from(tournaments)
        .leftJoin(
          tournamentEntrants,
          and(eq(tournamentEntrants.tournamentId, tournaments.id), sql`${tournamentEntrants.withdrawnAt} is null`),
        )
        .where(eq(tournaments.guildId, deps.guildId))
        .groupBy(tournaments.id)
        .orderBy(desc(tournaments.id))
        .limit(30),
      db
        .select({ matchId: matchDrafts.matchId, game: tournaments.game })
        .from(matchDrafts)
        .innerJoin(tournaments, eq(tournaments.id, matchDrafts.tournamentId))
        .where(and(eq(tournaments.guildId, deps.guildId), eq(tournaments.state, 'running'), isNull(matchDrafts.completedAt)))
        .orderBy(desc(matchDrafts.id))
        .limit(12),
    ]);

    const liveDrafts: Partial<Record<TournamentGame, string>> = {};
    for (const row of openDrafts) {
      if (!liveDrafts[row.game]) liveDrafts[row.game] = `/draft/${row.matchId}`;
    }

    return renderUniversePage({
      initialGame,
      liveDrafts,
      models: scanModelInventory(),
      tournaments: rows.map((row) => ({
        id: row.tournament.id,
        name: row.tournament.name,
        game: row.tournament.game,
        state: row.tournament.state,
        entryMode: row.tournament.entryMode,
        teamSize: row.tournament.teamSize,
        entrantCount: row.entrantCount,
      })),
    });
  }

  server.get('/', async (_request, reply) => {
    const html = await cachedLive('web:index', () => buildUniverse(null));
    return reply.type('text/html; charset=utf-8').send(html);
  });

  server.get('/worlds', async (_request, reply) => {
    const html = await cachedLive('web:worlds', () => buildUniverse(null));
    return reply.type('text/html; charset=utf-8').send(html);
  });

  server.get('/star', async (_request, reply) => {
    const html = await cachedLive('web:star', () => buildUniverse('founder'));
    return reply.type('text/html; charset=utf-8').send(html);
  });

  server.get<{ Params: { game: string } }>('/world/:game', async (request, reply) => {
    const planet = planetByGame(request.params.game);
    if (!planet) {
      return reply
        .code(404)
        .type('text/html; charset=utf-8')
        .send(page('Не найдено', renderNotFound('Такой планеты в звёздной системе нет.')));
    }

    const html = await cachedLive(`web:world:${planet.game}`, () => buildUniverse(planet.game));
    return reply.type('text/html; charset=utf-8').send(html);
  });

  /**
   * Правила: единственная страница, которая не зависит от данных, — поэтому кэшируется
   * надолго и собирается один раз. Меняется она вместе с кодом, а не с турниром.
   */
  server.get('/rules', async (_request, reply) => {
    const html = await cached('web:rules', async () =>
      page('Правила', renderRules(), { head: `<style>${RULES_STYLE}</style>`, current: '/rules' }),
    );
    return reply.type('text/html; charset=utf-8').send(html);
  });

  server.get('/hall', async (_request, reply) => {
    const html = await cached('web:hall', async () => {
      const [finished, titles, seasons] = await Promise.all([
        finishedTournaments(db, deps.guildId, HALL_LIMIT),
        titlesByTeam(db, deps.guildId, TITLES_LIMIT),
        circuit.champions(deps.guildId),
      ]);
      return page(
        'Зал славы',
        renderHall(
          finished,
          titles,
          seasons.map((row) => ({ name: row.name, champion: row.championName, closedAt: row.closedAt })),
        ),
        { current: '/hall' },
      );
    });

    return reply.type('text/html; charset=utf-8').send(html);
  });

  /**
   * Таблица сезонной серии. Та же короткая свежесть, что у страницы события: очки меняются в
   * момент финала турнира, и таблица, отстающая на минуту, выглядит сломанной.
   */
  server.get('/season', async (_request, reply) => {
    const html = await cachedLive('web:season', async () => {
      const season = await circuit.open(deps.guildId);
      const table = season ? await circuit.standings(season.id, 50) : [];
      return page(
        season ? `Сезон «${season.name}»` : 'Сезон',
        renderSeason({ season, table, bonus: TITLE_BONUS }),
        { current: '/season', description: 'Сезонная серия турниров сервера: таблица очков.' },
      );
    });
    return reply.type('text/html; charset=utf-8').send(html);
  });

  server.get<{ Params: { id: string } }>('/t/:id', async (request, reply) => {
    const id = Number.parseInt(request.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return reply.code(404).type('text/html; charset=utf-8').send(page('Не найдено', renderNotFound('Такого турнира нет.')));
    }

    const html = await cachedLive(`web:tournament:${id}`, async () => {
      const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id));
      if (!tournament) return '';

      const [entrants, matches, drafts] = await Promise.all([
        db
          .select()
          .from(tournamentEntrants)
          .where(eq(tournamentEntrants.tournamentId, id))
          .orderBy(tournamentEntrants.seed, tournamentEntrants.id),
        db
          .select()
          .from(tournamentMatches)
          .where(eq(tournamentMatches.tournamentId, id))
          .orderBy(tournamentMatches.round, tournamentMatches.slot),
        db.select({ matchId: matchDrafts.matchId }).from(matchDrafts).where(eq(matchDrafts.tournamentId, id)),
      ]);

      // Дисциплина турнира задаёт акцент и полосу арта: страница выглядит той игрой, о
      // которой она.
      return page(
        tournament.name,
        renderBracket({ tournament, entrants, matches, drafts: new Set(drafts.map((row) => row.matchId)) }),
        {
          game: tournament.game,
          // Слушать имеет смысл, пока турнир не закрыт: у закрытого меняться нечему.
          ...(tournament.state === 'registration' || tournament.state === 'running' ? { live: tournament.id } : {}),
        },
      );
    });

    if (html === '') {
      return reply.code(404).type('text/html; charset=utf-8').send(page('Не найдено', renderNotFound('Такого турнира нет.')));
    }
    return reply.type('text/html; charset=utf-8').send(html);
  });

  server.get<{ Params: { game: string } }>('/leaderboard/:game', async (request, reply) => {
    const game = request.params.game;
    if (!isGame(game)) {
      return reply
        .code(404)
        .type('text/html; charset=utf-8')
        .send(page('Не найдено', renderNotFound('Такой дисциплины нет.')));
    }

    const html = await cached(`web:leaderboard:${game}`, async () => {
      const provider = GAME_TO_PROVIDER[game];
      const modes = GAME_RANK_MODES[game];

      // Последний снимок на каждую пару (аккаунт, режим). Фильтр по режимам дисциплины
      // отделяет медали Dota 2 от рангов Deadlock на общей Steam-привязке.
      const result = await db.execute<LeaderboardRow>(sql`
        select distinct on (a.id, s.mode)
          a.display_name, s.mode, s.scale, s.tier, s.division, s.points, s.source
        from game_accounts a
        join rank_snapshots s
          on s.account_id = a.id
          and s.mode in (${sql.join(
            modes.map((mode) => sql`${mode}`),
            sql`, `,
          )})
        where a.provider = ${provider}
          ${verificationPossible(provider) ? sql`and a.verified_at is not null` : sql``}
        order by a.id, s.mode, s.captured_at desc
      `);

      const entries: LeaderboardEntry[] = result.rows
        .filter((row) => row.tier !== null)
        .map((row) => ({
          displayName: row.display_name,
          mode: row.mode,
          scale: row.scale,
          tier: row.tier,
          division: row.division,
          points: row.points,
          // Ранг, введённый руками, помечается как заявленный: смешивать его с
          // подтверждённым молча значит выдавать чужое утверждение за проверенный факт.
          claimed: row.source === 'manual',
          score: rankScore({
            mode: row.mode,
            scale: row.scale,
            tier: row.tier,
            division: row.division,
            points: row.points,
            source: row.source,
            raw: {},
          }),
        }))
        .sort((a, b) => b.score - a.score || a.displayName.localeCompare(b.displayName, 'ru'))
        .slice(0, LEADERBOARD_LIMIT);

      return page(`Лидерборд ${TOURNAMENT_GAME_LABELS[game]}`, renderLeaderboard(game, entries), {
        game,
        current: `/leaderboard/${game}`,
      });
    });

    return reply.type('text/html; charset=utf-8').send(html);
  });

  /**
   * Карточка игрока. Связка «этот Discord — этот человек в турнирах и в игре» — личные данные,
   * поэтому страница есть только у того, кто открыл её сам (`/card on`).
   *
   * Согласие проверяется на каждый запрос, мимо кэша: `/card off` должен закрывать страницу
   * сразу, а не когда истечёт кэш. В ключ кэша входит время последней правки настроек — так
   * смена «показывать аккаунты» не отдаёт старую версию страницы даже из фона `swr`.
   */
  server.get<{ Params: { userId: string } }>('/p/:userId', async (request, reply) => {
    const userId = request.params.userId;
    const hidden = () =>
      reply
        .code(404)
        .type('text/html; charset=utf-8')
        .send(
          page(
            'Профиль скрыт',
            renderNotFound(
              'Этот игрок свою страницу не открывал. Связка Discord-аккаунта с игровым — личные данные, поэтому страница появляется, только когда игрок сам включит её командой /card on.',
            ),
          ),
        );
    if (!/^\d{17,20}$/.test(userId)) return hidden();

    const [consent] = await db
      .select()
      .from(playerPages)
      .where(and(eq(playerPages.guildId, deps.guildId), eq(playerPages.userId, userId)));
    if (!consent) return hidden();

    const html = await cached(`web:player:${userId}:${consent.updatedAt.getTime()}`, async () => {
      const [record, season, earned, ranks, accounts] = await Promise.all([
        playerRecord(db, deps.guildId, userId),
        circuit.open(deps.guildId),
        db
          .select({ code: achievements.code, earnedAt: achievements.earnedAt })
          .from(achievements)
          .where(and(eq(achievements.guildId, deps.guildId), eq(achievements.userId, userId)))
          .orderBy(desc(achievements.earnedAt)),
        consent.showRanks ? playerRanks(userId) : Promise.resolve(null),
        !consent.showRanks && consent.showAccounts ? playerAccounts(userId) : Promise.resolve(null),
      ]);
      const table = season ? await circuit.standings(season.id, 1_000) : [];
      const place = table.findIndex((row) => row.userId === userId);

      return page(
        consent.displayName,
        renderPlayer({
          name: consent.displayName,
          record,
          season: season && place >= 0 ? { name: season.name, place: sharedPlaces(table)[place] ?? place + 1, points: table[place]?.points ?? 0 } : null,
          achievements: earned.flatMap((row) => {
            const def = ACHIEVEMENTS.find((item) => item.code === row.code);
            return def ? [{ title: def.title, description: def.description, earnedAt: row.earnedAt }] : [];
          }),
          ranks,
          accounts,
          showAccounts: consent.showAccounts,
        }),
        {
          description: `Карточка игрока ${consent.displayName}: турниры, титулы, сезон.`,
          // Страницу открыл игрок, но искать его по имени через поисковик — не то, на что он соглашался.
          head: '<meta name="robots" content="noindex">',
        },
      );
    });
    return reply.type('text/html; charset=utf-8').send(html);
  });

  /** Привязки без рангов — когда игрок разрешил показать ники, но не ранги. */
  async function playerAccounts(userId: string): Promise<PlayerView['accounts']> {
    const rows = await db
      .select({ provider: gameAccounts.provider, displayName: gameAccounts.displayName, verifiedAt: gameAccounts.verifiedAt })
      .from(gameAccounts)
      .where(eq(gameAccounts.userId, userId))
      .orderBy(gameAccounts.provider);
    return rows
      .filter((row) => row.verifiedAt !== null || UNVERIFIABLE.includes(row.provider))
      .map((row) => ({ game: PROVIDER_GAMES[row.provider] ?? row.provider, displayName: row.displayName }));
  }

  /** Последний ранг по каждому аккаунту и режиму — по тем же правилам, что в лидерборде. */
  async function playerRanks(userId: string): Promise<PlayerView['ranks']> {
    const result = await db.execute<LeaderboardRow & { provider: ProviderId }>(sql`
      select distinct on (a.id, s.mode)
        a.provider, a.display_name, s.mode, s.scale, s.tier, s.division, s.points, s.source
      from game_accounts a
      join rank_snapshots s on s.account_id = a.id
      where a.user_id = ${userId}
        and (a.verified_at is not null or a.provider in (${sql.join(
          UNVERIFIABLE.map((provider) => sql`${provider}`),
          sql`, `,
        )}))
      order by a.id, s.mode, s.captured_at desc
    `);
    return result.rows
      .filter((row) => row.tier !== null)
      .map((row) => ({
        game: MODE_GAMES[row.mode] ?? PROVIDER_GAMES[row.provider] ?? row.provider,
        displayName: row.display_name,
        mode: row.mode,
        scale: row.scale,
        tier: row.tier,
        division: row.division,
        points: row.points,
        claimed: row.source === 'manual',
        score: 0,
      }));
  }
}
