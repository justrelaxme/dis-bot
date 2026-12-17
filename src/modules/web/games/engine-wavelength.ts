import { WAVELENGTH_SPECTRUMS, type WavelengthSpectrum } from './data-words.js';
import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type WavelengthPhase = 'lobby' | 'clue' | 'guess' | 'reveal' | 'finished';
export type WavelengthZone = 'bullseye' | 'close' | 'near' | 'miss';

export interface WavelengthConfig {
  rounds: number;
  clueSeconds: number;
  guessSeconds: number;
}

export interface WavelengthGuessResult {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  guess: number | null;
  diff: number | null;
  points: number;
  zone: WavelengthZone;
  label: string;
  locked: boolean;
}

export interface WavelengthRoundHistoryEntry {
  roundNumber: number;
  psychicId: string | null;
  psychicName: string;
  spectrum: WavelengthSpectrum;
  clue: string;
  target: number;
  psychicPoints: number;
  bestPoints: number;
}

export interface WavelengthLeaderboardEntry {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  roundPoints: number;
  rank: number;
}

export interface WavelengthState {
  phase: WavelengthPhase;
  config: WavelengthConfig;
  psychicOrder: string[];
  roundIndex: number;
  psychicId: string | null;
  spectrum: WavelengthSpectrum | null;
  usedSpectrumIndices: Set<number>;
  target: number | null;
  clue: string | null;
  clueTimedOut: boolean;
  dials: Record<string, number>;
  lockedIds: string[];
  roundResults: WavelengthGuessResult[];
  psychicPoints: number;
  roundPoints: Record<string, number>;
  scores: Record<string, number>;
  history: WavelengthRoundHistoryEntry[];
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
}

export interface WavelengthPublicState {
  phase: WavelengthPhase;
  config: WavelengthConfig;
  roundNumber: number;
  totalRounds: number;
  psychicId: string | null;
  isPsychic: boolean;
  spectrum: WavelengthSpectrum | null;
  clue: string | null;
  target: number | null;
  dials: Record<string, number>;
  lockedIds: string[];
  hasLocked: boolean;
  myDial: number | null;
  roundResults: WavelengthGuessResult[];
  psychicPoints: number;
  roundPoints: Record<string, number>;
  scores: Record<string, number>;
  leaderboard: WavelengthLeaderboardEntry[];
  history: WavelengthRoundHistoryEntry[];
  zones: {
    bullseye: number;
    close: number;
    near: number;
  };
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
}

const VALID_ROUNDS = new Set([6, 8, 12]);
const VALID_CLUE_SECONDS = new Set([45, 60]);
const VALID_GUESS_SECONDS = new Set([30, 45]);

const REVEAL_SECONDS = 11;
const MAX_CLUE_LENGTH = 50;
const ZONE_BULLSEYE = 4;
const ZONE_CLOSE = 10;
const ZONE_NEAR = 16;

function findPlayerName(players: readonly PartyPlayer[], playerId: string | null): string {
  if (!playerId) return 'Игрок';
  return players.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function clampDial(value: number): number {
  const clamped = Math.min(100, Math.max(0, value));
  return Math.round(clamped);
}

function randomTarget(): number {
  return 10 + Math.floor(Math.random() * 81);
}

function scoreGuess(
  guess: number,
  target: number,
): { diff: number; points: number; zone: WavelengthZone; label: string } {
  const diff = Math.abs(guess - target);
  if (diff <= ZONE_BULLSEYE) {
    return { diff, points: 4, zone: 'bullseye', label: '🎯 Яблочко! (+4 очка)' };
  }
  if (diff <= ZONE_CLOSE) {
    return { diff, points: 3, zone: 'close', label: '🔥 Очень близко (+3 очка)' };
  }
  if (diff <= ZONE_NEAR) {
    return { diff, points: 2, zone: 'near', label: '👍 В зоне (+2 очка)' };
  }
  return { diff, points: 0, zone: 'miss', label: '💨 Мимо (0)' };
}

function ensureScores(state: WavelengthState, players: readonly PartyPlayer[]): void {
  for (const p of players) {
    if (state.scores[p.playerId] === undefined) {
      state.scores[p.playerId] = 0;
    }
  }
}

function buildLeaderboard(
  state: WavelengthState,
  players: readonly PartyPlayer[],
): WavelengthLeaderboardEntry[] {
  const sorted = [...players].sort((a, b) => {
    const diff = (state.scores[b.playerId] ?? 0) - (state.scores[a.playerId] ?? 0);
    if (diff !== 0) return diff;
    return a.joinedAtMs - b.joinedAtMs;
  });

  const out: WavelengthLeaderboardEntry[] = [];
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

function drawUnusedSpectrum(state: WavelengthState): WavelengthSpectrum {
  const total = WAVELENGTH_SPECTRUMS.length;
  let availableIndices: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!state.usedSpectrumIndices.has(i)) availableIndices.push(i);
  }
  if (availableIndices.length === 0) {
    state.usedSpectrumIndices.clear();
    availableIndices = Array.from({ length: total }, (_, i) => i);
  }
  const chosenIdx = availableIndices[Math.floor(Math.random() * availableIndices.length)] ?? 0;
  state.usedSpectrumIndices.add(chosenIdx);
  return WAVELENGTH_SPECTRUMS[chosenIdx] ?? { left: 'Холодное', right: 'Горячее' };
}

