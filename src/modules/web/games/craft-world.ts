import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { SERVER_CREDIT } from '../art.js';
import { defaultProjectRoot, defaultPublicRoot, scanModelInventory } from '../models.js';
import { escape } from '../render.js';
import { formatPartySse, PARTY_COLORS } from './hub-core.js';

export interface CraftWorldBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly sizeX: number;
  readonly sizeY: number;
  readonly sizeZ: number;
}

export const CRAFT_WORLD_BOUNDS: CraftWorldBounds = {
  minX: -32,
  maxX: 31,
  minY: 0,
  maxY: 23,
  minZ: -32,
  maxZ: 31,
  sizeX: 64,
  sizeY: 24,
  sizeZ: 64,
};

export const CRAFT_MAX_EDITS = 25_000;
const SAVE_DEBOUNCE_MS = 5_000;
const HEARTBEAT_MS = 20_000;
const PLAYER_STALE_MS = 35_000;
const MAX_CRAFT_CHAT = 50;
const BLOCK_RATE_WINDOW_MS = 1_000;
const BLOCK_RATE_MAX_PER_SEC = 24;

export interface CraftBlockMeta {
  readonly id: number;
  readonly name: string;
  readonly key: string;
  readonly hex: string;
}

export const CRAFT_BLOCKS: readonly CraftBlockMeta[] = [
  { id: 1, name: 'Трава', key: '1', hex: '#59a638' },
  { id: 2, name: 'Земля', key: '2', hex: '#865c3a' },
  { id: 3, name: 'Камень', key: '3', hex: '#7f858d' },
  { id: 4, name: 'Доски', key: '4', hex: '#b68751' },
  { id: 5, name: 'Кирпич', key: '5', hex: '#a94b3b' },
  { id: 6, name: 'Стекло', key: '6', hex: '#7de3f7' },
  { id: 7, name: 'Золото', key: '7', hex: '#f4c63d' },
  { id: 8, name: 'Алмаз', key: '8', hex: '#3ee6e0' },
  { id: 9, name: 'Светящийся камень', key: '9', hex: '#ffe07d' },
  { id: 10, name: 'Листва', key: '0', hex: '#388e3c' },
];

export interface CraftPlayerState {
  playerId: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  ry: number;
  rx: number;
  lastSeenMs: number;
}

export interface CraftChatMessage {
  id: string;
  playerId: string;
  name: string;
  color: string;
  text: string;
  ts: number;
}

export type CraftDiffTuple = [number, number, number, number];

export interface CraftWorldRouteOptions {
  dataDir?: string;
  publicBaseUrl?: string;
}

interface CraftSseClient {
  playerId: string | null;
  write(chunk: string): void;
  close(): void;
}

interface PersistedCraftFile {
  version: number;
  updatedAt: string;
  diffs: Record<string, number>;
}

const SAFE_HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
const COORD_KEY_RE = /^(-?\d+),(\d+),(-?\d+)$/;

function cleanCraftNick(raw: string | undefined): string {
  const cleaned = (raw ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 22);
  return cleaned || 'Строитель';
}

function cleanCraftColor(raw: string | undefined, fallbackIdx = 0): string {
  if (raw && SAFE_HEX_COLOR_RE.test(raw.trim())) return raw.trim().toLowerCase();
  return PARTY_COLORS[fallbackIdx % PARTY_COLORS.length] ?? '#38bdf8';
}

function isInWorldBounds(x: number, y: number, z: number): boolean {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    Number.isInteger(z) &&
    x >= CRAFT_WORLD_BOUNDS.minX &&
    x <= CRAFT_WORLD_BOUNDS.maxX &&
    y >= CRAFT_WORLD_BOUNDS.minY &&
    y <= CRAFT_WORLD_BOUNDS.maxY &&
    z >= CRAFT_WORLD_BOUNDS.minZ &&
    z <= CRAFT_WORLD_BOUNDS.maxZ
  );
}

function gridIndex(x: number, y: number, z: number): number {
  return (
    (y * CRAFT_WORLD_BOUNDS.sizeZ + (z - CRAFT_WORLD_BOUNDS.minZ)) * CRAFT_WORLD_BOUNDS.sizeX +
    (x - CRAFT_WORLD_BOUNDS.minX)
  );
}

function hash2(x: number, z: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computeTerrainHeight(x: number, z: number): number {
  let h =
    5.6 +
    Math.sin(x * 0.11) * 1.9 +
    Math.cos(z * 0.11 + 0.6) * 1.8 +
    Math.sin((x + z) * 0.07) * 1.45 +
    Math.cos((x - z) * 0.17) * 0.65;

  // Центральная площадь спавна вокруг (0, 0)
  const distSpawn = Math.hypot(x, z);
  if (distSpawn <= 5.2) {
    h = 5;
  } else if (distSpawn < 11) {
    const t = smoothstep(5.2, 11, distSpawn);
    h = 5 * (1 - t) + h * t;
  }

  // Пруд в северо-восточной части острова (14, -12)
  const distPond = Math.hypot(x - 14, z + 12);
  if (distPond < 8.2) {
    const t = 1 - smoothstep(1.8, 8.2, distPond);
    h = h * (1 - t) + 1.9 * t;
  }

  // Плавный край острова на периметре
  const edgeDist = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
  if (edgeDist > 26.5) {
    const t = smoothstep(26.5, 31.8, edgeDist);
    h -= t * 2.6;
  }

  return Math.max(2, Math.min(13, Math.round(h)));
}

/**
 * Детерминированный генератор базового рельефа GigaCraft 64×24×64:
 * холмы, центральная площадь спавна, пруд с пирсом и роща деревьев.
 * Идентичный алгоритм используется и на сервере, и в браузере.
 */
export function generateCraftBaseGrid(): Uint8Array {
  const { minX, maxX, minZ, maxZ, sizeX, sizeY, sizeZ } = CRAFT_WORLD_BOUNDS;
  const grid = new Uint8Array(sizeX * sizeY * sizeZ);
  const surfaceMap = new Uint8Array(sizeX * sizeZ);

  const setBlock = (x: number, y: number, z: number, id: number): void => {
    if (!isInWorldBounds(x, y, z)) return;
    grid[gridIndex(x, y, z)] = id;
  };

  for (let z = minZ; z <= maxZ; z++) {
    for (let x = minX; x <= maxX; x++) {
      const sy = computeTerrainHeight(x, z);
      surfaceMap[(z - minZ) * sizeX + (x - minX)] = sy;
      const distPond = Math.hypot(x - 14, z + 12);
      const inPlaza = Math.abs(x) <= 4 && Math.abs(z) <= 4;

      for (let y = 0; y <= sy; y++) {
        let blockId = 3; // Камень
        if (y === 0) {
          blockId = 3;
        } else if (y === sy) {
          if (inPlaza) {
            if (x === 0 && z === 0) blockId = 8; // Алмазный центр
            else if (Math.abs(x) === 4 && Math.abs(z) === 4) blockId = 7; // Золотые углы
            else if (x === 0 || z === 0) blockId = 4; // Деревянные дорожки
            else blockId = 3; // Каменная плитка
          } else if (distPond < 6.8 && sy <= 3) {
            const h = hash2(x, z);
            if (sy === 2 && h % 29 === 0) blockId = 8;
            else if (sy === 2 && h % 19 === 0) blockId = 7;
            else blockId = 2;
          } else if (sy >= 10) {
            blockId = 3; // Каменная вершина холма
          } else {
            blockId = 1; // Трава
          }
        } else if (y >= sy - 2 && !inPlaza) {
          blockId = 2; // Земля
        } else {
          blockId = 3; // Камень
        }
        setBlock(x, y, z, blockId);
      }
    }
  }

  // Фонари на 4 углах площади спавна
  for (const sx of [-4, 4]) {
    for (const sz of [-4, 4]) {
      setBlock(sx, 6, sz, 9); // Светящийся камень
    }
  }

  // Уютный деревянный пирс у пруда
  for (let px = 6; px <= 9; px++) {
    setBlock(px, 4, -12, 4);
    setBlock(px, 4, -11, 4);
  }
  setBlock(9, 5, -12, 9);

  // Детерминированные деревья по сетке секторов
  for (let sz = -27; sz <= 24; sz += 7) {
    for (let sx = -27; sx <= 24; sx += 7) {
      const h = hash2(sx * 3 + 17, sz * 5 - 31);
      if (h % 5 === 0) continue; // Солнечные поляны
      const tx = sx + (h % 5);
      const tz = sz + ((h >>> 4) % 5);
      if (tx < -28 || tx > 27 || tz < -28 || tz > 27) continue;
      if (Math.hypot(tx, tz) < 8.5) continue;
      if (Math.hypot(tx - 14, tz + 12) < 9.2) continue;

      const sy = surfaceMap[(tz - minZ) * sizeX + (tx - minX)] ?? 5;
      if (grid[gridIndex(tx, sy, tz)] !== 1 || sy > 11) continue;

      const trunkH = 3 + ((h >>> 8) & 1);
      for (let ty = 1; ty <= trunkH; ty++) {
        setBlock(tx, sy + ty, tz, 4);
      }
      const topY = sy + trunkH;
      for (let ly = topY; ly <= topY + 1; ly++) {
        for (let dz = -2; dz <= 2; dz++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            if (dx === 0 && dz === 0 && ly === topY) continue;
            if (grid[gridIndex(tx + dx, ly, tz + dz)] === 0) {
              setBlock(tx + dx, ly, tz + dz, 10);
            }
          }
        }
      }
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (Math.abs(dx) + Math.abs(dz) > 1) continue;
          if (grid[gridIndex(tx + dx, topY + 2, tz + dz)] === 0) {
            setBlock(tx + dx, topY + 2, tz + dz, 10);
          }
        }
      }
    }
  }

  return grid;
}

export class CraftWorldManager {
  private readonly baseGrid: Uint8Array;
  private readonly diffs = new Map<string, number>();
  private readonly players = new Map<string, CraftPlayerState>();
  private readonly clients = new Set<CraftSseClient>();
  private readonly chat: CraftChatMessage[] = [];
  private readonly blockRate = new Map<string, { windowStartMs: number; count: number }>();
  private saveFilePath: string;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly cleanupTimer: ReturnType<typeof setInterval>;
  private saveInFlight: Promise<void> | null = null;
  private dirty = false;
  private readOnlyFs = false;

  constructor(dataDir?: string) {
    const resolvedDir = dataDir ? resolve(dataDir) : resolve(defaultProjectRoot(), 'data');
    this.saveFilePath = join(resolvedDir, 'gigacraft-world.json');
    this.baseGrid = generateCraftBaseGrid();
    this.loadSync();

    this.cleanupTimer = setInterval(() => this.evictStalePlayers(), 15_000);
    this.cleanupTimer.unref?.();
  }

  get editCount(): number {
    return this.diffs.size;
  }

  get onlinePlayerCount(): number {
    return this.players.size;
  }

  getBaseBlock(x: number, y: number, z: number): number {
    if (!isInWorldBounds(x, y, z)) return 0;
    return this.baseGrid[gridIndex(x, y, z)] ?? 0;
  }

