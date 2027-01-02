import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { renderRusKingdomsPage, type RusKingdomsArtifactInfo } from './ruskingdoms-page.js';

export const RUSKINGDOMS_VERSION = '2.1.0';

export interface RusKingdomsStaticSpec {
  readonly id: 'launcher' | 'client-pack' | 'mod-jar' | 'rust-server';
  readonly title: string;
  readonly badge: string;
  readonly fileName: string;
  readonly downloadUrl: string;
  readonly contentType: string;
  readonly expectedSizeBytes: number;
  readonly expectedSha256: string;
  readonly requirements: string;
}

export const RUSKINGDOMS_ARTIFACTS: readonly RusKingdomsStaticSpec[] = [
  {
    id: 'launcher',
    title: 'Автономный лаунчер игры v2.1 (1 клик)',
    badge: 'Windows x64 · Без Minecraft и TLauncher · Всё само',
    fileName: 'RusKingdoms-Launcher.exe',
    downloadUrl: '/downloads/RusKingdoms-Launcher.exe',
    contentType: 'application/vnd.microsoft.portable-executable',
    expectedSizeBytes: 2_635_776,
    expectedSha256: '8480132C15E8CCC7127B8B4611765747D9432CE964A4F8014FE2C69B2B714553',
    requirements: 'Для чистого ПК без игры: скачай 1 файл, введи ник и нажми «ИГРАТЬ» — сам установит Java 17, движок 1.20.1, Fabric, мод v2.1 NFS, шейдеры и сразу запустит игру!',
  },
  {
    id: 'mod-jar',
    title: 'Мод «Королевства Руси» v2.1 NFS (.jar)',
    badge: 'MC 1.20.1 Fabric · 44 авто NFS + Трассы + Космос',
    fileName: 'ruskingdoms-1.0.0.jar',
    downloadUrl: '/downloads/ruskingdoms-1.0.0.jar',
    contentType: 'application/java-archive',
    expectedSizeBytes: 1_333_701,
    expectedSha256: '182D6838E9ABA73E108A9B9CE45D143B5DEF083D2886619F3AF3ECA486CB5A9B',
    requirements: 'Автообновляется лаунчером автоматически. Для ручной установки нужен Fabric 1.20.1 + Fabric API 0.92.2+.',
  },
  {
    id: 'rust-server',
    title: 'Rust Сервер-Бот и Шлюз v2.1',
    badge: 'Windows x64 · ~5 МБ RAM · 0 зависимостей',
    fileName: 'rus-kingdoms-server.exe',
    downloadUrl: '/downloads/rus-kingdoms-server.exe',
    contentType: 'application/vnd.microsoft.portable-executable',
    expectedSizeBytes: 881_152,
    expectedSha256: 'D47F91AD37633B9C57950CADAC729A2B807C6C0EFD27A9B69838424CF310465A',
    requirements: 'MC Protocol 763 прокси/шлюз, веб-портал с живыми картами, бот Telegram/Discord и раздача клиента.',
  },
  {
    id: 'client-pack',
    title: 'ZIP-установщик для своего лаунчера',
    badge: 'ZIP · Резервный установщик в .minecraft',
    fileName: 'ruskingdoms-client-pack.zip',
    downloadUrl: '/downloads/ruskingdoms-client-pack.zip',
    contentType: 'application/zip',
    expectedSizeBytes: 1_309_010,
    expectedSha256: 'C679B2DE142A45E9BC6EC2119E5FBF60B40DBD4F0E20B88CCF4F8551DA0EE2D6',
    requirements: 'Опционально — если вы уже пользуетесь сторонним лаунчером Minecraft и хотите добавить профиль в .minecraft.',
  },
];

export const RUSKINGDOMS_BY_FILENAME = new Map<string, RusKingdomsStaticSpec>(
  RUSKINGDOMS_ARTIFACTS.map((item) => [item.fileName, item]),
);

interface CachedDiskHash {
  readonly mtimeMs: number;
  readonly size: number;
  readonly sha256: string;
}

const diskHashCache = new Map<string, CachedDiskHash>();

function defaultDownloadsDir(): string {
  const fromEnv = process.env['PUBLIC_DOWNLOADS_DIR']?.trim();
  if (fromEnv) return fromEnv;
  const cwdDir = path.resolve(process.cwd(), 'public', 'downloads');
  if (existsSync(cwdDir)) return cwdDir;
  if (existsSync('/opt/app/public/downloads')) return '/opt/app/public/downloads';
  return cwdDir;
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
  }
  return `${(bytes / 1024).toFixed(0)} КБ`;
}

function computeFileSha256Upper(filePath: string, mtimeMs: number, size: number): string {
  const cached = diskHashCache.get(filePath);
  if (cached && cached.mtimeMs === mtimeMs && cached.size === size) {
    return cached.sha256;
  }
  const sha256 = createHash('sha256').update(readFileSync(filePath)).digest('hex').toUpperCase();
  diskHashCache.set(filePath, { mtimeMs, size, sha256 });
  return sha256;
}

export function resolveRusKingdomsArtifact(
  spec: RusKingdomsStaticSpec,
  downloadsDir = defaultDownloadsDir(),
): RusKingdomsArtifactInfo {
  const fullPath = path.join(downloadsDir, spec.fileName);
  if (existsSync(fullPath)) {
    const st = statSync(fullPath);
    const sha256 = computeFileSha256Upper(fullPath, st.mtimeMs, st.size);
    return {
      id: spec.id,
      title: spec.title,
      badge: spec.badge,
      fileName: spec.fileName,
      downloadUrl: spec.downloadUrl,
      contentType: spec.contentType,
      version: RUSKINGDOMS_VERSION,
      available: true,
      sizeBytes: st.size,
      sizeLabel: formatSize(st.size),
      sha256,
      requirements: spec.requirements,
    };
  }
  return {
    id: spec.id,
    title: spec.title,
    badge: spec.badge,
    fileName: spec.fileName,
    downloadUrl: spec.downloadUrl,
    contentType: spec.contentType,
    version: RUSKINGDOMS_VERSION,
    available: false,
    sizeBytes: spec.expectedSizeBytes,
    sizeLabel: formatSize(spec.expectedSizeBytes),
    sha256: spec.expectedSha256,
    requirements: spec.requirements,
  };
}

