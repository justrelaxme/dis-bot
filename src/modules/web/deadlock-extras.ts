import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, type MessageCreateOptions } from 'discord.js';
import { and, asc, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Cache } from '../../core/cache.js';
import type { Database } from '../../core/db/client.js';
import { UserError } from '../../core/errors.js';
import {
  deadlockLiveBetPicks,
  deadlockLiveBets,
  deadlockPlayerNotes,
  deadlockRecapState,
  deadlockSnapshots,
  type DeadlockLiveBetRow,
  type DeadlockNoteTag,
  type DeadlockPlayerNoteRow,
  type DeadlockSnapshotRow,
} from '../extras/schema.js';
import { normalizeDeadlockRank } from '../identity/ranks/deadlock.js';
import { SERVER_CREDIT } from './art.js';
import { listVerifiedSteamClubLinks } from './deadlock-club.js';
import type { ActiveMatchSummary, DeadlockMatchDetail } from './deadlock-meta.js';
import {
  parseDeadlockAccountId,
  type DeadlockHeroSummary,
  type DeadlockPlayerCard,
  type DeadlockStatsService,
} from './deadlock-stats.js';
import { escape } from './render.js';

export type { DeadlockNoteTag } from '../extras/schema.js';

const MAX_ACCOUNT_ID = 0xffffffff;
const FETCH_CONCURRENCY = 4;
const DAY_MS = 86_400_000;
const MIN_TIMELINE_DAYS = 7;
const MAX_TIMELINE_DAYS = 180;
const DEFAULT_TIMELINE_DAYS = 30;
const MAX_NOTES_PER_GUILD = 500;
const MAX_NOTE_TARGET_NAME = 48;
const MAX_NOTE_TEXT = 240;
const MAX_NOTE_AUTHOR = 32;
const HERO_CONFLICT_PENALTY = 3.5;
const MAX_NOTABLE_EVENTS = 2;
const MIN_WIN_STREAK = 5;
const STOMP_MAX_DURATION_SEC = 1200;
const MAX_OPEN_BETS_PER_SYNC = 2;
const BET_MIN_SETTLE_AGE_MS = 2 * 60_000;
const BET_VOID_AGE_MS = 3 * 3_600_000;
const LIVE_BET_REWARD_REASON = 'прогноз на лайв-матч Deadlock';

export const LIVE_BET_PREFIX = 'dlbet:';
export const LIVE_BET_BASE_REWARD = 40;

const VALID_NOTE_TAGS: ReadonlySet<DeadlockNoteTag> = new Set(['avoid', 'nemesis', 'carry', 'note']);

const NOTE_TAG_META: Readonly<Record<DeadlockNoteTag, { label: string; color: string; bg: string; border: string }>> = {
  avoid: { label: 'Avoid', color: '#ff8a84', bg: 'rgba(239, 108, 102, 0.16)', border: 'rgba(239, 108, 102, 0.48)' },
  nemesis: { label: 'Nemesis', color: '#f5b856', bg: 'rgba(245, 166, 35, 0.16)', border: 'rgba(245, 166, 35, 0.48)' },
  carry: { label: 'Carry', color: '#c8ff2e', bg: 'rgba(200, 255, 46, 0.15)', border: 'rgba(200, 255, 46, 0.48)' },
  note: { label: 'Заметка', color: '#7cc2ff', bg: 'rgba(94, 178, 255, 0.15)', border: 'rgba(94, 178, 255, 0.44)' },
};

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Unbounded:wght@500;600;700&display=swap" media="print" onload="this.media='all'">`;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function normalizeBaseUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.trunc(sec);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function formatBadgeLabel(badge: number | null): string {
  if (badge === null || !Number.isFinite(badge) || badge < 11) return 'Без ранга';
  const info = normalizeDeadlockRank({ badge });
  if (!info?.tier) return `Ранг #${Math.trunc(badge)}`;
  const tier = info.tier.charAt(0).toUpperCase() + info.tier.slice(1).toLowerCase();
  return info.division ? `${tier} ${info.division}` : tier;
}

function badgeToRankScore(badge: number | null): number {
  if (badge === null || !Number.isFinite(badge) || badge < 11) return 0;
  const tier = clamp(Math.floor(badge / 10), 1, 11);
  const sub = clamp(Math.trunc(badge) % 10, 1, 6);
  const step = (tier - 1) * 6 + (sub - 1);
  return Math.round((step / 65) * 90 + 10);
}

function parseAccountIdUnknown(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 1 && raw <= MAX_ACCOUNT_ID ? raw : null;
  }
  if (typeof raw === 'string') {
    return parseDeadlockAccountId(raw);
  }
  return null;
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function formatShortDate(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(date.getUTCDate())}.${pad(date.getUTCMonth() + 1)}.${date.getUTCFullYear()}`;
}

async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let cursor = 0;
  const workerCount = Math.min(limit, items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      out[idx] = await fn(items[idx]!);
    }
  });
  await Promise.all(workers);
  return out;
}

/* ── #6 Notable Match Auto-Recaps ────────────────────────────────────────────────── */

export type NotableMatchKind = 'rank-up' | 'win-streak' | 'monster' | 'stomp' | 'disaster';

export interface NotableMatchEvent {
  kind: NotableMatchKind;
  emoji: string;
  headline: string;
  detail: string;
  color: number;
  accountId: number;
  playerName: string;
  matchId: number | null;
}

export function detectNotableMatchEvents(input: {
  playerName: string;
  accountId: number;
  card: DeadlockPlayerCard;
  lastMatchId: number;
  lastRankBadge: number | null;
}): { events: NotableMatchEvent[]; nextMatchId: number; nextRankBadge: number | null; seeded: boolean } {
  const rawBadge = input.card.rank?.badge ?? null;
  const curBadge =
    typeof rawBadge === 'number' && Number.isFinite(rawBadge) && rawBadge > 0 ? Math.trunc(rawBadge) : null;
  const decided = input.card.recentMatches
    .filter((m) => m.win !== null)
    .slice()
    .sort((a, b) => b.matchId - a.matchId);
  const latestMatchId = decided[0]?.matchId ?? 0;

  if (input.lastMatchId <= 0 && input.lastRankBadge === null) {
    return {
      events: [],
      nextMatchId: latestMatchId,
      nextRankBadge: curBadge,
      seeded: true,
    };
  }

  const nextMatchId = Math.max(Math.max(0, input.lastMatchId), latestMatchId);
  const nextRankBadge = curBadge ?? input.lastRankBadge;
  const newest = decided.find((m) => m.matchId > input.lastMatchId) ?? null;
  const events: NotableMatchEvent[] = [];

  if (curBadge !== null && input.lastRankBadge !== null && curBadge > input.lastRankBadge) {
    const prevLabel = formatBadgeLabel(input.lastRankBadge);
    const curLabel = input.card.rank?.label || formatBadgeLabel(curBadge);
    const tail = newest ? ` после матча на ${newest.heroName} (${newest.kills}/${newest.deaths}/${newest.assists})` : '';
    events.push({
      kind: 'rank-up',
      emoji: '📈',
      headline: `${input.playerName} апнул ранг — ${curLabel}!`,
      detail: `Подъём с ${prevLabel} до ${curLabel}${tail}.`,
      color: 0xc8ff2e,
      accountId: input.accountId,
      playerName: input.playerName,
      matchId: newest ? newest.matchId : null,
    });
  }

  if (newest) {
    if (newest.win === true) {
      let streak = 0;
      for (const match of decided) {
        if (match.win === true) streak += 1;
        else break;
      }
      if (streak >= MIN_WIN_STREAK) {
        events.push({
          kind: 'win-streak',
          emoji: '🔥',
          headline: `${input.playerName} идёт на серии ${streak} побед подряд!`,
          detail: `Свежая победа на ${newest.heroName}: ${newest.kills}/${newest.deaths}/${newest.assists} (KDA ${newest.kda.toFixed(2)}).`,
          color: 0xf5a623,
          accountId: input.accountId,
          playerName: input.playerName,
          matchId: newest.matchId,
        });
      }
    }

    if (newest.kda >= 10 || newest.kills >= 18) {
      const outcome = newest.win ? 'Победа' : 'Поражение';
      const dur = newest.durationSec > 0 ? ` за ${formatDuration(newest.durationSec)}` : '';
      events.push({
        kind: 'monster',
        emoji: '💀',
        headline: `${input.playerName} устроил разнос на ${newest.heroName}!`,
        detail: `${outcome}${dur}: **${newest.kills}/${newest.deaths}/${newest.assists}** (KDA ${newest.kda.toFixed(2)}) · ${newest.soulsPerMin} душ/м.`,
        color: 0x9be05a,
        accountId: input.accountId,
        playerName: input.playerName,
        matchId: newest.matchId,
      });
    }

    if (newest.win === false && newest.deaths >= 12 && newest.kills <= 2) {
      const dur = newest.durationSec > 0 ? ` за ${formatDuration(newest.durationSec)}` : '';
      events.push({
        kind: 'disaster',
        emoji: '🪦',
        headline: `Тяжёлая катка для ${input.playerName} на ${newest.heroName}`,
        detail: `Поражение${dur}: **${newest.kills}/${newest.deaths}/${newest.assists}**. Забыли и жмём следующую.`,
        color: 0xef6c66,
        accountId: input.accountId,
        playerName: input.playerName,
        matchId: newest.matchId,
      });
    }

    if (
      newest.win === true &&
      newest.durationSec > 0 &&
      newest.durationSec <= STOMP_MAX_DURATION_SEC &&
      newest.kills + newest.assists >= 10
    ) {
      events.push({
        kind: 'stomp',
        emoji: '⚡',
        headline: `${input.playerName} закрыл катку за ${formatDuration(newest.durationSec)}!`,
        detail: `Быстрый вынос на ${newest.heroName}: **${newest.kills}/${newest.deaths}/${newest.assists}** (${newest.kills + newest.assists} участий).`,
        color: 0x5eb2ff,
        accountId: input.accountId,
        playerName: input.playerName,
        matchId: newest.matchId,
      });
    }
  }

  return {
    events: events.slice(0, MAX_NOTABLE_EVENTS),
    nextMatchId,
    nextRankBadge,
    seeded: false,
  };
}

export function buildNotableMatchPayload(
  event: NotableMatchEvent,
  publicBaseUrl?: string | null,
): MessageCreateOptions {
  const baseUrl = normalizeBaseUrl(publicBaseUrl);
  const embed = new EmbedBuilder()
    .setColor(event.color)
    .setTitle(`${event.emoji} ${event.headline}`.slice(0, 256))
    .setDescription(event.detail.slice(0, 4096))
    .setFooter({ text: `Deadlock · ${event.playerName} (#${event.accountId})` })
    .setTimestamp();

  const components: ActionRowBuilder<ButtonBuilder>[] = [];
  if (baseUrl) {
    const playerUrl = `${baseUrl}/deadlock/player/${event.accountId}`;
    const buttons: ButtonBuilder[] = [];
    if (event.matchId !== null) {
      const replayUrl = `${baseUrl}/deadlock/match/${event.matchId}/replay`;
      embed.setURL(replayUrl);
      buttons.push(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Реплей матча').setURL(replayUrl));
    } else {
      embed.setURL(playerUrl);
    }
    buttons.push(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Профиль игрока').setURL(playerUrl));
    components.push(new ActionRowBuilder<ButtonBuilder>().addComponents(buttons));
  }

  return { embeds: [embed], components };
}

export async function runDeadlockRecapsCheck(deps: {
  db: Database;
  guildId: string;
  service: DeadlockStatsService;
  send: (payload: MessageCreateOptions) => Promise<boolean>;
  publicBaseUrl?: string | null;
}): Promise<{ seeded: number; sent: number }> {
  const links = await listVerifiedSteamClubLinks(deps.db);
  if (links.length === 0) return { seeded: 0, sent: 0 };

  const existing = await deps.db
    .select({
      accountId: deadlockRecapState.accountId,
      lastMatchId: deadlockRecapState.lastMatchId,
      lastRankBadge: deadlockRecapState.lastRankBadge,
    })
    .from(deadlockRecapState)
    .where(eq(deadlockRecapState.guildId, deps.guildId));
  const stateByAccount = new Map(existing.map((row) => [row.accountId, row]));

  const loaded = await mapLimit(links, FETCH_CONCURRENCY, async (link) => {
    try {
      const result = await deps.service.getPlayerCard(link.accountId);
      return { link, card: result.card };
    } catch {
      return null;
    }
  });

  let seeded = 0;
  let sent = 0;
  const now = new Date();

  for (const item of loaded) {
    if (!item) continue;
    const prev = stateByAccount.get(item.link.accountId);
    const playerName = item.card.name || item.link.discordName || `#${item.link.accountId}`;
    const outcome = detectNotableMatchEvents({
      playerName,
      accountId: item.link.accountId,
      card: item.card,
      lastMatchId: prev?.lastMatchId ?? 0,
      lastRankBadge: prev?.lastRankBadge ?? null,
    });

    if (outcome.seeded) {
      seeded += 1;
    }

    let sentForPlayer = 0;
    for (const event of outcome.events) {
      try {
        const ok = await deps.send(buildNotableMatchPayload(event, deps.publicBaseUrl));
        if (ok) sentForPlayer += 1;
      } catch {
        // Ошибка отправки одного анонса не блокирует остальных участников.
      }
    }
    sent += sentForPlayer;

    const shouldAdvance = outcome.seeded || outcome.events.length === 0 || sentForPlayer > 0;
    const changed =
      !prev || prev.lastMatchId !== outcome.nextMatchId || prev.lastRankBadge !== outcome.nextRankBadge;
    if (shouldAdvance && changed) {
      await deps.db
        .insert(deadlockRecapState)
        .values({
          guildId: deps.guildId,
          accountId: item.link.accountId,
          lastMatchId: outcome.nextMatchId,
          lastRankBadge: outcome.nextRankBadge,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [deadlockRecapState.guildId, deadlockRecapState.accountId],
          set: {
            lastMatchId: outcome.nextMatchId,
            lastRankBadge: outcome.nextRankBadge,
            updatedAt: now,
          },
        });
    }
  }

  return { seeded, sent };
}

/* ── #7 Optimal 6v6 Inhouse Team Balancer ────────────────────────────────────────── */

export interface BalancePlayerInput {
  id: string;
  name: string;
  rankScore: number;
  rankLabel?: string;
  winrate?: number;
  kda?: number;
  mainHero?: string | null;
}

export interface BalanceTeamResult {
  amber: BalancePlayerInput[];
  sapphire: BalancePlayerInput[];
  ratingAmber: number;
  ratingSapphire: number;
  diff: number;
  winProbAmber: number;
  heroConflicts: string[];
}

export function playerPowerRating(p: BalancePlayerInput): number {
  const rank = Number.isFinite(p.rankScore) && p.rankScore > 0 ? p.rankScore : 50;
  const wr = typeof p.winrate === 'number' && Number.isFinite(p.winrate) ? p.winrate : 50;
  const kda = typeof p.kda === 'number' && Number.isFinite(p.kda) ? p.kda : 2.2;
  return round2(rank * 0.65 + clamp((wr - 50) * 1.4, -20, 20) * 0.25 + clamp((kda - 2.2) * 8, -12, 16) * 0.1);
}

function collectTeamHeroConflicts(team: readonly BalancePlayerInput[], sideLabel: string): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const player of team) {
    const raw = (player.mainHero ?? '').trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    const prev = counts.get(key);
    if (prev) prev.count += 1;
    else counts.set(key, { label: raw, count: 1 });
  }
  const out: string[] = [];
  for (const entry of counts.values()) {
    if (entry.count > 1) {
      out.push(`${sideLabel}: ${entry.label} (×${entry.count})`);
    }
  }
  return out;
}