  getBlock(x: number, y: number, z: number): number {
    if (!isInWorldBounds(x, y, z)) return 0;
    const key = `${x},${y},${z}`;
    const diff = this.diffs.get(key);
    return diff !== undefined ? diff : (this.baseGrid[gridIndex(x, y, z)] ?? 0);
  }

  getDiffTuples(): CraftDiffTuple[] {
    const out: CraftDiffTuple[] = [];
    for (const [key, blockId] of this.diffs) {
      const m = COORD_KEY_RE.exec(key);
      if (!m) continue;
      out.push([Number(m[1]), Number(m[2]), Number(m[3]), blockId]);
    }
    return out;
  }

  getSnapshot() {
    return {
      worldBounds: CRAFT_WORLD_BOUNDS,
      diffs: this.getDiffTuples(),
      players: [...this.players.values()],
      chat: [...this.chat],
      editCount: this.diffs.size,
      maxEdits: CRAFT_MAX_EDITS,
      serverNowMs: Date.now(),
    };
  }

  attachClient(client: CraftSseClient, initialPlayer?: { playerId: string; name?: string | undefined; color?: string | undefined }) {
    this.clients.add(client);
    if (initialPlayer && initialPlayer.playerId) {
      const pid = initialPlayer.playerId.trim().slice(0, 48);
      if (pid) {
        const existing = this.players.get(pid);
        if (existing) {
          existing.lastSeenMs = Date.now();
          if (initialPlayer.name) existing.name = cleanCraftNick(initialPlayer.name);
          if (initialPlayer.color) existing.color = cleanCraftColor(initialPlayer.color);
        } else {
          const p: CraftPlayerState = {
            playerId: pid,
            name: cleanCraftNick(initialPlayer.name),
            color: cleanCraftColor(initialPlayer.color, this.players.size),
            x: 0.5,
            y: 6.02,
            z: 3.5,
            ry: 0,
            rx: 0,
            lastSeenMs: Date.now(),
          };
          this.players.set(pid, p);
          this.broadcast('player_join', p, pid);
        }
      }
    }
    return this.getSnapshot();
  }

  detachClient(client: CraftSseClient): void {
    if (!this.clients.delete(client)) return;
    if (client.playerId) {
      const stillConnected = [...this.clients].some((c) => c.playerId === client.playerId);
      if (!stillConnected && this.players.delete(client.playerId)) {
        this.broadcast('player_leave', { playerId: client.playerId });
      }
    }
  }

  setBlock(input: {
    playerId: string;
    x: number;
    y: number;
    z: number;
    blockId: number;
  }):
    | { ok: true; x: number; y: number; z: number; blockId: number; editCount: number }
    | { ok: false; error: string; status: number } {
    const { playerId, x, y, z, blockId } = input;
    if (!isInWorldBounds(x, y, z)) {
      return { ok: false, error: 'Блок выходит за границы острова (64×24×64).', status: 400 };
    }
    if (!Number.isInteger(blockId) || blockId < 0 || blockId > 10) {
      return { ok: false, error: 'Некорректный ID блока (допустимо 0..10).', status: 400 };
    }

    const now = Date.now();
    const bucket = this.blockRate.get(playerId);
    if (!bucket || now - bucket.windowStartMs >= BLOCK_RATE_WINDOW_MS) {
      this.blockRate.set(playerId, { windowStartMs: now, count: 1 });
    } else {
      bucket.count += 1;
      if (bucket.count > BLOCK_RATE_MAX_PER_SEC) {
        return { ok: false, error: 'Слишком быстро! Сбавь темп строительства.', status: 429 };
      }
    }

    const key = `${x},${y},${z}`;
    const baseVal = this.baseGrid[gridIndex(x, y, z)] ?? 0;
    const prevVal = this.diffs.get(key) ?? baseVal;

    if (blockId === prevVal) {
      return { ok: true, x, y, z, blockId, editCount: this.diffs.size };
    }

    if (blockId === baseVal) {
      this.diffs.delete(key);
    } else {
      if (!this.diffs.has(key) && this.diffs.size >= CRAFT_MAX_EDITS) {
        return {
          ok: false,
          error: `Достигнут лимит изменений мира (${CRAFT_MAX_EDITS.toLocaleString('ru-RU')} блоков).`,
          status: 409,
        };
      }
      this.diffs.set(key, blockId);
    }

    this.scheduleSave();
    this.broadcast('block', { x, y, z, blockId, playerId, editCount: this.diffs.size });
    return { ok: true, x, y, z, blockId, editCount: this.diffs.size };
  }

  updatePlayerMove(input: {
    playerId: string;
    name: string;
    color?: string | undefined;
    x: number;
    y: number;
    z: number;
    ry: number;
    rx?: number | undefined;
  }): CraftPlayerState {
    const pid = input.playerId.trim().slice(0, 48);
    const existing = this.players.get(pid);
    const isNew = !existing;
    const clamp = (v: number, lo: number, hi: number): number =>
      Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0;

    const state: CraftPlayerState = {
      playerId: pid,
      name: cleanCraftNick(input.name),
      color: cleanCraftColor(input.color ?? existing?.color, this.players.size),
      x: Math.round(clamp(input.x, -48, 48) * 100) / 100,
      y: Math.round(clamp(input.y, -8, 48) * 100) / 100,
      z: Math.round(clamp(input.z, -48, 48) * 100) / 100,
      ry: Math.round(clamp(input.ry, -1000, 1000) * 1000) / 1000,
      rx: Math.round(clamp(input.rx ?? 0, -1.6, 1.6) * 1000) / 1000,
      lastSeenMs: Date.now(),
    };
    this.players.set(pid, state);
    this.broadcast(isNew ? 'player_join' : 'player_move', state, pid);
    return state;
  }

  postChat(input: {
    playerId: string;
    name?: string | undefined;
    color?: string | undefined;
    text: string;
  }): { ok: true; message: CraftChatMessage } | { ok: false; error: string; status: number } {
    const pid = input.playerId.trim().slice(0, 48);
    const text = input.text.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 180);
    if (!text) return { ok: false, error: 'Пустое сообщение.', status: 400 };

    const existing = this.players.get(pid);
    const msg: CraftChatMessage = {
      id: randomBytes(4).toString('hex'),
      playerId: pid,
      name: cleanCraftNick(input.name ?? existing?.name),
      color: cleanCraftColor(input.color ?? existing?.color),
      text,
      ts: Date.now(),
    };
    this.chat.push(msg);
    if (this.chat.length > MAX_CRAFT_CHAT) {
      this.chat.splice(0, this.chat.length - MAX_CRAFT_CHAT);
    }
    this.broadcast('chat', msg);
    return { ok: true, message: msg };
  }

  private broadcast(event: string, data: unknown, excludePlayerId?: string): void {
    const chunk = formatPartySse(event, data);
    for (const client of [...this.clients]) {
      if (excludePlayerId && client.playerId === excludePlayerId) continue;
      client.write(chunk);
    }
  }

  private evictStalePlayers(): void {
    const now = Date.now();
    const connectedIds = new Set<string>();
    for (const c of this.clients) {
      if (c.playerId) connectedIds.add(c.playerId);
    }
    for (const [pid, p] of this.players) {
      if (!connectedIds.has(pid) && now - p.lastSeenMs > PLAYER_STALE_MS) {
        this.players.delete(pid);
        this.broadcast('player_leave', { playerId: pid });
      }
    }
    for (const [pid, bucket] of this.blockRate) {
      if (now - bucket.windowStartMs > 10_000) this.blockRate.delete(pid);
    }
  }

  private loadFromFileSync(filePath: string): void {
    if (!existsSync(filePath)) return;
    const raw = readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedCraftFile> | null;
    if (!parsed || typeof parsed !== 'object' || !parsed.diffs || typeof parsed.diffs !== 'object') {
      return;
    }
    for (const [key, val] of Object.entries(parsed.diffs)) {
      if (this.diffs.size >= CRAFT_MAX_EDITS) break;
      const m = COORD_KEY_RE.exec(key);
      if (!m) continue;
      const x = Number(m[1]);
      const y = Number(m[2]);
      const z = Number(m[3]);
      const blockId = Number(val);
      if (!isInWorldBounds(x, y, z)) continue;
      if (!Number.isInteger(blockId) || blockId < 0 || blockId > 10) continue;
      if (blockId !== (this.baseGrid[gridIndex(x, y, z)] ?? 0)) {
        this.diffs.set(`${x},${y},${z}`, blockId);
      }
    }
  }

  private loadSync(): void {
    try {
      this.loadFromFileSync(this.saveFilePath);
    } catch (err) {
      const code = err && typeof err === 'object' ? (err as { code?: unknown }).code : undefined;
      if (code === 'EACCES' || code === 'EROFS' || code === 'EPERM') {
        const fallbackPath = join(tmpdir(), 'gigacraft-data', 'gigacraft-world.json');
        if (resolve(this.saveFilePath) !== resolve(fallbackPath)) {
          this.saveFilePath = fallbackPath;
          try {
            this.loadFromFileSync(this.saveFilePath);
          } catch {
            // Изящный fallback в память, если резервный файл недоступен.
          }
        }
      }
      // Изящный fallback в память, если файл повреждён или недоступен.
    }
  }

  private scheduleSave(): void {
    this.dirty = true;
    if (this.readOnlyFs || this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.flushSave();
    }, SAVE_DEBOUNCE_MS);
    this.saveTimer.unref?.();
  }

  async flushSave(): Promise<void> {
    if (!this.dirty || this.readOnlyFs) return;
    if (this.saveInFlight) {
      await this.saveInFlight;
      if (!this.dirty) return;
    }

    this.dirty = false;
    const obj: Record<string, number> = {};
    for (const [k, v] of this.diffs) obj[k] = v;
    const payload: PersistedCraftFile = {
      version: 1,
      updatedAt: new Date().toISOString(),
      diffs: obj,
    };
    const serialized = JSON.stringify(payload);

    const writeWorldFile = async (targetPath: string): Promise<void> => {
      const dir = dirname(targetPath);
      await mkdir(dir, { recursive: true });
      const tmpPath = `${targetPath}.tmp`;
      await writeFile(tmpPath, serialized, 'utf8');
      try {
        await rename(tmpPath, targetPath);
      } catch {
        await writeFile(targetPath, serialized, 'utf8');
      }
    };

    const task = (async () => {
      try {
        await writeWorldFile(this.saveFilePath);
      } catch (err) {
        const code = err && typeof err === 'object' ? (err as { code?: unknown }).code : undefined;
        const isPermErr = code === 'EACCES' || code === 'EROFS' || code === 'EPERM';
        const fallbackPath = join(tmpdir(), 'gigacraft-data', 'gigacraft-world.json');
        if (isPermErr && resolve(this.saveFilePath) !== resolve(fallbackPath)) {
          this.saveFilePath = fallbackPath;
          try {
            await writeWorldFile(this.saveFilePath);
            return;
          } catch {
            // Резервный каталог в os.tmpdir() тоже недоступен — переходим в память.
          }
        }
        // Если ФС доступна только для чтения — продолжаем работать в оперативной памяти.
        this.readOnlyFs = true;
      }
    })();

    this.saveInFlight = task;
    try {
      await task;
    } finally {
      if (this.saveInFlight === task) this.saveInFlight = null;
    }
  }

  async destroy(): Promise<void> {
    clearInterval(this.cleanupTimer);
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    for (const c of [...this.clients]) c.close();
    this.clients.clear();
    await this.flushSave();
  }
}

