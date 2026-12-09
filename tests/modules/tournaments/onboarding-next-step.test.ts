import { describe, expect, it } from 'vitest';
import type { EntrantRow } from '../../../src/modules/tournaments/schema.js';
import { nextStepText } from '../../../src/modules/tournaments/discord/onboarding.js';

describe('nextStepText', () => {
  it('в автосборе команд не советует отсутствующие кнопки создания/поиска команды', () => {
    const text = nextStepText({
      linked: true,
      linkCommand: '/link steam',
      gameLabel: 'Deadlock',
      entrant: null,
      isCaptain: false,
      rosterSize: 0,
      teamSize: 6,
      openTeams: 0,
      registrationOpen: true,
      autoTeams: true,
    });
    expect(text).toContain('Записаться');
    expect(text).not.toContain('Найти команду');
    expect(text).not.toContain('Создать команду');
  });

  it('после записи в автосбор просит пройти чек-ин вместо добора игроков', () => {
    const text = nextStepText({
      linked: true,
      linkCommand: '/link steam',
      gameLabel: 'Deadlock',
      entrant: { displayName: 'Vesper', checkedInAt: null } as EntrantRow,
      isCaptain: true,
      rosterSize: 1,
      teamSize: 6,
      openTeams: 0,
      registrationOpen: true,
      autoTeams: true,
    });
    expect(text).toContain('Я готов');
    expect(text).not.toContain('Найти команду');
  });

  it('сообщает, что турнир уже идёт, если регистрация закрыта со статусом running', () => {
    const text = nextStepText({
      linked: true,
      linkCommand: '/link steam',
      gameLabel: 'Deadlock',
      entrant: null,
      isCaptain: false,
      rosterSize: 0,
      teamSize: 6,
      openTeams: 0,
      registrationOpen: false,
      tournamentState: 'running',
    });
    expect(text).toContain('Турнир уже идёт');
  });
});
