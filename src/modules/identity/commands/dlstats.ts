import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { renderSvgToPng } from '../../web/deadlock-card-png.js';
import { renderDeadlockPlayerCardSvg } from '../../web/deadlock-pages-extra.js';
import type { SwrCacheLike } from '../../web/deadlock-stats.js';
import { createDeadlockStatsService, type DeadlockStatsService } from '../../web/deadlock-stats.js';
import { UserError } from '../../../core/errors.js';
import type { CommandDefinition } from '../../../core/module.js';
import type { LinkingService } from '../services/linking.js';

function hexToColor(hex: string | undefined): number {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 0xb8d94e;
  return Number.parseInt(hex.slice(1), 16);
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, Math.max(1, max - 1))}…`;
}

export interface DlStatsCommandDeps {
  linking: Pick<LinkingService, 'listAccounts'>;
  cache?: SwrCacheLike;
  apiKey?: string;
  publicBaseUrl?: string;
  service?: DeadlockStatsService;
}

/**
 * `/dlstats` — быстрая сводка статистики игрока Deadlock прямо в канале Discord:
 * ранг с перцентилем, грейд формы, срезы винрейта, главные герои, личный бан-лист,
 * краткий совет тренера и кнопки перехода на полный веб-разбор, 1v1 и мету.
 */
export function createDlStatsCommand(deps: DlStatsCommandDeps): CommandDefinition {
  const service =
    deps.service ??
    createDeadlockStatsService({
      ...(deps.cache ? { cache: deps.cache } : {}),
      ...(deps.apiKey ? { apiKey: deps.apiKey } : {}),
    });
  const baseUrl = (deps.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const hasHttpBase = /^https?:\/\//i.test(baseUrl);

  return {
    defer: { ephemeral: false },
    builder: new SlashCommandBuilder()
      .setName('dlstats')
      .setDescription('Статистика игрока Deadlock: ранг, винрейт, мейны, бан-лист и разбор тренера')
      .addStringOption((opt) =>
        opt.setName('query').setDescription('Ник Steam, SteamID3, SteamID64 или ссылка steamcommunity.com/profiles/...'),
      )
      .addUserOption((opt) => opt.setName('user').setDescription('Участник сервера с привязанным аккаунтом Steam')),

    async execute(interaction): Promise<void> {
      const rawQuery = interaction.options.getString('query')?.trim() ?? '';
      let accountId: number | null = null;

      if (rawQuery) {
        accountId = await service.resolveAccountQuery(rawQuery);
        if (!accountId) {
          throw new UserError(`Игрок «${rawQuery}» не найден в deadlock-api.com. Попробуй указать SteamID3 или SteamID64.`);
        }
      } else {
        const target = interaction.options.getUser('user') ?? interaction.user;
        const accounts = await deps.linking.listAccounts(target.id);
        const steam = accounts.find((a) => a.provider === 'steam');
        if (!steam) {
          const hint =
            target.id === interaction.user.id
              ? 'У тебя не привязан Steam. Привяжи через `/link steam` или передай параметр `query`.'
              : `У ${target.displayName} не привязан Steam. Можно найти профиль вручную через параметр \`query\`.`;
          throw new UserError(hint);
        }
        accountId = await service.resolveAccountQuery(steam.externalId);
        if (!accountId) {
          throw new UserError('Не удалось разобрать привязанный Steam ID. Попробуй передать SteamID3 в `query`.');
        }
      }

      const { card } = await service.getPlayerCard(accountId).catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'deadlock-api.com временно не отвечает.';
        throw new UserError(msg);
      });

      const adv = card.advanced;
      const ms = card.metaSummary;
      const pct = ms.rankPercentile;
      const rankPart = card.rank
        ? `**${card.rank.label}**${pct ? ` (топ ${pct.topPct.toFixed(1)}%)` : ''}`
        : 'Без ранга';
      const p30 = adv.periods.find((p) => p.key === '30d');
      const p20 = adv.periods.find((p) => p.key === 'last20');
      const mvpTotal = adv.mvpCounts[0] + adv.mvpCounts[1] + adv.mvpCounts[2];
      const profileUrl = hasHttpBase ? `${baseUrl}/deadlock/player/${card.accountId}` : null;

      const embed = new EmbedBuilder()
        .setColor(hexToColor(card.rank?.color))
        .setTitle(`${clip(card.name, 64)} — Deadlock`)
        .setDescription(`${rankPart} · Грейд **${adv.impactGrade}** (${adv.impactScore}/100) · **${adv.archetype}**`)
        .addFields(
          {
            name: 'Винрейт',
            value: [
              `Всё время: **${card.totals.winrate.toFixed(1)}%** (${card.totals.wins}W–${card.totals.losses}L)`,
              `30д: **${p30 && p30.matches > 0 ? `${p30.winrate.toFixed(1)}%` : '—'}** · Посл. 20: **${p20 && p20.matches > 0 ? `${p20.winrate.toFixed(0)}%` : '—'}**`,
            ].join('\n'),
            inline: true,
          },
          {
            name: 'Показатели',
            value: [
              `KDA: **${card.totals.kda.toFixed(2)}** (${card.totals.avgKills}/${card.totals.avgDeaths}/${card.totals.avgAssists})`,
              `Души: **${Math.round(card.totals.networthPerMin)}/м**${card.totals.damagePerMin > 0 ? ` · Урон: **${Math.round(card.totals.damagePerMin)}/м**` : ''}`,
              `${adv.accuracyPct !== null ? `Точность: **${adv.accuracyPct.toFixed(1)}%** · ` : ''}MVP: **${mvpTotal}**`,
            ].join('\n'),
            inline: true,
          },
        )
        .setFooter({ text: `api.deadlock-api.com/v1 · ID ${card.accountId} · ${card.totals.matches} матчей` });

      if (profileUrl) embed.setURL(profileUrl);
      if (card.avatarUrl) embed.setThumbnail(card.avatarUrl);

      if (card.topHeroes.length > 0) {
        const lines = card.topHeroes.slice(0, 4).map((h) => {
          const delta = h.metaDelta !== null ? ` · ${h.metaDelta >= 0 ? '+' : ''}${h.metaDelta.toFixed(1)}% к мете` : '';
          return `• **${h.name}** — ${h.winrate.toFixed(1)}% (${h.matches} игр, KDA ${h.kda.toFixed(2)}${delta})`;
        });
        embed.addFields({ name: 'Главные герои', value: clip(lines.join('\n'), 1000) });
      }

      if (ms.personalBans.length > 0) {
        const bans = ms.personalBans.slice(0, 4).map((b) => `${b.enemyName} (${b.matchupWinrate.toFixed(0)}%)`).join(', ');
        embed.addFields({ name: 'Личный бан-лист', value: clip(bans, 250), inline: true });
      }
      if (ms.laneThreats.length > 0) {
        const lanes = ms.laneThreats
          .slice(0, 3)
          .map((l) => `${l.enemyName} (${l.avgNwDiff >= 0 ? '+' : '−'}${Math.abs(l.avgNwDiff)})`)
          .join(', ');
        embed.addFields({ name: 'Опасные линии (15м)', value: clip(lanes, 250), inline: true });
      }

      const topTip = card.coach.focusAreas[0]?.advice;
      const coachText = [card.coach.summary, topTip ? `Совет: ${topTip}` : ''].filter(Boolean).join('\n');
      if (coachText) {
        embed.addFields({ name: 'Разбор тренера', value: clip(coachText, 1000) });
      }

      const components: ActionRowBuilder<ButtonBuilder>[] = [];
      if (profileUrl) {
        components.push(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Полный разбор').setURL(profileUrl),
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Сравнить 1v1').setURL(`${baseUrl}/deadlock/compare?a=${card.accountId}`),
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Мета').setURL(`${baseUrl}/deadlock/meta`),
          ),
        );
      }

      const files: AttachmentBuilder[] = [];
      try {
        const png = renderSvgToPng(renderDeadlockPlayerCardSvg(card));
        files.push(new AttachmentBuilder(png, { name: 'deadlock-card.png' }));
        embed.setImage('attachment://deadlock-card.png');
      } catch {
        // При сбое нативного рендерера отправляем текстовый embed без картинки.
      }

      await interaction.editReply({ embeds: [embed], components, files });
    },
  };
}
