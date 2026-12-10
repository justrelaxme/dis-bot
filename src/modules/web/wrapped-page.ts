import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  type MessageCreateOptions,
} from 'discord.js';
import type { FastifyInstance } from 'fastify';
import type { Cache } from '../../core/cache.js';
import type { Database } from '../../core/db/client.js';
import { SERVER_CREDIT } from './art.js';
import { renderSvgToPng } from './deadlock-card-png.js';
import { loadServerClubReport } from './deadlock-club.js';
import type { DeadlockClubReport } from './deadlock-meta.js';
import type { DeadlockHeroSummary, DeadlockMatchSummary, DeadlockMateSummary, DeadlockPlayerCard, DeadlockStatsService } from './deadlock-stats.js';
import { escape } from './render.js';

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Unbounded:wght@600;700&display=swap" rel="stylesheet">`;

export interface WrappedArchetype {
  title: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
}

export interface PersonalWrapped {
  accountId: number;
  name: string;
  rankLabel: string;
  periodLabel: string;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
  kda: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  soulsPerMin: number;
  hoursPlayed: number;
  bestStreak: number;
  worstStreak: number;
  recentForm: ('W' | 'L')[];
  archetype: WrappedArchetype;
  topHero: DeadlockHeroSummary | null;
  bestMatch: DeadlockMatchSummary | null;
  roughMatch: DeadlockMatchSummary | null;
  bestMate: DeadlockMateSummary | null;
  nemesis: DeadlockMateSummary | null;
  recent7d: { matches: number; winrate: number; delta: number | null } | null;
  verdict: string;
}

/** ISO-неделя вида `2026-W50` (UTC) — ключ дедупликации еженедельного `GigaWrapped`. */
export function isoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function classifyArchetype(card: DeadlockPlayerCard): WrappedArchetype {
  const { winrate, kda, avgKills, avgAssists, avgDeaths, networthPerMin } = card.totals;
  if (winrate >= 57 && kda >= 3.2) {
    return { title: 'Главный босс лобби', subtitle: 'Побеждаешь стабильно и закрываешь катки с запасом.', accent: '#c8ff2e', accentSoft: 'rgba(200,255,46,0.18)' };
  }
  if (avgKills >= 9.5) {
    return { title: 'Охотник за фрагами', subtitle: 'Враги чаще смотрят на таймер возрождения, чем на карту.', accent: '#ff5e6c', accentSoft: 'rgba(255,94,108,0.18)' };
  }
  if (networthPerMin >= 1050) {
    return { title: 'Магнат душ', subtitle: 'Собираешь карту быстрее, чем команда успевает дать колл.', accent: '#ffd257', accentSoft: 'rgba(255,210,87,0.18)' };
  }
  if (avgAssists >= 12.5) {
    return { title: 'Клей команды', subtitle: 'Каждая удачная драка начинается или спасается тобой.', accent: '#5eb2ff', accentSoft: 'rgba(94,178,255,0.18)' };
  }
  if (avgDeaths >= 8.5) {
    return { title: 'Бесстрашный инициатор', subtitle: 'Заходишь первым, ловишь все кнопки — зато шоу гарантировано.', accent: '#ff9654', accentSoft: 'rgba(255,150,84,0.18)' };
  }
  if (winrate >= 51) {
    return { title: 'Надёжный якорь', subtitle: 'Спокойный плюс к винрейту без лишней суеты и тильта.', accent: '#6ee0a8', accentSoft: 'rgba(110,224,168,0.18)' };
  }
  return { title: 'Закалённый в пабах', subtitle: 'Любой стрик поражений — просто разгон перед камбэком.', accent: '#b794ff', accentSoft: 'rgba(183,148,255,0.18)' };
}

function computeStreaks(matches: readonly DeadlockMatchSummary[]): { best: number; worst: number; form: ('W' | 'L')[] } {
  let best = 0;
  let worst = 0;
  let curW = 0;
  let curL = 0;
  const form: ('W' | 'L')[] = [];
  for (const m of matches) {
    if (m.win === null) continue;
    if (form.length < 10) form.push(m.win ? 'W' : 'L');
    if (m.win) {
      curW += 1;
      curL = 0;
      if (curW > best) best = curW;
    } else {
      curL += 1;
      curW = 0;
      if (curL > worst) worst = curL;
    }
  }
  return { best, worst, form };
}

