import vm from 'node:vm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import {
  BLUFF_CLIENT_SCRIPT,
  DRAW_CLIENT_SCRIPT,
  QUIZ_CLIENT_SCRIPT,
  WAVELENGTH_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/client-arcade-quad.js';
import { BUNKER_CLIENT_SCRIPT, CODENAMES_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-codenames-bunker.js';
import { MAFIA_CLIENT_SCRIPT, SPY_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-mafia-spy.js';
import { PARTY_GAME_CATALOG, type PartyGameId } from '../../../src/modules/web/games/hub-core.js';
import { GAMES_HUB_CLIENT_SCRIPT } from '../../../src/modules/web/games/hub-page.js';
import { PARTY_SHELL_SCRIPT } from '../../../src/modules/web/games/room-shell.js';
import { registerGamesHubRoutes } from '../../../src/modules/web/games/routes.js';

describe('Party Games Hub (/games) — all 8 real-time multiplayer games & anti-cheat', () => {
  it('validates syntax of all client JS bundles (hub + shell + all 8 games)', () => {
    const scripts = [
      ['hub', GAMES_HUB_CLIENT_SCRIPT],
      ['shell', PARTY_SHELL_SCRIPT],
      ['codenames', CODENAMES_CLIENT_SCRIPT],
      ['bunker', BUNKER_CLIENT_SCRIPT],
      ['mafia', MAFIA_CLIENT_SCRIPT],
      ['spy', SPY_CLIENT_SCRIPT],
      ['draw', DRAW_CLIENT_SCRIPT],
      ['wavelength', WAVELENGTH_CLIENT_SCRIPT],
      ['quiz', QUIZ_CLIENT_SCRIPT],
      ['bluff', BLUFF_CLIENT_SCRIPT],
    ] as const;

    for (const [name, src] of scripts) {
      expect(src.length, `${name} script non-empty`).toBeGreaterThan(500);
      expect(src.includes('</script'), `${name} has no closing script tag`).toBe(false);
      expect(() => new vm.Script(src), `${name} compiles cleanly`).not.toThrow();
    }
    expect(PARTY_GAME_CATALOG).toHaveLength(9);
  });

  it('serves /games hub and all 8 game rooms with valid HTML & REST APIs', async () => {
    const app = Fastify();
    registerGamesHubRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });

    try {
      const hubRes = await app.inject({ method: 'GET', url: '/games' });
      expect(hubRes.statusCode).toBe(200);
      expect(hubRes.body).toContain('Кодовые имена');
      expect(hubRes.body).toContain('Бункер');
      expect(hubRes.body).toContain('Мафия');
      expect(hubRes.body).toContain('Шпион');
      expect(hubRes.body).toContain('Крокодил');
      expect(hubRes.body).toContain('Блеф-Шоу');
      expect(hubRes.body).toContain('Длина Волны');
      expect(hubRes.body).toContain('Квиз-Баттл');
      expect(hubRes.body).toContain('Krillion');

      const gameIds: PartyGameId[] = ['codenames', 'bunker', 'mafia', 'spy', 'draw', 'bluff', 'wavelength', 'quiz'];
      for (const gid of gameIds) {
        const createRes = await app.inject({ method: 'POST', url: `/api/games/${gid}/rooms`, payload: {} });
        expect(createRes.statusCode).toBe(200);
        const roomId = createRes.json().roomId as string;

        const roomPage = await app.inject({ method: 'GET', url: `/games/${gid}/room/${roomId}` });
        expect(roomPage.statusCode).toBe(200);
        expect(roomPage.body).toContain(roomId);
        expect(roomPage.body).toContain('PARTY_API');
      }
    } finally {
      await app.close();
    }
  });

  it('enforces server-side anti-cheat isolation in Codenames, Bunker, Mafia, Spy, Draw, Wavelength, Quiz & Bluff', async () => {
    const app = Fastify();
    const { hub } = registerGamesHubRoutes(app);

    try {
      // 1. CODENAMES: Spymaster sees colors, Operative sees null on unrevealed cards
      const cnRoom = hub.createRoom('codenames').roomId;
      hub.joinPlayer('codenames', cnRoom, { playerId: 'p1', name: 'Капитан' });
      hub.joinPlayer('codenames', cnRoom, { playerId: 'p2', name: 'Агент' });
      hub.dispatchAction('codenames', cnRoom, 'p1', 'set_role', { team: 'red', role: 'spymaster' });
      hub.dispatchAction('codenames', cnRoom, 'p2', 'set_role', { team: 'red', role: 'operative' });
      expect(hub.dispatchAction('codenames', cnRoom, 'p1', 'start', {}).ok).toBe(true);
      const cnSpySnap = hub.getOrCreateRoom('codenames', cnRoom, 'p1')!.game as any;
      const cnOpSnap = hub.getOrCreateRoom('codenames', cnRoom, 'p2')!.game as any;
      expect(cnSpySnap.cards.every((c: any) => c.color !== null)).toBe(true);
      expect(cnOpSnap.cards.every((c: any) => c.color === null)).toBe(true);

      // 2. BUNKER: Player sees own hidden traits, cannot see other player's unrevealed traits
      const bnkRoom = hub.createRoom('bunker').roomId;
      hub.joinPlayer('bunker', bnkRoom, { playerId: 'b1', name: 'Выживший 1' });
      hub.joinPlayer('bunker', bnkRoom, { playerId: 'b2', name: 'Выживший 2' });
      expect(hub.dispatchAction('bunker', bnkRoom, 'b1', 'start', {}).ok).toBe(true);
      const bnkSnap1 = hub.getOrCreateRoom('bunker', bnkRoom, 'b1')!.game as any;
      expect(bnkSnap1.dossiers.b1.traits.every((t: any) => typeof t.value === 'string')).toBe(true);
      expect(bnkSnap1.dossiers.b2.traits.some((t: any) => t.value === null)).toBe(true);

      // 3. MAFIA: Living players' roles are hidden from non-teammates
      const mafRoom = hub.createRoom('mafia').roomId;
      for (const id of ['m1', 'm2', 'm3', 'm4']) {
        hub.joinPlayer('mafia', mafRoom, { playerId: id, name: `Житель ${id}` });
      }
      expect(hub.dispatchAction('mafia', mafRoom, 'm1', 'start', {}).ok).toBe(true);
      const mafSnap1 = hub.getOrCreateRoom('mafia', mafRoom, 'm1')!.game as any;
      expect(mafSnap1.myRole).toBeTruthy();
      expect(mafSnap1.allRoles).toBeNull();
      expect(mafSnap1.participants.every((p: any) => p.revealedRole === null)).toBe(true);

      // 4. SPY: Spy gets location: null, Civilian gets real location
      const spyRoom = hub.createRoom('spy').roomId;
      hub.joinPlayer('spy', spyRoom, { playerId: 's1', name: 'Игрок 1' });
      hub.joinPlayer('spy', spyRoom, { playerId: 's2', name: 'Игрок 2' });
      hub.joinPlayer('spy', spyRoom, { playerId: 's3', name: 'Игрок 3' });
      expect(hub.dispatchAction('spy', spyRoom, 's1', 'start', {}).ok).toBe(true);
      const spySnaps = ['s1', 's2', 's3'].map((id) => hub.getOrCreateRoom('spy', spyRoom, id)!.game as any);
      const spies = spySnaps.filter((s) => s.isSpy);
      const civs = spySnaps.filter((s) => !s.isSpy);
      expect(spies).toHaveLength(1);
      expect(spies[0].location).toBeNull();
      expect(civs.every((c) => c.location && typeof c.location.name === 'string')).toBe(true);

      // 5. DRAW: Guesser sees word: null, and guessing correct word via chat intercepts without spoiling
      const drwRoom = hub.createRoom('draw').roomId;
      hub.joinPlayer('draw', drwRoom, { playerId: 'd1', name: 'Художник' });
      hub.joinPlayer('draw', drwRoom, { playerId: 'd2', name: 'Угадыватель' });
      expect(hub.dispatchAction('draw', drwRoom, 'd1', 'start', {}).ok).toBe(true);
      const drwPickSnap = hub.getOrCreateRoom('draw', drwRoom, 'd1')!.game as any;
      const drawerId = drwPickSnap.drawerId as string;
      const guesserId = drawerId === 'd1' ? 'd2' : 'd1';
      expect((hub.getOrCreateRoom('draw', drwRoom, guesserId)!.game as any).wordChoices).toBeNull();
      expect(hub.dispatchAction('draw', drwRoom, drawerId, 'pick_word', { wordIndex: 0 }).ok).toBe(true);
      const secretWord = (hub.getOrCreateRoom('draw', drwRoom, drawerId)!.game as any).word as string;
      expect(secretWord).toBeTruthy();
      expect((hub.getOrCreateRoom('draw', drwRoom, guesserId)!.game as any).word).toBeNull();
      hub.postChat('draw', drwRoom, guesserId, secretWord);
      const drwAfter = hub.getOrCreateRoom('draw', drwRoom, guesserId)!;
      expect((drwAfter.game as any).phase).toBe('round_end');
      expect(drwAfter.chat.some((m) => m.kind === 'guess_ok')).toBe(true);

      // 6. WAVELENGTH: Only psychic sees target
      const wavRoom = hub.createRoom('wavelength').roomId;
      hub.joinPlayer('wavelength', wavRoom, { playerId: 'w1', name: 'Телепат' });
      hub.joinPlayer('wavelength', wavRoom, { playerId: 'w2', name: 'Угадчик' });
      expect(hub.dispatchAction('wavelength', wavRoom, 'w1', 'start', {}).ok).toBe(true);
      const wavState = hub.getOrCreateRoom('wavelength', wavRoom, 'w1')!.game as any;
      const psy = wavState.psychicId as string;
      const oth = psy === 'w1' ? 'w2' : 'w1';
      expect(typeof (hub.getOrCreateRoom('wavelength', wavRoom, psy)!.game as any).target).toBe('number');
      expect((hub.getOrCreateRoom('wavelength', wavRoom, oth)!.game as any).target).toBeNull();

      // 7. QUIZ: Question hides correctIndex until reveal
      const qzRoom = hub.createRoom('quiz').roomId;
      hub.joinPlayer('quiz', qzRoom, { playerId: 'q1', name: 'Знаток' });
      expect(hub.dispatchAction('quiz', qzRoom, 'q1', 'start', {}).ok).toBe(true);
      const qzQ = hub.getOrCreateRoom('quiz', qzRoom, 'q1')!.game as any;
      expect(qzQ.phase).toBe('question');
      expect(qzQ.question.correctIndex).toBeUndefined();
      expect(hub.dispatchAction('quiz', qzRoom, 'q1', 'answer', { optionIndex: 0 }).ok).toBe(true);
      expect((hub.getOrCreateRoom('quiz', qzRoom, 'q1')!.game as any).phase).toBe('reveal');

      // 8. BLUFF: Fact hides truth during write/vote
      const blfRoom = hub.createRoom('bluff').roomId;
      hub.joinPlayer('bluff', blfRoom, { playerId: 'f1', name: 'Врун 1' });
      hub.joinPlayer('bluff', blfRoom, { playerId: 'f2', name: 'Врун 2' });
      expect(hub.dispatchAction('bluff', blfRoom, 'f1', 'start', {}).ok).toBe(true);
      const blfW = hub.getOrCreateRoom('bluff', blfRoom, 'f1')!.game as any;
      expect(blfW.phase).toBe('write');
      expect(blfW.fact.truth).toBeUndefined();
      expect(hub.dispatchAction('bluff', blfRoom, 'f1', 'submit_lie', { text: 'смешная выдумка альфа' }).ok).toBe(true);
      expect(hub.dispatchAction('bluff', blfRoom, 'f2', 'submit_lie', { text: 'смешная выдумка бета' }).ok).toBe(true);
      const blfV = hub.getOrCreateRoom('bluff', blfRoom, 'f1')!.game as any;
      expect(blfV.phase).toBe('vote');
      expect(blfV.choices).toHaveLength(3);
      expect(blfV.choices.every((c: any) => c.isTruth === undefined)).toBe(true);
    } finally {
      await app.close();
    }
  });
});
