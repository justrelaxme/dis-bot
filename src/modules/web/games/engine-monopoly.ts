import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type MonopolyPhase = 'lobby' | 'playing' | 'finished';
export type MonopolyTurnStage = 'pre_roll' | 'await_buy' | 'auction' | 'debt' | 'post_roll';
export type MonopolyTileType =
  | 'start'
  | 'street'
  | 'station'
  | 'chance'
  | 'chest'
  | 'tax'
  | 'jail'
  | 'free_parking'
  | 'go_to_jail';

export type MonopolyColorGroup =
  | 'brown'
  | 'cyan'
  | 'pink'
  | 'orange'
  | 'red'
  | 'green'
  | 'royal';

export interface MonopolyTileDef {
  index: number;
  row: number;
  col: number;
  type: MonopolyTileType;
  name: string;
  shortName: string;
  emoji: string;
  group: MonopolyColorGroup | null;
  groupColor: string | null;
  price: number;
  houseCost: number;
  /** Аренда: [базовая, 1 дом, 2 дома, 3 дома, 4 дома, отель] */
  rents: readonly [number, number, number, number, number, number];
  taxAmount: number;
}

export interface MonopolyCardDef {
  id: string;
  deck: 'chance' | 'chest';
  title: string;
  text: string;
  emoji: string;
  kind:
    | 'gain'
    | 'pay_pot'
    | 'move_to'
    | 'move_rel'
    | 'go_jail'
    | 'jail_card'
    | 'repairs'
    | 'collect_all'
    | 'pay_all';
  amount?: number;
  targetIndex?: number;
  houseFee?: number;
  hotelFee?: number;
}

export interface MonopolyConfig {
  startingCash: 1200 | 1500 | 2000;
  maxTurns: 0 | 40 | 60;
  freeParkingJackpot: boolean;
}

export interface MonopolyPlayerState {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  position: number;
  cash: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  bankrupt: boolean;
  eliminatedOrder: number | null;
}

export interface MonopolyPropertyState {
  ownerId: string | null;
  houses: number; // 0..4 houses, 5 = hotel
  mortgaged: boolean;
}

export interface MonopolyAuctionState {
  tileIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  passedIds: string[];
  endsAtMs: number;
}

export interface MonopolyDebtState {
  debtorId: string;
  creditorId: string | null; // null = bank / Free Parking pot, 'all_others' = split across active opponents
  amount: number;
  reason: string;
  resumeRollAgain: boolean;
  pendingJailRollSum?: number;
}

export interface MonopolyEventEntry {
  id: number;
  text: string;
  kind: 'info' | 'good' | 'bad' | 'card' | 'auction';
  ts: number;
}

export interface MonopolyLastCard {
  deck: 'chance' | 'chest';
  title: string;
  text: string;
  emoji: string;
  playerName: string;
  ts: number;
}

export interface MonopolyState {
  phase: MonopolyPhase;
  config: MonopolyConfig;
  playerOrder: string[];
  players: Record<string, MonopolyPlayerState>;
  properties: Record<number, MonopolyPropertyState>;
  currentTurnId: string | null;
  turnStage: MonopolyTurnStage;
  turnNumber: number;
  turnEndsAtMs: number | null;
  doublesStreak: number;
  canRollAgain: boolean;
  lastDice: [number, number] | null;
  lastDiceTs: number;
  pendingTileIndex: number | null;
  auction: MonopolyAuctionState | null;
  debt: MonopolyDebtState | null;
  freeParkingPot: number;
  chanceDeck: string[];
  chestDeck: string[];
  lastCard: MonopolyLastCard | null;
  events: MonopolyEventEntry[];
  eventSeq: number;
  bankruptCount: number;
  winnerId: string | null;
}

export interface MonopolyPlayerPublic extends MonopolyPlayerState {
  netWorth: number;
  propertyCount: number;
  isTurn: boolean;
  ownedGroups: MonopolyColorGroup[];
}

export interface MonopolyTilePublic extends MonopolyTileDef {
  ownerId: string | null;
  houses: number;
  mortgaged: boolean;
  currentRent: number;
  canBuild: boolean;
  canSellHouse: boolean;
  canMortgage: boolean;
  canUnmortgage: boolean;
  mortgageValue: number;
  unmortgageCost: number;
}

export interface MonopolySanitizedState {
  phase: MonopolyPhase;
  config: MonopolyConfig;
  isParticipant: boolean;
  turnNumber: number;
  turnStage: MonopolyTurnStage;
  currentTurnId: string | null;
  turnEndsAtMs: number | null;
  doublesStreak: number;
  canRollAgain: boolean;
  lastDice: [number, number] | null;
  lastDiceTs: number;
  pendingTileIndex: number | null;
  auction: MonopolyAuctionState | null;
  debt: MonopolyDebtState | null;
  freeParkingPot: number;
  lastCard: MonopolyLastCard | null;
  events: MonopolyEventEntry[];
  winnerId: string | null;
  board: MonopolyTilePublic[];
  playersState: MonopolyPlayerPublic[];
  isMyTurn: boolean;
  canRoll: boolean;
  canBuy: boolean;
  canDecline: boolean;
  canEndTurn: boolean;
  canPayJail: boolean;
  canUseJailCard: boolean;
  canPayDebt: boolean;
  canBidAuction: boolean;
  canPassAuction: boolean;
  minAuctionBid: number;
}

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;
const BOARD_SIZE = 24;
const START_PASS_BONUS = 200;
const START_EXACT_BONUS = 100;
const JAIL_INDEX = 6;
const JAIL_FINE = 50;
const TURN_TIMEOUT_MS = 45_000;
const AUCTION_INITIAL_MS = 15_000;
const AUCTION_EXTEND_MS = 8_000;
const FREE_PARKING_SEED = 100;
const MAX_EVENTS = 14;
const CREDITOR_ALL_OTHERS = 'all_others';

export const MONOPOLY_GROUP_COLORS: Record<MonopolyColorGroup, string> = {
  brown: '#b45309',
  cyan: '#06b6d4',
  pink: '#ec4899',
  orange: '#f97316',
  red: '#ef4444',
  green: '#22c55e',
  royal: '#6366f1',
};

const ZERO_RENTS: readonly [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];

