import { randomBytes } from 'node:crypto';
import type { KrillionPackId, KrillionPrompt, KrillionTierId } from './krillion-data.js';
import {
  bracketForScore,
  evaluateKrillionAnswerSmart,
  resolveMultiplayerRound,
  selectPromptsForRun,
  toPublicPrompt,
  type EvaluatedAnswer,
  type MultiplayerResolvedPick,
  type MultiplayerRoundSubmission,
  type PublicPromptView,
} from './krillion-engine.js';

export const KRILLION_KRILL_COLORS = [
  '#ff5ca8',
  '#40d9ef',
  '#ffbe4f',
  '#5de2a5',
  '#c084fc',
  '#ff7a59',
  '#7fe7ff',
  '#ff5d73',
] as const;

export const ALLOWED_REACTIONS = ['🦐', '💀', '🧠', '🔥', '👀', '💎', '🤡', '🌊'] as const;

export type KrillionRoomPhase = 'lobby' | 'playing' | 'reveal' | 'finished';

export interface KrillionRoomConfigPatch {
  pack?: KrillionPackId | undefined;
  rounds?: number | undefined;
  roundSeconds?: number | undefined;
  collisionPenalty?: boolean | undefined;
}

export interface KrillionRoomConfig {
  pack: KrillionPackId;
  rounds: number;
  roundSeconds: number;
  collisionPenalty: boolean;
}

export interface KrillionRoomPlayerPublic {
  playerId: string;
  name: string;
  color: string;
  isHost: boolean;
  connected: boolean;
  ready: boolean;
  answeredCurrent: boolean;
  totalPoints: number;
  totalDepth: number;
  winsCount: number;
  lastDepthDelta: number;
  lastTier: KrillionTierId | null;
  tiers: KrillionTierId[];
}

export interface KrillionRoomRoundSummary {
  roundIndex: number;
  prompt: PublicPromptView;
  picks: MultiplayerResolvedPick[];
}

export interface KrillionRoomAwards {
  deepestPick: { playerName: string; answer: string; depth: number; prompt: string } | null;
  mostCleverTraps: { playerName: string; count: number } | null;
  mostCollisions: { playerName: string; count: number } | null;
}

export interface KrillionRoomPublicState {
  roomId: string;
  version: number;
  phase: KrillionRoomPhase;
  seriesGame: number;
  config: KrillionRoomConfig;
  hostId: string | null;
  players: KrillionRoomPlayerPublic[];
  roundIndex: number;
  totalRounds: number;
  currentPrompt: PublicPromptView | null;
  serverNowMs: number;
  roundEndsAtMs: number | null;
  revealEndsAtMs: number | null;
  lastRound: KrillionRoomRoundSummary | null;
  history: KrillionRoomRoundSummary[];
  winnerIds: string[];
  awards: KrillionRoomAwards | null;
}

export interface KrillionSseClient {
  playerId: string | null;
  write(chunk: string): void;
  close(): void;
}

interface InternalPlayer {
  playerId: string;
  name: string;
  color: string;
  connectedCount: number;
  ready: boolean;
  totalPoints: number;
  totalDepth: number;
  winsCount: number;
  lastDepthDelta: number;
  lastTier: KrillionTierId | null;
  tiers: KrillionTierId[];
  joinedAtMs: number;
}

interface InternalRoom {
  roomId: string;
  version: number;
  phase: KrillionRoomPhase;
  seriesGame: number;
  config: KrillionRoomConfig;
  hostId: string | null;
  players: Map<string, InternalPlayer>;
  prompts: KrillionPrompt[];
  roundIndex: number;
  roundEndsAtMs: number | null;
  revealEndsAtMs: number | null;
  currentSubmissions: Map<string, MultiplayerRoundSubmission>;
  revealReadyIds: Set<string>;
  history: KrillionRoomRoundSummary[];
  winnerIds: string[];
  awards: KrillionRoomAwards | null;
  roundTimer: ReturnType<typeof setTimeout> | null;
  revealTimer: ReturnType<typeof setTimeout> | null;
  clients: Set<KrillionSseClient>;
  lastAccessMs: number;
}

