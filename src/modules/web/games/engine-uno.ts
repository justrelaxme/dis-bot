import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type UnoColor = 'red' | 'blue' | 'green' | 'yellow';
export type UnoCardColor = UnoColor | 'wild';
export type UnoCardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export type UnoPhase = 'lobby' | 'playing' | 'finished';

export interface UnoConfig {
  stacking: boolean;
  startCards: 5 | 7;
}

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoCardValue;
}

export interface UnoHandCard extends UnoCard {
  playable: boolean;
}

export interface UnoParticipantInternal {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
}

export interface UnoLastAction {
  playerId: string;
  playerName: string;
  type: 'start' | 'play' | 'draw' | 'uno' | 'catch_uno';
  card: UnoCard | null;
  chosenColor: UnoColor | null;
  drawCount: number;
  targetId: string | null;
  text: string;
  ts: number;
}

export interface UnoPlayerPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  cardCount: number;
  calledUno: boolean;
  isCurrentTurn: boolean;
  isVulnerable: boolean;
  wins: number;
}

export interface UnoStandingPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  cardCount: number;
  points: number;
  place: number;
}

export interface UnoState {
  phase: UnoPhase;
  round: number;
  config: UnoConfig;
  participants: UnoParticipantInternal[];
  playerOrder: string[];
  hands: Record<string, UnoCard[]>;
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  currentPlayerId: string | null;
  direction: 1 | -1;
  activeColor: UnoColor;
  pendingDraw: number;
  calledUnoByPlayer: Record<string, boolean>;
  unoVulnerableId: string | null;
  lastAction: UnoLastAction | null;
  winnerId: string | null;
  wins: Record<string, number>;
}

export interface UnoSanitizedState {
  phase: UnoPhase;
  round: number;
  config: UnoConfig;
  isParticipant: boolean;
  currentPlayerId: string | null;
  direction: 1 | -1;
  activeColor: UnoColor;
  pendingDraw: number;
  topDiscard: UnoCard | null;
  discardCount: number;
  drawPileCount: number;
  myHand: UnoHandCard[];
  isMyTurn: boolean;
  canDraw: boolean;
  canCallUno: boolean;
  canCatchUno: boolean;
  unoVulnerableId: string | null;
  playersState: UnoPlayerPublic[];
  lastAction: UnoLastAction | null;
  winnerId: string | null;
  wins: Record<string, number>;
  finalStandings: UnoStandingPublic[];
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;

const UNO_COLORS: readonly UnoColor[] = ['red', 'blue', 'green', 'yellow'];

const COLOR_ORDER: Record<UnoCardColor, number> = {
  red: 0,
  blue: 1,
  green: 2,
  yellow: 3,
  wild: 4,
};

const VALUE_ORDER: Record<UnoCardValue, number> = {
  '0': 0,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  skip: 10,
  reverse: 11,
  draw2: 12,
  wild: 13,
  wild4: 14,
};

const COLOR_LABELS: Record<UnoColor, string> = {
  red: '🔴 Красный',
  blue: '🔵 Синий',
  green: '🟢 Зелёный',
  yellow: '🟡 Жёлтый',
};

const NUMBER_VALUES_PAIR: readonly UnoCardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const ACTION_VALUES_PAIR: readonly UnoCardValue[] = ['skip', 'reverse', 'draw2'];

function isUnoColor(value: unknown): value is UnoColor {
  return value === 'red' || value === 'blue' || value === 'green' || value === 'yellow';
}

function defaultConfig(): UnoConfig {
  return {
    stacking: true,
    startCards: 7,
  };
}

/** Создаёт стандартную колоду UNO из 108 карт с уникальными идентификаторами. */
function createUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];

  for (const color of UNO_COLORS) {
    deck.push({ id: `${color}_0_0`, color, value: '0' });
    for (const val of NUMBER_VALUES_PAIR) {
      deck.push({ id: `${color}_${val}_0`, color, value: val });
      deck.push({ id: `${color}_${val}_1`, color, value: val });
    }
    for (const val of ACTION_VALUES_PAIR) {
      deck.push({ id: `${color}_${val}_0`, color, value: val });
      deck.push({ id: `${color}_${val}_1`, color, value: val });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `wild_wild_${i}`, color: 'wild', value: 'wild' });
    deck.push({ id: `wild_wild4_${i}`, color: 'wild', value: 'wild4' });
  }

  return shuffleArray(deck);
}

