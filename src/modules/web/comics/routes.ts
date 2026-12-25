import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Client } from 'discord.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Logger } from '../../../core/logger.js';
import {
  getDefaultDiscordChannelId,
  listSendableDiscordChannels,
} from '../ai/helium-engine.js';
import {
  COMIC_SCENE_PLATES,
  fetchDiscordAvatarProxy,
  generateComicScript,
  getCachedComicArt,
  listDiscordComicMembers,
  shareComicToDiscord,
  type ComicCastMember,
} from './comics-engine.js';
import { renderComicsPage } from './comics-page.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const PLATE_FILENAME_RE = /^[a-z0-9_]+\.jpg$/;
const ART_TOKEN_RE = /^[0-9a-f]{12}$/;
const ALLOWED_PLATE_FILES: ReadonlySet<string> = new Set(
  COMIC_SCENE_PLATES.map((plate) => `${plate}.jpg`),
);
const mangaPlateMemoryCache = new Map<string, Buffer>();

async function loadMangaPlateBuffer(plateFile: string): Promise<Buffer | null> {
  if (!PLATE_FILENAME_RE.test(plateFile) || !ALLOWED_PLATE_FILES.has(plateFile)) {
    return null;
  }

  const cached = mangaPlateMemoryCache.get(plateFile);
  if (cached) return cached;

  const baseDirs = [
    path.resolve(process.cwd(), 'assets', 'comics'),
    path.resolve(MODULE_DIR, '../../../../assets/comics'),
    path.resolve(MODULE_DIR, '../../../../../assets/comics'),
  ];

  for (const baseDir of baseDirs) {
    const candidate = path.resolve(baseDir, plateFile);
    if (!candidate.startsWith(baseDir + path.sep)) continue;
    try {
      const buf = await readFile(candidate);
      if (buf.byteLength > 0) {
        mangaPlateMemoryCache.set(plateFile, buf);
        return buf;
      }
    } catch {
      // try next base directory
    }
  }

  return null;
}

export interface RegisterComicsOptions {
  guildId: string;
  discordClient?: Client;
  publicBaseUrl?: string;
  logger?: Logger;
}

const GENERATE_RATE_LIMIT = 15;
const GENERATE_RATE_WINDOW_MS = 60_000;
const SHARE_RATE_LIMIT = 5;
const SHARE_RATE_WINDOW_MS = 5 * 60_000;
const MAX_RATE_BUCKET_KEYS = 2_000;
const SHARE_BODY_LIMIT_BYTES = 8_000_000;

const GENERATE_BODY_SCHEMA = z.object({
  story: z.string().trim().min(3).max(600),
  style: z.enum(['manga', 'noir', 'cyberpunk', 'classic']),
  tone: z.enum(['meme', 'epic', 'noir_drama', 'absurd']),
  cast: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(64),
        name: z.string().trim().min(1).max(28),
        avatarUrl: z.string().trim().max(600).optional(),
        accentColor: z.string().trim().max(24).optional(),
      }),
    )
    .min(1)
    .max(4),
});

