import { randomBytes } from 'node:crypto';
import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type MemePhase = 'lobby' | 'creating' | 'showcase' | 'round_results' | 'finished';
export type MemeReaction = 'upvote' | 'meh' | 'downvote';
export type MemeTemplatePack = 'mixed' | 'classic';

export interface MemeTextBoxDef {
  id: string;
  label: string;
  placeholder: string;
  xPct: number;
  yPct: number;
  maxWidthPct: number;
  align?: 'center' | 'left';
}

export interface MemeFallbackArt {
  bg: string;
  bg2: string;
  layout:
    | 'classic'
    | 'split_v'
    | 'split_h'
    | 'drake'
    | 'expanding'
    | 'buttons'
    | 'distracted'
    | 'panel3';
  emojiTop: string;
  emojiBottom: string;
  emojiExtra?: string;
  badge: string;
  accent: string;
}

export interface MemeTemplate {
  id: string;
  name: string;
  imageUrl: string | null;
  width: number;
  height: number;
  boxCount: 2 | 3;
  boxes: MemeTextBoxDef[];
  source: 'builtin' | 'imgflip';
  fallback: MemeFallbackArt;
}

export interface MemeConfig {
  rounds: 3 | 5 | 7;
  createSeconds: 60 | 90;
  memeBuddy: boolean;
  templatePack: MemeTemplatePack;
}

export interface MemeCreationInternal {
  id: string;
  authorId: string;
  template: MemeTemplate;
  texts: string[];
  rerollsLeft: number;
  submitted: boolean;
  submittedAtMs: number | null;
  votes: Record<string, MemeReaction>;
  scored: boolean;
  upvotes: number;
  mehs: number;
  downvotes: number;
  buddyHitBy: string[];
  basePoints: number;
  buddyBonusAuthor: number;
  totalPoints: number;
}

export interface MemePlayerStats {
  score: number;
  upvotesReceived: number;
  downvotesReceived: number;
  mehsReceived: number;
  buddyHits: number;
  memesCreated: number;
  bestMemeScore: number;
  lastDelta: number;
}

export interface MemeVoterSummary {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  reaction: MemeReaction;
  isBuddyBonus: boolean;
}

export interface MemePublicCard {
  id: string;
  roundNumber: number;
  template: MemeTemplate;
  texts: string[];
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorColor: string;
  upvotes: number;
  mehs: number;
  downvotes: number;
  basePoints: number;
  buddyBonusAuthor: number;
  totalPoints: number;
  buddyHitNames: string[];
  voters: MemeVoterSummary[];
}

export interface MemeLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  upvotesReceived: number;
  downvotesReceived: number;
  buddyHits: number;
  bestMemeScore: number;
  isWinner: boolean;
}

export interface MemeState {
  phase: MemePhase;
  config: MemeConfig;
  roundIndex: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  creations: Record<string, MemeCreationInternal>;
  showcaseOrder: string[];
  showcaseIndex: number;
  showcaseRevealed: boolean;
  memeBuddyByPlayer: Record<string, string>;
  stats: Record<string, MemePlayerStats>;
  usedTemplateIds: string[];
  roundGallery: MemePublicCard[];
  bestMemeEver: MemePublicCard | null;
}

export interface MemeBuddyPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
}

export interface MemeShowcasePublic {
  index: number;
  total: number;
  creationId: string;
  template: MemeTemplate;
  texts: string[];
  isMine: boolean;
  revealed: boolean;
  votedIds: string[];
  votedCount: number;
  expectedVoterCount: number;
  myVote: MemeReaction | null;
  reveal: {
    authorId: string;
    authorName: string;
    authorAvatar: string;
    authorColor: string;
    upvotes: number;
    mehs: number;
    downvotes: number;
    basePoints: number;
    buddyBonusAuthor: number;
    totalPoints: number;
    buddyHitNames: string[];
    voters: MemeVoterSummary[];
  } | null;
}

export interface MemeSanitizedState {
  phase: MemePhase;
  config: MemeConfig;
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  livePoolSize: number;
  myBuddy: MemeBuddyPublic | null;
  myCreation: {
    id: string;
    template: MemeTemplate;
    texts: string[];
    rerollsLeft: number;
    submitted: boolean;
  } | null;
  submittedIds: string[];
  submittedCount: number;
  expectedCount: number;
  showcase: MemeShowcasePublic | null;
  roundGallery: MemePublicCard[];
  bestMemeOfRound: MemePublicCard | null;
  bestMemeEver: MemePublicCard | null;
  leaderboard: MemeLeaderboardEntry[];
  podium: MemeLeaderboardEntry[] | null;
}

const VALID_ROUNDS: readonly (3 | 5 | 7)[] = [3, 5, 7];
const VALID_CREATE_SECONDS: readonly (60 | 90)[] = [60, 90];
const MAX_REROLLS = 2;
const MAX_CAPTION_LEN = 90;
const SHOWCASE_VOTE_MS = 14_000;
const SHOWCASE_REVEAL_MS = 5_000;
const ROUND_RESULTS_MS = 9_500;
const UPVOTE_PTS = 100;
const MEH_PTS = 0;
const DOWNVOTE_PTS = -50;
const BUDDY_BONUS_AUTHOR = 50; // +50% on +100 upvote
const BUDDY_BONUS_VOTER = 50;

const IMGFLIP_URL = 'https://api.imgflip.com/get_memes';
const IMGFLIP_CACHE_TTL_MS = 24 * 60 * 60_000;
const IMGFLIP_TIMEOUT_MS = 4_000;

function classicBoxes(topLabel = 'Верхний текст', bottomLabel = 'Нижний текст'): MemeTextBoxDef[] {
  return [
    { id: 'b0', label: topLabel, placeholder: 'Когда зашёл на одну катку...', xPct: 50, yPct: 14, maxWidthPct: 90 },
    { id: 'b1', label: bottomLabel, placeholder: '...а на часах уже 4 утра', xPct: 50, yPct: 86, maxWidthPct: 90 },
  ];
}

function drakeBoxes(): MemeTextBoxDef[] {
  return [
    { id: 'b0', label: '😒 Нет / Фу', placeholder: 'Лечь спать вовремя', xPct: 73, yPct: 26, maxWidthPct: 48 },
    { id: 'b1', label: '😎 Да / Имба', placeholder: 'Смотреть мемы до рассвета', xPct: 73, yPct: 74, maxWidthPct: 48 },
  ];
}

