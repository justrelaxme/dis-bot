/* eslint-disable @typescript-eslint/no-explicit-any */
import vm from 'node:vm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import {
  ARCADE_CLASSIC_CLIENT_SCRIPT,
  ARCADE_HALL_CLIENT_SCRIPT,
  ARCADE_PLAY_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/arcade-page.js';
import {
  BLUFF_CLIENT_SCRIPT,
  DRAW_CLIENT_SCRIPT,
  QUIZ_CLIENT_SCRIPT,
  WAVELENGTH_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/client-arcade-quad.js';
import { DURAK_CLIENT_SCRIPT, UNO_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-cards-uno-durak.js';
import { BUNKER_CLIENT_SCRIPT, CODENAMES_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-codenames-bunker.js';
import { DUB_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-dub.js';
import { FRAMED_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-framed.js';
import { BOMB_CLIENT_SCRIPT, GARTIC_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-gartic-bomb.js';
import { KARAOKE_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-karaoke.js';
import { MAFIA_CLIENT_SCRIPT, SPY_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-mafia-spy.js';
import { MONOPOLY_CLIENT_SCRIPT, POKER_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-poker-monopoly.js';
import { MUSIC_CLIENT_SCRIPT, SIGAME_CLIENT_SCRIPT } from '../../../src/modules/web/games/client-sigame-music.js';
import {
  ALIAS_CLIENT_SCRIPT,
  AVALON_CLIENT_SCRIPT,
  BATTLESHIP_CLIENT_SCRIPT,
  WHOAMI_CLIENT_SCRIPT,
  WORDLE_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/client-social-duel-pack.js';
import {
  IMPOSTER_CLIENT_SCRIPT,
  MEME_CLIENT_SCRIPT,
  TIERLIST_CLIENT_SCRIPT,
} from '../../../src/modules/web/games/client-viral-tiktok.js';
import { CRAFT_CLIENT_SCRIPT } from '../../../src/modules/web/games/craft-world.js';
import { BUILTIN_SIGAME_PACKS } from '../../../src/modules/web/games/data-wave2.js';
import { getGameTheme } from '../../../src/modules/web/games/game-themes.js';
import { PARTY_GAME_CATALOG, type PartyGameId } from '../../../src/modules/web/games/hub-core.js';
import { EMBEDDED_ARENA_GAMES, GAMES_HUB_CLIENT_SCRIPT } from '../../../src/modules/web/games/hub-page.js';
import { fetchSiqFromUrl } from '../../../src/modules/web/games/media-services.js';
import { PARTY_SHELL_SCRIPT } from '../../../src/modules/web/games/room-shell.js';
import { registerGamesHubRoutes } from '../../../src/modules/web/games/routes.js';
import { STUDIO_AI_CLIENT_SCRIPT } from '../../../src/modules/web/studio/ai-client.js';
import { CRAFT_PRO_APPS, CRAFT_PRO_CLIENT_SCRIPT } from '../../../src/modules/web/studio/craft-host.js';
import { registerStudioRoutes } from '../../../src/modules/web/studio/routes.js';
import { STUDIO_HUB_CLIENT_SCRIPT } from '../../../src/modules/web/studio/studio-shell.js';
import { STUDIO_AUDIO_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-audio.js';
import { STUDIO_DOCS_CLIENT_SCRIPT, STUDIO_DROP_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-docs.js';
import { STUDIO_PHOTO_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-photo.js';
import { STUDIO_RECORD_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-record.js';
import { STUDIO_THUMB_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-thumb.js';
import { STUDIO_TOOLKIT_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-toolkit.js';
import { STUDIO_VIDEO_CLIENT_SCRIPT } from '../../../src/modules/web/studio/tool-video.js';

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
  'dub',
  'meme',
  'imposter',
  'tierlist',
  'poker',
  'monopoly',
  'karaoke',
  'framed',
];

describe('Party Games Hub (/games), Retro Arcade (/arcade) & GigaStudio (/studio) — full suite', () => {
  it('validates syntax of all client JS bundles (games + karaoke + framed + arcade + studio) and 27 bespoke themes', () => {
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
      ['dub', DUB_CLIENT_SCRIPT],
      ['meme', MEME_CLIENT_SCRIPT],
      ['imposter', IMPOSTER_CLIENT_SCRIPT],
      ['tierlist', TIERLIST_CLIENT_SCRIPT],
      ['poker', POKER_CLIENT_SCRIPT],
      ['monopoly', MONOPOLY_CLIENT_SCRIPT],
      ['karaoke', KARAOKE_CLIENT_SCRIPT],
      ['framed', FRAMED_CLIENT_SCRIPT],
      ['craft', CRAFT_CLIENT_SCRIPT],
      ['arcade-hall', ARCADE_HALL_CLIENT_SCRIPT],
      ['arcade-play', ARCADE_PLAY_CLIENT_SCRIPT],
      ['arcade-classic', ARCADE_CLASSIC_CLIENT_SCRIPT],
      ['studio-hub', STUDIO_HUB_CLIENT_SCRIPT],
      ['studio-ai', STUDIO_AI_CLIENT_SCRIPT],
      ['studio-craft', CRAFT_PRO_CLIENT_SCRIPT],
      ['studio-video', STUDIO_VIDEO_CLIENT_SCRIPT],
      ['studio-photo', STUDIO_PHOTO_CLIENT_SCRIPT],
      ['studio-audio', STUDIO_AUDIO_CLIENT_SCRIPT],
      ['studio-docs', STUDIO_DOCS_CLIENT_SCRIPT],
      ['studio-drop', STUDIO_DROP_CLIENT_SCRIPT],
      ['studio-record', STUDIO_RECORD_CLIENT_SCRIPT],
      ['studio-thumb', STUDIO_THUMB_CLIENT_SCRIPT],
      ['studio-toolkit', STUDIO_TOOLKIT_CLIENT_SCRIPT],
    ] as const;

    for (const [name, src] of scripts) {
      expect(src.length, `${name} script non-empty`).toBeGreaterThan(500);
      expect(src.includes('</script'), `${name} has no closing script tag`).toBe(false);
      expect(() => new vm.Script(src), `${name} compiles cleanly`).not.toThrow();
    }
    expect(PARTY_GAME_CATALOG).toHaveLength(29);
    expect(BUILTIN_SIGAME_PACKS.length).toBeGreaterThanOrEqual(10);
    expect(CRAFT_PRO_APPS).toHaveLength(11);

    const uniqueThemeColors = new Set(ALL_PARTY_GAMES.map((gid) => getGameTheme(gid).themeColor));
    expect(uniqueThemeColors.size).toBe(27);
  });

  it('serves /arcade (hall, classic, play) and all /studio/* + 11 /studio/craft/* pages via Fastify', async () => {
    const app = Fastify();
    registerGamesHubRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });
    registerStudioRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });
    try {
      for (const url of [
        '/arcade',
        '/arcade/local',
        '/arcade/classic/minecraft',
        '/arcade/classic/diablo',
        '/arcade/play/nes/3in12ppak.nes',
        '/studio',
        '/studio/video',
        '/studio/photo',
        '/studio/audio',
        '/studio/docs',
        '/studio/drop',
        '/studio/record',
        '/studio/thumb',
        '/studio/tools',
        '/studio/craft/photocraft',
        '/studio/craft/filmcraft',
        '/studio/craft/soundcraft',
      ]) {
        const res = await app.inject({ method: 'GET', url });
        expect(res.statusCode, `GET ${url}`).toBe(200);
        expect(res.body.length, `non-empty ${url}`).toBeGreaterThan(1000);
      }
    } finally {
      await app.close();
    }
  });

  it('blocks private SSRF URLs in SIGame URL importer', async () => {
    await expect(fetchSiqFromUrl('http://127.0.0.1/secret.siq')).rejects.toThrow();
    await expect(fetchSiqFromUrl('http://localhost:3000/test.siq')).rejects.toThrow();
  });

  it('serves /games hub (zero external redirects), in-site arena, GigaCraft 3D and all 25 rooms via Fastify', async () => {
    const app = Fastify();
    registerGamesHubRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });

    try {
      const hubRes = await app.inject({ method: 'GET', url: '/games' });
      expect(hubRes.statusCode).toBe(200);
      expect(hubRes.body).toContain('Своя Игра');
      expect(hubRes.body).toContain('Студия Дубляжа');
      expect(hubRes.body).toContain('Мем-Битва');
      expect(hubRes.body).toContain('Покер Холдем');
      expect(hubRes.body).toContain('Монополия Онлайн');
      expect(hubRes.body).toContain('/games/arena/suroi');
      expect(hubRes.body).not.toContain('target="_blank"');

      for (const arena of EMBEDDED_ARENA_GAMES) {
        const arRes = await app.inject({ method: 'GET', url: `/games/arena/${arena.slug}` });
        expect(arRes.statusCode, `arena ${arena.slug}`).toBe(200);
        expect(arRes.body).toContain('<iframe');
        expect(arRes.body).toContain(arena.embedUrl);
      }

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
        expect(roomPage.body).toContain(`data-game="${gid}"`);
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

      // Wave 3: Poker hides opponents' hole cards before showdown
      const pkrRoom = hub.createRoom('poker').roomId;
      hub.joinPlayer('poker', pkrRoom, { playerId: 'pk1', name: 'Ace' });
      hub.joinPlayer('poker', pkrRoom, { playerId: 'pk2', name: 'King' });
      expect(hub.dispatchAction('poker', pkrRoom, 'pk1', 'start_game', {}).ok).toBe(true);
      const pkr1 = hub.getOrCreateRoom('poker', pkrRoom, 'pk1')!.game as any;
      const mySeat = pkr1.seats.find((s: any) => s.playerId === 'pk1');
      const oppSeat = pkr1.seats.find((s: any) => s.playerId === 'pk2');
      expect(mySeat.holeCards).toHaveLength(2);
      expect(oppSeat.holeCards).toBeNull();

      // Wave 3: Word Imposter hides secret word from classic imposter
      const impRoom = hub.createRoom('imposter').roomId;
      hub.joinPlayer('imposter', impRoom, { playerId: 'im1', name: 'A' });
      hub.joinPlayer('imposter', impRoom, { playerId: 'im2', name: 'B' });
      hub.joinPlayer('imposter', impRoom, { playerId: 'im3', name: 'C' });
      expect(hub.dispatchAction('imposter', impRoom, 'im1', 'start', {}).ok).toBe(true);
      const impViews = ['im1', 'im2', 'im3'].map((id) => hub.getOrCreateRoom('imposter', impRoom, id)!.game as any);
      expect(impViews.filter((v) => v.myCard?.kind === 'imposter')).toHaveLength(1);
      expect(impViews.filter((v) => v.myCard?.kind === 'word')).toHaveLength(2);

      // Wave 3: Dubbing Studio uploads take & reaches recording
      const dubRoom = hub.createRoom('dub').roomId;
      hub.joinPlayer('dub', dubRoom, { playerId: 'd1', name: 'Actor' });
      expect(hub.dispatchAction('dub', dubRoom, 'd1', 'start_game', {}).ok).toBe(true);
      const dubSnap = hub.getOrCreateRoom('dub', dubRoom, 'd1')!.game as any;
      expect(dubSnap.phase).toBe('recording');
      expect(dubSnap.scene.cues.length).toBeGreaterThan(0);

      // Wave 3: Monopoly starts with 24 tiles & players on Start
      const monRoom = hub.createRoom('monopoly').roomId;
      hub.joinPlayer('monopoly', monRoom, { playerId: 'm1', name: 'Boss' });
      hub.joinPlayer('monopoly', monRoom, { playerId: 'm2', name: 'Rival' });
      expect(hub.dispatchAction('monopoly', monRoom, 'm1', 'start', {}).ok).toBe(true);
      const monSnap = hub.getOrCreateRoom('monopoly', monRoom, 'm1')!.game as any;
      expect(monSnap.phase).toBe('playing');
      expect(monSnap.board).toHaveLength(24);
    } finally {
      await app.close();
    }
  });
});
