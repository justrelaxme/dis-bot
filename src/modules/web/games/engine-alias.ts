import {
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import { ALIAS_PACKS } from './data-wave2.js';

export type AliasTeam = 'red' | 'blue';
export type AliasPack = 'classic' | 'gamer' | 'hard';
export type AliasRoundSeconds = 45 | 60 | 90;
export type AliasTargetScore = 25 | 40 | 60;
export type AliasPhase = 'lobby' | 'ready' | 'explaining' | 'turn_summary' | 'finished';
export type AliasWordResult = 'hit' | 'skip';

export interface AliasConfig {
  pack: AliasPack;
  roundSeconds: AliasRoundSeconds;
  targetScore: AliasTargetScore;
  skipPenalty: boolean;
}

export interface AliasTurnWord {
  index: number;
  word: string;
  result: AliasWordResult;
}

export interface AliasTurnHistoryEntry {
  turnNumber: number;
  team: AliasTeam;
  explainerId: string;
  explainerName: string;
  hits: number;
  skips: number;
  delta: number;
  words: AliasTurnWord[];
}

export interface AliasState {
  phase: AliasPhase;
  matchNumber: number;
  config: AliasConfig;
  teams: Record<string, AliasTeam>; // playerId -> team
  scores: Record<AliasTeam, number>;
  turnBaseScores: Record<AliasTeam, number>;
  explainerCursor: Record<AliasTeam, number>;
  currentTeam: AliasTeam;
  explainerId: string | null;
  turnNumber: number;
  deck: string[]; // секретная колода (никогда не отдаётся наружу)
  currentWord: string | null; // секретное слово (видно ТОЛЬКО explainerId в 'explaining'!)
  turnWords: AliasTurnWord[];
  turnEndsAtMs: number | null;
  turnHistory: AliasTurnHistoryEntry[];
  winner: AliasTeam | null;
  winReason: string | null;
}

export interface AliasTeamSummary {
  playerIds: string[];
  score: number;
}

export interface AliasSanitizedState {
  phase: AliasPhase;
  matchNumber: number;
  config: AliasConfig;
  minPlayers: number;
  maxPlayers: number;

  // Команды и счёт
  teams: {
    red: AliasTeamSummary;
    blue: AliasTeamSummary;
  };
  teamByPlayerId: Record<string, AliasTeam>;
  scores: Record<AliasTeam, number>;

  // Текущий ход
  turnNumber: number;
  currentTeam: AliasTeam;
  explainerId: string | null;
  explainerName: string | null;
  turnEndsAtMs: number | null;

  // Античит: в фазе 'explaining' currentWord видит ТОЛЬКО explainerId!
  currentWord: string | null;
  turnWords: AliasTurnWord[];
  turnHits: number;
  turnSkips: number;
  turnDelta: number;

  // Персональные флаги зрителя
  viewerTeam: AliasTeam | null;
  isExplainer: boolean;
  canStartTurn: boolean;
  canMarkWord: boolean;
  canManageSummary: boolean;

  // История и финал
  turnHistory: AliasTurnHistoryEntry[];
  winner: AliasTeam | null;
  winReason: string | null;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 16;
const MAX_TURN_HISTORY = 30;
const BUZZER_GRACE_MS = 1_500;
const VALID_PACKS: readonly AliasPack[] = ['classic', 'gamer', 'hard'];
const VALID_ROUND_SECONDS: readonly AliasRoundSeconds[] = [45, 60, 90];
const VALID_TARGET_SCORES: readonly AliasTargetScore[] = [25, 40, 60];

function defaultConfig(): AliasConfig {
  return {
    pack: 'classic',
    roundSeconds: 60,
    targetScore: 40,
    skipPenalty: true,
  };
}

function isTeam(value: unknown): value is AliasTeam {
  return value === 'red' || value === 'blue';
}

function isPack(value: unknown): value is AliasPack {
  return typeof value === 'string' && (VALID_PACKS as readonly string[]).includes(value);
}

function isRoundSeconds(value: unknown): value is AliasRoundSeconds {
  return typeof value === 'number' && (VALID_ROUND_SECONDS as readonly number[]).includes(value);
}

function isTargetScore(value: unknown): value is AliasTargetScore {
  return typeof value === 'number' && (VALID_TARGET_SCORES as readonly number[]).includes(value);
}

function oppositeTeam(team: AliasTeam): AliasTeam {
  return team === 'red' ? 'blue' : 'red';
}

function teamEmoji(team: AliasTeam): string {
  return team === 'red' ? '🔴' : '🔵';
}

function teamNameNominative(team: AliasTeam): string {
  return team === 'red' ? 'Красные' : 'Синие';
}

function teamNameGenitive(team: AliasTeam): string {
  return team === 'red' ? 'Красных' : 'Синих';
}

function getPlayerName(players: readonly PartyPlayer[], playerId: string | null): string {
  if (!playerId) return 'Игрок';
  return players.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function getTeamPlayers(
  state: AliasState,
  players: readonly PartyPlayer[],
  team: AliasTeam,
): PartyPlayer[] {
  return players.filter((p) => state.teams[p.playerId] === team);
}

function ensurePlayersBalanced(state: AliasState, players: readonly PartyPlayer[]): void {
  let redCount = 0;
  let blueCount = 0;
  for (const p of players) {
    const team = state.teams[p.playerId];
    if (team === 'red') redCount += 1;
    else if (team === 'blue') blueCount += 1;
  }

  for (const p of players) {
    if (state.teams[p.playerId]) continue;
    const assigned: AliasTeam = redCount <= blueCount ? 'red' : 'blue';
    state.teams[p.playerId] = assigned;
    if (assigned === 'red') redCount += 1;
    else blueCount += 1;
  }
}

function buildShuffledDeck(pack: AliasPack, excludeWords: readonly string[] = []): string[] {
  const excluded = new Set(excludeWords.map((w) => normalizeGuessText(w)));
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const word of ALIAS_PACKS[pack]) {
    const norm = normalizeGuessText(word);
    if (!norm || seen.has(norm) || excluded.has(norm)) continue;
    seen.add(norm);
    unique.push(word);
  }

  if (unique.length === 0) {
    for (const word of ALIAS_PACKS[pack]) {
      const norm = normalizeGuessText(word);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      unique.push(word);
    }
  }

  return shuffleArray(unique);
}

function drawNextWord(state: AliasState): string {
  if (state.deck.length === 0) {
    const exclude = state.turnWords.map((w) => w.word);
    if (state.currentWord) exclude.push(state.currentWord);
    state.deck = buildShuffledDeck(state.config.pack, exclude);
  }
  return state.deck.pop() ?? 'Слово';
}

function pickExplainer(
  state: AliasState,
  players: readonly PartyPlayer[],
  team: AliasTeam,
): PartyPlayer | null {
  const members = getTeamPlayers(state, players, team);
  if (members.length === 0) return null;
  const idx = state.explainerCursor[team] % members.length;
  return members[idx] ?? members[0] ?? null;
}

function computeTurnStats(
  turnWords: readonly AliasTurnWord[],
  skipPenalty: boolean,
): { hits: number; skips: number; delta: number } {
  let hits = 0;
  let skips = 0;
  for (const entry of turnWords) {
    if (entry.result === 'hit') hits += 1;
    else skips += 1;
  }
  const delta = hits - (skipPenalty ? skips : 0);
  return { hits, skips, delta };
}

function syncCurrentTurnScore(state: AliasState): { hits: number; skips: number; delta: number } {
  const stats = computeTurnStats(state.turnWords, state.config.skipPenalty);
  const base = state.turnBaseScores[state.currentTeam];
  state.scores[state.currentTeam] = Math.max(0, base + stats.delta);
  return stats;
}

function finishExplainingTurn(
  state: AliasState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
  reason: 'timeout' | 'manual',
): void {
  state.phase = 'turn_summary';
  state.currentWord = null;
  state.turnEndsAtMs = null;

  const stats = syncCurrentTurnScore(state);
  const deltaSign = stats.delta >= 0 ? `+${stats.delta}` : `${stats.delta}`;
  const explainerName = getPlayerName(players, state.explainerId);
  const prefix = reason === 'timeout' ? '🔔 Время вышло!' : '⏹️ Ход завершён!';

  pushSystemChat(
    `${prefix} ${teamEmoji(state.currentTeam)} ${explainerName}: угадано ${stats.hits}, пропущено ${stats.skips} (${deltaSign}). Счёт: 🔴 ${state.scores.red} : ${state.scores.blue} 🔵.`,
    'system',
  );
}

function startNewMatch(
  state: AliasState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры «Алиас» нужно минимум ${MIN_PLAYERS} игрока.` };
  }
  if (players.length > MAX_PLAYERS) {
    return { ok: false, error: `В «Алиасе» может участвовать не более ${MAX_PLAYERS} игроков.` };
  }

  ensurePlayersBalanced(state, players);

  const redPlayers = getTeamPlayers(state, players, 'red');
  const bluePlayers = getTeamPlayers(state, players, 'blue');

  let firstTeam: AliasTeam;
  if (redPlayers.length > 0 && bluePlayers.length === 0) {
    firstTeam = 'red';
  } else if (bluePlayers.length > 0 && redPlayers.length === 0) {
    firstTeam = 'blue';
  } else {
    firstTeam = Math.random() < 0.5 ? 'red' : 'blue';
  }

  state.matchNumber += 1;
  state.scores = { red: 0, blue: 0 };
  state.turnBaseScores = { red: 0, blue: 0 };
  state.explainerCursor = { red: 0, blue: 0 };
  state.currentTeam = firstTeam;
  state.turnNumber = 1;
  state.deck = buildShuffledDeck(state.config.pack);
  state.currentWord = null;
  state.turnWords = [];
  state.turnEndsAtMs = null;
  state.turnHistory = [];
  state.winner = null;
  state.winReason = null;

  const explainer = pickExplainer(state, players, firstTeam);
  state.explainerId = explainer ? explainer.playerId : null;
  state.phase = 'ready';

  pushSystemChat(
    `🗣️ Партия #${state.matchNumber} в «Алиас» началась! Цель: ${state.config.targetScore} очков (${state.config.roundSeconds} сек/ход). Первыми ходят ${teamEmoji(firstTeam)} ${teamNameNominative(firstTeam)} — объясняет ${explainer?.name ?? 'Игрок'}!`,
    'system',
  );
  return { ok: true };
}

function resetToLobby(state: AliasState): void {
  state.phase = 'lobby';
  state.scores = { red: 0, blue: 0 };
  state.turnBaseScores = { red: 0, blue: 0 };
  state.explainerCursor = { red: 0, blue: 0 };
  state.explainerId = null;
  state.turnNumber = 0;
  state.deck = [];
  state.currentWord = null;
  state.turnWords = [];
  state.turnEndsAtMs = null;
  state.turnHistory = [];
  state.winner = null;
  state.winReason = null;
}

export const aliasEngine: PartyGameEngine<AliasState> = {
  gameId: 'alias',

  createInitialState(): AliasState {
    return {
      phase: 'lobby',
      matchNumber: 0,
      config: defaultConfig(),
      teams: {},
      scores: { red: 0, blue: 0 },
      turnBaseScores: { red: 0, blue: 0 },
      explainerCursor: { red: 0, blue: 0 },
      currentTeam: 'red',
      explainerId: null,
      turnNumber: 0,
      deck: [],
      currentWord: null,
      turnWords: [],
      turnEndsAtMs: null,
      turnHistory: [],
      winner: null,
      winReason: null,
    };
  },

  onPlayersChanged(state, players): void {
    ensurePlayersBalanced(state, players);

    // Если в фазе 'ready' текущий объясняющий исчез, выбираем другого из его команды
    if (state.phase === 'ready' && state.explainerId) {
      const stillPresent = players.some((p) => p.playerId === state.explainerId);
      if (!stillPresent) {
        const replacement = pickExplainer(state, players, state.currentTeam);
        state.explainerId = replacement ? replacement.playerId : null;
      }
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    if (action === 'set_config' || action === 'config') {
      if (!isHost) return { ok: false, error: 'Менять настройки может только хост.', status: 403 };
      if (state.phase !== 'lobby') {
        return { ok: false, error: 'Настройки доступны только в лобби.' };
      }

      if (payload['pack'] !== undefined) {
        if (!isPack(payload['pack'])) {
          return { ok: false, error: 'Некорректный словарь слов.' };
        }
        state.config.pack = payload['pack'];
      }
      if (payload['roundSeconds'] !== undefined) {
        const secs = Number(payload['roundSeconds']);
        if (!isRoundSeconds(secs)) {
          return { ok: false, error: 'Время раунда должно быть 45, 60 или 90 секунд.' };
        }
        state.config.roundSeconds = secs;
      }
      if (payload['targetScore'] !== undefined) {
        const score = Number(payload['targetScore']);
        if (!isTargetScore(score)) {
          return { ok: false, error: 'Цель игры должна быть 25, 40 или 60 очков.' };
        }
        state.config.targetScore = score;
      }
      if (payload['skipPenalty'] !== undefined) {
        if (typeof payload['skipPenalty'] !== 'boolean') {
          return { ok: false, error: 'Некорректный параметр штрафа за пропуск.' };
        }
        state.config.skipPenalty = payload['skipPenalty'];
      }
      return { ok: true };
    }

    if (action === 'join_team') {
      if (state.phase !== 'lobby') {
        return { ok: false, error: 'Менять команду можно только в лобби.' };
      }
      if (!isTeam(payload['team'])) {
        return { ok: false, error: 'Выберите команду: red или blue.' };
      }
      state.teams[playerId] = payload['team'];
      return { ok: true };
    }

    if (action === 'randomize_teams') {
      if (!isHost) return { ok: false, error: 'Перемешать команды может только хост.', status: 403 };
      if (state.phase !== 'lobby') {
        return { ok: false, error: 'Перемешивать команды можно только в лобби.' };
      }
      const shuffled = shuffleArray(players);
      const startRed = Math.random() < 0.5;
      shuffled.forEach((p, idx) => {
        const toRed = startRed ? idx % 2 === 0 : idx % 2 === 1;
        state.teams[p.playerId] = toRed ? 'red' : 'blue';
      });
      pushSystemChat('🎲 Хост случайно перемешал команды!', 'system');
      return { ok: true };
    }

    if (action === 'start') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (state.phase !== 'lobby' && state.phase !== 'finished') {
        return { ok: false, error: 'Партия уже идёт.' };
      }
      return startNewMatch(state, players, pushSystemChat);
    }

    if (action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Начать новую партию может только хост.', status: 403 };
      if (state.phase !== 'finished' && state.phase !== 'lobby') {
        return { ok: false, error: 'Сначала завершите текущую партию.' };
      }
      return startNewMatch(state, players, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть комнату в лобби может только хост.', status: 403 };
      resetToLobby(state);
      pushSystemChat('🔄 Хост вернул комнату в лобби.', 'system');
      return { ok: true };
    }

    if (action === 'skip_explainer') {
      if (state.phase !== 'ready') {
        return { ok: false, error: 'Сменить объясняющего можно только перед началом хода.' };
      }
      if (!isHost) {
        return { ok: false, error: 'Сменить объясняющего может только хост.', status: 403 };
      }
      const members = getTeamPlayers(state, players, state.currentTeam);
      if (members.length <= 1) {
        return { ok: false, error: 'В команде больше нет других игроков.' };
      }
      state.explainerCursor[state.currentTeam] += 1;
      const nextExplainer = pickExplainer(state, players, state.currentTeam);
      state.explainerId = nextExplainer ? nextExplainer.playerId : null;
      pushSystemChat(
        `🔄 Объясняющий заменён: теперь слово объясняет ${nextExplainer?.name ?? 'Игрок'} (${teamEmoji(state.currentTeam)})!`,
        'system',
      );
      return { ok: true };
    }

    if (action === 'start_turn') {
      if (state.phase !== 'ready') {
        return { ok: false, error: 'Сейчас не фаза подготовки к ходу.' };
      }
      if (!state.explainerId || playerId !== state.explainerId) {
        return { ok: false, error: 'Запустить таймер может только текущий объясняющий!', status: 403 };
      }

      state.turnBaseScores = { red: state.scores.red, blue: state.scores.blue };
      state.turnWords = [];
      state.currentWord = drawNextWord(state);
      state.turnEndsAtMs = nowMs + state.config.roundSeconds * 1000;
      state.phase = 'explaining';

      const explainerName = getPlayerName(players, state.explainerId);
      pushSystemChat(
        `⏱️ ${teamEmoji(state.currentTeam)} ${explainerName} пошёл объяснять! ${state.config.roundSeconds} секунд — погнали!`,
        'system',
      );
      return { ok: true };
    }

    if (action === 'mark_word') {
      if (state.phase !== 'explaining') {
        return { ok: false, error: 'Отмечать слова можно только во время объяснения.' };
      }
      if (!state.explainerId || playerId !== state.explainerId) {
        return { ok: false, error: 'Отмечать слова может только текущий объясняющий!', status: 403 };
      }

      const result = payload['result'];
      if (result !== 'hit' && result !== 'skip') {
        return { ok: false, error: 'Укажите результат слова: hit или skip.' };
      }

      if (state.turnEndsAtMs !== null && nowMs >= state.turnEndsAtMs + BUZZER_GRACE_MS) {
        finishExplainingTurn(state, players, pushSystemChat, 'timeout');
        return { ok: true };
      }

      if (state.currentWord !== null) {
        state.turnWords.push({
          index: state.turnWords.length,
          word: state.currentWord,
          result,
        });
        syncCurrentTurnScore(state);
      }

      if (state.turnEndsAtMs !== null && nowMs >= state.turnEndsAtMs) {
        finishExplainingTurn(state, players, pushSystemChat, 'timeout');
        return { ok: true };
      }

      state.currentWord = drawNextWord(state);
      return { ok: true };
    }

    if (action === 'end_turn') {
      if (state.phase !== 'explaining') {
        return { ok: false, error: 'Завершить ход можно только во время объяснения.' };
      }
      if (!isHost && playerId !== state.explainerId) {
        return { ok: false, error: 'Завершить ход досрочно может объясняющий или хост.', status: 403 };
      }
      finishExplainingTurn(state, players, pushSystemChat, 'manual');
      return { ok: true };
    }

    if (action === 'toggle_word') {
      if (state.phase !== 'turn_summary') {
        return { ok: false, error: 'Исправлять слова можно только на экране итогов хода.' };
      }
      if (!isHost && playerId !== state.explainerId) {
        return { ok: false, error: 'Править спорные слова может объясняющий или хост.', status: 403 };
      }

      const idx = Number(payload['index']);
      if (!Number.isInteger(idx) || idx < 0 || idx >= state.turnWords.length) {
        return { ok: false, error: 'Слово с таким индексом не найдено.' };
      }
      const entry = state.turnWords[idx];
      if (!entry) return { ok: false, error: 'Слово не найдено.' };

      entry.result = entry.result === 'hit' ? 'skip' : 'hit';
      syncCurrentTurnScore(state);
      return { ok: true };
    }

    if (action === 'next_turn') {
      if (state.phase !== 'turn_summary') {
        return { ok: false, error: 'Перейти к следующему ходу можно только после подведения итогов.' };
      }
      if (!isHost && playerId !== state.explainerId) {
        return { ok: false, error: 'Подтвердить итог хода может объясняющий или хост.', status: 403 };
      }

      const stats = syncCurrentTurnScore(state);
      const finishedTeam = state.currentTeam;
      const explainerId = state.explainerId ?? '';
      const explainerName = getPlayerName(players, state.explainerId);

      state.turnHistory.push({
        turnNumber: state.turnNumber,
        team: finishedTeam,
        explainerId,
        explainerName,
        hits: stats.hits,
        skips: stats.skips,
        delta: stats.delta,
        words: state.turnWords.map((w) => ({ ...w })),
      });
      if (state.turnHistory.length > MAX_TURN_HISTORY) {
        state.turnHistory.splice(0, state.turnHistory.length - MAX_TURN_HISTORY);
      }

      // Проверка достижения целевого счёта
      if (
        state.scores.red >= state.config.targetScore ||
        state.scores.blue >= state.config.targetScore
      ) {
        let winner: AliasTeam;
        if (state.scores.red > state.scores.blue) winner = 'red';
        else if (state.scores.blue > state.scores.red) winner = 'blue';
        else winner = finishedTeam;

        state.phase = 'finished';
        state.winner = winner;
        state.currentWord = null;
        state.turnEndsAtMs = null;
        state.winReason = `${teamEmoji(winner)} ${teamNameNominative(winner)} первыми достигли ${state.config.targetScore} очков! Финальный счёт: 🔴 ${state.scores.red} : ${state.scores.blue} 🔵.`;
        pushSystemChat(`🏆 Победа ${teamNameGenitive(winner)}! ${state.winReason}`, 'guess_ok');
        return { ok: true };
      }

      // Ротация объясняющего и смена команды
      state.explainerCursor[finishedTeam] += 1;

      const candidateTeam = oppositeTeam(finishedTeam);
      const candidateMembers = getTeamPlayers(state, players, candidateTeam);
      const currentMembers = getTeamPlayers(state, players, finishedTeam);
      const nextTeam: AliasTeam =
        candidateMembers.length === 0 && currentMembers.length > 0 ? finishedTeam : candidateTeam;

      state.currentTeam = nextTeam;
      state.turnNumber += 1;
      state.turnWords = [];
      state.currentWord = null;
      state.turnEndsAtMs = null;

      const nextExplainer = pickExplainer(state, players, nextTeam);
      state.explainerId = nextExplainer ? nextExplainer.playerId : null;
      state.phase = 'ready';

      pushSystemChat(
        `➡️ Ход #${state.turnNumber}: очередь ${teamEmoji(nextTeam)} ${teamNameGenitive(nextTeam)} — объясняет ${nextExplainer?.name ?? 'Игрок'}!`,
        'system',
      );
      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx): boolean {
    if (
      state.phase === 'explaining' &&
      state.turnEndsAtMs !== null &&
      ctx.nowMs >= state.turnEndsAtMs
    ) {
      finishExplainingTurn(state, ctx.players, ctx.pushSystemChat, 'timeout');
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, playerId, players): AliasSanitizedState {
    const teamByPlayerId: Record<string, AliasTeam> = {};
    const redIds: string[] = [];
    const blueIds: string[] = [];

    for (const p of players) {
      const team = state.teams[p.playerId];
      if (team === 'red') {
        redIds.push(p.playerId);
        teamByPlayerId[p.playerId] = 'red';
      } else if (team === 'blue') {
        blueIds.push(p.playerId);
        teamByPlayerId[p.playerId] = 'blue';
      }
    }

    const viewerTeam: AliasTeam | null = playerId ? (teamByPlayerId[playerId] ?? null) : null;
    const isExplainer =
      playerId !== null && state.explainerId !== null && playerId === state.explainerId;

    // АНТИЧИТ: во время 'explaining' текущее слово видит ТОЛЬКО explainerId!
    const visibleCurrentWord: string | null =
      state.phase === 'explaining' && isExplainer ? state.currentWord : null;

    // Во время 'explaining' список уже отмеченных слов видит объясняющий, а все остальные видят его в 'turn_summary'
    const visibleTurnWords: AliasTurnWord[] =
      state.phase === 'turn_summary' || (state.phase === 'explaining' && isExplainer)
        ? state.turnWords.map((w) => ({ ...w }))
        : [];

    const stats = computeTurnStats(state.turnWords, state.config.skipPenalty);
    const explainerName = state.explainerId ? getPlayerName(players, state.explainerId) : null;

    return {
      phase: state.phase,
      matchNumber: state.matchNumber,
      config: { ...state.config },
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,

      teams: {
        red: { playerIds: redIds, score: state.scores.red },
        blue: { playerIds: blueIds, score: state.scores.blue },
      },
      teamByPlayerId,
      scores: { red: state.scores.red, blue: state.scores.blue },

      turnNumber: state.turnNumber,
      currentTeam: state.currentTeam,
      explainerId: state.explainerId,
      explainerName,
      turnEndsAtMs: state.turnEndsAtMs,

      currentWord: visibleCurrentWord,
      turnWords: visibleTurnWords,
      turnHits: stats.hits,
      turnSkips: stats.skips,
      turnDelta: stats.delta,

      viewerTeam,
      isExplainer,
      canStartTurn: state.phase === 'ready' && isExplainer,
      canMarkWord: state.phase === 'explaining' && isExplainer,
      canManageSummary: state.phase === 'turn_summary' && isExplainer,

      turnHistory: state.turnHistory.map((h) => ({
        ...h,
        words: h.words.map((w) => ({ ...w })),
      })),
      winner: state.phase === 'finished' ? state.winner : null,
      winReason: state.phase === 'finished' ? state.winReason : null,
    };
  },
};
