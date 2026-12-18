import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  ARCADE_CONSOLES,
  ARCADE_CONSOLES_BY_ID,
  ArcadeRomError,
  FEATURED_ARCADE_BY_SLUG,
  fetchArcadeRom,
  fetchEmulatorJsAsset,
  getArcadeCatalog,
  isArcadeConsoleId,
  isValidArcadeRomFileName,
} from './arcade-catalog.js';
import {
  renderArcadeClassicPage,
  renderArcadeHallPage,
  renderArcadePlayPage,
} from './arcade-page.js';
import { BLUFF_CLIENT_SCRIPT, DRAW_CLIENT_SCRIPT, QUIZ_CLIENT_SCRIPT, WAVELENGTH_CLIENT_SCRIPT } from './client-arcade-quad.js';
import { DURAK_CLIENT_SCRIPT, UNO_CLIENT_SCRIPT } from './client-cards-uno-durak.js';
import { BUNKER_CLIENT_SCRIPT, CODENAMES_CLIENT_SCRIPT } from './client-codenames-bunker.js';
import { DUB_CLIENT_SCRIPT } from './client-dub.js';
import { FRAMED_CLIENT_SCRIPT } from './client-framed.js';
import { BOMB_CLIENT_SCRIPT, GARTIC_CLIENT_SCRIPT } from './client-gartic-bomb.js';
import { KARAOKE_CLIENT_SCRIPT } from './client-karaoke.js';
import { MAFIA_CLIENT_SCRIPT, SPY_CLIENT_SCRIPT } from './client-mafia-spy.js';
import { MONOPOLY_CLIENT_SCRIPT, POKER_CLIENT_SCRIPT } from './client-poker-monopoly.js';
import { MUSIC_CLIENT_SCRIPT, SIGAME_CLIENT_SCRIPT } from './client-sigame-music.js';
import {
  ALIAS_CLIENT_SCRIPT,
  AVALON_CLIENT_SCRIPT,
  BATTLESHIP_CLIENT_SCRIPT,
  WHOAMI_CLIENT_SCRIPT,
  WORDLE_CLIENT_SCRIPT,
} from './client-social-duel-pack.js';
import { IMPOSTER_CLIENT_SCRIPT, MEME_CLIENT_SCRIPT, TIERLIST_CLIENT_SCRIPT } from './client-viral-tiktok.js';
import { registerCraftWorldRoutes } from './craft-world.js';
import {
  getDubMedia,
  isGroqWhisperConfigured,
  MAX_DUB_AUDIO_BYTES,
  MAX_DUB_VIDEO_BYTES,
  saveDubMedia,
  searchInternetDubClips,
  transcribeDubMediaWithGroq,
} from './dub-media.js';
import { aliasEngine } from './engine-alias.js';
import { avalonEngine } from './engine-avalon.js';
import { battleshipEngine } from './engine-battleship.js';
import { bluffEngine } from './engine-bluff.js';
import { bombEngine } from './engine-bomb.js';
import { bunkerEngine } from './engine-bunker.js';
import { codenamesEngine } from './engine-codenames.js';
import { drawEngine } from './engine-draw.js';
import { dubEngine } from './engine-dub.js';
import { durakEngine } from './engine-durak.js';
import { framedEngine } from './engine-framed.js';
import { garticEngine } from './engine-gartic.js';
import { imposterEngine } from './engine-imposter.js';
import { karaokeEngine } from './engine-karaoke.js';
import { mafiaEngine } from './engine-mafia.js';
import { fetchLiveMemeTemplates, memeEngine } from './engine-meme.js';
import { monopolyEngine } from './engine-monopoly.js';
import { musicEngine } from './engine-music.js';
import { pokerEngine } from './engine-poker.js';
import { quizEngine } from './engine-quiz.js';
import { sigameEngine } from './engine-sigame.js';
import { spyEngine } from './engine-spy.js';
import { tierlistEngine } from './engine-tierlist.js';
import { unoEngine } from './engine-uno.js';
import { wavelengthEngine } from './engine-wavelength.js';
import { whoamiEngine } from './engine-whoami.js';
import { wordleEngine } from './engine-wordle.js';
import {
  fetchFramedImageByToken,
  prepareFramedRoundPool,
  searchFramedTitles,
  type FramedCategoryFilter,
} from './framed-media.js';
import {
  formatPartySse,
  isPartyGameId,
  PartyHubManager,
  sanitizePartyRoomId,
  type PartyGameId,
  type PartySseClient,
} from './hub-core.js';
import { EMBEDDED_ARENA_BY_SLUG, renderEmbeddedArenaPage, renderGamesHubPage } from './hub-page.js';
import {
  fetchKaraokeArtistTracks,
  fetchKaraokeDiscoverPage,
  fetchKaraokeQuickPreview,
} from './karaoke-discover.js';
import {
  BUILTIN_KARAOKE_PRESETS,
  formatKaraokeVoiceSse,
  getKaraokeAudio,
  isValidKaraokePeerId,
  karaokeVoiceHub,
  MAX_KARAOKE_AUDIO_BYTES,
  resolveFullKaraokeMedia,
  sanitizeKaraokeAudioMime,
  sanitizeKaraokeVoiceRoomId,
  saveKaraokeAudio,
  searchKaraokeAudioProxy,
  searchKaraokeTracks,
  type KaraokeVoicePeerClient,
} from './karaoke-media.js';
import { attachKaraokeVoiceWs } from './karaoke-voice-ws.js';
import {
  fetchAutoMusicPool,
  fetchSiqFromUrl,
  generateAutoMusicSiqPack,
  getServerSiqPack,
  listServerSiqPacks,
  MUSIC_PLAYLIST_PRESETS,
  parseSiqBuffer,
  saveServerSiqPack,
  searchCommunitySiqPacks,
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
  dub: DUB_CLIENT_SCRIPT,
  meme: MEME_CLIENT_SCRIPT,
  imposter: IMPOSTER_CLIENT_SCRIPT,
  tierlist: TIERLIST_CLIENT_SCRIPT,
  poker: POKER_CLIENT_SCRIPT,
  monopoly: MONOPOLY_CLIENT_SCRIPT,
  karaoke: KARAOKE_CLIENT_SCRIPT,
  framed: FRAMED_CLIENT_SCRIPT,
};

const FRAMED_PREPARE_BODY = z.object({
  playerId: z.string().min(1).max(48),
  category: z.enum(['all', 'anime', 'movies', 'series']).default('all'),
  mode: z.enum(['race', 'classic']).default('race'),
  rounds: z.number().int().min(3).max(15).default(6),
  secPerFrame: z.number().int().min(8).max(30).default(15),
});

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

const SWITCH_GAME_BODY = z.object({
  playerId: z.string().min(1).max(48),
  targetGameId: z.string().min(1).max(32),
});