export function streamRusKingdomsBinary(
  reply: FastifyReply,
  spec: RusKingdomsStaticSpec,
  downloadsDir = defaultDownloadsDir(),
): FastifyReply {
  const fullPath = path.join(downloadsDir, spec.fileName);
  if (!existsSync(fullPath)) {
    return reply.code(404).send({ error: `Artifact ${spec.fileName} is not bundled on this host.` });
  }
  const st = statSync(fullPath);
  const sha256 = computeFileSha256Upper(fullPath, st.mtimeMs, st.size);
  return reply
    .header('content-type', spec.contentType)
    .header('content-disposition', `attachment; filename="${spec.fileName}"`)
    .header('content-length', String(st.size))
    .header('etag', `"${sha256.toLowerCase()}"`)
    .header('cache-control', 'public, max-age=300')
    .header('x-content-type-options', 'nosniff')
    .send(createReadStream(fullPath));
}

export interface RegisterRusKingdomsRoutesOptions {
  readonly downloadsDir?: string;
  readonly publicBaseUrl?: string;
  readonly rustHubUrl?: string;
  readonly mcAddress?: string;
}

export function registerRusKingdomsRoutes(
  server: FastifyInstance,
  options: RegisterRusKingdomsRoutesOptions = {},
): void {
  const dir = options.downloadsDir ?? defaultDownloadsDir();
  const launcherSpec = RUSKINGDOMS_ARTIFACTS[0]!;
  const modJarSpec = RUSKINGDOMS_ARTIFACTS[1]!;
  const rustServerSpec = RUSKINGDOMS_ARTIFACTS[2]!;
  const clientPackSpec = RUSKINGDOMS_ARTIFACTS[3]!;

  server.get('/ruskingdoms', async (_request, reply) => {
    const launcher = resolveRusKingdomsArtifact(launcherSpec, dir);
    const modJar = resolveRusKingdomsArtifact(modJarSpec, dir);
    const rustServer = resolveRusKingdomsArtifact(rustServerSpec, dir);
    const clientPack = resolveRusKingdomsArtifact(clientPackSpec, dir);
    const mcAddress =
      options.mcAddress?.trim() ||
      process.env['RUSKINGDOMS_MC_ADDRESS']?.trim() ||
      (options.publicBaseUrl ? `${new URL(options.publicBaseUrl).hostname}:25565` : '127.0.0.1:25565');

    const html = renderRusKingdomsPage({
      version: RUSKINGDOMS_VERSION,
      launcher,
      clientPack,
      modJar,
      rustServer,
      mcAddress,
      publicBaseUrl: options.publicBaseUrl ?? null,
    });
    return reply.header('cache-control', 'public, max-age=60').type('text/html; charset=utf-8').send(html);
  });

  server.get('/api/ruskingdoms/state', async (_request, reply) => {
    const hubUrl = (options.rustHubUrl ?? process.env['RUSKINGDOMS_HUB_URL'] ?? '').trim().replace(/\/+$/, '');
    if (hubUrl) {
      try {
        const res = await fetch(`${hubUrl}/api/state`, { signal: AbortSignal.timeout(1500) });
        if (res.ok) {
          const data: unknown = await res.json();
          return reply.header('cache-control', 'no-store').send({ live: true, source: 'rust-hub', data });
        }
      } catch {
        // Fallback cleanly to static campaign metadata if Rust hub is offline
      }
    }
    return reply.header('cache-control', 'public, max-age=30').send({
      live: false,
      source: 'portal-static',
      version: RUSKINGDOMS_VERSION,
      minecraft: '1.20.1 Fabric',
      capitals: 5,
      settlements: 30,
      starSystems: 8,
      vehicles: 44,
      nfsCars: 34,
      technologies: 30,
      focuses: 21,
      quests: 12,
      events: 8,
      districts: 6,
      bosses: 3,
      textureResolution: '32x32',
      graphicsPack: [
        'Sodium',
        'Iris',
        'Indium',
        'BetterCombat',
        'PlayerAnimator',
        '3DSkinLayers',
        'EMF',
        'ETF',
        'ComplementaryReimagined',
      ],
      artifacts: {
        launcher: resolveRusKingdomsArtifact(launcherSpec, dir),
        clientPack: resolveRusKingdomsArtifact(clientPackSpec, dir),
        modJar: resolveRusKingdomsArtifact(modJarSpec, dir),
        rustServer: resolveRusKingdomsArtifact(rustServerSpec, dir),
      },
    });
  });

  server.get('/ruskingdoms/download/launcher', async (_request, reply) =>
    streamRusKingdomsBinary(reply, launcherSpec, dir),
  );
  server.get('/ruskingdoms/download/client', async (_request, reply) =>
    streamRusKingdomsBinary(reply, clientPackSpec, dir),
  );
  server.get('/ruskingdoms/download/mod', async (_request, reply) =>
    streamRusKingdomsBinary(reply, modJarSpec, dir),
  );
  server.get('/ruskingdoms/download/server', async (_request, reply) =>
    streamRusKingdomsBinary(reply, rustServerSpec, dir),
  );
}
