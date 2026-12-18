/**
 * Shared Keyless Browser AI & Cross-Tool Handoff Bus for GigaStudio (`/studio/*`)
 * and `/games/dub`.
 *
 * Exports:
 * - `STUDIO_AI_CLIENT_SCRIPT`: vanilla ES2020 IIFE exposing `window.STUDIO_HANDOFF`
 *   and `window.STUDIO_AI` (zero API keys, zero VPN).
 * - `runFreeAiTextAssist`: server-side AI text helper (Groq fast-path when
 *   `GROQ_API_KEY` is configured, with automatic keyless Pollinations fallback).
 */

export const AI_TEXT_MODES = [
  'improve',
  'shorten',
  'fix_grammar',
  'translate_en',
  'translate_ru',
  'titles_youtube',
  'outline',
] as const;

export type AiTextMode = (typeof AI_TEXT_MODES)[number];

export interface AiTextAssistResult {
  result: string;
  provider: string;
}

const MAX_AI_TEXT_INPUT_CHARS = 6000;
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_TIMEOUT_MS = 14_000;
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_TIMEOUT_MS = 12_000;
const POLLINATIONS_TEXT_ENDPOINT = 'https://text.pollinations.ai/';
const POLLINATIONS_TIMEOUT_MS = 18_000;

const AI_TEXT_MODE_SET: ReadonlySet<string> = new Set<string>(AI_TEXT_MODES);

const AI_TEXT_SYSTEM_PROMPTS: Readonly<Record<AiTextMode, string>> = {
  improve:
    'Ты профессиональный редактор. Улучши стиль, ясность и читаемость текста, сохранив исходный смысл, факты и язык оригинала. Верни только готовый улучшенный текст без пояснений, предисловий и кавычек.',
  shorten:
    'Ты опытный редактор. Сократи текст примерно в 2 раза, убрав воду и повторы, сохранив ключевые факты, цифры и смысл. Пиши на языке исходного текста. Верни только сжатый текст без вводных фраз.',
  fix_grammar:
    'Ты корректор. Исправь орфографические, пунктуационные, грамматические и стилистические ошибки, не меняя смысл и структуру текста. Сохраняй язык оригинала. Верни только исправленный текст без комментариев.',
  translate_en:
    'Ты профессиональный переводчик. Переведи текст на естественный, живой английский язык, сохраняя смысл, тон и форматирование. Верни только перевод без пояснений.',
  translate_ru:
    'Ты профессиональный переводчик. Переведи текст на естественный, грамотный русский язык, сохраняя смысл, тон и форматирование. Верни только перевод без пояснений.',
  titles_youtube:
    'Ты опытный YouTube-продюсер и копирайтер. Придумай 7 цепляющих, кликабельных заголовков для ролика по данному тексту или теме (с сильным хуком, без пустого кликбейта). Пиши на языке исходного текста. Верни только нумерованный список 1–7 без вступления.',
  outline:
    'Ты контент-стратег и сценарист. Составь чёткую структурированную схему (план) по данному тексту с заголовками разделов и краткими тезисами в формате Markdown. Пиши на языке исходного текста. Верни только план без вступления.',
};

const AI_TEXT_TEMPERATURES: Readonly<Record<AiTextMode, number>> = {
  improve: 0.4,
  shorten: 0.3,
  fix_grammar: 0.15,
  translate_en: 0.25,
  translate_ru: 0.25,
  titles_youtube: 0.75,
  outline: 0.45,
};

export function isAiTextMode(value: unknown): value is AiTextMode {
  return typeof value === 'string' && AI_TEXT_MODE_SET.has(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractOpenAiContent(payload: unknown): string {
  if (!isRecord(payload)) return '';
  const choices = payload['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0];
    if (isRecord(first)) {
      const message = first['message'];
      if (isRecord(message) && typeof message['content'] === 'string') {
        return message['content'].trim();
      }
      if (typeof first['text'] === 'string') {
        return first['text'].trim();
      }
    }
  }
  if (typeof payload['content'] === 'string') {
    return payload['content'].trim();
  }
  if (typeof payload['result'] === 'string') {
    return payload['result'].trim();
  }
  return '';
}

function extractPollinationsText(rawBody: string, contentType: string): string {
  const trimmed = rawBody.trim();
  if (!trimmed) return '';

  const looksLikeJson =
    contentType.toLowerCase().includes('application/json') ||
    (trimmed.startsWith('{') && trimmed.endsWith('}'));

  if (looksLikeJson) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const extracted = extractOpenAiContent(parsed);
      if (extracted) return extracted;
      if (isRecord(parsed) && parsed['error'] !== undefined) {
        return '';
      }
    } catch {
      // Plain text that happens to start/end with braces — return as-is.
    }
  }

  return trimmed;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);
  timer.unref?.();

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiTextAssist(
  apiKey: string,
  systemPrompt: string,
  userText: string,
  temperature: number,
): Promise<{ text: string; model: string } | null> {
  const primary = process.env['GEMINI_MODEL']?.trim() || 'gemini-helium';
  const models = primary === GEMINI_FALLBACK_MODEL ? [primary] : [primary, GEMINI_FALLBACK_MODEL];

  for (const model of models) {
    try {
      const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userText }] }],
            generationConfig: {
              temperature,
              maxOutputTokens: 2048,
            },
          }),
        },
        GEMINI_TIMEOUT_MS,
      );
      if (!response.ok) continue;
      const data: unknown = await response.json();
      if (!isRecord(data) || !Array.isArray(data['candidates']) || data['candidates'].length === 0) continue;
      const first = data['candidates'][0];
      if (!isRecord(first) || !isRecord(first['content']) || !Array.isArray(first['content']['parts'])) continue;
      const chunks: string[] = [];
      for (const part of first['content']['parts'] as unknown[]) {
        if (isRecord(part) && typeof part['text'] === 'string' && part['text'].trim()) {
          chunks.push(part['text']);
        }
      }
      const joined = chunks.join('\n').trim();
      if (joined) return { text: joined, model };
    } catch {
      // try next Gemini model
    }
  }
  return null;
}

async function callGroqTextAssist(
  apiKey: string,
  systemPrompt: string,
  userText: string,
  temperature: number,
): Promise<string | null> {
  try {
    const response = await fetchWithTimeout(
      GROQ_ENDPOINT,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userText },
          ],
          temperature,
          max_tokens: 2048,
        }),
      },
      GROQ_TIMEOUT_MS,
    );

    if (!response.ok) return null;
    const data: unknown = await response.json();
    const content = extractOpenAiContent(data);
    return content || null;
  } catch {
    return null;
  }
}

const POLLINATIONS_MODELS = ['openai', 'mistral', 'llama', 'deepseek'] as const;
const POLLINATIONS_GET_MAX_PROMPT_CHARS = 1800;

function isPollinationsErrorPayload(text: string): boolean {
  return /^(?:error\b|402\b|429\b|important notice\b)|payment required|rate limit exceeded|enter\.pollinations\.ai/i.test(
    text,
  );
}

async function callPollinationsGetAssist(
  systemPrompt: string,
  userText: string,
): Promise<string | null> {
  const prompt = `${systemPrompt}\n\n${userText}`;
  if (prompt.length > POLLINATIONS_GET_MAX_PROMPT_CHARS) {
    return null;
  }
  try {
    const seed = Math.floor(Math.random() * 1_000_000) + 1;
    const url = `${POLLINATIONS_TEXT_ENDPOINT}${encodeURIComponent(prompt)}?model=openai&seed=${seed}`;
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          accept: 'text/plain, application/json',
        },
      },
      POLLINATIONS_TIMEOUT_MS,
    );
    if (!response.ok) return null;
    const rawBody = await response.text();
    const contentType = response.headers.get('content-type') ?? '';
    const extracted = extractPollinationsText(rawBody, contentType);
    if (extracted && !isPollinationsErrorPayload(extracted)) {
      return extracted;
    }
    return null;
  } catch {
    return null;
  }
}

async function callPollinationsTextAssist(
  systemPrompt: string,
  userText: string,
): Promise<string | null> {
  let triedGetFallback = false;

  for (const model of POLLINATIONS_MODELS) {
    try {
      const seed = Math.floor(Math.random() * 1_000_000) + 1;
      const response = await fetchWithTimeout(
        POLLINATIONS_TEXT_ENDPOINT,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            accept: 'text/plain, application/json',
          },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userText },
            ],
            model,
            seed,
          }),
        },
        POLLINATIONS_TIMEOUT_MS,
      );

      if (response.status === 402 || response.status === 429) {
        if (!triedGetFallback) {
          triedGetFallback = true;
          const getResult = await callPollinationsGetAssist(systemPrompt, userText);
          if (getResult) return getResult;
        }
        continue;
      }

      if (!response.ok) continue;
      const rawBody = await response.text();
      const contentType = response.headers.get('content-type') ?? '';
      const extracted = extractPollinationsText(rawBody, contentType);
      if (extracted && !isPollinationsErrorPayload(extracted)) {
        return extracted;
      }
    } catch {
      // try next free model
    }
  }

  if (!triedGetFallback) {
    const getResult = await callPollinationsGetAssist(systemPrompt, userText);
    if (getResult) return getResult;
  }

  return null;
}

