import { z } from 'zod';
import type { Database } from '../../../core/db/client.js';
import type { FetchClient } from '../../../core/http/fetch-client.js';
import type { Limit, RateLimiter } from '../../../core/rate-limit.js';
import { steamAccountIdsOf, type MatchVerdict } from './dota-verify.js';

const DEADLOCK_API = 'https://api.deadlock-api.com/v1';

/** Общая квота с чтением рангов Deadlock в `identity/providers/steam.ts`. */
const DEADLOCK_LIMITS: Limit[] = [
  { tokens: 30, windowMs: 60_000 },
  { tokens: 1_500, windowMs: 24 * 60 * 60 * 1_000 },
];

const MIN_PER_SIDE = 1;

const teamValueSchema = z.union([z.number(), z.string()]).nullable().default(null);

const matchInfoSchema = z.object({
  match_id: z.number().optional(),
  winning_team: teamValueSchema,
  start_time: z.number().nullable().default(null),
  players: z
    .array(
      z.object({
        account_id: z.number().nullable().default(null),
        team: teamValueSchema,
      }),
    )
    .default([]),
});

const metadataSchema = z.union([
  z.object({ match_info: matchInfoSchema }),
  matchInfoSchema.transform((info) => ({ match_info: info })),
]);

type DeadlockSide = 'amber' | 'sapphire';

/** Приводит обозначение стороны из метаданных Valve (`0`/`1`, `Team0`/`Team1`, `k_ECitadelLobbyTeam_Team0`). */
export function normalizeDeadlockTeam(value: number | string | null | undefined): DeadlockSide | null {
  if (value === 0) return 'amber';
  if (value === 1) return 'sapphire';
  if (typeof value !== 'string') return null;

  const normalized = value.trim().toLowerCase();
  if (normalized === '0' || normalized === 'team0' || normalized === 'k_ecitadellobbyteam_team0' || normalized === 'amber') {
    return 'amber';
  }
  if (normalized === '1' || normalized === 'team1' || normalized === 'k_ecitadellobbyteam_team1' || normalized === 'sapphire') {
    return 'sapphire';
  }
  return null;
}

export type DeadlockMatchInfo = z.infer<typeof matchInfoSchema>;

/**
 * Чистая сверка метаданных матча Deadlock со списками Steam `account_id` обеих команд.
 * Вынесена из сервиса, чтобы проверять пограничные случаи (до старта турнира, смешанные
 * составы, обе кодировки сторон `Team0`/`0`) без базы и HTTP.
 */
export function evaluateDeadlockMatch(input: {
  info: DeadlockMatchInfo;
  idsA: ReadonlySet<number>;
  idsB: ReadonlySet<number>;
  entrantAId: number;
  entrantBId: number;
  notBefore: Date | null;
}): MatchVerdict {
  const winnerSide = normalizeDeadlockTeam(input.info.winning_team);
  if (winnerSide === null) {
    return { kind: 'unknown', reason: 'Deadlock API ещё не разобрал итог этого матча. Попробуйте через пару минут.' };
  }

  if (input.notBefore && input.info.start_time !== null) {
    const started = new Date(input.info.start_time * 1_000);
    if (started < input.notBefore) {
      return {
        kind: 'unknown',
        reason: 'Этот матч сыгран до начала турнира — как доказательство он не годится.',
      };
    }
  }

  let amberA = 0;
  let sapphireA = 0;
  let amberB = 0;
  let sapphireB = 0;
  for (const player of input.info.players) {
    if (player.account_id === null) continue;
    const side = normalizeDeadlockTeam(player.team);
    if (side === null) continue;
    if (input.idsA.has(player.account_id)) {
      if (side === 'amber') amberA += 1;
      else sapphireA += 1;
    } else if (input.idsB.has(player.account_id)) {
      if (side === 'amber') amberB += 1;
      else sapphireB += 1;
    }
  }

  const identifiedA = amberA + sapphireA;
  const identifiedB = amberB + sapphireB;
  if (identifiedA < MIN_PER_SIDE || identifiedB < MIN_PER_SIDE) {
    return {
      kind: 'unknown',
      reason: 'В этом матче не удалось узнать игроков обеих команд по подтверждённым привязкам Steam.',
    };
  }

  const sideA = amberA === sapphireA ? null : amberA > sapphireA ? 'amber' : 'sapphire';
  const sideB = amberB === sapphireB ? null : amberB > sapphireB ? 'amber' : 'sapphire';
  if (sideA === null || sideB === null || sideA === sideB) {
    return {
      kind: 'unknown',
      reason: 'В этом матче игроки команд оказались не по разные стороны — похоже, это не тот матч.',
    };
  }

  const winnerEntrantId = sideA === winnerSide ? input.entrantAId : input.entrantBId;
  return { kind: 'decided', winnerEntrantId, identifiedA, identifiedB };
}

export interface DeadlockVerifyDeps {
  db: Database;
  client: FetchClient;
  rateLimiter: RateLimiter;
  apiKey?: string;
}

/**
 * Проверка результата матча Deadlock по метаданным `api.deadlock-api.com`.
 *
 * Как и проверка Dota через OpenDota, она строго необязательна: кастомные лобби могут
 * индексироваться с задержкой или быть недоступны без реплея, поэтому любой неясный исход
 * возвращает `unknown` и отправляет заявку на обычное подтверждение соперником.
 */
export function createDeadlockVerifier(deps: DeadlockVerifyDeps) {
  return {
    async verify(input: {
      deadlockMatchId: string;
      entrantAId: number;
      entrantBId: number;
      notBefore: Date | null;
    }): Promise<MatchVerdict> {
      const matchId = input.deadlockMatchId.trim();
      if (!/^\d{6,12}$/.test(matchId)) {
        return { kind: 'unknown', reason: 'ID матча выглядит не как ID матча Deadlock — это число из 6–12 цифр.' };
      }

      const [idsA, idsB] = await Promise.all([
        steamAccountIdsOf(deps.db, input.entrantAId),
        steamAccountIdsOf(deps.db, input.entrantBId),
      ]);
      if (idsA.size === 0 || idsB.size === 0) {
        return {
          kind: 'unknown',
          reason: 'Не у всех команд есть подтверждённые привязки Steam — узнать игроков в матче не по чему.',
        };
      }

      await deps.rateLimiter.acquire('deadlock-api', DEADLOCK_LIMITS);

      let parsed: z.infer<typeof metadataSchema>;
      try {
        const headers = deps.apiKey ? { 'X-API-KEY': deps.apiKey } : undefined;
        parsed = await deps.client.json<z.infer<typeof metadataSchema>>(
          `${DEADLOCK_API}/matches/${matchId}/metadata`,
          {
            ...(headers ? { headers } : {}),
            schema: metadataSchema,
          },
        );
      } catch {
        return { kind: 'unknown', reason: 'Deadlock API не ответил про этот матч. Результат примем обычным путём.' };
      }

      return evaluateDeadlockMatch({
        info: parsed.match_info,
        idsA,
        idsB,
        entrantAId: input.entrantAId,
        entrantBId: input.entrantBId,
        notBefore: input.notBefore,
      });
    },
  };
}

export type DeadlockVerifier = ReturnType<typeof createDeadlockVerifier>;
