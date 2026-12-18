import type { RankScale } from '../identity/schema.js';
import { EVENT_SIZE_LABELS, eventSize } from '../tournaments/bracket.js';
import { TOURNAMENT_GAME_LABELS, TOURNAMENT_GAMES } from '../tournaments/games.js';
import { sharedPlaces } from '../tournaments/services/circuit.js';
import { standingsOf } from '../tournaments/standings.js';
import type { EntrantRow, MatchRow, TournamentGame, TournamentRow } from '../tournaments/schema.js';
import { GAME_IDENTITY, SERVER_BAND, SERVER_CREDIT } from './art.js';
import { buildAmbientAndTrophyModule } from './backdrop-3d.js';
import { COSMOS_MARKUP, COSMOS_SCRIPT } from './cosmos.js';
import { buildThreeImportMap } from './greta-stage.js';
import { scanModelInventory } from './models.js';
import { LINK_W, MATCH_H, PITCH, STYLE } from './theme.js';

const AMBIENT_AND_TROPHY_CSS = `.ambient-gl{position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block}
.wrap{position:relative;z-index:2}
.top{clip-path:none;border-radius:10px;overflow:visible;flex-wrap:nowrap}
.top nav{flex-wrap:nowrap;white-space:nowrap}
.nav-dd{position:relative;display:inline-flex;align-items:center}
.nav-dd>summary{list-style:none;cursor:pointer;position:relative;display:inline-flex;align-items:center;gap:.38rem;padding:.34rem .62rem;border:1px solid transparent;border-radius:6px;color:var(--dim);user-select:none;transition:color .2s,border-color .2s,background .2s}
.nav-dd>summary::-webkit-details-marker{display:none}
.nav-dd>summary::after{content:'▾';font-size:.76em;opacity:.78;transition:transform .2s var(--ease)}
.nav-dd[open]>summary::after{transform:rotate(180deg)}
.nav-dd>summary:hover,.nav-dd>summary:focus-visible,.nav-dd[open]>summary{color:var(--bone);background:rgba(255,255,255,.04);border-color:var(--rule)}
.nav-dd.has-current>summary{color:var(--bone);background:color-mix(in srgb,var(--accent) 12%,transparent);border-color:color-mix(in srgb,var(--accent) 36%,transparent)}
.nav-dd-menu{position:absolute;top:calc(100% + 10px);right:0;min-width:204px;padding:.45rem;border-radius:10px;background:rgba(10,14,22,.96);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--rule-hi);box-shadow:0 22px 48px -16px rgba(0,0,0,.92);display:flex;flex-direction:column;gap:2px;z-index:60}
.nav-dd-lbl{padding:.26rem .56rem .14rem;font-size:.6rem;letter-spacing:.18em;color:var(--dim);opacity:.72;pointer-events:none}
.nav-dd-sep{height:1px;background:var(--rule);margin:.3rem .24rem}
.nav-dd-menu a{display:flex;align-items:center;justify-content:space-between;padding:.42rem .58rem;border-radius:6px;white-space:nowrap}
.nav-dd-menu a::after{display:none}
@media (max-width:720px){.top{flex-wrap:wrap;gap:.65rem 1rem}.top nav{flex-wrap:wrap}.nav-dd-menu{left:0;right:auto}}
.trophy-hero{position:relative;height:0;opacity:0;margin:0;border:0 solid rgba(240,196,108,.26);border-radius:18px;background:radial-gradient(58% 70% at 50% 48%,rgba(240,196,108,.18),rgba(8,12,22,.64) 72%);backdrop-filter:blur(16px);overflow:hidden;transition:height .4s ease,opacity .45s ease}
.trophy-hero.ready{height:300px;opacity:1;margin:1.25rem 0 1.85rem;border-width:1px}
.trophy-hero canvas{width:100%;height:100%;display:block;cursor:grab}
.trophy-hero canvas:active{cursor:grabbing}
.trophy-hero span{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:.28rem .78rem;border-radius:999px;background:rgba(4,7,15,.72);border:1px solid rgba(240,196,108,.32);font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;color:#f3dca6;pointer-events:none;white-space:nowrap}`;

function trophyHeroMarkup(): string {
  const inv = scanModelInventory();
  if (!inv.trophyUrl) return '';
  return `<div class="trophy-hero" aria-label="Интерактивный 3D-кубок сервера"><canvas id="trophyGL" data-trophy="${escape(inv.trophyUrl)}"></canvas><span>Кубок Цитадели · тяни 360°</span></div>`;
}

/**
 * Витрина отдаёт готовый HTML с сервера, без SPA и без сборки фронтенда: на страницах,
 * где нечего нажимать, одностраничное приложение — лишний слой, лишний шаг сборки и
 * лишний способ сломаться.
 *
 * Подпись страницы турнира — сама сетка. Линии связей считаются на сервере по точной
 * геометрии (высота матча и шаг круга известны) и прорисовываются слева направо при
 * загрузке, сходясь к финалу. Это и есть главное, что здесь есть: сетка — дерево
 * последствий. Всё остальное на странице ей уступает.
 *
 * Оформление и объяснение выбранного языка — в `theme.ts`, ссылки на игровой арт — в `art.ts`.
 */

