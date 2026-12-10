import {
  ChannelType,
  EmbedBuilder,
  Events,
  GuildMember,
  MessageFlags,
  SlashCommandBuilder,
  type Client,
  type MessageCreateOptions,
  type NewsChannel,
  type TextChannel,
} from 'discord.js';
import { and, eq, inArray } from 'drizzle-orm';
import type { Cache } from '../../core/cache.js';
import type { Config } from '../../core/config.js';
import type { Database } from '../../core/db/client.js';
import { UserError } from '../../core/errors.js';
import type { Logger } from '../../core/logger.js';
import type { BotModule, CommandDefinition, EventHandler, ScheduledJob } from '../../core/module.js';
import { gameAccounts } from '../identity/schema.js';
import { newsSettings } from '../news/schema.js';
import { createProgressionService } from '../progression/service.js';
import { listVerifiedSteamClubLinks } from '../web/deadlock-club.js';
import {
  balanceTeams6v6,
  buildBalanceMessage,
  buildLiveBetMessage,
  LIVE_BET_PREFIX,
  parseLiveBetCustomId,
  placeLiveBetPick,
  recordDailyDeadlockSnapshots,
  runDeadlockRecapsCheck,
  sanitizeNoteTag,
  syncAndSettleLiveBets,
  upsertPlayerNote,
  type BalancePlayerInput,
} from '../web/deadlock-extras.js';
import { createDeadlockStatsService, parseDeadlockAccountId } from '../web/deadlock-stats.js';
import {
  buildAccountDpsDiscordMessage,
  buildAkashaDiscordEmbed,
  buildAkashaGroups,
  buildGenshinPromosMessage,
  buildGenshinTodayMessage,
  buildTodayFarmReport,
  computeGenshinResetReminder,
  fetchActiveGenshinPromos,
  type GenshinServerRegion,
} from '../web/genshin-extras.js';
import { evaluateAccountDps, type DpsRankingMode } from '../web/genshin-dps.js';
import { loadMergedEnkaRoster } from '../web/genshin-good.js';
import { createGenshinStatsService, loadGenshinClubCards, parseGenshinUid, regionFromUid } from '../web/genshin-stats.js';
import { deadlockLiveBets, genshinPromoSent } from './schema.js';

type PostableChannel = TextChannel | NewsChannel;

const PROMOS_CRON = '0 */2 * * *';
const GENSHIN_RESET_CRON = '0 9 * * *';
const RECAPS_CRON = '*/15 * * * *';
const SNAPSHOTS_CRON = '30 3 * * *';
const LIVE_BETS_CRON = '*/4 * * * *';

function isPostable(channel: unknown): channel is PostableChannel {
  if (!channel || typeof channel !== 'object' || !('type' in channel)) return false;
  return channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement;
}

async function fetchPostable(client: Client, channelId: string): Promise<PostableChannel | null> {
  const ch = await client.channels.fetch(channelId).catch(() => null);
  return isPostable(ch) ? ch : null;
}

function toReply(payload: MessageCreateOptions) {
  return {
    ...(payload.content ? { content: payload.content } : {}),
    ...(payload.embeds ? { embeds: payload.embeds } : {}),
    ...(payload.files ? { files: payload.files } : {}),
    ...(payload.components ? { components: payload.components } : {}),
    allowedMentions: { parse: [] as ('roles' | 'users' | 'everyone')[] },
  };
}

function badgeToRankScore(badge: number | null | undefined): number {
  if (typeof badge !== 'number' || !Number.isFinite(badge) || badge <= 0) return 50;
  const tier = Math.floor(badge / 10);
  const sub = badge % 10;
  return Math.max(10, Math.min(100, Math.round(tier * 8 + sub * 1.2)));
}

function mapRegion(label: string | null | undefined): GenshinServerRegion {
  const s = (label ?? '').toUpperCase();
  if (s === 'NA') return 'na';
  if (s === 'ASIA' || s === 'TW') return 'asia';
  return 'eu';
}

export interface ExtrasModuleDeps {
  db: Database;
  cache: Cache;
  config: Pick<Config, 'DISCORD_GUILD_ID' | 'PUBLIC_BASE_URL' | 'NEWS_CHANNEL_ID' | 'DEADLOCK_API_KEY' | 'HOYOLAB_COOKIE'>;
}

