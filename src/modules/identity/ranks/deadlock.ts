import type { RankInfo } from '../providers/provider.js';

export const DEADLOCK_MODE = 'deadlock-rank';

/**
 * Ранги Deadlock от младшего к старшему. Порядок значим: индекс задаёт положение на
 * числовой шкале в `compare.ts`. Нулевой тир игры (Obscurus — до калибровки) сюда не
 * входит и превращается в `null`, то есть «ранга нет».
 */
export const DEADLOCK_TIERS = [
  'INITIATE',
  'SEEKER',
  'ACOLYTE',
  'SENTINEL',
  'MYSTIC',
  'RITUALIST',
  'EMISSARY',
  'ORACLE',
  'PHANTOM',
  'ASCENDANT',
  'ETERNUS',
] as const;

const MIN_SUBRANK = 1;
const MAX_SUBRANK = 6;

/**
 * Поля ранга, которые отдают эндпоинты `api.deadlock-api.com`.
 *
 * В зависимости от версии маршрута значок приходит либо одним числом (`tier * 10 + subrank`,
 * например `116` для Eternus 6, `0` для Obscurus), либо раздельно (`division` и
 * `division_tier`). Принимаем оба представления, чтобы смена формата в стороннем API не
 * сбрасывала ранги сервера.
 */
export interface DeadlockRankPayload {
  badge?: number | null;
  ranked_badge_level?: number | null;
  rank?: number | null;
  division?: number | null;
  division_tier?: number | null;
  leaderboard_rank?: number | null;
}

function resolveTierAndSubrank(payload: DeadlockRankPayload): { tierIndex: number; subrank: number } | null {
  if (typeof payload.division === 'number' && typeof payload.division_tier === 'number') {
    return { tierIndex: Math.trunc(payload.division) - 1, subrank: Math.trunc(payload.division_tier) };
  }

  const code = payload.badge ?? payload.ranked_badge_level ?? payload.rank;
  if (typeof code !== 'number' || !Number.isFinite(code)) return null;
  const truncated = Math.trunc(code);
  if (truncated < 11) return null;

  return { tierIndex: Math.floor(truncated / 10) - 1, subrank: truncated % 10 };
}

export function normalizeDeadlockRank(payload: DeadlockRankPayload): RankInfo | null {
  const resolved = resolveTierAndSubrank(payload);
  if (!resolved) return null;

  const tier = DEADLOCK_TIERS[resolved.tierIndex];
  if (!tier) return null;
  if (resolved.subrank < MIN_SUBRANK || resolved.subrank > MAX_SUBRANK) return null;

  const leaderboard =
    typeof payload.leaderboard_rank === 'number' && Number.isInteger(payload.leaderboard_rank) && payload.leaderboard_rank > 0
      ? payload.leaderboard_rank
      : null;

  return {
    mode: DEADLOCK_MODE,
    scale: 'deadlock-badge',
    tier,
    division: String(resolved.subrank),
    points: leaderboard,
    source: 'api',
    raw: payload,
  };
}
