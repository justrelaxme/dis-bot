import { ChannelType, EmbedBuilder, PermissionFlagsBits, type Client } from 'discord.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Logger } from '../../../core/logger.js';
import {
  getDefaultDiscordChannelId,
  listSendableDiscordChannels,
  type DiscordChannelInfo,
} from '../ai/helium-engine.js';
import {
  GEO_REGION_LABELS,
  fetchGeoProxyImage,
  geoRoomManager,
  sanitizeGeoRoomCode,
  type GeoPublicRoomState,
  type GeoRegionId,
  type GeoRoundSec,
  type GeoSseSubscriber,
} from './geo-engine.js';
import { renderGeoDuelPage } from './geo-page.js';

export interface RegisterGeoDuelOptions {
  guildId: string;
  discordClient?: Client | undefined;
  publicBaseUrl?: string | undefined;
  logger?: Logger | undefined;
}

const SHARE_RATE_LIMIT = 5;
const SHARE_RATE_WINDOW_MS = 5 * 60_000;
const ROOM_CREATE_RATE_LIMIT = 20;
const ROOM_CREATE_RATE_WINDOW_MS = 60_000;
const MAX_RATE_BUCKET_KEYS = 2_000;
const SSE_HEARTBEAT_MS = 15_000;
const SNOWFLAKE_RE = /^\d{15,22}$/;
const GENERAL_CHANNEL_RE = /^(?:general|основн|чат|chat|игр|games?|бот|bot|пати|party|флуд|flood|лобби|lobby)/i;

const REGION_ENUM = z.enum(['world', 'cis', 'europe', 'asia', 'capitals']);
const MODE_ENUM = z.enum(['solo', 'duel']);
const ROUND_SEC_SCHEMA = z.union([z.literal(45), z.literal(60), z.literal(90)]);

const CREATE_ROOM_SCHEMA = z.object({
  playerName: z.string().trim().min(1).max(32).default('Исследователь'),
  mode: MODE_ENUM.default('solo'),
  region: REGION_ENUM.default('world'),
  roundSec: ROUND_SEC_SCHEMA.default(60),
});

const JOIN_ROOM_SCHEMA = z.object({
  playerName: z.string().trim().min(1).max(32).default('Игрок'),
  playerId: z.string().trim().min(1).max(48).optional(),
});

const PLAYER_ACTION_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
});

const GUESS_BODY_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});

const RESTART_BODY_SCHEMA = z.object({
  playerId: z.string().trim().min(1).max(48),
  region: REGION_ENUM.optional(),
  roundSec: ROUND_SEC_SCHEMA.optional(),
});

const SHARE_DISCORD_SCHEMA = z.object({
  kind: z.enum(['invite', 'result']).default('result'),
  roomCode: z.string().trim().min(1).max(16),
  channelId: z.string().trim().max(64).nullable().optional(),
  playerName: z.string().trim().max(32).optional(),
  mode: MODE_ENUM.optional(),
  region: REGION_ENUM.optional(),
  totalScore: z.number().int().min(0).max(100_000).optional(),
  bestDistKm: z.number().finite().min(0).max(25_000).nullable().optional(),
});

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
    typeof rawProto === 'string' && /^https?$/i.test(rawProto.split(',')[0]?.trim() ?? '')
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

