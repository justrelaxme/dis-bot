import { createReadStream, createWriteStream, existsSync, readFileSync } from 'node:fs';
import { lstat, mkdir, open, readdir, rename, rm, stat, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createInflateRaw } from 'node:zlib';
import { FONT_FACE } from '../font.js';
import { studioIcon, type StudioIconName } from './studio-icons.js';

/**
 * On-demand локальный хостинг и русскоязычная оболочка для 11 открытых (Apache-2.0 / MIT)
 * Rust/WASM творческих приложений из `github.com/storytold` внутри GigaStudio (`/studio`).
 *
 * Архитектура без внешних зависимостей:
 * - Сборки скачиваются по требованию напрямую с GitHub Releases и потоково распаковываются
 *   в `path.join(dataDir, 'craft-web', appId)` без хранения архива целиком в RAM.
 * - Строгая защита от zip-slip, симлинков и zip-бомб + сохранение всех файлов лицензий
 *   (`LICENSE-APACHE`, `LICENSE-MIT`, `NOTICE`, `ATTRIBUTION.md`).
 * - Умная гигиена диска: LRU-кэш не более 4 установленных приложений одновременно.
 */

// ═══════════════════════════════════════════════════════════════════════════
// 1. КАТАЛОГ 11 ВЕРИФИЦИРОВАННЫХ RUST/WASM ПРИЛОЖЕНИЙ STORYTOLD
// ═══════════════════════════════════════════════════════════════════════════

export type CraftProCategory = 'photo' | 'video' | 'audio' | 'docs';

export type CraftProAppId =
  | 'photocraft'
  | 'filmcraft'
  | 'soundcraft'
  | 'pdfcraft'
  | 'wordcraft'
  | 'effectcraft'
  | 'figcraft'
  | 'gridcraft'
  | 'deckcraft'
  | 'vectorcraft'
  | 'lightcraft';

export interface CraftProAppMeta {
  readonly id: CraftProAppId;
  readonly name: string;
  readonly ruRole: string;
  readonly desc: string;
  readonly category: CraftProCategory;
  readonly repo: string;
  readonly tag: string;
  readonly zipName: string;
  readonly winName: string;
  readonly sizeMb: number;
  readonly accent: string;
  readonly icon: StudioIconName;
  readonly quickHref: string;
}

export const CRAFT_PRO_APPS: readonly CraftProAppMeta[] = [
  {
    id: 'photocraft',
    name: 'PhotoCraft',
    ruRole: 'Фоторедактор (Photoshop)',
    desc: 'Профессиональные слои, маски, кисти, ретушь и цветокор на движке Rust/WASM.',
    category: 'photo',
    repo: 'photocraft',
    tag: 'v0.24.6',
    zipName: 'photocraft-web-0.24.6.zip',
    winName: 'photocraft-0.24.6-windows-x64.msi',
    sizeMb: 33.4,
    accent: '#38bdf8',
    icon: 'brush',
    quickHref: '/studio/photo',
  },
  {
    id: 'filmcraft',
    name: 'FilmCraft',
    ruRole: 'Видеомонтаж (Premiere)',
    desc: 'Полноценный нелинейный видеоредактор с многодорожечным таймлайном на Rust/WASM.',
    category: 'video',
    repo: 'filmcraft',
    tag: 'v0.21.1',
    zipName: 'filmcraft-web-0.21.1.zip',
    winName: 'filmcraft-0.21.1-windows-x64.msi',
    sizeMb: 22.4,
    accent: '#f43f5e',
    icon: 'film',
    quickHref: '/studio/video',
  },
  {
    id: 'soundcraft',
    name: 'SoundCraft',
    ruRole: 'Аудио DAW (FL / Reaper)',
    desc: 'Цифровая аудиостанция, микшер, эффекты и мастеринг прямо в браузере.',
    category: 'audio',
    repo: 'soundcraft',
    tag: 'v0.21.0',
    zipName: 'soundcraft-web-0.21.0.zip',
    winName: 'soundcraft-0.21.0-windows-x64.msi',
    sizeMb: 11.4,
    accent: '#a855f7',
    icon: 'waveform',
    quickHref: '/studio/audio',
  },
  {
    id: 'pdfcraft',
    name: 'PdfCraft',
    ruRole: 'PDF-редактор (Acrobat)',
    desc: 'Чтение, правка, аннотации и сборка PDF-документов на движке Rust/WASM.',
    category: 'docs',
    repo: 'pdfcraft',
    tag: 'v0.23.2',
    zipName: 'pdfcraft-web-0.23.2.zip',
    winName: 'pdfcraft-0.23.2-windows-x64.msi',
    sizeMb: 47.2,
    accent: '#10b981',
    icon: 'fileText',
    quickHref: '/studio/docs',
  },
  {
    id: 'wordcraft',
    name: 'WordCraft',
    ruRole: 'Текстовый редактор (Word)',
    desc: 'Полноценный редактор документов с вёрсткой и форматированием на Rust.',
    category: 'docs',
    repo: 'wordcraft',
    tag: 'v0.21.0',
    zipName: 'wordcraft-web-0.21.0.zip',
    winName: 'wordcraft-0.21.0-windows-x64.msi',
    sizeMb: 42.0,
    accent: '#2563eb',
    icon: 'type',
    quickHref: '/studio/docs',
  },
  {
    id: 'effectcraft',
    name: 'EffectCraft',
    ruRole: 'Моушн-графика (After Effects)',
    desc: 'Композитинг, ключевые кадры и визуальные эффекты прямо в окне браузера.',
    category: 'video',
    repo: 'effectcraft',
    tag: 'v0.26.0',
    zipName: 'effectcraft-web-0.26.0.zip',
    winName: 'effectcraft-0.26.0-windows-x64.msi',
    sizeMb: 27.2,
    accent: '#ec4899',
    icon: 'sparkles',
    quickHref: '/studio/video',
  },
  {
    id: 'figcraft',
    name: 'FigCraft',
    ruRole: 'UI-Дизайн (Figma)',
    desc: 'Дизайн интерфейсов, прототипы и векторные макеты без регистрации.',
    category: 'photo',
    repo: 'figcraft',
    tag: 'v0.21.0',
    zipName: 'figcraft-web-0.21.0.zip',
    winName: 'figcraft-0.21.0-windows-x64.msi',
    sizeMb: 14.2,
    accent: '#f97316',
    icon: 'layers',
    quickHref: '/studio/photo',
  },
  {
    id: 'gridcraft',
    name: 'GridCraft',
    ruRole: 'Таблицы (Excel)',
    desc: 'Электронные таблицы, формулы и графики на Rust/WASM.',
    category: 'docs',
    repo: 'gridcraft',
    tag: 'v0.20.0',
    zipName: 'gridcraft-web-0.20.0.zip',
    winName: 'gridcraft-0.20.0-windows-x64.msi',
    sizeMb: 13.8,
    accent: '#22c55e',
    icon: 'grid',
    quickHref: '/studio/docs',
  },
  {
    id: 'deckcraft',
    name: 'DeckCraft',
    ruRole: 'Презентации (PowerPoint)',
    desc: 'Редактор слайдов и презентаций на Rust/WASM.',
    category: 'docs',
    repo: 'deckcraft',
    tag: 'v0.20.0',
    zipName: 'deckcraft-web-0.20.0.zip',
    winName: 'deckcraft-0.20.0-windows-x64.msi',
    sizeMb: 13.5,
    accent: '#eab308',
    icon: 'monitor',
    quickHref: '/studio/docs',
  },
  {
    id: 'vectorcraft',
    name: 'VectorCraft',
    ruRole: 'Вектор (Illustrator)',
    desc: 'Кривые Безье, логотипы, иконки и векторные иллюстрации на Rust/WASM.',
    category: 'photo',
    repo: 'vectorcraft',
    tag: 'v0.26.0',
    zipName: 'vectorcraft-web-0.26.0.zip',
    winName: 'vectorcraft-0.26.0-windows-x64.msi',
    sizeMb: 84.4,
    accent: '#f59e0b',
    icon: 'penTool',
    quickHref: '/studio/photo',
  },
  {
    id: 'lightcraft',
    name: 'LightCraft',
    ruRole: 'Проявка фото (Lightroom)',
    desc: 'Неразрушающая цветокоррекция и проявка фотографий на Rust/WASM.',
    category: 'photo',
    repo: 'lightcraft',
    tag: 'v0.23.0',
    zipName: 'lightcraft-web-0.23.0.zip',
    winName: 'lightcraft-0.23.0-windows-x64.msi',
    sizeMb: 88.0,
    accent: '#06b6d4',
    icon: 'sun',
    quickHref: '/studio/photo',
  },
] as const;

export const CRAFT_PRO_APPS_BY_ID: Readonly<Record<CraftProAppId, CraftProAppMeta>> =
  CRAFT_PRO_APPS.reduce(
    (acc, app) => {
      acc[app.id] = app;
      return acc;
    },
    {} as Record<CraftProAppId, CraftProAppMeta>,
  );

export function isCraftProAppId(value: string): value is CraftProAppId {
  return Object.prototype.hasOwnProperty.call(CRAFT_PRO_APPS_BY_ID, value);
}