export function buildPersonalWrapped(card: DeadlockPlayerCard): PersonalWrapped {
  const streaks = computeStreaks(card.recentMatches);
  const totalSec = card.topHeroes.reduce((sum, h) => sum + Math.max(0, h.timePlayedSec), 0);
  const hoursPlayed = Math.round(totalSec / 360) / 10;
  const decided = card.recentMatches.filter((m) => m.win !== null);
  const scoreMatch = (m: DeadlockMatchSummary): number => (m.kills * 2.2 + m.assists) / Math.max(1, m.deaths) + (m.win ? 2.5 : 0);
  const bestMatch = decided.length > 0 ? [...decided].sort((a, b) => scoreMatch(b) - scoreMatch(a))[0]! : null;
  const losses = decided.filter((m) => m.win === false);
  const roughMatch = losses.length > 0 ? [...losses].sort((a, b) => scoreMatch(a) - scoreMatch(b))[0]! : null;

  const topHero = card.topHeroes[0] ?? null;
  const bestMate = [...card.mates].sort((a, b) => b.matches - a.matches)[0] ?? null;
  const nemesis = [...card.enemies].filter((e) => e.matches >= 2).sort((a, b) => a.winrate - b.winrate)[0] ?? null;

  const slice7 = card.advanced.periods.find((p) => p.key === '7d' && p.matches > 0);
  const slice30 = card.advanced.periods.find((p) => p.key === '30d' && p.matches > 0);
  const activeSlice = slice7 ?? slice30 ?? null;
  const recent7d = activeSlice
    ? { matches: activeSlice.matches, winrate: activeSlice.winrate, delta: activeSlice.deltaVsAll }
    : null;
  const archetype = classifyArchetype(card);

  const verdict = topHero
    ? `Коронный пик — ${topHero.name} (${topHero.winrate.toFixed(0)}% WR за ${topHero.matches} игр). ${
        streaks.best >= 3 ? `Лучший разгон — ${streaks.best} побед подряд.` : archetype.subtitle
      }`
    : archetype.subtitle;

  return {
    accountId: card.accountId,
    name: card.name,
    rankLabel: card.rank?.label ?? 'Без ранга',
    periodLabel: slice7 ? `Актив 7д: ${slice7.matches} игр` : 'Итоги профиля',
    matches: card.totals.matches,
    wins: card.totals.wins,
    losses: card.totals.losses,
    winrate: card.totals.winrate,
    kda: card.totals.kda,
    avgKills: card.totals.avgKills,
    avgDeaths: card.totals.avgDeaths,
    avgAssists: card.totals.avgAssists,
    soulsPerMin: Math.round(card.totals.networthPerMin),
    hoursPlayed,
    bestStreak: streaks.best,
    worstStreak: streaks.worst,
    recentForm: streaks.form,
    archetype,
    topHero,
    bestMatch,
    roughMatch,
    bestMate,
    nemesis,
    recent7d,
    verdict,
  };
}

function clipSvg(text: string, max: number): string {
  const clean = text.replace(/\s+/gu, ' ').trim();
  return escape(clean.length > max ? `${clean.slice(0, max - 1)}…` : clean);
}

/** Векторный постер `1200×630` для персонального `GigaWrapped` (рендерится в PNG через resvg). */
export function renderPersonalWrappedSvg(w: PersonalWrapped): string {
  const ac = w.archetype.accent;
  const heroLine = w.topHero ? `${w.topHero.name} · ${w.topHero.winrate.toFixed(0)}% WR · ${w.topHero.matches} игр` : 'Мало данных по героям';
  const mateLine = w.bestMate ? `${w.bestMate.name} · ${w.bestMate.winrate.toFixed(0)}% WR (${w.bestMate.matches})` : 'Соло-воин';
  const bestLine = w.bestMatch
    ? `${w.bestMatch.heroName} ${w.bestMatch.kills}/${w.bestMatch.deaths}/${w.bestMatch.assists}`
    : `${w.avgKills.toFixed(1)}/${w.avgDeaths.toFixed(1)}/${w.avgAssists.toFixed(1)}`;
  const formDots = w.recentForm
    .slice(0, 10)
    .map((f, i) => `<rect x="${70 + i * 32}" y="538" width="24" height="10" rx="5" fill="${f === 'W' ? ac : '#ef5f6b'}"/>`)
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050914"/>
      <stop offset="55%" stop-color="#0a1226"/>
      <stop offset="100%" stop-color="#060a16"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.86" cy="0.16" r="0.58">
      <stop offset="0%" stop-color="${ac}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${ac}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" rx="34" fill="url(#bg)"/>
  <rect width="1200" height="630" rx="34" fill="url(#glow)"/>
  <rect x="20" y="20" width="1160" height="590" rx="26" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>

  <rect x="70" y="64" width="250" height="36" rx="18" fill="${w.archetype.accentSoft}" stroke="${ac}" stroke-opacity="0.55"/>
  <text x="195" y="88" text-anchor="middle" fill="${ac}" font-family="DejaVu Sans Mono, monospace" font-size="14" font-weight="700">GIGAWRAPPED · DEADLOCK</text>
  <text x="1130" y="88" text-anchor="end" fill="#9fb0ca" font-family="DejaVu Sans Mono, monospace" font-size="16">${clipSvg(w.rankLabel, 24)}</text>

  <text x="70" y="176" fill="#f3f6fc" font-family="DejaVu Sans, sans-serif" font-size="56" font-weight="700">${clipSvg(w.name, 22)}</text>
  <text x="70" y="224" fill="${ac}" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="700">${clipSvg(w.archetype.title, 34)}</text>
  <text x="70" y="260" fill="#a8b8d0" font-family="DejaVu Sans, sans-serif" font-size="19">${clipSvg(w.verdict, 74)}</text>

  <g font-family="DejaVu Sans, sans-serif">
    <rect x="70" y="302" width="248" height="106" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.1)"/>
    <text x="96" y="336" fill="#8fa0ba" font-size="14">ВИНРЕЙТ</text>
    <text x="96" y="384" fill="${ac}" font-size="40" font-weight="700">${w.winrate.toFixed(1)}%</text>

    <rect x="342" y="302" width="248" height="106" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.1)"/>
    <text x="368" y="336" fill="#8fa0ba" font-size="14">СРЕДНИЙ KDA</text>
    <text x="368" y="384" fill="#f3f6fc" font-size="40" font-weight="700">${w.kda.toFixed(2)}</text>

    <rect x="614" y="302" width="248" height="106" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.1)"/>
    <text x="640" y="336" fill="#8fa0ba" font-size="14">МАТЧЕЙ</text>
    <text x="640" y="384" fill="#f3f6fc" font-size="40" font-weight="700">${w.matches}</text>

    <rect x="886" y="302" width="244" height="106" rx="18" fill="rgba(255,255,255,0.045)" stroke="rgba(255,255,255,0.1)"/>
    <text x="912" y="336" fill="#8fa0ba" font-size="14">СЕРИЯ ПОБЕД</text>
    <text x="912" y="384" fill="#ffd257" font-size="40" font-weight="700">${w.bestStreak}W</text>
  </g>

  <g font-family="DejaVu Sans, sans-serif">
    <rect x="70" y="432" width="336" height="76" rx="14" fill="rgba(4,8,18,0.72)" stroke="rgba(255,255,255,0.09)"/>
    <text x="92" y="460" fill="#7d8fa9" font-size="13">КОРОННЫЙ ГЕРОЙ</text>
    <text x="92" y="490" fill="#f1f5fc" font-size="19" font-weight="700">${clipSvg(heroLine, 28)}</text>

    <rect x="432" y="432" width="336" height="76" rx="14" fill="rgba(4,8,18,0.72)" stroke="rgba(255,255,255,0.09)"/>
    <text x="454" y="460" fill="#7d8fa9" font-size="13">ЛУЧШАЯ КАТКА</text>
    <text x="454" y="490" fill="#f1f5fc" font-size="19" font-weight="700">${clipSvg(bestLine, 28)}</text>

    <rect x="794" y="432" width="336" height="76" rx="14" fill="rgba(4,8,18,0.72)" stroke="rgba(255,255,255,0.09)"/>
    <text x="816" y="460" fill="#7d8fa9" font-size="13">ГЛАВНЫЙ ДУЭТ</text>
    <text x="816" y="490" fill="#f1f5fc" font-size="19" font-weight="700">${clipSvg(mateLine, 28)}</text>
  </g>

  ${formDots}
  <text x="1130" y="550" text-anchor="end" fill="#7385a1" font-family="DejaVu Sans Mono, monospace" font-size="15">/wrapped/${w.accountId} · ${clipSvg(w.periodLabel, 24)}</text>