async function callGoogleTranslateGtx(text: string, targetLang: 'en' | 'ru'): Promise<string | null> {
  try {
    const chunks = text.split(/\n{2,}/);
    const outChunks: string[] = [];
    for (const chunk of chunks) {
      const trimmed = chunk.trim();
      if (!trimmed) continue;
      const url =
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(trimmed.slice(0, 2800))}`;
      const res = await fetchWithTimeout(url, { method: 'GET' }, 8_000);
      if (!res.ok) return null;
      const data: unknown = await res.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
      const translated = (data[0] as unknown[])
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('')
        .trim();
      if (translated) outChunks.push(translated);
    }
    return outChunks.length > 0 ? outChunks.join('\n\n') : null;
  } catch {
    return null;
  }
}

async function callMyMemoryTranslate(text: string, targetLang: 'en' | 'ru'): Promise<string | null> {
  try {
    const pair = targetLang === 'en' ? 'ru|en' : 'en|ru';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${pair}`;
    const res = await fetchWithTimeout(url, { method: 'GET' }, 7_000);
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (!isRecord(data) || !isRecord(data['responseData'])) return null;
    const translated = data['responseData']['translatedText'];
    return typeof translated === 'string' && translated.trim() ? translated.trim() : null;
  } catch {
    return null;
  }
}

interface YandexSpellHint {
  pos?: number;
  len?: number;
  s?: string[];
}

async function callYandexSpeller(text: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(
      'https://speller.yandex.net/services/spellservice.json/checkText',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded; charset=utf-8' },
        body: `lang=ru,en&options=518&text=${encodeURIComponent(text.slice(0, 4500))}`,
      },
      7_000,
    );
    if (!res.ok) return null;
    const hints: unknown = await res.json();
    if (!Array.isArray(hints)) return null;
    if (hints.length === 0) return text;

    // Apply replacements from end to start so offsets stay exact
    const sorted = (hints as YandexSpellHint[])
      .filter((h) => typeof h.pos === 'number' && typeof h.len === 'number' && Array.isArray(h.s) && typeof h.s[0] === 'string')
      .sort((a, b) => (b.pos ?? 0) - (a.pos ?? 0));

    let fixed = text;
    for (const h of sorted) {
      const pos = h.pos!;
      const len = h.len!;
      const rep = h.s![0]!;
      if (pos >= 0 && pos + len <= fixed.length) {
        fixed = fixed.slice(0, pos) + rep + fixed.slice(pos + len);
      }
    }
    return fixed;
  } catch {
    return null;
  }
}