function splitHBoxes(leftLabel: string, rightLabel: string, p1: string, p2: string): MemeTextBoxDef[] {
  return [
    { id: 'b0', label: leftLabel, placeholder: p1, xPct: 26, yPct: 82, maxWidthPct: 44 },
    { id: 'b1', label: rightLabel, placeholder: p2, xPct: 74, yPct: 82, maxWidthPct: 44 },
  ];
}

function threeTierBoxes(l1: string, l2: string, l3: string, p1: string, p2: string, p3: string): MemeTextBoxDef[] {
  return [
    { id: 'b0', label: l1, placeholder: p1, xPct: 50, yPct: 18, maxWidthPct: 86 },
    { id: 'b1', label: l2, placeholder: p2, xPct: 50, yPct: 51, maxWidthPct: 86 },
    { id: 'b2', label: l3, placeholder: p3, xPct: 50, yPct: 84, maxWidthPct: 86 },
  ];
}

export const BUILTIN_MEME_TEMPLATES: readonly MemeTemplate[] = [
  {
    id: 'builtin-drake',
    name: 'Дрейк: Нет / Да',
    imageUrl: null,
    width: 800,
    height: 760,
    boxCount: 2,
    boxes: drakeBoxes(),
    source: 'builtin',
    fallback: {
      bg: '#f59e0b',
      bg2: '#b45309',
      layout: 'drake',
      emojiTop: '🙅‍♂️😒',
      emojiBottom: '👉😎',
      badge: 'НЕТ / ДА',
      accent: '#fde047',
    },
  },
  {
    id: 'builtin-distracted',
    name: 'Неверный парень',
    imageUrl: null,
    width: 900,
    height: 600,
    boxCount: 3,
    boxes: [
      { id: 'b0', label: 'Девушка в красном (соблазн)', placeholder: 'Новая игра в Steam', xPct: 22, yPct: 76, maxWidthPct: 38 },
      { id: 'b1', label: 'Парень (ты)', placeholder: 'Я', xPct: 54, yPct: 24, maxWidthPct: 34 },
      { id: 'b2', label: 'Девушка рядом (долг)', placeholder: 'Дедлайн завтра', xPct: 80, yPct: 76, maxWidthPct: 36 },
    ],
    source: 'builtin',
    fallback: {
      bg: '#ec4899',
      bg2: '#1d4ed8',
      layout: 'distracted',
      emojiTop: '💃🔥',
      emojiBottom: '😳👀',
      emojiExtra: '😠💢',
      badge: 'ОГЛЯНУЛСЯ',
      accent: '#f472b6',
    },
  },
  {
    id: 'builtin-two-buttons',
    name: 'Две красные кнопки',
    imageUrl: null,
    width: 800,
    height: 760,
    boxCount: 3,
    boxes: [
      { id: 'b0', label: 'Левая кнопка', placeholder: 'Написать первым', xPct: 26, yPct: 22, maxWidthPct: 42 },
      { id: 'b1', label: 'Правая кнопка', placeholder: 'Сделать вид что пофиг', xPct: 74, yPct: 22, maxWidthPct: 42 },
      { id: 'b2', label: 'Потеющий герой', placeholder: 'Я в 2 часа ночи', xPct: 50, yPct: 84, maxWidthPct: 86 },
    ],
    source: 'builtin',
    fallback: {
      bg: '#dc2626',
      bg2: '#1e293b',
      layout: 'buttons',
      emojiTop: '🔴  🔴',
      emojiBottom: '😰💦',
      badge: 'СЛОЖНЫЙ ВЫБОР',
      accent: '#fb7185',
    },
  },
  {
    id: 'builtin-change-mind',
    name: 'Переубеди меня',
    imageUrl: null,
    width: 900,
    height: 620,
    boxCount: 2,
    boxes: [
      { id: 'b0', label: 'Смелый тезис', placeholder: 'Ананасы на пицце — это шедевр', xPct: 50, yPct: 20, maxWidthPct: 88 },
      { id: 'b1', label: 'Подпись на плакате', placeholder: 'ПЕРЕУБЕДИ МЕНЯ', xPct: 50, yPct: 82, maxWidthPct: 82 },
    ],
    source: 'builtin',
    fallback: {
      bg: '#0ea5e9',
      bg2: '#0f172a',
      layout: 'classic',
      emojiTop: '☕🪑',
      emojiBottom: '📋😏',
      badge: 'CHANGE MY MIND',
      accent: '#38bdf8',
    },
  },
  {
    id: 'builtin-brain',
    name: 'Расширяющийся мозг',
    imageUrl: null,
    width: 800,
    height: 820,
    boxCount: 3,
    boxes: threeTierBoxes(
      'Уровень 1 (обычный)',
      'Уровень 2 (умный)',
      'Уровень 3 (галактический)',
      'Погуглить ответ',
      'Спросить у друзей',
      'Импровизировать с умным лицом',
    ),
    source: 'builtin',
    fallback: {
      bg: '#7c3aed',
      bg2: '#0c0a24',
      layout: 'expanding',
      emojiTop: '🧠',
      emojiBottom: '🤯⚡',
      emojiExtra: '🌌✨🧠✨🌌',
      badge: 'GALAXY BRAIN',
      accent: '#c084fc',
    },
  },
  {
    id: 'builtin-cat-table',
    name: 'Женщина орёт на кота',
    imageUrl: null,
    width: 920,
    height: 580,
    boxCount: 2,
    boxes: splitHBoxes('Крик слева', 'Кот за салатом', 'Тиммейт орёт в микрофон', 'Я с 0/12 кушаю пельмени'),
    source: 'builtin',
    fallback: {
      bg: '#e11d48',
      bg2: '#0f766e',
      layout: 'split_h',
      emojiTop: '🗣️😡🫵',
      emojiBottom: '😾🥗',
      badge: 'КОТ ЗА СТОЛОМ',
      accent: '#fb7185',
    },
  },
  {
    id: 'builtin-stonks',
    name: 'STONKS 📈',
    imageUrl: null,
    width: 860,
    height: 620,
    boxCount: 2,
    boxes: classicBoxes('Ситуация', 'Вердикт STONKS'),
    source: 'builtin',
    fallback: {
      bg: '#059669',
      bg2: '#064e3b',
      layout: 'classic',
      emojiTop: '🕴️📊',
      emojiBottom: '📈🚀',
      badge: 'STONKS',
      accent: '#34d399',
    },
  },
  {
    id: 'builtin-this-is-fine',
    name: 'Пёс в огне: Всё нормально',
    imageUrl: null,
    width: 860,
    height: 620,
    boxCount: 2,
    boxes: classicBoxes('Что горит вокруг', 'Твоя реакция'),
    source: 'builtin',
    fallback: {
      bg: '#ea580c',
      bg2: '#7c2d12',
      layout: 'classic',
      emojiTop: '🔥🔥🐶☕🔥🔥',
      emojiBottom: 'ВСЁ НОРМАЛЬНО',
      badge: 'THIS IS FINE',
      accent: '#fb923c',
    },
  },
  {
    id: 'builtin-doge-cheems',
    name: 'Качок Доге vs Чимс',
    imageUrl: null,
    width: 920,
    height: 580,
    boxCount: 2,
    boxes: splitHBoxes('Качок Доге (раньше / профи)', 'Чимс (сейчас / я)', 'Я в мечтах перед сном', 'Я в 8 утра на паре'),
    source: 'builtin',
    fallback: {
      bg: '#d97706',
      bg2: '#475569',
      layout: 'split_h',
      emojiTop: '💪🐕',
      emojiBottom: '🥺🐶',
      badge: 'ДОГЕ VS ЧИМС',
      accent: '#fbbf24',
    },
  },
  {
    id: 'builtin-gigachad',
    name: 'Гигачад 🗿',
    imageUrl: null,
    width: 800,
    height: 720,
    boxCount: 2,
    boxes: classicBoxes('Верхняя фраза', 'База от Гигачада'),
    source: 'builtin',
    fallback: {
      bg: '#334155',
      bg2: '#090d16',
      layout: 'classic',
      emojiTop: '🗿⚡',
      emojiBottom: '💪🕶️',
      badge: 'GIGACHAD',
      accent: '#e2e8f0',
    },
  },
  {
    id: 'builtin-clown',
    name: 'Клоун наносит грим',
    imageUrl: null,
    width: 800,
    height: 820,
    boxCount: 3,
    boxes: threeTierBoxes(
      'Шаг 1 (наивность)',
      'Шаг 2 (надежда)',
      'Шаг 3 (полный клоун 🤡)',
      '«Сыграем одну быструю»',
      '«Ну на лузстрике нельзя уходить»',
      '«Ладно, до первой победы...»',
    ),
    source: 'builtin',
    fallback: {
      bg: '#be185d',
      bg2: '#1e1b4b',
      layout: 'panel3',
      emojiTop: '🙂',
      emojiBottom: '💄😬',
      emojiExtra: '🤡🎪',
      badge: 'КЛОУН-МАКИЯЖ',
      accent: '#f472b6',
    },
  },
  {
    id: 'builtin-uno25',
    name: 'Возьми 25 карт UNO',
    imageUrl: null,
    width: 900,
    height: 580,
    boxCount: 2,
    boxes: splitHBoxes('Условие на карте', 'Игрок с 25 картами', 'Не трать деньги на скины или возьми 25', 'Я с пачкой карт в руках'),
    source: 'builtin',
    fallback: {
      bg: '#b91c1c',
      bg2: '#1d4ed8',
      layout: 'split_h',
      emojiTop: '🃏+25',
      emojiBottom: '😬🃏🃏🃏',
      badge: 'DRAW 25',
      accent: '#facc15',
    },
  },
  {
    id: 'builtin-spiderman',
    name: 'Человеки-пауки тычут друг в друга',
    imageUrl: null,
    width: 900,
    height: 580,
    boxCount: 2,
    boxes: splitHBoxes('Паук слева', 'Паук справа', 'Кто сломал прод?', 'Тот кто его заливал'),
    source: 'builtin',
    fallback: {
      bg: '#dc2626',
      bg2: '#2563eb',
      layout: 'split_h',
      emojiTop: '🕷️👉',
      emojiBottom: '👈🕷️',
      badge: 'ОДИН В ОДИН',
      accent: '#60a5fa',
    },
  },
  {
    id: 'builtin-pepe',
    name: 'Грустный Пепе 🐸',
    imageUrl: null,
    width: 820,
    height: 660,
    boxCount: 2,
    boxes: classicBoxes('Ожидание / Ситуация', 'Боль Пепе'),
    source: 'builtin',
    fallback: {
      bg: '#15803d',
      bg2: '#0f172a',
      layout: 'classic',
      emojiTop: '🐸💧',
      emojiBottom: '🌧️😔',
      badge: 'FEELS BAD MAN',
      accent: '#4ade80',
    },
  },
  {
    id: 'builtin-natasha',
    name: 'Наташ, вставай, мы там всё уронили!',
    imageUrl: null,
    width: 860,
    height: 640,
    boxCount: 2,
    boxes: classicBoxes('Наташ, вставай...', 'Мы там вообще всё...'),
    source: 'builtin',
    fallback: {
      bg: '#7c2d12',
      bg2: '#1c1917',
      layout: 'classic',
      emojiTop: '🐱🐱🐱🐱',
      emojiBottom: '👀🐾',
      badge: 'НАТАШ, ВСТАВАЙ',
      accent: '#fdba74',
    },
  },
  {
    id: 'builtin-zhdun',
    name: 'Ждун 🛋️',
    imageUrl: null,
    width: 820,
    height: 680,
    boxCount: 2,
    boxes: classicBoxes('Чего ты ждёшь', 'Состояние Ждуна'),
    source: 'builtin',
    fallback: {
      bg: '#64748b',
      bg2: '#1e293b',
      layout: 'classic',
      emojiTop: '🦭🛋️',
      emojiBottom: '⏳🙏',
      badge: 'ЖДУН',
      accent: '#cbd5e1',
    },
  },
  {
    id: 'builtin-weide',
    name: 'Directed by Robert B. Weide 🎬',
    imageUrl: null,
    width: 880,
    height: 600,
    boxCount: 2,
    boxes: classicBoxes('Уверенное заявление', 'Моментальная карма'),
    source: 'builtin',
    fallback: {
      bg: '#09090b',
      bg2: '#18181b',
      layout: 'classic',
      emojiTop: '🎬🎺',
      emojiBottom: 'DIRECTED BY ROBERT B. WEIDE',
      badge: 'ТИТРЫ',
      accent: '#facc15',
    },
  },
  {
    id: 'builtin-brain-sleep',
    name: 'Мозг в 3 часа ночи',
    imageUrl: null,
    width: 820,
    height: 760,
    boxCount: 2,
    boxes: [
      { id: 'b0', label: 'Мозг спрашивает', placeholder: 'Ты спишь?', xPct: 50, yPct: 24, maxWidthPct: 86 },
      { id: 'b1', label: 'И выдаёт кринж из 2016', placeholder: 'А помнишь как ты сказал официанту «и вам приятного»?', xPct: 50, yPct: 78, maxWidthPct: 88 },
    ],
    source: 'builtin',
    fallback: {
      bg: '#312e81',
      bg2: '#0f172a',
      layout: 'split_v',
      emojiTop: '🧠💬',
      emojiBottom: '😳🛏️',
      badge: '03:14 НОЧИ',
      accent: '#818cf8',
    },
  },
  {
    id: 'builtin-press-f',
    name: 'Press F to Pay Respects 🫡',
    imageUrl: null,
    width: 880,
    height: 600,
    boxCount: 2,
    boxes: classicBoxes('Трагедия века', 'Press F'),
    source: 'builtin',
    fallback: {
      bg: '#1e293b',
      bg2: '#020617',
      layout: 'classic',
      emojiTop: '🫡🕯️',
      emojiBottom: '[ F ]',
      badge: 'PRESS F',
      accent: '#38bdf8',
    },
  },
  {
    id: 'builtin-trade-offer',
    name: 'Торговое предложение 🤝',
    imageUrl: null,
    width: 880,
    height: 620,
    boxCount: 2,
    boxes: splitHBoxes('Я получаю', 'Ты получаешь', 'Всю твою еду', 'Моё «спасибо братан»'),
    source: 'builtin',
    fallback: {
      bg: '#7f1d1d',
      bg2: '#111827',
      layout: 'split_h',
      emojiTop: '⚠️ TRADE OFFER ⚠️',
      emojiBottom: '🤵🤝',
      badge: 'СДЕЛКА ВЕКА',
      accent: '#f87171',
    },
  },
  {
    id: 'builtin-always-has-been',
    name: '«Погоди, это всё...?» «Всегда было»',
    imageUrl: null,
    width: 920,
    height: 580,
    boxCount: 2,
    boxes: splitHBoxes('Астронавт 1 (шок)', 'Астронавт 2 (сзади)', 'Погоди, всё это было ради мемов?', 'Всегда было 🔫'),
    source: 'builtin',
    fallback: {
      bg: '#0c4a6e',
      bg2: '#020617',
      layout: 'split_h',
      emojiTop: '🌍👨‍🚀😱',
      emojiBottom: '👨‍🚀🔫',
      badge: 'ВСЕГДА БЫЛО',
      accent: '#38bdf8',
    },
  },
  {
    id: 'builtin-gru',
    name: 'Гениальный план Грю',
    imageUrl: null,
    width: 820,
    height: 820,
    boxCount: 3,
    boxes: threeTierBoxes(
      'Шаг 1 (идея)',
      'Шаг 2 (успех)',
      'Шаг 3 (подвох... стоп ЧТО?!)',
      'Открыть свой сервер',
      'Позвать туда всех друзей',
      'Онлайн только бот и я',
    ),
    source: 'builtin',
    fallback: {
      bg: '#4338ca',
      bg2: '#1e1b4b',
      layout: 'panel3',
      emojiTop: '😈📋',
      emojiBottom: '😎👉',
      emojiExtra: '😳⁉️',
      badge: 'ПЛАН ГРЮ',
      accent: '#a5b4fc',
    },
  },
  {
    id: 'builtin-sad-cat',
    name: 'Кот со слезами на глазах 😿',
    imageUrl: null,
    width: 820,
    height: 660,
    boxCount: 2,
    boxes: classicBoxes('Когда кто-то сказал...', 'Моё лицо в этот момент'),
    source: 'builtin',
    fallback: {
      bg: '#0369a1',
      bg2: '#1e1b4b',
      layout: 'classic',
      emojiTop: '😿🥺',
      emojiBottom: '👍💧',
      badge: 'ВСЁ ОКЕЙ (НЕТ)',
      accent: '#7dd3fc',
    },
  },
  {
    id: 'builtin-sigma',
    name: 'Сигма / Патрик Бэйтман 🕶️',
    imageUrl: null,
    width: 820,
    height: 680,
    boxCount: 2,
    boxes: classicBoxes('Все вокруг паникуют', 'Тем временем я'),
    source: 'builtin',
    fallback: {
      bg: '#4c1d95',
      bg2: '#09090b',
      layout: 'classic',
      emojiTop: '🎧🕶️',
      emojiBottom: '🚶‍♂️🔥',
      badge: 'SIGMA GRINDSET',
      accent: '#c084fc',
    },
  },
];

