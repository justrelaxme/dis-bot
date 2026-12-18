import { BUILTIN_SIGAME_PACKS } from './data-wave2.js';
import {
  editDistance,
  normalizeGuessText,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import {
  getServerSiqPack,
  listServerSiqPacks,
  type ParsedSiqPack,
  type SiqQuestion,
  type SiqRound,
} from './media-services.js';

export type SigamePhase =
  | 'lobby'
  | 'board'
  | 'cat_assign'
  | 'stake'
  | 'question'
  | 'answering'
  | 'reveal'
  | 'finished';

export type SigameBuzzSeconds = 15 | 20 | 25;
export type SigameAnswerSeconds = 15 | 20;

export interface SigameConfig {
  packId: string;
  penalties: boolean;
  buzzSeconds: SigameBuzzSeconds;
  answerSeconds: SigameAnswerSeconds;
}

export interface SigamePackSummary {
  id: string;
  title: string;
  author: string;
  rounds: number;
  questionCount: number;
  builtin: boolean;
  tags: string[];
  source: 'builtin' | 'siq' | 'music';
  category?: string;
}

export interface SigameActiveCell {
  roundIndex: number;
  themeIdx: number;
  qIdx: number;
  themeName: string;
  question: SiqQuestion;
}

export interface SigameAttempt {
  playerId: string;
  playerName: string;
  avatar: string;
  color: string;
  text: string;
  correct: boolean;
  delta: number;
  penaltyApplied: number;
  timedOut: boolean;
  appealed: boolean;
}

export interface SigameAppealState {
  targetPlayerId: string;
  targetPlayerName: string;
  answerText: string;
  penaltyApplied: number;
  voterIds: string[];
  approved: boolean;
}

export interface SigamePlayerStats {
  correctCount: number;
  wrongCount: number;
  buzzCount: number;
  lastDelta: number;
}

export interface SigameLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  correctCount: number;
  wrongCount: number;
  buzzCount: number;
  isWinner: boolean;
}

export interface SigameBoardCellPublic {
  qIdx: number;
  price: number;
  type: SiqQuestion['type'];
  used: boolean;
}

export interface SigameBoardThemePublic {
  themeIdx: number;
  name: string;
  cells: SigameBoardCellPublic[];
}

export interface SigamePublicQuestion {
  id: string;
  themeIdx: number;
  qIdx: number;
  themeName: string;
  price: number;
  effectivePrice: number;
  type: SiqQuestion['type'];
  prompt?: string;
  mediaType?: SiqQuestion['mediaType'];
  mediaUrl?: string | null;
  answers?: string[];
  primaryAnswer?: string;
  comment?: string;
}

export interface SigamePublicAppeal {
  eligible: boolean;
  targetPlayerId: string;
  targetPlayerName: string;
  answerText: string;
  voterIds: string[];
  otherVotesCount: number;
  requiredVotes: number;
  approved: boolean;
  canVote: boolean;
  hasVoted: boolean;
}

export interface SigameState {
  phase: SigamePhase;
  config: SigameConfig;
  packId: string;
  packTitle: string;
  packAuthor: string;
  rounds: SiqRound[];
  roundIndex: number;
  usedCells: Record<string, true>;
  activeCell: SigameActiveCell | null;
  effectivePrice: number;
  catTargetId: string | null;
  stakeAmount: number | null;
  chooserId: string | null;
  buzzedPlayerId: string | null;
  triedPlayerIds: string[];
  remainingBuzzMs: number;
  answeredCorrectlyById: string | null;
  lastAttempt: SigameAttempt | null;
  lastWrongAttempt: SigameAttempt | null;
  attempts: SigameAttempt[];
  appeal: SigameAppealState | null;
  scores: Record<string, number>;
  stats: Record<string, SigamePlayerStats>;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
}

export interface SigameSanitizedState {
  phase: SigamePhase;
  config: SigameConfig;
  availablePacks: SigamePackSummary[];
  packId: string;
  packTitle: string;
  packAuthor: string;
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  roundName: string;
  remainingQuestions: number;
  board: SigameBoardThemePublic[];
  currentQuestion: SigamePublicQuestion | null;
  stakeRange: { min: number; max: number } | null;
  catTargetId: string | null;
  buzzedPlayerId: string | null;
  triedPlayerIds: string[];
  lastAttempt: SigameAttempt | null;
  attempts: SigameAttempt[];
  appeal: SigamePublicAppeal | null;
  scores: Record<string, number>;
  leaderboard: SigameLeaderboardEntry[];
  podium: SigameLeaderboardEntry[] | null;
  chooserId: string | null;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  canBuzz: boolean;
  canAnswer: boolean;
}

const DEFAULT_PACK_ID = 'builtin-gamer';
const VALID_BUZZ_SECONDS: readonly SigameBuzzSeconds[] = [15, 20, 25];
const VALID_ANSWER_SECONDS: readonly SigameAnswerSeconds[] = [15, 20];
const CAT_ASSIGN_DURATION_MS = 20_000;
const STAKE_DURATION_MS = 20_000;
const REVEAL_DURATION_MS = 8_000;
const REOPEN_MIN_BUZZ_MS = 10_000;
const APPEAL_EXTEND_MS = 8_000;
const MIN_STAKE = 100;