function resolvePsychicId(state: WavelengthState, players: readonly PartyPlayer[]): string | null {
  if (state.psychicOrder.length === 0) {
    return players[0]?.playerId ?? null;
  }
  const candidate = state.psychicOrder[state.roundIndex % state.psychicOrder.length];
  if (candidate && players.some((p) => p.playerId === candidate)) {
    return candidate;
  }
  if (players.length === 0) return candidate ?? null;
  return players[state.roundIndex % players.length]?.playerId ?? null;
}

function startCluePhase(
  state: WavelengthState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'clue';
  state.psychicId = resolvePsychicId(state, players);
  state.spectrum = drawUnusedSpectrum(state);
  state.target = randomTarget();
  state.clue = null;
  state.clueTimedOut = false;
  state.dials = {};
  state.lockedIds = [];
  state.roundResults = [];
  state.psychicPoints = 0;
  state.roundPoints = {};
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.clueSeconds * 1000;

  const psychicName = findPlayerName(players, state.psychicId);
  const roundNum = state.roundIndex + 1;
  pushSystemChat(
    `📡 Раунд ${roundNum}/${state.config.rounds}: Телепат — ${psychicName}! Шкала: «${state.spectrum.left} ↔ ${state.spectrum.right}».`,
  );
}

function enterGuessPhase(
  state: WavelengthState,
  clue: string,
  timedOut: boolean,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'guess';
  state.clue = clue;
  state.clueTimedOut = timedOut;
  state.dials = {};
  state.lockedIds = [];
  state.roundResults = [];
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.guessSeconds * 1000;

  const psychicName = findPlayerName(players, state.psychicId);
  if (timedOut) {
    pushSystemChat(`⏱️ ${psychicName} не успел дать ассоциацию — крутим стрелку вслепую!`);
  } else {
    pushSystemChat(`🔮 ${psychicName} дал(а) подсказку: «${clue}». Выставляйте стрелку!`);
  }
}

function enterRevealPhase(
  state: WavelengthState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  ensureScores(state, players);
  const target = state.target ?? 50;
  const nonPsychics = players.filter((p) => p.playerId !== state.psychicId);

  const results: WavelengthGuessResult[] = [];
  const roundPoints: Record<string, number> = {};
  let answeredCount = 0;
  let totalGuesserPoints = 0;
  let bestPoints = 0;
  const bullseyeNames: string[] = [];

  for (const p of nonPsychics) {
    const locked = state.lockedIds.includes(p.playerId);
    const dial = state.dials[p.playerId];
    if (dial === undefined) {
      results.push({
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        guess: null,
        diff: null,
        points: 0,
        zone: 'miss',
        label: '⏱️ Не ответил (0)',
        locked: false,
      });
      roundPoints[p.playerId] = 0;
      continue;
    }

    const scored = scoreGuess(dial, target);
    answeredCount += 1;
    totalGuesserPoints += scored.points;
    if (scored.points > bestPoints) bestPoints = scored.points;
    if (scored.zone === 'bullseye') bullseyeNames.push(p.name);

    state.scores[p.playerId] = (state.scores[p.playerId] ?? 0) + scored.points;
    roundPoints[p.playerId] = scored.points;

    results.push({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      guess: dial,
      diff: scored.diff,
      points: scored.points,
      zone: scored.zone,
      label: scored.label,
      locked,
    });
  }

  results.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (a.diff === null && b.diff === null) return 0;
    if (a.diff === null) return 1;
    if (b.diff === null) return -1;
    return a.diff - b.diff;
  });

  const avgGuesserPoints = answeredCount > 0 ? totalGuesserPoints / answeredCount : 0;
  const psychicPoints = state.clueTimedOut ? 0 : Math.round(avgGuesserPoints);

  if (state.psychicId) {
    state.scores[state.psychicId] = (state.scores[state.psychicId] ?? 0) + psychicPoints;
    roundPoints[state.psychicId] = psychicPoints;
  }

  state.roundResults = results;
  state.psychicPoints = psychicPoints;
  state.roundPoints = roundPoints;
  state.phase = 'reveal';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + REVEAL_SECONDS * 1000;

  const psychicName = findPlayerName(players, state.psychicId);
  if (state.spectrum) {
    state.history.push({
      roundNumber: state.roundIndex + 1,
      psychicId: state.psychicId,
      psychicName,
      spectrum: state.spectrum,
      clue: state.clue ?? '—',
      target,
      psychicPoints,
      bestPoints,
    });
  }

  const bullseyeNote =
    bullseyeNames.length > 0 ? ` 🎯 В яблочко: ${bullseyeNames.join(', ')}!` : '';
  pushSystemChat(
    `📊 Цель была на отметке ${target}! Телепат ${psychicName}: +${psychicPoints} очк.${bullseyeNote}`,
  );
}

