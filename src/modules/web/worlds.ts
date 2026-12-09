import { VALORANT_MAPS } from '../tournaments/draft/pools.js';
import { TOURNAMENT_GAME_LABELS } from '../tournaments/games.js';
import type { TournamentGame, TournamentRow } from '../tournaments/schema.js';
import { GAME_IDENTITY, VALORANT_AGENT_FACES, deadlockHeroArt, dotaHeroArt, genshinCharacterArt } from './art.js';
import { escape, renderTournamentList } from './render.js';

/**
 * Обитаемые планеты — визуальная карта дисциплин сервера.
 *
 * Каждая активная игра представлена живым миром с собственной атмосферой (частицы задаёт
 * `cosmos.ts` через `data-world`), световыми оттенками, орбитальными кольцами, списком арен
 * или карт и галереей обитателей (героев, агентов, персонажей). Переходы между мирами помечены
 * `data-warp` — скрипт перехватывает обычный клик и запускает короткий гиперпрыжок.
 */

export interface WorldInhabitant {
  id: string;
  label: string;
  imageUrl?: string;
  subtitle?: string;
}

export interface WorldArena {
  name: string;
  tag: string;
  description: string;
  imageUrl?: string;
  altImageUrl?: string;
  accent?: string;
}

export interface PlanetSpec {
  game: TournamentGame;
  codename: string;
  sector: string;
  atmosphere: string;
  tagline: string;
  accent: string;
  secondary: string;
  coreDark: string;
  surface: string;
  ringTilt: number;
  formatLabel: string;
  draftSummary: string;
  inhabitantsLabel: string;
  inhabitantAspect: '3/4' | '16/9' | '2/1' | '1/1';
  arenasTitle: string;
  arenas: readonly WorldArena[];
  moons: readonly string[];
  /** Позиция на орбитальном экране (в процентах ширины/высоты) и базовый диаметр. */
  orbit: { x: number; y: number; size: number; delay: number };
}

/**
 * Полный актуальный список из 44 играбельных героев Deadlock (включая обновления
 * Six Heroes, Old Gods / New Blood и City Never Sleeps). Используется как запасной
 * витринный пул, когда справочник `assets.deadlock-api.com/v2/heroes` ещё не в кэше.
 * Сам бот в реальном драфте всегда тянет свежий JSON напрямую из API.
 */
const DEADLOCK_HERO_ENTRIES: readonly [string, string][] = [
  ['bull', 'Abrams'],
  ['fencer', 'Apollo'],
  ['baba', 'Baba'],
  ['bebop', 'Bebop'],
  ['punkgoat', 'Billy'],
  ['nano', 'Calico'],
  ['unicorn', 'Celeste'],
  ['deadpack', 'Deadman Danny'],
  ['doorman', 'Doorman'],
  ['drifter', 'Drifter'],
  ['sumo', 'Dynamo'],
  ['necro', 'Graves'],
  ['archer', 'Grey Talon'],
  ['haze', 'Haze'],
  ['astro', 'Holliday'],
  ['inferno', 'Infernus'],
  ['tengu', 'Ivy'],
  ['kelvin', 'Kelvin'],
  ['spectre', 'Lady Geist'],
  ['lash', 'Lash'],
  ['engineer', 'McGinnis'],
  ['vampirebat', 'Mina'],
  ['mirage', 'Mirage'],
  ['digger', 'Mo & Krill'],
  ['nurse', 'Nurse Harrow'],
  ['bookworm', 'Paige'],
  ['chrono', 'Paradox'],
  ['synth', 'Pocket'],
  ['ratking', 'Rat King'],
  ['familiar', 'Rem'],
  ['gigawatt', 'Seven'],
  ['shiv', 'Shiv'],
  ['werewolf', 'Silver'],
  ['magician', 'Sinclair'],
  ['chessmaster', 'Solomon'],
  ['priest', 'Venator'],
  ['frank', 'Victor'],
  ['hornet', 'Vindicta'],
  ['artist', 'Violet'],
  ['viscous', 'Viscous'],
  ['kali', 'Vyper'],
  ['warden', 'Warden'],
  ['wraith', 'Wraith'],
  ['yamato', 'Yamato'],
];

export const DEADLOCK_FALLBACK_HEROES: readonly WorldInhabitant[] = DEADLOCK_HERO_ENTRIES.map(([slug, label]) => ({
  id: slug,
  label,
  imageUrl: deadlockHeroArt(slug),
  subtitle: 'Обитатель Cursed Apple',
}));

export const DOTA_FALLBACK_HEROES: readonly WorldInhabitant[] = (
  [
    ['pudge', 'Pudge'],
    ['invoker', 'Invoker'],
    ['juggernaut', 'Juggernaut'],
    ['crystal_maiden', 'Crystal Maiden'],
    ['phantom_assassin', 'Phantom Assassin'],
    ['axe', 'Axe'],
    ['nevermore', 'Shadow Fiend'],
    ['rubick', 'Rubick'],
    ['earthshaker', 'Earthshaker'],
    ['storm_spirit', 'Storm Spirit'],
    ['queenofpain', 'Queen of Pain'],
    ['antimage', 'Anti-Mage'],
    ['marci', 'Marci'],
    ['muerta', 'Muerta'],
    ['ember_spirit', 'Ember Spirit'],
    ['void_spirit', 'Void Spirit'],
    ['lina', 'Lina'],
    ['lion', 'Lion'],
  ] as const
).map(([slug, label]) => ({
  id: slug,
  label,
  imageUrl: dotaHeroArt(slug),
  subtitle: 'Герой Dota 2',
}));