const MUSIC_PREPARE_BODY = z.object({
  playerId: z.string().min(1).max(48),
  presetId: z.string().max(32).default('pop_hits'),
  customQuery: z.string().max(80).default(''),
  rounds: z.number().int().min(5).max(20).default(10),
  answerMode: z.enum(['choice', 'type']).optional(),
  listenSeconds: z.number().int().min(10).max(30).optional(),
});

const SIGAME_IMPORT_URL_BODY = z.object({
  url: z.string().min(8).max(1200),
  title: z.string().max(100).optional(),
});

const SIGAME_GEN_MUSIC_BODY = z.object({
  query: z.string().max(100).optional(),
});

const DUB_TRANSCRIBE_BODY = z.object({
  mediaId: z.string().max(48).optional(),
  videoUrl: z.string().max(1200).optional(),
  startSec: z.number().min(0).max(3600).optional(),
  durationSec: z.number().min(10).max(90).optional(),
  roleCount: z.number().int().min(1).max(4).optional(),
  language: z.string().max(8).optional(),
});

const HEARTBEAT_MS = 20_000;
const MAX_SIQ_UPLOAD_BYTES = 32 * 1024 * 1024;

// ── Arcade 2-Player Co-Op WebRTC Signaling Hub (In-Memory SSE + POST) ──
const MAX_ARCADE_COOP_ROOMS = 60;
const MAX_ARCADE_COOP_PEERS = 4;
const ARCADE_COOP_IDLE_TTL_MS = 20 * 60 * 1000;
const ARCADE_COOP_GC_INTERVAL_MS = 60 * 1000;
const MAX_ARCADE_COOP_SIGNAL_BYTES = 64 * 1024;

const ARCADE_COOP_ROOM_RE = /^[A-Z0-9_-]{3,24}$/;
const ARCADE_COOP_PEER_RE = /^[a-zA-Z0-9_-]{4,48}$/;

const ARCADE_COOP_EVENTS_QUERY = z.object({
  peerId: z.string().regex(ARCADE_COOP_PEER_RE),
  role: z.enum(['host', 'guest']).default('guest'),
  name: z.string().max(48).optional(),
});

const ARCADE_COOP_SIGNAL_BODY = z.object({
  fromPeerId: z.string().regex(ARCADE_COOP_PEER_RE),
  toPeerId: z.string().regex(ARCADE_COOP_PEER_RE),
  payload: z.record(z.string(), z.unknown()),
});

type ArcadeCoopRole = 'host' | 'guest';

interface ArcadeCoopPeerClient {
  readonly peerId: string;
  readonly role: ArcadeCoopRole;
  readonly name: string;
  readonly joinedAt: number;
  write(chunk: string): void;
  close(): void;
}

interface ArcadeCoopPeerPublic {
  peerId: string;
  role: ArcadeCoopRole;
  name: string;
  joinedAt: number;
}

interface ArcadeCoopRoom {
  readonly roomId: string;
  readonly peers: Map<string, ArcadeCoopPeerClient>;
  lastActivityAt: number;
}

function sanitizeArcadeCoopRoomId(raw: string): string | null {
  const normalized = raw.trim().toUpperCase();
  return ARCADE_COOP_ROOM_RE.test(normalized) ? normalized : null;
}

function sanitizeArcadeCoopName(raw: string | undefined, role: ArcadeCoopRole): string {
  const cleaned = (raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 32);
  return cleaned || (role === 'host' ? 'Host P1' : 'Player 2');
}

function listArcadeCoopPeers(room: ArcadeCoopRoom): ArcadeCoopPeerPublic[] {
  const list: ArcadeCoopPeerPublic[] = [];
  for (const peer of room.peers.values()) {
    list.push({
      peerId: peer.peerId,
      role: peer.role,
      name: peer.name,
      joinedAt: peer.joinedAt,
    });
  }
  list.sort((a, b) => a.joinedAt - b.joinedAt);
  return list;
}

