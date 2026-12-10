import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import Fastify from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  APPS_CLIENT_SCRIPT,
  CS2_REPLAY_CLIENT_SCRIPT,
  DOTA_REPLAY_CLIENT_SCRIPT,
  DOWNLOADABLE_APPS,
  registerAppsRoutes,
  renderAppDetailPage,
  renderAppsDownloadPage,
  ROADMAP_APPS,
  scanDownloadableApps,
} from '../../../src/modules/web/apps-page.js';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('apps download hub (/apps) & Dota 2D replay viewer', () => {
  it('scans all 8 binaries with sha256/icons, renders marketing HTML, and exposes valid JS', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'gigasuite-'));
    const iconsDir = mkdtempSync(path.join(tmpdir(), 'gigasuite-ico-'));
    tempDirs.push(dir, iconsDir);
    writeFileSync(path.join(dir, 'gigalock-studio.exe'), Buffer.from('MZ-studio-binary'));
    writeFileSync(path.join(iconsDir, 'gigalock-studio.png'), Buffer.from('PNG'));

    const apps = scanDownloadableApps({ downloadsDir: dir, iconsDir, env: {} });
    expect(apps).toHaveLength(14);
    const st = apps.find((a) => a.spec.id === 'gigalock-studio');
    const rp = apps.find((a) => a.spec.id === 'gigalock-replay');
    expect(st?.available).toBe(true);
    expect(st?.downloadUrl).toBe('/downloads/gigalock-studio.exe');
    expect(st?.iconUrl).toBe('/icons/gigalock-studio.png');
    expect(st?.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(rp?.available).toBe(false);

    const html = renderAppsDownloadPage({ apps, draftUrl: '/draft/1', publicBaseUrl: 'https://vichesuki.bothost.tech' });
    for (const spec of DOWNLOADABLE_APPS) {
      expect(html).toContain(spec.name);
      expect(html).toContain(`href="/apps/${spec.id}"`);
    }
    for (const item of ROADMAP_APPS) {
      expect(html).toContain(item.name);
    }
    const detailHtml = renderAppDetailPage({
      app: st!,
      prev: apps[0]!,
      next: rp!,
      readyCount: 1,
      draftUrl: '/draft/1',
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(detailHtml).toContain('/downloads/gigalock-studio.exe');
    expect(detailHtml).toContain(st!.sha256!);
    expect(detailHtml).toContain('singleDemoHost');
    expect(detailHtml).toContain('data-demo-id="gigalock-studio"');
    expect(() => new vm.Script(APPS_CLIENT_SCRIPT)).not.toThrow();
    expect(() => new vm.Script(DOTA_REPLAY_CLIENT_SCRIPT)).not.toThrow();
    expect(() => new vm.Script(CS2_REPLAY_CLIENT_SCRIPT)).not.toThrow();
  });

  it('serves /apps, /dota/replay, /api/apps, /icons, /downloads redirect, streams exe, and blocks unknown files', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'gigasuite-http-'));
    const iconsDir = mkdtempSync(path.join(tmpdir(), 'gigasuite-ico-http-'));
    tempDirs.push(dir, iconsDir);
    writeFileSync(path.join(dir, 'gigadota-replay.exe'), Buffer.from('MZ-dota'));
    writeFileSync(path.join(iconsDir, 'gigadota-replay.png'), Buffer.from('PNG-ico'));

    const app = Fastify();
    registerAppsRoutes(app, { downloadsDir: dir, iconsDir });

    expect((await app.inject({ method: 'GET', url: '/apps' })).statusCode).toBe(200);
    const detailRes = await app.inject({ method: 'GET', url: '/apps/gigalock-studio' });
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body).toContain('data-demo-id="gigalock-studio"');
    expect((await app.inject({ method: 'GET', url: '/apps/does-not-exist' })).statusCode).toBe(404);
    const dotaRes = await app.inject({ method: 'GET', url: '/dota/replay' });
    expect(dotaRes.statusCode).toBe(200);
    expect(dotaRes.body).toContain('drCanvas');

    const cs2Res = await app.inject({ method: 'GET', url: '/cs2/replay' });
    expect(cs2Res.statusCode).toBe(200);
    expect(cs2Res.body).toContain('csCanvas');

    const badScore = await app.inject({ method: 'POST', url: '/api/aim/scores', payload: { playerName: '', scenario: 'bad', score: -5 } });
    expect(badScore.statusCode).toBe(400);

    const postScore = await app.inject({
      method: 'POST',
      url: '/api/aim/scores',
      payload: { playerName: 'Ace', scenario: 'pasu', score: 42500, accuracyPct: 91.4, avgTtkMs: 285, cm360: 51 },
    });
    expect(postScore.statusCode).toBe(201);
    const lbRes = await app.inject({ method: 'GET', url: '/api/aim/scores?scenario=pasu' });
    expect(lbRes.statusCode).toBe(200);
    expect((lbRes.json() as { entries: { playerName: string }[] }).entries[0]?.playerName).toBe('Ace');

    const redirRes = await app.inject({ method: 'GET', url: '/downloads' });
    expect(redirRes.statusCode).toBe(302);
    expect(redirRes.headers.location).toBe('/apps');

    const icoRes = await app.inject({ method: 'GET', url: '/icons/gigadota-replay.png' });
    expect(icoRes.statusCode).toBe(200);
    expect(icoRes.headers['content-type']).toBe('image/png');
    expect((await app.inject({ method: 'GET', url: '/icons/evil.png' })).statusCode).toBe(404);

    const apiRes = await app.inject({ method: 'GET', url: '/api/apps' });
    expect(apiRes.statusCode).toBe(200);
    const body = apiRes.json() as { apps: { id: string; available: boolean }[]; roadmap: unknown[] };
    expect(body.apps).toHaveLength(14);
    expect(body.apps.find((a) => a.id === 'gigadota-replay')?.available).toBe(true);
    expect(body.roadmap).toHaveLength(6);

    const fileRes = await app.inject({ method: 'GET', url: '/downloads/gigadota-replay.exe' });
    expect(fileRes.statusCode).toBe(200);
    expect(fileRes.headers['content-disposition']).toContain('gigadota-replay.exe');
    expect(fileRes.body).toBe('MZ-dota');
    expect((await app.inject({ method: 'GET', url: '/downloads/secret.env' })).statusCode).toBe(404);

    await app.close();
  });
});
