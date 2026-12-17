import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import { WORDLE_SECRET_POOL } from './data-wave2.js';

export type WordlePhase = 'lobby' | 'playing' | 'round_end' | 'finished';

export type WordleLetterStatus = 'correct' | 'present' | 'absent';

export interface WordleConfig {
  rounds: 3 | 5;
  roundSeconds: 120 | 180;
}

export interface WordleGuessRow {
  word: string;
  statuses: [
    WordleLetterStatus,
    WordleLetterStatus,
    WordleLetterStatus,
    WordleLetterStatus,
    WordleLetterStatus,
  ];
}

export interface WordlePublicRow {
  statuses: [
    WordleLetterStatus,
    WordleLetterStatus,
    WordleLetterStatus,
    WordleLetterStatus,
    WordleLetterStatus,
  ];
  word?: string;
}

export interface WordlePlayerRoundProgress {
  rows: WordleGuessRow[];
  keyboardStates: Record<string, WordleLetterStatus>;
  solved: boolean;
  failed: boolean;
  solvedAttempt: number | null;
  solvedAtMs: number | null;
  solveTimeMs: number | null;
  pointsEarned: number;
  isFirstSolver: boolean;
}

export interface WordlePlayerStats {
  score: number;
  roundsSolved: number;
  firstSolves: number;
  totalAttemptsOnSolved: number;
  totalSolveTimeMs: number;
  lastDelta: number;
}

export interface WordleRoundResultEntry {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  solved: boolean;
  attemptsUsed: number;
  solveTimeMs: number | null;
  isFirstSolver: boolean;
  delta: number;
  totalScore: number;
}

export interface WordleLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  roundsSolved: number;
  firstSolves: number;
  avgAttempts: number | null;
  isWinner: boolean;
}

export interface WordlePlayerBoardPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  rows: WordlePublicRow[];
  attemptsUsed: number;
  solved: boolean;
  failed: boolean;
  isFirstSolver: boolean;
  pointsEarned: number;
  solveTimeMs: number | null;
}

export interface WordleState {
  phase: WordlePhase;
  config: WordleConfig;
  roundIndex: number;
  secretWord: string;
  usedWords: string[];
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  solveOrder: string[];
  progress: Record<string, WordlePlayerRoundProgress>;
  stats: Record<string, WordlePlayerStats>;
  lastRoundResults: WordleRoundResultEntry[];
}

export interface WordleSanitizedState {
  phase: WordlePhase;
  config: WordleConfig;
  wordLength: number;
  maxAttempts: number;
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  secretWord: string | null;
  firstSolverId: string | null;
  myRows: WordleGuessRow[];
  keyboardStates: Record<string, WordleLetterStatus>;
  mySolved: boolean;
  myFailed: boolean;
  myAttemptsLeft: number;
  boards: WordlePlayerBoardPublic[];
  roundResults: WordleRoundResultEntry[];
  leaderboard: WordleLeaderboardEntry[];
  podium: WordleLeaderboardEntry[] | null;
}

const WORD_LENGTH = 5;
const MAX_ATTEMPTS = 6;
const FIRST_SOLVER_BONUS = 300;
const ROUND_END_DURATION_MS = 10_000;
const VALID_ROUNDS: readonly (3 | 5)[] = [3, 5];
const VALID_ROUND_SECONDS: readonly (120 | 180)[] = [120, 180];
const CYRILLIC_WORD_RE = /^[А-Я]{5}$/;

const STATUS_PRIORITY: Record<WordleLetterStatus, number> = {
  absent: 1,
  present: 2,
  correct: 3,
};

const CLEAN_SECRET_POOL: readonly string[] = Array.from(
  new Set(
    WORDLE_SECRET_POOL.map((w) => w.trim().toUpperCase().replace(/Ё/g, 'Е')).filter((w) =>
      CYRILLIC_WORD_RE.test(w),
    ),
  ),
);

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function emptyProgress(): WordlePlayerRoundProgress {
  return {
    rows: [],
    keyboardStates: {},
    solved: false,
    failed: false,
    solvedAttempt: null,
    solvedAtMs: null,
    solveTimeMs: null,
    pointsEarned: 0,
    isFirstSolver: false,
  };
}