export function escape(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Цвета медалей и эмблем — те, которые игроки знают наизусть. */
const TIER_COLORS: Record<string, string> = {
  HERALD: '#8b8f95',
  GUARDIAN: '#6f8f6a',
  CRUSADER: '#a9895f',
  ARCHON: '#6f7fb3',
  LEGEND: '#9a6fb0',
  ANCIENT: '#4f9c96',
  DIVINE: '#6f8fe0',
  IMMORTAL: '#e2543a',
  IRON: '#6b6b6b',
  BRONZE: '#8c6239',
  SILVER: '#9aa4ad',
  GOLD: '#d9a544',
  PLATINUM: '#4fb3a8',
  EMERALD: '#3fa96a',
  DIAMOND: '#6f8fe0',
  MASTER: '#a259c8',
  GRANDMASTER: '#d0453c',
  CHALLENGER: '#f0d67a',
  ASCENDANT: '#3fa96a',
  RADIANT: '#f0d67a',
  INITIATE: '#9c7853',
  SEEKER: '#c76f96',
  ACOLYTE: '#8c6b52',
  SENTINEL: '#7a8a99',
  MYSTIC: '#5ba8b8',
  RITUALIST: '#d1a141',
  EMISSARY: '#d9644a',
  ORACLE: '#b5524c',
  PHANTOM: '#8d74c9',
  ETERNUS: '#46d18a',
};

function tierColor(tier: string | null): string {
  if (!tier) return 'var(--rule)';
  return TIER_COLORS[tier.toUpperCase()] ?? 'var(--rule)';
}

/**
 * Ранг строкой. У Бездны это «12-3»: этаж и зал через дефис, потому что по отдельности они
 * ничего не значат, а через пробел выглядят как два разных числа.
 */
function formatEntryRank(entry: LeaderboardEntry): string {
  if (entry.tier === null) return 'без ранга';
  if (entry.scale === 'genshin-abyss') return `Бездна ${entry.tier}-${entry.division ?? '1'}`;
  return [entry.tier, entry.division].filter(Boolean).join(' ');
}

/**
 * Цвет плашки. У медалей и эмблем он свой — тот, что игроки знают наизусть. У этажей Бездны
 * своего цвета нет: HoYoverse их не раскрашивает, и придумывать двенадцать оттенков значило
 * бы выдумать шкалу, которой в игре нет. Поэтому берётся акцент дисциплины.
 */
function medalColor(entry: LeaderboardEntry): string {
  if (entry.scale === 'genshin-abyss') return 'var(--accent)';
  return tierColor(entry.tier);
}

const NAV = [
  { href: '/games', label: 'Игры' },
  { href: '/arcade', label: 'Аркада' },
  { href: '/studio', label: 'Студия' },
  { href: '/apps', label: 'Софт' },
] as const;

const TOURNAMENT_CORE_NAV = [
  { href: '/season', label: 'Сезон' },
  { href: '/hall', label: 'Зал славы' },
  { href: '/rules', label: 'Правила' },
] as const;

const TOURNAMENT_LEADERBOARD_NAV = [
  { href: '/leaderboard/dota2', label: 'Dota 2' },
  { href: '/leaderboard/deadlock', label: 'Deadlock' },
  { href: '/leaderboard/valorant', label: 'Valorant' },
  { href: '/leaderboard/genshin', label: 'Genshin' },
] as const;
// LoL и TFT в навигации нет, а маршруты у них остались рабочими нарочно: ссылки на эти
// лидерборды разошлись по чатам, и 404 на месте живой страницы — худший способ сказать
// «этой дисциплиной больше не занимаемся».

export interface PageChrome {
  /**
   * Что это за страница одной фразой. Уходит в описание и в карточку ссылки: ссылки на витрину
   * кидают в Discord, и без разметки там появляется пустой прямоугольник с адресом.
   */
  description?: string;
  /** Картинка для карточки ссылки. Берётся из арта дисциплины — он и так на странице. */
  image?: string;
  /**
   * Дисциплина страницы. Задаёт акцентный цвет и полосу арта — по ним видно, чья это
   * страница, до чтения заголовка. Без дисциплины берутся цвета сервера и смешанная полоса:
   * список турниров и зал славы не про одну игру, и назначать им главную было бы неверно.
   */
  game?: TournamentGame;
  /** Стиль конкретной страницы: правил, драфта. */
  head?: string;
  /** Какая ссылка в навигации сейчас открыта. */
  current?: string;
  /**
   * Турнир, изменения которого страница слушает вживую. Задан — страница подписывается на
   * `/api/live/t/:id` и перечитывает себя по сигналу, без F5.
   */
  live?: number;
  /** Приглушить и укоротить верхнюю полосу арта (для атласа и посадочных страниц планет). */
  compactBand?: boolean;
}

/**
 * Живое обновление страницы турнира. По сигналу страница перечитывает себя тем же адресом и
 * подменяет `<main>`: разметку собирает сервер тем же кодом, что и при открытии, и второй
 * отрисовки на клиенте, которая однажды разошлась бы с первой, нет.
 *
 * При переподключении страница перечитывается тоже: пока связи не было, изменения могли
 * случиться, а сигнал о них уже не придёт. Без JavaScript и без EventSource страница просто
 * остаётся обычной — обновляется по F5, как раньше.
 */
const LIVE_SCRIPT = `<script>
(function () {
  var id = document.body.getAttribute('data-live');
  if (!id || !('EventSource' in window) || !('DOMParser' in window)) return;
  var busy = false, again = false, opened = false;
  function refresh() {
    if (busy) { again = true; return; }
    busy = true;
    fetch(location.href, { cache: 'no-store', headers: { 'x-live': '1' } })
      .then(function (r) { return r.ok ? r.text() : null; })
      .then(function (html) {
        if (!html) return;
        var next = new DOMParser().parseFromString(html, 'text/html').querySelector('main');
        var current = document.querySelector('main');
        if (!next || !current) return;
        next.classList.add('swapped');
        current.replaceWith(next);
      })
      .catch(function () {})
      .then(function () { busy = false; if (again) { again = false; refresh(); } });
  }
  var source = new EventSource('/api/live/t/' + id);
  source.addEventListener('change', refresh);
  source.addEventListener('open', function () { if (opened) refresh(); opened = true; });
})();
</script>`;

/** Полоса игрового арта. Только для глаз — в дерево доступности не попадает. */
function band(images: readonly string[]): string {
  const panels = images
    .slice(0, 6)
    .map(
      (src, index) =>
        `<figure style="--delay:${index * 55}ms"><img src="${escape(src)}" alt="" loading="${
          index === 0 ? 'eager' : 'lazy'
        }" decoding="async"></figure>`,
    )
    .join('');
  return `<div class="band" aria-hidden="true">${panels}</div>`;
}

/**
 * Иконка страницы: акцентный ромб на цвете фона. Своя, а не запрос к серверу за файлом — на
 * вкладке без иконки браузер рисует пустой лист, и ссылка теряется среди прочих.
 */
function favicon(accent: string): string {
  // Атрибуты внутри SVG — на одинарных кавычках, и всё вместе кодируется. Двойные кавычки
  // закрыли бы HTML-атрибут раньше времени, и остаток разметки высыпался бы текстом на
  // страницу — именно это и происходило.
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'>` +
    `<rect width='32' height='32' fill='#101319'/>` +
    `<path d='M16 5l11 11-11 11L5 16z' fill='${accent}'/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Компактная полоса быстрого орбитального перелёта между планетами внизу страницы. */
function warpDock(currentGame?: TournamentGame, current?: string): string {
  const links = TOURNAMENT_GAMES.map((game) => {
    const color = GAME_IDENTITY[game].accent;
    const label = TOURNAMENT_GAME_LABELS[game];
    const here = game === currentGame && current === `/world/${game}` ? ' here' : '';
    return `<a class="worb${here}" href="/world/${game}" data-warp="1" data-accent="${color}" style="--pc:${color}"><i aria-hidden="true"></i>${escape(label)}</a>`;
  }).join('');
  const allHere = current === '/worlds' ? ' here' : '';
  return `<aside class="warp-dock" aria-label="Быстрый перелёт между планетами">
    <span class="lbl">Орбитальный прыжок</span>
    <div class="warp-orbs">
      <a class="worb${allHere}" href="/worlds" data-warp="1" data-accent="#3fd4e8" style="--pc:#3fd4e8"><i aria-hidden="true"></i>Все миры</a>
      ${links}
    </div>
  </aside>`;
}

export function page(title: string, body: string, chrome: PageChrome = {}): string {
  const identity = chrome.game ? GAME_IDENTITY[chrome.game] : null;
  const accent = identity?.accent ?? '#3fd4e8';
  const primaryNav = NAV.map(
    (item) =>
      `<a href="${item.href}"${chrome.current === item.href ? ' aria-current="page"' : ''}>${escape(item.label)}</a>`,
  ).join('');
  const renderDdLink = (item: { readonly href: string; readonly label: string }): string =>
    `<a href="${item.href}"${chrome.current === item.href ? ' aria-current="page"' : ''}>${escape(item.label)}</a>`;
  const isTournamentCurrent =
    TOURNAMENT_CORE_NAV.some((item) => item.href === chrome.current) ||
    TOURNAMENT_LEADERBOARD_NAV.some((item) => item.href === chrome.current) ||
    Boolean(chrome.current?.startsWith('/t/') || chrome.current?.startsWith('/leaderboard/'));
  const tournamentsDropdown = `<details class="nav-dd${isTournamentCurrent ? ' has-current' : ''}">
      <summary>Турниры</summary>
      <div class="nav-dd-menu" role="menu">
        ${TOURNAMENT_CORE_NAV.map(renderDdLink).join('')}
        <div class="nav-dd-sep" role="separator"></div>
        <span class="nav-dd-lbl">Лидерборды</span>
        ${TOURNAMENT_LEADERBOARD_NAV.map(renderDdLink).join('')}
      </div>
    </details>`;
  const nav = `${primaryNav}${tournamentsDropdown}`;

  const description =
    chrome.description ?? 'Турниры игрового сервера: сетки, драфт, ранги и зал славы.';
  // Картинка карточки — первая из полосы дисциплины: тот же арт, что и на самой странице.
  const image = chrome.image ?? identity?.band[0] ?? SERVER_BAND[0] ?? '';
  const bodyAttrs = [
    identity && chrome.game ? `style="--accent:${identity.accent}" data-world="${chrome.game}"` : '',
    chrome.compactBand ? 'class="band-compact"' : '',
    chrome.live ? `data-live="${chrome.live}"` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const inv = scanModelInventory();

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="${accent}">
<link rel="icon" href="${favicon(accent)}">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
${image ? `<meta property="og:image" content="${escape(image)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
${buildThreeImportMap(inv.hasLocalThree)}
<style>${STYLE}\n${AMBIENT_AND_TROPHY_CSS}</style>
${chrome.head ?? ''}
</head>
<body${bodyAttrs ? ` ${bodyAttrs}` : ''}>
${COSMOS_MARKUP}
<canvas id="ambientGL" class="ambient-gl" aria-hidden="true"></canvas>
<a class="skiplink" href="#main">К содержимому</a>
${band(identity?.band ?? SERVER_BAND)}
<div class="wrap">
  <header class="top">
    <a href="/" class="mark">Цитадель</a>
    <nav>${nav}</nav>
  </header>
  <main id="main">
${body}
  </main>
  ${warpDock(chrome.game, chrome.current)}
  <footer>
    <p>Ранги приходят из API игр и обновляются каждые полчаса. Показаны только подтверждённые привязки.</p>
    <p class="credit">${escape(identity?.credit ?? SERVER_CREDIT)}</p>
  </footer>
</div>
${chrome.live ? LIVE_SCRIPT : ''}
${COSMOS_SCRIPT}
<script>(function(){document.addEventListener('click',function(e){document.querySelectorAll('details.nav-dd[open]').forEach(function(d){if(!(e.target instanceof Node)||!d.contains(e.target))d.open=false;});});document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('details.nav-dd[open]').forEach(function(d){d.open=false;});});})();</script>
<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}</script>
<script type="module">${buildAmbientAndTrophyModule(inv.hasLocalThree)}</script>
</body>
</html>`;
}

const STATE_LABELS: Record<string, string> = {
  draft: 'черновик',
  registration: 'идёт регистрация',
  running: 'идёт',
  finished: 'завершён',
  cancelled: 'отменён',
};

/** Картинка дисциплины для карточки: первая из её полосы, чтобы список и шапка были из одного мира. */
function sigil(game: TournamentGame): string {
  return GAME_IDENTITY[game]?.band[0] ?? '';
}

/**
 * Согласование числительного с существительным. Без него получается «идёт 8 турнира» — та
 * мелочь, из-за которой страница читается как машинный перевод.
 */
function plural(count: number, one: string, few: string, many: string): string {
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 14) return many;
  const mod10 = count % 10;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function renderTournamentList(rows: (TournamentRow & { entrantCount: number })[]): string {
  if (rows.length === 0) {
    return `<h1>Пока пусто</h1>
