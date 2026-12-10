import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { SERVER_CREDIT } from './art.js';
import { escape } from './render.js';

export type StratGame = 'deadlock' | 'dota2' | 'cs2' | 'valorant';

export type StratTool = 'pen' | 'arrow' | 'smoke' | 'ward' | 'flash' | 'line';

export interface StratMapSpec {
  readonly id: string;
  readonly name: string;
  readonly game: StratGame;
  readonly gameLabel: string;
  readonly teamSize: number;
  readonly accent: string;
  readonly bgImageUrl?: string;
}

export interface StratPoint {
  x: number;
  y: number;
}

export interface StratStroke {
  id: string;
  tool: StratTool;
  color: string;
  width: number;
  points: StratPoint[];
}

export interface StratToken {
  id: string;
  label: string;
  team: 'A' | 'B';
  color: string;
  x: number;
  y: number;
}

export interface StratSlide {
  id: string;
  name: string;
  strokes: StratStroke[];
  tokens: StratToken[];
}

export interface StratRoomState {
  mapId: string;
  title: string;
  version: number;
  activeSlide: number;
  slides: StratSlide[];
  updatedAt: number;
}

export interface RenderStratBoardOptions {
  roomId: string;
  state: StratRoomState;
  publicBaseUrl?: string | null;
}

export interface RegisterStratRoutesOptions {
  publicBaseUrl?: string;
}

/** Прямоугольник схемы: `[x, y, w, h, kind]` в координатах `0..1`. `0` — пол, `1` — стена/укрытие, `2` — возвышение, `3` — плент. */
type LayoutRect = readonly [number, number, number, number, number?];
type LayoutZone = readonly [number, number, number, string, 'site' | 'a' | 'b' | 'mid' | 'tp'];
type LayoutLabel = readonly [number, number, string];
type LayoutLink = readonly [number, number, number, number];

interface MapLayout {
  readonly special?: 'deadlock' | 'dota';
  readonly spawnA: readonly [number, number];
  readonly spawnB: readonly [number, number];
  readonly spread: 'h' | 'v' | 'diag';
  readonly teamALabel: string;
  readonly teamBLabel: string;
  readonly rects: readonly LayoutRect[];
  readonly zones: readonly LayoutZone[];
  readonly labels: readonly LayoutLabel[];
  readonly links?: readonly LayoutLink[];
}

const DEFAULT_MAP_ID = 'dl-cursed-apple';
const DEFAULT_TITLE = 'Новая тактика';
const DEFAULT_SLIDE_NAME = 'Дефолт';
const TEAM_A_COLOR = '#f5a623';
const TEAM_B_COLOR = '#5eb2ff';
const DEFAULT_STROKE_COLOR = '#c8ff2e';

const MAX_SLIDES = 12;
const MAX_STROKES_PER_SLIDE = 300;
const MAX_POINTS_PER_STROKE = 200;
const MAX_TOKENS_PER_SLIDE = 24;
const MAX_ROOMS = 200;
const ROOM_TTL_MS = 6 * 60 * 60 * 1_000;
const MAX_STATE_BYTES = 262_144;
const MAX_CURSOR_BYTES = 2_048;
const SSE_HEARTBEAT_MS = 20_000;

const ROOM_ID_RE = /^[a-zA-Z0-9_-]{4,24}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const VALID_TOOLS = new Set<string>(['pen', 'arrow', 'smoke', 'ward', 'flash', 'line']);

const GAME_GROUPS: readonly { game: StratGame; label: string }[] = [
  { game: 'deadlock', label: 'Deadlock' },
  { game: 'dota2', label: 'Dota 2' },
  { game: 'cs2', label: 'Counter-Strike 2' },
  { game: 'valorant', label: 'Valorant' },
];

const SWATCH_COLORS: readonly { hex: string; label: string }[] = [
  { hex: '#c8ff2e', label: 'Лайм' },
  { hex: '#f5a623', label: 'Янтарь' },
  { hex: '#5eb2ff', label: 'Небо' },
  { hex: '#ff5a6e', label: 'Коралл' },
  { hex: '#b78bfa', label: 'Фиолет' },
  { hex: '#3de0a0', label: 'Мята' },
  { hex: '#f4f7ff', label: 'Белый' },
];

