import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, type MessageCreateOptions } from 'discord.js';
import type { FastifyInstance } from 'fastify';
import type { Database } from '../../core/db/client.js';
import { SERVER_CREDIT } from './art.js';
import { renderSvgToPng } from './deadlock-card-png.js';
import type { SwrCacheLike } from './deadlock-stats.js';
import { renderGenshinCharCardSvg } from './genshin-char-card.js';
import {
  BENCHMARK_SUPPORT_CATALOG,
  DPS_ASSUMPTIONS_NOTE,
  F2P_SUPPORT_CATALOG,
  computeSubstatPriorities,
  evaluateAccountDps,
  evaluateCharacterDps,
  type CharacterDpsEvaluation,
  type DpsCalcBreakdown,
  type DpsRankingMode,
} from './genshin-dps.js';
import {
  loadMergedEnkaRoster,
  recordAndLoadBuildHistory,
  type BuildHistoryPoint,
  type RosterEntrySource,
} from './genshin-good.js';
import { renderGenshinShell } from './genshin-pages.js';
import {
  createGenshinStatsService,
  loadGenshinClubCards,
  parseGenshinUid,
  regionFromUid,
  type GenshinArtifact,
  type GenshinBuildGrade,
  type GenshinCharacterCard,
  type GenshinPlayerCard,
  type GenshinStatsService,
} from './genshin-stats.js';
import { escape } from './render.js';

const PROMO_PRIMARY_URL = 'https://api.ennead.cc/mihoyo/genshin/codes';
const PROMO_FALLBACK_URL = 'https://hoyo-codes.seria.moe/codes?game=genshin';
const PROMO_REDEEM_BASE = 'https://genshin.hoyoverse.com/en/gift?code=';
const PROMO_CODE_RE = /^[A-Z0-9]{6,24}$/;
const PROMO_TIMEOUT_MS = 8_000;
const PROMO_TTL_MS = 10 * 60_000;
const PROMO_UA = 'dis-bot/1.0 (Discord bot; Genshin promo fetcher)';
const SNOWFLAKE_RE = /^\d{5,25}$/;

const RUNS_PER_DAY = 9; // 180 смолы / 20 смолы за заход
const RUNS_PER_WEEK = RUNS_PER_DAY * 7;
const SLOT_DROPS_PER_RUN = 1.065 * 0.5 * 0.2;
const DISPLAY_MAX_DAYS = 180;

export interface GenshinPromoCode {
  code: string;
  rewards: string;
  redeemUrl: string;
}

export interface AkashaBuildEntry {
  rank: number;
  uid: string;
  owner: string;
  avatarId: number;
  name: string;
  element: GenshinCharacterCard['element'];
  iconUrl: string | null;
  rarity: 4 | 5;
  level: number;
  cons: number;
  weaponName: string;
  weaponRefinement: number | null;
  hasSignature: boolean;
  setsLabel: string;
  scaling: GenshinCharacterCard['scaling'];
  scalingLabel: string;
  hp: number;
  atk: number;
  def: number;
  em: number;
  er: number;
  erBracket: number;
  recommendedEr: number;
  erDeficit: number;
  critRate: number;
  critDmg: number;
  dmgBonus: number;
  totalCv: number;
  totalCvFull: number;
  exactRollCv: boolean;
  avgRvPct: number;
  buildScore: number;
  buildGrade: GenshinBuildGrade;
  dmgIndex: number;
  fairC0Dps: number;
  accountAbsDps: number;
  benchmarkAbsDps: number;
  accountTeamLabel: string;
  benchmarkTeamLabel: string;
  fairTeamLabel?: string;
  reactionLabel: string;
  formulaLabel: string;
  topPct: number;
}

export interface AkashaHeroGroup {
  avatarId: number;
  name: string;
  element: GenshinCharacterCard['element'];
  iconUrl: string | null;
  rarity: 4 | 5;
  formulaLabel: string;
  entries: AkashaBuildEntry[];
  leader: AkashaBuildEntry;
}

export interface ResinSlotAnalysis {
  slotKey: string;
  slotLabel: string;
  slotShort: string;
  equipped: boolean;
  mainLabel: string;
  mainText: string;
  rarity: number;
  level: number;
  cv: number;
  rvPct: number;
  grade: GenshinBuildGrade | '—';
  mainWeight: number;
  upgradePctPerRun: number;
  upgradePctPerWeek: number;
  expectedRuns: number;
  expectedDays: number;
  daysLabel: string;
  elixirCost: 2 | 3 | 4 | null;
}

export interface ElixirCandidate {
  slotKey: string;
  slotLabel: string;
  slotShort: string;
  cost: 2 | 3 | 4;
  currentCv: number;
  currentGrade: GenshinBuildGrade | '—';
  craftUpgradePct: number;
  savedDays: number;
  savedDaysPerElixir: number;
  reason: string;
}

export interface ResinElixirReport {
  avatarId: number;
  name: string;
  element: GenshinCharacterCard['element'];
  scalingLabel: string;
  totalCv: number;
  avgRvPct: number;
  slots: ResinSlotAnalysis[];
  easiestFarmSlot: ResinSlotAnalysis;
  elixirRanking: ElixirCandidate[];
  bestElixir: ElixirCandidate;
}

export type GenshinServerRegion = 'eu' | 'na' | 'asia';
export type TalentBookRotation = 1 | 2 | 3;

export interface TalentBookMeta {
  book: string;
  region: string;
  days: TalentBookRotation;
}

export interface TodayShowcaseCharacter {
  avatarId: number;
  name: string;
  elementColor: string;
  iconUrl: string | null;
  level: number;
  talentsText: string;
  book: string;
  region: string;
  daysLabel: string;
}

export interface TodayFarmReport {
  server: GenshinServerRegion;
  serverLabel: string;
  dateIso: string;
  weekdayIndex: number;
  weekdayLabel: string;
  rotation: TalentBookRotation | 'all';
  rotationLabel: string;
  isSunday: boolean;
  books: TalentBookMeta[];
  daysToAbyss: number;
  daysToTheater: number;
  uid: string | null;
  nickname: string | null;
  showcaseFarmable: TodayShowcaseCharacter[];
  showcaseOther: TodayShowcaseCharacter[];
}

const EXTRAS_STYLE = `
[hidden] { display: none !important; }
.gx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 0.85rem; margin-top: 1rem; }
.gx-card {
  padding: 1rem 1.12rem; border-radius: 18px; border: 1px solid var(--line); background: var(--card);
  backdrop-filter: blur(16px); display: flex; flex-direction: column; gap: 0.62rem;
  transition: border-color 0.18s, transform 0.18s;
}
.gx-card:hover { border-color: var(--cel, var(--gold)); transform: translateY(-2px); }
.gx-code {
  font-family: var(--mono); font-size: 1.06rem; font-weight: 700; letter-spacing: 0.08em; color: var(--gold);
}
.gx-muted { font-size: 0.82rem; color: var(--muted); }
.gx-actions { display: flex; gap: 0.45rem; flex-wrap: wrap; margin-top: auto; padding-top: 0.25rem; }
.gx-hero-head { display: flex; align-items: center; gap: 0.78rem; }
.gx-av {
  width: 52px; height: 52px; border-radius: 14px; overflow: hidden; flex-shrink: 0;
  border: 1.5px solid var(--cel, var(--gold)); background: rgba(255, 255, 255, 0.05);
}
.gx-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
.gx-hero-meta { min-width: 0; flex: 1; }
.gx-hero-meta b { display: block; font-family: var(--display); font-size: 0.92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gx-hero-meta span { display: block; font-family: var(--mono); font-size: 0.58rem; color: var(--faint); margin-top: 0.12rem; }
.gx-stat-line {
  display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem;
  font-family: var(--mono); font-size: 0.7rem; padding-top: 0.45rem; border-top: 1px solid var(--line);
}
.gx-banner {
  margin-top: 1rem; padding: 1rem 1.25rem; border-radius: 18px;
  border: 1px solid rgba(245, 196, 81, 0.5);
  background: linear-gradient(120deg, rgba(245, 196, 81, 0.16), rgba(8, 13, 25, 0.88));
  display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
}
.gx-banner strong { font-family: var(--display); font-size: 0.98rem; color: var(--gold); }
.gx-bar-track {
  width: 100%; min-width: 96px; height: 7px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.08); overflow: hidden;
}
.gx-bar-track i { display: block; height: 100%; border-radius: 999px; background: var(--cel, var(--gold)); }
.gx-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; margin-top: 0.95rem; }
.gx-input {
  min-width: 240px; max-width: 380px; width: 100%; padding: 0.62rem 1rem; border-radius: 999px;
  border: 1px solid var(--line-hi); background: var(--card); color: var(--ink); font: inherit; font-size: 0.86rem;
}
.gx-input:focus { outline: none; border-color: var(--gold); }
.gx-tag {
  display: inline-flex; align-items: center; padding: 0.16rem 0.52rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.08em;
  border: 1px solid var(--line-hi); background: rgba(255, 255, 255, 0.04); color: var(--muted);
}
.gx-tag.gold { border-color: rgba(245, 196, 81, 0.55); color: var(--gold); background: rgba(245, 196, 81, 0.12); }
.gx-tabs { display: flex; gap: 0.48rem; flex-wrap: wrap; margin-top: 1rem; }
.gx-note { margin: 0.5rem 0 0; font-family: var(--mono); font-size: 0.62rem; color: var(--faint); }
`;

export const GENSHIN_EXTRAS_CLIENT_SCRIPT = String.raw`(function () {
  if (navigator.clipboard) {
    document.querySelectorAll('[data-copy-code]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var code = btn.getAttribute('data-copy-code') || '';
        navigator.clipboard.writeText(code).then(function () {
          var prev = btn.textContent;
          btn.textContent = 'Скопировано ✓';
          setTimeout(function () { btn.textContent = prev; }, 1600);
        });
      });
    });
  }

  var filterInput = document.querySelector('[data-akasha-filter]');
  if (filterInput) {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-akasha-item]'));
    var empty = document.getElementById('gxAkashaEmpty');
    filterInput.addEventListener('input', function () {
      var q = String(filterInput.value || '').trim().toLowerCase();
      var visible = 0;
      items.forEach(function (item) {
        var name = String(item.getAttribute('data-name') || '').toLowerCase();
        var show = !q || name.indexOf(q) !== -1;
        item.hidden = !show;
        if (show) visible += 1;
      });
      if (empty) empty.hidden = visible > 0;
    });
  }

  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-opt-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-opt-panel]'));
  if (tabs.length && panels.length) {
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var id = tab.getAttribute('data-opt-tab');
        tabs.forEach(function (t) {
          var on = t.getAttribute('data-opt-tab') === id;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach(function (p) {
          p.hidden = p.getAttribute('data-opt-panel') !== id;
        });
      });
    });
  }

  function fmtNum(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  var akBody = document.getElementById('gxAkHeroBody');
  var akBtns = Array.prototype.slice.call(document.querySelectorAll('[data-akmode]'));
  var akSigBtns = Array.prototype.slice.call(document.querySelectorAll('[data-aksig]'));
  var akErBtns = Array.prototype.slice.call(document.querySelectorAll('[data-aker]'));
  var akTh = document.getElementById('gxAkDpsTh');
  var akEmpty = document.getElementById('gxAkEmpty');
  if (akBody && akBtns.length) {
    var akRows = Array.prototype.slice.call(akBody.querySelectorAll('tr'));
    var curAkMode = 'fair', curAkSig = 'all', curAkEr = 0;
    function renderAkRows() {
      akBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-akmode') === curAkMode); });
      akSigBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-aksig') === curAkSig); });
      akErBtns.forEach(function (b) { b.classList.toggle('active', parseFloat(b.getAttribute('data-aker') || '0') === curAkEr); });
      if (akTh) akTh.textContent = curAkMode === 'account' ? 'F2P → прем' : curAkMode === 'benchmark' ? 'Прем-эталон + C' : 'Честный C0 · F2P';
      var attr = curAkMode === 'account' ? 'data-abs' : curAkMode === 'benchmark' ? 'data-bench' : 'data-fair';
      var tAttr = curAkMode === 'account' ? 'data-ateam' : curAkMode === 'benchmark' ? 'data-bteam' : 'data-fteam';
      var visible = akRows.filter(function (tr) {
        var sig = tr.getAttribute('data-sig') === '1';
        var er = parseFloat(tr.getAttribute('data-er') || '100');
        if (curAkSig === 'sig' && !sig) return false;
        if (curAkSig === 'nosig' && sig) return false;
        if (curAkEr > 0 && er < curAkEr) return false;
        return true;
      });
      visible.sort(function (a, b) {
        return (parseFloat(b.getAttribute(attr) || '0') - parseFloat(a.getAttribute(attr) || '0')) || (parseFloat(b.getAttribute('data-cv') || '0') - parseFloat(a.getAttribute('data-cv') || '0'));
      });
      var shown = new Set(visible);
      akRows.forEach(function (tr) { tr.hidden = !shown.has(tr); });
      var n = visible.length;
      visible.forEach(function (tr, i) {
        var rEl = tr.querySelector('[data-ak-rank]');
        var dEl = tr.querySelector('[data-ak-dps]');
        var tEl = tr.querySelector('[data-ak-team]');
        if (rEl) rEl.textContent = '#' + (i + 1) + ' · топ ' + Math.max(1, Math.round(((i + 1) / Math.max(1, n)) * 100)) + '%';
        if (dEl) dEl.textContent = fmtNum(parseFloat(tr.getAttribute(attr) || '0')) + '/с';
        if (tEl) tEl.textContent = tr.getAttribute(tAttr) || '';
        akBody.appendChild(tr);
      });
      if (akEmpty) akEmpty.hidden = n > 0;
    }
    akBtns.forEach(function (b) { b.addEventListener('click', function () { curAkMode = b.getAttribute('data-akmode') || 'fair'; renderAkRows(); }); });
    akSigBtns.forEach(function (b) { b.addEventListener('click', function () { curAkSig = b.getAttribute('data-aksig') || 'all'; renderAkRows(); }); });
    akErBtns.forEach(function (b) { b.addEventListener('click', function () { curAkEr = parseFloat(b.getAttribute('data-aker') || '0') || 0; renderAkRows(); }); });
  }

  var dpsBtns = Array.prototype.slice.call(document.querySelectorAll('[data-dpsmode]'));
  var dpsPanels = Array.prototype.slice.call(document.querySelectorAll('[data-dpspanel]'));
  if (dpsBtns.length && dpsPanels.length) {
    dpsBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-dpsmode') || 'account';
        dpsBtns.forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-dpsmode') === m); });
        dpsPanels.forEach(function (p) { p.hidden = p.getAttribute('data-dpspanel') !== m; });
      });
    });
  }
})();`;

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function fmtInt(v: number): string {
  return Math.round(v).toLocaleString('en-US').replaceAll(',', ' ');
}

