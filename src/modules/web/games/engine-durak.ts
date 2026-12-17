import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type DurakSuit = 'spades' | 'hearts' | 'clubs' | 'diamonds';
export type DurakRank = 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
export type DurakPhase = 'lobby' | 'playing' | 'finished';

export interface DurakConfig {
  transferable: boolean;
}

export interface DurakCard {
  id: string;
  suit: DurakSuit;
  rank: DurakRank;
}

export interface DurakBout {
  attack: DurakCard;
  defense: DurakCard | null;
}

export interface DurakParticipantInternal {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
}

export interface DurakLastAction {
  playerId: string;
  playerName: string;
  type: 'start' | 'attack' | 'defend' | 'transfer' | 'bito' | 'take' | 'finish';
  card: DurakCard | null;
  text: string;
  ts: number;
}

export interface DurakPlayerPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  cardCount: number;
  outPlace: number | null;
  isAttacker: boolean;
  isDefender: boolean;
  isDurak: boolean;
  durakCount: number;
}

export interface DurakState {
  phase: DurakPhase;
  round: number;
  config: DurakConfig;
  participants: DurakParticipantInternal[];
  playerOrder: string[];
  hands: Record<string, DurakCard[]>;
  deck: DurakCard[];
  discardPile: DurakCard[];
  trumpSuit: DurakSuit | null;
  trumpCard: DurakCard | null;
  attackerId: string | null;
  defenderId: string | null;
  table: DurakBout[];
  maxBoutsThisTurn: number;
  finishedOrder: string[];
  loserId: string | null;
  durakCounts: Record<string, number>;
  lastAction: DurakLastAction | null;
}

export interface DurakSanitizedState {
  phase: DurakPhase;
  round: number;
  config: DurakConfig;
  isParticipant: boolean;
  deckCount: number;
  discardCount: number;
  trumpSuit: DurakSuit | null;
  trumpCard: DurakCard | null;
  table: DurakBout[];
  maxBoutsThisTurn: number;
  attackerId: string | null;
  defenderId: string | null;
  myHand: DurakCard[];
  playersState: DurakPlayerPublic[];
  canAttack: boolean;
  canBito: boolean;
  canTake: boolean;
  canTransfer: boolean;
  attackableCardIds: string[];
  transferableCardIds: string[];
  loserId: string | null;
  loserLabel: string | null;
  winners: string[];
  lastAction: DurakLastAction | null;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;
const HAND_SIZE = 6;
const MAX_BOUTS_PER_TURN = 6;

const DURAK_SUITS: readonly DurakSuit[] = ['spades', 'hearts', 'clubs', 'diamonds'];
const DURAK_RANKS: readonly DurakRank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14];

const SUIT_SYMBOLS: Record<DurakSuit, string> = {
  spades: '♠',
  hearts: '♥',
  clubs: '♣',
  diamonds: '♦',
};

const SUIT_SORT_ORDER: Record<DurakSuit, number> = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
};