export const STRAT_MAPS: readonly StratMapSpec[] = [
  {
    id: 'dl-cursed-apple',
    name: 'Deadlock · Карта 3/4 линии',
    game: 'deadlock',
    gameLabel: 'Deadlock',
    teamSize: 6,
    accent: '#c8ff2e',
  },
  {
    id: 'dota-map',
    name: 'Dota 2 · Миникарта',
    game: 'dota2',
    gameLabel: 'Dota 2',
    teamSize: 5,
    accent: '#e07a2f',
    bgImageUrl: 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/minimap/minimap.jpg',
  },
  { id: 'cs2-mirage', name: 'CS2 · Mirage', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-dust2', name: 'CS2 · Dust II', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-inferno', name: 'CS2 · Inferno', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-ancient', name: 'CS2 · Ancient', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-nuke', name: 'CS2 · Nuke', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-anubis', name: 'CS2 · Anubis', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-overpass', name: 'CS2 · Overpass', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-vertigo', name: 'CS2 · Vertigo', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'cs2-train', name: 'CS2 · Train', game: 'cs2', gameLabel: 'CS2', teamSize: 5, accent: '#f5a623' },
  { id: 'val-ascent', name: 'Valorant · Ascent', game: 'valorant', gameLabel: 'Valorant', teamSize: 5, accent: '#ff5a6e' },
  { id: 'val-bind', name: 'Valorant · Bind', game: 'valorant', gameLabel: 'Valorant', teamSize: 5, accent: '#ff5a6e' },
  { id: 'val-haven', name: 'Valorant · Haven', game: 'valorant', gameLabel: 'Valorant', teamSize: 5, accent: '#ff5a6e' },
  { id: 'val-split', name: 'Valorant · Split', game: 'valorant', gameLabel: 'Valorant', teamSize: 5, accent: '#ff5a6e' },
  { id: 'val-lotus', name: 'Valorant · Lotus', game: 'valorant', gameLabel: 'Valorant', teamSize: 5, accent: '#ff5a6e' },
  { id: 'val-sunset', name: 'Valorant · Sunset', game: 'valorant', gameLabel: 'Valorant', teamSize: 5, accent: '#ff5a6e' },
];

const MAP_LAYOUTS: Readonly<Record<string, MapLayout>> = {
  'dl-cursed-apple': {
    special: 'deadlock',
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.11],
    spread: 'h',
    teamALabel: 'AMBER',
    teamBLabel: 'SAPPHIRE',
    rects: [],
    zones: [
      [0.5, 0.88, 0.085, 'AMBER', 'a'],
      [0.5, 0.12, 0.085, 'SAPPHIRE', 'b'],
      [0.5, 0.5, 0.068, 'MID', 'mid'],
    ],
    labels: [
      [0.14, 0.5, 'URN W'],
      [0.86, 0.5, 'URN E'],
      [0.5, 0.59, 'MID BOSS'],
    ],
  },
  'dota-map': {
    special: 'dota',
    spawnA: [0.15, 0.85],
    spawnB: [0.85, 0.15],
    spread: 'diag',
    teamALabel: 'RADIANT',
    teamBLabel: 'DIRE',
    rects: [],
    zones: [],
    labels: [],
  },
  'cs2-mirage': {
    spawnA: [0.87, 0.43],
    spawnB: [0.22, 0.72],
    spread: 'v',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.8, 0.25, 0.13, 0.36, 0],
      [0.14, 0.14, 0.66, 0.11, 0],
      [0.14, 0.16, 0.19, 0.2, 3],
      [0.18, 0.36, 0.1, 0.3, 0],
      [0.14, 0.64, 0.18, 0.18, 0],
      [0.32, 0.61, 0.26, 0.22, 3],
      [0.58, 0.63, 0.22, 0.11, 0],
      [0.44, 0.79, 0.34, 0.08, 2],
      [0.74, 0.6, 0.09, 0.24, 0],
      [0.33, 0.39, 0.47, 0.12, 0],
      [0.41, 0.51, 0.08, 0.12, 0],
      [0.31, 0.52, 0.1, 0.1, 2],
      [0.33, 0.26, 0.09, 0.15, 2],
      [0.54, 0.25, 0.07, 0.14, 0],
      [0.42, 0.69, 0.05, 0.05, 1],
      [0.51, 0.66, 0.04, 0.04, 1],
      [0.21, 0.23, 0.05, 0.05, 1],
      [0.52, 0.43, 0.04, 0.04, 1],
    ],
    zones: [
      [0.45, 0.72, 0.065, 'A', 'site'],
      [0.23, 0.25, 0.065, 'B', 'site'],
      [0.57, 0.45, 0.055, 'MID', 'mid'],
      [0.22, 0.73, 0.06, 'CT', 'b'],
      [0.87, 0.43, 0.06, 'T', 'a'],
    ],
    labels: [
      [0.56, 0.19, 'APPS'],
      [0.69, 0.68, 'RAMP'],
      [0.61, 0.83, 'PALACE'],
      [0.35, 0.56, 'JUNGLE'],
      [0.45, 0.56, 'CONN'],
      [0.37, 0.32, 'SHORT'],
      [0.23, 0.5, 'MARKET'],
    ],
  },
  'cs2-dust2': {
    spawnA: [0.45, 0.88],
    spawnB: [0.59, 0.22],
    spread: 'h',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.22, 0.81, 0.52, 0.12, 0],
      [0.11, 0.13, 0.18, 0.24, 3],
      [0.13, 0.37, 0.12, 0.44, 0],
      [0.25, 0.53, 0.16, 0.1, 0],
      [0.41, 0.17, 0.14, 0.64, 0],
      [0.29, 0.21, 0.42, 0.09, 0],
      [0.55, 0.37, 0.17, 0.1, 2],
      [0.67, 0.21, 0.08, 0.24, 2],
      [0.71, 0.14, 0.19, 0.21, 3],
      [0.79, 0.35, 0.11, 0.45, 0],
      [0.64, 0.66, 0.16, 0.14, 0],
      [0.55, 0.57, 0.1, 0.11, 0],
      [0.79, 0.22, 0.05, 0.05, 1],
      [0.18, 0.22, 0.04, 0.06, 1],
      [0.46, 0.29, 0.04, 0.03, 1],
      [0.83, 0.54, 0.04, 0.04, 1],
    ],
    zones: [
      [0.81, 0.23, 0.065, 'A', 'site'],
      [0.19, 0.23, 0.065, 'B', 'site'],
      [0.48, 0.48, 0.055, 'MID', 'mid'],
      [0.59, 0.25, 0.055, 'CT', 'b'],
      [0.45, 0.87, 0.06, 'T', 'a'],
    ],
    labels: [
      [0.84, 0.66, 'LONG'],
      [0.84, 0.77, 'PIT'],
      [0.64, 0.42, 'SHORT'],
      [0.19, 0.58, 'TUNNELS'],
      [0.33, 0.58, 'LOWER'],
      [0.35, 0.25, 'B DOORS'],
    ],
  },
  'cs2-inferno': {
    spawnA: [0.14, 0.72],
    spawnB: [0.83, 0.26],
    spread: 'v',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.08, 0.61, 0.15, 0.24, 0],
      [0.23, 0.61, 0.34, 0.11, 0],
      [0.27, 0.75, 0.4, 0.1, 2],
      [0.29, 0.34, 0.11, 0.29, 0],
      [0.38, 0.14, 0.24, 0.22, 3],
      [0.62, 0.17, 0.29, 0.18, 0],
      [0.66, 0.35, 0.09, 0.21, 0],
      [0.79, 0.35, 0.09, 0.24, 0],
      [0.64, 0.55, 0.24, 0.24, 3],
      [0.54, 0.45, 0.13, 0.13, 0],
      [0.48, 0.23, 0.05, 0.05, 1],
      [0.73, 0.64, 0.05, 0.05, 1],
      [0.82, 0.71, 0.05, 0.06, 2],
    ],
    zones: [
      [0.76, 0.67, 0.065, 'A', 'site'],
      [0.49, 0.24, 0.065, 'B', 'site'],
      [0.44, 0.66, 0.055, 'MID', 'mid'],
      [0.83, 0.26, 0.06, 'CT', 'b'],
      [0.14, 0.73, 0.06, 'T', 'a'],
    ],
    labels: [
      [0.34, 0.47, 'BANANA'],
      [0.48, 0.8, 'APPS'],
      [0.61, 0.49, 'SHORT'],
      [0.71, 0.43, 'ARCH'],
      [0.84, 0.46, 'LIBRARY'],
      [0.69, 0.21, 'CHURCH'],
    ],
  },
  'cs2-ancient': {
    spawnA: [0.5, 0.88],
    spawnB: [0.5, 0.14],
    spread: 'h',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.32, 0.81, 0.36, 0.12, 0],
      [0.32, 0.08, 0.36, 0.12, 0],
      [0.14, 0.21, 0.22, 0.22, 3],
      [0.64, 0.23, 0.23, 0.24, 3],
      [0.15, 0.43, 0.1, 0.34, 0],
      [0.2, 0.71, 0.14, 0.12, 0],
      [0.75, 0.47, 0.11, 0.31, 0],
      [0.66, 0.7, 0.12, 0.13, 0],
      [0.41, 0.36, 0.18, 0.3, 0],
      [0.44, 0.66, 0.12, 0.15, 0],
      [0.45, 0.2, 0.1, 0.16, 0],
      [0.29, 0.14, 0.1, 0.1, 2],
      [0.34, 0.37, 0.09, 0.11, 0],
      [0.58, 0.38, 0.09, 0.12, 2],
      [0.61, 0.56, 0.14, 0.1, 0],
      [0.22, 0.29, 0.05, 0.05, 1],
      [0.74, 0.33, 0.05, 0.05, 1],
    ],
    zones: [
      [0.24, 0.31, 0.065, 'A', 'site'],
      [0.75, 0.35, 0.065, 'B', 'site'],
      [0.5, 0.5, 0.055, 'MID', 'mid'],
      [0.5, 0.14, 0.058, 'CT', 'b'],
      [0.5, 0.87, 0.058, 'T', 'a'],
    ],
    labels: [
      [0.38, 0.42, 'DONUT'],
      [0.34, 0.19, 'TEMPLE'],
      [0.62, 0.44, 'CAVE'],
      [0.8, 0.62, 'RAMP B'],
      [0.2, 0.6, 'MAIN A'],
      [0.68, 0.61, 'LANE'],
    ],
  },
  'cs2-nuke': {
    spawnA: [0.13, 0.54],
    spawnB: [0.85, 0.4],
    spread: 'v',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.07, 0.38, 0.13, 0.34, 0],
      [0.78, 0.26, 0.15, 0.32, 0],
      [0.24, 0.33, 0.16, 0.24, 0],
      [0.4, 0.28, 0.24, 0.24, 3],
      [0.45, 0.51, 0.22, 0.16, 2],
      [0.28, 0.15, 0.38, 0.13, 0],
      [0.64, 0.19, 0.14, 0.24, 0],
      [0.64, 0.43, 0.14, 0.18, 2],
      [0.2, 0.69, 0.68, 0.16, 0],
      [0.2, 0.57, 0.08, 0.14, 0],
      [0.74, 0.58, 0.09, 0.13, 0],
      [0.47, 0.36, 0.05, 0.05, 1],
      [0.56, 0.39, 0.04, 0.04, 1],
      [0.48, 0.74, 0.09, 0.04, 1],
      [0.64, 0.74, 0.06, 0.04, 1],
    ],
    zones: [
      [0.51, 0.39, 0.062, 'A', 'site'],
      [0.56, 0.59, 0.058, 'B', 'site'],
      [0.44, 0.77, 0.055, 'MID', 'mid'],
      [0.85, 0.41, 0.06, 'CT', 'b'],
      [0.13, 0.54, 0.06, 'T', 'a'],
    ],
    labels: [
      [0.32, 0.45, 'LOBBY'],
      [0.48, 0.21, 'RAMP'],
      [0.7, 0.52, 'HEAVEN'],
      [0.32, 0.77, 'SILO'],
      [0.74, 0.77, 'SECRET'],
      [0.56, 0.65, 'НИЗ'],
    ],
  },
  'cs2-anubis': {
    spawnA: [0.5, 0.89],
    spawnB: [0.47, 0.14],
    spread: 'h',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.3, 0.82, 0.4, 0.11, 0],
      [0.33, 0.08, 0.3, 0.12, 0],
      [0.16, 0.3, 0.22, 0.22, 3],
      [0.65, 0.17, 0.22, 0.24, 3],
      [0.44, 0.27, 0.16, 0.38, 0],
      [0.44, 0.65, 0.14, 0.17, 2],
      [0.24, 0.52, 0.22, 0.17, 2],
      [0.19, 0.65, 0.13, 0.17, 0],
      [0.37, 0.42, 0.09, 0.1, 0],
      [0.58, 0.41, 0.16, 0.14, 0],
      [0.72, 0.41, 0.11, 0.36, 0],
      [0.62, 0.71, 0.14, 0.11, 0],
      [0.24, 0.16, 0.14, 0.16, 0],
      [0.58, 0.16, 0.09, 0.1, 0],
      [0.24, 0.38, 0.05, 0.05, 1],
      [0.75, 0.26, 0.05, 0.05, 1],
    ],
    zones: [
      [0.76, 0.28, 0.065, 'A', 'site'],
      [0.27, 0.41, 0.065, 'B', 'site'],
      [0.52, 0.46, 0.055, 'MID', 'mid'],
      [0.47, 0.14, 0.058, 'CT', 'b'],
      [0.5, 0.88, 0.058, 'T', 'a'],
    ],
    labels: [
      [0.34, 0.6, 'CANAL'],
      [0.41, 0.47, 'CONN'],
      [0.51, 0.72, 'BRIDGE'],
      [0.77, 0.58, 'MAIN A'],
      [0.25, 0.73, 'RUINS'],
      [0.64, 0.48, 'CAM'],
    ],
  },
  'cs2-overpass': {
    spawnA: [0.58, 0.88],
    spawnB: [0.41, 0.16],
    spread: 'h',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.4, 0.81, 0.36, 0.12, 0],
      [0.19, 0.13, 0.22, 0.2, 3],
      [0.41, 0.1, 0.14, 0.16, 2],
      [0.56, 0.16, 0.23, 0.22, 3],
      [0.14, 0.33, 0.1, 0.39, 0],
      [0.24, 0.33, 0.17, 0.18, 0],
      [0.24, 0.51, 0.24, 0.2, 0],
      [0.34, 0.71, 0.16, 0.12, 0],
      [0.48, 0.42, 0.1, 0.2, 0],
      [0.58, 0.38, 0.14, 0.26, 2],
      [0.72, 0.38, 0.1, 0.35, 0],
      [0.64, 0.68, 0.14, 0.13, 0],
      [0.41, 0.26, 0.15, 0.09, 0],
      [0.28, 0.21, 0.05, 0.05, 1],
      [0.66, 0.24, 0.05, 0.05, 1],
    ],
    zones: [
      [0.3, 0.23, 0.065, 'A', 'site'],
      [0.67, 0.26, 0.065, 'B', 'site'],
      [0.37, 0.6, 0.055, 'MID', 'mid'],
      [0.47, 0.17, 0.055, 'CT', 'b'],
      [0.58, 0.88, 0.058, 'T', 'a'],
    ],
    labels: [
      [0.19, 0.52, 'LONG'],
      [0.33, 0.41, 'TOILETS'],
      [0.53, 0.52, 'CONN'],
      [0.65, 0.51, 'WATER'],
      [0.77, 0.55, 'MONSTER'],
      [0.48, 0.3, 'BANK'],
    ],
  },
  'cs2-vertigo': {
    spawnA: [0.24, 0.84],
    spawnB: [0.51, 0.18],
    spread: 'h',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.12, 0.74, 0.28, 0.17, 0],
      [0.39, 0.11, 0.24, 0.15, 0],
      [0.16, 0.17, 0.22, 0.22, 3],
      [0.64, 0.48, 0.24, 0.25, 3],
      [0.16, 0.39, 0.11, 0.35, 2],
      [0.4, 0.73, 0.42, 0.12, 2],
      [0.74, 0.66, 0.11, 0.18, 0],
      [0.44, 0.26, 0.17, 0.34, 0],
      [0.35, 0.52, 0.14, 0.18, 0],
      [0.61, 0.22, 0.16, 0.26, 0],
      [0.32, 0.3, 0.12, 0.1, 0],
      [0.25, 0.26, 0.05, 0.05, 1],
      [0.75, 0.58, 0.05, 0.05, 1],
    ],
    zones: [
      [0.76, 0.6, 0.065, 'A', 'site'],
      [0.27, 0.27, 0.065, 'B', 'site'],
      [0.52, 0.42, 0.055, 'MID', 'mid'],
      [0.51, 0.18, 0.058, 'CT', 'b'],
      [0.25, 0.83, 0.058, 'T', 'a'],
    ],
    labels: [
      [0.6, 0.79, 'RAMP A'],
      [0.21, 0.56, 'STAIRS B'],
      [0.69, 0.35, 'ELEVATOR'],
      [0.42, 0.61, 'BRIDGE'],
      [0.38, 0.35, 'HEAVEN'],
    ],
  },
  'cs2-train': {
    spawnA: [0.14, 0.27],
    spawnB: [0.85, 0.71],
    spread: 'v',
    teamALabel: 'T',
    teamBLabel: 'CT',
    rects: [
      [0.08, 0.14, 0.14, 0.29, 0],
      [0.78, 0.56, 0.15, 0.3, 0],
      [0.22, 0.14, 0.58, 0.1, 0],
      [0.22, 0.31, 0.17, 0.16, 0],
      [0.39, 0.24, 0.39, 0.3, 3],
      [0.14, 0.43, 0.12, 0.38, 0],
      [0.26, 0.66, 0.13, 0.14, 0],
      [0.37, 0.6, 0.38, 0.24, 3],
      [0.49, 0.53, 0.09, 0.09, 0],
      [0.71, 0.42, 0.11, 0.19, 0],
      [0.46, 0.3, 0.15, 0.04, 1],
      [0.5, 0.38, 0.16, 0.04, 1],
      [0.44, 0.46, 0.15, 0.04, 1],
      [0.46, 0.66, 0.18, 0.04, 1],
      [0.48, 0.75, 0.17, 0.04, 1],
    ],
    zones: [
      [0.58, 0.39, 0.062, 'A', 'site'],
      [0.56, 0.72, 0.062, 'B', 'site'],
      [0.64, 0.19, 0.052, 'MID', 'mid'],
      [0.85, 0.71, 0.06, 'CT', 'b'],
      [0.14, 0.27, 0.06, 'T', 'a'],
    ],
    labels: [
      [0.3, 0.39, 'MAIN A'],
      [0.53, 0.57, 'Z-CONN'],
      [0.46, 0.19, 'IVY'],
      [0.2, 0.62, 'HALLS'],
      [0.32, 0.73, 'RAMP B'],
    ],
  },
  'val-ascent': {
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.13],
    spread: 'h',
    teamALabel: 'ATK',
    teamBLabel: 'DEF',
    rects: [
      [0.24, 0.82, 0.52, 0.11, 0],
      [0.28, 0.07, 0.44, 0.12, 0],
      [0.12, 0.21, 0.22, 0.24, 3],
      [0.66, 0.23, 0.22, 0.25, 3],
      [0.14, 0.45, 0.11, 0.37, 0],
      [0.74, 0.48, 0.11, 0.34, 0],
      [0.37, 0.36, 0.26, 0.32, 0],
      [0.42, 0.68, 0.16, 0.14, 0],
      [0.31, 0.36, 0.09, 0.14, 2],
      [0.58, 0.32, 0.1, 0.12, 2],
      [0.24, 0.14, 0.1, 0.1, 0],
      [0.65, 0.14, 0.11, 0.11, 2],
      [0.21, 0.3, 0.05, 0.05, 1],
      [0.75, 0.33, 0.05, 0.05, 1],
    ],
    zones: [
      [0.77, 0.35, 0.065, 'A', 'site'],
      [0.23, 0.33, 0.065, 'B', 'site'],
      [0.5, 0.52, 0.058, 'MID', 'mid'],
      [0.5, 0.13, 0.058, 'DEF', 'b'],
      [0.5, 0.88, 0.058, 'ATK', 'a'],
    ],
    labels: [
      [0.35, 0.43, 'MARKET'],
      [0.62, 0.38, 'TREE'],
      [0.19, 0.63, 'B MAIN'],
      [0.79, 0.64, 'A MAIN'],
      [0.5, 0.39, 'CAT'],
      [0.7, 0.19, 'HEAVEN'],
    ],
  },
  'val-bind': {
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.13],
    spread: 'h',
    teamALabel: 'ATK',
    teamBLabel: 'DEF',
    rects: [
      [0.2, 0.82, 0.6, 0.11, 0],
      [0.25, 0.07, 0.5, 0.12, 0],
      [0.13, 0.22, 0.22, 0.25, 3],
      [0.64, 0.23, 0.23, 0.26, 3],
      [0.12, 0.47, 0.1, 0.35, 0],
      [0.28, 0.47, 0.11, 0.35, 2],
      [0.56, 0.49, 0.12, 0.33, 0],
      [0.78, 0.49, 0.1, 0.33, 0],
      [0.35, 0.16, 0.29, 0.1, 0],
      [0.38, 0.52, 0.2, 0.14, 0],
      [0.22, 0.32, 0.05, 0.05, 1],
      [0.74, 0.34, 0.05, 0.05, 1],
    ],
    zones: [
      [0.75, 0.36, 0.065, 'A', 'site'],
      [0.24, 0.34, 0.065, 'B', 'site'],
      [0.48, 0.59, 0.05, 'MID', 'mid'],
      [0.58, 0.48, 0.036, 'TP', 'tp'],
      [0.29, 0.72, 0.036, 'TP', 'tp'],
      [0.17, 0.5, 0.036, 'TP', 'tp'],
      [0.67, 0.72, 0.036, 'TP', 'tp'],
      [0.5, 0.13, 0.058, 'DEF', 'b'],
      [0.5, 0.88, 0.058, 'ATK', 'a'],
    ],
    labels: [
      [0.17, 0.66, 'B LONG'],
      [0.33, 0.57, 'HOOKAH'],
      [0.62, 0.61, 'A SHORT'],
      [0.83, 0.65, 'SHOWERS'],
      [0.48, 0.21, 'LINK'],
    ],
    links: [
      [0.58, 0.48, 0.29, 0.72],
      [0.17, 0.5, 0.67, 0.72],
    ],
  },
  'val-haven': {
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.13],
    spread: 'h',
    teamALabel: 'ATK',
    teamBLabel: 'DEF',
    rects: [
      [0.18, 0.82, 0.64, 0.11, 0],
      [0.22, 0.07, 0.56, 0.12, 0],
      [0.09, 0.25, 0.18, 0.24, 3],
      [0.41, 0.27, 0.18, 0.22, 3],
      [0.73, 0.25, 0.18, 0.24, 3],
      [0.11, 0.49, 0.09, 0.33, 0],
      [0.28, 0.42, 0.11, 0.22, 2],
      [0.39, 0.49, 0.22, 0.2, 0],
      [0.45, 0.69, 0.1, 0.13, 0],
      [0.64, 0.49, 0.1, 0.27, 0],
      [0.8, 0.49, 0.09, 0.33, 0],
      [0.22, 0.19, 0.56, 0.08, 0],
      [0.17, 0.35, 0.04, 0.05, 1],
      [0.48, 0.35, 0.04, 0.05, 1],
      [0.81, 0.35, 0.04, 0.05, 1],
    ],
    zones: [
      [0.82, 0.37, 0.058, 'A', 'site'],
      [0.5, 0.38, 0.058, 'B', 'site'],
      [0.18, 0.37, 0.058, 'C', 'site'],
      [0.5, 0.58, 0.052, 'MID', 'mid'],
      [0.5, 0.13, 0.056, 'DEF', 'b'],
      [0.5, 0.88, 0.056, 'ATK', 'a'],
    ],
    labels: [
      [0.15, 0.66, 'C LONG'],
      [0.33, 0.53, 'GARAGE'],
      [0.69, 0.62, 'SHORT'],
      [0.84, 0.66, 'A LONG'],
      [0.5, 0.22, 'SPAWN LINK'],
    ],
  },
  'val-split': {
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.13],
    spread: 'h',
    teamALabel: 'ATK',
    teamBLabel: 'DEF',
    rects: [
      [0.22, 0.82, 0.56, 0.11, 0],
      [0.26, 0.07, 0.48, 0.12, 0],
      [0.11, 0.23, 0.22, 0.24, 3],
      [0.67, 0.22, 0.22, 0.24, 3],
      [0.14, 0.47, 0.11, 0.35, 0],
      [0.75, 0.46, 0.11, 0.36, 0],
      [0.41, 0.36, 0.18, 0.34, 0],
      [0.44, 0.7, 0.12, 0.12, 0],
      [0.31, 0.31, 0.12, 0.12, 2],
      [0.57, 0.3, 0.12, 0.12, 2],
      [0.25, 0.16, 0.1, 0.11, 2],
      [0.65, 0.16, 0.1, 0.11, 2],
      [0.59, 0.57, 0.16, 0.09, 0],
      [0.2, 0.33, 0.05, 0.05, 1],
      [0.76, 0.32, 0.05, 0.05, 1],
    ],
    zones: [
      [0.78, 0.34, 0.065, 'A', 'site'],
      [0.22, 0.35, 0.065, 'B', 'site'],
      [0.5, 0.52, 0.055, 'MID', 'mid'],
      [0.5, 0.13, 0.058, 'DEF', 'b'],
      [0.5, 0.88, 0.058, 'ATK', 'a'],
    ],
    labels: [
      [0.37, 0.37, 'MAIL'],
      [0.63, 0.36, 'VENTS'],
      [0.19, 0.64, 'GARAGE'],
      [0.8, 0.64, 'A MAIN'],
      [0.67, 0.61, 'SEWERS'],
    ],
  },
  'val-lotus': {
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.13],
    spread: 'h',
    teamALabel: 'ATK',
    teamBLabel: 'DEF',
    rects: [
      [0.18, 0.82, 0.64, 0.11, 0],
      [0.22, 0.07, 0.56, 0.12, 0],
      [0.09, 0.28, 0.19, 0.24, 3],
      [0.41, 0.33, 0.18, 0.22, 3],
      [0.72, 0.27, 0.19, 0.25, 3],
      [0.11, 0.52, 0.1, 0.3, 0],
      [0.43, 0.55, 0.14, 0.27, 0],
      [0.78, 0.52, 0.1, 0.3, 0],
      [0.28, 0.42, 0.13, 0.1, 2],
      [0.59, 0.42, 0.13, 0.1, 2],
      [0.24, 0.19, 0.52, 0.09, 0],
      [0.64, 0.56, 0.14, 0.11, 0],
      [0.17, 0.38, 0.04, 0.05, 1],
      [0.48, 0.42, 0.04, 0.04, 1],
      [0.8, 0.38, 0.04, 0.05, 1],
    ],
    zones: [
      [0.81, 0.39, 0.058, 'A', 'site'],
      [0.5, 0.44, 0.058, 'B', 'site'],
      [0.18, 0.4, 0.058, 'C', 'site'],
      [0.5, 0.67, 0.05, 'MID', 'mid'],
      [0.5, 0.13, 0.056, 'DEF', 'b'],
      [0.5, 0.88, 0.056, 'ATK', 'a'],
    ],
    labels: [
      [0.16, 0.67, 'MOUND'],
      [0.34, 0.47, 'DOOR C'],
      [0.65, 0.47, 'DOOR A'],
      [0.71, 0.61, 'TREE'],
      [0.83, 0.67, 'RUBBLE'],
    ],
  },
  'val-sunset': {
    spawnA: [0.5, 0.89],
    spawnB: [0.5, 0.13],
    spread: 'h',
    teamALabel: 'ATK',
    teamBLabel: 'DEF',
    rects: [
      [0.22, 0.82, 0.56, 0.11, 0],
      [0.26, 0.07, 0.48, 0.12, 0],
      [0.12, 0.24, 0.22, 0.24, 3],
      [0.66, 0.25, 0.22, 0.24, 3],
      [0.14, 0.48, 0.11, 0.34, 0],
      [0.75, 0.49, 0.11, 0.33, 0],
      [0.38, 0.38, 0.24, 0.3, 0],
      [0.42, 0.68, 0.16, 0.14, 0],
      [0.3, 0.35, 0.1, 0.14, 2],
      [0.6, 0.39, 0.09, 0.14, 0],
      [0.64, 0.58, 0.11, 0.11, 0],
      [0.22, 0.15, 0.12, 0.1, 0],
      [0.66, 0.16, 0.12, 0.1, 0],
      [0.21, 0.34, 0.05, 0.05, 1],
      [0.75, 0.35, 0.05, 0.05, 1],
    ],
    zones: [
      [0.77, 0.37, 0.065, 'A', 'site'],
      [0.23, 0.36, 0.065, 'B', 'site'],
      [0.5, 0.53, 0.056, 'MID', 'mid'],
      [0.5, 0.13, 0.058, 'DEF', 'b'],
      [0.5, 0.88, 0.058, 'ATK', 'a'],
    ],
    labels: [
      [0.35, 0.42, 'MARKET'],
      [0.64, 0.46, 'TOP MID'],
      [0.69, 0.63, 'ELBOW'],
      [0.19, 0.65, 'B MAIN'],
      [0.8, 0.65, 'A MAIN'],
      [0.5, 0.64, 'TILES'],
    ],
  },
};

