import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { BLUFF_CLIENT_SCRIPT, DRAW_CLIENT_SCRIPT, QUIZ_CLIENT_SCRIPT, WAVELENGTH_CLIENT_SCRIPT } from './client-arcade-quad.js';
import { DURAK_CLIENT_SCRIPT, UNO_CLIENT_SCRIPT } from './client-cards-uno-durak.js';
import { BUNKER_CLIENT_SCRIPT, CODENAMES_CLIENT_SCRIPT } from './client-codenames-bunker.js';
import { BOMB_CLIENT_SCRIPT, GARTIC_CLIENT_SCRIPT } from './client-gartic-bomb.js';
import { MAFIA_CLIENT_SCRIPT, SPY_CLIENT_SCRIPT } from './client-mafia-spy.js';
import { MUSIC_CLIENT_SCRIPT, SIGAME_CLIENT_SCRIPT } from './client-sigame-music.js';
import {
  ALIAS_CLIENT_SCRIPT,
  AVALON_CLIENT_SCRIPT,
  BATTLESHIP_CLIENT_SCRIPT,
  WHOAMI_CLIENT_SCRIPT,
  WORDLE_CLIENT_SCRIPT,
} from './client-social-duel-pack.js';
import { registerCraftWorldRoutes } from './craft-world.js';
import { aliasEngine } from './engine-alias.js';
import { avalonEngine } from './engine-avalon.js';
import { battleshipEngine } from './engine-battleship.js';
import { bluffEngine } from './engine-bluff.js';
import { bombEngine } from './engine-bomb.js';
import { bunkerEngine } from './engine-bunker.js';
import { codenamesEngine } from './engine-codenames.js';
import { drawEngine } from './engine-draw.js';
import { durakEngine } from './engine-durak.js';
import { garticEngine } from './engine-gartic.js';
import { mafiaEngine } from './engine-mafia.js';
import { musicEngine } from './engine-music.js';
import { quizEngine } from './engine-quiz.js';
import { sigameEngine } from './engine-sigame.js';
import { spyEngine } from './engine-spy.js';
import { unoEngine } from './engine-uno.js';
import { wavelengthEngine } from './engine-wavelength.js';
import { whoamiEngine } from './engine-whoami.js';
import { wordleEngine } from './engine-wordle.js';
import {
  formatPartySse,
  PartyHubManager,
  sanitizePartyRoomId,
  type PartyGameId,
  type PartySseClient,
} from './hub-core.js';
import { renderGamesHubPage } from './hub-page.js';
import {
  fetchAutoMusicPool,
  getServerSiqPack,
  listServerSiqPacks,
  MUSIC_PLAYLIST_PRESETS,
  parseSiqBuffer,
  saveServerSiqPack,
} from './media-services.js';
import { renderPartyRoomPage } from './room-shell.js';