function getTopDiscard(state: UnoState): UnoCard | null {
  return state.discardPile.length > 0 ? (state.discardPile[state.discardPile.length - 1] ?? null) : null;
}

function findParticipantName(state: UnoState, playerId: string | null): string {
  if (!playerId) return 'Игрок';
  return state.participants.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function isNumberCard(card: UnoCard): boolean {
  return card.color !== 'wild' && VALUE_ORDER[card.value] <= 9;
}

function cardPoints(card: UnoCard): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50;
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') return 20;
  return Number(card.value);
}

function sortHand(cards: readonly UnoCard[]): UnoCard[] {
  return [...cards].sort((a, b) => {
    const colorDiff = COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
    if (colorDiff !== 0) return colorDiff;
    const valDiff = VALUE_ORDER[a.value] - VALUE_ORDER[b.value];
    if (valDiff !== 0) return valDiff;
    return a.id.localeCompare(b.id);
  });
}

function formatCardName(card: UnoCard): string {
  if (card.value === 'wild') return '🌈 Дикая карта';
  if (card.value === 'wild4') return '🌈 +4 Дикая';
  const colorEmoji =
    card.color === 'red' ? '🔴' : card.color === 'blue' ? '🔵' : card.color === 'green' ? '🟢' : '🟡';
  if (card.value === 'skip') return `${colorEmoji} Пропуск`;
  if (card.value === 'reverse') return `${colorEmoji} Реверс`;
  if (card.value === 'draw2') return `${colorEmoji} +2`;
  return `${colorEmoji} ${card.value}`;
}

/** Перемешивает сброс в колоду добора (оставляя верхнюю карту на столе), если добор пуст. */
function reshuffleDiscardIfNeeded(
  state: UnoState,
  pushSystemChat?: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.drawPile.length > 0) return;
  if (state.discardPile.length <= 1) return;

  const top = state.discardPile[state.discardPile.length - 1];
  if (!top) return;

  const recycled = state.discardPile.slice(0, -1);
  state.drawPile = shuffleArray(recycled);
  state.discardPile = [top];
  pushSystemChat?.(`🔄 Колода закончилась — сброс перемешан заново (${state.drawPile.length} карт).`, 'system');
}

function drawCards(
  state: UnoState,
  count: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): UnoCard[] {
  const drawn: UnoCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.drawPile.length === 0) {
      reshuffleDiscardIfNeeded(state, pushSystemChat);
    }
    const card = state.drawPile.pop();
    if (!card) break;
    drawn.push(card);
  }
  if (state.drawPile.length === 0 && state.discardPile.length > 1) {
    reshuffleDiscardIfNeeded(state, pushSystemChat);
  }
  return drawn;
}

function getNextPlayerId(state: UnoState, fromId: string, steps = 1): string | null {
  const n = state.playerOrder.length;
  if (n === 0) return null;
  const idx = state.playerOrder.indexOf(fromId);
  if (idx < 0) return state.playerOrder[0] ?? null;
  const nextIdx = (((idx + steps * state.direction) % n) + n) % n;
  return state.playerOrder[nextIdx] ?? null;
}

function canPlayCard(state: UnoState, card: UnoCard): boolean {
  if (state.phase !== 'playing') return false;
  const top = getTopDiscard(state);

  if (state.pendingDraw > 0) {
    if (!state.config.stacking) return false;
    if (top?.value === 'draw2') return card.value === 'draw2';
    if (top?.value === 'wild4') return card.value === 'wild4';
    return false;
  }

  if (card.color === 'wild') return true;
  if (card.color === state.activeColor) return true;
  if (top && card.value === top.value) return true;
  return false;
}

