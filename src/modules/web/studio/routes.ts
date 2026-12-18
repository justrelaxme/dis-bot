import { lookup } from 'node:dns/promises';
import { accessSync, constants as fsConstants, createReadStream, mkdirSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { isAiTextMode, runFreeAiTextAssist } from './ai-client.js';
import {
  CRAFT_PRO_APPS_BY_ID,
  ensureCraftAppReady,
  getCraftAppStatus,
  isCraftProAppId,
  renderCraftProAppPage,
  resolveCraftAppFile,
} from './craft-host.js';
import { renderStudioHubPage } from './studio-shell.js';
import { renderStudioAudioPage } from './tool-audio.js';
import { renderStudioDocsPage, renderStudioDropPage } from './tool-docs.js';
import { renderStudioPhotoPage } from './tool-photo.js';
import { renderStudioRecordPage } from './tool-record.js';
import { renderStudioThumbPage } from './tool-thumb.js';
import { renderStudioToolkitPage } from './tool-toolkit.js';
import { renderStudioVideoPage } from './tool-video.js';

export interface RegisterStudioRoutesOptions {
  publicBaseUrl?: string | null;
  dataDir?: string;
}

const AI_TEXT_BODY = z.object({
  text: z.string().min(1).max(8000),
  mode: z.string().min(1).max(32),
});

const MAX_DROP_ROOMS = 100;
const MAX_PEERS_PER_ROOM = 16;
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000;
const ROOM_GC_INTERVAL_MS = 60 * 1000;
const SSE_HEARTBEAT_MS = 20_000;
const MAX_SIGNAL_PAYLOAD_BYTES = 64_000;

const ROOM_ID_RE = /^[A-Z0-9_-]{3,32}$/;
const PEER_ID_RE = /^[a-zA-Z0-9_-]{4,48}$/;

const DROP_EVENTS_QUERY = z.object({
  peerId: z.string().regex(PEER_ID_RE),
  name: z.string().max(48).optional(),
  device: z.string().max(24).optional(),
});

const DROP_SIGNAL_BODY = z.object({
  fromPeerId: z.string().regex(PEER_ID_RE),
  toPeerId: z.string().regex(PEER_ID_RE),
  payload: z.record(z.string(), z.unknown()),
});

interface DropPeerClient {
  readonly peerId: string;
  readonly name: string;
  readonly device: string;
  readonly joinedAt: number;
  write(chunk: string): void;
  close(): void;
}

interface DropPeerPublicInfo {
  peerId: string;
  name: string;
  device: string;
  joinedAt: number;
}

interface DropRoom {
  readonly roomId: string;
  readonly peers: Map<string, DropPeerClient>;
  lastActivityAt: number;
}

function sanitizeRoomId(raw: string): string | null {
  const normalized = raw.trim().toUpperCase();
  return ROOM_ID_RE.test(normalized) ? normalized : null;
}

function sanitizePeerName(raw: string | undefined): string {
  const cleaned = (raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 32);
  return cleaned || 'Устройство';
}

function sanitizeDeviceLabel(raw: string | undefined): string {
  const cleaned = (raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 20);
  return cleaned || 'Desktop';
}

function formatSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function listRoomPeers(room: DropRoom): DropPeerPublicInfo[] {
  const list: DropPeerPublicInfo[] = [];
  for (const peer of room.peers.values()) {
    list.push({
      peerId: peer.peerId,
      name: peer.name,
      device: peer.device,
      joinedAt: peer.joinedAt,
    });
  }
  list.sort((a, b) => a.joinedAt - b.joinedAt);
  return list;
}

const STUDIO_COVER_RE = /^cover-[a-z]+\.jpg$/;
const STUDIO_MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ASSETS_DIRS = [
  path.resolve(process.cwd(), 'assets', 'studio'),
  path.resolve(STUDIO_MODULE_DIR, '../../../../assets/studio'),
  path.resolve(STUDIO_MODULE_DIR, '../../../../../assets/studio'),
];

const AI_IMAGE_MAX_PROMPT_CHARS = 280;
const AI_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const AI_IMAGE_POLLINATIONS_MIN_BYTES = 4096;
const AI_IMAGE_TRANSLATE_TIMEOUT_MS = 5_000;
const AI_IMAGE_POLLINATIONS_TIMEOUT_MS = 12_000;
const AI_IMAGE_OPENVERSE_TIMEOUT_MS = 6_000;
const AI_IMAGE_FETCH_TIMEOUT_MS = 8_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_KEYS = 4096;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

function createIpRateLimiter(maxPerWindow: number, windowMs = RATE_LIMIT_WINDOW_MS): {
  check(ip: string): { allowed: boolean; retryAfterSec: number };
  gc(now?: number): void;
  clear(): void;
} {
  const buckets = new Map<string, RateLimitBucket>();

  const gc = (now = Date.now()): void => {
    for (const [key, entry] of buckets) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  };

  return {
    check(ip: string): { allowed: boolean; retryAfterSec: number } {
      const now = Date.now();
      const key = ip.trim() || 'unknown';
      const existing = buckets.get(key);
      if (!existing || now >= existing.resetAt) {
        if (buckets.size >= RATE_LIMIT_MAX_KEYS) {
          gc(now);
          if (buckets.size >= RATE_LIMIT_MAX_KEYS) {
            const firstKey = buckets.keys().next().value;
            if (firstKey !== undefined) buckets.delete(firstKey);
          }
        }
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterSec: 0 };
      }
      if (existing.count >= maxPerWindow) {
        const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
        return { allowed: false, retryAfterSec };
      }
      existing.count += 1;
      return { allowed: true, retryAfterSec: 0 };
    },
    gc,
    clear(): void {
      buckets.clear();
    },
  };
}

