import { randomBytes } from 'node:crypto';
import { DRAW_WORDS } from './data-words.js';
import {
  editDistance,
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type DrawPack = 'all' | 'easy' | 'medium' | 'gamer';
export type DrawPhase = 'lobby' | 'pick_word' | 'drawing' | 'round_end' | 'finished';
export type DrawRoundEndReason = 'all_guessed' | 'timeout' | null;

export interface DrawConfig {
  pack: DrawPack;
  roundsPerPlayer: number;
  drawSeconds: number;
}

export interface DrawStroke {
  id: string;
  color: string;
  size: number;
  pts: [number, number][];
}

export interface DrawLeaderboardEntry {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  roundPoints: number;
  rank: number;
}

export interface DrawState {
  phase: DrawPhase;
  config: DrawConfig;
  turnOrder: string[];
  turnIndex: number;
  totalTurns: number;
  roundNumber: number;
  drawerId: string | null;
  wordChoices: [string, string, string] | null;
  word: string | null;
  usedWords: Set<string>;
  strokes: DrawStroke[];
  strokeSeq: number;
  revealedIndices: number[];
  hintStage: 0 | 1 | 2;
  guessedIds: string[];
  scores: Record<string, number>;
  roundPoints: Record<string, number>;
  roundEndReason: DrawRoundEndReason;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
}

export interface DrawPublicState {
  phase: DrawPhase;
  config: DrawConfig;
  drawerId: string | null;
  turnIndex: number;
  turnNumber: number;
  totalTurns: number;
  roundNumber: number;
  totalRounds: number;
  wordChoices: [string, string, string] | null;
  word: string | null;
  wordMask: string | null;
  wordLength: number;
  wordPartLengths: number[];
  strokes: DrawStroke[];
  maxStrokes: number;
  hintStage: 0 | 1 | 2;
  guessedIds: string[];
  scores: Record<string, number>;
  roundPoints: Record<string, number>;
  leaderboard: DrawLeaderboardEntry[];
  roundEndReason: DrawRoundEndReason;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
  isDrawer: boolean;
  hasGuessed: boolean;
}

const VALID_PACKS: readonly DrawPack[] = ['all', 'easy', 'medium', 'gamer'];
const VALID_ROUNDS_PER_PLAYER = new Set([1, 2]);
const VALID_DRAW_SECONDS = new Set([60, 80, 100]);

const PICK_WORD_SECONDS = 15;
const ROUND_END_SECONDS = 7;
const MAX_STROKES = 350;
const MAX_POINTS_PER_STROKE = 600;
const DRAWER_POINTS_PER_GUESSER = 150;
const COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const LETTER_RE = /[а-яёa-z0-9]/i;

const ALL_DRAW_WORDS: readonly string[] = Array.from(
  new Set([...DRAW_WORDS.easy, ...DRAW_WORDS.medium, ...DRAW_WORDS.gamer]),
);

function getPackWords(pack: DrawPack): readonly string[] {
  if (pack === 'all') return ALL_DRAW_WORDS;
  return DRAW_WORDS[pack];
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}

function clamp01(n: number): number {
  if (n <= 0) return 0;
  if (n >= 1) return 1;
  return n;
}

function findPlayerName(players: readonly PartyPlayer[], playerId: string | null): string {
  if (!playerId) return 'Игрок';
  return players.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function ensureScores(state: DrawState, players: readonly PartyPlayer[]): void {
  for (const p of players) {
    if (state.scores[p.playerId] === undefined) {
      state.scores[p.playerId] = 0;
    }
  }
}

function buildLeaderboard(state: DrawState, players: readonly PartyPlayer[]): DrawLeaderboardEntry[] {
  const sorted = [...players].sort((a, b) => {
    const diff = (state.scores[b.playerId] ?? 0) - (state.scores[a.playerId] ?? 0);
    if (diff !== 0) return diff;
    return a.joinedAtMs - b.joinedAtMs;
  });

  const out: DrawLeaderboardEntry[] = [];
  let prevScore: number | null = null;
  let prevRank = 1;
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i]!;
    const score = state.scores[p.playerId] ?? 0;
    const rank = prevScore !== null && score === prevScore ? prevRank : i + 1;
    prevScore = score;
    prevRank = rank;
    out.push({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score,
      roundPoints: state.roundPoints[p.playerId] ?? 0,
      rank,
    });
  }
  return out;
}

