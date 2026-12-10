import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  Events,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type Client,
  type MessageCreateOptions,
  type NewsChannel,
  type TextChannel,
} from 'discord.js';
import { and, eq } from 'drizzle-orm';
import type { Cache } from '../../core/cache.js';
import type { Config } from '../../core/config.js';
import type { Database } from '../../core/db/client.js';
import { UserError } from '../../core/errors.js';
import type { Logger } from '../../core/logger.js';
import type { BotModule, CommandDefinition, EventHandler, ScheduledJob } from '../../core/module.js';
import { gameAccounts } from '../identity/schema.js';
import { renderSvgToPng } from '../web/deadlock-card-png.js';
import { loadServerClubReport } from '../web/deadlock-club.js';
import type { DeadlockClubReport } from '../web/deadlock-meta.js';
import { createDeadlockStatsService, parseDeadlockAccountId, type DeadlockStatsService, type FetchLike } from '../web/deadlock-stats.js';
import { generateRoomId, STRAT_MAPS } from '../web/strat-board.js';
import { generateVodRoomId } from '../web/vod-room.js';
import {
  buildClubWrappedMessage,
  buildPersonalWrapped,
  buildPersonalWrappedMessage,
  isoWeekKey,
  renderClubWrappedSvg,
  renderPersonalWrappedSvg,
} from '../web/wrapped-page.js';
import { LATEST_RELEASE, type ReleaseNote } from './changelog.js';
import { buildCustomNewsPayload, buildReleasePayload, splitNewsPoints } from './format.js';
import { buildMetaDigestPayload, loadGameMetaDigest, TRACKED_GAMES, type TrackedGame } from './meta-radar.js';
import { newsSettings, type NewsSettingsRow } from './schema.js';

type PostableChannel = TextChannel | NewsChannel;
type SendOutcome = 'ok' | 'unavailable' | 'failed';

const META_CHECK_CRON = '*/30 * * * *';
/** Каждый понедельник в 12:00 UTC (15:00 МСК). */
const WEEKLY_WRAPPED_CRON = '0 12 * * 1';

export interface NewsStore {
  get(guildId: string): Promise<NewsSettingsRow | null>;
  save(guildId: string, patch: Partial<Omit<NewsSettingsRow, 'guildId'>>): Promise<NewsSettingsRow>;
}

export function createDbNewsStore(db: Database): NewsStore {
  return {
    async get(guildId) {
      const [row] = await db.select().from(newsSettings).where(eq(newsSettings.guildId, guildId));
      return row ?? null;
    },
    async save(guildId, patch) {
      const [row] = await db
        .insert(newsSettings)
        .values({ guildId, ...patch })
        .onConflictDoUpdate({
          target: newsSettings.guildId,
          set: { ...patch, updatedAt: new Date() },
        })
        .returning();
      if (!row) throw new Error('настройки новостей не сохранились');
      return row;
    },
  };
}

function isPostable(channel: unknown): channel is PostableChannel {
  if (!channel || typeof channel !== 'object' || !('type' in channel)) return false;
  return channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement;
}

async function fetchPostableChannel(client: Client, channelId: string): Promise<PostableChannel | null> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  return isPostable(channel) ? channel : null;
}

export interface AutoPublishResult {
  status: 'published' | 'already-sent' | 'disabled' | 'no-channel' | 'channel-unavailable' | 'send-failed';
  channelId?: string;
  releaseId: string;
}

