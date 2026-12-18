import {
  BUILTIN_KARAOKE_PRESETS,
  isAllowedKaraokePreviewUrl,
  isValidKaraokeAudioId,
  parseKaraokeRutubeId,
  parseKaraokeYoutubeId,
  parseLrcLyrics,
  parsePlainLyricsToLines,
  type KaraokeLine,
  type KaraokeLineSection,
} from './karaoke-media.js';
import { shuffleArray, type PartyGameEngine, type PartyGameId, type PartyPlayer } from './hub-core.js';

/**
 * Игровой движок «🎤 Караоке-Клуб» (`karaoke`, `/games/karaoke`).
 * Фазы: `lobby` -> `singing` -> `voting` -> `results`.
 *
 * Режимы распределения строк (`distributionMode`):
 * - `roles`: По ролям + Припев хором (куплеты чередуются, припевы поют все `'ALL'`).
 * - `random`: Рандом-Эстафета (случайное сбалансированное распределение строк).
 * - `chaos`: Хаос-Фразы (случайные прыжки + вокальные челленджи на каждой строке).
 * - `duel`: Перестрелка 1v1 (быстрая поочерёдная смена каждую строку в куплетах/бридже, припев `'ALL'`).
 * - `fx_roulette`: FX-Рулетка (сбалансированные ходы + автопереключение живых голосовых FX каждые 1–2 строки).
 *
 * Режимы звука (`vocalMode`): `'plus'` (100%), `'backing'` (бэки 35%), `'minus'` (Студийный минус / Vocal Remover).
 * Источники (`audioSource`): `'rutube'` (полный трек + студийный минус Rutube), `'youtube'` (полный трек + минус YouTube), `'uploaded'` (`.mp3`/`.wav`), `'preview'` (30с iTunes через CORS-чистый прокси), `'metronome'` (акапелла/метроном).
 */

export type KaraokePhase = 'lobby' | 'singing' | 'voting' | 'results';
export type KaraokeSyncStage = 'idle' | 'preparing' | 'playing';
export type KaraokeDistributionMode = 'roles' | 'random' | 'chaos' | 'duel' | 'fx_roulette';
export type KaraokeVocalMode = 'plus' | 'backing' | 'minus';
export type KaraokeAudioSource = 'rutube' | 'youtube' | 'uploaded' | 'preview' | 'metronome';
export type KaraokePauseReason = 'user' | 'buffering' | 'ad';

export interface KaraokePlayerSyncReady {
  ready: boolean;
  clockReady: boolean;
  mediaReady: boolean;
  rttMs: number;
  voiceDelayMs: number;
  route: string;
  reportedAtMs: number;
}

export interface KaraokeConfig {
  distributionMode: KaraokeDistributionMode;
  vocalMode: KaraokeVocalMode;
  lyricsOffsetSec: number;
  expressMode: boolean;
  reverbEnabled: boolean;
}

export interface KaraokeTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  audioSource: KaraokeAudioSource;
  previewUrl: string;
  audioUrl: string;
  rutubeId?: string;
  rutubeMinusId?: string;
  youtubeId?: string;
  youtubeMinusId?: string;
  durationSec: number;
  hasSynced: boolean;
  lines: KaraokeLine[];
}

export interface KaraokeQueueItem {
  queueId: string;
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  album: string;
  durationSec: number;
  artworkUrl: string;
  previewUrl: string;
  addedById: string;
  addedByName: string;
}

export interface KaraokeEnergyStats {
  level: number;
  peak: number;
  totalEnergy: number;
  samples: number;
  vocalPoints: number;
  updatedAtMs: number;
  lastScoreAtMs: number;
}

export interface KaraokePlayerResult {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  assignedLines: number;
  votes: number;
  voters: string[];
  vocalPoints: number;
  votePoints: number;
  starBonus: number;
  pointsEarned: number;
  peakEnergy: number;
  avgEnergy: number;
  isStarWinner: boolean;
  award: string;
}

export interface KaraokeRoundAwards {
  starWinnerIds: string[];
  loudestSingerId: string | null;
  mostActiveSingerId: string | null;
}

export interface KaraokeState {
  phase: KaraokePhase;
  syncStage: KaraokeSyncStage;
  prepareStartedAtMs: number | null;
  prepareTimeoutAtMs: number | null;
  readyByPlayer: Record<string, KaraokePlayerSyncReady>;
  recommendedLeadMsByPlayer: Record<string, number>;
  roundNumber: number;
  config: KaraokeConfig;
  track: KaraokeTrack | null;
  assignmentSeed: number;
  startedAtMs: number | null;
  performanceSeq: number;
  effectiveDurationSec: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  isPaused: boolean;
  pausedAtTrackSec: number;
  pausedAtMs: number | null;
  pausedById: string | null;
  pausedByName: string | null;
  pausedReason: KaraokePauseReason | null;
  syncRev: number;
  energyByPlayer: Record<string, KaraokeEnergyStats>;
  votes: Record<string, string>;
  scores: Record<string, number>;
  stars: Record<string, number>;
  queue: KaraokeQueueItem[];
  lastRoundResults: KaraokePlayerResult[];
  lastRoundAwards: KaraokeRoundAwards;
}

export const KARAOKE_CHAOS_CHALLENGES = [
  '🎭 Оперным голосом!',
  '🤫 Шёпотом!',
  '🤘 Скримом!',
  '🤖 Как робот!',
  '😭 Со слезами!',
  '👑 Как император!',
  '🤠 Как ковбой!',
  '🧛 Как граф Дракула!',
  '🐿️ Писклявым голосом!',
  '📻 Как диктор новостей!',
  '😴 Сонно, зевая!',
  '🔥 С максимальным пафосом!',
] as const;

export const KARAOKE_FX_ROULETTE_ITEMS = [
  { id: 'autotune', label: 'АВТОТЮН' },
  { id: 'chipmunk', label: 'БУРУНДУК' },
  { id: 'demon', label: 'ДЕМОН' },
  { id: 'robot', label: 'РОБОТ' },
  { id: 'radio', label: 'РАЦИЯ' },
  { id: 'drunk', label: 'ПЬЯНЫЙ' },
  { id: 'bitcrush', label: '8-BIT' },
  { id: 'concert', label: 'СТАДИОН' },
] as const;

const VALID_DISTRIBUTION_MODES = new Set<KaraokeDistributionMode>([
  'roles',
  'random',
  'chaos',
  'duel',
  'fx_roulette',
]);

const PREPARE_TIMEOUT_MS = 8_000;
const POST_BARRIER_COUNTDOWN_MS = 2_600;
const SINGING_END_GRACE_SEC = 12;
const MAX_RTT_MS = 3_000;
const MAX_VOICE_DELAY_MS = 800;
const MAX_RECOMMENDED_LEAD_MS = 260;
const LIVE_VOICE_DELAY_RECALC_DELTA_MS = 30;
const VOTING_SECONDS = 45;
const EXPRESS_CLIP_SECONDS = 31;
const MIN_LYRICS_OFFSET = -10;
const MAX_LYRICS_OFFSET = 60;
const MAX_VOCAL_POINTS_PER_ROUND = 400;
const ENERGY_SCORE_COOLDOWN_MS = 400;
const ENERGY_LIVE_DECAY_MS = 2_600;
const MAX_TRACK_LINES = 260;
const MAX_QUEUE_ITEMS = 30;

const VALID_SECTIONS = new Set<KaraokeLineSection>(['verse', 'chorus', 'bridge']);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function clampOffset(raw: number): number {
  const clamped = Math.max(MIN_LYRICS_OFFSET, Math.min(MAX_LYRICS_OFFSET, raw));
  return Math.round(clamped * 10) / 10;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function sanitizeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeLocalAudioUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const match = /^\/api\/games\/karaoke\/audio\/(kaud-[0-9a-f]{16})$/.exec(trimmed);
  if (match?.[1] && isValidKaraokeAudioId(match[1])) {
    return `/api/games/karaoke/audio/${match[1]}`;
  }
  return '';
}

function extractAllowedPreviewUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1500) return '';
  if (isAllowedKaraokePreviewUrl(trimmed)) return trimmed;
  const proxyMatch = /^\/api\/games\/karaoke\/(?:preview-proxy|proxy-audio|audio-proxy)\?url=(.+)$/.exec(trimmed);
  if (proxyMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(proxyMatch[1].split('&')[0] ?? '');
      if (decoded && isAllowedKaraokePreviewUrl(decoded)) return decoded;
    } catch {
      return '';
    }
  }
  return '';
}

function normalizeQueueDedupeKey(artist: string, title: string): string {
  const norm = (s: string): string => s.toLowerCase().replace(/\s+/g, ' ').trim();
  return `${norm(artist)}::${norm(title)}`;
}

