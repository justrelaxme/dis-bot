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
  getAiEngineStatus,
  getDefaultDiscordChannelId,
  listSendableDiscordChannels,
  type DiscordChannelInfo,
} from '../ai/helium-engine.js';
import {
  fetchSearchSuggestions,
  runGigaGamingSearch,
  type GamingSearchGameId,
  type GamingSearchMode,
} from './gaming-search-engine.js';
import { renderGigaSearchPage } from './search-page.js';

export interface RegisterGigaSearchOptions {
  guildId: string;
  discordClient?: Client;
  publicBaseUrl?: string;
  logger?: Logger;
}

const VALID_GAMES: ReadonlySet<string> = new Set([
  'auto',
  'dota2',
  'deadlock',
  'cs2',
  'valorant',
  'genshin',
  'tarkov',
  'minecraft',
  'poe2',
]);

const VALID_MODES: ReadonlySet<string> = new Set([
  'build',
  'patch',
  'guide',
  'deals',
  'fps',
  'web',
]);

const DEFAULT_VISION_QUERY =
  'Разбери этот игровой скриншот: что на нём, какие ошибки или советы по билду/ситуации?';

const SEARCH_RATE_LIMIT = 20;
const SEARCH_RATE_WINDOW_MS = 60_000;
const SHARE_RATE_LIMIT = 5;
const SHARE_RATE_WINDOW_MS = 5 * 60_000;
const MAX_RATE_BUCKET_KEYS = 2_000;
const SEARCH_BODY_LIMIT_BYTES = 7 * 1024 * 1024;
const SNOWFLAKE_RE = /^\d{15,22}$/;
const GENERAL_CHANNEL_RE = /^(?:general|основн|чат|chat|игр|games?|бот|bot|пати|party|флуд|flood|лобби|lobby)/i;

const SEARCH_QUERY_BODY_SCHEMA = z
  .object({
    query: z.string().trim().max(1000).optional(),
    mode: z.enum(['build', 'patch', 'guide', 'deals', 'fps', 'web']).optional(),
    game: z
      .enum(['auto', 'dota2', 'deadlock', 'cs2', 'valorant', 'genshin', 'tarkov', 'minecraft', 'poe2'])
      .optional(),
    history: z
      .array(
        z.object({
          query: z.string().trim().min(1).max(400),
          answerSummary: z.string().trim().min(1).max(1200),
        }),
      )
      .max(8)
      .optional(),
    imageBase64: z.string().max(6_000_000).optional(),
    imageMime: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']).optional(),
  })
  .refine(
    (data) => Boolean(data.query && data.query.length >= 1) || Boolean(data.imageBase64 && data.imageBase64.trim().length > 0),
    { message: 'Нужен поисковый запрос или скриншот.' },
  );

const SHARE_DISCORD_BODY_SCHEMA = z.object({
  channelId: z.string().trim().max(64).nullable().optional(),
  query: z.string().trim().min(1).max(1000),
  answer: z.string().trim().min(1).max(16_000),
  detectedGameLabel: z.string().trim().max(80).nullable().optional(),
  steamOnline: z.union([z.number().int().nonnegative(), z.string().trim().max(40)]).nullable().optional(),
  priceText: z.string().trim().max(80).nullable().optional(),
  sources: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        url: z.string().trim().min(1).max(600),
      }),
    )
    .max(10)
    .optional(),
  mode: z.enum(['build', 'patch', 'guide', 'deals', 'fps', 'web']).optional(),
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
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

