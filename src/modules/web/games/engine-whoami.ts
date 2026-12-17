import {
  editDistance,
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import { WHOAMI_PACKS } from './data-wave2.js';

export type WhoamiPack = 'all' | 'gamer' | 'culture' | 'fun';
export type WhoamiAssignMode = 'auto' | 'friends';
export type WhoamiPhase = 'lobby' | 'assign' | 'playing' | 'finished';

export interface WhoamiConfig {
  pack: WhoamiPack;
  assignMode: WhoamiAssignMode;
}

export interface WhoamiParticipantInternal {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  sticker: string;
  guessed: boolean;
  notes: string[];
  guessedOrder: number | null;
  assignedById: string | null;
}

export interface WhoamiGuessEntry {
  playerId: string;
  playerName: string;
  text: string;
  correct: boolean;
  ts: number;
}

export interface WhoamiState {
  phase: WhoamiPhase;
  round: number;
  config: WhoamiConfig;
  participants: WhoamiParticipantInternal[];
  assignDraftsByAuthor: Record<string, string>; // authorId -> sticker text for next player
  turnIndex: number;
  turnNumber: number;
  guessedCount: number;
  guessLog: WhoamiGuessEntry[];
  finishReason: string | null;
}

export interface WhoamiParticipantPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  sticker: string | null;
  guessed: boolean;
  guessedOrder: number | null;
  notes: string[];
  notesCount: number;
  isCurrentTurn: boolean;
  hasAssignedSticker: boolean;
  assignedById: string | null;
}

export interface WhoamiAssignTargetPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
}

export interface WhoamiSanitizedState {
  phase: WhoamiPhase;
  round: number;
  config: WhoamiConfig;
  minPlayers: number;
  maxPlayers: number;
  participants: WhoamiParticipantPublic[];

  // Фаза 'assign' (assignMode === 'friends')
  myAssignTarget: WhoamiAssignTargetPublic | null;
  myAssignedText: string | null;
  hasAssigned: boolean;
  assignedAuthorIds: string[];

  // Ход и прогресс
  currentTurnPlayerId: string | null;
  turnNumber: number;
  guessedCount: number;
  remainingCount: number;

  // Персональная проекция зрителя (античит: свой стикер скрыт до угадывания или финала!)
  isParticipant: boolean;
  isMyTurn: boolean;
  amGuessed: boolean;
  mySticker: string | null;
  myNotes: string[];
  myGuessedOrder: number | null;