function sanitizeTrackLines(raw: unknown): KaraokeLine[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const out: KaraokeLine[] = [];

  for (let i = 0; i < Math.min(MAX_TRACK_LINES, raw.length); i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const text = typeof item.text === 'string' ? item.text.replace(/\s+/g, ' ').trim().slice(0, 180) : '';
    if (!text) continue;

    const startSec =
      typeof item.startSec === 'number' && Number.isFinite(item.startSec)
        ? Math.max(0, Math.min(900, Math.round(item.startSec * 100) / 100))
        : i * 3;
    const rawEnd =
      typeof item.endSec === 'number' && Number.isFinite(item.endSec) ? item.endSec : startSec + 3.2;
    const endSec = Math.round(Math.max(startSec + 0.3, Math.min(startSec + 12, rawEnd)) * 100) / 100;
    const rawSec = typeof item.section === 'string' ? item.section : 'verse';
    const section: KaraokeLineSection = VALID_SECTIONS.has(rawSec as KaraokeLineSection)
      ? (rawSec as KaraokeLineSection)
      : 'verse';
    const id =
      typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 24) : `kl-${out.length + 1}`;
    const fxTag =
      typeof item.fxTag === 'string' && item.fxTag.trim() ? item.fxTag.trim().slice(0, 24) : undefined;

    out.push({ id, startSec, endSec, text, section, ...(fxTag ? { fxTag } : {}) });
  }

  out.sort((a, b) => a.startSec - b.startSec);

  for (let i = 0; i < out.length - 1; i++) {
    const curr = out[i]!;
    const next = out[i + 1]!;
    const maxEnd = Math.round(Math.max(curr.startSec + 0.3, next.startSec - 0.02) * 100) / 100;
    if (curr.endSec > maxEnd) {
      curr.endSec = maxEnd;
    }
  }

  return out;
}

function suggestPreviewOffsetSec(
  lines: readonly KaraokeLine[],
  expressMode: boolean,
  audioSource: KaraokeAudioSource,
  durationSec: number,
): number {
  if (audioSource !== 'preview' || !expressMode || lines.length < 4) {
    return 0;
  }

  // If the first detected chorus starts in the typical iTunes 30s preview window [18s..58s],
  // align lyrics smoothly so players jump straight into singing the hook!
  if (durationSec >= 75) {
    const firstChorus = lines.find((l) => l.section === 'chorus' && l.startSec >= 18 && l.startSec <= 58);
    if (firstChorus) {
      return clampOffset(Math.max(0, Math.floor(firstChorus.startSec - 1)));
    }
  }

  // If lyrics have a very long intro (> 30s with zero lines in 0..28s), shift to first line
  const firstLine = lines[0];
  if (firstLine && firstLine.startSec > 28 && firstLine.startSec <= 60) {
    return clampOffset(Math.floor(firstLine.startSec - 1));
  }

  return 0;
}

function computeEffectiveDurationSec(track: KaraokeTrack, expressMode: boolean): number {
  if (track.audioSource === 'preview' && expressMode) {
    return EXPRESS_CLIP_SECONDS;
  }
  const lastLineEnd = track.lines.length > 0 ? track.lines[track.lines.length - 1]!.endSec : 0;
  const base = Math.max(track.durationSec, Math.ceil(lastLineEnd + 2));
  return Math.max(20, Math.min(600, base));
}

function buildBalancedPlayerBag(count: number, players: readonly PartyPlayer[]): string[] {
  if (count <= 0 || players.length === 0) return [];
  const bag: string[] = [];
  const shuffledPlayers = shuffleArray(players);
  const fullCycles = Math.floor(count / shuffledPlayers.length);
  const remainder = count % shuffledPlayers.length;

  for (let c = 0; c < fullCycles; c++) {
    for (const p of shuffledPlayers) bag.push(p.playerId);
  }
  for (let r = 0; r < remainder; r++) {
    bag.push(shuffledPlayers[r]!.playerId);
  }

  const mixed = shuffleArray(bag);

  // Smooth out accidental 3+ streaks of the same singer when multiple players are present
  if (players.length >= 2) {
    for (let i = 2; i < mixed.length; i++) {
      if (mixed[i] === mixed[i - 1] && mixed[i] === mixed[i - 2]) {
        for (let j = i + 1; j < mixed.length; j++) {
          if (mixed[j] !== mixed[i]) {
            const tmp = mixed[i]!;
            mixed[i] = mixed[j]!;
            mixed[j] = tmp;
            break;
          }
        }
      }
    }
  }

  return mixed;
}

