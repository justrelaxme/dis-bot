import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import {
  QUIZ_QUESTIONS,
  type QuizPackId,
  type QuizQuestion,
} from './data-trivia.js';

export type QuizPhase = 'lobby' | 'question' | 'reveal' | 'finished';

export type QuizOptionIndex = 0 | 1 | 2 | 3;

export interface QuizConfig {
  pack: QuizPackId;
  rounds: 7 | 10 | 15;
  questionSeconds: 15 | 20 | 25;
}

export interface PreparedQuizQuestion {
  id: string;
  pack: Exclude<QuizPackId, 'all'>;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: QuizOptionIndex;
  fact: string;
}

export interface QuizSubmittedAnswer {
  optionIndex: QuizOptionIndex;
  answeredAtMs: number;
  answerTimeMs: number;
  remainingRatio: number;
}

export interface QuizPlayerStats {
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  totalAnswerMs: number;
  lastDelta: number;
}

export interface QuizRoundPlayerResult {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  optionIndex: QuizOptionIndex | null;
  correct: boolean;
  basePoints: number;
  streakMultiplier: number;
  finalMultiplier: number;
  delta: number;
  totalScore: number;
  streak: number;
  answerTimeMs: number | null;
}

export interface QuizLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  accuracyPct: number;
  avgAnswerMs: number | null;
  isWinner: boolean;
}

export interface QuizRevealData {
  correctIndex: QuizOptionIndex;
  fact: string;
  optionCounts: [number, number, number, number];
  playerResults: QuizRoundPlayerResult[];
}

export interface QuizState {
  phase: QuizPhase;
  config: QuizConfig;
  deck: PreparedQuizQuestion[];
  roundIndex: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  currentAnswers: Record<string, QuizSubmittedAnswer>;
  stats: Record<string, QuizPlayerStats>;
  lastReveal: QuizRevealData | null;
  usedQuestionIds: string[];
}

export interface QuizPublicQuestion {
  id: string;
  pack: Exclude<QuizPackId, 'all'>;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex?: QuizOptionIndex;
  fact?: string;
}

export interface QuizSanitizedState {
  phase: QuizPhase;
  config: QuizConfig;
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  isFinal: boolean;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  question: QuizPublicQuestion | null;
  answeredIds: string[];
  answeredCount: number;
  expectedCount: number;
  myAnswer: { optionIndex: QuizOptionIndex; answerTimeMs: number } | null;
  reveal: QuizRevealData | null;
  leaderboard: QuizLeaderboardEntry[];
  podium: QuizLeaderboardEntry[] | null;
  packCounts: Record<QuizPackId, number>;
}

const VALID_PACKS: readonly QuizPackId[] = ['all', 'gamer', 'culture', 'science', 'world'];
const VALID_ROUNDS: readonly (7 | 10 | 15)[] = [7, 10, 15];
const VALID_QUESTION_SECONDS: readonly (15 | 20 | 25)[] = [15, 20, 25];
const REVEAL_DURATION_MS = 8_000;

const PACK_LABELS: Record<QuizPackId, string> = {
  all: 'Микс (все темы)',
  gamer: 'Геймерский',
  culture: 'Кино и культура',
  science: 'Наука и IT',
  world: 'Вокруг света',
};

const PACK_COUNTS: Record<QuizPackId, number> = {
  all: QUIZ_QUESTIONS.length,
  gamer: QUIZ_QUESTIONS.filter((q) => q.pack === 'gamer').length,
  culture: QUIZ_QUESTIONS.filter((q) => q.pack === 'culture').length,
  science: QUIZ_QUESTIONS.filter((q) => q.pack === 'science').length,
  world: QUIZ_QUESTIONS.filter((q) => q.pack === 'world').length,
};

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function emptyStats(): QuizPlayerStats {
  return {
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    answeredCount: 0,
    totalAnswerMs: 0,
    lastDelta: 0,
  };
}

function ensurePlayerStats(state: QuizState, playerId: string): QuizPlayerStats {
  let entry = state.stats[playerId];
  if (!entry) {
    entry = emptyStats();
    state.stats[playerId] = entry;
  }
  return entry;
}

function computeStreakMultiplier(streak: number): number {
  if (streak >= 5) return 2.0;
  if (streak >= 3) return 1.5;
  if (streak >= 2) return 1.2;
  return 1.0;
}

