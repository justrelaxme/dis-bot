import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import {
  isFramedGuessMatch,
  type FramedCategory,
  type FramedCategoryFilter,
  type FramedPreparedRound,
} from './framed-media.js';

export type { FramedCategory, FramedCategoryFilter, FramedPreparedRound };

export type FramedMode = 'race' | 'classic';
export type FramedPhase = 'lobby' | 'playing' | 'round_reveal' | 'results';

export interface FramedConfig {
  category: FramedCategoryFilter;
  mode: FramedMode;
  rounds: number;
  secPerFrame: number;
}

export interface FramedAttempt {
  text: string;
  correct: boolean;
}

export interface FramedSolvedPlayer {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  frameUsed: number;
  points: number;
}

export interface FramedPlayerStats {
  score: number;
  solvedCount: number;
  totalAttempts: number;
  streak: number;
  bestStreak: number;
  firstFrameCount: number;
  bestFrame: number | null;
  sumSolvedFrames: number;
  avgFrame: number | null;
  lastRoundPoints: number;
}

export interface FramedLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  solvedCount: number;
  avgFrame: number | null;
  bestFrame: number | null;
  firstFrameCount: number;
  bestStreak: number;
  streak: number;
  isWinner: boolean;
}

export interface FramedSanitizedAnswer {
  titleRu: string;
  titleEn: string;
  year: number;
  genres: readonly string[];
  extraHint: string;
  allFrames: readonly string[];
}

export interface FramedSanitizedRound {
  category: FramedCategory;
  yearHint: number | null;
  genreHint: string | null;
  extraHint: string | null;
  unlockedFrameCount: number;
  totalFrames: number;
  frames: readonly string[];
  endsAtMs: number | null;
  frameEndsAtMs: number | null;
  myAttempts: readonly FramedAttempt[];
  mySolved: boolean;
  mySolvedFrame: number | null;
  myFailed: boolean;
  solvedPlayers: readonly FramedSolvedPlayer[];
  answer?: FramedSanitizedAnswer;
}

export interface FramedSanitizedState {
  phase: FramedPhase;
  roundIndex: number;
  totalRounds: number;
  config: FramedConfig;
  currentRound: FramedSanitizedRound | null;
  scores: Record<string, number>;
  statsByPlayer: Record<string, FramedPlayerStats>;
  leaderboard: FramedLeaderboardEntry[];
}

interface FramedRoundPlayerState {
  attempts: FramedAttempt[];
  personalUnlockedFrames: number;
  solved: boolean;
  solvedFrame: number | null;
  solvedAtMs: number | null;
  points: number;
  failed: boolean;
}

export interface FramedState {
  phase: FramedPhase;
  config: FramedConfig;
  pool: FramedPreparedRound[];
  roundIndex: number;
  sharedUnlockedFrames: number;
  roundStartedAtMs: number | null;
  frameStartedAtMs: number | null;
  frameEndsAtMs: number | null;
  roundEndsAtMs: number | null;
  revealEndsAtMs: number | null;
  roundPlayers: Record<string, FramedRoundPlayerState>;
  scores: Record<string, number>;
  statsByPlayer: Record<string, FramedPlayerStats>;
}

const TOTAL_FRAMES = 6;
const REVEAL_DURATION_MS = 9_000;
const MIN_ROUNDS = 6;
const MAX_ROUNDS = 15;
const MIN_SEC_PER_FRAME = 10;
const MAX_SEC_PER_FRAME = 25;
const MAX_SPEED_BONUS = 120;
const MAX_RACE_ATTEMPTS = 24;
const CLASSIC_MIN_ROUND_MS = 90_000;

const VALID_CATEGORIES: readonly FramedCategoryFilter[] = ['all', 'anime', 'movies', 'series'];
const VALID_MODES: readonly FramedMode[] = ['race', 'classic'];
const FRAMED_IMG_PATH_RE = /^\/api\/games\/framed\/img\/[0-9a-f]{12}$/;

function clampInt(raw: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(raw)));
}

function emptyPlayerStats(): FramedPlayerStats {
  return {
    score: 0,
    solvedCount: 0,
    totalAttempts: 0,
    streak: 0,
    bestStreak: 0,
    firstFrameCount: 0,
    bestFrame: null,
    sumSolvedFrames: 0,
    avgFrame: null,
    lastRoundPoints: 0,
  };
}

