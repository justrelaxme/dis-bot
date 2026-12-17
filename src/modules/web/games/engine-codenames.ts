import {
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import { CODENAMES_PACKS } from './data-words.js';

export type CodenamesTeam = 'red' | 'blue';
export type CodenamesRole = 'spymaster' | 'operative';
export type CodenamesPack = 'classic' | 'gamer' | 'chaos' | 'mix';
export type CodenamesCardColor = 'red' | 'blue' | 'neutral' | 'assassin';
export type CodenamesPhase = 'lobby' | 'clue' | 'guess' | 'finished';
export type CodenamesWinReason = 'all_cards' | 'assassin';

export interface CodenamesConfig {
  pack: CodenamesPack;
  turnSeconds: number;
}

export interface CodenamesMember {
  team: CodenamesTeam;
  role: CodenamesRole;
}

export interface CodenamesCard {
  index: number;
  word: string;
  color: CodenamesCardColor;
  revealed: boolean;
  revealedBy: string | null;
  marks: string[];
}

export interface CodenamesClue {
  team: CodenamesTeam;
  word: string;
  count: number;
  byPlayerId: string;
  byPlayerName: string;
  ts: number;
}

export interface CodenamesState {
  phase: CodenamesPhase;
  config: CodenamesConfig;
  members: Record<string, CodenamesMember>;
  cards: CodenamesCard[];
  startingTeam: CodenamesTeam;
  turn: CodenamesTeam;
  turnNumber: number;
  currentClue: CodenamesClue | null;
  guessesLeft: number;
  clueLog: CodenamesClue[];
  winner: CodenamesTeam | null;
  winReason: CodenamesWinReason | null;
  turnEndsAtMs: number | null;
}

export interface CodenamesSanitizedCard {
  index: number;
  word: string;
  color: CodenamesCardColor | null;
  revealed: boolean;
  revealedBy: string | null;
  marks: string[];
}

export interface CodenamesTeamSummary {
  spymasterId: string | null;
  playerIds: string[];
  members: Array<{ playerId: string; role: CodenamesRole }>;
}

export interface CodenamesSanitizedState {
  phase: CodenamesPhase;
  config: CodenamesConfig;
  viewerTeam: CodenamesTeam | null;
  viewerRole: CodenamesRole | null;
  canGiveClue: boolean;
  canGuess: boolean;
  startingTeam: CodenamesTeam;
  turn: CodenamesTeam;
  turnNumber: number;
  currentClue: CodenamesClue | null;
  guessesLeft: number;
  clueLog: CodenamesClue[];
  redLeft: number;
  blueLeft: number;
  redTotal: number;
  blueTotal: number;
  winner: CodenamesTeam | null;
  winReason: CodenamesWinReason | null;
  turnEndsAtMs: number | null;
  cards: CodenamesSanitizedCard[];
  teams: {
    red: CodenamesTeamSummary;
    blue: CodenamesTeamSummary;
  };
}

const VALID_PACKS: readonly CodenamesPack[] = ['classic', 'gamer', 'chaos', 'mix'];
const BOARD_SIZE = 25;
const MAX_CLUE_LEN = 32;

function oppositeTeam(team: CodenamesTeam): CodenamesTeam {
  return team === 'red' ? 'blue' : 'red';
}

function teamLabelGenitive(team: CodenamesTeam): string {
  return team === 'red' ? 'красных' : 'синих';
}

function teamLabelNominative(team: CodenamesTeam): string {
  return team === 'red' ? 'Красные' : 'Синие';
}

function teamEmoji(team: CodenamesTeam): string {
  return team === 'red' ? '🔴' : '🔵';
}

function getPlayerName(players: readonly PartyPlayer[], playerId: string): string {
  return players.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function isTeam(value: unknown): value is CodenamesTeam {
  return value === 'red' || value === 'blue';
}

function isRole(value: unknown): value is CodenamesRole {
  return value === 'spymaster' || value === 'operative';
}

function isPack(value: unknown): value is CodenamesPack {
  return typeof value === 'string' && (VALID_PACKS as readonly string[]).includes(value);
}

function getTeamPlayers(
  state: CodenamesState,
  players: readonly PartyPlayer[],
  team: CodenamesTeam,
): PartyPlayer[] {
  return players.filter((p) => state.members[p.playerId]?.team === team);
}

function ensurePlayersAssigned(state: CodenamesState, players: readonly PartyPlayer[]): void {
  let redCount = 0;
  let blueCount = 0;
  for (const p of players) {
    const m = state.members[p.playerId];
    if (m?.team === 'red') redCount += 1;
    else if (m?.team === 'blue') blueCount += 1;
  }

  for (const p of players) {
    if (state.members[p.playerId]) continue;
    const team: CodenamesTeam = redCount <= blueCount ? 'red' : 'blue';
    state.members[p.playerId] = { team, role: 'operative' };
    if (team === 'red') redCount += 1;
    else blueCount += 1;
  }
}

function ensureSpymasters(state: CodenamesState, players: readonly PartyPlayer[]): void {
  for (const team of ['red', 'blue'] as const) {
    const teamPlayers = getTeamPlayers(state, players, team);
    if (teamPlayers.length === 0) continue;

    const spymasters = teamPlayers.filter((p) => state.members[p.playerId]?.role === 'spymaster');
    if (spymasters.length === 1) continue;

    if (spymasters.length > 1) {
      // Keep the first spymaster, demote extras to operative
      for (let i = 1; i < spymasters.length; i++) {
        const extra = spymasters[i];
        if (extra) state.members[extra.playerId] = { team, role: 'operative' };
      }
      continue;
    }

    // Auto-promote one player (prefer online, earliest joined)
    const candidate =
      teamPlayers.find((p) => p.connectedCount > 0) ??
      teamPlayers[0];
    if (candidate) {
      state.members[candidate.playerId] = { team, role: 'spymaster' };
    }
  }
}

function buildWordPool(pack: CodenamesPack): string[] {
  const raw: string[] =
    pack === 'mix'
      ? [...CODENAMES_PACKS.classic, ...CODENAMES_PACKS.gamer, ...CODENAMES_PACKS.chaos]
      : [...CODENAMES_PACKS[pack]];

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const word of raw) {
    const norm = normalizeGuessText(word);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    unique.push(word);
  }
  return unique;
}

function dealNewBoard(
  state: CodenamesState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  ensurePlayersAssigned(state, players);
  ensureSpymasters(state, players);

  const redPlayers = getTeamPlayers(state, players, 'red');
  const bluePlayers = getTeamPlayers(state, players, 'blue');

  let startingTeam: CodenamesTeam;
  if (redPlayers.length > 0 && bluePlayers.length === 0) {
    startingTeam = 'red';
  } else if (bluePlayers.length > 0 && redPlayers.length === 0) {
    startingTeam = 'blue';
  } else {
    startingTeam = Math.random() < 0.5 ? 'red' : 'blue';
  }
  const secondTeam = oppositeTeam(startingTeam);

  const words = shuffleArray(buildWordPool(state.config.pack)).slice(0, BOARD_SIZE);
  const colors: CodenamesCardColor[] = shuffleArray<CodenamesCardColor>([
    ...Array<CodenamesCardColor>(9).fill(startingTeam),
    ...Array<CodenamesCardColor>(8).fill(secondTeam),
    ...Array<CodenamesCardColor>(7).fill('neutral'),
    'assassin',
  ]);

  state.cards = words.map((word, index) => ({
    index,
    word,
    color: colors[index] ?? 'neutral',
    revealed: false,
    revealedBy: null,
    marks: [],
  }));
  state.startingTeam = startingTeam;
  state.turn = startingTeam;
  state.turnNumber = 1;
  state.phase = 'clue';
  state.currentClue = null;
  state.guessesLeft = 0;
  state.clueLog = [];
  state.winner = null;
  state.winReason = null;
  state.turnEndsAtMs = state.config.turnSeconds > 0 ? nowMs + state.config.turnSeconds * 1000 : null;

  pushSystemChat(
    `🕵️ Игра началась! Первыми ходят ${teamEmoji(startingTeam)} ${teamLabelNominative(startingTeam)} (9 агентов). Капитан, давай подсказку!`,
  );
}

function clearAllMarks(state: CodenamesState): void {
  for (const card of state.cards) {
    card.marks = [];
  }
}

function switchTurnToClue(
  state: CodenamesState,
  players: readonly PartyPlayer[],
  nowMs: number,
): CodenamesTeam {
  clearAllMarks(state);
  const candidate = oppositeTeam(state.turn);
  const candidatePlayers = getTeamPlayers(state, players, candidate);
  const currentPlayers = getTeamPlayers(state, players, state.turn);

  // If the other team is completely empty (e.g. 2-player single-team test), cycle back to the populated team
  const nextTeam: CodenamesTeam =
    candidatePlayers.length === 0 && currentPlayers.length > 0 ? state.turn : candidate;

  state.turn = nextTeam;
  state.phase = 'clue';
  state.currentClue = null;
  state.guessesLeft = 0;
  state.turnNumber += 1;
  state.turnEndsAtMs = state.config.turnSeconds > 0 ? nowMs + state.config.turnSeconds * 1000 : null;
  return nextTeam;
}

function countRemaining(state: CodenamesState, team: CodenamesTeam): number {
  let count = 0;
  for (const card of state.cards) {
    if (!card.revealed && card.color === team) count += 1;
  }
  return count;
}

function countTotal(state: CodenamesState, team: CodenamesTeam): number {
  let count = 0;
  for (const card of state.cards) {
    if (card.color === team) count += 1;
  }
  return count;
}

function teamHasOperatives(
  state: CodenamesState,
  players: readonly PartyPlayer[],
  team: CodenamesTeam,
): boolean {
  return players.some((p) => {
    const m = state.members[p.playerId];
    return m?.team === team && m.role === 'operative';
  });
}

function canPlayerGuess(
  state: CodenamesState,
  players: readonly PartyPlayer[],
  playerId: string | null,
): boolean {
  if (!playerId || state.phase !== 'guess') return false;
  const member = state.members[playerId];
  if (!member || member.team !== state.turn) return false;
  if (member.role === 'operative') return true;
  // Solo-team fallback (e.g. 2-player mode where each team has only 1 spymaster and 0 operatives)
  return !teamHasOperatives(state, players, state.turn);
}

function canPlayerGiveClue(state: CodenamesState, playerId: string | null): boolean {
  if (!playerId || state.phase !== 'clue') return false;
  const member = state.members[playerId];
  return member?.team === state.turn && member.role === 'spymaster';
}

function finishGame(
  state: CodenamesState,
  winner: CodenamesTeam,
  reason: CodenamesWinReason,
): void {
  clearAllMarks(state);
  state.phase = 'finished';
  state.winner = winner;
  state.winReason = reason;
  state.guessesLeft = 0;
  state.turnEndsAtMs = null;
}

export const codenamesEngine: PartyGameEngine<CodenamesState> = {
  gameId: 'codenames',

  createInitialState(): CodenamesState {
    return {
      phase: 'lobby',
      config: {
        pack: 'mix',
        turnSeconds: 90,
      },
      members: {},
      cards: [],
      startingTeam: 'red',
      turn: 'red',
      turnNumber: 0,
      currentClue: null,
      guessesLeft: 0,
      clueLog: [],
      winner: null,
      winReason: null,
      turnEndsAtMs: null,
    };
  },

  onPlayersChanged(state, players): void {
    ensurePlayersAssigned(state, players);
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'config': {
        if (!isHost) return { ok: false, error: 'Только хост может менять настройки.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки можно менять только в лобби.' };
        }
        if (payload.pack !== undefined) {
          if (!isPack(payload.pack)) {
            return { ok: false, error: 'Неизвестный словарь слов.' };
          }
          state.config.pack = payload.pack;
        }
        if (payload.turnSeconds !== undefined) {
          const secs = Number(payload.turnSeconds);
          if (!Number.isInteger(secs) || (secs !== 0 && (secs < 30 || secs > 180))) {
            return { ok: false, error: 'Таймер хода должен быть 0 (выкл.) или от 30 до 180 сек.' };
          }
          state.config.turnSeconds = secs;
        }
        return { ok: true };
      }

      case 'set_role': {
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Менять команду и роль можно только в лобби.' };
        }
        if (!isTeam(payload.team) || !isRole(payload.role)) {
          return { ok: false, error: 'Укажи корректную команду (red/blue) и роль (spymaster/operative).' };
        }
        if (payload.role === 'spymaster') {
          // Ensure at most one spymaster per team: demote previous spymaster of that team
          for (const [pid, member] of Object.entries(state.members)) {
            if (pid !== playerId && member.team === payload.team && member.role === 'spymaster') {
              state.members[pid] = { team: payload.team, role: 'operative' };
            }
          }
        }
        state.members[playerId] = { team: payload.team, role: payload.role };
        return { ok: true };
      }

      case 'randomize_teams': {
        if (!isHost) return { ok: false, error: 'Только хост может перемешать команды.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Перемешивать команды можно только в лобби.' };
        }
        const shuffled = shuffleArray(players);
        const startRed = Math.random() < 0.5;
        const redGroup: PartyPlayer[] = [];
        const blueGroup: PartyPlayer[] = [];
        shuffled.forEach((p, idx) => {
          const toRed = startRed ? idx % 2 === 0 : idx % 2 === 1;
          if (toRed) redGroup.push(p);
          else blueGroup.push(p);
        });
        redGroup.forEach((p, idx) => {
          state.members[p.playerId] = { team: 'red', role: idx === 0 ? 'spymaster' : 'operative' };
        });
        blueGroup.forEach((p, idx) => {
          state.members[p.playerId] = { team: 'blue', role: idx === 0 ? 'spymaster' : 'operative' };
        });
        pushSystemChat('🎲 Хост перемешал команды и назначил капитанов!');
        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Только хост может начать игру.', status: 403 };
        if (state.phase !== 'lobby') return { ok: false, error: 'Игра уже запущена.' };
        if (players.length < 2) {
          return { ok: false, error: 'Для старта нужно минимум 2 игрока.' };
        }
        dealNewBoard(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'give_clue': {
        if (state.phase !== 'clue') {
          return { ok: false, error: 'Сейчас не фаза выдачи подсказки.' };
        }
        if (!canPlayerGiveClue(state, playerId)) {
          return { ok: false, error: 'Подсказку даёт только капитан текущей команды.', status: 403 };
        }

        const rawWord = typeof payload.word === 'string' ? payload.word.trim() : '';
        if (!rawWord) {
          return { ok: false, error: 'Введи слово-подсказку.' };
        }
        if (rawWord.length > MAX_CLUE_LEN) {
          return { ok: false, error: `Подсказка слишком длинная (максимум ${MAX_CLUE_LEN} символа).` };
        }
        if (/\s/.test(rawWord)) {
          return { ok: false, error: 'Подсказка должна состоять из одного слова без пробелов.' };
        }
        const normalizedClue = normalizeGuessText(rawWord);
        if (!normalizedClue || normalizedClue.includes(' ')) {
          return { ok: false, error: 'Подсказка должна быть одним корректным словом.' };
        }
        for (const card of state.cards) {
          if (!card.revealed && normalizeGuessText(card.word) === normalizedClue) {
            return {
              ok: false,
              error: `Нельзя использовать слово «${card.word}», пока оно не открыто на поле!`,
            };
          }
        }

        const count = Number(payload.count);
        if (!Number.isInteger(count) || count < 0 || count > 9) {
          return { ok: false, error: 'Количество карт должно быть целым числом от 0 до 9.' };
        }

        const displayWord = rawWord.toUpperCase();
        const playerName = getPlayerName(players, playerId);
        const clue: CodenamesClue = {
          team: state.turn,
          word: displayWord,
          count,
          byPlayerId: playerId,
          byPlayerName: playerName,
          ts: nowMs,
        };
        state.currentClue = clue;
        state.clueLog.push(clue);
        clearAllMarks(state);
        state.phase = 'guess';
        state.guessesLeft = count === 0 ? 9 : count + 1;
        state.turnEndsAtMs = state.config.turnSeconds > 0 ? nowMs + state.config.turnSeconds * 1000 : null;

        pushSystemChat(
          `${teamEmoji(state.turn)} Капитан ${teamLabelGenitive(state.turn)} (${playerName}) дал подсказку: «${displayWord}» — ${count === 0 ? '0 (до 9 попыток)' : count}!`,
        );
        return { ok: true };
      }

      case 'mark': {
        if (state.phase !== 'guess') {
          return { ok: false, error: 'Отмечать карты можно только в фазе отгадывания.' };
        }
        if (!canPlayerGuess(state, players, playerId)) {
          return { ok: false, error: 'Сейчас ход другой команды или ты капитан.', status: 403 };
        }
        const idx = Number(payload.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= state.cards.length) {
          return { ok: false, error: 'Некорректный индекс карты.' };
        }
        const card = state.cards[idx];
        if (!card || card.revealed) {
          return { ok: false, error: 'Эта карта уже открыта.' };
        }
        const pos = card.marks.indexOf(playerId);
        if (pos >= 0) {
          card.marks.splice(pos, 1);
        } else {
          card.marks.push(playerId);
        }
        return { ok: true };
      }

      case 'reveal': {
        if (state.phase !== 'guess') {
          return { ok: false, error: 'Открывать карты можно только в фазе отгадывания.' };
        }
        if (!canPlayerGuess(state, players, playerId)) {
          return { ok: false, error: 'Открывать карты могут только оперативники текущей команды.', status: 403 };
        }
        const idx = Number(payload.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= state.cards.length) {
          return { ok: false, error: 'Некорректный индекс карты.' };
        }
        const card = state.cards[idx];
        if (!card || card.revealed) {
          return { ok: false, error: 'Эта карта уже открыта.' };
        }

        const actorTeam = state.turn;
        const playerName = getPlayerName(players, playerId);
        card.revealed = true;
        card.revealedBy = playerId;
        card.marks = [];

        if (card.color === 'assassin') {
          const winner = oppositeTeam(actorTeam);
          finishGame(state, winner, 'assassin');
          pushSystemChat(
            `💀 ${playerName} открыл ЧЁРНОГО УБИЙЦУ («${card.word}»)! Мгновенная победа ${teamEmoji(winner)} ${teamLabelGenitive(winner)}!`,
          );
          return { ok: true };
        }

        const redLeft = countRemaining(state, 'red');
        const blueLeft = countRemaining(state, 'blue');
        if (redLeft === 0 || blueLeft === 0) {
          const winner: CodenamesTeam = redLeft === 0 ? 'red' : 'blue';
          finishGame(state, winner, 'all_cards');
          pushSystemChat(
            `🏆 ${playerName} открыл «${card.word}»! Все агенты ${teamLabelGenitive(winner)} найдены — победа ${teamEmoji(winner)} ${teamLabelGenitive(winner)}!`,
            'guess_ok',
          );
          return { ok: true };
        }

        if (card.color === actorTeam) {
          state.guessesLeft = Math.max(0, state.guessesLeft - 1);
          pushSystemChat(
            `✅ ${playerName} открыл своего агента: «${card.word}»!`,
            'guess_ok',
          );
          if (state.guessesLeft <= 0) {
            const nextTeam = switchTurnToClue(state, players, nowMs);
            pushSystemChat(
              `🔄 Попытки закончились — ход переходит к ${teamEmoji(nextTeam)} ${teamLabelGenitive(nextTeam)}.`,
            );
          }
          return { ok: true };
        }

        const nextTeam = switchTurnToClue(state, players, nowMs);
        if (card.color === 'neutral') {
          pushSystemChat(
            `⚪ ${playerName} открыл мирного жителя «${card.word}». Ход переходит к ${teamEmoji(nextTeam)} ${teamLabelGenitive(nextTeam)}.`,
          );
        } else {
          pushSystemChat(
            `💥 ${playerName} открыл агента соперников «${card.word}»! Ход переходит к ${teamEmoji(nextTeam)} ${teamLabelGenitive(nextTeam)}.`,
          );
        }
        return { ok: true };
      }

      case 'end_turn': {
        if (state.phase !== 'guess') {
          return { ok: false, error: 'Завершить ход можно только в фазе отгадывания.' };
        }
        if (!canPlayerGuess(state, players, playerId)) {
          return { ok: false, error: 'Завершить ход может только игрок текущей команды.', status: 403 };
        }
        const playerName = getPlayerName(players, playerId);
        const nextTeam = switchTurnToClue(state, players, nowMs);
        pushSystemChat(
          `⏭️ ${playerName} завершил ход. Очередь ${teamEmoji(nextTeam)} ${teamLabelGenitive(nextTeam)}!`,
        );
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Только хост может начать новую партию.', status: 403 };
        if (players.length < 2) {
          return { ok: false, error: 'Для новой партии нужно минимум 2 игрока.' };
        }
        dealNewBoard(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Только хост может вернуть комнату в лобби.', status: 403 };
        state.phase = 'lobby';
        state.cards = [];
        state.currentClue = null;
        state.guessesLeft = 0;
        state.clueLog = [];
        state.winner = null;
        state.winReason = null;
        state.turnEndsAtMs = null;
        state.turnNumber = 0;
        pushSystemChat('🏠 Хост вернул комнату в лобби.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    if (state.phase !== 'clue' && state.phase !== 'guess') return false;
    if (state.config.turnSeconds <= 0 || state.turnEndsAtMs === null) return false;
    if (ctx.nowMs < state.turnEndsAtMs) return false;

    const prevTeam = state.turn;
    const nextTeam = switchTurnToClue(state, ctx.players, ctx.nowMs);
    ctx.pushSystemChat(
      `⏱️ Время хода ${teamEmoji(prevTeam)} ${teamLabelGenitive(prevTeam)} вышло! Ход переходит к ${teamEmoji(nextTeam)} ${teamLabelGenitive(nextTeam)}.`,
    );
    return true;
  },

  sanitizeForPlayer(state, playerId, players): CodenamesSanitizedState {
    const viewerMember = playerId ? state.members[playerId] : undefined;
    const viewerTeam: CodenamesTeam | null = viewerMember?.team ?? null;
    const viewerRole: CodenamesRole | null = viewerMember?.role ?? null;

    // Anti-cheat: unrevealed card colors are ONLY exposed to spymasters or after game finishes!
    const canSeeColors = state.phase === 'finished' || viewerRole === 'spymaster';

    const buildTeamSummary = (team: CodenamesTeam): CodenamesTeamSummary => {
      const members: Array<{ playerId: string; role: CodenamesRole }> = [];
      let spymasterId: string | null = null;
      for (const p of players) {
        const m = state.members[p.playerId];
        if (m?.team === team) {
          members.push({ playerId: p.playerId, role: m.role });
          if (m.role === 'spymaster' && spymasterId === null) {
            spymasterId = p.playerId;
          }
        }
      }
      return {
        spymasterId,
        playerIds: members.map((m) => m.playerId),
        members,
      };
    };

    return {
      phase: state.phase,
      config: { ...state.config },
      viewerTeam,
      viewerRole,
      canGiveClue: canPlayerGiveClue(state, playerId),
      canGuess: canPlayerGuess(state, players, playerId),
      startingTeam: state.startingTeam,
      turn: state.turn,
      turnNumber: state.turnNumber,
      currentClue: state.currentClue ? { ...state.currentClue } : null,
      guessesLeft: state.guessesLeft,
      clueLog: state.clueLog.map((c) => ({ ...c })),
      redLeft: countRemaining(state, 'red'),
      blueLeft: countRemaining(state, 'blue'),
      redTotal: countTotal(state, 'red'),
      blueTotal: countTotal(state, 'blue'),
      winner: state.winner,
      winReason: state.winReason,
      turnEndsAtMs: state.turnEndsAtMs,
      cards: state.cards.map((c) => ({
        index: c.index,
        word: c.word,
        color: c.revealed || canSeeColors ? c.color : null,
        revealed: c.revealed,
        revealedBy: c.revealedBy,
        marks: [...c.marks],
      })),
      teams: {
        red: buildTeamSummary('red'),
        blue: buildTeamSummary('blue'),
      },
    };
  },
};