function prepareQuestion(q: QuizQuestion): PreparedQuizQuestion {
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffleArray(indexed);
  const newCorrectIdx = shuffled.findIndex((item) => item.isCorrect);
  const options: [string, string, string, string] = [
    shuffled[0]!.text,
    shuffled[1]!.text,
    shuffled[2]!.text,
    shuffled[3]!.text,
  ];
  const correctIndex = (newCorrectIdx >= 0 && newCorrectIdx <= 3 ? newCorrectIdx : 0) as QuizOptionIndex;
  return {
    id: q.id,
    pack: q.pack,
    category: q.category,
    question: q.question,
    options,
    correctIndex,
    fact: q.fact,
  };
}

function buildDeck(state: QuizState): PreparedQuizQuestion[] {
  const pool =
    state.config.pack === 'all'
      ? [...QUIZ_QUESTIONS]
      : QUIZ_QUESTIONS.filter((q) => q.pack === state.config.pack);

  const usedSet = new Set(state.usedQuestionIds);
  const fresh = shuffleArray(pool.filter((q) => !usedSet.has(q.id)));
  const recycled = shuffleArray(pool.filter((q) => usedSet.has(q.id)));

  const targetCount = Math.min(state.config.rounds, pool.length);
  const selected = [...fresh, ...recycled].slice(0, targetCount);

  if (fresh.length < targetCount) {
    const poolIds = new Set(pool.map((q) => q.id));
    state.usedQuestionIds = state.usedQuestionIds.filter((id) => !poolIds.has(id));
  }
  for (const q of selected) {
    if (!state.usedQuestionIds.includes(q.id)) {
      state.usedQuestionIds.push(q.id);
    }
  }

  return selected.map(prepareQuestion);
}

function isFinalRound(state: QuizState): boolean {
  return state.deck.length > 0 && state.roundIndex === state.deck.length - 1;
}

function buildLeaderboard(
  state: QuizState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): QuizLeaderboardEntry[] {
  const totalQuestions =
    state.phase === 'finished'
      ? state.deck.length
      : state.phase === 'reveal'
        ? state.roundIndex + 1
        : state.phase === 'question'
          ? state.roundIndex
          : 0;

  const entries: QuizLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    const avgAnswerMs =
      st.answeredCount > 0 ? Math.round(st.totalAnswerMs / st.answeredCount) : null;
    const accuracyPct =
      totalQuestions > 0 ? Math.round((st.correctCount / totalQuestions) * 100) : 0;
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      streak: st.streak,
      bestStreak: st.bestStreak,
      correctCount: st.correctCount,
      answeredCount: st.answeredCount,
      totalQuestions,
      accuracyPct,
      avgAnswerMs,
      isWinner: false,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    const avgA = a.avgAnswerMs ?? Number.MAX_SAFE_INTEGER;
    const avgB = b.avgAnswerMs ?? Number.MAX_SAFE_INTEGER;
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

function startQuestionPhase(
  state: QuizState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'question';
  state.currentAnswers = {};
  state.lastReveal = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.questionSeconds * 1_000;

  for (const st of Object.values(state.stats)) {
    st.lastDelta = 0;
  }

  if (isFinalRound(state)) {
    pushSystemChat('⚡ ФИНАЛ ×2! Последний вопрос даёт двойные очки!');
  }
}

function startNewMatch(
  state: QuizState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.deck = buildDeck(state);
  state.roundIndex = 0;
  state.currentAnswers = {};
  state.lastReveal = null;
  state.stats = {};
  for (const p of players) {
    state.stats[p.playerId] = emptyStats();
  }

  pushSystemChat(
    `⚡ Квиз-Баттл начался! Пак: «${PACK_LABELS[state.config.pack]}», вопросов: ${state.deck.length}.`,
  );
  startQuestionPhase(state, nowMs, pushSystemChat);
}

function haveAllActiveAnswered(state: QuizState, players: readonly PartyPlayer[]): boolean {
  const active = getActivePlayers(players);
  if (active.length === 0) return false;
  return active.every((p) => Object.prototype.hasOwnProperty.call(state.currentAnswers, p.playerId));
}

function resolveCurrentQuestion(
  state: QuizState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'question') return;
  const currentQ = state.deck[state.roundIndex];
  if (!currentQ) {
    state.phase = 'finished';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    return;
  }

  const finalMult = isFinalRound(state) ? 2 : 1;
  const optionCounts: [number, number, number, number] = [0, 0, 0, 0];
  const playerResults: QuizRoundPlayerResult[] = [];
  let correctPlayers = 0;

  for (const p of players) {
    const st = ensurePlayerStats(state, p.playerId);
    const ans = state.currentAnswers[p.playerId];
    if (ans) {
      optionCounts[ans.optionIndex] += 1;
      st.answeredCount += 1;
      st.totalAnswerMs += ans.answerTimeMs;
    }

    const isCorrect = ans !== undefined && ans.optionIndex === currentQ.correctIndex;
    let basePoints = 0;
    let streakMult = 1.0;
    let delta = 0;

    if (isCorrect) {
      correctPlayers += 1;
      st.correctCount += 1;
      st.streak += 1;
      if (st.streak > st.bestStreak) {
        st.bestStreak = st.streak;
      }
      basePoints = 500 + Math.round(500 * ans.remainingRatio);
      streakMult = computeStreakMultiplier(st.streak);
      delta = Math.round(basePoints * streakMult * finalMult);
      st.score += delta;
    } else {
      st.streak = 0;
    }

    st.lastDelta = delta;

    playerResults.push({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      optionIndex: ans ? ans.optionIndex : null,
      correct: isCorrect,
      basePoints,
      streakMultiplier: streakMult,
      finalMultiplier: finalMult,
      delta,
      totalScore: st.score,
      streak: st.streak,
      answerTimeMs: ans ? ans.answerTimeMs : null,
    });
  }

  playerResults.sort((a, b) => {
    if (b.delta !== a.delta) return b.delta - a.delta;
    return b.totalScore - a.totalScore;
  });

  state.lastReveal = {
    correctIndex: currentQ.correctIndex,
    fact: currentQ.fact,
    optionCounts,
    playerResults,
  };
  state.phase = 'reveal';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + REVEAL_DURATION_MS;

  const correctText = currentQ.options[currentQ.correctIndex];
  pushSystemChat(
    `✅ Правильный ответ: «${correctText}» (верно: ${correctPlayers}/${players.length}).`,
  );
}