export const VALORANT_FALLBACK_AGENTS: readonly WorldInhabitant[] = (
  [
    ['add6443a-41bd-e414-f6ad-e58d267f4e95', 'Jett', 'Дуэлянт'],
    ['a3bfb853-43b2-7238-a4f1-ad90e9e46bcc', 'Reyna', 'Дуэлянт'],
    ['8e253930-4c05-31dd-1b6c-968525494517', 'Omen', 'Специалист'],
    ['320b2a48-4d9b-a075-30f1-1f93a9b638fa', 'Sova', 'Зачинщик'],
    ['1e58de9c-4950-5125-93e9-a0aee9f98746', 'Killjoy', 'Страж'],
    ['5f8d3a7f-467b-97f3-062c-13acf203c006', 'Breach', 'Зачинщик'],
    ['f94c3b30-42be-e959-889c-5aa313dba261', 'Raze', 'Дуэлянт'],
    ['22697a3d-45bf-8dd7-4fec-84a9e28c69d7', 'Chamber', 'Страж'],
    ['117ed9e3-49f3-6512-3ccf-0cada7e3823b', 'Cypher', 'Страж'],
    ['707eab51-4836-f488-046a-cda6bf494859', 'Viper', 'Специалист'],
    ['569fdd95-4d10-43ab-ca70-79becc718b46', 'Sage', 'Страж'],
    ['9f0d8ba9-4140-b941-57d3-a7ad57c6b417', 'Brimstone', 'Специалист'],
  ] as const
).map(([uuid, label, subtitle]) => ({
  id: uuid,
  label,
  imageUrl: `https://media.valorant-api.com/agents/${uuid}/killfeedportrait.png`,
  subtitle,
}));

export const GENSHIN_FALLBACK_CHARACTERS: readonly WorldInhabitant[] = (
  [
    ['Shougun', 'Райдэн'],
    ['Hutao', 'Ху Тао'],
    ['Zhongli', 'Чжун Ли'],
    ['Nahida', 'Нахида'],
    ['Furina', 'Фурина'],
    ['Ayaka', 'Аяка'],
    ['Neuvillette', 'Нёвиллет'],
    ['Arlecchino', 'Арлекино'],
    ['Kazuha', 'Кадзуха'],
    ['Yelan', 'Е Лань'],
    ['Mavuika', 'Мавуика'],
    ['Clorinde', 'Клоринда'],
    ['Navia', 'Навия'],
    ['Alhatham', 'Аль-Хайтам'],
    ['Xiao', 'Сяо'],
    ['Ganyu', 'Гань Юй'],
  ] as const
).map(([icon, label]) => ({
  id: icon.toLowerCase(),
  label,
  imageUrl: genshinCharacterArt(`UI_AvatarIcon_Side_${icon}`),
  subtitle: 'Персонаж Тейвата',
}));

export const PLANETS: readonly PlanetSpec[] = [
  {
    game: 'deadlock',
    codename: 'Cursed Apple',
    sector: 'Сектор 01 · Оккультный нуар',
    atmosphere: 'Сферы душ · сумрак мегаполиса',
    tagline: 'Ночной мегаполис под властью двух Покровителей. Уникальный двухволновый драфт 6×6 без единого повтора героев и автопроверка матчей по ID.',
    accent: GAME_IDENTITY.deadlock.accent,
    secondary: '#f5a623',
    coreDark: '#121a0b',
    surface:
      'radial-gradient(circle at 30% 26%, #e7ff99 0%, #b8d94e 24%, #4f6b22 54%, #182311 78%, #070b05 100%)',
    ringTilt: 71,
    formatLabel: '6×6 · 1×1',
    draftSummary: '2 волны: 4 бана, 12 уникальных героев',
    inhabitantsLabel: 'Герои',
    inhabitantAspect: '3/4',
    arenasTitle: 'Арена и стороны Покровителей',
    arenas: [
      {
        name: 'Amber Hand',
        tag: 'Сторона A · Первый ход',
        description: 'Открывает первую волну баном и первым пиком змейки 1-2-2-1. При проверке матча соответствует Team0.',
        imageUrl: deadlockHeroArt('inferno'),
        accent: '#f5a623',
      },
      {
        name: 'Sapphire Flame',
        tag: 'Сторона B · Контрпик',
        description: 'Забирает двойной ответный пик и открывает вторую волну мид-банов. При проверке матча соответствует Team1.',
        imageUrl: deadlockHeroArt('hornet'),
        accent: '#4da3ff',
      },
      {
        name: 'Проклятое яблоко',
        tag: 'Кастомное лобби · 6×6',
        description: 'Линии с зиплайнами, босс в центре и урна душ. Итог подтверждается соперником или мгновенно через deadlock_match.',
        imageUrl: deadlockHeroArt('haze'),
        accent: '#b8d94e',
      },
    ],
    moons: [deadlockHeroArt('inferno'), deadlockHeroArt('haze'), deadlockHeroArt('bull')],
    orbit: { x: 24, y: 36, size: 156, delay: 0 },
  },
  {
    game: 'dota2',
    codename: 'Расколотый Древний',
    sector: 'Сектор 02 · Вулканический разлом',
    atmosphere: 'Восходящие угли · жара разлома',
    tagline: 'Классическая арена Света и Тьмы. Командные серии 5×5 и дуэли на центральной линии 1×1 со сверкой матчей через OpenDota.',
    accent: GAME_IDENTITY.dota2.accent,
    secondary: '#ff4d2e',
    coreDark: '#1c0d07',
    surface:
      'radial-gradient(circle at 28% 28%, #ffcca3 0%, #e07a2f 26%, #873215 56%, #2a1009 80%, #0d0503 100%)',
    ringTilt: 75,
    formatLabel: '5×5 · 1×1',
    draftSummary: 'Баны + пики змейкой, сверка OpenDota',
    inhabitantsLabel: 'Герои',
    inhabitantAspect: '16/9',
    arenasTitle: 'Арены противостояния',
    arenas: [
      {
        name: 'Radiant vs Dire',
        tag: 'Основная карта · 5×5',
        description: 'По два бана на сторону и по пять героев змейкой. Протокол драфта остаётся открытым до конца турнира.',
        imageUrl: dotaHeroArt('invoker'),
        accent: '#e07a2f',
      },
      {
        name: 'Центральная линия',
        tag: 'Дуэль · 1×1 Solo Mid',
        description: 'Сокращённый драфт по одному бану и пику. В OpenDota матч подтверждается по привязанным Steam-аккаунтам.',
        imageUrl: dotaHeroArt('pudge'),
        accent: '#ff4d2e',
      },
    ],
    moons: [dotaHeroArt('pudge'), dotaHeroArt('invoker'), dotaHeroArt('juggernaut')],
    orbit: { x: 74, y: 31, size: 142, delay: -2.2 },
  },
  {
    game: 'valorant',
    codename: 'Зеркало Радианита',
    sector: 'Сектор 03 · Разлом Альфа / Омега',
    atmosphere: 'Осколки радианита · тактическая сетка',
    tagline: 'Планета-полигон со сколотым кольцом радианита. Двухфазный протокол: вето семи карт с планами сверху и следом пики агентов.',
    accent: GAME_IDENTITY.valorant.accent,
    secondary: '#4fe3f2',
    coreDark: '#1e090d',
    surface:
      'radial-gradient(circle at 30% 26%, #ffb3ba 0%, #ff4655 26%, #8d1b2c 56%, #280a12 80%, #0d0407 100%)',
    ringTilt: 67,
    formatLabel: '5×5 · 1×1',
    draftSummary: 'Фаза 1: вето карт · Фаза 2: агенты',
    inhabitantsLabel: 'Агенты',
    inhabitantAspect: '2/1',
    arenasTitle: 'Соревновательный пул карт (наведи для схемы)',
    arenas: VALORANT_MAPS.map((map) => ({
      name: map.label,
      tag: 'Вето карт · Bo1 / Bo3',
      description: 'В Bo1 баны идут до последней решающей карты; в Bo3 команды банят, выбирают по карте и сводят остаток к десайдеру.',
      ...(map.imageUrl ? { imageUrl: map.imageUrl } : {}),
      ...(map.iconUrl ? { altImageUrl: map.iconUrl } : {}),
      accent: '#ff4655',
    })),
    moons: [VALORANT_AGENT_FACES[0] ?? '', VALORANT_MAPS[0]?.imageUrl ?? '', VALORANT_AGENT_FACES[2] ?? ''].filter(Boolean),
    orbit: { x: 33, y: 74, size: 128, delay: -4.1 },
  },
  {
    game: 'genshin',
    codename: 'Небесный Тейват',
    sector: 'Сектор 04 · Архипелаг Селестии',
    atmosphere: 'Звёздные лепестки · потоки Анемо',
    tagline: 'Нефритовый мир под золотым кольцом астролябии. Забеги по Витой Бездне с бюджетом созвездий, оружием из Летописи и иммунами.',
    accent: GAME_IDENTITY.genshin.accent,
    secondary: '#f5dc8c',
    coreDark: '#091b16',
    surface:
      'radial-gradient(circle at 30% 26%, #b6ffe3 0%, #3fbf8f 26%, #186e54 56%, #0b2c23 80%, #04100d 100%)',
    ringTilt: 73,
    formatLabel: '1×1 Бездна',
    draftSummary: '3 бана, 8 персонажей, бюджет и иммуны',
    inhabitantsLabel: 'Персонажи',
    inhabitantAspect: '1/1',
    arenasTitle: 'Формат забега',
    arenas: [
      {
        name: 'Первая и вторая половины',
        tag: 'Витая Бездна · 4 + 4',
        description: 'Каждая сторона собирает восемь персонажей на обе половины этажа без повторений между отрядами.',
        imageUrl: genshinCharacterArt('UI_AvatarIcon_Furina'),
        accent: '#3fbf8f',
      },
      {
        name: 'Бюджет и иммуны',
        tag: 'Система очков сообщества',
        description: 'Четырёхзвёздочные бесплатны, лимитированный C0 и сигнатурка R1 добавляют очки. Иммунные герои защищены от бана.',
        imageUrl: genshinCharacterArt('UI_AvatarIcon_Hutao'),
        accent: '#f5dc8c',
      },
    ],
    moons: [
      genshinCharacterArt('UI_AvatarIcon_Side_Furina'),
      genshinCharacterArt('UI_AvatarIcon_Side_Hutao'),
      genshinCharacterArt('UI_AvatarIcon_Side_Shougun'),
    ],
    orbit: { x: 71, y: 72, size: 124, delay: -1.4 },
  },
];

