import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { BLUFF_CLIENT_SCRIPT, DRAW_CLIENT_SCRIPT, QUIZ_CLIENT_SCRIPT, WAVELENGTH_CLIENT_SCRIPT } from './client-arcade-quad.js';
import { BUNKER_CLIENT_SCRIPT, CODENAMES_CLIENT_SCRIPT } from './client-codenames-bunker.js';
import { MAFIA_CLIENT_SCRIPT, SPY_CLIENT_SCRIPT } from './client-mafia-spy.js';
import { bluffEngine } from './engine-bluff.js';
import { bunkerEngine } from './engine-bunker.js';
import { codenamesEngine } from './engine-codenames.js';
import { drawEngine } from './engine-draw.js';
import { mafiaEngine } from './engine-mafia.js';
import { quizEngine } from './engine-quiz.js';
import { spyEngine } from './engine-spy.js';
import { wavelengthEngine } from './engine-wavelength.js';
import {
  formatPartySse,
  PartyHubManager,
  sanitizePartyRoomId,
  type PartyGameId,
  type PartySseClient,
} from './hub-core.js';
import { renderGamesHubPage } from './hub-page.js';
import { renderPartyRoomPage } from './room-shell.js';

export interface RegisterGamesHubRoutesOptions {
  publicBaseUrl?: string;
}

const GAME_CLIENT_SCRIPTS: Record<PartyGameId, string> = {
  codenames: CODENAMES_CLIENT_SCRIPT,
  bunker: BUNKER_CLIENT_SCRIPT,
  mafia: MAFIA_CLIENT_SCRIPT,
  spy: SPY_CLIENT_SCRIPT,
  draw: DRAW_CLIENT_SCRIPT,
  wavelength: WAVELENGTH_CLIENT_SCRIPT,
  quiz: QUIZ_CLIENT_SCRIPT,
  bluff: BLUFF_CLIENT_SCRIPT,
};

const JOIN_BODY = z.object({
  playerId: z.string().min(1).max(48),
  name: z.string().min(1).max(32),
  avatar: z.string().max(8).optional(),
  color: z.string().max(16).optional(),
});

const ACTION_BODY = z.object({
  playerId: z.string().min(1).max(48),
  action: z.string().min(1).max(40),
  payload: z.record(z.string(), z.unknown()).default({}),
});

const CHAT_BODY = z.object({
  playerId: z.string().min(1).max(48),
  text: z.string().min(1).max(200),
});

const REACT_BODY = z.object({
  playerId: z.string().min(1).max(48),
  emoji: z.string().min(1).max(8),
});

const HEARTBEAT_MS = 20_000;

