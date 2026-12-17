import { randomBytes } from 'node:crypto';
import {
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import { BLUFF_FACTS, type BluffFact } from './data-trivia.js';

export type BluffPhase = 'lobby' | 'write' | 'vote' | 'reveal' | 'finished';

export interface BluffConfig {
  rounds: 5 | 7 | 10;
  writeSeconds: 45 | 60;
  voteSeconds: 30 | 45;
}

export interface BluffSubmittedLie {
  authorId: string;
  text: string;
  normalized: string;
  submittedAtMs: number;
}

export interface BluffInternalChoice {
  id: string;
  text: string;
  isTruth: boolean;
  authorId: string | null;
}

export interface BluffPlayerStats {
  score: number;
  friendsFooled: number;
  truthsGuessed: number;
  likesReceived: number;
  liesWritten: number;
  lastDelta: number;
}

export interface BluffVoterBadge {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
}

export interface BluffRevealedChoice {
  id: string;
  text: string;
  isTruth: boolean;
  authorId: string | null;
  authorName: string | null;
  authorAvatar: string | null;
  authorColor: string | null;
  voterIds: string[];
  voters: BluffVoterBadge[];
  likerIds: string[];
  likesCount: number;
  pointsAwardedToAuthor: number;
}

export interface BluffRoundDelta {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  votedChoiceId: string | null;
  guessedTruth: boolean;
  truthPoints: number;
  fooledCount: number;
  foolPoints: number;
  likesCount: number;
  likePoints: number;
  totalDelta: number;
  totalScore: number;
}

export interface BluffRevealData {
  truthChoiceId: string;
  truth: string;
  explain: string;
  isFinal: boolean;
  choices: BluffRevealedChoice[];
  playerDeltas: BluffRoundDelta[];
}

export interface BluffLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  friendsFooled: number;
  truthsGuessed: number;
  likesReceived: number;
  liesWritten: number;
  isWinner: boolean;
}

export interface BluffAward {
  id: 'master_liar' | 'lie_detector' | 'comedian';
  title: string;
  emoji: string;
  subtitle: string;
  playerId: string;
  playerName: string;
  avatar: string;
  color: string;
  value: number;
}

export interface BluffState {
  phase: BluffPhase;
  config: BluffConfig;
  deck: BluffFact[];
  roundIndex: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  currentLies: Record<string, BluffSubmittedLie>;
  choices: BluffInternalChoice[];
  currentVotes: Record<string, string>;
  currentLikes: Record<string, string[]>;
  stats: Record<string, BluffPlayerStats>;
  lastReveal: BluffRevealData | null;
  usedFactIds: string[];
}

export interface BluffPublicFact {
  id: string;
  category: string;
  prompt: string;
  truth?: string;
  explain?: string;
}

export interface BluffVoteChoicePublic {
  id: string;
  text: string;
  isMine: boolean;
  likedByMe: boolean;
}

export interface BluffSanitizedState {
  phase: BluffPhase;
  config: BluffConfig;
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  isFinal: boolean;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  fact: BluffPublicFact | null;
  submittedIds: string[];
  submittedCount: number;
  myLie: string | null;
  choices: BluffVoteChoicePublic[];
  votedIds: string[];
  votedCount: number;
  myVoteChoiceId: string | null;
  expectedCount: number;
  reveal: BluffRevealData | null;
  leaderboard: BluffLeaderboardEntry[];
  podium: BluffLeaderboardEntry[] | null;
  awards: BluffAward[];
}

const VALID_ROUNDS: readonly (5 | 7 | 10)[] = [5, 7, 10];
const VALID_WRITE_SECONDS: readonly (45 | 60)[] = [45, 60];
const VALID_VOTE_SECONDS: readonly (30 | 45)[] = [30, 45];
const MAX_LIE_LENGTH = 70;
const REVEAL_DURATION_MS = 12_000;
const TRUTH_POINTS_NORMAL = 1_000;
const TRUTH_POINTS_FINAL = 2_000;
const FOOL_POINTS_NORMAL = 500;
const FOOL_POINTS_FINAL = 1_000;
const LIKE_POINTS = 100;

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function emptyStats(): BluffPlayerStats {
  return {
    score: 0,
    friendsFooled: 0,
    truthsGuessed: 0,
    likesReceived: 0,
    liesWritten: 0,
    lastDelta: 0,
  };
}

