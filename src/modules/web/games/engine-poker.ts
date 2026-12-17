import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type PokerSuit = 'spades' | 'hearts' | 'clubs' | 'diamonds';
export type PokerRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
export type PokerStreet =
  | 'lobby'
  | 'preflop'
  | 'flop'
  | 'turn'
  | 'river'
  | 'showdown'
  | 'finished';

export type PokerStartingStack = 1000 | 2500 | 5000;
export type PokerSmallBlind = 10 | 25 | 50;

export interface PokerCard {
  id: string;
  suit: PokerSuit;
  rank: PokerRank;
}

export interface PokerCardLike {
  id?: string;
  suit: PokerSuit;
  rank: PokerRank;
}

export interface PokerHandEval {
  /** 0 (Старшая карта) .. 9 (Роял-флеш) */
  category: number;
  /** Русское название комбинации */
  name: string;
  /** Тай-брейкеры в порядке убывания значимости (длина 5, добито нулями) */
  tiebreakers: number[];
  /** Единый сравнимый числовой вес комбинации */
  score: number;
  /** 5 карт, составивших лучшую руку */
  bestFive: PokerCard[];
}

export interface PokerConfig {
  startingStack: PokerStartingStack;
  smallBlind: PokerSmallBlind;
  bigBlind: number;
  autoRebuy: boolean;
}

export interface PokerSeatState {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  chips: number;
  rebuys: number;
  holeCards: PokerCard[];
  folded: boolean;
  allIn: boolean;
  out: boolean;
  streetBet: number;
  totalBet: number;
  hasActed: boolean;
  lastActionLabel: string | null;
  handsWon: number;
}

export interface PokerSidePot {
  amount: number;
  eligibleIds: string[];
}

export interface PokerPotAward {
  potIndex: number;
  amount: number;
  winnerIds: string[];
  handName: string;
}

export interface PokerShowdownEntry {
  playerId: string;
  holeCards: PokerCard[];
  handName: string;
  category: number;
  bestCardIds: string[];
  wonAmount: number;
}

export interface PokerLastAction {
  playerId: string;
  playerName: string;
  type:
    | 'start'
    | 'deal'
    | 'fold'
    | 'check'
    | 'call'
    | 'raise'
    | 'all_in'
    | 'showdown'
    | 'rebuy'
    | 'finish';
  text: string;
  ts: number;
}

export interface PokerState {
  street: PokerStreet;
  handNumber: number;
  config: PokerConfig;
  seatOrder: string[];
  seats: Record<string, PokerSeatState>;
  deck: PokerCard[];
  communityCards: PokerCard[];
  dealerIndex: number;
  dealerId: string | null;
  smallBlindId: string | null;
  bigBlindId: string | null;
  currentTurnId: string | null;
  turnEndsAtMs: number | null;
  nextHandAutoAtMs: number | null;
  currentBet: number;
  minRaiseIncrement: number;
  pot: number;
  wonByFold: boolean;
  sidePots: PokerSidePot[];
  potAwards: PokerPotAward[];
  showdownEntries: PokerShowdownEntry[];
  winnerId: string | null;
  lastAction: PokerLastAction | null;
}

export interface PokerSeatPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  chips: number;
  rebuys: number;
  holeCards: PokerCard[] | null;
  hasHoleCards: boolean;
  folded: boolean;
  allIn: boolean;
  out: boolean;
  streetBet: number;
  totalBet: number;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  isTurn: boolean;
  lastActionLabel: string | null;
  handsWon: number;
  showdownHandName: string | null;
  wonAmount: number;
}

