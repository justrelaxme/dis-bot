import vm from 'node:vm';
import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KRILLION_BASE_PROMPTS, KRILLION_PROMPTS, KRILLION_PROMPTS_BY_ID } from '../../../src/modules/web/krillion-data.js';
import { EXTRA2_RAW_PROMPTS } from '../../../src/modules/web/krillion-data-extra2.js';
import {
  bracketForScore,
  buildDiscordShareText,
  evaluateKrillionAnswer,
  evaluateKrillionAnswerSmart,
  getDailyPrompts,
  matchesPromptConstraint,
  normalizeAnswer,
  resolveMultiplayerRound,
  selectPromptsForRun,
} from '../../../src/modules/web/krillion-engine.js';
import { KRILLION_CLIENT_SCRIPT, renderKrillionPage } from '../../../src/modules/web/krillion-page.js';
import { generateProceduralPrompts } from '../../../src/modules/web/krillion-procedural.js';
import { KrillionRoomManager, sanitizeRoomId } from '../../../src/modules/web/krillion-rooms.js';
import { registerKrillionRoutes } from '../../../src/modules/web/krillion-routes.js';
import { clearWikiCache, verifyAnswerWithWikipedia, WIKI_CATEGORY_RULES } from '../../../src/modules/web/krillion-wiki.js';

