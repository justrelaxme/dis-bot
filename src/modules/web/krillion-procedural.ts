import type { KrillionAnswerEntry, KrillionPrompt, KrillionTierId } from './krillion-data.js';

export type KrillionConstraint =
  | { readonly kind: 'starts_with'; readonly letter: string }
  | { readonly kind: 'ends_with'; readonly letter: string }
  | { readonly kind: 'min_length'; readonly chars: number }
  | { readonly kind: 'max_length'; readonly chars: number }
  | { readonly kind: 'multi_word' };

export interface ConstraintCheckResult {
  readonly ok: boolean;
  readonly reason?: string;
}

type ActiveTierId = Exclude<KrillionTierId, 'miss'>;

const TIER_ORDER: readonly ActiveTierId[] = [
  'plankton',
  'too_clever',
  'schooler',
  'rare',
  'deep_cut',
  'krillion',
];

const TIER_RANK: Readonly<Record<ActiveTierId, number>> = {
  plankton: 0,
  too_clever: 1,
  schooler: 2,
  rare: 3,
  deep_cut: 4,
  krillion: 5,
};

/** Пропорциональное распределение оставшихся ответов по 6 уровням редкости (от поверхности к бездне). */
const TIER_WEIGHTS: readonly number[] = [0.1, 0.1, 0.18, 0.22, 0.2, 0.2];

const MIN_SUBSET_SIZE = 6;
const MAX_TRIVIAL_RATIO = 0.85;
const SHORT_MAX_CHARS = 5;
const LONG_MIN_CHARS = 9;

const CYRILLIC_RE = /[а-я]/;

/** Биективная ASCII-кодировка русских букв для безопасных и уникальных ID промптов. */
const CYRILLIC_LETTER_CODES: Readonly<Record<string, string>> = {
  а: 'ru_a',
  б: 'ru_b',
  в: 'ru_v',
  г: 'ru_g',
  д: 'ru_d',
  е: 'ru_e',
  ж: 'ru_zh',
  з: 'ru_z',
  и: 'ru_i',
  й: 'ru_y',
  к: 'ru_k',
  л: 'ru_l',
  м: 'ru_m',
  н: 'ru_n',
  о: 'ru_o',
  п: 'ru_p',
  р: 'ru_r',
  с: 'ru_s',
  т: 'ru_t',
  у: 'ru_u',
  ф: 'ru_f',
  х: 'ru_kh',
  ц: 'ru_ts',
  ч: 'ru_ch',
  ш: 'ru_sh',
  щ: 'ru_shch',
  ъ: 'ru_hard',
  ы: 'ru_yi',
  ь: 'ru_soft',
  э: 'ru_eh',
  ю: 'ru_yu',
  я: 'ru_ya',
};

/** Фонетическое соответствие начальных букв EN <-> RU для поддержки двуязычного ввода на `starts_with`. */
const LATIN_TO_CYRILLIC_INITIAL: Readonly<Record<string, readonly string[]>> = {
  a: ['а', 'э'],
  b: ['б'],
  c: ['к', 'с', 'ц', 'ч'],
  d: ['д'],
  e: ['е', 'э', 'и'],
  f: ['ф'],
  g: ['г', 'д'],
  h: ['х', 'г'],
  i: ['и', 'а', 'й'],
  j: ['д', 'ж', 'й', 'я'],
  k: ['к'],
  l: ['л'],
  m: ['м'],
  n: ['н'],
  o: ['о'],
  p: ['п', 'ф'],
  q: ['к'],
  r: ['р'],
  s: ['с', 'ш', 'щ'],
  t: ['т', 'ц'],
  u: ['у', 'ю', 'а'],
  v: ['в'],
  w: ['в', 'у'],
  x: ['к', 'з', 'х', 'с'],
  y: ['я', 'ю', 'й', 'е', 'и', 'ы'],
  z: ['з', 'ж'],
};

function normalizeLetter(letter: string): string {
  return letter.trim().toLowerCase().replace(/ё/g, 'е').slice(0, 1);
}

