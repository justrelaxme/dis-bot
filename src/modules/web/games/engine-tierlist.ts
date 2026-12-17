import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type TierlistPhase = 'lobby' | 'ranking' | 'reveal' | 'finished';
export type TierlistMode = 'judge' | 'debate';
export type TierKey = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export const TIER_KEYS: readonly TierKey[] = ['S', 'A', 'B', 'C', 'D', 'F'] as const;

export const TIER_NUMERIC: Readonly<Record<TierKey, number>> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  F: 0,
};

export interface TierlistItem {
  readonly id: string;
  readonly emoji: string;
  readonly title: string;
}

export interface TierlistDeck {
  readonly id: string;
  readonly emoji: string;
  readonly title: string;
  readonly isCustom?: boolean;
  readonly items: readonly TierlistItem[];
}

function makeDeck(
  id: string,
  emoji: string,
  title: string,
  items: readonly [string, string][],
): TierlistDeck {
  return {
    id,
    emoji,
    title,
    items: items.map(([itemEmoji, itemTitle], idx) => ({
      id: `${id}-${idx + 1}`,
      emoji: itemEmoji,
      title: itemTitle,
    })),
  };
}

export const BUILTIN_TIERLIST_DECKS: readonly TierlistDeck[] = [
  makeDeck('fastfood', '🍔', 'Фастфуд и Стритфуд', [
    ['🌯', 'Шаурма'],
    ['🍔', 'Бургер'],
    ['🍕', 'Пицца'],
    ['🍣', 'Роллы'],
    ['🥟', 'Хинкали'],
    ['🍟', 'Картошка фри'],
    ['🌭', 'Хот-дог'],
    ['🥣', 'Пельмени'],
  ]),
  makeDeck('games', '🎮', 'Культовые игры', [
    ['⛏️', 'Minecraft'],
    ['⚔️', 'Dota 2'],
    ['🔫', 'CS2'],
    ['🚗', 'GTA V'],
    ['🐺', 'Ведьмак 3'],
    ['✨', 'Genshin Impact'],
    ['🐉', 'Skyrim'],
    ['🌳', 'Terraria'],
  ]),
  makeDeck('powers', '⚡', 'Суперспособности', [
    ['🌀', 'Телепортация'],
    ['⏱️', 'Остановка времени'],
    ['👻', 'Невидимость'],
    ['🦅', 'Полёт'],
    ['🧠', 'Чтение мыслей'],
    ['♾️', 'Бессмертие'],
    ['🔮', 'Телекинез'],
    ['⏪', 'Перемотка 10с'],
  ]),
  makeDeck('anime', '📺', 'Аниме-хиты', [
    ['🍥', 'Наруто'],
    ['🧱', 'Атака Титанов'],
    ['📓', 'Тетрадь Смерти'],
    ['🏴‍☠️', 'Ван Пис'],
    ['🤞', 'Магическая битва'],
    ['🪚', 'Бензопила'],
    ['⚗️', 'Стальной алхимик'],
    ['⭐', 'ДжоДжо'],
  ]),
  makeDeck('drinks', '🥤', 'Напитки', [
    ['🥤', 'Кола'],
    ['⚡', 'Энергетик'],
    ['☕', 'Кофе'],
    ['🍵', 'Чай'],
    ['🍺', 'Квас'],
    ['🟢', 'Тархун'],
    ['🥛', 'Молочный коктейль'],
    ['💧', 'Вода в 3 часа ночи'],
  ]),
  makeDeck('socials', '📱', 'Соцсети и Мессенджеры', [
    ['🎧', 'Discord'],
    ['✈️', 'Telegram'],
    ['▶️', 'YouTube'],
    ['🎵', 'TikTok'],
    ['🟣', 'Twitch'],
    ['🎮', 'Steam'],
    ['🤖', 'Reddit'],
    ['💙', 'VK'],
  ]),
  makeDeck('pizza', '🍕', 'Пицца-начинки', [
    ['🍕', 'Пепперони'],
    ['🧀', '4 сыра'],
    ['🍍', 'Ананасы'],
    ['🍄', 'Грибы'],
    ['🌶️', 'Острый халапеньо'],
    ['🥓', 'Бекон'],
    ['🦐', 'Морепродукты'],
    ['🍖', 'Барбекю'],
  ]),
  makeDeck('movies', '🎬', 'Киновселенные', [
    ['💍', 'Властелин Колец'],
    ['⚡', 'Гарри Поттер'],
    ['🌌', 'Звёздные Войны'],
    ['🦸', 'Marvel'],
    ['🧅', 'Шрек'],
    ['🕶️', 'Матрица'],
    ['🏴‍☠️', 'Пираты Карибского моря'],
    ['🦇', 'Бэтмен'],
  ]),
  makeDeck('weekend', '🏖️', 'Идеальные выходные', [
    ['🖥️', 'Катка до утра'],
    ['😴', 'Сон 14 часов'],
    ['🍢', 'Шашлыки'],
    ['🍿', 'Киномарафон'],
    ['🏋️', 'Зал/Спорт'],
    ['🌲', 'Поездка за город'],
    ['📦', 'Вкусная доставка'],
    ['🌙', 'Прогулка ночью'],
  ]),
  makeDeck('annoying', '💀', 'Раздражающие вещи', [
    ['📶', 'Пинг 300'],
    ['🧦', 'Мокрые носки'],
    ['⏰', 'Будильник в 6 утра'],
    ['🗣️', 'Спойлеры'],
    ['🐌', 'Медленный интернет'],
    ['🦟', 'Комар ночью'],
    ['🧍', 'Очередь'],
    ['🪫', 'Сел телефон на 1%'],
  ]),
];