let cachedImgflipMemes: MemeTemplate[] | null = null;
let cachedImgflipAtMs = 0;
let inflightFetch: Promise<MemeTemplate[]> | null = null;

function mapImgflipToTemplate(item: {
  id?: string;
  name?: string;
  url?: string;
  width?: number;
  height?: number;
  box_count?: number;
}): MemeTemplate | null {
  if (!item.id || !item.name || !item.url) return null;
  if (!item.url.startsWith('https://')) return null;
  const rawBoxes = Number(item.box_count ?? 2);
  if (!Number.isFinite(rawBoxes) || rawBoxes > 3) return null;
  const boxCount: 2 | 3 = rawBoxes === 3 ? 3 : 2;
  const boxes: MemeTextBoxDef[] =
    boxCount === 3
      ? [
          { id: 'b0', label: 'Текст 1 (верх)', placeholder: 'Первая подпись...', xPct: 50, yPct: 14, maxWidthPct: 90 },
          { id: 'b1', label: 'Текст 2 (середина)', placeholder: 'Вторая подпись...', xPct: 50, yPct: 50, maxWidthPct: 90 },
          { id: 'b2', label: 'Текст 3 (низ)', placeholder: 'Панчлайн...', xPct: 50, yPct: 86, maxWidthPct: 90 },
        ]
      : classicBoxes('Верхний текст', 'Нижний текст');

  return {
    id: `imgflip-${item.id}`,
    name: item.name.slice(0, 64),
    imageUrl: item.url,
    width: Math.max(300, Math.min(1600, Number(item.width) || 800)),
    height: Math.max(300, Math.min(1600, Number(item.height) || 640)),
    boxCount,
    boxes,
    source: 'imgflip',
    fallback: {
      bg: '#1e293b',
      bg2: '#0f172a',
      layout: 'classic',
      emojiTop: '😂🔥',
      emojiBottom: '🎬',
      badge: item.name.slice(0, 18).toUpperCase(),
      accent: '#a3e635',
    },
  };
}

