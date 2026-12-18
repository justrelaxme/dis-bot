import { randomBytes } from 'node:crypto';

/** Идентификаторы всех мультиплеерных игр игрового хаба `/games`. */
export type PartyGameId =
  | 'codenames'
  | 'bunker'
  | 'mafia'
  | 'spy'
  | 'draw'
  | 'bluff'
  | 'wavelength'
  | 'quiz'
  | 'sigame'
  | 'music'
  | 'gartic'
  | 'bomb'
  | 'uno'
  | 'durak'
  | 'avalon'
  | 'whoami'
  | 'alias'
  | 'wordle'
  | 'battleship'
  | 'dub'
  | 'meme'
  | 'imposter'
  | 'tierlist'
  | 'poker'
  | 'monopoly'
  | 'karaoke'
  | 'framed';

export interface PartyGameCatalogMeta {
  readonly id: PartyGameId | 'krillion' | 'craft';
  readonly title: string;
  readonly subtitle: string;
  readonly tagline: string;
  readonly players: string;
  readonly duration: string;
  readonly emoji: string;
  readonly accent: string;
  readonly accent2: string;
  readonly gradient: string;
  readonly badge: string;
  readonly href: string;
  readonly minPlayers: number;
  readonly maxPlayers: number;
}

export const PARTY_GAME_CATALOG: readonly PartyGameCatalogMeta[] = [
  {
    id: 'codenames',
    title: 'Кодовые имена',
    subtitle: 'Codenames · 5×5',
    tagline: 'Капитаны дают ассоциации на 1 слово, команды вскрывают своих агентов и обходят чёрного убийцу.',
    players: '2–16 игроков',
    duration: '10–20 мин',
    emoji: '🕵️',
    accent: '#ff4d6d',
    accent2: '#38bdf8',
    gradient: 'linear-gradient(135deg, #2b0f22 0%, #101f3d 100%)',
    badge: 'Командная',
    href: '/games/codenames',
    minPlayers: 2,
    maxPlayers: 16,
  },
  {
    id: 'bunker',
    title: 'Бункер',
    subtitle: 'Выживание · Споры',
    tagline: 'Апокалипсис уже здесь. Вскрывай профессию, здоровье, багаж и спецкарты — убеди всех не выгнать тебя!',
    players: '3–12 игроков',
    duration: '15–30 мин',
    emoji: '☢️',
    accent: '#f59e0b',
    accent2: '#ef4444',
    gradient: 'linear-gradient(135deg, #2d1b07 0%, #240c10 100%)',
    badge: 'Хит Discord',
    href: '/games/bunker',
    minPlayers: 3,
    maxPlayers: 12,
  },
  {
    id: 'mafia',
    title: 'Мафия',
    subtitle: 'Город засыпает',
    tagline: 'Авто-ведущий без лишних забот: Мафия, Дон, Шериф, Доктор, Маньяк и Красотка. День, ночь и голосования.',
    players: '4–14 игроков',
    duration: '15–25 мин',
    emoji: '🎭',
    accent: '#a855f7',
    accent2: '#f43f5e',
    gradient: 'linear-gradient(135deg, #1f0e33 0%, #2b0a1a 100%)',
    badge: 'Авто-ведущий',
    href: '/games/mafia',
    minPlayers: 4,
    maxPlayers: 14,
  },
  {
    id: 'spy',
    title: 'Шпион',
    subtitle: 'Spyfall · 50+ локаций',
    tagline: 'Все знают тайную локацию и свою роль — кроме Шпиона. Задавайте хитрые вопросы и разоблачите чужака!',
    players: '3–12 игроков',
    duration: '5–10 мин',
    emoji: '🔍',
    accent: '#10b981',
    accent2: '#06b6d4',
    gradient: 'linear-gradient(135deg, #062820 0%, #092032 100%)',
    badge: 'Быстрая',
    href: '/games/spy',
    minPlayers: 3,
    maxPlayers: 12,
  },
  {
    id: 'draw',
    title: 'Крокодил',
    subtitle: 'Draw & Guess · Холст',
    tagline: 'Рисуй загаданное слово на живом холсте в реальном времени, пока друзья наперегонки угадывают в чате!',
    players: '2–12 игроков',
    duration: '10–15 мин',
    emoji: '🎨',
    accent: '#fb7185',
    accent2: '#facc15',
    gradient: 'linear-gradient(135deg, #2e1024 0%, #2d2308 100%)',
    badge: 'Рисовалка',
    href: '/games/draw',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'bluff',
    title: 'Блеф-Шоу',
    subtitle: 'Fibbage · Придумай ложь',
    tagline: 'Безумные реальные факты с пропуском. Выдумай самую правдоподобную ложь, чтобы друзья повелись!',
    players: '2–12 игроков',
    duration: '10–15 мин',
    emoji: '🤡',
    accent: '#ec4899',
    accent2: '#8b5cf6',
    gradient: 'linear-gradient(135deg, #2d0b24 0%, #1c103b 100%)',
    badge: 'Угар',
    href: '/games/bluff',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'wavelength',
    title: 'Длина Волны',
    subtitle: 'Wavelength · Телепатия',
    tagline: 'Телепат даёт 1 ассоциацию на шкале вроде «Кринж ↔ База», друзья крутят стрелку в поисках яблочка!',
    players: '2–12 игроков',
    duration: '10–15 мин',
    emoji: '📡',
    accent: '#22d3ee',
    accent2: '#818cf8',
    gradient: 'linear-gradient(135deg, #072638 0%, #171642 100%)',
    badge: 'На чтение мыслей',
    href: '/games/wavelength',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'quiz',
    title: 'Квиз-Баттл',
    subtitle: 'Скорость + Стрик',
    tagline: 'Динамичная викторина в стиле Kahoot: паки по играм (Dota/Deadlock/Genshin), кино, науке и эрудиции.',
    players: '1–16 игроков',
    duration: '5–10 мин',
    emoji: '⚡',
    accent: '#facc15',
    accent2: '#fb923c',
    gradient: 'linear-gradient(135deg, #2e2405 0%, #301606 100%)',
    badge: 'Соло / Друзья',
    href: '/games/quiz',
    minPlayers: 1,
    maxPlayers: 16,
  },
  {
    id: 'krillion',
    title: 'Krillion',
    subtitle: 'The Daily Dive',
    tagline: 'Викторина наоборот: называй самые редкие ответы, ныряй до 7 000м и рубись с друзьями со штрафом за совпадения!',
    players: '1–12 игроков',
    duration: '5 мин',
    emoji: '🦐',
    accent: '#38d9f0',
    accent2: '#f24d86',
    gradient: 'linear-gradient(135deg, #092b40 0%, #2d102b 100%)',
    badge: 'Ретро CRT',
    href: '/krillion',
    minPlayers: 1,
    maxPlayers: 12,
  },
  {
    id: 'sigame',
    title: 'Своя Игра',
    subtitle: 'SIGame Web + .siq паки',
    tagline: 'Табло 5×5, баззер на Пробел, «Кот в мешке», авто-ведущий и прямая загрузка любых .siq паков перетаскиванием!',
    players: '1–10 игроков',
    duration: '15–35 мин',
    emoji: '🎯',
    accent: '#60a5fa',
    accent2: '#fbbf24',
    gradient: 'linear-gradient(135deg, #0d1f47 0%, #2b2108 100%)',
    badge: 'Загрузка .siq',
    href: '/games/sigame',
    minPlayers: 1,
    maxPlayers: 10,
  },
  {
    id: 'music',
    title: 'Угадай мелодию',
    subtitle: 'Живые треки · Авто-плейлисты',
    tagline: 'Выбери жанр (рок, поп, рэп, аниме, OST игр) или впиши любого артиста — сервер сам подтянет реальную музыку!',
    players: '1–16 игроков',
    duration: '5–12 мин',
    emoji: '🎵',
    accent: '#f43f5e',
    accent2: '#a855f7',
    gradient: 'linear-gradient(135deg, #350920 0%, #1c0f3a 100%)',
    badge: 'Реальная музыка',
    href: '/games/music',
    minPlayers: 1,
    maxPlayers: 16,
  },
  {
    id: 'gartic',
    title: 'Сломанный телефон',
    subtitle: 'Gartic Phone · Цепочки',
    tagline: 'Напиши дикую фразу → друг её нарисует → следующий угадает → в финале угарный кинопоказ всех альбомов!',
    players: '2–12 игроков',
    duration: '10–20 мин',
    emoji: '📞',
    accent: '#c084fc',
    accent2: '#f472b6',
    gradient: 'linear-gradient(135deg, #270e3f 0%, #340e29 100%)',
    badge: 'Абсолютный угар',
    href: '/games/gartic',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'bomb',
    title: 'Бомба в словах',
    subtitle: 'BombParty · 8 секунд',
    tagline: 'Тикающая бомба летит по кругу: впиши слово с заданным слогом пока не рванула! Собери алфавит ради жизни.',
    players: '2–12 игроков',
    duration: '5–10 мин',
    emoji: '💣',
    accent: '#fb923c',
    accent2: '#ef4444',
    gradient: 'linear-gradient(135deg, #361705 0%, #360a0e 100%)',
    badge: 'Адреналин',
    href: '/games/bomb',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'uno',
    title: 'UNO Онлайн',
    subtitle: 'Карты · +2 / +4 Стэкинг',
    tagline: 'Яркая карточная заруба по ссылке: реверсы, пропуски, стэкинг +2/+4 и ловля тех, кто забыл крикнуть «UNO!»',
    players: '2–8 игроков',
    duration: '10–15 мин',
    emoji: '🃏',
    accent: '#ef4444',
    accent2: '#facc15',
    gradient: 'linear-gradient(135deg, #380b10 0%, #302405 100%)',
    badge: 'Карточная',
    href: '/games/uno',
    minPlayers: 2,
    maxPlayers: 8,
  },
  {
    id: 'durak',
    title: 'Дурак Онлайн',
    subtitle: 'Подкидной · Переводной',
    tagline: 'Классика на 36 карт для компании: козыри, подкидывание, перевод, «Бито» и вечное звание Дурака.',
    players: '2–6 игроков',
    duration: '10–20 мин',
    emoji: '♣️',
    accent: '#22c55e',
    accent2: '#14b8a6',
    gradient: 'linear-gradient(135deg, #072c18 0%, #072629 100%)',
    badge: 'Классика',
    href: '/games/durak',
    minPlayers: 2,
    maxPlayers: 6,
  },
  {
    id: 'avalon',
    title: 'Авалон',
    subtitle: 'Миссии · Мерлин и Ассасин',
    tagline: 'Социальная дедукция без выбывания: собирайте отряды в походы, вычисляйте предателей и спасайте Мерлина!',
    players: '4–10 игроков',
    duration: '15–25 мин',
    emoji: '🛡️',
    accent: '#818cf8',
    accent2: '#38bdf8',
    gradient: 'linear-gradient(135deg, #131642 0%, #09243a 100%)',
    badge: 'Без выбывания',
    href: '/games/avalon',
    minPlayers: 4,
    maxPlayers: 10,
  },
  {
    id: 'whoami',
    title: 'Кто я?',
    subtitle: 'Стикер на лоб',
    tagline: 'Все видят персонажа на твоём лбу — кроме тебя! Задавай да/нет вопросы в голосе и угадай, кто ты.',
    players: '2–12 игроков',
    duration: '10–15 мин',
    emoji: '🏷️',
    accent: '#f59e0b',
    accent2: '#ec4899',
    gradient: 'linear-gradient(135deg, #331e04 0%, #330d24 100%)',
    badge: 'Для голоса',
    href: '/games/whoami',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'alias',
    title: 'Алиас',
    subtitle: 'Объясни за 60 сек',
    tagline: 'Командная гонка: объясняй слова без однокоренных, свайпая «Угадали / Скип», с геймерским и обычным паками.',
    players: '2–16 игроков',
    duration: '10–15 мин',
    emoji: '🗣️',
    accent: '#14b8a6',
    accent2: '#84cc16',
    gradient: 'linear-gradient(135deg, #062b28 0%, #1c2d07 100%)',
    badge: 'Командная',
    href: '/games/alias',
    minPlayers: 2,
    maxPlayers: 16,
  },
  {
    id: 'wordle',
    title: 'Wordle-Дуэль',
    subtitle: '5 букв · Гонка на скорость',
    tagline: 'Одно тайное русское слово на всю комнату и 6 попыток — кто расшифрует первым, забирает раунд!',
    players: '1–12 игроков',
    duration: '5–10 мин',
    emoji: '🟩',
    accent: '#4ade80',
    accent2: '#eab308',
    gradient: 'linear-gradient(135deg, #0b2d16 0%, #2c2506 100%)',
    badge: 'Словесная',
    href: '/games/wordle',
    minPlayers: 1,
    maxPlayers: 12,
  },
  {
    id: 'battleship',
    title: 'Морской бой',
    subtitle: 'Дуэль 1v1 · Флот 10×10',
    tagline: 'Расставь корабли вручную или в 1 клик, кинь ссылку другу и топи его флот с залпами и взрывами!',
    players: '2 игрока',
    duration: '5–10 мин',
    emoji: '🚢',
    accent: '#0ea5e9',
    accent2: '#6366f1',
    gradient: 'linear-gradient(135deg, #06253c 0%, #141744 100%)',
    badge: 'Дуэль 1v1',
    href: '/games/battleship',
    minPlayers: 2,
    maxPlayers: 2,
  },
  {
    id: 'karaoke',
    title: 'Караоке-Клуб',
    subtitle: 'KTV · Минус / Бэки / Плюс',
    tagline: 'Ищи миллионы песен с синхронными субтитрами, пой по ролям или в рандом-эстафете с живым голосом и удалением вокала!',
    players: '1–8 игроков',
    duration: '5–20 мин',
    emoji: '🎤',
    accent: '#ec4899',
    accent2: '#22d3ee',
    gradient: 'linear-gradient(135deg, #2b0734 0%, #09213a 100%)',
    badge: 'Живой голос',
    href: '/games/karaoke',
    minPlayers: 1,
    maxPlayers: 8,
  },
  {
    id: 'dub',
    title: 'Студия Дубляжа',
    subtitle: 'Озвучка по ролям · ON AIR',
    tagline: 'Ищи видеоотрывки в сети или вставь YouTube/MP4, озвучь роли микрофоном с фильтрами голоса и смотри общую премьеру!',
    players: '1–8 игроков',
    duration: '10–20 мин',
    emoji: '🎬',
    accent: '#ef4444',
    accent2: '#f59e0b',
    gradient: 'linear-gradient(135deg, #2e0a12 0%, #261607 100%)',
    badge: 'Хит · Голос',
    href: '/games/dub',
    minPlayers: 1,
    maxPlayers: 8,
  },
  {
    id: 'meme',
    title: 'Мем-Битва',
    subtitle: 'Make It Meme · TikTok Хит',
    tagline: 'Хватай вирусный шаблон, накидывай угарную подпись пока тикает таймер — и оценивай шедевры друзей на шоу-показе!',
    players: '2–12 игроков',
    duration: '8–15 мин',
    emoji: '😂',
    accent: '#a3e635',
    accent2: '#f43f5e',
    gradient: 'linear-gradient(135deg, #1d2e08 0%, #340b1d 100%)',
    badge: 'Тренд TikTok',
    href: '/games/meme',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'imposter',
    title: 'Слово-Самозванец',
    subtitle: 'Word Imposter · 1 подсказка',
    tagline: 'Все знают тайное слово — кроме Самозванца! Дай тонкую подсказку в 1 слово, не спали тему и разоблачи вруна.',
    players: '3–12 игроков',
    duration: '5–12 мин',
    emoji: '🤫',
    accent: '#f43f5e',
    accent2: '#38bdf8',
    gradient: 'linear-gradient(135deg, #2d0914 0%, #0a1f36 100%)',
    badge: 'Вирусная',
    href: '/games/imposter',
    minPlayers: 3,
    maxPlayers: 12,
  },
  {
    id: 'tierlist',
    title: 'Тир-Лист Споров',
    subtitle: 'S → F · Угадай вкус друга',
    tagline: 'Расставляйте игры, еду, мемы и персонажей по тирам от S до F и выясняйте, у кого главный раздор в компании!',
    players: '2–12 игроков',
    duration: '8–15 мин',
    emoji: '🏆',
    accent: '#f59e0b',
    accent2: '#a855f7',
    gradient: 'linear-gradient(135deg, #321c05 0%, #240d3a 100%)',
    badge: 'Споры в войсе',
    href: '/games/tierlist',
    minPlayers: 2,
    maxPlayers: 12,
  },
  {
    id: 'poker',
    title: 'Покер Холдем',
    subtitle: 'Texas Hold’em · Блайнды',
    tagline: 'VIP-стол на 2–8 игроков: блайнды, Флоп/Тёрн/Ривер, чек, рейз, олл-ин, сайд-поты и точный подсчёт комбинаций.',
    players: '2–8 игроков',
    duration: '15–40 мин',
    emoji: '💎',
    accent: '#10b981',
    accent2: '#facc15',
    gradient: 'linear-gradient(135deg, #062b1f 0%, #2b2205 100%)',
    badge: 'Казино VIP',
    href: '/games/poker',
    minPlayers: 2,
    maxPlayers: 8,
  },
  {
    id: 'monopoly',
    title: 'Монополия Онлайн',
    subtitle: 'Улицы · Отели · Торги',
    tagline: 'Быстрая партия с бросками кубиков, скупкой районов, строительством отелей, карточками Шанс, тюрьмой и аукционами!',
    players: '2–6 игроков',
    duration: '15–30 мин',
    emoji: '🎩',
    accent: '#22c55e',
    accent2: '#ef4444',
    gradient: 'linear-gradient(135deg, #0b2c1a 0%, #2f0d12 100%)',
    badge: 'Настолка',
    href: '/games/monopoly',
    minPlayers: 2,
    maxPlayers: 6,
  },
  {
    id: 'framed',
    title: 'Кино / Аниме-Баттл',
    subtitle: 'Framed · 6 кадров',
    tagline: 'Угадай культовый фильм, сериал или аниме за 6 живых кадров быстрее друзей — подсказки жанра и года, автодополнение RU/EN!',
    players: '1–12 игроков',
    duration: '5–12 мин',
    emoji: '🎞️',
    accent: '#f59e0b',
    accent2: '#f43f5e',
    gradient: 'linear-gradient(135deg, #2e1805 0%, #300a1d 100%)',
    badge: 'FRAMED',
    href: '/games/framed',
    minPlayers: 1,
    maxPlayers: 12,
  },
  {
    id: 'craft',
    title: 'GigaCraft 3D',
    subtitle: '24/7 Воксельный мир в браузере',
    tagline: 'Постоянный 3D-мир сервера в WebGL 60 FPS: ломай и строй блоки вместе с друзьями 24/7 без лаунчера и модов!',
    players: '1–24 игрока',
    duration: 'Мир 24/7',
    emoji: '⛏️',
    accent: '#84cc16',
    accent2: '#06b6d4',
    gradient: 'linear-gradient(135deg, #162e08 0%, #072a36 100%)',
    badge: '3D Песочница 24/7',
    href: '/games/craft',
    minPlayers: 1,
    maxPlayers: 24,
  },
];