function emptyRoundPlayerState(): FramedRoundPlayerState {
  return {
    attempts: [],
    personalUnlockedFrames: 1,
    solved: false,
    solvedFrame: null,
    solvedAtMs: null,
    points: 0,
    failed: false,
  };
}

function ensurePlayerStats(state: FramedState, playerId: string): FramedPlayerStats {
  let st = state.statsByPlayer[playerId];
  if (!st) {
    st = emptyPlayerStats();
    state.statsByPlayer[playerId] = st;
  }
  if (state.scores[playerId] === undefined) {
    state.scores[playerId] = st.score;
  }
  return st;
}

function ensureRoundPlayer(state: FramedState, playerId: string): FramedRoundPlayerState {
  let rp = state.roundPlayers[playerId];
  if (!rp) {
    rp = emptyRoundPlayerState();
    state.roundPlayers[playerId] = rp;
  }
  return rp;
}

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function getEffectiveUnlockedFrames(state: FramedState, playerId: string | null): number {
  if (state.phase === 'round_reveal') return TOTAL_FRAMES;
  const rp = playerId ? state.roundPlayers[playerId] : undefined;
  const personal = rp ? rp.personalUnlockedFrames : 1;
  if (state.config.mode === 'race') {
    return Math.min(TOTAL_FRAMES, Math.max(state.sharedUnlockedFrames, personal));
  }
  return Math.min(TOTAL_FRAMES, personal);
}

function areAllActivePlayersDone(state: FramedState, players: readonly PartyPlayer[]): boolean {
  const active = getActivePlayers(players);
  if (active.length === 0) return false;
  return active.every((p) => {
    const rp = state.roundPlayers[p.playerId];
    return Boolean(rp && (rp.solved || rp.failed));
  });
}

function computeSpeedBonus(state: FramedState, nowMs: number): number {
  const started = state.roundStartedAtMs ?? nowMs;
  const ends = state.roundEndsAtMs ?? started + TOTAL_FRAMES * state.config.secPerFrame * 1_000;
  const duration = Math.max(1, ends - started);
  const remaining = Math.max(0, ends - nowMs);
  const ratio = Math.min(1, remaining / duration);
  return Math.round(MAX_SPEED_BONUS * ratio);
}

function sanitizeIncomingRounds(raw: unknown): FramedPreparedRound[] {
  if (!Array.isArray(raw)) return [];
  const out: FramedPreparedRound[] = [];
  for (let i = 0; i < raw.length && out.length < MAX_ROUNDS; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawCat = obj['category'];
    const category: FramedCategory =
      rawCat === 'anime' || rawCat === 'movies' || rawCat === 'series' ? rawCat : 'movies';
    const titleRu = typeof obj['titleRu'] === 'string' ? obj['titleRu'].trim().slice(0, 120) : '';
    const titleEn = typeof obj['titleEn'] === 'string' ? obj['titleEn'].trim().slice(0, 120) : titleRu;
    if (!titleRu && !titleEn) continue;

    const rawFrames = Array.isArray(obj['frames']) ? obj['frames'] : [];
    const validFrames = rawFrames
      .filter((f): f is string => typeof f === 'string')
      .map((f) => f.trim())
      .filter((f) => FRAMED_IMG_PATH_RE.test(f));
    if (validFrames.length === 0) continue;

    const sixFrames = validFrames.slice(0, TOTAL_FRAMES);
    while (sixFrames.length < TOTAL_FRAMES) {
      sixFrames.push(validFrames[sixFrames.length % validFrames.length]!);
    }

    const aliases = Array.isArray(obj['aliases'])
      ? obj['aliases']
          .filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
          .map((a) => a.trim().slice(0, 120))
      : [];

    const genres = Array.isArray(obj['genres'])
      ? obj['genres']
          .filter((g): g is string => typeof g === 'string' && g.trim().length > 0)
          .map((g) => g.trim().slice(0, 40))
          .slice(0, 4)
      : [];

    const yearRaw = Number(obj['year']);
    const year = Number.isInteger(yearRaw) && yearRaw >= 1900 && yearRaw <= 2100 ? yearRaw : 2020;
    const extraHint =
      typeof obj['extraHint'] === 'string' ? obj['extraHint'].trim().slice(0, 180) : '';
    const id =
      typeof obj['id'] === 'string' && obj['id'].trim().length > 0
        ? obj['id'].trim().slice(0, 64)
        : `frm-${i + 1}`;

    out.push({
      id,
      category,
      titleRu: titleRu || titleEn,
      titleEn: titleEn || titleRu,
      aliases,
      year,
      genres: genres.length > 0 ? genres : [category === 'anime' ? 'Аниме' : category === 'series' ? 'Сериал' : 'Кино'],
      extraHint,
      frames: sixFrames,
    });
  }
  return out;
}

