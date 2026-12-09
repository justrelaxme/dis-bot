import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  SlashCommandBuilder,
  type ButtonInteraction,
  type Guild,
  type Interaction,
  type ModalSubmitInteraction,
  type StringSelectMenuInteraction,
} from 'discord.js';
import { UserError, describeForUser } from '../../../core/errors.js';
import type { Logger } from '../../../core/logger.js';
import type { CommandDefinition, EventHandler, ModuleContext } from '../../../core/module.js';
import type { ChannelsGateway } from '../discord/channels.js';
import {
  BTN_CHECKIN,
  BTN_PANEL_CREATE,
  BTN_PANEL_FIND,
  BTN_PANEL_HELP,
  BTN_PANEL_SOLO,
  MODAL_TEAM_NAME,
  SELECT_TEAM_JOIN,
  nextStepText,
  rosterFullNudge,
  teamNameModal,
  teamPicker,
} from '../discord/onboarding.js';
import type { DraftGroup } from '../draft/pools.js';
import { TOURNAMENT_GAME_LABELS } from '../games.js';
import type { TournamentEventsGateway } from '../discord/events.js';
import { postMatchCards } from '../discord/match-card.js';
import { isOrganizer, type StaffDeps } from '../discord/staff.js';
import { syncTournament } from '../discord/sync.js';
import { parseScore, type MatchScore } from '../score.js';
import { hasUsableLink, linkCommandFor } from '../services/strength.js';
import type { DeadlockVerifier } from '../services/deadlock-verify.js';
import type { DotaVerifier } from '../services/dota-verify.js';
import type { DraftsService } from '../services/drafts.js';
import type { MessagesService } from '../services/messages.js';
import type { TournamentsService } from '../services/tournaments.js';

/**
 * Идентификаторы кнопок. Короткие намеренно: Discord ограничивает custom_id сотней
 * символов, а формат «префикс:число» разбирается однозначно и не ломается от имён команд.
 */
const BTN_JOIN = 'tj';
const BTN_CONFIRM = 'mc';
/** «Не так было» — обрабатывает discord/match-flow.ts: окно с причиной и сигнал в штаб. */
const BTN_DISPUTE = 'md';

export interface PlayDeps {
  tournaments: TournamentsService;
  channels: ChannelsGateway;
  publicBaseUrl: string;
  /**
   * Проверка результата по данным Dota. Необязательна: без ключей и без сети турнир
   * должен идти обычным путём, а не отказывать в приёме результата.
   */
  dotaVerifier?: DotaVerifier;
  /** Проверка результата по данным Deadlock (`api.deadlock-api.com`). Тоже необязательна. */
  deadlockVerifier?: DeadlockVerifier;
  /**
   * Драфт перед матчем. Необязателен: дисциплины без драфта (LoL, TFT) и недоступный
   * справочник героев — штатные состояния, матч играется и без него.
   */
  drafts?: DraftsService;
  /**
   * Учёт отправленных сообщений — чтобы убрать за собой панель регистрации и напоминания.
   * Необязателен: без него турнир идёт как раньше, просто сор в канале остаётся.
   */
  messages?: MessagesService;
  /** Афиша во вкладке «События». Необязательна: без права её просто не будет. */
  events?: TournamentEventsGateway;
  /**
   * Позвать организатора: спор, неявка, отказ, который бот сам не исправит. Необязателен —
   * без него споры по-прежнему решает «Управление сервером», просто никто не зовёт.
   */
  staff?: StaffDeps;
}

function requireGuild(guild: Guild | null): Guild {
  if (!guild) throw new UserError('Эта команда работает только на сервере.');
  return guild;
}

/**
 * Хвост со счётом к сообщению о результате: « со счётом 13:8 (Пантеры — Кобры)». Названия
 * сторон обязательны — без них «13:8» не говорит, у кого тринадцать, а порядок сторон в базе
 * не совпадает с тем, как счёт вводили.
 */
function scoreSuffix(
  score: MatchScore | undefined,
  match: { entrantAId: number | null; entrantBId: number | null },
  nameOf: (id: number) => string,
): string {
  if (!score || match.entrantAId === null || match.entrantBId === null) return '';
  return ` со счётом ${score.a}:${score.b} (${nameOf(match.entrantAId)} — ${nameOf(match.entrantBId)})`;
}

async function currentTournament(deps: PlayDeps, guild: Guild) {
  const tournament = await deps.tournaments.current(guild.id);
  if (!tournament) throw new UserError('Сейчас на сервере нет турнира.');
  return tournament;
}

/** Карточка команды с кнопкой: состав добирается сам, капитану не надо звать по одному. */
function teamCard(entrantId: number, teamName: string, have: number, need: number): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`${BTN_JOIN}:${entrantId}`)
      .setLabel(have >= need ? `${teamName}: состав собран` : `Вступить в «${teamName}» (${have}/${need})`)
      .setStyle(have >= need ? ButtonStyle.Secondary : ButtonStyle.Success)
      .setDisabled(have >= need),
  );
}