</svg>`;
}

/** Векторный постер `1200×630` для клубных итогов недели (`GigaWrapped Club`). */
export function renderClubWrappedSvg(report: DeadlockClubReport): string {
  const awards = report.awards.slice(0, 4);
  const cards = awards
    .map((a, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 70 + col * 542;
      const y = 248 + row * 124;
      const tone = a.tone === 'gold' ? '#ffd257' : a.tone === 'blue' ? '#5eb2ff' : a.tone === 'loss' ? '#ff6b78' : '#c8ff2e';
      return `<rect x="${x}" y="${y}" width="518" height="104" rx="18" fill="rgba(255,255,255,0.045)" stroke="${tone}" stroke-opacity="0.38"/>
  <text x="${x + 26}" y="${y + 34}" fill="${tone}" font-family="DejaVu Sans Mono, monospace" font-size="14" font-weight="700">${clipSvg(a.title.toUpperCase(), 32)}</text>
  <text x="${x + 26}" y="${y + 72}" fill="#f3f6fc" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="700">${clipSvg(a.winner, 20)}</text>
  <text x="${x + 492}" y="${y + 70}" text-anchor="end" fill="${tone}" font-family="DejaVu Sans Mono, monospace" font-size="22" font-weight="700">${clipSvg(a.stat, 14)}</text>`;
    })
    .join('');

  const top3 = report.members
    .slice(0, 3)
    .map((m, i) => `#${i + 1} ${m.steamName} (${m.winrateAll.toFixed(0)}%)`)
    .join('   ·   ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050814"/>
      <stop offset="100%" stop-color="#0c1126"/>
    </linearGradient>
    <radialGradient id="cglow1" cx="0.14" cy="0.16" r="0.52">
      <stop offset="0%" stop-color="#c8ff2e" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#c8ff2e" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cglow2" cx="0.9" cy="0.88" r="0.52">
      <stop offset="0%" stop-color="#b794ff" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#b794ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" rx="34" fill="url(#cbg)"/>
  <rect width="1200" height="630" rx="34" fill="url(#cglow1)"/>
  <rect width="1200" height="630" rx="34" fill="url(#cglow2)"/>
  <rect x="20" y="20" width="1160" height="590" rx="26" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>

  <text x="70" y="88" fill="#c8ff2e" font-family="DejaVu Sans Mono, monospace" font-size="16" font-weight="700">GIGAWRAPPED · ИТОГИ СЕРВЕРА</text>
  <text x="1130" y="88" text-anchor="end" fill="#9fb0ca" font-family="DejaVu Sans Mono, monospace" font-size="16">${clipSvg(report.periodLabel, 24)} · ${report.memberCount} игроков</text>
  <text x="70" y="168" fill="#f3f6fc" font-family="DejaVu Sans, sans-serif" font-size="54" font-weight="700">Главные герои недели</text>
  <text x="70" y="208" fill="#a2b3cc" font-family="DejaVu Sans, sans-serif" font-size="20">Кто тащил, кто фармил и кто взял топ-1 клуба</text>

  ${cards || '<text x="70" y="340" fill="#a2b3cc" font-family="DejaVu Sans, sans-serif" font-size="24">Привяжи Steam через /link steam, чтобы попасть в итоги недели.</text>'}

  <text x="70" y="556" fill="#dce6f7" font-family="DejaVu Sans Mono, monospace" font-size="17">${clipSvg(top3 || 'Лидерборд собирается после первых матчей', 72)}</text>
  <text x="1130" y="556" text-anchor="end" fill="#7385a1" font-family="DejaVu Sans Mono, monospace" font-size="15">/wrapped</text>
</svg>`;
}

export function buildPersonalWrappedMessage(
  w: PersonalWrapped,
  png: Buffer,
  publicBaseUrl = '',
): MessageCreateOptions {
  const file = new AttachmentBuilder(png, { name: 'gigawrapped.png' });
  const bullets = [
    `• **Архетип** — ${w.archetype.title}`,
    `• **Форма** — **${w.winrate.toFixed(1)}%** WR · KDA **${w.kda.toFixed(2)}** · ${w.matches} игр${w.bestStreak >= 2 ? ` · серия **${w.bestStreak}W**` : ''}`,
    ...(w.topHero ? [`• **Мейн** — **${w.topHero.name}** (${w.topHero.winrate.toFixed(0)}% WR за ${w.topHero.matches} игр)`] : []),
    ...(w.bestMatch ? [`• **Лучшая катка** — ${w.bestMatch.heroName} **${w.bestMatch.kills}/${w.bestMatch.deaths}/${w.bestMatch.assists}**`] : []),
    ...(w.bestMate ? [`• **Главный дуэт** — ${w.bestMate.name} (**${w.bestMate.winrate.toFixed(0)}%** за ${w.bestMate.matches} игр)`] : []),
  ];
  const embed = new EmbedBuilder()
    .setColor(Number.parseInt(w.archetype.accent.replace('#', ''), 16) || 0xc8ff2e)
    .setAuthor({ name: `GigaWrapped · ${w.rankLabel}` })
    .setTitle(`Итоги игрока ${w.name}`)
    .setDescription(bullets.join('\n'))
    .setImage('attachment://gigawrapped.png')
    .setFooter({ text: w.periodLabel });

  const base = publicBaseUrl.trim().replace(/\/+$/u, '');
  const components = /^https?:\/\//iu.test(base)
    ? [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Смотреть слайды ↗').setURL(`${base}/wrapped/${w.accountId}`),
          new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Полный профиль').setURL(`${base}/deadlock/player/${w.accountId}`),
        ),
      ]
    : [];

  return { embeds: [embed], files: [file], ...(components.length ? { components } : {}) };
}

export function buildClubWrappedMessage(
  report: DeadlockClubReport,
  png: Buffer,
  options: { publicBaseUrl?: string | null; mentionRoleId?: string | null } = {},
): MessageCreateOptions {
  const file = new AttachmentBuilder(png, { name: 'gigawrapped-week.png' });
  const lines = report.awards
    .slice(0, 5)
    .map((a) => `• **${a.title}** — ${a.winner} (**${a.stat}**)`);
  if (report.duos[0]) {
    const d = report.duos[0];
    lines.push(`• **Лучший дуэт** — ${d.nameA} + ${d.nameB} (**${d.winrate.toFixed(0)}%** за ${d.matches} игр)`);
  }
  const embed = new EmbedBuilder()
    .setColor(0xc8ff2e)
    .setAuthor({ name: `GigaWrapped · ${report.periodLabel}` })
    .setTitle('Главные итоги недели на сервере')
    .setDescription(
      lines.length > 0
        ? `${lines.join('\n')}\n\nСвои личные слайды: \`/wrapped me\``
        : 'Пока нет привязанных аккаунтов Steam. Привяжи через `/link steam`, чтобы попасть в следующий выпуск.',
    )
    .setImage('attachment://gigawrapped-week.png')
    .setFooter({ text: `Участников в сводке: ${report.memberCount}` });

  const base = (options.publicBaseUrl ?? '').trim().replace(/\/+$/u, '');
  const components = /^https?:\/\//iu.test(base)
    ? [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Открыть слайды ↗').setURL(`${base}/wrapped`),
          new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Клуб сервера').setURL(`${base}/deadlock/club`),
        ),
      ]
    : [];

  const mention: Pick<MessageCreateOptions, 'content' | 'allowedMentions'> = options.mentionRoleId
    ? { content: `<@&${options.mentionRoleId}>`, allowedMentions: { roles: [options.mentionRoleId] } }
    : { allowedMentions: { parse: [] } };

  return { ...mention, embeds: [embed], files: [file], ...(components.length ? { components } : {}) };
}

