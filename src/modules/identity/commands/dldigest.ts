import { SlashCommandBuilder } from 'discord.js';
import type { Database } from '../../../core/db/client.js';
import { UserError } from '../../../core/errors.js';
import type { CommandDefinition } from '../../../core/module.js';
import { buildDeadlockDigestMessage, loadServerClubReport } from '../../web/deadlock-club.js';
import type { DeadlockStatsService, SwrCacheLike } from '../../web/deadlock-stats.js';

export interface DlDigestCommandDeps {
  db: Database;
  guildId: string;
  service: DeadlockStatsService;
  cache?: SwrCacheLike;
  publicBaseUrl?: string;
}

/** `/dldigest` — сводка клуба Deadlock: MVP, работяга, снайпер, осадник, лучший дуо-стак и топ-5. */
export function createDlDigestCommand(deps: DlDigestCommandDeps): CommandDefinition {
  return {
    defer: { ephemeral: false },
    builder: new SlashCommandBuilder()
      .setName('dldigest')
      .setDescription('Дайджест клуба Deadlock: номинации сервера и топ-5 игроков')
      .addBooleanOption((opt) => opt.setName('refresh').setDescription('Пересобрать мимо 5-минутного кэша')),

    async execute(interaction): Promise<void> {
      const refresh = interaction.options.getBoolean('refresh') ?? false;
      const report = await loadServerClubReport({
        db: deps.db,
        guildId: interaction.guildId ?? deps.guildId,
        service: deps.service,
        ...(deps.cache ? { cache: deps.cache } : {}),
        forceRefresh: refresh,
      }).catch((err: unknown) => {
        throw new UserError(err instanceof Error ? err.message : 'Не удалось собрать дайджест Deadlock.');
      });
      await interaction.editReply(buildDeadlockDigestMessage(report, deps.publicBaseUrl ?? ''));
    },
  };
}
