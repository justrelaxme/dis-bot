import { lookup } from 'node:dns/promises';
import { createReadStream, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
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
const STUDIO_FONT_FILE_RE = /^[a-z0-9-]+\.woff2$/;
const STUDIO_MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ASSETS_DIRS = [
  path.resolve(process.cwd(), 'assets', 'studio'),
  path.resolve(STUDIO_MODULE_DIR, '../../../../assets/studio'),
  path.resolve(STUDIO_MODULE_DIR, '../../../../../assets/studio'),
];
const STUDIO_FONTS_DIRS = [
  path.resolve(process.cwd(), 'assets', 'fonts'),
  path.resolve(STUDIO_MODULE_DIR, '../../../../assets/fonts'),
  path.resolve(STUDIO_MODULE_DIR, '../../../../../assets/fonts'),
];

const CYR_UNICODE_RANGE = 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116';
const LAT_UNICODE_RANGE =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';

const STUDIO_FONT_SPECS: readonly {
  family: string;
  prefix: string;
  weights: readonly number[];
}[] = [
  { family: 'Manrope', prefix: 'manrope', weights: [400, 600, 700, 800] },
  { family: 'Unbounded', prefix: 'unbounded', weights: [700, 800] },
  { family: 'JetBrains Mono', prefix: 'jetbrains', weights: [400, 600, 700] },
];

const STUDIO_FONTS_CSS: string = STUDIO_FONT_SPECS.flatMap(({ family, prefix, weights }) =>
  weights.flatMap((weight) => [
    `@font-face {\n  font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight};\n  font-display: swap;\n  src: url('/assets/fonts/${prefix}-cyr-${weight}.woff2') format('woff2');\n  unicode-range: ${CYR_UNICODE_RANGE};\n}`,
    `@font-face {\n  font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight};\n  font-display: swap;\n  src: url('/assets/fonts/${prefix}-lat-${weight}.woff2') format('woff2');\n  unicode-range: ${LAT_UNICODE_RANGE};\n}`,
  ]),
).join('\n');

const PWA_MANIFEST_JSON = JSON.stringify(
  {
    name: 'GigaHub · Игры, Аркада и GigaStudio',
    short_name: 'GigaHub',
    description: 'Локальная медиа-студия, пати-игры, ретро-аркада и турнирные миры в браузере.',
    start_url: '/games',
    scope: '/',
    display: 'standalone',
    theme_color: '#0b0c0f',
    background_color: '#0b0c0f',
    lang: 'ru',
    icons: [
      {
        src: '/assets/pwa-icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  },
  null,
  2,
);

const PWA_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141720"/>
      <stop offset="100%" stop-color="#0b0c0f"/>
    </linearGradient>
    <linearGradient id="ruby" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f43f5e"/>
      <stop offset="100%" stop-color="#be123c"/>
    </linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0c46c"/>
      <stop offset="100%" stop-color="#c89238"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <rect x="28" y="28" width="456" height="456" rx="92" fill="none" stroke="rgba(240,196,108,0.22)" stroke-width="6"/>
  <polygon points="256,88 424,256 256,424 88,256" fill="none" stroke="url(#brass)" stroke-width="14" stroke-linejoin="miter"/>
  <polygon points="256,132 380,256 256,380 132,256" fill="url(#ruby)"/>
  <polygon points="256,132 380,256 256,256" fill="rgba(255,255,255,0.14)"/>
  <polygon points="256,196 316,256 256,316 196,256" fill="#0b0c0f"/>
  <polygon points="256,226 286,256 256,286 226,256" fill="url(#brass)"/>
</svg>`;

const PWA_SW_JS = `'use strict';
const CACHE_NAME = 'gigahub-static-v2';
const COVER_ASSET_RE = /^\\/assets\\/studio\\/cover-[a-z]+\\.jpg$/;

function isImmutableFont(pathname) {
  return pathname.startsWith('/assets/fonts/') && pathname.endsWith('.woff2');
}

function isSwrAsset(pathname) {
  return (
    pathname === '/assets/fonts/fonts.css' ||
    pathname === '/assets/pwa-icon.svg' ||
    COVER_ASSET_RE.test(pathname)
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(['/assets/fonts/fonts.css', '/assets/pwa-icon.svg']))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const accept = req.headers.get('accept') || '';
  if (accept.includes('text/event-stream')) return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (isImmutableFont(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((response) => {
            if (response && response.ok && response.type === 'basic') {
              cache.put(req, response.clone()).catch(() => undefined);
            }
            return response;
          });
        }),
      ),
    );
    return;
  }

  if (isSwrAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const networkPromise = fetch(req).then((response) => {
            if (response && response.ok && response.type === 'basic') {
              cache.put(req, response.clone()).catch(() => undefined);
            }
            return response;
          });
          if (cached) {
            event.waitUntil(networkPromise.catch(() => undefined));
            return cached;
          }
          return networkPromise;
        }),
      ),
    );
  }
});
`;

interface IceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

interface VoiceServerProfile {
  id: 'auto' | 'ru' | 'eu' | 'relay' | 'wss';
  label: string;
  desc: string;
  transportPolicy: 'all' | 'relay';
  mode: 'auto' | 'webrtc' | 'wss';
  iceServers: IceServerConfig[];
}

const STUN_CLOUDFLARE: IceServerConfig = { urls: 'stun:stun.cloudflare.com:3478' };
const STUN_SIPNET_RU: IceServerConfig = { urls: 'stun:stun.sipnet.ru:3478' };
const STUN_SIPNET_NET: IceServerConfig = { urls: 'stun:stun.sipnet.net:3478' };
const STUN_TWILIO: IceServerConfig = { urls: 'stun:global.stun.twilio.com:3478' };
const STUN_TONLINE_DE: IceServerConfig = { urls: 'stun:stun.t-online.de:3478' };

// Only 3 fast verified STUN servers in default/auto profile so Chrome ICE gathering finishes ~2x faster
const DEFAULT_STUN_SERVERS: readonly IceServerConfig[] = [
  STUN_CLOUDFLARE,
  STUN_SIPNET_RU,
  STUN_SIPNET_NET,
];

const TURN_URL_RE = /^turns?:[^\s,]+$/i;
const CF_TURN_CACHE_TTL_MS = 21_600_000; // 6 hours
const CF_TURN_TIMEOUT_MS = 4500;
const CF_TURN_CRED_TTL_SEC = 43_200;

interface CfTurnCacheEntry {
  readonly cacheKey: string;
  readonly servers: readonly IceServerConfig[];
  readonly expiresAt: number;
}

let cfTurnCache: CfTurnCacheEntry | null = null;
let cfTurnInFlight: Promise<IceServerConfig[]> | null = null;
let cfTurnInFlightKey = '';

function parseCloudflareTurnIceServers(raw: unknown): IceServerConfig[] {
  if (!raw || typeof raw !== 'object') return [];
  const container = (raw as { iceServers?: unknown }).iceServers;
  const rawList = Array.isArray(container)
    ? container
    : container && typeof container === 'object'
      ? [container]
      : [];
  const result: IceServerConfig[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as { urls?: unknown; username?: unknown; credential?: unknown };
    const rawUrls = Array.isArray(entry.urls)
      ? entry.urls
      : typeof entry.urls === 'string'
        ? [entry.urls]
        : [];
    const turnUrls: string[] = [];
    const seen = new Set<string>();
    for (const u of rawUrls) {
      if (typeof u !== 'string') continue;
      const candidate = u.trim();
      if (candidate && TURN_URL_RE.test(candidate) && !seen.has(candidate)) {
        seen.add(candidate);
        turnUrls.push(candidate);
      }
    }
    if (turnUrls.length === 0) continue;
    result.push({
      urls: turnUrls.length === 1 ? turnUrls[0]! : turnUrls,
      username: typeof entry.username === 'string' ? entry.username : '',
      credential: typeof entry.credential === 'string' ? entry.credential : '',
    });
  }
  return result;
}

async function fetchCloudflareTurnServers(): Promise<IceServerConfig[]> {
  const keyId = (process.env['CF_TURN_KEY_ID'] ?? process.env['CLOUDFLARE_TURN_KEY_ID'] ?? '').trim();
  const token = (process.env['CF_TURN_API_TOKEN'] ?? process.env['CLOUDFLARE_TURN_API_TOKEN'] ?? '').trim();
  if (!keyId || !token) return [];

  const cacheKey = `${keyId}:${token}`;
  if (cfTurnCache && cfTurnCache.cacheKey === cacheKey && Date.now() < cfTurnCache.expiresAt) {
    return cloneIceServers(cfTurnCache.servers);
  }

  if (cfTurnInFlight && cfTurnInFlightKey === cacheKey) {
    return cfTurnInFlight.then((servers) => cloneIceServers(servers));
  }

  const reqPromise = (async (): Promise<IceServerConfig[]> => {
    try {
      const res = await fetch(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
        {
          method: 'POST',
          headers: {
            authorization: `Bearer ${token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ ttl: CF_TURN_CRED_TTL_SEC }),
          signal: AbortSignal.timeout(CF_TURN_TIMEOUT_MS),
        },
      );
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        return [];
      }
      const json: unknown = await res.json();
      const parsed = parseCloudflareTurnIceServers(json);
      if (parsed.length > 0) {
        cfTurnCache = {
          cacheKey,
          servers: cloneIceServers(parsed),
          expiresAt: Date.now() + CF_TURN_CACHE_TTL_MS,
        };
      }
      return parsed;
    } catch {
      return [];
    }
  })();

  cfTurnInFlight = reqPromise;
  cfTurnInFlightKey = cacheKey;
  void reqPromise.finally(() => {
    if (cfTurnInFlight === reqPromise) {
      cfTurnInFlight = null;
      cfTurnInFlightKey = '';
    }
  });
  return reqPromise.then((servers) => cloneIceServers(servers));
}