const MAP_BY_ID = new Map<string, StratMapSpec>(STRAT_MAPS.map((map) => [map.id, map]));
const FALLBACK_MAP: StratMapSpec = STRAT_MAPS[0]!;
const FALLBACK_LAYOUT: MapLayout = MAP_LAYOUTS[DEFAULT_MAP_ID]!;

function resolveMap(mapId?: string): StratMapSpec {
  if (!mapId) return FALLBACK_MAP;
  return MAP_BY_ID.get(mapId) ?? FALLBACK_MAP;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundCoord(value: number): number {
  return Math.round(clamp(value, 0, 1) * 10_000) / 10_000;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeText(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  let cleaned = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13) {
      cleaned += ' ';
      continue;
    }
    if (code < 32 || (code >= 127 && code <= 159)) continue;
    const ch = raw[i]!;
    if (ch === '<' || ch === '>') continue;
    cleaned += ch;
  }
  const normalized = cleaned.trim().replace(/\s+/g, ' ').slice(0, maxLen).trim();
  return normalized.length > 0 ? normalized : fallback;
}

function sanitizeId(raw: unknown, maxLen: number, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, maxLen);
  return trimmed.length > 0 && SAFE_ID_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

function buildSpawnTokens(map: StratMapSpec): StratToken[] {
  const layout = MAP_LAYOUTS[map.id] ?? FALLBACK_LAYOUT;
  const count = map.teamSize;
  const step = count >= 6 ? 0.048 : 0.052;
  const tokens: StratToken[] = [];

  const placeTeam = (team: 'A' | 'B', color: string, center: readonly [number, number]): void => {
    const [cx, cy] = center;
    const half = (count - 1) / 2;
    for (let i = 0; i < count; i += 1) {
      const offset = (i - half) * step;
      let x = cx;
      let y = cy;
      if (layout.spread === 'h') {
        x = cx + offset;
      } else if (layout.spread === 'v') {
        y = cy + offset;
      } else {
        const diag = offset * 0.72;
        x = cx + diag;
        y = cy + diag;
      }
      tokens.push({
        id: `${team.toLowerCase()}${i + 1}`,
        label: `${team}${i + 1}`,
        team,
        color,
        x: roundCoord(clamp(x, 0.05, 0.95)),
        y: roundCoord(clamp(y, 0.05, 0.95)),
      });
    }
  };

  placeTeam('A', TEAM_A_COLOR, layout.spawnA);
  placeTeam('B', TEAM_B_COLOR, layout.spawnB);
  return tokens;
}

export function createDefaultStratState(mapId?: string, title?: string): StratRoomState {
  const map = resolveMap(mapId);
  return {
    mapId: map.id,
    title: sanitizeText(title, 64, DEFAULT_TITLE),
    version: 1,
    activeSlide: 0,
    slides: [
      {
        id: 'slide-1',
        name: DEFAULT_SLIDE_NAME,
        strokes: [],
        tokens: buildSpawnTokens(map),
      },
    ],
    updatedAt: Date.now(),
  };
}

export function sanitizeRoomId(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  return ROOM_ID_RE.test(raw) ? raw : null;
}

export function generateRoomId(): string {
  return randomBytes(6).toString('base64url');
}

function sanitizeStroke(raw: unknown, index: number): StratStroke | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.tool !== 'string' || !VALID_TOOLS.has(raw.tool)) return null;
  if (!Array.isArray(raw.points) || raw.points.length === 0) return null;

  const points: StratPoint[] = [];
  const limit = Math.min(raw.points.length, MAX_POINTS_PER_STROKE);
  for (let i = 0; i < limit; i += 1) {
    const pt = raw.points[i];
    if (!isRecord(pt)) continue;
    if (typeof pt.x !== 'number' || typeof pt.y !== 'number') continue;
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    points.push({ x: roundCoord(pt.x), y: roundCoord(pt.y) });
  }
  if (points.length === 0) return null;

  const widthRaw = typeof raw.width === 'number' && Number.isFinite(raw.width) ? raw.width : 3;
  return {
    id: sanitizeId(raw.id, 40, `st-${index + 1}`),
    tool: raw.tool as StratTool,
    color: sanitizeHexColor(raw.color, DEFAULT_STROKE_COLOR),
    width: Math.round(clamp(widthRaw, 1, 24) * 10) / 10,
    points,
  };
}

function sanitizeToken(raw: unknown, index: number): StratToken | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.x !== 'number' || typeof raw.y !== 'number') return null;
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null;
  const team: 'A' | 'B' = raw.team === 'B' ? 'B' : 'A';
  const defaultColor = team === 'A' ? TEAM_A_COLOR : TEAM_B_COLOR;
  return {
    id: sanitizeId(raw.id, 40, `tok-${index + 1}`),
    label: sanitizeText(raw.label, 8, `${team}${index + 1}`),
    team,
    color: sanitizeHexColor(raw.color, defaultColor),
    x: roundCoord(raw.x),
    y: roundCoord(raw.y),
  };
}

function sanitizeSlide(raw: unknown, index: number): StratSlide | null {
  if (!isRecord(raw)) return null;
  const strokes: StratStroke[] = [];
  if (Array.isArray(raw.strokes)) {
    const limit = Math.min(raw.strokes.length, MAX_STROKES_PER_SLIDE);
    for (let i = 0; i < limit; i += 1) {
      const stroke = sanitizeStroke(raw.strokes[i], i);
      if (stroke) strokes.push(stroke);
    }
  }
  const tokens: StratToken[] = [];
  if (Array.isArray(raw.tokens)) {
    const limit = Math.min(raw.tokens.length, MAX_TOKENS_PER_SLIDE);
    for (let i = 0; i < limit; i += 1) {
      const token = sanitizeToken(raw.tokens[i], i);
      if (token) tokens.push(token);
    }
  }
  return {
    id: sanitizeId(raw.id, 40, `slide-${index + 1}`),
    name: sanitizeText(raw.name, 32, index === 0 ? DEFAULT_SLIDE_NAME : `Слайд ${index + 1}`),
    strokes,
    tokens,
  };
}

export function sanitizeStratState(raw: unknown): StratRoomState | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.slides) || raw.slides.length === 0) return null;

  const slides: StratSlide[] = [];
  const limit = Math.min(raw.slides.length, MAX_SLIDES);
  for (let i = 0; i < limit; i += 1) {
    const slide = sanitizeSlide(raw.slides[i], i);
    if (slide) slides.push(slide);
  }
  if (slides.length === 0) return null;

  const map = typeof raw.mapId === 'string' ? resolveMap(raw.mapId) : FALLBACK_MAP;
  const rawActive = typeof raw.activeSlide === 'number' && Number.isFinite(raw.activeSlide) ? raw.activeSlide : 0;
  const rawVersion = typeof raw.version === 'number' && Number.isFinite(raw.version) ? raw.version : 1;
  const rawUpdated = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now();

  return {
    mapId: map.id,
    title: sanitizeText(raw.title, 64, DEFAULT_TITLE),
    version: Math.floor(clamp(rawVersion, 1, 1_000_000_000)),
    activeSlide: Math.floor(clamp(rawActive, 0, slides.length - 1)),
    slides,
    updatedAt: rawUpdated > 0 ? Math.floor(rawUpdated) : Date.now(),
  };
}

