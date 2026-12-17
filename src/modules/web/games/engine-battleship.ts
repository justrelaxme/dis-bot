import {
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type BattleshipPhase = 'lobby' | 'setup' | 'playing' | 'finished';

export type BattleshipShotState = 'miss' | 'hit' | 'sunk';

export type BattleshipCellView = 'empty' | 'ship' | BattleshipShotState;

export type BattleshipRole = 'p1' | 'p2' | 'spectator';

export interface BattleshipCoord {
  x: number;
  y: number;
}

export interface BattleshipShip {
  id: string;
  size: 1 | 2 | 3 | 4;
  cells: BattleshipCoord[];
  sunk: boolean;
}

export interface BattleshipInternalBoard {
  ships: BattleshipShip[];
  /** 10×10 матрица выстрелов по этому полю: shots[y][x]. */
  shots: (BattleshipShotState | null)[][];
  shotsTaken: number;
  hitsReceived: number;
}

export interface BattleshipLastShot {
  shooterId: string;
  targetId: string;
  x: number;
  y: number;
  result: BattleshipShotState;
  sunkShipSize: number | null;
  ts: number;
}

export interface BattleshipPlayerStats {
  shotsFired: number;
  hits: number;
  shipsSunk: number;
  wins: number;
}

export interface BattleshipState {
  phase: BattleshipPhase;
  p1Id: string | null;
  p2Id: string | null;
  startingSeat: 'p1' | 'p2';
  turnPlayerId: string | null;
  winnerId: string | null;
  ready: Record<string, boolean>;
  boards: Record<string, BattleshipInternalBoard>;
  stats: Record<string, BattleshipPlayerStats>;
  lastShot: BattleshipLastShot | null;
  matchNumber: number;
  phaseStartedAtMs: number | null;
}

export interface BattleshipFleetSummary {
  totalShips: number;
  shipsRemaining: number;
  cellsTotal: number;
  cellsRemaining: number;
  remainingBySize: { 4: number; 3: number; 2: number; 1: number };
}

export interface BattleshipOwnerBoardView extends BattleshipFleetSummary {
  ships: BattleshipShip[];
  shots: (BattleshipShotState | null)[][];
  grid: BattleshipCellView[][];
}

export interface BattleshipPublicBoardView extends BattleshipFleetSummary {
  shots: (BattleshipShotState | null)[][];
  sunkShips: BattleshipShip[];
  /** Полный список кораблей раскрывается ТОЛЬКО после завершения матча (`phase === 'finished'`). */
  ships: BattleshipShip[] | null;
}

export interface BattleshipDuelistPublic {
  playerId: string;
  seat: 'p1' | 'p2';
  name: string;
  avatar: string;
  color: string;
  connected: boolean;
  ready: boolean;
  shotsFired: number;
  hits: number;
  accuracyPct: number;
  shipsSunk: number;
  wins: number;
}

export interface BattleshipSanitizedState {
  phase: BattleshipPhase;
  boardSize: number;
  fleetSizes: readonly number[];
  p1Id: string | null;
  p2Id: string | null;
  myRole: BattleshipRole;
  opponentId: string | null;
  turnPlayerId: string | null;
  isMyTurn: boolean;
  winnerId: string | null;
  ready: Record<string, boolean>;
  myReady: boolean;
  matchNumber: number;
  phaseStartedAtMs: number | null;
  lastShot: BattleshipLastShot | null;
  duelists: BattleshipDuelistPublic[];
  spectatorIds: string[];
  /** Поле текущего игрока с его кораблями — доступно ТОЛЬКО владельцу (`p1` или `p2`). */
  myBoard: BattleshipOwnerBoardView | null;
  /** Поле соперника: до финала (`finished`) содержит ТОЛЬКО выстрелы (`miss | hit | sunk`) и потопленные корабли! */
  opponentBoard: BattleshipPublicBoardView | null;
  /** Проекции обоих полей по `playerId` (античит: чужие непотопленные корабли скрыты до `finished`). */
  boards: Record<string, BattleshipPublicBoardView>;
}

export const BATTLESHIP_BOARD_SIZE = 10;
export const BATTLESHIP_FLEET_SIZES: readonly (1 | 2 | 3 | 4)[] = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
export const BATTLESHIP_TOTAL_SHIP_CELLS = 20;

const COL_LABELS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'] as const;

function createEmptyShotsGrid(): (BattleshipShotState | null)[][] {
  return Array.from({ length: BATTLESHIP_BOARD_SIZE }, () =>
    Array.from({ length: BATTLESHIP_BOARD_SIZE }, () => null),
  );
}

function emptyStats(): BattleshipPlayerStats {
  return {
    shotsFired: 0,
    hits: 0,
    shipsSunk: 0,
    wins: 0,
  };
}

function ensureStats(state: BattleshipState, playerId: string): BattleshipPlayerStats {
  let entry = state.stats[playerId];
  if (!entry) {
    entry = emptyStats();
    state.stats[playerId] = entry;
  }
  return entry;
}

function inBounds(x: number, y: number): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    x < BATTLESHIP_BOARD_SIZE &&
    y >= 0 &&
    y < BATTLESHIP_BOARD_SIZE
  );
}

