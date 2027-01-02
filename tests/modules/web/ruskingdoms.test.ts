import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { registerAppsRoutes } from '../../../src/modules/web/apps-page.js';
import { registerRusKingdomsRoutes } from '../../../src/modules/web/ruskingdoms/routes.js';

describe('Rus Kingdoms web portal & standalone launcher downloads', () => {
  it('renders /ruskingdoms page, /api/ruskingdoms/state, and streams standalone launcher + mod artifacts', async () => {
    const app = Fastify();
    registerAppsRoutes(app);
    registerRusKingdomsRoutes(app);

    const pageRes = await app.inject({ method: 'GET', url: '/ruskingdoms' });
    expect(pageRes.statusCode).toBe(200);
    expect(pageRes.body).toContain('Королевства Руси');
    expect(pageRes.body).toContain('/downloads/RusKingdoms-Launcher.exe');
    expect(pageRes.body).toContain('/downloads/ruskingdoms-1.0.0.jar');
    expect(pageRes.body).toContain('/downloads/rus-kingdoms-server.exe');

    const appsRes = await app.inject({ method: 'GET', url: '/apps' });
    expect(appsRes.statusCode).toBe(200);
    expect(appsRes.body).toContain('Королевства Руси');
    expect(appsRes.body).toContain('/downloads/RusKingdoms-Launcher.exe');
    expect(appsRes.body).toContain('/ruskingdoms');

    const stateRes = await app.inject({ method: 'GET', url: '/api/ruskingdoms/state' });
    expect(stateRes.statusCode).toBe(200);
    const json = stateRes.json() as { capitals: number; settlements: number; starSystems: number; vehicles: number };
    expect(json.capitals).toBe(5);
    expect(json.settlements).toBe(30);
    expect(json.starSystems).toBe(8);
    expect(json.vehicles).toBe(44);

    const launcherRes = await app.inject({ method: 'GET', url: '/downloads/RusKingdoms-Launcher.exe' });
    expect(launcherRes.statusCode).toBe(200);
    expect(launcherRes.rawPayload.length).toBeGreaterThan(2_000_000);
    expect(launcherRes.rawPayload[0]).toBe(0x4d); // 'M'
    expect(launcherRes.rawPayload[1]).toBe(0x5a); // 'Z'

    const jarRes = await app.inject({ method: 'GET', url: '/downloads/ruskingdoms-1.0.0.jar' });
    expect(jarRes.statusCode).toBe(200);
    expect(jarRes.rawPayload.length).toBeGreaterThan(800_000);
    expect(jarRes.rawPayload[0]).toBe(0x50); // 'P'
    expect(jarRes.rawPayload[1]).toBe(0x4b); // 'K'

    const exeRes = await app.inject({ method: 'GET', url: '/downloads/rus-kingdoms-server.exe' });
    expect(exeRes.statusCode).toBe(200);
    expect(exeRes.rawPayload.length).toBeGreaterThan(800_000);
    expect(exeRes.rawPayload[0]).toBe(0x4d); // 'M'
    expect(exeRes.rawPayload[1]).toBe(0x5a); // 'Z'

    await app.close();
  });
});
