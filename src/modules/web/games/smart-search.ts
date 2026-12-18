/**
 * Универсальный движок умного поиска без API-ключей и VPN:
 * 1. Авто-исправление раскладки клавиатуры (EN QWERTY <-> RU ЙЦУКЕН) с лингвистической оценкой.
 * 2. Де-литинг (`madk1d` -> `madkid`, `Toxi$` -> `toxis`, `МакSим` -> `максим`, `К1Ш` -> `киш`).
 * 3. Двусторонняя фонетическая транслитерация RU <-> Latin + свёртка повторов (`oxxxymiron` -> `oxymiron`).
 * 4. Сравнение цензурированных звёздочками заголовков (`так по***` <-> `так похуй`).
 * 5. Живой перевод запросов через Google Translate GTX (кэш LRU, таймаут 2.2с).
 * 6. Резолвер артистов и каталогов треков через Yandex Music API (с очередью анти-429 и кэшем LRU).
 * 7. Поиск реальных 30с MP3-превью и HD-обложек через Deezer API (без VPN, работает из РФ).
 * 8. Резервный извлекатель написания артиста с Rutube API при недоступности Яндекса.
 */

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// ═══════════════════════════════════════════════════════════════════════════
// 1. KEYBOARD LAYOUT CONVERTER (QWERTY <-> ЙЦУКЕН)
// ═══════════════════════════════════════════════════════════════════════════

const EN_TO_RU_MAP: Readonly<Record<string, string>> = {
  q: 'й', w: 'ц', e: 'у', r: 'к', t: 'е', y: 'н', u: 'г', i: 'ш', o: 'щ', p: 'з', '[': 'х', ']': 'ъ',
  a: 'ф', s: 'ы', d: 'в', f: 'а', g: 'п', h: 'р', j: 'о', k: 'л', l: 'д', ';': 'ж', "'": 'э',
  z: 'я', x: 'ч', c: 'с', v: 'м', b: 'и', n: 'т', m: 'ь', ',': 'б', '.': 'ю', '`': 'ё',
  Q: 'Й', W: 'Ц', E: 'У', R: 'К', T: 'Е', Y: 'Н', U: 'Г', I: 'Ш', O: 'Щ', P: 'З', '{': 'Х', '}': 'Ъ',
  A: 'Ф', S: 'Ы', D: 'В', F: 'А', G: 'П', H: 'Р', J: 'О', K: 'Л', L: 'Д', ':': 'Ж', '"': 'Э',
  Z: 'Я', X: 'Ч', C: 'С', V: 'М', B: 'И', N: 'Т', M: 'Ь', '<': 'Б', '>': 'Ю', '~': 'Ё',
};

const RU_TO_EN_MAP: Readonly<Record<string, string>> = {
  й: 'q', ц: 'w', у: 'e', к: 'r', е: 't', н: 'y', г: 'u', ш: 'i', щ: 'o', з: 'p', х: '[', ъ: ']',
  ф: 'a', ы: 's', в: 'd', а: 'f', п: 'g', р: 'h', о: 'j', л: 'k', д: 'l', ж: ';', э: "'",
  я: 'z', ч: 'x', с: 'c', м: 'v', и: 'b', т: 'n', ь: 'm', б: ',', ю: '.', ё: '`',
  Й: 'Q', Ц: 'W', У: 'E', К: 'R', Е: 'T', Н: 'Y', Г: 'U', Ш: 'I', Щ: 'O', З: 'P', Х: '{', Ъ: '}',
  Ф: 'A', Ы: 'S', В: 'D', А: 'F', П: 'G', Р: 'H', О: 'J', Л: 'K', Д: 'L', Ж: ':', Э: '"',
  Я: 'Z', Ч: 'X', С: 'C', М: 'V', И: 'B', Т: 'N', Ь: 'M', Б: '<', Ю: '>', Ё: '~',
};

const RU_VOWEL_RE = /[аеёиоуыэюя]/i;
const EN_STRICT_VOWEL_RE = /[aeiou]/i;
const EN_VOWEL_RE = /[aeiouy]/i;

const BAD_RU_BIGRAMS_RE =
  /(?:чщ|шщ|цщ|жщ|гщ|фв|влш|тф|дш|зф|йу|йа|йы|йэ|ъ[^еёюя]|^[ьъы]|[\s][ьъы])/i;

const GOOD_RU_ENDINGS_RE = /(?:ие|ов|ев|ин|им|ой|ей|ий|ая|яя|ое|ее|ка|ки|ко|ст|пр|не|на|ра|ро|то|но|ан|ен|ор|ер|ол|ма|ме|ми)/i;

const BAD_EN_BIGRAMS_RE =
  /(?:jq|qj|jx|xj|vf|bj|rj|jh|hj|zb|zf|kj|lj|ghb|dtl|btv|rjh|rb[a-z]|yt[bcdfghjklmnpqrstvwxz]|fy[bcdfghjklmnpqrstvwxz])/i;