  // Журнал попыток и финал
  guessLog: WhoamiGuessEntry[];
  finishReason: string | null;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 12;
const MAX_STICKER_LEN = 48;
const MAX_NOTE_LEN = 80;
const MAX_NOTES_PER_PLAYER = 30;
const MAX_GUESS_LOG = 30;
const VALID_PACKS: readonly WhoamiPack[] = ['all', 'gamer', 'culture', 'fun'];

function defaultConfig(): WhoamiConfig {
  return {
    pack: 'all',
    assignMode: 'auto',
  };
}

function isPack(value: unknown): value is WhoamiPack {
  return typeof value === 'string' && (VALID_PACKS as readonly string[]).includes(value);
}

function isAssignMode(value: unknown): value is WhoamiAssignMode {
  return value === 'auto' || value === 'friends';
}

function cleanLine(raw: string, maxLen: number): string {
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function findParticipant(
  state: WhoamiState,
  playerId: string,
): WhoamiParticipantInternal | undefined {
  return state.participants.find((p) => p.playerId === playerId);
}

function buildUniqueStickerPool(pack: WhoamiPack): string[] {
  const raw = WHOAMI_PACKS[pack];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const item of raw) {
    const norm = normalizeGuessText(item);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    unique.push(item);
  }
  return shuffleArray(unique);
}

function getAssignTargetIndex(authorIndex: number, total: number): number {
  return (authorIndex + 1) % total;
}

function getCurrentTurnPlayer(state: WhoamiState): WhoamiParticipantInternal | null {
  if (state.phase !== 'playing' || state.participants.length === 0) return null;
  const cur = state.participants[state.turnIndex % state.participants.length];
  if (cur && !cur.guessed) return cur;
  return state.participants.find((p) => !p.guessed) ?? null;
}

function advanceTurnToNextUnguessed(state: WhoamiState): WhoamiParticipantInternal | null {
  const n = state.participants.length;
  if (n === 0) return null;
  for (let step = 1; step <= n; step++) {
    const idx = (state.turnIndex + step) % n;
    const candidate = state.participants[idx];
    if (candidate && !candidate.guessed) {
      state.turnIndex = idx;
      state.turnNumber += 1;
      return candidate;
    }
  }
  return null;
}

function checkAutoFinish(
  state: WhoamiState,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): boolean {
  const unguessed = state.participants.filter((p) => !p.guessed);
  const shouldFinish =
    state.participants.length >= 2 ? unguessed.length <= 1 : unguessed.length === 0;

  if (!shouldFinish) return false;

  state.phase = 'finished';
  const lastOne = unguessed[0];
  if (lastOne) {
    state.finishReason = `Игра завершена! Все угадали своих персонажей, кроме ${lastOne.name} (на лбу было: «${lastOne.sticker}»).`;
  } else {
    state.finishReason = 'Игра завершена! Абсолютно все угадали своих персонажей!';
  }
  pushSystemChat(`🏆 ${state.finishReason}`, 'guess_ok');
  return true;
}

function isStickerGuessMatch(rawGuess: string, rawSticker: string): boolean {
  const guess = normalizeGuessText(rawGuess);
  const full = normalizeGuessText(rawSticker);
  if (!guess || !full) return false;

  const allowedDist = (target: string): number => {
    if (target.length <= 2) return 0;
    if (target.length <= 3) return 1;
    return 2;
  };

  if (guess === full || editDistance(guess, full, 2) <= allowedDist(full)) {
    return true;
  }

  // Также засчитываем имя без подсказки в скобках, напр. «Пудж (Dota 2)» -> «Пудж»
  const withoutParens = rawSticker.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const base = normalizeGuessText(withoutParens);
  if (base && base !== full) {
    if (guess === base || editDistance(guess, base, 2) <= allowedDist(base)) {
      return true;
    }
  }

  return false;
}

function markPlayerGuessed(
  state: WhoamiState,
  target: WhoamiParticipantInternal,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
  message: string,
): void {
  const wasCurrentTurn = getCurrentTurnPlayer(state)?.playerId === target.playerId;

  target.guessed = true;
  state.guessedCount += 1;
  target.guessedOrder = state.guessedCount;

  pushSystemChat(message, 'guess_ok');

  if (checkAutoFinish(state, pushSystemChat)) {
    return;
  }

  if (wasCurrentTurn) {
    const next = advanceTurnToNextUnguessed(state);
    if (next) {
      pushSystemChat(`➡️ Теперь вопросы задаёт ${next.name}!`, 'system');
    }
  }
}

function startNewGame(
  state: WhoamiState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры «Кто я?» нужно минимум ${MIN_PLAYERS} игрока.` };
  }
  if (players.length > MAX_PLAYERS) {
    return { ok: false, error: `В «Кто я?» может участвовать не более ${MAX_PLAYERS} игроков.` };
  }

  const ordered = shuffleArray(players);
  state.round += 1;
  state.assignDraftsByAuthor = {};
  state.turnIndex = 0;
  state.turnNumber = 1;
  state.guessedCount = 0;
  state.guessLog = [];
  state.finishReason = null;

  if (state.config.assignMode === 'friends') {
    state.participants = ordered.map((p) => ({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      sticker: '',
      guessed: false,
      notes: [],
      guessedOrder: null,
      assignedById: null,
    }));
    state.phase = 'assign';
    pushSystemChat(
      `✍️ Раунд #${state.round}: режим «Придумай другу»! Каждый тайно вписывает персонажа на лоб следующему игроку по кругу.`,
      'system',
    );
    return { ok: true };
  }

  const deck = buildUniqueStickerPool(state.config.pack);
  state.participants = ordered.map((p, idx) => ({
    playerId: p.playerId,
    name: p.name,
    avatar: p.avatar,
    color: p.color,
    sticker: deck[idx % deck.length] ?? 'Капибара',
    guessed: false,
    notes: [],
    guessedOrder: null,
    assignedById: null,
  }));
  state.phase = 'playing';

  const first = state.participants[0];
  pushSystemChat(
    `🏷️ Раунд #${state.round} начался! Стикеры наклеены на лбы — все видят чужих персонажей, кроме своего! Первым задаёт вопросы ${first?.name ?? 'Игрок'}.`,
    'system',
  );
  return { ok: true };
}

function resetToLobby(state: WhoamiState): void {
  state.phase = 'lobby';
  state.participants = [];
  state.assignDraftsByAuthor = {};
  state.turnIndex = 0;
  state.turnNumber = 0;
  state.guessedCount = 0;
  state.guessLog = [];
  state.finishReason = null;
}