const SHARE_DISCORD_BODY_SCHEMA = z.object({
  channelId: z.string().trim().max(64).nullable().optional(),
  title: z.string().trim().min(1).max(100),
  subtitle: z.string().trim().max(140).optional(),
  style: z.enum(['manga', 'noir', 'cyberpunk', 'classic']).optional(),
  pngBase64: z.string().min(64).max(8_400_000),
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

export function registerComicsRoutes(server: FastifyInstance, options: RegisterComicsOptions): void {
  const generateLimiter = new SlidingWindowLimiter(GENERATE_RATE_LIMIT, GENERATE_RATE_WINDOW_MS);
  const shareLimiter = new SlidingWindowLimiter(SHARE_RATE_LIMIT, SHARE_RATE_WINDOW_MS);

  server.get('/comics', async (_request, reply) => {
    const html = renderComicsPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(html);
  });

  server.get<{ Params: { plate: string } }>('/assets/comics/:plate', async (request, reply) => {
    const plateFile = typeof request.params.plate === 'string' ? request.params.plate : '';
    const buffer = await loadMangaPlateBuffer(plateFile);
    if (!buffer) {
      return reply.code(404).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Manga plate not found.',
      });
    }
    return reply
      .header('cache-control', 'public, max-age=86400')
      .header('x-content-type-options', 'nosniff')
      .header('cross-origin-resource-policy', 'same-origin')
      .type('image/jpeg')
      .send(buffer);
  });

  server.get<{ Params: { token: string } }>('/api/comics/art/:token', async (request, reply) => {
    const token = typeof request.params.token === 'string' ? request.params.token : '';
    if (!ART_TOKEN_RE.test(token)) {
      return reply.code(404).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Изображение кадра не найдено.',
      });
    }
    const entry = getCachedComicArt(token);
    if (!entry) {
      return reply.code(404).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Изображение кадра не найдено или устарело.',
      });
    }
    return reply
      .header('cache-control', 'public, max-age=3600')
      .header('x-content-type-options', 'nosniff')
      .header('cross-origin-resource-policy', 'same-origin')
      .type(entry.contentType)
      .send(entry.buffer);
  });

  server.get('/api/comics/members', async (_request, reply) => {
    const result = await listDiscordComicMembers(options.discordClient, options.guildId);
    return reply.header('cache-control', 'no-store').send(result);
  });

  server.get<{ Querystring: { url?: string } }>('/api/comics/avatar', async (request, reply) => {
    const rawUrl = typeof request.query.url === 'string' ? request.query.url : '';
    const proxied = await fetchDiscordAvatarProxy(rawUrl);
    if (!proxied.ok) {
      return reply.code(proxied.statusCode).header('cache-control', 'no-store').send({
        ok: false,
        error: proxied.error,
      });
    }
    return reply
      .header('cache-control', 'public, max-age=3600')
      .header('x-content-type-options', 'nosniff')
      .type(proxied.contentType)
      .send(proxied.buffer);
  });

  server.get('/api/comics/discord-channels', async (_request, reply) => {
    const channels = await listSendableDiscordChannels(options.discordClient, options.guildId);
    return reply.header('cache-control', 'no-store').send({
      channels,
      connected: Boolean(options.discordClient?.isReady()),
      defaultChannelId: getDefaultDiscordChannelId(),
    });
  });

  server.post('/api/comics/generate', async (request, reply) => {
    const ip = getClientIp(request);
    const rate = generateLimiter.consume(ip);
    if (!rate.ok) {
      return reply
        .code(429)
        .header('cache-control', 'no-store')
        .send({
          ok: false,
          error: `Слишком частая генерация комиксов — подожди ${rate.retryAfterSec} сек.`,
          retryAfterSec: rate.retryAfterSec,
        });
    }

    const parsed = GENERATE_BODY_SCHEMA.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Проверь сюжет (от 3 до 600 символов), стиль, тон и состав актёров.',
      });
    }

    const data = parsed.data;
    const cast: ComicCastMember[] = data.cast.map((m) => {
      const item: ComicCastMember = {
        id: m.id,
        name: m.name,
        accentColor: m.accentColor ?? '#ffdb4d',
      };
      if (m.avatarUrl) item.avatarUrl = m.avatarUrl;
      return item;
    });

    try {
      const result = await generateComicScript({
        story: data.story,
        style: data.style,
        tone: data.tone,
        cast,
        ...(options.logger ? { logger: options.logger } : {}),
      });
      return reply.header('cache-control', 'no-store').send({ ok: true, ...result });
    } catch (err) {
      options.logger?.warn({ err }, 'Giga Comics generate failed');
      return reply.code(500).header('cache-control', 'no-store').send({
        ok: false,
        error: 'Ошибка генерации сценария комикса — попробуй ещё раз.',
      });
    }
  });

  server.post(
    '/api/comics/share-discord',
    { bodyLimit: SHARE_BODY_LIMIT_BYTES },
    async (request, reply) => {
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
          error: 'Некорректные данные PNG-комикса для отправки в Discord.',
        });
      }

      const data = parsed.data;
      const base = (options.publicBaseUrl || getRequestOrigin(request) || '').trim().replace(/\/+$/u, '');
      const publicUrl = base ? `${base}/comics` : undefined;

      const res = await shareComicToDiscord({
        ...(options.discordClient ? { discordClient: options.discordClient } : {}),
        guildId: options.guildId,
        ...(data.channelId ? { channelId: data.channelId } : {}),
        title: data.title,
        ...(data.subtitle ? { subtitle: data.subtitle } : {}),
        ...(data.style ? { style: data.style } : {}),
        pngBase64: data.pngBase64,
        ...(publicUrl ? { publicUrl } : {}),
        ...(options.logger ? { logger: options.logger } : {}),
      });

      if (!res.ok) {
        return reply.code(res.statusCode).header('cache-control', 'no-store').send({
          ok: false,
          error: res.error,
        });
      }

      return reply.header('cache-control', 'no-store').send({
        ok: true,
        channelId: res.channelId,
        channelName: res.channelName,
      });
    },
  );
}
