import {
  ChannelType,
  Events,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type Client,
  type MessageCreateOptions,
  type NewsChannel,
  type TextChannel,
} from 'discord.js';
import { eq } from 'drizzle-orm';
import type { Config } from '../../core/config.js';
import type { Database } from '../../core/db/client.js';
import { UserError } from '../../core/errors.js';
import type { Logger } from '../../core/logger.js';
import type { BotModule, CommandDefinition, EventHandler } from '../../core/module.js';
import { LATEST_RELEASE, type ReleaseNote } from './changelog.js';
import { buildCustomNewsPayload, buildReleasePayload, splitNewsPoints } from './format.js';
import { newsSettings, type NewsSettingsRow } from './schema.js';

type PostableChannel = TextChannel | NewsChannel;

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

/**
 * Разовая авто-публикация последнего релиза после ребута бота.
 * Если релиз с таким `id` уже уходил на сервер — ничего не отправляет.
 */
export async function publishLatestIfNeeded(deps: {
  store: NewsStore;
  send: (channelId: string, payload: MessageCreateOptions) => Promise<'ok' | 'unavailable' | 'failed'>;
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

export interface NewsModuleDeps {
  db: Database;
  config: Pick<Config, 'DISCORD_GUILD_ID' | 'PUBLIC_BASE_URL' | 'NEWS_CHANNEL_ID'>;
}

export function createNewsModule(deps: NewsModuleDeps): BotModule {
  const store = createDbNewsStore(deps.db);
  const { config } = deps;

  function makeSender(client: Client, logger: Logger) {
    return async (channelId: string, payload: MessageCreateOptions): Promise<'ok' | 'unavailable' | 'failed'> => {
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

  const command: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('news')
      .setDescription('Короткие новости и авто-анонсы обновлений бота')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand((sub) =>
        sub
          .setName('channel')
          .setDescription('Назначить чат для авто-новостей после перезапуска (по умолчанию — этот)')
          .addChannelOption((opt) =>
            opt
              .setName('канал')
              .setDescription('Куда публиковать новости (если пусто — текущий чат)')
              .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
          )
          .addRoleOption((opt) => opt.setName('роль').setDescription('Кого отмечать в анонсе (необязательно)'))
          .addBooleanOption((opt) => opt.setName('авто').setDescription('Постить автоматически после обновлений (по умолчанию: да)'))
          .addBooleanOption((opt) => opt.setName('отправить').setDescription('Сразу выложить свежий релиз сюда (по умолчанию: да)'))
          .addBooleanOption((opt) => opt.setName('сбросить_роль').setDescription('Убрать упоминание роли из авто-постов')),
      )
      .addSubcommand((sub) =>
        sub
          .setName('latest')
          .setDescription('Отправить последний анонс прямо в этот чат и запомнить его для авто-постов')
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
              .setDescription('Основные моменты через «;» (например: Турнир в субботу: старт в 19:00; Новый софт: /apps)')
              .setRequired(true)
              .setMaxLength(1800),
          )
          .addStringOption((opt) => opt.setName('ссылка').setDescription('Путь на сайте (/apps) или https:// ссылка').setMaxLength(300))
          .addRoleOption((opt) => opt.setName('роль').setDescription('Кого отметить в этом посте')),
      )
      .addSubcommand((sub) => sub.setName('preview').setDescription('Тихо посмотреть, как выглядит последний анонс'))
      .addSubcommand((sub) => sub.setName('status').setDescription('Проверить канал авто-новостей и последнюю версию')),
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
        const enabled = row ? row.enabled : true;
        const lines = [
          `Канал: ${channelId ? `<#${channelId}>` : 'не выбран (вызови `/news channel` в нужном чате)'}`,
          `Авто-пост после ребута: **${enabled ? 'включён' : 'выключен'}**`,
          `Пинг роли: ${row?.mentionRoleId ? `<@&${row.mentionRoleId}>` : 'без пинга'}`,
          `Опубликован релиз: \`${row?.lastReleaseId ?? 'ещё не отправлялся'}\``,
          `Актуальный в коде: \`${LATEST_RELEASE.id}\``,
        ];
        await interaction.editReply(lines.join('\n'));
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
          `Чат новостей: <#${targetId}> · авто-пост после обновлений **${enabled ? 'вкл' : 'выкл'}**.${extra}`,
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
        const boundNote = prev?.channelId ? '' : ' Этот чат запомнен для будущих авто-постов после ребута.';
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

  return {
    name: 'news',
    commands: [command],
    events: [onReady],
  };
}
