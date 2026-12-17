import {
  editDistance,
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type ImposterPhase =
  | 'lobby'
  | 'hints'
  | 'discussion'
  | 'voting'
  | 'imposter_guess'
  | 'reveal'
  | 'finished';

export type ImposterMode = 'classic' | 'undercover';
export type ImposterOutcome = 'civilians' | 'imposter_escape' | 'imposter_steal';

export interface ImposterWordPair {
  readonly id: string;
  readonly word: string;
  readonly decoy: string;
  readonly category: ImposterCategory;
}

export const IMPOSTER_CATEGORIES = [
  'Игры',
  'Еда',
  'Фильмы и Аниме',
  'Места',
  'Животные',
  'Интернет и Мемы',
  'Знаменитости',
  'Вещи',
] as const;

export type ImposterCategory = (typeof IMPOSTER_CATEGORIES)[number];

function makePairs(category: ImposterCategory, prefix: string, items: readonly [string, string][]): ImposterWordPair[] {
  return items.map(([word, decoy], idx) => ({
    id: `${prefix}-${idx + 1}`,
    word,
    decoy,
    category,
  }));
}

export const IMPOSTER_WORD_BANK: readonly ImposterWordPair[] = [
  ...makePairs('Игры', 'gm', [
    ['Dota 2', 'League of Legends'],
    ['Minecraft', 'Terraria'],
    ['Counter-Strike', 'Valorant'],
    ['GTA V', 'Cyberpunk 2077'],
    ['Ведьмак 3', 'Skyrim'],
    ['Genshin Impact', 'Honkai: Star Rail'],
    ['Among Us', 'Goose Goose Duck'],
    ['Fortnite', 'PUBG'],
    ['Apex Legends', 'Overwatch'],
    ['Brawl Stars', 'Clash Royale'],
    ['Roblox', 'Garry’s Mod'],
    ['Elden Ring', 'Dark Souls'],
    ['Hollow Knight', 'Celeste'],
    ['Stardew Valley', 'Animal Crossing'],
    ['The Sims', 'InZOI'],
    ['World of Warcraft', 'Lineage 2'],
    ['Half-Life', 'Portal'],
    ['Left 4 Dead', 'Dead by Daylight'],
    ['Phasmophobia', 'Lethal Company'],
    ['Mortal Kombat', 'Tekken'],
    ['FIFA', 'NBA 2K'],
    ['Need for Speed', 'Forza Horizon'],
    ['Tetris', 'Сапёр'],
    ['Шахматы', 'Нарды'],
  ]),
  ...makePairs('Еда', 'fd', [
    ['Шаурма', 'Бургер'],
    ['Пицца', 'Хачапури'],
    ['Пельмени', 'Хинкали'],
    ['Суши', 'Онигири'],
    ['Борщ', 'Солянка'],
    ['Оливье', 'Селёдка под шубой'],
    ['Картошка фри', 'Наггетсы'],
    ['Доширак', 'Рамен'],
    ['Блины', 'Оладьи'],
    ['Сырники', 'Запеканка'],
    ['Мороженое', 'Молочный коктейль'],
    ['Шоколад', 'Нутелла'],
    ['Арбуз', 'Дыня'],
    ['Кофе', 'Какао'],
    ['Кола', 'Энергетик'],
    ['Хот-дог', 'Корн-дог'],
    ['Плов', 'Паэлья'],
    ['Шашлык', 'Стейк'],
    ['Круассан', 'Пончик'],
    ['Попкорн', 'Чипсы'],
    ['Сгущёнка', 'Мёд'],
    ['Квас', 'Компот'],
    ['Тирамису', 'Чизкейк'],
    ['Том Ям', 'Фо Бо'],
  ]),
  ...makePairs('Фильмы и Аниме', 'mv', [
    ['Пикачу', 'Соник'],
    ['Наруто', 'Саске'],
    ['Гарри Поттер', 'Фродо Бэггинс'],
    ['Шрек', 'Кунг-фу Панда'],
    ['Человек-паук', 'Бэтмен'],
    ['Железный человек', 'Тор'],
    ['Дарт Вейдер', 'Танос'],
    ['Джокер', 'Харли Квинн'],
    ['Атака Титанов', 'Токийский гуль'],
    ['Тетрадь Смерти', 'Код Гиас'],
    ['Ван Пис', 'Блич'],
    ['Магическая битва', 'Человек-бензопила'],
    ['Клинок рассекающий демонов', 'Моя геройская академия'],
    ['ДжоДжо', 'Ванпанчмен'],
    ['Унесённые призраками', 'Ходячий замок'],
    ['Матрица', 'Начало'],
    ['Интерстеллар', 'Марсианин'],
    ['Джек Воробей', 'Индиана Джонс'],
    ['Игра в кальмара', 'Алиса в Пограничье'],
    ['Во все тяжкие', 'Острые козырьки'],
    ['Рик и Морти', 'Гравити Фолз'],
    ['Симпсоны', 'Южный Парк'],
    ['Смешарики', 'Фиксики'],
    ['Титаник', 'Аватар'],
  ]),
  ...makePairs('Места', 'pl', [
    ['Пляж', 'Аквапарк'],
    ['Кинотеатр', 'Театр'],
    ['Аэропорт', 'Вокзал'],
    ['Метро', 'Трамвай'],
    ['Больница', 'Аптека'],
    ['Школа', 'Университет'],
    ['Тюрьма', 'Полицейский участок'],
    ['Казино', 'Ночной клуб'],
    ['Тренажёрный зал', 'Бассейн'],
    ['Ресторан', 'Столовая'],
    ['Супермаркет', 'Рынок'],
    ['Кладбище', 'Заброшка'],
    ['Зоопарк', 'Цирк'],
    ['Баня', 'Сауна'],
    ['Космическая станция', 'Подводная лодка'],
    ['Пиратский корабль', 'Круизный лайнер'],
    ['Вулкан', 'Пустыня'],
    ['Офис', 'Коворкинг'],
    ['Библиотека', 'Музей'],
    ['Парикмахерская', 'Барбершоп'],
    ['Дача', 'Деревня'],
    ['Кемпинг', 'Отель'],
    ['Стадион', 'Концертный зал'],
    ['Бункер', 'Подвал'],
  ]),
  ...makePairs('Животные', 'an', [
    ['Кот', 'Рысь'],
    ['Собака', 'Волк'],
    ['Капибара', 'Бобёр'],
    ['Пингвин', 'Чайка'],
    ['Панда', 'Белый медведь'],
    ['Акула', 'Косатка'],
    ['Дельфин', 'Тюлень'],
    ['Крокодил', 'Ящерица'],
    ['Лев', 'Тигр'],
    ['Жираф', 'Верблюд'],
    ['Слон', 'Носорог'],
    ['Обезьяна', 'Горилла'],
    ['Сова', 'Орёл'],
    ['Ворона', 'Голубь'],
    ['Енот', 'Лиса'],
    ['Хомяк', 'Морская свинка'],
    ['Змея', 'Угорь'],
    ['Паук', 'Скорпион'],
    ['Пчела', 'Оса'],
    ['Лягушка', 'Жаба'],
    ['Ёжик', 'Дикобраз'],
    ['Осьминог', 'Кальмар'],
    ['Кенгуру', 'Страус'],
    ['Фламинго', 'Павлин'],
  ]),
  ...makePairs('Интернет и Мемы', 'net', [
    ['Discord', 'Telegram'],
    ['YouTube', 'Twitch'],
    ['TikTok', 'Instagram Reels'],
    ['Reddit', 'Двач'],
    ['Steam', 'Epic Games'],
    ['ChatGPT', 'Википедия'],
    ['Рикролл', 'Скример'],
    ['Гигачад', 'Сигма'],
    ['Пепе', 'Доге'],
    ['Донат', 'Подписка'],
    ['Стример', 'Ютубер'],
    ['Бан', 'Мут'],
    ['Пинг', 'FPS'],
    ['Кринж', 'Рофл'],
    ['Спойлер', 'Кликбейт'],
    ['Хейтер', 'Тролль'],
    ['VPN', 'Торрент'],
    ['Мем', 'Стикер'],
    ['Спидран', 'Летсплей'],
    ['Бот', 'Нейросеть'],
    ['Аватарка', 'Никнейм'],
    ['Голосовуха', 'Кружочек'],
    ['Капча', 'Пароль'],
    ['Вай-фай', 'Блютуз'],
  ]),
  ...makePairs('Знаменитости', 'cl', [
    ['Илон Маск', 'Марк Цукерберг'],
    ['Павел Дуров', 'Стив Джобс'],
    ['Мистер Бист', 'Пьюдипай'],
    ['Райан Гослинг', 'Киану Ривз'],
    ['Леонардо ДиКаприо', 'Брэд Питт'],
    ['Дуэйн Скала Джонсон', 'Джейсон Стэйтем'],
    ['Джеки Чан', 'Брюс Ли'],
    ['Криштиану Роналду', 'Лионель Месси'],
    ['Майкл Джексон', 'Фредди Меркьюри'],
    ['Эминем', 'Снуп Догг'],
    ['Билли Айлиш', 'Тейлор Свифт'],
    ['Виктор Цой', 'Михаил Горшенёв'],
    ['Альберт Эйнштейн', 'Никола Тесла'],
    ['Юрий Гагарин', 'Нил Армстронг'],
    ['Квентин Тарантино', 'Кристофер Нолан'],
    ['Хаяо Миядзаки', 'Хидео Кодзима'],
    ['Гордон Рамзи', 'Джейми Оливер'],
    ['Том Круз', 'Роберт Дауни мл.'],
    ['Джим Керри', 'Роуэн Аткинсон'],
    ['Моцарт', 'Бетховен'],
    ['Пушкин', 'Достоевский'],
    ['Симпл (s1mple)', 'Папич'],
    ['Дрейк', 'Канье Уэст'],
    ['Арнольд Шварценеггер', 'Сильвестр Сталлоне'],
  ]),
  ...makePairs('Вещи', 'th', [
    ['Смартфон', 'Планшет'],
    ['Наушники', 'Колонка'],
    ['Клавиатура', 'Геймпад'],
    ['Микрофон', 'Веб-камера'],
    ['Пауэрбанк', 'Зарядка'],
    ['Ноутбук', 'Игровой ПК'],
    ['Микроволновка', 'Духовка'],
    ['Холодильник', 'Морозилка'],
    ['Пылесос', 'Робот-пылесос'],
    ['Зонт', 'Дождевик'],
    ['Очки', 'Линзы'],
    ['Часы', 'Будильник'],
    ['Рюкзак', 'Чемодан'],
    ['Кроссовки', 'Кеды'],
    ['Толстовка', 'Куртка'],
    ['Подушка', 'Одеяло'],
    ['Зубная щётка', 'Расчёска'],
    ['Паспорт', 'Водительские права'],
    ['Ключи', 'Домофон'],
    ['Фонарик', 'Свеча'],
    ['Гитара', 'Укулеле'],
    ['Велосипед', 'Электросамокат'],
    ['Зеркало', 'Фотоаппарат'],
    ['Термос', 'Кружка'],
  ]),
];

export interface ImposterConfig {
  mode: ImposterMode;
  imposterCount: 1 | 2;
  rounds: 1 | 2;
  category: 'all' | ImposterCategory;
  hintSeconds: 30 | 45;
  discussionSeconds: 45 | 60 | 90;
}

export interface ImposterHintEntry {
  roundNumber: number;
  turnIndex: number;
  playerId: string;
  playerName: string;
  avatar: string;
  color: string;
  text: string;
  skipped: boolean;
  ts: number;
}

export interface ImposterPlayerStats {
  score: number;
  civilianWins: number;
  imposterWins: number;
  steals: number;
  sniperVotes: number;
  lastDelta: number;
}

export interface ImposterVoteBreakdown {
  targetId: string;
  targetName: string;
  targetAvatar: string;
  targetColor: string;
  isImposter: boolean;
  voterIds: string[];
  voterNames: string[];
  count: number;
}

export interface ImposterRevealData {
  outcome: ImposterOutcome;
  headline: string;
  subline: string;
  mode: ImposterMode;
  category: ImposterCategory;
  secretWord: string;
  decoyWord: string;
  imposterIds: string[];
  accusedId: string | null;
  accusedName: string | null;
  imposterGuessText: string | null;
  imposterGuessCorrect: boolean;
  votes: ImposterVoteBreakdown[];
  deltas: Record<string, number>;
}

export interface ImposterLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  civilianWins: number;
  imposterWins: number;
  steals: number;
  sniperVotes: number;
  isWinner: boolean;
}