const CUSTOM_FALLBACK_EMOJIS = ['🔥', '⭐', '🎯', '⚡', '💎', '👑', '🎲', '🚀', '🏆', '🎭'] as const;

export interface TierlistConfig {
  mode: TierlistMode;
  rounds: 1 | 3 | 5;
  deckId: string;
  rankSeconds: 60 | 90 | 120;
  customDeck: TierlistDeck | null;
}

export interface TierlistPlayerStats {
  score: number;
  exactMatches: number;
  closeMatches: number;
  soulmateCount: number;
  alienCount: number;
  lastDelta: number;
}

export interface TierlistPlayerBreakdown {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  isJudge: boolean;
  placements: Record<string, TierKey>;
  exactCount: number;
  closeCount: number;
  accuracyPct: number;
  deviationAvg: number;
  roundPoints: number;
  totalScore: number;
}

export interface TierlistItemSummary {
  item: TierlistItem;
  avgScore: number;
  consensusTier: TierKey;
  variance: number;
  minTier: TierKey;
  maxTier: TierKey;
  distribution: Record<TierKey, { playerId: string; name: string; avatar: string; color: string }[]>;
}

export interface TierlistControversyAward {
  item: TierlistItem;
  variance: number;
  highPlayers: string[];
  lowPlayers: string[];
  minTier: TierKey;
  maxTier: TierKey;
}

export interface TierlistSoulmatesAward {
  p1: { playerId: string; name: string; avatar: string; color: string };
  p2: { playerId: string; name: string; avatar: string; color: string };
  similarityPct: number;
}

export interface TierlistAlienAward {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  deviationAvg: number;
  hottestTake: string;
}

export interface TierlistRevealData {
  mode: TierlistMode;
  deck: TierlistDeck;
  judgeId: string | null;
  judgeName: string | null;
  judgeAvatar: string | null;
  judgeColor: string | null;
  officialTiers: Record<TierKey, TierlistItem[]>;
  itemSummaries: TierlistItemSummary[];
  players: TierlistPlayerBreakdown[];
  controversy: TierlistControversyAward | null;
  soulmates: TierlistSoulmatesAward | null;
  alien: TierlistAlienAward | null;
}

export interface TierlistLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  exactMatches: number;
  closeMatches: number;
  soulmateCount: number;
  alienCount: number;
  isWinner: boolean;
}

export interface TierlistState {
  phase: TierlistPhase;
  config: TierlistConfig;
  deckQueue: TierlistDeck[];
  judgeQueue: string[];
  roundIndex: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  submissions: Record<string, Record<string, TierKey>>;
  stats: Record<string, TierlistPlayerStats>;
  lastReveal: TierlistRevealData | null;
  usedDeckIds: string[];
}

export interface TierlistDeckMeta {
  id: string;
  emoji: string;
  title: string;
  itemCount: number;
  preview: string;
}

export interface TierlistSanitizedState {
  phase: TierlistPhase;
  config: TierlistConfig;
  builtinDecks: TierlistDeckMeta[];
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  activeDeck: TierlistDeck | null;
  judge: {
    playerId: string;
    name: string;
    avatar: string;
    color: string;
  } | null;
  isMeJudge: boolean;
  myPlacements: Record<string, TierKey> | null;
  submittedIds: string[];
  submittedCount: number;
  expectedCount: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  reveal: TierlistRevealData | null;
  leaderboard: TierlistLeaderboardEntry[];
  podium: TierlistLeaderboardEntry[] | null;
}

