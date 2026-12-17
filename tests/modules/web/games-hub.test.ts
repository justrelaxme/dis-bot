import vm from 'node:vm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import {
  BLUFF_CLIENT_SCRIPT,
  DRAW_CLIENT_SCRIPT,
  QUIZ_CLIENT_SCRIPT,
  WAVELENGTH_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/client-arcade-quad.js';
import { DURAK_CLIENT_SCRIPT, UNO_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-cards-uno-durak.js';
import { BUNKER_CLIENT_SCRIPT, CODENAMES_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-codenames-bunker.js';
import { BOMB_CLIENT_SCRIPT, GARTIC_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-gartic-bomb.js';
import { MAFIA_CLIENT_SCRIPT, SPY_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-mafia-spy.js';
import { MUSIC_CLIENT_SCRIPT, SIGAME_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-sigame-music.js';
import {
  ALIAS_CLIENT_SCRIPT,
  AVALON_CLIENT_SCRIPT,
  BATTLESHIP_CLIENT_SCRIPT,
  WHOAMI_CLIENT_SCRIPT,
  WORDLE_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/client-social-duel-pack.js';
import { CRAFT_CLIENT_SCRIPT } from '../../../src/modules/web/games/craft-world.js';
import { PARTY_GAME_CATALOG, type PartyGameId } from '../../../src/modules/web/games/hub-core.js';
import { GAMES_HUB_CLIENT_SCRIPT } from '../../../src/modules/web/games/hub-page.js';
import { PARTY_SHELL_SCRIPT } from '../../../src/modules/web/games/room-shell.js';
import { registerGamesHubRoutes } from '../../../src/modules/web/games/routes.js';

const ALL_PARTY_GAMES: readonly PartyGameId[] = [
  'codenames',
  'bunker',
  'mafia',
  'spy',
  'draw',
  'bluff',
  'wavelength',
  'quiz',
  'sigame',
  'music',
  'gartic',
  'bomb',
  'uno',
  'durak',
  'avalon',
  'whoami',
  'alias',
  'wordle',
  'battleship',
];

describe('Party Games Hub (/games) — all 21 multiplayer games, GigaCraft 3D & anti-cheat', () => {
  it('validates syntax of all 22 client JS bundles (hub + shell + 19 games + GigaCraft 3D)', () => {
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
      ['sigame', SIGAME_CLIENT_SCRIPT],
      ['music', MUSIC_CLIENT_SCRIPT],
      ['gartic', GARTIC_CLIENT_SCRIPT],
      ['bomb', BOMB_CLIENT_SCRIPT],
      ['uno', UNO_CLIENT_SCRIPT],
      ['durak', DURAK_CLIENT_SCRIPT],
      ['avalon', AVALON_CLIENT_SCRIPT],
      ['whoami', WHOAMI_CLIENT_SCRIPT],
      ['alias', ALIAS_CLIENT_SCRIPT],
      ['wordle', WORDLE_CLIENT_SCRIPT],
      ['battleship', BATTLESHIP_CLIENT_SCRIPT],
      ['craft', CRAFT_CLIENT_SCRIPT],
    ] as const;

    for (const [name, src] of scripts) {
      expect(src.length, `${name} script non-empty`).toBeGreaterThan(500);
      expect(src.includes('</script'), `${name} has no closing script tag`).toBe(false);
      expect(() => new vm.Script(src), `${name} compiles cleanly`).not.toThrow();
    }
    expect(PARTY_GAME_CATALOG).toHaveLength(21);
  });

  it('serves /games hub, GigaCraft 3D (/games/craft) and all 19 multiplayer rooms via Fastify', async () => {
    const app = Fastify();
    registerGamesHubRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });

    try {
      const hubRes = await app.inject({ method: 'GET', url: '/games' });
      expect(hubRes.statusCode).toBe(200);
      expect(hubRes.body).toContain('Своя Игра');
      expect(hubRes.body).toContain('Угадай мелодию');
      expect(hubRes.body).toContain('GigaCraft 3D');
      expect(hubRes.body).toContain('OpenFront.io');

      const craftRes = await app.inject({ method: 'GET', url: '/games/craft' });
      expect(craftRes.statusCode).toBe(200);
      expect(craftRes.body).toContain('GigaCraft');

      const craftState = await app.inject({ method: 'GET', url: '/api/games/craft/state' });
      expect(craftState.statusCode).toBe(200);

      for (const gid of ALL_PARTY_GAMES) {
        const createRes = await app.inject({ method: 'POST', url: `/api/games/${gid}/rooms`, payload: {} });
        expect(createRes.statusCode, `create ${gid}`).toBe(200);
        const roomId = createRes.json().roomId as string;

        const roomPage = await app.inject({ method: 'GET', url: `/games/${gid}/room/${roomId}` });
        expect(roomPage.statusCode, `page ${gid}`).toBe(200);
        expect(roomPage.body).toContain(roomId);
        expect(roomPage.body).toContain('PARTY_API');
      }
    } finally {
      await app.close();
    }
  });

  it('enforces server-side anti-cheat isolation across Wave 1 + Wave 2 secret-info engines', async () => {
    const app = Fastify();
    const { hub } = registerGamesHubRoutes(app);

    try {
      // SIGame: answers hidden until reveal
      const sigRoom = hub.createRoom('sigame').roomId;
      hub.joinPlayer('sigame', sigRoom, { playerId: 'sg1', name: 'Знаток' });
      expect(hub.dispatchAction('sigame', sigRoom, 'sg1', 'start', {}).ok).toBe(true);
      expect(hub.dispatchAction('sigame', sigRoom, 'sg1', 'pick_cell', { themeIdx: 0, qIdx: 0 }).ok).toBe(true);
      const sigQ = hub.getOrCreateRoom('sigame', sigRoom, 'sg1')!.game as any;
      expect(sigQ.currentQuestion.answers).toBeUndefined();

      // Music: works offline with fallback tracks and hides correctIndex during playing
      const musRoom = hub.createRoom('music').roomId;
      hub.joinPlayer('music', musRoom, { playerId: 'mu1', name: 'Меломан' });
      expect(hub.dispatchAction('music', musRoom, 'mu1', 'start', {}).ok).toBe(true);
      const musSnap = hub.getOrCreateRoom('music', musRoom, 'mu1')!.game as any;
      expect(musSnap.phase).toBe('playing');
      expect(musSnap.reveal).toBeNull();
      expect(musSnap.currentTrack.previewUrl).toBeTruthy();

      // UNO: private hand isolation
      const unoRoom = hub.createRoom('uno').roomId;
      hub.joinPlayer('uno', unoRoom, { playerId: 'u1', name: 'A' });
      hub.joinPlayer('uno', unoRoom, { playerId: 'u2', name: 'B' });
      expect(hub.dispatchAction('uno', unoRoom, 'u1', 'start', {}).ok).toBe(true);
      const uno1 = hub.getOrCreateRoom('uno', unoRoom, 'u1')!.game as any;
      expect(uno1.myHand).toHaveLength(7);
      expect(uno1.playersState.every((p: any) => p.hand === undefined)).toBe(true);

      // Durak: private hand isolation
      const drkRoom = hub.createRoom('durak').roomId;
      hub.joinPlayer('durak', drkRoom, { playerId: 'k1', name: 'A' });
      hub.joinPlayer('durak', drkRoom, { playerId: 'k2', name: 'B' });
      expect(hub.dispatchAction('durak', drkRoom, 'k1', 'start', {}).ok).toBe(true);
      const drk1 = hub.getOrCreateRoom('durak', drkRoom, 'k1')!.game as any;
      expect(drk1.myHand).toHaveLength(6);
      expect(drk1.deckCount).toBe(24);

      // Avalon: roles hidden until finished
      const avlRoom = hub.createRoom('avalon').roomId;
      for (const id of ['a1', 'a2', 'a3', 'a4']) hub.joinPlayer('avalon', avlRoom, { playerId: id, name: id });
      expect(hub.dispatchAction('avalon', avlRoom, 'a1', 'start', {}).ok).toBe(true);
      const avl1 = hub.getOrCreateRoom('avalon', avlRoom, 'a1')!.game as any;
      expect(avl1.myRole).toBeTruthy();
      expect(avl1.allRoles).toBeNull();

      // Who Am I: viewer sees others' stickers, own sticker is null!
      const whoRoom = hub.createRoom('whoami').roomId;
      hub.joinPlayer('whoami', whoRoom, { playerId: 'w1', name: 'One' });
      hub.joinPlayer('whoami', whoRoom, { playerId: 'w2', name: 'Two' });
      expect(hub.dispatchAction('whoami', whoRoom, 'w1', 'start', {}).ok).toBe(true);
      const who1 = hub.getOrCreateRoom('whoami', whoRoom, 'w1')!.game as any;
      expect(who1.mySticker).toBeNull();
      const otherSticker = who1.participants.find((p: any) => p.playerId === 'w2')?.sticker;
      expect(typeof otherSticker).toBe('string');

      // Wordle: hides secretWord during playing
      const wrdRoom = hub.createRoom('wordle').roomId;
      hub.joinPlayer('wordle', wrdRoom, { playerId: 'wd1', name: 'Wordler' });
      expect(hub.dispatchAction('wordle', wrdRoom, 'wd1', 'start', {}).ok).toBe(true);
      const wrd1 = hub.getOrCreateRoom('wordle', wrdRoom, 'wd1')!.game as any;
      expect(wrd1.secretWord).toBeNull();

      // Battleship: enemy unhit ships hidden
      const shpRoom = hub.createRoom('battleship').roomId;
      hub.joinPlayer('battleship', shpRoom, { playerId: 's1', name: 'P1' });
      hub.joinPlayer('battleship', shpRoom, { playerId: 's2', name: 'P2' });
      expect(hub.dispatchAction('battleship', shpRoom, 's1', 'start', {}).ok).toBe(true);
      hub.dispatchAction('battleship', shpRoom, 's1', 'toggle_ready', {});
      hub.dispatchAction('battleship', shpRoom, 's2', 'toggle_ready', {});
      const shp1 = hub.getOrCreateRoom('battleship', shpRoom, 's1')!.game as any;
      expect(shp1.phase).toBe('playing');
      expect(shp1.opponentBoard.ships).toBeNull();
      expect(shp1.myBoard.ships).toHaveLength(10);
    } finally {
      await app.close();
    }
  });
});