export interface ImposterState {
  phase: ImposterPhase;
  config: ImposterConfig;
  caseNumber: number;
  pair: ImposterWordPair | null;
  imposterIds: string[];
  turnOrder: string[];
  turnCursor: number;
  hints: ImposterHintEntry[];
  readyToVoteIds: string[];
  votes: Record<string, string>;
  caughtImposterId: string | null;
  imposterGuessText: string | null;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  lastReveal: ImposterRevealData | null;
  stats: Record<string, ImposterPlayerStats>;
  usedPairIds: string[];
}

export interface ImposterMyCardPublic {
  kind: 'word' | 'imposter' | 'spectator';
  category: ImposterCategory;
  word: string | null;
  /** True only in 'imposter_guess' if the viewer IS the caught imposter (so they can see the guess prompt). */
  caughtNow: boolean;
}

export interface ImposterSanitizedState {
  phase: ImposterPhase;
  config: ImposterConfig;
  categories: readonly ImposterCategory[];
  wordBankSize: number;
  caseNumber: number;
  category: ImposterCategory | null;
  effectiveImposterCount: number;
  myCard: ImposterMyCardPublic | null;
  turnOrder: string[];
  currentTurnPlayerId: string | null;
  currentHintRound: number;
  totalHintRounds: number;
  totalTurns: number;
  completedTurns: number;
  hints: ImposterHintEntry[];
  readyToVoteIds: string[];
  votedIds: string[];
  myVoteTargetId: string | null;
  expectedVoterCount: number;
  caughtImposter: {
    playerId: string;
    name: string;
    avatar: string;
    color: string;
  } | null;
  canSubmitImposterGuess: boolean;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  reveal: ImposterRevealData | null;
  leaderboard: ImposterLeaderboardEntry[];
  podium: ImposterLeaderboardEntry[] | null;
}

