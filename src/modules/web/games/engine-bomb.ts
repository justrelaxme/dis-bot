import { BOMB_SYLLABLES_EASY, BOMB_SYLLABLES_HARD } from './data-wave2.js';
import {
  pickRandom,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type BombPhase = 'lobby' | 'playing' | 'finished';
export type BombDifficulty = 'easy' | 'hard' | 'mix';

export const BOMB_BONUS_ALPHABET = [
  'А',
  'Б',
  'В',
  'Г',
  'Д',
  'Е',
  'И',
  'К',
  'Л',
  'М',
  'Н',
  'О',
  'П',
  'Р',
  'С',
  'Т',
] as const;

export interface BombConfig {
  lives: 2 | 3 | 4;
  difficulty: BombDifficulty;
  startSeconds: 10 | 12 | 15;
}

export interface BombPlayerState {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  lives: number;
  maxLives: number;
  alive: boolean;
  bonusLetters: string[];
  wordsCount: number;
  longestWord: string | null;
  streak: number;
  bestStreak: number;
  alphabetsCompleted: number;
  eliminatedAtTurn: number | null;
}

export interface BombAcceptedInfo {
  id: number;
  playerId: string;
  playerName: string;
  avatar: string;
  color: string;
  word: string;
  syllable: string;
  newBonusLetters: string[];
  healedLife: boolean;
  atMs: number;
}

export interface BombExplosionInfo {
  id: number;
  playerId: string;
  playerName: string;
  avatar: string;
  color: string;
  syllable: string;
  livesLeft: number;
  eliminated: boolean;
  atMs: number;
}

export interface BombState {
  phase: BombPhase;
  config: BombConfig;
  playerOrder: string[];
  playerStates: Record<string, BombPlayerState>;
  activePlayerId: string | null;
  syllable: string | null;
  recentSyllables: string[];
  liveTyping: string;
  usedWords: Set<string>;
  recentWords: string[];
  turnNumber: number;
  successfulTurns: number;
  turnStartedAtMs: number;
  turnEndsAtMs: number;
  eventSeq: number;
  lastAccepted: BombAcceptedInfo | null;
  lastExplosion: BombExplosionInfo | null;
  winnerId: string | null;
}

export interface BombPublicPlayer {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  connected: boolean;
  lives: number;
  maxLives: number;
  alive: boolean;
  bonusLetters: string[];
  wordsCount: number;
  longestWord: string | null;
  streak: number;
  bestStreak: number;
  alphabetsCompleted: number;
  isActive: boolean;
}

export interface BombLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  alive: boolean;
  lives: number;
  wordsCount: number;
  longestWord: string | null;
  bestStreak: number;
  alphabetsCompleted: number;
  isWinner: boolean;
}

export interface BombSanitizedState {
  phase: BombPhase;
  config: BombConfig;
  playerOrder: string[];
  players: BombPublicPlayer[];
  bonusAlphabet: readonly string[];
  activePlayerId: string | null;
  isMyTurn: boolean;
  syllable: string | null;
  liveTyping: string;
  turnNumber: number;
  successfulTurns: number;
  currentTurnSeconds: number;
  turnStartedAtMs: number;
  turnEndsAtMs: number;
  usedWordsCount: number;
  recentWords: string[];
  lastAccepted: BombAcceptedInfo | null;
  lastExplosion: BombExplosionInfo | null;
  winnerId: string | null;
  leaderboard: BombLeaderboardEntry[];
}

const VALID_LIVES = new Set<number>([2, 3, 4]);
const VALID_DIFFICULTIES: readonly BombDifficulty[] = ['easy', 'hard', 'mix'];
const VALID_START_SECONDS = new Set<number>([10, 12, 15]);

const MIN_TURN_SECONDS = 5;
const SPEEDUP_EVERY_TURNS = 4;
const MAX_TYPING_LENGTH = 32;
const MAX_RECENT_WORDS = 12;
const MAX_RECENT_SYLLABLES = 12;

const BONUS_ALPHABET_SET = new Set<string>(BOMB_BONUS_ALPHABET);
const MIX_SYLLABLES: readonly string[] = [...BOMB_SYLLABLES_EASY, ...BOMB_SYLLABLES_HARD];