export function balanceTeams6v6(players: readonly BalancePlayerInput[]): BalanceTeamResult {
  const pool = players.slice(0, 12);
  const n = pool.length;
  if (n === 0) {
    return {
      amber: [],
      sapphire: [],
      ratingAmber: 0,
      ratingSapphire: 0,
      diff: 0,
      winProbAmber: 50,
      heroConflicts: [],
    };
  }
  if (n === 1) {
    const only = pool[0]!;
    const rating = round1(playerPowerRating(only));
    return {
      amber: [only],
      sapphire: [],
      ratingAmber: rating,
      ratingSapphire: 0,
      diff: rating,
      winProbAmber: Math.round(100 / (1 + Math.exp(-rating / 10))),
      heroConflicts: [],
    };
  }

  const targetA = Math.ceil(n / 2);
  const targetB = n - targetA;
  const ratings = pool.map(playerPowerRating);
  const heroIds: number[] = [];
  const heroIndex = new Map<string, number>();
  let nextHeroId = 1;
  for (const player of pool) {
    const key = (player.mainHero ?? '').trim().toLowerCase();
    if (!key) {
      heroIds.push(0);
      continue;
    }
    let id = heroIndex.get(key);
    if (id === undefined) {
      id = nextHeroId;
      nextHeroId += 1;
      heroIndex.set(key, id);
    }
    heroIds.push(id);
  }

  let totalRating = 0;
  for (const r of ratings) totalRating += r;

  const countsA = new Int8Array(nextHeroId);
  const countsB = new Int8Array(nextHeroId);
  let bestCost = Number.POSITIVE_INFINITY;
  let bestMask = 0;
  let bestAvgA = 0;
  let bestAvgB = 0;

  const evaluate = (mask: number, sumA: number): void => {
    countsA.fill(0);
    countsB.fill(0);
    let duplicatePenalty = 0;
    for (let i = 0; i < n; i += 1) {
      const hid = heroIds[i]!;
      if (hid === 0) continue;
      if ((mask & (1 << i)) !== 0) {
        if (countsA[hid]! > 0) duplicatePenalty += 1;
        countsA[hid] = countsA[hid]! + 1;
      } else {
        if (countsB[hid]! > 0) duplicatePenalty += 1;
        countsB[hid] = countsB[hid]! + 1;
      }
    }
    const avgA = sumA / targetA;
    const avgB = (totalRating - sumA) / targetB;
    const cost = Math.abs(avgA - avgB) + duplicatePenalty * HERO_CONFLICT_PENALTY;
    if (cost < bestCost - 1e-9) {
      bestCost = cost;
      bestMask = mask;
      bestAvgA = avgA;
      bestAvgB = avgB;
    }
  };

  const search = (idx: number, picked: number, mask: number, sumA: number): void => {
    if (picked === targetA) {
      evaluate(mask, sumA);
      return;
    }
    const remaining = n - idx;
    const needed = targetA - picked;
    if (remaining < needed) return;
    search(idx + 1, picked + 1, mask | (1 << idx), sumA + ratings[idx]!);
    if (remaining > needed) {
      search(idx + 1, picked, mask, sumA);
    }
  };

  if (n % 2 === 0) {
    search(1, 1, 1, ratings[0]!);
  } else {
    search(0, 0, 0, 0);
  }

  const amber: BalancePlayerInput[] = [];
  const sapphire: BalancePlayerInput[] = [];
  for (let i = 0; i < n; i += 1) {
    if ((bestMask & (1 << i)) !== 0) amber.push(pool[i]!);
    else sapphire.push(pool[i]!);
  }

  const heroConflicts = [
    ...collectTeamHeroConflicts(amber, 'Amber'),
    ...collectTeamHeroConflicts(sapphire, 'Sapphire'),
  ];

  return {
    amber,
    sapphire,
    ratingAmber: round1(bestAvgA),
    ratingSapphire: round1(bestAvgB),
    diff: round1(Math.abs(bestAvgA - bestAvgB)),
    winProbAmber: Math.round(100 / (1 + Math.exp(-(bestAvgA - bestAvgB) / 10))),
    heroConflicts,
  };
}

export function buildBalanceMessage(
  result: BalanceTeamResult,
  publicBaseUrl?: string | null,
): MessageCreateOptions {
  const formatRoster = (team: readonly BalancePlayerInput[]): string => {
    if (team.length === 0) return '—';
    return team
      .map((player, idx) => {
        const tag = player.rankLabel?.trim() || `${Math.round(playerPowerRating(player))} pts`;
        const hero = player.mainHero?.trim() ? ` · ${player.mainHero.trim()}` : '';
        return `${idx + 1}. **${player.name}** — ${tag}${hero}`;
      })
      .join('\n')
      .slice(0, 1024);
  };

  const embed = new EmbedBuilder()
    .setColor(0xc8ff2e)
    .setTitle(`⚖️ Баланс инхауса ${result.amber.length}v${result.sapphire.length} · Deadlock`)
    .setDescription(
      `Разница: **${result.diff.toFixed(1)}** · Шансы: Amber **${result.winProbAmber}%** / Sapphire **${100 - result.winProbAmber}%**`,
    )
    .addFields(
      { name: `🟠 Amber Hand · ${result.ratingAmber.toFixed(1)}`, value: formatRoster(result.amber), inline: true },
      { name: `🔵 Sapphire Flame · ${result.ratingSapphire.toFixed(1)}`, value: formatRoster(result.sapphire), inline: true },
    )
    .setFooter({ text: 'Точный перебор составов с учётом пересечений мейнов' })
    .setTimestamp();

  if (result.heroConflicts.length > 0) {
    embed.addFields({
      name: '⚠️ Совпадения мейн-героев',
      value: result.heroConflicts.join(' · ').slice(0, 1024),
    });
  }

  const baseUrl = normalizeBaseUrl(publicBaseUrl);
  const components: ActionRowBuilder<ButtonBuilder>[] = [];
  if (baseUrl) {
    const balanceUrl = `${baseUrl}/deadlock/balance`;
    const stratUrl = `${baseUrl}/strat?map=dl-cursed-apple`;
    embed.setURL(balanceUrl);
    components.push(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Тактическая доска').setURL(stratUrl),
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Балансировщик').setURL(balanceUrl),
      ),
    );
  }

  return { embeds: [embed], components };
}

/* ── #8 Rank & Form Progress Timeline (30/90d) ───────────────────────────────────── */

export function utcDayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export async function recordDailyDeadlockSnapshots(deps: {
  db: Database;
  guildId: string;
  service: DeadlockStatsService;
  now?: Date;
}): Promise<number> {
  const links = await listVerifiedSteamClubLinks(deps.db);
  if (links.length === 0) return 0;

  const dayKey = utcDayKey(deps.now ?? new Date());
  const loaded = await mapLimit(links, FETCH_CONCURRENCY, async (link) => {
    try {
      const result = await deps.service.getPlayerCard(link.accountId);
      return { accountId: link.accountId, card: result.card };
    } catch {
      return null;
    }
  });

  let saved = 0;
  for (const item of loaded) {
    if (!item) continue;
    const rawBadge = item.card.rank?.badge ?? null;
    const rankBadge =
      typeof rawBadge === 'number' && Number.isFinite(rawBadge) && rawBadge > 0 ? Math.trunc(rawBadge) : null;
    const values = {
      rankBadge,
      rankLabel: item.card.rank?.label ?? '',
      rankScore: badgeToRankScore(rankBadge),
      matches: Math.max(0, Math.trunc(item.card.totals.matches)),
      winrate: round1(item.card.totals.winrate),
      kda: round2(item.card.totals.kda),
      spm: Math.max(0, Math.round(item.card.totals.networthPerMin)),
      topHero: item.card.topHeroes[0]?.name ?? '',
    };

    await deps.db
      .insert(deadlockSnapshots)
      .values({
        guildId: deps.guildId,
        accountId: item.accountId,
        dayKey,
        ...values,
      })
      .onConflictDoUpdate({
        target: [deadlockSnapshots.guildId, deadlockSnapshots.accountId, deadlockSnapshots.dayKey],
        set: values,
      });
    saved += 1;
  }

  return saved;
}

export async function loadPlayerTimeline(
  db: Database,
  guildId: string,
  accountId: number,
  days = DEFAULT_TIMELINE_DAYS,
): Promise<DeadlockSnapshotRow[]> {
  const span = clamp(Math.trunc(Number.isFinite(days) ? days : DEFAULT_TIMELINE_DAYS), MIN_TIMELINE_DAYS, MAX_TIMELINE_DAYS);
  const sinceKey = utcDayKey(new Date(Date.now() - (span - 1) * DAY_MS));
  return db
    .select()
    .from(deadlockSnapshots)
    .where(
      and(
        eq(deadlockSnapshots.guildId, guildId),
        eq(deadlockSnapshots.accountId, accountId),
        gte(deadlockSnapshots.dayKey, sinceKey),
      ),
    )
    .orderBy(asc(deadlockSnapshots.dayKey));
}

const TIMELINE_METRIC_META: Readonly<
  Record<'rankScore' | 'winrate' | 'spm', { label: string; color: string; pad: number; fmt: (v: number) => string }>
> = {
  rankScore: { label: 'Индекс ранга', color: '#c8ff2e', pad: 5, fmt: (v) => String(Math.round(v)) },
  winrate: { label: 'Винрейт', color: '#5eb2ff', pad: 2, fmt: (v) => `${v.toFixed(1)}%` },
  spm: { label: 'Души / мин', color: '#f5a623', pad: 25, fmt: (v) => String(Math.round(v)) },
};