export function planetByGame(game: string): PlanetSpec | null {
  return PLANETS.find((planet) => planet.game === game) ?? null;
}

export function fallbackInhabitants(game: TournamentGame): readonly WorldInhabitant[] {
  if (game === 'deadlock') return DEADLOCK_FALLBACK_HEROES;
  if (game === 'dota2') return DOTA_FALLBACK_HEROES;
  if (game === 'valorant') return VALORANT_FALLBACK_AGENTS;
  if (game === 'genshin') return GENSHIN_FALLBACK_CHARACTERS;
  return [];
}

function monogram(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  return label.slice(0, 2).toUpperCase();
}

export const WORLDS_STYLE = `
/* ── Орбитальная карта миров ─────────────────────────────────────────────────────────── */
.atlas-stage {
  position:relative; min-height:clamp(430px, 64vh, 620px); margin:.5rem 0 1.6rem;
  border:1px solid var(--rule); clip-path:polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px);
  background:
    radial-gradient(560px 380px at 50% 52%, rgba(63,212,232,.14), transparent 68%),
    radial-gradient(900px 520px at 20% 25%, rgba(184,217,78,.09), transparent 62%),
    radial-gradient(760px 460px at 82% 28%, rgba(224,122,47,.09), transparent 62%),
    rgba(8,11,18,.68);
  backdrop-filter:blur(8px); overflow:hidden;
  box-shadow:0 28px 70px -28px #000, inset 0 1px 0 rgba(255,255,255,.08);
}
.atlas-svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.atlas-svg ellipse { fill:none; stroke:rgba(160,188,230,.15); stroke-width:1; stroke-dasharray:5 7; }
.atlas-svg ellipse.solid { stroke-dasharray:none; stroke:rgba(160,188,230,.08); }
.atlas-core {
  position:absolute; left:50%; top:52%; width:54px; height:54px; margin:-27px 0 0 -27px;
  border-radius:50%; pointer-events:none;
  background:radial-gradient(circle, #fff 0%, #9df3ff 26%, rgba(63,212,232,.28) 60%, transparent 100%);
  box-shadow:0 0 60px 14px rgba(63,212,232,.35);
  animation:corePulse 4.6s ease-in-out infinite;
}
.atlas-core::after {
  content:''; position:absolute; inset:-24px; border-radius:50%;
  border:1px dashed rgba(157,243,255,.28); animation:spinSlow 26s linear infinite;
}
@keyframes corePulse { 0%,100%{transform:scale(1);opacity:.9} 50%{transform:scale(1.16);opacity:1} }
@keyframes spinSlow { to { transform:rotate(360deg); } }

.atlas-hud {
  position:absolute; left:1.25rem; top:1.1rem; right:1.25rem; z-index:4;
  display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; flex-wrap:wrap;
  pointer-events:none;
}
.atlas-hud .tag {
  font-family:var(--mono); font-size:.66rem; letter-spacing:.22em; text-transform:uppercase;
  color:var(--accent); background:rgba(8,12,20,.65); border:1px solid var(--rule); padding:.3rem .62rem;
  backdrop-filter:blur(8px);
}

/* Планета-узел в орбитальной карте. */
.pnode {
  position:absolute; left:var(--px); top:var(--py); transform:translate(-50%,-50%);
  display:flex; flex-direction:column; align-items:center; gap:.75rem; z-index:5;
  cursor:pointer; outline:none;
  animation:floatPlanet 6.6s ease-in-out infinite; animation-delay:var(--pdelay, 0s);
}
@keyframes floatPlanet {
  0%,100% { transform:translate(-50%, -50%) translateY(0px); }
  50% { transform:translate(-50%, -50%) translateY(-10px); }
}
.pnode:hover, .pnode:focus-visible { z-index:12; }
.pnode .globe-wrap {
  position:relative; width:var(--psize); height:var(--psize);
  transition:transform .45s var(--ease);
}
.pnode:hover .globe-wrap, .pnode:focus-visible .globe-wrap { transform:scale(1.12); }

/* 3D-затенённая сфера с атмосферой, вращающимися полосами и кольцами. */
.sphere {
  position:relative; width:100%; height:100%; border-radius:50%; overflow:hidden;
  background:var(--psurf);
  box-shadow:
    inset -26px -22px 46px rgba(2,4,8,.88),
    inset 10px 10px 26px color-mix(in srgb, var(--pc) 55%, #fff),
    0 0 46px -8px color-mix(in srgb, var(--pc) 62%, transparent),
    0 0 110px -28px color-mix(in srgb, var(--pc) 48%, transparent);
}
.sphere::before {
  content:''; position:absolute; inset:-20% -60%;
  background:
    repeating-linear-gradient(12deg, rgba(255,255,255,.07) 0 8px, transparent 8px 22px, rgba(0,0,0,.18) 22px 34px),
    radial-gradient(circle at 40% 50%, color-mix(in srgb, var(--psec) 42%, transparent) 0%, transparent 55%);
  mix-blend-mode:overlay;
  animation:driftBands 18s linear infinite;
}
.sphere::after {
  content:''; position:absolute; inset:0; border-radius:50%;
  background:radial-gradient(circle at 26% 24%, rgba(255,255,255,.28) 0%, transparent 38%, rgba(3,5,9,.64) 76%, rgba(2,3,6,.94) 100%);
  box-shadow:inset 0 0 0 1.5px color-mix(in srgb, var(--pc) 42%, transparent);
}
@keyframes driftBands { from { transform:translateX(0); } to { transform:translateX(28%); } }

.ring {
  position:absolute; left:50%; top:50%; width:168%; height:168%;
  transform:translate(-50%,-50%) rotate(-16deg) rotateX(var(--rtilt, 72deg));
  border-radius:50%; pointer-events:none;
  border:2px solid color-mix(in srgb, var(--pc) 55%, transparent);
  box-shadow:0 0 18px -4px color-mix(in srgb, var(--pc) 60%, transparent), inset 0 0 14px -6px color-mix(in srgb, var(--psec) 45%, transparent);
}
.ring.r2 {
  width:198%; height:198%; border-width:1px; border-style:dashed;
  border-color:color-mix(in srgb, var(--psec) 38%, transparent);
  transform:translate(-50%,-50%) rotate(11deg) rotateX(calc(var(--rtilt, 72deg) + 4deg));
}
.orbit-track {
  position:absolute; inset:-18%; border-radius:50%; pointer-events:none;
  animation:spinSlow var(--osp, 18s) linear infinite;
}
.moon {
  position:absolute; left:50%; top:0; width:30px; height:30px; margin:-15px 0 0 -15px;
  border-radius:50%; overflow:hidden; background:var(--sheet-solid);
  border:1.5px solid var(--pc); box-shadow:0 0 14px color-mix(in srgb, var(--pc) 70%, transparent);
  animation:counterSpin var(--osp, 18s) linear infinite;
}
.moon img { width:100%; height:100%; object-fit:cover; object-position:center 18%; display:block; }
@keyframes counterSpin { to { transform:rotate(-360deg); } }

.pnode .plabel {
  text-align:center; padding:.38rem .76rem;
  background:rgba(8,12,20,.8); backdrop-filter:blur(10px);
  border:1px solid color-mix(in srgb, var(--pc) 42%, var(--rule));
  clip-path:polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
  transition:border-color .22s, background .22s, box-shadow .22s;
}
.pnode:hover .plabel, .pnode:focus-visible .plabel {
  border-color:var(--pc); background:color-mix(in srgb, var(--pc) 16%, rgba(8,12,20,.92));
  box-shadow:0 0 24px -8px var(--pc);
}
.pnode .plabel b {
  display:block; font-family:var(--display); font-size:.82rem; letter-spacing:-.02em;
  text-transform:uppercase; color:var(--bone); white-space:nowrap;
}
.pnode .plabel span {
  display:block; font-family:var(--mono); font-size:.6rem; letter-spacing:.14em;
  text-transform:uppercase; color:var(--pc); white-space:nowrap;
}

.atlas-readout {
  position:absolute; left:1.25rem; right:1.25rem; bottom:1.05rem; z-index:4;
  display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;
  padding:.7rem 1rem; background:rgba(8,12,20,.78); backdrop-filter:blur(12px);
  border:1px solid var(--rule); font-family:var(--mono); font-size:.74rem;
}
.atlas-readout b { color:var(--bone); font-family:var(--display); font-size:.82rem; text-transform:uppercase; margin-right:.55rem; }
.atlas-readout .atm { color:var(--dim); }
.atlas-readout .hint { color:var(--accent); font-size:.66rem; letter-spacing:.16em; text-transform:uppercase; }

.planet-cards { display:grid; gap:.85rem; grid-template-columns:repeat(auto-fit, minmax(min(100%, 16.5rem), 1fr)); }
.pcard {
  position:relative; display:flex; flex-direction:column; gap:.55rem; padding:1.1rem 1.15rem 1.15rem;
  background:var(--sheet); backdrop-filter:blur(12px);
  border:1px solid var(--rule); clip-path:var(--panel); overflow:hidden;
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.06);
  transition:transform .28s var(--ease), border-color .24s, box-shadow .28s;
  animation:enter .5s var(--ease) both; animation-delay:var(--delay,0ms);
}
.pcard::before {
  content:''; position:absolute; inset:0 0 auto; height:2px; background:var(--pc);
  box-shadow:0 0 14px var(--pc); transform:scaleX(.28); transform-origin:left;
  transition:transform .36s var(--ease);
}
.pcard:hover { transform:translateY(-4px); border-color:var(--pc); box-shadow:0 22px 46px -22px #000, 0 0 30px -12px var(--pc); }
.pcard:hover::before { transform:scaleX(1); }
.pcard .head { display:flex; align-items:center; gap:.75rem; }
.pcard .mini {
  width:38px; height:38px; border-radius:50%; flex:0 0 auto; background:var(--psurf);
  box-shadow:inset -8px -6px 14px rgba(0,0,0,.8), 0 0 18px -4px var(--pc);
}
.pcard .title { font-family:var(--display); font-size:.98rem; font-weight:700; text-transform:uppercase; letter-spacing:-.03em; }
.pcard .code { font-family:var(--mono); font-size:.63rem; letter-spacing:.16em; text-transform:uppercase; color:var(--pc); }
.pcard p { margin:0; font-size:.84rem; color:var(--dim); line-height:1.45; }
.pcard .foot { margin-top:auto; padding-top:.55rem; border-top:1px solid rgba(130,152,188,.14);
  display:flex; justify-content:space-between; font-family:var(--mono); font-size:.66rem; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); }
.pcard .foot strong { color:var(--pc); font-weight:600; }

@media (max-width:760px) {
  .atlas-stage { min-height:360px; }
  .pnode .globe-wrap { width:calc(var(--psize) * .62); height:calc(var(--psize) * .62); }
  .moon { width:20px; height:20px; margin:-10px 0 0 -10px; }
  .pnode .plabel b { font-size:.68rem; }
  .pnode .plabel span { display:none; }
}

/* ── Посадочная страница планеты (/world/:game) ──────────────────────────────────────── */
.world-hero {
  position:relative; display:grid; grid-template-columns:minmax(0,1.15fr) minmax(240px,.85fr);
  gap:2rem 2.5rem; align-items:center; padding:1.6rem 0 2rem;
}
@media (max-width:860px) { .world-hero { grid-template-columns:1fr; text-align:left; } }
.world-actions { display:flex; gap:.65rem; flex-wrap:wrap; margin-top:1.25rem; }
.world-stats {
  display:grid; grid-template-columns:repeat(auto-fit, minmax(11rem, 1fr)); gap:.65rem;
  margin-top:1.5rem;
}
.wstat {
  background:var(--sheet); backdrop-filter:blur(12px); border:1px solid var(--rule);
  clip-path:var(--panel); padding:.72rem .9rem;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.06);
}
.wstat span { display:block; font-family:var(--mono); font-size:.61rem; letter-spacing:.18em; text-transform:uppercase; color:var(--dim); }
.wstat b { display:block; font-family:var(--mono); font-size:.86rem; color:var(--bone); margin-top:.18rem; }

.hero-planet {
  position:relative; width:min(340px, 74vw); height:min(340px, 74vw); margin:0 auto;
  display:grid; place-items:center; will-change:transform;
}
.hero-planet .sphere { width:68%; height:68%; }
.hero-planet .moon { width:44px; height:44px; margin:-22px 0 0 -22px; }
.hero-planet .aura {
  position:absolute; inset:2%; border-radius:50%; pointer-events:none;
  background:radial-gradient(circle, color-mix(in srgb, var(--pc) 32%, transparent) 0%, color-mix(in srgb, var(--psec) 14%, transparent) 44%, transparent 72%);
  filter:blur(14px); animation:corePulse 5.4s ease-in-out infinite;
}

.arenas { display:grid; gap:.9rem; grid-template-columns:repeat(auto-fit, minmax(min(100%, 17.5rem), 1fr)); }
.arena {
  position:relative; background:var(--sheet); backdrop-filter:blur(12px);
  border:1px solid var(--rule); clip-path:var(--panel); overflow:hidden;
  box-shadow:var(--shadow), inset 0 1px 0 rgba(255,255,255,.06);
  transition:transform .28s var(--ease), border-color .24s, box-shadow .28s;
  animation:enter .46s var(--ease) both; animation-delay:var(--delay,0ms);
}
.arena:hover { transform:translateY(-3px); border-color:var(--ac, var(--accent)); box-shadow:0 20px 42px -20px #000, 0 0 26px -12px var(--ac, var(--accent)); }
.arena .shot { position:relative; aspect-ratio:16/8.6; overflow:hidden; background:var(--sheet-solid); }
.arena .shot img { width:100%; height:100%; object-fit:cover; object-position:center 26%; transition:transform .5s var(--ease), opacity .32s; display:block; }
.arena .shot img.alt { position:absolute; inset:0; opacity:0; object-fit:contain; background:var(--ink-2); padding:5%; }
.arena:hover .shot img:not(.alt) { transform:scale(1.07); }
.arena:hover .shot img.alt { opacity:1; }
.arena .body { padding:.85rem 1rem 1rem; }
.arena .tag { font-family:var(--mono); font-size:.61rem; letter-spacing:.17em; text-transform:uppercase; color:var(--ac, var(--accent)); }
.arena h3 { font-size:1rem; margin:.18rem 0 .28rem; }
.arena p { margin:0; font-size:.83rem; color:var(--dim); }

/* Галерея обитателей планеты. */
.roster-bar { display:flex; align-items:center; gap:.7rem; flex-wrap:wrap; margin-bottom:1rem; }
.roster-search {
  flex:1 1 14rem; max-width:24rem; background:rgba(10,14,22,.82); color:var(--bone);
  border:1px solid var(--rule-hi); padding:.55rem .8rem; font-family:var(--mono); font-size:.82rem;
  backdrop-filter:blur(10px); transition:border-color .2s, box-shadow .2s;
}
.roster-search:focus { outline:none; border-color:var(--accent); box-shadow:0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent); }
.roster-count { font-family:var(--mono); font-size:.7rem; letter-spacing:.16em; text-transform:uppercase; color:var(--accent); }

.roster-grid {
  display:grid; gap:.65rem;
  grid-template-columns:repeat(auto-fill, minmax(108px, 1fr));
}
.roster-grid[data-aspect="16/9"] { grid-template-columns:repeat(auto-fill, minmax(154px, 1fr)); }
.roster-grid[data-aspect="2/1"] { grid-template-columns:repeat(auto-fill, minmax(146px, 1fr)); }
.being {
  position:relative; padding:0; text-align:left; color:inherit; font:inherit; cursor:pointer;
  background:var(--sheet); border:1px solid var(--rule); clip-path:var(--panel); overflow:hidden;
  transition:transform .26s var(--ease), border-color .22s, box-shadow .26s;
  animation:enter .4s var(--ease) both; animation-delay:var(--delay,0ms);
}
.being:hover, .being:focus-visible {
  transform:translateY(-4px) scale(1.02); border-color:var(--accent);
  box-shadow:0 16px 32px -14px #000, var(--glow); z-index:2;
}
.being .pic {
  position:relative; display:grid; place-items:center; overflow:hidden;
  aspect-ratio:var(--asp, 3/4);
  background:radial-gradient(circle at 50% 32%, color-mix(in srgb, var(--accent) 20%, #161d2b), #0b0f17);
}
.being .pic .mono-fb, .modal-art .mono-fb { font-family:var(--display); font-size:1.35rem; font-weight:800; color:var(--accent); opacity:.72; letter-spacing:-.04em; }
.being .pic img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 14%; transition:transform .45s var(--ease); }
.being .pic img.broken { display:none; }
.being:hover .pic img { transform:scale(1.08); }
.being .pic::after {
  content:''; position:absolute; inset:45% 0 0; pointer-events:none;
  background:linear-gradient(180deg, transparent, rgba(8,11,18,.88));
}
.being .nm {
  display:block; padding:.38rem .52rem .44rem; font-family:var(--mono); font-size:.71rem;
  font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}

/* Лайтбокс просмотра героя. */
.modal-bg {
  position:fixed; inset:0; z-index:80; display:grid; place-items:center; padding:1.2rem;
  background:rgba(4,6,11,.82); backdrop-filter:blur(16px);
  opacity:0; pointer-events:none; transition:opacity .24s ease;
}
.modal-bg.open { opacity:1; pointer-events:auto; }
.modal-card {
  width:min(540px, 100%); display:grid; grid-template-columns:minmax(140px, 196px) 1fr; gap:1.25rem;
  align-items:center; padding:1.2rem; background:#0f141f;
  border:1px solid var(--accent); clip-path:var(--panel);
  box-shadow:0 32px 80px -20px #000, var(--glow);
  transform:translateY(14px) scale(.96); transition:transform .3s var(--ease);
}
.modal-bg.open .modal-card { transform:none; }
@media (max-width:520px) { .modal-card { grid-template-columns:1fr; } }
.modal-art {
  position:relative; aspect-ratio:var(--asp, 3/4); overflow:hidden; display:grid; place-items:center;
  background:radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--accent) 26%, #161d2b), #090c12);
  border:1px solid var(--rule-hi);
}
.modal-art img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 15%; }
.modal-art img.broken { display:none; }
.modal-info .sub { font-family:var(--mono); font-size:.66rem; letter-spacing:.18em; text-transform:uppercase; color:var(--accent); }
.modal-info h3 { font-size:1.5rem; margin:.22rem 0 .45rem; }
.modal-info p { margin:0 0 1rem; font-size:.86rem; color:var(--dim); }
.modal-nav { display:flex; gap:.45rem; flex-wrap:wrap; }
`;

