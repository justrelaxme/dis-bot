import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import type { Database } from '../../core/db/client.js';
import { gameAccounts } from '../identity/schema.js';
import {
  buildClubReport,
  type ActiveMatchSummary,
  type ClubMemberInput,
  type DeadlockClubReport,
} from './deadlock-meta.js';
import { renderDeadlockExtraShell } from './deadlock-pages-extra.js';
import { parseDeadlockAccountId, type DeadlockStatsService, type SwrCacheLike } from './deadlock-stats.js';
import { escape } from './render.js';

const CLUB_TTL_MS = 5 * 60_000;
const CLUB_MAX_MEMBERS = 24;
const CLUB_CONCURRENCY = 4;

function fmtCompact(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return String(Math.round(v));
}

function wrTone(wr: number): string {
  if (wr >= 56) return '#b8d94e';
  if (wr >= 50) return '#6ee0c4';
  if (wr >= 45) return '#e8be5a';
  return '#ef6c66';
}

function awardColor(tone: 'gold' | 'lime' | 'blue' | 'loss'): string {
  if (tone === 'gold') return '#f5a623';
  if (tone === 'blue') return '#5eb2ff';
  if (tone === 'loss') return '#ef6c66';
  return '#b8d94e';
}

function heroThumb(name: string, url: string | null): string {
  const abbr = name.slice(0, 2).toUpperCase();
  return `<span class="hic sm"><i>${escape(abbr)}</i>${
    url ? `<img src="${escape(url)}" alt="" loading="lazy" onerror="this.classList.add('broken')">` : ''
  }</span>`;
}

async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await fn(items[idx]!);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function listVerifiedSteamClubLinks(
  db: Database,
): Promise<{ userId: string; discordName: string; accountId: number }[]> {
  const rows = await db
    .select({
      userId: gameAccounts.userId,
      displayName: gameAccounts.displayName,
      externalId: gameAccounts.externalId,
    })
    .from(gameAccounts)
    .where(and(eq(gameAccounts.provider, 'steam'), isNotNull(gameAccounts.verifiedAt)))
    .orderBy(desc(gameAccounts.updatedAt))
    .limit(CLUB_MAX_MEMBERS);

  const out: { userId: string; discordName: string; accountId: number }[] = [];
  for (const row of rows) {
    const accountId = parseDeadlockAccountId(row.externalId);
    if (accountId !== null) {
      out.push({ userId: row.userId, discordName: row.displayName, accountId });
    }
  }
  return out;
}

/** Собирает и кэширует клубную сводку участников сервера с подтверждённым Steam. */
export async function loadServerClubReport(options: {
  db: Database;
  guildId: string;
  service: DeadlockStatsService;
  cache?: SwrCacheLike;
  forceRefresh?: boolean;
  now?: Date;
}): Promise<DeadlockClubReport> {
  const build = async (): Promise<DeadlockClubReport> => {
    const [links, active] = await Promise.all([
      listVerifiedSteamClubLinks(options.db),
      options.service.getActiveMatches().catch(() => [] as ActiveMatchSummary[]),
    ]);
    if (links.length === 0) return buildClubReport([], active, options.now);
    const loaded = await mapLimit(links, CLUB_CONCURRENCY, async (link): Promise<ClubMemberInput | null> => {
      try {
        const res = await options.service.getPlayerCard(link.accountId);
        return { userId: link.userId, discordName: link.discordName, accountId: link.accountId, card: res.card };
      } catch {
        return null;
      }
    });
    const entries = loaded.filter((x): x is ClubMemberInput => x !== null);
    return buildClubReport(entries, active, options.now);
  };

  if (!options.cache) return build();
  const res = await options.cache.swr<DeadlockClubReport>(`deadlock:club:v1:${options.guildId}`, {
    ttlMs: options.forceRefresh ? 0 : CLUB_TTL_MS,
    staleMs: options.forceRefresh ? 0 : CLUB_TTL_MS * 3,
    load: build,
  });
  return res.value;
}

export const CLUB_CLIENT_SCRIPT = String.raw`(function () {
  var tbody = document.getElementById('dlClubBody');
  if (!tbody) return;
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
  var key = 'rank';
  var dir = -1;
  document.querySelectorAll('th[data-csort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-csort') || 'rank';
      if (key === k) dir = -dir;
      else { key = k; dir = -1; }
      document.querySelectorAll('th[data-csort]').forEach(function (h) { h.classList.toggle('on', h === th); });
      rows.sort(function (a, b) {
        return (parseFloat(a.getAttribute('data-' + key) || '-999') - parseFloat(b.getAttribute('data-' + key) || '-999')) * dir;
      });
      rows.forEach(function (tr) { tbody.appendChild(tr); });
    });
  });
})();`;