export const PARTY_GAMES_BY_ID: ReadonlyMap<PartyGameId, PartyGameCatalogMeta> = new Map(
  PARTY_GAME_CATALOG.filter(
    (g): g is PartyGameCatalogMeta & { id: PartyGameId } => g.id !== 'krillion' && g.id !== 'craft',
  ).map((g) => [g.id, g]),
);

export function isPartyGameId(raw: string): raw is PartyGameId {
  return PARTY_GAMES_BY_ID.has(raw as PartyGameId);
}

export const PARTY_AVATARS = ['🦊', '🐱', '🐼', '🐸', '🐙', '🦄', '👾', '🤖', '🐲', '🦉', '🦝', '🦈', '🐧', '🦁', '🐝', '🦐'] as const;
export const PARTY_COLORS = [
  '#ff4d6d',
  '#38bdf8',
  '#facc15',
  '#34d399',
  '#a855f7',
  '#fb923c',
  '#f472b6',
  '#22d3ee',
] as const;
export const PARTY_REACTIONS = ['🔥', '😂', '💀', '🤯', '👏', '👀', '❤️', '🤡'] as const;

export interface PartyPlayer {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  connectedCount: number;
  joinedAtMs: number;
}

export interface PartyPlayerPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  isHost: boolean;
  connected: boolean;
}