const WRAPPED_STYLE = `
:root { --bg:#03060f; --ink:#f3f6fc; --muted:#97a8c2; --line:rgba(255,255,255,0.1); --display:'Unbounded',system-ui,sans-serif; --body:'Inter',system-ui,sans-serif; --mono:'JetBrains Mono',monospace; }
*{box-sizing:border-box} [hidden]{display:none!important}
body{margin:0;min-height:100vh;background:var(--bg);color:var(--ink);font-family:var(--body);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1.2rem;overflow-x:hidden}
.top{width:100%;max-width:520px;display:flex;align-items:center;justify-content:space-between;gap:.6rem;margin-bottom:.9rem}
.pill{padding:.32rem .72rem;border-radius:999px;border:1px solid var(--line);color:var(--muted);text-decoration:none;font-family:var(--mono);font-size:.62rem;transition:all .15s}
.pill:hover{color:var(--ink);border-color:rgba(255,255,255,.28)}
.deck{position:relative;width:100%;max-width:520px;min-height:610px;border-radius:30px;border:1px solid var(--line);background:radial-gradient(circle at 82% 14%,var(--glow,rgba(200,255,46,.22)),transparent 56%),linear-gradient(160deg,#0b1328,#050914);box-shadow:0 34px 90px rgba(0,0,0,.68);padding:1.2rem 1.55rem 1.4rem;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
.bars{display:grid;grid-auto-flow:column;gap:6px}
.bar{height:3px;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden;cursor:pointer}
.bar i{display:block;height:100%;width:0;background:var(--ac,#c8ff2e);transition:width .25s ease}
.bar.done i,.bar.on i{width:100%}
.slide{flex:1;display:flex;flex-direction:column;justify-content:center;padding:1.5rem 0;animation:fadeUp .28s ease}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.kicker{font-family:var(--mono);font-size:.64rem;letter-spacing:.14em;text-transform:uppercase;color:var(--ac,#c8ff2e)}
.h-big{margin:.55rem 0 0;font-family:var(--display);font-size:clamp(1.6rem,5.4vw,2.35rem);line-height:1.08;letter-spacing:-.03em}
.num{margin:.45rem 0 0;font-family:var(--display);font-size:clamp(3.1rem,11vw,4.5rem);line-height:1;color:var(--ac,#c8ff2e);letter-spacing:-.04em}
.sub{margin:.7rem 0 0;color:var(--muted);font-size:.92rem;line-height:1.5}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:.68rem;margin-top:1.3rem}
.tile{padding:.9rem 1rem;border-radius:16px;border:1px solid var(--line);background:rgba(255,255,255,.04)}
.tile b{display:block;font-family:var(--display);font-size:1.18rem}
.tile span{display:block;margin-top:.2rem;font-family:var(--mono);font-size:.58rem;color:var(--muted);text-transform:uppercase}
.list{display:grid;gap:.52rem;margin-top:1.1rem}
.row{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.72rem .9rem;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.04);font-size:.82rem}
.row b{font-family:var(--mono);color:var(--ac,#c8ff2e)}
.hero-pic{width:92px;height:92px;border-radius:22px;object-fit:cover;border:1px solid rgba(255,255,255,.2);margin-bottom:.9rem;background:#080f20}
.dots{display:flex;gap:6px;flex-wrap:wrap;margin-top:1.1rem}
.dots i{width:22px;height:8px;border-radius:999px;display:block}
.cta-col{display:grid;gap:.55rem;margin-top:1.25rem}
.btn{display:inline-flex;align-items:center;justify-content:center;padding:.76rem 1.1rem;border-radius:13px;font-family:var(--display);font-size:.7rem;font-weight:600;text-decoration:none;cursor:pointer;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--ink)}
.btn.pri{background:var(--ac,#c8ff2e);color:#040812;border-color:transparent}
.nav{display:flex;align-items:center;justify-content:space-between;gap:.6rem}
.nav button{padding:.48rem .92rem;border-radius:11px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:var(--ink);font-family:var(--mono);font-size:.66rem;cursor:pointer}
.nav span{font-family:var(--mono);font-size:.6rem;color:var(--muted)}
.search{width:100%;max-width:520px;display:flex;gap:.5rem;margin-top:1rem}
.search input{flex:1;padding:.68rem .95rem;border-radius:12px;border:1px solid var(--line);background:rgba(9,14,26,.85);color:var(--ink);font-family:var(--body);font-size:.86rem}
.search button{padding:.68rem 1.05rem;border-radius:12px;border:0;background:#c8ff2e;color:#040812;font-family:var(--display);font-size:.66rem;font-weight:700;cursor:pointer}
.err{width:100%;max-width:520px;margin-top:.6rem;color:#ff8f98;font-family:var(--mono);font-size:.66rem;text-align:center}
.poster{width:100%;border-radius:14px;border:1px solid var(--line);margin-top:.9rem;display:block}
.foot{margin-top:1rem;font-family:var(--mono);font-size:.56rem;color:#62738e}
`;

