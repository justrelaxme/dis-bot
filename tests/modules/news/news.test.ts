import type { MessageCreateOptions } from 'discord.js';
import { describe, expect, it } from 'vitest';
import { LATEST_RELEASE } from '../../../src/modules/news/changelog.js';
import { buildCustomNewsPayload, buildReleasePayload, formatHighlightLine, splitNewsPoints } from '../../../src/modules/news/format.js';
import { publishLatestIfNeeded, type NewsStore } from '../../../src/modules/news/index.js';
import type { NewsSettingsRow } from '../../../src/modules/news/schema.js';

function memoryStore(initial: NewsSettingsRow | null = null): NewsStore {
  let row = initial;
  return {
    async get() {
      return row;
    },
    async save(guildId, patch) {
      row = {
        guildId,
        enabled: patch.enabled ?? row?.enabled ?? true,
        channelId: patch.channelId !== undefined ? patch.channelId : (row?.channelId ?? null),
        mentionRoleId: patch.mentionRoleId !== undefined ? patch.mentionRoleId : (row?.mentionRoleId ?? null),
        lastReleaseId: patch.lastReleaseId !== undefined ? patch.lastReleaseId : (row?.lastReleaseId ?? null),
        updatedAt: new Date(),
      };
      return row;
    },
  };
}

describe('модуль коротких новостей (news)', () => {
  it('выделяет смысловой акцент до двоеточия и разбивает пункты', () => {
    expect(formatHighlightLine('Новый софт: 14 утилит на Rust')).toBe('• **Новый софт** — 14 утилит на Rust');
    expect(splitNewsPoints('Клипы: DXGI + звук; Аим — 3D-камера\nОбычная строка')).toEqual([
      '• **Клипы** — DXGI + звук',
      '• **Аим** — 3D-камера',
      '• Обычная строка',
    ]);
  });

  it('собирает человеческий анонс с валидными кнопками и режет небезопасные ссылки', () => {
    const payload = buildReleasePayload(LATEST_RELEASE, { publicBaseUrl: 'https://vichesuki.bothost.tech/' });
    expect(payload.embeds).toHaveLength(1);
    expect(payload.components).toHaveLength(1);

    const custom = buildCustomNewsPayload({
      title: 'Мини-обновление',
      pointsRaw: 'Починили пинг: теперь без задержек',
      linkUrl: 'javascript:alert(1)',
    });
    expect(custom.components).toBeUndefined();
  });

  it('автоматически постит свежий релиз один раз после ребута и не дублирует на следующем', async () => {
    const store = memoryStore();
    const sent: { channelId: string; payload: MessageCreateOptions }[] = [];
    const send = async (channelId: string, payload: MessageCreateOptions) => {
      sent.push({ channelId, payload });
      return 'ok' as const;
    };

    const first = await publishLatestIfNeeded({
      store,
      send,
      guildId: '1',
      defaultChannelId: '999',
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(first.status).toBe('published');
    expect(sent).toHaveLength(1);
    expect(sent[0]?.channelId).toBe('999');

    const second = await publishLatestIfNeeded({
      store,
      send,
      guildId: '1',
      defaultChannelId: '999',
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(second.status).toBe('already-sent');
    expect(sent).toHaveLength(1);
  });

  it('не постит при выключенной авто-отправке и при отсутствии канала', async () => {
    const noCh = await publishLatestIfNeeded({
      store: memoryStore(),
      send: async () => 'ok',
      guildId: '1',
    });
    expect(noCh.status).toBe('no-channel');

    const disabled = await publishLatestIfNeeded({
      store: memoryStore({
        guildId: '1',
        enabled: false,
        channelId: '999',
        mentionRoleId: null,
        lastReleaseId: null,
        updatedAt: new Date(),
      }),
      send: async () => 'ok',
      guildId: '1',
    });
    expect(disabled.status).toBe('disabled');
  });
});
