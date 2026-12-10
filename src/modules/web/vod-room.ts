import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { SERVER_CREDIT } from './art.js';
import { escape } from './render.js';

export interface VodPoint {
  x: number;
  y: number;
}

export type VodTool = 'pen' | 'arrow' | 'circle';

export interface VodAnnotation {
  id: string;
  tool: VodTool;
  color: string;
  width: number;
  timeSec: number;
  pts: VodPoint[];
}

export type VodMarkerKind = 'mistake' | 'highlight' | 'note';

export interface VodMarker {
  id: string;
  timeSec: number;
  kind: VodMarkerKind;
  text: string;
  author: string;
}

export type VodReplaySide = 'amber' | 'sapphire' | 'radiant' | 'dire';

export interface VodReplayPlayer {
  slot: number;
  name: string;
  heroName: string;
  side: VodReplaySide;
  kills?: number;
  deaths?: number;
  assists?: number;
}

export interface VodReplayToken {
  s: number;
  x: number;
  y: number;
  hp: number;
  mhp: number;
  a: number;
}

export interface VodReplayFrame {
  t: number;
  p: VodReplayToken[];
}

export interface VodReplayEpisode {
  id: string;
  kind: string;
  startSec: number;
  pauseSec: number;
  endSec: number;
  timeLabel?: string;
  title: string;
  detail?: string;
  advice?: string;
  demoCommand?: string;
  pos?: VodPoint | null;
}

export interface VodReplayFilm {
  schemaVersion: 1;
  game?: string;
  matchId?: number;
  durationSec: number;
  mapRadius: number;
  mapImageUrl?: string;
  players: VodReplayPlayer[];
  frames: VodReplayFrame[];
  episodes?: VodReplayEpisode[];
}

export interface VodRoomState {
  version: number;
  title: string;
  mode: 'video' | 'replay';
  mediaUrl: string | null;
  playing: boolean;
  timeSec: number;
  rate: number;
  updatedAtMs: number;
  annotations: VodAnnotation[];
  markers: VodMarker[];
}

const ROOM_ID_RE = /^[a-zA-Z0-9_-]{4,24}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/;
const ALLOWED_RATES: readonly number[] = [0.25, 0.5, 1, 1.5, 2, 4];
const ALLOWED_TOOLS = new Set<VodTool>(['pen', 'arrow', 'circle']);
const ALLOWED_MARKER_KINDS = new Set<VodMarkerKind>(['mistake', 'highlight', 'note']);

const DEFAULT_TITLE = 'Разбор катки';
const DEFAULT_AUTHOR = 'Игрок';
const MAX_TITLE_LEN = 80;
const MAX_ID_LEN = 40;
const MAX_CLIENT_ID_LEN = 48;
const MAX_URL_LEN = 2048;
const MAX_TIME_SEC = 86_400;
const MAX_ANNOTATIONS = 150;
const MAX_ANNOTATION_POINTS = 200;
const MAX_MARKERS = 120;
const MAX_MARKER_TEXT_LEN = 140;
const MAX_AUTHOR_LEN = 28;
const MAX_SCAN_ITEMS = 500;

const MAX_REPLAY_PLAYERS = 32;
const MAX_REPLAY_FRAMES = 12_000;
const MAX_REPLAY_EPISODES = 200;
const MAX_WORLD_COORD = 100_000;
const DEFAULT_DOTA_RADIUS = 8_288;
const DEFAULT_DEADLOCK_RADIUS = 10_752;

const MAX_ROOMS = 150;
const ROOM_TTL_MS = 6 * 60 * 60 * 1_000;
const MAX_REPLAY_BYTES = 2 * 1024 * 1024;
const REPLAY_BODY_LIMIT = 2_500_000;
const MAX_SYNC_BYTES = 262_144;
const MAX_CURSOR_BYTES = 4_096;
const MAX_PEERS_PER_ROOM = 40;
const HEARTBEAT_MS = 20_000;

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Unbounded:wght@500;600;700&display=swap" media="print" onload="this.media='all'">`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, factor: number): number {
  return Math.round(value * factor) / factor;
}

function hasControlOrSpace(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 32 || code === 127) return true;
  }
  return false;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    out += code < 32 || code === 127 ? ' ' : value.charAt(i);
  }
  return out.trim().slice(0, maxLen).trim();
}

function safeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL_LEN || hasControlOrSpace(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function sanitizeAnnotation(raw: unknown): VodAnnotation | null {
  if (!isRecord(raw)) return null;
  const id = cleanText(raw.id, MAX_ID_LEN);
  if (!id) return null;
  if (typeof raw.tool !== 'string' || !ALLOWED_TOOLS.has(raw.tool as VodTool)) return null;
  if (typeof raw.color !== 'string' || !HEX_COLOR_RE.test(raw.color)) return null;
  if (typeof raw.timeSec !== 'number' || !Number.isFinite(raw.timeSec)) return null;
  if (!Array.isArray(raw.pts) || raw.pts.length === 0) return null;

  const widthRaw = typeof raw.width === 'number' && Number.isFinite(raw.width) ? raw.width : 3;
  const pts: VodPoint[] = [];
  const limit = Math.min(raw.pts.length, MAX_ANNOTATION_POINTS);
  for (let i = 0; i < limit; i += 1) {
    const pt = raw.pts[i];
    if (!isRecord(pt)) continue;
    if (typeof pt.x !== 'number' || !Number.isFinite(pt.x)) continue;
    if (typeof pt.y !== 'number' || !Number.isFinite(pt.y)) continue;
    pts.push({
      x: roundTo(clamp(pt.x, 0, 1), 10_000),
      y: roundTo(clamp(pt.y, 0, 1), 10_000),
    });
  }
  if (pts.length === 0) return null;

  return {
    id,
    tool: raw.tool as VodTool,
    color: raw.color.toLowerCase(),
    width: roundTo(clamp(widthRaw, 1, 24), 10),
    timeSec: roundTo(clamp(raw.timeSec, 0, MAX_TIME_SEC), 1_000),
    pts,
  };
}

function sanitizeMarker(raw: unknown): VodMarker | null {
  if (!isRecord(raw)) return null;
  const id = cleanText(raw.id, MAX_ID_LEN);
  if (!id) return null;
  if (typeof raw.timeSec !== 'number' || !Number.isFinite(raw.timeSec)) return null;
  if (typeof raw.kind !== 'string' || !ALLOWED_MARKER_KINDS.has(raw.kind as VodMarkerKind)) return null;
  const text = cleanText(raw.text, MAX_MARKER_TEXT_LEN);
  if (!text) return null;
  const author = cleanText(raw.author, MAX_AUTHOR_LEN) || DEFAULT_AUTHOR;

  return {
    id,
    timeSec: roundTo(clamp(raw.timeSec, 0, MAX_TIME_SEC), 1_000),
    kind: raw.kind as VodMarkerKind,
    text,
    author,
  };
}

function normalizeReplaySide(raw: unknown, slot: number): VodReplaySide {
  if (typeof raw === 'string') {
    const low = raw.trim().toLowerCase();
    if (low === 'amber' || low === 'sapphire' || low === 'radiant' || low === 'dire') return low;
  }
  return slot % 2 === 0 ? 'amber' : 'sapphire';
}

export function sanitizeVodRoomId(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  return ROOM_ID_RE.test(raw) ? raw : null;
}

export function generateVodRoomId(): string {
  return randomBytes(6).toString('base64url');
}

export function createDefaultVodState(title?: string): VodRoomState {
  const clean = cleanText(title, MAX_TITLE_LEN);
  return {
    version: 1,
    title: clean || DEFAULT_TITLE,
    mode: 'video',
    mediaUrl: null,
    playing: false,
    timeSec: 0,
    rate: 1,
    updatedAtMs: Date.now(),
    annotations: [],
    markers: [],
  };
}

export function sanitizeVodPatch(raw: unknown): Partial<VodRoomState> | null {
  if (!isRecord(raw)) return null;
  const patch: Partial<VodRoomState> = {};
  let hasField = false;

  if (typeof raw.title === 'string') {
    const title = cleanText(raw.title, MAX_TITLE_LEN);
    if (title) {
      patch.title = title;
      hasField = true;
    }
  }

  if (raw.mode === 'video' || raw.mode === 'replay') {
    patch.mode = raw.mode;
    hasField = true;
  }

  if (raw.mediaUrl === null || raw.mediaUrl === '') {
    patch.mediaUrl = null;
    hasField = true;
  } else if (typeof raw.mediaUrl === 'string') {
    const safe = safeHttpUrl(raw.mediaUrl);
    if (safe) {
      patch.mediaUrl = safe;
      hasField = true;
    }
  }

  if (typeof raw.playing === 'boolean') {
    patch.playing = raw.playing;
    hasField = true;
  }

  if (typeof raw.timeSec === 'number' && Number.isFinite(raw.timeSec)) {
    patch.timeSec = roundTo(clamp(raw.timeSec, 0, MAX_TIME_SEC), 1_000);
    hasField = true;
  }

  if (typeof raw.rate === 'number' && ALLOWED_RATES.includes(raw.rate)) {
    patch.rate = raw.rate;
    hasField = true;
  }

  if (Array.isArray(raw.annotations)) {
    const annotations: VodAnnotation[] = [];
    const scanLimit = Math.min(raw.annotations.length, MAX_SCAN_ITEMS);
    for (let i = 0; i < scanLimit && annotations.length < MAX_ANNOTATIONS; i += 1) {
      const item = sanitizeAnnotation(raw.annotations[i]);
      if (item) annotations.push(item);
    }
    patch.annotations = annotations;
    hasField = true;
  }

  if (Array.isArray(raw.markers)) {
    const markers: VodMarker[] = [];
    const scanLimit = Math.min(raw.markers.length, MAX_SCAN_ITEMS);
    for (let i = 0; i < scanLimit && markers.length < MAX_MARKERS; i += 1) {
      const item = sanitizeMarker(raw.markers[i]);
      if (item) markers.push(item);
    }
    patch.markers = markers;
    hasField = true;
  }

  return hasField ? patch : null;
}

export function sanitizeReplayFilm(raw: unknown): VodReplayFilm | null {
  if (!isRecord(raw)) return null;
  if (raw.schemaVersion !== 1) return null;
  if (!Array.isArray(raw.players) || raw.players.length === 0) return null;
  if (!Array.isArray(raw.frames)) return null;

  const players: VodReplayPlayer[] = [];
  const playerLimit = Math.min(raw.players.length, MAX_REPLAY_PLAYERS);
  for (let i = 0; i < playerLimit; i += 1) {
    const entry = raw.players[i];
    if (!isRecord(entry)) continue;
    const slot =
      typeof entry.slot === 'number' && Number.isInteger(entry.slot) && entry.slot >= 0 && entry.slot <= 127
        ? entry.slot
        : i;
    const player: VodReplayPlayer = {
      slot,
      name: cleanText(entry.name, 48) || `${DEFAULT_AUTHOR} ${slot}`,
      heroName: cleanText(entry.heroName, 48) || `H${slot}`,
      side: normalizeReplaySide(entry.side, slot),
    };
    if (typeof entry.kills === 'number' && Number.isFinite(entry.kills) && entry.kills >= 0) {
      player.kills = Math.round(clamp(entry.kills, 0, 999));
    }
    if (typeof entry.deaths === 'number' && Number.isFinite(entry.deaths) && entry.deaths >= 0) {
      player.deaths = Math.round(clamp(entry.deaths, 0, 999));
    }
    if (typeof entry.assists === 'number' && Number.isFinite(entry.assists) && entry.assists >= 0) {
      player.assists = Math.round(clamp(entry.assists, 0, 999));
    }
    players.push(player);
  }
  if (players.length === 0) return null;

  const frames: VodReplayFrame[] = [];
  const frameLimit = Math.min(raw.frames.length, MAX_REPLAY_FRAMES);
  let sorted = true;
  let prevT = -1;
  for (let i = 0; i < frameLimit; i += 1) {
    const frameRaw = raw.frames[i];
    if (!isRecord(frameRaw)) continue;
    if (typeof frameRaw.t !== 'number' || !Number.isFinite(frameRaw.t) || frameRaw.t < 0) continue;
    if (!Array.isArray(frameRaw.p)) continue;
    const t = roundTo(clamp(frameRaw.t, 0, MAX_TIME_SEC), 1_000);
    if (t < prevT) sorted = false;
    prevT = t;

    const tokens: VodReplayToken[] = [];
    const tokenLimit = Math.min(frameRaw.p.length, MAX_REPLAY_PLAYERS);
    for (let j = 0; j < tokenLimit; j += 1) {
      const tk = frameRaw.p[j];
      if (!isRecord(tk)) continue;
      if (typeof tk.s !== 'number' || !Number.isInteger(tk.s)) continue;
      if (typeof tk.x !== 'number' || !Number.isFinite(tk.x)) continue;
      if (typeof tk.y !== 'number' || !Number.isFinite(tk.y)) continue;
      const hp = typeof tk.hp === 'number' && Number.isFinite(tk.hp) ? Math.round(clamp(tk.hp, 0, 1_000_000)) : 100;
      const mhpRaw =
        typeof tk.mhp === 'number' && Number.isFinite(tk.mhp) ? Math.round(clamp(tk.mhp, 1, 1_000_000)) : Math.max(1, hp);
      tokens.push({
        s: tk.s,
        x: roundTo(clamp(tk.x, -MAX_WORLD_COORD, MAX_WORLD_COORD), 10),
        y: roundTo(clamp(tk.y, -MAX_WORLD_COORD, MAX_WORLD_COORD), 10),
        hp,
        mhp: Math.max(1, mhpRaw),
        a: tk.a === 0 || tk.a === false ? 0 : 1,
      });
    }
    frames.push({ t, p: tokens });
  }
  if (raw.frames.length > 0 && frames.length === 0) return null;
  if (!sorted) frames.sort((a, b) => a.t - b.t);

  const game = cleanText(raw.game, 24).toLowerCase();
  const inferredDota =
    game.includes('dota') || players.some((p) => p.side === 'radiant' || p.side === 'dire');
  const lastFrame = frames[frames.length - 1];
  const durationSec =
    typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec) && raw.durationSec >= 0
      ? roundTo(clamp(raw.durationSec, 0, MAX_TIME_SEC), 1_000)
      : (lastFrame?.t ?? 0);
  const mapRadius =
    typeof raw.mapRadius === 'number' && Number.isFinite(raw.mapRadius) && raw.mapRadius >= 100 && raw.mapRadius <= MAX_WORLD_COORD
      ? roundTo(raw.mapRadius, 10)
      : inferredDota
        ? DEFAULT_DOTA_RADIUS
        : DEFAULT_DEADLOCK_RADIUS;

  const film: VodReplayFilm = {
    schemaVersion: 1,
    durationSec,
    mapRadius,
    players,
    frames,
  };

  if (game) film.game = game;
  if (typeof raw.matchId === 'number' && Number.isInteger(raw.matchId) && raw.matchId >= 0) {
    film.matchId = raw.matchId;
  }
  const mapImageUrl = safeHttpUrl(raw.mapImageUrl);
  if (mapImageUrl) film.mapImageUrl = mapImageUrl;

  if (Array.isArray(raw.episodes)) {
    const episodes: VodReplayEpisode[] = [];
    const epLimit = Math.min(raw.episodes.length, MAX_REPLAY_EPISODES);
    for (let i = 0; i < epLimit; i += 1) {
      const epRaw = raw.episodes[i];
      if (!isRecord(epRaw)) continue;
      const pauseRaw = typeof epRaw.pauseSec === 'number' && Number.isFinite(epRaw.pauseSec) ? epRaw.pauseSec : null;
      const startRaw = typeof epRaw.startSec === 'number' && Number.isFinite(epRaw.startSec) ? epRaw.startSec : null;
      const endRaw = typeof epRaw.endSec === 'number' && Number.isFinite(epRaw.endSec) ? epRaw.endSec : null;
      const baseSec = startRaw ?? pauseRaw ?? 0;
      const startSec = roundTo(clamp(baseSec, 0, MAX_TIME_SEC), 1_000);
      const pauseSec = roundTo(clamp(pauseRaw ?? startSec, 0, MAX_TIME_SEC), 1_000);
      const endSec = roundTo(clamp(endRaw ?? Math.min(MAX_TIME_SEC, pauseSec + 5), startSec, MAX_TIME_SEC), 1_000);

      const episode: VodReplayEpisode = {
        id: cleanText(epRaw.id, 48) || `ep-${i + 1}`,
        kind: cleanText(epRaw.kind, 24).toLowerCase() || 'note',
        startSec,
        pauseSec,
        endSec,
        title: cleanText(epRaw.title, 120) || 'Момент',
      };
      const timeLabel = cleanText(epRaw.timeLabel, 16);
      if (timeLabel) episode.timeLabel = timeLabel;
      const detail = cleanText(epRaw.detail, 280);
      if (detail) episode.detail = detail;
      const advice = cleanText(epRaw.advice, 280);
      if (advice) episode.advice = advice;
      const demoCommand = cleanText(epRaw.demoCommand, 120);
      if (demoCommand) episode.demoCommand = demoCommand;
      if (
        isRecord(epRaw.pos) &&
        typeof epRaw.pos.x === 'number' &&
        Number.isFinite(epRaw.pos.x) &&
        typeof epRaw.pos.y === 'number' &&
        Number.isFinite(epRaw.pos.y)
      ) {
        episode.pos = {
          x: roundTo(clamp(epRaw.pos.x, -MAX_WORLD_COORD, MAX_WORLD_COORD), 10),
          y: roundTo(clamp(epRaw.pos.y, -MAX_WORLD_COORD, MAX_WORLD_COORD), 10),
        };
      }
      episodes.push(episode);
    }
    film.episodes = episodes;
  }

  return film;
}