function formatDistanceRu(km: number | null | undefined): string {
  if (km === null || km === undefined || !Number.isFinite(km) || km < 0) return '—';
  if (km < 1) return `${Math.round(km * 1000)} м`;
  if (km < 20) return `${km.toFixed(1).replace('.', ',')} км`;
  return `${Math.round(km).toLocaleString('ru-RU')} км`;
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function registerGeoDuelRoutes(server: FastifyInstance, options: RegisterGeoDuelOptions): void {
  const shareLimiter = new SlidingWindowLimiter(SHARE_RATE_LIMIT, SHARE_RATE_WINDOW_MS);
  const createLimiter = new SlidingWindowLimiter(ROOM_CREATE_RATE_LIMIT, ROOM_CREATE_RATE_WINDOW_MS);
  const activeSseCleanups = new Set<() => void>();

  server.addHook('onClose', async () => {
    for (const cleanup of Array.from(activeSseCleanups)) {
      cleanup();
    }
    activeSseCleanups.clear();
  });

  server.get<{ Querystring: { room?: string } }>('/games/geo', async (request, reply) => {
    const initialRoom = sanitizeGeoRoomCode(request.query.room) ?? '';
    const html = renderGeoDuelPage({
      publicBaseUrl: options.publicBaseUrl ?? null,
      initialRoom,
    });
    return reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(html);
  });

  server.get<{ Params: { token: string } }>('/api/geo/img/:token', async (request, reply) => {
    const token = (request.params.token ?? '').trim().toLowerCase();
    const img = await fetchGeoProxyImage(token);
    if (!img) {
      return reply.code(404).header('cache-control', 'no-store').send({ ok: false, error: 'Image not found' });
    }
    return reply
      .header('cache-control', 'public, max-age=1800')
      .header('x-content-type-options', 'nosniff')
      .header('etag', img.etag)
      .type(img.contentType)
      .send(img.buffer);
  });

  server.get('/api/geo/discord-channels', async (_request, reply) => {
    const channels = await listSendableDiscordChannels(options.discordClient, options.guildId);
    return reply.header('cache-control', 'no-store').send({
      channels,
      connected: Boolean(options.discordClient?.isReady()),
      defaultChannelId: getDefaultDiscordChannelId(),
    });
  });

  server.post('/api/geo/rooms', async (request, reply) => {
    const ip = getClientIp(request);
    const rate = createLimiter.consume(ip);
    if (!rate.ok) {
      return reply.code(429).header('cache-control', 'no-store').send({
        ok: false,
        error: `Слишком много новых комнат — подожди ${rate.retryAfterSec} сек.`,
      });
    }

    const parsed = CREATE_ROOM_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные параметры создания комнаты.',
      });
    }

    try {
      const result = await geoRoomManager.createRoom({
        playerName: parsed.data.playerName,
        mode: parsed.data.mode,
        region: parsed.data.region,
        roundSec: parsed.data.roundSec,
      });
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        roomCode: result.roomCode,
        playerId: result.playerId,
        state: result.state,
      });
    } catch (err) {
      options.logger?.warn({ err }, 'Giga GeoDuel room creation failed');
      return reply.code(503).header('cache-control', 'no-store').send({
        ok: false,
        error: errorMessage(err, 'Не удалось подготовить раунд. Попробуй снова.'),
      });
    }
  });

  server.post<{ Params: { code: string } }>('/api/geo/rooms/:code/join', async (request, reply) => {
    const parsed = JOIN_ROOM_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Укажи корректный никнейм для входа.',
      });
    }

    try {
      const result = geoRoomManager.joinRoom(
        request.params.code,
        parsed.data.playerName,
        parsed.data.playerId,
      );
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        roomCode: result.roomCode,
        playerId: result.playerId,
        state: result.state,
      });
    } catch (err) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: errorMessage(err, 'Не удалось войти в комнату.'),
      });
    }
  });

  server.get<{ Params: { code: string }; Querystring: { playerId?: string } }>(
    '/api/geo/rooms/:code/events',
    async (request, reply) => {
      const code = sanitizeGeoRoomCode(request.params.code);
      if (!code || !geoRoomManager.hasRoom(code)) {
        return reply.code(404).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Комната не найдена.',
        });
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
      let unsubscribe: (() => void) | null = null;

      const cleanup = (): void => {
        if (closed) return;
        closed = true;
        if (heartbeat) {
          clearInterval(heartbeat);
          heartbeat = null;
        }
        if (unsubscribe) {
          unsubscribe();
          unsubscribe = null;
        }
        activeSseCleanups.delete(cleanup);
        if (!raw.writableEnded && !raw.destroyed) {
          try {
            raw.end();
          } catch {
            // Socket already closed
          }
        }
      };

      const writeChunk = (chunk: string): void => {
        if (closed || raw.writableEnded || raw.destroyed) {
          cleanup();
          return;
        }
        try {
          raw.write(chunk);
        } catch {
          cleanup();
        }
      };

      const subscriber: GeoSseSubscriber = {
        playerId,
        send(state: GeoPublicRoomState): void {
          writeChunk(`event: state\ndata: ${JSON.stringify(state)}\n\n`);
        },
        close(): void {
          cleanup();
        },
      };

      activeSseCleanups.add(cleanup);
      request.raw.on('close', cleanup);
      request.raw.on('error', cleanup);

      unsubscribe = geoRoomManager.subscribeGeoRoom(code, subscriber);

      heartbeat = setInterval(() => {
        writeChunk(': ping\n\n');
      }, SSE_HEARTBEAT_MS);
      heartbeat.unref?.();
    },
  );

  server.post<{ Params: { code: string } }>('/api/geo/rooms/:code/start', async (request, reply) => {
    const parsed = PLAYER_ACTION_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректный запрос старта.',
      });
    }

    try {
      const state = await geoRoomManager.startGame(request.params.code, parsed.data.playerId);
      return reply.header('cache-control', 'no-store').send({ ok: true, state });
    } catch (err) {
      options.logger?.warn({ err, code: request.params.code }, 'Giga GeoDuel start failed');
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: errorMessage(err, 'Не удалось запустить матч.'),
      });
    }
  });

  server.post<{ Params: { code: string } }>('/api/geo/rooms/:code/guess', async (request, reply) => {
    const parsed = GUESS_BODY_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные координаты метки.',
      });
    }

    try {
      const state = geoRoomManager.submitGuess(
        request.params.code,
        parsed.data.playerId,
        parsed.data.lat,
        parsed.data.lng,
      );
      return reply.header('cache-control', 'no-store').send({ ok: true, state });
    } catch (err) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: errorMessage(err, 'Не удалось принять метку.'),
      });
    }
  });

  server.post<{ Params: { code: string } }>('/api/geo/rooms/:code/next', async (request, reply) => {
    const parsed = PLAYER_ACTION_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректный запрос перехода.',
      });
    }

    try {
      const state = await geoRoomManager.nextRound(request.params.code, parsed.data.playerId);
      return reply.header('cache-control', 'no-store').send({ ok: true, state });
    } catch (err) {
      options.logger?.warn({ err, code: request.params.code }, 'Giga GeoDuel next round failed');
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: errorMessage(err, 'Не удалось загрузить следующий раунд.'),
      });
    }
  });

  server.post<{ Params: { code: string } }>('/api/geo/rooms/:code/restart', async (request, reply) => {
    const parsed = RESTART_BODY_SCHEMA.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректный запрос перезапуска.',
      });
    }

    try {
      const opts: { region?: GeoRegionId | undefined; roundSec?: GeoRoundSec | undefined } = {};
      if (parsed.data.region) opts.region = parsed.data.region;
      if (parsed.data.roundSec) opts.roundSec = parsed.data.roundSec;
      const state = await geoRoomManager.restartRoom(request.params.code, parsed.data.playerId, opts);
      return reply.header('cache-control', 'no-store').send({ ok: true, state });
    } catch (err) {
      options.logger?.warn({ err, code: request.params.code }, 'Giga GeoDuel restart failed');
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: errorMessage(err, 'Не удалось перезапустить комнату.'),
      });
    }
  });

  server.post('/api/geo/share-discord', async (request, reply) => {
    const ip = getClientIp(request);
    const rate = shareLimiter.consume(ip);
    if (!rate.ok) {
      return reply.code(429).header('cache-control', 'no-store').send({
        ok: false,
        error: `Слишком частая отправка в Discord — подожди ${rate.retryAfterSec} сек.`,
        retryAfterSec: rate.retryAfterSec,
      });
    }

    const parsed = SHARE_DISCORD_SCHEMA.safeParse(request.body ?? {});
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
          error: 'Нет доступных текстовых каналов, куда бот может отправлять сообщения.',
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

    const roomCode = sanitizeGeoRoomCode(data.roomCode) ?? data.roomCode.toUpperCase();
    const roomState = geoRoomManager.getRoomState(roomCode);
    const baseUrl = (options.publicBaseUrl || getRequestOrigin(request) || '').trim().replace(/\/+$/u, '');
    const roomUrl = isSafeHttpUrl(baseUrl) ? `${baseUrl}/games/geo?room=${encodeURIComponent(roomCode)}` : null;
    const playUrl = isSafeHttpUrl(baseUrl) ? `${baseUrl}/games/geo` : null;

    const regionId: GeoRegionId = roomState?.region ?? data.region ?? 'world';
    const regionLabel = GEO_REGION_LABELS[regionId];
    const mode = roomState?.mode ?? data.mode ?? 'solo';
    const safePlayerName = sanitizeDiscordText(data.playerName || roomState?.players[0]?.name || 'Игрок').slice(0, 32);

    const embed = new EmbedBuilder().setTimestamp().setFooter({ text: 'Giga GeoDuel · Free World Geography Game' });

    if (data.kind === 'invite') {
      const playersCount = roomState ? roomState.players.length : 1;
      const roundSec = roomState ? roomState.roundSec : 60;
      embed
        .setColor(0x38bdf8)
        .setAuthor({ name: 'Giga GeoDuel · Приглашение в дуэль' })
        .setTitle(`Комната ${roomCode} · Battle Royale 6 000 HP`)
        .setDescription(
          `${safePlayerName} зовёт в GeoDuel! Угадывай реальные города по уличным фото и выбивай соперников по HP.` +
            (roomUrl ? `\n\n[Войти в комнату ${roomCode}](${roomUrl})` : ''),
        )
        .addFields(
          { name: 'Код комнаты', value: `\`${roomCode}\``, inline: true },
          { name: 'Регион', value: regionLabel, inline: true },
          { name: 'Участники / Таймер', value: `${playersCount} игр. · ${roundSec}с`, inline: true },
        );
      if (roomUrl) embed.setURL(roomUrl);
    } else if (mode === 'duel' && roomState) {
      const sorted = [...roomState.players].sort((a, b) => {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (a.hp !== b.hp) return b.hp - a.hp;
        return b.score - a.score;
      });
      const winner = sorted[0];
      const bestDist = sorted.reduce<number | null>((best, p) => {
        if (p.bestDistKm === null) return best;
        return best === null || p.bestDistKm < best ? p.bestDistKm : best;
      }, null);
      const leaderboardLines = sorted
        .slice(0, 6)
        .map(
          (p, idx) =>
            `\`#${idx + 1}\` **${sanitizeDiscordText(p.name)}** — ${p.eliminated ? 'KO' : `${p.hp.toLocaleString('ru-RU')} HP`} · ${p.score.toLocaleString('ru-RU')} pts`,
        )
        .join('\n');

      embed
        .setColor(0xffdb4d)
        .setAuthor({ name: 'Giga GeoDuel · Итоги дуэли' })
        .setTitle(`Победитель: ${sanitizeDiscordText(winner?.name ?? safePlayerName)}`)
        .setDescription(leaderboardLines || 'Дуэль завершена.')
        .addFields(
          { name: 'Регион', value: regionLabel, inline: true },
          { name: 'Раундов', value: String(roomState.roundHistory.length), inline: true },
          { name: 'Лучшая метка', value: formatDistanceRu(bestDist), inline: true },
        );
      if (playUrl) embed.setURL(playUrl);
    } else {
      const targetPlayer = roomState?.players[0];
      const totalScore = targetPlayer?.score ?? data.totalScore ?? 0;
      const maxScore = (roomState?.maxRounds ?? 5) * 5000;
      const bestDist = targetPlayer ? targetPlayer.bestDistKm : (data.bestDistKm ?? null);
      const roundsLines = roomState
        ? roomState.roundHistory
            .map((r) => {
              const g = r.guesses[0];
              return `\`#${r.roundNumber}\` **${r.city}**, ${r.country} — ${formatDistanceRu(g?.guessed ? g.distKm : null)} (**${(g?.points ?? 0).toLocaleString('ru-RU')}** pts)`;
            })
            .join('\n')
        : '';

      embed
        .setColor(0xffdb4d)
        .setAuthor({ name: 'Giga GeoDuel · Результат Соло' })
        .setTitle(`${safePlayerName} набрал ${totalScore.toLocaleString('ru-RU')} / ${maxScore.toLocaleString('ru-RU')} pts`)
        .setDescription(roundsLines || 'Забег завершён.')
        .addFields(
          { name: 'Регион', value: regionLabel, inline: true },
          { name: 'Лучшая метка', value: formatDistanceRu(bestDist), inline: true },
          { name: 'Счёт', value: `${totalScore.toLocaleString('ru-RU')} pts`, inline: true },
        );
      if (playUrl) embed.setURL(playUrl);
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
      options.logger?.warn({ err, channelId: channel.id }, 'Giga GeoDuel Discord share failed');
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Discord отклонил отправку сообщения в выбранный канал.',
      });
    }
  });
}