const VALID_ROUNDS: readonly (1 | 3 | 5)[] = [1, 3, 5];
const VALID_RANK_SECONDS: readonly (60 | 90 | 120)[] = [60, 90, 120];
const EXACT_MATCH_PTS = 100;
const CLOSE_MATCH_PTS = 50;
const AWARD_BONUS_PTS = 100;

function isTierKey(v: unknown): v is TierKey {
  return v === 'S' || v === 'A' || v === 'B' || v === 'C' || v === 'D' || v === 'F';
}

function numericToTier(val: number): TierKey {
  const rounded = Math.max(0, Math.min(5, Math.round(val)));
  if (rounded >= 5) return 'S';
  if (rounded === 4) return 'A';
  if (rounded === 3) return 'B';
  if (rounded === 2) return 'C';
  if (rounded === 1) return 'D';
  return 'F';
}

function emptyStats(): TierlistPlayerStats {
  return {
    score: 0,
    exactMatches: 0,
    closeMatches: 0,
    soulmateCount: 0,
    alienCount: 0,
    lastDelta: 0,
  };
}

function ensureStats(state: TierlistState, playerId: string): TierlistPlayerStats {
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

function parseCustomItem(raw: string, idx: number): TierlistItem | null {
  const clean = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  // Detect optional leading emoji cluster
  const m = clean.match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s+(.+)$/u);
  if (m && m[1] && m[2]) {
    return {
      id: `custom-${idx + 1}`,
      emoji: m[1].slice(0, 6),
      title: m[2].trim().slice(0, 32),
    };
  }
  return {
    id: `custom-${idx + 1}`,
    emoji: CUSTOM_FALLBACK_EMOJIS[idx % CUSTOM_FALLBACK_EMOJIS.length]!,
    title: clean.slice(0, 32),
  };
}

function buildDeckQueue(state: TierlistState): TierlistDeck[] {
  const count = state.config.rounds;
  const queue: TierlistDeck[] = [];

  if (state.config.deckId === 'custom' && state.config.customDeck) {
    queue.push(state.config.customDeck);
  } else if (state.config.deckId !== 'random') {
    const specific = BUILTIN_TIERLIST_DECKS.find((d) => d.id === state.config.deckId);
    if (specific) queue.push(specific);
  }

  const pickedIds = new Set(queue.map((d) => d.id));
  const usedSet = new Set(state.usedDeckIds);
  const fresh = shuffleArray(
    BUILTIN_TIERLIST_DECKS.filter((d) => !pickedIds.has(d.id) && !usedSet.has(d.id)),
  );
  const recycled = shuffleArray(
    BUILTIN_TIERLIST_DECKS.filter((d) => !pickedIds.has(d.id) && usedSet.has(d.id)),
  );

  for (const d of [...fresh, ...recycled]) {
    if (queue.length >= count) break;
    queue.push(d);
  }

  if (fresh.length < Math.max(0, count - (state.config.deckId === 'custom' ? 1 : 0))) {
    state.usedDeckIds = [];
  }
  for (const d of queue) {
    if (!d.isCustom && !state.usedDeckIds.includes(d.id)) {
      state.usedDeckIds.push(d.id);
    }
  }

  return queue;
}

function buildLeaderboard(
  state: TierlistState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): TierlistLeaderboardEntry[] {
  const entries: TierlistLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      exactMatches: st.exactMatches,
      closeMatches: st.closeMatches,
      soulmateCount: st.soulmateCount,
      alienCount: st.alienCount,
      isWinner: false,
    };
  });
  entries.sort((a, b) => b.score - a.score || b.exactMatches - a.exactMatches || a.name.localeCompare(b.name));
  const topScore = entries[0]?.score ?? 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    e.rank = i + 1;
    e.isWinner = markWinners && entries.length > 0 && e.score === topScore;
  }
  return entries;
}

function getCurrentJudgeId(state: TierlistState): string | null {
  if (state.config.mode !== 'judge' || state.judgeQueue.length === 0) return null;
  return state.judgeQueue[state.roundIndex % state.judgeQueue.length] ?? null;
}

