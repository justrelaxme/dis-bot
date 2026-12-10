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
    id: '2026.12.10-genshin-deadlock-pro',
    date: '10.12.2026',
    title: 'Крупный апдейт: Genshin, Deadlock, Тактики и GigaSuite',
    lead: 'Всё уже запущено — коротко о главном:',
    highlights: [
      'Genshin · точный CV и мини-Akasha: критмасса считается по точным роллам с переключателем `Сабстаты / + Корона / Весь персонаж`, плюс рейтинг сервера `/giakasha` (`/genshin/leaderboard`) и советник смолы/эликсира.',
      'Genshin · промокоды и фарм дня: авто-пост свежих кодов с кнопкой активации в 1 клик (`/gipromos`), `/gitoday` с книжками талантов под твою витрину и напоминания перед сбросом Бездны и Театра.',
      'Deadlock · яркие катки и ставки: бот сам отметит ап ранга, серию 5W+, KDA 10+ или мемный луз и откроет бесплатный тотализатор на живой паб соклановца за монеты сервера (`/dlbet`).',
      'Deadlock · баланс 6v6, графики и заметки: `/dlbalance` соберёт два равных состава прямо из твоего войса, `/deadlock/timeline` рисует прогресс за 30/90 дней, а `/dlnote` (`/deadlock/notes`) хранит метки Avoid/Nemesis.',
      'Командные комнаты: живая тактическая доска `/strat` (17 карт) и Watch-Party разбор видео / 2D-реплеев `/vod` с рисованием поверх паузы.',
      'GigaWrapped и 15 программ GigaSuite: итоги со слайдами `/wrapped`, радар патчей `/meta` и новый аудио-штурман **GigaVoice Co-Pilot** в минималистичном `/apps`.',
    ],
    links: [
      { label: 'Софт (15)', path: '/apps' },
      { label: 'Genshin · Сегодня', path: '/genshin/today' },
      { label: 'Тактики', path: '/strat' },
      { label: 'GigaWrapped', path: '/wrapped' },
    ],
    footer: 'Настроить авто-посты: /news toggle · безопасно для античитов',
  },
];

export const LATEST_RELEASE: ReleaseNote = RELEASE_NOTES[0]!;