<p class="lede">Бот объявляет турнир каждый день: сначала голосование по дисциплине, потом регистрация. Как только объявит — сетка появится здесь.</p>
<div class="empty"><p>Привязать игровой аккаунт можно уже сейчас — командой <code>/link</code> в Discord.</p>
<p>Тогда к первому турниру жеребьёвка разведёт фаворитов по разным половинам сетки.</p></div>`;
  }

  const cards = rows
    .map((row, index) => {
      const size = eventSize(row.entrantCount);
      const kind = row.state === 'running' || row.state === 'finished' ? EVENT_SIZE_LABELS[size] : 'турнир';
      const status =
        row.state === 'running'
          ? '<span class="live">идёт</span>'
          : `<span class="chip">${escape(STATE_LABELS[row.state] ?? row.state)}</span>`;
      const roster = row.entryMode === 'team' ? `по ${row.teamSize} в команде` : 'одиночки';
      const art = sigil(row.game);
      /**
       * Цвет дисциплины стоит только на метке слева, а не подменяет акцент всей карточки.
       * Акцент на странице один — иначе список рассыпается на разноцветные плитки, и глазу
       * не за что зацепиться. Метка при этом отвечает «какая игра» до чтения подписи.
       */
      const mark = GAME_IDENTITY[row.game]?.accent;
      // Лестница задержек: карточки появляются сверху вниз, как будто список наливается.
      return `<a class="card" href="/t/${row.id}" style="--delay:${index * 45}ms${mark ? `;--mark:${mark}` : ''}">
  <span class="sig">${art ? `<img src="${escape(art)}" alt="" loading="lazy" decoding="async">` : ''}</span>
  <span>
    <span class="name">${escape(row.name)}</span>
    <span class="meta">${escape(TOURNAMENT_GAME_LABELS[row.game] ?? row.game)} · ${escape(kind)} · ${row.entrantCount} уч. · ${escape(roster)}</span>
    <span class="tail">${status}</span>
  </span>