export function getCraftAppRepoUrl(app: CraftProAppMeta): string {
  return `https://github.com/storytold/${app.repo}`;
}

export function getCraftAppZipUrl(app: CraftProAppMeta): string {
  return `https://github.com/storytold/${app.repo}/releases/download/${app.tag}/${app.zipName}`;
}

export function getCraftAppWinUrl(app: CraftProAppMeta): string {
  return `https://github.com/storytold/${app.repo}/releases/download/${app.tag}/${app.winName}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. КОНСТАНТЫ КЭША, MIME И ПОТОКОВЫЙ PURE-NODE ZIP РАСПАКОВЩИК
// ═══════════════════════════════════════════════════════════════════════════

const CRAFT_WEB_DIR = 'craft-web';
const READY_MARKER_FILE = '.craft-ready.json';
const MAX_CACHED_CRAFT_APPS = 4;

const DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_ZIP_BYTES = 250 * 1024 * 1024;
const MAX_CD_BYTES = 32 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 2_000;
const MAX_ENTRY_UNCOMPRESSED_BYTES = 260 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 512 * 1024 * 1024;
const STALE_TEMP_TTL_MS = 60 * 60 * 1000;
const TOUCH_THROTTLE_MS = 60 * 1000;

const ZIP_EOCD_SIG = 0x06054b50;
const ZIP64_LOCATOR_SIG = 0x07064b50;
const ZIP64_EOCD_SIG = 0x06064b50;
const ZIP_CD_SIG = 0x02014b50;
const ZIP_LOCAL_SIG = 0x04034b50;
const ZIP64_EXTRA_ID = 0x0001;

const MIME_BY_EXT: Readonly<Record<string, string>> = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  cjs: 'application/javascript; charset=utf-8',
  wasm: 'application/wasm',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  map: 'application/json; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  ico: 'image/x-icon',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

const TEXT_FILENAMES = new Set([
  'license',
  'license-apache',
  'license-mit',
  'notice',
  'readme',
  'authors',
  'copying',
]);

export type CraftInstallState = 'not_installed' | 'downloading' | 'extracting' | 'ready' | 'error';

export interface CraftAppStatus {
  readonly appId: CraftProAppId;
  readonly state: CraftInstallState;
  readonly pct: number;
  readonly downloadedMb: number;
  readonly totalMb: number;
  readonly installed: boolean;
  readonly tag: string;
  readonly error?: string;
}

interface CraftReadyMarker {
  readonly appId: CraftProAppId;
  readonly tag: string;
  readonly zipName: string;
  readonly installedAt: string;
  readonly fileCount: number;
  readonly zipBytes: number;
  readonly unpackedBytes: number;
}

interface ParsedZipEntry {
  readonly segments: readonly string[];
  readonly method: number;
  readonly compSize: number;
  readonly uncompSize: number;
  readonly localHeaderOff: number;
}

const appStates = new Map<string, CraftAppStatus>();
const inFlightInstalls = new Map<string, Promise<CraftAppStatus>>();
const lastMarkerTouchAt = new Map<string, number>();

function roundMb(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) return 0;
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function makeStateKey(dataDir: string, appId: CraftProAppId): string {
  return `${path.resolve(dataDir)}::${appId}`;
}

export function getCraftAppDir(dataDir: string, appId: CraftProAppId): string {
  return path.resolve(dataDir, CRAFT_WEB_DIR, appId);
}

function getCraftCacheRoot(dataDir: string): string {
  return path.resolve(dataDir, CRAFT_WEB_DIR);
}

function readValidMarkerSync(dataDir: string, appId: CraftProAppId): CraftReadyMarker | null {
  const app = CRAFT_PRO_APPS_BY_ID[appId];
  const appRoot = getCraftAppDir(dataDir, appId);
  const markerPath = path.join(appRoot, READY_MARKER_FILE);
  const indexPath = path.join(appRoot, 'index.html');
  if (!existsSync(markerPath) || !existsSync(indexPath)) {
    return null;
  }
  try {
    const raw = readFileSync(markerPath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CraftReadyMarker>;
    if (
      parsed.appId === appId &&
      parsed.tag === app.tag &&
      parsed.zipName === app.zipName &&
      typeof parsed.installedAt === 'string'
    ) {
      return {
        appId,
        tag: parsed.tag,
        zipName: parsed.zipName,
        installedAt: parsed.installedAt,
        fileCount: typeof parsed.fileCount === 'number' ? parsed.fileCount : 0,
        zipBytes: typeof parsed.zipBytes === 'number' ? parsed.zipBytes : Math.round(app.sizeMb * 1024 * 1024),
        unpackedBytes: typeof parsed.unpackedBytes === 'number' ? parsed.unpackedBytes : 0,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function touchMarkerThrottled(dataDir: string, appId: CraftProAppId): void {
  const key = makeStateKey(dataDir, appId);
  const now = Date.now();
  const prev = lastMarkerTouchAt.get(key) ?? 0;
  if (now - prev < TOUCH_THROTTLE_MS) return;
  lastMarkerTouchAt.set(key, now);
  const markerPath = path.join(getCraftAppDir(dataDir, appId), READY_MARKER_FILE);
  const ts = new Date(now);
  void utimes(markerPath, ts, ts).catch(() => {
    // Игнорируем гонку при одновременном вытеснении кэша
  });
}

function validateAndSplitZipPath(rawName: string): readonly string[] | null {
  if (!rawName || rawName.includes('\0')) return null;
  const normalized = rawName.replaceAll('\\', '/');
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return null;
  }
  const trimmed = normalized.replace(/\/+$/, '');
  if (!trimmed) return null;

  const segments = trimmed.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.includes(':') || /[\u0000-\u001f\u007f]/.test(seg)) {
      return null;
    }
  }
  return segments;
}

/**
 * Потоково распаковывает стандартный ZIP / ZIP64 с диска в `destDir` через `node:zlib`,
 * не загружая архив целиком в память. Снимает единственный общий корневой каталог
 * (например, `soundcraft-web-0.21.0/index.html` -> `index.html`) и защищает от zip-slip.
 */
export async function extractZipFileToDir(
  zipPath: string,
  destDir: string,
  onProgress?: (extractedEntries: number, totalEntries: number) => void,
): Promise<{ fileCount: number; totalBytes: number }> {
  const fileStat = await stat(zipPath);
  const fileSize = fileStat.size;
  if (fileSize < 22) {
    throw new Error('Скачанный архив повреждён: размер меньше минимального заголовка ZIP.');
  }

  const destRoot = path.resolve(destDir);
  const destRootWithSep = destRoot.endsWith(path.sep) ? destRoot : destRoot + path.sep;
  await mkdir(destRoot, { recursive: true });

  const fh = await open(zipPath, 'r');
  try {
    // 1. Поиск End of Central Directory (EOCD) в последних <= 65 557 байтах файла
    const tailLen = Math.min(fileSize, 65_557);
    const tailBuf = Buffer.allocUnsafe(tailLen);
    await fh.read(tailBuf, 0, tailLen, fileSize - tailLen);

    let eocdInTail = -1;
    let fallbackEocdInTail = -1;
    for (let i = tailLen - 22; i >= 0; i--) {
      if (tailBuf.readUInt32LE(i) === ZIP_EOCD_SIG) {
        if (fallbackEocdInTail < 0) fallbackEocdInTail = i;
        const commentLen = tailBuf.readUInt16LE(i + 20);
        if (i + 22 + commentLen === tailLen) {
          eocdInTail = i;
          break;
        }
      }
    }
    if (eocdInTail < 0) eocdInTail = fallbackEocdInTail;
    if (eocdInTail < 0) {
      throw new Error('Файл не является корректным ZIP-архивом (EOCD не найден).');
    }

    const eocdFilePos = fileSize - tailLen + eocdInTail;
    let cdCount = tailBuf.readUInt16LE(eocdInTail + 10);
    let cdSize = tailBuf.readUInt32LE(eocdInTail + 12);
    let cdOffset = tailBuf.readUInt32LE(eocdInTail + 16);

    // 2. Поддержка ZIP64 EOCD при необходимости
    if (cdCount === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
      if (eocdFilePos < 20) {
        throw new Error('Повреждённый заголовок ZIP64 EOCD Locator.');
      }
      const locBuf = Buffer.allocUnsafe(20);
      await fh.read(locBuf, 0, 20, eocdFilePos - 20);
      if (locBuf.readUInt32LE(0) !== ZIP64_LOCATOR_SIG) {
        throw new Error('Отсутствует ZIP64 EOCD Locator.');
      }
      const z64Offset = Number(locBuf.readBigUInt64LE(8));
      if (!Number.isSafeInteger(z64Offset) || z64Offset < 0 || z64Offset + 56 > fileSize) {
        throw new Error('Некорректное смещение ZIP64 EOCD.');
      }
      const z64Buf = Buffer.allocUnsafe(56);
      await fh.read(z64Buf, 0, 56, z64Offset);
      if (z64Buf.readUInt32LE(0) !== ZIP64_EOCD_SIG) {
        throw new Error('Некорректная сигнатура ZIP64 EOCD.');
      }
      cdCount = Number(z64Buf.readBigUInt64LE(32));
      cdSize = Number(z64Buf.readBigUInt64LE(40));
      cdOffset = Number(z64Buf.readBigUInt64LE(48));
    }

    if (
      !Number.isSafeInteger(cdCount) ||
      cdCount < 0 ||
      cdCount > MAX_ZIP_ENTRIES ||
      !Number.isSafeInteger(cdSize) ||
      cdSize <= 0 ||
      cdSize > MAX_CD_BYTES ||
      !Number.isSafeInteger(cdOffset) ||
      cdOffset < 0 ||
      cdOffset + cdSize > fileSize
    ) {
      throw new Error('Некорректный каталог Central Directory внутри ZIP-архива.');
    }

    // 3. Чтение только Central Directory (несколько КБ) — здесь всегда точные размеры даже при bit 3 Data Descriptor
    const cdBuf = Buffer.allocUnsafe(cdSize);
    await fh.read(cdBuf, 0, cdSize, cdOffset);

    const parsedEntries: ParsedZipEntry[] = [];
    let ptr = 0;
    for (let i = 0; i < cdCount && ptr + 46 <= cdBuf.length; i++) {
      if (cdBuf.readUInt32LE(ptr) !== ZIP_CD_SIG) {
        throw new Error('Повреждена запись Central Directory в ZIP-архиве.');
      }
      const flags = cdBuf.readUInt16LE(ptr + 8);
      if ((flags & 0x0001) !== 0) {
        throw new Error('Зашифрованные ZIP-архивы не поддерживаются.');
      }
      const method = cdBuf.readUInt16LE(ptr + 10);
      let compSize = cdBuf.readUInt32LE(ptr + 20);
      let uncompSize = cdBuf.readUInt32LE(ptr + 24);
      const nameLen = cdBuf.readUInt16LE(ptr + 28);
      const extraLen = cdBuf.readUInt16LE(ptr + 30);
      const commentLen = cdBuf.readUInt16LE(ptr + 32);
      const extAttr = cdBuf.readUInt32LE(ptr + 38);
      let localHeaderOff = cdBuf.readUInt32LE(ptr + 42);

      const nameStart = ptr + 46;
      const extraStart = nameStart + nameLen;
      const entryEnd = extraStart + extraLen + commentLen;
      if (entryEnd > cdBuf.length) {
        throw new Error('Усечённая запись в Central Directory ZIP-архива.');
      }

      const rawName = cdBuf.subarray(nameStart, extraStart).toString('utf8');

      // Разбор ZIP64 extra field (0x0001) при 32-битном переполнении
      if (uncompSize === 0xffffffff || compSize === 0xffffffff || localHeaderOff === 0xffffffff) {
        let ep = extraStart;
        const extraEnd = extraStart + extraLen;
        while (ep + 4 <= extraEnd) {
          const headerId = cdBuf.readUInt16LE(ep);
          const dataSize = cdBuf.readUInt16LE(ep + 2);
          const dataPos = ep + 4;
          const nextEp = dataPos + dataSize;
          if (nextEp > extraEnd) break;
          if (headerId === ZIP64_EXTRA_ID) {
            let zp = dataPos;
            if (uncompSize === 0xffffffff && zp + 8 <= nextEp) {
              uncompSize = Number(cdBuf.readBigUInt64LE(zp));
              zp += 8;
            }
            if (compSize === 0xffffffff && zp + 8 <= nextEp) {
              compSize = Number(cdBuf.readBigUInt64LE(zp));
              zp += 8;
            }
            if (localHeaderOff === 0xffffffff && zp + 8 <= nextEp) {
              localHeaderOff = Number(cdBuf.readBigUInt64LE(zp));
            }
            break;
          }
          ep = nextEp;
        }
      }

      ptr = entryEnd;

      // Отбрасываем директории и служебные файлы macOS
      const slashNorm = rawName.replaceAll('\\', '/');
      if (slashNorm.endsWith('/') || slashNorm.startsWith('__MACOSX/')) {
        continue;
      }

      // Защита от Unix-симлинков
      const unixMode = (extAttr >>> 16) & 0o170000;
      if (unixMode === 0o120000) {
        throw new Error(`Символическая ссылка в ZIP запрещена: ${rawName}`);
      }

      if (method !== 0 && method !== 8) {
        throw new Error(`Неподдерживаемый метод сжатия ZIP (${method}) для ${rawName}.`);
      }

      if (
        !Number.isSafeInteger(compSize) ||
        compSize < 0 ||
        !Number.isSafeInteger(uncompSize) ||
        uncompSize < 0 ||
        uncompSize > MAX_ENTRY_UNCOMPRESSED_BYTES
      ) {
        throw new Error(`Недопустимый размер файла в архиве: ${rawName}`);
      }

      const segments = validateAndSplitZipPath(rawName);
      if (!segments) {
        throw new Error(`Небезопасный путь внутри ZIP-архива (zip-slip): ${rawName}`);
      }

      parsedEntries.push({
        segments,
        method,
        compSize,
        uncompSize,
        localHeaderOff,
      });
    }

    if (parsedEntries.length === 0) {
      throw new Error('ZIP-архив не содержит файлов.');
    }

    // 4. Снятие единственного общего верхнего каталога (например `soundcraft-web-0.21.0/`)
    const firstTop = parsedEntries[0]?.segments[0];
    const stripCommonTop =
      firstTop !== undefined &&
      parsedEntries.every((entry) => entry.segments.length >= 2 && entry.segments[0] === firstTop);

    // 5. Потоковая распаковка каждого файла прямо на диск
    const localHeaderBuf = Buffer.allocUnsafe(30);
    let totalBytes = 0;
    let extractedCount = 0;

    for (const entry of parsedEntries) {
      const relSegments = stripCommonTop ? entry.segments.slice(1) : entry.segments;
      if (relSegments.length === 0) continue;
      if (relSegments.length === 1 && relSegments[0] === READY_MARKER_FILE) {
        throw new Error('Архив не может перезаписывать служебный маркер кэша.');
      }

      const targetPath = path.resolve(destRoot, ...relSegments);
      if (!targetPath.startsWith(destRootWithSep)) {
        throw new Error(`Нарушение границ каталога при распаковке: ${relSegments.join('/')}`);
      }

      if (entry.localHeaderOff < 0 || entry.localHeaderOff + 30 > fileSize) {
        throw new Error('Некорректное смещение Local File Header в ZIP.');
      }
      await fh.read(localHeaderBuf, 0, 30, entry.localHeaderOff);
      if (localHeaderBuf.readUInt32LE(0) !== ZIP_LOCAL_SIG) {
        throw new Error('Повреждён Local File Header в ZIP.');
      }
      const lNameLen = localHeaderBuf.readUInt16LE(26);
      const lExtraLen = localHeaderBuf.readUInt16LE(28);
      const dataStart = entry.localHeaderOff + 30 + lNameLen + lExtraLen;
      if (dataStart + entry.compSize > fileSize) {
        throw new Error('Данные записи выходят за пределы ZIP-архива.');
      }

      await mkdir(path.dirname(targetPath), { recursive: true });

      if (entry.compSize === 0) {
        await writeFile(targetPath, Buffer.alloc(0));
      } else {
        let entryWritten = 0;
        const sizeGuard = new Transform({
          transform(chunk: Buffer, _encoding, callback) {
            entryWritten += chunk.length;
            totalBytes += chunk.length;
            if (entryWritten > MAX_ENTRY_UNCOMPRESSED_BYTES || totalBytes > MAX_TOTAL_UNCOMPRESSED_BYTES) {
              callback(new Error('Превышен лимит распакованного размера архива (защита от zip-bomb).'));
              return;
            }
            callback(null, chunk);
          },
        });

        const readStream = createReadStream(zipPath, {
          start: dataStart,
          end: dataStart + entry.compSize - 1,
          highWaterMark: 64 * 1024,
        });
        const writeStream = createWriteStream(targetPath);

        if (entry.method === 0) {
          await pipeline(readStream, sizeGuard, writeStream);
        } else {
          await pipeline(readStream, createInflateRaw(), sizeGuard, writeStream);
        }
      }

      extractedCount += 1;
      onProgress?.(extractedCount, parsedEntries.length);
    }

    return { fileCount: extractedCount, totalBytes };
  } finally {
    await fh.close();
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. ON-DEMAND УСТАНОВЩИК, ПРОГРЕСС, LRU-ГИГИЕНА ДИСКА И СТАТИЧЕСКИЙ РЕЗОЛВЕР
// ═══════════════════════════════════════════════════════════════════════════

export function getCraftAppStatus(dataDir: string, appId: CraftProAppId): CraftAppStatus {
  const app = CRAFT_PRO_APPS_BY_ID[appId];
  const key = makeStateKey(dataDir, appId);

  // Во время активной загрузки/распаковки отдаём живой прогресс из памяти
  if (inFlightInstalls.has(key)) {
    const live = appStates.get(key);
    if (live) return live;
  }

  // Проверяем фактическое наличие актуальной сборки на диске
  const marker = readValidMarkerSync(dataDir, appId);
  if (marker) {
    const mb = marker.zipBytes > 0 ? roundMb(marker.zipBytes) : app.sizeMb;
    const ready: CraftAppStatus = {
      appId,
      state: 'ready',
      pct: 100,
      downloadedMb: mb,
      totalMb: mb,
      installed: true,
      tag: app.tag,
    };
    appStates.set(key, ready);
    return ready;
  }

  // Сохраняем статус последней ошибки до следующей попытки запуска
  const cached = appStates.get(key);
  if (cached?.state === 'error') {
    return cached;
  }

  // Если каталог был удалён или вытеснен LRU — сбрасываем устаревшее состояние
  if (cached) {
    appStates.delete(key);
  }

  return {
    appId,
    state: 'not_installed',
    pct: 0,
    downloadedMb: 0,
    totalMb: app.sizeMb,
    installed: false,
    tag: app.tag,
  };
}

export function listCraftAppsStatus(dataDir: string): readonly CraftAppStatus[] {
  return CRAFT_PRO_APPS.map((app) => getCraftAppStatus(dataDir, app.id));
}

async function pruneCraftAppCache(dataDir: string, keepAppId: CraftProAppId): Promise<void> {
  const cacheRoot = getCraftCacheRoot(dataDir);
  if (!existsSync(cacheRoot)) return;

  const entries = await readdir(cacheRoot, { withFileTypes: true }).catch(() => []);
  const now = Date.now();

  interface CachedAppEntry {
    readonly appId: CraftProAppId;
    readonly dirPath: string;
    readonly mtimeMs: number;
    readonly sizeMb: number;
    readonly active: boolean;
  }

  const installedApps: CachedAppEntry[] = [];

  for (const dirent of entries) {
    const fullPath = path.join(cacheRoot, dirent.name);

    // Подчищаем старые временные файлы/каталоги после аварийных остановок
    if (dirent.name.startsWith('.download-') || dirent.name.startsWith('.staging-') || dirent.name.startsWith('.old-')) {
      try {
        const st = await stat(fullPath);
        if (now - st.mtimeMs > STALE_TEMP_TTL_MS) {
          await rm(fullPath, { recursive: true, force: true });
        }
      } catch {
        // Уже удалён
      }
      continue;
    }

    if (!dirent.isDirectory() || !isCraftProAppId(dirent.name)) {
      continue;
    }

    const candidateId = dirent.name;
    const key = makeStateKey(dataDir, candidateId);
    const active = candidateId === keepAppId || inFlightInstalls.has(key);
    const markerPath = path.join(fullPath, READY_MARKER_FILE);
    let mtimeMs = 0;
    try {
      const st = await stat(existsSync(markerPath) ? markerPath : fullPath);
      mtimeMs = st.mtimeMs;
    } catch {
      mtimeMs = 0;
    }

    installedApps.push({
      appId: candidateId,
      dirPath: fullPath,
      mtimeMs,
      sizeMb: CRAFT_PRO_APPS_BY_ID[candidateId].sizeMb,
      active,
    });
  }

  if (installedApps.length <= MAX_CACHED_CRAFT_APPS) {
    return;
  }

  // LRU-вытеснение по времени последнего использования (при равенстве — сначала более тяжёлые)
  const evictable = installedApps
    .filter((item) => !item.active)
    .sort((a, b) => a.mtimeMs - b.mtimeMs || b.sizeMb - a.sizeMb);

  let remaining = installedApps.length;
  for (const victim of evictable) {
    if (remaining <= MAX_CACHED_CRAFT_APPS) break;
    await rm(victim.dirPath, { recursive: true, force: true }).catch(() => {
      // Игнорируем временную блокировку файла на Windows
    });
    const key = makeStateKey(dataDir, victim.appId);
    if (!inFlightInstalls.has(key)) {
      appStates.delete(key);
      lastMarkerTouchAt.delete(key);
    }
    remaining -= 1;
  }
}

async function downloadZipToFile(
  url: string,
  destZipPath: string,
  fallbackTotalMb: number,
  onProgress: (downloadedBytes: number, totalBytes: number) => void,
): Promise<number> {
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    headers: {
      'user-agent': 'GigaStudio-CraftHost/1.0 (+https://github.com/storytold)',
      accept: 'application/octet-stream, application/zip, */*',
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub Releases вернул HTTP ${response.status} (${response.statusText || 'ошибка загрузки'}).`);
  }
  if (!response.body) {
    throw new Error('Пустое тело ответа при скачивании сборки с GitHub Releases.');
  }

  const contentLengthRaw = response.headers.get('content-length');
  const parsedLength = contentLengthRaw ? Number.parseInt(contentLengthRaw, 10) : Number.NaN;
  const totalBytes =
    Number.isFinite(parsedLength) && parsedLength > 0
      ? parsedLength
      : Math.round(fallbackTotalMb * 1024 * 1024);

  if (Number.isFinite(parsedLength) && parsedLength > MAX_ZIP_BYTES) {
    throw new Error(`Размер архива превышает безопасный лимит (${roundMb(MAX_ZIP_BYTES)} МБ).`);
  }

  const writer = createWriteStream(destZipPath);
  const reader = response.body.getReader();
  let downloadedBytes = 0;
  let lastEmitAt = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      downloadedBytes += value.byteLength;
      if (downloadedBytes > MAX_ZIP_BYTES) {
        throw new Error(`Загрузка остановлена: превышен лимит размера (${roundMb(MAX_ZIP_BYTES)} МБ).`);
      }

      if (!writer.write(value)) {
        await new Promise<void>((resolve, reject) => {
          const onDrain = (): void => {
            writer.off('error', onError);
            resolve();
          };
          const onError = (err: Error): void => {
            writer.off('drain', onDrain);
            reject(err);
          };
          writer.once('drain', onDrain);
          writer.once('error', onError);
        });
      }

      const now = Date.now();
      if (now - lastEmitAt >= 120) {
        lastEmitAt = now;
        onProgress(downloadedBytes, Math.max(totalBytes, downloadedBytes));
      }
    }

    await new Promise<void>((resolve, reject) => {
      writer.once('error', reject);
      writer.end(() => resolve());
    });
    onProgress(downloadedBytes, Math.max(totalBytes, downloadedBytes));
    return downloadedBytes;
  } catch (err) {
    writer.destroy();
    await reader.cancel().catch(() => {});
    throw err;
  }
}