function mergeTemplates(live: readonly MemeTemplate[]): MemeTemplate[] {
  const seen = new Set<string>();
  const out: MemeTemplate[] = [];
  for (const t of BUILTIN_MEME_TEMPLATES) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      out.push(t);
    }
  }
  for (const t of live) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      out.push(t);
    }
  }
  return out;
}

/**
 * Загружает трендовые шаблоны мемов с публичного Imgflip API (кэш 24ч + таймаут 4с)
 * и бесшовно объединяет их с 24 встроенными русскими/мировыми шаблонами.
 * Всегда гарантированно возвращает минимум 24 шаблона даже в офлайне.
 */
export async function fetchLiveMemeTemplates(): Promise<MemeTemplate[]> {
  const now = Date.now();
  if (cachedImgflipMemes && now - cachedImgflipAtMs < IMGFLIP_CACHE_TTL_MS) {
    return mergeTemplates(cachedImgflipMemes);
  }
  if (inflightFetch) {
    return inflightFetch;
  }

  inflightFetch = (async (): Promise<MemeTemplate[]> => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), IMGFLIP_TIMEOUT_MS);
    try {
      const res = await fetch(IMGFLIP_URL, {
        signal: ac.signal,
        headers: { accept: 'application/json' },
      });
      if (!res.ok) {
        return mergeTemplates(cachedImgflipMemes ?? []);
      }
      const json = (await res.json()) as {
        success?: boolean;
        data?: {
          memes?: {
            id?: string;
            name?: string;
            url?: string;
            width?: number;
            height?: number;
            box_count?: number;
          }[];
        };
      };
      if (!json.success || !Array.isArray(json.data?.memes)) {
        return mergeTemplates(cachedImgflipMemes ?? []);
      }
      const parsed: MemeTemplate[] = [];
      for (const m of json.data.memes) {
        const mapped = mapImgflipToTemplate(m);
        if (mapped) parsed.push(mapped);
        if (parsed.length >= 64) break;
      }
      if (parsed.length > 0) {
        cachedImgflipMemes = parsed;
        cachedImgflipAtMs = Date.now();
      }
      return mergeTemplates(cachedImgflipMemes ?? []);
    } catch {
      return mergeTemplates(cachedImgflipMemes ?? []);
    } finally {
      clearTimeout(timer);
      inflightFetch = null;
    }
  })();

  return inflightFetch;
}

