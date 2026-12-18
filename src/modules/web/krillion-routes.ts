import { and, desc, eq, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../../core/db/client.js';
import { KRILLION_PACKS, KRILLION_PROMPTS_BY_ID, type KrillionPackId } from './krillion-data.js';
import {
  bracketForScore,
  DEFAULT_ROUNDS,
  diveNumberForDay,
  evaluateKrillionAnswerSmart,
  moscowDayKey,
  normalizeAnswer,
  secondsUntilNextDaily,
  selectPromptsForRun,
  toPublicPrompt,
} from './krillion-engine.js';
import { renderKrillionPage } from './krillion-page.js';
import {
  formatSseEvent,
  KrillionRoomManager,
  sanitizeRoomId,
  type KrillionRoomPublicState,
  type KrillionSseClient,
} from './krillion-rooms.js';
import { krillionAnswerStats, krillionRuns } from './schema.js';

export interface RegisterKrillionRoutesOptions {
  db?: Database;
  guildId?: string;
  publicBaseUrl?: string;
}

interface StoredRun {
  dayKey: string;
  mode: string;
  playerId: string;
  playerName: string;
  totalPoints: number;
  totalDepth: number;
  rounds: number;
  bracketId: string;
  bracketTitle: string;
  streak: number;
  durationMs: number;
  createdAtMs: number;
}

const PACK_ENUM = z.enum(['mix', 'classic', 'gamer', 'science', 'culture']);
const CHECK_BODY = z.object({
  promptId: z.string().min(1).max(64),
  answer: z.string().max(100),
  allowRetry: z.boolean().optional(),
});
const FINISH_BODY = z.object({
  mode: z.string().min(1).max(24).default('daily'),
  dayKey: z.string().min(1).max(64),
  playerId: z.string().min(1).max(48),
  playerName: z.string().min(1).max(32),
  rounds: z.number().int().min(3).max(12).default(DEFAULT_ROUNDS),
  durationMs: z.number().int().min(0).max(3_600_000).default(0),
  answers: z
    .array(
      z.object({
        promptId: z.string().min(1).max(64),
        rawInput: z.string().max(100).default(''),
      }),
    )
    .min(1)
    .max(12),
});
const CREATE_ROOM_BODY = z
  .object({
    pack: PACK_ENUM.optional(),
    rounds: z.number().int().optional(),
    roundSeconds: z.number().int().optional(),
    collisionPenalty: z.boolean().optional(),
  })
  .optional();
const JOIN_ROOM_BODY = z.object({
  playerId: z.string().min(1).max(48),
  name: z.string().min(1).max(32),
  color: z.string().max(16).optional(),
  ready: z.boolean().optional(),
});
const CONFIG_ROOM_BODY = z.object({
  playerId: z.string().min(1).max(48),
  pack: PACK_ENUM.optional(),
  rounds: z.number().int().optional(),
  roundSeconds: z.number().int().optional(),
  collisionPenalty: z.boolean().optional(),
});
const PLAYER_ACTION_BODY = z.object({
  playerId: z.string().min(1).max(48),
});
const SUBMIT_ROOM_BODY = z.object({
  playerId: z.string().min(1).max(48),
  answer: z.string().max(100),
  allowRetry: z.boolean().optional(),
});
const REACT_ROOM_BODY = z.object({
  playerId: z.string().min(1).max(48),
  emoji: z.string().min(1).max(8),
});

const HEARTBEAT_MS = 20_000;
const DB_RETRY_COOLDOWN_MS = 30_000;
const DAILY_DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function registerKrillionRoutes(
  server: FastifyInstance,
  options: RegisterKrillionRoutesOptions = {},
): { rooms: KrillionRoomManager } {
  const db = options.db;
  const guildId = options.guildId ?? 'default';

  // In-memory store serves as fast cache & seamless fallback if DB is absent or temporarily unreachable
  const memAnswerCounts = new Map<string, Map<string, number>>();
  const memRuns: StoredRun[] = [];
  let dbRetryAfterMs = 0;

  function canQueryDb(): boolean {
    return Boolean(db) && Date.now() >= dbRetryAfterMs;
  }

  function markDbCooldown(): void {
    dbRetryAfterMs = Date.now() + DB_RETRY_COOLDOWN_MS;
  }

  async function getLiveCounts(promptId: string): Promise<ReadonlyMap<string, number>> {
    const local = memAnswerCounts.get(promptId);
    if (!canQueryDb() || !db) return local ?? new Map();
    try {
      const rows = await db
        .select({
          norm: krillionAnswerStats.normalizedAnswer,
          hits: krillionAnswerStats.hitCount,
        })
        .from(krillionAnswerStats)
        .where(and(eq(krillionAnswerStats.guildId, guildId), eq(krillionAnswerStats.promptId, promptId)));
      const merged = new Map<string, number>();
      for (const r of rows) merged.set(r.norm, r.hits);
      memAnswerCounts.set(promptId, merged);
      return merged;
    } catch {
      markDbCooldown();
      return local ?? new Map();
    }
  }

  async function recordAnswerHit(promptId: string, canonical: string): Promise<void> {
    const norm = normalizeAnswer(canonical);
    if (!norm) return;
    let map = memAnswerCounts.get(promptId);
    if (!map) {
      map = new Map();
      memAnswerCounts.set(promptId, map);
    }
    map.set(norm, (map.get(norm) ?? 0) + 1);

    if (!canQueryDb() || !db) return;
    try {
      await db
        .insert(krillionAnswerStats)
        .values({
          guildId,
          promptId,
          normalizedAnswer: norm,
          canonicalAnswer: canonical,
          hitCount: 1,
        })
        .onConflictDoUpdate({
          target: [
            krillionAnswerStats.guildId,
            krillionAnswerStats.promptId,
            krillionAnswerStats.normalizedAnswer,
          ],
          set: {
            hitCount: sql`${krillionAnswerStats.hitCount} + 1`,
            updatedAt: new Date(),
          },
        });
    } catch {
      markDbCooldown();
    }
  }

  async function saveRun(run: StoredRun, answersJson: unknown[]): Promise<void> {
    memRuns.unshift(run);
    if (memRuns.length > 500) memRuns.length = 500;
    if (!canQueryDb() || !db) return;
    try {
      await db.insert(krillionRuns).values({
        guildId,
        dayKey: run.dayKey,
        mode: run.mode,
        playerId: run.playerId,
        playerName: run.playerName,
        totalPoints: run.totalPoints,
        totalDepth: run.totalDepth,
        rounds: run.rounds,
        bracketId: run.bracketId,
        streak: run.streak,
        answersJson,
        durationMs: run.durationMs,
      });
    } catch {
      markDbCooldown();
    }
  }

  async function countDailyPlayers(dayKey: string): Promise<number> {
    if (canQueryDb() && db) {
      try {
        const res = await db
          .select({ c: sql<number>`count(distinct ${krillionRuns.playerId})::int` })
          .from(krillionRuns)
          .where(
            and(
              eq(krillionRuns.guildId, guildId),
              eq(krillionRuns.dayKey, dayKey),
              eq(krillionRuns.mode, 'daily'),
            ),
          );
        return res[0]?.c ?? 0;
      } catch {
        markDbCooldown();
      }
    }
    return new Set(memRuns.filter((r) => r.dayKey === dayKey && r.mode === 'daily').map((r) => r.playerId)).size;
  }

  async function loadLeaderboard(scope: 'daily' | 'alltime', dayKey: string) {
    if (canQueryDb() && db) {
      try {
        const rows =
          scope === 'daily'
            ? await db
                .select({
                  playerId: krillionRuns.playerId,
                  playerName: krillionRuns.playerName,
                  totalPoints: krillionRuns.totalPoints,
                  totalDepth: krillionRuns.totalDepth,
                  rounds: krillionRuns.rounds,
                  mode: krillionRuns.mode,
                  dayKey: krillionRuns.dayKey,
                })
                .from(krillionRuns)
                .where(
                  and(
                    eq(krillionRuns.guildId, guildId),
                    eq(krillionRuns.dayKey, dayKey),
                    eq(krillionRuns.mode, 'daily'),
                  ),
                )
                .orderBy(desc(krillionRuns.totalDepth))
                .limit(100)
            : await db
                .select({
                  playerId: krillionRuns.playerId,
                  playerName: krillionRuns.playerName,
                  totalPoints: krillionRuns.totalPoints,
                  totalDepth: krillionRuns.totalDepth,
                  rounds: krillionRuns.rounds,
                  mode: krillionRuns.mode,
                  dayKey: krillionRuns.dayKey,
                })
                .from(krillionRuns)
                .where(eq(krillionRuns.guildId, guildId))
                .orderBy(desc(krillionRuns.totalDepth))
                .limit(100);

        const bestByPlayer = new Map<string, (typeof rows)[number]>();
        for (const r of rows) {
          if (!bestByPlayer.has(r.playerId)) bestByPlayer.set(r.playerId, r);
        }
        return [...bestByPlayer.values()].slice(0, 30).map((r) => ({
          playerName: r.playerName,
          totalDepth: r.totalDepth,
          totalPoints: r.totalPoints,
          rounds: r.rounds,
          mode: r.mode,
          dayKey: r.dayKey,
          bracketTitle: bracketForScore(r.totalPoints, r.rounds).title,
        }));
      } catch {
        markDbCooldown();
      }
    }

    const filtered =
      scope === 'daily'
        ? memRuns.filter((r) => r.dayKey === dayKey && r.mode === 'daily')
        : [...memRuns];
    filtered.sort((a, b) => b.totalDepth - a.totalDepth);
    const seen = new Set<string>();
    const out: {
      playerName: string;
      totalDepth: number;
      totalPoints: number;
      rounds: number;
      mode: string;
      dayKey: string;
      bracketTitle: string;
    }[] = [];
    for (const r of filtered) {
      if (seen.has(r.playerId)) continue;
      seen.add(r.playerId);
      out.push({
        playerName: r.playerName,
        totalDepth: r.totalDepth,
        totalPoints: r.totalPoints,
        rounds: r.rounds,
        mode: r.mode,
        dayKey: r.dayKey,
        bracketTitle: r.bracketTitle,
      });
      if (out.length >= 30) break;
    }
    return out;
  }

  const rooms = new KrillionRoomManager({
    getLiveCounts,
    recordAnswerHit,
    onMatchFinished: async (room: KrillionRoomPublicState) => {
      const dayKey = moscowDayKey();
      for (const p of room.players) {
        if (p.totalDepth <= 0) continue;
        const bracket = bracketForScore(p.totalPoints, room.totalRounds);
        await saveRun(
          {
            dayKey,
            mode: 'duel',
            playerId: p.playerId,
            playerName: p.name,
            totalPoints: p.totalPoints,
            totalDepth: p.totalDepth,
            rounds: room.totalRounds,
            bracketId: bracket.id,
            bracketTitle: bracket.title,
            streak: 1,
            durationMs: 0,
            createdAtMs: Date.now(),
          },
          [],
        );
      }
    },
  });

  const activeSseCleanups = new Set<() => void>();
  server.addHook('onClose', async () => {
    for (const fn of [...activeSseCleanups]) fn();
    activeSseCleanups.clear();
    rooms.destroy();
  });

  // ── HTML Pages ──
  server.get<{
    Querystring: { challenge?: string; pack?: string; from?: string; target?: string };
  }>('/krillion', async (request, reply) => {
    const dayKey = moscowDayKey();
    const targetNum = Number(request.query.target);
    const html = renderKrillionPage({
      diveNumber: diveNumberForDay(dayKey),
      dayKey,
      challengeSeed: request.query.challenge?.slice(0, 64) ?? null,
      challengePack: request.query.pack?.slice(0, 20) ?? null,
      challengeFrom: request.query.from?.slice(0, 24) ?? null,
      challengeTargetDepth: Number.isFinite(targetNum) && targetNum >= 0 ? Math.round(targetNum) : null,
      publicBaseUrl: options.publicBaseUrl ?? null,
    });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/dive', async (_request, reply) => reply.redirect('/krillion', 302));

  server.get<{ Params: { roomId: string } }>('/krillion/room/:roomId', async (request, reply) => {
    const roomId = sanitizeRoomId(request.params.roomId);
    if (!roomId) return reply.redirect('/krillion', 302);
    rooms.getOrCreateRoom(roomId);
    const dayKey = moscowDayKey();
    const html = renderKrillionPage({
      roomId,
      diveNumber: diveNumberForDay(dayKey),
      dayKey,
      publicBaseUrl: options.publicBaseUrl ?? null,
    });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Solo API ──
  server.get<{
    Querystring: { mode?: string; pack?: string; seed?: string; rounds?: string };
  }>('/api/krillion/daily', async (request, reply) => {
    const dayKey = moscowDayKey();
    const mode = (request.query.mode || 'daily').slice(0, 24);
    const packRaw = request.query.pack || 'mix';
    const pack: KrillionPackId = (['mix', 'classic', 'gamer', 'science', 'culture'] as const).includes(
      packRaw as KrillionPackId,
    )
      ? (packRaw as KrillionPackId)
      : 'mix';
    const seed = mode === 'daily' ? `daily:${dayKey}` : (request.query.seed?.slice(0, 64) || `${mode}:${Date.now()}`);
    const roundsReq = Number(request.query.rounds);
    const rounds = Number.isFinite(roundsReq) && roundsReq >= 3 && roundsReq <= 12 ? Math.round(roundsReq) : DEFAULT_ROUNDS;

    const prompts = selectPromptsForRun({ pack, seed, count: rounds }).map(toPublicPrompt);
    const playersToday = await countDailyPlayers(dayKey);

    return reply.header('cache-control', 'no-store').send({
      dayKey,
      diveNumber: diveNumberForDay(dayKey),
      secondsUntilNextDaily: secondsUntilNextDaily(),
      playersToday,
      mode,
      pack,
      seed,
      prompts,
      packs: KRILLION_PACKS,
    });
  });

  server.post('/api/krillion/check', async (request, reply) => {
    const parsed = CHECK_BODY.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Некорректные данные ответа.' });
    }
    const { promptId, answer } = parsed.data;
    const allowRetry = parsed.data.allowRetry ?? true;
    if (!KRILLION_PROMPTS_BY_ID.has(promptId)) {
      return reply.code(404).send({ error: 'Вопрос не найден.' });
    }
    const liveCounts = await getLiveCounts(promptId);
    const evaluation = await evaluateKrillionAnswerSmart(promptId, answer, liveCounts);
    if (!evaluation.matched && allowRetry) {
      const trimmed = answer.trim();
      return reply.header('cache-control', 'no-store').send({
        accepted: false,
        reason: 'not_found',
        message: trimmed
          ? `«${trimmed}» не найдено — пробуй другой ответ!`
          : 'Введи ответ — таймер ещё идёт!',
      });
    }
    if (evaluation.matched && evaluation.canonical) {
      await recordAnswerHit(promptId, evaluation.canonical);
    }
    return reply.header('cache-control', 'no-store').send({
      accepted: true,
      ...evaluation,
    });
  });

  server.post('/api/krillion/finish', async (request, reply) => {
    const parsed = FINISH_BODY.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Некорректные данные заныра.' });
    }
    const body = parsed.data;
    const seenPromptIds = new Set<string>();
    const uniqueAnswers: typeof body.answers = [];
    for (const item of body.answers) {
      if (seenPromptIds.has(item.promptId)) continue;
      if (!KRILLION_PROMPTS_BY_ID.has(item.promptId)) {
        return reply.code(400).send({ error: 'Неизвестный вопрос в результатах заныра.' });
      }
      seenPromptIds.add(item.promptId);
      uniqueAnswers.push(item);
    }
    if (uniqueAnswers.length === 0) {
      return reply.code(400).send({ error: 'Нет валидных ответов для сохранения.' });
    }

    if (body.mode === 'daily') {
      if (!DAILY_DAY_KEY_RE.test(body.dayKey)) {
        return reply.code(400).send({ error: 'Некорректная дата ежедневного заныра.' });
      }
      const expectedDaily = selectPromptsForRun({
        pack: 'mix',
        seed: `daily:${body.dayKey}`,
        count: DEFAULT_ROUNDS,
      });
      const allowedDailyIds = new Set(expectedDaily.map((p) => p.id));
      if (
        uniqueAnswers.length > allowedDailyIds.size ||
        uniqueAnswers.some((item) => !allowedDailyIds.has(item.promptId))
      ) {
        return reply.code(400).send({ error: 'Вопросы не соответствуют ежедневному заныру.' });
      }
    }

    // Server-authoritative re-evaluation prevents client score spoofing
    let totalPoints = 0;
    let totalDepth = 0;
    const verifiedAnswers: unknown[] = [];
    for (const item of uniqueAnswers) {
      const liveCounts = await getLiveCounts(item.promptId);
      const ev = await evaluateKrillionAnswerSmart(item.promptId, item.rawInput, liveCounts);
      totalPoints += ev.points;
      totalDepth += ev.depth;
      verifiedAnswers.push({
        promptId: item.promptId,
        canonical: ev.canonical,
        tier: ev.tier,
        depth: ev.depth,
      });
    }
    const bracket = bracketForScore(totalPoints, uniqueAnswers.length);
    const cleanName = body.playerName.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 22) || 'Ныряльщик';
    await saveRun(
      {
        dayKey: body.dayKey,
        mode: body.mode,
        playerId: body.playerId,
        playerName: cleanName,
        totalPoints,
        totalDepth,
        rounds: uniqueAnswers.length,
        bracketId: bracket.id,
        bracketTitle: bracket.title,
        streak: 1,
        durationMs: body.durationMs,
        createdAtMs: Date.now(),
      },
      verifiedAnswers,
    );

    let rank: number | null = null;
    let totalPlayers = 0;
    if (body.mode === 'daily') {
      const lb = await loadLeaderboard('daily', body.dayKey);
      totalPlayers = lb.length;
      const idx = lb.findIndex((e) => e.playerName === cleanName && e.totalDepth <= totalDepth);
      rank = idx >= 0 ? idx + 1 : lb.length;
    }
    return reply.header('cache-control', 'no-store').send({
      ok: true,
      totalPoints,
      totalDepth,
      bracket,
      rank,
      totalPlayers,
    });
  });

  server.get<{ Querystring: { scope?: string; day?: string } }>('/api/krillion/leaderboard', async (request, reply) => {
    const scope = request.query.scope === 'alltime' ? 'alltime' : 'daily';
    const dayKey = request.query.day?.slice(0, 16) || moscowDayKey();
    const entries = await loadLeaderboard(scope, dayKey);
    return reply.header('cache-control', 'no-store').send({
      scope,
      dayKey,
      diveNumber: diveNumberForDay(dayKey),
      entries,
    });
  });

  // ── Live Multiplayer Rooms API ──
  server.post('/api/krillion/rooms', async (request, reply) => {
    const parsed = CREATE_ROOM_BODY.safeParse(request.body ?? {});
    const cfg = parsed.success ? parsed.data : undefined;
    const room = rooms.createRoom(cfg);
    return reply.header('cache-control', 'no-store').send({
      ok: true,
      roomId: room.roomId,
      invitePath: `/krillion/room/${room.roomId}`,
      state: room,
    });
  });

  server.get<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId', async (request, reply) => {
    const state = rooms.getOrCreateRoom(request.params.roomId);
    if (!state) return reply.code(404).send({ error: 'Некорректный код комнаты.' });
    return reply.header('cache-control', 'no-store').send({ ok: true, state });
  });

  server.get<{ Params: { roomId: string }; Querystring: { playerId?: string } }>(
    '/api/krillion/rooms/:roomId/events',
    async (request, reply) => {
      const roomId = sanitizeRoomId(request.params.roomId);
      if (!roomId) return reply.code(404).send({ error: 'Некорректный код комнаты.' });
      const playerId = request.query.playerId?.trim().slice(0, 48) || null;

      reply.hijack();
      const raw = reply.raw;
      raw.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        'x-accel-buffering': 'no',
        connection: 'keep-alive',
      });

      let closed = false;
      let heartbeat: ReturnType<typeof setInterval> | null = null;
      const cleanup = (): void => {
        if (closed) return;
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        activeSseCleanups.delete(cleanup);
        rooms.detachClient(roomId, client);
        if (!raw.writableEnded && !raw.destroyed) {
          try {
            raw.end();
          } catch {
            // Socket already closed.
          }
        }
      };

      const client: KrillionSseClient = {
        playerId,
        write(chunk: string): void {
          if (closed || raw.writableEnded || raw.destroyed) {
            cleanup();
            return;
          }
          try {
            raw.write(chunk);
          } catch {
            cleanup();
          }
        },
        close: cleanup,
      };

      const initState = rooms.attachClient(roomId, client);
      activeSseCleanups.add(cleanup);

      if (!closed) {
        heartbeat = setInterval(() => {
          client.write(': ping\n\n');
        }, HEARTBEAT_MS);
        heartbeat.unref?.();
      }

      request.raw.on('close', cleanup);
      raw.on('close', cleanup);

      if (initState) {
        client.write(formatSseEvent('init', initState));
      }
    },
  );

  server.post<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId/join', async (request, reply) => {
    const parsed = JOIN_ROOM_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Некорректные данные входа.' });
    const res = rooms.joinPlayer(request.params.roomId, parsed.data);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId/config', async (request, reply) => {
    const parsed = CONFIG_ROOM_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Некорректные настройки.' });
    const { playerId, ...patch } = parsed.data;
    const res = rooms.updateConfig(request.params.roomId, playerId, patch);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId/start', async (request, reply) => {
    const parsed = PLAYER_ACTION_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Отсутствует playerId.' });
    const res = rooms.startMatch(request.params.roomId, parsed.data.playerId);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId/submit', async (request, reply) => {
    const parsed = SUBMIT_ROOM_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Некорректный ответ.' });
    const res = await rooms.submitAnswer(
      request.params.roomId,
      parsed.data.playerId,
      parsed.data.answer,
      parsed.data.allowRetry !== undefined ? { allowRetry: parsed.data.allowRetry } : undefined,
    );
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId/next', async (request, reply) => {
    const parsed = PLAYER_ACTION_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Отсутствует playerId.' });
    const res = rooms.advanceFromReveal(request.params.roomId, parsed.data.playerId);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { roomId: string } }>('/api/krillion/rooms/:roomId/react', async (request, reply) => {
    const parsed = REACT_ROOM_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Некорректная реакция.' });
    const res = rooms.sendReaction(request.params.roomId, parsed.data.playerId, parsed.data.emoji);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true });
  });

  return { rooms };
}