function advanceAfterReveal(
  state: WavelengthState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.roundIndex += 1;
  if (state.roundIndex >= state.config.rounds || players.length < 2) {
    state.phase = 'finished';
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
  startCluePhase(state, players, nowMs, pushSystemChat);
}

function startNewGame(
  state: WavelengthState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.psychicOrder = shuffleArray(players.map((p) => p.playerId));
  state.roundIndex = 0;
  state.usedSpectrumIndices.clear();
  state.scores = {};
  state.history = [];
  ensureScores(state, players);
  startCluePhase(state, players, nowMs, pushSystemChat);
}

function resetToLobby(state: WavelengthState, players: readonly PartyPlayer[]): void {
  state.phase = 'lobby';
  state.psychicOrder = [];
  state.roundIndex = 0;
  state.psychicId = null;
  state.spectrum = null;
  state.usedSpectrumIndices.clear();
  state.target = null;
  state.clue = null;
  state.clueTimedOut = false;
  state.dials = {};
  state.lockedIds = [];
  state.roundResults = [];
  state.psychicPoints = 0;
  state.roundPoints = {};
  state.scores = {};
  state.history = [];
  state.phaseStartedAtMs = 0;
  state.phaseEndsAtMs = 0;
  ensureScores(state, players);
}

export const wavelengthEngine: PartyGameEngine<WavelengthState> = {
  gameId: 'wavelength',

  createInitialState(): WavelengthState {
    return {
      phase: 'lobby',
      config: {
        rounds: 8,
        clueSeconds: 45,
        guessSeconds: 30,
      },
      psychicOrder: [],
      roundIndex: 0,
      psychicId: null,
      spectrum: null,
      usedSpectrumIndices: new Set<number>(),
      target: null,
      clue: null,
      clueTimedOut: false,
      dials: {},
      lockedIds: [],
      roundResults: [],
      psychicPoints: 0,
      roundPoints: {},
      scores: {},
      history: [],
      phaseStartedAtMs: 0,
      phaseEndsAtMs: 0,
    };
  },

  onPlayersChanged(state, players): void {
    ensureScores(state, players);
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;
    ensureScores(state, players);

    switch (action) {
      case 'set_config': {
        if (!isHost) return { ok: false, error: 'Менять настройки может только хост.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки доступны только в лобби.', status: 400 };
        }
        if (payload['rounds'] !== undefined) {
          const rounds = payload['rounds'];
          if (typeof rounds !== 'number' || !VALID_ROUNDS.has(rounds)) {
            return { ok: false, error: 'Количество раундов: 6, 8 или 12.', status: 400 };
          }
          state.config.rounds = rounds;
        }
        if (payload['clueSeconds'] !== undefined) {
          const sec = payload['clueSeconds'];
          if (typeof sec !== 'number' || !VALID_CLUE_SECONDS.has(sec)) {
            return { ok: false, error: 'Время на подсказку: 45 или 60 секунд.', status: 400 };
          }
          state.config.clueSeconds = sec;
        }
        if (payload['guessSeconds'] !== undefined) {
          const sec = payload['guessSeconds'];
          if (typeof sec !== 'number' || !VALID_GUESS_SECONDS.has(sec)) {
            return { ok: false, error: 'Время на угадывание: 30 или 45 секунд.', status: 400 };
          }
          state.config.guessSeconds = sec;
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

      case 'give_clue': {
        if (state.phase !== 'clue') {
          return { ok: false, error: 'Сейчас не фаза загадывания подсказки.', status: 400 };
        }
        if (playerId !== state.psychicId) {
          return { ok: false, error: 'Подсказку даёт только текущий Телепат.', status: 403 };
        }
        const rawClue = payload['clue'];
        if (typeof rawClue !== 'string') {
          return { ok: false, error: 'Введи текстовую подсказку.', status: 400 };
        }
        const clue = rawClue
          .replace(/[\r\n\t]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, MAX_CLUE_LENGTH);
        if (!clue) {
          return { ok: false, error: 'Подсказка не может быть пустой.', status: 400 };
        }
        enterGuessPhase(state, clue, false, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'set_dial': {
        if (state.phase !== 'guess') {
          return { ok: false, error: 'Крутить стрелку можно только в фазе угадывания.', status: 400 };
        }
        if (playerId === state.psychicId) {
          return { ok: false, error: 'Телепат не угадывает в этом раунде.', status: 403 };
        }
        if (state.lockedIds.includes(playerId)) {
          return { ok: false, error: 'Твой ответ уже зафиксирован.', status: 400 };
        }
        const rawValue = payload['value'];
        if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
          return { ok: false, error: 'Значение стрелки должно быть числом от 0 до 100.', status: 400 };
        }
        state.dials[playerId] = clampDial(rawValue);
        return { ok: true };
      }

      case 'lock_guess': {
        if (state.phase !== 'guess') {
          return { ok: false, error: 'Зафиксировать ответ можно только в фазе угадывания.', status: 400 };
        }
        if (playerId === state.psychicId) {
          return { ok: false, error: 'Телепат не угадывает в этом раунде.', status: 403 };
        }
        if (state.lockedIds.includes(playerId)) {
          return { ok: false, error: 'Твой ответ уже зафиксирован.', status: 400 };
        }
        const rawValue = payload['value'];
        if (rawValue !== undefined) {
          if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
            return { ok: false, error: 'Значение стрелки должно быть числом от 0 до 100.', status: 400 };
          }
          state.dials[playerId] = clampDial(rawValue);
        } else if (state.dials[playerId] === undefined) {
          state.dials[playerId] = 50;
        }
        state.lockedIds.push(playerId);

        const nonPsychics = players.filter((p) => p.playerId !== state.psychicId);
        if (nonPsychics.length > 0 && nonPsychics.every((p) => state.lockedIds.includes(p.playerId))) {
          enterRevealPhase(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Переключить раунд может только хост.', status: 403 };
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Перейти дальше можно только на экране вскрытия.', status: 400 };
        }
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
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

  onTick(state, ctx) {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'clue') {
      if (nowMs >= state.phaseEndsAtMs) {
        enterGuessPhase(state, '⏱️ Без подсказки', true, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'guess') {
      if (nowMs >= state.phaseEndsAtMs) {
        enterRevealPhase(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'reveal') {
      if (nowMs >= state.phaseEndsAtMs) {
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): WavelengthPublicState {
    const isPsychic = playerId !== null && playerId === state.psychicId;
    const canSeeTarget =
      state.phase === 'reveal' ||
      state.phase === 'finished' ||
      ((state.phase === 'clue' || state.phase === 'guess') && isPsychic);

    const target = canSeeTarget ? state.target : null;
    const hasLocked = playerId !== null && state.lockedIds.includes(playerId);
    const myDial =
      playerId !== null && state.dials[playerId] !== undefined ? state.dials[playerId] : null;

    return {
      phase: state.phase,
      config: { ...state.config },
      roundNumber: state.phase === 'lobby' ? 0 : Math.min(state.roundIndex + 1, state.config.rounds),
      totalRounds: state.config.rounds,
      psychicId: state.psychicId,
      isPsychic,
      spectrum: state.spectrum ? { ...state.spectrum } : null,
      clue: state.clue,
      target,
      dials: { ...state.dials },
      lockedIds: [...state.lockedIds],
      hasLocked,
      myDial,
      roundResults: state.phase === 'reveal' || state.phase === 'finished' ? [...state.roundResults] : [],
      psychicPoints: state.psychicPoints,
      roundPoints: { ...state.roundPoints },
      scores: { ...state.scores },
      leaderboard: buildLeaderboard(state, players),
      history: [...state.history],
      zones: {
        bullseye: ZONE_BULLSEYE,
        close: ZONE_CLOSE,
        near: ZONE_NEAR,
      },
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
    };
  },
};