export const WRAPPED_CLIENT_SCRIPT = String.raw`(function () {
  var deck = document.getElementById('wDeck');
  if (!deck) return;
  var slides = Array.prototype.slice.call(deck.querySelectorAll('[data-slide]'));
  var bars = Array.prototype.slice.call(deck.querySelectorAll('[data-bar]'));
  var prev = document.getElementById('wPrev');
  var next = document.getElementById('wNext');
  var counter = document.getElementById('wCount');
  var idx = 0;
  function show(n) {
    if (!slides.length) return;
    idx = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (s, i) { s.hidden = i !== idx; });
    bars.forEach(function (b, i) { b.className = 'bar' + (i < idx ? ' done' : i === idx ? ' on' : ''); });
    var ac = slides[idx].getAttribute('data-ac') || '#c8ff2e';
    var gl = slides[idx].getAttribute('data-glow') || 'rgba(200,255,46,0.22)';
    deck.style.setProperty('--ac', ac);
    deck.style.setProperty('--glow', gl);
    if (counter) counter.textContent = (idx + 1) + ' / ' + slides.length;
    if (prev) prev.disabled = idx === 0;
    if (next) next.textContent = idx === slides.length - 1 ? 'Сначала ↺' : 'Дальше →';
  }
  if (prev) prev.addEventListener('click', function () { show(idx - 1); });
  if (next) next.addEventListener('click', function () { show(idx === slides.length - 1 ? 0 : idx + 1); });
  bars.forEach(function (b, i) { b.addEventListener('click', function () { show(i); }); });
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); show(idx === slides.length - 1 ? 0 : idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
  });
  var sx = 0;
  deck.addEventListener('touchstart', function (e) { if (e.touches[0]) sx = e.touches[0].clientX; }, { passive: true });
  deck.addEventListener('touchend', function (e) {
    if (!e.changedTouches[0]) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (dx < -45) show(idx + 1);
    else if (dx > 45) show(idx - 1);
  });
  var copyBtn = document.getElementById('wCopy');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(window.location.href).then(function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = '✓ Ссылка скопирована';
        setTimeout(function () { copyBtn.textContent = old; }, 1400);
      }).catch(function () {});
    });
  }
  var form = document.getElementById('wSearchForm');
  var inp = document.getElementById('wSearchInput');
  if (form && inp) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = (inp.value || '').trim();
      if (q) window.location.href = '/wrapped/' + encodeURIComponent(q);
    });
  }
  show(0);
})();`;