export function renderDeadlockClubPage(options: { report: DeadlockClubReport; draftUrl?: string | null }): string {
  const { report } = options;
  if (report.memberCount === 0) {
    const body = `<p class="eyebrow">Deadlock · Клубная арена сервера</p>
<h1>Клуб сервера</h1>
<div class="panel"><div class="empty-box">Пока ни у кого на сервере не привязан подтверждённый Steam. Выполни <code>/link steam</code> в Discord — игрок автоматически появится в рейтинге клуба, дуо-стаках, рекордах и еженедельном дайджесте <code>/dldigest</code>.</div></div>`;
    return renderDeadlockExtraShell('Клуб Deadlock', 'club', body, options.draftUrl);
  }

  const awardsHtml = report.awards.length
    ? `<section class="award-grid" aria-label="Номинации клуба">${report.awards
        .map((a) => {
          const inner = `<span>${escape(a.icon)} ${escape(a.title)}</span><b>${escape(a.winner)}</b><strong>${escape(a.stat)}</strong><small>${escape(a.note)}</small>`;
          return a.accountId
            ? `<a class="award-card" style="--ac:${awardColor(a.tone)}" href="/deadlock/player/${a.accountId}">${inner}</a>`
            : `<article class="award-card" style="--ac:${awardColor(a.tone)}">${inner}</article>`;
        })
        .join('')}</section>`
    : '';

  const rowsHtml = report.members
    .map((m, i) => {
      const live = m.liveMatchId ? `<a class="live-pill" href="/deadlock/live">LIVE</a>` : '';
      const streak =
        m.streakKind && m.streakCount >= 2
          ? `<span class="lift ${m.streakKind === 'w' ? 'up' : 'dn'}">${m.streakCount}${m.streakKind.toUpperCase()}</span>`
          : '—';
      return `<tr data-rank="${m.rankBadge}" data-imp="${m.impactScore}" data-wr="${m.winrateAll}" data-w7="${m.winrate7d ?? -1}" data-w30="${m.winrate30d ?? -1}" data-kda="${m.kda}" data-spm="${m.networthPerMin}">
  <td class="num">${i + 1}</td>
  <td><span class="pcell">${heroThumb(m.steamName, m.avatarUrl)}<span><a href="/deadlock/player/${m.accountId}"><b>${escape(m.steamName)}</b></a>${live}<span class="sub">${escape(m.topHero ?? m.archetype)} · ${m.matchesAll} игр</span></span></span></td>
  <td><b style="color:${escape(m.rankColor)}">${escape(m.rankLabel)}</b>${m.topPct !== null ? `<span class="sub">топ ${m.topPct.toFixed(1)}%</span>` : ''}</td>
  <td class="num"><b>${escape(m.impactGrade)}</b> <span class="sub" style="display:inline">${m.impactScore}</span></td>
  <td class="num" style="color:${wrTone(m.winrateAll)};font-weight:700">${m.winrateAll.toFixed(1)}%</td>
  <td class="num">${m.winrate7d !== null ? `<span style="color:${wrTone(m.winrate7d)}">${m.winrate7d.toFixed(0)}%</span><span class="sub">${m.matches7d} игр</span>` : '—'}</td>
  <td class="num">${m.winrate30d !== null ? `<span style="color:${wrTone(m.winrate30d)}">${m.winrate30d.toFixed(0)}%</span><span class="sub">${m.matches30d} игр</span>` : '—'}</td>
  <td class="num">${m.kda.toFixed(2)}</td>
  <td class="num">${m.networthPerMin}/м</td>
  <td class="num">${streak}</td>
</tr>`;
    })
    .join('');

  const duosHtml = report.duos.length
    ? `<div class="pair-list">${report.duos
        .map(
          (d) => `<div class="pair-row">
  <span class="pair-left"><a href="/deadlock/duo?a=${d.accountIdA}&b=${d.accountIdB}"><b>${escape(d.nameA)}</b> + <b>${escape(d.nameB)}</b></a></span>
  <span class="pair-right"><b style="color:${wrTone(d.winrate)}">${d.winrate.toFixed(1)}%</b><span class="sub">${d.wins}W–${d.losses}L (${d.matches})</span></span>
</div>`,
        )
        .join('')}</div>`
    : '<div class="empty-box">Пока нет совместных игр между привязанными участниками.</div>';

  const recsHtml = report.records.length
    ? `<div class="pair-list">${report.records
        .map((r) => {
          const href = r.matchId ? `/deadlock/match/${r.matchId}?focus=${r.accountId}` : `/deadlock/player/${r.accountId}`;
          return `<div class="pair-row">
  <span class="pair-left"><a href="${href}"><b>${escape(r.tag)}</b><span class="sub">${escape(r.holder)} · ${escape(r.detail)}</span></a></span>
  <span class="pair-right"><b style="color:var(--accent);font-size:0.86rem">${escape(r.value)}</b></span>
</div>`;
        })
        .join('')}</div>`
    : '<div class="empty-box">Рекорды появятся после первых сыгранных матчей.</div>';

  const body = `<p class="eyebrow">Deadlock · Клубная арена сервера · ${report.memberCount} игроков${report.liveCount > 0 ? ` · ${report.liveCount} в катке` : ''}</p>
<h1>Клуб сервера</h1>
${awardsHtml}
<section class="panel">
  <div class="panel-head"><h2>Рейтинг участников</h2><span class="ph-sub">номинации: ${escape(report.periodLabel)} · клик по колонке сортирует · команда /dldigest</span></div>
  <div class="scroll-x"><table>
    <thead><tr>
      <th class="num">#</th>
      <th>Игрок</th>
      <th data-csort="rank" class="on">Ранг</th>
      <th data-csort="imp" class="num">Индекс</th>
      <th data-csort="wr" class="num">WR</th>
      <th data-csort="w7" class="num">7д</th>
      <th data-csort="w30" class="num">30д</th>
      <th data-csort="kda" class="num">KDA</th>
      <th data-csort="spm" class="num">Души</th>
      <th class="num">Серия</th>
    </tr></thead>
    <tbody id="dlClubBody">${rowsHtml}</tbody>
  </table></div>
</section>
<div class="meta-dual">
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Лучшие дуо-стаки сервера</h2><span class="ph-sub">клик открывает подбор связок</span></div>
    ${duosHtml}
  </section>
  <section class="panel" style="margin-top:0">
    <div class="panel-head"><h2>Рекорды клуба</h2><span class="ph-sub">по последним матчам и профилю</span></div>
    ${recsHtml}
  </section>
</div>`;

  return renderDeadlockExtraShell('Клуб сервера — Deadlock', 'club', body, options.draftUrl, `<script>${CLUB_CLIENT_SCRIPT}</script>`);
}