/** Разовая авто-публикация последнего релиза после ребута бота. */
export async function publishLatestIfNeeded(deps: {
  store: NewsStore;
  send: (channelId: string, payload: MessageCreateOptions) => Promise<SendOutcome>;
  guildId: string;
  defaultChannelId?: string | undefined;
  publicBaseUrl?: string | undefined;
  release?: ReleaseNote;
  logger?: Pick<Logger, 'info' | 'warn'>;
}): Promise<AutoPublishResult> {
  const release = deps.release ?? LATEST_RELEASE;
  const row = await deps.store.get(deps.guildId);
  if (row && !row.enabled) {
    return { status: 'disabled', releaseId: release.id };
  }

  const channelId = row?.channelId ?? deps.defaultChannelId ?? null;
  if (!channelId) {
    deps.logger?.info('канал новостей не выбран — вызови /news channel в нужном чате');
    return { status: 'no-channel', releaseId: release.id };
  }

  if (row?.lastReleaseId === release.id) {
    return { status: 'already-sent', channelId, releaseId: release.id };
  }

  const payload = buildReleasePayload(release, {
    publicBaseUrl: deps.publicBaseUrl ?? null,
    mentionRoleId: row?.mentionRoleId ?? null,
  });
  const outcome = await deps.send(channelId, payload);
  if (outcome === 'unavailable') {
    deps.logger?.warn({ channelId }, 'канал новостей недоступен или не текстовый');
    return { status: 'channel-unavailable', channelId, releaseId: release.id };
  }
  if (outcome === 'failed') {
    deps.logger?.warn({ channelId, releaseId: release.id }, 'авто-новость не отправилась');
    return { status: 'send-failed', channelId, releaseId: release.id };
  }

  await deps.store.save(deps.guildId, { channelId, enabled: true, lastReleaseId: release.id });
  deps.logger?.info({ channelId, releaseId: release.id }, 'новость об обновлении опубликована');
  return { status: 'published', channelId, releaseId: release.id };
}

/**
 * Проверяет Steam News по Deadlock / Dota 2 / CS2.
 * На первом замере для игры тихо запоминает текущий `gid`, чтобы не выкидывать старые патчи.
 */
export async function checkAndPublishPatches(deps: {
  store: NewsStore;
  send: (channelId: string, payload: MessageCreateOptions) => Promise<SendOutcome>;
  guildId: string;
  defaultChannelId?: string | undefined;
  publicBaseUrl?: string | undefined;
  deadlockService?: Pick<DeadlockStatsService, 'getMetaReport'>;
  fetchImpl?: FetchLike;
  logger?: Pick<Logger, 'info' | 'warn'>;
}): Promise<{ seeded: TrackedGame[]; published: TrackedGame[] }> {
  const row = await deps.store.get(deps.guildId);
  if (row && !row.metaEnabled) return { seeded: [], published: [] };
  const channelId = row?.channelId ?? deps.defaultChannelId ?? null;
  if (!channelId) return { seeded: [], published: [] };

  const gids: Record<string, string> = { ...(row?.lastPatchGids ?? {}) };
  let metaSnapshot: Record<string, number> = { ...(row?.lastMetaSnapshot ?? {}) };
  const seeded: TrackedGame[] = [];
  const published: TrackedGame[] = [];
  let dirty = false;

  for (const spec of TRACKED_GAMES) {
    const digest = await loadGameMetaDigest({
      game: spec.id,
      prevSnapshot: spec.id === 'deadlock' ? metaSnapshot : {},
      ...(deps.deadlockService ? { deadlockService: deps.deadlockService } : {}),
      ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
    });
    if (!digest.patch) continue;

    const prevGid = gids[spec.id];
    if (!prevGid) {
      gids[spec.id] = digest.patch.gid;
      if (spec.id === 'deadlock' && Object.keys(digest.snapshot).length > 0) metaSnapshot = digest.snapshot;
      seeded.push(spec.id);
      dirty = true;
      continue;
    }

    if (prevGid === digest.patch.gid) continue;

    const payload = buildMetaDigestPayload(digest, {
      mode: 'patch-alert',
      publicBaseUrl: deps.publicBaseUrl ?? null,
      mentionRoleId: row?.mentionRoleId ?? null,
    });
    const outcome = await deps.send(channelId, payload);
    if (outcome === 'ok') {
      gids[spec.id] = digest.patch.gid;
      if (spec.id === 'deadlock' && Object.keys(digest.snapshot).length > 0) metaSnapshot = digest.snapshot;
      published.push(spec.id);
      dirty = true;
      deps.logger?.info({ game: spec.id, gid: digest.patch.gid, channelId }, 'опубликован анонс патча');
    }
  }

  if (dirty) {
    await deps.store.save(deps.guildId, { lastPatchGids: gids, lastMetaSnapshot: metaSnapshot });
  }
  return { seeded, published };
}