export interface PartyChatMsg {
  id: string;
  playerId: string;
  playerName: string;
  avatar: string;
  color: string;
  text: string;
  kind: 'chat' | 'system' | 'guess_ok' | 'guess_close';
  ts: number;
}

export interface PartySseClient {
  playerId: string | null;
  write(chunk: string): void;
  close(): void;
}

/**
 * Контракт, который реализует каждый игровой движок (Codenames, Bunker, Mafia, Spy, Draw, Bluff, Wavelength, Quiz).
 * Вся секретная информация хранится внутри `TState`, а наружу отдаётся ТОЛЬКО через `sanitizeForPlayer(state, playerId)`!
 */
export interface PartyGameEngine<TState = unknown> {
  readonly gameId: PartyGameId;
  createInitialState(): TState;
  onPlayersChanged?(state: TState, players: readonly PartyPlayer[], hostId: string | null): void;
  handleAction(
    state: TState,
    ctx: {
      playerId: string;
      isHost: boolean;
      players: readonly PartyPlayer[];
      hostId: string | null;
      action: string;
      payload: Record<string, unknown>;
      nowMs: number;
      pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void;
      broadcastCustom?: (event: string, data: unknown) => void;
    },
  ): { ok: true } | { ok: false; error: string; status?: number };
  /** Вызывается при входящем сообщении чата (например, для автоматического угадывания слова в Крокодиле!). */
  onChatMessage?(
    state: TState,
    ctx: {
      player: PartyPlayer;
      text: string;
      players: readonly PartyPlayer[];
      nowMs: number;
      pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void;
    },
  ): { intercept?: boolean; changed?: boolean } | void;
  /** Периодический тик (раз в 1 сек) для авто-таймеров фаз и раундов. Возвращает true, если состояние изменилось. */
  onTick?(
    state: TState,
    ctx: {
      players: readonly PartyPlayer[];
      nowMs: number;
      pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void;
    },
  ): boolean;
  /** Персональная проекция состояния для конкретного игрока — исключает утечку тайных ролей и карт! */
  sanitizeForPlayer(state: TState, playerId: string | null, players: readonly PartyPlayer[]): unknown;
}