function pickNonRepeatingChallenge(prevTag: string | undefined): string {
  const pool = KARAOKE_CHAOS_CHALLENGES;
  let picked = pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
  if (picked === prevTag && pool.length > 1) {
    const idx = (pool.indexOf(picked) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    picked = pool[idx] ?? pool[0];
  }
  return picked;
}

function createSeededRng(seedInput: number): () => number {
  let s = (Math.floor(seedInput) >>> 0) || 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeedString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function pickDeterministicNonRepeatingFx(
  prevFxId: string | undefined,
  rng: () => number,
): (typeof KARAOKE_FX_ROULETTE_ITEMS)[number] {
  const pool = KARAOKE_FX_ROULETTE_ITEMS;
  let idx = Math.floor(rng() * pool.length);
  if (pool[idx]?.id === prevFxId && pool.length > 1) {
    idx = (idx + 1 + Math.floor(rng() * (pool.length - 1))) % pool.length;
  }
  return pool[idx] ?? pool[0];
}

/**
 * Распределяет строки песни между игроками согласно `distributionMode` (`roles` / `random` / `chaos` / `duel` / `fx_roulette`).
 */
export function assignKaraokeLines(
  sourceLines: readonly KaraokeLine[],
  players: readonly PartyPlayer[],
  mode: KaraokeDistributionMode,
  shuffleOrderOrSeed: boolean | number = false,
  seedArg?: number,
): KaraokeLine[] {
  if (sourceLines.length === 0) return [];

  const shuffleOrder = typeof shuffleOrderOrSeed === 'boolean' ? shuffleOrderOrSeed : false;
  const numericSeed =
    typeof shuffleOrderOrSeed === 'number' && Number.isFinite(shuffleOrderOrSeed)
      ? shuffleOrderOrSeed
      : typeof seedArg === 'number' && Number.isFinite(seedArg)
        ? seedArg
        : 0;
  const deterministicBase =
    (numericSeed * 2654435761) ^
    (sourceLines.length * 40503) ^
    hashSeedString(sourceLines[0]?.text ?? 'karaoke');
  const rng = createSeededRng(deterministicBase || 1337);

  if (players.length === 0) {
    let prevTag: string | undefined;
    let prevFxId: string | undefined;
    let linesSinceFx = 0;
    let nextFxStep = 1;
    return sourceLines.map((line, idx) => {
      const base: KaraokeLine = {
        id: line.id,
        startSec: line.startSec,
        endSec: line.endSec,
        text: line.text,
        section: line.section,
        assignedTo: 'ALL',
      };
      if (mode === 'chaos') {
        const tag = pickNonRepeatingChallenge(prevTag);
        prevTag = tag;
        base.challengeTag = tag;
      } else if (mode === 'fx_roulette') {
        if (idx === 0 || linesSinceFx >= nextFxStep) {
          const item = pickDeterministicNonRepeatingFx(prevFxId, rng);
          prevFxId = item.id;
          base.fxTag = item.id;
          base.challengeTag = `FX: ${item.label}`;
          linesSinceFx = 1;
          nextFxStep = rng() < 0.55 ? 2 : 1;
        } else {
          linesSinceFx += 1;
        }
      }
      return base;
    });
  }

  const orderedPlayers = shuffleOrder ? shuffleArray(players) : [...players];

  if (mode === 'duel') {
    if (orderedPlayers.length === 1) {
      const soloId = orderedPlayers[0]!.playerId;
      return sourceLines.map((line) => ({
        id: line.id,
        startSec: line.startSec,
        endSec: line.endSec,
        text: line.text,
        section: line.section,
        assignedTo: soloId,
      }));
    }

    const duelPlayers = shuffleOrder ? orderedPlayers : shuffleWithRng(orderedPlayers, rng);
    let duelCursor = 0;
    return sourceLines.map((line) => {
      if (line.section === 'chorus') {
        return {
          id: line.id,
          startSec: line.startSec,
          endSec: line.endSec,
          text: line.text,
          section: line.section,
          assignedTo: 'ALL',
        };
      }
      const assignee = duelPlayers[duelCursor % duelPlayers.length]!.playerId;
      duelCursor += 1;
      return {
        id: line.id,
        startSec: line.startSec,
        endSec: line.endSec,
        text: line.text,
        section: line.section,
        assignedTo: assignee,
      };
    });
  }

  if (mode === 'fx_roulette') {
    const hasChorus = sourceLines.some((l) => l.section === 'chorus');
    const nonChorusCount = sourceLines.filter((l) => l.section !== 'chorus').length;
    const linesPerTurn = nonChorusCount >= orderedPlayers.length * 2 ? 2 : 1;

    let cursor = 0;
    let turnCount = 0;
    let prevAssignee: string | undefined;
    let prevFxId: string | undefined;
    let linesSinceFx = 0;
    let nextFxStep = 1;

    return sourceLines.map((line, idx) => {
      const isFinaleChoir =
        !hasChorus && orderedPlayers.length > 1 && sourceLines.length >= 8 && idx >= sourceLines.length - 2;
      let assignedTo: string | 'ALL';
      if (line.section === 'chorus' || isFinaleChoir) {
        if (turnCount > 0) {
          cursor += 1;
          turnCount = 0;
        }
        assignedTo = 'ALL';
      } else {
        const prev = idx > 0 ? sourceLines[idx - 1] : undefined;
        if (prev && turnCount > 0 && line.startSec - prev.endSec >= 3.2) {
          cursor += 1;
          turnCount = 0;
        }
        assignedTo = orderedPlayers[cursor % orderedPlayers.length]!.playerId;
        turnCount += 1;
        if (turnCount >= linesPerTurn) {
          cursor += 1;
          turnCount = 0;
        }
      }

      const singerChanged = idx === 0 || assignedTo !== prevAssignee;
      prevAssignee = assignedTo;

      const out: KaraokeLine = {
        id: line.id,
        startSec: line.startSec,
        endSec: line.endSec,
        text: line.text,
        section: line.section,
        assignedTo,
      };

      if (singerChanged || linesSinceFx >= nextFxStep) {
        const item = pickDeterministicNonRepeatingFx(prevFxId, rng);
        prevFxId = item.id;
        out.fxTag = item.id;
        out.challengeTag = `FX: ${item.label}`;
        linesSinceFx = 1;
        nextFxStep = rng() < 0.6 ? 2 : 1;
      } else {
        linesSinceFx += 1;
      }

      return out;
    });
  }

  if (mode === 'roles') {
    const hasChorus = sourceLines.some((l) => l.section === 'chorus');
    const nonChorusCount = sourceLines.filter((l) => l.section !== 'chorus').length;
    const linesPerTurn = nonChorusCount >= orderedPlayers.length * 2 ? 2 : 1;

    let cursor = 0;
    let turnCount = 0;

    return sourceLines.map((line, idx) => {
      const isFinaleChoir = !hasChorus && orderedPlayers.length > 1 && sourceLines.length >= 8 && idx >= sourceLines.length - 2;
      if (line.section === 'chorus' || isFinaleChoir) {
        if (turnCount > 0) {
          cursor += 1;
          turnCount = 0;
        }
        return {
          id: line.id,
          startSec: line.startSec,
          endSec: line.endSec,
          text: line.text,
          section: line.section,
          assignedTo: 'ALL',
        };
      }

      const prev = idx > 0 ? sourceLines[idx - 1] : undefined;
      if (prev && turnCount > 0 && line.startSec - prev.endSec >= 3.2) {
        cursor += 1;
        turnCount = 0;
      }

      const assignee = orderedPlayers[cursor % orderedPlayers.length]!.playerId;
      turnCount += 1;
      if (turnCount >= linesPerTurn) {
        cursor += 1;
        turnCount = 0;
      }

      return {
        id: line.id,
        startSec: line.startSec,
        endSec: line.endSec,
        text: line.text,
        section: line.section,
        assignedTo: assignee,
      };
    });
  }

  if (mode === 'random') {
    const bag = buildBalancedPlayerBag(sourceLines.length, orderedPlayers);
    return sourceLines.map((line, idx) => ({
      id: line.id,
      startSec: line.startSec,
      endSec: line.endSec,
      text: line.text,
      section: line.section,
      assignedTo: bag[idx] ?? orderedPlayers[0]!.playerId,
    }));
  }

  // 'chaos': unpredictable jumps + wild choir drops + hilarious vocal challenge on every single line
  const choirIndices = new Set<number>();
  if (orderedPlayers.length >= 2 && sourceLines.length >= 6) {
    const targetChoir = Math.max(1, Math.floor(sourceLines.length * 0.14));
    const chorusIndices = sourceLines
      .map((l, idx) => (l.section === 'chorus' ? idx : -1))
      .filter((idx) => idx >= 0);
    const candidatePool =
      chorusIndices.length >= targetChoir
        ? shuffleArray(chorusIndices)
        : shuffleArray(sourceLines.map((_, idx) => idx));
    for (const idx of candidatePool.slice(0, targetChoir)) {
      choirIndices.add(idx);
    }
  }

  const soloCount = sourceLines.length - choirIndices.size;
  const soloBag = buildBalancedPlayerBag(soloCount, orderedPlayers);
  let soloPtr = 0;
  let prevTag: string | undefined;

  return sourceLines.map((line, idx) => {
    const tag = pickNonRepeatingChallenge(prevTag);
    prevTag = tag;
    const assignedTo: string | 'ALL' = choirIndices.has(idx)
      ? 'ALL'
      : (soloBag[soloPtr++] ?? orderedPlayers[0]!.playerId);
    return {
      id: line.id,
      startSec: line.startSec,
      endSec: line.endSec,
      text: line.text,
      section: line.section,
      assignedTo,
      challengeTag: tag,
    };
  });
}

function ensureScores(state: KaraokeState, players: readonly PartyPlayer[]): void {
  for (const p of players) {
    if (state.scores[p.playerId] === undefined) state.scores[p.playerId] = 0;
    if (state.stars[p.playerId] === undefined) state.stars[p.playerId] = 0;
  }
}

function resetPerformanceEnergy(state: KaraokeState, players: readonly PartyPlayer[]): void {
  state.energyByPlayer = {};
  for (const p of players) {
    state.energyByPlayer[p.playerId] = {
      level: 0,
      peak: 0,
      totalEnergy: 0,
      samples: 0,
      vocalPoints: 0,
      updatedAtMs: 0,
      lastScoreAtMs: 0,
    };
  }
}

function resetPauseState(state: KaraokeState): void {
  state.isPaused = false;
  state.pausedAtTrackSec = 0;
  state.pausedAtMs = null;
  state.pausedById = null;
  state.pausedByName = null;
  state.pausedReason = null;
}

function createEmptySyncReady(): KaraokePlayerSyncReady {
  return {
    ready: false,
    clockReady: false,
    mediaReady: false,
    rttMs: 0,
    voiceDelayMs: 0,
    route: '',
    reportedAtMs: 0,
  };
}

function resetSyncBarrierState(state: KaraokeState): void {
  state.syncStage = 'idle';
  state.prepareStartedAtMs = null;
  state.prepareTimeoutAtMs = null;
  state.readyByPlayer = {};
  state.recommendedLeadMsByPlayer = {};
}

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function isPlayerConnectedForBarrier(player: PartyPlayer): boolean {
  const maybeConnected = (player as PartyPlayer & { connected?: unknown }).connected;
  if (typeof maybeConnected === 'boolean') {
    return maybeConnected;
  }
  return player.connectedCount > 0;
}

function getActiveBarrierPlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const connected = players.filter(isPlayerConnectedForBarrier);
  return connected.length > 0 ? connected : players;
}

function computeEffectiveVoiceDelayMs(
  entry: KaraokePlayerSyncReady | undefined,
  playerCount: number,
): number {
  if (!entry) return 0;
  if (entry.voiceDelayMs > 0) return entry.voiceDelayMs;
  if (playerCount > 1 && entry.rttMs > 0) {
    return Math.min(MAX_VOICE_DELAY_MS, Math.round(entry.rttMs * 0.5));
  }
  return 0;
}

function computeRoomBaselineDelayMs(
  state: KaraokeState,
  players: readonly PartyPlayer[],
): number {
  const active = getActiveBarrierPlayers(players);
  if (active.length === 0) return 0;
  let minDelay = Number.POSITIVE_INFINITY;
  for (const p of active) {
    const delay = computeEffectiveVoiceDelayMs(state.readyByPlayer[p.playerId], players.length);
    if (delay < minDelay) {
      minDelay = delay;
    }
  }
  return Number.isFinite(minDelay) ? minDelay : 0;
}

function computePlayerRecommendedLeadMs(
  entry: KaraokePlayerSyncReady | undefined,
  roomBaselineDelayMs: number,
  playerCount: number,
): number {
  const effectiveDelay = computeEffectiveVoiceDelayMs(entry, playerCount);
  if (effectiveDelay <= 0) return 0;
  const directLead = effectiveDelay * 0.72;
  if (playerCount > 1 && roomBaselineDelayMs > 50) {
    const excessOverBaseline = Math.max(0, effectiveDelay - roomBaselineDelayMs);
    const relativeLead = 35 + excessOverBaseline * 0.72;
    return clampInt(Math.min(directLead, relativeLead), 0, MAX_RECOMMENDED_LEAD_MS);
  }
  return clampInt(directLead, 0, MAX_RECOMMENDED_LEAD_MS);
}

function releaseSyncBarrier(
  state: KaraokeState,
  players: readonly PartyPlayer[],
  nowMs: number,
): boolean {
  if (state.phase !== 'singing' || state.syncStage !== 'preparing') {
    return false;
  }

  const roomBaselineDelayMs = computeRoomBaselineDelayMs(state, players);
  const nextLeads: Record<string, number> = {};
  for (const p of players) {
    nextLeads[p.playerId] = computePlayerRecommendedLeadMs(
      state.readyByPlayer[p.playerId],
      roomBaselineDelayMs,
      players.length,
    );
  }

  resetPauseState(state);
  state.recommendedLeadMsByPlayer = nextLeads;
  state.syncStage = 'playing';
  state.prepareStartedAtMs = null;
  state.prepareTimeoutAtMs = null;
  state.startedAtMs = nowMs + POST_BARRIER_COUNTDOWN_MS;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs =
    state.startedAtMs + Math.round((state.effectiveDurationSec + SINGING_END_GRACE_SEC) * 1000);
  state.syncRev += 1;
  return true;
}

function maybeReleaseSyncBarrier(
  state: KaraokeState,
  players: readonly PartyPlayer[],
  nowMs: number,
): boolean {
  if (state.phase !== 'singing' || state.syncStage !== 'preparing') {
    return false;
  }

  if (state.prepareTimeoutAtMs !== null && nowMs >= state.prepareTimeoutAtMs) {
    return releaseSyncBarrier(state, players, nowMs);
  }

  const activePlayers = getActiveBarrierPlayers(players);
  if (
    activePlayers.length > 0 &&
    activePlayers.every((p) => state.readyByPlayer[p.playerId]?.ready === true)
  ) {
    return releaseSyncBarrier(state, players, nowMs);
  }

  return false;
}

function enterSinging(
  state: KaraokeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string) => void,
  message?: string,
): void {
  if (!state.track) return;

  // Ensure valid assignments for current players before going live
  const activeIds = new Set(players.map((p) => p.playerId));
  const needsReassign =
    state.track.lines.length > 0 &&
    (state.track.lines.some(
      (l) => !l.assignedTo || (l.assignedTo !== 'ALL' && !activeIds.has(l.assignedTo)),
    ) ||
      (players.length > 1 &&
        state.track.lines.every((l) => l.assignedTo === 'ALL')) ||
      (state.config.distributionMode === 'fx_roulette' &&
        !state.track.lines.some((l) => Boolean(l.fxTag))));

  if (needsReassign) {
    state.track.lines = assignKaraokeLines(
      state.track.lines,
      players,
      state.config.distributionMode,
      false,
      state.assignmentSeed,
    );
  }

  resetPerformanceEnergy(state, players);
  resetPauseState(state);
  state.votes = {};
  state.lastRoundResults = [];
  state.lastRoundAwards = { starWinnerIds: [], loudestSingerId: null, mostActiveSingerId: null };

  const effDur = computeEffectiveDurationSec(state.track, state.config.expressMode);
  state.effectiveDurationSec = effDur;
  state.phase = 'singing';
  state.syncStage = 'preparing';
  state.startedAtMs = null;
  state.prepareStartedAtMs = nowMs;
  state.prepareTimeoutAtMs = nowMs + PREPARE_TIMEOUT_MS;
  state.readyByPlayer = {};
  for (const p of getActiveBarrierPlayers(players)) {
    state.readyByPlayer[p.playerId] = createEmptySyncReady();
  }
  state.recommendedLeadMsByPlayer = {};
  state.performanceSeq += 1;
  state.syncRev += 1;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  pushSystemChat(
    message ??
      `🎤 3... 2... 1... ПОЁМ! «${state.track.artist} — ${state.track.title}»`,
  );
}