export function createTeamCommand(deps: PlayDeps): CommandDefinition {
  return {
    defer: { ephemeral: false },
    builder: new SlashCommandBuilder()
      .setName('team')
      .setDescription('Команда для турнира')
      .addSubcommand((sub) =>
        sub
          .setName('create')
          .setDescription('Создать команду и вывесить карточку с кнопкой «Вступить»')
          .addStringOption((option) =>
            option.setName('name').setDescription('Название команды').setRequired(true).setMaxLength(60),
          ),
      )
      .addSubcommand((sub) => sub.setName('leave').setDescription('Выйти из команды'))
      .addSubcommand((sub) => sub.setName('roster').setDescription('Кто в составе'))
      .addSubcommand((sub) =>
        sub
          .setName('add')
          .setDescription('Капитану: добавить игрока в состав — в том числе замену во время турнира')
          .addUserOption((option) =>
            option.setName('user').setDescription('Кого добавить').setRequired(true),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName('kick')
          .setDescription('Капитану: убрать игрока из состава')
          .addUserOption((option) =>
            option.setName('user').setDescription('Кого убрать').setRequired(true),
          ),
      ),

    async execute(interaction, ctx): Promise<void> {
      const guild = requireGuild(interaction.guild);
      const tournament = await currentTournament(deps, guild);
      const subcommand = interaction.options.getSubcommand();

      if (subcommand === 'create') {
        const name = interaction.options.getString('name', true);
        const entrant = await deps.tournaments.createEntrant(tournament.id, interaction.user.id, name);

        if (tournament.entryMode === 'solo') {
          await interaction.editReply({
            content: `<@${interaction.user.id}> записан(а) в турнир как **${entrant.displayName}**. Перед стартом отметься: \`/checkin\`.`,
          });
          return;
        }

        await interaction.editReply({
          content: `**${entrant.displayName}** собирает состав на «${tournament.name}». Нужно ${tournament.teamSize} человек — жмите кнопку.`,
          components: [teamCard(entrant.id, entrant.displayName, 1, tournament.teamSize)],
        });
        return;
      }

      if (subcommand === 'leave') {
        await deps.tournaments.leaveEntrant(tournament.id, interaction.user.id);
        await interaction.editReply({ content: `<@${interaction.user.id}> вышел(ла) из состава.` });
        return;
      }

      if (subcommand === 'roster') {
        const entrant = await deps.tournaments.entrantOfUser(tournament.id, interaction.user.id);
        if (!entrant) throw new UserError('Ты пока не участвуешь. Собрать команду: `/team create`.');
        const members = await deps.tournaments.membersOf(entrant.id);
        await interaction.editReply({
          content: [
            `**${entrant.displayName}** — ${members.length} из ${tournament.teamSize}`,
            members.map((id) => `• <@${id}>${id === entrant.captainUserId ? ' (капитан)' : ''}`).join('\n'),
            entrant.checkedInAt ? 'Состав отмечен.' : 'Капитану надо отметить состав: `/checkin`.',
          ].join('\n'),
        });
        return;
      }

      if (subcommand === 'add' || subcommand === 'kick') {
        const target = interaction.options.getUser('user', true);
        if (target.bot) throw new UserError('Бота в состав не записать.');

        const change =
          subcommand === 'add'
            ? await deps.tournaments.addMember(tournament.id, interaction.user.id, target.id)
            : await deps.tournaments.removeMember(tournament.id, interaction.user.id, target.id);

        // Комната команды закрывалась по списку, который был на старте. Пришедшего надо
        // пустить, ушедшего — вывести, иначе замена работает только в базе.
        if (change.entrant.voiceChannelId) {
          await deps.channels.setTeamVoiceAccess({
            guild,
            channelId: change.entrant.voiceChannelId,
            userId: target.id,
            allowed: subcommand === 'add',
          });
        }
        // И ветку идущего матча: она собиралась по составу на момент, когда матч стал
        // играбельным, и замена не видела, где соперники договариваются о лобби.
        if (change.duringTournament) {
          for (const threadId of await deps.tournaments.openThreadsOf(change.entrant.id)) {
            await deps.channels.setThreadMember({ guild, threadId, userId: target.id, present: subcommand === 'add' });
          }
        }

        const tail = change.duringTournament
          ? ' Турнир идёт — замена уже в силе, комната команды переоткрыта.'
          : change.rosterSize >= tournament.teamSize
            ? ' Состав полный, можно отмечаться: `/checkin`.'
            : ` Осталось добрать ${tournament.teamSize - change.rosterSize}.`;

        // Про отсутствующую привязку говорим сразу, а не молчим до жеребьёвки: без неё
        // игрок считается нулевой силой, и состав окажется сеян ниже, чем есть на самом деле.
        const unlinked =
          subcommand === 'add' &&
          tournament.requireVerified &&
          !(await hasUsableLink(ctx.db, target.id, tournament.game))
            ? `\n\nУ <@${target.id}> нет подтверждённой привязки к ${TOURNAMENT_GAME_LABELS[tournament.game]} — играть это не мешает, но в жеребьёвке он считается без ранга. Привязать: \`${linkCommandFor(tournament.game)}\`.`
            : '';

        await interaction.editReply({
          content:
            (subcommand === 'add'
              ? `<@${target.id}> в составе **${change.entrant.displayName}** — ${change.rosterSize} из ${tournament.teamSize}.${tail}`
              : `<@${target.id}> убран(а) из **${change.entrant.displayName}** — ${change.rosterSize} из ${tournament.teamSize}.${tail}`) +
            unlinked,
        });
        return;
      }

      throw new UserError('Неизвестная подкоманда.');
    },
  };
}

export function createCheckinCommand(deps: PlayDeps): CommandDefinition {
  return {
    defer: { ephemeral: true },
    builder: new SlashCommandBuilder()
      .setName('checkin')
      .setDescription('Отметить состав перед стартом — без этого в сетку не попадёте'),

    async execute(interaction, ctx): Promise<void> {
      const guild = requireGuild(interaction.guild);
      const tournament = await currentTournament(deps, guild);
      const entrant = await deps.tournaments.checkIn(tournament.id, interaction.user.id);
      const members = await deps.tournaments.membersOf(entrant.id);

      // Отметка не блокируется отсутствием привязок — иначе на сервере, где ещё никто не
      // привязался, первый турнир не состоялся бы вообще. Но сказать об этом надо здесь:
      // дальше жеребьёвка, и без ранга человек уйдёт в неё нулевой силой.
      const unlinked = tournament.requireVerified
        ? (
            await Promise.all(
              members.map(async (userId) =>
                (await hasUsableLink(ctx.db, userId, tournament.game)) ? null : userId,
              ),
            )
          ).filter((userId): userId is string => userId !== null)
        : [];

      const short = members.length < tournament.teamSize;

      await interaction.editReply({
        content: [
          `**${entrant.displayName}** отмечен(а) — ${members.length} из ${tournament.teamSize} в составе.`,
          short
            ? 'Состав неполный — в сетку попадёте, но играть придётся меньшим числом. Добрать: кнопкой под объявлением или `/team add`.'
            : null,
          unlinked.length > 0
            ? `Без подтверждённой привязки к ${TOURNAMENT_GAME_LABELS[tournament.game]}: ${unlinked.map((id) => `<@${id}>`).join(', ')}. В жеребьёвке они считаются без ранга — \`${linkCommandFor(tournament.game)}\`.`
            : null,
          `Сетка: ${deps.publicBaseUrl}/t/${tournament.id}`,
        ]
          .filter((line) => line !== null)
          .join('\n'),
      });
    },
  };
}

/** Кнопки подтверждения результата: соперник жмёт, а не набирает команду. */
function matchButtons(matchId: number): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`${BTN_CONFIRM}:${matchId}`).setLabel('Подтвердить').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`${BTN_DISPUTE}:${matchId}`).setLabel('Не так было').setStyle(ButtonStyle.Danger),
  );
}