function ensurePlayerStats(state: BluffState, playerId: string): BluffPlayerStats {
  let entry = state.stats[playerId];
  if (!entry) {
    entry = emptyStats();
    state.stats[playerId] = entry;
  }
  return entry;
}

function generateChoiceId(): string {
  return `c-${randomBytes(4).toString('hex')}`;
}

function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const mod10 = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

function isFinalRound(state: BluffState): boolean {
  return state.deck.length > 0 && state.roundIndex === state.deck.length - 1;
}

function buildDeck(state: BluffState): BluffFact[] {
  const usedSet = new Set(state.usedFactIds);
  const fresh = shuffleArray(BLUFF_FACTS.filter((f) => !usedSet.has(f.id)));
  const recycled = shuffleArray(BLUFF_FACTS.filter((f) => usedSet.has(f.id)));

  const targetCount = Math.min(state.config.rounds, BLUFF_FACTS.length);
  const selected = [...fresh, ...recycled].slice(0, targetCount);

  if (fresh.length < targetCount) {
    state.usedFactIds = [];
  }
  for (const f of selected) {
    if (!state.usedFactIds.includes(f.id)) {
      state.usedFactIds.push(f.id);
    }
  }

  return selected;
}

function buildLeaderboard(
  state: BluffState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): BluffLeaderboardEntry[] {
  const entries: BluffLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      friendsFooled: st.friendsFooled,
      truthsGuessed: st.truthsGuessed,
      likesReceived: st.likesReceived,
      liesWritten: st.liesWritten,
      isWinner: false,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.friendsFooled !== a.friendsFooled) return b.friendsFooled - a.friendsFooled;
    if (b.truthsGuessed !== a.truthsGuessed) return b.truthsGuessed - a.truthsGuessed;
    return b.likesReceived - a.likesReceived;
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

function buildAwards(leaderboard: readonly BluffLeaderboardEntry[]): BluffAward[] {
  const awards: BluffAward[] = [];

  const pickBest = (selector: (e: BluffLeaderboardEntry) => number): BluffLeaderboardEntry | null => {
    let best: BluffLeaderboardEntry | null = null;
    let bestVal = 0;
    for (const entry of leaderboard) {
      const val = selector(entry);
      if (val > bestVal) {
        bestVal = val;
        best = entry;
      }
    }
    return best;
  };

  const liar = pickBest((e) => e.friendsFooled);
  if (liar) {
    awards.push({
      id: 'master_liar',
      title: 'Главный врун',
      emoji: '🤡',
      subtitle: `${liar.friendsFooled} ${pluralizeRu(liar.friendsFooled, 'обманутый друг', 'обманутых друга', 'обманутых друзей')}`,
      playerId: liar.playerId,
      playerName: liar.name,
      avatar: liar.avatar,
      color: liar.color,
      value: liar.friendsFooled,
    });
  }

  const detector = pickBest((e) => e.truthsGuessed);
  if (detector) {
    awards.push({
      id: 'lie_detector',
      title: 'Детектор лжи',
      emoji: '🕵️',
      subtitle: `${detector.truthsGuessed} ${pluralizeRu(detector.truthsGuessed, 'угаданная правда', 'угаданные правды', 'угаданных правд')}`,
      playerId: detector.playerId,
      playerName: detector.name,
      avatar: detector.avatar,
      color: detector.color,
      value: detector.truthsGuessed,
    });
  }

  const comedian = pickBest((e) => e.likesReceived);
  if (comedian) {
    awards.push({
      id: 'comedian',
      title: 'Комик',
      emoji: '😂',
      subtitle: `${comedian.likesReceived} ${pluralizeRu(comedian.likesReceived, 'смешной лайк', 'смешных лайка', 'смешных лайков')}`,
      playerId: comedian.playerId,
      playerName: comedian.name,
      avatar: comedian.avatar,
      color: comedian.color,
      value: comedian.likesReceived,
    });
  }

  return awards;
}

