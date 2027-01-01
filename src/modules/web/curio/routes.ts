import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { renderCurioPage, type CurioArtifactInfo } from './curio-page.js';

export const CURIO_VERSION = '0.1.0';
export const CURIO_FILENAME = 'curio-lens.exe';
export const CURIO_CONTENT_TYPE = 'application/vnd.microsoft.portable-executable';
const EXPECTED_BYTES = 10_679_296;
const EXPECTED_SHA256 = 'FFE978930EF859FC9287149C699CB6A385130BDB4D7A63B71CB8ED14104F9FED';

interface CachedHash {
  readonly mtimeMs: number;
  readonly size: number;
  readonly sha256: string;
}

const hashCache = new Map<string, CachedHash>();

function defaultDownloadsDir(): string {
  const fromEnv = process.env['PUBLIC_DOWNLOADS_DIR']?.trim();
  if (fromEnv) return fromEnv;
  return path.resolve(process.cwd(), 'public', 'downloads');
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

function computeSha256(filePath: string, mtimeMs: number, size: number): string {
  const cached = hashCache.get(filePath);
  if (cached && cached.mtimeMs === mtimeMs && cached.size === size) {
    return cached.sha256;
  }
  const sha256 = createHash('sha256').update(readFileSync(filePath)).digest('hex').toUpperCase();
  hashCache.set(filePath, { mtimeMs, size, sha256 });
  return sha256;
}

export function resolveCurioArtifact(downloadsDir = defaultDownloadsDir()): CurioArtifactInfo {
  const fullPath = path.join(downloadsDir, CURIO_FILENAME);
  if (existsSync(fullPath)) {
    const st = statSync(fullPath);
    const sha256 = computeSha256(fullPath, st.mtimeMs, st.size);
    return {
      fileName: CURIO_FILENAME,
      downloadUrl: `/downloads/${CURIO_FILENAME}`,
      version: CURIO_VERSION,
      available: true,
      sizeBytes: st.size,
      sizeLabel: formatMb(st.size),
      sha256,
    };
  }
  return {
    fileName: CURIO_FILENAME,
    downloadUrl: `/downloads/${CURIO_FILENAME}`,
    version: CURIO_VERSION,
    available: false,
    sizeBytes: EXPECTED_BYTES,
    sizeLabel: formatMb(EXPECTED_BYTES),
    sha256: EXPECTED_SHA256,
  };
}

export function streamCurioBinary(reply: FastifyReply, downloadsDir = defaultDownloadsDir()): FastifyReply {
  const fullPath = path.join(downloadsDir, CURIO_FILENAME);
  if (!existsSync(fullPath)) {
    return reply.code(404).send({ error: `Artifact ${CURIO_FILENAME} is not bundled on this host.` });
  }
  const st = statSync(fullPath);
  const sha256 = computeSha256(fullPath, st.mtimeMs, st.size);
  return reply
    .header('content-type', CURIO_CONTENT_TYPE)
    .header('content-disposition', `attachment; filename="${CURIO_FILENAME}"`)
    .header('content-length', String(st.size))
    .header('etag', `"${sha256.toLowerCase()}"`)
    .header('cache-control', 'public, max-age=300')
    .header('x-content-type-options', 'nosniff')
    .send(createReadStream(fullPath));
}

export interface RegisterCurioRoutesOptions {
  readonly downloadsDir?: string;
  readonly publicBaseUrl?: string;
}

export function registerCurioRoutes(
  server: FastifyInstance,
  options: RegisterCurioRoutesOptions = {},
): void {
  const dir = options.downloadsDir ?? defaultDownloadsDir();

  server.get('/curio', async (_request, reply) => {
    const windows = resolveCurioArtifact(dir);
    const html = renderCurioPage({
      version: CURIO_VERSION,
      windows,
      publicBaseUrl: options.publicBaseUrl ?? null,
    });
    return reply.header('cache-control', 'public, max-age=60').type('text/html; charset=utf-8').send(html);
  });

  server.get('/api/curio/release', async (_request, reply) => {
    const windows = resolveCurioArtifact(dir);
    return reply.header('cache-control', 'public, max-age=60').send({
      product: 'Curio Lens',
      version: CURIO_VERSION,
      pageUrl: '/curio',
      artifacts: { windows },
    });
  });

  server.get('/curio/download', async (_request, reply) => streamCurioBinary(reply, dir));
}
