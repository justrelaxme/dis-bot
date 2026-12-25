import {
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  type Client,
} from 'discord.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Logger } from '../../../core/logger.js';
import {
  getDefaultDiscordChannelId,
  listSendableDiscordChannels,
  type DiscordChannelInfo,
} from '../ai/helium-engine.js';
import {
  BracketRoomManager,
  formatBracketSseEvent,
  generateAiBracketPack,
  isValidCuratedPackId,
  listBracketPacksMeta,
  resolveBracketPack,
  sanitizeBracketRoomCode,
  searchBracketMedia,
  type BracketAspect,
  type BracketContender,
  type BracketMediaKind,
  type BracketPackId,
  type BracketSseClient,
} from './bracket-engine.js';
import { renderBracketPage } from './bracket-page.js';

export interface RegisterBracketOptions {
  guildId: string;
  discordClient?: Client;
  publicBaseUrl?: string;
  logger?: Logger;
}

const AI_PACK_RATE_LIMIT = 10;
const AI_PACK_RATE_WINDOW_MS = 60_000;
const SHARE_RATE_LIMIT = 5;
const SHARE_RATE_WINDOW_MS = 5 * 60_000;
const MAX_RATE_BUCKET_KEYS = 2_000;
const SSE_HEARTBEAT_MS = 20_000;
const SNOWFLAKE_RE = /^\d{15,22}$/;
const GENERAL_CHANNEL_RE = /^(?:general|основн|чат|chat|игр|games?|бот|bot|пати|party|флуд|flood|лобби|lobby)/i;

const CONTENDER_SCHEMA = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(96),
  subtitle: z.string().trim().max(96).optional(),
  imageUrl: z.string().trim().max(800).optional(),
  audioPreviewUrl: z.string().trim().max(800).optional(),
  aspect: z.enum(['16:9', '1:1', '2:3']).optional(),
});

const AI_PACK_BODY_SCHEMA = z.object({
  topic: z.string().trim().min(2).max(120),
  size: z.union([z.literal(8), z.literal(16)]).optional(),
});

const CREATE_ROOM_BODY_SCHEMA = z.object({
  packId: z.enum(['games', 'ru_music', 'movies', 'anime', 'food', 'custom']).optional(),
  size: z.union([z.literal(8), z.literal(16), z.literal(32)]).optional(),
  title: z.string().trim().min(1).max(96).optional(),
  aspect: z.enum(['16:9', '1:1', '2:3']).optional(),
  contenders: z.array(CONTENDER_SCHEMA).min(4).max(32).optional(),
  playerId: z.string().trim().min(1).max(48).optional(),
  playerName: z.string().trim().max(28).optional(),
});

const JOIN_ROOM_BODY_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
  name: z.string().trim().max(28).optional(),
});

const VOTE_ROOM_BODY_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
  side: z.enum(['a', 'b']),
  name: z.string().trim().max(28).optional(),
});

const ADVANCE_ROOM_BODY_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
  tiebreakSide: z.enum(['a', 'b']).optional(),
});

const RESTART_ROOM_BODY_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
  reshuffle: z.boolean().optional(),
  packId: z.enum(['games', 'ru_music', 'movies', 'anime', 'food', 'custom']).optional(),
  size: z.union([z.literal(8), z.literal(16), z.literal(32)]).optional(),
  title: z.string().trim().min(1).max(96).optional(),
  aspect: z.enum(['16:9', '1:1', '2:3']).optional(),
  contenders: z.array(CONTENDER_SCHEMA).min(4).max(32).optional(),
});

