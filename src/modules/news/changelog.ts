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
    id: '2026.12.10-full-suite-launch',
    date: '10.12.2026',
    title: 'Большой запуск: GigaSuite v0.2, Wrapped, Тактики и VOD',
    lead: 'Всё уже работает — вот главное:',
    highlights: [
      'GigaStrat Board (`/strat`): живая тактическая доска по ссылке (Deadlock, Dota 2, 9 карт CS2, 6 карт Valorant) — стрелки, смоки, варды, фишки команд, слайды и живые курсоры.',
      'GigaVOD Room (`/vod`): совместный разбор видео и 2D-реплеев в одной комнате — общая пауза, замедление `0.25×`, рисование поверх кадра и таймкоды.',
      'GigaVoice Co-Pilot (15-я программа в `/apps`): тихий аудио-штурман в наушники с таймингами Dota 2 (GSI) и Deadlock + анти-тильт пауза после серии поражений.',
      'GigaWrapped (`/wrapped`): итоги игрока и клуба как Spotify Wrapped со слайдами, PNG-постером и авто-выпуском каждый понедельник.',
      'GigaMeta Radar (`/meta`): свежий патч и сдвиги винрейта по Deadlock, Dota 2 и CS2 в 5 строках + авто-анонсы новых патчей.',
      'Обновлённый `/apps`: чистые минималистичные карточки с живыми превью внутри + 14 обновлённых программ `v0.2` (клипы с 2 дорожками и сжатием под Discord, 3D аим-разминка, 2D CS2/Dota реплеи).',
    ],
    links: [
      { label: 'Софт (15)', path: '/apps' },
      { label: 'Тактики', path: '/strat' },
      { label: 'VOD-комната', path: '/vod' },
      { label: 'GigaWrapped', path: '/wrapped' },
    ],
    footer: 'Весь софт без вмешательства в игры · безопасно для античитов',
  },
];

export const LATEST_RELEASE: ReleaseNote = RELEASE_NOTES[0]!;