</a>`;
    })
    .join('\n');

  const live = rows.filter((row) => row.state === 'running').length;
  const lede =
    live > 0
      ? `Сейчас ${plural(live, 'идёт', 'идут', 'идут')} ${live} ${plural(live, 'турнир', 'турнира', 'турниров')}. Сетки обновляются по ходу вечера.`
      : 'Сетки, составы и результаты. Обновляется по ходу вечера.';

  return `<h1>Турниры</h1>
<p class="lede">${escape(lede)}</p>
${cards}`;
}

function roundTitle(round: number, rounds: number): string {
  if (round === rounds) return 'Финал';
  if (round === rounds - 1) return 'Полуфинал';
  if (round === rounds - 2) return '1/4';
  if (round === rounds - 3) return '1/8';
  return `Круг ${round}`;
}

const MATCH_NOTE: Record<string, string> = {
  reported: 'ждём подтверждения',
  disputed: 'разбирается',
  walkover: 'без игры',
  void: 'не проводится — некому спуститься',
};

/** Круги нижней сетки не делятся на «1/2» и «1/4»: в них сходятся упавшие с разных этажей. */
function lowerRoundTitle(round: number, rounds: number): string {
  if (round === rounds) return 'Финал низа';
  return `Круг ${round}`;
}

/**
 * Геометрия сетки считается здесь, а не в CSS: шаг круга удваивается с каждым кругом
 * (`PITCH * 2^(r-1)`), и центр матча — это `шаг * (позиция + 0.5)`. Зная это, связи между
 * кругами можно нарисовать точными путями, а не подгонять псевдоэлементами.
 */
export function renderBracket(view: {
  tournament: TournamentRow;
  entrants: EntrantRow[];
  matches: MatchRow[];
  /** Матчи, у которых есть драфт: над их карточкой — ссылка на полотно. */
  drafts?: ReadonlySet<number>;
}): string {
  const names = new Map<number, { name: string; seed: number | null }>();
  for (const entrant of view.entrants) names.set(entrant.id, { name: entrant.displayName, seed: entrant.seed });

  const active = view.entrants.filter((entrant) => entrant.withdrawnAt === null);
  const size = eventSize(active.length);

  const status =
    view.tournament.state === 'running'
      ? '<span class="live">идёт</span>'
      : `<span class="chip">${escape(STATE_LABELS[view.tournament.state] ?? view.tournament.state)}</span>`;

  const roster =
    view.tournament.entryMode === 'team' ? `по ${view.tournament.teamSize} в команде` : 'один на один';

  const head = `<p class="eyebrow">${escape(TOURNAMENT_GAME_LABELS[view.tournament.game] ?? view.tournament.game)} · ${escape(roster)}</p>
<h1>${escape(view.tournament.name)}</h1>
<p class="lede">${escape(EVENT_SIZE_LABELS[size])} · ${active.length} участников · ${status}</p>`;

  if (view.matches.length === 0) {
    const list = active
      .map(
        (entrant) => `<div class="card"><span><span class="name">${escape(entrant.displayName)}</span>
<span class="meta">${entrant.checkedInAt ? 'состав отмечен' : 'ждём отметки капитана'}</span></span></div>`,
      )
      .join('\n');
    return `${head}<h2>Участники</h2>