export interface RegisterGamesHubRoutesOptions {
  publicBaseUrl?: string;
  dataDir?: string;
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
  sigame: SIGAME_CLIENT_SCRIPT,
  music: MUSIC_CLIENT_SCRIPT,
  gartic: GARTIC_CLIENT_SCRIPT,
  bomb: BOMB_CLIENT_SCRIPT,
  uno: UNO_CLIENT_SCRIPT,
  durak: DURAK_CLIENT_SCRIPT,
  avalon: AVALON_CLIENT_SCRIPT,
  whoami: WHOAMI_CLIENT_SCRIPT,
  alias: ALIAS_CLIENT_SCRIPT,
  wordle: WORDLE_CLIENT_SCRIPT,
  battleship: BATTLESHIP_CLIENT_SCRIPT,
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

const MUSIC_PREPARE_BODY = z.object({
  playerId: z.string().min(1).max(48),
  presetId: z.string().max(32).default('pop_hits'),
  customQuery: z.string().max(80).default(''),
  rounds: z.number().int().min(5).max(20).default(10),
  answerMode: z.enum(['choice', 'type']).optional(),
  listenSeconds: z.number().int().min(10).max(30).optional(),
});

const HEARTBEAT_MS = 20_000;
const MAX_SIQ_UPLOAD_BYTES = 32 * 1024 * 1024;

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
    sigameEngine,
    musicEngine,
    garticEngine,
    bombEngine,
    unoEngine,
    durakEngine,
    avalonEngine,
    whoamiEngine,
    aliasEngine,
    wordleEngine,
    battleshipEngine,
  ]);

  // 24/7 3D Воксельный мир GigaCraft (`/games/craft`)
  registerCraftWorldRoutes(server, {
    ...(options.dataDir ? { dataDir: options.dataDir } : {}),
    ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
  });

  // Allow raw binary `.siq` upload payloads inside a scoped Fastify plugin or content-type parser
  if (!server.hasContentTypeParser('application/octet-stream')) {
    server.addContentTypeParser(
      'application/octet-stream',
      { parseAs: 'buffer', bodyLimit: MAX_SIQ_UPLOAD_BYTES },
      (_req, payload, done) => done(null, payload),
    );
  }

  const activeCleanups = new Set<() => void>();
  server.addHook('onClose', async () => {
    for (const fn of [...activeCleanups]) fn();
    activeCleanups.clear();
    hub.destroy();
  });

  // ── Витрина Игрового клуба (21 игра + Open-Source Зал) ──
  server.get('/games', async (_request, reply) => {
    const html = renderGamesHubPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Загрузка готового `.siq` пака SIGame (Drag & Drop прямо из браузера!) ──
  server.post<{ Querystring: { filename?: string } }>(
    '/api/games/sigame/upload-siq',
    { bodyLimit: MAX_SIQ_UPLOAD_BYTES },
    async (request, reply) => {
      const buf = Buffer.isBuffer(request.body) ? request.body : null;
      if (!buf || buf.length < 64) {
        return reply.code(400).send({ error: 'Прикрепи корректный файл .siq (ZIP-архив).' });
      }
      if (buf.length > MAX_SIQ_UPLOAD_BYTES) {
        return reply.code(413).send({ error: 'Файл .siq превышает лимит 32 МБ.' });
      }
      try {
        const rawName = (request.query.filename ?? 'Пак SIGame')
          .replace(/\.siq$/i, '')
          .replace(/\.zip$/i, '')
          .trim()
          .slice(0, 64);
        const packId = `siq-${randomBytes(4).toString('hex')}`;
        const parsed = parseSiqBuffer(buf, packId, rawName || 'Загруженный пак');
        saveServerSiqPack(parsed);
        return reply.header('cache-control', 'no-store').send({
          ok: true,
          pack: {
            id: parsed.id,
            title: parsed.title,
            author: parsed.author,
            rounds: parsed.rounds.length,
            questionCount: parsed.questionCount,
            mediaCount: parsed.mediaFiles.size,
          },
          library: listServerSiqPacks(),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Не удалось разобрать .siq архив.';
        return reply.code(400).send({ error: msg });
      }
    },
  );

  // ── Раздача картинок / аудио / видео из загруженного `.siq` пака ──
  server.get<{ Params: { packId: string; mediaKey: string } }>(
    '/api/games/sigame/media/:packId/:mediaKey',
    async (request, reply) => {
      const pack = getServerSiqPack(request.params.packId);
      const media = pack?.mediaFiles.get(request.params.mediaKey);
      if (!media) return reply.code(404).send({ error: 'Медиа не найдено.' });
      return reply
        .type(media.mime)
        .header('cache-control', 'public, max-age=3600')
        .send(media.data);
    },
  );

  // ── Авто-подбор живых 30-сек треков для «Угадай мелодию» (iTunes API -> мгновенный старт!) ──
  server.post<{ Params: { roomId: string } }>(
    '/api/games/music/rooms/:roomId/prepare',
    async (request, reply) => {
      const parsed = MUSIC_PREPARE_BODY.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send({ error: 'Некорректные параметры плейлиста.' });
      const { playerId, presetId, customQuery, rounds, answerMode, listenSeconds } = parsed.data;
      const roomId = request.params.roomId;

      // Sync room config first
      const cfgPatch: Record<string, unknown> = { presetId, customQuery, rounds };
      if (answerMode) cfgPatch.answerMode = answerMode;
      if (listenSeconds) cfgPatch.listenSeconds = listenSeconds;
      hub.dispatchAction('music', roomId, playerId, 'config', cfgPatch);

      const tracks = await fetchAutoMusicPool({
        presetId,
        customQuery,
        needed: Math.max(18, rounds + 10),
      });
      const preset = MUSIC_PLAYLIST_PRESETS.find((p) => p.id === presetId);
      const label = customQuery.trim()
        ? `Поиск: ${customQuery.trim()}`
        : preset
          ? `${preset.emoji} ${preset.label}`
          : 'Микс хитов';

      const loadRes = hub.dispatchAction('music', roomId, playerId, 'load_tracks', {
        tracks,
        label,
        autoStart: true,
      });
      if (!loadRes.ok) {
        return reply.code(loadRes.status).send({ error: loadRes.error });
      }
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        loadedCount: tracks.length,
        usedFallback: tracks.length < 4,
        snapshot: loadRes.snapshot,
      });
    },
  );

  // ── Быстрый старт конкретной игры: создаёт комнату и редиректит в лобби ──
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