function startRankingRound(
  state: TierlistState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const deck = state.deckQueue[state.roundIndex];
  if (!deck) {
    state.phase = 'finished';
    state.phaseEndsAtMs = null;
    return;
  }

  for (const p of players) {
    const st = ensureStats(state, p.playerId);
    st.lastDelta = 0;
  }

  state.phase = 'ranking';
  state.submissions = {};
  state.lastReveal = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.rankSeconds * 1000;

  if (state.config.mode === 'judge') {
    const judgeId = getCurrentJudgeId(state);
    const judge = players.find((p) => p.playerId === judgeId);
    pushSystemChat(
      `🏆 Раунд ${state.roundIndex + 1}/${state.deckQueue.length}: «${deck.emoji} ${deck.title}» · 👑 Судья: ${judge?.avatar ?? ''} ${judge?.name ?? 'игрок'}! Угадайте его тир-лист S→F!`,
    );
  } else {
    pushSystemChat(
      `🏆 Раунд ${state.roundIndex + 1}/${state.deckQueue.length}: «${deck.emoji} ${deck.title}» · Расставьте все ${deck.items.length} пунктов от S до F — узнаем, где главный раздор!`,
    );
  }
}

function makeEmptyTierBuckets(): Record<TierKey, TierlistItem[]> {
  return { S: [], A: [], B: [], C: [], D: [], F: [] };
}

function makeEmptyDistribution(): Record<
  TierKey,
  { playerId: string; name: string; avatar: string; color: string }[]
> {
  return { S: [], A: [], B: [], C: [], D: [], F: [] };
}

function autoFillMissingPlacement(deck: TierlistDeck): Record<string, TierKey> {
  const out: Record<string, TierKey> = {};
  const fallbackOrder: readonly TierKey[] = ['A', 'B', 'B', 'C', 'C', 'D', 'S', 'F'];
  deck.items.forEach((item, idx) => {
    out[item.id] = fallbackOrder[idx % fallbackOrder.length]!;
  });
  return out;
}