function warmLiveTemplatesInBackground(): void {
  const now = Date.now();
  if (cachedImgflipMemes && now - cachedImgflipAtMs < IMGFLIP_CACHE_TTL_MS) return;
  if (inflightFetch) return;
  void fetchLiveMemeTemplates();
}

function getAvailablePool(pack: MemeTemplatePack): MemeTemplate[] {
  if (pack === 'classic') return [...BUILTIN_MEME_TEMPLATES];
  return mergeTemplates(cachedImgflipMemes ?? []);
}

function emptyStats(): MemePlayerStats {
  return {
    score: 0,
    upvotesReceived: 0,
    downvotesReceived: 0,
    mehsReceived: 0,
    buddyHits: 0,
    memesCreated: 0,
    bestMemeScore: -9999,
    lastDelta: 0,
  };
}

function ensureStats(state: MemeState, playerId: string): MemePlayerStats {
  let st = state.stats[playerId];
  if (!st) {
    st = emptyStats();
    state.stats[playerId] = st;
  }
  return st;
}

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function pickTemplate(state: MemeState, excludeIds: ReadonlySet<string>): MemeTemplate {
  const pool = getAvailablePool(state.config.templatePack);
  const used = new Set(state.usedTemplateIds);
  const fresh = pool.filter((t) => !used.has(t.id) && !excludeIds.has(t.id));
  if (fresh.length > 0) {
    const picked = shuffleArray(fresh)[0]!;
    state.usedTemplateIds.push(picked.id);
    return picked;
  }
  const notExcluded = pool.filter((t) => !excludeIds.has(t.id));
  if (notExcluded.length > 0) {
    state.usedTemplateIds = [];
    const picked = shuffleArray(notExcluded)[0]!;
    state.usedTemplateIds.push(picked.id);
    return picked;
  }
  const fallback = shuffleArray(pool)[0] ?? BUILTIN_MEME_TEMPLATES[0]!;
  return fallback;
}

function assignMemeBuddies(players: readonly PartyPlayer[]): Record<string, string> {
  const result: Record<string, string> = {};
  if (players.length < 2) return result;
  const order = shuffleArray(players.map((p) => p.playerId));
  for (let i = 0; i < order.length; i++) {
    const pid = order[i]!;
    const buddy = order[(i + 1) % order.length]!;
    result[pid] = buddy;
  }
  return result;
}

function sanitizeCaption(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_CAPTION_LEN);
}

function buildPublicCard(
  creation: MemeCreationInternal,
  roundNumber: number,
  players: readonly PartyPlayer[],
  buddyMap: Record<string, string>,
): MemePublicCard {
  const byId = new Map(players.map((p) => [p.playerId, p]));
  const author = byId.get(creation.authorId);
  const voters: MemeVoterSummary[] = Object.entries(creation.votes).map(([vid, reaction]) => {
    const vp = byId.get(vid);
    const isBuddyBonus = reaction === 'upvote' && buddyMap[vid] === creation.authorId;
    return {
      playerId: vid,
      name: vp?.name ?? 'Игрок',
      avatar: vp?.avatar ?? '🎭',
      color: vp?.color ?? '#38bdf8',
      reaction,
      isBuddyBonus,
    };
  });
  const buddyHitNames = creation.buddyHitBy.map((vid) => byId.get(vid)?.name ?? 'Друг');

  return {
    id: creation.id,
    roundNumber,
    template: creation.template,
    texts: [...creation.texts],
    authorId: creation.authorId,
    authorName: author?.name ?? 'Автор',
    authorAvatar: author?.avatar ?? '😂',
    authorColor: author?.color ?? '#a3e635',
    upvotes: creation.upvotes,
    mehs: creation.mehs,
    downvotes: creation.downvotes,
    basePoints: creation.basePoints,
    buddyBonusAuthor: creation.buddyBonusAuthor,
    totalPoints: creation.totalPoints,
    buddyHitNames,
    voters,
  };
}