describe('Krillion: The Daily Dive — engine, multiplayer rooms & routes', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearWikiCache();
  });

  it('has 1,250+ total validated prompts (101 base + procedural) where every prompt has balanced 6 tiers, valid constraints & wiki rules', () => {
    expect(KRILLION_BASE_PROMPTS.length).toBeGreaterThanOrEqual(101);
    expect(KRILLION_PROMPTS.length).toBeGreaterThanOrEqual(1250);
    expect(KRILLION_PROMPTS.length).toBeLessThanOrEqual(3500);
    expect(EXTRA2_RAW_PROMPTS.length).toBe(35);

    const uniqueIds = new Set(KRILLION_PROMPTS.map((p) => p.id));
    expect(uniqueIds.size).toBe(KRILLION_PROMPTS.length);
    expect(KRILLION_PROMPTS_BY_ID.size).toBe(KRILLION_PROMPTS.length);

    let totalBaseAnswers = 0;
    let proceduralCount = 0;
    const baseIds = new Set(KRILLION_BASE_PROMPTS.map((p) => p.id));

    for (const p of KRILLION_PROMPTS) {
      expect(p.id.length).toBeLessThanOrEqual(64);
      const tiers = new Set(p.answers.map((a) => a.tier));
      expect(tiers.has('plankton')).toBe(true);
      expect(tiers.has('too_clever')).toBe(true);
      expect(tiers.has('schooler')).toBe(true);
      expect(tiers.has('rare')).toBe(true);
      expect(tiers.has('deep_cut')).toBe(true);
      expect(tiers.has('krillion')).toBe(true);

      if (p.isProcedural) {
        proceduralCount++;
        expect(p.answers.length).toBeGreaterThanOrEqual(5);
        expect(p.baseId).toBeDefined();
        expect(baseIds.has(p.baseId!)).toBe(true);
        expect(WIKI_CATEGORY_RULES[p.baseId!]).toBeDefined();
        expect(p.constraint).toBeDefined();
        for (const ans of p.answers) {
          const check = matchesPromptConstraint(ans.canonical, p.constraint);
          expect(check.ok, `prompt ${p.id} answer "${ans.canonical}" failed constraint: ${check.reason}`).toBe(true);
        }
      } else {
        expect(p.answers.length).toBeGreaterThanOrEqual(12);
        expect(WIKI_CATEGORY_RULES[p.id]).toBeDefined();
        totalBaseAnswers += p.answers.length;
      }
    }

    expect(proceduralCount).toBeGreaterThanOrEqual(1150);
    expect(totalBaseAnswers).toBeGreaterThan(3500);

    // Procedural generation stays deterministic and fast
    const t0 = performance.now();
    const regenerated = generateProceduralPrompts(KRILLION_BASE_PROMPTS);
    const elapsedMs = performance.now() - t0;
    expect(regenerated.length).toBe(proceduralCount);
    expect(elapsedMs).toBeLessThan(200);

    // Every new extra2 prompt must have at least 18 rich answers, and ru-city 100+ cities
    for (const raw of EXTRA2_RAW_PROMPTS) {
      const prompt = KRILLION_PROMPTS_BY_ID.get(raw.id);
      expect(prompt).toBeDefined();
      expect(prompt!.answers.length).toBeGreaterThanOrEqual(18);
    }
    expect(KRILLION_PROMPTS_BY_ID.get('ru-city')!.answers.length).toBeGreaterThanOrEqual(100);
  });

  it('enforces procedural constraints on local answers, fuzzy matching, and Wikipedia fallback with clear Russian reasons', async () => {
    // Direct constraint helper checks
    expect(matchesPromptConstraint('Казань', { kind: 'starts_with', letter: 'к' }).ok).toBe(true);
    expect(matchesPromptConstraint('Ёшкар-Ола', { kind: 'starts_with', letter: 'е' }).ok).toBe(true);
    expect(matchesPromptConstraint('Мерседес', { kind: 'starts_with', letter: 'm' }).ok).toBe(true);
    expect(matchesPromptConstraint('France', { kind: 'starts_with', letter: 'ф' }).ok).toBe(true);

    const wrongStart = matchesPromptConstraint('Москва', { kind: 'starts_with', letter: 'к' });
    expect(wrongStart.ok).toBe(false);
    expect(wrongStart.reason).toBe('Ответ должен начинаться на букву «К»!');

    const wrongEnd = matchesPromptConstraint('Казань', { kind: 'ends_with', letter: 'к' });
    expect(wrongEnd.ok).toBe(false);
    expect(wrongEnd.reason).toBe('Ответ должен заканчиваться на букву «К»!');

    const tooShort = matchesPromptConstraint('Омск', { kind: 'min_length', chars: 9 });
    expect(tooShort.ok).toBe(false);
    expect(tooShort.reason).toBe('Ответ должен быть не короче 9 букв!');

    const tooLong = matchesPromptConstraint('Москва', { kind: 'max_length', chars: 5 });
    expect(tooLong.ok).toBe(false);
    expect(tooLong.reason).toBe('Ответ должен быть короче 6 букв!');

    const singleWord = matchesPromptConstraint('Казань', { kind: 'multi_word' });
    expect(singleWord.ok).toBe(false);
    expect(singleWord.reason).toBe('Ответ должен быть из 2+ слов!');
    expect(matchesPromptConstraint('Нижний Новгород', { kind: 'multi_word' }).ok).toBe(true);
    expect(matchesPromptConstraint('Санкт-Петербург', { kind: 'multi_word' }).ok).toBe(true);

    // Local evaluation on procedural starts_with prompt
    const cityK = KRILLION_PROMPTS_BY_ID.get('ru-city__sw_ru_k');
    expect(cityK).toBeDefined();
    const okCity = evaluateKrillionAnswer('ru-city__sw_ru_k', 'Казань');
    expect(okCity.matched).toBe(true);
    expect(okCity.canonical).toBe('Казань');

    const badCity = evaluateKrillionAnswer('ru-city__sw_ru_k', 'Москва');
    expect(badCity.matched).toBe(false);
    expect(badCity.constraintReason).toBe('Ответ должен начинаться на букву «К»!');
    expect(badCity.feedback).toBe('Ответ должен начинаться на букву «К»!');

    // Anti-cross-letter fuzzy guard: "Омск" (1 edit from "Томск") must NOT fuzzy-match on letter "Т"!
    const cityT = KRILLION_PROMPTS_BY_ID.get('ru-city__sw_ru_t');
    expect(cityT).toBeDefined();
    const omskOnT = evaluateKrillionAnswer('ru-city__sw_ru_t', 'Омск');
    expect(omskOnT.matched).toBe(false);
    expect(omskOnT.feedback).toBe('Ответ должен начинаться на букву «Т»!');

    // RU alias on EN canonical procedural prompt ("Мерседес" -> "Mercedes" on car-brand__sw_m)
    const carM = KRILLION_PROMPTS_BY_ID.get('car-brand__sw_m');
    expect(carM).toBeDefined();
    const mercRu = evaluateKrillionAnswer('car-brand__sw_m', 'Мерседес');
    expect(mercRu.matched).toBe(true);
    expect(mercRu.canonical).toBe('Mercedes');

    // Length & multi-word procedural prompts enforce rules cleanly
    expect(KRILLION_PROMPTS_BY_ID.get('ru-city__max_5')).toBeDefined();
    const shortCityOk = evaluateKrillionAnswer('ru-city__max_5', 'Омск');
    expect(shortCityOk.matched).toBe(true);
    const shortCityFail = evaluateKrillionAnswer('ru-city__max_5', 'Москва');
    expect(shortCityFail.matched).toBe(false);
    expect(shortCityFail.feedback).toBe('Ответ должен быть короче 6 букв!');

    expect(KRILLION_PROMPTS_BY_ID.get('ru-city__min_9')).toBeDefined();
    const longCityFail = evaluateKrillionAnswer('ru-city__min_9', 'Омск');
    expect(longCityFail.matched).toBe(false);
    expect(longCityFail.feedback).toBe('Ответ должен быть не короче 9 букв!');

    expect(KRILLION_PROMPTS_BY_ID.get('ru-city__mw')).toBeDefined();
    const mwCityFail = evaluateKrillionAnswer('ru-city__mw', 'Казань');
    expect(mwCityFail.matched).toBe(false);
    expect(mwCityFail.feedback).toBe('Ответ должен быть из 2+ слов!');
    const mwCityOk = evaluateKrillionAnswer('ru-city__mw', 'Нижний Новгород');
    expect(mwCityOk.matched).toBe(true);

    // Wikipedia fallback inherits baseId rule AND enforces constraint!
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes(encodeURIComponent('Autobianchi'))) {
        return new Response(
          JSON.stringify({
            query: {
              search: [
                {
                  title: 'Autobianchi (автомобили)',
                  snippet: '<b>Autobianchi</b> — итальянский автопроизводитель, выпускавший компактные автомобили.',
                },
              ],
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ query: { search: [] } }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    // Wrong letter ("Autobianchi" on car-brand__sw_m) is rejected cleanly WITHOUT calling Wikipedia
    const wrongLetterWiki = await evaluateKrillionAnswerSmart('car-brand__sw_m', 'Autobianchi');
    expect(wrongLetterWiki.matched).toBe(false);
    expect(wrongLetterWiki.feedback).toBe('Ответ должен начинаться на букву «M»!');
    expect(fetchMock).toHaveBeenCalledTimes(0);

    // Matching letter ("Autobianchi" on car-brand__sw_a) passes via inherited car-brand Wikipedia rule!
    const carA = KRILLION_PROMPTS_BY_ID.get('car-brand__sw_a');
    expect(carA).toBeDefined();
    const rightLetterWiki = await evaluateKrillionAnswerSmart('car-brand__sw_a', 'Autobianchi');
    expect(rightLetterWiki.matched).toBe(true);
    expect(rightLetterWiki.wikiVerified).toBe(true);
    expect(rightLetterWiki.canonical).toBe('Autobianchi');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('matches enriched Russian/Soviet/CIS/Chinese car brands including Иж, ИжАвто and izh', () => {
    for (const alias of ['Иж', 'ижавто', 'izh']) {
      const res = evaluateKrillionAnswer('car-brand', alias);
      expect(res.matched).toBe(true);
      expect(res.canonical).toBe('Иж');
      expect(res.depth).toBeGreaterThanOrEqual(600);
    }

    for (const brand of [
      'КамАЗ', 'МАЗ', 'ЗиЛ', 'БелАЗ', 'ПАЗ', 'ЛиАЗ', 'ЛуАЗ', 'РАФ', 'ЕрАЗ', 'ТагАЗ',
      'Волга', 'Чайка', 'Жигули', 'Ока', 'Daewoo', 'Ravon', 'Rover', 'Datsun', 'Lifan',
      'Jetour', 'Jaecoo', 'BAIC', 'Kaiyi', 'Sollers', 'Evolute', 'Avatr', 'Lynk & Co',
      'Ora', 'Wey', 'Aito', 'RAM', 'Lucid', 'Rivian',
    ]) {
      const res = evaluateKrillionAnswer('car-brand', brand);
      expect(res.matched, `expected car-brand to match "${brand}"`).toBe(true);
    }
  });

  it('verifies obscure valid answers via Wikipedia Smart Verifier with disambiguation retry, caching & offline safety', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      // 1st query hits disambiguation page
      if (url.includes(encodeURIComponent('Autobianchi')) && !url.includes(encodeURIComponent('автомобиль'))) {
        return new Response(
          JSON.stringify({
            query: {
              search: [{ title: 'Autobianchi (значения)', snippet: 'Autobianchi может означать несколько значений.' }],
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      // 2nd query with context hint hits the real car manufacturer
      if (url.includes(encodeURIComponent('Autobianchi'))) {
        return new Response(
          JSON.stringify({
            query: {
              search: [
                {
                  title: 'Autobianchi (автомобили)',
                  snippet: '<b>Autobianchi</b> — итальянский автопроизводитель, выпускавший компактные автомобили.',
                },
              ],
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      // Unrelated article should be rejected by category rules
      return new Response(
        JSON.stringify({
          query: {
            search: [{ title: 'Квантовый бутерброд', snippet: 'Вымышленная кулинарная закуска из фантастического рассказа.' }],
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const wikiRes = await evaluateKrillionAnswerSmart('car-brand', 'Autobianchi');
    expect(wikiRes.matched).toBe(true);
    expect(wikiRes.wikiVerified).toBe(true);
    expect(wikiRes.canonical).toBe('Autobianchi');
    expect(wikiRes.tier).toBe('krillion');
    expect(wikiRes.depth).toBe(1000);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // 2nd call hits 24h TTL cache with zero extra fetch calls
    const cachedRes = await evaluateKrillionAnswerSmart('car-brand', 'autobianchi');
    expect(cachedRes.matched).toBe(true);
    expect(cachedRes.wikiVerified).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Unrelated page is rejected
    const badRes = await evaluateKrillionAnswerSmart('car-brand', 'Квантовый бутерброд');
    expect(badRes.matched).toBe(false);

    // Offline / network failure returns null safely without throwing
    clearWikiCache();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network down'); }));
    const offline = await verifyAnswerWithWikipedia('car-brand', 'Autobianchi');
    expect(offline).toBeNull();
  });

  it('normalizes Russian/English input, handles fuzzy typos, and scores all rarity tiers properly', () => {
    expect(normalizeAnswer('  Ёжик — «Остров»  ')).toBe('ежик остров');
    expect(normalizeAnswer('The Black Sea')).toBe('black sea');

    const plankton = evaluateKrillionAnswer('eu-country', 'Франция');
    expect(plankton.matched).toBe(true);
    expect(plankton.tier).toBe('plankton');
    expect(plankton.depth).toBe(100);

    const trap = evaluateKrillionAnswer('eu-country', 'Лихтенштейн');
    expect(trap.matched).toBe(true);
    expect(trap.tier).toBe('too_clever');
    expect(trap.depth).toBe(150);

    // Fair 1-letter typo tolerance
    const fuzzy = evaluateKrillionAnswer('eu-country', 'Лихтенштей');
    expect(fuzzy.matched).toBe(true);
    expect(fuzzy.fuzzyCorrected).toBe(true);
    expect(fuzzy.canonical).toBe('Лихтенштейн');

    // English alias + Dota slang
    const dotaSlang = evaluateKrillionAnswer('dota2-hero', 'пудж');
    expect(dotaSlang.matched).toBe(true);
    expect(dotaSlang.canonical).toBe('Pudge');
    expect(dotaSlang.tier).toBe('plankton');

    const krillionGem = evaluateKrillionAnswer('chem-element', 'Празеодим');
    expect(krillionGem.matched).toBe(true);
    expect(krillionGem.tier).toBe('krillion');
    expect(krillionGem.depth).toBe(1000);

    const miss = evaluateKrillionAnswer('eu-country', 'Атлантида несуществующая');
    expect(miss.matched).toBe(false);
    expect(miss.tier).toBe('miss');
    expect(miss.depth).toBe(0);
  });

  it('dynamically elevates an overused rare answer into a server trap when community spams it', () => {
    const live = new Map<string, number>([
      [normalizeAnswer('Празеодим'), 6],
      [normalizeAnswer('Золото'), 4],
    ]);
    const res = evaluateKrillionAnswer('chem-element', 'Празеодим', live);
    expect(res.matched).toBe(true);
    expect(res.tier).toBe('too_clever');
    expect(res.feedback).toContain('Серверная ловушка');
  });

  it('selects deterministic daily prompts mixing 4 base + 3 procedural topics without parent collisions, and computes ocean brackets & share text', () => {
    const a = getDailyPrompts('2026-12-17', 7);
    const b = selectPromptsForRun({ pack: 'mix', seed: 'daily:2026-12-17', count: 7 });
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(new Set(a.map((x) => x.id)).size).toBe(7);

    // Exact 4 classic base + 3 spicy procedural prompts on a 7-round dive
    const baseCount = a.filter((x) => !x.isProcedural).length;
    const procCount = a.filter((x) => x.isProcedural).length;
    expect(baseCount).toBe(4);
    expect(procCount).toBe(3);

    // Never repeat the same parent base topic inside a single dive
    const distinctBaseIds = new Set(a.map((x) => x.baseId ?? x.id));
    expect(distinctBaseIds.size).toBe(7);

    // Proportional mixing across themed packs & other round counts
    for (const pack of ['classic', 'science', 'culture', 'gamer'] as const) {
      const run5 = selectPromptsForRun({ pack, seed: 'test-seed-5', count: 5 });
      expect(run5).toHaveLength(5);
      expect(run5.filter((x) => x.isProcedural).length).toBe(2);
      expect(run5.filter((x) => !x.isProcedural).length).toBe(3);
      expect(new Set(run5.map((x) => x.baseId ?? x.id)).size).toBe(5);
    }

    const run10 = selectPromptsForRun({ pack: 'mix', seed: 'test-seed-10', count: 10 });
    expect(run10).toHaveLength(10);
    expect(run10.filter((x) => x.isProcedural).length).toBe(4);
    expect(run10.filter((x) => !x.isProcedural).length).toBe(6);
    expect(new Set(run10.map((x) => x.baseId ?? x.id)).size).toBe(10);

    expect(bracketForScore(520, 7).id).toBe('krillion');
    expect(bracketForScore(380, 7).id).toBe('deep_cut');
    expect(bracketForScore(90, 7).id).toBe('plankton');

    const txt = buildDiscordShareText({
      title: 'KRILLION #42',
      totalDepth: 4850,
      maxDepth: 7000,
      bracketTitle: 'Хозяин бездны',
      tiers: ['plankton', 'too_clever', 'schooler', 'rare', 'deep_cut', 'krillion', 'miss'],
      url: 'https://example.test/krillion',
    });
    expect(txt).toContain('4');
    expect(txt).toContain('💎');
    expect(txt).toContain('https://example.test/krillion');
  });

  it('applies multiplayer collision penalty (×0.5 depth) when two friends pick the same canonical answer', () => {
    const picks = resolveMultiplayerRound(
      'chem-element',
      [
        { playerId: 'p1', playerName: 'Митя', rawInput: 'Празеодим', submittedAtMs: 1 },
        { playerId: 'p2', playerName: 'Саня', rawInput: 'praseodymium', submittedAtMs: 2 },
        { playerId: 'p3', playerName: 'Лена', rawInput: 'Тербий', submittedAtMs: 3 },
      ],
      { collisionPenalty: true },
    );
    const mitya = picks.find((p) => p.playerId === 'p1')!;
    const sanya = picks.find((p) => p.playerId === 'p2')!;
    const lena = picks.find((p) => p.playerId === 'p3')!;

    expect(mitya.collidedWith).toEqual(['Саня']);
    expect(sanya.collidedWith).toEqual(['Митя']);
    expect(mitya.finalDepth).toBe(500);
    expect(sanya.finalDepth).toBe(500);
    expect(lena.collidedWith).toEqual([]);
    expect(lena.finalDepth).toBe(1000);
  });

  it('runs a full multiplayer friend duel lifecycle (create -> join -> config -> start -> submit -> reveal -> finish -> rematch)', async () => {
    const manager = new KrillionRoomManager();
    try {
      const created = manager.createRoom({ pack: 'classic', rounds: 5, roundSeconds: 25, collisionPenalty: true });
      expect(sanitizeRoomId(created.roomId)).toBe(created.roomId);

      const j1 = manager.joinPlayer(created.roomId, { playerId: 'host1', name: 'Хост', color: '#ff5ca8' });
      expect(j1.ok).toBe(true);
      const j2 = manager.joinPlayer(created.roomId, { playerId: 'friend2', name: 'Друг', color: '#40d9ef' });
      expect(j2.ok).toBe(true);
      if (j2.ok) {
        expect(j2.state.players).toHaveLength(2);
        expect(j2.state.hostId).toBe('host1');
      }

      // Guest cannot change config
      const badCfg = manager.updateConfig(created.roomId, 'friend2', { rounds: 7 });
      expect(badCfg.ok).toBe(false);

      // Host updates rounds to 5 and starts
      const started = manager.startMatch(created.roomId, 'host1');
      expect(started.ok).toBe(true);
      if (!started.ok) return;
      expect(started.state.phase).toBe('playing');
      expect(started.state.currentPrompt).not.toBeNull();

      // Play all 5 rounds
      for (let r = 0; r < 5; r++) {
        const s1 = await manager.submitAnswer(created.roomId, 'host1', 'Франция');
        expect(s1.ok).toBe(true);
        // After both submit, round resolves immediately to reveal!
        const s2 = await manager.submitAnswer(created.roomId, 'friend2', 'несуществующий');
        expect(s2.ok).toBe(true);
        if (s2.ok) {
          expect(s2.state.phase).toBe('reveal');
          expect(s2.state.lastRound?.picks).toHaveLength(2);
        }
        const adv = manager.advanceFromReveal(created.roomId, 'host1');
        expect(adv.ok).toBe(true);
      }

      const finalState = manager.getRoomState(created.roomId);
      expect(finalState?.phase).toBe('finished');
      expect(finalState?.history).toHaveLength(5);

      // Instant rematch in same room link
      const rematch = manager.startMatch(created.roomId, 'host1');
      expect(rematch.ok).toBe(true);
      if (rematch.ok) {
        expect(rematch.state.phase).toBe('playing');
        expect(rematch.state.seriesGame).toBe(2);
      }
    } finally {
      manager.destroy();
    }
  });

  it('compiles client JS cleanly and serves all HTML + REST endpoints via Fastify', async () => {
    expect(() => new vm.Script(KRILLION_CLIENT_SCRIPT)).not.toThrow();

    const html = renderKrillionPage({
      diveNumber: 42,
      dayKey: '2026-12-17',
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(html).toContain('KRILLION');
    expect(html).toContain('oceanCanvas');
    expect(html).toContain(`"promptCount":${KRILLION_PROMPTS.length}`);
    expect(html).toContain('+ тем · Вики-проверка');

    const app = Fastify();
    registerKrillionRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });

    try {
      const pageRes = await app.inject({ method: 'GET', url: '/krillion' });
      expect(pageRes.statusCode).toBe(200);
      expect(pageRes.body).toContain('THE DAILY DIVE');

      const redir = await app.inject({ method: 'GET', url: '/dive' });
      expect(redir.statusCode).toBe(302);

      const dailyRes = await app.inject({ method: 'GET', url: '/api/krillion/daily' });
      expect(dailyRes.statusCode).toBe(200);
      const daily = dailyRes.json();
      expect(daily.prompts).toHaveLength(7);
      // Must NOT leak answers to client!
      expect(daily.prompts[0].answers).toBeUndefined();

      const checkRes = await app.inject({
        method: 'POST',
        url: '/api/krillion/check',
        payload: { promptId: 'eu-country', answer: 'Албания', allowRetry: true },
      });
      expect(checkRes.statusCode).toBe(200);
      expect(checkRes.json().accepted).toBe(true);
      expect(checkRes.json().tier).toBe('deep_cut');

      // Non-destructive retry: invalid answer while timer runs returns accepted: false (does not end round!)
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ query: { search: [] } }), { status: 200 })));
      const retryReject = await app.inject({
        method: 'POST',
        url: '/api/krillion/check',
        payload: { promptId: 'eu-country', answer: 'Вымышленная Страна 999', allowRetry: true },
      });
      expect(retryReject.statusCode).toBe(200);
      expect(retryReject.json().accepted).toBe(false);
      expect(retryReject.json().reason).toBe('not_found');

      // On timeout/give-up (allowRetry: false), returns accepted: true with miss (0m)
      const timeoutMiss = await app.inject({
        method: 'POST',
        url: '/api/krillion/check',
        payload: { promptId: 'eu-country', answer: 'Вымышленная Страна 999', allowRetry: false },
      });
      expect(timeoutMiss.statusCode).toBe(200);
      expect(timeoutMiss.json().accepted).toBe(true);
      expect(timeoutMiss.json().matched).toBe(false);
      expect(timeoutMiss.json().depth).toBe(0);

      const finishRes = await app.inject({
        method: 'POST',
        url: '/api/krillion/finish',
        payload: {
          mode: 'daily',
          dayKey: daily.dayKey,
          playerId: 'tester-1',
          playerName: 'Капитан',
          rounds: 7,
          answers: daily.prompts.map((p: { id: string }) => ({ promptId: p.id, rawInput: '' })),
        },
      });
      expect(finishRes.statusCode).toBe(200);
      expect(finishRes.json().ok).toBe(true);

      const lbRes = await app.inject({ method: 'GET', url: '/api/krillion/leaderboard?scope=daily' });
      expect(lbRes.statusCode).toBe(200);
      expect(lbRes.json().entries.length).toBeGreaterThanOrEqual(1);

      // Multiplayer room creation & invite link page
      const roomCreate = await app.inject({ method: 'POST', url: '/api/krillion/rooms', payload: {} });
      expect(roomCreate.statusCode).toBe(200);
      const roomId = roomCreate.json().roomId as string;

      const roomPage = await app.inject({ method: 'GET', url: `/krillion/room/${roomId}` });
      expect(roomPage.statusCode).toBe(200);
      expect(roomPage.body).toContain(roomId);

      const joinRes = await app.inject({
        method: 'POST',
        url: `/api/krillion/rooms/${roomId}/join`,
        payload: { playerId: 'p-alpha', name: 'Альфа', color: '#ff5ca8' },
      });
      expect(joinRes.statusCode).toBe(200);
      expect(joinRes.json().state.players).toHaveLength(1);

      // Multiplayer non-destructive allowRetry: invalid answer returns 422 without locking player out!
      const startRes = await app.inject({
        method: 'POST',
        url: `/api/krillion/rooms/${roomId}/start`,
        payload: { playerId: 'p-alpha' },
      });
      expect(startRes.statusCode).toBe(200);
      const currentPromptId = startRes.json().state.currentPrompt.id as string;

      const mpReject = await app.inject({
        method: 'POST',
        url: `/api/krillion/rooms/${roomId}/submit`,
        payload: { playerId: 'p-alpha', answer: 'Абракадабра Полная Чушь', allowRetry: true },
      });
      expect(mpReject.statusCode).toBe(422);

      // Player can immediately submit a real valid answer for the current prompt and succeed!
      const validAnswer = KRILLION_PROMPTS_BY_ID.get(currentPromptId)!.answers[0]!.canonical;
      const mpAccept = await app.inject({
        method: 'POST',
        url: `/api/krillion/rooms/${roomId}/submit`,
        payload: { playerId: 'p-alpha', answer: validAnswer, allowRetry: true },
      });
      expect(mpAccept.statusCode).toBe(200);
      expect(mpAccept.json().ok).toBe(true);
    } finally {
      await app.close();
    }
  });
});