const VALID_HINT_SECONDS: readonly (30 | 45)[] = [30, 45];
const VALID_DISC_SECONDS: readonly (45 | 60 | 90)[] = [45, 60, 90];
const VOTING_DURATION_MS = 35_000;
const IMPOSTER_GUESS_MS = 15_000;
const MAX_HINT_LEN = 32;
const MAX_GUESS_LEN = 48;

const PTS_CIVILIAN_WIN = 100;
const PTS_SNIPER_BONUS = 50;
const PTS_IMPOSTER_ESCAPE = 150;
const PTS_IMPOSTER_STEAL_HERO = 200;
const PTS_IMPOSTER_STEAL_ALLY = 100;

function emptyStats(): ImposterPlayerStats {
  return {
    score: 0,
    civilianWins: 0,
    imposterWins: 0,
    steals: 0,
    sniperVotes: 0,
    lastDelta: 0,
  };
}

function ensureStats(state: ImposterState, playerId: string): ImposterPlayerStats {
  let st = state.stats[playerId];
  if (!st) {
    st = emptyStats();
    state.stats[playerId] = st;
  }
  return st;
}

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function pickWordPair(state: ImposterState): ImposterWordPair {
  const filtered =
    state.config.category === 'all'
      ? IMPOSTER_WORD_BANK
      : IMPOSTER_WORD_BANK.filter((p) => p.category === state.config.category);
  const pool = filtered.length > 0 ? filtered : IMPOSTER_WORD_BANK;
  const used = new Set(state.usedPairIds);
  const fresh = pool.filter((p) => !used.has(p.id));
  if (fresh.length > 0) {
    const picked = shuffleArray(fresh)[0]!;
    state.usedPairIds.push(picked.id);
    return picked;
  }
  state.usedPairIds = [];
  const picked = shuffleArray(pool)[0]!;
  state.usedPairIds.push(picked.id);
  return picked;
}