function buildCraftImportMap(): string {
  const publicVendorThree = join(defaultPublicRoot(), 'vendor', 'three.module.min.js');
  const inv = scanModelInventory();
  const threeUrl = existsSync(publicVendorThree)
    ? '/models/vendor/three.module.min.js'
    : inv.hasLocalThree
      ? '/vendor/three/build/three.module.js'
      : 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
  return `<script type="importmap">${JSON.stringify({ imports: { three: threeUrl } })}</script>`;
}

const CRAFT_PAGE_CSS = `
:root {
  --bg: #070b17;
  --panel: rgba(10, 16, 32, 0.84);
  --line: rgba(255, 255, 255, 0.14);
  --ink: #f5f7ff;
  --muted: #9eb2cf;
  --ac: #84cc16;
  --ac2: #06b6d4;
  --display: 'Unbounded', 'Inter', sans-serif;
  --body: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
  background: #0a1426; color: var(--ink); font-family: var(--body);
  user-select: none; -webkit-user-select: none;
}
a { color: inherit; text-decoration: none; }
button, input { font: inherit; color: inherit; }
#craftCanvas {
  position: fixed; inset: 0; width: 100%; height: 100%; display: block;
  cursor: crosshair;
}

/* ── Прицел в центре экрана ── */
.cr-crosshair {
  position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
  width: 20px; height: 20px; pointer-events: none; z-index: 15; opacity: 0.9;
}
.cr-crosshair::before, .cr-crosshair::after {
  content: ''; position: absolute; background: rgba(255,255,255,0.92);
  box-shadow: 0 0 4px rgba(0,0,0,0.85);
}
.cr-crosshair::before { left: 9px; top: 2px; width: 2px; height: 16px; }
.cr-crosshair::after { top: 9px; left: 2px; height: 2px; width: 16px; }

/* ── Верхний HUD ── */
.cr-hud-top {
  position: fixed; top: 12px; left: 12px; right: 12px; z-index: 20;
  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
  pointer-events: none;
}
.cr-pill-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; pointer-events: auto; }
.cr-pill {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 6px 12px; border-radius: 12px;
  background: rgba(8, 13, 27, 0.72); backdrop-filter: blur(12px);
  border: 1px solid var(--line); font-size: 12px; font-weight: 700;
  box-shadow: 0 8px 22px rgba(0,0,0,0.32);
}
.cr-pill-brand {
  font-family: var(--display); font-size: 12px; letter-spacing: 0.03em;
  border-color: rgba(132, 204, 22, 0.45);
  background: linear-gradient(135deg, rgba(22, 46, 8, 0.86), rgba(7, 42, 54, 0.86));
}
.cr-pill-mono { font-family: var(--mono); color: #bae6fd; font-size: 11.5px; }
.cr-pill-btn {
  cursor: pointer; transition: transform 0.12s, border-color 0.15s, background 0.15s;
}
.cr-pill-btn:hover { border-color: var(--ac); background: rgba(132, 204, 22, 0.22); transform: translateY(-1px); }
.cr-fly-badge {
  display: none; color: #fde047; border-color: rgba(250, 204, 21, 0.55);
  background: rgba(66, 44, 7, 0.82);
}
.cr-fly-badge.on { display: inline-flex; }

/* ── Мини-чат ── */
.cr-chat-wrap {
  position: fixed; left: 14px; bottom: 92px; width: min(370px, calc(100vw - 28px));
  z-index: 25; display: flex; flex-direction: column; gap: 6px; pointer-events: none;
}
.cr-chat-log {
  display: flex; flex-direction: column; gap: 4px; max-height: 210px;
  overflow-y: auto; padding-right: 4px;
}
.cr-chat-msg {
  align-self: flex-start; max-width: 100%; word-break: break-word;
  padding: 5px 10px; border-radius: 10px; font-size: 12.5px; line-height: 1.35;
  background: rgba(7, 11, 23, 0.68); backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.08);
}
.cr-chat-form { display: none; gap: 6px; pointer-events: auto; }
.cr-chat-form.open { display: flex; }
.cr-chat-input {
  flex: 1; padding: 8px 11px; border-radius: 10px; outline: none;
  background: rgba(7, 11, 23, 0.9); border: 1px solid rgba(132, 204, 22, 0.6);
  color: #fff; font-size: 13px;
}
.cr-chat-send {
  padding: 8px 13px; border-radius: 10px; border: 1px solid rgba(132, 204, 22, 0.6);
  background: rgba(132, 204, 22, 0.25); font-weight: 700; cursor: pointer;
}

/* ── Хотбар 10 блоков ── */
.cr-hotbar-wrap {
  position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%);
  z-index: 22; display: flex; flex-direction: column; align-items: center; gap: 6px;
}
.cr-block-label {
  padding: 3px 11px; border-radius: 999px; font-size: 12px; font-weight: 700;
  background: rgba(7, 11, 23, 0.78); border: 1px solid var(--line);
  text-shadow: 0 1px 3px rgba(0,0,0,0.7);
}
.cr-hotbar {
  display: flex; align-items: center; gap: 5px; padding: 6px;
  border-radius: 16px; background: rgba(7, 11, 23, 0.82); backdrop-filter: blur(14px);
  border: 1px solid rgba(255,255,255,0.16); box-shadow: 0 12px 30px rgba(0,0,0,0.45);
}
.cr-slot {
  position: relative; width: 46px; height: 46px; border-radius: 10px;
  border: 2px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.05);
  display: grid; place-items: center; cursor: pointer; padding: 0;
  transition: transform 0.1s, border-color 0.12s, box-shadow 0.12s;
}
.cr-slot:hover { border-color: rgba(255,255,255,0.4); }
.cr-slot.active {
  border-color: #a3e635; background: rgba(132, 204, 22, 0.22);
  transform: translateY(-3px) scale(1.06);
  box-shadow: 0 0 18px rgba(132, 204, 22, 0.55);
}
.cr-slot img {
  width: 30px; height: 30px; image-rendering: pixelated; border-radius: 4px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.55);
}
.cr-slot span {
  position: absolute; top: 2px; left: 4px; font-family: var(--mono);
  font-size: 9.5px; font-weight: 800; color: rgba(255,255,255,0.78);
  text-shadow: 0 1px 2px #000;
}

/* ── Меню паузы / входа ── */
.cr-overlay {
  position: fixed; inset: 0; z-index: 40;
  display: grid; place-items: center; padding: 18px;
  background: radial-gradient(65% 65% at 50% 45%, rgba(12, 25, 48, 0.62), rgba(4, 8, 18, 0.84));
  backdrop-filter: blur(10px);
  transition: opacity 0.2s ease;
}
.cr-overlay.hidden { opacity: 0; pointer-events: none; }
.cr-card {
  width: min(510px, 100%); border-radius: 22px; padding: 24px 24px 20px;
  background: rgba(10, 16, 33, 0.92); border: 1px solid rgba(132, 204, 22, 0.35);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.65);
  display: flex; flex-direction: column; gap: 14px;
}
.cr-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.cr-title {
  margin: 0; font-family: var(--display); font-size: 22px; font-weight: 800;
  background: linear-gradient(90deg, #bef264, #38bdf8);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.cr-badge {
  font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 999px;
  background: rgba(132, 204, 22, 0.16); color: #bef264; border: 1px solid rgba(132, 204, 22, 0.45);
}
.cr-sub { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.5; }
.cr-profile-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cr-name-input {
  flex: 1; min-width: 170px; padding: 10px 13px; border-radius: 12px; outline: none;
  background: rgba(255,255,255,0.06); border: 1px solid var(--line);
  color: #fff; font-weight: 600; font-size: 14px;
}
.cr-name-input:focus { border-color: var(--ac); }
.cr-colors { display: flex; align-items: center; gap: 6px; }
.cr-color-dot {
  width: 24px; height: 24px; border-radius: 50%; border: 2px solid transparent;
  cursor: pointer; padding: 0; transition: transform 0.12s;
}
.cr-color-dot.active { border-color: #fff; transform: scale(1.18); }
.cr-btn-primary {
  width: 100%; padding: 13px 16px; border-radius: 14px; border: none; cursor: pointer;
  font-family: var(--display); font-size: 14px; font-weight: 700; color: #051107;
  background: linear-gradient(135deg, #a3e635, #22d3ee);
  box-shadow: 0 10px 26px rgba(132, 204, 22, 0.35);
  transition: transform 0.12s, filter 0.12s;
}
.cr-btn-primary:hover { transform: translateY(-1px); filter: brightness(1.06); }
.cr-btn-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.cr-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 10px 12px; border-radius: 12px; cursor: pointer; font-size: 13px; font-weight: 700;
  background: rgba(255,255,255,0.07); border: 1px solid var(--line);
  transition: border-color 0.15s, background 0.15s;
}
.cr-btn:hover { border-color: var(--ac2); background: rgba(56, 189, 248, 0.15); }
.cr-keys {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px;
  padding: 11px 13px; border-radius: 14px;
  background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
  font-size: 12px; color: var(--muted);
}
.cr-keys b { color: #e2f5ff; font-family: var(--mono); font-size: 11px; }
.cr-foot { display: flex; justify-content: space-between; font-size: 11px; color: rgba(158, 178, 207, 0.65); }

/* ── Тост-уведомление ── */
.cr-toast {
  position: fixed; top: 64px; left: 50%; transform: translateX(-50%) translateY(-12px);
  z-index: 60; padding: 8px 16px; border-radius: 999px; font-size: 13px; font-weight: 700;
  background: rgba(9, 17, 34, 0.92); border: 1px solid rgba(132, 204, 22, 0.6);
  color: #ecfccb; opacity: 0; pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.cr-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

@media (max-width: 680px) {
  .cr-slot { width: 34px; height: 34px; }
  .cr-slot img { width: 22px; height: 22px; }
  .cr-btn-grid { grid-template-columns: 1fr; }
}
`;