function sphereHtml(planet: PlanetSpec, moons: readonly string[], large = false): string {
  const orbiters = moons
    .slice(0, 3)
    .map((src, index) => {
      const speed = (large ? 22 : 16) + index * 7;
      const delay = -index * (speed / 3);
      return `<span class="orbit-track" style="--osp:${speed}s;animation-delay:${delay.toFixed(1)}s"><span class="moon" style="--osp:${speed}s;animation-delay:${delay.toFixed(1)}s"><img src="${escape(src)}" alt="" loading="lazy" decoding="async" onerror="this.style.display='none'"></span></span>`;
    })
    .join('');

  return `<span class="sphere" style="--psurf:${planet.surface};--pc:${planet.accent};--psec:${planet.secondary}"></span>
<span class="ring" style="--pc:${planet.accent};--psec:${planet.secondary};--rtilt:${planet.ringTilt}deg"></span>
<span class="ring r2" style="--pc:${planet.accent};--psec:${planet.secondary};--rtilt:${planet.ringTilt}deg"></span>
${orbiters}`;
}

export function renderAtlas(options: {
  counts?: Partial<Record<TournamentGame, { tournaments: number; inhabitants: number }>>;
  tournaments?: (TournamentRow & { entrantCount: number })[];
  standalone?: boolean;
}): string {
  const nodes = PLANETS.map((planet) => {
    const label = TOURNAMENT_GAME_LABELS[planet.game];
    const info = options.counts?.[planet.game];
    const totalBeings = info?.inhabitants ?? fallbackInhabitants(planet.game).length;
    return `<a class="pnode" href="/world/${planet.game}" data-warp="1" data-accent="${planet.accent}" data-title="${escape(label)}" data-atm="${escape(planet.codename)} · ${escape(planet.atmosphere)} · ${escape(planet.formatLabel)} · ${totalBeings} ${escape(planet.inhabitantsLabel.toLowerCase())}" style="--px:${planet.orbit.x}%;--py:${planet.orbit.y}%;--psize:${planet.orbit.size}px;--pdelay:${planet.orbit.delay}s;--pc:${planet.accent};--psec:${planet.secondary}">
  <span class="globe-wrap">${sphereHtml(planet, planet.moons)}</span>
  <span class="plabel"><b>${escape(label)}</b><span>${escape(planet.codename)} · ${escape(planet.formatLabel)}</span></span>
</a>`;
  }).join('\n');

  const cards = PLANETS.map((planet, index) => {
    const label = TOURNAMENT_GAME_LABELS[planet.game];
    const info = options.counts?.[planet.game];
    const totalBeings = info?.inhabitants ?? fallbackInhabitants(planet.game).length;
    const tCount = info?.tournaments ?? 0;
    return `<a class="pcard" href="/world/${planet.game}" data-warp="1" data-accent="${planet.accent}" style="--pc:${planet.accent};--psurf:${planet.surface};--delay:${index * 65}ms">
  <span class="head">
    <span class="mini" aria-hidden="true"></span>
    <span>
      <span class="code">${escape(planet.codename)}</span>
      <span class="title" style="display:block">${escape(label)}</span>
    </span>
  </span>
  <p>${escape(planet.tagline)}</p>
  <span class="foot"><span>${totalBeings} ${escape(planet.inhabitantsLabel.toLowerCase())} · ${tCount} турн.</span><strong>Перелёт →</strong></span>
</a>`;
  }).join('\n');

  const leadTitle = options.standalone ? 'Атлас миров' : 'Обитаемые миры';
  const listSection = options.tournaments ? `<section style="margin-top:2.4rem">${renderTournamentList(options.tournaments)}</section>` : '';

  return `<p class="eyebrow">Звёздная система сервера · 4 планеты</p>
<h1>${leadTitle}</h1>
<p class="lede">Каждая дисциплина — отдельная обитаемая планета со своей атмосферой, аренами, правилами драфта и героями. Выбери мир на орбите, чтобы совершить перелёт.</p>

<section class="atlas-stage" id="atlasStage" aria-label="Карта планет-дисциплин">
  <svg class="atlas-svg" viewBox="0 0 1200 640" preserveAspectRatio="none" aria-hidden="true">
    <ellipse cx="600" cy="332" rx="220" ry="118" class="solid" />
    <ellipse cx="600" cy="332" rx="355" ry="188" />
    <ellipse cx="600" cy="332" rx="495" ry="255" />
    <line x1="600" y1="0" x2="600" y2="640" stroke="rgba(160,188,230,.05)" />
    <line x1="0" y1="332" x2="1200" y2="332" stroke="rgba(160,188,230,.05)" />
  </svg>
  <div class="atlas-hud">
    <span class="tag">Навигатор орбит · нажми на планету</span>
    <span class="tag">Клавиши 1–4 — быстрый прыжок</span>
  </div>
  <div class="atlas-core" aria-hidden="true"></div>
  ${nodes}
  <div class="atlas-readout" id="atlasReadout">
    <div><b>Система активна</b><span class="atm">Наведи на планету — покажу атмосферу, формат и число обитателей.</span></div>
    <span class="hint">Гиперпрыжок готов</span>
  </div>
</section>

<div class="planet-cards">${cards}</div>
${listSection}

<script>
(function () {
  var readout = document.getElementById('atlasReadout');
  var nodes = Array.prototype.slice.call(document.querySelectorAll('.pnode'));
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  nodes.forEach(function (node) {
    var show = function () {
      if (!readout) return;
      readout.innerHTML = '<div><b>' + esc(node.dataset.title || '') + '</b><span class="atm">' + esc(node.dataset.atm || '') + '</span></div><span class="hint" style="color:' + esc(node.dataset.accent || '') + '">Высадиться →</span>';
    };
    node.addEventListener('mouseenter', show);
    node.addEventListener('focus', show);
  });
  document.addEventListener('keydown', function (event) {
    if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    var idx = Number(event.key) - 1;
    if (idx >= 0 && idx < nodes.length) {
      var target = nodes[idx];
      if (window.__warpTo) window.__warpTo(target.getAttribute('href'), target.dataset.accent);
      else location.href = target.getAttribute('href');
    }
  });
})();
</script>`;
}