function wrapDeckHtml(options: {
  title: string;
  desc: string;
  ogImage?: string | null;
  topRightHref: string;
  topRightLabel: string;
  slides: { accent: string; glow: string; body: string }[];
  showSearch?: boolean;
  error?: string | null;
}): string {
  const bars = options.slides.map((_, i) => `<div class="bar${i === 0 ? ' on' : ''}" data-bar="${i}"><i></i></div>`).join('');
  const slideEls = options.slides
    .map(
      (s, i) =>
        `<section class="slide" data-slide="${i}" data-ac="${s.accent}" data-glow="${s.glow}"${i === 0 ? '' : ' hidden'}>${s.body}</section>`,
    )
    .join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(options.title)}</title>
<meta name="description" content="${escape(options.desc)}">
<meta property="og:title" content="${escape(options.title)}">
<meta property="og:description" content="${escape(options.desc)}">
${options.ogImage ? `<meta property="og:image" content="${escape(options.ogImage)}"><meta name="twitter:card" content="summary_large_image">` : ''}
${FONT_LINKS}
<style>${WRAPPED_STYLE}</style>
</head>
<body>
<nav class="top">
  <a class="pill" href="/apps">← GigaSuite</a>
  <a class="pill" href="${escape(options.topRightHref)}">${escape(options.topRightLabel)}</a>
</nav>
<main class="deck" id="wDeck">
  <div class="bars">${bars}</div>
  ${slideEls}
  <div class="nav">
    <button type="button" id="wPrev">← Назад</button>
    <span id="wCount">1 / ${options.slides.length}</span>
    <button type="button" id="wNext">Дальше →</button>
  </div>
</main>
${options.showSearch ? `<form class="search" id="wSearchForm"><input id="wSearchInput" type="text" placeholder="Ник Steam или SteamID для своего Wrapped" maxlength="80"><button type="submit">Открыть</button></form>` : ''}
${options.error ? `<div class="err">${escape(options.error)}</div>` : ''}
<div class="foot">← / → или свайп · ${escape(SERVER_CREDIT)}</div>
<script>${WRAPPED_CLIENT_SCRIPT}</script>
</body>
</html>`;
}

export function renderPersonalWrappedPage(options: { wrapped: PersonalWrapped; publicBaseUrl?: string | null }): string {
  const w = options.wrapped;
  const base = (options.publicBaseUrl ?? '').trim().replace(/\/+$/u, '');
  const ogImage = /^https?:\/\//iu.test(base) ? `${base}/wrapped/${w.accountId}/card.png` : null;
  const dots = w.recentForm
    .map((f) => `<i style="background:${f === 'W' ? w.archetype.accent : '#ef5f6b'}" title="${f === 'W' ? 'Победа' : 'Поражение'}"></i>`)
    .join('');

  const slides = [
    {
      accent: w.archetype.accent,
      glow: w.archetype.accentSoft,
      body: `<span class="kicker">GigaWrapped · ${escape(w.rankLabel)}</span>
<h1 class="h-big">${escape(w.name)}</h1>
<p class="sub" style="font-size:1.15rem;color:var(--ink);font-weight:600;margin-top:1.2rem">${escape(w.archetype.title)}</p>
<p class="sub">${escape(w.archetype.subtitle)}</p>`,
    },
    {
      accent: '#c8ff2e',
      glow: 'rgba(200,255,46,0.22)',
      body: `<span class="kicker">Общая форма</span>
<div class="num">${w.winrate.toFixed(1)}%</div>
<p class="sub">${w.wins} побед · ${w.losses} поражений${w.recent7d ? ` · недавно ${w.recent7d.winrate.toFixed(0)}% (${w.recent7d.matches} игр)` : ''}</p>
<div class="grid2">
  <div class="tile"><b>${w.kda.toFixed(2)}</b><span>Средний KDA</span></div>
  <div class="tile"><b>${w.matches}</b><span>Матчей</span></div>
  <div class="tile"><b>${w.soulsPerMin}</b><span>Душ / мин</span></div>
  <div class="tile"><b>${w.hoursPlayed > 0 ? `${w.hoursPlayed} ч` : '—'}</b><span>В игре</span></div>