export function renderTimelineSvg(
  rows: readonly DeadlockSnapshotRow[],
  metric: 'rankScore' | 'winrate' | 'spm',
): string {
  const w = 640;
  const h = 200;
  const meta = TIMELINE_METRIC_META[metric];
  const gradId = `tlGrad-${metric}`;

  if (rows.length === 0) {
    return `<svg class="tl-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(meta.label)}: нет данных">
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="rgba(255,255,255,0.015)" stroke="rgba(255,255,255,0.08)"/>
  <line x1="28" y1="${h / 2}" x2="${w - 28}" y2="${h / 2}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 6"/>
  <text x="${w / 2}" y="${h / 2 - 8}" text-anchor="middle" fill="rgba(242,238,230,0.68)" font-family="var(--mono)" font-size="11">Нет снимков за выбранный период</text>
  <text x="${w / 2}" y="${h / 2 + 12}" text-anchor="middle" fill="rgba(242,238,230,0.38)" font-family="var(--mono)" font-size="10">Точки появятся после ежедневного сбора</text>
</svg>`;
  }

  if (rows.length === 1) {
    const only = rows[0]!;
    const val = only[metric];
    const cx = w / 2;
    const cy = h / 2;
    const extra = metric === 'rankScore' && only.rankLabel ? ` · ${only.rankLabel}` : '';
    return `<svg class="tl-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(meta.label)}: ${escape(meta.fmt(val))}">
  <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="rgba(255,255,255,0.015)" stroke="rgba(255,255,255,0.08)"/>
  <line x1="48" y1="${cy}" x2="${w - 24}" y2="${cy}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 6"/>
  <circle cx="${cx}" cy="${cy}" r="9" fill="${meta.color}" fill-opacity="0.18"/>
  <circle cx="${cx}" cy="${cy}" r="4.5" fill="${meta.color}"><title>${escape(`${only.dayKey}: ${meta.fmt(val)}${extra}`)}</title></circle>
  <text x="${cx}" y="${cy - 18}" text-anchor="middle" fill="${meta.color}" font-family="var(--mono)" font-size="13" font-weight="600">${escape(meta.fmt(val))}${escape(extra)}</text>
  <text x="${cx}" y="${cy + 26}" text-anchor="middle" fill="rgba(242,238,230,0.65)" font-family="var(--mono)" font-size="10">${escape(only.dayKey)} · нужен ещё 1 день для кривой тренда</text>
</svg>`;
  }

  const padTop = 22;
  const padRight = 18;
  const padBottom = 28;
  const padLeft = 52;
  const plotW = w - padLeft - padRight;
  const plotH = h - padTop - padBottom;
  const values = rows.map((r) => r[metric]);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin;
  const margin = spread > 0 ? spread * 0.14 : meta.pad;
  const minVal = Math.max(0, rawMin - margin);
  const maxVal = rawMax + margin;
  const range = Math.max(0.001, maxVal - minVal);

  const coords = rows.map((row, idx) => {
    const x = padLeft + (idx / (rows.length - 1)) * plotW;
    const y = padTop + (1 - (row[metric] - minVal) / range) * plotH;
    return { x, y, row };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');
  const baseY = (padTop + plotH).toFixed(1);
  const areaPath = `${linePath} L${coords[coords.length - 1]!.x.toFixed(1)},${baseY} L${coords[0]!.x.toFixed(1)},${baseY} Z`;

  const gridValues = [maxVal, (maxVal + minVal) / 2, minVal];
  const gridSvg = gridValues
    .map((gv, i) => {
      const y = (padTop + (i * plotH) / 2).toFixed(1);
      return `<line x1="${padLeft}" y1="${y}" x2="${w - padRight}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="${i === 2 ? '0' : '3 5'}"/>
  <text x="${padLeft - 8}" y="${(Number(y) + 3.5).toFixed(1)}" text-anchor="end" fill="rgba(242,238,230,0.48)" font-family="var(--mono)" font-size="10">${escape(meta.fmt(gv))}</text>`;
    })
    .join('\n  ');

  const labelStep = Math.max(1, Math.ceil((rows.length - 1) / 4));
  const labelIndices = new Set<number>();
  for (let i = 0; i < rows.length; i += labelStep) labelIndices.add(i);
  labelIndices.add(rows.length - 1);
  const xLabelsSvg = [...labelIndices]
    .map((idx) => {
      const pt = coords[idx]!;
      const anchor = idx === 0 ? 'start' : idx === rows.length - 1 ? 'end' : 'middle';
      return `<text x="${pt.x.toFixed(1)}" y="${h - 8}" text-anchor="${anchor}" fill="rgba(242,238,230,0.48)" font-family="var(--mono)" font-size="10">${escape(pt.row.dayKey.slice(5))}</text>`;
    })
    .join('\n  ');

  const dotsSvg = coords
    .map((pt, idx) => {
      const valText = meta.fmt(pt.row[metric]);
      const extra = metric === 'rankScore' && pt.row.rankLabel ? ` (${pt.row.rankLabel})` : '';
      const radius = idx === coords.length - 1 ? '4' : rows.length > 45 ? '2' : '3';
      return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${radius}" fill="${meta.color}" stroke="#03060f" stroke-width="1.2"><title>${escape(`${pt.row.dayKey}: ${valText}${extra}`)}</title></circle>`;
    })
    .join('\n  ');

  return `<svg class="tl-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escape(meta.label)} за ${rows.length} дн.">
  <defs>
    <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${meta.color}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${meta.color}" stop-opacity="0.01"/>
    </linearGradient>
  </defs>
  ${gridSvg}
  <path d="${areaPath}" fill="url(#${gradId})"/>
  <path d="${linePath}" fill="none" stroke="${meta.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
  ${dotsSvg}
  ${xLabelsSvg}
</svg>`;
}

/* ── #9 Avoid / Nemesis Lobby Notes Book ─────────────────────────────────────────── */

export function sanitizeNoteTag(raw: unknown): DeadlockNoteTag {
  if (typeof raw !== 'string') return 'note';
  const normalized = raw.trim().toLowerCase() as DeadlockNoteTag;
  return VALID_NOTE_TAGS.has(normalized) ? normalized : 'note';
}

export async function listPlayerNotes(db: Database, guildId: string): Promise<DeadlockPlayerNoteRow[]> {
  return db
    .select()
    .from(deadlockPlayerNotes)
    .where(eq(deadlockPlayerNotes.guildId, guildId))
    .orderBy(desc(deadlockPlayerNotes.updatedAt));
}

export interface UpsertPlayerNoteInput {
  targetAccountId: number;
  targetName?: string | undefined;
  tag?: unknown;
  note: string;
  authorName?: string | undefined;
  winsWith?: number | undefined;
  lossesWith?: number | undefined;
}

export async function upsertPlayerNote(
  db: Database,
  guildId: string,
  input: UpsertPlayerNoteInput,
): Promise<DeadlockPlayerNoteRow> {
  if (!Number.isInteger(input.targetAccountId) || input.targetAccountId < 1 || input.targetAccountId > MAX_ACCOUNT_ID) {
    throw new UserError('Некорректный SteamID3 игрока.');
  }
  const note = input.note.trim().slice(0, MAX_NOTE_TEXT);
  if (!note) {
    throw new UserError('Текст заметки не может быть пустым.');
  }
  const tag = sanitizeNoteTag(input.tag);
  const targetName = typeof input.targetName === 'string' ? input.targetName.trim().slice(0, MAX_NOTE_TARGET_NAME) : undefined;
  const authorName = typeof input.authorName === 'string' ? input.authorName.trim().slice(0, MAX_NOTE_AUTHOR) : undefined;
  const winsWith =
    typeof input.winsWith === 'number' && Number.isFinite(input.winsWith) && input.winsWith >= 0
      ? Math.trunc(input.winsWith)
      : undefined;
  const lossesWith =
    typeof input.lossesWith === 'number' && Number.isFinite(input.lossesWith) && input.lossesWith >= 0
      ? Math.trunc(input.lossesWith)
      : undefined;

  const existing = await db
    .select({ targetAccountId: deadlockPlayerNotes.targetAccountId })
    .from(deadlockPlayerNotes)
    .where(
      and(
        eq(deadlockPlayerNotes.guildId, guildId),
        eq(deadlockPlayerNotes.targetAccountId, input.targetAccountId),
      ),
    )
    .limit(1);

  if (existing.length === 0) {
    const countRows = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(deadlockPlayerNotes)
      .where(eq(deadlockPlayerNotes.guildId, guildId));
    const total = countRows[0]?.total ?? 0;
    if (total >= MAX_NOTES_PER_GUILD) {
      throw new UserError(`Лимит книги заметок — ${MAX_NOTES_PER_GUILD} записей на сервер. Удали лишнюю запись.`);
    }
  }

  const now = new Date();
  const rows = await db
    .insert(deadlockPlayerNotes)
    .values({
      guildId,
      targetAccountId: input.targetAccountId,
      targetName: targetName ?? '',
      tag,
      note,
      authorName: authorName ?? '',
      ...(winsWith !== undefined ? { winsWith } : {}),
      ...(lossesWith !== undefined ? { lossesWith } : {}),
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [deadlockPlayerNotes.guildId, deadlockPlayerNotes.targetAccountId],
      set: {
        tag,
        note,
        updatedAt: now,
        ...(targetName !== undefined ? { targetName } : {}),
        ...(authorName !== undefined ? { authorName } : {}),
        ...(winsWith !== undefined ? { winsWith } : {}),
        ...(lossesWith !== undefined ? { lossesWith } : {}),
      },
    })
    .returning();

  return rows[0]!;
}

export async function deletePlayerNote(
  db: Database,
  guildId: string,
  targetAccountId: number,
): Promise<boolean> {
  const deleted = await db
    .delete(deadlockPlayerNotes)
    .where(
      and(
        eq(deadlockPlayerNotes.guildId, guildId),
        eq(deadlockPlayerNotes.targetAccountId, targetAccountId),
      ),
    )
    .returning({ targetAccountId: deadlockPlayerNotes.targetAccountId });
  return deleted.length > 0;
}

/* ── #10 Live Pub Bets (Free Coins via Progression) ──────────────────────────────── */

export function computeLiveBetPayout(winnersCount: number, totalCount: number): number {
  return Math.round(LIVE_BET_BASE_REWARD * Math.min(2.5, Math.max(1, totalCount / Math.max(1, winnersCount))));
}

export function parseLiveBetCustomId(
  customId: string,
): { matchId: number; accountId: number; pick: 'win' | 'loss' } | null {
  if (!customId.startsWith(LIVE_BET_PREFIX)) return null;
  const parts = customId.slice(LIVE_BET_PREFIX.length).split(':');
  if (parts.length !== 3) return null;
  const [rawMatch, rawAccount, rawPick] = parts;
  if (!rawMatch || !rawAccount || (rawPick !== 'win' && rawPick !== 'loss')) return null;
  if (!/^\d{1,15}$/.test(rawMatch) || !/^\d{1,10}$/.test(rawAccount)) return null;
  const matchId = Number(rawMatch);
  const accountId = Number(rawAccount);
  if (!Number.isSafeInteger(matchId) || matchId < 1) return null;
  if (!Number.isInteger(accountId) || accountId < 1 || accountId > MAX_ACCOUNT_ID) return null;
  return { matchId, accountId, pick: rawPick };
}

function renderVoteBar(winVotes: number, lossVotes: number): string {
  const slots = 12;
  const total = winVotes + lossVotes;
  if (total === 0) return '⬜'.repeat(slots);
  const winSlots = Math.round((winVotes / total) * slots);
  return `${'🟩'.repeat(winSlots)}${'🟥'.repeat(slots - winSlots)}`;
}

export function buildLiveBetMessage(input: {
  matchId: number;
  accountId: number;
  playerName: string;
  heroName: string;
  side: string;
  winVotes: number;
  lossVotes: number;
  status: 'open' | 'settled' | 'void';
  won?: boolean | null;
  payoutCoins?: number;
  publicBaseUrl?: string | null;
}): MessageCreateOptions {
  const winVotes = Math.max(0, Math.trunc(input.winVotes));
  const lossVotes = Math.max(0, Math.trunc(input.lossVotes));
  const total = winVotes + lossVotes;
  const winPct = total > 0 ? Math.round((winVotes / total) * 100) : 50;
  const lossPct = total > 0 ? 100 - winPct : 50;
  const hero = input.heroName.trim() || 'неизвестный герой';
  const sideLabel = input.side === 'sapphire' ? '🔵 Sapphire Flame' : '🟠 Amber Hand';
  const bar = renderVoteBar(winVotes, lossVotes);

  let color = 0xc8ff2e;
  let title = `🎲 Лайв-прогноз: ${input.playerName} (${hero})`;
  let footerNote = `Бесплатный прогноз · база ${LIVE_BET_BASE_REWARD} монет`;
  let rewardLine = `Потенциал: **+${computeLiveBetPayout(winVotes + 1, total + 1)}** за победу / **+${computeLiveBetPayout(lossVotes + 1, total + 1)}** за луз`;

  if (input.status === 'settled') {
    const isWin = input.won === true;
    const payout = input.payoutCoins ?? LIVE_BET_BASE_REWARD;
    color = isWin ? 0x9be05a : 0xef6c66;
    title = isWin
      ? `✅ ${input.playerName} затащил на ${hero}!`
      : `❌ ${input.playerName} проиграл на ${hero}`;
    rewardLine = `Победителям прогноза начислено по **+${payout} монет**.`;
    footerNote = `Матч #${input.matchId} рассчитан`;
  } else if (input.status === 'void') {
    color = 0x6b7280;
    title = `⚪ Прогноз отменён: ${input.playerName} (${hero})`;
    rewardLine = 'Итог матча не поступил вовремя — ставка закрыта без начислений.';
    footerNote = `Матч #${input.matchId} аннулирован`;
  }

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title.slice(0, 256))
    .setDescription(
      [
        `Сторона: **${sideLabel}** · Матч \`#${input.matchId}\``,
        '',
        bar,
        `Затащит: **${winVotes}** (${winPct}%) · Сольёт: **${lossVotes}** (${lossPct}%)`,
        rewardLine,
      ].join('\n'),
    )
    .setFooter({ text: footerNote })
    .setTimestamp();

  const locked = input.status !== 'open';
  const buttons: ButtonBuilder[] = [
    new ButtonBuilder()
      .setCustomId(`${LIVE_BET_PREFIX}${input.matchId}:${input.accountId}:win`)
      .setStyle(ButtonStyle.Success)
      .setLabel(`Затащит (${winVotes})`)
      .setDisabled(locked),
    new ButtonBuilder()
      .setCustomId(`${LIVE_BET_PREFIX}${input.matchId}:${input.accountId}:loss`)
      .setStyle(ButtonStyle.Danger)
      .setLabel(`Сольёт (${lossVotes})`)
      .setDisabled(locked),
  ];

  const baseUrl = normalizeBaseUrl(input.publicBaseUrl);
  if (baseUrl) {
    const matchUrl =
      input.status === 'settled'
        ? `${baseUrl}/deadlock/match/${input.matchId}/replay`
        : `${baseUrl}/deadlock/live`;
    buttons.push(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel(input.status === 'settled' ? 'Реплей' : 'Лайв')
        .setURL(matchUrl),
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setLabel('Профиль')
        .setURL(`${baseUrl}/deadlock/player/${input.accountId}`),
    );
  }

  return {
    embeds: [embed],
    components: [new ActionRowBuilder<ButtonBuilder>().addComponents(buttons)],
  };
}

async function countLiveBetVotes(
  db: Database,
  guildId: string,
  matchId: number,
  accountId: number,
): Promise<{ winVotes: number; lossVotes: number }> {
  const rows = await db
    .select({ pick: deadlockLiveBetPicks.pick })
    .from(deadlockLiveBetPicks)
    .where(
      and(
        eq(deadlockLiveBetPicks.guildId, guildId),
        eq(deadlockLiveBetPicks.matchId, matchId),
        eq(deadlockLiveBetPicks.accountId, accountId),
      ),
    );
  let winVotes = 0;
  for (const row of rows) {
    if (row.pick === 'win') winVotes += 1;
  }
  return { winVotes, lossVotes: rows.length - winVotes };
}

export async function placeLiveBetPick(
  db: Database,
  input: {
    guildId: string;
    matchId: number;
    accountId: number;
    userId: string;
    pick: 'win' | 'loss';
  },
): Promise<{ winVotes: number; lossVotes: number; bet: DeadlockLiveBetRow }> {
  const found = await db
    .select()
    .from(deadlockLiveBets)
    .where(
      and(
        eq(deadlockLiveBets.guildId, input.guildId),
        eq(deadlockLiveBets.matchId, input.matchId),
        eq(deadlockLiveBets.accountId, input.accountId),
      ),
    )
    .limit(1);

  const bet = found[0];
  if (!bet) {
    throw new UserError('Этот прогноз не найден.');
  }
  if (bet.status !== 'open') {
    throw new UserError('Приём прогнозов на этот матч уже закрыт.');
  }
  if (bet.playerUserId !== null && bet.playerUserId === input.userId) {
    throw new UserError('Сам на свой матч не ставишь.');
  }

  const inserted = await db
    .insert(deadlockLiveBetPicks)
    .values({
      guildId: input.guildId,
      matchId: input.matchId,
      accountId: input.accountId,
      userId: input.userId,
      pick: input.pick,
    })
    .onConflictDoNothing()
    .returning({ userId: deadlockLiveBetPicks.userId });

  if (inserted.length === 0) {
    throw new UserError('Ты уже сделал прогноз на этот матч.');
  }

  const counts = await countLiveBetVotes(db, input.guildId, input.matchId, input.accountId);
  return { ...counts, bet };
}

export async function syncAndSettleLiveBets(deps: {
  db: Database;
  guildId: string;
  channelId: string;
  service: DeadlockStatsService;
  grantCoins: (guildId: string, userId: string, coins: number, reason: string) => Promise<void>;
  sendMessage: (channelId: string, payload: MessageCreateOptions) => Promise<string | null>;
  editMessage: (channelId: string, messageId: string, payload: MessageCreateOptions) => Promise<void>;
  publicBaseUrl?: string | null;
  now?: Date;
}): Promise<{ opened: number; settled: number; voided: number }> {
  const now = deps.now ?? new Date();
  const nowMs = now.getTime();
  const baseUrlOpt = deps.publicBaseUrl !== undefined ? { publicBaseUrl: deps.publicBaseUrl } : {};
  let opened = 0;
  let settled = 0;
  let voided = 0;

  const [links, active] = await Promise.all([
    listVerifiedSteamClubLinks(deps.db),
    deps.service.getActiveMatches().catch(() => [] as ActiveMatchSummary[]),
  ]);

  if (links.length > 0 && active.length > 0) {
    const linkByAccount = new Map(links.map((link) => [link.accountId, link]));
    const candidates: {
      matchId: number;
      accountId: number;
      playerUserId: string;
      playerName: string;
      heroName: string;
      side: 'amber' | 'sapphire';
    }[] = [];
    const seenMatches = new Set<number>();

    for (const match of active) {
      if (match.matchId <= 0 || seenMatches.has(match.matchId)) continue;
      const roster = [...match.amber, ...match.sapphire];
      for (const player of roster) {
        if (player.abandoned) continue;
        const link = linkByAccount.get(player.accountId);
        if (!link) continue;
        seenMatches.add(match.matchId);
        candidates.push({
          matchId: match.matchId,
          accountId: player.accountId,
          playerUserId: link.userId,
          playerName: link.discordName || `#${player.accountId}`,
          heroName: player.heroName,
          side: player.side,
        });
        break;
      }
    }

    if (candidates.length > 0) {
      const candidateMatchIds = candidates.map((c) => c.matchId);
      const existing = await deps.db
        .select({ matchId: deadlockLiveBets.matchId, accountId: deadlockLiveBets.accountId })
        .from(deadlockLiveBets)
        .where(
          and(
            eq(deadlockLiveBets.guildId, deps.guildId),
            inArray(deadlockLiveBets.matchId, candidateMatchIds),
          ),
        );
      const existingKeys = new Set(existing.map((row) => `${row.matchId}:${row.accountId}`));
      const existingMatches = new Set(existing.map((row) => row.matchId));

      for (const candidate of candidates) {
        if (opened >= MAX_OPEN_BETS_PER_SYNC) break;
        const key = `${candidate.matchId}:${candidate.accountId}`;
        if (existingKeys.has(key) || existingMatches.has(candidate.matchId)) continue;

        const payload = buildLiveBetMessage({
          matchId: candidate.matchId,
          accountId: candidate.accountId,
          playerName: candidate.playerName,
          heroName: candidate.heroName,
          side: candidate.side,
          winVotes: 0,
          lossVotes: 0,
          status: 'open',
          ...baseUrlOpt,
        });
        const messageId = await deps.sendMessage(deps.channelId, payload);
        if (!messageId) continue;

        const inserted = await deps.db
          .insert(deadlockLiveBets)
          .values({
            guildId: deps.guildId,
            matchId: candidate.matchId,
            accountId: candidate.accountId,
            playerUserId: candidate.playerUserId,
            playerName: candidate.playerName,
            heroName: candidate.heroName,
            side: candidate.side,
            channelId: deps.channelId,
            messageId,
            status: 'open',
            createdAt: now,
          })
          .onConflictDoNothing()
          .returning({ matchId: deadlockLiveBets.matchId });
        if (inserted.length > 0) {
          opened += 1;
          existingKeys.add(key);
          existingMatches.add(candidate.matchId);
        }
      }
    }
  }

  const openBets = await deps.db
    .select()
    .from(deadlockLiveBets)
    .where(and(eq(deadlockLiveBets.guildId, deps.guildId), eq(deadlockLiveBets.status, 'open')));

  const matchCache = new Map<number, DeadlockMatchDetail | null>();

  for (const bet of openBets) {
    const ageMs = nowMs - bet.createdAt.getTime();
    if (ageMs <= BET_MIN_SETTLE_AGE_MS) continue;

    let detail: DeadlockMatchDetail | null;
    if (matchCache.has(bet.matchId)) {
      detail = matchCache.get(bet.matchId) ?? null;
    } else {
      detail = await deps.service.getMatchDetail(bet.matchId).catch(() => null);
      matchCache.set(bet.matchId, detail);
    }

    if (detail && (detail.winner === 'amber' || detail.winner === 'sapphire')) {
      const won = detail.winner === bet.side;
      const claimed = await deps.db
        .update(deadlockLiveBets)
        .set({ status: 'settled', won, settledAt: now })
        .where(
          and(
            eq(deadlockLiveBets.guildId, bet.guildId),
            eq(deadlockLiveBets.matchId, bet.matchId),
            eq(deadlockLiveBets.accountId, bet.accountId),
            eq(deadlockLiveBets.status, 'open'),
          ),
        )
        .returning({ matchId: deadlockLiveBets.matchId });
      if (claimed.length === 0) continue;

      const picks = await deps.db
        .select()
        .from(deadlockLiveBetPicks)
        .where(
          and(
            eq(deadlockLiveBetPicks.guildId, bet.guildId),
            eq(deadlockLiveBetPicks.matchId, bet.matchId),
            eq(deadlockLiveBetPicks.accountId, bet.accountId),
          ),
        );
      let winVotes = 0;
      for (const pick of picks) {
        if (pick.pick === 'win') winVotes += 1;
      }
      const lossVotes = picks.length - winVotes;
      const winningPick: 'win' | 'loss' = won ? 'win' : 'loss';
      const winners = picks.filter((pick) => pick.pick === winningPick);
      const payoutCoins = computeLiveBetPayout(winners.length, picks.length);

      for (const winner of winners) {
        await deps.grantCoins(bet.guildId, winner.userId, payoutCoins, LIVE_BET_REWARD_REASON);
        await deps.db
          .update(deadlockLiveBetPicks)
          .set({ coinsAwarded: payoutCoins })
          .where(
            and(
              eq(deadlockLiveBetPicks.guildId, bet.guildId),
              eq(deadlockLiveBetPicks.matchId, bet.matchId),
              eq(deadlockLiveBetPicks.accountId, bet.accountId),
              eq(deadlockLiveBetPicks.userId, winner.userId),
            ),
          );
      }

      const finalPayload = buildLiveBetMessage({
        matchId: bet.matchId,
        accountId: bet.accountId,
        playerName: bet.playerName,
        heroName: bet.heroName,
        side: bet.side,
        winVotes,
        lossVotes,
        status: 'settled',
        won,
        payoutCoins,
        ...baseUrlOpt,
      });
      await deps.editMessage(bet.channelId, bet.messageId, finalPayload).catch(() => undefined);
      settled += 1;
      continue;
    }

    if (ageMs > BET_VOID_AGE_MS) {
      const claimed = await deps.db
        .update(deadlockLiveBets)
        .set({ status: 'void', settledAt: now })
        .where(
          and(
            eq(deadlockLiveBets.guildId, bet.guildId),
            eq(deadlockLiveBets.matchId, bet.matchId),
            eq(deadlockLiveBets.accountId, bet.accountId),
            eq(deadlockLiveBets.status, 'open'),
          ),
        )
        .returning({ matchId: deadlockLiveBets.matchId });
      if (claimed.length === 0) continue;

      const counts = await countLiveBetVotes(deps.db, bet.guildId, bet.matchId, bet.accountId);
      const voidPayload = buildLiveBetMessage({
        matchId: bet.matchId,
        accountId: bet.accountId,
        playerName: bet.playerName,
        heroName: bet.heroName,
        side: bet.side,
        winVotes: counts.winVotes,
        lossVotes: counts.lossVotes,
        status: 'void',
        ...baseUrlOpt,
      });
      await deps.editMessage(bet.channelId, bet.messageId, voidPayload).catch(() => undefined);
      voided += 1;
    }
  }

  return { opened, settled, voided };
}

/* ── Client Script (/deadlock/balance & /deadlock/notes) ─────────────────────────── */

export const DEADLOCK_EXTRAS_CLIENT_SCRIPT = String.raw`(function () {
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function round1(v) {
    return Math.round(v * 10) / 10;
  }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  var balInput = document.getElementById('dlBalInput');
  if (balInput) {
    var balRun = document.getElementById('dlBalRun');
    var balClear = document.getElementById('dlBalClear');
    var balCopy = document.getElementById('dlBalCopy');
    var balError = document.getElementById('dlBalError');
    var balResult = document.getElementById('dlBalResult');
    var balAmberList = document.getElementById('dlBalAmber');
    var balSapList = document.getElementById('dlBalSap');
    var balAmberScore = document.getElementById('dlBalAmberScore');
    var balSapScore = document.getElementById('dlBalSapScore');
    var balDiff = document.getElementById('dlBalDiff');
    var balProbText = document.getElementById('dlBalProbText');
    var balBarAmber = document.getElementById('dlBalBarAmber');
    var balBarSap = document.getElementById('dlBalBarSap');
    var balConflicts = document.getElementById('dlBalConflicts');
    var lastTextSummary = '';

    var PRESETS = {
      inhouse12: [
        'Kira, 92, Haze',
        'Vex, 89, Pocket',
        'Moro, 81, Seven',
        'Nika, 78, Ivy',
        'Riven, 74, Abrams',
        'Dante, 71, Lash',
        'Sora, 67, Paradox',
        'Taro, 64, Dynamo',
        'Lina, 60, Vindicta',
        'Gleb, 57, Warden',
        'Oleg, 53, Kelvin',
        'Mira, 49, Infernus'
      ].join('\n'),
      conflicts12: [
        'Alpha, 86, Haze',
        'Bravo, 84, Haze',
        'Charlie, 78, Seven',
        'Delta, 76, Seven',
        'Echo, 72, Abrams',
        'Foxtrot, 70, Lash',
        'Golf, 66, Pocket',
        'Hotel, 64, Dynamo',
        'India, 60, Ivy',
        'Juliet, 58, Kelvin',
        'Kilo, 54, Mirage',
        'Lima, 52, Wraith'
      ].join('\n'),
      skirmish6: [
        'Artyom, 85, Yamato',
        'Max, 80, Paradox',
        'Denis, 72, Abrams',
        'Vlad, 68, Kelvin',
        'Egor, 61, Infernus',
        'Pavel, 55, Dynamo'
      ].join('\n')
    };

    function powerRating(p) {
      var rank = isFinite(p.rankScore) && p.rankScore > 0 ? p.rankScore : 50;
      var wr = isFinite(p.winrate) ? p.winrate : 50;
      var kda = isFinite(p.kda) ? p.kda : 2.2;
      return Math.round((rank * 0.65 + clamp((wr - 50) * 1.4, -20, 20) * 0.25 + clamp((kda - 2.2) * 8, -12, 16) * 0.1) * 100) / 100;
    }

    function parseLines(raw) {
      var lines = String(raw || '').split(/\r?\n/);
      var out = [];
      for (var i = 0; i < lines.length; i += 1) {
        var line = lines[i].trim();
        if (!line) continue;
        var parts = line.split(/[,;|]/).map(function (s) { return s.trim(); });
        var name = (parts[0] || '').slice(0, 40);
        if (!name) continue;
        var score = parts.length >= 2 && parts[1] !== '' ? parseFloat(parts[1]) : 50;
        var hero = parts.length >= 3 ? parts[2].slice(0, 32) : '';
        var wr = parts.length >= 4 && parts[3] !== '' ? parseFloat(parts[3]) : 50;
        var kda = parts.length >= 5 && parts[4] !== '' ? parseFloat(parts[4]) : 2.2;
        out.push({
          id: String(out.length + 1),
          name: name,
          rankScore: isFinite(score) && score > 0 ? score : 50,
          mainHero: hero || null,
          winrate: isFinite(wr) ? wr : 50,
          kda: isFinite(kda) ? kda : 2.2
        });
        if (out.length >= 12) break;
      }
      return out;
    }

    function balancePool(pool) {
      var n = pool.length;
      var targetA = Math.ceil(n / 2);
      var targetB = n - targetA;
      var ratings = pool.map(powerRating);
      var total = 0;
      var heroIds = [];
      var heroMap = Object.create(null);
      var nextId = 1;
      for (var i = 0; i < n; i += 1) {
        total += ratings[i];
        var h = (pool[i].mainHero || '').trim().toLowerCase();
        if (!h) {
          heroIds.push(0);
        } else {
          if (!heroMap[h]) {
            heroMap[h] = nextId;
            nextId += 1;
          }
          heroIds.push(heroMap[h]);
        }
      }
      var bestCost = Infinity;
      var bestMask = 0;
      var bestAvgA = 0;
      var bestAvgB = 0;

      function evalMask(mask, sumA) {
        var cA = new Array(nextId).fill(0);
        var cB = new Array(nextId).fill(0);
        var penalty = 0;
        for (var j = 0; j < n; j += 1) {
          var hid = heroIds[j];
          if (hid === 0) continue;
          if ((mask & (1 << j)) !== 0) {
            if (cA[hid] > 0) penalty += 1;
            cA[hid] += 1;
          } else {
            if (cB[hid] > 0) penalty += 1;
            cB[hid] += 1;
          }
        }
        var avgA = sumA / targetA;
        var avgB = (total - sumA) / targetB;
        var cost = Math.abs(avgA - avgB) + penalty * 3.5;
        if (cost < bestCost - 1e-9) {
          bestCost = cost;
          bestMask = mask;
          bestAvgA = avgA;
          bestAvgB = avgB;
        }
      }

      function dfs(idx, picked, mask, sumA) {
        if (picked === targetA) {
          evalMask(mask, sumA);
          return;
        }
        var rem = n - idx;
        var need = targetA - picked;
        if (rem < need) return;
        dfs(idx + 1, picked + 1, mask | (1 << idx), sumA + ratings[idx]);
        if (rem > need) dfs(idx + 1, picked, mask, sumA);
      }

      if (n % 2 === 0) dfs(1, 1, 1, ratings[0]);
      else dfs(0, 0, 0, 0);

      var amber = [];
      var sapphire = [];
      for (var k = 0; k < n; k += 1) {
        if ((bestMask & (1 << k)) !== 0) amber.push({ p: pool[k], r: ratings[k] });
        else sapphire.push({ p: pool[k], r: ratings[k] });
      }
      function conflictsOf(list, label) {
        var map = Object.create(null);
        var res = [];
        for (var m = 0; m < list.length; m += 1) {
          var raw = (list[m].p.mainHero || '').trim();
          if (!raw) continue;
          var key = raw.toLowerCase();
          if (!map[key]) map[key] = { label: raw, count: 0 };
          map[key].count += 1;
        }
        Object.keys(map).forEach(function (key) {
          if (map[key].count > 1) res.push(label + ': ' + map[key].label + ' (\u00d7' + map[key].count + ')');
        });
        return res;
      }
      return {
        amber: amber,
        sapphire: sapphire,
        ratingAmber: round1(bestAvgA),
        ratingSapphire: round1(bestAvgB),
        diff: round1(Math.abs(bestAvgA - bestAvgB)),
        winProbAmber: Math.round(100 / (1 + Math.exp(-(bestAvgA - bestAvgB) / 10))),
        conflicts: conflictsOf(amber, 'Amber').concat(conflictsOf(sapphire, 'Sapphire'))
      };
    }

    function fillTeamList(container, items) {
      var frag = document.createDocumentFragment();
      for (var i = 0; i < items.length; i += 1) {
        var item = items[i];
        var row = el('li', 'bal-row');
        var left = el('div', 'bal-who');
        left.appendChild(el('span', 'bal-idx', String(i + 1)));
        var meta = el('div', 'bal-meta');
        meta.appendChild(el('strong', '', item.p.name));
        meta.appendChild(el('small', '', item.p.mainHero ? item.p.mainHero : 'любой герой'));
        left.appendChild(meta);
        var right = el('div', 'bal-pts');
        right.appendChild(el('b', '', item.r.toFixed(1)));
        right.appendChild(el('small', '', 'ранг ' + Math.round(item.p.rankScore)));
        row.appendChild(left);
        row.appendChild(right);
        frag.appendChild(row);
      }
      container.replaceChildren(frag);
    }

    function runBalance() {
      var pool = parseLines(balInput.value);
      if (pool.length < 2) {
        if (balError) {
          balError.textContent = 'Введи хотя бы 2 игроков (по одному на строку: Имя, рейтинг, герой).';
          balError.hidden = false;
        }
        if (balResult) balResult.hidden = true;
        return;
      }
      if (balError) balError.hidden = true;
      var res = balancePool(pool);
      if (balAmberList) fillTeamList(balAmberList, res.amber);
      if (balSapList) fillTeamList(balSapList, res.sapphire);
      if (balAmberScore) balAmberScore.textContent = res.ratingAmber.toFixed(1);
      if (balSapScore) balSapScore.textContent = res.ratingSapphire.toFixed(1);
      if (balDiff) balDiff.textContent = 'Δ ' + res.diff.toFixed(1);
      if (balProbText) balProbText.textContent = 'Amber ' + res.winProbAmber + '% · Sapphire ' + (100 - res.winProbAmber) + '%';
      if (balBarAmber) balBarAmber.style.width = res.winProbAmber + '%';
      if (balBarSap) balBarSap.style.width = (100 - res.winProbAmber) + '%';
      if (balConflicts) {
        if (res.conflicts.length > 0) {
          balConflicts.textContent = 'Совпадения мейнов: ' + res.conflicts.join(' · ');
          balConflicts.hidden = false;
        } else {
          balConflicts.textContent = '';
          balConflicts.hidden = true;
        }
      }
      lastTextSummary = [
        'Amber Hand (' + res.ratingAmber.toFixed(1) + '): ' + res.amber.map(function (x) {
          return x.p.name + (x.p.mainHero ? ' [' + x.p.mainHero + ']' : '');
        }).join(', '),
        'Sapphire Flame (' + res.ratingSapphire.toFixed(1) + '): ' + res.sapphire.map(function (x) {
          return x.p.name + (x.p.mainHero ? ' [' + x.p.mainHero + ']' : '');
        }).join(', '),
        'Δ ' + res.diff.toFixed(1) + ' · Amber ' + res.winProbAmber + '% / Sapphire ' + (100 - res.winProbAmber) + '%'
      ].join('\n');
      if (balResult) balResult.hidden = false;
    }

    if (balRun) balRun.addEventListener('click', runBalance);
    if (balClear) {
      balClear.addEventListener('click', function () {
        balInput.value = '';
        if (balError) balError.hidden = true;
        if (balResult) balResult.hidden = true;
      });
    }
    if (balCopy) {
      balCopy.addEventListener('click', function () {
        if (!lastTextSummary || !navigator.clipboard) return;
        navigator.clipboard.writeText(lastTextSummary).then(function () {
          var prev = balCopy.textContent;
          balCopy.textContent = 'Скопировано';
          setTimeout(function () { balCopy.textContent = prev; }, 1400);
        }).catch(function () {});
      });
    }
    document.querySelectorAll('[data-bal-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-bal-preset') || '';
        if (PRESETS[key]) {
          balInput.value = PRESETS[key];
          runBalance();
        }
      });
    });
    if (parseLines(balInput.value).length >= 2) {
      runBalance();
    }
  }

  var notesList = document.getElementById('dlNotesList');
  if (notesList) {
    var notesDataNode = document.getElementById('dlNotesData');
    var notesEmpty = document.getElementById('dlNotesEmpty');
    var notesCount = document.getElementById('dlNotesCount');
    var searchInput = document.getElementById('dlNotesSearch');
    var noteForm = document.getElementById('dlNoteForm');
    var noteStatus = document.getElementById('dlNoteStatus');
    var accInput = document.getElementById('dlNoteAccount');
    var nameInput = document.getElementById('dlNoteName');
    var tagInput = document.getElementById('dlNoteTag');
    var textInput = document.getElementById('dlNoteText');
    var authorInput = document.getElementById('dlNoteAuthor');

    var TAG_LABELS = { avoid: 'Avoid', nemesis: 'Nemesis', carry: 'Carry', note: 'Заметка' };
    var activeTag = 'all';
    var notes = [];
    try {
      notes = notesDataNode ? JSON.parse(notesDataNode.textContent || '[]') : [];
    } catch (_err) {
      notes = [];
    }

    function setStatus(msg, isError) {
      if (!noteStatus) return;
      noteStatus.textContent = msg;
      noteStatus.classList.toggle('err', Boolean(isError));
      noteStatus.hidden = !msg;
    }

    function fmtIsoDate(raw) {
      if (!raw) return '';
      var d = new Date(raw);
      if (isNaN(d.getTime())) return '';
      var dd = String(d.getUTCDate()).padStart(2, '0');
      var mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      return dd + '.' + mm + '.' + d.getUTCFullYear();
    }

    function renderNotes() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var filtered = notes.filter(function (item) {
        if (activeTag !== 'all' && item.tag !== activeTag) return false;
        if (!q) return true;
        var hay = [
          String(item.targetAccountId),
          item.targetName || '',
          item.note || '',
          item.authorName || ''
        ].join(' ').toLowerCase();
        return hay.indexOf(q) !== -1;
      });
      if (notesCount) notesCount.textContent = filtered.length + ' / ' + notes.length;

      var frag = document.createDocumentFragment();
      for (var i = 0; i < filtered.length; i += 1) {
        (function (item) {
          var card = el('article', 'note-card tag-' + item.tag);
          var head = el('div', 'note-head');
          var who = el('div', 'note-who');
          var link = el('a', 'note-name', item.targetName || ('Игрок #' + item.targetAccountId));
          link.setAttribute('href', '/deadlock/player/' + item.targetAccountId);
          who.appendChild(link);
          who.appendChild(el('span', 'note-id', '#' + item.targetAccountId));
          var pill = el('span', 'ntag ntag-' + item.tag, TAG_LABELS[item.tag] || 'Заметка');
          head.appendChild(who);
          head.appendChild(pill);

          var body = el('p', 'note-body', item.note);

          var foot = el('div', 'note-foot');
          var metaParts = [];
          if (item.authorName) metaParts.push('от ' + item.authorName);
          if ((item.winsWith || 0) + (item.lossesWith || 0) > 0) {
            metaParts.push(item.winsWith + 'W–' + item.lossesWith + 'L');
          }
          var dateStr = fmtIsoDate(item.updatedAt);
          if (dateStr) metaParts.push(dateStr);
          foot.appendChild(el('span', 'note-meta', metaParts.join(' · ') || 'запись клуба'));

          var actions = el('div', 'note-actions');
          var editBtn = el('button', 'btn-mini', 'Изменить');
          editBtn.type = 'button';
          editBtn.addEventListener('click', function () {
            if (accInput) accInput.value = String(item.targetAccountId);
            if (nameInput) nameInput.value = item.targetName || '';
            if (tagInput) tagInput.value = item.tag || 'note';
            if (textInput) textInput.value = item.note || '';
            if (authorInput) authorInput.value = item.authorName || '';
            if (textInput) textInput.focus();
          });

          var delBtn = el('button', 'btn-mini danger', 'Удалить');
          delBtn.type = 'button';
          delBtn.addEventListener('click', function () {
            delBtn.disabled = true;
            fetch('/api/deadlock/notes/' + encodeURIComponent(String(item.targetAccountId)), {
              method: 'DELETE'
            }).then(function (resp) {
              if (!resp.ok) throw new Error('Не удалось удалить заметку.');
              notes = notes.filter(function (n) { return n.targetAccountId !== item.targetAccountId; });
              renderNotes();
              setStatus('Заметка #' + item.targetAccountId + ' удалена.', false);
            }).catch(function (err) {
              delBtn.disabled = false;
              setStatus(err && err.message ? err.message : 'Ошибка удаления.', true);
            });
          });

          actions.appendChild(editBtn);
          actions.appendChild(delBtn);
          foot.appendChild(actions);

          card.appendChild(head);
          card.appendChild(body);
          card.appendChild(foot);
          frag.appendChild(card);
        })(filtered[i]);
      }
      notesList.replaceChildren(frag);
      if (notesEmpty) notesEmpty.hidden = filtered.length > 0;
    }

    document.querySelectorAll('[data-note-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTag = btn.getAttribute('data-note-filter') || 'all';
        document.querySelectorAll('[data-note-filter]').forEach(function (other) {
          other.classList.toggle('active', other === btn);
        });
        renderNotes();
      });
    });

    if (searchInput) searchInput.addEventListener('input', renderNotes);

    if (noteForm) {
      noteForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var payload = {
          accountId: accInput ? accInput.value.trim() : '',
          name: nameInput ? nameInput.value.trim() : '',
          tag: tagInput ? tagInput.value : 'note',
          note: textInput ? textInput.value.trim() : '',
          authorName: authorInput ? authorInput.value.trim() : ''
        };
        if (!payload.accountId || !payload.note) {
          setStatus('Укажи SteamID3 и текст заметки.', true);
          return;
        }
        setStatus('Сохраняем…', false);
        fetch('/api/deadlock/notes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (resp) {
          return resp.json().then(function (data) { return { ok: resp.ok, data: data }; });
        }).then(function (res) {
          if (!res.ok || !res.data || !res.data.note) {
            throw new Error((res.data && res.data.error) || 'Не удалось сохранить заметку.');
          }
          var saved = res.data.note;
          notes = [saved].concat(notes.filter(function (n) { return n.targetAccountId !== saved.targetAccountId; }));
          renderNotes();
          if (accInput) accInput.value = '';
          if (nameInput) nameInput.value = '';
          if (textInput) textInput.value = '';
          setStatus('Сохранено для #' + saved.targetAccountId + '.', false);
        }).catch(function (err) {
          setStatus(err && err.message ? err.message : 'Ошибка запроса.', true);
        });
      });
    }

    renderNotes();
  }
})();`;

/* ── HTML Views ──────────────────────────────────────────────────────────────────── */

const EXTRAS_CSS = `
:root {
  --bg: #03060f;
  --ink: #f6f3eb;
  --muted: rgba(242, 238, 230, 0.68);
  --faint: rgba(242, 238, 230, 0.42);
  --line: rgba(255, 255, 255, 0.1);
  --line-hi: rgba(255, 255, 255, 0.24);
  --card: rgba(9, 14, 26, 0.84);
  --accent: #c8ff2e;
  --amber: #f5a623;
  --sap: #5eb2ff;
  --win: #9be05a;
  --loss: #ef6c66;
  --display: 'Unbounded', 'Segoe UI', system-ui, sans-serif;
  --sans: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}
[hidden] { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; min-height: 100vh; color: var(--ink);
  background:
    radial-gradient(56% 42% at 12% 0%, rgba(200, 255, 46, 0.12), transparent 62%),
    radial-gradient(50% 42% at 88% 4%, rgba(94, 178, 255, 0.12), transparent 62%),
    var(--bg);
  font: 400 14px/1.52 var(--sans);
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; background: none; border: 0; padding: 0; }
.topbar {
  position: sticky; top: 0; z-index: 20;
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
  padding: 14px clamp(16px, 3.4vw, 44px);
  background: rgba(3, 6, 15, 0.9);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(14px);
}
.nav-row { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.chip {
  display: inline-flex; align-items: center; gap: 0.32rem;
  padding: 0.38rem 0.8rem; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(10, 15, 28, 0.76);
  font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.06em; color: var(--muted);
  transition: color 0.16s, border-color 0.16s, background 0.16s;
}
.chip:hover, .chip.active { color: var(--ink); border-color: var(--accent); }
.chip.active { background: rgba(200, 255, 46, 0.12); color: var(--accent); }
.wrap { max-width: 1180px; margin: 0 auto; padding: 26px clamp(16px, 3.2vw, 40px) 72px; }
.eyebrow {
  margin: 0 0 0.45rem; display: inline-flex; align-items: center; gap: 0.5rem;
  font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent);
}
.eyebrow::before { content: ''; width: 16px; height: 1px; background: var(--accent); }
h1 { margin: 0; font-family: var(--display); font-size: clamp(1.45rem, 2.8vw, 2.15rem); letter-spacing: -0.035em; line-height: 1.1; }
h2 { margin: 0; font-family: var(--display); font-size: 0.92rem; letter-spacing: -0.02em; }
.lead { margin: 0.45rem 0 0; color: var(--muted); font-size: 0.88rem; }
.head-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
.panel {
  margin-top: 1rem; padding: 1.1rem 1.2rem; border-radius: 18px;
  border: 1px solid var(--line); background: var(--card);
}
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 0.8rem; }
.ph-sub { font-family: var(--mono); font-size: 0.65rem; color: var(--faint); }
.field, .textarea, .select {
  width: 100%; padding: 0.58rem 0.78rem; border-radius: 12px;
  border: 1px solid var(--line-hi); background: rgba(4, 7, 14, 0.86); color: var(--ink);
  font-size: 0.85rem;
}
.textarea { min-height: 220px; resize: vertical; font-family: var(--mono); font-size: 0.78rem; line-height: 1.55; }
.field:focus, .textarea:focus, .select:focus { outline: none; border-color: var(--accent); }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem;
  padding: 0.54rem 1.05rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: rgba(255, 255, 255, 0.04);
  font-family: var(--mono); font-size: 0.7rem; letter-spacing: 0.05em; color: var(--ink);
  transition: border-color 0.16s, background 0.16s, color 0.16s;
}
.btn:hover { border-color: var(--accent); }
.btn.primary { background: var(--accent); color: #070b0f; border-color: transparent; font-weight: 600; }
.btn.primary:hover { filter: brightness(1.06); }
.btn-mini {
  padding: 0.26rem 0.62rem; border-radius: 999px; border: 1px solid var(--line);
  font-family: var(--mono); font-size: 0.62rem; color: var(--muted);
}
.btn-mini:hover { border-color: var(--accent); color: var(--ink); }
.btn-mini.danger:hover { border-color: var(--loss); color: var(--loss); }
.toolbar { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-top: 0.8rem; }
.alert {
  margin-top: 0.8rem; padding: 0.62rem 0.88rem; border-radius: 12px;
  border: 1px solid rgba(239, 108, 102, 0.45); background: rgba(239, 108, 102, 0.12);
  color: #ffb0ac; font-size: 0.8rem;
}
.alert.warn {
  border-color: rgba(245, 166, 35, 0.45); background: rgba(245, 166, 35, 0.12); color: #ffd48a;
}
.status-msg { margin-top: 0.65rem; font-family: var(--mono); font-size: 0.7rem; color: var(--accent); }
.status-msg.err { color: var(--loss); }
.empty-box { padding: 2rem 1rem; text-align: center; color: var(--muted); font-size: 0.86rem; }

/* Balancer */
.bal-summary { display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.74rem; }
.prob-bar { display: flex; height: 8px; margin-top: 0.55rem; border-radius: 999px; overflow: hidden; background: rgba(255, 255, 255, 0.08); }
.prob-bar .amb { background: var(--amber); transition: width 0.2s; }
.prob-bar .sap { background: var(--sap); transition: width 0.2s; }
.bal-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; }
.team-box { padding: 1rem 1.05rem; border-radius: 16px; border: 1px solid var(--line); background: rgba(6, 10, 20, 0.76); }
.team-box.amb { border-top: 2.5px solid var(--amber); }
.team-box.sap { border-top: 2.5px solid var(--sap); }
.team-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 0.7rem; }
.team-head strong { font-family: var(--mono); font-size: 0.92rem; }
.bal-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.42rem; }
.bal-row {
  display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
  padding: 0.46rem 0.66rem; border-radius: 10px; background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}
.bal-who { display: flex; align-items: center; gap: 0.55rem; min-width: 0; }
.bal-idx { font-family: var(--mono); font-size: 0.66rem; color: var(--faint); width: 16px; }
.bal-meta strong { display: block; font-size: 0.84rem; }
.bal-meta small { display: block; font-family: var(--mono); font-size: 0.64rem; color: var(--muted); }
.bal-pts { text-align: right; font-family: var(--mono); }
.bal-pts b { display: block; font-size: 0.84rem; color: var(--accent); }
.bal-pts small { display: block; font-size: 0.6rem; color: var(--faint); }

/* Timeline */
.jump-form { display: flex; gap: 0.5rem; align-items: center; width: min(360px, 100%); }
.member-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 0.8rem; margin-top: 1rem; }
.member-card {
  display: grid; gap: 0.35rem; padding: 0.95rem 1.05rem; border-radius: 16px;
  border: 1px solid var(--line); background: var(--card); transition: border-color 0.16s, transform 0.16s;
}
.member-card:hover { border-color: var(--accent); transform: translateY(-1px); }
.member-card b { font-family: var(--display); font-size: 0.9rem; }
.member-stats { display: flex; gap: 0.7rem; flex-wrap: wrap; font-family: var(--mono); font-size: 0.68rem; color: var(--muted); }
.kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.75rem; margin-top: 1rem; }
.kpi { padding: 0.85rem 1rem; border-radius: 16px; border: 1px solid var(--line); background: var(--card); }
.kpi span { display: block; font-family: var(--mono); font-size: 0.6rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.kpi b { display: block; margin-top: 0.2rem; font-family: var(--display); font-size: 1.05rem; }
.kpi small { display: block; margin-top: 0.14rem; font-family: var(--mono); font-size: 0.66rem; color: var(--muted); }
.up { color: var(--win); }
.dn { color: var(--loss); }
.tl-svg { width: 100%; height: auto; display: block; }
.dual-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; }
.hero-row {
  display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
  padding: 0.48rem 0; border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.hero-row:last-child { border-bottom: 0; }
.hero-row small { display: block; font-family: var(--mono); font-size: 0.64rem; color: var(--faint); }

/* Notes */
.note-form-grid { display: grid; grid-template-columns: 160px 1fr 150px 160px; gap: 0.6rem; }
.note-form-row { display: flex; gap: 0.6rem; margin-top: 0.6rem; align-items: center; }
.filter-bar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
.notes-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 0.8rem; margin-top: 0.9rem; }
.note-card {
  display: grid; gap: 0.55rem; padding: 0.95rem 1.05rem; border-radius: 16px;
  border: 1px solid var(--line); background: rgba(7, 12, 22, 0.86);
}
.note-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.note-who { display: flex; align-items: baseline; gap: 0.45rem; min-width: 0; }
.note-name { font-weight: 600; font-size: 0.9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.note-name:hover { color: var(--accent); }
.note-id { font-family: var(--mono); font-size: 0.64rem; color: var(--faint); }
.ntag {
  padding: 0.16rem 0.52rem; border-radius: 999px; font-family: var(--mono);
  font-size: 0.6rem; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
  border: 1px solid var(--line); flex-shrink: 0;
}
.ntag-avoid { color: ${NOTE_TAG_META.avoid.color}; background: ${NOTE_TAG_META.avoid.bg}; border-color: ${NOTE_TAG_META.avoid.border}; }
.ntag-nemesis { color: ${NOTE_TAG_META.nemesis.color}; background: ${NOTE_TAG_META.nemesis.bg}; border-color: ${NOTE_TAG_META.nemesis.border}; }
.ntag-carry { color: ${NOTE_TAG_META.carry.color}; background: ${NOTE_TAG_META.carry.bg}; border-color: ${NOTE_TAG_META.carry.border}; }
.ntag-note { color: ${NOTE_TAG_META.note.color}; background: ${NOTE_TAG_META.note.bg}; border-color: ${NOTE_TAG_META.note.border}; }
.note-body { margin: 0; font-size: 0.84rem; color: var(--ink); word-break: break-word; }
.note-foot { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.note-meta { font-family: var(--mono); font-size: 0.62rem; color: var(--faint); }
.note-actions { display: flex; gap: 0.35rem; }

.foot {
  margin-top: 2.4rem; padding-top: 1rem; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
  font-family: var(--mono); font-size: 0.6rem; color: var(--faint);
}
@media (max-width: 820px) {
  .bal-grid, .dual-grid, .note-form-grid { grid-template-columns: 1fr; }
  .note-form-row { flex-direction: column; align-items: stretch; }
}
`;

function renderExtrasShell(
  title: string,
  active: 'balance' | 'timeline' | 'notes',
  body: string,
  includeScript = false,
): string {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#03060f">
<title>${escape(title)}</title>
${FONT_LINKS}
<style>${EXTRAS_CSS}</style>
</head>
<body>
<header class="topbar">
  <nav class="nav-row" aria-label="Навигация Deadlock">
    <a class="chip" href="/deadlock/club">← Клуб</a>
    <a class="chip" href="/deadlock/player">Профиль</a>
    <a class="chip" href="/deadlock/live">Лайв</a>
    <a class="chip${active === 'balance' ? ' active' : ''}" href="/deadlock/balance">⚖ Баланс 6v6</a>
    <a class="chip${active === 'timeline' ? ' active' : ''}" href="/deadlock/timeline">📈 Прогресс</a>
    <a class="chip${active === 'notes' ? ' active' : ''}" href="/deadlock/notes">📓 Заметки</a>
    <a class="chip" href="/strat?map=dl-cursed-apple">Доска ↗</a>
  </nav>
</header>
<main class="wrap">
${body}
<footer class="foot"><span>Deadlock Club Tools</span><span>${escape(SERVER_CREDIT)}</span></footer>
</main>
${includeScript ? `<script>${DEADLOCK_EXTRAS_CLIENT_SCRIPT}</script>` : ''}
</body>
</html>`;
}

function renderBalancePage(prefill: string): string {
  const body = `<p class="eyebrow">Deadlock · Инхаус-балансировщик</p>
<div class="head-row">
  <div>
    <h1>Оптимальный баланс 6v6</h1>
    <p class="lead">Точный перебор составов для 2–12 игроков с учётом силы и штрафа за одинаковых мейн-героев в одной команде.</p>
  </div>
  <a class="chip" href="/strat?map=dl-cursed-apple">Открыть тактическую доску ↗</a>
</div>
<section class="panel">
  <div class="panel-head">
    <h2>Список игроков</h2>
    <span class="ph-sub">по строке на игрока: Имя, рейтинг, герой[, WR%, KDA]</span>
  </div>
  <textarea id="dlBalInput" class="textarea" placeholder="Kira, 90, Haze&#10;Vex, 84, Pocket&#10;Moro, 78, Seven&#10;Nika, 75, Ivy">${escape(prefill)}</textarea>
  <div class="toolbar">
    <button type="button" id="dlBalRun" class="btn primary">Сбалансировать</button>
    <button type="button" class="btn" data-bal-preset="inhouse12">Пресет 6v6</button>
    <button type="button" class="btn" data-bal-preset="conflicts12">6v6 с дублями героев</button>
    <button type="button" class="btn" data-bal-preset="skirmish6">Пресет 3v3</button>
    <button type="button" id="dlBalClear" class="btn">Очистить</button>
  </div>
  <div id="dlBalError" class="alert" hidden></div>
</section>
<section id="dlBalResult" class="panel" hidden>
  <div class="bal-summary">
    <strong id="dlBalDiff">Δ 0.0</strong>
    <span id="dlBalProbText">Amber 50% · Sapphire 50%</span>
    <button type="button" id="dlBalCopy" class="btn-mini">Копировать для Discord</button>
  </div>
  <div class="prob-bar" aria-hidden="true">
    <span id="dlBalBarAmber" class="amb" style="width:50%"></span>
    <span id="dlBalBarSap" class="sap" style="width:50%"></span>
  </div>
  <div id="dlBalConflicts" class="alert warn" hidden></div>
  <div class="bal-grid">
    <div class="team-box amb">
      <div class="team-head"><h2>Amber Hand</h2><strong id="dlBalAmberScore" style="color:var(--amber)">0.0</strong></div>
      <ol id="dlBalAmber" class="bal-list"></ol>
    </div>
    <div class="team-box sap">
      <div class="team-head"><h2>Sapphire Flame</h2><strong id="dlBalSapScore" style="color:var(--sap)">0.0</strong></div>
      <ol id="dlBalSap" class="bal-list"></ol>
    </div>
  </div>
</section>`;
  return renderExtrasShell('Баланс 6v6 — Deadlock', 'balance', body, true);
}

function renderTimelineIndexPage(
  members: readonly {
    accountId: number;
    discordName: string;
    latest: DeadlockSnapshotRow | undefined;
    count: number;
  }[],
  error?: string,
): string {
  const cards = members.length
    ? `<div class="member-grid">${members
        .map((m) => {
          const snap = m.latest;
          const rank = snap?.rankLabel || (snap && snap.rankBadge ? formatBadgeLabel(snap.rankBadge) : 'Нет снимков');
          const stats = snap
            ? `<span>${escape(rank)}</span><span>WR ${snap.winrate.toFixed(1)}%</span><span>${snap.spm}/м</span><span>${m.count} дн.</span>`
            : `<span>#${m.accountId}</span><span>снимки ещё не собраны</span>`;
          return `<a class="member-card" href="/deadlock/timeline/${m.accountId}">
  <b>${escape(m.discordName || `#${m.accountId}`)}</b>
  <div class="member-stats">${stats}</div>
</a>`;
        })
        .join('')}</div>`
    : '<div class="panel"><div class="empty-box">В клубе пока нет привязанных аккаунтов Steam. Введи SteamID3 справа или выполни <code>/link steam</code> в Discord.</div></div>';

  const body = `<p class="eyebrow">Deadlock · Динамика ранга и формы</p>
<div class="head-row">
  <div>
    <h1>Графики прогресса</h1>
    <p class="lead">Ежедневные срезы индекса ранга, винрейта и фарма участников клуба за 30 и 90 дней.</p>
  </div>
  <form class="jump-form" method="get" action="/deadlock/timeline">
    <input class="field" type="text" name="q" placeholder="SteamID3 или SteamID64" aria-label="Steam ID">
    <button class="btn primary" type="submit">Открыть</button>
  </form>
</div>
${error ? `<div class="alert">${escape(error)}</div>` : ''}
${cards}`;
  return renderExtrasShell('Прогресс клуба — Deadlock', 'timeline', body, false);
}

function formatDeltaText(delta: number, suffix: string, digits = 0): { text: string; cls: string } {
  const formatted = digits > 0 ? Math.abs(delta).toFixed(digits) : String(Math.round(Math.abs(delta)));
  if (delta > 0.001) return { text: `+${formatted}${suffix}`, cls: 'up' };
  if (delta < -0.001) return { text: `−${formatted}${suffix}`, cls: 'dn' };
  return { text: `0${suffix}`, cls: '' };
}

function pickHeroMovers(
  heroes: readonly DeadlockHeroSummary[],
  avgWinrate: number,
): { climb: { hero: DeadlockHeroSummary; delta: number; basis: string }[]; drop: { hero: DeadlockHeroSummary; delta: number; basis: string }[] } {
  const scored = heroes
    .filter((hero) => hero.matches >= 3)
    .map((hero) => ({
      hero,
      delta: hero.metaDelta !== null ? round1(hero.metaDelta) : round1(hero.winrate - avgWinrate),
      basis: hero.metaDelta !== null ? 'к мете' : 'к среднему WR',
    }));
  const climb = scored
    .filter((entry) => entry.delta > 0)
    .sort((a, b) => b.delta - a.delta || b.hero.matches - a.hero.matches)
    .slice(0, 5);
  const drop = scored
    .filter((entry) => entry.delta < 0)
    .sort((a, b) => a.delta - b.delta || b.hero.matches - a.hero.matches)
    .slice(0, 5);
  return { climb, drop };
}

function renderTimelinePlayerPage(options: {
  accountId: number;
  days: number;
  rows: readonly DeadlockSnapshotRow[];
  card: DeadlockPlayerCard | null;
}): string {
  const { accountId, days, rows, card } = options;
  const first = rows[0];
  const last = rows[rows.length - 1];
  const titleName = card?.name || `#${accountId}`;
  const currentRank = last?.rankLabel || card?.rank?.label || 'Без ранга';
  const currentWr = last ? `${last.winrate.toFixed(1)}%` : card ? `${card.totals.winrate.toFixed(1)}%` : '—';
  const currentSpm = last ? `${last.spm}/м` : card ? `${card.totals.networthPerMin}/м` : '—';
  const matchesDelta = first && last ? last.matches - first.matches : null;

  const rankDelta = first && last ? formatDeltaText(last.rankScore - first.rankScore, ' pts') : null;
  const wrDelta = first && last ? formatDeltaText(last.winrate - first.winrate, ' п.п.', 1) : null;
  const spmDelta = first && last ? formatDeltaText(last.spm - first.spm, '/м') : null;

  let heroesSection = '';
  if (card) {
    const movers = pickHeroMovers(card.topHeroes, card.totals.winrate);
    const renderList = (items: typeof movers.climb, emptyText: string): string =>
      items.length
        ? items
            .map((entry) => {
              const dt = formatDeltaText(entry.delta, '%', 1);
              return `<div class="hero-row">
  <div><strong>${escape(entry.hero.name)}</strong><small>${entry.hero.matches} игр · WR ${entry.hero.winrate.toFixed(1)}% · KDA ${entry.hero.kda.toFixed(2)}</small></div>
  <div style="text-align:right;font-family:var(--mono)"><b class="${dt.cls}">${escape(dt.text)}</b><small>${escape(entry.basis)}</small></div>
</div>`;
            })
            .join('')
        : `<div class="empty-box">${escape(emptyText)}</div>`;

    heroesSection = `<div class="dual-grid">
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Герои в плюс</h2><span class="ph-sub">от 3 матчей</span></div>
    ${renderList(movers.climb, 'Пока нет выраженных героев выше ориентира.')}
  </section>
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Просадка по героям</h2><span class="ph-sub">от 3 матчей</span></div>
    ${renderList(movers.drop, 'Явных просадок по пулу не видно.')}
  </section>
</div>`;
  }

  const body = `<p class="eyebrow">Deadlock · Прогресс игрока · ${days} дн.</p>
<div class="head-row">
  <div>
    <h1>${escape(titleName)}</h1>
    <p class="lead">SteamID3 #${accountId} · снимков в окне: ${rows.length}</p>
  </div>
  <div class="nav-row">
    <a class="chip${days === 30 ? ' active' : ''}" href="/deadlock/timeline/${accountId}?days=30">30 дней</a>
    <a class="chip${days === 90 ? ' active' : ''}" href="/deadlock/timeline/${accountId}?days=90">90 дней</a>
    <a class="chip" href="/deadlock/player/${accountId}">Профиль ↗</a>
    <a class="chip" href="/deadlock/timeline">Все игроки</a>
  </div>
</div>
<div class="kpi-grid">
  <div class="kpi">
    <span>Ранг</span>
    <b>${escape(currentRank)}</b>
    <small>${rankDelta ? `<span class="${rankDelta.cls}">${escape(rankDelta.text)}</span>${first?.rankLabel && last?.rankLabel && first.rankLabel !== last.rankLabel ? ` · с ${escape(first.rankLabel)}` : ''}` : 'ожидаем срезы'}</small>
  </div>
  <div class="kpi">
    <span>Винрейт</span>
    <b>${escape(currentWr)}</b>
    <small>${wrDelta ? `<span class="${wrDelta.cls}">${escape(wrDelta.text)}</span> за период` : 'нет дельты'}</small>
  </div>
  <div class="kpi">
    <span>Души / мин</span>
    <b>${escape(currentSpm)}</b>
    <small>${spmDelta ? `<span class="${spmDelta.cls}">${escape(spmDelta.text)}</span> за период` : 'нет дельты'}</small>
  </div>
  <div class="kpi">
    <span>Матчи в срезе</span>
    <b>${last ? last.matches : card ? card.totals.matches : '—'}</b>
    <small>${matchesDelta !== null ? `${matchesDelta >= 0 ? '+' : ''}${matchesDelta} за ${rows.length} дн.` : 'снимки пишутся раз в день'}</small>
  </div>
</div>
<section class="panel">
  <div class="panel-head"><h2>Индекс ранга</h2><span class="ph-sub">шкала 10–100 по ранговому бейджу</span></div>
  ${renderTimelineSvg(rows, 'rankScore')}
</section>
<div class="dual-grid">
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Винрейт (%)</h2><span class="ph-sub">${days}д окно</span></div>
    ${renderTimelineSvg(rows, 'winrate')}
  </section>
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Фарм (души / мин)</h2><span class="ph-sub">${days}д окно</span></div>
    ${renderTimelineSvg(rows, 'spm')}
  </section>
</div>
${heroesSection}`;
  return renderExtrasShell(`${titleName} — Прогресс Deadlock`, 'timeline', body, false);
}

function renderNotesPage(notes: readonly DeadlockPlayerNoteRow[]): string {
  const ssrCards = notes
    .map((item) => {
      const meta = NOTE_TAG_META[sanitizeNoteTag(item.tag)];
      const title = item.targetName || `Игрок #${item.targetAccountId}`;
      const parts: string[] = [];
      if (item.authorName) parts.push(`от ${item.authorName}`);
      if (item.winsWith + item.lossesWith > 0) parts.push(`${item.winsWith}W–${item.lossesWith}L`);
      parts.push(formatShortDate(item.updatedAt));
      return `<article class="note-card tag-${escape(item.tag)}">
  <div class="note-head">
    <div class="note-who">
      <a class="note-name" href="/deadlock/player/${item.targetAccountId}">${escape(title)}</a>
      <span class="note-id">#${item.targetAccountId}</span>
    </div>
    <span class="ntag ntag-${escape(item.tag)}">${escape(meta.label)}</span>
  </div>
  <p class="note-body">${escape(item.note)}</p>
  <div class="note-foot">
    <span class="note-meta">${escape(parts.join(' · '))}</span>
  </div>
</article>`;
    })
    .join('');

  const payload = notes.map((item) => ({
    targetAccountId: item.targetAccountId,
    targetName: item.targetName,
    tag: sanitizeNoteTag(item.tag),
    note: item.note,
    authorName: item.authorName,
    winsWith: item.winsWith,
    lossesWith: item.lossesWith,
    updatedAt: item.updatedAt.toISOString(),
  }));

  const body = `<p class="eyebrow">Deadlock · Avoid / Nemesis Book</p>
<div class="head-row">
  <div>
    <h1>Книга заметок по игрокам</h1>
    <p class="lead">Общий список сервера для меток тиммейтов и соперников (до ${MAX_NOTES_PER_GUILD} записей).</p>
  </div>
  <span id="dlNotesCount" class="chip">${notes.length} / ${notes.length}</span>
</div>
<section class="panel">
  <div class="panel-head"><h2>Добавить или обновить заметку</h2><span class="ph-sub">повторный SteamID3 обновит запись</span></div>
  <form id="dlNoteForm">
    <div class="note-form-grid">
      <input id="dlNoteAccount" class="field" type="text" placeholder="SteamID3 / 64" required>
      <input id="dlNoteName" class="field" type="text" maxlength="${MAX_NOTE_TARGET_NAME}" placeholder="Ник (необязательно)">
      <select id="dlNoteTag" class="select" aria-label="Тег">
        <option value="avoid">Avoid</option>
        <option value="nemesis">Nemesis</option>
        <option value="carry">Carry</option>
        <option value="note" selected>Заметка</option>
      </select>
      <input id="dlNoteAuthor" class="field" type="text" maxlength="${MAX_NOTE_AUTHOR}" placeholder="Кто добавил">
    </div>
    <div class="note-form-row">
      <input id="dlNoteText" class="field" type="text" maxlength="${MAX_NOTE_TEXT}" placeholder="Коротко: пул героев, стиль игры, почему запомнился…" required>
      <button type="submit" class="btn primary">Сохранить</button>
    </div>
  </form>
  <div id="dlNoteStatus" class="status-msg" hidden></div>
</section>
<section class="panel">
  <div class="filter-bar">
    <div class="nav-row" role="tablist" aria-label="Фильтр по тегу">
      <button type="button" class="chip active" data-note-filter="all">Все</button>
      <button type="button" class="chip" data-note-filter="avoid">Avoid</button>
      <button type="button" class="chip" data-note-filter="nemesis">Nemesis</button>
      <button type="button" class="chip" data-note-filter="carry">Carry</button>
      <button type="button" class="chip" data-note-filter="note">Заметка</button>
    </div>
    <input id="dlNotesSearch" class="field" style="width:min(260px,100%)" type="search" placeholder="Поиск по нику, ID или тексту">
  </div>
  <div id="dlNotesList" class="notes-grid">${ssrCards}</div>
  <div id="dlNotesEmpty" class="empty-box"${notes.length > 0 ? ' hidden' : ''}>Подходящих заметок нет.</div>
</section>
<script id="dlNotesData" type="application/json">${safeJsonForScript(payload)}</script>`;
  return renderExtrasShell('Книга заметок — Deadlock', 'notes', body, true);
}

/* ── Fastify Routes ──────────────────────────────────────────────────────────────── */

export function registerDeadlockExtrasRoutes(
  server: FastifyInstance,
  options: {
    db: Database;
    cache: Cache;
    guildId: string;
    service: DeadlockStatsService;
    publicBaseUrl?: string;
  },
): void {
  const { db, guildId, service } = options;
  void options.cache;
  void options.publicBaseUrl;

  server.get<{ Querystring: { players?: string } }>('/deadlock/balance', async (request, reply) => {
    const prefill = typeof request.query.players === 'string' ? request.query.players.slice(0, 1200) : '';
    return reply.type('text/html; charset=utf-8').send(renderBalancePage(prefill));
  });

  server.get<{ Querystring: { q?: string } }>('/deadlock/timeline', async (request, reply) => {
    const rawQuery = (request.query.q ?? '').trim();
    let error: string | undefined;
    if (rawQuery) {
      const parsed = parseDeadlockAccountId(rawQuery);
      if (parsed !== null) {
        return reply.redirect(`/deadlock/timeline/${parsed}`);
      }
      error = 'Не удалось распознать Steam ID. Укажи SteamID3, SteamID64 или ссылку на профиль.';
    }

    const links = await listVerifiedSteamClubLinks(db);
    const accountIds = links.map((link) => link.accountId);
    const latestByAccount = new Map<number, DeadlockSnapshotRow>();
    const countByAccount = new Map<number, number>();

    if (accountIds.length > 0) {
      const snaps = await db
        .select()
        .from(deadlockSnapshots)
        .where(and(eq(deadlockSnapshots.guildId, guildId), inArray(deadlockSnapshots.accountId, accountIds)))
        .orderBy(desc(deadlockSnapshots.dayKey));
      for (const snap of snaps) {
        if (!latestByAccount.has(snap.accountId)) latestByAccount.set(snap.accountId, snap);
        countByAccount.set(snap.accountId, (countByAccount.get(snap.accountId) ?? 0) + 1);
      }
    }

    const members = links.map((link) => ({
      accountId: link.accountId,
      discordName: link.discordName,
      latest: latestByAccount.get(link.accountId),
      count: countByAccount.get(link.accountId) ?? 0,
    }));

    return reply.type('text/html; charset=utf-8').send(renderTimelineIndexPage(members, error));
  });

  server.get<{ Params: { accountId: string }; Querystring: { days?: string } }>(
    '/deadlock/timeline/:accountId',
    async (request, reply) => {
      const raw = request.params.accountId;
      const accountId = parseDeadlockAccountId(raw);
      if (accountId === null) {
        return reply
          .code(400)
          .type('text/html; charset=utf-8')
          .send(renderTimelineIndexPage([], 'Некорректный Steam ID.'));
      }
      if (String(accountId) !== raw) {
        return reply.redirect(`/deadlock/timeline/${accountId}`);
      }

      const rawDays = Number.parseInt(request.query.days ?? '', 10);
      const days = clamp(Number.isFinite(rawDays) ? rawDays : DEFAULT_TIMELINE_DAYS, MIN_TIMELINE_DAYS, MAX_TIMELINE_DAYS);
      const [rows, cardResult] = await Promise.all([
        loadPlayerTimeline(db, guildId, accountId, days),
        service.getPlayerCard(accountId).catch(() => null),
      ]);

      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(renderTimelinePlayerPage({ accountId, days, rows, card: cardResult?.card ?? null }));
    },
  );

  server.get<{ Params: { accountId: string }; Querystring: { days?: string } }>(
    '/api/deadlock/timeline/:accountId',
    async (request, reply) => {
      const accountId = parseDeadlockAccountId(request.params.accountId);
      if (accountId === null) {
        return reply.code(400).send({ error: 'Некорректный Steam ID.' });
      }
      const rawDays = Number.parseInt(request.query.days ?? '', 10);
      const days = clamp(Number.isFinite(rawDays) ? rawDays : DEFAULT_TIMELINE_DAYS, MIN_TIMELINE_DAYS, MAX_TIMELINE_DAYS);
      const snapshots = await loadPlayerTimeline(db, guildId, accountId, days);
      return reply.send({ accountId, days, snapshots });
    },
  );

  server.get('/deadlock/notes', async (_request, reply) => {
    const notes = await listPlayerNotes(db, guildId);
    return reply.type('text/html; charset=utf-8').send(renderNotesPage(notes));
  });

  server.get('/api/deadlock/notes', async (_request, reply) => {
    const notes = await listPlayerNotes(db, guildId);
    return reply.send({ notes });
  });

  server.post('/api/deadlock/notes', async (request, reply) => {
    const rawBody = request.body;
    if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
      return reply.code(400).send({ error: 'Ожидается JSON-объект.' });
    }
    const body = rawBody as Record<string, unknown>;
    const accountId = parseAccountIdUnknown(body['accountId']);
    if (accountId === null) {
      return reply.code(400).send({ error: 'Некорректный SteamID3 игрока.' });
    }
    if (typeof body['note'] !== 'string' || !body['note'].trim()) {
      return reply.code(400).send({ error: 'Текст заметки не может быть пустым.' });
    }

    try {
      const saved = await upsertPlayerNote(db, guildId, {
        targetAccountId: accountId,
        note: body['note'],
        ...(typeof body['name'] === 'string' ? { targetName: body['name'] } : {}),
        ...(body['tag'] !== undefined ? { tag: body['tag'] } : {}),
        ...(typeof body['authorName'] === 'string' ? { authorName: body['authorName'] } : {}),
      });
      return reply.code(200).send({ ok: true, note: saved });
    } catch (err) {
      if (err instanceof UserError) {
        return reply.code(400).send({ error: err.message });
      }
      throw err;
    }
  });

  server.delete<{ Params: { accountId: string } }>('/api/deadlock/notes/:accountId', async (request, reply) => {
    const accountId = parseDeadlockAccountId(request.params.accountId);
    if (accountId === null) {
      return reply.code(400).send({ error: 'Некорректный Steam ID.' });
    }
    await deletePlayerNote(db, guildId, accountId);
    return reply.send({ ok: true });
  });
}