export function registerGigaSearchRoutes(server: FastifyInstance, options: RegisterGigaSearchOptions): void {
  const searchLimiter = new SlidingWindowLimiter(SEARCH_RATE_LIMIT, SEARCH_RATE_WINDOW_MS);
  const shareLimiter = new SlidingWindowLimiter(SHARE_RATE_LIMIT, SHARE_RATE_WINDOW_MS);

  server.get<{ Querystring: { q?: string; game?: string; mode?: string } }>('/search', async (request, reply) => {
    const rawQ = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 300) : '';
    const rawGame = typeof request.query.game === 'string' ? request.query.game.trim() : '';
    const rawMode = typeof request.query.mode === 'string' ? request.query.mode.trim() : '';

    const initialGame: GamingSearchGameId = VALID_GAMES.has(rawGame) ? (rawGame as GamingSearchGameId) : 'auto';
    const initialMode: GamingSearchMode = VALID_MODES.has(rawMode) ? (rawMode as GamingSearchMode) : 'build';

    const html = renderGigaSearchPage({
      publicBaseUrl: options.publicBaseUrl ?? null,
      initialQuery: rawQ,
      initialGame,
      initialMode,
    });
    return reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(html);
  });

  server.get('/api/search/status', async (_request, reply) => {
    const status = getAiEngineStatus({
      ...(options.discordClient ? { discordClient: options.discordClient } : {}),
    });
    return reply.header('cache-control', 'no-store').send(status);
  });

  server.get('/api/search/discord-channels', async (_request, reply) => {
    const channels = await listSendableDiscordChannels(options.discordClient, options.guildId);
    return reply.header('cache-control', 'no-store').send({
      channels,
      connected: Boolean(options.discordClient?.isReady()),
      defaultChannelId: getDefaultDiscordChannelId(),
    });
  });

  server.get<{ Querystring: { q?: string } }>('/api/search/suggest', async (request, reply) => {
    const query = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 160) : '';
    const suggestions = await fetchSearchSuggestions(query);
    return reply.header('cache-control', 'no-store').send({ query, suggestions });
  });

  server.post(
    '/api/search/query',
    { bodyLimit: SEARCH_BODY_LIMIT_BYTES },
    async (request, reply) => {
      const ip = getClientIp(request);
      const rate = searchLimiter.consume(ip);
      if (!rate.ok) {
        return reply
          .code(429)
          .header('cache-control', 'no-store')
          .send({
            ok: false,
            error: `Слишком много поисковых запросов — подожди ${rate.retryAfterSec} сек.`,
            retryAfterSec: rate.retryAfterSec,
          });
      }

      const parsed = SEARCH_QUERY_BODY_SCHEMA.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Некорректный формат запроса для Giga Search.',
        });
      }

      const data = parsed.data;
      const effectiveQuery =
        data.query && data.query.length > 0 ? data.query : DEFAULT_VISION_QUERY;

      try {
        const result = await runGigaGamingSearch({
          query: effectiveQuery,
          ...(data.mode ? { mode: data.mode } : {}),
          ...(data.game ? { game: data.game } : {}),
          ...(data.history ? { history: data.history } : {}),
          ...(data.imageBase64 ? { imageBase64: data.imageBase64 } : {}),
          ...(data.imageMime ? { imageMime: data.imageMime } : {}),
        });
        return reply.header('cache-control', 'no-store').send({ ok: true, ...result });
      } catch (err) {
        options.logger?.warn({ err, query: effectiveQuery }, 'Giga Search API query failed');
        return reply.code(500).header('cache-control', 'no-store').send({
          ok: false,
          error: 'Ошибка поискового движка Giga Search — попробуй повторить запрос.',
        });
      }
    },
  );

  server.post('/api/search/share-discord', async (request, reply) => {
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
        error: 'Некорректные данные для отправки результата в Discord.',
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
      if (envDefaultId) {
        chosenInfo = sendableList.find((c) => c.id === envDefaultId);
      }
      if (!chosenInfo) {
        chosenInfo = sendableList.find((c) => GENERAL_CHANNEL_RE.test(c.name));
      }
      if (!chosenInfo) {
        chosenInfo = sendableList[0];
      }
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

    const cleanQuery = truncateText(sanitizeDiscordText(data.query), 220);
    const cleanAnswer = truncateText(sanitizeDiscordText(data.answer), 1600);
    const accentColor =
      data.mode === 'patch' || data.mode === 'fps' || data.mode === 'web' ? 0x38bdf8 : 0xf0c674;

    const embed = new EmbedBuilder()
      .setColor(accentColor)
      .setAuthor({ name: 'Giga Search · Gaming Edition' })
      .setTitle(truncateText(`Giga Search · ${cleanQuery}`, 256))
      .setDescription(cleanAnswer || 'Результат поиска.')
      .setFooter({ text: 'Giga Search · Gaming Edition' })
      .setTimestamp();

    const baseUrl = (options.publicBaseUrl || getRequestOrigin(request) || '').trim().replace(/\/+$/u, '');
    if (isSafeHttpUrl(baseUrl)) {
      const qs = new URLSearchParams({
        q: data.query,
        ...(data.mode ? { mode: data.mode } : {}),
      }).toString();
      const targetUrl = `${baseUrl}/search?${qs}`;
      if (targetUrl.length <= 512) {
        embed.setURL(targetUrl);
      }
    }

    if (data.detectedGameLabel) {
      embed.addFields({ name: 'Игра', value: truncateText(data.detectedGameLabel, 80), inline: true });
    }
    if (data.steamOnline !== undefined && data.steamOnline !== null && String(data.steamOnline).trim() !== '') {
      const onlineText =
        typeof data.steamOnline === 'number'
          ? `${data.steamOnline.toLocaleString('ru-RU')} игроков`
          : truncateText(data.steamOnline, 40);
      embed.addFields({ name: 'Steam Онлайн', value: onlineText, inline: true });
    }
    if (data.priceText) {
      embed.addFields({ name: 'Цена', value: truncateText(data.priceText, 80), inline: true });
    }

    const validSources = (data.sources ?? []).filter((s) => isSafeHttpUrl(s.url)).slice(0, 5);
    if (validSources.length > 0) {
      const lines = validSources.map(
        (s, i) => `\`[${i + 1}]\` [${truncateText(s.title.replace(/[[\]]/g, ''), 72)}](${s.url})`,
      );
      embed.addFields({
        name: 'Источники',
        value: truncateText(lines.join('\n'), 1000),
        inline: false,
      });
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
      options.logger?.warn({ err, channelId: channel.id }, 'Giga Search Discord share failed');
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Discord отклонил отправку сообщения в выбранный канал.',
      });
    }
  });
}
