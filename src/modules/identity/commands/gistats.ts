import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { UserError } from '../../../core/errors.js';
import type { CommandDefinition } from '../../../core/module.js';
import { renderSvgToPng } from '../../web/deadlock-card-png.js';
import { renderGenshinPlayerCardSvg } from '../../web/genshin-pages.js';
import { createGenshinStatsService, parseGenshinUid, type GenshinStatsService } from '../../web/genshin-stats.js';
import type { LinkingService } from '../services/linking.js';

function hexColor(hex: string | undefined): number {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return 0xf5c451;
  return Number.parseInt(hex.slice(1), 16);
}

export interface GiStatsCommandDeps {
  linking: Pick<LinkingService, 'listAccounts'>;
  service?: GenshinStatsService;
  publicBaseUrl?: string;
}

/** `/gistats` — витрина Genshin Impact по UID или привязанному аккаунту Enka с PNG-визиткой. */
export function createGiStatsCommand(deps: GiStatsCommandDeps): CommandDefinition {
  const service = deps.service ?? createGenshinStatsService();
  const baseUrl = (deps.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const hasHttp = /^https?:\/\//i.test(baseUrl);

  return {
    defer: { ephemeral: false },
    builder: new SlashCommandBuilder()
      .setName('gistats')
      .setDescription('Витрина Genshin Impact: AR, Бездна, персонажи, CV артефактов и оценка билда')
      .addStringOption((opt) => opt.setName('uid').setDescription('UID игрока (9–10 цифр)'))
      .addUserOption((opt) => opt.setName('user').setDescription('Участник сервера с привязанным Genshin'))
      .addStringOption((opt) => opt.setName('character').setDescription('Фильтр по имени персонажа с витрины')),

    async execute(interaction): Promise<void> {
      const rawUid = interaction.options.getString('uid')?.trim() ?? '';
      let uid: string | null = null;
      if (rawUid) {
        uid = parseGenshinUid(rawUid);
        if (!uid) throw new UserError('UID Genshin должен состоять из 9 или 10 цифр.');
      } else {
        const target = interaction.options.getUser('user') ?? interaction.user;
        const accounts = await deps.linking.listAccounts(target.id);
        const acc = accounts.find((a) => a.provider === 'enka');
        if (!acc) {
          throw new UserError(
            target.id === interaction.user.id
              ? 'У тебя не привязан Genshin. Выполни `/link` или передай `uid`.'
              : `У ${target.displayName} не привязан Genshin. Можно указать \`uid\` вручную.`,
          );
        }
        uid = parseGenshinUid(acc.externalId);
        if (!uid) throw new UserError('Не удалось разобрать привязанный UID Genshin.');
      }

      const { card } = await service.getPlayerCard(uid).catch((err: unknown) => {
        throw new UserError(err instanceof Error ? err.message : 'Enka.Network временно не отвечает.');
      });

      const charQuery = interaction.options.getString('character')?.trim().toLowerCase() ?? '';
      const picked = charQuery ? card.characters.find((c) => c.name.toLowerCase().includes(charQuery)) : card.characters[0];
      const profileUrl = hasHttp ? `${baseUrl}/genshin/player/${card.uid}` : null;

      const embed = new EmbedBuilder()
        .setColor(hexColor(picked?.element.color))
        .setTitle(`${card.nickname} — Genshin Impact (${card.region})`)
        .setDescription(
          [
            `AR **${card.ar}** / WL **${card.worldLevel}**`,
            card.abyssLabel ? `Бездна **${card.abyssLabel}**` : null,
            card.theaterLabel ? `Театр **${card.theaterLabel}**` : null,
            `Ачивки **${card.achievements}**`,
          ]
            .filter(Boolean)
            .join(' · '),
        )
        .setFooter({ text: `Enka.Network · UID ${card.uid} · ср. CV ${card.avgCv.toFixed(1)}` });

      if (profileUrl) embed.setURL(profileUrl);
      if (picked?.iconUrl ?? card.avatarUrl) embed.setThumbnail((picked?.iconUrl ?? card.avatarUrl)!);

      if (picked) {
        const tStr = picked.talents.map((t) => t.total).join('/');
        embed.addFields({
          name: `${picked.name} · C${picked.constellationsUnlocked} · Ур. ${picked.level} (${picked.buildGrade})`,
          value: [
            `Оружие: **${picked.weapon?.name ?? '—'}**${picked.weapon ? ` (R${picked.weapon.refinement}, ${picked.weapon.level})` : ''} · Таланты **${tStr}**`,
            `HP **${picked.stats.hp}** · ATK **${picked.stats.atk}** · EM **${picked.stats.em}** · ER **${picked.stats.er.toFixed(0)}%**`,
            `Крит: **${picked.stats.critRate.toFixed(1)}% / ${picked.stats.critDmg.toFixed(1)}%** · **${picked.totalCv.toFixed(1)} CV**`,
            picked.advice.tips[0] ? `Совет: ${picked.advice.tips[0]}` : picked.advice.summary,
          ].join('\n'),
        });
      }
      if (card.characters.length > 1) {
        const list = card.characters
          .slice(0, 6)
          .map((c) => `• **${c.name}** C${c.constellationsUnlocked} — **${c.buildGrade}** (${c.totalCv.toFixed(0)} CV)`)
          .join('\n');
        embed.addFields({ name: 'Витрина', value: list });
      } else if (card.showcaseHidden) {
        embed.addFields({ name: 'Витрина скрыта', value: 'Включи «Показать детали персонажа» на стенде профиля в игре.' });
      }

      const components: ActionRowBuilder<ButtonBuilder>[] = [];
      if (profileUrl) {
        components.push(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Полная витрина').setURL(profileUrl),
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Сравнить 1v1').setURL(`${baseUrl}/genshin/compare?a=${card.uid}`),
            new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Клуб Genshin').setURL(`${baseUrl}/genshin/club`),
          ),
        );
      }

      const files: AttachmentBuilder[] = [];
      try {
        const png = renderSvgToPng(renderGenshinPlayerCardSvg(card));
        files.push(new AttachmentBuilder(png, { name: 'genshin-card.png' }));
        embed.setImage('attachment://genshin-card.png');
      } catch {
        // Если нативный рендерер недоступен, отправляем embed без изображения.
      }

      await interaction.editReply({ embeds: [embed], components, files });
    },
  };
}