export interface PokerSanitizedState {
  street: PokerStreet;
  handNumber: number;
  config: PokerConfig;
  isSeated: boolean;
  communityCards: PokerCard[];
  pot: number;
  currentBet: number;
  minRaiseTo: number;
  maxRaiseTo: number;
  toCall: number;
  dealerId: string | null;
  smallBlindId: string | null;
  bigBlindId: string | null;
  currentTurnId: string | null;
  turnEndsAtMs: number | null;
  nextHandAutoAtMs: number | null;
  seats: PokerSeatPublic[];
  sidePots: PokerSidePot[];
  potAwards: PokerPotAward[];
  wonByFold: boolean;
  winnerId: string | null;
  myHandHint: string | null;
  myBestCardIds: string[];
  canAct: boolean;
  canCheck: boolean;
  canCall: boolean;
  canRaise: boolean;
  canRebuy: boolean;
  canNextHand: boolean;
  lastAction: PokerLastAction | null;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const TURN_TIMEOUT_MS = 30_000;
const SHOWDOWN_AUTO_NEXT_MS = 14_000;

const POKER_SUITS: readonly PokerSuit[] = ['spades', 'hearts', 'clubs', 'diamonds'];
const POKER_RANKS: readonly PokerRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const HAND_CATEGORY_NAMES: readonly string[] = [
  'Старшая карта',
  'Пара',
  'Две пары',
  'Сет',
  'Стрит',
  'Флеш',
  'Фулл-хаус',
  'Каре',
  'Стрит-флеш',
  'Роял-флеш',
];

const RANK_LABELS: Record<PokerRank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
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

const SUIT_SYMBOLS: Record<PokerSuit, string> = {
  spades: '♠',
  hearts: '♥',
  clubs: '♣',
  diamonds: '♦',
};

function makeCardId(suit: PokerSuit, rank: PokerRank): string {
  return `${suit}_${rank}`;
}

function normalizeCard(c: PokerCardLike): PokerCard {
  return {
    id: c.id && c.id.length > 0 ? c.id : makeCardId(c.suit, c.rank),
    suit: c.suit,
    rank: c.rank,
  };
}

function createShuffledDeck(): PokerCard[] {
  const deck: PokerCard[] = [];
  for (const suit of POKER_SUITS) {
    for (const rank of POKER_RANKS) {
      deck.push({ id: makeCardId(suit, rank), suit, rank });
    }
  }
  return shuffleArray(deck);
}

function packScore(category: number, tiebreakers: readonly number[]): number {
  let score = category;
  for (let i = 0; i < 5; i++) {
    score = score * 16 + (tiebreakers[i] ?? 0);
  }
  return score;
}

function evaluateFiveCards(cards: readonly PokerCard[]): PokerHandEval {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const r0 = sorted[0]!.rank;
  const r1 = sorted[1]!.rank;
  const r2 = sorted[2]!.rank;
  const r3 = sorted[3]!.rank;
  const r4 = sorted[4]!.rank;

  const firstSuit = sorted[0]!.suit;
  const isFlush =
    sorted[1]!.suit === firstSuit &&
    sorted[2]!.suit === firstSuit &&
    sorted[3]!.suit === firstSuit &&
    sorted[4]!.suit === firstSuit;

  let straightHigh = 0;
  const isNormalStraight =
    r0 - r1 === 1 && r1 - r2 === 1 && r2 - r3 === 1 && r3 - r4 === 1;
  const isWheelStraight = r0 === 14 && r1 === 5 && r2 === 4 && r3 === 3 && r4 === 2;
  if (isNormalStraight) {
    straightHigh = r0;
  } else if (isWheelStraight) {
    straightHigh = 5;
  }

  const freqMap = new Map<number, number>();
  for (const c of sorted) {
    freqMap.set(c.rank, (freqMap.get(c.rank) ?? 0) + 1);
  }
  const groups = [...freqMap.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  const g0 = groups[0]!;
  const g1 = groups[1];
  const g2 = groups[2];
  const g3 = groups[3];

  let category = 0;
  let tiebreakers: number[] = [r0, r1, r2, r3, r4];

  if (isFlush && straightHigh === 14) {
    category = 9;
    tiebreakers = [14, 13, 12, 11, 10];
  } else if (isFlush && straightHigh > 0) {
    category = 8;
    tiebreakers = [straightHigh, 0, 0, 0, 0];
  } else if (g0[1] === 4) {
    category = 7;
    tiebreakers = [g0[0], g1 ? g1[0] : 0, 0, 0, 0];
  } else if (g0[1] === 3 && g1 && g1[1] === 2) {
    category = 6;
    tiebreakers = [g0[0], g1[0], 0, 0, 0];
  } else if (isFlush) {
    category = 5;
    tiebreakers = [r0, r1, r2, r3, r4];
  } else if (straightHigh > 0) {
    category = 4;
    tiebreakers = [straightHigh, 0, 0, 0, 0];
  } else if (g0[1] === 3) {
    category = 3;
    tiebreakers = [g0[0], g1 ? g1[0] : 0, g2 ? g2[0] : 0, 0, 0];
  } else if (g0[1] === 2 && g1 && g1[1] === 2) {
    category = 2;
    tiebreakers = [g0[0], g1[0], g2 ? g2[0] : 0, 0, 0];
  } else if (g0[1] === 2) {
    category = 1;
    tiebreakers = [g0[0], g1 ? g1[0] : 0, g2 ? g2[0] : 0, g3 ? g3[0] : 0, 0];
  } else {
    category = 0;
    tiebreakers = [r0, r1, r2, r3, r4];
  }

  let bestFive = sorted;
  if (isWheelStraight && (category === 4 || category === 8)) {
    // 5-4-3-2-A display order for wheel straight
    bestFive = [sorted[1]!, sorted[2]!, sorted[3]!, sorted[4]!, sorted[0]!];
  }

  return {
    category,
    name: HAND_CATEGORY_NAMES[category]!,
    tiebreakers,
    score: packScore(category, tiebreakers),
    bestFive,
  };
}

/**
 * Точный оценщик покерных комбинаций для 5–7 (или 2–4) карт Техасского Холдема.
 * Перебирает все C(n, 5) сочетания, гарантируя точный выбор кикеров и A-2-3-4-5 стрита.
 */
export function evaluateBestFiveCardHand(cards: readonly PokerCardLike[]): PokerHandEval {
  const normalized = cards.map(normalizeCard);
  const n = normalized.length;

  if (n < 5) {
    const sorted = [...normalized].sort((a, b) => b.rank - a.rank);
    const freqMap = new Map<number, number>();
    for (const c of sorted) {
      freqMap.set(c.rank, (freqMap.get(c.rank) ?? 0) + 1);
    }
    const groups = [...freqMap.entries()].sort((a, b) =>
      b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0],
    );
    const g0 = groups[0];
    const g1 = groups[1];
    let category = 0;
    let tiebreakers = [0, 0, 0, 0, 0];
    if (g0 && g0[1] === 4) {
      category = 7;
      tiebreakers = [g0[0], 0, 0, 0, 0];
    } else if (g0 && g0[1] === 3) {
      category = 3;
      tiebreakers = [g0[0], g1 ? g1[0] : 0, 0, 0, 0];
    } else if (g0 && g0[1] === 2 && g1 && g1[1] === 2) {
      category = 2;
      tiebreakers = [g0[0], g1[0], 0, 0, 0];
    } else if (g0 && g0[1] === 2) {
      category = 1;
      tiebreakers = [
        g0[0],
        g1 ? g1[0] : 0,
        groups[2] ? groups[2][0] : 0,
        0,
        0,
      ];
    } else {
      tiebreakers = [
        sorted[0]?.rank ?? 0,
        sorted[1]?.rank ?? 0,
        sorted[2]?.rank ?? 0,
        sorted[3]?.rank ?? 0,
        0,
      ];
    }
    return {
      category,
      name: HAND_CATEGORY_NAMES[category]!,
      tiebreakers,
      score: packScore(category, tiebreakers),
      bestFive: sorted,
    };
  }

  let best: PokerHandEval | null = null;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const candidate = evaluateFiveCards([
              normalized[a]!,
              normalized[b]!,
              normalized[c]!,
              normalized[d]!,
              normalized[e]!,
            ]);
            if (!best || candidate.score > best.score) {
              best = candidate;
            }
          }
        }
      }
    }
  }
  return best!;
}

export function compareHandEval(a: PokerHandEval, b: PokerHandEval): number {
  return a.score - b.score;
}