</div>`,
    },
    {
      accent: '#ffd257',
      glow: 'rgba(255,210,87,0.22)',
      body: w.topHero
        ? `<span class="kicker">Коронный герой</span>
${w.topHero.imageUrl ? `<img class="hero-pic" src="${escape(w.topHero.imageUrl)}" alt="${escape(w.topHero.name)}">` : ''}
<h2 class="h-big">${escape(w.topHero.name)}</h2>
<p class="sub">${w.topHero.matches} матчей · ${w.topHero.winrate.toFixed(1)}% винрейт · KDA ${w.topHero.kda.toFixed(2)}</p>
<div class="grid2">
  <div class="tile"><b>${w.topHero.mvpTotal}</b><span>MVP</span></div>
  <div class="tile"><b>${w.topHero.metaDelta !== null ? `${w.topHero.metaDelta >= 0 ? '+' : ''}${w.topHero.metaDelta.toFixed(1)}%` : '—'}</b><span>К мете</span></div>
</div>`
        : `<span class="kicker">Коронный герой</span><h2 class="h-big">Ещё выбираешь мейна</h2><p class="sub">Сыграй пару матчей, чтобы появился фаворит.</p>`,
    },
    {
      accent: '#ff6b78',
      glow: 'rgba(255,107,120,0.22)',
      body: `<span class="kicker">Серии и главная катка</span>
<div class="num">${w.bestStreak}W</div>
<p class="sub">Лучшая серия побед в последних играх${w.worstStreak >= 3 ? ` (и да, про ${w.worstStreak} луза подряд мы почти забыли)` : ''}.</p>
<div class="list">
  ${w.bestMatch ? `<div class="row"><span>★ Лучшая: ${escape(w.bestMatch.heroName)}</span><b>${w.bestMatch.kills}/${w.bestMatch.deaths}/${w.bestMatch.assists}</b></div>` : ''}
  ${w.roughMatch ? `<div class="row"><span>☠ Больная: ${escape(w.roughMatch.heroName)}</span><b style="color:#ff8f98">${w.roughMatch.kills}/${w.roughMatch.deaths}/${w.roughMatch.assists}</b></div>` : ''}
</div>
${dots ? `<div class="dots">${dots}</div>` : ''}`,
    },
    {
      accent: '#5eb2ff',
      glow: 'rgba(94,178,255,0.22)',
      body: `<span class="kicker">Люди вокруг</span>
<h2 class="h-big">${escape(w.bestMate ? w.bestMate.name : 'Соло-воин')}</h2>
<p class="sub">${w.bestMate ? `Твой самый частый напарник: ${w.bestMate.matches} игр вместе, ${w.bestMate.winrate.toFixed(0)}% побед.` : 'Почти все последние катки сыграны в одиночку.'}</p>
${w.nemesis ? `<div class="list"><div class="row"><span>⚡ Неудобный враг: ${escape(w.nemesis.name)}</span><b style="color:#ff8f98">${w.nemesis.winrate.toFixed(0)}% WR</b></div></div>` : ''}`,
    },
    {
      accent: w.archetype.accent,
      glow: w.archetype.accentSoft,
      body: `<span class="kicker">Готовая карточка</span>
<h2 class="h-big">Сохрани и кинь в чат</h2>
<img class="poster" src="/wrapped/${w.accountId}/card.png" alt="Постер ${escape(w.name)}">
<div class="cta-col">
  <a class="btn pri" href="/wrapped/${w.accountId}/card.png" download="gigawrapped-${w.accountId}.png">⬇ Скачать PNG-постер</a>
  <button type="button" class="btn" id="wCopy">Скопировать ссылку</button>
  <a class="btn" href="/deadlock/player/${w.accountId}">Полный профиль →</a>