function enterVoting(state: KaraokeState, nowMs: number, pushSystemChat: (text: string) => void, reason?: string): void {
  resetPauseState(state);
  resetSyncBarrierState(state);
  state.phase = 'voting';
  state.votes = {};
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + VOTING_SECONDS * 1000;
  pushSystemChat(reason ?? '🏆 Бурные аплодисменты! Голосуем за 🎤 Звезду Караоке!');
}

function pickKaraokeAward(params: {
  isStarWinner: boolean;
  isLoudest: boolean;
  isMostActive: boolean;
  peakEnergy: number;
  samples: number;
  mode: KaraokeDistributionMode;
}): string {
  if (params.isStarWinner) return '🌟 Звезда Караоке';
  if (params.isLoudest && params.peakEnergy >= 72) return '🔥 Взрыв микрофона';
  if (params.isMostActive && params.samples >= 6) return '🎵 Золотые связки';
  if (params.mode === 'chaos' && params.samples >= 3) return '⚡ Мастер Хаоса';
  if (params.mode === 'duel' && params.samples >= 3) return 'Дуэлянт сцены';
  if (params.mode === 'fx_roulette' && params.samples >= 3) return 'Мастер FX-Рулетки';
  if (params.samples >= 2) return '🎤 Душа компании';
  return '🤫 Таинственный бэк-вокал';
}