async function resolveStudioCoverPath(fileName: string): Promise<string | null> {
  if (!STUDIO_COVER_RE.test(fileName)) return null;
  for (const dir of STUDIO_ASSETS_DIRS) {
    const dirWithSep = dir.endsWith(path.sep) ? dir : dir + path.sep;
    const candidate = path.resolve(dir, fileName);
    if (!candidate.startsWith(dirWithSep)) continue;
    try {
      const st = await stat(candidate);
      if (st.isFile()) return candidate;
    } catch {
      // Try next candidate root
    }
  }
  return null;
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function sanitizeImagePrompt(raw: string | undefined): string {
  return (raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, AI_IMAGE_MAX_PROMPT_CHARS)
    .trim();
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const a = parts[0]!;
  const b = parts[1]!;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (parts[2] === 0 || parts[2] === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

function isPrivateIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version !== 6) return true;
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
  if (/^fe[89ab]/.test(ip)) return true; // Link-local fe80::/10
  if (ip.startsWith('ff')) return true; // Multicast
  const mappedV4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedV4?.[1]) return isPrivateIpv4(mappedV4[1]);
  return false;
}

async function isSafePublicHttpsUrl(rawUrl: string): Promise<URL | null> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    return null;
  }
  const host = parsed.hostname.trim().toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return null;
  }
  const bareHost = host.replace(/^\[|\]$/g, '');
  if (net.isIP(bareHost) !== 0) {
    return isPrivateIp(bareHost) ? null : parsed;
  }
  try {
    const resolved = await lookup(bareHost, { all: true });
    if (resolved.length === 0) return null;
    for (const addr of resolved) {
      if (isPrivateIp(addr.address)) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function readResponseBufferCapped(
  res: Response,
  maxBytes: number,
): Promise<Buffer | null> {
  const contentLenRaw = res.headers.get('content-length');
  if (contentLenRaw) {
    const declared = Number.parseInt(contentLenRaw, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
  }
  if (!res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, total);
  } catch {
    await reader.cancel().catch(() => {});
    return null;
  }
}

async function translatePromptToEnglish(prompt: string): Promise<string> {
  if (!/[а-яёА-ЯЁ]/.test(prompt)) return prompt;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(prompt)}`;
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(AI_IMAGE_TRANSLATE_TIMEOUT_MS),
    });
    if (!res.ok) return prompt;
    const data: unknown = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return prompt;
    const translated = (data[0] as unknown[])
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, AI_IMAGE_MAX_PROMPT_CHARS);
    return translated || prompt;
  } catch {
    return prompt;
  }
}

interface FetchedStudioImage {
  readonly buffer: Buffer;
  readonly contentType: string;
  readonly provider: 'pollinations' | 'openverse';
}

async function fetchPollinationsImage(
  enPrompt: string,
  w: number,
  h: number,
): Promise<FetchedStudioImage | null> {
  try {
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enPrompt)}?width=${w}&height=${h}&nologo=true&seed=${seed}`;
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(AI_IMAGE_POLLINATIONS_TIMEOUT_MS),
      headers: {
        accept: 'image/*,*/*;q=0.5',
        'user-agent': 'GigaStudio/1.0',
      },
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
    if (!contentType.startsWith('image/') || contentType === 'image/svg+xml') {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    const buf = await readResponseBufferCapped(res, AI_IMAGE_MAX_BYTES);
    if (!buf || buf.byteLength <= AI_IMAGE_POLLINATIONS_MIN_BYTES) {
      return null;
    }
    return { buffer: buf, contentType, provider: 'pollinations' };
  } catch {
    return null;
  }
}

async function fetchSafeExternalImage(candidateUrl: string): Promise<FetchedStudioImage | null> {
  let currentUrl = candidateUrl;
  for (let hop = 0; hop < 3; hop += 1) {
    const safeUrl = await isSafePublicHttpsUrl(currentUrl);
    if (!safeUrl) return null;
    try {
      const res = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(AI_IMAGE_FETCH_TIMEOUT_MS),
        headers: {
          accept: 'image/*,*/*;q=0.5',
          'user-agent': 'GigaStudio/1.0',
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        await res.body?.cancel().catch(() => {});
        if (!loc) return null;
        currentUrl = new URL(loc, safeUrl).toString();
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        return null;
      }
      const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
      if (!contentType.startsWith('image/') || contentType === 'image/svg+xml') {
        await res.body?.cancel().catch(() => {});
        return null;
      }
      const buf = await readResponseBufferCapped(res, AI_IMAGE_MAX_BYTES);
      if (!buf || buf.byteLength < 1024) return null;
      return { buffer: buf, contentType, provider: 'openverse' };
    } catch {
      return null;
    }
  }
  return null;
}

async function fetchOpenverseFallbackImage(enPrompt: string): Promise<FetchedStudioImage | null> {
  try {
    const apiUrl = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(enPrompt)}&page_size=5&aspect_ratio=wide`;
    const res = await fetch(apiUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(AI_IMAGE_OPENVERSE_TIMEOUT_MS),
      headers: {
        accept: 'application/json',
        'user-agent': 'GigaStudio/1.0',
      },
    });
    if (!res.ok) return null;
    const payload: unknown = await res.json();
    if (!payload || typeof payload !== 'object' || !('results' in payload)) return null;
    const results = (payload as { results?: unknown }).results;
    if (!Array.isArray(results)) return null;

    const urls: string[] = [];
    const seen = new Set<string>();
    for (const item of results) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as { url?: unknown; thumbnail?: unknown };
      for (const raw of [rec.url, rec.thumbnail]) {
        if (typeof raw === 'string' && raw.startsWith('https://') && !seen.has(raw)) {
          seen.add(raw);
          urls.push(raw);
        }
      }
    }

    for (const candidate of urls.slice(0, 6)) {
      const img = await fetchSafeExternalImage(candidate);
      if (img) return img;
    }
    return null;
  } catch {
    return null;
  }
}

function resolveWritableCraftDataDir(preferred?: string): string {
  const candidates = [
    preferred,
    process.env['CRAFT_DATA_DIR']?.trim(),
    path.resolve(process.cwd(), 'data'),
    path.join(os.tmpdir(), 'gigastudio-data'),
  ].filter((p): p is string => Boolean(p && p.length > 0));

  for (const dir of candidates) {
    try {
      mkdirSync(dir, { recursive: true });
      accessSync(dir, fsConstants.W_OK);
      return dir;
    } catch {
      // e.g. EACCES on read-only /opt/app in Docker non-root runtime — fall back to os.tmpdir()
    }
  }
  return path.join(os.tmpdir(), 'gigastudio-data');
}

export function registerStudioRoutes(
  server: FastifyInstance,
  options?: RegisterStudioRoutesOptions,
): void {
  const pageOptions = { publicBaseUrl: options?.publicBaseUrl ?? null };
  const craftDataDir = resolveWritableCraftDataDir(options?.dataDir);
  const aiTextLimiter = createIpRateLimiter(20);
  const aiImageLimiter = createIpRateLimiter(20);
  const craftPrepareLimiter = createIpRateLimiter(6);

  // ── Обложки GigaStudio (`/assets/studio/cover-*.jpg`) ───────────────────────
  server.get<{ Params: { file: string } }>('/assets/studio/:file', async (request, reply) => {
    const file = request.params.file;
    const resolvedPath = await resolveStudioCoverPath(file);
    if (!resolvedPath) {
      return reply.code(404).send({ error: 'Not found' });
    }
    return reply
      .type('image/jpeg')
      .header('cache-control', 'public, max-age=86400')
      .header('cross-origin-resource-policy', 'same-origin')
      .send(createReadStream(resolvedPath));
  });

  // ── Страницы GigaStudio (`/studio/*`) ────────────────────────────────────────
  server.get('/studio', async (_request, reply) => {
    const html = renderStudioHubPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/video', async (_request, reply) => {
    const html = renderStudioVideoPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/photo', async (_request, reply) => {
    const html = renderStudioPhotoPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/audio', async (_request, reply) => {
    const html = renderStudioAudioPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/record', async (_request, reply) => {
    const html = renderStudioRecordPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/thumb', async (_request, reply) => {
    const html = renderStudioThumbPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/tools', async (_request, reply) => {
    const html = renderStudioToolkitPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Бесплатный безключевой AI-помощник для текстов/документов (Pollinations + opt Groq) ──
  server.post('/api/studio/ai/text', async (request, reply) => {
    const rl = aiTextLimiter.check(request.ip);
    if (!rl.allowed) {
      return reply
        .code(429)
        .header('retry-after', String(rl.retryAfterSec))
        .send({ error: 'Слишком много AI-запросов. Подождите немного и попробуйте снова.' });
    }
    const parsed = AI_TEXT_BODY.safeParse(request.body);
    if (!parsed.success || !isAiTextMode(parsed.data.mode)) {
      return reply.code(400).send({ error: 'Некорректный текст или режим AI-обработки.' });
    }
    try {
      const out = await runFreeAiTextAssist(parsed.data.text, parsed.data.mode);
      return reply.header('cache-control', 'no-store').send({ ok: true, ...out });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI-сервис временно недоступен.';
      return reply.code(502).send({ error: msg });
    }
  });

  // ── Бесплатный прокси AI-изображений (Pollinations + Openverse fallback, RU->EN) ──
  server.get<{ Querystring: { prompt?: string; w?: string; h?: string } }>(
    '/api/studio/ai/image',
    async (request, reply) => {
      const rl = aiImageLimiter.check(request.ip);
      if (!rl.allowed) {
        return reply
          .code(429)
          .header('retry-after', String(rl.retryAfterSec))
          .send({ error: 'Слишком много запросов генерации изображений. Попробуйте через минуту.' });
      }
      const prompt = sanitizeImagePrompt(request.query.prompt);
      if (!prompt) {
        return reply.code(400).send({ error: 'Укажите промпт для генерации изображения.' });
      }
      const w = clampInt(request.query.w, 1280, 256, 1536);
      const h = clampInt(request.query.h, 720, 256, 1080);

      const enPrompt = await translatePromptToEnglish(prompt);
      const image =
        (await fetchPollinationsImage(enPrompt, w, h)) ??
        (await fetchOpenverseFallbackImage(enPrompt));

      if (!image) {
        return reply
          .code(502)
          .header('cache-control', 'no-store')
          .send({ error: 'Сервисы генерации и подбора изображений временно недоступны.' });
      }

      return reply
        .type(image.contentType)
        .header('access-control-allow-origin', '*')
        .header('cache-control', 'public, max-age=3600')
        .header('x-studio-image-provider', image.provider)
        .send(image.buffer);
    },
  );

  // ── 11 Pro Rust/WASM программ `storytold` нативно внутри `/studio/craft/:appId` ──
  server.get<{ Params: { appId: string } }>('/studio/craft/:appId', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.redirect('/studio', 302);
    const app = CRAFT_PRO_APPS_BY_ID[rawId];
    if (!app) return reply.redirect('/studio', 302);
    const st = getCraftAppStatus(craftDataDir, rawId);
    const html = renderCraftProAppPage(app, { installed: st.state === 'ready' });
    return reply
      .type('text/html; charset=utf-8')
      .header('cross-origin-opener-policy', 'same-origin')
      .header('cross-origin-embedder-policy', 'credentialless')
      .header('cache-control', 'no-store')
      .send(html);
  });

  server.post<{ Params: { appId: string } }>('/api/studio/craft/:appId/prepare', async (request, reply) => {
    const rl = craftPrepareLimiter.check(request.ip);
    if (!rl.allowed) {
      return reply
        .code(429)
        .header('retry-after', String(rl.retryAfterSec))
        .send({ error: 'Слишком частые запросы подготовки сборки. Подождите минуту.' });
    }
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.code(404).send({ error: 'Приложение не найдено.' });
    void ensureCraftAppReady(craftDataDir, rawId);
    const status = getCraftAppStatus(craftDataDir, rawId);
    return reply.header('cache-control', 'no-store').send({ ok: true, status });
  });

  server.get<{ Params: { appId: string } }>('/api/studio/craft/:appId/status', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.code(404).send({ error: 'Приложение не найдено.' });
    const status = getCraftAppStatus(craftDataDir, rawId);
    return reply.header('cache-control', 'no-store').send({ ok: true, status });
  });

  server.get<{ Params: { appId: string } }>('/studio/craft/:appId/app', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.redirect('/studio', 302);
    return reply.redirect(`/studio/craft/${rawId}/app/`, 302);
  });

  const serveCraftAsset = async (appIdRaw: string, relPath: string, reply: FastifyReply) => {
    const rawId = appIdRaw.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.code(404).send({ error: 'Not found' });
    const normalizedRel = relPath.replace(/^\/+/, '').replace(/\/{2,}/g, '/') || 'index.html';
    const resolved = await resolveCraftAppFile(craftDataDir, rawId, normalizedRel);
    if (!resolved) return reply.code(404).send({ error: 'Asset not found' });
    return reply
      .type(resolved.mime)
      .header('cross-origin-opener-policy', 'same-origin')
      .header('cross-origin-embedder-policy', 'credentialless')
      .header('cross-origin-resource-policy', 'same-origin')
      .header('cache-control', resolved.mime.startsWith('text/html') ? 'no-cache' : 'public, max-age=86400')
      .send(createReadStream(resolved.absPath));
  };

  server.get<{ Params: { appId: string } }>('/studio/craft/:appId/app/', async (request, reply) => {
    return serveCraftAsset(request.params.appId, 'index.html', reply);
  });

  server.get<{ Params: { appId: string; '*': string } }>('/studio/craft/:appId/app/*', async (request, reply) => {
    return serveCraftAsset(request.params.appId, request.params['*'] || 'index.html', reply);
  });

  server.get('/studio/docs', async (_request, reply) => {
    const html = renderStudioDocsPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/studio/drop', async (_request, reply) => {
    const html = renderStudioDropPage(pageOptions);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Лёгкий in-memory WebRTC сигналинг для Squad P2P AirDrop (`/studio/drop`) ──
  const rooms = new Map<string, DropRoom>();
  const activeCleanups = new Set<() => void>();

  const broadcastPeers = (room: DropRoom): void => {
    const peers = listRoomPeers(room);
    const ts = Date.now();
    for (const peer of [...room.peers.values()]) {
      peer.write(
        formatSse('peers', {
          roomId: room.roomId,
          selfPeerId: peer.peerId,
          peers,
          ts,
        }),
      );
    }
  };

  const runRoomGc = (): void => {
    const now = Date.now();
    aiTextLimiter.gc(now);
    aiImageLimiter.gc(now);
    craftPrepareLimiter.gc(now);
    for (const [roomId, room] of rooms) {
      const idleMs = now - room.lastActivityAt;
      if (idleMs >= ROOM_IDLE_TTL_MS) {
        for (const peer of [...room.peers.values()]) {
          peer.close();
        }
        rooms.delete(roomId);
      } else if (room.peers.size === 0 && idleMs >= 60_000) {
        rooms.delete(roomId);
      }
    }
  };

  const gcTimer = setInterval(runRoomGc, ROOM_GC_INTERVAL_MS);
  gcTimer.unref?.();

  server.addHook('onClose', async () => {
    clearInterval(gcTimer);
    aiTextLimiter.clear();
    aiImageLimiter.clear();
    craftPrepareLimiter.clear();
    for (const cleanup of [...activeCleanups]) {
      cleanup();
    }
    activeCleanups.clear();
    rooms.clear();
  });

  const getOrCreateRoom = (roomId: string): DropRoom | null => {
    const existing = rooms.get(roomId);
    if (existing) {
      existing.lastActivityAt = Date.now();
      return existing;
    }

    if (rooms.size >= MAX_DROP_ROOMS) {
      runRoomGc();
    }
    if (rooms.size >= MAX_DROP_ROOMS) {
      // Освобождаем самую старую пустую комнату, если она есть
      let oldestEmptyId: string | null = null;
      let oldestEmptyTs = Number.POSITIVE_INFINITY;
      for (const [id, candidate] of rooms) {
        if (candidate.peers.size === 0 && candidate.lastActivityAt < oldestEmptyTs) {
          oldestEmptyTs = candidate.lastActivityAt;
          oldestEmptyId = id;
        }
      }
      if (oldestEmptyId) {
        rooms.delete(oldestEmptyId);
      }
    }
    if (rooms.size >= MAX_DROP_ROOMS) {
      return null;
    }

    const created: DropRoom = {
      roomId,
      peers: new Map<string, DropPeerClient>(),
      lastActivityAt: Date.now(),
    };
    rooms.set(roomId, created);
    return created;
  };

  // SSE-поток комнаты AirDrop (`peers`, `signal`, 20s heartbeat)
  server.get<{
    Params: { roomId: string };
    Querystring: { peerId?: string; name?: string; device?: string };
  }>('/api/studio/drop/:roomId/events', async (request, reply) => {
    const roomId = sanitizeRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(400).send({ error: 'Некорректный код комнаты AirDrop.' });
    }

    const parsedQuery = DROP_EVENTS_QUERY.safeParse(request.query);
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: 'Некорректные параметры подключения peerId.' });
    }

    const peerId = parsedQuery.data.peerId;
    const name = sanitizePeerName(parsedQuery.data.name);
    const device = sanitizeDeviceLabel(parsedQuery.data.device);

    const room = getOrCreateRoom(roomId);
    if (!room) {
      return reply
        .code(503)
        .send({ error: 'Достигнут лимит активных комнат AirDrop (100). Попробуйте чуть позже.' });
    }

    const replacingExisting = room.peers.has(peerId);
    if (!replacingExisting && room.peers.size >= MAX_PEERS_PER_ROOM) {
      return reply
        .code(409)
        .send({ error: `В комнате уже максимум устройств (${MAX_PEERS_PER_ROOM}).` });
    }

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

      const current = room.peers.get(peerId);
      if (current === client) {
        room.peers.delete(peerId);
        room.lastActivityAt = Date.now();
        if (room.peers.size > 0) {
          broadcastPeers(room);
        }
      }

      if (!raw.writableEnded && !raw.destroyed) {
        try {
          raw.end();
        } catch {
          // Сокет уже закрыт
        }
      }
    };

    const client: DropPeerClient = {
      peerId,
      name,
      device,
      joinedAt: Date.now(),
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

    const previous = room.peers.get(peerId);
    room.peers.set(peerId, client);
    room.lastActivityAt = Date.now();
    activeCleanups.add(cleanup);

    if (previous) {
      previous.close();
    }

    const heartbeat = setInterval(() => {
      client.write(': ping\n\n');
    }, SSE_HEARTBEAT_MS);
    heartbeat.unref?.();

    request.raw.on('close', cleanup);
    raw.on('close', cleanup);
    raw.on('error', cleanup);

    broadcastPeers(room);
  });

  // Пересылка WebRTC SDP/ICE сигналов от одного пира к другому (0 байт файлов на сервере!)
  server.post<{ Params: { roomId: string } }>(
    '/api/studio/drop/:roomId/signal',
    async (request, reply) => {
      const roomId = sanitizeRoomId(request.params.roomId);
      if (!roomId) {
        return reply.code(400).send({ error: 'Некорректный код комнаты AirDrop.' });
      }

      const parsed = DROP_SIGNAL_BODY.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Некорректный WebRTC-сигнал.' });
      }

      const { fromPeerId, toPeerId, payload } = parsed.data;
      if (fromPeerId === toPeerId) {
        return reply.code(400).send({ error: 'Нельзя отправить сигнал самому себе.' });
      }

      const serializedPayload = JSON.stringify(payload);
      if (Buffer.byteLength(serializedPayload, 'utf8') > MAX_SIGNAL_PAYLOAD_BYTES) {
        return reply.code(413).send({ error: 'Размер сигнала превышает допустимый лимит.' });
      }

      const room = rooms.get(roomId);
      if (!room) {
        return reply.code(404).send({ error: 'Комната AirDrop не найдена.' });
      }

      const sender = room.peers.get(fromPeerId);
      if (!sender) {
        return reply.code(403).send({ error: 'Отправитель не подключён к комнате.' });
      }

      const target = room.peers.get(toPeerId);
      if (!target) {
        return reply.code(404).send({ error: 'Получатель не в сети.' });
      }

      room.lastActivityAt = Date.now();
      target.write(
        formatSse('signal', {
          roomId,
          fromPeerId,
          fromName: sender.name,
          toPeerId,
          payload,
          ts: Date.now(),
        }),
      );

      return reply.header('cache-control', 'no-store').send({ ok: true });
    },
  );
}