export interface KrillionRoomManagerHooks {
  getLiveCounts?: (promptId: string) => Promise<ReadonlyMap<string, number>> | ReadonlyMap<string, number>;
  recordAnswerHit?: (promptId: string, canonical: string) => void | Promise<void>;
  onMatchFinished?: (room: KrillionRoomPublicState) => void | Promise<void>;
}

const ROOM_ID_RE = /^[A-Z0-9-]{3,20}$/;
const MAX_ROOMS = 400;
const MAX_PLAYERS_PER_ROOM = 12;
const ROOM_IDLE_TTL_MS = 2 * 60 * 60_000;
const REVEAL_AUTO_ADVANCE_MS = 14_000;
const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function sanitizeRoomId(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!ROOM_ID_RE.test(cleaned)) return null;
  return cleaned;
}

export function generateRoomId(): string {
  const bytes = randomBytes(4);
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ROOM_ALPHABET[bytes[i]! % ROOM_ALPHABET.length]!;
  }
  return `KRL-${code}`;
}

export function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function cleanName(raw: string): string {
  const s = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 22);
  return s || 'Ныряльщик';
}

function cleanColor(raw: string | undefined, fallbackIndex: number): string {
  if (raw && (KRILLION_KRILL_COLORS as readonly string[]).includes(raw.toLowerCase())) {
    return raw.toLowerCase();
  }
  return KRILLION_KRILL_COLORS[fallbackIndex % KRILLION_KRILL_COLORS.length]!;
}

export class KrillionRoomManager {
  private readonly rooms = new Map<string, InternalRoom>();
  private readonly hooks: KrillionRoomManagerHooks;
  private readonly gcInterval: ReturnType<typeof setInterval>;

  constructor(hooks: KrillionRoomManagerHooks = {}) {
    this.hooks = hooks;
    this.gcInterval = setInterval(() => this.evictStaleRooms(), 5 * 60_000);
    this.gcInterval.unref?.();
  }

  destroy(): void {
    clearInterval(this.gcInterval);
    for (const room of this.rooms.values()) {
      this.clearTimers(room);
      for (const client of [...room.clients]) {
        client.close();
      }
      room.clients.clear();
    }
    this.rooms.clear();
  }

  createRoom(options?: KrillionRoomConfigPatch): KrillionRoomPublicState {
    this.evictStaleRooms();
    let roomId = generateRoomId();
    while (this.rooms.has(roomId)) {
      roomId = generateRoomId();
    }
    const room = this.initRoom(roomId, options);
    this.rooms.set(roomId, room);
    return this.toPublicState(room);
  }

  getOrCreateRoom(rawRoomId: string): KrillionRoomPublicState | null {
    const roomId = sanitizeRoomId(rawRoomId);
    if (!roomId) return null;
    let room = this.rooms.get(roomId);
    if (!room) {
      this.evictStaleRooms();
      room = this.initRoom(roomId);
      this.rooms.set(roomId, room);
    }
    room.lastAccessMs = Date.now();
    return this.toPublicState(room);
  }

  getRoomState(rawRoomId: string): KrillionRoomPublicState | null {
    const roomId = sanitizeRoomId(rawRoomId);
    if (!roomId) return null;
    const room = this.rooms.get(roomId);
    if (!room) return null;
    room.lastAccessMs = Date.now();
    return this.toPublicState(room);
  }

  private initRoom(roomId: string, config?: KrillionRoomConfigPatch): InternalRoom {
    const pack: KrillionPackId =
      config?.pack && ['mix', 'classic', 'gamer', 'science', 'culture'].includes(config.pack)
        ? config.pack
        : 'mix';
    const rounds =
      typeof config?.rounds === 'number' && [5, 7, 10].includes(config.rounds) ? config.rounds : 7;
    const roundSeconds =
      typeof config?.roundSeconds === 'number' && [15, 25, 35].includes(config.roundSeconds)
        ? config.roundSeconds
        : 25;
    return {
      roomId,
      version: 1,
      phase: 'lobby',
      seriesGame: 0,
      config: {
        pack,
        rounds,
        roundSeconds,
        collisionPenalty: config?.collisionPenalty !== false,
      },
      hostId: null,
      players: new Map(),
      prompts: [],
      roundIndex: 0,
      roundEndsAtMs: null,
      revealEndsAtMs: null,
      currentSubmissions: new Map(),
      revealReadyIds: new Set(),
      history: [],
      winnerIds: [],
      awards: null,
      roundTimer: null,
      revealTimer: null,
      clients: new Set(),
      lastAccessMs: Date.now(),
    };
  }