function serializeBootstrap(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

const FONT_LINKS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Unbounded:wght@600;700&display=swap" rel="stylesheet">';

const STRAT_STYLE = `
:root {
  --bg: #03060f;
  --panel: rgba(9, 14, 27, 0.78);
  --panel-strong: rgba(12, 19, 36, 0.92);
  --border: rgba(255, 255, 255, 0.09);
  --border-hi: rgba(200, 255, 46, 0.45);
  --accent: #c8ff2e;
  --accent-dim: rgba(200, 255, 46, 0.14);
  --text: #eef3ff;
  --muted: #8b98b8;
  --danger: #ff5a6e;
  --radius: 14px;
}
[hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  min-height: 100%;
  background:
    radial-gradient(60% 50% at 15% 0%, rgba(200, 255, 46, 0.08), transparent 70%),
    radial-gradient(50% 45% at 88% 12%, rgba(94, 178, 255, 0.09), transparent 70%),
    var(--bg);
  color: var(--text);
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.sb-shell {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr auto auto;
  gap: 10px;
  padding: 10px 14px 12px;
  max-width: 1480px;
  margin: 0 auto;
}
.sb-glass {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
}
.sb-topbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  position: relative;
  z-index: 10;
}
.sb-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.03);
  color: var(--muted);
  text-decoration: none;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.sb-back:hover {
  color: var(--text);
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.06);
}
.sb-brand {
  font-family: 'Unbounded', sans-serif;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: var(--accent);
  white-space: nowrap;
  padding: 0 4px;
}
.sb-title {
  flex: 1 1 180px;
  min-width: 130px;
  max-width: 300px;
  padding: 6px 10px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  font: 500 13px/1.2 'Inter', sans-serif;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
}
.sb-title:hover { background: rgba(255, 255, 255, 0.065); }
.sb-title:focus { border-color: var(--border-hi); background: rgba(255, 255, 255, 0.08); }
.sb-select {
  padding: 6px 28px 6px 10px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: rgba(12, 19, 36, 0.92);
  color: var(--text);
  font: 500 12px/1.2 'Inter', sans-serif;
  outline: none;
  cursor: pointer;
}
.sb-select:focus { border-color: var(--border-hi); }
.sb-spacer { flex: 1 1 auto; }
.sb-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.sb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  font: 500 12px/1.2 'Inter', sans-serif;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, border-color 0.15s, color 0.15s, transform 0.08s;
}
.sb-btn:hover { background: rgba(255, 255, 255, 0.09); border-color: rgba(255, 255, 255, 0.2); }
.sb-btn:active { transform: translateY(1px); }
.sb-btn:disabled { opacity: 0.4; cursor: default; transform: none; }
.sb-btn-accent {
  background: var(--accent-dim);
  border-color: var(--border-hi);
  color: var(--accent);
}
.sb-btn-accent:hover { background: rgba(200, 255, 46, 0.22); }
.sb-btn-danger:hover {
  border-color: rgba(255, 90, 110, 0.5);
  color: var(--danger);
  background: rgba(255, 90, 110, 0.1);
}
.sb-peers {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: var(--accent);
  background: rgba(200, 255, 46, 0.09);
  border: 1px solid rgba(200, 255, 46, 0.26);
  padding: 6px 10px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}
.sb-peers.is-offline {
  color: #f5a623;
  background: rgba(245, 166, 35, 0.1);
  border-color: rgba(245, 166, 35, 0.3);
}
.sb-main {
  display: grid;
  grid-template-columns: 184px 1fr;
  gap: 12px;
  min-height: 0;
  align-items: start;
}
.sb-toolbar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
}
.sb-group-label {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
  margin: 0 0 5px 2px;
}
.sb-tools {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sb-tool {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 7px 9px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
  font: 500 12px/1.2 'Inter', sans-serif;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s, color 0.14s, border-color 0.14s;
}
.sb-tool:hover { background: rgba(255, 255, 255, 0.05); color: var(--text); }
.sb-tool.is-active {
  background: var(--accent-dim);
  border-color: var(--border-hi);
  color: var(--accent);
}
.sb-tool-name {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.sb-tool-ico {
  width: 16px;
  text-align: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  flex: none;
}
.sb-tool-key {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  opacity: 0.55;
}
.sb-swatches {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 5px;
}
.sb-swatch {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 999px;
  border: 2px solid rgba(255, 255, 255, 0.18);
  padding: 0;
  cursor: pointer;
  transition: transform 0.12s, border-color 0.12s, box-shadow 0.12s;
}
.sb-swatch:hover { transform: scale(1.1); }
.sb-swatch.is-active {
  border-color: #ffffff;
  box-shadow: 0 0 0 2px rgba(200, 255, 46, 0.45);
  transform: scale(1.1);
}
.sb-range-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sb-range {
  flex: 1 1 auto;
  accent-color: var(--accent);
  cursor: pointer;
}
.sb-range-val {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: var(--text);
  min-width: 24px;
  text-align: right;
}
.sb-tool-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
}
.sb-tool-actions .sb-btn-wide {
  grid-column: 1 / -1;
}
.sb-hint {
  font-size: 11px;
  line-height: 1.35;
  color: var(--muted);
  padding-top: 4px;
  border-top: 1px solid var(--border);
}
.sb-stage-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  position: relative;
}
.sb-board {
  position: relative;
  width: min(100%, calc(100dvh - 152px), 920px);
  aspect-ratio: 1 / 1;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.11);
  background: #060b16;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(200, 255, 46, 0.06);
}
#sbCanvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
  user-select: none;
  cursor: crosshair;
}
#sbCanvas.mode-select { cursor: grab; }
#sbCanvas.mode-dragging { cursor: grabbing; }
.sb-slides {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  overflow-x: auto;
}
.sb-slide-nav {
  display: inline-flex;
  gap: 4px;
  flex: none;
}
.sb-slide-tabs {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: thin;
}
.sb-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.03);
  color: var(--muted);
  font: 500 12px/1.2 'Inter', sans-serif;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.14s, color 0.14s, border-color 0.14s;
}
.sb-tab:hover { color: var(--text); background: rgba(255, 255, 255, 0.07); }
.sb-tab.is-active {
  color: var(--accent);
  border-color: var(--border-hi);
  background: var(--accent-dim);
}
.sb-tab-num {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  opacity: 0.65;
}
.sb-slide-ops {
  display: inline-flex;
  gap: 5px;
  flex: none;
}
.sb-popover {
  position: fixed;
  top: 60px;
  right: 18px;
  z-index: 40;
  padding: 10px 12px;
  width: 230px;
  background: var(--panel-strong);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 12px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sb-popover-input {
  width: 100%;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.05);
  color: var(--text);
  font: 500 12px/1.2 'Inter', sans-serif;
  outline: none;
}
.sb-popover-input:focus { border-color: var(--border-hi); }
.sb-popover-row {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
.sb-toast {
  position: fixed;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  z-index: 50;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--border-hi);
  background: var(--panel-strong);
  color: var(--text);
  font: 500 12px/1.2 'Inter', sans-serif;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  pointer-events: none;
}
.sb-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--muted);
  padding: 0 4px;
}
.sb-room-code {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: var(--muted);
}
@media (max-width: 880px) {
  .sb-main {
    grid-template-columns: 1fr;
  }
  .sb-toolbar {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
  }
  .sb-tools {
    flex-direction: row;
    flex-wrap: wrap;
    flex: 1 1 100%;
  }
  .sb-tool {
    width: auto;
    padding: 6px 9px;
  }
  .sb-tool-key, .sb-hint, .sb-group-label { display: none; }
  .sb-swatches {
    display: flex;
    gap: 6px;
  }
  .sb-swatch { width: 22px; height: 22px; }
  .sb-tool-actions {
    display: flex;
    gap: 5px;
  }
  .sb-board {
    width: min(100%, 720px);
  }
}
`;

export const STRAT_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  var bootEl = document.getElementById('stratBootstrap');
  var canvas = document.getElementById('sbCanvas');
  if (!bootEl || !canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var boot;
  try {
    boot = JSON.parse(bootEl.textContent || '{}');
  } catch (e) {
    return;
  }

  var roomId = String(boot.roomId || '');
  var maps = Array.isArray(boot.maps) ? boot.maps : [];
  var layouts = boot.layouts || {};
  var shareUrlRaw = String(boot.shareUrl || '');
  var state = boot.state;
  if (!roomId || !state || !Array.isArray(state.slides) || state.slides.length === 0) return;

  var mapById = Object.create(null);
  for (var mi = 0; mi < maps.length; mi += 1) {
    mapById[maps[mi].id] = maps[mi];
  }

  var titleInput = document.getElementById('sbTitle');
  var mapSelect = document.getElementById('sbMap');
  var peersBtn = document.getElementById('sbPeers');
  var copyBtn = document.getElementById('sbCopy');
  var pngBtn = document.getElementById('sbPng');
  var exportBtn = document.getElementById('sbExport');
  var importBtn = document.getElementById('sbImport');
  var importFile = document.getElementById('sbImportFile');
  var widthInput = document.getElementById('sbWidth');
  var widthVal = document.getElementById('sbWidthVal');
  var undoBtn = document.getElementById('sbUndo');
  var clearBtn = document.getElementById('sbClear');
  var resetTokensBtn = document.getElementById('sbResetTokens');
  var prevSlideBtn = document.getElementById('sbPrevSlide');
  var nextSlideBtn = document.getElementById('sbNextSlide');
  var slideTabsEl = document.getElementById('sbSlideTabs');
  var addSlideBtn = document.getElementById('sbAddSlide');
  var dupSlideBtn = document.getElementById('sbDupSlide');
  var delSlideBtn = document.getElementById('sbDelSlide');
  var popoverEl = document.getElementById('sbPopover');
  var popoverTitle = document.getElementById('sbPopoverTitle');
  var popoverInput = document.getElementById('sbPopoverInput');
  var popoverSave = document.getElementById('sbPopoverSave');
  var popoverCancel = document.getElementById('sbPopoverCancel');
  var toastEl = document.getElementById('sbToast');
  var toolButtons = Array.prototype.slice.call(document.querySelectorAll('[data-tool]'));
  var swatchButtons = Array.prototype.slice.call(document.querySelectorAll('[data-color]'));

  var MAX_SLIDES = 12;
  var MAX_STROKES = 300;
  var MAX_POINTS = 200;
  var CURSOR_TTL_MS = 2600;
  var TOKEN_RADIUS_NORM = 0.024;

  var activeTool = 'pen';
  var activeColor = '#c8ff2e';
  var activeWidth = 4;
  var boardPx = 640;
  var dpr = 1;
  var draftStroke = null;
  var dragTokenId = null;
  var dragMoved = false;
  var activePointerId = null;
  var lastTapInfo = { id: '', time: 0 };
  var undoMap = Object.create(null);
  var remoteCursors = Object.create(null);
  var cursorRaf = 0;
  var syncTimer = 0;
  var syncSeq = 0;
  var lastCursorSent = 0;
  var toastTimer = 0;
  var popoverAction = null;
  var imageCache = Object.create(null);
  var clientId = loadOrCreateId();
  var myName = loadNickname();
  var myCursorColor = pickCursorColor(clientId);

  function loadOrCreateId() {
    try {
      var saved = window.sessionStorage.getItem('gigastrat_cid');
      if (saved && /^[a-zA-Z0-9_-]{6,40}$/.test(saved)) return saved;
    } catch (e) {}
    var generated = 'c-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    try {
      window.sessionStorage.setItem('gigastrat_cid', generated);
    } catch (e) {}
    return generated;
  }

  function loadNickname() {
    try {
      var saved = window.localStorage.getItem('gigastrat_name');
      if (saved && saved.trim()) return saved.trim().slice(0, 20);
    } catch (e) {}
    var suffix = clientId.slice(-3).toUpperCase();
    return 'Игрок-' + suffix;
  }

  function pickCursorColor(seed) {
    var palette = ['#c8ff2e', '#5eb2ff', '#f5a623', '#ff5a6e', '#b78bfa', '#3de0a0'];
    var sum = 0;
    for (var i = 0; i < seed.length; i += 1) {
      sum = (sum * 31 + seed.charCodeAt(i)) % 997;
    }
    return palette[sum % palette.length];
  }

  function genId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 9);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function round4(v) {
    return Math.round(clamp(v, 0, 1) * 10000) / 10000;
  }

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function currentSlide() {
    var idx = clamp(state.activeSlide || 0, 0, state.slides.length - 1);
    state.activeSlide = idx;
    return state.slides[idx];
  }

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.hidden = true;
    }, 2000);
  }

  function makeSpawnTokens(mapId) {
    var spec = mapById[mapId] || maps[0];
    var layout = layouts[mapId] || {};
    var count = spec && spec.teamSize ? spec.teamSize : 5;
    var step = count >= 6 ? 0.048 : 0.052;
    var spread = layout.spread || 'h';
    var spawnA = layout.spawnA || [0.5, 0.88];
    var spawnB = layout.spawnB || [0.5, 0.12];
    var out = [];
    var sides = [
      { team: 'A', color: '#f5a623', center: spawnA },
      { team: 'B', color: '#5eb2ff', center: spawnB }
    ];
    for (var s = 0; s < sides.length; s += 1) {
      var side = sides[s];
      var half = (count - 1) / 2;
      for (var i = 0; i < count; i += 1) {
        var offset = (i - half) * step;
        var x = side.center[0];
        var y = side.center[1];
        if (spread === 'h') {
          x += offset;
        } else if (spread === 'v') {
          y += offset;
        } else {
          x += offset * 0.72;
          y += offset * 0.72;
        }
        out.push({
          id: side.team.toLowerCase() + String(i + 1),
          label: side.team + String(i + 1),
          team: side.team,
          color: side.color,
          x: round4(clamp(x, 0.05, 0.95)),
          y: round4(clamp(y, 0.05, 0.95))
        });
      }
    }
    return out;
  }

  function tokensMatchSpawn(tokens, mapId) {
    var expected = makeSpawnTokens(mapId);
    if (!Array.isArray(tokens) || tokens.length !== expected.length) return false;
    for (var i = 0; i < expected.length; i += 1) {
      if (Math.abs(tokens[i].x - expected[i].x) > 0.005) return false;
      if (Math.abs(tokens[i].y - expected[i].y) > 0.005) return false;
    }
    return true;
  }

  function pushUndo(slide) {
    var stack = undoMap[slide.id];
    if (!stack) {
      stack = [];
      undoMap[slide.id] = stack;
    }
    stack.push(cloneData({ strokes: slide.strokes, tokens: slide.tokens }));
    if (stack.length > 40) stack.shift();
    updateToolbarButtons();
  }

  function updateToolbarButtons() {
    var slide = currentSlide();
    var stack = undoMap[slide.id];
    if (undoBtn) undoBtn.disabled = !stack || stack.length === 0;
    if (delSlideBtn) delSlideBtn.disabled = state.slides.length <= 1;
    if (addSlideBtn) addSlideBtn.disabled = state.slides.length >= MAX_SLIDES;
    if (dupSlideBtn) dupSlideBtn.disabled = state.slides.length >= MAX_SLIDES;
    if (prevSlideBtn) prevSlideBtn.disabled = state.activeSlide <= 0;
    if (nextSlideBtn) nextSlideBtn.disabled = state.activeSlide >= state.slides.length - 1;
  }

  function setTool(tool) {
    activeTool = tool;
    for (var i = 0; i < toolButtons.length; i += 1) {
      var btn = toolButtons[i];
      btn.classList.toggle('is-active', btn.getAttribute('data-tool') === tool);
    }
    canvas.classList.toggle('mode-select', tool === 'select');
    if (tool !== 'select') canvas.classList.remove('mode-dragging');
  }

  function setColor(hex) {
    activeColor = hex;
    for (var i = 0; i < swatchButtons.length; i += 1) {
      var btn = swatchButtons[i];
      btn.classList.toggle('is-active', btn.getAttribute('data-color') === hex);
    }
  }

  function openPopover(title, initialValue, maxLen, onSave) {
    if (!popoverEl || !popoverInput || !popoverTitle) return;
    popoverTitle.textContent = title;
    popoverInput.value = initialValue;
    popoverInput.maxLength = maxLen;
    popoverAction = onSave;
    popoverEl.hidden = false;
    window.setTimeout(function () {
      popoverInput.focus();
      popoverInput.select();
    }, 0);
  }

  function closePopover() {
    if (!popoverEl) return;
    popoverEl.hidden = true;
    popoverAction = null;
  }

  function submitPopover() {
    if (!popoverAction || !popoverInput) return;
    var fn = popoverAction;
    var val = popoverInput.value.trim();
    closePopover();
    if (val) fn(val);
  }

  function renderSlideTabs() {
    if (!slideTabsEl) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < state.slides.length; i += 1) {
      (function (index, slide) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sb-tab' + (index === state.activeSlide ? ' is-active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', index === state.activeSlide ? 'true' : 'false');
        btn.title = 'Двойной клик — переименовать';

        var num = document.createElement('span');
        num.className = 'sb-tab-num';
        num.textContent = String(index + 1);

        var nameSpan = document.createElement('span');
        nameSpan.textContent = slide.name;

        btn.appendChild(num);
        btn.appendChild(nameSpan);

        btn.addEventListener('click', function () {
          if (state.activeSlide === index) return;
          state.activeSlide = index;
          draftStroke = null;
          dragTokenId = null;
          syncControls();
          render();
          scheduleSync();
        });

        btn.addEventListener('dblclick', function () {
          openPopover('Название слайда', slide.name, 32, function (nextName) {
            slide.name = nextName;
            renderSlideTabs();
            scheduleSync();
          });
        });

        frag.appendChild(btn);
      })(i, state.slides[i]);
    }
    slideTabsEl.replaceChildren(frag);
  }

  function syncControls() {
    if (titleInput && document.activeElement !== titleInput) {
      titleInput.value = state.title || '';
    }
    if (mapSelect && mapSelect.value !== state.mapId) {
      mapSelect.value = state.mapId;
    }
    ensureMapImage(state.mapId);
    renderSlideTabs();
    updateToolbarButtons();
  }

  function setPeerCount(count, offline) {
    if (!peersBtn) return;
    var n = Math.max(1, Number(count) || 1);
    peersBtn.textContent = '\u25cf ' + String(n) + ' в комнате';
    peersBtn.classList.toggle('is-offline', Boolean(offline));
  }

  function ensureMapImage(mapId) {
    var spec = mapById[mapId];
    if (!spec || !spec.bgImageUrl) return null;
    var entry = imageCache[mapId];
    if (entry) return entry;

    entry = { img: null, status: 'loading', corsOk: false };
    imageCache[mapId] = entry;

    var corsImg = new window.Image();
    corsImg.crossOrigin = 'anonymous';
    corsImg.onload = function () {
      entry.img = corsImg;
      entry.status = 'ready';
      entry.corsOk = true;
      render();
    };
    corsImg.onerror = function () {
      var plainImg = new window.Image();
      plainImg.onload = function () {
        entry.img = plainImg;
        entry.status = 'ready';
        entry.corsOk = false;
        render();
      };
      plainImg.onerror = function () {
        entry.status = 'error';
      };
      plainImg.src = spec.bgImageUrl;
    };
    corsImg.src = spec.bgImageUrl;
    return entry;
  }

  function drawGrid(g, size) {
    g.fillStyle = '#070c17';
    g.fillRect(0, 0, size, size);

    var step = size / 8;
    g.strokeStyle = 'rgba(180, 205, 245, 0.045)';
    g.lineWidth = 1;
    g.beginPath();
    for (var i = 1; i < 8; i += 1) {
      var pos = Math.round(i * step) + 0.5;
      g.moveTo(pos, 0);
      g.lineTo(pos, size);
      g.moveTo(0, pos);
      g.lineTo(size, pos);
    }
    g.stroke();

    var fontSize = Math.max(9, Math.round(size * 0.013));
    g.font = '500 ' + fontSize + 'px "JetBrains Mono", monospace';
    g.fillStyle = 'rgba(155, 175, 212, 0.28)';
    g.textAlign = 'center';
    g.textBaseline = 'top';
    var cols = 'ABCDEFGH';
    for (var c = 0; c < 8; c += 1) {
      g.fillText(cols.charAt(c), (c + 0.5) * step, size * 0.008);
    }
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    for (var r = 0; r < 8; r += 1) {
      g.fillText(String(r + 1), size * 0.009, (r + 0.5) * step);
    }
  }

  function drawHatch(g, x, y, w, h, color) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.strokeStyle = color;
    g.lineWidth = 1;
    var gap = Math.max(7, Math.round(Math.min(w, h) * 0.1));
    g.beginPath();
    for (var d = -h; d < w + h; d += gap) {
      g.moveTo(x + d, y);
      g.lineTo(x + d - h, y + h);
    }
    g.stroke();
    g.restore();
  }

  function drawDeadlockMap(g, size) {
    var cx = size * 0.5;
    var cy = size * 0.5;

    var radAmber = g.createRadialGradient(cx, size * 0.89, size * 0.01, cx, size * 0.89, size * 0.25);
    radAmber.addColorStop(0, 'rgba(245, 166, 35, 0.22)');
    radAmber.addColorStop(1, 'rgba(245, 166, 35, 0)');
    g.fillStyle = radAmber;
    g.fillRect(0, 0, size, size);

    var radSapphire = g.createRadialGradient(cx, size * 0.11, size * 0.01, cx, size * 0.11, size * 0.25);
    radSapphire.addColorStop(0, 'rgba(94, 178, 255, 0.22)');
    radSapphire.addColorStop(1, 'rgba(94, 178, 255, 0)');
    g.fillStyle = radSapphire;
    g.fillRect(0, 0, size, size);

    g.strokeStyle = 'rgba(200, 218, 248, 0.14)';
    g.fillStyle = 'rgba(17, 26, 44, 0.72)';
    g.lineWidth = Math.max(1.2, size * 0.002);
    g.beginPath();
    g.arc(cx, cy, size * 0.435, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    var lanes = [
      { bend: -0.35, color: 'rgba(232, 198, 77, 0.58)', width: 0.036 },
      { bend: -0.115, color: 'rgba(238, 134, 72, 0.56)', width: 0.032 },
      { bend: 0.115, color: 'rgba(94, 178, 255, 0.56)', width: 0.032 },
      { bend: 0.35, color: 'rgba(183, 139, 250, 0.58)', width: 0.036 }
    ];
    for (var i = 0; i < lanes.length; i += 1) {
      var ln = lanes[i];
      g.strokeStyle = 'rgba(28, 40, 66, 0.9)';
      g.lineWidth = size * ln.width;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx, size * 0.12);
      g.bezierCurveTo(cx + size * ln.bend, size * 0.26, cx + size * ln.bend, size * 0.74, cx, size * 0.88);
      g.stroke();

      g.strokeStyle = ln.color;
      g.lineWidth = Math.max(2, size * 0.004);
      g.beginPath();
      g.moveTo(cx, size * 0.12);
      g.bezierCurveTo(cx + size * ln.bend, size * 0.26, cx + size * ln.bend, size * 0.74, cx, size * 0.88);
      g.stroke();
    }

    g.strokeStyle = 'rgba(200, 218, 248, 0.12)';
    g.lineWidth = size * 0.022;
    g.beginPath();
    g.moveTo(size * 0.16, cy);
    g.lineTo(size * 0.84, cy);
    g.moveTo(size * 0.23, size * 0.33);
    g.lineTo(size * 0.77, size * 0.33);
    g.moveTo(size * 0.23, size * 0.67);
    g.lineTo(size * 0.77, size * 0.67);
    g.stroke();

    var blocks = [
      [0.29, 0.37, 0.07, 0.09],
      [0.64, 0.37, 0.07, 0.09],
      [0.29, 0.54, 0.07, 0.09],
      [0.64, 0.54, 0.07, 0.09],
      [0.19, 0.44, 0.05, 0.12],
      [0.76, 0.44, 0.05, 0.12]
    ];
    for (var b = 0; b < blocks.length; b += 1) {
      var bk = blocks[b];
      g.fillStyle = '#070c17';
      g.strokeStyle = 'rgba(196, 214, 240, 0.18)';
      g.lineWidth = 1;
      g.fillRect(bk[0] * size, bk[1] * size, bk[2] * size, bk[3] * size);
      g.strokeRect(bk[0] * size, bk[1] * size, bk[2] * size, bk[3] * size);
    }

    g.fillStyle = 'rgba(200, 255, 46, 0.08)';
    g.strokeStyle = 'rgba(200, 255, 46, 0.45)';
    g.lineWidth = Math.max(1.5, size * 0.0028);
    g.beginPath();
    g.arc(cx, cy, size * 0.068, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    var urns = [0.14, 0.86];
    for (var u = 0; u < urns.length; u += 1) {
      g.fillStyle = 'rgba(200, 255, 46, 0.12)';
      g.strokeStyle = 'rgba(200, 255, 46, 0.45)';
      g.beginPath();
      g.arc(urns[u] * size, cy, size * 0.022, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }

  function drawDotaFallback(g, size) {
    g.fillStyle = '#0a121d';
    g.fillRect(size * 0.05, size * 0.05, size * 0.9, size * 0.9);

    var rad = g.createRadialGradient(size * 0.14, size * 0.86, size * 0.02, size * 0.14, size * 0.86, size * 0.45);
    rad.addColorStop(0, 'rgba(61, 224, 160, 0.24)');
    rad.addColorStop(1, 'rgba(61, 224, 160, 0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, size, size);

    var dire = g.createRadialGradient(size * 0.86, size * 0.14, size * 0.02, size * 0.86, size * 0.14, size * 0.45);
    dire.addColorStop(0, 'rgba(255, 90, 110, 0.24)');
    dire.addColorStop(1, 'rgba(255, 90, 110, 0)');
    g.fillStyle = dire;
    g.fillRect(0, 0, size, size);

    g.strokeStyle = 'rgba(72, 162, 235, 0.34)';
    g.lineWidth = size * 0.075;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(size * 0.14, size * 0.21);
    g.bezierCurveTo(size * 0.36, size * 0.39, size * 0.62, size * 0.61, size * 0.86, size * 0.79);
    g.stroke();

    g.strokeStyle = 'rgba(130, 208, 255, 0.4)';
    g.lineWidth = Math.max(2, size * 0.005);
    g.beginPath();
    g.moveTo(size * 0.15, size * 0.22);
    g.bezierCurveTo(size * 0.36, size * 0.39, size * 0.62, size * 0.61, size * 0.85, size * 0.78);
    g.stroke();

    g.strokeStyle = 'rgba(215, 224, 240, 0.2)';
    g.lineWidth = size * 0.052;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(size * 0.14, size * 0.78);
    g.lineTo(size * 0.14, size * 0.14);
    g.lineTo(size * 0.78, size * 0.14);
    g.moveTo(size * 0.22, size * 0.86);
    g.lineTo(size * 0.86, size * 0.86);
    g.lineTo(size * 0.86, size * 0.22);
    g.moveTo(size * 0.18, size * 0.82);
    g.lineTo(size * 0.82, size * 0.18);
    g.stroke();

    g.fillStyle = 'rgba(61, 224, 160, 0.16)';
    g.strokeStyle = 'rgba(61, 224, 160, 0.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(size * 0.15, size * 0.85, size * 0.095, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = 'rgba(255, 90, 110, 0.16)';
    g.strokeStyle = 'rgba(255, 90, 110, 0.6)';
    g.beginPath();
    g.arc(size * 0.85, size * 0.15, size * 0.095, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    var pits = [
      [0.14, 0.17],
      [0.86, 0.83]
    ];
    for (var p = 0; p < pits.length; p += 1) {
      g.fillStyle = 'rgba(245, 166, 35, 0.16)';
      g.strokeStyle = 'rgba(245, 166, 35, 0.68)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(pits[p][0] * size, pits[p][1] * size, size * 0.036, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    var towers = [
      [0.14, 0.39, '#3de0a0'], [0.14, 0.58, '#3de0a0'], [0.41, 0.59, '#3de0a0'],
      [0.32, 0.68, '#3de0a0'], [0.73, 0.86, '#3de0a0'], [0.49, 0.86, '#3de0a0'],
      [0.27, 0.14, '#ff5a6e'], [0.51, 0.14, '#ff5a6e'], [0.59, 0.41, '#ff5a6e'],
      [0.68, 0.32, '#ff5a6e'], [0.86, 0.61, '#ff5a6e'], [0.86, 0.42, '#ff5a6e']
    ];
    for (var t = 0; t < towers.length; t += 1) {
      g.fillStyle = towers[t][2];
      g.beginPath();
      g.arc(towers[t][0] * size, towers[t][1] * size, Math.max(3, size * 0.0085), 0, Math.PI * 2);
      g.fill();
    }

    var fs = Math.max(10, Math.round(size * 0.017));
    g.font = '600 ' + fs + 'px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#7ff0c2';
    g.fillText('RADIANT', size * 0.15, size * 0.85);
    g.fillStyle = '#ff98a4';
    g.fillText('DIRE', size * 0.85, size * 0.15);
    g.font = '600 ' + Math.max(8, Math.round(size * 0.012)) + 'px "JetBrains Mono", monospace';
    g.fillStyle = '#f8ca74';
    g.fillText('ROSH', size * 0.14, size * 0.17);
    g.fillText('ROSH', size * 0.86, size * 0.83);
    g.fillStyle = 'rgba(220, 232, 255, 0.55)';
    g.fillText('MID', size * 0.5, size * 0.5);
  }

  function drawMapBackground(g, size, mapId, forExport) {
    drawGrid(g, size);
    var spec = mapById[mapId];
    var layout = layouts[mapId];

    if (layout && layout.special === 'dota') {
      var entry = ensureMapImage(mapId);
      if (entry && entry.status === 'ready' && entry.img && (!forExport || entry.corsOk)) {
        g.save();
        g.globalAlpha = 0.92;
        g.drawImage(entry.img, 0, 0, size, size);
        g.restore();
        g.fillStyle = 'rgba(4, 8, 18, 0.16)';
        g.fillRect(0, 0, size, size);
        return;
      }
      drawDotaFallback(g, size);
      return;
    }

    if (layout && layout.special === 'deadlock') {
      drawDeadlockMap(g, size);
    }

    if (!layout) return;

    var rects = layout.rects || [];
    for (var i = 0; i < rects.length; i += 1) {
      var rc = rects[i];
      var x = rc[0] * size;
      var y = rc[1] * size;
      var w = rc[2] * size;
      var h = rc[3] * size;
      var kind = rc[4] || 0;
      if (kind === 1) {
        g.fillStyle = '#060a14';
        g.strokeStyle = 'rgba(205, 222, 248, 0.34)';
        g.lineWidth = Math.max(1.2, size * 0.002);
        g.fillRect(x, y, w, h);
        g.strokeRect(x, y, w, h);
      } else if (kind === 2) {
        g.fillStyle = '#18253e';
        g.strokeStyle = 'rgba(194, 214, 245, 0.28)';
        g.lineWidth = Math.max(1, size * 0.0018);
        g.fillRect(x, y, w, h);
        g.strokeRect(x, y, w, h);
      } else if (kind === 3) {
        g.fillStyle = spec && spec.game === 'valorant' ? 'rgba(255, 90, 110, 0.14)' : 'rgba(200, 255, 46, 0.11)';
        g.fillRect(x, y, w, h);
        drawHatch(
          g,
          x,
          y,
          w,
          h,
          spec && spec.game === 'valorant' ? 'rgba(255, 90, 110, 0.2)' : 'rgba(200, 255, 46, 0.16)'
        );
        g.save();
        g.setLineDash([6, 4]);
        g.strokeStyle = spec && spec.game === 'valorant' ? 'rgba(255, 90, 110, 0.62)' : 'rgba(200, 255, 46, 0.56)';
        g.lineWidth = Math.max(1.5, size * 0.0025);
        g.strokeRect(x, y, w, h);
        g.restore();
      } else {
        g.fillStyle = '#111b2e';
        g.strokeStyle = 'rgba(186, 208, 242, 0.22)';
        g.lineWidth = Math.max(1, size * 0.0018);
        g.fillRect(x, y, w, h);
        g.strokeRect(x, y, w, h);
      }
    }

    var links = layout.links || [];
    if (links.length > 0) {
      g.save();
      g.setLineDash([5, 5]);
      g.strokeStyle = 'rgba(183, 139, 250, 0.55)';
      g.lineWidth = Math.max(1.4, size * 0.0024);
      for (var li = 0; li < links.length; li += 1) {
        var lk = links[li];
        g.beginPath();
        g.moveTo(lk[0] * size, lk[1] * size);
        g.lineTo(lk[2] * size, lk[3] * size);
        g.stroke();
      }
      g.restore();
    }

    var labels = layout.labels || [];
    var labelFont = Math.max(8, Math.round(size * 0.0135));
    g.font = '600 ' + labelFont + 'px "JetBrains Mono", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(196, 212, 240, 0.44)';
    for (var ti = 0; ti < labels.length; ti += 1) {
      var lb = labels[ti];
      g.fillText(lb[2], lb[0] * size, lb[1] * size);
    }

    var zones = layout.zones || [];
    for (var zi = 0; zi < zones.length; zi += 1) {
      var z = zones[zi];
      var zx = z[0] * size;
      var zy = z[1] * size;
      var zr = z[2] * size;
      var zLabel = z[3];
      var tone = z[4];
      var fill = 'rgba(200, 255, 46, 0.14)';
      var stroke = 'rgba(200, 255, 46, 0.72)';
      var textCol = '#dfff7c';
      if (tone === 'a') {
        fill = 'rgba(245, 166, 35, 0.16)';
        stroke = 'rgba(245, 166, 35, 0.72)';
        textCol = '#ffd080';
      } else if (tone === 'b') {
        fill = 'rgba(94, 178, 255, 0.16)';
        stroke = 'rgba(94, 178, 255, 0.72)';
        textCol = '#9fd3ff';
      } else if (tone === 'mid') {
        fill = 'rgba(255, 255, 255, 0.05)';
        stroke = 'rgba(216, 228, 250, 0.32)';
        textCol = 'rgba(232, 240, 255, 0.75)';
      } else if (tone === 'tp') {
        fill = 'rgba(183, 139, 250, 0.18)';
        stroke = 'rgba(183, 139, 250, 0.75)';
        textCol = '#dec7ff';
      } else if (spec && spec.game === 'valorant') {
        fill = 'rgba(255, 90, 110, 0.18)';
        stroke = 'rgba(255, 90, 110, 0.78)';
        textCol = '#ff9aa6';
      }
      g.fillStyle = fill;
      g.strokeStyle = stroke;
      g.lineWidth = Math.max(1.4, size * 0.0022);
      g.beginPath();
      g.arc(zx, zy, zr, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      var zfs = zLabel.length <= 1 ? Math.max(13, Math.round(size * 0.028)) : Math.max(9, Math.round(size * 0.0145));
      g.font = '700 ' + zfs + 'px "Unbounded", "JetBrains Mono", sans-serif';
      g.fillStyle = textCol;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(zLabel, zx, zy);
    }

    if (spec) {
      g.font = '600 ' + Math.max(9, Math.round(size * 0.014)) + 'px "JetBrains Mono", monospace';
      g.fillStyle = 'rgba(220, 232, 255, 0.34)';
      g.textAlign = 'right';
      g.textBaseline = 'bottom';
      g.fillText(spec.name.toUpperCase(), size * 0.975, size * 0.982);
    }
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '#c8ff2e').replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16);
    if (!isFinite(num)) return 'rgba(200,255,46,' + alpha + ')';
    var r = (num >> 16) & 255;
    var g = (num >> 8) & 255;
    var b = num & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function drawStroke(g, size, stroke) {
    var pts = stroke.points;
    if (!pts || pts.length === 0) return;
    var color = stroke.color || '#c8ff2e';
    var lw = Math.max(1.2, (stroke.width || 3) * (size / 720));
    var p0 = pts[0];
    var pLast = pts[pts.length - 1];
    var x0 = p0.x * size;
    var y0 = p0.y * size;
    var x1 = pLast.x * size;
    var y1 = pLast.y * size;

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';

    if (stroke.tool === 'pen') {
      g.strokeStyle = color;
      g.lineWidth = lw;
      g.shadowColor = hexToRgba(color, 0.45);
      g.shadowBlur = lw * 1.8;
      g.beginPath();
      g.moveTo(x0, y0);
      if (pts.length === 1) {
        g.lineTo(x0 + 0.1, y0 + 0.1);
      } else {
        for (var i = 1; i < pts.length - 1; i += 1) {
          var mx = ((pts[i].x + pts[i + 1].x) * 0.5) * size;
          var my = ((pts[i].y + pts[i + 1].y) * 0.5) * size;
          g.quadraticCurveTo(pts[i].x * size, pts[i].y * size, mx, my);
        }
        g.lineTo(x1, y1);
      }
      g.stroke();
    } else if (stroke.tool === 'line') {
      g.strokeStyle = color;
      g.lineWidth = lw;
      g.shadowColor = hexToRgba(color, 0.45);
      g.shadowBlur = lw * 1.6;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    } else if (stroke.tool === 'arrow') {
      var angle = Math.atan2(y1 - y0, x1 - x0);
      var dist = Math.hypot(x1 - x0, y1 - y0);
      var head = Math.max(lw * 3.4, Math.min(size * 0.042, dist * 0.42 + lw * 2));
      g.strokeStyle = color;
      g.lineWidth = lw;
      g.shadowColor = hexToRgba(color, 0.7);
      g.shadowBlur = lw * 2.4;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();

      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x1 - head * Math.cos(angle - Math.PI / 6.5), y1 - head * Math.sin(angle - Math.PI / 6.5));
      g.lineTo(x1 - head * 0.68 * Math.cos(angle), y1 - head * 0.68 * Math.sin(angle));
      g.lineTo(x1 - head * Math.cos(angle + Math.PI / 6.5), y1 - head * Math.sin(angle + Math.PI / 6.5));
      g.closePath();
      g.fill();
    } else if (stroke.tool === 'smoke') {
      var dragR = Math.hypot(x1 - x0, y1 - y0);
      var sr = clamp(dragR > size * 0.016 ? dragR : size * (0.048 + lw * 0.0028), size * 0.028, size * 0.18);
      var grad = g.createRadialGradient(x0, y0, sr * 0.12, x0, y0, sr);
      grad.addColorStop(0, hexToRgba(color, 0.52));
      grad.addColorStop(0.68, hexToRgba(color, 0.28));
      grad.addColorStop(1, hexToRgba(color, 0.06));
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x0, y0, sr, 0, Math.PI * 2);
      g.fill();

      var puffs = 6;
      g.fillStyle = hexToRgba('#eef4ff', 0.1);
      for (var pf = 0; pf < puffs; pf += 1) {
        var pa = (pf / puffs) * Math.PI * 2 + 0.4;
        g.beginPath();
        g.arc(x0 + Math.cos(pa) * sr * 0.34, y0 + Math.sin(pa) * sr * 0.34, sr * 0.42, 0, Math.PI * 2);
        g.fill();
      }

      g.setLineDash([5, 4]);
      g.strokeStyle = hexToRgba(color, 0.85);
      g.lineWidth = Math.max(1.4, size * 0.0024);
      g.beginPath();
      g.arc(x0, y0, sr, 0, Math.PI * 2);
      g.stroke();
    } else if (stroke.tool === 'ward') {
      var wDrag = Math.hypot(x1 - x0, y1 - y0);
      var wr = clamp(wDrag > size * 0.02 ? wDrag : size * 0.115, size * 0.04, size * 0.26);
      var wGrad = g.createRadialGradient(x0, y0, wr * 0.08, x0, y0, wr);
      wGrad.addColorStop(0, hexToRgba(color, 0.26));
      wGrad.addColorStop(0.75, hexToRgba(color, 0.08));
      wGrad.addColorStop(1, hexToRgba(color, 0));
      g.fillStyle = wGrad;
      g.beginPath();
      g.arc(x0, y0, wr, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = hexToRgba(color, 0.72);
      g.lineWidth = Math.max(1.4, size * 0.0022);
      g.setLineDash([8, 5]);
      g.beginPath();
      g.arc(x0, y0, wr, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);

      g.strokeStyle = hexToRgba(color, 0.32);
      g.beginPath();
      g.arc(x0, y0, wr * 0.52, 0, Math.PI * 2);
      g.stroke();

      var core = Math.max(6, size * 0.013);
      g.fillStyle = '#070c17';
      g.strokeStyle = color;
      g.lineWidth = Math.max(1.8, size * 0.003);
      g.shadowColor = hexToRgba(color, 0.75);
      g.shadowBlur = 10;
      g.beginPath();
      g.moveTo(x0 - core * 1.25, y0);
      g.quadraticCurveTo(x0, y0 - core * 0.95, x0 + core * 1.25, y0);
      g.quadraticCurveTo(x0, y0 + core * 0.95, x0 - core * 1.25, y0);
      g.fill();
      g.stroke();

      g.fillStyle = color;
      g.beginPath();
      g.arc(x0, y0, core * 0.36, 0, Math.PI * 2);
      g.fill();
    } else if (stroke.tool === 'flash') {
      var tailDist = Math.hypot(x1 - x0, y1 - y0);
      var fx = tailDist > size * 0.014 ? x1 : x0;
      var fy = tailDist > size * 0.014 ? y1 : y0;
      if (tailDist > size * 0.014) {
        g.setLineDash([4, 4]);
        g.strokeStyle = hexToRgba(color, 0.65);
        g.lineWidth = Math.max(1.3, lw * 0.6);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(fx, fy);
        g.stroke();
        g.setLineDash([]);
      }
      var fr = Math.max(11, size * (0.025 + lw * 0.0014));
      var fGrad = g.createRadialGradient(fx, fy, fr * 0.08, fx, fy, fr * 1.85);
      fGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      fGrad.addColorStop(0.35, hexToRgba(color, 0.55));
      fGrad.addColorStop(1, hexToRgba(color, 0));
      g.fillStyle = fGrad;
      g.beginPath();
      g.arc(fx, fy, fr * 1.85, 0, Math.PI * 2);
      g.fill();

      var spikes = 8;
      g.fillStyle = '#ffffff';
      g.strokeStyle = color;
      g.lineWidth = Math.max(1.2, size * 0.002);
      g.beginPath();
      for (var sp = 0; sp < spikes * 2; sp += 1) {
        var sa = (sp * Math.PI) / spikes - Math.PI / 2;
        var rad = sp % 2 === 0 ? fr : fr * 0.34;
        var sx = fx + Math.cos(sa) * rad;
        var sy = fy + Math.sin(sa) * rad;
        if (sp === 0) g.moveTo(sx, sy);
        else g.lineTo(sx, sy);
      }
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  function drawToken(g, size, token, isDragged) {
    var x = token.x * size;
    var y = token.y * size;
    var r = Math.max(11, size * TOKEN_RADIUS_NORM);
    var color = token.color || (token.team === 'B' ? '#5eb2ff' : '#f5a623');

    g.save();
    g.shadowColor = isDragged ? hexToRgba(color, 0.85) : 'rgba(0, 0, 0, 0.65)';
    g.shadowBlur = isDragged ? 16 : 8;
    g.fillStyle = '#091020';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();

    g.lineWidth = isDragged ? Math.max(2.8, size * 0.0046) : Math.max(2.1, size * 0.0034);
    g.strokeStyle = color;
    g.stroke();

    g.shadowBlur = 0;
    g.fillStyle = hexToRgba(color, 0.22);
    g.beginPath();
    g.arc(x, y, r * 0.78, 0, Math.PI * 2);
    g.fill();

    var text = String(token.label || token.team || '?');
    var scale = text.length <= 2 ? 0.84 : text.length <= 4 ? 0.66 : 0.54;
    g.font = '700 ' + Math.max(8, Math.round(r * scale)) + 'px "JetBrains Mono", monospace';
    g.fillStyle = '#f5f8ff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x, y + 0.5);
    g.restore();
  }

  function drawRemoteCursors(g, size) {
    var now = Date.now();
    var hasActive = false;
    var keys = Object.keys(remoteCursors);
    for (var i = 0; i < keys.length; i += 1) {
      var id = keys[i];
      var cur = remoteCursors[id];
      var age = now - cur.seenAt;
      if (age >= CURSOR_TTL_MS) {
        delete remoteCursors[id];
        continue;
      }
      hasActive = true;
      if (cur.slideIdx !== state.activeSlide) continue;
      var alpha = age > 1600 ? clamp(1 - (age - 1600) / (CURSOR_TTL_MS - 1600), 0, 1) : 1;
      var x = cur.x * size;
      var y = cur.y * size;
      var color = cur.color || '#c8ff2e';

      g.save();
      g.globalAlpha = alpha;
      g.fillStyle = color;
      g.strokeStyle = '#050914';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 12, y + 5);
      g.lineTo(x + 6, y + 7);
      g.lineTo(x + 4, y + 13);
      g.closePath();
      g.fill();
      g.stroke();

      g.font = '600 10px "Inter", sans-serif';
      var padX = 6;
      var tw = g.measureText(cur.name).width;
      var bx = Math.min(size - tw - padX * 2 - 4, x + 12);
      var by = Math.min(size - 22, y + 12);
      g.fillStyle = 'rgba(6, 11, 22, 0.88)';
      g.strokeStyle = hexToRgba(color, 0.65);
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect(bx, by, tw + padX * 2, 18, 6);
      g.fill();
      g.stroke();

      g.fillStyle = '#eef3ff';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(cur.name, bx + padX, by + 9.5);
      g.restore();
    }
    if (hasActive && !cursorRaf) {
      cursorRaf = window.requestAnimationFrame(function () {
        cursorRaf = 0;
        render();
      });
    }
  }

  function renderScene(g, size, forExport) {
    drawMapBackground(g, size, state.mapId, forExport);
    var slide = currentSlide();
    var strokes = slide.strokes || [];
    for (var i = 0; i < strokes.length; i += 1) {
      drawStroke(g, size, strokes[i]);
    }
    if (draftStroke && !forExport) {
      drawStroke(g, size, draftStroke);
    }
    var tokens = slide.tokens || [];
    for (var t = 0; t < tokens.length; t += 1) {
      drawToken(g, size, tokens[t], !forExport && tokens[t].id === dragTokenId);
    }
    if (!forExport) {
      drawRemoteCursors(g, size);
    }
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene(ctx, boardPx, false);
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var nextSize = Math.max(240, Math.round(rect.width));
    var nextDpr = Math.min(2, window.devicePixelRatio || 1);
    if (nextSize === boardPx && nextDpr === dpr && canvas.width === Math.round(nextSize * nextDpr)) return;
    boardPx = nextSize;
    dpr = nextDpr;
    canvas.width = Math.round(boardPx * dpr);
    canvas.height = Math.round(boardPx * dpr);
    render();
  }

  function pointerToNorm(ev) {
    var rect = canvas.getBoundingClientRect();
    var x = rect.width > 0 ? (ev.clientX - rect.left) / rect.width : 0;
    var y = rect.height > 0 ? (ev.clientY - rect.top) / rect.height : 0;
    return { x: round4(x), y: round4(y) };
  }

  function findTokenAt(pt) {
    var tokens = currentSlide().tokens || [];
    var hitR = Math.max(TOKEN_RADIUS_NORM * 1.28, 16 / boardPx);
    for (var i = tokens.length - 1; i >= 0; i -= 1) {
      if (Math.hypot(tokens[i].x - pt.x, tokens[i].y - pt.y) <= hitR) {
        return tokens[i];
      }
    }
    return null;
  }

  function thinPoints(pts, maxLen) {
    if (pts.length <= maxLen) return pts;
    var out = [];
    var step = (pts.length - 1) / (maxLen - 1);
    for (var i = 0; i < maxLen - 1; i += 1) {
      out.push(pts[Math.round(i * step)]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function postState(seq) {
    var payload = JSON.stringify({ clientId: clientId, state: state });
    window
      .fetch('/api/strat/' + encodeURIComponent(roomId) + '/state', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload
      })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (data) {
        if (seq === syncSeq && data && typeof data.version === 'number') {
          state.version = data.version;
        }
      })
      .catch(function () {});
  }

  function scheduleSync() {
    syncSeq += 1;
    var seq = syncSeq;
    state.updatedAt = Date.now();
    if (syncTimer) window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(function () {
      syncTimer = 0;
      postState(seq);
    }, 90);
  }

  function sendCursor(pt) {
    var now = Date.now();
    if (now - lastCursorSent < 55) return;
    lastCursorSent = now;
    window
      .fetch('/api/strat/' + encodeURIComponent(roomId) + '/cursor', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          clientId: clientId,
          name: myName,
          color: myCursorColor,
          x: pt.x,
          y: pt.y,
          slideIdx: state.activeSlide
        })
      })
      .catch(function () {});
  }

  canvas.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    closePopover();
    var pt = pointerToNorm(ev);
    activePointerId = ev.pointerId;
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (e) {}
    }

    if (activeTool === 'select') {
      var tok = findTokenAt(pt);
      if (tok) {
        var now = Date.now();
        if (lastTapInfo.id === tok.id && now - lastTapInfo.time < 340) {
          lastTapInfo = { id: '', time: 0 };
          activePointerId = null;
          openPopover('Метка токена', tok.label, 8, function (nextLabel) {
            var slide = currentSlide();
            pushUndo(slide);
            tok.label = nextLabel;
            render();
            scheduleSync();
          });
          return;
        }
        lastTapInfo = { id: tok.id, time: now };
        pushUndo(currentSlide());
        dragTokenId = tok.id;
        dragMoved = false;
        canvas.classList.add('mode-dragging');
        render();
      }
      return;
    }

    draftStroke = {
      id: genId('st'),
      tool: activeTool,
      color: activeColor,
      width: activeWidth,
      points: [pt]
    };
    render();
  });

  canvas.addEventListener('pointermove', function (ev) {
    var pt = pointerToNorm(ev);
    sendCursor(pt);
    if (activePointerId !== ev.pointerId) return;

    if (dragTokenId) {
      var tokens = currentSlide().tokens || [];
      for (var i = 0; i < tokens.length; i += 1) {
        if (tokens[i].id === dragTokenId) {
          tokens[i].x = pt.x;
          tokens[i].y = pt.y;
          dragMoved = true;
          render();
          break;
        }
      }
      return;
    }

    if (!draftStroke) return;
    if (draftStroke.tool === 'pen') {
      var prev = draftStroke.points[draftStroke.points.length - 1];
      if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.0045) {
        draftStroke.points.push(pt);
        if (draftStroke.points.length > MAX_POINTS) {
          draftStroke.points = thinPoints(draftStroke.points, MAX_POINTS - 20);
        }
        render();
      }
    } else {
      draftStroke.points = [draftStroke.points[0], pt];
      render();
    }
  });

  function finishPointer(ev) {
    if (activePointerId !== ev.pointerId) return;
    activePointerId = null;
    if (canvas.releasePointerCapture) {
      try {
        canvas.releasePointerCapture(ev.pointerId);
      } catch (e) {}
    }

    if (dragTokenId) {
      var slide = currentSlide();
      dragTokenId = null;
      canvas.classList.remove('mode-dragging');
      if (dragMoved) {
        scheduleSync();
      } else {
        var stack = undoMap[slide.id];
        if (stack && stack.length > 0) stack.pop();
        updateToolbarButtons();
      }
      render();
      return;
    }

    if (draftStroke) {
      var targetSlide = currentSlide();
      pushUndo(targetSlide);
      draftStroke.points = thinPoints(draftStroke.points, MAX_POINTS);
      targetSlide.strokes.push(draftStroke);
      if (targetSlide.strokes.length > MAX_STROKES) {
        targetSlide.strokes.shift();
      }
      draftStroke = null;
      updateToolbarButtons();
      render();
      scheduleSync();
    }
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', finishPointer);

  for (var ti = 0; ti < toolButtons.length; ti += 1) {
    toolButtons[ti].addEventListener('click', function (ev) {
      var tool = ev.currentTarget.getAttribute('data-tool');
      if (tool) setTool(tool);
    });
  }

  for (var si = 0; si < swatchButtons.length; si += 1) {
    swatchButtons[si].addEventListener('click', function (ev) {
      var hex = ev.currentTarget.getAttribute('data-color');
      if (hex) setColor(hex);
    });
  }

  if (widthInput) {
    widthInput.addEventListener('input', function () {
      activeWidth = clamp(Number(widthInput.value) || 4, 1, 16);
      if (widthVal) widthVal.textContent = String(activeWidth);
    });
  }

  function performUndo() {
    var slide = currentSlide();
    var stack = undoMap[slide.id];
    if (!stack || stack.length === 0) return;
    var snap = stack.pop();
    slide.strokes = snap.strokes;
    slide.tokens = snap.tokens;
    updateToolbarButtons();
    render();
    scheduleSync();
  }

  if (undoBtn) undoBtn.addEventListener('click', performUndo);

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      var slide = currentSlide();
      if (slide.strokes.length === 0) return;
      pushUndo(slide);
      slide.strokes = [];
      render();
      scheduleSync();
    });
  }

  if (resetTokensBtn) {
    resetTokensBtn.addEventListener('click', function () {
      var slide = currentSlide();
      pushUndo(slide);
      slide.tokens = makeSpawnTokens(state.mapId);
      render();
      scheduleSync();
    });
  }

  if (titleInput) {
    titleInput.addEventListener('input', function () {
      state.title = titleInput.value.slice(0, 64);
      document.title = (state.title.trim() || 'Новая тактика') + ' · GigaStrat';
      scheduleSync();
    });
  }

  if (mapSelect) {
    mapSelect.addEventListener('change', function () {
      var prevMapId = state.mapId;
      var nextMapId = mapSelect.value;
      if (!mapById[nextMapId] || nextMapId === prevMapId) return;
      var nextSpec = mapById[nextMapId];
      var prevSpec = mapById[prevMapId];
      state.mapId = nextMapId;
      for (var i = 0; i < state.slides.length; i += 1) {
        var sl = state.slides[i];
        var sizeChanged = prevSpec && nextSpec && prevSpec.teamSize !== nextSpec.teamSize;
        if (tokensMatchSpawn(sl.tokens, prevMapId) || (sl.strokes.length === 0 && sizeChanged)) {
          sl.tokens = makeSpawnTokens(nextMapId);
        }
      }
      ensureMapImage(nextMapId);
      render();
      scheduleSync();
    });
  }

  if (peersBtn) {
    peersBtn.addEventListener('click', function () {
      openPopover('Ваш ник для курсора', myName, 20, function (nextName) {
        myName = nextName.slice(0, 20);
        try {
          window.localStorage.setItem('gigastrat_name', myName);
        } catch (e) {}
        showToast('Ник обновлён: ' + myName);
      });
    });
  }

  if (popoverSave) popoverSave.addEventListener('click', submitPopover);
  if (popoverCancel) popoverCancel.addEventListener('click', closePopover);
  if (popoverInput) {
    popoverInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        submitPopover();
      } else if (ev.key === 'Escape') {
        closePopover();
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var url = shareUrlRaw && shareUrlRaw.indexOf('http') === 0 ? shareUrlRaw : window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(url)
          .then(function () {
            showToast('Ссылка скопирована');
          })
          .catch(function () {
            showToast('Не удалось скопировать');
          });
      } else {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('Ссылка скопирована');
        } catch (e) {
          showToast('Не удалось скопировать');
        }
        document.body.removeChild(ta);
      }
    });
  }

  if (pngBtn) {
    pngBtn.addEventListener('click', function () {
      var out = document.createElement('canvas');
      out.width = 1200;
      out.height = 1200;
      var octx = out.getContext('2d');
      if (!octx) return;
      renderScene(octx, 1200, true);
      var slide = currentSlide();
      var badge = (state.title || 'GigaStrat') + ' · ' + slide.name;
      octx.font = '600 18px "Inter", sans-serif';
      var bw = octx.measureText(badge).width + 28;
      octx.fillStyle = 'rgba(4, 8, 18, 0.8)';
      octx.strokeStyle = 'rgba(200, 255, 46, 0.45)';
      octx.lineWidth = 1.5;
      octx.beginPath();
      octx.roundRect(22, 1140, Math.min(720, bw), 38, 10);
      octx.fill();
      octx.stroke();
      octx.fillStyle = '#eef3ff';
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      octx.fillText(badge, 36, 1159, 690);

      var link = document.createElement('a');
      link.download = 'strat-' + roomId + '-' + String(state.activeSlide + 1) + '.png';
      link.href = out.toDataURL('image/png');
      link.click();
      showToast('PNG сохранён');
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', function () {
      var blob = new window.Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      var url = window.URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.download = 'strat-' + roomId + '.json';
      link.href = url;
      link.click();
      window.setTimeout(function () {
        window.URL.revokeObjectURL(url);
      }, 1000);
      showToast('JSON выгружен');
    });
  }

  if (importBtn && importFile) {
    importBtn.addEventListener('click', function () {
      importFile.value = '';
      importFile.click();
    });
    importFile.addEventListener('change', function () {
      var file = importFile.files && importFile.files[0];
      if (!file) return;
      var reader = new window.FileReader();
      reader.onload = function () {
        var parsed;
        try {
          parsed = JSON.parse(String(reader.result || ''));
        } catch (e) {
          showToast('Ошибка: некорректный JSON');
          return;
        }
        window
          .fetch('/api/strat/' + encodeURIComponent(roomId) + '/state', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ clientId: clientId, state: parsed })
          })
          .then(function (res) {
            if (!res.ok) throw new Error('bad');
            return res.json();
          })
          .then(function (data) {
            if (data && data.state) {
              state = data.state;
              undoMap = Object.create(null);
              syncControls();
              render();
              showToast('JSON загружен');
            }
          })
          .catch(function () {
            showToast('Файл отклонён сервером');
          });
      };
      reader.readAsText(file);
    });
  }

  if (addSlideBtn) {
    addSlideBtn.addEventListener('click', function () {
      if (state.slides.length >= MAX_SLIDES) return;
      state.slides.push({
        id: genId('slide'),
        name: 'Слайд ' + String(state.slides.length + 1),
        strokes: [],
        tokens: makeSpawnTokens(state.mapId)
      });
      state.activeSlide = state.slides.length - 1;
      syncControls();
      render();
      scheduleSync();
    });
  }

  if (dupSlideBtn) {
    dupSlideBtn.addEventListener('click', function () {
      if (state.slides.length >= MAX_SLIDES) return;
      var copy = cloneData(currentSlide());
      copy.id = genId('slide');
      copy.name = (copy.name + ' (копия)').slice(0, 32);
      state.slides.splice(state.activeSlide + 1, 0, copy);
      state.activeSlide += 1;
      syncControls();
      render();
      scheduleSync();
    });
  }

  if (delSlideBtn) {
    delSlideBtn.addEventListener('click', function () {
      if (state.slides.length <= 1) return;
      var removed = state.slides.splice(state.activeSlide, 1)[0];
      if (removed) delete undoMap[removed.id];
      state.activeSlide = clamp(state.activeSlide, 0, state.slides.length - 1);
      syncControls();
      render();
      scheduleSync();
    });
  }

  if (prevSlideBtn) {
    prevSlideBtn.addEventListener('click', function () {
      if (state.activeSlide <= 0) return;
      state.activeSlide -= 1;
      syncControls();
      render();
      scheduleSync();
    });
  }

  if (nextSlideBtn) {
    nextSlideBtn.addEventListener('click', function () {
      if (state.activeSlide >= state.slides.length - 1) return;
      state.activeSlide += 1;
      syncControls();
      render();
      scheduleSync();
    });
  }

  var keyTools = {
    '1': 'select',
    '2': 'pen',
    '3': 'arrow',
    '4': 'line',
    '5': 'smoke',
    '6': 'ward',
    '7': 'flash'
  };

  window.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if ((ev.ctrlKey || ev.metaKey) && (ev.code === 'KeyZ' || ev.key.toLowerCase() === 'z')) {
      ev.preventDefault();
      performUndo();
      return;
    }
    if (ev.key === 'Escape') {
      closePopover();
      setTool('select');
      return;
    }
    if (ev.key === '[' && state.activeSlide > 0) {
      state.activeSlide -= 1;
      syncControls();
      render();
      scheduleSync();
      return;
    }
    if (ev.key === ']' && state.activeSlide < state.slides.length - 1) {
      state.activeSlide += 1;
      syncControls();
      render();
      scheduleSync();
      return;
    }
    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && keyTools[ev.key]) {
      setTool(keyTools[ev.key]);
    }
  });

  if (typeof window.EventSource === 'function') {
    var streamUrl =
      '/api/strat/' + encodeURIComponent(roomId) + '/events?clientId=' + encodeURIComponent(clientId);
    var es = new window.EventSource(streamUrl);
    es.addEventListener('init', function (ev) {
      try {
        var msg = JSON.parse(ev.data);
        if (msg.state && msg.state.version >= state.version) {
          state = msg.state;
          syncControls();
          render();
        }
        setPeerCount(msg.peers, false);
      } catch (e) {}
    });
    es.addEventListener('state', function (ev) {
      try {
        var msg = JSON.parse(ev.data);
        if (msg.clientId && msg.clientId === clientId) return;
        if (msg.state && msg.state.version >= state.version) {
          state = msg.state;
          syncControls();
          render();
        }
      } catch (e) {}
    });
    es.addEventListener('peers', function (ev) {
      try {
        var msg = JSON.parse(ev.data);
        setPeerCount(msg.peers, false);
      } catch (e) {}
    });
    es.addEventListener('cursor', function (ev) {
      try {
        var msg = JSON.parse(ev.data);
        if (!msg.clientId || msg.clientId === clientId) return;
        remoteCursors[msg.clientId] = {
          name: String(msg.name || 'Игрок'),
          color: String(msg.color || '#c8ff2e'),
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          slideIdx: Number(msg.slideIdx) || 0,
          seenAt: Date.now()
        };
        render();
      } catch (e) {}
    });
    es.onerror = function () {
      if (peersBtn) peersBtn.classList.add('is-offline');
    };
  }

  if (typeof window.ResizeObserver === 'function') {
    var ro = new window.ResizeObserver(resizeCanvas);
    ro.observe(canvas);
  }
  window.addEventListener('resize', resizeCanvas);

  setTool('pen');
  setColor('#c8ff2e');
  syncControls();
  resizeCanvas();
  render();
})();`;

const TOOLS_MARKUP = [
  { id: 'select', icon: '↖', label: 'Курсор', title: 'Курсор (перетаскивание токенов, двойной клик — метка)', key: '1' },
  { id: 'pen', icon: '✎', label: 'Кисть', title: 'Свободная кисть', key: '2' },
  { id: 'arrow', icon: '↗', label: 'Стрелка', title: 'Стрелка движения', key: '3' },
  { id: 'line', icon: '╱', label: 'Линия', title: 'Прямая линия', key: '4' },
  { id: 'smoke', icon: '◯', label: 'Смок', title: 'Смок (клик или протяжка радиуса)', key: '5' },
  { id: 'ward', icon: '◉', label: 'Вард / Обзор', title: 'Зона обзора / вард', key: '6' },
  { id: 'flash', icon: '✦', label: 'Флеш', title: 'Флеш (клик или протяжка броска)', key: '7' },
] as const;

function renderMapOptions(selectedMapId: string): string {
  return GAME_GROUPS.map((group) => {
    const items = STRAT_MAPS.filter((map) => map.game === group.game)
      .map((map) => {
        const selected = map.id === selectedMapId ? ' selected' : '';
        return `<option value="${escape(map.id)}"${selected}>${escape(map.name)}</option>`;
      })
      .join('');
    return `<optgroup label="${escape(group.label)}">${items}</optgroup>`;
  }).join('');
}

function resolveShareUrl(roomId: string, publicBaseUrl?: string | null): string {
  const path = `/strat/${encodeURIComponent(roomId)}`;
  if (!publicBaseUrl) return path;
  const trimmed = publicBaseUrl.trim().replace(/\/+$/, '');
  return trimmed ? `${trimmed}${path}` : path;
}

export function renderStratBoardPage(options: RenderStratBoardOptions): string {
  const { roomId, state, publicBaseUrl } = options;
  const shareUrl = resolveShareUrl(roomId, publicBaseUrl);
  const bootstrapJson = serializeBootstrap({
    roomId,
    shareUrl,
    state,
    maps: STRAT_MAPS,
    layouts: MAP_LAYOUTS,
  });

  const toolsHtml = TOOLS_MARKUP.map(
    (tool) =>
      `<button type="button" class="sb-tool${tool.id === 'pen' ? ' is-active' : ''}" data-tool="${tool.id}" title="${escape(tool.title)}">` +
      `<span class="sb-tool-name"><span class="sb-tool-ico" aria-hidden="true">${tool.icon}</span><span>${escape(tool.label)}</span></span>` +
      `<span class="sb-tool-key">${tool.key}</span>` +
      `</button>`,
  ).join('');

  const swatchesHtml = SWATCH_COLORS.map(
    (swatch) =>
      `<button type="button" class="sb-swatch${swatch.hex === DEFAULT_STROKE_COLOR ? ' is-active' : ''}" data-color="${swatch.hex}" style="background:${swatch.hex}" aria-label="${escape(swatch.label)}" title="${escape(swatch.label)}"></button>`,
  ).join('');

  const initialTabsHtml = state.slides
    .map(
      (slide, index) =>
        `<button type="button" class="sb-tab${index === state.activeSlide ? ' is-active' : ''}" role="tab" aria-selected="${index === state.activeSlide ? 'true' : 'false'}">` +
        `<span class="sb-tab-num">${index + 1}</span><span>${escape(slide.name)}</span>` +
        `</button>`,
    )
    .join('');

  return (
    `<!doctype html>\n<html lang="ru">\n<head>\n` +
    `<meta charset="utf-8">\n` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">\n` +
    `<meta name="color-scheme" content="dark">\n` +
    `<title>${escape(state.title)} · GigaStrat</title>\n` +
    `${FONT_LINKS}\n` +
    `<style>${STRAT_STYLE}</style>\n` +
    `</head>\n<body>\n` +
    `<div class="sb-shell">\n` +
    `  <header class="sb-topbar sb-glass">\n` +
    `    <a class="sb-back" href="/apps">← Софт</a>\n` +
    `    <span class="sb-brand">GIGASTRAT</span>\n` +
    `    <input id="sbTitle" class="sb-title" type="text" maxlength="64" value="${escape(state.title)}" aria-label="Название тактики" placeholder="Название тактики">\n` +
    `    <select id="sbMap" class="sb-select" aria-label="Выбор карты">${renderMapOptions(state.mapId)}</select>\n` +
    `    <span class="sb-spacer"></span>\n` +
    `    <div class="sb-actions">\n` +
    `      <button id="sbPeers" type="button" class="sb-peers" title="Нажмите, чтобы изменить ник курсора">● 1 в комнате</button>\n` +
    `      <button id="sbCopy" type="button" class="sb-btn sb-btn-accent" data-share="${escape(shareUrl)}">Ссылка</button>\n` +
    `      <button id="sbPng" type="button" class="sb-btn">⬇ PNG</button>\n` +
    `      <button id="sbExport" type="button" class="sb-btn">JSON ↓</button>\n` +
    `      <button id="sbImport" type="button" class="sb-btn">JSON ↑</button>\n` +
    `      <input id="sbImportFile" type="file" accept="application/json,.json" hidden>\n` +
    `    </div>\n` +
    `  </header>\n` +
    `  <main class="sb-main">\n` +
    `    <aside class="sb-toolbar sb-glass" aria-label="Инструменты доски">\n` +
    `      <div>\n` +
    `        <p class="sb-group-label">Инструменты</p>\n` +
    `        <div class="sb-tools">${toolsHtml}</div>\n` +
    `      </div>\n` +
    `      <div>\n` +
    `        <p class="sb-group-label">Цвет</p>\n` +
    `        <div class="sb-swatches">${swatchesHtml}</div>\n` +
    `      </div>\n` +
    `      <div>\n` +
    `        <p class="sb-group-label">Толщина</p>\n` +
    `        <div class="sb-range-row">\n` +
    `          <input id="sbWidth" class="sb-range" type="range" min="1" max="16" value="4" aria-label="Толщина линии">\n` +
    `          <span id="sbWidthVal" class="sb-range-val">4</span>\n` +
    `        </div>\n` +
    `      </div>\n` +
    `      <div class="sb-tool-actions">\n` +
    `        <button id="sbUndo" type="button" class="sb-btn" title="Ctrl+Z" disabled>Undo</button>\n` +
    `        <button id="sbClear" type="button" class="sb-btn sb-btn-danger">Очистить</button>\n` +
    `        <button id="sbResetTokens" type="button" class="sb-btn sb-btn-wide">Токены на спавн</button>\n` +
    `      </div>\n` +
    `      <div class="sb-hint">Клавиши 1–7, Ctrl+Z, двойной клик по токену или слайду — переименовать.</div>\n` +
    `    </aside>\n` +
    `    <section class="sb-stage-wrap" aria-label="Тактическая карта">\n` +
    `      <div class="sb-board">\n` +
    `        <canvas id="sbCanvas"></canvas>\n` +
    `      </div>\n` +
    `    </section>\n` +
    `  </main>\n` +
    `  <nav class="sb-slides sb-glass" aria-label="Слайды тактики">\n` +
    `    <div class="sb-slide-nav">\n` +
    `      <button id="sbPrevSlide" type="button" class="sb-btn" aria-label="Предыдущий слайд">◀</button>\n` +
    `      <button id="sbNextSlide" type="button" class="sb-btn" aria-label="Следующий слайд">▶</button>\n` +
    `    </div>\n` +
    `    <div id="sbSlideTabs" class="sb-slide-tabs" role="tablist">${initialTabsHtml}</div>\n` +
    `    <div class="sb-slide-ops">\n` +
    `      <button id="sbAddSlide" type="button" class="sb-btn sb-btn-accent">+ Слайд</button>\n` +
    `      <button id="sbDupSlide" type="button" class="sb-btn">Дубль</button>\n` +
    `      <button id="sbDelSlide" type="button" class="sb-btn sb-btn-danger">Удалить</button>\n` +
    `    </div>\n` +
    `  </nav>\n` +
    `  <footer class="sb-footer">\n` +
    `    <span class="sb-room-code">Комната: ${escape(roomId)}</span>\n` +
    `    <span>${escape(SERVER_CREDIT)}</span>\n` +
    `  </footer>\n` +
    `</div>\n` +
    `<div id="sbPopover" class="sb-popover" role="dialog" aria-modal="false" hidden>\n` +
    `  <span id="sbPopoverTitle" class="sb-group-label">Переименовать</span>\n` +
    `  <input id="sbPopoverInput" class="sb-popover-input" type="text" maxlength="32">\n` +
    `  <div class="sb-popover-row">\n` +
    `    <button id="sbPopoverCancel" type="button" class="sb-btn">Отмена</button>\n` +
    `    <button id="sbPopoverSave" type="button" class="sb-btn sb-btn-accent">OK</button>\n` +
    `  </div>\n` +
    `</div>\n` +
    `<div id="sbToast" class="sb-toast" role="status" aria-live="polite" hidden></div>\n` +
    `<script id="stratBootstrap" type="application/json">${bootstrapJson}</script>\n` +
    `<script>${STRAT_CLIENT_SCRIPT}</script>\n` +
    `</body>\n</html>`
  );
}