function cellKey(roundIndex: number, themeIdx: number, qIdx: number): string {
  return `${roundIndex}:${themeIdx}:${qIdx}`;
}

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function findPlayer(players: readonly PartyPlayer[], playerId: string | null): PartyPlayer | null {
  if (!playerId) return null;
  return players.find((p) => p.playerId === playerId) ?? null;
}

function resolvePack(packId: string): ParsedSiqPack | null {
  const builtin = BUILTIN_SIGAME_PACKS.find((p) => p.id === packId);
  if (builtin) return builtin;
  return getServerSiqPack(packId);
}

function getAvailablePacks(): SigamePackSummary[] {
  const builtins: SigamePackSummary[] = BUILTIN_SIGAME_PACKS.map((p) => ({
    id: p.id,
    title: p.title,
    author: p.author,
    rounds: p.rounds.length,
    questionCount: p.questionCount,
    builtin: true,
    tags: p.tags ? [...p.tags] : [],
    source: 'builtin',
    ...(p.category ? { category: p.category } : {}),
  }));
  const uploaded: SigamePackSummary[] = listServerSiqPacks().map((p) => ({
    id: p.id,
    title: p.title,
    author: p.author,
    rounds: p.rounds,
    questionCount: p.questionCount,
    builtin: false,
    tags: [...p.tags],
    source: p.isAutoMusic ? 'music' : 'siq',
    ...(p.category ? { category: p.category } : {}),
  }));
  return [...builtins, ...uploaded];
}

function cloneRounds(rounds: readonly SiqRound[]): SiqRound[] {
  return rounds.map((r) => ({
    name: r.name,
    themes: r.themes.map((t) => ({
      name: t.name,
      questions: t.questions.map((q) => ({
        ...q,
        answers: [...q.answers],
      })),
    })),
  }));
}

function emptyStats(): SigamePlayerStats {
  return {
    correctCount: 0,
    wrongCount: 0,
    buzzCount: 0,
    lastDelta: 0,
  };
}

function ensurePlayerEntry(state: SigameState, playerId: string): SigamePlayerStats {
  if (state.scores[playerId] === undefined) {
    state.scores[playerId] = 0;
  }
  let st = state.stats[playerId];
  if (!st) {
    st = emptyStats();
    state.stats[playerId] = st;
  }
  return st;
}

function buildMediaUrl(packId: string, mediaKey: string | null): string | null {
  if (!mediaKey) return null;
  return `/api/games/sigame/media/${encodeURIComponent(packId)}/${encodeURIComponent(mediaKey)}`;
}

function resolveQuestionMediaUrl(packId: string, question: SiqQuestion): string | null {
  if (question.mediaUrl) return question.mediaUrl;
  return buildMediaUrl(packId, question.mediaKey);
}

function normalizeAnswerForCompare(raw: string): string {
  return normalizeGuessText(raw).replace(/\$/g, '').trim();
}

function isAnswerMatch(rawInput: string, validAnswers: readonly string[]): boolean {
  const guess = normalizeAnswerForCompare(rawInput);
  if (!guess) return false;
  const guessWords = guess.split(' ').filter(Boolean);

  for (const ans of validAnswers) {
    const target = normalizeAnswerForCompare(ans);
    if (!target) continue;
    if (guess === target) return true;

    // Числовые ответы проверяем строго по точному совпадению, чтобы «41» не засчиталось как «40».
    if (/^\d+$/.test(target)) {
      if (guess === target) return true;
      continue;
    }

    if (target.length >= 5) {
      if (editDistance(guess, target, 2) <= 2) return true;
    } else if (target.length >= 3) {
      if (editDistance(guess, target, 1) <= 1) return true;
    }

    // Если игрок вписал короткую фразу (не более +2 лишних слов), содержащую точный ответ целиком.
    const targetWords = target.split(' ').filter(Boolean);
    if (
      target.length >= 4 &&
      guess.length > target.length &&
      guessWords.length <= targetWords.length + 2
    ) {
      if (` ${guess} `.includes(` ${target} `)) return true;
    }
  }
  return false;
}

function computeStakeRange(state: SigameState): { min: number; max: number } {
  const price = state.activeCell?.question.price ?? MIN_STAKE;
  const chooserScore = state.chooserId ? (state.scores[state.chooserId] ?? 0) : 0;
  const min = Math.min(MIN_STAKE, price);
  const max = Math.max(price, chooserScore, min);
  return { min, max };
}

function countRemainingInRound(state: SigameState, roundIndex: number): number {
  const round = state.rounds[roundIndex];
  if (!round) return 0;
  let remaining = 0;
  for (let tIdx = 0; tIdx < round.themes.length; tIdx++) {
    const theme = round.themes[tIdx]!;
    for (let qIdx = 0; qIdx < theme.questions.length; qIdx++) {
      if (!state.usedCells[cellKey(roundIndex, tIdx, qIdx)]) {
        remaining += 1;
      }
    }
  }
  return remaining;
}