export const CRAFT_CLIENT_SCRIPT = String.raw`(async function () {
  'use strict';

  var MIN_X = -32, MAX_X = 31;
  var MIN_Y = 0, MAX_Y = 23;
  var MIN_Z = -32, MAX_Z = 31;
  var SIZE_X = 64, SIZE_Y = 24, SIZE_Z = 64;
  var TOTAL_CELLS = SIZE_X * SIZE_Y * SIZE_Z;

  var BLOCKS = [
    { id: 1, name: 'Трава', key: '1', hex: '#59a638' },
    { id: 2, name: 'Земля', key: '2', hex: '#865c3a' },
    { id: 3, name: 'Камень', key: '3', hex: '#7f858d' },
    { id: 4, name: 'Доски', key: '4', hex: '#b68751' },
    { id: 5, name: 'Кирпич', key: '5', hex: '#a94b3b' },
    { id: 6, name: 'Стекло', key: '6', hex: '#7de3f7' },
    { id: 7, name: 'Золото', key: '7', hex: '#f4c63d' },
    { id: 8, name: 'Алмаз', key: '8', hex: '#3ee6e0' },
    { id: 9, name: 'Светящийся камень', key: '9', hex: '#ffe07d' },
    { id: 10, name: 'Листва', key: '0', hex: '#388e3c' }
  ];

  var PALETTE = ['#ff4d6d', '#38bdf8', '#facc15', '#34d399', '#a855f7', '#fb923c', '#f472b6', '#22d3ee'];

  var bootEl = document.getElementById('craftBoot');
  var boot = {};
  try { boot = JSON.parse(bootEl ? bootEl.textContent || '{}' : '{}'); } catch (_e) { boot = {}; }

  var canvas = document.getElementById('craftCanvas');
  var overlay = document.getElementById('craftOverlay');
  var playBtn = document.getElementById('craftPlayBtn');
  var inviteBtn = document.getElementById('craftInviteBtn');
  var inviteHudBtn = document.getElementById('craftInviteHudBtn');
  var spawnBtn = document.getElementById('craftSpawnBtn');
  var nameInput = document.getElementById('craftNameInput');
  var colorBar = document.getElementById('craftColors');
  var hotbarEl = document.getElementById('craftHotbar');
  var blockLabelEl = document.getElementById('craftBlockLabel');
  var onlineEl = document.getElementById('craftOnline');
  var coordsEl = document.getElementById('craftCoords');
  var editsEl = document.getElementById('craftEdits');
  var flyBadgeEl = document.getElementById('craftFlyBadge');
  var chatLogEl = document.getElementById('craftChatLog');
  var chatFormEl = document.getElementById('craftChatForm');
  var chatInputEl = document.getElementById('craftChatInput');
  var toastEl = document.getElementById('craftToast');

  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function storageGet(key, fallback) {
    try { return window.localStorage.getItem(key) || fallback; } catch (_e) { return fallback; }
  }
  function storageSet(key, val) {
    try { window.localStorage.setItem(key, val); } catch (_e) {}
  }

  var playerId = storageGet('gigacraft_pid', '');
  if (!playerId) {
    playerId = 'cr_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    storageSet('gigacraft_pid', playerId);
  }
  var playerName = storageGet('gigacraft_name', 'Игрок-' + playerId.slice(-4).toUpperCase());
  var playerColor = storageGet('gigacraft_color', PALETTE[Math.floor(Math.random() * PALETTE.length)]);
  if (nameInput) nameInput.value = playerName;

  function renderColorDots() {
    if (!colorBar) return;
    colorBar.innerHTML = '';
    for (var i = 0; i < PALETTE.length; i++) {
      (function (hex) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cr-color-dot' + (hex.toLowerCase() === playerColor.toLowerCase() ? ' active' : '');
        btn.style.background = hex;
        btn.title = hex;
        btn.addEventListener('click', function () {
          playerColor = hex;
          storageSet('gigacraft_color', hex);
          renderColorDots();
          sendMoveNow(true);
        });
        colorBar.appendChild(btn);
      })(PALETTE[i]);
    }
  }
  renderColorDots();

  if (nameInput) {
    nameInput.addEventListener('change', function () {
      var v = nameInput.value.trim().slice(0, 22);
      if (v) {
        playerName = v;
        storageSet('gigacraft_name', v);
        sendMoveNow(true);
      }
    });
  }

  function copyInviteLink() {
    var shareUrl = boot.publicBaseUrl ? boot.publicBaseUrl.replace(/\/$/, '') + '/games/craft' : window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(function () {
        showToast('🔗 Ссылка на GigaCraft скопирована!');
      }).catch(function () {
        showToast('Ссылка: ' + shareUrl);
      });
    } else {
      showToast('Ссылка: ' + shareUrl);
    }
  }
  if (inviteBtn) inviteBtn.addEventListener('click', copyInviteLink);
  if (inviteHudBtn) inviteHudBtn.addEventListener('click', copyInviteLink);

  // ── Загрузка Three.js через importmap с надёжным CDN-резервом ──
  var THREE;
  try {
    THREE = await import('three');
  } catch (_e1) {
    try {
      THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
    } catch (_e2) {
      showToast('Не удалось загрузить Three.js WebGL');
      return;
    }
  }

  // ── Простой WebAudio синтезатор звуков блоков ──
  var audioCtx = null;
  function playBlockTone(isBreak) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var now = audioCtx.currentTime;
      osc.type = isBreak ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(isBreak ? 210 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(isBreak ? 78 : 190, now + 0.065);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    } catch (_e) {}
  }

  // ── Детерминированная генерация базового острова (1 в 1 с сервером!) ──
  function inBounds(x, y, z) {
    return x >= MIN_X && x <= MAX_X && y >= MIN_Y && y <= MAX_Y && z >= MIN_Z && z <= MAX_Z;
  }
  function gIdx(x, y, z) {
    return ((y * SIZE_Z) + (z - MIN_Z)) * SIZE_X + (x - MIN_X);
  }
  function hash2(x, z) {
    var h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function smoothstep(e0, e1, x) {
    var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  function terrainHeight(x, z) {
    var h =
      5.6 +
      Math.sin(x * 0.11) * 1.9 +
      Math.cos(z * 0.11 + 0.6) * 1.8 +
      Math.sin((x + z) * 0.07) * 1.45 +
      Math.cos((x - z) * 0.17) * 0.65;

    var distSpawn = Math.hypot(x, z);
    if (distSpawn <= 5.2) {
      h = 5;
    } else if (distSpawn < 11) {
      var ts = smoothstep(5.2, 11, distSpawn);
      h = 5 * (1 - ts) + h * ts;
    }

    var distPond = Math.hypot(x - 14, z + 12);
    if (distPond < 8.2) {
      var tp = 1 - smoothstep(1.8, 8.2, distPond);
      h = h * (1 - tp) + 1.9 * tp;
    }

    var edgeDist = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5));
    if (edgeDist > 26.5) {
      h -= smoothstep(26.5, 31.8, edgeDist) * 2.6;
    }
    return Math.max(2, Math.min(13, Math.round(h)));
  }

  var voxels = new Uint8Array(TOTAL_CELLS);
  function buildBaseTerrain() {
    voxels.fill(0);
    var surfaceMap = new Uint8Array(SIZE_X * SIZE_Z);
    function setB(x, y, z, id) {
      if (inBounds(x, y, z)) voxels[gIdx(x, y, z)] = id;
    }

    for (var z = MIN_Z; z <= MAX_Z; z++) {
      for (var x = MIN_X; x <= MAX_X; x++) {
        var sy = terrainHeight(x, z);
        surfaceMap[(z - MIN_Z) * SIZE_X + (x - MIN_X)] = sy;
        var distPond = Math.hypot(x - 14, z + 12);
        var inPlaza = Math.abs(x) <= 4 && Math.abs(z) <= 4;

        for (var y = 0; y <= sy; y++) {
          var blockId = 3;
          if (y === 0) {
            blockId = 3;
          } else if (y === sy) {
            if (inPlaza) {
              if (x === 0 && z === 0) blockId = 8;
              else if (Math.abs(x) === 4 && Math.abs(z) === 4) blockId = 7;
              else if (x === 0 || z === 0) blockId = 4;
              else blockId = 3;
            } else if (distPond < 6.8 && sy <= 3) {
              var hv = hash2(x, z);
              if (sy === 2 && hv % 29 === 0) blockId = 8;
              else if (sy === 2 && hv % 19 === 0) blockId = 7;
              else blockId = 2;
            } else if (sy >= 10) {
              blockId = 3;
            } else {
              blockId = 1;
            }
          } else if (y >= sy - 2 && !inPlaza) {
            blockId = 2;
          } else {
            blockId = 3;
          }
          setB(x, y, z, blockId);
        }
      }
    }

    var corners = [-4, 4];
    for (var ci = 0; ci < 2; ci++) {
      for (var cj = 0; cj < 2; cj++) {
        setB(corners[ci], 6, corners[cj], 9);
      }
    }
    for (var px = 6; px <= 9; px++) {
      setB(px, 4, -12, 4);
      setB(px, 4, -11, 4);
    }
    setB(9, 5, -12, 9);

    for (var sz = -27; sz <= 24; sz += 7) {
      for (var sx = -27; sx <= 24; sx += 7) {
        var h = hash2(sx * 3 + 17, sz * 5 - 31);
        if (h % 5 === 0) continue;
        var tx = sx + (h % 5);
        var tz = sz + ((h >>> 4) % 5);
        if (tx < -28 || tx > 27 || tz < -28 || tz > 27) continue;
        if (Math.hypot(tx, tz) < 8.5) continue;
        if (Math.hypot(tx - 14, tz + 12) < 9.2) continue;

        var tsy = surfaceMap[(tz - MIN_Z) * SIZE_X + (tx - MIN_X)];
        if (voxels[gIdx(tx, tsy, tz)] !== 1 || tsy > 11) continue;

        var trunkH = 3 + ((h >>> 8) & 1);
        for (var ty = 1; ty <= trunkH; ty++) {
          setB(tx, tsy + ty, tz, 4);
        }
        var topY = tsy + trunkH;
        for (var ly = topY; ly <= topY + 1; ly++) {
          for (var dz = -2; dz <= 2; dz++) {
            for (var dx = -2; dx <= 2; dx++) {
              if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              if (dx === 0 && dz === 0 && ly === topY) continue;
              if (voxels[gIdx(tx + dx, ly, tz + dz)] === 0) {
                setB(tx + dx, ly, tz + dz, 10);
              }
            }
          }
        }
        for (var dz2 = -1; dz2 <= 1; dz2++) {
          for (var dx2 = -1; dx2 <= 1; dx2++) {
            if (Math.abs(dx2) + Math.abs(dz2) > 1) continue;
            if (voxels[gIdx(tx + dx2, topY + 2, tz + dz2)] === 0) {
              setB(tx + dx2, topY + 2, tz + dz2, 10);
            }
          }
        }
      }
    }
  }
  buildBaseTerrain();

  function getVoxel(x, y, z) {
    if (!inBounds(x, y, z)) return 0;
    return voxels[gIdx(x, y, z)];
  }
  function isOpaque(id) {
    return id !== 0 && id !== 6;
  }

  // ── Процедурные 16×16 пиксель-арт текстуры (NearestFilter!) ──
  function makePixelCanvas(seed, painter) {
    var c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    var ctx = c.getContext('2d');
    var s = seed >>> 0;
    function rnd() {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    }
    painter(ctx, rnd);
    return c;
  }

  function toPixelTexture(c) {
    var tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  var iconUrls = {};

  function buildDirtCanvas(seed) {
    return makePixelCanvas(seed, function (ctx, rnd) {
      var shades = ['#7c5434', '#865c3a', '#6d472b', '#936844', '#5d3c23'];
      for (var y = 0; y < 16; y++) {
        for (var x = 0; x < 16; x++) {
          ctx.fillStyle = shades[Math.floor(rnd() * shades.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#a57c58';
      for (var p = 0; p < 10; p++) ctx.fillRect(Math.floor(rnd() * 16), Math.floor(rnd() * 16), 1, 1);
    });
  }

  var grassTopC = makePixelCanvas(101, function (ctx, rnd) {
    var shades = ['#4ea032', '#5cb33c', '#45902b', '#69c246', '#3d8126'];
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 16; x++) {
        ctx.fillStyle = shades[Math.floor(rnd() * shades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  var dirtC = buildDirtCanvas(202);
  var grassSideC = makePixelCanvas(103, function (ctx, rnd) {
    ctx.drawImage(dirtC, 0, 0);
    var greens = ['#4ea032', '#5cb33c', '#3f8628', '#6ac447'];
    for (var x = 0; x < 16; x++) {
      var drop = 3 + Math.floor(rnd() * 3);
      for (var y = 0; y < drop; y++) {
        ctx.fillStyle = greens[Math.floor(rnd() * greens.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  var stoneC = makePixelCanvas(303, function (ctx, rnd) {
    var shades = ['#7d838b', '#8b9199', '#70767e', '#989ea6', '#646a72'];
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 16; x++) {
        ctx.fillStyle = shades[Math.floor(rnd() * shades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#555b62';
    ctx.fillRect(2, 4, 5, 1);
    ctx.fillRect(9, 10, 5, 1);
    ctx.fillRect(3, 13, 4, 1);
  });

  var planksC = makePixelCanvas(404, function (ctx, rnd) {
    var wood = ['#b98952', '#c3945d', '#ab7b45', '#cd9f68'];
    for (var y = 0; y < 16; y++) {
      var seam = (y % 4 === 0);
      for (var x = 0; x < 16; x++) {
        ctx.fillStyle = seam ? '#7e562d' : wood[Math.floor(rnd() * wood.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#7e562d';
    ctx.fillRect(7, 0, 1, 4);
    ctx.fillRect(13, 4, 1, 4);
    ctx.fillRect(4, 8, 1, 4);
    ctx.fillRect(10, 12, 1, 4);
  });

  var brickC = makePixelCanvas(505, function (ctx, rnd) {
    ctx.fillStyle = '#d3cdc2';
    ctx.fillRect(0, 0, 16, 16);
    var reds = ['#a84638', '#b55142', '#973c30', '#be5b4b'];
    for (var row = 0; row < 4; row++) {
      var y0 = row * 4;
      var offset = (row % 2) * 4;
      for (var col = -1; col < 3; col++) {
        var x0 = col * 8 + offset;
        for (var py = 1; py < 4; py++) {
          for (var px = 1; px < 8; px++) {
            var gx = x0 + px;
            if (gx >= 0 && gx < 16) {
              ctx.fillStyle = reds[Math.floor(rnd() * reds.length)];
              ctx.fillRect(gx, y0 + py, 1, 1);
            }
          }
        }
      }
    }
  });

  var glassC = makePixelCanvas(606, function (ctx) {
    ctx.fillStyle = 'rgba(130, 232, 252, 0.32)';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#c8f6ff';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, 3, 2, 1);
    ctx.fillRect(2, 4, 2, 1);
    ctx.fillRect(4, 2, 1, 1);
    ctx.fillRect(10, 11, 2, 1);
    ctx.fillRect(11, 10, 1, 1);
  });

  var goldC = makePixelCanvas(707, function (ctx, rnd) {
    var golds = ['#f6ca3e', '#eab322', '#ffdc64', '#d89a14'];
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 16; x++) {
        var border = x === 0 || y === 0 || x === 15 || y === 15;
        ctx.fillStyle = border ? (x === 0 || y === 0 ? '#fff09c' : '#b7790c') : golds[Math.floor(rnd() * golds.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(3, 3, 3, 1);
    ctx.fillRect(3, 4, 1, 2);
  });

  var diamondC = makePixelCanvas(808, function (ctx, rnd) {
    var cyans = ['#3be4df', '#2bc9cf', '#6cf3f0', '#1fb1ba'];
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 16; x++) {
        var border = x === 0 || y === 0 || x === 15 || y === 15;
        ctx.fillStyle = border ? (x === 0 || y === 0 ? '#c4fffe' : '#127c88') : cyans[Math.floor(rnd() * cyans.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#e6ffff';
    ctx.fillRect(3, 3, 4, 1);
    ctx.fillRect(3, 4, 2, 2);
    ctx.fillRect(10, 11, 2, 2);
  });

  var glowC = makePixelCanvas(909, function (ctx, rnd) {
    var glow = ['#ffd86b', '#f2aa36', '#fff2b2', '#cf7d1c', '#ffe68a'];
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 16; x++) {
        ctx.fillStyle = glow[Math.floor(rnd() * glow.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, 4, 2, 2);
    ctx.fillRect(10, 9, 2, 2);
    ctx.fillRect(6, 11, 1, 1);
  });

  var leavesC = makePixelCanvas(1010, function (ctx, rnd) {
    var greens = ['#2e7d32', '#388e3c', '#1f5e24', '#48a449', '#256b29'];
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 16; x++) {
        ctx.fillStyle = greens[Math.floor(rnd() * greens.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#62be5b';
    for (var k = 0; k < 14; k++) ctx.fillRect(Math.floor(rnd() * 16), Math.floor(rnd() * 16), 1, 1);
  });

  var blockCanvases = {
    1: grassSideC,
    2: dirtC,
    3: stoneC,
    4: planksC,
    5: brickC,
    6: glassC,
    7: goldC,
    8: diamondC,
    9: glowC,
    10: leavesC
  };
  for (var bi = 1; bi <= 10; bi++) {
    iconUrls[bi] = blockCanvases[bi].toDataURL();
  }

  // ── Хотбар UI ──
  var selectedBlock = 1;
  function renderHotbar() {
    if (!hotbarEl) return;
    hotbarEl.innerHTML = '';
    for (var i = 0; i < BLOCKS.length; i++) {
      (function (blk) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cr-slot' + (blk.id === selectedBlock ? ' active' : '');
        btn.title = blk.key + ' · ' + blk.name;
        btn.innerHTML = '<span>' + blk.key + '</span><img alt="" src="' + iconUrls[blk.id] + '">';
        btn.addEventListener('click', function () {
          selectSlot(blk.id);
        });
        hotbarEl.appendChild(btn);
      })(BLOCKS[i]);
    }
    if (blockLabelEl) {
      var cur = BLOCKS[selectedBlock - 1];
      blockLabelEl.textContent = cur ? cur.key + ' · ' + cur.name : '';
    }
  }
  function selectSlot(id) {
    if (id < 1 || id > 10) return;
    selectedBlock = id;
    renderHotbar();
  }
  renderHotbar();

  // ── Three.js Сцена, Освещение, Небо, Пруд и Облака ──
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (_err) {
    showToast('WebGL недоступен в этом браузере.');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color('#7ec8ff');
  scene.fog = new THREE.Fog('#8bd1ff', 42, 118);

  var camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.08, 220);
  camera.rotation.order = 'YXZ';

  var hemiLight = new THREE.HemisphereLight(0xdff5ff, 0x4b6b3a, 0.92);
  scene.add(hemiLight);

  var sunLight = new THREE.DirectionalLight(0xfff6dc, 1.15);
  sunLight.position.set(36, 58, 24);
  scene.add(sunLight);

  var fillLight = new THREE.DirectionalLight(0x9bd7ff, 0.35);
  fillLight.position.set(-28, 18, -32);
  scene.add(fillLight);

  // Водная гладь пруда
  var pondGeo = new THREE.CircleGeometry(6.8, 28);
  pondGeo.rotateX(-Math.PI / 2);
  var pondMat = new THREE.MeshLambertMaterial({
    color: 0x22b8e8,
    transparent: true,
    opacity: 0.72
  });
  var pondMesh = new THREE.Mesh(pondGeo, pondMat);
  pondMesh.position.set(14.5, 3.72, -11.5);
  scene.add(pondMesh);

  // Пушистые воксельные облака
  var cloudGroup = new THREE.Group();
  var cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
  var cloudSpecs = [
    [-18, 27, -14, 11, 1.8, 6],
    [14, 29, -22, 14, 2.0, 7],
    [22, 26, 12, 10, 1.6, 5],
    [-24, 28, 18, 13, 1.8, 6],
    [0, 30, 4, 9, 1.5, 5],
    [-6, 27, -28, 12, 1.7, 6]
  ];
  for (var cl = 0; cl < cloudSpecs.length; cl++) {
    var cs = cloudSpecs[cl];
    var cMesh = new THREE.Mesh(new THREE.BoxGeometry(cs[3], cs[4], cs[5]), cloudMat);
    cMesh.position.set(cs[0], cs[1], cs[2]);
    cloudGroup.add(cMesh);
  }
  scene.add(cloudGroup);

  // Солнце на небе
  var sunDisc = new THREE.Mesh(
    new THREE.BoxGeometry(8, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff3a1, fog: false })
  );
  sunDisc.position.set(58, 74, 38);
  scene.add(sunDisc);

  // ── Материалы 10 типов блоков ──
  var boxGeo = new THREE.BoxGeometry(1, 1, 1);
  var grassTopMat = new THREE.MeshLambertMaterial({ map: toPixelTexture(grassTopC) });
  var grassSideMat = new THREE.MeshLambertMaterial({ map: toPixelTexture(grassSideC) });
  var dirtMat = new THREE.MeshLambertMaterial({ map: toPixelTexture(dirtC) });

  var materialsById = {
    1: [grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat],
    2: dirtMat,
    3: new THREE.MeshLambertMaterial({ map: toPixelTexture(stoneC) }),
    4: new THREE.MeshLambertMaterial({ map: toPixelTexture(planksC) }),
    5: new THREE.MeshLambertMaterial({ map: toPixelTexture(brickC) }),
    6: new THREE.MeshLambertMaterial({ map: toPixelTexture(glassC), transparent: true, opacity: 0.72 }),
    7: new THREE.MeshStandardMaterial({ map: toPixelTexture(goldC), roughness: 0.35, metalness: 0.35 }),
    8: new THREE.MeshStandardMaterial({ map: toPixelTexture(diamondC), roughness: 0.22, metalness: 0.2 }),
    9: new THREE.MeshStandardMaterial({ map: toPixelTexture(glowC), emissive: 0xffb830, emissiveIntensity: 0.62, roughness: 0.4 }),
    10: new THREE.MeshLambertMaterial({ map: toPixelTexture(leavesC) })
  };

  // ── 10 оптимизированных InstancedMesh (всего 10 draw calls на весь остров!) ──
  var instancedMeshes = {};
  var meshCapacities = {};
  var worldDirty = true;
  var dummyMatrix = new THREE.Matrix4();

  function ensureInstancedMesh(blockId, needed) {
    var existing = instancedMeshes[blockId];
    var cap = meshCapacities[blockId] || 0;
    if (existing && cap >= needed) return existing;
    if (existing) {
      scene.remove(existing);
      existing.dispose();
    }
    var nextCap = Math.max(needed + 256, Math.ceil(needed * 1.35), 128);
    var mesh = new THREE.InstancedMesh(boxGeo, materialsById[blockId], nextCap);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
    instancedMeshes[blockId] = mesh;
    meshCapacities[blockId] = nextCap;
    return mesh;
  }

  function rebuildWorldMeshes() {
    worldDirty = false;
    var buckets = [[], [], [], [], [], [], [], [], [], [], []];
    for (var y = MIN_Y; y <= MAX_Y; y++) {
      for (var z = MIN_Z; z <= MAX_Z; z++) {
        for (var x = MIN_X; x <= MAX_X; x++) {
          var id = voxels[gIdx(x, y, z)];
          if (id === 0) continue;
          // Отсечение полностью скрытых подземных блоков (ускоряет рендер в 4 раза)
          if (id !== 6) {
            var hidden =
              x > MIN_X && x < MAX_X &&
              y > MIN_Y && y < MAX_Y &&
              z > MIN_Z && z < MAX_Z &&
              isOpaque(voxels[gIdx(x + 1, y, z)]) &&
              isOpaque(voxels[gIdx(x - 1, y, z)]) &&
              isOpaque(voxels[gIdx(x, y + 1, z)]) &&
              isOpaque(voxels[gIdx(x, y - 1, z)]) &&
              isOpaque(voxels[gIdx(x, y, z + 1)]) &&
              isOpaque(voxels[gIdx(x, y, z - 1)]);
            if (hidden) continue;
          }
          buckets[id].push(x, y, z);
        }
      }
    }
    for (var bId = 1; bId <= 10; bId++) {
      var list = buckets[bId];
      var count = list.length / 3;
      if (count === 0) {
        if (instancedMeshes[bId]) instancedMeshes[bId].count = 0;
        continue;
      }
      var mesh = ensureInstancedMesh(bId, count);
      for (var i = 0; i < count; i++) {
        var idx3 = i * 3;
        dummyMatrix.makeTranslation(list[idx3] + 0.5, list[idx3 + 1] + 0.5, list[idx3 + 2] + 0.5);
        mesh.setMatrixAt(i, dummyMatrix);
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  rebuildWorldMeshes();

  // Контур выделения выбранного блока
  var highlightEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012, 1.012, 1.012));
  var highlightBox = new THREE.LineSegments(
    highlightEdges,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
  );
  highlightBox.visible = false;
  scene.add(highlightBox);

  // ── 3D DDA Воксельный рейкастер (мгновенный, <0.01 мс на кадр!) ──
  var rayDir = new THREE.Vector3();
  function raycastVoxel(maxDist) {
    camera.getWorldDirection(rayDir);
    var ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;
    var dx = rayDir.x, dy = rayDir.y, dz = rayDir.z;
    var vx = Math.floor(ox), vy = Math.floor(oy), vz = Math.floor(oz);
    var stepX = dx > 0 ? 1 : -1;
    var stepY = dy > 0 ? 1 : -1;
    var stepZ = dz > 0 ? 1 : -1;
    var tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
    var tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
    var tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;
    var tMaxX = dx > 0 ? (vx + 1 - ox) * tDeltaX : (ox - vx) * tDeltaX;
    var tMaxY = dy > 0 ? (vy + 1 - oy) * tDeltaY : (oy - vy) * tDeltaY;
    var tMaxZ = dz > 0 ? (vz + 1 - oz) * tDeltaZ : (oz - vz) * tDeltaZ;
    var nx = 0, ny = 0, nz = 0;
    var dist = 0;

    for (var step = 0; step < 36; step++) {
      if (dist > maxDist) break;
      if (inBounds(vx, vy, vz) && getVoxel(vx, vy, vz) !== 0) {
        return { x: vx, y: vy, z: vz, nx: nx, ny: ny, nz: nz, id: getVoxel(vx, vy, vz) };
      }
      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          dist = tMaxX; tMaxX += tDeltaX; vx += stepX; nx = -stepX; ny = 0; nz = 0;
        } else {
          dist = tMaxZ; tMaxZ += tDeltaZ; vz += stepZ; nx = 0; ny = 0; nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          dist = tMaxY; tMaxY += tDeltaY; vy += stepY; nx = 0; ny = -stepY; nz = 0;
        } else {
          dist = tMaxZ; tMaxZ += tDeltaZ; vz += stepZ; nx = 0; ny = 0; nz = -stepZ;
        }
      }
    }
    return null;
  }

  // ── Другие онлайн-игроки: милые воксельные аватары + таблички ников ──
  var remotePlayers = {};

  function makeNameSprite(text, colorHex) {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = 'rgba(7, 11, 23, 0.78)';
    ctx.beginPath();
    ctx.roundRect(14, 10, 228, 44, 14);
    ctx.fill();
    ctx.strokeStyle = colorHex || '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((text || 'Игрок').slice(0, 18), 128, 33);

    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(1.9, 0.48, 1);
    sp.position.set(0, 2.25, 0);
    return sp;
  }

  function createAvatarMesh(info) {
    var root = new THREE.Group();
    var bodyColor = new THREE.Color(info.color || '#38bdf8');
    var skinMat = new THREE.MeshLambertMaterial({ color: 0xf4c7a1 });
    var shirtMat = new THREE.MeshLambertMaterial({ color: bodyColor });
    var pantsMat = new THREE.MeshLambertMaterial({ color: 0x25324a });
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    var head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skinMat);
    head.position.set(0, 1.52, 0);
    root.add(head);

    var eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
    eyeL.position.set(-0.11, 1.55, -0.23);
    root.add(eyeL);
    var eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
    eyeR.position.set(0.11, 1.55, -0.23);
    root.add(eyeR);

    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.28), shirtMat);
    torso.position.set(0, 0.96, 0);
    root.add(torso);

    var armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), shirtMat);
    armL.position.set(-0.36, 0.96, 0);
    root.add(armL);
    var armR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), shirtMat);
    armR.position.set(0.36, 0.96, 0);
    root.add(armR);

    var legL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), pantsMat);
    legL.position.set(-0.13, 0.31, 0);
    root.add(legL);
    var legR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), pantsMat);
    legR.position.set(0.13, 0.31, 0);
    root.add(legR);

    var label = makeNameSprite(info.name, info.color);
    root.add(label);

    root.position.set(info.x || 0.5, info.y || 6, info.z || 3.5);
    root.rotation.y = info.ry || 0;
    scene.add(root);

    return {
      group: root,
      shirtMat: shirtMat,
      armL: armL,
      armR: armR,
      legL: legL,
      legR: legR,
      label: label,
      name: info.name,
      color: info.color,
      targetX: info.x || 0.5,
      targetY: info.y || 6,
      targetZ: info.z || 3.5,
      targetRy: info.ry || 0,
      walkPhase: 0
    };
  }

  function updateOnlineCounter() {
    var count = 1 + Object.keys(remotePlayers).length;
    if (onlineEl) onlineEl.textContent = '👥 Онлайн: ' + count;
  }

  function upsertRemotePlayer(p) {
    if (!p || !p.playerId || p.playerId === playerId) return;
    var existing = remotePlayers[p.playerId];
    if (!existing) {
      remotePlayers[p.playerId] = createAvatarMesh(p);
      updateOnlineCounter();
      return;
    }
    existing.targetX = p.x;
    existing.targetY = p.y;
    existing.targetZ = p.z;
    existing.targetRy = p.ry;
    if (existing.name !== p.name || existing.color !== p.color) {
      existing.name = p.name;
      existing.color = p.color;
      existing.shirtMat.color.set(p.color || '#38bdf8');
      existing.group.remove(existing.label);
      if (existing.label.material && existing.label.material.map) existing.label.material.map.dispose();
      existing.label = makeNameSprite(p.name, p.color);
      existing.group.add(existing.label);
    }
  }

  function removeRemotePlayer(pid) {
    var rp = remotePlayers[pid];
    if (!rp) return;
    scene.remove(rp.group);
    if (rp.label && rp.label.material && rp.label.material.map) rp.label.material.map.dispose();
    delete remotePlayers[pid];
    updateOnlineCounter();
  }

  // ── Чат UI ──
  var chatOpen = false;
  function appendChatMessage(msg) {
    if (!chatLogEl || !msg) return;
    var row = document.createElement('div');
    row.className = 'cr-chat-msg';
    var nameSpan = document.createElement('strong');
    nameSpan.style.color = msg.color || '#38bdf8';
    nameSpan.textContent = (msg.name || 'Игрок') + ': ';
    var textSpan = document.createElement('span');
    textSpan.textContent = msg.text || '';
    row.appendChild(nameSpan);
    row.appendChild(textSpan);
    chatLogEl.appendChild(row);
    while (chatLogEl.children.length > 18) {
      chatLogEl.removeChild(chatLogEl.firstChild);
    }
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
  }

  function setChatOpen(open) {
    chatOpen = open;
    if (!chatFormEl || !chatInputEl) return;
    if (open) {
      chatFormEl.classList.add('open');
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      setTimeout(function () { chatInputEl.focus(); }, 20);
    } else {
      chatFormEl.classList.remove('open');
      chatInputEl.blur();
    }
  }

  if (chatFormEl && chatInputEl) {
    chatFormEl.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = chatInputEl.value.trim();
      chatInputEl.value = '';
      setChatOpen(false);
      if (!text) return;
      fetch('/api/games/craft/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: playerId, name: playerName, color: playerColor, text: text })
      }).catch(function () {});
    });
  }

  // ── Физика игрока и управление от 1-го лица ──
  var pos = { x: 0.5, y: 6.02, z: 3.5 };
  var vel = { x: 0, y: 0, z: 0 };
  var yaw = 0;
  var pitch = -0.15;
  var onGround = false;
  var flyMode = false;
  var lastFTapMs = 0;
  var lastSpaceTapMs = 0;
  var PLAYER_R = 0.28;
  var PLAYER_H = 1.72;
  var EYE_H = 1.54;
  var keys = {};

  function teleportToSpawn() {
    pos.x = 0.5;
    pos.y = 6.5;
    pos.z = 3.5;
    vel.x = 0;
    vel.y = 0;
    vel.z = 0;
    yaw = 0;
    pitch = -0.1;
    showToast('🧭 Телепорт на центральную площадь');
  }
  if (spawnBtn) {
    spawnBtn.addEventListener('click', function () {
      teleportToSpawn();
      lockPointer();
    });
  }

  function collidesAt(px, py, pz) {
    var minX = Math.floor(px - PLAYER_R);
    var maxX = Math.floor(px + PLAYER_R);
    var minY = Math.floor(py + 0.01);
    var maxY = Math.floor(py + PLAYER_H);
    var minZ = Math.floor(pz - PLAYER_R);
    var maxZ = Math.floor(pz + PLAYER_R);
    for (var bx = minX; bx <= maxX; bx++) {
      for (var by = minY; by <= maxY; by++) {
        for (var bz = minZ; bz <= maxZ; bz++) {
          if (getVoxel(bx, by, bz) !== 0) return true;
        }
      }
    }
    return false;
  }

  function blockOverlapsPlayer(bx, by, bz) {
    return (
      pos.x + PLAYER_R > bx && pos.x - PLAYER_R < bx + 1 &&
      pos.y + PLAYER_H > by && pos.y < by + 1 &&
      pos.z + PLAYER_R > bz && pos.z - PLAYER_R < bz + 1
    );
  }

  var isLocked = false;
  function lockPointer() {
    if (nameInput && nameInput.value.trim()) {
      playerName = nameInput.value.trim().slice(0, 22);
      storageSet('gigacraft_name', playerName);
    }
    setChatOpen(false);
    if (canvas && canvas.requestPointerLock) {
      canvas.requestPointerLock();
    }
  }

  if (playBtn) playBtn.addEventListener('click', lockPointer);
  if (canvas) {
    canvas.addEventListener('click', function () {
      if (!isLocked && !chatOpen) lockPointer();
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  document.addEventListener('pointerlockchange', function () {
    isLocked = document.pointerLockElement === canvas;
    if (overlay) {
      if (isLocked || chatOpen) overlay.classList.add('hidden');
      else overlay.classList.remove('hidden');
    }
    if (!isLocked) keys = {};
  });

  document.addEventListener('mousemove', function (e) {
    if (!isLocked) return;
    yaw -= (e.movementX || 0) * 0.0022;
    pitch -= (e.movementY || 0) * 0.0022;
    if (pitch < -1.52) pitch = -1.52;
    if (pitch > 1.52) pitch = 1.52;
  });

  function toggleFly() {
    flyMode = !flyMode;
    vel.y = 0;
    if (flyBadgeEl) flyBadgeEl.classList.toggle('on', flyMode);
    showToast(flyMode ? '✈️ Режим полёта ВКЛ (Space / Shift)' : '🦶 Режим полёта ВЫКЛ');
  }

  window.addEventListener('keydown', function (e) {
    if (chatOpen) {
      if (e.key === 'Escape') {
        setChatOpen(false);
        if (overlay) overlay.classList.remove('hidden');
      }
      return;
    }
    if (document.activeElement === nameInput) return;

    if (e.code === 'KeyT' || (e.code === 'Enter' && isLocked)) {
      e.preventDefault();
      setChatOpen(true);
      return;
    }

    if (e.code === 'KeyF' && !e.repeat && isLocked) {
      var now = performance.now();
      if (now - lastFTapMs < 360) {
        lastFTapMs = 0;
        toggleFly();
      } else {
        lastFTapMs = now;
      }
    }

    if (e.code === 'Space' && !e.repeat && isLocked) {
      var nowSp = performance.now();
      if (nowSp - lastSpaceTapMs < 300) {
        lastSpaceTapMs = 0;
        toggleFly();
      } else {
        lastSpaceTapMs = nowSp;
      }
    }

    if (e.key >= '1' && e.key <= '9') {
      selectSlot(Number(e.key));
    } else if (e.key === '0') {
      selectSlot(10);
    }

    keys[e.code] = true;
  });

  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
  });

  window.addEventListener('wheel', function (e) {
    if (!isLocked) return;
    var delta = e.deltaY > 0 ? 1 : -1;
    var next = ((selectedBlock - 1 + delta + 10) % 10) + 1;
    selectSlot(next);
  }, { passive: true });

  // ── Ломание / Установка блоков с синхронизацией по серверу ──
  function sendBlockEdit(x, y, z, blockId) {
    if (!inBounds(x, y, z)) return;
    var prev = getVoxel(x, y, z);
    if (prev === blockId) return;
    voxels[gIdx(x, y, z)] = blockId;
    worldDirty = true;
    playBlockTone(blockId === 0);

    fetch('/api/games/craft/block', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId: playerId, x: x, y: y, z: z, blockId: blockId })
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data && data.ok) {
        if (editsEl && typeof data.editCount === 'number') {
          editsEl.textContent = '🧱 Изменений: ' + data.editCount;
        }
      } else if (data && data.error) {
        voxels[gIdx(x, y, z)] = prev;
        worldDirty = true;
        showToast(data.error);
      }
    }).catch(function () {});
  }

  window.addEventListener('mousedown', function (e) {
    if (!isLocked) return;
    var hit = raycastVoxel(6.5);
    if (!hit) return;

    if (e.button === 0) {
      // ЛКМ — сломать блок
      sendBlockEdit(hit.x, hit.y, hit.z, 0);
    } else if (e.button === 2) {
      // ПКМ — поставить блок на грань
      var px = hit.x + hit.nx;
      var py = hit.y + hit.ny;
      var pz = hit.z + hit.nz;
      if (!inBounds(px, py, pz)) {
        showToast('Граница строительного острова!');
        return;
      }
      if (blockOverlapsPlayer(px, py, pz)) return;
      sendBlockEdit(px, py, pz, selectedBlock);
    } else if (e.button === 1) {
      // СКМ — пипетка блока
      e.preventDefault();
      if (hit.id >= 1 && hit.id <= 10) selectSlot(hit.id);
    }
  });

  // ── Отправка позиции игрока (до 10 раз/сек при движении + пульс каждые 5 сек) ──
  var lastSentState = { x: 999, y: 999, z: 999, ry: 999, ts: 0 };
  function sendMoveNow(force) {
    var now = performance.now();
    var moved =
      Math.abs(pos.x - lastSentState.x) > 0.03 ||
      Math.abs(pos.y - lastSentState.y) > 0.03 ||
      Math.abs(pos.z - lastSentState.z) > 0.03 ||
      Math.abs(yaw - lastSentState.ry) > 0.04;
    if (!force && !moved && now - lastSentState.ts < 5000) return;
    if (!force && now - lastSentState.ts < 95) return;

    lastSentState.x = pos.x;
    lastSentState.y = pos.y;
    lastSentState.z = pos.z;
    lastSentState.ry = yaw;
    lastSentState.ts = now;

    fetch('/api/games/craft/move', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        playerId: playerId,
        name: playerName,
        color: playerColor,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        ry: yaw,
        rx: pitch
      })
    }).catch(function () {});
  }

  // ── Живой SSE-поток мира 24/7 ──
  var sse = null;
  function connectSse() {
    if (sse) {
      try { sse.close(); } catch (_e) {}
    }
    var qs = '?playerId=' + encodeURIComponent(playerId) +
      '&name=' + encodeURIComponent(playerName) +
      '&color=' + encodeURIComponent(playerColor);
    sse = new EventSource('/api/games/craft/events' + qs);

    sse.addEventListener('init', function (ev) {
      try {
        var data = JSON.parse(ev.data);
        buildBaseTerrain();
        if (Array.isArray(data.diffs)) {
          for (var i = 0; i < data.diffs.length; i++) {
            var d = data.diffs[i];
            if (inBounds(d[0], d[1], d[2])) {
              voxels[gIdx(d[0], d[1], d[2])] = d[3];
            }
          }
        }
        worldDirty = true;
        if (editsEl && typeof data.editCount === 'number') {
          editsEl.textContent = '🧱 Изменений: ' + data.editCount;
        }
        if (Array.isArray(data.players)) {
          for (var pi = 0; pi < data.players.length; pi++) {
            upsertRemotePlayer(data.players[pi]);
          }
        }
        if (chatLogEl && Array.isArray(data.chat)) {
          chatLogEl.innerHTML = '';
          for (var ci = 0; ci < data.chat.length; ci++) {
            appendChatMessage(data.chat[ci]);
          }
        }
        updateOnlineCounter();
        sendMoveNow(true);
      } catch (_e) {}
    });

    sse.addEventListener('block', function (ev) {
      try {
        var b = JSON.parse(ev.data);
        if (inBounds(b.x, b.y, b.z)) {
          voxels[gIdx(b.x, b.y, b.z)] = b.blockId;
          worldDirty = true;
        }
        if (editsEl && typeof b.editCount === 'number') {
          editsEl.textContent = '🧱 Изменений: ' + b.editCount;
        }
      } catch (_e) {}
    });

    sse.addEventListener('player_join', function (ev) {
      try { upsertRemotePlayer(JSON.parse(ev.data)); } catch (_e) {}
    });
    sse.addEventListener('player_move', function (ev) {
      try { upsertRemotePlayer(JSON.parse(ev.data)); } catch (_e) {}
    });
    sse.addEventListener('player_leave', function (ev) {
      try {
        var d = JSON.parse(ev.data);
        if (d && d.playerId) removeRemotePlayer(d.playerId);
      } catch (_e) {}
    });
    sse.addEventListener('chat', function (ev) {
      try { appendChatMessage(JSON.parse(ev.data)); } catch (_e) {}
    });
  }
  connectSse();

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  // ── Главный цикл 60 FPS ──
  var prevTime = performance.now();
  var fpsFrames = 0;
  var fpsLastTs = prevTime;
  var currentFps = 60;

  function tick(now) {
    requestAnimationFrame(tick);
    var dt = Math.min(0.05, Math.max(0.001, (now - prevTime) * 0.001));
    prevTime = now;

    fpsFrames += 1;
    if (now - fpsLastTs >= 500) {
      currentFps = Math.round((fpsFrames * 1000) / (now - fpsLastTs));
      fpsFrames = 0;
      fpsLastTs = now;
    }

    // Движение игрока
    var moveForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    var moveRight = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    var speed = flyMode ? 9.5 : (keys['ShiftLeft'] || keys['ShiftRight'] ? 3.2 : 5.6);

    var sinY = Math.sin(yaw);
    var cosY = Math.cos(yaw);
    var wishX = (-sinY * moveForward + cosY * moveRight);
    var wishZ = (-cosY * moveForward - sinY * moveRight);
    var wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.001) {
      wishX = (wishX / wishLen) * speed;
      wishZ = (wishZ / wishLen) * speed;
    }

    vel.x = wishX;
    vel.z = wishZ;

    if (flyMode) {
      var upDown = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
      vel.y = upDown * 7.8;
      onGround = false;
    } else {
      vel.y -= 22.0 * dt;
      if (vel.y < -28) vel.y = -28;
      if (keys['Space'] && onGround) {
        vel.y = 7.75;
        onGround = false;
      }
    }

    // Раздельное разрешение коллизий по X, Z, Y
    var nextX = pos.x + vel.x * dt;
    if (!collidesAt(nextX, pos.y, pos.z)) pos.x = nextX;
    else vel.x = 0;

    var nextZ = pos.z + vel.z * dt;
    if (!collidesAt(pos.x, pos.y, nextZ)) pos.z = nextZ;
    else vel.z = 0;

    var nextY = pos.y + vel.y * dt;
    if (!collidesAt(pos.x, nextY, pos.z)) {
      pos.y = nextY;
      onGround = false;
    } else {
      if (vel.y < 0) {
        pos.y = Math.floor(nextY) + 1.001;
        if (collidesAt(pos.x, pos.y, pos.z)) pos.y = Math.ceil(pos.y);
        onGround = true;
      }
      vel.y = 0;
    }

    // Ограничиваем полёт далеко за пределы острова и возвращаем на спавн при падении в бездну
    pos.x = Math.max(MIN_X - 4, Math.min(MAX_X + 5, pos.x));
    pos.z = Math.max(MIN_Z - 4, Math.min(MAX_Z + 5, pos.z));
    if (pos.y > MAX_Y + 14) pos.y = MAX_Y + 14;
    if (pos.y < -8) teleportToSpawn();

    camera.position.set(pos.x, pos.y + EYE_H, pos.z);
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    if (worldDirty) rebuildWorldMeshes();

    // Подсветка блока под прицелом
    var target = isLocked ? raycastVoxel(6.5) : null;
    if (target) {
      highlightBox.visible = true;
      highlightBox.position.set(target.x + 0.5, target.y + 0.5, target.z + 0.5);
    } else {
      highlightBox.visible = false;
    }

    // Плавная интерполяция аватаров других игроков
    var lerpT = Math.min(1, dt * 12);
    var rKeys = Object.keys(remotePlayers);
    for (var ri = 0; ri < rKeys.length; ri++) {
      var rp = remotePlayers[rKeys[ri]];
      var dxR = rp.targetX - rp.group.position.x;
      var dyR = rp.targetY - rp.group.position.y;
      var dzR = rp.targetZ - rp.group.position.z;
      rp.group.position.x += dxR * lerpT;
      rp.group.position.y += dyR * lerpT;
      rp.group.position.z += dzR * lerpT;
      var dYaw = rp.targetRy - rp.group.rotation.y;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      rp.group.rotation.y += dYaw * lerpT;

      var horizSpeed = Math.hypot(dxR, dzR);
      if (horizSpeed > 0.02) {
        rp.walkPhase += dt * 11;
        var swing = Math.sin(rp.walkPhase) * 0.55;
        rp.legL.rotation.x = swing;
        rp.legR.rotation.x = -swing;
        rp.armL.rotation.x = -swing * 0.8;
        rp.armR.rotation.x = swing * 0.8;
      } else {
        rp.legL.rotation.x *= 0.85;
        rp.legR.rotation.x *= 0.85;
        rp.armL.rotation.x *= 0.85;
        rp.armR.rotation.x *= 0.85;
      }
    }

    // Медленный дрейф облаков и лёгкая рябь пруда
    cloudGroup.position.x = Math.sin(now * 0.00004) * 14;
    pondMesh.position.y = 3.70 + Math.sin(now * 0.0022) * 0.03;

    if (coordsEl) {
      coordsEl.textContent =
        'X ' + Math.floor(pos.x) + ' · Y ' + Math.floor(pos.y) + ' · Z ' + Math.floor(pos.z) + ' · ' + currentFps + ' FPS';
    }

    sendMoveNow(false);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
})();`;

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700;800&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">`;

