import { ChannelType, PermissionFlagsBits, type Client, type Guild, type TextChannel } from 'discord.js';
import type { Database } from '../../../core/db/client.js';
import type { Logger } from '../../../core/logger.js';
import { TOURNAMENT_GAMES, TOURNAMENT_GAME_LABELS } from '../games.js';
import type { ScheduleRow, TournamentGame } from '../schema.js';
import { checkinReminder, registrationPanel } from '../discord/onboarding.js';
import { minCheckedInFor } from '../discord/registration.js';
import { startAnnouncement, type StartedTournament } from '../discord/start.js';
import type { TournamentEventsGateway } from '../discord/events.js';
import { localParts, parseClock, type CycleService } from './cycle.js';
import type { MessagesService } from './messages.js';
import type { PollsService } from './polls.js';
import type { TournamentsService } from './tournaments.js';

export interface RunnerDeps {
  db: Database;
  cycles: CycleService;
  polls: PollsService;
  tournaments: TournamentsService;
  publicBaseUrl: string;
  /**
   * Учёт отправленных сообщений — чтобы после турнира убрать сор и оставить летопись.
   * Необязателен: без него цикл идёт как раньше, только сор в канале остаётся.
   */
  messages?: MessagesService;
  /**
   * Афиша во вкладке «События». Необязательна: без права «Управление событиями» её просто не
   * будет, и вечер пройдёт как обычно.
   */
  events?: TournamentEventsGateway;
  /**
   * Старт: автосбор, жеребьёвка, сетка, комнаты, афиша. Колбэком, а не вызовом: старт общий с
   * ручной командой (`discord/start.ts`) и знает про Discord, а цикл — нет.
   */
  start(guild: Guild, tournamentId: number): Promise<StartedTournament>;
  /**
   * Уборка за отменённым турниром. Отдельным колбэком, как и создание комнат: цикл не знает
   * ни про Discord-каналы, ни про сообщения, и знать не должен.
   *
   * Необязателен только потому, что необязателен и весь остальной Discord в тестах цикла.
   */
  onCancelled?(guild: Guild, tournamentId: number): Promise<void>;
}

const POLL_QUESTION = 'По какой дисциплине проводим турнир сегодня?';

/** За сколько минут до старта напоминать неотметившимся. */
const REMINDER_LEAD_MINUTES = 15;

async function announceChannel(client: Client, schedule: ScheduleRow): Promise<TextChannel | null> {
  if (!schedule.announceChannelId) return null;
  const channel = await client.channels.fetch(schedule.announceChannelId).catch(() => null);
  if (!channel || channel.type !== ChannelType.GuildText) return null;
  return channel as TextChannel;
}

/**
 * Куда сказать, что день не состоялся, когда канал объявлений не задан или недоступен.
 *
 * Без этого автомат вёл себя худшим из возможных способов: включённое расписание каждый день
 * молча пропускало турнир, а причина уходила только в лог, которого никто не читает. Со
 * стороны это выглядело так, будто бот сломался, — и именно так и было доложено.
 *
 * Берём системный канал сервера, а если писать в него нельзя — первый текстовый, где у бота
 * есть право на сообщение. Написать не туда, куда хотелось бы, лучше, чем не написать вовсе:
 * сообщение говорит, что делать, и адресовано организатору.
 */
async function fallbackChannel(guild: Guild): Promise<TextChannel | null> {
  const me = guild.members.me;
  if (!me) return null;

  const writable = (channel: TextChannel | null | undefined): TextChannel | null =>
    channel && channel.permissionsFor(me)?.has(PermissionFlagsBits.SendMessages) ? channel : null;

  const system = writable(guild.systemChannel);
  if (system) return system;

  const channels = await guild.channels.fetch().catch(() => null);
  if (!channels) return null;
  for (const channel of channels.values()) {
    if (channel?.type !== ChannelType.GuildText) continue;
    const usable = writable(channel as TextChannel);
    if (usable) return usable;
  }
  return null;
}

/**
 * Суточный цикл: бот ведёт день сам, организатор ничего не нажимает.
 *
 * Вызывается тиком планировщика (каждые несколько минут), поэтому обязан быть
 * **идемпотентным**: за один день должно случиться одно голосование, один турнир и один
 * старт, сколько бы раз тик ни сработал. Это обеспечивает не проверка «а не делали ли мы
 * это уже», а уникальность `(guildId, cycleDate)` в базе и переходы стадий вперёд.
 *
 * Порядок дня: в pollAt — голосование; когда джоба финализации записала итог — объявление
 * условий и открытая регистрация; в startAt — жеребьёвка, сетка, комнаты.
 */