function formatCoord(x: number, y: number): string {
  const col = COL_LABELS[x] ?? String(x + 1);
  return `${col}${y + 1}`;
}

function buildDeterministicFallbackFleet(): BattleshipShip[] {
  const specs: Array<{ x: number; y: number; size: 1 | 2 | 3 | 4; horizontal: boolean }> = [
    { x: 0, y: 0, size: 4, horizontal: true },
    { x: 6, y: 0, size: 3, horizontal: true },
    { x: 0, y: 2, size: 3, horizontal: true },
    { x: 5, y: 2, size: 2, horizontal: true },
    { x: 8, y: 2, size: 2, horizontal: true },
    { x: 0, y: 4, size: 2, horizontal: true },
    { x: 4, y: 4, size: 1, horizontal: true },
    { x: 6, y: 4, size: 1, horizontal: true },
    { x: 8, y: 4, size: 1, horizontal: true },
    { x: 0, y: 6, size: 1, horizontal: true },
  ];
  return specs.map((sp, idx) => ({
    id: `ship-${idx + 1}`,
    size: sp.size,
    cells: Array.from({ length: sp.size }, (_, i) => ({
      x: sp.horizontal ? sp.x + i : sp.x,
      y: sp.horizontal ? sp.y : sp.y + i,
    })),
    sunk: false,
  }));
}

/**
 * Генерирует корректный случайный флот 10×10 (1×4, 2×3, 3×2, 4×1 = 20 клеток)
 * по классическим правилам: корабли не соприкасаются даже по диагонали.
 */
export function generateRandomFleet(): BattleshipShip[] {
  for (let attempt = 0; attempt < 50; attempt++) {
    const occupied = Array.from({ length: BATTLESHIP_BOARD_SIZE }, () =>
      Array.from({ length: BATTLESHIP_BOARD_SIZE }, () => false),
    );
    const ships: BattleshipShip[] = [];
    let failed = false;

    for (let sIdx = 0; sIdx < BATTLESHIP_FLEET_SIZES.length; sIdx++) {
      const size = BATTLESHIP_FLEET_SIZES[sIdx]!;
      const candidates: BattleshipCoord[][] = [];
      const orientations = size === 1 ? [true] : [true, false];

      for (const horizontal of orientations) {
        const maxX = horizontal ? BATTLESHIP_BOARD_SIZE - size : BATTLESHIP_BOARD_SIZE - 1;
        const maxY = horizontal ? BATTLESHIP_BOARD_SIZE - 1 : BATTLESHIP_BOARD_SIZE - size;
        for (let y = 0; y <= maxY; y++) {
          for (let x = 0; x <= maxX; x++) {
            let valid = true;
            for (let k = 0; k < size && valid; k++) {
              const cx = horizontal ? x + k : x;
              const cy = horizontal ? y : y + k;
              for (let dy = -1; dy <= 1 && valid; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  const nx = cx + dx;
                  const ny = cy + dy;
                  if (nx >= 0 && nx < BATTLESHIP_BOARD_SIZE && ny >= 0 && ny < BATTLESHIP_BOARD_SIZE) {
                    if (occupied[ny]![nx]) {
                      valid = false;
                      break;
                    }
                  }
                }
              }
            }
            if (valid) {
              const cells: BattleshipCoord[] = [];
              for (let k = 0; k < size; k++) {
                cells.push({
                  x: horizontal ? x + k : x,
                  y: horizontal ? y : y + k,
                });
              }
              candidates.push(cells);
            }
          }
        }
      }

      if (candidates.length === 0) {
        failed = true;
        break;
      }

      const chosen = candidates[Math.floor(Math.random() * candidates.length)]!;
      for (const cell of chosen) {
        occupied[cell.y]![cell.x] = true;
      }
      ships.push({
        id: `ship-${sIdx + 1}`,
        size,
        cells: chosen,
        sunk: false,
      });
    }

    if (!failed && ships.length === BATTLESHIP_FLEET_SIZES.length) {
      return ships;
    }
  }

  return buildDeterministicFallbackFleet();
}