const LAYOUT_PUNCT_ATTACHED_LATIN_RE = /(?:[a-z][[\]{};:'",.<>`~]|[[\]{};:'",.<>`~][a-z])/i;
const LAYOUT_PUNCT_IN_WORD_RE = /[[\]{};:'",.<>`~]/;

function convertChars(input: string, table: Readonly<Record<string, string>>): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    out += table[ch] ?? ch;
  }
  return out;
}

function scoreLayoutPlausibility(text: string, script: 'ru' | 'en'): number {
  const words = text
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^\d+$/.test(w));

  if (words.length === 0) return -10;

  let score = 0;
  for (const word of words) {
    if (script === 'ru') {
      const letters = word.replace(/[^а-яё]/g, '');
      if (letters.length === 0) {
        score -= 2;
        continue;
      }
      if (/^[ьъы]/.test(letters)) score -= 6;
      if (BAD_RU_BIGRAMS_RE.test(letters)) score -= 4;
      if (/[бвгджзйклмнпрстфхцчшщ]{4,}/.test(letters)) score -= 3;
      if (/(.)\1{2,}/.test(letters)) score -= 3;

      let vowels = 0;
      for (let i = 0; i < letters.length; i++) {
        if (RU_VOWEL_RE.test(letters[i]!)) vowels++;
      }
      if (letters.length >= 3 && vowels === 0) {
        score -= 5;
      } else if (letters.length >= 2 && vowels >= 1) {
        const ratio = vowels / letters.length;
        if (ratio >= 0.22 && ratio <= 0.75) score += 3;
        else score += 1;
      } else if (letters.length === 1 && RU_VOWEL_RE.test(letters)) {
        score += 1;
      }
      if (letters.length >= 3 && GOOD_RU_ENDINGS_RE.test(letters)) {
        score += 1;
      }
    } else {
      if (LAYOUT_PUNCT_IN_WORD_RE.test(word)) {
        score -= 8;
        continue;
      }
      const letters = word.replace(/[^a-z]/g, '');
      if (letters.length === 0) {
        score -= 2;
        continue;
      }
      if (BAD_EN_BIGRAMS_RE.test(letters)) score -= 4;
      if (/[bcdfghjklmnpqrstvwxz]{4,}/.test(letters)) score -= 3;
      if (/(.)\1{2,}/.test(letters)) score -= 2;

      let strictVowels = 0;
      let anyVowels = 0;
      for (let i = 0; i < letters.length; i++) {
        const ch = letters[i]!;
        if (EN_STRICT_VOWEL_RE.test(ch)) strictVowels++;
        if (EN_VOWEL_RE.test(ch)) anyVowels++;
      }

      if (letters.length >= 3 && anyVowels === 0) {
        score -= 5;
      } else if (letters.length >= 4 && strictVowels === 0) {
        score -= 3;
      } else if (letters.length >= 2 && strictVowels >= 1) {
        const ratio = anyVowels / letters.length;
        if (ratio >= 0.22 && ratio <= 0.72) score += 3;
        else score += 1;
      } else if (letters.length === 1 && EN_VOWEL_RE.test(letters)) {
        score += 1;
      }
    }
  }
  return score;
}

/**
 * Конвертирует ввод в ошибочной раскладке клавиатуры (EN QWERTY <-> RU ЙЦУКЕН):
 * `ьфвлшв` -> `madkid`, `vfhbj` -> `марио`, `rfhfjrt` -> `караоке`, `b;` -> `иж`, `fybvt` -> `аниме`.
 * Возвращает `null`, если строка уже выглядит естественной на исходной раскладке или смешана.
 */
export function flipKeyboardLayout(raw: string): string | null {
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (trimmed.length < 2) return null;

  const latCount = (trimmed.match(/[a-z]/gi) ?? []).length;
  const cyrCount = (trimmed.match(/[а-яё]/gi) ?? []).length;

  // Do not corrupt legitimately mixed-script queries (e.g. "madk1d династия")
  if (latCount >= 2 && cyrCount >= 2) return null;

  // Case A: Latin -> Cyrillic
  if (latCount >= 1 && cyrCount === 0) {
    const converted = convertChars(trimmed, EN_TO_RU_MAP);
    if (converted === trimmed || !/[а-яё]/i.test(converted)) return null;

    // Strong signal: punctuation keys like `;`, `[`, `]`, `'`, `,`, `.` attached to Latin letters (e.g. `b;` -> `иж`, `z[nf` -> `яхта`)
    if (LAYOUT_PUNCT_ATTACHED_LATIN_RE.test(trimmed)) {
      const onlyCyrLetters = converted.replace(/[^а-яё\s-]/gi, '').trim();
      if (
        onlyCyrLetters.length === converted.replace(/\d/g, '').trim().length &&
        RU_VOWEL_RE.test(converted) &&
        !/^[ьъ]/.test(converted.toLowerCase())
      ) {
        return converted;
      }
    }

    const origScore = scoreLayoutPlausibility(trimmed, 'en');
    const flipScore = scoreLayoutPlausibility(converted, 'ru');
    if (flipScore > origScore + 1 && flipScore >= 0) {
      return converted;
    }
    return null;
  }

  // Case B: Cyrillic -> Latin
  if (cyrCount >= 1 && latCount === 0) {
    const converted = convertChars(trimmed, RU_TO_EN_MAP);
    if (converted === trimmed || !/[a-z]/i.test(converted)) return null;

    // Never accept RU->EN conversion that injects punctuation inside words (e.g. `ж`->`;`, `б`->`,`, `э`->`'`)
    const words = converted.split(/\s+/).filter(Boolean);
    if (words.some((w) => LAYOUT_PUNCT_IN_WORD_RE.test(w))) {
      return null;
    }

    const origScore = scoreLayoutPlausibility(trimmed, 'ru');
    const flipScore = scoreLayoutPlausibility(converted, 'en');
    if (flipScore > origScore + 1 && flipScore >= 0) {
      return converted;
    }
    return null;
  }

  return null;
}