${list || '<div class="empty"><p>Ещё никто не записался. Команда собирается кнопкой в Discord.</p></div>'}`;
  }

  let step = 0;

  /** Карточка матча: две стороны, победитель подсвечен, состояние — подсказкой. */
  const card = (match: MatchRow, top: number): string => {
    const delay = `${(step += 1) * 45}ms`;

    const side = (id: number | null): string => {
      if (id === null) return `<div class="s tbd"><span class="nm">—</span></div>`;
      const entrant = names.get(id);
      const won = match.winnerEntrantId === id;
      const seed = entrant?.seed === null || entrant?.seed === undefined ? '' : `<span class="seed">${entrant.seed}</span>`;
      /**
       * Справа стоит счёт, если его вводили, и слово о состоянии, если нет. Цифра сильнее
       * слова «победа»: она отвечает и на «кто», и на «насколько». Придумывать её нельзя —
       * бот проверить счёт не может, поэтому у матчей без счёта остаётся слово.
       */
      const own = id === match.entrantAId ? match.scoreA : match.scoreB;
      const note =
        own !== null
          ? String(own)
          : won
            ? match.state === 'walkover'
              ? 'без игры'
              : 'победа'
            : '';
      return `<div class="s${won ? ' won' : ''}"><span class="nm">${seed}${escape(entrant?.name ?? `#${id}`)}</span><span class="sd">${escape(note)}</span></div>`;
    };

    const attention = match.state === 'reported' || match.state === 'disputed';
    const note = MATCH_NOTE[match.state];
    const title = note ? ` title="${escape(note)}"` : '';
    const classes = ['m', attention ? 'live-m' : '', match.state === 'void' ? 'dead-m' : '']
      .filter(Boolean)
      .join(' ');
    // Номер матча над карточкой. Без него организатору нечего вписать в `/match resolve`, а
    // зрителю — не найти матч, о котором пишут в Discord. Рядом — ссылка на драфт, если он есть.
    const draft = view.drafts?.has(match.id) ? ` · <a href="/draft/${match.id}">драфт</a>` : '';
    const label =
      match.state === 'void' ? '' : `<span class="mno" style="top:${top - 16}px">№${match.id}${draft}</span>`;
    return `${label}<div class="${classes}" style="top:${top}px;--delay:${delay}" data-match="${match.id}"${title}>${side(match.entrantAId)}${side(match.entrantBId)}</div>`;
  };

  /**
   * Одна сетка целиком. Шаг круга считается от числа матчей в нём, а не удвоением: в
   * нижней сетке круги идут парами одинаковой длины (4, 4, 2, 2, 1, 1), и формула
   * удвоения там разъехалась бы с реальными позициями. Для верхней сетки обе формулы
   * совпадают, потому что там число матчей и правда делится вдвое каждый круг.
   */
  const renderPart = (
    matches: MatchRow[],
    label: (round: number, rounds: number) => string,
  ): string => {
    const rounds = matches.reduce((max, match) => Math.max(max, match.round), 0);
    const countOf = (round: number): number =>
      Math.max(matches.filter((match) => match.round === round).length, 1);
    const totalH = PITCH * countOf(1);
    const centerOf = (round: number, slot: number): number =>
      (totalH / countOf(round)) * (slot + 0.5);

    const parts: string[] = [];
    for (let round = 1; round <= rounds; round += 1) {
      const cells = matches
        .filter((match) => match.round === round)
        .sort((a, b) => a.slot - b.slot)
        .map((match) => card(match, centerOf(round, match.slot) - MATCH_H / 2))
        .join('\n');

      parts.push(
        `<div class="col" style="height:${totalH}px"><span class="rlabel">${escape(label(round, rounds))}</span>${cells}</div>`,
      );

      if (round >= rounds) continue;

      const here = countOf(round);
      const next = countOf(round + 1);
      const paths: string[] = [];

      if (next === here) {
        // Круг не сужается: выживший едет прямо, а соперника ему привезут сверху.
        for (let slot = 0; slot < here; slot += 1) {
          const y = centerOf(round, slot);
          paths.push(
            `<path d="M0 ${y} H${LINK_W}" style="--len:${LINK_W};--delay:${slot * 60 + round * 120}ms"/>`,
          );
        }
      } else {
        // Пара схлопывается в одну: из центров двух матчей — в центр их общего родителя.
        for (let child = 0; child < next; child += 1) {
          const yA = centerOf(round, child * 2);
          const yB = centerOf(round, child * 2 + 1);
          const mid = LINK_W / 2;
          const len = Math.round(LINK_W + Math.abs(yB - yA));
          paths.push(
            `<path d="M0 ${yA} H${mid} V${yB} M${mid} ${(yA + yB) / 2} H${LINK_W}" style="--len:${len};--delay:${child * 60 + round * 120}ms"/>`,
          );
        }
      }

      parts.push(
        `<div class="links" style="height:${totalH}px"><svg viewBox="0 0 ${LINK_W} ${totalH}" preserveAspectRatio="none" aria-hidden="true">${paths.join('')}</svg></div>`,
      );
    }

    return `<div class="bracket"><div class="grid" style="min-height:${totalH}px">${parts.join('\n')}</div></div>`;
  };

  // Пьедестал после турнира: сетку читать умеют не все, а «кто победил» спрашивают все.
  // Показываем только у закрытого турнира — у идущего это было бы гаданием.
  const podium =
    view.tournament.state === 'finished' ? renderPodium(view.matches, names) : '';

  const upper = view.matches.filter((match) => match.bracket === 'upper');
  const lower = view.matches.filter((match) => match.bracket === 'lower');
  const grand = view.matches.find((match) => match.bracket === 'grand');
  const twoSided = lower.length > 0;

  const sections = [`<h2>${twoSided ? 'Верхняя сетка' : 'Сетка'}</h2>`, renderPart(upper, roundTitle)];

  if (twoSided) {
    sections.push(
      '<h2>Нижняя сетка</h2>',
      '<p class="lede">Сюда падает проигравший в верхней. Отсюда можно дойти до финала — выбывание только со второго поражения.</p>',
      renderPart(lower, lowerRoundTitle),
    );
  }

  if (grand) {
    sections.push(
      '<h2>Гранд-финал</h2>',
      '<p class="lede">Победитель верхней сетки против того, кто прошёл всю нижнюю.</p>',
      `<div class="bracket"><div class="grid" style="min-height:${PITCH}px"><div class="col" style="height:${PITCH}px">${card(grand, PITCH / 2 - MATCH_H / 2)}</div></div></div>`,
    );
  }

  return `${head}${podium}${sections.join('\n')}`;
}

/**
 * Пьедестал. Третье место показывается только там, где оно честно определено — при двойном
 * устранении. На выбывание полуфиналисты между собой не играли, и назначать одного из них
 * третьим значило бы выдумать результат, которого не было.
 *
 * Счёта здесь нет и быть не может: бот его не собирает. `/match report` спрашивает только
 * «кто победил», и придумывать счёт на странице означало бы показать то, чего никто не
 * вводил.
 */
function renderPodium(
  matches: MatchRow[],
  names: Map<number, { name: string; seed: number | null }>,
): string {
  const places = standingsOf(matches);
  if (places.championId === null) return '';

  const nameOf = (id: number | null): string =>
    id === null ? '—' : (names.get(id)?.name ?? `#${id}`);

  const rows = [
    { mark: '1', place: 'Чемпион', who: nameOf(places.championId), top: true },
    ...(places.runnerUpId !== null
      ? [{ mark: '2', place: 'Второе место', who: nameOf(places.runnerUpId), top: false }]
      : []),
    ...(places.thirdId !== null
      ? [{ mark: '3', place: 'Третье место', who: nameOf(places.thirdId), top: false }]
      : []),
  ];

  const semis =
    places.semifinalistIds.length > 0
      ? `<p class="lede" style="margin:.7rem 0 0">Полуфиналисты: ${places.semifinalistIds
          .map((id) => escape(nameOf(id)))
          .join(', ')}. Между собой они не играли, поэтому третьего места нет — и выдумывать его бот не станет.</p>`
      : '';

  return `<h2>Итог</h2>
<div class="podium">
${rows
  .map(
    (row, index) =>
      `<div class="pl${row.top ? ' first' : ''}" style="--delay:${index * 90}ms">