const CYRILLIC_WORD_RE = /^[а-я]{3,28}$/;
const NON_CYRILLIC_RE = /[^а-я]/;
const VOWEL_RE = /[аеиоуыэюя]/;
const QUAD_REPEAT_RE = /(.)\1\1\1/;
const FIVE_CONSONANTS_RE = /[бвгджзйклмнпрстфхцчшщ]{5,}/;

function getSyllablePool(difficulty: BombDifficulty): readonly string[] {
  if (difficulty === 'easy') return BOMB_SYLLABLES_EASY;
  if (difficulty === 'hard') return BOMB_SYLLABLES_HARD;
  return MIX_SYLLABLES;
}

function pickNextSyllable(state: BombState): string {
  const pool = getSyllablePool(state.config.difficulty);
  const recentSet = new Set(state.recentSyllables);
  const fresh = pool.filter((s) => !recentSet.has(s));
  const picked = fresh.length > 0 ? pickRandom(fresh) : pickRandom(pool);

  state.recentSyllables.push(picked);
  if (state.recentSyllables.length > MAX_RECENT_SYLLABLES) {
    state.recentSyllables.splice(0, state.recentSyllables.length - MAX_RECENT_SYLLABLES);
  }
  return picked;
}

function getCurrentTurnSeconds(state: BombState): number {
  const reduction = Math.floor(state.successfulTurns / SPEEDUP_EVERY_TURNS);
  return Math.max(MIN_TURN_SECONDS, state.config.startSeconds - reduction);
}

function normalizeBombWord(raw: string): string {
  return raw.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, '');
}

function validateBombWord(
  normalized: string,
  syllable: string,
  usedWords: ReadonlySet<string>,
): { ok: true } | { ok: false; error: string } {
  if (!normalized) {
    return { ok: false, error: 'Введи слово!' };
  }
  if (NON_CYRILLIC_RE.test(normalized)) {
    return { ok: false, error: 'Используй только русские буквы!' };
  }
  if (normalized.length < 3) {
    return { ok: false, error: 'Слово должно содержать минимум 3 буквы!' };
  }
  if (normalized.length > 28) {
    return { ok: false, error: 'Слово слишком длинное (максимум 28 букв)!' };
  }
  if (!CYRILLIC_WORD_RE.test(normalized)) {
    return { ok: false, error: 'Слово должно состоять из 3–28 русских букв!' };
  }

  const sylNorm = syllable.toLowerCase().replace(/ё/g, 'е');
  if (!normalized.includes(sylNorm)) {
    return { ok: false, error: `Слово должно содержать слог «${syllable}»!` };
  }
  if (normalized === sylNorm || normalized.length < Math.max(3, sylNorm.length + 1)) {
    return { ok: false, error: 'Нельзя просто повторить слог — напиши полное слово!' };
  }
  if (usedWords.has(normalized)) {
    return { ok: false, error: 'Это слово уже называли в этой партии!' };
  }
  if (!VOWEL_RE.test(normalized)) {
    return { ok: false, error: 'Слово должно содержать хотя бы одну гласную!' };
  }
  if (QUAD_REPEAT_RE.test(normalized)) {
    return { ok: false, error: 'Похоже на набор букв — слишком много одинаковых букв подряд!' };
  }
  if (FIVE_CONSONANTS_RE.test(normalized)) {
    return { ok: false, error: 'Похоже на набор букв — слишком много согласных подряд!' };
  }

  return { ok: true };
}

function findNextAlivePlayer(state: BombState, currentPlayerId: string | null): string | null {
  const n = state.playerOrder.length;
  if (n === 0) return null;
  const startIdx = currentPlayerId !== null ? state.playerOrder.indexOf(currentPlayerId) : -1;
  const baseIdx = startIdx === -1 ? 0 : startIdx;

  for (let offset = 1; offset <= n; offset++) {
    const candidateId = state.playerOrder[(baseIdx + offset) % n];
    if (!candidateId) continue;
    const ps = state.playerStates[candidateId];
    if (ps && ps.alive && ps.lives > 0) {
      return candidateId;
    }
  }
  return null;
}