function getRevealableIndices(word: string): number[] {
  const chars = Array.from(word);
  const indices: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch !== undefined && LETTER_RE.test(ch)) {
      indices.push(i);
    }
  }
  return indices;
}

function buildWordMask(word: string, revealedIndices: readonly number[]): string {
  const revealed = new Set(revealedIndices);
  const chars = Array.from(word);
  const parts: string[] = [];
  let current: string[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    if (ch === ' ') {
      if (current.length > 0) {
        parts.push(current.join(' '));
        current = [];
      }
      continue;
    }
    if (!LETTER_RE.test(ch) || revealed.has(i)) {
      current.push(ch.toUpperCase());
    } else {
      current.push('_');
    }
  }
  if (current.length > 0) {
    parts.push(current.join(' '));
  }
  return parts.join('   ');
}

function drawThreeWordChoices(state: DrawState): [string, string, string] {
  const pool = getPackWords(state.config.pack);
  let available = pool.filter((w) => !state.usedWords.has(w));
  if (available.length < 3) {
    state.usedWords.clear();
    available = [...pool];
  }
  const picked = shuffleArray(available).slice(0, 3);
  const w0 = picked[0] ?? pool[0] ?? 'кот';
  const w1 = picked[1] ?? pool[1] ?? 'дом';
  const w2 = picked[2] ?? pool[2] ?? 'луна';
  return [w0, w1, w2];
}

function resolveDrawerId(state: DrawState, players: readonly PartyPlayer[]): string | null {
  if (state.turnOrder.length === 0) {
    return players[0]?.playerId ?? null;
  }
  const candidate = state.turnOrder[state.turnIndex % state.turnOrder.length];
  if (candidate && players.some((p) => p.playerId === candidate)) {
    return candidate;
  }
  if (players.length === 0) return candidate ?? null;
  return players[state.turnIndex % players.length]?.playerId ?? null;
}

function startPickWordPhase(
  state: DrawState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const orderLen = Math.max(1, state.turnOrder.length);
  state.phase = 'pick_word';
  state.roundNumber = Math.floor(state.turnIndex / orderLen) + 1;
  state.drawerId = resolveDrawerId(state, players);
  state.wordChoices = drawThreeWordChoices(state);
  state.word = null;
  state.strokes = [];
  state.strokeSeq = 0;
  state.revealedIndices = [];
  state.hintStage = 0;
  state.guessedIds = [];
  state.roundPoints = {};
  state.roundEndReason = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + PICK_WORD_SECONDS * 1000;

  const drawerName = findPlayerName(players, state.drawerId);
  pushSystemChat(`🎨 Раунд ${state.roundNumber}/${state.config.roundsPerPlayer}: ${drawerName} выбирает слово...`);
}

function startDrawingPhase(
  state: DrawState,
  wordIndex: 0 | 1 | 2,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const choices = state.wordChoices;
  const chosen = choices ? choices[wordIndex] : 'кот';
  state.usedWords.add(chosen);
  state.word = chosen;
  state.wordChoices = null;
  state.phase = 'drawing';
  state.strokes = [];
  state.strokeSeq = 0;
  state.revealedIndices = [];
  state.hintStage = 0;
  state.guessedIds = [];
  state.roundPoints = {};
  state.roundEndReason = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.drawSeconds * 1000;

  const drawerName = findPlayerName(players, state.drawerId);
  pushSystemChat(`🖌️ ${drawerName} начал(а) рисовать! Пишите догадки прямо в чат.`);
}

function enterRoundEndPhase(
  state: DrawState,
  reason: 'all_guessed' | 'timeout',
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'round_end';
  state.roundEndReason = reason;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + ROUND_END_SECONDS * 1000;

  const wordText = state.word ?? '—';
  if (reason === 'all_guessed') {
    pushSystemChat(`🏆 Все угадали слово! Это было «${wordText}».`);
  } else {
    pushSystemChat(`⏱️ Время вышло! Загаданное слово: «${wordText}».`);
  }
}

