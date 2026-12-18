import { promisify } from 'node:util';
import { brotliCompress, constants as zlibConstants, gzip } from 'node:zlib';
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import type { Config } from '../config.js';
import { describeForUser } from '../errors.js';
import type { Logger } from '../logger.js';
import type { Metrics } from '../metrics.js';

const brotliAsync = promisify(brotliCompress);
const gzipAsync = promisify(gzip);

const COMPRESSIBLE_CT_RE =
  /^(?:text\/(?:html|css|plain|javascript|xml)|application\/(?:javascript|json|xml|wasm)|image\/svg\+xml)/i;
const MIN_COMPRESS_BYTES = 1_024;
const MAX_SYNC_BUFFER_COMPRESS_BYTES = 4 * 1024 * 1024;

function acceptsEncoding(acceptEnc: string, target: 'br' | 'gzip'): boolean {
  for (const part of acceptEnc.split(',')) {
    const segments = part.trim().split(';');
    const token = segments[0]?.trim().toLowerCase();
    if (token !== target) continue;
    let q = 1;
    for (let i = 1; i < segments.length; i += 1) {
      const param = segments[i]?.trim().toLowerCase() ?? '';
      const eqIdx = param.indexOf('=');
      if (eqIdx > 0 && param.slice(0, eqIdx).trim() === 'q') {
        const parsed = Number.parseFloat(param.slice(eqIdx + 1).trim());
        q = Number.isFinite(parsed) ? parsed : 0;
      }
    }
    if (q > 0) return true;
  }
  return false;
}

export interface HealthChecks {
  database(): Promise<void>;
  cache(): Promise<void>;
}

export interface HttpServerDeps {
  config: Config;
  logger: Logger;
  metrics: Metrics;
  checks: HealthChecks;
}

const CHECK_TIMEOUT_MS = 1_000;

type CheckResult = 'ok' | 'error' | 'timeout';

/**
 * Гоняет одну проверку здоровья наперегонки с таймаутом. Без него зависший
 * Postgres превращает /healthz в зависший запрос, и оркестратор не может
 * отличить заклинивший контейнер от рабочего. Таймер чистится в finally —
 * иначе быстрая проверка всё равно оставляет висящий таймер, и vitest не
 * сможет корректно завершить процесс.
 */