function cloneIceServer(entry: IceServerConfig): IceServerConfig {
  return {
    urls: Array.isArray(entry.urls) ? [...entry.urls] : entry.urls,
    ...(entry.username !== undefined ? { username: entry.username } : {}),
    ...(entry.credential !== undefined ? { credential: entry.credential } : {}),
  };
}

function cloneIceServers(entries: readonly IceServerConfig[]): IceServerConfig[] {
  return entries.map(cloneIceServer);
}

function buildWebRtcIceConfig(extraTurnServers: readonly IceServerConfig[] = []): {
  hasTurn: boolean;
  iceServers: IceServerConfig[];
  profiles: VoiceServerProfile[];
} {
  const turnServers: IceServerConfig[] = cloneIceServers(extraTurnServers);
  const rawTurn = (process.env['STUDIO_TURN_URLS'] ?? process.env['STUDIO_TURN_URL'] ?? '').trim();
  if (rawTurn) {
    const seen = new Set<string>();
    const turnUrls: string[] = [];
    for (const part of rawTurn.split(',')) {
      const candidate = part.trim();
      if (candidate && TURN_URL_RE.test(candidate) && !seen.has(candidate)) {
        seen.add(candidate);
        turnUrls.push(candidate);
      }
    }
    if (turnUrls.length > 0) {
      turnServers.push({
        urls: turnUrls.length === 1 ? turnUrls[0]! : turnUrls,
        username:
          process.env['STUDIO_TURN_USERNAME']?.trim() ||
          process.env['STUDIO_TURN_USER']?.trim() ||
          '',
        credential:
          process.env['STUDIO_TURN_CREDENTIAL']?.trim() ||
          process.env['STUDIO_TURN_CRED']?.trim() ||
          '',
      });
    }
  }

  const hasTurn = turnServers.length > 0;
  const allIceServers = cloneIceServers([...DEFAULT_STUN_SERVERS, ...turnServers]);
  const profiles: VoiceServerProfile[] = [
    {
      id: 'auto',
      label: 'Авто (лучший)',
      desc: hasTurn ? 'Умный выбор: P2P → TURN → WSS HD' : 'Умный выбор: P2P → WSS HD (24 кГц 10 мс ADPCM)',
      transportPolicy: 'all',
      mode: 'auto',
      iceServers: cloneIceServers([...DEFAULT_STUN_SERVERS, ...turnServers]),
    },
    {
      id: 'ru',
      label: 'РФ · Москва',
      desc: 'Приоритет российских STUN/маршрутов',
      transportPolicy: 'all',
      mode: 'webrtc',
      iceServers: cloneIceServers([
        STUN_SIPNET_RU,
        STUN_SIPNET_NET,
        STUN_CLOUDFLARE,
        ...turnServers,
      ]),
    },
    {
      id: 'eu',
      label: 'Европа · EU',
      desc: 'Cloudflare + DE + Global Anycast',
      transportPolicy: 'all',
      mode: 'webrtc',
      iceServers: cloneIceServers([
        STUN_CLOUDFLARE,
        STUN_TONLINE_DE,
        STUN_TWILIO,
        ...turnServers,
      ]),
    },
    {
      id: 'relay',
      label: hasTurn ? 'TURN Реле (как Discord)' : 'Реле · HD 24 кГц (WSS)',
      desc: hasTurn
        ? 'Обход строгого NAT и мобильных сетей (Opus TURN)'
        : 'Обход строгого CGNAT (24 кГц 10 мс ADPCM по WSS)',
      transportPolicy: hasTurn ? 'relay' : 'all',
      mode: hasTurn ? 'webrtc' : 'wss',
      iceServers: hasTurn ? cloneIceServers([...turnServers, STUN_CLOUDFLARE]) : [],
    },
    {
      id: 'wss',
      label: 'Сервер · WSS HD (TCP)',
      desc: 'Ультрабыстрый 24 кГц 10 мс ADPCM поток через сервер сайта',
      transportPolicy: 'all',
      mode: 'wss',
      iceServers: [],
    },
  ];

  return {
    hasTurn: turnServers.length > 0,
    iceServers: allIceServers,
    profiles,
  };
}