export const whoamiEngine: PartyGameEngine<WhoamiState> = {
  gameId: 'whoami',

  createInitialState(): WhoamiState {
    return {
      phase: 'lobby',
      round: 0,
      config: defaultConfig(),
      participants: [],
      assignDraftsByAuthor: {},
      turnIndex: 0,
      turnNumber: 0,
      guessedCount: 0,
      guessLog: [],
      finishReason: null,
    };
  },

  onPlayersChanged(state, players): void {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    for (const part of state.participants) {
      const live = liveById.get(part.playerId);
      if (live) {
        part.name = live.name;
        part.avatar = live.avatar;
        part.color = live.color;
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
          return { ok: false, error: 'Некорректный набор персонажей.' };
        }
        state.config.pack = payload['pack'];
      }
      if (payload['assignMode'] !== undefined) {
        if (!isAssignMode(payload['assignMode'])) {
          return { ok: false, error: 'Некорректный режим раздачи стикеров.' };
        }
        state.config.assignMode = payload['assignMode'];
      }
      return { ok: true };
    }

    if (action === 'start') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (state.phase !== 'lobby' && state.phase !== 'finished') {
        return { ok: false, error: 'Раунд уже идёт.' };
      }
      return startNewGame(state, players, pushSystemChat);
    }

    if (action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Начать новый раунд может только хост.', status: 403 };
      if (state.phase !== 'finished' && state.phase !== 'lobby') {
        return { ok: false, error: 'Сначала завершите текущий раунд.' };
      }
      return startNewGame(state, players, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть комнату в лобби может только хост.', status: 403 };
      resetToLobby(state);
      pushSystemChat('🔄 Хост вернул комнату в лобби.', 'system');
      return { ok: true };
    }

    if (action === 'assign_sticker') {
      if (state.phase !== 'assign') {
        return { ok: false, error: 'Сейчас не фаза загадывания персонажей.' };
      }
      const authorIndex = state.participants.findIndex((p) => p.playerId === playerId);
      if (authorIndex < 0) {
        return { ok: false, error: 'Только участники раунда могут писать стикеры.', status: 403 };
      }

      const rawText = typeof payload['text'] === 'string' ? payload['text'] : '';
      const text = cleanLine(rawText, MAX_STICKER_LEN);
      if (!text) {
        return { ok: false, error: 'Впишите имя персонажа или предмет.' };
      }

      const targetIndex = getAssignTargetIndex(authorIndex, state.participants.length);
      const target = state.participants[targetIndex];
      if (!target) {
        return { ok: false, error: 'Получатель стикера не найден.' };
      }

      state.assignDraftsByAuthor[playerId] = text;
      target.sticker = text;
      target.assignedById = playerId;

      if (Object.keys(state.assignDraftsByAuthor).length >= state.participants.length) {
        state.phase = 'playing';
        state.turnIndex = 0;
        state.turnNumber = 1;
        const first = state.participants[0];
        pushSystemChat(
          `🏷️ Все стикеры готовы и наклеены! Первым задаёт да/нет вопросы ${first?.name ?? 'Игрок'}.`,
          'system',
        );
      }
      return { ok: true };
    }

    if (action === 'fill_random') {
      if (state.phase !== 'assign') {
        return { ok: false, error: 'Дозаполнение доступно только на этапе загадывания.' };
      }
      if (!isHost) {
        return { ok: false, error: 'Запустить игру с автозаполнением может только хост.', status: 403 };
      }

      const usedNorm = new Set(
        state.participants
          .map((p) => normalizeGuessText(p.sticker))
          .filter((s) => s.length > 0),
      );
      const pool = buildUniqueStickerPool(state.config.pack).filter(
        (item) => !usedNorm.has(normalizeGuessText(item)),
      );
      let poolIdx = 0;

      for (let i = 0; i < state.participants.length; i++) {
        const target = state.participants[i]!;
        if (!target.sticker) {
          target.sticker = pool[poolIdx % Math.max(1, pool.length)] ?? 'Капибара';
          target.assignedById = null;
          poolIdx += 1;
        }
      }

      state.phase = 'playing';
      state.turnIndex = 0;
      state.turnNumber = 1;
      const first = state.participants[0];
      pushSystemChat(
        `🎲 Хост автозаполнил оставшиеся стикеры! Начинаем — первым спрашивает ${first?.name ?? 'Игрок'}.`,
        'system',
      );
      return { ok: true };
    }

    if (action === 'add_note') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Заметки можно добавлять только во время игры.' };
      }
      const me = findParticipant(state, playerId);
      if (!me) return { ok: false, error: 'Заметки доступны только участникам.', status: 403 };

      const rawText = typeof payload['text'] === 'string' ? payload['text'] : '';
      const text = cleanLine(rawText, MAX_NOTE_LEN);
      if (!text) return { ok: false, error: 'Пустая заметка.' };

      if (me.notes.length >= MAX_NOTES_PER_PLAYER) {
        return { ok: false, error: `Максимум ${MAX_NOTES_PER_PLAYER} заметок.` };
      }
      me.notes.push(text);
      return { ok: true };
    }

    if (action === 'remove_note') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Удалять заметки можно только во время игры.' };
      }
      const me = findParticipant(state, playerId);
      if (!me) return { ok: false, error: 'Недостаточно прав.', status: 403 };

      const idx = Number(payload['index']);
      if (!Number.isInteger(idx) || idx < 0 || idx >= me.notes.length) {
        return { ok: false, error: 'Заметка не найдена.' };
      }
      me.notes.splice(idx, 1);
      return { ok: true };
    }

    if (action === 'next_turn') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Передать ход можно только во время игры.' };
      }
      const cur = getCurrentTurnPlayer(state);
      const isParticipant = findParticipant(state, playerId) !== undefined;
      if (!isHost && (!isParticipant || (cur !== null && cur.playerId !== playerId))) {
        return { ok: false, error: 'Передать ход может текущий игрок или хост.', status: 403 };
      }

      const next = advanceTurnToNextUnguessed(state);
      if (!next) {
        checkAutoFinish(state, pushSystemChat);
        return { ok: true };
      }

      pushSystemChat(`➡️ Ход переходит к ${next.name}! Задавай вопросы.`, 'system');
      return { ok: true };
    }

    if (action === 'guess_self') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Угадывать можно только во время игры.' };
      }
      const me = findParticipant(state, playerId);
      if (!me) return { ok: false, error: 'Угадывать могут только участники раунда.', status: 403 };
      if (me.guessed) return { ok: false, error: 'Ты уже угадал своего персонажа!' };

      const rawText = typeof payload['text'] === 'string' ? payload['text'] : '';
      const text = cleanLine(rawText, MAX_STICKER_LEN);
      if (!text) return { ok: false, error: 'Введи свою догадку!' };

      const correct = isStickerGuessMatch(text, me.sticker);
      state.guessLog.push({
        playerId: me.playerId,
        playerName: me.name,
        text,
        correct,
        ts: nowMs,
      });
      if (state.guessLog.length > MAX_GUESS_LOG) {
        state.guessLog.splice(0, state.guessLog.length - MAX_GUESS_LOG);
      }

      if (correct) {
        markPlayerGuessed(
          state,
          me,
          pushSystemChat,
          `🎉 ${me.name} угадал своего персонажа — это «${me.sticker}»! (Место #${state.guessedCount + 1})`,
        );
      } else {
        pushSystemChat(`❌ ${me.name} попробовал «${text}» — мимо!`, 'system');
      }
      return { ok: true };
    }

    if (action === 'confirm_guessed') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Подтверждать угадывание можно только во время игры.' };
      }
      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      if (!targetId) return { ok: false, error: 'Укажите игрока.' };

      const actorParticipant = findParticipant(state, playerId);
      if (!isHost && (!actorParticipant || playerId === targetId)) {
        return {
          ok: false,
          error: 'Подтвердить угадывание может хост или любой другой участник.',
          status: 403,
        };
      }

      const target = findParticipant(state, targetId);
      if (!target) return { ok: false, error: 'Игрок не участвует в раунде.' };
      if (target.guessed) return { ok: false, error: 'Этот игрок уже отмечен как угадавший.' };

      const actorName =
        actorParticipant?.name ?? players.find((p) => p.playerId === playerId)?.name ?? 'Ведущий';

      markPlayerGuessed(
        state,
        target,
        pushSystemChat,
        `🎉 ${actorName} подтвердил в голосе: ${target.name} угадал себя — это «${target.sticker}»! (Место #${state.guessedCount + 1})`,
      );
      return { ok: true };
    }

    if (action === 'finish') {
      if (!isHost) return { ok: false, error: 'Завершить игру досрочно может только хост.', status: 403 };
      if (state.phase !== 'playing' && state.phase !== 'assign') {
        return { ok: false, error: 'Игра сейчас не идёт.' };
      }
      state.phase = 'finished';
      state.finishReason = 'Хост завершил раунд и открыл все стикеры!';
      pushSystemChat(`🏁 ${state.finishReason}`, 'system');
      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  sanitizeForPlayer(state, playerId, players): WhoamiSanitizedState {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    const viewerIndex = playerId
      ? state.participants.findIndex((p) => p.playerId === playerId)
      : -1;
    const viewer = viewerIndex >= 0 ? state.participants[viewerIndex] : undefined;
    const isFinished = state.phase === 'finished';
    const isPlaying = state.phase === 'playing';
    const isAssign = state.phase === 'assign';
    const currentTurnPlayer = getCurrentTurnPlayer(state);

    let myAssignTarget: WhoamiAssignTargetPublic | null = null;
    if (isAssign && viewer && state.participants.length >= 2) {
      const targetIdx = getAssignTargetIndex(viewerIndex, state.participants.length);
      const target = state.participants[targetIdx];
      if (target) {
        const live = liveById.get(target.playerId);
        myAssignTarget = {
          playerId: target.playerId,
          name: live ? live.name : target.name,
          avatar: live ? live.avatar : target.avatar,
          color: live ? live.color : target.color,
        };
      }
    }

    const assignedAuthorIds = isAssign
      ? state.participants
          .filter((p) => state.assignDraftsByAuthor[p.playerId] !== undefined)
          .map((p) => p.playerId)
      : [];
    const assignedAuthorSet = new Set(assignedAuthorIds);

    // ГЛАВНОЕ ПРАВИЛО АНТИЧИТА «КТО Я?»:
    // - В 'playing' участник видит стикеры ВСЕХ ДРУГИХ игроков, а свой — строго null (пока не угадает!).
    // - Неучаствующий зритель (null/инкогнито) не видит стикеры до 'finished', чтобы нельзя было подсмотреть со 2-й вкладки!
    // - В 'assign' стикеры скрыты у всех (автор видит только свой myAssignedText).
    // - В 'finished' открыты абсолютно все стикеры!
    const participants: WhoamiParticipantPublic[] = state.participants.map((p) => {
      const live = liveById.get(p.playerId);
      const isSelf = viewer !== undefined && p.playerId === viewer.playerId;

      let visibleSticker: string | null = null;
      if (isFinished) {
        visibleSticker = p.sticker || null;
      } else if (isPlaying && viewer !== undefined) {
        if (!isSelf || p.guessed) {
          visibleSticker = p.sticker;
        }
      }

      const showNotes = isSelf || isFinished;

      return {
        playerId: p.playerId,
        name: live ? live.name : p.name,
        avatar: live ? live.avatar : p.avatar,
        color: live ? live.color : p.color,
        sticker: visibleSticker,
        guessed: p.guessed,
        guessedOrder: p.guessedOrder,
        notes: showNotes ? [...p.notes] : [],
        notesCount: p.notes.length,
        isCurrentTurn:
          isPlaying && currentTurnPlayer !== null && currentTurnPlayer.playerId === p.playerId,
        hasAssignedSticker: assignedAuthorSet.has(p.playerId),
        assignedById: isFinished ? p.assignedById : null,
      };
    });

    const mySticker: string | null =
      viewer && (isFinished || (isPlaying && viewer.guessed)) ? viewer.sticker || null : null;

    const myAssignedText =
      isAssign && viewer ? (state.assignDraftsByAuthor[viewer.playerId] ?? null) : null;

    const remainingCount = state.participants.filter((p) => !p.guessed).length;

    return {
      phase: state.phase,
      round: state.round,
      config: { ...state.config },
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,
      participants,

      myAssignTarget,
      myAssignedText,
      hasAssigned: myAssignedText !== null,
      assignedAuthorIds,

      currentTurnPlayerId: currentTurnPlayer ? currentTurnPlayer.playerId : null,
      turnNumber: state.turnNumber,
      guessedCount: state.guessedCount,
      remainingCount,

      isParticipant: viewer !== undefined,
      isMyTurn:
        isPlaying &&
        viewer !== undefined &&
        currentTurnPlayer !== null &&
        currentTurnPlayer.playerId === viewer.playerId,
      amGuessed: viewer ? viewer.guessed : false,
      mySticker,
      myNotes: viewer ? [...viewer.notes] : [],
      myGuessedOrder: viewer ? viewer.guessedOrder : null,

      guessLog: state.guessLog.map((g) => ({ ...g })),
      finishReason: isFinished ? state.finishReason : null,
    };
  },
};