/** Проверяет пользовательскую расстановку флота на соответствие правилам 10×10 без касаний. */
export function validateFleetPlacement(
  rawShips: unknown,
): { ok: true; ships: BattleshipShip[] } | { ok: false; error: string } {
  if (!Array.isArray(rawShips) || rawShips.length !== BATTLESHIP_FLEET_SIZES.length) {
    return { ok: false, error: 'Флот должен состоять ровно из 10 кораблей (1×4, 2×3, 3×2, 4×1).' };
  }

  const expectedCounts: Record<number, number> = { 4: 1, 3: 2, 2: 3, 1: 4 };
  const actualCounts: Record<number, number> = { 4: 0, 3: 0, 2: 0, 1: 0 };
  const cellOwner = Array.from({ length: BATTLESHIP_BOARD_SIZE }, () =>
    Array.from({ length: BATTLESHIP_BOARD_SIZE }, () => -1),
  );
  const ships: BattleshipShip[] = [];

  for (let i = 0; i < rawShips.length; i++) {
    const item = rawShips[i];
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Некорректный формат корабля.' };
    }
    const rec = item as Record<string, unknown>;
    let cells: BattleshipCoord[] = [];

    if (Array.isArray(rec['cells'])) {
      for (const c of rec['cells']) {
        if (!c || typeof c !== 'object') return { ok: false, error: 'Некорректная координата клетки.' };
        const cr = c as Record<string, unknown>;
        const x = Number(cr['x']);
        const y = Number(cr['y']);
        if (!inBounds(x, y)) return { ok: false, error: 'Корабль выходит за пределы поля 10×10.' };
        cells.push({ x, y });
      }
    } else {
      const x = Number(rec['x']);
      const y = Number(rec['y']);
      const size = Number(rec['size']);
      const horizontal = Boolean(rec['horizontal']);
      if (!Number.isInteger(size) || size < 1 || size > 4) {
        return { ok: false, error: 'Размер корабля должен быть от 1 до 4 палуб.' };
      }
      for (let k = 0; k < size; k++) {
        const cx = horizontal ? x + k : x;
        const cy = horizontal ? y : y + k;
        if (!inBounds(cx, cy)) return { ok: false, error: 'Корабль выходит за пределы поля 10×10.' };
        cells.push({ x: cx, y: cy });
      }
    }

    const size = cells.length;
    if (size < 1 || size > 4) {
      return { ok: false, error: 'Размер корабля должен быть от 1 до 4 палуб.' };
    }

    // Проверка на прямую непрерывную линию
    const allSameX = cells.every((c) => c.x === cells[0]!.x);
    const allSameY = cells.every((c) => c.y === cells[0]!.y);
    if (!allSameX && !allSameY) {
      return { ok: false, error: 'Корабль должен располагаться строго по горизонтали или вертикали.' };
    }
    cells = [...cells].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
    for (let k = 1; k < cells.length; k++) {
      const prev = cells[k - 1]!;
      const curr = cells[k]!;
      const step = Math.abs(curr.x - prev.x) + Math.abs(curr.y - prev.y);
      if (step !== 1) {
        return { ok: false, error: 'Палубы корабля должны идти подряд без разрывов.' };
      }
    }

    actualCounts[size] = (actualCounts[size] ?? 0) + 1;

    for (const c of cells) {
      if (cellOwner[c.y]![c.x]! !== -1) {
        return { ok: false, error: 'Корабли не могут накладываться друг на друга.' };
      }
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = c.x + dx;
          const ny = c.y + dy;
          if (inBounds(nx, ny)) {
            const owner = cellOwner[ny]![nx]!;
            if (owner !== -1 && owner !== i) {
              return { ok: false, error: 'Корабли не могут касаться друг друга даже углами.' };
            }
          }
        }
      }
    }

    for (const c of cells) {
      cellOwner[c.y]![c.x] = i;
    }

    ships.push({
      id: `ship-${i + 1}`,
      size: size as 1 | 2 | 3 | 4,
      cells,
      sunk: false,
    });
  }

  for (const sz of [4, 3, 2, 1] as const) {
    if (actualCounts[sz] !== expectedCounts[sz]) {
      return { ok: false, error: 'Состав флота должен быть: 1×4, 2×3, 3×2, 4×1.' };
    }
  }

  return { ok: true, ships };
}