interface StratSseClient {
  readonly clientId: string;
  write(chunk: string): boolean;
  close(): void;
}

interface StratRoom {
  readonly id: string;
  state: StratRoomState;
  lastAccess: number;
  readonly clients: Set<StratSseClient>;
}

function formatSseEvent(event: string, payload: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
}

function safeWrite(client: StratSseClient, chunk: string): boolean {
  try {
    return client.write(chunk);
  } catch {
    return false;
  }
}

export function registerStratRoutes(server: FastifyInstance, options?: RegisterStratRoutesOptions): void {
  const rooms = new Map<string, StratRoom>();
  const publicBaseUrl = options?.publicBaseUrl ?? null;

  const broadcast = (room: StratRoom, event: string, payload: unknown, excludeClientId?: string): void => {
    if (room.clients.size === 0) return;
    const chunk = formatSseEvent(event, payload);
    const dead: StratSseClient[] = [];
    for (const client of room.clients) {
      if (excludeClientId && client.clientId === excludeClientId) continue;
      if (!safeWrite(client, chunk)) dead.push(client);
    }
    if (dead.length === 0) return;
    for (const client of dead) {
      client.close();
    }
  };

  const evictExpired = (now: number): void => {
    for (const [id, room] of rooms) {
      if (now - room.lastAccess > ROOM_TTL_MS) {
        rooms.delete(id);
        for (const client of [...room.clients]) {
          client.close();
        }
      }
    }
  };

  const ensureCapacity = (): void => {
    while (rooms.size >= MAX_ROOMS) {
      let victim: StratRoom | null = null;
      let victimIdle = false;
      for (const room of rooms.values()) {
        const idle = room.clients.size === 0;
        if (
          !victim ||
          (idle && !victimIdle) ||
          (idle === victimIdle && room.lastAccess < victim.lastAccess)
        ) {
          victim = room;
          victimIdle = idle;
        }
      }
      if (!victim) break;
      rooms.delete(victim.id);
      for (const client of [...victim.clients]) {
        client.close();
      }
    }
  };

  const getOrCreateRoom = (roomId: string, mapId?: string, title?: string): StratRoom => {
    const now = Date.now();
    evictExpired(now);
    const existing = rooms.get(roomId);
    if (existing) {
      existing.lastAccess = now;
      return existing;
    }
    ensureCapacity();
    const created: StratRoom = {
      id: roomId,
      state: createDefaultStratState(mapId, title),
      lastAccess: now,
      clients: new Set(),
    };
    rooms.set(roomId, created);
    return created;
  };

  server.addHook('onClose', (_instance, done) => {
    for (const room of rooms.values()) {
      for (const client of [...room.clients]) {
        client.close();
      }
    }
    rooms.clear();
    done();
  });

  server.get<{ Querystring: { map?: string; title?: string } }>('/strat', (request, reply) => {
    evictExpired(Date.now());
    let roomId = generateRoomId();
    for (let attempt = 0; attempt < 5 && rooms.has(roomId); attempt += 1) {
      roomId = generateRoomId();
    }
    getOrCreateRoom(roomId, request.query.map, request.query.title);
    return reply.code(302).redirect(`/strat/${roomId}`);
  });

  server.get<{ Params: { roomId: string } }>('/strat/:roomId', (request, reply) => {
    const roomId = sanitizeRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(404).type('text/plain; charset=utf-8').send('Комната не найдена.');
    }
    const room = getOrCreateRoom(roomId);
    const html = renderStratBoardPage({
      roomId: room.id,
      state: room.state,
      publicBaseUrl,
    });
    return reply
      .code(200)
      .header('content-type', 'text/html; charset=utf-8')
      .header('cache-control', 'no-store')
      .send(html);
  });

  server.get<{ Params: { roomId: string } }>('/api/strat/:roomId', (request, reply) => {
    const roomId = sanitizeRoomId(request.params.roomId);
    if (!roomId) {
      return reply.code(404).send({ error: 'Комната не найдена.' });
    }
    const room = getOrCreateRoom(roomId);
    return reply
      .code(200)
      .header('cache-control', 'no-store')
      .send({
        roomId: room.id,
        state: room.state,
        peers: room.clients.size,
      });
  });

  server.get<{ Params: { roomId: string }; Querystring: { clientId?: string } }>(
    '/api/strat/:roomId/events',
    (request, reply) => {
      const roomId = sanitizeRoomId(request.params.roomId);
      if (!roomId) {
        void reply.code(404).send({ error: 'Комната не найдена.' });
        return;
      }
      const room = getOrCreateRoom(roomId);
      const clientId = sanitizeId(request.query.clientId, 48, '');

      reply.hijack();
      const raw = reply.raw;
      raw.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        'x-accel-buffering': 'no',
        connection: 'keep-alive',
      });

      let closed = false;
      const client: StratSseClient = {
        clientId,
        write: (chunk) => raw.write(chunk),
        close: () => {
          if (closed) return;
          closed = true;
          clearInterval(timer);
          const removed = room.clients.delete(client);
          room.lastAccess = Date.now();
          try {
            raw.end();
          } catch {
            // Соединение уже закрыто со стороны клиента.
          }
          if (removed && rooms.get(room.id) === room) {
            broadcast(room, 'peers', { peers: room.clients.size });
          }
        },
      };

      const timer = setInterval(() => {
        if (!safeWrite(client, ': ping\n\n')) {
          client.close();
        }
      }, SSE_HEARTBEAT_MS);
      timer.unref?.();

      room.clients.add(client);
      const initChunk = `retry: 3000\n\n${formatSseEvent('init', {
        state: room.state,
        peers: room.clients.size,
      })}`;
      if (!safeWrite(client, initChunk)) {
        client.close();
        return;
      }
      if (room.clients.size > 1) {
        for (const peer of [...room.clients]) {
          if (peer === client) continue;
          if (!safeWrite(peer, formatSseEvent('peers', { peers: room.clients.size }))) {
            peer.close();
          }
        }
      }

      request.raw.on('close', () => client.close());
    },
  );

  server.post<{ Params: { roomId: string }; Body: unknown }>(
    '/api/strat/:roomId/state',
    { bodyLimit: MAX_STATE_BYTES },
    (request, reply) => {
      const roomId = sanitizeRoomId(request.params.roomId);
      if (!roomId) {
        return reply.code(404).send({ error: 'Комната не найдена.' });
      }
      const contentLength = Number.parseInt(String(request.headers['content-length'] ?? ''), 10);
      if (Number.isFinite(contentLength) && contentLength > MAX_STATE_BYTES) {
        return reply.code(413).send({ error: 'Превышен лимит размера состояния (256 КБ).' });
      }
      const body = request.body;
      if (!isRecord(body)) {
        return reply.code(400).send({ error: 'Ожидается JSON-объект.' });
      }
      if (Buffer.byteLength(JSON.stringify(body), 'utf8') > MAX_STATE_BYTES) {
        return reply.code(413).send({ error: 'Превышен лимит размера состояния (256 КБ).' });
      }
      const sanitized = sanitizeStratState(body.state);
      if (!sanitized) {
        return reply.code(400).send({ error: 'Некорректное состояние доски.' });
      }

      const clientId = sanitizeId(body.clientId, 48, '');
      const room = getOrCreateRoom(roomId);
      const nextState: StratRoomState = {
        ...sanitized,
        version: room.state.version + 1,
        updatedAt: Date.now(),
      };
      room.state = nextState;
      room.lastAccess = nextState.updatedAt;
      broadcast(room, 'state', { clientId, state: nextState }, clientId || undefined);

      return reply.code(200).send({
        ok: true,
        version: nextState.version,
        state: nextState,
      });
    },
  );

  server.post<{ Params: { roomId: string }; Body: unknown }>(
    '/api/strat/:roomId/cursor',
    { bodyLimit: MAX_CURSOR_BYTES },
    (request, reply) => {
      const roomId = sanitizeRoomId(request.params.roomId);
      if (!roomId) {
        return reply.code(404).send({ error: 'Комната не найдена.' });
      }
      const body = request.body;
      if (!isRecord(body)) {
        return reply.code(400).send({ error: 'Ожидается JSON-объект.' });
      }
      const clientId = sanitizeId(body.clientId, 48, '');
      if (!clientId) {
        return reply.code(400).send({ error: 'Некорректный clientId.' });
      }
      if (
        typeof body.x !== 'number' ||
        typeof body.y !== 'number' ||
        !Number.isFinite(body.x) ||
        !Number.isFinite(body.y)
      ) {
        return reply.code(400).send({ error: 'Некорректные координаты курсора.' });
      }

      const room = getOrCreateRoom(roomId);
      const maxSlide = Math.max(0, room.state.slides.length - 1);
      const rawSlide = typeof body.slideIdx === 'number' && Number.isFinite(body.slideIdx) ? body.slideIdx : 0;
      const cursor = {
        clientId,
        name: sanitizeText(body.name, 20, 'Игрок'),
        color: sanitizeHexColor(body.color, DEFAULT_STROKE_COLOR),
        x: roundCoord(body.x),
        y: roundCoord(body.y),
        slideIdx: Math.floor(clamp(rawSlide, 0, maxSlide)),
      };
      broadcast(room, 'cursor', cursor, clientId);
      return reply.code(204).send();
    },
  );
}