function startNewMatch(
  state: UnoState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры в UNO нужно минимум ${MIN_PLAYERS} игрока.` };
  }
  if (players.length > MAX_PLAYERS) {
    return { ok: false, error: `В UNO могут играть максимум ${MAX_PLAYERS} игроков.` };
  }

  const participants: UnoParticipantInternal[] = players.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    avatar: p.avatar,
    color: p.color,
  }));
  const playerOrder = participants.map((p) => p.playerId);

  let deck = createUnoDeck();
  const hands: Record<string, UnoCard[]> = {};
  const calledUnoByPlayer: Record<string, boolean> = {};

  for (const pid of playerOrder) {
    const hand: UnoCard[] = [];
    for (let i = 0; i < state.config.startCards; i++) {
      const c = deck.pop();
      if (c) hand.push(c);
    }
    hands[pid] = hand;
    calledUnoByPlayer[pid] = false;
    if (state.wins[pid] === undefined) {
      state.wins[pid] = 0;
    }
  }

  // Первая карта на столе — обычная цифровая цветная карта для честного старта
  let firstIdx = deck.findIndex((c) => isNumberCard(c));
  if (firstIdx < 0) firstIdx = deck.length - 1;
  const firstCard = deck.splice(firstIdx, 1)[0];
  deck = shuffleArray(deck);

  const initialDiscard: UnoCard[] = firstCard ? [firstCard] : [];
  const activeColor: UnoColor =
    firstCard && isUnoColor(firstCard.color)
      ? firstCard.color
      : (UNO_COLORS[Math.floor(Math.random() * UNO_COLORS.length)] ?? 'red');

  const firstPlayerId = playerOrder[Math.floor(Math.random() * playerOrder.length)] ?? playerOrder[0] ?? null;
  const firstPlayerName = participants.find((p) => p.playerId === firstPlayerId)?.name ?? 'Игрок';

  state.phase = 'playing';
  state.round += 1;
  state.participants = participants;
  state.playerOrder = playerOrder;
  state.hands = hands;
  state.drawPile = deck;
  state.discardPile = initialDiscard;
  state.currentPlayerId = firstPlayerId;
  state.direction = 1;
  state.activeColor = activeColor;
  state.pendingDraw = 0;
  state.calledUnoByPlayer = calledUnoByPlayer;
  state.unoVulnerableId = null;
  state.winnerId = null;

  const startText = `🃏 Партия #${state.round} началась (${state.config.startCards} карт, стэкинг ${state.config.stacking ? 'ВКЛ' : 'ВЫКЛ'})! На столе: ${firstCard ? formatCardName(firstCard) : COLOR_LABELS[activeColor]}. Первым ходит ${firstPlayerName}.`;
  state.lastAction = {
    playerId: firstPlayerId ?? 'system',
    playerName: firstPlayerName,
    type: 'start',
    card: firstCard ? { ...firstCard } : null,
    chosenColor: null,
    drawCount: 0,
    targetId: null,
    text: startText,
    ts: nowMs,
  };

  pushSystemChat(startText, 'system');
  return { ok: true };
}

function resetToLobby(state: UnoState): void {
  state.phase = 'lobby';
  state.participants = [];
  state.playerOrder = [];
  state.hands = {};
  state.drawPile = [];
  state.discardPile = [];
  state.currentPlayerId = null;
  state.direction = 1;
  state.activeColor = 'red';
  state.pendingDraw = 0;
  state.calledUnoByPlayer = {};
  state.unoVulnerableId = null;
  state.lastAction = null;
  state.winnerId = null;
}

function buildFinalStandings(
  state: UnoState,
  liveById: ReadonlyMap<string, PartyPlayer>,
): UnoStandingPublic[] {
  const rows = state.participants.map((p) => {
    const live = liveById.get(p.playerId);
    const hand = state.hands[p.playerId] ?? [];
    const points = hand.reduce((sum, c) => sum + cardPoints(c), 0);
    return {
      playerId: p.playerId,
      name: live ? live.name : p.name,
      avatar: live ? live.avatar : p.avatar,
      color: live ? live.color : p.color,
      cardCount: hand.length,
      points,
      place: 1,
    };
  });

  rows.sort((a, b) => {
    if (a.playerId === state.winnerId) return -1;
    if (b.playerId === state.winnerId) return 1;
    if (a.cardCount !== b.cardCount) return a.cardCount - b.cardCount;
    return a.points - b.points;
  });

  return rows.map((row, idx) => ({ ...row, place: idx + 1 }));
}