const CRAFT_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#162e08"/><rect x="4" y="4" width="24" height="10" rx="3" fill="#65a30d"/><rect x="4" y="13" width="24" height="15" rx="3" fill="#855b3a"/></svg>`,
)}`;

export function renderCraftWorldPage(options: { publicBaseUrl?: string | null } = {}): string {
  const bootJson = JSON.stringify({
    publicBaseUrl: options.publicBaseUrl ?? null,
    worldBounds: CRAFT_WORLD_BOUNDS,
  }).replaceAll('<', '\\u003c');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>GigaCraft 3D · 24/7 Воксельный мир</title>
<link rel="icon" href="${CRAFT_FAVICON}">
${FONT_LINKS}
${buildCraftImportMap()}
<style>${CRAFT_PAGE_CSS}</style>
</head>
<body>
<canvas id="craftCanvas" aria-label="GigaCraft 3D WebGL мир"></canvas>
<div class="cr-crosshair" aria-hidden="true"></div>

<header class="cr-hud-top">
  <div class="cr-pill-row">
    <a class="cr-pill cr-pill-brand cr-pill-btn" href="/games" title="Вернуться в Игровой клуб">← ⛏️ GigaCraft 3D</a>
    <span class="cr-pill" id="craftOnline">👥 Онлайн: 1</span>
    <span class="cr-pill cr-pill-mono" id="craftCoords">X 0 · Y 6 · Z 3 · 60 FPS</span>
    <span class="cr-pill cr-fly-badge" id="craftFlyBadge">✈️ ПОЛЁТ</span>
  </div>
  <div class="cr-pill-row">
    <span class="cr-pill cr-pill-mono" id="craftEdits">🧱 Изменений: 0</span>
    <button type="button" class="cr-pill cr-pill-btn" id="craftInviteHudBtn">🔗 Пригласить друзей</button>
  </div>
</header>

<section class="cr-chat-wrap" aria-label="Чат мира">
  <div class="cr-chat-log" id="craftChatLog"></div>
  <form class="cr-chat-form" id="craftChatForm">
    <input class="cr-chat-input" id="craftChatInput" type="text" maxlength="180" placeholder="Сообщение в мир (Enter отправить, Esc закрыть)..." autocomplete="off">
    <button type="submit" class="cr-chat-send">Отпр.</button>
  </form>
</section>

<nav class="cr-hotbar-wrap" aria-label="Панель блоков">
  <div class="cr-block-label" id="craftBlockLabel">1 · Трава</div>
  <div class="cr-hotbar" id="craftHotbar"></div>
</nav>

<div class="cr-overlay" id="craftOverlay">
  <div class="cr-card">
    <div class="cr-card-head">
      <h1 class="cr-title">⛏️ GigaCraft 3D</h1>
      <span class="cr-badge">МИР 24/7 · 64×24×64</span>
    </div>
    <p class="cr-sub">Общий постоянный 3D-остров сервера прямо в браузере. Все постройки сохраняются автоматически и видны друзьям в реальном времени!</p>
    <div class="cr-profile-row">
      <input class="cr-name-input" id="craftNameInput" type="text" maxlength="22" placeholder="Твой никнейм...">
      <div class="cr-colors" id="craftColors"></div>
    </div>
    <button type="button" class="cr-btn-primary" id="craftPlayBtn">▶ Войти в 3D-мир</button>
    <div class="cr-btn-grid">
      <button type="button" class="cr-btn" id="craftInviteBtn">🔗 Пригласить друзей</button>
      <button type="button" class="cr-btn" id="craftSpawnBtn">🧭 Телепорт на спавн</button>
    </div>
    <a class="cr-btn" href="/games">← Вернуться в Игровой клуб</a>
    <div class="cr-keys">
      <div><b>WASD</b> — движение</div>
      <div><b>Space</b> — прыжок</div>
      <div><b>F × 2</b> — режим полёта</div>
      <div><b>ЛКМ / ПКМ</b> — сломать / поставить</div>
      <div><b>1–9, 0 / Колесо</b> — выбор блока</div>
      <div><b>T / Enter</b> — чат · <b>ESC</b> — меню</div>
    </div>
    <div class="cr-foot">
      <span>Three.js WebGL · 10 InstancedMesh</span>
      <span>${escape(SERVER_CREDIT)}</span>
    </div>
  </div>
</div>

<div class="cr-toast" id="craftToast" role="status" aria-live="polite"></div>

<script id="craftBoot" type="application/json">${bootJson}</script>
<script type="module">${CRAFT_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

const BLOCK_BODY = z.object({
  playerId: z.string().min(1).max(48),
  x: z.number().int().min(CRAFT_WORLD_BOUNDS.minX).max(CRAFT_WORLD_BOUNDS.maxX),
  y: z.number().int().min(CRAFT_WORLD_BOUNDS.minY).max(CRAFT_WORLD_BOUNDS.maxY),
  z: z.number().int().min(CRAFT_WORLD_BOUNDS.minZ).max(CRAFT_WORLD_BOUNDS.maxZ),
  blockId: z.number().int().min(0).max(10),
});

const MOVE_BODY = z.object({
  playerId: z.string().min(1).max(48),
  name: z.string().min(1).max(32),
  color: z.string().max(16).optional(),
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
  ry: z.number().finite(),
  rx: z.number().finite().optional(),
});

const CRAFT_CHAT_BODY = z.object({
  playerId: z.string().min(1).max(48),
  name: z.string().max(32).optional(),
  color: z.string().max(16).optional(),
  text: z.string().min(1).max(200),
});

export function registerCraftWorldRoutes(
  server: FastifyInstance,
  options: CraftWorldRouteOptions = {},
): { world: CraftWorldManager } {
  const world = new CraftWorldManager(options.dataDir);
  const activeCleanups = new Set<() => void>();

  server.addHook('onClose', async () => {
    for (const fn of [...activeCleanups]) fn();
    activeCleanups.clear();
    await world.destroy();
  });

  // ── Полноэкранная 3D-песочница GigaCraft ──
  server.get('/games/craft', async (_request, reply) => {
    const html = renderCraftWorldPage({ publicBaseUrl: options.publicBaseUrl ?? null });
    return reply.type('text/html; charset=utf-8').header('cache-control', 'no-store').send(html);
  });

  // ── Текущий снапшот мира (diffs + онлайн + чат) ──
  server.get('/api/games/craft/state', async (_request, reply) => {
    return reply.header('cache-control', 'no-store').send({ ok: true, ...world.getSnapshot() });
  });

  // ── Живой SSE-поток мира 24/7 ──
  server.get<{ Querystring: { playerId?: string; name?: string; color?: string } }>(
    '/api/games/craft/events',
    async (request, reply) => {
      const playerId = request.query.playerId?.trim().slice(0, 48) || null;
      const name = request.query.name?.trim().slice(0, 32);
      const color = request.query.color?.trim().slice(0, 16);

      reply.hijack();
      const raw = reply.raw;
      raw.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        'x-accel-buffering': 'no',
        connection: 'keep-alive',
      });

      let closed = false;
      const cleanup = (): void => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        activeCleanups.delete(cleanup);
        world.detachClient(client);
        if (!raw.writableEnded && !raw.destroyed) {
          try {
            raw.end();
          } catch {
            // socket already closed
          }
        }
      };

      const client: CraftSseClient = {
        playerId,
        write(chunk: string): void {
          if (closed || raw.writableEnded || raw.destroyed) {
            cleanup();
            return;
          }
          try {
            raw.write(chunk);
          } catch {
            cleanup();
          }
        },
        close: cleanup,
      };

      const initSnap = world.attachClient(
        client,
        playerId ? { playerId, name, color } : undefined,
      );
      activeCleanups.add(cleanup);

      const heartbeat = setInterval(() => {
        client.write(': ping\n\n');
      }, HEARTBEAT_MS);
      heartbeat.unref?.();

      request.raw.on('close', cleanup);
      raw.on('close', cleanup);

      client.write(formatPartySse('init', initSnap));
    },
  );

  // ── Установка / ломание блока ──
  server.post('/api/games/craft/block', async (request, reply) => {
    const parsed = BLOCK_BODY.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Некорректные координаты или ID блока.' });
    }
    const res = world.setBlock(parsed.data);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send(res);
  });

  // ── Обновление позиции и поворота аватара ──
  server.post('/api/games/craft/move', async (request, reply) => {
    const parsed = MOVE_BODY.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Некорректные координаты игрока.' });
    }
    const player = world.updatePlayerMove(parsed.data);
    return reply.header('cache-control', 'no-store').send({ ok: true, player });
  });

  // ── Чат мира GigaCraft ──
  server.post('/api/games/craft/chat', async (request, reply) => {
    const parsed = CRAFT_CHAT_BODY.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Пустое или некорректное сообщение.' });
    }
    const res = world.postChat(parsed.data);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'no-store').send(res);
  });

  return { world };
}
