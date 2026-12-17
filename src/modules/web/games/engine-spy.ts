import type { PartyChatMsg, PartyGameEngine, PartyPlayer } from './hub-core.js';
import { pickRandom, shuffleArray } from './hub-core.js';
import type { SpyLocation } from './data-words.js';
import { SPY_LOCATIONS } from './data-words.js';

export type SpyPack = 'all' | 'classic' | 'gamer';
export type SpyPhase = 'lobby' | 'playing' | 'vote' | 'finished';
export type SpyWinner = 'civilians' | 'spy';

export interface SpyConfig {
  pack: SpyPack;
  roundMinutes: 5 | 8 | 10;
  spyCount: 1 | 2;
}

export interface SpyParticipantInternal {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
}

export interface SpyGuessRecord {
  spyId: string;
  spyName: string;
  guessedLocation: string;
  correct: boolean;
}

export interface SpyState {
  phase: SpyPhase;
  round: number;
  config: SpyConfig;
  effectiveSpyCount: 1 | 2;
  participants: SpyParticipantInternal[];

  // Секреты текущего раунда
  location: SpyLocation | null;
  lastLocationName: string | null;
  spyIds: string[];
  rolesByPlayer: Record<string, string>; // playerId -> роль (или 'Шпион')
  firstQuestionerId: string | null;

  // Таймеры
  roundEndsAtMs: number | null;
  voteEndsAtMs: number | null;

  // Голосование
  voteTriggeredBy: string | null;
  accusedId: string | null;
  voteTriggerReason: 'accusation' | 'timeout' | null;
  votes: Record<string, string>; // voterId -> targetId
  votedOutId: string | null;

  // Финал
  spyGuess: SpyGuessRecord | null;
  winner: SpyWinner | null;
  winReason: string | null;
}

export interface SpyLocationPublic {
  name: string;
  emoji: string;
  pack: 'classic' | 'gamer';
}

export interface SpyParticipantPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  voted: boolean;
}

export interface SpyTeammatePublic {
  playerId: string;
  name: string;
  avatar: string;
}

export interface SpySanitizedState {
  phase: SpyPhase;
  round: number;
  config: SpyConfig;
  effectiveSpyCount: 1 | 2;
  participants: SpyParticipantPublic[];
  firstQuestionerId: string | null;
  allLocations: SpyLocationPublic[];

  // Таймеры
  roundEndsAtMs: number | null;
  voteEndsAtMs: number | null;
  phaseEndsAtMs: number | null;

  // Персональная секретная проекция зрителя (античит)
  isParticipant: boolean;
  isSpy: boolean;
  myRole: string | null;
  location: { name: string; emoji: string } | null;
  otherSpies: SpyTeammatePublic[];

  // Голосование
  voteTriggeredBy: string | null;
  accusedId: string | null;
  voteTriggerReason: 'accusation' | 'timeout' | null;
  votes: Record<string, string>;
  voteCounts: Record<string, number>;
  myVote: string | null;
  votedOutId: string | null;

  // Полное вскрытие ТОЛЬКО в phase === 'finished'
  spyIds: string[] | null;
  rolesByPlayer: Record<string, string> | null;
  spyGuess: SpyGuessRecord | null;
  winner: SpyWinner | null;
  winReason: string | null;
}

const MIN_PLAYERS = 2;
const VOTE_DURATION_MS = 30_000;
const SPY_ROLE_LABEL = 'Шпион';

function defaultConfig(): SpyConfig {
  return {
    pack: 'all',
    roundMinutes: 8,
    spyCount: 1,
  };
}

function getLocationsForPack(pack: SpyPack): readonly SpyLocation[] {
  if (pack === 'all') return SPY_LOCATIONS;
  return SPY_LOCATIONS.filter((loc) => loc.pack === pack);
}

function computeEffectiveSpyCount(requested: 1 | 2, playerCount: number): 1 | 2 {
  if (playerCount < 6) return 1;
  return requested === 2 ? 2 : 1;
}