function buildRevealData(state: BluffState, players: readonly PartyPlayer[]): BluffRevealData | null {
  const fact = state.deck[state.roundIndex];
  if (!fact) return null;

  const isFinal = isFinalRound(state);
  const truthPointsVal = isFinal ? TRUTH_POINTS_FINAL : TRUTH_POINTS_NORMAL;
  const foolPointsEach = isFinal ? FOOL_POINTS_FINAL : FOOL_POINTS_NORMAL;

  const playersById = new Map<string, PartyPlayer>();
  for (const p of players) playersById.set(p.playerId, p);

  const votersByChoice = new Map<string, string[]>();
  for (const [voterId, choiceId] of Object.entries(state.currentVotes)) {
    const arr = votersByChoice.get(choiceId) ?? [];
    arr.push(voterId);
    votersByChoice.set(choiceId, arr);
  }

  let truthChoiceId = '';
  const fooledByAuthor = new Map<string, number>();
  const likesByAuthor = new Map<string, number>();

  const revealedChoices: BluffRevealedChoice[] = state.choices.map((c) => {
    if (c.isTruth) truthChoiceId = c.id;
    const voterIds = votersByChoice.get(c.id) ?? [];
    const likerIds = [...(state.currentLikes[c.id] ?? [])];
    const author = c.authorId ? playersById.get(c.authorId) ?? null : null;

    let pointsAwardedToAuthor = 0;
    if (!c.isTruth && c.authorId) {
      const foolPts = voterIds.length * foolPointsEach;
      const likePts = likerIds.length * LIKE_POINTS;
      pointsAwardedToAuthor = foolPts + likePts;
      fooledByAuthor.set(c.authorId, (fooledByAuthor.get(c.authorId) ?? 0) + voterIds.length);
      likesByAuthor.set(c.authorId, (likesByAuthor.get(c.authorId) ?? 0) + likerIds.length);
    }

    const voters: BluffVoterBadge[] = voterIds
      .map((vid) => playersById.get(vid))
      .filter((vp): vp is PartyPlayer => vp !== undefined)
      .map((vp) => ({
        playerId: vp.playerId,
        name: vp.name,
        avatar: vp.avatar,
        color: vp.color,
      }));

    return {
      id: c.id,
      text: c.text,
      isTruth: c.isTruth,
      authorId: c.authorId,
      authorName: author ? author.name : null,
      authorAvatar: author ? author.avatar : null,
      authorColor: author ? author.color : null,
      voterIds,
      voters,
      likerIds,
      likesCount: likerIds.length,
      pointsAwardedToAuthor,
    };
  });

  const playerDeltas: BluffRoundDelta[] = players.map((p) => {
    const votedChoiceId = state.currentVotes[p.playerId] ?? null;
    const guessedTruth = truthChoiceId !== '' && votedChoiceId === truthChoiceId;
    const truthPts = guessedTruth ? truthPointsVal : 0;
    const fooledCount = fooledByAuthor.get(p.playerId) ?? 0;
    const foolPts = fooledCount * foolPointsEach;
    const likesCount = likesByAuthor.get(p.playerId) ?? 0;
    const likePts = likesCount * LIKE_POINTS;
    const totalDelta = truthPts + foolPts + likePts;
    const st = state.stats[p.playerId] ?? emptyStats();

    return {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      votedChoiceId,
      guessedTruth,
      truthPoints: truthPts,
      fooledCount,
      foolPoints: foolPts,
      likesCount,
      likePoints: likePts,
      totalDelta,
      totalScore: st.score,
    };
  });

  playerDeltas.sort((a, b) => {
    if (b.totalDelta !== a.totalDelta) return b.totalDelta - a.totalDelta;
    return b.totalScore - a.totalScore;
  });

  return {
    truthChoiceId,
    truth: fact.truth,
    explain: fact.explain,
    isFinal,
    choices: revealedChoices,
    playerDeltas,
  };
}