function advanceAfterRoundEnd(
  state: DrawState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.turnIndex += 1;
  if (state.turnIndex >= state.totalTurns || players.length < 2) {
    state.phase = 'finished';
    state.drawerId = null;
    state.wordChoices = null;
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = 0;
    const board = buildLeaderboard(state, players);
    const leader = board[0];
    if (leader) {
      pushSystemChat(`🏁 Игра завершена! Победитель: ${leader.name} (${leader.score} очк.)!`);
    } else {
      pushSystemChat('🏁 Игра завершена!');
    }
    return;
  }
  startPickWordPhase(state, players, nowMs, pushSystemChat);
}

function startNewGame(
  state: DrawState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.turnOrder = shuffleArray(players.map((p) => p.playerId));
  state.turnIndex = 0;
  state.totalTurns = state.turnOrder.length * state.config.roundsPerPlayer;
  state.roundNumber = 1;
  state.usedWords.clear();
  state.scores = {};
  ensureScores(state, players);
  startPickWordPhase(state, players, nowMs, pushSystemChat);
}

function resetToLobby(state: DrawState, players: readonly PartyPlayer[]): void {
  state.phase = 'lobby';
  state.turnOrder = [];
  state.turnIndex = 0;
  state.totalTurns = 0;
  state.roundNumber = 0;
  state.drawerId = null;
  state.wordChoices = null;
  state.word = null;
  state.usedWords.clear();
  state.strokes = [];
  state.strokeSeq = 0;
  state.revealedIndices = [];
  state.hintStage = 0;
  state.guessedIds = [];
  state.scores = {};
  state.roundPoints = {};
  state.roundEndReason = null;
  state.phaseStartedAtMs = 0;
  state.phaseEndsAtMs = 0;
  ensureScores(state, players);
}

function isSpoilerText(guessNorm: string, wordNorm: string): boolean {
  if (!guessNorm || !wordNorm) return false;
  if (guessNorm === wordNorm) return true;
  if (wordNorm.length >= 4 && guessNorm.includes(wordNorm)) return true;
  if (wordNorm.length >= 4 && editDistance(guessNorm, wordNorm, 2) <= 2) return true;
  return false;
}

function evaluateGuess(
  state: DrawState,
  player: PartyPlayer,
  text: string,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): 'guessed' | 'close' | 'spoiler_blocked' | 'miss' {
  if (state.phase !== 'drawing' || !state.word) return 'miss';

  const wordNorm = normalizeGuessText(state.word);
  const guessNorm = normalizeGuessText(text);
  if (!guessNorm || !wordNorm) return 'miss';

  const isDrawer = player.playerId === state.drawerId;
  const alreadyGuessed = state.guessedIds.includes(player.playerId);

  if (isDrawer || alreadyGuessed) {
    return isSpoilerText(guessNorm, wordNorm) ? 'spoiler_blocked' : 'miss';
  }

  const dist = guessNorm === wordNorm ? 0 : editDistance(guessNorm, wordNorm, 2);
  const isExactOrNear = dist === 0 || (wordNorm.length >= 5 && dist <= 1);

  if (isExactOrNear) {
    ensureScores(state, players);
    const totalMs = Math.max(1, state.config.drawSeconds * 1000);
    const remainingMs = Math.max(0, state.phaseEndsAtMs - nowMs);
    const remainingRatio = clamp01(remainingMs / totalMs);
    const firstBonus = state.guessedIds.length === 0 ? 100 : 0;
    const pts = Math.max(150, Math.round(600 * remainingRatio) + firstBonus);

    state.guessedIds.push(player.playerId);
    state.scores[player.playerId] = (state.scores[player.playerId] ?? 0) + pts;
    state.roundPoints[player.playerId] = (state.roundPoints[player.playerId] ?? 0) + pts;

    if (state.drawerId) {
      state.scores[state.drawerId] = (state.scores[state.drawerId] ?? 0) + DRAWER_POINTS_PER_GUESSER;
      state.roundPoints[state.drawerId] =
        (state.roundPoints[state.drawerId] ?? 0) + DRAWER_POINTS_PER_GUESSER;
    }

    pushSystemChat(`🎉 ${player.name} угадал слово! (+${pts})`, 'guess_ok');

    const nonDrawers = players.filter((p) => p.playerId !== state.drawerId);
    if (nonDrawers.length > 0 && nonDrawers.every((p) => state.guessedIds.includes(p.playerId))) {
      enterRoundEndPhase(state, 'all_guessed', nowMs, pushSystemChat);
    }
    return 'guessed';
  }

  if (wordNorm.length >= 4 && dist <= 2) {
    pushSystemChat(`🔥 ${player.name} очень близко!`, 'guess_close');
    return 'close';
  }

  return 'miss';
}

