import vm from 'node:vm';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import {
  createDefaultStratState,
  registerStratRoutes,
  sanitizeRoomId,
  sanitizeStratState,
  STRAT_CLIENT_SCRIPT,
  STRAT_MAPS,
} from '../../../src/modules/web/strat-board.js';
import {
  registerVodRoutes,
  sanitizeReplayFilm,
  sanitizeVodPatch,
  sanitizeVodRoomId,
  VOD_CLIENT_SCRIPT,
} from '../../../src/modules/web/vod-room.js';

describe('GigaStrat Board (/strat) & GigaVOD Room (/vod)', () => {
  it('validates client scripts without forbidden DOM sinks and sanitizes inputs', () => {
    expect(STRAT_MAPS.length).toBe(17);
    expect(() => new vm.Script(STRAT_CLIENT_SCRIPT)).not.toThrow();
    expect(() => new vm.Script(VOD_CLIENT_SCRIPT)).not.toThrow();
    expect(STRAT_CLIENT_SCRIPT).not.toMatch(/\b(innerHTML|outerHTML|insertAdjacentHTML)\b/);
    expect(VOD_CLIENT_SCRIPT).not.toMatch(/\b(innerHTML|outerHTML|insertAdjacentHTML)\b/);

    expect(sanitizeRoomId('team_a-1')).toBe('team_a-1');
    expect(sanitizeRoomId('../bad')).toBeNull();
    expect(sanitizeVodRoomId('vod_42')).toBe('vod_42');
    expect(sanitizeVodRoomId('a')).toBeNull();

    const dl = createDefaultStratState('dl-cursed-apple', 'Выход в мид');
    expect(dl.slides[0]?.tokens).toHaveLength(12);
    expect(sanitizeStratState(dl)?.title).toBe('Выход в мид');

    expect(sanitizeVodPatch({ mediaUrl: 'javascript:alert(1)' })?.mediaUrl ?? null).toBeNull();
    expect(sanitizeVodPatch({ rate: 0.25, timeSec: 42 })?.rate).toBe(0.25);
    expect(sanitizeReplayFilm({ schemaVersion: 1, players: [{ slot: 0, heroName: 'Haze', side: 'amber' }], frames: [{ t: 0, p: [] }], durationSec: 60 })).not.toBeNull();
  });

  it('serves /strat and /vod room lifecycles with redirects, validation and size guards', async () => {
    const app = Fastify();
    registerStratRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });
    registerVodRoutes(app, { publicBaseUrl: 'https://vichesuki.bothost.tech' });

    const sRedir = await app.inject({ method: 'GET', url: '/strat?map=cs2-mirage' });
    expect(sRedir.statusCode).toBe(302);
    const sUrl = String(sRedir.headers.location);
    const sId = sUrl.split('/').pop()!;
    expect((await app.inject({ method: 'GET', url: sUrl })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/strat/bad!' })).statusCode).toBe(404);
    const sPost = await app.inject({
      method: 'POST',
      url: `/api/strat/${sId}/state`,
      payload: { clientId: 'c1', state: createDefaultStratState('cs2-mirage', 'A Split') },
    });
    expect(sPost.statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: `/api/strat/${sId}/cursor`, payload: { clientId: 'c1', name: 'Ace', color: '#c8ff2e', x: 0.5, y: 0.5, slideIdx: 0 } })).statusCode).toBe(204);

    const vRedir = await app.inject({ method: 'GET', url: '/vod?title=Scrim' });
    expect(vRedir.statusCode).toBe(302);
    const vUrl = String(vRedir.headers.location);
    const vId = vUrl.split('/').pop()!;
    expect((await app.inject({ method: 'GET', url: vUrl })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/vod/bad!' })).statusCode).toBe(404);
    const vSync = await app.inject({
      method: 'POST',
      url: `/api/vod/${vId}/sync`,
      payload: { clientId: 'c1', patch: { playing: true, timeSec: 12.5, rate: 0.5 } },
    });
    expect(vSync.statusCode).toBe(200);
    const vRep = await app.inject({
      method: 'POST',
      url: `/api/vod/${vId}/replay`,
      payload: { schemaVersion: 1, players: [{ slot: 0, heroName: 'Haze', side: 'amber' }], frames: [{ t: 0, p: [] }], durationSec: 120 },
    });
    expect(vRep.statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: `/api/vod/${vId}/replay` })).statusCode).toBe(200);

    await app.close();
  });
});