export const LIVE_CLIENT_SCRIPT = String.raw`(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-lreg]'));
  document.querySelectorAll('[data-lfilter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var r = btn.getAttribute('data-lfilter') || 'all';
      document.querySelectorAll('[data-lfilter]').forEach(function (b) { b.classList.toggle('active', b === btn); });
      cards.forEach(function (c) { c.hidden = r !== 'all' && c.getAttribute('data-lreg') !== r; });
    });
  });
})();`;

const REGION_LABELS: Record<string, string> = {
  europe: 'EU',
  namerica: 'NA',
  asia: 'Asia',
  samerica: 'SA',
  oceania: 'OCE',
};

export function renderDeadlockLivePage(options: {
  matches: readonly ActiveMatchSummary[];
  clubAccountIds?: ReadonlySet<number>;
  draftUrl?: string | null;
  nowSec?: number;
}): string {
  const club = options.clubAccountIds ?? new Set<number>();
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);
  const ordered = [...options.matches].sort((a, b) => {
    const ca = [...a.amber, ...a.sapphire].some((p) => club.has(p.accountId)) ? 1 : 0;
    const cb = [...b.amber, ...b.sapphire].some((p) => club.has(p.accountId)) ? 1 : 0;
    return cb - ca;
  });
  const regs = ['all', ...new Set(ordered.map((m) => m.region))].slice(0, 6);
  const regBtns = regs
    .map((r) => `<button type="button" class="${r === 'all' ? 'active' : ''}" data-lfilter="${escape(r)}">${r === 'all' ? 'Все' : escape(REGION_LABELS[r] ?? r.toUpperCase())}</button>`)
    .join('');

  const cardsHtml = ordered.length
    ? `<div class="live-grid">${ordered
        .slice(0, 30)
        .map((m) => {
          const hasClub = [...m.amber, ...m.sapphire].some((p) => club.has(p.accountId));
          const mins = m.startTime > 0 ? Math.max(0, Math.round((nowSec - m.startTime) / 60)) : 0;
          const totalNw = Math.max(1, m.amberNw + m.sapphireNw);
          const ambPct = Math.max(12, Math.min(88, Math.round((m.amberNw / totalNw) * 100)));
          const renderCol = (list: ActiveMatchSummary['amber'], cls: string) =>
            `<div class="live-col ${cls}">${list
              .map((p) => {
                const isClub = club.has(p.accountId);
                const inner = `${heroThumb(p.heroName, p.heroImageUrl)}<span>${escape(p.heroName)}</span>`;
                return p.accountId > 0
                  ? `<a class="live-p${isClub ? ' club-me' : ''}" href="/deadlock/player/${p.accountId}" title="Открыть профиль #${p.accountId}">${inner}</a>`
                  : `<span class="live-p">${inner}</span>`;
              })
              .join('')}</div>`;
          return `<article class="live-card${hasClub ? ' club-hit' : ''}" data-lreg="${escape(m.region)}">
  <div class="live-head">
    <span><span class="live-pill" style="margin:0 6px 0 0">LIVE</span>${escape(REGION_LABELS[m.region] ?? m.region.toUpperCase())} · ${escape(m.mode)}${mins > 0 ? ` · ~${mins}м` : ''}${hasClub ? ' · ★ КЛУБ' : ''}</span>
    <span>👁 ${m.spectators} · MMR ${m.matchScore || '—'}</span>
  </div>
  <div class="live-head" style="margin:-4px 0">
    <b style="color:var(--amber)">Amber ${fmtCompact(m.amberNw)}</b>
    <b style="color:var(--side-b)">${fmtCompact(m.sapphireNw)} Sapphire</b>
  </div>
  <div class="live-bar"><span style="width:${ambPct}%;background:#f5a623"></span><span style="width:${100 - ambPct}%;background:#5eb2ff"></span></div>
  <div class="live-rosters">${renderCol(m.amber, 'amb')}${renderCol(m.sapphire, 'sap')}</div>
