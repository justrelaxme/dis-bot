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
 * Держим 3–5 коротких пунктов — без внутренних терминов и техдолга.
 */
export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    id: '2026.12.10-gigasuite-v0.2',
    date: '10.12.2026',
    title: 'Обновили сайт и выкатили GigaSuite v0.2',
    lead: 'Главное, что уже можно потыкать и скачать:',
    highlights: [
      'Новый каталог софта: `/apps` стал чистым и лёгким — карточка с парой тезисов, а внутри каждой программы живое превью прямо в браузере.',
      '14 программ GigaSuite v0.2: трекеры, клиперы, разбор реплеев, пинг-радар с серверами Valve, саундпад для Discord, менеджер конфигов и трекер круток Genshin с калькулятором шансов.',
      'Аим-разминка прокачана: добавили 3D-камеру и три новых режима — Pasu, Target Switching и тест реакции.',
      'Клипы без лагов: запись с двумя дорожками (игра + микрофон) и автосжатие под лимит Discord (10 / 25 МБ).',
      '2D-разбор реплеев в браузере: теперь не только Deadlock и Dota 2, но и CS2 — с радарами 9 карт, гранатами, KAST% и рейтингом.',
      'Авто-новости в Discord: после каждого крупного обновления бот сам принесёт короткую сводку сюда.',
    ],
    links: [
      { label: 'Открыть софт', path: '/apps' },
      { label: '2D Dota', path: '/dota/replay' },
      { label: '2D CS2', path: '/cs2/replay' },
    ],
    footer: 'Весь софт без вмешательства в игры · безопасно для античитов',
  },
];

export const LATEST_RELEASE: ReleaseNote = RELEASE_NOTES[0]!;
