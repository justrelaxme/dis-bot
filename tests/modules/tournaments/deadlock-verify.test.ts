import { describe, expect, it, vi } from 'vitest';
import type { Database } from '../../../src/core/db/client.js';
import type { FetchClient } from '../../../src/core/http/fetch-client.js';
import type { RateLimiter } from '../../../src/core/rate-limit.js';
import {
  createDeadlockVerifier,
  evaluateDeadlockMatch,
  normalizeDeadlockTeam,
} from '../../../src/modules/tournaments/services/deadlock-verify.js';

const noopLimiter: RateLimiter = { acquire: async () => {}, close: async () => {} };

describe('normalizeDeadlockTeam', () => {
  it('понимает числовую, строковую и protobuf-кодировку сторон', () => {
    expect(normalizeDeadlockTeam(0)).toBe('amber');
    expect(normalizeDeadlockTeam('Team0')).toBe('amber');
    expect(normalizeDeadlockTeam('k_ECitadelLobbyTeam_Team0')).toBe('amber');
    expect(normalizeDeadlockTeam(1)).toBe('sapphire');
    expect(normalizeDeadlockTeam('Team1')).toBe('sapphire');
    expect(normalizeDeadlockTeam('k_ECitadelLobbyTeam_Team1')).toBe('sapphire');
    expect(normalizeDeadlockTeam(null)).toBeNull();
    expect(normalizeDeadlockTeam('Spectator')).toBeNull();
  });
});

describe('evaluateDeadlockMatch', () => {
  const idsA = new Set([101, 102, 103]);
  const idsB = new Set([201, 202, 203]);
  const startedAt = new Date('2026-12-09T18:00:00Z');

  it('определяет победителя, когда игроки обеих команд узнаны по разные стороны', () => {
    const verdict = evaluateDeadlockMatch({
      info: {
        winning_team: 'Team1',
        start_time: Math.floor(new Date('2026-12-09T18:15:00Z').getTime() / 1_000),
        players: [
          { account_id: 101, team: 'Team0' },
          { account_id: 102, team: 'Team0' },
          { account_id: 201, team: 'Team1' },
        ],
      },
      idsA,
      idsB,
      entrantAId: 10,
      entrantBId: 20,
      notBefore: startedAt,
    });

    expect(verdict).toEqual({ kind: 'decided', winnerEntrantId: 20, identifiedA: 2, identifiedB: 1 });
  });

  it('отвергает матч, сыгранный до старта турнира', () => {
    const verdict = evaluateDeadlockMatch({
      info: {
        winning_team: 0,
        start_time: Math.floor(new Date('2026-12-09T17:00:00Z').getTime() / 1_000),
        players: [
          { account_id: 101, team: 0 },
          { account_id: 201, team: 1 },
        ],
      },
      idsA,
      idsB,
      entrantAId: 10,
      entrantBId: 20,
      notBefore: startedAt,
    });

    expect(verdict.kind).toBe('unknown');
  });

  it('возвращает unknown, если команды оказались на одной стороне или не узнана вторая сторона', () => {
    const sameSide = evaluateDeadlockMatch({
      info: {
        winning_team: 'Team0',
        start_time: null,
        players: [
          { account_id: 101, team: 'Team0' },
          { account_id: 201, team: 'Team0' },
        ],
      },
      idsA,
      idsB,
      entrantAId: 10,
      entrantBId: 20,
      notBefore: null,
    });
    expect(sameSide.kind).toBe('unknown');

    const onlyOne = evaluateDeadlockMatch({
      info: {
        winning_team: 'Team0',
        start_time: null,
        players: [{ account_id: 101, team: 'Team0' }],
      },
      idsA,
      idsB,
      entrantAId: 10,
      entrantBId: 20,
      notBefore: null,
    });
    expect(onlyOne.kind).toBe('unknown');
  });

  it('возвращает unknown, если API ещё не записал winning_team', () => {
    const verdict = evaluateDeadlockMatch({
      info: {
        winning_team: null,
        start_time: null,
        players: [
          { account_id: 101, team: 'Team0' },
          { account_id: 201, team: 'Team1' },
        ],
      },
      idsA,
      idsB,
      entrantAId: 10,
      entrantBId: 20,
      notBefore: null,
    });

    expect(verdict.kind).toBe('unknown');
  });
});

describe('createDeadlockVerifier', () => {
  it('сразу возвращает unknown для некорректного ID матча без похода в БД и сеть', async () => {
    const json = vi.fn();
    const verifier = createDeadlockVerifier({
      db: {} as Database,
      client: { json } as unknown as FetchClient,
      rateLimiter: noopLimiter,
    });

    const verdict = await verifier.verify({
      deadlockMatchId: 'abc',
      entrantAId: 1,
      entrantBId: 2,
      notBefore: null,
    });

    expect(verdict.kind).toBe('unknown');
    expect(json).not.toHaveBeenCalled();
  });
});