function buildLeaderboard(
  state: MemeState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): MemeLeaderboardEntry[] {
  const entries: MemeLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      upvotesReceived: st.upvotesReceived,
      downvotesReceived: st.downvotesReceived,
      buddyHits: st.buddyHits,
      bestMemeScore: st.bestMemeScore === -9999 ? 0 : st.bestMemeScore,
      isWinner: false,
    };
  });
  entries.sort((a, b) => b.score - a.score || b.upvotesReceived - a.upvotesReceived || a.name.localeCompare(b.name));
  const topScore = entries[0]?.score ?? 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    e.rank = i + 1;
    e.isWinner = markWinners && entries.length > 0 && e.score === topScore;
  }
  return entries;
}

function startCreatingRound(
  state: MemeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  warmLiveTemplatesInBackground();
  state.phase = 'creating';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.createSeconds * 1000;
  state.creations = {};
  state.showcaseOrder = [];
  state.showcaseIndex = 0;
  state.showcaseRevealed = false;
  state.roundGallery = [];

  for (const p of players) {
    const st = ensureStats(state, p.playerId);
    st.lastDelta = 0;
  }

  state.memeBuddyByPlayer = state.config.memeBuddy ? assignMemeBuddies(players) : {};

  const roundUsed = new Set<string>();
  for (const p of players) {
    const tpl = pickTemplate(state, roundUsed);
    roundUsed.add(tpl.id);
    state.creations[p.playerId] = {
      id: `m-${randomBytes(4).toString('hex')}`,
      authorId: p.playerId,
      template: tpl,
      texts: Array.from({ length: tpl.boxCount }, () => ''),
      rerollsLeft: MAX_REROLLS,
      submitted: false,
      submittedAtMs: null,
      votes: {},
      scored: false,
      upvotes: 0,
      mehs: 0,
      downvotes: 0,
      buddyHitBy: [],
      basePoints: 0,
      buddyBonusAuthor: 0,
      totalPoints: 0,
    };
  }

  pushSystemChat(
    `😂 Раунд ${state.roundIndex + 1}/${state.config.rounds}! Хватайте шаблоны и накидывайте подписи — у вас ${state.config.createSeconds}с!`,
  );
}

function beginShowcase(
  state: MemeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  // Include all players who submitted or typed anything; fallback to all creations if nobody typed
  const allCreations = Object.values(state.creations);
  const ready = allCreations.filter(
    (c) => c.submitted || c.texts.some((t) => t.trim().length > 0),
  );
  const chosen = ready.length > 0 ? ready : allCreations;

  for (const c of chosen) {
    if (!c.texts.some((t) => t.trim().length > 0)) {
      c.texts = c.template.boxes.map((b, idx) => (idx === 0 ? 'ЗАБЫЛ НАПИСАТЬ ТЕКСТ' : b.placeholder));
    }
    const st = ensureStats(state, c.authorId);
    st.memesCreated += 1;
  }

  state.showcaseOrder = shuffleArray(chosen.map((c) => c.authorId));
  state.showcaseIndex = 0;
  state.showcaseRevealed = false;
  state.phase = 'showcase';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + SHOWCASE_VOTE_MS;

  if (state.showcaseOrder.length === 0) {
    finishRoundResults(state, players, nowMs, pushSystemChat);
    return;
  }

  pushSystemChat(`🎬 Шоу-показ! Смотрим ${state.showcaseOrder.length} мемов по очереди — голосуйте 👍 / 😐 / 👎!`);
}

function getCurrentShowcaseCreation(state: MemeState): MemeCreationInternal | null {
  const authorId = state.showcaseOrder[state.showcaseIndex];
  if (!authorId) return null;
  return state.creations[authorId] ?? null;
}

function revealCurrentShowcase(
  state: MemeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const creation = getCurrentShowcaseCreation(state);
  if (!creation) {
    finishRoundResults(state, players, nowMs, pushSystemChat);
    return;
  }
  if (!creation.scored) {
    let upvotes = 0;
    let mehs = 0;
    let downvotes = 0;
    const buddyHitBy: string[] = [];

    for (const [voterId, reaction] of Object.entries(creation.votes)) {
      if (voterId === creation.authorId) continue;
      if (reaction === 'upvote') {
        upvotes += 1;
        if (state.config.memeBuddy && state.memeBuddyByPlayer[voterId] === creation.authorId) {
          buddyHitBy.push(voterId);
        }
      } else if (reaction === 'downvote') {
        downvotes += 1;
      } else {
        mehs += 1;
      }
    }

    const basePoints = upvotes * UPVOTE_PTS + mehs * MEH_PTS + downvotes * DOWNVOTE_PTS;
    const buddyBonusAuthor = buddyHitBy.length * BUDDY_BONUS_AUTHOR;
    const totalPoints = basePoints + buddyBonusAuthor;

    creation.upvotes = upvotes;
    creation.mehs = mehs;
    creation.downvotes = downvotes;
    creation.buddyHitBy = buddyHitBy;
    creation.basePoints = basePoints;
    creation.buddyBonusAuthor = buddyBonusAuthor;
    creation.totalPoints = totalPoints;
    creation.scored = true;

    const authorStats = ensureStats(state, creation.authorId);
    authorStats.score += totalPoints;
    authorStats.lastDelta += totalPoints;
    authorStats.upvotesReceived += upvotes;
    authorStats.downvotesReceived += downvotes;
    authorStats.mehsReceived += mehs;
    if (totalPoints > authorStats.bestMemeScore) {
      authorStats.bestMemeScore = totalPoints;
    }

    for (const voterId of buddyHitBy) {
      const voterStats = ensureStats(state, voterId);
      voterStats.score += BUDDY_BONUS_VOTER;
      voterStats.lastDelta += BUDDY_BONUS_VOTER;
      voterStats.buddyHits += 1;
      authorStats.buddyHits += 1;
    }

    const card = buildPublicCard(creation, state.roundIndex + 1, players, state.memeBuddyByPlayer);
    state.roundGallery.push(card);
    if (!state.bestMemeEver || card.totalPoints > state.bestMemeEver.totalPoints) {
      state.bestMemeEver = card;
    }

    const sign = totalPoints >= 0 ? '+' : '';
    const buddyNote = buddyHitBy.length > 0 ? ` · 👑 Мем-Бадди +${buddyBonusAuthor}!` : '';
    pushSystemChat(
      `🎭 Автор мема: ${card.authorAvatar} ${card.authorName} — ${sign}${totalPoints} очк. (👍 ${upvotes} · 😐 ${mehs} · 👎 ${downvotes}${buddyNote})`,
      totalPoints >= 100 ? 'guess_ok' : 'system',
    );
  }

  state.showcaseRevealed = true;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + SHOWCASE_REVEAL_MS;
}

