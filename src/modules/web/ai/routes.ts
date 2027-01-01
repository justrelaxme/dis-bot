import type { Client } from 'discord.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Logger } from '../../../core/logger.js';
import type { PartyHubManager } from '../games/hub-core.js';
import { AI_WIDGET_CLIENT_SCRIPT, renderAiChatPage } from './ai-page.js';
import {
  getAiEngineStatus,
  getDefaultDiscordChannelId,
  listSendableDiscordChannels,
  runHeliumAssistantChat,
  sendDiscordRoomOrNote,
  type AiPersonaMode,
  type HeliumRateLimitBlocked,
  type HeliumRateLimitResult,
} from './helium-engine.js';

export interface RegisterAiAssistantOptions {
  hub: PartyHubManager;
  guildId: string;
  discordClient?: Client;
  publicBaseUrl?: string;
  logger?: Logger;
}

const CHAT_BODY_SCHEMA = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(4000),
      }),
    )
    .min(1)
    .max(30),
  mode: z.enum(['assistant', 'party', 'coder', 'editor']).optional(),
  channelId: z.string().trim().max(64).nullable().optional(),
  pageContext: z
    .object({
      currentPath: z.string().max(240).optional(),
      pageTitle: z.string().max(160).optional(),
    })
    .optional(),
});

const SEND_INVITE_BODY_SCHEMA = z.object({
  channelId: z.string().trim().max(64).nullable().optional(),
  title: z.string().trim().max(120).optional(),
  message: z.string().trim().min(1).max(400),
  url: z.string().trim().max(500).optional(),
  gameTitle: z.string().trim().max(80).optional(),
  roomId: z.string().trim().max(32).optional(),
});

const CHAT_RATE_LIMIT = 25;
const CHAT_RATE_WINDOW_MS = 60_000;
const DISCORD_RATE_LIMIT = 5;
const DISCORD_RATE_WINDOW_MS = 5 * 60_000;
const MAX_RATE_BUCKET_KEYS = 2_000;
const WIDGET_SCRIPT_TAG = '<script src="/assets/ai-widget.js" defer></script>';

