import vm from 'node:vm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { KRILLION_PROMPTS } from '../../../src/modules/web/krillion-data.js';
import {
  bracketForScore,
  buildDiscordShareText,
  evaluateKrillionAnswer,
  normalizeAnswer,
  resolveMultiplayerRound,
  selectPromptsForRun,
} from '../../../src/modules/web/krillion-engine.js';
import { KRILLION_CLIENT_SCRIPT, renderKrillionPage } from '../../../src/modules/web/krillion-page.js';
import { KrillionRoomManager, sanitizeRoomId } from '../../../src/modules/web/krillion-rooms.js';
import { registerKrillionRoutes } from '../../../src/modules/web/krillion-routes.js';

describe('Krillion: The Daily Dive — engine, multiplayer rooms & routes', () => {
  it('has a rich prompt bank where every prompt has valid answers across tiers', () => {
    expect(KRILLION_PROMPTS.length).toBeGreaterThanOrEqual(35);
    let totalAnswers = 0;
    for (const p of KRILLION_PROMPTS) {
      expect(p.answers.length).toBeGreaterThanOrEqual(12);
      const tiers = new Set(p.answers.map((a) => a.tier));
      expect(tiers.has('plankton')).toBe(true);
      expect(tiers.has('too_clever')).toBe(true);
      expect(tiers.has('krillion')).toBe(true);
      totalAnswers += p.answers.length;
    }
    expect(totalAnswers).toBeGreaterThan(1500);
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

  it('selects deterministic daily prompts and computes ocean brackets & share text', () => {
    const a = selectPromptsForRun({ pack: 'mix', seed: 'daily:2026-12-17', count: 7 });
    const b = selectPromptsForRun({ pack: 'mix', seed: 'daily:2026-12-17', count: 7 });
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(new Set(a.map((x) => x.id)).size).toBe(7);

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
        payload: { promptId: 'eu-country', answer: 'Албания' },
      });
      expect(checkRes.statusCode).toBe(200);
      expect(checkRes.json().tier).toBe('deep_cut');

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
    } finally {
      await app.close();
    }
  });
});
