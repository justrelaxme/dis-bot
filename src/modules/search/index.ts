import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  SlashCommandBuilder,
} from 'discord.js';
import type { BotModule, CommandDefinition } from '../../core/module.js';
import {
  runGigaGamingSearch,
  type GamingSearchGameId,
  type GamingSearchMode,
} from '../web/search/gaming-search-engine.js';

export interface SearchModuleDeps {
  publicBaseUrl?: string;
}

const VALID_GAMES: ReadonlySet<string> = new Set([
  'auto',
  'dota2',
  'deadlock',
  'cs2',
  'valorant',
  'genshin',
  'tarkov',
  'minecraft',
  'poe2',
]);

const VALID_MODES: ReadonlySet<string> = new Set(['build', 'patch', 'guide', 'deals', 'fps', 'web']);

const MODE_LABELS: Readonly<Record<GamingSearchMode, string>> = {
  build: 'Билд / Мета',
  patch: 'Патчи',
  guide: 'Гайд / Вики',
  deals: 'Скидки',
  fps: 'FPS / Фиксы',
  web: 'Веб',
};

function sanitizeDiscordText(raw: string): string {
  return raw
    .replace(/@everyone/gi, 'everyone')
    .replace(/@here/gi, 'here')
    .replace(/<@!?\d+>/g, '')
    .replace(/<@&\d+>/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function isSafeHttpUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

function formatEngineBadge(provider: string, model: string): string {
  if (provider === 'gemini') {
    return model === 'gemini-helium' ? 'Gemini Helium' : model;
  }
  if (provider === 'groq') return 'Groq · Llama 3.3';
  if (provider === 'pollinations') return 'Free LLM';
  return 'Live Aggregator';
}

export function createSearchModule(deps?: SearchModuleDeps): BotModule {
  const searchCommand: CommandDefinition = {
    builder: new SlashCommandBuilder()
      .setName('search')
      .setDescription('Игровой ИИ-поиск: билды, патчи, гайды, скидки (Giga Search)')
      .addStringOption((opt) =>
        opt
          .setName('query')
          .setDescription('Что найти? Например: Pudge билд, Deadlock патч, скидки Elden Ring')
          .setRequired(true)
          .setMaxLength(300),
      )
      .addStringOption((opt) =>
        opt
          .setName('game')
          .setDescription('Игра (по умолчанию: определяется автоматически)')
          .addChoices(
            { name: 'Авто', value: 'auto' },
            { name: 'Dota 2', value: 'dota2' },
            { name: 'Deadlock', value: 'deadlock' },
            { name: 'CS2', value: 'cs2' },
            { name: 'Valorant', value: 'valorant' },
            { name: 'Genshin Impact', value: 'genshin' },
            { name: 'Escape from Tarkov', value: 'tarkov' },
            { name: 'Minecraft', value: 'minecraft' },
            { name: 'Path of Exile 2', value: 'poe2' },
          ),
      )
      .addStringOption((opt) =>
        opt
          .setName('mode')
          .setDescription('Режим поиска (по умолчанию: авто / билд)')
          .addChoices(
            { name: 'Билд / Мета', value: 'build' },
            { name: 'Патчи', value: 'patch' },
            { name: 'Гайд / Вики', value: 'guide' },
            { name: 'Скидки', value: 'deals' },
            { name: 'FPS / Фиксы', value: 'fps' },
            { name: 'Веб', value: 'web' },
          ),
      ),
    defer: { ephemeral: false },
    async execute(interaction, ctx): Promise<void> {
      const rawQuery = interaction.options.getString('query', true).trim();
      if (!rawQuery) {
        await interaction.editReply({
          content: 'Укажи непустой поисковый запрос.',
          allowedMentions: { parse: [] },
        });
        return;
      }

      const rawGame = interaction.options.getString('game');
      const rawMode = interaction.options.getString('mode');
      const game = rawGame && VALID_GAMES.has(rawGame) ? (rawGame as GamingSearchGameId) : undefined;
      const mode = rawMode && VALID_MODES.has(rawMode) ? (rawMode as GamingSearchMode) : undefined;

      try {
        const result = await runGigaGamingSearch({
          query: rawQuery,
          ...(game ? { game } : {}),
          ...(mode ? { mode } : {}),
        });

        const accentColor =
          result.mode === 'patch' || result.mode === 'fps' || result.mode === 'web' ? 0x38bdf8 : 0xf0c674;

        const cleanDescription = truncateText(sanitizeDiscordText(result.answer), 3200);
        const embed = new EmbedBuilder()
          .setColor(accentColor)
          .setAuthor({
            name: `Giga Search · ${result.detectedGameLabel} · ${MODE_LABELS[result.mode]}`,
          })
          .setTitle(truncateText(rawQuery, 250))
          .setDescription(cleanDescription || 'Результат готов.')
          .setFooter({
            text: `Giga Search · ${formatEngineBadge(result.provider, result.model)} · ${result.elapsedMs} мс`,
          })
          .setTimestamp();

        const thumbnailCandidate = isSafeHttpUrl(result.telemetry?.portraitUrl)
          ? result.telemetry.portraitUrl
          : isSafeHttpUrl(result.gameCard?.headerImage)
            ? result.gameCard.headerImage
            : undefined;
        if (thumbnailCandidate) {
          embed.setThumbnail(thumbnailCandidate);
        }

        if (result.gameCard?.currentPlayers !== undefined) {
          embed.addFields({
            name: 'Steam Онлайн',
            value: `${result.gameCard.currentPlayers.toLocaleString('ru-RU')} игроков`,
            inline: true,
          });
        }

        if (result.gameCard?.priceText) {
          const discountBadge = result.gameCard.discountPercent ? ` (-${result.gameCard.discountPercent}%)` : '';
          embed.addFields({
            name: 'Цена Steam',
            value: `${result.gameCard.priceText}${discountBadge}`,
            inline: true,
          });
        }

        if (result.telemetry) {
          const tm = result.telemetry;
          if (tm.kpis.length > 0) {
            const kpiLines = tm.kpis
              .slice(0, 3)
              .map((k) => `${k.label}: **${k.value}**${k.sub ? ` (${k.sub})` : ''}`);
            embed.addFields({
              name: `Мета / KPI · ${truncateText(tm.name, 40)}`,
              value: truncateText(kpiLines.join('\n'), 1000),
              inline: true,
            });
          }

          if (tm.strongAgainst && tm.strongAgainst.length > 0) {
            const strongLines = tm.strongAgainst.slice(0, 3).map((m) => `${m.name} — **${m.winRate}%**`);
            embed.addFields({
              name: 'Силён против',
              value: truncateText(strongLines.join('\n'), 1000),
              inline: true,
            });
          }

          if (tm.counters && tm.counters.length > 0) {
            const counterLines = tm.counters.slice(0, 3).map((m) => `${m.name} — **${m.winRate}%**`);
            embed.addFields({
              name: 'Контрпики',
              value: truncateText(counterLines.join('\n'), 1000),
              inline: true,
            });
          }

          if (tm.phases && tm.phases.length > 0) {
            const midLatePhases = tm.phases.filter((p) => p.id === 'mid' || p.id === 'late');
            const selectedPhases = midLatePhases.length > 0 ? midLatePhases : tm.phases;
            const costUnit = tm.gameId === 'dota2' ? 'г' : tm.gameId === 'deadlock' ? ' душ' : ' кр.';
            const seenItems = new Set<string>();
            const coreParts: string[] = [];
            for (const ph of selectedPhases) {
              for (const item of ph.items) {
                const key = item.name.toLowerCase();
                if (seenItems.has(key)) continue;
                seenItems.add(key);
                coreParts.push(`${item.name}${item.cost ? ` (${item.cost}${costUnit})` : ''}`);
                if (coreParts.length >= 6) break;
              }
              if (coreParts.length >= 6) break;
            }
            if (coreParts.length > 0) {
              embed.addFields({
                name: 'Кор-сборка',
                value: truncateText(coreParts.join(' · '), 1000),
                inline: false,
              });
            }
          }
        } else if (result.dotaMeta) {
          const dm = result.dotaMeta;
          const wrParts: string[] = [];
          if (dm.pubWinRate !== undefined) wrParts.push(`Пабы: **${dm.pubWinRate}%**`);
          if (dm.proWinRate !== undefined) wrParts.push(`Про: **${dm.proWinRate}%**`);
          const coreItems = [...dm.topItems.mid, ...dm.topItems.late].slice(0, 5);
          const itemLine = coreItems.length > 0 ? `\nКор-предметы: ${coreItems.join(', ')}` : '';
          embed.addFields({
            name: `OpenDota · ${dm.heroName}`,
            value: truncateText(`${wrParts.join(' · ') || 'Живые данные'}${itemLine}`, 1000),
            inline: false,
          });
        }

        const bestDeal = result.deals[0];
        if (bestDeal && isSafeHttpUrl(bestDeal.dealUrl)) {
          const saveStr = bestDeal.savingsPct ? ` (-${bestDeal.savingsPct}%)` : '';
          const storeStr = bestDeal.storeName ? ` · ${bestDeal.storeName}` : '';
          embed.addFields({
            name: 'Лучшая скидка',
            value: truncateText(
              `[${bestDeal.title}](${bestDeal.dealUrl}) — **$${bestDeal.cheapestPriceUsd}**${saveStr}${storeStr}`,
              1000,
            ),
            inline: false,
          });
        }

        const topSources = result.sources.filter((s) => isSafeHttpUrl(s.url)).slice(0, 3);
        if (topSources.length > 0) {
          const sourceLines = topSources.map(
            (s) =>
              `\`[${s.index}]\` [${truncateText(s.title.replace(/[[\]]/g, ''), 72)}](${s.url}) (${s.providerLabel || s.domain})`,
          );
          embed.addFields({
            name: 'Источники',
            value: truncateText(sourceLines.join('\n'), 1000),
            inline: false,
          });
        }

        const rawBase = (deps?.publicBaseUrl || ctx.config.PUBLIC_BASE_URL || '').trim().replace(/\/+$/u, '');
        const components: ActionRowBuilder<ButtonBuilder>[] = [];
        if (isSafeHttpUrl(rawBase)) {
          const qs = new URLSearchParams({
            q: rawQuery,
            game: result.detectedGame,
            mode: result.mode,
          }).toString();
          const searchUrl = `${rawBase}/search?${qs}`;
          if (searchUrl.length <= 512) {
            embed.setURL(searchUrl);
            components.push(
              new ActionRowBuilder<ButtonBuilder>().addComponents(
                new ButtonBuilder()
                  .setStyle(ButtonStyle.Link)
                  .setLabel('Открыть в Giga Search ↗')
                  .setURL(searchUrl),
              ),
            );
          }
        }

        await interaction.editReply({
          embeds: [embed],
          ...(components.length > 0 ? { components } : {}),
          allowedMentions: { parse: [] },
        });
      } catch (err) {
        ctx.logger.warn({ err, query: rawQuery }, 'Giga Search /search command failed');
        await interaction.editReply({
          content: 'Не удалось выполнить поиск прямо сейчас — попробуй повторить запрос чуть позже.',
          allowedMentions: { parse: [] },
        });
      }
    },
  };

  return {
    name: 'search',
    commands: [searchCommand],
  };
}