function startWritePhase(
  state: BluffState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'write';
  state.currentLies = {};
  state.choices = [];
  state.currentVotes = {};
  state.currentLikes = {};
  state.lastReveal = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.writeSeconds * 1_000;

  for (const st of Object.values(state.stats)) {
    st.lastDelta = 0;
  }

  if (isFinalRound(state)) {
    pushSystemChat('🔥 ФИНАЛЬНЫЙ РАУНД ×2! Правда даёт +2000, а каждый обманутый друг — +1000!');
  }
}

function startNewMatch(
  state: BluffState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.deck = buildDeck(state);
  state.roundIndex = 0;
  state.currentLies = {};
  state.choices = [];
  state.currentVotes = {};
  state.currentLikes = {};
  state.lastReveal = null;
  state.stats = {};
  for (const p of players) {
    state.stats[p.playerId] = emptyStats();
  }

  pushSystemChat(`🤡 Блеф-Шоу началось! Раундов: ${state.deck.length}. Выдумывайте правдоподобную ложь!`);
  startWritePhase(state, nowMs, pushSystemChat);
}

function haveAllActiveSubmitted(state: BluffState, players: readonly PartyPlayer[]): boolean {
  const active = getActivePlayers(players);
  if (active.length === 0) return false;
  return active.every((p) => Object.prototype.hasOwnProperty.call(state.currentLies, p.playerId));
}

function haveAllActiveVoted(state: BluffState, players: readonly PartyPlayer[]): boolean {
  const active = getActivePlayers(players);
  if (active.length === 0) return false;
  return active.every((p) => Object.prototype.hasOwnProperty.call(state.currentVotes, p.playerId));
}

function beginVotePhase(
  state: BluffState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'write') return;
  const fact = state.deck[state.roundIndex];
  if (!fact) {
    state.phase = 'finished';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    return;
  }

  const rawChoices: BluffInternalChoice[] = [
    {
      id: generateChoiceId(),
      text: fact.truth,
      isTruth: true,
      authorId: null,
    },
  ];

  for (const lie of Object.values(state.currentLies)) {
    rawChoices.push({
      id: generateChoiceId(),
      text: lie.text,
      isTruth: false,
      authorId: lie.authorId,
    });
  }

  state.choices = shuffleArray(rawChoices);
  state.currentVotes = {};
  state.currentLikes = {};
  state.phase = 'vote';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.voteSeconds * 1_000;

  pushSystemChat(`🗳️ Все блефы собраны! Найдите настоящую правду среди ${state.choices.length} вариантов.`);
}