function advanceShowcase(
  state: MemeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.showcaseIndex + 1 < state.showcaseOrder.length) {
    state.showcaseIndex += 1;
    state.showcaseRevealed = false;
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = nowMs + SHOWCASE_VOTE_MS;
    return;
  }
  finishRoundResults(state, players, nowMs, pushSystemChat);
}

function finishRoundResults(
  state: MemeState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.roundGallery.sort((a, b) => b.totalPoints - a.totalPoints || b.upvotes - a.upvotes);
  const top = state.roundGallery[0];
  if (state.roundIndex + 1 >= state.config.rounds) {
    state.phase = 'finished';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    const lb = buildLeaderboard(state, players, true);
    const winners = lb.filter((e) => e.isWinner).map((e) => `${e.avatar} ${e.name}`);
    pushSystemChat(`🏆 Мем-Битва завершена! Король мемов: ${winners.join(', ')}!`, 'guess_ok');
    return;
  }

  state.phase = 'round_results';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + ROUND_RESULTS_MS;
  if (top) {
    pushSystemChat(
      `🏅 Лучший мем раунда ${state.roundIndex + 1}: ${top.authorAvatar} ${top.authorName} (${top.totalPoints >= 0 ? '+' : ''}${top.totalPoints} очк.)!`,
      'guess_ok',
    );
  }
}