export async function runCycleTick(deps: RunnerDeps, client: Client, logger: Logger, now: Date): Promise<void> {
  for (const schedule of await deps.cycles.enabledSchedules()) {
    try {
      await runGuild(deps, client, logger, now, schedule);
    } catch (error) {
      // Сбой на одном сервере не должен обрывать остальные.
      logger.error({ err: error, guildId: schedule.guildId }, 'суточный цикл турниров упал');
    }
  }
}

async function runGuild(
  deps: RunnerDeps,
  client: Client,
  logger: Logger,
  now: Date,
  schedule: ScheduleRow,
): Promise<void> {
  /**
   * Запоминает отправленное, чтобы после турнира убрать сор. Никогда не роняет отправку:
   * сообщение уже ушло к людям, и падать из-за того, что мы о нём не запомнили, — обмен
   * полезного на аккуратное.
   */
  const remember = async (
    tournamentId: number,
    message: { channelId: string; id: string },
    transient: boolean,
  ): Promise<void> => {
    try {
      await deps.messages?.remember(
        tournamentId,
        { channelId: message.channelId, messageId: message.id },
        { transient },
      );
    } catch (error) {
      logger.warn({ err: error, tournamentId }, 'сообщение отправлено, но не записано для уборки');
    }
  };

  const { date, minutes } = localParts(now, schedule.timezone);
  const pollAt = parseClock(schedule.pollAt);
  const startAt = parseClock(schedule.startAt);
  if (pollAt === null || startAt === null) {
    logger.warn({ guildId: schedule.guildId }, 'в расписании турниров некорректное время, день пропущен');
    return;
  }

  const guild = await client.guilds.fetch(schedule.guildId).catch(() => null);
  if (!guild) return;

  let cycle = await deps.cycles.today(schedule.guildId, date);

  // Шаг 1: время голосования пришло, дня ещё нет.
  if (!cycle) {
    if (minutes < pollAt) return;

    const claimed = await deps.cycles.claimDay(schedule.guildId, date);
    // Пусто означает, что день уже занял другой прогон — это и есть защита от двойного
    // голосования, и это не ошибка.
    if (!claimed) return;
    cycle = claimed;

    // Незакрытый вчерашний турнир: если начать новый, участники окажутся в двух сетках
    // сразу, и по /match report будет не понять, к какому турниру он относится.
    const unfinished = await deps.tournaments.current(schedule.guildId);
    if (unfinished) {
      await deps.cycles.skipDay(cycle.id, `не закрыт турнир «${unfinished.name}»`);
      // Канал объявлений может быть не задан, а сказать об этом надо всё равно: иначе день
      // пропускается молча, и снаружи это выглядит поломкой.
      const channel = (await announceChannel(client, schedule)) ?? (await fallbackChannel(guild));
      await channel?.send(
        [
          `**Сегодняшний турнир не начинаем:** не закрыт предыдущий — «${unfinished.name}».`,
          'Пока он открыт, новый заводить нельзя: участники оказались бы в двух сетках сразу, и по `/match report` было бы не понять, к какому турниру он относится.',
          'Дожмите его результаты или закройте `/tournament cancel` — завтра цикл пойдёт как обычно.',
        ].join('\n'),
      );
      return;
    }

    const channel = await announceChannel(client, schedule);
    if (!channel) {
      await deps.cycles.skipDay(cycle.id, 'не задан канал объявлений');
      logger.warn({ guildId: schedule.guildId }, 'расписание включено, но канал объявлений не задан');

      // Говорим об этом людям, а не только логу. Молчаливый пропуск выглядит поломкой бота, и
      // ровно так его и восприняли: расписание включили, а на следующий день «ничего не
      // произошло». Сказать некуда — вот и не сказали.
      const fallback = await fallbackChannel(guild);
      await fallback?.send(
        [
          '**Турнир сегодня не начался: боту некуда объявлять.**',
          'Расписание включено, но канал объявлений не задан — без него бот не может ни открыть регистрацию, ни позвать людей.',
          'Задать канал: выполните `/tournament schedule` в том канале, где должны идти объявления, — бот запомнит его. После этого цикл пойдёт со следующего дня сам.',
        ].join('\n'),
      );
      return;
    }

    // Предлагаем только то, во что играют сейчас. LoL и TFT бот по-прежнему понимает — в
    // старых расписаниях они могли остаться, — но голосовать за снятую дисциплину незачем.
    // Предлагаем актуальный набор дисциплин: снятые (LoL, TFT) отбрасываются, а вновь
    // добавленные (например, Deadlock) подхватываются без пересоздания строки расписания.
    const offered = schedule.games.filter((game) => TOURNAMENT_GAMES.includes(game));
    const games: TournamentGame[] = [...new Set([...offered, ...TOURNAMENT_GAMES])];
    const message = await channel.send({
      content: 'Выбираем дисциплину на сегодня.',
      poll: {
        question: { text: POLL_QUESTION },
        answers: games.map((game) => ({ text: TOURNAMENT_GAME_LABELS[game] ?? game })),
        duration: schedule.pollHours,
        allowMultiselect: false,
      },
    });

    const poll = await deps.polls.createPoll({
      guildId: schedule.guildId,
      channelId: message.channelId,
      messageId: message.id,
      options: games,
      closesAt: message.poll?.expiresAt ?? new Date(now.getTime() + schedule.pollHours * 60 * 60 * 1_000),
      createdBy: client.user?.id ?? 'system',
    });

    await deps.cycles.updateCycle(cycle.id, { pollId: poll.id });
    return;
  }

  if (cycle.stage === 'skipped' || cycle.stage === 'finished') return;

  // Шаг 2: голосование закрылось — объявляем условия и открываем регистрацию.
  if (cycle.stage === 'poll') {
    if (cycle.pollId === null) return;
    const poll = await deps.polls.byId(cycle.pollId);
    if (!poll || poll.finalizedAt === null) return;

    // Ничья или ноль голосов: победителя нет, но день не теряем — берём первую из
    // предложенных дисциплин, чтобы турнир всё равно состоялся.
    const game = poll.winnerGame ?? poll.options[0] ?? 'dota2';
    const startMinutes = startAt;
    const startsAt = new Date(now.getTime() + Math.max(startMinutes - minutes, 30) * 60 * 1_000);

    const tournament = await deps.tournaments.create({
      guildId: schedule.guildId,
      name: `${TOURNAMENT_GAME_LABELS[game] ?? game} — ${date}`,
      game,
      format: schedule.format,
      entryMode: schedule.entryMode,
      teamSize: schedule.teamSize,
      maxEntrants: schedule.maxEntrants,
      seeding: 'rank',
      bestOf: schedule.bestOf,
      abilities: schedule.abilities,
      // Всё, что задаёт формат, едет в турнир целиком. Пока автосбор, бюджет и иммуны сюда не
      // попадали, турнир по расписанию шёл без них, хотя расписание их помнило.
      autoTeams: schedule.autoTeams,
      costCap: schedule.costCap,
      immunities: schedule.immunities,
      requireVerified: schedule.requireVerified,
      createdBy: client.user?.id ?? 'system',
      ...(schedule.announceChannelId ? { announceChannelId: schedule.announceChannelId } : {}),
      ...(schedule.teamCategoryId ? { teamCategoryId: schedule.teamCategoryId } : {}),
      ...(schedule.matchParentId ? { matchParentId: schedule.matchParentId } : {}),
    });

    await deps.tournaments.openRegistration(tournament.id, startsAt);
    await deps.cycles.updateCycle(cycle.id, { stage: 'registration', tournamentId: tournament.id });

    // Голосование — сор: оно про сегодняшний выбор, а не про итог. Запоминаем его только
    // сейчас, когда турнир наконец есть: на момент отправки привязать его было не к чему.
    await remember(tournament.id, { channelId: poll.channelId, id: poll.messageId }, true);

    // Афиша во вкладке «События»: она сама напомнит подписавшимся и покажет отсчёт. Ставится
    // вместе с открытием регистрации — именно до старта её и надо видеть.
    if (deps.events) {
      const billboard = await deps.events.announce(
        guild,
        tournament,
        startsAt,
        `${deps.publicBaseUrl}/t/${tournament.id}`,
      );
      if (billboard.ok) {
        await deps.tournaments.attachScheduledEvent(tournament.id, billboard.eventId);
      } else {
        // Автомат работает без человека, поэтому сказать некому — но в логе причина нужна:
        // «афиш нет уже неделю» иначе не отследить вообще ничем.
        logger.warn({ tournamentId: tournament.id, reason: billboard.reason }, 'афиши турнира не будет');
      }
    }

    const channel = await announceChannel(client, schedule);
    if (channel) {
      // Панель с кнопками, а не инструкция текстом: новичок не должен разбираться, какую
      // команду набрать, — он нажимает «Что мне делать?» и получает свой следующий шаг.
      const panel = registrationPanel(tournament);
      const sent = await channel.send({
        content: [
          panel.content,
          '',
          `Старт <t:${Math.floor(startsAt.getTime() / 1_000)}:t> · сетка: ${deps.publicBaseUrl}/t/${tournament.id}`,
        ].join('\n'),
        components: panel.components,
      });
      // Сор, и самый вредный: по живым кнопкам нажимают через сутки и не понимают, почему
      // ничего не происходит.
      await remember(tournament.id, sent, true);
    }
    return;
  }

  // Шаг 3: время старта — жеребьёвка, сетка, комнаты.
  if (cycle.stage === 'registration') {
    if (cycle.tournamentId === null) return;

    // Турнир уже стартовал — руками организатора или прошлым тиком, который упал после того,
    // как сетка записалась. Стадия дня догоняет турнир, а не пытается стартовать его заново:
    // повторный старт отказал бы, и день застрял бы в регистрации навсегда.
    const already = await deps.tournaments.byId(cycle.tournamentId);
    if (already.state === 'running') {
      await deps.cycles.updateCycle(cycle.id, { stage: 'running' });
      return;
    }

    // За четверть часа до старта напоминаем тем, кто не отметился: команда, забывшая
    // нажать «Я готов», узнаёт об этом уже после жеребьёвки, когда её в сетке нет.
    // Условие на точное совпадение минуты, а тик — раз в минуту: напоминание уходит один раз.
    if (minutes === startAt - REMINDER_LEAD_MINUTES) {
      const waiting = (await deps.tournaments.activeEntrants(cycle.tournamentId)).filter(
        (entrant) => entrant.checkedInAt === null,
      );
      if (waiting.length > 0) {
        const channel = await announceChannel(client, schedule);
        const sent = await channel?.send(checkinReminder(waiting, REMINDER_LEAD_MINUTES));
        // Напоминание живёт четверть часа и после старта не значит ничего.
        if (sent) await remember(cycle.tournamentId, sent, true);
      }
    }

    if (minutes < startAt) return;

    const entrants = await deps.tournaments.activeEntrants(cycle.tournamentId);
    const ready = entrants.filter((entrant) => entrant.checkedInAt !== null);
    const minEntrants = minCheckedInFor(already);
    // Запасной канал и здесь: «никто не отметился» и «расписание на паузе» — как раз те две
    // вещи, из-за которых организатор идёт выяснять, почему бот молчит.
    const channel = (await announceChannel(client, schedule)) ?? (await fallbackChannel(guild));

    // Меньше минимума (2 состава или 2 * teamSize при автосборе) — играть физически некому.
    if (ready.length < minEntrants) {
      const doomed = already;
      if (deps.events && doomed.scheduledEventId) {
        await deps.events.cancel(guild, doomed.scheduledEventId);
      }
      // Комнат тут ещё нет — их заводит жеребьёвка, — но панель регистрации с живыми
      // кнопками есть, и она остаётся висеть до следующего дня, приглашая записаться в
      // турнир, которого уже нет.
      await deps.onCancelled?.(guild, cycle.tournamentId);
      await deps.tournaments.cancel(cycle.tournamentId);
      await deps.cycles.skipDay(cycle.id, `отметилось ${ready.length}`);
      const empty = await deps.cycles.bumpEmptyDays(schedule.guildId, true);
      await channel?.send(
        ready.length === 0
          ? `Сегодня никто не отметился, турнира не будет.${empty >= 3 ? ' Расписание поставлено на паузу — включить: `/tournament schedule enabled:true`.' : ''}`
          : `Отметилось ${ready.length} из минимум ${minEntrants} — играть не с кем, сегодня без турнира.`,
      );
      return;
    }

    await deps.cycles.bumpEmptyDays(schedule.guildId, false);

    const started = await deps.start(guild, cycle.tournamentId);
    await deps.cycles.updateCycle(cycle.id, { stage: 'running' });

    const startMessage = await channel?.send(startAnnouncement(started, deps.publicBaseUrl));
    // Пары первого круга — запись, а не сор: по ним потом восстанавливают, кто с кем играл.
    if (startMessage) await remember(cycle.tournamentId, startMessage, false);
    return;
  }

  // Шаг 4: турнир закончился — закрываем день.
  if (cycle.stage === 'running' && cycle.tournamentId !== null) {
    const tournament = await deps.tournaments.byId(cycle.tournamentId);
    if (tournament.state === 'finished' || tournament.state === 'cancelled') {
      await deps.cycles.updateCycle(cycle.id, { stage: 'finished' });
    }
  }
}