</div>`,
    },
  ];

  return wrapDeckHtml({
    title: `${w.name} — GigaWrapped`,
    desc: `${w.archetype.title} · ${w.winrate.toFixed(1)}% WR · KDA ${w.kda.toFixed(2)}`,
    ogImage,
    topRightHref: '/wrapped',
    topRightLabel: 'Итоги клуба',
    slides,
    showSearch: true,
  });
}

export function renderClubWrappedPage(options: {
  report: DeadlockClubReport;
  publicBaseUrl?: string | null;
  error?: string | null;
}): string {
  const r = options.report;
  const base = (options.publicBaseUrl ?? '').trim().replace(/\/+$/u, '');
  const ogImage = /^https?:\/\//iu.test(base) ? `${base}/wrapped/club.png` : null;
  const awardsHtml = r.awards
    .slice(0, 6)
    .map((a) => `<div class="row"><span>${escape(a.title)} · <b>${escape(a.winner)}</b></span><b>${escape(a.stat)}</b></div>`)
    .join('');
  const topHtml = r.members
    .slice(0, 5)
    .map(
      (m, i) =>
        `<a class="row" href="/wrapped/${m.accountId}" style="color:inherit;text-decoration:none"><span>#${i + 1} ${escape(m.steamName)}</span><b>${m.winrateAll.toFixed(1)}% · ${m.kda.toFixed(2)}</b></a>`,
    )
    .join('');
  const duo = r.duos[0] ?? null;

  const slides = [
    {
      accent: '#c8ff2e',
      glow: 'rgba(200,255,46,0.24)',
      body: `<span class="kicker">GigaWrapped · ${escape(r.periodLabel)}</span>
<h1 class="h-big">Главные итоги сервера</h1>
<p class="sub">${r.memberCount > 0 ? `Собрали статистику ${r.memberCount} игроков клуба. Листай слайды или введи свой ник ниже.` : 'Пока нет привязанных аккаунтов Steam — введи любой ник ниже или привяжи `/link steam`.'}</p>
<div class="grid2">
  <div class="tile"><b>${r.memberCount}</b><span>Игроков</span></div>
  <div class="tile"><b>${r.awards.length}</b><span>Номинаций</span></div>
</div>`,
    },
    {
      accent: '#ffd257',
      glow: 'rgba(255,210,87,0.22)',
      body: `<span class="kicker">Номинации</span>
<h2 class="h-big">Кто запомнился</h2>
<div class="list">${awardsHtml || '<div class="row"><span>Ждём первых матчей клуба</span><b>—</b></div>'}</div>`,
    },
    {
      accent: '#5eb2ff',
      glow: 'rgba(94,178,255,0.22)',
      body: `<span class="kicker">Топ-5 клуба</span>
<h2 class="h-big">На вершине</h2>
<div class="list">${topHtml || '<div class="row"><span>Пока пусто</span><b>—</b></div>'}</div>
${duo ? `<p class="sub">Лучший дуэт: <b style="color:var(--ink)">${escape(duo.nameA)} + ${escape(duo.nameB)}</b> (${duo.winrate.toFixed(0)}% WR за ${duo.matches} игр).</p>` : ''}`,
    },
    {
      accent: '#b794ff',
      glow: 'rgba(183,148,255,0.24)',
      body: `<span class="kicker">Постер недели</span>
<h2 class="h-big">Поделись с командой</h2>
<img class="poster" src="/wrapped/club.png" alt="GigaWrapped недели">
<div class="cta-col">
  <a class="btn pri" href="/wrapped/club.png" download="gigawrapped-week.png">⬇ Скачать PNG</a>
  <a class="btn" href="/deadlock/club">Полная таблица клуба →</a>
</div>`,
    },
  ];

  return wrapDeckHtml({
    title: 'GigaWrapped — Итоги сервера',
    desc: `Главные номинации и топ игроков клуба (${r.memberCount})`,
    ogImage,
    topRightHref: '/deadlock/club',
    topRightLabel: 'Клуб',
    slides,
    showSearch: true,
    error: options.error ?? null,
  });
}

export function registerWrappedRoutes(
  server: FastifyInstance,
  options: {
    db: Database;
    cache: Cache;
    guildId: string;
    service: DeadlockStatsService;
    publicBaseUrl?: string;
  },
): void {
  const { db, cache, guildId, service, publicBaseUrl } = options;

  server.get('/wrapped', async (_request, reply) => {
    const report = await loadServerClubReport({ db, guildId, service, cache });
    return reply
      .header('cache-control', 'private, max-age=120')
      .type('text/html; charset=utf-8')
      .send(renderClubWrappedPage({ report, publicBaseUrl: publicBaseUrl ?? null }));
  });

  server.get('/wrapped/club.png', async (_request, reply) => {
    const report = await loadServerClubReport({ db, guildId, service, cache });
    const png = renderSvgToPng(renderClubWrappedSvg(report), 1200);
    return reply.header('cache-control', 'private, max-age=300').type('image/png').send(png);
  });

  server.get<{ Params: { query: string } }>('/wrapped/:query/card.png', async (request, reply) => {
    const accountId = await service.resolveAccountQuery(request.params.query).catch(() => null);
    if (accountId === null) return reply.code(404).send({ error: 'Игрок не найден.' });
    const res = await service.getPlayerCard(accountId).catch(() => null);
    if (!res) return reply.code(502).send({ error: 'Не удалось загрузить профиль.' });
    const png = renderSvgToPng(renderPersonalWrappedSvg(buildPersonalWrapped(res.card)), 1200);
    return reply.header('cache-control', 'public, max-age=300').type('image/png').send(png);
  });

  server.get<{ Params: { query: string } }>('/wrapped/:query', async (request, reply) => {
    const accountId = await service.resolveAccountQuery(request.params.query).catch(() => null);
    if (accountId === null) {
      const report = await loadServerClubReport({ db, guildId, service, cache });
      return reply
        .code(404)
        .type('text/html; charset=utf-8')
        .send(renderClubWrappedPage({ report, publicBaseUrl: publicBaseUrl ?? null, error: 'Игрок не найден — проверь ник или SteamID.' }));
    }
    const res = await service.getPlayerCard(accountId).catch(() => null);
    if (!res) {
      const report = await loadServerClubReport({ db, guildId, service, cache });
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(renderClubWrappedPage({ report, publicBaseUrl: publicBaseUrl ?? null, error: 'deadlock-api временно не ответил — попробуй через минуту.' }));
    }
    return reply
      .header('cache-control', 'public, max-age=180')
      .type('text/html; charset=utf-8')
      .send(renderPersonalWrappedPage({ wrapped: buildPersonalWrapped(res.card), publicBaseUrl: publicBaseUrl ?? null }));
  });
}