/** 24 клетки по периметру сетки 7×7 (по часовой стрелке от правого нижнего угла СТАРТ). */
export const MONOPOLY_BOARD: readonly MonopolyTileDef[] = [
  // Нижний ряд (справа налево, row 7)
  {
    index: 0,
    row: 7,
    col: 7,
    type: 'start',
    name: 'СТАРТ',
    shortName: 'СТАРТ',
    emoji: '🏁',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 1,
    row: 7,
    col: 6,
    type: 'street',
    name: 'Переулок Нубов',
    shortName: 'Пер. Нубов',
    emoji: '🐣',
    group: 'brown',
    groupColor: MONOPOLY_GROUP_COLORS.brown,
    price: 60,
    houseCost: 50,
    rents: [8, 30, 80, 160, 260, 400],
    taxAmount: 0,
  },
  {
    index: 2,
    row: 7,
    col: 5,
    type: 'chest',
    name: 'Казна сервера',
    shortName: 'Казна',
    emoji: '🎁',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 3,
    row: 7,
    col: 4,
    type: 'street',
    name: 'Улица Багов',
    shortName: 'Ул. Багов',
    emoji: '🐛',
    group: 'brown',
    groupColor: MONOPOLY_GROUP_COLORS.brown,
    price: 80,
    houseCost: 50,
    rents: [10, 40, 100, 190, 300, 450],
    taxAmount: 0,
  },
  {
    index: 4,
    row: 7,
    col: 3,
    type: 'tax',
    name: 'Налог на донат',
    shortName: 'Налог -100₽',
    emoji: '💸',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 100,
  },
  {
    index: 5,
    row: 7,
    col: 2,
    type: 'street',
    name: 'Проспект Мемов',
    shortName: 'Пр. Мемов',
    emoji: '😂',
    group: 'cyan',
    groupColor: MONOPOLY_GROUP_COLORS.cyan,
    price: 100,
    houseCost: 60,
    rents: [12, 50, 130, 240, 360, 520],
    taxAmount: 0,
  },
  // Левый столбец (снизу вверх, col 1)
  {
    index: 6,
    row: 7,
    col: 1,
    type: 'jail',
    name: 'ТЮРЬМА / В ГОСТЯХ',
    shortName: 'ТЮРЬМА',
    emoji: '⛓️',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 7,
    row: 6,
    col: 1,
    type: 'street',
    name: 'Аллея Тиктоков',
    shortName: 'Тиктоки',
    emoji: '🎵',
    group: 'cyan',
    groupColor: MONOPOLY_GROUP_COLORS.cyan,
    price: 120,
    houseCost: 60,
    rents: [14, 60, 150, 270, 400, 560],
    taxAmount: 0,
  },
  {
    index: 8,
    row: 5,
    col: 1,
    type: 'station',
    name: 'Портал Discord',
    shortName: 'Discord',
    emoji: '🌀',
    group: null,
    groupColor: '#38bdf8',
    price: 150,
    houseCost: 0,
    rents: [50, 120, 120, 120, 120, 120],
    taxAmount: 0,
  },
  {
    index: 9,
    row: 4,
    col: 1,
    type: 'street',
    name: 'Бульвар Аниме',
    shortName: 'Аниме',
    emoji: '🌸',
    group: 'pink',
    groupColor: MONOPOLY_GROUP_COLORS.pink,
    price: 140,
    houseCost: 80,
    rents: [16, 70, 175, 310, 460, 640],
    taxAmount: 0,
  },
  {
    index: 10,
    row: 3,
    col: 1,
    type: 'chance',
    name: 'Шанс',
    shortName: 'Шанс',
    emoji: '❓',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 11,
    row: 2,
    col: 1,
    type: 'street',
    name: 'Улица Косплея',
    shortName: 'Косплей',
    emoji: '🎭',
    group: 'pink',
    groupColor: MONOPOLY_GROUP_COLORS.pink,
    price: 160,
    houseCost: 80,
    rents: [18, 80, 195, 350, 500, 700],
    taxAmount: 0,
  },
  // Верхний ряд (слева направо, row 1)
  {
    index: 12,
    row: 1,
    col: 1,
    type: 'free_parking',
    name: 'БЕСПЛАТНАЯ ПАРКОВКА',
    shortName: 'ПАРКОВКА',
    emoji: '🅿️',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 13,
    row: 1,
    col: 2,
    type: 'street',
    name: 'Набережная Тейвата',
    shortName: 'Тейват',
    emoji: '✨',
    group: 'orange',
    groupColor: MONOPOLY_GROUP_COLORS.orange,
    price: 180,
    houseCost: 100,
    rents: [20, 90, 220, 390, 560, 760],
    taxAmount: 0,
  },
  {
    index: 14,
    row: 1,
    col: 3,
    type: 'street',
    name: 'Площадь Гачи',
    shortName: 'Пл. Гачи',
    emoji: '🎰',
    group: 'orange',
    groupColor: MONOPOLY_GROUP_COLORS.orange,
    price: 200,
    houseCost: 100,
    rents: [22, 100, 245, 430, 600, 820],
    taxAmount: 0,
  },
  {
    index: 15,
    row: 1,
    col: 4,
    type: 'chance',
    name: 'Шанс',
    shortName: 'Шанс',
    emoji: '❓',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 16,
    row: 1,
    col: 5,
    type: 'street',
    name: 'Квартал Мида',
    shortName: 'Кв. Мида',
    emoji: '⚔️',
    group: 'red',
    groupColor: MONOPOLY_GROUP_COLORS.red,
    price: 220,
    houseCost: 120,
    rents: [26, 115, 280, 480, 680, 900],
    taxAmount: 0,
  },
  {
    index: 17,
    row: 1,
    col: 6,
    type: 'street',
    name: 'Башня Рошана',
    shortName: 'Рошан',
    emoji: '🐉',
    group: 'red',
    groupColor: MONOPOLY_GROUP_COLORS.red,
    price: 240,
    houseCost: 120,
    rents: [28, 130, 310, 520, 720, 960],
    taxAmount: 0,
  },
  // Правый столбец (сверху вниз, col 7)
  {
    index: 18,
    row: 1,
    col: 7,
    type: 'go_to_jail',
    name: 'В ТЮРЬМУ!',
    shortName: 'В ТЮРЬМУ',
    emoji: '🚓',
    group: null,
    groupColor: null,
    price: 0,
    houseCost: 0,
    rents: ZERO_RENTS,
    taxAmount: 0,
  },
  {
    index: 19,
    row: 2,
    col: 7,
    type: 'street',
    name: 'Стример-Сити',
    shortName: 'Стримеры',
    emoji: '📹',
    group: 'green',
    groupColor: MONOPOLY_GROUP_COLORS.green,
    price: 280,
    houseCost: 150,
    rents: [32, 150, 360, 600, 820, 1080],
    taxAmount: 0,
  },
  {
    index: 20,
    row: 3,
    col: 7,
    type: 'station',
    name: 'Портал Steam',
    shortName: 'Steam',
    emoji: '🚂',
    group: null,
    groupColor: '#38bdf8',
    price: 150,
    houseCost: 0,
    rents: [50, 120, 120, 120, 120, 120],
    taxAmount: 0,
  },
  {
    index: 21,
    row: 4,
    col: 7,
    type: 'street',
    name: 'Твич-Плаза',
    shortName: 'Твич',
    emoji: '🟣',
    group: 'green',
    groupColor: MONOPOLY_GROUP_COLORS.green,
    price: 300,
    houseCost: 150,
    rents: [36, 170, 400, 660, 880, 1150],
    taxAmount: 0,
  },
  {
    index: 22,
    row: 5,
    col: 7,
    type: 'street',
    name: 'Гейб-Авеню',
    shortName: 'Гейб-Ав.',
    emoji: '👑',
    group: 'royal',
    groupColor: MONOPOLY_GROUP_COLORS.royal,
    price: 360,
    houseCost: 180,
    rents: [45, 200, 480, 780, 1040, 1350],
    taxAmount: 0,
  },
  {
    index: 23,
    row: 6,
    col: 7,
    type: 'street',
    name: 'Цифровой Кремль',
    shortName: 'Кремль',
    emoji: '🏰',
    group: 'royal',
    groupColor: MONOPOLY_GROUP_COLORS.royal,
    price: 400,
    houseCost: 180,
    rents: [55, 230, 540, 880, 1160, 1500],
    taxAmount: 0,
  },
];

const CHANCE_AND_CHEST_CARDS: readonly MonopolyCardDef[] = [
  // 8 Шанс
  {
    id: 'ch_start',
    deck: 'chance',
    title: 'Стрик на Твиче!',
    text: 'Перелетай сразу на СТАРТ и забери +200₽!',
    emoji: '🚀',
    kind: 'move_to',
    targetIndex: 0,
  },
  {
    id: 'ch_steam_cashback',
    deck: 'chance',
    title: 'Распродажа Steam',
    text: 'Ты удачно продал редкие скины! Получи +150₽.',
    emoji: '🎮',
    kind: 'gain',
    amount: 150,
  },
  {
    id: 'ch_ban_jail',
    deck: 'chance',
    title: 'Бан за токсичность!',
    text: 'Модератор отправил тебя прямо в Тюрьму (без бонуса за СТАРТ).',
    emoji: '🚓',
    kind: 'go_jail',
  },
  {
    id: 'ch_vip_jail_free',
    deck: 'chance',
    title: 'VIP-Админка',
    text: 'Карта бесплатного выхода из Тюрьмы! Сохраняется до использования.',
    emoji: '🔑',
    kind: 'jail_card',
  },
  {
    id: 'ch_repairs',
    deck: 'chance',
    title: 'Ремонт серверов',
    text: 'Оплати по 25₽ за каждый свой дом и 80₽ за каждый отель.',
    emoji: '🏗️',
    kind: 'repairs',
    houseFee: 25,
    hotelFee: 80,
  },
  {
    id: 'ch_kremlin',
    deck: 'chance',
    title: 'Телепорт в элиту!',
    text: 'Отправляйся прямо на «Цифровой Кремль»!',
    emoji: '⚡',
    kind: 'move_to',
    targetIndex: 23,
  },
  {
    id: 'ch_rollback',
    deck: 'chance',
    title: 'Откат патча!',
    text: 'Сервер откатил прогресс — сделай 3 шага назад.',
    emoji: '⏪',
    kind: 'move_rel',
    amount: -3,
  },
  {
    id: 'ch_voice_bet',
    deck: 'chance',
    title: 'Проиграл спор в войсе',
    text: 'Скинься по 30₽ каждому активному игроку за столом.',
    emoji: '💸',
    kind: 'pay_all',
    amount: 30,
  },
  // 8 Казна
  {
    id: 'cs_birthday',
    deck: 'chest',
    title: 'День рождения!',
    text: 'Каждый активный игрок дарит тебе по 50₽!',
    emoji: '🎂',
    kind: 'collect_all',
    amount: 50,
  },
  {
    id: 'cs_whale',
    deck: 'chest',
    title: 'Донат от кита!',
    text: 'Щедрый зритель прислал +200₽ из казны.',
    emoji: '💎',
    kind: 'gain',
    amount: 200,
  },
  {
    id: 'cs_gpu',
    deck: 'chest',
    title: 'Апгрейд видеокарты',
    text: 'Заплати 100₽ за новую RTX (идут в банк парковки).',
    emoji: '🖥️',
    kind: 'pay_pot',
    amount: 100,
  },
  {
    id: 'cs_crypto',
    deck: 'chest',
    title: 'Мемкоин туземун!',
    text: 'Удачный памп принёс тебе +120₽ дивидендов.',
    emoji: '📈',
    kind: 'gain',
    amount: 120,
  },
  {
    id: 'cs_ping',
    deck: 'chest',
    title: 'Штраф за пинг 999мс',
    text: 'Заплати 75₽ провайдеру (идут в банк парковки).',
    emoji: '📶',
    kind: 'pay_pot',
    amount: 75,
  },
  {
    id: 'cs_lootbox',
    deck: 'chest',
    title: 'Золотой лутбокс',
    text: 'Внутри нашлось +80₽ кэшем!',
    emoji: '🎁',
    kind: 'gain',
    amount: 80,
  },
  {
    id: 'cs_lawyer',
    deck: 'chest',
    title: 'Адвокат-бот',
    text: 'Карта бесплатного выхода из Тюрьмы! Сохраняется у тебя.',
    emoji: '🛡️',
    kind: 'jail_card',
  },
  {
    id: 'cs_portal',
    deck: 'chest',
    title: 'Такси до Discord',
    text: 'Перелетай на «Портал Discord» (если пройдёшь СТАРТ — +200₽).',
    emoji: '🚕',
    kind: 'move_to',
    targetIndex: 8,
  },
];