function detectDrawSuffix(cards: readonly PokerCard[], currentCategory: number): string | null {
  if (cards.length < 5 || cards.length >= 7) return null;
  // Flush draw: 4 of same suit (and not already a flush+)
  if (currentCategory < 5) {
    const suitCounts = new Map<PokerSuit, number>();
    for (const c of cards) {
      suitCounts.set(c.suit, (suitCounts.get(c.suit) ?? 0) + 1);
    }
    for (const cnt of suitCounts.values()) {
      if (cnt === 4) return 'Флеш-дро';
    }
  }
  // Open-ended / gutshot straight draw (and not already a straight+)
  if (currentCategory < 4) {
    const rankSet = new Set<number>(cards.map((c) => c.rank));
    if (rankSet.has(14)) rankSet.add(1);
    for (let start = 1; start <= 10; start++) {
      let hits = 0;
      for (let r = start; r < start + 5; r++) {
        if (rankSet.has(r)) hits++;
      }
      if (hits === 4) return 'Стрит-дро';
    }
  }
  return null;
}

function buildHandHint(
  holeCards: readonly PokerCard[],
  communityCards: readonly PokerCard[],
): { hint: string | null; bestCardIds: string[] } {
  if (holeCards.length < 2) return { hint: null, bestCardIds: [] };
  if (communityCards.length < 3) {
    const c0 = holeCards[0]!;
    const c1 = holeCards[1]!;
    const hi = c0.rank >= c1.rank ? c0 : c1;
    const lo = c0.rank >= c1.rank ? c1 : c0;
    if (hi.rank === lo.rank) {
      return {
        hint: `Карманная пара ${RANK_LABELS[hi.rank]}${RANK_LABELS[lo.rank]}`,
        bestCardIds: [hi.id, lo.id],
      };
    }
    const suited = hi.suit === lo.suit ? ' одномастные' : '';
    return {
      hint: `Рука ${RANK_LABELS[hi.rank]}${SUIT_SYMBOLS[hi.suit]} ${RANK_LABELS[lo.rank]}${SUIT_SYMBOLS[lo.suit]}${suited}`,
      bestCardIds: [hi.id],
    };
  }
  const combined = [...holeCards, ...communityCards];
  const ev = evaluateBestFiveCardHand(combined);
  const draw = detectDrawSuffix(combined, ev.category);
  const hint = draw ? `${ev.name} · ${draw}` : ev.name;
  return {
    hint,
    bestCardIds: ev.bestFive.map((c) => c.id),
  };
}

function syncSeatsWithRoster(state: PokerState, players: readonly PartyPlayer[]): void {
  const byId = new Map(players.map((p) => [p.playerId, p]));

  // Update metadata for existing seats
  for (const pid of state.seatOrder) {
    const p = byId.get(pid);
    const seat = state.seats[pid];
    if (p && seat) {
      seat.name = p.name;
      seat.avatar = p.avatar;
      seat.color = p.color;
    }
  }

  if (state.street === 'lobby') {
    const nextOrder: string[] = [];
    const nextSeats: Record<string, PokerSeatState> = {};
    for (const p of players.slice(0, MAX_PLAYERS)) {
      const prev = state.seats[p.playerId];
      nextOrder.push(p.playerId);
      nextSeats[p.playerId] = {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        chips: state.config.startingStack,
        rebuys: 0,
        holeCards: [],
        folded: false,
        allIn: false,
        out: false,
        streetBet: 0,
        totalBet: 0,
        hasActed: false,
        lastActionLabel: null,
        handsWon: prev?.handsWon ?? 0,
      };
    }
    state.seatOrder = nextOrder;
    state.seats = nextSeats;
    return;
  }

  // Late joiners during an active table sit out current hand and join on next hand
  for (const p of players) {
    if (state.seats[p.playerId]) continue;
    if (state.seatOrder.length >= MAX_PLAYERS) break;
    state.seatOrder.push(p.playerId);
    state.seats[p.playerId] = {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      chips: state.config.startingStack,
      rebuys: 0,
      holeCards: [],
      folded: true,
      allIn: false,
      out: true,
      streetBet: 0,
      totalBet: 0,
      hasActed: true,
      lastActionLabel: 'Ждёт раздачу',
      handsWon: 0,
    };
  }
}

function getSeat(state: PokerState, playerId: string | null): PokerSeatState | null {
  if (!playerId) return null;
  return state.seats[playerId] ?? null;
}

function getInHandSeats(state: PokerState): PokerSeatState[] {
  const list: PokerSeatState[] = [];
  for (const pid of state.seatOrder) {
    const s = state.seats[pid];
    if (s && !s.out) list.push(s);
  }
  return list;
}

function findNextSeatId(
  state: PokerState,
  fromPlayerId: string | null,
  predicate: (seat: PokerSeatState) => boolean,
): string | null {
  const len = state.seatOrder.length;
  if (len === 0) return null;
  const startIdx = fromPlayerId ? state.seatOrder.indexOf(fromPlayerId) : -1;
  for (let step = 1; step <= len; step++) {
    const idx = (startIdx + step + len) % len;
    const pid = state.seatOrder[idx]!;
    const seat = state.seats[pid];
    if (seat && predicate(seat)) return pid;
  }
  return null;
}

function postChips(seat: PokerSeatState, requested: number): number {
  const amount = Math.max(0, Math.min(seat.chips, Math.floor(requested)));
  seat.chips -= amount;
  seat.streetBet += amount;
  seat.totalBet += amount;
  if (seat.chips === 0) {
    seat.allIn = true;
  }
  return amount;
}

function recomputeTotalPot(state: PokerState): number {
  let sum = 0;
  for (const pid of state.seatOrder) {
    const s = state.seats[pid];
    if (s) sum += s.totalBet;
  }
  state.pot = sum;
  return sum;
}

function computeSidePots(state: PokerState): PokerSidePot[] {
  const participants = getInHandSeats(state).filter((s) => s.totalBet > 0);
  if (participants.length === 0) return [];

  const uniqueLevels = [...new Set(participants.map((s) => s.totalBet))].sort((a, b) => a - b);
  const rawPots: PokerSidePot[] = [];
  let prevLevel = 0;

  for (const level of uniqueLevels) {
    const slice = level - prevLevel;
    if (slice <= 0) continue;
    const contributors = participants.filter((s) => s.totalBet >= level);
    const potAmount = slice * contributors.length;
    const eligibleIds = contributors.filter((s) => !s.folded).map((s) => s.playerId);

    if (eligibleIds.length === 0) {
      // Defensive merge into previous pot if only folded players reached this level
      const lastPot = rawPots[rawPots.length - 1];
      if (lastPot) {
        lastPot.amount += potAmount;
      }
    } else {
      const prevPot = rawPots[rawPots.length - 1];
      const sameEligible =
        prevPot !== undefined &&
        prevPot.eligibleIds.length === eligibleIds.length &&
        prevPot.eligibleIds.every((id, idx) => id === eligibleIds[idx]);
      if (sameEligible && prevPot) {
        prevPot.amount += potAmount;
      } else {
        rawPots.push({ amount: potAmount, eligibleIds });
      }
    }
    prevLevel = level;
  }

  return rawPots;
}