function parseStrokePayload(
  payload: Record<string, unknown>,
  state: DrawState,
): { ok: true; stroke: DrawStroke } | { ok: false; error: string } {
  const rawColor = payload['color'];
  if (typeof rawColor !== 'string' || !COLOR_RE.test(rawColor.trim())) {
    return { ok: false, error: 'Некорректный цвет кисти (ожидается hex).' };
  }
  const color = rawColor.trim();

  const rawSize = payload['size'];
  if (typeof rawSize !== 'number' || !Number.isFinite(rawSize) || rawSize <= 0) {
    return { ok: false, error: 'Некорректный размер кисти.' };
  }
  const size = round4(Math.min(64, Math.max(0.001, rawSize)));

  const rawPts = payload['pts'];
  if (!Array.isArray(rawPts) || rawPts.length === 0) {
    return { ok: false, error: 'Штрих должен содержать хотя бы одну точку.' };
  }

  const parsedPts: [number, number][] = [];
  for (const item of rawPts) {
    if (!Array.isArray(item) || item.length < 2) {
      return { ok: false, error: 'Некорректный формат точки штриха.' };
    }
    const x = item[0];
    const y = item[1];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
      return { ok: false, error: 'Координаты точки должны быть числами.' };
    }
    parsedPts.push([round4(clamp01(x)), round4(clamp01(y))]);
  }

  let pts = parsedPts;
  if (parsedPts.length > MAX_POINTS_PER_STROKE) {
    const downsampled: [number, number][] = [];
    const lastIdx = parsedPts.length - 1;
    for (let i = 0; i < MAX_POINTS_PER_STROKE; i++) {
      const idx = Math.round((i * lastIdx) / (MAX_POINTS_PER_STROKE - 1));
      const pt = parsedPts[idx];
      if (pt) downsampled.push(pt);
    }
    pts = downsampled;
  }

  const rawId = payload['id'];
  const id =
    typeof rawId === 'string' && rawId.trim().length > 0 && rawId.trim().length <= 32
      ? rawId.trim()
      : `${state.turnIndex}-${++state.strokeSeq}-${randomBytes(2).toString('hex')}`;

  return {
    ok: true,
    stroke: { id, color, size, pts },
  };
}

function revealOneRandomLetter(state: DrawState): boolean {
  if (!state.word) return false;
  const candidates = getRevealableIndices(state.word).filter((idx) => !state.revealedIndices.includes(idx));
  if (candidates.length === 0) return false;
  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  if (pick === undefined) return false;
  state.revealedIndices.push(pick);
  return true;
}