const CARDS_BY_ID = new Map(CHANCE_AND_CHEST_CARDS.map((c) => [c.id, c]));
const GROUP_TILES = new Map<MonopolyColorGroup, number[]>();
for (const tile of MONOPOLY_BOARD) {
  if (tile.group) {
    const arr = GROUP_TILES.get(tile.group) ?? [];
    arr.push(tile.index);
    GROUP_TILES.set(tile.group, arr);
  }
}
const STATION_INDICES = MONOPOLY_BOARD.filter((t) => t.type === 'station').map((t) => t.index);

function pushEvent(
  state: MonopolyState,
  text: string,
  kind: MonopolyEventEntry['kind'],
  nowMs: number,
  pushSystemChat?: (text: string, chatKind?: PartyChatMsg['kind']) => void,
  chatKind?: PartyChatMsg['kind'],
): void {
  state.eventSeq += 1;
  state.events.push({ id: state.eventSeq, text, kind, ts: nowMs });
  if (state.events.length > MAX_EVENTS) {
    state.events.splice(0, state.events.length - MAX_EVENTS);
  }
  if (pushSystemChat) {
    pushSystemChat(text, chatKind ?? 'system');
  }
}

function getTile(index: number): MonopolyTileDef {
  return MONOPOLY_BOARD[((index % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE]!;
}

function getProp(state: MonopolyState, index: number): MonopolyPropertyState {
  let prop = state.properties[index];
  if (!prop) {
    prop = { ownerId: null, houses: 0, mortgaged: false };
    state.properties[index] = prop;
  }
  return prop;
}

function ownsFullGroup(
  state: MonopolyState,
  playerId: string,
  group: MonopolyColorGroup,
): boolean {
  const indices = GROUP_TILES.get(group);
  if (!indices || indices.length === 0) return false;
  return indices.every((idx) => state.properties[idx]?.ownerId === playerId);
}

function groupHasAnyMortgaged(state: MonopolyState, group: MonopolyColorGroup): boolean {
  const indices = GROUP_TILES.get(group) ?? [];
  return indices.some((idx) => state.properties[idx]?.mortgaged === true);
}

function groupHasAnyHouses(state: MonopolyState, group: MonopolyColorGroup): boolean {
  const indices = GROUP_TILES.get(group) ?? [];
  return indices.some((idx) => (state.properties[idx]?.houses ?? 0) > 0);
}

function computeCurrentRent(state: MonopolyState, tileIndex: number): number {
  const tile = getTile(tileIndex);
  const prop = state.properties[tileIndex];
  if (!prop || !prop.ownerId || prop.mortgaged) return 0;

  if (tile.type === 'station') {
    let ownedStations = 0;
    for (const sIdx of STATION_INDICES) {
      if (state.properties[sIdx]?.ownerId === prop.ownerId && !state.properties[sIdx]?.mortgaged) {
        ownedStations += 1;
      }
    }
    return ownedStations >= 2 ? tile.rents[1] : tile.rents[0];
  }

  if (tile.type === 'street') {
    if (prop.houses > 0) {
      return tile.rents[Math.min(5, prop.houses)]!;
    }
    const base = tile.rents[0];
    if (tile.group && ownsFullGroup(state, prop.ownerId, tile.group)) {
      return base * 2;
    }
    return base;
  }

  return 0;
}

function mortgageValue(tile: MonopolyTileDef): number {
  return Math.floor(tile.price / 2);
}

function unmortgageCost(tile: MonopolyTileDef): number {
  return Math.ceil((tile.price * 0.55) / 5) * 5;
}

function computeNetWorth(state: MonopolyState, playerId: string): number {
  const p = state.players[playerId];
  if (!p) return 0;
  let total = p.cash;
  for (const tile of MONOPOLY_BOARD) {
    const prop = state.properties[tile.index];
    if (!prop || prop.ownerId !== playerId) continue;
    total += prop.mortgaged ? mortgageValue(tile) : tile.price;
    total += prop.houses * tile.houseCost;
  }
  return total;
}

function computeLiquidationCapacity(state: MonopolyState, playerId: string): number {
  const p = state.players[playerId];
  if (!p) return 0;
  let extra = 0;
  for (const tile of MONOPOLY_BOARD) {
    const prop = state.properties[tile.index];
    if (!prop || prop.ownerId !== playerId) continue;
    if (prop.houses > 0) {
      extra += prop.houses * Math.floor(tile.houseCost / 2);
    }
    if (!prop.mortgaged) {
      extra += mortgageValue(tile);
    }
  }
  return p.cash + extra;
}

function canBuildOnTile(state: MonopolyState, playerId: string, tileIndex: number): boolean {
  const p = state.players[playerId];
  if (!p || p.bankrupt) return false;
  const tile = getTile(tileIndex);
  if (tile.type !== 'street' || !tile.group) return false;
  const prop = state.properties[tileIndex];
  if (!prop || prop.ownerId !== playerId || prop.mortgaged) return false;
  if (prop.houses >= 5) return false;
  if (!ownsFullGroup(state, playerId, tile.group)) return false;
  if (groupHasAnyMortgaged(state, tile.group)) return false;
  if (p.cash < tile.houseCost) return false;
  // Even building rule across color group
  const peers = GROUP_TILES.get(tile.group) ?? [];
  const minHouses = Math.min(...peers.map((i) => state.properties[i]?.houses ?? 0));
  return prop.houses <= minHouses;
}

function canSellHouseOnTile(state: MonopolyState, playerId: string, tileIndex: number): boolean {
  const tile = getTile(tileIndex);
  if (tile.type !== 'street' || !tile.group) return false;
  const prop = state.properties[tileIndex];
  if (!prop || prop.ownerId !== playerId || prop.houses <= 0) return false;
  const peers = GROUP_TILES.get(tile.group) ?? [];
  const maxHouses = Math.max(...peers.map((i) => state.properties[i]?.houses ?? 0));
  return prop.houses >= maxHouses;
}

function canMortgageTile(state: MonopolyState, playerId: string, tileIndex: number): boolean {
  const tile = getTile(tileIndex);
  if (tile.type !== 'street' && tile.type !== 'station') return false;
  const prop = state.properties[tileIndex];
  if (!prop || prop.ownerId !== playerId || prop.mortgaged) return false;
  if (tile.group && groupHasAnyHouses(state, tile.group)) return false;
  return true;
}

function canUnmortgageTile(state: MonopolyState, playerId: string, tileIndex: number): boolean {
  const p = state.players[playerId];
  if (!p || p.bankrupt) return false;
  const tile = getTile(tileIndex);
  if (tile.type !== 'street' && tile.type !== 'station') return false;
  const prop = state.properties[tileIndex];
  if (!prop || prop.ownerId !== playerId || !prop.mortgaged) return false;
  return p.cash >= unmortgageCost(tile);
}

function getActivePlayers(state: MonopolyState): MonopolyPlayerState[] {
  return state.playerOrder
    .map((pid) => state.players[pid])
    .filter((p): p is MonopolyPlayerState => p !== undefined && !p.bankrupt);
}

function syncRoster(state: MonopolyState, players: readonly PartyPlayer[]): void {
  const byId = new Map(players.map((p) => [p.playerId, p]));
  for (const pid of state.playerOrder) {
    const p = byId.get(pid);
    const mp = state.players[pid];
    if (p && mp) {
      mp.name = p.name;
      mp.avatar = p.avatar;
      mp.color = p.color;
    }
  }

  if (state.phase === 'lobby') {
    const nextOrder: string[] = [];
    const nextPlayers: Record<string, MonopolyPlayerState> = {};
    for (const p of players.slice(0, MAX_PLAYERS)) {
      nextOrder.push(p.playerId);
      nextPlayers[p.playerId] = {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        position: 0,
        cash: state.config.startingCash,
        inJail: false,
        jailTurns: 0,
        jailFreeCards: 0,
        bankrupt: false,
        eliminatedOrder: null,
      };
    }
    state.playerOrder = nextOrder;
    state.players = nextPlayers;
  }
}

function finishGame(
  state: MonopolyState,
  reason: string,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'finished';
  state.currentTurnId = null;
  state.turnEndsAtMs = null;
  state.auction = null;
  state.debt = null;
  state.pendingTileIndex = null;

  const ranked = state.playerOrder
    .map((pid) => state.players[pid])
    .filter((p): p is MonopolyPlayerState => p !== undefined)
    .sort((a, b) => {
      if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
      return computeNetWorth(state, b.playerId) - computeNetWorth(state, a.playerId);
    });

  const winner = ranked[0] ?? null;
  state.winnerId = winner?.playerId ?? null;
  const msg = winner
    ? `🏆 ${reason} Победитель — ${winner.name} (капитал ${computeNetWorth(state, winner.playerId)}₽)!`
    : `🏆 ${reason}`;
  pushEvent(state, msg, 'good', nowMs, pushSystemChat, 'guess_ok');
}

function checkGameEnd(
  state: MonopolyState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): boolean {
  const active = getActivePlayers(state);
  if (active.length <= 1) {
    finishGame(state, 'Остался последний магнат!', nowMs, pushSystemChat);
    return true;
  }
  if (state.config.maxTurns > 0 && state.turnNumber > state.config.maxTurns) {
    finishGame(state, `Лимит ${state.config.maxTurns} ходов исчерпан!`, nowMs, pushSystemChat);
    return true;
  }
  return false;
}

function advanceToNextPlayer(
  state: MonopolyState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.doublesStreak = 0;
  state.canRollAgain = false;
  state.pendingTileIndex = null;
  state.auction = null;
  state.debt = null;

  const len = state.playerOrder.length;
  const curIdx = state.currentTurnId ? state.playerOrder.indexOf(state.currentTurnId) : -1;
  let nextId: string | null = null;
  for (let step = 1; step <= len; step++) {
    const pid = state.playerOrder[(curIdx + step + len) % len]!;
    const p = state.players[pid];
    if (p && !p.bankrupt) {
      nextId = pid;
      break;
    }
  }

  state.turnNumber += 1;
  if (checkGameEnd(state, nowMs, pushSystemChat)) return;

  state.currentTurnId = nextId;
  state.turnStage = 'pre_roll';
  state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
}

function distributePayment(
  state: MonopolyState,
  debtorId: string,
  creditorId: string | null,
  amount: number,
): void {
  if (amount <= 0) return;
  if (creditorId === CREDITOR_ALL_OTHERS) {
    const others = getActivePlayers(state).filter((o) => o.playerId !== debtorId);
    if (others.length > 0) {
      const baseShare = Math.floor(amount / others.length);
      let remainder = amount - baseShare * others.length;
      for (const other of others) {
        const extra = remainder > 0 ? 1 : 0;
        if (remainder > 0) remainder -= 1;
        other.cash += baseShare + extra;
      }
      return;
    }
  }
  if (
    creditorId &&
    creditorId !== CREDITOR_ALL_OTHERS &&
    state.players[creditorId] &&
    !state.players[creditorId]!.bankrupt
  ) {
    state.players[creditorId]!.cash += amount;
  } else if (state.config.freeParkingJackpot) {
    state.freeParkingPot += amount;
  }
}

function executeBankruptcy(
  state: MonopolyState,
  debtorId: string,
  creditorId: string | null,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const debtor = state.players[debtorId];
  if (!debtor || debtor.bankrupt) return;

  const salvagedCash = Math.max(0, debtor.cash);
  debtor.cash = 0;
  debtor.bankrupt = true;
  state.bankruptCount += 1;
  debtor.eliminatedOrder = state.bankruptCount;
  debtor.inJail = false;
  debtor.jailFreeCards = 0;

  distributePayment(state, debtorId, creditorId, salvagedCash);

  // Free all properties back to the market so the game stays lively!
  for (const tile of MONOPOLY_BOARD) {
    const prop = state.properties[tile.index];
    if (prop && prop.ownerId === debtorId) {
      prop.ownerId = null;
      prop.houses = 0;
      prop.mortgaged = false;
    }
  }

  state.debt = null;
  state.canRollAgain = false;

  const msg = `💀 ${debtor.name} обанкротился! Все его улицы снова свободны на рынке.`;
  pushEvent(state, msg, 'bad', nowMs, pushSystemChat, 'system');

  if (checkGameEnd(state, nowMs, pushSystemChat)) return;

  if (state.currentTurnId === debtorId) {
    advanceToNextPlayer(state, nowMs, pushSystemChat);
  }
}

function chargePlayer(
  state: MonopolyState,
  debtorId: string,
  creditorId: string | null,
  amount: number,
  reason: string,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): 'paid' | 'debt' | 'bankrupt' {
  const debtor = state.players[debtorId];
  if (!debtor || debtor.bankrupt || amount <= 0) return 'paid';

  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    distributePayment(state, debtorId, creditorId, amount);
    return 'paid';
  }

  const maxLiquid = computeLiquidationCapacity(state, debtorId);
  if (maxLiquid < amount) {
    executeBankruptcy(state, debtorId, creditorId, nowMs, pushSystemChat);
    return 'bankrupt';
  }

  // Player can survive by selling houses / mortgaging properties
  if (state.currentTurnId === debtorId) {
    state.debt = {
      debtorId,
      creditorId,
      amount,
      reason,
      resumeRollAgain: state.canRollAgain,
    };
    state.turnStage = 'debt';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(
      state,
      `⚠️ ${debtor.name} должен ${amount}₽ (${reason})! Заложи улицы или продай дома.`,
      'bad',
      nowMs,
      pushSystemChat,
    );
    return 'debt';
  }

  // Non-current player owes small card fee (e.g. Birthday): deduct what they have or auto-pay up to cash
  const paid = Math.max(0, debtor.cash);
  debtor.cash = 0;
  distributePayment(state, debtorId, creditorId, paid);
  return 'paid';
}

function drawCard(state: MonopolyState, deck: 'chance' | 'chest'): MonopolyCardDef {
  const list = deck === 'chance' ? state.chanceDeck : state.chestDeck;
  if (list.length === 0) {
    const fresh = shuffleArray(
      CHANCE_AND_CHEST_CARDS.filter((c) => c.deck === deck).map((c) => c.id),
    );
    if (deck === 'chance') {
      state.chanceDeck = fresh;
    } else {
      state.chestDeck = fresh;
    }
  }
  const activeList = deck === 'chance' ? state.chanceDeck : state.chestDeck;
  const id = activeList.shift()!;
  return CARDS_BY_ID.get(id)!;
}

function sendPlayerToJail(
  state: MonopolyState,
  player: MonopolyPlayerState,
  reason: string,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  player.position = JAIL_INDEX;
  player.inJail = true;
  player.jailTurns = 0;
  state.doublesStreak = 0;
  state.canRollAgain = false;
  state.turnStage = 'post_roll';
  state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
  pushEvent(state, `⛓️ ${player.name} отправлен в Тюрьму! (${reason})`, 'bad', nowMs, pushSystemChat);
}

function resolveLanding(
  state: MonopolyState,
  player: MonopolyPlayerState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
  depth = 0,
): void {
  const tile = getTile(player.position);

  if (tile.type === 'start') {
    player.cash += START_EXACT_BONUS;
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(
      state,
      `🏁 ${player.name} попал точно на СТАРТ! Дополнительный бонус +${START_EXACT_BONUS}₽!`,
      'good',
      nowMs,
      pushSystemChat,
    );
    return;
  }

  if (tile.type === 'jail') {
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(state, `👀 ${player.name} заглянул в Тюрьму просто в гости.`, 'info', nowMs);
    return;
  }

  if (tile.type === 'go_to_jail') {
    sendPlayerToJail(state, player, 'клетка «В Тюрьму!»', nowMs, pushSystemChat);
    return;
  }

  if (tile.type === 'free_parking') {
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    if (state.config.freeParkingJackpot && state.freeParkingPot > 0) {
      const pot = state.freeParkingPot;
      player.cash += pot;
      state.freeParkingPot = FREE_PARKING_SEED;
      pushEvent(
        state,
        `🅿️ ДЖЕКПОТ! ${player.name} сорвал банк парковки +${pot}₽!`,
        'good',
        nowMs,
        pushSystemChat,
        'guess_ok',
      );
    } else {
      pushEvent(state, `🅿️ ${player.name} отдыхает на Бесплатной парковке.`, 'info', nowMs);
    }
    return;
  }

  if (tile.type === 'tax') {
    const res = chargePlayer(
      state,
      player.playerId,
      null,
      tile.taxAmount,
      tile.name,
      nowMs,
      pushSystemChat,
    );
    if (res === 'paid') {
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      pushEvent(
        state,
        `💸 ${player.name} заплатил ${tile.name} (${tile.taxAmount}₽ → в банк парковки).`,
        'bad',
        nowMs,
        pushSystemChat,
      );
    }
    return;
  }

  if (tile.type === 'chance' || tile.type === 'chest') {
    const card = drawCard(state, tile.type);
    state.lastCard = {
      deck: card.deck,
      title: card.title,
      text: card.text,
      emoji: card.emoji,
      playerName: player.name,
      ts: nowMs,
    };
    const deckLabel = card.deck === 'chance' ? 'Шанс' : 'Казна';
    pushEvent(
      state,
      `${card.emoji} ${deckLabel} (${player.name}): «${card.title}» — ${card.text}`,
      'card',
      nowMs,
      pushSystemChat,
    );

    if (card.kind === 'gain') {
      player.cash += card.amount ?? 0;
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      return;
    }

    if (card.kind === 'jail_card') {
      player.jailFreeCards += 1;
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      return;
    }

    if (card.kind === 'go_jail') {
      sendPlayerToJail(state, player, card.title, nowMs, pushSystemChat);
      return;
    }

    if (card.kind === 'pay_pot') {
      const res = chargePlayer(
        state,
        player.playerId,
        null,
        card.amount ?? 0,
        card.title,
        nowMs,
        pushSystemChat,
      );
      if (res === 'paid') {
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      }
      return;
    }

    if (card.kind === 'repairs') {
      let houses = 0;
      let hotels = 0;
      for (const t of MONOPOLY_BOARD) {
        const pr = state.properties[t.index];
        if (pr && pr.ownerId === player.playerId) {
          if (pr.houses === 5) hotels += 1;
          else houses += pr.houses;
        }
      }
      const totalFee = houses * (card.houseFee ?? 25) + hotels * (card.hotelFee ?? 80);
      if (totalFee === 0) {
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
        return;
      }
      const res = chargePlayer(
        state,
        player.playerId,
        null,
        totalFee,
        `Ремонт (${houses}🏠, ${hotels}🏨)`,
        nowMs,
        pushSystemChat,
      );
      if (res === 'paid') {
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      }
      return;
    }

    if (card.kind === 'collect_all') {
      const gift = card.amount ?? 50;
      for (const other of getActivePlayers(state)) {
        if (other.playerId === player.playerId) continue;
        chargePlayer(
          state,
          other.playerId,
          player.playerId,
          gift,
          card.title,
          nowMs,
          pushSystemChat,
        );
      }
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      return;
    }

    if (card.kind === 'pay_all') {
      const fee = card.amount ?? 30;
      const others = getActivePlayers(state).filter((o) => o.playerId !== player.playerId);
      const total = fee * others.length;
      if (total <= 0) {
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
        return;
      }
      const res = chargePlayer(
        state,
        player.playerId,
        CREDITOR_ALL_OTHERS,
        total,
        card.title,
        nowMs,
        pushSystemChat,
      );
      if (res === 'paid') {
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      }
      return;
    }

    if (card.kind === 'move_to' && card.targetIndex !== undefined && depth < 2) {
      const target = card.targetIndex;
      if (target < player.position || target === 0) {
        player.cash += START_PASS_BONUS;
        pushEvent(
          state,
          `🏁 ${player.name} прошёл СТАРТ и получил +${START_PASS_BONUS}₽!`,
          'good',
          nowMs,
        );
      }
      player.position = target;
      if (target === 0) {
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      } else {
        resolveLanding(state, player, nowMs, pushSystemChat, depth + 1);
      }
      return;
    }

    if (card.kind === 'move_rel' && card.amount !== undefined && depth < 2) {
      player.position = (player.position + card.amount + BOARD_SIZE) % BOARD_SIZE;
      resolveLanding(state, player, nowMs, pushSystemChat, depth + 1);
      return;
    }

    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    return;
  }

  // Street or Station
  const prop = getProp(state, tile.index);
  if (!prop.ownerId) {
    state.pendingTileIndex = tile.index;
    state.turnStage = 'await_buy';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(
      state,
      `🏠 ${player.name} на свободной клетке «${tile.name}» (${tile.price}₽).`,
      'info',
      nowMs,
    );
    return;
  }

  if (prop.ownerId === player.playerId) {
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(state, `🏡 ${player.name} дома на своей улице «${tile.name}».`, 'info', nowMs);
    return;
  }

  if (prop.mortgaged) {
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(state, `🏦 «${tile.name}» в залоге — аренда не берётся!`, 'info', nowMs);
    return;
  }

  const owner = state.players[prop.ownerId];
  const rent = computeCurrentRent(state, tile.index);
  const res = chargePlayer(
    state,
    player.playerId,
    prop.ownerId,
    rent,
    `Аренда «${tile.name}»`,
    nowMs,
    pushSystemChat,
  );
  if (res === 'paid') {
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(
      state,
      `💰 ${player.name} заплатил ${rent}₽ аренды игроку ${owner?.name ?? 'Владелец'} за «${tile.name}»!`,
      'bad',
      nowMs,
      pushSystemChat,
    );
  }
}

function startAuction(
  state: MonopolyState,
  tileIndex: number,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const tile = getTile(tileIndex);
  state.pendingTileIndex = null;
  state.turnStage = 'auction';
  state.auction = {
    tileIndex,
    currentBid: 0,
    highestBidderId: null,
    passedIds: [],
    endsAtMs: nowMs + AUCTION_INITIAL_MS,
  };
  state.turnEndsAtMs = state.auction.endsAtMs;
  pushEvent(
    state,
    `🔨 АУКЦИОН за «${tile.name}» (номинал ${tile.price}₽)! Делайте ставки!`,
    'auction',
    nowMs,
    pushSystemChat,
  );
}

function finalizeAuction(
  state: MonopolyState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const auc = state.auction;
  if (!auc) return;
  const tile = getTile(auc.tileIndex);

  if (auc.highestBidderId && auc.currentBid > 0) {
    const winner = state.players[auc.highestBidderId];
    if (winner && !winner.bankrupt && winner.cash >= auc.currentBid) {
      winner.cash -= auc.currentBid;
      const prop = getProp(state, auc.tileIndex);
      prop.ownerId = winner.playerId;
      prop.houses = 0;
      prop.mortgaged = false;
      pushEvent(
        state,
        `🔨 Продано! ${winner.name} выиграл аукцион за «${tile.name}» за ${auc.currentBid}₽!`,
        'good',
        nowMs,
        pushSystemChat,
        'guess_ok',
      );
    }
  } else {
    pushEvent(
      state,
      `🔨 Аукцион за «${tile.name}» завершён без ставок — улица осталась свободной.`,
      'info',
      nowMs,
      pushSystemChat,
    );
  }

  state.auction = null;
  state.turnStage = 'post_roll';
  state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
}

function checkAuctionEarlyClose(
  state: MonopolyState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const auc = state.auction;
  if (!auc) return;
  const active = getActivePlayers(state);
  const remaining = active.filter((p) => !auc.passedIds.includes(p.playerId));
  if (remaining.length === 0) {
    finalizeAuction(state, nowMs, pushSystemChat);
    return;
  }
  if (remaining.length === 1 && auc.highestBidderId === remaining[0]!.playerId) {
    finalizeAuction(state, nowMs, pushSystemChat);
  }
}

function executeDiceRoll(
  state: MonopolyState,
  player: MonopolyPlayerState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const sum = d1 + d2;
  const isDouble = d1 === d2;

  state.lastDice = [d1, d2];
  state.lastDiceTs = nowMs;
  state.lastCard = null;

  if (player.inJail) {
    if (isDouble) {
      player.inJail = false;
      player.jailTurns = 0;
      state.doublesStreak = 0;
      state.canRollAgain = false;
      pushEvent(
        state,
        `🎲 ${player.name} выбросил ДУБЛЬ ${d1}+${d2} и сбежал из Тюрьмы!`,
        'good',
        nowMs,
        pushSystemChat,
      );
      player.position = (player.position + sum) % BOARD_SIZE;
      resolveLanding(state, player, nowMs, pushSystemChat);
      return;
    }

    player.jailTurns += 1;
    if (player.jailTurns >= 3) {
      player.inJail = false;
      player.jailTurns = 0;
      const res = chargePlayer(
        state,
        player.playerId,
        null,
        JAIL_FINE,
        'Залог после 3 ходов в Тюрьме',
        nowMs,
        pushSystemChat,
      );
      if (res === 'debt' && state.debt) {
        state.debt.pendingJailRollSum = sum;
        return;
      }
      if (res !== 'paid') return;
      pushEvent(
        state,
        `🎲 ${player.name} выбросил ${d1}+${d2}, отсидел 3 хода, заплатил ${JAIL_FINE}₽ и вышел!`,
        'info',
        nowMs,
        pushSystemChat,
      );
      player.position = (player.position + sum) % BOARD_SIZE;
      resolveLanding(state, player, nowMs, pushSystemChat);
      return;
    }

    state.canRollAgain = false;
    state.turnStage = 'post_roll';
    state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
    pushEvent(
      state,
      `⛓️ ${player.name} выбросил ${d1}+${d2} — остаётся в Тюрьме (попытка ${player.jailTurns}/3).`,
      'info',
      nowMs,
    );
    return;
  }

  // Regular roll outside jail
  if (isDouble) {
    state.doublesStreak += 1;
    if (state.doublesStreak >= 3) {
      sendPlayerToJail(state, player, `3 дубля подряд (${d1}+${d2})!`, nowMs, pushSystemChat);
      return;
    }
    state.canRollAgain = true;
  } else {
    state.doublesStreak = 0;
    state.canRollAgain = false;
  }

  const prevPos = player.position;
  const rawNext = prevPos + sum;
  const passedStart = rawNext >= BOARD_SIZE;
  player.position = rawNext % BOARD_SIZE;

  const doubleSuffix = isDouble ? ' ⚡ ДУБЛЬ!' : '';
  pushEvent(
    state,
    `🎲 ${player.name} выбросил ${d1}+${d2} = ${sum}${doubleSuffix} → «${getTile(player.position).name}»`,
    isDouble ? 'good' : 'info',
    nowMs,
  );

  if (passedStart) {
    player.cash += START_PASS_BONUS;
    pushEvent(
      state,
      `🏁 ${player.name} прошёл СТАРТ и получил +${START_PASS_BONUS}₽!`,
      'good',
      nowMs,
      pushSystemChat,
    );
  }

  resolveLanding(state, player, nowMs, pushSystemChat);
}

function startNewMatch(
  state: MonopolyState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: 'Для Монополии нужно минимум 2 игрока.' };
  }

  const seated = shuffleArray(players.slice(0, MAX_PLAYERS));
  state.phase = 'playing';
  state.playerOrder = seated.map((p) => p.playerId);
  state.players = {};
  for (const p of seated) {
    state.players[p.playerId] = {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      position: 0,
      cash: state.config.startingCash,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
      eliminatedOrder: null,
    };
  }

  state.properties = {};
  for (const tile of MONOPOLY_BOARD) {
    if (tile.type === 'street' || tile.type === 'station') {
      state.properties[tile.index] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }

  state.currentTurnId = state.playerOrder[0]!;
  state.turnStage = 'pre_roll';
  state.turnNumber = 1;
  state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
  state.doublesStreak = 0;
  state.canRollAgain = false;
  state.lastDice = null;
  state.lastDiceTs = 0;
  state.pendingTileIndex = null;
  state.auction = null;
  state.debt = null;
  state.freeParkingPot = state.config.freeParkingJackpot ? FREE_PARKING_SEED : 0;
  state.chanceDeck = shuffleArray(
    CHANCE_AND_CHEST_CARDS.filter((c) => c.deck === 'chance').map((c) => c.id),
  );
  state.chestDeck = shuffleArray(
    CHANCE_AND_CHEST_CARDS.filter((c) => c.deck === 'chest').map((c) => c.id),
  );
  state.lastCard = null;
  state.events = [];
  state.eventSeq = 0;
  state.bankruptCount = 0;
  state.winnerId = null;

  const first = state.players[state.currentTurnId]!;
  pushEvent(
    state,
    `🎩 Монополия стартовала! Стартовый капитал ${state.config.startingCash}₽. Первым ходит ${first.name}!`,
    'good',
    nowMs,
    pushSystemChat,
    'guess_ok',
  );
  return { ok: true };
}

