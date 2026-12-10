import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  type MessageCreateOptions,
} from 'discord.js';
import type { ReleaseLink, ReleaseNote } from './changelog.js';

const NEWS_ACCENT = 0xc8ff2e;
const MAX_POINTS = 8;

function resolveSafeUrl(raw: string, publicBaseUrl?: string | null): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate =
    trimmed.startsWith('/') && publicBaseUrl
      ? `${publicBaseUrl.replace(/\/+$/u, '')}${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Подсвечивает короткий смысловой ярлык до первого двоеточия или длинного тире,
 * чтобы пост считывался глазами за три секунды.
 */
export function formatHighlightLine(raw: string): string {
  const clean = raw.trim().replace(/^[•\-*]\s*/u, '');
  if (!clean) return '';
  if (clean.startsWith('**')) return `• ${clean}`;
  const colonIdx = clean.indexOf(': ');
  if (colonIdx > 1 && colonIdx <= 44 && !clean.slice(0, colonIdx).includes('http')) {
    return `• **${clean.slice(0, colonIdx)}** — ${clean.slice(colonIdx + 2)}`;
  }
  const dashIdx = clean.indexOf(' — ');
  if (dashIdx > 1 && dashIdx <= 44) {
    return `• **${clean.slice(0, dashIdx)}** — ${clean.slice(dashIdx + 3)}`;
  }
  return `• ${clean}`;
}

export function splitNewsPoints(raw: string): string[] {
  return raw
    .split(/[;|\n]+/u)
    .map((part) => formatHighlightLine(part))
    .filter(Boolean)
    .slice(0, MAX_POINTS);
}

function buildLinkRow(
  links: readonly ReleaseLink[] | undefined,
  publicBaseUrl?: string | null,
): ActionRowBuilder<ButtonBuilder>[] {
  if (!links?.length) return [];
  const buttons: ButtonBuilder[] = [];
  for (const link of links.slice(0, 5)) {
    const url = resolveSafeUrl(link.path, publicBaseUrl);
    if (!url) continue;
    buttons.push(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(link.label.slice(0, 80)).setURL(url));
  }
  if (!buttons.length) return [];
  return [new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons)];
}

function mentionOptions(roleId?: string | null): Pick<MessageCreateOptions, 'content' | 'allowedMentions'> {
  if (!roleId) return { allowedMentions: { parse: [] } };
  if (roleId === 'everyone') return { content: '@everyone', allowedMentions: { parse: ['everyone'] } };
  return { content: `<@&${roleId}>`, allowedMentions: { roles: [roleId] } };
}

export function buildReleasePayload(
  release: ReleaseNote,
  options: { publicBaseUrl?: string | null; mentionRoleId?: string | null } = {},
): MessageCreateOptions {
  const bullets = release.highlights.map(formatHighlightLine).filter(Boolean).join('\n');
  const description = [release.lead.trim(), bullets].filter(Boolean).join('\n\n').slice(0, 3900);
  const embed = new EmbedBuilder()
    .setColor(NEWS_ACCENT)
    .setAuthor({ name: `Что нового · ${release.date}` })
    .setTitle(release.title.slice(0, 250))
    .setDescription(description)
    .setFooter({ text: release.footer ? `${release.id} · ${release.footer}` : release.id });

  const components = buildLinkRow(release.links, options.publicBaseUrl);
  return {
    ...mentionOptions(options.mentionRoleId),
    embeds: [embed],
    ...(components.length ? { components } : {}),
  };
}

export function buildCustomNewsPayload(input: {
  title: string;
  pointsRaw: string;
  linkUrl?: string | null;
  linkLabel?: string | null;
  publicBaseUrl?: string | null;
  mentionRoleId?: string | null;
  authorName?: string | null;
}): MessageCreateOptions {
  const points = splitNewsPoints(input.pointsRaw);
  const description = points.join('\n').slice(0, 3900);
  const embed = new EmbedBuilder()
    .setColor(NEWS_ACCENT)
    .setAuthor({ name: 'Новости сервера' })
    .setTitle(input.title.trim().slice(0, 250))
    .setDescription(description || input.pointsRaw.trim().slice(0, 3900))
    .setTimestamp(new Date());

  if (input.authorName) {
    embed.setFooter({ text: input.authorName.slice(0, 100) });
  }

  const links = input.linkUrl ? [{ label: input.linkLabel?.trim() || 'Открыть', path: input.linkUrl }] : undefined;
  const components = buildLinkRow(links, input.publicBaseUrl);
  return {
    ...mentionOptions(input.mentionRoleId),
    embeds: [embed],
    ...(components.length ? { components } : {}),
  };
}