function buildLeaderboard(
  state: ImposterState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): ImposterLeaderboardEntry[] {
  const entries: ImposterLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      civilianWins: st.civilianWins,
      imposterWins: st.imposterWins,
      steals: st.steals,
      sniperVotes: st.sniperVotes,
      isWinner: false,
    };
  });
  entries.sort((a, b) => b.score - a.score || b.steals - a.steals || a.name.localeCompare(b.name));
  const topScore = entries[0]?.score ?? 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    e.rank = i + 1;
    e.isWinner = markWinners && entries.length > 0 && e.score === topScore;
  }
  return entries;
}

function getCurrentTurnPlayerId(state: ImposterState): string | null {
  if (state.phase !== 'hints' || state.turnOrder.length === 0) return null;
  const totalTurns = state.turnOrder.length * state.config.rounds;
  if (state.turnCursor >= totalTurns) return null;
  return state.turnOrder[state.turnCursor % state.turnOrder.length] ?? null;
}

function startNewCase(
  state: ImposterState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const pair = pickWordPair(state);
  const participantIds = players.map((p) => p.playerId);
  const effectiveImposters =
    state.config.imposterCount === 2 && participantIds.length >= 5 ? 2 : 1;

  const shuffledForRoles = shuffleArray(participantIds);
  const imposterIds = shuffledForRoles.slice(0, effectiveImposters);
  const impSet = new Set(imposterIds);

  const turnOrder = shuffleArray(participantIds);
  // In Classic mode, avoid forcing the Imposter to give the very first hint blindly
  if (state.config.mode === 'classic' && turnOrder.length >= 2 && impSet.has(turnOrder[0]!)) {
    const civIdx = turnOrder.findIndex((id) => !impSet.has(id));
    if (civIdx > 0) {
      const tmp = turnOrder[0]!;
      turnOrder[0] = turnOrder[civIdx]!;
      turnOrder[civIdx] = tmp;
    }
  }

  for (const p of players) {
    const st = ensureStats(state, p.playerId);
    st.lastDelta = 0;
  }

  state.caseNumber += 1;
  state.pair = pair;
  state.imposterIds = imposterIds;
  state.turnOrder = turnOrder;
  state.turnCursor = 0;
  state.hints = [];
  state.readyToVoteIds = [];
  state.votes = {};
  state.caughtImposterId = null;
  state.imposterGuessText = null;
  state.lastReveal = null;
  state.phase = 'hints';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.hintSeconds * 1000;

  const firstPlayer = players.find((p) => p.playerId === turnOrder[0]);
  const modeTitle = state.config.mode === 'undercover' ? 'Под прикрытием (Undercover)' : 'Классика';
  pushSystemChat(
    `🤫 Дело #${state.caseNumber} · Категория: «${pair.category}» · Режим: ${modeTitle}. Первую подсказку даёт ${firstPlayer?.avatar ?? ''} ${firstPlayer?.name ?? 'игрок'}!`,
  );
}

function advanceHintTurn(
  state: ImposterState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.turnCursor += 1;
  const totalTurns = state.turnOrder.length * state.config.rounds;
  if (state.turnCursor >= totalTurns) {
    state.phase = 'discussion';
    state.readyToVoteIds = [];
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = nowMs + state.config.discussionSeconds * 1000;
    pushSystemChat(
      `🗣️ Все подсказки на доске! Обсудите подозреваемых (${state.config.discussionSeconds}с) и жмите «Готов голосовать»!`,
    );
    return;
  }
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.hintSeconds * 1000;
  const nextId = getCurrentTurnPlayerId(state);
  const nextPlayer = players.find((p) => p.playerId === nextId);
  if (nextPlayer && state.turnCursor === state.turnOrder.length) {
    pushSystemChat(`🔁 2-й круг подсказок! Ход: ${nextPlayer.avatar} ${nextPlayer.name}`);
  }
}

function beginVoting(
  state: ImposterState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'voting';
  state.votes = {};
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + VOTING_DURATION_MS;
  pushSystemChat('🗳️ Время голосовать! Выберите, кто за столом — Самозванец!');
}

function buildVoteBreakdown(state: ImposterState, players: readonly PartyPlayer[]): ImposterVoteBreakdown[] {
  const byId = new Map(players.map((p) => [p.playerId, p]));
  const impSet = new Set(state.imposterIds);
  const votersByTarget = new Map<string, string[]>();

  for (const [voterId, targetId] of Object.entries(state.votes)) {
    const arr = votersByTarget.get(targetId) ?? [];
    arr.push(voterId);
    votersByTarget.set(targetId, arr);
  }

  const breakdown: ImposterVoteBreakdown[] = [];
  for (const [targetId, voterIds] of votersByTarget.entries()) {
    const tp = byId.get(targetId);
    breakdown.push({
      targetId,
      targetName: tp?.name ?? 'Игрок',
      targetAvatar: tp?.avatar ?? '🎭',
      targetColor: tp?.color ?? '#38bdf8',
      isImposter: impSet.has(targetId),
      voterIds,
      voterNames: voterIds.map((vid) => byId.get(vid)?.name ?? 'Игрок'),
      count: voterIds.length,
    });
  }
  breakdown.sort((a, b) => b.count - a.count || a.targetName.localeCompare(b.targetName));
  return breakdown;
}