  attachClient(rawRoomId: string, client: KrillionSseClient): KrillionRoomPublicState | null {
    const roomId = sanitizeRoomId(rawRoomId);
    if (!roomId) return null;
    let room = this.rooms.get(roomId);
    if (!room) {
      room = this.initRoom(roomId);
      this.rooms.set(roomId, room);
    }
    room.clients.add(client);
    room.lastAccessMs = Date.now();
    if (client.playerId) {
      const p = room.players.get(client.playerId);
      if (p) {
        p.connectedCount += 1;
        this.bumpAndBroadcast(room);
      }
    }
    return this.toPublicState(room);
  }

  detachClient(rawRoomId: string, client: KrillionSseClient): void {
    const roomId = sanitizeRoomId(rawRoomId);
    if (!roomId) return;
    const room = this.rooms.get(roomId);
    if (!room) return;
    const removed = room.clients.delete(client);
    if (!removed) return;
    room.lastAccessMs = Date.now();
    if (client.playerId) {
      const p = room.players.get(client.playerId);
      if (p) {
        p.connectedCount = Math.max(0, p.connectedCount - 1);
        this.ensureActiveHost(room);
        this.bumpAndBroadcast(room);
        // Check if everyone still connected has answered during playing
        if (room.phase === 'playing') {
          this.checkEarlyRoundResolve(room);
        }
      }
    }
  }

  joinPlayer(
    rawRoomId: string,
    input: { playerId: string; name: string; color?: string | undefined; ready?: boolean | undefined },
  ): { ok: true; state: KrillionRoomPublicState } | { ok: false; error: string; status: number } {
    const roomId = sanitizeRoomId(rawRoomId);
    if (!roomId) return { ok: false, error: 'Некорректный код комнаты.', status: 404 };
    let room = this.rooms.get(roomId);
    if (!room) {
      room = this.initRoom(roomId);
      this.rooms.set(roomId, room);
    }
    const playerId = input.playerId.trim().slice(0, 48);
    if (!playerId) return { ok: false, error: 'Отсутствует playerId.', status: 400 };

    const existing = room.players.get(playerId);
    if (existing) {
      existing.name = cleanName(input.name);
      if (input.color) existing.color = cleanColor(input.color, room.players.size);
      if (typeof input.ready === 'boolean') existing.ready = input.ready;
    } else {
      if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
        return { ok: false, error: `Комната заполнена (максимум ${MAX_PLAYERS_PER_ROOM} игроков).`, status: 409 };
      }
      const hasSse = [...room.clients].some((c) => c.playerId === playerId);
      const player: InternalPlayer = {
        playerId,
        name: cleanName(input.name),
        color: cleanColor(input.color, room.players.size),
        connectedCount: hasSse ? 1 : 0,
        ready: input.ready ?? true,
        totalPoints: 0,
        totalDepth: 0,
        winsCount: 0,
        lastDepthDelta: 0,
        lastTier: null,
        tiers: [],
        joinedAtMs: Date.now(),
      };
      room.players.set(playerId, player);
      if (!room.hostId) {
        room.hostId = playerId;
      }
    }