const HF_ALLOWED_REPOS: ReadonlySet<string> = new Set([
  'Xenova/whisper-tiny',
  'briaai/RMBG-1.4',
  'Xenova/modnet',
  'onnx-community/whisper-tiny',
]);
const HF_SEGMENT_RE = /^[A-Za-z0-9._-]+$/;
const HF_UPSTREAM_HOSTS = ['https://huggingface.co', 'https://hf-mirror.com'] as const;
const HF_CONNECT_TIMEOUT_MS = 20_000;
const HF_MAX_REDIRECTS = 4;

const TESSDATA_FILE_RE = /^(rus|eng)\.traineddata\.gz$/;
const TESSDATA_LRU_MAX = 2;
const TESSDATA_MAX_BYTES = 12 * 1024 * 1024;
const TESSDATA_TIMEOUT_MS = 20_000;

function sanitizeHfRelPath(raw: string | undefined): string | null {
  if (!raw || raw.length > 512) return null;
  if (raw.includes('\\') || raw.includes('..') || raw.includes('?') || raw.includes('#')) {
    return null;
  }
  const trimmed = raw.replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  if (!trimmed) return null;
  const segments = trimmed.split('/');
  if (segments.length < 5 || segments[2] !== 'resolve') return null;
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.length > 160 || !HF_SEGMENT_RE.test(seg)) {
      return null;
    }
  }
  const repoId = `${segments[0]}/${segments[1]}`;
  if (!HF_ALLOWED_REPOS.has(repoId)) {
    return null;
  }
  return segments.join('/');
}

