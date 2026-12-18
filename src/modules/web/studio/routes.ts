import { createReadStream } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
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

export function registerStudioRoutes(
  server: FastifyInstance,
  options?: RegisterStudioRoutesOptions,
): void {
  const pageOptions = { publicBaseUrl: options?.publicBaseUrl ?? null };
  const craftDataDir = options?.dataDir ?? path.resolve(process.cwd(), 'data');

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

  // ── 11 Pro Rust/WASM программ `storytold` нативно внутри `/studio/craft/:appId` ──
  server.get<{ Params: { appId: string } }>('/studio/craft/:appId', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.redirect('/studio', 302);
    const app = CRAFT_PRO_APPS_BY_ID[rawId];
    if (!app) return reply.redirect('/studio', 302);
    const st = await getCraftAppStatus(craftDataDir, rawId);
    const html = renderCraftProAppPage(app, { installed: st.state === 'ready' });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.post<{ Params: { appId: string } }>('/api/studio/craft/:appId/prepare', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.code(404).send({ error: 'Приложение не найдено.' });
    void ensureCraftAppReady(craftDataDir, rawId);
    const status = await getCraftAppStatus(craftDataDir, rawId);
    return reply.header('cache-control', 'no-store').send({ ok: true, status });
  });

  server.get<{ Params: { appId: string } }>('/api/studio/craft/:appId/status', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.code(404).send({ error: 'Приложение не найдено.' });
    const status = await getCraftAppStatus(craftDataDir, rawId);
    return reply.header('cache-control', 'no-store').send({ ok: true, status });
  });

  server.get<{ Params: { appId: string } }>('/studio/craft/:appId/app', async (request, reply) => {
    const rawId = request.params.appId.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.redirect('/studio', 302);
    return reply.redirect(`/studio/craft/${rawId}/app/`, 302);
  });

  const serveCraftAsset = async (appIdRaw: string, relPath: string, reply: import('fastify').FastifyReply) => {
    const rawId = appIdRaw.trim().toLowerCase();
    if (!isCraftProAppId(rawId)) return reply.code(404).send({ error: 'Not found' });
    const resolved = await resolveCraftAppFile(craftDataDir, rawId, relPath || 'index.html');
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
