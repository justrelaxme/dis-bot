import {
  KRILLION_BASE_PROMPTS,
  KRILLION_BRACKETS,
  KRILLION_PROMPTS,
  KRILLION_PROMPTS_BY_ID,
  KRILLION_TIERS,
  type KrillionAnswerEntry,
  type KrillionConstraint,
  type KrillionDepthBracket,
  type KrillionPackId,
  type KrillionPrompt,
  type KrillionTierId,
} from './krillion-data.js';
import { matchesPromptConstraint } from './krillion-procedural.js';
import { verifyAnswerWithWikipedia } from './krillion-wiki.js';

export { matchesPromptConstraint, type KrillionConstraint };

export const KRILLION_EPOCH_DAY = '2026-01-01';
export const DEFAULT_ROUNDS = 7;
export const DEFAULT_SECONDS_PER_ROUND = 25;

/** Нормализация ответа для точного и нечёткого сравнения (RU + EN). */
export function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`’‘]/g, '')
    .replace(/[-–—_/\\.,:;!?()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an|остров|море|река|город|штат|сыр|фрукт|овощ|рыба|птица|созвездие)\s+/i, '')
    .trim();
}

/** Расстояние Левенштейна с ранним отсечением по maxDist. */
export function levenshtein(a: string, b: string, maxDist = 3): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb]!;
}

interface PromptIndex {
  readonly prompt: KrillionPrompt;
  readonly exactMap: Map<string, KrillionAnswerEntry>;
  readonly allKeys: { norm: string; entry: KrillionAnswerEntry }[];
  readonly totalBaseWeight: number;
}

const promptIndexCache = new Map<string, PromptIndex>();

function getPromptIndex(prompt: KrillionPrompt): PromptIndex {
  let idx = promptIndexCache.get(prompt.id);
  if (idx) return idx;
  const exactMap = new Map<string, KrillionAnswerEntry>();
  const allKeys: { norm: string; entry: KrillionAnswerEntry }[] = [];
  let totalBaseWeight = 0;
  for (const entry of prompt.answers) {
    totalBaseWeight += KRILLION_TIERS[entry.tier].baseWeight;
    const forms = [entry.canonical, ...entry.aliases];
    for (const f of forms) {
      const n = normalizeAnswer(f);
      if (!n) continue;
      if (!exactMap.has(n)) {
        exactMap.set(n, entry);
        allKeys.push({ norm: n, entry });
      }
      // Also allow matching without spaces for compound names (e.g. "ньюйорк" / "антимаг").
      const compact = n.replace(/\s+/g, '');
      if (compact.length >= 4 && compact !== n && !exactMap.has(compact)) {
        exactMap.set(compact, entry);
        allKeys.push({ norm: compact, entry });
      }
    }
  }
  idx = { prompt, exactMap, allKeys, totalBaseWeight };
  promptIndexCache.set(prompt.id, idx);
  return idx;
}

export interface EvaluatedAnswer {
  readonly matched: boolean;
  readonly fuzzyCorrected: boolean;
  readonly wikiVerified?: boolean;
  readonly wikiSummary?: string;
  readonly constraintReason?: string;
  readonly rawInput: string;
  readonly canonical: string | null;
  readonly tier: KrillionTierId;
  readonly tierLabel: string;
  readonly points: number;
  readonly depth: number;
  readonly color: string;
  readonly emoji: string;
  /** Процент игроков, которые выбрали этот ответ (смесь базовой модели и живых ответов сервера). */
  readonly rarityPct: number;
  readonly feedback: string;
  readonly popularExamples: readonly { canonical: string; pct: number; tier: KrillionTierId }[];
  readonly trenchGems: readonly { canonical: string; pct: number; tier: KrillionTierId }[];
}

/**
 * Оценивает ответ игрока на заданный промпт с учётом живых статистик сервера.
 * Если в liveCounts есть реальные голоса игроков по этому промпту, они мягко смешиваются
 * с базовыми весами, позволяя популярным ответам сервера реально всплывать выше.
 */
export function evaluateKrillionAnswer(
  promptId: string,
  rawInput: string,
  liveCounts?: ReadonlyMap<string, number>,
): EvaluatedAnswer {
  const prompt = KRILLION_PROMPTS_BY_ID.get(promptId);
  if (!prompt) {
    return buildMissResult(rawInput, null, liveCounts);
  }
  const idx = getPromptIndex(prompt);
  const norm = normalizeAnswer(rawInput);
  if (!norm) {
    return buildMissResult(rawInput, idx, liveCounts);
  }

  let matchedEntry = idx.exactMap.get(norm) ?? idx.exactMap.get(norm.replace(/\s+/g, ''));
  let fuzzyCorrected = false;
  const rawConstraintCheck = prompt.constraint
    ? matchesPromptConstraint(rawInput, prompt.constraint)
    : { ok: true };

  // On constrained prompts, only allow fuzzy typo matching if rawInput respects the constraint
  // (prevents e.g. "Омск" fuzzy-matching "Томск" on letter "Т", or "Иран" matching "Ирак" on ends_with "К").
  if (!matchedEntry && norm.length >= 4 && rawConstraintCheck.ok) {
    const allowedDist = norm.length >= 9 ? 2 : 1;
    let bestDist = allowedDist + 1;
    let bestEntry: KrillionAnswerEntry | undefined;
    for (const candidate of idx.allKeys) {
      if (candidate.norm.length < 4) continue;
      // Don't cross-match completely different lengths
      if (Math.abs(candidate.norm.length - norm.length) > allowedDist) continue;
      const d = levenshtein(norm, candidate.norm, bestDist - 1);
      if (d < bestDist) {
        bestDist = d;
        bestEntry = candidate.entry;
        if (d === 1 && norm.length < 9) break;
      }
    }
    if (bestEntry && bestDist <= allowedDist) {
      matchedEntry = bestEntry;
      fuzzyCorrected = true;
    }
  }

  if (!matchedEntry) {
    return buildMissResult(
      rawInput,
      idx,
      liveCounts,
      rawConstraintCheck.ok ? undefined : rawConstraintCheck.reason,
    );
  }

  if (prompt.constraint) {
    const canonConstraintCheck = matchesPromptConstraint(matchedEntry.canonical, prompt.constraint);
    if (!canonConstraintCheck.ok) {
      return buildMissResult(rawInput, idx, liveCounts, canonConstraintCheck.reason);
    }
  }

  // Compute hybrid rarity % blending baseline + real server counts
  let liveTotal = 0;
  if (liveCounts) {
    for (const c of liveCounts.values()) liveTotal += c;
  }
  const canonKey = normalizeAnswer(matchedEntry.canonical);
  const liveHits = liveCounts?.get(canonKey) ?? 0;

  // Weight each real server hit strongly enough to feel alive, without breaking day-1 calibration
  const LIVE_VOTE_POWER = 14;
  const totalPool = idx.totalBaseWeight + liveTotal * LIVE_VOTE_POWER;
  const entryBase = KRILLION_TIERS[matchedEntry.tier].baseWeight;
  const entryWeight = entryBase + liveHits * LIVE_VOTE_POWER;
  const rawPct = totalPool > 0 ? (entryWeight / totalPool) * 100 : 1;
  const rarityPct = Math.max(0.1, Math.min(68, Math.round(rawPct * 10) / 10));

  // If server players spam a once-rare answer repeatedly (>= 4 hits and > 18% of live votes), bump toward too_clever!
  let effectiveTier: Exclude<KrillionTierId, 'miss'> = matchedEntry.tier;
  let serverTrapTriggered = false;
  if (liveTotal >= 6 && liveHits >= 3 && liveHits / liveTotal >= 0.28) {
    if (effectiveTier === 'krillion' || effectiveTier === 'deep_cut' || effectiveTier === 'rare') {
      effectiveTier = 'too_clever';
      serverTrapTriggered = true;
    }
  }

  const tierSpec = KRILLION_TIERS[effectiveTier];
  const feedback = serverTrapTriggered
    ? `Серверная ловушка! ${Math.round((liveHits / liveTotal) * 100)}% игроков сервера тоже написали «${matchedEntry.canonical}»!`
    : effectiveTier === 'too_clever'
      ? prompt.trapNote
      : tierSpec.tagline;

  const { popularExamples, trenchGems } = buildPromptSpotlight(idx, liveCounts, matchedEntry.canonical);

  return {
    matched: true,
    fuzzyCorrected,
    rawInput,
    canonical: matchedEntry.canonical,
    tier: effectiveTier,
    tierLabel: tierSpec.label,
    points: tierSpec.points,
    depth: tierSpec.depth,
    color: tierSpec.color,
    emoji: tierSpec.emoji,
    rarityPct,
    feedback,
    popularExamples,
    trenchGems,
  };
}

/**
 * Умная асинхронная проверка ответа:
 * сначала мгновенно ищет в кураторской базе (с защитой от опечаток),
 * и только при промахе обращается к живому верификатору Википедии.
 */
export async function evaluateKrillionAnswerSmart(
  promptId: string,
  rawInput: string,
  liveCounts?: ReadonlyMap<string, number>,
): Promise<EvaluatedAnswer> {
  const local = evaluateKrillionAnswer(promptId, rawInput, liveCounts);
  if (local.matched || !rawInput.trim() || local.constraintReason) return local;

  const prompt = KRILLION_PROMPTS_BY_ID.get(promptId);
  if (!prompt) return local;

  if (prompt.constraint) {
    const rawCheck = matchesPromptConstraint(rawInput, prompt.constraint);
    if (!rawCheck.ok) {
      return buildMissResult(rawInput, getPromptIndex(prompt), liveCounts, rawCheck.reason);
    }
  }

  const wiki = await verifyAnswerWithWikipedia(promptId, rawInput);
  if (!wiki || !wiki.verified) return local;

  const idx = getPromptIndex(prompt);
  if (prompt.constraint) {
    const wikiCheck = matchesPromptConstraint(wiki.canonical, prompt.constraint);
    if (!wikiCheck.ok) {
      return buildMissResult(rawInput, idx, liveCounts, wikiCheck.reason);
    }
  }
  let liveTotal = 0;
  if (liveCounts) {
    for (const c of liveCounts.values()) liveTotal += c;
  }
  const canonKey = normalizeAnswer(wiki.canonical);
  const liveHits = liveCounts?.get(canonKey) ?? 0;

  const LIVE_VOTE_POWER = 14;
  const totalPool = idx.totalBaseWeight + liveTotal * LIVE_VOTE_POWER;
  const entryBase = KRILLION_TIERS[wiki.tier].baseWeight;
  const entryWeight = entryBase + liveHits * LIVE_VOTE_POWER;
  const rawPct = totalPool > 0 ? (entryWeight / totalPool) * 100 : 0.2;
  const rarityPct = Math.max(0.1, Math.min(68, Math.round(rawPct * 10) / 10));

  let effectiveTier: Exclude<KrillionTierId, 'miss'> = wiki.tier;
  let serverTrapTriggered = false;
  if (liveTotal >= 6 && liveHits >= 3 && liveHits / liveTotal >= 0.28) {
    effectiveTier = 'too_clever';
    serverTrapTriggered = true;
  }

  const tierSpec = KRILLION_TIERS[effectiveTier];
  const feedback = serverTrapTriggered
    ? `Серверная ловушка! ${Math.round((liveHits / liveTotal) * 100)}% игроков сервера тоже написали «${wiki.canonical}»!`
    : wiki.summary
      ? `🧠 Подтверждено Википедией! ${wiki.summary}`
      : '🧠 Подтверждено Википедией — ультраредкое знание с самого дна!';

  const { popularExamples, trenchGems } = buildPromptSpotlight(idx, liveCounts, wiki.canonical);

  return {
    matched: true,
    fuzzyCorrected: false,
    wikiVerified: true,
    ...(wiki.summary ? { wikiSummary: wiki.summary } : {}),
    rawInput,
    canonical: wiki.canonical,
    tier: effectiveTier,
    tierLabel: tierSpec.label,
    points: tierSpec.points,
    depth: tierSpec.depth,
    color: tierSpec.color,
    emoji: tierSpec.emoji,
    rarityPct,
    feedback,
    popularExamples,
    trenchGems,
  };
}

function buildMissResult(
  rawInput: string,
  idx: PromptIndex | null,
  liveCounts?: ReadonlyMap<string, number>,
  constraintReason?: string,
): EvaluatedAnswer {
  const miss = KRILLION_TIERS.miss;
  const trimmed = rawInput.trim();
  const spotlight = idx ? buildPromptSpotlight(idx, liveCounts, null) : { popularExamples: [], trenchGems: [] };
  const feedback = constraintReason
    ? constraintReason
    : trimmed
      ? `«${trimmed}» не найдено в базе этой темы — 0 м.`
      : 'Время вышло — пузыри ушли вверх, 0 м.';
  return {
    matched: false,
    fuzzyCorrected: false,
    ...(constraintReason ? { constraintReason } : {}),
    rawInput,
    canonical: null,
    tier: 'miss',
    tierLabel: miss.label,
    points: 0,
    depth: 0,
    color: miss.color,
    emoji: miss.emoji,
    rarityPct: 0,
    feedback,
    ...spotlight,
  };
}

function buildPromptSpotlight(
  idx: PromptIndex,
  liveCounts: ReadonlyMap<string, number> | undefined,
  excludeCanonical: string | null,
): {
  popularExamples: { canonical: string; pct: number; tier: KrillionTierId }[];
  trenchGems: { canonical: string; pct: number; tier: KrillionTierId }[];
} {
  let liveTotal = 0;
  if (liveCounts) {
    for (const c of liveCounts.values()) liveTotal += c;
  }
  const LIVE_VOTE_POWER = 14;
  const totalPool = Math.max(1, idx.totalBaseWeight + liveTotal * LIVE_VOTE_POWER);

  const ranked = idx.prompt.answers.map((a) => {
    const k = normalizeAnswer(a.canonical);
    const w = KRILLION_TIERS[a.tier].baseWeight + (liveCounts?.get(k) ?? 0) * LIVE_VOTE_POWER;
    const pct = Math.max(0.1, Math.round((w / totalPool) * 1000) / 10);
    return { canonical: a.canonical, pct, tier: a.tier, weight: w };
  });

  const popularExamples = ranked
    .filter((r) => r.tier === 'plankton' || r.tier === 'too_clever')
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4)
    .map(({ canonical, pct, tier }) => ({ canonical, pct, tier }));

  const gemsPool = ranked.filter(
    (r) => (r.tier === 'krillion' || r.tier === 'deep_cut') && r.canonical !== excludeCanonical,
  );
  // Deterministic pick of 3 trench gems based on prompt id + current day
  const seed = hashString(`${idx.prompt.id}:${moscowDayKey()}`);
  const picked = seededShuffle(gemsPool, seed).slice(0, 3);
  const trenchGems = picked.map(({ canonical, pct, tier }) => ({ canonical, pct, tier }));

  return { popularExamples, trenchGems };
}

/** Возвращает текущую дату `YYYY-MM-DD` по Москве (UTC+3), чтобы ежедневный заныр обновлялся в 00:00 МСК. */
export function moscowDayKey(now: Date = new Date()): string {
  const msk = new Date(now.getTime() + 3 * 3_600_000);
  const y = msk.getUTCFullYear();
  const m = String(msk.getUTCMonth() + 1).padStart(2, '0');
  const d = String(msk.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Номер ежедневного заныра #N от эпохи KRILLION_EPOCH_DAY. */
export function diveNumberForDay(dayKey: string): number {
  const start = Date.parse(`${KRILLION_EPOCH_DAY}T00:00:00Z`);
  const cur = Date.parse(`${dayKey}T00:00:00Z`);
  if (!Number.isFinite(cur)) return 1;
  return Math.max(1, Math.floor((cur - start) / 86_400_000) + 1);
}

/** Секунд до следующего ежедневного заныра (00:00 МСК). */
export function secondsUntilNextDaily(now: Date = new Date()): number {
  const mskMs = now.getTime() + 3 * 3_600_000;
  const dayMs = 86_400_000;
  const rem = dayMs - (mskMs % dayMs);
  return Math.max(1, Math.ceil(rem / 1000));
}

/** FNV-1a 32-bit хеш для детерминированного выбора вопросов. */
export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Mulberry32 PRNG. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  const rng = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export interface PublicPromptView {
  readonly id: string;
  readonly pack: Exclude<KrillionPackId, 'mix'>;
  readonly category: string;
  readonly prompt: string;
  readonly hint: string;
  readonly answerCount: number;
  readonly constraint?: KrillionConstraint;
  readonly isProcedural?: boolean;
}

export function toPublicPrompt(p: KrillionPrompt): PublicPromptView {
  return {
    id: p.id,
    pack: p.pack,
    category: p.category,
    prompt: p.prompt,
    hint: p.hint,
    answerCount: p.answers.length,
    ...(p.constraint ? { constraint: p.constraint } : {}),
    ...(p.isProcedural ? { isProcedural: true } : {}),
  };
}

/** Индекс процедурных промптов по ID базовой темы (для честной и мгновенной выборки без повторов базы). */
const PROCEDURAL_BY_BASE_ID: ReadonlyMap<string, readonly KrillionPrompt[]> = (() => {
  const map = new Map<string, KrillionPrompt[]>();
  for (const p of KRILLION_PROMPTS) {
    if (!p.isProcedural || !p.baseId) continue;
    let list = map.get(p.baseId);
    if (!list) {
      list = [];
      map.set(p.baseId, list);
    }
    list.push(p);
  }
  return map;
})();

const THEMATIC_PACKS: readonly Exclude<KrillionPackId, 'mix'>[] = ['classic', 'science', 'culture', 'gamer'];

function pickBalancedFromPool(
  pool: readonly KrillionPrompt[],
  pack: KrillionPackId,
  needed: number,
  seedNum: number,
): KrillionPrompt[] {
  if (needed <= 0 || pool.length === 0) return [];
  if (pack !== 'mix') {
    const filtered = pool.filter((p) => p.pack === pack);
    return seededShuffle(filtered, seedNum).slice(0, needed);
  }

  const unsignedSeed = seedNum >>> 0;
  const perBucket = THEMATIC_PACKS.map((b, i) =>
    seededShuffle(
      pool.filter((p) => p.pack === b),
      (unsignedSeed ^ ((i + 1) * 0x45d9f3b)) >>> 0,
    ),
  );
  const picked: KrillionPrompt[] = [];
  const cursors = [0, 0, 0, 0];
  let step = unsignedSeed % THEMATIC_PACKS.length;
  let guard = 0;
  while (picked.length < needed && guard < 120) {
    guard++;
    const bIdx = step % THEMATIC_PACKS.length;
    step++;
    const list = perBucket[bIdx]!;
    const cur = cursors[bIdx]!;
    if (cur < list.length) {
      picked.push(list[cur]!);
      cursors[bIdx] = cur + 1;
    }
  }
  return picked;
}

/**
 * Выбирает детерминированный набор из N неповторяющихся промптов для пака и сида.
 * Смешивает классические базовые темы и процедурные темы с ограничениями (4 базовых + 3 процедурных в 7-раундовом заныре,
 * пропорционально для других длин), не повторяя одну и ту же базовую тему в рамках одного заныра.
 */
export function selectPromptsForRun(options: {
  pack: KrillionPackId;
  seed: string;
  count?: number;
}): KrillionPrompt[] {
  const count = Math.max(3, Math.min(12, options.count ?? DEFAULT_ROUNDS));
  const seedNum = hashString(`${options.pack}:${options.seed}`);

  const proceduralTarget = Math.max(1, Math.round((count * 3) / 7));
  const baseTarget = Math.max(1, count - proceduralTarget);

  const basePicked = pickBalancedFromPool(KRILLION_BASE_PROMPTS, options.pack, baseTarget, seedNum);
  const usedBaseIds = new Set<string>(basePicked.map((p) => p.id));

  // Choose distinct unused base topics that have procedural variants, balanced by pack
  const eligibleBasesForProcedural = KRILLION_BASE_PROMPTS.filter(
    (b) => !usedBaseIds.has(b.id) && (PROCEDURAL_BY_BASE_ID.get(b.id)?.length ?? 0) > 0,
  );
  const chosenProcBases = pickBalancedFromPool(
    eligibleBasesForProcedural,
    options.pack,
    proceduralTarget,
    (seedNum ^ 0x85ebca6b) >>> 0,
  );

  const proceduralPicked: KrillionPrompt[] = [];
  const usedKinds = new Set<string>();
  for (const base of chosenProcBases) {
    const variants = PROCEDURAL_BY_BASE_ID.get(base.id);
    if (!variants || variants.length === 0) continue;
    const shuffledVariants = seededShuffle(variants, (seedNum ^ hashString(base.id)) >>> 0);
    const preferred =
      shuffledVariants.find((v) => v.constraint && !usedKinds.has(v.constraint.kind)) ??
      shuffledVariants[0]!;
    if (preferred.constraint) usedKinds.add(preferred.constraint.kind);
    usedBaseIds.add(base.id);
    proceduralPicked.push(preferred);
  }

  const picked: KrillionPrompt[] = [...basePicked, ...proceduralPicked];

  // Pad if pack had fewer distinct topics than requested count
  if (picked.length < count) {
    const usedIds = new Set(picked.map((p) => p.id));
    const restBase = seededShuffle(
      KRILLION_BASE_PROMPTS.filter((p) => !usedIds.has(p.id)),
      seedNum ^ 0x9e3779b9,
    );
    for (const p of restBase) {
      if (picked.length >= count) break;
      picked.push(p);
      usedIds.add(p.id);
    }
    if (picked.length < count) {
      const restAll = seededShuffle(
        KRILLION_PROMPTS.filter((p) => !usedIds.has(p.id)),
        seedNum ^ 0xc2b2ae35,
      );
      for (const p of restAll) {
        if (picked.length >= count) break;
        picked.push(p);
        usedIds.add(p.id);
      }
    }
  }

  return seededShuffle(picked.slice(0, count), seedNum ^ 0x27d4eb2d);
}

/** Возвращает детерминированный микс тем ежедневного заныра (4 классических + 3 процедурных на 7 раундов). */
export function getDailyPrompts(dayKey: string = moscowDayKey(), count: number = DEFAULT_ROUNDS): KrillionPrompt[] {
  return selectPromptsForRun({ pack: 'mix', seed: `daily:${dayKey}`, count });
}

/** Итоговое океанское звание по набранным очкам и числу раундов. */
export function bracketForScore(totalPoints: number, rounds: number = DEFAULT_ROUNDS): KrillionDepthBracket {
  const maxPoints = Math.max(100, rounds * 100);
  const ratio = Math.max(0, totalPoints) / maxPoints;
  for (const b of KRILLION_BRACKETS) {
    if (ratio >= b.minRatio) return b;
  }
  return KRILLION_BRACKETS[KRILLION_BRACKETS.length - 1]!;
}

/**
 * Разрешение столкновений в мультиплеерном раунде:
 * если двое и больше игроков дали один и тот же канонический ответ и правило collisionPenalty активно,
 * оба получают половину глубины и пометку «⚡ СТОЛКНОВЕНИЕ!».
 */
export interface MultiplayerRoundSubmission {
  readonly playerId: string;
  readonly playerName: string;
  readonly rawInput: string;
  readonly submittedAtMs: number;
  readonly preEvaluated?: EvaluatedAnswer | undefined;
}

export interface MultiplayerResolvedPick extends EvaluatedAnswer {
  readonly playerId: string;
  readonly playerName: string;
  readonly collidedWith: readonly string[];
  readonly finalPoints: number;
  readonly finalDepth: number;
}

export function resolveMultiplayerRound(
  promptId: string,
  submissions: readonly MultiplayerRoundSubmission[],
  options: {
    collisionPenalty: boolean;
    liveCounts?: ReadonlyMap<string, number>;
  },
): MultiplayerResolvedPick[] {
  const evaluated = submissions.map((s) => ({
    sub: s,
    ev: s.preEvaluated ?? evaluateKrillionAnswer(promptId, s.rawInput, options.liveCounts),
  }));

  // Group matched players by canonical answer
  const canonGroups = new Map<string, { playerId: string; playerName: string }[]>();
  for (const item of evaluated) {
    if (!item.ev.matched || !item.ev.canonical) continue;
    const key = normalizeAnswer(item.ev.canonical);
    let list = canonGroups.get(key);
    if (!list) {
      list = [];
      canonGroups.set(key, list);
    }
    list.push({ playerId: item.sub.playerId, playerName: item.sub.playerName });
  }

  return evaluated.map(({ sub, ev }) => {
    const key = ev.matched && ev.canonical ? normalizeAnswer(ev.canonical) : '';
    const group = key ? (canonGroups.get(key) ?? []) : [];
    const others = group.filter((g) => g.playerId !== sub.playerId).map((g) => g.playerName);
    const hasCollision = options.collisionPenalty && others.length > 0;
    const finalPoints = hasCollision ? Math.floor(ev.points / 2) : ev.points;
    const finalDepth = finalPoints * 10;
    const feedback = hasCollision
      ? `⚡ СТОЛКНОВЕНИЕ с ${others.join(', ')}! Одинаковый ответ — глубина пополам (${finalDepth}м).`
      : ev.feedback;
    return {
      ...ev,
      feedback,
      playerId: sub.playerId,
      playerName: sub.playerName,
      collidedWith: hasCollision ? others : [],
      finalPoints,
      finalDepth,
    };
  });
}

/** Текстовый спойлер-фри отчёт для вставки в Discord. */
export function buildDiscordShareText(options: {
  title: string;
  totalDepth: number;
  maxDepth: number;
  bracketTitle: string;
  tiers: readonly KrillionTierId[];
  url?: string;
}): string {
  const bar = options.tiers.map((t) => KRILLION_TIERS[t].emoji).join('');
  const lines = [
    `🦐 ${options.title}`,
    `🌊 ${options.totalDepth.toLocaleString('ru-RU')} м / ${options.maxDepth.toLocaleString('ru-RU')} м · ${options.bracketTitle}`,
    bar,
  ];
  if (options.url) lines.push(`⚔ Побей мой рекорд: ${options.url}`);
  return lines.join('\n');
}
