import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { TOURNAMENT_GAMES } from '../../../src/modules/tournaments/games.js';
import { draftShell } from '../../../src/modules/web/draft-page.js';
import { page } from '../../../src/modules/web/render.js';
import { buildCosmosEngineModule } from '../../../src/modules/web/cosmos-engine-3d.js';
import { CUTOUT_HELPER_CODE } from '../../../src/modules/web/greta-stage.js';
import { HERO_STAGE_3D_CODE } from '../../../src/modules/web/hero-stage-3d.js';
import { scanModelInventory } from '../../../src/modules/web/models.js';
import { UNIVERSE_CLIENT_CODE, renderDraftStudioPage, renderUniversePage } from '../../../src/modules/web/universe-page.js';
import {
  DEADLOCK_FALLBACK_HEROES,
  PLANETS,
  fallbackInhabitants,
  planetByGame,
  renderAtlas,
  renderPlanet,
} from '../../../src/modules/web/worlds.js';

describe('атлас и обитаемые планеты', () => {
  it('покрывает все активные дисциплины сервера', () => {
    const games = new Set(PLANETS.map((planet) => planet.game));
    for (const game of TOURNAMENT_GAMES) {
      expect(games.has(game), `нет планеты для ${game}`).toBe(true);
      expect(fallbackInhabitants(game).length).toBeGreaterThan(0);
    }
    expect(planetByGame('unknown')).toBeNull();
  });

  it('содержит 44 уникальных героя Deadlock', () => {
    expect(DEADLOCK_FALLBACK_HEROES).toHaveLength(44);
    expect(new Set(DEADLOCK_FALLBACK_HEROES.map((hero) => hero.id)).size).toBe(44);
    expect(new Set(DEADLOCK_FALLBACK_HEROES.map((hero) => hero.label)).size).toBe(44);
  });

  it('рендерит орбитальный атлас с ссылками на все планеты', () => {
    const html = renderAtlas({ standalone: true });
    for (const planet of PLANETS) {
      expect(html).toContain(`href="/world/${planet.game}"`);
      expect(html).toContain('data-warp="1"');
    }
  });

  it('рендерит страницу планеты, экранирует имена обитателей и показывает кнопку драфта', () => {
    const planet = planetByGame('deadlock')!;
    const html = renderPlanet({
      planet,
      inhabitants: [{ id: 'x', label: '<script>x</script>' }],
      tournaments: [],
      liveDraftUrl: '/draft/42',
    });

    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).not.toContain('><script>x</script><');
    expect(html).toContain('\\u003cscript>');
    expect(html).toContain('href="/draft/42"');
  });

  it('добавляет data-world, band-compact и варп-док без поломки нейтрального body', () => {
    const planetPage = page('Deadlock', '<p>ok</p>', {
      game: 'deadlock',
      current: '/world/deadlock',
      compactBand: true,
    });
    expect(planetPage).toContain('data-world="deadlock"');
    expect(planetPage).toContain('class="band-compact"');
    expect(planetPage).toContain('class="warp-dock"');
    expect(planetPage).toContain('id="cosmos"');
  });

  it('включает таймлайн, панель подтверждения и переключатель звука на экране драфта', () => {
    const html = draftShell({
      matchId: 1,
      tournamentName: 'Кубок Deadlock',
      game: 'deadlock',
      teams: { a: 'Amber', b: 'Sapphire' },
      you: 'a',
      pool: [{ id: 'bull', label: 'Abrams', group: 'deadlock-heroes' }],
      phases: [{ group: 'deadlock-heroes', total: 1, done: 0, resultIds: [] }],
    });

    expect(html).toContain('id="timeline"');
    expect(html).toContain('id="stageBar"');
    expect(html).toContain('id="sfxBtn"');
    const inlineDraftScript = html.match(/<script>([\s\S]*?)<\/script>/);
    expect(inlineDraftScript).not.toBeNull();
    expect(() => new vm.Script(inlineDraftScript![1]!)).not.toThrow();

    const lolDraft = draftShell({
      matchId: 2,
      tournamentName: 'Кубок LoL',
      game: 'lol',
      teams: { a: 'Blue', b: 'Red' },
      you: 'a',
      pool: [],
      phases: [],
    });
    expect(lolDraft).toContain('href="/worlds"');
    expect(lolDraft).not.toContain('href="/world/lol"');
  });

  it('встроенные клиентские скрипты витрины и пьедестала синтаксически валидны', () => {
    expect(() => new vm.Script(CUTOUT_HELPER_CODE)).not.toThrow();
    expect(() => new vm.Script(HERO_STAGE_3D_CODE)).not.toThrow();
    expect(() => new vm.Script(UNIVERSE_CLIENT_CODE)).not.toThrow();
  });

  it('рендерит бесшовную Greta-витрину с importmap, экранированием и 3D-слотом', () => {
    const models = scanModelInventory();
    const html = renderUniversePage({
      initialGame: 'deadlock',
      liveDrafts: { deadlock: '/draft/1' },
      models,
      tournaments: [
        { id: 1, name: '</script><b>Test</b>', game: 'deadlock', state: 'running', entryMode: 'team', teamSize: 6, entrantCount: 4 },
      ],
    });
    expect(html).toContain('id="planetsStage"');
    expect(html).toContain('id="universeGL"');
    expect(html).toContain('window.createCosmosEngine');
    expect(buildCosmosEngineModule(true)).toContain('/vendor/three/examples/jsm/libs/draco/gltf/');
    expect(html).toContain('type="importmap"');
    expect(html).toContain('window.keyStudioCutout');
    expect(html).toContain('window.createHeroStage');
    expect(html).toContain('44 героя');
    expect(html).not.toContain('</script><b>Test</b>');
    expect(html).toContain('\\u003c/script>');

    const draftHtml = renderDraftStudioPage({ title: 'Драфт', game: 'deadlock', body: '<p>ok</p>', models });
    expect(draftHtml).toContain('id="draftGL"');
    expect(draftHtml).toContain('id="draft3dBoot"');
    expect(draftHtml).toContain('id="draftStageWindow"');
    expect(draftHtml).toContain('id="draftPlanetBg"');
    expect(draftHtml).toContain('href="/world/deadlock"');
    expect(models.arenas.deadlock).toBe('/models/arena-deadlock.glb');
    expect(models.trophyUrl).toBe('/models/trophy-cup.glb');
  });
});
