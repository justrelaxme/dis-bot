import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { renderRusKingdomsPage, type RusKingdomsArtifactInfo } from './ruskingdoms-page.js';

export const RUSKINGDOMS_VERSION = '1.0.0';

export interface RusKingdomsStaticSpec {
  readonly id: 'client-pack' | 'mod-jar' | 'rust-server';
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
    id: 'client-pack',
    title: 'Клиентский пакет (1 клик)',
    badge: 'ZIP · Автоустановка Fabric 1.20.1 + Мод',
    fileName: 'ruskingdoms-client-pack.zip',
    downloadUrl: '/downloads/ruskingdoms-client-pack.zip',
    contentType: 'application/zip',
    expectedSizeBytes: 905_304,
    expectedSha256: '479FFA467F155AC5F135507DAE8A29D3F9C8698AE0371AB864332CD12617E156',
    requirements: 'Windows 10/11 · сам проверит Java 17, поставит Fabric 1.20.1 + Fabric API + мод и пропишет сервер.',
  },
  {
    id: 'mod-jar',
    title: 'Мод «Королевства Руси» (.jar)',
    badge: 'Minecraft 1.20.1 · Fabric Loader',
    fileName: 'ruskingdoms-1.0.0.jar',
    downloadUrl: '/downloads/ruskingdoms-1.0.0.jar',
    contentType: 'application/java-archive',
    expectedSizeBytes: 893_104,
    expectedSha256: 'ECC1C4087DCBA449F1906CD1CD3C6F844D0A86F6743D7503D2A65BAD361D5E7D',
    requirements: 'Для готовой сборки Fabric 1.20.1 + Fabric API 0.92.2+ (клиент и сервер).',
  },
  {
    id: 'rust-server',
    title: 'Rust Сервер-Бот и Шлюз',
    badge: 'Windows x64 · ~5 МБ RAM · 0 зависимостей',
    fileName: 'rus-kingdoms-server.exe',
    downloadUrl: '/downloads/rus-kingdoms-server.exe',
    contentType: 'application/vnd.microsoft.portable-executable',
    expectedSizeBytes: 868_864,
    expectedSha256: '6FE027019A0481EC1444C79F53BC12A0FFF95DBB25F5628CB2CBFB77A446A118',
    requirements: 'MC Protocol 763 прокси/шлюз, веб-портал с картами, бот Telegram/Discord и раздача клиента.',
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
  const clientPackSpec = RUSKINGDOMS_ARTIFACTS[0]!;
  const modJarSpec = RUSKINGDOMS_ARTIFACTS[1]!;
  const rustServerSpec = RUSKINGDOMS_ARTIFACTS[2]!;

  server.get('/ruskingdoms', async (_request, reply) => {
    const clientPack = resolveRusKingdomsArtifact(clientPackSpec, dir);
    const modJar = resolveRusKingdomsArtifact(modJarSpec, dir);
    const rustServer = resolveRusKingdomsArtifact(rustServerSpec, dir);
    const mcAddress =
      options.mcAddress?.trim() ||
      process.env['RUSKINGDOMS_MC_ADDRESS']?.trim() ||
      (options.publicBaseUrl ? `${new URL(options.publicBaseUrl).hostname}:25565` : '127.0.0.1:25565');

    const html = renderRusKingdomsPage({
      version: RUSKINGDOMS_VERSION,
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
      vehicles: 10,
      technologies: 30,
      focuses: 21,
      artifacts: {
        clientPack: resolveRusKingdomsArtifact(clientPackSpec, dir),
        modJar: resolveRusKingdomsArtifact(modJarSpec, dir),
        rustServer: resolveRusKingdomsArtifact(rustServerSpec, dir),
      },
    });
  });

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