async function runCheck(check: () => Promise<void>): Promise<CheckResult> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), CHECK_TIMEOUT_MS);
  });
  try {
    const result = await Promise.race([check().then((): CheckResult => 'ok'), timeout]);
    return result;
  } catch {
    return 'error';
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Fastify-сервер — зерно для будущих этапов: этап 1 навешивает на него
 * Steam OAuth-колбэк, этап 6 — веб-дашборд. Пока что только здоровье и метрики.
 */
export function createHttpServer(deps: HttpServerDeps): FastifyInstance {
  const server = Fastify({
    logger: false,
    trustProxy: true,
    keepAliveTimeout: 65_000,
    requestTimeout: 60_000,
  });

  server.server.on('connection', (socket) => {
    socket.setNoDelay(true);
  });

  // Встроенное Brotli/Gzip сжатие без лишних зависимостей: уменьшает тяжёлые HTML/JS/CSS/JSON/WASM
  // страницы GigaStudio и Игрового клуба в ~4–5 раз (200 КБ → ~40 КБ) и ускоряет открытие на мобильных сетях.
  server.addHook('onSend', async (request, reply, payload) => {
    if (
      request.method === 'HEAD' ||
      reply.statusCode < 200 ||
      reply.statusCode === 204 ||
      reply.statusCode === 206 ||
      reply.statusCode === 304 ||
      reply.getHeader('content-range')
    ) {
      return payload;
    }
    if (reply.getHeader('content-encoding')) return payload;

    const rawCt = String(reply.getHeader('content-type') ?? '');
    if (!rawCt || rawCt.includes('text/event-stream') || !COMPRESSIBLE_CT_RE.test(rawCt)) {
      return payload;
    }

    const acceptEnc = String(request.headers['accept-encoding'] ?? '');
    const useBr = acceptsEncoding(acceptEnc, 'br');
    const useGzip = !useBr && acceptsEncoding(acceptEnc, 'gzip');
    if (!useBr && !useGzip) return payload;

    let rawBuf: Buffer;
    if (typeof payload === 'string') {
      rawBuf = Buffer.from(payload, 'utf8');
    } else if (Buffer.isBuffer(payload)) {
      rawBuf = payload;
    } else {
      return payload;
    }

    if (rawBuf.length < MIN_COMPRESS_BYTES || rawBuf.length > MAX_SYNC_BUFFER_COMPRESS_BYTES) {
      return payload;
    }

    const isWasm = rawCt.toLowerCase().includes('application/wasm');
    try {
      const compressed = useBr
        ? await brotliAsync(rawBuf, {
            params: {
              [zlibConstants.BROTLI_PARAM_QUALITY]: 4,
              [zlibConstants.BROTLI_PARAM_MODE]: isWasm
                ? zlibConstants.BROTLI_MODE_GENERIC
                : zlibConstants.BROTLI_MODE_TEXT,
            },
          })
        : await gzipAsync(rawBuf, { level: 6 });

      if (compressed.length >= rawBuf.length) return payload;

      reply.header('content-encoding', useBr ? 'br' : 'gzip');
      const existingEtag = reply.getHeader('etag');
      if (typeof existingEtag === 'string') {
        const trimmedEtag = existingEtag.trim();
        if (trimmedEtag.startsWith('"') && !trimmedEtag.startsWith('W/')) {
          reply.header('etag', `W/${trimmedEtag}`);
        }
      }
      const existingVary = reply.getHeader('vary');
      if (!existingVary) {
        reply.header('vary', 'Accept-Encoding');
      } else if (!String(existingVary).toLowerCase().includes('accept-encoding')) {
        reply.header('vary', `${String(existingVary)}, Accept-Encoding`);
      }
      reply.removeHeader('content-length');
      return compressed;
    } catch {
      return payload;
    }
  });

  server.get('/healthz', async (_request, reply) => {
    const [database, cache] = await Promise.all([runCheck(deps.checks.database), runCheck(deps.checks.cache)]);
    const healthy = database === 'ok' && cache === 'ok';

    if (!healthy) {
      deps.logger.warn({ database, cache }, 'проверка здоровья не пройдена');
    }

    return reply.code(healthy ? 200 : 503).send({
      status: healthy ? 'ok' : 'error',
      database,
      cache,
    });
  });

  /**
   * Метрики закрыты по умолчанию, и это исправление реальной дыры, а не паранойя.
   *
   * От внешнего мира их закрывал только Caddy (`respond @metrics 404` в Caddyfile) — то
   * есть защита жила в обвязке, а не в приложении. Стоило переехать на платформу, которая
   * даёт домен сама и никакого Caddy не имеет, как счётчики оказались бы открыты всему
   * интернету: имена команд, число ошибок, имена провайдеров, частота обращений. Не
   * секреты, но карта того, что внутри и где болит.
   *
   * Правило простое: если снаружи endpoint не должен быть виден, это должно быть решено в
   * коде. Обвязка может отсутствовать, а код едет вместе с приложением.
   */
  server.get('/metrics', async (_request, reply) => {
    if (!deps.config.METRICS_ENABLED) return reply.code(404).send({ error: 'Not Found' });
    const body = await deps.metrics.render();
    return reply.header('content-type', deps.metrics.registry.contentType).send(body);
  });

  // Страховка на будущее: без явного обработчика Fastify отдаёт необработанный отказ
  // асинхронного роута как сырой JSON с текстом исключения (в т.ч. внутренние детали —
  // имена переменных окружения, сообщения провайдеров и т.п.). Роуты этого файла и
  // Steam-колбэк уже разбирают свои ошибки сами, но любой будущий роут (веб-дашборд
  // этапа 6) по умолчанию не должен утекать наружу текстом внутренней ошибки.
  server.setErrorHandler<FastifyError>((error, request, reply) => {
    const described = describeForUser(error);

    if (described.incidentId) {
      deps.logger.error({ err: error, incidentId: described.incidentId, url: request.url }, 'необработанная ошибка HTTP-роута');
    } else {
      deps.logger.warn({ err: error, url: request.url }, 'HTTP-роут отклонил запрос ожидаемой ошибкой');
    }

    const statusCode =
      typeof error.statusCode === 'number' && error.statusCode >= 400 && error.statusCode < 600
        ? error.statusCode
        : 500;

    return reply.code(statusCode).send({ error: described.text });
  });

  return server;
}