function sortWinnersLeftOfDealer(state: PokerState, winnerIds: readonly string[]): string[] {
  if (winnerIds.length <= 1) return [...winnerIds];
  const n = state.seatOrder.length;
  const dIdx = state.dealerId ? state.seatOrder.indexOf(state.dealerId) : 0;
  const distMap = new Map<string, number>();
  for (const wid of winnerIds) {
    const wIdx = state.seatOrder.indexOf(wid);
    const dist = wIdx >= 0 ? (wIdx - dIdx - 1 + n * 2) % n : n;
    distMap.set(wid, dist);
  }
  return [...winnerIds].sort((a, b) => (distMap.get(a) ?? 0) - (distMap.get(b) ?? 0));
}

function resolveHandShowdown(
  state: PokerState,
  nowMs: number,
  wonByFold: boolean,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.street = 'showdown';
  state.currentTurnId = null;
  state.turnEndsAtMs = null;
  state.wonByFold = wonByFold;

  recomputeTotalPot(state);
  const pots = computeSidePots(state);
  state.sidePots = pots;
  state.potAwards = [];
  state.showdownEntries = [];

  const wonByPlayer = new Map<string, number>();
  const evalByPlayer = new Map<string, PokerHandEval>();

  const contenders = getInHandSeats(state).filter((s) => !s.folded);

  if (!wonByFold) {
    // Ensure all 5 community cards are dealt before evaluating
    while (state.communityCards.length < 5 && state.deck.length > 0) {
      state.communityCards.push(state.deck.pop()!);
    }
    for (const seat of contenders) {
      const ev = evaluateBestFiveCardHand([...seat.holeCards, ...state.communityCards]);
      evalByPlayer.set(seat.playerId, ev);
    }
  }

  for (let pIdx = 0; pIdx < pots.length; pIdx++) {
    const pot = pots[pIdx]!;
    if (pot.amount <= 0 || pot.eligibleIds.length === 0) continue;

    let potWinners: string[];
    let handName = 'Забрал без вскрытия';

    if (wonByFold || pot.eligibleIds.length === 1) {
      potWinners = [pot.eligibleIds[0]!];
      const ev = evalByPlayer.get(potWinners[0]!);
      if (ev && !wonByFold) {
        handName = ev.name;
      }
    } else {
      let bestScore = -1;
      potWinners = [];
      for (const pid of pot.eligibleIds) {
        const ev = evalByPlayer.get(pid);
        if (!ev) continue;
        if (ev.score > bestScore) {
          bestScore = ev.score;
          potWinners = [pid];
          handName = ev.name;
        } else if (ev.score === bestScore) {
          potWinners.push(pid);
        }
      }
    }

    const orderedWinners = sortWinnersLeftOfDealer(state, potWinners);
    const baseShare = Math.floor(pot.amount / orderedWinners.length);
    let remainder = pot.amount - baseShare * orderedWinners.length;

    for (const wid of orderedWinners) {
      const bonus = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      const gain = baseShare + bonus;
      const seat = state.seats[wid];
      if (seat) {
        seat.chips += gain;
      }
      wonByPlayer.set(wid, (wonByPlayer.get(wid) ?? 0) + gain);
    }

    state.potAwards.push({
      potIndex: pIdx,
      amount: pot.amount,
      winnerIds: orderedWinners,
      handName,
    });
  }

  for (const [wid, gain] of wonByPlayer.entries()) {
    const seat = state.seats[wid];
    if (seat && gain > 0) {
      seat.handsWon += 1;
    }
  }

  if (!wonByFold) {
    for (const seat of contenders) {
      const ev = evalByPlayer.get(seat.playerId);
      if (!ev) continue;
      state.showdownEntries.push({
        playerId: seat.playerId,
        holeCards: seat.holeCards,
        handName: ev.name,
        category: ev.category,
        bestCardIds: ev.bestFive.map((c) => c.id),
        wonAmount: wonByPlayer.get(seat.playerId) ?? 0,
      });
    }
  } else if (contenders.length === 1) {
    const sole = contenders[0]!;
    state.showdownEntries.push({
      playerId: sole.playerId,
      holeCards: [],
      handName: 'Все соперники сбросили',
      category: -1,
      bestCardIds: [],
      wonAmount: wonByPlayer.get(sole.playerId) ?? 0,
    });
  }

  const summaryParts: string[] = [];
  for (const award of state.potAwards) {
    const names = award.winnerIds
      .map((id) => state.seats[id]?.name ?? 'Игрок')
      .join(' & ');
    summaryParts.push(`${names} +${award.amount} (${award.handName})`);
  }
  const summaryText =
    summaryParts.length > 0
      ? `🏆 Раздача #${state.handNumber}: ${summaryParts.join(' · ')}`
      : `Раздача #${state.handNumber} завершена.`;

  state.lastAction = {
    playerId: state.potAwards[0]?.winnerIds[0] ?? '',
    playerName: state.seats[state.potAwards[0]?.winnerIds[0] ?? '']?.name ?? 'Стол',
    type: 'showdown',
    text: summaryText,
    ts: nowMs,
  };
  pushSystemChat(summaryText, 'guess_ok');

  // Determine whether another hand can auto-start
  const playableNext = countPlayableForNextHand(state);
  if (playableNext >= MIN_PLAYERS) {
    state.nextHandAutoAtMs = nowMs + SHOWDOWN_AUTO_NEXT_MS;
  } else {
    state.nextHandAutoAtMs = null;
  }
}

function countPlayableForNextHand(state: PokerState): number {
  let count = 0;
  for (const pid of state.seatOrder) {
    const s = state.seats[pid];
    if (!s) continue;
    if (s.chips > 0 || state.config.autoRebuy) count += 1;
  }
  return count;
}