<span class="mk">${row.mark}</span>
<span class="who">${escape(row.who)}</span>
<span class="pn">${escape(row.place)}</span>
</div>`,
  )
  .join('\n')}
</div>${semis}`;
}

export interface LeaderboardEntry {
  displayName: string;
  mode: string;
  /** Нужна, чтобы понять, как ранг записать: «12-3» у Бездны и «Gold II» у остальных. */
  scale: RankScale;
  tier: string | null;
  division: string | null;
  points: number | null;
  /** Ранг введён игроком руками, а не получен из API. */
  claimed: boolean;
  score: number;
}

/**
 * Лидерборд показывает игровой ник и ранг, но не идентификатор Discord и не имя на
 * сервере. Ранг и ник игрок и так публикует в самой игре, а связка «этот Discord — этот
 * игровой аккаунт» приватна: публичная страница не должна становиться способом пробить
 * человека. Поэтому это таблица игровых аккаунтов, а не таблица людей.
 */
export function renderLeaderboard(game: TournamentGame, entries: LeaderboardEntry[]): string {
  const label = TOURNAMENT_GAME_LABELS[game] ?? game;

  const statsAction =
    game === 'deadlock'
      ? `\n<p><a class="btn" href="/deadlock/player" target="_top">Статистика игрока Deadlock →</a></p>`
      : game === 'genshin'
        ? `\n<p><a class="btn" href="/genshin/player" target="_top">Витрина Genshin по UID →</a></p>`
        : '';

  if (entries.length === 0) {
    return `<p class="eyebrow">Лидерборд</p>
<h1>${escape(label)}</h1>
<p class="lede">Таблица собирается из подтверждённых привязок.</p>${statsAction}
<div class="empty"><p>Пока ни одной привязки этой игры — или ранги ещё не подтянулись.</p>
<p>Привязка делается командой <code>/link</code> в Discord, дальше ранг обновляется сам.</p></div>`;
  }

  const rows = entries
    .map((entry, index) => {
      const rank = formatEntryRank(entry);
      const points = entry.points === null ? '' : String(entry.points);
      // Пометка обязательна: без неё заявленный ранг стоит в таблице как проверенный.
      const claimed = entry.claimed
        ? ' <span class="claimed" title="ранг указал сам игрок: подтвердить его в этой игре нечем">заявлено</span>'
        : '';
      const acctCell =
        game === 'deadlock'
          ? `<a href="/deadlock/player?q=${encodeURIComponent(entry.displayName)}" target="_top" title="Открыть статистику Deadlock">${escape(entry.displayName)}</a>`
          : escape(entry.displayName);
      return `<tr style="--delay:${index * 18}ms">
<td class="pos">${index + 1}</td>
<td class="acct">${acctCell}</td>
<td><span class="medal" style="--tc:${medalColor(entry)}">${escape(rank)}</span>${claimed}</td>
<td class="num">${escape(points)}</td>
</tr>`;
    })
    .join('\n');

  return `<p class="eyebrow">Лидерборд</p>
<h1>${escape(label)}</h1>
<p class="lede">Только подтверждённые привязки. Обновляется автоматически каждые полчаса.</p>${statsAction}
<div class="scroll"><table>
<thead><tr><th class="pos">#</th><th>Аккаунт</th><th>Ранг</th><th class="num">Очки</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>`;
}