interface HfUpstreamResult {
  readonly response: Response;
  readonly controller: AbortController;
}

async function fetchHfUpstream(
  relPath: string,
  method: 'GET' | 'HEAD',
  clientSignal: AbortSignal,
): Promise<HfUpstreamResult | { status: number } | null> {
  let lastStatus: number | null = null;
  for (const host of HF_UPSTREAM_HOSTS) {
    if (clientSignal.aborted) return null;
    const controller = new AbortController();
    const onClientAbort = (): void => controller.abort();
    clientSignal.addEventListener('abort', onClientAbort, { once: true });
    const connectTimer = setTimeout(() => {
      controller.abort(new Error('HF upstream connect timeout'));
    }, HF_CONNECT_TIMEOUT_MS);
    connectTimer.unref?.();

    try {
      let currentUrl = new URL(`${host}/${relPath}`);
      let res: Response | null = null;
      for (let hop = 0; hop <= HF_MAX_REDIRECTS; hop += 1) {
        const nextRes = await fetch(currentUrl.toString(), {
          method,
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'user-agent': 'GigaStudio/1.0',
          },
        });
        if (nextRes.status >= 300 && nextRes.status < 400) {
          const loc = nextRes.headers.get('location');
          await nextRes.body?.cancel().catch(() => {});
          if (!loc || hop === HF_MAX_REDIRECTS) {
            lastStatus = 502;
            res = null;
            break;
          }
          let resolvedTarget: URL;
          try {
            resolvedTarget = new URL(loc, currentUrl);
          } catch {
            lastStatus = 502;
            res = null;
            break;
          }
          const safeNext = await isSafePublicHttpsUrl(resolvedTarget.toString());
          if (!safeNext) {
            lastStatus = 502;
            res = null;
            break;
          }
          currentUrl = safeNext;
          continue;
        }
        res = nextRes;
        break;
      }
      clearTimeout(connectTimer);
      if (!res) {
        clientSignal.removeEventListener('abort', onClientAbort);
        continue;
      }
      if (res.ok) {
        return { response: res, controller };
      }
      lastStatus = res.status;
      await res.body?.cancel().catch(() => {});
      clientSignal.removeEventListener('abort', onClientAbort);
      // 404 on primary huggingface.co is authoritative (e.g. optional probe files); try mirror on 403/429/5xx
      if (host === HF_UPSTREAM_HOSTS[0] && res.status === 404) {
        return { status: 404 };
      }
    } catch {
      clearTimeout(connectTimer);
      clientSignal.removeEventListener('abort', onClientAbort);
      // Try mirror host on network failure / timeout
    }
  }
  return lastStatus !== null ? { status: lastStatus } : null;
}