function cleanEdgeForConstraint(raw: string): string {
  return raw
    .trim()
    .replace(/^[«»"'`’‘([\s]+/, '')
    .replace(/[«»"'`’‘)\]\s!?.:;,]+$/, '')
    .toLowerCase()
    .replace(/ё/g, 'е');
}

export function extractConstraintFirstLetter(raw: string): string | null {
  const cleaned = cleanEdgeForConstraint(raw);
  const match = /^[a-zа-я]/.exec(cleaned);
  return match ? match[0] : null;
}

export function extractConstraintLastLetter(raw: string): string | null {
  const cleaned = cleanEdgeForConstraint(raw);
  const match = /[a-zа-я]$/.exec(cleaned);
  return match ? match[0] : null;
}

export function countConstraintLetters(raw: string): number {
  return raw.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я]/g, '').length;
}

export function countConstraintWords(raw: string): number {
  if (!/[a-zа-яё]/i.test(raw)) return 0;
  const cleaned = raw
    .trim()
    .replace(/[«»"'`’‘]/g, '')
    .replace(/[-–—_/\\.,:;!?()]+/g, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter((token) => /[a-zа-яё0-9]/i.test(token)).length;
}

function matchesInitialLetterCrossScript(actual: string, target: string): boolean {
  if (actual === target) return true;
  const actualIsCyr = CYRILLIC_RE.test(actual);
  const targetIsCyr = CYRILLIC_RE.test(target);
  if (actualIsCyr === targetIsCyr) return false;
  const latin = actualIsCyr ? target : actual;
  const cyr = actualIsCyr ? actual : target;
  const allowed = LATIN_TO_CYRILLIC_INITIAL[latin];
  return allowed ? allowed.includes(cyr) : false;
}

/**
 * Проверяет, удовлетворяет ли ответ заданному ограничению процедурной темы.
 * Возвращает человекочитаемую причину отказа на русском языке при нарушении.
 */
export function matchesPromptConstraint(
  answerText: string,
  constraint?: KrillionConstraint,
): ConstraintCheckResult {
  if (!constraint) return { ok: true };

  switch (constraint.kind) {
    case 'starts_with': {
      const target = normalizeLetter(constraint.letter);
      const upper = target.toUpperCase();
      const first = extractConstraintFirstLetter(answerText);
      if (!first || !matchesInitialLetterCrossScript(first, target)) {
        return { ok: false, reason: `Ответ должен начинаться на букву «${upper}»!` };
      }
      return { ok: true };
    }
    case 'ends_with': {
      const target = normalizeLetter(constraint.letter);
      const upper = target.toUpperCase();
      const last = extractConstraintLastLetter(answerText);
      if (!last || last !== target) {
        return { ok: false, reason: `Ответ должен заканчиваться на букву «${upper}»!` };
      }
      return { ok: true };
    }
    case 'min_length': {
      const len = countConstraintLetters(answerText);
      if (len < constraint.chars) {
        return { ok: false, reason: `Ответ должен быть не короче ${constraint.chars} букв!` };
      }
      return { ok: true };
    }
    case 'max_length': {
      const len = countConstraintLetters(answerText);
      if (len === 0 || len > constraint.chars) {
        return { ok: false, reason: `Ответ должен быть короче ${constraint.chars + 1} букв!` };
      }
      return { ok: true };
    }
    case 'multi_word': {
      const words = countConstraintWords(answerText);
      if (words < 2) {
        return { ok: false, reason: 'Ответ должен быть из 2+ слов!' };
      }
      return { ok: true };
    }
  }
}

function letterToCode(letter: string): string {
  const norm = normalizeLetter(letter);
  if (/^[a-z]$/.test(norm)) return norm;
  const mapped = CYRILLIC_LETTER_CODES[norm];
  if (mapped) return mapped;
  return `u${norm.charCodeAt(0).toString(16)}`;
}

function stripTrailingPunctuation(title: string): string {
  return title.replace(/[.?!\s]+$/u, '').trim();
}

/**
 * Пропорционально перекалибровывает уровни редкости (1..6) внутри отфильтрованного подмножества,
 * сохраняя исходный порядок популярности и гарантируя заполнение всех 6 уровней при N >= 6.
 */
function recalibrateSubsetTiers(subset: readonly KrillionAnswerEntry[]): KrillionAnswerEntry[] {
  const indexed = subset.map((entry, originalIndex) => ({ entry, originalIndex }));
  indexed.sort((a, b) => {
    const rankDiff = TIER_RANK[a.entry.tier] - TIER_RANK[b.entry.tier];
    return rankDiff !== 0 ? rankDiff : a.originalIndex - b.originalIndex;
  });

  const n = indexed.length;
  if (n === 0) return [];

  if (n < TIER_ORDER.length) {
    return indexed.map(({ entry }, i) => {
      const tierIdx = Math.min(TIER_ORDER.length - 1, Math.floor((i * TIER_ORDER.length) / n));
      return {
        canonical: entry.canonical,
        aliases: entry.aliases,
        tier: TIER_ORDER[tierIdx]!,
      };
    });
  }

  // Guarantee at least 1 answer per tier, distribute remaining via largest-remainder method
  const counts = [1, 1, 1, 1, 1, 1];
  const remaining = n - TIER_ORDER.length;
  if (remaining > 0) {
    const exact = TIER_WEIGHTS.map((w) => w * remaining);
    let allocated = 0;
    const remainders = exact.map((val, idx) => {
      const base = Math.floor(val);
      counts[idx] = counts[idx]! + base;
      allocated += base;
      return { idx, frac: val - base };
    });
    remainders.sort((a, b) => b.frac - a.frac || b.idx - a.idx);
    const leftover = remaining - allocated;
    for (let i = 0; i < leftover; i++) {
      const slot = remainders[i]!;
      counts[slot.idx] = counts[slot.idx]! + 1;
    }
  }

  const out: KrillionAnswerEntry[] = [];
  let cursor = 0;
  for (let t = 0; t < TIER_ORDER.length; t++) {
    const tier = TIER_ORDER[t]!;
    const take = counts[t]!;
    for (let k = 0; k < take && cursor < n; k++) {
      const item = indexed[cursor++]!.entry;
      out.push({
        canonical: item.canonical,
        aliases: item.aliases,
        tier,
      });
    }
  }
  return out;
}

function buildProceduralPrompt(
  base: KrillionPrompt,
  id: string,
  constraint: KrillionConstraint,
  titleSuffix: string,
  hintSuffix: string,
  subset: readonly KrillionAnswerEntry[],
  makeTrapNote: (tooCleverCanonical: string) => string,
): KrillionPrompt {
  const recalibrated = recalibrateSubsetTiers(subset);
  const tooClever =
    recalibrated.find((a) => a.tier === 'too_clever')?.canonical ??
    recalibrated[0]?.canonical ??
    '';
  const baseTitle = stripTrailingPunctuation(base.prompt);

  return {
    id,
    baseId: base.id,
    constraint,
    isProcedural: true,
    pack: base.pack,
    category: base.category,
    prompt: `${baseTitle} — ${titleSuffix}`,
    hint: `${base.hint} · ${hintSuffix}`,
    trapNote: tooClever ? makeTrapNote(tooClever) : base.trapNote,
    answers: recalibrated,
  };
}

/**
 * Детерминированно генерирует валидированные процедурные темы с ограничениями
 * из кураторского набора базовых тем Krillion.
 * Каждая сгенерированная тема гарантированно имеет >= 6 валидных ответов
 * со сбалансированными 6 уровнями редкости и не является тривиальной копией базы.
 */
export function generateProceduralPrompts(basePrompts: readonly KrillionPrompt[]): KrillionPrompt[] {
  const generated: KrillionPrompt[] = [];

  for (const base of basePrompts) {
    const total = base.answers.length;
    if (total < MIN_SUBSET_SIZE) continue;
    const maxNonTrivial = Math.floor(total * MAX_TRIVIAL_RATIO);

    const byStart = new Map<string, KrillionAnswerEntry[]>();
    const byEnd = new Map<string, KrillionAnswerEntry[]>();
    const shortAnswers: KrillionAnswerEntry[] = [];
    const longAnswers: KrillionAnswerEntry[] = [];
    const multiWordAnswers: KrillionAnswerEntry[] = [];

    for (const ans of base.answers) {
      const cleaned = cleanEdgeForConstraint(ans.canonical);
      const firstMatch = /^[a-zа-я]/.exec(cleaned);
      if (firstMatch) {
        const first = firstMatch[0];
        let bucket = byStart.get(first);
        if (!bucket) {
          bucket = [];
          byStart.set(first, bucket);
        }
        bucket.push(ans);
      }

      const lastMatch = /[a-zа-я]$/.exec(cleaned);
      if (lastMatch) {
        const last = lastMatch[0];
        let bucket = byEnd.get(last);
        if (!bucket) {
          bucket = [];
          byEnd.set(last, bucket);
        }
        bucket.push(ans);
      }

      const letterLen = cleaned.replace(/[^a-zа-я]/g, '').length;
      if (letterLen >= 1 && letterLen <= SHORT_MAX_CHARS) {
        shortAnswers.push(ans);
      }
      if (letterLen >= LONG_MIN_CHARS) {
        longAnswers.push(ans);
      }

      if (countConstraintWords(ans.canonical) >= 2) {
        multiWordAnswers.push(ans);
      }
    }

    // 1. starts_with challenges (sorted deterministically by letter)
    const startLetters = [...byStart.keys()].sort();
    for (const letter of startLetters) {
      const subset = byStart.get(letter)!;
      if (subset.length < MIN_SUBSET_SIZE || subset.length > maxNonTrivial) continue;
      const upper = letter.toUpperCase();
      const code = letterToCode(letter);
      generated.push(
        buildProceduralPrompt(
          base,
          `${base.id}__sw_${code}`,
          { kind: 'starts_with', letter },
          `на букву «${upper}»`,
          `Ограничение: начинается на букву «${upper}»`,
          subset,
          (top) => `«${top}» на букву «${upper}» — классическая ловушка умников!`,
        ),
      );
    }

    // 2. ends_with challenges
    const endLetters = [...byEnd.keys()].sort();
    for (const letter of endLetters) {
      const subset = byEnd.get(letter)!;
      if (subset.length < MIN_SUBSET_SIZE || subset.length > maxNonTrivial) continue;
      const upper = letter.toUpperCase();
      const code = letterToCode(letter);
      generated.push(
        buildProceduralPrompt(
          base,
          `${base.id}__ew_${code}`,
          { kind: 'ends_with', letter },
          `заканчивается на «${upper}»`,
          `Ограничение: заканчивается на букву «${upper}»`,
          subset,
          (top) => `«${top}» с окончанием на «${upper}» вспоминают чаще всего!`,
        ),
      );
    }

    // 3. max_length (короткие, <= 5 букв)
    if (shortAnswers.length >= MIN_SUBSET_SIZE && shortAnswers.length <= maxNonTrivial) {
      generated.push(
        buildProceduralPrompt(
          base,
          `${base.id}__max_${SHORT_MAX_CHARS}`,
          { kind: 'max_length', chars: SHORT_MAX_CHARS },
          `короткое (до ${SHORT_MAX_CHARS} букв)`,
          `Ограничение: не длиннее ${SHORT_MAX_CHARS} букв`,
          shortAnswers,
          (top) => `Короткое «${top}» первым приходит в голову — ищи глубже!`,
        ),
      );
    }

    // 4. min_length (длинные, >= 9 букв)
    if (longAnswers.length >= MIN_SUBSET_SIZE && longAnswers.length <= maxNonTrivial) {
      generated.push(
        buildProceduralPrompt(
          base,
          `${base.id}__min_${LONG_MIN_CHARS}`,
          { kind: 'min_length', chars: LONG_MIN_CHARS },
          `длинное (от ${LONG_MIN_CHARS} букв)`,
          `Ограничение: не короче ${LONG_MIN_CHARS} букв`,
          longAnswers,
          (top) => `Длинное «${top}» — популярный выбор среди умников!`,
        ),
      );
    }

    // 5. multi_word (из 2+ слов)
    if (multiWordAnswers.length >= MIN_SUBSET_SIZE && multiWordAnswers.length <= maxNonTrivial) {
      generated.push(
        buildProceduralPrompt(
          base,
          `${base.id}__mw`,
          { kind: 'multi_word' },
          'из 2+ слов',
          'Ограничение: название минимум из 2 слов',
          multiWordAnswers,
          (top) => `«${top}» — самый частый составной ответ в этой теме!`,
        ),
      );
    }
  }

  return generated;
}