function createBoardWithRandomFleet(): BattleshipInternalBoard {
  return {
    ships: generateRandomFleet(),
    shots: createEmptyShotsGrid(),
    shotsTaken: 0,
    hitsReceived: 0,
  };
}

function syncSeatsInLobby(state: BattleshipState, players: readonly PartyPlayer[]): void {
  const playerIds = new Set(players.map((p) => p.playerId));
  if (state.p1Id && !playerIds.has(state.p1Id)) state.p1Id = null;
  if (state.p2Id && !playerIds.has(state.p2Id)) state.p2Id = null;

  for (const p of players) {
    if (!state.p1Id && p.playerId !== state.p2Id) {
      state.p1Id = p.playerId;
    } else if (!state.p2Id && p.playerId !== state.p1Id) {
      state.p2Id = p.playerId;
    }
  }
}

function beginSetupPhase(
  state: BattleshipState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  syncSeatsInLobby(state, players);
  if (!state.p1Id || !state.p2Id) {
    return { ok: false, error: 'Для Морского боя нужны 2 игрока!' };
  }

  state.phase = 'setup';
  state.winnerId = null;
  state.turnPlayerId = null;
  state.lastShot = null;
  state.phaseStartedAtMs = nowMs;
  state.matchNumber += 1;

  state.ready = {
    [state.p1Id]: false,
    [state.p2Id]: false,
  };
  state.boards = {
    [state.p1Id]: createBoardWithRandomFleet(),
    [state.p2Id]: createBoardWithRandomFleet(),
  };

  const s1 = ensureStats(state, state.p1Id);
  const s2 = ensureStats(state, state.p2Id);
  s1.shotsFired = 0;
  s1.hits = 0;
  s1.shipsSunk = 0;
  s2.shotsFired = 0;
  s2.hits = 0;
  s2.shipsSunk = 0;

  const p1 = players.find((p) => p.playerId === state.p1Id);
  const p2 = players.find((p) => p.playerId === state.p2Id);
  pushSystemChat(
    `🚢 Фаза расстановки! ${p1?.avatar ?? ''} ${p1?.name ?? 'Игрок 1'} против ${p2?.avatar ?? ''} ${p2?.name ?? 'Игрок 2'}. Перемешайте флот или жмите «Готов»!`,
  );

  return { ok: true };
}

function computeFleetSummary(board: BattleshipInternalBoard): BattleshipFleetSummary {
  const remainingBySize = { 4: 0, 3: 0, 2: 0, 1: 0 };
  let shipsRemaining = 0;
  let cellsRemaining = 0;

  for (const ship of board.ships) {
    if (!ship.sunk) {
      shipsRemaining += 1;
      remainingBySize[ship.size] += 1;
    }
    for (const c of ship.cells) {
      const cellShot = board.shots[c.y]?.[c.x] ?? null;
      if (cellShot !== 'hit' && cellShot !== 'sunk') {
        cellsRemaining += 1;
      }
    }
  }

  return {
    totalShips: board.ships.length,
    shipsRemaining,
    cellsTotal: BATTLESHIP_TOTAL_SHIP_CELLS,
    cellsRemaining,
    remainingBySize,
  };
}

function cloneShips(ships: readonly BattleshipShip[]): BattleshipShip[] {
  return ships.map((s) => ({
    id: s.id,
    size: s.size,
    cells: s.cells.map((c) => ({ x: c.x, y: c.y })),
    sunk: s.sunk,
  }));
}

function cloneShots(shots: readonly (readonly (BattleshipShotState | null)[])[]): (BattleshipShotState | null)[][] {
  return shots.map((row) => [...row]);
}