function runLocalSmartFallback(text: string, mode: AiTextMode): string {
  const cleanTypography = (s: string): string =>
    s
      .replace(/[ \t]+/g, ' ')
      .replace(/ +([,.;:!?])/g, '$1')
      .replace(/([,.;:!?])([^\s\n.,;:!?)»"'\d])/g, '$1 $2')
      .replace(/ - /g, ' — ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  if (mode === 'improve' || mode === 'fix_grammar') {
    return cleanTypography(text);
  }

  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (mode === 'shorten') {
    if (sentences.length <= 2) return cleanTypography(text);
    const keepCount = Math.max(1, Math.ceil(sentences.length * 0.5));
    const scored = sentences.map((s, idx) => {
      const words = s.toLowerCase().match(/[a-zа-яё0-9]{4,}/gi) ?? [];
      const hasNum = /\d/.test(s) ? 2 : 0;
      const leadBonus = idx === 0 ? 3 : 0;
      return { idx, s, score: words.length + hasNum + leadBonus };
    });
    const picked = scored
      .sort((a, b) => b.score - a.score)
      .slice(0, keepCount)
      .sort((a, b) => a.idx - b.idx)
      .map((x) => x.s);
    return cleanTypography(picked.join(' '));
  }

  if (mode === 'outline') {
    const top = sentences.slice(0, 8);
    const lines = ['# План материала', ''];
    top.forEach((s, i) => {
      const head = s.length > 96 ? `${s.slice(0, 93).trim()}…` : s;
      lines.push(`## ${i + 1}. ${head}`);
      lines.push(`- Ключевой тезис и детализация пункта ${i + 1}`);
    });
    return lines.join('\n');
  }

  if (mode === 'titles_youtube') {
    const topic = (sentences[0] ?? text).replace(/[.!?]+$/, '').slice(0, 56).trim();
    return [
      `1. ${topic}: полный разбор за 5 минут`,
      `2. Почему про «${topic}» говорят все в 2026`,
      `3. Как на самом деле работает ${topic} — тестируем вживую`,
      `4. 5 главных фишек: ${topic}`,
      `5. Я проверил «${topic}» — честный итог без воды`,
      `6. Главная ошибка новичков в теме «${topic}»`,
      `7. ${topic} — от нуля до про-результата`,
    ].join('\n');
  }

  return cleanTypography(text);
}

export async function runFreeAiTextAssist(
  text: string,
  mode: AiTextMode,
): Promise<AiTextAssistResult> {
  if (!isAiTextMode(mode)) {
    throw new Error(`Неизвестный режим ИИ-обработки: ${String(mode)}`);
  }

  const normalized =
    typeof text === 'string'
      ? text.replace(/\r\n/g, '\n').trim().slice(0, MAX_AI_TEXT_INPUT_CHARS).trim()
      : '';

  if (!normalized) {
    throw new Error('Текст для ИИ-обработки не может быть пустым.');
  }

  // 1) Fast dedicated zero-402 paths for Translation & Russian/English Spellcheck
  if (mode === 'translate_en' || mode === 'translate_ru') {
    const tl = mode === 'translate_en' ? 'en' : 'ru';
    const gtx = await callGoogleTranslateGtx(normalized, tl);
    if (gtx) return { result: gtx, provider: 'google-translate' };
    const mm = await callMyMemoryTranslate(normalized, tl);
    if (mm) return { result: mm, provider: 'mymemory' };
  }

  if (mode === 'fix_grammar') {
    const speller = await callYandexSpeller(normalized);
    if (speller) {
      return { result: runLocalSmartFallback(speller, 'fix_grammar'), provider: 'yandex-speller' };
    }
  }

  const systemPrompt = AI_TEXT_SYSTEM_PROMPTS[mode];
  const temperature = AI_TEXT_TEMPERATURES[mode];

  // 2) Optional Google Gemini fast-path (gemini-helium -> gemini-3.5-flash-lite)
  const geminiKey = process.env['GEMINI_API_KEY']?.trim() || process.env['GOOGLE_API_KEY']?.trim();
  if (geminiKey) {
    const geminiResult = await callGeminiTextAssist(geminiKey, systemPrompt, normalized, temperature);
    if (geminiResult) {
      return { result: geminiResult.text, provider: `gemini:${geminiResult.model}` };
    }
  }

  // 3) Optional Groq fast-path if server configured GROQ_API_KEY
  const groqKey = process.env['GROQ_API_KEY']?.trim();
  if (groqKey) {
    const groqResult = await callGroqTextAssist(groqKey, systemPrompt, normalized, temperature);
    if (groqResult) {
      return { result: groqResult, provider: 'groq' };
    }
  }

  // 3) Keyless multi-model Pollinations cascade
  const pollinationsResult = await callPollinationsTextAssist(systemPrompt, normalized);
  if (pollinationsResult) {
    return { result: pollinationsResult, provider: 'pollinations' };
  }

  // 4) Guaranteed zero-failure local + Yandex Speller fallback (never throws HTTP 402!)
  const preCleaned = mode === 'improve' ? ((await callYandexSpeller(normalized)) ?? normalized) : normalized;
  return { result: runLocalSmartFallback(preCleaned, mode), provider: 'local-nlp' };
}

export const STUDIO_AI_CLIENT_SCRIPT: string = String.raw`(function () {
  'use strict';

  if (window.STUDIO_HANDOFF && window.STUDIO_AI) {
    return;
  }

  /* ── Shared Helpers ────────────────────────────────────────────────────── */

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function round3(value) {
    return Math.round(value * 1000) / 1000;
  }

  function sanitizeMeta(meta) {
    if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
      return meta;
    }
    return {};
  }

  function normalizeKind(kind) {
    return String(kind == null ? '' : kind).trim().slice(0, 64);
  }

  /* ── 1. window.STUDIO_HANDOFF (IndexedDB + Recent Projects) ────────────── */

  var DB_NAME = 'giga_studio_handoff_v1';
  var DB_VERSION = 1;
  var STORE_ITEMS = 'items';
  var STORE_RECENT = 'recent_projects';
  var RECENT_LS_KEY = 'giga_studio_recent_v1';
  var HANDOFF_TTL_MS = 30 * 60 * 1000;
  var MAX_RECENT_PROJECTS = 12;

  var dbPromise = null;
  var memItems = new Map();
  var memRecent = [];

  function openHandoffDb() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === 'undefined' || !indexedDB) {
      return Promise.reject(new Error('IndexedDB недоступна в этом браузере'));
    }

    dbPromise = new Promise(function (resolve, reject) {
      try {
        var req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE_ITEMS)) {
            db.createObjectStore(STORE_ITEMS, { keyPath: 'kind' });
          }
          if (!db.objectStoreNames.contains(STORE_RECENT)) {
            db.createObjectStore(STORE_RECENT, { keyPath: 'id' });
          }
        };
        req.onsuccess = function () {
          var db = req.result;
          db.onversionchange = function () {
            try {
              db.close();
            } catch (_) {}
            dbPromise = null;
          };
          db.onclose = function () {
            dbPromise = null;
          };
          resolve(db);
        };
        req.onerror = function () {
          dbPromise = null;
          reject(req.error || new Error('Не удалось открыть IndexedDB'));
        };
        req.onblocked = function () {
          dbPromise = null;
          reject(new Error('IndexedDB заблокирована другой вкладкой'));
        };
      } catch (err) {
        dbPromise = null;
        reject(err);
      }
    });

    return dbPromise;
  }

  function formatRecentSummary(item) {
    var out = {
      id: String(item.id),
      tool: String(item.tool || 'studio'),
      title: String(item.title || 'Без названия'),
      ts: typeof item.ts === 'number' && isFinite(item.ts) ? item.ts : Date.now()
    };
    if (typeof item.previewDataUrl === 'string' && item.previewDataUrl.length > 0) {
      out.previewDataUrl = item.previewDataUrl;
    }
    return out;
  }

  function readRecentFromLocalStorage() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return memRecent.slice();
      var raw = localStorage.getItem(RECENT_LS_KEY);
      if (!raw) return memRecent.slice();
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return memRecent.slice();
      return parsed
        .filter(function (it) {
          return it && typeof it === 'object' && typeof it.id === 'string';
        })
        .map(formatRecentSummary)
        .sort(function (a, b) {
          return b.ts - a.ts;
        })
        .slice(0, MAX_RECENT_PROJECTS);
    } catch (_) {
      return memRecent.slice();
    }
  }

  function writeRecentToLocalStorage(list) {
    var trimmed = list
      .map(formatRecentSummary)
      .sort(function (a, b) {
        return b.ts - a.ts;
      })
      .slice(0, MAX_RECENT_PROJECTS);
    memRecent = trimmed;

    try {
      if (typeof localStorage === 'undefined' || !localStorage) return;
      var compact = trimmed.map(function (it) {
        var copy = {
          id: it.id,
          tool: it.tool,
          title: it.title,
          ts: it.ts
        };
        if (it.previewDataUrl && it.previewDataUrl.length <= 160000) {
          copy.previewDataUrl = it.previewDataUrl;
        }
        return copy;
      });
      localStorage.setItem(RECENT_LS_KEY, JSON.stringify(compact));
    } catch (_) {
      // Retry without previewDataUrl if localStorage quota is tight
      try {
        var minimal = trimmed.map(function (it) {
          return { id: it.id, tool: it.tool, title: it.title, ts: it.ts };
        });
        localStorage.setItem(RECENT_LS_KEY, JSON.stringify(minimal));
      } catch (__) {}
    }
  }

  async function handoffSave(kind, data, meta) {
    var key = normalizeKind(kind);
    if (!key) {
      throw new Error('STUDIO_HANDOFF.save: требуется непустой kind');
    }
    if (data == null) {
      throw new Error('STUDIO_HANDOFF.save: data не может быть пустым');
    }

    var record = {
      kind: key,
      data: data,
      meta: sanitizeMeta(meta),
      ts: Date.now()
    };

    try {
      var db = await openHandoffDb();
      await new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_ITEMS, 'readwrite');
        tx.objectStore(STORE_ITEMS).put(record);
        tx.oncomplete = function () {
          resolve();
        };
        tx.onerror = function () {
          reject(tx.error || new Error('Ошибка сохранения handoff'));
        };
        tx.onabort = function () {
          reject(tx.error || new Error('Транзакция handoff прервана'));
        };
      });
      memItems.delete(key);
    } catch (_) {
      memItems.set(key, record);
    }
  }

  async function deleteHandoffItemBestEffort(kind) {
    try {
      var db = await openHandoffDb();
      await new Promise(function (resolve) {
        var tx = db.transaction(STORE_ITEMS, 'readwrite');
        tx.objectStore(STORE_ITEMS).delete(kind);
        tx.oncomplete = function () {
          resolve();
        };
        tx.onerror = function () {
          resolve();
        };
        tx.onabort = function () {
          resolve();
        };
      });
    } catch (_) {}
  }

  async function handoffPeek(kind) {
    var key = normalizeKind(kind);
    if (!key) return null;
    var now = Date.now();

    try {
      var db = await openHandoffDb();
      var rec = await new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_ITEMS, 'readonly');
        var req = tx.objectStore(STORE_ITEMS).get(key);
        req.onsuccess = function () {
          resolve(req.result || null);
        };
        req.onerror = function () {
          reject(req.error || new Error('Ошибка чтения handoff'));
        };
      });

      if (!rec) {
        var fallback = memItems.get(key) || null;
        if (!fallback) return null;
        if (now - fallback.ts > HANDOFF_TTL_MS) {
          memItems.delete(key);
          return null;
        }
        return {
          data: fallback.data,
          meta: sanitizeMeta(fallback.meta),
          ts: fallback.ts
        };
      }

      if (typeof rec.ts !== 'number' || now - rec.ts > HANDOFF_TTL_MS) {
        deleteHandoffItemBestEffort(key);
        return null;
      }

      return {
        data: rec.data,
        meta: sanitizeMeta(rec.meta),
        ts: rec.ts
      };
    } catch (_) {
      var mem = memItems.get(key) || null;
      if (!mem || now - mem.ts > HANDOFF_TTL_MS) {
        memItems.delete(key);
        return null;
      }
      return {
        data: mem.data,
        meta: sanitizeMeta(mem.meta),
        ts: mem.ts
      };
    }
  }

  async function handoffConsume(kind) {
    var key = normalizeKind(kind);
    if (!key) return null;
    var now = Date.now();

    try {
      var db = await openHandoffDb();
      var rec = await new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_ITEMS, 'readwrite');
        var store = tx.objectStore(STORE_ITEMS);
        var found = null;
        var getReq = store.get(key);
        getReq.onsuccess = function () {
          found = getReq.result || null;
          if (found) {
            store.delete(key);
          }
        };
        getReq.onerror = function () {
          reject(getReq.error || new Error('Ошибка чтения handoff'));
        };
        tx.oncomplete = function () {
          resolve(found);
        };
        tx.onerror = function () {
          reject(tx.error || new Error('Ошибка удаления handoff'));
        };
        tx.onabort = function () {
          reject(tx.error || new Error('Транзакция handoff прервана'));
        };
      });

      var memFallback = memItems.get(key) || null;
      memItems.delete(key);

      var chosen = rec || memFallback;
      if (!chosen || typeof chosen.ts !== 'number' || now - chosen.ts > HANDOFF_TTL_MS) {
        return null;
      }

      return {
        data: chosen.data,
        meta: sanitizeMeta(chosen.meta),
        ts: chosen.ts
      };
    } catch (_) {
      var mem = memItems.get(key) || null;
      memItems.delete(key);
      if (!mem || now - mem.ts > HANDOFF_TTL_MS) {
        return null;
      }
      return {
        data: mem.data,
        meta: sanitizeMeta(mem.meta),
        ts: mem.ts
      };
    }
  }

  async function saveRecentProject(tool, title, previewDataUrl, payload) {
    var cleanTool = String(tool == null ? 'studio' : tool).trim().slice(0, 32) || 'studio';
    var cleanTitle = String(title == null ? '' : title).trim().slice(0, 120) || 'Без названия';
    var cleanPreview =
      typeof previewDataUrl === 'string' && previewDataUrl.trim().length > 0
        ? previewDataUrl.trim()
        : undefined;
    var now = Date.now();
    var generatedId =
      cleanTool + '_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 7);

    var syncedList = null;

    try {
      var db = await openHandoffDb();
      if (db.objectStoreNames.contains(STORE_RECENT)) {
        syncedList = await new Promise(function (resolve, reject) {
          var tx = db.transaction(STORE_RECENT, 'readwrite');
          var store = tx.objectStore(STORE_RECENT);
          var getAllReq = store.getAll();
          var finalSummaries = [];

          getAllReq.onsuccess = function () {
            var existing = Array.isArray(getAllReq.result) ? getAllReq.result : [];
            var reuseId = generatedId;

            for (var i = 0; i < existing.length; i += 1) {
              var row = existing[i];
              if (row && row.tool === cleanTool && row.title === cleanTitle && typeof row.id === 'string') {
                reuseId = row.id;
                break;
              }
            }

            var nextRecord = {
              id: reuseId,
              tool: cleanTool,
              title: cleanTitle,
              ts: now
            };
            if (cleanPreview !== undefined) {
              nextRecord.previewDataUrl = cleanPreview;
            }
            if (payload !== undefined) {
              nextRecord.payload = payload;
            }

            store.put(nextRecord);

            var merged = existing.filter(function (row) {
              return row && row.id !== reuseId;
            });
            merged.push(nextRecord);
            merged.sort(function (a, b) {
              return (b.ts || 0) - (a.ts || 0);
            });

            if (merged.length > MAX_RECENT_PROJECTS) {
              var overflow = merged.slice(MAX_RECENT_PROJECTS);
              for (var j = 0; j < overflow.length; j += 1) {
                if (overflow[j] && typeof overflow[j].id === 'string') {
                  store.delete(overflow[j].id);
                }
              }
              merged = merged.slice(0, MAX_RECENT_PROJECTS);
            }

            finalSummaries = merged.map(formatRecentSummary);
          };

          getAllReq.onerror = function () {
            reject(getAllReq.error || new Error('Ошибка чтения списка проектов'));
          };
          tx.oncomplete = function () {
            resolve(finalSummaries);
          };
          tx.onerror = function () {
            reject(tx.error || new Error('Ошибка сохранения проекта'));
          };
          tx.onabort = function () {
            reject(tx.error || new Error('Транзакция сохранения проекта прервана'));
          };
        });
      }
    } catch (_) {
      syncedList = null;
    }

    if (syncedList) {
      writeRecentToLocalStorage(syncedList);
      return;
    }

    var localList = readRecentFromLocalStorage();
    var reuseLocalId = generatedId;
    for (var k = 0; k < localList.length; k += 1) {
      if (localList[k].tool === cleanTool && localList[k].title === cleanTitle) {
        reuseLocalId = localList[k].id;
        break;
      }
    }
    var nextItem = {
      id: reuseLocalId,
      tool: cleanTool,
      title: cleanTitle,
      ts: now
    };
    if (cleanPreview !== undefined) {
      nextItem.previewDataUrl = cleanPreview;
    }
    var updated = localList.filter(function (it) {
      return it.id !== reuseLocalId;
    });
    updated.unshift(nextItem);
    writeRecentToLocalStorage(updated);
  }

  async function listRecentProjects() {
    try {
      var db = await openHandoffDb();
      if (db.objectStoreNames.contains(STORE_RECENT)) {
        var rows = await new Promise(function (resolve, reject) {
          var tx = db.transaction(STORE_RECENT, 'readonly');
          var req = tx.objectStore(STORE_RECENT).getAll();
          req.onsuccess = function () {
            resolve(Array.isArray(req.result) ? req.result : []);
          };
          req.onerror = function () {
            reject(req.error || new Error('Ошибка чтения проектов'));
          };
        });

        if (rows.length > 0) {
          var formatted = rows
            .map(formatRecentSummary)
            .sort(function (a, b) {
              return b.ts - a.ts;
            })
            .slice(0, MAX_RECENT_PROJECTS);
          writeRecentToLocalStorage(formatted);
          return formatted;
        }
      }
    } catch (_) {}

    return readRecentFromLocalStorage();
  }

  async function getRecentProject(id) {
    var cleanId = String(id == null ? '' : id).trim();
    if (!cleanId) return null;

    try {
      var db = await openHandoffDb();
      if (db.objectStoreNames.contains(STORE_RECENT)) {
        var row = await new Promise(function (resolve, reject) {
          var tx = db.transaction(STORE_RECENT, 'readonly');
          var req = tx.objectStore(STORE_RECENT).get(cleanId);
          req.onsuccess = function () {
            resolve(req.result || null);
          };
          req.onerror = function () {
            reject(req.error || new Error('Ошибка чтения проекта'));
          };
        });
        if (row) return row;
      }
    } catch (_) {}

    var local = readRecentFromLocalStorage();
    for (var i = 0; i < local.length; i += 1) {
      if (local[i].id === cleanId) return local[i];
    }
    return null;
  }

  window.STUDIO_HANDOFF = {
    save: handoffSave,
    peek: handoffPeek,
    consume: handoffConsume,
    saveRecentProject: saveRecentProject,
    listRecentProjects: listRecentProjects,
    getRecentProject: getRecentProject
  };

  /* ── 2. window.STUDIO_AI (100% Keyless, Zero-VPN Browser AI) ───────────── */

  var TRANSFORMERS_CDN =
    'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.0/dist/transformers.min.js';
  var TESSERACT_CDN =
    'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  var WHISPER_MODEL_ID = 'Xenova/whisper-tiny';
  var WHISPER_SAMPLE_RATE = 16000;
  var RMBG_PRIMARY_MODEL_ID = 'briaai/RMBG-1.4';
  var RMBG_FALLBACK_MODEL_ID = 'Xenova/modnet';
  var DEFAULT_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];

  var transformersModPromise = null;
  var asrPipelinePromise = null;
  var asrPipelineReady = false;
  var activeAsrProgressCb = null;
  var bgRemovalPromise = null;
  var bgRemovalReady = false;
  var activeBgProgressCb = null;
  var tesseractLoadPromise = null;
  var iceServersCache = null;
  var iceServersPromise = null;

  function loadTransformersModule() {
    if (transformersModPromise) {
      return transformersModPromise;
    }
    transformersModPromise = import(TRANSFORMERS_CDN)
      .then(function (mod) {
        if (!mod) {
          throw new Error('Не удалось инициализировать @huggingface/transformers');
        }
        if (mod.env) {
          mod.env.allowLocalModels = false;
          mod.env.useBrowserCache = true;
          mod.env.remoteHost = window.location.origin + '/api/studio/hf-proxy/';
          mod.env.remotePathTemplate = '{model}/resolve/{revision}/';
        }
        return mod;
      })
      .catch(function (err) {
        transformersModPromise = null;
        throw err;
      });
    return transformersModPromise;
  }

  var WHISPER_LANG_ALIASES = {
    ru: 'russian',
    'ru-ru': 'russian',
    rus: 'russian',
    russian: 'russian',
    en: 'english',
    'en-us': 'english',
    'en-gb': 'english',
    eng: 'english',
    english: 'english',
    uk: 'ukrainian',
    'uk-ua': 'ukrainian',
    ukrainian: 'ukrainian',
    de: 'german',
    'de-de': 'german',
    german: 'german',
    fr: 'french',
    'fr-fr': 'french',
    french: 'french',
    es: 'spanish',
    'es-es': 'spanish',
    spanish: 'spanish',
    ja: 'japanese',
    'ja-jp': 'japanese',
    japanese: 'japanese',
    zh: 'chinese',
    'zh-cn': 'chinese',
    chinese: 'chinese',
    ko: 'korean',
    'ko-kr': 'korean',
    korean: 'korean',
    auto: 'auto'
  };

  function normalizeWhisperLang(lang) {
    var raw = String(lang == null ? '' : lang).trim().toLowerCase();
    if (!raw) return 'russian';
    return WHISPER_LANG_ALIASES[raw] || raw;
  }

  function linearResampleToMono16k(audioBuffer) {
    var numCh = Math.max(1, audioBuffer.numberOfChannels || 1);
    var srcLen = audioBuffer.length;
    var srcRate = audioBuffer.sampleRate;
    var ratio = srcRate / WHISPER_SAMPLE_RATE;
    var outLen = Math.max(1, Math.round(srcLen / ratio));
    var out = new Float32Array(outLen);
    var channels = [];
    for (var c = 0; c < numCh; c += 1) {
      channels.push(audioBuffer.getChannelData(c));
    }

    for (var i = 0; i < outLen; i += 1) {
      var pos = i * ratio;
      var idx0 = Math.floor(pos);
      var idx1 = Math.min(srcLen - 1, idx0 + 1);
      var frac = pos - idx0;
      var sample = 0;
      for (var ch = 0; ch < numCh; ch += 1) {
        var arr = channels[ch];
        sample += arr[idx0] * (1 - frac) + arr[idx1] * frac;
      }
      out[i] = sample / numCh;
    }
    return out;
  }

  async function resampleAudioBufferTo16kMono(audioBuffer) {
    if (audioBuffer.sampleRate === WHISPER_SAMPLE_RATE && audioBuffer.numberOfChannels === 1) {
      return new Float32Array(audioBuffer.getChannelData(0));
    }

    var OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (typeof OfflineCtx === 'function') {
      try {
        var duration =
          audioBuffer.duration && isFinite(audioBuffer.duration)
            ? audioBuffer.duration
            : audioBuffer.length / audioBuffer.sampleRate;
        var targetLength = Math.max(1, Math.ceil(duration * WHISPER_SAMPLE_RATE));
        var offline = new OfflineCtx(1, targetLength, WHISPER_SAMPLE_RATE);
        var source = offline.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(offline.destination);
        source.start(0);
        var rendered = await offline.startRendering();
        return new Float32Array(rendered.getChannelData(0));
      } catch (_) {
        // Fallback to linear resampler below
      }
    }

    return linearResampleToMono16k(audioBuffer);
  }

  function getWhisperPipeline(onLoadProgress) {
    activeAsrProgressCb = onLoadProgress || null;
    if (asrPipelinePromise) {
      return asrPipelinePromise;
    }

    var fileProgress = Object.create(null);

    asrPipelinePromise = (async function () {
      var mod = await loadTransformersModule();
      if (!mod || typeof mod.pipeline !== 'function') {
        throw new Error('Не удалось инициализировать @huggingface/transformers');
      }

      var transcriber = await mod.pipeline('automatic-speech-recognition', WHISPER_MODEL_ID, {
        dtype: 'q8',
        progress_callback: function (info) {
          if (!activeAsrProgressCb || !info || typeof info !== 'object') return;
          if (info.status === 'ready') {
            activeAsrProgressCb(75);
            return;
          }
          var fileKey = String(info.file || info.name || 'model');
          if (typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
            fileProgress[fileKey] = { loaded: info.loaded, total: info.total };
            var sumLoaded = 0;
            var sumTotal = 0;
            var keys = Object.keys(fileProgress);
            for (var i = 0; i < keys.length; i += 1) {
              sumLoaded += fileProgress[keys[i]].loaded;
              sumTotal += fileProgress[keys[i]].total;
            }
            var ratio = sumTotal > 0 ? clamp(sumLoaded / sumTotal, 0, 1) : 0;
            activeAsrProgressCb(Math.round(15 + ratio * 57));
          } else if (typeof info.progress === 'number' && isFinite(info.progress)) {
            var p = clamp(info.progress, 0, 100) / 100;
            activeAsrProgressCb(Math.round(15 + p * 57));
          }
        }
      });

      asrPipelineReady = true;
      return transcriber;
    })().catch(function (err) {
      asrPipelinePromise = null;
      asrPipelineReady = false;
      throw err;
    });

    return asrPipelinePromise;
  }

  function splitTextIntoSubtitleSegments(fullText, maxCharsPerCue) {
    var limit = maxCharsPerCue || 64;
    var cleaned = String(fullText || '').replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];

    var rawSentences = cleaned.match(/[^.!?…]+[.!?…]*(?:\s+|$)/g) || [cleaned];
    var segments = [];

    for (var i = 0; i < rawSentences.length; i += 1) {
      var sentence = rawSentences[i].trim();
      if (!sentence) continue;
      if (sentence.length <= limit) {
        segments.push(sentence);
        continue;
      }

      var clauses = sentence.match(/[^,;:]+[,;:]*(?:\s+|$)/g) || [sentence];
      var current = '';
      for (var j = 0; j < clauses.length; j += 1) {
        var clause = clauses[j].trim();
        if (!clause) continue;

        if (clause.length > limit) {
          if (current) {
            segments.push(current);
            current = '';
          }
          var words = clause.split(/\s+/);
          var buf = '';
          for (var w = 0; w < words.length; w += 1) {
            var candidate = buf ? buf + ' ' + words[w] : words[w];
            if (candidate.length > limit && buf) {
              segments.push(buf);
              buf = words[w];
            } else {
              buf = candidate;
            }
          }
          if (buf) segments.push(buf);
        } else {
          var joined = current ? current + ' ' + clause : clause;
          if (joined.length > limit && current) {
            segments.push(current);
            current = clause;
          } else {
            current = joined;
          }
        }
      }
      if (current) segments.push(current);
    }

    return segments;
  }

  function buildFallbackCues(fullText, durationSec) {
    var segments = splitTextIntoSubtitleSegments(fullText, 64);
    if (segments.length === 0) return [];

    var totalDuration = Math.max(0.5, Number(durationSec) || segments.length * 2.5);
    var totalWeight = 0;
    for (var i = 0; i < segments.length; i += 1) {
      totalWeight += Math.max(4, segments[i].length);
    }

    var cues = [];
    var cursor = 0;
    for (var j = 0; j < segments.length; j += 1) {
      var weight = Math.max(4, segments[j].length);
      var sliceDur = (weight / totalWeight) * totalDuration;
      var startSec = cursor;
      var endSec = j === segments.length - 1 ? totalDuration : Math.min(totalDuration, startSec + sliceDur);
      if (endSec <= startSec) {
        endSec = Math.min(totalDuration, startSec + 0.2);
      }
      cues.push({
        startSec: round2(startSec),
        endSec: round2(endSec),
        text: segments[j]
      });
      cursor = endSec;
    }
    return cues;
  }

  function normalizeWhisperCues(rawChunks, fullText, durationSec) {
    var duration = Math.max(0.1, Number(durationSec) || 0.1);
    if (!Array.isArray(rawChunks) || rawChunks.length === 0) {
      return buildFallbackCues(fullText, duration);
    }

    var hasAnyTimestamp = false;
    for (var k = 0; k < rawChunks.length; k += 1) {
      var tsProbe = rawChunks[k] && rawChunks[k].timestamp;
      if (
        Array.isArray(tsProbe) &&
        ((typeof tsProbe[0] === 'number' && isFinite(tsProbe[0])) ||
          (typeof tsProbe[1] === 'number' && isFinite(tsProbe[1])))
      ) {
        hasAnyTimestamp = true;
        break;
      }
    }

    if (!hasAnyTimestamp) {
      return buildFallbackCues(fullText, duration);
    }

    var cues = [];
    var cursor = 0;

    for (var i = 0; i < rawChunks.length; i += 1) {
      var chunk = rawChunks[i];
      var chunkText = String((chunk && chunk.text) || '').replace(/\s+/g, ' ').trim();
      if (!chunkText) continue;

      var ts = Array.isArray(chunk.timestamp) ? chunk.timestamp : [null, null];
      var rawStart = typeof ts[0] === 'number' && isFinite(ts[0]) ? ts[0] : null;
      var rawEnd = typeof ts[1] === 'number' && isFinite(ts[1]) ? ts[1] : null;

      var startSec = rawStart !== null ? clamp(rawStart, 0, duration) : clamp(cursor, 0, duration);
      var endSec;

      if (rawEnd !== null) {
        endSec = clamp(rawEnd, startSec, duration);
      } else {
        var nextStart = null;
        for (var n = i + 1; n < rawChunks.length; n += 1) {
          var nts = rawChunks[n] && rawChunks[n].timestamp;
          if (Array.isArray(nts) && typeof nts[0] === 'number' && isFinite(nts[0]) && nts[0] > startSec) {
            nextStart = nts[0];
            break;
          }
        }
        endSec = nextStart !== null ? clamp(nextStart, startSec, duration) : duration;
      }

      if (endSec <= startSec) {
        var estimated = clamp(chunkText.length * 0.06, 0.4, 4.0);
        endSec = Math.min(duration, startSec + estimated);
        if (endSec <= startSec) {
          startSec = Math.max(0, duration - 0.2);
          endSec = duration;
        }
      }

      cues.push({
        startSec: round2(startSec),
        endSec: round2(endSec),
        text: chunkText
      });
      cursor = endSec;
    }

    if (cues.length === 0 && fullText) {
      return buildFallbackCues(fullText, duration);
    }
    return cues;
  }

  async function transcribeAudioBuffer(audioBuffer, opts) {
    if (
      !audioBuffer ||
      typeof audioBuffer.getChannelData !== 'function' ||
      !audioBuffer.length ||
      !audioBuffer.sampleRate
    ) {
      throw new Error('STUDIO_AI.transcribeAudioBuffer: передан некорректный AudioBuffer');
    }

    var options = opts && typeof opts === 'object' ? opts : {};
    var onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
    var report = function (stage, pct) {
      if (!onProgress) return;
      try {
        onProgress({ stage: stage, pct: Math.round(clamp(Number(pct) || 0, 0, 100)) });
      } catch (_) {}
    };

    report('resample', 5);
    var pcm = await resampleAudioBufferTo16kMono(audioBuffer);
    var durationSec =
      audioBuffer.duration && isFinite(audioBuffer.duration)
        ? audioBuffer.duration
        : pcm.length / WHISPER_SAMPLE_RATE;
    report('resample', 15);

    var wasReady = asrPipelineReady;
    if (!wasReady) {
      report('load', 16);
    }

    var transcriber;
    try {
      transcriber = await getWhisperPipeline(function (pct) {
        report('load', pct);
      });
    } finally {
      activeAsrProgressCb = null;
    }

    report('transcribe', wasReady ? 30 : 75);

    var language = normalizeWhisperLang(options.language);
    var asrOptions = {
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
      task: 'transcribe'
    };
    if (language !== 'auto') {
      asrOptions.language = language;
    }

    var rawResult = await transcriber(pcm, asrOptions);
    var output = Array.isArray(rawResult) ? rawResult[0] : rawResult;
    var rawText = String((output && output.text) || '').replace(/\s+/g, ' ').trim();
    var cues = normalizeWhisperCues(output && output.chunks, rawText, durationSec);
    var finalText =
      rawText ||
      cues
        .map(function (c) {
          return c.text;
        })
        .join(' ')
        .trim();

    report('done', 100);
    return {
      text: finalText,
      cues: cues
    };
  }

  function loadTesseract() {
    if (
      window.Tesseract &&
      (typeof window.Tesseract.createWorker === 'function' ||
        typeof window.Tesseract.recognize === 'function')
    ) {
      return Promise.resolve(window.Tesseract);
    }
    if (tesseractLoadPromise) {
      return tesseractLoadPromise;
    }

    tesseractLoadPromise = new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = TESSERACT_CDN;
      el.async = true;
      el.crossOrigin = 'anonymous';
      el.onload = function () {
        if (
          window.Tesseract &&
          (typeof window.Tesseract.createWorker === 'function' ||
            typeof window.Tesseract.recognize === 'function')
        ) {
          resolve(window.Tesseract);
        } else {
          tesseractLoadPromise = null;
          reject(new Error('Tesseract.js загрузился, но API OCR недоступен'));
        }
      };
      el.onerror = function () {
        tesseractLoadPromise = null;
        reject(new Error('Не удалось загрузить движок OCR (Tesseract.js) с CDN'));
      };
      (document.head || document.documentElement).appendChild(el);
    });

    return tesseractLoadPromise;
  }

  async function ocrImage(imageSource, lang, onProgress) {
    if (!imageSource) {
      throw new Error('STUDIO_AI.ocrImage: не указано изображение для распознавания');
    }

    var targetLang =
      typeof lang === 'string' && lang.trim().length > 0 ? lang.trim() : 'rus+eng';
    var progressCb = typeof onProgress === 'function' ? onProgress : null;
    var lastPct = 0;

    var emitPct = function (pct) {
      if (!progressCb) return;
      var clamped = Math.round(clamp(pct, 0, 100));
      if (clamped >= lastPct) {
        lastPct = clamped;
        try {
          progressCb(clamped);
        } catch (_) {}
      }
    };

    emitPct(2);
    var Tesseract = await loadTesseract();
    emitPct(10);

    var tessOptions = {
      langPath: window.location.origin + '/api/studio/tessdata',
      gzip: true,
      logger: function (msg) {
        if (!msg || typeof msg !== 'object') return;
        var p = typeof msg.progress === 'number' && isFinite(msg.progress) ? clamp(msg.progress, 0, 1) : 0;
        var status = String(msg.status || '').toLowerCase();
        if (status.indexOf('loading tesseract core') !== -1) {
          emitPct(10 + p * 12);
        } else if (status.indexOf('initializing tesseract') !== -1) {
          emitPct(22 + p * 8);
        } else if (status.indexOf('loading language') !== -1) {
          emitPct(30 + p * 22);
        } else if (status.indexOf('initializing api') !== -1) {
          emitPct(52 + p * 6);
        } else if (status.indexOf('recognizing text') !== -1) {
          emitPct(58 + p * 41);
        } else if (p > 0) {
          emitPct(10 + p * 85);
        }
      }
    };

    var result;
    if (typeof Tesseract.createWorker === 'function') {
      var worker = await Tesseract.createWorker(targetLang, 1, tessOptions);
      try {
        result = await worker.recognize(imageSource);
      } finally {
        try {
          await worker.terminate();
        } catch (_) {}
      }
    } else {
      result = await Tesseract.recognize(imageSource, targetLang, tessOptions);
    }

    emitPct(100);
    var text =
      result && result.data && typeof result.data.text === 'string' ? result.data.text : '';
    return text.replace(/\r\n/g, '\n').trim();
  }

  function cloneIceServers(list) {
    return list.map(function (entry) {
      var copy = {
        urls: Array.isArray(entry.urls) ? entry.urls.slice() : entry.urls
      };
      if (typeof entry.username === 'string') copy.username = entry.username;
      if (typeof entry.credential === 'string') copy.credential = entry.credential;
      return copy;
    });
  }

  function getIceServers() {
    if (iceServersCache) {
      return Promise.resolve(cloneIceServers(iceServersCache));
    }
    if (iceServersPromise) {
      return iceServersPromise.then(cloneIceServers);
    }
    iceServersPromise = fetch('/api/webrtc/ice', {
      method: 'GET',
      headers: { accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && Array.isArray(data.iceServers) && data.iceServers.length > 0) {
          iceServersCache = data.iceServers;
          return iceServersCache;
        }
        return DEFAULT_ICE_SERVERS;
      })
      .catch(function () {
        iceServersPromise = null;
        return DEFAULT_ICE_SERVERS;
      });
    return iceServersPromise.then(cloneIceServers);
  }

  async function sourceToFullResCanvas(source) {
    if (!source) {
      throw new Error('STUDIO_AI.removeBackground: не передано изображение');
    }
    if (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) {
      if (!source.width || !source.height) {
        throw new Error('STUDIO_AI.removeBackground: пустой холст');
      }
      var copyCanvas = document.createElement('canvas');
      copyCanvas.width = source.width;
      copyCanvas.height = source.height;
      var copyCtx = copyCanvas.getContext('2d');
      if (!copyCtx) throw new Error('Контекст Canvas 2D недоступен');
      copyCtx.drawImage(source, 0, 0);
      return copyCanvas;
    }
    if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) {
      if (!source.complete || !source.naturalWidth) {
        if (typeof source.decode === 'function') {
          await source.decode();
        } else {
          await new Promise(function (resolve, reject) {
            source.addEventListener('load', resolve, { once: true });
            source.addEventListener(
              'error',
              function () {
                reject(new Error('Не удалось загрузить изображение'));
              },
              { once: true }
            );
          });
        }
      }
      var iw = source.naturalWidth || source.width;
      var ih = source.naturalHeight || source.height;
      if (!iw || !ih) {
        throw new Error('STUDIO_AI.removeBackground: нулевой размер изображения');
      }
      var imgCanvas = document.createElement('canvas');
      imgCanvas.width = iw;
      imgCanvas.height = ih;
      var imgCtx = imgCanvas.getContext('2d');
      if (!imgCtx) throw new Error('Контекст Canvas 2D недоступен');
      imgCtx.drawImage(source, 0, 0, iw, ih);
      return imgCanvas;
    }

    var objectUrl = null;
    var urlStr = '';
    if (typeof Blob !== 'undefined' && source instanceof Blob) {
      objectUrl = URL.createObjectURL(source);
      urlStr = objectUrl;
    } else if (typeof source === 'string' && source.trim().length > 0) {
      urlStr = source.trim();
    } else {
      throw new Error('STUDIO_AI.removeBackground: неподдерживаемый источник изображения');
    }

    try {
      var loadedImg = await new Promise(function (resolve, reject) {
        var img = new Image();
        if (!/^data:|^blob:/i.test(urlStr)) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = function () {
          resolve(img);
        };
        img.onerror = function () {
          reject(new Error('Не удалось декодировать изображение для удаления фона'));
        };
        img.src = urlStr;
      });
      var lw = loadedImg.naturalWidth || loadedImg.width;
      var lh = loadedImg.naturalHeight || loadedImg.height;
      if (!lw || !lh) {
        throw new Error('STUDIO_AI.removeBackground: пустое изображение');
      }
      var out = document.createElement('canvas');
      out.width = lw;
      out.height = lh;
      var outCtx = out.getContext('2d');
      if (!outCtx) throw new Error('Контекст Canvas 2D недоступен');
      outCtx.drawImage(loadedImg, 0, 0, lw, lh);
      return out;
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    }
  }

  function makeBgProgressHandler(modelId, fileProgress) {
    return function (info) {
      if (!activeBgProgressCb || !info || typeof info !== 'object') return;
      if (info.status === 'ready') {
        activeBgProgressCb({ stage: 'load', pct: 74, model: modelId, status: 'ready' });
        return;
      }
      var fileKey = String(info.file || info.name || 'model');
      if (typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
        fileProgress[fileKey] = { loaded: info.loaded, total: info.total };
        var sumLoaded = 0;
        var sumTotal = 0;
        var keys = Object.keys(fileProgress);
        for (var i = 0; i < keys.length; i += 1) {
          sumLoaded += fileProgress[keys[i]].loaded;
          sumTotal += fileProgress[keys[i]].total;
        }
        var ratio = sumTotal > 0 ? clamp(sumLoaded / sumTotal, 0, 1) : 0;
        activeBgProgressCb({
          stage: 'load',
          pct: Math.round(12 + ratio * 60),
          model: modelId,
          status: String(info.status || 'progress'),
          file: fileKey
        });
      } else if (typeof info.progress === 'number' && isFinite(info.progress)) {
        var p = clamp(info.progress, 0, 100) / 100;
        activeBgProgressCb({
          stage: 'load',
          pct: Math.round(12 + p * 60),
          model: modelId,
          status: String(info.status || 'progress'),
          file: fileKey
        });
      }
    };
  }

  function getBgRemovalState(onLoadProgress) {
    activeBgProgressCb = onLoadProgress || null;
    if (bgRemovalPromise) {
      return bgRemovalPromise;
    }

    bgRemovalPromise = (async function () {
      var mod = await loadTransformersModule();
      if (!mod || !mod.AutoModel || !mod.AutoProcessor || !mod.RawImage) {
        throw new Error('API AutoModel / AutoProcessor недоступен в @huggingface/transformers');
      }

      try {
        var primaryProgress = Object.create(null);
        var primaryCb = makeBgProgressHandler(RMBG_PRIMARY_MODEL_ID, primaryProgress);
        var rmbgModel = await mod.AutoModel.from_pretrained(RMBG_PRIMARY_MODEL_ID, {
          config: { model_type: 'custom' },
          dtype: 'q8',
          progress_callback: primaryCb
        });
        var rmbgProcessor = await mod.AutoProcessor.from_pretrained(RMBG_PRIMARY_MODEL_ID);
        bgRemovalReady = true;
        return {
          mod: mod,
          model: rmbgModel,
          processor: rmbgProcessor,
          modelId: RMBG_PRIMARY_MODEL_ID
        };
      } catch (_) {
        // Automatic fallback to Xenova/modnet if RMBG-1.4 fails to load
        var fallbackProgress = Object.create(null);
        var fallbackCb = makeBgProgressHandler(RMBG_FALLBACK_MODEL_ID, fallbackProgress);
        var modnetModel;
        try {
          modnetModel = await mod.AutoModel.from_pretrained(RMBG_FALLBACK_MODEL_ID, {
            dtype: 'q8',
            progress_callback: fallbackCb
          });
        } catch (__) {
          modnetModel = await mod.AutoModel.from_pretrained(RMBG_FALLBACK_MODEL_ID, {
            dtype: 'fp32',
            progress_callback: fallbackCb
          });
        }
        var modnetProcessor = await mod.AutoProcessor.from_pretrained(RMBG_FALLBACK_MODEL_ID);
        bgRemovalReady = true;
        return {
          mod: mod,
          model: modnetModel,
          processor: modnetProcessor,
          modelId: RMBG_FALLBACK_MODEL_ID
        };
      }
    })().catch(function (err) {
      bgRemovalPromise = null;
      bgRemovalReady = false;
      throw err;
    });

    return bgRemovalPromise;
  }

  function applyAlphaMatteToCanvas(srcCanvas, outTensor) {
    var dims = outTensor && outTensor.dims ? outTensor.dims : null;
    var data = outTensor && outTensor.data ? outTensor.data : null;
    if (!dims || dims.length < 2 || !data || !data.length) {
      throw new Error('Модель удаления фона вернула некорректный тензор маски');
    }
    var maskH = Number(dims[dims.length - 2]);
    var maskW = Number(dims[dims.length - 1]);
    var pixelCount = maskW * maskH;
    if (!maskW || !maskH || data.length < pixelCount) {
      throw new Error('Некорректные размеры маски удаления фона');
    }

    var minVal = Infinity;
    var maxVal = -Infinity;
    for (var k = 0; k < pixelCount; k += 1) {
      var v0 = data[k];
      if (v0 < minVal) minVal = v0;
      if (v0 > maxVal) maxVal = v0;
    }
    var useSigmoid = minVal < -0.5 || maxVal > 1.5;

    var maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskW;
    maskCanvas.height = maskH;
    try {
      var maskCtx = maskCanvas.getContext('2d');
      if (!maskCtx) throw new Error('Контекст Canvas 2D недоступен');

      var maskImg = maskCtx.createImageData(maskW, maskH);
      var dst = maskImg.data;
      for (var i = 0; i < pixelCount; i += 1) {
        var raw = data[i];
        var prob = useSigmoid ? 1 / (1 + Math.exp(-raw)) : clamp(raw, 0, 1);
        var off = i * 4;
        dst[off] = 255;
        dst[off + 1] = 255;
        dst[off + 2] = 255;
        dst[off + 3] = Math.round(prob * 255);
      }
      maskCtx.putImageData(maskImg, 0, 0);

      var origW = srcCanvas.width;
      var origH = srcCanvas.height;
      var outCanvas = document.createElement('canvas');
      outCanvas.width = origW;
      outCanvas.height = origH;
      var outCtx = outCanvas.getContext('2d');
      if (!outCtx) throw new Error('Контекст Canvas 2D недоступен');

      outCtx.drawImage(srcCanvas, 0, 0, origW, origH);
      outCtx.save();
      outCtx.globalCompositeOperation = 'destination-in';
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(maskCanvas, 0, 0, origW, origH);
      outCtx.restore();

      return outCanvas;
    } finally {
      maskCanvas.width = 0;
      maskCanvas.height = 0;
    }
  }

  async function removeBackground(source, opts) {
    var options = opts && typeof opts === 'object' ? opts : {};
    var onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
    var skipBlob = options.skipBlob === true;
    var emit = function (info) {
      if (!onProgress) return;
      try {
        onProgress(info);
      } catch (_) {}
    };

    emit({ stage: 'prepare', pct: 5 });
    var srcCanvas = await sourceToFullResCanvas(source);
    var origW = srcCanvas.width;
    var origH = srcCanvas.height;

    try {
      var wasReady = bgRemovalReady;
      if (!wasReady) {
        emit({ stage: 'load', pct: 10, model: RMBG_PRIMARY_MODEL_ID });
      }

      var state;
      try {
        state = await getBgRemovalState(function (info) {
          emit(info);
        });
      } finally {
        activeBgProgressCb = null;
      }

      emit({ stage: 'segment', pct: wasReady ? 35 : 78, model: state.modelId });

      var rawImage = state.mod.RawImage.fromCanvas(srcCanvas);
      var processed = await state.processor(rawImage);
      var inputTensor =
        processed.pixel_values || processed.input || processed[Object.keys(processed)[0]];
      var modelArgs =
        state.modelId === RMBG_PRIMARY_MODEL_ID ? { input: inputTensor } : processed;
      var modelOut = await state.model(modelArgs);
      var outTensor =
        modelOut.output ||
        modelOut.alphas ||
        modelOut.logits ||
        modelOut[Object.keys(modelOut)[0]];

      emit({ stage: 'compose', pct: 90, model: state.modelId });
      var outCanvas = applyAlphaMatteToCanvas(srcCanvas, outTensor);

      srcCanvas.width = 0;
      srcCanvas.height = 0;

      var blob = null;
      if (!skipBlob) {
        blob = await new Promise(function (resolve, reject) {
          outCanvas.toBlob(function (b) {
            if (b) resolve(b);
            else reject(new Error('Не удалось сформировать PNG после удаления фона'));
          }, 'image/png');
        });
      }

      emit({ stage: 'done', pct: 100, model: state.modelId });
      return {
        canvas: outCanvas,
        blob: blob,
        width: origW,
        height: origH,
        model: state.modelId
      };
    } finally {
      srcCanvas.width = 0;
      srcCanvas.height = 0;
    }
  }

  function generateImageUrl(prompt, opts) {
    var cleanPrompt = String(prompt == null ? '' : prompt).trim() || 'abstract digital art';
    var options = opts && typeof opts === 'object' ? opts : {};
    var w =
      options.width != null && isFinite(Number(options.width))
        ? Math.round(clamp(Number(options.width), 64, 2048))
        : 1024;
    var h =
      options.height != null && isFinite(Number(options.height))
        ? Math.round(clamp(Number(options.height), 64, 2048))
        : 1024;
    var seed =
      options.seed != null && isFinite(Number(options.seed))
        ? Math.abs(Math.floor(Number(options.seed)))
        : Math.floor(Math.random() * 1000000000) + 1;

    return (
      'https://image.pollinations.ai/prompt/' +
      encodeURIComponent(cleanPrompt) +
      '?width=' +
      w +
      '&height=' +
      h +
      '&nologo=true&seed=' +
      seed
    );
  }

  async function rewriteText(text, mode) {
    var cleaned = String(text == null ? '' : text).trim();
    if (!cleaned) {
      throw new Error('Введите текст для обработки ИИ.');
    }

    var targetMode = String(mode || 'improve').trim();
    var response = await fetch('/api/studio/ai/text', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: cleaned,
        mode: targetMode
      })
    });

    var payload = null;
    try {
      payload = await response.json();
    } catch (_) {}

    if (!response.ok) {
      var errMsg =
        (payload && (payload.error || payload.message)) ||
        'Ошибка ИИ-сервиса (HTTP ' + response.status + ')';
      throw new Error(String(errMsg));
    }

    var resultText =
      payload && typeof payload.result === 'string'
        ? payload.result.trim()
        : payload && typeof payload.text === 'string'
          ? payload.text.trim()
          : '';

    if (!resultText) {
      throw new Error('ИИ вернул пустой ответ.');
    }

    return resultText;
  }

  function findHighlightPeaks(audioBuffer, opts) {
    if (
      !audioBuffer ||
      typeof audioBuffer.getChannelData !== 'function' ||
      !audioBuffer.length ||
      !audioBuffer.sampleRate
    ) {
      return [];
    }

    var sampleRate = audioBuffer.sampleRate;
    var totalSamples = audioBuffer.length;
    var duration =
      audioBuffer.duration && isFinite(audioBuffer.duration)
        ? audioBuffer.duration
        : totalSamples / sampleRate;
    if (duration <= 0) return [];

    var options = opts && typeof opts === 'object' ? opts : {};
    var requestedClipSec =
      options.clipSec != null && isFinite(Number(options.clipSec))
        ? Math.max(1, Number(options.clipSec))
        : 15;
    var maxClips =
      options.maxClips != null && isFinite(Number(options.maxClips))
        ? Math.round(clamp(Number(options.maxClips), 1, 30))
        : 5;

    var winSec = 0.25;
    var winSamples = Math.max(1, Math.floor(sampleRate * winSec));
    var numWindows = Math.max(1, Math.ceil(totalSamples / winSamples));
    var stride = Math.max(1, Math.floor(winSamples / 2000));

    var numCh = Math.min(Math.max(1, audioBuffer.numberOfChannels || 1), 2);
    var channels = [];
    for (var c = 0; c < numCh; c += 1) {
      channels.push(audioBuffer.getChannelData(c));
    }

    var rmsArr = new Float32Array(numWindows);
    var peakArr = new Float32Array(numWindows);
    var maxRms = 0;
    var maxPeak = 0;
    var rmsSum = 0;

    for (var w = 0; w < numWindows; w += 1) {
      var sStart = w * winSamples;
      var sEnd = Math.min(totalSamples, sStart + winSamples);
      var sumSq = 0;
      var localPeak = 0;
      var count = 0;

      for (var i = sStart; i < sEnd; i += stride) {
        var amp = 0;
        for (var ch = 0; ch < numCh; ch += 1) {
          amp += channels[ch][i];
        }
        amp /= numCh;
        var absAmp = amp < 0 ? -amp : amp;
        sumSq += amp * amp;
        if (absAmp > localPeak) localPeak = absAmp;
        count += 1;
      }

      var rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
      rmsArr[w] = rms;
      peakArr[w] = localPeak;
      rmsSum += rms;
      if (rms > maxRms) maxRms = rms;
      if (localPeak > maxPeak) maxPeak = localPeak;
    }

    if (maxRms < 1e-5) {
      return [];
    }

    var meanRms = rmsSum / numWindows;
    var varSum = 0;
    for (var v = 0; v < numWindows; v += 1) {
      var diff = rmsArr[v] - meanRms;
      varSum += diff * diff;
    }
    var stdRms = Math.sqrt(varSum / numWindows);

    // Prefix sum of RMS for fast O(1) local context baseline (+/- 3s)
    var rmsPrefix = new Float64Array(numWindows + 1);
    for (var p = 0; p < numWindows; p += 1) {
      rmsPrefix[p + 1] = rmsPrefix[p] + rmsArr[p];
    }

    var contextRadius = 12; // 12 * 0.25s = 3s each side
    var rawExcitement = new Float32Array(numWindows);

    for (var k = 0; k < numWindows; k += 1) {
      var rmsNorm = rmsArr[k] / maxRms;
      var peakNorm = maxPeak > 1e-6 ? peakArr[k] / maxPeak : 0;
      var prevRms = k > 0 ? rmsArr[k - 1] : rmsArr[k];
      var onsetNorm = clamp((rmsArr[k] - prevRms) / maxRms, 0, 1);

      var ctxLo = Math.max(0, k - contextRadius);
      var ctxHi = Math.min(numWindows, k + contextRadius + 1);
      var localAvg = (rmsPrefix[ctxHi] - rmsPrefix[ctxLo]) / Math.max(1, ctxHi - ctxLo);
      var localContrast = clamp((rmsArr[k] - localAvg) / (stdRms + 1e-4), 0, 3) / 3;

      rawExcitement[k] =
        0.5 * rmsNorm + 0.25 * onsetNorm + 0.15 * localContrast + 0.1 * peakNorm;
    }

    // 3-window smoothing [0.25, 0.5, 0.25] to suppress isolated 1-frame pops
    var smoothExcitement = new Float32Array(numWindows);
    for (var s = 0; s < numWindows; s += 1) {
      var left = s > 0 ? rawExcitement[s - 1] : rawExcitement[s];
      var mid = rawExcitement[s];
      var right = s + 1 < numWindows ? rawExcitement[s + 1] : rawExcitement[s];
      smoothExcitement[s] = 0.25 * left + 0.5 * mid + 0.25 * right;
    }

    // Short track: return a single full-track highlight around the strongest peak
    if (duration <= requestedClipSec) {
      var bestIdx = 0;
      var bestVal = -1;
      for (var b = 0; b < numWindows; b += 1) {
        if (smoothExcitement[b] > bestVal) {
          bestVal = smoothExcitement[b];
          bestIdx = b;
        }
      }
      var bestPeakSec = clamp((bestIdx + 0.5) * winSec, 0, duration);
      return [
        {
          startSec: 0,
          endSec: round2(duration),
          score: round3(clamp(bestVal, 0, 1)),
          peakSec: round2(bestPeakSec)
        }
      ];
    }

    var excPrefix = new Float64Array(numWindows + 1);
    for (var e = 0; e < numWindows; e += 1) {
      excPrefix[e + 1] = excPrefix[e] + smoothExcitement[e];
    }

    var clipSec = Math.min(duration, requestedClipSec);
    var leadRatio = 0.35; // 35% build-up before peak, 65% climax + reaction
    var candidates = new Array(numWindows);
    var maxCandidateScore = 0;

    for (var idx = 0; idx < numWindows; idx += 1) {
      var peakSec = clamp((idx + 0.5) * winSec, 0, duration);
      var startSec = peakSec - clipSec * leadRatio;
      var endSec = startSec + clipSec;
      if (startSec < 0) {
        startSec = 0;
        endSec = clipSec;
      } else if (endSec > duration) {
        endSec = duration;
        startSec = Math.max(0, duration - clipSec);
      }

      var wStart = Math.max(0, Math.floor(startSec / winSec));
      var wEnd = Math.min(numWindows, Math.max(wStart + 1, Math.ceil(endSec / winSec)));
      var clipAvg = (excPrefix[wEnd] - excPrefix[wStart]) / Math.max(1, wEnd - wStart);
      var combined = 0.65 * smoothExcitement[idx] + 0.35 * clipAvg;
      if (combined > maxCandidateScore) maxCandidateScore = combined;

      candidates[idx] = {
        startSec: round2(startSec),
        endSec: round2(endSec),
        peakSec: round2(peakSec),
        rawScore: combined
      };
    }

    candidates.sort(function (a, b) {
      return b.rawScore - a.rawScore;
    });

    var scoreScale = Math.max(maxCandidateScore, 0.5);
    var selected = [];

    for (var m = 0; m < candidates.length && selected.length < maxClips; m += 1) {
      var cand = candidates[m];
      if (cand.rawScore <= 0) break;

      var overlaps = false;
      for (var t = 0; t < selected.length; t += 1) {
        var existing = selected[t];
        if (cand.startSec < existing.endSec && cand.endSec > existing.startSec) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      selected.push({
        startSec: cand.startSec,
        endSec: cand.endSec,
        score: round3(clamp(cand.rawScore / scoreScale, 0, 1)),
        peakSec: cand.peakSec
      });
    }

    return selected;
  }

  window.STUDIO_AI = {
    transcribeAudioBuffer: transcribeAudioBuffer,
    ocrImage: ocrImage,
    removeBackground: removeBackground,
    getIceServers: getIceServers,
    generateImageUrl: generateImageUrl,
    rewriteText: rewriteText,
    findHighlightPeaks: findHighlightPeaks
  };
})();`;