function clip(text: string, max: number): string {
  const s = text.replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1))}…`;
}

function hexColor(hex: string | undefined): number {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 0xf5c451;
  return Number.parseInt(hex.slice(1), 16);
}

function gradeColor(g: GenshinBuildGrade | '—'): string {
  if (g === 'SSS') return '#ffdc5e';
  if (g === 'SS') return '#ff9f43';
  if (g === 'S') return '#c8ff2e';
  if (g === 'A') return '#5eead4';
  if (g === 'B') return '#60a5fa';
  if (g === 'C') return '#cbd5e1';
  if (g === 'D') return '#ef6c66';
  return 'rgba(244, 240, 232, 0.45)';
}

function normalizeHttpBase(raw: string | null | undefined): string | null {
  const cleaned = (raw ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(cleaned) ? cleaned : null;
}

/* ── #2 Auto-Promo Codes ─────────────────────────────────────────────────────────────── */

interface RawPromoEntry {
  code?: unknown;
  rewards?: unknown;
}

function formatRewards(raw: unknown): string {
  if (Array.isArray(raw)) {
    const parts = raw.filter((x): x is string => typeof x === 'string').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
  } else if (typeof raw === 'string') {
    const clean = raw.replace(/\s+/g, ' ').trim();
    if (clean) return clean;
  }
  return 'Награды внутри игры';
}

function collectPromoEntries(entries: unknown): GenshinPromoCode[] {
  if (!Array.isArray(entries)) return [];
  const map = new Map<string, GenshinPromoCode>();
  for (const item of entries as RawPromoEntry[]) {
    if (!item || typeof item !== 'object' || typeof item.code !== 'string') continue;
    const code = sanitizePromoCode(item.code);
    if (!code || map.has(code)) continue;
    map.set(code, {
      code,
      rewards: formatRewards(item.rewards),
      redeemUrl: `${PROMO_REDEEM_BASE}${encodeURIComponent(code)}`,
    });
  }
  return [...map.values()];
}

export function sanitizePromoCode(raw: string): string | null {
  const clean = raw.trim().toUpperCase();
  return PROMO_CODE_RE.test(clean) ? clean : null;
}

export async function fetchActiveGenshinPromos(fetchImpl: typeof fetch = fetch): Promise<GenshinPromoCode[]> {
  const readJson = async (url: string): Promise<unknown> => {
    const res = await fetchImpl(url, {
      headers: { 'user-agent': PROMO_UA, accept: 'application/json' },
      signal: AbortSignal.timeout(PROMO_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return res.json();
  };

  try {
    const primary = (await readJson(PROMO_PRIMARY_URL)) as { data?: { active?: unknown }; active?: unknown } | null;
    const fromPrimary = collectPromoEntries(primary?.data?.active ?? primary?.active);
    if (fromPrimary.length > 0) return fromPrimary;
  } catch {
    // Переключаемся на резервный источник при таймауте или ошибке сети.
  }

  try {
    const fallback = (await readJson(PROMO_FALLBACK_URL)) as { codes?: unknown } | null;
    return collectPromoEntries(fallback?.codes);
  } catch {
    return [];
  }
}

export function buildGenshinPromosMessage(
  codes: readonly GenshinPromoCode[],
  options: { isNewAlert?: boolean; mentionRoleId?: string | null; publicBaseUrl?: string | null } = {},
): MessageCreateOptions {
  const base = normalizeHttpBase(options.publicBaseUrl);
  const embed = new EmbedBuilder()
    .setColor(0xf5c451)
    .setTitle(options.isNewAlert ? 'Новые промокоды Genshin Impact' : 'Активные промокоды Genshin Impact');

  if (base) embed.setURL(`${base}/genshin/promos`);

  if (codes.length === 0) {
    embed
      .setDescription('Сейчас активных промокодов не найдено. Проверь чуть позже — список обновляется автоматически.')
      .setFooter({ text: 'Genshin Impact · промокоды' });
    return { embeds: [embed] };
  }

  const lines = codes.slice(0, 12).map((c) => `• \`${c.code}\` — ${clip(c.rewards, 92)} · [Активировать ↗](${c.redeemUrl})`);
  if (codes.length > 12) lines.push(`…и ещё ${codes.length - 12} на сайте.`);
  embed.setDescription(lines.join('\n')).setFooter({ text: `Активных кодов: ${codes.length} · hoyoverse.com` });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    ...codes.slice(0, 5).map((c) =>
      new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(`Активировать ${c.code} ↗`).setURL(c.redeemUrl),
    ),
  );

  const roleId = options.mentionRoleId?.trim() ?? '';
  const content = options.isNewAlert && SNOWFLAKE_RE.test(roleId) ? `<@&${roleId}>` : undefined;
  return {
    ...(content ? { content } : {}),
    embeds: [embed],
    components: [row],
  };
}

export function renderGenshinPromosPage(codes: readonly GenshinPromoCode[], options: { updatedAt?: string } = {}): string {
  const cards = codes
    .map(
      (c) => `<article class="gx-card">
  <div class="gx-code">${escape(c.code)}</div>
  <div class="gx-muted">${escape(c.rewards)}</div>
  <div class="gx-actions">
    <a class="chip hi" href="${escape(c.redeemUrl)}" target="_blank" rel="noopener">Активировать ↗</a>
    <button type="button" class="chip" data-copy-code="${escape(c.code)}">Копировать</button>
  </div>
</article>`,
    )
    .join('');

  const body = `<p class="eyebrow">Genshin Impact · Камни Истока и награды</p>
<h1>Активные промокоды</h1>
<p class="gx-note">Активных кодов: ${codes.length}${options.updatedAt ? ` · проверено ${escape(options.updatedAt.slice(11, 16))} UTC` : ''} · активация в один клик на официальном сайте HoYoverse</p>
${
  codes.length > 0
    ? `<section class="gx-grid">${cards}</section>`
    : '<section class="panel"><div class="empty-box">Активных промокодов сейчас нет или внешний источник временно недоступен. Попробуй обновить страницу позже.</div></section>'
}`;

  return renderGenshinShell('Промокоды Genshin Impact', 'promos', body, {
    extraStyle: EXTRAS_STYLE,
    footerNote: 'Источники промокодов — ennead.cc / seria.moe · официальная активация hoyoverse.com',
    credit: SERVER_CREDIT,
    script: `<script>${GENSHIN_EXTRAS_CLIENT_SCRIPT}</script>`,
  });
}

/* ── #3 Mini-Akasha Server Leaderboard ───────────────────────────────────────────────── */

const FORMULA_LABELS: Record<GenshinCharacterCard['scaling'], string> = {
  atk: 'ATK × Крит × Урон% × Таланты × Реакции',
  hp: 'HP × Крит × Урон% × Таланты × Реакции',
  def: 'DEF × Крит × Урон% × Таланты × Реакции',
  em: '(2.1×МС + 0.45×ATK) × Крит × Урон% × Таланты × Реакции',
};

export function computeBuildDmgIndex(
  ch: Pick<GenshinCharacterCard, 'scaling' | 'stats' | 'talents' | 'element'>,
): { index: number; formulaLabel: string } {
  const hp = Math.max(0, ch.stats.hp);
  const atk = Math.max(0, ch.stats.atk);
  const def = Math.max(0, ch.stats.def);
  const em = Math.max(0, ch.stats.em);

  const base =
    ch.scaling === 'hp' ? hp : ch.scaling === 'def' ? def : ch.scaling === 'em' ? em * 2.1 + atk * 0.45 : atk;
  const critMult = 1 + Math.min(1, Math.max(0, ch.stats.critRate) / 100) * (Math.max(0, ch.stats.critDmg) / 100);
  const dmgMult = 1 + Math.max(0, ch.stats.dmgBonus) / 100;
  const topTwo = [...ch.talents].map((t) => t.total).sort((a, b) => b - a).slice(0, 2);
  const talentAvg = topTwo.length > 0 ? topTwo.reduce((sum, v) => sum + v, 0) / topTwo.length : 1;
  const talentMult = 0.72 + Math.min(13, Math.max(1, talentAvg)) * 0.045;
  const reactMult = 1 + Math.min(0.45, ((2.78 * em) / (em + 1400)) * (ch.scaling === 'em' ? 0.55 : 0.22));

  return {
    index: Math.round(base * critMult * dmgMult * talentMult * reactMult),
    formulaLabel: FORMULA_LABELS[ch.scaling],
  };
}