export function renderPlanet(view: {
  planet: PlanetSpec;
  inhabitants: readonly WorldInhabitant[];
  tournaments: (TournamentRow & { entrantCount: number })[];
  liveDraftUrl?: string | null;
  sourceNote?: string;
}): string {
  const { planet, inhabitants } = view;
  const label = TOURNAMENT_GAME_LABELS[planet.game];
  const index = PLANETS.findIndex((item) => item.game === planet.game);
  const prev = PLANETS[(index - 1 + PLANETS.length) % PLANETS.length]!;
  const next = PLANETS[(index + 1) % PLANETS.length]!;

  const arenas = planet.arenas
    .map(
      (arena, i) => `<article class="arena" style="--ac:${arena.accent ?? planet.accent};--delay:${i * 55}ms">
  ${
    arena.imageUrl
      ? `<div class="shot"><img src="${escape(arena.imageUrl)}" alt="${escape(arena.name)}" loading="lazy" decoding="async" onerror="this.style.display='none'">${
          arena.altImageUrl ? `<img class="alt" src="${escape(arena.altImageUrl)}" alt="" loading="lazy" decoding="async">` : ''
        }</div>`
      : ''
  }
  <div class="body">
    <span class="tag">${escape(arena.tag)}</span>
    <h3>${escape(arena.name)}</h3>
    <p>${escape(arena.description)}</p>
  </div>
</article>`,
    )
    .join('\n');

  const beings = inhabitants
    .map(
      (being, i) => `<button type="button" class="being" data-idx="${i}" data-name="${escape(being.label.toLowerCase())}" style="--delay:${Math.min(i, 28) * 16}ms">
  <span class="pic"><span class="mono-fb" aria-hidden="true">${escape(monogram(being.label))}</span>${
    being.imageUrl
      ? `<img src="${escape(being.imageUrl)}" alt="${escape(being.label)}" loading="${i < 10 ? 'eager' : 'lazy'}" decoding="async" onerror="this.classList.add('broken')">`
      : ''
  }</span>
  <span class="nm">${escape(being.label)}</span>
</button>`,
    )
    .join('\n');

  const tourBlock =
    view.tournaments.length > 0
      ? renderTournamentList(view.tournaments)
      : `<h2>Турниры на планете</h2>
<div class="empty"><p>На орбите ${escape(label)} пока нет запущенных турниров.</p>
<p>Запустить в Discord: <code>/tournament create game:${escape(planet.game)}</code></p></div>`;

  const boot = JSON.stringify(
    inhabitants.map((item) => ({
      label: item.label,
      imageUrl: item.imageUrl ?? '',
      subtitle: item.subtitle ?? `${planet.inhabitantsLabel} · ${label}`,
      mono: monogram(item.label),
    })),
  ).replaceAll('<', '\\u003c');

  return `<section class="world-hero">
  <div>
    <p class="eyebrow">${escape(planet.sector)}</p>
    <h1>${escape(label)}</h1>
    <p class="lede">${escape(planet.tagline)}</p>
    <div class="world-actions">
      ${view.liveDraftUrl ? `<a class="cta" href="${escape(view.liveDraftUrl)}">Открыть драфт →</a>` : ''}
      <a class="cta ${view.liveDraftUrl ? 'ghost' : ''}" href="/leaderboard/${planet.game}">Лидерборд</a>
      <a class="cta ghost" href="/worlds" data-warp="1" data-accent="#3fd4e8">← Карта миров</a>
    </div>
    <div class="world-stats">
      <div class="wstat"><span>Планета</span><b>${escape(planet.codename)}</b></div>
      <div class="wstat"><span>Формат</span><b>${escape(planet.formatLabel)}</b></div>
      <div class="wstat"><span>Драфт</span><b>${escape(planet.draftSummary)}</b></div>
      <div class="wstat"><span>Атмосфера</span><b>${escape(planet.atmosphere)}</b></div>
    </div>
  </div>
  <div class="hero-planet" id="heroPlanet" style="--pc:${planet.accent};--psec:${planet.secondary}" aria-hidden="true">
    <span class="aura"></span>
    ${sphereHtml(planet, planet.moons, true)}
  </div>
</section>

<div style="display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap;margin-bottom:.6rem">
  <a class="chip" href="/world/${prev.game}" data-warp="1" data-accent="${prev.accent}">← ${escape(TOURNAMENT_GAME_LABELS[prev.game])} (${escape(prev.codename)})</a>
  <a class="chip" href="/world/${next.game}" data-warp="1" data-accent="${next.accent}">${escape(TOURNAMENT_GAME_LABELS[next.game])} (${escape(next.codename)}) →</a>
</div>

<h2>${escape(planet.arenasTitle)}</h2>
<div class="arenas">${arenas}</div>

<h2>${escape(planet.inhabitantsLabel)} на планете</h2>
<div class="roster-bar">
  <input class="roster-search" id="rosterSearch" placeholder="Поиск (${escape(planet.inhabitantsLabel.toLowerCase())}) — клавиша /" autocomplete="off">
  <span class="roster-count" id="rosterCount">${inhabitants.length} всего</span>
  ${view.sourceNote ? `<span class="chip">${escape(view.sourceNote)}</span>` : ''}
</div>
<div class="roster-grid" id="rosterGrid" data-aspect="${planet.inhabitantAspect}" style="--asp:${planet.inhabitantAspect}">${beings}</div>

<section style="margin-top:2.4rem">${tourBlock}</section>

<div class="modal-bg" id="beingModal" role="dialog" aria-modal="true" aria-labelledby="mbTitle">
  <div class="modal-card" style="--asp:${planet.inhabitantAspect}">
    <div class="modal-art"><span class="mono-fb" id="mbMono"></span><img id="mbImg" alt="" onerror="this.classList.add('broken')"></div>
    <div class="modal-info">
      <span class="sub" id="mbSub"></span>
      <h3 id="mbTitle"></h3>
      <p>${escape(label)} · ${escape(planet.codename)}. Доступен в пуле турнирного драфта на этой планете.</p>
      <div class="modal-nav">
        <button type="button" class="chip" id="mbPrev">← Пред.</button>
        <button type="button" class="chip" id="mbNext">След. →</button>
        <button type="button" class="chip" id="mbClose">Закрыть (Esc)</button>
      </div>
    </div>
  </div>
</div>

<script>
(function () {
  var items = ${boot};
  var prevHref = '/world/${prev.game}', prevAccent = '${prev.accent}';
  var nextHref = '/world/${next.game}', nextAccent = '${next.accent}';

  // Мягкий параллакс крупной планеты вслед за курсором.
  var globe = document.getElementById('heroPlanet');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (globe && !reduced) {
    var gx = 0, gy = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', function (e) {
      tx = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 26;
      ty = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * 18;
    }, { passive: true });
    (function loop() {
      gx += (tx - gx) * 0.06;
      gy += (ty - gy) * 0.06;
      globe.style.transform = 'translate3d(' + gx.toFixed(2) + 'px,' + gy.toFixed(2) + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  // Поиск по обитателям.
  var search = document.getElementById('rosterSearch');
  var count = document.getElementById('rosterCount');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('#rosterGrid .being'));
  if (search) {
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      buttons.forEach(function (btn) {
        var hide = q && (btn.dataset.name || '').indexOf(q) < 0;
        btn.hidden = !!hide;
        if (!hide) shown += 1;
      });
      if (count) count.textContent = q ? (shown + ' из ' + items.length) : (items.length + ' всего');
    });
  }

  // Лайтбокс карточки обитателя.
  var modal = document.getElementById('beingModal');
  var mbImg = document.getElementById('mbImg');
  var mbMono = document.getElementById('mbMono');
  var mbSub = document.getElementById('mbSub');
  var mbTitle = document.getElementById('mbTitle');
  var openIdx = -1;

  function showModal(idx) {
    if (!items.length || !modal) return;
    openIdx = (idx + items.length) % items.length;
    var item = items[openIdx];
    mbTitle.textContent = item.label;
    mbSub.textContent = item.subtitle;
    mbMono.textContent = item.mono;
    mbImg.classList.remove('broken');
    if (item.imageUrl) { mbImg.src = item.imageUrl; mbImg.alt = item.label; }
    else { mbImg.removeAttribute('src'); mbImg.classList.add('broken'); }
    modal.classList.add('open');
  }
  function closeModal() { openIdx = -1; if (modal) modal.classList.remove('open'); }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () { showModal(Number(btn.dataset.idx)); });
  });
  document.getElementById('mbPrev')?.addEventListener('click', function () { showModal(openIdx - 1); });
  document.getElementById('mbNext')?.addEventListener('click', function () { showModal(openIdx + 1); });
  document.getElementById('mbClose')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', function (e) {
    var typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (e.key === '/' && !typing && search) { e.preventDefault(); search.focus(); return; }
    if (openIdx >= 0) {
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowLeft') showModal(openIdx - 1);
      else if (e.key === 'ArrowRight') showModal(openIdx + 1);
      return;
    }
    if (typing) return;
    if (e.key === 'ArrowLeft') window.__warpTo ? window.__warpTo(prevHref, prevAccent) : (location.href = prevHref);
    if (e.key === 'ArrowRight') window.__warpTo ? window.__warpTo(nextHref, nextAccent) : (location.href = nextHref);
  });
})();
</script>`;
}