function buildOwnerBoardView(board: BattleshipInternalBoard): BattleshipOwnerBoardView {
  const summary = computeFleetSummary(board);
  const grid: BattleshipCellView[][] = Array.from({ length: BATTLESHIP_BOARD_SIZE }, (_, y) =>
    Array.from({ length: BATTLESHIP_BOARD_SIZE }, (_, x) => board.shots[y]?.[x] ?? 'empty'),
  );
  for (const ship of board.ships) {
    for (const c of ship.cells) {
      if (grid[c.y]![c.x] === 'empty') {
        grid[c.y]![c.x] = 'ship';
      }
    }
  }
  return {
    ...summary,
    ships: cloneShips(board.ships),
    shots: cloneShots(board.shots),
    grid,
  };
}

function buildPublicBoardView(
  board: BattleshipInternalBoard,
  revealAllShips: boolean,
): BattleshipPublicBoardView {
  const summary = computeFleetSummary(board);
  return {
    ...summary,
    shots: cloneShots(board.shots),
    sunkShips: cloneShips(board.ships.filter((s) => s.sunk)),
    ships: revealAllShips ? cloneShips(board.ships) : null,
  };
}

function resetToLobby(state: BattleshipState, players: readonly PartyPlayer[]): void {
  state.phase = 'lobby';
  state.turnPlayerId = null;
  state.winnerId = null;
  state.ready = {};
  state.boards = {};
  state.lastShot = null;
  state.phaseStartedAtMs = null;
  syncSeatsInLobby(state, players);
}