function finalizeCaseReveal(
  state: ImposterState,
  players: readonly PartyPlayer[],
  outcome: ImposterOutcome,
  accusedId: string | null,
  imposterGuessText: string | null,
  imposterGuessCorrect: boolean,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const pair = state.pair;
  if (!pair) return;

  const byId = new Map(players.map((p) => [p.playerId, p]));
  const impSet = new Set(state.imposterIds);
  const votes = buildVoteBreakdown(state, players);
  const deltas: Record<string, number> = {};

  for (const p of players) {
    const st = ensureStats(state, p.playerId);
    let delta = 0;
    const isImp = impSet.has(p.playerId);

    if (outcome === 'civilians') {
      if (!isImp) {
        delta += PTS_CIVILIAN_WIN;
        st.civilianWins += 1;
        const myVote = state.votes[p.playerId];
        if (myVote && impSet.has(myVote)) {
          delta += PTS_SNIPER_BONUS;
          st.sniperVotes += 1;
        }
      }
    } else if (outcome === 'imposter_escape') {
      if (isImp) {
        delta += PTS_IMPOSTER_ESCAPE;
        st.imposterWins += 1;
      }
    } else if (outcome === 'imposter_steal') {
      if (isImp) {
        if (p.playerId === state.caughtImposterId) {
          delta += PTS_IMPOSTER_STEAL_HERO;
          st.steals += 1;
        } else {
          delta += PTS_IMPOSTER_STEAL_ALLY;
        }
        st.imposterWins += 1;
      }
    }

    st.score += delta;
    st.lastDelta = delta;
    deltas[p.playerId] = delta;
  }

  const accusedPlayer = accusedId ? byId.get(accusedId) : undefined;
  let headline = '';
  let subline = '';
  if (outcome === 'civilians') {
    headline = '🛡️ МИРНЫЕ ПОБЕДИЛИ!';
    subline = imposterGuessText
      ? `Самозванец ${accusedPlayer?.name ?? ''} ответил «${imposterGuessText}» — мимо! Тайное слово спасено.`
      : `Самозванец ${accusedPlayer?.name ?? ''} разоблачён и не успел угадать слово!`;
  } else if (outcome === 'imposter_steal') {
    headline = '💥 САМОЗВАНЕЦ УКРАЛ ПОБЕДУ!';
    subline = `${accusedPlayer?.name ?? 'Самозванец'} был пойман, но в последнюю секунду точно назвал слово «${pair.word}»!`;
  } else {
    headline = '😈 САМОЗВАНЕЦ УСКОЛЬЗНУЛ!';
    subline = accusedPlayer
      ? `Вы обвинили мирного игрока ${accusedPlayer.avatar} ${accusedPlayer.name}!`
      : 'Голоса разделились поровну — Самозванец ушёл от разоблачения!';
  }

  state.lastReveal = {
    outcome,
    headline,
    subline,
    mode: state.config.mode,
    category: pair.category,
    secretWord: pair.word,
    decoyWord: pair.decoy,
    imposterIds: [...state.imposterIds],
    accusedId,
    accusedName: accusedPlayer?.name ?? null,
    imposterGuessText,
    imposterGuessCorrect,
    votes,
    deltas,
  };
  state.phase = 'reveal';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const impNames = state.imposterIds.map((id) => {
    const p = byId.get(id);
    return p ? `${p.avatar} ${p.name}` : 'Самозванец';
  });
  pushSystemChat(
    `${headline} Слово: «${pair.word}»${state.config.mode === 'undercover' ? ` (подмена: «${pair.decoy}»)` : ''}. Самозванец: ${impNames.join(', ')}!`,
    outcome === 'civilians' ? 'guess_ok' : 'guess_close',
  );
}

function resolveVoting(
  state: ImposterState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const breakdown = buildVoteBreakdown(state, players);
  const top = breakdown[0];
  const second = breakdown[1];

  if (!top || (second && second.count === top.count)) {
    finalizeCaseReveal(state, players, 'imposter_escape', null, null, false, nowMs, pushSystemChat);
    return;
  }

  const accusedId = top.targetId;
  const impSet = new Set(state.imposterIds);
  if (!impSet.has(accusedId)) {
    finalizeCaseReveal(state, players, 'imposter_escape', accusedId, null, false, nowMs, pushSystemChat);
    return;
  }

  // Signature Twist: Caught Imposter gets 15 seconds & 1 last-chance guess!
  state.caughtImposterId = accusedId;
  state.imposterGuessText = null;
  state.phase = 'imposter_guess';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + IMPOSTER_GUESS_MS;

  pushSystemChat(
    `🚨 ПОЙМАН! ${top.targetAvatar} ${top.targetName} — САМОЗВАНЕЦ! Но у него есть 15 секунд и 1 шанс угадать тайное слово и УКРАСТЬ победу!`,
    'guess_close',
  );
}

function isGuessMatchingSecret(rawGuess: string, secretWord: string): boolean {
  const normGuess = normalizeGuessText(rawGuess);
  const normSecret = normalizeGuessText(secretWord);
  if (!normGuess || !normSecret) return false;
  if (normGuess === normSecret) return true;
  // Allow tiny 1-character typo for longer words (length >= 5)
  if (normSecret.length >= 5 && editDistance(normGuess, normSecret, 1) <= 1) {
    return true;
  }
  return false;
}