async function runCraftAppInstall(dataDir: string, appId: CraftProAppId): Promise<CraftAppStatus> {
  const app = CRAFT_PRO_APPS_BY_ID[appId];
  const key = makeStateKey(dataDir, appId);
  const cacheRoot = getCraftCacheRoot(dataDir);
  const appRoot = getCraftAppDir(dataDir, appId);
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tmpZipPath = path.join(cacheRoot, `.download-${appId}-${nonce}.zip`);
  const stagingDir = path.join(cacheRoot, `.staging-${appId}-${nonce}`);
  const oldBackupDir = path.join(cacheRoot, `.old-${appId}-${nonce}`);

  try {
    await mkdir(cacheRoot, { recursive: true });

    // 1. Скачивание официального web-zip с GitHub Releases (прогресс 0% -> 80%)
    const zipUrl = getCraftAppZipUrl(app);
    const downloadedBytes = await downloadZipToFile(zipUrl, tmpZipPath, app.sizeMb, (doneBytes, totalBytes) => {
      const ratio = totalBytes > 0 ? Math.min(1, doneBytes / totalBytes) : 0;
      appStates.set(key, {
        appId,
        state: 'downloading',
        pct: clampPct(ratio * 80),
        downloadedMb: roundMb(doneBytes),
        totalMb: roundMb(totalBytes) || app.sizeMb,
        installed: false,
        tag: app.tag,
      });
    });

    const actualTotalMb = roundMb(downloadedBytes) || app.sizeMb;

    // 2. Потоковая распаковка на диск во временный каталог stagingDir (прогресс 80% -> 98%)
    appStates.set(key, {
      appId,
      state: 'extracting',
      pct: 82,
      downloadedMb: actualTotalMb,
      totalMb: actualTotalMb,
      installed: false,
      tag: app.tag,
    });

    const { fileCount, totalBytes: unpackedBytes } = await extractZipFileToDir(
      tmpZipPath,
      stagingDir,
      (doneEntries, totalEntries) => {
        const ratio = totalEntries > 0 ? Math.min(1, doneEntries / totalEntries) : 1;
        appStates.set(key, {
          appId,
          state: 'extracting',
          pct: clampPct(82 + ratio * 16),
          downloadedMb: actualTotalMb,
          totalMb: actualTotalMb,
          installed: false,
          tag: app.tag,
        });
      },
    );

    if (!existsSync(path.join(stagingDir, 'index.html'))) {
      throw new Error('В распакованной сборке не найден файл index.html.');
    }

    // 3. Запись маркера готовности и атомарная подмена целевого каталога
    const marker: CraftReadyMarker = {
      appId,
      tag: app.tag,
      zipName: app.zipName,
      installedAt: new Date().toISOString(),
      fileCount,
      zipBytes: downloadedBytes,
      unpackedBytes,
    };
    await writeFile(path.join(stagingDir, READY_MARKER_FILE), JSON.stringify(marker, null, 2), 'utf8');

    let movedExisting = false;
    if (existsSync(appRoot)) {
      await rename(appRoot, oldBackupDir);
      movedExisting = true;
    }

    try {
      await rename(stagingDir, appRoot);
    } catch (swapErr) {
      if (movedExisting && existsSync(oldBackupDir) && !existsSync(appRoot)) {
        await rename(oldBackupDir, appRoot).catch(() => {});
      }
      throw swapErr;
    }

    if (movedExisting) {
      await rm(oldBackupDir, { recursive: true, force: true }).catch(() => {});
    }

    // 4. Применяем LRU-лимит диска (максимум 4 установленных приложения)
    await pruneCraftAppCache(dataDir, appId);

    const readyStatus: CraftAppStatus = {
      appId,
      state: 'ready',
      pct: 100,
      downloadedMb: actualTotalMb,
      totalMb: actualTotalMb,
      installed: true,
      tag: app.tag,
    };
    appStates.set(key, readyStatus);
    lastMarkerTouchAt.set(key, Date.now());
    return readyStatus;
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const errorStatus: CraftAppStatus = {
      appId,
      state: 'error',
      pct: 0,
      downloadedMb: 0,
      totalMb: app.sizeMb,
      installed: false,
      tag: app.tag,
      error: rawMsg || 'Не удалось подготовить веб-сборку.',
    };
    appStates.set(key, errorStatus);
    return errorStatus;
  } finally {
    await rm(tmpZipPath, { force: true }).catch(() => {});
    await rm(stagingDir, { recursive: true, force: true }).catch(() => {});
    await rm(oldBackupDir, { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Гарантирует готовность Rust/WASM-сборки на диске: дедуплицирует параллельные запросы,
 * отслеживает прогресс в памяти и никогда не бросает необработанное исключение (при сбое
 * возвращает статус `state: 'error'`).
 */
export function ensureCraftAppReady(dataDir: string, appId: CraftProAppId): Promise<CraftAppStatus> {
  const app = CRAFT_PRO_APPS_BY_ID[appId];
  const key = makeStateKey(dataDir, appId);

  const existingPromise = inFlightInstalls.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const marker = readValidMarkerSync(dataDir, appId);
  if (marker) {
    touchMarkerThrottled(dataDir, appId);
    const mb = marker.zipBytes > 0 ? roundMb(marker.zipBytes) : app.sizeMb;
    const ready: CraftAppStatus = {
      appId,
      state: 'ready',
      pct: 100,
      downloadedMb: mb,
      totalMb: mb,
      installed: true,
      tag: app.tag,
    };
    appStates.set(key, ready);
    return Promise.resolve(ready);
  }

  // Синхронно переводим статус в `downloading` до первого await, чтобы немедленный poll видел старт
  appStates.set(key, {
    appId,
    state: 'downloading',
    pct: 0,
    downloadedMb: 0,
    totalMb: app.sizeMb,
    installed: false,
    tag: app.tag,
  });

  const promise = runCraftAppInstall(dataDir, appId).finally(() => {
    inFlightInstalls.delete(key);
  });
  inFlightInstalls.set(key, promise);
  return promise;
}

function resolveMimeType(filePath: string): string {
  const base = path.basename(filePath).toLowerCase();
  if (TEXT_FILENAMES.has(base)) {
    return 'text/plain; charset=utf-8';
  }
  const dotIdx = base.lastIndexOf('.');
  if (dotIdx > 0 && dotIdx < base.length - 1) {
    const ext = base.slice(dotIdx + 1);
    const matched = MIME_BY_EXT[ext];
    if (matched) return matched;
  }
  return 'application/octet-stream';
}

/**
 * Безопасно разрешает относительный путь внутри установленной сборки Craft Pro
 * со строгой проверкой границ каталога (`absPath.startsWith(appRoot + path.sep)`).
 */
export async function resolveCraftAppFile(
  dataDir: string,
  appId: CraftProAppId,
  relPath: string,
): Promise<{ absPath: string; mime: string } | null> {
  if (!isCraftProAppId(appId)) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(relPath);
  } catch {
    return null;
  }

  if (decoded.includes('\0') || decoded.includes('\\')) {
    return null;
  }

  const trimmed = decoded.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\/{2,}/g, '/');
  const effectiveRel = trimmed === '' ? 'index.html' : trimmed;
  if (/^[a-zA-Z]:/.test(effectiveRel)) {
    return null;
  }

  const segments = effectiveRel.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.includes(':') || /[\u0000-\u001f\u007f]/.test(seg)) {
      return null;
    }
  }

  // Не отдаём внутренний маркер кэша наружу
  if (segments.length === 1 && segments[0] === READY_MARKER_FILE) {
    return null;
  }

  const appRoot = getCraftAppDir(dataDir, appId);
  const appRootWithSep = appRoot.endsWith(path.sep) ? appRoot : appRoot + path.sep;

  // Storytold web zips place wasm-bindgen `snippets/` at the archive root while
  // `app/<app>-web.js` imports `./snippets/...`, producing `/studio/craft/:id/app/app/snippets/...`.
  // Check exact match first (e.g. `app/photocraft-web.js`), then normalize accidental leading `app/`
  // segments so `snippets/...` and root assets never 404.
  const candidates: (readonly string[])[] = [segments];
  if (segments[0] === 'app' && segments.length > 1) {
    let rest = segments.slice(1);
    while (rest.length > 0) {
      candidates.push(rest);
      if (rest[0] === 'app' && rest.length > 1) {
        rest = rest.slice(1);
      } else {
        break;
      }
    }
  } else if (effectiveRel !== 'index.html') {
    candidates.push(['app', ...segments]);
  }

  for (const cand of candidates) {
    if (cand.length === 1 && cand[0] === READY_MARKER_FILE) {
      continue;
    }
    const absPath = path.resolve(appRoot, ...cand);
    if (!absPath.startsWith(appRootWithSep)) {
      continue;
    }
    try {
      const st = await lstat(absPath);
      if (!st.isFile()) {
        continue;
      }
      if (cand.length === 1 && cand[0] === 'index.html') {
        touchMarkerThrottled(dataDir, appId);
      }
      return {
        absPath,
        mime: resolveMimeType(absPath),
      };
    } catch {
      // Try next normalized candidate
    }
  }

  return null;
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. РУССКОЯЗЫЧНАЯ ОБОЛОЧКА PRO DARKROOM (`renderCraftProAppPage`)
// ═══════════════════════════════════════════════════════════════════════════

export interface RenderCraftProAppPageOptions {
  readonly installed?: boolean;
}

const CATEGORY_ORDER: readonly CraftProCategory[] = ['photo', 'video', 'audio', 'docs'];

const CATEGORY_LABELS: Readonly<Record<CraftProCategory, string>> = {
  photo: 'Фото, вектор и UI',
  video: 'Видео и моушн',
  audio: 'Звук и DAW',
  docs: 'Документы и таблицы',
};

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const CRAFT_PRO_CLIENT_SCRIPT = `
(() => {
  const root = document.getElementById('craftRoot');
  if (!root) return;

  const appId = root.dataset.appId || '';
  const appName = root.dataset.appName || 'Craft Pro';
  const appRole = root.dataset.appRole || '';
  const initiallyInstalled = root.dataset.installed === 'true';
  const fallbackTotalMb = Number(root.dataset.sizeMb || '0') || 0;

  const switcher = document.getElementById('craftSwitcher');
  const switcherBtn = document.getElementById('craftSwitcherBtn');
  const switcherMenu = document.getElementById('craftSwitcherMenu');
  const licenseWrap = document.getElementById('craftLicenseWrap');
  const licenseBtn = document.getElementById('craftLicenseBtn');
  const licensePopover = document.getElementById('craftLicensePopover');
  const fsBtn = document.getElementById('craftFullscreenBtn');
  const fsEnterIcon = document.getElementById('craftFsEnterIcon');
  const fsExitIcon = document.getElementById('craftFsExitIcon');
  const fsLabel = document.getElementById('craftFullscreenLabel');
  const stage = document.getElementById('craftStage');

  function setMenuOpen(open) {
    if (!switcherMenu || !switcherBtn) return;
    switcherMenu.hidden = !open;
    switcherBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && licensePopover && licenseBtn) {
      licensePopover.hidden = true;
      licenseBtn.setAttribute('aria-expanded', 'false');
    }
  }

  function setLicenseOpen(open) {
    if (!licensePopover || !licenseBtn) return;
    licensePopover.hidden = !open;
    licenseBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && switcherMenu && switcherBtn) {
      switcherMenu.hidden = true;
      switcherBtn.setAttribute('aria-expanded', 'false');
    }
  }

  if (switcherBtn && switcherMenu) {
    switcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenuOpen(switcherMenu.hidden);
    });
  }

  if (licenseBtn && licensePopover) {
    licenseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setLicenseOpen(licensePopover.hidden);
    });
  }

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (switcher && target instanceof Node && !switcher.contains(target)) {
      setMenuOpen(false);
    }
    if (licenseWrap && target instanceof Node && !licenseWrap.contains(target)) {
      setLicenseOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setMenuOpen(false);
      setLicenseOpen(false);
    }
  });

  function syncFullscreenButton() {
    if (!fsBtn) return;
    const isFs = Boolean(document.fullscreenElement);
    if (fsEnterIcon) fsEnterIcon.hidden = isFs;
    if (fsExitIcon) fsExitIcon.hidden = !isFs;
    if (fsLabel) fsLabel.textContent = isFs ? 'Выйти' : 'Полный экран';
    fsBtn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', () => {
      if (document.fullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener('fullscreenchange', syncFullscreenButton);
    syncFullscreenButton();
  }

  if (initiallyInstalled || !appId || !stage) {
    return;
  }

  const splash = document.getElementById('craftSplash');
  const phaseEl = document.getElementById('craftPhaseLabel');
  const pctEl = document.getElementById('craftPctLabel');
  const sizeEl = document.getElementById('craftSizeLabel');
  const barFill = document.getElementById('craftProgressFill');
  const errBox = document.getElementById('craftErrorBox');
  const errMsg = document.getElementById('craftErrorMsg');
  const retryBtn = document.getElementById('craftRetryBtn');

  let pollTimer = null;
  let mounted = false;
  let transientFailures = 0;

  function fmtMb(n) {
    const num = typeof n === 'number' && Number.isFinite(n) ? n : 0;
    return num.toFixed(1).replace('.', ',');
  }

  function clearPoll() {
    if (pollTimer !== null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function showError(message) {
    clearPoll();
    if (phaseEl) phaseEl.textContent = 'Не удалось подготовить сборку';
    if (errMsg) errMsg.textContent = message || 'Ошибка загрузки сборки Rust/WASM.';
    if (errBox) errBox.hidden = false;
  }

  function hideError() {
    if (errBox) errBox.hidden = true;
  }

  function mountAppFrame() {
    if (mounted) return;
    mounted = true;
    clearPoll();
    if (phaseEl) phaseEl.textContent = 'Сборка готова! Запускаем редактор…';
    if (pctEl) pctEl.textContent = '100%';
    if (barFill) barFill.style.width = '100%';

    const existing = document.getElementById('craftAppFrame');
    if (!existing) {
      const iframe = document.createElement('iframe');
      iframe.id = 'craftAppFrame';
      iframe.className = 'craft-frame';
      iframe.src = '/studio/craft/' + encodeURIComponent(appId) + '/app/';
      iframe.title = appName + (appRole ? ' — ' + appRole : '');
      iframe.setAttribute(
        'allow',
        'fullscreen; clipboard-read; clipboard-write; microphone; camera; autoplay',
      );
      stage.appendChild(iframe);
    }

    const licenseLinks = document.getElementById('craftLicenseLinks');
    const licensePending = document.getElementById('craftLicensePending');
    if (licenseLinks && !licenseLinks.querySelector('[data-craft-lic]')) {
      const base = '/studio/craft/' + encodeURIComponent(appId) + '/app/';
      ['LICENSE-APACHE', 'LICENSE-MIT'].forEach((fname) => {
        const link = document.createElement('a');
        link.href = base + fname;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.dataset.craftLic = fname;
        link.textContent = fname;
        licenseLinks.appendChild(link);
      });
    }
    if (licensePending) licensePending.hidden = true;

    if (splash) {
      splash.classList.add('is-done');
      window.setTimeout(() => {
        splash.remove();
      }, 360);
    }
  }

  function applyStatus(raw) {
    const st = raw && typeof raw === 'object' && 'status' in raw && raw.status ? raw.status : raw;
    if (!st || typeof st !== 'object') return;

    const state = String(st.state || 'not_installed');
    const pct = Math.max(0, Math.min(100, Math.round(Number(st.pct || 0))));
    const dlMb = Number(st.downloadedMb || 0);
    const totalMb = Number(st.totalMb || fallbackTotalMb || 0);

    if (pctEl) pctEl.textContent = pct + '%';
    if (barFill) barFill.style.width = Math.max(state === 'downloading' ? 3 : 0, pct) + '%';
    if (sizeEl) {
      sizeEl.textContent =
        totalMb > 0 ? fmtMb(dlMb) + ' / ' + fmtMb(totalMb) + ' МБ' : fmtMb(dlMb) + ' МБ';
    }

    if (state === 'ready' || st.installed === true) {
      mountAppFrame();
      return;
    }

    if (state === 'error') {
      showError(typeof st.error === 'string' && st.error ? st.error : 'Сбой загрузки сборки.');
      return;
    }

    hideError();
    if (phaseEl) {
      if (state === 'extracting') {
        phaseEl.textContent = 'Распаковка WASM-модулей в локальный кэш…';
      } else if (state === 'downloading') {
        phaseEl.textContent = 'Скачивание официальной сборки с GitHub Releases…';
      } else {
        phaseEl.textContent = 'Инициализация подготовки окружения…';
      }
    }
  }

  async function pollOnce() {
    if (mounted) return;
    try {
      const res = await fetch('/api/studio/craft/' + encodeURIComponent(appId) + '/status', {
        cache: 'no-store',
        headers: { accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      const data = await res.json();
      transientFailures = 0;
      applyStatus(data);
    } catch (err) {
      transientFailures += 1;
      if (transientFailures >= 6) {
        const msg = err instanceof Error ? err.message : 'потеряна связь с сервером';
        showError('Не удалось получить статус подготовки: ' + msg);
      }
    }
  }

  async function startPrepare() {
    if (mounted) return;
    clearPoll();
    hideError();
    transientFailures = 0;
    if (phaseEl) phaseEl.textContent = 'Запрос подготовки Rust/WASM-сборки…';
    if (pctEl) pctEl.textContent = '0%';
    if (barFill) barFill.style.width = '4%';

    try {
      const res = await fetch('/api/studio/craft/' + encodeURIComponent(appId) + '/prepare', {
        method: 'POST',
        cache: 'no-store',
        headers: { accept: 'application/json' },
      });
      if (!res.ok) {
        let serverError = 'HTTP ' + res.status;
        try {
          const body = await res.json();
          if (body && typeof body.error === 'string') serverError = body.error;
        } catch {}
        throw new Error(serverError);
      }
      const initial = await res.json().catch(() => null);
      if (initial) applyStatus(initial);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ошибка запуска загрузки';
      showError('Не удалось запустить подготовку: ' + msg);
      return;
    }

    if (!mounted) {
      pollTimer = window.setInterval(() => {
        void pollOnce();
      }, 500);
    }
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      void startPrepare();
    });
  }

  void startPrepare();
})();
`;

const CRAFT_PAGE_STYLE = `
${FONT_FACE}
:root {
  --bg: #080b11;
  --bar: #0c1018;
  --panel: rgba(15, 20, 30, 0.92);
  --panel-solid: #111622;
  --border: rgba(148, 174, 214, 0.16);
  --border-hi: rgba(190, 212, 245, 0.3);
  --text: #eef3fb;
  --dim: #93a3ba;
  --danger: #fb7185;
  --sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI Variable Display', 'Segoe UI', Roboto, sans-serif;
  --mono: ui-monospace, 'SF Mono', 'Cascadia Mono', 'JetBrains Mono', Consolas, monospace;
  --display: 'Unbounded', var(--sans);
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
  font-family: var(--sans);
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; }
.st-ico { display: inline-block; vertical-align: -2px; flex-shrink: 0; }
.cb-icon-wrap { display: inline-flex; align-items: center; justify-content: center; }
.cb-icon-wrap[hidden] { display: none; }

.craft-root {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  background: var(--bg);
}

/* ── Верхняя 42px панель управления ─────────────────────────────────────── */
.craft-bar {
  position: relative;
  z-index: 40;
  height: 42px;
  min-height: 42px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--accent) 14%, transparent), transparent 36%),
    var(--bar);
  border-bottom: 1px solid var(--border);
  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--accent) 34%, transparent);
}
.craft-bar-left, .craft-bar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.cb-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.03);
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.cb-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: var(--border-hi);
}
.cb-btn-back {
  color: var(--dim);
}
.cb-btn-back:hover {
  color: var(--text);
}
.cb-btn-quick {
  border-color: color-mix(in srgb, var(--accent) 36%, var(--border));
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: #f8fbff;
}
.cb-btn-quick:hover {
  border-color: color-mix(in srgb, var(--accent) 68%, #fff);
  background: color-mix(in srgb, var(--accent) 18%, transparent);
}
.cb-btn-msi {
  border-color: rgba(56, 189, 248, 0.28);
  background: rgba(56, 189, 248, 0.08);
}
.cb-btn-msi:hover {
  border-color: rgba(56, 189, 248, 0.56);
  background: rgba(56, 189, 248, 0.16);
}
.cb-btn-license {
  color: var(--dim);
  font-size: 11.5px;
}
.cb-btn-license:hover {
  color: var(--text);
}

/* ── Переключатель 11 приложений ────────────────────────────────────────── */
.craft-switcher {
  position: relative;
}
.cb-switcher-trigger {
  border-color: color-mix(in srgb, var(--accent) 46%, var(--border));
  background: color-mix(in srgb, var(--accent) 12%, rgba(255, 255, 255, 0.03));
  font-weight: 600;
}
.cb-app-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  line-height: 1;
}
.cb-pro-pill {
  font-family: var(--mono);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 5px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--accent) 24%, #0b101b);
  color: color-mix(in srgb, var(--accent) 70%, #ffffff);
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
}
.cb-caret {
  display: inline-flex;
  align-items: center;
  color: var(--dim);
  margin-left: 1px;
  transform: rotate(90deg);
}

.craft-siblings {
  display: none;
  align-items: center;
  gap: 4px;
  padding-left: 4px;
  margin-left: 2px;
  border-left: 1px solid var(--border);
}
@media (min-width: 1240px) {
  .craft-siblings {
    display: flex;
  }
}
.cb-sibling {
  height: 26px;
  padding: 0 8px;
  font-size: 11.5px;
  color: var(--dim);
  border-color: transparent;
  background: transparent;
}
.cb-sibling:hover {
  color: var(--text);
  background: rgba(255, 255, 255, 0.06);
  border-color: var(--border);
}

.craft-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: min(560px, calc(100vw - 20px));
  max-height: calc(100vh - 64px);
  overflow-y: auto;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--border-hi);
  background: var(--panel);
  backdrop-filter: blur(18px);
  box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.9);
  z-index: 60;
}
.craft-menu[hidden] { display: none; }
.craft-menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 6px 8px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--border);
  font-size: 11px;
  color: var(--dim);
}
.craft-menu-head strong {
  color: var(--text);
  font-family: var(--display);
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.craft-cat-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--dim);
  padding: 6px 6px 4px;
}
.craft-menu-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  margin-bottom: 4px;
}
@media (max-width: 580px) {
  .craft-menu-grid { grid-template-columns: 1fr; }
}
.craft-menu-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: rgba(255, 255, 255, 0.02);
  transition: background 0.12s ease, border-color 0.12s ease;
}
.craft-menu-item:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: var(--border);
}
.craft-menu-item.is-active {
  background: color-mix(in srgb, var(--item-accent) 16%, rgba(255, 255, 255, 0.03));
  border-color: color-mix(in srgb, var(--item-accent) 55%, transparent);
}
.cmi-icon {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  display: grid;
  place-items: center;
  color: var(--item-accent);
  flex-shrink: 0;
  background: color-mix(in srgb, var(--item-accent) 16%, #0b101b);
  border: 1px solid color-mix(in srgb, var(--item-accent) 34%, transparent);
}
.cmi-meta {
  min-width: 0;
  flex: 1;
}
.cmi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.cmi-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text);
}
.cmi-size {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--dim);
}
.cmi-role {
  font-size: 11px;
  color: var(--dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Поповер атрибуции Apache-2.0 / MIT ─────────────────────────────────── */
.craft-license-wrap {
  position: relative;
}
.craft-popover {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: min(340px, calc(100vw - 20px));
  padding: 12px 14px;
  border-radius: 11px;
  border: 1px solid var(--border-hi);
  background: var(--panel);
  backdrop-filter: blur(18px);
  box-shadow: 0 22px 54px -16px rgba(0, 0, 0, 0.9);
  font-size: 12px;
  line-height: 1.48;
  color: var(--dim);
  z-index: 60;
}
.craft-popover[hidden] { display: none; }
.craft-popover strong { color: var(--text); }
.craft-popover-title {
  font-weight: 700;
  color: var(--text);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.craft-popover-tag {
  font-family: var(--mono);
  font-size: 10.5px;
  color: color-mix(in srgb, var(--accent) 75%, #fff);
}
.craft-popover-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.craft-popover-links a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
}
.craft-popover-links a:hover {
  border-color: var(--border-hi);
  background: rgba(255, 255, 255, 0.09);
}
.craft-popover-note {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
  font-size: 11px;
  color: var(--dim);
}
.craft-popover-note[hidden] {
  display: none;
}

/* ── Основная рабочая область (100vh - 42px) ────────────────────────────── */
.craft-stage {
  position: relative;
  flex: 1 1 auto;
  width: 100%;
  height: calc(100vh - 42px);
  height: calc(100dvh - 42px);
  background: #06080d;
  overflow: hidden;
}
.craft-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
  background: #06080d;
}

/* ── Darkroom экран подготовки / загрузки WASM ──────────────────────────── */
.craft-splash {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 20px;
  background:
    radial-gradient(640px 420px at 50% 24%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 68%),
    linear-gradient(rgba(148, 174, 214, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 174, 214, 0.03) 1px, transparent 1px),
    #070a10;
  background-size: 100% 100%, 42px 42px, 42px 42px, 100% 100%;
  transition: opacity 0.34s ease, transform 0.34s ease;
}
.craft-splash.is-done {
  opacity: 0;
  transform: scale(1.015);
  pointer-events: none;
}
.craft-card {
  width: min(520px, 100%);
  padding: 28px 28px 24px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--border));
  background: rgba(13, 18, 28, 0.88);
  backdrop-filter: blur(20px);
  box-shadow:
    0 28px 80px -24px rgba(0, 0, 0, 0.92),
    0 0 42px -18px color-mix(in srgb, var(--accent) 45%, transparent);
}
.craft-card-head {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}
.craft-emblem {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: var(--accent);
  flex-shrink: 0;
  background: color-mix(in srgb, var(--accent) 18%, #0b111e);
  border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
  box-shadow: 0 0 26px -8px color-mix(in srgb, var(--accent) 65%, transparent);
}
.craft-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.craft-title {
  margin: 0;
  font-family: var(--display);
  font-size: 20px;
  line-height: 1.2;
  letter-spacing: -0.01em;
}
.craft-tag {
  font-family: var(--mono);
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  color: color-mix(in srgb, var(--accent) 72%, #fff);
}
.craft-role {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--dim);
}
.craft-desc {
  margin: 0 0 16px;
  font-size: 13.5px;
  line-height: 1.55;
  color: #c7d3e6;
}
.craft-specs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 20px;
}
.craft-spec-chip {
  font-family: var(--mono);
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--border);
  color: var(--dim);
}

.craft-progress-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  font-size: 12.5px;
}
.craft-phase {
  color: var(--text);
  font-weight: 500;
}
.craft-nums {
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-family: var(--mono);
  font-size: 12px;
  color: var(--dim);
  white-space: nowrap;
}
.craft-nums strong {
  color: color-mix(in srgb, var(--accent) 75%, #fff);
  font-size: 13px;
}
.craft-track {
  position: relative;
  height: 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.06);
  overflow: hidden;
}
.craft-fill {
  position: relative;
  height: 100%;
  width: 4%;
  border-radius: inherit;
  background: linear-gradient(90deg, color-mix(in srgb, var(--accent) 78%, #1d4ed8), var(--accent));
  box-shadow: 0 0 16px color-mix(in srgb, var(--accent) 65%, transparent);
  transition: width 0.25s ease;
}
.craft-fill::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 25%, rgba(255, 255, 255, 0.45) 50%, transparent 75%);
  animation: craftShimmer 1.4s linear infinite;
}
@keyframes craftShimmer {
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
}

.craft-error {
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(251, 113, 133, 0.36);
  background: rgba(251, 113, 133, 0.1);
  font-size: 12.5px;
  color: #ffd5dc;
}
.craft-error[hidden] { display: none; }
.craft-error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.craft-retry-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
  background: color-mix(in srgb, var(--accent) 22%, #0c1322);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.craft-retry-btn:hover {
  background: color-mix(in srgb, var(--accent) 34%, #0c1322);
}

.craft-footnote {
  margin: 16px 0 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--dim);
}

@media (max-width: 820px) {
  .cb-hide-sm { display: none; }
}
`;

function renderSwitcherMenuHtml(activeAppId: CraftProAppId): string {
  const groups = CATEGORY_ORDER.map((category) => {
    const items = CRAFT_PRO_APPS.filter((item) => item.category === category);
    const cards = items
      .map((item) => {
        const isActive = item.id === activeAppId;
        const sizeStr = `${item.sizeMb.toFixed(1).replace('.', ',')} МБ`;
        return `<a class="craft-menu-item${isActive ? ' is-active' : ''}" href="/studio/craft/${escapeHtml(item.id)}" style="--item-accent:${escapeHtml(item.accent)}">
          <span class="cmi-icon" aria-hidden="true">${studioIcon(item.icon, 15)}</span>
          <span class="cmi-meta">
            <span class="cmi-top">
              <span class="cmi-name">${escapeHtml(item.name)}</span>
              <span class="cmi-size">${escapeHtml(sizeStr)}</span>
            </span>
            <span class="cmi-role">${escapeHtml(item.ruRole)}</span>
          </span>
        </a>`;
      })
      .join('');
    return `<div class="craft-cat-label">${escapeHtml(CATEGORY_LABELS[category])}</div><div class="craft-menu-grid">${cards}</div>`;
  }).join('');

  return `<div id="craftSwitcherMenu" class="craft-menu" role="menu" hidden>
    <div class="craft-menu-head">
      <strong>Craft Pro · 11 Rust/WASM приложений</strong>
      <span>Apache-2.0 / MIT</span>
    </div>
    ${groups}
  </div>`;
}

function renderSiblingPillsHtml(app: CraftProAppMeta): string {
  const siblings = CRAFT_PRO_APPS.filter((item) => item.category === app.category && item.id !== app.id).slice(0, 3);
  if (siblings.length === 0) return '';
  const links = siblings
    .map(
      (item) =>
        `<a class="cb-btn cb-sibling" href="/studio/craft/${escapeHtml(item.id)}" title="${escapeHtml(item.ruRole)}">${studioIcon(item.icon, 13)}<span>${escapeHtml(item.name)}</span></a>`,
    )
    .join('');
  return `<div class="craft-siblings" aria-label="Похожие приложения">${links}</div>`;
}

/**
 * Рендерит полноэкранную (100vh) русскоязычную darkroom-оболочку вокруг выбранного
 * Rust/WASM приложения Storytold с 42px верхней панелью и экраном живой подготовки кэша.
 */
export function renderCraftProAppPage(
  app: CraftProAppMeta,
  options?: RenderCraftProAppPageOptions,
): string {
  const installed = options?.installed === true;
  const winUrl = getCraftAppWinUrl(app);
  const repoUrl = getCraftAppRepoUrl(app);
  const appFrameSrc = `/studio/craft/${encodeURIComponent(app.id)}/app/`;
  const sizeFormatted = `${app.sizeMb.toFixed(1).replace('.', ',')} МБ`;

  const mainStageContent = installed
    ? `<iframe id="craftAppFrame" class="craft-frame" src="${escapeHtml(appFrameSrc)}" title="${escapeHtml(`${app.name} — ${app.ruRole}`)}" allow="fullscreen; clipboard-read; clipboard-write; microphone; camera; autoplay"></iframe>`
    : `<div id="craftSplash" class="craft-splash" role="status" aria-live="polite">
        <div class="craft-card">
          <div class="craft-card-head">
            <div class="craft-emblem" aria-hidden="true">${studioIcon(app.icon, 26)}</div>
            <div>
              <div class="craft-title-row">
                <h1 class="craft-title">${escapeHtml(app.name)}</h1>
                <span class="craft-tag">${escapeHtml(app.tag)}</span>
              </div>
              <p class="craft-role">${escapeHtml(app.ruRole)}</p>
            </div>
          </div>
          <p class="craft-desc">${escapeHtml(app.desc)}</p>
          <div class="craft-specs">
            <span class="craft-spec-chip">~${escapeHtml(sizeFormatted)}</span>
            <span class="craft-spec-chip">Rust / WebAssembly</span>
            <span class="craft-spec-chip">Локальный WASM-движок</span>
            <span class="craft-spec-chip">Apache-2.0 / MIT</span>
          </div>
          <div class="craft-progress-meta">
            <span id="craftPhaseLabel" class="craft-phase">Подготовка окружения…</span>
            <span class="craft-nums">
              <span id="craftSizeLabel">0,0 / ${escapeHtml(sizeFormatted)}</span>
              <strong id="craftPctLabel">0%</strong>
            </span>
          </div>
          <div class="craft-track" aria-label="Прогресс подготовки сборки">
            <div id="craftProgressFill" class="craft-fill"></div>
          </div>
          <div id="craftErrorBox" class="craft-error" hidden>
            <div id="craftErrorMsg">Не удалось загрузить сборку.</div>
            <div class="craft-error-actions">
              <button type="button" id="craftRetryBtn" class="craft-retry-btn">${studioIcon('rotateCw', 13)}<span>Повторить загрузку</span></button>
              <a class="cb-btn cb-btn-quick" href="${escapeHtml(app.quickHref)}">${studioIcon('zap', 13)}<span>Быстрый режим</span></a>
              <a class="cb-btn cb-btn-msi" href="${escapeHtml(winUrl)}" target="_blank" rel="noopener noreferrer">${studioIcon('download', 13)}<span>Windows .msi</span></a>
            </div>
          </div>
          <p class="craft-footnote">
            Первый запуск скачивает официальную сборку <strong>storytold/${escapeHtml(app.repo)}</strong> в кэш сервера — последующие открытия будут мгновенными. Ваши проекты и файлы обрабатываются локально в браузере.
          </p>
        </div>
      </div>`;

  const licenseFilesHtml = installed
    ? `<a href="${escapeHtml(appFrameSrc)}LICENSE-APACHE" target="_blank" rel="noopener noreferrer" data-craft-lic="LICENSE-APACHE">${studioIcon('fileText', 12)}<span>LICENSE-APACHE</span></a>
              <a href="${escapeHtml(appFrameSrc)}LICENSE-MIT" target="_blank" rel="noopener noreferrer" data-craft-lic="LICENSE-MIT">${studioIcon('fileText', 12)}<span>LICENSE-MIT</span></a>`
    : '';

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${escapeHtml(app.name)} — ${escapeHtml(app.ruRole)} · GigaStudio</title>
  <style>${CRAFT_PAGE_STYLE}</style>
</head>
<body>
  <div
    id="craftRoot"
    class="craft-root"
    style="--accent:${escapeHtml(app.accent)}"
    data-app-id="${escapeHtml(app.id)}"
    data-app-name="${escapeHtml(app.name)}"
    data-app-role="${escapeHtml(app.ruRole)}"
    data-installed="${installed ? 'true' : 'false'}"
    data-size-mb="${escapeHtml(String(app.sizeMb))}"
  >
    <header class="craft-bar">
      <div class="craft-bar-left">
        <a class="cb-btn cb-btn-back" href="/studio" title="Вернуться в GigaStudio">${studioIcon('arrowLeft', 13)}<span class="cb-hide-sm">GigaStudio</span></a>
        <div id="craftSwitcher" class="craft-switcher">
          <button
            type="button"
            id="craftSwitcherBtn"
            class="cb-btn cb-switcher-trigger"
            aria-haspopup="menu"
            aria-expanded="false"
            title="Переключить приложение Craft Pro"
          >
            <span class="cb-app-icon" aria-hidden="true">${studioIcon(app.icon, 14)}</span>
            <span>${escapeHtml(app.name)}</span>
            <span class="cb-pro-pill">PRO</span>
            <span class="cb-caret" aria-hidden="true">${studioIcon('chevronRight', 12)}</span>
          </button>
          ${renderSwitcherMenuHtml(app.id)}
        </div>
        ${renderSiblingPillsHtml(app)}
        <a class="cb-btn cb-btn-quick" href="${escapeHtml(app.quickHref)}" title="Открыть мгновенный облегчённый инструмент GigaStudio">${studioIcon('zap', 13)}<span class="cb-hide-sm">Быстрый режим</span></a>
      </div>

      <div class="craft-bar-right">
        <a
          class="cb-btn cb-btn-msi"
          href="${escapeHtml(winUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          title="Скачать официальный нативный установщик Windows (${escapeHtml(app.winName)})"
        >${studioIcon('download', 13)}<span class="cb-hide-sm">Windows .msi</span></a>
        <button type="button" id="craftFullscreenBtn" class="cb-btn" aria-pressed="false" title="Переключить полноэкранный режим"><span id="craftFsEnterIcon" class="cb-icon-wrap" aria-hidden="true">${studioIcon('maximize', 13)}</span><span id="craftFsExitIcon" class="cb-icon-wrap" aria-hidden="true" hidden>${studioIcon('close', 13)}</span><span id="craftFullscreenLabel" class="cb-hide-sm">Полный экран</span></button>
        <div id="craftLicenseWrap" class="craft-license-wrap">
          <button
            type="button"
            id="craftLicenseBtn"
            class="cb-btn cb-btn-license"
            aria-haspopup="dialog"
            aria-expanded="false"
            title="Лицензия и исходный код"
          >${studioIcon('shieldCheck', 13)}<span class="cb-hide-sm">Apache-2.0 (storytold)</span></button>
          <div id="craftLicensePopover" class="craft-popover" role="dialog" aria-label="Атрибуция и лицензия" hidden>
            <div class="craft-popover-title">
              <span>${escapeHtml(app.name)} · ${escapeHtml(app.ruRole)}</span>
              <span class="craft-popover-tag">${escapeHtml(app.tag)}</span>
            </div>
            <div>
              Открытый проект команды <strong>storytold</strong> на Rust / WebAssembly под двойной лицензией
              <strong>Apache-2.0 / MIT</strong>. Все файлы лицензий (<code>LICENSE-APACHE</code>, <code>LICENSE-MIT</code>,
              <code>NOTICE</code>, <code>ATTRIBUTION.md</code>) сохраняются в комплекте сборки.
            </div>
            <div id="craftLicenseLinks" class="craft-popover-links">
              <a href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">${studioIcon('link', 12)}<span>GitHub репозиторий</span></a>
              <a href="${escapeHtml(winUrl)}" target="_blank" rel="noopener noreferrer">${studioIcon('download', 12)}<span>Windows .msi</span></a>
              ${licenseFilesHtml}
            </div>
            ${installed ? '' : '<div id="craftLicensePending" class="craft-popover-note">Локальные файлы <code>LICENSE-APACHE</code> и <code>LICENSE-MIT</code> станут доступны после завершения распаковки сборки. Полный текст лицензий доступен в GitHub-репозитории.</div>'}
          </div>
        </div>
      </div>
    </header>

    <main id="craftStage" class="craft-stage">
      ${mainStageContent}
    </main>
  </div>
  <script>${CRAFT_PRO_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