export const VOD_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';
  var bootEl = document.getElementById('vodBoot');
  if (!bootEl) return;
  var boot;
  try {
    boot = JSON.parse(bootEl.textContent || '{}');
  } catch (_) {
    return;
  }

  var roomId = String(boot.roomId || '');
  if (!roomId) return;
  var apiBase = '/api/vod/' + encodeURIComponent(roomId);
  var shareUrl = typeof boot.shareUrl === 'string' && boot.shareUrl.indexOf('http') === 0
    ? boot.shareUrl
    : window.location.href;
  var clientId = 'c-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  var DOTA_MINIMAP_URL = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/minimap/minimap.png';
  var DRIFT_THRESHOLD = 0.45;
  var ANNOTATION_WINDOW = 4;
  var CURSOR_TTL_MS = 3500;
  var MAX_REPLAY_BYTES = 2 * 1024 * 1024;
  var MAX_POINTS = 200;
  var NICK_STORAGE_KEY = 'gigavod_nick';

  var els = {
    title: document.getElementById('vodTitle'),
    peers: document.getElementById('vodPeers'),
    nick: document.getElementById('vodNick'),
    copyLink: document.getElementById('vodCopyLink'),
    exportPng: document.getElementById('vodExportPng'),
    localFile: document.getElementById('vodLocalFile'),
    mediaUrl: document.getElementById('vodMediaUrl'),
    loadUrl: document.getElementById('vodLoadUrl'),
    replayFile: document.getElementById('vodReplayFile'),
    status: document.getElementById('vodStatus'),
    stage: document.getElementById('vodStage'),
    video: document.getElementById('vodVideo'),
    replayCanvas: document.getElementById('vodReplayCanvas'),
    drawCanvas: document.getElementById('vodDrawCanvas'),
    empty: document.getElementById('vodEmpty'),
    alwaysShow: document.getElementById('vodAlwaysShow'),
    undo: document.getElementById('vodUndo'),
    clear: document.getElementById('vodClear'),
    play: document.getElementById('vodPlay'),
    stepBack: document.getElementById('vodStepBack'),
    stepFwd: document.getElementById('vodStepFwd'),
    scrub: document.getElementById('vodScrub'),
    clock: document.getElementById('vodClock'),
    episodesWrap: document.getElementById('vodEpisodesWrap'),
    episodesList: document.getElementById('vodEpisodesList'),
    markerForm: document.getElementById('vodMarkerForm'),
    markerText: document.getElementById('vodMarkerText'),
    markerList: document.getElementById('vodMarkerList'),
    markerCount: document.getElementById('vodMarkerCount'),
    exportMd: document.getElementById('vodExportMd')
  };

  var toolButtons = Array.prototype.slice.call(document.querySelectorAll('[data-tool]'));
  var colorButtons = Array.prototype.slice.call(document.querySelectorAll('[data-color]'));
  var rateButtons = Array.prototype.slice.call(document.querySelectorAll('[data-rate]'));
  var kindButtons = Array.prototype.slice.call(document.querySelectorAll('[data-kind]'));

  var drawCtx = els.drawCanvas ? els.drawCanvas.getContext('2d') : null;
  var replayCtx = els.replayCanvas ? els.replayCanvas.getContext('2d') : null;

  var state = boot.state || {
    version: 1,
    title: 'Разбор катки',
    mode: 'video',
    mediaUrl: null,
    playing: false,
    timeSec: 0,
    rate: 1,
    updatedAtMs: Date.now(),
    annotations: [],
    markers: []
  };
  var hasReplay = Boolean(boot.hasReplay);
  var film = null;
  var playerMap = {};
  var minimapImg = null;
  var minimapSrc = '';
  var minimapReady = false;
  var activeEpisodeId = null;

  var tool = 'arrow';
  var color = '#c8ff2e';
  var markerKind = 'mistake';
  var alwaysShow = false;
  var drawing = null;
  var peers = {};

  var localBlobUrl = null;
  var localFileName = '';
  var loadedRemoteUrl = null;
  var videoTriedCors = false;
  var pendingSeek = null;
  var replayTime = Number(state.timeSec) || 0;
  var scrubbing = false;
  var lastScrubSyncMs = 0;
  var lastCursorSentMs = 0;
  var lastCursorX = -1;
  var lastCursorY = -1;
  var lastRafMs = 0;
  var stageW = 960;
  var stageH = 540;
  var statusTimer = null;

  function setStatus(msg, isError) {
    if (!els.status) return;
    els.status.textContent = msg || '';
    els.status.className = 'vod-status' + (isError ? ' err' : '');
    if (statusTimer) clearTimeout(statusTimer);
    if (msg) {
      statusTimer = setTimeout(function () {
        if (els.status && els.status.textContent === msg) els.status.textContent = '';
      }, 6500);
    }
  }

  function clearNode(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function clampNum(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function fmtTime(sec) {
    var s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var r = s % 60;
    var mm = (h > 0 && m < 10 ? '0' : '') + m;
    var ss = (r < 10 ? '0' : '') + r;
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function makeId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 9);
  }

  function getNick() {
    var val = els.nick ? els.nick.value.trim().slice(0, 28) : '';
    return val || 'Игрок';
  }

  function initNick() {
    if (!els.nick) return;
    try {
      var saved = localStorage.getItem(NICK_STORAGE_KEY);
      if (saved) els.nick.value = saved.slice(0, 28);
    } catch (_) {
      // Storage unavailable
    }
    els.nick.addEventListener('input', function () {
      try {
        localStorage.setItem(NICK_STORAGE_KEY, els.nick.value.trim().slice(0, 28));
      } catch (_) {
        // Storage unavailable
      }
    });
  }

  function getDuration() {
    if (state.mode === 'replay') {
      if (!film) return 0;
      if (film.durationSec > 0) return film.durationSec;
      var fr = film.frames;
      return fr && fr.length ? fr[fr.length - 1].t : 0;
    }
    if (els.video && Number.isFinite(els.video.duration) && els.video.duration > 0) {
      return els.video.duration;
    }
    return 0;
  }

  function getCurrentTime() {
    if (state.mode === 'replay') return replayTime;
    if (els.video && Number.isFinite(els.video.currentTime)) return els.video.currentTime;
    return state.timeSec || 0;
  }

  function setLocalTime(sec) {
    var dur = getDuration();
    var target = clampNum(Number.isFinite(sec) ? sec : 0, 0, dur > 0 ? dur : 86400);
    if (state.mode === 'replay') {
      replayTime = target;
      return;
    }
    if (!els.video) return;
    if (els.video.readyState >= 1) {
      try {
        els.video.currentTime = target;
      } catch (_) {
        pendingSeek = target;
      }
    } else {
      pendingSeek = target;
    }
  }

  function hasVideoLoaded() {
    return Boolean(localBlobUrl || loadedRemoteUrl);
  }

  function updatePeersLabel(count) {
    if (!els.peers) return;
    var n = Math.max(1, Number(count) || 1);
    clearNode(els.peers);
    var dot = document.createElement('span');
    dot.className = 'vod-dot';
    els.peers.appendChild(dot);
    els.peers.appendChild(document.createTextNode(n + ' в комнате'));
  }

  function updateStageVisibility() {
    var isReplay = state.mode === 'replay';
    if (els.video) els.video.hidden = isReplay || !hasVideoLoaded();
    if (els.replayCanvas) els.replayCanvas.hidden = !isReplay;
    if (els.empty) els.empty.hidden = isReplay || hasVideoLoaded();
    if (els.episodesWrap) {
      els.episodesWrap.hidden = !(isReplay && film && Array.isArray(film.episodes) && film.episodes.length > 0);
    }
  }

  function updateControls() {
    if (els.play) {
      els.play.textContent = state.playing ? '❚❚' : '▶';
      els.play.setAttribute('aria-label', state.playing ? 'Пауза' : 'Воспроизвести');
    }
    rateButtons.forEach(function (btn) {
      var r = parseFloat(btn.getAttribute('data-rate') || '1');
      btn.classList.toggle('active', r === state.rate);
    });
    toolButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tool') === tool);
    });
    colorButtons.forEach(function (btn) {
      btn.classList.toggle('active', (btn.getAttribute('data-color') || '').toLowerCase() === color);
    });
    kindButtons.forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-kind') === markerKind);
    });
    if (els.undo) els.undo.disabled = !state.annotations || state.annotations.length === 0;
    if (els.clear) els.clear.disabled = !state.annotations || state.annotations.length === 0;
    updateStageVisibility();
  }

  function syncClockAndScrub() {
    var cur = getCurrentTime();
    var dur = getDuration();
    if (els.clock) els.clock.textContent = fmtTime(cur) + ' / ' + fmtTime(dur);
    if (els.scrub && !scrubbing) {
      var maxVal = dur > 0 ? dur : Math.max(100, Math.ceil(cur));
      if (parseFloat(els.scrub.max) !== maxVal) els.scrub.max = String(maxVal);
      els.scrub.value = String(clampNum(cur, 0, maxVal));
    }
  }

  function loadRemoteVideo(url) {
    if (!els.video) return;
    if (localBlobUrl) {
      URL.revokeObjectURL(localBlobUrl);
      localBlobUrl = null;
      localFileName = '';
    }
    loadedRemoteUrl = url;
    if (!url) {
      els.video.removeAttribute('src');
      els.video.load();
      updateStageVisibility();
      return;
    }
    videoTriedCors = true;
    els.video.crossOrigin = 'anonymous';
    els.video.src = url;
    els.video.playbackRate = state.rate || 1;
    els.video.load();
    updateStageVisibility();
  }

  function loadLocalVideo(file) {
    if (!els.video || !file) return;
    if (localBlobUrl) URL.revokeObjectURL(localBlobUrl);
    loadedRemoteUrl = null;
    videoTriedCors = false;
    els.video.removeAttribute('crossorigin');
    localBlobUrl = URL.createObjectURL(file);
    localFileName = file.name || 'clip';
    pendingSeek = 0;
    els.video.src = localBlobUrl;
    els.video.playbackRate = state.rate || 1;
    els.video.load();
    state.mode = 'video';
    state.playing = false;
    state.timeSec = 0;
    updateControls();
    setStatus('Локальное видео: ' + localFileName + ' (участникам нужно открыть тот же файл).', false);
    sendSync({ mode: 'video', playing: false, timeSec: 0 });
  }

  function isDotaFilm(f) {
    if (!f) return false;
    if (typeof f.game === 'string' && f.game.toLowerCase().indexOf('dota') !== -1) return true;
    if (Array.isArray(f.players)) {
      for (var i = 0; i < f.players.length; i += 1) {
        if (f.players[i].side === 'radiant' || f.players[i].side === 'dire') return true;
      }
    }
    return !f.mapImageUrl && f.mapRadius <= 8600;
  }

  function loadMinimapForFilm(f) {
    var nextSrc = '';
    if (f && typeof f.mapImageUrl === 'string' && f.mapImageUrl) {
      nextSrc = f.mapImageUrl;
    } else if (isDotaFilm(f)) {
      nextSrc = DOTA_MINIMAP_URL;
    }
    if (nextSrc === minimapSrc) return;
    minimapSrc = nextSrc;
    minimapReady = false;
    minimapImg = null;
    if (!nextSrc) return;
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      if (minimapSrc === nextSrc) {
        minimapImg = img;
        minimapReady = true;
      }
    };
    img.onerror = function () {
      if (minimapSrc === nextSrc) {
        minimapImg = null;
        minimapReady = false;
      }
    };
    img.src = nextSrc;
  }

  function renderEpisodes() {
    if (!els.episodesList) return;
    clearNode(els.episodesList);
    if (!film || !Array.isArray(film.episodes) || !film.episodes.length) {
      updateStageVisibility();
      return;
    }
    film.episodes.forEach(function (ep) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vod-ep' + (ep.id === activeEpisodeId ? ' active' : '');
      var badge = document.createElement('span');
      badge.className = 'vod-ep-time';
      badge.textContent = ep.timeLabel || fmtTime(ep.pauseSec || ep.startSec || 0);
      var lbl = document.createElement('span');
      lbl.className = 'vod-ep-title';
      lbl.textContent = ep.title || 'Момент';
      btn.appendChild(badge);
      btn.appendChild(lbl);
      btn.addEventListener('click', function () {
        activeEpisodeId = ep.id;
        var target = Number.isFinite(ep.startSec) ? ep.startSec : (ep.pauseSec || 0);
        replayTime = target;
        state.mode = 'replay';
        state.timeSec = target;
        state.playing = true;
        renderEpisodes();
        updateControls();
        sendSync({ mode: 'replay', timeSec: target, playing: true });
      });
      els.episodesList.appendChild(btn);
    });
    updateStageVisibility();
  }

  function applyFilm(nextFilm) {
    film = nextFilm;
    hasReplay = Boolean(nextFilm);
    playerMap = {};
    if (film && Array.isArray(film.players)) {
      film.players.forEach(function (p) { playerMap[p.slot] = p; });
    }
    loadMinimapForFilm(film);
    renderEpisodes();
    syncClockAndScrub();
  }

  function fetchReplay() {
    fetch(apiBase + '/replay', { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && data.schemaVersion === 1) applyFilm(data);
      })
      .catch(function () {
        setStatus('Не удалось загрузить 2D-реплей комнаты.', true);
      });
  }

  function uploadReplayFile(file) {
    if (!file) return;
    if (file.size > MAX_REPLAY_BYTES) {
      setStatus('Файл реплея больше 2 МБ — ужми шаг кадров в CLI.', true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (_) {
        setStatus('Некорректный JSON файл.', true);
        return;
      }
      if (!parsed || parsed.schemaVersion !== 1 || !Array.isArray(parsed.players)) {
        setStatus('Нужен компактный JSON (schemaVersion: 1) от gigalock-replay / gigadota-replay.', true);
        return;
      }
      setStatus('Загрузка 2D-реплея в комнату…', false);
      fetch(apiBase + '/replay', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: text
      })
        .then(function (res) {
          if (res.status === 413) throw new Error('Файл превышает лимит 2 МБ.');
          if (!res.ok) throw new Error('Сервер отклонил JSON реплея.');
          return res.json();
        })
        .then(function (resData) {
          applyFilm(parsed);
          if (resData && resData.state) applyRemoteState(resData.state, null, true);
          setStatus('2D-реплей загружен для всей комнаты (' + (parsed.frames ? parsed.frames.length : 0) + ' кадр.).', false);
        })
        .catch(function (err) {
          setStatus(err && err.message ? err.message : 'Ошибка загрузки реплея.', true);
        });
    };
    reader.readAsText(file);
  }

  function kindLabel(kind) {
    if (kind === 'mistake') return 'Ошибка';
    if (kind === 'highlight') return 'Хайлайт';
    return 'Заметка';
  }

  function renderMarkers() {
    if (!els.markerList) return;
    clearNode(els.markerList);
    var items = (state.markers || []).slice().sort(function (a, b) { return a.timeSec - b.timeSec; });
    if (els.markerCount) els.markerCount.textContent = String(items.length);
    if (!items.length) {
      var empty = document.createElement('p');
      empty.className = 'vod-mempty';
      empty.textContent = 'Поставь паузу на важном моменте и добавь первую метку разбора.';
      els.markerList.appendChild(empty);
      return;
    }
    items.forEach(function (m) {
      var row = document.createElement('div');
      row.className = 'vod-mrow kind-' + m.kind;
      row.tabIndex = 0;
      row.setAttribute('role', 'button');

      var head = document.createElement('div');
      head.className = 'vod-mhead';
      var left = document.createElement('div');
      left.className = 'vod-mmeta';
      var ts = document.createElement('span');
      ts.className = 'vod-mts';
      ts.textContent = fmtTime(m.timeSec);
      var tag = document.createElement('span');
      tag.className = 'vod-mtag kind-' + m.kind;
      tag.textContent = kindLabel(m.kind);
      var author = document.createElement('span');
      author.className = 'vod-mauthor';
      author.textContent = m.author;
      left.appendChild(ts);
      left.appendChild(tag);
      left.appendChild(author);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'vod-mdel';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Удалить метку');
      del.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var next = (state.markers || []).filter(function (x) { return x.id !== m.id; });
        state.markers = next;
        renderMarkers();
        sendSync({ markers: next });
      });

      head.appendChild(left);
      head.appendChild(del);

      var body = document.createElement('div');
      body.className = 'vod-mtext';
      body.textContent = m.text;

      row.appendChild(head);
      row.appendChild(body);
      row.addEventListener('click', function () { jumpToTime(m.timeSec); });
      row.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          jumpToTime(m.timeSec);
        }
      });
      els.markerList.appendChild(row);
    });
  }

  function jumpToTime(sec) {
    var dur = getDuration();
    var target = clampNum(sec, 0, dur > 0 ? dur : 86400);
    state.timeSec = target;
    state.updatedAtMs = Date.now();
    setLocalTime(target);
    syncClockAndScrub();
    sendSync({ timeSec: target, playing: state.playing });
  }

  function sendSync(patch) {
    fetch(apiBase + '/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ clientId: clientId, patch: patch })
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && data.state && data.state.version > state.version) {
          state.version = data.state.version;
          state.updatedAtMs = data.state.updatedAtMs;
        }
      })
      .catch(function () {
        setStatus('Потеряна связь при синхронизации.', true);
      });
  }

  function sendCursor(x, y, active) {
    var now = Date.now();
    if (active) {
      if (now - lastCursorSentMs < 65) return;
      if (Math.hypot(x - lastCursorX, y - lastCursorY) < 0.004) return;
    }
    lastCursorSentMs = now;
    lastCursorX = x;
    lastCursorY = y;
    fetch(apiBase + '/cursor', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        clientId: clientId,
        name: getNick(),
        color: color,
        x: clampNum(x, 0, 1),
        y: clampNum(y, 0, 1),
        active: active
      })
    }).catch(function () {
      // Ignore transient cursor drops
    });
  }

  function applyRemoteState(next, senderId, force) {
    if (!next) return;
    if (!force && typeof next.version === 'number' && next.version < state.version) return;
    var isEcho = !force && senderId === clientId;
    var prevMediaUrl = state.mediaUrl;
    state = next;

    if (els.title && document.activeElement !== els.title && els.title.value !== state.title) {
      els.title.value = state.title;
      document.title = state.title + ' — GigaVOD Room';
    }
    if (els.mediaUrl && document.activeElement !== els.mediaUrl && state.mediaUrl !== prevMediaUrl) {
      els.mediaUrl.value = state.mediaUrl || '';
    }
    if (state.mediaUrl && state.mediaUrl !== loadedRemoteUrl) {
      loadRemoteVideo(state.mediaUrl);
    } else if (state.mediaUrl === null && prevMediaUrl !== null && loadedRemoteUrl) {
      loadRemoteVideo(null);
    }

    if (!isEcho) {
      var elapsed = state.playing ? Math.max(0, (Date.now() - state.updatedAtMs) / 1000) : 0;
      var target = state.timeSec + elapsed * state.rate;
      var dur = getDuration();
      if (dur > 0) target = clampNum(target, 0, dur);

      if (state.mode === 'replay') {
        if (force || Math.abs(replayTime - target) > DRIFT_THRESHOLD) {
          replayTime = target;
        }
        if (els.video && !els.video.paused) els.video.pause();
      } else if (els.video) {
        if (els.video.playbackRate !== state.rate) els.video.playbackRate = state.rate;
        if (force || Math.abs((els.video.currentTime || 0) - target) > DRIFT_THRESHOLD) {
          setLocalTime(target);
        }
        if (hasVideoLoaded()) {
          if (state.playing && els.video.paused) {
            els.video.play().catch(function () {
              setStatus('Нажми ▶ — браузер заблокировал автозапуск со звуком.', false);
            });
          } else if (!state.playing && !els.video.paused) {
            els.video.pause();
          }
        }
      }
    }

    renderMarkers();
    updateControls();
    syncClockAndScrub();
  }

  function resizeCanvases() {
    if (!els.stage) return;
    var rect = els.stage.getBoundingClientRect();
    var w = Math.max(320, Math.round(rect.width));
    var h = Math.max(200, Math.round(rect.height));
    stageW = w;
    stageH = h;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.round(w * dpr);
    var ph = Math.round(h * dpr);
    if (els.drawCanvas && (els.drawCanvas.width !== pw || els.drawCanvas.height !== ph)) {
      els.drawCanvas.width = pw;
      els.drawCanvas.height = ph;
    }
    if (els.replayCanvas && (els.replayCanvas.width !== pw || els.replayCanvas.height !== ph)) {
      els.replayCanvas.width = pw;
      els.replayCanvas.height = ph;
    }
  }

  function sampleReplayTokens(t) {
    if (!film || !Array.isArray(film.frames) || !film.frames.length) return null;
    var fr = film.frames;
    if (t <= fr[0].t) return fr[0].p;
    if (t >= fr[fr.length - 1].t) return fr[fr.length - 1].p;
    var lo = 0;
    var hi = fr.length - 1;
    while (lo + 1 < hi) {
      var mid = (lo + hi) >> 1;
      if (fr[mid].t <= t) lo = mid;
      else hi = mid;
    }
    var a = fr[lo];
    var b = fr[hi];
    var span = Math.max(0.001, b.t - a.t);
    var k = (t - a.t) / span;
    var bySlot = {};
    for (var i = 0; i < b.p.length; i += 1) bySlot[b.p[i].s] = b.p[i];
    return a.p.map(function (p0) {
      var p1 = bySlot[p0.s];
      if (!p1 || Math.abs(p1.x - p0.x) > 2500 || Math.abs(p1.y - p0.y) > 2500) return p1 || p0;
      return {
        s: p0.s,
        x: p0.x + (p1.x - p0.x) * k,
        y: p0.y + (p1.y - p0.y) * k,
        hp: p0.hp + (p1.hp - p0.hp) * k,
        mhp: p1.mhp || p0.mhp || 1,
        a: p1.a
      };
    });
  }

  function sideColor(side, dota) {
    if (side === 'radiant') return '#6ee0a8';
    if (side === 'dire') return '#ff6b4a';
    if (dota) return side === 'amber' ? '#6ee0a8' : '#ff6b4a';
    return side === 'amber' ? '#f5a623' : '#5eb2ff';
  }

  function drawProceduralMap(ctx, ox, oy, sz, dota) {
    ctx.fillStyle = '#070c17';
    ctx.fillRect(ox, oy, sz, sz);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (var g = 1; g < 8; g += 1) {
      var p = (sz * g) / 8;
      ctx.beginPath();
      ctx.moveTo(ox + p, oy);
      ctx.lineTo(ox + p, oy + sz);
      ctx.moveTo(ox, oy + p);
      ctx.lineTo(ox + sz, oy + p);
      ctx.stroke();
    }
    if (dota) {
      ctx.strokeStyle = 'rgba(56,189,248,0.16)';
      ctx.lineWidth = sz * 0.055;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox + sz * 0.14, oy + sz * 0.14);
      ctx.lineTo(ox + sz * 0.86, oy + sz * 0.86);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = sz * 0.022;
      ctx.strokeRect(ox + sz * 0.09, oy + sz * 0.09, sz * 0.82, sz * 0.82);
      ctx.beginPath();
      ctx.moveTo(ox + sz * 0.09, oy + sz * 0.91);
      ctx.lineTo(ox + sz * 0.91, oy + sz * 0.09);
      ctx.stroke();
      ctx.fillStyle = 'rgba(110,224,168,0.22)';
      ctx.fillRect(ox + sz * 0.05, oy + sz * 0.83, sz * 0.12, sz * 0.12);
      ctx.fillStyle = 'rgba(255,107,74,0.22)';
      ctx.fillRect(ox + sz * 0.83, oy + sz * 0.05, sz * 0.12, sz * 0.12);
    } else {
      var lanes = [0.16, 0.39, 0.61, 0.84];
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = sz * 0.018;
      lanes.forEach(function (lx) {
        ctx.beginPath();
        ctx.moveTo(ox + sz * 0.5, oy + sz * 0.91);
        ctx.quadraticCurveTo(ox + sz * lx, oy + sz * 0.5, ox + sz * 0.5, oy + sz * 0.09);
        ctx.stroke();
      });
      ctx.strokeStyle = 'rgba(200,255,46,0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + sz * 0.5, oy + sz * 0.5, sz * 0.075, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(245,166,35,0.22)';
      ctx.beginPath();
      ctx.arc(ox + sz * 0.5, oy + sz * 0.91, sz * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(94,178,255,0.22)';
      ctx.beginPath();
      ctx.arc(ox + sz * 0.5, oy + sz * 0.09, sz * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderReplayFrame() {
    if (!replayCtx || !els.replayCanvas || state.mode !== 'replay') return;
    var dpr = els.replayCanvas.width / Math.max(1, stageW);
    replayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    replayCtx.fillStyle = '#040711';
    replayCtx.fillRect(0, 0, stageW, stageH);

    var sz = Math.max(180, Math.min(stageW, stageH) - 20);
    var ox = (stageW - sz) / 2;
    var oy = (stageH - sz) / 2;
    var dota = isDotaFilm(film);

    replayCtx.save();
    replayCtx.beginPath();
    replayCtx.rect(ox, oy, sz, sz);
    replayCtx.clip();

    if (minimapReady && minimapImg) {
      replayCtx.drawImage(minimapImg, ox, oy, sz, sz);
      replayCtx.fillStyle = 'rgba(3,6,15,0.28)';
      replayCtx.fillRect(ox, oy, sz, sz);
    } else {
      drawProceduralMap(replayCtx, ox, oy, sz, dota);
    }

    if (!film) {
      replayCtx.restore();
      replayCtx.fillStyle = '#9aa8bf';
      replayCtx.font = '500 13px "JetBrains Mono", monospace';
      replayCtx.textAlign = 'center';
      replayCtx.textBaseline = 'middle';
      replayCtx.fillText(
        hasReplay ? 'Загрузка 2D-реплея…' : 'Загрузи JSON от gigalock-replay / gigadota-replay',
        stageW / 2,
        stageH / 2
      );
      return;
    }

    var radius = film.mapRadius > 100 ? film.mapRadius : (dota ? 8288 : 10752);
    function toPx(wx, wy) {
      return [ox + ((wx + radius) / (2 * radius)) * sz, oy + ((radius - wy) / (2 * radius)) * sz];
    }

    var toks = sampleReplayTokens(replayTime);
    if (toks && toks.length) {
      var trailOffsets = [3.0, 2.0, 1.0, 0];
      var trailFrames = trailOffsets.map(function (dt) { return sampleReplayTokens(Math.max(0, replayTime - dt)); });
      toks.forEach(function (tk) {
        if (!tk.a) return;
        var pl = playerMap[tk.s] || { heroName: 'H' + tk.s, side: 'amber' };
        var col = sideColor(pl.side, dota);
        replayCtx.save();
        replayCtx.strokeStyle = col;
        replayCtx.lineWidth = 1.8;
        replayCtx.globalAlpha = 0.34;
        replayCtx.beginPath();
        var started = false;
        var prev = null;
        for (var i = 0; i < trailFrames.length; i += 1) {
          var smp = trailFrames[i];
          if (!smp) continue;
          var match = null;
          for (var j = 0; j < smp.length; j += 1) {
            if (smp[j].s === tk.s && smp[j].a) { match = smp[j]; break; }
          }
          if (!match) continue;
          if (prev && (Math.abs(match.x - prev.x) > 2500 || Math.abs(match.y - prev.y) > 2500)) {
            started = false;
          }
          var pt = toPx(match.x, match.y);
          if (!started) { replayCtx.moveTo(pt[0], pt[1]); started = true; }
          else replayCtx.lineTo(pt[0], pt[1]);
          prev = match;
        }
        replayCtx.stroke();
        replayCtx.restore();
      });

      var tokenR = clampNum(sz * 0.022, 8.5, 13);
      toks.forEach(function (tk) {
        var pl = playerMap[tk.s] || { heroName: 'H' + tk.s, side: 'amber', name: '' };
        var pt = toPx(tk.x, tk.y);
        var col = sideColor(pl.side, dota);
        var pct = clampNum(tk.hp / Math.max(1, tk.mhp), 0, 1);

        replayCtx.save();
        replayCtx.globalAlpha = tk.a ? 1 : 0.28;
        replayCtx.fillStyle = '#060a14';
        replayCtx.beginPath();
        replayCtx.arc(pt[0], pt[1], tokenR, 0, Math.PI * 2);
        replayCtx.fill();

        replayCtx.strokeStyle = 'rgba(255,255,255,0.14)';
        replayCtx.lineWidth = 2.6;
        replayCtx.beginPath();
        replayCtx.arc(pt[0], pt[1], tokenR, 0, Math.PI * 2);
        replayCtx.stroke();

        replayCtx.strokeStyle = col;
        replayCtx.lineWidth = 2.8;
        replayCtx.beginPath();
        replayCtx.arc(pt[0], pt[1], tokenR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        replayCtx.stroke();

        var label = (pl.heroName || 'H' + tk.s).slice(0, 3).toUpperCase();
        replayCtx.fillStyle = '#f1f5f9';
        replayCtx.font = '600 8px "JetBrains Mono", monospace';
        replayCtx.textAlign = 'center';
        replayCtx.textBaseline = 'middle';
        replayCtx.fillText(label, pt[0], pt[1] + 0.5);

        if (tk.a && pl.heroName) {
          replayCtx.font = '500 9px "Inter", sans-serif';
          replayCtx.fillStyle = 'rgba(241,245,249,0.82)';
          replayCtx.fillText(pl.heroName.slice(0, 12), pt[0], pt[1] + tokenR + 8);
        }
        replayCtx.restore();
      });
    }

    if (Array.isArray(film.episodes)) {
      for (var e = 0; e < film.episodes.length; e += 1) {
        var ep = film.episodes[e];
        if (!ep.pos || Math.abs(replayTime - ep.pauseSec) > 2.5) continue;
        var epPt = toPx(ep.pos.x, ep.pos.y);
        replayCtx.save();
        replayCtx.strokeStyle = ep.kind === 'mistake' ? '#ff4d6d' : '#c8ff2e';
        replayCtx.lineWidth = 2.2;
        replayCtx.globalAlpha = clampNum(1 - Math.abs(replayTime - ep.pauseSec) / 2.5, 0.25, 0.95);
        replayCtx.beginPath();
        replayCtx.arc(epPt[0], epPt[1], 22, 0, Math.PI * 2);
        replayCtx.stroke();
        replayCtx.restore();
      }
    }

    replayCtx.restore();
    replayCtx.strokeStyle = 'rgba(255,255,255,0.12)';
    replayCtx.lineWidth = 1;
    replayCtx.strokeRect(ox + 0.5, oy + 0.5, sz - 1, sz - 1);
  }

  function paintAnnotation(ctx, ann, w, h, alpha) {
    var pts = ann.pts;
    if (!pts || !pts.length) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ann.color;
    ctx.fillStyle = ann.color;
    ctx.lineWidth = ann.width || 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var p0x = pts[0].x * w;
    var p0y = pts[0].y * h;
    if (ann.tool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      if (pts.length === 1) {
        ctx.arc(p0x, p0y, (ann.width || 3.2) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        for (var i = 1; i < pts.length; i += 1) {
          ctx.lineTo(pts[i].x * w, pts[i].y * h);
        }
        ctx.stroke();
      }
    } else if (pts.length >= 2) {
      var last = pts[pts.length - 1];
      var p1x = last.x * w;
      var p1y = last.y * h;
      if (ann.tool === 'arrow') {
        var ang = Math.atan2(p1y - p0y, p1x - p0x);
        var dist = Math.hypot(p1x - p0x, p1y - p0y);
        var head = Math.min(18, Math.max(9, dist * 0.26));
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.lineTo(p1x - head * 0.65 * Math.cos(ang), p1y - head * 0.65 * Math.sin(ang));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(p1x - head * Math.cos(ang - 0.44), p1y - head * Math.sin(ang - 0.44));
        ctx.lineTo(p1x - head * Math.cos(ang + 0.44), p1y - head * Math.sin(ang + 0.44));
        ctx.closePath();
        ctx.fill();
      } else if (ann.tool === 'circle') {
        var r = Math.hypot(p1x - p0x, p1y - p0y);
        ctx.beginPath();
        ctx.arc(p0x, p0y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function paintPeerCursors(ctx, w, h, now) {
    var keys = Object.keys(peers);
    for (var i = 0; i < keys.length; i += 1) {
      var id = keys[i];
      var c = peers[id];
      var age = now - c.ts;
      if (!c.active || age > CURSOR_TTL_MS) {
        delete peers[id];
        continue;
      }
      c.rx += (c.x - c.rx) * 0.32;
      c.ry += (c.y - c.ry) * 0.32;
      var px = c.rx * w;
      var py = c.ry * h;
      var fade = age > CURSOR_TTL_MS - 700 ? (CURSOR_TTL_MS - age) / 700 : 1;

      ctx.save();
      ctx.globalAlpha = clampNum(fade, 0, 1);
      ctx.fillStyle = c.color || '#c8ff2e';
      ctx.strokeStyle = '#03060f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 13, py + 7);
      ctx.lineTo(px + 7.2, py + 8.6);
      ctx.lineTo(px + 4.8, py + 14.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      var label = c.name || 'Игрок';
      ctx.font = '600 11px "Inter", sans-serif';
      var tw = ctx.measureText(label).width;
      var bx = clampNum(px + 12, 4, Math.max(4, w - tw - 18));
      var by = clampNum(py + 14, 4, Math.max(4, h - 24));
      ctx.fillStyle = 'rgba(3,6,15,0.88)';
      ctx.strokeStyle = c.color || '#c8ff2e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw + 12, 20, 999);
      else ctx.rect(bx, by, tw + 12, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 6, by + 10.2);
      ctx.restore();
    }
  }

  function renderOverlay(now) {
    if (!drawCtx || !els.drawCanvas) return;
    var dpr = els.drawCanvas.width / Math.max(1, stageW);
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCtx.clearRect(0, 0, stageW, stageH);

    var cur = getCurrentTime();
    var list = state.annotations || [];
    for (var i = 0; i < list.length; i += 1) {
      var ann = list[i];
      var diff = Math.abs(cur - ann.timeSec);
      if (!alwaysShow && diff > ANNOTATION_WINDOW) continue;
      var alpha = alwaysShow || diff <= ANNOTATION_WINDOW - 0.8 ? 1 : (ANNOTATION_WINDOW - diff) / 0.8;
      paintAnnotation(drawCtx, ann, stageW, stageH, clampNum(alpha, 0, 1));
    }
    if (drawing) {
      paintAnnotation(drawCtx, drawing, stageW, stageH, 0.95);
    }
    paintPeerCursors(drawCtx, stageW, stageH, now);
  }

  function tick(ts) {
    var dt = lastRafMs ? Math.min(0.1, (ts - lastRafMs) / 1000) : 0;
    lastRafMs = ts;
    if (state.mode === 'replay' && film && state.playing && !scrubbing) {
      var dur = getDuration();
      replayTime += dt * (state.rate || 1);
      if (dur > 0 && replayTime >= dur) {
        replayTime = dur;
        state.playing = false;
        updateControls();
      }
    }
    renderReplayFrame();
    renderOverlay(Date.now());
    syncClockAndScrub();
    window.requestAnimationFrame(tick);
  }

  function normCoords(ev) {
    var rect = els.drawCanvas.getBoundingClientRect();
    return {
      x: Math.round(clampNum((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 1) * 10000) / 10000,
      y: Math.round(clampNum((ev.clientY - rect.top) / Math.max(1, rect.height), 0, 1) * 10000) / 10000
    };
  }

  function commitDrawing() {
    if (!drawing) return;
    var finished = drawing;
    drawing = null;
    if (finished.tool !== 'pen' && finished.pts.length >= 2) {
      var a = finished.pts[0];
      var b = finished.pts[finished.pts.length - 1];
      if (Math.hypot((b.x - a.x) * stageW, (b.y - a.y) * stageH) < 5) return;
    }
    var next = (state.annotations || []).concat([finished]);
    if (next.length > 150) next = next.slice(next.length - 150);
    state.annotations = next;
    updateControls();
    sendSync({ annotations: next });
  }

  if (els.drawCanvas) {
    els.drawCanvas.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      var pt = normCoords(ev);
      drawing = {
        id: makeId('a'),
        tool: tool,
        color: color,
        width: tool === 'pen' ? 3.2 : 3.6,
        timeSec: Math.round(getCurrentTime() * 1000) / 1000,
        pts: [pt]
      };
      try { els.drawCanvas.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
      sendCursor(pt.x, pt.y, true);
    });
    els.drawCanvas.addEventListener('pointermove', function (ev) {
      var pt = normCoords(ev);
      sendCursor(pt.x, pt.y, true);
      if (!drawing) return;
      if (drawing.tool === 'pen') {
        var prev = drawing.pts[drawing.pts.length - 1];
        if (drawing.pts.length < MAX_POINTS && Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.004) {
          drawing.pts.push(pt);
        }
      } else {
        drawing.pts = [drawing.pts[0], pt];
      }
    });
    els.drawCanvas.addEventListener('pointerup', commitDrawing);
    els.drawCanvas.addEventListener('pointercancel', function () { drawing = null; });
    els.drawCanvas.addEventListener('pointerleave', function () { sendCursor(0, 0, false); });
  }

  function exportFramePng() {
    var out = document.createElement('canvas');
    var w = stageW;
    var h = stageH;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    out.width = Math.round(w * dpr);
    out.height = Math.round(h * dpr);
    var ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#040711';
    ctx.fillRect(0, 0, w, h);

    if (state.mode === 'replay' && els.replayCanvas) {
      renderReplayFrame();
      ctx.drawImage(els.replayCanvas, 0, 0, w, h);
    } else if (els.video && hasVideoLoaded() && els.video.videoWidth > 0 && els.video.videoHeight > 0) {
      var vw = els.video.videoWidth;
      var vh = els.video.videoHeight;
      var scale = Math.min(w / vw, h / vh);
      var dw = vw * scale;
      var dh = vh * scale;
      ctx.drawImage(els.video, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }

    var cur = getCurrentTime();
    var list = state.annotations || [];
    for (var i = 0; i < list.length; i += 1) {
      var ann = list[i];
      if (!alwaysShow && Math.abs(cur - ann.timeSec) > ANNOTATION_WINDOW) continue;
      paintAnnotation(ctx, ann, w, h, 1);
    }

    try {
      var dataUrl = out.toDataURL('image/png');
      var link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'gigavod-' + roomId + '-' + fmtTime(cur).replaceAll(':', '-') + '.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setStatus('PNG кадра сохранён.', false);
    } catch (_) {
      setStatus('Экспорт PNG недоступен: внешний сервер видео запретил CORS.', true);
    }
  }

  function exportMarkdown() {
    var items = (state.markers || []).slice().sort(function (a, b) { return a.timeSec - b.timeSec; });
    var lines = ['# ' + (state.title || 'Разбор катки'), '', 'Комната: ' + shareUrl, ''];
    if (!items.length) {
      lines.push('_Меток пока нет._');
    } else {
      items.forEach(function (m) {
        lines.push('- **' + fmtTime(m.timeSec) + '** [' + kindLabel(m.kind) + '] ' + m.text + ' — *' + m.author + '*');
      });
    }
    var md = lines.join('\n') + '\n';
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'gigavod-' + roomId + '-notes.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).catch(function () { /* ignore */ });
    }
    setStatus('Markdown сохранён и скопирован.', false);
  }

  function togglePlay() {
    var nextPlaying = !state.playing;
    var cur = getCurrentTime();
    var dur = getDuration();
    if (nextPlaying && dur > 0 && cur >= dur - 0.1) {
      cur = 0;
      setLocalTime(0);
    }
    state.playing = nextPlaying;
    state.timeSec = cur;
    state.updatedAtMs = Date.now();
    if (state.mode === 'video' && els.video && hasVideoLoaded()) {
      if (nextPlaying) {
        els.video.playbackRate = state.rate || 1;
        els.video.play().catch(function () { /* ignore */ });
      } else {
        els.video.pause();
      }
    }
    updateControls();
    sendSync({ playing: nextPlaying, timeSec: cur });
  }

  if (els.title) {
    els.title.addEventListener('change', function () {
      var clean = els.title.value.trim().slice(0, 80);
      if (!clean) {
        els.title.value = state.title;
        return;
      }
      state.title = clean;
      document.title = clean + ' — GigaVOD Room';
      sendSync({ title: clean });
    });
  }

  if (els.copyLink) {
    els.copyLink.addEventListener('click', function () {
      var done = function () {
        els.copyLink.textContent = '✓ Скопировано';
        setTimeout(function () { els.copyLink.textContent = 'Скопировать ссылку'; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(done).catch(function () {
          setStatus('Ссылка: ' + shareUrl, false);
        });
      } else {
        setStatus('Ссылка: ' + shareUrl, false);
      }
    });
  }

  if (els.exportPng) els.exportPng.addEventListener('click', exportFramePng);
  if (els.exportMd) els.exportMd.addEventListener('click', exportMarkdown);

  if (els.localFile) {
    els.localFile.addEventListener('change', function () {
      if (els.localFile.files && els.localFile.files[0]) loadLocalVideo(els.localFile.files[0]);
      els.localFile.value = '';
    });
  }

  if (els.loadUrl && els.mediaUrl) {
    var submitUrl = function () {
      var raw = els.mediaUrl.value.trim();
      if (!raw) return;
      if (!/^https?:\/\/\S+$/i.test(raw)) {
        setStatus('Нужна прямая http:// или https:// ссылка на MP4 / WebM.', true);
        return;
      }
      state.mode = 'video';
      state.mediaUrl = raw;
      state.playing = false;
      state.timeSec = 0;
      pendingSeek = 0;
      loadRemoteVideo(raw);
      updateControls();
      sendSync({ mode: 'video', mediaUrl: raw, playing: false, timeSec: 0 });
      setStatus('Видео подключено для всей комнаты.', false);
    };
    els.loadUrl.addEventListener('click', submitUrl);
    els.mediaUrl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        submitUrl();
      }
    });
  }

  if (els.replayFile) {
    els.replayFile.addEventListener('change', function () {
      if (els.replayFile.files && els.replayFile.files[0]) uploadReplayFile(els.replayFile.files[0]);
      els.replayFile.value = '';
    });
  }

  if (els.stage) {
    ['dragenter', 'dragover'].forEach(function (evName) {
      els.stage.addEventListener(evName, function (ev) {
        ev.preventDefault();
        els.stage.classList.add('dragover');
      });
    });
    els.stage.addEventListener('dragleave', function () {
      els.stage.classList.remove('dragover');
    });
    els.stage.addEventListener('drop', function (ev) {
      ev.preventDefault();
      els.stage.classList.remove('dragover');
      var file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (!file) return;
      if (/\.json$/i.test(file.name) || file.type === 'application/json') uploadReplayFile(file);
      else loadLocalVideo(file);
    });
  }

  if (els.video) {
    els.video.addEventListener('loadedmetadata', function () {
      els.video.playbackRate = state.rate || 1;
      if (pendingSeek !== null) {
        var seekTarget = pendingSeek;
        pendingSeek = null;
        setLocalTime(seekTarget);
      }
      if (state.playing && state.mode === 'video') {
        els.video.play().catch(function () { /* ignore */ });
      }
      syncClockAndScrub();
    });
    els.video.addEventListener('ended', function () {
      if (state.mode !== 'video') return;
      state.playing = false;
      updateControls();
    });
    els.video.addEventListener('error', function () {
      if (loadedRemoteUrl && videoTriedCors) {
        videoTriedCors = false;
        els.video.removeAttribute('crossorigin');
        els.video.src = loadedRemoteUrl;
        els.video.load();
        return;
      }
      if (hasVideoLoaded()) setStatus('Не удалось декодировать видео — проверь формат (MP4/WebM) или ссылку.', true);
    });
  }

  toolButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      tool = btn.getAttribute('data-tool') || 'arrow';
      updateControls();
    });
  });

  colorButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      color = (btn.getAttribute('data-color') || '#c8ff2e').toLowerCase();
      updateControls();
    });
  });

  kindButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      markerKind = btn.getAttribute('data-kind') || 'mistake';
      updateControls();
    });
  });

  if (els.alwaysShow) {
    els.alwaysShow.addEventListener('change', function () {
      alwaysShow = Boolean(els.alwaysShow.checked);
    });
  }

  if (els.undo) {
    els.undo.addEventListener('click', function () {
      if (!state.annotations || !state.annotations.length) return;
      var next = state.annotations.slice(0, state.annotations.length - 1);
      state.annotations = next;
      updateControls();
      sendSync({ annotations: next });
    });
  }

  if (els.clear) {
    els.clear.addEventListener('click', function () {
      if (!state.annotations || !state.annotations.length) return;
      state.annotations = [];
      updateControls();
      sendSync({ annotations: [] });
    });
  }

  if (els.play) els.play.addEventListener('click', togglePlay);
  if (els.stepBack) els.stepBack.addEventListener('click', function () { jumpToTime(getCurrentTime() - 1); });
  if (els.stepFwd) els.stepFwd.addEventListener('click', function () { jumpToTime(getCurrentTime() + 1); });

  if (els.scrub) {
    els.scrub.addEventListener('input', function () {
      scrubbing = true;
      var val = parseFloat(els.scrub.value || '0');
      setLocalTime(val);
      state.timeSec = val;
      if (els.clock) els.clock.textContent = fmtTime(val) + ' / ' + fmtTime(getDuration());
      var now = Date.now();
      if (now - lastScrubSyncMs >= 120) {
        lastScrubSyncMs = now;
        sendSync({ timeSec: val });
      }
    });
    els.scrub.addEventListener('change', function () {
      scrubbing = false;
      var val = parseFloat(els.scrub.value || '0');
      jumpToTime(val);
    });
  }

  rateButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var r = parseFloat(btn.getAttribute('data-rate') || '1');
      state.rate = r;
      if (els.video) els.video.playbackRate = r;
      updateControls();
      sendSync({ rate: r, timeSec: getCurrentTime() });
    });
  });

  if (els.markerForm && els.markerText) {
    els.markerForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var text = els.markerText.value.trim().slice(0, 140);
      if (!text) return;
      var item = {
        id: makeId('m'),
        timeSec: Math.round(getCurrentTime() * 1000) / 1000,
        kind: markerKind,
        text: text,
        author: getNick()
      };
      var next = (state.markers || []).concat([item]);
      if (next.length > 120) next = next.slice(next.length - 120);
      state.markers = next;
      els.markerText.value = '';
      renderMarkers();
      sendSync({ markers: next });
    });
  }

  document.addEventListener('keydown', function (ev) {
    var target = ev.target;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (ev.code === 'Space') {
      ev.preventDefault();
      togglePlay();
    } else if (ev.code === 'ArrowLeft') {
      ev.preventDefault();
      jumpToTime(getCurrentTime() - 2);
    } else if (ev.code === 'ArrowRight') {
      ev.preventDefault();
      jumpToTime(getCurrentTime() + 2);
    }
  });

  function connectEvents() {
    if (typeof EventSource === 'undefined') return;
    var es = new EventSource(apiBase + '/events');
    es.addEventListener('init', function (ev) {
      try {
        var payload = JSON.parse(ev.data);
        if (typeof payload.peers === 'number') updatePeersLabel(payload.peers);
        if (payload.state) applyRemoteState(payload.state, null, true);
        if (payload.hasReplay && !film) {
          hasReplay = true;
          fetchReplay();
        }
      } catch (_) { /* ignore */ }
    });
    es.addEventListener('state', function (ev) {
      try {
        var payload = JSON.parse(ev.data);
        if (payload.state) applyRemoteState(payload.state, payload.clientId || null, false);
      } catch (_) { /* ignore */ }
    });
    es.addEventListener('replay', function () {
      hasReplay = true;
      fetchReplay();
    });
    es.addEventListener('peers', function (ev) {
      try {
        var payload = JSON.parse(ev.data);
        updatePeersLabel(payload.peers);
      } catch (_) { /* ignore */ }
    });
    es.addEventListener('cursor', function (ev) {
      try {
        var c = JSON.parse(ev.data);
        if (!c || c.clientId === clientId) return;
        var prev = peers[c.clientId];
        peers[c.clientId] = {
          name: c.name || 'Игрок',
          color: c.color || '#c8ff2e',
          x: clampNum(Number(c.x) || 0, 0, 1),
          y: clampNum(Number(c.y) || 0, 0, 1),
          rx: prev ? prev.rx : clampNum(Number(c.x) || 0, 0, 1),
          ry: prev ? prev.ry : clampNum(Number(c.y) || 0, 0, 1),
          active: c.active !== false,
          ts: Date.now()
        };
      } catch (_) { /* ignore */ }
    });
  }

  initNick();
  resizeCanvases();
  if (typeof ResizeObserver !== 'undefined' && els.stage) {
    new ResizeObserver(resizeCanvases).observe(els.stage);
  }
  window.addEventListener('resize', resizeCanvases);
  applyRemoteState(state, null, true);
  if (hasReplay) fetchReplay();
  connectEvents();
  window.requestAnimationFrame(tick);
})();`;

const VOD_STYLE = `:root {
  --bg: #03060f;
  --panel: rgba(9, 14, 26, 0.8);
  --panel-hi: rgba(14, 21, 38, 0.92);
  --line: rgba(255, 255, 255, 0.09);
  --line-hi: rgba(255, 255, 255, 0.17);
  --ink: #eef3fb;
  --muted: #8b99b2;
  --accent: #c8ff2e;
  --danger: #ff4d6d;
  --sky: #38bdf8;
  --amber: #fbbf24;
  --display: 'Unbounded', system-ui, sans-serif;
  --sans: 'Inter', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, monospace;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body { margin: 0; padding: 0; min-height: 100%; background: var(--bg); color: var(--ink); font-family: var(--sans); }
body {
  background-image:
    radial-gradient(60% 42% at 14% -6%, rgba(200, 255, 46, 0.08), transparent 62%),
    radial-gradient(50% 44% at 88% 0%, rgba(56, 189, 248, 0.09), transparent 64%);
  display: flex;
  flex-direction: column;
}
button, input { font: inherit; color: inherit; }
.vod-top {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  flex-wrap: wrap;
  padding: 0.65rem 1rem;
  background: rgba(3, 6, 15, 0.82);
  backdrop-filter: blur(18px);
  border-bottom: 1px solid var(--line);
}
.vod-group { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; min-width: 0; }
.vod-chip, .vod-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  height: 34px;
  padding: 0 0.72rem;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.035);
  color: var(--ink);
  font-size: 0.78rem;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
}
.vod-chip:hover, .vod-btn:hover:not(:disabled) { border-color: var(--line-hi); background: rgba(255, 255, 255, 0.07); }
.vod-btn:disabled { opacity: 0.38; cursor: default; }
.vod-btn.active { border-color: rgba(200, 255, 46, 0.62); background: rgba(200, 255, 46, 0.13); color: var(--accent); }
.vod-btn.primary { border-color: rgba(200, 255, 46, 0.7); background: var(--accent); color: #05080f; font-weight: 600; }
.vod-btn.primary:hover { background: #d6ff5c; }
.vod-btn.sm { height: 29px; padding: 0 0.56rem; font-size: 0.73rem; border-radius: 8px; }
.vod-title-input {
  height: 34px;
  min-width: 170px;
  max-width: 310px;
  padding: 0 0.68rem;
  border-radius: 10px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.03);
  font-family: var(--display);
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.vod-title-input:hover { border-color: var(--line); }
.vod-title-input:focus { outline: none; border-color: rgba(200, 255, 46, 0.55); background: rgba(255, 255, 255, 0.055); }
.vod-input {
  height: 34px;
  padding: 0 0.7rem;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: rgba(4, 8, 18, 0.78);
  font-size: 0.79rem;
}
.vod-input:focus { outline: none; border-color: rgba(200, 255, 46, 0.55); }
.vod-nick { width: 138px; }
.vod-live {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  height: 30px;
  padding: 0 0.68rem;
  border-radius: 999px;
  border: 1px solid rgba(200, 255, 46, 0.28);
  background: rgba(200, 255, 46, 0.08);
  font-family: var(--mono);
  font-size: 0.7rem;
  color: #dcff7a;
}
.vod-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent);
}
.vod-main {
  width: 100%;
  max-width: 1520px;
  margin: 0 auto;
  padding: 0.85rem 1rem 1.2rem;
  display: grid;
  gap: 0.75rem;
  flex: 1;
}
.vod-sources {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.55rem 0.7rem;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--panel);
  backdrop-filter: blur(14px);
}
.vod-url-wrap { display: flex; align-items: center; gap: 0.4rem; flex: 1 1 280px; min-width: 210px; }
.vod-url-wrap .vod-input { flex: 1; min-width: 0; font-family: var(--mono); font-size: 0.74rem; }
.vod-status { margin-left: auto; font-size: 0.74rem; color: var(--muted); }
.vod-status.err { color: #ff859a; }
.vod-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 336px;
  gap: 0.85rem;
  align-items: start;
}
@media (max-width: 1040px) {
  .vod-layout { grid-template-columns: 1fr; }
}
.vod-card {
  border-radius: 16px;
  border: 1px solid var(--line);
  background: var(--panel);
  backdrop-filter: blur(16px);
  overflow: hidden;
}
.vod-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 70vh;
  background: #040711;
  overflow: hidden;
  user-select: none;
}
.vod-stage.dragover { outline: 2px dashed var(--accent); outline-offset: -8px; }
.vod-stage video,
.vod-stage canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}
.vod-stage video { object-fit: contain; background: #040711; pointer-events: none; }
#vodReplayCanvas { pointer-events: none; }
#vodDrawCanvas { z-index: 3; cursor: crosshair; touch-action: none; }
.vod-empty {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 1.5rem;
  text-align: center;
  color: var(--muted);
  pointer-events: none;
}
.vod-empty strong { font-family: var(--display); font-size: 0.96rem; color: var(--ink); font-weight: 600; }
.vod-empty span { font-size: 0.8rem; max-width: 440px; line-height: 1.45; }
.vod-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.52rem 0.72rem;
  border-top: 1px solid var(--line);
  background: rgba(5, 9, 18, 0.75);
}
.vod-swatch {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  padding: 0;
  transition: transform 0.12s ease, border-color 0.12s ease;
}
.vod-swatch:hover { transform: scale(1.1); }
.vod-swatch.active { border-color: #ffffff; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.22); }
.vod-check {
  display: inline-flex;
  align-items: center;
  gap: 0.36rem;
  font-size: 0.74rem;
  color: var(--muted);
  cursor: pointer;
  padding: 0 0.25rem;
}
.vod-check input { accent-color: var(--accent); margin: 0; }
.vod-playback {
  display: grid;
  gap: 0.48rem;
  padding: 0.62rem 0.75rem 0.72rem;
  border-top: 1px solid var(--line);
}
.vod-scrub { width: 100%; accent-color: var(--accent); cursor: pointer; margin: 0; }
.vod-pbar { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.vod-clock { font-family: var(--mono); font-size: 0.74rem; color: var(--muted); padding: 0 0.3rem; }
.vod-episodes {
  border-top: 1px solid var(--line);
  padding: 0.58rem 0.72rem;
  display: grid;
  gap: 0.42rem;
}
.vod-ep-head { font-family: var(--mono); font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
.vod-ep-list { display: flex; gap: 0.4rem; overflow-x: auto; padding-bottom: 0.18rem; }
.vod-ep {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  padding: 0.36rem 0.62rem;
  border-radius: 9px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.03);
  font-size: 0.73rem;
  cursor: pointer;
}
.vod-ep:hover { border-color: var(--line-hi); }
.vod-ep.active { border-color: rgba(200, 255, 46, 0.6); background: rgba(200, 255, 46, 0.12); }
.vod-ep-time { font-family: var(--mono); font-size: 0.69rem; color: var(--accent); }
.vod-side { display: flex; flex-direction: column; max-height: calc(70vh + 132px); }
.vod-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 0.85rem;
  border-bottom: 1px solid var(--line);
}
.vod-side-head h2 { margin: 0; font-family: var(--display); font-size: 0.82rem; font-weight: 600; }
.vod-count {
  font-family: var(--mono);
  font-size: 0.69rem;
  color: var(--muted);
  padding: 0.12rem 0.48rem;
  border-radius: 999px;
  border: 1px solid var(--line);
}
.vod-mform { display: grid; gap: 0.48rem; padding: 0.72rem 0.8rem; border-bottom: 1px solid var(--line); }
.vod-kinds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.35rem; }
.vod-kinds .vod-btn.active[data-kind="mistake"] { border-color: rgba(255, 77, 109, 0.65); background: rgba(255, 77, 109, 0.15); color: #ff8aa0; }
.vod-kinds .vod-btn.active[data-kind="note"] { border-color: rgba(56, 189, 248, 0.65); background: rgba(56, 189, 248, 0.15); color: #7dd3fc; }
.vod-mlist {
  display: grid;
  gap: 0.42rem;
  padding: 0.72rem 0.8rem;
  overflow-y: auto;
  align-content: start;
  flex: 1;
  min-height: 180px;
}
.vod-mempty { margin: 1.2rem 0.4rem; text-align: center; font-size: 0.78rem; color: var(--muted); line-height: 1.45; }
.vod-mrow {
  padding: 0.56rem 0.65rem;
  border-radius: 11px;
  border: 1px solid var(--line);
  border-left: 3px solid var(--sky);
  background: rgba(255, 255, 255, 0.028);
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.vod-mrow:hover { border-color: var(--line-hi); background: rgba(255, 255, 255, 0.055); }
.vod-mrow.kind-mistake { border-left-color: var(--danger); }
.vod-mrow.kind-highlight { border-left-color: var(--accent); }
.vod-mhead { display: flex; align-items: center; justify-content: space-between; gap: 0.35rem; }
.vod-mmeta { display: flex; align-items: center; gap: 0.38rem; min-width: 0; flex-wrap: wrap; }
.vod-mts { font-family: var(--mono); font-size: 0.7rem; color: var(--ink); font-weight: 600; }
.vod-mtag { font-size: 0.64rem; font-weight: 600; padding: 0.08rem 0.4rem; border-radius: 999px; background: rgba(56, 189, 248, 0.14); color: #7dd3fc; }
.vod-mtag.kind-mistake { background: rgba(255, 77, 109, 0.16); color: #ff8aa0; }
.vod-mtag.kind-highlight { background: rgba(200, 255, 46, 0.14); color: var(--accent); }
.vod-mauthor { font-size: 0.69rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 110px; }
.vod-mdel {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  line-height: 1;
  font-size: 1rem;
  flex-shrink: 0;
}
.vod-mdel:hover { background: rgba(255, 77, 109, 0.18); color: #ff8aa0; }
.vod-mtext { margin-top: 0.3rem; font-size: 0.79rem; line-height: 1.38; color: var(--ink); word-break: break-word; }
.vod-side-foot { padding: 0.65rem 0.8rem; border-top: 1px solid var(--line); }
.vod-side-foot .vod-btn { width: 100%; }
.vod-foot {
  width: 100%;
  max-width: 1520px;
  margin: 0 auto;
  padding: 0 1rem 1rem;
  display: flex;
  justify-content: space-between;
  gap: 0.6rem;
  flex-wrap: wrap;
  font-size: 0.7rem;
  color: var(--muted);
}`;

function buildShareUrl(roomId: string, publicBaseUrl?: string | null): string {
  const safeBase = safeHttpUrl(publicBaseUrl);
  if (!safeBase) return `/vod/${roomId}`;
  return `${safeBase.replace(/\/+$/, '')}/vod/${roomId}`;
}

export function renderVodRoomPage(options: {
  roomId: string;
  state: VodRoomState;
  hasReplay: boolean;
  publicBaseUrl?: string | null;
}): string {
  const { roomId, state, hasReplay, publicBaseUrl } = options;
  const shareUrl = buildShareUrl(roomId, publicBaseUrl);
  const bootPayload = safeJsonForScript({ roomId, state, hasReplay, shareUrl });
  const canonical = shareUrl.startsWith('http') ? `<link rel="canonical" href="${escape(shareUrl)}">` : '';

  const ratePills = ALLOWED_RATES.map(
    (rate) =>
      `<button type="button" class="vod-btn sm${state.rate === rate ? ' active' : ''}" data-rate="${rate}">${rate}×</button>`,
  ).join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#03060f">
<title>${escape(state.title)} — GigaVOD Room</title>
${canonical}
${FONT_LINKS}
<style>
${VOD_STYLE}
</style>
</head>
<body>
<header class="vod-top">
  <div class="vod-group">
    <a class="vod-chip" href="/apps">← Софт</a>
    <input id="vodTitle" class="vod-title-input" type="text" maxlength="${MAX_TITLE_LEN}" value="${escape(state.title)}" aria-label="Название комнаты">
    <span id="vodPeers" class="vod-live"><span class="vod-dot"></span>1 в комнате</span>
  </div>
  <div class="vod-group">
    <input id="vodNick" class="vod-input vod-nick" type="text" maxlength="${MAX_AUTHOR_LEN}" placeholder="Твой ник" aria-label="Твой ник">
    <button id="vodCopyLink" type="button" class="vod-btn">Скопировать ссылку</button>
    <button id="vodExportPng" type="button" class="vod-btn primary">⬇ PNG кадра</button>
  </div>
</header>
<main class="vod-main">
  <section class="vod-sources" aria-label="Источники записи">
    <label class="vod-btn">📁 Локальное видео<input id="vodLocalFile" type="file" accept="video/*,.mp4,.webm,.mkv" hidden></label>
    <div class="vod-url-wrap">
      <input id="vodMediaUrl" class="vod-input" type="url" maxlength="${MAX_URL_LEN}" value="${escape(state.mediaUrl ?? '')}" placeholder="https://…/clip.mp4 или .webm" aria-label="Прямая ссылка на видео">
      <button id="vodLoadUrl" type="button" class="vod-btn">Загрузить</button>
    </div>
    <label class="vod-btn">🗺 2D-реплей JSON<input id="vodReplayFile" type="file" accept="application/json,.json" hidden></label>
    <span id="vodStatus" class="vod-status" role="status" aria-live="polite"></span>
  </section>

  <div class="vod-layout">
    <section class="vod-card" aria-label="Сцена разбора">
      <div id="vodStage" class="vod-stage">
        <video id="vodVideo" playsinline preload="metadata" hidden></video>
        <canvas id="vodReplayCanvas" hidden></canvas>
        <div id="vodEmpty" class="vod-empty">
          <strong>GigaVOD Room · ${escape(roomId)}</strong>
          <span>Перетащи сюда локальный MP4/WebM/MKV, вставь прямую HTTPS-ссылку или загрузи 2D-реплей JSON из gigalock-replay / gigadota-replay.</span>
        </div>
        <canvas id="vodDrawCanvas"></canvas>
      </div>
      <div class="vod-toolbar" aria-label="Инструменты рисования">
        <div class="vod-group">
          <button type="button" class="vod-btn sm active" data-tool="arrow">Стрелка</button>
          <button type="button" class="vod-btn sm" data-tool="circle">Круг</button>
          <button type="button" class="vod-btn sm" data-tool="pen">Кисть</button>
          <button type="button" class="vod-swatch active" data-color="#c8ff2e" style="background:#c8ff2e" aria-label="Лаймовый цвет"></button>
          <button type="button" class="vod-swatch" data-color="#ff4d6d" style="background:#ff4d6d" aria-label="Красный цвет"></button>
          <button type="button" class="vod-swatch" data-color="#38bdf8" style="background:#38bdf8" aria-label="Голубой цвет"></button>
          <button type="button" class="vod-swatch" data-color="#fbbf24" style="background:#fbbf24" aria-label="Янтарный цвет"></button>
        </div>
        <div class="vod-group">
          <label class="vod-check"><input id="vodAlwaysShow" type="checkbox">Всегда показывать</label>
          <button id="vodUndo" type="button" class="vod-btn sm">Отменить</button>
          <button id="vodClear" type="button" class="vod-btn sm">Очистить рисунки</button>
        </div>
      </div>
      <div class="vod-playback" aria-label="Управление воспроизведением">
        <input id="vodScrub" class="vod-scrub" type="range" min="0" max="100" step="0.05" value="${state.timeSec}" aria-label="Таймлайн">
        <div class="vod-pbar">
          <div class="vod-group">
            <button id="vodPlay" type="button" class="vod-btn sm primary" aria-label="Воспроизвести">▶</button>
            <button id="vodStepBack" type="button" class="vod-btn sm">−1с</button>
            <button id="vodStepFwd" type="button" class="vod-btn sm">+1с</button>
            <span id="vodClock" class="vod-clock">0:00 / 0:00</span>
          </div>
          <div class="vod-group">${ratePills}</div>
        </div>
      </div>
      <div id="vodEpisodesWrap" class="vod-episodes" hidden>
        <div class="vod-ep-head">Эпизоды реплея</div>
        <div id="vodEpisodesList" class="vod-ep-list"></div>
      </div>
    </section>

    <aside class="vod-card vod-side" aria-label="Метки разбора">
      <div class="vod-side-head">
        <h2>Метки разбора</h2>
        <span id="vodMarkerCount" class="vod-count">${state.markers.length}</span>
      </div>
      <form id="vodMarkerForm" class="vod-mform">
        <div class="vod-kinds">
          <button type="button" class="vod-btn sm active" data-kind="mistake">Ошибка</button>
          <button type="button" class="vod-btn sm" data-kind="highlight">Хайлайт</button>
          <button type="button" class="vod-btn sm" data-kind="note">Заметка</button>
        </div>
        <input id="vodMarkerText" class="vod-input" type="text" maxlength="${MAX_MARKER_TEXT_LEN}" placeholder="Короткий комментарий…" aria-label="Текст метки" required>
        <button id="vodAddMarker" type="submit" class="vod-btn primary">+ На текущую сек</button>
      </form>
      <div id="vodMarkerList" class="vod-mlist"></div>
      <div class="vod-side-foot">
        <button id="vodExportMd" type="button" class="vod-btn">Экспорт Markdown</button>
      </div>
    </aside>
  </div>
</main>
<footer class="vod-foot">
  <span>GigaVOD Room · Space — пауза, ← / → — ±2с · комнаты живут 6 ч</span>
  <span>${escape(SERVER_CREDIT)}</span>
</footer>
<script id="vodBoot" type="application/json">${bootPayload}</script>
<script>${VOD_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

interface VodSseClient {
  write(chunk: string): void;
  close(): void;
}

interface VodRoomEntry {
  state: VodRoomState;
  lastAccessMs: number;
  clients: Set<VodSseClient>;
}

function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function serializedByteLength(body: unknown): number {
  if (typeof body === 'string') return Buffer.byteLength(body, 'utf8');
  return Buffer.byteLength(JSON.stringify(body ?? null), 'utf8');
}

function headerExceeds(contentLength: string | undefined, limit: number): boolean {
  if (!contentLength) return false;
  const parsed = Number.parseInt(contentLength, 10);
  return Number.isFinite(parsed) && parsed > limit;
}

export function registerVodRoutes(server: FastifyInstance, options?: { publicBaseUrl?: string }): void {
  const rooms = new Map<string, VodRoomEntry>();
  const replays = new Map<string, string>();
  const activeCleanups = new Set<() => void>();

  const broadcast = (room: VodRoomEntry, event: string, data: unknown, skip?: VodSseClient): void => {
    if (room.clients.size === 0) return;
    const chunk = formatSseEvent(event, data);
    for (const client of [...room.clients]) {
      if (client === skip) continue;
      client.write(chunk);
    }
  };

  const dropRoom = (roomId: string): void => {
    const existing = rooms.get(roomId);
    if (!existing) return;
    rooms.delete(roomId);
    replays.delete(roomId);
    for (const client of [...existing.clients]) {
      client.close();
    }
  };

  const pruneRooms = (now: number, reserveSlot = false): void => {
    for (const [id, entry] of rooms) {
      if (entry.clients.size === 0 && now - entry.lastAccessMs >= ROOM_TTL_MS) {
        rooms.delete(id);
        replays.delete(id);
      }
    }
    const cap = reserveSlot ? MAX_ROOMS - 1 : MAX_ROOMS;
    while (rooms.size > cap) {
      let oldestId: string | null = null;
      let oldestMs = Number.POSITIVE_INFINITY;
      for (const [id, entry] of rooms) {
        if (entry.lastAccessMs < oldestMs) {
          oldestMs = entry.lastAccessMs;
          oldestId = id;
        }
      }
      if (!oldestId) break;
      dropRoom(oldestId);
    }
  };

  const getOrCreateRoom = (roomId: string, title?: string): VodRoomEntry => {
    const now = Date.now();
    const existing = rooms.get(roomId);
    if (existing) {
      if (existing.clients.size === 0 && now - existing.lastAccessMs >= ROOM_TTL_MS) {
        rooms.delete(roomId);
        replays.delete(roomId);
      } else {
        existing.lastAccessMs = now;
        return existing;
      }
    }
    pruneRooms(now, true);
    const created: VodRoomEntry = {
      state: createDefaultVodState(title),
      lastAccessMs: now,
      clients: new Set(),
    };
    rooms.set(roomId, created);
    return created;
  };

  server.addHook('onClose', (_instance, done) => {
    for (const cleanup of [...activeCleanups]) {
      cleanup();
    }
    activeCleanups.clear();
    rooms.clear();
    replays.clear();
    done();
  });

  server.get<{ Querystring: { title?: string } }>('/vod', async (request, reply) => {
    let roomId = generateVodRoomId();
    for (let i = 0; i < 6 && rooms.has(roomId); i += 1) {
      roomId = generateVodRoomId();
    }
    const title = typeof request.query.title === 'string' ? request.query.title : undefined;
    getOrCreateRoom(roomId, title);
    return reply.header('cache-control', 'no-store').redirect(`/vod/${roomId}`, 302);
  });

  server.get<{ Params: { roomId: string } }>('/vod/:roomId', async (request, reply) => {
    const roomId = sanitizeVodRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(404).type('text/plain; charset=utf-8').send('Комната не найдена.');
    }
    const room = getOrCreateRoom(roomId);
    const html = renderVodRoomPage({
      roomId,
      state: room.state,
      hasReplay: replays.has(roomId),
      publicBaseUrl: options?.publicBaseUrl ?? null,
    });
    return reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(html);
  });

  server.get<{ Params: { roomId: string } }>('/api/vod/:roomId', async (request, reply) => {
    const roomId = sanitizeVodRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(404).send({ error: 'Invalid room ID.' });
    }
    const room = getOrCreateRoom(roomId);
    return reply.header('cache-control', 'no-store').send({
      roomId,
      state: room.state,
      hasReplay: replays.has(roomId),
      peers: room.clients.size,
    });
  });

  server.get<{ Params: { roomId: string } }>('/api/vod/:roomId/replay', async (request, reply) => {
    const roomId = sanitizeVodRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(404).send({ error: 'Invalid room ID.' });
    }
    pruneRooms(Date.now());
    const cached = replays.get(roomId);
    if (cached === undefined) {
      return reply.code(404).send({ error: 'Replay not found.' });
    }
    const room = rooms.get(roomId);
    if (room) room.lastAccessMs = Date.now();
    return reply.header('cache-control', 'no-store').type('application/json; charset=utf-8').send(cached);
  });

  server.post<{ Params: { roomId: string } }>(
    '/api/vod/:roomId/replay',
    { bodyLimit: REPLAY_BODY_LIMIT },
    async (request, reply) => {
      const roomId = sanitizeVodRoomId(request.params.roomId);
      if (!roomId) {
        return reply.code(404).send({ error: 'Invalid room ID.' });
      }
      if (headerExceeds(request.headers['content-length'], MAX_REPLAY_BYTES)) {
        return reply.code(413).send({ error: 'Replay exceeds 2 MB limit.' });
      }
      if (serializedByteLength(request.body) > MAX_REPLAY_BYTES) {
        return reply.code(413).send({ error: 'Replay exceeds 2 MB limit.' });
      }
      const film = sanitizeReplayFilm(request.body);
      if (!film) {
        return reply.code(400).send({ error: 'Invalid replay film JSON (expected schemaVersion: 1).' });
      }
      const serialized = JSON.stringify(film);
      if (Buffer.byteLength(serialized, 'utf8') > MAX_REPLAY_BYTES) {
        return reply.code(413).send({ error: 'Replay exceeds 2 MB limit.' });
      }
      const room = getOrCreateRoom(roomId);
      const now = Date.now();
      replays.set(roomId, serialized);
      room.state = {
        ...room.state,
        mode: 'replay',
        timeSec: 0,
        playing: false,
        updatedAtMs: now,
        version: room.state.version + 1,
      };
      room.lastAccessMs = now;
      broadcast(room, 'replay', {
        hasReplay: true,
        game: film.game ?? null,
        durationSec: film.durationSec,
        frames: film.frames.length,
        episodes: film.episodes?.length ?? 0,
        version: room.state.version,
      });
      broadcast(room, 'state', { clientId: null, state: room.state });
      return reply.header('cache-control', 'no-store').send({
        ok: true,
        hasReplay: true,
        state: room.state,
        durationSec: film.durationSec,
        frames: film.frames.length,
        episodes: film.episodes?.length ?? 0,
      });
    },
  );

  server.get<{ Params: { roomId: string } }>('/api/vod/:roomId/events', (request, reply) => {
    const roomId = sanitizeVodRoomId(request.params.roomId);
    if (!roomId) {
      void reply.code(404).send({ error: 'Invalid room ID.' });
      return;
    }
    const room = getOrCreateRoom(roomId);
    if (room.clients.size >= MAX_PEERS_PER_ROOM) {
      void reply.code(503).header('retry-after', '15').send({ error: 'Room is full.' });
      return;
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
      const removed = room.clients.delete(client);
      if (removed) {
        room.lastAccessMs = Date.now();
        broadcast(room, 'peers', { peers: room.clients.size });
      }
      if (!raw.writableEnded && !raw.destroyed) {
        try {
          raw.end();
        } catch {
          // Socket already closed.
        }
      }
    };

    const client: VodSseClient = {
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

    room.clients.add(client);
    activeCleanups.add(cleanup);

    const heartbeat = setInterval(() => {
      room.lastAccessMs = Date.now();
      client.write(': ping\n\n');
    }, HEARTBEAT_MS);
    heartbeat.unref?.();

    request.raw.on('close', cleanup);
    raw.on('close', cleanup);

    client.write(
      formatSseEvent('init', {
        state: room.state,
        hasReplay: replays.has(roomId),
        peers: room.clients.size,
      }),
    );
    broadcast(room, 'peers', { peers: room.clients.size }, client);
  });

  server.post<{ Params: { roomId: string } }>('/api/vod/:roomId/sync', async (request, reply) => {
    const roomId = sanitizeVodRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(404).send({ error: 'Invalid room ID.' });
    }
    if (headerExceeds(request.headers['content-length'], MAX_SYNC_BYTES)) {
      return reply.code(413).send({ error: 'Sync payload exceeds 256 KB limit.' });
    }
    if (serializedByteLength(request.body) > MAX_SYNC_BYTES) {
      return reply.code(413).send({ error: 'Sync payload exceeds 256 KB limit.' });
    }
    if (!isRecord(request.body)) {
      return reply.code(400).send({ error: 'Invalid sync body.' });
    }
    const patch = sanitizeVodPatch(request.body.patch);
    if (!patch) {
      return reply.code(400).send({ error: 'Invalid sync patch.' });
    }
    const clientId = cleanText(request.body.clientId, MAX_CLIENT_ID_LEN) || null;
    const room = getOrCreateRoom(roomId);
    const now = Date.now();
    room.state = {
      ...room.state,
      ...patch,
      updatedAtMs: now,
      version: room.state.version + 1,
    };
    room.lastAccessMs = now;
    broadcast(room, 'state', { clientId, state: room.state });
    return reply.header('cache-control', 'no-store').send({ ok: true, state: room.state });
  });

  server.post<{ Params: { roomId: string } }>(
    '/api/vod/:roomId/cursor',
    { bodyLimit: MAX_CURSOR_BYTES },
    async (request, reply) => {
      const roomId = sanitizeVodRoomId(request.params.roomId);
      if (!roomId) {
        return reply.code(404).send({ error: 'Invalid room ID.' });
      }
      if (!isRecord(request.body)) {
        return reply.code(400).send({ error: 'Invalid cursor payload.' });
      }
      const clientId = cleanText(request.body.clientId, MAX_CLIENT_ID_LEN);
      if (!clientId) {
        return reply.code(400).send({ error: 'Missing clientId.' });
      }
      if (
        typeof request.body.x !== 'number' ||
        !Number.isFinite(request.body.x) ||
        typeof request.body.y !== 'number' ||
        !Number.isFinite(request.body.y)
      ) {
        return reply.code(400).send({ error: 'Invalid cursor coordinates.' });
      }
      const name = cleanText(request.body.name, MAX_AUTHOR_LEN) || DEFAULT_AUTHOR;
      const color =
        typeof request.body.color === 'string' && HEX_COLOR_RE.test(request.body.color)
          ? request.body.color.toLowerCase()
          : '#c8ff2e';
      const payload = {
        clientId,
        name,
        color,
        x: roundTo(clamp(request.body.x, 0, 1), 10_000),
        y: roundTo(clamp(request.body.y, 0, 1), 10_000),
        active: request.body.active !== false,
      };
      const room = getOrCreateRoom(roomId);
      broadcast(room, 'cursor', payload);
      return reply.header('cache-control', 'no-store').send({ ok: true });
    },
  );
}