export function registerGamesHubRoutes(
  server: FastifyInstance,
  options: RegisterGamesHubRoutesOptions = {},
): { hub: PartyHubManager } {
  const hub = new PartyHubManager([
    codenamesEngine,
    bunkerEngine,
    mafiaEngine,
    spyEngine,
    drawEngine,
    wavelengthEngine,
    quizEngine,
    bluffEngine,
  ]);

  const activeCleanups = new Set<() => void>();
  server.addHook('onClose', async () => {
    for (const fn of [...activeCleanups]) fn();
    activeCleanups.clear();
    hub.destroy();
  });

  // ── Витрина Игрового клуба ──
  server.get('/games', async (_request, reply) => {
    const html = renderGamesHubPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Быстрый старт конкретной игры: сразу создаёт комнату и редиректит в лобби ──
  server.get<{ Params: { gameId: string } }>('/games/:gameId', async (request, reply) => {
    const { gameId } = request.params;
    if (gameId === 'krillion') return reply.redirect('/krillion', 302);
    if (!hub.hasGame(gameId)) return reply.redirect('/games', 302);
    const snap = hub.createRoom(gameId);
    return reply.redirect(`/games/${gameId}/room/${snap.roomId}`, 302);
  });

  // ── Живая комната конкретной игры по ссылке ──
  server.get<{ Params: { gameId: string; roomId: string } }>(
    '/games/:gameId/room/:roomId',
    async (request, reply) => {
      const { gameId } = request.params;
      if (!hub.hasGame(gameId)) return reply.redirect('/games', 302);
      const roomId = sanitizePartyRoomId(request.params.roomId);
      if (!roomId) return reply.redirect(`/games/${gameId}`, 302);
      hub.getOrCreateRoom(gameId, roomId, null);
      const html = renderPartyRoomPage({
        gameId,
        roomId,
        gameClientScript: GAME_CLIENT_SCRIPTS[gameId],
        publicBaseUrl: options.publicBaseUrl ?? null,
      });
      return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
    },
  );

  // ── Статистика активных комнат для витрины `/games` ──
  server.get('/api/games/active', async (_request, reply) => {
    return reply.header('cache-control', 'no-store').send({ ok: true, stats: hub.getActiveStats() });
  });

  // ── Создание комнаты ──
  server.post<{ Params: { gameId: string } }>('/api/games/:gameId/rooms', async (request, reply) => {
    const { gameId } = request.params;
    if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
    const snapshot = hub.createRoom(gameId);
    return reply.header('cache-control', 'no-store').send({
      ok: true,
      gameId,
      roomId: snapshot.roomId,
      invitePath: `/games/${gameId}/room/${snapshot.roomId}`,
      snapshot,
    });
  });

  // ── Снапшот комнаты для игрока (античит) ──
  server.get<{ Params: { gameId: string; roomId: string }; Querystring: { playerId?: string } }>(
    '/api/games/:gameId/rooms/:roomId',
    async (request, reply) => {
      const { gameId, roomId } = request.params;
      if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
      const pid = request.query.playerId?.trim().slice(0, 48) || null;
      const snapshot = hub.getOrCreateRoom(gameId, roomId, pid);
      if (!snapshot) return reply.code(404).send({ error: 'Некорректный код комнаты.' });
      return reply.header('cache-control', 'no-store').send({ ok: true, snapshot });
    },
  );

  // ── Персональный SSE-поток комнаты ──
  server.get<{ Params: { gameId: string; roomId: string }; Querystring: { playerId?: string } }>(
    '/api/games/:gameId/rooms/:roomId/events',
    async (request, reply) => {
      const { gameId } = request.params;
      if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
      const roomId = sanitizePartyRoomId(request.params.roomId);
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
      const cleanup = (): void => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        activeCleanups.delete(cleanup);
        hub.detachClient(gameId, roomId, client);
        if (!raw.writableEnded && !raw.destroyed) {
          try {
            raw.end();
          } catch {
            // socket closed
          }
        }
      };

      const client: PartySseClient = {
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

      const initSnap = hub.attachClient(gameId, roomId, client);
      activeCleanups.add(cleanup);

      const heartbeat = setInterval(() => {
        client.write(': ping\n\n');
      }, HEARTBEAT_MS);
      heartbeat.unref?.();

      request.raw.on('close', cleanup);
      raw.on('close', cleanup);

      if (initSnap) {
        client.write(formatPartySse('init', initSnap));
      }
    },
  );

  // ── Вход / обновление профиля ──
  server.post<{ Params: { gameId: string; roomId: string } }>(
    '/api/games/:gameId/rooms/:roomId/join',
    async (request, reply) => {
      const { gameId, roomId } = request.params;
      if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
      const parsed = JOIN_BODY.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Некорректные данные входа.' });
      const res = hub.joinPlayer(gameId, roomId, parsed.data);
      if (!res.ok) return reply.code(res.status).send({ error: res.error });
      return reply.header('cache-control', 'no-store').send({ ok: true, snapshot: res.snapshot });
    },
  );

  // ── Игровое действие ──
  server.post<{ Params: { gameId: string; roomId: string } }>(
    '/api/games/:gameId/rooms/:roomId/action',
    async (request, reply) => {
      const { gameId, roomId } = request.params;
      if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
      const parsed = ACTION_BODY.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Некорректное действие.' });
      const res = hub.dispatchAction(gameId, roomId, parsed.data.playerId, parsed.data.action, parsed.data.payload);
      if (!res.ok) return reply.code(res.status).send({ error: res.error });
      return reply.header('cache-control', 'no-store').send({ ok: true, snapshot: res.snapshot });
    },
  );

  // ── Чат / авто-угадывание ──
  server.post<{ Params: { gameId: string; roomId: string } }>(
    '/api/games/:gameId/rooms/:roomId/chat',
    async (request, reply) => {
      const { gameId, roomId } = request.params;
      if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
      const parsed = CHAT_BODY.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Пустое сообщение.' });
      const res = hub.postChat(gameId, roomId, parsed.data.playerId, parsed.data.text);
      if (!res.ok) return reply.code(res.status).send({ error: res.error });
      return reply.header('cache-control', 'no-store').send({ ok: true });
    },
  );

  // ── Живая реакция ──
  server.post<{ Params: { gameId: string; roomId: string } }>(
    '/api/games/:gameId/rooms/:roomId/react',
    async (request, reply) => {
      const { gameId, roomId } = request.params;
      if (!hub.hasGame(gameId)) return reply.code(404).send({ error: 'Игра не найдена.' });
      const parsed = REACT_BODY.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Некорректная реакция.' });
      const res = hub.sendReaction(gameId, roomId, parsed.data.playerId, parsed.data.emoji);
      if (!res.ok) return reply.code(res.status).send({ error: res.error });
      return reply.header('cache-control', 'no-store').send({ ok: true });
    },
  );

  return { hub };
}