export const monopolyEngine: PartyGameEngine<MonopolyState> = {
  gameId: 'monopoly',

  createInitialState(): MonopolyState {
    return {
      phase: 'lobby',
      config: {
        startingCash: 1500,
        maxTurns: 60,
        freeParkingJackpot: true,
      },
      playerOrder: [],
      players: {},
      properties: {},
      currentTurnId: null,
      turnStage: 'pre_roll',
      turnNumber: 0,
      turnEndsAtMs: null,
      doublesStreak: 0,
      canRollAgain: false,
      lastDice: null,
      lastDiceTs: 0,
      pendingTileIndex: null,
      auction: null,
      debt: null,
      freeParkingPot: FREE_PARKING_SEED,
      chanceDeck: [],
      chestDeck: [],
      lastCard: null,
      events: [],
      eventSeq: 0,
      bankruptCount: 0,
      winnerId: null,
    };
  },

  onPlayersChanged(state, players): void {
    syncRoster(state, players);
  },

  handleAction(state, ctx) {
    syncRoster(state, ctx.players);
    const { action, payload, playerId, isHost, nowMs, pushSystemChat } = ctx;

    if (action === 'set_config' || action === 'config') {
      if (!isHost) return { ok: false, error: 'Только хост может менять настройки партии.' };
      if (state.phase !== 'lobby') {
        return { ok: false, error: 'Настройки доступны только в лобби.' };
      }
      const cash = Number(payload.startingCash);
      if (cash === 1200 || cash === 1500 || cash === 2000) {
        state.config.startingCash = cash;
      }
      const turns = Number(payload.maxTurns);
      if (turns === 0 || turns === 40 || turns === 60) {
        state.config.maxTurns = turns;
      }
      if (typeof payload.freeParkingJackpot === 'boolean') {
        state.config.freeParkingJackpot = payload.freeParkingJackpot;
      }
      for (const pid of state.playerOrder) {
        const p = state.players[pid];
        if (p) p.cash = state.config.startingCash;
      }
      return { ok: true };
    }

    if (action === 'start_game' || action === 'start' || action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Только хост может начать игру.' };
      if (state.phase === 'playing') return { ok: false, error: 'Партия уже идёт.' };
      return startNewMatch(state, ctx.players, nowMs, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Только хост может вернуть комнату в лобби.' };
      state.phase = 'lobby';
      state.currentTurnId = null;
      state.turnEndsAtMs = null;
      state.auction = null;
      state.debt = null;
      state.pendingTileIndex = null;
      state.lastDice = null;
      state.lastCard = null;
      state.winnerId = null;
      syncRoster(state, ctx.players);
      return { ok: true };
    }

    if (action === 'finish_game') {
      if (!isHost) return { ok: false, error: 'Только хост может завершить партию.' };
      if (state.phase !== 'playing') return { ok: false, error: 'Партия не активна.' };
      finishGame(state, 'Хост завершил партию!', nowMs, pushSystemChat);
      return { ok: true };
    }

    if (state.phase !== 'playing') {
      return { ok: false, error: 'Партия сейчас не идёт.' };
    }

    const player = state.players[playerId];
    if (!player || player.bankrupt) {
      return { ok: false, error: 'Ты не участвуешь в текущей партии.' };
    }

    // Auction actions are open to ALL active players
    if (action === 'bid') {
      if (state.turnStage !== 'auction' || !state.auction) {
        return { ok: false, error: 'Сейчас аукцион не проводится.' };
      }
      const auc = state.auction;
      if (auc.passedIds.includes(playerId)) {
        return { ok: false, error: 'Ты уже спасовал в этом аукционе.' };
      }
      if (auc.highestBidderId === playerId) {
        return { ok: false, error: 'Твоя ставка уже лидирует.' };
      }
      const minNext = auc.currentBid === 0 ? 10 : auc.currentBid + 10;
      const amount = Math.floor(Number(payload.amount));
      if (!Number.isFinite(amount) || amount < minNext) {
        return { ok: false, error: `Минимальная ставка — ${minNext}₽.` };
      }
      if (player.cash < amount) {
        return { ok: false, error: 'Недостаточно наличных для этой ставки.' };
      }
      auc.currentBid = amount;
      auc.highestBidderId = playerId;
      auc.endsAtMs = nowMs + AUCTION_EXTEND_MS;
      state.turnEndsAtMs = auc.endsAtMs;
      pushEvent(
        state,
        `🔨 ${player.name} ставит ${amount}₽ за «${getTile(auc.tileIndex).name}»!`,
        'auction',
        nowMs,
      );
      checkAuctionEarlyClose(state, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'pass_auction') {
      if (state.turnStage !== 'auction' || !state.auction) {
        return { ok: false, error: 'Сейчас аукцион не проводится.' };
      }
      const auc = state.auction;
      if (auc.highestBidderId === playerId) {
        return { ok: false, error: 'Твоя ставка сейчас лидирует!' };
      }
      if (!auc.passedIds.includes(playerId)) {
        auc.passedIds.push(playerId);
      }
      checkAuctionEarlyClose(state, nowMs, pushSystemChat);
      return { ok: true };
    }

    // All remaining actions belong to current turn player
    if (state.currentTurnId !== playerId) {
      return { ok: false, error: 'Сейчас не твой ход!' };
    }

    if (action === 'pay_jail') {
      if (state.turnStage !== 'pre_roll' || !player.inJail) {
        return { ok: false, error: 'Ты не в тюрьме или уже бросил кубики.' };
      }
      if (player.cash < JAIL_FINE) {
        return { ok: false, error: `Нужно ${JAIL_FINE}₽ для выхода из тюрьмы.` };
      }
      player.cash -= JAIL_FINE;
      if (state.config.freeParkingJackpot) state.freeParkingPot += JAIL_FINE;
      player.inJail = false;
      player.jailTurns = 0;
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      pushEvent(
        state,
        `💸 ${player.name} заплатил ${JAIL_FINE}₽ залога и вышел из Тюрьмы!`,
        'good',
        nowMs,
        pushSystemChat,
      );
      return { ok: true };
    }

    if (action === 'use_jail_card') {
      if (state.turnStage !== 'pre_roll' || !player.inJail) {
        return { ok: false, error: 'Карту выхода можно применить перед броском в Тюрьме.' };
      }
      if (player.jailFreeCards <= 0) {
        return { ok: false, error: 'У тебя нет карты выхода из Тюрьмы.' };
      }
      player.jailFreeCards -= 1;
      player.inJail = false;
      player.jailTurns = 0;
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      pushEvent(
        state,
        `🔑 ${player.name} использовал карту освобождения и вышел из Тюрьмы!`,
        'good',
        nowMs,
        pushSystemChat,
      );
      return { ok: true };
    }

    if (action === 'roll_dice') {
      const canExtra = state.turnStage === 'post_roll' && state.canRollAgain && !player.inJail;
      if (state.turnStage !== 'pre_roll' && !canExtra) {
        return { ok: false, error: 'Сейчас нельзя бросать кубики.' };
      }
      executeDiceRoll(state, player, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'buy_property') {
      if (state.turnStage !== 'await_buy' || state.pendingTileIndex === null) {
        return { ok: false, error: 'Сейчас нет улицы для покупки.' };
      }
      const tile = getTile(state.pendingTileIndex);
      const prop = getProp(state, tile.index);
      if (prop.ownerId) {
        return { ok: false, error: 'Эта улица уже куплена.' };
      }
      if (player.cash < tile.price) {
        return { ok: false, error: `Не хватает денег (нужно ${tile.price}₽).` };
      }
      player.cash -= tile.price;
      prop.ownerId = player.playerId;
      prop.houses = 0;
      prop.mortgaged = false;
      state.pendingTileIndex = null;
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      const monopolyNote =
        tile.group && ownsFullGroup(state, player.playerId, tile.group)
          ? ' 🔥 СОБРАНА МОНОПОЛИЯ!'
          : '';
      pushEvent(
        state,
        `🏠 ${player.name} купил «${tile.name}» за ${tile.price}₽!${monopolyNote}`,
        'good',
        nowMs,
        pushSystemChat,
      );
      return { ok: true };
    }

    if (action === 'decline_property') {
      if (state.turnStage !== 'await_buy' || state.pendingTileIndex === null) {
        return { ok: false, error: 'Сейчас нет улицы для отказа.' };
      }
      const tileIdx = state.pendingTileIndex;
      const active = getActivePlayers(state);
      if (active.length >= 2) {
        startAuction(state, tileIdx, nowMs, pushSystemChat);
      } else {
        state.pendingTileIndex = null;
        state.turnStage = 'post_roll';
        state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      }
      return { ok: true };
    }

    if (action === 'build_house') {
      if (state.turnStage !== 'pre_roll' && state.turnStage !== 'post_roll') {
        return { ok: false, error: 'Строить можно в фазе управления до или после броска.' };
      }
      const tileIndex = Math.floor(Number(payload.tileIndex));
      if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= BOARD_SIZE) {
        return { ok: false, error: 'Некорректная клетка.' };
      }
      if (!canBuildOnTile(state, playerId, tileIndex)) {
        return {
          ok: false,
          error:
            'Нельзя построить здесь: нужна полная цветовая группа без залога, ровная застройка и достаточно наличных.',
        };
      }
      const tile = getTile(tileIndex);
      const prop = getProp(state, tileIndex);
      player.cash -= tile.houseCost;
      prop.houses += 1;
      const label = prop.houses === 5 ? '🏨 ОТЕЛЬ' : `🏠 дом #${prop.houses}`;
      pushEvent(
        state,
        `🏗️ ${player.name} построил ${label} на «${tile.name}» (-${tile.houseCost}₽)!`,
        'good',
        nowMs,
        pushSystemChat,
      );
      return { ok: true };
    }

    if (action === 'sell_house') {
      if (
        state.turnStage !== 'pre_roll' &&
        state.turnStage !== 'post_roll' &&
        state.turnStage !== 'debt'
      ) {
        return { ok: false, error: 'Сейчас нельзя продавать дома.' };
      }
      const tileIndex = Math.floor(Number(payload.tileIndex));
      if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= BOARD_SIZE) {
        return { ok: false, error: 'Некорректная клетка.' };
      }
      if (!canSellHouseOnTile(state, playerId, tileIndex)) {
        return { ok: false, error: 'Нельзя продать дом на этой клетке (соблюдайте ровную продажу).' };
      }
      const tile = getTile(tileIndex);
      const prop = getProp(state, tileIndex);
      const refund = Math.floor(tile.houseCost / 2);
      prop.houses -= 1;
      player.cash += refund;
      pushEvent(
        state,
        `🏚️ ${player.name} продал постройку на «${tile.name}» (+${refund}₽).`,
        'info',
        nowMs,
      );
      return { ok: true };
    }

    if (action === 'mortgage') {
      if (
        state.turnStage !== 'pre_roll' &&
        state.turnStage !== 'post_roll' &&
        state.turnStage !== 'debt'
      ) {
        return { ok: false, error: 'Сейчас нельзя закладывать или выкупать улицы.' };
      }
      const tileIndex = Math.floor(Number(payload.tileIndex));
      if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= BOARD_SIZE) {
        return { ok: false, error: 'Некорректная клетка.' };
      }
      const tile = getTile(tileIndex);
      const prop = getProp(state, tileIndex);
      if (prop.ownerId !== playerId) {
        return { ok: false, error: 'Эта улица тебе не принадлежит.' };
      }

      if (!prop.mortgaged) {
        if (!canMortgageTile(state, playerId, tileIndex)) {
          return { ok: false, error: 'Сначала продай все дома в этой цветовой группе.' };
        }
        const payout = mortgageValue(tile);
        prop.mortgaged = true;
        player.cash += payout;
        pushEvent(
          state,
          `🏦 ${player.name} заложил «${tile.name}» и получил +${payout}₽.`,
          'info',
          nowMs,
        );
        return { ok: true };
      }

      if (state.turnStage === 'debt') {
        return { ok: false, error: 'Сначала погаси долг, потом выкупай залог.' };
      }
      const cost = unmortgageCost(tile);
      if (player.cash < cost) {
        return { ok: false, error: `Для выкупа нужно ${cost}₽.` };
      }
      player.cash -= cost;
      prop.mortgaged = false;
      pushEvent(
        state,
        `🔓 ${player.name} выкупил «${tile.name}» из залога (-${cost}₽).`,
        'good',
        nowMs,
      );
      return { ok: true };
    }

    if (action === 'pay_debt') {
      if (state.turnStage !== 'debt' || !state.debt || state.debt.debtorId !== playerId) {
        return { ok: false, error: 'Сейчас нет непогашенного долга.' };
      }
      const debt = state.debt;
      if (player.cash < debt.amount) {
        return {
          ok: false,
          error: `Нужно ещё ${debt.amount - player.cash}₽ — продай дома или заложи улицы!`,
        };
      }
      player.cash -= debt.amount;
      distributePayment(state, playerId, debt.creditorId, debt.amount);
      state.debt = null;
      state.canRollAgain = debt.resumeRollAgain;
      pushEvent(
        state,
        `✅ ${player.name} погасил долг ${debt.amount}₽ (${debt.reason})!`,
        'good',
        nowMs,
        pushSystemChat,
      );
      if (debt.pendingJailRollSum !== undefined && debt.pendingJailRollSum > 0) {
        player.position = (player.position + debt.pendingJailRollSum) % BOARD_SIZE;
        pushEvent(
          state,
          `🎲 ${player.name} вышел из Тюрьмы и прошёл на ${debt.pendingJailRollSum} → «${getTile(player.position).name}»`,
          'info',
          nowMs,
        );
        resolveLanding(state, player, nowMs, pushSystemChat);
        return { ok: true };
      }
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      return { ok: true };
    }

    if (action === 'declare_bankruptcy') {
      if (state.turnStage !== 'debt' || !state.debt || state.debt.debtorId !== playerId) {
        return { ok: false, error: 'Объявить банкротство можно только при непогашенном долге.' };
      }
      executeBankruptcy(state, playerId, state.debt.creditorId, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'end_turn') {
      if (state.turnStage !== 'post_roll') {
        return { ok: false, error: 'Сначала заверши текущее действие хода.' };
      }
      if (state.canRollAgain) {
        return { ok: false, error: 'У тебя выпал дубль — брось кубики ещё раз!' };
      }
      advanceToNextPlayer(state, nowMs, pushSystemChat);
      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx): boolean {
    const { nowMs, pushSystemChat } = ctx;
    if (state.phase !== 'playing') return false;

    if (state.turnStage === 'auction' && state.auction && nowMs >= state.auction.endsAtMs) {
      finalizeAuction(state, nowMs, pushSystemChat);
      return true;
    }

    if (!state.turnEndsAtMs || nowMs < state.turnEndsAtMs || !state.currentTurnId) {
      return false;
    }

    const player = state.players[state.currentTurnId];
    if (!player || player.bankrupt) {
      advanceToNextPlayer(state, nowMs, pushSystemChat);
      return true;
    }

    if (state.turnStage === 'pre_roll') {
      pushEvent(state, `⏱ Авто-бросок кубиков за ${player.name}...`, 'info', nowMs);
      executeDiceRoll(state, player, nowMs, pushSystemChat);
      return true;
    }

    if (state.turnStage === 'await_buy') {
      state.pendingTileIndex = null;
      state.turnStage = 'post_roll';
      state.turnEndsAtMs = nowMs + TURN_TIMEOUT_MS;
      pushEvent(
        state,
        `⏱ ${player.name} не успел купить улицу — пропуск покупки.`,
        'info',
        nowMs,
      );
      if (!state.canRollAgain) {
        advanceToNextPlayer(state, nowMs, pushSystemChat);
      }
      return true;
    }

    if (state.turnStage === 'debt' && state.debt) {
      if (player.cash >= state.debt.amount) {
        const debt = state.debt;
        player.cash -= debt.amount;
        distributePayment(state, debt.debtorId, debt.creditorId, debt.amount);
        state.debt = null;
        if (debt.pendingJailRollSum !== undefined && debt.pendingJailRollSum > 0) {
          player.position = (player.position + debt.pendingJailRollSum) % BOARD_SIZE;
          resolveLanding(state, player, nowMs, pushSystemChat);
          const stageAfterLanding = state.turnStage as MonopolyTurnStage;
          if (state.phase === 'playing' && stageAfterLanding === 'post_roll' && !state.canRollAgain) {
            advanceToNextPlayer(state, nowMs, pushSystemChat);
          }
        } else {
          advanceToNextPlayer(state, nowMs, pushSystemChat);
        }
      } else {
        executeBankruptcy(state, player.playerId, state.debt.creditorId, nowMs, pushSystemChat);
      }
      return true;
    }

    if (state.turnStage === 'post_roll') {
      if (state.canRollAgain && !player.inJail) {
        executeDiceRoll(state, player, nowMs, pushSystemChat);
      } else {
        advanceToNextPlayer(state, nowMs, pushSystemChat);
      }
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId): MonopolySanitizedState {
    const me = playerId ? state.players[playerId] ?? null : null;
    const isMyTurn =
      state.phase === 'playing' &&
      me !== null &&
      !me.bankrupt &&
      state.currentTurnId === playerId;

    const canManage =
      isMyTurn && (state.turnStage === 'pre_roll' || state.turnStage === 'post_roll');
    const canLiquidate = isMyTurn && (canManage || state.turnStage === 'debt');

    const board: MonopolyTilePublic[] = MONOPOLY_BOARD.map((tile) => {
      const prop = state.properties[tile.index];
      return {
        ...tile,
        ownerId: prop?.ownerId ?? null,
        houses: prop?.houses ?? 0,
        mortgaged: prop?.mortgaged ?? false,
        currentRent: computeCurrentRent(state, tile.index),
        canBuild:
          canManage && playerId !== null ? canBuildOnTile(state, playerId, tile.index) : false,
        canSellHouse:
          canLiquidate && playerId !== null
            ? canSellHouseOnTile(state, playerId, tile.index)
            : false,
        canMortgage:
          canLiquidate && playerId !== null
            ? canMortgageTile(state, playerId, tile.index)
            : false,
        canUnmortgage:
          canManage && playerId !== null
            ? canUnmortgageTile(state, playerId, tile.index)
            : false,
        mortgageValue: mortgageValue(tile),
        unmortgageCost: unmortgageCost(tile),
      };
    });

    const playersState: MonopolyPlayerPublic[] = state.playerOrder
      .map((pid) => state.players[pid])
      .filter((p): p is MonopolyPlayerState => p !== undefined)
      .map((p) => {
        let propCount = 0;
        for (const tile of MONOPOLY_BOARD) {
          if (state.properties[tile.index]?.ownerId === p.playerId) propCount += 1;
        }
        const ownedGroups: MonopolyColorGroup[] = [];
        for (const g of GROUP_TILES.keys()) {
          if (ownsFullGroup(state, p.playerId, g)) ownedGroups.push(g);
        }
        return {
          ...p,
          netWorth: computeNetWorth(state, p.playerId),
          propertyCount: propCount,
          isTurn: state.currentTurnId === p.playerId,
          ownedGroups,
        };
      });

    const pendingTile =
      state.pendingTileIndex !== null ? getTile(state.pendingTileIndex) : null;
    const minAuctionBid = state.auction
      ? state.auction.currentBid === 0
        ? 10
        : state.auction.currentBid + 10
      : 10;

    const inAuction =
      state.phase === 'playing' &&
      state.turnStage === 'auction' &&
      state.auction !== null &&
      me !== null &&
      !me.bankrupt &&
      !state.auction.passedIds.includes(me.playerId);

    return {
      phase: state.phase,
      config: { ...state.config },
      isParticipant: me !== null,
      turnNumber: state.turnNumber,
      turnStage: state.turnStage,
      currentTurnId: state.currentTurnId,
      turnEndsAtMs: state.turnEndsAtMs,
      doublesStreak: state.doublesStreak,
      canRollAgain: state.canRollAgain,
      lastDice: state.lastDice,
      lastDiceTs: state.lastDiceTs,
      pendingTileIndex: state.pendingTileIndex,
      auction: state.auction ? { ...state.auction, passedIds: [...state.auction.passedIds] } : null,
      debt: state.debt ? { ...state.debt } : null,
      freeParkingPot: state.freeParkingPot,
      lastCard: state.lastCard,
      events: state.events,
      winnerId: state.winnerId,
      board,
      playersState,
      isMyTurn,
      canRoll:
        isMyTurn &&
        (state.turnStage === 'pre_roll' ||
          (state.turnStage === 'post_roll' && state.canRollAgain && !(me?.inJail ?? false))),
      canBuy:
        isMyTurn &&
        state.turnStage === 'await_buy' &&
        pendingTile !== null &&
        me !== null &&
        me.cash >= pendingTile.price,
      canDecline: isMyTurn && state.turnStage === 'await_buy' && pendingTile !== null,
      canEndTurn: isMyTurn && state.turnStage === 'post_roll' && !state.canRollAgain,
      canPayJail:
        isMyTurn &&
        state.turnStage === 'pre_roll' &&
        me !== null &&
        me.inJail &&
        me.cash >= JAIL_FINE,
      canUseJailCard:
        isMyTurn &&
        state.turnStage === 'pre_roll' &&
        me !== null &&
        me.inJail &&
        me.jailFreeCards > 0,
      canPayDebt:
        isMyTurn &&
        state.turnStage === 'debt' &&
        state.debt !== null &&
        me !== null &&
        me.cash >= state.debt.amount,
      canBidAuction:
        inAuction &&
        state.auction !== null &&
        state.auction.highestBidderId !== me?.playerId &&
        me !== null &&
        me.cash >= minAuctionBid,
      canPassAuction:
        inAuction && state.auction !== null && state.auction.highestBidderId !== me?.playerId,
      minAuctionBid,
    };
  },
};
