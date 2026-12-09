import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Cache } from '../../core/cache.js';
import type { Database } from '../../core/db/client.js';
import { describeForUser } from '../../core/errors.js';
import type { EventBus } from '../../core/events/bus.js';
import type { Logger } from '../../core/logger.js';
import { draftProgress } from '../tournaments/draft/engine.js';
import type { DraftGroup, DraftOption } from '../tournaments/draft/pools.js';
import { tournamentEntrants, tournamentMatches, tournaments, type TournamentGame } from '../tournaments/schema.js';
import { createDraftsService } from '../tournaments/services/drafts.js';
import { createTournamentsService } from '../tournaments/services/tournaments.js';
import { page, renderNotFound } from './render.js';
import { draftShell } from './draft-page.js';
import { renderDraftStudioPage } from './universe-page.js';

/**
 * Драфт на витрине: вето карт и пики с банами агентов в Valorant, баны и пики героев в Dota.
 *
 * Право действовать даёт **ссылка**, а не вход на сайт. Витрина по устройству анонимна и
 * только для чтения, а драфт требует знать, кто нажимает: банить за команду может лишь её
 * капитан. Ссылку с неугадываемым токеном раздаёт бот в личные сообщения — то есть доступ
 * по-прежнему выдаёт Discord, как и всё остальное управление. Без токена страница
 * открывается, но только смотреть: она же и трансляция для остальных.
 */

export interface DraftRoutesDeps {
  db: Database;
  cache: Cache;
  logger: Logger;
  /** Шина: ходы из браузера публикуются в ней так же, как ходы по таймеру. */
  bus?: EventBus;
}

interface DraftPhaseView {
  /**
   * Всегда заполнен: у драфтов, заведённых до появления фаз, набора у шагов нет, и здесь
   * подставляется `subject` самого драфта. Странице нужен конкретный набор — от него зависит
   * и размер плиток, и то, какие варианты попадают в эту фазу.
   */
  group: DraftGroup;
  total: number;
  done: number;
  /** Итог фазы идентификаторами: сам вариант страница найдёт в пуле, который у неё уже есть. */
  resultIds: string[];
}

interface DraftPayload {
  matchId: number;
  /** Турнир матча — на него страница подписывается за живыми обновлениями. */
  tournamentId: number;
  tournamentName: string;
  game: TournamentGame;
  teams: { a: string; b: string };
  /** Сторона, за которую можно действовать. null — только смотреть. */
  you: 'a' | 'b' | null;
  step: number;
  total: number;
  current: { side: 'a' | 'b'; kind: 'ban' | 'pick'; group: DraftGroup } | null;
  done: boolean;
  deadlineAt: string | null;
  /**
   * Идёт ли таймер. Пока обе стороны не нажали «На месте», ходить можно, но никто не
   * торопит и ничего не делает за игрока.
   */
  armed: boolean;
  /** Кто уже на месте. */
  present: { a: boolean; b: boolean };
  /**
   * Потолок стоимости состава в очках — у турниров Genshin. `null` означает «без потолка»:
   * играют чем есть. Берётся у турнира, а не у формата: формат могут поправить назавтра, а
   * матч должен остаться сыгранным по тем правилам, по которым его играли.
   */
  costCap: number | null;
  /**
   * Полный пул. Приходит один раз — вместе со страницей, — и в ответах опроса его нет:
   * снимок пула не меняется за время драфта, а сто двадцать семь героев каждые две секунды
   * это тридцать килобайт на пустом месте.
   */
  pool?: DraftOption[];
  /**
   * Забанено и взято каждой стороной, в порядке ходов. Отдельной карты «состояние варианта»
   * нет намеренно: у героев и агентов пик соперника вариант не занимает, и один и тот же
   * герой может стоять сразу у обоих. Одно значение на вариант такое не выразило бы.
   */
  banned: string[];
  picks: { a: string[]; b: string[] };
  /** Полная последовательность шагов для визуальной ленты волн банов и пиков. */
  sequence: { side: 'a' | 'b'; kind: 'ban' | 'pick'; group: DraftGroup }[];
  /** Журнал сделанных ходов, чтобы раскладывать баны по командам и подсвечивать ленту. */
  choices: { step: number; side: 'a' | 'b'; kind: 'ban' | 'pick'; optionId: string | null }[];
  phases: DraftPhaseView[];
}