function resolveRound(
  state: BluffState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'vote') return;
  const fact = state.deck[state.roundIndex];
  if (!fact) {
    state.phase = 'finished';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    return;
  }

  const isFinal = isFinalRound(state);
  const truthPointsVal = isFinal ? TRUTH_POINTS_FINAL : TRUTH_POINTS_NORMAL;
  const foolPointsEach = isFinal ? FOOL_POINTS_FINAL : FOOL_POINTS_NORMAL;

  const choiceById = new Map<string, BluffInternalChoice>();
  for (const c of state.choices) choiceById.set(c.id, c);

  for (const p of players) {
    const st = ensurePlayerStats(state, p.playerId);
    st.lastDelta = 0;
  }

  let truthGuessers = 0;
  for (const [voterId, choiceId] of Object.entries(state.currentVotes)) {
    const choice = choiceById.get(choiceId);
    if (!choice) continue;

    if (choice.isTruth) {
      truthGuessers += 1;
      const st = ensurePlayerStats(state, voterId);
      st.truthsGuessed += 1;
      st.score += truthPointsVal;
      st.lastDelta += truthPointsVal;
    } else if (choice.authorId && choice.authorId !== voterId) {
      const authorSt = ensurePlayerStats(state, choice.authorId);
      authorSt.friendsFooled += 1;
      authorSt.score += foolPointsEach;
      authorSt.lastDelta += foolPointsEach;
    }
  }

  for (const [choiceId, likers] of Object.entries(state.currentLikes)) {
    const choice = choiceById.get(choiceId);
    if (!choice || !choice.authorId) continue;
    const validLikes = likers.filter((lid) => lid !== choice.authorId).length;
    if (validLikes <= 0) continue;
    const authorSt = ensurePlayerStats(state, choice.authorId);
    authorSt.likesReceived += validLikes;
    authorSt.score += validLikes * LIKE_POINTS;
    authorSt.lastDelta += validLikes * LIKE_POINTS;
  }

  state.lastReveal = buildRevealData(state, players);
  state.phase = 'reveal';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + REVEAL_DURATION_MS;

  pushSystemChat(`✅ Настоящая правда: «${fact.truth}»! Угадали: ${truthGuessers} из ${players.length}.`);
}