function revealRound(
  state: TierlistState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const deck = state.deckQueue[state.roundIndex];
  if (!deck) return;

  const byId = new Map(players.map((p) => [p.playerId, p]));
  const isJudgeMode = state.config.mode === 'judge';
  const judgeId = isJudgeMode ? getCurrentJudgeId(state) : null;
  const judgePlayer = judgeId ? byId.get(judgeId) : undefined;

  // Ensure Judge has a ranking even if they timed out
  if (isJudgeMode && judgeId && !state.submissions[judgeId]) {
    state.submissions[judgeId] = autoFillMissingPlacement(deck);
  }

  const submittedPlayerIds = Object.keys(state.submissions);
  // If nobody submitted at all, generate a neutral submission for active players so UI stays rich
  if (submittedPlayerIds.length === 0) {
    for (const p of players) {
      state.submissions[p.playerId] = autoFillMissingPlacement(deck);
    }
  }
  const participants = Object.keys(state.submissions);

  // Build per-item statistics across all submitted players
  const itemSummaries: TierlistItemSummary[] = [];
  const meanByItem = new Map<string, number>();
  const consensusByItem = new Map<string, TierKey>();

  for (const item of deck.items) {
    const dist = makeEmptyDistribution();
    const nums: number[] = [];

    for (const pid of participants) {
      const tier = state.submissions[pid]?.[item.id] ?? 'C';
      const num = TIER_NUMERIC[tier];
      nums.push(num);
      const pl = byId.get(pid);
      dist[tier].push({
        playerId: pid,
        name: pl?.name ?? 'Игрок',
        avatar: pl?.avatar ?? '🎭',
        color: pl?.color ?? '#38bdf8',
      });
    }

    const avg = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 2.5;
    const variance =
      nums.length > 0 ? nums.reduce((acc, n) => acc + (n - avg) * (n - avg), 0) / nums.length : 0;
    const minNum = nums.length > 0 ? Math.min(...nums) : 2;
    const maxNum = nums.length > 0 ? Math.max(...nums) : 2;
    const consensusTier = numericToTier(avg);

    meanByItem.set(item.id, avg);
    consensusByItem.set(item.id, consensusTier);

    itemSummaries.push({
      item,
      avgScore: Math.round(avg * 100) / 100,
      consensusTier,
      variance: Math.round(variance * 100) / 100,
      minTier: numericToTier(minNum),
      maxTier: numericToTier(maxNum),
      distribution: dist,
    });
  }

  // Official Tier List: Judge's placements in 'judge' mode, or Community Average in 'debate' mode
  const officialTiers = makeEmptyTierBuckets();
  const referencePlacements: Record<string, TierKey> = {};
  if (isJudgeMode && judgeId && state.submissions[judgeId]) {
    const jp = state.submissions[judgeId]!;
    for (const item of deck.items) {
      const t = jp[item.id] ?? 'C';
      referencePlacements[item.id] = t;
      officialTiers[t].push(item);
    }
  } else {
    // Sort items within each tier by descending avgScore so S-tier starts with highest average
    const sortedSummaries = [...itemSummaries].sort((a, b) => b.avgScore - a.avgScore);
    for (const s of sortedSummaries) {
      referencePlacements[s.item.id] = s.consensusTier;
      officialTiers[s.consensusTier].push(s.item);
    }
  }

  // Most Controversial Item (highest variance)
  let controversy: TierlistControversyAward | null = null;
  if (participants.length >= 2) {
    const sortedByVar = [...itemSummaries].sort((a, b) => b.variance - a.variance);
    const topVar = sortedByVar[0];
    if (topVar) {
      const maxNum = TIER_NUMERIC[topVar.maxTier];
      const minNum = TIER_NUMERIC[topVar.minTier];
      const highPlayers: string[] = [];
      const lowPlayers: string[] = [];
      for (const pid of participants) {
        const tier = state.submissions[pid]?.[topVar.item.id] ?? 'C';
        const pl = byId.get(pid);
        const label = pl ? `${pl.avatar} ${pl.name}` : 'Игрок';
        if (TIER_NUMERIC[tier] === maxNum) highPlayers.push(label);
        if (TIER_NUMERIC[tier] === minNum) lowPlayers.push(label);
      }
      controversy = {
        item: topVar.item,
        variance: topVar.variance,
        highPlayers: highPlayers.slice(0, 4),
        lowPlayers: lowPlayers.slice(0, 4),
        minTier: topVar.minTier,
        maxTier: topVar.maxTier,
      };
    }
  }

  // Soulmates (2 players with highest taste similarity)
  let soulmates: TierlistSoulmatesAward | null = null;
  if (participants.length >= 2) {
    let bestPair: [string, string] | null = null;
    let bestSim = -1;
    const maxDiffTotal = deck.items.length * 5;
    for (let i = 0; i < participants.length; i++) {
      for (let j = i + 1; j < participants.length; j++) {
        const a = participants[i]!;
        const b = participants[j]!;
        let diff = 0;
        for (const item of deck.items) {
          const ta = TIER_NUMERIC[state.submissions[a]?.[item.id] ?? 'C'];
          const tb = TIER_NUMERIC[state.submissions[b]?.[item.id] ?? 'C'];
          diff += Math.abs(ta - tb);
        }
        const sim = maxDiffTotal > 0 ? Math.round(((maxDiffTotal - diff) / maxDiffTotal) * 100) : 100;
        if (sim > bestSim) {
          bestSim = sim;
          bestPair = [a, b];
        }
      }
    }
    if (bestPair) {
      const p1 = byId.get(bestPair[0]);
      const p2 = byId.get(bestPair[1]);
      soulmates = {
        p1: {
          playerId: bestPair[0],
          name: p1?.name ?? 'Игрок 1',
          avatar: p1?.avatar ?? '🤝',
          color: p1?.color ?? '#38bdf8',
        },
        p2: {
          playerId: bestPair[1],
          name: p2?.name ?? 'Игрок 2',
          avatar: p2?.avatar ?? '🤝',
          color: p2?.color ?? '#a855f7',
        },
        similarityPct: bestSim,
      };
    }
  }

  // Alien (most hot-take rankings: highest average absolute deviation from community mean)
  let alien: TierlistAlienAward | null = null;
  if (participants.length >= 2) {
    let worstPid: string | null = null;
    let worstDev = -1;
    let worstTake = '';
    for (const pid of participants) {
      let devSum = 0;
      let maxItemDev = -1;
      let takeText = '';
      for (const item of deck.items) {
        const tier = state.submissions[pid]?.[item.id] ?? 'C';
        const mean = meanByItem.get(item.id) ?? 2.5;
        const d = Math.abs(TIER_NUMERIC[tier] - mean);
        devSum += d;
        if (d > maxItemDev) {
          maxItemDev = d;
          const cons = consensusByItem.get(item.id) ?? 'C';
          takeText = `${item.emoji} ${item.title}: поставил ${tier} (все: ${cons})`;
        }
      }
      const avgDev = deck.items.length > 0 ? devSum / deck.items.length : 0;
      if (avgDev > worstDev) {
        worstDev = avgDev;
        worstPid = pid;
        worstTake = takeText;
      }
    }
    if (worstPid) {
      const ap = byId.get(worstPid);
      alien = {
        playerId: worstPid,
        name: ap?.name ?? 'Инопланетянин',
        avatar: ap?.avatar ?? '👽',
        color: ap?.color ?? '#a855f7',
        deviationAvg: Math.round(worstDev * 100) / 100,
        hottestTake: worstTake,
      };
    }
  }

  // Score calculation & per-player breakdown
  const breakdowns: TierlistPlayerBreakdown[] = [];
  const guesserScores: number[] = [];

  for (const pid of participants) {
    const pl = byId.get(pid);
    const placements = state.submissions[pid] ?? autoFillMissingPlacement(deck);
    const isJudge = isJudgeMode && pid === judgeId;
    const st = ensureStats(state, pid);

    let exactCount = 0;
    let closeCount = 0;
    let devSum = 0;
    let roundPoints = 0;

    for (const item of deck.items) {
      const myTier = placements[item.id] ?? 'C';
      const refTier = referencePlacements[item.id] ?? 'C';
      const dist = Math.abs(TIER_NUMERIC[myTier] - TIER_NUMERIC[refTier]);
      const mean = meanByItem.get(item.id) ?? 2.5;
      devSum += Math.abs(TIER_NUMERIC[myTier] - mean);

      if (!isJudge) {
        if (dist === 0) {
          exactCount += 1;
          roundPoints += EXACT_MATCH_PTS;
        } else if (dist === 1) {
          closeCount += 1;
          roundPoints += CLOSE_MATCH_PTS;
        }
      }
    }

    if (!isJudgeMode) {
      if (soulmates && (soulmates.p1.playerId === pid || soulmates.p2.playerId === pid)) {
        roundPoints += AWARD_BONUS_PTS;
        st.soulmateCount += 1;
      }
      if (alien && alien.playerId === pid) {
        roundPoints += AWARD_BONUS_PTS;
        st.alienCount += 1;
      }
    }

    if (!isJudge) {
      guesserScores.push(roundPoints);
      st.exactMatches += exactCount;
      st.closeMatches += closeCount;
    }

    const maxPossible = Math.max(1, deck.items.length * EXACT_MATCH_PTS);
    const baseMatchPts = exactCount * EXACT_MATCH_PTS + closeCount * CLOSE_MATCH_PTS;
    const accuracyPct = isJudge ? 100 : Math.min(100, Math.round((baseMatchPts / maxPossible) * 100));

    breakdowns.push({
      playerId: pid,
      name: pl?.name ?? 'Игрок',
      avatar: pl?.avatar ?? '🎭',
      color: pl?.color ?? '#f59e0b',
      isJudge,
      placements: { ...placements },
      exactCount,
      closeCount,
      accuracyPct,
      deviationAvg: deck.items.length > 0 ? Math.round((devSum / deck.items.length) * 100) / 100 : 0,
      roundPoints,
      totalScore: st.score,
    });
  }

  // Judge gets the rounded average of guessers' points so rotating judge stays fair
  if (isJudgeMode && judgeId) {
    const judgeEntry = breakdowns.find((b) => b.playerId === judgeId);
    const avgGuesser =
      guesserScores.length > 0
        ? Math.round(guesserScores.reduce((a, b) => a + b, 0) / guesserScores.length / 10) * 10
        : 0;
    if (judgeEntry) {
      judgeEntry.roundPoints = avgGuesser;
    }
  }

  for (const b of breakdowns) {
    const st = ensureStats(state, b.playerId);
    st.score += b.roundPoints;
    st.lastDelta = b.roundPoints;
    b.totalScore = st.score;
  }

  breakdowns.sort((a, b) => Number(b.isJudge) - Number(a.isJudge) || b.roundPoints - a.roundPoints);

  state.lastReveal = {
    mode: state.config.mode,
    deck,
    judgeId,
    judgeName: judgePlayer?.name ?? null,
    judgeAvatar: judgePlayer?.avatar ?? null,
    judgeColor: judgePlayer?.color ?? null,
    officialTiers,
    itemSummaries,
    players: breakdowns,
    controversy,
    soulmates,
    alien,
  };
  state.phase = 'reveal';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  if (isJudgeMode) {
    const bestGuesser = breakdowns.find((b) => !b.isJudge);
    pushSystemChat(
      `👑 Вкус судьи ${judgePlayer?.name ?? ''} раскрыт! Лучший телепат раунда: ${bestGuesser ? `${bestGuesser.avatar} ${bestGuesser.name} (+${bestGuesser.roundPoints} очк.)` : 'никто'}!`,
      'guess_ok',
    );
  } else {
    const hotNote = controversy
      ? ` 🔥 Главный раздор: ${controversy.item.emoji} ${controversy.item.title} (${controversy.minTier}…${controversy.maxTier})!`
      : '';
    pushSystemChat(`📊 Общий тир-лист готов!${hotNote}`, 'guess_ok');
  }
}