function buildLeaderboard(
  state: FramedState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): FramedLeaderboardEntry[] {
  const entries: FramedLeaderboardEntry[] = players.map((p) => {
    const st = state.statsByPlayer[p.playerId] ?? emptyPlayerStats();
    const score = state.scores[p.playerId] ?? st.score;
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score,
      solvedCount: st.solvedCount,
      avgFrame: st.avgFrame,
      bestFrame: st.bestFrame,
      firstFrameCount: st.firstFrameCount,
      bestStreak: st.bestStreak,
      streak: st.streak,
      isWinner: false,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
    if (b.firstFrameCount !== a.firstFrameCount) return b.firstFrameCount - a.firstFrameCount;
    const avgA = a.avgFrame ?? Number.MAX_SAFE_INTEGER;
    const avgB = b.avgFrame ?? Number.MAX_SAFE_INTEGER;
    if (avgA !== avgB) return avgA - avgB;
    return b.bestStreak - a.bestStreak;
  });

  const topScore = entries[0]?.score ?? 0;
  for (let i = 0; i < entries.length; i++) {
    const item = entries[i]!;
    item.rank = i + 1;
    if (markWinners && entries.length > 0 && item.score === topScore && (topScore > 0 || i === 0)) {
      item.isWinner = true;
    }
  }

  return entries;
}

function startRound(
  state: FramedState,
  index: number,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'playing';
  state.roundIndex = index;
  state.sharedUnlockedFrames = 1;
  state.roundStartedAtMs = nowMs;
  state.frameStartedAtMs = nowMs;
  state.revealEndsAtMs = null;
  state.roundPlayers = {};

  const frameMs = state.config.secPerFrame * 1_000;
  if (state.config.mode === 'race') {
    state.frameEndsAtMs = nowMs + frameMs;
    state.roundEndsAtMs = nowMs + TOTAL_FRAMES * frameMs;
  } else {
    state.frameEndsAtMs = null;
    state.roundEndsAtMs = nowMs + Math.max(CLASSIC_MIN_ROUND_MS, TOTAL_FRAMES * frameMs);
  }

  for (const p of players) {
    const st = ensurePlayerStats(state, p.playerId);
    st.lastRoundPoints = 0;
    state.roundPlayers[p.playerId] = emptyRoundPlayerState();
  }

  const round = state.pool[index];
  const catLabel =
    round?.category === 'anime' ? 'Аниме' : round?.category === 'series' ? 'Сериал' : 'Фильм';
  pushSystemChat(
    `🎞️ Раунд ${index + 1} из ${state.pool.length} · Категория: ${catLabel}. Угадай по 6 кадрам!`,
  );
}

function enterRoundReveal(
  state: FramedState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'playing') return;

  // Reset win streak for players who did not solve this round
  for (const p of players) {
    const st = ensurePlayerStats(state, p.playerId);
    const rp = state.roundPlayers[p.playerId];
    if (!rp?.solved) {
      st.streak = 0;
    }
  }

  state.phase = 'round_reveal';
  state.sharedUnlockedFrames = TOTAL_FRAMES;
  state.frameEndsAtMs = null;
  state.roundEndsAtMs = null;
  state.revealEndsAtMs = nowMs + REVEAL_DURATION_MS;

  const round = state.pool[state.roundIndex];
  if (round) {
    const activeCount = getActivePlayers(players).length;
    const solvedCount = Object.values(state.roundPlayers).filter((rp) => rp.solved).length;
    const enPart =
      round.titleEn && round.titleEn.toLowerCase() !== round.titleRu.toLowerCase()
        ? ` / ${round.titleEn}`
        : '';
    pushSystemChat(
      `🎬 Это было: ${round.titleRu}${enPart} (${round.year}) · Угадали: ${solvedCount}/${Math.max(1, activeCount)}`,
    );
  }
}