const RANK_LABELS: Record<DurakRank, string> = {
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

function defaultConfig(): DurakConfig {
  return {
    transferable: true,
  };
}

/** Создаёт классическую колоду из 36 карт (6..A по 4 мастям). */
function createDurakDeck(): DurakCard[] {
  const deck: DurakCard[] = [];
  for (const suit of DURAK_SUITS) {
    for (const rank of DURAK_RANKS) {
      deck.push({ id: `${suit}_${rank}`, suit, rank });
    }
  }
  return shuffleArray(deck);
}

function formatCard(card: DurakCard): string {
  return `${RANK_LABELS[card.rank]}${SUIT_SYMBOLS[card.suit]}`;
}

function findParticipantName(state: DurakState, playerId: string | null): string {
  if (!playerId) return 'Игрок';
  return state.participants.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function isPlayerFinished(state: DurakState, playerId: string): boolean {
  return state.finishedOrder.includes(playerId);
}

function isPlayerEffectivelyOut(state: DurakState, playerId: string): boolean {
  if (isPlayerFinished(state, playerId)) return true;
  return state.deck.length === 0 && (state.hands[playerId]?.length ?? 0) === 0;
}

function getNextAlivePlayerId(state: DurakState, fromId: string): string | null {
  const n = state.playerOrder.length;
  if (n === 0) return null;
  const startIdx = state.playerOrder.indexOf(fromId);
  if (startIdx < 0) return null;
  for (let offset = 1; offset < n; offset++) {
    const pid = state.playerOrder[(startIdx + offset) % n];
    if (pid && !isPlayerEffectivelyOut(state, pid)) {
      return pid;
    }
  }
  return null;
}

function canBeat(attackCard: DurakCard, defenseCard: DurakCard, trumpSuit: DurakSuit | null): boolean {
  if (defenseCard.suit === attackCard.suit) {
    return defenseCard.rank > attackCard.rank;
  }
  if (trumpSuit !== null && defenseCard.suit === trumpSuit && attackCard.suit !== trumpSuit) {
    return true;
  }
  return false;
}

function getTableRanks(table: readonly DurakBout[]): Set<DurakRank> {
  const ranks = new Set<DurakRank>();
  for (const bout of table) {
    ranks.add(bout.attack.rank);
    if (bout.defense) ranks.add(bout.defense.rank);
  }
  return ranks;
}

function countUndefended(table: readonly DurakBout[]): number {
  let count = 0;
  for (const bout of table) {
    if (bout.defense === null) count += 1;
  }
  return count;
}

function canAddAttackCard(state: DurakState, playerId: string, card: DurakCard): boolean {
  if (state.phase !== 'playing') return false;
  if (!state.defenderId || playerId === state.defenderId) return false;
  if (isPlayerFinished(state, playerId)) return false;

  const defenderHand = state.hands[state.defenderId];
  if (!defenderHand) return false;

  if (state.table.length === 0) {
    return playerId === state.attackerId;
  }

  if (state.table.length >= MAX_BOUTS_PER_TURN || state.table.length >= state.maxBoutsThisTurn) {
    return false;
  }
  if (countUndefended(state.table) >= defenderHand.length) {
    return false;
  }

  const ranks = getTableRanks(state.table);
  return ranks.has(card.rank);
}

function canTransferWithCard(state: DurakState, playerId: string, card: DurakCard): boolean {
  if (state.phase !== 'playing') return false;
  if (!state.config.transferable) return false;
  if (!state.defenderId || playerId !== state.defenderId) return false;
  if (state.table.length === 0 || state.table.length >= MAX_BOUTS_PER_TURN) return false;
  if (!state.table.every((b) => b.defense === null)) return false;

  const firstAttack = state.table[0]?.attack;
  if (!firstAttack || card.rank !== firstAttack.rank) return false;

  const nextDefenderId = getNextAlivePlayerId(state, state.defenderId);
  if (!nextDefenderId || nextDefenderId === state.defenderId) return false;

  const nextHand = state.hands[nextDefenderId];
  if (!nextHand) return false;
  return nextHand.length >= state.table.length + 1;
}

function canPlayerCallBito(state: DurakState, playerId: string): boolean {
  if (state.phase !== 'playing') return false;
  if (state.table.length === 0) return false;
  if (!state.table.every((b) => b.defense !== null)) return false;
  if (playerId === state.attackerId) return true;

  // Если основной атакующий уже вышел без карт при пустой колоде — завершить раунд может любой другой атакующий
  if (
    state.attackerId !== null &&
    isPlayerEffectivelyOut(state, state.attackerId) &&
    playerId !== state.defenderId &&
    !isPlayerEffectivelyOut(state, playerId)
  ) {
    return true;
  }
  return false;
}

function canPlayerTake(state: DurakState, playerId: string): boolean {
  if (state.phase !== 'playing') return false;
  if (playerId !== state.defenderId) return false;
  return state.table.length > 0 && state.table.some((b) => b.defense === null);
}

function sortHand(cards: readonly DurakCard[], trumpSuit: DurakSuit | null): DurakCard[] {
  return [...cards].sort((a, b) => {
    const aTrump = trumpSuit !== null && a.suit === trumpSuit ? 1 : 0;
    const bTrump = trumpSuit !== null && b.suit === trumpSuit ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    const suitDiff = SUIT_SORT_ORDER[a.suit] - SUIT_SORT_ORDER[b.suit];
    if (suitDiff !== 0) return suitDiff;
    return a.rank - b.rank;
  });
}

function refillHand(state: DurakState, playerId: string): void {
  const hand = state.hands[playerId];
  if (!hand) return;
  while (hand.length < HAND_SIZE && state.deck.length > 0) {
    const card = state.deck.shift();
    if (!card) break;
    hand.push(card);
  }
}

/** Возвращает порядок добора карт: начиная с атакующего по кругу, защищающийся — последним (если включён). */
function getRefillOrder(state: DurakState, includeDefender: boolean): string[] {
  const n = state.playerOrder.length;
  if (n === 0) return [];
  const rawStart = state.attackerId ? state.playerOrder.indexOf(state.attackerId) : 0;
  const startIdx = rawStart >= 0 ? rawStart : 0;
  const order: string[] = [];

  for (let offset = 0; offset < n; offset++) {
    const pid = state.playerOrder[(startIdx + offset) % n];
    if (!pid || pid === state.defenderId || isPlayerFinished(state, pid)) continue;
    order.push(pid);
  }

  if (includeDefender && state.defenderId && !isPlayerFinished(state, state.defenderId)) {
    order.push(state.defenderId);
  }
  return order;
}

function recordNewlyFinishedPlayers(
  state: DurakState,
  checkOrder: readonly string[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.deck.length > 0) return;

  const seen = new Set<string>();
  const fullOrder: string[] = [...checkOrder, ...state.playerOrder];

  for (const pid of fullOrder) {
    if (seen.has(pid)) continue;
    seen.add(pid);
    if (isPlayerFinished(state, pid)) continue;
    if ((state.hands[pid]?.length ?? 0) === 0) {
      state.finishedOrder.push(pid);
      const place = state.finishedOrder.length;
      pushSystemChat(`🏆 ${findParticipantName(state, pid)} сбросил все карты и вышел (${place}-е место)!`, 'guess_close');
    }
  }
}

function checkGameEnd(
  state: DurakState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): boolean {
  const alive = state.playerOrder.filter((pid) => !isPlayerFinished(state, pid));
  if (alive.length > 1) return false;

  state.phase = 'finished';
  state.attackerId = null;
  state.defenderId = null;
  state.maxBoutsThisTurn = 0;

  if (alive.length === 1) {
    const loserId = alive[0]!;
    state.loserId = loserId;
    state.durakCounts[loserId] = (state.durakCounts[loserId] ?? 0) + 1;
    const loserName = findParticipantName(state, loserId);
    const text = `🃏 Партия окончена! ${loserName} остался последним с картами — он ДУРАК!`;
    state.lastAction = {
      playerId: loserId,
      playerName: loserName,
      type: 'finish',
      card: null,
      text,
      ts: nowMs,
    };
    pushSystemChat(text, 'guess_ok');
  } else {
    state.loserId = null;
    const text = '🤝 Партия окончена вничью — все игроки одновременно вышли без карт!';
    state.lastAction = {
      playerId: 'system',
      playerName: 'Ведущий',
      type: 'finish',
      card: null,
      text,
      ts: nowMs,
    };
    pushSystemChat(text, 'guess_ok');
  }

  return true;
}

function resolveBito(
  state: DurakState,
  actorId: string,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const oldDefenderId = state.defenderId;
  const clearedCardsCount = state.table.reduce((acc, b) => acc + 1 + (b.defense ? 1 : 0), 0);

  for (const bout of state.table) {
    state.discardPile.push(bout.attack);
    if (bout.defense) state.discardPile.push(bout.defense);
  }
  state.table = [];

  const refillOrder = getRefillOrder(state, true);
  for (const pid of refillOrder) {
    refillHand(state, pid);
  }

  recordNewlyFinishedPlayers(state, refillOrder, pushSystemChat);
  if (checkGameEnd(state, nowMs, pushSystemChat)) {
    return;
  }

  let nextAttacker: string | null = null;
  if (oldDefenderId && !isPlayerEffectivelyOut(state, oldDefenderId)) {
    nextAttacker = oldDefenderId;
  } else if (oldDefenderId) {
    nextAttacker = getNextAlivePlayerId(state, oldDefenderId);
  }
  if (!nextAttacker) {
    nextAttacker = state.playerOrder.find((pid) => !isPlayerEffectivelyOut(state, pid)) ?? null;
  }

  const nextDefender = nextAttacker ? getNextAlivePlayerId(state, nextAttacker) : null;
  state.attackerId = nextAttacker;
  state.defenderId = nextDefender;
  state.maxBoutsThisTurn = nextDefender
    ? Math.min(MAX_BOUTS_PER_TURN, state.hands[nextDefender]?.length ?? 0)
    : 0;

  const actorName = findParticipantName(state, actorId);
  const nextAttackerName = findParticipantName(state, nextAttacker);
  const nextDefenderName = findParticipantName(state, nextDefender);
  const text = `✅ Бито (${clearedCardsCount} карт в отбой)! Теперь ${nextAttackerName} атакует ${nextDefenderName}.`;
  state.lastAction = {
    playerId: actorId,
    playerName: actorName,
    type: 'bito',
    card: null,
    text,
    ts: nowMs,
  };
  pushSystemChat(text, 'system');
}

function resolveTake(
  state: DurakState,
  defenderId: string,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const defenderHand = state.hands[defenderId];
  let takenCount = 0;

  if (defenderHand) {
    for (const bout of state.table) {
      defenderHand.push(bout.attack);
      takenCount += 1;
      if (bout.defense) {
        defenderHand.push(bout.defense);
        takenCount += 1;
      }
    }
  }
  state.table = [];

  // Добирают только остальные игроки (начиная с атакующего); забравший защищающийся пропускает ход
  const refillOrder = getRefillOrder(state, false);
  for (const pid of refillOrder) {
    refillHand(state, pid);
  }

  const defenderName = findParticipantName(state, defenderId);
  pushSystemChat(`📥 ${defenderName} забрал со стола ${takenCount} карт.`, 'system');

  recordNewlyFinishedPlayers(state, refillOrder, pushSystemChat);
  if (checkGameEnd(state, nowMs, pushSystemChat)) {
    return;
  }

  const nextAttacker = getNextAlivePlayerId(state, defenderId);
  const nextDefender = nextAttacker ? getNextAlivePlayerId(state, nextAttacker) : null;
  state.attackerId = nextAttacker;
  state.defenderId = nextDefender;
  state.maxBoutsThisTurn = nextDefender
    ? Math.min(MAX_BOUTS_PER_TURN, state.hands[nextDefender]?.length ?? 0)
    : 0;

  const nextAttackerName = findParticipantName(state, nextAttacker);
  const nextDefenderName = findParticipantName(state, nextDefender);
  const text = `📥 ${defenderName} взял ${takenCount} карт и пропускает ход. ${nextAttackerName} атакует ${nextDefenderName}.`;
  state.lastAction = {
    playerId: defenderId,
    playerName: defenderName,
    type: 'take',
    card: null,
    text,
    ts: nowMs,
  };
}

function chooseFirstAttacker(
  playerOrder: readonly string[],
  hands: Readonly<Record<string, readonly DurakCard[]>>,
  trumpSuit: DurakSuit,
): { attackerId: string; lowestTrump: DurakCard | null } {
  let bestPid: string | null = null;
  let bestCard: DurakCard | null = null;

  for (const pid of playerOrder) {
    const hand = hands[pid] ?? [];
    for (const card of hand) {
      if (card.suit !== trumpSuit) continue;
      if (!bestCard || card.rank < bestCard.rank) {
        bestCard = card;
        bestPid = pid;
      }
    }
  }

  if (bestPid) {
    return { attackerId: bestPid, lowestTrump: bestCard };
  }
  const fallback = playerOrder[Math.floor(Math.random() * playerOrder.length)] ?? playerOrder[0] ?? '';
  return { attackerId: fallback, lowestTrump: null };
}

function startNewMatch(
  state: DurakState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры в Дурака нужно минимум ${MIN_PLAYERS} игрока.` };
  }
  if (players.length > MAX_PLAYERS) {
    return { ok: false, error: `В Дурака могут играть максимум ${MAX_PLAYERS} игроков.` };
  }

  const participants: DurakParticipantInternal[] = players.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    avatar: p.avatar,
    color: p.color,
  }));
  const playerOrder = participants.map((p) => p.playerId);

  const deck = createDurakDeck();
  // Нижняя карта колоды задаёт козырную масть (при 6 игроках её получает 6-й игрок последней картой)
  const trumpCard = deck[deck.length - 1] ?? null;
  const trumpSuit: DurakSuit = trumpCard ? trumpCard.suit : 'spades';

  const hands: Record<string, DurakCard[]> = {};
  for (const pid of playerOrder) {
    const hand: DurakCard[] = [];
    for (let i = 0; i < HAND_SIZE; i++) {
      const card = deck.shift();
      if (card) hand.push(card);
    }
    hands[pid] = hand;
    if (state.durakCounts[pid] === undefined) {
      state.durakCounts[pid] = 0;
    }
  }

  const { attackerId, lowestTrump } = chooseFirstAttacker(playerOrder, hands, trumpSuit);

  state.phase = 'playing';
  state.round += 1;
  state.participants = participants;
  state.playerOrder = playerOrder;
  state.hands = hands;
  state.deck = deck;
  state.discardPile = [];
  state.trumpSuit = trumpSuit;
  state.trumpCard = trumpCard;
  state.finishedOrder = [];
  state.loserId = null;
  state.table = [];
  state.attackerId = attackerId;
  state.defenderId = getNextAlivePlayerId(state, attackerId);
  state.maxBoutsThisTurn = state.defenderId
    ? Math.min(MAX_BOUTS_PER_TURN, state.hands[state.defenderId]?.length ?? 0)
    : 0;

  const modeLabel = state.config.transferable ? 'Переводной' : 'Подкидной';
  const attackerName = findParticipantName(state, state.attackerId);
  const defenderName = findParticipantName(state, state.defenderId);
  const trumpInfo = deck.length > 0 && trumpCard ? `${formatCard(trumpCard)}` : SUIT_SYMBOLS[trumpSuit];
  const firstReason = lowestTrump
    ? `с младшим козырем ${formatCard(lowestTrump)}`
    : '(козырей на руках нет — выбран случайно)';

  const text = `♣️ Партия #${state.round} (${modeLabel} дурак)! Козырь: ${trumpInfo}. Первым ходит ${attackerName} ${firstReason} под ${defenderName}.`;
  state.lastAction = {
    playerId: attackerId,
    playerName: attackerName,
    type: 'start',
    card: deck.length > 0 && trumpCard ? { ...trumpCard } : null,
    text,
    ts: nowMs,
  };
  pushSystemChat(text, 'system');
  return { ok: true };
}

function resetToLobby(state: DurakState): void {
  state.phase = 'lobby';
  state.participants = [];
  state.playerOrder = [];
  state.hands = {};
  state.deck = [];
  state.discardPile = [];
  state.trumpSuit = null;
  state.trumpCard = null;
  state.attackerId = null;
  state.defenderId = null;
  state.table = [];
  state.maxBoutsThisTurn = 0;
  state.finishedOrder = [];
  state.loserId = null;
  state.lastAction = null;
}

export const durakEngine: PartyGameEngine<DurakState> = {
  gameId: 'durak',

  createInitialState(): DurakState {
    return {
      phase: 'lobby',
      round: 0,
      config: defaultConfig(),
      participants: [],
      playerOrder: [],
      hands: {},
      deck: [],
      discardPile: [],
      trumpSuit: null,
      trumpCard: null,
      attackerId: null,
      defenderId: null,
      table: [],
      maxBoutsThisTurn: 0,
      finishedOrder: [],
      loserId: null,
      durakCounts: {},
      lastAction: null,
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

      if (typeof payload['transferable'] === 'boolean') {
        state.config.transferable = payload['transferable'];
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

    if (action === 'attack') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Партия сейчас не идёт.' };
      }
      const hand = state.hands[playerId];
      if (!hand || isPlayerFinished(state, playerId)) {
        return { ok: false, error: 'Ты не можешь атаковать в этом раунде.' };
      }
      if (playerId === state.defenderId) {
        return { ok: false, error: 'Защищающийся не может подкидывать карты.' };
      }

      const cardId = typeof payload['cardId'] === 'string' ? payload['cardId'].trim() : '';
      if (!cardId) {
        return { ok: false, error: 'Не указана карта для атаки.' };
      }
      const cardIdx = hand.findIndex((c) => c.id === cardId);
      if (cardIdx < 0) {
        return { ok: false, error: 'У тебя нет этой карты.' };
      }
      const card = hand[cardIdx]!;

      if (state.table.length === 0 && playerId !== state.attackerId) {
        return { ok: false, error: 'Первый ход делает атакующий игрок!' };
      }
      if (!canAddAttackCard(state, playerId, card)) {
        if (state.table.length >= MAX_BOUTS_PER_TURN || state.table.length >= state.maxBoutsThisTurn) {
          return { ok: false, error: 'На столе уже максимальное количество карт на этот ход.' };
        }
        const defenderHand = state.defenderId ? (state.hands[state.defenderId] ?? []) : [];
        if (countUndefended(state.table) >= defenderHand.length) {
          return { ok: false, error: 'У защищающегося не хватит карт, чтобы отбить ещё одну.' };
        }
        return { ok: false, error: 'Подкидывать можно только карты того же номинала, что уже на столе!' };
      }

      const wasOpening = state.table.length === 0;
      hand.splice(cardIdx, 1);
      state.table.push({ attack: card, defense: null });

      const playerName = findParticipantName(state, playerId);
      const text = wasOpening
        ? `⚔️ ${playerName} пошёл с ${formatCard(card)}.`
        : `➕ ${playerName} подкинул ${formatCard(card)}.`;

      state.lastAction = {
        playerId,
        playerName,
        type: 'attack',
        card: { ...card },
        text,
        ts: nowMs,
      };
      return { ok: true };
    }

    if (action === 'defend') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Партия сейчас не идёт.' };
      }
      if (playerId !== state.defenderId) {
        return { ok: false, error: 'Отбиваться может только защищающийся!' };
      }
      const hand = state.hands[playerId];
      if (!hand) {
        return { ok: false, error: 'Ты не участвуешь в этой партии.' };
      }

      const cardId = typeof payload['cardId'] === 'string' ? payload['cardId'].trim() : '';
      if (!cardId) {
        return { ok: false, error: 'Не указана карта для защиты.' };
      }
      const cardIdx = hand.findIndex((c) => c.id === cardId);
      if (cardIdx < 0) {
        return { ok: false, error: 'У тебя нет этой карты.' };
      }
      const card = hand[cardIdx]!;

      let attackIndex = -1;
      const rawIdx = payload['attackIndex'];
      if (typeof rawIdx === 'number' && Number.isInteger(rawIdx)) {
        attackIndex = rawIdx;
      } else if (rawIdx === undefined) {
        const undefendedIndices: number[] = [];
        for (let i = 0; i < state.table.length; i++) {
          if (state.table[i]?.defense === null) undefendedIndices.push(i);
        }
        if (undefendedIndices.length === 1) {
          attackIndex = undefendedIndices[0]!;
        }
      }

      const bout = attackIndex >= 0 ? state.table[attackIndex] : undefined;
      if (!bout) {
        return { ok: false, error: 'Некорректный слот атаки на столе.' };
      }
      if (bout.defense !== null) {
        return { ok: false, error: 'Эта карта уже отбита!' };
      }
      if (!canBeat(bout.attack, card, state.trumpSuit)) {
        return { ok: false, error: `${formatCard(card)} не бьёт ${formatCard(bout.attack)}!` };
      }

      hand.splice(cardIdx, 1);
      bout.defense = card;

      const playerName = findParticipantName(state, playerId);
      const text = `🛡️ ${playerName} отбил ${formatCard(bout.attack)} картой ${formatCard(card)}.`;
      state.lastAction = {
        playerId,
        playerName,
        type: 'defend',
        card: { ...card },
        text,
        ts: nowMs,
      };

      // Если колода пуста, всё отбито и с картами остался <= 1 игрок — сразу завершаем партию
      if (state.deck.length === 0 && state.table.every((b) => b.defense !== null)) {
        const remainingWithCards = state.playerOrder.filter(
          (pid) => !isPlayerFinished(state, pid) && (state.hands[pid]?.length ?? 0) > 0,
        );
        if (remainingWithCards.length <= 1) {
          resolveBito(state, state.attackerId ?? playerId, nowMs, pushSystemChat);
        }
      }

      return { ok: true };
    }

    if (action === 'transfer') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Партия сейчас не идёт.' };
      }
      if (!state.config.transferable) {
        return { ok: false, error: 'В этой комнате отключён Переводной дурак.' };
      }
      if (playerId !== state.defenderId) {
        return { ok: false, error: 'Перевести атаку может только защищающийся!' };
      }
      const hand = state.hands[playerId];
      if (!hand) {
        return { ok: false, error: 'Ты не участвуешь в этой партии.' };
      }
      if (state.table.length === 0) {
        return { ok: false, error: 'На столе нет карт для перевода.' };
      }
      if (!state.table.every((b) => b.defense === null)) {
        return { ok: false, error: 'Нельзя перевести после того, как ты уже начал отбиваться!' };
      }
      if (state.table.length >= MAX_BOUTS_PER_TURN) {
        return { ok: false, error: 'На столе уже 6 карт — перевод невозможен.' };
      }

      const cardId = typeof payload['cardId'] === 'string' ? payload['cardId'].trim() : '';
      if (!cardId) {
        return { ok: false, error: 'Не указана карта для перевода.' };
      }
      const cardIdx = hand.findIndex((c) => c.id === cardId);
      if (cardIdx < 0) {
        return { ok: false, error: 'У тебя нет этой карты.' };
      }
      const card = hand[cardIdx]!;

      const firstAttack = state.table[0]?.attack;
      if (!firstAttack || card.rank !== firstAttack.rank) {
        return { ok: false, error: 'Для перевода нужна карта того же достоинства, что на столе!' };
      }

      const nextDefenderId = getNextAlivePlayerId(state, playerId);
      if (!nextDefenderId || nextDefenderId === playerId) {
        return { ok: false, error: 'Некому перевести атаку.' };
      }
      const nextHand = state.hands[nextDefenderId];
      if (!nextHand || nextHand.length < state.table.length + 1) {
        return { ok: false, error: 'У следующего игрока недостаточно карт для принятия перевода!' };
      }

      hand.splice(cardIdx, 1);
      state.table.push({ attack: card, defense: null });

      state.attackerId = playerId;
      state.defenderId = nextDefenderId;
      state.maxBoutsThisTurn = Math.min(MAX_BOUTS_PER_TURN, nextHand.length);

      const oldDefenderName = findParticipantName(state, playerId);
      const nextDefenderName = findParticipantName(state, nextDefenderId);
      const text = `🔁 ${oldDefenderName} перевёл (${formatCard(card)}) на ${nextDefenderName}!`;
      state.lastAction = {
        playerId,
        playerName: oldDefenderName,
        type: 'transfer',
        card: { ...card },
        text,
        ts: nowMs,
      };
      pushSystemChat(text, 'system');
      return { ok: true };
    }

    if (action === 'bito') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Партия сейчас не идёт.' };
      }
      if (state.table.length === 0) {
        return { ok: false, error: 'Стол пуст — нечего отправлять в бито.' };
      }
      if (!state.table.every((b) => b.defense !== null)) {
        return { ok: false, error: 'Не все карты на столе отбиты!' };
      }
      if (!canPlayerCallBito(state, playerId)) {
        return { ok: false, error: 'Сказать «Бито» может только атакующий!' };
      }

      resolveBito(state, playerId, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'take') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Партия сейчас не идёт.' };
      }
      if (playerId !== state.defenderId) {
        return { ok: false, error: 'Взять карты может только защищающийся!' };
      }
      if (state.table.length === 0 || !state.table.some((b) => b.defense === null)) {
        return { ok: false, error: 'Нет неотбитых карт, которые нужно брать.' };
      }

      resolveTake(state, playerId, nowMs, pushSystemChat);
      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  sanitizeForPlayer(state, playerId, players): DurakSanitizedState {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    const isParticipant = playerId !== null && state.hands[playerId] !== undefined;

    // Античит: наружу отдаём ТОЛЬКО собственную руку зрителя; карты соперников и скрытая колода никогда не передаются
    const rawMyHand = isParticipant && playerId ? (state.hands[playerId] ?? []) : [];
    const myHand: DurakCard[] = sortHand(rawMyHand, state.trumpSuit).map((c) => ({
      id: c.id,
      suit: c.suit,
      rank: c.rank,
    }));

    const attackableCardIds: string[] = [];
    const transferableCardIds: string[] = [];
    if (state.phase === 'playing' && isParticipant && playerId) {
      for (const card of myHand) {
        if (canAddAttackCard(state, playerId, card)) {
          attackableCardIds.push(card.id);
        }
        if (canTransferWithCard(state, playerId, card)) {
          transferableCardIds.push(card.id);
        }
      }
    }

    const playersState: DurakPlayerPublic[] = state.playerOrder.map((pid) => {
      const part = state.participants.find((p) => p.playerId === pid);
      const live = liveById.get(pid);
      const outIdx = state.finishedOrder.indexOf(pid);
      return {
        playerId: pid,
        name: live ? live.name : (part?.name ?? 'Игрок'),
        avatar: live ? live.avatar : (part?.avatar ?? '♣️'),
        color: live ? live.color : (part?.color ?? '#22c55e'),
        cardCount: state.hands[pid]?.length ?? 0,
        outPlace: outIdx >= 0 ? outIdx + 1 : null,
        isAttacker: state.phase === 'playing' && state.attackerId === pid,
        isDefender: state.phase === 'playing' && state.defenderId === pid,
        isDurak: state.phase === 'finished' && state.loserId === pid,
        durakCount: state.durakCounts[pid] ?? 0,
      };
    });

    // Античит: козырная карта видна лицом вверх под колодой ТОЛЬКО пока в колоде > 0 карт
    const visibleTrumpCard = state.deck.length > 0 && state.trumpCard ? { ...state.trumpCard } : null;

    const canBito = playerId !== null && canPlayerCallBito(state, playerId);
    const canTake = playerId !== null && canPlayerTake(state, playerId);
    const canTransfer = transferableCardIds.length > 0;
    const canAttack = attackableCardIds.length > 0;

    return {
      phase: state.phase,
      round: state.round,
      config: { ...state.config },
      isParticipant,
      deckCount: state.deck.length,
      discardCount: state.discardPile.length,
      trumpSuit: state.trumpSuit,
      trumpCard: visibleTrumpCard,
      table: state.table.map((b) => ({
        attack: { ...b.attack },
        defense: b.defense ? { ...b.defense } : null,
      })),
      maxBoutsThisTurn: state.maxBoutsThisTurn,
      attackerId: state.attackerId,
      defenderId: state.defenderId,
      myHand,
      playersState,
      canAttack,
      canBito,
      canTake,
      canTransfer,
      attackableCardIds,
      transferableCardIds,
      loserId: state.phase === 'finished' ? state.loserId : null,
      loserLabel: state.phase === 'finished' && state.loserId !== null ? '🃏 ДУРАК' : null,
      winners: [...state.finishedOrder],
      lastAction: state.lastAction
        ? {
            ...state.lastAction,
            card: state.lastAction.card ? { ...state.lastAction.card } : null,
          }
        : null,
    };
  },
};