function advanceAfterReveal(
  state: QuizState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'reveal') return;
  if (state.roundIndex + 1 < state.deck.length) {
    state.roundIndex += 1;
    startQuestionPhase(state, nowMs, pushSystemChat);
    return;
  }

  state.phase = 'finished';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const podium = buildLeaderboard(state, players, true);
  const winners = podium.filter((entry) => entry.isWinner);
  if (winners.length === 1) {
    const w = winners[0]!;
    pushSystemChat(`🏆 Квиз завершён! Победитель: ${w.avatar} ${w.name} (${w.score} очков, точность ${w.accuracyPct}%).`);
  } else if (winners.length > 1) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Квиз завершён! Ничья на 1-м месте: ${names} (${winners[0]!.score} очков).`);
  } else {
    pushSystemChat('🏁 Квиз-Баттл завершён!');
  }
}

function resetToLobby(state: QuizState): void {
  state.phase = 'lobby';
  state.deck = [];
  state.roundIndex = 0;
  state.phaseStartedAtMs = null;
  state.phaseEndsAtMs = null;
  state.currentAnswers = {};
  state.stats = {};
  state.lastReveal = null;
}

export const quizEngine: PartyGameEngine<QuizState> = {
  gameId: 'quiz',

  createInitialState(): QuizState {
    return {
      phase: 'lobby',
      config: {
        pack: 'all',
        rounds: 10,
        questionSeconds: 20,
      },
      deck: [],
      roundIndex: 0,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      currentAnswers: {},
      stats: {},
      lastReveal: null,
      usedQuestionIds: [],
    };
  },

  onPlayersChanged(state, players): void {
    if (state.phase === 'lobby') return;
    for (const p of players) {
      ensurePlayerStats(state, p.playerId);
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

        if (payload['pack'] !== undefined) {
          const pack = payload['pack'];
          if (typeof pack !== 'string' || !(VALID_PACKS as readonly string[]).includes(pack)) {
            return { ok: false, error: 'Некорректный тематический пак.' };
          }
          state.config.pack = pack as QuizPackId;
        }

        if (payload['rounds'] !== undefined) {
          const rounds = Number(payload['rounds']);
          if (!(VALID_ROUNDS as readonly number[]).includes(rounds)) {
            return { ok: false, error: 'Количество вопросов должно быть 7, 10 или 15.' };
          }
          state.config.rounds = rounds as 7 | 10 | 15;
        }

        if (payload['questionSeconds'] !== undefined) {
          const secs = Number(payload['questionSeconds']);
          if (!(VALID_QUESTION_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Таймер вопроса должен быть 15, 20 или 25 секунд.' };
          }
          state.config.questionSeconds = secs as 15 | 20 | 25;
        }

        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Запустить квиз может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Квиз уже запущен.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для старта.' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'answer': {
        if (state.phase !== 'question') {
          return { ok: false, error: 'Сейчас нельзя отвечать на вопрос.' };
        }
        const rawIdx = payload['optionIndex'];
        if (typeof rawIdx !== 'number' || !Number.isInteger(rawIdx) || rawIdx < 0 || rawIdx > 3) {
          return { ok: false, error: 'Выберите вариант ответа от 0 до 3.' };
        }
        if (Object.prototype.hasOwnProperty.call(state.currentAnswers, playerId)) {
          return { ok: false, error: 'Ты уже ответил на этот вопрос!' };
        }

        ensurePlayerStats(state, playerId);

        const startedAt = state.phaseStartedAtMs ?? nowMs;
        const endsAt = state.phaseEndsAtMs ?? startedAt + state.config.questionSeconds * 1_000;
        const durationMs = Math.max(1, endsAt - startedAt);
        const answerTimeMs = Math.max(0, Math.min(durationMs, nowMs - startedAt));
        const remainingMs = Math.max(0, endsAt - nowMs);
        const remainingRatio = Math.min(1, Math.max(0, remainingMs / durationMs));

        state.currentAnswers[playerId] = {
          optionIndex: rawIdx as QuizOptionIndex,
          answeredAtMs: nowMs,
          answerTimeMs,
          remainingRatio,
        };

        if (haveAllActiveAnswered(state, players)) {
          resolveCurrentQuestion(state, players, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Переключить вопрос может только хост комнаты.', status: 403 };
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Переход возможен только на экране разбора ответа.' };
        }
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Начать реванш может только хост комнаты.', status: 403 };
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после окончания игры.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для реванша.' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        if (state.phase === 'lobby') {
          return { ok: true };
        }
        resetToLobby(state);
        pushSystemChat('🔄 Комната возвращена в лобби Квиз-Баттла.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие квиза: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'question') {
      const timedOut = state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs;
      if (timedOut || haveAllActiveAnswered(state, players)) {
        resolveCurrentQuestion(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'reveal') {
      if (state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs) {
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): QuizSanitizedState {
    const currentQ =
      state.phase === 'question' || state.phase === 'reveal'
        ? state.deck[state.roundIndex] ?? null
        : null;

    let publicQuestion: QuizPublicQuestion | null = null;
    if (currentQ) {
      if (state.phase === 'question') {
        // Античит: во время вопроса НИКОГДА не отдаём correctIndex и fact.
        publicQuestion = {
          id: currentQ.id,
          pack: currentQ.pack,
          category: currentQ.category,
          question: currentQ.question,
          options: [...currentQ.options],
        };
      } else if (state.phase === 'reveal') {
        publicQuestion = {
          id: currentQ.id,
          pack: currentQ.pack,
          category: currentQ.category,
          question: currentQ.question,
          options: [...currentQ.options],
          correctIndex: currentQ.correctIndex,
          fact: currentQ.fact,
        };
      }
    }

    const answeredIds =
      state.phase === 'question' || state.phase === 'reveal'
        ? Object.keys(state.currentAnswers)
        : [];

    const viewerAnswer =
      playerId && (state.phase === 'question' || state.phase === 'reveal')
        ? state.currentAnswers[playerId] ?? null
        : null;

    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');
    const expectedCount = getActivePlayers(players).length;

    return {
      phase: state.phase,
      config: { ...state.config },
      roundIndex: state.roundIndex,
      roundNumber: state.phase === 'lobby' ? 0 : state.roundIndex + 1,
      totalRounds:
        state.phase === 'lobby'
          ? Math.min(state.config.rounds, PACK_COUNTS[state.config.pack])
          : state.deck.length,
      isFinal: state.phase === 'question' || state.phase === 'reveal' ? isFinalRound(state) : false,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      question: publicQuestion,
      answeredIds,
      answeredCount: answeredIds.length,
      expectedCount,
      myAnswer: viewerAnswer
        ? {
            optionIndex: viewerAnswer.optionIndex,
            answerTimeMs: viewerAnswer.answerTimeMs,
          }
        : null,
      reveal: state.phase === 'reveal' ? state.lastReveal : null,
      leaderboard,
      podium: state.phase === 'finished' ? leaderboard : null,
      packCounts: { ...PACK_COUNTS },
    };
  },
};