/**
 * Зал славы: летопись сервера. Только командные результаты — они и есть публичное
 * событие. Кто стоял в составе, здесь не показывается: связка «этот человек — эта
 * команда» приватна ровно так же, как связка с игровым аккаунтом, а личные цифры
 * отдаёт `/stats` в Discord, где спрашивающий уже участник сервера.
 */
export function renderHall(
  finished: {
    id: number;
    name: string;
    game: TournamentGame;
    finishedAt: Date | null;
    champion: string | null;
    entrants: number;
    matches: number;
    /** Счёт решающего матча, победитель первым. Пусто, если счёт не вводили. */
    finalScore?: string | null;
  }[],
  titles: { name: string; titles: number }[],
  /** Чемпионы закрытых сезонов серии — выше турниров: это звание целого сезона. */
  seasons: { name: string; champion: string | null; closedAt: Date | null }[] = [],
): string {
  const seasonBlock =
    seasons.length === 0
      ? ''
      : `<h2>Чемпионы сезонов</h2>
<div class="scroll"><table>
<thead><tr><th>Сезон</th><th>Чемпион</th><th class="num">Закрыт</th></tr></thead>
<tbody>${seasons
          .map(
            (row, index) => `<tr style="--delay:${index * 18}ms">
<td class="acct">${escape(row.name)}</td>
<td class="champ">${row.champion ? escape(row.champion) : '<span class="dim">не определён</span>'}</td>
<td class="num">${row.closedAt ? escape(row.closedAt.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' })) : '—'}</td>
</tr>`,
          )
          .join('\n')}</tbody>
</table></div>`;

  const trophy = trophyHeroMarkup();

  if (finished.length === 0) {
    return `<h1>Зал славы</h1>
<p class="lede">Здесь остаётся то, что уже сыграно: чемпионы, даты, число участников.</p>
${trophy}
<div class="empty"><p>Ни один турнир пока не доигран до конца.</p>
<p>После первого финала эта страница перестанет быть пустой — и дальше будет только расти.</p></div>`;
  }

  const rows = finished
    .map((row, index) => {
      const when =
        row.finishedAt === null
          ? '—'
          : row.finishedAt.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });
      const champion = row.champion === null ? '<span class="dim">не определён</span>' : escape(row.champion);
      // Прочерк, а не пустота: пустая ячейка читается как «забыли», прочерк — как «не вводили».
      const score = row.finalScore ? escape(row.finalScore) : '<span class="dim">—</span>';
      return `<tr style="--delay:${index * 18}ms">
<td class="acct"><a href="/t/${row.id}">${escape(row.name)}</a></td>
<td>${escape(TOURNAMENT_GAME_LABELS[row.game] ?? row.game)}</td>
<td class="champ">${champion}</td>
<td class="num">${score}</td>
<td class="num">${row.entrants}</td>
<td class="num">${row.matches}</td>
<td class="num">${escape(when)}</td>
</tr>`;
    })
    .join('\n');

  const board = titles
    .map(
      (team, index) => `<tr style="--delay:${index * 18}ms">
<td class="pos">${index + 1}</td>
<td class="acct">${escape(team.name)}</td>
<td class="num">${team.titles}</td>
</tr>`,
    )
    .join('\n');

  return `<h1>Зал славы</h1>
<p class="lede">Что уже сыграно. Личные цифры — команда <code>/stats</code> в Discord.</p>
${trophy}
${seasonBlock}
${seasonBlock ? '<h2>Турниры</h2>' : ''}
<div class="scroll"><table>
<thead><tr><th>Турнир</th><th>Игра</th><th>Чемпион</th><th class="num">Финал</th><th class="num">Уч.</th><th class="num">Матчей</th><th class="num">Когда</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>
${
  board
    ? `<h2>Больше всех титулов</h2>
<p class="lede">По названию команды: состав собирается заново каждый раз, а название люди переносят из недели в неделю.</p>
<div class="scroll"><table>
<thead><tr><th class="pos">#</th><th>Команда</th><th class="num">Титулов</th></tr></thead>
<tbody>${board}</tbody>
</table></div>`
    : ''
}`;
}

export function renderNotFound(what: string): string {
  return `<h1>Не найдено</h1>
<div class="empty"><p>${escape(what)}</p></div>`;
}

/**
 * Таблица сезонной серии. Очки видны вместе с тем, из чего они сложились, — числом турниров и
 * титулов: таблица, которую нельзя пересчитать глазами, вызывает споры вместо интереса.
 */
export function renderSeason(input: {
  season: { name: string; startedAt: Date } | null;
  table: { name: string | null; points: number; tournaments: number; titles: number; best: number }[];
  bonus: number;
}): string {
  const trophy = trophyHeroMarkup();
  if (!input.season) {
    return `<h1>Сезон</h1>
<p class="lede">Сейчас сезон не идёт. Когда организатор начнёт его командой <code>/season start</code>, каждый доигранный турнир будет приносить очки всем, кто в нём играл.</p>
${trophy}`;
  }
  const since = input.season.startedAt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  // Равные по очкам, титулам и лучшему месту делят место: таблица не ставит одного выше молча.
  const places = sharedPlaces(input.table);
  const rows = input.table
    .map(
      (row, index) => `<tr style="--delay:${index * 18}ms">
<td class="pos">${places[index]}</td>
<td class="acct">${row.name ? escape(row.name) : '<span class="dim">игрок</span>'}</td>
<td class="num">${row.points}</td>
<td class="num">${row.tournaments}</td>
<td class="num">${row.titles > 0 ? row.titles : '<span class="dim">—</span>'}</td>
<td class="num">${row.best}</td>
</tr>`,
    )
    .join('\n');
  return `<p class="eyebrow">Сезонная серия · с ${escape(since)}</p>
<h1>${escape(input.season.name)}</h1>
<p class="lede">Каждый доигранный турнир приносит очки всем, кто играл: по одному за каждого, кого оставил позади, одно за участие и ${input.bonus} сверху за титул. В конце сезона лидер таблицы становится чемпионом сезона.</p>
${trophy}
${
  rows
    ? `<div class="scroll"><table>
<thead><tr><th class="pos">#</th><th>Игрок</th><th class="num">Очки</th><th class="num">Турниров</th><th class="num">Титулов</th><th class="num">Лучшее место</th></tr></thead>
<tbody>${rows}</tbody>
</table></div>`
    : '<div class="empty"><p>В этом сезоне ещё ни один турнир не доигран.</p></div>'
}`;
}