function emptyStats(): WordlePlayerStats {
  return {
    score: 0,
    roundsSolved: 0,
    firstSolves: 0,
    totalAttemptsOnSolved: 0,
    totalSolveTimeMs: 0,
    lastDelta: 0,
  };
}

function ensureProgress(state: WordleState, playerId: string): WordlePlayerRoundProgress {
  let entry = state.progress[playerId];
  if (!entry) {
    entry = emptyProgress();
    state.progress[playerId] = entry;
  }
  return entry;
}

function ensureStats(state: WordleState, playerId: string): WordlePlayerStats {
  let entry = state.stats[playerId];
  if (!entry) {
    entry = emptyStats();
    state.stats[playerId] = entry;
  }
  return entry;
}

/** Нормализует ввод игрока: обрезает пробелы, переводит в верхний регистр и заменяет `Ё` на `Е`. */
export function normalizeWordleWord(raw: string): string {
  return raw.trim().toUpperCase().replace(/Ё/g, 'Е');
}

/**
 * Стандартная оценка Wordle с точным учётом повторяющихся букв:
 * 1) сначала отмечаем точные совпадения (`correct`),
 * 2) затем распределяем оставшиеся буквы секретного слова на `present`, остальное — `absent`.
 */
export function evaluateWordleGuess(
  guess: string,
  secret: string,
): [
  WordleLetterStatus,
  WordleLetterStatus,
  WordleLetterStatus,
  WordleLetterStatus,
  WordleLetterStatus,
] {
  const result: WordleLetterStatus[] = ['absent', 'absent', 'absent', 'absent', 'absent'];
  const remaining: Record<string, number> = {};

  for (let i = 0; i < WORD_LENGTH; i++) {
    const g = guess[i] ?? '';
    const s = secret[i] ?? '';
    if (g === s) {
      result[i] = 'correct';
    } else {
      remaining[s] = (remaining[s] ?? 0) + 1;
    }
  }

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === 'correct') continue;
    const g = guess[i] ?? '';
    const avail = remaining[g] ?? 0;
    if (avail > 0) {
      result[i] = 'present';
      remaining[g] = avail - 1;
    }
  }

  return [result[0]!, result[1]!, result[2]!, result[3]!, result[4]!];
}

function pickNextSecretWord(state: WordleState): string {
  const pool = CLEAN_SECRET_POOL.length > 0 ? CLEAN_SECRET_POOL : ['ОКЕАН'];
  const usedSet = new Set(state.usedWords);
  const fresh = pool.filter((w) => !usedSet.has(w));
  if (fresh.length === 0) {
    state.usedWords = [];
  }
  const candidates = fresh.length > 0 ? fresh : pool;
  const chosen = shuffleArray(candidates)[0] ?? 'ОКЕАН';
  state.usedWords.push(chosen);
  return chosen;
}

function startRound(
  state: WordleState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'playing';
  state.secretWord = pickNextSecretWord(state);
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.roundSeconds * 1_000;
  state.solveOrder = [];
  state.progress = {};
  state.lastRoundResults = [];

  for (const p of players) {
    state.progress[p.playerId] = emptyProgress();
    const st = ensureStats(state, p.playerId);
    st.lastDelta = 0;
  }

  pushSystemChat(
    `🟩 Раунд ${state.roundIndex + 1}/${state.config.rounds}! Загадано слово из 5 букв — у всех 6 попыток и ${state.config.roundSeconds} сек.`,
  );
}

