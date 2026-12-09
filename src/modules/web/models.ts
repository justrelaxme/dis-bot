import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance, FastifyReply } from 'fastify';
import type { TournamentGame } from '../tournaments/schema.js';
import { PLANETS } from './worlds.js';

/**
 * Раздача статических 3D-моделей `.glb` и студийных референсов из `public/models/`,
 * а также локального `three` из `node_modules/three`, если он установлен.
 *
 * Имена файлов валидируются строгим регекспом — выход за пределы каталога невозможен.
 */

const SAFE_MODEL = /^[a-z0-9_-]+\.glb$/i;
const SAFE_REF = /^[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;
const SAFE_THREE_PATH = /^[a-z0-9_./-]+\.(js|wasm)$/i;

const MIME_BY_EXT: Record<string, string> = {
  glb: 'model/gltf-binary',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export interface ModelInventory {
  planets: Partial<Record<TournamentGame, string>>;
  refs: Partial<Record<TournamentGame, string>>;
  arenas: Partial<Record<TournamentGame, string>>;
  trophyUrl: string | null;
  founder: { modelUrl: string | null; refUrl: string | null };
  heroes: Record<string, string>;
  heroRefs: Record<string, string>;
  hasLocalThree: boolean;
}

const MODULE_DIR = dirname(fileURLToPath(import.meta.url));

/** Находит корень проекта независимо от `process.cwd()` (актуально для `node /opt/app/dist/src/index.js`). */
export function defaultProjectRoot(): string {
  const candidates = [
    process.cwd(),
    resolve(MODULE_DIR, '..', '..', '..', '..'),
    resolve(MODULE_DIR, '..', '..', '..'),
  ];
  for (const dir of candidates) {
    if (existsSync(join(dir, 'package.json'))) return dir;
  }
  return process.cwd();
}

export function defaultPublicRoot(): string {
  const fromEnv = process.env['PUBLIC_MODELS_DIR']?.trim();
  if (fromEnv) return resolve(fromEnv);
  return resolve(defaultProjectRoot(), 'public', 'models');
}

export function scanModelInventory(
  modelsDir = defaultPublicRoot(),
  projectRoot = defaultProjectRoot(),
): ModelInventory {
  const planets: Partial<Record<TournamentGame, string>> = {};
  const refs: Partial<Record<TournamentGame, string>> = {};
  const arenas: Partial<Record<TournamentGame, string>> = {};
  const heroes: Record<string, string> = {};
  const heroRefs: Record<string, string> = {};
  const founderModel = existsSync(join(modelsDir, 'founder.glb')) ? '/models/founder.glb' : null;
  const trophyUrl = existsSync(join(modelsDir, 'trophy-cup.glb')) ? '/models/trophy-cup.glb' : null;
  let founderRef: string | null = null;
  for (const ext of ['png', 'webp', 'jpg', 'jpeg'] as const) {
    if (existsSync(join(modelsDir, 'refs', `founder.${ext}`))) {
      founderRef = `/models/refs/founder.${ext}`;
      break;
    }
  }

  for (const planet of PLANETS) {
    const g = planet.game;
    if (existsSync(join(modelsDir, `${g}.glb`))) {
      planets[g] = `/models/${g}.glb`;
    }
    if (existsSync(join(modelsDir, `arena-${g}.glb`))) {
      arenas[g] = `/models/arena-${g}.glb`;
    }
    for (const ext of ['png', 'webp', 'jpg', 'jpeg'] as const) {
      if (existsSync(join(modelsDir, 'refs', `${g}.${ext}`))) {
        refs[g] = `/models/refs/${g}.${ext}`;
        break;
      }
    }
  }

  const heroesDir = join(modelsDir, 'heroes');
  if (existsSync(heroesDir)) {
    for (const entry of readdirSync(heroesDir)) {
      if (!SAFE_MODEL.test(entry)) continue;
      const slug = entry.replace(/\.glb$/i, '').toLowerCase();
      heroes[slug] = `/models/heroes/${entry}`;
    }
  }

  const heroRefsDir = join(modelsDir, 'heroes', 'refs');
  if (existsSync(heroRefsDir)) {
    for (const entry of readdirSync(heroRefsDir)) {
      if (!SAFE_REF.test(entry)) continue;
      const slug = entry.replace(/\.(jpg|jpeg|png|webp)$/i, '').toLowerCase();
      heroRefs[slug] = `/models/heroes/refs/${entry}`;
    }
  }

  const hasLocalThree =
    existsSync(join(projectRoot, 'node_modules', 'three', 'build', 'three.module.js')) &&
    existsSync(join(projectRoot, 'node_modules', 'three', 'examples', 'jsm', 'loaders', 'GLTFLoader.js'));

  return { planets, refs, arenas, trophyUrl, founder: { modelUrl: founderModel, refUrl: founderRef }, heroes, heroRefs, hasLocalThree };
}

export function registerModelAssetRoutes(
  server: FastifyInstance,
  options: { modelsDir?: string; projectRoot?: string } = {},
): void {
  const modelsDir = options.modelsDir ?? defaultPublicRoot();
  const projectRoot = options.projectRoot ?? defaultProjectRoot();
  const threeRoot = resolve(projectRoot, 'node_modules', 'three');

  server.get('/api/models', async (_request, reply) => {
    return reply.header('cache-control', 'no-store').send(scanModelInventory(modelsDir, projectRoot));
  });

  function sendFile(reply: FastifyReply, full: string, mime: string, cacheControl: string) {
    const size = statSync(full).size;
    return reply
      .header('cache-control', cacheControl)
      .header('content-length', size)
      .type(mime)
      .send(createReadStream(full));
  }

  const inside = (dir: string, full: string): boolean => full.startsWith(dir.endsWith(sep) ? dir : `${dir}${sep}`);

  server.get<{ Params: { file: string } }>('/models/:file', async (request, reply) => {
    const file = request.params.file;
    if (!SAFE_MODEL.test(file)) return reply.code(400).send({ error: 'Invalid model name.' });
    const dir = resolve(modelsDir);
    const full = resolve(dir, file);
    if (!inside(dir, full) || !existsSync(full)) return reply.code(404).send({ error: 'Not found.' });
    return sendFile(reply, full, 'model/gltf-binary', 'no-cache');
  });

  server.get<{ Params: { file: string } }>('/models/heroes/:file', async (request, reply) => {
    const file = request.params.file;
    if (!SAFE_MODEL.test(file)) return reply.code(400).send({ error: 'Invalid model name.' });
    const dir = resolve(modelsDir, 'heroes');
    const full = resolve(dir, file);
    if (!inside(dir, full) || !existsSync(full)) return reply.code(404).send({ error: 'Not found.' });
    return sendFile(reply, full, 'model/gltf-binary', 'no-cache');
  });

  server.get<{ Params: { file: string } }>('/models/heroes/refs/:file', async (request, reply) => {
    const file = request.params.file;
    if (!SAFE_REF.test(file)) return reply.code(400).send({ error: 'Invalid image name.' });
    const dir = resolve(modelsDir, 'heroes', 'refs');
    const full = resolve(dir, file);
    if (!inside(dir, full) || !existsSync(full)) return reply.code(404).send({ error: 'Not found.' });
    const ext = file.split('.').pop()?.toLowerCase() ?? 'jpg';
    return sendFile(reply, full, MIME_BY_EXT[ext] ?? 'image/jpeg', 'public, max-age=3600');
  });

  server.get<{ Params: { file: string } }>('/models/refs/:file', async (request, reply) => {
    const file = request.params.file;
    if (!SAFE_REF.test(file)) return reply.code(400).send({ error: 'Invalid image name.' });
    const dir = resolve(modelsDir, 'refs');
    const full = resolve(dir, file);
    if (!inside(dir, full) || !existsSync(full)) return reply.code(404).send({ error: 'Not found.' });
    const ext = file.split('.').pop()?.toLowerCase() ?? 'jpg';
    return sendFile(reply, full, MIME_BY_EXT[ext] ?? 'image/jpeg', 'public, max-age=3600');
  });

  // Локальная раздача Three.js ES-модулей после `npm install three` (без зависимости от CDN).
  server.get<{ Params: { '*': string } }>('/vendor/three/*', async (request, reply) => {
    const rel = request.params['*'];
    if (!rel || rel.includes('..') || !SAFE_THREE_PATH.test(rel)) {
      return reply.code(400).send('Invalid module path');
    }
    const full = resolve(threeRoot, rel);
    if (!inside(threeRoot, full) || !existsSync(full)) {
      return reply.code(404).send('Not installed');
    }
    const mime = rel.toLowerCase().endsWith('.wasm') ? 'application/wasm' : 'application/javascript; charset=utf-8';
    return sendFile(reply, full, mime, 'public, max-age=86400');
  });
}