function finishTournament(
  state: PokerState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.street = 'finished';
  state.currentTurnId = null;
  state.turnEndsAtMs = null;
  state.nextHandAutoAtMs = null;

  const ranked = state.seatOrder
    .map((pid) => state.seats[pid])
    .filter((s): s is PokerSeatState => s !== undefined)
    .sort((a, b) => b.chips - a.chips);

  const champ = ranked[0] ?? null;
  state.winnerId = champ?.playerId ?? null;
  const text = champ
    ? `👑 Победитель покерного стола — ${champ.name} (${champ.chips} фишек)!`
    : 'Покерный стол завершён.';
  state.lastAction = {
    playerId: champ?.playerId ?? '',
    playerName: champ?.name ?? 'Стол',
    type: 'finish',
    text,
    ts: nowMs,
  };
  pushSystemChat(text, 'guess_ok');
}

function dealNextStreet(
  state: PokerState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  // Reset per-street betting
  for (const s of getInHandSeats(state)) {
    s.streetBet = 0;
    s.hasActed = false;
    if (!s.folded && !s.allIn) {
      s.lastActionLabel = null;
    }
  }
  state.currentBet = 0;
  state.minRaiseIncrement = state.config.bigBlind;

  if (state.street === 'preflop') {
    state.street = 'flop';
    if (state.deck.length >= 3) {
      state.communityCards.push(state.deck.pop()!, state.deck.pop()!, state.deck.pop()!);
    }
    pushSystemChat(`🃏 Флоп открыт (банк ${state.pot})`, 'system');
  } else if (state.street === 'flop') {
    state.street = 'turn';
    if (state.deck.length >= 1) {
      state.communityCards.push(state.deck.pop()!);
    }
    pushSystemChat(`🃏 Тёрн открыт (банк ${state.pot})`, 'system');
  } else if (state.street === 'turn') {
    state.street = 'river';
    if (state.deck.length >= 1) {
      state.communityCards.push(state.deck.pop()!);
    }
    pushSystemChat(`🃏 Ривер открыт (банк ${state.pot})`, 'system');
  } else {
    resolveHandShowdown(state, nowMs, false, pushSystemChat);
    return;
  }

  // If fewer than 2 players can still make betting actions (everyone else folded/all-in), run out the board!
  const canActSeats = getInHandSeats(state).filter((s) => !s.folded && !s.allIn);
  if (canActSeats.length <= 1) {
    resolveHandShowdown(state, nowMs, false, pushSystemChat);
    return;
  }

  // Postflop action starts with first active non-folded non-all-in player clockwise from Dealer
  const firstActor = findNextSeatId(
    state,
    state.dealerId,
    (s) => !s.out && !s.folded && !s.allIn,
  );
  state.currentTurnId = firstActor;
  state.turnEndsAtMs = firstActor ? nowMs + TURN_TIMEOUT_MS : null;
}

function advanceTurnOrStreet(
  state: PokerState,
  lastActorId: string,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  recomputeTotalPot(state);
  const inHand = getInHandSeats(state);
  const nonFolded = inHand.filter((s) => !s.folded);

  if (nonFolded.length <= 1) {
    resolveHandShowdown(state, nowMs, true, pushSystemChat);
    return;
  }

  const canAct = nonFolded.filter((s) => !s.allIn);
  const allSettled = canAct.every(
    (s) => s.streetBet === state.currentBet && (s.hasActed || canAct.length <= 1),
  );

  if (allSettled) {
    dealNextStreet(state, nowMs, pushSystemChat);
    return;
  }

  const nextActor = findNextSeatId(
    state,
    lastActorId,
    (s) =>
      !s.out &&
      !s.folded &&
      !s.allIn &&
      (!s.hasActed || s.streetBet < state.currentBet),
  );

  if (!nextActor) {
    dealNextStreet(state, nowMs, pushSystemChat);
    return;
  }

  state.currentTurnId = nextActor;
  state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
}

function startNewHand(
  state: PokerState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  // Auto-rebuy busted seats if enabled
  if (state.config.autoRebuy) {
    for (const pid of state.seatOrder) {
      const seat = state.seats[pid];
      if (seat && seat.chips <= 0) {
        seat.chips = state.config.startingStack;
        seat.rebuys += 1;
        pushSystemChat(`♻️ ${seat.name} получил авто-докупку (${state.config.startingStack} фишек).`, 'system');
      }
    }
  }

  const eligibleSeats = state.seatOrder
    .map((pid) => state.seats[pid])
    .filter((s): s is PokerSeatState => s !== undefined && s.chips > 0);

  if (eligibleSeats.length < MIN_PLAYERS) {
    if (state.handNumber > 0) {
      finishTournament(state, nowMs, pushSystemChat);
      return { ok: true };
    }
    return { ok: false, error: 'Для начала раздачи нужно минимум 2 игрока с фишками.' };
  }

  state.handNumber += 1;
  state.street = 'preflop';
  state.deck = createShuffledDeck();
  state.communityCards = [];
  state.wonByFold = false;
  state.sidePots = [];
  state.potAwards = [];
  state.showdownEntries = [];
  state.nextHandAutoAtMs = null;
  state.winnerId = null;

  // Reset seats
  for (const pid of state.seatOrder) {
    const s = state.seats[pid];
    if (!s) continue;
    const playing = s.chips > 0;
    s.out = !playing;
    s.folded = !playing;
    s.allIn = false;
    s.holeCards = [];
    s.streetBet = 0;
    s.totalBet = 0;
    s.hasActed = false;
    s.lastActionLabel = playing ? null : 'Выбыл (0)';
  }

  // Rotate dealer button clockwise to next active seat
  const prevDealerId = state.handNumber === 1 ? null : state.dealerId;
  const newDealerId = findNextSeatId(state, prevDealerId, (s) => !s.out)!;
  state.dealerId = newDealerId;
  state.dealerIndex = state.seatOrder.indexOf(newDealerId);

  // Determine SB & BB (exact heads-up rule when 2 active players!)
  let sbId: string;
  let bbId: string;
  if (eligibleSeats.length === 2) {
    sbId = newDealerId;
    bbId = findNextSeatId(state, newDealerId, (s) => !s.out)!;
  } else {
    sbId = findNextSeatId(state, newDealerId, (s) => !s.out)!;
    bbId = findNextSeatId(state, sbId, (s) => !s.out)!;
  }
  state.smallBlindId = sbId;
  state.bigBlindId = bbId;

  // Deal 2 hole cards to each active seat
  for (let round = 0; round < 2; round++) {
    for (const pid of state.seatOrder) {
      const seat = state.seats[pid];
      if (seat && !seat.out) {
        seat.holeCards.push(state.deck.pop()!);
      }
    }
  }

  // Post blinds
  const sbSeat = state.seats[sbId]!;
  const bbSeat = state.seats[bbId]!;
  const sbPosted = postChips(sbSeat, state.config.smallBlind);
  const bbPosted = postChips(bbSeat, state.config.bigBlind);
  sbSeat.lastActionLabel = sbSeat.allIn ? `SB Олл-ин ${sbPosted}` : `SB ${sbPosted}`;
  bbSeat.lastActionLabel = bbSeat.allIn ? `BB Олл-ин ${bbPosted}` : `BB ${bbPosted}`;

  state.currentBet = Math.max(sbPosted, bbPosted);
  state.minRaiseIncrement = state.config.bigBlind;
  recomputeTotalPot(state);

  // Preflop first actor: clockwise after BB (in heads-up that's SB/Dealer; in 3+ players that's UTG)
  const firstActor = findNextSeatId(
    state,
    bbId,
    (s) => !s.out && !s.folded && !s.allIn,
  );

  const canActCount = getInHandSeats(state).filter((s) => !s.folded && !s.allIn).length;
  const dealText = `💎 Раздача #${state.handNumber} · Блайнды ${state.config.smallBlind}/${state.config.bigBlind} (D: ${state.seats[newDealerId]!.name})`;
  state.lastAction = {
    playerId: newDealerId,
    playerName: state.seats[newDealerId]!.name,
    type: 'deal',
    text: dealText,
    ts: nowMs,
  };
  pushSystemChat(dealText, 'system');

  // If blinds put everyone all-in (or only 1 non-all-in player who already matches currentBet)
  const allSettledAlready =
    canActCount === 0 ||
    (canActCount === 1 &&
      firstActor !== null &&
      (state.seats[firstActor]?.streetBet ?? 0) >= state.currentBet);

  if (allSettledAlready || !firstActor) {
    resolveHandShowdown(state, nowMs, false, pushSystemChat);
  } else {
    state.currentTurnId = firstActor;
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
  }

  return { ok: true };
}

