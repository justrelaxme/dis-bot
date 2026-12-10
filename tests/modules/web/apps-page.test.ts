import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import Fastify from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import {
  APPS_CLIENT_SCRIPT,
  registerAppsRoutes,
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

describe('apps download hub (/apps)', () => {
  it('scans local binaries with sha256, renders marketing HTML, and exposes valid JS', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'gigasuite-'));
    tempDirs.push(dir);
    writeFileSync(path.join(dir, 'gigalock.exe'), Buffer.from('MZ-test-binary'));

    const apps = scanDownloadableApps({ downloadsDir: dir, env: {} });
    const gl = apps.find((a) => a.spec.id === 'gigalock');
    const rp = apps.find((a) => a.spec.id === 'gigalock-replay');
    expect(gl?.available).toBe(true);
    expect(gl?.downloadUrl).toBe('/downloads/gigalock.exe');
    expect(gl?.sizeBytes).toBe(14);
    expect(gl?.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(rp?.available).toBe(false);

    const html = renderAppsDownloadPage({ apps, draftUrl: '/draft/1', publicBaseUrl: 'https://vichesuki.bothost.tech' });
    expect(html).toContain('GigaSuite');
    expect(html).toContain('GigaLock');
    expect(html).toContain('GigaLock Replay');
    expect(html).toContain('/downloads/gigalock.exe');
    expect(html).toContain(gl!.sha256!);
    for (const item of ROADMAP_APPS) {
      expect(html).toContain(item.name);
    }
    expect(() => new vm.Script(APPS_CLIENT_SCRIPT)).not.toThrow();
  });

  it('serves /apps, /api/apps, /downloads redirect, streams whitelisted exe, and rejects unknown files', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'gigasuite-http-'));
    tempDirs.push(dir);
    writeFileSync(path.join(dir, 'gigalock-replay.exe'), Buffer.from('MZ-replay'));

    const app = Fastify();
    registerAppsRoutes(app, { downloadsDir: dir });

    const pageRes = await app.inject({ method: 'GET', url: '/apps' });
    expect(pageRes.statusCode).toBe(200);
    expect(pageRes.headers['content-type']).toContain('text/html');

    const redirRes = await app.inject({ method: 'GET', url: '/downloads' });
    expect(redirRes.statusCode).toBe(302);
    expect(redirRes.headers.location).toBe('/apps');

    const apiRes = await app.inject({ method: 'GET', url: '/api/apps' });
    expect(apiRes.statusCode).toBe(200);
    const body = apiRes.json() as { apps: { id: string; available: boolean }[]; roadmap: unknown[] };
    expect(body.apps.find((a) => a.id === 'gigalock-replay')?.available).toBe(true);
    expect(body.roadmap.length).toBeGreaterThanOrEqual(6);

    const fileRes = await app.inject({ method: 'GET', url: '/downloads/gigalock-replay.exe' });
    expect(fileRes.statusCode).toBe(200);
    expect(fileRes.headers['content-disposition']).toContain('gigalock-replay.exe');
    expect(fileRes.body).toBe('MZ-replay');

    const blocked = await app.inject({ method: 'GET', url: '/downloads/secret.env' });
    expect(blocked.statusCode).toBe(404);

    await app.close();
  });
});