function startNewMatch(
  state: WordleState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.roundIndex = 0;
  state.stats = {};
  for (const p of players) {
    state.stats[p.playerId] = emptyStats();
  }
  pushSystemChat(`🔤 Wordle-Дуэль началась! Раундов: ${state.config.rounds}, время: ${state.config.roundSeconds} сек.`);
  startRound(state, players, nowMs, pushSystemChat);
}

function areAllActivePlayersDone(state: WordleState, players: readonly PartyPlayer[]): boolean {
  const active = getActivePlayers(players);
  if (active.length === 0) return false;
  return active.every((p) => {
    const prog = state.progress[p.playerId];
    return prog !== undefined && (prog.solved || prog.failed || prog.rows.length >= MAX_ATTEMPTS);
  });
}

function buildLeaderboard(
  state: WordleState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): WordleLeaderboardEntry[] {
  const entries: WordleLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    const avgAttempts =
      st.roundsSolved > 0
        ? Math.round((st.totalAttemptsOnSolved / st.roundsSolved) * 10) / 10
        : null;
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      roundsSolved: st.roundsSolved,
      firstSolves: st.firstSolves,
      avgAttempts,
      isWinner: false,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.roundsSolved !== a.roundsSolved) return b.roundsSolved - a.roundsSolved;
    if (b.firstSolves !== a.firstSolves) return b.firstSolves - a.firstSolves;
    const avgA = a.avgAttempts ?? Number.MAX_SAFE_INTEGER;
    const avgB = b.avgAttempts ?? Number.MAX_SAFE_INTEGER;
    return avgA - avgB;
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

function resolveRound(
  state: WordleState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'playing') return;

  const results: WordleRoundResultEntry[] = players.map((p) => {
    const prog = ensureProgress(state, p.playerId);
    if (!prog.solved) {
      prog.failed = true;
    }
    const st = ensureStats(state, p.playerId);
    return {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      solved: prog.solved,
      attemptsUsed: prog.rows.length,
      solveTimeMs: prog.solveTimeMs,
      isFirstSolver: prog.isFirstSolver,
      delta: prog.pointsEarned,
      totalScore: st.score,
    };
  });

  results.sort((a, b) => {
    if (b.delta !== a.delta) return b.delta - a.delta;
    if (a.solved !== b.solved) return a.solved ? -1 : 1;
    if (a.attemptsUsed !== b.attemptsUsed) return a.attemptsUsed - b.attemptsUsed;
    return b.totalScore - a.totalScore;
  });

  state.lastRoundResults = results;
  state.phase = 'round_end';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + ROUND_END_DURATION_MS;

  const solvedCount = results.filter((r) => r.solved).length;
  pushSystemChat(
    `🔓 Раунд ${state.roundIndex + 1} завершён! Загаданное слово: «${state.secretWord}» (разгадали: ${solvedCount}/${players.length}).`,
  );
}