export interface SwitchedRoomTarget {
  readonly gameId: PartyGameId;
  readonly roomId: string;
  readonly url: string;
  readonly title: string;
  readonly switchedAtMs: number;
}

export type ResolvedRoomCode =
  | {
      readonly foundActive: true;
      readonly gameId: PartyGameId;
      readonly roomId: string;
      readonly url: string;
      readonly title: string;
      readonly players: number;
    }
  | {
      readonly foundActive: false;
      readonly gameId: PartyGameId;
      readonly roomId: string;
      readonly url: string;
      readonly title: string;
    };

export interface PartyRoomSnapshot {
  gameId: PartyGameId;
  roomId: string;
  version: number;
  serverNowMs: number;
  hostId: string | null;
  players: PartyPlayerPublic[];
  chat: PartyChatMsg[];
  game: unknown;
  switchedTo?: SwitchedRoomTarget | null;
}

interface InternalPartyRoom {
  gameId: PartyGameId;
  roomId: string;
  version: number;
  hostId: string | null;
  hostGraceUntilMs?: number;
  players: Map<string, PartyPlayer>;
  chat: PartyChatMsg[];
  state: unknown;
  clients: Set<PartySseClient>;
  lastAccessMs: number;
  switchedTo?: SwitchedRoomTarget;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_RE = /^[A-Z0-9-]{3,20}$/;
const MAX_CHAT_HISTORY = 60;
const MAX_ROOMS_TOTAL = 500;
const IDLE_TTL_MS = 2 * 60 * 60_000;

const GAME_PREFIX: Record<PartyGameId, string> = {
  codenames: 'CDN',
  bunker: 'BNK',
  mafia: 'MAF',
  spy: 'SPY',
  draw: 'DRW',
  bluff: 'BLF',
  wavelength: 'WAV',
  quiz: 'QIZ',
  sigame: 'SIG',
  music: 'MUS',
  gartic: 'GAR',
  bomb: 'BMB',
  uno: 'UNO',
  durak: 'DRK',
  avalon: 'AVL',
  whoami: 'WHO',
  alias: 'ALS',
  wordle: 'WRD',
  battleship: 'SHP',
  dub: 'DUB',
  meme: 'MEM',
  imposter: 'IMP',
  tierlist: 'TIR',
  poker: 'PKR',
  monopoly: 'MON',
  karaoke: 'KAR',
  framed: 'FRM',
};

const PREFIX_TO_GAME_ID: ReadonlyMap<string, PartyGameId> = new Map(
  (Object.entries(GAME_PREFIX) as [PartyGameId, string][]).map(([id, prefix]) => [prefix, id]),
);

export function sanitizePartyRoomId(raw: string): string | null {
  const s = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  return ROOM_CODE_RE.test(s) ? s : null;
}

export function generatePartyRoomId(gameId: PartyGameId): string {
  const bytes = randomBytes(4);
  let tail = '';
  for (let i = 0; i < 4; i++) tail += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length]!;
  return `${GAME_PREFIX[gameId]}-${tail}`;
}