export function buildAkashaGroups(
  cards: readonly { uid: string; owner: string; card: GenshinPlayerCard }[],
): AkashaHeroGroup[] {
  const byAvatar = new Map<number, Map<string, AkashaBuildEntry>>();

  for (const row of cards) {
    for (const ch of row.card.characters) {
      const { index: dmgIndex, formulaLabel } = computeBuildDmgIndex(ch);
      const dpsEval = evaluateCharacterDps(ch, row.card.characters);
      const setsLabel = ch.sets.length > 0 ? ch.sets.map((s) => `${s.count}× ${s.name}`).join(' + ') : 'Без сета';
      const entry: AkashaBuildEntry = {
        rank: 1,
        uid: row.uid,
        owner: row.owner || row.card.nickname,
        avatarId: ch.avatarId,
        name: ch.name,
        element: ch.element,
        iconUrl: ch.iconUrl,
        rarity: ch.rarity,
        level: ch.level,
        cons: ch.constellationsUnlocked,
        weaponName: ch.weapon?.name ?? '—',
        weaponRefinement: ch.weapon ? ch.weapon.refinement : null,
        hasSignature: dpsEval.hasSignatureWeapon,
        setsLabel,
        scaling: ch.scaling,
        scalingLabel: ch.scalingLabel,
        hp: ch.stats.hp,
        atk: ch.stats.atk,
        def: ch.stats.def,
        em: ch.stats.em,
        er: ch.stats.er,
        erBracket: dpsEval.erBracket,
        recommendedEr: dpsEval.recommendedEr,
        erDeficit: dpsEval.erDeficit,
        critRate: ch.stats.critRate,
        critDmg: ch.stats.critDmg,
        dmgBonus: ch.stats.dmgBonus,
        totalCv: ch.totalCv,
        totalCvFull: ch.totalCvFull,
        exactRollCv: ch.exactRollCv,
        avgRvPct: ch.avgRvPct,
        buildScore: ch.buildScore,
        buildGrade: ch.buildGrade,
        dmgIndex,
        fairC0Dps: dpsEval.fairC0.dps,
        accountAbsDps: dpsEval.accountAbs.dps,
        benchmarkAbsDps: dpsEval.benchmarkAbs.dps,
        accountTeamLabel: dpsEval.accountAbs.teamLabel,
        benchmarkTeamLabel: dpsEval.benchmarkAbs.teamLabel,
        fairTeamLabel: dpsEval.fairC0.teamLabel,
        reactionLabel: dpsEval.reactionLabel,
        formulaLabel,
        topPct: 1,
      };
      let bucket = byAvatar.get(ch.avatarId);
      if (!bucket) {
        bucket = new Map<string, AkashaBuildEntry>();
        byAvatar.set(ch.avatarId, bucket);
      }
      const prev = bucket.get(row.uid);
      if (!prev || entry.fairC0Dps > prev.fairC0Dps) {
        bucket.set(row.uid, entry);
      }
    }
  }

  const groups: AkashaHeroGroup[] = [];
  for (const bucket of byAvatar.values()) {
    const entries = [...bucket.values()].sort(
      (a, b) => b.fairC0Dps - a.fairC0Dps || b.totalCv - a.totalCv || b.buildScore - a.buildScore,
    );
    const total = entries.length;
    entries.forEach((e, i) => {
      e.rank = i + 1;
      e.topPct = Math.max(1, Math.round(((i + 1) / total) * 100));
    });
    const leader = entries[0];
    if (!leader) continue;
    groups.push({
      avatarId: leader.avatarId,
      name: leader.name,
      element: leader.element,
      iconUrl: leader.iconUrl,
      rarity: leader.rarity,
      formulaLabel: leader.formulaLabel,
      entries,
      leader,
    });
  }

  groups.sort((a, b) => b.entries.length - a.entries.length || b.leader.dmgIndex - a.leader.dmgIndex || a.name.localeCompare(b.name, 'ru'));
  return groups;
}