function finishVotingAndAward(
  state: KaraokeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string) => void,
): void {
  ensureScores(state, players);

  const voteMap = new Map<string, string[]>();
  for (const [voterId, targetId] of Object.entries(state.votes)) {
    const arr = voteMap.get(targetId) ?? [];
    arr.push(voterId);
    voteMap.set(targetId, arr);
  }

  let maxVotes = 0;
  for (const voters of voteMap.values()) {
    if (voters.length > maxVotes) maxVotes = voters.length;
  }

  let loudestSingerId: string | null = null;
  let loudestPeak = 0;
  let mostActiveSingerId: string | null = null;
  let bestVocalPoints = 0;

  for (const p of players) {
    const e = state.energyByPlayer[p.playerId];
    if (!e) continue;
    if (e.peak > loudestPeak) {
      loudestPeak = e.peak;
      loudestSingerId = p.playerId;
    }
    if (e.vocalPoints > bestVocalPoints) {
      bestVocalPoints = e.vocalPoints;
      mostActiveSingerId = p.playerId;
    }
  }

  const lines = state.track?.lines ?? [];
  const results: KaraokePlayerResult[] = [];
  const starWinnerIds: string[] = [];

  for (const p of players) {
    const voters = voteMap.get(p.playerId) ?? [];
    const votes = voters.length;
    const isStarWinner = maxVotes > 0 && votes === maxVotes;
    if (isStarWinner) starWinnerIds.push(p.playerId);

    const energy = state.energyByPlayer[p.playerId];
    const samples = energy?.samples ?? 0;
    const peakEnergy = Math.round(energy?.peak ?? 0);
    const avgEnergy = samples > 0 ? Math.round((energy?.totalEnergy ?? 0) / samples) : 0;
    const participationBonus = samples > 0 ? 50 : 0;
    const vocalPoints = Math.min(MAX_VOCAL_POINTS_PER_ROUND, (energy?.vocalPoints ?? 0) + participationBonus);
    const votePoints = votes * 120;
    const starBonus = isStarWinner ? 150 : 0;
    const pointsEarned = vocalPoints + votePoints + starBonus;

    state.scores[p.playerId] = (state.scores[p.playerId] ?? 0) + pointsEarned;
    if (isStarWinner) {
      state.stars[p.playerId] = (state.stars[p.playerId] ?? 0) + 1;
    }

    const assignedLines = lines.filter((l) => l.assignedTo === p.playerId || l.assignedTo === 'ALL').length;

    results.push({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      assignedLines,
      votes,
      voters,
      vocalPoints,
      votePoints,
      starBonus,
      pointsEarned,
      peakEnergy,
      avgEnergy,
      isStarWinner,
      award: pickKaraokeAward({
        isStarWinner,
        isLoudest: loudestSingerId === p.playerId,
        isMostActive: mostActiveSingerId === p.playerId,
        peakEnergy,
        samples,
        mode: state.config.distributionMode,
      }),
    });
  }

  results.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    if (b.pointsEarned !== a.pointsEarned) return b.pointsEarned - a.pointsEarned;
    return a.name.localeCompare(b.name, 'ru');
  });

  state.lastRoundResults = results;
  state.lastRoundAwards = {
    starWinnerIds,
    loudestSingerId: loudestPeak >= 30 ? loudestSingerId : null,
    mostActiveSingerId: bestVocalPoints >= 20 ? mostActiveSingerId : null,
  };
  resetSyncBarrierState(state);
  state.phase = 'results';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const trackLabel = state.track ? `«${state.track.artist} — ${state.track.title}»` : 'трека';
  const winners = results.filter((r) => r.isStarWinner);
  if (winners.length > 0) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🌟 Звезда Караоке за исполнение ${trackLabel}: ${names}!`);
  } else {
    pushSystemChat(`🎤 Выступление ${trackLabel} завершено! Пойте на бис или выбирайте новый хит!`);
  }
}

function buildLeaderboard(state: KaraokeState, players: readonly PartyPlayer[]) {
  return [...players]
    .map((p) => ({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: state.scores[p.playerId] ?? 0,
      stars: state.stars[p.playerId] ?? 0,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.stars !== a.stars) return b.stars - a.stars;
      return a.name.localeCompare(b.name, 'ru');
    })
    .map((row, idx) => ({ ...row, rank: idx + 1 }));
}

function buildAssignmentsSummary(track: KaraokeTrack | null, players: readonly PartyPlayer[]) {
  const lines = track?.lines ?? [];
  const chorusCount = lines.filter((l) => l.assignedTo === 'ALL').length;
  return players.map((p) => {
    const soloCount = lines.filter((l) => l.assignedTo === p.playerId).length;
    return {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      soloCount,
      chorusCount,
      totalCount: soloCount + chorusCount,
    };
  });
}

export const karaokeEngine: PartyGameEngine<KaraokeState> = {
  gameId: 'karaoke' as unknown as PartyGameId,

  createInitialState(): KaraokeState {
    return {
      phase: 'lobby',
      syncStage: 'idle',
      prepareStartedAtMs: null,
      prepareTimeoutAtMs: null,
      readyByPlayer: {},
      recommendedLeadMsByPlayer: {},
      roundNumber: 1,
      config: {
        distributionMode: 'roles',
        vocalMode: 'plus',
        lyricsOffsetSec: 0,
        expressMode: true,
        reverbEnabled: true,
      },
      track: null,
      assignmentSeed: 0,
      startedAtMs: null,
      performanceSeq: 0,
      effectiveDurationSec: EXPRESS_CLIP_SECONDS,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      isPaused: false,
      pausedAtTrackSec: 0,
      pausedAtMs: null,
      pausedById: null,
      pausedByName: null,
      pausedReason: null,
      syncRev: 0,
      energyByPlayer: {},
      votes: {},
      scores: {},
      stars: {},
      queue: [],
      lastRoundResults: [],
      lastRoundAwards: {
        starWinnerIds: [],
        loudestSingerId: null,
        mostActiveSingerId: null,
      },
    };
  },

  onPlayersChanged(state, players) {
    ensureScores(state, players);
    if (state.phase === 'singing' && state.syncStage === 'preparing') {
      const presentIds = new Set(players.map((p) => p.playerId));
      for (const pid of Object.keys(state.readyByPlayer)) {
        if (!presentIds.has(pid)) {
          delete state.readyByPlayer[pid];
        }
      }
      for (const p of players) {
        if (!state.readyByPlayer[p.playerId]) {
          state.readyByPlayer[p.playerId] = createEmptySyncReady();
        }
      }
      const wallNow = Date.now();
      let effectiveNow = wallNow;
      if (state.prepareStartedAtMs !== null && Math.abs(wallNow - state.prepareStartedAtMs) >= 3_600_000) {
        effectiveNow = state.prepareStartedAtMs;
        for (const info of Object.values(state.readyByPlayer)) {
          if (info.reportedAtMs > effectiveNow) {
            effectiveNow = info.reportedAtMs;
          }
        }
      }
      maybeReleaseSyncBarrier(state, players, effectiveNow);
      return;
    }
    if (state.phase === 'lobby' && state.track && state.track.lines.length > 0) {
      const activeIds = new Set(players.map((p) => p.playerId));
      const hasStaleAssignee = state.track.lines.some(
        (l) => l.assignedTo && l.assignedTo !== 'ALL' && !activeIds.has(l.assignedTo),
      );
      const assignedPlayerIds = new Set(
        state.track.lines
          .map((l) => l.assignedTo)
          .filter((id): id is string => Boolean(id && id !== 'ALL')),
      );
      const hasUnassignedPlayer =
        players.length > 0 &&
        state.track.lines.some((l) => l.section !== 'chorus') &&
        players.some((p) => !assignedPlayerIds.has(p.playerId));

      if (hasStaleAssignee || hasUnassignedPlayer) {
        state.assignmentSeed += 1;
        state.track.lines = assignKaraokeLines(
          state.track.lines,
          players,
          state.config.distributionMode,
          false,
          state.assignmentSeed,
        );
      }
    }
  },

  handleAction(state, { playerId, isHost, players, action, payload, nowMs, pushSystemChat, broadcastCustom }) {
    ensureScores(state, players);

    switch (action) {
      case 'set_config': {
        if (!isHost) return { ok: false, error: 'Только хост может менять настройки караоке.' };
        if (state.phase !== 'lobby' && state.phase !== 'singing') {
          return { ok: false, error: 'Настройки доступны в лобби или во время пения.' };
        }

        let distributionChanged = false;
        if (
          state.phase === 'lobby' &&
          typeof payload.distributionMode === 'string' &&
          VALID_DISTRIBUTION_MODES.has(payload.distributionMode as KaraokeDistributionMode)
        ) {
          const nextDist = payload.distributionMode as KaraokeDistributionMode;
          if (state.config.distributionMode !== nextDist) {
            state.config.distributionMode = nextDist;
            distributionChanged = true;
          }
        }

        if (payload.vocalMode === 'plus' || payload.vocalMode === 'backing' || payload.vocalMode === 'minus') {
          state.config.vocalMode = payload.vocalMode;
        }

        if (typeof payload.lyricsOffsetSec === 'number' && Number.isFinite(payload.lyricsOffsetSec)) {
          state.config.lyricsOffsetSec = clampOffset(payload.lyricsOffsetSec);
        }

        if (state.phase === 'lobby' && typeof payload.expressMode === 'boolean') {
          state.config.expressMode = payload.expressMode;
          if (state.track) {
            state.effectiveDurationSec = computeEffectiveDurationSec(state.track, state.config.expressMode);
          }
        }

        if (typeof payload.reverbEnabled === 'boolean') {
          state.config.reverbEnabled = payload.reverbEnabled;
        }

        if (distributionChanged && state.track && state.track.lines.length > 0) {
          state.assignmentSeed += 1;
          state.track.lines = assignKaraokeLines(
            state.track.lines,
            players,
            state.config.distributionMode,
            false,
            state.assignmentSeed,
          );
        }
        return { ok: true };
      }

      case 'select_track': {
        if (!isHost) return { ok: false, error: 'Только хост может выбрать песню.' };
        if (state.phase !== 'lobby' && state.phase !== 'results') {
          return { ok: false, error: 'Сменить песню можно в лобби или после итогов.' };
        }

        const title = typeof payload.title === 'string' ? payload.title.trim().slice(0, 96) : '';
        const artist = typeof payload.artist === 'string' ? payload.artist.trim().slice(0, 80) : '';
        if (!title) {
          return { ok: false, error: 'Укажи название трека.' };
        }

        const album = typeof payload.album === 'string' ? payload.album.trim().slice(0, 96) : '';
        const artworkUrl = sanitizeImageUrl(payload.artworkUrl);
        const rawDuration =
          typeof payload.durationSec === 'number' && Number.isFinite(payload.durationSec)
            ? Math.round(payload.durationSec)
            : 180;
        const durationSec = Math.max(15, Math.min(900, rawDuration));

        // Parse lyrics from lines array, syncedLyrics LRC, or plainLyrics
        let rawLines = sanitizeTrackLines(payload.lines);
        let hasSynced = payload.hasSynced === true || rawLines.length > 0;
        if (rawLines.length === 0 && typeof payload.syncedLyrics === 'string' && payload.syncedLyrics.trim()) {
          rawLines = parseLrcLyrics(payload.syncedLyrics, durationSec);
          hasSynced = rawLines.length >= 2;
        }
        if (rawLines.length === 0 && typeof payload.plainLyrics === 'string' && payload.plainLyrics.trim()) {
          rawLines = parsePlainLyricsToLines(payload.plainLyrics, durationSec);
          hasSynced = false;
        }

        // Resolve audio source: rutube > youtube > uploaded > preview > metronome (respecting requestedSource)
        const parsedRutubeId = parseKaraokeRutubeId(payload.rutubeId);
        const parsedRutubeMinusId = parseKaraokeRutubeId(payload.rutubeMinusId);
        const parsedYoutubeId = parseKaraokeYoutubeId(payload.youtubeId);
        const parsedYoutubeMinusId = parseKaraokeYoutubeId(payload.youtubeMinusId);
        const localAudioUrl = sanitizeLocalAudioUrl(payload.audioUrl);
        const validPreviewUrl = extractAllowedPreviewUrl(payload.previewUrl);

        let audioSource: KaraokeAudioSource;
        let audioUrl = '';

        const requestedSource = payload.audioSource;
        if (requestedSource === 'rutube' && (parsedRutubeId || parsedRutubeMinusId)) {
          audioSource = 'rutube';
        } else if (requestedSource === 'youtube' && (parsedYoutubeId || parsedYoutubeMinusId)) {
          audioSource = 'youtube';
        } else if (requestedSource === 'uploaded' && localAudioUrl) {
          audioSource = 'uploaded';
          audioUrl = localAudioUrl;
        } else if (requestedSource === 'preview' && validPreviewUrl) {
          audioSource = 'preview';
          audioUrl = `/api/games/karaoke/proxy-audio?url=${encodeURIComponent(validPreviewUrl)}`;
        } else if (requestedSource === 'metronome') {
          audioSource = 'metronome';
        } else if (parsedRutubeId || parsedRutubeMinusId) {
          audioSource = 'rutube';
        } else if (parsedYoutubeId || parsedYoutubeMinusId) {
          audioSource = 'youtube';
        } else if (localAudioUrl) {
          audioSource = 'uploaded';
          audioUrl = localAudioUrl;
        } else if (validPreviewUrl) {
          audioSource = 'preview';
          audioUrl = `/api/games/karaoke/proxy-audio?url=${encodeURIComponent(validPreviewUrl)}`;
        } else {
          audioSource = 'metronome';
        }

        const nextSeed = state.assignmentSeed + 1;
        const assignedLines = assignKaraokeLines(
          rawLines,
          players,
          state.config.distributionMode,
          false,
          nextSeed,
        );

        const trackId =
          typeof payload.id === 'string' && payload.id.trim()
            ? payload.id.trim().slice(0, 48)
            : `kt-${nowMs.toString(36)}`;

        const track: KaraokeTrack = {
          id: trackId,
          title,
          artist: artist || 'Неизвестный исполнитель',
          album,
          artworkUrl,
          audioSource,
          previewUrl: validPreviewUrl,
          audioUrl,
          ...(parsedRutubeId ? { rutubeId: parsedRutubeId } : {}),
          ...(parsedRutubeMinusId ? { rutubeMinusId: parsedRutubeMinusId } : {}),
          ...(parsedYoutubeId ? { youtubeId: parsedYoutubeId } : {}),
          ...(parsedYoutubeMinusId ? { youtubeMinusId: parsedYoutubeMinusId } : {}),
          durationSec,
          hasSynced,
          lines: assignedLines,
        };

        state.track = track;
        state.assignmentSeed += 1;
        state.phase = 'lobby';
        state.startedAtMs = null;
        state.phaseStartedAtMs = nowMs;
        state.phaseEndsAtMs = null;
        resetPauseState(state);
        resetSyncBarrierState(state);
        state.votes = {};
        state.energyByPlayer = {};

        const isFullTrackSource = audioSource === 'rutube' || audioSource === 'youtube' || audioSource === 'uploaded';
        if (isFullTrackSource) {
          state.config.expressMode = false;
        } else if (audioSource === 'preview') {
          state.config.expressMode = payload.expressMode !== false;
        }

        // Set lyricsOffsetSec explicitly if provided; full tracks default to 0, previews get smart auto-offset
        if (typeof payload.lyricsOffsetSec === 'number' && Number.isFinite(payload.lyricsOffsetSec)) {
          state.config.lyricsOffsetSec = clampOffset(payload.lyricsOffsetSec);
        } else if (isFullTrackSource) {
          state.config.lyricsOffsetSec = 0;
        } else {
          state.config.lyricsOffsetSec = suggestPreviewOffsetSec(
            assignedLines,
            state.config.expressMode,
            audioSource,
            durationSec,
          );
        }

        state.effectiveDurationSec = computeEffectiveDurationSec(track, state.config.expressMode);

        const sourceBadge =
          audioSource === 'rutube'
            ? 'полный трек · Rutube'
            : audioSource === 'youtube'
              ? 'полный трек · YouTube'
              : audioSource === 'uploaded'
                ? 'свой файл'
                : audioSource === 'preview'
                  ? '30с превью'
                  : 'без минуса';
        pushSystemChat(
          `🎵 Хост выбрал трек: «${track.artist} — ${track.title}» (${assignedLines.length} строк · ${sourceBadge})!`,
        );
        return { ok: true };
      }

      case 'set_audio_source': {
        if (!isHost) return { ok: false, error: 'Только хост может менять аудиодорожку.' };
        if (state.phase !== 'lobby' && state.phase !== 'results') {
          return { ok: false, error: 'Аудиоисточник меняется только в лобби или между раундами.' };
        }
        if (!state.track) {
          return { ok: false, error: 'Сначала выбери песню.' };
        }

        const mode = payload.audioSource;
        const hasRawRutube = typeof payload.rutubeId === 'string' && payload.rutubeId.trim().length > 0;
        const hasRawYoutube = typeof payload.youtubeId === 'string' && payload.youtubeId.trim().length > 0;
        const incomingRutubeId = parseKaraokeRutubeId(payload.rutubeId);
        const incomingRutubeMinusId = parseKaraokeRutubeId(payload.rutubeMinusId);
        const incomingYoutubeId = parseKaraokeYoutubeId(payload.youtubeId);
        const incomingYoutubeMinusId = parseKaraokeYoutubeId(payload.youtubeMinusId);
        const incomingDurationSec =
          typeof payload.durationSec === 'number' && Number.isFinite(payload.durationSec) && payload.durationSec >= 15
            ? Math.max(15, Math.min(900, Math.round(payload.durationSec)))
            : null;
        const explicitOffset =
          typeof payload.lyricsOffsetSec === 'number' && Number.isFinite(payload.lyricsOffsetSec)
            ? clampOffset(payload.lyricsOffsetSec)
            : null;
        const silent = payload.silent === true;

        const applyMediaMetadata = (track: KaraokeTrack): void => {
          if (incomingRutubeId) track.rutubeId = incomingRutubeId;
          if (incomingRutubeMinusId) track.rutubeMinusId = incomingRutubeMinusId;
          if (incomingYoutubeId) track.youtubeId = incomingYoutubeId;
          if (incomingYoutubeMinusId) track.youtubeMinusId = incomingYoutubeMinusId;
          if (incomingDurationSec !== null) track.durationSec = incomingDurationSec;
        };

        if (mode === 'rutube') {
          if (hasRawRutube && !incomingRutubeId) {
            return { ok: false, error: 'Вставь корректную ссылку на Rutube.' };
          }
          const effectiveRutubeId = incomingRutubeId ?? state.track.rutubeId ?? null;
          const effectiveRutubeMinusId = incomingRutubeMinusId ?? state.track.rutubeMinusId ?? null;
          if (!effectiveRutubeId && !effectiveRutubeMinusId) {
            return { ok: false, error: 'Не найден Rutube-источник для этого трека.' };
          }
          applyMediaMetadata(state.track);
          state.track.audioSource = 'rutube';
          state.config.expressMode = false;
          state.config.lyricsOffsetSec = explicitOffset ?? 0;
          state.effectiveDurationSec = computeEffectiveDurationSec(state.track, false);
          if (!silent) {
            const minusNote = state.track.rutubeMinusId ? ' (+ студийный минус)' : '';
            pushSystemChat(`🎬 Подключён полный трек Rutube${minusNote} для «${state.track.title}»!`);
          }
          return { ok: true };
        }

        if (mode === 'youtube') {
          if (hasRawYoutube && !incomingYoutubeId) {
            return { ok: false, error: 'Вставь корректную ссылку на YouTube.' };
          }
          const effectiveYoutubeId = incomingYoutubeId ?? state.track.youtubeId ?? null;
          const effectiveYoutubeMinusId = incomingYoutubeMinusId ?? state.track.youtubeMinusId ?? null;
          if (!effectiveYoutubeId && !effectiveYoutubeMinusId) {
            return { ok: false, error: 'Вставь корректную ссылку на YouTube.' };
          }
          applyMediaMetadata(state.track);
          state.track.audioSource = 'youtube';
          state.config.expressMode = false;
          state.config.lyricsOffsetSec = explicitOffset ?? 0;
          state.effectiveDurationSec = computeEffectiveDurationSec(state.track, false);
          if (!silent) {
            pushSystemChat(`▶️ Подключён полный трек YouTube к «${state.track.title}»!`);
          }
          return { ok: true };
        }

        if (mode === 'uploaded') {
          const localUrl = sanitizeLocalAudioUrl(payload.audioUrl) || sanitizeLocalAudioUrl(state.track.audioUrl);
          if (!localUrl) {
            return { ok: false, error: 'Сначала загрузи аудиофайл (.mp3/.wav/.ogg).' };
          }
          applyMediaMetadata(state.track);
          state.track.audioSource = 'uploaded';
          state.track.audioUrl = localUrl;
          state.config.expressMode = false;
          state.config.lyricsOffsetSec = explicitOffset ?? 0;
          state.effectiveDurationSec = computeEffectiveDurationSec(state.track, false);
          if (!silent) {
            pushSystemChat(`📁 Загружен полный трек для «${state.track.title}»!`);
          }
          return { ok: true };
        }

        if (mode === 'preview') {
          if (!state.track.previewUrl) {
            return { ok: false, error: 'У этого трека нет iTunes-превью — используй Rutube, YouTube или загрузи MP3.' };
          }
          applyMediaMetadata(state.track);
          state.track.audioSource = 'preview';
          state.track.audioUrl = `/api/games/karaoke/proxy-audio?url=${encodeURIComponent(state.track.previewUrl)}`;
          state.config.expressMode = true;
          state.config.lyricsOffsetSec =
            explicitOffset ??
            suggestPreviewOffsetSec(state.track.lines, true, 'preview', state.track.durationSec);
          state.effectiveDurationSec = computeEffectiveDurationSec(state.track, true);
          return { ok: true };
        }

        if (mode === 'metronome') {
          applyMediaMetadata(state.track);
          state.track.audioSource = 'metronome';
          state.config.expressMode = false;
          state.config.lyricsOffsetSec = explicitOffset ?? 0;
          state.effectiveDurationSec = computeEffectiveDurationSec(state.track, false);
          return { ok: true };
        }

        return { ok: false, error: 'Укажи корректный источник аудио (rutube / youtube / uploaded / preview / metronome).' };
      }

      case 'reroll_assignments': {
        if (!isHost) return { ok: false, error: 'Только хост может перемешать строчки.' };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Перемешать строчки можно только в лобби.' };
        }
        if (!state.track || state.track.lines.length === 0) {
          return { ok: false, error: 'Сначала выбери трек с текстом песни.' };
        }

        state.assignmentSeed += 1;
        state.track.lines = assignKaraokeLines(
          state.track.lines,
          players,
          state.config.distributionMode,
          true,
          state.assignmentSeed,
        );
        pushSystemChat('🎲 Хост перемешал роли и строчки песни!');
        return { ok: true };
      }

      case 'start_singing': {
        if (!isHost) return { ok: false, error: 'Только хост может запустить выступление.' };
        if (state.phase !== 'lobby' && state.phase !== 'results') {
          return { ok: false, error: 'Выступление уже идёт.' };
        }
        if (!state.track) {
          return { ok: false, error: 'Сначала найди и выбери песню!' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок в комнате.' };
        }

        enterSinging(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'player_ready':
      case 'voice_telemetry': {
        if (state.phase !== 'singing') {
          return { ok: true };
        }
        const prev = state.readyByPlayer[playerId] ?? createEmptySyncReady();
        const prevVoiceDelayMs = prev.voiceDelayMs;

        const rttMs =
          typeof payload.rttMs === 'number' && Number.isFinite(payload.rttMs)
            ? clampInt(payload.rttMs, 0, MAX_RTT_MS)
            : prev.rttMs;
        const voiceDelayMs =
          typeof payload.voiceDelayMs === 'number' && Number.isFinite(payload.voiceDelayMs)
            ? clampInt(payload.voiceDelayMs, 0, MAX_VOICE_DELAY_MS)
            : prev.voiceDelayMs;
        const route =
          typeof payload.route === 'string'
            ? payload.route.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 12)
            : prev.route;

        const hasExplicitReady = typeof payload.ready === 'boolean';
        const hasClock = typeof payload.clockReady === 'boolean';
        const hasMedia = typeof payload.mediaReady === 'boolean';

        let clockReady = hasClock ? (payload.clockReady as boolean) : prev.clockReady;
        let mediaReady = hasMedia ? (payload.mediaReady as boolean) : prev.mediaReady;
        let ready = prev.ready;

        if (action === 'player_ready') {
          if (hasExplicitReady) {
            ready = payload.ready as boolean;
            if (ready) {
              if (!hasClock) clockReady = true;
              if (!hasMedia) mediaReady = true;
            }
          } else if (hasClock || hasMedia) {
            ready = clockReady && mediaReady;
          }
        } else {
          if (hasExplicitReady) {
            ready = payload.ready as boolean;
          }
        }

        const nextEntry: KaraokePlayerSyncReady = {
          ready,
          clockReady,
          mediaReady,
          rttMs,
          voiceDelayMs,
          route,
          reportedAtMs: nowMs,
        };
        state.readyByPlayer[playerId] = nextEntry;

        if (state.syncStage === 'preparing') {
          maybeReleaseSyncBarrier(state, players, nowMs);
        } else if (state.syncStage === 'playing') {
          const roomBaselineDelayMs = computeRoomBaselineDelayMs(state, players);
          const nextLead = computePlayerRecommendedLeadMs(
            nextEntry,
            roomBaselineDelayMs,
            players.length,
          );
          const prevLead = state.recommendedLeadMsByPlayer[playerId];
          const delayDelta = Math.abs(voiceDelayMs - prevVoiceDelayMs);
          const leadDelta = prevLead === undefined ? Number.POSITIVE_INFINITY : Math.abs(nextLead - prevLead);
          if (
            prevLead === undefined ||
            delayDelta >= LIVE_VOICE_DELAY_RECALC_DELTA_MS ||
            leadDelta >= Math.round(LIVE_VOICE_DELAY_RECALC_DELTA_MS * 0.72)
          ) {
            state.recommendedLeadMsByPlayer[playerId] = nextLead;
          }
        }

        return { ok: true };
      }

      case 'force_start_now': {
        if (!isHost) {
          return { ok: false, error: 'Только хост может пропустить ожидание синхронизации.' };
        }
        if (state.phase !== 'singing') {
          return { ok: false, error: 'Сейчас не фаза выступления.' };
        }
        if (state.syncStage === 'preparing') {
          releaseSyncBarrier(state, players, nowMs);
        }
        return { ok: true };
      }

      case 'pause_track': {
        if (state.phase !== 'singing' || !state.track) {
          return { ok: false, error: 'Пауза доступна только во время пения.' };
        }
        const rawReason = payload.reason;
        const reason: KaraokePauseReason =
          rawReason === 'buffering' || rawReason === 'ad' ? rawReason : 'user';

        if (state.syncStage === 'preparing') {
          if (reason === 'buffering' || reason === 'ad') {
            return { ok: true };
          }
          return { ok: false, error: 'Идёт синхронизация старта — пауза будет доступна через секунду.' };
        }

        if (state.isPaused) {
          if (state.pausedReason === 'user' && reason !== 'user') {
            return { ok: true };
          }
          if (state.pausedReason === reason) {
            return { ok: true };
          }
        }

        let pos: number;
        if (typeof payload.positionSec === 'number' && Number.isFinite(payload.positionSec)) {
          pos = Math.max(0, Math.min(state.effectiveDurationSec, payload.positionSec));
        } else if (state.isPaused) {
          pos = state.pausedAtTrackSec;
        } else {
          pos = state.startedAtMs
            ? Math.max(0, Math.min(state.effectiveDurationSec, (nowMs - state.startedAtMs) / 1000))
            : 0;
        }

        const actor = players.find((p) => p.playerId === playerId);
        state.isPaused = true;
        state.pausedAtTrackSec = Math.round(pos * 100) / 100;
        state.pausedAtMs = nowMs;
        state.pausedById = playerId;
        state.pausedByName = actor?.name ?? 'Игрок';
        state.pausedReason = reason;
        state.phaseEndsAtMs = null;
        state.syncRev += 1;
        return { ok: true };
      }

      case 'resume_track': {
        if (state.phase !== 'singing' || !state.track) {
          return { ok: false, error: 'Возобновление доступно только во время пения.' };
        }
        if (state.syncStage === 'preparing' || !state.isPaused) {
          return { ok: true };
        }
        const onlyReason =
          typeof payload.onlyIfMyReason === 'string' && payload.onlyIfMyReason.length > 0
            ? payload.onlyIfMyReason
            : undefined;
        if (onlyReason !== undefined && (state.pausedById !== playerId || state.pausedReason !== onlyReason)) {
          return { ok: true };
        }

        const resumeSec =
          onlyReason === undefined && typeof payload.positionSec === 'number' && Number.isFinite(payload.positionSec)
            ? Math.round(Math.max(0, Math.min(state.effectiveDurationSec, payload.positionSec)) * 100) / 100
            : state.pausedAtTrackSec;

        state.isPaused = false;
        state.startedAtMs = nowMs - Math.round(resumeSec * 1000);
        state.phaseEndsAtMs = state.startedAtMs + (state.effectiveDurationSec + 5) * 1000;
        state.pausedAtMs = null;
        state.pausedById = null;
        state.pausedByName = null;
        state.pausedReason = null;
        state.syncRev += 1;
        return { ok: true };
      }

      case 'seek_track': {
        if (state.phase !== 'singing' || !state.track) {
          return { ok: false, error: 'Перемотка доступна только во время пения.' };
        }
        if (state.syncStage === 'preparing') {
          return { ok: false, error: 'Дождись завершения синхронизации старта.' };
        }
        if (typeof payload.positionSec !== 'number' || !Number.isFinite(payload.positionSec)) {
          return { ok: false, error: 'Укажи корректную позицию перемотки.' };
        }
        const maxSeek = Math.max(0, state.effectiveDurationSec - 0.5);
        const pos = Math.round(Math.max(0, Math.min(maxSeek, payload.positionSec)) * 100) / 100;
        if (state.isPaused) {
          state.pausedAtTrackSec = pos;
        } else {
          state.startedAtMs = nowMs - Math.round(pos * 1000);
          state.phaseEndsAtMs = state.startedAtMs + (state.effectiveDurationSec + 5) * 1000;
        }
        state.syncRev += 1;
        return { ok: true };
      }

      case 'report_energy': {
        if (state.phase !== 'singing') {
          return { ok: false, error: 'Пульс вокала принимается только во время выступления.' };
        }
        const rawEnergy = typeof payload.energy === 'number' && Number.isFinite(payload.energy) ? payload.energy : 0;
        const energy = Math.max(0, Math.min(100, Math.round(rawEnergy)));

        const prev = state.energyByPlayer[playerId] ?? {
          level: 0,
          peak: 0,
          totalEnergy: 0,
          samples: 0,
          vocalPoints: 0,
          updatedAtMs: 0,
          lastScoreAtMs: 0,
        };

        prev.level = energy;
        if (energy > prev.peak) prev.peak = energy;
        prev.updatedAtMs = nowMs;

        // Accumulate real vocal activity points with light anti-spam cooldown (400ms)
        if (energy >= 10 && nowMs - prev.lastScoreAtMs >= ENERGY_SCORE_COOLDOWN_MS) {
          prev.samples += 1;
          prev.totalEnergy += energy;
          prev.lastScoreAtMs = nowMs;
          const delta = Math.max(1, Math.min(12, Math.round(energy / 9)));
          prev.vocalPoints = Math.min(MAX_VOCAL_POINTS_PER_ROUND, prev.vocalPoints + delta);
        }

        state.energyByPlayer[playerId] = prev;
        broadcastCustom?.('karaoke_energy', {
          playerId,
          energy,
          peak: prev.peak,
          vocalPoints: prev.vocalPoints,
          ts: nowMs,
        });
        return { ok: true };
      }

      case 'stop_to_vote': {
        if (!isHost) return { ok: false, error: 'Только хост может завершить трек и перейти к голосованию.' };
        if (state.phase !== 'singing') {
          return { ok: false, error: 'Сейчас не фаза выступления.' };
        }
        enterVoting(state, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'cast_vote': {
        if (state.phase !== 'voting') {
          return { ok: false, error: 'Сейчас не фаза голосования.' };
        }
        const rawTarget =
          typeof payload.targetPlayerId === 'string'
            ? payload.targetPlayerId
            : typeof payload.targetId === 'string'
              ? payload.targetId
              : '';
        const targetPlayerId = rawTarget.trim();
        if (!targetPlayerId) {
          return { ok: false, error: 'Выбери исполнителя для голосования.' };
        }
        const target = players.find((p) => p.playerId === targetPlayerId);
        if (!target) {
          return { ok: false, error: 'Игрок не найден в комнате.' };
        }
        if (players.length > 1 && targetPlayerId === playerId) {
          return { ok: false, error: 'Нельзя голосовать за себя — выбери лучшего певца среди друзей!' };
        }

        state.votes[playerId] = targetPlayerId;

        const connected = players.filter((p) => p.connectedCount > 0);
        const voterPool = connected.length > 0 ? connected : players;
        const allVoted = voterPool.length > 0 && voterPool.every((p) => state.votes[p.playerId] !== undefined);
        if (allVoted) {
          finishVotingAndAward(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'finish_voting': {
        if (!isHost) return { ok: false, error: 'Только хост может досрочно завершить голосование.' };
        if (state.phase !== 'voting') {
          return { ok: false, error: 'Голосование сейчас не идёт.' };
        }
        finishVotingAndAward(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'sing_again': {
        if (!isHost) return { ok: false, error: 'Только хост может запустить песню на бис.' };
        if (!state.track) {
          return { ok: false, error: 'Нет выбранной песни для повтора.' };
        }
        if (state.phase === 'results' || state.phase === 'voting') {
          state.roundNumber += 1;
        }
        enterSinging(
          state,
          players,
          nowMs,
          pushSystemChat,
          `🔁 На бис! Раунд ${state.roundNumber}: «${state.track.artist} — ${state.track.title}»!`,
        );
        return { ok: true };
      }

      case 'back_to_lobby': {
        if (!isHost) return { ok: false, error: 'Только хост может вернуть комнату в лобби.' };
        if (payload.resetScores === true) {
          state.scores = {};
          state.stars = {};
          state.roundNumber = 1;
          ensureScores(state, players);
        } else if (state.phase === 'results') {
          state.roundNumber += 1;
        }
        if (payload.clearTrack === true) {
          state.track = null;
        }
        state.phase = 'lobby';
        state.startedAtMs = null;
        state.phaseStartedAtMs = nowMs;
        state.phaseEndsAtMs = null;
        resetPauseState(state);
        resetSyncBarrierState(state);
        state.votes = {};
        state.energyByPlayer = {};
        pushSystemChat('🏠 Караоке-Клуб в лобби! Ищите новый хит или крутите режимы!');
        return { ok: true };
      }

      case 'queue_add': {
        const title = typeof payload.title === 'string' ? payload.title.replace(/\s+/g, ' ').trim().slice(0, 96) : '';
        if (!title) {
          return { ok: false, error: 'Укажи название трека для очереди.' };
        }
        const artistRaw =
          typeof payload.artist === 'string' ? payload.artist.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
        const artist = artistRaw || 'Неизвестный исполнитель';
        const key = normalizeQueueDedupeKey(artist, title);
        if (state.queue.some((item) => normalizeQueueDedupeKey(item.artist, item.title) === key)) {
          return { ok: true };
        }
        if (state.queue.length >= MAX_QUEUE_ITEMS) {
          return { ok: false, error: `В очереди максимум ${MAX_QUEUE_ITEMS} треков.` };
        }

        const id =
          typeof payload.id === 'string' && payload.id.trim()
            ? payload.id.trim().slice(0, 64)
            : `qtrk-${nowMs.toString(36)}-${state.queue.length}`;
        const artistId =
          typeof payload.artistId === 'string' && payload.artistId.trim()
            ? payload.artistId.trim().slice(0, 32)
            : undefined;
        const album =
          typeof payload.album === 'string' ? payload.album.replace(/\s+/g, ' ').trim().slice(0, 96) : '';
        const rawDur =
          typeof payload.durationSec === 'number' && Number.isFinite(payload.durationSec)
            ? Math.round(payload.durationSec)
            : 180;
        const durationSec = Math.max(15, Math.min(900, rawDur));
        const artworkUrl = sanitizeImageUrl(payload.artworkUrl);
        const allowedPreview = extractAllowedPreviewUrl(payload.previewUrl);
        const previewUrl = allowedPreview
          ? `/api/games/karaoke/preview-proxy?url=${encodeURIComponent(allowedPreview)}`
          : '';
        const actor = players.find((p) => p.playerId === playerId);
        const addedByName = (actor?.name ?? 'Игрок').slice(0, 48);
        const queueId = `q-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

        state.queue.push({
          queueId,
          id,
          title,
          artist,
          ...(artistId ? { artistId } : {}),
          album,
          durationSec,
          artworkUrl,
          previewUrl,
          addedById: playerId,
          addedByName,
        });
        pushSystemChat(`${addedByName} добавил(а) в очередь: «${artist} — ${title}»`);
        return { ok: true };
      }

      case 'queue_remove': {
        const queueId = typeof payload.queueId === 'string' ? payload.queueId.trim() : '';
        if (!queueId) {
          return { ok: false, error: 'Не указан трек для удаления из очереди.' };
        }
        const idx = state.queue.findIndex((item) => item.queueId === queueId);
        if (idx === -1) {
          return { ok: true };
        }
        const target = state.queue[idx]!;
        if (!isHost && target.addedById !== playerId) {
          return { ok: false, error: 'Удалить чужой трек из очереди может только хост.' };
        }
        state.queue.splice(idx, 1);
        return { ok: true };
      }

      case 'queue_clear': {
        if (!isHost) {
          return { ok: false, error: 'Только хост может очистить очередь комнаты.' };
        }
        state.queue = [];
        pushSystemChat('Хост очистил очередь комнаты.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие караоке: ${action}` };
    }
  },

  onTick(state, { players, nowMs, pushSystemChat }) {
    if (state.phase === 'singing' && state.syncStage === 'preparing') {
      return maybeReleaseSyncBarrier(state, players, nowMs);
    }
    if (state.phase === 'singing' && state.isPaused) return false;
    if (!state.phaseEndsAtMs || nowMs < state.phaseEndsAtMs) return false;

    if (state.phase === 'singing') {
      enterVoting(state, nowMs, pushSystemChat, '🎶 Трек завершился! Голосуем за 🎤 Звезду Караоке!');
      return true;
    }

    if (state.phase === 'voting') {
      finishVotingAndAward(state, players, nowMs, pushSystemChat);
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players) {
    const nowMs = Date.now();
    const liveEnergy: Record<
      string,
      { level: number; peak: number; vocalPoints: number; isActive: boolean }
    > = {};

    for (const p of players) {
      const e = state.energyByPlayer[p.playerId];
      const fresh = Boolean(e && nowMs - e.updatedAtMs <= ENERGY_LIVE_DECAY_MS);
      liveEnergy[p.playerId] = {
        level: fresh && e ? e.level : 0,
        peak: e?.peak ?? 0,
        vocalPoints: e?.vocalPoints ?? 0,
        isActive: fresh && (e?.level ?? 0) >= 12,
      };
    }

    const myVote = playerId !== null ? (state.votes[playerId] ?? null) : null;
    const voteCandidates = players.map((p) => {
      const e = state.energyByPlayer[p.playerId];
      const assignedLines = state.track
        ? state.track.lines.filter((l) => l.assignedTo === p.playerId || l.assignedTo === 'ALL').length
        : 0;
      return {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        assignedLines,
        peakEnergy: e?.peak ?? 0,
        vocalPoints: e?.vocalPoints ?? 0,
        avgEnergy: e && e.samples > 0 ? round1(e.totalEnergy / e.samples) : 0,
        canPick: players.length <= 1 || p.playerId !== playerId,
      };
    });

    const readyByPlayer: Record<string, KaraokePlayerSyncReady> = {};
    for (const [pid, info] of Object.entries(state.readyByPlayer)) {
      readyByPlayer[pid] = { ...info };
    }
    const recommendedLeadMsByPlayer: Record<string, number> = {
      ...state.recommendedLeadMsByPlayer,
    };

    return {
      phase: state.phase,
      syncStage: state.syncStage,
      prepareStartedAtMs: state.prepareStartedAtMs,
      prepareTimeoutAtMs: state.prepareTimeoutAtMs,
      readyByPlayer,
      recommendedLeadMsByPlayer,
      roundNumber: state.roundNumber,
      config: state.config,
      presets: BUILTIN_KARAOKE_PRESETS,
      track: state.track,
      assignmentsSummary: buildAssignmentsSummary(state.track, players),
      assignmentSeed: state.assignmentSeed,
      startedAtMs: state.startedAtMs,
      performanceSeq: state.performanceSeq,
      effectiveDurationSec: state.effectiveDurationSec,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      isPaused: state.isPaused,
      pausedAtTrackSec: state.pausedAtTrackSec,
      pausedById: state.pausedById,
      pausedByName: state.pausedByName,
      pausedReason: state.pausedReason,
      syncRev: state.syncRev,
      liveEnergy,
      votedPlayerIds: Object.keys(state.votes),
      myVote,
      voteCandidates,
      roundResults: state.phase === 'results' ? state.lastRoundResults : [],
      roundAwards:
        state.phase === 'results'
          ? state.lastRoundAwards
          : { starWinnerIds: [], loudestSingerId: null, mostActiveSingerId: null },
      scores: state.scores,
      stars: state.stars,
      queue: state.queue,
      leaderboard: buildLeaderboard(state, players),
    };
  },
};
