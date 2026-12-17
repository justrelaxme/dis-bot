import { index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Что разрешает пропуск. Областей три, и они для разных людей: `formats` — организатору,
 * собирать форматы турниров, `roster` — игроку, заявлять свой состав на текущий турнир,
 * `cast` — организатору, управлять сценами трансляции.
 *
 * Разделены намеренно. Ссылка — это и есть право, и пропуск игрока не должен открывать
 * настройки сервера просто потому, что оба живут в одной таблице.
 */
export type WebGrantScope = 'formats' | 'roster' | 'cast';

/**
 * Пропуск на витрину — способ дать право что-то менять человеку, который на сайт не входил.
 *
 * Витрина по устройству анонимна и только для чтения: ни логина, ни пароля, ни OAuth. Это
 * не пробел, а решение — заводить второй способ доказать, кто ты, когда Discord уже знает
 * это про всех, значит держать два списка людей и однажды их разойти.
 *
 * Поэтому право приходит ссылкой. Бот выдаёт её в личные сообщения тому, у кого право уже
 * есть по правам Discord, а страница верит неугадываемому токену в адресе. Тот же приём уже
 * работает для драфта, где токен пускает капитана банить за свою команду; здесь он пускает
 * организатора собирать форматы турниров.
 *
 * Что из этого следует и о чём надо помнить: ссылка — это и есть право. Переслать её значит
 * передать доступ. Отсюда два свойства таблицы: у пропуска есть срок, и на человека с одной
 * областью он один — выдача новой ссылки гасит прежнюю, поэтому «отозвать» всегда возможно.
 */
export const webGrants = pgTable(
  'web_grants',
  {
    /** Сам токен. Он же первичный ключ: искать пропуск всегда приходят с ним. */
    token: text('token').primaryKey(),
    guildId: text('guild_id').notNull(),
    userId: text('user_id').notNull(),
    /**
     * Что именно разрешает пропуск. Область записана в самом пропуске, а не выводится из
     * прав Discord при каждом запросе: право могли отобрать после выдачи, и тогда ссылка
     * обязана перестать работать — но проверять это походом в Discord на каждый нажатый
     * переключатель значило бы ставить страницу в зависимость от его доступности.
     * Компромисс — короткий срок жизни пропуска.
     */
    scope: text('scope').$type<WebGrantScope>().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('web_grants_owner_idx').on(table.guildId, table.userId, table.scope)],
);

export type WebGrantRow = typeof webGrants.$inferSelect;

/**
 * Что сейчас на трансляции сервера. Строка одна на сервер и необязательна: без неё сцены
 * выбираются сами (`auto`), и пульт нужен, только чтобы переопределить выбор.
 */
export const castStates = pgTable('cast_states', {
  guildId: text('guild_id').primaryKey(),
  /** Турнир, к которому относится выбор. Выбор для прошлого турнира на новый не переносится. */
  tournamentId: integer('tournament_id'),
  /** `auto` или конкретная сцена. */
  scene: text('scene').notNull().default('auto'),
  /** Матч на табло, если его выбрал кастер. `null` — главный матч выбирается сам. */
  featuredMatchId: integer('featured_match_id'),
  /** Отсчёт на сцене «скоро начало». `null` — берётся время старта турнира. */
  countdownAt: timestamp('countdown_at', { withTimezone: true }),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type CastStateRow = typeof castStates.$inferSelect;

/**
 * Завершённый заныр в игре Krillion (ежедневный, тематический, хардкор или дуэль).
 * Идентификация анонимная по `playerId` из localStorage — без OAuth, в духе витрины.
 */
export const krillionRuns = pgTable(
  'krillion_runs',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    /** `YYYY-MM-DD` (МСК) для ежедневного заныра либо `pack:seed` для дуэли/свободного. */
    dayKey: text('day_key').notNull(),
    /** `daily` | `gamer` | `classic` | `science` | `culture` | `hardcore` | `duel`. */
    mode: text('mode').notNull().default('daily'),
    playerId: text('player_id').notNull(),
    playerName: text('player_name').notNull(),
    totalPoints: integer('total_points').notNull(),
    totalDepth: integer('total_depth').notNull(),
    rounds: integer('rounds').notNull().default(7),
    bracketId: text('bracket_id').notNull(),
    streak: integer('streak').notNull().default(1),
    answersJson: jsonb('answers_json').$type<unknown[]>().notNull().default([]),
    durationMs: integer('duration_ms').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('krillion_runs_daily_idx').on(table.guildId, table.dayKey, table.mode, table.totalDepth),
    index('krillion_runs_player_idx').on(table.guildId, table.playerId, table.createdAt),
  ],
);

export type KrillionRunRow = typeof krillionRuns.$inferSelect;

/**
 * Живая статистика ответов сервера по каждому вопросу Krillion —
 * смешивается с базовой моделью редкости, превращая популярные «умные» ответы друзей в ловушки.
 */
export const krillionAnswerStats = pgTable(
  'krillion_answer_stats',
  {
    guildId: text('guild_id').notNull(),
    promptId: text('prompt_id').notNull(),
    normalizedAnswer: text('normalized_answer').notNull(),
    canonicalAnswer: text('canonical_answer').notNull(),
    hitCount: integer('hit_count').notNull().default(1),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.guildId, table.promptId, table.normalizedAnswer] })],
);

export type KrillionAnswerStatRow = typeof krillionAnswerStats.$inferSelect;