/** Возвращает `true`, если строка с высокой вероятностью набрана в неверной раскладке клавиатуры. */
export function looksLikeWrongLayout(raw: string): boolean {
  return flipKeyboardLayout(raw) !== null;
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. DE-LEET, MIXED LOOKALIKES, CENSOR STARS & TRANSLITERATION
// ═══════════════════════════════════════════════════════════════════════════

const LATIN_LEET_MAP: Readonly<Record<string, string>> = {
  '1': 'i',
  '!': 'i',
  '3': 'e',
  '0': 'o',
  '4': 'a',
  '@': 'a',
  '$': 's',
  '5': 's',
  '7': 't',
  '8': 'b',
};

const MIXED_LATIN_TO_CYR: Readonly<Record<string, string>> = {
  a: 'а', A: 'А',
  b: 'в', B: 'В',
  c: 'с', C: 'С',
  e: 'е', E: 'Е',
  h: 'н', H: 'Н',
  k: 'к', K: 'К',
  m: 'м', M: 'М',
  o: 'о', O: 'О',
  p: 'р', P: 'Р',
  s: 'с', S: 'С',
  t: 'т', T: 'Т',
  x: 'х', X: 'Х',
  y: 'у', Y: 'У',
  '1': 'и',
  '!': 'и',
  '0': 'о',
  '3': 'з',
  '4': 'ч',
  '6': 'б',
  '$': 'с',
  '@': 'а',
};

function deLeetToken(token: string): string {
  const hasCyr = /[а-яё]/i.test(token);
  const hasLat = /[a-z]/i.test(token);

  // Mixed Cyrillic + Latin/leet (e.g. "МакSим" -> "Максим", "К1Ш" -> "КиШ", "К1но" -> "Кино")
  if (hasCyr) {
    let out = '';
    for (let i = 0; i < token.length; i++) {
      const ch = token[i]!;
      const prev = token[i - 1] ?? '';
      const next = token[i + 1] ?? '';
      // Keep multi-digit numbers intact inside Cyrillic words
      if (/\d/.test(ch) && (/\d/.test(prev) || /\d/.test(next))) {
        out += ch;
        continue;
      }
      out += MIXED_LATIN_TO_CYR[ch] ?? ch;
    }
    return out;
  }

  // Stylized Latin leet-speak (e.g. "madk1d" -> "madkid", "Toxi$" -> "Toxis", "k!d" -> "kid")
  if (hasLat) {
    const latLetterCount = (token.match(/[a-z]/gi) ?? []).length;
    if (latLetterCount < 2) return token;

    let out = '';
    for (let i = 0; i < token.length; i++) {
      const ch = token[i]!;
      const mapped = LATIN_LEET_MAP[ch];
      if (!mapped) {
        out += ch;
        continue;
      }
      const prev = token[i - 1] ?? '';
      const next = token[i + 1] ?? '';
      const isDigit = /\d/.test(ch);

      // Preserve multi-digit numbers (e.g. "2000s", "blink182", "m83")
      if (isDigit && (/\d/.test(prev) || /\d/.test(next))) {
        out += ch;
        continue;
      }

      // Substitute leet char only when adjacent to a Latin letter (or another substituted leet char)
      const prevIsLetter = /[a-z]/i.test(prev) || Boolean(LATIN_LEET_MAP[prev] && !/\d/.test(prev));
      const nextIsLetter = /[a-z]/i.test(next) || Boolean(LATIN_LEET_MAP[next] && !/\d/.test(next));
      if (prevIsLetter || nextIsLetter) {
        out += mapped;
      } else {
        out += ch;
      }
    }
    return out;
  }

  return token;
}

/**
 * Нормализует leet-speak и смешанные символы (`madk1d` -> `madkid`, `Toxi$` -> `Toxis`, `МакSим` -> `Максим`, `К1Ш` -> `КиШ`),
 * сохраняя обычные числа (`52`, `2024`, `8 миля`, `9mice`) нетронутыми.
 */
export function deLeet(raw: string): string {
  if (!raw) return '';
  return raw.replace(/[^\s\-–—/(),]+/g, (tok) => deLeetToken(tok));
}

/** Сворачивает повторяющиеся буквы для фонетического матчинга (`oxxxymiron` -> `oxymiron`). */
export function collapseRepeatedChars(raw: string): string {
  return raw.replace(/([\p{L}])\1+/gu, '$1');
}

/** Очищает цензурированные звёздочками фрагменты (`так по***` -> `так по`) для поисковых запросов. */
export function stripCensorStars(raw: string): string {
  return raw
    .replace(/\*+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Проверяет совпадение строк с учётом цензуры звёздочками (`так по***` <-> `так похуй`, `f**k` <-> `fuck`).
 */
export function matchesCensoredText(a: string, b: string): boolean {
  const norm = (s: string): string =>
    deLeet(s)
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[^\p{L}\p{N}*\s]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  const aHasStar = na.includes('*');
  const bHasStar = nb.includes('*');
  if (!aHasStar && !bHasStar) return na === nb;
  if (aHasStar && bHasStar) return stripCensorStars(na) === stripCensorStars(nb);

  const patternSrc = aHasStar ? na : nb;
  const target = aHasStar ? nb : na;

  // Require at least 2 real alphanumeric characters so "***" alone cannot match everything
  const nonStarCount = patternSrc.replace(/[^a-zа-я0-9]/gi, '').length;
  if (nonStarCount < 2) return false;

  const regexStr = patternSrc
    .split(/(\*+)/)
    .map((part) => {
      if (!part) return '';
      if (/^\*+$/.test(part)) {
        const len = part.length;
        const minLen = len >= 2 ? Math.max(1, len - 1) : 1;
        const maxLen = len >= 2 ? len + 2 : 5;
        return `[^\\s]{${minLen},${maxLen}}`;
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');

  try {
    return new RegExp(`^${regexStr}$`, 'iu').test(target);
  } catch {
    return false;
  }
}

const RU_TO_LAT_TABLE: Readonly<Record<string, string>> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** Фонетическая транслитерация кириллицы в латиницу (`шрек` -> `shrek`, `мадкид` -> `madkid`, `оксимирон` -> `oksimiron`). */
export function transliterateRuToLat(raw: string): string {
  const lower = raw.toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i]!;
    out += RU_TO_LAT_TABLE[ch] ?? ch;
  }
  return out;
}

const LAT_TO_RU_DIGRAPHS: readonly (readonly [string, string])[] = [
  ['shch', 'щ'],
  ['sch', 'щ'],
  ['sh', 'ш'],
  ['ch', 'ч'],
  ['zh', 'ж'],
  ['kh', 'х'],
  ['ph', 'ф'],
  ['th', 'т'],
  ['ck', 'к'],
  ['qu', 'кв'],
  ['yu', 'ю'],
  ['ju', 'ю'],
  ['ya', 'я'],
  ['ja', 'я'],
  ['yo', 'ё'],
  ['jo', 'ё'],
  ['ye', 'е'],
  ['je', 'е'],
  ['ts', 'ц'],
  ['tz', 'ц'],
  ['ee', 'и'],
  ['oo', 'у'],
  ['ea', 'и'],
  ['ai', 'ай'],
  ['ay', 'ай'],
  ['ei', 'ей'],
  ['ey', 'ей'],
  ['oi', 'ой'],
  ['oy', 'ой'],
  ['ou', 'ау'],
  ['au', 'ау'],
];

const LAT_TO_RU_SINGLE: Readonly<Record<string, string>> = {
  a: 'а', b: 'б', c: 'к', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и',
  j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'к', r: 'р',
  s: 'с', t: 'т', u: 'у', v: 'в', w: 'в', x: 'кс', y: 'и', z: 'з',
};

/** Фонетическая транслитерация латиницы в кириллицу (`shrek` -> `шрек`, `naruto` -> `наруто`, `oxymiron` -> `оксимирон`). */
export function transliterateLatToRu(raw: string): string {
  const lower = raw.toLowerCase();
  let out = '';
  let i = 0;
  while (i < lower.length) {
    let matched = false;
    for (const [lat, cyr] of LAT_TO_RU_DIGRAPHS) {
      if (lower.startsWith(lat, i)) {
        out += cyr;
        i += lat.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const ch = lower[i]!;
    if (ch === 'c') {
      const next = lower[i + 1] ?? '';
      out += next === 'e' || next === 'i' || next === 'y' ? 'с' : 'к';
    } else {
      out += LAT_TO_RU_SINGLE[ch] ?? ch;
    }
    i++;
  }
  return out;
}

/**
 * Возвращает дедуплицированный список высокосигнальных вариантов поискового запроса:
 * оригинал, фикс раскладки (если вероятен), de-leet и транслит-пара.
 */
export function expandQueryVariants(raw: string): string[] {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const out: string[] = [];
  const seen = new Set<string>();
  const push = (val: string | null | undefined): void => {
    const v = (val ?? '').replace(/\s+/g, ' ').trim();
    if (!v) return;
    const key = v.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(v);
  };

  push(clean);
  const flipped = flipKeyboardLayout(clean);
  if (flipped) push(flipped);

  const primary = flipped ?? clean;
  push(deLeet(primary));
  push(deLeet(clean));

  const hasCyr = /[а-яё]/i.test(primary);
  const hasLat = /[a-z]/i.test(primary);
  if (hasCyr && !hasLat) {
    push(transliterateRuToLat(deLeet(primary)));
  } else if (hasLat && !hasCyr) {
    push(transliterateLatToRu(deLeet(primary)));
  }

  return out;
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. FUZZY CROSS-SCRIPT & DE-LEET TEXT MATCHING
// ═══════════════════════════════════════════════════════════════════════════

export function boundedEditDistance(a: string, b: string, maxDist = 2): number {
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

function canonicalPhoneticLatin(raw: string): string {
  const base = deLeet(raw)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return '';
  const lat = /[а-я]/i.test(base) ? transliterateRuToLat(base) : base;
  return collapseRepeatedChars(lat)
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/ks/g, 'x')
    .replace(/cs/g, 'x')
    .replace(/qu/g, 'kv')
    .replace(/w/g, 'v')
    .replace(/y/g, 'i')
    .replace(/j/g, 'i')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeFuzzyBase(raw: string): string {
  return deLeet(raw)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Сравнивает две строки с учётом de-leet, цензурных звёздочек, свёртки повторов,
 * кросс-скриптовой транслитерации RU<->EN и опечаток (edit distance <= 1..2).
 */
export function isFuzzyTextClose(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (matchesCensoredText(a, b)) return true;

  const na = normalizeFuzzyBase(a);
  const nb = normalizeFuzzyBase(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const compactA = na.replace(/\s+/g, '');
  const compactB = nb.replace(/\s+/g, '');
  if (compactA.length >= 3 && compactA === compactB) return true;

  const colA = collapseRepeatedChars(compactA);
  const colB = collapseRepeatedChars(compactB);
  if (colA.length >= 3 && colA === colB) return true;

  const phA = canonicalPhoneticLatin(a).replace(/\s+/g, '');
  const phB = canonicalPhoneticLatin(b).replace(/\s+/g, '');
  if (!phA || !phB) return false;
  if (phA === phB) return true;

  const minLen = Math.min(phA.length, phB.length);
  const maxLen = Math.max(phA.length, phB.length);
  if (minLen < 3) return false;

  const allowedDist = minLen >= 8 ? 2 : minLen >= 4 ? 1 : 0;
  if (allowedDist > 0 && Math.abs(phA.length - phB.length) <= allowedDist) {
    if (boundedEditDistance(phA, phB, allowedDist) <= allowedDist) {
      return true;
    }
  }

  // Also check Cyrillic translit form directly (helps "оксимирон" <-> "oxxxymiron", "скриптонит" <-> "skriptonit")
  const ruA = collapseRepeatedChars(transliterateLatToRu(colA).replace(/ё/g, 'е'));
  const ruB = collapseRepeatedChars(transliterateLatToRu(colB).replace(/ё/g, 'е'));
  if (ruA === ruB && ruA.length >= 3) return true;
  if (allowedDist > 0 && maxLen >= 4 && boundedEditDistance(ruA, ruB, allowedDist) <= allowedDist) {
    return true;
  }

  return false;
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. BOUNDED LRU CACHE HELPER
// ═══════════════════════════════════════════════════════════════════════════

interface CacheBox<T> {
  readonly value: T;
  readonly expiresAt: number;
}

function lruGet<T>(map: Map<string, CacheBox<T>>, key: string): T | undefined {
  const entry = map.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return undefined;
  }
  map.delete(key);
  map.set(key, entry);
  return entry.value;
}

function lruSet<T>(map: Map<string, CacheBox<T>>, key: string, value: T, ttlMs: number, maxEntries: number): void {
  if (map.has(key)) map.delete(key);
  while (map.size >= maxEntries) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. GOOGLE TRANSLATE GTX (ZERO KEYS, BOUNDED LRU CACHE)
// ═══════════════════════════════════════════════════════════════════════════

const GTX_CACHE_TTL_MS = 30 * 60_000;
const GTX_CACHE_MAX = 300;
const GTX_TIMEOUT_MS = 2_200;
const gtxCache = new Map<string, CacheBox<string | null>>();

/**
 * Переводит поисковый запрос на `en` или `ru` через публичный Google Translate GTX (0 ключей, таймаут 2.2с).
 * Возвращает `null` при ошибке сети или если перевод совпал с оригиналом.
 */
export async function translateQueryGtx(raw: string, targetLang: 'en' | 'ru'): Promise<string | null> {
  const clean = raw.replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!clean) return null;

  const cacheKey = `${targetLang}::${clean.toLowerCase()}`;
  const cached = lruGet(gtxCache, cacheKey);
  if (cached !== undefined) return cached;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), GTX_TIMEOUT_MS);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      signal: ac.signal,
      headers: {
        'user-agent': BROWSER_UA,
        accept: 'application/json',
      },
    });
    if (!res.ok) return null;

    const data: unknown = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

    const parts: string[] = [];
    for (const seg of data[0] as unknown[]) {
      if (Array.isArray(seg) && typeof seg[0] === 'string' && seg[0].trim()) {
        parts.push(seg[0]);
      }
    }

    const translated = parts.join('').replace(/\s+/g, ' ').trim();
    if (!translated || translated.toLowerCase() === clean.toLowerCase()) {
      lruSet(gtxCache, cacheKey, null, GTX_CACHE_TTL_MS, GTX_CACHE_MAX);
      return null;
    }

    lruSet(gtxCache, cacheKey, translated, GTX_CACHE_TTL_MS, GTX_CACHE_MAX);
    return translated;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. YANDEX MUSIC ENTITY & CATALOG RESOLVER (SERIALIZED ANTI-429 GATE + LRU)
// ═══════════════════════════════════════════════════════════════════════════

export interface YandexMusicArtist {
  readonly id: string;
  readonly name: string;
}

export interface YandexMusicTrack {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly artists: readonly string[];
  readonly album: string;
  readonly durationSec: number;
  readonly artworkUrl: string;
}

export interface YandexMusicResolution {
  readonly canonicalArtists: readonly string[];
  readonly topArtistName: string | null;
  readonly tracks: readonly YandexMusicTrack[];
}

const YM_CACHE_TTL_MS = 15 * 60_000;
const YM_CACHE_MAX = 200;
const YM_SEARCH_TIMEOUT_MS = 4_000;
const YM_ARTIST_TRACKS_TIMEOUT_MS = 3_500;
const YM_MIN_REQUEST_GAP_MS = 110;

const ymCache = new Map<string, CacheBox<YandexMusicResolution>>();
const ymInFlight = new Map<string, Promise<YandexMusicResolution>>();
let ymGateChain: Promise<void> = Promise.resolve();
let ymLastRequestTs = 0;

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchYandexJson(url: string, timeoutMs: number): Promise<unknown> {
  const runOnce = async (): Promise<{ ok: boolean; rateLimited: boolean; data: unknown }> => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: ac.signal,
        headers: {
          'user-agent': BROWSER_UA,
          accept: 'application/json',
        },
      });
      if (res.status === 429 || res.status === 503) {
        return { ok: false, rateLimited: true, data: null };
      }
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const rl = /concurrency|limit|too many/i.test(text);
        return { ok: false, rateLimited: rl, data: null };
      }
      const text = await res.text();
      if (/concurrency limit/i.test(text)) {
        return { ok: false, rateLimited: true, data: null };
      }
      try {
        return { ok: true, rateLimited: false, data: JSON.parse(text) as unknown };
      } catch {
        return { ok: false, rateLimited: false, data: null };
      }
    } catch {
      return { ok: false, rateLimited: false, data: null };
    } finally {
      clearTimeout(timer);
    }
  };

  // Serialize Yandex Music requests with gentle pacing to avoid "Concurrency limit exceeded"
  const executeSerialized = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = ymGateChain.then(async () => {
      const gap = ymLastRequestTs + YM_MIN_REQUEST_GAP_MS - Date.now();
      if (gap > 0) await sleepMs(gap);
      ymLastRequestTs = Date.now();
      return fn();
    });
    ymGateChain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };

  const first = await executeSerialized(runOnce);
  if (first.ok) return first.data;
  if (first.rateLimited) {
    await sleepMs(260);
    const second = await executeSerialized(runOnce);
    if (second.ok) return second.data;
  }
  return null;
}

function normalizeYandexCoverUri(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const clean = trimmed.replace(/^https?:\/\//i, '');
  return `https://${clean.replace('%%', '400x400')}`;
}

function parseYandexTrack(raw: unknown): YandexMusicTrack | null {
  if (!isRecord(raw)) return null;
  const rawId = raw.id;
  const id = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId).trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!id || !title) return null;

  const artists: string[] = [];
  if (Array.isArray(raw.artists)) {
    for (const a of raw.artists) {
      if (isRecord(a) && typeof a.name === 'string' && a.name.trim()) {
        artists.push(a.name.trim());
      }
    }
  }
  const artist = artists.join(', ');
  if (!artist) return null;

  let album = '';
  if (Array.isArray(raw.albums) && isRecord(raw.albums[0]) && typeof raw.albums[0].title === 'string') {
    album = raw.albums[0].title.trim();
  }

  const durationMs = typeof raw.durationMs === 'number' && Number.isFinite(raw.durationMs) ? raw.durationMs : 0;
  const durationSec = durationMs > 1000 ? Math.round(durationMs / 1000) : 180;
  const artworkUrl =
    normalizeYandexCoverUri(raw.coverUri) ||
    normalizeYandexCoverUri(raw.ogImage) ||
    (Array.isArray(raw.albums) && isRecord(raw.albums[0]) ? normalizeYandexCoverUri(raw.albums[0].coverUri) : '');

  return {
    id,
    title: title.slice(0, 96),
    artist: artist.slice(0, 80),
    artists,
    album: album.slice(0, 96),
    durationSec: Math.max(15, Math.min(900, durationSec)),
    artworkUrl,
  };
}