function findParticipant(state: SpyState, playerId: string): SpyParticipantInternal | undefined {
  return state.participants.find((p) => p.playerId === playerId);
}

function normalizeLocationName(raw: string): string {
  return raw.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
}

function startNewRound(
  state: SpyState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры «Шпион» нужно минимум ${MIN_PLAYERS} игрока.` };
  }

  const pool = getLocationsForPack(state.config.pack);
  const filteredPool =
    pool.length > 1 && state.lastLocationName
      ? pool.filter((l) => l.name !== state.lastLocationName)
      : pool;
  const chosenLocation = pickRandom(filteredPool.length > 0 ? filteredPool : pool);

  const effectiveSpyCount = computeEffectiveSpyCount(state.config.spyCount, players.length);
  const shuffledIds = shuffleArray(players.map((p) => p.playerId));
  const spyIds = shuffledIds.slice(0, effectiveSpyCount);
  const spySet = new Set(spyIds);

  const shuffledRoles = shuffleArray(chosenLocation.roles);
  const rolesByPlayer: Record<string, string> = {};
  let roleIdx = 0;

  for (const pid of shuffledIds) {
    if (spySet.has(pid)) {
      rolesByPlayer[pid] = SPY_ROLE_LABEL;
    } else {
      rolesByPlayer[pid] = shuffledRoles[roleIdx % shuffledRoles.length] ?? 'Местный житель';
      roleIdx += 1;
    }
  }

  const participants: SpyParticipantInternal[] = players.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    avatar: p.avatar,
    color: p.color,
  }));

  const firstQuestioner = pickRandom(participants);

  state.phase = 'playing';
  state.round += 1;
  state.effectiveSpyCount = effectiveSpyCount;
  state.participants = participants;
  state.location = chosenLocation;
  state.lastLocationName = chosenLocation.name;
  state.spyIds = spyIds;
  state.rolesByPlayer = rolesByPlayer;
  state.firstQuestionerId = firstQuestioner.playerId;
  state.roundEndsAtMs = nowMs + state.config.roundMinutes * 60_000;
  state.voteEndsAtMs = null;
  state.voteTriggeredBy = null;
  state.accusedId = null;
  state.voteTriggerReason = null;
  state.votes = {};
  state.votedOutId = null;
  state.spyGuess = null;
  state.winner = null;
  state.winReason = null;

  const spyWord = effectiveSpyCount === 2 ? '2 шпиона' : '1 шпион';
  pushSystemChat(
    `🔍 Раунд ${state.round} начался (${spyWord}, ${state.config.roundMinutes} мин)! Первый вопрос задаёт ${firstQuestioner.name}.`,
    'system',
  );
  return { ok: true };
}

function resetToLobby(state: SpyState): void {
  state.phase = 'lobby';
  state.effectiveSpyCount = state.config.spyCount;
  state.participants = [];
  state.location = null;
  state.spyIds = [];
  state.rolesByPlayer = {};
  state.firstQuestionerId = null;
  state.roundEndsAtMs = null;
  state.voteEndsAtMs = null;
  state.voteTriggeredBy = null;
  state.accusedId = null;
  state.voteTriggerReason = null;
  state.votes = {};
  state.votedOutId = null;
  state.spyGuess = null;
  state.winner = null;
  state.winReason = null;
}

function resolveVote(
  state: SpyState,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const participantIds = new Set(state.participants.map((p) => p.playerId));
  const counts = new Map<string, number>();

  for (const [voterId, targetId] of Object.entries(state.votes)) {
    if (!participantIds.has(voterId) || !participantIds.has(targetId)) continue;
    counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
  }

  let maxVotes = 0;
  for (const c of counts.values()) {
    if (c > maxVotes) maxVotes = c;
  }

  const topTargets: string[] = [];
  if (maxVotes > 0) {
    for (const [tid, c] of counts) {
      if (c === maxVotes) topTargets.push(tid);
    }
  }

  const locName = state.location ? `${state.location.emoji} ${state.location.name}` : 'секретная локация';

  if (maxVotes === 0) {
    state.votedOutId = null;
    state.winner = 'spy';
    state.winReason = `Никто не проголосовал — Шпион скрылся! Локация: ${locName}.`;
  } else if (topTargets.length > 1) {
    state.votedOutId = null;
    state.winner = 'spy';
    state.winReason = `Голоса разделились поровну! Мирные не договорились — Шпион победил! Локация: ${locName}.`;
  } else {
    const accusedId = topTargets[0]!;
    const accused = findParticipant(state, accusedId);
    const accusedName = accused ? accused.name : 'Игрок';
    state.votedOutId = accusedId;

    if (state.spyIds.includes(accusedId)) {
      state.winner = 'civilians';
      state.winReason = `Шпион ${accusedName} разоблачён голосованием! Мирные жители победили! Локация: ${locName}.`;
    } else {
      state.winner = 'spy';
      state.winReason = `Игроки ошиблись и обвинили мирного ${accusedName}! Шпион победил! Локация: ${locName}.`;
    }
  }

  state.phase = 'finished';
  state.roundEndsAtMs = null;
  state.voteEndsAtMs = null;

  const icon = state.winner === 'civilians' ? '🎯' : '🕵️';
  pushSystemChat(`${icon} ${state.winReason}`, 'guess_ok');
}

export const spyEngine: PartyGameEngine<SpyState> = {
  gameId: 'spy',

  createInitialState(): SpyState {
    return {
      phase: 'lobby',
      round: 0,
      config: defaultConfig(),
      effectiveSpyCount: 1,
      participants: [],
      location: null,
      lastLocationName: null,
      spyIds: [],
      rolesByPlayer: {},
      firstQuestionerId: null,
      roundEndsAtMs: null,
      voteEndsAtMs: null,
      voteTriggeredBy: null,
      accusedId: null,
      voteTriggerReason: null,
      votes: {},
      votedOutId: null,
      spyGuess: null,
      winner: null,
      winReason: null,
    };
  },

  onPlayersChanged(state, players): void {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    for (const part of state.participants) {
      const live = liveById.get(part.playerId);
      if (live) {
        part.name = live.name;
        part.avatar = live.avatar;
        part.color = live.color;
      }
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    if (action === 'set_config') {
      if (!isHost) return { ok: false, error: 'Менять настройки может только хост.', status: 403 };
      if (state.phase !== 'lobby') return { ok: false, error: 'Настройки доступны только в лобби.' };

      const pack = payload['pack'];
      if (pack === 'all' || pack === 'classic' || pack === 'gamer') {
        state.config.pack = pack;
      }

      const roundMinutes = payload['roundMinutes'];
      if (roundMinutes === 5 || roundMinutes === 8 || roundMinutes === 10) {
        state.config.roundMinutes = roundMinutes;
      }

      const spyCount = payload['spyCount'];
      if (spyCount === 1 || spyCount === 2) {
        state.config.spyCount = spyCount;
      }

      return { ok: true };
    }

    if (action === 'start') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (state.phase !== 'lobby' && state.phase !== 'finished') {
        return { ok: false, error: 'Раунд уже идёт.' };
      }
      return startNewRound(state, players, nowMs, pushSystemChat);
    }

    if (action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Начать новый раунд может только хост.', status: 403 };
      if (state.phase !== 'finished' && state.phase !== 'lobby') {
        return { ok: false, error: 'Сначала завершите текущий раунд.' };
      }
      return startNewRound(state, players, nowMs, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть комнату в лобби может только хост.', status: 403 };
      resetToLobby(state);
      pushSystemChat('🔄 Хост вернул комнату в лобби.', 'system');
      return { ok: true };
    }

    if (action === 'call_vote') {
      if (state.phase !== 'playing') {
        return { ok: false, error: 'Вызвать голосование можно только во время раунда.' };
      }
      const caller = findParticipant(state, playerId);
      if (!caller) return { ok: false, error: 'Только участники раунда могут начать голосование.' };

      const rawSuspectId = typeof payload['suspectId'] === 'string' ? payload['suspectId'].trim() : '';
      let suspect: SpyParticipantInternal | undefined;
      if (rawSuspectId) {
        if (rawSuspectId === caller.playerId) {
          return { ok: false, error: 'Нельзя обвинять самого себя.' };
        }
        suspect = findParticipant(state, rawSuspectId);
        if (!suspect) return { ok: false, error: 'Выбранный подозреваемый не найден.' };
      }

      state.phase = 'vote';
      state.roundEndsAtMs = null;
      state.voteEndsAtMs = nowMs + VOTE_DURATION_MS;
      state.voteTriggeredBy = caller.playerId;
      state.accusedId = suspect ? suspect.playerId : null;
      state.voteTriggerReason = 'accusation';
      state.votes = {};

      if (suspect) {
        state.votes[caller.playerId] = suspect.playerId;
        pushSystemChat(
          `🚨 ${caller.name} подозревает ${suspect.name}! Начинается голосование (30 сек).`,
          'system',
        );
      } else {
        pushSystemChat(`🚨 ${caller.name} объявил голосование! Выберите, кто Шпион (30 сек).`, 'system');
      }

      return { ok: true };
    }

    if (action === 'vote_spy') {
      if (state.phase !== 'vote') {
        return { ok: false, error: 'Голосование сейчас не активно.' };
      }
      const voter = findParticipant(state, playerId);
      if (!voter) return { ok: false, error: 'Голосовать могут только участники раунда.' };

      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      if (!targetId) return { ok: false, error: 'Выберите подозреваемого.' };
      if (targetId === voter.playerId) return { ok: false, error: 'Нельзя голосовать против самого себя.' };

      const target = findParticipant(state, targetId);
      if (!target) return { ok: false, error: 'Игрок не участвует в раунде.' };

      state.votes[voter.playerId] = target.playerId;

      if (Object.keys(state.votes).length >= state.participants.length) {
        resolveVote(state, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'spy_guess') {
      if (state.phase !== 'playing' && state.phase !== 'vote') {
        return { ok: false, error: 'Угадать локацию можно только во время активного раунда.' };
      }
      if (!state.spyIds.includes(playerId)) {
        return { ok: false, error: 'Угадывать локацию может только Шпион!', status: 403 };
      }
      if (!state.location) {
        return { ok: false, error: 'Локация раунда не задана.' };
      }

      const rawGuess = typeof payload['locationName'] === 'string' ? payload['locationName'].trim() : '';
      if (!rawGuess) return { ok: false, error: 'Выберите название локации.' };

      const spy = findParticipant(state, playerId);
      const spyName = spy ? spy.name : 'Шпион';
      const correct = normalizeLocationName(rawGuess) === normalizeLocationName(state.location.name);

      state.spyGuess = {
        spyId: playerId,
        spyName,
        guessedLocation: rawGuess,
        correct,
      };
      state.phase = 'finished';
      state.roundEndsAtMs = null;
      state.voteEndsAtMs = null;

      if (correct) {
        state.winner = 'spy';
        state.winReason = `Шпион ${spyName} угадал локацию «${state.location.emoji} ${state.location.name}» и мгновенно победил!`;
        pushSystemChat(`🕵️ ${state.winReason}`, 'guess_ok');
      } else {
        state.winner = 'civilians';
        state.winReason = `Шпион ${spyName} рискнул и ошибся: назвал «${rawGuess}» вместо «${state.location.emoji} ${state.location.name}». Мирные победили!`;
        pushSystemChat(`🎯 ${state.winReason}`, 'guess_ok');
      }

      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx): boolean {
    const { nowMs, pushSystemChat } = ctx;

    if (state.phase === 'playing' && state.roundEndsAtMs !== null && nowMs >= state.roundEndsAtMs) {
      state.phase = 'vote';
      state.roundEndsAtMs = null;
      state.voteEndsAtMs = nowMs + VOTE_DURATION_MS;
      state.voteTriggeredBy = null;
      state.accusedId = null;
      state.voteTriggerReason = 'timeout';
      state.votes = {};
      pushSystemChat('⏰ Время вышло! Финальное голосование — выберите, кто Шпион (30 сек)!', 'system');
      return true;
    }

    if (state.phase === 'vote' && state.voteEndsAtMs !== null && nowMs >= state.voteEndsAtMs) {
      resolveVote(state, pushSystemChat);
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): SpySanitizedState {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    const viewer = playerId ? findParticipant(state, playerId) : undefined;
    const isFinished = state.phase === 'finished';
    const isSpy = viewer !== undefined && state.spyIds.includes(viewer.playerId);

    const allLocations = getLocationsForPack(state.config.pack).map((loc) => ({
      name: loc.name,
      emoji: loc.emoji,
      pack: loc.pack,
    }));

    const participants: SpyParticipantPublic[] = state.participants.map((p) => {
      const live = liveById.get(p.playerId);
      return {
        playerId: p.playerId,
        name: live ? live.name : p.name,
        avatar: live ? live.avatar : p.avatar,
        color: live ? live.color : p.color,
        voted: (state.phase === 'vote' || isFinished) && state.votes[p.playerId] !== undefined,
      };
    });

    // Античит: локация скрыта от Шпиона и от зрителей, пока раунд не завершён
    let visibleLocation: { name: string; emoji: string } | null = null;
    if (state.location) {
      if (isFinished || (viewer !== undefined && !isSpy)) {
        visibleLocation = { name: state.location.name, emoji: state.location.emoji };
      }
    }

    let myRole: string | null = null;
    if (viewer) {
      myRole = isSpy ? SPY_ROLE_LABEL : (state.rolesByPlayer[viewer.playerId] ?? null);
    }

    const otherSpies: SpyTeammatePublic[] =
      isSpy && viewer
        ? state.spyIds
            .filter((sid) => sid !== viewer.playerId)
            .map((sid) => {
              const p = findParticipant(state, sid);
              const live = liveById.get(sid);
              return {
                playerId: sid,
                name: live ? live.name : (p?.name ?? 'Шпион'),
                avatar: live ? live.avatar : (p?.avatar ?? '🕵️'),
              };
            })
        : [];

    const voteCounts: Record<string, number> = {};
    if (state.phase === 'vote' || isFinished) {
      for (const targetId of Object.values(state.votes)) {
        voteCounts[targetId] = (voteCounts[targetId] ?? 0) + 1;
      }
    }

    const effectiveSpyCount =
      state.phase === 'lobby'
        ? computeEffectiveSpyCount(state.config.spyCount, players.length)
        : state.effectiveSpyCount;

    const phaseEndsAtMs =
      state.phase === 'playing'
        ? state.roundEndsAtMs
        : state.phase === 'vote'
          ? state.voteEndsAtMs
          : null;

    return {
      phase: state.phase,
      round: state.round,
      config: { ...state.config },
      effectiveSpyCount,
      participants,
      firstQuestionerId: state.firstQuestionerId,
      allLocations,

      roundEndsAtMs: state.roundEndsAtMs,
      voteEndsAtMs: state.voteEndsAtMs,
      phaseEndsAtMs,

      isParticipant: viewer !== undefined,
      isSpy,
      myRole,
      location: visibleLocation,
      otherSpies,

      voteTriggeredBy: state.voteTriggeredBy,
      accusedId: state.accusedId,
      voteTriggerReason: state.voteTriggerReason,
      votes: state.phase === 'vote' || isFinished ? { ...state.votes } : {},
      voteCounts,
      myVote: (state.phase === 'vote' || isFinished) && playerId ? (state.votes[playerId] ?? null) : null,
      votedOutId: isFinished ? state.votedOutId : null,

      spyIds: isFinished ? [...state.spyIds] : null,
      rolesByPlayer: isFinished ? { ...state.rolesByPlayer } : null,
      spyGuess: isFinished && state.spyGuess ? { ...state.spyGuess } : null,
      winner: isFinished ? state.winner : null,
      winReason: isFinished ? state.winReason : null,
    };
  },
};