function getAlivePlayerIds(state: BombState): string[] {
  const alive: string[] = [];
  for (const id of state.playerOrder) {
    const ps = state.playerStates[id];
    if (ps && ps.alive && ps.lives > 0) {
      alive.push(id);
    }
  }
  return alive;
}

function syncPlayerMetadata(state: BombState, players: readonly PartyPlayer[]): void {
  for (const p of players) {
    const ps = state.playerStates[p.playerId];
    if (ps) {
      ps.name = p.name;
      ps.avatar = p.avatar;
      ps.color = p.color;
    }
  }
}

function startNewGame(
  state: BombState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const ordered = shuffleArray(players);
  const maxLives = state.config.lives + 1;

  state.phase = 'playing';
  state.playerOrder = ordered.map((p) => p.playerId);
  state.playerStates = {};

  for (const p of ordered) {
    state.playerStates[p.playerId] = {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      lives: state.config.lives,
      maxLives,
      alive: true,
      bonusLetters: [],
      wordsCount: 0,
      longestWord: null,
      streak: 0,
      bestStreak: 0,
      alphabetsCompleted: 0,
      eliminatedAtTurn: null,
    };
  }

  state.usedWords.clear();
  state.recentWords = [];
  state.recentSyllables = [];
  state.turnNumber = 1;
  state.successfulTurns = 0;
  state.liveTyping = '';
  state.lastAccepted = null;
  state.lastExplosion = null;
  state.winnerId = null;

  state.activePlayerId = state.playerOrder[0] ?? null;
  state.syllable = pickNextSyllable(state);
  state.turnStartedAtMs = nowMs;
  state.turnEndsAtMs = nowMs + getCurrentTurnSeconds(state) * 1_000;

  const firstPlayer = state.activePlayerId ? state.playerStates[state.activePlayerId] : undefined;
  const firstName = firstPlayer?.name ?? 'Игрок';
  pushSystemChat(
    `💣 Бомба запущена! Жизней: ${state.config.lives} ❤️. Первый ход у ${firstName} — слог «${state.syllable}»!`,
  );
}

function resetToLobby(state: BombState): void {
  state.phase = 'lobby';
  state.playerOrder = [];
  state.playerStates = {};
  state.activePlayerId = null;
  state.syllable = null;
  state.recentSyllables = [];
  state.liveTyping = '';
  state.usedWords.clear();
  state.recentWords = [];
  state.turnNumber = 0;
  state.successfulTurns = 0;
  state.turnStartedAtMs = 0;
  state.turnEndsAtMs = 0;
  state.lastAccepted = null;
  state.lastExplosion = null;
  state.winnerId = null;
}

function buildLeaderboard(state: BombState, players: readonly PartyPlayer[]): BombLeaderboardEntry[] {
  const playersById = new Map<string, PartyPlayer>();
  for (const p of players) playersById.set(p.playerId, p);

  const items: BombPlayerState[] =
    state.playerOrder.length > 0
      ? state.playerOrder
          .map((id) => state.playerStates[id])
          .filter((ps): ps is BombPlayerState => ps !== undefined)
      : players.map((p) => ({
          playerId: p.playerId,
          name: p.name,
          avatar: p.avatar,
          color: p.color,
          lives: state.config.lives,
          maxLives: state.config.lives + 1,
          alive: true,
          bonusLetters: [],
          wordsCount: 0,
          longestWord: null,
          streak: 0,
          bestStreak: 0,
          alphabetsCompleted: 0,
          eliminatedAtTurn: null,
        }));

  const sorted = [...items].sort((a, b) => {
    const aWin = state.winnerId !== null && a.playerId === state.winnerId ? 1 : 0;
    const bWin = state.winnerId !== null && b.playerId === state.winnerId ? 1 : 0;
    if (bWin !== aWin) return bWin - aWin;

    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (b.lives !== a.lives) return b.lives - a.lives;

    const aElim = a.eliminatedAtTurn ?? Number.MAX_SAFE_INTEGER;
    const bElim = b.eliminatedAtTurn ?? Number.MAX_SAFE_INTEGER;
    if (bElim !== aElim) return bElim - aElim;

    if (b.wordsCount !== a.wordsCount) return b.wordsCount - a.wordsCount;
    const aLen = a.longestWord?.length ?? 0;
    const bLen = b.longestWord?.length ?? 0;
    return bLen - aLen;
  });

  return sorted.map((ps, idx) => {
    const live = playersById.get(ps.playerId);
    return {
      rank: idx + 1,
      playerId: ps.playerId,
      name: live?.name ?? ps.name,
      avatar: live?.avatar ?? ps.avatar,
      color: live?.color ?? ps.color,
      alive: ps.alive,
      lives: ps.lives,
      wordsCount: ps.wordsCount,
      longestWord: ps.longestWord,
      bestStreak: ps.bestStreak,
      alphabetsCompleted: ps.alphabetsCompleted,
      isWinner: state.phase === 'finished' && state.winnerId === ps.playerId,
    };
  });
}

