import { bigint, boolean, index, integer, jsonb, pgTable, primaryKey, real, serial, text, timestamp, unique } from 'drizzle-orm/pg-core';

/** Промокоды Genshin Impact, уже отправленные на сервер. */
export const genshinPromoSent = pgTable(
  'genshin_promo_sent',
  {
    guildId: text('guild_id').notNull(),
    code: text('code').notNull(),
    rewards: text('rewards').notNull().default(''),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.code] })],
);

/** Ежедневные снимки игроков клуба Deadlock для графика прогресса (30/90д). */
export const deadlockSnapshots = pgTable(
  'deadlock_snapshots',
  {
    id: serial('id').primaryKey(),
    guildId: text('guild_id').notNull(),
    accountId: integer('account_id').notNull(),
    dayKey: text('day_key').notNull(),
    rankBadge: integer('rank_badge'),
    rankLabel: text('rank_label').notNull().default(''),
    rankScore: integer('rank_score').notNull().default(0),
    matches: integer('matches').notNull().default(0),
    winrate: real('winrate').notNull().default(0),
    kda: real('kda').notNull().default(0),
    spm: integer('spm').notNull().default(0),
    topHero: text('top_hero').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('deadlock_snapshots_day_uq').on(t.guildId, t.accountId, t.dayKey),
    index('deadlock_snapshots_lookup_idx').on(t.guildId, t.accountId, t.dayKey),
  ],
);

/** Последний обработанный матч и ранг игрока для авто-карточек громких каток. */
export const deadlockRecapState = pgTable(
  'deadlock_recap_state',
  {
    guildId: text('guild_id').notNull(),
    accountId: integer('account_id').notNull(),
    lastMatchId: bigint('last_match_id', { mode: 'number' }).notNull().default(0),
    lastRankBadge: integer('last_rank_badge'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.accountId] })],
);

export type DeadlockNoteTag = 'avoid' | 'nemesis' | 'carry' | 'note';

/** Книга заметок сервера по соперникам и тиммейтам в Deadlock (Avoid / Nemesis Book). */
export const deadlockPlayerNotes = pgTable(
  'deadlock_player_notes',
  {
    guildId: text('guild_id').notNull(),
    targetAccountId: integer('target_account_id').notNull(),
    targetName: text('target_name').notNull().default(''),
    tag: text('tag').$type<DeadlockNoteTag>().notNull().default('note'),
    note: text('note').notNull(),
    authorName: text('author_name').notNull().default(''),
    winsWith: integer('wins_with').notNull().default(0),
    lossesWith: integer('losses_with').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.targetAccountId] })],
);

/** Бесплатный тотализатор на живой паб участника клуба Deadlock. */
export const deadlockLiveBets = pgTable(
  'deadlock_live_bets',
  {
    guildId: text('guild_id').notNull(),
    matchId: bigint('match_id', { mode: 'number' }).notNull(),
    accountId: integer('account_id').notNull(),
    playerUserId: text('player_user_id'),
    playerName: text('player_name').notNull(),
    heroName: text('hero_name').notNull().default(''),
    side: text('side').notNull().default('amber'),
    channelId: text('channel_id').notNull(),
    messageId: text('message_id').notNull(),
    status: text('status').$type<'open' | 'settled' | 'void'>().notNull().default('open'),
    won: boolean('won'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    settledAt: timestamp('settled_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.guildId, t.matchId, t.accountId] }),
    index('deadlock_live_bets_status_idx').on(t.status, t.createdAt),
  ],
);

/** Ставка одного участника сервера на живой паб (`win` / `loss`). */
export const deadlockLiveBetPicks = pgTable(
  'deadlock_live_bet_picks',
  {
    guildId: text('guild_id').notNull(),
    matchId: bigint('match_id', { mode: 'number' }).notNull(),
    accountId: integer('account_id').notNull(),
    userId: text('user_id').notNull(),
    pick: text('pick').$type<'win' | 'loss'>().notNull(),
    coinsAwarded: integer('coins_awarded').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.guildId, t.matchId, t.accountId, t.userId] })],
);

/** Накопленные проверенные снимки персонажей Genshin с Enka.Network (как на Akasha.cv). */
export const genshinRosterSnapshots = pgTable(
  'genshin_roster_snapshots',
  {
    uid: text('uid').notNull(),
    avatarId: integer('avatar_id').notNull(),
    nickname: text('nickname').notNull().default(''),
    ar: integer('ar').notNull().default(0),
    buildJson: jsonb('build_json').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.uid, t.avatarId] }),
    index('genshin_roster_snapshots_uid_idx').on(t.uid),
  ],
);

/** Автоматическая история версий сборок персонажей Genshin (по хэшу экипировки). */
export const genshinBuildHistory = pgTable(
  'genshin_build_history',
  {
    uid: text('uid').notNull(),
    avatarId: integer('avatar_id').notNull(),
    buildHash: text('build_hash').notNull(),
    level: integer('level').notNull().default(90),
    cons: integer('cons').notNull().default(0),
    weaponName: text('weapon_name').notNull().default(''),
    setsLabel: text('sets_label').notNull().default(''),
    totalCv: real('total_cv').notNull().default(0),
    totalCvFull: real('total_cv_full').notNull().default(0),
    avgRvPct: integer('avg_rv_pct').notNull().default(0),
    fairC0Dps: integer('fair_c0_dps').notNull().default(0),
    accountDps: integer('account_dps').notNull().default(0),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.uid, t.avatarId, t.buildHash] }),
    index('genshin_build_history_lookup_idx').on(t.uid, t.avatarId, t.recordedAt),
  ],
);

export type GenshinBuildHistoryRow = typeof genshinBuildHistory.$inferSelect;
export type GenshinRosterSnapshotRow = typeof genshinRosterSnapshots.$inferSelect;
export type DeadlockSnapshotRow = typeof deadlockSnapshots.$inferSelect;
export type DeadlockPlayerNoteRow = typeof deadlockPlayerNotes.$inferSelect;
export type DeadlockLiveBetRow = typeof deadlockLiveBets.$inferSelect;
export type DeadlockLiveBetPickRow = typeof deadlockLiveBetPicks.$inferSelect;