function applyBettingAction(
  state: PokerState,
  seat: PokerSeatState,
  action: 'fold' | 'check' | 'call' | 'raise' | 'all_in',
  rawAmount: number | null,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
  isTimeout = false,
): { ok: true } | { ok: false; error: string } {
  const toCall = Math.max(0, state.currentBet - seat.streetBet);
  const maxTotal = seat.streetBet + seat.chips;

  if (action === 'fold') {
    seat.folded = true;
    seat.hasActed = true;
    seat.lastActionLabel = isTimeout ? 'Фолд (таймер)' : 'Фолд';
    const text = isTimeout
      ? `⏱ ${seat.name} не успел походить — авто-фолд.`
      : `🏳️ ${seat.name} сбросил карты.`;
    state.lastAction = { playerId: seat.playerId, playerName: seat.name, type: 'fold', text, ts: nowMs };
    pushSystemChat(text, 'system');
    advanceTurnOrStreet(state, seat.playerId, nowMs, pushSystemChat);
    return { ok: true };
  }

  if (action === 'check') {
    if (toCall > 0) {
      return { ok: false, error: `Нельзя сделать чек — нужно уравнять ${toCall} фишек.` };
    }
    seat.hasActed = true;
    seat.lastActionLabel = isTimeout ? 'Чек (таймер)' : 'Чек';
    const text = isTimeout
      ? `⏱ ${seat.name} — авто-чек.`
      : `✅ ${seat.name} сделал чек.`;
    state.lastAction = { playerId: seat.playerId, playerName: seat.name, type: 'check', text, ts: nowMs };
    advanceTurnOrStreet(state, seat.playerId, nowMs, pushSystemChat);
    return { ok: true };
  }

  if (action === 'call') {
    if (toCall <= 0) {
      return applyBettingAction(state, seat, 'check', null, nowMs, pushSystemChat, isTimeout);
    }
    const paid = postChips(seat, toCall);
    seat.hasActed = true;
    seat.lastActionLabel = seat.allIn ? `Олл-ин ${seat.streetBet}` : `Колл ${paid}`;
    const text = seat.allIn
      ? `🔥 ${seat.name} пошёл ОЛЛ-ИН (${seat.streetBet})!`
      : `💵 ${seat.name} уравнял ${paid}.`;
    state.lastAction = {
      playerId: seat.playerId,
      playerName: seat.name,
      type: seat.allIn ? 'all_in' : 'call',
      text,
      ts: nowMs,
    };
    if (seat.allIn) pushSystemChat(text, 'system');
    advanceTurnOrStreet(state, seat.playerId, nowMs, pushSystemChat);
    return { ok: true };
  }

  if (action === 'all_in') {
    if (seat.chips <= 0) {
      return { ok: false, error: 'У тебя нет фишек для олл-ина.' };
    }
    const prevBet = state.currentBet;
    postChips(seat, seat.chips);
    seat.hasActed = true;
    seat.lastActionLabel = `Олл-ин ${seat.streetBet}`;

    if (seat.streetBet > prevBet) {
      const delta = seat.streetBet - prevBet;
      state.currentBet = seat.streetBet;
      if (delta >= state.minRaiseIncrement) {
        state.minRaiseIncrement = delta;
      }
      for (const other of getInHandSeats(state)) {
        if (other.playerId !== seat.playerId && !other.folded && !other.allIn) {
          other.hasActed = false;
        }
      }
    }

    const text = `🔥 ${seat.name} пошёл ОЛЛ-ИН до ${seat.streetBet}!`;
    state.lastAction = { playerId: seat.playerId, playerName: seat.name, type: 'all_in', text, ts: nowMs };
    pushSystemChat(text, 'system');
    advanceTurnOrStreet(state, seat.playerId, nowMs, pushSystemChat);
    return { ok: true };
  }

  // Raise / Bet
  if (rawAmount === null || !Number.isFinite(rawAmount)) {
    return { ok: false, error: 'Укажи сумму ставки.' };
  }
  const targetTotal = Math.floor(rawAmount);
  if (targetTotal >= maxTotal) {
    return applyBettingAction(state, seat, 'all_in', null, nowMs, pushSystemChat, false);
  }
  const minRaiseTo =
    state.currentBet === 0
      ? state.config.bigBlind
      : state.currentBet + state.minRaiseIncrement;

  if (targetTotal < minRaiseTo) {
    return {
      ok: false,
      error: `Минимальный рейз — до ${Math.min(minRaiseTo, maxTotal)} фишек.`,
    };
  }

  const needed = targetTotal - seat.streetBet;
  if (needed <= 0) {
    return { ok: false, error: 'Ставка должна быть выше твоей текущей.' };
  }

  const prevBet = state.currentBet;
  postChips(seat, needed);
  const delta = seat.streetBet - prevBet;
  state.currentBet = seat.streetBet;
  if (delta >= state.minRaiseIncrement) {
    state.minRaiseIncrement = delta;
  }
  seat.hasActed = true;
  for (const other of getInHandSeats(state)) {
    if (other.playerId !== seat.playerId && !other.folded && !other.allIn) {
      other.hasActed = false;
    }
  }

  const verb = prevBet === 0 ? 'Бет' : 'Рейз';
  seat.lastActionLabel = `${verb} ${seat.streetBet}`;
  const text = `⬆️ ${seat.name}: ${verb} до ${seat.streetBet}!`;
  state.lastAction = { playerId: seat.playerId, playerName: seat.name, type: 'raise', text, ts: nowMs };
  pushSystemChat(text, 'system');
  advanceTurnOrStreet(state, seat.playerId, nowMs, pushSystemChat);
  return { ok: true };
}