export function createExtrasModule(deps: ExtrasModuleDeps): BotModule {
  const { db, cache, config } = deps;
  const progression = createProgressionService({ db });
  const deadlockService = createDeadlockStatsService({
    cache,
    ...(config.DEADLOCK_API_KEY ? { apiKey: config.DEADLOCK_API_KEY } : {}),
  });
  const genshinService = createGenshinStatsService({
    cache,
    ...(config.HOYOLAB_COOKIE ? { hoyolabCookie: config.HOYOLAB_COOKIE } : {}),
  });

  async function resolveNewsConfig() {
    const [row] = await db.select().from(newsSettings).where(eq(newsSettings.guildId, config.DISCORD_GUILD_ID));
    return {
      row: row ?? null,
      channelId: row?.channelId ?? config.NEWS_CHANNEL_ID ?? null,
      promosEnabled: row?.promosEnabled ?? true,
      recapsEnabled: row?.recapsEnabled ?? true,
      liveBetsEnabled: row?.liveBetsEnabled ?? true,
      mentionRoleId: row?.mentionRoleId ?? null,
    };
  }

  async function safeSend(client: Client, logger: Logger, channelId: string, payload: MessageCreateOptions): Promise<string | null> {
    const ch = await fetchPostable(client, channelId);
    if (!ch) return null;
    try {
      const msg = await ch.send(payload);
      return msg.id;
    } catch (err) {
      logger.warn({ err, channelId }, 'не удалось отправить карточку extras в Discord');
      return null;
    }
  }

  async function safeEdit(client: Client, logger: Logger, channelId: string, messageId: string, payload: MessageCreateOptions): Promise<void> {
    const ch = await fetchPostable(client, channelId);
    if (!ch) return;
    try {
      const msg = await ch.messages.fetch(messageId);
      await msg.edit({
        ...(payload.content !== undefined ? { content: payload.content } : {}),
        ...(payload.embeds ? { embeds: payload.embeds } : {}),
        ...(payload.components ? { components: payload.components } : {}),
      });
    } catch (err) {
      logger.warn({ err, channelId, messageId }, 'не удалось обновить карточку ставки в Discord');
    }
  }

  const promosJob: ScheduledJob = {
    name: 'extras:genshin-promos',
    cron: PROMOS_CRON,
    async run(ctx): Promise<void> {
      const cfg = await resolveNewsConfig();
      if (!cfg.channelId || !cfg.promosEnabled) return;
      const active = await fetchActiveGenshinPromos();
      if (active.length === 0) return;

      const existingRows = await db
        .select({ code: genshinPromoSent.code })
        .from(genshinPromoSent)
        .where(
          and(
            eq(genshinPromoSent.guildId, config.DISCORD_GUILD_ID),
            inArray(
              genshinPromoSent.code,
              active.map((c) => c.code),
            ),
          ),
        );
      const seen = new Set(existingRows.map((r) => r.code));
      const fresh = active.filter((c) => !seen.has(c.code));
      if (fresh.length === 0) return;

      const sentId = await safeSend(
        ctx.client,
        ctx.logger,
        cfg.channelId,
        buildGenshinPromosMessage(fresh, {
          isNewAlert: true,
          mentionRoleId: cfg.mentionRoleId,
          publicBaseUrl: config.PUBLIC_BASE_URL,
        }),
      );
      if (!sentId) return;

      await db
        .insert(genshinPromoSent)
        .values(fresh.map((c) => ({ guildId: config.DISCORD_GUILD_ID, code: c.code, rewards: c.rewards })))
        .onConflictDoNothing();
      ctx.logger.info({ count: fresh.length }, 'опубликованы новые промокоды Genshin');
    },
  };

  const genshinResetJob: ScheduledJob = {
    name: 'extras:genshin-resets',
    cron: GENSHIN_RESET_CRON,
    async run(ctx): Promise<void> {
      const cfg = await resolveNewsConfig();
      if (!cfg.channelId || !cfg.promosEnabled) return;
      const reminder = computeGenshinResetReminder(new Date());
      if (!reminder || cfg.row?.lastGenshinReminder === reminder.key) return;

      const base = config.PUBLIC_BASE_URL.trim().replace(/\/+$/u, '');
      const embed = new EmbedBuilder()
        .setColor(0xf5c451)
        .setAuthor({ name: 'Genshin Impact · Напоминание' })
        .setTitle(reminder.title)
        .setDescription(reminder.body)
        .setFooter({ text: /^https?:\/\//iu.test(base) ? `${base}/genshin/today` : 'Genshin Impact' });
      const sentId = await safeSend(ctx.client, ctx.logger, cfg.channelId, {
        ...(cfg.mentionRoleId ? { content: `<@&${cfg.mentionRoleId}>`, allowedMentions: { roles: [cfg.mentionRoleId] } } : { allowedMentions: { parse: [] } }),
        embeds: [embed],
      });
      if (!sentId) return;

      await db
        .insert(newsSettings)
        .values({ guildId: config.DISCORD_GUILD_ID, channelId: cfg.channelId, lastGenshinReminder: reminder.key })
        .onConflictDoUpdate({
          target: newsSettings.guildId,
          set: { lastGenshinReminder: reminder.key, updatedAt: new Date() },
        });
    },
  };

  const recapsJob: ScheduledJob = {
    name: 'extras:deadlock-recaps',
    cron: RECAPS_CRON,
    async run(ctx): Promise<void> {
      const cfg = await resolveNewsConfig();
      if (!cfg.channelId || !cfg.recapsEnabled) return;
      const res = await runDeadlockRecapsCheck({
        db,
        guildId: config.DISCORD_GUILD_ID,
        service: deadlockService,
        send: async (payload) => Boolean(await safeSend(ctx.client, ctx.logger, cfg.channelId!, payload)),
        publicBaseUrl: config.PUBLIC_BASE_URL,
      });
      if (res.sent > 0 || res.seeded > 0) ctx.logger.info(res, 'проверка громких каток Deadlock завершена');
    },
  };

  const snapshotsJob: ScheduledJob = {
    name: 'extras:deadlock-snapshots',
    cron: SNAPSHOTS_CRON,
    async run(ctx): Promise<void> {
      const saved = await recordDailyDeadlockSnapshots({
        db,
        guildId: config.DISCORD_GUILD_ID,
        service: deadlockService,
      });
      if (saved > 0) ctx.logger.info({ saved }, 'ежедневные снимки Deadlock сохранены');
    },
  };

  const liveBetsJob: ScheduledJob = {
    name: 'extras:deadlock-live-bets',
    cron: LIVE_BETS_CRON,
    async run(ctx): Promise<void> {
      const cfg = await resolveNewsConfig();
      if (!cfg.channelId || !cfg.liveBetsEnabled) return;
      const res = await syncAndSettleLiveBets({
        db,
        guildId: config.DISCORD_GUILD_ID,
        channelId: cfg.channelId,
        service: deadlockService,
        grantCoins: (guildId, userId, coins, reason) => progression.grantCoins(guildId, userId, coins, reason),
        sendMessage: (chId, payload) => safeSend(ctx.client, ctx.logger, chId, payload),
        editMessage: (chId, msgId, payload) => safeEdit(ctx.client, ctx.logger, chId, msgId, payload),
        publicBaseUrl: config.PUBLIC_BASE_URL,
      });
      if (res.opened > 0 || res.settled > 0 || res.voided > 0) ctx.logger.info(res, 'тотализатор лайв-матчей Deadlock обновлён');
    },
  };

  const betButtonHandler: EventHandler<typeof Events.InteractionCreate> = {
    event: Events.InteractionCreate,
    async handle(ctx, interaction): Promise<void> {
      if (!interaction.isButton() || !interaction.customId.startsWith(LIVE_BET_PREFIX)) return;
      const parsed = parseLiveBetCustomId(interaction.customId);
      if (!parsed || !interaction.guildId) return;
      try {
        const res = await placeLiveBetPick(db, {
          guildId: interaction.guildId,
          matchId: parsed.matchId,
          accountId: parsed.accountId,
          userId: interaction.user.id,
          pick: parsed.pick,
        });
        const updated = buildLiveBetMessage({
          matchId: res.bet.matchId,
          accountId: res.bet.accountId,
          playerName: res.bet.playerName,
          heroName: res.bet.heroName,
          side: res.bet.side,
          winVotes: res.winVotes,
          lossVotes: res.lossVotes,
          status: res.bet.status,
          won: res.bet.won,
          publicBaseUrl: config.PUBLIC_BASE_URL,
        });
        await interaction.update({
          ...(updated.embeds ? { embeds: updated.embeds } : {}),
          ...(updated.components ? { components: updated.components } : {}),
        });
      } catch (err) {
        const msg = err instanceof UserError ? err.message : 'Не удалось принять голос — попробуй ещё раз.';
        if (!(err instanceof UserError)) ctx.logger.warn({ err, customId: interaction.customId }, 'ошибка кнопки ставки');
        await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
      }
    },
  };

  const giPromosCmd: CommandDefinition = {
    builder: new SlashCommandBuilder().setName('gipromos').setDescription('Актуальные промокоды Genshin Impact с активацией в 1 клик'),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const codes = await fetchActiveGenshinPromos();
      await interaction.editReply(toReply(buildGenshinPromosMessage(codes, { publicBaseUrl: config.PUBLIC_BASE_URL })));
    },
  };

  const giTodayCmd: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('gitoday')
      .setDescription('Какие книжки талантов фармить сегодня в Genshin под твою витрину')
      .addStringOption((opt) => opt.setName('uid').setDescription('UID Genshin (если пусто — твой привязанный)'))
      .addStringOption((opt) =>
        opt
          .setName('сервер')
          .setDescription('Регион сервера')
          .addChoices({ name: 'EU', value: 'eu' }, { name: 'NA', value: 'na' }, { name: 'Asia', value: 'asia' }),
      ),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const rawUid = interaction.options.getString('uid')?.trim();
      let uid = rawUid ? parseGenshinUid(rawUid) : null;
      if (rawUid && !uid) throw new UserError('Некорректный UID Genshin (ожидается 9–10 цифр).');
      if (!uid) {
        const [acc] = await db
          .select({ externalId: gameAccounts.externalId })
          .from(gameAccounts)
          .where(and(eq(gameAccounts.userId, interaction.user.id), eq(gameAccounts.provider, 'enka')))
          .limit(1);
        uid = acc ? parseGenshinUid(acc.externalId) : null;
      }
      const pickedServer = interaction.options.getString('сервер') as GenshinServerRegion | null;
      const server: GenshinServerRegion = pickedServer ?? (uid ? mapRegion(regionFromUid(uid)) : 'eu');
      const card = uid ? (await genshinService.getPlayerCard(uid).catch(() => null))?.card ?? null : null;
      const report = buildTodayFarmReport({ now: new Date(), server, card });
      await interaction.editReply(toReply(buildGenshinTodayMessage(report, config.PUBLIC_BASE_URL)));
    },
  };

  const giAkashaCmd: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('giakasha')
      .setDescription('Мини-Akasha сервера: рейтинг Genshin по честному C0 или абсолютному DPS')
      .addStringOption((opt) => opt.setName('герой').setDescription('Имя персонажа (если пусто — сводка всех лидеров)').setMaxLength(50))
      .addStringOption((opt) =>
        opt
          .setName('режим')
          .setDescription('Способ сравнения (по умолчанию: Честный C0)')
          .addChoices(
            { name: 'Честный C0 (как Akasha)', value: 'fair' },
            { name: 'Абсолютный (своя пачка + C)', value: 'account' },
            { name: 'Эталонная пачка + консты', value: 'benchmark' },
          ),
      ),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const entries = await loadGenshinClubCards({ db, service: genshinService });
      const groups = buildAkashaGroups(entries.map((e) => ({ uid: e.card.uid, owner: e.card.nickname, card: e.card })));
      const query = interaction.options.getString('герой');
      const mode = (interaction.options.getString('режим') ?? 'fair') as DpsRankingMode;
      await interaction.editReply(toReply(buildAkashaDiscordEmbed(groups, query, config.PUBLIC_BASE_URL, mode)));
    },
  };

  const giDpsCmd: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('gidps')
      .setDescription('Топ персонажей аккаунта Genshin по чистому DPS (в своей лучшей пачке и C0)')
      .addStringOption((opt) => opt.setName('uid').setDescription('UID Genshin (если пусто — твой привязанный)')),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const rawUid = interaction.options.getString('uid')?.trim();
      let uid = rawUid ? parseGenshinUid(rawUid) : null;
      if (rawUid && !uid) throw new UserError('Некорректный UID Genshin (9–10 цифр).');
      if (!uid) {
        const [acc] = await db
          .select({ externalId: gameAccounts.externalId })
          .from(gameAccounts)
          .where(and(eq(gameAccounts.userId, interaction.user.id), eq(gameAccounts.provider, 'enka')))
          .limit(1);
        uid = acc ? parseGenshinUid(acc.externalId) : null;
      }
      if (!uid) throw new UserError('Привяжи Genshin через `/link genshin` или передай UID: `/gidps uid:<цифры>`.');
      const { card } = await genshinService.getPlayerCard(uid).catch(() => {
        throw new UserError('Не удалось загрузить профиль из Enka.Network — попробуй через минуту.');
      });
      const merged = await loadMergedEnkaRoster(db, card, { saveCurrent: true });
      const evals = evaluateAccountDps(merged.card);
      await interaction.editReply(toReply(buildAccountDpsDiscordMessage(merged.card, evals, config.PUBLIC_BASE_URL)));
    },
  };

  const dlBalanceCmd: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('dlbalance')
      .setDescription('Собрать 2 равные команды Deadlock (до 6v6) из участников твоего войса'),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const member = interaction.member;
      const voiceChannel = member instanceof GuildMember ? member.voice.channel : null;
      if (!voiceChannel) {
        throw new UserError('Зайди в голосовой канал — команда соберёт всех участников оттуда.');
      }
      const humans = [...voiceChannel.members.values()].filter((m) => !m.user.bot).slice(0, 12);
      if (humans.length < 2) {
        throw new UserError('В голосовом канале нужно минимум 2 игрока (без ботов).');
      }

      const links = await db
        .select({ userId: gameAccounts.userId, externalId: gameAccounts.externalId })
        .from(gameAccounts)
        .where(
          and(
            eq(gameAccounts.provider, 'steam'),
            inArray(
              gameAccounts.userId,
              humans.map((h) => h.id),
            ),
          ),
        );
      const steamByUser = new Map<string, number>();
      for (const l of links) {
        const id = parseDeadlockAccountId(l.externalId);
        if (id !== null && !steamByUser.has(l.userId)) steamByUser.set(l.userId, id);
      }

      const players: BalancePlayerInput[] = await Promise.all(
        humans.map(async (h): Promise<BalancePlayerInput> => {
          const accountId = steamByUser.get(h.id);
          if (accountId === undefined) return { id: h.id, name: h.displayName, rankScore: 50, rankLabel: 'без Steam' };
          const res = await deadlockService.getPlayerCard(accountId).catch(() => null);
          if (!res) return { id: h.id, name: h.displayName, rankScore: 50, rankLabel: 'нет данных' };
          return {
            id: h.id,
            name: h.displayName,
            rankScore: badgeToRankScore(res.card.rank?.badge),
            ...(res.card.rank?.label ? { rankLabel: res.card.rank.label } : {}),
            winrate: res.card.totals.winrate,
            kda: res.card.totals.kda,
            mainHero: res.card.topHeroes[0]?.name ?? null,
          };
        }),
      );
      const result = balanceTeams6v6(players);
      await interaction.editReply(toReply(buildBalanceMessage(result, config.PUBLIC_BASE_URL)));
    },
  };

  const dlNoteCmd: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('dlnote')
      .setDescription('Добавить заметку на игрока Deadlock (Avoid / Nemesis Book)')
      .addStringOption((opt) => opt.setName('игрок').setDescription('Ник Steam или SteamID').setRequired(true).setMaxLength(80))
      .addStringOption((opt) =>
        opt
          .setName('тег')
          .setDescription('Категория')
          .setRequired(true)
          .addChoices(
            { name: 'Avoid (избегать)', value: 'avoid' },
            { name: 'Nemesis (опасный враг)', value: 'nemesis' },
            { name: 'Carry (сильный тиммейт)', value: 'carry' },
            { name: 'Заметка', value: 'note' },
          ),
      )
      .addStringOption((opt) => opt.setName('текст').setDescription('Короткая заметка').setRequired(true).setMaxLength(240)),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const guildId = interaction.guildId ?? config.DISCORD_GUILD_ID;
      const query = interaction.options.getString('игрок', true).trim();
      const accountId = await deadlockService.resolveAccountQuery(query);
      if (accountId === null) throw new UserError('Игрок не найден — передай точный SteamID3/64 или ник.');
      const card = (await deadlockService.getPlayerCard(accountId).catch(() => null))?.card ?? null;
      const saved = await upsertPlayerNote(db, guildId, {
        targetAccountId: accountId,
        targetName: card?.name ?? query,
        tag: sanitizeNoteTag(interaction.options.getString('тег', true)),
        note: interaction.options.getString('текст', true),
        authorName: interaction.user.displayName,
      });
      const base = config.PUBLIC_BASE_URL.trim().replace(/\/+$/u, '');
      await interaction.editReply(
        `Заметка сохранена: **[${saved.tag.toUpperCase()}] ${saved.targetName}** (\`${saved.targetAccountId}\`) — ${saved.note}${/^https?:\/\//iu.test(base) ? `\n${base}/deadlock/notes` : ''}`,
      );
    },
  };

  const dlBetCmd: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('dlbet')
      .setDescription('Открыть бесплатную ставку на текущий лайв-матч соклановца в Deadlock')
      .addStringOption((opt) => opt.setName('игрок').setDescription('Ник игрока клуба (необязательно — возьмёт первого в эфире)').setMaxLength(60)),
    defer: { ephemeral: false },
    async execute(interaction): Promise<void> {
      const guildId = interaction.guildId ?? config.DISCORD_GUILD_ID;
      const q = interaction.options.getString('игрок')?.trim().toLowerCase() ?? '';
      const [links, active] = await Promise.all([listVerifiedSteamClubLinks(db), deadlockService.getActiveMatches().catch(() => [])]);
      const byAcc = new Map(links.map((l) => [l.accountId, l]));

      let hit: { matchId: number; accountId: number; userId: string; name: string; heroName: string; side: 'amber' | 'sapphire' } | null = null;
      for (const m of active) {
        for (const side of ['amber', 'sapphire'] as const) {
          for (const p of m[side]) {
            const link = byAcc.get(p.accountId);
            if (!link) continue;
            if (q && !link.discordName.toLowerCase().includes(q) && !p.heroName.toLowerCase().includes(q)) continue;
            hit = { matchId: m.matchId, accountId: link.accountId, userId: link.userId, name: link.discordName, heroName: p.heroName, side };
            break;
          }
          if (hit) break;
        }
        if (hit) break;
      }
      if (!hit) {
        throw new UserError('Никто из привязанных игроков клуба сейчас не найден среди доступных лайв-матчей Deadlock.');
      }

      const payload = buildLiveBetMessage({
        matchId: hit.matchId,
        accountId: hit.accountId,
        playerName: hit.name,
        heroName: hit.heroName,
        side: hit.side,
        winVotes: 0,
        lossVotes: 0,
        status: 'open',
        publicBaseUrl: config.PUBLIC_BASE_URL,
      });
      const replyMsg = await interaction.editReply(toReply(payload));
      await db
        .insert(deadlockLiveBets)
        .values({
          guildId,
          matchId: hit.matchId,
          accountId: hit.accountId,
          playerUserId: hit.userId,
          playerName: hit.name,
          heroName: hit.heroName,
          side: hit.side,
          channelId: interaction.channelId,
          messageId: replyMsg.id,
          status: 'open',
        })
        .onConflictDoNothing();
    },
  };

  return {
    name: 'extras',
    commands: [giPromosCmd, giTodayCmd, giAkashaCmd, giDpsCmd, dlBalanceCmd, dlNoteCmd, dlBetCmd],
    events: [betButtonHandler],
    jobs: [promosJob, genshinResetJob, recapsJob, snapshotsJob, liveBetsJob],
  };
}