function advanceAfterReveal(
  state: BluffState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'reveal') return;
  if (state.roundIndex + 1 < state.deck.length) {
    state.roundIndex += 1;
    startWritePhase(state, nowMs, pushSystemChat);
    return;
  }

  state.phase = 'finished';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const podium = buildLeaderboard(state, players, true);
  const winners = podium.filter((entry) => entry.isWinner);
  if (winners.length === 1) {
    const w = winners[0]!;
    pushSystemChat(`🏆 Блеф-Шоу завершено! Чемпион: ${w.avatar} ${w.name} (${w.score} очков)!`);
  } else if (winners.length > 1) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Блеф-Шоу завершено! Ничья на 1-м месте: ${names} (${winners[0]!.score} очков)!`);
  } else {
    pushSystemChat('🏁 Блеф-Шоу завершено!');
  }
}

function resetToLobby(state: BluffState): void {
  state.phase = 'lobby';
  state.deck = [];
  state.roundIndex = 0;
  state.phaseStartedAtMs = null;
  state.phaseEndsAtMs = null;
  state.currentLies = {};
  state.choices = [];
  state.currentVotes = {};
  state.currentLikes = {};
  state.stats = {};
  state.lastReveal = null;
}

export const bluffEngine: PartyGameEngine<BluffState> = {
  gameId: 'bluff',

  createInitialState(): BluffState {
    return {
      phase: 'lobby',
      config: {
        rounds: 7,
        writeSeconds: 45,
        voteSeconds: 30,
      },
      deck: [],
      roundIndex: 0,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      currentLies: {},
      choices: [],
      currentVotes: {},
      currentLikes: {},
      stats: {},
      lastReveal: null,
      usedFactIds: [],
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

        if (payload['rounds'] !== undefined) {
          const rounds = Number(payload['rounds']);
          if (!(VALID_ROUNDS as readonly number[]).includes(rounds)) {
            return { ok: false, error: 'Количество раундов должно быть 5, 7 или 10.' };
          }
          state.config.rounds = rounds as 5 | 7 | 10;
        }

        if (payload['writeSeconds'] !== undefined) {
          const secs = Number(payload['writeSeconds']);
          if (!(VALID_WRITE_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Время на блеф должно быть 45 или 60 секунд.' };
          }
          state.config.writeSeconds = secs as 45 | 60;
        }

        if (payload['voteSeconds'] !== undefined) {
          const secs = Number(payload['voteSeconds']);
          if (!(VALID_VOTE_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Время на голосование должно быть 30 или 45 секунд.' };
          }
          state.config.voteSeconds = secs as 30 | 45;
        }

        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Запустить игру может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Игра уже запущена.' };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для «Блеф-Шоу» нужно минимум 2 игрока!' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'submit_lie': {
        if (state.phase !== 'write') {
          return { ok: false, error: 'Сейчас не время придумывать блеф.' };
        }
        if (Object.prototype.hasOwnProperty.call(state.currentLies, playerId)) {
          return { ok: false, error: 'Ты уже отправил свой блеф в этом раунде!' };
        }

        const fact = state.deck[state.roundIndex];
        if (!fact) {
          return { ok: false, error: 'Факт раунда не найден.' };
        }

        const rawText = typeof payload['text'] === 'string' ? payload['text'] : '';
        const cleaned = rawText.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
        if (!cleaned) {
          return { ok: false, error: 'Напиши свой вариант — пустой блеф не пройдёт!' };
        }
        if (cleaned.length > MAX_LIE_LENGTH) {
          return { ok: false, error: `Слишком длинный блеф — максимум ${MAX_LIE_LENGTH} символов.` };
        }

        const normalized = normalizeGuessText(cleaned);
        if (!normalized) {
          return { ok: false, error: 'Используй буквы или цифры, чтобы блеф выглядел убедительно!' };
        }

        if (normalized === normalizeGuessText(fact.truth)) {
          return {
            ok: false,
            error: 'Ого, ты угадал настоящую правду! Придумай ложь для друзей!',
          };
        }

        for (const existing of Object.values(state.currentLies)) {
          if (existing.normalized === normalized) {
            return {
              ok: false,
              error: 'Кто-то уже написал такой же блеф — придумай другой!',
            };
          }
        }

        const st = ensurePlayerStats(state, playerId);
        st.liesWritten += 1;

        state.currentLies[playerId] = {
          authorId: playerId,
          text: cleaned,
          normalized,
          submittedAtMs: nowMs,
        };

        if (haveAllActiveSubmitted(state, players)) {
          beginVotePhase(state, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'vote': {
        if (state.phase !== 'vote') {
          return { ok: false, error: 'Голосование сейчас закрыто.' };
        }
        if (Object.prototype.hasOwnProperty.call(state.currentVotes, playerId)) {
          return { ok: false, error: 'Ты уже проголосовал в этом раунде!' };
        }

        const choiceId = typeof payload['choiceId'] === 'string' ? payload['choiceId'].trim() : '';
        const choice = state.choices.find((c) => c.id === choiceId);
        if (!choice) {
          return { ok: false, error: 'Выбран несуществующий вариант.' };
        }
        if (choice.authorId === playerId) {
          return { ok: false, error: 'Нельзя голосовать за собственный блеф!' };
        }

        ensurePlayerStats(state, playerId);
        state.currentVotes[playerId] = choice.id;

        if (haveAllActiveVoted(state, players)) {
          resolveRound(state, players, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'like': {
        if (state.phase !== 'vote' && state.phase !== 'reveal') {
          return { ok: false, error: 'Лайкать варианты можно во время голосования или разбора.' };
        }

        const choiceId = typeof payload['choiceId'] === 'string' ? payload['choiceId'].trim() : '';
        const choice = state.choices.find((c) => c.id === choiceId);
        if (!choice) {
          return { ok: false, error: 'Вариант для лайка не найден.' };
        }
        if (choice.authorId === playerId) {
          return { ok: false, error: 'Нельзя ставить лайк собственному блефу!' };
        }

        const likers = state.currentLikes[choice.id] ?? [];
        const existingIdx = likers.indexOf(playerId);

        if (state.phase === 'vote') {
          // Во время голосования можно переключать лайк.
          // Античит: лайк на правду принимается точно так же, как на блеф, ничего не раскрывая.
          if (existingIdx >= 0) {
            likers.splice(existingIdx, 1);
          } else {
            likers.push(playerId);
          }
          state.currentLikes[choice.id] = likers;
          return { ok: true };
        }

        // В фазе reveal можно докинуть 😂 лайк (без отмены, чтобы очки не откатывались).
        if (existingIdx >= 0) {
          return { ok: false, error: 'Ты уже поставил лайк этому варианту!' };
        }
        likers.push(playerId);
        state.currentLikes[choice.id] = likers;

        if (choice.authorId) {
          const authorSt = ensurePlayerStats(state, choice.authorId);
          authorSt.likesReceived += 1;
          authorSt.score += LIKE_POINTS;
          authorSt.lastDelta += LIKE_POINTS;
        }
        state.lastReveal = buildRevealData(state, players);
        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Переключить раунд может только хост комнаты.', status: 403 };
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Переход возможен только на экране раскрытия правды.' };
        }
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Начать реванш может только хост комнаты.', status: 403 };
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после окончания игры.' };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для «Блеф-Шоу» нужно минимум 2 игрока!' };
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
        pushSystemChat('🔄 Комната возвращена в лобби Блеф-Шоу.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие Блеф-Шоу: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'write') {
      const timedOut = state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs;
      if (timedOut || haveAllActiveSubmitted(state, players)) {
        beginVotePhase(state, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'vote') {
      const timedOut = state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs;
      if (timedOut || haveAllActiveVoted(state, players)) {
        resolveRound(state, players, nowMs, pushSystemChat);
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

  sanitizeForPlayer(state, playerId, players): BluffSanitizedState {
    const currentFact =
      state.phase === 'write' || state.phase === 'vote' || state.phase === 'reveal'
        ? state.deck[state.roundIndex] ?? null
        : null;

    let publicFact: BluffPublicFact | null = null;
    if (currentFact) {
      if (state.phase === 'reveal') {
        publicFact = {
          id: currentFact.id,
          category: currentFact.category,
          prompt: currentFact.prompt,
          truth: currentFact.truth,
          explain: currentFact.explain,
        };
      } else {
        // Античит: в фазах 'write' и 'vote' НИКОГДА не отдаём truth и explain.
        publicFact = {
          id: currentFact.id,
          category: currentFact.category,
          prompt: currentFact.prompt,
        };
      }
    }

    const submittedIds =
      state.phase === 'write' || state.phase === 'vote' || state.phase === 'reveal'
        ? Object.keys(state.currentLies)
        : [];

    const myLie =
      playerId && (state.phase === 'write' || state.phase === 'vote' || state.phase === 'reveal')
        ? state.currentLies[playerId]?.text ?? null
        : null;

    // Античит: в фазе 'vote' отдаём только { id, text, isMine, likedByMe } без авторов и isTruth.
    const publicChoices: BluffVoteChoicePublic[] =
      state.phase === 'vote' || state.phase === 'reveal'
        ? state.choices.map((c) => ({
            id: c.id,
            text: c.text,
            isMine: playerId !== null && c.authorId === playerId,
            likedByMe:
              playerId !== null && (state.currentLikes[c.id]?.includes(playerId) ?? false),
          }))
        : [];

    const votedIds =
      state.phase === 'vote' || state.phase === 'reveal'
        ? Object.keys(state.currentVotes)
        : [];

    const myVoteChoiceId =
      playerId && (state.phase === 'vote' || state.phase === 'reveal')
        ? state.currentVotes[playerId] ?? null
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
          ? Math.min(state.config.rounds, BLUFF_FACTS.length)
          : state.deck.length,
      isFinal:
        state.phase === 'write' || state.phase === 'vote' || state.phase === 'reveal'
          ? isFinalRound(state)
          : false,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      fact: publicFact,
      submittedIds,
      submittedCount: submittedIds.length,
      myLie,
      choices: publicChoices,
      votedIds,
      votedCount: votedIds.length,
      myVoteChoiceId,
      expectedCount,
      reveal: state.phase === 'reveal' ? state.lastReveal : null,
      leaderboard,
      podium: state.phase === 'finished' ? leaderboard : null,
      awards: state.phase === 'finished' ? buildAwards(leaderboard) : [],
    };
  },
};