function violatesSecretWord(normHint: string, ownWord: string): boolean {
  const normWord = normalizeGuessText(ownWord);
  if (!normWord) return false;
  if (normHint === normWord) return true;
  if (normWord.length >= 4 && normHint.includes(normWord)) return true;
  if (normHint.length >= 4 && normWord.includes(normHint)) return true;
  if (normWord.length >= 5 && editDistance(normHint, normWord, 1) <= 1) return true;
  return false;
}

export const imposterEngine: PartyGameEngine<ImposterState> = {
  gameId: 'imposter',

  createInitialState(): ImposterState {
    return {
      phase: 'lobby',
      config: {
        mode: 'classic',
        imposterCount: 1,
        rounds: 2,
        category: 'all',
        hintSeconds: 30,
        discussionSeconds: 60,
      },
      caseNumber: 0,
      pair: null,
      imposterIds: [],
      turnOrder: [],
      turnCursor: 0,
      hints: [],
      readyToVoteIds: [],
      votes: {},
      caughtImposterId: null,
      imposterGuessText: null,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      lastReveal: null,
      stats: {},
      usedPairIds: [],
    };
  },

  onPlayersChanged(state, players) {
    for (const p of players) {
      ensureStats(state, p.playerId);
    }
  },

  handleAction(state, ctx) {
    const { action, payload, playerId, isHost, players, nowMs, pushSystemChat } = ctx;

    if (action === 'config') {
      if (!isHost) return { ok: false, error: 'Настройки меняет только хост.', status: 403 };
      if (state.phase !== 'lobby') return { ok: false, error: 'Настройки доступны только в лобби.' };
      if (payload.mode === 'classic' || payload.mode === 'undercover') {
        state.config.mode = payload.mode;
      }
      if (payload.imposterCount === 1 || payload.imposterCount === 2) {
        state.config.imposterCount = payload.imposterCount;
      }
      if (payload.rounds === 1 || payload.rounds === 2) {
        state.config.rounds = payload.rounds;
      }
      if (
        payload.category === 'all' ||
        (typeof payload.category === 'string' &&
          (IMPOSTER_CATEGORIES as readonly string[]).includes(payload.category))
      ) {
        state.config.category = payload.category as 'all' | ImposterCategory;
      }
      const hs = Number(payload.hintSeconds);
      if (VALID_HINT_SECONDS.includes(hs as 30 | 45)) {
        state.config.hintSeconds = hs as 30 | 45;
      }
      const ds = Number(payload.discussionSeconds);
      if (VALID_DISC_SECONDS.includes(ds as 45 | 60 | 90)) {
        state.config.discussionSeconds = ds as 45 | 60 | 90;
      }
      return { ok: true };
    }

    if (action === 'start' || action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (action === 'start' && state.phase !== 'lobby') {
        return { ok: false, error: 'Игра уже идёт.' };
      }
      if (players.length < 3) {
        return { ok: false, error: 'Для «Слова-Самозванца» нужно минимум 3 игрока!' };
      }
      state.caseNumber = 0;
      state.stats = {};
      for (const p of players) {
        state.stats[p.playerId] = emptyStats();
      }
      startNewCase(state, players, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'next_case') {
      if (!isHost) return { ok: false, error: 'Начать новое дело может только хост.', status: 403 };
      if (state.phase !== 'reveal') return { ok: false, error: 'Сейчас нельзя запустить следующее дело.' };
      if (players.length < 3) return { ok: false, error: 'Нужно минимум 3 игрока в комнате.' };
      startNewCase(state, players, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'finish_game') {
      if (!isHost) return { ok: false, error: 'Завершить партию может только хост.', status: 403 };
      if (state.phase !== 'reveal') return { ok: false, error: 'Сначала завершите текущее дело.' };
      state.phase = 'finished';
      state.phaseStartedAtMs = nowMs;
      state.phaseEndsAtMs = null;
      const lb = buildLeaderboard(state, players, true);
      const winners = lb.filter((e) => e.isWinner).map((e) => `${e.avatar} ${e.name}`);
      pushSystemChat(`🏆 Партия завершена! Лучший детектив/агент: ${winners.join(', ')}!`, 'guess_ok');
      return { ok: true };
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть в лобби может только хост.', status: 403 };
      state.phase = 'lobby';
      state.pair = null;
      state.imposterIds = [];
      state.turnOrder = [];
      state.turnCursor = 0;
      state.hints = [];
      state.readyToVoteIds = [];
      state.votes = {};
      state.caughtImposterId = null;
      state.imposterGuessText = null;
      state.lastReveal = null;
      state.phaseStartedAtMs = null;
      state.phaseEndsAtMs = null;
      return { ok: true };
    }

    if (action === 'submit_hint') {
      if (state.phase !== 'hints') return { ok: false, error: 'Сейчас не фаза подсказок.' };
      const currentPid = getCurrentTurnPlayerId(state);
      if (currentPid !== playerId) {
        return { ok: false, error: 'Сейчас очередь другого игрока!' };
      }
      const raw = typeof payload.hint === 'string' ? payload.hint : '';
      const clean = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!clean) return { ok: false, error: 'Введи подсказку!' };
      if (clean.length > MAX_HINT_LEN) {
        return { ok: false, error: `Слишком длинно — максимум ${MAX_HINT_LEN} символа.` };
      }
      const words = clean.split(' ').filter(Boolean);
      if (words.length > 2) {
        return { ok: false, error: 'Подсказка должна быть 1 словом (или короткой парой из 2 слов)!' };
      }

      const normHint = normalizeGuessText(clean);
      if (!normHint) return { ok: false, error: 'Подсказка должна содержать буквы или цифры.' };

      // Anti-cheat safe validation: check ONLY against the word THIS player is shown,
      // so a Classic Imposter can never use validation errors as an oracle!
      const isImp = state.imposterIds.includes(playerId);
      const shownWord = state.pair
        ? !isImp
          ? state.pair.word
          : state.config.mode === 'undercover'
            ? state.pair.decoy
            : null
        : null;
      if (shownWord && violatesSecretWord(normHint, shownWord)) {
        return { ok: false, error: 'Нельзя писать само секретное слово или его корень!' };
      }

      const dup = state.hints.some((h) => !h.skipped && normalizeGuessText(h.text) === normHint);
      if (dup) {
        return { ok: false, error: 'Такая подсказка уже была на доске — придумай другую!' };
      }

      const player = players.find((p) => p.playerId === playerId);
      const roundNumber = Math.floor(state.turnCursor / Math.max(1, state.turnOrder.length)) + 1;
      state.hints.push({
        roundNumber,
        turnIndex: state.turnCursor,
        playerId,
        playerName: player?.name ?? 'Игрок',
        avatar: player?.avatar ?? '🎭',
        color: player?.color ?? '#38bdf8',
        text: clean,
        skipped: false,
        ts: nowMs,
      });

      advanceHintTurn(state, players, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'ready_vote') {
      if (state.phase !== 'discussion') return { ok: false, error: 'Сейчас не обсуждение.' };
      if (!state.readyToVoteIds.includes(playerId)) {
        state.readyToVoteIds.push(playerId);
      }
      const active = getActivePlayers(players);
      const needed = Math.max(1, Math.ceil(active.length * 0.65));
      if (state.readyToVoteIds.length >= needed) {
        beginVoting(state, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'start_voting') {
      if (!isHost) return { ok: false, error: 'Начать голосование досрочно может только хост.', status: 403 };
      if (state.phase !== 'discussion') return { ok: false, error: 'Сейчас не фаза обсуждения.' };
      beginVoting(state, nowMs, pushSystemChat);
      return { ok: true };
    }

    if (action === 'vote') {
      if (state.phase !== 'voting') return { ok: false, error: 'Голосование сейчас закрыто.' };
      const targetId = typeof payload.targetId === 'string' ? payload.targetId : '';
      if (!targetId) return { ok: false, error: 'Выбери подозреваемого.' };
      if (targetId === playerId) return { ok: false, error: 'Нельзя голосовать против самого себя!' };
      if (!players.some((p) => p.playerId === targetId)) {
        return { ok: false, error: 'Такого игрока нет в комнате.' };
      }
      state.votes[playerId] = targetId;

      const active = getActivePlayers(players);
      const allVoted = active.every((p) => state.votes[p.playerId] !== undefined);
      if (allVoted) {
        resolveVoting(state, players, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'imposter_guess') {
      if (state.phase !== 'imposter_guess') return { ok: false, error: 'Сейчас не фаза последнего шанса.' };
      if (state.caughtImposterId !== playerId) {
        return { ok: false, error: 'Угадывает только пойманный Самозванец!', status: 403 };
      }
      const rawGuess = typeof payload.guess === 'string' ? payload.guess : '';
      const cleanGuess = rawGuess.replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_GUESS_LEN);
      if (!cleanGuess) return { ok: false, error: 'Введи свою догадку!' };
      if (!state.pair) return { ok: false, error: 'Нет активного слова.' };

      state.imposterGuessText = cleanGuess;
      const correct = isGuessMatchingSecret(cleanGuess, state.pair.word);
      finalizeCaseReveal(
        state,
        players,
        correct ? 'imposter_steal' : 'civilians',
        state.caughtImposterId,
        cleanGuess,
        correct,
        nowMs,
        pushSystemChat,
      );
      return { ok: true };
    }

    if (action === 'skip_turn') {
      if (!isHost) return { ok: false, error: 'Пропустить ход может только хост.', status: 403 };
      if (state.phase === 'hints') {
        const curId = getCurrentTurnPlayerId(state);
        const curP = players.find((p) => p.playerId === curId);
        if (curId) {
          const roundNumber = Math.floor(state.turnCursor / Math.max(1, state.turnOrder.length)) + 1;
          state.hints.push({
            roundNumber,
            turnIndex: state.turnCursor,
            playerId: curId,
            playerName: curP?.name ?? 'Игрок',
            avatar: curP?.avatar ?? '🎭',
            color: curP?.color ?? '#94a3b8',
            text: '(пропущено)',
            skipped: true,
            ts: nowMs,
          });
        }
        advanceHintTurn(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }
      if (state.phase === 'voting') {
        resolveVoting(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }
      return { ok: false, error: 'Нечего пропускать на этом этапе.' };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onChatMessage(state, ctx) {
    // Prevent civilians from accidentally spoiling the secret word in room chat during active case
    if (
      !state.pair ||
      (state.phase !== 'hints' &&
        state.phase !== 'discussion' &&
        state.phase !== 'voting' &&
        state.phase !== 'imposter_guess')
    ) {
      return;
    }
    const isImp = state.imposterIds.includes(ctx.player.playerId);
    if (isImp) return; // Never oracle-filter Imposter chat
    const norm = normalizeGuessText(ctx.text);
    if (violatesSecretWord(norm, state.pair.word)) {
      ctx.pushSystemChat(
        `🤐 Сообщение ${ctx.player.name} скрыто: в нём было само тайное слово!`,
        'system',
      );
      return { intercept: true, changed: true };
    }
    return;
  },

  onTick(state, ctx) {
    const { players, nowMs, pushSystemChat } = ctx;
    if (!state.phaseEndsAtMs || nowMs < state.phaseEndsAtMs) return false;

    if (state.phase === 'hints') {
      const curId = getCurrentTurnPlayerId(state);
      const curP = players.find((p) => p.playerId === curId);
      if (curId) {
        const roundNumber = Math.floor(state.turnCursor / Math.max(1, state.turnOrder.length)) + 1;
        state.hints.push({
          roundNumber,
          turnIndex: state.turnCursor,
          playerId: curId,
          playerName: curP?.name ?? 'Игрок',
          avatar: curP?.avatar ?? '🎭',
          color: curP?.color ?? '#94a3b8',
          text: '(время вышло)',
          skipped: true,
          ts: nowMs,
        });
      }
      advanceHintTurn(state, players, nowMs, pushSystemChat);
      return true;
    }

    if (state.phase === 'discussion') {
      beginVoting(state, nowMs, pushSystemChat);
      return true;
    }

    if (state.phase === 'voting') {
      resolveVoting(state, players, nowMs, pushSystemChat);
      return true;
    }

    if (state.phase === 'imposter_guess') {
      finalizeCaseReveal(
        state,
        players,
        'civilians',
        state.caughtImposterId,
        null,
        false,
        nowMs,
        pushSystemChat,
      );
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, viewerId, players): ImposterSanitizedState {
    const active = getActivePlayers(players);
    const byId = new Map(players.map((p) => [p.playerId, p]));
    const isActiveCase =
      state.phase === 'hints' ||
      state.phase === 'discussion' ||
      state.phase === 'voting' ||
      state.phase === 'imposter_guess';

    // Strict Anti-Cheat Secret Card Projection:
    // - Classic Imposter: kind='imposter', word=null (NEVER sees secret word)
    // - Undercover Imposter: kind='word', word=decoy (identical structure to Civilians — doesn't know they're Imposter!)
    // - Civilian: kind='word', word=secretWord (NEVER sees who Imposter is)
    let myCard: ImposterMyCardPublic | null = null;
    if (state.pair && (isActiveCase || state.phase === 'reveal')) {
      const isParticipant = viewerId !== null && state.turnOrder.includes(viewerId);
      const isImp = viewerId !== null && state.imposterIds.includes(viewerId);
      const caughtNow = state.phase === 'imposter_guess' && viewerId !== null && viewerId === state.caughtImposterId;

      if (!isParticipant) {
        myCard = { kind: 'spectator', category: state.pair.category, word: null, caughtNow: false };
      } else if (!isImp) {
        myCard = { kind: 'word', category: state.pair.category, word: state.pair.word, caughtNow: false };
      } else if (state.config.mode === 'classic') {
        myCard = { kind: 'imposter', category: state.pair.category, word: null, caughtNow };
      } else {
        // Undercover mode: show ONLY decoy word with identical kind='word'
        myCard = {
          kind: caughtNow ? 'imposter' : 'word',
          category: state.pair.category,
          word: state.pair.decoy,
          caughtNow,
        };
      }
    }

    const totalTurns = state.turnOrder.length * state.config.rounds;
    const currentHintRound =
      state.turnOrder.length > 0
        ? Math.min(state.config.rounds, Math.floor(state.turnCursor / state.turnOrder.length) + 1)
        : 1;

    let caughtImposter: ImposterSanitizedState['caughtImposter'] = null;
    if (state.phase === 'imposter_guess' && state.caughtImposterId) {
      const cp = byId.get(state.caughtImposterId);
      caughtImposter = {
        playerId: state.caughtImposterId,
        name: cp?.name ?? 'Самозванец',
        avatar: cp?.avatar ?? '🤫',
        color: cp?.color ?? '#f43f5e',
      };
    }

    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');
    const podium = state.phase === 'finished' ? leaderboard.slice(0, 3) : null;

    return {
      phase: state.phase,
      config: { ...state.config },
      categories: IMPOSTER_CATEGORIES,
      wordBankSize: IMPOSTER_WORD_BANK.length,
      caseNumber: state.caseNumber,
      category: state.pair?.category ?? null,
      effectiveImposterCount: state.imposterIds.length || (state.config.imposterCount === 2 && players.length >= 5 ? 2 : 1),
      myCard,
      turnOrder: [...state.turnOrder],
      currentTurnPlayerId: getCurrentTurnPlayerId(state),
      currentHintRound,
      totalHintRounds: state.config.rounds,
      totalTurns,
      completedTurns: state.hints.length,
      hints: [...state.hints],
      readyToVoteIds: [...state.readyToVoteIds],
      votedIds: Object.keys(state.votes),
      myVoteTargetId: viewerId ? (state.votes[viewerId] ?? null) : null,
      expectedVoterCount: active.length,
      caughtImposter,
      canSubmitImposterGuess:
        state.phase === 'imposter_guess' && viewerId !== null && viewerId === state.caughtImposterId,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      reveal: state.phase === 'reveal' ? state.lastReveal : null,
      leaderboard,
      podium,
    };
  },
};
