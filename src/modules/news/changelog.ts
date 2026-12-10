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
 * Держим 4–6 коротких пунктов — без внутренних терминов и техдолга.
 */
export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    id: '2026.12.10-gigasuite-wrapped',
    date: '10.12.2026',
    title: 'GigaSuite v0.2, GigaWrapped и радар патчей',
    lead: 'Главное, что появилось на сервере и сайте:',
    highlights: [
      'GigaWrapped (`/wrapped`): итоги игрока и клуба как Spotify Wrapped — кликабельные слайды на сайте (`/wrapped`), PNG-постер для чата и авто-сводка каждый понедельник.',
      'GigaMeta Radar (`/meta`): свежий патч и главные сдвиги винрейта по Deadlock, Dota 2 и CS2 в 5 строках + авто-пост, как только выходит новое обновление.',
      'Новый каталог софта (`/apps`): минималистичные карточки с парой тезисов, а внутри каждой программы — живое интерактивное превью.',
      '14 программ GigaSuite v0.2: трекеры, клипы с двумя дорожками и автосжатием под Discord (10/25 МБ), 3D аим-разминка, пинг-радар, саундпад, сейф конфигов и счётчик круток Genshin.',
      '2D-разбор реплеев: в браузере теперь открываются Deadlock, Dota 2 и CS2 (с радарами 9 карт, гранатами, KAST% и рейтингом).',
      'Авто-новости после ребута: новые обновления теперь сами коротко приходят в выбранный чат команды.',
    ],
    links: [
      { label: 'Открыть софт', path: '/apps' },
      { label: 'GigaWrapped', path: '/wrapped' },
      { label: 'Мета Deadlock', path: '/deadlock/meta' },
    ],
    footer: 'Весь софт без вмешательства в игры · безопасно для античитов',
  },
];

export const LATEST_RELEASE: ReleaseNote = RELEASE_NOTES[0]!;