function enterResults(
  state: FramedState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'results';
  state.frameEndsAtMs = null;
  state.roundEndsAtMs = null;
  state.revealEndsAtMs = null;

  const board = buildLeaderboard(state, players, true);
  const winners = board.filter((e) => e.isWinner);
  if (winners.length === 1) {
    const w = winners[0]!;
    pushSystemChat(`🏆 Матч завершён! Победитель: ${w.avatar} ${w.name} — ${w.score} очк.!`);
  } else if (winners.length > 1) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Матч завершён! Ничья на вершине: ${names} (${winners[0]!.score} очк.)!`);
  } else {
    pushSystemChat('🏆 Матч «Кино / Аниме-Баттл» завершён!');
  }
}

function advanceAfterReveal(
  state: FramedState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'round_reveal') return;
  if (state.roundIndex + 1 < state.pool.length) {
    startRound(state, state.roundIndex + 1, players, nowMs, pushSystemChat);
  } else {
    enterResults(state, players, pushSystemChat);
  }
}

function startMatchWithPool(
  state: FramedState,
  rounds: FramedPreparedRound[],
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.pool = rounds;
  state.roundIndex = 0;
  state.scores = {};
  state.statsByPlayer = {};
  for (const p of players) {
    state.scores[p.playerId] = 0;
    state.statsByPlayer[p.playerId] = emptyPlayerStats();
  }
  startRound(state, 0, players, nowMs, pushSystemChat);
}

function resetToLobby(state: FramedState): void {
  state.phase = 'lobby';
  state.pool = [];
  state.roundIndex = 0;
  state.sharedUnlockedFrames = 1;
  state.roundStartedAtMs = null;
  state.frameStartedAtMs = null;
  state.frameEndsAtMs = null;
  state.roundEndsAtMs = null;
  state.revealEndsAtMs = null;
  state.roundPlayers = {};
  state.scores = {};
  state.statsByPlayer = {};
}

function applyConfigPatch(
  state: FramedState,
  payload: Record<string, unknown>,
): { ok: true } | { ok: false; error: string } {
  if (payload['category'] !== undefined) {
    const cat = payload['category'];
    if (typeof cat !== 'string' || !(VALID_CATEGORIES as readonly string[]).includes(cat)) {
      return { ok: false, error: 'Категория должна быть all, anime, movies или series.' };
    }
    state.config.category = cat as FramedCategoryFilter;
  }

  if (payload['mode'] !== undefined) {
    const mode = payload['mode'];
    if (typeof mode !== 'string' || !(VALID_MODES as readonly string[]).includes(mode)) {
      return { ok: false, error: 'Режим должен быть race или classic.' };
    }
    state.config.mode = mode as FramedMode;
  }

  if (payload['rounds'] !== undefined) {
    const n = Number(payload['rounds']);
    if (!Number.isFinite(n)) {
      return { ok: false, error: 'Некорректное количество раундов.' };
    }
    state.config.rounds = clampInt(n, MIN_ROUNDS, MAX_ROUNDS);
  }

  if (payload['secPerFrame'] !== undefined) {
    const s = Number(payload['secPerFrame']);
    if (!Number.isFinite(s)) {
      return { ok: false, error: 'Некорректное время на кадр.' };
    }
    state.config.secPerFrame = clampInt(s, MIN_SEC_PER_FRAME, MAX_SEC_PER_FRAME);
  }

  return { ok: true };
}

function buildSolvedPlayersList(
  state: FramedState,
  players: readonly PartyPlayer[],
): FramedSolvedPlayer[] {
  const byId = new Map(players.map((p) => [p.playerId, p]));
  const solvedEntries: Array<{
    playerId: string;
    name: string;
    avatar: string;
    color: string;
    frameUsed: number;
    points: number;
    solvedAtMs: number;
  }> = [];

  for (const [pid, rp] of Object.entries(state.roundPlayers)) {
    if (!rp.solved || rp.solvedFrame === null) continue;
    const p = byId.get(pid);
    solvedEntries.push({
      playerId: pid,
      name: p?.name ?? 'Игрок',
      avatar: p?.avatar ?? '🎬',
      color: p?.color ?? '#f59e0b',
      frameUsed: rp.solvedFrame,
      points: rp.points,
      solvedAtMs: rp.solvedAtMs ?? Number.MAX_SAFE_INTEGER,
    });
  }

  solvedEntries.sort((a, b) => {
    if (a.frameUsed !== b.frameUsed) return a.frameUsed - b.frameUsed;
    return a.solvedAtMs - b.solvedAtMs;
  });

  return solvedEntries.map(({ playerId, name, avatar, color, frameUsed, points }) => ({
    playerId,
    name,
    avatar,
    color,
    frameUsed,
    points,
  }));
}

export const framedEngine: PartyGameEngine<FramedState> = {
  gameId: 'framed',

  createInitialState(): FramedState {
    return {
      phase: 'lobby',
      config: {
        category: 'all',
        mode: 'race',
        rounds: 6,
        secPerFrame: 15,
      },
      pool: [],
      roundIndex: 0,
      sharedUnlockedFrames: 1,
      roundStartedAtMs: null,
      frameStartedAtMs: null,
      frameEndsAtMs: null,
      roundEndsAtMs: null,
      revealEndsAtMs: null,
      roundPlayers: {},
      scores: {},
      statsByPlayer: {},
    };
  },

  onPlayersChanged(state, players): void {
    for (const p of players) {
      ensurePlayerStats(state, p.playerId);
      if (state.phase === 'playing' && !state.roundPlayers[p.playerId]) {
        state.roundPlayers[p.playerId] = emptyRoundPlayerState();
      }
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'config': {
        if (!isHost) {
          return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'lobby' && state.phase !== 'results') {
          return { ok: false, error: 'Настройки доступны только в лобби или после матча.' };
        }
        return applyConfigPatch(state, payload);
      }

      case 'load_pool': {
        if (!isHost) {
          return { ok: false, error: 'Запускать игру может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'lobby' && state.phase !== 'results') {
          return { ok: false, error: 'Загрузить новый пул можно только в лобби или после финиша.' };
        }
        if (payload['config'] && typeof payload['config'] === 'object') {
          const cfgRes = applyConfigPatch(state, payload['config'] as Record<string, unknown>);
          if (!cfgRes.ok) return cfgRes;
        }
        const incoming = sanitizeIncomingRounds(payload['rounds'] ?? payload['pool']);
        if (incoming.length === 0) {
          return { ok: false, error: 'Не удалось подготовить кадры для раундов. Попробуй снова.' };
        }
        startMatchWithPool(state, incoming, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'guess': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Сейчас нельзя отправлять ответ.' };
        }
        const round = state.pool[state.roundIndex];
        if (!round) {
          return { ok: false, error: 'Текущий раунд не найден.' };
        }
        const rp = ensureRoundPlayer(state, playerId);
        if (rp.solved) {
          return { ok: false, error: 'Ты уже угадал(а) этот раунд!' };
        }
        if (rp.failed) {
          return { ok: false, error: 'Попытки в этом раунде закончились.' };
        }

        const rawText = payload['text'];
        if (typeof rawText !== 'string') {
          return { ok: false, error: 'Введи название фильма, сериала или аниме.' };
        }
        const cleanText = rawText.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
        if (!cleanText) {
          return { ok: false, error: 'Ответ не может быть пустым.' };
        }

        if (state.config.mode === 'race' && rp.attempts.length >= MAX_RACE_ATTEMPTS) {
          return { ok: false, error: 'Достигнут лимит попыток в этом раунде.' };
        }

        const normGuessLower = cleanText.toLowerCase();
        const isDuplicateWrong = rp.attempts.some(
          (a) => !a.correct && a.text !== '⏭ Пропуск кадра' && a.text.toLowerCase() === normGuessLower,
        );
        if (isDuplicateWrong) {
          return { ok: false, error: 'Ты уже пробовал(а) этот вариант.' };
        }

        const st = ensurePlayerStats(state, playerId);
        const frameUsed = getEffectiveUnlockedFrames(state, playerId);
        const titleIdMatch =
          typeof payload['titleId'] === 'string' && payload['titleId'].trim() === round.id;
        const matched = titleIdMatch || isFramedGuessMatch(cleanText, round);

        st.totalAttempts += 1;

        if (matched) {
          const basePoints = (7 - frameUsed) * 100;
          const speedBonus = computeSpeedBonus(state, nowMs);
          const points = basePoints + speedBonus;

          rp.attempts.push({ text: cleanText, correct: true });
          rp.solved = true;
          rp.solvedFrame = frameUsed;
          rp.solvedAtMs = nowMs;
          rp.points = points;

          st.score += points;
          st.solvedCount += 1;
          st.streak += 1;
          if (st.streak > st.bestStreak) st.bestStreak = st.streak;
          if (frameUsed === 1) st.firstFrameCount += 1;
          if (st.bestFrame === null || frameUsed < st.bestFrame) st.bestFrame = frameUsed;
          st.sumSolvedFrames += frameUsed;
          st.avgFrame = Number((st.sumSolvedFrames / st.solvedCount).toFixed(2));
          st.lastRoundPoints = points;
          state.scores[playerId] = st.score;

          const player = players.find((p) => p.playerId === playerId);
          const pName = player?.name ?? 'Игрок';
          pushSystemChat(
            `🎯 ${pName} угадал(а) с ${frameUsed}-го кадра (+${points} очк.)!`,
            'guess_ok',
          );

          if (areAllActivePlayersDone(state, players)) {
            enterRoundReveal(state, players, nowMs, pushSystemChat);
          }
          return { ok: true };
        }

        // Wrong guess
        rp.attempts.push({ text: cleanText, correct: false });
        if (state.config.mode === 'classic') {
          if (frameUsed >= TOTAL_FRAMES || rp.attempts.length >= TOTAL_FRAMES) {
            rp.failed = true;
            rp.personalUnlockedFrames = TOTAL_FRAMES;
          } else {
            rp.personalUnlockedFrames = Math.min(TOTAL_FRAMES, frameUsed + 1);
          }
          if (rp.failed && areAllActivePlayersDone(state, players)) {
            enterRoundReveal(state, players, nowMs, pushSystemChat);
          }
        } else {
          // Race mode: player unlocks next frame on wrong guess and can retry until solved/timeout
          rp.personalUnlockedFrames = Math.min(TOTAL_FRAMES, frameUsed + 1);
        }

        return { ok: true };
      }

      case 'skip_frame': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Пропустить кадр можно только во время раунда.' };
        }
        const rp = ensureRoundPlayer(state, playerId);
        if (rp.solved || rp.failed) {
          return { ok: false, error: 'Ты уже завершил(а) этот раунд.' };
        }
        const currentUnlocked = getEffectiveUnlockedFrames(state, playerId);
        rp.attempts.push({ text: '⏭ Пропуск кадра', correct: false });

        if (currentUnlocked >= TOTAL_FRAMES) {
          rp.failed = true;
          rp.personalUnlockedFrames = TOTAL_FRAMES;
        } else {
          rp.personalUnlockedFrames = currentUnlocked + 1;
        }

        if (rp.failed && areAllActivePlayersDone(state, players)) {
          enterRoundReveal(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'next_round': {
        if (!isHost) {
          return { ok: false, error: 'Переключить раунд может только хост комнаты.', status: 403 };
        }
        if (state.phase === 'playing') {
          enterRoundReveal(state, players, nowMs, pushSystemChat);
          return { ok: true };
        }
        if (state.phase === 'round_reveal') {
          advanceAfterReveal(state, players, nowMs, pushSystemChat);
          return { ok: true };
        }
        return { ok: false, error: 'Сейчас нельзя переключить раунд.' };
      }

      case 'play_again': {
        if (!isHost) {
          return { ok: false, error: 'Начать новую игру может только хост комнаты.', status: 403 };
        }
        const incoming = sanitizeIncomingRounds(payload['rounds'] ?? payload['pool']);
        if (incoming.length > 0) {
          startMatchWithPool(state, incoming, players, nowMs, pushSystemChat);
          return { ok: true };
        }
        if (state.pool.length > 0) {
          startMatchWithPool(state, shuffleArray(state.pool), players, nowMs, pushSystemChat);
          return { ok: true };
        }
        resetToLobby(state);
        return { ok: true };
      }

      case 'back_to_lobby': {
        if (!isHost) {
          return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        }
        if (state.phase === 'lobby') return { ok: true };
        resetToLobby(state);
        pushSystemChat('🔄 Комната возвращена в лобби «Кино / Аниме-Баттл».');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие Framed: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'playing') {
      let changed = false;

      if (areAllActivePlayersDone(state, players)) {
        enterRoundReveal(state, players, nowMs, pushSystemChat);
        return true;
      }

      if (state.config.mode === 'race' && state.roundStartedAtMs !== null) {
        const frameMs = state.config.secPerFrame * 1_000;
        const elapsedMs = Math.max(0, nowMs - state.roundStartedAtMs);
        const targetUnlocked = Math.min(TOTAL_FRAMES, Math.floor(elapsedMs / frameMs) + 1);
        if (targetUnlocked > state.sharedUnlockedFrames) {
          state.sharedUnlockedFrames = targetUnlocked;
          state.frameStartedAtMs = state.roundStartedAtMs + (targetUnlocked - 1) * frameMs;
          state.frameEndsAtMs = state.roundStartedAtMs + targetUnlocked * frameMs;
          changed = true;
        }
      }

      if (state.roundEndsAtMs !== null && nowMs >= state.roundEndsAtMs) {
        enterRoundReveal(state, players, nowMs, pushSystemChat);
        return true;
      }

      return changed;
    }

    if (state.phase === 'round_reveal') {
      if (state.revealEndsAtMs !== null && nowMs >= state.revealEndsAtMs) {
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): FramedSanitizedState {
    const reveal = state.phase === 'round_reveal';
    const showRound = state.phase === 'playing' || reveal;
    const round = showRound ? (state.pool[state.roundIndex] ?? null) : null;

    let currentRound: FramedSanitizedRound | null = null;
    if (round) {
      const unlockedFrameCount = reveal
        ? TOTAL_FRAMES
        : getEffectiveUnlockedFrames(state, playerId);
      const frames = reveal ? [...round.frames] : round.frames.slice(0, unlockedFrameCount);
      const rp = playerId ? state.roundPlayers[playerId] : undefined;

      const genreHint =
        reveal || unlockedFrameCount >= 3 ? round.genres.slice(0, 3).join(', ') : null;
      const yearHint = reveal || unlockedFrameCount >= 3 ? round.year : null;
      const extraHint = reveal || unlockedFrameCount >= 5 ? round.extraHint || null : null;

      currentRound = {
        category: round.category,
        yearHint,
        genreHint,
        extraHint,
        unlockedFrameCount,
        totalFrames: TOTAL_FRAMES,
        frames,
        endsAtMs: reveal ? state.revealEndsAtMs : state.roundEndsAtMs,
        frameEndsAtMs: reveal ? null : state.frameEndsAtMs,
        myAttempts: rp ? [...rp.attempts] : [],
        mySolved: rp?.solved ?? false,
        mySolvedFrame: rp?.solvedFrame ?? null,
        myFailed: rp?.failed ?? false,
        solvedPlayers: buildSolvedPlayersList(state, players),
        ...(reveal
          ? {
              answer: {
                titleRu: round.titleRu,
                titleEn: round.titleEn,
                year: round.year,
                genres: [...round.genres],
                extraHint: round.extraHint,
                allFrames: [...round.frames],
              },
            }
          : {}),
      };
    }

    const scores: Record<string, number> = {};
    const statsByPlayer: Record<string, FramedPlayerStats> = {};
    for (const p of players) {
      const st = state.statsByPlayer[p.playerId] ?? emptyPlayerStats();
      scores[p.playerId] = state.scores[p.playerId] ?? st.score;
      statsByPlayer[p.playerId] = { ...st };
    }

    return {
      phase: state.phase,
      roundIndex: state.roundIndex,
      totalRounds: state.pool.length > 0 ? state.pool.length : state.config.rounds,
      config: { ...state.config },
      currentRound,
      scores,
      statsByPlayer,
      leaderboard: buildLeaderboard(state, players, state.phase === 'results'),
    };
  },
};