interface TessdataCacheEntry {
  readonly buffer: Buffer;
  readonly contentType: string;
}

async function fetchTessdataFile(lang: 'rus' | 'eng'): Promise<TessdataCacheEntry | null> {
  const urls = [
    `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${lang}@1/4.0.0_best_int/${lang}.traineddata.gz`,
    `https://unpkg.com/@tesseract.js-data/${lang}@1/4.0.0_best_int/${lang}.traineddata.gz`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(TESSDATA_TIMEOUT_MS),
        headers: {
          'user-agent': 'GigaStudio/1.0',
        },
      });
      if (!res.ok) {
        await res.body?.cancel().catch(() => {});
        continue;
      }
      const buf = await readResponseBufferCapped(res, TESSDATA_MAX_BYTES);
      if (!buf || buf.byteLength < 1024) continue;
      const ct = (res.headers.get('content-type') ?? '').split(';')[0]?.trim() || 'application/gzip';
      return { buffer: buf, contentType: ct };
    } catch {
      // Try next CDN
    }
  }
  return null;
}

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

async function resolveStudioFontPath(fileName: string): Promise<string | null> {
  if (!STUDIO_FONT_FILE_RE.test(fileName)) return null;
  for (const dir of STUDIO_FONTS_DIRS) {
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

function parseIpv6Groups(rawIp: string): number[] | null {
  const ip = rawIp.toLowerCase().split('%')[0] ?? '';
  const doubleColon = ip.split('::');
  if (doubleColon.length > 2) return null;

  const parsePart = (part: string): number[] | null => {
    if (!part) return [];
    const tokens = part.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const tok = tokens[i]!;
      if (tok.includes('.')) {
        if (i !== tokens.length - 1) return null;
        const v4 = tok.split('.').map((p) => Number.parseInt(p, 10));
        if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null;
        }
        out.push(((v4[0]! << 8) | v4[1]!) >>> 0);
        out.push(((v4[2]! << 8) | v4[3]!) >>> 0);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
        out.push(Number.parseInt(tok, 16));
      }
    }
    return out;
  };

  const left = parsePart(doubleColon[0] ?? '');
  if (!left) return null;
  if (doubleColon.length === 1) {
    return left.length === 8 ? left : null;
  }
  const right = parsePart(doubleColon[1] ?? '');
  if (!right) return null;
  const missing = 8 - left.length - right.length;
  if (missing < 1) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isPrivateIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0] ?? '';
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version !== 6) return true;

  const g = parseIpv6Groups(ip);
  if (!g) return true;

  // Unspecified :: and loopback ::1
  if (g.every((v) => v === 0)) return true;
  if (g.slice(0, 7).every((v) => v === 0) && g[7] === 1) return true;

  // IPv4-mapped ::ffff:0:0/96 (covers dotted ::ffff:127.0.0.1 and hex ::ffff:7f00:1 / ::ffff:a9fe:a9fe)
  if (g.slice(0, 5).every((v) => v === 0) && g[5] === 0xffff) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
    return isPrivateIpv4(v4);
  }
  // IPv4-translated ::ffff:0:0:0/96
  if (g.slice(0, 4).every((v) => v === 0) && g[4] === 0xffff && g[5] === 0) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
    return isPrivateIpv4(v4);
  }
  // IPv4-compatible ::a.b.c.d
  if (g.slice(0, 6).every((v) => v === 0) && (g[6]! !== 0 || g[7]! > 1)) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
    return isPrivateIpv4(v4);
  }
  // NAT64 well-known prefix 64:ff9b::/96
  if (g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 0xff}.${g[7]! >> 8}.${g[7]! & 0xff}`;
    return isPrivateIpv4(v4);
  }

  const g0 = g[0]!;
  if ((g0 & 0xfe00) === 0xfc00) return true; // ULA fc00::/7
  if ((g0 & 0xffc0) === 0xfe80) return true; // Link-local fe80::/10
  if ((g0 & 0xffc0) === 0xfec0) return true; // Site-local fec0::/10
  if ((g0 & 0xff00) === 0xff00) return true; // Multicast ff00::/8
  if (g0 === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true; // Discard 100::/64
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
      const craftWebDir = path.join(dir, 'craft-web');
      mkdirSync(craftWebDir, { recursive: true });
      const probePath = path.join(craftWebDir, `.write-probe-${process.pid}`);
      writeFileSync(probePath, 'ok', 'utf8');
      unlinkSync(probePath);
      return dir;
    } catch {
      // e.g. EACCES, EROFS, EPERM on read-only /opt/app in Docker non-root runtime — fall back to os.tmpdir()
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
  const tessdataCache = new Map<string, TessdataCacheEntry>();
  const tessdataInFlight = new Map<string, Promise<TessdataCacheEntry | null>>();

  // ── Локальные WOFF2-шрифты (0 внешних запросов к Google Fonts) ──────────────
  server.get('/assets/fonts/fonts.css', async (_request, reply) => {
    return reply
      .type('text/css; charset=utf-8')
      .header('cache-control', 'public, max-age=86400')
      .header('cross-origin-resource-policy', 'same-origin')
      .send(STUDIO_FONTS_CSS);
  });

  server.get<{ Params: { file: string } }>('/assets/fonts/:file', async (request, reply) => {
    const resolvedPath = await resolveStudioFontPath(request.params.file);
    if (!resolvedPath) {
      return reply.code(404).send({ error: 'Font not found' });
    }
    return reply
      .type('font/woff2')
      .header('cache-control', 'public, max-age=31536000, immutable')
      .header('cross-origin-resource-policy', 'same-origin')
      .send(createReadStream(resolvedPath));
  });

  // ── Installable PWA (Manifest, SVG Icon, Safe Cache-First Service Worker) ───
  server.get('/manifest.webmanifest', async (_request, reply) => {
    return reply
      .type('application/manifest+json; charset=utf-8')
      .header('cache-control', 'public, max-age=86400')
      .send(PWA_MANIFEST_JSON);
  });

  server.get('/assets/pwa-icon.svg', async (_request, reply) => {
    return reply
      .type('image/svg+xml; charset=utf-8')
      .header('cache-control', 'public, max-age=604800')
      .header('cross-origin-resource-policy', 'same-origin')
      .send(PWA_ICON_SVG);
  });

  server.get('/sw.js', async (_request, reply) => {
    return reply
      .type('application/javascript; charset=utf-8')
      .header('cache-control', 'no-cache')
      .send(PWA_SW_JS);
  });

  // ── Конфигурируемые WebRTC ICE/TURN серверы ─────────────────────────────────
  server.get('/api/webrtc/ice', async (_request, reply) => {
    const cfTurnServers = await fetchCloudflareTurnServers();
    const config = buildWebRtcIceConfig(cfTurnServers);
    return reply
      .header('cache-control', 'private, max-age=300')
      .send({
        ok: true,
        hasTurn: config.hasTurn,
        iceServers: config.iceServers,
        profiles: config.profiles,
      });
  });

  // ── Same-Origin HuggingFace AI Model Proxy (strict 4-repo allowlist, streaming) ──
  server.route<{ Params: { '*': string } }>({
    method: ['GET', 'HEAD'],
    url: '/api/studio/hf-proxy/*',
    handler: async (request, reply) => {
      const relPath = sanitizeHfRelPath(request.params['*']);
      if (!relPath) {
        return reply.code(403).send({ error: 'Модель или путь не разрешены прокси.' });
      }

      const clientAbort = new AbortController();
      const onClose = (): void => {
        if (!reply.raw.writableEnded) {
          clientAbort.abort();
        }
      };
      request.raw.on('close', onClose);

      let streaming = false;
      try {
        const method = request.method === 'HEAD' ? 'HEAD' : 'GET';
        const fetched = await fetchHfUpstream(relPath, method, clientAbort.signal);
        if (!fetched) {
          return reply
            .code(502)
            .header('cache-control', 'no-store')
            .send({ error: 'Не удалось загрузить файл AI-модели с HuggingFace и зеркала.' });
        }
        if ('status' in fetched) {
          const code = fetched.status === 404 ? 404 : 502;
          return reply
            .code(code)
            .header('cache-control', 'no-store')
            .send({ error: code === 404 ? 'Файл модели не найден.' : 'Ошибка прокси AI-модели.' });
        }

        const { response, controller } = fetched;
        const contentType = response.headers.get('content-type') ?? 'application/octet-stream';
        const normalizedMime = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
        if (
          normalizedMime === 'text/html' ||
          normalizedMime === 'application/xhtml+xml' ||
          normalizedMime === 'image/svg+xml'
        ) {
          await response.body?.cancel().catch(() => {});
          return reply
            .code(502)
            .header('cache-control', 'no-store')
            .header('x-content-type-options', 'nosniff')
            .send({ error: 'Недопустимый тип контента от upstream AI-модели.' });
        }

        const contentLength = response.headers.get('content-length');
        const etag = response.headers.get('etag');

        reply
          .type(contentType)
          .header('cache-control', 'public, max-age=86400')
          .header('cross-origin-resource-policy', 'same-origin')
          .header('x-content-type-options', 'nosniff');
        if (etag) {
          reply.header('etag', etag);
        }

        if (method === 'HEAD') {
          if (contentLength) {
            reply.header('content-length', contentLength);
          }
          await response.body?.cancel().catch(() => {});
          return reply.send('');
        }

        if (!response.body) {
          return reply.send('');
        }

        if (contentLength && !response.headers.get('content-encoding')) {
          reply.header('content-length', contentLength);
        }

        const nodeStream = Readable.fromWeb(
          response.body as Parameters<typeof Readable.fromWeb>[0],
        );
        const detach = (): void => {
          request.raw.off('close', onClose);
        };
        nodeStream.once('end', detach);
        nodeStream.once('close', detach);
        nodeStream.on('error', () => {
          detach();
          controller.abort();
        });
        streaming = true;
        return reply.send(nodeStream);
      } finally {
        if (!streaming) {
          request.raw.off('close', onClose);
        }
      }
    },
  });

  // ── Same-Origin Tesseract OCR Tessdata Proxy (LRU max 2 files) ──────────────
  server.get<{ Params: { file: string } }>('/api/studio/tessdata/:file', async (request, reply) => {
    const file = request.params.file;
    const match = TESSDATA_FILE_RE.exec(file);
    if (!match?.[1]) {
      return reply.code(404).send({ error: 'Языковой пакет OCR не поддерживается.' });
    }
    const lang = match[1] as 'rus' | 'eng';

    let entry = tessdataCache.get(file);
    if (entry) {
      // Refresh LRU recency
      tessdataCache.delete(file);
      tessdataCache.set(file, entry);
    } else {
      let pending = tessdataInFlight.get(file);
      if (!pending) {
        pending = fetchTessdataFile(lang).finally(() => {
          tessdataInFlight.delete(file);
        });
        tessdataInFlight.set(file, pending);
      }
      const fetched = await pending;
      if (!fetched) {
        return reply
          .code(502)
          .header('cache-control', 'no-store')
          .send({ error: 'Не удалось загрузить словарь OCR.' });
      }
      entry = fetched;
      tessdataCache.delete(file);
      tessdataCache.set(file, entry);
      while (tessdataCache.size > TESSDATA_LRU_MAX) {
        const oldestKey = tessdataCache.keys().next().value;
        if (oldestKey === undefined) break;
        tessdataCache.delete(oldestKey);
      }
    }

    return reply
      .type(entry.contentType)
      .header('content-length', String(entry.buffer.byteLength))
      .header('cache-control', 'public, max-age=604800')
      .header('access-control-allow-origin', '*')
      .header('cross-origin-resource-policy', 'cross-origin')
      .send(entry.buffer);
  });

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
    tessdataCache.clear();
    tessdataInFlight.clear();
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

    if (!closed) {
      heartbeat = setInterval(() => {
        client.write(': ping\n\n');
      }, SSE_HEARTBEAT_MS);
      heartbeat.unref?.();
    }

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