function handleTimeoutExplosion(
  state: BombState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  syncPlayerMetadata(state, players);

  const victimId = state.activePlayerId;
  const victim = victimId ? state.playerStates[victimId] : undefined;
  const currentSyllable = state.syllable ?? '—';

  if (victim) {
    victim.lives = Math.max(0, victim.lives - 1);
    victim.streak = 0;
    const eliminated = victim.lives <= 0;
    if (eliminated) {
      victim.alive = false;
      victim.eliminatedAtTurn = state.turnNumber;
    }

    state.lastExplosion = {
      id: ++state.eventSeq,
      playerId: victim.playerId,
      playerName: victim.name,
      avatar: victim.avatar,
      color: victim.color,
      syllable: currentSyllable,
      livesLeft: victim.lives,
      eliminated,
      atMs: nowMs,
    };

    if (eliminated) {
      pushSystemChat(
        `💥 БУМ! ${victim.name} не успел на слог «${currentSyllable}»! Игрок выбывает из игры!`,
      );
    } else {
      pushSystemChat(
        `💥 БУМ! ${victim.name} не успел на слог «${currentSyllable}»! Осталось жизней: ${victim.lives} ❤️`,
      );
    }
  }

  state.liveTyping = '';

  const aliveIds = getAlivePlayerIds(state);
  if (aliveIds.length <= 1) {
    state.phase = 'finished';
    state.winnerId = aliveIds[0] ?? null;
    state.activePlayerId = null;
    state.turnEndsAtMs = 0;

    const winner = state.winnerId ? state.playerStates[state.winnerId] : undefined;
    if (winner) {
      pushSystemChat(
        `🏆 Победа! ${winner.avatar} ${winner.name} пережил(а) все взрывы (${winner.wordsCount} слов)!`,
        'guess_ok',
      );
    } else {
      pushSystemChat('🏁 Партия завершена!');
    }
    return;
  }

  const nextPlayerId = findNextAlivePlayer(state, victimId);
  state.activePlayerId = nextPlayerId;
  state.syllable = pickNextSyllable(state);
  state.turnNumber += 1;
  state.turnStartedAtMs = nowMs;
  state.turnEndsAtMs = nowMs + getCurrentTurnSeconds(state) * 1_000;
}

