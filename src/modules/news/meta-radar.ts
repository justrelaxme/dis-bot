import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  type MessageCreateOptions,
} from 'discord.js';
import type { DeadlockStatsService, FetchLike } from '../web/deadlock-stats.js';
import type { MetaHeroTierRow } from '../web/deadlock-meta.js';

export type TrackedGame = 'deadlock' | 'dota2' | 'cs2';

export interface TrackedGameSpec {
  id: TrackedGame;
  label: string;
  appId: number;
  color: number;
  webPath: string;
}

export const TRACKED_GAMES: readonly TrackedGameSpec[] = [
  { id: 'deadlock', label: 'Deadlock', appId: 1422450, color: 0xc8ff2e, webPath: '/deadlock/meta' },
  { id: 'dota2', label: 'Dota 2', appId: 570, color: 0xff7a59, webPath: '/world/dota2' },
  { id: 'cs2', label: 'CS2', appId: 730, color: 0xf7b93e, webPath: '/cs2/replay' },
];

export const TRACKED_GAME_MAP = new Map<TrackedGame, TrackedGameSpec>(TRACKED_GAMES.map((g) => [g.id, g]));

export interface SteamPatchItem {
  gid: string;
  title: string;
  url: string;
  dateUnix: number;
  bullets: string[];
}

export interface MetaShiftEntry {
  name: string;
  winrate: number;
  delta: number | null;
  tier?: string;
}

export interface GameMetaDigest {
  game: TrackedGameSpec;
  patch: SteamPatchItem | null;
  risers: MetaShiftEntry[];
  fallers: MetaShiftEntry[];
  bans: MetaShiftEntry[];
  hasDelta: boolean;
  snapshot: Record<string, number>;
}

const FETCH_TIMEOUT_MS = 10_000;
const PATCH_TITLE_RE = /update|patch|notes|hotfix|balance|gameplay|обновл|патч|баланс|исправлен|release/iu;

/** Чистит Steam BBCode / HTML в аккуратный читаемый текст. */
export function stripSteamMarkup(raw: string): string {
  return raw
    .replace(/\{STEAM_CLAN_IMAGE\}[^\s\]]*/gu, '')
    .replace(/\[img\][\s\S]*?\[\/img\]/giu, '')
    .replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/giu, '$2')
    .replace(/\[(\*|list|\/list|h[1-4]|\/h[1-4]|p|\/p|br\s*\/?)\]/giu, '\n')
    .replace(/\[\/?[a-z0-9]+(?:=[^\]]*)?\]/giu, '')
    .replace(/<(?:br|\/p|\/li|li|\/h[1-6]|div|\/div)[^>]*>/giu, '\n')
    .replace(/<[^>]+>/gu, '')
    .replace(/&amp;/gu, '&')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&#39;/gu, "'")
    .replace(/&nbsp;/gu, ' ')
    .replace(/\r/gu, '');
}

/** Извлекает до 4 коротких человеческих тезисов из тела новости Steam. */
export function extractPatchBullets(contents: string, limit = 4): string[] {
  const cleaned = stripSteamMarkup(contents);
  const out: string[] = [];
  const seen = new Set<string>();
  const lines = cleaned.split(/\n+/u).flatMap((l) => {
    const trimmed = l.trim();
    if (trimmed.length <= 165) return [trimmed];
    return trimmed.split(/(?<=[.!?])\s+/u);
  });

  for (const rawLine of lines) {
    const line = rawLine
      .replace(/^[•\-–—*>\s]+/u, '')
      .replace(/\s+/gu, ' ')
      .trim();
    if (line.length < 18) continue;
    if (/^https?:\/\//iu.test(line)) continue;
    if (/^(read more|view full|full patch|release notes|steam community|подробнее)/iu.test(line)) continue;
    const clipped = line.length > 138 ? `${line.slice(0, 135).trimEnd()}…` : line;
    const key = clipped.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clipped);
    if (out.length >= limit) break;
  }
  return out;
}

interface RawSteamNewsResponse {
  appnews?: {
    newsitems?: {
      gid?: string;
      title?: string;
      url?: string;
      contents?: string;
      date?: number;
      feedname?: string;
    }[];
  };
}

function safeHttpUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export async function fetchLatestSteamPatch(
  appId: number,
  fetchImpl: FetchLike = (u, init) => fetch(u, init),
): Promise<SteamPatchItem | null> {
  const url = `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=6&maxlength=900&feeds=steam_community_announcements`;
  let res: Response;
  try {
    res = await fetchImpl(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  const body = (await res.json().catch(() => null)) as RawSteamNewsResponse | null;
  const items = body?.appnews?.newsitems ?? [];
  if (!items.length) return null;

  const preferred = items.find((item) => PATCH_TITLE_RE.test(item.title ?? '')) ?? items[0]!;
  if (!preferred.gid || !preferred.title) return null;
  return {
    gid: String(preferred.gid),
    title: preferred.title.trim().slice(0, 180),
    url: safeHttpUrl(preferred.url ?? '') ?? `https://store.steampowered.com/news/app/${appId}`,
    dateUnix: Number(preferred.date) || Math.floor(Date.now() / 1000),
    bullets: extractPatchBullets(preferred.contents ?? ''),
  };
}

/** Считает сдвиги винрейта относительно прошлого снимка; если снимка нет — возвращает топ/низ меты. */
export function computeDeadlockMetaShifts(
  heroes: readonly Pick<MetaHeroTierRow, 'name' | 'winrate' | 'tier' | 'matches'>[],
  prevSnapshot: Record<string, number>,
): { risers: MetaShiftEntry[]; fallers: MetaShiftEntry[]; bans: MetaShiftEntry[]; hasDelta: boolean; snapshot: Record<string, number> } {
  const valid = heroes.filter((h) => h.matches >= 100 && Number.isFinite(h.winrate));
  const snapshot: Record<string, number> = {};
  for (const h of valid) {
    snapshot[h.name] = Math.round(h.winrate * 100) / 100;
  }

  const bans: MetaShiftEntry[] = [...valid]
    .sort((a, b) => b.winrate - a.winrate)
    .slice(0, 3)
    .map((h) => ({
      name: h.name,
      winrate: h.winrate,
      delta: typeof prevSnapshot[h.name] === 'number' ? Math.round((h.winrate - prevSnapshot[h.name]!) * 10) / 10 : null,
      tier: h.tier,
    }));

  const withDelta = valid
    .filter((h) => typeof prevSnapshot[h.name] === 'number')
    .map((h) => ({
      name: h.name,
      winrate: h.winrate,
      delta: Math.round((h.winrate - prevSnapshot[h.name]!) * 10) / 10,
      tier: h.tier,
    }))
    .filter((h) => Math.abs(h.delta) >= 0.3);

  if (withDelta.length >= 2) {
    const risers = [...withDelta].filter((h) => h.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3);
    const fallers = [...withDelta].filter((h) => h.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 3);
    return { risers, fallers, bans, hasDelta: risers.length > 0 || fallers.length > 0, snapshot };
  }

  const risers = bans;
  const fallers: MetaShiftEntry[] = [...valid]
    .sort((a, b) => a.winrate - b.winrate)
    .slice(0, 3)
    .map((h) => ({ name: h.name, winrate: h.winrate, delta: null, tier: h.tier }));
  return { risers, fallers, bans, hasDelta: false, snapshot };
}

interface RawOpenDotaHeroStat {
  localized_name?: string;
  ['7_pick']?: number;
  ['7_win']?: number;
  ['8_pick']?: number;
  ['8_win']?: number;
}

async function fetchDotaTopMeta(fetchImpl: FetchLike): Promise<{ risers: MetaShiftEntry[]; fallers: MetaShiftEntry[] }> {
  try {
    const res = await fetchImpl('https://api.opendota.com/api/heroStats', {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return { risers: [], fallers: [] };
    const rows = (await res.json()) as RawOpenDotaHeroStat[];
    const scored = rows
      .map((r) => {
        const picks = (r['7_pick'] ?? 0) + (r['8_pick'] ?? 0);
        const wins = (r['7_win'] ?? 0) + (r['8_win'] ?? 0);
        return { name: r.localized_name ?? '', picks, winrate: picks > 0 ? (wins / picks) * 100 : 0 };
      })
      .filter((r) => r.name && r.picks >= 500);
    const risers = [...scored]
      .sort((a, b) => b.winrate - a.winrate)
      .slice(0, 3)
      .map((r) => ({ name: r.name, winrate: r.winrate, delta: null }));
    const fallers = [...scored]
      .sort((a, b) => a.winrate - b.winrate)
      .slice(0, 3)
      .map((r) => ({ name: r.name, winrate: r.winrate, delta: null }));
    return { risers, fallers };
  } catch {
    return { risers: [], fallers: [] };
  }
}

export async function loadGameMetaDigest(options: {
  game: TrackedGame;
  prevSnapshot?: Record<string, number>;
  deadlockService?: Pick<DeadlockStatsService, 'getMetaReport'>;
  fetchImpl?: FetchLike;
}): Promise<GameMetaDigest> {
  const spec = TRACKED_GAME_MAP.get(options.game) ?? TRACKED_GAMES[0]!;
  const fetchImpl: FetchLike = options.fetchImpl ?? ((u, init) => fetch(u, init));
  const patchPromise = fetchLatestSteamPatch(spec.appId, fetchImpl);

  if (spec.id === 'deadlock' && options.deadlockService) {
    const [patch, meta] = await Promise.all([
      patchPromise,
      options.deadlockService.getMetaReport().catch(() => null),
    ]);
    const shifts = meta
      ? computeDeadlockMetaShifts(meta.heroes, options.prevSnapshot ?? {})
      : { risers: [], fallers: [], bans: [], hasDelta: false, snapshot: options.prevSnapshot ?? {} };
    return { game: spec, patch, ...shifts };
  }

  if (spec.id === 'dota2') {
    const [patch, dota] = await Promise.all([patchPromise, fetchDotaTopMeta(fetchImpl)]);
    return { game: spec, patch, risers: dota.risers, fallers: dota.fallers, bans: dota.risers, hasDelta: false, snapshot: {} };
  }

  const patch = await patchPromise;
  return { game: spec, patch, risers: [], fallers: [], bans: [], hasDelta: false, snapshot: {} };
}

function fmtHeroList(entries: readonly MetaShiftEntry[], showDelta: boolean): string {
  return entries
    .map((e) => {
      const wr = `${e.winrate.toFixed(1)}%`;
      if (showDelta && e.delta !== null && e.delta !== 0) {
        const sign = e.delta > 0 ? '+' : '';
        return `**${e.name}** ${wr} (\`${sign}${e.delta.toFixed(1)}%\`)`;
      }
      return `**${e.name}** ${wr}`;
    })
    .join(' · ');
}

function fmtRuDate(unixSec: number): string {
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(unixSec * 1000),
  );
}

/** Короткая карточка патча и меты в 5 строк — для авто-поста и `/meta`. */
export function buildMetaDigestPayload(
  digest: GameMetaDigest,
  options: { mode: 'patch-alert' | 'manual'; publicBaseUrl?: string | null; mentionRoleId?: string | null },
): MessageCreateOptions {
  const parts: string[] = [];
  if (digest.patch) {
    if (options.mode === 'manual') {
      parts.push(`**Свежий патч (${fmtRuDate(digest.patch.dateUnix)}):** ${digest.patch.title}`);
    }
    if (digest.patch.bullets.length > 0) {
      parts.push(digest.patch.bullets.slice(0, 3).map((b) => `• ${b}`).join('\n'));
    }
  } else {
    parts.push('Лента Steam News временно не ответила — показываю только цифры меты.');
  }

  const metaLines: string[] = [];
  if (digest.risers.length > 0) {
    metaLines.push(`${digest.hasDelta ? '↑ Выросли' : '🔥 Топ WR'}: ${fmtHeroList(digest.risers, digest.hasDelta)}`);
  }
  if (digest.fallers.length > 0) {
    metaLines.push(`${digest.hasDelta ? '↓ Просели' : '❄ Ниже всех'}: ${fmtHeroList(digest.fallers, digest.hasDelta)}`);
  }
  if (digest.bans.length > 0 && digest.hasDelta) {
    metaLines.push(`🚫 В бан сегодня: ${fmtHeroList(digest.bans, false)}`);
  }
  if (metaLines.length > 0) {
    parts.push(metaLines.join('\n'));
  }

  const title =
    options.mode === 'patch-alert' && digest.patch
      ? digest.patch.title
      : `Мета и патч · ${digest.game.label}`;

  const embed = new EmbedBuilder()
    .setColor(digest.game.color)
    .setAuthor({
      name:
        options.mode === 'patch-alert'
          ? `GigaMeta Radar · новый патч ${digest.game.label}`
          : `GigaMeta Radar · ${digest.game.label}`,
    })
    .setTitle(title.slice(0, 250))
    .setDescription(parts.join('\n\n').slice(0, 3900))
    .setFooter({
      text:
        digest.patch
          ? `Steam News · ${fmtRuDate(digest.patch.dateUnix)}`
          : 'GigaMeta Radar',
    });

  const buttons: ButtonBuilder[] = [];
  if (digest.patch) {
    buttons.push(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Патчноут ↗').setURL(digest.patch.url));
  }
  const base = (options.publicBaseUrl ?? '').trim().replace(/\/+$/u, '');
  if (/^https?:\/\//iu.test(base)) {
    buttons.push(
      new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Открыть на сайте').setURL(`${base}${digest.game.webPath}`),
    );
  }

  const mention: Pick<MessageCreateOptions, 'content' | 'allowedMentions'> =
    options.mode === 'patch-alert' && options.mentionRoleId
      ? { content: `<@&${options.mentionRoleId}>`, allowedMentions: { roles: [options.mentionRoleId] } }
      : { allowedMentions: { parse: [] } };

  return {
    ...mention,
    embeds: [embed],
    ...(buttons.length > 0 ? { components: [new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons)] } : {}),
  };
}