export interface PlayerView {
  name: string;
  record: {
    tournaments: number;
    titles: number;
    matchesPlayed: number;
    matchesWon: number;
    recent: { tournamentName: string; teamName: string; game: TournamentGame; finishedAt: Date | null; champion: boolean; matchesWon: number }[];
  };
  season: { name: string; place: number; points: number } | null;
  achievements: { title: string; description: string; earnedAt: Date }[];
  /** `null` — игрок ранги не показывает. */
  ranks: (LeaderboardEntry & { game: string })[] | null;
  /** Ники без рангов: игрок разрешил показать аккаунты, но не ранги. */
  accounts: { game: string; displayName: string }[] | null;
  /** Показывать ли ник аккаунта рядом с рангом: это отдельное согласие. */
  showAccounts: boolean;
}

/**
 * Карточка игрока — только для тех, кто открыл её сам (`/card on`). Турнирный след, место в
 * сезоне, достижения; ранги и игровые ники — если игрок на это согласился отдельно.
 */
export function renderPlayer(view: PlayerView): string {
  const r = view.record;
  const tiles = [
    { mark: String(r.titles), label: plural(r.titles, 'титул', 'титула', 'титулов'), top: r.titles > 0 },
    { mark: String(r.tournaments), label: plural(r.tournaments, 'турнир', 'турнира', 'турниров'), top: false },
    { mark: `${r.matchesWon}–${r.matchesPlayed - r.matchesWon}`, label: 'матчи: победы – поражения', top: false },
    ...(view.season
      ? [{ mark: `#${view.season.place}`, label: `сезон «${view.season.name}» · ${view.season.points} ${plural(view.season.points, 'очко', 'очка', 'очков')}`, top: false }]
      : []),
  ];
  const strip = `<div class="podium">
${tiles
  .map(
    (tile, index) => `<div class="pl stat${tile.top ? ' first' : ''}" style="--delay:${index * 90}ms">
<span class="mk">${escape(tile.mark)}</span>
<span class="pn">${escape(tile.label)}</span>
</div>`,
  )
  .join('\n')}
</div>`;

  const recent =
    r.recent.length === 0
      ? '<div class="empty"><p>Ни одного доигранного турнира пока нет — карточка заполнится после первого.</p></div>'
      : `<div class="scroll"><table>
<thead><tr><th>Турнир</th><th>Дисциплина</th><th>Команда</th><th class="num">Побед</th></tr></thead>
<tbody>${r.recent
          .map(
            (row, index) => `<tr style="--delay:${index * 18}ms">
<td class="acct">${escape(row.tournamentName)}</td>
<td>${escape(TOURNAMENT_GAME_LABELS[row.game] ?? row.game)}</td>
<td${row.champion ? ' class="champ"' : ''}>${escape(row.teamName)}${row.champion ? ' · чемпион' : ''}</td>
<td class="num">${row.matchesWon}</td>
</tr>`,
          )
          .join('\n')}</tbody>
</table></div>`;

  const achievements =
    view.achievements.length === 0
      ? ''
      : `<h2>Достижения</h2>
<div class="scroll"><table>
<thead><tr><th>Достижение</th><th>За что</th><th class="num">Когда</th></tr></thead>
<tbody>${view.achievements
          .map(
            (row, index) => `<tr style="--delay:${index * 18}ms">
<td class="acct">${escape(row.title)}</td>
<td class="dim">${escape(row.description)}</td>
<td class="num">${escape(row.earnedAt.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }))}</td>
</tr>`,
          )
          .join('\n')}</tbody>
</table></div>`;

  const ranks =
    view.ranks === null || view.ranks.length === 0
      ? ''
      : `<h2>Ранги</h2>
<div class="scroll"><table>
<thead><tr><th>Игра</th>${view.showAccounts ? '<th>Аккаунт</th>' : ''}<th>Ранг</th></tr></thead>
<tbody>${view.ranks
          .map((entry, index) => {
            const claimed = entry.claimed
              ? ' <span class="claimed" title="ранг указал сам игрок: подтвердить его в этой игре нечем">заявлено</span>'
              : '';
            return `<tr style="--delay:${index * 18}ms">
<td>${escape(entry.game)}</td>${view.showAccounts ? `<td class="acct">${escape(entry.displayName)}</td>` : ''}
<td><span class="medal" style="--tc:${medalColor(entry)}">${escape(formatEntryRank(entry))}</span>${claimed}</td>
</tr>`;
          })
          .join('\n')}</tbody>
</table></div>`;

  const accounts =
    view.ranks !== null || !view.accounts || view.accounts.length === 0
      ? ''
      : `<h2>Аккаунты</h2>
<div class="scroll"><table>
<thead><tr><th>Игра</th><th>Аккаунт</th></tr></thead>
<tbody>${view.accounts
          .map(
            (row, index) => `<tr style="--delay:${index * 18}ms">
<td>${escape(row.game)}</td>
<td class="acct">${escape(row.displayName)}</td>
</tr>`,
          )
          .join('\n')}</tbody>
</table></div>`;

  return `<p class="eyebrow">Карточка игрока</p>
<h1>${escape(view.name)}</h1>
<p class="lede">Турнирный след на этом сервере. Страницу открыл сам игрок и может закрыть её в любой момент.</p>
${strip}
<h2>Последние турниры</h2>
${recent}
${achievements}
${ranks}${accounts}`;
}
