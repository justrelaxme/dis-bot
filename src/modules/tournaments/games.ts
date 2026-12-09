import type { TournamentGame } from './schema.js';

/**
 * Дисциплины: те, по которым турниры проводят **сейчас**, и те, которые бот обязан
 * по-прежнему понимать.
 *
 * Это два разных списка, и разделены они нарочно. Сузить один список до трёх дисциплин и на
 * этом закончить было бы ошибкой: в базе лежат прошлые турниры по League of Legends и TFT, у
 * игроков есть подтверждённые привязки к ним, а в зале славы — титулы. Витрина и лидерборды
 * обязаны их читать, иначе прошлое сервера превращается в «неизвестная дисциплина».
 *
 * Поэтому предлагаемых дисциплин четыре, а понимаемых — шесть.
 */

/**
 * Что предлагается при создании турнира и в ежедневном голосовании.
 *
 * Порядок фиксированный и уходит в варианты нативного голосования Discord как есть: индекс
 * дисциплины здесь становится индексом ответа опроса. На согласованность прошлых голосований
 * это уже не влияет — `tournament_polls.options` хранит свой список у каждого опроса, и
 * подсчёт в finalizer.ts читает его, а не эту константу. Именно поэтому список можно менять.
 */
export const TOURNAMENT_GAMES: readonly TournamentGame[] = ['dota2', 'deadlock', 'valorant', 'genshin'];

/**
 * Все дисциплины, которые бот понимает, включая те, по которым больше не играют.
 *
 * Нужен там, где речь о прошлом: арт и подписи для страницы старого турнира, обход всех
 * лидербордов, проверки целостности. Убирать отсюда дисциплину можно только вместе с её
 * историей, а история — то, ради чего бот и заводился.
 */
export const KNOWN_TOURNAMENT_GAMES: readonly TournamentGame[] = [
  'dota2',
  'deadlock',
  'lol',
  'tft',
  'valorant',
  'genshin',
];

export const TOURNAMENT_GAME_LABELS: Record<TournamentGame, string> = {
  dota2: 'Dota 2',
  deadlock: 'Deadlock',
  lol: 'League of Legends',
  tft: 'Teamfight Tactics',
  valorant: 'Valorant',
  genshin: 'Genshin Impact',
};

/** Стандартный размер состава дисциплины, когда организатор не указал `team_size` явно. */
export const DEFAULT_TEAM_SIZE: Record<TournamentGame, number> = {
  dota2: 5,
  deadlock: 6,
  lol: 5,
  tft: 1,
  valorant: 5,
  genshin: 1,
};

/** Размер командного состава по умолчанию: у Deadlock это шестёрка, у остальных командных — пятёрка. */
export function defaultTeamSize(game: TournamentGame | null | undefined): number {
  if (!game) return 5;
  const size = DEFAULT_TEAM_SIZE[game];
  return size >= 2 ? size : 5;
}