export function formatPartySse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

export function normalizeGuessText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`’.,:;!?()\-–—_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function editDistance(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const la = a.length;
  const lb = b.length;
  let prev = Array.from({ length: lb + 1 }, (_, i) => i);
  let curr = new Array<number>(lb + 1);
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      const v = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost);
      curr[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb]!;
}

function cleanNick(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 22) || 'Игрок';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPartyGameEngine = PartyGameEngine<any>;

export class PartyHubManager {
  private readonly engines = new Map<PartyGameId, AnyPartyGameEngine>();
  private readonly rooms = new Map<string, InternalPartyRoom>();
  private readonly tickTimer: ReturnType<typeof setInterval>;
  private readonly gcTimer: ReturnType<typeof setInterval>;

  constructor(engines: readonly AnyPartyGameEngine[]) {
    for (const e of engines) this.engines.set(e.gameId, e);
    this.tickTimer = setInterval(() => this.tickAllRooms(), 1_000);
    this.tickTimer.unref?.();
    this.gcTimer = setInterval(() => this.evictStale(), 5 * 60_000);
    this.gcTimer.unref?.();
  }

  destroy(): void {
    clearInterval(this.tickTimer);
    clearInterval(this.gcTimer);
    for (const room of this.rooms.values()) {
      for (const c of [...room.clients]) c.close();
      room.clients.clear();
    }
    this.rooms.clear();
  }

  hasGame(gameId: string): gameId is PartyGameId {
    return this.engines.has(gameId as PartyGameId);
  }

  getActiveStats(): Record<PartyGameId, { rooms: number; players: number }> {
    const out = {} as Record<PartyGameId, { rooms: number; players: number }>;
    for (const id of Object.keys(GAME_PREFIX) as PartyGameId[]) {
      out[id] = { rooms: 0, players: 0 };
    }
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (room.switchedTo) continue;
      if (now - room.lastAccessMs > 30 * 60_000 && room.clients.size === 0) continue;
      const online = [...room.players.values()].filter((p) => p.connectedCount > 0).length;
      if (online > 0 || room.players.size > 0) {
        out[room.gameId].rooms += 1;
        out[room.gameId].players += Math.max(online, room.players.size);
      }
    }
    return out;
  }

  private roomKey(gameId: PartyGameId, roomId: string): string {
    return `${gameId}:${roomId}`;
  }

  createRoom(gameId: PartyGameId): PartyRoomSnapshot {
    this.evictStale();
    let roomId = generatePartyRoomId(gameId);
    while (this.rooms.has(this.roomKey(gameId, roomId))) {
      roomId = generatePartyRoomId(gameId);
    }
    const room = this.initRoom(gameId, roomId);
    this.rooms.set(this.roomKey(gameId, roomId), room);
    return this.snapshotFor(room, null);
  }

  getOrCreateRoom(gameId: PartyGameId, rawRoomId: string, playerId: string | null = null): PartyRoomSnapshot | null {
    const roomId = sanitizePartyRoomId(rawRoomId);
    if (!roomId) return null;
    const key = this.roomKey(gameId, roomId);
    let room = this.rooms.get(key);
    if (!room) {
      this.evictStale();
      room = this.initRoom(gameId, roomId);
      this.rooms.set(key, room);
    }
    room.lastAccessMs = Date.now();
    return this.snapshotFor(room, playerId);
  }

  private initRoom(gameId: PartyGameId, roomId: string): InternalPartyRoom {
    const engine = this.engines.get(gameId);
    if (!engine) throw new Error(`Unknown party game: ${gameId}`);
    return {
      gameId,
      roomId,
      version: 1,
      hostId: null,
      players: new Map(),
      chat: [],
      state: engine.createInitialState(),
      clients: new Set(),
      lastAccessMs: Date.now(),
    };
  }

  private getRoom(gameId: PartyGameId, rawRoomId: string): InternalPartyRoom | null {
    const roomId = sanitizePartyRoomId(rawRoomId);
    if (!roomId) return null;
    const room = this.rooms.get(this.roomKey(gameId, roomId));
    if (!room) return null;
    room.lastAccessMs = Date.now();
    return room;
  }

  attachClient(gameId: PartyGameId, rawRoomId: string, client: PartySseClient): PartyRoomSnapshot | null {
    const roomId = sanitizePartyRoomId(rawRoomId);
    if (!roomId) return null;
    const key = this.roomKey(gameId, roomId);
    let room = this.rooms.get(key);
    if (!room) {
      room = this.initRoom(gameId, roomId);
      this.rooms.set(key, room);
    }
    room.clients.add(client);
    room.lastAccessMs = Date.now();
    if (client.playerId) {
      const p = room.players.get(client.playerId);
      if (p) {
        p.connectedCount += 1;
        this.broadcastState(room);
      }
    }
    return this.snapshotFor(room, client.playerId);
  }

  detachClient(gameId: PartyGameId, rawRoomId: string, client: PartySseClient): void {
    const room = this.getRoom(gameId, rawRoomId);
    if (!room) return;
    if (!room.clients.delete(client)) return;
    room.lastAccessMs = Date.now();
    if (client.playerId) {
      const p = room.players.get(client.playerId);
      if (p) {
        p.connectedCount = Math.max(0, p.connectedCount - 1);
        this.ensureHost(room);
        this.broadcastState(room);
      }
    }
  }

  joinPlayer(
    gameId: PartyGameId,
    rawRoomId: string,
    input: { playerId: string; name: string; avatar?: string | undefined; color?: string | undefined },
  ): { ok: true; snapshot: PartyRoomSnapshot } | { ok: false; error: string; status: number } {
    const roomId = sanitizePartyRoomId(rawRoomId);
    if (!roomId) return { ok: false, error: 'Некорректный код комнаты.', status: 404 };
    const key = this.roomKey(gameId, roomId);
    let room = this.rooms.get(key);
    if (!room) {
      room = this.initRoom(gameId, roomId);
      this.rooms.set(key, room);
    }
    const meta = PARTY_GAMES_BY_ID.get(gameId);
    const maxP = meta?.maxPlayers ?? 16;
    const pid = input.playerId.trim().slice(0, 48);
    if (!pid) return { ok: false, error: 'Отсутствует playerId.', status: 400 };

    const existing = room.players.get(pid);
    if (room.switchedTo) {
      return { ok: true, snapshot: this.snapshotFor(room, pid) };
    }
    if (existing) {
      existing.name = cleanNick(input.name);
      if (input.avatar && (PARTY_AVATARS as readonly string[]).includes(input.avatar)) existing.avatar = input.avatar;
      if (input.color && (PARTY_COLORS as readonly string[]).includes(input.color.toLowerCase())) {
        existing.color = input.color.toLowerCase();
      }
    } else {
      if (room.players.size >= maxP) {
        return { ok: false, error: `Комната заполнена (максимум ${maxP} игроков).`, status: 409 };
      }
      const idx = room.players.size;
      const hasSse = [...room.clients].some((c) => c.playerId === pid);
      const avatar =
        input.avatar && (PARTY_AVATARS as readonly string[]).includes(input.avatar)
          ? input.avatar
          : PARTY_AVATARS[idx % PARTY_AVATARS.length]!;
      const color =
        input.color && (PARTY_COLORS as readonly string[]).includes(input.color.toLowerCase())
          ? input.color.toLowerCase()
          : PARTY_COLORS[idx % PARTY_COLORS.length]!;
      room.players.set(pid, {
        playerId: pid,
        name: cleanNick(input.name),
        avatar,
        color,
        connectedCount: hasSse ? 1 : 0,
        joinedAtMs: Date.now(),
      });
      if (!room.hostId) room.hostId = pid;
    }

    this.ensureHost(room);
    const engine = this.engines.get(gameId)!;
    engine.onPlayersChanged?.(room.state, [...room.players.values()], room.hostId);
    this.broadcastState(room);
    return { ok: true, snapshot: this.snapshotFor(room, pid) };
  }

  dispatchAction(
    gameId: PartyGameId,
    rawRoomId: string,
    playerId: string,
    action: string,
    payload: Record<string, unknown>,
  ): { ok: true; snapshot: PartyRoomSnapshot } | { ok: false; error: string; status: number } {
    const room = this.getRoom(gameId, rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    if (!room.players.has(playerId)) return { ok: false, error: 'Сначала войди в комнату.', status: 403 };
    const engine = this.engines.get(gameId)!;
    const res = engine.handleAction(room.state, {
      playerId,
      isHost: room.hostId === playerId,
      players: [...room.players.values()],
      hostId: room.hostId,
      action,
      payload,
      nowMs: Date.now(),
      pushSystemChat: (text, kind = 'system') => this.pushChat(room, 'system', 'Ведущий', '✨', '#38bdf8', text, kind),
      broadcastCustom: (event, data) => this.broadcastEvent(room, event, data),
    });
    if (!res.ok) return { ok: false, error: res.error, status: res.status ?? 400 };
    this.broadcastState(room);
    return { ok: true, snapshot: this.snapshotFor(room, playerId) };
  }

  postChat(
    gameId: PartyGameId,
    rawRoomId: string,
    playerId: string,
    rawText: string,
  ): { ok: true } | { ok: false; error: string; status: number } {
    const room = this.getRoom(gameId, rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Сначала войди в комнату.', status: 403 };
    const text = rawText.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 180);
    if (!text) return { ok: false, error: 'Пустое сообщение.', status: 400 };

    const engine = this.engines.get(gameId)!;
    const hook = engine.onChatMessage?.(room.state, {
      player,
      text,
      players: [...room.players.values()],
      nowMs: Date.now(),
      pushSystemChat: (msg, kind = 'system') => this.pushChat(room, 'system', 'Ведущий', '✨', '#38bdf8', msg, kind),
    });

    if (!hook?.intercept) {
      this.pushChat(room, player.playerId, player.name, player.avatar, player.color, text, 'chat');
    }
    this.broadcastState(room);
    return { ok: true };
  }

  sendReaction(
    gameId: PartyGameId,
    rawRoomId: string,
    playerId: string,
    emoji: string,
  ): { ok: true } | { ok: false; error: string; status: number } {
    const room = this.getRoom(gameId, rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Игрок не в комнате.', status: 403 };
    if (!(PARTY_REACTIONS as readonly string[]).includes(emoji)) {
      return { ok: false, error: 'Недопустимая реакция.', status: 400 };
    }
    this.broadcastEvent(room, 'reaction', {
      playerId: player.playerId,
      playerName: player.name,
      avatar: player.avatar,
      color: player.color,
      emoji,
      ts: Date.now(),
    });
    return { ok: true };
  }

  switchRoomGame(
    fromGameId: PartyGameId,
    rawRoomId: string,
    playerId: string,
    targetGameId: PartyGameId,
  ): { ok: true; target: SwitchedRoomTarget } | { ok: false; error: string; status: number } {
    const room = this.getRoom(fromGameId, rawRoomId);
    if (!room) return { ok: false, error: 'Комната не найдена.', status: 404 };
    if (!room.players.has(playerId)) return { ok: false, error: 'Сначала войди в комнату.', status: 403 };
    if (room.hostId !== playerId) {
      return { ok: false, error: 'Только хост комнаты может сменить игру.', status: 403 };
    }
    if (targetGameId === fromGameId) {
      return { ok: false, error: 'Комната уже находится в этой игре.', status: 400 };
    }
    const targetEngine = this.engines.get(targetGameId);
    const targetMeta = PARTY_GAMES_BY_ID.get(targetGameId);
    if (!targetEngine || !targetMeta) {
      return { ok: false, error: 'Целевая игра не найдена.', status: 404 };
    }

    this.evictStale();
    const dashIdx = room.roomId.indexOf('-');
    const suffix = dashIdx >= 0 ? room.roomId.slice(dashIdx + 1) : '';
    const targetPrefix = GAME_PREFIX[targetGameId];
    const candidate = suffix ? sanitizePartyRoomId(`${targetPrefix}-${suffix}`) : null;

    let targetRoomId = candidate ?? '';
    if (!targetRoomId || this.rooms.has(this.roomKey(targetGameId, targetRoomId))) {
      targetRoomId = generatePartyRoomId(targetGameId);
      while (this.rooms.has(this.roomKey(targetGameId, targetRoomId))) {
        targetRoomId = generatePartyRoomId(targetGameId);
      }
    }

    const targetRoom = this.initRoom(targetGameId, targetRoomId);
    targetRoom.hostId = room.hostId;
    targetRoom.hostGraceUntilMs = Date.now() + 15_000;
    for (const p of room.players.values()) {
      targetRoom.players.set(p.playerId, {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        connectedCount: 0,
        joinedAtMs: p.joinedAtMs,
      });
    }
    this.rooms.set(this.roomKey(targetGameId, targetRoomId), targetRoom);

    targetEngine.onPlayersChanged?.(targetRoom.state, [...targetRoom.players.values()], targetRoom.hostId);
    const fromTitle = PARTY_GAMES_BY_ID.get(fromGameId)?.title ?? fromGameId;
    this.pushChat(
      targetRoom,
      'system',
      'Ведущий',
      '✨',
      '#38bdf8',
      `Хост переключил компанию из «${fromTitle}» в «${targetMeta.title}» (код ${targetRoomId}).`,
      'system',
    );

    const target: SwitchedRoomTarget = {
      gameId: targetGameId,
      roomId: targetRoomId,
      url: `/games/${targetGameId}/room/${targetRoomId}`,
      title: targetMeta.title,
      switchedAtMs: Date.now(),
    };
    room.switchedTo = target;
    this.broadcastEvent(room, 'room_switched', target);
    this.broadcastState(room);
    return { ok: true, target };
  }

  private resolveLiveRoom(start: InternalPartyRoom): InternalPartyRoom {
    let cur = start;
    const seen = new Set<string>([this.roomKey(cur.gameId, cur.roomId)]);
    for (let hops = 0; hops < 6 && cur.switchedTo; hops++) {
      const nextKey = this.roomKey(cur.switchedTo.gameId, cur.switchedTo.roomId);
      if (seen.has(nextKey)) break;
      const next = this.rooms.get(nextKey);
      if (!next) break;
      seen.add(nextKey);
      cur = next;
    }
    return cur;
  }

  findRoomByCode(rawCode: string): ResolvedRoomCode | null {
    const cleaned = rawCode
      .trim()
      .toUpperCase()
      .replace(/^#+/, '')
      .replace(/[^A-Z0-9-]/g, '');
    const cleanedCompact = cleaned.replace(/-/g, '');
    if (!cleanedCompact) return null;

    this.evictStale();
    const now = Date.now();
    const exactMatches: InternalPartyRoom[] = [];
    const suffixMatches: InternalPartyRoom[] = [];

    for (const room of this.rooms.values()) {
      if (room.clients.size === 0 && now - room.lastAccessMs > IDLE_TTL_MS) continue;
      const roomCompact = room.roomId.replace(/-/g, '');
      if (room.roomId === cleaned || roomCompact === cleanedCompact) {
        exactMatches.push(room);
        continue;
      }
      if (cleanedCompact.length >= 3 && cleanedCompact.length <= 6) {
        const dashIdx = room.roomId.indexOf('-');
        const suffix = dashIdx >= 0 ? room.roomId.slice(dashIdx + 1).replace(/-/g, '') : '';
        if (suffix && suffix === cleanedCompact) {
          suffixMatches.push(room);
        }
      }
    }

    const pickBestLive = (candidates: readonly InternalPartyRoom[]): InternalPartyRoom | null => {
      if (candidates.length === 0) return null;
      const liveRooms: InternalPartyRoom[] = [];
      const seen = new Set<string>();
      for (const c of candidates) {
        const live = this.resolveLiveRoom(c);
        if (live.clients.size === 0 && now - live.lastAccessMs > IDLE_TTL_MS) continue;
        const k = this.roomKey(live.gameId, live.roomId);
        if (seen.has(k)) continue;
        seen.add(k);
        liveRooms.push(live);
      }
      if (liveRooms.length === 0) return null;
      liveRooms.sort((a, b) => {
        const aOnline = a.clients.size > 0 ? 1 : 0;
        const bOnline = b.clients.size > 0 ? 1 : 0;
        if (aOnline !== bOnline) return bOnline - aOnline;
        const aPlayers = a.players.size > 0 ? 1 : 0;
        const bPlayers = b.players.size > 0 ? 1 : 0;
        if (aPlayers !== bPlayers) return bPlayers - aPlayers;
        return b.lastAccessMs - a.lastAccessMs;
      });
      return liveRooms[0] ?? null;
    };

    const matched = pickBestLive(exactMatches) ?? pickBestLive(suffixMatches);
    if (matched) {
      const meta = PARTY_GAMES_BY_ID.get(matched.gameId);
      return {
        foundActive: true,
        gameId: matched.gameId,
        roomId: matched.roomId,
        url: `/games/${matched.gameId}/room/${matched.roomId}`,
        title: meta?.title ?? matched.gameId,
        players: matched.players.size,
      };
    }

    if (cleanedCompact.length >= 6 && cleanedCompact.length <= 10) {
      const prefix = cleanedCompact.slice(0, 3);
      const rest = cleanedCompact.slice(3);
      const knownGameId = PREFIX_TO_GAME_ID.get(prefix);
      if (knownGameId && /^[A-Z0-9]{3,7}$/.test(rest)) {
        const normalizedRoomId = `${prefix}-${rest}`;
        const meta = PARTY_GAMES_BY_ID.get(knownGameId);
        return {
          foundActive: false,
          gameId: knownGameId,
          roomId: normalizedRoomId,
          url: `/games/${knownGameId}/room/${normalizedRoomId}`,
          title: meta?.title ?? knownGameId,
        };
      }
    }

    return null;
  }

  private pushChat(
    room: InternalPartyRoom,
    playerId: string,
    playerName: string,
    avatar: string,
    color: string,
    text: string,
    kind: PartyChatMsg['kind'],
  ): void {
    room.chat.push({
      id: randomBytes(4).toString('hex'),
      playerId,
      playerName,
      avatar,
      color,
      text,
      kind,
      ts: Date.now(),
    });
    if (room.chat.length > MAX_CHAT_HISTORY) {
      room.chat.splice(0, room.chat.length - MAX_CHAT_HISTORY);
    }
  }

  private ensureHost(room: InternalPartyRoom): void {
    const cur = room.hostId ? room.players.get(room.hostId) : undefined;
    if (
      cur &&
      (cur.connectedCount > 0 ||
        (room.hostGraceUntilMs !== undefined && Date.now() < room.hostGraceUntilMs) ||
        [...room.players.values()].every((p) => p.connectedCount === 0))
    ) {
      return;
    }
    const online = [...room.players.values()]
      .filter((p) => p.connectedCount > 0)
      .sort((a, b) => a.joinedAtMs - b.joinedAtMs);
    if (online[0]) {
      room.hostId = online[0].playerId;
      return;
    }
    const first = [...room.players.values()].sort((a, b) => a.joinedAtMs - b.joinedAtMs)[0];
    room.hostId = first ? first.playerId : null;
  }

  private snapshotFor(room: InternalPartyRoom, viewerId: string | null): PartyRoomSnapshot {
    const engine = this.engines.get(room.gameId)!;
    const rawPlayers = [...room.players.values()].sort((a, b) => a.joinedAtMs - b.joinedAtMs);
    const players: PartyPlayerPublic[] = rawPlayers.map((p) => ({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      isHost: room.hostId === p.playerId,
      connected: p.connectedCount > 0,
    }));
    return {
      gameId: room.gameId,
      roomId: room.roomId,
      version: room.version,
      serverNowMs: Date.now(),
      hostId: room.hostId,
      players,
      chat: [...room.chat],
      game: engine.sanitizeForPlayer(room.state, viewerId, rawPlayers),
      ...(room.switchedTo ? { switchedTo: room.switchedTo } : {}),
    };
  }

  /** Отправляет каждому SSE-клиенту ЕГО персонально отфильтрованное состояние (античит!). */
  private broadcastState(room: InternalPartyRoom): void {
    room.version += 1;
    room.lastAccessMs = Date.now();
    for (const client of [...room.clients]) {
      const snap = this.snapshotFor(room, client.playerId);
      client.write(formatPartySse('state', snap));
    }
  }

  private broadcastEvent(room: InternalPartyRoom, event: string, data: unknown): void {
    room.lastAccessMs = Date.now();
    const chunk = formatPartySse(event, data);
    for (const client of [...room.clients]) {
      client.write(chunk);
    }
  }

  private tickAllRooms(): void {
    const nowMs = Date.now();
    for (const room of this.rooms.values()) {
      if (room.switchedTo) continue;
      const engine = this.engines.get(room.gameId);
      if (!engine?.onTick) continue;
      if (room.players.size === 0) continue;
      const changed = engine.onTick(room.state, {
        players: [...room.players.values()],
        nowMs,
        pushSystemChat: (text, kind = 'system') => this.pushChat(room, 'system', 'Ведущий', '✨', '#38bdf8', text, kind),
      });
      if (changed) {
        this.broadcastState(room);
      }
    }
  }

  private evictStale(): void {
    const now = Date.now();
    for (const [k, room] of this.rooms) {
      if (room.clients.size === 0 && now - room.lastAccessMs > IDLE_TTL_MS) {
        this.rooms.delete(k);
      }
    }
    if (this.rooms.size > MAX_ROOMS_TOTAL) {
      const idle = [...this.rooms.entries()]
        .filter(([, r]) => r.clients.size === 0)
        .sort((a, b) => a[1].lastAccessMs - b[1].lastAccessMs);
      for (const [k] of idle) {
        if (this.rooms.size <= MAX_ROOMS_TOTAL) break;
        this.rooms.delete(k);
      }
    }
  }
}