class SlidingWindowLimiter {
  private readonly buckets = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  consume(key: string): HeliumRateLimitResult | HeliumRateLimitBlocked {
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

function isExcludedFromWidgetInjection(rawUrl: string): boolean {
  const path = (rawUrl.split('?')[0] ?? '').toLowerCase();
  if (path === '/ai' || path.startsWith('/ai/')) return true;
  if (path === '/search' || path.startsWith('/search/')) return true;
  if (path === '/games/geo' || path.startsWith('/games/geo/')) return true;
  if (path === '/bracket' || path.startsWith('/bracket/')) return true;
  if (path === '/comics' || path.startsWith('/comics/')) return true;
  if (path === '/razryv' || path.startsWith('/razryv/')) return true;
  if (path === '/curio' || path.startsWith('/curio/')) return true;
  if (path === '/studio/craft' || path.startsWith('/studio/craft/')) return true;
  if (path.startsWith('/games/arena/')) return true;
  if (path.startsWith('/api/')) return true;
  if (path.startsWith('/assets/')) return true;
  return false;
}

export function registerAiAssistantRoutes(server: FastifyInstance, options: RegisterAiAssistantOptions): void {
  const chatLimiter = new SlidingWindowLimiter(CHAT_RATE_LIMIT, CHAT_RATE_WINDOW_MS);
  const discordLimiter = new SlidingWindowLimiter(DISCORD_RATE_LIMIT, DISCORD_RATE_WINDOW_MS);

  server.get('/ai', async (_request, reply) => {
    const html = renderAiChatPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(html);
  });

  server.get('/assets/ai-widget.js', async (_request, reply) => {
    return reply
      .header('cache-control', 'public, max-age=300')
      .type('application/javascript; charset=utf-8')
      .send(AI_WIDGET_CLIENT_SCRIPT);
  });

  server.get('/api/ai/status', async (_request, reply) => {
    const status = getAiEngineStatus({
      ...(options.discordClient ? { discordClient: options.discordClient } : {}),
    });
    return reply.header('cache-control', 'no-store').send(status);
  });

  server.get('/api/ai/discord-channels', async (_request, reply) => {
    const channels = await listSendableDiscordChannels(options.discordClient, options.guildId);
    return reply.header('cache-control', 'no-store').send({
      channels,
      connected: Boolean(options.discordClient?.isReady()),
      defaultChannelId: getDefaultDiscordChannelId(),
    });
  });

  server.post('/api/ai/chat', async (request, reply) => {
    const ip = getClientIp(request);
    const rate = chatLimiter.consume(ip);
    if (!rate.ok) {
      return reply
        .code(429)
        .header('cache-control', 'no-store')
        .send({
          ok: false,
          error: `Слишком много запросов к Giga AI — подожди ${rate.retryAfterSec} сек.`,
          retryAfterSec: rate.retryAfterSec,
        });
    }

    const parsed = CHAT_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректный формат сообщения для Giga AI.',
      });
    }

    const { messages, mode, channelId, pageContext } = parsed.data;
    const persona: AiPersonaMode = mode ?? 'assistant';
    const requestOrigin = getRequestOrigin(request);

    const result = await runHeliumAssistantChat(messages, persona, pageContext, {
      hub: options.hub,
      guildId: options.guildId,
      ...(options.discordClient ? { discordClient: options.discordClient } : {}),
      ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
      ...(requestOrigin ? { requestOrigin } : {}),
      ...(options.logger ? { logger: options.logger } : {}),
      selectedChannelId: channelId ?? null,
      checkDiscordRateLimit: () => discordLimiter.consume(ip),
    });

    return reply.header('cache-control', 'no-store').send({
      ok: true,
      reply: result.reply,
      actions: result.actions,
      provider: result.provider,
      model: result.model,
    });
  });

  server.post('/api/ai/send-invite', async (request, reply) => {
    const ip = getClientIp(request);
    const parsed = SEND_INVITE_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Некорректные данные для отправки в Discord.',
      });
    }

    const data = parsed.data;
    const res = await sendDiscordRoomOrNote({
      ...(options.discordClient ? { discordClient: options.discordClient } : {}),
      guildId: options.guildId,
      ...(data.channelId ? { channelId: data.channelId } : {}),
      ...(data.title ? { title: data.title } : {}),
      message: data.message,
      ...(data.url ? { url: data.url } : {}),
      ...(data.gameTitle ? { gameTitle: data.gameTitle } : {}),
      ...(data.roomId ? { roomId: data.roomId } : {}),
      checkDiscordRateLimit: () => discordLimiter.consume(ip),
      ...(options.logger ? { logger: options.logger } : {}),
    });

    const statusCode = res.ok ? 200 : res.error?.includes('Слишком частая') ? 429 : 400;
    return reply.code(statusCode).header('cache-control', 'no-store').send({
      ok: res.ok,
      channelId: res.channelId,
      channelName: res.channelName,
      ...(res.error ? { error: res.error } : {}),
    });
  });

  server.addHook('onSend', async (request, reply, payload) => {
    if (typeof payload !== 'string') return payload;
    if (reply.statusCode >= 400) return payload;
    const ct = String(reply.getHeader('content-type') ?? '').toLowerCase();
    if (!ct.includes('text/html')) return payload;
    if (isExcludedFromWidgetInjection(request.url)) return payload;
    if (payload.includes('/assets/ai-widget.js')) return payload;

    const lower = payload.toLowerCase();
    const closeIdx = lower.lastIndexOf('</body>');
    if (closeIdx === -1) return payload;

    reply.removeHeader('content-length');
    return `${payload.slice(0, closeIdx)}${WIDGET_SCRIPT_TAG}${payload.slice(closeIdx)}`;
  });
}