/**
 * Резолвит канонических артистов (включая leet-speak и кириллический сленг: `madkid`/`мэдкид` -> `madk1d`,
 * `френдли таг` -> `FRIENDLY THUG 52 NGG`, `кай ангел` -> `Kai Angel`) и их топ-каталог треков через Yandex Music API.
 */
export async function resolveMusicEntitiesYandex(
  query: string,
  options?: { timeoutMs?: number; fetchArtistTracks?: boolean },
): Promise<YandexMusicResolution> {
  const empty: YandexMusicResolution = { canonicalArtists: [], topArtistName: null, tracks: [] };
  const clean = query.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!clean) return empty;

  const wantCatalog = options?.fetchArtistTracks !== false;
  const cacheKey = `${wantCatalog ? 'full' : 'lite'}::${clean.toLowerCase()}`;
  const cached = lruGet(ymCache, cacheKey);
  if (cached) return cached;

  // Reuse full cache entry if lite lookup is requested
  if (!wantCatalog) {
    const fullCached = lruGet(ymCache, `full::${clean.toLowerCase()}`);
    if (fullCached) return fullCached;
  }

  const existingInFlight = ymInFlight.get(cacheKey);
  if (existingInFlight) return existingInFlight;

  const task = (async (): Promise<YandexMusicResolution> => {
    const searchTimeout = options?.timeoutMs ?? YM_SEARCH_TIMEOUT_MS;
    const searchUrl = `https://api.music.yandex.net/search?text=${encodeURIComponent(clean)}&type=all&page=0`;
    const raw = await fetchYandexJson(searchUrl, searchTimeout);
    if (!isRecord(raw) || !isRecord(raw.result)) {
      return empty;
    }

    const result = raw.result;
    const canonicalArtists: string[] = [];
    const seenArtists = new Set<string>();
    const addArtist = (name: unknown): void => {
      if (typeof name !== 'string') return;
      const n = name.trim();
      if (!n) return;
      const key = n.toLowerCase();
      if (seenArtists.has(key)) return;
      seenArtists.add(key);
      canonicalArtists.push(n);
    };

    let topArtistName: string | null = null;
    let topArtistId: string | null = null;
    let bestIsTrack = false;

    if (isRecord(result.best)) {
      const bestType = typeof result.best.type === 'string' ? result.best.type : '';
      const bestObj = result.best.result;
      if (bestType === 'artist' && isRecord(bestObj) && typeof bestObj.name === 'string' && bestObj.name.trim()) {
        topArtistName = bestObj.name.trim();
        addArtist(topArtistName);
        if (typeof bestObj.id === 'string' || typeof bestObj.id === 'number') {
          topArtistId = String(bestObj.id);
        }
      } else if (bestType === 'track') {
        bestIsTrack = true;
      }
    }

    const artistResults: YandexMusicArtist[] = [];
    if (isRecord(result.artists) && Array.isArray(result.artists.results)) {
      for (const a of result.artists.results.slice(0, 3)) {
        if (!isRecord(a) || typeof a.name !== 'string' || !a.name.trim()) continue;
        const id = typeof a.id === 'string' || typeof a.id === 'number' ? String(a.id) : '';
        const name = a.name.trim();
        addArtist(name);
        if (id) artistResults.push({ id, name });
      }
    }

    if (!topArtistName && artistResults[0]) {
      const firstArtist = artistResults[0];
      const queryWordCount = clean.split(/\s+/).length;
      if (!bestIsTrack || queryWordCount <= 3 || isFuzzyTextClose(clean, firstArtist.name)) {
        topArtistName = firstArtist.name;
        topArtistId = firstArtist.id;
      }
    }

    const searchTracks: YandexMusicTrack[] = [];
    if (isRecord(result.tracks) && Array.isArray(result.tracks.results)) {
      for (const t of result.tracks.results.slice(0, 12)) {
        const parsed = parseYandexTrack(t);
        if (parsed) searchTracks.push(parsed);
      }
    }

    const artistCatalogTracks: YandexMusicTrack[] = [];
    if (wantCatalog && topArtistId && (!bestIsTrack || clean.split(/\s+/).length <= 2)) {
      const tracksUrl = `https://api.music.yandex.net/artists/${encodeURIComponent(topArtistId)}/tracks?page=0&page-size=15`;
      const rawArtistTracks = await fetchYandexJson(tracksUrl, Math.min(searchTimeout, YM_ARTIST_TRACKS_TIMEOUT_MS));
      if (isRecord(rawArtistTracks) && isRecord(rawArtistTracks.result) && Array.isArray(rawArtistTracks.result.tracks)) {
        for (const t of rawArtistTracks.result.tracks.slice(0, 15)) {
          const parsed = parseYandexTrack(t);
          if (parsed) artistCatalogTracks.push(parsed);
        }
      }
    }

    // Merge catalog tracks first (when an artist matched) then search tracks, deduplicating by track ID
    const mergedTracks: YandexMusicTrack[] = [];
    const seenTrackIds = new Set<string>();
    const orderedSources = bestIsTrack ? [searchTracks, artistCatalogTracks] : [artistCatalogTracks, searchTracks];
    for (const source of orderedSources) {
      for (const tr of source) {
        if (seenTrackIds.has(tr.id)) continue;
        seenTrackIds.add(tr.id);
        mergedTracks.push(tr);
      }
    }

    const resolution: YandexMusicResolution = {
      canonicalArtists,
      topArtistName,
      tracks: mergedTracks,
    };

    if (canonicalArtists.length > 0 || mergedTracks.length > 0) {
      lruSet(ymCache, cacheKey, resolution, YM_CACHE_TTL_MS, YM_CACHE_MAX);
    }
    return resolution;
  })();

  ymInFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    ymInFlight.delete(cacheKey);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. DEEZER TRACK & 30S MP3 PREVIEW SEARCH (ZERO KEYS, ZERO VPN)