function buildLeaderboard(
  state: SigameState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): SigameLeaderboardEntry[] {
  const entries: SigameLeaderboardEntry[] = players.map((p) => {
    const score = state.scores[p.playerId] ?? 0;
    const st = state.stats[p.playerId] ?? emptyStats();
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score,
      delta: st.lastDelta,
      correctCount: st.correctCount,
      wrongCount: st.wrongCount,
      buzzCount: st.buzzCount,
      isWinner: false,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.wrongCount - b.wrongCount;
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

function clearRoundDeltas(state: SigameState): void {
  for (const st of Object.values(state.stats)) {
    st.lastDelta = 0;
  }
}

function enterQuestionPhase(
  state: SigameState,
  nowMs: number,
  durationMs: number,
): void {
  state.phase = 'question';
  state.buzzedPlayerId = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + durationMs;
}

function enterAnsweringPhase(
  state: SigameState,
  playerId: string,
  nowMs: number,
): void {
  state.phase = 'answering';
  state.buzzedPlayerId = playerId;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.answerSeconds * 1_000;
}

function enterRevealPhase(
  state: SigameState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'reveal';
  state.buzzedPlayerId = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + REVEAL_DURATION_MS;

  if (
    state.answeredCorrectlyById === null &&
    state.lastWrongAttempt !== null &&
    !state.lastWrongAttempt.timedOut &&
    state.lastWrongAttempt.text.length > 0
  ) {
    state.appeal = {
      targetPlayerId: state.lastWrongAttempt.playerId,
      targetPlayerName: state.lastWrongAttempt.playerName,
      answerText: state.lastWrongAttempt.text,
      penaltyApplied: state.lastWrongAttempt.penaltyApplied,
      voterIds: [],
      approved: false,
    };
  } else {
    state.appeal = null;
  }

  const primaryAnswer = state.activeCell?.question.answers[0] ?? '—';
  if (state.answeredCorrectlyById === null) {
    pushSystemChat(`💡 Правильный ответ: «${primaryAnswer}».`);
  }
}

function advanceAfterReveal(
  state: SigameState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'reveal') return;

  state.activeCell = null;
  state.catTargetId = null;
  state.stakeAmount = null;
  state.buzzedPlayerId = null;
  state.triedPlayerIds = [];
  state.answeredCorrectlyById = null;
  state.lastAttempt = null;
  state.lastWrongAttempt = null;
  state.attempts = [];
  state.appeal = null;

  if (!findPlayer(players, state.chooserId)) {
    state.chooserId = players[0]?.playerId ?? null;
  }

  if (countRemainingInRound(state, state.roundIndex) > 0) {
    state.phase = 'board';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    return;
  }

  // Переход к следующему непустому раунду, если он есть.
  let nextIdx = state.roundIndex + 1;
  while (nextIdx < state.rounds.length && countRemainingInRound(state, nextIdx) === 0) {
    nextIdx += 1;
  }

  if (nextIdx < state.rounds.length) {
    state.roundIndex = nextIdx;
    state.phase = 'board';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    const r = state.rounds[nextIdx]!;
    pushSystemChat(`🎯 Новый раунд: «${r.name}»!`);
    return;
  }

  state.phase = 'finished';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;
  const podium = buildLeaderboard(state, players, true);
  const winners = podium.filter((e) => e.isWinner);
  if (winners.length === 1) {
    const w = winners[0]!;
    pushSystemChat(`🏆 Своя Игра завершена! Победитель: ${w.avatar} ${w.name} (${w.score} очков).`);
  } else if (winners.length > 1) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Своя Игра завершена! Ничья: ${names} (${winners[0]!.score} очков).`);
  } else {
    pushSystemChat('🏁 Своя Игра завершена!');
  }
}

function handleWrongAnswer(
  state: SigameState,
  playerId: string,
  text: string,
  timedOut: boolean,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const player = findPlayer(players, playerId);
  const st = ensurePlayerEntry(state, playerId);
  const penalty = state.config.penalties ? state.effectivePrice : 0;
  state.scores[playerId] = (state.scores[playerId] ?? 0) - penalty;
  st.wrongCount += 1;
  st.lastDelta = -penalty;

  if (!state.triedPlayerIds.includes(playerId)) {
    state.triedPlayerIds.push(playerId);
  }

  const attempt: SigameAttempt = {
    playerId,
    playerName: player?.name ?? 'Игрок',
    avatar: player?.avatar ?? '🎯',
    color: player?.color ?? '#60a5fa',
    text,
    correct: false,
    delta: -penalty,
    penaltyApplied: penalty,
    timedOut,
    appealed: false,
  };
  state.lastAttempt = attempt;
  if (!timedOut) {
    state.lastWrongAttempt = attempt;
  }
  state.attempts.push(attempt);
  state.buzzedPlayerId = null;

  if (timedOut) {
    pushSystemChat(
      `⏰ ${attempt.avatar} ${attempt.playerName} не успел ответить${penalty > 0 ? ` (−${penalty})` : ''}.`,
    );
  } else {
    pushSystemChat(
      `❌ ${attempt.avatar} ${attempt.playerName} ответил «${text}» — неверно${penalty > 0 ? ` (−${penalty})` : ''}.`,
    );
  }

  const qType = state.activeCell?.question.type ?? 'standard';
  if (qType === 'standard') {
    const active = getActivePlayers(players);
    const remaining = active.filter((p) => !state.triedPlayerIds.includes(p.playerId));
    if (remaining.length > 0) {
      const reopenMs = Math.max(
        state.remainingBuzzMs,
        Math.min(state.config.buzzSeconds * 1_000, REOPEN_MIN_BUZZ_MS),
      );
      enterQuestionPhase(state, nowMs, reopenMs);
      pushSystemChat('🔔 Вопрос снова открыт! Остальные игроки могут нажать кнопку.');
      return;
    }
  }

  enterRevealPhase(state, nowMs, pushSystemChat);
}

function getAppealVoteRequirements(
  targetPlayerId: string,
  players: readonly PartyPlayer[],
): { otherActiveIds: string[]; requiredOtherVotes: number; isSolo: boolean } {
  const totalOthers = players.filter((p) => p.playerId !== targetPlayerId);
  if (totalOthers.length === 0) {
    return { otherActiveIds: [], requiredOtherVotes: 0, isSolo: true };
  }
  const active = getActivePlayers(players);
  const otherActiveIds = active
    .filter((p) => p.playerId !== targetPlayerId)
    .map((p) => p.playerId);
  const voterIds = otherActiveIds.length > 0 ? otherActiveIds : totalOthers.map((p) => p.playerId);
  return {
    otherActiveIds: voterIds,
    requiredOtherVotes: Math.max(1, Math.ceil(voterIds.length / 2)),
    isSolo: false,
  };
}

function startNewMatch(
  state: SigameState,
  pack: ParsedSiqPack,
  players: readonly PartyPlayer[],
  hostId: string | null,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.packId = pack.id;
  state.packTitle = pack.title;
  state.packAuthor = pack.author;
  state.rounds = cloneRounds(pack.rounds);
  state.roundIndex = 0;
  state.usedCells = {};
  state.activeCell = null;
  state.effectivePrice = 0;
  state.catTargetId = null;
  state.stakeAmount = null;
  state.buzzedPlayerId = null;
  state.triedPlayerIds = [];
  state.remainingBuzzMs = state.config.buzzSeconds * 1_000;
  state.answeredCorrectlyById = null;
  state.lastAttempt = null;
  state.lastWrongAttempt = null;
  state.attempts = [];
  state.appeal = null;
  state.scores = {};
  state.stats = {};
  for (const p of players) {
    state.scores[p.playerId] = 0;
    state.stats[p.playerId] = emptyStats();
  }
  state.chooserId = hostId && findPlayer(players, hostId) ? hostId : (players[0]?.playerId ?? null);
  state.phase = 'board';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  pushSystemChat(`🎯 Своя Игра началась! Пак: «${pack.title}» (${pack.questionCount} вопросов).`);
}

function resetToLobby(state: SigameState): void {
  state.phase = 'lobby';
  state.rounds = [];
  state.roundIndex = 0;
  state.usedCells = {};
  state.activeCell = null;
  state.effectivePrice = 0;
  state.catTargetId = null;
  state.stakeAmount = null;
  state.chooserId = null;
  state.buzzedPlayerId = null;
  state.triedPlayerIds = [];
  state.remainingBuzzMs = state.config.buzzSeconds * 1_000;
  state.answeredCorrectlyById = null;
  state.lastAttempt = null;
  state.lastWrongAttempt = null;
  state.attempts = [];
  state.appeal = null;
  state.scores = {};
  state.stats = {};
  state.phaseStartedAtMs = null;
  state.phaseEndsAtMs = null;
}

export const sigameEngine: PartyGameEngine<SigameState> = {
  gameId: 'sigame',

  createInitialState(): SigameState {
    const defaultPack = BUILTIN_SIGAME_PACKS[0]!;
    return {
      phase: 'lobby',
      config: {
        packId: DEFAULT_PACK_ID,
        penalties: true,
        buzzSeconds: 20,
        answerSeconds: 15,
      },
      packId: defaultPack.id,
      packTitle: defaultPack.title,
      packAuthor: defaultPack.author,
      rounds: [],
      roundIndex: 0,
      usedCells: {},
      activeCell: null,
      effectivePrice: 0,
      catTargetId: null,
      stakeAmount: null,
      chooserId: null,
      buzzedPlayerId: null,
      triedPlayerIds: [],
      remainingBuzzMs: 20_000,
      answeredCorrectlyById: null,
      lastAttempt: null,
      lastWrongAttempt: null,
      attempts: [],
      appeal: null,
      scores: {},
      stats: {},
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
    };
  },

  onPlayersChanged(state, players, hostId): void {
    if (state.phase === 'lobby') return;
    for (const p of players) {
      ensurePlayerEntry(state, p.playerId);
    }
    if (!findPlayer(players, state.chooserId)) {
      state.chooserId = hostId && findPlayer(players, hostId) ? hostId : (players[0]?.playerId ?? null);
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, hostId, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'select_pack':
      case 'set_pack': {
        if (!isHost) return { ok: false, error: 'Выбирать пак может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Сменить пак можно только в лобби.' };
        }
        const rawPackId = payload['packId'];
        if (typeof rawPackId !== 'string' || !rawPackId.trim()) {
          return { ok: false, error: 'Укажите идентификатор пака.' };
        }
        const pack = resolvePack(rawPackId.trim());
        if (!pack) {
          return { ok: false, error: 'Пак не найден на сервере.' };
        }
        state.config.packId = pack.id;
        state.packId = pack.id;
        state.packTitle = pack.title;
        state.packAuthor = pack.author;
        pushSystemChat(`📦 Выбран пак: «${pack.title}» (${pack.questionCount} вопр.).`);
        return { ok: true };
      }

      case 'config': {
        if (!isHost) return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки можно менять только в лобби.' };
        }

        if (payload['packId'] !== undefined) {
          const rawPackId = payload['packId'];
          if (typeof rawPackId !== 'string' || !rawPackId.trim()) {
            return { ok: false, error: 'Некорректный идентификатор пака.' };
          }
          const pack = resolvePack(rawPackId.trim());
          if (!pack) {
            return { ok: false, error: 'Пак не найден на сервере.' };
          }
          state.config.packId = pack.id;
          state.packId = pack.id;
          state.packTitle = pack.title;
          state.packAuthor = pack.author;
        }

        if (payload['penalties'] !== undefined) {
          if (typeof payload['penalties'] !== 'boolean') {
            return { ok: false, error: 'Параметр штрафов должен быть булевым.' };
          }
          state.config.penalties = payload['penalties'];
        }

        if (payload['buzzSeconds'] !== undefined) {
          const secs = Number(payload['buzzSeconds']);
          if (!(VALID_BUZZ_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Время на нажатие кнопки: 15, 20 или 25 секунд.' };
          }
          state.config.buzzSeconds = secs as SigameBuzzSeconds;
        }

        if (payload['answerSeconds'] !== undefined) {
          const secs = Number(payload['answerSeconds']);
          if (!(VALID_ANSWER_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Время на ввод ответа: 15 или 20 секунд.' };
          }
          state.config.answerSeconds = secs as SigameAnswerSeconds;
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
        const pack = resolvePack(state.config.packId) ?? BUILTIN_SIGAME_PACKS[0]!;
        state.config.packId = pack.id;
        startNewMatch(state, pack, players, hostId, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'pick_cell': {
        if (state.phase !== 'board') {
          return { ok: false, error: 'Сейчас нельзя выбирать ячейку на табло.' };
        }
        if (playerId !== state.chooserId && !isHost) {
          return { ok: false, error: 'Выбирать вопрос может текущий ведущий хода (или хост).' , status: 403 };
        }
        const themeIdx = payload['themeIdx'];
        const qIdx = payload['qIdx'];
        if (
          typeof themeIdx !== 'number' ||
          !Number.isInteger(themeIdx) ||
          typeof qIdx !== 'number' ||
          !Number.isInteger(qIdx)
        ) {
          return { ok: false, error: 'Некорректные координаты ячейки.' };
        }

        const round = state.rounds[state.roundIndex];
        const theme = round?.themes[themeIdx];
        const question = theme?.questions[qIdx];
        if (!round || !theme || !question) {
          return { ok: false, error: 'Выбранная ячейка не существует.' };
        }

        const key = cellKey(state.roundIndex, themeIdx, qIdx);
        if (state.usedCells[key]) {
          return { ok: false, error: 'Этот вопрос уже был разыгран.' };
        }

        state.usedCells[key] = true;
        clearRoundDeltas(state);
        state.activeCell = {
          roundIndex: state.roundIndex,
          themeIdx,
          qIdx,
          themeName: theme.name,
          question,
        };
        state.effectivePrice = question.price;
        state.catTargetId = null;
        state.stakeAmount = null;
        state.buzzedPlayerId = null;
        state.triedPlayerIds = [];
        state.remainingBuzzMs = state.config.buzzSeconds * 1_000;
        state.answeredCorrectlyById = null;
        state.lastAttempt = null;
        state.lastWrongAttempt = null;
        state.attempts = [];
        state.appeal = null;

        const picker = findPlayer(players, playerId);
        const chooser = findPlayer(players, state.chooserId) ?? picker;
        if (!state.chooserId && picker) {
          state.chooserId = picker.playerId;
        }

        if (question.type === 'cat') {
          state.phase = 'cat_assign';
          state.phaseStartedAtMs = nowMs;
          state.phaseEndsAtMs = nowMs + CAT_ASSIGN_DURATION_MS;
          pushSystemChat(
            `🐱 Кот в мешке! Тема «${theme.name}» за ${question.price}. ${chooser?.name ?? 'Игрок'} выбирает, кому отдать вопрос!`,
          );
          return { ok: true };
        }

        if (question.type === 'stake') {
          const range = computeStakeRange(state);
          state.phase = 'stake';
          state.phaseStartedAtMs = nowMs;
          state.phaseEndsAtMs = nowMs + STAKE_DURATION_MS;
          pushSystemChat(
            `💰 Вопрос со ставкой! Тема «${theme.name}». ${chooser?.name ?? 'Игрок'} делает ставку от ${range.min} до ${range.max}.`,
          );
          return { ok: true };
        }

        enterQuestionPhase(state, nowMs, state.config.buzzSeconds * 1_000);
        pushSystemChat(`🎯 ${theme.name} — ${question.price}! Жмите кнопку, чтобы ответить.`);
        return { ok: true };
      }

      case 'assign_cat': {
        if (state.phase !== 'cat_assign') {
          return { ok: false, error: 'Сейчас не фаза выбора Кота в мешке.' };
        }
        if (playerId !== state.chooserId && !isHost) {
          return { ok: false, error: 'Передать Кота в мешке может только выбирающий игрок (или хост).', status: 403 };
        }
        const rawTarget = payload['targetId'];
        if (typeof rawTarget !== 'string' || !rawTarget.trim()) {
          return { ok: false, error: 'Выберите игрока для Кота в мешке.' };
        }
        const target = findPlayer(players, rawTarget.trim());
        if (!target) {
          return { ok: false, error: 'Выбранный игрок не найден в комнате.' };
        }

        state.catTargetId = target.playerId;
        ensurePlayerEntry(state, target.playerId).buzzCount += 1;
        enterAnsweringPhase(state, target.playerId, nowMs);
        pushSystemChat(`🐱 Кот в мешке достаётся ${target.avatar} ${target.name}! Отвечает за ${state.effectivePrice}.`);
        return { ok: true };
      }

      case 'place_stake': {
        if (state.phase !== 'stake') {
          return { ok: false, error: 'Сейчас не фаза ставки.' };
        }
        if (playerId !== state.chooserId && !isHost) {
          return { ok: false, error: 'Сделать ставку может только выбирающий игрок (или хост).', status: 403 };
        }
        const range = computeStakeRange(state);
        const answererId = state.chooserId && findPlayer(players, state.chooserId)
          ? state.chooserId
          : playerId;
        const isHostOverrideForOther = isHost && answererId !== playerId;

        let stakeAmount: number;
        if (isHostOverrideForOther) {
          const nominal = state.activeCell?.question.price ?? range.min;
          stakeAmount = Math.min(range.max, Math.max(range.min, nominal));
        } else {
          const rawAmount = Number(payload['amount']);
          if (!Number.isFinite(rawAmount) || !Number.isInteger(rawAmount)) {
            return { ok: false, error: 'Ставка должна быть целым числом.' };
          }
          if (rawAmount < range.min || rawAmount > range.max) {
            return { ok: false, error: `Ставка должна быть от ${range.min} до ${range.max}.` };
          }
          stakeAmount = rawAmount;
        }

        state.stakeAmount = stakeAmount;
        state.effectivePrice = stakeAmount;
        ensurePlayerEntry(state, answererId).buzzCount += 1;
        enterAnsweringPhase(state, answererId, nowMs);
        const answerer = findPlayer(players, answererId);
        pushSystemChat(`💰 ${answerer?.avatar ?? ''} ${answerer?.name ?? 'Игрок'} ставит ${stakeAmount} и отвечает на вопрос!`);
        return { ok: true };
      }

      case 'buzz': {
        if (state.phase !== 'question') {
          return { ok: false, error: 'Сейчас нельзя нажать кнопку.' };
        }
        if (state.triedPlayerIds.includes(playerId)) {
          return { ok: false, error: 'Ты уже пробовал ответить на этот вопрос!' };
        }
        state.remainingBuzzMs = Math.max(0, (state.phaseEndsAtMs ?? nowMs) - nowMs);
        ensurePlayerEntry(state, playerId).buzzCount += 1;
        enterAnsweringPhase(state, playerId, nowMs);
        const p = findPlayer(players, playerId);
        pushSystemChat(`🔔 ${p?.avatar ?? ''} ${p?.name ?? 'Игрок'} нажал кнопку!`);
        return { ok: true };
      }

      case 'submit_answer': {
        if (state.phase !== 'answering') {
          return { ok: false, error: 'Сейчас не фаза ввода ответа.' };
        }
        if (state.buzzedPlayerId !== playerId) {
          return { ok: false, error: 'Сейчас отвечает другой игрок.', status: 403 };
        }
        const rawText = payload['text'];
        if (typeof rawText !== 'string') {
          return { ok: false, error: 'Введите текст ответа.' };
        }
        const text = rawText.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 160);
        if (!text) {
          return { ok: false, error: 'Ответ не может быть пустым.' };
        }

        const question = state.activeCell?.question;
        if (!question) {
          return { ok: false, error: 'Активный вопрос не найден.' };
        }

        if (isAnswerMatch(text, question.answers)) {
          const player = findPlayer(players, playerId);
          const st = ensurePlayerEntry(state, playerId);
          state.scores[playerId] = (state.scores[playerId] ?? 0) + state.effectivePrice;
          st.correctCount += 1;
          st.lastDelta = state.effectivePrice;
          state.chooserId = playerId;
          state.answeredCorrectlyById = playerId;

          const attempt: SigameAttempt = {
            playerId,
            playerName: player?.name ?? 'Игрок',
            avatar: player?.avatar ?? '🎯',
            color: player?.color ?? '#60a5fa',
            text,
            correct: true,
            delta: state.effectivePrice,
            penaltyApplied: 0,
            timedOut: false,
            appealed: false,
          };
          state.lastAttempt = attempt;
          state.attempts.push(attempt);
          pushSystemChat(
            `✅ ${attempt.avatar} ${attempt.playerName} отвечает верно («${text}») и получает +${state.effectivePrice}!`,
            'guess_ok',
          );
          enterRevealPhase(state, nowMs, pushSystemChat);
          return { ok: true };
        }

        handleWrongAnswer(state, playerId, text, false, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'appeal_vote': {
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Оспорить ответ можно только на экране показа ответа.' };
        }
        if (!state.appeal || state.appeal.approved) {
          return { ok: false, error: 'Нет спорного ответа для голосования.' };
        }
        if (state.appeal.voterIds.includes(playerId)) {
          return { ok: false, error: 'Ты уже проголосовал по этой апелляции.' };
        }

        state.appeal.voterIds.push(playerId);
        const req = getAppealVoteRequirements(state.appeal.targetPlayerId, players);
        const otherVotes = state.appeal.voterIds.filter((id) => id !== state.appeal!.targetPlayerId).length;
        const approved = req.isSolo ? state.appeal.voterIds.length >= 1 : otherVotes >= req.requiredOtherVotes;

        if (approved) {
          const targetId = state.appeal.targetPlayerId;
          const refund = state.appeal.penaltyApplied;
          const gain = refund + state.effectivePrice;
          const st = ensurePlayerEntry(state, targetId);
          state.scores[targetId] = (state.scores[targetId] ?? 0) + gain;
          st.wrongCount = Math.max(0, st.wrongCount - 1);
          st.correctCount += 1;
          st.lastDelta = state.effectivePrice;
          state.chooserId = targetId;
          state.answeredCorrectlyById = targetId;
          state.appeal.approved = true;

          if (state.lastWrongAttempt && state.lastWrongAttempt.playerId === targetId) {
            state.lastWrongAttempt.appealed = true;
            state.lastWrongAttempt.correct = true;
            state.lastWrongAttempt.delta = state.effectivePrice;
          }
          if (state.lastAttempt && state.lastAttempt.playerId === targetId) {
            state.lastAttempt.appealed = true;
            state.lastAttempt.correct = true;
            state.lastAttempt.delta = state.effectivePrice;
          }

          pushSystemChat(
            `⚖️ Комната засчитала ответ ${state.appeal.targetPlayerName} («${state.appeal.answerText}»)! +${gain} очков${refund > 0 ? ' (с возвратом штрафа)' : ''}.`,
            'guess_ok',
          );
          return { ok: true };
        }

        // Продлеваем экран показа, чтобы остальные успели поддержать апелляцию.
        if (state.phaseEndsAtMs !== null) {
          state.phaseEndsAtMs = Math.max(state.phaseEndsAtMs, nowMs + APPEAL_EXTEND_MS);
        }
        const voter = findPlayer(players, playerId);
        if (playerId === state.appeal.targetPlayerId) {
          pushSystemChat(
            `⚖️ ${voter?.name ?? 'Игрок'} просит засчитать спорный ответ «${state.appeal.answerText}»! Нужно голосов других игроков: ${req.requiredOtherVotes}.`,
          );
        } else {
          pushSystemChat(
            `⚖️ ${voter?.name ?? 'Игрок'} за апелляцию (${otherVotes}/${req.requiredOtherVotes}).`,
          );
        }
        return { ok: true };
      }

      case 'skip_question': {
        if (!isHost) return { ok: false, error: 'Пропустить вопрос может только хост комнаты.', status: 403 };
        if (
          state.phase !== 'cat_assign' &&
          state.phase !== 'stake' &&
          state.phase !== 'question' &&
          state.phase !== 'answering'
        ) {
          return { ok: false, error: 'Сейчас нет активного вопроса для пропуска.' };
        }
        state.buzzedPlayerId = null;
        pushSystemChat('⏭️ Хост пропустил вопрос.');
        enterRevealPhase(state, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Перейти дальше может только хост комнаты.', status: 403 };
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Переход доступен только на экране показа ответа.' };
        }
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Начать реванш может только хост комнаты.', status: 403 };
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после завершения игры.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для реванша.' };
        }
        const pack = resolvePack(state.config.packId) ?? BUILTIN_SIGAME_PACKS[0]!;
        state.config.packId = pack.id;
        startNewMatch(state, pack, players, hostId, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        if (state.phase === 'lobby') return { ok: true };
        resetToLobby(state);
        pushSystemChat('🔄 Комната возвращена в лобби Своей Игры.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие Своей Игры: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    const { players, nowMs, pushSystemChat } = ctx;
    if (state.phaseEndsAtMs === null || nowMs < state.phaseEndsAtMs) {
      return false;
    }

    if (state.phase === 'cat_assign') {
      const active = getActivePlayers(players);
      const others = active.filter((p) => p.playerId !== state.chooserId);
      const target = others[0] ?? active[0] ?? players[0];
      if (!target) {
        enterRevealPhase(state, nowMs, pushSystemChat);
        return true;
      }
      state.catTargetId = target.playerId;
      ensurePlayerEntry(state, target.playerId).buzzCount += 1;
      enterAnsweringPhase(state, target.playerId, nowMs);
      pushSystemChat(`⏰ Время выбора вышло! Кот в мешке переходит к ${target.avatar} ${target.name}.`);
      return true;
    }

    if (state.phase === 'stake') {
      const range = computeStakeRange(state);
      const defaultStake = Math.min(range.max, Math.max(range.min, state.activeCell?.question.price ?? range.min));
      const answererId = state.chooserId && findPlayer(players, state.chooserId)
        ? state.chooserId
        : (players[0]?.playerId ?? null);
      if (!answererId) {
        enterRevealPhase(state, nowMs, pushSystemChat);
        return true;
      }
      state.stakeAmount = defaultStake;
      state.effectivePrice = defaultStake;
      ensurePlayerEntry(state, answererId).buzzCount += 1;
      enterAnsweringPhase(state, answererId, nowMs);
      pushSystemChat(`⏰ Время ставки вышло! Авто-ставка: ${defaultStake} очков.`);
      return true;
    }

    if (state.phase === 'question') {
      pushSystemChat('⏰ Время на нажатие кнопки вышло!');
      enterRevealPhase(state, nowMs, pushSystemChat);
      return true;
    }

    if (state.phase === 'answering') {
      if (state.buzzedPlayerId) {
        handleWrongAnswer(state, state.buzzedPlayerId, '(время вышло)', true, players, nowMs, pushSystemChat);
      } else {
        enterRevealPhase(state, nowMs, pushSystemChat);
      }
      return true;
    }

    if (state.phase === 'reveal') {
      advanceAfterReveal(state, players, nowMs, pushSystemChat);
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): SigameSanitizedState {
    const currentRound = state.rounds[state.roundIndex];
    const board: SigameBoardThemePublic[] = currentRound
      ? currentRound.themes.map((theme, themeIdx) => ({
          themeIdx,
          name: theme.name,
          cells: theme.questions.map((q, qIdx) => ({
            qIdx,
            price: q.price,
            type: q.type,
            used: Boolean(state.usedCells[cellKey(state.roundIndex, themeIdx, qIdx)]),
          })),
        }))
      : [];

    const isRevealOrFinished = state.phase === 'reveal' || state.phase === 'finished';
    const isPromptVisible =
      state.phase === 'question' || state.phase === 'answering' || isRevealOrFinished;

    let currentQuestion: SigamePublicQuestion | null = null;
    if (state.activeCell) {
      const q = state.activeCell.question;
      currentQuestion = {
        id: q.id,
        themeIdx: state.activeCell.themeIdx,
        qIdx: state.activeCell.qIdx,
        themeName: state.activeCell.themeName,
        price: q.price,
        effectivePrice: state.effectivePrice,
        type: q.type,
      };
      if (isPromptVisible) {
        currentQuestion.prompt = q.prompt;
        currentQuestion.mediaType = q.mediaType;
        currentQuestion.mediaUrl = resolveQuestionMediaUrl(state.packId, q);
      }
      // Античит: answers и comment НИКОГДА не отдаются до фазы 'reveal' / 'finished'!
      if (isRevealOrFinished) {
        currentQuestion.answers = [...q.answers];
        currentQuestion.primaryAnswer = q.answers[0] ?? '';
        currentQuestion.comment = q.comment;
      }
    }

    let publicAppeal: SigamePublicAppeal | null = null;
    if (state.phase === 'reveal' && state.appeal) {
      const req = getAppealVoteRequirements(state.appeal.targetPlayerId, players);
      const otherVotesCount = state.appeal.voterIds.filter(
        (id) => id !== state.appeal!.targetPlayerId,
      ).length;
      const hasVoted = playerId !== null && state.appeal.voterIds.includes(playerId);
      publicAppeal = {
        eligible: !state.appeal.approved,
        targetPlayerId: state.appeal.targetPlayerId,
        targetPlayerName: state.appeal.targetPlayerName,
        answerText: state.appeal.answerText,
        voterIds: [...state.appeal.voterIds],
        otherVotesCount,
        requiredVotes: req.isSolo ? 1 : req.requiredOtherVotes,
        approved: state.appeal.approved,
        canVote: playerId !== null && !state.appeal.approved && !hasVoted,
        hasVoted,
      };
    }

    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.playerId] = state.scores[p.playerId] ?? 0;
    }

    return {
      phase: state.phase,
      config: { ...state.config },
      availablePacks: getAvailablePacks(),
      packId: state.packId,
      packTitle: state.packTitle,
      packAuthor: state.packAuthor,
      roundIndex: state.roundIndex,
      roundNumber: state.phase === 'lobby' ? 0 : state.roundIndex + 1,
      totalRounds: state.rounds.length,
      roundName: currentRound?.name ?? '',
      remainingQuestions: currentRound ? countRemainingInRound(state, state.roundIndex) : 0,
      board,
      currentQuestion,
      stakeRange: state.phase === 'stake' ? computeStakeRange(state) : null,
      catTargetId: state.catTargetId,
      buzzedPlayerId: state.buzzedPlayerId,
      triedPlayerIds: [...state.triedPlayerIds],
      lastAttempt: state.lastAttempt ? { ...state.lastAttempt } : null,
      attempts: state.attempts.map((a) => ({ ...a })),
      appeal: publicAppeal,
      scores,
      leaderboard,
      podium: state.phase === 'finished' ? leaderboard : null,
      chooserId: state.chooserId,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      canBuzz:
        state.phase === 'question' &&
        playerId !== null &&
        !state.triedPlayerIds.includes(playerId),
      canAnswer:
        state.phase === 'answering' &&
        playerId !== null &&
        state.buzzedPlayerId === playerId,
    };
  },
};