function sanitizeMediaMime(raw: string | undefined, kind: 'video' | 'audio'): string {
  const clean = (raw ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (kind === 'video') {
    if (clean === 'video/mp4' || clean === 'video/webm' || clean === 'video/ogg') return clean;
    return 'video/mp4';
  }
  if (
    clean === 'audio/webm' ||
    clean === 'audio/ogg' ||
    clean === 'audio/mpeg' ||
    clean === 'audio/mp4' ||
    clean === 'audio/wav'
  ) {
    return clean;
  }
  return 'audio/webm';
}

type ByteRangeResult =
  | { kind: 'none' }
  | { kind: 'invalid' }
  | { kind: 'range'; start: number; end: number };

function parseByteRange(rangeHeader: string | undefined, total: number): ByteRangeResult {
  if (!rangeHeader || total <= 0) return { kind: 'none' };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return { kind: 'none' };
  const startStr = match[1] ?? '';
  const endStr = match[2] ?? '';
  if (!startStr && !endStr) return { kind: 'invalid' };

  if (!startStr) {
    const suffixLen = Number.parseInt(endStr, 10);
    if (Number.isNaN(suffixLen) || suffixLen <= 0) return { kind: 'invalid' };
    return { kind: 'range', start: Math.max(0, total - suffixLen), end: total - 1 };
  }

  const parsedStart = Number.parseInt(startStr, 10);
  if (Number.isNaN(parsedStart) || parsedStart < 0 || parsedStart >= total) {
    return { kind: 'invalid' };
  }

  if (!endStr) {
    return { kind: 'range', start: parsedStart, end: total - 1 };
  }

  const parsedEnd = Number.parseInt(endStr, 10);
  if (Number.isNaN(parsedEnd) || parsedEnd < parsedStart) {
    return { kind: 'invalid' };
  }

  return { kind: 'range', start: parsedStart, end: Math.min(total - 1, parsedEnd) };
}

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
    dubEngine,
    memeEngine,
    imposterEngine,
    tierlistEngine,
    pokerEngine,
    monopolyEngine,
    karaokeEngine,
    framedEngine,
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

  const closeVoiceWs = attachKaraokeVoiceWs(server);
  const activeCleanups = new Set<() => void>();
  const arcadeCoopRooms = new Map<string, ArcadeCoopRoom>();

  const runArcadeCoopGc = (): void => {
    const now = Date.now();
    for (const [roomId, room] of arcadeCoopRooms) {
      const idleMs = now - room.lastActivityAt;
      if (idleMs >= ARCADE_COOP_IDLE_TTL_MS) {
        for (const peer of [...room.peers.values()]) {
          peer.close();
        }
        arcadeCoopRooms.delete(roomId);
      } else if (room.peers.size === 0 && idleMs >= 60_000) {
        arcadeCoopRooms.delete(roomId);
      }
    }
  };

  const arcadeCoopGcTimer = setInterval(runArcadeCoopGc, ARCADE_COOP_GC_INTERVAL_MS);
  arcadeCoopGcTimer.unref?.();

  const getOrCreateArcadeCoopRoom = (roomId: string): ArcadeCoopRoom | null => {
    const existing = arcadeCoopRooms.get(roomId);
    if (existing) {
      existing.lastActivityAt = Date.now();
      return existing;
    }
    if (arcadeCoopRooms.size >= MAX_ARCADE_COOP_ROOMS) {
      runArcadeCoopGc();
    }
    if (arcadeCoopRooms.size >= MAX_ARCADE_COOP_ROOMS) {
      let oldestEmptyId: string | null = null;
      let oldestTs = Number.POSITIVE_INFINITY;
      for (const [id, r] of arcadeCoopRooms) {
        if (r.peers.size === 0 && r.lastActivityAt < oldestTs) {
          oldestTs = r.lastActivityAt;
          oldestEmptyId = id;
        }
      }
      if (oldestEmptyId) arcadeCoopRooms.delete(oldestEmptyId);
    }
    if (arcadeCoopRooms.size >= MAX_ARCADE_COOP_ROOMS) return null;

    const created: ArcadeCoopRoom = {
      roomId,
      peers: new Map(),
      lastActivityAt: Date.now(),
    };
    arcadeCoopRooms.set(roomId, created);
    return created;
  };

  const broadcastArcadeCoopPeers = (room: ArcadeCoopRoom): void => {
    const peers = listArcadeCoopPeers(room);
    const ts = Date.now();
    for (const peer of [...room.peers.values()]) {
      peer.write(
        formatPartySse('coop_peers', {
          roomId: room.roomId,
          selfPeerId: peer.peerId,
          peers,
          ts,
        }),
      );
    }
  };

  server.addHook('onClose', async () => {
    clearInterval(arcadeCoopGcTimer);
    for (const fn of [...activeCleanups]) fn();
    activeCleanups.clear();
    for (const room of arcadeCoopRooms.values()) {
      for (const peer of [...room.peers.values()]) {
        peer.close();
      }
    }
    arcadeCoopRooms.clear();
    closeVoiceWs();
    karaokeVoiceHub.closeAll();
    hub.destroy();
  });

  // ── Ретро-Аркада (`/arcade`: 308+ консольных ROM + 6 WASM-классик из коробки) ──
  server.get('/arcade', async (_request, reply) => {
    const html = renderArcadeHallPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get('/arcade/local', async (_request, reply) => {
    const html = renderArcadePlayPage({ localOnly: true, publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  server.get<{ Params: { slug: string } }>('/arcade/classic/:slug', async (request, reply) => {
    const classic = FEATURED_ARCADE_BY_SLUG.get(request.params.slug.trim().toLowerCase());
    if (!classic) return reply.redirect('/arcade', 302);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(renderArcadeClassicPage(classic));
  });

  server.get<{ Params: { consoleId: string; fileName: string } }>(
    '/arcade/play/:consoleId/:fileName',
    async (request, reply) => {
      const cid = request.params.consoleId.trim().toLowerCase();
      const fn = request.params.fileName.trim();
      if (!isArcadeConsoleId(cid) || !isValidArcadeRomFileName(cid, fn)) {
        return reply.redirect('/arcade', 302);
      }
      const catalog = await getArcadeCatalog().catch(() => []);
      const found = catalog.find((g) => g.consoleId === cid && g.fileName === fn);
      const html = renderArcadePlayPage({
        consoleId: cid,
        fileName: fn,
        title: found?.title ?? fn.replace(/\.[^.]+$/, ''),
        author: found?.author ?? 'Retrobrews',
        romUrl: `/api/arcade/rom/${encodeURIComponent(cid)}/${encodeURIComponent(fn)}`,
        publicBaseUrl: options.publicBaseUrl ?? null,
      });
      return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
    },
  );

  server.get('/api/arcade/catalog', async (_request, reply) => {
    const games = await getArcadeCatalog();
    const byConsole: Record<string, number> = {};
    for (const c of ARCADE_CONSOLES) byConsole[c.id] = 0;
    for (const g of games) byConsole[g.consoleId] = (byConsole[g.consoleId] ?? 0) + 1;
    return reply.header('cache-control', 'public, max-age=300').send({
      ok: true,
      total: games.length,
      byConsole,
      consoles: ARCADE_CONSOLES,
      games,
    });
  });

  const serveArcadeRom = async (
    consoleIdRaw: string,
    fileNameRaw: string,
    reply: import('fastify').FastifyReply,
  ) => {
    const cid = consoleIdRaw.trim().toLowerCase();
    const fn = fileNameRaw.trim();
    if (!isArcadeConsoleId(cid) || !ARCADE_CONSOLES_BY_ID.has(cid)) {
      return reply.code(400).send({ error: 'Неподдерживаемая консоль.' });
    }
    try {
      const payload = await fetchArcadeRom(cid, fn);
      return reply
        .type(payload.contentType)
        .header('cache-control', 'public, max-age=86400')
        .header('content-disposition', `inline; filename="${payload.fileName}"`)
        .send(payload.buf);
    } catch (err) {
      if (err instanceof ArcadeRomError) return reply.code(err.status).send({ error: err.message });
      return reply.code(502).send({ error: 'Не удалось загрузить ROM с GitHub.' });
    }
  };

  server.get<{ Params: { consoleId: string; fileName: string } }>(
    '/api/arcade/rom/:consoleId/:fileName',
    async (request, reply) => serveArcadeRom(request.params.consoleId, request.params.fileName, reply),
  );
  server.get<{ Params: { consoleId: string; fileName: string } }>(
    '/api/games/arcade/rom/:consoleId/:fileName',
    async (request, reply) => serveArcadeRom(request.params.consoleId, request.params.fileName, reply),
  );

  // ── Same-Origin прокси ресурсов EmulatorJS (обход блокировок cdn.emulatorjs.org у провайдеров) ──
  server.get<{ Params: { '*': string } }>('/api/arcade/ejs/*', async (request, reply) => {
    const relPath = String(request.params['*'] ?? '').trim();
    try {
      const payload = await fetchEmulatorJsAsset(relPath);
      return reply
        .type(payload.contentType)
        .header('cache-control', 'public, max-age=86400')
        .header('cross-origin-resource-policy', 'same-origin')
        .send(payload.buf);
    } catch (err) {
      if (err instanceof ArcadeRomError) return reply.code(err.status).send({ error: err.message });
      return reply.code(502).send({ error: 'Не удалось загрузить ресурс EmulatorJS.' });
    }
  });

  // ── Arcade 2-Player Co-Op WebRTC Signaling (Parsec-Style 60 FPS P2P Relay) ──
  server.get<{
    Params: { roomId: string };
    Querystring: { peerId?: string; role?: string; name?: string };
  }>('/api/arcade/coop/:roomId/events', async (request, reply) => {
    const roomId = sanitizeArcadeCoopRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(400).send({ error: 'Некорректный код кооп-комнаты.' });
    }

    const parsedQuery = ARCADE_COOP_EVENTS_QUERY.safeParse(request.query);
    if (!parsedQuery.success) {
      return reply.code(400).send({ error: 'Некорректные параметры подключения peerId или role.' });
    }

    const { peerId, role } = parsedQuery.data;
    const name = sanitizeArcadeCoopName(parsedQuery.data.name, role);

    const room = getOrCreateArcadeCoopRoom(roomId);
    if (!room) {
      return reply.code(503).send({ error: 'Достигнут лимит активных кооп-комнат (60). Попробуйте позже.' });
    }

    const replacingExisting = room.peers.has(peerId);
    if (!replacingExisting && room.peers.size >= MAX_ARCADE_COOP_PEERS) {
      return reply.code(409).send({ error: `В кооп-комнате уже максимум участников (${MAX_ARCADE_COOP_PEERS}).` });
    }

    reply.hijack();
    const raw = reply.raw;
    request.socket?.setNoDelay(true);
    raw.socket?.setNoDelay(true);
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
      activeCleanups.delete(cleanup);

      const current = room.peers.get(peerId);
      if (current === client) {
        room.peers.delete(peerId);
        room.lastActivityAt = Date.now();
        if (room.peers.size > 0) {
          broadcastArcadeCoopPeers(room);
        }
      }

      if (!raw.writableEnded && !raw.destroyed) {
        try {
          raw.end();
        } catch {
          // socket already closed
        }
      }
    };

    const client: ArcadeCoopPeerClient = {
      peerId,
      role,
      name,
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

    if (!closed) {
      heartbeat = setInterval(() => {
        client.write(': ping\n\n');
      }, HEARTBEAT_MS);
      heartbeat.unref?.();
    }

    request.raw.on('close', cleanup);
    raw.on('close', cleanup);
    raw.on('error', cleanup);

    client.write(
      formatPartySse('ready', {
        roomId,
        peerId,
        role,
        peers: listArcadeCoopPeers(room),
      }),
    );
    broadcastArcadeCoopPeers(room);
  });

  server.post<{ Params: { roomId: string } }>(
    '/api/arcade/coop/:roomId/signal',
    { bodyLimit: MAX_ARCADE_COOP_SIGNAL_BYTES + 4096 },
    async (request, reply) => {
      const roomId = sanitizeArcadeCoopRoomId(request.params.roomId);
      if (!roomId) {
        return reply.code(400).send({ error: 'Некорректный код кооп-комнаты.' });
      }

      const parsed = ARCADE_COOP_SIGNAL_BODY.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Некорректный WebRTC-сигнал коопа.' });
      }

      const { fromPeerId, toPeerId, payload } = parsed.data;
      if (fromPeerId === toPeerId) {
        return reply.code(400).send({ error: 'Нельзя отправить сигнал самому себе.' });
      }

      const serializedPayload = JSON.stringify(payload);
      if (Buffer.byteLength(serializedPayload, 'utf8') > MAX_ARCADE_COOP_SIGNAL_BYTES) {
        return reply.code(413).send({ error: 'Размер WebRTC-сигнала превышает лимит 64 КБ.' });
      }

      const room = arcadeCoopRooms.get(roomId);
      if (!room) {
        return reply.code(404).send({ error: 'Кооп-комната не найдена.' });
      }

      const sender = room.peers.get(fromPeerId);
      if (!sender) {
        return reply.code(403).send({ error: 'Отправитель не подключён к кооп-комнате.' });
      }

      const target = room.peers.get(toPeerId);
      if (!target) {
        return reply.code(404).send({ error: 'Получатель не в сети.' });
      }

      room.lastActivityAt = Date.now();
      target.write(
        formatPartySse('coop_signal', {
          roomId,
          fromPeerId,
          fromRole: sender.role,
          fromName: sender.name,
          toPeerId,
          payload,
          ts: Date.now(),
        }),
      );

      return reply.header('cache-control', 'no-store').send({ ok: true });
    },
  );

  // ── Караоке-Клуб (`/games/karaoke`): LRCLIB + iTunes + Rutube/YouTube Full Track + Vocal-Remover Audio Proxy + WebRTC ──
  server.get('/api/games/karaoke/ping', async (_request, reply) => {
    return reply.header('cache-control', 'no-store').send({ t: Date.now() });
  });

  server.get<{ Querystring: { q?: string } }>('/api/games/karaoke/search', async (request, reply) => {
    const q = String(request.query.q ?? '').trim().slice(0, 100);
    const results = await searchKaraokeTracks(q);
    return reply.header('cache-control', 'no-store').send({
      ok: true,
      results,
      tracks: results,
      presets: BUILTIN_KARAOKE_PRESETS,
    });
  });

  server.get<{ Querystring: { vibe?: string; page?: string; pageSize?: string; seed?: string } }>(
    '/api/games/karaoke/discover',
    async (request, reply) => {
      const vibe = typeof request.query.vibe === 'string' ? request.query.vibe.trim().slice(0, 32) : undefined;
      const rawPage = request.query.page !== undefined ? Number(request.query.page) : Number.NaN;
      const rawPageSize = request.query.pageSize !== undefined ? Number(request.query.pageSize) : Number.NaN;
      const rawSeed = request.query.seed !== undefined ? Number(request.query.seed) : Number.NaN;
      const result = await fetchKaraokeDiscoverPage({
        ...(vibe ? { vibe } : {}),
        ...(Number.isFinite(rawPage) ? { page: rawPage } : {}),
        ...(Number.isFinite(rawPageSize) ? { pageSize: rawPageSize } : {}),
        ...(Number.isFinite(rawSeed) ? { seed: rawSeed } : {}),
      });
      return reply.header('cache-control', 'public, max-age=120').send({
        ok: true,
        ...result,
      });
    },
  );

  server.get<{ Querystring: { artistId?: string; name?: string; page?: string } }>(
    '/api/games/karaoke/artist-tracks',
    async (request, reply) => {
      const artistId =
        typeof request.query.artistId === 'string' ? request.query.artistId.trim().slice(0, 24) : undefined;
      const artistName =
        typeof request.query.name === 'string' ? request.query.name.trim().slice(0, 80) : undefined;
      const rawPage = request.query.page !== undefined ? Number(request.query.page) : Number.NaN;
      const result = await fetchKaraokeArtistTracks({
        ...(artistId ? { artistId } : {}),
        ...(artistName ? { artistName } : {}),
        ...(Number.isFinite(rawPage) ? { page: rawPage } : {}),
      });
      return reply.header('cache-control', 'public, max-age=180').send({
        ok: true,
        ...result,
      });
    },
  );

  server.get<{ Querystring: { q?: string } }>(
    '/api/games/karaoke/quick-preview',
    async (request, reply) => {
      const q = String(request.query.q ?? '').trim().slice(0, 100);
      const hit = q ? await fetchKaraokeQuickPreview(q) : null;
      if (!hit) {
        return reply.header('cache-control', 'public, max-age=300').send({
          ok: false,
          previewUrl: '',
        });
      }
      return reply.header('cache-control', 'public, max-age=300').send({
        ok: true,
        previewUrl: hit.previewUrl,
        artworkUrl: hit.artworkUrl,
        durationSec: hit.durationSec,
      });
    },
  );

  server.get<{ Querystring: { artist?: string; title?: string; duration?: string } }>(
    '/api/games/karaoke/resolve-full',
    async (request, reply) => {
      const artist = String(request.query.artist ?? '').trim().slice(0, 80);
      const title = String(request.query.title ?? '').trim().slice(0, 96);
      const rawDur = Number(request.query.duration ?? 0);
      const durationSec = Number.isFinite(rawDur) && rawDur > 0 ? Math.min(900, Math.round(rawDur)) : 0;
      const res = await resolveFullKaraokeMedia(artist, title, durationSec);
      return reply.header('cache-control', 'public, max-age=1800').send({
        ok: true,
        ...res,
      });
    },
  );

  const serveKaraokeProxy = async (
    urlRaw: string | undefined,
    rangeHeader: string | undefined,
    reply: import('fastify').FastifyReply,
  ) => {
    const targetUrl = String(urlRaw ?? '').trim();
    if (!targetUrl) return reply.code(400).send({ error: 'Не указан URL аудио.' });
    try {
      const audio = await searchKaraokeAudioProxy(targetUrl);
      const total = audio.buf.length;
      const parsedRange = parseByteRange(rangeHeader, total);
      if (parsedRange.kind === 'invalid') {
        return reply
          .code(416)
          .header('content-range', `bytes */${total}`)
          .header('access-control-allow-origin', '*')
          .send();
      }
      if (parsedRange.kind === 'range') {
        const { start, end } = parsedRange;
        const chunk = audio.buf.subarray(start, end + 1);
        return reply
          .code(206)
          .type(audio.mime)
          .header('accept-ranges', 'bytes')
          .header('content-range', `bytes ${start}-${end}/${total}`)
          .header('content-length', chunk.length)
          .header('access-control-allow-origin', '*')
          .header('cache-control', 'public, max-age=3600')
          .send(chunk);
      }
      return reply
        .type(audio.mime)
        .header('accept-ranges', 'bytes')
        .header('content-length', total)
        .header('access-control-allow-origin', '*')
        .header('cache-control', 'public, max-age=3600')
        .send(audio.buf);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить аудио.';
      return reply.code(400).send({ error: msg });
    }
  };

  server.get<{ Querystring: { url?: string } }>('/api/games/karaoke/proxy-audio', async (request, reply) =>
    serveKaraokeProxy(request.query.url, request.headers.range, reply),
  );
  server.get<{ Querystring: { url?: string } }>('/api/games/karaoke/audio-proxy', async (request, reply) =>
    serveKaraokeProxy(request.query.url, request.headers.range, reply),
  );
  server.get<{ Querystring: { url?: string } }>('/api/games/karaoke/preview-proxy', async (request, reply) =>
    serveKaraokeProxy(request.query.url, request.headers.range, reply),
  );

  server.post<{ Querystring: { mime?: string } }>(
    '/api/games/karaoke/upload-audio',
    { bodyLimit: MAX_KARAOKE_AUDIO_BYTES },
    async (request, reply) => {
      const buf = Buffer.isBuffer(request.body) ? request.body : null;
      if (!buf || buf.length < 128) return reply.code(400).send({ error: 'Прикрепи аудиофайл (.mp3, .wav, .ogg).' });
      if (buf.length > MAX_KARAOKE_AUDIO_BYTES) return reply.code(413).send({ error: 'Аудио превышает лимит 15 МБ.' });
      const mime = sanitizeKaraokeAudioMime(request.query.mime);
      const audioId = saveKaraokeAudio(buf, mime);
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        audioId,
        mediaId: audioId,
        audioUrl: `/api/games/karaoke/audio/${audioId}`,
      });
    },
  );

  const serveKaraokeUploaded = async (
    audioId: string,
    rangeHeader: string | undefined,
    reply: import('fastify').FastifyReply,
  ) => {
    const item = getKaraokeAudio(audioId);
    if (!item) return reply.code(404).send({ error: 'Аудио не найдено.' });
    const total = item.buf.length;
    const parsedRange = parseByteRange(rangeHeader, total);
    if (parsedRange.kind === 'invalid') {
      return reply
        .code(416)
        .header('content-range', `bytes */${total}`)
        .send();
    }
    if (parsedRange.kind === 'range') {
      const { start, end } = parsedRange;
      const chunk = item.buf.subarray(start, end + 1);
      return reply
        .code(206)
        .type(item.mime)
        .header('accept-ranges', 'bytes')
        .header('content-range', `bytes ${start}-${end}/${total}`)
        .header('content-length', chunk.length)
        .header('cache-control', 'public, max-age=3600')
        .send(chunk);
    }
    return reply
      .type(item.mime)
      .header('accept-ranges', 'bytes')
      .header('content-length', total)
      .header('cache-control', 'public, max-age=3600')
      .send(item.buf);
  };

  server.get<{ Params: { audioId: string } }>('/api/games/karaoke/audio/:audioId', async (request, reply) =>
    serveKaraokeUploaded(request.params.audioId, request.headers.range, reply),
  );
  server.get<{ Params: { audioId: string } }>('/api/games/karaoke/media/:audioId', async (request, reply) =>
    serveKaraokeUploaded(request.params.audioId, request.headers.range, reply),
  );

  const handleKaraokeRtcEvents = async (
    request: import('fastify').FastifyRequest<{
      Params: { roomId: string };
      Querystring: { peerId?: string; name?: string; avatar?: string; color?: string; muted?: string };
    }>,
    reply: import('fastify').FastifyReply,
  ) => {
    const roomId = sanitizeKaraokeVoiceRoomId(request.params.roomId);
    const peerId = String(request.query.peerId ?? '').trim();
    if (!roomId || !isValidKaraokePeerId(peerId)) {
      return reply.code(400).send({ error: 'Некорректный roomId или peerId.' });
    }
    reply.hijack();
    const raw = reply.raw;
    request.socket?.setNoDelay(true);
    raw.socket?.setNoDelay(true);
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
      activeCleanups.delete(cleanup);
      karaokeVoiceHub.detachPeer(roomId, peerId, client);
      if (!raw.writableEnded && !raw.destroyed) {
        try {
          raw.end();
        } catch {
          // ignore
        }
      }
    };

    const client: KaraokeVoicePeerClient = {
      peerId,
      name: String(request.query.name ?? 'Певец').slice(0, 24),
      avatar: String(request.query.avatar ?? '🎤').slice(0, 8),
      color: String(request.query.color ?? '#ec4899').slice(0, 16),
      muted: request.query.muted === '1' || request.query.muted === 'true',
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

    karaokeVoiceHub.attachPeer(roomId, client);
    activeCleanups.add(cleanup);
    if (!closed) {
      heartbeat = setInterval(() => client.write(': ping\n\n'), HEARTBEAT_MS);
      heartbeat.unref?.();
    }
    request.raw.on('close', cleanup);
    raw.on('close', cleanup);
    client.write(formatKaraokeVoiceSse('ready', { roomId, peerId }));
  };

  server.get('/api/games/karaoke/rooms/:roomId/voice/events', handleKaraokeRtcEvents);
  server.get('/api/games/karaoke/rooms/:roomId/rtc-events', handleKaraokeRtcEvents);

  const KARAOKE_RTC_BODY = z.object({
    fromPeerId: z.string().min(1).max(48).optional(),
    toPeerId: z.string().min(1).max(48).optional(),
    payload: z.record(z.string(), z.unknown()).optional(),
    peerId: z.string().min(1).max(48).optional(),
    muted: z.boolean().optional(),
  });

  const handleKaraokeRtcSignal = async (
    request: import('fastify').FastifyRequest<{ Params: { roomId: string } }>,
    reply: import('fastify').FastifyReply,
  ) => {
    const roomId = sanitizeKaraokeVoiceRoomId(request.params.roomId);
    if (!roomId) return reply.code(400).send({ error: 'Некорректный код комнаты.' });
    const parsed = KARAOKE_RTC_BODY.safeParse(request.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: 'Некорректный WebRTC-сигнал.' });
    const d = parsed.data;
    if (d.peerId && typeof d.muted === 'boolean') {
      karaokeVoiceHub.setPeerMuted(roomId, d.peerId, d.muted);
      return reply.header('cache-control', 'no-store').send({ ok: true });
    }
    if (d.fromPeerId && d.toPeerId && d.payload) {
      const res = karaokeVoiceHub.relaySignal(roomId, {
        fromPeerId: d.fromPeerId,
        toPeerId: d.toPeerId,
        payload: d.payload,
      });
      if (!res.ok) return reply.code(res.status).send({ error: res.error });
      return reply.header('cache-control', 'no-store').send({ ok: true });
    }
    return reply.code(400).send({ error: 'Отсутствуют поля сигнала.' });
  };

  server.post('/api/games/karaoke/rooms/:roomId/voice/signal', handleKaraokeRtcSignal);
  server.post('/api/games/karaoke/rooms/:roomId/rtc-signal', handleKaraokeRtcSignal);

  const KARAOKE_RTC_AUDIO_BODY = z.object({
    fromPeerId: z.string().min(3).max(48),
    seq: z.number().int().min(0).max(1_000_000_000).optional(),
    sampleRate: z.number().int().min(8000).max(48000),
    encoding: z.literal('ulaw8'),
    data: z.string().min(4).max(24_576),
  });

  const handleKaraokeRtcAudio = async (
    request: import('fastify').FastifyRequest<{ Params: { roomId: string } }>,
    reply: import('fastify').FastifyReply,
  ) => {
    const roomId = sanitizeKaraokeVoiceRoomId(request.params.roomId);
    if (!roomId) return reply.code(400).send({ error: 'Некорректный код комнаты.' });
    const parsed = KARAOKE_RTC_AUDIO_BODY.safeParse(request.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: 'Некорректный аудио-чанк.' });
    const d = parsed.data;
    const res = karaokeVoiceHub.broadcastVoiceChunk(roomId, {
      fromPeerId: d.fromPeerId,
      seq: d.seq ?? 0,
      sampleRate: d.sampleRate,
      encoding: d.encoding,
      data: d.data,
    });
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, relayed: res.relayed });
  };

  server.post('/api/games/karaoke/rooms/:roomId/voice/audio', { bodyLimit: 36_864 }, handleKaraokeRtcAudio);
  server.post('/api/games/karaoke/rooms/:roomId/rtc-audio', { bodyLimit: 36_864 }, handleKaraokeRtcAudio);

  const handleKaraokeRtcAudioBin = async (
    request: import('fastify').FastifyRequest<{
      Params: { roomId: string };
      Querystring: { fromPeerId?: string; seq?: string; sr?: string };
    }>,
    reply: import('fastify').FastifyReply,
  ) => {
    const roomId = sanitizeKaraokeVoiceRoomId(request.params.roomId);
    if (!roomId) return reply.code(400).send({ error: 'Некорректный код комнаты.' });
    const buf = Buffer.isBuffer(request.body) ? request.body : null;
    if (!buf || buf.length < 16 || buf.length > 4_096) {
      return reply.code(400).send({ error: 'Некорректный бинарный аудио-чанк.' });
    }
    const fromPeerId = String(request.query.fromPeerId ?? '').trim();
    if (!isValidKaraokePeerId(fromPeerId)) {
      return reply.code(400).send({ error: 'Некорректный идентификатор пира.' });
    }
    const rawSrStr = request.query.sr !== undefined ? String(request.query.sr).trim() : '';
    const sampleRate = rawSrStr ? Number.parseInt(rawSrStr, 10) : 16_000;
    if (!Number.isInteger(sampleRate) || sampleRate < 8_000 || sampleRate > 48_000) {
      return reply.code(400).send({ error: 'Некорректная частота дискретизации.' });
    }
    const rawSeqStr = request.query.seq !== undefined ? String(request.query.seq).trim() : '';
    const seq = rawSeqStr ? Number.parseInt(rawSeqStr, 10) : 0;
    if (!Number.isInteger(seq) || seq < 0 || seq > 1_000_000_000) {
      return reply.code(400).send({ error: 'Некорректный номер аудио-чанка.' });
    }
    const res = karaokeVoiceHub.broadcastVoiceChunk(roomId, {
      fromPeerId,
      seq,
      sampleRate,
      encoding: 'ulaw8',
      data: buf.toString('base64'),
    });
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send({ ok: true, relayed: res.relayed });
  };

  server.post('/api/games/karaoke/rooms/:roomId/voice/audio-bin', { bodyLimit: 4_096 }, handleKaraokeRtcAudioBin);
  server.post('/api/games/karaoke/rooms/:roomId/rtc-audio-bin', { bodyLimit: 4_096 }, handleKaraokeRtcAudioBin);

  // ── Витрина Игрового клуба (27 нативных игр + Open-Source Арена внутри сайта) ──
  server.get('/games', async (_request, reply) => {
    const html = renderGamesHubPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Встроенная арена Open-Source хитов прямо внутри нашего сайта (без перехода на внешние сайты!) ──
  server.get<{ Params: { slug: string } }>('/games/arena/:slug', async (request, reply) => {
    const game = EMBEDDED_ARENA_BY_SLUG.get(request.params.slug.trim().toLowerCase());
    if (!game) return reply.redirect('/games', 302);
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(renderEmbeddedArenaPage(game));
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

  // ── Живой поиск по 10 900+ пользовательским `.siq`-пакам SIGame прямо из интерфейса! ──
  server.get<{ Querystring: { q?: string; sort?: string } }>(
    '/api/games/sigame/search-community',
    async (request, reply) => {
      const q = String(request.query.q ?? '').trim().slice(0, 80);
      const rawSort = String(request.query.sort ?? 'popular');
      const sort = rawSort === 'newest' || rawSort === 'small' ? rawSort : 'popular';
      const data = await searchCommunitySiqPacks(q, sort);
      return reply.header('cache-control', 'no-store').send({ ok: true, ...data });
    },
  );

  // ── Импорт `.siq` пака по прямой URL-ссылке (с SSRF-защитой) ──
  server.post('/api/games/sigame/import-url', async (request, reply) => {
    const parsed = SIGAME_IMPORT_URL_BODY.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Вставь корректную ссылку https://... на файл .siq.' });
    try {
      const pack = await fetchSiqFromUrl(parsed.data.url, parsed.data.title);
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        pack: {
          id: pack.id,
          title: pack.title,
          author: pack.author,
          rounds: pack.rounds.length,
          questionCount: pack.questionCount,
          mediaCount: pack.mediaFiles.size,
        },
        library: listServerSiqPacks(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось скачать или разобрать .siq по ссылке.';
      return reply.code(400).send({ error: msg });
    }
  });

  // ── Генерация музыкального SIGame-пака (25 живых 30с треков из iTunes в 1 клик!) ──
  server.post('/api/games/sigame/generate-music-pack', async (request, reply) => {
    const parsed = SIGAME_GEN_MUSIC_BODY.safeParse(request.body ?? {});
    const query = parsed.success ? (parsed.data.query?.trim() ?? '') : '';
    try {
      const pack = await generateAutoMusicSiqPack(query || undefined);
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        pack: {
          id: pack.id,
          title: pack.title,
          author: pack.author,
          rounds: pack.rounds.length,
          questionCount: pack.questionCount,
          mediaCount: pack.mediaFiles.size,
        },
        library: listServerSiqPacks(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось собрать музыкальный пак.';
      return reply.code(502).send({ error: msg });
    }
  });

  // ── Студия Дубляжа: поиск видеоотрывков в интернете (Internet Archive + Wikimedia) ──
  server.get<{ Querystring: { q?: string } }>('/api/games/dub/search', async (request, reply) => {
    const q = String(request.query.q ?? '').trim().slice(0, 80);
    const results = await searchInternetDubClips(q);
    return reply.header('cache-control', 'no-store').send({ ok: true, results });
  });

  // ── Студия Дубляжа: статус доступности Groq Whisper AI ──
  server.get('/api/games/dub/capabilities', async (_request, reply) => {
    return reply.header('cache-control', 'no-store').send({
      ok: true,
      groqWhisper: isGroqWhisperConfigured(),
    });
  });

  // ── Студия Дубляжа: авто-транскрибация речи из видео через Groq Whisper (`GROQ_API_KEY`) ──
  server.post('/api/games/dub/transcribe', async (request, reply) => {
    const parsed = DUB_TRANSCRIBE_BODY.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Некорректные параметры расшифровки.' });
    }
    try {
      const opts: Parameters<typeof transcribeDubMediaWithGroq>[0] = {};
      if (parsed.data.mediaId) opts.mediaId = parsed.data.mediaId;
      if (parsed.data.videoUrl) opts.videoUrl = parsed.data.videoUrl;
      if (parsed.data.startSec !== undefined) opts.startSec = parsed.data.startSec;
      if (parsed.data.durationSec !== undefined) opts.durationSec = parsed.data.durationSec;
      if (parsed.data.roleCount !== undefined) opts.roleCount = parsed.data.roleCount;
      if (parsed.data.language) opts.language = parsed.data.language;
      const result = await transcribeDubMediaWithGroq(opts);
      return reply.header('cache-control', 'no-store').send({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось расшифровать речь.';
      return reply.code(isGroqWhisperConfigured() ? 400 : 503).send({ error: msg, needsKey: !isGroqWhisperConfigured() });
    }
  });

  // ── Студия Дубляжа: загрузка своего видеоотрывка (.mp4 / .webm до 20 МБ) ──
  server.post<{ Querystring: { mime?: string; filename?: string } }>(
    '/api/games/dub/upload-video',
    { bodyLimit: MAX_DUB_VIDEO_BYTES },
    async (request, reply) => {
      const buf = Buffer.isBuffer(request.body) ? request.body : null;
      if (!buf || buf.length < 256) {
        return reply.code(400).send({ error: 'Прикрепи видеофайл (.mp4 или .webm).' });
      }
      if (buf.length > MAX_DUB_VIDEO_BYTES) {
        return reply.code(413).send({ error: 'Видео превышает лимит 20 МБ.' });
      }
      const mime = sanitizeMediaMime(request.query.mime, 'video');
      const mediaId = saveDubMedia(buf, mime, 'video');
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        mediaId,
        videoUrl: `/api/games/dub/media/${mediaId}`,
      });
    },
  );

  // ── Студия Дубляжа: загрузка аудио-дубля с микрофона игрока (до 2 МБ) ──
  server.post<{ Params: { roomId: string }; Querystring: { mime?: string } }>(
    '/api/games/dub/rooms/:roomId/upload-take',
    { bodyLimit: MAX_DUB_AUDIO_BYTES },
    async (request, reply) => {
      const roomId = sanitizePartyRoomId(request.params.roomId);
      if (!roomId) return reply.code(400).send({ error: 'Некорректный код комнаты.' });
      const buf = Buffer.isBuffer(request.body) ? request.body : null;
      if (!buf || buf.length < 64) {
        return reply.code(400).send({ error: 'Пустая аудиозапись.' });
      }
      if (buf.length > MAX_DUB_AUDIO_BYTES) {
        return reply.code(413).send({ error: 'Аудиозапись превышает лимит 2 МБ.' });
      }
      const mime = sanitizeMediaMime(request.query.mime, 'audio');
      const mediaId = saveDubMedia(buf, mime, 'audio');
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        mediaId,
        audioUrl: `/api/games/dub/media/${mediaId}`,
      });
    },
  );

  // ── Студия Дубляжа: раздача видео и голосовых дорожек (с поддержкой Range для перемотки!) ──
  server.get<{ Params: { mediaId: string } }>('/api/games/dub/media/:mediaId', async (request, reply) => {
    const item = getDubMedia(request.params.mediaId);
    if (!item) return reply.code(404).send({ error: 'Медиа не найдено.' });
    const total = item.buf.length;
    const parsedRange = parseByteRange(request.headers.range, total);
    if (parsedRange.kind === 'invalid') {
      return reply
        .code(416)
        .header('content-range', `bytes */${total}`)
        .send();
    }
    if (parsedRange.kind === 'range') {
      const { start, end } = parsedRange;
      const chunk = item.buf.subarray(start, end + 1);
      return reply
        .code(206)
        .type(item.mime)
        .header('accept-ranges', 'bytes')
        .header('content-range', `bytes ${start}-${end}/${total}`)
        .header('content-length', chunk.length)
        .header('cache-control', 'public, max-age=3600')
        .send(chunk);
    }
    return reply
      .type(item.mime)
      .header('accept-ranges', 'bytes')
      .header('content-length', total)
      .header('cache-control', 'public, max-age=3600')
      .send(item.buf);
  });

  // ── Мем-Битва: список свежих шаблонов мемов (Imgflip + встроенные) ──
  server.get('/api/games/meme/templates', async (_request, reply) => {
    const templates = await fetchLiveMemeTemplates();
    return reply.header('cache-control', 'public, max-age=300').send({ ok: true, templates });
  });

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

  // ── Кино / Аниме-Баттл (Framed): автоподбор живых 6-кадровых раундов, автокомплит и античит-прокси кадров ──
  server.post<{ Params: { roomId: string } }>(
    '/api/games/framed/rooms/:roomId/prepare',
    async (request, reply) => {
      const parsed = FRAMED_PREPARE_BODY.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Некорректные параметры сеанса Framed.' });
      }
      const { playerId, category, mode, rounds, secPerFrame } = parsed.data;
      const roomId = request.params.roomId;

      const cfgRes = hub.dispatchAction('framed', roomId, playerId, 'config', {
        category,
        mode,
        rounds,
        secPerFrame,
      });
      if (!cfgRes.ok) {
        return reply.code(cfgRes.status).send({ error: cfgRes.error });
      }

      const preparedRounds = await prepareFramedRoundPool({
        category,
        count: rounds,
      });
      if (preparedRounds.length === 0) {
        return reply.code(502).send({ error: 'Не удалось подобрать кадры для сеанса. Попробуйте снова.' });
      }

      const loadRes = hub.dispatchAction('framed', roomId, playerId, 'load_pool', {
        rounds: preparedRounds,
      });
      if (!loadRes.ok) {
        return reply.code(loadRes.status).send({ error: loadRes.error });
      }
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        rounds: preparedRounds.length,
        snapshot: loadRes.snapshot,
      });
    },
  );

  server.get<{ Querystring: { q?: string; cat?: string } }>(
    '/api/games/framed/suggest',
    async (request, reply) => {
      const q = String(request.query.q ?? '').trim().slice(0, 80);
      const rawCat = String(request.query.cat ?? 'all').trim().toLowerCase();
      const cat: FramedCategoryFilter =
        rawCat === 'anime' || rawCat === 'movies' || rawCat === 'series' ? rawCat : 'all';
      const items = searchFramedTitles(q, cat);
      return reply.header('cache-control', 'public, max-age=120').send({ ok: true, items });
    },
  );

  server.get<{ Params: { token: string } }>(
    '/api/games/framed/img/:token',
    async (request, reply) => {
      const token = String(request.params.token ?? '').trim();
      const media = await fetchFramedImageByToken(token);
      if (!media) return reply.code(404).send({ error: 'Кадр не найден.' });
      return reply
        .type(media.contentType)
        .header('cache-control', 'public, max-age=1800')
        .header('cross-origin-resource-policy', 'same-origin')
        .send(media.buf);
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
      const cfgRes = hub.dispatchAction('music', roomId, playerId, 'config', cfgPatch);
      if (!cfgRes.ok) {
        return reply.code(cfgRes.status).send({ error: cfgRes.error });
      }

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

  // ── Резолв короткого или полного кода комнаты (`47PH`, `KAR-47PH`, `KAR47PH`, `KRL-XXXX`) ──
  server.get<{ Params: { code: string } }>('/api/games/resolve-code/:code', async (request, reply) => {
    const raw = String(request.params.code ?? '');
    const hit = hub.findRoomByCode(raw);
    if (hit) {
      return reply.header('cache-control', 'no-store').send({ ok: true, ...hit });
    }
    const cleaned = raw.trim().toUpperCase().replace(/^#+/, '').replace(/[^A-Z0-9-]/g, '');
    const compact = cleaned.replace(/-/g, '');
    if (compact.startsWith('KRL') && compact.length >= 6 && compact.length <= 12) {
      const rest = compact.slice(3);
      if (/^[A-Z0-9]{3,9}$/.test(rest)) {
        const roomId = `KRL-${rest}`;
        return reply.header('cache-control', 'no-store').send({
          ok: true,
          foundActive: false,
          gameId: 'krillion',
          roomId,
          url: `/krillion/room/${roomId}`,
          title: 'Krillion',
        });
      }
    }
    return reply.code(404).header('cache-control', 'no-store').send({
      ok: false,
      error: 'Комната с таким кодом не найдена. Проверь код у хоста или вставь ссылку.',
    });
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
      request.socket?.setNoDelay(true);
      raw.socket?.setNoDelay(true);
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

      if (!closed) {
        heartbeat = setInterval(() => {
          client.write(': ping\n\n');
        }, HEARTBEAT_MS);
        heartbeat.unref?.();
      }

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

  // ── Универсальное лобби: хост переключает всю комнату на другую игру ──
  server.post<{ Params: { gameId: string; roomId: string } }>(
    '/api/games/:gameId/rooms/:roomId/switch-game',
    async (request, reply) => {
      const { gameId, roomId } = request.params;
      if (!isPartyGameId(gameId) || !hub.hasGame(gameId)) {
        return reply.code(404).send({ ok: false, error: 'Игра не найдена.' });
      }
      const parsed = SWITCH_GAME_BODY.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ ok: false, error: 'Некорректные параметры смены игры.' });
      }
      const { playerId, targetGameId } = parsed.data;
      if (!isPartyGameId(targetGameId) || !hub.hasGame(targetGameId)) {
        return reply.code(404).send({ ok: false, error: 'Целевая игра не найдена.' });
      }
      const res = hub.switchRoomGame(gameId, roomId, playerId, targetGameId);
      if (!res.ok) return reply.code(res.status).send({ ok: false, error: res.error });
      return reply.header('cache-control', 'no-store').send({ ok: true, ...res.target });
    },
  );

  return { hub };
}