/** Разовая публикация клубного `GigaWrapped` за ISO-неделю. */
export async function publishWeeklyWrappedIfNeeded(deps: {
  store: NewsStore;
  loadClub: () => Promise<DeadlockClubReport>;
  send: (channelId: string, payload: MessageCreateOptions) => Promise<SendOutcome>;
  guildId: string;
  defaultChannelId?: string | undefined;
  publicBaseUrl?: string | undefined;
  now?: Date;
  logger?: Pick<Logger, 'info' | 'warn'>;
}): Promise<'published' | 'already-sent' | 'disabled' | 'no-channel' | 'empty' | 'failed'> {
  const row = await deps.store.get(deps.guildId);
  if (row && !row.wrappedEnabled) return 'disabled';
  const channelId = row?.channelId ?? deps.defaultChannelId ?? null;
  if (!channelId) return 'no-channel';

  const week = isoWeekKey(deps.now);
  if (row?.lastWrappedWeek === week) return 'already-sent';

  const report = await deps.loadClub();
  if (report.memberCount === 0) return 'empty';

  const png = renderSvgToPng(renderClubWrappedSvg(report), 1200);
  const payload = buildClubWrappedMessage(report, png, {
    publicBaseUrl: deps.publicBaseUrl ?? null,
    mentionRoleId: row?.mentionRoleId ?? null,
  });
  const outcome = await deps.send(channelId, payload);
  if (outcome !== 'ok') return 'failed';

  await deps.store.save(deps.guildId, { lastWrappedWeek: week });
  deps.logger?.info({ week, channelId, members: report.memberCount }, 'еженедельный GigaWrapped опубликован');
  return 'published';
}

export interface NewsModuleDeps {
  db: Database;
  cache: Cache;
  config: Pick<Config, 'DISCORD_GUILD_ID' | 'PUBLIC_BASE_URL' | 'NEWS_CHANNEL_ID' | 'DEADLOCK_API_KEY'>;
}