export function buildAkashaDiscordEmbed(
  groups: readonly AkashaHeroGroup[],
  query?: string | null,
  publicBaseUrl?: string | null,
  mode: DpsRankingMode = 'fair',
): MessageCreateOptions {
  const pickDps = (e: AkashaBuildEntry): number =>
    mode === 'account' ? e.accountAbsDps : mode === 'benchmark' ? e.benchmarkAbsDps : e.fairC0Dps;
  const modeTitle = mode === 'account' ? 'Абсолютный DPS (своя пачка + C)' : mode === 'benchmark' ? 'Эталон + консты' : 'Честный C0 (Akasha)';
  const base = normalizeHttpBase(publicBaseUrl);
  const q = (query ?? '').trim().toLowerCase();

  if (groups.length === 0) {
    const embed = new EmbedBuilder()
      .setColor(0xf5c451)
      .setTitle('Мини-Akasha сервера')
      .setDescription('Пока нет сборок с подтверждённых UID. Привяжи Genshin через `/link` и открой стенд персонажей в игре.')
      .setFooter({ text: 'Оценочный индекс урона без баффов отряда' });
    return { embeds: [embed] };
  }

  if (q) {
    const hit =
      groups.find((g) => String(g.avatarId) === q || g.name.toLowerCase() === q) ??
      groups.find((g) => g.name.toLowerCase().includes(q));
    if (!hit) {
      const sample = groups.slice(0, 10).map((g) => g.name).join(', ');
      const embed = new EmbedBuilder()
        .setColor(0xef6c66)
        .setTitle('Персонаж не найден в Мини-Akasha')
        .setDescription(`По запросу **${clip(query ?? '', 40)}** билдов нет.\nДоступны: ${sample}${groups.length > 10 ? '…' : ''}`)
        .setFooter({ text: 'Оценочный индекс урона без баффов отряда' });
      return { embeds: [embed] };
    }

    const sorted = [...hit.entries].sort((a, b) => pickDps(b) - pickDps(a) || b.totalCv - a.totalCv);
    const lines = sorted.slice(0, 10).map(
      (e, i) =>
        `**#${i + 1}** **${e.owner}** (C${e.cons}) — **${fmtInt(pickDps(e))}/с** · **${e.totalCv.toFixed(1)}**/${e.totalCvFull.toFixed(0)} CV · ${e.critRate.toFixed(0)}/${e.critDmg.toFixed(0)} · ${e.hasSignature ? '★ ' : ''}${clip(e.weaponName, 18)}`,
    );
    const url = base ? `${base}/genshin/leaderboard/${hit.avatarId}` : null;
    const embed = new EmbedBuilder()
      .setColor(hexColor(hit.element.color))
      .setTitle(`Мини-Akasha · ${hit.name} · ${modeTitle}`)
      .setDescription(lines.join('\n'))
      .setFooter({ text: `${DPS_ASSUMPTIONS_NOTE} Билдов: ${hit.entries.length}` });
    if (url) embed.setURL(url);
    if (hit.iconUrl) embed.setThumbnail(hit.iconUrl);

    const components = url
      ? [new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Открыть таблицу ↗').setURL(url))]
      : [];
    return { embeds: [embed], ...(components.length > 0 ? { components } : {}) };
  }

  const lines = groups.slice(0, 12).map((g) => {
    const top = [...g.entries].sort((a, b) => pickDps(b) - pickDps(a) || b.totalCv - a.totalCv)[0] ?? g.leader;
    return `• **${g.name}** (${g.entries.length}) — #1 **${top.owner}** (C${top.cons}): **${fmtInt(pickDps(top))}/с** · ${top.totalCv.toFixed(1)} CV`;
  });
  const url = base ? `${base}/genshin/leaderboard` : null;
  const embed = new EmbedBuilder()
    .setColor(0xf5c451)
    .setTitle(`Мини-Akasha · ${modeTitle}`)
    .setDescription(lines.join('\n'))
    .setFooter({ text: `${DPS_ASSUMPTIONS_NOTE} Героев: ${groups.length}` });
  if (url) embed.setURL(url);
  const components = url
    ? [new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Все рейтинги ↗').setURL(url))]
    : [];
  return { embeds: [embed], ...(components.length > 0 ? { components } : {}) };
}

export function renderGenshinLeaderboardPage(
  groups: readonly AkashaHeroGroup[],
  options: { selectedAvatarId?: number | null } = {},
): string {
  const selectedId = options.selectedAvatarId ?? null;
  if (selectedId !== null) {
    const group = groups.find((g) => g.avatarId === selectedId);
    if (!group) {
      const body = `<p class="eyebrow">Genshin Impact · Мини-Akasha</p>
<h1>Персонаж не найден</h1>
<div class="gx-actions" style="margin-top:0.8rem"><a class="chip" href="/genshin/leaderboard">← Все персонажи</a></div>
<section class="panel"><div class="empty-box">Сборок для этого персонажа среди привязанных UID пока нет.</div></section>`;
      return renderGenshinShell('Мини-Akasha — не найден', 'leaderboard', body, { extraStyle: EXTRAS_STYLE, credit: SERVER_CREDIT });
    }

    const rows = group.entries
      .map(
        (e) => `<tr data-sig="${e.hasSignature ? '1' : '0'}" data-er="${e.er.toFixed(1)}" data-fair="${e.fairC0Dps}" data-abs="${e.accountAbsDps}" data-bench="${e.benchmarkAbsDps}" data-cv="${e.totalCv}" data-ateam="${escape(e.accountTeamLabel)}" data-bteam="${escape(e.benchmarkTeamLabel)}" data-fteam="${escape(e.fairTeamLabel ?? e.benchmarkTeamLabel)}">
  <td class="num"><b data-ak-rank>#${e.rank} · топ ${e.topPct}%</b></td>
  <td><a href="/genshin/dps/${escape(e.uid)}"><b>${escape(e.owner)}</b></a></td>
  <td class="num">C${e.cons} · ${e.level}</td>
  <td>${e.hasSignature ? '<span title="Сигнатурное оружие" style="color:var(--gold)">★</span> ' : ''}${escape(clip(e.weaponName, 22))}${e.weaponRefinement ? ` <small style="color:var(--gold)">R${e.weaponRefinement}</small>` : ''}<small data-ak-team style="display:block;font-family:var(--mono);font-size:0.56rem;color:var(--faint)">${escape(e.fairTeamLabel ?? e.benchmarkTeamLabel)}</small></td>
  <td class="num">${e.scaling === 'hp' ? fmtInt(e.hp) : e.scaling === 'def' ? fmtInt(e.def) : e.scaling === 'em' ? fmtInt(e.em) : fmtInt(e.atk)}<small style="display:block;font-size:0.54rem;color:${e.erDeficit > 0 ? '#ff9f43' : 'var(--faint)'}">ВЭ ${e.er.toFixed(0)}%</small></td>
  <td class="num">${e.critRate.toFixed(1)} / ${e.critDmg.toFixed(1)}</td>
  <td class="num"><b>${e.totalCv.toFixed(1)}</b> <small style="color:var(--muted)">/ ${e.totalCvFull.toFixed(0)}</small>${e.exactRollCv ? ' <small style="color:var(--gold)">★</small>' : ''}</td>
  <td class="num">${e.avgRvPct}%</td>
  <td class="num"><b style="color:${gradeColor(e.buildGrade)}">${e.buildGrade}</b></td>
  <td class="num" style="color:var(--gold);font-weight:700" data-ak-dps>${fmtInt(e.fairC0Dps)}/с</td>
  <td class="num"><span class="nav-row" style="justify-content:flex-end;flex-wrap:nowrap"><a class="chip" href="/genshin/builder/${escape(e.uid)}?char=${e.avatarId}">Пачка</a><a class="chip" href="/genshin/player/${escape(e.uid)}/char/${e.avatarId}.png" target="_blank" rel="noopener">PNG</a></span></td>
</tr>`,
      )
      .join('');
    const coreCol = group.leader.scaling === 'hp' ? 'HP' : group.leader.scaling === 'def' ? 'DEF' : group.leader.scaling === 'em' ? 'МС' : 'ATK';
    const erChips = [0, 110, 120, 130, 140, 160, 180]
      .map((br) => `<button type="button" class="chip${br === 0 ? ' active' : ''}" data-aker="${br}">${br === 0 ? 'Любой ВЭ' : `≥${br}%`}</button>`)
      .join('');
    const body = `<div class="gx-toolbar">
  <div>
    <p class="eyebrow">${escape(group.element.label)} · ${escape(group.leader.reactionLabel)} · Мини-Akasha</p>
    <h1>${escape(group.name)}</h1>
    <p class="gx-note">${escape(DPS_ASSUMPTIONS_NOTE)} Рек. ВЭ для героя: ${group.leader.recommendedEr ?? 120}%. Честный C0 · F2P приведён к эталонной пушке (565 АТК / 22.1% КШ).</p>
  </div>
  <a class="chip" href="/genshin/leaderboard">← Все герои</a>
</div>
<section class="panel">
  <div class="panel-head">
    <h2>Рейтинг сборок (${group.entries.length})</h2>
    <div class="nav-row">
      <button type="button" class="chip active" data-akmode="fair">Честный C0 · F2P</button>
      <button type="button" class="chip" data-akmode="account">F2P → прем</button>
      <button type="button" class="chip" data-akmode="benchmark">Прем-эталон + C</button>
      <span style="width:1px;height:18px;background:var(--line-hi);margin:0 0.15rem"></span>
      <button type="button" class="chip active" data-aksig="all">Все оруж.</button>
      <button type="button" class="chip" data-aksig="sig">★ С сигной</button>
      <button type="button" class="chip" data-aksig="nosig">Без сигны</button>
    </div>
  </div>
  <div style="padding:0.55rem 1.1rem;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap">
    <span style="font-family:var(--mono);font-size:0.56rem;color:var(--faint);text-transform:uppercase;letter-spacing:0.1em">ER-брекет:</span>
    ${erChips}
  </div>
  <div class="scroll-x"><table>
    <thead><tr><th class="num">#</th><th>Игрок</th><th class="num">С / Ур.</th><th>Оружие и пачка</th><th class="num">${coreCol} / ВЭ</th><th class="num">КШ / КУ</th><th class="num">CV (саб./общ.)</th><th class="num">RV</th><th class="num">Грейд</th><th id="gxAkDpsTh" class="num">Честный C0 · F2P</th><th class="num">Разбор</th></tr></thead>
    <tbody id="gxAkHeroBody">${rows}</tbody>
  </table></div>
  <div id="gxAkEmpty" class="empty-box" hidden>По выбранным фильтрам оружия / ВЭ сборок нет.</div>
</section>`;

    return renderGenshinShell(`${group.name} — Мини-Akasha`, 'leaderboard', body, {
      elementStyle: `--el:${group.element.color};--glow:${group.element.glow};--soft:${group.element.soft}`,
      extraStyle: EXTRAS_STYLE,
      credit: SERVER_CREDIT,
      script: `<script>${GENSHIN_EXTRAS_CLIENT_SCRIPT}</script>`,
    });
  }

  const cards = groups
    .map(
      (g) => `<a class="gx-card" data-akasha-item data-name="${escape(g.name)}" style="--cel:${g.element.color}" href="/genshin/leaderboard/${g.avatarId}">
  <div class="gx-hero-head">
    <span class="gx-av">${g.iconUrl ? `<img src="${escape(g.iconUrl)}" alt="${escape(g.name)}" loading="lazy">` : ''}</span>
    <div class="gx-hero-meta">
      <b style="color:${g.element.color}">${escape(g.name)}</b>
      <span>${escape(g.element.label)} · сборок: ${g.entries.length}</span>
    </div>
    <span class="gx-tag gold">#1 ${escape(clip(g.leader.owner, 12))}</span>
  </div>
  <div class="gx-stat-line">
    <span style="color:var(--muted)">C${g.leader.cons} · ${g.leader.totalCv.toFixed(1)}/${g.leader.totalCvFull.toFixed(0)} CV</span>
    <b style="color:var(--gold)">${fmtInt(g.leader.fairC0Dps)}/с</b>
  </div>
</a>`,
    )
    .join('');

  const body = `<div class="gx-toolbar">
  <div>
    <p class="eyebrow">Genshin Impact · Рейтинг билдов сервера</p>
    <h1>Мини-Akasha</h1>
    <p class="gx-note">Ротационный DPS (честный C0, своя пачка + C, эталон + C) и фильтр по сигнатурному оружию</p>
  </div>
  ${groups.length > 0 ? '<input class="gx-input" type="search" data-akasha-filter placeholder="Поиск персонажа…" aria-label="Поиск персонажа">' : ''}
</div>
${
  groups.length > 0
    ? `<section class="gx-grid">${cards}</section><div id="gxAkashaEmpty" class="panel" hidden><div class="empty-box">По этому фильтру персонажей не найдено.</div></div>`
    : '<section class="panel"><div class="empty-box">Сборок пока нет. Привяжи UID через <code>/link</code> в Discord и открой детали персонажей в игре.</div></section>'
}`;

  return renderGenshinShell('Мини-Akasha — Genshin Impact', 'leaderboard', body, {
    extraStyle: EXTRAS_STYLE,
    credit: SERVER_CREDIT,
    script: `<script>${GENSHIN_EXTRAS_CLIENT_SCRIPT}</script>`,
  });
}

/* ── Account Rotational DPS Ranking (/genshin/dps/:uid & /gidps) ─────────────────────── */

const DPS_MODES: readonly { id: DpsRankingMode; label: string; hint: string }[] = [
  { id: 'account', label: 'F2P → мои прем', hint: 'Твои консты C0–C6, реальные таланты и сигна R1–R5. По умолчанию берутся F2P 4★ саппорты, а твои прокачанные и прем-герои автоматически их заменяют.' },
  { id: 'fair', label: 'Честный C0 · F2P', hint: 'Все герои приведены к C0, ур. 90, таланты 10/10/10 без пассивки сигны в лучшей универсальной четвёрке F2P 4★.' },
  { id: 'benchmark', label: 'Прем-эталон + C', hint: 'Твои консты, таланты и сигна R1–R5 в полной премиум-эталонной пачке персонажа.' },
];

function pickBreakdown(ev: CharacterDpsEvaluation, mode: DpsRankingMode): DpsCalcBreakdown {
  if (mode === 'account') return ev.accountAbs;
  if (mode === 'benchmark') return ev.benchmarkAbs;
  return ev.fairC0;
}

export function renderGenshinAccountDpsPage(options: {
  uid?: string;
  card?: GenshinPlayerCard | null;
  sources?: Readonly<Record<number, RosterEntrySource>>;
  history?: Readonly<Record<number, BuildHistoryPoint[]>>;
  showcaseCount?: number;
  archivedCount?: number;
  error?: string | null;
}): string {
  const card = options.card ?? null;
  if (!card || options.error) {
    const body = `<p class="eyebrow">Genshin Impact · Ротационный DPS</p>
<h1>Топ персонажей аккаунта по DPS</h1>
${options.error ? `<div class="notice">${escape(options.error)}</div>` : ''}
<div class="panel"><div class="empty-box">Открой профиль через <a class="chip" href="/genshin/player">Витрину UID</a> или перейди в <a class="chip" href="/genshin/builder">🧩 Конструктор пачек</a>.</div></div>`;
    return renderGenshinShell('Топ DPS — Genshin Impact', 'dps', body, { extraStyle: EXTRAS_STYLE, credit: SERVER_CREDIT });
  }

  if (card.characters.length === 0) {
    const body = `<p class="eyebrow">${escape(card.nickname)} · UID ${escape(card.uid)}</p>
<h1>Топ персонажей по DPS</h1>
<div class="gx-actions" style="margin-top:0.8rem"><a class="chip" href="/genshin/player/${escape(card.uid)}">← К витрине</a></div>
<section class="panel"><div class="empty-box">На витрине нет открытых персонажей. Включи «Показать детали персонажа» в профиле игры и обнови профиль.</div></section>`;
    return renderGenshinShell(`${card.nickname} — Топ DPS`, 'dps', body, { extraStyle: EXTRAS_STYLE, credit: SERVER_CREDIT });
  }

  const byId = new Map(card.characters.map((c) => [c.avatarId, c]));
  const evals = evaluateAccountDps(card);
  const topAcc = [...evals].sort((a, b) => b.accountAbs.dps - a.accountAbs.dps)[0];
  const topFair = [...evals].sort((a, b) => b.fairC0.dps - a.fairC0.dps)[0];
  const sigCount = evals.filter((e) => e.hasSignatureWeapon).length;

  const extraDpsStyle = `${EXTRAS_STYLE}
.dps-list { display: grid; gap: 0.78rem; margin-top: 0.9rem; }
.dps-row {
  padding: 1rem 1.15rem; border-radius: 18px; border: 1px solid var(--line); background: var(--card);
  border-left: 3px solid var(--cel, var(--gold)); display: grid; gap: 0.65rem;
}
.dps-top { display: flex; align-items: center; justify-content: space-between; gap: 0.9rem; flex-wrap: wrap; }
.dps-id { display: flex; align-items: center; gap: 0.78rem; min-width: 0; }
.dps-rank { font-family: var(--display); font-size: 0.95rem; color: var(--faint); min-width: 28px; }
.dps-val { text-align: right; }
.dps-val strong { display: block; font-family: var(--display); font-size: 1.25rem; color: var(--gold); line-height: 1.05; }
.dps-val small { font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }
.dps-mates { display: flex; gap: 0.48rem; flex-wrap: wrap; }
.dps-mate {
  display: inline-flex; align-items: center; gap: 0.42rem; padding: 0.28rem 0.62rem; border-radius: 12px;
  border: 1px solid var(--line); background: rgba(255, 255, 255, 0.032); font-size: 0.74rem;
}
.dps-mate img { width: 24px; height: 24px; border-radius: 7px; object-fit: cover; }
.dps-mate small { font-family: var(--mono); font-size: 0.57rem; color: var(--faint); }
.dps-pills { display: flex; gap: 0.34rem; flex-wrap: wrap; }
`;

  const f2pById = new Map(F2P_SUPPORT_CATALOG.map((f) => [f.avatarId, f.build]));
  const benchById = new Map(BENCHMARK_SUPPORT_CATALOG.map((b) => [b.avatarId, b.build]));
  const topRollsByAvatar = new Map<number, string>();
  for (const ev of evals) {
    const ch = byId.get(ev.avatarId);
    if (!ch) continue;
    const supports = ev.accountAbs.teammates
      .map((m) => {
        const resolved = m.source === 'f2p' ? f2pById.get(m.avatarId) : byId.get(m.avatarId) ?? benchById.get(m.avatarId);
        return resolved ? { char: resolved, cons: m.cons, isBenchmark: m.source === 'f2p' } : null;
      })
      .filter((x): x is { char: GenshinCharacterCard; cons: number; isBenchmark: boolean } => x !== null);
    const prios = computeSubstatPriorities({
      carry: ch,
      carryCons: ch.constellationsUnlocked,
      carryWeaponMode: 'own',
      carryRefinement: ch.weapon?.refinement ?? 1,
      includeSigPassive: true,
      supports,
    })
      .filter((p) => p.pctGain > 0.05)
      .slice(0, 3);
    if (prios.length > 0) {
      topRollsByAvatar.set(ev.avatarId, prios.map((p) => `+1 ${p.label}: +${p.pctGain.toFixed(1)}%`).join(' · '));
    }
  }
  const modePanels = DPS_MODES.map((m) => {
    const sorted = [...evals].sort((a, b) => pickBreakdown(b, m.id).dps - pickBreakdown(a, m.id).dps);
    const peak = Math.max(1, sorted[0] ? pickBreakdown(sorted[0], m.id).dps : 1);
    const cards = sorted
      .map((ev, idx) => {
        const ch = byId.get(ev.avatarId);
        const bd = pickBreakdown(ev, m.id);
        const pct = Math.max(4, Math.round((bd.dps / peak) * 100));
        const elColor = ch?.element.color ?? '#f5c451';
        const overcap = bd.effectiveCr > 100.5;
        const matesHtml =
          bd.teammates.length > 0
            ? `<div class="dps-mates">${bd.teammates
                .map(
                  (tm) => `<span class="dps-mate" style="border-color:${tm.source === 'f2p' ? 'rgba(94,234,212,0.32)' : `${tm.elementColor}55`}">${tm.iconUrl ? `<img src="${escape(tm.iconUrl)}" alt="" loading="lazy">` : ''}<b style="color:${tm.elementColor}">${escape(tm.name)}</b> <small style="color:${tm.source === 'f2p' ? '#5eead4' : 'var(--gold)'}">${tm.source === 'f2p' ? 'F2P' : 'мой'}</small> <small>${tm.summary ? escape(clip(tm.summary, 30)) : `C${tm.cons}`}</small></span>`,
                )
                .join('')}</div>`
            : `<div class="gx-note">Пачка: ${escape(bd.teamLabel)}</div>`;
        const shownBuffs = bd.buffs.slice(0, 8);
        const hiddenBuffs = bd.buffs.length - shownBuffs.length;
        const pills = [
          ...ev.hasSignatureWeapon && m.id !== 'fair'
            ? [`<span class="gx-tag gold">★ Сигна R${ev.weaponRefinement ?? 1}</span>`]
            : [],
          ...bd.activeConstellations.map((c) => `<span class="gx-tag gold">${escape(c)}</span>`),
          ...shownBuffs.map((b) => `<span class="gx-tag">${escape(b)}</span>`),
          ...(hiddenBuffs > 0 ? [`<span class="gx-tag">+${hiddenBuffs}</span>`] : []),
        ].join('');
        const hist = options.history?.[ev.avatarId] ?? [];
        const histLine =
          hist.length >= 2
            ? `<div class="gx-note">История (${hist.length} верс.): ${hist
                .slice(0, 4)
                .reverse()
                .map((h) => `${h.totalCv.toFixed(1)} CV (${fmtInt(h.accountDps)}/с)`)
                .join(' → ')}</div>`
            : '';
        const rollLine = topRollsByAvatar.get(ev.avatarId);
        return `<article class="dps-row" style="--cel:${elColor}">
  <div class="dps-top">
    <div class="dps-id">
      <span class="dps-rank">#${idx + 1}</span>
      <span class="gx-av">${ch?.iconUrl ? `<img src="${escape(ch.iconUrl)}" alt="${escape(ev.name)}" loading="lazy">` : ''}</span>
      <div class="gx-hero-meta">
        <b style="color:${elColor}">${escape(ev.name)} <small style="font-family:var(--mono);font-size:0.64rem;color:var(--ink)">C${ev.cons}</small>${ev.hasSignatureWeapon ? ` <small style="font-family:var(--mono);font-size:0.6rem;color:var(--gold)">★ R${ev.weaponRefinement ?? 1}</small>` : ''}${ev.erDeficit > 0 ? ` <small style="font-family:var(--mono);font-size:0.55rem;color:#ff9f43">ВЭ −${ev.erDeficit.toFixed(0)}%</small>` : ''}${options.sources?.[ev.avatarId] === 'archive' ? ' <small style="font-family:var(--mono);font-size:0.55rem;color:#93c5fd">архив</small>' : ''}</b>
        <span>${escape(ev.reactionLabel)} · ${escape(clip(ch?.weapon?.name ?? '—', 24))}${ch ? ` · ${ch.totalCv.toFixed(1)}/${ch.totalCvFull.toFixed(0)} CV · ВЭ ${ch.stats.er.toFixed(0)}% · ${ch.buildGrade}` : ''}${ev.isEstimatedTemplate ? ' · базовая оценка' : ''}</span>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap">
      <div class="dps-val">
        <strong>${fmtInt(bd.dps)}/с</strong>
        <small>${fmtInt(bd.rotationDmg)} за ${bd.rotSec} с · эфф. <span style="${overcap ? 'color:#ff9f43;font-weight:700' : ''}">${bd.effectiveCr.toFixed(1)}%</span> / ${bd.effectiveCd.toFixed(1)}%</small>
      </div>
      <a class="chip" href="/genshin/player/${escape(card.uid)}/char/${ev.avatarId}.png" target="_blank" rel="noopener">🖼 PNG</a>
      <a class="chip" href="/genshin/builder/${escape(card.uid)}?char=${ev.avatarId}">🧩 В пачку</a>
    </div>
  </div>
  <div class="gx-bar-track"><i style="width:${pct}%"></i></div>
  ${matesHtml}
  ${rollLine ? `<div class="gx-note" style="color:#7dd3fc">Ср. ролл: ${escape(rollLine)}</div>` : ''}
  ${pills ? `<div class="dps-pills">${pills}</div>` : ''}
  ${histLine}
</article>`;
      })
      .join('');
    return `<section data-dpspanel="${m.id}"${m.id === 'account' ? '' : ' hidden'}>
  <p class="gx-note">${escape(m.hint)}</p>
  <div class="dps-list">${cards}</div>
</section>`;
  }).join('');

  const modeTabs = DPS_MODES.map(
    (m) => `<button type="button" class="chip${m.id === 'account' ? ' active' : ''}" data-dpsmode="${m.id}">${escape(m.label)}</button>`,
  ).join('');

  const body = `<div class="gx-toolbar">
  <div>
    <p class="eyebrow">${escape(card.nickname)} · UID ${escape(card.uid)} · AR ${card.ar}</p>
    <h1>Топ персонажей по DPS</h1>
    <p class="gx-note">${escape(DPS_ASSUMPTIONS_NOTE)}</p>
  </div>
  <div class="nav-row">
    <a class="chip" href="/genshin/player/${escape(card.uid)}">← К витрине</a>
    <a class="chip" href="/genshin/dps/${escape(card.uid)}?refresh=1">↻ Сохранить стенд</a>
    <a class="chip hi" href="/genshin/builder/${escape(card.uid)}">🧩 Конструктор / JSON</a>
    <a class="chip" href="/genshin/abyss/${escape(card.uid)}">⚔ Бездна 2×4</a>
    <a class="chip" href="/genshin/leaderboard">Мини-Akasha</a>
  </div>
</div>
<div class="kpi-strip">
  <div class="kpi"><span>Лидер (F2P → прем)</span><b style="color:var(--gold)">${topAcc ? `${fmtInt(topAcc.accountAbs.dps)}/с` : '—'}</b><small>${escape(topAcc ? `${topAcc.name} C${topAcc.cons}` : '—')}</small></div>
  <div class="kpi"><span>Лидер (честный C0 · F2P)</span><b style="color:var(--el)">${topFair ? `${fmtInt(topFair.fairC0.dps)}/с` : '—'}</b><small>${escape(topFair ? `${topFair.name}` : '—')}</small></div>
  <div class="kpi"><span>Героев в ростере</span><b>${evals.length}</b><small>стенд: ${options.showcaseCount ?? evals.length}${(options.archivedCount ?? 0) > 0 ? ` · архив: ${options.archivedCount}` : ''}</small></div>
  <div class="kpi"><span>С сигнатурой</span><b style="color:#ffdc5e">★ ${sigCount}</b><small>из ${evals.length} персонажей</small></div>
</div>
<div class="gx-tabs">${modeTabs}</div>
${modePanels}`;

  return renderGenshinShell(`${card.nickname} — Топ DPS`, 'dps', body, {
    extraStyle: extraDpsStyle,
    credit: SERVER_CREDIT,
    script: `<script>${GENSHIN_EXTRAS_CLIENT_SCRIPT}</script>`,
  });
}

export function buildAccountDpsDiscordMessage(
  card: GenshinPlayerCard,
  evals: readonly CharacterDpsEvaluation[],
  publicBaseUrl?: string | null,
): MessageCreateOptions {
  const base = normalizeHttpBase(publicBaseUrl);
  const sorted = [...evals].sort((a, b) => b.accountAbs.dps - a.accountAbs.dps);
  if (sorted.length === 0) {
    const embed = new EmbedBuilder()
      .setColor(0xef6c66)
      .setTitle(`DPS аккаунта · ${card.nickname}`)
      .setDescription('На витрине нет открытых персонажей. Включи «Показать детали персонажа» в профиле игры.');
    return { embeds: [embed] };
  }
  const lines = sorted.slice(0, 10).map((ev, i) => {
    const sig = ev.hasSignatureWeapon ? ` ★R${ev.weaponRefinement ?? 1}` : '';
    return `**#${i + 1} ${ev.name}** C${ev.cons}${sig} — **${fmtInt(ev.accountAbs.dps)}/с** _(C0: ${fmtInt(ev.fairC0.dps)}/с)_\n└ ${clip(ev.accountAbs.teamLabel, 56)}`;
  });
  const topChar = card.characters.find((c) => c.avatarId === sorted[0]?.avatarId);
  const embed = new EmbedBuilder()
    .setColor(hexColor(topChar?.element.color))
    .setTitle(`⚡ Топ DPS · ${card.nickname} (AR ${card.ar})`)
    .setDescription(lines.join('\n'))
    .setFooter({ text: DPS_ASSUMPTIONS_NOTE });
  const dpsUrl = base ? `${base}/genshin/dps/${card.uid}` : null;
  const builderUrl = base ? `${base}/genshin/builder/${card.uid}` : null;
  if (dpsUrl) embed.setURL(dpsUrl);
  if (topChar?.iconUrl) embed.setThumbnail(topChar.iconUrl);
  const buttons: ButtonBuilder[] = [];
  if (dpsUrl) buttons.push(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Подробный разбор ↗').setURL(dpsUrl));
  if (builderUrl) buttons.push(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Конструктор пачек ↗').setURL(builderUrl));
  return {
    embeds: [embed],
    ...(buttons.length > 0 ? { components: [new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons)] } : {}),
  };
}

/* ── #4 Resin & Sanctifying Elixir Advisor ───────────────────────────────────────────── */

interface SlotWeightSpec {
  key: string;
  label: string;
  short: string;
  elixirCost: 2 | 3 | 4 | null;
}

const OPTIMIZER_SLOTS: readonly SlotWeightSpec[] = [
  { key: 'EQUIP_BRACER', label: 'Цветок жизни', short: 'Цветок', elixirCost: null },
  { key: 'EQUIP_NECKLACE', label: 'Перо смерти', short: 'Перо', elixirCost: null },
  { key: 'EQUIP_SHOES', label: 'Пески времени', short: 'Часы', elixirCost: 2 },
  { key: 'EQUIP_RING', label: 'Кубок пространства', short: 'Кубок', elixirCost: 4 },
  { key: 'EQUIP_DRESS', label: 'Корона разума', short: 'Корона', elixirCost: 3 },
];

function estimateMainWeight(slotKey: string, art: GenshinArtifact | undefined, scaling: GenshinCharacterCard['scaling']): number {
  if (slotKey === 'EQUIP_BRACER' || slotKey === 'EQUIP_NECKLACE') return 1;
  if (slotKey === 'EQUIP_SHOES') {
    if (scaling === 'em' || art?.mainId === 'FIGHT_PROP_ELEMENT_MASTERY') return 0.1;
    return 0.2667;
  }
  if (slotKey === 'EQUIP_RING') {
    if (scaling === 'em' || art?.mainId === 'FIGHT_PROP_ELEMENT_MASTERY') return 0.025;
    if (!art || art.mainId.includes('ADD_HURT')) return 0.05;
    const matchingPct =
      (scaling === 'hp' && art.mainId === 'FIGHT_PROP_HP_PERCENT') ||
      (scaling === 'def' && art.mainId === 'FIGHT_PROP_DEFENSE_PERCENT');
    return matchingPct ? 0.1917 : 0.05;
  }
  if (scaling === 'em' && art?.mainId === 'FIGHT_PROP_ELEMENT_MASTERY') return 0.04;
  return 0.2;
}

export function analyzeResinElixir(ch: GenshinCharacterCard): ResinElixirReport {
  const bySlot = new Map(ch.artifacts.map((a) => [a.slotKey, a]));
  const rawDaysBySlot = new Map<string, { rawDays: number; eff: number }>();

  const slots: ResinSlotAnalysis[] = OPTIMIZER_SLOTS.map((spec) => {
    const art = bySlot.get(spec.key);
    const mainWeight = estimateMainWeight(spec.key, art, ch.scaling);
    const isCritCirclet =
      spec.key === 'EQUIP_DRESS' && (art?.mainId === 'FIGHT_PROP_CRITICAL' || art?.mainId === 'FIGHT_PROP_CRITICAL_HURT');

    let eff = 6;
    let subUpgradeProb = 0.65;
    if (art && art.rarity >= 5 && art.level >= 16) {
      if (ch.scaling === 'em') {
        eff = art.rvPct / 13.5;
      } else {
        const effCv = isCritCirclet ? art.cv + 18 : art.cv;
        eff = effCv * 0.78 + (art.rvPct / 10) * 0.22;
      }
      subUpgradeProb = clamp(Math.exp(-Math.max(0, eff - 10) / 11.2) * (isCritCirclet ? 0.85 : 1), 0.0025, 0.85);
    }

    const pPerRun = clamp(SLOT_DROPS_PER_RUN * mainWeight * subUpgradeProb, 0.00015, 0.5);
    const expectedRuns = Math.max(1, Math.round(1 / pPerRun));
    const rawDays = expectedRuns / RUNS_PER_DAY;
    const expectedDays = Math.max(1, Math.round(rawDays));
    const daysLabel = expectedDays >= DISPLAY_MAX_DAYS ? `${DISPLAY_MAX_DAYS}+ дн.` : `${expectedDays} дн.`;
    const upgradePctPerWeek = r1((1 - Math.pow(1 - pPerRun, RUNS_PER_WEEK)) * 100);

    rawDaysBySlot.set(spec.key, { rawDays, eff });
    return {
      slotKey: spec.key,
      slotLabel: spec.label,
      slotShort: spec.short,
      equipped: Boolean(art),
      mainLabel: art?.mainLabel ?? 'Пусто',
      mainText: art?.mainText ?? '—',
      rarity: art?.rarity ?? 0,
      level: art?.level ?? 0,
      cv: art?.cv ?? 0,
      rvPct: art?.rvPct ?? 0,
      grade: art?.grade ?? '—',
      mainWeight,
      upgradePctPerRun: Math.round(pPerRun * 10_000) / 100,
      upgradePctPerWeek,
      expectedRuns,
      expectedDays,
      daysLabel,
      elixirCost: spec.elixirCost,
    };
  });

  const easiestFarmSlot = [...slots].sort((a, b) => b.upgradePctPerRun - a.upgradePctPerRun)[0]!;

  const elixirRanking: ElixirCandidate[] = slots
    .filter((s): s is ResinSlotAnalysis & { elixirCost: 2 | 3 | 4 } => s.elixirCost !== null)
    .map((s) => {
      const meta = rawDaysBySlot.get(s.slotKey) ?? { rawDays: 30, eff: 15 };
      const craftUpgradeProb = clamp(Math.exp(-Math.max(0, meta.eff - 26) / 12.5), 0.08, 0.92);
      const savedDays = Math.max(1, Math.round(Math.min(360, meta.rawDays) * craftUpgradeProb));
      const savedDaysPerElixir = r1(savedDays / s.elixirCost);
      const reason =
        !s.equipped || s.rarity < 5
          ? 'Нет прокачанного 5★ куска — крафт сразу закрывает слот с нужным мейнстатом.'
          : `Редкость мейнстата ${(s.mainWeight * 100).toFixed(1)}%, шанс апгрейда с крафта ~${Math.round(craftUpgradeProb * 100)}%.`;
      return {
        slotKey: s.slotKey,
        slotLabel: s.slotLabel,
        slotShort: s.slotShort,
        cost: s.elixirCost,
        currentCv: s.cv,
        currentGrade: s.grade,
        craftUpgradePct: Math.round(craftUpgradeProb * 100),
        savedDays,
        savedDaysPerElixir,
        reason,
      };
    })
    .sort((a, b) => b.savedDaysPerElixir - a.savedDaysPerElixir || b.savedDays - a.savedDays);

  return {
    avatarId: ch.avatarId,
    name: ch.name,
    element: ch.element,
    scalingLabel: ch.scalingLabel,
    totalCv: ch.totalCv,
    avgRvPct: ch.avgRvPct,
    slots,
    easiestFarmSlot,
    elixirRanking,
    bestElixir: elixirRanking[0]!,
  };
}

export function renderGenshinOptimizerPage(options: {
  uid?: string;
  card?: GenshinPlayerCard | null;
  selectedAvatarId?: number | null;
  error?: string | null;
}): string {
  const card = options.card ?? null;
  if (!card || options.error) {
    const body = `<p class="eyebrow">Genshin Impact · Оптимизатор смолы</p>
<h1>Смола и Освящающий эликсир</h1>
${options.error ? `<div class="notice">${escape(options.error)}</div>` : ''}
<div class="panel"><div class="empty-box">Открой профиль игрока через <a class="chip" href="/genshin/player">Витрину UID</a>, чтобы рассчитать шансы апгрейда слотов и лучшую цель для эликсира.</div></div>`;
    return renderGenshinShell('Смола и эликсир — Genshin', 'optimizer', body, { extraStyle: EXTRAS_STYLE, credit: SERVER_CREDIT });
  }

  if (card.characters.length === 0) {
    const body = `<p class="eyebrow">${escape(card.nickname)} · UID ${escape(card.uid)}</p>
<h1>Смола и Освящающий эликсир</h1>
<div class="gx-actions" style="margin-top:0.8rem"><a class="chip" href="/genshin/player/${escape(card.uid)}">← К витрине</a></div>
<section class="panel"><div class="empty-box">На витрине нет открытых персонажей. Включи «Показать детали персонажа» в профиле игры и обнови страницу.</div></section>`;
    return renderGenshinShell(`${card.nickname} — Смола и эликсир`, 'optimizer', body, { extraStyle: EXTRAS_STYLE, credit: SERVER_CREDIT });
  }

  const reports = card.characters.map((c) => analyzeResinElixir(c));
  const initial = reports.find((r) => r.avatarId === options.selectedAvatarId) ?? reports[0]!;

  const tabs = reports
    .map((rep) => {
      const on = rep.avatarId === initial.avatarId;
      return `<button type="button" class="chip${on ? ' active' : ''}" role="tab" aria-selected="${on ? 'true' : 'false'}" data-opt-tab="${rep.avatarId}" style="--el:${rep.element.color}">${escape(rep.name)} · ${rep.totalCv.toFixed(0)} CV</button>`;
    })
    .join('');

  const panels = reports
    .map((rep) => {
      const slotRows = rep.slots
        .map(
          (s) => `<tr>
  <td><b>${escape(s.slotShort)}</b> <small style="color:var(--faint)">${escape(s.equipped ? `+${s.level}` : 'пусто')}</small></td>
  <td>${escape(s.mainLabel)} <b>${escape(s.mainText)}</b> <small style="color:var(--faint)">(${(s.mainWeight * 100).toFixed(1)}%)</small></td>
  <td class="num">${s.cv.toFixed(1)} CV</td>
  <td class="num">${s.rvPct}%</td>
  <td class="num"><b style="color:${gradeColor(s.grade)}">${s.grade}</b></td>
  <td style="min-width:140px"><div class="gx-bar-track" style="--cel:${rep.element.color}"><i style="width:${clamp(Math.round(s.upgradePctPerWeek), 2, 100)}%"></i></div></td>
  <td class="num">${s.upgradePctPerWeek.toFixed(1)}% / нед.</td>
  <td class="num" style="color:var(--muted)">${s.upgradePctPerRun.toFixed(2)}%</td>
  <td class="num">~${fmtInt(s.expectedRuns)}</td>
  <td class="num"><b>${escape(s.daysLabel)}</b></td>
</tr>`,
        )
        .join('');

      const elixirCards = rep.elixirRanking
        .map(
          (e, i) => `<article class="gx-card" style="${i === 0 ? 'border-color:rgba(245,196,81,0.65)' : ''}">
  <div class="gx-stat-line" style="border-top:0;padding-top:0">
    <b>#${i + 1} ${escape(e.slotLabel)}</b>
    <span class="gx-tag gold">${e.cost} эликс.</span>
  </div>
  <div class="gx-code">${e.savedDaysPerElixir.toFixed(1)} дн. / эликсир</div>
  <div class="gx-muted">Экономия: ~${e.savedDays} дн. смолы · текущий слот: ${e.currentCv.toFixed(1)} CV (${e.currentGrade})</div>
  <div class="gx-note" style="margin-top:0">${escape(e.reason)}</div>
</article>`,
        )
        .join('');

      return `<div data-opt-panel="${rep.avatarId}"${rep.avatarId === initial.avatarId ? '' : ' hidden'}>
  <section class="gx-banner">
    <div>
      <div class="ph-sub" style="color:var(--gold)">Рекомендация Освящающего эликсира · ${escape(rep.name)}</div>
      <strong>Крафти: ${escape(rep.bestElixir.slotLabel)} (${rep.bestElixir.cost} эликс.) — экономия ${rep.bestElixir.savedDaysPerElixir.toFixed(1)} дн./эликсир</strong>
      <div class="gx-muted" style="margin-top:0.2rem">${escape(rep.bestElixir.reason)} Для обычного фарма быстрее всего усилится <b>${escape(rep.easiestFarmSlot.slotShort.toLowerCase())}</b> (~${escape(rep.easiestFarmSlot.daysLabel)}).</div>
    </div>
    <span class="gx-tag gold">${rep.totalCv.toFixed(1)} CV · RV ${rep.avgRvPct}%</span>
  </section>
  <section class="gx-grid">${elixirCards}</section>
  <section class="panel">
    <div class="panel-head"><h2>Шансы апгрейда по слотам</h2><span class="ph-sub">оценка при 20 смолы/заход и 180 смолы/день</span></div>
    <div class="scroll-x"><table>
      <thead><tr><th>Слот</th><th>Мейнстат (шанс)</th><th class="num">CV</th><th class="num">RV</th><th class="num">Грейд</th><th>Шанс за неделю</th><th class="num">7 дней</th><th class="num">1 заход</th><th class="num">Заходов</th><th class="num">Срок</th></tr></thead>
      <tbody>${slotRows}</tbody>
    </table></div>
  </section>
</div>`;
    })
    .join('');

  const body = `<div class="gx-toolbar">
  <div>
    <p class="eyebrow">${escape(card.nickname)} · UID ${escape(card.uid)}</p>
    <h1>Смола и Освящающий эликсир</h1>
    <p class="gx-note">Веса слотов: Цветок/Перо 100% · Часы 26.7% (МС 10%) · Кубок 5% стих. · Корона 20% крит</p>
  </div>
  <div class="gx-actions" style="margin-top:0">
    <a class="chip" href="/genshin/today/${escape(card.uid)}">Фарм сегодня</a>
    <a class="chip" href="/genshin/player/${escape(card.uid)}">← К витрине</a>
  </div>
</div>
<div class="gx-tabs" role="tablist" aria-label="Персонажи витрины">${tabs}</div>
${panels}`;

  return renderGenshinShell(`${card.nickname} — Смола и эликсир`, 'optimizer', body, {
    elementStyle: `--el:${initial.element.color};--glow:${initial.element.glow};--soft:${initial.element.soft}`,
    extraStyle: EXTRAS_STYLE,
    credit: SERVER_CREDIT,
    script: `<script>${GENSHIN_EXTRAS_CLIENT_SCRIPT}</script>`,
  });
}

/* ── #5 "What to Farm Today" & Reset Reminder ────────────────────────────────────────── */

const SERVER_META: Record<GenshinServerRegion, { label: string; offsetHours: number }> = {
  eu: { label: 'Europe (UTC+1)', offsetHours: 1 },
  na: { label: 'America (UTC−5)', offsetHours: -5 },
  asia: { label: 'Asia (UTC+8)', offsetHours: 8 },
};

const WEEKDAY_LABELS = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'] as const;
const ROTATION_LABELS: Record<TalentBookRotation, string> = {
  1: 'Пн / Чт / Вс',
  2: 'Вт / Пт / Вс',
  3: 'Ср / Сб / Вс',
};

const ALL_TALENT_BOOKS: readonly TalentBookMeta[] = [
  { book: 'Свобода', region: 'Мондштадт', days: 1 },
  { book: 'Борьба', region: 'Мондштадт', days: 2 },
  { book: 'Поэзия', region: 'Мондштадт', days: 3 },
  { book: 'Процветание', region: 'Ли Юэ', days: 1 },
  { book: 'Усердие', region: 'Ли Юэ', days: 2 },
  { book: 'Золото', region: 'Ли Юэ', days: 3 },
  { book: 'Бренность', region: 'Инадзума', days: 1 },
  { book: 'Изящество', region: 'Инадзума', days: 2 },
  { book: 'Свет', region: 'Инадзума', days: 3 },
  { book: 'Наставления', region: 'Сумеру', days: 1 },
  { book: 'Остроумие', region: 'Сумеру', days: 2 },
  { book: 'Честность', region: 'Сумеру', days: 3 },
  { book: 'Беспристрастие', region: 'Фонтейн', days: 1 },
  { book: 'Справедливость', region: 'Фонтейн', days: 2 },
  { book: 'Порядок', region: 'Фонтейн', days: 3 },
  { book: 'Соперничество', region: 'Натлан', days: 1 },
  { book: 'Сжигание', region: 'Натлан', days: 2 },
  { book: 'Раздор', region: 'Натлан', days: 3 },
  { book: 'Лунный свет', region: 'Нод-Край', days: 1 },
  { book: 'Элизиум', region: 'Нод-Край', days: 2 },
  { book: 'Скитания', region: 'Нод-Край', days: 3 },
];

const B = {
  freedom: { book: 'Свобода', region: 'Мондштадт', days: 1 },
  resistance: { book: 'Борьба', region: 'Мондштадт', days: 2 },
  ballad: { book: 'Поэзия', region: 'Мондштадт', days: 3 },
  prosperity: { book: 'Процветание', region: 'Ли Юэ', days: 1 },
  diligence: { book: 'Усердие', region: 'Ли Юэ', days: 2 },
  gold: { book: 'Золото', region: 'Ли Юэ', days: 3 },
  transience: { book: 'Бренность', region: 'Инадзума', days: 1 },
  elegance: { book: 'Изящество', region: 'Инадзума', days: 2 },
  light: { book: 'Свет', region: 'Инадзума', days: 3 },
  admonition: { book: 'Наставления', region: 'Сумеру', days: 1 },
  ingenuity: { book: 'Остроумие', region: 'Сумеру', days: 2 },
  praxis: { book: 'Честность', region: 'Сумеру', days: 3 },
  equity: { book: 'Беспристрастие', region: 'Фонтейн', days: 1 },
  justice: { book: 'Справедливость', region: 'Фонтейн', days: 2 },
  order: { book: 'Порядок', region: 'Фонтейн', days: 3 },
  contention: { book: 'Соперничество', region: 'Натлан', days: 1 },
  kindling: { book: 'Сжигание', region: 'Натлан', days: 2 },
  conflict: { book: 'Раздор', region: 'Натлан', days: 3 },
  moonlight: { book: 'Лунный свет', region: 'Нод-Край', days: 1 },
  elysium: { book: 'Элизиум', region: 'Нод-Край', days: 2 },
  vagrancy: { book: 'Скитания', region: 'Нод-Край', days: 3 },
} as const satisfies Record<string, TalentBookMeta>;

/** Расписание книг талантов популярных персонажей Genshin Impact (`1 = Пн/Чт/Вс`, `2 = Вт/Пт/Вс`, `3 = Ср/Сб/Вс`). */
export const TALENT_BOOK_SCHEDULE: Record<number, TalentBookMeta> = {
  // Мондштадт
  10000003: B.resistance, // Джинн
  10000006: B.ballad, // Лиза
  10000014: B.freedom, // Барбара
  10000015: B.ballad, // Кэйа
  10000016: B.resistance, // Дилюк
  10000020: B.resistance, // Рэйзор
  10000021: B.freedom, // Эмбер
  10000022: B.ballad, // Венти
  10000029: B.freedom, // Кли
  10000031: B.ballad, // Фишль
  10000032: B.resistance, // Беннет
  10000033: B.freedom, // Тарталья
  10000034: B.resistance, // Ноэлль
  10000038: B.ballad, // Альбедо
  10000039: B.freedom, // Диона
  10000041: B.resistance, // Мона
  10000043: B.freedom, // Сахароза
  10000045: B.ballad, // Розария
  10000051: B.resistance, // Эола
  10000080: B.ballad, // Мика
  // Ли Юэ
  10000023: B.diligence, // Сян Лин
  10000024: B.gold, // Бэй Доу
  10000025: B.gold, // Син Цю
  10000026: B.prosperity, // Сяо
  10000027: B.prosperity, // Нин Гуан
  10000030: B.gold, // Чжун Ли
  10000035: B.prosperity, // Ци Ци
  10000036: B.diligence, // Чун Юнь
  10000037: B.diligence, // Гань Юй
  10000042: B.prosperity, // Кэ Цин
  10000046: B.diligence, // Ху Тао
  10000047: B.diligence, // Кадзуха
  10000048: B.gold, // Янь Фэй
  10000060: B.prosperity, // Е Лань
  10000063: B.prosperity, // Шэнь Хэ
  10000064: B.diligence, // Юнь Цзинь
  10000077: B.diligence, // Яо Яо
  10000082: B.gold, // Бай Чжу
  10000092: B.prosperity, // Ка Мин
  10000093: B.gold, // Сянь Юнь
  10000108: B.diligence, // Лань Янь
  // Инадзума
  10000002: B.elegance, // Аяка
  10000049: B.transience, // Ёимия
  10000052: B.light, // Райдэн
  10000054: B.transience, // Кокоми
  10000055: B.light, // Горо
  10000056: B.elegance, // Сара
  10000057: B.elegance, // Итто
  10000058: B.light, // Яэ Мико
  10000059: B.transience, // Хэйдзо
  10000061: B.transience, // Кирара
  10000065: B.elegance, // Куки Синобу
  10000066: B.elegance, // Аято
  10000094: B.light, // Тиори
  10000109: B.transience, // Юмэмидзуки Мидзуки
  // Сумеру
  10000067: B.praxis, // Коллеи
  10000069: B.admonition, // Тигнари
  10000070: B.praxis, // Нилу
  10000071: B.admonition, // Сайно
  10000073: B.ingenuity, // Нахида
  10000074: B.ingenuity, // Лайла
  10000075: B.praxis, // Странник
  10000076: B.admonition, // Фарузан
  10000078: B.ingenuity, // Аль-Хайтам
  10000079: B.praxis, // Дэхья
  10000097: B.praxis, // Сетос
  // Фонтейн
  10000084: B.equity, // Лини
  10000086: B.order, // Ризли
  10000087: B.equity, // Нёвиллет
  10000088: B.justice, // Шарлотта
  10000089: B.justice, // Фурина
  10000090: B.order, // Шеврёз
  10000091: B.equity, // Навия
  10000095: B.equity, // Сиджвин
  10000096: B.order, // Арлекино
  10000098: B.justice, // Клоринда
  10000099: B.order, // Эмилия
  10000112: B.justice, // Эскофье
  // Натлан
  10000101: B.kindling, // Кинич
  10000102: B.contention, // Муалани
  10000103: B.kindling, // Шилонен
  10000104: B.conflict, // Часка
  10000105: B.kindling, // Оророн
  10000106: B.contention, // Мавуика
  10000107: B.kindling, // Ситлали
  10000110: B.contention, // Иансан
  10000111: B.conflict, // Вареса
  10000114: B.contention, // Скирк
  // Нод-Край
  10000119: B.moonlight, // Лаума
  10000120: B.vagrancy, // Флинс
  10000121: B.elysium, // Айно
  10000122: B.elysium, // Нефер
  10000124: B.vagrancy, // Ягода
  10000125: B.moonlight, // Коломбина
};

function rotationForWeekday(weekday: number): TalentBookRotation | 'all' {
  if (weekday === 0) return 'all';
  if (weekday === 1 || weekday === 4) return 1;
  if (weekday === 2 || weekday === 5) return 2;
  return 3;
}

function parseServerParam(raw: string | undefined, fallbackUid?: string | null): GenshinServerRegion {
  const clean = (raw ?? '').trim().toLowerCase();
  if (clean === 'eu' || clean === 'na' || clean === 'asia') return clean;
  if (fallbackUid) {
    const reg = regionFromUid(fallbackUid);
    if (reg === 'NA') return 'na';
    if (reg === 'ASIA' || reg === 'TW/HK' || reg === 'CN') return 'asia';
  }
  return 'eu';
}

export function buildTodayFarmReport(
  options: { now?: Date; server?: GenshinServerRegion; card?: GenshinPlayerCard | null } = {},
): TodayFarmReport {
  const now = options.now ?? new Date();
  const server = options.server ?? 'eu';
  const meta = SERVER_META[server];
  // Игровые сутки переключаются в 04:00 по локальному времени сервера.
  const shifted = new Date(now.getTime() + (meta.offsetHours - 4) * 3_600_000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  const weekdayIndex = shifted.getUTCDay();
  const isSunday = weekdayIndex === 0;
  const rotation = rotationForWeekday(weekdayIndex);
  const books = isSunday ? [...ALL_TALENT_BOOKS] : ALL_TALENT_BOOKS.filter((b) => b.days === rotation);

  const todayUtc = Date.UTC(year, month, day);
  const nextAbyssUtc = day < 16 ? Date.UTC(year, month, 16) : Date.UTC(year, month + 1, 16);
  const nextTheaterUtc = Date.UTC(year, month + 1, 1);
  const daysToAbyss = Math.round((nextAbyssUtc - todayUtc) / 86_400_000);
  const daysToTheater = Math.round((nextTheaterUtc - todayUtc) / 86_400_000);

  const showcaseFarmable: TodayShowcaseCharacter[] = [];
  const showcaseOther: TodayShowcaseCharacter[] = [];
  const card = options.card ?? null;
  if (card) {
    for (const ch of card.characters) {
      const bookMeta = TALENT_BOOK_SCHEDULE[ch.avatarId];
      if (!bookMeta) continue;
      const item: TodayShowcaseCharacter = {
        avatarId: ch.avatarId,
        name: ch.name,
        elementColor: ch.element.color,
        iconUrl: ch.iconUrl,
        level: ch.level,
        talentsText: ch.talents.map((t) => t.base).join('/') || '—',
        book: bookMeta.book,
        region: bookMeta.region,
        daysLabel: ROTATION_LABELS[bookMeta.days],
      };
      if (isSunday || bookMeta.days === rotation) showcaseFarmable.push(item);
      else showcaseOther.push(item);
    }
  }

  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return {
    server,
    serverLabel: meta.label,
    dateIso: `${year}-${mm}-${dd}`,
    weekdayIndex,
    weekdayLabel: WEEKDAY_LABELS[weekdayIndex] ?? 'День',
    rotation,
    rotationLabel: rotation === 'all' ? 'Открыты все подземелья!' : ROTATION_LABELS[rotation],
    isSunday,
    books,
    daysToAbyss,
    daysToTheater,
    uid: card?.uid ?? null,
    nickname: card?.nickname ?? null,
    showcaseFarmable,
    showcaseOther,
  };
}

export function computeGenshinResetReminder(now = new Date()): { key: string; title: string; body: string } | null {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();
  const mm = String(month + 1).padStart(2, '0');
  if (day === 15) {
    return {
      key: `${year}-${mm}-abyss`,
      title: 'Завтра сброс Витой Бездны',
      body: '16-го числа в 04:00 по времени сервера обновится Витая Бездна — успей забрать звёзды и Камни Истока.',
    };
  }
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  if (day === lastDay) {
    return {
      key: `${year}-${mm}-theater`,
      title: 'Завтра сброс Театра Воображариум',
      body: '1-го числа в 04:00 по времени сервера обновится Театр Воображариум — проверь, закрыты ли акты и награды.',
    };
  }
  return null;
}

export function buildGenshinTodayMessage(
  report: TodayFarmReport,
  publicBaseUrl?: string | null,
): MessageCreateOptions {
  const base = normalizeHttpBase(publicBaseUrl);
  const path = report.uid ? `/genshin/today/${report.uid}?server=${report.server}` : `/genshin/today?server=${report.server}`;
  const url = base ? `${base}${path}` : null;

  const byRegion = new Map<string, string[]>();
  for (const b of report.books) {
    const list = byRegion.get(b.region) ?? [];
    list.push(b.book);
    byRegion.set(b.region, list);
  }
  const bookLines = [...byRegion.entries()].map(([reg, list]) => `• **${reg}:** ${list.join(', ')}`);

  const embed = new EmbedBuilder()
    .setColor(0xf5c451)
    .setTitle(`Фарм сегодня · ${report.weekdayLabel}`)
    .setDescription(
      [
        report.isSunday ? '✦ **Открыты все подземелья!**' : `Ротация: **${report.rotationLabel}**`,
        ...bookLines,
      ].join('\n'),
    )
    .addFields({
      name: 'Ближайшие сбросы',
      value: `Витая Бездна (16-е): через **${report.daysToAbyss} дн.**\nТеатр Воображариум (1-е): через **${report.daysToTheater} дн.**`,
    })
    .setFooter({ text: `${report.serverLabel} · сброс дня в 04:00 · ${report.dateIso}` });

  if (report.nickname) {
    const value =
      report.showcaseFarmable.length > 0
        ? report.showcaseFarmable.map((c) => `• **${c.name}** — ${c.book} (${c.talentsText})`).join('\n')
        : 'Персонажам с витрины сегодня книги не нужны.';
    embed.addFields({ name: `Витрина ${report.nickname} — можно фармить`, value });
  }
  if (url) embed.setURL(url);

  const components = url
    ? [new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Открыть расписание ↗').setURL(url))]
    : [];
  return { embeds: [embed], ...(components.length > 0 ? { components } : {}) };
}

export function renderGenshinTodayPage(report: TodayFarmReport, options: { error?: string | null } = {}): string {
  const basePath = report.uid ? `/genshin/today/${encodeURIComponent(report.uid)}` : '/genshin/today';
  const serverChips = (['eu', 'na', 'asia'] as const)
    .map((srv) => `<a class="chip${report.server === srv ? ' active' : ''}" href="${basePath}?server=${srv}">${srv.toUpperCase()}</a>`)
    .join('');

  const byRegion = new Map<string, TalentBookMeta[]>();
  for (const b of report.books) {
    const list = byRegion.get(b.region) ?? [];
    list.push(b);
    byRegion.set(b.region, list);
  }
  const regionCards = [...byRegion.entries()]
    .map(
      ([region, list]) => `<article class="gx-card">
  <div class="gx-stat-line" style="border-top:0;padding-top:0">
    <b>${escape(region)}</b>
    <span class="gx-tag">${report.isSunday ? 'все книги' : escape(report.rotationLabel)}</span>
  </div>
  <div class="gx-actions" style="margin-top:0.1rem">
    ${list.map((b) => `<span class="gx-tag gold">${escape(b.book)}</span>`).join('')}
  </div>
</article>`,
    )
    .join('');

  const showcaseSection = report.nickname
    ? `<section class="panel">
  <div class="panel-head"><h2>Витрина ${escape(report.nickname)} — фарм сегодня</h2><span class="ph-sub">${report.showcaseFarmable.length} доступно</span></div>
  ${
    report.showcaseFarmable.length > 0
      ? `<div class="gx-grid" style="padding:1rem 1.15rem;margin-top:0">${report.showcaseFarmable
          .map(
            (c) => `<div class="gx-card" style="--cel:${c.elementColor}">
  <div class="gx-hero-head">
    <span class="gx-av">${c.iconUrl ? `<img src="${escape(c.iconUrl)}" alt="${escape(c.name)}" loading="lazy">` : ''}</span>
    <div class="gx-hero-meta">
      <b style="color:${c.elementColor}">${escape(c.name)}</b>
      <span>Ур. ${c.level} · таланты ${escape(c.talentsText)}</span>
    </div>
    <span class="gx-tag gold">${escape(c.book)}</span>
  </div>
</div>`,
          )
          .join('')}</div>`
      : '<div class="empty-box">Книги для персонажей на витрине сегодня закрыты.</div>'
  }
  ${
    report.showcaseOther.length > 0
      ? `<div class="panel-head" style="border-top:1px solid var(--line)"><span class="ph-sub">Остальные дни</span><span class="gx-muted">${report.showcaseOther
          .map((c) => `${escape(c.name)}: ${escape(c.book)} (${escape(c.daysLabel)})`)
          .join(' · ')}</span></div>`
      : ''
  }
</section>`
    : '';

  const body = `<div class="gx-toolbar">
  <div>
    <p class="eyebrow">Genshin Impact · ${escape(report.serverLabel)}</p>
    <h1>Что фармить сегодня</h1>
  </div>
  <div class="nav-row">${serverChips}</div>
</div>
<form class="search-bar" action="/genshin/today" method="get">
  <input type="hidden" name="server" value="${report.server}">
  <input type="search" name="uid" value="${escape(report.uid ?? '')}" placeholder="UID для подсветки витрины (9–10 цифр)" inputmode="numeric">
  <button type="submit">Показать моих →</button>
</form>
${options.error ? `<div class="notice">${escape(options.error)}</div>` : ''}
${
  report.isSunday
    ? '<section class="gx-banner"><strong>Открыты все подземелья!</strong><span class="gx-muted">Воскресенье — доступны любые книги талантов и материалы оружия.</span></section>'
    : ''
}
<div class="kpi-strip">
  <div class="kpi"><span>Игровой день</span><b>${escape(report.weekdayLabel)}</b><small>${escape(report.rotationLabel)}</small></div>
  <div class="kpi"><span>Витая Бездна</span><b style="color:var(--gold)">${report.daysToAbyss} дн.</b><small>сброс 16-го числа</small></div>
  <div class="kpi"><span>Воображариум</span><b style="color:#c48bff">${report.daysToTheater} дн.</b><small>сброс 1-го числа</small></div>
  <div class="kpi"><span>Дата сервера</span><b>${escape(report.dateIso)}</b><small>сброс в 04:00</small></div>
</div>
${showcaseSection}
<section class="gx-grid">${regionCards}</section>`;

  return renderGenshinShell(`Фарм сегодня (${report.weekdayLabel}) — Genshin`, 'today', body, {
    extraStyle: EXTRAS_STYLE,
    credit: SERVER_CREDIT,
  });
}

/* ── Route Registration ──────────────────────────────────────────────────────────────── */

export function registerGenshinExtrasRoutes(
  server: FastifyInstance,
  options: {
    db?: Database;
    guildId?: string;
    cache?: SwrCacheLike;
    service?: GenshinStatsService;
    hoyolabCookie?: string;
    publicBaseUrl?: string;
    fetchImpl?: typeof fetch;
  } = {},
): void {
  const service =
    options.service ??
    createGenshinStatsService({
      ...(options.cache ? { cache: options.cache } : {}),
      ...(options.hoyolabCookie ? { hoyolabCookie: options.hoyolabCookie } : {}),
    });

  const loadPromos = async (): Promise<{ codes: GenshinPromoCode[]; updatedAt: string }> => {
    if (!options.cache) {
      const codes = await fetchActiveGenshinPromos(options.fetchImpl);
      return { codes, updatedAt: new Date().toISOString() };
    }
    const res = await options.cache.swr<GenshinPromoCode[]>('genshin:promos:v1', {
      ttlMs: PROMO_TTL_MS,
      staleMs: PROMO_TTL_MS * 3,
      load: () => fetchActiveGenshinPromos(options.fetchImpl),
    });
    return { codes: res.value, updatedAt: res.storedAt.toISOString() };
  };

  const loadAkasha = async (): Promise<AkashaHeroGroup[]> => {
    if (!options.db) return [];
    const load = async (): Promise<AkashaHeroGroup[]> => {
      const entries = await loadGenshinClubCards({ db: options.db!, service });
      return buildAkashaGroups(entries.map((e) => ({ uid: e.card.uid, owner: e.card.nickname, card: e.card })));
    };
    if (!options.cache) return load();
    const res = await options.cache.swr<AkashaHeroGroup[]>(`genshin:akasha:v5:${options.guildId ?? 'default'}`, {
      ttlMs: 6 * 60_000,
      staleMs: 18 * 60_000,
      load,
    });
    return res.value;
  };

  server.get('/genshin/promos', async (_request, reply) => {
    const data = await loadPromos();
    return reply
      .header('cache-control', 'public, max-age=120')
      .type('text/html; charset=utf-8')
      .send(renderGenshinPromosPage(data.codes, { updatedAt: data.updatedAt }));
  });

  server.get('/api/genshin/promos', async (_request, reply) => {
    const data = await loadPromos();
    return reply.header('cache-control', 'public, max-age=120').send(data);
  });

  server.get('/genshin/leaderboard', async (_request, reply) => {
    const groups = await loadAkasha();
    return reply
      .header('cache-control', 'private, max-age=60')
      .type('text/html; charset=utf-8')
      .send(renderGenshinLeaderboardPage(groups));
  });

  server.get<{ Params: { avatarId: string } }>('/genshin/leaderboard/:avatarId', async (request, reply) => {
    const avatarId = Number.parseInt(request.params.avatarId, 10);
    if (!Number.isInteger(avatarId) || avatarId <= 0 || String(avatarId) !== request.params.avatarId) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinLeaderboardPage([], { selectedAvatarId: -1 }));
    }
    const groups = await loadAkasha();
    const exists = groups.some((g) => g.avatarId === avatarId);
    return reply
      .code(exists ? 200 : 404)
      .header('cache-control', 'private, max-age=60')
      .type('text/html; charset=utf-8')
      .send(renderGenshinLeaderboardPage(groups, { selectedAvatarId: avatarId }));
  });

  server.get<{ Params: { uid: string }; Querystring: { char?: string } }>('/genshin/optimizer/:uid', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    if (!uid) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinOptimizerPage({ error: 'Некорректный UID Genshin (ожидается 9–10 цифр).' }));
    }
    const parsedChar = request.query.char ? Number.parseInt(request.query.char, 10) : Number.NaN;
    const selectedAvatarId = Number.isInteger(parsedChar) && parsedChar > 0 ? parsedChar : null;
    try {
      const { card } = await service.getPlayerCard(uid);
      return reply
        .header('cache-control', 'private, max-age=60')
        .type('text/html; charset=utf-8')
        .send(renderGenshinOptimizerPage({ uid, card, selectedAvatarId }));
    } catch (err) {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(renderGenshinOptimizerPage({ uid, error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' }));
    }
  });

  server.get<{ Params: { uid: string }; Querystring: { refresh?: string } }>('/genshin/dps/:uid', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    if (!uid) {
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinAccountDpsPage({ uid: request.params.uid, error: 'Некорректный UID Genshin (9–10 цифр).' }));
    }
    try {
      const { card } = await service.getPlayerCard(uid, { forceRefresh: request.query.refresh === '1' });
      const merged = await loadMergedEnkaRoster(options.db, card, { saveCurrent: true });
      const evalsForHist = evaluateAccountDps(merged.card);
      const dpsMap = new Map(evalsForHist.map((e) => [e.avatarId, { fairC0: e.fairC0.dps, account: e.accountAbs.dps }]));
      const history = await recordAndLoadBuildHistory(options.db, uid, merged.card.characters, dpsMap);
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(
          renderGenshinAccountDpsPage({
            uid,
            card: merged.card,
            sources: merged.sources,
            history,
            showcaseCount: merged.showcaseCount,
            archivedCount: merged.archivedCount,
          }),
        );
    } catch (err) {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(renderGenshinAccountDpsPage({ uid, error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' }));
    }
  });

  const renderCharCard = async (rawUid: string, rawAvatarId: string): Promise<{ status: number; svg?: string; error?: string }> => {
    const uid = parseGenshinUid(rawUid);
    const avatarId = Number.parseInt(rawAvatarId, 10);
    if (!uid || !Number.isInteger(avatarId) || avatarId <= 0 || String(avatarId) !== rawAvatarId) {
      return { status: 400, error: 'Invalid UID or avatarId.' };
    }
    try {
      const { card } = await service.getPlayerCard(uid);
      const merged = await loadMergedEnkaRoster(options.db, card, { saveCurrent: false });
      const ch = merged.card.characters.find((c) => c.avatarId === avatarId);
      if (!ch) return { status: 404, error: 'Character not found in showcase or archive.' };
      const dpsEval = evaluateCharacterDps(ch, merged.card.characters);
      const byId = new Map(merged.card.characters.map((c) => [c.avatarId, c]));
      const f2pMap = new Map(F2P_SUPPORT_CATALOG.map((f) => [f.avatarId, f.build]));
      const benchMap = new Map(BENCHMARK_SUPPORT_CATALOG.map((b) => [b.avatarId, b.build]));
      const supports = dpsEval.accountAbs.teammates
        .map((m) => {
          const resolved = m.source === 'f2p' ? f2pMap.get(m.avatarId) : byId.get(m.avatarId) ?? benchMap.get(m.avatarId);
          return resolved ? { char: resolved, cons: m.cons, isBenchmark: m.source === 'f2p' } : null;
        })
        .filter((x): x is { char: GenshinCharacterCard; cons: number; isBenchmark: boolean } => x !== null);
      const priorities = computeSubstatPriorities({
        carry: ch,
        carryCons: ch.constellationsUnlocked,
        carryWeaponMode: 'own',
        carryRefinement: ch.weapon?.refinement ?? 1,
        includeSigPassive: true,
        supports,
      });
      const svg = renderGenshinCharCardSvg({
        card: merged.card,
        ch,
        dpsEval,
        priorities,
        ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
      });
      return { status: 200, svg };
    } catch (err) {
      return { status: 502, error: err instanceof Error ? err.message : 'Upstream error.' };
    }
  };

  server.get<{ Params: { uid: string; avatarId: string } }>('/genshin/player/:uid/char/:avatarId.svg', async (request, reply) => {
    const res = await renderCharCard(request.params.uid, request.params.avatarId);
    if (!res.svg) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'public, max-age=180').type('image/svg+xml; charset=utf-8').send(res.svg);
  });

  server.get<{ Params: { uid: string; avatarId: string } }>('/genshin/player/:uid/char/:avatarId.png', async (request, reply) => {
    const res = await renderCharCard(request.params.uid, request.params.avatarId);
    if (!res.svg) return reply.code(res.status).send({ error: res.error });
    return reply.header('cache-control', 'public, max-age=180').type('image/png').send(renderSvgToPng(res.svg));
  });

  server.get<{ Querystring: { server?: string; uid?: string } }>('/genshin/today', async (request, reply) => {
    const rawUid = (request.query.uid ?? '').trim();
    const serverRegion = parseServerParam(request.query.server);
    if (rawUid) {
      const uid = parseGenshinUid(rawUid);
      if (uid) return reply.redirect(`/genshin/today/${uid}?server=${parseServerParam(request.query.server, uid)}`);
      const report = buildTodayFarmReport({ server: serverRegion });
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinTodayPage(report, { error: 'UID должен состоять из 9–10 цифр.' }));
    }
    const report = buildTodayFarmReport({ server: serverRegion });
    return reply
      .header('cache-control', 'public, max-age=180')
      .type('text/html; charset=utf-8')
      .send(renderGenshinTodayPage(report));
  });

  server.get<{ Params: { uid: string }; Querystring: { server?: string } }>('/genshin/today/:uid', async (request, reply) => {
    const uid = parseGenshinUid(request.params.uid);
    const serverRegion = parseServerParam(request.query.server, uid);
    if (!uid) {
      const report = buildTodayFarmReport({ server: serverRegion });
      return reply
        .code(400)
        .type('text/html; charset=utf-8')
        .send(renderGenshinTodayPage(report, { error: 'Некорректный UID Genshin (ожидается 9–10 цифр).' }));
    }
    try {
      const { card } = await service.getPlayerCard(uid);
      const report = buildTodayFarmReport({ server: serverRegion, card });
      return reply
        .header('cache-control', 'private, max-age=60')
        .type('text/html; charset=utf-8')
        .send(renderGenshinTodayPage(report));
    } catch (err) {
      const report = buildTodayFarmReport({ server: serverRegion });
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(renderGenshinTodayPage(report, { error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' }));
    }
  });
}