export const unoEngine: PartyGameEngine<UnoState> = {
  gameId: 'uno',

  createInitialState(): UnoState {
    return {
      phase: 'lobby',
      round: 0,
      config: defaultConfig(),
      participants: [],
      playerOrder: [],
      hands: {},
      drawPile: [],
      discardPile: [],
      currentPlayerId: null,
      direction: 1,
      activeColor: 'red',
      pendingDraw: 0,
      calledUnoByPlayer: {},
      unoVulnerableId: null,
      lastAction: null,
      winnerId: null,
      wins: {},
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

    if (action === 'config' || action === 'set_config') {
      if (!isHost) return { ok: false, error: 'Менять настройки может только хост.', status: 403 };
      if (state.phase !== 'lobby') return { ok: false, error: 'Настройки доступны только в лобби.' };

      if (typeof payload['stacking'] === 'boolean') {
        state.config.stacking = payload['stacking'];
      }
      if (payload['startCards'] === 5 || payload['startCards'] === 7) {
        state.config.startCards = payload['startCards'];
      }
      return { ok: true };
    }

    if (action === 'start') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (state.phase !== 'lobby' && state.phase !== 'finished') {
        return { ok: false, error: 'Партия уже идёт.' };
      }
      return startNewMatch(state, players, nowMs, pushSystemChat);
    }

    if (action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Начать реванш может только хост.', status: 403 };
      if (state.phase !== 'finished' && state.phase !== 'lobby') {
        return { ok: false, error: 'Сначала завершите текущую партию.' };
      }
      return startNewMatch(state, players, nowMs, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть комнату в лобби может только хост.', status: 403 };
      resetToLobby(state);
      pushSystemChat('🔄 Хост вернул комнату в лобби.', 'system');
      return { ok: true };
    }

    if (action === 'call_uno') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Кричать UNO можно только во время партии.' };
      }
      const hand = state.hands[playerId];
      if (!hand) {
        return { ok: false, error: 'Ты не участвуешь в этой партии.' };
      }
      if (hand.length === 0 || hand.length > 2) {
        return { ok: false, error: 'Кричать UNO можно только когда осталось 1 или 2 карты!' };
      }
      if (state.calledUnoByPlayer[playerId] && state.unoVulnerableId !== playerId) {
        return { ok: false, error: 'Ты уже крикнул UNO!' };
      }

      state.calledUnoByPlayer[playerId] = true;
      if (state.unoVulnerableId === playerId) {
        state.unoVulnerableId = null;
      }

      const callerName = findParticipantName(state, playerId);
      const text = `📣 ${callerName} кричит: «UNO!» 🔥`;
      state.lastAction = {
        playerId,
        playerName: callerName,
        type: 'uno',
        card: null,
        chosenColor: null,
        drawCount: 0,
        targetId: null,
        text,
        ts: nowMs,
      };
      pushSystemChat(text, 'guess_close');
      return { ok: true };
    }

    if (action === 'catch_uno') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Ловить на UNO можно только во время партии.' };
      }
      if (!state.hands[playerId]) {
        return { ok: false, error: 'Только участники партии могут поймать игрока.' };
      }

      const rawTarget = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      const targetId = rawTarget || (state.unoVulnerableId && state.unoVulnerableId !== playerId ? state.unoVulnerableId : '');
      if (!targetId) {
        return { ok: false, error: 'Сейчас некого ловить на забытом UNO.' };
      }
      if (targetId === playerId) {
        return { ok: false, error: 'Нельзя поймать самого себя!' };
      }

      const targetHand = state.hands[targetId];
      if (!targetHand) {
        return { ok: false, error: 'Указанный игрок не найден в партии.' };
      }
      if (state.unoVulnerableId !== targetId || targetHand.length !== 1 || state.calledUnoByPlayer[targetId]) {
        return { ok: false, error: 'Этого игрока сейчас нельзя поймать на UNO.' };
      }

      const penalty = drawCards(state, 2, pushSystemChat);
      targetHand.push(...penalty);
      state.calledUnoByPlayer[targetId] = false;
      state.unoVulnerableId = null;

      const catcherName = findParticipantName(state, playerId);
      const targetName = findParticipantName(state, targetId);
      const text = `🚨 ${catcherName} поймал ${targetName} — забыл крикнуть «UNO!» Штраф: +${penalty.length} карты!`;
      state.lastAction = {
        playerId,
        playerName: catcherName,
        type: 'catch_uno',
        card: null,
        chosenColor: null,
        drawCount: penalty.length,
        targetId,
        text,
        ts: nowMs,
      };
      pushSystemChat(text, 'guess_ok');
      return { ok: true };
    }

    if (action === 'draw_card') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Сейчас нельзя брать карты.' };
      }
      if (state.currentPlayerId !== playerId) {
        return { ok: false, error: 'Сейчас не твой ход.' };
      }
      const hand = state.hands[playerId];
      if (!hand) {
        return { ok: false, error: 'Ты не участвуешь в этой партии.' };
      }

      // Начало следующего действия снимает уязвимость UNO предыдущего игрока
      state.unoVulnerableId = null;

      const wasPending = state.pendingDraw > 0;
      const toDraw = Math.max(1, state.pendingDraw);
      const drawn = drawCards(state, toDraw, pushSystemChat);
      hand.push(...drawn);
      state.calledUnoByPlayer[playerId] = false;
      state.pendingDraw = 0;

      const nextId = getNextPlayerId(state, playerId, 1);
      state.currentPlayerId = nextId;

      const playerName = findParticipantName(state, playerId);
      const nextName = findParticipantName(state, nextId);
      const text = wasPending
        ? `🃏 ${playerName} забрал стек (+${drawn.length} карт). Ход переходит к ${nextName}.`
        : `🃏 ${playerName} взял карту из колоды. Ход переходит к ${nextName}.`;

      state.lastAction = {
        playerId,
        playerName,
        type: 'draw',
        card: null,
        chosenColor: null,
        drawCount: drawn.length,
        targetId: null,
        text,
        ts: nowMs,
      };
      pushSystemChat(text, 'system');
      return { ok: true };
    }

    if (action === 'play_card') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Партия сейчас не идёт.' };
      }
      if (state.currentPlayerId !== playerId) {
        return { ok: false, error: 'Сейчас не твой ход.' };
      }
      const hand = state.hands[playerId];
      if (!hand) {
        return { ok: false, error: 'Ты не участвуешь в этой партии.' };
      }

      const cardId = typeof payload['cardId'] === 'string' ? payload['cardId'].trim() : '';
      if (!cardId) {
        return { ok: false, error: 'Не указана карта для хода.' };
      }

      const cardIdx = hand.findIndex((c) => c.id === cardId);
      if (cardIdx < 0) {
        return { ok: false, error: 'У тебя нет такой карты.' };
      }
      const card = hand[cardIdx]!;

      if (!canPlayCard(state, card)) {
        if (state.pendingDraw > 0) {
          return {
            ok: false,
            error: state.config.stacking
              ? 'Сейчас можно перебить только такой же картой (+2 на +2 или +4 на +4) либо взять карты!'
              : 'Нужно взять штрафные карты из колоды.',
          };
        }
        return { ok: false, error: 'Эта карта не подходит по цвету или номиналу.' };
      }

      let chosenColor: UnoColor | null = null;
      if (card.color === 'wild') {
        const rawColor = payload['chosenColor'];
        if (!isUnoColor(rawColor)) {
          return { ok: false, error: 'Выбери новый цвет для дикой карты!' };
        }
        chosenColor = rawColor;
      }

      // Предыдущее окно ловли UNO закрывается при начале следующего хода
      state.unoVulnerableId = null;

      hand.splice(cardIdx, 1);
      state.discardPile.push(card);
      state.activeColor = chosenColor ?? (card.color as UnoColor);

      const playerName = findParticipantName(state, playerId);

      // Победа при пустой руке
      if (hand.length === 0) {
        state.phase = 'finished';
        state.winnerId = playerId;
        state.pendingDraw = 0;
        state.unoVulnerableId = null;
        state.wins[playerId] = (state.wins[playerId] ?? 0) + 1;

        const winText = `🏆 ${playerName} сбросил последнюю карту (${formatCardName(card)}) и победил в UNO!`;
        state.lastAction = {
          playerId,
          playerName,
          type: 'play',
          card: { ...card },
          chosenColor,
          drawCount: 0,
          targetId: null,
          text: winText,
          ts: nowMs,
        };
        pushSystemChat(winText, 'guess_ok');
        return { ok: true };
      }

      // Проверка UNO-уязвимости при 1 оставшейся карте
      if (hand.length === 1) {
        if (!state.calledUnoByPlayer[playerId]) {
          state.unoVulnerableId = playerId;
        }
      } else {
        state.calledUnoByPlayer[playerId] = false;
      }

      const playerCount = state.playerOrder.length;
      let nextId: string | null = null;
      let actionText = `${playerName} сыграл ${formatCardName(card)}.`;
      let drawCount = 0;
      let targetId: string | null = null;

      if (card.value === 'reverse') {
        state.direction = state.direction === 1 ? -1 : 1;
        if (playerCount === 2) {
          nextId = getNextPlayerId(state, playerId, 2);
          actionText = `🔁 ${playerName} сыграл Реверс — в дуэли это пропуск хода, он ходит снова!`;
        } else {
          nextId = getNextPlayerId(state, playerId, 1);
          actionText = `🔁 ${playerName} развернул направление хода! Дальше ходит ${findParticipantName(state, nextId)}.`;
        }
      } else if (card.value === 'skip') {
        const skippedId = getNextPlayerId(state, playerId, 1);
        targetId = skippedId;
        nextId = getNextPlayerId(state, playerId, 2);
        actionText = `🚫 ${playerName} пропустил ход игрока ${findParticipantName(state, skippedId)}!`;
      } else if (card.value === 'draw2') {
        if (state.config.stacking) {
          state.pendingDraw += 2;
          nextId = getNextPlayerId(state, playerId, 1);
          drawCount = state.pendingDraw;
          actionText = `⚡ ${playerName} кинул +2! Стек: +${state.pendingDraw} карт (${findParticipantName(state, nextId)} перебивает или берёт).`;
        } else {
          const victimId = getNextPlayerId(state, playerId, 1);
          targetId = victimId;
          if (victimId && state.hands[victimId]) {
            const penalty = drawCards(state, 2, pushSystemChat);
            state.hands[victimId]!.push(...penalty);
            state.calledUnoByPlayer[victimId] = false;
            if (state.unoVulnerableId === victimId) state.unoVulnerableId = null;
            drawCount = penalty.length;
          }
          nextId = getNextPlayerId(state, playerId, 2);
          actionText = `⚡ ${playerName} кинул +2 — ${findParticipantName(state, victimId)} берёт ${drawCount} карты и пропускает ход!`;
        }
      } else if (card.value === 'wild4') {
        const colorName = COLOR_LABELS[state.activeColor];
        if (state.config.stacking) {
          state.pendingDraw += 4;
          nextId = getNextPlayerId(state, playerId, 1);
          drawCount = state.pendingDraw;
          actionText = `🌈 ${playerName} сыграл +4 и выбрал ${colorName}! Стек: +${state.pendingDraw} карт.`;
        } else {
          const victimId = getNextPlayerId(state, playerId, 1);
          targetId = victimId;
          if (victimId && state.hands[victimId]) {
            const penalty = drawCards(state, 4, pushSystemChat);
            state.hands[victimId]!.push(...penalty);
            state.calledUnoByPlayer[victimId] = false;
            if (state.unoVulnerableId === victimId) state.unoVulnerableId = null;
            drawCount = penalty.length;
          }
          nextId = getNextPlayerId(state, playerId, 2);
          actionText = `🌈 ${playerName} сыграл +4 (${colorName}) — ${findParticipantName(state, victimId)} берёт ${drawCount} карты и пропускает ход!`;
        }
      } else if (card.value === 'wild') {
        nextId = getNextPlayerId(state, playerId, 1);
        actionText = `🎨 ${playerName} сыграл Дикую карту и выбрал ${COLOR_LABELS[state.activeColor]}!`;
      } else {
        nextId = getNextPlayerId(state, playerId, 1);
      }

      state.currentPlayerId = nextId;
      state.lastAction = {
        playerId,
        playerName,
        type: 'play',
        card: { ...card },
        chosenColor,
        drawCount,
        targetId,
        text: actionText,
        ts: nowMs,
      };

      if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2' || card.value === 'wild' || card.value === 'wild4') {
        pushSystemChat(actionText, 'system');
      }

      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  sanitizeForPlayer(state, playerId, players): UnoSanitizedState {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    const isParticipant = playerId !== null && state.hands[playerId] !== undefined;
    const isMyTurn = state.phase === 'playing' && playerId !== null && state.currentPlayerId === playerId;

    // Античит: наружу отдаём ТОЛЬКО собственную руку зрителя (с предрасчитанным `playable`)
    const rawMyHand = isParticipant && playerId ? (state.hands[playerId] ?? []) : [];
    const myHand: UnoHandCard[] = sortHand(rawMyHand).map((card) => ({
      id: card.id,
      color: card.color,
      value: card.value,
      playable: isMyTurn && canPlayCard(state, card),
    }));

    // Античит: для остальных игроков отдаём ТОЛЬКО `cardCount`, никогда не их карты
    const playersState: UnoPlayerPublic[] = state.playerOrder.map((pid) => {
      const part = state.participants.find((p) => p.playerId === pid);
      const live = liveById.get(pid);
      return {
        playerId: pid,
        name: live ? live.name : (part?.name ?? 'Игрок'),
        avatar: live ? live.avatar : (part?.avatar ?? '🃏'),
        color: live ? live.color : (part?.color ?? '#38bdf8'),
        cardCount: state.hands[pid]?.length ?? 0,
        calledUno: Boolean(state.calledUnoByPlayer[pid]),
        isCurrentTurn: state.phase === 'playing' && state.currentPlayerId === pid,
        isVulnerable: state.phase === 'playing' && state.unoVulnerableId === pid,
        wins: state.wins[pid] ?? 0,
      };
    });

    const canCallUno =
      state.phase === 'playing' &&
      isParticipant &&
      playerId !== null &&
      rawMyHand.length >= 1 &&
      rawMyHand.length <= 2 &&
      (!state.calledUnoByPlayer[playerId] || state.unoVulnerableId === playerId);

    const canCatchUno =
      state.phase === 'playing' &&
      isParticipant &&
      playerId !== null &&
      state.unoVulnerableId !== null &&
      state.unoVulnerableId !== playerId;

    const topDiscard = getTopDiscard(state);

    return {
      phase: state.phase,
      round: state.round,
      config: { ...state.config },
      isParticipant,
      currentPlayerId: state.currentPlayerId,
      direction: state.direction,
      activeColor: state.activeColor,
      pendingDraw: state.pendingDraw,
      topDiscard: topDiscard ? { ...topDiscard } : null,
      discardCount: state.discardPile.length,
      drawPileCount: state.drawPile.length,
      myHand,
      isMyTurn,
      canDraw: isMyTurn,
      canCallUno,
      canCatchUno,
      unoVulnerableId: state.phase === 'playing' ? state.unoVulnerableId : null,
      playersState,
      lastAction: state.lastAction
        ? {
            ...state.lastAction,
            card: state.lastAction.card ? { ...state.lastAction.card } : null,
          }
        : null,
      winnerId: state.phase === 'finished' ? state.winnerId : null,
      wins: { ...state.wins },
      finalStandings: state.phase === 'finished' ? buildFinalStandings(state, liveById) : [],
    };
  },
};
