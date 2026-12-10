import { boolean, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Настройки авто-новостей сервера.
 *
 * После каждого перезапуска бот сверяет `lastReleaseId` с последним релизом в `changelog.ts`.
 * Если вышел новый релиз и задан канал — публикует короткий анонс один раз и запоминает id,
 * чтобы обычные рестарты контейнера не спамили в чат.
 */
export const newsSettings = pgTable('news_settings', {
  guildId: text('guild_id').primaryKey(),
  enabled: boolean('enabled').notNull().default(true),
  channelId: text('channel_id'),
  mentionRoleId: text('mention_role_id'),
  lastReleaseId: text('last_release_id'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export type NewsSettingsRow = typeof newsSettings.$inferSelect;
