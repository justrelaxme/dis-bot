export interface ReleaseLink {
  label: string;
  /** Относительный путь от `PUBLIC_BASE_URL` (например `/apps`) или полный `https://` URL. */
  path: string;
}

export interface ReleaseNote {
  /** Уникальный идентификатор релиза. Изменение id запускает разовый авто-пост после ребута. */
  id: string;
  date: string;
  title: string;
  lead: string;
  highlights: readonly string[];
  links?: readonly ReleaseLink[];
  footer?: string;
}

/**
 * Лента обновлений для людей: самый свежий релиз всегда стоит первым.
 * Держим короткие понятные пункты — без внутренних терминов и техдолга.
 */
export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    id: '2026.12.10-genshin-dps-good',
    date: '10.12.2026',
    title: 'Крупный апдейт: F2P→прем DPS, импорт GOOD JSON, архив Enka и топ артефактов',
    lead: 'Всё уже запущено — коротко о главном:',
    highlights: [
      'Genshin · F2P → прем DPS, ER-брекеты и 34 сигны: `Честный C0 · F2P` нормализует уровень, таланты и пушку под единый эталон + добавлен фильтр ER-брекетов в Мини-Akasha, приоритет `+1 среднего ролла` и калькулятор **Pull Value** (`C1/C2` vs `Сигна` vs недостающие `5★ саппорты`).',
      'Genshin · весь аккаунт через `GOOD JSON`, оптимизатор артефактов и **Бездна 2×4**: загружай файл из Inventory Kamera / Artiscan / Genshin Optimizer в `/genshin/builder`, оптимизируй 5 кусков под реальный DPS, копи прошлые витрины Enka с историей сборок и собирай 2 пачки без дублей на `/genshin/abyss`.',
      'Genshin · PNG-карточки персонажей (`1280×620` с радаром, роллами и `+1 ролл`), тронная витрина `/genshin/king`, топ артефактов клуба и точные названия всех 4pc сетов Enka.',
      'Genshin · промокоды и фарм дня: авто-пост свежих кодов с кнопкой активации в 1 клик (`/gipromos`), `/gitoday` с книжками талантов под твою витрину и напоминания перед сбросом Бездны и Театра.',
      'Deadlock · яркие катки и ставки: бот сам отметит ап ранга, серию 5W+, KDA 10+ или мемный луз и откроет бесплатный тотализатор на живой паб соклановца за монеты сервера (`/dlbet`).',
      'Deadlock · баланс 6v6, графики и заметки: `/dlbalance` соберёт два равных состава прямо из твоего войса, `/deadlock/timeline` рисует прогресс за 30/90 дней, а `/dlnote` (`/deadlock/notes`) хранит метки Avoid/Nemesis.',
      'Командные комнаты: живая тактическая доска `/strat` (17 карт) и Watch-Party разбор видео / 2D-реплеев `/vod` с рисованием поверх паузы.',
      'GigaWrapped и 15 программ GigaSuite: итоги со слайдами `/wrapped`, радар патчей `/meta` и новый аудио-штурман **GigaVoice Co-Pilot** в минималистичном `/apps`.',
    ],
    links: [
      { label: 'Конструктор пачек', path: '/genshin/builder' },
      { label: 'Софт (15)', path: '/apps' },
      { label: 'Genshin · Сегодня', path: '/genshin/today' },
      { label: 'Тактики', path: '/strat' },
      { label: 'GigaWrapped', path: '/wrapped' },
    ],
    footer: 'Настроить авто-посты: /news toggle · безопасно для античитов',
  },
];

export const LATEST_RELEASE: ReleaseNote = RELEASE_NOTES[0]!;