    this.ensureActiveHost(room);
    const state = this.bumpAndBroadcast(room);
    return { ok: true, state };
  }

  updateConfig(
    rawRoomId: string,
    playerId: string,
    patch: KrillionRoomConfigPatch,
  ): { ok: true; state: KrillionRoomPublicState } | { ok: false; error: string; status: number } {
    const room = this.getInternal(rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    if (room.hostId && room.hostId !== playerId) {
      return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
    }
    if (room.phase !== 'lobby' && room.phase !== 'finished') {
      return { ok: false, error: 'Нельзя менять настройки во время погружения.', status: 409 };
    }
    if (patch.pack && ['mix', 'classic', 'gamer', 'science', 'culture'].includes(patch.pack)) {
      room.config.pack = patch.pack;
    }
    if (typeof patch.rounds === 'number' && [5, 7, 10].includes(patch.rounds)) {
      room.config.rounds = patch.rounds;
    }
    if (typeof patch.roundSeconds === 'number' && [15, 25, 35].includes(patch.roundSeconds)) {
      room.config.roundSeconds = patch.roundSeconds;
    }
    if (typeof patch.collisionPenalty === 'boolean') {
      room.config.collisionPenalty = patch.collisionPenalty;
    }
    return { ok: true, state: this.bumpAndBroadcast(room) };
  }

  startMatch(
    rawRoomId: string,
    playerId: string,
  ): { ok: true; state: KrillionRoomPublicState } | { ok: false; error: string; status: number } {
    const room = this.getInternal(rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    if (room.hostId && room.hostId !== playerId) {
      return { ok: false, error: 'Запустить заныр может только хост.', status: 403 };
    }
    if (room.players.size === 0) {
      return { ok: false, error: 'В комнате ещё нет игроков.', status: 400 };
    }
    if (room.phase === 'playing' || room.phase === 'reveal') {
      return { ok: false, error: 'Погружение уже идёт.', status: 409 };
    }

    this.clearTimers(room);
    room.seriesGame += 1;
    const seed = `${room.roomId}:${room.seriesGame}:${randomBytes(4).toString('hex')}`;
    room.prompts = selectPromptsForRun({
      pack: room.config.pack,
      seed,
      count: room.config.rounds,
    });
    room.roundIndex = 0;
    room.history = [];
    room.winnerIds = [];
    room.awards = null;
    for (const p of room.players.values()) {
      p.totalPoints = 0;
      p.totalDepth = 0;
      p.lastDepthDelta = 0;
      p.lastTier = null;
      p.tiers = [];
    }

    this.beginRound(room, 0);
    return { ok: true, state: this.toPublicState(room) };
  }

  async submitAnswer(
    rawRoomId: string,
    playerId: string,
    rawAnswer: string,
    options?: { allowRetry?: boolean | undefined },
  ): Promise<{ ok: true; state: KrillionRoomPublicState } | { ok: false; error: string; status: number }> {
    const room = this.getInternal(rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    if (room.phase !== 'playing') {
      return { ok: false, error: 'Сейчас не идёт приём ответов.', status: 409 };
    }
    const player = room.players.get(playerId);
    if (!player) {
      return { ok: false, error: 'Сначала войди в комнату.', status: 403 };
    }
    if (room.currentSubmissions.has(playerId)) {
      return { ok: true, state: this.toPublicState(room) };
    }

    const trimmed = rawAnswer.trim();
    const allowRetry = options?.allowRetry === true;
    let preEvaluated: EvaluatedAnswer | undefined;

    if (allowRetry) {
      if (!trimmed) {
        return {
          ok: false,
          status: 422,
          error: 'Введи ответ — таймер ещё идёт!',
        };
      }
      const roundIndexAtStart = room.roundIndex;
      const prompt = room.prompts[roundIndexAtStart];
      if (prompt) {
        const liveCounts = this.hooks.getLiveCounts ? await this.hooks.getLiveCounts(prompt.id) : undefined;
        const evaluation = await evaluateKrillionAnswerSmart(prompt.id, trimmed, liveCounts);

        // Guard against race if round resolved while Wikipedia verification was in flight
        if (room.phase !== 'playing' || room.roundIndex !== roundIndexAtStart) {
          return { ok: false, error: 'Раунд уже завершился.', status: 409 };
        }
        if (room.currentSubmissions.has(playerId)) {
          return { ok: true, state: this.toPublicState(room) };
        }

        if (!evaluation.matched) {
          return {
            ok: false,
            status: 422,
            error: `«${trimmed}» не найдено в базе — попробуй другой ответ! Таймер ещё идёт.`,
          };
        }
        preEvaluated = evaluation;
      }
    }

    room.currentSubmissions.set(playerId, {
      playerId,
      playerName: player.name,
      rawInput: rawAnswer.slice(0, 80),
      submittedAtMs: Date.now(),
      ...(preEvaluated ? { preEvaluated } : {}),
    });

    const resolvedNow = await this.checkEarlyRoundResolve(room);
    if (!resolvedNow) {
      this.bumpAndBroadcast(room);
    }
    return { ok: true, state: this.toPublicState(room) };
  }

  advanceFromReveal(
    rawRoomId: string,
    playerId: string,
  ): { ok: true; state: KrillionRoomPublicState } | { ok: false; error: string; status: number } {
    const room = this.getInternal(rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    if (room.phase !== 'reveal') {
      return { ok: true, state: this.toPublicState(room) };
    }
    room.revealReadyIds.add(playerId);
    const activeCount = this.countActivePlayers(room);
    if (room.hostId === playerId || room.revealReadyIds.size >= Math.max(1, activeCount)) {
      this.proceedAfterReveal(room);
    } else {
      this.bumpAndBroadcast(room);
    }
    return { ok: true, state: this.toPublicState(room) };
  }

  sendReaction(
    rawRoomId: string,
    playerId: string,
    emoji: string,
  ): { ok: true } | { ok: false; error: string; status: number } {
    const room = this.getInternal(rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Игрок не в комнате.', status: 403 };
    if (!(ALLOWED_REACTIONS as readonly string[]).includes(emoji)) {
      return { ok: false, error: 'Неподдерживаемая реакция.', status: 400 };
    }
    room.lastAccessMs = Date.now();
    this.broadcastRaw(room, 'reaction', {
      playerId: player.playerId,
      playerName: player.name,
      color: player.color,
      emoji,
      ts: Date.now(),
    });
    return { ok: true };
  }

  private beginRound(room: InternalRoom, index: number): void {
    this.clearTimers(room);
    room.phase = 'playing';
    room.roundIndex = index;
    room.currentSubmissions.clear();
    room.revealReadyIds.clear();
    room.revealEndsAtMs = null;
    const ms = room.config.roundSeconds * 1000;
    room.roundEndsAtMs = Date.now() + ms;
    room.roundTimer = setTimeout(() => {
      void this.resolveCurrentRound(room);
    }, ms + 350);
    room.roundTimer.unref?.();
    this.bumpAndBroadcast(room);
  }

  private countActivePlayers(room: InternalRoom): number {
    let connected = 0;
    for (const p of room.players.values()) {
      if (p.connectedCount > 0) connected++;
    }
    return connected > 0 ? connected : room.players.size;
  }

  private async checkEarlyRoundResolve(room: InternalRoom): Promise<boolean> {
    if (room.phase !== 'playing') return false;
    const connectedIds = [...room.players.values()].filter((p) => p.connectedCount > 0).map((p) => p.playerId);
    const targetIds = connectedIds.length > 0 ? connectedIds : [...room.players.keys()];
    if (targetIds.length === 0) return false;
    const allSubmitted = targetIds.every((id) => room.currentSubmissions.has(id));
    if (!allSubmitted) return false;
    await this.resolveCurrentRound(room);
    return true;
  }

  async resolveCurrentRound(room: InternalRoom): Promise<void> {
    if (room.phase !== 'playing') return;
    this.clearTimers(room);
    const prompt = room.prompts[room.roundIndex];
    if (!prompt) {
      this.finishMatch(room);
      return;
    }

    // Build submissions for every player in the room (missing -> empty timeout)
    const submissions: MultiplayerRoundSubmission[] = [...room.players.values()].map((p) => {
      const existing = room.currentSubmissions.get(p.playerId);
      return (
        existing ?? {
          playerId: p.playerId,
          playerName: p.name,
          rawInput: '',
          submittedAtMs: Date.now(),
        }
      );
    });

    const liveCounts = this.hooks.getLiveCounts ? await this.hooks.getLiveCounts(prompt.id) : undefined;
    const picks = resolveMultiplayerRound(prompt.id, submissions, {
      collisionPenalty: room.config.collisionPenalty,
      ...(liveCounts ? { liveCounts } : {}),
    });

    // Apply scores & record real answer stats
    for (const pick of picks) {
      const player = room.players.get(pick.playerId);
      if (!player) continue;
      player.totalPoints += pick.finalPoints;
      player.totalDepth += pick.finalDepth;
      player.lastDepthDelta = pick.finalDepth;
      player.lastTier = pick.tier;
      player.tiers.push(pick.tier);
      if (pick.matched && pick.canonical && this.hooks.recordAnswerHit) {
        void Promise.resolve(this.hooks.recordAnswerHit(prompt.id, pick.canonical)).catch(() => {});
      }
    }

    const summary: KrillionRoomRoundSummary = {
      roundIndex: room.roundIndex,
      prompt: toPublicPrompt(prompt),
      picks: picks.sort((a, b) => b.finalDepth - a.finalDepth),
    };
    room.history.push(summary);
    room.phase = 'reveal';
    room.roundEndsAtMs = null;
    room.revealReadyIds.clear();
    room.revealEndsAtMs = Date.now() + REVEAL_AUTO_ADVANCE_MS;

    room.revealTimer = setTimeout(() => {
      this.proceedAfterReveal(room);
    }, REVEAL_AUTO_ADVANCE_MS);
    room.revealTimer.unref?.();

    this.bumpAndBroadcast(room);
  }

  private proceedAfterReveal(room: InternalRoom): void {
    if (room.phase !== 'reveal') return;
    this.clearTimers(room);
    const nextIdx = room.roundIndex + 1;
    if (nextIdx < room.prompts.length) {
      this.beginRound(room, nextIdx);
    } else {
      this.finishMatch(room);
    }
  }

  private finishMatch(room: InternalRoom): void {
    this.clearTimers(room);
    room.phase = 'finished';
    room.roundEndsAtMs = null;
    room.revealEndsAtMs = null;

    const sorted = [...room.players.values()].sort((a, b) => b.totalDepth - a.totalDepth);
    const topDepth = sorted[0]?.totalDepth ?? 0;
    const winners = sorted.filter((p) => p.totalDepth === topDepth);
    room.winnerIds = winners.map((w) => w.playerId);
    if (room.players.size >= 2 && topDepth > 0) {
      for (const w of winners) {
        w.winsCount += 1;
      }
    }

    // Compute match superlative awards
    let deepestPick: KrillionRoomAwards['deepestPick'] = null;
    const trapCounts = new Map<string, { name: string; count: number }>();
    const collisionCounts = new Map<string, { name: string; count: number }>();

    for (const h of room.history) {
      for (const p of h.picks) {
        if (p.matched && p.canonical && p.finalDepth > 0) {
          if (!deepestPick || p.finalDepth > deepestPick.depth) {
            deepestPick = {
              playerName: p.playerName,
              answer: p.canonical,
              depth: p.finalDepth,
              prompt: h.prompt.prompt,
            };
          }
        }
        if (p.tier === 'too_clever') {
          const cur = trapCounts.get(p.playerId) ?? { name: p.playerName, count: 0 };
          cur.count += 1;
          trapCounts.set(p.playerId, cur);
        }
        if (p.collidedWith.length > 0) {
          const cur = collisionCounts.get(p.playerId) ?? { name: p.playerName, count: 0 };
          cur.count += 1;
          collisionCounts.set(p.playerId, cur);
        }
      }
    }

    const topTrap = [...trapCounts.values()].sort((a, b) => b.count - a.count)[0];
    const topCol = [...collisionCounts.values()].sort((a, b) => b.count - a.count)[0];
    room.awards = {
      deepestPick,
      mostCleverTraps: topTrap ? { playerName: topTrap.name, count: topTrap.count } : null,
      mostCollisions: topCol ? { playerName: topCol.name, count: topCol.count } : null,
    };

    const pub = this.bumpAndBroadcast(room);
    if (this.hooks.onMatchFinished) {
      void Promise.resolve(this.hooks.onMatchFinished(pub)).catch(() => {});
    }
  }

  private ensureActiveHost(room: InternalRoom): void {
    const current = room.hostId ? room.players.get(room.hostId) : undefined;
    if (current && (current.connectedCount > 0 || [...room.players.values()].every((p) => p.connectedCount === 0))) {
      return;
    }
    const online = [...room.players.values()]
      .filter((p) => p.connectedCount > 0)
      .sort((a, b) => a.joinedAtMs - b.joinedAtMs);
    if (online[0]) {
      room.hostId = online[0].playerId;
      return;
    }
    const first = [...room.players.values()].sort((a, b) => a.joinedAtMs - b.joinedAtMs)[0];
    room.hostId = first ? first.playerId : null;
  }

  private getInternal(rawRoomId: string): InternalRoom | null {
    const roomId = sanitizeRoomId(rawRoomId);
    if (!roomId) return null;
    const room = this.rooms.get(roomId);
    if (!room) return null;
    room.lastAccessMs = Date.now();
    return room;
  }

  private clearTimers(room: InternalRoom): void {
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = null;
    }
    if (room.revealTimer) {
      clearTimeout(room.revealTimer);
      room.revealTimer = null;
    }
  }

  private toPublicState(room: InternalRoom): KrillionRoomPublicState {
    const prompt = room.prompts[room.roundIndex];
    const players: KrillionRoomPlayerPublic[] = [...room.players.values()]
      .sort((a, b) => {
        if (room.phase === 'lobby') return a.joinedAtMs - b.joinedAtMs;
        if (b.totalDepth !== a.totalDepth) return b.totalDepth - a.totalDepth;
        return a.joinedAtMs - b.joinedAtMs;
      })
      .map((p) => ({
        playerId: p.playerId,
        name: p.name,
        color: p.color,
        isHost: room.hostId === p.playerId,
        connected: p.connectedCount > 0,
        ready: p.ready,
        answeredCurrent: room.currentSubmissions.has(p.playerId),
        totalPoints: p.totalPoints,
        totalDepth: p.totalDepth,
        winsCount: p.winsCount,
        lastDepthDelta: p.lastDepthDelta,
        lastTier: p.lastTier,
        tiers: [...p.tiers],
      }));

    return {
      roomId: room.roomId,
      version: room.version,
      phase: room.phase,
      seriesGame: room.seriesGame,
      config: { ...room.config },
      hostId: room.hostId,
      players,
      roundIndex: room.roundIndex,
      totalRounds: room.prompts.length || room.config.rounds,
      currentPrompt:
        (room.phase === 'playing' || room.phase === 'reveal') && prompt ? toPublicPrompt(prompt) : null,
      serverNowMs: Date.now(),
      roundEndsAtMs: room.roundEndsAtMs,
      revealEndsAtMs: room.revealEndsAtMs,
      lastRound: room.history.length > 0 ? room.history[room.history.length - 1]! : null,
      history: room.phase === 'finished' ? [...room.history] : [],
      winnerIds: [...room.winnerIds],
      awards: room.awards,
    };
  }

  private bumpAndBroadcast(room: InternalRoom): KrillionRoomPublicState {
    room.version += 1;
    room.lastAccessMs = Date.now();
    const state = this.toPublicState(room);
    this.broadcastRaw(room, 'state', state);
    return state;
  }

  private broadcastRaw(room: InternalRoom, event: string, data: unknown): void {
    const chunk = formatSseEvent(event, data);
    for (const client of [...room.clients]) {
      client.write(chunk);
    }
  }

  private evictStaleRooms(): void {
    const now = Date.now();
    for (const [id, room] of this.rooms) {
      if (room.clients.size === 0 && now - room.lastAccessMs > ROOM_IDLE_TTL_MS) {
        this.clearTimers(room);
        this.rooms.delete(id);
      }
    }
    if (this.rooms.size > MAX_ROOMS) {
      const victims = [...this.rooms.values()]
        .filter((r) => r.clients.size === 0)
        .sort((a, b) => a.lastAccessMs - b.lastAccessMs);
      for (const v of victims) {
        if (this.rooms.size <= MAX_ROOMS) break;
        this.clearTimers(v);
        this.rooms.delete(v.roomId);
      }
    }
  }
}

export function roomPlayerBracket(totalPoints: number, rounds: number) {
  return bracketForScore(totalPoints, rounds);
}