export const drawEngine: PartyGameEngine<DrawState> = {
  gameId: 'draw',

  createInitialState(): DrawState {
    return {
      phase: 'lobby',
      config: {
        pack: 'all',
        roundsPerPlayer: 2,
        drawSeconds: 80,
      },
      turnOrder: [],
      turnIndex: 0,
      totalTurns: 0,
      roundNumber: 0,
      drawerId: null,
      wordChoices: null,
      word: null,
      usedWords: new Set<string>(),
      strokes: [],
      strokeSeq: 0,
      revealedIndices: [],
      hintStage: 0,
      guessedIds: [],
      scores: {},
      roundPoints: {},
      roundEndReason: null,
      phaseStartedAtMs: 0,
      phaseEndsAtMs: 0,
    };
  },

  onPlayersChanged(state, players): void {
    ensureScores(state, players);
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat, broadcastCustom } = ctx;
    ensureScores(state, players);

    switch (action) {
      case 'set_config': {
        if (!isHost) return { ok: false, error: 'Менять настройки может только хост.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки доступны только в лобби.', status: 400 };
        }
        if (payload['pack'] !== undefined) {
          const pack = payload['pack'];
          if (typeof pack !== 'string' || !(VALID_PACKS as readonly string[]).includes(pack)) {
            return { ok: false, error: 'Неизвестный словарь слов.', status: 400 };
          }
          state.config.pack = pack as DrawPack;
        }
        if (payload['roundsPerPlayer'] !== undefined) {
          const rpp = payload['roundsPerPlayer'];
          if (typeof rpp !== 'number' || !VALID_ROUNDS_PER_PLAYER.has(rpp)) {
            return { ok: false, error: 'Количество раундов на игрока: 1 или 2.', status: 400 };
          }
          state.config.roundsPerPlayer = rpp;
        }
        if (payload['drawSeconds'] !== undefined) {
          const sec = payload['drawSeconds'];
          if (typeof sec !== 'number' || !VALID_DRAW_SECONDS.has(sec)) {
            return { ok: false, error: 'Время рисования: 60, 80 или 100 секунд.', status: 400 };
          }
          state.config.drawSeconds = sec;
        }
        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Игра уже идёт.', status: 400 };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для игры нужно минимум 2 игрока.', status: 400 };
        }
        startNewGame(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'pick_word': {
        if (state.phase !== 'pick_word') {
          return { ok: false, error: 'Сейчас не фаза выбора слова.', status: 400 };
        }
        if (playerId !== state.drawerId) {
          return { ok: false, error: 'Слово выбирает только текущий художник.', status: 403 };
        }
        const wordIndex = payload['wordIndex'];
        if (wordIndex !== 0 && wordIndex !== 1 && wordIndex !== 2) {
          return { ok: false, error: 'Выбери индекс слова: 0, 1 или 2.', status: 400 };
        }
        startDrawingPhase(state, wordIndex, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'stroke': {
        if (state.phase !== 'drawing') {
          return { ok: false, error: 'Рисовать можно только во время фазы рисования.', status: 400 };
        }
        if (playerId !== state.drawerId) {
          return { ok: false, error: 'Рисовать может только текущий художник.', status: 403 };
        }
        if (state.strokes.length >= MAX_STROKES) {
          return {
            ok: false,
            error: `Достигнут лимит штрихов (${MAX_STROKES}) за раунд.`,
            status: 400,
          };
        }
        const parsed = parseStrokePayload(payload, state);
        if (!parsed.ok) return { ok: false, error: parsed.error, status: 400 };
        state.strokes.push(parsed.stroke);
        broadcastCustom?.('draw_stroke', parsed.stroke);
        return { ok: true };
      }

      case 'undo': {
        if (state.phase !== 'drawing') {
          return { ok: false, error: 'Отменить штрих можно только во время рисования.', status: 400 };
        }
        if (playerId !== state.drawerId) {
          return { ok: false, error: 'Отменять штрихи может только текущий художник.', status: 403 };
        }
        if (state.strokes.length > 0) {
          state.strokes.pop();
        }
        broadcastCustom?.('draw_clear_reload', { strokes: state.strokes });
        return { ok: true };
      }

      case 'clear': {
        if (state.phase !== 'drawing') {
          return { ok: false, error: 'Очистить холст можно только во время рисования.', status: 400 };
        }
        if (playerId !== state.drawerId) {
          return { ok: false, error: 'Очищать холст может только текущий художник.', status: 403 };
        }
        state.strokes = [];
        broadcastCustom?.('draw_clear_reload', { strokes: state.strokes });
        return { ok: true };
      }

      case 'guess': {
        if (state.phase !== 'drawing') {
          return { ok: false, error: 'Угадывать можно только во время рисования.', status: 400 };
        }
        if (playerId === state.drawerId) {
          return { ok: false, error: 'Художник не может угадывать своё слово.', status: 403 };
        }
        if (state.guessedIds.includes(playerId)) {
          return { ok: false, error: 'Ты уже угадал это слово!', status: 400 };
        }
        const rawText = payload['text'];
        if (typeof rawText !== 'string' || rawText.trim().length === 0) {
          return { ok: false, error: 'Введи вариант слова.', status: 400 };
        }
        const player = players.find((p) => p.playerId === playerId);
        if (!player) return { ok: false, error: 'Игрок не найден.', status: 404 };
        evaluateGuess(state, player, rawText.trim().slice(0, 180), players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Переключить раунд может только хост.', status: 403 };
        if (state.phase !== 'round_end') {
          return { ok: false, error: 'Перейти дальше можно только на экране итогов раунда.', status: 400 };
        }
        advanceAfterRoundEnd(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Начать реванш может только хост.', status: 403 };
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после завершения игры.', status: 400 };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для реванша нужно минимум 2 игрока.', status: 400 };
        }
        startNewGame(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Вернуться в лобби может только хост.', status: 403 };
        resetToLobby(state, players);
        pushSystemChat('🔄 Хост вернул комнату в лобби.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие: ${action}`, status: 400 };
    }
  },

  onChatMessage(state, ctx) {
    if (state.phase !== 'drawing' || !state.word) return;
    const outcome = evaluateGuess(
      state,
      ctx.player,
      ctx.text,
      ctx.players,
      ctx.nowMs,
      ctx.pushSystemChat,
    );
    if (outcome === 'guessed' || outcome === 'close') {
      return { intercept: true, changed: true };
    }
    if (outcome === 'spoiler_blocked') {
      return { intercept: true, changed: false };
    }
    return;
  },

  onTick(state, ctx) {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'pick_word') {
      if (nowMs >= state.phaseEndsAtMs) {
        startDrawingPhase(state, 0, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'drawing') {
      if (nowMs >= state.phaseEndsAtMs) {
        enterRoundEndPhase(state, 'timeout', nowMs, pushSystemChat);
        return true;
      }
      if (!state.word) return false;

      const totalMs = Math.max(1, state.config.drawSeconds * 1000);
      const remainingRatio = (state.phaseEndsAtMs - nowMs) / totalMs;
      const revealableCount = getRevealableIndices(state.word).length;
      let changed = false;

      if (remainingRatio <= 0.5 && state.hintStage < 1) {
        state.hintStage = 1;
        if (revealableCount >= 2 && revealOneRandomLetter(state)) {
          pushSystemChat('💡 Подсказка: открыта буква в загаданном слове!');
          changed = true;
        }
      }

      if (remainingRatio <= 0.25 && state.hintStage < 2) {
        state.hintStage = 2;
        if (revealableCount >= 5 && revealOneRandomLetter(state)) {
          pushSystemChat('💡 Подсказка: открыта ещё одна буква!');
          changed = true;
        }
      }

      return changed;
    }

    if (state.phase === 'round_end') {
      if (nowMs >= state.phaseEndsAtMs) {
        advanceAfterRoundEnd(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): DrawPublicState {
    const isDrawer = playerId !== null && playerId === state.drawerId;
    const hasGuessed = playerId !== null && state.guessedIds.includes(playerId);

    const canSeeWord =
      state.phase === 'round_end' ||
      state.phase === 'finished' ||
      (state.phase === 'drawing' && (isDrawer || hasGuessed));

    const wordChoices =
      state.phase === 'pick_word' && isDrawer && state.wordChoices
        ? ([...state.wordChoices] as [string, string, string])
        : null;

    const word = canSeeWord ? state.word : null;
    const showMask =
      state.word !== null &&
      (state.phase === 'drawing' || state.phase === 'round_end' || state.phase === 'finished');

    const wordMask = showMask && state.word ? buildWordMask(state.word, state.revealedIndices) : null;
    const wordPartLengths =
      showMask && state.word
        ? state.word
            .split(' ')
            .filter((part) => part.length > 0)
            .map((part) => Array.from(part).length)
        : [];
    const wordLength = wordPartLengths.reduce((acc, n) => acc + n, 0);

    return {
      phase: state.phase,
      config: { ...state.config },
      drawerId: state.drawerId,
      turnIndex: state.turnIndex,
      turnNumber: state.phase === 'lobby' ? 0 : Math.min(state.turnIndex + 1, state.totalTurns),
      totalTurns: state.totalTurns,
      roundNumber: state.roundNumber,
      totalRounds: state.config.roundsPerPlayer,
      wordChoices,
      word,
      wordMask,
      wordLength,
      wordPartLengths,
      strokes: state.strokes,
      maxStrokes: MAX_STROKES,
      hintStage: state.hintStage,
      guessedIds: [...state.guessedIds],
      scores: { ...state.scores },
      roundPoints: { ...state.roundPoints },
      leaderboard: buildLeaderboard(state, players),
      roundEndReason: state.roundEndReason,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      isDrawer,
      hasGuessed,
    };
  },
};