const SHARE_DISCORD_BODY_SCHEMA = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('room_invite'),
    channelId: z.string().trim().max(64).nullable().optional(),
    roomCode: z.string().trim().min(3).max(20),
    title: z.string().trim().min(1).max(100),
    size: z.number().int().min(4).max(32).optional(),
    playersCount: z.number().int().min(1).max(100).optional(),
  }),
  z.object({
    mode: z.literal('champion'),
    channelId: z.string().trim().max(64).nullable().optional(),
    title: z.string().trim().min(1).max(100),
    championName: z.string().trim().min(1).max(100),
    championSubtitle: z.string().trim().max(100).optional(),
    championImageUrl: z.string().trim().max(800).optional(),
    runnerUpName: z.string().trim().max(100).optional(),
    semifinalists: z.array(z.string().trim().min(1).max(100)).max(4).optional(),
    totalMatches: z.number().int().min(1).max(64).optional(),
    roomCode: z.string().trim().max(20).optional(),
  }),
]);

type RateLimitDecision = { ok: true } | { ok: false; retryAfterSec: number };

class SlidingWindowLimiter {
  private readonly buckets = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  consume(key: string): RateLimitDecision {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const list = this.buckets.get(key) ?? [];
    const active = list.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, active);
      return { ok: false, retryAfterSec };
    }

    active.push(now);
    this.buckets.set(key, active);

    if (this.buckets.size > MAX_RATE_BUCKET_KEYS) {
      for (const [k, stamps] of this.buckets) {
        const latest = stamps[stamps.length - 1] ?? 0;
        if (latest <= cutoff) this.buckets.delete(k);
        if (this.buckets.size <= MAX_RATE_BUCKET_KEYS) break;
      }
    }

    return { ok: true };
  }
}

function getClientIp(request: FastifyRequest): string {
  const fwd = request.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0]?.trim().slice(0, 64) || request.ip || 'unknown';
  }
  return request.ip || 'unknown';
}

function getRequestOrigin(request: FastifyRequest): string | undefined {
  const host = request.headers.host?.trim();
  if (!host) return undefined;
  const rawProto = request.headers['x-forwarded-proto'];
  const proto =
    typeof rawProto === 'string' && /^(?:https?)$/i.test(rawProto.split(',')[0]?.trim() ?? '')
      ? rawProto.split(',')[0]!.trim().toLowerCase()
      : request.protocol === 'https'
        ? 'https'
        : 'http';
  return `${proto}://${host}`;
}

function isSafeHttpUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeDiscordText(raw: string): string {
  return raw
    .replace(/@everyone/gi, 'everyone')
    .replace(/@here/gi, 'here')
    .replace(/<@!?\d+>/g, '')
    .replace(/<@&\d+>/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}...`;
}

function sanitizeContenderInput(raw: z.infer<typeof CONTENDER_SCHEMA>): BracketContender {
  const safeImg = isSafeHttpUrl(raw.imageUrl) ? raw.imageUrl : undefined;
  const safeAudio = isSafeHttpUrl(raw.audioPreviewUrl) ? raw.audioPreviewUrl : undefined;
  return {
    id: raw.id,
    name: raw.name,
    ...(raw.subtitle ? { subtitle: raw.subtitle } : {}),
    ...(safeImg ? { imageUrl: safeImg } : {}),
    ...(safeAudio ? { audioPreviewUrl: safeAudio } : {}),
    ...(raw.aspect ? { aspect: raw.aspect } : {}),
  };
}

export function registerBracketRoutes(server: FastifyInstance, options: RegisterBracketOptions): void {
  const rooms = new BracketRoomManager();
  const activeSseCleanups = new Set<() => void>();
  const aiPackLimiter = new SlidingWindowLimiter(AI_PACK_RATE_LIMIT, AI_PACK_RATE_WINDOW_MS);
  const shareLimiter = new SlidingWindowLimiter(SHARE_RATE_LIMIT, SHARE_RATE_WINDOW_MS);

  server.addHook('onClose', async () => {
    for (const cleanup of [...activeSseCleanups]) {
      cleanup();
    }
    activeSseCleanups.clear();
    rooms.destroy();
  });

  server.get<{ Querystring: { room?: string } }>('/bracket', async (request, reply) => {
    const rawRoom = typeof request.query.room === 'string' ? request.query.room : '';
    const initialRoom = rawRoom ? (sanitizeBracketRoomCode(rawRoom) ?? '') : '';
    const html = renderBracketPage({
      publicBaseUrl: options.publicBaseUrl ?? null,
      initialRoom,
    });
    return reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(html);
  });

  server.get('/api/bracket/packs', async (_request, reply) => {
    return reply.header('cache-control', 'no-store').send({
      ok: true,
      packs: listBracketPacksMeta(),
    });
  });

  server.get<{ Params: { id: string }; Querystring: { size?: string } }>(
    '/api/bracket/packs/:id',
    async (request, reply) => {
      const id = request.params.id.trim().toLowerCase();
      if (!isValidCuratedPackId(id)) {
        return reply.code(404).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Неизвестный пак турнира.',
        });
      }
      const size: 8 | 16 = request.query.size === '8' ? 8 : 16;
      try {
        const pack = await resolveBracketPack(id, size);
        return reply.header('cache-control', 'no-store').send({ ok: true, pack });
      } catch (err) {
        options.logger?.warn({ err, packId: id }, 'Failed to resolve bracket pack');
        return reply.code(500).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Не удалось загрузить участников пака.',
        });
      }
    },
  );

  server.get<{ Querystring: { q?: string; kind?: string } }>(
    '/api/bracket/media-search',
    async (request, reply) => {
      const q = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 120) : '';
      const rawKind = typeof request.query.kind === 'string' ? request.query.kind.trim().toLowerCase() : 'wiki';
      const kind: BracketMediaKind =
        rawKind === 'games' || rawKind === 'music' || rawKind === 'movie' || rawKind === 'wiki'
          ? rawKind
          : 'wiki';

      if (q.length < 2) {
        return reply.header('cache-control', 'no-store').send({ ok: true, items: [] });
      }

      try {
        const items = await searchBracketMedia(q, kind);
        return reply.header('cache-control', 'no-store').send({ ok: true, items });
      } catch (err) {
        options.logger?.warn({ err, q, kind }, 'Bracket media search failed');
        return reply.header('cache-control', 'no-store').send({ ok: true, items: [] });
      }
    },
  );

  server.post('/api/bracket/ai-pack', async (request, reply) => {
    const ip = getClientIp(request);
    const rate = aiPackLimiter.consume(ip);
    if (!rate.ok) {
      return reply
        .code(429)
        .header('cache-control', 'no-store')
        .send({
          ok: false,
          error: `Слишком много запросов ИИ-генерации — подожди ${rate.retryAfterSec} сек.`,
          retryAfterSec: rate.retryAfterSec,
        });
    }

    const parsed = AI_PACK_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Укажи тему турнира (от 2 до 120 символов).',
      });
    }

    const size: 8 | 16 = parsed.data.size === 16 ? 16 : 8;
    try {
      const pack = await generateAiBracketPack(parsed.data.topic, size);
      return reply.header('cache-control', 'no-store').send({ ok: true, pack });
    } catch (err) {
      options.logger?.warn({ err, topic: parsed.data.topic }, 'AI bracket pack generation failed');
      return reply.code(500).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Не удалось собрать сетку через ИИ — попробуй ещё раз.',
      });
    }
  });

  // ── Live Multiplayer Rooms (SSE) ──

  server.post('/api/bracket/rooms', async (request, reply) => {
    const parsed = CREATE_ROOM_BODY_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные параметры создания комнаты.',
      });
    }

    const data = parsed.data;
    let title = data.title ?? 'Турнир Giga Bracket';
    let packId: BracketPackId = data.packId ?? 'games';
    let aspect: BracketAspect = data.aspect ?? '16:9';
    let contenders: BracketContender[] = [];

    if (data.contenders && data.contenders.length >= 4) {
      contenders = data.contenders.map(sanitizeContenderInput);
      aspect = data.aspect ?? contenders[0]?.aspect ?? '16:9';
    } else {
      const curatedId: Exclude<BracketPackId, 'custom'> = isValidCuratedPackId(packId) ? packId : 'games';
      const size: 8 | 16 = data.size === 8 ? 8 : 16;
      const resolved = await resolveBracketPack(curatedId, size);
      title = data.title ?? resolved.title;
      packId = resolved.id;
      aspect = resolved.aspect;
      contenders = resolved.contenders;
    }

    const state = rooms.createRoom({
      title,
      packId,
      aspect,
      contenders,
      ...(data.playerId ? { hostPlayerId: data.playerId } : {}),
      ...(data.playerName ? { hostName: data.playerName } : {}),
    });

    return reply.header('cache-control', 'no-store').send({
      ok: true,
      code: state.code,
      invitePath: `/bracket?room=${state.code}`,
      state,
    });
  });

  server.get<{ Params: { code: string } }>('/api/bracket/rooms/:code', async (request, reply) => {
    const state = rooms.getRoomState(request.params.code);
    if (!state) {
      return reply.code(404).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Комната не найдена или уже закрыта.',
      });
    }
    return reply.header('cache-control', 'no-store').send({ ok: true, state });
  });

  server.post<{ Params: { code: string } }>('/api/bracket/rooms/:code/join', async (request, reply) => {
    const parsed = JOIN_ROOM_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные данные входа в комнату.',
      });
    }
    const res = rooms.joinRoom(request.params.code, parsed.data.playerId, parsed.data.name);
    if (!res.ok) {
      return reply.code(res.status).header('cache-control', 'no-store').send({ ok: false, error: res.error });
    }
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.get<{ Params: { code: string }; Querystring: { playerId?: string } }>(
    '/api/bracket/rooms/:code/events',
    async (request, reply) => {
      const code = sanitizeBracketRoomCode(request.params.code);
      if (!code) {
        return reply.code(404).send({ ok: false, error: 'Некорректный код комнаты.' });
      }
      const existing = rooms.getRoomState(code);
      if (!existing) {
        return reply.code(404).send({ ok: false, error: 'Комната не найдена.' });
      }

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
        rooms.detachClient(code, client);
        if (!raw.writableEnded && !raw.destroyed) {
          try {
            raw.end();
          } catch {
            // Socket already closed.
          }
        }
      };

      const client: BracketSseClient = {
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

      const initState = rooms.attachClient(code, client);
      activeSseCleanups.add(cleanup);

      if (!closed) {
        heartbeat = setInterval(() => {
          client.write(': ping\n\n');
        }, SSE_HEARTBEAT_MS);
        heartbeat.unref?.();
      }

      request.raw.on('close', cleanup);
      raw.on('close', cleanup);

      if (initState) {
        client.write(formatBracketSseEvent('init', initState));
      }
    },
  );

  server.post<{ Params: { code: string } }>('/api/bracket/rooms/:code/vote', async (request, reply) => {
    const parsed = VOTE_ROOM_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные данные голосования.',
      });
    }
    const res = rooms.castVote(request.params.code, parsed.data.playerId, parsed.data.side, parsed.data.name);
    if (!res.ok) {
      return reply.code(res.status).header('cache-control', 'no-store').send({ ok: false, error: res.error });
    }
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { code: string } }>('/api/bracket/rooms/:code/advance', async (request, reply) => {
    const parsed = ADVANCE_ROOM_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные данные завершения раунда.',
      });
    }
    const res = rooms.advanceMatch(request.params.code, parsed.data.playerId, parsed.data.tiebreakSide);
    if (!res.ok) {
      return reply.code(res.status).header('cache-control', 'no-store').send({ ok: false, error: res.error });
    }
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  server.post<{ Params: { code: string } }>('/api/bracket/rooms/:code/restart', async (request, reply) => {
    const parsed = RESTART_ROOM_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные данные перезапуска комнаты.',
      });
    }
    const data = parsed.data;
    let nextContenders: BracketContender[] | undefined;
    let nextTitle = data.title;
    let nextPackId = data.packId;
    let nextAspect = data.aspect;

    if (data.contenders && data.contenders.length >= 4) {
      nextContenders = data.contenders.map(sanitizeContenderInput);
    } else if (data.packId && isValidCuratedPackId(data.packId)) {
      const size: 8 | 16 = data.size === 8 ? 8 : 16;
      const resolved = await resolveBracketPack(data.packId, size);
      nextContenders = resolved.contenders;
      nextTitle = nextTitle ?? resolved.title;
      nextPackId = resolved.id;
      nextAspect = resolved.aspect;
    }

    const res = rooms.restartRoom(request.params.code, data.playerId, {
      ...(data.reshuffle !== undefined ? { reshuffle: data.reshuffle } : {}),
      ...(nextTitle ? { title: nextTitle } : {}),
      ...(nextPackId ? { packId: nextPackId } : {}),
      ...(nextAspect ? { aspect: nextAspect } : {}),
      ...(nextContenders ? { contenders: nextContenders } : {}),
    });
    if (!res.ok) {
      return reply.code(res.status).header('cache-control', 'no-store').send({ ok: false, error: res.error });
    }
    return reply.header('cache-control', 'no-store').send({ ok: true, state: res.state });
  });

  // ── Discord Channels & Share ──

  server.get('/api/bracket/discord-channels', async (_request, reply) => {
    const channels = await listSendableDiscordChannels(options.discordClient, options.guildId);
    return reply.header('cache-control', 'no-store').send({
      channels,
      connected: Boolean(options.discordClient?.isReady()),
      defaultChannelId: getDefaultDiscordChannelId(),
    });
  });

  server.post('/api/bracket/share-discord', async (request, reply) => {
    const ip = getClientIp(request);
    const rate = shareLimiter.consume(ip);
    if (!rate.ok) {
      return reply
        .code(429)
        .header('cache-control', 'no-store')
        .send({
          ok: false,
          error: `Слишком частая отправка в Discord — подожди ${rate.retryAfterSec} сек.`,
          retryAfterSec: rate.retryAfterSec,
        });
    }

    const parsed = SHARE_DISCORD_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные данные для отправки в Discord.',
      });
    }

    const client = options.discordClient;
    if (!client || !client.isReady()) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Discord-бот сейчас не подключён к серверу.',
      });
    }

    const guild =
      client.guilds.cache.get(options.guildId) ?? (await client.guilds.fetch(options.guildId).catch(() => null));
    if (!guild) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Бот не нашёл целевой Discord-сервер.',
      });
    }

    const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));
    if (!me) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Не удалось проверить права бота на сервере.',
      });
    }

    const sendableList = await listSendableDiscordChannels(client, options.guildId);
    const data = parsed.data;
    const requestedId = data.channelId?.trim() ?? '';
    const envDefaultId = getDefaultDiscordChannelId() ?? '';

    let chosenInfo: DiscordChannelInfo | undefined;
    if (requestedId) {
      if (SNOWFLAKE_RE.test(requestedId)) {
        chosenInfo = sendableList.find((c) => c.id === requestedId);
      } else {
        const cleanName = requestedId.replace(/^#/, '').toLowerCase();
        chosenInfo = sendableList.find((c) => c.name.toLowerCase() === cleanName);
      }
      if (!chosenInfo) {
        return reply.code(400).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Выбранный канал недоступен или не относится к этому Discord-серверу.',
        });
      }
    } else {
      if (envDefaultId) chosenInfo = sendableList.find((c) => c.id === envDefaultId);
      if (!chosenInfo) chosenInfo = sendableList.find((c) => GENERAL_CHANNEL_RE.test(c.name));
      if (!chosenInfo) chosenInfo = sendableList[0];
      if (!chosenInfo) {
        return reply.code(400).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Нет доступных текстовых каналов для отправки.',
        });
      }
    }

    const channel =
      guild.channels.cache.get(chosenInfo.id) ?? (await guild.channels.fetch(chosenInfo.id).catch(() => null));
    if (
      !channel ||
      channel.guildId !== guild.id ||
      (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) ||
      !channel.isSendable()
    ) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Выбранный канал недоступен для отправки.',
      });
    }

    const perms = channel.permissionsFor(me);
    if (
      !perms?.has(PermissionFlagsBits.ViewChannel) ||
      !perms.has(PermissionFlagsBits.SendMessages) ||
      !perms.has(PermissionFlagsBits.EmbedLinks)
    ) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: `У бота нет прав SendMessages/EmbedLinks в #${channel.name}.`,
      });
    }

    const baseUrl = (options.publicBaseUrl || getRequestOrigin(request) || '').trim().replace(/\/+$/u, '');
    const bracketUrl = isSafeHttpUrl(baseUrl) ? `${baseUrl}/bracket` : undefined;

    const embed = new EmbedBuilder()
      .setColor(0xffdb4d)
      .setAuthor({ name: 'Giga Bracket · Битва всего на свете' })
      .setTimestamp();

    if (data.mode === 'room_invite') {
      const code = sanitizeBracketRoomCode(data.roomCode) ?? data.roomCode.toUpperCase();
      const roomUrl = isSafeHttpUrl(baseUrl) ? `${baseUrl}/bracket?room=${encodeURIComponent(code)}` : undefined;
      const cleanTitle = truncateText(sanitizeDiscordText(data.title), 100);

      embed
        .setTitle(`Живое голосование · ${cleanTitle}`)
        .setDescription(
          [
            `Залетай в комнату \`${code}\` и голосуй за фаворитов в прямом эфире!`,
            roomUrl ? `\n[Открыть комнату Giga Bracket](${roomUrl})` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        )
        .addFields(
          { name: 'Код комнаты', value: `\`${code}\``, inline: true },
          ...(data.size ? [{ name: 'Сетка', value: `${data.size} участников`, inline: true }] : []),
          ...(data.playersCount ? [{ name: 'В комнате', value: `${data.playersCount} уч.`, inline: true }] : []),
        )
        .setFooter({ text: 'Giga Bracket · Live Room' });

      if (roomUrl) embed.setURL(roomUrl);
    } else {
      const cleanTitle = truncateText(sanitizeDiscordText(data.title), 100);
      const cleanChamp = truncateText(sanitizeDiscordText(data.championName), 100);
      const cleanSub = data.championSubtitle ? truncateText(sanitizeDiscordText(data.championSubtitle), 100) : '';
      const cleanRunner = data.runnerUpName ? truncateText(sanitizeDiscordText(data.runnerUpName), 100) : '';
      const cleanSemis = (data.semifinalists ?? [])
        .map((s) => truncateText(sanitizeDiscordText(s), 60))
        .filter(Boolean);

      const descLines = [
        `**Чемпион:** ${cleanChamp}${cleanSub ? ` — ${cleanSub}` : ''}`,
        bracketUrl ? `\n[Запустить свой турнир в Giga Bracket](${bracketUrl})` : '',
      ].filter(Boolean);

      embed
        .setTitle(`Итоги турнира · ${cleanTitle}`)
        .setDescription(descLines.join('\n'))
        .addFields(
          ...(cleanRunner ? [{ name: '2 место (Финалист)', value: cleanRunner, inline: true }] : []),
          ...(cleanSemis.length > 0 ? [{ name: 'Полуфиналисты', value: cleanSemis.join(' / '), inline: true }] : []),
          ...(data.totalMatches ? [{ name: 'Всего матчей', value: String(data.totalMatches), inline: true }] : []),
        )
        .setFooter({ text: 'Giga Bracket · Champion Podium' });

      if (bracketUrl) embed.setURL(bracketUrl);
      if (isSafeHttpUrl(data.championImageUrl)) {
        embed.setThumbnail(data.championImageUrl);
      }
    }

    try {
      await channel.send({
        embeds: [embed],
        allowedMentions: { parse: [] },
      });
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        channelId: channel.id,
        channelName: channel.name,
      });
    } catch (err) {
      options.logger?.warn({ err, channelId: channel.id }, 'Giga Bracket Discord share failed');
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Discord отклонил отправку сообщения в выбранный канал.',
      });
    }
  });
}