function advanceAfterRoundEnd(
  state: WordleState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'round_end') return;
  if (state.roundIndex + 1 < state.config.rounds) {
    state.roundIndex += 1;
    startRound(state, players, nowMs, pushSystemChat);
    return;
  }

  state.phase = 'finished';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const podium = buildLeaderboard(state, players, true);
  const winners = podium.filter((entry) => entry.isWinner);
  if (winners.length === 1) {
    const w = winners[0]!;
    pushSystemChat(
      `🏆 Wordle-Дуэль завершена! Победитель: ${w.avatar} ${w.name} (${w.score} очков, угадано слов: ${w.roundsSolved}/${state.config.rounds}).`,
    );
  } else if (winners.length > 1) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Wordle-Дуэль завершена! Ничья на 1-м месте: ${names} (${winners[0]!.score} очков).`);
  } else {
    pushSystemChat('🏁 Wordle-Дуэль завершена!');
  }
}

function resetToLobby(state: WordleState): void {
  state.phase = 'lobby';
  state.roundIndex = 0;
  state.secretWord = '';
  state.phaseStartedAtMs = null;
  state.phaseEndsAtMs = null;
  state.solveOrder = [];
  state.progress = {};
  state.stats = {};
  state.lastRoundResults = [];
}

export const wordleEngine: PartyGameEngine<WordleState> = {
  gameId: 'wordle',

  createInitialState(): WordleState {
    return {
      phase: 'lobby',
      config: {
        rounds: 3,
        roundSeconds: 120,
      },
      roundIndex: 0,
      secretWord: '',
      usedWords: [],
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      solveOrder: [],
      progress: {},
      stats: {},
      lastRoundResults: [],
    };
  },

  onPlayersChanged(state, players): void {
    if (state.phase === 'lobby') return;
    for (const p of players) {
      ensureStats(state, p.playerId);
      if (state.phase === 'playing') {
        ensureProgress(state, p.playerId);
      }
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'config': {
        if (!isHost) return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки можно менять только в лобби.' };
        }

        if (payload['rounds'] !== undefined) {
          const rounds = Number(payload['rounds']);
          if (!(VALID_ROUNDS as readonly number[]).includes(rounds)) {
            return { ok: false, error: 'Количество раундов должно быть 3 или 5.' };
          }
          state.config.rounds = rounds as 3 | 5;
        }

        if (payload['roundSeconds'] !== undefined) {
          const secs = Number(payload['roundSeconds']);
          if (!(VALID_ROUND_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Время раунда должно быть 120 или 180 секунд.' };
          }
          state.config.roundSeconds = secs as 120 | 180;
        }

        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Запустить игру может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Игра уже запущена.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для старта.' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'guess': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Сейчас нельзя вводить слово.' };
        }
        const rawWord = payload['word'];
        if (typeof rawWord !== 'string') {
          return { ok: false, error: 'Передайте слово из 5 русских букв.' };
        }
        const word = normalizeWordleWord(rawWord);
        if (!CYRILLIC_WORD_RE.test(word)) {
          return { ok: false, error: 'Слово должно состоять ровно из 5 русских букв (А–Я).' };
        }

        const prog = ensureProgress(state, playerId);
        const st = ensureStats(state, playerId);
        if (prog.solved) {
          return { ok: false, error: 'Ты уже разгадал слово в этом раунде!' };
        }
        if (prog.failed || prog.rows.length >= MAX_ATTEMPTS) {
          return { ok: false, error: 'Все 6 попыток уже использованы.' };
        }

        const statuses = evaluateWordleGuess(word, state.secretWord);
        prog.rows.push({ word, statuses });

        for (let i = 0; i < WORD_LENGTH; i++) {
          const ch = word[i]!;
          const nextStatus = statuses[i]!;
          const prevStatus = prog.keyboardStates[ch];
          if (!prevStatus || STATUS_PRIORITY[nextStatus] > STATUS_PRIORITY[prevStatus]) {
            prog.keyboardStates[ch] = nextStatus;
          }
        }

        const isSolved = statuses.every((s) => s === 'correct');
        const attemptNum = prog.rows.length;
        const player = players.find((p) => p.playerId === playerId);
        const playerLabel = player ? `${player.avatar} ${player.name}` : 'Игрок';

        if (isSolved) {
          const isFirstSolver = state.solveOrder.length === 0;
          state.solveOrder.push(playerId);
          const basePoints = Math.max(200, 1200 - (attemptNum - 1) * 150);
          const totalPoints = basePoints + (isFirstSolver ? FIRST_SOLVER_BONUS : 0);
          const startedAt = state.phaseStartedAtMs ?? nowMs;

          prog.solved = true;
          prog.solvedAttempt = attemptNum;
          prog.solvedAtMs = nowMs;
          prog.solveTimeMs = Math.max(0, nowMs - startedAt);
          prog.pointsEarned = totalPoints;
          prog.isFirstSolver = isFirstSolver;

          st.score += totalPoints;
          st.roundsSolved += 1;
          if (isFirstSolver) st.firstSolves += 1;
          st.totalAttemptsOnSolved += attemptNum;
          st.totalSolveTimeMs += prog.solveTimeMs;
          st.lastDelta = totalPoints;

          pushSystemChat(
            `🟩 ${playerLabel} расшифровал слово с ${attemptNum}-й попытки! +${totalPoints} очков${isFirstSolver ? ' (первый! ⚡)' : ''}.`,
            'guess_ok',
          );
        } else if (attemptNum >= MAX_ATTEMPTS) {
          prog.failed = true;
          pushSystemChat(`⬛ ${playerLabel} исчерпал все ${MAX_ATTEMPTS} попыток.`);
        }

        if (areAllActivePlayersDone(state, players)) {
          resolveRound(state, players, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Переключить раунд может только хост комнаты.', status: 403 };
        if (state.phase !== 'round_end') {
          return { ok: false, error: 'Переход возможен только после окончания раунда.' };
        }
        advanceAfterRoundEnd(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Начать реванш может только хост комнаты.', status: 403 };
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после завершения матча.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для реванша.' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        if (state.phase === 'lobby') return { ok: true };
        resetToLobby(state);
        pushSystemChat('🔄 Комната возвращена в лобби Wordle-Дуэли.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие Wordle: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'playing') {
      const timedOut = state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs;
      if (timedOut || areAllActivePlayersDone(state, players)) {
        resolveRound(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'round_end') {
      if (state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs) {
        advanceAfterRoundEnd(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): WordleSanitizedState {
    const isPlaying = state.phase === 'playing';
    const revealSecret = state.phase === 'round_end' || state.phase === 'finished';

    const myProg = playerId ? state.progress[playerId] : undefined;
    const myRows: WordleGuessRow[] = myProg
      ? myProg.rows.map((r) => ({
          word: r.word,
          statuses: [...r.statuses],
        }))
      : [];
    const keyboardStates: Record<string, WordleLetterStatus> = myProg
      ? { ...myProg.keyboardStates }
      : {};

    // Античит: во время 'playing' для ЧУЖИХ игроков отдаём ТОЛЬКО цветные квадраты `statuses` без букв `word`!
    const boards: WordlePlayerBoardPublic[] = players.map((p) => {
      const prog = state.progress[p.playerId];
      const isSelf = playerId !== null && p.playerId === playerId;
      const includeWords = isSelf || !isPlaying;
      const rows: WordlePublicRow[] = prog
        ? prog.rows.map((r) =>
            includeWords
              ? { statuses: [...r.statuses], word: r.word }
              : { statuses: [...r.statuses] },
          )
        : [];
      return {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        rows,
        attemptsUsed: rows.length,
        solved: prog?.solved ?? false,
        failed: prog?.failed ?? false,
        isFirstSolver: prog?.isFirstSolver ?? false,
        pointsEarned: prog?.pointsEarned ?? 0,
        solveTimeMs: prog?.solveTimeMs ?? null,
      };
    });

    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');

    return {
      phase: state.phase,
      config: { ...state.config },
      wordLength: WORD_LENGTH,
      maxAttempts: MAX_ATTEMPTS,
      roundIndex: state.roundIndex,
      roundNumber: state.phase === 'lobby' ? 0 : state.roundIndex + 1,
      totalRounds: state.config.rounds,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      // Античит: во время 'playing' НИКОГДА не раскрываем secretWord!
      secretWord: revealSecret && state.secretWord ? state.secretWord : null,
      firstSolverId: state.solveOrder[0] ?? null,
      myRows,
      keyboardStates,
      mySolved: myProg?.solved ?? false,
      myFailed: myProg?.failed ?? false,
      myAttemptsLeft: Math.max(0, MAX_ATTEMPTS - myRows.length),
      boards,
      roundResults: state.phase === 'round_end' || state.phase === 'finished' ? [...state.lastRoundResults] : [],
      leaderboard,
      podium: state.phase === 'finished' ? leaderboard : null,
    };
  },
};