export const memeEngine: PartyGameEngine<MemeState> = {
  gameId: 'meme',

  createInitialState(): MemeState {
    warmLiveTemplatesInBackground();
    return {
      phase: 'lobby',
      config: {
        rounds: 3,
        createSeconds: 60,
        memeBuddy: true,
        templatePack: 'mixed',
      },
      roundIndex: 0,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      creations: {},
      showcaseOrder: [],
      showcaseIndex: 0,
      showcaseRevealed: false,
      memeBuddyByPlayer: {},
      stats: {},
      usedTemplateIds: [],
      roundGallery: [],
      bestMemeEver: null,
    };
  },

  onPlayersChanged(state, players) {
    for (const p of players) {
      ensureStats(state, p.playerId);
    }
  },

  handleAction(state, ctx) {
    const { action, payload, playerId, isHost, players, nowMs, pushSystemChat } = ctx;

    if (action === 'config') {
      if (!isHost) return { ok: false, error: 'Настройки меняет только хост.', status: 403 };
      if (state.phase !== 'lobby') return { ok: false, error: 'Настройки доступны только в лобби.' };
      const r = Number(payload.rounds);
      if (VALID_ROUNDS.includes(r as 3 | 5 | 7)) {
        state.config.rounds = r as 3 | 5 | 7;
      }
      const cs = Number(payload.createSeconds);
      if (VALID_CREATE_SECONDS.includes(cs as 60 | 90)) {
        state.config.createSeconds = cs as 60 | 90;
      }
      if (typeof payload.memeBuddy === 'boolean') {
        state.config.memeBuddy = payload.memeBuddy;
      }
      if (payload.templatePack === 'mixed' || payload.templatePack === 'classic') {
        state.config.templatePack = payload.templatePack;
      }
      return { ok: true };
    }

    if (action === 'start' || action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (action === 'start' && state.phase !== 'lobby') {
        return { ok: false, error: 'Игра уже запущена.' };
      }
      if (players.length < 2) {
        return { ok: false, error: 'Для «Мем-Битвы» нужно минимум 2 игрока!' };
      }
      state.roundIndex = 0;
      state.stats = {};
      state.bestMemeEver = null;
      for (const p of players) {
        state.stats[p.playerId] = emptyStats();
      }
      startCreatingRound(state, players, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть в лобби может только хост.', status: 403 };
      state.phase = 'lobby';
      state.roundIndex = 0;
      state.phaseStartedAtMs = null;
      state.phaseEndsAtMs = null;
      state.creations = {};
      state.showcaseOrder = [];
      state.showcaseIndex = 0;
      state.showcaseRevealed = false;
      state.roundGallery = [];
      return { ok: true };
    }

    if (action === 'reroll') {
      if (state.phase !== 'creating') return { ok: false, error: 'Реролл доступен только во время создания мема.' };
      const mine = state.creations[playerId];
      if (!mine) return { ok: false, error: 'Ты не участвуешь в этом раунде.' };
      if (mine.submitted) return { ok: false, error: 'Сначала нажми «Редактировать», чтобы сменить шаблон.' };
      if (mine.rerollsLeft <= 0) return { ok: false, error: 'Бесплатные рероллы на этот раунд закончились!' };

      const taken = new Set<string>(Object.values(state.creations).map((c) => c.template.id));
      const nextTpl = pickTemplate(state, taken);
      mine.template = nextTpl;
      mine.texts = Array.from({ length: nextTpl.boxCount }, () => '');
      mine.rerollsLeft -= 1;
      return { ok: true };
    }

    if (action === 'submit_meme') {
      if (state.phase !== 'creating') return { ok: false, error: 'Сейчас нельзя отправить мем.' };
      let mine = state.creations[playerId];
      if (!mine) {
        // Late joiner gets a fresh template in this round
        const taken = new Set<string>(Object.values(state.creations).map((c) => c.template.id));
        const tpl = pickTemplate(state, taken);
        mine = {
          id: `m-${randomBytes(4).toString('hex')}`,
          authorId: playerId,
          template: tpl,
          texts: Array.from({ length: tpl.boxCount }, () => ''),
          rerollsLeft: MAX_REROLLS,
          submitted: false,
          submittedAtMs: null,
          votes: {},
          scored: false,
          upvotes: 0,
          mehs: 0,
          downvotes: 0,
          buddyHitBy: [],
          basePoints: 0,
          buddyBonusAuthor: 0,
          totalPoints: 0,
        };
        state.creations[playerId] = mine;
      }

      let rawTexts: string[] = [];
      if (Array.isArray(payload.texts)) {
        rawTexts = payload.texts.map((x) => sanitizeCaption(x));
      } else {
        rawTexts = [
          sanitizeCaption(payload.topText),
          sanitizeCaption(payload.bottomText),
          sanitizeCaption(payload.thirdText),
        ];
      }
      const texts = Array.from({ length: mine.template.boxCount }, (_, i) => rawTexts[i] ?? '');
      if (!texts.some((t) => t.length > 0)) {
        return { ok: false, error: 'Напиши хотя бы одну подпись к мему!' };
      }
      mine.texts = texts;
      mine.submitted = true;
      mine.submittedAtMs = nowMs;

      const active = getActivePlayers(players);
      const allReady = active.every((p) => {
        const c = state.creations[p.playerId];
        return !c || c.submitted;
      });
      if (allReady) {
        beginShowcase(state, players, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'unsubmit_meme') {
      if (state.phase !== 'creating') return { ok: false, error: 'Сейчас нельзя редактировать.' };
      const mine = state.creations[playerId];
      if (!mine) return { ok: false, error: 'Мем не найден.' };
      mine.submitted = false;
      return { ok: true };
    }

    if (action === 'vote') {
      if (state.phase !== 'showcase') return { ok: false, error: 'Голосование сейчас закрыто.' };
      if (state.showcaseRevealed) return { ok: false, error: 'Оценки за этот мем уже подведены!' };
      const current = getCurrentShowcaseCreation(state);
      if (!current) return { ok: false, error: 'Нет активного мема на экране.' };
      if (current.authorId === playerId) {
        return { ok: false, error: 'За свой собственный шедевр голосовать нельзя!' };
      }
      const reaction = payload.reaction;
      if (reaction !== 'upvote' && reaction !== 'meh' && reaction !== 'downvote') {
        return { ok: false, error: 'Выбери реакцию: 👍, 😐 или 👎.' };
      }
      current.votes[playerId] = reaction;

      const activeVoters = getActivePlayers(players).filter((p) => p.playerId !== current.authorId);
      const allVoted = activeVoters.every((p) => current.votes[p.playerId] !== undefined);
      if (allVoted) {
        revealCurrentShowcase(state, players, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'next') {
      if (!isHost) return { ok: false, error: 'Переключить этап может только хост.', status: 403 };
      if (state.phase === 'creating') {
        beginShowcase(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }
      if (state.phase === 'showcase') {
        if (!state.showcaseRevealed) {
          revealCurrentShowcase(state, players, nowMs, pushSystemChat);
        } else {
          advanceShowcase(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }
      if (state.phase === 'round_results') {
        state.roundIndex += 1;
        startCreatingRound(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }
      return { ok: false, error: 'Нечего пропускать на этом этапе.' };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx) {
    const { players, nowMs, pushSystemChat } = ctx;
    if (!state.phaseEndsAtMs || nowMs < state.phaseEndsAtMs) return false;

    if (state.phase === 'creating') {
      beginShowcase(state, players, nowMs, pushSystemChat);
      return true;
    }
    if (state.phase === 'showcase') {
      if (!state.showcaseRevealed) {
        revealCurrentShowcase(state, players, nowMs, pushSystemChat);
      } else {
        advanceShowcase(state, players, nowMs, pushSystemChat);
      }
      return true;
    }
    if (state.phase === 'round_results') {
      state.roundIndex += 1;
      startCreatingRound(state, players, nowMs, pushSystemChat);
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, viewerId, players): MemeSanitizedState {
    const active = getActivePlayers(players);
    const byId = new Map(players.map((p) => [p.playerId, p]));

    let myBuddy: MemeBuddyPublic | null = null;
    if (viewerId && state.config.memeBuddy && state.phase !== 'lobby') {
      const bid = state.memeBuddyByPlayer[viewerId];
      const bp = bid ? byId.get(bid) : undefined;
      if (bp) {
        myBuddy = {
          playerId: bp.playerId,
          name: bp.name,
          avatar: bp.avatar,
          color: bp.color,
        };
      }
    }

    const submittedIds = Object.values(state.creations)
      .filter((c) => c.submitted)
      .map((c) => c.authorId);

    // Anti-cheat: during 'creating' only return the viewer's OWN creation!
    let myCreation: MemeSanitizedState['myCreation'] = null;
    if (viewerId && state.phase === 'creating') {
      const mine = state.creations[viewerId];
      if (mine) {
        myCreation = {
          id: mine.id,
          template: mine.template,
          texts: [...mine.texts],
          rerollsLeft: mine.rerollsLeft,
          submitted: mine.submitted,
        };
      }
    }

    // Anti-cheat: during 'showcase' voting, NEVER expose authorId/name/votes until showcaseRevealed === true
    let showcase: MemeShowcasePublic | null = null;
    if (state.phase === 'showcase') {
      const cur = getCurrentShowcaseCreation(state);
      if (cur) {
        const expectedVoterCount = Math.max(0, active.filter((p) => p.playerId !== cur.authorId).length);
        const votedIds = Object.keys(cur.votes);
        const myVote = viewerId ? (cur.votes[viewerId] ?? null) : null;
        const revealedCard = state.showcaseRevealed
          ? buildPublicCard(cur, state.roundIndex + 1, players, state.memeBuddyByPlayer)
          : null;

        showcase = {
          index: state.showcaseIndex,
          total: state.showcaseOrder.length,
          creationId: cur.id,
          template: cur.template,
          texts: [...cur.texts],
          isMine: viewerId !== null && cur.authorId === viewerId,
          revealed: state.showcaseRevealed,
          votedIds,
          votedCount: votedIds.length,
          expectedVoterCount,
          myVote,
          reveal: revealedCard
            ? {
                authorId: revealedCard.authorId,
                authorName: revealedCard.authorName,
                authorAvatar: revealedCard.authorAvatar,
                authorColor: revealedCard.authorColor,
                upvotes: revealedCard.upvotes,
                mehs: revealedCard.mehs,
                downvotes: revealedCard.downvotes,
                basePoints: revealedCard.basePoints,
                buddyBonusAuthor: revealedCard.buddyBonusAuthor,
                totalPoints: revealedCard.totalPoints,
                buddyHitNames: revealedCard.buddyHitNames,
                voters: revealedCard.voters,
              }
            : null,
        };
      }
    }

    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');
    const podium = state.phase === 'finished' ? leaderboard.slice(0, 3) : null;
    const roundGallery = state.phase === 'round_results' || state.phase === 'finished' ? [...state.roundGallery] : [];

    return {
      phase: state.phase,
      config: { ...state.config },
      roundIndex: state.roundIndex,
      roundNumber: state.roundIndex + 1,
      totalRounds: state.config.rounds,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      livePoolSize: getAvailablePool(state.config.templatePack).length,
      myBuddy,
      myCreation,
      submittedIds,
      submittedCount: submittedIds.length,
      expectedCount: active.length,
      showcase,
      roundGallery,
      bestMemeOfRound: roundGallery[0] ?? null,
      bestMemeEver: state.phase === 'finished' ? state.bestMemeEver : null,
      leaderboard,
      podium,
    };
  },
};