export const bombEngine: PartyGameEngine<BombState> = {
  gameId: 'bomb',

  createInitialState(): BombState {
    return {
      phase: 'lobby',
      config: {
        lives: 3,
        difficulty: 'mix',
        startSeconds: 12,
      },
      playerOrder: [],
      playerStates: {},
      activePlayerId: null,
      syllable: null,
      recentSyllables: [],
      liveTyping: '',
      usedWords: new Set<string>(),
      recentWords: [],
      turnNumber: 0,
      successfulTurns: 0,
      turnStartedAtMs: 0,
      turnEndsAtMs: 0,
      eventSeq: 0,
      lastAccepted: null,
      lastExplosion: null,
      winnerId: null,
    };
  },

  onPlayersChanged(state, players): void {
    syncPlayerMetadata(state, players);
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat, broadcastCustom } = ctx;
    syncPlayerMetadata(state, players);

    switch (action) {
      case 'config':
      case 'set_config': {
        if (!isHost) {
          return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки можно менять только в лобби.', status: 400 };
        }

        if (payload['lives'] !== undefined) {
          const lives = Number(payload['lives']);
          if (!VALID_LIVES.has(lives)) {
            return { ok: false, error: 'Количество жизней должно быть 2, 3 или 4.', status: 400 };
          }
          state.config.lives = lives as 2 | 3 | 4;
        }

        if (payload['difficulty'] !== undefined) {
          const diff = payload['difficulty'];
          if (typeof diff !== 'string' || !(VALID_DIFFICULTIES as readonly string[]).includes(diff)) {
            return { ok: false, error: 'Сложность слогов: easy, hard или mix.', status: 400 };
          }
          state.config.difficulty = diff as BombDifficulty;
        }

        if (payload['startSeconds'] !== undefined) {
          const secs = Number(payload['startSeconds']);
          if (!VALID_START_SECONDS.has(secs)) {
            return { ok: false, error: 'Стартовое время хода: 10, 12 или 15 секунд.', status: 400 };
          }
          state.config.startSeconds = secs as 10 | 12 | 15;
        }

        return { ok: true };
      }

      case 'start': {
        if (!isHost) {
          return { ok: false, error: 'Запустить игру может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Игра уже идёт.', status: 400 };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для «Бомбы в словах» нужно минимум 2 игрока!', status: 400 };
        }
        startNewGame(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'typing': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Игра сейчас не идёт.', status: 400 };
        }
        if (playerId !== state.activePlayerId) {
          return { ok: false, error: 'Бомба сейчас у другого игрока.', status: 403 };
        }
        const rawText = typeof payload['text'] === 'string' ? payload['text'] : '';
        const cleaned = rawText.replace(/[\r\n\t]+/g, '').slice(0, MAX_TYPING_LENGTH);
        state.liveTyping = cleaned;
        broadcastCustom?.('bomb_typing', { playerId, text: cleaned });
        return { ok: true };
      }

      case 'submit_word': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Игра сейчас не идёт.', status: 400 };
        }
        if (playerId !== state.activePlayerId) {
          return { ok: false, error: 'Сейчас бомба у другого игрока!', status: 403 };
        }
        if (!state.syllable) {
          return { ok: false, error: 'Слог раунда не задан.', status: 400 };
        }

        const ps = state.playerStates[playerId];
        if (!ps || !ps.alive) {
          return { ok: false, error: 'Выбывшие игроки не могут отправлять слова.', status: 403 };
        }

        const rawWord = typeof payload['word'] === 'string' ? payload['word'] : '';
        const normalized = normalizeBombWord(rawWord);
        const verdict = validateBombWord(normalized, state.syllable, state.usedWords);
        if (!verdict.ok) {
          return { ok: false, error: verdict.error, status: 400 };
        }

        const matchedSyllable = state.syllable;
        state.usedWords.add(normalized);
        state.recentWords.unshift(normalized);
        if (state.recentWords.length > MAX_RECENT_WORDS) {
          state.recentWords.length = MAX_RECENT_WORDS;
        }

        ps.wordsCount += 1;
        ps.streak += 1;
        if (ps.streak > ps.bestStreak) {
          ps.bestStreak = ps.streak;
        }
        if (ps.longestWord === null || normalized.length > ps.longestWord.length) {
          ps.longestWord = normalized;
        }

        const newBonusLetters: string[] = [];
        const uniqueUpper = new Set(Array.from(normalized.toUpperCase()));
        for (const ch of uniqueUpper) {
          if (BONUS_ALPHABET_SET.has(ch) && !ps.bonusLetters.includes(ch)) {
            ps.bonusLetters.push(ch);
            newBonusLetters.push(ch);
          }
        }

        let healedLife = false;
        if (ps.bonusLetters.length >= BOMB_BONUS_ALPHABET.length) {
          ps.bonusLetters = [];
          ps.alphabetsCompleted += 1;
          const maxLives = state.config.lives + 1;
          if (ps.lives < maxLives) {
            ps.lives += 1;
            healedLife = true;
            pushSystemChat(
              `💖 ${ps.name} собрал(а) весь алфавит и восстановил(а) +1 ❤️ (теперь ${ps.lives})!`,
              'guess_ok',
            );
          } else {
            pushSystemChat(`✨ ${ps.name} собрал(а) весь бонусный алфавит!`, 'guess_ok');
          }
        }

        state.lastAccepted = {
          id: ++state.eventSeq,
          playerId: ps.playerId,
          playerName: ps.name,
          avatar: ps.avatar,
          color: ps.color,
          word: normalized,
          syllable: matchedSyllable,
          newBonusLetters,
          healedLife,
          atMs: nowMs,
        };

        state.successfulTurns += 1;
        state.turnNumber += 1;
        state.liveTyping = '';

        const nextPlayerId = findNextAlivePlayer(state, playerId);
        state.activePlayerId = nextPlayerId;
        state.syllable = pickNextSyllable(state);
        state.turnStartedAtMs = nowMs;
        state.turnEndsAtMs = nowMs + getCurrentTurnSeconds(state) * 1_000;

        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) {
          return { ok: false, error: 'Начать реванш может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после окончания партии.', status: 400 };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для реванша нужно минимум 2 игрока!', status: 400 };
        }
        startNewGame(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) {
          return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        }
        resetToLobby(state);
        pushSystemChat('🔄 Хост вернул комнату в лобби.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие: ${action}`, status: 400 };
    }
  },

  onTick(state, ctx) {
    if (state.phase !== 'playing') return false;
    if (state.turnEndsAtMs > 0 && ctx.nowMs >= state.turnEndsAtMs) {
      handleTimeoutExplosion(state, ctx.players, ctx.nowMs, ctx.pushSystemChat);
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, playerId, players): BombSanitizedState {
    const playersById = new Map<string, PartyPlayer>();
    for (const p of players) playersById.set(p.playerId, p);

    const publicPlayers: BombPublicPlayer[] =
      state.phase === 'lobby'
        ? players.map((p) => ({
            playerId: p.playerId,
            name: p.name,
            avatar: p.avatar,
            color: p.color,
            connected: p.connectedCount > 0,
            lives: state.config.lives,
            maxLives: state.config.lives + 1,
            alive: true,
            bonusLetters: [],
            wordsCount: 0,
            longestWord: null,
            streak: 0,
            bestStreak: 0,
            alphabetsCompleted: 0,
            isActive: false,
          }))
        : state.playerOrder
            .map((id) => state.playerStates[id])
            .filter((ps): ps is BombPlayerState => ps !== undefined)
            .map((ps) => {
              const live = playersById.get(ps.playerId);
              return {
                playerId: ps.playerId,
                name: live?.name ?? ps.name,
                avatar: live?.avatar ?? ps.avatar,
                color: live?.color ?? ps.color,
                connected: (live?.connectedCount ?? 0) > 0,
                lives: ps.lives,
                maxLives: ps.maxLives,
                alive: ps.alive,
                bonusLetters: [...ps.bonusLetters],
                wordsCount: ps.wordsCount,
                longestWord: ps.longestWord,
                streak: ps.streak,
                bestStreak: ps.bestStreak,
                alphabetsCompleted: ps.alphabetsCompleted,
                isActive: state.phase === 'playing' && state.activePlayerId === ps.playerId,
              };
            });

    return {
      phase: state.phase,
      config: { ...state.config },
      playerOrder: [...state.playerOrder],
      players: publicPlayers,
      bonusAlphabet: BOMB_BONUS_ALPHABET,
      activePlayerId: state.activePlayerId,
      isMyTurn: state.phase === 'playing' && playerId !== null && playerId === state.activePlayerId,
      syllable: state.phase === 'playing' ? state.syllable : null,
      liveTyping: state.phase === 'playing' ? state.liveTyping : '',
      turnNumber: state.turnNumber,
      successfulTurns: state.successfulTurns,
      currentTurnSeconds: getCurrentTurnSeconds(state),
      turnStartedAtMs: state.turnStartedAtMs,
      turnEndsAtMs: state.turnEndsAtMs,
      usedWordsCount: state.usedWords.size,
      recentWords: [...state.recentWords],
      lastAccepted: state.lastAccepted
        ? {
            ...state.lastAccepted,
            newBonusLetters: [...state.lastAccepted.newBonusLetters],
          }
        : null,
      lastExplosion: state.lastExplosion ? { ...state.lastExplosion } : null,
      winnerId: state.winnerId,
      leaderboard: buildLeaderboard(state, players),
    };
  },
};