export function createNewsModule(deps: NewsModuleDeps): BotModule {
  const store = createDbNewsStore(deps.db);
  const { config, db, cache } = deps;
  const deadlockService = createDeadlockStatsService({
    cache,
    ...(config.DEADLOCK_API_KEY ? { apiKey: config.DEADLOCK_API_KEY } : {}),
  });

  function makeSender(client: Client, logger: Logger) {
    return async (channelId: string, payload: MessageCreateOptions): Promise<SendOutcome> => {
      const channel = await fetchPostableChannel(client, channelId);
      if (!channel) return 'unavailable';
      try {
        await channel.send(payload);
        return 'ok';
      } catch (error) {
        logger.warn({ err: error, channelId }, 'ошибка отправки новости в Discord');
        return 'failed';
      }
    };
  }

  const onReady: EventHandler<typeof Events.ClientReady> = {
    event: Events.ClientReady,
    once: true,
    async handle(ctx): Promise<void> {
      await publishLatestIfNeeded({
        store,
        send: makeSender(ctx.client, ctx.logger),
        guildId: config.DISCORD_GUILD_ID,
        defaultChannelId: config.NEWS_CHANNEL_ID,
        publicBaseUrl: config.PUBLIC_BASE_URL,
        logger: ctx.logger,
      });
    },
  };

  const metaPatchesJob: ScheduledJob = {
    name: 'news:meta-patches',
    cron: META_CHECK_CRON,
    async run(ctx): Promise<void> {
      await checkAndPublishPatches({
        store,
        send: makeSender(ctx.client, ctx.logger),
        guildId: config.DISCORD_GUILD_ID,
        defaultChannelId: config.NEWS_CHANNEL_ID,
        publicBaseUrl: config.PUBLIC_BASE_URL,
        deadlockService,
        logger: ctx.logger,
      });
    },
  };

  const weeklyWrappedJob: ScheduledJob = {
    name: 'news:weekly-wrapped',
    cron: WEEKLY_WRAPPED_CRON,
    async run(ctx): Promise<void> {
      await publishWeeklyWrappedIfNeeded({
        store,
        loadClub: () => loadServerClubReport({ db, guildId: config.DISCORD_GUILD_ID, service: deadlockService, cache }),
        send: makeSender(ctx.client, ctx.logger),
        guildId: config.DISCORD_GUILD_ID,
        defaultChannelId: config.NEWS_CHANNEL_ID,
        publicBaseUrl: config.PUBLIC_BASE_URL,
        logger: ctx.logger,
      });
    },
  };

  const newsCommand: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('news')
      .setDescription('Короткие новости, авто-патчи и еженедельные итоги')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand((sub) =>
        sub
          .setName('channel')
          .setDescription('Назначить чат для авто-новостей (по умолчанию — этот)')
          .addChannelOption((opt) =>
            opt
              .setName('канал')
              .setDescription('Куда публиковать новости (если пусто — текущий чат)')
              .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
          )
          .addRoleOption((opt) => opt.setName('роль').setDescription('Кого отмечать в анонсе (необязательно)'))
          .addBooleanOption((opt) => opt.setName('авто').setDescription('Постить обновления бота после ребута (по умолчанию: да)'))
          .addBooleanOption((opt) => opt.setName('отправить').setDescription('Сразу выложить свежий релиз сюда (по умолчанию: да)'))
          .addBooleanOption((opt) => opt.setName('сбросить_роль').setDescription('Убрать упоминание роли')),
      )
      .addSubcommand((sub) =>
        sub
          .setName('toggle')
          .setDescription('Включить или выключить авто-посты патчей и GigaWrapped')
          .addBooleanOption((opt) => opt.setName('релизы').setDescription('Авто-анонс после ребута бота'))
          .addBooleanOption((opt) => opt.setName('патчи').setDescription('Авто-пост патчей Deadlock / Dota 2 / CS2'))
          .addBooleanOption((opt) => opt.setName('итоги').setDescription('Еженедельный GigaWrapped по понедельникам'))
          .addBooleanOption((opt) => opt.setName('промокоды').setDescription('Новые промокоды Genshin и напоминания о сбросе'))
          .addBooleanOption((opt) => opt.setName('катки').setDescription('Громкие катки и апы ранга клуба Deadlock'))
          .addBooleanOption((opt) => opt.setName('ставки').setDescription('Авто-тотализатор на живые пабы Deadlock')),
      )
      .addSubcommand((sub) =>
        sub
          .setName('latest')
          .setDescription('Отправить последний анонс в этот чат и запомнить его для авто-постов')
          .addBooleanOption((opt) => opt.setName('пинг').setDescription('Упомянуть настроенную роль (по умолчанию: да)')),
      )
      .addSubcommand((sub) =>
        sub
          .setName('post')
          .setDescription('Опубликовать короткую новость в этот чат')
          .addStringOption((opt) => opt.setName('заголовок').setDescription('Короткий заголовок').setRequired(true).setMaxLength(150))
          .addStringOption((opt) =>
            opt
              .setName('пункты')
              .setDescription('Основные моменты через «;» (например: Турнир: старт в 19:00; Софт: /apps)')
              .setRequired(true)
              .setMaxLength(1800),
          )
          .addStringOption((opt) => opt.setName('ссылка').setDescription('Путь на сайте (/apps) или https:// ссылка').setMaxLength(300))
          .addRoleOption((opt) => opt.setName('роль').setDescription('Кого отметить в этом посте')),
      )
      .addSubcommand((sub) => sub.setName('preview').setDescription('Тихо посмотреть, как выглядит последний анонс'))
      .addSubcommand((sub) => sub.setName('status').setDescription('Проверить канал и включённые авто-рассылки')),
    defer: { ephemeral: true },
    async execute(interaction, ctx): Promise<void> {
      if (!interaction.guildId) throw new UserError('Команда работает только на сервере.');
      const sub = interaction.options.getSubcommand(true);

      if (sub === 'preview') {
        const row = await store.get(interaction.guildId);
        const payload = buildReleasePayload(LATEST_RELEASE, {
          publicBaseUrl: config.PUBLIC_BASE_URL,
          mentionRoleId: row?.mentionRoleId ?? null,
        });
        await interaction.editReply({
          ...(payload.content ? { content: payload.content } : {}),
          ...(payload.embeds ? { embeds: payload.embeds } : {}),
          ...(payload.components ? { components: payload.components } : {}),
          allowedMentions: { parse: [] },
        });
        return;
      }

      if (sub === 'status') {
        const row = await store.get(interaction.guildId);
        const channelId = row?.channelId ?? config.NEWS_CHANNEL_ID ?? null;
        const lines = [
          `Канал: ${channelId ? `<#${channelId}>` : 'не выбран (вызови `/news channel` в нужном чате)'}`,
          `Авто-релизы после ребута: **${(row?.enabled ?? true) ? 'вкл' : 'выкл'}**`,
          `Авто-патчи (GigaMeta Radar): **${(row?.metaEnabled ?? true) ? 'вкл' : 'выкл'}**`,
          `Итоги по понедельникам (GigaWrapped): **${(row?.wrappedEnabled ?? true) ? 'вкл' : 'выкл'}**`,
          `Промокоды и сбросы Genshin: **${(row?.promosEnabled ?? true) ? 'вкл' : 'выкл'}**`,
          `Громкие катки Deadlock: **${(row?.recapsEnabled ?? true) ? 'вкл' : 'выкл'}**`,
          `Тотализатор лайв-матчей Deadlock: **${(row?.liveBetsEnabled ?? true) ? 'вкл' : 'выкл'}**`,
          `Пинг роли: ${row?.mentionRoleId ? `<@&${row.mentionRoleId}>` : 'без пинга'}`,
          `Релиз: \`${row?.lastReleaseId ?? 'не отправлялся'}\` / \`${LATEST_RELEASE.id}\``,
          `Последний Wrapped: \`${row?.lastWrappedWeek ?? 'не отправлялся'}\``,
        ];
        await interaction.editReply(lines.join('\n'));
        return;
      }

      if (sub === 'toggle') {
        const prev = await store.get(interaction.guildId);
        const enabled = interaction.options.getBoolean('релизы') ?? prev?.enabled ?? true;
        const metaEnabled = interaction.options.getBoolean('патчи') ?? prev?.metaEnabled ?? true;
        const wrappedEnabled = interaction.options.getBoolean('итоги') ?? prev?.wrappedEnabled ?? true;
        const promosEnabled = interaction.options.getBoolean('промокоды') ?? prev?.promosEnabled ?? true;
        const recapsEnabled = interaction.options.getBoolean('катки') ?? prev?.recapsEnabled ?? true;
        const liveBetsEnabled = interaction.options.getBoolean('ставки') ?? prev?.liveBetsEnabled ?? true;
        await store.save(interaction.guildId, { enabled, metaEnabled, wrappedEnabled, promosEnabled, recapsEnabled, liveBetsEnabled });
        await interaction.editReply(
          `Релизы: **${enabled ? 'вкл' : 'выкл'}** · Патчи: **${metaEnabled ? 'вкл' : 'выкл'}** · Wrapped: **${wrappedEnabled ? 'вкл' : 'выкл'}** · Промо: **${promosEnabled ? 'вкл' : 'выкл'}** · Катки: **${recapsEnabled ? 'вкл' : 'выкл'}** · Ставки: **${liveBetsEnabled ? 'вкл' : 'выкл'}**.`,
        );
        return;
      }

      if (sub === 'channel') {
        const picked = interaction.options.getChannel('канал');
        const targetId = picked?.id ?? interaction.channelId;
        const channel = await fetchPostableChannel(ctx.client, targetId);
        if (!channel) throw new UserError('Выбери обычный текстовый или новостной канал.');

        const prev = await store.get(interaction.guildId);
        const role = interaction.options.getRole('роль');
        const clearRole = interaction.options.getBoolean('сбросить_роль') ?? false;
        const enabled = interaction.options.getBoolean('авто') ?? prev?.enabled ?? true;
        const sendNow = interaction.options.getBoolean('отправить') ?? true;
        const mentionRoleId = clearRole ? null : (role?.id ?? prev?.mentionRoleId ?? null);

        await store.save(interaction.guildId, { channelId: targetId, enabled, mentionRoleId });

        let extra = '';
        if (sendNow && prev?.lastReleaseId !== LATEST_RELEASE.id) {
          const outcome = await makeSender(ctx.client, ctx.logger)(
            targetId,
            buildReleasePayload(LATEST_RELEASE, { publicBaseUrl: config.PUBLIC_BASE_URL, mentionRoleId }),
          );
          if (outcome === 'ok') {
            await store.save(interaction.guildId, { lastReleaseId: LATEST_RELEASE.id });
            extra = ' Свежий анонс уже отправлен.';
          } else {
            extra = ' Но отправить пост не вышло — проверь права бота писать в этот канал.';
          }
        }
        await interaction.editReply(
          `Чат новостей: <#${targetId}> · релизы **${enabled ? 'вкл' : 'выкл'}** · патчи **${(prev?.metaEnabled ?? true) ? 'вкл' : 'выкл'}** · Wrapped **${(prev?.wrappedEnabled ?? true) ? 'вкл' : 'выкл'}**.${extra}`,
        );
        return;
      }

      if (sub === 'latest') {
        const channel = await fetchPostableChannel(ctx.client, interaction.channelId);
        if (!channel) throw new UserError('Не могу отправить новость в этот тип чата.');

        const prev = await store.get(interaction.guildId);
        const withPing = interaction.options.getBoolean('пинг') ?? true;
        const payload = buildReleasePayload(LATEST_RELEASE, {
          publicBaseUrl: config.PUBLIC_BASE_URL,
          mentionRoleId: withPing ? (prev?.mentionRoleId ?? null) : null,
        });
        await channel.send(payload);
        await store.save(interaction.guildId, {
          channelId: prev?.channelId ?? interaction.channelId,
          enabled: prev?.enabled ?? true,
          lastReleaseId: LATEST_RELEASE.id,
        });
        const boundNote = prev?.channelId ? '' : ' Этот чат запомнен для будущих авто-постов.';
        await interaction.editReply(`Анонс \`${LATEST_RELEASE.id}\` опубликован.${boundNote}`);
        return;
      }

      if (sub === 'post') {
        const channel = await fetchPostableChannel(ctx.client, interaction.channelId);
        if (!channel) throw new UserError('Не могу отправить новость в этот тип чата.');

        const title = interaction.options.getString('заголовок', true);
        const pointsRaw = interaction.options.getString('пункты', true);
        const linkUrl = interaction.options.getString('ссылка');
        const role = interaction.options.getRole('роль');
        if (splitNewsPoints(pointsRaw).length === 0) {
          throw new UserError('Добавь хотя бы один непустой пункт.');
        }

        const payload = buildCustomNewsPayload({
          title,
          pointsRaw,
          linkUrl,
          publicBaseUrl: config.PUBLIC_BASE_URL,
          mentionRoleId: role?.id ?? null,
          authorName: interaction.user.displayName,
        });
        await channel.send(payload);
        await interaction.editReply('Новость опубликована.');
      }
    },
  };

  const metaCommand: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('meta')
      .setDescription('Свежий патч и главные цифры меты в 5 строках')
      .addStringOption((opt) =>
        opt
          .setName('игра')
          .setDescription('Дисциплина (по умолчанию: Deadlock)')
          .addChoices(
            { name: 'Deadlock', value: 'deadlock' },
            { name: 'Dota 2', value: 'dota2' },
            { name: 'CS2', value: 'cs2' },
          ),
      ),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const game = (interaction.options.getString('игра') ?? 'deadlock') as TrackedGame;
      const guildId = interaction.guildId ?? config.DISCORD_GUILD_ID;
      const row = await store.get(guildId);
      const digest = await loadGameMetaDigest({
        game,
        prevSnapshot: game === 'deadlock' ? (row?.lastMetaSnapshot ?? {}) : {},
        deadlockService,
      });
      if (game === 'deadlock' && Object.keys(row?.lastMetaSnapshot ?? {}).length === 0 && Object.keys(digest.snapshot).length > 0) {
        await store.save(guildId, { lastMetaSnapshot: digest.snapshot }).catch(() => {});
      }
      const payload = buildMetaDigestPayload(digest, { mode: 'manual', publicBaseUrl: config.PUBLIC_BASE_URL });
      await interaction.editReply({
        ...(payload.embeds ? { embeds: payload.embeds } : {}),
        ...(payload.components ? { components: payload.components } : {}),
        allowedMentions: { parse: [] },
      });
    },
  };

  const wrappedCommand: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('wrapped')
      .setDescription('GigaWrapped — яркие итоги игрока или сервера с PNG-постером и слайдами')
      .addSubcommand((sub) =>
        sub
          .setName('me')
          .setDescription('Личный GigaWrapped по Deadlock (свой или любого игрока)')
          .addStringOption((opt) => opt.setName('игрок').setDescription('Ник Steam или SteamID (если пусто — твой привязанный Steam)')),
      )
      .addSubcommand((sub) => sub.setName('club').setDescription('Итоги недели всего сервера с PNG-постером')),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const sub = interaction.options.getSubcommand(true);
      if (sub === 'club') {
        const guildId = interaction.guildId ?? config.DISCORD_GUILD_ID;
        const report = await loadServerClubReport({ db, guildId, service: deadlockService, cache });
        const png = renderSvgToPng(renderClubWrappedSvg(report), 1200);
        const payload = buildClubWrappedMessage(report, png, { publicBaseUrl: config.PUBLIC_BASE_URL });
        await interaction.editReply({
          ...(payload.embeds ? { embeds: payload.embeds } : {}),
          ...(payload.files ? { files: payload.files } : {}),
          ...(payload.components ? { components: payload.components } : {}),
          allowedMentions: { parse: [] },
        });
        return;
      }

      const rawQuery = interaction.options.getString('игрок')?.trim();
      let accountId: number | null = null;
      if (rawQuery) {
        accountId = await deadlockService.resolveAccountQuery(rawQuery);
        if (accountId === null) throw new UserError('Игрок не найден — проверь ник Steam или SteamID.');
      } else {
        const [acc] = await db
          .select({ externalId: gameAccounts.externalId })
          .from(gameAccounts)
          .where(and(eq(gameAccounts.userId, interaction.user.id), eq(gameAccounts.provider, 'steam')))
          .limit(1);
        accountId = acc ? parseDeadlockAccountId(acc.externalId) : null;
        if (accountId === null) {
          throw new UserError('Сначала привяжи Steam через `/link steam` или передай ник: `/wrapped me игрок:<ник>`.');
        }
      }

      const res = await deadlockService.getPlayerCard(accountId).catch(() => {
        throw new UserError('Не удалось загрузить статистику Deadlock — попробуй через минуту.');
      });
      const wrapped = buildPersonalWrapped(res.card);
      const png = renderSvgToPng(renderPersonalWrappedSvg(wrapped), 1200);
      const payload = buildPersonalWrappedMessage(wrapped, png, config.PUBLIC_BASE_URL);
      await interaction.editReply({
        ...(payload.embeds ? { embeds: payload.embeds } : {}),
        ...(payload.files ? { files: payload.files } : {}),
        ...(payload.components ? { components: payload.components } : {}),
        allowedMentions: { parse: [] },
      });
    },
  };

  const stratCommand: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('strat')
      .setDescription('Создать живую тактическую доску по ссылке для всей команды')
      .addStringOption((opt) =>
        opt
          .setName('карта')
          .setDescription('Карта по умолчанию')
          .addChoices(
            { name: 'Deadlock', value: 'dl-cursed-apple' },
            { name: 'Dota 2', value: 'dota-map' },
            { name: 'CS2 · Mirage', value: 'cs2-mirage' },
            { name: 'CS2 · Dust 2', value: 'cs2-dust2' },
            { name: 'CS2 · Inferno', value: 'cs2-inferno' },
            { name: 'CS2 · Ancient', value: 'cs2-ancient' },
            { name: 'CS2 · Anubis', value: 'cs2-anubis' },
            { name: 'CS2 · Nuke', value: 'cs2-nuke' },
            { name: 'Valorant · Ascent', value: 'val-ascent' },
            { name: 'Valorant · Bind', value: 'val-bind' },
            { name: 'Valorant · Haven', value: 'val-haven' },
            { name: 'Valorant · Split', value: 'val-split' },
            { name: 'Valorant · Lotus', value: 'val-lotus' },
            { name: 'Valorant · Sunset', value: 'val-sunset' },
          ),
      )
      .addStringOption((opt) => opt.setName('название').setDescription('Короткое название тактики').setMaxLength(80)),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const mapId = interaction.options.getString('карта') ?? 'dl-cursed-apple';
      const title = interaction.options.getString('название')?.trim() || '';
      const mapSpec = STRAT_MAPS.find((m) => m.id === mapId) ?? STRAT_MAPS[0]!;
      const base = config.PUBLIC_BASE_URL.trim().replace(/\/+$/u, '');
      const qs = new URLSearchParams({ map: mapSpec.id, ...(title ? { title } : {}) }).toString();
      const url = `${base}/strat?${qs}`;
      const embed = new EmbedBuilder()
        .setColor(0xc8ff2e)
        .setAuthor({ name: `GigaStrat Board · ${mapSpec.name}` })
        .setTitle(title || `Тактическая доска #${generateRoomId().slice(0, 4)}`)
        .setDescription('Стрелки, смоки, варды, фишки команд, слайды выхода и живые курсоры.\nНажми кнопку и скинь открывшийся URL комнаты тиммейтам — или используйте прямо `/strat`.');
      const directRoom = `${base}/strat/${generateRoomId()}`;
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Войти в общую комнату ↗').setURL(directRoom),
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(`Выбрать ${mapSpec.name}`.slice(0, 80)).setURL(url),
      );
      await interaction.editReply({ embeds: [embed], components: [row], allowedMentions: { parse: [] } });
    },
  };

  const vodCommand: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('vod')
      .setDescription('Создать общую комнату разбора видео или 2D-реплея с рисованием')
      .addStringOption((opt) => opt.setName('название').setDescription('Что разбираем (матч, раунд, карта)').setMaxLength(80)),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const title = interaction.options.getString('название')?.trim() || 'Совместный разбор матча';
      const base = config.PUBLIC_BASE_URL.trim().replace(/\/+$/u, '');
      const roomUrl = `${base}/vod/${generateVodRoomId()}`;
      const embed = new EmbedBuilder()
        .setColor(0x5eb2ff)
        .setAuthor({ name: 'GigaVOD Room · Watch-Party' })
        .setTitle(title)
        .setDescription('Общие пауза, перемотка, скорость `0.25×`, рисование стрелок поверх кадра, метки времени и загрузка локального MP4/WebM или 2D-реплея JSON.');
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Открыть комнату ↗').setURL(roomUrl),
      );
      await interaction.editReply({ embeds: [embed], components: [row], allowedMentions: { parse: [] } });
    },
  };

  return {
    name: 'news',
    commands: [newsCommand, metaCommand, wrappedCommand, stratCommand, vodCommand],
    events: [onReady],
    jobs: [metaPatchesJob, weeklyWrappedJob],
  };
}