export function registerDraftRoutes(server: FastifyInstance, deps: DraftRoutesDeps): void {
  const { db } = deps;
  // Сервис здесь только читает и применяет ходы: создаёт драфты бот, когда появляются
  // комнаты матчей, и справочники нужны только там.
  // Шина обязательна для живой витрины: ход, сделанный в браузере, должен дойти до зрителей
  // так же, как ход по таймеру, — иначе полотно у них обновлялось бы только опросом.
  const drafts = createDraftsService({
    db,
    cache: deps.cache,
    logger: deps.logger,
    ...(deps.bus ? { bus: deps.bus } : {}),
  });
  // Только для «На месте»: отметка присутствия живёт у матча, а не у драфта.
  const matchService = createTournamentsService({
    db,
    logger: deps.logger,
    ...(deps.bus ? { bus: deps.bus } : {}),
  });

  async function payload(
    matchId: number,
    token: string | undefined,
    options: { withPool: boolean },
  ): Promise<DraftPayload | null> {
    const draft = await drafts.byMatch(matchId);
    if (!draft) return null;

    const state = await drafts.state(draft);
    const [match] = await db.select().from(tournamentMatches).where(eq(tournamentMatches.id, matchId));
    if (!match) return null;

    const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, draft.tournamentId));
    const entrants = await db
      .select()
      .from(tournamentEntrants)
      .where(eq(tournamentEntrants.tournamentId, draft.tournamentId));

    const nameOf = (id: number | null): string =>
      entrants.find((entrant) => entrant.id === id)?.displayName ?? '—';

    const side = drafts.sideOfToken(draft, token);
    const { total } = draftProgress(draft.sequence, state.choices);
    // Набор для шагов без пометки — `subject` драфта: так странице всегда достаётся
    // конкретный набор, включая записи, заведённые до появления фаз.
    const groupOf = (group: DraftGroup | undefined): DraftGroup => group ?? draft.subject;

    return {
      matchId,
      tournamentId: draft.tournamentId,
      tournamentName: tournament?.name ?? 'Турнир',
      game: tournament?.game ?? 'valorant',
      teams: { a: nameOf(match.entrantAId), b: nameOf(match.entrantBId) },
      you: side,
      step: state.view.step,
      total,
      current: state.view.current
        ? { ...state.view.current, group: groupOf(state.view.current.group) }
        : null,
      done: state.view.done,
      deadlineAt: state.view.done ? null : (draft.deadlineAt?.toISOString() ?? null),
      armed: draft.armedAt !== null,
      present: { a: match.presentAAt !== null, b: match.presentBAt !== null },
      costCap: tournament?.costCap ?? null,
      ...(options.withPool
        ? {
            pool: draft.pool.map((option) => ({
              ...option,
              group: groupOf(option.group),
              // Сборки чужой стороны из ответа вырезаются, а не прячутся вёрсткой. Пул
              // встраивается в страницу целиком, и «не показали на плитке» означало бы
              // «лежит в исходном коде страницы» — а это созвездия, оружие и артефакты
              // чужого аккаунта, которые открываются по ссылке кому угодно.
              ...(option.builds
                ? { builds: option.builds.filter((build) => build.side === side) }
                : {}),
            })),
          }
        : {}),
      banned: state.view.banned,
      picks: { a: state.view.pickedA, b: state.view.pickedB },
      sequence: draft.sequence.map((entry) => ({ ...entry, group: groupOf(entry.group) })),
      choices: state.choices.map((choice) => ({
        step: choice.step,
        side: choice.side,
        kind: choice.kind,
        optionId: choice.optionId,
      })),
      phases: state.view.phases.map((phase) => ({
        group: groupOf(phase.group),
        total: phase.total,
        done: phase.done,
        resultIds: phase.result.map((option) => option.id),
      })),
    };
  }

  function parseId(raw: string): number | null {
    const id = Number.parseInt(raw, 10);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  server.get<{ Params: { matchId: string }; Querystring: { as?: string } }>(
    '/draft/:matchId',
    async (request, reply) => {
      const matchId = parseId(request.params.matchId);
      if (matchId === null) {
        return reply
          .code(404)
          .type('text/html; charset=utf-8')
          .send(page('Не найдено', renderNotFound('Такого матча нет.')));
      }

      const state = await payload(matchId, request.query.as, { withPool: true });
      if (!state) {
        return reply
          .code(404)
          .type('text/html; charset=utf-8')
          .send(
            page(
              'Драфт не найден',
              renderNotFound('Для этого матча драфт не заводился — играйте без него.'),
            ),
          );
      }

      // Страница не кэшируется вовсе: она обновляется ходами, а не по расписанию.
      return reply
        .header('cache-control', 'no-store')
        .type('text/html; charset=utf-8')
        .send(
          renderDraftStudioPage({
            title: `Драфт — ${state.tournamentName}`,
            game: state.game,
            body: draftShell(state),
          }),
        );
    },
  );

  server.get<{ Params: { matchId: string }; Querystring: { as?: string } }>(
    '/api/draft/:matchId',
    async (request, reply) => {
      const matchId = parseId(request.params.matchId);
      const state = matchId === null ? null : await payload(matchId, request.query.as, { withPool: false });
      if (!state) return reply.code(404).send({ error: 'Драфт не найден.' });
      return reply.header('cache-control', 'no-store').send(state);
    },
  );

  server.post<{
    Params: { matchId: string };
    Body: { token?: string; optionId?: string | null };
  }>('/api/draft/:matchId/choose', async (request, reply) => {
    const matchId = parseId(request.params.matchId);
    if (matchId === null) return reply.code(404).send({ error: 'Матч не найден.' });

    const draft = await drafts.byMatch(matchId);
    if (!draft) return reply.code(404).send({ error: 'Драфт не найден.' });

    const side = drafts.sideOfToken(draft, request.body?.token);
    if (!side) {
      // Без действующей ссылки — только смотреть. Отдельный код, чтобы страница могла
      // сказать «эта ссылка не даёт ходить», а не «что-то пошло не так».
      return reply.code(403).send({ error: 'Эта ссылка не даёт делать ходы — она для просмотра.' });
    }

    try {
      await drafts.choose(draft.id, side, request.body?.optionId ?? null, `web:${side}`);
    } catch (error) {
      const described = describeForUser(error);
      if (described.incidentId) {
        deps.logger.error({ err: error, incidentId: described.incidentId }, 'ход драфта не применился');
        return reply.code(500).send({ error: described.text });
      }
      return reply.code(409).send({ error: described.text });
    }

    const state = await payload(matchId, request.body?.token, { withPool: false });
    return reply.header('cache-control', 'no-store').send(state);
  });

  /**
   * «На месте» со страницы драфта — то же, что кнопка в ветке матча. Капитан, открывший
   * драфт по ссылке из лички, не должен идти в Discord ради одной кнопки.
   */
  server.post<{ Params: { matchId: string }; Body: { token?: string } }>(
    '/api/draft/:matchId/ready',
    async (request, reply) => {
      const matchId = parseId(request.params.matchId);
      if (matchId === null) return reply.code(404).send({ error: 'Матч не найден.' });

      const draft = await drafts.byMatch(matchId);
      if (!draft) return reply.code(404).send({ error: 'Драфт не найден.' });

      const side = drafts.sideOfToken(draft, request.body?.token);
      if (!side) return reply.code(403).send({ error: 'Эта ссылка не даёт отмечаться — она для просмотра.' });

      try {
        const result = await matchService.markSidePresent(matchId, side);
        // Таймер запускает слушатель match.live в модуле турниров. Здесь — на случай, если
        // слушателя нет: повторный запуск ничего не перезапускает.
        if (result.started) await drafts.arm(matchId);
      } catch (error) {
        const described = describeForUser(error);
        if (described.incidentId) {
          deps.logger.error({ err: error, incidentId: described.incidentId }, 'отметка «на месте» не записалась');
          return reply.code(500).send({ error: described.text });
        }
        return reply.code(409).send({ error: described.text });
      }

      const state = await payload(matchId, request.body?.token, { withPool: false });
      return reply.header('cache-control', 'no-store').send(state);
    },
  );
}
