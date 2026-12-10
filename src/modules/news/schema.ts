import { boolean, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Настройки авто-новостей, радара патчей (`GigaMeta Radar`) и еженедельных итогов (`GigaWrapped`).
 */
export const newsSettings = pgTable('news_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: boolean('enabled').notNull().default(true),
  metaEnabled: boolean('meta_enabled').notNull().default(true),
  wrappedEnabled: boolean('wrapped_enabled').notNull().default(true),
  promosEnabled: boolean('promos_enabled').notNull().default(true),
  recapsEnabled: boolean('recaps_enabled').notNull().default(true),
  liveBetsEnabled: boolean('live_bets_enabled').notNull().default(true),
  channelId: text('channel_id'),
  mentionRoleId: text('mention_role_id'),
  lastReleaseId: text('last_release_id'),
  lastGenshinReminder: text('last_genshin_reminder'),
  /** Последний опубликованный Steam News `gid` по игре (`deadlock`, `dota2`, `cs2`). */
  lastPatchGids: jsonb('last_patch_gids').$type<Record<string, string>>().notNull().default({}),
  /** Снимок винрейтов Deadlock (`heroName -> winrate%`) для показа сдвигов `ΔWR`. */
  lastMetaSnapshot: jsonb('last_meta_snapshot').$type<Record<string, number>>().notNull().default({}),
  /** Последняя отправленная ISO-неделя `GigaWrapped` (`YYYY-Www`). */
  lastWrappedWeek: text('last_wrapped_week'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type NewsSettingsRow = typeof newsSettings.$inferSelect;
