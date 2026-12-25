import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { renderRazryvPage, type RazryvArtifactInfo } from './razryv-page.js';

export const RAZRYV_VERSION = '0.1.0';

export interface RazryvStaticSpec {
  readonly id: 'windows' | 'android';
  readonly platformTitle: string;
  readonly platformBadge: string;
  readonly fileName: string;
  readonly downloadUrl: string;
  readonly contentType: string;
  readonly expectedSizeBytes: number;
  readonly expectedSha256: string;
  readonly requirements: string;
  readonly extraMeta?: string;
}

export const RAZRYV_ARTIFACTS: readonly RazryvStaticSpec[] = [
  {
    id: 'windows',
    platformTitle: 'Windows 10 / 11 (x64)',
    platformBadge: 'Portable · 1 файл',
    fileName: 'razryv.exe',
    downloadUrl: '/downloads/razryv.exe',
    contentType: 'application/vnd.microsoft.portable-executable',
    expectedSizeBytes: 8_311_296,
    expectedSha256: '0F5C22553DBB754B941E4B1C102DCB989BD7BE071F2936E0C78947C3A2888948',
    requirements: 'Windows 10/11 x64 · права администратора не требуются (для режима по умолчанию).',
  },
  {
    id: 'android',
    platformTitle: 'Android 7.0 – 15 (arm64-v8a)',
    platformBadge: 'Подписанный APK v2 + v3',
    fileName: 'razryv-android.apk',
    downloadUrl: '/downloads/razryv-android.apk',
    contentType: 'application/vnd.android.package-archive',
    expectedSizeBytes: 2_617_982,
    expectedSha256: '2989A39F60A70721771D2ECDA685DA8246B15FE9102F7157AA3E031C449FD652',
    requirements: 'Android 7.0–15 (arm64-v8a) · локальный VpnService без Root.',
    extraMeta: 'Package ID: dev.razryv.app · Min SDK: 24 · Target SDK: 34 · APK Signature Scheme v2 + v3 (CN=Razryv).',
  },
];

export const RAZRYV_BY_FILENAME = new Map<string, RazryvStaticSpec>(
  RAZRYV_ARTIFACTS.map((item) => [item.fileName, item]),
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
  return path.resolve(process.cwd(), 'public', 'downloads');
}

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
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

export function resolveRazryvArtifact(
  spec: RazryvStaticSpec,
  downloadsDir = defaultDownloadsDir(),
): RazryvArtifactInfo {
  const fullPath = path.join(downloadsDir, spec.fileName);
  if (existsSync(fullPath)) {
    const st = statSync(fullPath);
    const sha256 = computeFileSha256Upper(fullPath, st.mtimeMs, st.size);
    return {
      id: spec.id,
      platformTitle: spec.platformTitle,
      platformBadge: spec.platformBadge,
      fileName: spec.fileName,
      downloadUrl: spec.downloadUrl,
      contentType: spec.contentType,
      version: RAZRYV_VERSION,
      available: true,
      sizeBytes: st.size,
      sizeLabel: formatMegabytes(st.size),
      sha256,
      requirements: spec.requirements,
      ...(spec.extraMeta ? { extraMeta: spec.extraMeta } : {}),
    };
  }
  return {
    id: spec.id,
    platformTitle: spec.platformTitle,
    platformBadge: spec.platformBadge,
    fileName: spec.fileName,
    downloadUrl: spec.downloadUrl,
    contentType: spec.contentType,
    version: RAZRYV_VERSION,
    available: false,
    sizeBytes: spec.expectedSizeBytes,
    sizeLabel: formatMegabytes(spec.expectedSizeBytes),
    sha256: spec.expectedSha256,
    requirements: spec.requirements,
    ...(spec.extraMeta ? { extraMeta: spec.extraMeta } : {}),
  };
}

export function streamRazryvBinary(
  reply: FastifyReply,
  spec: RazryvStaticSpec,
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

export interface RegisterRazryvRoutesOptions {
  readonly downloadsDir?: string;
  readonly publicBaseUrl?: string;
}

export function registerRazryvRoutes(
  server: FastifyInstance,
  options: RegisterRazryvRoutesOptions = {},
): void {
  const dir = options.downloadsDir ?? defaultDownloadsDir();
  const winSpec = RAZRYV_ARTIFACTS[0]!;
  const androidSpec = RAZRYV_ARTIFACTS[1]!;

  server.get('/razryv', async (_request, reply) => {
    const windows = resolveRazryvArtifact(winSpec, dir);
    const android = resolveRazryvArtifact(androidSpec, dir);
    const html = renderRazryvPage({
      version: RAZRYV_VERSION,
      windows,
      android,
      publicBaseUrl: options.publicBaseUrl ?? null,
    });
    return reply.header('cache-control', 'public, max-age=60').type('text/html; charset=utf-8').send(html);
  });

  server.get('/api/razryv/release', async (_request, reply) => {
    const windows = resolveRazryvArtifact(winSpec, dir);
    const android = resolveRazryvArtifact(androidSpec, dir);
    return reply.header('cache-control', 'public, max-age=60').send({
      product: 'Razryv',
      version: RAZRYV_VERSION,
      pageUrl: '/razryv',
      artifacts: {
        windows,
        android: {
          ...android,
          packageId: 'dev.razryv.app',
          abi: 'arm64-v8a',
          minSdk: 24,
          targetSdk: 34,
          signature: 'APK Signature Scheme v2 + v3 (CN=Razryv)',
        },
      },
    });
  });

  server.get('/razryv/download/windows', async (_request, reply) => streamRazryvBinary(reply, winSpec, dir));
  server.get('/razryv/download/android', async (_request, reply) => streamRazryvBinary(reply, androidSpec, dir));
}