export const tierlistEngine: PartyGameEngine<TierlistState> = {
  gameId: 'tierlist',

  createInitialState(): TierlistState {
    return {
      phase: 'lobby',
      config: {
        mode: 'debate',
        rounds: 3,
        deckId: 'random',
        rankSeconds: 90,
        customDeck: null,
      },
      deckQueue: [],
      judgeQueue: [],
      roundIndex: 0,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      submissions: {},
      stats: {},
      lastReveal: null,
      usedDeckIds: [],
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

      if (payload.mode === 'judge' || payload.mode === 'debate') {
        state.config.mode = payload.mode;
      }
      const r = Number(payload.rounds);
      if (VALID_ROUNDS.includes(r as 1 | 3 | 5)) {
        state.config.rounds = r as 1 | 3 | 5;
      }
      const rs = Number(payload.rankSeconds);
      if (VALID_RANK_SECONDS.includes(rs as 60 | 90 | 120)) {
        state.config.rankSeconds = rs as 60 | 90 | 120;
      }
      if (typeof payload.deckId === 'string') {
        const valid =
          payload.deckId === 'random' ||
          (payload.deckId === 'custom' && state.config.customDeck !== null) ||
          BUILTIN_TIERLIST_DECKS.some((d) => d.id === payload.deckId);
        if (valid) {
          state.config.deckId = payload.deckId;
        }
      }
      return { ok: true };
    }

    if (action === 'set_custom_deck') {
      if (!isHost) return { ok: false, error: 'Свою колоду создаёт только хост.', status: 403 };
      if (state.phase !== 'lobby') return { ok: false, error: 'Свою колоду можно задать только в лобби.' };

      const rawTitle = typeof payload.title === 'string' ? payload.title.replace(/[\r\n\t]+/g, ' ').trim() : '';
      if (rawTitle.length < 2) {
        return { ok: false, error: 'Введи название темы (от 2 символов)!' };
      }

      let rawItems: string[] = [];
      if (Array.isArray(payload.items)) {
        rawItems = payload.items.filter((x): x is string => typeof x === 'string');
      } else if (typeof payload.itemsText === 'string') {
        rawItems = payload.itemsText.split(/[,\n;]+/);
      }

      const items: TierlistItem[] = [];
      const seen = new Set<string>();
      for (const piece of rawItems) {
        const parsed = parseCustomItem(piece, items.length);
        if (!parsed) continue;
        const key = parsed.title.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(parsed);
        if (items.length >= 10) break;
      }

      if (items.length < 6) {
        return { ok: false, error: 'Нужно от 6 до 10 пунктов через запятую (сейчас ' + items.length + ').' };
      }

      state.config.customDeck = {
        id: 'custom',
        emoji: '✨',
        title: rawTitle.slice(0, 48),
        isCustom: true,
        items,
      };
      state.config.deckId = 'custom';
      pushSystemChat(`✨ Хост создал кастомный тир-лист: «${state.config.customDeck.title}» (${items.length} пунктов)!`);
      return { ok: true };
    }

    if (action === 'clear_custom_deck') {
      if (!isHost) return { ok: false, error: 'Только хост может удалить кастомную колоду.', status: 403 };
      if (state.phase !== 'lobby') return { ok: false, error: 'Доступно только в лобби.' };
      state.config.customDeck = null;
      if (state.config.deckId === 'custom') {
        state.config.deckId = 'random';
      }
      return { ok: true };
    }

    if (action === 'start' || action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (action === 'start' && state.phase !== 'lobby') {
        return { ok: false, error: 'Игра уже запущена.' };
      }
      if (players.length < 2) {
        return { ok: false, error: 'Для «Тир-Листа Споров» нужно минимум 2 игрока!' };
      }
      state.roundIndex = 0;
      state.stats = {};
      for (const p of players) {
        state.stats[p.playerId] = emptyStats();
      }
      state.deckQueue = buildDeckQueue(state);
      state.judgeQueue = shuffleArray(players.map((p) => p.playerId));
      startRankingRound(state, players, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть в лобби может только хост.', status: 403 };
      state.phase = 'lobby';
      state.roundIndex = 0;
      state.deckQueue = [];
      state.judgeQueue = [];
      state.submissions = {};
      state.lastReveal = null;
      state.phaseStartedAtMs = null;
      state.phaseEndsAtMs = null;
      return { ok: true };
    }

    if (action === 'submit_ranking') {
      if (state.phase !== 'ranking') return { ok: false, error: 'Сейчас нельзя отправить тир-лист.' };
      const deck = state.deckQueue[state.roundIndex];
      if (!deck) return { ok: false, error: 'Нет активного раунда.' };

      const rawMap = payload.placements;
      if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
        return { ok: false, error: 'Передай расстановку по тирам S–F.' };
      }
      const record = rawMap as Record<string, unknown>;
      const clean: Record<string, TierKey> = {};
      for (const item of deck.items) {
        const val = record[item.id];
        if (!isTierKey(val)) {
          return { ok: false, error: `Расставь все пункты! Не указан тир для «${item.title}».` };
        }
        clean[item.id] = val;
      }

      state.submissions[playerId] = clean;

      const active = getActivePlayers(players);
      const allSubmitted = active.every((p) => state.submissions[p.playerId] !== undefined);
      if (allSubmitted) {
        revealRound(state, players, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'unsubmit_ranking') {
      if (state.phase !== 'ranking') return { ok: false, error: 'Сейчас нельзя изменить тир-лист.' };
      delete state.submissions[playerId];
      return { ok: true };
    }

    if (action === 'next') {
      if (!isHost) return { ok: false, error: 'Переключить раунд может только хост.', status: 403 };
      if (state.phase === 'ranking') {
        revealRound(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }
      if (state.phase === 'reveal') {
        if (state.roundIndex + 1 >= state.deckQueue.length) {
          state.phase = 'finished';
          state.phaseStartedAtMs = nowMs;
          state.phaseEndsAtMs = null;
          const lb = buildLeaderboard(state, players, true);
          const winners = lb.filter((e) => e.isWinner).map((e) => `${e.avatar} ${e.name}`);
          pushSystemChat(`🏆 Тир-Лист Споров завершён! Главный ценитель: ${winners.join(', ')}!`, 'guess_ok');
        } else {
          state.roundIndex += 1;
          startRankingRound(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }
      return { ok: false, error: 'Нечего переключать.' };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx) {
    const { players, nowMs, pushSystemChat } = ctx;
    if (!state.phaseEndsAtMs || nowMs < state.phaseEndsAtMs) return false;
    if (state.phase === 'ranking') {
      revealRound(state, players, nowMs, pushSystemChat);
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, viewerId, players): TierlistSanitizedState {
    const active = getActivePlayers(players);
    const byId = new Map(players.map((p) => [p.playerId, p]));
    const activeDeck = state.deckQueue[state.roundIndex] ?? null;

    const judgeId = state.phase === 'ranking' || state.phase === 'reveal' ? getCurrentJudgeId(state) : null;
    const judgePlayer = judgeId ? byId.get(judgeId) : undefined;
    const judge = judgePlayer
      ? {
          playerId: judgePlayer.playerId,
          name: judgePlayer.name,
          avatar: judgePlayer.avatar,
          color: judgePlayer.color,
        }
      : null;

    // Anti-cheat: during 'ranking', NEVER expose other players' or Judge's placements!
    const myPlacements =
      viewerId && state.phase === 'ranking' && state.submissions[viewerId]
        ? { ...state.submissions[viewerId]! }
        : null;

    const submittedIds = Object.keys(state.submissions);
    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');
    const podium = state.phase === 'finished' ? leaderboard.slice(0, 3) : null;

    return {
      phase: state.phase,
      config: {
        ...state.config,
        customDeck: state.config.customDeck
          ? { ...state.config.customDeck, items: [...state.config.customDeck.items] }
          : null,
      },
      builtinDecks: BUILTIN_TIERLIST_DECKS.map((d) => ({
        id: d.id,
        emoji: d.emoji,
        title: d.title,
        itemCount: d.items.length,
        preview: d.items
          .slice(0, 4)
          .map((i) => `${i.emoji} ${i.title}`)
          .join(', '),
      })),
      roundIndex: state.roundIndex,
      roundNumber: state.roundIndex + 1,
      totalRounds: Math.max(1, state.deckQueue.length || state.config.rounds),
      activeDeck,
      judge,
      isMeJudge: viewerId !== null && judgeId !== null && viewerId === judgeId,
      myPlacements,
      submittedIds,
      submittedCount: submittedIds.length,
      expectedCount: active.length,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      reveal: state.phase === 'reveal' ? state.lastReveal : null,
      leaderboard,
      podium,
    };
  },
};