// ═══════════════════════════════════════════════════════════════════════════

export interface DeezerTrackItem {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly album: string;
  readonly durationSec: number;
  readonly previewUrl: string;
  readonly artworkUrl: string;
}

const DEEZER_CACHE_TTL_MS = 15 * 60_000;
const DEEZER_CACHE_MAX = 200;
const DEEZER_TIMEOUT_MS = 5_000;
const deezerCache = new Map<string, CacheBox<DeezerTrackItem[]>>();

/**
 * Ищет треки в Deezer Public API (работает из РФ без VPN, возвращает реальные 30с MP3 `previewUrl` на `*.dzcdn.net` + HD-обложки).
 */
export async function fetchDeezerTracks(query: string, limit = 15): Promise<DeezerTrackItem[]> {
  const clean = query.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!clean) return [];

  const safeLimit = Math.max(1, Math.min(30, Math.round(limit)));
  const cacheKey = `${clean.toLowerCase()}::${safeLimit}`;
  const cached = lruGet(deezerCache, cacheKey);
  if (cached) return cached;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), DEEZER_TIMEOUT_MS);
  try {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(clean)}&limit=${safeLimit}`;
    const res = await fetch(url, {
      signal: ac.signal,
      headers: {
        'user-agent': BROWSER_UA,
        accept: 'application/json',
      },
    });
    if (!res.ok) return [];

    const raw: unknown = await res.json();
    if (!isRecord(raw) || !Array.isArray(raw.data)) return [];

    const items: DeezerTrackItem[] = [];
    for (const entry of raw.data) {
      if (!isRecord(entry)) continue;
      const rawId = entry.id;
      const id = typeof rawId === 'string' || typeof rawId === 'number' ? String(rawId).trim() : '';
      const title = typeof entry.title === 'string' ? entry.title.trim() : '';
      const artist = isRecord(entry.artist) && typeof entry.artist.name === 'string' ? entry.artist.name.trim() : '';
      if (!id || !title || !artist) continue;

      const albumObj = isRecord(entry.album) ? entry.album : null;
      const album = albumObj && typeof albumObj.title === 'string' ? albumObj.title.trim() : '';
      const artworkUrl =
        (albumObj && typeof albumObj.cover_big === 'string' && albumObj.cover_big.trim()) ||
        (albumObj && typeof albumObj.cover_xl === 'string' && albumObj.cover_xl.trim()) ||
        (albumObj && typeof albumObj.cover_medium === 'string' && albumObj.cover_medium.trim()) ||
        '';
      const previewUrl = typeof entry.preview === 'string' ? entry.preview.trim() : '';
      const dur = typeof entry.duration === 'number' && Number.isFinite(entry.duration) && entry.duration > 10 ? Math.round(entry.duration) : 180;

      items.push({
        id,
        title: title.slice(0, 96),
        artist: artist.slice(0, 80),
        album: album.slice(0, 96),
        durationSec: Math.max(15, Math.min(900, dur)),
        previewUrl,
        artworkUrl,
      });
    }

    if (items.length > 0) {
      lruSet(deezerCache, cacheKey, items, DEEZER_CACHE_TTL_MS, DEEZER_CACHE_MAX);
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 8. RUTUBE ARTIST HINT EXTRACTOR (FALLBACK IF YANDEX IS UNREACHABLE)
// ═══════════════════════════════════════════════════════════════════════════

const RUTUBE_HINTS_TTL_MS = 15 * 60_000;
const RUTUBE_HINTS_MAX = 100;
const RUTUBE_HINTS_TIMEOUT_MS = 3_000;
const rutubeHintsCache = new Map<string, CacheBox<string[]>>();

/**
 * Быстрый резервный поиск написания артиста через Rutube API (вызывается, только если Yandex не дал канонического артиста).
 * Извлекает повторяющиеся токены артиста, близкие по de-leet/фонетике к запросу (напр. `madk1d` из `VILLIAN, madk1d - ДИНАСТИЯ`).
 */
export async function extractRutubeArtistHints(query: string): Promise<string[]> {
  const clean = query.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!clean) return [];

  const cacheKey = clean.toLowerCase();
  const cached = lruGet(rutubeHintsCache, cacheKey);
  if (cached) return cached;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), RUTUBE_HINTS_TIMEOUT_MS);
  try {
    const url = `https://rutube.ru/api/search/video/?query=${encodeURIComponent(clean)}&page=1`;
    const res = await fetch(url, {
      signal: ac.signal,
      headers: {
        'user-agent': BROWSER_UA,
        accept: 'application/json',
      },
    });
    if (!res.ok) return [];

    const raw: unknown = await res.json();
    if (!isRecord(raw) || !Array.isArray(raw.results)) return [];

    const counts = new Map<string, { display: string; count: number }>();
    const cleanLower = clean.toLowerCase();

    const recordCandidate = (rawCand: string): void => {
      const cand = rawCand.replace(/^[\s"'«»()[\]]+|[\s"'«»()[\]]+$/g, '').trim();
      if (cand.length < 2 || cand.length > 48) return;
      const lower = cand.toLowerCase();
      if (lower === cleanLower) return;
      if (!isFuzzyTextClose(clean, cand)) return;
      const prev = counts.get(lower);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(lower, { display: cand, count: 1 });
      }
    };

    for (const item of raw.results.slice(0, 20)) {
      if (!isRecord(item) || typeof item.title !== 'string') continue;
      const title = item.title.trim();
      if (!title) continue;

      const dashIdx = title.search(/\s[-–—]\s|[-–—]/);
      const artistSide = dashIdx > 0 ? title.slice(0, dashIdx) : title;
      const artistSegments = artistSide.split(/(?:,|&|\bfeat\.?\b|\bft\.?\b|\bx\b|×|\+)/i);
      for (const seg of artistSegments) {
        recordCandidate(seg);
        for (const tok of seg.split(/\s+/)) {
          recordCandidate(tok);
        }
      }
    }

    const hints = [...counts.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((x) => x.display);

    lruSet(rutubeHintsCache, cacheKey, hints, RUTUBE_HINTS_TTL_MS, RUTUBE_HINTS_MAX);
    return hints;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