export function createMatchCommand(deps: PlayDeps): CommandDefinition {
  return {
    defer: { ephemeral: false },
    builder: new SlashCommandBuilder()
      .setName('match')
      .setDescription('Результаты матчей')
      .addSubcommand((sub) =>
        sub
          .setName('report')
          .setDescription('Заявить результат своего матча')
          .addStringOption((option) =>
            option
              .setName('outcome')
              .setDescription('Чем закончилось')
              .setRequired(true)
              .addChoices({ name: 'Мы выиграли', value: 'win' }, { name: 'Мы проиграли', value: 'loss' }),
          )
          .addStringOption((option) =>
            option
              .setName('score')
              .setDescription('Счёт, свой первым: 13:8 или 2-1. Не обязательно')
              .setMaxLength(7),
          )
          .addStringOption((option) =>
            option
              .setName('dota_match')
              .setDescription('ID матча Dota — бот проверит сам, и подтверждение соперника не понадобится')
              .setMaxLength(12),
          )
          .addStringOption((option) =>
            option
              .setName('deadlock_match')
              .setDescription('ID матча Deadlock — бот проверит сам, и подтверждение соперника не понадобится')
              .setMaxLength(12),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName('resolve')
          .setDescription('Организатор: решить спорный матч')
          .addIntegerOption((option) =>
            option.setName('match').setDescription('Номер матча').setRequired(true).setAutocomplete(true),
          )
          .addStringOption((option) =>
            option.setName('winner').setDescription('Название победителя').setRequired(true).setAutocomplete(true),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName('walkover')
          .setDescription('Организатор: победа без игры при неявке')
          .addIntegerOption((option) =>
            option.setName('match').setDescription('Номер матча').setRequired(true).setAutocomplete(true),
          )
          .addStringOption((option) =>
            option.setName('winner').setDescription('Название явившегося').setRequired(true).setAutocomplete(true),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName('correct')
          .setDescription('Организатор: исправить закрытый результат, пока следующий матч не начался')
          .addIntegerOption((option) =>
            option.setName('match').setDescription('Номер матча').setRequired(true).setAutocomplete(true),
          )
          .addStringOption((option) =>
            option.setName('winner').setDescription('Настоящий победитель').setRequired(true).setAutocomplete(true),
          ),
      ),

    async execute(interaction, ctx): Promise<void> {
      const guild = requireGuild(interaction.guild);
      const tournament = await currentTournament(deps, guild);
      const subcommand = interaction.options.getSubcommand();

      if (subcommand === 'report') {
        const match = await deps.tournaments.currentMatchOf(tournament.id, interaction.user.id);
        if (!match) throw new UserError('У тебя нет матча, который сейчас можно отметить.');

        const mine = await deps.tournaments.entrantOfUser(tournament.id, interaction.user.id);
        if (!mine) throw new UserError('Ты не участвуешь в этом турнире.');

        const opponentId = match.entrantAId === mine.id ? match.entrantBId : match.entrantAId;
        if (opponentId === null) throw new UserError('В этом матче ещё не известен соперник.');

        const won = interaction.options.getString('outcome', true) === 'win';
        const winnerId = won ? mine.id : opponentId;

        /**
         * Счёт вводится со своей стороны первым — так его и называет игрок: «мы тринадцать,
         * они восемь». В базе он хранится по сторонам матча, поэтому здесь переворачивается,
         * если заявляющий оказался стороной B.
         */
        const rawScore = interaction.options.getString('score');
        let score: MatchScore | undefined;
        if (rawScore) {
          const parsed = parseScore(rawScore);
          if (!parsed.ok) throw new UserError(parsed.reason);
          score =
            match.entrantAId === mine.id
              ? parsed.score
              : { a: parsed.score.b, b: parsed.score.a };
        }

        const view = await deps.tournaments.bracket(tournament.id);
        const nameOf = (id: number): string =>
          view.entrants.find((entrant) => entrant.id === id)?.displayName ?? '?';

        // Проверка по данным игры (OpenDota для Dota 2, Deadlock API для Deadlock).
        // Если игрок указал ID в поле от другой игры, не игнорируем это молча — иначе он
        // решит, что результат проверился автоматически.
        const dotaMatchId = interaction.options.getString('dota_match');
        const deadlockMatchId = interaction.options.getString('deadlock_match');
        if (dotaMatchId && deadlockMatchId) {
          throw new UserError('Укажи только один ID матча — для дисциплины текущего турнира.');
        }
        if (dotaMatchId && tournament.game !== 'dota2') {
          throw new UserError(
            tournament.game === 'deadlock'
              ? 'Сейчас идёт турнир по Deadlock — передай ID в опцию `deadlock_match`, а не `dota_match`.'
              : `Сейчас идёт турнир по ${TOURNAMENT_GAME_LABELS[tournament.game]} — опция \`dota_match\` работает только для Dota 2.`,
          );
        }
        if (deadlockMatchId && tournament.game !== 'deadlock') {
          throw new UserError(
            tournament.game === 'dota2'
              ? 'Сейчас идёт турнир по Dota 2 — передай ID в опцию `dota_match`, а не `deadlock_match`.'
              : `Сейчас идёт турнир по ${TOURNAMENT_GAME_LABELS[tournament.game]} — опция \`deadlock_match\` работает только для Deadlock.`,
          );
        }

        const externalMatchId = dotaMatchId ?? deadlockMatchId;
        const verifyMatch =
          dotaMatchId && deps.dotaVerifier && tournament.game === 'dota2'
            ? () =>
                deps.dotaVerifier!.verify({
                  dotaMatchId,
                  entrantAId: mine.id,
                  entrantBId: opponentId,
                  notBefore: tournament.startedAt,
                })
            : deadlockMatchId && deps.deadlockVerifier && tournament.game === 'deadlock'
              ? () =>
                  deps.deadlockVerifier!.verify({
                    deadlockMatchId,
                    entrantAId: mine.id,
                    entrantBId: opponentId,
                    notBefore: tournament.startedAt,
                  })
              : null;

        if (externalMatchId && verifyMatch) {
          const verdict = await verifyMatch();

          if (verdict.kind === 'decided' && verdict.winnerEntrantId !== winnerId) {
            throw new UserError(
              [
                `По данным матча \`${externalMatchId}\` победила **${nameOf(verdict.winnerEntrantId)}**, а не то, что заявлено.`,
                'Заявку не принял. Если ID матча указан неверно — повтори с правильным, а если данные врут, зови организатора: `/match resolve` решит спор.',
              ].join('\n'),
            );
          }

          if (verdict.kind === 'decided') {
            const settled = await deps.tournaments.settle(
              match.id,
              winnerId,
              interaction.user.id,
              'verified',
              false,
              score,
            );
            await interaction.editReply({
              content: [
                `Матч №${match.id}: победа **${nameOf(winnerId)}**${scoreSuffix(score, match, nameOf)} — подтверждено данными матча \`${externalMatchId}\`.`,
                `Соперника ждать не надо: узнал ${verdict.identifiedA + verdict.identifiedB} игроков по разные стороны.`,
                settled.finished
                  ? `\n🏆 Турнир завершён. Победитель — **${nameOf(winnerId)}**.`
                  : `Сетка: ${deps.publicBaseUrl}/t/${tournament.id}`,
              ].join('\n'),
            });
            // Раньше здесь стоял голый return: матч закрывался, а следующий оставался без
            // ветки и драфта, и финал, закрытый проверкой, не убирал комнаты и не объявлял итог.
            await syncTournament(deps, guild, tournament.id, ctx.logger);
            return;
          }

          // Проверить не вышло — говорим почему и идём обычным путём, не отказывая.
          await deps.tournaments.report(match.id, interaction.user.id, winnerId, score);
          const opponentMembers = await deps.tournaments.membersOf(opponentId);
          await interaction.editReply({
            content: [
              `Матч №${match.id}: заявлена победа **${nameOf(winnerId)}**${scoreSuffix(score, match, nameOf)}.`,
              `Проверить по матчу \`${externalMatchId}\` не получилось: ${verdict.reason}`,
              `${opponentMembers.map((id) => `<@${id}>`).join(' ')} — подтвердите или оспорьте.`,
              'Если не ответить час, результат примется сам.',
            ].join('\n'),
            components: [matchButtons(match.id)],
          });
          return;
        }

        await deps.tournaments.report(match.id, interaction.user.id, winnerId, score);
        const opponentMembers = await deps.tournaments.membersOf(opponentId);
        const verifyOptionHint =
          tournament.game === 'dota2' && deps.dotaVerifier
            ? 'dota_match'
            : tournament.game === 'deadlock' && deps.deadlockVerifier
              ? 'deadlock_match'
              : null;

        await interaction.editReply({
          content: [
            `Матч №${match.id}: заявлена победа **${nameOf(winnerId)}**${scoreSuffix(score, match, nameOf)}.`,
            `${opponentMembers.map((id) => `<@${id}>`).join(' ')} — подтвердите или оспорьте.`,
            'Если не ответить час, результат примется сам.',
            ...(verifyOptionHint
              ? ['', `В следующий раз можно указать \`${verifyOptionHint}:<ID матча>\` — тогда бот проверит сам, и ждать соперника не придётся.`]
              : []),
          ].join('\n'),
          components: [matchButtons(match.id)],
        });
        return;
      }

      // Организаторские подкоманды: проверяем право здесь, а не на уровне команды —
      // иначе /match report тоже стал бы админским.
      // Организатор — «Управление сервером» или роль организаторов из `/tournament settings`:
      // споры могут разбирать и те, кому доверили турниры, но не весь сервер.
      const settings = (await deps.staff?.settings.get(guild.id).catch(() => null)) ?? null;
      if (!isOrganizer(interaction.member, settings)) {
        throw new UserError('Это может только организатор турнира.');
      }

      const matchId = interaction.options.getInteger('match', true);
      const winnerName = interaction.options.getString('winner', true).trim().toLowerCase();
      const view = await deps.tournaments.bracket(tournament.id);
      const targetMatch = view.matches.find((row) => row.id === matchId);
      if (!targetMatch) {
        throw new UserError(`Матч №${matchId} не относится к текущему турниру «${tournament.name}».`);
      }
      const winner = view.entrants.find((entrant) => entrant.displayName.toLowerCase() === winnerName);
      if (!winner) throw new UserError(`В турнире нет участника «${winnerName}».`);

      if (subcommand === 'correct') {
        const { staleThreads } = await deps.tournaments.correct(matchId, interaction.user.id, winner.id);
        // Ветки следующих матчей собирались с прежними составами — в них не те люди. Новые
        // заведёт синхронизатор, уже с теми, кто играет.
        for (const threadId of staleThreads) await deps.channels.deleteThread(guild, threadId);
        await interaction.editReply({
          content: `Матч №${matchId} исправлен: победа **${winner.displayName}**. Следующие матчи пересобраны под новый исход.`,
        });
        await syncTournament(deps, guild, tournament.id, ctx.logger);
        return;
      }

      const result =
        subcommand === 'resolve'
          ? await deps.tournaments.resolve(matchId, interaction.user.id, winner.id)
          : await deps.tournaments.walkover(matchId, interaction.user.id, winner.id);

      await interaction.editReply({
        content: `Матч №${matchId}: победа **${winner.displayName}**${subcommand === 'walkover' ? ' без игры' : ''}.${result.finished ? `\n\n🏆 Турнир завершён. Победитель — **${winner.displayName}**.` : ''}`,
      });

      await syncTournament(deps, guild, tournament.id, ctx.logger);
    },
  };
}

/**
 * Создаёт комнаты матчам, которым они нужны. Вызывается после каждого изменения сетки:
 * выборка идёт по отсутствию ветки, поэтому повторный вызов добирает то, что не удалось
 * создать в прошлый раз, и ничего не дублирует.
 *
 * Каналы команд приватные, значит без этой комнаты соперники друг с другом не свяжутся —
 * а им надо договориться о лобби, пароле и времени.
 */
export async function ensureMatchThreads(deps: PlayDeps, guild: Guild, tournamentId: number): Promise<void> {
  const tournament = await deps.tournaments.byId(tournamentId);
  if (!tournament.matchParentId) return;

  const pending = await deps.tournaments.matchesNeedingThread(tournamentId);
  if (pending.length === 0) return;

  const view = await deps.tournaments.bracket(tournamentId);
  const nameOf = (id: number | null): string =>
    view.entrants.find((entrant) => entrant.id === id)?.displayName ?? '?';

  for (const match of pending) {
    const [a, b] = await Promise.all([
      deps.tournaments.membersOf(match.entrantAId ?? 0),
      deps.tournaments.membersOf(match.entrantBId ?? 0),
    ]);

    const threadId = await deps.channels.createMatchThread({
      guild,
      parentId: tournament.matchParentId,
      title: `Матч ${match.id}: ${nameOf(match.entrantAId)} — ${nameOf(match.entrantBId)}`,
      memberIds: [...a, ...b],
    });
    if (!threadId) continue;
    // Ветку успел завести другой путь — наша лишняя: две ветки на матч это два места для
    // договорённостей, и половина из них потеряется.
    if (!(await deps.tournaments.attachThread(match.id, threadId))) {
      await deps.channels.deleteThread(guild, threadId);
    }
  }
}

/**
 * Драфт каждому матчу, который уже можно играть: вето карт в Valorant, баны и пики героев
 * в Dota. Ссылка на действие уходит капитанам **в личку** — на сайте нет входа, и токен в
 * ссылке это единственный способ отличить капитана от зрителя. Публичная ссылка идёт в
 * ветку матча: остальным драфт видно, но нажать они ничего не могут.
 *
 * Отказ Discord здесь ничего не отменяет: драфт уже создан, ссылку можно взять из ветки.
 */
async function ensureMatchDrafts(deps: PlayDeps, guild: Guild, tournamentId: number): Promise<void> {
  if (!deps.drafts) return;
  const drafts = deps.drafts;

  const tournament = await deps.tournaments.byId(tournamentId);
  const pending = await drafts.matchesNeedingDraft(tournamentId);
  if (pending.length === 0) return;

  const view = await deps.tournaments.bracket(tournamentId);
  const entrantOf = (id: number | null) => view.entrants.find((entrant) => entrant.id === id);

  for (const match of pending) {
    const result = await drafts.ensureForMatch(tournament, match);
    if (!result || !result.created) continue;
    // Драфт завёлся, когда матч уже идёт (справочник был недоступен, пока стороны отмечались):
    // событие о начале матча уже прошло, и таймер пустить больше некому, кроме этого места.
    if (match.liveAt !== null) await drafts.arm(match.id);

    const base = `${deps.publicBaseUrl}/draft/${match.id}`;
    const subjectAccusative: Record<DraftGroup, string> = {
      maps: 'карты',
      heroes: 'героев',
      'deadlock-heroes': 'героев',
      agents: 'агентов',
      characters: 'персонажей',
      champions: 'чемпионов',
    };
    const subject = subjectAccusative[result.draft.subject];

    for (const [side, token] of [
      ['a', result.draft.tokenA],
      ['b', result.draft.tokenB],
    ] as const) {
      const entrant = entrantOf(side === 'a' ? match.entrantAId : match.entrantBId);
      if (!entrant) continue;

      const member = await guild.members.fetch(entrant.captainUserId).catch(() => null);
      await member?.user
        .send(
          [
            `## Драфт матча №${match.id}`,
            `Выбираете ${subject}: **${entrantOf(match.entrantAId)?.displayName ?? '?'}** против **${entrantOf(match.entrantBId)?.displayName ?? '?'}**.`,
            '',
            `Твоя ссылка: ${base}?as=${token}`,
            '',
            '**Она личная — не пересылай её сопернику:** кто откроет ссылку, тот и ходит за твою команду.',
            'Таймер пойдёт, когда обе стороны нажмут **На месте** — в ветке матча или на странице драфта. Дальше на каждый ход минута: не успел — бан пропускается, а пик берётся первым свободным.',
          ].join('\n'),
        )
        .catch(() => {
          // Личка закрыта — это настройка приватности, а не сбой. Ссылка есть в ветке матча.
        });
    }

    // Обычно ссылку на драфт несёт карточка «матч готов», которая выкладывается следом. Здесь —
    // только если карточка уже висит: драфт завёлся позже неё (справочник был недоступен).
    if (!match.threadId || !match.announcedAt) continue;
    const thread = await guild.channels.fetch(match.threadId).catch(() => null);
    if (!thread?.isTextBased()) continue;

    await thread
      .send({
        content: [
          `**Драфт:** ${base}`,
          `Ходят капитаны — ссылки на действие ушли им в личку. Здесь видно всё то же, но только смотреть.`,
        ].join('\n'),
      })
      .catch(() => undefined);
  }
}

/**
 * Все комнаты турнира: голосовые командам и ветки матчам. Одна функция на оба пути старта
 * — по команде организатора и по расписанию, — иначе автоматический турнир однажды
 * окажется без комнат, потому что их создание дописали только в одном месте.
 */
export async function createTournamentRooms(
  deps: PlayDeps,
  guild: Guild,
  tournamentId: number,
  logger: Logger,
): Promise<void> {
  const tournament = await deps.tournaments.byId(tournamentId);
  const entrants = await deps.tournaments.activeEntrants(tournamentId);

  for (const entrant of entrants.filter((row) => row.seed !== null && row.voiceChannelId === null)) {
    const members = await deps.tournaments.membersOf(entrant.id);
    const channelId = await deps.channels.createTeamVoice({
      guild,
      categoryId: tournament.teamCategoryId,
      tournamentName: tournament.name,
      entrantId: entrant.id,
      teamName: entrant.displayName,
      memberIds: members,
    });
    if (channelId) await deps.tournaments.attachVoice(entrant.id, channelId);
  }

  await advanceTournamentRooms(deps, guild, tournamentId, logger);
}

/**
 * Догнать сетку: у каждого матча, который стал играбельным, должна появиться ветка и драфт.
 *
 * Экспортируется и вызывается **после каждого изменения сетки**, а изменений этих три:
 * организатор присудил победу, соперник подтвердил результат кнопкой, и — чаще всего —
 * результат приняли по молчанию, то есть джобой автоподтверждения.
 *
 * Функция появилась из дефекта, и дефект был ровно в том, что этих путей три. Каждый из них
 * дописывали отдельно, и до драфта дошёл только старт турнира: во втором круге ветка у матча
 * появлялась, а ссылки на драфт капитанам не приходили — драфта просто не существовало. У
 * молчаливого пути не было и ветки: он не догонял сетку вообще ничем.
 *
 * Отсюда правило: список того, что нужно ставшему играбельным матчу, живёт здесь и только
 * здесь. Дописать в один путь и забыть про два остальных больше нельзя, потому что путь один.
 */
export async function advanceTournamentRooms(
  deps: PlayDeps,
  guild: Guild,
  tournamentId: number,
  logger: Logger,
): Promise<void> {
  await ensureMatchThreads(deps, guild, tournamentId);
  await ensureMatchDrafts(deps, guild, tournamentId);
  // Карточка — последней: в ней ссылка на драфт, а драфт заводится шагом выше.
  await postMatchCards(deps, guild, tournamentId, logger);
}

/**
 * Уборка комнат после турнира: без неё сервер за месяц ежедневных турниров забьётся.
 *
 * Экспортируется намеренно. Турнир заканчивается не только нажатием кнопки: последний матч
 * чаще закрывается молчанием соперника, то есть джобой автоподтверждения, — и она обязана
 * убирать за собой так же, как обработчик команды. Пока уборка жила только здесь, турнир,
 * доигранный без подтверждения, оставлял все голосовые комнаты на сервере.
 */
export interface CleanupReport {
  /** Сколько комнат было и сколько из них удалось удалить. Разница — это отказы Discord. */
  rooms: { found: number; removed: number };
  threads: { found: number; removed: number };
  messages: number;
}

export async function closeTournamentRooms(
  deps: Pick<PlayDeps, 'tournaments' | 'channels'> & { messages?: MessagesService },
  guild: Guild,
  tournamentId: number,
  logger: Logger,
  /**
   * Что делать с ветками матчей. `archive` для доигранного турнира: в переписке остались
   * договорённости, и она нужна, если кто-то придёт спорить о закрытом результате. `delete`
   * для отменённого: результата у него нет, спорить не о чем, а архив всё равно остаётся
   * висеть в списке веток.
   */
  threads: 'archive' | 'delete' = 'archive',
): Promise<CleanupReport> {
  // Все комнаты турнира, а не комнаты играющих. Вышедший участник свою комнату не забирает,
  // и пока уборка ходила по активным, каждый снявшийся оставлял её на сервере навсегда.
  const rooms = await deps.tournaments.tournamentVoiceRooms(tournamentId);
  let removedRooms = 0;
  for (const channelId of rooms) {
    if (await deps.channels.deleteChannel(guild, channelId)) removedRooms += 1;
  }

  const threadIds = await deps.tournaments.closedThreads(tournamentId);
  let removedThreads = 0;
  for (const threadId of threadIds) {
    if (threads === 'delete') {
      if (await deps.channels.deleteThread(guild, threadId)) removedThreads += 1;
    } else {
      await deps.channels.archiveThread(guild, threadId);
    }
  }

  // Сор за собой: панель регистрации с живыми кнопками, напоминание, голосование. Пары
  // первого круга и итог помечены как запись и остаются — это летопись сервера.
  let swept = 0;
  if (deps.messages) {
    for (const message of await deps.messages.sweepable(tournamentId)) {
      await deps.channels.deleteMessage(guild, message.channelId, message.messageId);
      // Забываем и при неудаче: сообщение, которое не удалилось дважды, не удалится и в
      // третий раз, а строка о нём осталась бы в базе навсегда.
      await deps.messages.forget(message);
      swept += 1;
    }
  }

  const report: CleanupReport = {
    rooms: { found: rooms.length, removed: removedRooms },
    threads: { found: threadIds.length, removed: threads === 'delete' ? removedThreads : threadIds.length },
    messages: swept,
  };
  logger.info({ tournamentId, ...report, threads }, 'комнаты и сообщения турнира убраны');
  return report;
}

/**
 * Кнопки. Роутер ядра обслуживает только slash-команды, поэтому модуль слушает
 * `interactionCreate` сам и разбирает свои кнопки по префиксу custom_id.
 */
export function createButtonHandler(deps: PlayDeps): EventHandler<'interactionCreate'> {
  // «Оспорить» обслуживает discord/match-flow.ts: там окно с причиной и сигнал в штаб.
  const MATCH_PREFIXES = [BTN_JOIN, BTN_CONFIRM];
  const PANEL_IDS = [BTN_PANEL_CREATE, BTN_PANEL_FIND, BTN_PANEL_HELP, BTN_PANEL_SOLO, BTN_CHECKIN];

  return {
    event: 'interactionCreate',
    async handle(ctx, interaction: Interaction): Promise<void> {
      const isOurs =
        (interaction.isButton() &&
          (PANEL_IDS.includes(interaction.customId) ||
            MATCH_PREFIXES.includes(interaction.customId.split(':')[0] ?? ''))) ||
        (interaction.isModalSubmit() && interaction.customId === MODAL_TEAM_NAME) ||
        (interaction.isStringSelectMenu() && interaction.customId === SELECT_TEAM_JOIN);
      if (!isOurs) return;

      try {
        if (interaction.isModalSubmit()) {
          await handleTeamNameModal(deps, interaction);
          return;
        }
        if (interaction.isStringSelectMenu()) {
          await handleTeamPick(deps, interaction);
          return;
        }
        if (!interaction.isButton()) return;

        if (PANEL_IDS.includes(interaction.customId)) {
          await handlePanel(deps, interaction, ctx);
          return;
        }

        const [prefix, rawId] = interaction.customId.split(':');
        const id = Number.parseInt(rawId ?? '', 10);
        if (!Number.isInteger(id) || prefix === undefined) return;
        await handleButton(deps, interaction, prefix, id, ctx);
      } catch (error) {
        const described = describeForUser(error);
        if (described.incidentId) {
          ctx.logger.error({ err: error, incidentId: described.incidentId }, 'взаимодействие турнира упало');
        }
        const payload = { content: described.text, flags: MessageFlags.Ephemeral } as const;
        // update() уже мог закрыть взаимодействие — тогда добавляем сообщение, а не отвечаем.
        if (interaction.isRepliable()) {
          if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => undefined);
          else await interaction.reply(payload).catch(() => undefined);
        }
      }
    },
  };
}

/** Панель регистрации: всё, что нужно новичку, здесь и кнопками. */
async function handlePanel(deps: PlayDeps, interaction: ButtonInteraction, ctx: ModuleContext): Promise<void> {
  const guild = requireGuild(interaction.guild);
  if (interaction.customId === BTN_PANEL_CREATE) {
    // Модальное окно нельзя показать после defer — отвечаем им сразу, до походов в БД.
    await interaction.showModal(teamNameModal());
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const tournament = await currentTournament(deps, guild);
  const userId = interaction.user.id;

  if (interaction.customId === BTN_PANEL_SOLO) {
    const entrant = await deps.tournaments.createEntrant(tournament.id, userId, interaction.user.displayName);
    await interaction.editReply({
      content: `Записал: **${entrant.displayName}**. Перед стартом нажми **Я готов**.`,
    });
    return;
  }

  if (interaction.customId === BTN_CHECKIN) {
    const entrant = await deps.tournaments.checkIn(tournament.id, userId);
    await interaction.editReply({
      content: `Чек-ин подтверждён: **${entrant.displayName}** попадёт в сетку.`,
    });
    return;
  }

  if (interaction.customId === BTN_PANEL_FIND) {
    const teams = await deps.tournaments.activeEntrants(tournament.id);
    const withCounts = await Promise.all(
      teams.map(async (entrant) => ({ entrant, have: (await deps.tournaments.membersOf(entrant.id)).length })),
    );
    const picker = teamPicker(withCounts, tournament.teamSize);

    await interaction.editReply({
      content: picker
        ? 'Выбери команду — вступишь сразу, подтверждения капитана не нужно.'
        : 'Пока никто не набирает состав. Создай свою команду — остальные вступят к тебе.',
      ...(picker ? { components: [picker] } : {}),
    });
    return;
  }

  // Что мне делать: смотрим на состояние именно этого человека.
  const entrant = await deps.tournaments.entrantOfUser(tournament.id, userId);
  const roster = entrant ? await deps.tournaments.membersOf(entrant.id) : [];
  const all = await deps.tournaments.activeEntrants(tournament.id);
  const openCounts = await Promise.all(all.map((row) => deps.tournaments.membersOf(row.id)));

  await interaction.editReply({
    content: nextStepText({
      linked: tournament.requireVerified ? await hasUsableLink(ctx.db, userId, tournament.game) : true,
      linkCommand: linkCommandFor(tournament.game),
      gameLabel: TOURNAMENT_GAME_LABELS[tournament.game] ?? tournament.game,
      entrant,
      isCaptain: entrant?.captainUserId === userId,
      rosterSize: roster.length,
      teamSize: tournament.teamSize,
      openTeams: openCounts.filter((members) => members.length < tournament.teamSize).length,
      registrationOpen: tournament.state === 'registration',
      autoTeams: tournament.autoTeams,
      tournamentState: tournament.state,
    }),
  });
}

async function handleTeamNameModal(deps: PlayDeps, interaction: ModalSubmitInteraction): Promise<void> {
  const guild = requireGuild(interaction.guild);
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const tournament = await currentTournament(deps, guild);
  const name = interaction.fields.getTextInputValue('name');

  const entrant = await deps.tournaments.createEntrant(tournament.id, interaction.user.id, name);
  await interaction.editReply({
    content: [
      `Команда **${entrant.displayName}** создана, ты капитан.`,
      `Осталось набрать ${tournament.teamSize - 1}: скажи своим нажать **Найти команду** и выбрать вашу.`,
      'Как соберётесь — нажми **Я готов**.',
    ].join('\n'),
  });
}

async function handleTeamPick(deps: PlayDeps, interaction: StringSelectMenuInteraction): Promise<void> {
  const guild = requireGuild(interaction.guild);
  await interaction.deferUpdate();
  const tournament = await currentTournament(deps, guild);
  const entrantId = Number.parseInt(interaction.values[0] ?? '', 10);
  if (!Number.isInteger(entrantId)) throw new UserError('Не понял, какая это команда.');

  const entrant = await deps.tournaments.joinEntrant(entrantId, interaction.user.id);
  const roster = await deps.tournaments.membersOf(entrant.id);
  const missing = tournament.teamSize - roster.length;

  await interaction.editReply({
    content: [
      `Ты в составе **${entrant.displayName}** — ${roster.length} из ${tournament.teamSize}.`,
      missing > 0
        ? `Не хватает ещё ${missing}.`
        : 'Состав собран. Осталось, чтобы капитан нажал **Я готов**.',
    ].join('\n'),
    components: [],
  });

  // Состав только что стал полным — подсказываем капитану, иначе команда просто не попадёт
  // в сетку, и человек узнает об этом уже после старта.
  if (missing === 0 && interaction.channel?.isSendable()) {
    await interaction.channel.send(rosterFullNudge(entrant.displayName, entrant.captainUserId));
  }
}

async function handleButton(
  deps: PlayDeps,
  interaction: ButtonInteraction,
  prefix: string,
  id: number,
  ctx: ModuleContext,
): Promise<void> {
  const guild = requireGuild(interaction.guild);
  const tournament = await currentTournament(deps, guild);

  if (prefix === BTN_JOIN) {
    const entrant = await deps.tournaments.joinEntrant(id, interaction.user.id);
    const members = await deps.tournaments.membersOf(entrant.id);

    // Карточку обновляем на месте: счётчик состава должен быть виден всем, кто ещё думает.
    await interaction.update({
      components: [teamCard(entrant.id, entrant.displayName, members.length, tournament.teamSize)],
    });
    await interaction.followUp({
      content: `<@${interaction.user.id}> в составе **${entrant.displayName}** (${members.length}/${tournament.teamSize}).`,
    });
    return;
  }

  if (prefix === BTN_CONFIRM) {
    const { match, finished } = await deps.tournaments.confirm(id, interaction.user.id);
    const view = await deps.tournaments.bracket(tournament.id);
    const winner = view.entrants.find((entrant) => entrant.id === match.winnerEntrantId);
    await interaction.update({ components: [] });
    await interaction.followUp({
      content: `Матч №${match.id} подтверждён: победа **${winner?.displayName ?? '?'}**.${finished ? `\n\n🏆 Турнир завершён. Победитель — **${winner?.displayName ?? '?'}**.` : ''}`,
    });

    // Победитель продвинулся — следующему матчу нужна комната и драфт, а если это был
    // финал, турнир пора закрыть. Что именно нужно, решает синхронизатор, а не кнопка.
    await syncTournament(deps, guild, tournament.id, ctx.logger);
    return;
  }
}