</article>`;
        })
        .join('')}</div>`
    : '<div class="panel"><div class="empty-box">Список активных матчей временно недоступен от deadlock-api.com.</div></div>';

  const body = `<p class="eyebrow">Deadlock · Лайв-скаут матчей · кэш 45с</p>
<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:1rem;flex-wrap:wrap">
  <div><h1>Матчи в эфире</h1><span class="ph-sub">топ доступных для наблюдения каток api.deadlock-api.com/v1/matches/active · игроки клуба закреплены сверху</span></div>
  <div class="seg" role="tablist">${regBtns}</div>
</div>
${cardsHtml}`;

  return renderDeadlockExtraShell('Лайв-скаут Deadlock', 'live', body, options.draftUrl, `<script>${LIVE_CLIENT_SCRIPT}</script>`);
}

/** Собирает Discord-дайджест клуба для команды `/dldigest` и еженедельной рассылки. */
export function buildDeadlockDigestMessage(
  report: DeadlockClubReport,
  publicBaseUrl = '',
): { embeds: EmbedBuilder[]; components: ActionRowBuilder<ButtonBuilder>[] } {
  const baseUrl = publicBaseUrl.trim().replace(/\/+$/, '');
  const hasHttp = /^https?:\/\//i.test(baseUrl);
  const embed = new EmbedBuilder()
    .setColor(0xb8d94e)
    .setTitle(`Дайджест клуба Deadlock · ${report.periodLabel}`)
    .setFooter({ text: `Участников: ${report.memberCount} · api.deadlock-api.com/v1` })
    .setTimestamp(new Date(report.generatedAt));

  if (hasHttp) embed.setURL(`${baseUrl}/deadlock/club`);

  if (report.memberCount === 0) {
    embed.setDescription('На сервере пока нет привязанных аккаунтов Steam. Привяжи через `/link steam`, чтобы попасть в дайджест.');
    return { embeds: [embed], components: [] };
  }

  for (const a of report.awards.slice(0, 6)) {
    embed.addFields({ name: `${a.icon} ${a.title}`, value: `**${a.winner}**\n${a.stat} · ${a.note}`, inline: true });
  }
  const topLines = report.members
    .slice(0, 5)
    .map((m, i) => `${i + 1}. **${m.steamName}** — ${m.rankLabel} · **${m.winrateAll.toFixed(1)}%** WR · KDA ${m.kda.toFixed(2)}${m.liveMatchId ? ' `LIVE`' : ''}`);
  if (topLines.length > 0) {
    embed.addFields({ name: 'Топ-5 клуба', value: topLines.join('\n') });
  }

  const components: ActionRowBuilder<ButtonBuilder>[] = [];
  if (hasHttp) {
    components.push(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Клуб сервера').setURL(`${baseUrl}/deadlock/club`),
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Лайв-скаут').setURL(`${baseUrl}/deadlock/live`),
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Мета').setURL(`${baseUrl}/deadlock/meta`),
      ),
    );
  }
  return { embeds: [embed], components };
}