export const battleshipEngine: PartyGameEngine<BattleshipState> = {
  gameId: 'battleship',

  createInitialState(): BattleshipState {
    return {
      phase: 'lobby',
      p1Id: null,
      p2Id: null,
      startingSeat: 'p1',
      turnPlayerId: null,
      winnerId: null,
      ready: {},
      boards: {},
      stats: {},
      lastShot: null,
      matchNumber: 0,
      phaseStartedAtMs: null,
    };
  },

  onPlayersChanged(state, players): void {
    if (state.phase === 'lobby') {
      syncSeatsInLobby(state, players);
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'start': {
        if (!isHost) return { ok: false, error: 'Начать дуэль может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Матч уже начат.' };
        }
        return beginSetupPhase(state, players, nowMs, pushSystemChat);
      }

      case 'randomize_fleet': {
        if (state.phase !== 'setup') {
          return { ok: false, error: 'Перемешать флот можно только в фазе расстановки.' };
        }
        if (playerId !== state.p1Id && playerId !== state.p2Id) {
          return { ok: false, error: 'Зрители не управляют флотом.', status: 403 };
        }
        state.boards[playerId] = createBoardWithRandomFleet();
        state.ready[playerId] = false;
        return { ok: true };
      }

      case 'place_fleet': {
        if (state.phase !== 'setup') {
          return { ok: false, error: 'Расставлять корабли можно только в фазе расстановки.' };
        }
        if (playerId !== state.p1Id && playerId !== state.p2Id) {
          return { ok: false, error: 'Зрители не управляют флотом.', status: 403 };
        }
        const validated = validateFleetPlacement(payload['ships']);
        if (!validated.ok) return validated;
        state.boards[playerId] = {
          ships: validated.ships,
          shots: createEmptyShotsGrid(),
          shotsTaken: 0,
          hitsReceived: 0,
        };
        state.ready[playerId] = false;
        return { ok: true };
      }

      case 'toggle_ready': {
        if (state.phase !== 'setup') {
          return { ok: false, error: 'Готовность переключается только во время расстановки.' };
        }
        if (playerId !== state.p1Id && playerId !== state.p2Id) {
          return { ok: false, error: 'Только участники дуэли могут подтвердить готовность.', status: 403 };
        }
        if (!state.p1Id || !state.p2Id) {
          return { ok: false, error: 'Недостаточно игроков для боя.' };
        }

        const nextReady = !Boolean(state.ready[playerId]);
        state.ready[playerId] = nextReady;

        if (state.ready[state.p1Id] && state.ready[state.p2Id]) {
          state.phase = 'playing';
          state.phaseStartedAtMs = nowMs;
          const starterId = state.startingSeat === 'p1' ? state.p1Id : state.p2Id;
          state.turnPlayerId = starterId;
          const starter = players.find((p) => p.playerId === starterId);
          pushSystemChat(
            `⚓ Оба флота готовы! Бой начинается — первый залп за ${starter?.avatar ?? ''} ${starter?.name ?? 'капитаном'}!`,
          );
        }

        return { ok: true };
      }

      case 'fire': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Сейчас нельзя открывать огонь.' };
        }
        if (playerId !== state.p1Id && playerId !== state.p2Id) {
          return { ok: false, error: 'Зрители не могут стрелять.', status: 403 };
        }
        if (state.turnPlayerId !== playerId) {
          return { ok: false, error: 'Сейчас ход соперника!' };
        }

        const x = Number(payload['x']);
        const y = Number(payload['y']);
        if (!inBounds(x, y)) {
          return { ok: false, error: 'Координаты выстрела должны быть от 0 до 9.' };
        }

        const targetId = playerId === state.p1Id ? state.p2Id : state.p1Id;
        if (!targetId) {
          return { ok: false, error: 'Соперник не найден.' };
        }
        const targetBoard = state.boards[targetId];
        if (!targetBoard) {
          return { ok: false, error: 'Поле соперника не инициализировано.' };
        }

        if (targetBoard.shots[y]![x] !== null) {
          return { ok: false, error: 'В эту клетку уже стреляли!' };
        }

        const shooterStats = ensureStats(state, playerId);
        shooterStats.shotsFired += 1;
        targetBoard.shotsTaken += 1;

        const shooter = players.find((p) => p.playerId === playerId);
        const shooterLabel = shooter ? `${shooter.avatar} ${shooter.name}` : 'Капитан';
        const coordText = formatCoord(x, y);

        const hitShip = targetBoard.ships.find((ship) =>
          ship.cells.some((c) => c.x === x && c.y === y),
        );

        if (!hitShip) {
          targetBoard.shots[y]![x] = 'miss';
          state.lastShot = {
            shooterId: playerId,
            targetId,
            x,
            y,
            result: 'miss',
            sunkShipSize: null,
            ts: nowMs,
          };
          state.turnPlayerId = targetId;
          return { ok: true };
        }

        // Попадание!
        targetBoard.shots[y]![x] = 'hit';
        targetBoard.hitsReceived += 1;
        shooterStats.hits += 1;

        const allCellsHit = hitShip.cells.every((c) => {
          const st = targetBoard.shots[c.y]![c.x];
          return st === 'hit' || st === 'sunk';
        });

        let shotResult: BattleshipShotState = 'hit';
        let sunkShipSize: number | null = null;

        if (allCellsHit) {
          hitShip.sunk = true;
          shotResult = 'sunk';
          sunkShipSize = hitShip.size;
          shooterStats.shipsSunk += 1;

          // Отмечаем все клетки потопленного корабля как 'sunk' и автоматически обводим ореолом 'miss'
          for (const c of hitShip.cells) {
            targetBoard.shots[c.y]![c.x] = 'sunk';
          }
          for (const c of hitShip.cells) {
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = c.x + dx;
                const ny = c.y + dy;
                if (inBounds(nx, ny) && targetBoard.shots[ny]![nx] === null) {
                  targetBoard.shots[ny]![nx] = 'miss';
                }
              }
            }
          }

          pushSystemChat(
            `💥 ${shooterLabel} потопил ${hitShip.size}-палубный корабль (${coordText})!`,
            'guess_ok',
          );
        } else {
          pushSystemChat(`🔥 ${shooterLabel} попал по ${coordText}! Право дополнительного выстрела!`);
        }

        state.lastShot = {
          shooterId: playerId,
          targetId,
          x,
          y,
          result: shotResult,
          sunkShipSize,
          ts: nowMs,
        };

        const allFleetSunk = targetBoard.ships.every((s) => s.sunk);
        if (allFleetSunk) {
          state.phase = 'finished';
          state.winnerId = playerId;
          state.turnPlayerId = null;
          state.phaseStartedAtMs = nowMs;
          shooterStats.wins += 1;
          pushSystemChat(`🏆 Весь флот потоплен! Победитель дуэли — ${shooterLabel}!`, 'guess_ok');
        }
        // Иначе стрелок сохраняет свой ход (state.turnPlayerId остаётся playerId).

        return { ok: true };
      }

      case 'rematch': {
        if (!isHost && playerId !== state.p1Id && playerId !== state.p2Id) {
          return { ok: false, error: 'Начать реванш может только хост или участник дуэли.', status: 403 };
        }
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после окончания боя.' };
        }
        state.startingSeat = state.startingSeat === 'p1' ? 'p2' : 'p1';
        return beginSetupPhase(state, players, nowMs, pushSystemChat);
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        if (state.phase === 'lobby') return { ok: true };
        resetToLobby(state, players);
        pushSystemChat('🔄 Комната возвращена в лобби Морского боя.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие Морского боя: ${action}` };
    }
  },

  sanitizeForPlayer(state, playerId, players): BattleshipSanitizedState {
    const myRole: BattleshipRole =
      playerId !== null && playerId === state.p1Id
        ? 'p1'
        : playerId !== null && playerId === state.p2Id
          ? 'p2'
          : 'spectator';

    const opponentId =
      myRole === 'p1' ? state.p2Id : myRole === 'p2' ? state.p1Id : null;

    const isFinished = state.phase === 'finished';

    // Античит: myBoard (с неповреждёнными кораблями) видна ТОЛЬКО владельцу (p1 или p2).
    const myInternalBoard =
      myRole !== 'spectator' && playerId ? state.boards[playerId] ?? null : null;
    const myBoard = myInternalBoard ? buildOwnerBoardView(myInternalBoard) : null;

    // Античит: opponentBoard НИКОГДА не раскрывает непотопленные корабли соперника до фазы 'finished'!
    const oppInternalBoard = opponentId ? state.boards[opponentId] ?? null : null;
    const opponentBoard = oppInternalBoard
      ? buildPublicBoardView(oppInternalBoard, isFinished)
      : null;

    const boards: Record<string, BattleshipPublicBoardView> = {};
    for (const seatId of [state.p1Id, state.p2Id]) {
      if (!seatId) continue;
      const b = state.boards[seatId];
      if (!b) continue;
      const canSeeShips = isFinished || (playerId !== null && playerId === seatId);
      boards[seatId] = buildPublicBoardView(b, canSeeShips);
    }

    const duelists: BattleshipDuelistPublic[] = [];
    const seatEntries: Array<{ seat: 'p1' | 'p2'; id: string | null }> = [
      { seat: 'p1', id: state.p1Id },
      { seat: 'p2', id: state.p2Id },
    ];
    for (const { seat, id } of seatEntries) {
      if (!id) continue;
      const p = players.find((item) => item.playerId === id);
      const st = state.stats[id] ?? emptyStats();
      const accuracyPct =
        st.shotsFired > 0 ? Math.round((st.hits / st.shotsFired) * 100) : 0;
      duelists.push({
        playerId: id,
        seat,
        name: p?.name ?? (seat === 'p1' ? 'Игрок 1' : 'Игрок 2'),
        avatar: p?.avatar ?? '🚢',
        color: p?.color ?? (seat === 'p1' ? '#38bdf8' : '#ff4d6d'),
        connected: (p?.connectedCount ?? 0) > 0,
        ready: Boolean(state.ready[id]),
        shotsFired: st.shotsFired,
        hits: st.hits,
        accuracyPct,
        shipsSunk: st.shipsSunk,
        wins: st.wins,
      });
    }

    const spectatorIds = players
      .filter((p) => p.playerId !== state.p1Id && p.playerId !== state.p2Id)
      .map((p) => p.playerId);

    return {
      phase: state.phase,
      boardSize: BATTLESHIP_BOARD_SIZE,
      fleetSizes: BATTLESHIP_FLEET_SIZES,
      p1Id: state.p1Id,
      p2Id: state.p2Id,
      myRole,
      opponentId,
      turnPlayerId: state.turnPlayerId,
      isMyTurn: state.phase === 'playing' && playerId !== null && state.turnPlayerId === playerId,
      winnerId: state.winnerId,
      ready: { ...state.ready },
      myReady: playerId !== null ? Boolean(state.ready[playerId]) : false,
      matchNumber: state.matchNumber,
      phaseStartedAtMs: state.phaseStartedAtMs,
      lastShot: state.lastShot ? { ...state.lastShot } : null,
      duelists,
      spectatorIds,
      myBoard,
      opponentBoard,
      boards,
    };
  },
};