function isBettingStreet(street: PokerStreet): boolean {
  return street === 'preflop' || street === 'flop' || street === 'turn' || street === 'river';
}

export const pokerEngine: PartyGameEngine<PokerState> = {
  gameId: 'poker',

  createInitialState(): PokerState {
    return {
      street: 'lobby',
      handNumber: 0,
      config: {
        startingStack: 2500,
        smallBlind: 25,
        bigBlind: 50,
        autoRebuy: true,
      },
      seatOrder: [],
      seats: {},
      deck: [],
      communityCards: [],
      dealerIndex: 0,
      dealerId: null,
      smallBlindId: null,
      bigBlindId: null,
      currentTurnId: null,
      turnEndsAtMs: null,
      nextHandAutoAtMs: null,
      currentBet: 0,
      minRaiseIncrement: 50,
      pot: 0,
      wonByFold: false,
      sidePots: [],
      potAwards: [],
      showdownEntries: [],
      winnerId: null,
      lastAction: null,
    };
  },

  onPlayersChanged(state, players): void {
    syncSeatsWithRoster(state, players);
  },

  handleAction(state, ctx) {
    syncSeatsWithRoster(state, ctx.players);
    const { action, payload, playerId, isHost, nowMs, pushSystemChat } = ctx;

    if (action === 'set_config' || action === 'config') {
      if (!isHost) return { ok: false, error: 'Только хост может менять настройки стола.' };
      if (state.street !== 'lobby') {
        return { ok: false, error: 'Настройки доступны только в лобби.' };
      }
      const stack = Number(payload.startingStack);
      if (stack === 1000 || stack === 2500 || stack === 5000) {
        state.config.startingStack = stack;
      }
      const sb = Number(payload.smallBlind);
      if (sb === 10 || sb === 25 || sb === 50) {
        state.config.smallBlind = sb;
        state.config.bigBlind = sb * 2;
      }
      if (typeof payload.autoRebuy === 'boolean') {
        state.config.autoRebuy = payload.autoRebuy;
      }
      // Update lobby preview stacks
      for (const pid of state.seatOrder) {
        const s = state.seats[pid];
        if (s) s.chips = state.config.startingStack;
      }
      return { ok: true };
    }

    if (action === 'start_game' || action === 'start' || action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Только хост может начать игру.' };
      if (state.street !== 'lobby' && state.street !== 'finished') {
        return { ok: false, error: 'Игра уже идёт.' };
      }
      if (state.seatOrder.length < MIN_PLAYERS) {
        return { ok: false, error: 'Для покера нужно минимум 2 игрока за столом.' };
      }
      state.handNumber = 0;
      state.dealerId = null;
      state.dealerIndex = 0;
      for (const pid of state.seatOrder) {
        const s = state.seats[pid];
        if (s) {
          s.chips = state.config.startingStack;
          s.rebuys = 0;
          s.handsWon = 0;
        }
      }
      return startNewHand(state, nowMs, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Только хост может вернуть стол в лобби.' };
      state.street = 'lobby';
      state.handNumber = 0;
      state.communityCards = [];
      state.deck = [];
      state.currentTurnId = null;
      state.turnEndsAtMs = null;
      state.nextHandAutoAtMs = null;
      state.pot = 0;
      state.currentBet = 0;
      state.sidePots = [];
      state.potAwards = [];
      state.showdownEntries = [];
      state.winnerId = null;
      syncSeatsWithRoster(state, ctx.players);
      return { ok: true };
    }

    if (action === 'finish_game') {
      if (!isHost) return { ok: false, error: 'Только хост может завершить турнир.' };
      if (state.street === 'lobby' || state.street === 'finished') {
        return { ok: false, error: 'Игра сейчас не активна.' };
      }
      finishTournament(state, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'rebuy') {
      const seat = getSeat(state, playerId);
      if (!seat) return { ok: false, error: 'Ты не сидишь за покерным столом.' };
      if (state.street === 'lobby' || state.street === 'finished') {
        return { ok: false, error: 'Докупка доступна во время активного стола.' };
      }
      if (seat.chips > 0) {
        return { ok: false, error: 'Докупка доступна только при нулевом стеке.' };
      }
      if (isBettingStreet(state.street) && !seat.out && !seat.folded) {
        return { ok: false, error: 'Дождись завершения текущей раздачи для докупки.' };
      }
      seat.chips = state.config.startingStack;
      seat.rebuys += 1;
      seat.lastActionLabel = `Докупка +${state.config.startingStack}`;
      const text = `💵 ${seat.name} докупил стек (${state.config.startingStack} фишек).`;
      state.lastAction = { playerId: seat.playerId, playerName: seat.name, type: 'rebuy', text, ts: nowMs };
      pushSystemChat(text, 'system');
      if (state.street === 'showdown' && countPlayableForNextHand(state) >= MIN_PLAYERS && !state.nextHandAutoAtMs) {
        state.nextHandAutoAtMs = nowMs + SHOWDOWN_AUTO_NEXT_MS;
      }
      return { ok: true };
    }

    if (action === 'next_hand') {
      if (state.street !== 'showdown') {
        return { ok: false, error: 'Сейчас не этап вскрытия.' };
      }
      const seat = getSeat(state, playerId);
      if (!isHost && !seat) {
        return { ok: false, error: 'Только участники стола могут начать следующую раздачу.' };
      }
      return startNewHand(state, nowMs, pushSystemChat);
    }

    if (
      action === 'fold' ||
      action === 'check' ||
      action === 'call' ||
      action === 'raise' ||
      action === 'all_in'
    ) {
      if (!isBettingStreet(state.street)) {
        return { ok: false, error: 'Торги сейчас не идут.' };
      }
      if (state.currentTurnId !== playerId) {
        return { ok: false, error: 'Сейчас не твой ход!' };
      }
      const seat = getSeat(state, playerId);
      if (!seat || seat.out || seat.folded || seat.allIn) {
        return { ok: false, error: 'Ты не можешь действовать в этой раздаче.' };
      }
      const amount =
        action === 'raise' && payload.amount !== undefined ? Number(payload.amount) : null;
      return applyBettingAction(state, seat, action, amount, nowMs, pushSystemChat, false);
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx): boolean {
    const { nowMs, pushSystemChat } = ctx;

    if (isBettingStreet(state.street) && state.currentTurnId && state.turnEndsAtMs) {
      if (nowMs >= state.turnEndsAtMs) {
        const seat = getSeat(state, state.currentTurnId);
        if (seat && !seat.folded && !seat.allIn && !seat.out) {
          const canCheck = seat.streetBet >= state.currentBet;
          applyBettingAction(
            state,
            seat,
            canCheck ? 'check' : 'fold',
            null,
            nowMs,
            pushSystemChat,
            true,
          );
          return true;
        }
      }
    }

    if (state.street === 'showdown' && state.nextHandAutoAtMs && nowMs >= state.nextHandAutoAtMs) {
      startNewHand(state, nowMs, pushSystemChat);
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId): PokerSanitizedState {
    const mySeat = getSeat(state, playerId);
    const showContenders = state.street === 'showdown' && !state.wonByFold;

    const showdownByPlayer = new Map(state.showdownEntries.map((e) => [e.playerId, e]));

    const seats: PokerSeatPublic[] = [];
    for (const pid of state.seatOrder) {
      const s = state.seats[pid];
      if (!s) continue;
      const isMe = pid === playerId;
      const revealCards = isMe || (showContenders && !s.folded && !s.out);
      const sd = showdownByPlayer.get(pid);

      seats.push({
        playerId: s.playerId,
        name: s.name,
        avatar: s.avatar,
        color: s.color,
        chips: s.chips,
        rebuys: s.rebuys,
        holeCards: revealCards ? s.holeCards : null,
        hasHoleCards: !s.out && !s.folded && s.holeCards.length === 2,
        folded: s.folded,
        allIn: s.allIn,
        out: s.out,
        streetBet: s.streetBet,
        totalBet: s.totalBet,
        isDealer: state.dealerId === pid,
        isSmallBlind: state.smallBlindId === pid,
        isBigBlind: state.bigBlindId === pid,
        isTurn: state.currentTurnId === pid,
        lastActionLabel: s.lastActionLabel,
        handsWon: s.handsWon,
        showdownHandName: showContenders && sd ? sd.handName : null,
        wonAmount: sd?.wonAmount ?? 0,
      });
    }

    const isMyTurn =
      isBettingStreet(state.street) &&
      mySeat !== null &&
      state.currentTurnId === mySeat.playerId &&
      !mySeat.folded &&
      !mySeat.allIn &&
      !mySeat.out;

    const toCall = mySeat ? Math.max(0, state.currentBet - mySeat.streetBet) : 0;
    const maxRaiseTo = mySeat ? mySeat.streetBet + mySeat.chips : 0;
    const rawMinRaiseTo =
      state.currentBet === 0
        ? state.config.bigBlind
        : state.currentBet + state.minRaiseIncrement;
    const minRaiseTo = mySeat ? Math.min(rawMinRaiseTo, maxRaiseTo) : rawMinRaiseTo;

    const canCheck = isMyTurn && toCall === 0;
    const canCall = isMyTurn && toCall > 0 && mySeat !== null && mySeat.chips > 0;
    const canRaise = isMyTurn && mySeat !== null && mySeat.chips > toCall;
    const canRebuy =
      mySeat !== null &&
      mySeat.chips <= 0 &&
      state.street !== 'lobby' &&
      state.street !== 'finished' &&
      (!isBettingStreet(state.street) || mySeat.out || mySeat.folded);

    const handPreview =
      mySeat && !mySeat.out && mySeat.holeCards.length === 2
        ? buildHandHint(mySeat.holeCards, state.communityCards)
        : { hint: null, bestCardIds: [] };

    return {
      street: state.street,
      handNumber: state.handNumber,
      config: { ...state.config },
      isSeated: mySeat !== null,
      communityCards: state.communityCards,
      pot: state.pot,
      currentBet: state.currentBet,
      minRaiseTo,
      maxRaiseTo,
      toCall,
      dealerId: state.dealerId,
      smallBlindId: state.smallBlindId,
      bigBlindId: state.bigBlindId,
      currentTurnId: state.currentTurnId,
      turnEndsAtMs: state.turnEndsAtMs,
      nextHandAutoAtMs: state.nextHandAutoAtMs,
      seats,
      sidePots: state.sidePots,
      potAwards: state.potAwards,
      wonByFold: state.wonByFold,
      winnerId: state.winnerId,
      myHandHint: handPreview.hint,
      myBestCardIds: handPreview.bestCardIds,
      canAct: isMyTurn,
      canCheck,
      canCall,
      canRaise,
      canRebuy,
      canNextHand: state.street === 'showdown',
      lastAction: state.lastAction,
    };
  },
};
